/**
 * Aggie Simulator — Timed Campus Bike Sprints, Periodic Campus Mini-Events
 * (Picnic Day Dachshund Dash & Golden Cow Stampede), and Pooled 3D Gates.
 * Zero-collider arcade architecture so world clearance stays 100% intact.
 */
import * as THREE from 'three';
import { DavisBus } from '../../contracts/WORLD_CONTRACT.js';
import { STYLE_GUIDE } from '../../contracts/STYLE_GUIDE.js';

const P = STYLE_GUIDE.palette;
const STORAGE_KEY = 'davisSim.sprints.v1';
const ARCH_CULL_DIST_SQ = 260 * 260;
const ARCH_TRIGGER_RADIUS_SQ = 4.8 * 4.8;
const CHECKPOINT_CAPTURE_RADIUS_SQ = 5.5 * 5.5;
const EVENT_DURATION_S = 45.0;
const FIRST_AUTO_EVENT_S = 65.0;
const AUTO_EVENT_INTERVAL_S = 180.0;

export const SPRINT_COURSES = Object.freeze([
  Object.freeze({
    id: 'SILO_G_STREET_DASH',
    name: 'Silo-to-G-Street Midnight Dash',
    shortLabel: 'SILO → G ST.',
    color: 0xffbf00,
    start: Object.freeze({ x: -285, z: 312 }),
    checkpoints: Object.freeze([
      Object.freeze({ x: -145, z: 312 }),
      Object.freeze({ x: 12, z: 248 }),
      Object.freeze({ x: 245, z: 10 }),
      Object.freeze({ x: 599, z: -122 }),
      Object.freeze({ x: 894, z: -243 }),
    ]),
    parGoldMs: 32000,
    parSilverMs: 42000,
    parBronzeMs: 55000,
    rewards: Object.freeze({ GOLD: 450, SILVER: 300, BRONZE: 180, FINISHED: 90 }),
    stuntBonusEnabled: false,
  }),
  Object.freeze({
    id: 'QUAD_GRIND_JAM',
    name: 'Main Quad Grind & Stunt Jam',
    shortLabel: 'QUAD STUNT JAM',
    color: 0x00e5ff,
    start: Object.freeze({ x: 12, z: 22 }),
    checkpoints: Object.freeze([
      Object.freeze({ x: 50, z: 52 }),
      Object.freeze({ x: 50, z: 125 }),
      Object.freeze({ x: 12, z: 148 }),
      Object.freeze({ x: -26, z: 125 }),
      Object.freeze({ x: -26, z: 52 }),
      Object.freeze({ x: 12, z: 87 }),
    ]),
    parGoldMs: 27000,
    parSilverMs: 36000,
    parBronzeMs: 48000,
    rewards: Object.freeze({ GOLD: 400, SILVER: 260, BRONZE: 160, FINISHED: 85 }),
    stuntBonusEnabled: true,
  }),
  Object.freeze({
    id: 'STADIUM_TRACK_SPRINT',
    name: 'Aggie Stadium Track Sprint',
    shortLabel: 'STADIUM SPRINT',
    color: 0x34d399,
    start: Object.freeze({ x: -1046, z: 554 }),
    checkpoints: Object.freeze([
      Object.freeze({ x: -940, z: 479 }),
      Object.freeze({ x: -816, z: 394 }),
      Object.freeze({ x: -725, z: 385 }),
      Object.freeze({ x: -635, z: 312 }),
      Object.freeze({ x: -465, z: 312 }),
      Object.freeze({ x: -310, z: 312 }),
    ]),
    parGoldMs: 30000,
    parSilverMs: 40000,
    parBronzeMs: 52000,
    rewards: Object.freeze({ GOLD: 425, SILVER: 280, BRONZE: 175, FINISHED: 90 }),
    stuntBonusEnabled: false,
  }),
]);

const STAMPEDE_PATH_PTS = [
  { x: -635, z: 312 },
  { x: -285, z: 312 },
  { x: 12, z: 248 },
];
const STAMPEDE_DROP_T = [0.03, 0.14, 0.25, 0.36, 0.47, 0.58, 0.69, 0.80];

/** @param {any} terrain @param {number} x @param {number} z */
function safeGroundY(terrain, x, z) {
  if (terrain && typeof terrain.getGroundHeight === 'function') {
    const h = terrain.getGroundHeight(x, z);
    return Number.isFinite(h) ? h : 0;
  }
  return 0;
}

/** @param {number} hex */
function hexToCss(hex) {
  return `#${(hex >>> 0).toString(16).padStart(6, '0')}`;
}

/** @param {unknown} rawId */
function resolveCourse(rawId) {
  const token = String(rawId || '').trim().toLowerCase();
  if (!token) return null;
  for (let i = 0; i < SPRINT_COURSES.length; i++) {
    if (SPRINT_COURSES[i].id.toLowerCase() === token) return SPRINT_COURSES[i];
  }
  if (token === '1' || token === 'silo' || token.includes('silo')) return SPRINT_COURSES[0];
  if (token === '2' || token === 'quad' || token.includes('quad')) return SPRINT_COURSES[1];
  if (token === '3' || token === 'stadium' || token.includes('stadium')) return SPRINT_COURSES[2];
  return null;
}

/** @param {unknown} rawKind */
function resolveEventKind(rawKind) {
  const token = String(rawKind || '').trim().toLowerCase();
  if (!token) return null;
  if (
    token === 'dachshund_dash' ||
    token.includes('dachshund') ||
    token.includes('wiener') ||
    token.includes('picnic') ||
    token === 'dash' ||
    token === 'dog' ||
    token === 'dogs'
  ) {
    return 'DACHSHUND_DASH';
  }
  if (
    token === 'golden_stampede' ||
    token.includes('stampede') ||
    token.includes('golden') ||
    token.includes('milk') ||
    token === 'cow' ||
    token === 'cows'
  ) {
    return 'GOLDEN_STAMPEDE';
  }
  return null;
}

/** @param {Array<{ x: number, z: number }>} pts */
function compilePolyline(pts) {
  const segs = [];
  let totalLen = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len = Math.hypot(dx, dz) || 1;
    const ux = dx / len;
    const uz = dz / len;
    segs.push({
      ax: a.x,
      az: a.z,
      dx,
      dz,
      len,
      ux,
      uz,
      nx: -uz,
      nz: ux,
      yaw: Math.atan2(dx, dz),
      startDist: totalLen,
      endDist: totalLen + len,
    });
    totalLen += len;
  }
  return { segs, totalLen };
}

/**
 * Sample a compiled polyline into an existing mutable target object (zero per-frame allocations).
 * @param {ReturnType<typeof compilePolyline>} poly
 * @param {number} t
 * @param {{ x: number, z: number, nx: number, nz: number, yaw: number }} out
 */
function samplePolylineInto(poly, t, out) {
  const clamped = Math.max(0, Math.min(1, t));
  const dist = clamped * poly.totalLen;
  const segs = poly.segs;
  let seg = segs[segs.length - 1];
  for (let i = 0; i < segs.length; i++) {
    if (dist <= segs[i].endDist || i === segs.length - 1) {
      seg = segs[i];
      break;
    }
  }
  const u = Math.max(0, Math.min(1, (dist - seg.startDist) / seg.len));
  out.x = seg.ax + seg.dx * u;
  out.z = seg.az + seg.dz * u;
  out.nx = seg.nx;
  out.nz = seg.nz;
  out.yaw = seg.yaw;
}

/** @param {(typeof SPRINT_COURSES)[number]} course */
function createSprintArchTexture(course) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const accent = hexToCss(course.color);
  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0, '#021a38');
  grad.addColorStop(0.5, '#043063');
  grad.addColorStop(1, '#021a38');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 128);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 500, 116);

  ctx.strokeStyle = '#ffbf00';
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 14, 484, 100);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffbf00';
  ctx.font = 'bold 28px Inter, sans-serif';
  ctx.fillText('🏁 SPRINT', 256, 40);

  ctx.fillStyle = accent;
  ctx.font = 'bold 38px Inter, sans-serif';
  ctx.fillText(course.shortLabel, 256, 86);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createFinishBannerTexture() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#022851';
  ctx.fillRect(0, 0, 512, 128);

  const cell = 16;
  for (let x = 0; x < 512; x += cell) {
    for (let row = 0; row < 2; row++) {
      const y = row === 0 ? 0 : 112;
      ctx.fillStyle = ((x / cell + row) % 2 === 0) ? '#ffffff' : '#111827';
      ctx.fillRect(x, y, cell, 16);
    }
  }

  ctx.fillStyle = '#ffbf00';
  ctx.font = 'bold 42px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('🏁 PICNIC FINISH', 256, 64);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Low-poly articulated wiener dog with racing vest.
 * @param {any} sharedGeos
 * @param {any} coatMat
 * @param {any} vestMat
 * @param {any} darkMat
 */
function buildDachshundRig(sharedGeos, coatMat, vestMat, darkMat) {
  const group = new THREE.Group();

  const body = new THREE.Mesh(sharedGeos.dogBody, coatMat);
  body.position.set(0, 0.25, 0);
  body.castShadow = true;
  group.add(body);

  const vest = new THREE.Mesh(sharedGeos.dogVest, vestMat);
  vest.position.set(0, 0.26, 0.02);
  group.add(vest);

  const head = new THREE.Group();
  head.position.set(0, 0.36, 0.42);
  const skull = new THREE.Mesh(sharedGeos.dogHead, coatMat);
  skull.position.set(0, 0.03, 0.08);
  const snout = new THREE.Mesh(sharedGeos.dogSnout, coatMat);
  snout.position.set(0, 0.0, 0.24);
  const nose = new THREE.Mesh(sharedGeos.dogNose, darkMat);
  nose.position.set(0, 0.02, 0.34);
  const earL = new THREE.Mesh(sharedGeos.dogEar, darkMat);
  earL.position.set(-0.12, 0.02, 0.04);
  earL.rotation.z = 0.22;
  const earR = new THREE.Mesh(sharedGeos.dogEar, darkMat);
  earR.position.set(0.12, 0.02, 0.04);
  earR.rotation.z = -0.22;
  head.add(skull, snout, nose, earL, earR);
  group.add(head);

  const tail = new THREE.Group();
  tail.position.set(0, 0.32, -0.42);
  const tailMesh = new THREE.Mesh(sharedGeos.dogTail, coatMat);
  tailMesh.position.set(0, 0.09, -0.10);
  tailMesh.rotation.x = -0.75;
  tail.add(tailMesh);
  group.add(tail);

  const legOffsets = [
    [-0.09, 0.16, 0.25],
    [0.09, 0.16, 0.25],
    [-0.09, 0.16, -0.25],
    [0.09, 0.16, -0.25],
  ];
  const legs = [];
  for (let i = 0; i < legOffsets.length; i++) {
    const legPivot = new THREE.Group();
    legPivot.position.set(legOffsets[i][0], legOffsets[i][1], legOffsets[i][2]);
    const legMesh = new THREE.Mesh(sharedGeos.dogLeg, coatMat);
    legMesh.position.set(0, -0.08, 0);
    legPivot.add(legMesh);
    group.add(legPivot);
    legs.push(legPivot);
  }

  return { group, head, tail, legs };
}

/**
 * Shimmering low-poly articulated golden Tercero cow.
 * @param {any} sharedGeos
 * @param {any} goldMat
 * @param {any} spotMat
 * @param {any} hornMat
 */
function buildGoldenCowRig(sharedGeos, goldMat, spotMat, hornMat) {
  const group = new THREE.Group();

  const body = new THREE.Mesh(sharedGeos.cowBody, goldMat);
  body.position.set(0, 0.96, 0);
  body.castShadow = true;
  group.add(body);

  const spot = new THREE.Mesh(sharedGeos.cowSpot, spotMat);
  spot.position.set(0, 1.02, 0.12);
  group.add(spot);

  const head = new THREE.Group();
  head.position.set(0, 1.18, 0.96);
  const skull = new THREE.Mesh(sharedGeos.cowHead, goldMat);
  skull.position.set(0, 0, 0.22);
  const hornL = new THREE.Mesh(sharedGeos.cowHorn, hornMat);
  hornL.position.set(-0.24, 0.30, 0.12);
  hornL.rotation.z = 0.35;
  const hornR = new THREE.Mesh(sharedGeos.cowHorn, hornMat);
  hornR.position.set(0.24, 0.30, 0.12);
  hornR.rotation.z = -0.35;
  head.add(skull, hornL, hornR);
  group.add(head);

  const legOffsets = [
    [-0.30, 0.56, 0.62],
    [0.30, 0.56, 0.62],
    [-0.30, 0.56, -0.62],
    [0.30, 0.56, -0.62],
  ];
  const legs = [];
  for (let i = 0; i < legOffsets.length; i++) {
    const legPivot = new THREE.Group();
    legPivot.position.set(legOffsets[i][0], legOffsets[i][1], legOffsets[i][2]);
    const legMesh = new THREE.Mesh(sharedGeos.cowLeg, goldMat);
    legMesh.position.set(0, -0.28, 0);
    legPivot.add(legMesh);
    group.add(legPivot);
    legs.push(legPivot);
  }

  return { group, head, legs };
}

/**
 * Create timed campus bike sprints & periodic mini-events.
 * @param {any} scene
 * @param {{ getGroundHeight?: (x: number, z: number) => number } | null} terrain
 * @param {{ bus?: any, storage?: any }} [options]
 */
export function createCampusActivities(
  scene,
  terrain,
  { bus = DavisBus, storage = globalThis.localStorage } = {},
) {
  const trackedGeos = /** @type {any[]} */ ([]);
  const trackedMats = /** @type {any[]} */ ([]);
  const trackedTexs = /** @type {any[]} */ ([]);
  const trackGeo = /** @type {<T>(g: T) => T} */ ((g) => {
    trackedGeos.push(g);
    return g;
  });
  const trackMat = /** @type {<T>(m: T) => T} */ ((m) => {
    trackedMats.push(m);
    return m;
  });
  const trackTex = /** @type {<T>(t: T) => T} */ ((t) => {
    if (t) trackedTexs.push(t);
    return t;
  });

  const root = new THREE.Group();
  root.name = 'CampusSprintsAndEvents';
  scene.add(root);

  // =========================================================================
  // PERSISTENCE & LOBBY RECORDS
  // =========================================================================
  /** @type {Record<string, { timeMs: number, medal: string, rawMs: number, stuntBonusMs: number, updatedAt: number }>} */
  const personalBests = {};
  /** @type {Record<string, { timeMs: number, medal: string, by: string }>} */
  const lobbyRecords = {};

  function loadPersonalBests() {
    try {
      const raw = storage?.getItem?.(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      const map = parsed?.bests && typeof parsed.bests === 'object' ? parsed.bests : parsed;
      if (!map || typeof map !== 'object') return;
      for (let i = 0; i < SPRINT_COURSES.length; i++) {
        const id = SPRINT_COURSES[i].id;
        const rec = map[id];
        if (rec && Number.isFinite(Number(rec.timeMs)) && Number(rec.timeMs) > 0) {
          personalBests[id] = {
            timeMs: Math.round(Number(rec.timeMs)),
            medal: String(rec.medal || 'FINISHED'),
            rawMs: Math.round(Number(rec.rawMs) || Number(rec.timeMs)),
            stuntBonusMs: Math.max(0, Math.round(Number(rec.stuntBonusMs) || 0)),
            updatedAt: Number(rec.updatedAt) || 0,
          };
        }
      }
    } catch { /* ignore storage errors */ }
  }

  function savePersonalBests() {
    try {
      storage?.setItem?.(STORAGE_KEY, JSON.stringify({ bests: personalBests }));
    } catch { /* ignore storage errors */ }
  }

  loadPersonalBests();

  // =========================================================================
  // A. IN-WORLD START ARCHES (3)
  // =========================================================================
  const pillarGeo = trackGeo(new THREE.BoxGeometry(0.42, 4.8, 0.42));
  const plinthGeo = trackGeo(new THREE.BoxGeometry(0.70, 0.42, 0.70));
  const capGeo = trackGeo(new THREE.BoxGeometry(0.64, 0.28, 0.64));
  const crossbarGeo = trackGeo(new THREE.BoxGeometry(7.2, 0.36, 0.48));
  const signPlaneGeo = trackGeo(new THREE.PlaneGeometry(5.6, 1.35));
  const archRingGeo = trackGeo(new THREE.TorusGeometry(2.85, 0.13, 8, 32));
  archRingGeo.rotateX(Math.PI / 2);

  const navyMat = trackMat(new THREE.MeshStandardMaterial({
    color: P.aggieNavy,
    roughness: 0.45,
    metalness: 0.35,
  }));
  const goldMat = trackMat(new THREE.MeshStandardMaterial({
    color: P.aggieGold,
    emissive: new THREE.Color(P.aggieGold),
    emissiveIntensity: 0.35,
    roughness: 0.28,
    metalness: 0.72,
  }));

  /** @type {Array<{ course: (typeof SPRINT_COURSES)[number], group: any, ringMat: any, cooldown: number }>} */
  const arches = [];
  for (let i = 0; i < SPRINT_COURSES.length; i++) {
    const course = SPRINT_COURSES[i];
    const gy = safeGroundY(terrain, course.start.x, course.start.z);
    const cp0 = course.checkpoints[0];
    const yaw = Math.atan2(cp0.x - course.start.x, cp0.z - course.start.z);

    const archGroup = new THREE.Group();
    archGroup.name = `SprintStartArch_${course.id}`;
    archGroup.position.set(course.start.x, gy, course.start.z);
    archGroup.rotation.y = yaw;

    for (const sx of [-3.1, 3.1]) {
      const plinth = new THREE.Mesh(plinthGeo, goldMat);
      plinth.position.set(sx, 0.21, 0);
      const pillar = new THREE.Mesh(pillarGeo, navyMat);
      pillar.position.set(sx, 2.55, 0);
      pillar.castShadow = true;
      const cap = new THREE.Mesh(capGeo, goldMat);
      cap.position.set(sx, 5.05, 0);
      archGroup.add(plinth, pillar, cap);
    }

    const crossbar = new THREE.Mesh(crossbarGeo, navyMat);
    crossbar.position.set(0, 5.25, 0);
    archGroup.add(crossbar);

    const signTex = trackTex(createSprintArchTexture(course));
    const signMat = trackMat(new THREE.MeshBasicMaterial({
      color: signTex ? 0xffffff : course.color,
      map: signTex,
      side: THREE.DoubleSide,
    }));
    const sign = new THREE.Mesh(signPlaneGeo, signMat);
    sign.position.set(0, 4.42, 0);
    archGroup.add(sign);

    const ringMat = trackMat(new THREE.MeshBasicMaterial({
      color: course.color,
      transparent: true,
      opacity: 0.76,
      side: THREE.DoubleSide,
      depthWrite: false,
    }));
    const startRing = new THREE.Mesh(archRingGeo, ringMat);
    startRing.position.set(0, 0.12, 0);
    archGroup.add(startRing);

    root.add(archGroup);
    arches.push({ course, group: archGroup, ringMat, cooldown: 0 });
  }

  // =========================================================================
  // B. POOLED ACTIVE CHECKPOINT RING + PREVIEW RING
  // =========================================================================
  const activeGateGroup = new THREE.Group();
  activeGateGroup.name = 'SprintActiveCheckpointGate';
  activeGateGroup.visible = false;

  const activeTorusGeo = trackGeo(new THREE.TorusGeometry(3.2, 0.22, 12, 36));
  const activeTorusMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xffbf00,
    emissive: new THREE.Color(0xffbf00),
    emissiveIntensity: 1.35,
    roughness: 0.22,
    metalness: 0.68,
  }));
  const activeTorus = new THREE.Mesh(activeTorusGeo, activeTorusMat);
  activeTorus.position.y = 3.4;
  activeGateGroup.add(activeTorus);

  const activeFloorGeo = trackGeo(new THREE.TorusGeometry(4.8, 0.14, 8, 36));
  activeFloorGeo.rotateX(Math.PI / 2);
  const activeFloorMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0xffbf00,
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const activeFloorRing = new THREE.Mesh(activeFloorGeo, activeFloorMat);
  activeFloorRing.position.y = 0.16;
  activeGateGroup.add(activeFloorRing);

  // Direction chevron pointing toward the next checkpoint (+Z local forward)
  const chevronPivot = new THREE.Group();
  chevronPivot.position.y = 7.25;
  const arrowMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(0xffbf00),
    emissiveIntensity: 1.5,
    roughness: 0.2,
    metalness: 0.4,
  }));
  const arrowShaft = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.24, 1.35)), arrowMat);
  arrowShaft.position.set(0, 0, -0.35);
  const arrowCone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.62, 1.05, 4)), arrowMat);
  arrowCone.rotation.x = Math.PI / 2;
  arrowCone.position.set(0, 0, 0.72);
  chevronPivot.add(arrowShaft, arrowCone);
  activeGateGroup.add(chevronPivot);

  const finishCrown = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.75, 0)), arrowMat);
  finishCrown.position.y = 7.25;
  finishCrown.visible = false;
  activeGateGroup.add(finishCrown);

  root.add(activeGateGroup);

  const previewGateGroup = new THREE.Group();
  previewGateGroup.name = 'SprintPreviewCheckpointGate';
  previewGateGroup.visible = false;

  const previewTorusGeo = trackGeo(new THREE.TorusGeometry(2.3, 0.14, 10, 28));
  const previewMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const previewTorus = new THREE.Mesh(previewTorusGeo, previewMat);
  previewTorus.position.y = 2.55;
  previewGateGroup.add(previewTorus);

  const previewFloorGeo = trackGeo(new THREE.TorusGeometry(3.4, 0.10, 8, 28));
  previewFloorGeo.rotateX(Math.PI / 2);
  const previewFloorRing = new THREE.Mesh(previewFloorGeo, previewMat);
  previewFloorRing.position.y = 0.14;
  previewGateGroup.add(previewFloorRing);

  root.add(previewGateGroup);

  // =========================================================================
  // C. CAMPUS MINI-EVENT POOLS (ZERO DRAW CALLS WHEN IDLE)
  // =========================================================================
  const orbRibbonGeo = trackGeo(new THREE.OctahedronGeometry(0.55, 0));
  const orbMilkGeo = trackGeo(new THREE.SphereGeometry(0.48, 10, 8));
  const orbHaloGeo = trackGeo(new THREE.TorusGeometry(0.86, 0.075, 6, 22));
  orbHaloGeo.rotateX(Math.PI / 2);

  const ribbonMat = trackMat(new THREE.MeshStandardMaterial({
    color: P.aggieGold,
    emissive: new THREE.Color(0xffaa00),
    emissiveIntensity: 1.35,
    roughness: 0.2,
    metalness: 0.78,
  }));
  const milkMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xfff8dc,
    emissive: new THREE.Color(0xffd23f),
    emissiveIntensity: 1.25,
    roughness: 0.18,
    metalness: 0.55,
  }));
  const orbHaloMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0xffd700,
    transparent: true,
    opacity: 0.75,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));

  // --- 1. Picnic Day Dachshund Dash Pool ---
  const dachshundGroup = new THREE.Group();
  dachshundGroup.name = 'CampusEvent_DachshundDash';
  dachshundGroup.visible = false;
  root.add(dachshundGroup);

  const dogGeos = {
    dogBody: trackGeo(new THREE.BoxGeometry(0.28, 0.24, 0.84)),
    dogVest: trackGeo(new THREE.BoxGeometry(0.32, 0.26, 0.44)),
    dogHead: trackGeo(new THREE.BoxGeometry(0.22, 0.20, 0.24)),
    dogSnout: trackGeo(new THREE.BoxGeometry(0.14, 0.12, 0.20)),
    dogNose: trackGeo(new THREE.BoxGeometry(0.06, 0.05, 0.05)),
    dogEar: trackGeo(new THREE.BoxGeometry(0.05, 0.16, 0.12)),
    dogTail: trackGeo(new THREE.BoxGeometry(0.06, 0.06, 0.24)),
    dogLeg: trackGeo(new THREE.BoxGeometry(0.08, 0.16, 0.08)),
  };
  const dogDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e1b18, roughness: 0.8 }));
  const dogCoatPalette = [0x8b4513, 0xa0522d, 0x6b3410, 0x9c5a25, 0x7a3e16];
  const dogVestPalette = [0xffbf00, 0x00e5ff, 0xff453a, 0x34d399, 0xf472b6];

  /** @type {Array<{ rig: ReturnType<typeof buildDachshundRig>, laneX: number, z: number, speedBase: number, phase: number }>} */
  const dachshunds = [];
  for (let i = 0; i < 5; i++) {
    const coatMat = trackMat(new THREE.MeshStandardMaterial({ color: dogCoatPalette[i], roughness: 0.75 }));
    const vestMat = trackMat(new THREE.MeshStandardMaterial({
      color: dogVestPalette[i],
      emissive: new THREE.Color(dogVestPalette[i]),
      emissiveIntensity: 0.35,
      roughness: 0.35,
    }));
    const rig = buildDachshundRig(dogGeos, coatMat, vestMat, dogDarkMat);
    dachshundGroup.add(rig.group);
    dachshunds.push({
      rig,
      laneX: 12 + (i - 2) * 2.2,
      z: 36,
      speedBase: 2.35 + (i % 3) * 0.16,
      phase: i * 1.37,
    });
  }

  // Finish zone ring & checkered banner at (12, 138)
  const finishRingGeo = trackGeo(new THREE.TorusGeometry(6.8, 0.20, 8, 36));
  finishRingGeo.rotateX(Math.PI / 2);
  const finishRingMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0xffbf00,
    transparent: true,
    opacity: 0.8,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const dachshundFinishRing = new THREE.Mesh(finishRingGeo, finishRingMat);
  const finishGy = safeGroundY(terrain, 12, 138);
  dachshundFinishRing.position.set(12, finishGy + 0.14, 138);
  dachshundGroup.add(dachshundFinishRing);

  const finishTex = trackTex(createFinishBannerTexture());
  const finishBannerMat = trackMat(new THREE.MeshBasicMaterial({
    color: finishTex ? 0xffffff : 0xffbf00,
    map: finishTex,
    side: THREE.DoubleSide,
  }));
  const finishBanner = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(6.8, 1.5)), finishBannerMat);
  finishBanner.position.set(12, finishGy + 3.6, 138);
  dachshundGroup.add(finishBanner);

  /** @type {Array<{ group: any, core: any, x: number, z: number, baseY: number, collected: boolean, phase: number }>} */
  const ribbonOrbs = [];
  for (let i = 0; i < 8; i++) {
    const ox = 12 + ((i % 2 === 0 ? -1 : 1) * (1.8 + (i % 3) * 0.9));
    const oz = 46 + i * 11.5;
    const ogy = safeGroundY(terrain, ox, oz);
    const orbG = new THREE.Group();
    const core = new THREE.Mesh(orbRibbonGeo, ribbonMat);
    core.position.y = 1.05;
    const halo = new THREE.Mesh(orbHaloGeo, orbHaloMat);
    halo.position.y = 0.12;
    orbG.add(core, halo);
    orbG.position.set(ox, ogy, oz);
    dachshundGroup.add(orbG);
    ribbonOrbs.push({
      group: orbG,
      core,
      x: ox,
      z: oz,
      baseY: ogy,
      collected: false,
      phase: i * 0.85,
    });
  }

  // --- 2. Golden Cow Stampede Pool ---
  const stampedeGroup = new THREE.Group();
  stampedeGroup.name = 'CampusEvent_GoldenStampede';
  stampedeGroup.visible = false;
  root.add(stampedeGroup);

  const cowGeos = {
    cowBody: trackGeo(new THREE.BoxGeometry(0.95, 0.90, 1.82)),
    cowSpot: trackGeo(new THREE.BoxGeometry(0.99, 0.45, 0.62)),
    cowHead: trackGeo(new THREE.BoxGeometry(0.54, 0.50, 0.66)),
    cowHorn: trackGeo(new THREE.ConeGeometry(0.06, 0.24, 6)),
    cowLeg: trackGeo(new THREE.BoxGeometry(0.18, 0.56, 0.18)),
  };
  const goldenCowMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xffd700,
    emissive: new THREE.Color(0xff9f00),
    emissiveIntensity: 0.48,
    roughness: 0.22,
    metalness: 0.82,
  }));
  const goldenSpotMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xfff3b0,
    emissive: new THREE.Color(0xffcf40),
    emissiveIntensity: 0.35,
    roughness: 0.25,
    metalness: 0.72,
  }));
  const hornMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(0xffe066),
    emissiveIntensity: 0.4,
    roughness: 0.3,
  }));

  const stampedePoly = compilePolyline(STAMPEDE_PATH_PTS);
  const stampedeSample = { x: 0, z: 0, nx: 1, nz: 0, yaw: 0 };

  /** @type {Array<{ rig: ReturnType<typeof buildGoldenCowRig>, laneOffset: number, leadOffset: number, phase: number }>} */
  const goldenCows = [];
  for (let i = 0; i < 6; i++) {
    const rig = buildGoldenCowRig(cowGeos, goldenCowMat, goldenSpotMat, hornMat);
    stampedeGroup.add(rig.group);
    goldenCows.push({
      rig,
      laneOffset: (i - 2.5) * 1.45,
      leadOffset: (i % 3) * 0.018,
      phase: i * 1.15,
    });
  }

  /** @type {Array<{ group: any, core: any, dropT: number, dropped: boolean, collected: boolean, x: number, z: number, baseY: number, phase: number }>} */
  const milkOrbs = [];
  for (let i = 0; i < 8; i++) {
    const orbG = new THREE.Group();
    orbG.visible = false;
    const core = new THREE.Mesh(orbMilkGeo, milkMat);
    core.position.y = 1.05;
    const halo = new THREE.Mesh(orbHaloGeo, orbHaloMat);
    halo.position.y = 0.12;
    orbG.add(core, halo);
    stampedeGroup.add(orbG);
    milkOrbs.push({
      group: orbG,
      core,
      dropT: STAMPEDE_DROP_T[i],
      dropped: false,
      collected: false,
      x: 0,
      z: 0,
      baseY: 0,
      phase: i * 0.9,
    });
  }

  // =========================================================================
  // D. STATE MACHINE & BUS TRACKING
  // =========================================================================
  let busHeatStars = 0;
  /** @type {{ x: number, z: number, heatStars?: number, ridingTrain?: boolean, ridingBus?: boolean } | null} */
  let lastPlayerState = null;

  /** @type {any} */
  let lastNonSprintPin = null;
  let currentPinIsAutoSprint = false;

  /**
   * @type {{
   *   course: (typeof SPRINT_COURSES)[number],
   *   cpIndex: number,
   *   elapsedMs: number,
   *   stuntBonusMs: number,
   * } | null}
   */
  let activeSprint = null;
  let sprintEmitAccum = 0;

  /**
   * @type {{
   *   kind: 'DACHSHUND_DASH' | 'GOLDEN_STAMPEDE',
   *   name: string,
   *   timeLeftS: number,
   *   elapsedS: number,
   *   collected: number,
   *   bonusClaimed: boolean,
   *   emitAccum: number,
   * } | null}
   */
  let activeEvent = null;
  let nextAutoEventTimer = FIRST_AUTO_EVENT_S;
  /** @type {'DACHSHUND_DASH' | 'GOLDEN_STAMPEDE'} */
  let nextAutoEventKind = 'DACHSHUND_DASH';
  let internalWarp = false;
  let animTime = 0;

  function isHotPursuit() {
    return Math.max(busHeatStars, Number(lastPlayerState?.heatStars) || 0) > 0;
  }

  /** @param {number} x @param {number} z */
  function safeWarpTo(x, z) {
    if (isHotPursuit()) {
      bus.emit('toast', { text: 'Lose your wanted stars (0★) before fast-traveling!', tone: 'bad' });
      return false;
    }
    internalWarp = true;
    try {
      bus.emit('player:respawn', { x, z });
    } finally {
      internalWarp = false;
    }
    return true;
  }

  function emitCatalog() {
    bus.emit('sprint:catalog', {
      activeCourseId: activeSprint ? activeSprint.course.id : null,
      courses: SPRINT_COURSES.map((c) => ({
        id: c.id,
        name: c.name,
        shortLabel: c.shortLabel,
        color: c.color,
        start: c.start,
        cpCount: c.checkpoints.length,
        parGoldMs: c.parGoldMs,
        parSilverMs: c.parSilverMs,
        parBronzeMs: c.parBronzeMs,
        rewards: c.rewards,
        stuntBonusEnabled: c.stuntBonusEnabled,
        personalBest: personalBests[c.id] ?? null,
        lobbyRecord: lobbyRecords[c.id] ?? null,
      })),
    });
  }

  /** @param {string | null} [endedCourseId] @param {string | null} [endedCourseName] */
  function emitSprintState(endedCourseId = null, endedCourseName = null) {
    if (!activeSprint) {
      bus.emit('sprint:state', {
        active: false,
        courseId: endedCourseId,
        courseName: endedCourseName,
        cpIndex: 0,
        cpCount: 0,
        elapsedMs: 0,
        stuntBonusMs: 0,
        bestTimeMs: endedCourseId ? (personalBests[endedCourseId]?.timeMs ?? null) : null,
        medalTargetMs: 0,
      });
      return;
    }
    const c = activeSprint.course;
    const effectiveNow = Math.max(0, Math.round(activeSprint.elapsedMs - activeSprint.stuntBonusMs));
    const medalTargetMs =
      effectiveNow <= c.parGoldMs
        ? c.parGoldMs
        : effectiveNow <= c.parSilverMs
          ? c.parSilverMs
          : c.parBronzeMs;
    bus.emit('sprint:state', {
      active: true,
      courseId: c.id,
      courseName: c.name,
      cpIndex: activeSprint.cpIndex,
      cpCount: c.checkpoints.length,
      elapsedMs: Math.round(activeSprint.elapsedMs),
      stuntBonusMs: activeSprint.stuntBonusMs,
      bestTimeMs: personalBests[c.id]?.timeMs ?? null,
      medalTargetMs,
    });
  }

  function restoreAutoSprintPin() {
    if (!currentPinIsAutoSprint) return;
    currentPinIsAutoSprint = false;
    if (lastNonSprintPin) {
      bus.emit('gps:pin', { ...lastNonSprintPin });
    } else {
      bus.emit('gps:pin', { clear: true });
    }
  }

  function syncSprintGateVisuals() {
    if (!activeSprint) {
      activeGateGroup.visible = false;
      previewGateGroup.visible = false;
      return;
    }
    const c = activeSprint.course;
    const cp = c.checkpoints[activeSprint.cpIndex];
    const gy = safeGroundY(terrain, cp.x, cp.z);

    activeGateGroup.visible = true;
    activeGateGroup.position.set(cp.x, gy, cp.z);
    activeTorusMat.color.setHex(c.color);
    activeTorusMat.emissive.setHex(c.color);
    activeFloorMat.color.setHex(c.color);
    arrowMat.emissive.setHex(c.color);

    const nextCp = c.checkpoints[activeSprint.cpIndex + 1] ?? null;
    if (nextCp) {
      chevronPivot.visible = true;
      finishCrown.visible = false;
      chevronPivot.rotation.y = Math.atan2(nextCp.x - cp.x, nextCp.z - cp.z);

      const ngy = safeGroundY(terrain, nextCp.x, nextCp.z);
      previewGateGroup.visible = true;
      previewGateGroup.position.set(nextCp.x, ngy, nextCp.z);
      previewMat.color.setHex(c.color);
    } else {
      chevronPivot.visible = false;
      finishCrown.visible = true;
      previewGateGroup.visible = false;
    }

    const isFinal = activeSprint.cpIndex === c.checkpoints.length - 1;
    currentPinIsAutoSprint = true;
    bus.emit('gps:pin', {
      id: `sprint_${c.id}_cp_${activeSprint.cpIndex}`,
      name: isFinal
        ? `🏁 FINISH: ${c.shortLabel}`
        : `${c.shortLabel} CP ${activeSprint.cpIndex + 1}/${c.checkpoints.length}`,
      x: cp.x,
      z: cp.z,
      tone: 'gold',
      autoSprint: true,
    });
  }

  /** @param {string} courseId @param {boolean} [warp] */
  function startSprint(courseId, warp = false) {
    const course = resolveCourse(courseId);
    if (!course) return false;
    if (warp && !safeWarpTo(course.start.x, course.start.z)) {
      return false;
    }

    activeSprint = {
      course,
      cpIndex: 0,
      elapsedMs: 0,
      stuntBonusMs: 0,
    };
    sprintEmitAccum = 0;

    for (let i = 0; i < arches.length; i++) {
      if (arches[i].course.id === course.id) {
        arches[i].cooldown = 4.5;
      }
    }

    syncSprintGateVisuals();
    emitSprintState();
    emitCatalog();
    bus.emit('toast', {
      text: `🏁 ${course.name} STARTED! Hit all ${course.checkpoints.length} checkpoints!`,
      tone: 'info',
    });
    return true;
  }

  function finishSprint() {
    if (!activeSprint) return;
    const c = activeSprint.course;
    const rawMs = Math.round(activeSprint.elapsedMs);
    const stuntBonusMs = activeSprint.stuntBonusMs;
    const timeMs = Math.max(3000, rawMs - stuntBonusMs);

    /** @type {'GOLD' | 'SILVER' | 'BRONZE' | 'FINISHED'} */
    let medal = 'FINISHED';
    if (timeMs <= c.parGoldMs) medal = 'GOLD';
    else if (timeMs <= c.parSilverMs) medal = 'SILVER';
    else if (timeMs <= c.parBronzeMs) medal = 'BRONZE';

    const rewardCash = c.rewards[medal];
    const prevBest = personalBests[c.id];
    const isPersonalBest = !prevBest || timeMs < prevBest.timeMs;

    if (isPersonalBest) {
      personalBests[c.id] = {
        timeMs,
        medal,
        rawMs,
        stuntBonusMs,
        updatedAt: Date.now(),
      };
      savePersonalBests();
    }

    activeSprint = null;
    syncSprintGateVisuals();
    restoreAutoSprintPin();
    emitSprintState(c.id, c.name);

    bus.emit('sprint:complete', {
      courseId: c.id,
      courseName: c.name,
      timeMs,
      rawMs,
      stuntBonusMs,
      medal,
      rewardCash,
      isPersonalBest,
    });
    bus.emit('sprint:record', {
      courseId: c.id,
      courseName: c.name,
      timeMs,
      medal,
    });
    bus.emit('toast', {
      text: `🏁 ${c.shortLabel} ${medal}! ${(timeMs / 1000).toFixed(2)}s (+$${rewardCash})${isPersonalBest ? ' ★ NEW PB!' : ''}`,
      tone: 'good',
    });
    emitCatalog();
  }

  function cancelSprint({ silent = false } = {}) {
    if (!activeSprint) return false;
    const c = activeSprint.course;
    for (let i = 0; i < arches.length; i++) {
      if (arches[i].course.id === c.id) {
        arches[i].cooldown = 4.5;
      }
    }
    activeSprint = null;
    syncSprintGateVisuals();
    restoreAutoSprintPin();
    emitSprintState(c.id, c.name);
    emitCatalog();
    if (!silent) {
      bus.emit('toast', { text: `Sprint cancelled: ${c.shortLabel}`, tone: 'info' });
    }
    return true;
  }

  function emitEventState() {
    if (!activeEvent) {
      bus.emit('campusEvent:state', {
        active: false,
        kind: null,
        name: null,
        timeLeftMs: 0,
        durationMs: 0,
        collected: 0,
        targetCount: 0,
        totalOrbs: 0,
        bonusClaimed: false,
        x: 0,
        z: 0,
      });
      return;
    }
    const isDash = activeEvent.kind === 'DACHSHUND_DASH';
    bus.emit('campusEvent:state', {
      active: true,
      kind: activeEvent.kind,
      name: activeEvent.name,
      timeLeftMs: Math.max(0, Math.round(activeEvent.timeLeftS * 1000)),
      durationMs: Math.round(EVENT_DURATION_S * 1000),
      collected: activeEvent.collected,
      targetCount: isDash ? 2 : 5,
      totalOrbs: 8,
      bonusClaimed: activeEvent.bonusClaimed,
      x: isDash ? 12 : -460,
      z: isDash ? 90 : 312,
    });
  }

  function stopEvent({ silent = false } = {}) {
    if (!activeEvent) return false;
    const prevName = activeEvent.name;
    activeEvent = null;
    dachshundGroup.visible = false;
    stampedeGroup.visible = false;
    nextAutoEventTimer = AUTO_EVENT_INTERVAL_S;
    emitEventState();
    if (!silent) {
      bus.emit('toast', { text: `${prevName} ended!`, tone: 'info' });
    }
    return true;
  }

  /**
   * @param {'DACHSHUND_DASH' | 'GOLDEN_STAMPEDE' | string | null | undefined} rawKind
   * @param {boolean} [warp]
   * @param {{ silent?: boolean, fromRemote?: boolean }} [opts]
   */
  function triggerEvent(rawKind, warp = false, opts = {}) {
    const kind = rawKind
      ? resolveEventKind(rawKind)
      : nextAutoEventKind;
    if (!kind) return false;

    const startPt = kind === 'DACHSHUND_DASH' ? { x: 12, z: 30 } : { x: -640, z: 312 };
    if (warp && !safeWarpTo(startPt.x, startPt.z)) {
      return false;
    }

    if (activeEvent) {
      stopEvent({ silent: true });
    }

    if (kind === 'DACHSHUND_DASH') {
      dachshundGroup.visible = true;
      stampedeGroup.visible = false;
      for (let i = 0; i < dachshunds.length; i++) {
        dachshunds[i].z = 36;
      }
      for (let i = 0; i < ribbonOrbs.length; i++) {
        ribbonOrbs[i].collected = false;
        ribbonOrbs[i].group.visible = true;
      }
      activeEvent = {
        kind: 'DACHSHUND_DASH',
        name: 'Picnic Day Dachshund Dash',
        timeLeftS: EVENT_DURATION_S,
        elapsedS: 0,
        collected: 0,
        bonusClaimed: false,
        emitAccum: 0,
      };
    } else {
      dachshundGroup.visible = false;
      stampedeGroup.visible = true;
      for (let i = 0; i < milkOrbs.length; i++) {
        milkOrbs[i].dropped = false;
        milkOrbs[i].collected = false;
        milkOrbs[i].group.visible = false;
      }
      activeEvent = {
        kind: 'GOLDEN_STAMPEDE',
        name: 'Golden Cow Stampede',
        timeLeftS: EVENT_DURATION_S,
        elapsedS: 0,
        collected: 0,
        bonusClaimed: false,
        emitAccum: 0,
      };
    }

    nextAutoEventTimer = AUTO_EVENT_INTERVAL_S;
    emitEventState();

    if (!opts.fromRemote) {
      bus.emit('campusEvent:sync', {
        action: 'start',
        kind: activeEvent.kind,
        name: activeEvent.name,
      });
    }
    if (!opts.silent) {
      const msg = activeEvent.kind === 'DACHSHUND_DASH'
        ? '🌭🏁 PICNIC DAY DACHSHUND DASH on the Main Quad! Grab 2+ Ribbons & reach the Finish (12, 138)!'
        : '🐄✨ GOLDEN COW STAMPEDE down Hutchison Dr! Scoop 5+ Golden Milk Orbs for +$400 Wrangler Bonus!';
      bus.emit('toast', { text: msg, tone: 'good' });
    }
    return true;
  }

  // =========================================================================
  // E. EVENT BUS SUBSCRIPTIONS
  // =========================================================================
  const unsubs = [
    bus.on('heat:change', (d) => {
      if (Number.isFinite(d?.stars)) busHeatStars = d.stars;
    }),
    bus.on('gps:pin', (d) => {
      if (d?.autoSprint) {
        currentPinIsAutoSprint = true;
        return;
      }
      currentPinIsAutoSprint = false;
      if (!d || d.clear || !Number.isFinite(Number(d.x)) || !Number.isFinite(Number(d.z))) {
        lastNonSprintPin = null;
      } else {
        lastNonSprintPin = { ...d };
      }
    }),
    bus.on('stunt:bank', (d) => {
      if (!activeSprint || !d || d.bailed) return;
      const pts = Math.max(0, Number(d.totalPoints) || 0);
      const shaveMs = Math.floor(pts / 500) * 500;
      if (shaveMs <= 0) return;
      const prevBonus = activeSprint.stuntBonusMs;
      activeSprint.stuntBonusMs = Math.min(5000, prevBonus + shaveMs);
      const added = activeSprint.stuntBonusMs - prevBonus;
      if (added > 0) {
        bus.emit('toast', {
          text: `⚡ Sprint Stunt Time Shave: -${(added / 1000).toFixed(1)}s!`,
          tone: 'good',
        });
        emitSprintState();
      }
    }),
    bus.on('sprint:start', (d) => {
      startSprint(d?.courseId, Boolean(d?.warp));
    }),
    bus.on('sprint:cancel', () => {
      cancelSprint();
    }),
    bus.on('sprint:requestState', () => {
      emitCatalog();
      emitSprintState();
      emitEventState();
    }),
    bus.on('sprint:remoteRecord', (d) => {
      const course = resolveCourse(d?.courseId);
      const timeMs = Math.round(Number(d?.timeMs) || 0);
      if (!course || !Number.isFinite(timeMs) || timeMs <= 0) return;
      const existing = lobbyRecords[course.id];
      if (!existing || timeMs < existing.timeMs) {
        lobbyRecords[course.id] = {
          timeMs,
          medal: String(d?.medal || 'FINISHED'),
          by: String(d?.by || d?.name || 'Aggie Peer'),
        };
        emitCatalog();
      }
    }),
    bus.on('campusEvent:trigger', (d) => {
      triggerEvent(d?.kind, Boolean(d?.warp));
    }),
    bus.on('campusEvent:remoteSync', (d) => {
      if (!d) return;
      if (d.action === 'start') {
        triggerEvent(d.kind, false, { silent: true, fromRemote: true });
      } else if (d.action === 'win') {
        const who = d.by || d.name ? `${String(d.by || 'An Aggie')} won` : 'Someone won';
        const evtTitle = d.name || (d.kind === 'DACHSHUND_DASH' ? 'Picnic Day Dachshund Dash' : 'Golden Cow Stampede');
        bus.emit('toast', { text: `🏆 ${who} the ${evtTitle}!`, tone: 'info' });
      }
    }),
    bus.on('player:respawn', (d) => {
      if (internalWarp || !activeSprint) return;
      const rx = Number(d?.x);
      const rz = Number(d?.z);
      const cp = activeSprint.course.checkpoints[activeSprint.cpIndex];
      if (!Number.isFinite(rx) || !Number.isFinite(rz) || Math.hypot(rx - cp.x, rz - cp.z) > 35) {
        cancelSprint({ silent: true });
      }
    }),
    bus.on('admin:command', (d) => {
      const cmd = String(d?.cmd || '').toLowerCase();
      const args = Array.isArray(d?.args) ? d.args : [];
      if (cmd === 'sprint') {
        const arg = String(args[0] || '').toLowerCase();
        if (arg === 'cancel' || arg === 'stop' || arg === 'off') {
          if (!cancelSprint()) {
            bus.emit('toast', { text: '[ADMIN] No active sprint to cancel.', tone: 'info' });
          }
          return;
        }
        const target = arg ? resolveCourse(arg) : SPRINT_COURSES[0];
        if (!target) {
          bus.emit('toast', { text: '[ADMIN] Usage: /sprint <1|2|3|silo|quad|stadium|cancel>', tone: 'bad' });
          return;
        }
        startSprint(target.id, true);
      } else if (cmd === 'event') {
        const arg = String(args[0] || '').toLowerCase();
        if (arg === 'stop' || arg === 'end' || arg === 'off' || arg === 'cancel') {
          if (!stopEvent()) {
            bus.emit('toast', { text: '[ADMIN] No campus mini-event active.', tone: 'info' });
          }
          return;
        }
        const kind = arg ? resolveEventKind(arg) : nextAutoEventKind;
        if (!kind) {
          bus.emit('toast', { text: '[ADMIN] Usage: /event <dachshund|stampede|stop>', tone: 'bad' });
          return;
        }
        triggerEvent(kind, true);
      }
    }),
  ];

  emitCatalog();

  // =========================================================================
  // F. PER-FRAME UPDATE
  // =========================================================================
  /**
   * @param {number} dt
   * @param {{ x?: number, y?: number, z?: number, heatStars?: number, ridingTrain?: boolean, ridingBus?: boolean } | null} [playerState]
   * @param {any} [_lightState]
   */
  function update(dt, playerState = null, _lightState = null) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
    animTime += safeDt;

    if (playerState && Number.isFinite(playerState.x) && Number.isFinite(playerState.z)) {
      lastPlayerState = /** @type {{ x: number, z: number, heatStars?: number, ridingTrain?: boolean, ridingBus?: boolean }} */ (playerState);
    }
    const hasPlayer = Boolean(lastPlayerState);
    const px = hasPlayer ? /** @type {number} */ (lastPlayerState?.x) : 0;
    const pz = hasPlayer ? /** @type {number} */ (lastPlayerState?.z) : 0;
    const canInteract = hasPlayer && !lastPlayerState?.ridingTrain && !lastPlayerState?.ridingBus;

    // 1. Update Start Arches (distance cull > 260m, proximity start <= 4.8m)
    for (let i = 0; i < arches.length; i++) {
      const a = arches[i];
      if (a.cooldown > 0) {
        a.cooldown = Math.max(0, a.cooldown - safeDt);
      }
      const dx = px - a.course.start.x;
      const dz = pz - a.course.start.z;
      const distSq = dx * dx + dz * dz;
      const visible = distSq <= ARCH_CULL_DIST_SQ;
      a.group.visible = visible;
      if (!visible) continue;

      a.ringMat.opacity = 0.58 + Math.sin(animTime * 4.0 + i) * 0.22;

      if (!activeSprint && canInteract && a.cooldown <= 0 && distSq <= ARCH_TRIGGER_RADIUS_SQ) {
        startSprint(a.course.id, false);
      }
    }

    // 2. Update Active Sprint Timer, Checkpoint Capture & Gates
    if (activeSprint) {
      activeSprint.elapsedMs += safeDt * 1000;
      activeTorus.rotation.y = animTime * 2.2;
      activeFloorRing.scale.setScalar(1.0 + Math.sin(animTime * 5.2) * 0.08);
      chevronPivot.position.y = 7.25 + Math.sin(animTime * 3.8) * 0.25;
      finishCrown.rotation.y = animTime * 2.8;
      finishCrown.position.y = 7.25 + Math.sin(animTime * 3.8) * 0.25;
      if (previewGateGroup.visible) {
        previewTorus.rotation.y = -animTime * 1.6;
      }

      const c = activeSprint.course;
      const cp = c.checkpoints[activeSprint.cpIndex];
      const dx = px - cp.x;
      const dz = pz - cp.z;
      if (canInteract && dx * dx + dz * dz <= CHECKPOINT_CAPTURE_RADIUS_SQ) {
        if (activeSprint.cpIndex + 1 < c.checkpoints.length) {
          activeSprint.cpIndex += 1;
          syncSprintGateVisuals();
          emitSprintState();
        } else {
          finishSprint();
        }
      }

      if (activeSprint) {
        sprintEmitAccum += safeDt;
        if (sprintEmitAccum >= 0.1) {
          sprintEmitAccum = 0;
          emitSprintState();
        }
      }
    }

    // 3. Auto-Schedule & Animate Campus Mini-Events
    if (!activeEvent) {
      nextAutoEventTimer -= safeDt;
      if (nextAutoEventTimer <= 0) {
        const kind = nextAutoEventKind;
        nextAutoEventKind = kind === 'DACHSHUND_DASH' ? 'GOLDEN_STAMPEDE' : 'DACHSHUND_DASH';
        nextAutoEventTimer = AUTO_EVENT_INTERVAL_S;
        triggerEvent(kind, false);
      }
      return;
    }

    activeEvent.timeLeftS = Math.max(0, activeEvent.timeLeftS - safeDt);
    activeEvent.elapsedS += safeDt;

    if (activeEvent.kind === 'DACHSHUND_DASH') {
      dachshundFinishRing.scale.setScalar(1.0 + Math.sin(animTime * 4.5) * 0.06);

      for (let i = 0; i < dachshunds.length; i++) {
        const d = dachshunds[i];
        const surge = 1.0 + 0.35 * Math.sin(animTime * 2.6 + d.phase);
        if (d.z < 138) {
          d.z = Math.min(138, d.z + d.speedBase * surge * safeDt);
        }
        const gy = safeGroundY(terrain, d.laneX, d.z);
        const hop = d.z < 138 ? Math.abs(Math.sin(animTime * 15.0 + d.phase)) * 0.07 : Math.abs(Math.sin(animTime * 8.0 + d.phase)) * 0.04;
        d.rig.group.position.set(d.laneX, gy + hop, d.z);
        d.rig.group.rotation.y = 0;
        d.rig.tail.rotation.y = Math.sin(animTime * 18.0 + d.phase) * 0.55;
        d.rig.head.rotation.x = Math.sin(animTime * 10.0 + d.phase) * 0.12;
        const stride = d.z < 138 ? Math.sin(animTime * 18.0 + d.phase) * 0.75 : 0;
        d.rig.legs[0].rotation.x = stride;
        d.rig.legs[1].rotation.x = -stride;
        d.rig.legs[2].rotation.x = -stride;
        d.rig.legs[3].rotation.x = stride;
      }

      for (let i = 0; i < ribbonOrbs.length; i++) {
        const orb = ribbonOrbs[i];
        if (orb.collected) continue;
        orb.core.rotation.y = animTime * 2.8 + orb.phase;
        orb.core.position.y = 1.05 + Math.sin(animTime * 3.4 + orb.phase) * 0.22;
        if (canInteract && (px - orb.x) ** 2 + (pz - orb.z) ** 2 <= 3.4 * 3.4) {
          orb.collected = true;
          orb.group.visible = false;
          activeEvent.collected += 1;
          bus.emit('campusEvent:reward', {
            kind: 'DACHSHUND_DASH',
            reason: 'ribbon',
            cash: 45,
            points: 1,
            spins: 0,
          });
          bus.emit('toast', {
            text: `🌭 Picnic Ribbon ${activeEvent.collected}/8! +$45`,
            tone: 'good',
          });
          emitEventState();
        }
      }

      if (
        canInteract &&
        !activeEvent.bonusClaimed &&
        activeEvent.collected >= 2 &&
        (px - 12) ** 2 + (pz - 138) ** 2 <= 7.0 * 7.0
      ) {
        activeEvent.bonusClaimed = true;
        bus.emit('campusEvent:reward', {
          kind: 'DACHSHUND_DASH',
          reason: 'finish',
          cash: 350,
          spins: 2,
          points: activeEvent.collected,
        });
        bus.emit('campusEvent:sync', {
          action: 'win',
          kind: 'DACHSHUND_DASH',
          name: activeEvent.name,
        });
        bus.emit('toast', {
          text: '🏆🌭 PICNIC DAY DACHSHUND DASH WIN! +$350 & +2 Free Spins!',
          tone: 'good',
        });
        stopEvent({ silent: true });
        return;
      }
    } else if (activeEvent.kind === 'GOLDEN_STAMPEDE') {
      const herdT = Math.min(1.0, activeEvent.elapsedS / 42.0);
      for (let i = 0; i < goldenCows.length; i++) {
        const cow = goldenCows[i];
        const ct = Math.max(0, Math.min(1, herdT - cow.leadOffset));
        samplePolylineInto(stampedePoly, ct, stampedeSample);
        const wobble = Math.sin(animTime * 2.4 + cow.phase) * 0.6;
        const cx = stampedeSample.x + stampedeSample.nx * (cow.laneOffset + wobble);
        const cz = stampedeSample.z + stampedeSample.nz * (cow.laneOffset + wobble);
        const gy = safeGroundY(terrain, cx, cz);
        const gallopBounce = Math.abs(Math.sin(animTime * 11.0 + cow.phase)) * 0.14;
        cow.rig.group.position.set(cx, gy + gallopBounce, cz);
        cow.rig.group.rotation.y = stampedeSample.yaw;
        cow.rig.head.rotation.x = Math.sin(animTime * 7.0 + cow.phase) * 0.14;
        const stride = Math.sin(animTime * 12.0 + cow.phase) * 0.65;
        cow.rig.legs[0].rotation.x = stride;
        cow.rig.legs[1].rotation.x = -stride;
        cow.rig.legs[2].rotation.x = -stride;
        cow.rig.legs[3].rotation.x = stride;
      }

      for (let i = 0; i < milkOrbs.length; i++) {
        const orb = milkOrbs[i];
        if (!orb.dropped && herdT >= orb.dropT) {
          orb.dropped = true;
          samplePolylineInto(stampedePoly, orb.dropT, stampedeSample);
          const lat = (i % 2 === 0 ? -1 : 1) * (1.2 + (i % 3) * 0.9);
          orb.x = stampedeSample.x + stampedeSample.nx * lat;
          orb.z = stampedeSample.z + stampedeSample.nz * lat;
          orb.baseY = safeGroundY(terrain, orb.x, orb.z);
          orb.group.position.set(orb.x, orb.baseY, orb.z);
          orb.group.visible = true;
        }
        if (!orb.dropped || orb.collected) continue;
        orb.core.rotation.y = animTime * 2.6 + orb.phase;
        orb.core.position.y = 1.05 + Math.sin(animTime * 3.2 + orb.phase) * 0.2;

        if (canInteract && (px - orb.x) ** 2 + (pz - orb.z) ** 2 <= 3.6 * 3.6) {
          orb.collected = true;
          orb.group.visible = false;
          activeEvent.collected += 1;
          bus.emit('campusEvent:reward', {
            kind: 'GOLDEN_STAMPEDE',
            reason: 'milk_orb',
            cash: 60,
            points: 1,
            methane: true,
          });
          bus.emit('buff:methane', { active: true, secondsLeft: 12 });
          bus.emit('toast', {
            text: `🐄✨ Golden Milk Orb ${activeEvent.collected}/8! +$60 & Methane Boost!`,
            tone: 'good',
          });
          if (activeEvent.collected >= 5 && !activeEvent.bonusClaimed) {
            activeEvent.bonusClaimed = true;
            bus.emit('campusEvent:reward', {
              kind: 'GOLDEN_STAMPEDE',
              reason: 'wrangler',
              cash: 400,
              points: 5,
            });
            bus.emit('campusEvent:sync', {
              action: 'win',
              kind: 'GOLDEN_STAMPEDE',
              name: activeEvent.name,
            });
            bus.emit('toast', {
              text: '🤠🏆 STAMPEDE WRANGLER (5+ Orbs)! +$400 Bonus!',
              tone: 'good',
            });
          }
          emitEventState();
        }
      }
    }

    if (activeEvent.timeLeftS <= 0) {
      stopEvent({ silent: false });
      return;
    }

    activeEvent.emitAccum += safeDt;
    if (activeEvent.emitAccum >= 0.2) {
      activeEvent.emitAccum = 0;
      emitEventState();
    }
  }

  function getSnapshot() {
    return {
      activeSprint: activeSprint
        ? {
            courseId: activeSprint.course.id,
            cpIndex: activeSprint.cpIndex,
            elapsedMs: Math.round(activeSprint.elapsedMs),
            stuntBonusMs: activeSprint.stuntBonusMs,
          }
        : null,
      personalBests: { ...personalBests },
      lobbyRecords: { ...lobbyRecords },
      activeEvent: activeEvent
        ? {
            kind: activeEvent.kind,
            name: activeEvent.name,
            timeLeftS: Number(activeEvent.timeLeftS.toFixed(2)),
            collected: activeEvent.collected,
            bonusClaimed: activeEvent.bonusClaimed,
          }
        : null,
    };
  }

  function dispose() {
    for (let i = 0; i < unsubs.length; i++) {
      unsubs[i]?.();
    }
    scene.remove(root);
    for (let i = 0; i < trackedGeos.length; i++) trackedGeos[i]?.dispose?.();
    for (let i = 0; i < trackedMats.length; i++) trackedMats[i]?.dispose?.();
    for (let i = 0; i < trackedTexs.length; i++) trackedTexs[i]?.dispose?.();
  }

  return {
    update,
    startSprint,
    cancelSprint,
    triggerEvent,
    getSnapshot,
    dispose,
  };
}
