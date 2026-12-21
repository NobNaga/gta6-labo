import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { variants } from './image-tools.mjs';
import { ageDays, parsePost, inspectPair, catalogGaps, safeGaps, readability } from './quality.mjs';
import { createMarkdownProcessor } from '@astrojs/markdown-remark';
import remarkArticle from './remark-article.mjs';
import { padInputs } from '../src/padKeys.ts';
import { articleData, missionIds } from '../src/articleData.ts';
import { mediaSource,publishedPicks } from '../src/mediaPicks.ts';
import { categoryPosts } from '../src/categoryOrder.ts';

test('only the missions index groups chapter lists numerically, preserving other guides and latest order', () => {
  const chapter = n => 'mission-chapter' + n + '-list';
  const ids = [chapter(10), 'bank-vault-robbery', chapter(5), chapter(4), 'mission-chapter1-list-tips',
    chapter(3), 'mission-gone-fishing', chapter(2), chapter(1)];
  const posts = Object.freeze(ids.map(id => ({ id, data: { category: 'missions' } })));
  const basics = ids.map(id => ({ id, data: { category: 'basics' } }));
  assert.deepEqual(categoryPosts(posts, 'missions').map(p => p.id), [
    ...[1, 2, 3, 4, 5, 10].map(chapter), 'bank-vault-robbery', 'mission-chapter1-list-tips', 'mission-gone-fishing',
  ]);
  assert.deepEqual(categoryPosts([...posts, ...basics], 'basics'), basics);
  assert.deepEqual(posts.map(p => p.id), ids);
});

test('media picks normalize public links, reject invalid or duplicate input and omit drafts',()=>{
  const url='https://www.youtube.com/watch?v=VQRLujxTm3c';
  for(const link of ['https://youtu.be/VQRLujxTm3c?si=test','https://youtube.com/shorts/VQRLujxTm3c',url+'&t=6']) {
    assert.equal(mediaSource(link).href,url);
  }
  assert.equal(mediaSource('https://twitter.com/RockstarGames/status/1920181314092765494?s=20').href,'https://x.com/RockstarGames/status/1920181314092765494');
  for(const link of ['https://youtube.com.example.org/watch?v=VQRLujxTm3c','https://x.com/abc','javascript:alert(1)','https://user@x.com/abc/status/1'])
    assert.throws(()=>mediaSource(link));
  const row={url,author:'Example',ja:['タイトル','説明'],en:['Title','Note'],guides:[]};
  assert.throws(()=>publishedPicks([row,{...row,url:'https://youtu.be/VQRLujxTm3c'}]));
  assert.throws(()=>publishedPicks([{...row,spoiler:'false'}]));
  assert.deepEqual(publishedPicks([{draft:true},row]).map(p=>p.href),[url]);
});

test('mission badges work in tables, adjacent text and emphasis without consuming links or controls', async()=>{
  const parser=await createMarkdownProcessor({remarkPlugins:[remarkArticle]});
  const {code}=await parser.render([
    '**【後戻り不可】**【任意】【時限】 :ps5[△] [Optional](/en/) `[Timed]` 【未定】',
    '| # | Mission |\n|---|---|\n| 7 | Test [No Return] [Optional][Timed] |',
  ].join('\n\n'));
  for(const type of ['warning','timed','optional']) assert.equal(code.split('data-badge="'+type+'"').length,3);
  assert.match(code,/<a href="\/en\/">Optional<\/a>/);
  assert.match(code,/<code>\[Timed\]<\/code> 【未定】/);
  assert.match(code,/data-pad-input="ps5"/);
  assert.deepEqual(missionIds(articleData({rendered:{html:code}}).tables,'test'),['7']);
  const table = {headers:['#','Mission'], rows:[['7'],['7']]};
  assert.throws(()=>missionIds([table],'test'),/通し番号/);
  assert.throws(()=>missionIds([{...table,rows:[['#7']]}],'test'),/通し番号/);
});

test('trophy IDs survive translation, table reordering and explicit precaution badges', async t=>{
  t.mock.method(console,'error',()=>{});
  const parser=await createMarkdownProcessor({remarkPlugins:[remarkArticle]});
  const catalogs=[];
  for(const lang of ['ja','en']) {
    const path='src/content/'+lang+'/trophy-list.md';
    const {body}=parsePost(readFileSync(path,'utf8'));
    const render=source=>parser.render(source,{fileURL:pathToFileURL(path)});
    const rows=html=>[...html.matchAll(/<tr data-trophy="([^"]+)" data-grade="([^"]+)">/g)].map(m=>m.slice(1));
    const {code}=await render(body);
    const items=rows(code);
    assert.equal(new Set(items.map(([id])=>id)).size,55);
    assert.deepEqual(['platinum','gold','silver','bronze'].map(grade=>items.filter(r=>r[1]===grade).length),[1,2,6,46]);
    assert.equal(code.split('data-badge="missable"').length,2);
    const lines=body.split('\n');
    const a=lines.findIndex(line=>line.includes('| Positive Mental Attitude |'));
    const b=lines.findIndex(line=>line.includes('| Stick Fiddler |'));
    const badge=lang==='ja'?'【取り逃し注意】':'[Possibly Missable]';
    lines[a]=lines[a].replace('Positive Mental Attitude','**Positive Mental Attitude '+badge+'**');
    [lines[a],lines[b]]=[lines[b],lines[a]];
    const changed=(await render(lines.join('\n'))).code;
    assert.equal(changed.split('data-badge="missable"').length,2);
    assert.deepEqual(rows(changed)[items.findIndex(r=>r[0]==='stick-fiddler')],['positive-mental-attitude','bronze']);
    assert.deepEqual(rows(changed).sort(),items.sort());
    catalogs.push(items);
    await assert.rejects(render(body.replace('| Stick Fiddler |','| Positive Mental Attitude |')),/トロフィー/);
    await assert.rejects(render(body.replace('| Stick Fiddler |','| Unknown |')),/トロフィー/);
  }
  assert.deepEqual(catalogs[0],catalogs[1]);
});

test('chapter saves use the same 91 story mission numbers in both languages',async()=>{
  const parser=await createMarkdownProcessor({remarkPlugins:[remarkArticle]});
  for(const lang of ['ja','en']) {
    let next=1;
    for(const [index,count] of [22,11,26,25,7].entries()) {
      const slug='mission-chapter'+(index+1)+'-list';
      const {body}=parsePost(readFileSync('src/content/'+lang+'/'+slug+'.md','utf8'));
      const {code}=await parser.render(body);
      const ids=missionIds(articleData({rendered:{html:code}}).tables,slug);
      assert.deepEqual(ids.sort((a,b)=>Number(a)-Number(b)),Array.from({length:count},()=>String(next++)),lang+'/'+slug);
    }
  }
});

test('local spoilers hide only the marked range, including headings and reference tables',async()=>{
  const parser=await createMarkdownProcessor({remarkPlugins:[remarkArticle]});
  const {code,metadata}=await parser.render([
    '## 手順','まずセーブ',':::spoiler[分岐の結果]','## 隠す見出し','**隠す文章** :ps5[△]',
    '::table[controls]','| 操作 | PS5 | Xbox |\n|---|---|---|\n|隠す操作|△|Y|',':::',
    '## 次の手順','続き',':::spoiler[補足]','隠す補足',':::',
  ].join('\n\n'));
  assert.equal((code.match(/<details class="story-detail">/g)??[]).length,2);
  assert.match(code,/<summary>分岐の結果<\/summary>/);
  assert.match(code,/data-nosnippet/);
  assert.match(code,/data-table-style="controls"/);
  assert.match(code,/data-pad-input="ps5"/);
  assert.deepEqual(metadata.headings.map(h=>h.text),['手順','次の手順']);
  const data=articleData({rendered:{html:code}});
  assert.equal(data.tables.length,0);
  assert.doesNotMatch(JSON.stringify(data),/隠す/);
  assert.deepEqual(data.sections.flatMap(s=>s.lines),['まずセーブ','続き']);
});

test('incomplete, empty and nested spoilers stop the build',async t=>{
  // Astro logs each expected validation error before rejecting.
  t.mock.method(console,'error',()=>{});
  const parser=await createMarkdownProcessor({remarkPlugins:[remarkArticle]});
  for(const text of [':::spoiler[例]\n\n内容',':::',':::spoiler[例]\n\n:::',
    ':::spoiler[]\n\n内容\n\n:::',':::spoiler[例]\n\n:::spoiler[内側]\n\n内容\n\n:::\n\n:::']) {
    await assert.rejects(parser.render(text),/:::|折りたたむ/);
  }
});

test('platform inputs preserve localized directions, case, combinations and prose',()=>{
  const keys=(text,device)=>[...padInputs(text,device)].map(m=>m.key);
  assert.deepEqual(keys('△○×□ L1/R1 L2＋R2 L3＋R3','ps5'),
    ['Triangle','Circle','Cross','Square','L1','R1','L2','R2','L3','R3']);
  assert.deepEqual(keys('十字キー右長押し＋Y→LB/RB LT+RT A B X LS RS','xbox'),
    ['Pad','Y','LB','RB','LT','RT','A','B','X','LS','RS']);
  assert.deepEqual([...padInputs('D-pad Up / Down、十字キー左右、十字キー左','ps5')].map(m=>m.arrow),['↕','↔','←']);
  assert.deepEqual(keys('A car on Xbox, ABC, R1, L2','xbox'),[]);
  assert.deepEqual(keys('Hold R1 until the circle fills. L20 RB','ps5'),['R1']);
});

test('explicit inline inputs retain button text, leave code and links alone', async()=>{
  const parser=await createMarkdownProcessor({remarkPlugins:[remarkArticle]});
  const {code}=await parser.render('**:ps5[L2＋△]** と :xbox[Y]。A。[:ps5[□]](/ja/) `:xbox[B]`');
  assert.match(code,/<strong><span data-pad-input="ps5">L2＋△<\/span><\/strong>/);
  assert.match(code,/<span data-pad-input="xbox">Y<\/span>。A。/);
  assert.match(code,/<a href="\/ja\/">:ps5\[□\]<\/a>/);
  assert.match(code,/<code>:xbox\[B\]<\/code>/);
  assert.deepEqual(readability('文'.repeat(147)+':ps5[△]','ja').flags,[]);
});

test('Markdown annotations preserve the visible text, full table and links',async()=>{
  const parser=await createMarkdownProcessor({remarkPlugins:[remarkArticle]});
  const table='| When | Action | Notes |\n| --- | --- | --- |\n| 1 | 2 | [Link](/ja/) |';
  const result=await parser.render('> [!TIP]\n> **要点**です。\n\n> [!WARNING] 注意\n\n::table[quick]\n\n'+table);
  assert.match(result.code,/data-callout="tip"/);
  assert.match(result.code,/data-callout="warning"/);
  assert.match(result.code,/data-table-style="quick"/);
  assert.match(result.code,/href="\/ja\/"/);
  assert.doesNotMatch(result.code,/::table|\[!TIP\]/);
  const invalid=(value,columns)=>()=>remarkArticle()({children:[
    {type:'paragraph',children:[{value}],position:{start:{offset:0},end:{offset:value.length}}},
    {type:'table',children:[{children:Array(columns)}]},
  ]},{value,fail:message=>{throw Error(message);}});
  assert.throws(invalid('::table[facts]',3),/列数/);
  assert.throws(invalid('::table[invalid]',2),/種類/);
});
test('readability counts text, ignores long URLs, and flags dense tables',()=>{
  const table='| A | B | C |\n|---|---|---|\n| 1 | 2 | '+'語'.repeat(36)+' |';
  assert.deepEqual(readability('::table[quick]\n\n'+table,'ja').flags,[]);
  assert.deepEqual(readability('[リンク](https://example.com/'+'a'.repeat(200)+')','ja').flags,[]);
  const {flags,boilerplate}=readability('結論から書きます。'+'字'.repeat(150)+'\n\n## '+'題'.repeat(29)+'\n\n'+'文'.repeat(180)+'\n\n'+table,'ja');
  assert.equal(boilerplate,true);
  assert.equal(flags.length,4);
  assert.equal(readability('a'.repeat(359),'en').flags.length,0);
  assert.equal(readability('a'.repeat(360),'en').flags.length,1);
});

const sample=parsePost('---\r\npubDate: 2026-12-01\r\ncategory: missions\r\n---\r\n::map[地点]{pin="safe-034"}\r\n');
const today=Date.parse('2026-12-21');
const compare=(other)=>inspectPair(sample,other,today).issues;

test('missing translation, mismatched dates, maps, and spoiler settings',()=>{
  assert.deepEqual(sample.maps,['pin=safe-034']);
  assert.deepEqual(compare({...sample,spoiler:false}),[]);
  assert.deepEqual(compare({...sample,spoiler:true}),['ネタバレ設定']);
  assert.deepEqual(compare({...sample,body:':::spoiler[Detail]\n\nText\n\n:::'}),['ネタバレの折りたたみ数']);
  assert.deepEqual(compare(undefined),['英語版が未公開・未登録']);
  assert.deepEqual(compare({...sample,draft:true}),['英語版が未公開・未登録']);
  const other={...sample,maps:['pin=safe-028'],updatedDate:new Date(today),spoiler:true};
  assert.deepEqual(compare(other),['ネタバレ設定','更新日','記事内の地図']);
});
test('one-sided changes, old articles, recent reviews and news',()=>{
  const old={...sample,commit:'new'};
  const edited={...old,commit:'newer'};
  const later=Number(sample.pubDate)+ageDays*86400000;
  assert.equal(inspectPair(old,edited,later).issues.length,1);
  assert.equal(inspectPair(old,old,later).stale.length,2);
  for(const data of [{category:'news'},{review:{date:new Date(later)}},{updatedDate:new Date(later)}]) {
    const post={...sample,...data};
    assert.deepEqual(inspectPair(post,post,later),{issues:[],stale:[]});
  }
});
test('zero is data, unsupported stats stay out of the main list',()=>{
  const location={ja:'場所',en:'place'};
  const melee={category:'melee',location};
  assert.deepEqual(catalogGaps('weapons',melee),{check:[],conditional:['価格']});
  assert.deepEqual(catalogGaps('weapons',{...melee,price:0}),{check:[],conditional:[]});
  assert.deepEqual(catalogGaps('vehicles',{category:'boat',location}),{check:[],conditional:['登録費','売却例']});
  assert.deepEqual(catalogGaps('weapons',{category:'pistol',damage:0,range:0,price:0,capacity:1}).check,['入手場所']);
});
test('avoid treating variable and clue safes as missing fixed numbers',()=>{
  const modes=['free','fixed','variable','clue','onsite','reported','unknown','required'];
  const pins=[...modes,'missing'].map(id=>({id,group:'safe'}));
  pins.push({id:'bank',group:'bank'});
  const groups=safeGaps(pins,Object.fromEntries(modes.map(mode=>[mode,{mode}])));
  for(const [key,group] of Object.entries(groups)) assert.deepEqual(group.map(p=>p.id),[key]);
  assert.equal(Object.values(groups).flat().length,4);
});
test('list images preserve portrait aspect, small images are not enlarged or recompressed',async()=>{
  const input=await sharp({create:{width:400,height:500,channels:3,background:'navy'}}).webp().toBuffer();
  const {small,full}=await variants(input,{preview:true});
  assert.deepEqual(full,input);
  const info=await sharp(small).metadata();
  assert.equal(info.height,144);
  assert.equal(info.width,115);
  const tiny=await variants(small,{preview:true});
  assert.equal((await sharp(tiny.small).metadata()).width,115);
});
test('compressed diagrams keep original dimensions and never increase in bytes',async()=>{
  const input=await sharp({create:{width:560,height:440,channels:3,noise:{type:'gaussian',mean:128,sigma:60}}}).webp({lossless:true}).toBuffer();
  assert(input.length>=500000);
  const {full,small}=await variants(input,{diagram:true});
  assert(full.length<input.length);
  const info=await sharp(full).metadata();
  assert.equal(info.width,560);
  assert.equal(info.height,440);
  assert.equal(small,undefined);
});
