import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { navigation } from '../src/world/navigation.js';
import { campusChunks, collectBuildingBoxes, RESERVED_ZONES } from '../src/world/campus.js';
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

// Audit merged campus + Davis corridor chunks for ZERO building overlaps and ZERO trees/lamps inside buildings.
const campusData = JSON.parse(await readFile(new URL('../data/campus.json', import.meta.url), 'utf8'));
const baseChunks = JSON.parse(await readFile(new URL('../data/davis_chunks.json', import.meta.url), 'utf8'));
const merged = campusChunks(campusData, baseChunks);
const buildingBoxes = collectBuildingBoxes(merged);

let buildingOverlaps = 0;
for (let i = 0; i < buildingBoxes.length; i++) {
  const a = buildingBoxes[i];
  for (let j = i + 1; j < buildingBoxes.length; j++) {
    const b = buildingBoxes[j];
    // Concave Death Star wings interlock around a courtyard (verified by check-campus.mjs wallDistance).
    if (a.name === 'Social Sciences & Humanities' && b.name === 'Social Sciences & Humanities') continue;
    if (a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ) {
      buildingOverlaps++;
    }
  }
}

let reservedOverlaps = 0;
for (let i = 0; i < buildingBoxes.length; i++) {
  const a = buildingBoxes[i];
  for (let z = 0; z < RESERVED_ZONES.length; z++) {
    const rz = RESERVED_ZONES[z];
    if (a.minX < rz.maxX && a.maxX > rz.minX && a.minZ < rz.maxZ && a.maxZ > rz.minZ) {
      reservedOverlaps++;
    }
  }
}

let totalTrees = 0;
let treesInBuildings = 0;
let treesOnRoads = 0;
let totalLamps = 0;
let lampsInBuildings = 0;
const roadPolylines = raw.paths.filter(([k]) => k === 'road').map(([, line]) => line);
for (const chunk of Object.values(merged.chunks)) {
  for (const t of chunk.trees ?? []) {
    totalTrees++;
    const tx = Array.isArray(t) ? Number(t[0]) : Number(t.x);
    const tz = Array.isArray(t) ? Number(t[1]) : Number(t.z);
    const hitBldg = buildingBoxes.some(
      (b) => tx >= b.minX - 1.8 && tx <= b.maxX + 1.8 && tz >= b.minZ - 1.8 && tz <= b.maxZ + 1.8,
    );
    const hitZone = RESERVED_ZONES.some(
      (rz) => tx >= rz.minX && tx <= rz.maxX && tz >= rz.minZ && tz <= rz.maxZ,
    );
    if (hitBldg || hitZone) treesInBuildings++;
    const hitRoad = roadPolylines.some((line) => {
      for (let i = 0; i < line.length - 1; i++) {
        const [x0, z0] = line[i];
        const [x1, z1] = line[i + 1];
        const dx = x1 - x0;
        const dz = z1 - z0;
        const l2 = dx * dx + dz * dz || 1;
        const u = Math.max(0, Math.min(1, ((tx - x0) * dx + (tz - z0) * dz) / l2));
        if (Math.hypot(tx - (x0 + dx * u), tz - (z0 + dz * u)) < 4.0) return true;
      }
      return false;
    });
    if (hitRoad) treesOnRoads++;
  }
  const chunkLamps = [...(chunk.lamps ?? []), ...(chunk.streetlamps ?? [])];
  for (const l of chunkLamps) {
    totalLamps++;
    const lx = Array.isArray(l) ? Number(l[0]) : Number(l.x);
    const lz = Array.isArray(l) ? Number(l[1]) : Number(l.z);
    const hitBldg = buildingBoxes.some(
      (b) => lx >= b.minX - 1.2 && lx <= b.maxX + 1.2 && lz >= b.minZ - 1.2 && lz <= b.maxZ + 1.2,
    );
    const hitZone = RESERVED_ZONES.some(
      (rz) => lx >= rz.minX && lx <= rz.maxX && lz >= rz.minZ && lz <= rz.maxZ,
    );
    if (hitBldg || hitZone) lampsInBuildings++;
  }
}

assert.equal(buildingOverlaps, 0, `Expected 0 building-vs-building overlaps, found ${buildingOverlaps}`);
assert.equal(reservedOverlaps, 0, `Expected 0 buildings overlapping RESERVED_ZONES, found ${reservedOverlaps}`);
assert.equal(treesInBuildings, 0, `Expected 0 trees inside buildings/reserved zones, found ${treesInBuildings}`);
assert.equal(treesOnRoads, 0, `Expected 0 trees on road asphalt, found ${treesOnRoads}`);
assert.equal(lampsInBuildings, 0, `Expected 0 lamps inside buildings/reserved zones, found ${lampsInBuildings}`);
console.log(
  `Merged world audit OK: ${buildingBoxes.length} buildings (0 overlaps, 0 reserved collisions), ${totalTrees} trees (0 inside buildings, 0 on roads), ${totalLamps} lamps (0 inside buildings)`,
);
