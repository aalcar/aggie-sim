import {chemOpening,chemWorld} from './chemistryPlan.js';
import {lobbyShell} from './lobbyShells.js';
import {highwayRoads} from './sr113.js';
import {village,bagginsEnd,cottage} from './neighborhoods.js';
import {standaloneCampusModels,facadeProfile,campusWall} from './campusFacades.js';
import {housingProfile,apartmentRoom,apartmentInterior,housingWall,housingGrounds,housingStreets,housingPaths,housingTrees} from './westHousing.js';
import { WEST_WALKS } from './arboretum.js';
import { shadeHouses,waterside } from './lodge.js';
import {clearOfTrees,decorateResidence,residencePalette,studyRoom,furnishStudy} from './residences.js';
import { walker as walkerModel } from './walker.js';
import { DAVIS_RAIL } from './rail.js';
import { appendDeathStar } from './deathStar.js';
import { hallFinishes, dressHall } from './scienceHalls.js';
import {engineering} from './engineering.js';
import {latitude} from './latitude.js';
import {parking} from './parking.js';
import {circleApproaches,junctions,markStreet,pavement,ribbonEdges,roadCap,subdivide} from './bikeways.js';
/**
 * 250m Davis corridor chunk streamer + merged low-draw-call building, window, tree,
 * streetlamp, silhouette, road, green bike lane, Silo roundabout, and Amtrak rail renderer.
 * Pure ES Module — uses `three` via browser importmap.
 */
import * as THREE from 'three';
import { loadCampus, loadBaseChunks, campusChunks, RESERVED_ZONES } from './campus.js';
import {
  WORLD_ORIGIN,
  CAMPUS_LANDMARKS,
  PARODY_TARGETS,
  latLonToWorld,
} from '../../contracts/WORLD_CONTRACT.js';
import { STYLE_GUIDE } from '../../contracts/STYLE_GUIDE.js';

const P = STYLE_GUIDE.palette;
const BUDGET = STYLE_GUIDE.performanceBudgets;
const CHUNK_SIZE = WORLD_ORIGIN.chunkSizeMeters; // 250m
const ROAD_TILE_SIZE = 500;
const RAMP_CLEAR_ZONES = RESERVED_ZONES.filter((z) => z.kind === 'ramp');
const COLLIDER_CELL = 32;

/**
 * Spatial hash key for 32m grid cells.
 * @param {number} gx
 * @param {number} gz
 */
function colCellKey(gx, gz) {
  return gx * 65536 + gz;
}

/**
 * Apply intensity & position for a single nearby streetlamp point light slot.
 * @param {{ intensity: number, position: { set: (x: number, y: number, z: number) => any } }} light
 * @param {{ x: number, y: number, z: number } | null} f
 * @param {number} dSq
 * @param {number} night
 */
function applyLightSlot(light, f, dSq, night) {
  if (f) {
    light.intensity = night * 105 * Math.min(1, (42 - Math.sqrt(dSq)) / 14);
    light.position.set(f.x, f.y, f.z);
  } else {
    light.intensity = 0;
  }
}

function isValidCollider(box) {
  return Boolean(
    box &&
    Number.isFinite(box.minX) &&
    Number.isFinite(box.maxX) &&
    Number.isFinite(box.minZ) &&
    Number.isFinite(box.maxZ) &&
    box.maxX - box.minX >= 0.25 &&
    box.maxZ - box.minZ >= 0.25,
  );
}

function aabbOverlaps(a, b, margin = 0) {
  return (
    a.minX < b.maxX + margin &&
    a.maxX + margin > b.minX &&
    a.minZ < b.maxZ + margin &&
    a.maxZ + margin > b.minZ
  );
}

/** Liang-Barsky 2D segment vs AABB intersection test */
function segmentIntersectsAabb(x0, z0, x1, z1, box) {
  let t0 = 0;
  let t1 = 1;
  const dx = x1 - x0;
  const dz = z1 - z0;
  const edges = [
    [-dx, x0 - box.minX],
    [dx, box.maxX - x0],
    [-dz, z0 - box.minZ],
    [dz, box.maxZ - z0],
  ];
  for (let i = 0; i < 4; i++) {
    const p = edges[i][0];
    const q = edges[i][1];
    if (Math.abs(p) < 1e-9) {
      if (q < 0) return false;
    } else {
      const r = q / p;
      if (p < 0) {
        if (r > t1) return false;
        if (r > t0) t0 = r;
      } else {
        if (r < t0) return false;
        if (r < t1) t1 = r;
      }
    }
  }
  return t0 <= t1;
}

// Deterministic small hash for subtle color / tree variation
function hashVal(x, z) {
  const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453;
  return s - Math.floor(s);
}

// Style -> base facade & roof colors from STYLE_GUIDE.palette
const STYLE_COLORS = {
  glass: {wall:0x779497,roof:0x677279,trim:0xc2ced0},
  stucco: { wall: P.yoloStucco, roof: 0x9c8e78, trim: P.stuccoTrim },
  brick: { wall: P.downtownBrick, roof: 0x5c4742, trim: P.stuccoTrim },
  concrete: { wall: P.deathStarConcrete, roof: P.concreteShadow, trim: 0xb2b6bc },
  dorm: { wall: 0xd9c7a3, roof: 0x7b6d5a, trim: P.aggieGold },
  downtown: { wall: P.downtownBrick, roof: 0x4f4946, trim: P.yoloStucco },
  academic: { wall: P.yoloStucco, roof: 0x7e766b, trim: P.aggieNavy },
  commercial: { wall: 0xc97b5d, roof: 0x56504d, trim: P.stuccoTrim },
  residential: { wall: 0xdfd3bc, roof: 0x7c6855, trim: P.stuccoTrim },
  industrial: { wall: P.deathStarConcrete, roof: 0x62666c, trim: P.concreteShadow },
};

function getStylePalette(style) {
  const key = String(style || 'stucco').toLowerCase();
  return STYLE_COLORS[key] || STYLE_COLORS.stucco;
}

/** Create a 2x1 DataTexture emissive mask: left pixel = black (pole), right pixel = white (bulb) */
function createPoleBulbEmissiveMap() {
  const data = new Uint8Array([
    0, 0, 0, 255,       // u < 0.5 -> non-emissive lamp pole
    255, 255, 255, 255, // u >= 0.5 -> glowing lamp bulb
  ]);
  const tex = new THREE.DataTexture(data, 2, 1, THREE.RGBAFormat);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

/** Soft radial warm glow sprite texture for streetlamp bulb halos */
function createRadialGlowTexture() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0.0, 'rgba(255, 240, 200, 1.0)');
  grad.addColorStop(0.32, 'rgba(255, 198, 108, 0.55)');
  grad.addColorStop(0.7, 'rgba(255, 168, 68, 0.14)');
  grad.addColorStop(1.0, 'rgba(255, 150, 40, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/** Squared distance from 2D point (px, pz) to segment (ax, az)-(bx, bz) */
function distSqToSegment2D(px, pz, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const l2 = dx * dx + dz * dz;
  const u = l2 > 1e-8 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2)) : 0;
  const qx = ax + dx * u;
  const qz = az + dz * u;
  return (px - qx) * (px - qx) + (pz - qz) * (pz - qz);
}

/** Create an empty geometry accumulator */
function createBuilder(withUv = false) {
  return {
    pos: [],
    norm: [],
    col: [],
    uv: withUv ? [] : null,
    idx: [],
  };
}

/** Finalize accumulator into a THREE.BufferGeometry (returns null if empty) */
function buildBufferGeometry(b, withColor = true) {
  if (b.pos.length === 0 || b.idx.length === 0) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(b.norm, 3));
  if (withColor && b.col.length > 0) {
    geo.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
  }
  if (b.uv && b.uv.length > 0) {
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
  }
  const vertCount = b.pos.length / 3;
  geo.setIndex(
    vertCount < 65535
      ? new THREE.Uint16BufferAttribute(b.idx, 1)
      : new THREE.Uint32BufferAttribute(b.idx, 1),
  );
  return geo;
}

function clearRoadGroup(group) {
  group.traverse((obj) => {
    if (obj.isMesh && obj.geometry) {
      obj.geometry.dispose();
    }
  });
  while (group.children.length > 0) {
    group.children.pop();
  }
}

function copyTileVertex(src, tile, srcIdx) {
  const existing = tile.remap.get(srcIdx);
  if (existing !== undefined) return existing;
  const nextIdx = tile.builder.pos.length / 3;
  tile.remap.set(srcIdx, nextIdx);
  const p = srcIdx * 3;
  tile.builder.pos.push(src.pos[p], src.pos[p + 1], src.pos[p + 2]);
  tile.builder.norm.push(src.norm[p], src.norm[p + 1], src.norm[p + 2]);
  if (src.col.length > p + 2) {
    tile.builder.col.push(src.col[p], src.col[p + 1], src.col[p + 2]);
  }
  if (src.uv && tile.builder.uv) {
    const u = srcIdx * 2;
    tile.builder.uv.push(src.uv[u], src.uv[u + 1]);
  }
  return nextIdx;
}

/** Partition a global road/bikeway/rail buffer into spatial tiles so Three.js frustum-culls off-screen geometry. */
function buildTiledRoadGroup(name, srcBuilder, material, tileSize = ROAD_TILE_SIZE) {
  if (!srcBuilder || srcBuilder.pos.length === 0 || srcBuilder.idx.length === 0) return null;
  const group = new THREE.Group();
  group.name = name;
  const pos = srcBuilder.pos;
  const idx = srcBuilder.idx;
  const withUv = Boolean(srcBuilder.uv);
  /** @type {Map<string, { tx: number, tz: number, builder: any, remap: Map<number, number> }>} */
  const tiles = new Map();

  for (let t = 0; t < idx.length; t += 3) {
    const i0 = idx[t];
    const i1 = idx[t + 1];
    const i2 = idx[t + 2];
    const cx = (pos[i0 * 3] + pos[i1 * 3] + pos[i2 * 3]) / 3;
    const cz = (pos[i0 * 3 + 2] + pos[i1 * 3 + 2] + pos[i2 * 3 + 2]) / 3;
    const tx = Math.floor(cx / tileSize);
    const tz = Math.floor(cz / tileSize);
    const key = `${tx},${tz}`;
    let tile = tiles.get(key);
    if (!tile) {
      tile = { tx, tz, builder: createBuilder(withUv), remap: new Map() };
      tiles.set(key, tile);
    }
    tile.builder.idx.push(
      copyTileVertex(srcBuilder, tile, i0),
      copyTileVertex(srcBuilder, tile, i1),
      copyTileVertex(srcBuilder, tile, i2),
    );
  }

  for (const tile of tiles.values()) {
    const geo = buildBufferGeometry(tile.builder);
    if (!geo) continue;
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, material);
    mesh.name = `${name}_${tile.tx}_${tile.tz}`;
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    group.add(mesh);
  }

  group.matrixAutoUpdate = false;
  group.updateMatrix();
  return group;
}

/** Append a colored box (optional UV value for emissive masking) */
function appendBox(b, cx, cy, cz, sx, sy, sz, color, uvU = 0.25) {
  const hx = sx * 0.5;
  const hy = sy * 0.5;
  const hz = sz * 0.5;
  let base = b.pos.length / 3;

  const faces = [
    { n: [0, 1, 0], v: [[-hx, hy, -hz], [-hx, hy, hz], [hx, hy, hz], [hx, hy, -hz]] },
    { n: [0, -1, 0], v: [[-hx, -hy, hz], [-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz]] },
    { n: [1, 0, 0], v: [[hx, -hy, hz], [hx, -hy, -hz], [hx, hy, -hz], [hx, hy, hz]] },
    { n: [-1, 0, 0], v: [[-hx, -hy, -hz], [-hx, -hy, hz], [-hx, hy, hz], [-hx, hy, -hz]] },
    { n: [0, 0, 1], v: [[-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz]] },
    { n: [0, 0, -1], v: [[hx, -hy, -hz], [-hx, -hy, -hz], [-hx, hy, -hz], [hx, hy, -hz]] },
  ];

  for (let f = 0; f < 6; f++) {
    const face = faces[f];
    for (let k = 0; k < 4; k++) {
      const v = face.v[k];
      b.pos.push(cx + v[0], cy + v[1], cz + v[2]);
      b.norm.push(face.n[0], face.n[1], face.n[2]);
      b.col.push(color.r, color.g, color.b);
      if (b.uv) b.uv.push(uvU, 0.5);
    }
    b.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    base += 4;
  }
}

/** Append an outward-facing quad (v0->v1 along edge, height y0..y1) */
function appendWallQuad(b, x0, z0, x1, z1, y0, y1, nx, nz, color) {
  const base = b.pos.length / 3;
  b.pos.push(
    x0, y0, z0,
    x1, y0, z1,
    x1, y1, z1,
    x0, y1, z0,
  );
  for (let i = 0; i < 4; i++) {
    b.norm.push(nx, 0, nz);
    b.col.push(color.r, color.g, color.b);
    if (b.uv) b.uv.push(0.5, 0.5);
  }
  // Winding (0, 2, 1) and (0, 3, 2) faces outward along (dz, 0, -dx)
  b.idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
}

/** Append a box oriented along horizontal unit vector (dirX, dirZ) */
function appendOrientedBox(b, cx, cy, cz, dirX, dirZ, lenAlong, sy, widthAcross, color, uvU = 0.25) {
  const hl = lenAlong * 0.5;
  const hy = sy * 0.5;
  const hw = widthAcross * 0.5;
  const rx = -dirZ;
  const rz = dirX;
  const pt = (u, y, v) => [cx + u * dirX + v * rx, cy + y, cz + u * dirZ + v * rz];
  const faces = [
    { n: [0, 1, 0], v: [pt(-hl, hy, -hw), pt(-hl, hy, hw), pt(hl, hy, hw), pt(hl, hy, -hw)] },
    { n: [0, -1, 0], v: [pt(-hl, -hy, hw), pt(-hl, -hy, -hw), pt(hl, -hy, -hw), pt(hl, -hy, hw)] },
    { n: [dirX, 0, dirZ], v: [pt(hl, -hy, hw), pt(hl, -hy, -hw), pt(hl, hy, -hw), pt(hl, hy, hw)] },
    { n: [-dirX, 0, -dirZ], v: [pt(-hl, -hy, -hw), pt(-hl, -hy, hw), pt(-hl, hy, hw), pt(-hl, hy, -hw)] },
    { n: [rx, 0, rz], v: [pt(-hl, -hy, hw), pt(hl, -hy, hw), pt(hl, hy, hw), pt(-hl, hy, hw)] },
    { n: [-rx, 0, -rz], v: [pt(hl, -hy, -hw), pt(-hl, -hy, -hw), pt(-hl, hy, -hw), pt(hl, hy, -hw)] },
  ];
  let base = b.pos.length / 3;
  for (let f = 0; f < 6; f++) {
    const face = faces[f];
    for (let k = 0; k < 4; k++) {
      const p = face.v[k];
      b.pos.push(p[0], p[1], p[2]);
      b.norm.push(face.n[0], face.n[1], face.n[2]);
      b.col.push(color.r, color.g, color.b);
      if (b.uv) b.uv.push(uvU, 0.5);
    }
    b.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    base += 4;
  }
}

/** Append two crossed vertical halo quads centered on a streetlamp bulb */
function appendHaloQuads(b, bulbX, bulbY, bulbZ, haloSize, color) {
  const hh = haloSize * 0.5;
  const uvs = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const pushQuad = (verts, nx, ny, nz) => {
    const base = b.pos.length / 3;
    for (let k = 0; k < 4; k++) {
      b.pos.push(verts[k][0], verts[k][1], verts[k][2]);
      b.norm.push(nx, ny, nz);
      b.col.push(color.r, color.g, color.b);
      if (b.uv) b.uv.push(uvs[k][0], uvs[k][1]);
    }
    b.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  pushQuad(
    [
      [bulbX - hh, bulbY - hh, bulbZ],
      [bulbX + hh, bulbY - hh, bulbZ],
      [bulbX + hh, bulbY + hh, bulbZ],
      [bulbX - hh, bulbY + hh, bulbZ],
    ],
    0,
    0,
    1,
  );
  pushQuad(
    [
      [bulbX, bulbY - hh, bulbZ - hh],
      [bulbX, bulbY - hh, bulbZ + hh],
      [bulbX, bulbY + hh, bulbZ + hh],
      [bulbX, bulbY + hh, bulbZ - hh],
    ],
    1,
    0,
    0,
  );
}

/** Append a low-poly cone/pyramid tier for tree canopies */
function appendConeTier(b, cx, baseY, cz, radius, height, sides, color) {
  const tipIdx = b.pos.length / 3;
  b.pos.push(cx, baseY + height, cz);
  b.norm.push(0, 1, 0);
  b.col.push(Math.min(1, color.r * 1.12), Math.min(1, color.g * 1.12), Math.min(1, color.b * 1.12));

  const ringStart = tipIdx + 1;
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    b.pos.push(cx + ca * radius, baseY, cz + sa * radius);
    b.norm.push(ca * 0.85, 0.52, sa * 0.85);
    b.col.push(color.r * 0.9, color.g * 0.9, color.b * 0.9);
  }

  for (let i = 0; i < sides; i++) {
    const next = (i + 1) % sides;
    // Counter-clockwise viewed from outside
    b.idx.push(tipIdx, ringStart + next, ringStart + i);
  }
}

// Rounded broadleaf crown with a closed underside, visible from the bike.
function crown(buf,x,y,z,r,h,color) {
  const start=buf.pos.length/3;
  for(const [level,extent] of [[-.34,.24],[-.19,.88],[.1,1],[.34,.65],[.42,.12]]) {
    for(let i=0;i<7;i++){
      const angle=i*2*Math.PI/7,c=Math.cos(angle),s=Math.sin(angle);
      buf.pos.push(x+c*r*extent,y+level*h,z+s*r*extent);
      const nx = c * extent;
      const ny = level * 3;
      const nz = s * extent;
      const invLen = 1 / (Math.hypot(nx, ny, nz) || 1);
      buf.norm.push(nx * invLen, ny * invLen, nz * invLen);
      const shade=.88+.44*level;
      buf.col.push(color.r*shade,color.g*shade,color.b*shade);
    }
  }
  for(let i=0;i<7;i++){
    const a=start+i,b=start+(i+1)%7;
    for(let j=0;j<28;j+=7) buf.idx.push(a+j,a+j+7,b+j,b+j,a+j+7,b+j+7);
    if(i>0 && i<6) buf.idx.push(start,a,b,start+28,b+28,a+28);
  }
}

/** Clean a 2D polygon ring: remove consecutive near-duplicate vertices and normalize signed area sign */
function cleanRing(rawRing, wantPositiveArea) {
  if (!Array.isArray(rawRing) || rawRing.length < 3) return null;
  const pts = [];
  for (let i = 0; i < rawRing.length; i++) {
    const p = rawRing[i];
    const x = Array.isArray(p) ? Number(p[0]) : Number(p?.x);
    const z = Array.isArray(p) ? Number(p[1]) : Number(p?.z);
    if (!Number.isFinite(x) || !Number.isFinite(z)) continue;
    if (pts.length > 0 && Math.hypot(x - pts[pts.length - 1][0], z - pts[pts.length - 1][1]) < 0.05) {
      continue;
    }
    pts.push([x, z]);
  }
  while (pts.length > 3 && Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) < 0.05) {
    pts.pop();
  }
  // Strip zero-area hairline spikes (A -> B -> A where prev & next vertices coincide within 8cm)
  let strippedSpike = true;
  while (strippedSpike && pts.length > 3) {
    strippedSpike = false;
    for (let i = 0; i < pts.length; i++) {
      const prev = pts[(i - 1 + pts.length) % pts.length];
      const next = pts[(i + 1) % pts.length];
      if (Math.hypot(prev[0] - next[0], prev[1] - next[1]) < 0.08) {
        pts.splice(i, 1);
        if (pts.length > 3) {
          const idx = i % pts.length;
          const prev2 = pts[(idx - 1 + pts.length) % pts.length];
          if (Math.hypot(pts[idx][0] - prev2[0], pts[idx][1] - prev2[1]) < 0.08) {
            pts.splice(idx, 1);
          }
        }
        strippedSpike = true;
        break;
      }
    }
  }
  if (pts.length < 3) return null;

  let area2 = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x0, z0] = pts[i];
    const [x1, z1] = pts[(i + 1) % pts.length];
    area2 += x0 * z1 - x1 * z0;
  }
  if (Math.abs(area2) < 0.001) return null;
  if ((wantPositiveArea && area2 < 0) || (!wantPositiveArea && area2 > 0)) {
    pts.reverse();
  }
  return pts;
}

/** Normalize a building entry from JSON into { footprint: [[x,z],...], height, style, aabb } */
function normalizeBuilding(raw) {
  if (!raw) return null;
  let pts = raw.footprint || raw.polygon || raw.points || raw.pts;

  if (Array.isArray(pts) && pts.length >= 3) {
    pts = cleanRing(pts, true);
    if (!pts) return null;
  } else {
    // Box-format building { x, z, w/width, d/depth, h/height, rot/yaw }
    const cx = Number(raw.x ?? raw.cx ?? 0);
    const cz = Number(raw.z ?? raw.cz ?? 0);
    const w = Math.max(2, Number(raw.w ?? raw.width ?? 14));
    const d = Math.max(2, Number(raw.d ?? raw.depth ?? raw.l ?? 14));
    const rot = Number(raw.rot ?? raw.yaw ?? raw.angle ?? 0);
    const hw = w * 0.5;
    const hd = d * 0.5;
    const c = Math.cos(rot);
    const s = Math.sin(rot);
    const corners = [
      [-hw, -hd],
      [hw, -hd],
      [hw, hd],
      [-hw, hd],
    ];
    pts = cleanRing(
      corners.map(([lx, lz]) => [cx + lx * c - lz * s, cz + lx * s + lz * c]),
      true,
    );
    if (!pts) return null;
  }

  // Normalize courtyard holes to negative signed area (opposite of outer ring) so inner walls face into courtyards
  const rawHoles = Array.isArray(raw.holes) ? raw.holes : [];
  const holes = [];
  for (let i = 0; i < rawHoles.length; i++) {
    const cleaned = cleanRing(rawHoles[i], false);
    if (cleaned) holes.push(cleaned);
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  let sumX = 0;
  let sumZ = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x, z] = pts[i];
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
    sumX += x;
    sumZ += z;
  }

  if (
    !Number.isFinite(minX) ||
    !Number.isFinite(maxX) ||
    !Number.isFinite(minZ) ||
    !Number.isFinite(maxZ) ||
    maxX - minX < 0.25 ||
    maxZ - minZ < 0.25
  ) {
    return null;
  }

  let height = Math.max(3.2, Number(raw.height ?? raw.h ?? (raw.levels != null ? raw.levels * 3.5 : 8)));
  if(raw.use && !raw.measured && !raw.levels && !raw.photo && height===9){
    if((!raw.name && Math.min(maxX-minX,maxZ-minZ)<7)||/greenhouse|glasshouse/i.test(raw.name)) height=3.8;
    else if(['STR','MEC'].includes(raw.use)) height=5;
  }
  const style = raw.style || raw.category || raw.material || raw.type || 'stucco';

  return {
    name:raw.name || '',
    use:raw.use, era:raw.era, photo:raw.photo,
    campusId:typeof raw.photo==='boolean' ? raw.id : null,
    footprint: pts, holes, pitched:raw.pitched, levels:raw.levels,
    cx: sumX / pts.length,
    cz: sumZ / pts.length,
    height,
    style,
    aabb: { minX, maxX, minZ, maxZ },
  };
}

// Place rotated trim directly into the merged facade buffer. Positive depth is
// outward from the wall, so the entry can follow any surveyed street angle.
function facadeBeam(buf,x,z,nx,nz,width,height,depth,y,out,color) {
  const start=buf.pos.length;
  appendBox(buf,0,y,0,width,height,depth,color);
  for(let i=start;i<buf.pos.length;i+=3) {
    const a=buf.pos[i], b=buf.pos[i+2];
    buf.pos[i]=x-nz*a+nx*(out-b);
    buf.pos[i+2]=z+nx*a+nz*(out-b);
    const u=buf.norm[i],v=buf.norm[i+2];
    buf.norm[i]=-nz*u-nx*v;
    buf.norm[i+2]=nx*u-nz*v;
  }
}

const canopyWave = (t) => 1.35 + 0.85 * Math.sin(t * Math.PI * 2);

// A light steel lattice over the museum. Each strip has a different elevation
// and slope, approximating the changing pitch of the Grand Canopy.
function museumCanopy(buf,bounds,y,footprint) {
  const {minX,maxX,minZ,maxZ}=bounds;
  const x=(minX+maxX)/2,z=(minZ+maxZ)/2;
  const w=maxX-minX+5,d=maxZ-minZ+4;
  const white=new THREE.Color(0xeeeae0);
  // Only place posts over the roof slab, leaving the adjacent paths clear.
  for(let i=1;i<12;i+=2) for(let j=-4;j<=4;j++) {
    const px=x+(i/12-.5)*w, pz=z+j*d*.1;
    let inside=false;
    footprint.forEach(([ax,az],k)=>{
      const [bx,bz]=footprint[(k+1)%footprint.length];
      if((az>pz)!==(bz>pz) && px<ax+(bx-ax)*(pz-az)/(bz-az)) inside=!inside;
    });
    const rise=canopyWave(i/12);
    if(inside) appendBox(buf,px,y+rise/2,pz,.23,rise,.23,white);
  }
  for(let i=0;i<=72;i++) {
    const t=i/72;
    appendBox(buf,x+(t-.5)*w,y+canopyWave(t),z,.38,.36,d*(.91+.09*Math.sin(4*t)),white);
  }
  for(let j=-4;j<=4;j++) for(let i=0;i<12;i++) {
    const a=canopyWave(i/12), b=canopyWave((i+1)/12);
    const start=buf.pos.length;
    appendBox(buf,0,0,z+j*d*.1,Math.hypot(w/12,b-a)+.02,.45,.24,white);
    const angle=Math.atan2(b-a,w/12), c=Math.cos(angle),s=Math.sin(angle);
    for(let k=start;k<buf.pos.length;k+=3) {
      const u=buf.pos[k],v=buf.pos[k+1];
      buf.pos[k]=x+w*((i+.5)/12-.5)+c*u-s*v;
      buf.pos[k+1]=y+(a+b)/2-.19+s*u+c*v;
      const p=buf.norm[k],q=buf.norm[k+1];
      buf.norm[k]=c*p-s*q;
      buf.norm[k+1]=s*p+c*q;
    }
  }
}

// Downtown's rotated street grid means the longest wall often faces a
// neighboring shop. Cast outward to the nearest parallel public street.
function streetFronts(roads) {
  const streets=[];
  for(const r of roads) {
    if(r.kind!=='road') continue;
    for(let i=1;i<r.points.length;i++) {
      const [x,z]=r.points[i-1],[a,b]=r.points[i];
      if(Math.max(x,a)<365 || Math.min(x,a)>1050 || Math.max(z,b)<-670 || Math.min(z,b)>-45) continue;
      streets.push({x,z,u:a-x,v:b-z,width:r.width});
    }
  }
  return (x,z,nx,nz)=>{
    for(const r of streets) {
      const cross=nx*r.v-nz*r.u;
      if(!cross || cross*cross<.8*(r.u*r.u+r.v*r.v)) continue;
      const t=((r.x-x)*nz-(r.z-z)*nx)/cross;
      if(t<0 || t>1) continue;
      const gap=(r.x-x+t*r.u)*nx+(r.z-z+t*r.v)*nz-r.width/2;
      if(gap>1.6 && gap<17) return true;
    }
    return false;
  };
}

// Inspired by the brick and green storefronts at Second and G. Use the
// chunk's existing vertex colors and night glazing, with no per-shop meshes.
const storefronts=[
  {wall:0xa65d44,roof:0x62514a,trim:0xedd1a0,awning:0x245449},
  {wall:0xe1c695,roof:0x776a60,trim:0xffeed3,awning:0x974b39},
  {wall:0xc78e6e,roof:0x765f56,trim:0xf8dfaf,awning:0x274864},
  {wall:0xbfc4ae,roof:0x706957,trim:0xf1e6cc,awning:0x435651},
];
function shopFront(main,windows,x,z,nx,nz,len,y,story,building,palette,trim) {
  const frame=new THREE.Color(0x293841),accent=new THREE.Color(palette.awning);
  const beam=(a,w,h,d,cy,out,c)=>facadeBeam(main,x-nz*a,z+nx*a,nx,nz,w,h,d,y+cy,out,c);
  function pane(a,w,low,high,out=.07) {
    appendWallQuad(windows,x-nz*(a-w/2)+nx*out,z+nx*(a-w/2)+nz*out,
      x-nz*(a+w/2)+nx*out,z+nx*(a+w/2)+nz*out,y+low,y+high,nx,nz,trim);
  }
  const top=building.height;
  beam(0,len,.18,.32,top,.13,trim);
  beam(0,len,.09,.18,top-.29,.08,accent);
  if(building.name==='Old City Hall' && nx<-.85) {
    // Paired arched engine bays on the historic fire hall's west elevation.
    for(const side of [-1,1]) {
      const a=side*len*.24,w=Math.min(4.7,len*.39);
      pane(a,w,.08,2.35);
      for(let k=0;k<16;k++) {
        const u=(k+.5)/8-1;
        pane(a+u*w/2,w/16,2.35,2.35+.81*Math.sqrt(1-u*u));
      }
      for(let k=-2;k<=2;k++) beam(a+k*w/4,.09,2.35,.13,1.18,.1,frame);
      beam(a,w,.12,.15,2.35,.09,frame);
    }
    return;
  }
  const gallery=building.name==='Pence Gallery';
  const bays=Math.min(9,Math.max(2,Math.round(len/3.6))),pitch=len/bays;
  const height=Math.min(3.2,story-.29);
  for(let j=0;j<bays;j++) {
    const a=(j+.5)*pitch-len/2;
    const door=j===Math.floor(bays/2);
    pane(a,pitch-.32,door ? .06 : .44,height);
    beam(a,.075,height-.1,.12,height/2+.05,.11,frame);
    beam(a,pitch-.3,.09,.14,height-.53,.11,frame);
    if(door) {
      for(const side of [-1,1]) beam(a+side*.18,.045,.48,.11,1.05,.19,trim);
    } else beam(a,pitch-.18,.15,.28,.4,.13,trim);
  }
  if(gallery) {
    beam(-len*.35,len*.23,top+.6,.34,top/2,.2,new THREE.Color(0xe8b944));
    for(let k=0;k<=bays;k++) beam(k*pitch-len/2,.14,top,.26,top/2,.11,frame);
  } else {
    const count=Math.max(1,Math.round(len/8));
    for(let j=0;j<count;j++) {
      const a=((j+.5)/count-.5)*len;
      beam(a,len/count-.4,.13,1.15,height+.1,.56,accent);
      beam(a,len/count-.4,.23,.09,height,1.09,accent);
      beam(a,len/count-.4,.04,.12,height-.1,1.1,trim);
    }
  }
}

/**
 * Whether (x, z) lies in Downtown Davis or Campus crosswalk zones
 * @param {number} x
 * @param {number} z
 * @returns {boolean}
 */
function inCrosswalkZone(x, z) {
  return (
    (x >= 380 && x <= 1020 && z >= -560 && z <= -60) ||
    (x >= -450 && x <= 350 && z >= -280 && z <= 650)
  );
}

/** @type {ReadonlyArray<readonly [number, number]>} */
const SKYDECK_ZONES = [
  [214.6, 210.2],   // Sproul
  [167.9, -129.8],  // Death Star
  [-308.0, 358.0],  // Silo
  [-219.1, 33.3],   // Kerr Hall
  [92.8, 754.9],    // Buehler Alumni
];

/** @type {Record<number, { wall: number, roof: number, trim: number, mode: 'pilaster' | 'cornice' | 'both' }>} */
const CAMPUS_FACADE_PALETTES = {
  628: { wall: 0xd6cbb8, roof: 0x7b756b, trim: 0xf1ece2, mode: 'pilaster' },   // King Hall
  618: { wall: 0xb6b2aa, roof: 0x62666c, trim: 0x7d848b, mode: 'both' },       // Bainer Hall
  776: { wall: 0xb8664b, roof: 0x635852, trim: 0xded8cc, mode: 'cornice' },    // Roessler Hall
  579: { wall: 0xc4c0b6, roof: 0x60666b, trim: 0x4d606c, mode: 'both' },       // Chemistry
  418: { wall: 0xe6e0d2, roof: 0x78736a, trim: 0xb85838, mode: 'pilaster' },   // Freeborn Hall
  205: { wall: 0xdfd0b2, roof: 0x8c513c, trim: 0xf2ead8, mode: 'pilaster' },   // Young Hall
  385: { wall: 0xe2d6be, roof: 0x96513a, trim: 0xf4ede0, mode: 'pilaster' },   // Voorhies Hall
  439: { wall: 0xc6c1b7, roof: 0x63676e, trim: 0x022851, mode: 'both' },       // Olson Hall
  797: { wall: 0xc2bcb0, roof: 0x6a6862, trim: 0xe8e3d8, mode: 'both' },       // Kerr Hall
  1359: { wall: 0xc9a882, roof: 0x5c534a, trim: 0x2f353d, mode: 'cornice' },   // Pitzer Center
  937: { wall: 0xb8c0c8, roof: 0x4b5563, trim: 0x022851, mode: 'pilaster' },   // UCU Pavilion
  238: { wall: 0xdad4c6, roof: 0x6f6b64, trim: 0xf2ede2, mode: 'cornice' },    // Everson Hall
  1369: { wall: 0xd8c6a8, roof: 0x5e574e, trim: 0x70563c, mode: 'both' },      // California Hall
  1379: { wall: 0xb56145, roof: 0x544b47, trim: 0x32373e, mode: 'cornice' },   // Latitude Dining
  1065: { wall: 0xddd2bd, roof: 0x746558, trim: 0x9b5a3c, mode: 'both' },      // Buehler Alumni
};

/**
 * Ray-cast point-in-polygon check against a 2D ring
 * @param {number} px
 * @param {number} pz
 * @param {number[][]} ring
 * @returns {boolean}
 */
function pointInRing(px, pz, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const zi = ring[i][1];
    const xj = ring[j][0];
    const zj = ring[j][1];
    if ((zi > pz) !== (zj > pz) && px < ((xj - xi) * (pz - zi)) / (zj - zi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

/**
 * Add deterministic rooftop mechanical clutter (penthouse, HVAC chillers, solar arrays)
 * directly into mainBuilder with zero collider changes and zero extra draw calls.
 * @param {any} buf
 * @param {any} bldg
 * @param {number} yTop
 * @param {any} wallCol
 * @param {any} trimCol
 * @param {boolean} isSproul
 */
function appendRooftopClutter(buf, bldg, yTop, wallCol, trimCol, isSproul) {
  if (bldg.pitched || bldg.height < 7.2 || bldg.campusId === 1321) return;
  const w = bldg.aabb.maxX - bldg.aabb.minX;
  const d = bldg.aabb.maxZ - bldg.aabb.minZ;
  if (w < 14 || d < 14) return;

  /** @type {number[][]} */
  const pts = bldg.footprint;
  /** @type {number[][][]} */
  const holes = bldg.holes || [];

  /**
   * @param {number} rx
   * @param {number} rz
   * @param {number} [margin]
   * @returns {boolean}
   */
  function isSafeRoofSpot(rx, rz, margin = 3.2) {
    if (!pointInRing(rx, rz, pts)) return false;
    for (let hi = 0; hi < holes.length; hi++) {
      if (pointInRing(rx, rz, holes[hi])) return false;
    }
    const mSq = margin * margin;
    for (let i = 0; i < pts.length; i++) {
      const [ax, az] = pts[i];
      const [bx, bz] = pts[(i + 1) % pts.length];
      if (distSqToSegment2D(rx, rz, ax, az, bx, bz) < mSq) return false;
    }
    for (let hi = 0; hi < holes.length; hi++) {
      const ring = holes[hi];
      for (let i = 0; i < ring.length; i++) {
        const [ax, az] = ring[i];
        const [bx, bz] = ring[(i + 1) % ring.length];
        if (distSqToSegment2D(rx, rz, ax, az, bx, bz) < mSq) return false;
      }
    }
    for (let s = 0; s < SKYDECK_ZONES.length; s++) {
      const dx = rx - SKYDECK_ZONES[s][0];
      const dz = rz - SKYDECK_ZONES[s][1];
      if (dx * dx + dz * dz < 6.5 * 6.5) return false;
    }
    return true;
  }

  const hvRoof = hashVal(bldg.cx, bldg.cz);
  /** @type {Array<[number, number]>} */
  const placed = [];
  /**
   * @param {number} rx
   * @param {number} rz
   * @param {number} [minGap]
   * @returns {boolean}
   */
  const isClearOfPlaced = (rx, rz, minGap = 3.4) =>
    placed.every(([px, pz]) => (rx - px) * (rx - px) + (rz - pz) * (rz - pz) >= minGap * minGap);

  if (!isSproul) {
    /** @type {Array<[number, number]>} */
    const phOffsets = [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]];
    for (let i = 0; i < phOffsets.length; i++) {
      const px = bldg.cx + phOffsets[i][0];
      const pz = bldg.cz + phOffsets[i][1];
      if (!isSafeRoofSpot(px, pz, 3.2)) continue;
      const cPenthouse = wallCol.clone().lerp(trimCol, 0.25);
      appendBox(buf, px, yTop + 0.9, pz, 2.8, 1.8, 2.4, cPenthouse);
      appendBox(buf, px, yTop + 1.78, pz, 2.94, 0.14, 2.54, trimCol);
      appendBox(buf, px + 0.55, yTop + 2.0, pz - 0.35, 0.9, 0.4, 0.9, trimCol);
      placed.push([px, pz]);
      break;
    }
  }

  const cHvac = new THREE.Color(0x7c848d);
  const cFan = new THREE.Color(0x2a3038);
  const sxSign = hvRoof > 0.5 ? 1 : -1;
  const szSign = hvRoof > 0.25 && hvRoof < 0.75 ? -1 : 1;
  const hvacTarget = hvRoof > 0.35 ? 2 : 1;
  /** @type {Array<[number, number]>} */
  const hvacCandidates = [
    [w * 0.22 * sxSign, d * 0.18 * szSign],
    [-w * 0.22 * sxSign, -d * 0.18 * szSign],
    [w * 0.2 * sxSign, -d * 0.2 * szSign],
    [-w * 0.2 * sxSign, d * 0.2 * szSign],
    [4.2 * sxSign, 0],
    [0, 4.2 * szSign],
    [-4.2 * sxSign, 0],
    [0, -4.2 * szSign],
  ];
  let hvacCount = 0;
  for (let i = 0; i < hvacCandidates.length && hvacCount < hvacTarget; i++) {
    const hx = bldg.cx + hvacCandidates[i][0];
    const hz = bldg.cz + hvacCandidates[i][1];
    if (!isSafeRoofSpot(hx, hz, 3.2) || !isClearOfPlaced(hx, hz, 3.5)) continue;
    appendBox(buf, hx, yTop + 0.475, hz, 1.9, 0.95, 1.4, cHvac);
    appendBox(buf, hx, yTop + 1.02, hz, 1.1, 0.14, 1.1, cFan);
    placed.push([hx, hz]);
    hvacCount++;
  }

  if (bldg.height >= 9 && hvRoof > 0.42) {
    const cSolar = new THREE.Color(0x1b3352);
    const panelCount = w >= 22 ? 3 : 2;
    const rowZs = [bldg.cz - d * 0.22 * szSign, bldg.cz + d * 0.22 * szSign, bldg.cz];
    for (let r = 0; r < rowZs.length; r++) {
      const rz = rowZs[r];
      /** @type {number[]} */
      const validXs = [];
      for (let p = 0; p < panelCount; p++) {
        const sx = bldg.cx + (p - (panelCount - 1) * 0.5) * 2.9;
        if (isSafeRoofSpot(sx, rz, 3.2) && isClearOfPlaced(sx, rz, 3.1)) {
          validXs.push(sx);
        }
      }
      if (validXs.length >= 2) {
        for (let p = 0; p < validXs.length; p++) {
          const sx = validXs[p];
          appendBox(buf, sx - 0.85, yTop + 0.14, rz, 0.12, 0.28, 1.15, cFan);
          appendBox(buf, sx + 0.85, yTop + 0.14, rz, 0.12, 0.28, 1.15, cFan);
          appendBox(buf, sx, yTop + 0.34, rz, 2.5, 0.14, 1.4, cSolar);
        }
        break;
      }
    }
  }
}

const asContour = (ring) => ring.map(([x, z]) => new THREE.Vector2(x, z));
const hipMid = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const hipLen = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Extrude one building into main building builder + optional window strip builder + silhouette builder */
const engineeringPalettes={
  618:{wall:0xe0daca,trim:0xf5f1e7,roof:0xb7afa0},
  777:{wall:0xb8b3a7,trim:0xd3cbbd,roof:0x958f85},
  1063:{wall:0xd2bfab,trim:0xe6d7c4,roof:0xaba69b},
  1128:{wall:0x849998,trim:0xcacac3,roof:0xb9b6ae},
};

function appendBuildingGeometry(bldg, baseY, mainBuilder, winBuilder, silBuilder, facesStreet, glassBuilder) {
  const pts = bldg.footprint;
  const n = pts.length;
  const modelBeam=(x,z,nx,nz,w,h,d,y,out,color)=>
    facadeBeam(mainBuilder,x,z,nx,nz,w,h,d,y,out,new THREE.Color(color));
  function modelFace(a,b,c,color) {
    const vertices=[a,b,c].map(v=>new THREE.Vector3(...v));
    const normal=new THREE.Triangle(...vertices).getNormal(new THREE.Vector3());
    const rgb=new THREE.Color(color).toArray();
    for(let side=0;side<2;side++){
      for(const point of vertices){
        mainBuilder.idx.push(mainBuilder.pos.length/3);
        mainBuilder.pos.push(...point.toArray());
        mainBuilder.norm.push(...normal.toArray());
        mainBuilder.col.push(...rgb);
      }
      normal.negate();
      vertices.reverse();
    }
  }
  const custom=bagginsEnd(bldg,baseY,modelBeam,modelFace)||cottage(bldg,baseY,modelBeam,modelFace)||waterside(bldg,baseY,modelBeam,modelFace)||walkerModel(bldg,baseY,modelBeam,modelFace)||parking(bldg,baseY,modelBeam)||latitude(bldg,baseY,modelBeam,modelFace);
  engineering(bldg,baseY,modelBeam);
  const h = bldg.height;
  const y0 = baseY - 0.4; // Sink slightly below terrain so sloped edges never float
  const yTop = baseY + h;

  const id=bldg.campusId;
  const chemistry=id===579 || id===580;
  const mondavi=id===1125, museum=id===1321, social=id>=1079 && id<=1082;
  if(social) {
    appendDeathStar(bldg, mainBuilder, winBuilder, silBuilder, modelBeam);
    return;
  }
  const hall=hallFinishes[id];
  if(hall) dressHall(bldg,baseY,modelBeam,modelFace);
  const sproul=id===446, mrak=id===474, scc=id===1256, tlc=id===1407;
  const hickey=id===232 || id===231, northSouth=id===208 || id===209;
  const hart=id===182, wellman=id===627, walker=id===179, kemper=id===1063, arc=id===1175;
  const surveyedPal = id != null ? CAMPUS_FACADE_PALETTES[id] : undefined;
  const downtown=!id && bldg.cx>410 && bldg.cx<1000 && bldg.cz>-615 && bldg.cz<-85;
  const shop=storefronts[Math.floor(hashVal(bldg.cz,bldg.cx)*storefronts.length)];
  let pal=mondavi ? {wall:0xd9b588,roof:0x86827c,trim:0xf1efe9} : getStylePalette(bldg.style);
  if(sproul || mrak) pal={wall:0xc9c4b8,roof:0x7e7b74,trim:0xeae5da};
  else if(scc) pal={wall:0xd2c4aa,roof:0x6d6860,trim:0xb85838};
  else if(tlc) pal={wall:0x839398,roof:0x596268,trim:0xc49560};
  else if(northSouth || walker) pal={wall:0xd9ceb8,roof:0x736355,trim:0xf4efe4};
  else if(hart) pal={wall:0xe4d4b6,roof:0x96513a,trim:0xf3ead8};
  else if(wellman) pal={wall:0xb55d42,roof:0x665e59,trim:0xd8d2c6};
  else if(hickey) pal={wall:0xd2c8b6,roof:0x6d6962,trim:0xf0eadc};
  else if(kemper) pal={wall:0x8c98a1,roof:0x4b535c,trim:0x022851};
  else if(arc) pal={wall:0xc8cfd4,roof:0x435160,trim:0xd99b26};
  else if(surveyedPal) pal=surveyedPal;
  if(downtown) {
    pal=shop;
    if(bldg.name==='Pence Gallery') pal={...shop,wall:0x9ca4a4};
    if(bldg.name==='Old City Hall') pal=storefronts[1];
    if(bldg.name==='Varsity Theatre') pal={wall:0xefe6d5,roof:0x4b525c,trim:0x183059};
    if(bldg.name==='Hallmark Inn at UC Davis') pal={wall:0xe6dac6,roof:0x4f5864,trim:0xf7f3eb};
  }
  if(bldg.name==='Quad Parking Structure' || bldg.name==='Gateway Parking Structure') {
    pal={wall:0xbec0ba,roof:0x6c7075,trim:0x8d4532};
  }
  const dorm=residencePalette(id);
  const study=bldg.study;
  const housing=housingProfile(id);
  const glassPane=(x,z,nx,nz,w,height,d,y)=>
    facadeBeam(glassBuilder,x,z,nx,nz,w,height,d,y,0,new THREE.Color(0x91c5ce));
  if(housing){
    housingGrounds(bldg,baseY,modelBeam);
    if(study) apartmentInterior(study,housing,baseY,modelBeam,glassPane);
  }else if(study) furnishStudy(study,baseY,modelBeam,glassPane);
  if(dorm) decorateResidence(bldg,baseY,modelBeam);
  const profile=id && !custom && !hall && !housing && !dorm && !engineeringPalettes[id] &&
    !surveyedPal && !chemistry && !mondavi && !museum && !mrak && !hickey && !northSouth &&
    !hart && !wellman && !standaloneCampusModels.has(id) ? facadeProfile(bldg,pal) : null;
  pal=profile??housing??hall??dorm??engineeringPalettes[id]??pal;
  if(chemistry) pal={wall:0xd8d5cf,trim:0xfffdf3,roof:0x958d80};
  if(mondavi){
    // The fly tower rises above the sandstone auditorium on the west side.
    modelBeam(3,840,.217,.976,27,12.1,35,baseY+27.7,0,0xc69d75);
    modelBeam(3,840,.217,.976,27.5,.34,35.5,baseY+33.8,0,0x817969);
    for(const sign of [-1,1]){
      for(let i=0;i<5;i++) modelBeam(3,840,.217,.976,27.1,.08,.13,baseY+22.6+i*2.35,sign*17.52,0xe7c6a5);
    }
  }
  if(museum) museumCanopy(mainBuilder,bldg.aabb,yTop,pts);
  if(sproul) {
    const phW=Math.min(10, (bldg.aabb.maxX-bldg.aabb.minX)*0.42);
    const phD=Math.min(8, (bldg.aabb.maxZ-bldg.aabb.minZ)*0.42);
    appendBox(mainBuilder, bldg.cx, yTop+1.1, bldg.cz, phW, 2.2, phD, new THREE.Color(0x9a968e));
  }
  const jitter = (hashVal(bldg.cx, bldg.cz) - 0.5) * 0.08;
  const wallCol = new THREE.Color(pal.wall).offsetHSL(0, jitter * 0.4, jitter);
  const roofCol = new THREE.Color(bldg.pitched && profile?.kind!=='greenhouse' && profile?.kind!=='timber' ? 0x92553c : pal.roof).offsetHSL(0, 0, jitter * 0.5);
  const trimCol = new THREE.Color(pal.trim);
  const silCol = new THREE.Color(pal.wall).lerp(new THREE.Color(P.deathStarConcrete), 0.45);
  const winCol = new THREE.Color(0xffe1a6);

  // 1. Extrude walls, roof parapet trim, and window strips
  const trimH = Math.min(0.45, h * 0.09);
  const floors = bldg.levels || Math.max(1, Math.floor((h - 1.2) / 3.4));

  // Prefer the documented southern fronts, otherwise estimate by wall length.
  let front=-1, longest=5;
  if(id && !engineeringPalettes[id] && (profile || h>=4)) pts.forEach(([x,z],i)=>{
    const [u,v]=pts[(i+1)%n], len=Math.hypot(u-x,v-z);
    const score=(id===586 || id===1112) && x-u>len*.85 ? len*3 : len;
    if(score>longest){longest=score;front=i;}
  });
  for (let i = 0; i < n; i++) {
    const [x0, z0] = pts[i];
    const [x1, z1] = pts[(i + 1) % n];
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    if (len < 0.2) continue;

    const nx = dz / len;
    const nz = -dx / len;

    // Slight directional shading baked into vertex color for extra architectural pop
    const shade = 0.92 + 0.08 * (nx * 0.6 + nz * 0.4);
    const shadedWall = wallCol.clone().multiplyScalar(shade);

    if(bldg.lobby?.edges.has(i)) continue;
    const entry=chemistry && chemOpening(id,(x0+x1)/2,(z0+z1)/2);
    if(entry){
      const [x,z]=chemWorld(entry[0],entry[1]);
      const t=((x-x0)*dx+(z-z0)*dz)/len,half=entry[2]/2;
      const at=p=>[x0+p*dx/len,z0+p*dz/len];
      const [a,b]=at(t-half),[u,v]=at(t+half);
      appendWallQuad(mainBuilder,x0,z0,a,b,y0,yTop,nx,nz,shadedWall);
      appendWallQuad(mainBuilder,u,v,x1,z1,y0,yTop,nx,nz,shadedWall);
      appendWallQuad(mainBuilder,a,b,u,v,baseY+4.3,yTop,nx,nz,shadedWall);
      continue;
    }
    // Main wall quad
    const lobby=study?.i===i;
    if(lobby){
      const half=study.half??4;
      const [a,b]=study.point(-half,0),[c,d]=study.point(half,0);
      appendWallQuad(mainBuilder,x0,z0,a,b,y0,yTop-trimH,nx,nz,shadedWall);
      appendWallQuad(mainBuilder,c,d,x1,z1,y0,yTop-trimH,nx,nz,shadedWall);
      appendWallQuad(mainBuilder,a,b,c,d,baseY+3.16,yTop-trimH,nx,nz,shadedWall);
    }else if(!custom) appendWallQuad(mainBuilder, x0, z0, x1, z1, y0, yTop - trimH, nx, nz, shadedWall);
    // Crisp roof cornice / trim band
    if(!custom) appendWallQuad(mainBuilder, x0, z0, x1, z1, yTop - trimH, yTop, nx, nz, trimCol);

    // Silhouette simplified wall
    if (silBuilder) {
      appendWallQuad(silBuilder, x0, z0, x1, z1, y0, yTop, nx, nz, silCol);
    }

    if(custom || hall || bldg.name==='Davis Commons') continue;
    const mx=(x0+x1)/2,mz=(z0+z1)/2;
    if(housing||profile){
      const face=(s,w,lo,hi,out,color)=>{
        const x=mx+nx*out-nz*s,z=mz+nz*out+nx*s;
        appendWallQuad(color===null?winBuilder:mainBuilder,x+nz*w/2,z-nx*w/2,x-nz*w/2,z+nx*w/2,
          baseY+lo,baseY+hi,nx,nz,color===null?winCol:new THREE.Color(color));
      };
      const beam=(s,w,height,d,y,out,color)=>modelBeam(mx-nz*s,mz+nx*s,nx,nz,w,height,d,baseY+y,out,color);
      if(housing) housingWall(bldg,housing,i,len,face,beam);
      else campusWall(bldg,profile,len,i===front,face,beam);
      continue;
    }
    const story=(h-trimH)/floors;
    if(mondavi && len>13 && nz<-.6){
      const bays=Math.floor(len/7);
      for(let j=0;j<bays;j++){
        const t=len*((j+.5)/bays-.5);
        const panel=(w,height,d,y,out,c)=>modelBeam(mx-nz*t,mz+nx*t,nx,nz,w,height,d,baseY+y,out,c);
        panel(1.83,11,.27,11,.15,0x34434a);
        for(let r=0;r<16;r++) panel(1.9,.09,.31,6+r*.65,.33,0x999489);
        panel(len/bays-.17,3.46,.28,1.73,.12,0x476368);
      }
    }
    if(id && len>=5) {
      const beam=(w,height,d,y,out,col)=>facadeBeam(mainBuilder,mx,mz,nx,nz,w,height,d,baseY+y,out,col);
      if(chemistry){
        const bays=Math.max(1,Math.round(len/1.52));
        for(let j=0;j<=bays;j++){
          const offset=len*(j/bays-.5),start=j%3?story:0;
          facadeBeam(mainBuilder,mx-nz*offset,mz+nx*offset,nx,nz,.23,h-start,.86,
            baseY+(h+start)/2,.36,trimCol);
        }
      }
      if(chemistry || mondavi || sproul || mrak || scc || tlc || (i===front && floors>1)) {
        for(let f=1;f<floors;f++) {
          const dOut=(sproul || mrak) ? 0.34 : scc ? 0.32 : 0.48;
          beam(len, scc ? 0.22 : 0.25, dOut, f*story, scc ? 0.14 : 0.12, trimCol);
        }
      }
      if((sproul || mrak || wellman || kemper) && len>=7) {
        const pitch=sproul ? 3.2 : mrak ? 3.6 : 4.2;
        const finCount=Math.min(12, Math.max(2, Math.floor((len-1.6)/pitch)));
        const finCol=kemper ? new THREE.Color(0x3a434c) : trimCol;
        for(let k=0;k<=finCount;k++) {
          const s=(k/finCount-0.5)*(len-1.2);
          facadeBeam(mainBuilder, mx-nz*s, mz+nx*s, nx, nz, mrak ? 0.32 : 0.22, h-trimH-0.4, 0.28, baseY+(h-trimH)*0.5, 0.14, finCol);
        }
        if(mrak) beam(len+0.2, 0.48, 0.34, h-0.22, 0.17, trimCol);
      }
      if((northSouth || walker || hart) && len>=6) {
        const bayCount=Math.min(8, Math.max(2, Math.floor(len/4.8)));
        for(let k=0;k<=bayCount;k++) {
          const s=(k/bayCount-0.5)*(len-0.8);
          facadeBeam(mainBuilder, mx-nz*s, mz+nx*s, nx, nz, 0.28, h-0.25, 0.2, baseY+h*0.5, 0.1, trimCol);
        }
      }
      if((hickey || arc) && len>=6) {
        for(let f=1;f<=floors;f++) {
          beam(len, 0.16, 0.24, Math.min(h-0.2, f*story), 0.11, trimCol);
        }
      }
      if(tlc && len>=6) {
        beam(len, 0.28, 0.28, h-trimH-0.14, 0.14, trimCol);
      }
      if(surveyedPal && len>=7) {
        if(surveyedPal.mode==='pilaster' || surveyedPal.mode==='both') {
          const pitch=id===418 ? 3.4 : 4.2;
          const finCount=Math.min(10, Math.max(2, Math.floor((len-1.4)/pitch)));
          for(let k=0;k<=finCount;k++) {
            const s=(k/finCount-0.5)*(len-1.0);
            facadeBeam(mainBuilder, mx-nz*s, mz+nx*s, nx, nz, 0.24, h-trimH-0.35, 0.24, baseY+(h-trimH)*0.5, 0.12, trimCol);
          }
        }
        if(surveyedPal.mode==='cornice' || surveyedPal.mode==='both') {
          if(!(i===front && floors>1)) {
            for(let f=1;f<floors;f++) {
              beam(len, 0.18, 0.26, f*story, 0.12, trimCol);
            }
          }
          beam(len, 0.24, 0.28, h-trimH-0.12, 0.14, trimCol);
        }
      }
      if(i===front && !study) {
        const frame=new THREE.Color(0x334448);
        const doorH=Math.min(2.8,story*.86);
        beam(3.5,doorH,.2,doorH/2,.11,frame);
        for(const dir of [-1,1]) {
          const shift=dir*.81;
          facadeBeam(mainBuilder,mx-nz*shift,mz+nx*shift,nx,nz,1.48,doorH-.3,.06,
            baseY+doorH/2,.22,new THREE.Color(0x62828a));
        }
        const awning=mondavi?Math.min(30,len):Math.min(6,len);
        beam(awning,.25,mondavi?7:1.7,mondavi?8:doorH+.18,mondavi?3.45:.8,trimCol);
      }
    }

    const retail=downtown && len>=5 && story>=2.8 && facesStreet(mx,mz,nx,nz);
    if(retail) shopFront(mainBuilder,winBuilder,mx,mz,nx,nz,len,baseY,story,bldg,pal,trimCol);
    // Window strip bands (offset 0.08m outward to prevent z-fighting)
    if (winBuilder && len >= 3.2) {
      const margin = Math.min(1.1, len * 0.14);
      const t0 = margin / len;
      const t1 = 1 - t0;
      const wx0 = x0 + dx * t0 + nx * 0.08;
      const wz0 = z0 + dz * t0 + nz * 0.08;
      const wx1 = x0 + dx * t1 + nx * 0.08;
      const wz1 = z0 + dz * t1 + nz * 0.08;

      for (let fl = retail || lobby ? 1 : 0; fl < floors; fl++) {
        const glass=mondavi ? nz>.35 || nx>.55 : chemistry || museum || bldg.style==='glass';
        if(mondavi && !glass) continue;
        const wy0=baseY+(fl+(glass ? .09:.31))*story;
        const wy1=baseY+(fl+(glass ? .94:.79))*story;
        const bays=Math.max(1,Math.floor(len/(glass?2.4:bldg.style==='industrial'?12:4)));
        const gap=glass ? .03:bldg.style==='dorm' ? .48:.24;
        for(let j=0;j<bays;j++) {
          const a=(j+gap*.5)/bays, b=(j+1-gap*.5)/bays;
          if(fl===0 && i===front && a<.5+1.7/(len-2*margin) && b>.5-1.7/(len-2*margin)) continue;
          appendWallQuad(winBuilder,wx0+(wx1-wx0)*a,wz0+(wz1-wz0)*a,
            wx0+(wx1-wx0)*b,wz0+(wz1-wz0)*b,wy0,wy1,nx,nz,winCol);
        }
      }
    }
  }

  // 2. Triangulate flat roof cap (handles both convex and concave OSM polygons)
  const outer=asContour(pts), inner=bldg.holes.map(asContour);
  if(!custom) for(const ring of bldg.holes) ring.forEach(([x,z],i)=>{
    const [u,v]=ring[(i+1)%ring.length], len=Math.hypot(u-x,v-z);
    if(len) appendWallQuad(mainBuilder,x,z,u,v,y0,yTop,(v-z)/len,(x-u)/len,wallCol);
  });
  const tris=THREE.ShapeUtils.triangulateShape(outer,inner);
  const roof=outer.concat(...inner).map(v=>[v.x,v.y]);

  function addRoofCap(targetBuilder, col) {
    const baseIdx = targetBuilder.pos.length / 3;
    for (let i = 0; i < roof.length; i++) {
      targetBuilder.pos.push(roof[i][0], yTop, roof[i][1]);
      targetBuilder.norm.push(0, 1, 0);
      targetBuilder.col.push(col.r, col.g, col.b);
    }
    for (let t = 0; t < tris.length; t++) {
      const [ia, second, third] = tris[t];
      let ib = second, ic = third;
      const ax = roof[ia][0], az = roof[ia][1];
      const bx = roof[ib][0], bz = roof[ib][1];
      const cx = roof[ic][0], cz = roof[ic][1];
      // Ensure +Y upward normal: (B-A) x (C-A) has y = (bz-az)*(cx-ax) - (bx-ax)*(cz-az)
      const ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
      if (ny < 0) {
        const tmp = ib;
        ib = ic;
        ic = tmp;
      }
      targetBuilder.idx.push(baseIdx + ia, baseIdx + ib, baseIdx + ic);
    }
  }

  // A low hipped roof over rectangular sheds and halls from the photo survey.
  if (!custom && bldg.pitched && n===4 && !inner.length) {
    const [a,b,c,d]=hipLen(pts[0],pts[1])>hipLen(pts[1],pts[2]) ? pts : pts.slice(1).concat([pts[0]]);
    const left=hipMid(a,d,.5),right=hipMid(b,c,.5);
    const peak=Math.min(3,hipLen(a,d)*.22);
    const e=hipMid(left,right,.15),f=hipMid(left,right,.85);
    for(const face of [[a,e,b],[b,e,f],[b,f,c],[c,f,d],[d,f,e],[d,e,a]]) {
      const v=face.map(p=>new THREE.Vector3(p[0],yTop+(p===e||p===f?peak:0),p[1]));
      const normal=new THREE.Triangle(...v).getNormal(new THREE.Vector3());
      if(normal.y<0){normal.negate();v.reverse();}
      for(const point of v) {
        mainBuilder.idx.push(mainBuilder.pos.length/3);
        mainBuilder.pos.push(...point.toArray());
        mainBuilder.norm.push(...normal.toArray());
        mainBuilder.col.push(...roofCol.toArray());
      }
    }
  } else if(!custom) addRoofCap(mainBuilder, roofCol);
  if (!custom && !hall && !housing && !engineeringPalettes[id] && (!profile || profile.kind==="grid")) appendRooftopClutter(mainBuilder,bldg,yTop,wallCol,trimCol,sproul);
  if (silBuilder) {
    addRoofCap(silBuilder, silCol);
  }
}

/** Lightweight outer-shell silhouette extrusion for distant chunks */
function appendBuildingSilhouette(bldg, baseY, silBuilder) {
  const pts = bldg.footprint;
  const n = pts.length;
  if (n < 3) return;
  const y0 = baseY - 0.4;
  const yTop = baseY + bldg.height;
  const pal = getStylePalette(bldg.style);
  const silCol = new THREE.Color(pal.wall).lerp(new THREE.Color(P.deathStarConcrete), 0.45);
  for (let i = 0; i < n; i++) {
    const [x0, z0] = pts[i];
    const [x1, z1] = pts[(i + 1) % n];
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    if (len < 0.2) continue;
    appendWallQuad(silBuilder, x0, z0, x1, z1, y0, yTop, dz / len, -dx / len, silCol);
  }
  const outer = asContour(pts);
  const inner = bldg.holes.map(asContour);
  const tris = THREE.ShapeUtils.triangulateShape(outer, inner);
  const roof = outer.concat(...inner).map((v) => [v.x, v.y]);
  const baseIdx = silBuilder.pos.length / 3;
  for (let i = 0; i < roof.length; i++) {
    silBuilder.pos.push(roof[i][0], yTop, roof[i][1]);
    silBuilder.norm.push(0, 1, 0);
    silBuilder.col.push(silCol.r, silCol.g, silCol.b);
  }
  for (let t = 0; t < tris.length; t++) {
    const [ia, second, third] = tris[t];
    let ib = second;
    let ic = third;
    const ax = roof[ia][0], az = roof[ia][1];
    const bx = roof[ib][0], bz = roof[ib][1];
    const cx = roof[ic][0], cz = roof[ic][1];
    const ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
    if (ny < 0) {
      const tmp = ib;
      ib = ic;
      ic = tmp;
    }
    silBuilder.idx.push(baseIdx + ia, baseIdx + ib, baseIdx + ic);
  }
}

/** Append a ribbon polyline onto a geometry builder, conforming smoothly to terrain height */
function appendRibbonPolyline(b, rawPts, width, yOffset, color, getGroundHeight, lateral = 0) {
  if (!Array.isArray(rawPts) || rawPts.length < 2) return;

  const pts=subdivide(rawPts);
  if (pts.length < 2) return;

  const baseIdx = b.pos.length / 3;
  const edges=ribbonEdges(pts,width,lateral);
  for (let i = 0; i < pts.length; i++) {
    const [[lx,lz],[rxp,rzp]]=edges[i];
    const yl = (getGroundHeight ? getGroundHeight(lx, lz) : 0) + yOffset;
    const yr = (getGroundHeight ? getGroundHeight(rxp, rzp) : 0) + yOffset;

    b.pos.push(lx, yl, lz, rxp, yr, rzp);
    b.norm.push(0, 1, 0, 0, 1, 0);
    b.col.push(color.r, color.g, color.b, color.r, color.g, color.b);

    if (i < pts.length - 1) {
      const a = baseIdx + i * 2;
      const c = a + 1;
      const d = a + 2;
      const e = a + 3;
      b.idx.push(a, c, d, c, e, d);
    }
  }
}

/** Append an annular ring (for Silo bike roundabouts) */
function appendRing(b, cx, cz, innerR, outerR, segments, yOffset, color, getGroundHeight) {
  const base = b.pos.length / 3;
  const cy = (getGroundHeight ? getGroundHeight(cx, cz) : 0) + yOffset;

  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    b.pos.push(cx + ca * innerR, cy, cz + sa * innerR);
    b.pos.push(cx + ca * outerR, cy, cz + sa * outerR);
    b.norm.push(0, 1, 0, 0, 1, 0);
    b.col.push(color.r, color.g, color.b, color.r, color.g, color.b);

    if (i < segments) {
      const k = base + i * 2;
      b.idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
    }
  }
}

/** Generate clean fallback Davis corridor data if davis_chunks.json is missing or empty */
function createFallbackCorridorData() {
  const mu = latLonToWorld(CAMPUS_LANDMARKS.MU_SPAWN.lat, CAMPUS_LANDMARKS.MU_SPAWN.lon);
  const shields = latLonToWorld(CAMPUS_LANDMARKS.SHIELDS_LIBRARY.lat, CAMPUS_LANDMARKS.SHIELDS_LIBRARY.lon);
  const ds = latLonToWorld(CAMPUS_LANDMARKS.DEATH_STAR.lat, CAMPUS_LANDMARKS.DEATH_STAR.lon);
  const silo = latLonToWorld(CAMPUS_LANDMARKS.SILO_CASINO.lat, CAMPUS_LANDMARKS.SILO_CASINO.lon);
  const tercero = latLonToWorld(CAMPUS_LANDMARKS.TERCERO_COWS.lat, CAMPUS_LANDMARKS.TERCERO_COWS.lon);
  const crazy = latLonToWorld(PARODY_TARGETS.CRAZY_DEEDS.lat, PARODY_TARGETS.CRAZY_DEEDS.lon);
  const depot = latLonToWorld(CAMPUS_LANDMARKS.AMTRAK_DEPOT.lat, CAMPUS_LANDMARKS.AMTRAK_DEPOT.lon);

  const roads = [
    { name: 'Russell Blvd', type: 'primary', width: 12, points: [[-950, -140], [0, -140], [600, -140], [1150, -140]] },
    { name: '3rd Street', type: 'secondary', width: 10, points: [[340, -240], [720, -240], [980, -240], [1120, -240]] },
    { name: '2nd Street', type: 'secondary', width: 10, points: [[340, -120], [720, -120], [980, -120], [depot.x, depot.z]] },
    { name: 'G Street', type: 'secondary', width: 10, points: [[crazy.x - 14, -460], [crazy.x - 14, -245], [crazy.x - 14, -60]] },
    { name: 'A Street', type: 'secondary', width: 10, points: [[420, -400], [420, 260]] },
    { name: 'Hutchison Dr', type: 'bike', width: 5, points: [[tercero.x, 260], [silo.x, 260], [0, 260], [420, 260]] },
    { name: 'California Ave Bikeway', type: 'bike', width: 4.5, points: [[silo.x, -120], [silo.x, silo.z], [silo.x, 540]] },
    { name: 'Quad Bike Spine', type: 'bike', width: 4.5, points: [[mu.x, -120], [mu.x, shields.z], [mu.x, 540]] },
    { name: 'East Campus Bike Path', type: 'bike', width: 4, points: [[ds.x, -120], [ds.x, 240], [ds.x, 540]] },
    { name: 'Tercero Dairy Lane', type: 'bike', width: 4, points: [[silo.x, silo.z], [-520, 480], [tercero.x, tercero.z]] },
    { name: 'Amtrak Capitol Corridor', type: 'rail', width: 3.4, points: DAVIS_RAIL },
  ];

  const roundabouts = [
    { x: silo.x, z: silo.z - 36, innerRadius: 5.5, outerRadius: 11.5 },
    { x: -120, z: 260, innerRadius: 4.5, outerRadius: 9.5 },
  ];

  // Representative campus & downtown filler blocks (avoiding landmark spots)
  const sampleBuildings = [
    { x: -75, z: -55, w: 32, d: 22, h: 12, style: 'stucco' },
    { x: 75, z: -55, w: 28, d: 24, h: 11, style: 'stucco' },
    { x: -115, z: 110, w: 36, d: 20, h: 13, style: 'concrete' },
    { x: 110, z: 195, w: 34, d: 24, h: 14, style: 'concrete' },
    { x: -460, z: 360, w: 42, d: 18, h: 14, style: 'dorm' },
    { x: -530, z: 420, w: 42, d: 18, h: 14, style: 'dorm' },
    { x: -610, z: 360, w: 40, d: 18, h: 13, style: 'dorm' },
    { x: 560, z: -200, w: 26, d: 22, h: 10, style: 'brick' },
    { x: 650, z: -195, w: 28, d: 20, h: 9, style: 'downtown' },
    { x: 750, z: -200, w: 30, d: 22, h: 10, style: 'brick' },
    { x: 840, z: -185, w: 24, d: 20, h: 9, style: 'downtown' },
    { x: 840, z: -310, w: 24, d: 22, h: 10, style: 'brick' },
    { x: 945, z: -315, w: 26, d: 20, h: 9, style: 'downtown' },
    { x: 760, z: -315, w: 28, d: 22, h: 11, style: 'brick' },
  ];

  const chunks = {};
  for (const b of sampleBuildings) {
    const cx = Math.floor(b.x / CHUNK_SIZE);
    const cz = Math.floor(b.z / CHUNK_SIZE);
    const key = `${cx},${cz}`;
    if (!chunks[key]) chunks[key] = { cx, cz, buildings: [], trees: [], streetlamps: [] };
    chunks[key].buildings.push(b);
  }

  return { chunkSizeMeters: CHUNK_SIZE, chunks, roads, roundabouts };
}

function overlapsAnyRamp(box) {
  for (let i = 0; i < RAMP_CLEAR_ZONES.length; i++) {
    if (aabbOverlaps(box, RAMP_CLEAR_ZONES[i], 0)) return true;
  }
  return false;
}

/** @param {any} rec */
function evictChunkFull(rec) {
  if (!rec || !rec.fullBuilt) return;
  rec.fullBuilt = false;
  rec.fullGroup.visible = false;
  for (let i = rec.fullGroup.children.length - 1; i >= 0; i--) {
    const obj = rec.fullGroup.children[i];
    if (obj.isMesh && obj.geometry) obj.geometry.dispose();
  }
  while (rec.fullGroup.children.length > 0) {
    rec.fullGroup.children.pop();
  }
  rec.mainMesh = null;
  rec.treeMesh = null;
  rec.drawCalls = 0;
}

export function createChunkManager(scene, terrain, lighting) {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'DavisWorldChunks';
  scene.add(rootGroup);

  const roadsGroup = new THREE.Group();
  roadsGroup.name = 'DavisCorridorRoads';
  rootGroup.add(roadsGroup);

  // Shared materials across all chunks to minimize state switches & register cleanly with lighting
  const buildingMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.86,
    metalness: 0.04,
  });

  const windowMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x436575),
    emissive: new THREE.Color(0xffd28a),
    emissiveIntensity: 0,
    roughness: 0.25,
    metalness: 0.35,
  });
  lighting?.registerWindowMaterial?.(windowMat, 'window');

  const glassMat=new THREE.MeshStandardMaterial({
    vertexColors:true,transparent:true,opacity:.35,roughness:.15,depthWrite:false,
  });
  const treeMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.9,
    metalness: 0.0,
  });

  const poleBulbEmissiveMap = createPoleBulbEmissiveMap();
  poleBulbEmissiveMap.anisotropy = 4;
  const streetlampMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    emissive: new THREE.Color(0xffaa4c),
    emissiveMap: poleBulbEmissiveMap,
    emissiveIntensity: 0.2,
    roughness: 0.55,
    metalness: 0.4,
  });
  lighting?.registerWindowMaterial?.(streetlampMat, {kind:'streetlamp',scale:3.2});
  const lampHaloTex = createRadialGlowTexture();
  const lampHaloMat = new THREE.MeshBasicMaterial({
    map: lampHaloTex,
    color: 0xffbd63,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  lighting?.registerWindowMaterial?.(lampHaloMat, { kind: 'glow', scale: 0.72 });
  // Shared soft pavement glow for distant fixtures. Only nearby bulbs cast
  // dynamic light on the player, vehicles, signs and surrounding walls.
  const spill=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,
    blending:THREE.AdditiveBlending,depthWrite:false,opacity:0,fog:false});
  /** @type {Map<string, Array<{ x: number, y: number, z: number }>>} */
  const fixturesByChunk = new Map();
  const lights = Array.from({ length: 2 }, () => {
    const light = new THREE.PointLight(0xffdeaa, 0, 24, 1.65);
    light.visible = false;
    rootGroup.add(light);
    return light;
  });

  const silhouetteMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.95,
    metalness: 0.0,
  });

  const roadSurfaceMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.9,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  /** @type {Map<string, { key: string, cx: number, cz: number, buildings: any[], trees: any[], lamps: any[], fullGroup: any, fullBuilt: boolean, silMesh: any, silBuilt: boolean, mainMesh: any, treeMesh: any, colliders: Array<{minX:number,maxX:number,minZ:number,maxZ:number}>, drawCalls: number }>} */
  const chunkMap = new Map();
  let qualityTier = 'medium';
  /** @type {Map<number, any[]>} */
  const colliderGrid = new Map();
  const seenChunkCols = new Set();
  let roadSegments = [];
  let facesStreet=streetFronts([]);
  let usingFallbackData = false;
  let isCampusOnlyMode = false;
  /** @type {number} */
  let chunkSize = CHUNK_SIZE;
  let lastPlayerCx = Number.NaN;
  let lastPlayerCz = Number.NaN;
  let activeCount = 0;
  let silhouetteCount = 0;
  let totalBuildings = 0;
  let totalTrees = 0;
  /** @type {any} */
  let mergedWorldData = null;

  const getGround = (x, z) => (terrain && typeof terrain.getGroundHeight === 'function' ? terrain.getGroundHeight(x, z) : 0);

  function overlapsAnyRoadCenterline(box) {
    for (let i = 0; i < roadSegments.length; i++) {
      const pts = roadSegments[i].points;
      if (!Array.isArray(pts) || pts.length < 2) continue;
      for (let k = 0; k < pts.length - 1; k++) {
        if (segmentIntersectsAabb(pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1], box)) {
          return true;
        }
      }
    }
    return false;
  }

  /** Build merged corridor roads, green bike lanes, Silo roundabouts, and Amtrak rails */
  function buildRoadNetwork(roads, roundabouts) {
    // Clear previous roads if reload occurs
    clearRoadGroup(roadsGroup);

    const asphaltBuilder = createBuilder();
    /** @type {{pos:number[],norm:number[],col:number[],idx:number[]}} */
    const bikeBuilder = createBuilder();
    const railBuilder = createBuilder();

    const cWalk = new THREE.Color(0xc9bca6);
    const gravel=new THREE.Color(0xb8a17a);
    WEST_WALKS.forEach((path,i)=>{
      const dense=[path[0]];
      for(let j=1;j<path.length;j++){
        const [a,b]=path[j-1],[x,z]=path[j],n=Math.ceil(Math.hypot(x-a,z-b)/2);
        for(let k=1;k<=n;k++) dense.push([a+(x-a)*k/n,b+(z-b)*k/n]);
      }
      appendRibbonPolyline(asphaltBuilder,dense,i===0?3.65:2.4,.08,i===0?cWalk:gravel,getGround);
    });
    const cAsphalt = new THREE.Color(P.asphaltRoad);
    const paint=Object.fromEntries(Object.entries(pavement).map(([key,hex])=>[key,new THREE.Color(hex)]));
    const junction=junctions(roads.filter(r=>Array.isArray(r.points)));
    const stroke=(line,w,offset,color,layer)=>{
      appendRibbonPolyline(bikeBuilder,line,w,.065+.012*layer,paint[color],getGround,offset);
    };
    const cIsland = new THREE.Color(P.deathStarConcrete);
    const cBallast = new THREE.Color(0x5a554c);
    const cRailSteel = new THREE.Color(0x9ca3ad);

    const autoLampsByChunk = new Map();
    const candidateLamps = [];
    const addAutoLamp = (x, z, dirX = 1, dirZ = 0) => {
      const cx = Math.floor(x / chunkSize);
      const cz = Math.floor(z / chunkSize);
      const key = `${cx},${cz}`;
      let arr = autoLampsByChunk.get(key);
      if (!arr) {
        arr = [];
        autoLampsByChunk.set(key, arr);
      }
      arr.push({ x, z, dirX, dirZ });
    };

    if(roads.length) {
      for(const [x,z] of [[-30,-230],[-20,-184],[-8,-210],[-350,300],[-316,300],[-298,300]]) addAutoLamp(x,z);
    }
    // Fill only between matched inbound and outbound paths on the same arm.
    circleApproaches(roads,(...corners)=>{
      const base=bikeBuilder.pos.length/3;
      for(const [x,z] of corners) {
        bikeBuilder.pos.push(x,getGround(x,z)+.053,z);
        bikeBuilder.norm.push(0,1,0);
        bikeBuilder.col.push(...paint.street.toArray());
      }
      bikeBuilder.idx.push(base,base+2,base+1,base,base+3,base+2);
    },stroke);
    const normalizedRoads = [];

    for (let i = 0; i < roads.length; i++) {
      const r = roads[i];
      const rawPts = r.points || r.pts || r.coords || r.nodes;
      if (!Array.isArray(rawPts) || rawPts.length < 2) continue;

      const pts = rawPts.map((p) => (Array.isArray(p) ? [Number(p[0]), Number(p[1])] : [Number(p.x), Number(p.z)]));
      const rawType = String(r.type || r.kind || r.highway || 'road').toLowerCase();
      const isRail = rawType.includes('rail') || rawType.includes('amtrak') || rawType.includes('train');
      const isBike = !isRail && (rawType.includes('bike') || rawType.includes('cycle') || rawType.includes('path') || rawType.includes('foot'));
      const defaultW = isRail ? 3.4 : isBike ? 4.2 : (rawType.includes('primary') ? 11.5 : 8.5);
      const width = Math.max(1.2, Number(r.width || defaultW));

      // Cartography already draws the survey's pedestrian and cycle layers.
      if (rawType !== 'walk') normalizedRoads.push({
        name: r.name || '',
        kind: rawType,
        type: isRail ? 'rail' : isBike ? 'bike' : 'road',
        width,
        points: pts,
      });

      if (isRail) {
        appendRibbonPolyline(railBuilder, pts, width + 1.4, 0.055, cBallast, getGround);
        // Twin steel rails offset ±0.72m from track centerline
        const leftRail = [];
        const rightRail = [];
        for (let k = 0; k < pts.length; k++) {
          const prev = pts[Math.max(0, k - 1)];
          const next = pts[Math.min(pts.length - 1, k + 1)];
          let tx = next[0] - prev[0];
          let tz = next[1] - prev[1];
          const l = Math.hypot(tx, tz) || 1;
          tx /= l;
          tz /= l;
          const rx = -tz * 0.72;
          const rz = tx * 0.72;
          leftRail.push([pts[k][0] - rx, pts[k][1] - rz]);
          rightRail.push([pts[k][0] + rx, pts[k][1] + rz]);
        }
        appendRibbonPolyline(railBuilder, leftRail, 0.22, 0.11, cRailSteel, getGround);
        appendRibbonPolyline(railBuilder, rightRail, 0.22, 0.11, cRailSteel, getGround);
      } else if (rawType === 'walk') {
        appendRibbonPolyline(asphaltBuilder, pts, width, 0.04, cWalk, getGround);
      } else if (isBike) {
        const surface=r.bikes?.street || r.bikes?.circle || r.bikes?.oneWay ? paint.street : paint.path;
        appendRibbonPolyline(bikeBuilder,pts,width,.055,surface,getGround);
        if(r.bikes?.street) {
          for(const [x,z] of [pts[0],pts[pts.length-1]]) {
            appendRing(bikeBuilder,x,z,0,width/2,20,.054,surface,getGround);
          }
        }
      } else {
        appendRibbonPolyline(asphaltBuilder, pts, width, 0.05, cAsphalt, getGround);
      }
      // Close the wedges between separate way ends at turns and junctions.
      if(rawType==='road' || r.traffic?.bus) {
        for(const [x,z] of [pts[0],pts[pts.length-1]]) {
          appendRing(asphaltBuilder,x,z,0,roadCap(r,width,junction([x,z])),24,.049,cAsphalt,getGround);
        }
      }
      if(isBike || rawType==='road') {
        markStreet({points:pts,width,kind:isBike?'bike':'road',bikes:r.bikes},junction,stroke);
      }

      // Collect roadside lamp positions spaced ~32m along roads & bike spines
      if ((isBike && !r.bikes?.circle && !r.bikes?.oneWay) || rawType === 'road') {
        let accum = 20;
        for (let k = 0; k < pts.length - 1; k++) {
          const [x0, z0] = pts[k];
          const [x1, z1] = pts[k + 1];
          const segLen = Math.hypot(x1 - x0, z1 - z0);
          if (segLen < 1) continue;
          const nx = -(z1 - z0) / segLen;
          const nz = (x1 - x0) / segLen;
          const sideOffset = rawType === 'road' ? width * 0.5 + 1.35 : width * 0.5 + 1.15;
          while (accum <= segLen) {
            const f = accum / segLen;
            const side = (k + Math.floor(accum)) % 2 === 0 ? 1 : -1;
            candidateLamps.push({
              x: x0 + (x1 - x0) * f + nx * sideOffset * side,
              z: z0 + (z1 - z0) * f + nz * sideOffset * side,
              dirX: -nx * side,
              dirZ: -nz * side,
            });
            accum += 32;
          }
          accum -= segLen;
        }
      }
    }

    // Continental zebra crosswalks & stop bars at Downtown and Campus road intersections
    const cCrosswalk = new THREE.Color(0xe6e2d8);
    let crosswalkCount = 0;

    for (let i = 0; i < roads.length && crosswalkCount < 90; i++) {
      const r = roads[i];
      const rawPts = r.points || r.pts || r.coords || r.nodes;
      if (!Array.isArray(rawPts) || rawPts.length < 2) continue;
      const rawType = String(r.type || r.kind || r.highway || 'road').toLowerCase();
      if (rawType !== 'road') continue;
      const width = Math.max(1.2, Number(r.width || (rawType.includes('primary') ? 11.5 : 8.5)));
      if (width < 7.5) continue;

      const pts = rawPts.map((p) => (Array.isArray(p) ? [Number(p[0]), Number(p[1])] : [Number(p.x), Number(p.z)]));
      const dist = [0];
      for (let k = 1; k < pts.length; k++) {
        dist.push(dist[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
      }
      /**
       * @param {number} s
       * @returns {[number, number]}
       */
      const sampleAt = (s) => {
        let k = 1;
        while (k < pts.length - 1 && dist[k] < s) k++;
        const a = pts[k - 1];
        const b = pts[k];
        const segD = dist[k] - dist[k - 1] || 1;
        const t = Math.max(0, Math.min(1, (s - dist[k - 1]) / segD));
        return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      };

      let prevI = 0;
      let prevGap = junction(pts[0]);
      for (let k = 1; k < pts.length && crosswalkCount < 90; k++) {
        const gap = junction(pts[k]);
        if (!gap && k < pts.length - 1) continue;
        const span = dist[k] - dist[prevI];
        if (span >= 18) {
          /** @type {Array<[number, number, boolean]>} */
          const endpoints = [];
          if (prevGap > 0) endpoints.push([prevI, dist[prevI], true]);
          if (gap > 0) endpoints.push([k, dist[k], false]);

          for (let e = 0; e < endpoints.length && crosswalkCount < 90; e++) {
            const [vIdx, vDist, isStart] = endpoints[e];
            const [vx, vz] = pts[vIdx];
            if (!inCrosswalkZone(vx, vz)) continue;

            const sCenter = isStart ? vDist + 5.5 : vDist - 5.5;
            const sStop = isStart ? vDist + 7.2 : vDist - 7.2;
            const center = sampleAt(sCenter);
            const stopPt = sampleAt(sStop);
            const pA = sampleAt(sCenter - 0.5);
            const pB = sampleAt(sCenter + 0.5);
            const dx = isStart ? pB[0] - pA[0] : pA[0] - pB[0];
            const dz = isStart ? pB[1] - pA[1] : pA[1] - pB[1];
            const dl = Math.hypot(dx, dz) || 1;
            const ux = dx / dl;
            const uz = dz / dl;
            const nx = -uz;
            const nz = ux;

            const latSpan = Math.min(width * 0.34, 2.8);
            for (let sIdx = 0; sIdx < 4; sIdx++) {
              const lat = ((sIdx - 1.5) / 1.5) * latSpan;
              const x0 = center[0] - ux * 1.2 + nx * lat;
              const z0 = center[1] - uz * 1.2 + nz * lat;
              const x1 = center[0] + ux * 1.2 + nx * lat;
              const z1 = center[1] + uz * 1.2 + nz * lat;
              appendRibbonPolyline(bikeBuilder, [[x0, z0], [x1, z1]], 0.48, 0.068, cCrosswalk, getGround);
            }

            const stopSpan = Math.max(1.8, width * 0.44);
            appendRibbonPolyline(
              bikeBuilder,
              [
                [stopPt[0] - nx * 0.25, stopPt[1] - nz * 0.25],
                [stopPt[0] - nx * stopSpan, stopPt[1] - nz * stopSpan],
              ],
              0.32,
              0.068,
              cCrosswalk,
              getGround,
            );
            crosswalkCount++;
          }
        }
        prevI = k;
        prevGap = gap;
      }
    }

    const ASPHALT_CELL = 32;
    /** @type {Map<number, Array<{ x0: number, z0: number, x1: number, z1: number, rThreshSq: number }>>} */
    const asphaltGrid = new Map();
    for (let s = 0; s < normalizedRoads.length; s++) {
      const seg = normalizedRoads[s];
      if (seg.type !== 'road' && seg.type !== 'rail') continue;
      const rThresh = seg.width * 0.5 + 0.55;
      const rThreshSq = rThresh * rThresh;
      const spts = seg.points;
      for (let k = 0; k < spts.length - 1; k++) {
        const [x0, z0] = spts[k];
        const [x1, z1] = spts[k + 1];
        const gx0 = Math.floor((Math.min(x0, x1) - rThresh) / ASPHALT_CELL);
        const gx1 = Math.floor((Math.max(x0, x1) + rThresh) / ASPHALT_CELL);
        const gz0 = Math.floor((Math.min(z0, z1) - rThresh) / ASPHALT_CELL);
        const gz1 = Math.floor((Math.max(z0, z1) + rThresh) / ASPHALT_CELL);
        const entry = { x0, z0, x1, z1, rThreshSq };
        for (let gx = gx0; gx <= gx1; gx++) {
          for (let gz = gz0; gz <= gz1; gz++) {
            const gk = gx * 65536 + gz;
            let cell = asphaltGrid.get(gk);
            if (!cell) {
              cell = [];
              asphaltGrid.set(gk, cell);
            }
            cell.push(entry);
          }
        }
      }
    }

    for (let i = 0; i < candidateLamps.length; i++) {
      const c = candidateLamps[i];
      const cell = asphaltGrid.get(Math.floor(c.x / ASPHALT_CELL) * 65536 + Math.floor(c.z / ASPHALT_CELL));
      let hitRoad = false;
      if (cell) {
        for (let j = 0; j < cell.length; j++) {
          const e = cell[j];
          if (distSqToSegment2D(c.x, c.z, e.x0, e.z0, e.x1, e.z1) < e.rThreshSq) {
            hitRoad = true;
            break;
          }
        }
      }
      if (!hitRoad) {
        addAutoLamp(c.x, c.z, c.dirX, c.dirZ);
      }
    }

    // Surveyed campus bike roundabout center islands (concrete curb + Yolo turf)
    /** @type {Array<{ x: number, z: number, innerRadius: number, outerRadius?: number, radius?: number, islandOnly?: boolean }>} */
    const SURVEYED_CAMPUS_ROUNDABOUTS = [
      { x: -221.45, z: 313.20, innerRadius: 5.15, islandOnly: true }, // Silo / Hutchison Bike Circle
      { x: -409.80, z: 460.15, innerRadius: 3.95, islandOnly: true }, // Bainer / Engineering Bike Circle
      { x: -262.85, z: 120.25, innerRadius: 4.50, islandOnly: true }, // California / Wellman Bike Circle
      { x: -237.50, z: 223.90, innerRadius: 2.10, islandOnly: true }, // Chemistry / Rock Hall Bike Circle
      { x: -304.25, z: -68.40, innerRadius: 5.10, islandOnly: true }, // North Quad / MU West Bike Circle
      { x: -52.25, z: 181.20, innerRadius: 4.15, islandOnly: true },  // West Quad / Shields Bike Circle
      { x: 111.15, z: 144.00, innerRadius: 4.35, islandOnly: true },  // East Quad / Shields Bike Circle
      { x: -582.40, z: 305.25, innerRadius: 2.95, islandOnly: true }, // Hutchison / Bioletti West Bike Circle
      { x: 42.80, z: 603.70, innerRadius: 19.60, islandOnly: true },  // Mrak / Law / Arboretum Circle
    ];
    const circleList = Array.isArray(roundabouts) && roundabouts.length > 0
      ? roundabouts
      : SURVEYED_CAMPUS_ROUNDABOUTS;

    const cTurfIsland = new THREE.Color(P.yoloTurf);
    for (const rb of circleList) {
      const rx = Number(rb.x ?? 0);
      const rz = Number(rb.z ?? 0);
      const innerR = Number(rb.innerRadius ?? 5.0);
      const outerR = Number(rb.outerRadius ?? rb.radius ?? 11.0);
      if (!rb.islandOnly) {
        appendRing(bikeBuilder, rx, rz, innerR, outerR, 28, 0.07, paint.street, getGround);
      }
      const curbInner = Math.max(0.2, innerR - 0.65);
      const segs = innerR > 10 ? 36 : 24;
      appendRing(asphaltBuilder, rx, rz, curbInner, innerR, segs, 0.075, cIsland, getGround);
      if (innerR > 1.2) {
        appendRing(asphaltBuilder, rx, rz, 0.08, curbInner, segs, 0.074, cTurfIsland, getGround);
      }
    }

    const meshes = [
      { name: 'DavisAsphaltRoads', builder: asphaltBuilder },
      { name: 'DavisBikeLanes', builder: bikeBuilder },
      { name: 'DavisAmtrakRails', builder: railBuilder },
    ];

    for (const item of meshes) {
      const tiledGroup = buildTiledRoadGroup(item.name, item.builder, roadSurfaceMat);
      if (tiledGroup) roadsGroup.add(tiledGroup);
    }

    roadSegments = isCampusOnlyMode ? normalizedRoads : [...normalizedRoads,...highwayRoads];
    facesStreet=streetFronts(roadSegments);
    return autoLampsByChunk;
  }

  const cTrunk = new THREE.Color(0x5c4330);
  const cPalmTrunk = new THREE.Color(0x6e5642);
  const cPalmCollar = new THREE.Color(0x584231);
  const cPalmDark = new THREE.Color(0x3e6b34);
  const cPalmLight = new THREE.Color(0x53823b);
  const cGinkgoA = new THREE.Color(0xd99b26);
  const cGinkgoB = new THREE.Color(0xe5b53a);
  const cRedbud = new THREE.Color(0xb8527a);
  const cCanopyBase = new THREE.Color(P.arboretumCanopy);
  const cCanopyTmp = new THREE.Color();
  const cPole = new THREE.Color(0x2a2f36);
  const cBulb = new THREE.Color(0xffe0a8);
  const cHaloWhite = new THREE.Color(0xffffff);

  /**
   * Index one 250m chunk's colliders, normalized buildings, trees, and lamp descriptors
   * without allocating WebGL VBOs until the player enters range.
   * @param {number} cx
   * @param {number} cz
   * @param {any} chunkData
   * @param {any[] | undefined} autoLamps
   * @param {Map<number, Array<{ minX: number, maxX: number, minZ: number, maxZ: number }>> | null} [globalBuildingGrid]
   */
  function registerChunkRecord(cx, cz, chunkData, autoLamps, globalBuildingGrid = null) {
    const key = `${cx},${cz}`;
    const fullGroup = new THREE.Group();
    fullGroup.name = `Chunk_${key}`;
    fullGroup.visible = false;
    rootGroup.add(fullGroup);

    const colliders = [];
    /** @type {Array<{ b: any, baseY: number }>} */
    const buildings = [];
    /** @type {Array<{ tx: number, tz: number, baseY: number, h: number, r: number, kind: string, hv: number }>} */
    const trees = [];
    /** @type {Array<{ lx: number, lz: number, baseY: number, lh: number, dirX: number, dirZ: number, bulbX: number, bulbY: number, bulbZ: number }>} */
    const lamps = [];

    // 1. Buildings (normalize & index colliders immediately)
    const rawBuildings = Array.isArray(chunkData?.buildings) ? chunkData.buildings : [];
    function registerCollider(col) {
      colliders.push(col);
      for(let gx=Math.floor(col.minX/COLLIDER_CELL);gx<=Math.floor(col.maxX/COLLIDER_CELL);gx++){
        for(let gz=Math.floor(col.minZ/COLLIDER_CELL);gz<=Math.floor(col.maxZ/COLLIDER_CELL);gz++){
          const cellKey=colCellKey(gx,gz);
          const cell=colliderGrid.get(cellKey);
          if(cell) cell.push(col);
          else colliderGrid.set(cellKey,[col]);
        }
      }
    }
    for (let i = 0; i < rawBuildings.length; i++) {
      const b = normalizeBuilding(rawBuildings[i]);
      if (!b) continue;
      if(village(b.campusId)){
        b.levels=b.campusId%5===0?1:2;
        b.height=b.levels*3.02;
      }
      if((b.campusId>=899 && b.campusId<=912)||b.campusId===1236) b.height=4.14;
      const sunken=b.campusId>=1079 && b.campusId<=1082;
      const baseY = sunken ? 0 : getGround(b.cx, b.cz);
      const hall=hallFinishes[b.campusId];
      if(hall) b.height=hall.height;
      if(b.campusId===1170){ b.height=16.2; b.levels=3; }
      if(b.campusId===1125){ b.height=21.7; b.levels=3; }
      if(b.campusId===589){ b.height=3.45; b.levels=1; }
      if([588,157,805].includes(b.campusId)) b.height=b.campusId===588?6.48:5.56;
      const housing=housingProfile(b.campusId);
      if(housing){ b.levels=housing.levels; b.height=housing.height; b.pitched=false; }
      const study=housing ? apartmentRoom(b,housing) : residencePalette(b.campusId) ? studyRoom(b) : null;
      if(residencePalette(b.campusId)) b.levels=4;
      if (b.name === 'Pence Gallery') { b.height = 9.4; b.levels = 2; }
      else if (b.name === 'Varsity Theatre') { b.height = 9.8; b.levels = 2; }
      else if (b.name === 'Quad Parking Structure' || b.name === 'Gateway Parking Structure') { b.height = 13.6; b.levels = 4; }
      else if (b.name === 'Hallmark Inn at UC Davis') { b.height = 10.8; b.levels = 3; }
      else if (b.name === 'U.S. Bicycling Hall of Fame') { b.height = 7.8; b.levels = 2; }
      else if (b.name === 'Hattie Weber Museum of Davis') { b.height = 6.8; b.levels = 1; }
      else if (b.name === 'Old City Hall') { b.height = 8.8; b.levels = 2; }
      else if (b.campusId === 1369) { b.height = 11.2; b.levels = 2; }
      else if (b.campusId === 1359) { b.height = 9.2; b.levels = 2; }
      // Full models supply their own walls and colliders in play mode.
      // Retain the survey extrusion only in the standalone GIS catalog.
      if (!isCampusOnlyMode && (standaloneCampusModels.has(b.campusId)||b.name==='Regal Davis Holiday')) continue;
      const lobby=isCampusOnlyMode?null:lobbyShell(b.campusId,b.footprint);
      buildings.push({ b:study||lobby ? {...b,study,lobby} : b, baseY });
      if (
        isValidCollider(b.aabb) &&
        (isCampusOnlyMode || !overlapsAnyRamp(b.aabb)) &&
        (!usingFallbackData || !overlapsAnyRoadCenterline(b.aabb))
      ) {
        const col = {
          ...b.aabb,
          footprint: b.footprint,
          holes: b.holes,
          baseY: sunken ? -3.6 : baseY,
          topY: baseY + b.height,
          height: b.height + (sunken ? 3.6 : 0),
        };
        if(!isCampusOnlyMode && (b.campusId===579 || b.campusId===580)){
          // B78 closes the interior routes. The survey still owns the roof.
          registerCollider({...col,baseY:baseY+7.6,height:b.height-7.6});
          b.footprint.forEach(([x,z],edgeIndex)=>{
            const [u,v]=b.footprint[(edgeIndex+1)%b.footprint.length];
            if(chemOpening(b.campusId,(x+u)/2,(z+v)/2)) return;
            const len=Math.hypot(u-x,v-z);
            if(len<.05) return;
            const a=(v-z)*.1/len,d=(x-u)*.1/len;
            registerCollider({...col,minX:Math.min(x,u)-.11,maxX:Math.max(x,u)+.11,
              minZ:Math.min(z,v)-.11,maxZ:Math.max(z,v)+.11,
              footprint:[[x+a,z+d],[u+a,v+d],[u-a,v-d],[x-a,z-d]]});
          });
        }else if(lobby){
          registerCollider({...col,footprint:lobby.cut});
          registerCollider({...col,baseY:baseY+lobby.height,height:b.height-lobby.height});
        }else if(study){
          registerCollider({...col,footprint:study.ringCut});
          for(const obstacle of study.obstacles??[]){
            const xs=obstacle.footprint.map(p=>p[0]),zs=obstacle.footprint.map(p=>p[1]);
            registerCollider({...col,...obstacle,minX:Math.min(...xs),maxX:Math.max(...xs),
              minZ:Math.min(...zs),maxZ:Math.max(...zs),topY:baseY+obstacle.height});
          }
          registerCollider({...col,baseY:baseY+3.14,height:b.height-3.14});
        }else if(b.campusId===1430){
          for(const footprint of shadeHouses) {
            const [[minX,minZ],,[maxX,maxZ]]=footprint;
            registerCollider({...col,footprint,minX,minZ,maxX,maxZ});
          }
        }else if(b.campusId===157){
          // Walk underneath the open garden gazebo.
          registerCollider({...col,baseY:baseY+3,height:2.56});
        }else registerCollider(col);
      }
      totalBuildings++;
    }

    // 2. Trees
    const rawTrees = [...(Array.isArray(chunkData?.trees)?chunkData.trees:[]),...housingTrees(cx,cz,chunkSize)];
    for (let i = 0; i < rawTrees.length; i++) {
      const t = rawTrees[i];
      const tx = Array.isArray(t) ? Number(t[0]) : Number(t.x ?? 0);
      const tz = Array.isArray(t) ? Number(t[1]) : Number(t.z ?? 0);
      const scale = Array.isArray(t) ? Number(t[2] ?? 1) : Number(t.scale ?? 1);
      const h = Math.max(3.5, Number(t.height ?? t.h ?? (5.5 + hashVal(tx, tz) * 4.5)) * scale);
      const r = Math.max(1.4, Number(t.radius ?? t.r ?? h * 0.34));
      const baseY = getGround(tx, tz);
      // Keep the paved lower court and entry aprons at Giedt and Briggs clear.
      if (tx > 92 && tx < 176 && tz > -164 && tz < -91 && baseY < -0.1) continue;
      if (Math.hypot(tx + 501, tz - 450) < 6) continue;
      const bx = tx + 572;
      const bz = tz - 233;
      if (Math.abs(0.977 * bx - 0.213 * bz) < 15 && Math.abs(0.213 * bx + 0.977 * bz) < 4) continue;
      // Skip trees that land in deep water
      if (tx > -945 && tx < -840 && tz > 1000 && tz < 1094) continue;
      if (clearOfTrees(tx,tz) || terrain?.isWater?.(tx,tz)) continue;
      const kind = String(t.kind || 'oak').toLowerCase();
      const hv = hashVal(tx * 0.7, tz * 0.7);
      trees.push({ tx, tz, baseY, h, r, kind, hv });
      totalTrees++;
    }

    // 3. Streetlamp descriptors
    const rawLamps = Array.isArray(chunkData?.streetlamps) && chunkData.streetlamps.length > 0
      ? chunkData.streetlamps
      : Array.isArray(chunkData?.lamps) && chunkData.lamps.length > 0
        ? chunkData.lamps
        : (autoLamps || []);

    let chunkFixtures = fixturesByChunk.get(key);
    const lampLimit = Math.min(rawLamps.length, 36);
    for (let i = 0; i < lampLimit; i++) {
      const l = rawLamps[i];
      const lx = Array.isArray(l) ? Number(l[0]) : Number(l.x ?? 0);
      const lz = Array.isArray(l) ? Number(l[1]) : Number(l.z ?? 0);
      if (!Number.isFinite(lx) || !Number.isFinite(lz)) continue;
      if (terrain?.isWater?.(lx, lz)) continue;
      let blockedLamp = false;
      const checkBoxes = globalBuildingGrid
        ? globalBuildingGrid.get(Math.floor(lx / 64) * 65536 + Math.floor(lz / 64))
        : colliders;
      if (checkBoxes) {
        for (let cIdx = 0; cIdx < checkBoxes.length; cIdx++) {
          const col = checkBoxes[cIdx];
          if (lx >= col.minX - 1.2 && lx <= col.maxX + 1.2 && lz >= col.minZ - 1.2 && lz <= col.maxZ + 1.2) {
            blockedLamp = true;
            break;
          }
        }
      }
      if (blockedLamp) continue;
      if (!isCampusOnlyMode) {
        for (let zIdx = 0; zIdx < RESERVED_ZONES.length; zIdx++) {
          const rz = RESERVED_ZONES[zIdx];
          if (lx >= rz.minX && lx <= rz.maxX && lz >= rz.minZ && lz <= rz.maxZ) {
            blockedLamp = true;
            break;
          }
        }
        if (blockedLamp) continue;
      }
      const baseY = getGround(lx, lz);
      const lh = Number(l.height ?? 5.6);
      const rawDirX = Number(l.dirX ?? 1);
      const rawDirZ = Number(l.dirZ ?? 0);
      const dirLen = Math.hypot(rawDirX, rawDirZ) || 1;
      const dirX = rawDirX / dirLen;
      const dirZ = rawDirZ / dirLen;
      const bulbX = lx + dirX * 0.85;
      const bulbY = baseY + lh - 0.24;
      const bulbZ = lz + dirZ * 0.85;

      if (!chunkFixtures) {
        chunkFixtures = [];
        fixturesByChunk.set(key, chunkFixtures);
      }
      chunkFixtures.push({ x: bulbX, y: baseY + lh - 0.45, z: bulbZ });
      lamps.push({ lx, lz, baseY, lh, dirX, dirZ, bulbX, bulbY, bulbZ });
    }

    chunkMap.set(key, {
      key,
      cx,
      cz,
      buildings,
      trees,
      lamps,
      fullGroup,
      fullBuilt: false,
      silMesh: /** @type {any} */ (null),
      silBuilt: false,
      mainMesh: /** @type {any} */ (null),
      treeMesh: /** @type {any} */ (null),
      colliders,
      drawCalls: 0,
    });
  }

  /** @param {any} rec */
  function materializeChunkFull(rec) {
    if (!rec || rec.fullBuilt) return;
    rec.fullBuilt = true;
    const { fullGroup, buildings, trees, lamps } = rec;

    const mainBldgBuilder = createBuilder();
    const winBuilder = createBuilder();
    const glassBuilder = createBuilder();
    const treeBuilder = createBuilder();
    const lampBuilder = createBuilder(true);
    const lampHaloBuilder = createBuilder(true);
    /** @type {{pos:number[],norm:number[],col:number[],idx:number[]}} */
    const pools = createBuilder();

    for (let i = 0; i < buildings.length; i++) {
      const { b, baseY } = buildings[i];
      if (isCampusOnlyMode || ![1071, 1072].includes(b.campusId)) {
        appendBuildingGeometry(b, baseY, mainBldgBuilder, winBuilder, null, facesStreet, glassBuilder);
      }
    }

    for (let i = 0; i < trees.length; i++) {
      const { tx, tz, baseY, h, r, kind, hv } = trees[i];
      const isPalm = ((tx > 420 && tz < 0) || tz > 780) && kind !== 'redwood' && hv > 0.86;
      const isGinkgo = !isPalm && tx > -450 && tx < 350 && tz > -120 && tz < 560 && kind !== 'redwood' && hv > 0.84;
      const isRedbud = !isPalm && !isGinkgo && tz > 220 && kind !== 'redwood' && hv < 0.16;

      if (isPalm) {
        const trunkH = h * 0.62;
        appendBox(treeBuilder, tx, baseY + trunkH * 0.5, tz, r * 0.16, trunkH, r * 0.16, cPalmTrunk);
        appendBox(treeBuilder, tx, baseY + trunkH * 0.58, tz, r * 0.2, h * 0.08, r * 0.2, cPalmCollar);
        appendBox(treeBuilder, tx, baseY + trunkH * 0.92, tz, r * 0.28, h * 0.1, r * 0.28, cPalmCollar);
        appendConeTier(treeBuilder, tx, baseY + trunkH * 0.93, tz, r * 1.25, h * 0.18, 7, cPalmDark);
        appendConeTier(treeBuilder, tx, baseY + trunkH * 0.99, tz, r, h * 0.16, 7, cPalmLight);
      } else if (isGinkgo) {
        const trunkH = h * 0.42;
        appendBox(treeBuilder, tx, baseY + trunkH * 0.5, tz, r * 0.22, trunkH, r * 0.22, cTrunk);
        cCanopyTmp.copy(cGinkgoA).lerp(cGinkgoB, (hv - 0.84) / 0.16);
        appendConeTier(treeBuilder, tx, baseY + trunkH * 0.82, tz, r * 0.96, h * 0.42, 6, cCanopyTmp);
        appendConeTier(treeBuilder, tx, baseY + trunkH * 0.82 + h * 0.24, tz, r * 0.68, h * 0.36, 6, cCanopyTmp);
      } else if (isRedbud) {
        const trunkH = h * 0.38;
        appendBox(treeBuilder, tx, baseY + trunkH * 0.5, tz, r * 0.2, trunkH, r * 0.2, cTrunk);
        cCanopyTmp.copy(cCanopyBase).lerp(cRedbud, 0.72).offsetHSL(
          (hv - 0.08) * 0.04,
          0.04,
          (hv - 0.08) * 0.06,
        );
        appendConeTier(treeBuilder, tx, baseY + trunkH * 0.76, tz, r, h * 0.42, 6, cCanopyTmp);
        appendConeTier(treeBuilder, tx, baseY + trunkH * 0.76 + h * 0.2, tz, r * 0.74, h * 0.36, 6, cCanopyTmp);
      } else {
        const trunkH = kind === 'redwood' ? h * 0.28 : h * 0.42;
        appendBox(treeBuilder, tx, baseY + trunkH * 0.5, tz, r * 0.22, trunkH, r * 0.22, cTrunk);
        cCanopyTmp.copy(cCanopyBase).offsetHSL(
          (hv - 0.5) * 0.06 + (kind === 'redwood' ? -0.02 : 0),
          (hv - 0.5) * 0.1,
          (hv - 0.5) * 0.08 + (kind === 'redwood' ? -0.05 : 0.02),
        );
        if (kind === 'redwood') {
          appendConeTier(treeBuilder, tx, baseY + trunkH * 0.85, tz, r * 0.92, h * 0.44, 6, cCanopyTmp);
          appendConeTier(treeBuilder, tx, baseY + trunkH * 0.85 + h * 0.24, tz, r * 0.72, h * 0.38, 6, cCanopyTmp);
          appendConeTier(treeBuilder, tx, baseY + trunkH * 0.85 + h * 0.46, tz, r * 0.48, h * 0.32, 6, cCanopyTmp);
        } else {
          crown(treeBuilder, tx, baseY + h * 0.58, tz, Math.min(5.2, r), h, cCanopyTmp);
        }
      }
    }

    for (let i = 0; i < lamps.length; i++) {
      const { lx, lz, baseY, lh, dirX, dirZ, bulbX, bulbY, bulbZ } = lamps[i];
      const start = pools.pos.length / 3;
      for (let j = 0; j <= 16; j++) {
        const angle = j * Math.PI / 8;
        const x = bulbX + (j ? 11 * Math.cos(angle) : 0);
        const z = bulbZ + (j ? 11 * Math.sin(angle) : 0);
        pools.pos.push(x, getGround(x, z) + 0.095, z);
        pools.norm.push(0, 1, 0);
        pools.col.push(j ? 0 : 1, j ? 0 : 0.68, j ? 0 : 0.32);
        if (j) pools.idx.push(start, start + 1 + j % 16, start + j);
      }
      appendBox(lampBuilder, lx, baseY + lh * 0.5, lz, 0.18, lh, 0.18, cPole, 0.25);
      appendOrientedBox(lampBuilder, lx + dirX * 0.45, baseY + lh - 0.08, lz + dirZ * 0.45, dirX, dirZ, 0.95, 0.14, 0.16, cPole, 0.25);
      appendOrientedBox(lampBuilder, bulbX, bulbY, bulbZ, dirX, dirZ, 0.38, 0.24, 0.32, cBulb, 0.75);
      appendHaloQuads(lampHaloBuilder, bulbX, bulbY, bulbZ, 1.5, cHaloWhite);
    }

    let drawCalls = 0;
    const addStaticMesh = (geo, mat, shadow = false) => {
      const m = new THREE.Mesh(geo, mat);
      if (shadow) {
        m.castShadow = true;
        m.receiveShadow = true;
      }
      m.matrixAutoUpdate = false;
      m.updateMatrix();
      fullGroup.add(m);
      drawCalls++;
      return m;
    };

    const mainGeo = buildBufferGeometry(mainBldgBuilder);
    rec.mainMesh = mainGeo ? addStaticMesh(mainGeo, buildingMat, true) : null;

    const glassGeo=buildBufferGeometry(glassBuilder);
    if(glassGeo) addStaticMesh(glassGeo,glassMat);
    const winGeo = buildBufferGeometry(winBuilder, false);
    if (winGeo) addStaticMesh(winGeo, windowMat);

    const treeGeo = buildBufferGeometry(treeBuilder);
    rec.treeMesh = treeGeo ? addStaticMesh(treeGeo, treeMat, true) : null;

    const poolGeo = buildBufferGeometry(pools);
    if (poolGeo) addStaticMesh(poolGeo, spill);

    const lampGeo = buildBufferGeometry(lampBuilder);
    if (lampGeo) addStaticMesh(lampGeo, streetlampMat);

    const lampHaloGeo = buildBufferGeometry(lampHaloBuilder);
    if (lampHaloGeo) addStaticMesh(lampHaloGeo, lampHaloMat);

    rec.drawCalls = drawCalls;
  }

  /** @param {any} rec */
  function materializeChunkSil(rec) {
    if (!rec || rec.silBuilt) return;
    rec.silBuilt = true;
    const silBuilder = createBuilder();
    for (let i = 0; i < rec.buildings.length; i++) {
      const { b, baseY } = rec.buildings[i];
      if (isCampusOnlyMode || ![1071, 1072].includes(b.campusId)) {
        appendBuildingSilhouette(b, baseY, silBuilder);
      }
    }
    const silGeo = buildBufferGeometry(silBuilder);
    if (silGeo) {
      const silMesh = new THREE.Mesh(silGeo, silhouetteMat);
      silMesh.name = `Silhouette_${rec.key}`;
      silMesh.visible = false;
      silMesh.matrixAutoUpdate = false;
      silMesh.updateMatrix();
      rootGroup.add(silMesh);
      rec.silMesh = silMesh;
    }
  }

  /** @param {any} rec */
  function evictChunkSil(rec) {
    if (!rec || !rec.silBuilt) return;
    rec.silBuilt = false;
    if (rec.silMesh) {
      rec.silMesh.geometry?.dispose?.();
      rootGroup.remove(rec.silMesh);
      rec.silMesh = null;
    }
  }

  function clearChunks() {
    for (const rec of chunkMap.values()) {
      evictChunkFull(rec);
      rootGroup.remove(rec.fullGroup);
      evictChunkSil(rec);
    }
    fixturesByChunk.clear();
    chunkMap.clear();
    colliderGrid.clear();
    lastPlayerCx = Number.NaN;
    lastPlayerCz = Number.NaN;
    activeCount = 0;
    silhouetteCount = 0;
    totalBuildings = 0;
    totalTrees = 0;
  }

  /**
   * Load Davis chunk JSON from URL (falls back cleanly if missing or empty)
   * @param {string|null} [url]
   * @param {any[]|null} [campusRecords]
   */
  async function load(url = './data/davis_chunks.json', campusRecords=null) {
    /** @type {any} */ // parsed chunk JSON, shape checked below
    let data = null;
    let campusLoadFailed = false;
    const campusFetch = campusRecords
      ? null
      : loadCampus().catch((error) => {
        console.warn('Campus layer unavailable', error);
        campusLoadFailed = true;
        return [];
      });
    try {
      if (!campusRecords) {
        if (!url || String(url).endsWith('data/davis_chunks.json')) {
          data = await loadBaseChunks();
        } else {
          const res = await fetch(/** @type {string} */ (url));
          if (res?.ok) {
            data = await res.json();
          }
        }
      }
    } catch {
      // Fall back below if offline or file not yet generated
    }

    const hasChunks = data && (
      (Array.isArray(data.chunks) && data.chunks.length > 0)
      || (data.chunks && typeof data.chunks === 'object' && Object.keys(data.chunks).length > 0)
    );

    usingFallbackData = !hasChunks;
    if (!hasChunks) {
      data = createFallbackCorridorData();
    }

    if (campusRecords) {
      data = campusChunks(campusRecords);
      usingFallbackData = false;
    } else {
      const campusData = await campusFetch;
      if (campusLoadFailed) usingFallbackData = true;
      data = campusChunks(campusData, data);
    }
    mergedWorldData = data;
    isCampusOnlyMode = Boolean(data.campusOnly);
    clearChunks();
    chunkSize = Number(data.chunkSizeMeters ?? data.chunkSize ?? CHUNK_SIZE) || CHUNK_SIZE;

    // Collect top-level + any per-chunk roads
    const allRoads = Array.isArray(data.roads) ? [...data.roads] : [];
    const entries = [];

    if (Array.isArray(data.chunks)) {
      for (const ch of data.chunks) {
        const cx = Number(ch.cx ?? 0);
        const cz = Number(ch.cz ?? 0);
        entries.push([cx, cz, ch]);
        if (Array.isArray(ch.roads)) allRoads.push(...ch.roads);
      }
    } else if (data.chunks && typeof data.chunks === 'object') {
      for (const [k, ch] of Object.entries(data.chunks)) {
        const parts = k.split(/[,_]/).map(Number);
        const cx = Number.isFinite(ch.cx) ? ch.cx : (parts[0] || 0);
        const cz = Number.isFinite(ch.cz) ? ch.cz : (parts[1] || 0);
        entries.push([cx, cz, ch]);
        if (Array.isArray(ch.roads)) allRoads.push(...ch.roads);
      }
    }

    // If JSON had chunks but zero roads, merge fallback corridor roads so minimap & bike lanes always work
    const roadsToBuild = data.campusOnly ? [] : allRoads.length > 0 ? allRoads : createFallbackCorridorData().roads;
    const autoLampsByChunk = buildRoadNetwork(data.campusOnly ? roadsToBuild : [
      ...roadsToBuild,
      ...housingStreets.map(points=>({kind:'road',points,width:6.6})),
      ...housingPaths.map(points=>({kind:'walk',points,width:2.35})),
    ], data.roundabouts);

    // Index all building AABBs into 64m grid cells so roadside auto-lamps never clip cross-chunk buildings
    /** @type {Map<number, Array<{ minX: number, maxX: number, minZ: number, maxZ: number }>>} */
    const globalBuildingGrid = new Map();
    for (let eIdx = 0; eIdx < entries.length; eIdx++) {
      const chBldgs = entries[eIdx][2]?.buildings;
      if (!Array.isArray(chBldgs)) continue;
      for (let bIdx = 0; bIdx < chBldgs.length; bIdx++) {
        const nb = normalizeBuilding(chBldgs[bIdx]);
        if (!nb || !isValidCollider(nb.aabb)) continue;
        const box = nb.aabb;
        const x0 = Math.floor((box.minX - 1.2) / 64);
        const x1 = Math.floor((box.maxX + 1.2) / 64);
        const z0 = Math.floor((box.minZ - 1.2) / 64);
        const z1 = Math.floor((box.maxZ + 1.2) / 64);
        for (let gx = x0; gx <= x1; gx++) {
          for (let gz = z0; gz <= z1; gz++) {
            const gk = gx * 65536 + gz;
            let cell = globalBuildingGrid.get(gk);
            if (!cell) {
              cell = [];
              globalBuildingGrid.set(gk, cell);
            }
            cell.push(box);
          }
        }
      }
    }

    // Index every chunk from JSON (V8/WebGL buffers materialize lazily inside applyChunkVisibility)
    const builtKeys = new Set();
    for (const [cx, cz, ch] of entries) {
      const key = `${cx},${cz}`;
      builtKeys.add(key);
      registerChunkRecord(cx, cz, ch, autoLampsByChunk.get(key), globalBuildingGrid);
    }

    // Ensure roadside lamp-only chunks along corridor roads also materialize
    for (const [key, lamps] of autoLampsByChunk) {
      if (builtKeys.has(key)) continue;
      const [cx, cz] = key.split(',').map(Number);
      registerChunkRecord(cx, cz, { buildings: [], trees: [], streetlamps: lamps }, lamps, globalBuildingGrid);
    }

    globalBuildingGrid.clear();

    // Activate initial chunks around spawn (0, 0)
    update(0, 0);
    return getStats();
  }

  function applyChunkVisibility(pcx, pcz) {
    const fullR = BUDGET.activeChunkRadius;       // 1 -> 3x3
    const silR = qualityTier === 'low' ? fullR : BUDGET.silhouetteChunkRadius;    // 2 -> 5x5
    const fullEvictR = qualityTier === 'low' ? fullR : fullR + 1;
    const allowShadows = qualityTier !== 'low';

    activeCount = 0;
    silhouetteCount = 0;

    for (const rec of chunkMap.values()) {
      const dist = Math.max(Math.abs(rec.cx - pcx), Math.abs(rec.cz - pcz));
      if (dist <= fullR) {
        if (!rec.fullBuilt) materializeChunkFull(rec);
        rec.fullGroup.visible = true;
        if (qualityTier === 'low') evictChunkSil(rec);
        else if (rec.silMesh) rec.silMesh.visible = false;
        if (rec.mainMesh) rec.mainMesh.castShadow = allowShadows;
        // Only the player's current chunk casts canopy shadows; adjacent chunks keep geometry & receiveShadow
        if (rec.treeMesh) rec.treeMesh.castShadow = allowShadows && dist === 0;
        activeCount++;
      } else if (dist <= silR) {
        rec.fullGroup.visible = false;
        if (dist > fullEvictR) evictChunkFull(rec);
        if (!rec.silBuilt) materializeChunkSil(rec);
        if (rec.silMesh) rec.silMesh.visible = true;
        silhouetteCount++;
      } else {
        rec.fullGroup.visible = false;
        if (dist > fullEvictR) evictChunkFull(rec);
        if (qualityTier === 'low' || dist > silR + 1) evictChunkSil(rec);
        else if (rec.silMesh) rec.silMesh.visible = false;
      }
    }
  }

  /** @param {'low' | 'medium' | 'high'} tier */
  function setQualityTier(tier) {
    qualityTier = tier === 'low' || tier === 'high' ? tier : 'medium';
    if (Number.isFinite(lastPlayerCx) && Number.isFinite(lastPlayerCz)) {
      applyChunkVisibility(lastPlayerCx, lastPlayerCz);
    }
  }

  /** Stream active (3x3) and silhouette (5x5) chunks around player position */
  function update(playerX, playerZ) {
    const px = Number.isFinite(playerX) ? playerX : 0;
    const pz = Number.isFinite(playerZ) ? playerZ : 0;
    const pcx = Math.floor(px / chunkSize);
    const pcz = Math.floor(pz / chunkSize);

    const night = Math.min(1, lighting?.getState?.().streetlampIntensity ?? 0);
    spill.opacity = night * 0.27;
    spill.visible = spill.opacity > 0.004;

    if (night > 0.02 && qualityTier !== 'low') {
      /** @type {{ x: number, y: number, z: number } | null} */
      let best0 = null;
      /** @type {{ x: number, y: number, z: number } | null} */
      let best1 = null;
      let d0 = 42 * 42;
      let d1 = 42 * 42;
      for (let dcx = -1; dcx <= 1; dcx++) {
        for (let dcz = -1; dcz <= 1; dcz++) {
          const list = fixturesByChunk.get(`${pcx + dcx},${pcz + dcz}`);
          if (!list) continue;
          for (let i = 0; i < list.length; i++) {
            const f = list[i];
            const dx = f.x - px;
            const dz = f.z - pz;
            const dSq = dx * dx + dz * dz;
            if (dSq >= d1) continue;
            if (dSq < d0) {
              best1 = best0; d1 = d0;
              best0 = f; d0 = dSq;
            } else {
              best1 = f; d1 = dSq;
            }
          }
        }
      }
      lights[0].visible = Boolean(best0);
      lights[1].visible = Boolean(best1);
      applyLightSlot(lights[0], best0, d0, night);
      applyLightSlot(lights[1], best1, d1, night);
    } else {
      for (let i = 0; i < lights.length; i++) {
        lights[i].intensity = 0;
        lights[i].visible = false;
      }
    }
    if (pcx === lastPlayerCx && pcz === lastPlayerCz) return;
    lastPlayerCx = pcx;
    lastPlayerCz = pcz;
    applyChunkVisibility(pcx, pcz);
  }

  /**
   * Populate and return AABB colliders `{ minX, maxX, minZ, maxZ }[]` within `radius` meters of (x, z).
   * @param {number} x
   * @param {number} z
   * @param {number} [radius]
   * @param {any[] | null} [out]
   */
  function getCollidersNear(x, z, radius = 25, out = null) {
    const r = Math.max(1, radius);
    const minX = x - r;
    const maxX = x + r;
    const minZ = z - r;
    const maxZ = z + r;
    const gx0 = Math.floor(minX / COLLIDER_CELL);
    const gx1 = Math.floor(maxX / COLLIDER_CELL);
    const gz0 = Math.floor(minZ / COLLIDER_CELL);
    const gz1 = Math.floor(maxZ / COLLIDER_CELL);

    const target = out || [];
    target.length = 0;
    seenChunkCols.clear();
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const cell = colliderGrid.get(colCellKey(gx, gz));
        if (!cell) continue;
        for (let i = 0; i < cell.length; i++) {
          const c = cell[i];
          if (seenChunkCols.has(c)) continue;
          seenChunkCols.add(c);
          if (c.maxX >= minX && c.minX <= maxX && c.maxZ >= minZ && c.minZ <= maxZ) {
            target.push(c);
          }
        }
      }
    }
    return target;
  }

  function getRoadSegments() {
    return roadSegments;
  }

  function getStats() {
    return {
      totalChunks: chunkMap.size,
      activeChunks: activeCount,
      silhouetteChunks: silhouetteCount,
      totalBuildings,
      totalTrees,
      roadCount: roadSegments.length,
    };
  }

  function dispose() {
    clearChunks();
    clearRoadGroup(roadsGroup);
    poleBulbEmissiveMap.dispose();
    glassMat.dispose();
    spill.dispose();
    lampHaloTex?.dispose?.();
    lampHaloMat.dispose();
  }

  return {
    load,
    update,
    setQualityTier,
    getCollidersNear,
    getRoadSegments,
    getMergedData: () => mergedWorldData,
    releaseMergedData() {
      mergedWorldData = null;
    },
    getStats,
    dispose,
  };
}
