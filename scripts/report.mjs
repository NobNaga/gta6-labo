import { readdirSync, readFileSync, appendFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';
import { ageDays, parsePost, inspectPair, catalogGaps, safeGaps, readability } from './quality.mjs';

const now=Date.now();
const day=new Date(now+9*3600000).toISOString().slice(0,10);
const project='https://github.com/NobNaga/gta6-labo';
const site='https://gta6labo.com/ja/';
const json=file=>JSON.parse(readFileSync('src/data/'+file+'.json','utf8'));
const escape=value=>String(value).replace(/[\r\n|<>\[\]]/g,' ');
const code=value=>'`'+escape(value).replaceAll('`','')+'`';
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:16*1024*1024,stdio:['ignore','pipe','ignore']}).trim();
const changed=new Map();
let history=false;
try {
  if(git('rev-parse','--is-shallow-repository')==='false') {
    let commit;
    for(const line of git('log','--name-status','--no-renames','--format=%H','--','src/content').split(/\r?\n/)) {
      if(/^[0-9a-f]{40}$/.test(line)) { commit=line; continue; }
      const [status,file]=line.split('\t');
      // Editors may add the two translations in separate commits.
      if(file && !changed.has(file)) changed.set(file,status==='A'?'new':commit);
    }
    for(const file of git('diff','--name-only','HEAD','--','src/content').split(/\r?\n/)) changed.set(file,'local');
    history=true;
  }
} catch { changed.clear(); }

const pages={ja:new Map(),en:new Map()};
const issues=[],stale=[],covers=new Set(),badImages=[];
const reading={ja:[],en:[]},repeated=[];
const decoded=new Map();
async function valid(file) {
  if(!decoded.has(file)) decoded.set(file,await sharp('public'+file).raw().toBuffer().then(()=>true,()=>false));
  return decoded.get(file);
}
for(const [lang,posts] of Object.entries(pages)) {
  const dir='src/content/'+lang+'/';
  for(const file of readdirSync(dir,{recursive:true}).filter(f=>f.endsWith('.md')).sort()) {
    const id=file.replaceAll('\\','/').slice(0,-3);
    const path=dir+id+'.md';
    const post=parsePost(readFileSync(path,'utf8'));
    post.commit=changed.get(path);
    posts.set(id,post);
    if(post.draft) continue;
    const {flags,boilerplate}=readability(post.body,lang);
    const article='['+code(id)+']('+project+'/blob/main/'+path+')';
    if(flags.length) reading[lang].push([article,flags.join('、')]);
    if(boilerplate) repeated.push(article);
    if(!post.image || post.image==='/assets/guide-default.webp') covers.add(id);
    else if(post.image.startsWith('/assets/') && !await valid(post.image)) badImages.push([code(lang+'/'+id),code(post.image)]);
  }
}
const ids=[...new Set([...pages.ja.keys(),...pages.en.keys()])].sort();
for(const id of ids) {
  const ja=pages.ja.get(id),en=pages.en.get(id);
  const pair=inspectPair(ja,en,now);
  const links=['ja','en'].filter(l=>pages[l].has(id)).map(l=>'['+l+']('+project+'/blob/main/src/content/'+l+'/'+id+'.md)').join(' ');
  for(const [lang,posts] of Object.entries(pages)) {
    const post=posts.get(id);
    if(!post || post.draft) continue;
    for(const ref of post.related??[]) {
      if(id===ref || !posts.has(ref) || posts.get(ref).draft) pair.issues.push(lang+' 関連先 '+code(ref));
    }
  }
  if(pair.issues.length) issues.push([code(id)+' '+links,pair.issues.join('、')]);
  if(pair.stale.length) stale.push([code(id)+' '+links,pair.stale.join(' / ')]);
}

const catalogs=await Promise.all(['vehicles','weapons'].map(async kind=>{
  const items=json(kind),rows=[],conditional=[];
  for(const item of items) {
    const {check,conditional:other}=catalogGaps(kind,item);
    const link='['+escape(item.name)+']('+site+kind+'/?item='+item.id+')';
    if(check.length) rows.push([link,code(item.id),check.join('、')]);
    if(other.length) conditional.push([link,code(item.id),other.join('、')]);
    if(item.image && !await valid('/assets/catalog/'+item.image.file)) badImages.push([code(kind+'/'+item.id),code(item.image.file)]);
  }
  return {kind,title:kind==='vehicles'?'車両':'武器',items,rows,conditional};
}));
const pins=json('map/points').pins.filter(p=>p.group==='safe');
const safe=safeGaps(pins,json('map/safeInfo'));
const lines=[];
const add=(...s)=>lines.push(...s);
function table(headers,rows) {
  if(!rows.length) return;
  add('| '+headers.join(' | ')+' |','| '+headers.map(()=>'---').join(' | ')+' |');
  for(const row of rows) add('| '+row.join(' | ')+' |');
  add('');
}
function fold(label,headers,rows) {
  if(!rows.length) return;
  add('<details><summary>'+label+'（'+rows.length+'件）</summary>','');
  table(headers,rows);
  add('</details>','');
}
add('# GTA6 Labo 編集チェック','',day+'（日本時間）の集計です。[最新の自動集計]('+project+'/actions/workflows/editorial.yml) で実行結果を開くと、その時点の一覧を確認できます。','',
  '表示の「—」には対象外も含みます。未確認の数値や番号は埋めず、確認できたものだけを登録してください。','');
table(['対象','確認する項目'],[
  ['公開記事',Object.entries(pages).map(([l,posts])=>l+' '+[...posts.values()].filter(p=>!p.draft).length+'本').join(' / ')],
  ['日英の差・関連先',issues.length+'本'],
  ['画像',badImages.length+'件の参照不良、共通画像の利用 '+covers.size+'本'],
  ['見直し候補',stale.length+'本'],
  ['読みやすさの確認候補','ja '+reading.ja.length+'本 / en '+reading.en.length+'本'],
  ...catalogs.map(c=>[c.title+'図鑑',c.items.length+'件中、確認候補 '+c.rows.length+'件、金額の適用可否を別途確認 '+c.conditional.length+'件']),
  ['金庫',pins.length+'地点中、番号が必要で未判明 '+safe.required.length+'件、固定か未確認 '+safe.reported.length+'件、番号情報なし '+safe.unknown.length+'件、分類未登録 '+safe.missing.length+'件'],
]);
add('## 記事と画像','',
  '日英の設定や地図の差、無効な関連記事を確認します。翻訳の正確さや攻略内容の正誤は判定しません。',
  history?'最終変更が別コミットのときは、片言語だけの修正が意図どおりか確認してください。':'Git履歴がないためコミット比較は省略しました。','');
table(['記事','確認候補'],issues);
table(['指定元','画像ファイルがない、または読み込み不可'],badImages);
add('ニュース以外で、公開・更新・確認の最新日から'+ageDays+'日以上経過したものを見直し候補にしています。','');
table(['記事','経過日数'],stale);
if(covers.size) add('共通画像の利用は正常です。専用画像は任意です。','',[...covers].map(code).join('、'),'');
add('## 読みやすさ','',
  '長い冒頭・段落・見出し、長文セル、多列の表を確認するための目安です。表の番号は原稿での登場順です。[判定基準と表の指定方法]('+project+'/blob/main/docs/article-design.md)','');
for(const [lang,rows] of Object.entries(reading)) {
  rows.sort((a,b)=>b[1].split('、').length-a[1].split('、').length);
  fold(lang==='ja'?'日本語の原稿':'英語の原稿',['記事','確認候補'],rows);
}
if(repeated.length>1) fold('同じ書き出し「結論から書きます。」',['記事'],repeated.map(link=>[link]));
for(const c of catalogs) {
  add('## '+c.title+'図鑑','', '[登録データ]('+project+'/blob/main/src/data/'+c.kind+'.json) · [運用規約]('+project+'/blob/main/docs/catalog.md)','');
  table(['名前','ID','確認候補'],c.rows);
  fold('特殊な種類で金額の適用可否を要確認',['名前','ID','項目'],c.conditional);
}
add('## 金庫','', '[地図の規約]('+project+'/blob/main/docs/map.md) · [金庫データ]('+project+'/blob/main/src/data/map/safeInfo.json)','',
  '変動式、現地確認、番号不要、手がかりのみの地点は固定番号の調査対象から除外します。','');
for(const [key,label] of Object.entries({required:'番号が必要で未判明',reported:'報告例あり・固定か未確認',unknown:'番号の情報なし',missing:'分類未登録'})) {
  const rows=safe[key].map(p=>['['+escape(p.name)+']('+site+'map/?group=safe&pin='+p.id+')',code(p.id)]);
  fold(label,['地図で開く','地点ID'],rows);
}
const body=lines.join('\n').trimEnd()+'\n';
if(process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY,body);
if(process.argv.includes('--snapshot')) writeFileSync('docs/editorial-report.md',body);
console.log(body.trimEnd());
