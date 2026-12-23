import * as L from 'leaflet';
import type { pins } from './mapData';
import { addTerrain } from './mapTerrain';
import landmarks from './data/map/landmarks.json';
import { japaneseLabel } from './mapLabels';
import { read, toggleItem, write } from './storage';
import { bearing, bindPosition, savedPosition, savePosition } from './mapPosition';
import { inSafeGuide, labId, matchesSafe, safeName, safeReadout, safeTag, shedId, shedTerms } from './mapSafes';
import { routes } from './mapRoutes';
import { trackTool } from './toolMetrics';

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
type SymbolStyle = { paper:string; shape:string; ink?:string; line?:boolean };
const mint='#93f1ce', blue='#aedbff', gold='#ffdf79';
const line=(shape:string,paper=shop):SymbolStyle=>({shape,paper,line:true});
const cash='M5 5h14l3 14H2zM5 10h14M7 15h3m4 0h3M4 2h16';
const symbols:Record<string,SymbolStyle> = {
  bank:{paper:mint,shape:'M1 7l11-6 11 6v2H1zM3 10h4v9H3zm7 0h4v9h-4zm7 0h4v9h-4zM1 20h22v3H1z'},
  atm:line(cash,mint),towatm:line(cash,gold),
  loan:line('M19 6H8a3 3 0 0 0 0 6h8a3 3 0 0 1 0 6H5M12 2v20',mint),
  store:{paper:shop,shape:'M2 9l2-6h16l2 6v2H2zM3 13h18v8h-7v-6h-4v6H3z'},
  liquor:line('M9 2h6m-5 0v6l-3 4v10h10V12l-3-4V2M8 14h8'),
  electronics:line('M6 2h12v20H6zM7 17h10'),
  fence:line('M2 12L12 2h9v9L11 21zM16 7h.1',mint),
  gas:line('M2 21h13M4 20V3h9v17M4 10h9m0 3h2c4 0 0 6 4 6q2 0 2-2V8l-4-4M19 6v4h2'),
  wash:line('M3 19v-6l3-4h12l3 4v6zM6 16h1m10 0h1M6 3v2m6-3v3m6-2v2'),
  charge:{paper:mint,shape:'M13 1h6l-5 8h7L6 23l4-10H3z'},
  dealer:{paper:'#efb5ff',shape:car},rental:line('M13 8a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 12l10 10m-6-6 3-3m0 6 3-3'),
  parking:{paper:blue,shape:'M5 2h9a7 7 0 0 1 0 14h-4v6H5zM10 6v6h4a3 3 0 0 0 0-6z'},
  clothes:{paper:shop,shape:'M1 5l7-3q4 6 8 0l7 3v6h-4v11H5V11H1z'},
  shoes:line('M3 7l5 2 4-4 5 7 5 2v5H2zM3 16h18'),
  hair:line('M9 6a3 3 0 1 0-6 0 3 3 0 0 0 6 0M9 18a3 3 0 1 0-6 0 3 3 0 0 0 6 0M9 8l12 11M9 16 21 5'),
  tattoo:line('M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z'),
  food:line('M3 3v7h8V3m-4 0v18m13 0V3q-5 2-5 11h5'),
  cafe:line('M3 5h14v8q0 4-4 4H7q-4 0-4-4zM17 7q10 0 0 6M3 21h15'),
  streetfood:line('M2 10q1-11 19-5L20 9M2 10h19M2 14h19M3 18l2 3h14l2-3'),
  bar:line('M2 4h20L12 14zM12 14v7m-5 0h10M8 9h8'),
  club:line('M9 17V6l12-3v12M9 17a3 3 0 1 1-6 0 3 3 0 0 1 6 0m12-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0','#ddbcff'),
  gym:line('M2 9v6M5 6v12M5 12h14M19 6v12M22 9v6','#ddbcff'),
  hospital:{paper:'#fff3f5',ink:'#b01a3c',shape:'M9 2h6v7h7v6h-7v7H9v-7H2V9h7z'},
  police:line('M3 6l9-4 9 4v5q0 7-9 11-9-4-9-11zM9 11h6m-3-3v6',blue),
  fire:{paper:'#ffad9d',shape:'M11 1q8 5 6 12l3-4c6 16-20 20-17 4l4-6 1 5q5-4 3-11z'},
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
  const paint=symbols[key].line?'fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"':'fill="currentColor" fill-rule="evenodd"';
  badge.innerHTML='<svg viewBox="0 0 24 24" '+paint+'><path d="'+shape+'"/></svg>';
  return badge;
}
const fold = (s:string) => s.normalize('NFKC').toLowerCase().replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96)).replace(/[\s.・'’ー-]/g,'');
function element<K extends keyof HTMLElementTagNameMap>(tag:K,cls:string,text='') {
  const el=document.createElement(tag);
  el.className=cls; el.textContent=text;
  return el;
}

export type MapData = {
  pins:Pin[];
  towns:typeof import('./mapData').towns;
  related?:ReturnType<typeof import('./guideMaps').guideIndex>;
};
export function setupMap(root=document.querySelector<HTMLElement>('.atlas')!,preview?:MapData) {
  const ja=document.documentElement.lang==='ja';
  const t=(j:string,e:string)=>ja?j:e;
  const get=<E extends HTMLElement=HTMLElement>(selector:string)=>root.querySelector<E>(selector)!;
  const {pins:source,towns,related={}}:MapData=preview??JSON.parse(get('#atlas-data').textContent!);
  const fullLink=root.querySelector<HTMLAnchorElement>('.map-full');
  const original=new URL(fullLink?.href??location.href);
  const params=original.searchParams;
  const initial=source.find(p=>p.id===params.get('pin'));
  const pins=preview&&initial?[initial]:source;
  const select=get<HTMLSelectElement>('select'), search=get<HTMLInputElement>('input');
  const hide=get('.atlas-hide'), panel=get('.atlas-panel'), detail=get('.atlas-detail');
  const list=get('.atlas-list'), reset=get('.atlas-reset'), status=get('output');
  const options=new Map(Array.from(select?.options??[],o=>[o.value,o.text] as const));
  const shops=new Set(Array.from(select?.options??[]).filter(o=>o.dataset.place).map(o=>o.value));
  if(preview) options.set(pins[0].group,root.dataset.name!);
  const pick=get<HTMLButtonElement>('.atlas-pick'), forget=get('.atlas-forget');
  const centerButton=get('.atlas-center'), prompt=get('.atlas-prompt');
  const jump=get('.atlas-jump');
  let origin=savedPosition(), picking=false;
  let mode:'near'|'bounds'|'all'=origin?'near':'bounds';
  const group=params.get('group') ?? 'all';
  const choices=Array.from(root.querySelectorAll<HTMLInputElement>('.atlas-options-panel input'));
  const plans=preview?[]:routes(pins,ja);
  const activePlan=()=>plans.find(r=>'route-'+r.id===select?.value);
  let custom=choices.map(c=>c.value).filter(k=>params.get('groups')?.split(',').includes(k));
  let stars=new Set(read('map:stars'));
  const routeBar=get('.atlas-route');
  const checkId=(p:Pin)=>activePlan()?.id==='evergreen'?'evergreen-'+p.id:p.id;
  const safeFilters=get('.atlas-safe-filters');
  const safeButtons=Array.from(root.querySelectorAll<HTMLButtonElement>('[data-safe]'));
  let safeFilter=group==='safe' && safeButtons.some(b=>b.dataset.safe===params.get('safe'))?params.get('safe')!:'';
  if(!preview) {
    select.value=options.has(group) ? group : 'all';
    if(group==='custom'&&!custom.length) select.value='all';
    if(activePlan()) mode='all';
    search.value=params.get('q') ?? '';
  }
  let item=params.get('item') ?? '';
  const itemPin=pins.find(p=>item && p.item===item && p.group===group);
  if(itemPin) search.value=itemPin.name;
  else item='';
  let remaining=params.get('remaining')==='1';
  const key='map:checked';
  let checked=new Set(read(key)), selected:Pin|undefined;
  let filtered:Pin[]=[], limit=30;
  const map=L.map(get('.atlas-surface'),{
    crs:L.CRS.Simple, zoomControl:false, attributionControl:false, minZoom:-1,maxZoom:8,
    zoomSnap:.25,zoomDelta:1,maxBounds:[[-845,120],[-115,680]],maxBoundsViscosity:.9,
    doubleClickZoom:true,tapHold:false,zoomAnimation:false,fadeAnimation:false,markerZoomAnimation:false,
    scrollWheelZoom:!preview,preferCanvas:true,
  }).setView([-482,496],3.5);
  L.control.zoom({position:'topright',zoomInTitle:t('拡大','Zoom in'),zoomOutTitle:t('縮小','Zoom out')}).addTo(map);
  const loading=get('.atlas-load');
  const theme=get<HTMLButtonElement>('.atlas-theme');
  function applyTheme() {
    const day=read('map:theme')[0]==='day';
    theme.title=day?t('夜間の地図に切り替え','Switch to night map'):t('昼間の地図に切り替え','Switch to day map');
    theme.setAttribute('aria-pressed',String(day));
    const surface=map.getContainer();
    if (surface.classList.contains('atlas-day')===day) return;
    surface.classList.toggle('atlas-day',day);
    map.fire('atlas-theme');
  }
  theme.onclick=()=>{
    write('map:theme',theme.getAttribute('aria-pressed')==='true'?[]:['day']);
    document.dispatchEvent(new Event('map-theme'));
  };
  document.addEventListener('map-theme',applyTheme);
  applyTheme();
  addTerrain(map).then(()=>loading.hidden=true).catch(()=>{
    loading.textContent=t('背景の読み込みに失敗しました。再読み込みしてください。','Map background unavailable. Reload to retry.');
  });
  const labels=L.layerGroup().addTo(map);
  const marks=L.layerGroup().addTo(map);
  const guides=L.layerGroup().addTo(map);
  map.on('atlas-theme',drawGuides);
  const measure=document.createElement('canvas').getContext('2d')!;
  const family=getComputedStyle(map.getContainer()).fontFamily;
  const isNear=()=>mode==='near' && !!origin && !activePlan();
  const distance=(p:Pin)=>origin?Math.hypot(p.x-origin.lng,p.y+origin.lat):0;
  const orderedNear=()=>filtered.slice().sort((a,b)=>distance(a)-distance(b));
  const townName=(i:number)=>ja ? jpTowns[towns[i].name] ?? towns[i].name : towns[i].name;
  const areas=new Map<Pin,number>();
  function area(p:Pin) {
    const cached=areas.get(p);
    if(cached!==undefined) return cached;
    let closest=0, distance=Infinity;
    for(let i=0;i<towns.length;i++) {
      const d=(p.x-towns[i].x)**2+(p.y-towns[i].y)**2;
      if(d<distance) { closest=i; distance=d; }
    }
    areas.set(p,closest);
    return closest;
  }
  const name=(p:Pin)=>{
    const label=ja?p.alias||japaneseLabel(p.name):p.name;
    if(inSafeGuide(p)) return safeName(p,ja,label);
    return ['atm','towatm','charge'].includes(p.group)?label+' #'+p.id.split('-').at(-1):label;
  };
  function nearby(p:Pin) {
    const ref=p.hint?.reference;
    if (!ref) return t(townName(area(p))+' 方面','Near '+townName(area(p)));
    const direction=bearing(L.latLng(-ref.y,ref.x),p,ja,false);
    return t(ref.name[0]+'の'+direction,direction+' of '+ref.name[1]);
  }
  const index=new Map<Pin,string>();
  function keywords(p:Pin) {
    const cached=index.get(p);
    if(cached) return cached;
    const town=towns[area(p)].name;
    const text=fold([name(p),p.name,p.alias,japaneseLabel(p.name),p.type,options.get(p.group),town,jpTowns[town],
      p.hint?.landmark?.join(' '),p.hint?.entrance?.join(' '),p.hint?.reference?.name.join(' '),
      p.safe?.cash,p.safe?.cashMax,p.safe?.mode==='fixed'?p.safe.codes?.[0]:'',p.id==='safe-079'?'Evergreen Cabin エバーグリーンキャビン 7304':'',
      p.id===shedId?shedTerms:p.id===labId?'Pelican Valley Crab research outpost ペリカンバレー':''].join(' '));
    index.set(p,text);
    return text;
  }
  const deepLink=(p:Pin)=>'/' + (ja?'ja':'en') + '/' + p.group + 's/?item=' + encodeURIComponent(p.item);
  function sync() {
    if(fullLink) {
      const url=new URL(original);
      if(selected) url.searchParams.set('pin',selected.id);
      fullLink.href=url.href;
      return;
    }
    const url=new URL(location.href);
    for(const [k,v] of Object.entries({group:select.value==='all'?'':select.value,q:item?'':search.value,item,
      remaining:remaining?'1':'',pin:selected?.id ?? '',safe:safeFilter,groups:select.value==='custom'?custom.join(','):''})) {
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
    const maxZoom=points.length===1 && points[0].hint?.reference ? 5 : 6;
    map.fitBounds(bounds,{paddingTopLeft:[28,28],paddingBottomRight:[72,28],maxZoom,animate:false});
  }
  function frameNearby(destination?:Pin) {
    if(!origin) return;
    const points=destination?[destination]:orderedNear().slice(0,4);
    const bounds=L.latLngBounds([origin,...points.map(coords)]);
    const bottom=destination ? panel.offsetHeight+40 : 35;
    map.fitBounds(bounds,{paddingTopLeft:[32,36],paddingBottomRight:[78,bottom],maxZoom:destination?8:6,animate:false});
  }
  function positionUI() {
    pick.hidden=false;
    pick.setAttribute('aria-pressed',String(picking));
    pick.querySelector('span')!.textContent=picking?t('キャンセル','Cancel'):origin?t('現在地を変更','Move pin'):t('現在地を指定','Set position');
    centerButton.hidden=forget.hidden=!origin||picking;
    prompt.hidden=!picking;
    if(!preview) jump.hidden=!isNear()||picking;
    root.classList.toggle('is-picking',picking);
  }
  function setOrigin(point:L.LatLng) {
    trackTool('map','position');
    origin=point; picking=false; mode='near';
    savePosition(point);positionUI();
    if(preview) root.dispatchEvent(new CustomEvent('map-position',{bubbles:true}));
    if(!preview&&select.value==='all'&&!search.value.trim()) select.value='shops';
    if(activePlan()) mode='all';
    filter(true);
    if(preview) focusPin(orderedNear()[0]);
  }
  function startPicking(){
    picking=!picking;
    if(picking) {hideDetail();sync();draw();}
    positionUI();
    if(picking && matchMedia('(max-width:800px)').matches) get('.atlas-map').scrollIntoView({block:'nearest'});
  }
  function drawGuides(){
    guides.clearLayers();
    const plan=activePlan();
    if(plan && filtered.length>1) L.polyline(filtered.map(coords),{color:map.getContainer().classList.contains('atlas-day')?'#903966':'#ffcf68',weight:2.5,dashArray:'5 6',interactive:false}).addTo(guides);
    if(!origin) return;
    if(isNear()&&selected) {
      const points=[origin,L.latLng(coords(selected))];
      L.polyline(points,{color:'#10162a',weight:6,opacity:.82,interactive:false}).addTo(guides);
      L.polyline(points,{color:'#72fff1',weight:3,opacity:1,dashArray:'6 7',interactive:false}).addTo(guides);
    }
    L.marker(origin,{interactive:false,keyboard:false,zIndexOffset:2000,
      icon:L.divIcon({className:'atlas-origin',iconSize:[16,16]})}).addTo(guides);
  }
  function hideDetail(){
    selected=undefined;
    panel.hidden=true;
    detail.replaceChildren();
  }
  function action(p:Pin,compact=false) {
    const done=checked.has(checkId(p));
    const label=done?t('チェック済み','Checked'):t('チェックする','Check off');
    const button=element('button','atlas-check',compact?(done?'✓':''):(done?'✓ ':'')+label);
    button.setAttribute('aria-pressed',String(done));
    button.setAttribute('aria-label',compact ? name(p)+t('のチェック',' check') : label+' '+name(p));
    button.onclick=()=>{
      toggleItem(key,checkId(p));
      trackTool('map','check');
      checked=new Set(read(key));
      if(remaining && checked.has(checkId(p))) hideDetail();
      filter(false);
      if(selected===p) showDetail(p);
      else if(!panel.hidden && !selected) hideDetail();
    };
    return button;
  }
  function showDetail(p:Pin) {
    const heading=element('strong','',name(p));
    const plan=activePlan();
    if(plan) heading.textContent=(plan.pins.indexOf(p)+1)+'. '+(plan.labels?.get(p.id)??name(p));
    const note=element('small','',options.get(p.group)+' · '+nearby(p));
    if(isNear()) note.prepend(element('b','atlas-direction',bearing(origin!,p,ja)+'  '));
    const actions=element('div','atlas-actions');
    actions.append(action(p));
    const star=element('button','atlas-star',stars.has(p.id)?'★':'☆');
    star.setAttribute('aria-label',t('地点を保存','Save place'));
    star.setAttribute('aria-pressed',String(stars.has(p.id)));
    star.onclick=()=>{
      toggleItem('map:stars',p.id);
      stars=new Set(read('map:stars'));
      if(select?.value==='stars'&&!stars.has(p.id)) hideDetail();
      filter(false);
      if(selected===p) showDetail(p);
    };
    const share=element('button','atlas-copy',t('リンク','Copy link'));
    share.onclick=async()=>{
      const link=new URL((ja?'/ja/':'/en/')+'map/',location.origin);
      link.search=new URLSearchParams({group:plan?'route-'+plan.id:p.group,pin:p.id}).toString();
      try { await navigator.clipboard.writeText(link.href); share.textContent=t('コピー済み','Copied'); }
      catch { window.prompt(t('リンクをコピー','Copy link'),link.href); }
    };
    actions.append(star,share);
    if(p.item) {
      const link=element('a','',t('図鑑で見る','Catalog')+' →');
      link.href=deepLink(p); actions.append(link);
    }
    detail.replaceChildren(note,heading);
    if (p.hint) {
      const box=element('dl','atlas-hints');
      for (const key of ['landmark','entrance'] as const) {
        const line=p.hint[key];
        if (!line) continue;
        const label=key==='landmark'?t('目印','Look for'):t('入口','Entry');
        box.append(element('dt','',label),element('dd','',line[ja?0:1]));
      }
      detail.append(box);
    }
    if(inSafeGuide(p)||p.bank) detail.append(safeReadout(p,ja));
    else if (name(p)!==p.name && !['atm','charge'].includes(p.group)) detail.append(element('small','',p.name));
    if(!plan && ['store','liquor','loan','gas'].includes(p.group)) {
      detail.append(element('small','',t('暗証番号が必要な店舗金庫は毎回、現地のメモや店員から確認。','If a shop safe needs a code, check notes or ask staff each time.')));
    }
    if(p.id===labId||p.id===shedId) {
      const link=element('a','atlas-pair',p.id===labId?t('桟橋小屋の扉へ →','Boathouse door →'):t('研究所の金庫へ →','Lab safe →'));
      link.href=(ja?'/ja/':'/en/')+'map/?group=safe&pin='+(p.id===labId?shedId:labId);
      actions.append(link);
    }
    detail.append(actions);
    const matches=['pin:'+p.id,'type:'+p.type,'group:'+p.group,...(p.id===shedId?['group:safe']:[])].flatMap(k=>related[k]??[]);
    const links=[...new Map(matches.map(l=>[l.href,l])).values()];
    if(links.length){
      const box=element('details','atlas-related');
      const summary=element('summary','',t('関連攻略','Related guides')+' ('+links.length+')');
      box.append(summary);
      for(const guide of links) {
        const link=element('a','',guide.title);
        link.href=guide.href;
        if(guide.spoiler) link.prepend(element('span','',t('ネタバレ注意','Spoilers')));
        box.append(link);
      }
      box.ontoggle=()=>{panel.scrollTop=box.open?box.offsetTop-8:0;};
      detail.append(box);
    }
    panel.hidden=false;
    panel.scrollTop=0;
  }
  function focusPin(p:Pin,fromList=false) {
    selected=p;
    showDetail(p);
    picking=false;positionUI();
    if(isNear()) frameNearby(p);
    else {
      const zoom=Math.max(5,map.getZoom());
      const offset=Math.min(panel.offsetHeight/2,map.getSize().y*.23);
      map.setView(map.unproject(map.project(coords(p),zoom).add([0,offset]),zoom),zoom,{animate:false});
    }
    draw();
    sync();
    if(fromList && matchMedia('(max-width: 800px)').matches) get('.atlas-map').scrollIntoView({block:'nearest'});
  }
  function pinRow(p:Pin,rank?:number) {
    const row=element('div','atlas-row');
    const target=element('button','atlas-target');
    const sub=element('small','',options.get(p.group)+' · '+nearby(p));
    if(isNear()) sub.prepend(element('b','atlas-direction',bearing(origin!,p,ja)+'  '));
    const plan=activePlan();
    if(plan) rank=plan.pins.indexOf(p)+1;
    target.append(symbol(p),element('strong','',(stars.has(p.id)?'★ ':'')+(rank?rank+'. ':'')+(plan?.labels?.get(p.id)??name(p))),sub);
    if(inSafeGuide(p)||p.bank) target.append(safeReadout(p,ja,true));
    if(p===selected) target.setAttribute('aria-current','true');
    target.onclick=()=>focusPin(p,true);
    row.append(target,action(p,true));
    return row;
  }
  function renderList() {
    if(preview) return;
    const inView=mode==='bounds';
    const visible=inView?filtered.filter(p=>map.getBounds().contains(coords(p))):filtered;
    const center=map.getCenter();
    const dist=(p:Pin)=>Math.hypot(p.x-center.lng,p.y+center.lat);
    const ordered=isNear()?orderedNear():['cash','high'].includes(safeFilter)?
      visible.slice().sort((a,b)=>(b.safe?.cashMax??b.safe?.cash??0)-(a.safe?.cashMax??a.safe?.cash??0)):inView ? visible.sort((a,b)=>dist(a)-dist(b)) : visible;
    for(const b of root.querySelectorAll<HTMLButtonElement>('[data-list]')){
      b.setAttribute('aria-pressed',String(mode===b.dataset.list));
    }
    list.replaceChildren(...ordered.slice(0,limit).map((p,i)=>pinRow(p,isNear()?i+1:undefined)));
    if(!visible.length) list.append(element('p','',select.value==='stars'&&!stars.size?t('地点を開いて☆を押すと、ここに保存できます。','Open a place and tap ☆ to save it.'):filtered.length?t('この範囲に地点がありません。「全域」で表示できます。','No points here. Use Fit map.'):t('条件に合う地点がありません。','No matches.')));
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
      detail.replaceChildren(...group.map(p=>pinRow(p)));
      panel.hidden=false;
    } else {
      map.setView(L.latLngBounds(group.map(coords)).getCenter(),Math.min(8,Math.max(map.getZoom()+1,distance)),{animate:false});
    }
  }
  function marker(group:Pin[],where:L.LatLngExpression){
    const p=group[0],single=group.length===1;
    const done=group.every(v=>checked.has(checkId(v)));
    const uniform=group.every(v=>symbolKey(v)===symbolKey(p));
    const pin=element('span','atlas-dot'+(single?'':' bundle')+(done?' checked':'')+(selected===p?' current':''));
    if(uniform) pin.append(symbol(p));
    else pin.classList.add('mixed');
    if(!single) pin.append(element('span','atlas-count',String(group.length)));
    else if(activePlan()) pin.append(element('span','atlas-step',String(activePlan()!.pins.indexOf(p)+1)));
    else if(stars.has(p.id)) pin.append(element('span','atlas-step','★'));
    const tag=single && inSafeGuide(p) ? safeTag(p,ja,safeFilter):'';
    if(tag && selected!==p){
      const cls=tag.startsWith('$')?'money':p.safe?.mode==='fixed'?'code':'hint';
      pin.append(element('span','safe-tag '+cls,tag));
    }
    const title=(single?name(p)+(tag?' · '+tag:''):group.length+t('地点を表示',' locations'))+(done?t('（チェック済み）',' (checked)'):'');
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
    labels.clearLayers(); marks.clearLayers(); drawGuides();
    const bounds=map.getBounds();
    // Cluster in screen space. Keep the selected point individually accessible at every scale.
    const buckets=new Map<string,{center:L.Point;group:Pin[]}>();
    const safesOnly=preview?pins[0].group==='safe':select.value==='safe';
    const zoom=map.getZoom();
    const dense=!preview && filtered.length>250 && (select.value==='all'||select.value==='shops');
    const radius=dense?Math.max(43,Math.min(104,144-18*zoom)):safesOnly?55:43;
    // Keep a cell's diagonal within the clustering radius. Otherwise two
    // distant corners of one cell could overwrite one another in the Map.
    const cellSize=radius/Math.SQRT2;
    const size=map.getSize();
    // Prefer a visible member as the anchor for each dense cluster, keeping
    // its actual coordinates and counting edge points in a second pass.
    const edge:Pin[]=[];
    for (const p of filtered){
      if(!bounds.contains(coords(p))||p===selected) continue;
      const pos=map.latLngToContainerPoint(coords(p));
      if (dense && (pos.x<18 || pos.y<18 || pos.x>size.x-18 || pos.y>size.y-18 ||
          pos.x<72 && pos.y<116 || pos.x>size.x-72 && pos.y<(origin?215:163))) {
        edge.push(p);
      } else cluster(p,pos);
    }
    for (const p of edge) cluster(p,map.latLngToContainerPoint(coords(p)));
    function cluster(p:Pin,pos:L.Point) {
      const x=Math.floor(pos.x/cellSize),y=Math.floor(pos.y/cellSize);
      let found=false;
      for(let i=x-2;i<=x+2&&!found;i++) for(let j=y-2;j<=y+2;j++){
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
    if(origin) obstacles.push(map.latLngToContainerPoint(origin));
    if(selected) obstacles.push(map.latLngToContainerPoint(coords(selected)));
    const blocked:L.Bounds[]=[
      L.bounds([0,0],[60,105]),
      L.bounds([size.x-60,0],[size.x,origin?205:152])
    ];
    if (!panel.hidden) blocked.push(L.bounds([0,size.y-panel.offsetHeight-15],size));
    if (picking) blocked.push(L.bounds([0,size.y-70],size));
    for (const p of obstacles) blocked.push(L.bounds(p.subtract([22,23]),p.add([22,safesOnly?43:23])));
    function free(box:L.Bounds) {
      return box.min!.x>=4 && box.min!.y>=3 && box.max!.x<size.x-4 && box.max!.y<size.y-3 &&
        !blocked.some(b=>b.intersects(box));
    }
    // This is a landmark for orientation, never another selectable pin or a door.
    const ref=selected?.hint?.reference;
    if (ref && bounds.contains([-ref.y,ref.x])) {
      const pos=map.latLngToContainerPoint([-ref.y,ref.x]);
      const right=pos.y<195?size.x-64:size.x-6;
      const width=ja?82:126;
      const left=Math.min(right-width,Math.max(pos.y<128?60:6,pos.x-width/2));
      if (pos.y>=35 && pos.x<right && (pos.y>=110 || pos.x>=60 && left>=60) && !obstacles.some(o=>o.distanceTo(pos)<31 ||
          (Math.abs(o.x-left-width/2)<width/2+20 && Math.abs(o.y-pos.y+23)<34))) {
        const html=element('span','',ref.name[ja?0:1]);
        html.style.left=(left-pos.x+5)+'px';
        html.style.width=width+'px';
        L.marker([-ref.y,ref.x],{pane:'overlayPane',interactive:false,keyboard:false,
          icon:L.divIcon({className:'atlas-reference',iconSize:[10,10],html})}).addTo(labels);
        blocked.push(L.bounds([left-6,pos.y-38],[left+width+6,pos.y+10]));
      }
    }
    measure.font='750 14px '+family;
    towns.forEach((town,i)=>{
      if(!bounds.contains(coords(town)))return;
      const center=map.latLngToContainerPoint(coords(town));
      const half=Math.ceil(measure.measureText(townName(i)).width/2)+6;
      const box=(v:L.Point)=>L.bounds(v.subtract([half,15]),v.add([half,15]));
      const pos=[0,-40,40,-58,58].map(y=>center.add([0,y])).find(v=>free(box(v)));
      if(!pos)return;
      blocked.push(box(pos));
      const html=element('span','',townName(i));
      L.marker(map.containerPointToLatLng(pos),{pane:'overlayPane',interactive:false,keyboard:false,
        icon:L.divIcon({className:'atlas-town',iconSize:[160,24],html})}).addTo(labels);
    });
    // Background labels never enter search, counts, or the selectable pin layer.
    measure.font='700 12px '+family;
    let budget=Math.max(2,Math.min(14,Math.floor(size.x*size.y/38000)));
    for (const place of landmarks) {
      if (!budget) break;
      if (zoom<place.zoom || !bounds.contains(coords(place))) continue;
      if (ref && place.x===ref.x && place.y===ref.y) continue;
      const name=ja?place.ja:place.en;
      const pos=map.latLngToContainerPoint(coords(place));
      const width=Math.ceil(measure.measureText(name).width)+8;
      const right=L.bounds(pos.subtract([7,14]),pos.add([width+10,14]));
      const left=L.bounds(pos.subtract([width+10,14]),pos.add([7,14]));
      const space=free(right)?right:free(left)?left:null;
      if (!space) continue;
      blocked.push(space);
      budget--;
      const html=element('span','',name);
      html.style[space===right?'left':'right']='10px';
      L.marker(coords(place),{pane:'overlayPane',interactive:false,keyboard:false,
        icon:L.divIcon({className:'atlas-landmark',iconSize:[7,7],html})}).addTo(labels);
    }
    renderList();
  }
  function filter(reframe:boolean) {
    if(preview) {
      filtered=pins;
      if(reframe) {
        hideDetail();
        if(isNear()) frameNearby();
        else fit(pins);
      }
      sync();draw();return;
    }
    const group=select.value;
    if(group!=='safe') safeFilter='';
    safeFilters.hidden=group!=='safe';
    for(const b of safeButtons) b.setAttribute('aria-pressed',String(b.dataset.safe===safeFilter));
    const terms=search.value.trim().split(/\s+/).map(fold).filter(Boolean);
    const plan=activePlan();
    const includesSafe=group==='safe'||(group==='custom'&&custom.includes('safe'));
    const scope=plan?.pins??pins.filter(p=>(group==='all'||p.group===group||(group==='shops'&&shops.has(p.group))
      ||(includesSafe&&inSafeGuide(p))||(group==='custom'&&custom.includes(p.group))||(group==='stars'&&stars.has(p.id)))&&matchesSafe(p,safeFilter));
    const count=scope.filter(p=>checked.has(checkId(p))).length;
    filtered=scope.filter(p=>(!remaining||!checked.has(checkId(p)))&&(item?p.item===item:terms.every(term=>keywords(p).includes(term))));
    get('.atlas-switch').hidden=!!plan;
    routeBar.hidden=!plan;
    get('.atlas-status').hidden=!!plan;
    const customOption=select.querySelector<HTMLOptionElement>('[value=custom]')!;
    customOption.text=group==='custom'?custom.map(k=>options.get(k)).join(' + '):options.get('custom')!;
    if(plan){
      mode='all';
      const next=filtered.find(p=>!checked.has(checkId(p)));
      const button=routeBar.querySelector('button')!;
      button.hidden=!next;
      if(next)button.onclick=()=>focusPin(next,true);
      routeBar.querySelector('span')!.textContent=count+'/'+scope.length+' · '+(count===scope.length?t('完了','Complete'):t('直線での目安','Direct lines'));
    }
    hide.setAttribute('aria-pressed',String(remaining));
    hide.textContent=plan||group==='shops'||shops.has(group)?t('未チェック','Unchecked'):t('未収集のみ','Remaining');
    for(const b of root.querySelectorAll<HTMLButtonElement>('[data-preset]')){
      b.setAttribute('aria-pressed',String(group===b.dataset.preset));
    }
    const progress=group==='underwater' ? count+'/33 · '+Math.floor(count*100/33)+'%' : t('チェック済み ','Checked ')+count;
    status.textContent=filtered.length+t('地点',' points')+'　'+progress;
    reset.hidden=group==='all'&&!terms.length&&!remaining;
    jump.hidden=!isNear()||picking;
    if(reframe) {
      hideDetail(); limit=30; list.scrollTop=0;
      if(isNear()) frameNearby();
      else fit(filtered);
    }
    sync(); draw();
  }
  if(!preview) {
    for(const b of safeButtons) b.onclick=()=>{
      safeFilter=b.dataset.safe??'';
      filter(true);
    };
    const dialog=get<HTMLDialogElement>('.atlas-options-panel');
    const apply=get<HTMLButtonElement>('[data-apply]');
    const values=()=>choices.filter(c=>c.checked).map(c=>c.value);
    const refreshApply=()=>{
      const n=values().length;
      apply.disabled=!n;
      apply.textContent=t('地図に表示','Show on map')+' ('+n+')';
    };
    const openOptions=()=>{
      for(const c of choices)c.checked=select.value==='custom'?custom.includes(c.value):select.value===c.value;
      refreshApply();dialog.showModal();get('.atlas-modal-body').scrollTop=0;
    };
    const choose=(value:string)=>{
      select.value=value;item='';search.value='';remaining=false;mode=origin?'near':'bounds';
      if(activePlan()) trackTool('map','route');
      if(activePlan()) mode='all';
      filter(true);
    };
    get('.atlas-options').onclick=openOptions;
    get('.atlas-exit').onclick=()=>choose('all');
    get('[data-cancel]').onclick=()=>dialog.close();
    dialog.onchange=refreshApply;
    get('[data-clear]').onclick=()=>{for(const c of choices)c.checked=false;refreshApply();};
    apply.onclick=()=>{custom=values();dialog.close();choose(custom.length===1?custom[0]:'custom');};
    for(const b of root.querySelectorAll<HTMLButtonElement>('[data-plan]'))b.onclick=()=>{dialog.close();choose('route-'+b.dataset.plan);};
    select.onchange=()=>{
      if(select.value==='custom'){
        const old=new URL(location.href).searchParams.get('group')??'all';
        select.value=options.has(old)?old:'all';openOptions();return;
      }
      choose(select.value);
    };
    for(const b of root.querySelectorAll<HTMLButtonElement>('[data-preset]')){
      b.onclick=()=>{
        choose(b.dataset.preset!);
      };
    }
    search.oninput=()=>{item='';filter(true);};
    hide.onclick=()=>{remaining=!remaining;filter(true);};
    reset.onclick=()=>choose('all');
  }
  get('.atlas-fit').onclick=()=>{hideDetail();sync();fit(filtered);draw();};
  function close(){picking=false;positionUI();hideDetail();sync();draw();}
  get('.atlas-close').onclick=close;
  pick.onclick=startPicking;
  if(!preview) jump.onclick=()=>{
    list.scrollTop=0;
    get('.atlas-side').scrollIntoView({block:'nearest'});
    get('[data-list=near]').focus({preventScroll:true});
  };
  get('.atlas-prompt button').onclick=()=>setOrigin(map.getCenter());
  forget.onclick=()=>{
    origin=undefined; mode='bounds';savePosition();positionUI();filter(true);
    if(preview) root.dispatchEvent(new CustomEvent('map-position',{bubbles:true}));
  };
  centerButton.onclick=()=>{mode='near';filter(true);if(preview) focusPin(orderedNear()[0]);};
  bindPosition(map,()=>picking,setOrigin,close);
  root.addEventListener('keydown',e=>{if(e.key==='Escape')close();});
  for(const b of root.querySelectorAll<HTMLButtonElement>('[data-list]')){
    b.onclick=()=>{
      if(b.dataset.list==='near'&&!origin){if(!picking)startPicking();return;}
      picking=false;positionUI();
      mode=b.dataset.list==='near'?'near':b.dataset.list==='bounds'?'bounds':'all';
      limit=30;list.scrollTop=0;
      if(mode==='near') filter(true);
      else close();
    };
  }
  map.on('moveend',()=>{if(!preview&&mode==='bounds'){limit=30;list.scrollTop=0;}draw();});
  new ResizeObserver(()=>{if(root.offsetWidth)map.invalidateSize({pan:false});}).observe(get('.atlas-surface'));
  window.addEventListener('storage',e=>{
    if(e.key===null || e.key==='gta6labo:map:theme') applyTheme();
    if(e.key===null || e.key==='gta6labo:map:position') {
      origin=savedPosition();mode=origin?'near':'bounds';picking=false;positionUI();
    } else if(e.key!=='gta6labo:map:checked' && e.key!=='gta6labo:map:stars') return;
    stars=new Set(read('map:stars'));
    checked=new Set(read(key));hideDetail();filter(e.key!=='gta6labo:map:checked');
  });
  positionUI();
  filter(!!(preview || origin || item || search.value || select.value!=='all' || remaining));
  if (initial && filtered.includes(initial)) focusPin(initial);
  if(!preview) {
    const [lat,lng,z]=read('map:view').map(Number);
    if(!origin&&!params.size && lat>=-1024&&lat<=0&&lng>=0&&lng<=1024&&z>=-1&&z<=8)
      map.setView([lat,lng],z,{animate:false});
    const remember=()=>{
      const center=map.getCenter();
      if(!picking&&!selected) write('map:view',[String(center.lat),String(center.lng),String(map.getZoom())]);
    };
    map.on('dragend',remember);
    map.on('zoomend',()=>{if(!selected&&select.value==='all'&&!search.value&&!origin) remember();});
    window.addEventListener('pageshow',e=>{if(e.persisted)refresh();});
  }
  function refresh(){
    applyTheme();
    map.invalidateSize({pan:false});
    stars=new Set(read('map:stars'));
    checked=new Set(read(key));
    origin=savedPosition();
    mode=origin?'near':'bounds';
    picking=false;positionUI();filter(true);
    if(initial&&filtered.includes(initial)) focusPin(initial);
  }
  if(preview) document.addEventListener('map-position',e=>{
    if(e.target!==root && root.offsetWidth) refresh();
  });
  return refresh;
}
