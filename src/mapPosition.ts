import * as L from 'leaflet';
import {read, write} from './storage';

const key='map:position';
const valid=(lat:number,lng:number)=>Number.isFinite(lat)&&Number.isFinite(lng)
  && lat<=0 && lat>-1024 && lng>=0 && lng<1024;
export function savedPosition() {
  const values=read(key);
  if(values.length!==2 || values.some(v=>!v.trim())) return;
  const [lat,lng]=values.map(Number);
  if(valid(lat,lng)) return L.latLng(lat,lng);
}
export function savePosition(point?:L.LatLng) {
  write(key,point?[String(point.lat),String(point.lng)]:[]);
}
export function bearing(start:L.LatLng,p:{x:number;y:number},ja:boolean,withArrow=true) {
  const dx=p.x-start.lng,dy=p.y+start.lat;
  if(Math.hypot(dx,dy)<0.00001) return ja?'現在地':'Here';
  const i=(Math.round(Math.atan2(dx,-dy)*4/Math.PI)+8)%8;
  const arrows=['↑','↗','→','↘','↓','↙','←','↖'];
  const labels=ja?['北','北東','東','南東','南','南西','西','北西']:['N','NE','E','SE','S','SW','W','NW'];
  return (withArrow?arrows[i]+' ':'')+labels[i];
}

// A press must stay still. Cancel on panning, pinching or leaving the map.
export function bindPosition(map:L.Map,picking:()=>boolean,set:(point:L.LatLng)=>void,close:()=>void) {
  const surface=map.getContainer();
  let timer:number|undefined, down:PointerEvent|undefined, held=false;
  const cancel=()=>{window.clearTimeout(timer);down=undefined;};
  function place(point:L.LatLng){
    if(valid(point.lat,point.lng)) set(point);
  }
  surface.addEventListener('pointerdown',e=>{
    cancel();
    if(!e.isPrimary || e.button!==0 || (e.target as Element).closest('.leaflet-control')) return;
    held=false;
    down=e;
    timer=window.setTimeout(()=>{
      held=true;
      place(map.mouseEventToLatLng(e));
      cancel();
    },550);
  });
  surface.addEventListener('pointermove',e=>{
    if(down && Math.hypot(e.clientX-down.clientX,e.clientY-down.clientY)>9) cancel();
  });
  for(const event of ['pointerup','pointercancel','pointerleave']) surface.addEventListener(event,cancel);
  surface.addEventListener('contextmenu',e=>{
    if((e.target as Element).closest('.leaflet-control')) return;
    e.preventDefault();
    if(!held && e.button===2) {
      cancel();held=true;
      place(map.mouseEventToLatLng(e));
    }
  });
  surface.addEventListener('click',e=>{
    if(held && e.detail!==0 && !(e.target as Element).closest('.leaflet-control')) {
      e.preventDefault();e.stopImmediatePropagation();held=false;
    }
  },true);
  map.on('click',e=>picking()?place(e.latlng):close());
}
