/**
 * Deterministic Yolo Plain terrain, Arboretum Waterway (Putah Creek),
 * dry rideable Arboretum Culvert Fence basin, footbridges, and Silo Sub-Basement Speakeasy pit.
 * Pure ES Module — uses `three` via browser importmap.
 */
import * as THREE from 'three';
import { CAMPUS_LANDMARKS, latLonToWorld } from '../../contracts/WORLD_CONTRACT.js';
import { STYLE_GUIDE } from '../../contracts/STYLE_GUIDE.js';

const P = STYLE_GUIDE.palette;

// Contract-aligned world coordinates
const ARBORETUM_FENCE_POS = latLonToWorld(
  CAMPUS_LANDMARKS.ARBORETUM_FENCE.lat,
  CAMPUS_LANDMARKS.ARBORETUM_FENCE.lon,
); // ~(87, 455)
const TERCERO_POS = latLonToWorld(
  CAMPUS_LANDMARKS.TERCERO_COWS.lat,
  CAMPUS_LANDMARKS.TERCERO_COWS.lon,
); // ~(-774, 611)

const CULVERT_CENTER = { x: ARBORETUM_FENCE_POS.x, z: ARBORETUM_FENCE_POS.z };
const CULVERT_RADIUS = 24;
const CULVERT_FLOOR_Y = -1.4;

const SILO_PIT_CENTER = { x: -290, z: 360 };
const SILO_PIT_RADIUS = 14;
const SILO_PIT_FLOOR_Y = -3.4;

const WATER_MIN_X = -650;
const WATER_MAX_X = 650;
const WATER_HALF_WIDTH = 24;
const WATER_BED_DEPTH = -2.8;
const WATER_SURFACE_Y = -1.6;

const BRIDGES = [
  { name: 'Shields Arboretum Bridge', x: 0, halfWidth: 4.5 },
  { name: 'Silo Path Bridge', x: -287, halfWidth: 4.5 },
  { name: 'East Arboretum Bridge', x: 210, halfWidth: 4.5 },
];

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/** Deterministic centerline Z of the Arboretum Waterway / Putah Creek */
export function zWater(x) {
  return 455 + 32 * Math.sin(x * 0.0042) + 14 * Math.cos(x * 0.0019);
}

/** Compute the raw creek channel height before culvert/bridges */
function getRawCreekHeight(x, z) {
  if (x < WATER_MIN_X || x > WATER_MAX_X) return 0;
  const dz = Math.abs(z - zWater(x));
  if (dz >= WATER_HALF_WIDTH) return 0;

  const xFade = smoothstep(WATER_MIN_X, WATER_MIN_X + 60, x)
    * (1 - smoothstep(WATER_MAX_X - 60, WATER_MAX_X, x));
  const cross = 1 - smoothstep(5.5, WATER_HALF_WIDTH, dz);
  return WATER_BED_DEPTH * cross * xFade;
}

/** Compute Silo Sub-Basement Speakeasy pit height with smooth NE ramp */
function getSiloPitHeight(x, z) {
  const dx = x - SILO_PIT_CENTER.x;
  const dz = z - SILO_PIT_CENTER.z;
  const r = Math.hypot(dx, dz);
  if (r >= 21) return 0;

  // Direction toward north-east (+X, -Z) gets a gentle extended ramp out to 20.5m
  const neDot = r > 0.001 ? ((dx * 0.7071 - dz * 0.7071) / r) : 0;
  const rampBias = smoothstep(0.15, 0.85, neDot);
  const outerRadius = SILO_PIT_RADIUS + rampBias * 6.5; // 14m around pit, 20.5m along NE ramp
  const innerRadius = 7.2;

  if (r <= innerRadius) return SILO_PIT_FLOOR_Y;
  if (r >= outerRadius) return 0;

  const t = smoothstep(innerRadius, outerRadius, r);
  return SILO_PIT_FLOOR_Y * (1 - t);
}

/** Terrain bed height (used for visual ground mesh so water flows visibly under bridges) */
function getBedHeight(x, z) {
  let y = getRawCreekHeight(x, z);

  // Arboretum Culvert Fence dry concrete basin around (87, 455)
  const rc = Math.hypot(x - CULVERT_CENTER.x, z - CULVERT_CENTER.z);
  if (rc < CULVERT_RADIUS) {
    // Dry flat basin (-1.4m) in center with smooth rideable entry ramps out to 24m
    const basinCore = 1 - smoothstep(13.5, CULVERT_RADIUS, rc);
    const culvertProfileY = CULVERT_FLOOR_Y * basinCore;
    // Blend from creek bed cleanly into the dry culvert floor
    const overrideWeight = 1 - smoothstep(15.5, CULVERT_RADIUS, rc);
    y = y * (1 - overrideWeight) + culvertProfileY * overrideWeight;
    // Keep inner culvert basin dry (never dip below -1.4m inside radius 16)
    if (rc < 16 && y < CULVERT_FLOOR_Y) {
      y = CULVERT_FLOOR_Y;
    }
  }

  // Silo Sub-Basement Speakeasy sunken concrete court
  const pitY = getSiloPitHeight(x, z);
  if (pitY < y) {
    y = pitY;
  }

  return y;
}

/** Check if (x, z) lies on one of the Arboretum footbridge decks */
function getBridgeFactor(x, z) {
  for (let i = 0; i < BRIDGES.length; i++) {
    const b = BRIDGES[i];
    const adx = Math.abs(x - b.x);
    if (adx > b.halfWidth + 1.5) continue;
    const zc = zWater(b.x);
    const adz = Math.abs(z - zc);
    if (adz > WATER_HALF_WIDTH + 3) continue;

    const fx = 1 - smoothstep(b.halfWidth - 0.4, b.halfWidth + 1.2, adx);
    const fz = 1 - smoothstep(WATER_HALF_WIDTH - 1.0, WATER_HALF_WIDTH + 2.5, adz);
    const f = fx * fz;
    if (f > 0) return f;
  }
  return 0;
}

/** Rideable / walkable ground height everywhere in the Davis corridor */
export function getGroundHeight(x, z) {
  const bridge = getBridgeFactor(x, z);
  if (bridge >= 0.999) return 0;
  const bedY = getBedHeight(x, z);
  return bridge > 0 ? bedY * (1 - bridge) : bedY;
}

/** Returns true when (x, z) is in the submerged Arboretum Waterway */
export function isWater(x, z) {
  if (x < WATER_MIN_X || x > WATER_MAX_X) return false;
  if (getBridgeFactor(x, z) > 0.35) return false;

  // Dry concrete culvert basin at ARBORETUM_FENCE
  const rc = Math.hypot(x - CULVERT_CENTER.x, z - CULVERT_CENTER.z);
  if (rc < CULVERT_RADIUS - 2) return false;

  const bedY = getBedHeight(x, z);
  return bedY < WATER_SURFACE_Y - 0.05;
}

/** Simple deterministic 2D value noise for subtle Yolo turf variation */
function hash2(ix, iz) {
  const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothNoise(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

/** Build the high-resolution vertex-colored Yolo plain terrain mesh */
function buildGroundMesh() {
  const minX = -1200;
  const maxX = 1400;
  const minZ = -700;
  const maxZ = 1000;
  const width = maxX - minX; // 2600m
  const depth = maxZ - minZ; // 1700m
  const segX = 320;
  const segZ = 210;

  const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
  geo.rotateX(-Math.PI / 2);

  const centerX = (minX + maxX) * 0.5;
  const centerZ = (minZ + maxZ) * 0.5;
  const pos = geo.attributes.position;
  const count = pos.count;
  const colors = new Float32Array(count * 3);

  const cTurf = new THREE.Color(P.yoloTurf);
  const cQuadLush = new THREE.Color(0x5b8a42);
  const cRiparian = new THREE.Color(P.arboretumCanopy);
  const cBankDirt = new THREE.Color(0x8a7958);
  const cCreekBed = new THREE.Color(0x28434a);
  const cCulvert = new THREE.Color(P.deathStarConcrete);
  const cCulvertDark = new THREE.Color(P.concreteShadow);
  const cTerceroDirt = new THREE.Color(0xc2a86b);
  const cDowntownPad = new THREE.Color(0x7c8084);
  const cTmp = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const wx = pos.getX(i) + centerX;
    const wz = pos.getZ(i) + centerZ;
    const wy = getBedHeight(wx, wz);

    pos.setXYZ(i, wx, wy, wz);

    // Base Yolo plain turf with organic variation
    const n = smoothNoise(wx * 0.015, wz * 0.015);
    cTmp.copy(cTurf).offsetHSL(0, (n - 0.5) * 0.06, (n - 0.5) * 0.06);

    // Lusher UC Davis Quad lawn between MU (0, 0) and Shields (0, 244)
    const quadDist = Math.hypot(wx * 0.85, (wz - 110) * 0.65);
    if (quadDist < 170) {
      cTmp.lerp(cQuadLush, (1 - smoothstep(40, 170, quadDist)) * 0.55);
    }

    // Golden Yolo dirt & pasture near Tercero Dairy Cows
    const tercDist = Math.hypot(wx - TERCERO_POS.x, wz - TERCERO_POS.z);
    if (tercDist < 220) {
      const tw = (1 - smoothstep(55, 220, tercDist)) * (0.65 + 0.25 * n);
      cTmp.lerp(cTerceroDirt, tw);
    }

    // Subtle urban concrete tone under Downtown Davis G Street corridor
    if (wx > 520 && wz < 120 && wz > -480) {
      const ux = smoothstep(520, 720, wx);
      const uz = smoothstep(120, -40, wz);
      cTmp.lerp(cDowntownPad, ux * uz * 0.55);
    }

    // Arboretum riparian zone & creek bed shading
    if (wx >= WATER_MIN_X - 20 && wx <= WATER_MAX_X + 20) {
      const dz = Math.abs(wz - zWater(wx));
      if (dz < 44) {
        const rip = 1 - smoothstep(18, 44, dz);
        cTmp.lerp(cRiparian, rip * 0.45);
      }
      if (dz < WATER_HALF_WIDTH) {
        const bank = 1 - smoothstep(11, WATER_HALF_WIDTH, dz);
        cTmp.lerp(cBankDirt, bank * 0.65);
        if (wy < -1.1) {
          cTmp.lerp(cCreekBed, smoothstep(-1.1, -2.5, wy) * 0.85);
        }
      }
    }

    // Arboretum Culvert Fence dry concrete basin
    const rc = Math.hypot(wx - CULVERT_CENTER.x, wz - CULVERT_CENTER.z);
    if (rc < CULVERT_RADIUS + 2) {
      const cw = 1 - smoothstep(14, CULVERT_RADIUS + 2, rc);
      cTmp.lerp(rc < 13 ? cCulvert : cCulvertDark, cw * 0.92);
    }

    // Silo Sub-Basement Speakeasy concrete court
    const rp = Math.hypot(wx - SILO_PIT_CENTER.x, wz - SILO_PIT_CENTER.z);
    if (rp < 22) {
      const pw = 1 - smoothstep(9, 22, rp);
      cTmp.lerp(rp < 9 ? cCulvertDark : cCulvert, pw * 0.94);
    }

    colors[i * 3] = cTmp.r;
    colors[i * 3 + 1] = cTmp.g;
    colors[i * 3 + 2] = cTmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.02,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'YoloPlainTerrain';
  mesh.receiveShadow = true;
  return mesh;
}

/** Build the curved shimmering Arboretum Waterway ribbon at y = -1.6m */
function buildWaterMesh() {
  const segX = 160;
  const halfW = 19.5;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= segX; i++) {
    const t = i / segX;
    const x = WATER_MIN_X + 20 + t * (WATER_MAX_X - WATER_MIN_X - 40);
    const zc = zWater(x);

    // Dip slightly under the dry concrete culvert basin so water never z-fights through the floor
    const zNorth = zc - halfW;
    const zSouth = zc + halfW;
    const dNorth = Math.hypot(x - CULVERT_CENTER.x, zNorth - CULVERT_CENTER.z);
    const dSouth = Math.hypot(x - CULVERT_CENTER.x, zSouth - CULVERT_CENTER.z);
    const yNorth = dNorth < CULVERT_RADIUS ? WATER_SURFACE_Y - 0.35 : WATER_SURFACE_Y;
    const ySouth = dSouth < CULVERT_RADIUS ? WATER_SURFACE_Y - 0.35 : WATER_SURFACE_Y;

    positions.push(x, yNorth, zNorth);
    positions.push(x, ySouth, zSouth);

    uvs.push(t * 28, 0);
    uvs.push(t * 28, 1);

    if (i < segX) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(P.arboretumWater),
    emissive: new THREE.Color(0x0b2530),
    emissiveIntensity: 0.25,
    roughness: 0.2,
    metalness: 0.22,
    transparent: true,
    opacity: 0.86,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'ArboretumWaterway';
  mesh.receiveShadow = true;
  return mesh;
}

/** Helper: append a colored axis-aligned box into flat merge arrays */
function pushBox(out, cx, cy, cz, sx, sy, sz, color) {
  const hx = sx * 0.5;
  const hy = sy * 0.5;
  const hz = sz * 0.5;
  const base = out.pos.length / 3;

  // 6 faces * 4 verts
  const faces = [
    // +Y
    { n: [0, 1, 0], v: [[-hx, hy, -hz], [-hx, hy, hz], [hx, hy, hz], [hx, hy, -hz]] },
    // -Y
    { n: [0, -1, 0], v: [[-hx, -hy, hz], [-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz]] },
    // +X
    { n: [1, 0, 0], v: [[hx, -hy, hz], [hx, -hy, -hz], [hx, hy, -hz], [hx, hy, hz]] },
    // -X
    { n: [-1, 0, 0], v: [[-hx, -hy, -hz], [-hx, -hy, hz], [-hx, hy, hz], [-hx, hy, -hz]] },
    // +Z
    { n: [0, 0, 1], v: [[-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz]] },
    // -Z
    { n: [0, 0, -1], v: [[hx, -hy, -hz], [-hx, -hy, -hz], [-hx, hy, -hz], [hx, hy, -hz]] },
  ];

  let vOffset = base;
  for (let f = 0; f < faces.length; f++) {
    const face = faces[f];
    for (let k = 0; k < 4; k++) {
      const v = face.v[k];
      out.pos.push(cx + v[0], cy + v[1], cz + v[2]);
      out.norm.push(face.n[0], face.n[1], face.n[2]);
      out.col.push(color.r, color.g, color.b);
    }
    out.idx.push(vOffset, vOffset + 1, vOffset + 2, vOffset, vOffset + 2, vOffset + 3);
    vOffset += 4;
  }
}

/** Build merged Arboretum footbridges + concrete culvert apron + Silo pit floor trim (1 draw call) */
function buildStructuresMesh() {
  const out = { pos: [], norm: [], col: [], idx: [] };

  const cWoodDeck = new THREE.Color(0x9b7653);
  const cWoodRail = new THREE.Color(0x6e4e35);
  const cConcrete = new THREE.Color(P.deathStarConcrete);
  const cConcreteDark = new THREE.Color(P.concreteShadow);
  const cGoldTrim = new THREE.Color(P.aggieGold);

  // 1. Three Arboretum wooden/concrete footbridges
  for (const b of BRIDGES) {
    const zc = zWater(b.x);
    const spanZ = WATER_HALF_WIDTH * 2 + 4; // 52m
    const deckW = b.halfWidth * 2; // 9m

    // Main bridge deck sitting cleanly at y = 0 top surface
    pushBox(out, b.x, -0.18, zc, deckW, 0.36, spanZ, cWoodDeck);

    // Concrete curb edges & side railings
    for (const side of [-1, 1]) {
      const rx = b.x + side * (b.halfWidth - 0.2);
      pushBox(out, rx, 0.08, zc, 0.35, 0.2, spanZ, cConcrete);
      // Top & mid rail beams
      pushBox(out, rx, 1.02, zc, 0.16, 0.14, spanZ, cWoodRail);
      pushBox(out, rx, 0.56, zc, 0.12, 0.1, spanZ, cWoodRail);

      // Rail posts every 6m
      for (let dz = -24; dz <= 24; dz += 6) {
        pushBox(out, rx, 0.54, zc + dz, 0.22, 1.08, 0.22, cWoodRail);
      }
    }

    // Concrete support piers descending into creek bed
    for (const dz of [-14, 0, 14]) {
      for (const side of [-1, 1]) {
        pushBox(out, b.x + side * (b.halfWidth - 1.1), -1.7, zc + dz, 0.7, 3.0, 0.7, cConcreteDark);
      }
    }
  }

  // 2. Arboretum Culvert concrete basin floor pad & drainage headwall accents at ARBORETUM_FENCE
  pushBox(out, CULVERT_CENTER.x, CULVERT_FLOOR_Y - 0.14, CULVERT_CENTER.z, 22, 0.28, 22, cConcrete);
  // Decorative concrete culvert wing walls on the west & east sides (leaving N/S rideable ramps open)
  pushBox(out, CULVERT_CENTER.x - 11.5, CULVERT_FLOOR_Y + 0.75, CULVERT_CENTER.z, 1.2, 1.5, 16, cConcreteDark);
  pushBox(out, CULVERT_CENTER.x + 11.5, CULVERT_FLOOR_Y + 0.75, CULVERT_CENTER.z, 1.2, 1.5, 16, cConcreteDark);

  // 3. Silo Sub-Basement Speakeasy sunken concrete court floor & rim curb at (-290, 360)
  pushBox(out, SILO_PIT_CENTER.x, SILO_PIT_FLOOR_Y - 0.12, SILO_PIT_CENTER.z, 14.5, 0.24, 14.5, cConcreteDark);
  // Subtle Aggie Gold neon trim strip around sunken floor perimeter
  pushBox(out, SILO_PIT_CENTER.x, SILO_PIT_FLOOR_Y + 0.04, SILO_PIT_CENTER.z - 7.1, 14.2, 0.08, 0.18, cGoldTrim);
  pushBox(out, SILO_PIT_CENTER.x, SILO_PIT_FLOOR_Y + 0.04, SILO_PIT_CENTER.z + 7.1, 14.2, 0.08, 0.18, cGoldTrim);
  pushBox(out, SILO_PIT_CENTER.x - 7.1, SILO_PIT_FLOOR_Y + 0.04, SILO_PIT_CENTER.z, 0.18, 0.08, 14.2, cGoldTrim);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(out.pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(out.norm, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(out.col, 3));
  geo.setIndex(out.idx);

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.85,
    metalness: 0.05,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'TerrainBridgesAndCulverts';
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function createTerrain(scene) {
  const group = new THREE.Group();
  group.name = 'DavisTerrainGroup';

  const groundMesh = buildGroundMesh();
  const waterMesh = buildWaterMesh();
  const structuresMesh = buildStructuresMesh();

  // The western farms extend beyond the detailed corridor terrain.
  const outskirts=new THREE.Mesh(new THREE.PlaneGeometry(16000,7500),
    new THREE.MeshStandardMaterial({color:STYLE_GUIDE.palette.yoloTurf}));
  outskirts.rotation.x=-Math.PI/2;
  outskirts.position.set(-4000,-.12,900);
  group.add(groundMesh, waterMesh, structuresMesh,outskirts);
  scene.add(group);

  let shimmerTime = 0;

  function update(dt) {
    shimmerTime += Math.min(0.1, dt || 0);
    // Subtle shimmering ripple feel on the Arboretum creek surface
    waterMesh.position.y = Math.sin(shimmerTime * 1.6) * 0.035;
    waterMesh.material.emissiveIntensity = 0.22 + Math.sin(shimmerTime * 2.3) * 0.07;
    waterMesh.material.roughness = 0.18 + Math.sin(shimmerTime * 1.9 + 1.1) * 0.04;
  }

  return {
    getGroundHeight,
    isWater,
    update,
  };
}
