import { load } from 'js-yaml';
import { marked } from 'marked';

export function parsePost(text) {
  const match=/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(text);
  if(!match) throw Error('Missing frontmatter');
  const metadata=load(match[1]);
  const body=text.slice(match[0].length).replace(/^```[^\n]*\n[\s\S]*?^```/gm,'');
  const maps=[...body.matchAll(/^::map\[.*?\]\{(pin|group)="([^"]+)"\}/gm)]
    .map(m=>m[1]+'='+m[2]).sort();
  return {...metadata,maps,body};
}

// Triage editorial effort without changing the published text. Count the visible
// label of a Markdown link, not its URL. Keep fenced examples out of the totals.
const inline=tokens=>tokens.map(t=>t.type==='image'||t.type==='html'?'':t.tokens?inline(t.tokens):t.text??'').join('').trim();
const length=s=>Array.from(s.replace(/:(?:ps5|xbox)\[([^\]\n]+)\]/gi,'$1')).length;
export function readability(body,lang) {
  const ja=lang==='ja';
  const blocks=marked.lexer(body).filter(t=>t.type!=='space');
  const text=blocks.filter(t=>t.type==='paragraph'&&!/^::(?::|(?:map|table)\[)/.test(t.text))
    .map(t=>inline(t.tokens)).filter(Boolean);
  const opening=text[0]??'';
  const flags=[];
  if(length(opening)>=(ja?150:360)) flags.push('冒頭 '+length(opening)+'字');
  const long=text.slice(1).map(length).filter(n=>n>=(ja?180:450));
  if(long.length) flags.push('長い段落 '+long.length+'か所（最長'+Math.max(...long)+'字）');
  const headings=blocks.filter(t=>t.type==='heading' && t.depth<=3 && length(inline(t.tokens))>(ja?28:55));
  if(headings.length) flags.push('長い見出し '+headings.length+'件');
  let number=0;
  for(const [i,t] of blocks.entries()) {
    if(t.type!=='table') continue;
    number++;
    const style=/^::table\[(\w+)\]/.exec(blocks[i-1]?.text??'')?.[1];
    const reasons=[];
    if(t.header.length>=5 && !['ranking','compare'].includes(style)) reasons.push(t.header.length+'列');
    const longCell=t.rows.some(row=>row.some((cell,index)=>{
      if(style==='quick' && index===2) return false;
      return length(inline(cell.tokens))>=(ja?35:80);
    }));
    if(longCell) reasons.push('長文セル');
    if(reasons.length) flags.push('表'+number+'（'+reasons.join('・')+'）');
  }
  return {flags,boilerplate:ja && opening.startsWith('結論から書きます。')};
}

export const ageDays=90;
const date=value=>new Date(value).getTime();
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function inspectPair(ja,en,now) {
  const issues=[];
  const stale=[];
  const published=p=>p && !p.draft;
  if(!published(ja) && !published(en)) return {issues,stale};
  if(!published(ja) || !published(en)) {
    issues.push(published(ja)?'英語版が未公開・未登録':'日本語版が未公開・未登録');
    return {issues,stale};
  }
  const spoiler=p=>p.spoiler===true;
  const review=p=>p.review && [p.review.method,date(p.review.date),p.review.platform,p.review.version];
  if(ja.category!==en.category) issues.push('カテゴリ');
  if(spoiler(ja)!==spoiler(en)) issues.push('ネタバレ設定');
  const folds=p=>p.body?.match(/^:::spoiler\[/gm)?.length??0;
  if(folds(ja)!==folds(en)) issues.push('ネタバレの折りたたみ数');
  if(ja.image!==en.image) issues.push('画像指定');
  if(date(ja.pubDate)!==date(en.pubDate)) issues.push('公開日');
  if(!same(ja.updatedDate && date(ja.updatedDate),en.updatedDate && date(en.updatedDate))) issues.push('更新日');
  if(!same(review(ja),review(en))) issues.push('確認方法・日付・機種・版');
  if(!same(ja.maps,en.maps)) issues.push('記事内の地図');
  if(!same([...(ja.related??[])].sort(),[...(en.related??[])].sort())) issues.push('関連記事');
  if(ja.commit && en.commit && ja.commit!==en.commit) issues.push('最終変更が別コミット');
  for(const [lang,post] of [['ja',ja],['en',en]]) {
    const updated=date(post.updatedDate??post.pubDate);
    if(!Number.isFinite(updated) || updated<date(post.pubDate)) issues.push(lang+' の日付');
    const days=Math.floor((now-Math.max(updated,date(post.review?.date??0)))/86400000);
    if(post.category!=='news' && days>=ageDays) stale.push(lang+' '+days+'日');
  }
  return {issues,stale};
}

export function catalogGaps(kind,item) {
  const vehicle=kind==='vehicles';
  const fields=vehicle ?
    {registration:'登録費',sale:'売却例',speed:'速度',accel:'加速',road:'舗装路',dirt:'悪路',location:'入手場所'} :
    {price:'価格',damage:'威力',range:'射程',capacity:'装弾数',location:'入手場所'};
  const special=(vehicle?['boat','plane','heli','cycle']:['melee','throw']).includes(item.category);
  const check=[],conditional=[];
  for(const [key,label] of Object.entries(fields)) {
    if(key==='location'?item.location?.ja?.trim() && item.location?.en?.trim():item[key]!=null) continue;
    if(special && key!=='location') {
      if(['registration','sale','price'].includes(key)) conditional.push(label);
      continue;
    }
    check.push(label);
  }
  return {check,conditional};
}

export function safeGaps(pins,info) {
  const groups={required:[],reported:[],unknown:[],missing:[]};
  for(const p of pins) {
    if(p.group!=='safe') continue;
    const mode=info[p.id]?.mode??'missing';
    if(Object.hasOwn(groups,mode)) groups[mode].push(p);
  }
  return groups;
}
