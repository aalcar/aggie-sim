#!/usr/bin/env node
/**
 * Aggie Simulator — UC Davis & Downtown Davis OSM / Procedural Chunk Builder
 * Zero-dependency ES module.
 *
 * Usage:
 *   node tools/fetch_davis_osm.mjs            # Fetch from Overpass API (12s timeout), fallback to procedural
 *   node tools/fetch_davis_osm.mjs --offline  # Deterministic UC Davis + Downtown Davis procedural generator
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  WORLD_ORIGIN,
  CAMPUS_LANDMARKS,
  PARODY_TARGETS,
  AD_PLACEMENTS,
  latLonToWorld,
} from '../contracts/WORLD_CONTRACT.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const OUTPUT_PATH = resolve(__dirname, '../data/davis_chunks.json');

const CHUNK_SIZE = WORLD_ORIGIN.chunkSizeMeters; // 250m
const OVERPASS_URL = 'https://overpass-api.de/api/interpreter';
const OVERPASS_TIMEOUT_MS = 12_000;

// Corridor bounds covering Tercero Cows (-774, 611) through MU/Quad/Shields/Death Star/Silo/Arboretum
// to Amtrak Depot (1026, -178) and Woodchuck's Pizza (913, -278), padded to x: -950..1200, z: -450..800.
const WORLD_BOUNDS = Object.freeze({
  minX: -950,
  maxX: 1200,
  minZ: -450,
  maxZ: 800,
});

function worldToLatLon(x, z) {
  const lat = WORLD_ORIGIN.lat - z / WORLD_ORIGIN.metersPerLatDegree;
  const lon = WORLD_ORIGIN.lon + x / WORLD_ORIGIN.metersPerLonDegree;
  return { lat, lon };
}

function getCorridorGeoBBox() {
  const sw = worldToLatLon(WORLD_BOUNDS.minX, WORLD_BOUNDS.maxZ);
  const ne = worldToLatLon(WORLD_BOUNDS.maxX, WORLD_BOUNDS.minZ);
  return {
    south: Number(sw.lat.toFixed(6)),
    west: Number(sw.lon.toFixed(6)),
    north: Number(ne.lat.toFixed(6)),
    east: Number(ne.lon.toFixed(6)),
  };
}

// Deterministic PRNG (Mulberry32)
function createRng(seed = 20250530) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const r1 = (n) => Math.round(n * 10) / 10;
const r2 = (n) => Math.round(n * 100) / 100;
const inWorld = (x, z, pad = 0) =>
  x >= WORLD_BOUNDS.minX + pad &&
  x <= WORLD_BOUNDS.maxX - pad &&
  z >= WORLD_BOUNDS.minZ + pad &&
  z <= WORLD_BOUNDS.maxZ - pad;

// ---------- Exclusion Zones (Landmarks, Parody Targets, Crime Spots, Billboards) ----------

function buildExclusionZones() {
  const landmarks = [];
  const customClearance = {
    MU_SPAWN: 38,
    SHIELDS_LIBRARY: 38,
    DEATH_STAR: 46,
    SILO_CASINO: 38,
    TERCERO_COWS: 50,
    ARBORETUM_FENCE: 34,
    AMTRAK_DEPOT: 36,
  };

  for (const l of Object.values(CAMPUS_LANDMARKS)) {
    const pos = latLonToWorld(l.lat, l.lon);
    landmarks.push({
      id: l.id,
      x: pos.x,
      z: pos.z,
      buildingRadius: Math.max(32, customClearance[l.id] ?? 34),
      treeRadius: 18,
    });
  }

  for (const t of Object.values(PARODY_TARGETS)) {
    const pos = latLonToWorld(t.lat, t.lon);
    landmarks.push({
      id: t.id,
      x: pos.x,
      z: pos.z,
      buildingRadius: 34,
      treeRadius: 16,
    });
  }

  // Exact crime SPOTS + cameras matching src/crime/spots.js, derived purely from WORLD_CONTRACT.js
  const spots = [];
  for (const t of Object.values(PARODY_TARGETS)) {
    const pos = latLonToWorld(t.lat, t.lon);
    spots.push({ id: `${t.id}:REGISTER`, x: pos.x, z: pos.z });
    spots.push({ id: `${t.id}:BATHROOM`, x: pos.x + 7, z: pos.z });
    spots.push({ id: `${t.id}:CAM`, x: pos.x - 8, z: pos.z });
  }
  const shields = latLonToWorld(CAMPUS_LANDMARKS.SHIELDS_LIBRARY.lat, CAMPUS_LANDMARKS.SHIELDS_LIBRARY.lon);
  for (const dx of [-12, 0, 12]) {
    spots.push({ id: `SHIELDS_RACK_${dx}`, x: shields.x + dx, z: shields.z - 12 });
  }
  const fence = latLonToWorld(CAMPUS_LANDMARKS.ARBORETUM_FENCE.lat, CAMPUS_LANDMARKS.ARBORETUM_FENCE.lon);
  spots.push({ id: 'ARBORETUM_FENCE', x: fence.x, z: fence.z });
  const depot = latLonToWorld(CAMPUS_LANDMARKS.AMTRAK_DEPOT.lat, CAMPUS_LANDMARKS.AMTRAK_DEPOT.lon);
  spots.push({ id: 'DEPOT_CHOP', x: depot.x, z: depot.z + 10 });

  for (const bb of AD_PLACEMENTS.IN_WORLD_BILLBOARDS) {
    spots.push({ id: bb.id, x: bb.worldPos.x, z: bb.worldPos.z });
  }

  return { landmarks, spots };
}

const EXCLUSIONS = buildExclusionZones();

// ---------- Geometry Helpers ----------

function distPointToSegment(px, pz, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 1e-6) return Math.hypot(px - ax, pz - az);
  let t = ((px - ax) * dx + (pz - az) * dz) / lenSq;
  if (t < 0) t = 0;
  else if (t > 1) t = 1;
  const projX = ax + t * dx;
  const projZ = az + t * dz;
  return Math.hypot(px - projX, pz - projZ);
}

function minDistToRoads(px, pz, roads) {
  let minD = Infinity;
  let nearestRoad = null;
  for (const road of roads) {
    const pts = road.points;
    for (let i = 0; i < pts.length - 1; i++) {
      const d = distPointToSegment(px, pz, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
      if (d < minD) {
        minD = d;
        nearestRoad = road;
      }
    }
  }
  return { dist: minD, road: nearestRoad };
}

function isBuildingClear(b, roads, roundabouts, existingBuildings) {
  if (!inWorld(b.x, b.z, 12)) return false;

  const halfRadius = Math.hypot(b.w, b.d) * 0.5;

  // Keep the iconic UC Davis Central Quad lawn wide open (MU to Shields Library)
  if (b.x > -92 && b.x < 92 && b.z > -32 && b.z < 228) return false;

  // Keep Arboretum waterway greenbelt open
  if (b.x > -620 && b.x < 560 && b.z > 418 && b.z < 528) return false;

  // >= 32m clearance from every CAMPUS_LANDMARKS and PARODY_TARGETS center
  for (const lm of EXCLUSIONS.landmarks) {
    const d = Math.hypot(b.x - lm.x, b.z - lm.z);
    if (d < Math.max(32, lm.buildingRadius) + halfRadius * 0.35) return false;
  }

  // >= 22m clearance from every crime SPOT, camera, and billboard
  for (const sp of EXCLUSIONS.spots) {
    const d = Math.hypot(b.x - sp.x, b.z - sp.z);
    if (d < 22 + halfRadius * 0.25) return false;
  }

  // >= 22m clearance from roads (and full footprint clear of wide avenues)
  for (const road of roads) {
    const pts = road.points;
    const minReq = Math.max(22, road.width * 0.5 + halfRadius + 3);
    for (let i = 0; i < pts.length - 1; i++) {
      const d = distPointToSegment(b.x, b.z, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
      if (d < minReq) return false;
    }
  }

  // Clear of bike roundabouts
  for (const rb of roundabouts) {
    const d = Math.hypot(b.x - rb.x, b.z - rb.z);
    if (d < rb.radius + halfRadius + 10) return false;
  }

  // No overlapping buildings
  for (const other of existingBuildings) {
    const otherR = Math.hypot(other.w, other.d) * 0.5;
    const d = Math.hypot(b.x - other.x, b.z - other.z);
    if (d < halfRadius + otherR + 3.5) return false;
  }

  return true;
}

function isTreeClear(t, roads, roundabouts, buildings, existingTrees) {
  if (!inWorld(t.x, t.z, 8)) return false;

  for (const lm of EXCLUSIONS.landmarks) {
    if (Math.hypot(t.x - lm.x, t.z - lm.z) < lm.treeRadius + t.r) return false;
  }
  for (const sp of EXCLUSIONS.spots) {
    if (Math.hypot(t.x - sp.x, t.z - sp.z) < 12 + t.r) return false;
  }
  for (const road of roads) {
    const pts = road.points;
    const minReq = road.width * 0.5 + t.r + 2.5;
    for (let i = 0; i < pts.length - 1; i++) {
      if (distPointToSegment(t.x, t.z, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]) < minReq) {
        return false;
      }
    }
  }
  for (const rb of roundabouts) {
    if (Math.hypot(t.x - rb.x, t.z - rb.z) < rb.radius + t.r + 2) return false;
  }
  for (const b of buildings) {
    const br = Math.hypot(b.w, b.d) * 0.5;
    if (Math.hypot(t.x - b.x, t.z - b.z) < br + t.r + 2.5) return false;
  }
  for (const other of existingTrees) {
    if (Math.hypot(t.x - other.x, t.z - other.z) < (t.r + other.r) * 1.15) return false;
  }
  return true;
}

function isLampClear(lamp, roads, roundabouts, buildings, existingLamps) {
  if (!inWorld(lamp.x, lamp.z, 6)) return false;

  for (const lm of EXCLUSIONS.landmarks) {
    if (Math.hypot(lamp.x - lm.x, lamp.z - lm.z) < 15) return false;
  }
  for (const sp of EXCLUSIONS.spots) {
    if (Math.hypot(lamp.x - sp.x, lamp.z - sp.z) < 8) return false;
  }
  for (const road of roads) {
    const pts = road.points;
    const minReq = road.width * 0.5 + 1.0;
    for (let i = 0; i < pts.length - 1; i++) {
      if (distPointToSegment(lamp.x, lamp.z, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]) < minReq) {
        return false;
      }
    }
  }
  for (const rb of roundabouts) {
    if (Math.hypot(lamp.x - rb.x, lamp.z - rb.z) < rb.radius + 1.5) return false;
  }
  for (const b of buildings) {
    const br = Math.hypot(b.w, b.d) * 0.5;
    if (Math.hypot(lamp.x - b.x, lamp.z - b.z) < br + 2.0) return false;
  }
  for (const other of existingLamps) {
    if (Math.hypot(lamp.x - other.x, lamp.z - other.z) < 28) return false;
  }
  return true;
}

// ---------- Chunk Bucketing ----------

function buildChunkPayload({ source, roads, roundabouts, buildings, trees, lamps }) {
  const minCx = Math.floor(WORLD_BOUNDS.minX / CHUNK_SIZE);
  const maxCx = Math.floor(WORLD_BOUNDS.maxX / CHUNK_SIZE);
  const minCz = Math.floor(WORLD_BOUNDS.minZ / CHUNK_SIZE);
  const maxCz = Math.floor(WORLD_BOUNDS.maxZ / CHUNK_SIZE);

  const chunks = {};
  const ensureChunk = (x, z) => {
    const cx = Math.floor(x / CHUNK_SIZE);
    const cz = Math.floor(z / CHUNK_SIZE);
    const key = `${cx},${cz}`;
    if (!chunks[key]) {
      chunks[key] = { cx, cz, buildings: [], trees: [], lamps: [] };
    }
    return chunks[key];
  };

  // Pre-seed every chunk in the corridor grid so loaders never hit missing keys
  for (let cx = minCx; cx <= maxCx; cx++) {
    for (let cz = minCz; cz <= maxCz; cz++) {
      const key = `${cx},${cz}`;
      chunks[key] = { cx, cz, buildings: [], trees: [], lamps: [] };
    }
  }

  for (const b of buildings) {
    ensureChunk(b.x, b.z).buildings.push({
      x: r1(b.x),
      z: r1(b.z),
      w: r1(b.w),
      d: r1(b.d),
      h: r1(b.h),
      rot: r2(b.rot),
      style: b.style,
    });
  }

  for (const t of trees) {
    ensureChunk(t.x, t.z).trees.push({
      x: r1(t.x),
      z: r1(t.z),
      r: r1(t.r),
      h: r1(t.h),
      kind: t.kind,
    });
  }

  for (const l of lamps) {
    ensureChunk(l.x, l.z).lamps.push({
      x: r1(l.x),
      z: r1(l.z),
    });
  }

  const cleanRoads = roads.map((road) => ({
    name: road.name,
    kind: road.kind,
    width: r1(road.width),
    points: road.points.map(([px, pz]) => [r1(px), r1(pz)]),
  }));

  const cleanRoundabouts = roundabouts.map((rb) => ({
    name: rb.name,
    x: r1(rb.x),
    z: r1(rb.z),
    radius: r1(rb.radius),
    innerRadius: r1(rb.innerRadius),
  }));

  return {
    version: 1,
    chunkSize: CHUNK_SIZE,
    source,
    bounds: { minCx, maxCx, minCz, maxCz },
    roads: cleanRoads,
    roundabouts: cleanRoundabouts,
    chunks,
  };
}

// ---------- Deterministic UC Davis + Downtown Davis Procedural Generator ----------

function generateProceduralDavis() {
  const rng = createRng(5301905); // 530 area code + UC Davis 1905 founding!
  const randRange = (a, b) => a + rng() * (b - a);
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];

  // 1. Road Network (real Davis avenues, streets, green bike lanes, Amtrak tracks)
  const roads = [
    // Major Avenues
    {
      name: 'Russell Blvd / 5th St',
      kind: 'avenue',
      width: 12,
      points: [
        [-940, -335], [-650, -330], [-320, -325], [0, -320], [260, -325],
        [365, -405], [545, -412], [725, -415], [900, -418], [1160, -420],
      ],
    },
    {
      name: 'Hutchison Dr',
      kind: 'avenue',
      width: 11,
      points: [
        [-940, 290], [-780, 295], [-650, 300], [-450, 305], [-250, 310],
        [-145, 315], [0, 318], [90, 315], [240, 305], [365, 285],
      ],
    },
    {
      name: 'La Rue Rd',
      kind: 'avenue',
      width: 11,
      points: [
        [-665, -430], [-660, -330], [-658, -120], [-654, 100],
        [-650, 300], [-646, 505], [-642, 780],
      ],
    },
    {
      name: 'Howard Way',
      kind: 'avenue',
      width: 10,
      points: [[0, -430], [0, -320], [0, -190], [0, -85]],
    },
    {
      name: 'California Ave',
      kind: 'avenue',
      width: 10,
      points: [
        [-145, -322], [-145, -140], [-145, 40], [-145, 200],
        [-145, 315], [-145, 455], [-145, 650],
      ],
    },
    {
      name: 'A St',
      kind: 'avenue',
      width: 11,
      points: [
        [365, -430], [365, -405], [365, -295], [365, -172],
        [365, -65], [365, 90], [365, 220], [365, 285], [365, 440],
      ],
    },
    {
      name: '1st St',
      kind: 'avenue',
      width: 10,
      points: [[365, -65], [545, -68], [725, -72], [875, -78], [985, -82]],
    },
    {
      name: '2nd St',
      kind: 'avenue',
      width: 10,
      points: [[365, -172], [545, -172], [725, -172], [815, -174], [876, -176], [998, -178]],
    },
    {
      name: '3rd St',
      kind: 'avenue',
      width: 10,
      points: [[365, -295], [545, -298], [725, -302], [815, -305], [892, -308], [1075, -310]],
    },
    {
      name: 'Arboretum Dr',
      kind: 'avenue',
      width: 9.5,
      points: [
        [-880, 520], [-646, 505], [-430, 485], [-240, 472], [-80, 482],
        [85, 495], [240, 485], [365, 440], [530, 395], [700, 330],
      ],
    },

    // Downtown Grid & Campus Streets
    {
      name: '4th St',
      kind: 'street',
      width: 8.5,
      points: [[365, -355], [545, -358], [725, -360], [895, -362], [1120, -365]],
    },
    {
      name: 'B St',
      kind: 'street',
      width: 8.5,
      points: [[455, -430], [455, -296], [455, -172], [455, -66], [455, 110], [455, 260]],
    },
    {
      name: 'C St',
      kind: 'street',
      width: 8.5,
      points: [[545, -430], [545, -298], [545, -172], [545, -68], [545, 120]],
    },
    {
      name: 'D St',
      kind: 'street',
      width: 8.5,
      points: [[635, -430], [635, -300], [635, -172], [635, -70], [635, 120]],
    },
    {
      name: 'E St',
      kind: 'street',
      width: 8.5,
      points: [[725, -430], [725, -302], [725, -172], [725, -72], [725, 110]],
    },
    {
      name: 'F St',
      kind: 'street',
      width: 8.5,
      points: [[815, -430], [815, -305], [815, -174], [815, -75]],
    },
    {
      name: 'G St',
      kind: 'street',
      width: 9,
      points: [
        [875, -78], [876, -176], [878, -244], [885, -256], [892, -280],
        [894, -308], [896, -362], [898, -430],
      ],
    },
    {
      name: 'North Quad Ave',
      kind: 'street',
      width: 8.5,
      points: [[-410, -85], [-145, -85], [0, -85], [160, -85], [365, -85]],
    },
    {
      name: 'Peter J Shields Ave',
      kind: 'street',
      width: 9,
      points: [[-250, 310], [-145, 280], [0, 282], [140, 275], [270, 250], [365, 220]],
    },
    {
      name: 'Mrak Hall Dr',
      kind: 'street',
      width: 8.5,
      points: [[-145, 392], [0, 392], [150, 390], [290, 372], [365, 340]],
    },
    {
      name: 'Dairy Rd',
      kind: 'street',
      width: 8.5,
      points: [[-650, 300], [-745, 380], [-835, 480], [-850, 600], [-805, 685], [-642, 690]],
    },
    {
      name: 'Old Davis Rd',
      kind: 'street',
      width: 9.5,
      points: [[85, 495], [115, 620], [150, 780]],
    },
    {
      name: 'Bioletti Way',
      kind: 'street',
      width: 8,
      points: [[-420, -325], [-420, -85], [-420, 120], [-420, 305]],
    },
    {
      name: 'Tercero Loop',
      kind: 'street',
      width: 8,
      points: [[-646, 505], [-520, 520], [-415, 585], [-415, 695], [-642, 690]],
    },

    // Green UC Davis Bike Lanes & Paths
    {
      name: 'Quad West Bike Path',
      kind: 'bike',
      width: 4.5,
      points: [[-90, -85], [-90, 20], [-90, 120], [-90, 225], [-145, 315]],
    },
    {
      name: 'Quad East Bike Path',
      kind: 'bike',
      width: 4.5,
      points: [[90, -85], [90, 20], [90, 120], [90, 225], [90, 315]],
    },
    {
      name: 'Quad Cross Bikeway',
      kind: 'bike',
      width: 4.5,
      points: [[-145, 105], [-90, 105], [0, 105], [90, 105], [150, 120]],
    },
    {
      name: 'Silo-MU Bike Express',
      kind: 'bike',
      width: 5,
      points: [[-250, 310], [-220, 195], [-200, 90], [-145, 0], [-48, -15]],
    },
    {
      name: 'Tercero-Silo Bikeway',
      kind: 'bike',
      width: 5,
      points: [[-725, 550], [-610, 445], [-465, 385], [-330, 345], [-250, 310]],
    },
    {
      name: 'Death Star-Downtown Bikeway',
      kind: 'bike',
      width: 5,
      points: [[205, 55], [260, -15], [315, -85], [365, -172]],
    },
    {
      name: 'Arboretum Creek Bike Trail',
      kind: 'bike',
      width: 4.5,
      points: [
        [-700, 455], [-520, 438], [-340, 428], [-145, 436],
        [20, 448], [140, 448], [290, 428], [460, 385], [645, 315],
      ],
    },
    {
      name: 'Russell Blvd Bike Path',
      kind: 'bike',
      width: 5,
      points: [[-920, -305], [-550, -302], [-145, -300], [160, -302], [365, -305]],
    },

    // Amtrak / Union Pacific Capitol Corridor Tracks
    {
      name: 'Amtrak Capitol Corridor Tracks',
      kind: 'rail',
      width: 6,
      points: [[720, 440], [835, 225], [945, 25], [1054, -175], [1125, -315], [1185, -435]],
    },
  ];

  // 2. Iconic UC Davis Bike Circles
  const roundabouts = [
    { name: 'Silo Bike Circle', x: -250, z: 310, radius: 18, innerRadius: 7 },
    { name: 'Hutchison & La Rue Circle', x: -650, z: 300, radius: 19, innerRadius: 8 },
    { name: 'California & Hutchison Circle', x: -145, z: 315, radius: 16, innerRadius: 6 },
    { name: 'MU & North Quad Circle', x: 0, z: -85, radius: 15, innerRadius: 5.5 },
    { name: 'Shields & East Quad Circle', x: 90, z: 315, radius: 15, innerRadius: 5.5 },
  ];

  // 3. Buildings by District
  const buildings = [];
  const tryAddBuilding = (b) => {
    if (isBuildingClear(b, roads, roundabouts, buildings)) {
      buildings.push(b);
      return true;
    }
    return false;
  };

  // Helper to populate a rectangular zone with neatly spaced campus/urban buildings
  function fillDistrict({
    xMin, xMax, zMin, zMax, stepX, stepZ, jitter = 6,
    wRange, dRange, hRange, styles, rotValues = [0], density = 0.85,
  }) {
    for (let x = xMin; x <= xMax; x += stepX) {
      for (let z = zMin; z <= zMax; z += stepZ) {
        if (rng() > density) continue;
        const bx = x + randRange(-jitter, jitter);
        const bz = z + randRange(-jitter, jitter);
        const w = randRange(wRange[0], wRange[1]);
        const d = randRange(dRange[0], dRange[1]);
        const h = randRange(hRange[0], hRange[1]);
        const rot = pick(rotValues);
        const style = pick(styles);
        tryAddBuilding({ x: bx, z: bz, w, d, h, rot, style });
      }
    }
  }

  // 3a. Curated Hero-Adjacent Framing Buildings (classic UC Davis layout)
  // Academic Halls framing the West side of the Quad (Wellman, Kerr, Olson, Hart, Haring)
  const curatedBuildings = [
    // West Quad Academic Spine (west of California Ave)
    { x: -215, z: -20, w: 28, d: 18, h: 14, rot: 0, style: 'stucco' },
    { x: -260, z: 45, w: 32, d: 18, h: 15, rot: 0, style: 'stucco' },
    { x: -265, z: 120, w: 30, d: 20, h: 13, rot: 0, style: 'brick' },
    { x: -290, z: 195, w: 34, d: 18, h: 16, rot: 0, style: 'concrete' },
    { x: -345, z: -20, w: 30, d: 18, h: 14, rot: 0, style: 'stucco' },
    { x: -345, z: 55, w: 28, d: 20, h: 15, rot: 0, style: 'concrete' },
    { x: -345, z: 135, w: 32, d: 18, h: 14, rot: 0, style: 'stucco' },
    { x: -345, z: 215, w: 30, d: 18, h: 17, rot: 0, style: 'concrete' },

    // North of MU / Russell Corridor (Freeborn, Walker, Art, Music)
    { x: -72, z: -155, w: 30, d: 18, h: 13, rot: 0, style: 'stucco' },
    { x: -72, z: -225, w: 32, d: 18, h: 14, rot: 0, style: 'brick' },
    { x: 75, z: -155, w: 32, d: 18, h: 14, rot: 0, style: 'stucco' },
    { x: 75, z: -225, w: 30, d: 20, h: 13, rot: 0, style: 'stucco' },
    { x: 175, z: -155, w: 28, d: 18, h: 12, rot: 0, style: 'brick' },
    { x: 175, z: -225, w: 34, d: 18, h: 14, rot: 0, style: 'stucco' },
    { x: 270, z: -155, w: 28, d: 18, h: 13, rot: 0, style: 'stucco' },
    { x: 270, z: -225, w: 30, d: 18, h: 12, rot: 0, style: 'brick' },

    // Brutalist Plaza Framing the Death Star (East Quad)
    { x: 145, z: -10, w: 26, d: 18, h: 16, rot: 0, style: 'concrete' },
    { x: 145, z: 52, w: 24, d: 18, h: 18, rot: 0.08, style: 'concrete' },
    { x: 145, z: 192, w: 26, d: 18, h: 15, rot: 0, style: 'concrete' },
    { x: 292, z: 65, w: 24, d: 20, h: 19, rot: -0.06, style: 'concrete' },
    { x: 292, z: 140, w: 26, d: 20, h: 17, rot: 0.05, style: 'concrete' },
    { x: 292, z: 200, w: 24, d: 16, h: 14, rot: 0, style: 'stucco' },

    // South Campus / Mrak Hall & Sciences
    { x: -55, z: 355, w: 32, d: 16, h: 16, rot: 0, style: 'concrete' },
    { x: 28, z: 355, w: 34, d: 16, h: 15, rot: 0, style: 'stucco' },
    { x: 165, z: 345, w: 30, d: 18, h: 14, rot: 0, style: 'stucco' },
    { x: 245, z: 340, w: 26, d: 16, h: 13, rot: 0, style: 'brick' },
  ];
  for (const cb of curatedBuildings) tryAddBuilding(cb);

  // 3b. North-West Campus & Segundo / Cuarto Dorms
  fillDistrict({
    xMin: -910, xMax: -190, zMin: -270, zMax: 240,
    stepX: 62, stepZ: 58, jitter: 7,
    wRange: [22, 34], dRange: [14, 22], hRange: [10, 17],
    styles: ['stucco', 'stucco', 'dorm', 'concrete', 'brick'],
    rotValues: [0, 0, 0, Math.PI / 2],
    density: 0.72,
  });

  // North of Russell Blvd (residential/frat row / North Davis edge)
  fillDistrict({
    xMin: -910, xMax: 310, zMin: -420, zMax: -368,
    stepX: 54, stepZ: 40, jitter: 5,
    wRange: [16, 24], dRange: [12, 16], hRange: [7, 11],
    styles: ['stucco', 'dorm', 'brick'],
    rotValues: [0],
    density: 0.72,
  });

  // 3c. Tercero Residence Halls (SW Campus — clustered UC Davis dorm blocks around Tercero)
  fillDistrict({
    xMin: -615, xMax: -335, zMin: 342, zMax: 465,
    stepX: 44, stepZ: 40, jitter: 4,
    wRange: [20, 28], dRange: [13, 17], hRange: [12, 16],
    styles: ['dorm', 'dorm', 'dorm', 'stucco'],
    rotValues: [0, 0.1, -0.1],
    density: 0.92,
  });
  fillDistrict({
    xMin: -915, xMax: -685, zMin: 342, zMax: 475,
    stepX: 46, stepZ: 42, jitter: 4,
    wRange: [20, 28], dRange: [13, 17], hRange: [11, 15],
    styles: ['dorm', 'dorm', 'dorm', 'stucco'],
    rotValues: [0, Math.PI / 2],
    density: 0.9,
  });
  // Tercero South Dorms & Agricultural/Dairy Barns (far clear of Cow Pasture at -774, 611)
  fillDistrict({
    xMin: -915, xMax: -340, zMin: 535, zMax: 765,
    stepX: 52, stepZ: 46, jitter: 5,
    wRange: [18, 28], dRange: [13, 18], hRange: [8, 14],
    styles: ['dorm', 'dorm', 'stucco'],
    rotValues: [0, 0, Math.PI / 2],
    density: 0.8,
  });

  // 3d. Dense Red-Brick Downtown Davis Grid (A St to G St, 1st St to 5th St)
  const downtownCols = [
    { xMin: 394, xMax: 426 }, // A–B (90m block)
    { xMin: 484, xMax: 516 }, // B–C
    { xMin: 574, xMax: 606 }, // C–D
    { xMin: 664, xMax: 696 }, // D–E
    { xMin: 754, xMax: 786 }, // E–F
    { xMin: 846, xMax: 846 }, // F–G (narrower historic strip)
  ];
  const downtownRows = [
    { zValues: [-142, -100], wRange: [14, 19], dRange: [11, 15] }, // 1st–2nd St
    { zValues: [-268, -234, -200], wRange: [14, 19], dRange: [11, 15] }, // 2nd–3rd St
    { zValues: [-331], wRange: [14, 18], dRange: [10, 13] }, // 3rd–4th St
    { zValues: [-388], wRange: [14, 18], dRange: [10, 13] }, // 4th–5th St
  ];

  for (const col of downtownCols) {
    const xPositions = col.xMin === col.xMax ? [col.xMin] : [col.xMin, col.xMax];
    for (const row of downtownRows) {
      for (const bx of xPositions) {
        for (const bz of row.zValues) {
          const isBrick = bx >= 620 ? rng() < 0.58 : rng() < 0.45;
          tryAddBuilding({
            x: bx + randRange(-2.5, 2.5),
            z: bz + randRange(-2.5, 2.5),
            w: randRange(row.wRange[0], row.wRange[1]),
            d: randRange(row.dRange[0], row.dRange[1]),
            h: randRange(8, 15),
            rot: 0,
            style: isBrick ? 'brick' : 'downtown',
          });
        }
      }
    }
  }

  // East of G St / Old East Davis & Depot District (x: 925..1170, z: -395..-215 & south of depot)
  fillDistrict({
    xMin: 925, xMax: 1170, zMin: -395, zMax: -210,
    stepX: 38, stepZ: 36, jitter: 4,
    wRange: [14, 20], dRange: [11, 15], hRange: [7, 13],
    styles: ['downtown', 'brick', 'brick', 'downtown'],
    rotValues: [0],
    density: 0.88,
  });
  fillDistrict({
    xMin: 920, xMax: 1170, zMin: -120, zMax: 190,
    stepX: 48, stepZ: 46, jitter: 5,
    wRange: [15, 22], dRange: [12, 16], hRange: [7, 12],
    styles: ['downtown', 'brick', 'stucco'],
    rotValues: [0],
    density: 0.72,
  });

  // South of 1st St / Davis Commons / University Ave Transition (x: 395..875, z: -30..300)
  fillDistrict({
    xMin: 395, xMax: 870, zMin: -30, zMax: 300,
    stepX: 52, stepZ: 48, jitter: 5,
    wRange: [16, 24], dRange: [12, 17], hRange: [8, 14],
    styles: ['downtown', 'brick', 'downtown', 'stucco'],
    rotValues: [0, 0, Math.PI / 2],
    density: 0.78,
  });

  // 3e. South of Arboretum (Mondavi Center, Gateway, Vet Med, South Davis edge)
  fillDistrict({
    xMin: -320, xMax: 680, zMin: 555, zMax: 760,
    stepX: 74, stepZ: 66, jitter: 8,
    wRange: [22, 34], dRange: [15, 22], hRange: [9, 17],
    styles: ['stucco', 'concrete', 'brick'],
    rotValues: [0, 0.1, -0.1],
    density: 0.65,
  });

  // Far East / SE Davis edge (x: 740..1160, z: 220..760) — light skyline
  fillDistrict({
    xMin: 740, xMax: 1160, zMin: 230, zMax: 750,
    stepX: 84, stepZ: 78, jitter: 9,
    wRange: [18, 26], dRange: [13, 19], hRange: [7, 12],
    styles: ['stucco', 'downtown', 'brick'],
    rotValues: [0],
    density: 0.48,
  });

  // 4. Trees (Quad oaks, Arboretum lush waterway canopy, campus & downtown shade trees)
  const trees = [];
  const tryAddTree = (t) => {
    if (isTreeClear(t, roads, roundabouts, buildings, trees)) {
      trees.push(t);
      return true;
    }
    return false;
  };

  // 4a. Iconic Quad Tree Alleys framing the open central lawn
  for (let z = -20; z <= 215; z += 18) {
    tryAddTree({ x: -76 + randRange(-2, 2), z: z + randRange(-3, 3), r: randRange(3.2, 4.4), h: randRange(8.5, 12.5), kind: 'oak' });
    tryAddTree({ x: 76 + randRange(-2, 2), z: z + randRange(-3, 3), r: randRange(3.2, 4.4), h: randRange(8.5, 12.5), kind: 'oak' });
    if (z % 36 === 0) {
      tryAddTree({ x: -106 + randRange(-2, 2), z, r: randRange(2.8, 3.8), h: randRange(12, 17), kind: 'redwood' });
      tryAddTree({ x: 106 + randRange(-2, 2), z, r: randRange(2.8, 3.8), h: randRange(12, 17), kind: 'redwood' });
    }
  }
  // A few stately heritage oaks near the Quad edges (leaving the big middle lawn open for biking/frisbee)
  for (const [qx, qz] of [[-52, 42], [52, 48], [-55, 165], [55, 158], [-44, 195], [44, 192]]) {
    tryAddTree({ x: qx, z: qz, r: randRange(4.0, 5.0), h: randRange(10, 13.5), kind: 'oak' });
  }

  // 4b. Lush UC Davis Arboretum Waterway Canopy (z ≈ 415..525, x: -860..680)
  for (let i = 0; i < 360; i++) {
    const x = randRange(-860, 680);
    // Follow the gentle curve of the Arboretum creek
    const creekCenterZ = 458 + Math.sin(x * 0.0045) * 18 - (x > 250 ? (x - 250) * 0.22 : 0);
    const z = creekCenterZ + randRange(-46, 46);
    const roll = rng();
    const kind = roll < 0.58 ? 'arboretum' : roll < 0.84 ? 'redwood' : 'oak';
    const r = kind === 'redwood' ? randRange(2.8, 4.2) : randRange(3.2, 5.0);
    const h = kind === 'redwood' ? randRange(13, 21) : randRange(7.5, 13);
    tryAddTree({ x, z, r, h, kind });
  }

  // 4c. Tercero Dairy Pasture & West Campus Oaks / Redwoods
  for (let i = 0; i < 200; i++) {
    const x = randRange(-920, -160);
    const z = randRange(-390, 760);
    const kind = rng() < 0.35 ? 'redwood' : 'oak';
    tryAddTree({
      x,
      z,
      r: randRange(2.8, 4.4),
      h: kind === 'redwood' ? randRange(12, 18) : randRange(7.5, 12),
      kind,
    });
  }

  // 4d. Campus Core, Death Star Plazas & South Campus Trees
  for (let i = 0; i < 150; i++) {
    const x = randRange(-150, 360);
    const z = randRange(-390, 750);
    // Keep inner Quad lawn clear
    if (x > -60 && x < 60 && z > -20 && z < 210) continue;
    const kind = rng() < 0.3 ? 'redwood' : rng() < 0.85 ? 'oak' : 'arboretum';
    tryAddTree({
      x,
      z,
      r: randRange(2.6, 4.2),
      h: kind === 'redwood' ? randRange(12, 17) : randRange(7.5, 11.5),
      kind,
    });
  }

  // 4e. Downtown Davis Street & Central Park Shade Trees
  for (let i = 0; i < 180; i++) {
    const x = randRange(375, 1165);
    const z = randRange(-425, 740);
    const kind = z > 280 ? 'arboretum' : rng() < 0.2 ? 'redwood' : 'oak';
    tryAddTree({
      x,
      z,
      r: randRange(2.5, 4.0),
      h: kind === 'redwood' ? randRange(11, 16) : randRange(7, 11),
      kind,
    });
  }

  // 5. Streetlamps along Main Avenues & Downtown Streets (~120-140 lamps)
  const lamps = generateLampsAlongRoads(roads, roundabouts, buildings, 132);

  return buildChunkPayload({
    source: 'davis-procedural',
    roads,
    roundabouts,
    buildings,
    trees,
    lamps,
  });
}

function generateLampsAlongRoads(roads, roundabouts, buildings, maxLamps = 135) {
  const lamps = [];
  const candidates = [];

  for (const road of roads) {
    if (road.kind === 'rail') continue;
    const spacing = road.kind === 'avenue' ? 78 : road.kind === 'street' ? 88 : 115;
    const offset = road.width * 0.5 + 2.2;
    const pts = road.points;
    let carry = spacing * 0.45;
    let side = 1;

    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i];
      const [bx, bz] = pts[i + 1];
      const dx = bx - ax;
      const dz = bz - az;
      const segLen = Math.hypot(dx, dz);
      if (segLen < 1) continue;
      const nx = -dz / segLen;
      const nz = dx / segLen;

      let dist = carry;
      while (dist <= segLen) {
        const t = dist / segLen;
        const px = ax + dx * t + nx * offset * side;
        const pz = az + dz * t + nz * offset * side;
        // Prioritize downtown & main campus corridors
        const priority = (road.kind === 'avenue' ? 2 : road.kind === 'street' ? 1 : 0) +
          (px > 350 && pz < -40 ? 2 : 0);
        candidates.push({ x: px, z: pz, priority });
        side *= -1;
        dist += spacing;
      }
      carry = dist - segLen;
    }
  }

  candidates.sort((a, b) => b.priority - a.priority);
  for (const c of candidates) {
    if (lamps.length >= maxLamps) break;
    if (isLampClear(c, roads, roundabouts, buildings, lamps)) {
      lamps.push({ x: c.x, z: c.z });
    }
  }
  return lamps;
}

// ---------- Overpass API Live OSM Fetcher (with 12s timeout) ----------

function simplifyPolyline(points, epsilon = 2.5) {
  if (points.length <= 2) return points;
  let maxDist = 0;
  let index = 0;
  const end = points.length - 1;
  for (let i = 1; i < end; i++) {
    const d = distPointToSegment(
      points[i][0], points[i][1],
      points[0][0], points[0][1],
      points[end][0], points[end][1]
    );
    if (d > maxDist) {
      maxDist = d;
      index = i;
    }
  }
  if (maxDist > epsilon) {
    const left = simplifyPolyline(points.slice(0, index + 1), epsilon);
    const right = simplifyPolyline(points.slice(index), epsilon);
    return left.slice(0, -1).concat(right);
  }
  return [points[0], points[end]];
}

function polygonToObb(pts, tags) {
  if (pts.length < 3) return null;
  let cx = 0;
  let cz = 0;
  const n = pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1]
    ? pts.length - 1
    : pts.length;
  if (n < 3) return null;
  for (let i = 0; i < n; i++) {
    cx += pts[i][0];
    cz += pts[i][1];
  }
  cx /= n;
  cz /= n;

  // Align to longest polygon edge for clean rectilinear buildings
  let longest = 0;
  let rot = 0;
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const len = Math.hypot(dx, dz);
    if (len > longest) {
      longest = len;
      rot = Math.atan2(dz, dx);
    }
  }

  const cos = Math.cos(-rot);
  const sin = Math.sin(-rot);
  let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity;
  for (let i = 0; i < n; i++) {
    const dx = pts[i][0] - cx;
    const dz = pts[i][1] - cz;
    const u = dx * cos - dz * sin;
    const v = dx * sin + dz * cos;
    if (u < minU) minU = u;
    if (u > maxU) maxU = u;
    if (v < minV) minV = v;
    if (v > maxV) maxV = v;
  }

  const w = Math.min(60, Math.max(6, maxU - minU));
  const d = Math.min(60, Math.max(6, maxV - minV));
  if (w < 6 || d < 6) return null;

  const parsedH = parseFloat(tags.height);
  const levels = parseFloat(tags['building:levels']);
  const h = Number.isFinite(parsedH)
    ? Math.min(32, Math.max(4, parsedH))
    : Number.isFinite(levels)
      ? Math.min(32, Math.max(4, levels * 3.6))
      : cx > 365 ? 9.5 : 12.0;

  let style = 'stucco';
  const bType = (tags.building || '').toLowerCase();
  const mat = (tags['building:material'] || '').toLowerCase();
  if (bType === 'dormitory' || bType === 'apartments' || (cx < -350 && cz > 320)) {
    style = 'dorm';
  } else if (mat.includes('brick')) {
    style = 'brick';
  } else if (mat.includes('concrete') || (cx > 120 && cx < 330 && cz > 0 && cz < 240)) {
    style = 'concrete';
  } else if (cx > 365 && cz < 40) {
    style = bType === 'commercial' || bType === 'retail' ? 'downtown' : 'brick';
  }

  return { x: cx, z: cz, w, d, h, rot, style };
}

async function fetchFromOverpass() {
  const bbox = getCorridorGeoBBox();
  const bb = `${bbox.south},${bbox.west},${bbox.north},${bbox.east}`;
  const query = `[out:json][timeout:12];
(
  way["building"](${bb});
  way["highway"~"^(primary|secondary|tertiary|residential|unclassified|cycleway|pedestrian)$"](${bb});
  way["railway"="rail"](${bb});
  way["waterway"](${bb});
  node["natural"="tree"](${bb});
  node["highway"="street_lamp"](${bb});
);
out body;
>;
out skel qt;`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), OVERPASS_TIMEOUT_MS);

  try {
    const res = await fetch(OVERPASS_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
        'User-Agent': 'AggieSimulator-ChunkBuilder/1.0',
      },
      body: `data=${encodeURIComponent(query)}`,
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`Overpass HTTP ${res.status}`);
    }
    const data = await res.json();
    if (!data || !Array.isArray(data.elements)) {
      throw new Error('Invalid Overpass JSON payload');
    }

    const nodeMap = new Map();
    for (const el of data.elements) {
      if (el.type === 'node' && typeof el.lat === 'number' && typeof el.lon === 'number') {
        const w = latLonToWorld(el.lat, el.lon);
        nodeMap.set(el.id, { x: w.x, z: w.z, tags: el.tags || null });
      }
    }

    const roads = [];
    const roundabouts = [];
    const rawBuildings = [];
    const rawTrees = [];
    const rawLamps = [];

    for (const el of data.elements) {
      if (el.type === 'node' && el.tags) {
        const pt = nodeMap.get(el.id);
        if (!pt || !inWorld(pt.x, pt.z, 8)) continue;
        if (el.tags.natural === 'tree') {
          const sp = (el.tags.species || el.tags.genus || '').toLowerCase();
          const kind = pt.z > 410 && pt.z < 535
            ? 'arboretum'
            : sp.includes('sequoia') || sp.includes('redwood')
              ? 'redwood'
              : 'oak';
          rawTrees.push({
            x: pt.x,
            z: pt.z,
            r: kind === 'redwood' ? 3.4 : 3.8,
            h: kind === 'redwood' ? 15.0 : 9.5,
            kind,
          });
        } else if (el.tags.highway === 'street_lamp') {
          rawLamps.push({ x: pt.x, z: pt.z });
        }
        continue;
      }

      if (el.type !== 'way' || !Array.isArray(el.nodes) || !el.tags) continue;
      const pts = [];
      for (const nid of el.nodes) {
        const p = nodeMap.get(nid);
        if (p) pts.push([p.x, p.z]);
      }
      if (pts.length < 2) continue;

      if (el.tags.building) {
        const obb = polygonToObb(pts, el.tags);
        if (obb && inWorld(obb.x, obb.z, 10)) rawBuildings.push(obb);
      } else if (el.tags.junction === 'roundabout' && pts.length >= 4) {
        let cx = 0, cz = 0;
        for (const [px, pz] of pts) { cx += px; cz += pz; }
        cx /= pts.length;
        cz /= pts.length;
        if (inWorld(cx, cz, 10)) {
          const avgR = pts.reduce((acc, [px, pz]) => acc + Math.hypot(px - cx, pz - cz), 0) / pts.length;
          roundabouts.push({
            name: el.tags.name || 'Davis Bike Circle',
            x: cx,
            z: cz,
            radius: Math.max(12, Math.min(24, avgR + 3)),
            innerRadius: Math.max(5, Math.min(12, avgR * 0.45)),
          });
        }
      } else if (el.tags.highway || el.tags.railway === 'rail') {
        const hw = el.tags.highway;
        let kind = 'street';
        let width = 8.5;
        if (el.tags.railway === 'rail') {
          kind = 'rail';
          width = 6;
        } else if (hw === 'primary' || hw === 'secondary' || hw === 'tertiary') {
          kind = 'avenue';
          width = 11;
        } else if (hw === 'cycleway' || hw === 'pedestrian') {
          kind = 'bike';
          width = 4.5;
        }
        const simplified = simplifyPolyline(pts, 3.0).filter(([px, pz]) => inWorld(px, pz, -40));
        if (simplified.length >= 2) {
          roads.push({
            name: el.tags.name || (kind === 'bike' ? 'UC Davis Bike Path' : 'Davis Street'),
            kind,
            width,
            points: simplified,
          });
        }
      }
    }

    if (rawBuildings.length < 30 || roads.length < 10) {
      throw new Error(`Overpass returned sparse data (${rawBuildings.length} buildings, ${roads.length} roads)`);
    }

    // Filter buildings, trees, lamps with exact exclusion zones & compact budgets
    const buildings = [];
    for (const b of rawBuildings) {
      if (buildings.length >= 400) break;
      if (isBuildingClear(b, roads, roundabouts, buildings)) buildings.push(b);
    }

    const trees = [];
    for (const t of rawTrees) {
      if (trees.length >= 560) break;
      if (isTreeClear(t, roads, roundabouts, buildings, trees)) trees.push(t);
    }

    const lamps = [];
    for (const l of rawLamps) {
      if (lamps.length >= 140) break;
      if (isLampClear(l, roads, roundabouts, buildings, lamps)) lamps.push(l);
    }
    if (lamps.length < 60) {
      const extra = generateLampsAlongRoads(roads, roundabouts, buildings, 130 - lamps.length);
      for (const l of extra) {
        if (isLampClear(l, roads, roundabouts, buildings, lamps)) lamps.push(l);
      }
    }

    return buildChunkPayload({
      source: 'osm',
      roads,
      roundabouts,
      buildings,
      trees,
      lamps,
    });
  } finally {
    clearTimeout(timer);
  }
}

// ---------- CLI Entrypoint ----------

async function main() {
  const args = new Set(process.argv.slice(2));
  const forceOffline = args.has('--offline');
  const bbox = getCorridorGeoBBox();

  console.log(`Corridor WGS84 BBox: S=${bbox.south}, W=${bbox.west}, N=${bbox.north}, E=${bbox.east}`);

  let payload;
  if (forceOffline) {
    console.log('Mode: --offline (deterministic UC Davis + Downtown Davis procedural generator)');
    payload = generateProceduralDavis();
  } else {
    try {
      console.log(`Fetching OSM data from ${OVERPASS_URL} (timeout ${OVERPASS_TIMEOUT_MS / 1000}s)...`);
      payload = await fetchFromOverpass();
      console.log('Fetched live Overpass OSM geometry.');
    } catch (err) {
      console.warn(`Overpass fetch failed (${err.message}); falling back to deterministic Davis procedural generator.`);
      payload = generateProceduralDavis();
    }
  }

  mkdirSync(dirname(OUTPUT_PATH), { recursive: true });
  const json = JSON.stringify(payload);
  writeFileSync(OUTPUT_PATH, json, 'utf8');

  // Compute summary stats
  let totalBuildings = 0;
  let totalTrees = 0;
  let totalLamps = 0;
  const chunkEntries = Object.values(payload.chunks);
  for (const ch of chunkEntries) {
    totalBuildings += ch.buildings.length;
    totalTrees += ch.trees.length;
    totalLamps += ch.lamps.length;
  }

  const kb = (Buffer.byteLength(json, 'utf8') / 1024).toFixed(1);
  console.log(`Wrote ${OUTPUT_PATH} (${kb} KB)`);
  console.log(`  source:      ${payload.source}`);
  console.log(`  bounds:      cx=${payload.bounds.minCx}..${payload.bounds.maxCx}, cz=${payload.bounds.minCz}..${payload.bounds.maxCz} (${chunkEntries.length} chunks)`);
  console.log(`  roads:       ${payload.roads.length}, roundabouts: ${payload.roundabouts.length}`);
  console.log(`  buildings:   ${totalBuildings}, trees: ${totalTrees}, lamps: ${totalLamps}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
