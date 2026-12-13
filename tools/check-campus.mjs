// Zero-dependency regression checks for campus data and the route to the counter.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {bounds,campusChunks} from '../src/world/campus.js';
const read=async file=>JSON.parse(await readFile(new URL('../data/'+file+'.json',import.meta.url), 'utf8'));
const records=await read('campus');
const ids=new Set(records.map(r=>r.id));
assert(ids.size>=1490);
for(const b of records) {
  assert(b.height>0 && Number.isFinite(b.height));
  assert(b.footprint.length>=3 && b.footprint.flat().every(Number.isFinite));
}
const grouped=campusChunks(records);
assert.equal(Object.values(grouped.chunks).flatMap(c=>c.buildings).length,records.length);
const game=campusChunks(records,await read('davis_chunks'));
const buildings=Object.values(game.chunks).flatMap(c=>c.buildings).filter(b=>b.footprint);
const boxes=buildings.map(bounds);
const route=[[0,0],[0,-18],[-11,-18],[-11,-27]];
for(let i=1;i<route.length;i++) {
  const [x,z]=route[i-1], [u,v]=route[i];
  for(let step=0;step<=100;step++) {
    const a=x+(u-x)*step/100,b=z+(v-z)*step/100;
    assert(!boxes.some(c=>a>=c.left-.5 && a<=c.right+.5 && b>=c.top-.5 && b<=c.bottom+.5));
  }
}
console.log(ids.size,'UC Davis records,',records.length,'parts,',buildings.length,'in game alongside custom landmarks');
