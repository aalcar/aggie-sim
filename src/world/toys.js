/**
 * Aggie Simulator — Open-World 3D Arcade Toys, Stunt Ramps, Boost Strips,
 * Collectible Golden Aggie Tokens, Towering Sky-Beams & Crazy-Taxi 3D GPS Arrow.
 * Low-draw-call InstancedMesh architecture (~12 total draw calls).
 * Pure ES Module — uses `three` via browser importmap.
 */
import * as THREE from 'three';
import { FENCER, SAC, STOPS } from './rail.js';
import { STORE_PLACEMENTS } from './storefronts.js';
import {
  CAMPUS_LANDMARKS,
  PARODY_TARGETS,
  DavisBus,
  latLonToWorld,
} from '../../contracts/WORLD_CONTRACT.js';
import { STYLE_GUIDE } from '../../contracts/STYLE_GUIDE.js';

const P = STYLE_GUIDE.palette;

const TOKEN_RESPAWN_SECONDS = 45.0;
const TOKEN_STREAK_WINDOW = 3.5;
const RAMP_COOLDOWN_SECONDS = 1.4;
const BOOST_COOLDOWN_SECONDS = 1.8;
const OBJECTIVE_EMIT_INTERVAL = 0.25; // ~4 Hz

function safeGroundY(terrain, x, z) {
  if (terrain && typeof terrain.getGroundHeight === 'function') {
    const h = terrain.getGroundHeight(x, z);
    return Number.isFinite(h) ? h : 0;
  }
  return 0;
}

function shortestAngleDiff(from, to) {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * Unit stunt-ramp wedge geometry:
 *  - Width: x in [-0.5, +0.5]
 *  - Length: z in [-0.5, +0.5] (+0.5 = entry base, -0.5 = high launch lip)
 *  - Height: y in [0, 1.0] (rises toward local -Z so Three.js yaw matches forward = (-sin, -cos))
 */
function createUnitRampGeometry() {
  const positions = [];
  const uvs = [];

  const pushTri = (a, b, c, ua, ub, uc) => {
    positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    uvs.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
  };
  const pushQuad = (a, b, c, d, ua, ub, uc, ud) => {
    pushTri(a, b, c, ua, ub, uc);
    pushTri(a, c, d, ua, uc, ud);
  };

  const FLB = [-0.5, 0.0, -0.5];
  const FRB = [0.5, 0.0, -0.5];
  const FLT = [-0.5, 1.0, -0.5];
  const FRT = [0.5, 1.0, -0.5];
  const BLB = [-0.5, 0.0, 0.5];
  const BRB = [0.5, 0.0, 0.5];
  const BLT = [-0.5, 0.06, 0.5];
  const BRT = [0.5, 0.06, 0.5];

  // Top sloped deck (stripes & chevrons point up toward launch lip at v = 1)
  pushQuad(BLT, BRT, FRT, FLT, [0, 0], [1, 0], [1, 1], [0, 1]);
  // Front vertical launch wall (-Z)
  pushQuad(FRB, FLB, FLT, FRT, [0, 0], [1, 0], [1, 0.25], [0, 0.25]);
  // Back low entry bevel (+Z)
  pushQuad(BLB, BRB, BRT, BLT, [0, 0], [1, 0], [1, 0.08], [0, 0.08]);
  // Right flank (+X)
  pushQuad(BRB, FRB, FRT, BRT, [0, 0], [1, 0], [1, 0.35], [0, 0.08]);
  // Left flank (-X)
  pushQuad(FLB, BLB, BLT, FLT, [0, 0], [1, 0], [1, 0.08], [0, 0.35]);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

/** Procedural Aggie Navy & Gold striped stunt ramp surface texture */
function createRampTexture() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Deep Aggie Navy base
  ctx.fillStyle = '#022851';
  ctx.fillRect(0, 0, 256, 512);

  // Subtle asphalt center grip strip
  ctx.fillStyle = '#093464';
  ctx.fillRect(36, 0, 184, 512);

  // Bold yellow/navy diagonal hazard border stripes on left & right edges
  ctx.fillStyle = '#FFBF00';
  for (let y = -64; y < 576; y += 44) {
    // Left hazard rail stripe
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(32, y - 22);
    ctx.lineTo(32, y);
    ctx.lineTo(0, y + 22);
    ctx.closePath();
    ctx.fill();

    // Right hazard rail stripe
    ctx.beginPath();
    ctx.moveTo(256, y);
    ctx.lineTo(224, y - 22);
    ctx.lineTo(224, y);
    ctx.lineTo(256, y + 22);
    ctx.closePath();
    ctx.fill();
  }

  // Upward-pointing Aggie Gold launch chevrons (canvas y=0 is v=1 launch lip!)
  ctx.strokeStyle = '#FFBF00';
  ctx.lineWidth = 22;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let cy = 82; cy <= 430; cy += 108) {
    ctx.beginPath();
    ctx.moveTo(62, cy + 44);
    ctx.lineTo(128, cy);
    ctx.lineTo(194, cy + 44);
    ctx.stroke();
  }

  // Bright gold top launch strip right at the lip (y = 0..24)
  ctx.fillStyle = '#FFD84D';
  ctx.fillRect(0, 0, 256, 26);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Procedural scrolling cyan-gold turbo boost chevron texture */
function createBoostStripTexture() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#061a2e';
  ctx.fillRect(0, 0, 128, 256);

  // Glowing side rails
  ctx.fillStyle = '#00e5ff';
  ctx.fillRect(4, 0, 8, 256);
  ctx.fillRect(116, 0, 8, 256);

  // Two stacked scrolling chevrons (pointing up toward y=0 / local -Z)
  for (let i = 0; i < 2; i++) {
    const oy = i * 128;
    // Outer cyan glow chevron
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 22;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(24, oy + 96);
    ctx.lineTo(64, oy + 32);
    ctx.lineTo(104, oy + 96);
    ctx.stroke();

    // Inner Aggie Gold hot core chevron
    ctx.strokeStyle = '#ffdf4d';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(28, oy + 94);
    ctx.lineTo(64, oy + 36);
    ctx.lineTo(100, oy + 94);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 2);
  tex.anisotropy = 4;
  return tex;
}

/** Soft vertical fade + subtle streak texture for towering destination sky-beams */
function createSkyBeamTexture() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, 'rgba(255,255,255,0.0)');
  grad.addColorStop(0.25, 'rgba(255,255,255,0.45)');
  grad.addColorStop(0.75, 'rgba(255,255,255,0.85)');
  grad.addColorStop(0.95, 'rgba(255,255,255,1.0)');
  grad.addColorStop(1.0, 'rgba(255,255,255,0.2)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 256);

  // Subtle vertical luminous core bands around cylinder circumference
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fillRect(10, 0, 8, 256);
  ctx.fillRect(42, 0, 10, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/** Sleek Crazy-Taxi style 3D chevron arrow pointing along local -Z */
function createGpsArrowGeometry() {
  const shape = new THREE.Shape();
  // 2D shape in XY; rotated onto XZ so +Y becomes -Z (forward tip)
  shape.moveTo(0, 0.95);      // Sharp forward tip
  shape.lineTo(0.78, -0.35);  // Right wing tip
  shape.lineTo(0.32, -0.18);  // Right inner notch
  shape.lineTo(0.32, -0.82);  // Right tail
  shape.lineTo(-0.32, -0.82); // Left tail
  shape.lineTo(-0.32, -0.18); // Left inner notch
  shape.lineTo(-0.78, -0.35); // Left wing tip
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  geo.center();
  // Rotate so shape +Y points toward local -Z and extrusion thickness is along Y
  geo.rotateX(-Math.PI / 2);
  return geo;
}

/** Procedural blue-and-gold UC Davis Lore Plaque emblem texture (uncollected or golden-checkmarked) */
function createLorePlaqueTexture(unlocked = false) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  if (unlocked) {
    grad.addColorStop(0, '#5a4106');
    grad.addColorStop(0.5, '#c48d09');
    grad.addColorStop(1, '#3b2903');
  } else {
    grad.addColorStop(0, '#022851');
    grad.addColorStop(0.5, '#094385');
    grad.addColorStop(1, '#021d3b');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Double Aggie Gold border frame
  ctx.strokeStyle = unlocked ? '#FFE97D' : '#FFBF00';
  ctx.lineWidth = 14;
  ctx.strokeRect(12, 12, 232, 232);
  ctx.strokeStyle = unlocked ? '#FFF4BD' : '#32D7FF';
  ctx.lineWidth = 4;
  ctx.strokeRect(26, 26, 204, 204);

  // Header
  ctx.fillStyle = unlocked ? '#FFF7D1' : '#FFBF00';
  ctx.font = 'bold 26px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('UC DAVIS', 128, 62);

  // Center icon: glowing '?' or golden checkmark
  ctx.fillStyle = unlocked ? '#FFE97D' : '#FFFFFF';
  ctx.font = 'bold 96px Inter, sans-serif';
  ctx.fillText(unlocked ? '✓' : '★', 128, 138);

  // Footer label
  ctx.fillStyle = unlocked ? '#FFF0A8' : '#32D7FF';
  ctx.font = 'bold 22px Inter, sans-serif';
  ctx.fillText(unlocked ? 'LORE FOUND' : 'DAVIS LORE', 128, 204);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const shieldsWorld = latLonToWorld(CAMPUS_LANDMARKS.SHIELDS_LIBRARY.lat, CAMPUS_LANDMARKS.SHIELDS_LIBRARY.lon);
const deathStarWorld = latLonToWorld(CAMPUS_LANDMARKS.DEATH_STAR.lat, CAMPUS_LANDMARKS.DEATH_STAR.lon);
const siloWorld = latLonToWorld(CAMPUS_LANDMARKS.SILO_CASINO.lat, CAMPUS_LANDMARKS.SILO_CASINO.lon);
const cowsWorld = latLonToWorld(CAMPUS_LANDMARKS.TERCERO_COWS.lat, CAMPUS_LANDMARKS.TERCERO_COWS.lon);
const fenceWorld = latLonToWorld(CAMPUS_LANDMARKS.ARBORETUM_FENCE.lat, CAMPUS_LANDMARKS.ARBORETUM_FENCE.lon);
const depotWorld = latLonToWorld(CAMPUS_LANDMARKS.AMTRAK_DEPOT.lat, CAMPUS_LANDMARKS.AMTRAK_DEPOT.lon);
const crazyWorld = latLonToWorld(PARODY_TARGETS.CRAZY_DEEDS.lat, PARODY_TARGETS.CRAZY_DEEDS.lon);

// ===========================================================================
// STATIC DEFINITIONS: 12 STUNT RAMPS, 10 TURBO BOOST STRIPS & 10 LORE PLAQUES
// ===========================================================================
export const RAMP_SPECS = [
  { id: 'quad_south', name: 'West Quad Lawn Jump', x: -22.0, z: 52.0, yaw: -2.9227, width: 7.5, length: 11.0, height: 2.6, launchVy: 13.5, boostSpeed: 38 },
  { id: 'quad_death_star', name: 'North Quad Boulevard Launch', x: -12.0, z: -132.5, yaw: -1.3437, width: 7.0, length: 10.5, height: 2.5, launchVy: 13.0, boostSpeed: 38 },
  { id: 'shields_plaza', name: 'Shields Avenue Eastbound Ramp', x: -125.0, z: 197.8, yaw: -1.3466, width: 7.5, length: 11.0, height: 2.6, launchVy: 13.5, boostSpeed: 40 },
  { id: 'arboretum_south', name: 'Arboretum Creek Mega Jump (South)', x: 30.0, z: 422.0, yaw: Math.PI, width: 9.0, length: 14.0, height: 3.8, launchVy: 18.5, boostSpeed: 48 },
  { id: 'arboretum_north', name: 'Arboretum Creek Mega Jump (North)', x: 30.0, z: 492.0, yaw: 0, width: 9.0, length: 14.0, height: 3.8, launchVy: 18.5, boostSpeed: 48 },
  { id: 'silo_circle', name: 'Silo Hutchison Eastbound Launch', x: -176.0, z: 314.0, yaw: -1.5795, width: 7.0, length: 10.5, height: 2.5, launchVy: 13.5, boostSpeed: 40 },
  { id: 'silo_roof', name: 'Hutchison Westbound Mega Jump', x: -356.0, z: 311.8, yaw: 1.5385, width: 7.0, length: 11.0, height: 2.8, launchVy: 14.5, boostSpeed: 42 },
  { id: 'tercero_cows', name: 'Tercero Cow Pasture Jump', x: -746.0, z: 611.0, yaw: Math.PI * 0.5, width: 7.5, length: 11.0, height: 2.6, launchVy: 14.0, boostSpeed: 40 },
  { id: 'death_star_courtyard', name: 'East Quad Avenue Southbound Launch', x: 58.5, z: -92.0, yaw: -2.9139, width: 7.0, length: 10.5, height: 2.6, launchVy: 14.0, boostSpeed: 40 },
  { id: 'corridor_highway', name: '2nd Street Corridor Highway Jump', x: 472.0, z: -90.6, yaw: -1.3508, width: 8.5, length: 13.0, height: 3.2, launchVy: 16.0, boostSpeed: 46 },
  { id: 'g_street_entry', name: '2nd Street G St. Approach Launch', x: 834.0, z: -172.3, yaw: -1.3603, width: 8.0, length: 12.0, height: 3.0, launchVy: 15.0, boostSpeed: 44 },
  { id: 'amtrak_rail', name: 'Amtrak Depot Rail Jump', x: 990.0, z: -175.0, yaw: -Math.PI * 0.5, width: 8.0, length: 12.0, height: 3.2, launchVy: 16.0, boostSpeed: 45 },
];

export const BOOST_PAD_SPECS = [
  { id: 'boost_mu_launch', name: 'East Quad Lawn Turbo Strip', x: 24.0, z: 26.0, yaw: -2.9227, width: 4.8, length: 9.5 },
  { id: 'boost_quad_mid', name: 'East Quad Northbound Turbo Strip', x: 42.0, z: 118.0, yaw: 0.2189, width: 4.8, length: 9.5 },
  { id: 'boost_quad_east', name: 'East Quad Death Star Express Strip', x: 84.5, z: 22.0, yaw: 0.2285, width: 4.8, length: 9.5 },
  { id: 'boost_death_star_east', name: 'East Corridor Boost', x: 315.0, z: 25.0, yaw: -Math.PI * 0.42, width: 4.8, length: 9.5 },
  { id: 'boost_corridor_mid', name: '2nd Street Highway Boost', x: 572.0, z: -114.2, yaw: -1.3471, width: 4.8, length: 9.5 },
  { id: 'boost_g_street', name: 'G Street Plaza Getaway Strip', x: 895.0, z: -310.0, yaw: 0.2159, width: 4.8, length: 9.5 },
  { id: 'boost_quad_silo', name: 'Hutchison Silo Approach Boost', x: -110.0, z: 314.6, yaw: 1.5591, width: 4.8, length: 9.5 },
  { id: 'boost_silo_circle', name: 'Silo Hutchison Terminal Turbo', x: -268.0, z: 312.8, yaw: 1.5636, width: 4.8, length: 9.5 },
  { id: 'boost_arboretum_run', name: 'Mrak Mall Arboretum Run-Up', x: -4.0, z: 345.0, yaw: -2.9229, width: 5.2, length: 9.5 },
  { id: 'boost_arboretum_escape', name: 'Arboretum Drive Escape Strip', x: 185.0, z: 522.0, yaw: -0.2768, width: 4.8, length: 9.5 },
];

export const LORE_PLAQUE_SPECS = [
  { id: 'LORE_GUNROCK', title: 'Gunrock the Mustang', x: -10, z: 10 },
  { id: 'LORE_EGGHEADS', title: 'Shields Egghead Sculptures', x: shieldsWorld.x + 18, z: shieldsWorld.z - 6 },
  { id: 'LORE_DEATH_STAR', title: 'The Death Star Architect Myth', x: deathStarWorld.x, z: deathStarWorld.z },
  { id: 'LORE_CHEETO', title: 'Cheeto the Physics Cat', x: -52, z: 145 },
  { id: 'LORE_BIKE_CIRCLE', title: 'Silo Bike Circle Survival Rules', x: -245, z: 315 },
  { id: 'LORE_SPEAKEASY', title: 'The Silo Sub-Basement Speakeasy', x: siloWorld.x + 12, z: siloWorld.z + 12 },
  { id: 'LORE_COW_WIND', title: 'Tercero Cow Wind Forecast', x: cowsWorld.x, z: cowsWorld.z + 22 },
  { id: 'LORE_TURKEY_WAR', title: 'The Great Davis Wild Turkey Turf War', x: fenceWorld.x - 28, z: fenceWorld.z - 22 },
  { id: 'LORE_2AM_HEIST', title: 'The 2026 G Street 30-Second Heist', x: crazyWorld.x - 14, z: crazyWorld.z + 8 },
  { id: 'LORE_UNITRANS', title: '1967 Vintage London Double-Deckers', x: depotWorld.x - 26, z: depotWorld.z + 16 },
];

// 28 ground-trail coins + 32 midair ramp-arc coins (8 ramps x 4) = 60 Golden Aggie Tokens
const GROUND_TOKEN_COORDS = [
  // MU Spawn -> Boost Strip -> Quad South Ramp (5 coins right in front of spawn!)
  [0, 14], [0, 22], [0, 34], [0, 44], [0, 54],
  // Quad -> Shields Plaza (4 coins)
  [10, 112], [14, 138], [18, 165], [22, 190],
  // Shields -> Arboretum Run-Up (4 coins)
  [32, 275], [38, 310], [42, 345], [42, 385],
  // Quad -> Death Star (4 coins)
  [55, -5], [71, -25], [79, -55], [110, -85],
  // Shields -> Silo Bike Circle (5 coins)
  [-60, 225], [-120, 210], [-200, 295], [-260, 322], [-287, 345],
  // Death Star -> Corridor -> Downtown G Street (6 coins)
  [315, 25], [405, -22], [565, -116], [680, -155], [770, -172], [892, -242],
];

const ARC_RAMP_IDS = [
  'quad_south',
  'quad_death_star',
  'shields_plaza',
  'arboretum_south',
  'arboretum_north',
  'silo_circle',
  'corridor_highway',
  'g_street_entry',
];

export function createToys(scene, terrain, { bus = DavisBus } = {}) {
  const root = new THREE.Group();
  root.name = 'AggieArcadeToys';
  scene.add(root);

  /** @type {{ geometries: any[], materials: any[], textures: any[] }} */
  const disposables = { geometries: [], materials: [], textures: [] };
  const trackGeo = (g) => { disposables.geometries.push(g); return g; };
  const trackMat = (m) => { disposables.materials.push(m); return m; };
  const trackTex = (t) => { if (t) disposables.textures.push(t); return t; };

  const dummy = new THREE.Object3D();
  const subDummy = new THREE.Object3D();
  const matA = new THREE.Matrix4();
  const matB = new THREE.Matrix4();

  // =========================================================================
  // A. STUNT RAMPS & MEGA JUMP PADS (12 ramps, 3 InstancedMeshes)
  // =========================================================================
  const ramps = RAMP_SPECS.map((spec) => Object.assign({}, spec, {
    groundY: safeGroundY(terrain, spec.x, spec.z),
    cooldown: 0,
  }));

  const rampTex = trackTex(createRampTexture());
  const rampGeo = trackGeo(createUnitRampGeometry());
  const rampMat = trackMat(new THREE.MeshStandardMaterial({
    color: rampTex ? 0xffffff : P.aggieNavy,
    map: rampTex,
    roughness: 0.45,
    metalness: 0.18,
  }));

  const lipGeo = trackGeo(new THREE.BoxGeometry(1.02, 0.18, 0.36));
  const lipMat = trackMat(new THREE.MeshStandardMaterial({
    color: P.aggieGold,
    emissive: P.aggieGold,
    emissiveIntensity: 1.5,
    roughness: 0.22,
    metalness: 0.35,
  }));

  const railGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.22, 1.0));
  const railMat = trackMat(new THREE.MeshStandardMaterial({
    color: P.aggieGold,
    emissive: 0x664400,
    emissiveIntensity: 0.45,
    roughness: 0.35,
    metalness: 0.3,
  }));

  const rampInst = new THREE.InstancedMesh(rampGeo, rampMat, ramps.length);
  const lipInst = new THREE.InstancedMesh(lipGeo, lipMat, ramps.length);
  const railInst = new THREE.InstancedMesh(railGeo, railMat, ramps.length * 2);
  rampInst.castShadow = true;
  rampInst.receiveShadow = true;

  for (let i = 0; i < ramps.length; i++) {
    const r = ramps[i];
    // Body wedge
    dummy.position.set(r.x, r.groundY, r.z);
    dummy.rotation.set(0, r.yaw, 0);
    dummy.scale.set(r.width, r.height, r.length);
    dummy.updateMatrix();
    rampInst.setMatrixAt(i, dummy.matrix);

    // Unscaled local frame for exact lip & side rail placement
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    matA.copy(dummy.matrix);

    // Glowing gold launch chevron edge along the high lip (z = -length/2)
    subDummy.position.set(0, r.height + 0.04, -r.length * 0.5 + 0.16);
    subDummy.rotation.set(0, 0, 0);
    subDummy.scale.set(r.width, 1, 1);
    subDummy.updateMatrix();
    matB.multiplyMatrices(matA, subDummy.matrix);
    lipInst.setMatrixAt(i, matB);

    // Left & right angled side bumper rails following the ramp slope
    const slopeAngle = Math.atan2(r.height - 0.06, r.length);
    const slopeLen = Math.hypot(r.length, r.height - 0.06);
    const midY = (r.height + 0.06) * 0.5 + 0.08;

    subDummy.position.set(-r.width * 0.5 + 0.09, midY, 0);
    subDummy.rotation.set(slopeAngle, 0, 0);
    subDummy.scale.set(1, 1, slopeLen);
    subDummy.updateMatrix();
    matB.multiplyMatrices(matA, subDummy.matrix);
    railInst.setMatrixAt(i * 2, matB);

    subDummy.position.set(r.width * 0.5 - 0.09, midY, 0);
    subDummy.updateMatrix();
    matB.multiplyMatrices(matA, subDummy.matrix);
    railInst.setMatrixAt(i * 2 + 1, matB);
  }
  rampInst.instanceMatrix.needsUpdate = true;
  lipInst.instanceMatrix.needsUpdate = true;
  railInst.instanceMatrix.needsUpdate = true;
  root.add(rampInst, lipInst, railInst);

  // =========================================================================
  // B. UC DAVIS TURBO BIKE-LANE BOOST STRIPS (10 glowing chevron pads, 2 InstancedMeshes)
  // =========================================================================
  const boostPads = BOOST_PAD_SPECS.map((spec) => Object.assign({}, spec, {
    groundY: safeGroundY(terrain, spec.x, spec.z),
    cooldown: 0,
  }));

  const boostTex = trackTex(createBoostStripTexture());
  const boostBaseGeo = trackGeo(new THREE.BoxGeometry(1, 0.08, 1));
  const boostBaseMat = trackMat(new THREE.MeshStandardMaterial({
    color: P.aggieNavy,
    roughness: 0.5,
    metalness: 0.4,
  }));

  const boostGlowGeo = trackGeo(new THREE.PlaneGeometry(0.92, 0.96));
  boostGlowGeo.rotateX(-Math.PI / 2);
  const boostGlowMat = trackMat(new THREE.MeshStandardMaterial({
    color: boostTex ? 0xffffff : 0x00e5ff,
    map: boostTex,
    emissive: new THREE.Color(0x00e5ff),
    emissiveMap: boostTex,
    emissiveIntensity: 1.5,
    roughness: 0.2,
    metalness: 0.1,
  }));

  const boostBaseInst = new THREE.InstancedMesh(boostBaseGeo, boostBaseMat, boostPads.length);
  const boostGlowInst = new THREE.InstancedMesh(boostGlowGeo, boostGlowMat, boostPads.length);
  boostBaseInst.receiveShadow = true;

  for (let i = 0; i < boostPads.length; i++) {
    const p = boostPads[i];
    dummy.position.set(p.x, p.groundY + 0.04, p.z);
    dummy.rotation.set(0, p.yaw, 0);
    dummy.scale.set(p.width, 1, p.length);
    dummy.updateMatrix();
    boostBaseInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(p.x, p.groundY + 0.095, p.z);
    dummy.updateMatrix();
    boostGlowInst.setMatrixAt(i, dummy.matrix);
  }
  boostBaseInst.instanceMatrix.needsUpdate = true;
  boostGlowInst.instanceMatrix.needsUpdate = true;
  root.add(boostBaseInst, boostGlowInst);

  // =========================================================================
  // C. COLLECTIBLE GOLDEN AGGIE TOKENS (60 coins, SINGLE InstancedMesh!)
  // =========================================================================
  const tokens = [];
  const rampById = new Map(ramps.map((r) => [r.id, r]));

  // 1. 28 Ground trail tokens
  for (let i = 0; i < GROUND_TOKEN_COORDS.length; i++) {
    const [tx, tz] = GROUND_TOKEN_COORDS[i];
    const gy = safeGroundY(terrain, tx, tz);
    tokens.push({
      id: `token_trail_${i}`,
      x: tx,
      baseY: gy + 1.15,
      y: gy + 1.15,
      z: tz,
      phase: i * 0.55,
      respawnTimer: 0,
      scale: 1,
    });
  }

  // 2. 32 Midair ramp-arc tokens (8 key ramps x 4 coins per arc)
  for (let rIdx = 0; rIdx < ARC_RAMP_IDS.length; rIdx++) {
    const r = rampById.get(ARC_RAMP_IDS[rIdx]);
    if (!r) continue;
    const fx = -Math.sin(r.yaw);
    const fz = -Math.cos(r.yaw);
    const arcSpan = Math.max(16, r.launchVy * 1.45);
    const apexExtra = Math.max(2.6, r.launchVy * 0.24);
    for (let k = 0; k < 4; k++) {
      const u = (k + 0.5) / 4; // 0.125, 0.375, 0.625, 0.875
      const dist = r.length * 0.45 + u * arcSpan;
      const tx = r.x + fx * dist;
      const tz = r.z + fz * dist;
      const parabola = 4 * u * (1 - u); // 0 -> 1 -> 0
      const baseH = r.groundY + r.height + 0.9 + parabola * apexExtra;
      const safeMinH = safeGroundY(terrain, tx, tz) + 1.5;
      const y = Math.max(baseH, safeMinH);
      tokens.push({
        id: `token_arc_${r.id}_${k}`,
        x: tx,
        baseY: y,
        y,
        z: tz,
        phase: (rIdx * 4 + k) * 0.65,
        respawnTimer: 0,
        scale: 1,
      });
    }
  }

  const tokenGeo = trackGeo(new THREE.CylinderGeometry(0.58, 0.58, 0.16, 6));
  tokenGeo.rotateZ(Math.PI / 2); // Stand coin upright so spinning around Y shows golden face!
  const tokenMat = trackMat(new THREE.MeshStandardMaterial({
    color: P.aggieGold,
    emissive: P.aggieGold,
    emissiveIntensity: 0.95,
    roughness: 0.22,
    metalness: 0.72,
  }));

  const tokenInst = new THREE.InstancedMesh(tokenGeo, tokenMat, tokens.length);
  tokenInst.frustumCulled = false; // Tokens span the entire Davis world
  root.add(tokenInst);

  let totalCoins = 0;
  let coinStreak = 0;
  let coinStreakTimer = 0;

  // =========================================================================
  // C2. 10 GLOWING ROTATING BLUE-AND-GOLD UC DAVIS LORE PLAQUES
  // =========================================================================
  const lorePedestalGeo = trackGeo(new THREE.CylinderGeometry(0.42, 0.56, 0.85, 8));
  const lorePedestalMat = trackMat(new THREE.MeshStandardMaterial({
    color: P.aggieNavy,
    roughness: 0.45,
    metalness: 0.35,
  }));
  const lorePedestalInst = new THREE.InstancedMesh(lorePedestalGeo, lorePedestalMat, LORE_PLAQUE_SPECS.length);
  lorePedestalInst.castShadow = true;
  lorePedestalInst.receiveShadow = true;

  const loreHaloGeo = trackGeo(new THREE.RingGeometry(0.75, 1.08, 24));
  loreHaloGeo.rotateX(-Math.PI / 2);
  const loreHaloLockedMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0x32d7ff,
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const loreHaloUnlockedMat = trackMat(new THREE.MeshBasicMaterial({
    color: P.aggieGold,
    transparent: true,
    opacity: 0.25,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));

  const lorePlaqueGeo = trackGeo(new THREE.BoxGeometry(0.92, 0.92, 0.14));
  const loreTexLocked = trackTex(createLorePlaqueTexture(false));
  const loreTexUnlocked = trackTex(createLorePlaqueTexture(true));
  const lorePlaqueLockedMat = trackMat(new THREE.MeshStandardMaterial({
    color: loreTexLocked ? 0xffffff : P.aggieNavy,
    map: loreTexLocked,
    emissive: new THREE.Color(P.aggieGold),
    emissiveMap: loreTexLocked,
    emissiveIntensity: 0.95,
    roughness: 0.25,
    metalness: 0.35,
  }));
  const lorePlaqueUnlockedMat = trackMat(new THREE.MeshStandardMaterial({
    color: loreTexUnlocked ? 0xffffff : P.aggieGold,
    map: loreTexUnlocked,
    emissive: new THREE.Color(P.aggieGold),
    emissiveMap: loreTexUnlocked,
    emissiveIntensity: 0.45,
    roughness: 0.3,
    metalness: 0.55,
  }));

  /** @type {Array<{ id: string, x: number, z: number, baseY: number, phase: number, unlocked: boolean, plaqueMesh: any, haloMesh: any }>} */
  const lorePlaques = [];
  for (let i = 0; i < LORE_PLAQUE_SPECS.length; i++) {
    const spec = LORE_PLAQUE_SPECS[i];
    const gy = safeGroundY(terrain, spec.x, spec.z);

    dummy.position.set(spec.x, gy + 0.425, spec.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    lorePedestalInst.setMatrixAt(i, dummy.matrix);

    const plaqueMesh = new THREE.Mesh(lorePlaqueGeo, lorePlaqueLockedMat);
    plaqueMesh.name = `LorePlaque_${spec.id}`;
    plaqueMesh.position.set(spec.x, gy + 1.65, spec.z);
    plaqueMesh.castShadow = true;
    root.add(plaqueMesh);

    const haloMesh = new THREE.Mesh(loreHaloGeo, loreHaloLockedMat);
    haloMesh.position.set(spec.x, gy + 0.08, spec.z);
    haloMesh.renderOrder = 3;
    root.add(haloMesh);

    lorePlaques.push({
      id: spec.id,
      x: spec.x,
      z: spec.z,
      baseY: gy + 1.65,
      phase: i * 0.72,
      unlocked: false,
      plaqueMesh,
      haloMesh,
    });
  }
  lorePedestalInst.instanceMatrix.needsUpdate = true;
  lorePedestalInst.frustumCulled = false;
  root.add(lorePedestalInst);

  function applyUnlockedLore(unlockedIds) {
    const idSet = new Set(Array.isArray(unlockedIds) ? unlockedIds : []);
    for (let i = 0; i < lorePlaques.length; i++) {
      const lp = lorePlaques[i];
      const nextUnlocked = idSet.has(lp.id);
      if (lp.unlocked === nextUnlocked) continue;
      lp.unlocked = nextUnlocked;
      lp.plaqueMesh.material = nextUnlocked ? lorePlaqueUnlockedMat : lorePlaqueLockedMat;
      lp.haloMesh.material = nextUnlocked ? loreHaloUnlockedMat : loreHaloLockedMat;
    }
  }

  // =========================================================================
  // D. TOWERING VERTICAL DESTINATION SKY-BEAMS (Radius 2.2m, Height 130m)
  // =========================================================================
  const crazyDeedsPos = STORE_PLACEMENTS.CRAZY_DEEDS;
  const fencePos = latLonToWorld(CAMPUS_LANDMARKS.ARBORETUM_FENCE.lat, CAMPUS_LANDMARKS.ARBORETUM_FENCE.lon);
  const siloPos = latLonToWorld(CAMPUS_LANDMARKS.SILO_CASINO.lat, CAMPUS_LANDMARKS.SILO_CASINO.lon);
  const deathStarPos = latLonToWorld(CAMPUS_LANDMARKS.DEATH_STAR.lat, CAMPUS_LANDMARKS.DEATH_STAR.lon);

  const hideZones = Object.values(CAMPUS_LANDMARKS)
    .filter((l) => 'clearsHeat' in l && l.clearsHeat)
    .map((l) => Object.assign({
      id: l.id,
      name: l.name,
    }, latLonToWorld(l.lat, l.lon)));

  const BEAM_HEIGHT = 130;
  const beamGeo = trackGeo(new THREE.CylinderGeometry(2.2, 2.2, BEAM_HEIGHT, 14, 1, true));
  const beamTex = trackTex(createSkyBeamTexture());

  function makeSkyBeam(name, x, z, hexColor, initOpacity = 0.16) {
    const mat = trackMat(new THREE.MeshBasicMaterial({
      color: hexColor,
      map: beamTex,
      transparent: true,
      opacity: initOpacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    }));
    const mesh = new THREE.Mesh(beamGeo, mat);
    mesh.name = name;
    const gy = safeGroundY(terrain, x, z);
    mesh.position.set(x, gy + BEAM_HEIGHT * 0.5 - 1.0, z);
    mesh.frustumCulled = false;
    root.add(mesh);
    return { mesh, mat, baseX: x, baseZ: z };
  }

  const beamGStreet = makeSkyBeam('SkyBeam_GStreet', crazyDeedsPos.x, crazyDeedsPos.z, 0xffaa44, 0.12);
  const beamFence = makeSkyBeam('SkyBeam_ArboretumFence', fencePos.x, fencePos.z, P.aggieGold, 0.10);
  const beamSilo = makeSkyBeam('SkyBeam_SiloSpeakeasy', siloPos.x, siloPos.z, 0x00e5ff, 0.22);
  const beamDeathStar = makeSkyBeam('SkyBeam_DeathStar', deathStarPos.x, deathStarPos.z, 0x22ff88, 0.08);
  const beamPinned = makeSkyBeam('SkyBeam_PinnedWaypoint', 0, 0, 0x00f5d4, 0.42);
  beamPinned.mesh.visible = false;

  const colCrimson = new THREE.Color(0xff3b30);
  const colGold = new THREE.Color(P.aggieGold);
  const colWarmAmber = new THREE.Color(0xffaa44);
  const colCyan = new THREE.Color(0x00e5ff);
  const colEmerald = new THREE.Color(0x22ff88);
  const colMint = new THREE.Color(0x66e0a3);
  const colPinA = new THREE.Color(0x00f5d4);
  const colPinB = new THREE.Color(0xffd60a);

  // =========================================================================
  // E. CRAZY TAXI 3D FLOATING DIRECTIONAL GPS ARROW
  // =========================================================================
  const gpsArrowGeo = trackGeo(createGpsArrowGeometry());
  const gpsArrowMat = trackMat(new THREE.MeshStandardMaterial({
    color: P.aggieGold,
    emissive: P.aggieGold,
    emissiveIntensity: 1.15,
    roughness: 0.2,
    metalness: 0.45,
  }));
  const gpsArrowMesh = new THREE.Mesh(gpsArrowGeo, gpsArrowMat);
  gpsArrowMesh.name = 'CrazyTaxiGpsArrow';
  gpsArrowMesh.position.set(0, 3.4, 0);
  root.add(gpsArrowMesh);

  let arrowYaw = 0;
  let arrowInitialized = false;

  // =========================================================================
  // OBJECTIVE & BUS STATE TRACKING
  // =========================================================================
  /** @type {{ id: string, name: string, x: number, z: number } | null} */
  let pinnedTarget = null;
  let busHeistPhase = 'IDLE';
  let busHeatStars = 0;
  let busRobberyWindow = false;
  let objectiveEmitAccum = 0;

  let currentObjective = {
    label: 'CRUISE TO',
    targetName: CAMPUS_LANDMARKS.SILO_CASINO.name,
    distance: Math.round(Math.hypot(siloPos.x, siloPos.z)),
    x: siloPos.x,
    z: siloPos.z,
    tone: 'gold',
  };

  function setPinnedTarget(t) {
    if (!t || t.clear || !Number.isFinite(t.x) || !Number.isFinite(t.z)) {
      pinnedTarget = null;
      beamPinned.mesh.visible = false;
      return;
    }
    pinnedTarget = {
      id: t.id || 'pinned',
      name: t.name || 'Pinned Waypoint',
      x: t.x,
      z: t.z,
    };
    const gy = safeGroundY(terrain, pinnedTarget.x, pinnedTarget.z);
    beamPinned.mesh.position.set(pinnedTarget.x, gy + BEAM_HEIGHT * 0.5 - 1.0, pinnedTarget.z);
    beamPinned.mesh.visible = true;
  }

  let unbankedLoot=0;
  const unsubs = [];
  if (bus && typeof bus.on === 'function') {
    unsubs.push(bus.on('wallet:update',d=>{ unbankedLoot=d.unbankedLoot; }));
    unsubs.push(bus.on('gps:pin', (detail) => setPinnedTarget(detail)));
    unsubs.push(bus.on('heist:state', (detail) => {
      if (detail && typeof detail.phase === 'string') {
        busHeistPhase = detail.phase;
      }
    }));
    unsubs.push(bus.on('heat:change', (detail) => {
      if (Number.isFinite(detail?.stars)) {
        busHeatStars = detail.stars;
      }
    }));
    unsubs.push(bus.on('time:tick', (detail) => {
      if (typeof detail?.isRobberyWindow === 'boolean') {
        busRobberyWindow = detail.isRobberyWindow;
      }
    }));
    unsubs.push(bus.on('lore:update', (detail) => {
      if (detail && Array.isArray(detail.unlockedIds)) {
        applyUnlockedLore(detail.unlockedIds);
      }
    }));
  }

  function resolveObjective(px, pz, carryingRegister, heatStars, isRobberyWindow) {
    if(Math.hypot(px-SAC.x,pz-SAC.z)<200) {
      const sell=carryingRegister || unbankedLoot>0;
      const {x,z}=sell ? FENCER : STOPS[1];
      return {label:sell?'SELL LOOT':'RETURN TRAIN',targetName:sell?'Amtrak Fence':'Amtrak to Davis',
        distance:Math.round(Math.hypot(x-px,z-pz)),x,z,tone:'gold'};
    }
    // 1. User-pinned GPS target
    if (pinnedTarget) {
      return {
        label: 'GPS WAYPOINT',
        targetName: pinnedTarget.name,
        distance: Math.round(Math.hypot(pinnedTarget.x - px, pinnedTarget.z - pz)),
        x: pinnedTarget.x,
        z: pinnedTarget.z,
        tone: 'gold',
      };
    }

    // 2. Carrying a stolen register -> Arboretum Fence
    if (carryingRegister) {
      return {
        label: 'CRACK REGISTER',
        targetName: CAMPUS_LANDMARKS.ARBORETUM_FENCE.name,
        distance: Math.round(Math.hypot(fencePos.x - px, fencePos.z - pz)),
        x: fencePos.x,
        z: fencePos.z,
        tone: 'gold',
      };
    }

    // 3. Heat >= 2 -> Nearest Hide Zone
    if (heatStars >= 2 && hideZones.length > 0) {
      let nearest = hideZones[0];
      let bestDist = Infinity;
      for (let i = 0; i < hideZones.length; i++) {
        const hz = hideZones[i];
        const d = Math.hypot(hz.x - px, hz.z - pz);
        if (d < bestDist) {
          bestDist = d;
          nearest = hz;
        }
      }
      return {
        label: 'ESCAPE HEAT',
        targetName: nearest.name,
        distance: Math.round(bestDist),
        x: nearest.x,
        z: nearest.z,
        tone: 'good',
      };
    }

    // 4. 2:00-5:00 AM Robbery Window -> Downtown G Street (Crazy Deeds)
    if (isRobberyWindow) {
      return {
        label: '2AM HEIST WINDOW',
        targetName: PARODY_TARGETS.CRAZY_DEEDS.displayName,
        distance: Math.round(Math.hypot(crazyDeedsPos.x - px, crazyDeedsPos.z - pz)),
        x: crazyDeedsPos.x,
        z: crazyDeedsPos.z,
        tone: 'bad',
      };
    }

    // 5. Default -> Nearest fun landmark (Silo Speakeasy or Downtown G St.)
    const distSilo = Math.hypot(siloPos.x - px, siloPos.z - pz);
    const distGSt = Math.hypot(crazyDeedsPos.x - px, crazyDeedsPos.z - pz);
    // If player is already right at one, point toward the other so the arrow stays inviting!
    const pickSilo = (distSilo <= distGSt && distSilo > 40) || distGSt <= 40;
    if (pickSilo) {
      return {
        label: 'SLOTS & SPEAKEASY',
        targetName: CAMPUS_LANDMARKS.SILO_CASINO.name,
        distance: Math.round(distSilo),
        x: siloPos.x,
        z: siloPos.z,
        tone: 'gold',
      };
    }
    return {
      label: 'DOWNTOWN G ST.',
      targetName: PARODY_TARGETS.CRAZY_DEEDS.displayName,
      distance: Math.round(distGSt),
      x: crazyDeedsPos.x,
      z: crazyDeedsPos.z,
      tone: 'gold',
    };
  }

  // =========================================================================
  // COLLISION / INTERACTION QUERIES
  // =========================================================================
  function checkRampLaunch(x, z, y, speed) {
    if (!Number.isFinite(speed) || speed <= 8) return null;
    const py = Number.isFinite(y) ? y : 0;

    for (let i = 0; i < ramps.length; i++) {
      const r = ramps[i];
      if (r.cooldown > 0) continue;

      const dx = x - r.x;
      const dz = z - r.z;
      const maxReach = Math.max(r.width, r.length) * 0.75;
      if (Math.abs(dx) > maxReach || Math.abs(dz) > maxReach) continue;

      // Project into ramp local space (forward = (-sin(yaw), -cos(yaw)), right = (cos(yaw), -sin(yaw)))
      const sinY = Math.sin(r.yaw);
      const cosY = Math.cos(r.yaw);
      const localRight = dx * cosY - dz * sinY;
      const localForward = -dx * sinY - dz * cosY;

      if (
        Math.abs(localRight) <= r.width * 0.56 &&
        localForward >= -r.length * 0.42 &&
        localForward <= r.length * 0.56 &&
        py >= r.groundY - 2.0 &&
        py <= r.groundY + r.height + 2.8
      ) {
        r.cooldown = RAMP_COOLDOWN_SECONDS;
        return {
          hit: true,
          ramp: r,
          launchVy: r.launchVy,
          boostSpeed: r.boostSpeed,
        };
      }
    }
    return null;
  }

  function checkBoostPad(x, z) {
    for (let i = 0; i < boostPads.length; i++) {
      const p = boostPads[i];
      if (p.cooldown > 0) continue;

      const dx = x - p.x;
      const dz = z - p.z;
      const maxReach = Math.max(p.width, p.length) * 0.75;
      if (Math.abs(dx) > maxReach || Math.abs(dz) > maxReach) continue;

      const sinY = Math.sin(p.yaw);
      const cosY = Math.cos(p.yaw);
      const localRight = dx * cosY - dz * sinY;
      const localForward = -dx * sinY - dz * cosY;

      if (
        Math.abs(localRight) <= p.width * 0.6 &&
        Math.abs(localForward) <= p.length * 0.55
      ) {
        p.cooldown = BOOST_COOLDOWN_SECONDS;
        return {
          hit: true,
          pad: p,
          speedBoost: 16,
          duration: 2.2,
        };
      }
    }
    return null;
  }

  function collectTokensNear(x, y, z, magnetRadius = 3.2) {
    const r = Math.max(0.5, Number(magnetRadius) || 3.2);
    const py = Number.isFinite(y) ? y + 0.9 : 0.9; // Bias toward player chest/bike center
    let collectedCount = 0;
    let lastX = x;
    let lastY = py;
    let lastZ = z;

    for (let i = 0; i < tokens.length; i++) {
      const tk = tokens[i];
      if (tk.respawnTimer > 0) continue;
      const dx = tk.x - x;
      const dy = (tk.y - py) * 0.85;
      const dz = tk.z - z;
      if (dx * dx + dy * dy + dz * dz <= r * r) {
        tk.respawnTimer = TOKEN_RESPAWN_SECONDS;
        tk.scale = 0;
        collectedCount += 1;
        totalCoins += 1;
        coinStreak = coinStreakTimer > 0 ? coinStreak + 1 : 1;
        coinStreakTimer = TOKEN_STREAK_WINDOW;
        lastX = tk.x;
        lastY = tk.y;
        lastZ = tk.z;
      }
    }

    if (collectedCount > 0 && bus && typeof bus.emit === 'function') {
      bus.emit('toy:token', {
        count: collectedCount,
        streak: coinStreak,
        totalCollected: totalCoins,
        x: lastX,
        y: lastY,
        z: lastZ,
      });
    }

    return {
      collectedCount,
      totalCoins,
      streak: coinStreak,
    };
  }

  function getObjective() {
    return { ...currentObjective };
  }

  // =========================================================================
  // MAIN ANIMATION UPDATE
  // =========================================================================
  let clock = 0;
  let toyTick = 0;

  /**
   * @param {number} dt
   * @param {any} [playerState] player snapshot from the controller (shape varies by caller)
   * @param {any} [lightingState]
   */
  function update(dt, playerState = null, lightingState = null) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
    clock += safeDt;
    toyTick += 1;
    const hasPlayer = Boolean(playerState && Number.isFinite(playerState.x) && Number.isFinite(playerState.z));
    const px = hasPlayer ? playerState.x : 0;
    const pz = hasPlayer ? playerState.z : 0;

    // 1. Tick ramp, boost-pad, and coin streak cooldowns
    for (let i = 0; i < ramps.length; i++) {
      if (ramps[i].cooldown > 0) ramps[i].cooldown = Math.max(0, ramps[i].cooldown - safeDt);
    }
    for (let i = 0; i < boostPads.length; i++) {
      if (boostPads[i].cooldown > 0) boostPads[i].cooldown = Math.max(0, boostPads[i].cooldown - safeDt);
    }
    if (coinStreakTimer > 0) {
      coinStreakTimer = Math.max(0, coinStreakTimer - safeDt);
      if (coinStreakTimer === 0) coinStreak = 0;
    }

    // 2. Pulse ramp launch lips & animate scrolling turbo boost chevrons
    lipMat.emissiveIntensity = 1.25 + Math.sin(clock * 5.0) * 0.45;
    if (boostTex) {
      boostTex.offset.y -= safeDt * 1.9;
    }
    boostGlowMat.emissiveIntensity = 1.35 + Math.sin(clock * 6.5) * 0.45;

    // 3. Spin, bob, and respawn all 60 Golden Aggie Tokens (throttled >140m away)
    let tokenDirty = false;
    for (let i = 0; i < tokens.length; i++) {
      const tk = tokens[i];
      if (tk.respawnTimer > 0) {
        tk.respawnTimer = Math.max(0, tk.respawnTimer - safeDt);
        dummy.position.set(tk.x, tk.baseY, tk.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0, 0, 0);
        dummy.updateMatrix();
        tokenInst.setMatrixAt(i, dummy.matrix);
        tokenDirty = true;
        continue;
      }

      if (hasPlayer && toyTick > 2 && tk.scale >= 1) {
        const dx = tk.x - px;
        const dz = tk.z - pz;
        if (dx * dx + dz * dz > 140 * 140 && ((i + toyTick) % 3) !== 0) {
          continue;
        }
      }

      if (tk.scale < 1) {
        tk.scale = Math.min(1, tk.scale + safeDt * 4.0);
      }
      tk.y = tk.baseY + Math.sin(clock * 3.0 + tk.phase) * 0.24;
      dummy.position.set(tk.x, tk.y, tk.z);
      dummy.rotation.set(0, clock * 2.5 + tk.phase, 0);
      dummy.scale.set(tk.scale, tk.scale, tk.scale);
      dummy.updateMatrix();
      tokenInst.setMatrixAt(i, dummy.matrix);
      tokenDirty = true;
    }
    if (tokenDirty) {
      tokenInst.instanceMatrix.needsUpdate = true;
    }

    // 3b. Animate all 10 UC Davis Lore Plaques (throttled >140m away)
    lorePlaqueLockedMat.emissiveIntensity = 0.85 + Math.sin(clock * 3.8) * 0.35;
    for (let i = 0; i < lorePlaques.length; i++) {
      const lp = lorePlaques[i];
      if (hasPlayer && toyTick > 2) {
        const lx = lp.plaqueMesh.position.x - px;
        const lz = lp.plaqueMesh.position.z - pz;
        if (lx * lx + lz * lz > 140 * 140 && ((i + toyTick) % 3) !== 0) {
          continue;
        }
      }
      if (lp.unlocked) {
        lp.plaqueMesh.position.y = lp.baseY + Math.sin(clock * 1.4 + lp.phase) * 0.08;
        lp.plaqueMesh.rotation.set(0, clock * 0.65 + lp.phase, 0);
        lp.haloMesh.scale.set(0.92, 1, 0.92);
      } else {
        lp.plaqueMesh.position.y = lp.baseY + Math.sin(clock * 2.8 + lp.phase) * 0.2;
        lp.plaqueMesh.rotation.set(0.14 * Math.sin(clock * 2.0 + lp.phase), clock * 1.85 + lp.phase, 0);
        const hs = 0.94 + Math.sin(clock * 3.4 + lp.phase) * 0.1;
        lp.haloMesh.scale.set(hs, 1, hs);
      }
    }

    // 4. Resolve active gameplay flags
    const py = Number.isFinite(playerState?.y) ? playerState.y : safeGroundY(terrain, px, 0);

    const carryingRegister = Boolean(playerState?.carryingRegisterId) || busHeistPhase === 'CARRYING';
    const heatStars = Number.isFinite(playerState?.heatStars) ? playerState.heatStars : busHeatStars;
    const isRobberyWindow = typeof lightingState?.isRobberyWindow === 'boolean'
      ? lightingState.isRobberyWindow
      : busRobberyWindow;

    // 5. Update Towering Vertical Destination Sky-Beams
    const pulseFast = 0.5 + 0.5 * Math.sin(clock * 5.2);
    const pulseSlow = 0.5 + 0.5 * Math.sin(clock * 2.4);

    // Downtown G Street (CRAZY_DEEDS): bright crimson/gold during robbery window, warm subtle otherwise
    if (isRobberyWindow) {
      beamGStreet.mat.color.copy(colCrimson).lerp(colGold, pulseFast * 0.65);
      beamGStreet.mat.opacity = 0.34 + pulseFast * 0.20;
      const s = 1.0 + pulseFast * 0.25;
      beamGStreet.mesh.scale.set(s, 1, s);
    } else {
      beamGStreet.mat.color.copy(colWarmAmber);
      beamGStreet.mat.opacity = 0.10 + pulseSlow * 0.05;
      beamGStreet.mesh.scale.set(1, 1, 1);
    }

    // Arboretum Fence: pulses bright Aggie Gold when carrying a stolen register!
    if (carryingRegister) {
      beamFence.mat.color.copy(colGold);
      beamFence.mat.opacity = 0.38 + pulseFast * 0.22;
      const s = 1.05 + pulseFast * 0.3;
      beamFence.mesh.scale.set(s, 1, s);
    } else {
      beamFence.mat.color.copy(colMint);
      beamFence.mat.opacity = 0.08 + pulseSlow * 0.04;
      beamFence.mesh.scale.set(1, 1, 1);
    }

    // Silo Speakeasy: neon cyan/gold casino pillar
    beamSilo.mat.color.copy(colCyan).lerp(colGold, pulseSlow * 0.55);
    beamSilo.mat.opacity = 0.18 + pulseSlow * 0.10;
    beamSilo.mesh.rotation.y = clock * 0.35;

    // Death Star: pulses emerald green escape beacon when heatStars >= 2
    if (heatStars >= 2) {
      beamDeathStar.mat.color.copy(colEmerald);
      beamDeathStar.mat.opacity = 0.36 + pulseFast * 0.20;
      const s = 1.05 + pulseFast * 0.28;
      beamDeathStar.mesh.scale.set(s, 1, s);
    } else {
      beamDeathStar.mat.color.copy(colMint);
      beamDeathStar.mat.opacity = 0.07 + pulseSlow * 0.03;
      beamDeathStar.mesh.scale.set(1, 1, 1);
    }

    // Pinned Custom Waypoint Beam
    if (beamPinned.mesh.visible) {
      beamPinned.mat.color.copy(colPinA).lerp(colPinB, pulseFast * 0.6);
      beamPinned.mat.opacity = 0.34 + pulseFast * 0.18;
      const s = 1.0 + pulseFast * 0.22;
      beamPinned.mesh.scale.set(s, 1, s);
    }

    // 6. Update Crazy-Taxi 3D Floating Directional GPS Arrow & emit objective at ~4 Hz
    currentObjective = resolveObjective(px, pz, carryingRegister, heatStars, isRobberyWindow);

    const dxObj = currentObjective.x - px;
    const dzObj = currentObjective.z - pz;
    const targetYaw = Math.hypot(dxObj, dzObj) > 1.0 ? Math.atan2(-dxObj, -dzObj) : arrowYaw;

    if (!arrowInitialized) {
      arrowYaw = targetYaw;
      arrowInitialized = true;
    } else {
      const turnAlpha = 1 - Math.exp(-10 * safeDt);
      arrowYaw += shortestAngleDiff(arrowYaw, targetYaw) * turnAlpha;
    }

    const bobY = Math.sin(clock * 4.2) * 0.16;
    const nearScale = currentObjective.distance < 25 ? (1.0 + Math.sin(clock * 10) * 0.12) : 1.0;
    gpsArrowMesh.visible=!playerState?.ridingTrain && !(Math.hypot(px-SAC.x,pz-SAC.z)<200 && currentObjective.distance<16);
    gpsArrowMesh.position.set(px, py + 3.4 + bobY, pz);
    gpsArrowMesh.rotation.set(0.12 * Math.sin(clock * 4.2), arrowYaw, 0);
    gpsArrowMesh.scale.set(nearScale, nearScale, nearScale);

    // Tint GPS arrow emissive cleanly for objective urgency
    if (currentObjective.tone === 'bad') {
      gpsArrowMat.color.copy(colCrimson).lerp(colGold, 0.45);
      gpsArrowMat.emissive.copy(colCrimson).lerp(colGold, 0.35);
    } else if (currentObjective.tone === 'good') {
      gpsArrowMat.color.copy(colEmerald).lerp(colGold, 0.35);
      gpsArrowMat.emissive.copy(colEmerald);
    } else {
      gpsArrowMat.color.copy(colGold);
      gpsArrowMat.emissive.copy(colGold);
    }
    gpsArrowMat.emissiveIntensity = 1.05 + pulseFast * 0.45;

    objectiveEmitAccum += safeDt;
    if (objectiveEmitAccum >= OBJECTIVE_EMIT_INTERVAL) {
      objectiveEmitAccum = 0;
      if (bus && typeof bus.emit === 'function') {
        bus.emit('world:objective', { ...currentObjective });
      }
    }
  }

  function dispose() {
    for (const off of unsubs) off?.();
    scene.remove(root);
    for (const g of disposables.geometries) g.dispose();
    for (const m of disposables.materials) m.dispose();
    for (const t of disposables.textures) t.dispose();
  }

  // Initial pass so tokens & GPS arrow are positioned cleanly on frame 0
  update(0.016, { x: 0, y: safeGroundY(terrain, 0, 0), z: 0 }, null);

  return {
    update,
    checkRampLaunch,
    checkBoostPad,
    collectTokensNear,
    setPinnedTarget,
    getObjective,
    dispose,
  };
}
