import {normalize} from './search';
const fold=(s:string)=>normalize(s).replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96)).replace(/[・\s'’ー.-]/g,'');
export function setupQuickSearch(ja:boolean) {
  const box=document.querySelector<HTMLElement>('.quick-results')!;
  const links=box.querySelector('nav')!;
  const more=box.querySelector('button')!;
  const data:string[][]=JSON.parse(document.getElementById('search-directory')!.textContent!);
  const rows=data.map(([type,title,path,keywords])=>({type,title,path,name:fold(title),all:fold([type,title,keywords].join(' '))}));
  let matches:typeof rows=[];
  function show(n:number) {
    for(const row of matches.slice(links.childElementCount,n)) {
      const link=document.createElement('a');
      link.href=(ja?'/ja/':'/en/')+row.path;
      const type=document.createElement('small');
      type.textContent=row.type;
      const label=document.createElement('span');
      label.textContent=row.title;
      link.append(type,label);
      links.append(link);
    }
    more.hidden=n>=matches.length;
    more.textContent=ja?'もっと見る（残り'+(matches.length-n)+'件）':'More ('+(matches.length-n)+')';
  }
  more.onclick=()=>show(links.childElementCount+12);
  return (input:string)=>{
    const terms=input.replace(/\bnear me\b/ig,'').trim().split(/\s+/).map(fold).filter(Boolean);
    links.replaceChildren();
    const score=(row:typeof rows[number])=>Number(row.name===terms.join(''))*10+
      Number(row.path.includes('&safe='))*4+
      Number(row.name.startsWith(terms[0]))*2+Number(!row.path.includes('&pin=')&&!row.path.includes('&q='))+
      Number(/高額|high value/i.test(input)&&row.path.includes('safe=high'))*20;
    matches=terms.length?rows.filter(row=>terms.every(t=>row.all.includes(t))).sort((a,b)=>score(b)-score(a)):[];
    box.hidden=!matches.length;
    if(matches.length) show(4);
    return matches.length;
  };
}
