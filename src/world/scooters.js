/**
 * Hostile Rogue E-Scooter Opps for Aggie Simulator ("They Want To Kill You!").
 *
 * Features:
 *  - 10 aggressive Rogue E-Scooter Opps patrolling high-traffic Davis zones:
 *    Quad, Silo Bike Circle, Shields, Death Star entrance, Arboretum bridge,
 *    Downtown G Street, and Tercero path.
 *  - Unmistakable lime-green (0x84ff00) & danger-red (0xff2d20) standing e-scooter,
 *    upright stem/handlebars, glowing angry red headlamp, leaning hoodied Opp rider,
 *    and pulsing red ground aggro ring that flares bright on lock-on.
 *  - Patrols at 14 m/s; locks on within 44m and weaves aggressively at 30–39 m/s.
 *  - Full counterplay: high-speed/boost KO launch (25m flying tumble + $35 bonus),
 *    Ghost Pepper Spray ('input:spray' / KeyQ) 6.0s chili stun within 12m,
 *    Bike Bell ('player:bell') 1.6s stagger within 16m, and 2.4s hit grace window.
 *  - Emits 'scooters:update' (~8 Hz), 'scooter:aggro', 'scooter:ko', 'scooter:hit', 'toast'.
 *
 * Model convention: forward = -Z, yaw = Math.atan2(-fx, -fz) (matches Three.js rotation.y & minimap).
 */
import * as THREE from 'three';
import { wallDistance } from './footprint.js';
import {
  CAMPUS_LANDMARKS,
  PARODY_TARGETS,
  DavisBus,
  latLonToWorld,
} from '../../contracts/WORLD_CONTRACT.js';

const LIME_GREEN = 0x84ff00;
const DANGER_RED = 0xff2d20;
const CHILI_ORANGE = 0xff7a00;

const PATROL_SPEED = 14.0;
const AGGRO_RANGE = 44.0;
const DEAGGRO_RANGE = 60.0;
const HIT_RADIUS = 2.1;
const KO_HIT_RADIUS = 2.45;
const HIT_GRACE_SECONDS = 2.4;
const LAUGH_BOUNCE_SECONDS = 2.5;
const KO_FLY_SECONDS = 5.0;
const KO_RESPAWN_SECONDS = 18.0;
const SPRAY_RADIUS = 12.0;
const SPRAY_STUN_SECONDS = 6.0;
const BELL_RADIUS = 16.0;
const BELL_STAGGER_SECONDS = 1.6;
const GRAVITY = 19.5;

/**
 * @typedef {{
 *   id: string,
 *   zone: string,
 *   homeX: number,
 *   homeZ: number,
 *   radiusX: number,
 *   radiusZ: number,
 *   patrolAngle: number,
 *   patrolDir: number,
 *   chargeSpeed: number,
 *   weaveFreq: number,
 *   weavePhase: number,
 *   x: number,
 *   y: number,
 *   z: number,
 *   vx: number,
 *   vz: number,
 *   yaw: number,
 *   aggro: boolean,
 *   stunTimer: number,
 *   staggerTimer: number,
 *   bounceTimer: number,
 *   koTimer: number,
 *   respawnTimer: number,
 *   airY: number,
 *   vy: number,
 *   koVx: number,
 *   koVz: number,
 *   koRotX: number,
 *   koRotZ: number,
 *   koSpinX: number,
 *   koSpinY: number,
 *   koSpinZ: number,
 *   group: any,
 *   riderPivot: any,
 *   ringMesh: any,
 *   ringMat: any,
 *   lampMat: any,
 *   stunHalo: any,
 * }} ScooterOpp
 */

/** @param {any} terrain @param {number} x @param {number} z */
function safeGroundY(terrain, x, z) {
  if (terrain && typeof terrain.getGroundHeight === 'function') {
    const h = terrain.getGroundHeight(x, z);
    return Number.isFinite(h) ? h : 0;
  }
  return 0;
}

/** @param {any} terrain @param {number} x @param {number} z */
function isSubmerged(terrain, x, z) {
  if (terrain && typeof terrain.isWater === 'function') {
    return Boolean(terrain.isWater(x, z));
  }
  return false;
}

/** @param {number} a */
function wrapAngle(a) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

/** @param {number} seed */
function seededRng(seed = 808) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** @param {EventTarget | null} el */
function isTypingTarget(el) {
  if (!el || typeof el !== 'object') return false;
  const elem = /** @type {{ tagName?: string, isContentEditable?: boolean }} */ (el);
  return Boolean(
    (elem.tagName && /^(INPUT|TEXTAREA|SELECT)$/.test(elem.tagName)) || elem.isContentEditable,
  );
}

/**
 * Create the 10 hostile Rogue E-Scooter Opps across Davis.
 * @param {any} scene
 * @param {any} terrain
 * @param {{ bus?: any, getColliders?: ((x: number, z: number, radius?: number) => any[]) | null }} [options]
 */
export function createScooterOpps(scene, terrain, { bus = DavisBus, getColliders = null } = {}) {
  const root = new THREE.Group();
  root.name = 'RogueScooterOpps';
  scene.add(root);

  const rng = seededRng(53099);

  /** Push an Opp cleanly outside any building polygon, AABB, or circle collider */
  function resolveOppWalls(opp, radius = 0.72) {
    if (typeof getColliders !== 'function') return;
    const cols = getColliders(opp.x, opp.z, 18);
    if (!Array.isArray(cols) || cols.length === 0) return;

    for (let pass = 0; pass < 2; pass++) {
      for (let c = 0; c < cols.length; c++) {
        const col = cols[c];
        if (!col) continue;
        let nx = 0;
        let nz = 0;
        let pen = 0;

        if (col.kind === 'circle' && Number.isFinite(col.x) && Number.isFinite(col.z) && Number.isFinite(col.radius)) {
          const dx = opp.x - col.x;
          const dz = opp.z - col.z;
          const minD = radius + col.radius;
          const dSq = dx * dx + dz * dz;
          if (dSq >= minD * minD) continue;
          const d = Math.sqrt(dSq) || 1e-4;
          nx = dx / d;
          nz = dz / d;
          pen = minD - d;
        } else if (col.footprint) {
          if (
            Number.isFinite(col.minX) &&
            (opp.x < col.minX - radius || opp.x > col.maxX + radius || opp.z < col.minZ - radius || opp.z > col.maxZ + radius)
          ) {
            continue;
          }
          const hit = wallDistance(col, opp.x, opp.z);
          if (!Number.isFinite(hit.distance) || hit.distance >= radius) continue;
          nx = Number.isFinite(hit.nx) ? hit.nx : 0;
          nz = Number.isFinite(hit.nz) ? hit.nz : 0;
          if (nx === 0 && nz === 0) continue;
          pen = radius - hit.distance;
        } else if (
          Number.isFinite(col.minX) &&
          Number.isFinite(col.maxX) &&
          Number.isFinite(col.minZ) &&
          Number.isFinite(col.maxZ)
        ) {
          const cx = Math.max(col.minX, Math.min(col.maxX, opp.x));
          const cz = Math.max(col.minZ, Math.min(col.maxZ, opp.z));
          const dx = opp.x - cx;
          const dz = opp.z - cz;
          const dSq = dx * dx + dz * dz;
          if (dSq >= radius * radius) continue;
          if (dSq > 1e-8) {
            const d = Math.sqrt(dSq);
            nx = dx / d;
            nz = dz / d;
            pen = radius - d;
          } else {
            const dL = Math.abs(opp.x - col.minX);
            const dR = Math.abs(col.maxX - opp.x);
            const dT = Math.abs(opp.z - col.minZ);
            const dB = Math.abs(col.maxZ - opp.z);
            const m = Math.min(dL, dR, dT, dB);
            if (m === dL) { nx = -1; pen = dL + radius; }
            else if (m === dR) { nx = 1; pen = dR + radius; }
            else if (m === dT) { nz = -1; pen = dT + radius; }
            else { nz = 1; pen = dB + radius; }
          }
        } else {
          continue;
        }

        opp.x += nx * pen;
        opp.z += nz * pen;
        const vn = opp.vx * nx + opp.vz * nz;
        if (vn < 0) {
          opp.vx -= vn * nx;
          opp.vz -= vn * nz;
        }
      }
    }
  }

  /** @type {{ geometries: any[], materials: any[] }} */
  const disposables = { geometries: [], materials: [] };
  const trackGeo = (g) => { disposables.geometries.push(g); return g; };
  const trackMat = (m) => { disposables.materials.push(m); return m; };

  // Contract landmark anchors
  const mu = latLonToWorld(CAMPUS_LANDMARKS.MU_SPAWN.lat, CAMPUS_LANDMARKS.MU_SPAWN.lon);
  const shields = latLonToWorld(CAMPUS_LANDMARKS.SHIELDS_LIBRARY.lat, CAMPUS_LANDMARKS.SHIELDS_LIBRARY.lon);
  const deathStar = latLonToWorld(CAMPUS_LANDMARKS.DEATH_STAR.lat, CAMPUS_LANDMARKS.DEATH_STAR.lon);
  const silo = latLonToWorld(CAMPUS_LANDMARKS.SILO_CASINO.lat, CAMPUS_LANDMARKS.SILO_CASINO.lon);
  const tercero = latLonToWorld(CAMPUS_LANDMARKS.TERCERO_COWS.lat, CAMPUS_LANDMARKS.TERCERO_COWS.lon);
  const crazy = latLonToWorld(PARODY_TARGETS.CRAZY_DEEDS.lat, PARODY_TARGETS.CRAZY_DEEDS.lon);

  const PATROL_ZONES = [
    { id: 'opp_quad_north', zone: 'Quad North', x: mu.x + 12, z: mu.z + 58, rx: 32, rz: 26 },
    { id: 'opp_quad_south', zone: 'Quad South', x: mu.x - 16, z: mu.z + 150, rx: 34, rz: 28 },
    { id: 'opp_silo_circle_1', zone: 'Silo Bike Circle', x: Math.round(silo.x), z: Math.round(silo.z) - 37, rx: 14, rz: 14 },
    { id: 'opp_silo_circle_2', zone: 'Silo Plaza', x: Math.round(silo.x) + 47, z: 322, rx: 18, rz: 14 },
    { id: 'opp_shields', zone: 'Shields Plaza', x: Math.round(shields.x) + 24, z: 205, rx: 22, rz: 16 },
    { id: 'opp_death_star', zone: 'Death Star Entrance', x: Math.round(deathStar.x) - 35, z: -48, rx: 16, rz: 18 },
    { id: 'opp_arb_bridge', zone: 'Arboretum Bridge', x: 0, z: 422, rx: 24, rz: 16 },
    { id: 'opp_g_street_n', zone: 'Downtown G St. North', x: Math.round(crazy.x) - 14, z: -236, rx: 8, rz: 34 },
    { id: 'opp_g_street_s', zone: 'Downtown G St. South', x: 920, z: -115, rx: 18, rz: 12 },
    { id: 'opp_tercero', zone: 'Tercero Path', x: -660, z: Math.round(tercero.z) - 251, rx: 26, rz: 20 },
  ];

  // Shared geometries & materials for the chaotic Rogue E-Scooter Opps
  const matDeckLime = trackMat(new THREE.MeshStandardMaterial({
    color: LIME_GREEN,
    emissive: 0x2d6b00,
    emissiveIntensity: 0.45,
    roughness: 0.35,
    metalness: 0.2,
  }));
  const matAccentRed = trackMat(new THREE.MeshStandardMaterial({
    color: DANGER_RED,
    emissive: 0x6e0904,
    emissiveIntensity: 0.4,
    roughness: 0.4,
    metalness: 0.25,
  }));
  const matStemDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x1a1e24, roughness: 0.55, metalness: 0.5 }));
  const matHoodieDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x1d1f26, roughness: 0.82 }));
  const matPants = trackMat(new THREE.MeshStandardMaterial({ color: 0x2a2f3a, roughness: 0.85 }));
  const matSkin = trackMat(new THREE.MeshStandardMaterial({ color: 0xe8bc96, roughness: 0.7 }));
  const matEyesGlow = trackMat(new THREE.MeshStandardMaterial({
    color: 0xff453a,
    emissive: 0xff2200,
    emissiveIntensity: 2.2,
    roughness: 0.2,
  }));
  const matChiliGlow = trackMat(new THREE.MeshBasicMaterial({
    color: CHILI_ORANGE,
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));

  const deckGeo = trackGeo(new THREE.BoxGeometry(0.34, 0.09, 1.28));
  const railGeo = trackGeo(new THREE.BoxGeometry(0.38, 0.05, 1.12));
  const fenderGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.14, 0.32));
  const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.1, 10));
  wheelGeo.rotateZ(Math.PI * 0.5);
  const stemGeo = trackGeo(new THREE.CylinderGeometry(0.035, 0.042, 1.15, 7));
  const barGeo = trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.62, 7));
  barGeo.rotateZ(Math.PI * 0.5);
  const gripGeo = trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.14, 7));
  gripGeo.rotateZ(Math.PI * 0.5);
  const lampGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.12, 0.14));

  // Hoodied Opp rider geometries
  const torsoGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.58, 0.28));
  const hoodGeo = trackGeo(new THREE.BoxGeometry(0.38, 0.38, 0.38));
  const faceGeo = trackGeo(new THREE.BoxGeometry(0.26, 0.22, 0.06));
  const visorEyeGeo = trackGeo(new THREE.BoxGeometry(0.22, 0.06, 0.05));
  const packGeo = trackGeo(new THREE.BoxGeometry(0.34, 0.42, 0.18));
  const armGeo = trackGeo(new THREE.BoxGeometry(0.13, 0.52, 0.13));
  const legGeo = trackGeo(new THREE.BoxGeometry(0.15, 0.62, 0.16));
  const shoeGeo = trackGeo(new THREE.BoxGeometry(0.17, 0.1, 0.28));

  const ringGeo = trackGeo(new THREE.RingGeometry(1.18, 1.62, 24));
  ringGeo.rotateX(-Math.PI * 0.5);
  const stunHaloGeo = trackGeo(new THREE.TorusGeometry(0.55, 0.06, 6, 16));
  stunHaloGeo.rotateX(Math.PI * 0.5);

  /**
   * Build one chaotic standing Rogue E-Scooter Opp mesh (forward = -Z).
   * @param {string} id
   */
  function buildScooterMesh(id) {
    const group = new THREE.Group();
    group.name = `ScooterOpp_${id}`;

    // Per-Opp aggro ring material & headlamp material for crisp per-unit flaring
    const ringMat = trackMat(new THREE.MeshBasicMaterial({
      color: DANGER_RED,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    }));
    const lampMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0xff3b30,
      emissive: DANGER_RED,
      emissiveIntensity: 1.9,
      roughness: 0.2,
    }));

    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.position.set(0, 0.08, 0);
    ringMesh.renderOrder = 3;
    group.add(ringMesh);

    // Rider + scooter chassis pivot (tilts/weaves/tumbles cleanly)
    const riderPivot = new THREE.Group();
    group.add(riderPivot);

    // Standing lime-green e-scooter deck + danger-red side rails
    const deck = new THREE.Mesh(deckGeo, matDeckLime);
    deck.position.set(0, 0.22, 0.04);
    deck.castShadow = true;
    riderPivot.add(deck);

    const sideRails = new THREE.Mesh(railGeo, matAccentRed);
    sideRails.position.set(0, 0.21, 0.04);
    riderPivot.add(sideRails);

    const rearFender = new THREE.Mesh(fenderGeo, matAccentRed);
    rearFender.position.set(0, 0.32, 0.56);
    riderPivot.add(rearFender);

    // Front & rear tires
    const frontWheel = new THREE.Mesh(wheelGeo, matStemDark);
    frontWheel.position.set(0, 0.18, -0.56);
    const rearWheel = new THREE.Mesh(wheelGeo, matStemDark);
    rearWheel.position.set(0, 0.18, 0.56);
    riderPivot.add(frontWheel, rearWheel);

    // Upright steering stem leaning slightly back
    const stem = new THREE.Mesh(stemGeo, matStemDark);
    stem.position.set(0, 0.78, -0.46);
    stem.rotation.x = 0.16;
    stem.castShadow = true;
    riderPivot.add(stem);

    // T-handlebars + lime grips
    const bar = new THREE.Mesh(barGeo, matStemDark);
    bar.position.set(0, 1.32, -0.37);
    const gripL = new THREE.Mesh(gripGeo, matDeckLime);
    gripL.position.set(-0.27, 1.32, -0.37);
    const gripR = new THREE.Mesh(gripGeo, matDeckLime);
    gripR.position.set(0.27, 1.32, -0.37);
    riderPivot.add(bar, gripL, gripR);

    // Angry glowing red headlamp on front of stem (-Z)
    const lamp = new THREE.Mesh(lampGeo, lampMat);
    lamp.position.set(0, 1.24, -0.48);
    riderPivot.add(lamp);

    // Chaotic hoodied Opp rider leaning aggressively forward over deck
    const riderBody = new THREE.Group();
    riderBody.position.set(0, 0.28, 0.12);
    riderPivot.add(riderBody);

    // Staggered scooter-stance legs
    const legL = new THREE.Mesh(legGeo, matPants);
    legL.position.set(-0.1, 0.34, -0.1);
    legL.rotation.x = 0.12;
    const legR = new THREE.Mesh(legGeo, matPants);
    legR.position.set(0.1, 0.34, 0.14);
    legR.rotation.x = -0.14;
    const shoeL = new THREE.Mesh(shoeGeo, matDeckLime);
    shoeL.position.set(-0.1, 0.05, -0.14);
    const shoeR = new THREE.Mesh(shoeGeo, matAccentRed);
    shoeR.position.set(0.1, 0.05, 0.14);
    riderBody.add(legL, legR, shoeL, shoeR);

    // Forward-leaning hoodie torso + danger-red backpack
    const upper = new THREE.Group();
    upper.position.set(0, 0.66, 0.02);
    upper.rotation.x = -0.34; // leaning forward like a feral scooter demon!
    riderBody.add(upper);

    const torso = new THREE.Mesh(torsoGeo, matHoodieDark);
    torso.position.set(0, 0.28, 0);
    torso.castShadow = true;
    upper.add(torso);

    const pack = new THREE.Mesh(packGeo, matAccentRed);
    pack.position.set(0, 0.3, 0.21);
    upper.add(pack);

    // Raised danger-red hood + glowing angry eyes peering out
    const hood = new THREE.Mesh(hoodGeo, matAccentRed);
    hood.position.set(0, 0.72, -0.02);
    hood.castShadow = true;
    upper.add(hood);

    const face = new THREE.Mesh(faceGeo, matSkin);
    face.position.set(0, 0.7, -0.19);
    const angryEyes = new THREE.Mesh(visorEyeGeo, matEyesGlow);
    angryEyes.position.set(0, 0.73, -0.22);
    upper.add(face, angryEyes);

    // Outstretched arms gripping handlebars
    const armL = new THREE.Mesh(armGeo, matHoodieDark);
    armL.position.set(-0.27, 0.42, -0.22);
    armL.rotation.x = 1.08;
    const armR = new THREE.Mesh(armGeo, matHoodieDark);
    armR.position.set(0.27, 0.42, -0.22);
    armR.rotation.x = 1.08;
    upper.add(armL, armR);

    // Floating chili-orange stun halo (hidden unless ghost-peppered)
    const stunHalo = new THREE.Mesh(stunHaloGeo, matChiliGlow);
    stunHalo.position.set(0, 1.98, 0);
    stunHalo.visible = false;
    riderPivot.add(stunHalo);

    return { group, riderPivot, ringMesh, ringMat, lampMat, stunHalo };
  }

  /** @type {ScooterOpp[]} */
  const opps = [];

  for (let i = 0; i < PATROL_ZONES.length; i++) {
    const zDef = PATROL_ZONES[i];
    const built = buildScooterMesh(zDef.id);
    root.add(built.group);

    const angle = (i / PATROL_ZONES.length) * Math.PI * 2 + rng() * 0.8;
    const x = zDef.x + Math.cos(angle) * zDef.rx;
    const z = zDef.z + Math.sin(angle) * zDef.rz;
    const y = safeGroundY(terrain, x, z);

    built.group.position.set(x, y, z);

    opps.push({
      id: zDef.id,
      zone: zDef.zone,
      homeX: zDef.x,
      homeZ: zDef.z,
      radiusX: zDef.rx,
      radiusZ: zDef.rz,
      patrolAngle: angle,
      patrolDir: i % 2 === 0 ? 1 : -1,
      chargeSpeed: 30.0 + rng() * 9.0, // 30–39 m/s feral charge speed!
      weaveFreq: 5.0 + rng() * 3.5,
      weavePhase: rng() * Math.PI * 2,
      x,
      y,
      z,
      vx: 0,
      vz: 0,
      yaw: 0,
      aggro: false,
      stunTimer: 0,
      staggerTimer: 0,
      bounceTimer: 0,
      koTimer: 0,
      respawnTimer: 0,
      airY: 0,
      vy: 0,
      koVx: 0,
      koVz: 0,
      koRotX: 0,
      koRotZ: 0,
      koSpinX: 0,
      koSpinY: 0,
      koSpinZ: 0,
      group: built.group,
      riderPivot: built.riderPivot,
      ringMesh: built.ringMesh,
      ringMat: built.ringMat,
      lampMat: built.lampMat,
      stunHalo: built.stunHalo,
    });
  }

  // =========================================================================
  // COUNTERPLAY STATE & EVENT LISTENERS (Spray, Bike Bell, Heist/Nitro sync)
  // =========================================================================
  let clock = 0;
  let emitAccum = 0;
  let lastAggroCount = 0;
  let hitGraceTimer = 0;
  let lastSprayClock = -10;
  let busBusted = false;
  let busNitroActive = false;
  const lastPlayerPos = { x: mu.x, y: 0, z: mu.z, valid: false };

  /**
   * Ghost-pepper stun all active Opps within `radius` meters of (x, z).
   * @param {number} x
   * @param {number} z
   * @param {number} [radius]
   * @param {number} [duration]
   */
  function stunNear(x, z, radius = SPRAY_RADIUS, duration = SPRAY_STUN_SECONDS) {
    const r = Math.max(1, Number(radius) || SPRAY_RADIUS);
    const dur = Math.max(0.5, Number(duration) || SPRAY_STUN_SECONDS);
    let stunnedCount = 0;

    for (let i = 0; i < opps.length; i++) {
      const opp = opps[i];
      if (opp.koTimer > 0 || opp.respawnTimer > 0) continue;
      const dx = opp.x - x;
      const dz = opp.z - z;
      const d = Math.hypot(dx, dz);
      if (d <= r) {
        opp.stunTimer = Math.max(opp.stunTimer, dur);
        opp.aggro = false;
        // Slight jolt backward when hit with pepper spray
        if (d > 0.05) {
          opp.vx = (dx / d) * 4.0;
          opp.vz = (dz / d) * 4.0;
        }
        stunnedCount += 1;
      }
    }

    return stunnedCount;
  }

  /** Handle Ghost Pepper Spray from either 'input:spray' or KeyQ */
  function triggerSpray() {
    if (clock - lastSprayClock < 0.15) return;
    lastSprayClock = clock;
    if (!lastPlayerPos.valid) return;

    const count = stunNear(lastPlayerPos.x, lastPlayerPos.z, SPRAY_RADIUS, SPRAY_STUN_SECONDS);
    if (count > 0) {
      bus?.emit?.('toast', {
        text: `Ghost-peppered ${count} E-Scooter Opp(s)! 🌶️`,
        tone: 'good',
      });
    }
  }

  /** @type {Array<() => void>} */
  const unsubs = [];

  if (bus && typeof bus.on === 'function') {
    unsubs.push(
      bus.on('input:spray', () => {
        triggerSpray();
      }),
    );

    unsubs.push(
      bus.on('player:bell', (detail) => {
        const bx = Number.isFinite(detail?.x) ? detail.x : lastPlayerPos.x;
        const bz = Number.isFinite(detail?.z) ? detail.z : lastPlayerPos.z;
        if (!Number.isFinite(bx) || !Number.isFinite(bz)) return;

        for (let i = 0; i < opps.length; i++) {
          const opp = opps[i];
          if (opp.koTimer > 0 || opp.respawnTimer > 0) continue;
          const dx = opp.x - bx;
          const dz = opp.z - bz;
          const d = Math.hypot(dx, dz);
          if (d <= BELL_RADIUS) {
            opp.staggerTimer = Math.max(opp.staggerTimer, BELL_STAGGER_SECONDS);
            const nx = d > 0.05 ? dx / d : Math.sin(opp.yaw);
            const nz = d > 0.05 ? dz / d : Math.cos(opp.yaw);
            // Knock startled Opp slightly back off player's tail
            opp.vx = nx * 11.5;
            opp.vz = nz * 11.5;
          }
        }
      }),
    );

    unsubs.push(
      bus.on('heist:state', (detail) => {
        busBusted = detail?.phase === 'BUSTED';
      }),
    );

    unsubs.push(
      bus.on('buff:nitro', (detail) => {
        busNitroActive = Boolean(detail?.active);
      }),
    );
  }

  /** @param {KeyboardEvent} e */
  function onKeyDown(e) {
    if (e.repeat || e.code !== 'KeyQ') return;
    if (isTypingTarget(e.target)) return;
    triggerSpray();
  }

  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('keydown', onKeyDown);
  }

  // =========================================================================
  // MAIN AI, COMBAT & ANIMATION UPDATE
  // =========================================================================
  /**
   * Update all 10 Rogue E-Scooter Opps, aggro pursuit, KO launches, and hits.
   * @param {number} dt
   * @param {{
   *   x?: number,
   *   y?: number,
   *   z?: number,
   *   vx?: number,
   *   vz?: number,
   *   speed?: number,
   *   isBiking?: boolean,
   *   nitroActive?: boolean,
   *   driftBoostTimer?: number,
   *   boostPadTimer?: number,
   *   isBusted?: boolean,
   *   hidden?: boolean,
   *   isHidden?: boolean,
   * } | null} [playerState]
   */
  function update(dt, playerState = null) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
    clock += safeDt;

    if (hitGraceTimer > 0) {
      hitGraceTimer = Math.max(0, hitGraceTimer - safeDt);
    }

    const hasPlayer = Boolean(
      playerState && Number.isFinite(playerState.x) && Number.isFinite(playerState.z),
    );
    const px = hasPlayer ? Number(playerState?.x) : 0;
    const pz = hasPlayer ? Number(playerState?.z) : 0;
    const py = hasPlayer && Number.isFinite(playerState?.y)
      ? Number(playerState?.y)
      : (hasPlayer ? safeGroundY(terrain, px, pz) : 0);

    let playerSpeed = 0;
    if (hasPlayer) {
      if (Number.isFinite(playerState?.speed)) {
        playerSpeed = Number(playerState?.speed);
      } else if (Number.isFinite(playerState?.vx) && Number.isFinite(playerState?.vz)) {
        playerSpeed = Math.hypot(Number(playerState?.vx), Number(playerState?.vz));
      } else if (lastPlayerPos.valid && safeDt > 1e-4) {
        playerSpeed = Math.hypot(px - lastPlayerPos.x, pz - lastPlayerPos.z) / safeDt;
      }
      lastPlayerPos.x = px;
      lastPlayerPos.y = py;
      lastPlayerPos.z = pz;
      lastPlayerPos.valid = true;
    }

    const playerBustedOrHidden = Boolean(
      busBusted || playerState?.isBusted || playerState?.hidden || playerState?.isHidden,
    );
    const playerCanObliterate = Boolean(
      playerSpeed >= 41 ||
      playerState?.nitroActive ||
      busNitroActive ||
      (Number(playerState?.driftBoostTimer) || 0) > 0 ||
      (Number(playerState?.boostPadTimer) || 0) > 0,
    );

    let aggroCount = 0;

    for (let i = 0; i < opps.length; i++) {
      const opp = opps[i];

      // ---------------------------------------------------------------------
      // STATE 1: RESPAWN WAIT (hidden for 18s after 5s flying KO)
      // ---------------------------------------------------------------------
      if (opp.respawnTimer > 0) {
        opp.respawnTimer = Math.max(0, opp.respawnTimer - safeDt);
        opp.group.visible = false;
        opp.aggro = false;
        if (opp.respawnTimer === 0) {
          // Respawn cleanly back on patrol turf
          opp.x = opp.homeX + Math.cos(opp.patrolAngle) * opp.radiusX;
          opp.z = opp.homeZ + Math.sin(opp.patrolAngle) * opp.radiusZ;
          opp.y = safeGroundY(terrain, opp.x, opp.z);
          opp.airY = 0;
          opp.vy = 0;
          opp.vx = 0;
          opp.vz = 0;
          opp.koRotX = 0;
          opp.koRotZ = 0;
          opp.stunTimer = 0;
          opp.staggerTimer = 0;
          opp.bounceTimer = 0;
          opp.riderPivot.rotation.set(0, 0, 0);
          opp.riderPivot.position.set(0, 0, 0);
          opp.ringMesh.visible = true;
          opp.group.visible = true;
        }
        continue;
      }

      // ---------------------------------------------------------------------
      // STATE 2: FLYING KO TUMBLE (5s spinning ~25m through the air!)
      // ---------------------------------------------------------------------
      if (opp.koTimer > 0) {
        opp.koTimer = Math.max(0, opp.koTimer - safeDt);
        opp.aggro = false;
        opp.ringMesh.visible = false;
        opp.stunHalo.visible = false;

        opp.x += opp.koVx * safeDt;
        opp.z += opp.koVz * safeDt;
        const drag = opp.airY > 0.05 ? 0.82 : 0.25;
        opp.koVx *= Math.pow(drag, safeDt);
        opp.koVz *= Math.pow(drag, safeDt);

        opp.vy -= GRAVITY * safeDt;
        opp.airY += opp.vy * safeDt;
        if (opp.airY < 0) {
          opp.airY = 0;
          if (Math.abs(opp.vy) > 2.2) {
            opp.vy = -opp.vy * 0.42;
            opp.koSpinX *= 0.72;
            opp.koSpinZ *= 0.72;
          } else {
            opp.vy = 0;
            opp.koSpinX *= Math.pow(0.15, safeDt);
            opp.koSpinZ *= Math.pow(0.15, safeDt);
          }
        }

        opp.koRotX += opp.koSpinX * safeDt;
        opp.yaw = wrapAngle(opp.yaw + opp.koSpinY * safeDt);
        opp.koRotZ += opp.koSpinZ * safeDt;
        opp.y = safeGroundY(terrain, opp.x, opp.z);

        opp.group.position.set(opp.x, opp.y + opp.airY, opp.z);
        opp.group.rotation.y = opp.yaw;
        opp.riderPivot.position.set(0, 0.35, 0);
        opp.riderPivot.rotation.set(opp.koRotX, 0, opp.koRotZ);

        if (opp.koTimer === 0) {
          opp.respawnTimer = KO_RESPAWN_SECONDS;
          opp.group.visible = false;
        }
        continue;
      }

      opp.group.visible = true;
      opp.ringMesh.visible = true;

      // ---------------------------------------------------------------------
      // STATE 3: CHILI PEPPER STUN (6.0s wobbling with orange chili halo!)
      // ---------------------------------------------------------------------
      if (opp.stunTimer > 0) {
        opp.stunTimer = Math.max(0, opp.stunTimer - safeDt);
        opp.aggro = false;
        opp.vx *= Math.pow(0.08, safeDt);
        opp.vz *= Math.pow(0.08, safeDt);
        opp.x += opp.vx * safeDt;
        opp.z += opp.vz * safeDt;
        resolveOppWalls(opp);
        opp.y = safeGroundY(terrain, opp.x, opp.z);

        const wobble = Math.sin(clock * 19 + i * 1.3) * 0.36;
        opp.group.position.set(opp.x, opp.y, opp.z);
        opp.group.rotation.y = opp.yaw + Math.sin(clock * 9 + i) * 0.25;
        opp.riderPivot.position.set(0, 0, 0);
        opp.riderPivot.rotation.set(0, 0, wobble);

        opp.stunHalo.visible = true;
        opp.stunHalo.rotation.z = clock * 6;
        opp.ringMat.color.setHex(CHILI_ORANGE);
        opp.ringMat.opacity = 0.52 + Math.sin(clock * 14) * 0.22;
        opp.ringMesh.scale.setScalar(1.08);
        opp.lampMat.emissive.setHex(CHILI_ORANGE);
        opp.lampMat.emissiveIntensity = 1.6;
        continue;
      }

      opp.stunHalo.visible = false;
      opp.lampMat.emissive.setHex(DANGER_RED);

      // ---------------------------------------------------------------------
      // STATE 4: BIKE BELL STAGGER (1.6s knocked back off player's tail)
      // ---------------------------------------------------------------------
      if (opp.staggerTimer > 0) {
        opp.staggerTimer = Math.max(0, opp.staggerTimer - safeDt);
        opp.vx *= Math.pow(0.18, safeDt);
        opp.vz *= Math.pow(0.18, safeDt);
        const nx = opp.x + opp.vx * safeDt;
        const nz = opp.z + opp.vz * safeDt;
        if (!isSubmerged(terrain, nx, nz)) {
          opp.x = nx;
          opp.z = nz;
          resolveOppWalls(opp);
        }
        opp.y = safeGroundY(terrain, opp.x, opp.z);

        const shake = Math.sin(clock * 26 + i) * 0.28;
        opp.group.position.set(opp.x, opp.y, opp.z);
        opp.group.rotation.y = opp.yaw;
        opp.riderPivot.position.set(0, Math.abs(Math.sin(clock * 18)) * 0.14, 0);
        opp.riderPivot.rotation.set(-0.22, 0, shake);
        opp.ringMat.color.setHex(0xffb800);
        opp.ringMat.opacity = 0.45;
        continue;
      }

      // ---------------------------------------------------------------------
      // STATE 5: LAUGHING BOUNCE-BACK AFTER RAMMING PLAYER (2.5s)
      // ---------------------------------------------------------------------
      if (opp.bounceTimer > 0) {
        opp.bounceTimer = Math.max(0, opp.bounceTimer - safeDt);
        opp.aggro = false;
        const nx = opp.x + opp.vx * safeDt;
        const nz = opp.z + opp.vz * safeDt;
        if (!isSubmerged(terrain, nx, nz)) {
          opp.x = nx;
          opp.z = nz;
          resolveOppWalls(opp);
        }
        opp.vx *= Math.pow(0.45, safeDt);
        opp.vz *= Math.pow(0.45, safeDt);
        opp.y = safeGroundY(terrain, opp.x, opp.z);

        // Taunting little bounce-laugh hop!
        const laughHop = Math.abs(Math.sin(clock * 13 + i)) * 0.34;
        opp.group.position.set(opp.x, opp.y, opp.z);
        opp.group.rotation.y = opp.yaw;
        opp.riderPivot.position.set(0, laughHop, 0);
        opp.riderPivot.rotation.set(0, 0, Math.sin(clock * 16 + i) * 0.18);
        opp.ringMat.color.setHex(DANGER_RED);
        opp.ringMat.opacity = 0.4;
        continue;
      }

      // ---------------------------------------------------------------------
      // STATE 6: AGGRO EVALUATION & PATROL vs FERAL CHARGE
      // ---------------------------------------------------------------------
      const dxP = hasPlayer ? px - opp.x : 9999;
      const dzP = hasPlayer ? pz - opp.z : 9999;
      const distP = Math.hypot(dxP, dzP);

      if (!hasPlayer || playerBustedOrHidden) {
        opp.aggro = false;
      } else if (!opp.aggro && distP <= AGGRO_RANGE) {
        opp.aggro = true;
      } else if (opp.aggro && distP > DEAGGRO_RANGE) {
        opp.aggro = false;
      }

      let moveSpeed = PATROL_SPEED;
      let targetVx = 0;
      let targetVz = 0;
      let leanRoll = 0;

      if (opp.aggro) {
        aggroCount += 1;
        const dirX = distP > 0.05 ? dxP / distP : 0;
        const dirZ = distP > 0.05 ? dzP / distP : -1;
        // Lateral feral scooter weave that tapers close-in so they actually connect!
        const weaveScale = Math.min(1, Math.max(0, (distP - 3.0) / 14.0));
        const weave = Math.sin(clock * opp.weaveFreq + opp.weavePhase) * 0.38 * weaveScale;
        const perpX = -dirZ;
        const perpZ = dirX;
        let aimX = dirX + perpX * weave;
        let aimZ = dirZ + perpZ * weave;
        const aimLen = Math.hypot(aimX, aimZ) || 1;
        aimX /= aimLen;
        aimZ /= aimLen;

        moveSpeed = opp.chargeSpeed;
        targetVx = aimX * moveSpeed;
        targetVz = aimZ * moveSpeed;
        leanRoll = -weave * 0.65;
      } else {
        // Smooth elliptical patrol around home zone at 14 m/s
        const avgR = Math.max(8, (opp.radiusX + opp.radiusZ) * 0.5);
        opp.patrolAngle += opp.patrolDir * (PATROL_SPEED / avgR) * safeDt;
        const goalX = opp.homeX + Math.cos(opp.patrolAngle) * opp.radiusX;
        const goalZ = opp.homeZ + Math.sin(opp.patrolAngle) * opp.radiusZ;
        const gdx = goalX - opp.x;
        const gdz = goalZ - opp.z;
        const gd = Math.hypot(gdx, gdz);
        if (gd > 0.1) {
          targetVx = (gdx / gd) * PATROL_SPEED;
          targetVz = (gdz / gd) * PATROL_SPEED;
        }
      }

      // Smooth steering blend
      const blend = Math.min(1, safeDt * (opp.aggro ? 6.5 : 4.5));
      opp.vx += (targetVx - opp.vx) * blend;
      opp.vz += (targetVz - opp.vz) * blend;

      const nextX = opp.x + opp.vx * safeDt;
      const nextZ = opp.z + opp.vz * safeDt;
      if (!isSubmerged(terrain, nextX, nextZ)) {
        opp.x = nextX;
        opp.z = nextZ;
        resolveOppWalls(opp);
      } else {
        // Deflect away from deep Arboretum creek
        opp.vx *= -0.6;
        opp.vz *= -0.6;
      }

      const spd = Math.hypot(opp.vx, opp.vz);
      if (spd > 0.4) {
        const wantYaw = Math.atan2(-opp.vx, -opp.vz);
        const diff = wrapAngle(wantYaw - opp.yaw);
        opp.yaw = wrapAngle(opp.yaw + diff * Math.min(1, safeDt * 10.0));
      }

      opp.y = safeGroundY(terrain, opp.x, opp.z);

      // Update visuals (aggro flare ring + glowing red headlamp + leaning scooter rider)
      opp.group.position.set(opp.x, opp.y, opp.z);
      opp.group.rotation.y = opp.yaw;
      const buzzY = Math.sin(clock * 24 + i) * (opp.aggro ? 0.04 : 0.015);
      opp.riderPivot.position.set(0, buzzY, 0);
      opp.riderPivot.rotation.set(opp.aggro ? -0.1 : 0, 0, leanRoll);

      opp.ringMat.color.setHex(DANGER_RED);
      if (opp.aggro) {
        const pulse = 0.5 + 0.5 * Math.sin(clock * 14 + i);
        opp.ringMat.opacity = 0.62 + pulse * 0.3;
        opp.ringMesh.scale.setScalar(1.16 + pulse * 0.18);
        opp.lampMat.emissiveIntensity = 2.6 + pulse * 1.1;
      } else {
        opp.ringMat.opacity = 0.22;
        opp.ringMesh.scale.setScalar(0.95);
        opp.lampMat.emissiveIntensity = 1.4;
      }

      // ---------------------------------------------------------------------
      // COMBAT COLLISION CHECKS WITH PLAYER
      // ---------------------------------------------------------------------
      if (hasPlayer && !playerBustedOrHidden) {
        const cdx = px - opp.x;
        const cdz = pz - opp.z;
        const cdist = Math.hypot(cdx, cdz);
        const heightGap = Math.abs(py - opp.y);

        // 1) Player OBLITERATES Opp while boosting or biking super fast!
        if (playerCanObliterate && cdist <= KO_HIT_RADIUS && heightGap < 2.6) {
          // Launch Opp ~25m spinning through the air!
          let lx = 0;
          let lz = 0;
          if (Number.isFinite(playerState?.vx) && Number.isFinite(playerState?.vz)) {
            const pSpd = Math.hypot(Number(playerState?.vx), Number(playerState?.vz));
            if (pSpd > 1) {
              lx = Number(playerState?.vx) / pSpd;
              lz = Number(playerState?.vz) / pSpd;
            }
          }
          if (lx === 0 && lz === 0) {
            lx = cdist > 0.05 ? -cdx / cdist : Math.sin(opp.yaw);
            lz = cdist > 0.05 ? -cdz / cdist : Math.cos(opp.yaw);
          }

          if (opp.aggro) aggroCount = Math.max(0, aggroCount - 1);
          opp.koTimer = KO_FLY_SECONDS;
          opp.aggro = false;
          opp.airY = 0.25;
          opp.vy = 12.5 + rng() * 2.5;
          opp.koVx = lx * 16.5 + (rng() - 0.5) * 4.0;
          opp.koVz = lz * 16.5 + (rng() - 0.5) * 4.0;
          opp.koSpinX = (rng() > 0.5 ? 1 : -1) * (10 + rng() * 6);
          opp.koSpinY = (rng() > 0.5 ? 1 : -1) * (12 + rng() * 6);
          opp.koSpinZ = (rng() > 0.5 ? 1 : -1) * (9 + rng() * 5);

          bus?.emit?.('scooter:ko', { bonus: 35, x: opp.x, z: opp.z, id: opp.id });
          bus?.emit?.('toast', {
            text: 'SCOOTER OPP OBLITERATED! +$35 ⚡',
            tone: 'good',
          });
          continue;
        }

        // 2) Opp RAMS slower Player (with 2.4s invulnerability grace!)
        if (
          !playerCanObliterate &&
          hitGraceTimer <= 0 &&
          cdist <= HIT_RADIUS &&
          heightGap < 2.2
        ) {
          hitGraceTimer = HIT_GRACE_SECONDS;
          const nx = cdist > 0.05 ? cdx / cdist : -Math.sin(opp.yaw);
          const nz = cdist > 0.05 ? cdz / cdist : -Math.cos(opp.yaw);

          bus?.emit?.('scooter:hit', {
            nx,
            nz,
            damage: 1,
            loss: 20,
            x: opp.x,
            z: opp.z,
          });

          // Opp bounces back laughing for 2.5s
          if (opp.aggro) aggroCount = Math.max(0, aggroCount - 1);
          opp.bounceTimer = LAUGH_BOUNCE_SECONDS;
          opp.aggro = false;
          opp.vx = -nx * 10.5;
          opp.vz = -nz * 10.5;
          continue;
        }
      }
    }

    // Emit 'scooter:aggro' whenever aggro count changes
    if (aggroCount !== lastAggroCount) {
      lastAggroCount = aggroCount;
      bus?.emit?.('scooter:aggro', {
        active: aggroCount > 0,
        count: aggroCount,
      });
    }

    // Emit 'scooters:update' at ~8 Hz for Carbon's minimap
    emitAccum += safeDt;
    if (emitAccum >= 1 / 8) {
      emitAccum = 0;
      /** @type {Array<{ id: string, x: number, z: number, yaw: number, aggro: boolean, stunned: boolean }>} */
      const activeScooters = [];
      for (let i = 0; i < opps.length; i++) {
        const opp = opps[i];
        if (opp.respawnTimer > 0) continue;
        activeScooters.push({
          id: opp.id,
          x: opp.x,
          z: opp.z,
          yaw: opp.yaw,
          aggro: opp.aggro,
          stunned: opp.stunTimer > 0,
        });
      }
      bus?.emit?.('scooters:update', { scooters: activeScooters });
    }
  }

  /** Return read-only snapshots of all 10 Rogue E-Scooter Opps */
  function getScooters() {
    return opps.map((opp) => ({
      id: opp.id,
      zone: opp.zone,
      x: opp.x,
      y: opp.y,
      z: opp.z,
      yaw: opp.yaw,
      aggro: opp.aggro,
      stunned: opp.stunTimer > 0,
      ko: opp.koTimer > 0 || opp.respawnTimer > 0,
    }));
  }

  function dispose() {
    for (let i = 0; i < unsubs.length; i++) {
      try {
        unsubs[i]();
      } catch {
        // ignore
      }
    }
    if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
      window.removeEventListener('keydown', onKeyDown);
    }
    scene.remove(root);
    for (const g of disposables.geometries) g.dispose();
    for (const m of disposables.materials) m.dispose();
  }

  // Initial placement pass so Opps stand cleanly on ground at frame 0
  update(0.016, null);

  return {
    update,
    stunNear,
    getScooters,
    dispose,
  };
}
