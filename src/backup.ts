import {chapterIds} from './chapters';
const prefix='gta6labo:';
const keys=['saved','actions:ja','actions:en','catalog:vehicles','catalog:weapons','map:checked','map:stars','goals','chapter','missions:checked','trophies:checked'];
const format='gta6labo.saves';
const maxBytes=2*1024*1024;
type Progress=Record<string,string[]>;
function validate(data:unknown):Progress {
  if (!data || typeof data!=='object' || Array.isArray(data)) throw Error();
  const out:Progress={};
  for(const [key,items] of Object.entries(data)) {
    if(!keys.includes(key)||!Array.isArray(items)||items.length>10000) throw Error();
    if(key==='chapter' && (items.length>1 || items.some(id=>!chapterIds.includes(id)))) throw Error();
    for(const id of items) {
      if(typeof id!=='string'||!id||id.length>512||/[\x00-\x1f]/.test(id)) throw Error();
      if(key==='missions:checked' && !/^[1-9]\d*$/.test(id)) throw Error();
      if(!key.startsWith('actions:')&&!/^[a-z0-9-]+$/.test(id)) throw Error();
    }
    out[key]=[...new Set<string>(items)];
  }
  return out;
}
function current() {
  return validate(Object.fromEntries(keys.map(k=>[k,JSON.parse(localStorage.getItem(prefix+k)??'[]')])));
}
const total=(data:Progress)=>Object.values(data).reduce((n,a)=>n+a.length,0);
function merged(data:Progress) {
  const now=current();
  // A player may be replaying an earlier chapter, so keep the receiving browser's choice.
  const next=validate(Object.fromEntries(keys.map(k=>[k,k==='chapter' && now[k].length
    ? now[k] : [...new Set([...now[k],...(data[k]??[])])]])));
  return {next,added:total(next)-total(now)};
}
function commit(data:Progress) {
  const originals=new Map<string,string|null>();
  try {
    for(const k of keys) {
      if(!data[k].length) continue;
      const key=prefix+k, prev=localStorage.getItem(key), json=JSON.stringify(data[k]);
      if(prev===json) continue;
      localStorage.setItem(key,json);
      originals.set(key,prev);
    }
  } catch(err) {
    for(const [key,value] of originals) {
      if(value===null) localStorage.removeItem(key);
      else localStorage.setItem(key,value);
    }
    throw err;
  }
}
export function setupBackup() {
  const root=document.querySelector<HTMLElement>('.backup')!;
  const ja=document.documentElement.lang==='ja';
  const file=root.querySelector('input')!;
  const status=root.querySelector<HTMLElement>('[role=status]')!;
  const merge=root.querySelector<HTMLButtonElement>('[data-merge]')!;
  const error=ja?'保存領域を確認してください。':'Check browser storage.';
  let pending:Progress|undefined;
  const reset=()=>{merge.hidden=true;pending=undefined;status.textContent='';};
  root.querySelector<HTMLButtonElement>('[data-backup]')!.onclick=()=>{
    reset();
    try {
      const items=current();
      const count=total(items);
      if(!count){status.textContent=ja?'保存済みの項目はありません。':'Nothing saved yet.';return;}
      const now=new Date().toISOString();
      const blob=new Blob([JSON.stringify({format,version:1,created:now,items})],{type:'application/json'});
      if(blob.size>maxBytes) throw Error();
      const a=document.createElement('a');
      a.href=URL.createObjectURL(blob);
      a.download='gta6labo-'+now.slice(0,10)+'.json';
      root.append(a); a.click(); a.remove();
      setTimeout(()=>URL.revokeObjectURL(a.href),60000);
      status.textContent=ja?count+'件を書き出しました。':count+' items exported.';
    }catch{status.textContent=error;}
  };
  root.querySelector<HTMLButtonElement>('[data-load]')!.onclick=()=>{reset();file.value='';file.click();};
  file.onchange=async()=>{
    reset();
    const f=file.files?.[0];
    if(!f) return;
    try{
      if(f.size>maxBytes) throw Error();
      const parsed=JSON.parse(await f.text());
      if(parsed?.format!==format||parsed.version!==1) throw Error();
      const items=validate(parsed.items);
      const {added}=merged(items);
      status.textContent=ja?'全'+total(items)+'件のうち追加できる項目は'+added+'件です。':added+' new items out of '+total(items)+'.';
      if(added){pending=items;merge.hidden=false;}
    }catch{status.textContent=ja?'このファイルを読み込めません。GTA6 Laboの保存ファイルを選んでください。':'Select a valid GTA6 Labo backup file.';}
  };
  merge.onclick=()=>{
    if(!pending) return;
    try{
      const {next,added}=merged(pending);
      commit(next);
      reset();
      status.textContent=ja?added+'件を追加しました。':added+' items added.';
      window.dispatchEvent(new Event('storage'));
    }catch{status.textContent=error;}
  };
}
