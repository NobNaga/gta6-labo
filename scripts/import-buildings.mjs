// Open GTA 6 Map (fbritoferreira), CC BY 4.0. See docs/map.md.
// Extract building rings independently so this never regenerates hand-edited pins.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const source = readFileSync(process.argv[2]);
assert.equal(createHash('sha256').update(source).digest('hex'),
  'a714611448bd6ea802e64d3c1f6c594c2725dbc3d7329d51a5e6d4006d83d217',
  'Expected surface.json from 3524ee3cd83e498661b2cdd117847ae01b684bd8');
const buildings = JSON.parse(source).features.filter(f => f.properties.layer === 'building');
const records = [];
for (const {geometry} of buildings) {
  assert.equal(geometry.type,'Polygon');
  for (const ring of geometry.coordinates) {
    assert.deepEqual(ring[0],ring.at(-1));
    // Same little-endian format as terrain.bin. The renderer closes the last edge.
    const count = ring.length - 1;
    assert(count >= 3 && count <= 65535);
    const bytes = Buffer.alloc(4 + 4*count);
    bytes.writeUInt16LE(5);
    bytes.writeUInt16LE(count,2);
    for (let i=0;i<count;i++) {
      const [x,y] = ring[i];
      assert([x,y].every(n => Number.isFinite(n) && n >= 0 && n < 1024));
      bytes.writeUInt16LE(Math.round(x*64),4+4*i);
      bytes.writeUInt16LE(Math.round(y*64),6+4*i);
    }
    records.push(bytes);
  }
}
assert.equal(buildings.length,2634);
const bytes = Buffer.concat(records);
writeFileSync('src/data/map/buildings.bin',bytes);
console.log(buildings.length,'buildings,',records.length,'rings,',bytes.length,'bytes');
