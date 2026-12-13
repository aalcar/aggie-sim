import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { navigation } from '../src/world/navigation.js';
import { SPOTS } from '../src/crime/spots.js';
import { CAMPUS_LANDMARKS, latLonToWorld } from '../contracts/WORLD_CONTRACT.js';

const raw=JSON.parse(await readFile(new URL('../data/davis.json',import.meta.url),'utf8'));
const {map,blocked}=navigation(raw);
assert(!blocked(0,0));
assert(blocked(2000,0));
const library=raw.buildings.find(b=>b[1]==='Shields Library');
assert(library);
const solid=map.buildings.find(b=>b[0]>1);
assert(blocked(...solid[2][0]));
const targets=[...SPOTS,...Object.values(CAMPUS_LANDMARKS).map(l=>({id:l.id,...latLonToWorld(l.lat,l.lon)}))];
for (const {id,x,z} of targets) assert(!blocked(x,z),id);
console.log(targets.length,'clear interaction and landmark centers');
console.log('Play mode floor slabs',map.buildings.filter(b=>b[0]===.135).map(b=>b[1]||'unnamed'));

// Flood the corridor on a two-meter grid and check a clear approach to each spot.
const stride=1101, start=350*stride+500;
const visited=new Uint8Array(stride*751);
const queue=[start];
visited[start]=1;
for (let i=0;i<queue.length;i++) {
  const k=queue[i], x=(k%stride-500)*2, z=(Math.floor(k/stride)-350)*2;
  for (const offset of [1,-1,stride,-stride]) {
    const next=k+offset;
    if (visited[next]!==0 || (offset===1 && k%stride===stride-1) || (offset===-1 && k%stride===0)) continue;
    const dx=offset===1?1:offset===-1?-1:0, dz=Math.abs(offset)===stride?Math.sign(offset):0;
    if (blocked(x+dx,z+dz) || blocked(x+2*dx,z+2*dz)) continue;
    visited[next]=1;
    queue.push(next);
  }
}
for (const {id,x,z,radius=3} of targets) {
  let ok=false;
  for (let i=Math.floor(x/2)-1;i<=Math.ceil(x/2)+1;i++)
    for (let j=Math.floor(z/2)-1;j<=Math.ceil(z/2)+1;j++)
      if (Math.hypot(i*2-x,j*2-z)<=radius && visited[(j+350)*stride+i+500]) ok=true;
  assert(ok,'No approach to '+id);
}
console.log('All targets reachable on the sampled grid');
