// Open GTA 6 Map by fbritoferreira · https://github.com/fbritoferreira/gta6
// CC BY 4.0 · https://creativecommons.org/licenses/by/4.0/ · adapted for GTA6 Labo.
// Run manually with the directory of the pinned JSON files. Builds never fetch third-party data.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const revision = '3524ee3cd83e498661b2cdd117847ae01b684bd8';
const hashes = {
  locations:'06cc83f17c6d3cbac588cd96c6642dcea55d04b107e31100d5b795a6f48b6b8d',
  land:'d3dd45d38e220b12b2e3047be3b4abd23e59a70e86ba706f854c0736cb8495c3',
  roads:'40be19f585e52d21f1520d4df89474e2bbeed4449482d888c5c34512ef581fa2',
};
function read(file) {
  const bytes = readFileSync(join(process.argv[2],file+'.json'));
  assert.equal(createHash('sha256').update(bytes).digest('hex'), hashes[file],file+' does not match '+revision);
  return JSON.parse(bytes);
}
const valid = x => Number.isFinite(x) && x >= 0 && x < 1024;
const locations = read('locations');
const towns = locations.filter(p=>p.type==='City / Town').map(({name,x,y})=>({name,x,y}));
const kinds = new Set(['vehicle','weapon','underwater','flamingo','package','safe','stunt']);
const sections = JSON.parse(readFileSync('src/data/map/categories.json', 'utf8'));
const categories = new Map();
for (const section of sections) for (const [key,,, ...types] of section.items) {
  for (const type of types) {
    assert(!categories.has(type), 'Repeated map type: ' + type);
    categories.set(type,key);
  }
}
const pins = [];
const bankTake = {};
for (const {id,kind,name,type,x,y,edition,description} of locations) {
  const group = kinds.has(kind) ? kind : categories.get(type);
  if (!group || edition || type==='Vehicle request') continue;
  assert(valid(x) && valid(y) && name.trim() && /^[a-z0-9-]+$/.test(id),id);
  pins.push({id,group,x,y,name,type});
  if (group==='bank') {
    const amount=description?.match(/Take value: \$([\d,]+) - \$([\d,]+)/);
    if (!amount) continue;
    const [min,max]=amount.slice(1).map(v=>Number(v.replaceAll(',','')));
    assert(min>0 && max>=min,id);
    bankTake[id]={min,max,vault:description.includes('Robbery: Vault')};
  }
}
assert.equal(new Set(pins.map(p=>p.id)).size,pins.length);
const dive = pins.filter(p=>p.group==='underwater');
assert.equal(dive.length,33);
assert.equal(new Set(dive.map(p=>p.x+','+p.y)).size,33);
const shapes = [];
// Binary record: layer, point count, alternating X/Y. 16-bit little endian, 64 units per map unit.
function line(layer,coords) {
  assert(layer>=0 && coords.length>1 && coords.length<65536);
  const chunk = Buffer.alloc(4+4*coords.length);
  chunk.writeUInt16LE(layer);
  chunk.writeUInt16LE(coords.length,2);
  coords.forEach(([x,y],i)=>{
    assert(valid(x) && valid(y));
    chunk.writeUInt16LE(Math.round(x*64),4+i*4);
    chunk.writeUInt16LE(Math.round(y*64),6+i*4);
  });
  shapes.push(chunk);
}
for (const land of read('land')) for(const ring of land) line(0,ring);
for(const {geometry,properties} of read('roads').features) {
  assert.equal(geometry.type,'LineString');
  const layer=['land','minor','street','main','highway'].indexOf(properties.kind);
  assert(layer>0);
  line(layer,geometry.coordinates);
}
writeFileSync('src/data/map/terrain.bin',Buffer.concat(shapes));
writeFileSync('src/data/map/points.json',JSON.stringify({revision,towns,pins}));
writeFileSync('src/data/map/bankTake.json',JSON.stringify(bankTake,null,2)+'\n');
console.log('Map points',pins.length,Object.entries(Object.groupBy(pins,p=>p.group)).map(([k,v])=>[k,v.length]));
