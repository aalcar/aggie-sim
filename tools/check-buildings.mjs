import {chemistry} from '../src/world/chemistryPlan.js';
import {META as gatehouse} from '../src/world/buildings/b77_hutchison_gatehouse.js';
import {kemperSouth,kemperStep,esauWest} from '../src/world/lobbyShells.js';
import {rock,roessler,bainerEast,rampLength,rampPoint,scienceFloor} from '../src/world/physicalSciences.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readFile } from 'node:fs/promises';
import {gymPoint} from '../src/world/buildings/arcGym.js';
import { SPOTS } from '../src/crime/spots.js';
import { PARODY_TARGETS } from '../contracts/WORLD_CONTRACT.js';
import { storeWorldPoint } from '../src/world/storefronts.js';
import { campusChunks } from '../src/world/campus.js';
import { wallDistance } from '../src/world/footprint.js';
import { navigation } from '../src/world/navigation.js';
import { service } from '../src/world/transit.js';
import { UNITRANS_STOPS, UNITRANS_ROUTES, roundPolylineCorners } from '../src/world/unitrans_routes.js';
import { createWorldInteract } from '../src/player/world_interact.js';

const BUILDINGS_DIR = new URL('../src/world/buildings/', import.meta.url);
const files = fs
  .readdirSync(BUILDINGS_DIR)
  .filter((f) => /^b\d\d_.*\.js$/.test(f))
  .toSorted();

assert.equal(files.length, 78, `Expected 78 building modules b01..b78, found ${files.length}`);

// Verify index.js statically imports all 78 modules in ALL_BUILDINGS
const indexSrc = await readFile(new URL('./index.js', BUILDINGS_DIR), 'utf8');
for (const f of files) {
  assert(indexSrc.includes(`./${f}`), `src/world/buildings/index.js missing import for ${f}`);
}

const VALID_MATS = new Set([
  'stucco', 'stuccoTrim', 'brick', 'warmBrick', 'sandstone', 'terracotta',
  'concrete', 'concreteDark', 'navy', 'gold', 'goldMetal', 'bronze', 'copper',
  'steel', 'darkMetal', 'wood', 'woodLight', 'espresso', 'white', 'hotRed',
  'pubGreen', 'canopyGreen', 'teal', 'ochre', 'glass', 'sage', 'clearGlass', 'windowWarm',
  'neonGold', 'neonCyan', 'neonRed', 'neonMagenta', 'water', 'ember',
]);
const matsProxy = new Proxy(
  {},
  {
    get(_target, prop) {
      return String(prop);
    },
  },
);

function localToWorld(ox, oz, yaw, lx, lz) {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  return { x: ox + c * lx + s * lz, z: oz - s * lx + c * lz };
}

function makePolyCollider(id, ox, oz, yaw, lx, lz, w, d, height, baseOffset = 0, ry = 0) {
  const center = localToWorld(ox, oz, yaw, lx, lz);
  const totYaw = yaw + ry;
  const c = Math.cos(totYaw);
  const s = Math.sin(totYaw);
  const hw = Math.max(0.15, w * 0.5);
  const hd = Math.max(0.15, d * 0.5);
  const footprint = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([ix, iz]) => [center.x + c * ix * hw + s * iz * hd, center.z - s * ix * hw + c * iz * hd]);
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const [px, pz] of footprint) {
    if (px < minX) minX = px;
    if (px > maxX) maxX = px;
    if (pz < minZ) minZ = pz;
    if (pz > maxZ) maxZ = pz;
  }
  return { id, footprint, holes: [], minX, maxX, minZ, maxZ, height, baseOffset };
}

/** @type {Set<string>} */
const seenIds = new Set();
/** @type {Set<string>} */
const seenSlugs = new Set();
/** @type {any[]} */
const allColliders = [];
/** @type {any[]} */
const allZones = [];
/** @type {Array<{ file: string, slug: string, origin: { x: number, z: number, yaw: number }, minLZ: number }>} */
const moduleAudits = [];
let totalPrimitives = 0;

function checkNums(label, nums) {
  for (let i = 0; i < nums.length; i++) {
    assert(Number.isFinite(nums[i]), `${label} produced non-finite value at arg ${i}: ${nums[i]}`);
  }
}

const loadedModules = await Promise.all(
  files.map(async (file) => ({ file, mod: await import(new URL(`./${file}`, BUILDINGS_DIR).href) })),
);

for (const { file, mod } of loadedModules) {
  const meta = mod.META;
  assert(meta && typeof meta.id === 'string' && meta.id.length > 0, `${file}: missing META.id`);
  assert(!seenIds.has(meta.id), `Duplicate META.id: ${meta.id}`);
  seenIds.add(meta.id);
  assert(typeof meta.slug === 'string' && !seenSlugs.has(meta.slug), `${file}: invalid/duplicate slug`);
  seenSlugs.add(meta.slug);
  assert(Number.isFinite(meta.origin?.x) && Number.isFinite(meta.origin?.z) && Number.isFinite(meta.origin?.yaw), `${file}: invalid META.origin`);
  assert(Number.isFinite(meta.detailRadius) && meta.detailRadius >= 30, `${file}: detailRadius too small`);
  assert(Array.isArray(meta.references) && meta.references.length >= 2, `${file}: need >= 2 real references`);
  for (const ref of meta.references) {
    assert(
      typeof ref === 'string' && /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}/i.test(ref) && !ref.includes('example.com'),
      `${file}: invalid reference URL: ${ref}`,
    );
  }

  let primCount = 0;
  let interactCount = 0;
  let minLZ = Infinity;
  const trackLZ = (lz, depth) => {
    minLZ = Math.min(minLZ, lz - depth * 0.5);
  };
  /** @type {Array<(s: any) => void>} */
  const animFns = [];
  const { x: ox, z: oz, yaw } = meta.origin;

  const makeHandle = (label) => ({
    setPos(px, py, pz) {
      checkNums(`${label}.setPos`, [px, py, pz]);
    },
    setRot(rx, ry, rz) {
      checkNums(`${label}.setRot`, [rx, ry, rz]);
    },
    setScale(sx, sy, sz) {
      checkNums(`${label}.setScale`, [sx, sy, sz]);
    },
  });

  const kit = {
    mats: matsProxy,
    box(w, h, d, lx, ly, lz, mat, opts = {}) {
      checkNums(`${file}.box`, [w, h, d, lx, ly, lz]);
      assert(VALID_MATS.has(String(mat)), `${file}: unknown material '${mat}'`);
      primCount++;
      trackLZ(lz, d);
      if (opts?.solid === true) {
        allColliders.push(makePolyCollider(meta.id, ox, oz, yaw, lx, lz, w, d, opts.collideH ?? h, Math.max(0, ly - h * 0.5), opts.ry ?? 0));
      }
      return makeHandle(`${file}.box`);
    },
    cyl(rTop, rBot, h, lx, ly, lz, mat, opts = {}) {
      checkNums(`${file}.cyl`, [rTop, rBot, h, lx, ly, lz]);
      assert(VALID_MATS.has(String(mat)), `${file}: unknown material '${mat}'`);
      primCount++;
      trackLZ(lz, Math.max(Math.abs(rTop), Math.abs(rBot)) * 2);
      if (opts?.solid === true) {
        const r = Math.max(Math.abs(rTop), Math.abs(rBot), 0.15);
        const pos = localToWorld(ox, oz, yaw, lx, lz);
        allColliders.push({
          id: meta.id, kind: 'circle', x: pos.x, z: pos.z, radius: r,
          minX: pos.x - r, maxX: pos.x + r, minZ: pos.z - r, maxZ: pos.z + r,
          height: opts.collideH ?? h, baseOffset: Math.max(0, ly - h * 0.5),
        });
      }
      return makeHandle(`${file}.cyl`);
    },
    cone(r, h, lx, ly, lz, mat, opts = {}) {
      checkNums(`${file}.cone`, [r, h, lx, ly, lz]);
      assert(VALID_MATS.has(String(mat)), `${file}: unknown material '${mat}'`);
      primCount++;
      trackLZ(lz, Math.abs(r) * 2);
      if (opts?.solid === true) {
        const pos = localToWorld(ox, oz, yaw, lx, lz);
        allColliders.push({
          id: meta.id, kind: 'circle', x: pos.x, z: pos.z, radius: r,
          minX: pos.x - r, maxX: pos.x + r, minZ: pos.z - r, maxZ: pos.z + r,
          height: opts.collideH ?? h, baseOffset: Math.max(0, ly - h * 0.5),
        });
      }
      return makeHandle(`${file}.cone`);
    },
    sphere(r, lx, ly, lz, mat, opts = {}) {
      checkNums(`${file}.sphere`, [r, lx, ly, lz]);
      assert(VALID_MATS.has(String(mat)), `${file}: unknown material '${mat}'`);
      primCount++;
      trackLZ(lz, Math.abs(r) * 2);
      if (opts?.solid === true) {
        const pos = localToWorld(ox, oz, yaw, lx, lz);
        allColliders.push({
          id: meta.id, kind: 'circle', x: pos.x, z: pos.z, radius: r,
          minX: pos.x - r, maxX: pos.x + r, minZ: pos.z - r, maxZ: pos.z + r,
          height: opts.collideH ?? r * 2, baseOffset: Math.max(0, ly - r),
        });
      }
      return makeHandle(`${file}.sphere`);
    },
    ring(r0, r1, lx, ly, lz, mat) {
      checkNums(`${file}.ring`, [r0, r1, lx, ly, lz]);
      assert(VALID_MATS.has(String(mat)), `${file}: unknown material '${mat}'`);
      primCount++;
      trackLZ(lz, Math.max(Math.abs(r0), Math.abs(r1)) * 2);
      return makeHandle(`${file}.ring`);
    },
    arch(span, height, thick, depth, lx, ly, lz, mat) {
      checkNums(`${file}.arch`, [span, height, thick, depth, lx, ly, lz]);
      assert(VALID_MATS.has(String(mat)), `${file}: unknown material '${mat}'`);
      primCount++;
      trackLZ(lz, depth);
    },
    gable(w, rise, d, lx, ly, lz, mat) {
      checkNums(`${file}.gable`, [w, rise, d, lx, ly, lz]);
      assert(VALID_MATS.has(String(mat)), `${file}: unknown material '${mat}'`);
      primCount++;
      trackLZ(lz, d);
    },
    sign(text, _sub, w, h, lx, ly, lz) {
      assert(typeof text === 'string' && text.length > 0, `${file}: empty sign title`);
      checkNums(`${file}.sign`, [w, h, lx, ly, lz]);
      trackLZ(lz, 0.2);
      return makeHandle(`${file}.sign`);
    },
    light(colorHex, intensity, distance, lx, ly, lz) {
      checkNums(`${file}.light`, [colorHex, intensity, distance, lx, ly, lz]);
    },
    collide(lx, lz, w, d, h = 3, opts = {}) {
      checkNums(`${file}.collide`, [lx, lz, w, d, h]);
      if (opts?.circleRadius && opts.circleRadius > 0) {
        const pos = localToWorld(ox, oz, yaw, lx, lz);
        const r = opts.circleRadius;
        allColliders.push({
          id: meta.id, kind: 'circle', x: pos.x, z: pos.z, radius: r,
          minX: pos.x - r, maxX: pos.x + r, minZ: pos.z - r, maxZ: pos.z + r,
          height: h, baseOffset: opts.baseOffset ?? 0,
        });
      } else {
        allColliders.push(makePolyCollider(meta.id, ox, oz, yaw, lx, lz, w, d, h, opts?.baseOffset ?? 0));
      }
    },
    interact(spec) {
      assert(spec && typeof spec.id === 'string' && spec.id.length > 0, `${file}: invalid interact id`);
      checkNums(`${file}.interact`, [spec.lx, spec.ly ?? 0, spec.lz]);
      interactCount++;
      const pos = localToWorld(ox, oz, yaw, spec.lx, spec.lz);
      allZones.push({
        buildingId: meta.id,
        id: spec.id,
        x: pos.x,
        y: spec.ly ?? 0,
        z: pos.z,
        radius: spec.radius ?? 3.4,
        effect: spec.effect,
        teleportWorld: spec.teleportWorld,
      });
    },
    animate(fn) {
      assert(typeof fn === 'function', `${file}: animate expects function`);
      animFns.push(fn);
    },
  };

  mod.build(kit);
  assert(primCount >= 40, `${file}: expected >= 40 primitives, found ${primCount}`);
  assert(interactCount >= 1, `${file}: expected >= 1 interaction zone`);
  moduleAudits.push({ file, slug: meta.slug, origin: meta.origin, minLZ });
  totalPrimitives += primCount;

  for (const t of [0, 0.5, 1.25, 2.5]) {
    for (const fn of animFns) {
      fn({ time: t, dt: 0.016, nightFactor: 0.85, activeBoost: t > 1 ? 0.6 : 0 });
    }
  }
}

// Spatial hash for building colliders
const CELL = 64;
const key = (gx, gz) => gx * 65536 + gz;
/** @type {Map<number, any[]>} */
const colGrid = new Map();
for (const c of allColliders) {
  const x0 = Math.floor((c.minX - 2) / CELL);
  const x1 = Math.floor((c.maxX + 2) / CELL);
  const z0 = Math.floor((c.minZ - 2) / CELL);
  const z1 = Math.floor((c.maxZ + 2) / CELL);
  for (let gx = x0; gx <= x1; gx++) {
    for (let gz = z0; gz <= z1; gz++) {
      const k = key(gx, gz);
      let bucket = colGrid.get(k);
      if (!bucket) {
        bucket = [];
        colGrid.set(k, bucket);
      }
      bucket.push(c);
    }
  }
}

function queryCols(px, pz) {
  return colGrid.get(key(Math.floor(px / CELL), Math.floor(pz / CELL))) || [];
}

function colliderDist(c, px, pz) {
  return c.kind === 'circle'
    ? Math.hypot(px - c.x, pz - c.z) - c.radius
    : wallDistance(c, px, pz).distance;
}

// Sample from each entrance, including the interior turns. A building may pass
// the city flood fill even when its only route to the court is a side gap.
function checkRecPath(origin,path,y=0){
  for(let i=1;i<path.length;i++){
    const [x,z]=path[i-1],[u,v]=path[i];
    const n=Math.ceil(5*Math.hypot(u-x,v-z));
    for(let j=0;j<=n;j++){
      const p=localToWorld(origin[0],origin[1],origin[2],x+(u-x)*j/n,z+(v-z)*j/n);
      const cols=queryCols(p.x,p.z);
      if(y) assert(cols.some(c=>Math.abs(c.baseOffset+c.height-y)<.08 && colliderDist(c,p.x,p.z)<=.02),
        'Track deck gap at '+JSON.stringify(p));
      for(const col of cols){
        if(col.baseOffset>y+1.9 || col.baseOffset+col.height<y+.22) continue;
        assert(colliderDist(col,p.x,p.z)>.34,'Blocked athletics route '+col.id+' at '+JSON.stringify(p));
      }
    }
  }
}
// Sample the actual floor and collider clearance on both routes to Room 66.
function checkSciencePath(origin,path){
  let last=0;
  for(let i=1;i<path.length;i++){
    const [a,b]=path[i-1],[u,v]=path[i],steps=Math.ceil(Math.hypot(u-a,v-b)*12);
    for(let k=0;k<=steps;k++){
      const x=a+(u-a)*k/steps,z=b+(v-b)*k/steps;
      const p=localToWorld(origin.x,origin.z,origin.yaw,x,z);
      const y=scienceFloor(p.x,p.z,last);
      assert(Math.abs(last-y)<.21,'Step discontinuity at '+[x,z,last,y]);
      for(const c of queryCols(p.x,p.z)){
        if(c.baseOffset>y+1.8 || c.baseOffset+c.height<y+.22) continue;
        assert(colliderDist(c,p.x,p.z)>.34,'Route blocked by '+c.id+' at '+[x,z]);
      }
      last=y;
    }
  }
}
checkSciencePath(rock,[[0,-5],[0,7],[5.76,7],[5.76,32],[-5.76,32],[-5.76,7],[0,7],[0,-5]]);
checkSciencePath(gatehouse.origin,[[-5,.95],[.82,.95],[.82,-1.41],[.82,.95],[-5,.95]]);
const across179=[[11.5,2],[11.5,-15.09],[21.5,-15.09],[21.5,2]];
checkSciencePath(chemistry,[[6,-21],[6,2],...across179,[6,2],[6,-21]]);
checkSciencePath(chemistry,[[-16,12],[-8.03,12],[-8.03,8],[-.1,8],[6,8],[6,2],...across179,
  [32,2],[32,42.6],[82,42.6],[82,56],[65,56]]);
const arcWalk=Array.from({length:81},(_,i)=>rampPoint(i*rampLength/80));
checkSciencePath(roessler,[[-4,-10.5],...arcWalk,[-21.5,7.5],[-4.12,7.5],[-4.12,20],[4.12,20],[4.12,8],[0,8],[0,-14]]);
checkSciencePath(bainerEast,[[0,12],[0,-3],[8,-3],[0,-3],[0,-10.8],[0,12]]);
const under=localToWorld(kemperSouth.x,kemperSouth.z,kemperSouth.yaw,-9,-2);
assert.equal(scienceFloor(under.x,under.z,0),0);
assert.equal(scienceFloor(under.x,under.z,4.08),4.08);
const stair=Array.from({length:97},(_,i)=>kemperStep(i/96).slice(0,2));
checkSciencePath(kemperSouth,[[12.25,6],[12.25,-9],[0,-9],...stair,[-10,-2],...stair.toReversed(),[0,-9],[-12.25,-9],[-12.25,6]]);
checkSciencePath(esauWest,[[0,6],[0,-21],[0,6]]);
checkRecPath([35,240,.2189],[[-65,-11.5],[-47,-11.5],[-47,7],[-24,7],[-24,0],[-2,0]]);
const arcOrigin=[-882,-110,0];
checkRecPath(arcOrigin,[[66,0],[41,0],[41,25],[34,25],[34,16],[6.5,16],[6.5,26],[4,26]]);
checkRecPath(arcOrigin,[[40,0],[40,-34.5],[21.5,-34.5],[21.5,-39]]);
checkRecPath(arcOrigin,[[40,0],[14,0],[14,9],[-16.6,9],[6.5,9],[6.5,15],[-35,15],[-41,7],[-39,2]]);
checkRecPath(arcOrigin,[[6.5,16],[6.5,30],[-39.6,30],[-39.6,40]]);
checkRecPath(arcOrigin,[[0,36.6],[14.45,36.6],[14.45,-36.6],[-14.45,-36.6],
  [-14.45,36.6],[0,36.6]].map(([x,z])=>gymPoint(x,z)),5.4);
for(const side of [-1,1]){
  checkRecPath([-843.32,9.65,1.56],[[side*12,16],[side*12,-2.1],[0,-2.1],[0,-38.5],[8.54,-38.5]]);
}
// 1. Check SPOTS clearances (>= 0.65m) and G St. doorways (>= 0.8m)
for (const sp of SPOTS) {
  for (const c of queryCols(sp.x, sp.z)) {
    if (c.baseOffset > 2.2) continue;
    const d = colliderDist(c, sp.x, sp.z);
    assert(d >= 0.65, `Collider in ${c.id} clips spot ${sp.id} (${d.toFixed(2)}m)`);
  }
}
for (const store of Object.values(PARODY_TARGETS)) {
  const p = storeWorldPoint(store.id, -0.8, 0);
  for (const c of queryCols(p.x, p.z)) {
    if (c.baseOffset > 2.2) continue;
    const d = colliderDist(c, p.x, p.z);
    assert(d >= 0.8, `Collider in ${c.id} blocks G St store doorway ${store.id} (${d.toFixed(2)}m)`);
  }
}

// 2. Check all 23 GTFS Unitrans routes (> 1.6m) & UNITRANS_STOPS shelters
const unitransData = JSON.parse(await readFile(new URL('../data/unitrans.json', import.meta.url), 'utf8'));
const net = service(unitransData);
for (const r of net.routes) {
  for (let i = 1; i < r.points.length; i++) {
    const [x0, z0] = r.points[i - 1];
    const [x1, z1] = r.points[i];
    const len = Math.hypot(x1 - x0, z1 - z0);
    if (!len) continue;
    const steps = Math.ceil((len + 11.2) / 0.6);
    for (let j = 0; j <= steps; j++) {
      const f = ((len + 11.2) * (j / steps) - 5.6) / len;
      const px = x0 + f * (x1 - x0);
      const pz = z0 + f * (z1 - z0);
      for (const c of queryCols(px, pz)) {
        if (c.baseOffset > 4.2) continue;
        const d = colliderDist(c, px, pz);
        assert(d > 1.6, `GTFS Unitrans line ${r.line} clips ${c.id} (${d.toFixed(2)}m)`);
      }
    }
  }
}
for (const stop of UNITRANS_STOPS) {
  for (const c of queryCols(stop.shelterX, stop.shelterZ)) {
    if (c.baseOffset > 3.0) continue;
    assert(colliderDist(c, stop.shelterX, stop.shelterZ) > 1.5, `Collider in ${c.id} clips shelter ${stop.id}`);
  }
}
for (const route of UNITRANS_ROUTES) {
  const pts = roundPolylineCorners(route.points, 5.5, 4);
  for (let i = 0; i < pts.length; i++) {
    const [px, pz] = pts[i];
    for (const c of queryCols(px, pz)) {
      if (c.baseOffset > 4.2) continue;
      assert(colliderDist(c, px, pz) > 1.2, `Ambient Unitrans ${route.id} clips ${c.id}`);
    }
  }
}

// 3. Check 2m flood-fill reachability for ground building zones + roof support for elevators
const raw = JSON.parse(await readFile(new URL('../data/davis.json', import.meta.url), 'utf8'));
const { blocked } = navigation(raw);
const colBlocked = (wx, wz) => {
  for (const c of queryCols(wx, wz)) {
    if (c.baseOffset > 2.2) continue;
    if (colliderDist(c, wx, wz) < 0.35) return true;
  }
  return false;
};
const isWalkBlocked = (wx, wz) => blocked(wx, wz) || colBlocked(wx, wz);
// Check through both wash tunnels and into an open service bay.
for(const [x,z] of [[-878.25,1030.85],[-869.63,1037.42]]){
  for(let i=-12;i<=12;i++) assert(!isWalkBlocked(x,z+i),'Blocked wash at '+x+', '+(z+i));
}
for(let x=-916;x<=-890;x++) assert(!isWalkBlocked(x,1029.33),'Blocked Unitrans service bay at '+x);
for(const [x,z] of [[-120,756],[-846,442]]) assert(!isWalkBlocked(x,z),'Blocked tower approach at '+x);
// Follow the residence lobby, social lounge and double-room doorway. Sample
// between turns to catch a stray pane or a solid survey extrusion at entry.
for(const [ox,oz] of [[-765,673],[-603,528]]){
  const route=[[0,6],[0,-7.4],[-10,-7.4],[-10,-5.65],[-10,-7.4],[-13.2,-8],[-13.2,-11.7],[-14,-11.7],[-14,-13]];
  for(let j=1;j<route.length;j++){
    const [a,b]=route[j-1],[x,z]=route[j];
    for(let k=0;k<=40;k++){
      const u=ox+a+(x-a)*k/40,v=oz+b+(z-b)*k/40;
      assert(!isWalkBlocked(u,v), 'Tercero interior blocked at '+u+', '+v);
    }
  }
}
const minGx = -550;
const maxGx = 650;
const minGz = -350;
const maxGz = 650;
const stride = maxGx - minGx + 1;
const rows = maxGz - minGz + 1;
const startIdx = (0 - minGz) * stride + (0 - minGx);
const visited = new Uint8Array(stride * rows);
const queue = [startIdx];
visited[startIdx] = 1;
for (let i = 0; i < queue.length; i++) {
  const k = queue[i];
  const gx = (k % stride) + minGx;
  const gz = Math.floor(k / stride) + minGz;
  const wx = gx * 2;
  const wz = gz * 2;
  for (const [dgx, dgz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const ngx = gx + dgx;
    const ngz = gz + dgz;
    if (ngx < minGx || ngx > maxGx || ngz < minGz || ngz > maxGz) continue;
    const next = (ngz - minGz) * stride + (ngx - minGx);
    if (visited[next] !== 0) continue;
    if (isWalkBlocked(wx + dgx, wz + dgz) || isWalkBlocked(wx + 2 * dgx, wz + 2 * dgz)) continue;
    visited[next] = 1;
    queue.push(next);
  }
}
// A 2 m world grid cannot follow a rotated, 1.8 m auditorium aisle.
// Search locally at 25 cm resolution until the walk joins the world flood.
function connectsToStreet(zone){
  const x0=Math.round(zone.x*4),z0=Math.round(zone.z*4);
  const todo=[[x0,z0]],seen=new Set();
  for(let i=0;i<todo.length;i++){
    const [x,z]=todo[i],cellId=key(x,z);
    if(seen.has(cellId)||Math.abs(x-x0)>160||Math.abs(z-z0)>160) continue;
    seen.add(cellId);
    const wx=x/4,wz=z/4,h=scienceFloor(wx,wz);
    if(blocked(wx,wz)||queryCols(wx,wz).some(c=>c.baseOffset<h+1.8 &&
        c.baseOffset+c.height>h+.22 && colliderDist(c,wx,wz)<.35)) continue;
    if(x%8===0 && z%8===0 && visited[(z/8-minGz)*stride+x/8-minGx]) return true;
    for(const [a,b] of [[x+1,z],[x-1,z],[x,z+1],[x,z-1]]){
      if(Math.abs(scienceFloor(a/4,b/4)-h)<.21) todo.push([a,b]);
    }
  }
  return false;
}
for (const z of allZones) {
  if (z.y > 1.5) continue;
  let reachable = false;
  if (z.x < minGx * 2 || z.x > maxGx * 2 || z.z < minGz * 2 || z.z > maxGz * 2) {
    // Sacramento Valley Station is outside the Davis navigation polygon grid: verify local collider clearance
    reachable = !colBlocked(z.x, z.z);
    assert(reachable, `Off-corridor ground interaction ${z.id} (${z.buildingId}) is blocked by a collider!`);
    continue;
  }
  const gx0 = Math.floor((z.x - z.radius) / 2);
  const gx1 = Math.ceil((z.x + z.radius) / 2);
  const gz0 = Math.floor((z.z - z.radius) / 2);
  const gz1 = Math.ceil((z.z + z.radius) / 2);
  for (let gx = gx0; gx <= gx1 && !reachable; gx++) {
    for (let gz = gz0; gz <= gz1 && !reachable; gz++) {
      if (gx < minGx || gx > maxGx || gz < minGz || gz > maxGz) continue;
      if (Math.hypot(gx * 2 - z.x, gz * 2 - z.z) <= z.radius && visited[(gz - minGz) * stride + (gx - minGx)]) {
        reachable = true;
      }
    }
  }
  if(!reachable && (z.id==='CHEMISTRY_179'||z.id==='ROCK_194'||z.id==='HUTCHISON_GATEHOUSE')) reachable=connectsToStreet(z);
  assert(reachable, `Ground interaction ${z.id} (${z.buildingId}) is unreachable!`);
}

// Verify elevator teleportWorld rooftop destinations land over solid merged building roofs
const campusData = JSON.parse(await readFile(new URL('../data/campus.json', import.meta.url), 'utf8'));
const baseChunks = JSON.parse(await readFile(new URL('../data/davis_chunks.json', import.meta.url), 'utf8'));
const merged = campusChunks(campusData, baseChunks);
const roofBuildings = Object.values(merged.chunks)
  .flatMap((c) => c.buildings ?? [])
  .filter((b) => Array.isArray(b.footprint));
for (const z of allZones) {
  if (z.effect === 'ELEVATOR' && z.teleportWorld && z.teleportWorld.y > 2) {
    const tp = z.teleportWorld;
    const hitRoof = roofBuildings.some((b) => wallDistance(b, tp.x, tp.z).distance <= -0.2);
    assert(hitRoof, `Elevator ${z.id} rooftop destination (${tp.x}, ${tp.z}) not inside a solid building roof`);
  }
}

// Automated 360-degree building backing & zero-gap assertion for all attached facade modules
const ATTACHED_SLUGS = new Set([
  'b13_sproul_hall', 'b14_mrak_hall', 'b15_mondavi_center', 'b16_manetti_shrem_museum',
  'b17_north_hall', 'b18_south_hall', 'b19_wellman_hall', 'b20_hart_hall',
  'b21_walker_hall', 'b22_student_community_center', 'b23_hickey_gym',
  'b25_kemper_hall', 'b27_old_city_hall', 'b28_pence_gallery',
  'b29_us_bicycling_hall_of_fame', 'b30_hattie_weber_museum', 'b31_varsity_theatre',
  'b40_king_hall_law', 'b41_bainer_engineering', 'b42_roessler_physics', 'b43_chemistry_courtyard',
  'b44_freeborn_plaza', 'b45_young_hall_courtyard', 'b46_voorhies_literary_court',
  'b47_olson_hall_plaza', 'b48_clark_kerr_tower', 'b49_pitzer_recital_hall',
  'b51_quad_parking_beacon', 'b52_gateway_welcome_arch',
  'b53_hallmark_inn_clock', 'b55_wyatt_pavilion_theater', 'b56_everson_hall_arcade',
  'b57_california_hall_rotunda', 'b58_latitude_dining_market', 'b59_buehler_alumni_rotunda',
  'b60_mondavi_wine_food_institute',
]);
for (const entry of moduleAudits) {
  if (!ATTACHED_SLUGS.has(entry.slug)) continue;
  assert(entry.minLZ <= -0.85, `${entry.file}: rear socketing minLZ=${entry.minLZ.toFixed(2)} must be <= -0.85`);
  const backPt = localToWorld(entry.origin.x, entry.origin.z, entry.origin.yaw, 0, -0.6);
  const hasParent = roofBuildings.some((b) => wallDistance(b, backPt.x, backPt.z).distance <= 0.15);
  assert(hasParent, `${entry.file}: missing solid 3D parent building behind (${backPt.x.toFixed(2)}, ${backPt.z.toFixed(2)})`);
}

// 4. Unit-test createWorldInteract (Press E, Hold E, yRadius separation, crime yield)
function makeTestBus() {
  /** @type {Map<string, Set<Function>>} */
  const map = new Map();
  /** @type {Array<{ name: string, detail: any }>} */
  const log = [];
  return {
    log,
    on(name, fn) {
      if (!map.has(name)) map.set(name, new Set());
      map.get(name)?.add(fn);
      return () => map.get(name)?.delete(fn);
    },
    emit(name, detail) {
      log.push({ name, detail });
      for (const fn of map.get(name) || []) fn(detail);
    },
  };
}

const tBus = makeTestBus();
/** @type {string[]} */
const triggeredIds = [];
let playerPos = { x: 10, y: 0, z: 10 };
const mockZones = [
  { id: 'TEST_PRESS', targetId: 'WORLD:BLDG:TEST_PRESS', x: 10, y: 0, z: 10, radius: 3, yRadius: 3, holdDurationMs: 0, label: 'Press E · Ground', cooldownUntilMs: 0 },
  { id: 'TEST_ROOF', targetId: 'WORLD:BLDG:TEST_ROOF', x: 10, y: 25, z: 10, radius: 3, yRadius: 3, holdDurationMs: 0, label: 'Press E · Roof', cooldownUntilMs: 0 },
  { id: 'TEST_HOLD', targetId: 'WORLD:BLDG:TEST_HOLD', x: 30, y: 0, z: 30, radius: 3, yRadius: 3, holdDurationMs: 1000, label: 'Hold E · Tap', cooldownUntilMs: 0 },
];
const wi = createWorldInteract({
  bus: tBus,
  player: { getState: () => ({ ...playerPos, ridingBus: false, ridingTrain: false }) },
  buildings: {
    getInteractiveZones: () => mockZones,
    triggerZone(zone) {
      triggeredIds.push(zone.id);
      zone.cooldownUntilMs = Date.now() + 5000;
    },
  },
});

// Ground vs Roof yRadius check
wi.update(0.016);
tBus.emit('input:interact', { down: true });
tBus.emit('input:interact', { down: false });
assert.deepEqual(triggeredIds, ['TEST_PRESS']);

playerPos = { x: 10, y: 25, z: 10 };
wi.update(0.016);
tBus.emit('input:interact', { down: true });
tBus.emit('input:interact', { down: false });
assert.deepEqual(triggeredIds, ['TEST_PRESS', 'TEST_ROOF']);

// Hold E check (partial release resets, full hold triggers once)
playerPos = { x: 30, y: 0, z: 30 };
wi.update(0.016);
tBus.emit('input:interact', { down: true });
wi.update(0.25);
wi.update(0.25);
assert.equal(triggeredIds.length, 2, 'Hold E should not fire before 100%');
tBus.emit('input:interact', { down: false });
wi.update(0.25);
assert.equal(triggeredIds.length, 2, 'Hold E reset on release');
tBus.emit('input:interact', { down: true });
for (let i = 0; i < 6; i++) wi.update(0.2);
assert.deepEqual(triggeredIds, ['TEST_PRESS', 'TEST_ROOF', 'TEST_HOLD']);

// Crime prompt preemption check
mockZones[2].cooldownUntilMs = 0;
tBus.emit('interact:prompt', { targetId: 'STORE_1_REGISTER', label: 'Rob Register', holdDurationMs: 1000 });
tBus.emit('input:interact', { down: true });
for (let i = 0; i < 6; i++) wi.update(0.2);
assert.equal(triggeredIds.length, 3, 'World interact must yield while crime prompt owns HUD');
tBus.emit('interact:prompt', { targetId: null, label: '', holdDurationMs: 0 });
wi.dispose();

console.log(
  `Building gate OK: 78 buildings (${totalPrimitives} primitives, ${allColliders.length} colliders, ${allZones.length} interact zones), 0 Spot/Unitrans conflicts, flood-fill & Hold-E verified.`,
);
