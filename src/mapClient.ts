import * as L from 'leaflet';
import type { pins } from './mapData';
import { addTerrain } from './mapTerrain';
import { japaneseLabel } from './mapLabels';
import { read, toggleItem } from './storage';

type Pin = typeof pins[number];
const coords = (p:{x:number;y:number}):L.LatLngTuple => [-p.y,p.x];
const jpTowns:Record<string,string> = {
  'Vice City':'バイスシティ','Vice Beach':'バイスビーチ','Gloriana Key':'グロリアナキー',
  Hamlet:'ハムレット',Capri:'カプリ','Key Lento':'キーレント','Watson Bay':'ワトソン湾',
  'Port Gellhorn':'ポートゲルホーン',Ambrosia:'アンブロシア','Waning Sands':'ワニングサンズ',
  'Emerald Springs':'エメラルドスプリングス',Belville:'ベルビル',Millport:'ミルポート',
  'Draper Island':'ドレイパー島',Southwind:'サウスウィンド',
};
const icons:Record<string,[string,string]>={
  vehicle:['#ff89ad','M3 18v-6l3-7h12l3 7v6H3M3 12h18M6 15h2m8 0h2M5 18v2m14-2v2'],
  weapon:['#6de5e1','M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0M2 12h5m10 0h5M12 2v5m0 10v5M12 12h.1'],
  underwater:['#69ceff','M12 3v17m-8-8q8 16 16 0M7 9h10M9 5a3 3 0 1 1 6 0 3 3 0 0 1-6 0'],
  package:['#ffce6b','M3 8l9-5 9 5v9l-9 5-9-5zM3 8l9 5 9-5M12 13v9M7.5 5.5l9 5'],
  safe:['#98e89d','M3 4h18v16H3zM8 12a4 4 0 1 1 8 0 4 4 0 1 1-8 0M12 12l3-3'],
  stunt:['#ffa264','M3 20h18V8L3 20M5 11l10-7m-5 0h5v5'],
  flamingo:['#ff92e2','M3 11h12a6 6 0 0 1-12 0M15 11V6a3 3 0 0 1 6 0h-3M9 17v5m0-5-4 4'],
  ammo:['#b8abff','M4 8h16l-2-5H6zM5 9v12h14V9M9 21v-7h6v7'],
  garage:['#e0ccff','M3 21V8l9-5 9 5v13M7 21V11h10v10M7 15h10M7 18h10'],
  repair:['#ffe097','M13 6a6 6 0 0 0 0 5l-9 8 2 2 9-8a6 6 0 0 0 6-7l-3 3-3-3 3-3a6 6 0 0 0-5 3'],
};
const fold = (s:string) => s.normalize('NFKC').toLowerCase().replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96)).replace(/[\s.・'’ー-]/g,'');
function element<K extends keyof HTMLElementTagNameMap>(tag:K,cls:string,text='') {
  const el=document.createElement(tag);
  el.className=cls; el.textContent=text;
  return el;
}

export function setupMap() {
  const root=document.querySelector<HTMLElement>('.atlas')!;
  const ja=document.documentElement.lang==='ja';
  const t=(j:string,e:string)=>ja?j:e;
  const get=<E extends HTMLElement=HTMLElement>(selector:string)=>root.querySelector<E>(selector)!;
  const {pins,towns}=JSON.parse(get('#atlas-data').textContent!) as {pins:Pin[],towns:typeof import('./mapData').towns};
  const select=get<HTMLSelectElement>('select'), search=get<HTMLInputElement>('input');
  const hide=get('.atlas-hide'), panel=get('.atlas-panel'), detail=get('.atlas-detail');
  const list=get('.atlas-list'), reset=get('.atlas-reset'), status=get('output');
  const options=new Map(Array.from(select.options,o=>[o.value,o.text]));
  const params=new URLSearchParams(location.search);
  const initial=pins.find(p=>p.id===params.get('pin'));
  const group=params.get('group') ?? 'all';
  select.value=options.has(group) ? group : 'all';
  search.value=params.get('q') ?? '';
  let item=params.get('item') ?? '';
  const itemPin=pins.find(p=>item && p.item===item && p.group===select.value);
  if(itemPin) search.value=itemPin.name;
  else item='';
  let remaining=params.get('remaining')==='1';
  const key='map:checked';
  let checked=new Set(read(key)), selected:Pin|undefined;
  let filtered:Pin[]=[], inView=true, limit=30;
  const map=L.map(get('#leonida'),{
    crs:L.CRS.Simple, zoomControl:false, attributionControl:false, minZoom:-1,maxZoom:8,
    zoomSnap:.25,zoomDelta:1,maxBounds:[[-845,120],[-115,680]],maxBoundsViscosity:.9,
    doubleClickZoom:true,zoomAnimation:false,fadeAnimation:false,markerZoomAnimation:false,
    scrollWheelZoom:true,preferCanvas:true,
  }).setView([-482,496],3.5);
  L.control.zoom({position:'topright',zoomInTitle:t('拡大','Zoom in'),zoomOutTitle:t('縮小','Zoom out')}).addTo(map);
  const loading=get('.atlas-load');
  addTerrain(map).then(()=>loading.hidden=true).catch(()=>{
    loading.textContent=t('背景の読み込みに失敗しました。再読み込みしてください。','Map background unavailable. Reload to retry.');
  });
  const labels=L.layerGroup().addTo(map);
  const marks=L.layerGroup().addTo(map);
  const townName=(i:number)=>ja ? jpTowns[towns[i].name] ?? towns[i].name : towns[i].name;
  const area=new Map(pins.map(p=>{
    const d=towns.map(c=>Math.hypot(p.x-c.x,p.y-c.y));
    return [p,d.indexOf(Math.min(...d))];
  }));
  const name=(p:Pin)=>ja ? p.alias || japaneseLabel(p.name) : p.name;
  const nearby=(p:Pin)=>t(townName(area.get(p)!)+' 方面','Near '+townName(area.get(p)!));
  const index=new Map(pins.map(p=>{
    const town=towns[area.get(p)!].name;
    return [p,fold([p.name,p.alias,japaneseLabel(p.name),p.type,options.get(p.group),town,jpTowns[town]].join(' '))];
  }));
  const deepLink=(p:Pin)=>'/' + (ja?'ja':'en') + '/' + p.group + 's/?item=' + encodeURIComponent(p.item);
  function sync() {
    const url=new URL(location.href);
    for(const [k,v] of Object.entries({group:select.value==='all'?'':select.value,q:item?'':search.value,item,
      remaining:remaining?'1':'',pin:selected?.id ?? ''})) {
      if(v) url.searchParams.set(k,v);
      else url.searchParams.delete(k);
    }
    if (url.href!==location.href) history.replaceState(null,'',url);
    const language=document.querySelector<HTMLAnchorElement>('a.language');
    if (language) language.search=url.search;
  }
  function fit(points:Pin[]) {
    if(!points.length) return;
    const bounds=L.latLngBounds(points.map(coords));
    map.fitBounds(bounds,{padding:[28,28],maxZoom:6,animate:false});
  }
  function hideDetail(){
    selected=undefined;
    panel.hidden=true;
    detail.replaceChildren();
  }
  function action(p:Pin,compact=false) {
    const done=checked.has(p.id);
    const label=done?t('チェック済み','Checked'):t('チェックする','Check off');
    const button=element('button','atlas-check',compact?(done?'✓':''):(done?'✓ ':'')+label);
    button.setAttribute('aria-pressed',String(done));
    button.setAttribute('aria-label',compact ? name(p)+t('のチェック',' check') : label+' '+name(p));
    button.onclick=()=>{
      toggleItem(key,p.id);
      checked=new Set(read(key));
      if(remaining && checked.has(p.id)) hideDetail();
      filter(false);
      if(selected===p) showDetail(p);
      else if(!panel.hidden && !selected) hideDetail();
    };
    return button;
  }
  function showDetail(p:Pin) {
    const heading=element('strong','',name(p));
    const note=element('small','',options.get(p.group)+' · '+nearby(p));
    const actions=element('div','atlas-actions');
    actions.append(action(p));
    if(p.item) {
      const link=element('a','',t('図鑑で見る','Catalog')+' →');
      link.href=deepLink(p); actions.append(link);
    }
    detail.replaceChildren(note,heading);
    if (name(p)!==p.name) detail.append(element('small','',p.name));
    detail.append(actions);
    panel.hidden=false;
  }
  function focusPin(p:Pin,fromList=false) {
    selected=p;
    showDetail(p);
    const zoom=Math.max(5,map.getZoom());
    const offset=Math.min(panel.offsetHeight/2,map.getSize().y*.23);
    map.setView(map.unproject(map.project(coords(p),zoom).add([0,offset]),zoom),zoom,{animate:false});
    draw();
    sync();
    if(fromList && matchMedia('(max-width: 800px)').matches) get('.atlas-map').scrollIntoView({block:'nearest'});
  }
  function pinRow(p:Pin) {
    const row=element('div','atlas-row');
    const target=element('button','atlas-target');
    target.style.setProperty('--pin',icons[p.group][0]);
    target.append(element('strong','',name(p)),element('small','',options.get(p.group)+' · '+nearby(p)));
    target.onclick=()=>focusPin(p,true);
    row.append(target,action(p,true));
    return row;
  }
  function renderList() {
    const visible=inView?filtered.filter(p=>map.getBounds().contains(coords(p))):filtered;
    const center=map.getCenter();
    const dist=(p:Pin)=>Math.hypot(p.x-center.lng,p.y+center.lat);
    const ordered=inView ? visible.sort((a,b)=>dist(a)-dist(b)) : visible;
    for(const b of root.querySelectorAll<HTMLButtonElement>('[data-list]')){
      b.setAttribute('aria-pressed',String(inView===(b.dataset.list==='bounds')));
    }
    list.replaceChildren(...ordered.slice(0,limit).map(pinRow));
    if(!visible.length) list.append(element('p','',filtered.length?t('この範囲に地点がありません。「全域」で表示できます。','No points here. Use Fit map.'):t('条件に合う地点がありません。','No matches.')));
    if(visible.length>limit) {
      const more=element('button','atlas-more',t('さらに表示','Show more')+' · '+limit+'/'+visible.length);
      more.onclick=()=>{limit+=30;renderList();};
      list.append(more);
    }

  }
  function groupClick(group:Pin[]){
    if(group.length===1) return focusPin(group[0]);
    hideDetail(); sync();
    const distance=map.getBoundsZoom(L.latLngBounds(group.map(coords)),false,L.point(70,70));
    if(map.getZoom()>=8 || distance===8 && group.every(p=>p.x===group[0].x&&p.y===group[0].y)){
      detail.replaceChildren(...group.map(pinRow));
      panel.hidden=false;
    } else {
      map.setView(L.latLngBounds(group.map(coords)).getCenter(),Math.min(8,Math.max(map.getZoom()+1,distance)),{animate:false});
    }
  }
  function marker(group:Pin[],where:L.LatLngExpression){
    const p=group[0],single=group.length===1;
    const done=group.every(v=>checked.has(v.id));
    const [color,path]=icons[p.group];
    const pin=element('span','atlas-dot'+(single?'':' bundle')+(done?' checked':'')+(selected===p?' current':''));
    pin.style.setProperty('--pin',single||group.every(v=>v.group===p.group)?color:'#eeeeff');
    if(!single) pin.textContent=String(group.length);
    else if(done) pin.textContent='✓';
    else pin.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><path d="'+path+'"/></svg>';
    const title=single?name(p):group.length+t('地点を表示',' locations');
    const m=L.marker(where,{title,autoPanOnFocus:false,icon:L.divIcon({className:'atlas-marker',html:pin,iconSize:[38,38]}),zIndexOffset:selected===p?1000:0});
    m.on('click',()=>groupClick(group)).addTo(marks);
    m.getElement()?.setAttribute('aria-label',title);
    m.getElement()?.addEventListener('keydown',event=>{
      if(event.key==='Enter'||event.key===' ') {
        event.preventDefault();event.stopPropagation();
        groupClick(group);
        if(!panel.hidden) get('.atlas-close').focus({preventScroll:true});
      }
    });
  }
  function draw() {
    labels.clearLayers(); marks.clearLayers();
    const bounds=map.getBounds();
    // Cluster in screen space. Keep the selected point individually accessible at every scale.
    const buckets=new Map<string,{center:L.Point;group:Pin[]}>();
    const radius=43;
    for (const p of filtered){
      if(!bounds.contains(coords(p))||p===selected) continue;
      const pos=map.latLngToContainerPoint(coords(p));
      const x=Math.floor(pos.x/radius),y=Math.floor(pos.y/radius);
      let found=false;
      for(let i=x-1;i<=x+1&&!found;i++) for(let j=y-1;j<=y+1;j++){
        const cell=buckets.get(i+','+j);
        if(cell && cell.center.distanceTo(pos)<radius) { cell.group.push(p); found=true; break; }
      }
      if(!found){
        const id=x+','+y;
        if(buckets.has(id)) buckets.get(id)!.group.push(p);
        else buckets.set(id,{center:pos,group:[p]});
      }
    }
    for (const {group} of buckets.values()) marker(group,coords(group[0]));
    if(selected) marker([selected],coords(selected));
    const obstacles=Array.from(buckets.values(),cell=>cell.center);
    if(selected) obstacles.push(map.latLngToContainerPoint(coords(selected)));
    const textPositions:L.Point[]=[];
    const size=map.getSize();
    towns.forEach((town,i)=>{
      if(!bounds.contains(coords(town)))return;
      const center=map.latLngToContainerPoint(coords(town));
      const half=townName(i).length*(ja?7:4)+4;
      const pos=[0,-29,29,-55,55].map(y=>center.add([0,y])).find(v=>
        v.x>half && v.x<size.x-half && v.y>13 && v.y<size.y-13 &&
        !(v.x+half>size.x-56 && v.y<160) &&
        !obstacles.some(p=>Math.abs(p.x-v.x)<half+16 && Math.abs(p.y-v.y)<27) &&
        !textPositions.some(p=>Math.abs(p.x-v.x)<half+48&&Math.abs(p.y-v.y)<35));
      if(!pos)return;
      textPositions.push(pos);
      const html=element('span','',townName(i));
      L.marker(map.containerPointToLatLng(pos),{pane:'overlayPane',interactive:false,keyboard:false,
        icon:L.divIcon({className:'atlas-town',iconSize:[160,24],html})}).addTo(labels);
    });
    renderList();
  }
  function filter(reframe:boolean) {
    const group=select.value;
    const terms=search.value.trim().split(/\s+/).map(fold).filter(Boolean);
    const scope=pins.filter(p=>group==='all'||p.group===group);
    const count=scope.filter(p=>checked.has(p.id)).length;
    filtered=scope.filter(p=>(!remaining||!checked.has(p.id))&&(item?p.item===item:terms.every(term=>index.get(p)!.includes(term))));
    hide.setAttribute('aria-pressed',String(remaining));
    const progress=group==='underwater' ? count+'/33 · '+Math.floor(count*100/33)+'%' : t('チェック済み ','Checked ')+count;
    status.textContent=filtered.length+t('地点',' points')+'　'+progress;
    reset.hidden=group==='all'&&!terms.length&&!remaining;
    if(reframe) {
      hideDetail(); limit=30; list.scrollTop=0;
      fit(filtered);
    }
    sync(); draw();
  }
  select.onchange=()=>{item='';search.value='';filter(true);};
  search.oninput=()=>{item='';filter(true);};
  hide.onclick=()=>{remaining=!remaining;filter(true);};
  reset.onclick=()=>{select.value='all';item='';search.value='';remaining=false;filter(true);};
  get('.atlas-fit').onclick=()=>{hideDetail();sync();fit(filtered);draw();};
  function close(){hideDetail();sync();draw();}
  get('.atlas-close').onclick=close;
  map.on('click',close);
  root.addEventListener('keydown',e=>{if(e.key==='Escape')close();});
  for(const b of root.querySelectorAll<HTMLButtonElement>('[data-list]')){
    b.onclick=()=>{inView=b.dataset.list==='bounds';limit=30;list.scrollTop=0;renderList();};
  }
  map.on('moveend',()=>{if(inView){limit=30;list.scrollTop=0;}draw();});
  new ResizeObserver(()=>map.invalidateSize({pan:false})).observe(get('#leonida'));
  window.addEventListener('storage',()=>{checked=new Set(read(key));hideDetail();filter(false);});
  filter(!!(item || search.value || select.value!=='all' || remaining));
  if (initial && filtered.includes(initial)) focusPin(initial);
}
