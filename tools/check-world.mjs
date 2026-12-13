import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { navigation } from '../src/world/navigation.js';
import { campusChunks, collectBuildingBoxes, polysInteriorOverlap, RESERVED_ZONES } from '../src/world/campus.js';
import { wallDistance } from '../src/world/footprint.js';
import { SPOTS } from '../src/crime/spots.js';
import { CAMPUS_LANDMARKS, PARODY_TARGETS, latLonToWorld } from '../contracts/WORLD_CONTRACT.js';
import { storeFootprint } from '../src/world/storefronts.js';
import { UNITRANS_STOPS, UNITRANS_ROUTES, roundPolylineCorners } from '../src/world/unitrans_routes.js';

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

const bldgPolys = Object.values(merged.chunks)
  .flatMap((chunk) => chunk.buildings ?? [])
  .map((b) => {
    if (b.footprint) {
      let minX = Infinity;
      let maxX = -Infinity;
      let minZ = Infinity;
      let maxZ = -Infinity;
      for (const [px, pz] of b.footprint) {
        if (px < minX) minX = px;
        if (px > maxX) maxX = px;
        if (pz < minZ) minZ = pz;
        if (pz > maxZ) maxZ = pz;
      }
      return { name: b.name || 'poly', footprint: b.footprint, holes: b.holes ?? [], minX, maxX, minZ, maxZ, x: (minX + maxX) * 0.5, z: (minZ + maxZ) * 0.5 };
    }
    const hw = (b.w || 10) / 2;
    const hd = (b.d || 10) / 2;
    const rot = b.rot || 0;
    const cr = Math.cos(rot);
    const sr = Math.sin(rot);
    /** @type {Array<[number, number]>} */
    const corners = [
      [-hw, -hd],
      [hw, -hd],
      [hw, hd],
      [-hw, hd],
    ].map(([lx, lz]) => [b.x + lx * cr - lz * sr, b.z + lx * sr + lz * cr]);
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (const [px, pz] of corners) {
      if (px < minX) minX = px;
      if (px > maxX) maxX = px;
      if (pz < minZ) minZ = pz;
      if (pz > maxZ) maxZ = pz;
    }
    return { name: b.name || 'box', footprint: corners, holes: [], minX, maxX, minZ, maxZ, x: (minX + maxX) * 0.5, z: (minZ + maxZ) * 0.5 };
  });

let buildingOverlaps = 0;
for (let i = 0; i < bldgPolys.length; i++) {
  const a = bldgPolys[i];
  for (let j = i + 1; j < bldgPolys.length; j++) {
    const b = bldgPolys[j];
    // Concave Death Star wings interlock around a courtyard (verified by check-campus.mjs wallDistance).
    if (a.name === 'Social Sciences & Humanities' && b.name === 'Social Sciences & Humanities') continue;
    if (a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ) {
      if (polysInteriorOverlap(a, b, 0.22)) buildingOverlaps++;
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
    const hitBldg = bldgPolys.some(
      (b) => tx >= b.minX - 1.8 && tx <= b.maxX + 1.8 && tz >= b.minZ - 1.8 && tz <= b.maxZ + 1.8 && wallDistance(b, tx, tz).distance <= 1.8,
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
    const hitBldg = bldgPolys.some(
      (b) => lx >= b.minX - 1.2 && lx <= b.maxX + 1.2 && lz >= b.minZ - 1.2 && lz <= b.maxZ + 1.2 && wallDistance(b, lx, lz).distance <= 1.2,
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

// Audit Unitrans 10.8m x 2.84m double-decker OBBs + 6 shelters for ZERO building/landmark/tree/shelter collisions.

const allTrees = Object.values(merged.chunks).flatMap((chunk) =>
  (chunk.trees ?? []).map((t) => (Array.isArray(t) ? [Number(t[0]), Number(t[1])] : [Number(t.x), Number(t.z)])),
);

const lmMu = latLonToWorld(CAMPUS_LANDMARKS.MU_SPAWN.lat, CAMPUS_LANDMARKS.MU_SPAWN.lon);
const lmShields = latLonToWorld(CAMPUS_LANDMARKS.SHIELDS_LIBRARY.lat, CAMPUS_LANDMARKS.SHIELDS_LIBRARY.lon);
const lmSilo = latLonToWorld(CAMPUS_LANDMARKS.SILO_CASINO.lat, CAMPUS_LANDMARKS.SILO_CASINO.lon);
const lmCows = latLonToWorld(CAMPUS_LANDMARKS.TERCERO_COWS.lat, CAMPUS_LANDMARKS.TERCERO_COWS.lon);
const lmFence = latLonToWorld(CAMPUS_LANDMARKS.ARBORETUM_FENCE.lat, CAMPUS_LANDMARKS.ARBORETUM_FENCE.lon);
const lmDepot = latLonToWorld(CAMPUS_LANDMARKS.AMTRAK_DEPOT.lat, CAMPUS_LANDMARKS.AMTRAK_DEPOT.lon);
const mkBox = (name, cx, cz, w, d) => ({
  name,
  minX: cx - w / 2,
  maxX: cx + w / 2,
  minZ: cz - d / 2,
  maxZ: cz + d / 2,
});
const landmarkColliders = [
  mkBox('MU_BUILDING', lmMu.x, lmMu.z - 24, 42, 22),
  mkBox('COHO_KIOSK', lmMu.x + 18, lmMu.z - 12.2, 5.2, 2.6),
  mkBox('SHIELDS_LIBRARY', lmShields.x, lmShields.z + 16, 38.2, 18.0),
  mkBox('SILO_TOWER', lmSilo.x + 18, lmSilo.z - 10, 11.2, 11.2),
  mkBox('SILO_CRAFT_PAVILION', lmSilo.x + 26.5, lmSilo.z - 8.5, 11.0, 8.5),
  mkBox('TERCERO_DAIRY_BARN', lmCows.x, lmCows.z - 22, 22, 12),
  mkBox('TERCERO_PASTURE', lmCows.x, lmCows.z + 1, 44, 30),
  mkBox('ARBORETUM_CULVERT_W', lmFence.x - 7.5, lmFence.z, 2.2, 9.5),
  mkBox('ARBORETUM_CULVERT_E', lmFence.x + 7.5, lmFence.z, 2.2, 9.5),
  mkBox('AMTRAK_DEPOT_STATION', lmDepot.x, lmDepot.z - 16, 25, 9),
  mkBox('TAPS_CITATION_VAULT', -768.2, 121.0, 2.2, 4.4),
  ...Object.values(PARODY_TARGETS).map((target) => {
    const fp = storeFootprint(target.id);
    return {
      name: `STORE_${target.id}`,
      minX: fp.minX,
      maxX: fp.maxX,
      minZ: fp.minZ,
      maxZ: fp.maxZ,
    };
  }),
];

const CELL_SIZE = 64;
const gridKey = (gx, gz) => gx * 65536 + gz;

/** @type {Map<number, typeof bldgPolys>} */
const bldgGrid = new Map();
for (const b of bldgPolys) {
  const x0 = Math.floor((b.minX - 1.5) / CELL_SIZE);
  const x1 = Math.floor((b.maxX + 1.5) / CELL_SIZE);
  const z0 = Math.floor((b.minZ - 1.5) / CELL_SIZE);
  const z1 = Math.floor((b.maxZ + 1.5) / CELL_SIZE);
  for (let gx = x0; gx <= x1; gx++) {
    for (let gz = z0; gz <= z1; gz++) {
      const k = gridKey(gx, gz);
      let cell = bldgGrid.get(k);
      if (!cell) {
        cell = [];
        bldgGrid.set(k, cell);
      }
      cell.push(b);
    }
  }
}

/** @type {Map<number, typeof allTrees>} */
const treeGrid = new Map();
for (const t of allTrees) {
  const [tx, tz] = t;
  const x0 = Math.floor((tx - 1.8) / CELL_SIZE);
  const x1 = Math.floor((tx + 1.8) / CELL_SIZE);
  const z0 = Math.floor((tz - 1.8) / CELL_SIZE);
  const z1 = Math.floor((tz + 1.8) / CELL_SIZE);
  for (let gx = x0; gx <= x1; gx++) {
    for (let gz = z0; gz <= z1; gz++) {
      const k = gridKey(gx, gz);
      let cell = treeGrid.get(k);
      if (!cell) {
        cell = [];
        treeGrid.set(k, cell);
      }
      cell.push(t);
    }
  }
}

let shelterCollisions = 0;
for (const stop of UNITRANS_STOPS) {
  const cy = Math.cos(stop.shelterYaw);
  const sy = Math.sin(stop.shelterYaw);
  for (const lx of [-3.4, 0, 3.4]) {
    for (const lz of [-1.5, 0, 1.5]) {
      const px = stop.shelterX + lx * cy + lz * sy;
      const pz = stop.shelterZ - lx * sy + lz * cy;
      const k = gridKey(Math.floor(px / CELL_SIZE), Math.floor(pz / CELL_SIZE));
      const nearBldgs = bldgGrid.get(k);
      if (nearBldgs) {
        for (const b of nearBldgs) {
          if (px < b.minX - 1.5 || px > b.maxX + 1.5 || pz < b.minZ - 1.5 || pz > b.maxZ + 1.5) continue;
          if (wallDistance(b, px, pz).distance < 1.2) shelterCollisions++;
        }
      }
      for (const lm of landmarkColliders) {
        if (px >= lm.minX - 1.0 && px <= lm.maxX + 1.0 && pz >= lm.minZ - 1.0 && pz <= lm.maxZ + 1.0) {
          shelterCollisions++;
        }
      }
      const nearTrees = treeGrid.get(k);
      if (nearTrees) {
        for (const [tx, tz] of nearTrees) {
          if (Math.hypot(tx - px, tz - pz) < 1.8) shelterCollisions++;
        }
      }
    }
  }
}
assert.equal(shelterCollisions, 0, `Expected 0 Unitrans shelter collisions, found ${shelterCollisions}`);

const wrapUnitransAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
let unitransBusCollisions = 0;
for (const route of UNITRANS_ROUTES) {
  const pts = roundPolylineCorners(route.points, 5.5, 4);
  const segLengths = [];
  const cumLengths = [0];
  let totalLength = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const len = Math.max(0.001, Math.hypot(b[0] - a[0], b[1] - a[1]));
    segLengths.push(len);
    totalLength += len;
    cumLengths.push(totalLength);
  }

  let matchedStops = 0;
  for (const stop of UNITRANS_STOPS) {
    let bestOff = Infinity;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      const dx = b[0] - a[0];
      const dz = b[1] - a[1];
      const l2 = dx * dx + dz * dz;
      const u = l2 > 1e-6 ? Math.max(0, Math.min(1, ((stop.roadX - a[0]) * dx + (stop.roadZ - a[1]) * dz) / l2)) : 0;
      const off = Math.hypot(stop.roadX - (a[0] + dx * u), stop.roadZ - (a[1] + dz * u));
      if (off < bestOff) bestOff = off;
    }
    if (bestOff <= 6.5) matchedStops++;
  }
  assert(matchedStops >= 2, `Route ${route.id} matched only ${matchedStops} stops (expected >= 2)`);

  const samplePose = (dist) => {
    const d = ((dist % totalLength) + totalLength) % totalLength;
    let lo = 0;
    let hi = pts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (cumLengths[mid] <= d) lo = mid;
      else hi = mid - 1;
    }
    const a = pts[lo];
    const b = pts[(lo + 1) % pts.length];
    const t = Math.max(0, Math.min(1, (d - cumLengths[lo]) / segLengths[lo]));
    return {
      x: a[0] + (b[0] - a[0]) * t,
      z: a[1] + (b[1] - a[1]) * t,
      yaw: Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])),
    };
  };

  let yaw = samplePose(0).yaw;
  const dt = 0.05;
  const steps = Math.ceil(totalLength / (route.speed * dt)) + 20;
  for (let step = 0; step < steps; step++) {
    const dist = step * route.speed * dt;
    const pose = samplePose(dist);
    const ahead = samplePose(dist + 0.5);
    yaw = wrapUnitransAngle(yaw + wrapUnitransAngle(ahead.yaw - yaw) * Math.min(1, dt * 12.0));
    const sy = Math.sin(yaw);
    const cy = Math.cos(yaw);
    for (const lx of [-1.42, 0, 1.42]) {
      for (const lz of [-5.4, -2.7, 0, 2.7, 5.4]) {
        const px = pose.x + lx * cy - lz * sy;
        const pz = pose.z - lx * sy - lz * cy;
        const k = gridKey(Math.floor(px / CELL_SIZE), Math.floor(pz / CELL_SIZE));
        const nearBldgs = bldgGrid.get(k);
        if (nearBldgs) {
          for (const b of nearBldgs) {
            if (px < b.minX || px > b.maxX || pz < b.minZ || pz > b.maxZ) continue;
            if (wallDistance(b, px, pz).distance <= 0.1) unitransBusCollisions++;
          }
        }
        for (const lm of landmarkColliders) {
          if (px >= lm.minX && px <= lm.maxX && pz >= lm.minZ && pz <= lm.maxZ) unitransBusCollisions++;
        }
        const nearTrees = treeGrid.get(k);
        if (nearTrees) {
          for (const [tx, tz] of nearTrees) {
            if (Math.hypot(tx - px, tz - pz) < 0.8) unitransBusCollisions++;
          }
        }
        for (const stop of UNITRANS_STOPS) {
          const scy = Math.cos(stop.shelterYaw);
          const ssy = Math.sin(stop.shelterYaw);
          const dx = px - stop.shelterX;
          const dz = pz - stop.shelterZ;
          const slx = dx * scy - dz * ssy;
          const slz = dx * ssy + dz * scy;
          if (Math.abs(slx) <= 3.4 && Math.abs(slz) <= 1.5) unitransBusCollisions++;
        }
      }
    }
  }
}
assert.equal(unitransBusCollisions, 0, `Expected 0 Unitrans bus OBB collisions, found ${unitransBusCollisions}`);
console.log(`Unitrans audit OK: ${UNITRANS_ROUTES.length} routes, ${UNITRANS_STOPS.length} shelters (0 OBB collisions, 0 shelter collisions)`);
