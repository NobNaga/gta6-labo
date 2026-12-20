import * as L from 'leaflet';
import terrain from './data/map/terrain.bin?url';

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
    if (!layer) path.closePath();
    lines.push({layer,path,left,right,top,bottom});
  }
  return lines;
}

// Draw local vectors in the same 1024 x 1024 space as the pins. No tile server.
let cached:Promise<Line[]>|undefined;
async function loadTerrain() {
  const response = await fetch(terrain);
  if (!response.ok) throw new Error('Terrain unavailable');
  return decode(await response.arrayBuffer());
}
export async function addTerrain(map:L.Map) {
  const lines = await (cached ??= loadTerrain().catch(error=>{cached=undefined;throw error;}));
  class Terrain extends L.GridLayer {
    createTile(coords:L.Coords) {
      const canvas = document.createElement('canvas');
      const px = Math.min(window.devicePixelRatio || 1,2);
      const size = this.getTileSize().x, scale = 2**coords.z;
      canvas.width=canvas.height=Math.round(size*px);
      const ctx=canvas.getContext('2d')!;
      const x=coords.x*size, y=coords.y*size;
      const layers=Array.from({length:5},()=>new Path2D());
      for (const line of lines) {
        if (line.left*scale>x+size+12 || line.right*scale<x-12 || line.top*scale>y+size+12 || line.bottom*scale<y-12) continue;
        if (line.layer===1 && coords.z<2 || line.layer===2 && coords.z<1) continue;
        layers[line.layer].addPath(line.path);
      }
      ctx.scale(px,px);
      ctx.translate(-x,-y);
      ctx.scale(scale,scale);
      ctx.lineCap='round';
      ctx.lineJoin='round';
      const stroke=(layer:number,color:string,width:number)=>{
        ctx.lineWidth=width/scale; ctx.strokeStyle=color; ctx.stroke(layers[layer]);
      };
      stroke(0,'#10394c',14);
      stroke(0,'#17516a',5);
      ctx.fillStyle='#243344';
      ctx.fill(layers[0],'evenodd');
      stroke(0,'#3c8396',0.9);
      const factor=Math.max(.46,Math.min(2.2,scale**.39/2.6));
      stroke(1,'#435366',factor);
      stroke(2,'#687889',1.35*factor);
      stroke(3,'#1c2737',4.4*factor);
      stroke(3,'#a1abba',2.35*factor);
      stroke(4,'#1c2737',6*factor);
      stroke(4,'#f4b777',3*factor);
      return canvas;
    }
  }
  new Terrain({tileSize:512,minZoom:-1,noWrap:true,keepBuffer:1,updateWhenIdle:true,
    bounds:L.latLngBounds([-800,175],[-180,640])}).addTo(map);
}
