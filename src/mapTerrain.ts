import * as L from 'leaflet';
import terrain from './data/map/terrain.bin?url';
import buildings from './data/map/buildings.bin?url';
import surface from './data/map/surface.bin?url';

const buildingZoom = 4;

type Line = { layer:number; path:Path2D; left:number; right:number; top:number; bottom:number };
function decode(data:ArrayBuffer) {
  const view = new DataView(data);
  const lines:Line[] = [];
  let offset = 0;
  const next = () => { const n = view.getUint16(offset,true); offset+=2; return n; };
  while (offset < view.byteLength) {
    const layer = next(), count = next(), path = new Path2D();
    let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
    for (let i=0;i<count;i++) {
      const x = next()/64, y = next()/64;
      if (!i) path.moveTo(x,y);
      else path.lineTo(x,y);
      left=Math.min(left,x); right=Math.max(right,x);
      top=Math.min(top,y); bottom=Math.max(bottom,y);
    }
    if (layer===0 || layer>=5) path.closePath();
    lines.push({layer,path,left,right,top,bottom});
  }
  return lines;
}

// Draw local vectors in the same 1024 x 1024 space as the pins. No tile server.
const cache=new Map<string,Promise<Line[]>>();
function loadTerrain(url:string) {
  let request=cache.get(url);
  if (!request) {
    request=fetch(url).then(async response=>{
      if (!response.ok) throw new Error('Terrain unavailable');
      return decode(await response.arrayBuffer());
    }).catch(error=>{cache.delete(url);throw error;});
    cache.set(url,request);
  }
  return request;
}
export async function addTerrain(map:L.Map) {
  let areas:Line[]|undefined;
  let roofs:Line[]|undefined;
  let grid:L.GridLayer|undefined;
  // Start optional layers in parallel. Never block the roads, retry on the next zoom.
  function optional(url:string,minZoom:number,save:(lines:Line[])=>void) {
    async function load() {
      if (Math.round(map.getZoom())<minZoom) return;
      map.off('zoomend',load);
      try {
        save(await loadTerrain(url));
      } catch {
        map.on('zoomend',load);
        return;
      }
      if (grid && Math.round(map.getZoom())>=minZoom) grid.redraw();
    }
    map.on('zoomend',load);
    void load();
  }
  const base=loadTerrain(terrain);
  optional(surface,-1,data=>areas=data);
  optional(buildings,buildingZoom,data=>roofs=data);
  const lines=await base;
  class Terrain extends L.GridLayer {
    createTile(coords:L.Coords) {
      const canvas = document.createElement('canvas');
      const px = Math.min(window.devicePixelRatio || 1,2);
      const size = this.getTileSize().x, scale = 2**coords.z;
      canvas.width=canvas.height=Math.round(size*px);
      const ctx=canvas.getContext('2d')!;
      const x=coords.x*size, y=coords.y*size;
      const day=map.getContainer().classList.contains('atlas-day');
      const layers=Array.from({length:10},()=>new Path2D());
      const collect=(line:Line)=>{
        if (line.left*scale>x+size+12 || line.right*scale<x-12 || line.top*scale>y+size+12 || line.bottom*scale<y-12) return;
        if (line.layer===1 && coords.z<2 || line.layer===2 && coords.z<1) return;
        layers[line.layer].addPath(line.path);
      };
      lines.forEach(collect);
      areas?.forEach(collect);
      if (coords.z>=buildingZoom) roofs?.forEach(collect);
      ctx.scale(px,px);
      ctx.translate(-x,-y);
      ctx.scale(scale,scale);
      ctx.lineCap='round';
      ctx.lineJoin='round';
      const stroke=(layer:number,color:string,width:number)=>{
        ctx.lineWidth=width/scale; ctx.strokeStyle=color; ctx.stroke(layers[layer]);
      };
      const fill=(layer:number,color:string)=>{
        ctx.fillStyle=color; ctx.fill(layers[layer],'evenodd');
      };
      fill(6,day?'#b1e2ee':'#155776');
      fill(0,day?'#dcebd3':'#1e3941');
      if (areas) {
        ctx.save();
        ctx.clip(layers[0],'evenodd');
        fill(7,day?'#e2ded5':'#293744');
        fill(8,day?'#a4d6a7':'#26594c');
        fill(9,day?'#fae1a6':'#9a8055');
        ctx.restore();
      }
      stroke(0,day?'#75b8c8':'#48879b',.9);
      if (coords.z>=buildingZoom && roofs) {
        // Even-odd fill leaves courtyards open. Keep roads legible over approximate outlines.
        ctx.save();
        ctx.translate(1/scale,2/scale);
        fill(5,day?'#b8b1a6':'#121f2f');
        ctx.restore();
        fill(5,day?'#c8beaf':'#435a70');
        stroke(5,day?'#ad9f90':'#7993a9',coords.z>=5 ? 1.1 : .7);
      }
      const factor=Math.max(.42,Math.min(2.6,scale**.43/3.2));
      const road=(layer:number,width:number,color:string)=>{
        if (layer>=3 || coords.z>=4) stroke(layer,day?'#baafa1':'#192534',width+Math.min(2,1.35*factor));
        stroke(layer,color,width);
      };
      road(1,1.25*factor,day?'#faf8f1':'#515f6d');
      road(2,2.1*factor,day?'#ffffff':'#788896');
      road(3,3.7*factor,day?'#ffffff':'#d4dce2');
      road(4,5.2*factor,day?'#ffbf64':'#ffc875');
      return canvas;
    }
  }
  grid = new Terrain({tileSize:512,minZoom:-1,noWrap:true,keepBuffer:1,updateWhenIdle:true,
    bounds:L.latLngBounds([-800,175],[-180,640])}).addTo(map);
  map.on('atlas-theme',()=>grid?.redraw());
}
