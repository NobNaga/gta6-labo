import { pins } from './mapData';
import categories from './data/map/categories.json';
import vehicles from './data/vehicles.json';
import weapons from './data/weapons.json';
import { japaneseLabel } from './mapLabels';
import { inSafeGuide, safeName, shedId, shedTerms } from './mapSafes';
import { reference } from './reference';
import { hasSpoilers, type Lang, type Guide } from './guides';

export function directory(posts:Guide[],lang:Lang) {
  const ja=lang==='ja';
  const rows:string[][]=[];
  const add=(type:string,title:string,path:string,keywords='')=>rows.push([type,title,path,keywords]);
  const labels=new Map(categories.flatMap(s=>s.items.map(([id,j,e])=>[id,ja?j:e] as const)));
  const map=ja?'マップ':'Map';
  add(ja?'攻略':'Guide',ja?'進行度別の攻略':'Story guides','#chapter','進行状況 チャプター 現在の章 おすすめ 取り逃し クリア後 chapter missables postgame');
  add(ja?'計算':'Tool',ja?'金策シミュレーター':'Money calculator','money/','稼ぎ方 金策 お金 目標 回数 cash');
  add(ja?'記録':'Tool',ja?'収集の進み具合':'Collectible tracker','progress/','達成率 進捗 収集管理 フラミンゴ 収集品 カード 水中 スタント 100% progress collectibles');
  add(map,ja?'小屋の宝石を巡る5地点':'Evergreen Cabin route','map/?group=route-evergreen','Evergreen Cabin エバーグリーン 攻略ルート 宝石');
  add(map,ja?'高額金庫巡り':'Cash run route','map/?group=route-cash','金庫巡回 金策ルート safe route');
  add(map,ja?'水中の発見物を巡る':'Dive site route','map/?group=route-dive','水中 収集 ルート underwater');
  const shortcut=(label:string,params:string,more:string)=>add(map,label,'map/?'+params,more);
  shortcut(ja?'高額金庫（$1,000以上）':'Safes with $1,000+', 'group=safe&safe=high','高額金庫 おすすめ金庫 金策 high value safes');
  shortcut(ja?'固定番号の金庫':'Fixed safe codes','group=safe&safe=fixed','金庫コード 暗証番号 隠し金庫 safe code');
  shortcut(ja?'マップで現在地を指定':'Choose your position','group=shops','最寄り 近く 周辺 現在地 地図 店舗 near me nearby');
  for(const s of categories) for(const [id,j,e,...tags] of s.items)
    shortcut(ja?j:e,'group='+id,[j,e,...tags].join(' '));
  for(const [kind,label,items] of [['vehicles',ja?'車両':'Vehicle',vehicles],['weapons',ja?'武器':'Weapon',weapons]] as const) {
    add(label,ja?label+'図鑑':label+' catalog',kind+'/',kind);
    for(const item of items) add(label,item.name,kind+'/?item='+item.id,item.alias??'');
  }
  const actions=reference(posts.filter(p=>!hasSpoilers(p)),lang).flatMap(g=>g.tables.flatMap(t=>t.rows.map(r=>r[0])));
  for(const action of new Set(actions)) add(ja?'操作':'Controls',action,'controls/?q='+encodeURIComponent(action));
  const names=new Map<string,typeof pins>();
  for(const p of pins) {
    const key=p.group+'/'+p.name;
    if(!names.has(key)) names.set(key,[]);
    names.get(key)!.push(p);
  }
  for(const group of names.values()) {
    const p=group[0];
    let label=ja?p.alias||japaneseLabel(p.name):p.name;
    if(inSafeGuide(p)) label=safeName(p,ja,label);
    if(p.id===shedId){shortcut(label,'group=safe&pin='+p.id,shedTerms);continue;}
    const same=group.length>1;
    const target=same?'q='+encodeURIComponent(p.name):'pin='+p.id;
    const words=[p.name,p.alias,labels.get(p.group),p.id==='safe-079'?'Evergreen Cabin 7304':'',
      p.safe?.mode==='fixed'?p.safe.codes?.[0]:''].join(' ');
    add(map,label+(same?' ×'+group.length:''),'map/?group='+p.group+'&'+target,words);
    // Identically named safes can have different clues or combinations.
    if(same) for(const point of group) if(point.safe?.mode==='fixed'||point.id==='safe-079')
      add(map,safeName(point,ja,point.name),'map/?group=safe&pin='+point.id,point.safe?.codes?.[0]??'Evergreen Cabin 7304');
  }
  return rows;
}
