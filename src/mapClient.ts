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
// Original 24-unit silhouettes. Marker artwork is shared by the map and its compact index.
const car = 'M2 10H.5V8h3l1.4-3.2Q5.3 3.5 7 3.5h10q1.7 0 2.1 1.3L20.5 8h3v2H22l1 2v8.5h-4v-2H5v2H1V12zM5.8 9.5h12.4l-1.5-4H7.3zM3.3 12v2.6h5L7 12.8zM20.7 12l-3.7.8-1.3 1.8h5z';
const shop = '#f3d4d4';
type SymbolStyle = { paper:string; shape:string; ink?:string };
const symbols:Record<string,SymbolStyle> = {
  ammo:{paper:shop,shape:'M4 5h1V3.8h2V5h13V4h2v1h1v5h-4l-1 2h-3l-1 3H9l-2 5H1l3.5-10H3V7zM10 11l-.5 2.3h3L13 11z'},
  spray:{paper:shop,shape:'M4 4h5v5H4zM10.5 5.2L22 1.5V12L10.5 8zM4 10.5h5L12 14v8H1v-8z'},
  repair:{paper:'#19151a',ink:shop,shape:car},
  garage:{paper:'#15141a',ink:'#fff9f4',shape:'M1 21V6l11-3 11 3v15h-2.5V8.5h-17V21zM6 11h12v2H6zm0 4h12v2H6zm0 4h12v2H6z'},
  vehicle:{paper:'#f7f4ef',shape:car},
  standout:{paper:'#ffdf79',shape:car},
  weapon:{paper:'#b4e9ff',shape:'M10.5 0h3v3A9 9 0 0 1 21 10.5h3v3h-3a9 9 0 0 1-7.5 7.5v3h-3v-3A9 9 0 0 1 3 13.5H0v-3h3A9 9 0 0 1 10.5 3zM12 5.7a6.3 6.3 0 1 0 .01 0M12 9.5a2.5 2.5 0 1 0 .01 0'},
  underwater:{paper:'#a4dfff',shape:'M10.5 8a4 4 0 1 1 3 0V10h4v2.5h-4v7q4-1 5-4l-2-1 6-2v6l-1.8-1.2Q18 22 12 23 6 22 3.3 17.3L1.5 18.5v-6l6 2-2 1q1 3 5 4v-7h-4V10h4zM12 3a1.6 1.6 0 1 0 .01 0'},
  package:{paper:'#ffe09a',shape:'M1.5 7L12 2l10.5 5L12 12zM1.5 9.4L11 14v9l-9.5-5zM13 14l9.5-4.6V18L13 23z'},
  safe:{paper:'#abe6c1',shape:'M1 3h22v17h-2v2h-3v-2H6v2H3v-2H1zM9 6a5.5 5.5 0 1 0 .01 0M9 9a2.5 2.5 0 1 0 .01 0M18 8v7h2V8z'},
  stunt:{paper:'#ffc89e',shape:'M1 21l21-12v12zM1 12L13 5l-2-3 9 .3-4 8-1.6-3L2.5 14z'},
  flamingo:{paper:'#ffabd2',shape:'M1 10h12c1 0 1-1 0-3-3-6 5-9 8-4l2 4-5-1.5c-1-2-3-1-2 1.2 3 6 0 9-4 10V23h-2v-5l-4 4-1.5-1.5L8 17Q4 16 1 10z'},
};
function symbolKey(p:Pin) {
  if (p.type==="Pay 'n' Spray") return 'spray';
  if (p.type==='Standout vehicle') return 'standout';
  return p.group;
}
function symbol(p:Pin) {
  const key=symbolKey(p);
  const {paper,shape,ink}=symbols[key];
  const badge=element('span','atlas-symbol');
  badge.dataset.symbol=key;
  badge.setAttribute('aria-hidden','true');
  badge.style.setProperty('--paper',paper);
  if(ink) badge.style.setProperty('--ink-color',ink);
  badge.innerHTML='<svg viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd"><path d="'+shape+'"/></svg>';
  return badge;
}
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
    target.append(symbol(p),element('strong','',name(p)),element('small','',options.get(p.group)+' · '+nearby(p)));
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
    const uniform=group.every(v=>symbolKey(v)===symbolKey(p));
    const pin=element('span','atlas-dot'+(single?'':' bundle')+(done?' checked':'')+(selected===p?' current':''));
    if(uniform) pin.append(symbol(p));
    else pin.classList.add('mixed');
    if(!single) pin.append(element('span','atlas-count',String(group.length)));
    const title=(single?name(p):group.length+t('地点を表示',' locations'))+(done?t('（チェック済み）',' (checked)'):'');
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
