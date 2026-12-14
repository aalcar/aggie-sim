import {standaloneCampusModels} from './campusFacades.js';
import {
  AD_PLACEMENTS,
  CAMPUS_LANDMARKS,
  PARODY_TARGETS,
  WORLD_ORIGIN,
  latLonToWorld,
} from '../../contracts/WORLD_CONTRACT.js';
import { wallDistance } from './footprint.js';
import { storeFootprint } from './storefronts.js';

const POLYGON_OVERLAP_EPS = 0.18;
const TREE_BUILDING_MARGIN = 1.8;
const LAMP_BUILDING_MARGIN = 1.2;

const muPos = latLonToWorld(CAMPUS_LANDMARKS.MU_SPAWN.lat, CAMPUS_LANDMARKS.MU_SPAWN.lon);
const shieldsPos = latLonToWorld(CAMPUS_LANDMARKS.SHIELDS_LIBRARY.lat, CAMPUS_LANDMARKS.SHIELDS_LIBRARY.lon);
const siloPos = latLonToWorld(CAMPUS_LANDMARKS.SILO_CASINO.lat, CAMPUS_LANDMARKS.SILO_CASINO.lon);
const cowsPos = latLonToWorld(CAMPUS_LANDMARKS.TERCERO_COWS.lat, CAMPUS_LANDMARKS.TERCERO_COWS.lon);
const fencePos = latLonToWorld(CAMPUS_LANDMARKS.ARBORETUM_FENCE.lat, CAMPUS_LANDMARKS.ARBORETUM_FENCE.lon);
const depotPos = latLonToWorld(CAMPUS_LANDMARKS.AMTRAK_DEPOT.lat, CAMPUS_LANDMARKS.AMTRAK_DEPOT.lon);

/**
 * Exact AABB exclusion zones for every hero procedural landmark, parody storefront,
 * billboard, Campus Heist zone, and stunt ramp runway.
 * Prevents campus.json and downtown davis_chunks.json buildings/trees from colliding with gameplay spaces.
 */
export const RESERVED_ZONES = Object.freeze([
  // Hero campus landmarks
  Object.freeze({
    id: 'MU_SPAWN',
    kind: 'landmark',
    minX: muPos.x - 30,
    maxX: muPos.x + 32,
    minZ: muPos.z - 42,
    maxZ: muPos.z + 24,
  }),
  Object.freeze({
    id: 'SHIELDS_LIBRARY',
    kind: 'landmark',
    minX: shieldsPos.x - 36,
    maxX: shieldsPos.x + 36,
    minZ: shieldsPos.z - 24,
    maxZ: shieldsPos.z + 36,
  }),
  Object.freeze({
    id: 'SILO_CASINO',
    kind: 'landmark',
    minX: siloPos.x - 32,
    maxX: siloPos.x + 42,
    minZ: siloPos.z - 34,
    maxZ: siloPos.z + 32,
  }),
  Object.freeze({
    id: 'TERCERO_COWS',
    kind: 'landmark',
    minX: cowsPos.x - 34,
    maxX: cowsPos.x + 34,
    minZ: cowsPos.z - 20,
    maxZ: cowsPos.z + 30,
  }),
  Object.freeze({
    id: 'ARBORETUM_FENCE',
    kind: 'landmark',
    minX: fencePos.x - 36,
    maxX: fencePos.x + 36,
    minZ: fencePos.z - 36,
    maxZ: fencePos.z + 36,
  }),
  Object.freeze({
    id: 'AMTRAK_DEPOT',
    kind: 'landmark',
    minX: depotPos.x - 38,
    maxX: depotPos.x + 38,
    minZ: depotPos.z - 34,
    maxZ: depotPos.z + 28,
  }),
  Object.freeze({
    id: 'TAPS_CITATION_VAULT',
    kind: 'landmark',
    minX: -769.6,
    maxX: -760,
    minZ: 115,
    maxZ: 127,
  }),
  // All 4 Downtown Davis parody storefronts aligned to their map parcels
  ...Object.values(PARODY_TARGETS).map((target) => {
    if (target.id === 'MUSHKAS_CAFE') {
      // Covers Mushka's OSM footprint & south patio while keeping Varsity Theatre (minX=784.50) untouched
      return Object.freeze({
        id: 'STORE_MUSHKAS_CAFE',
        kind: 'store',
        minX: 775.2,
        maxX: 784.3,
        minZ: -151.5,
        maxZ: -140.0,
      });
    }
    const fp = storeFootprint(target.id);
    return Object.freeze({
      id: `STORE_${target.id}`,
      kind: 'store',
      minX: fp.minX - 1.5,
      maxX: fp.maxX + 1.5,
      minZ: fp.minZ - 1.5,
      maxZ: fp.maxZ + 1.5,
    });
  }),
  // All 3 In-World Billboards (radius 10m)
  ...AD_PLACEMENTS.IN_WORLD_BILLBOARDS.map((bb) => Object.freeze({
    id: bb.id,
    kind: 'billboard',
    minX: bb.worldPos.x - 10,
    maxX: bb.worldPos.x + 10,
    minZ: bb.worldPos.z - 10,
    maxZ: bb.worldPos.z + 10,
  })),
  // Key Stunt Ramp & Boost Pad clear runways
  Object.freeze({
    id: 'MU_QUAD_RUNWAY',
    kind: 'ramp',
    minX: -16,
    maxX: 16,
    minZ: 16,
    maxZ: 80,
  }),
  Object.freeze({
    id: 'ARBORETUM_JUMP_RUNWAY',
    kind: 'ramp',
    minX: 28,
    maxX: 56,
    minZ: 412,
    maxZ: 502,
  }),
  Object.freeze({
    id: 'SILO_CIRCLE_RUNWAY',
    kind: 'ramp',
    minX: -265,
    maxX: -225,
    minZ: 295,
    maxZ: 340,
  }),
]);

/** @type {Promise<any> | null} */
let campusPromise = null;
/** @type {Promise<any> | null} */
let baseChunksPromise = null;
/** @type {Promise<any> | null} */
let surveyPromise = null;
/** @type {WeakMap<object, WeakMap<object, any>>} */
const mergedChunksCache = new WeakMap();

export function loadCampus() {
  if (!campusPromise) {
    campusPromise = fetch(new URL('../../data/campus.json', import.meta.url))
      .then((response) => {
        if (!response.ok) throw Error('UC Davis map HTTP ' + response.status);
        return response.json();
      })
      .catch((err) => {
        campusPromise = null;
        throw err;
      });
  }
  return campusPromise;
}

export function loadBaseChunks() {
  if (!baseChunksPromise) {
    baseChunksPromise = fetch(new URL('../../data/davis_chunks.json', import.meta.url))
      .then((response) => {
        if (!response.ok) throw Error('Davis base chunks HTTP ' + response.status);
        return response.json();
      })
      .catch((err) => {
        baseChunksPromise = null;
        throw err;
      });
  }
  return baseChunksPromise;
}

export function loadSurvey() {
  if (!surveyPromise) {
    surveyPromise = fetch(new URL('../../data/davis.json', import.meta.url))
      .then((response) => {
        if (!response.ok) throw Error('Davis survey HTTP ' + response.status);
        return response.json();
      })
      .catch((err) => {
        surveyPromise = null;
        throw err;
      });
  }
  return surveyPromise;
}

export function releaseBootCaches() {
  campusPromise = null;
  baseChunksPromise = null;
  surveyPromise = null;
}

export function bounds({ footprint }) {
  let left = Infinity;
  let right = -Infinity;
  let top = Infinity;
  let bottom = -Infinity;
  for (let i = 0; i < footprint.length; i++) {
    const x = footprint[i][0];
    const z = footprint[i][1];
    if (x < left) left = x;
    if (x > right) right = x;
    if (z < top) top = z;
    if (z > bottom) bottom = z;
  }
  return { left, right, top, bottom, x: (left + right) / 2, z: (top + bottom) / 2 };
}

/**
 * Compute world-space AABB for either a polygon-footprint campus record or a box-format chunk building.
 * @param {any} b
 */
export function buildingBox(b) {
  if (!b) return null;
  if (Array.isArray(b.footprint) && b.footprint.length >= 3) {
    const r = bounds(b);
    if (!Number.isFinite(r.left) || !Number.isFinite(r.top)) return null;
    return {
      minX: r.left,
      maxX: r.right,
      minZ: r.top,
      maxZ: r.bottom,
      x: r.x,
      z: r.z,
      name: b.name || '',
      src: 'campus',
    };
  }
  const cx = Number(b.x ?? b.cx ?? 0);
  const cz = Number(b.z ?? b.cz ?? 0);
  const w = Math.max(2, Number(b.w ?? b.width ?? 14));
  const d = Math.max(2, Number(b.d ?? b.depth ?? b.l ?? 14));
  const rot = Number(b.rot ?? b.yaw ?? b.angle ?? 0);
  if (!Number.isFinite(cx) || !Number.isFinite(cz)) return null;
  const hw = w * 0.5;
  const hd = d * 0.5;
  const c = Math.abs(Math.cos(rot));
  const s = Math.abs(Math.sin(rot));
  const ex = hw * c + hd * s;
  const ez = hw * s + hd * c;
  return {
    minX: cx - ex,
    maxX: cx + ex,
    minZ: cz - ez,
    maxZ: cz + ez,
    x: cx,
    z: cz,
    name: b.name || '',
    src: 'base',
  };
}

function boxesOverlap(a, b, margin = 0) {
  return (
    a.minX < b.maxX + margin &&
    a.maxX + margin > b.minX &&
    a.minZ < b.maxZ + margin &&
    a.maxZ + margin > b.minZ
  );
}

function pointInBox(px, pz, b, margin = 0) {
  return (
    px >= b.minX - margin &&
    px <= b.maxX + margin &&
    pz >= b.minZ - margin &&
    pz <= b.maxZ + margin
  );
}

function segCrossStrict(ax, az, bx, bz, cx, cz, dx, dz) {
  const d1x = bx - ax;
  const d1z = bz - az;
  const d2x = dx - cx;
  const d2z = dz - cz;
  const cross = d1x * d2z - d1z * d2x;
  if (Math.abs(cross) < 1e-8) return false;
  const t = ((cx - ax) * d2z - (cz - az) * d2x) / cross;
  const u = ((cx - ax) * d1z - (cz - az) * d1x) / cross;
  return t > 0.02 && t < 0.98 && u > 0.02 && u < 0.98;
}

/**
 * Exact 2D interior polygon overlap test (allows shared party walls within `eps` m).
 * @param {any} a
 * @param {any} b
 * @param {number} [eps]
 */
export function polysInteriorOverlap(a, b, eps = POLYGON_OVERLAP_EPS) {
  const fa = a.footprint;
  const fb = b.footprint;
  if (!Array.isArray(fa) || !Array.isArray(fb) || fa.length < 3 || fb.length < 3) {
    return boxesOverlap(a, b, eps);
  }
  for (let i = 0; i < fa.length; i++) {
    const p = fa[i];
    const q = fa[(i + 1) % fa.length];
    if (wallDistance(b, p[0], p[1]).distance < -eps) return true;
    if (wallDistance(b, (p[0] + q[0]) * 0.5, (p[1] + q[1]) * 0.5).distance < -eps) return true;
  }
  for (let i = 0; i < fb.length; i++) {
    const p = fb[i];
    const q = fb[(i + 1) % fb.length];
    if (wallDistance(a, p[0], p[1]).distance < -eps) return true;
    if (wallDistance(a, (p[0] + q[0]) * 0.5, (p[1] + q[1]) * 0.5).distance < -eps) return true;
  }
  const axCenter = Number.isFinite(a.x) ? a.x : bounds(a).x;
  const azCenter = Number.isFinite(a.z) ? a.z : bounds(a).z;
  const bxCenter = Number.isFinite(b.x) ? b.x : bounds(b).x;
  const bzCenter = Number.isFinite(b.z) ? b.z : bounds(b).z;
  // An AABB center can fall in a courtyard, outside its own building.
  const shared=(x,z)=>wallDistance(a,x,z).distance < -eps && wallDistance(b,x,z).distance < -eps;
  if(shared(axCenter,azCenter)||shared(bxCenter,bzCenter)) return true;
  // Coincident concave shells have no crossing edges or interior vertices.
  // Probe both sides because raw GIS and OSM rings can wind differently.
  for(let i=0;i<fa.length;i++){
    const [x,z]=fa[i], [u,v]=fa[(i+1)%fa.length], length=Math.hypot(u-x,v-z);
    if(length<=2*eps) continue;
    const k=(eps+.01)/length, mx=(x+u)/2, mz=(z+v)/2;
    if(shared(mx-(v-z)*k,mz+(u-x)*k)||shared(mx+(v-z)*k,mz-(u-x)*k)) return true;
  }
  for (let i = 0; i < fa.length; i++) {
    const [ax, az] = fa[i];
    const [bx, bz] = fa[(i + 1) % fa.length];
    for (let j = 0; j < fb.length; j++) {
      const [cx, cz] = fb[j];
      const [dx, dz] = fb[(j + 1) % fb.length];
      if (segCrossStrict(ax, az, bx, bz, cx, cz, dx, dz)) return true;
    }
  }
  return false;
}

function toPolyRecord(b, box) {
  if (Array.isArray(b.footprint) && b.footprint.length >= 3) {
    return {
      ...box,
      footprint: b.footprint,
      holes: Array.isArray(b.holes) ? b.holes : [],
    };
  }
  const hw = Math.max(1, Number(b.w ?? b.width ?? 14) * 0.5);
  const hd = Math.max(1, Number(b.d ?? b.depth ?? b.l ?? 14) * 0.5);
  const rot = Number(b.rot ?? b.yaw ?? b.angle ?? 0);
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  return {
    ...box,
    footprint: [
      [-hw, -hd],
      [hw, -hd],
      [hw, hd],
      [-hw, hd],
    ].map(([lx, lz]) => [box.x + lx * c - lz * s, box.z + lx * s + lz * c]),
    holes: [],
  };
}

function gridCellKey(gx, gz) {
  return `${gx},${gz}`;
}

function createSpatialGrid(cellSize = 64) {
  /** @type {Map<string, Array<any>>} */
  const cells = new Map();

  function insert(rec) {
    const x0 = Math.floor(rec.minX / cellSize);
    const x1 = Math.floor(rec.maxX / cellSize);
    const z0 = Math.floor(rec.minZ / cellSize);
    const z1 = Math.floor(rec.maxZ / cellSize);
    for (let gx = x0; gx <= x1; gx++) {
      for (let gz = z0; gz <= z1; gz++) {
        const k = gridCellKey(gx, gz);
        let arr = cells.get(k);
        if (!arr) {
          arr = [];
          cells.set(k, arr);
        }
        arr.push(rec);
      }
    }
  }

  function overlapsAny(rec, eps = POLYGON_OVERLAP_EPS) {
    const x0 = Math.floor((rec.minX - 2) / cellSize);
    const x1 = Math.floor((rec.maxX + 2) / cellSize);
    const z0 = Math.floor((rec.minZ - 2) / cellSize);
    const z1 = Math.floor((rec.maxZ + 2) / cellSize);
    const seen = new Set();
    for (let gx = x0; gx <= x1; gx++) {
      for (let gz = z0; gz <= z1; gz++) {
        const arr = cells.get(gridCellKey(gx, gz));
        if (!arr) continue;
        for (let i = 0; i < arr.length; i++) {
          const other = arr[i];
          if (seen.has(other)) continue;
          seen.add(other);
          if (!boxesOverlap(rec, other, 0)) continue;
          if (polysInteriorOverlap(rec, other, eps)) return true;
        }
      }
    }
    return false;
  }

  function containsPoint(px, pz, margin = 0) {
    const x0 = Math.floor((px - margin) / cellSize);
    const x1 = Math.floor((px + margin) / cellSize);
    const z0 = Math.floor((pz - margin) / cellSize);
    const z1 = Math.floor((pz + margin) / cellSize);
    for (let gx = x0; gx <= x1; gx++) {
      for (let gz = z0; gz <= z1; gz++) {
        const arr = cells.get(gridCellKey(gx, gz));
        if (!arr) continue;
        for (let i = 0; i < arr.length; i++) {
          const rec = arr[i];
          if (!pointInBox(px, pz, rec, margin)) continue;
          if (Array.isArray(rec.footprint) && rec.footprint.length >= 3) {
            if (wallDistance(rec, px, pz).distance <= margin) return true;
          } else {
            return true;
          }
        }
      }
    }
    return false;
  }

  return { insert, overlapsAny, containsPoint };
}

/**
 * Collect world-space AABBs for every building across all chunks in a merged chunk dataset.
 * @param {any} merged
 */
export function collectBuildingBoxes(merged) {
  /** @type {Array<{ minX: number, maxX: number, minZ: number, maxZ: number, x: number, z: number, name: string, src: string }>} */
  const out = [];
  const rawChunks = merged?.chunks;
  if (!rawChunks) return out;
  const list = Array.isArray(rawChunks) ? rawChunks : Object.values(rawChunks);
  for (let i = 0; i < list.length; i++) {
    const bldgs = list[i]?.buildings;
    if (!Array.isArray(bldgs)) continue;
    for (let j = 0; j < bldgs.length; j++) {
      const box = buildingBox(bldgs[j]);
      if (box) out.push(box);
    }
  }
  return out;
}

/**
 * Merge UC Davis campus building footprints into the game's chunk map.
 * - Without `base` (campus viewer): groups all records untouched (`campusOnly: true`).
 * - With `base` (live 3D game): enforces `RESERVED_ZONES`, deduplicates all building-vs-building
 *   overlaps with a 0.6m margin, and strips trees/lamps that sit inside buildings or reserved zones.
 *
 * @param {any[]} records
 * @param {any} [base] parsed chunk JSON to merge into
 */
export function campusChunks(records, base = null) {
  const size = WORLD_ORIGIN.chunkSizeMeters;

  // Campus-only catalog viewer mode: preserve every campus.json record intact
  if (!base) {
    /** @type {Record<string, any>} */
    const chunks = {};
    for (let i = 0; i < records.length; i++) {
      const b = records[i];
      const { x, z } = bounds(b);
      const cx = Math.floor(x / size);
      const cz = Math.floor(z / size);
      const key = `${cx},${cz}`;
      const chunk = chunks[key] ?? (chunks[key] = { cx, cz, buildings: [] });
      chunk.buildings.push(b);
    }
    return { chunks, chunkSize: size, campusOnly: true };
  }

  if (base && typeof records === 'object' && records !== null && typeof base === 'object') {
    const existingByBase = mergedChunksCache.get(records);
    const cachedMerged = existingByBase?.get(base);
    if (cachedMerged) return cachedMerged;
  }

  const grid = createSpatialGrid(64);
  /** @type {Record<string, any>} */
  const chunks = {};
  /** @type {Array<[string, any]>} */
  const sourceEntries = Array.isArray(base.chunks)
    ? base.chunks.map((ch) => [`${ch.cx},${ch.cz}`, ch])
    : Object.entries(base.chunks ?? {});

  const KEEP_CAMPUS_EDGE_NAMED = new Set(['Quad Parking Structure', 'Gateway Parking Structure']);

  // Give modeled sites precedence over anonymous map blocks, including
  // across chunk boundaries. Keep the edge parking exceptions below.
  const priority=new Set([618,777,1063,1128,1379,1268,2878,...standaloneCampusModels,
    179,182,208,209,231,232,474,578,579,580,627,653,715,784,1071,1072,
    1079,1080,1081,1082,1125,1179,1200,1321]);
  const designed=createSpatialGrid(64);
  for(const b of records){
    // University survey outlines replace the overlapping OSM cottage blocks.
    if(b.id>=1534 && b.id<=1579) priority.add(b.id);
    if(!priority.has(b.id) && !b.photo) continue;
    const box=buildingBox(b);
    if(box && !RESERVED_ZONES.some(z=>boxesOverlap(box,z,0))) designed.insert(toPolyRecord(b,box));
  }

  // 1. Retain non-overlapping Downtown (x > 400) & named campus-edge parking structures filtered against RESERVED_ZONES
  for (let i = 0; i < sourceEntries.length; i++) {
    const [key, srcChunk] = sourceEntries[i];
    const keptBuildings = [];
    const srcBuildings = Array.isArray(srcChunk.buildings) ? srcChunk.buildings : [];

    for (let j = 0; j < srcBuildings.length; j++) {
      const b = srcBuildings[j];
      const box = buildingBox(b);
      if (!box) continue;
      if (box.x <= 400 && !b.parkingStructure && !KEEP_CAMPUS_EDGE_NAMED.has(b.name)) continue;
      if (!b.name && Math.hypot(box.x - 470.65, box.z + 319.4) < 6) continue;
      if (box.maxX - box.minX < 0.25 || box.maxZ - box.minZ < 0.25) continue;
      if (RESERVED_ZONES.some((z) => boxesOverlap(box, z, 0))) continue;
      const polyRec = toPolyRecord(b, box);
      if (!b.parkingStructure && !KEEP_CAMPUS_EDGE_NAMED.has(b.name) && designed.overlapsAny(polyRec)) continue;
      if (grid.overlapsAny(polyRec, POLYGON_OVERLAP_EPS)) continue;
      grid.insert(polyRec);
      // Name the three anonymous OSM footprints from the First Street survey.
      const near=(x,z)=>!b.name && Math.hypot(box.x-x,box.z-z)<1;
      if(near(815,-62)) keptBuildings.push({...b,name:'Regal Davis Holiday',height:13.7});
      else if(near(714,46)||near(783,83)) keptBuildings.push({...b,name:'Davis Commons',height:7,levels:1,style:'stucco'});
      else keptBuildings.push(b);
    }

    chunks[key] = {
      ...srcChunk,
      buildings: keptBuildings,
    };
  }


  // 2. Insert campus.json buildings (Death Star wings first, then named & measured structures) with zero polygon overlaps
  const orderedRecords = records.toSorted(
    (a, b) =>
      (b.name === 'Social Sciences & Humanities' ? 1 : 0) - (a.name === 'Social Sciences & Humanities' ? 1 : 0) ||
      Number(priority.has(b.id))-Number(priority.has(a.id)) ||
      Number(Boolean(b.photo))-Number(Boolean(a.photo)) ||
      (b.name ? 1 : 0) - (a.name ? 1 : 0) ||
      (b.measured ? 1 : 0) - (a.measured ? 1 : 0),
  );

  for (let i = 0; i < orderedRecords.length; i++) {
    const b = orderedRecords[i];
    // Keep the former Heitman block in the GIS catalog only. Its extrusion
    // closes the view across the south Silo approach to the ESDC in play.
    if(b.id===236) continue;
    const box = buildingBox(b);
    if (!box) continue;
    if (box.maxX - box.minX < 0.25 || box.maxZ - box.minZ < 0.25) continue;
    if (RESERVED_ZONES.some((z) => boxesOverlap(box, z, 0))) continue;
    const polyRec = toPolyRecord(b, box);
    const isDeathStarWing = b.name === 'Social Sciences & Humanities';
    if (!isDeathStarWing && grid.overlapsAny(polyRec, POLYGON_OVERLAP_EPS)) continue;

    grid.insert(polyRec);
    const cx = Math.floor(box.x / size);
    const cz = Math.floor(box.z / size);
    const key = `${cx},${cz}`;
    const chunk = chunks[key] ?? (chunks[key] = { cx, cz, buildings: [], trees: [], lamps: [] });
    chunk.buildings.push(b);
  }

  // Pre-collect asphalt road segments so trees never spawn inside roadway lanes
  const roadSegs = [];
  const rawRoads = Array.isArray(base?.roads) ? base.roads : [];
  for (let i = 0; i < rawRoads.length; i++) {
    const r = rawRoads[i];
    const kind = String(r?.kind || r?.type || '').toLowerCase();
    if (kind !== 'road' && kind !== 'primary' && kind !== 'secondary') continue;
    const pts = r?.points || r?.pts;
    if (!Array.isArray(pts) || pts.length < 2) continue;
    const halfW = Math.max(4.0, Number(r?.width || 8.5) * 0.5 + 0.6);
    for (let k = 0; k < pts.length - 1; k++) {
      const x0 = Number(pts[k][0]);
      const z0 = Number(pts[k][1]);
      const x1 = Number(pts[k + 1][0]);
      const z1 = Number(pts[k + 1][1]);
      if (Number.isFinite(x0) && Number.isFinite(z0) && Number.isFinite(x1) && Number.isFinite(z1)) {
        roadSegs.push({ x0, z0, x1, z1, halfW });
      }
    }
  }

  function isOnRoadAsphalt(px, pz) {
    for (let i = 0; i < roadSegs.length; i++) {
      const s = roadSegs[i];
      const dx = s.x1 - s.x0;
      const dz = s.z1 - s.z0;
      const l2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((px - s.x0) * dx + (pz - s.z0) * dz) / l2));
      if (Math.hypot(px - (s.x0 + dx * t), pz - (s.z0 + dz * t)) < s.halfW) return true;
    }
    return false;
  }

  // 3. Remove any tree or streetlamp sitting inside an accepted building, reserved landmark zone, or road asphalt
  const filterPointList = (list, margin, avoidRoads = false) => list.filter((item) => {
    const px = Array.isArray(item) ? Number(item[0]) : Number(item?.x);
    const pz = Array.isArray(item) ? Number(item[1]) : Number(item?.z);
    if (!Number.isFinite(px) || !Number.isFinite(pz)) return false;
    if (grid.containsPoint(px, pz, margin)) return false;
    for (let i = 0; i < RESERVED_ZONES.length; i++) {
      if (pointInBox(px, pz, RESERVED_ZONES[i], 0)) return false;
    }
    if (avoidRoads && isOnRoadAsphalt(px, pz)) return false;
    return true;
  });

  // Place street trees on the two residential grids before the same wall
  // and road clearance pass used for imported tree points.
  const planted=new Set();
  const plant=(x,z,height)=>{
    const cx=Math.floor(x/size),cz=Math.floor(z/size),key=cx+','+cz;
    if(grid.containsPoint(x,z,2.25)) return;
    const chunk=chunks[key]??(chunks[key]={cx,cz,buildings:[],trees:[],lamps:[]});
    if(!planted.has(key)){
      chunk.trees=[...(chunk.trees??[])];
      planted.add(key);
    }
    chunk.trees.push({x,z,height,radius:.35*height});
  };
  if(records.some(b=>b.id===1534)){
    for(let j=0;j<17;j++){
      const x=494+j*10.5;
      plant(x,69-(x-494)*.22,7+j%4);
      for(const z of [92,115,138,161,184]) plant(x+Math.sin(j*z)*3,z-(x-494)*.22,5+j%5);
    }
    for(let i=0;i<9;i++) plant(538+i*14,174-i*3,9+i%4);
    for(const [x,z] of [[795,-23],[807,-25],[825,-29],[850,-44],[846,-61],[840,-87],
      [704,16],[721,13],[782,30],[793,41],[730,11],[756,14],[768,28]]) plant(x,z,7);
  }
  if(records.some(b=>b.id===899)){
    // Some freeway verge chunks contain no buildings. Give them tree
    // records explicitly so they stream in with the adjacent neighborhoods.
    for(let j=0;j<28;j++){
      const z=-187+j*14.7;
      plant(-1590-z*.024+Math.sin(j)*4,z,6+j%5);
      if(j%3) plant(-1689-z*.024+Math.sin(j*4)*3,z,7+j%5);
      if(j<10) plant(-1511+j*11,-196+Math.cos(j)*2,6+j%5);
    }
    for(let j=0;j<14;j++){
      plant(-1551+Math.sin(j)*4,-438+14*j,6+j%4);
      plant(-1714+Math.cos(j)*6,-443+14*j,7+j%5);
    }
    for(let i=0;i<15;i++){
      plant(-1390+i*8,-200+Math.sin(i)*2,8+i%5);
      plant(-1400+i*8,-126+Math.cos(i)*3,7+i%6);
      plant(-1390+i*8,-161+Math.sin(i*1.5)*4,6+i%4);
    }
  }
  for (const chunk of Object.values(chunks)) {
    if (Array.isArray(chunk.trees)) {
      chunk.trees = filterPointList(chunk.trees, TREE_BUILDING_MARGIN, true);
    }
    if (Array.isArray(chunk.lamps)) {
      chunk.lamps = filterPointList(chunk.lamps, LAMP_BUILDING_MARGIN, false);
    }
    if (Array.isArray(chunk.streetlamps)) {
      chunk.streetlamps = filterPointList(chunk.streetlamps, LAMP_BUILDING_MARGIN, false);
    }
  }

  const merged = { ...base, chunks, chunkSize: size, campusOnly: false };
  if (typeof records === 'object' && records !== null && typeof base === 'object') {
    let byBase = mergedChunksCache.get(records);
    if (!byBase) {
      byBase = new WeakMap();
      mergedChunksCache.set(records, byBase);
    }
    byBase.set(base, merged);
  }
  return merged;
}
