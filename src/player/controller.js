import { wallDistance } from '../world/footprint.js';
/**
 * Aggie Simulator — 3D Player Controller (On-Foot + Mountable Bike + Cargo E-Bike)
 * Owns expressive low-poly Aggie student mesh, bike/e-bike visuals, carried cash register,
 * camera-relative WASD/Arrow/virtual joystick movement, carving/drift/bunny-hop/ragdoll physics,
 * AABB slide collisions, boosts, and DavisBus synchronization.
 */
import * as THREE from 'three';
import { SAC, STOPS, rideFrame } from '../world/rail.js';
import { storeWorldPoint } from '../world/storefronts.js';
import { DavisBus, CAMPUS_LANDMARKS, latLonToWorld } from '../../contracts/WORLD_CONTRACT.js';
import { STYLE_GUIDE } from '../../contracts/STYLE_GUIDE.js';

const P = STYLE_GUIDE.palette;

const TUNING = Object.freeze({
  walkSpeed: 10.0,
  sprintSpeed: 14.0,
  rustyBikeSpeed: 40.0,
  cargoEbikeSpeed: 44.0,
  waterSpeedMult: 0.68,
  caffeineMult: 1.25,
  caffeineDurationS: 45,
  methaneMult: 1.40,
  methaneDurationS: 12,
  footAccel: 44,
  footDecel: 34,
  bikeAccel: 34,
  bikeEbikeAccel: 42,
  bikeCoastDecel: 16,
  bikeBrakeDecel: 48,
  footRadius: 0.32,
  bikeRadius: 0.42,
  footJumpVel: 6.4,
  bikeHopVel: 6.9,
  gravity: 20.0,
  ragdollSpeedThreshold: 34.0,
  ragdollDurationS: 0.9,
  ragdollCooldownS: 0.65,
  colliderQueryRadius: 25,
});

const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const isTypingTarget = (el) =>
  !!(el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable));

/** @type {Record<string, number>} */
const BIKE_COLOR_HEX = Object.freeze({
  rust: 0x9b4b2b,
  rusty: 0x9b4b2b,
  default: 0x9b4b2b,
  navy: P.aggieNavy,
  aggie_navy: P.aggieNavy,
  blue: 0x1d4ed8,
  gold: P.aggieGold,
  aggie_gold: P.aggieGold,
  yellow: 0xfacc15,
  red: 0xd93829,
  hotred: 0xd93829,
  crimson: 0xc81e1e,
  hot_red: 0xd93829,
  crazy_red: 0xd93829,
  unitrans: 0xd93829,
  green: 0x2e8b57,
  arboretum: 0x2e8b57,
  emerald: 0x10b981,
  cyan: 0x00e5ff,
  electric: 0x00e5ff,
  neon_cyan: 0x00e5ff,
  teal: 0x14b8a6,
  pink: 0xff2e93,
  hot_pink: 0xff2e93,
  magenta: 0xd946ef,
  purple: 0x8b5cf6,
  violet: 0x7c3aed,
  orange: 0xff7a1a,
  sunset: 0xf97316,
  black: 0x1b1e24,
  matte_black: 0x1b1e24,
  stealth: 0x1b1e24,
  midnight: 0x111827,
  carbon: 0x23272f,
  white: 0xf4f1ea,
  pearl: 0xf4f1ea,
  silver: 0xcbd5e1,
  chrome: 0xdbe2ea,
  lime: 0xd4ff00,
  neon_lime: 0xd4ff00,
  taps: 0xd4ff00,
  cow: 0xf7f5ef,
  cow_print: 0xf7f5ef,
  dairy: 0xf7f5ef,
});

/** @type {Record<string, number>} */
const HOODIE_COLOR_HEX = Object.freeze({
  navy: P.aggieNavy,
  aggie_navy: P.aggieNavy,
  default: P.aggieNavy,
  blue: 0x1d4ed8,
  gold: P.aggieGold,
  aggie_gold: P.aggieGold,
  yellow: 0xeab308,
  red: 0xd93829,
  hotred: 0xd93829,
  crimson: 0xb91c1c,
  crazy_red: 0xd93829,
  unitrans: 0xd93829,
  green: 0x2e6b48,
  arboretum: 0x2e6b48,
  forest: 0x1f5135,
  black: 0x1d2028,
  stealth: 0x1d2028,
  charcoal: 0x2d323b,
  midnight: 0x111827,
  white: 0xf0ede6,
  cream: 0xe6d7b9,
  gray: 0x6b7280,
  grey: 0x6b7280,
  concrete: 0x6b7280,
  espresso: 0x4b2e20,
  purple: 0x7c3aed,
  violet: 0x6d28d9,
  pink: 0xe83e8c,
  hot_pink: 0xff2e93,
  cyan: 0x0891b2,
  teal: 0x0d9488,
  orange: 0xea580c,
  sunset: 0xf97316,
  lime: 0xb8e600,
  taps: 0xd4ff00,
  cow: 0xf4f1ea,
  cow_print: 0xf4f1ea,
});

/**
 * @param {any} val
 * @param {Record<string, number>} map
 * @param {number} fallback
 * @returns {number}
 */
function resolveColorHex(val, map, fallback) {
  if (val === null || val === undefined) return fallback;
  if (typeof val === 'object') {
    return resolveColorHex(val.hex ?? val.color ?? val.id, map, fallback);
  }
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string') {
    const trimmed = val.trim().toLowerCase();
    if (!trimmed) return fallback;
    if (/^#[0-9a-f]{6}$/.test(trimmed)) return Number.parseInt(trimmed.slice(1), 16);
    if (/^0x[0-9a-f]{6}$/.test(trimmed)) return Number.parseInt(trimmed, 16);
    const norm = trimmed.replace(/[-\s]+/g, '_');
    if (Object.hasOwn(map, trimmed)) return map[trimmed];
    if (Object.hasOwn(map, norm)) return map[norm];
  }
  return fallback;
}

/** @param {any} val */
function isCowColor(val) {
  const raw = typeof val === 'object' && val !== null ? (val.id ?? val.name ?? val.color) : val;
  if (typeof raw !== 'string') return false;
  const norm = raw.trim().toLowerCase().replace(/[-\s]+/g, '_');
  return norm === 'cow' || norm === 'cow_print' || norm === 'dairy' || norm === 'tercero_cow';
}

/** @type {WeakMap<object, any>} */
const colliderCache = new WeakMap();

function normalizeCollider(c) {
  if (!c) return null;
  if (typeof c === 'object' && colliderCache.has(c)) {
    return colliderCache.get(c);
  }
  const topY = Number.isFinite(c.topY)
    ? c.topY
    : (Number.isFinite(c.height) ? (Number(c.baseY) || 0) + c.height : Infinity);
  const baseY = Number.isFinite(c.baseY) ? c.baseY : -Infinity;
  /** @type {any} */
  let normalized = null;
  if (c.kind === 'circle' && Number.isFinite(c.x) && Number.isFinite(c.z) && Number.isFinite(c.radius) && c.radius > 0) {
    normalized = { kind: 'circle', x: c.x, z: c.z, radius: c.radius, baseY, topY };
  } else if (Number.isFinite(c.minX) && Number.isFinite(c.maxX) && Number.isFinite(c.minZ) && Number.isFinite(c.maxZ)) {
    normalized = { kind: 'aabb', minX: c.minX, maxX: c.maxX, minZ: c.minZ, maxZ: c.maxZ, baseY, topY };
  } else if (c.min && c.max && Number.isFinite(c.min.x) && Number.isFinite(c.max.x)) {
    normalized = { kind: 'aabb', minX: c.min.x, maxX: c.max.x, minZ: c.min.z, maxZ: c.max.z, baseY, topY };
  } else if (Number.isFinite(c.x) && Number.isFinite(c.z)) {
    const hw = c.hw ?? c.halfW ?? (Number.isFinite(c.w) ? c.w * 0.5 : Number.isFinite(c.width) ? c.width * 0.5 : null);
    const hd = c.hd ?? c.halfD ?? (Number.isFinite(c.d) ? c.d * 0.5 : Number.isFinite(c.depth) ? c.depth * 0.5 : null);
    if (Number.isFinite(hw) && Number.isFinite(hd)) {
      normalized = { kind: 'aabb', minX: c.x - hw, maxX: c.x + hw, minZ: c.z - hd, maxZ: c.z + hd, baseY, topY };
    } else if (Number.isFinite(c.radius) && c.radius > 0) {
      normalized = { kind: 'circle', x: c.x, z: c.z, radius: c.radius, baseY, topY };
    }
  }
  if (typeof c === 'object') {
    colliderCache.set(c, normalized);
  }
  return normalized;
}

function buildPlayerVisuals() {
  const disposables = [];
  const trackGeo = (g) => { disposables.push(g); return g; };
  const trackMat = (m) => { disposables.push(m); return m; };

  const matHoodie = trackMat(new THREE.MeshStandardMaterial({ color: P.aggieNavy, roughness: 0.78 }));
  const matGold = trackMat(new THREE.MeshStandardMaterial({ color: P.aggieGold, roughness: 0.45, metalness: 0.15 }));
  const matSkin = trackMat(new THREE.MeshStandardMaterial({ color: 0xf1c29b, roughness: 0.72 }));
  const matPants = trackMat(new THREE.MeshStandardMaterial({ color: 0x263242, roughness: 0.85 }));
  const matShoe = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.6 }));
  const matDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e2126, roughness: 0.8 }));
  const matMetal = trackMat(new THREE.MeshStandardMaterial({ color: 0xc2c7ce, roughness: 0.35, metalness: 0.75 }));
  const matBikeFrame = trackMat(new THREE.MeshStandardMaterial({ color: 0x9b4b2b, roughness: 0.82, metalness: 0.25 }));
  const matBasket = trackMat(new THREE.MeshStandardMaterial({ color: 0x8b6b43, roughness: 0.85 }));
  const matBattery = trackMat(new THREE.MeshStandardMaterial({
    color: 0x00e5ff,
    emissive: 0x00d4ff,
    emissiveIntensity: 1.25,
    roughness: 0.25,
    metalness: 0.3,
  }));
  const matHeadlight = trackMat(new THREE.MeshStandardMaterial({
    color: 0xfff8d6,
    emissive: 0xffe588,
    emissiveIntensity: 1.6,
    roughness: 0.2,
  }));
  const matHeadlightLens = trackMat(new THREE.MeshStandardMaterial({
    color: 0xfff8d6,
    emissive: 0xfff0b3,
    emissiveIntensity: 0.15,
    roughness: 0.15,
  }));
  const matTaillight = trackMat(new THREE.MeshStandardMaterial({
    color: 0xff2222,
    emissive: 0xff1111,
    emissiveIntensity: 0.15,
    roughness: 0.2,
  }));
  const matUnderglow = trackMat(new THREE.MeshStandardMaterial({
    color: 0x00e5ff,
    emissive: 0x00f0ff,
    emissiveIntensity: 1.6,
    roughness: 0.2,
  }));
  const matCrate = trackMat(new THREE.MeshStandardMaterial({ color: 0x1c3d6e, roughness: 0.72 }));
  const matRegisterBody = trackMat(new THREE.MeshStandardMaterial({ color: 0xb9b4a8, roughness: 0.5, metalness: 0.35 }));
  const matRegisterScreen = trackMat(new THREE.MeshStandardMaterial({
    color: 0x22ff66,
    emissive: 0x19d455,
    emissiveIntensity: 1.1,
    roughness: 0.3,
  }));
  const matCash = trackMat(new THREE.MeshStandardMaterial({ color: 0x3fa34d, roughness: 0.7 }));

  const root = new THREE.Group();
  root.name = 'AggiePlayerRoot';

  const stuntPivot = new THREE.Group();
  stuntPivot.position.set(0, 0.75, 0);
  stuntPivot.rotation.order = 'YXZ';
  root.add(stuntPivot);

  const leanPivot = new THREE.Group();
  leanPivot.position.set(0, -0.75, 0);
  stuntPivot.add(leanPivot);

  // ---- Student Character (model forward = -Z) ----
  const characterGroup = new THREE.Group();
  leanPivot.add(characterGroup);

  const torsoGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.56, 0.26));
  const torso = new THREE.Mesh(torsoGeo, matHoodie);
  torso.position.set(0, 1.05, 0);
  torso.castShadow = true;
  characterGroup.add(torso);

  // Aggie Gold chest stripe + hood collar
  const stripe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.08, 0.275)), matGold);
  stripe.position.set(0, 1.12, 0);
  characterGroup.add(stripe);

  const hood = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.14, 0.18)), matHoodie);
  hood.position.set(0, 1.33, 0.08);
  characterGroup.add(hood);

  // Aggie Gold backpack (+Z back)
  const backpack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.34, 0.42, 0.18)), matGold);
  backpack.position.set(0, 1.08, 0.2);
  backpack.castShadow = true;
  characterGroup.add(backpack);

  const packPocket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.16, 0.06)), matHoodie);
  packPocket.position.set(0, 0.98, 0.3);
  characterGroup.add(packPocket);

  // Head + Aggie Cap facing -Z
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.48, 0);
  characterGroup.add(headGroup);

  const head = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.3, 0.3, 0.3)), matSkin);
  head.castShadow = true;
  headGroup.add(head);

  const capCrown = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.11, 0.32)), matHoodie);
  capCrown.position.set(0, 0.14, 0);
  headGroup.add(capCrown);

  const capBrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.3, 0.035, 0.14)), matGold);
  capBrim.position.set(0, 0.1, -0.2);
  headGroup.add(capBrim);

  const eyeGeo = trackGeo(new THREE.BoxGeometry(0.045, 0.045, 0.02));
  const leftEye = new THREE.Mesh(eyeGeo, matDark);
  leftEye.position.set(-0.07, 0.01, -0.155);
  const rightEye = new THREE.Mesh(eyeGeo, matDark);
  rightEye.position.set(0.07, 0.01, -0.155);
  headGroup.add(leftEye, rightEye);

  // Accessory: Golden Picnic Day Crown on rider's head
  const accCrownGroup = new THREE.Group();
  accCrownGroup.visible = false;
  accCrownGroup.position.set(0, 0.22, 0);
  const crownBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.15, 0.14, 0.07, 10)), matGold);
  accCrownGroup.add(crownBase);
  const spikeGeo = trackGeo(new THREE.ConeGeometry(0.038, 0.11, 4));
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2;
    const spike = new THREE.Mesh(spikeGeo, matGold);
    spike.position.set(Math.sin(ang) * 0.12, 0.075, Math.cos(ang) * 0.12);
    accCrownGroup.add(spike);
  }
  const crownGem = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.055, 0.055, 0.04)), matBattery);
  crownGem.position.set(0, 0.01, -0.145);
  accCrownGroup.add(crownGem);
  headGroup.add(accCrownGroup);

  // Arms
  const armGeo = trackGeo(new THREE.BoxGeometry(0.13, 0.44, 0.13));
  const handGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.1, 0.11));

  function makeArm(side) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.3, 1.28, 0);
    const sleeve = new THREE.Mesh(armGeo, matHoodie);
    sleeve.position.set(0, -0.2, 0);
    sleeve.castShadow = true;
    const hand = new THREE.Mesh(handGeo, matSkin);
    hand.position.set(0, -0.45, 0);
    pivot.add(sleeve, hand);
    characterGroup.add(pivot);
    return pivot;
  }
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Legs
  const legGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.56, 0.16));
  const shoeGeo = trackGeo(new THREE.BoxGeometry(0.17, 0.1, 0.24));

  function makeLeg(side) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.12, 0.74, 0);
    const leg = new THREE.Mesh(legGeo, matPants);
    leg.position.set(0, -0.28, 0);
    leg.castShadow = true;
    const shoe = new THREE.Mesh(shoeGeo, matShoe);
    shoe.position.set(0, -0.58, -0.04);
    pivot.add(leg, shoe);
    characterGroup.add(pivot);
    return pivot;
  }
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  // ---- Rusty Single-Speed Bike (visible when isBiking) ----
  const bikeGroup = new THREE.Group();
  bikeGroup.visible = false;
  leanPivot.add(bikeGroup);

  const tireGeo = trackGeo(new THREE.TorusGeometry(0.32, 0.048, 8, 18));
  const rimGeo = trackGeo(new THREE.TorusGeometry(0.26, 0.018, 6, 16));
  const hubGeo = trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.1, 8));
  const spokeGeo = trackGeo(new THREE.BoxGeometry(0.014, 0.54, 0.014));

  const wheelRims = [];
  function makeWheel(zPos) {
    const wheel = new THREE.Group();
    wheel.position.set(0, 0.36, zPos);
    const tire = new THREE.Mesh(tireGeo, matDark);
    tire.rotation.y = Math.PI * 0.5;
    tire.castShadow = true;
    const rim = new THREE.Mesh(rimGeo, matMetal);
    rim.rotation.y = Math.PI * 0.5;
    wheelRims.push(rim);
    const hub = new THREE.Mesh(hubGeo, matMetal);
    hub.rotation.z = Math.PI * 0.5;
    wheel.add(tire, rim, hub);
    for (let i = 0; i < 3; i++) {
      const sp = new THREE.Mesh(spokeGeo, matMetal);
      sp.rotation.x = (i * Math.PI) / 3;
      wheel.add(sp);
    }
    bikeGroup.add(wheel);
    return wheel;
  }
  const frontWheel = makeWheel(-0.62);
  const rearWheel = makeWheel(0.58);

  // Diamond Frame Tubes
  const tubeGeo = trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 1, 7));
  function addTube(parent, ax, ay, az, bx, by, bz, mat = matBikeFrame, radiusScale = 1) {
    const dx = bx - ax, dy = by - ay, dz = bz - az;
    const len = Math.hypot(dx, dy, dz);
    const mesh = new THREE.Mesh(tubeGeo, mat);
    mesh.scale.set(radiusScale, len, radiusScale);
    mesh.position.set((ax + bx) * 0.5, (ay + by) * 0.5, (az + bz) * 0.5);
    const dir = new THREE.Vector3(dx, dy, dz).normalize();
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // Bottom bracket at (0, 0.34, 0.05), seat cluster at (0, 0.86, 0.22), head tube at (0, 0.92, -0.44)
  addTube(bikeGroup, 0, 0.34, 0.05, 0, 0.86, 0.22); // seat tube
  addTube(bikeGroup, 0, 0.82, 0.21, 0, 0.88, -0.42); // top tube
  addTube(bikeGroup, 0, 0.34, 0.05, 0, 0.82, -0.43); // down tube
  addTube(bikeGroup, 0, 0.34, 0.05, 0, 0.36, 0.58, matBikeFrame, 0.85); // chainstay
  addTube(bikeGroup, 0, 0.82, 0.21, 0, 0.36, 0.58, matBikeFrame, 0.8); // seatstay
  addTube(bikeGroup, 0, 0.98, -0.44, 0, 0.36, -0.62, matBikeFrame, 1.05); // front fork

  // Saddle
  const saddle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.06, 0.28)), matDark);
  saddle.position.set(0, 0.92, 0.24);
  bikeGroup.add(saddle);

  // Handlebars + Grips + Brass Bell + Front Basket
  const handlebarGroup = new THREE.Group();
  handlebarGroup.position.set(0, 1.02, -0.46);
  bikeGroup.add(handlebarGroup);

  const bar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.62, 8)), matMetal);
  bar.rotation.z = Math.PI * 0.5;
  handlebarGroup.add(bar);

  const gripGeo = trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.14, 8));
  const gripL = new THREE.Mesh(gripGeo, matDark);
  gripL.rotation.z = Math.PI * 0.5;
  gripL.position.set(-0.26, 0, 0);
  const gripR = new THREE.Mesh(gripGeo, matDark);
  gripR.rotation.z = Math.PI * 0.5;
  gripR.position.set(0.26, 0, 0);
  handlebarGroup.add(gripL, gripR);

  const bell = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.035, 8, 6)), matGold);
  bell.position.set(0.15, 0.04, -0.02);
  handlebarGroup.add(bell);

  const basket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.2, 0.22)), matBasket);
  basket.position.set(0, -0.14, -0.16);
  handlebarGroup.add(basket);

  // ---- Real 3D Bike LED Headlight + Volumetric Beam Cone ----
  const headlightHousing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.08, 0.12)), matDark);
  headlightHousing.position.set(0, -0.02, -0.08);
  const headlightLens = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.085, 0.055, 0.03)), matHeadlightLens);
  headlightLens.position.set(0, -0.02, -0.145);
  handlebarGroup.add(headlightHousing, headlightLens);

  const beamGeo = trackGeo(new THREE.ConeGeometry(3.2, 18, 16, 1, true));
  beamGeo.translate(0, -9, 0);
  const matBeam = trackMat(new THREE.MeshBasicMaterial({
    color: 0xfff2c2,
    transparent: true,
    opacity: 0.14,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const headlightBeam = new THREE.Mesh(beamGeo, matBeam);
  headlightBeam.position.set(0, -0.02, -0.15);
  headlightBeam.rotation.x = Math.PI * 0.5 - 0.09;
  headlightBeam.visible = false;
  headlightBeam.renderOrder = 2;
  handlebarGroup.add(headlightBeam);

  // Forward-offset real dynamic PointLight illuminating the road ahead
  const headlightLight = new THREE.PointLight(0xfff3cc, 0, 32, 1.5);
  headlightLight.position.set(0, 1.25, -7.5);
  bikeGroup.add(headlightLight);

  // Rear Glowing Red LED Tail-Light on seatpost/rack
  const taillightHousing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.09, 0.06, 0.07)), matDark);
  taillightHousing.position.set(0, 0.78, 0.62);
  const taillightLens = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.07, 0.04, 0.03)), matTaillight);
  taillightLens.position.set(0, 0.78, 0.66);
  const matTailGlow = trackMat(new THREE.MeshBasicMaterial({
    color: 0xff2a2a,
    transparent: true,
    opacity: 0.35,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const taillightGlow = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.24, 12)), matTailGlow);
  taillightGlow.position.set(0, 0.78, 0.69);
  taillightGlow.visible = false;
  bikeGroup.add(taillightHousing, taillightLens, taillightGlow);

  // ---- Cow Print Spots Group (shown when bikeColor is 'cow') ----
  const cowSpotsGroup = new THREE.Group();
  cowSpotsGroup.visible = false;
  const spotCoords = [
    [0, 0.85, -0.1, 0.075, 0.075, 0.14],
    [0, 0.58, -0.18, 0.075, 0.12, 0.1],
    [0, 0.62, 0.14, 0.075, 0.11, 0.08],
    [0, 0.66, -0.53, 0.072, 0.12, 0.08],
    [0, 0.35, 0.34, 0.07, 0.07, 0.13],
  ];
  for (const [sx, sy, sz, sw, sh, sd] of spotCoords) {
    const sp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sw, sh, sd)), matDark);
    sp.position.set(sx, sy, sz);
    cowSpotsGroup.add(sp);
  }
  bikeGroup.add(cowSpotsGroup);

  // ---- Frame Style Flourishes (BMX, Fixie, Cruiser) ----
  // 1. BMX: compact high-rise stunt crossbar + 4 axle stunt pegs
  const bmxBarGroup = new THREE.Group();
  bmxBarGroup.visible = false;
  const bmxCrossbar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.42, 8)), matMetal);
  bmxCrossbar.rotation.z = Math.PI * 0.5;
  bmxCrossbar.position.set(0, 0.09, 0);
  const bmxRiserL = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.14, 8)), matMetal);
  bmxRiserL.position.set(-0.18, 0.05, 0);
  const bmxRiserR = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.14, 8)), matMetal);
  bmxRiserR.position.set(0.18, 0.05, 0);
  bmxBarGroup.add(bmxCrossbar, bmxRiserL, bmxRiserR);
  handlebarGroup.add(bmxBarGroup);

  const bmxGroup = new THREE.Group();
  bmxGroup.visible = false;
  const pegGeo = trackGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.16, 8));
  const pegPositions = [
    [-0.14, 0.36, -0.62],
    [0.14, 0.36, -0.62],
    [-0.14, 0.36, 0.58],
    [0.14, 0.36, 0.58],
  ];
  for (const [px, py, pz] of pegPositions) {
    const peg = new THREE.Mesh(pegGeo, matMetal);
    peg.rotation.z = Math.PI * 0.5;
    peg.position.set(px, py, pz);
    bmxGroup.add(peg);
  }
  bikeGroup.add(bmxGroup);

  // 2. Fixie: aero drop handlebars + sleek aero track fork/seatpost
  const fixieBarGroup = new THREE.Group();
  fixieBarGroup.visible = false;
  const dropGeo = trackGeo(new THREE.TorusGeometry(0.09, 0.018, 7, 12, Math.PI));
  const dropL = new THREE.Mesh(dropGeo, matDark);
  dropL.rotation.y = Math.PI * 0.5;
  dropL.rotation.x = Math.PI * 0.5;
  dropL.position.set(-0.26, -0.08, -0.05);
  const dropR = new THREE.Mesh(dropGeo, matDark);
  dropR.rotation.y = Math.PI * 0.5;
  dropR.rotation.x = Math.PI * 0.5;
  dropR.position.set(0.26, -0.08, -0.05);
  fixieBarGroup.add(dropL, dropR);
  handlebarGroup.add(fixieBarGroup);

  const fixieGroup = new THREE.Group();
  fixieGroup.visible = false;
  const aeroFin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.025, 0.42, 0.12)), matBikeFrame);
  aeroFin.position.set(0, 0.62, 0.18);
  aeroFin.rotation.x = -0.26;
  fixieGroup.add(aeroFin);
  bikeGroup.add(fixieGroup);

  // 3. Cruiser: wide swept golden handlebars + golden wheel fenders
  const cruiserBarGroup = new THREE.Group();
  cruiserBarGroup.visible = false;
  const cruiserCenter = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.5, 8)), matGold);
  cruiserCenter.rotation.z = Math.PI * 0.5;
  cruiserCenter.position.set(0, 0.06, 0.02);
  const sweepGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.28, 8));
  const sweepL = new THREE.Mesh(sweepGeo, matGold);
  sweepL.position.set(-0.34, 0.06, 0.11);
  sweepL.rotation.z = Math.PI * 0.5;
  sweepL.rotation.y = -0.68;
  const sweepR = new THREE.Mesh(sweepGeo, matGold);
  sweepR.position.set(0.34, 0.06, 0.11);
  sweepR.rotation.z = Math.PI * 0.5;
  sweepR.rotation.y = 0.68;
  cruiserBarGroup.add(cruiserCenter, sweepL, sweepR);
  handlebarGroup.add(cruiserBarGroup);

  const cruiserGroup = new THREE.Group();
  cruiserGroup.visible = false;
  const fenderGeo = trackGeo(new THREE.TorusGeometry(0.37, 0.032, 6, 14, Math.PI * 0.85));
  const fenderFront = new THREE.Mesh(fenderGeo, matGold);
  fenderFront.rotation.y = Math.PI * 0.5;
  fenderFront.rotation.z = 0.2;
  fenderFront.position.set(0, 0.36, -0.62);
  const fenderRear = new THREE.Mesh(fenderGeo, matGold);
  fenderRear.rotation.y = Math.PI * 0.5;
  fenderRear.rotation.z = 0.2;
  fenderRear.position.set(0, 0.36, 0.58);
  cruiserGroup.add(fenderFront, fenderRear);
  bikeGroup.add(cruiserGroup);

  // ---- 3D Bike Accessories (Crate, Underglow, Cowbell) ----
  // Milk Crate Basket
  const accCrateGroup = new THREE.Group();
  accCrateGroup.visible = false;
  const crateFloor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.04, 0.32)), matCrate);
  crateFloor.position.set(0, 0.78, 0.55);
  const crateWallFB = trackGeo(new THREE.BoxGeometry(0.38, 0.24, 0.035));
  const crateWallLR = trackGeo(new THREE.BoxGeometry(0.035, 0.24, 0.32));
  const crateF = new THREE.Mesh(crateWallFB, matCrate);
  crateF.position.set(0, 0.9, 0.4);
  const crateB = new THREE.Mesh(crateWallFB, matCrate);
  crateB.position.set(0, 0.9, 0.7);
  const crateL = new THREE.Mesh(crateWallLR, matCrate);
  crateL.position.set(-0.175, 0.9, 0.55);
  const crateR = new THREE.Mesh(crateWallLR, matCrate);
  crateR.position.set(0.175, 0.9, 0.55);
  const crateTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.4, 0.035, 0.34)), matGold);
  crateTrim.position.set(0, 1.02, 0.55);
  accCrateGroup.add(crateFloor, crateF, crateB, crateL, crateR, crateTrim);
  bikeGroup.add(accCrateGroup);

  // Underglow Neon Strip + Ground Glow Halo
  const accUnderglowGroup = new THREE.Group();
  accUnderglowGroup.visible = false;
  const underStrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.045, 0.92)), matUnderglow);
  underStrip.position.set(0, 0.24, -0.02);
  const matUnderglowHalo = trackMat(new THREE.MeshBasicMaterial({
    color: 0x00e5ff,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const underHalo = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.95, 18)), matUnderglowHalo);
  underHalo.rotation.x = -Math.PI * 0.5;
  underHalo.position.set(0, 0.05, 0);
  underHalo.scale.set(0.75, 1.35, 1);
  accUnderglowGroup.add(underStrip, underHalo);
  bikeGroup.add(accUnderglowGroup);

  // Golden Handlebar Cowbell
  const accCowbellGroup = new THREE.Group();
  accCowbellGroup.visible = false;
  accCowbellGroup.position.set(-0.14, -0.05, -0.06);
  const cowbellBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.052, 0.11, 4)), matGold);
  cowbellBody.rotation.y = Math.PI * 0.25;
  const cowbellClapper = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.018, 6, 6)), matDark);
  cowbellClapper.position.set(0, -0.06, 0);
  accCowbellGroup.add(cowbellBody, cowbellClapper);
  handlebarGroup.add(accCowbellGroup);

  // Pedal Crankset
  const crankGroup = new THREE.Group();
  crankGroup.position.set(0, 0.34, 0.05);
  bikeGroup.add(crankGroup);
  const pedalBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.34, 0.03, 0.04)), matMetal);
  crankGroup.add(pedalBar);

  // ---- Cargo E-Bike Upgrade Group (shown when CARGO_EBIKE owned OR buff:nitro active) ----
  const ebikeUpgradeGroup = new THREE.Group();
  ebikeUpgradeGroup.visible = false;
  bikeGroup.add(ebikeUpgradeGroup);

  // Gold-trimmed rear cargo platform + side rails
  const cargoDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.06, 0.62)), matGold);
  cargoDeck.position.set(0, 0.78, 0.56);
  cargoDeck.castShadow = true;
  ebikeUpgradeGroup.add(cargoDeck);

  const railGeo = trackGeo(new THREE.BoxGeometry(0.04, 0.16, 0.62));
  const railL = new THREE.Mesh(railGeo, matHoodie);
  railL.position.set(-0.22, 0.85, 0.56);
  const railR = new THREE.Mesh(railGeo, matHoodie);
  railR.position.set(0.22, 0.85, 0.56);
  ebikeUpgradeGroup.add(railL, railR);

  // Rear rack struts
  addTube(ebikeUpgradeGroup, -0.18, 0.76, 0.72, -0.06, 0.38, 0.58, matGold, 0.9);
  addTube(ebikeUpgradeGroup, 0.18, 0.76, 0.72, 0.06, 0.38, 0.58, matGold, 0.9);

  // Glowing cyan/gold battery pack on down tube + rear booster core
  const batteryPack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.16, 0.38)), matBattery);
  batteryPack.position.set(0, 0.58, -0.18);
  batteryPack.rotation.x = 0.72;
  ebikeUpgradeGroup.add(batteryPack);

  const rearCell = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.12, 0.22)), matBattery);
  rearCell.position.set(0, 0.71, 0.78);
  ebikeUpgradeGroup.add(rearCell);

  // Front fairing + LED headlight
  const fairing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.22, 0.12)), matGold);
  fairing.position.set(0, 0.92, -0.56);
  const headlight = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.08, 0.05)), matHeadlight);
  headlight.position.set(0, 0.94, -0.63);
  ebikeUpgradeGroup.add(fairing);
  const beam = new THREE.SpotLight(0xfff5da, 62, 24, .34, .72, 1.4);
  beam.position.set(0,.96,-.74);
  beam.target.position.set(0,0,-7);
  const rearLamp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(.19,.085,.06)),
    trackMat(new THREE.MeshStandardMaterial({color:0xff263c,emissive:0xff0612,emissiveIntensity:2})));
  rearLamp.position.set(0,.77,.94);
  addTube(bikeGroup,0,.78,.23,0,.77,.94,matBikeFrame,.65);
  bikeGroup.add(headlight,beam,beam.target,rearLamp);
  beam.name='Bike headlight';
  rearLamp.name='Bike tail light';

  // ---- Carried Stolen Cash Register Mesh ----
  const registerGroup = new THREE.Group();
  registerGroup.visible = false;
  leanPivot.add(registerGroup);

  const regBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.14, 0.36)), matRegisterBody);
  regBase.castShadow = true;
  const regTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.2, 0.24)), matRegisterBody);
  regTop.position.set(0, 0.16, 0.04);
  regTop.castShadow = true;
  const regScreen = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.09, 0.04)), matRegisterScreen);
  regScreen.position.set(0, 0.28, 0.04);
  const regDrawer = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.34, 0.08, 0.14)), matDark);
  regDrawer.position.set(0, -0.01, -0.2);
  const regBills = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.04, 0.12)), matCash);
  regBills.position.set(0.02, 0.03, -0.22);
  const regCord = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.34, 6)), matDark);
  regCord.position.set(0.16, -0.1, 0.18);
  regCord.rotation.z = 0.45;
  registerGroup.add(regBase, regTop, regScreen, regDrawer, regBills, regCord);

  // ---- Particle Trail Pool (World Space: Nitro / Methane / Drift Sparks / Stunts / Boosts) ----
  const trailGroup = new THREE.Group();
  trailGroup.name = 'AggiePlayerTrail';
  const particleGeo = trackGeo(new THREE.IcosahedronGeometry(0.18, 0));
  const particles = [];
  for (let i = 0; i < 48; i++) {
    const mat = trackMat(new THREE.MeshBasicMaterial({
      color: 0x00e5ff,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    }));
    const mesh = new THREE.Mesh(particleGeo, mat);
    mesh.visible = false;
    trailGroup.add(mesh);
    particles.push({
      mesh,
      mat,
      life: 0,
      maxLife: 0.4,
      vx: 0,
      vy: 0,
      vz: 0,
      baseScale: 1,
    });
  }

  return {
    root,
    stuntPivot,
    leanPivot,
    characterGroup,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    bikeGroup,
    ebikeUpgradeGroup,
    frontWheel,
    rearWheel,
    wheelRims,
    handlebarGroup,
    bar,
    crankGroup,
    basket,
    cowSpotsGroup,
    bmxGroup,
    bmxBarGroup,
    fixieGroup,
    fixieBarGroup,
    cruiserGroup,
    cruiserBarGroup,
    accCrateGroup,
    accUnderglowGroup,
    accCowbellGroup,
    accCrownGroup,
    headlightBeam,
    headlightLight,
    taillightGlow,
    registerGroup,
    trailGroup,
    particles,
    matHoodie,
    matGold,
    matMetal,
    matBikeFrame,
    matBattery,
    matHeadlightLens,
    matTaillight,
    matUnderglow,
    dispose() {
      for (const d of disposables) d.dispose?.();
    },
  };
}

/**
 * @param {{
 *   scene?: any,
 *   terrain?: any,
 *   engine?: any,
 *   getColliders?: (x: number, z: number, radius?: number, out?: any[] | null) => any[],
 *   ambient?: any,
 *   toys?: any,
 *   unitrans?: any,
 *   bus?: any,
 * }} [options]
 */
export function createPlayerController({
  scene,
  terrain,
  engine,
  getColliders,
  ambient,
  toys = null,
  unitrans = null,
  bus = DavisBus,
} = {}) {
  const spawn = latLonToWorld(CAMPUS_LANDMARKS.MU_SPAWN.lat, CAMPUS_LANDMARKS.MU_SPAWN.lon);
  const sampleGround = (x, z) => {
    const h = terrain?.getGroundHeight?.(x, z);
    return Number.isFinite(h) ? h : 0;
  };
  const checkWater = (x, z, groundY) => {
    if (typeof terrain?.isWater === 'function') return !!terrain.isWater(x, z);
    if (typeof terrain?.isInWater === 'function') return !!terrain.isInWater(x, z);
    return Number.isFinite(terrain?.waterLevel) ? groundY < terrain.waterLevel : false;
  };

  const visuals = buildPlayerVisuals();
  scene?.add?.(visuals.root);
  scene?.add?.(visuals.trailGroup);

  // Core state
  let x = spawn.x;
  let z = spawn.z;
  let groundY = sampleGround(x, z);
  let y = groundY;
  let vx = 0;
  let vy = 0;
  let vz = 0;
  let yaw = Math.PI; // Face South into Main Quad at spawn
  let isGrounded = true;
  let isBiking = false;
  let isDrifting = false;
  let isInWater = false;
  let isBusted = false;
  /** @type {{from:number,elapsed:number,trip?:any}|null} */
  let ride=null;
  function endRide() {
    if(ride?.trip) bus.emit('unitrans:motion',null);
    else bus.emit('rail:motion',{active:false});
    ride=null;
    visuals.root.visible=true;
  }
  let modalOpen = false;
  let adShowing = false;

  // Cross-module state
  let crimeSpeedMult = 1;
  let carryingRegisterId = null;
  let heatStars = 0;
  let hasCargoEbike = false;
  let nitroActive = false;
  let nitroSecondsLeft = 0;
  let crimeCaffeineActive = false;
  let crimeCaffeineSecondsLeft = 0;

  // Local buffs & effects
  let caffeineTimer = 0;
  let methaneTimer = 0;
  let ragdollTimer = 0;
  /** @type {{ x: number, z: number } | null} ballistic Herd Enforcer launch: no drag, no input until landing */
  let launch = null;
  let ragdollCooldown = 0;
  let ragdollSpinVelX = 0;
  let ragdollSpinVelZ = 0;
  let ragdollAngleX = 0;
  let ragdollAngleZ = 0;
  let currentLean = 0;
  let wheeliePitch = 0;
  let animPhase = 0;
  let wheelAngle = 0;
  let mountBounce = 0;
  let trailSpawnAccum = 0;
  let driftSparkAccum = 0;
  let particleCursor = 0;
  let liveParticleCount = 0;
  /** @type {any[]} */
  const frameColliders = [];
  const hitScratch = { maxImpact: 0, nx: 0, nz: 0 };

  // Power Drift + Mini-Turbo state
  let isPowerDrifting = false;
  let driftCharge = 0; // seconds: 0..2.2
  let driftTier = 0;   // 0 | 1 | 2 | 3
  let driftDir = 0;    // +1 left, -1 right
  let driftStraightenTimer = 0;
  let driftBoostTimer = 0;
  let driftBoostMult = 1;
  let lastDriftEmitActive = false;
  let lastDriftEmitTier = 0;
  let lastDriftEmitCharge = 0;
  let driftEmitTimer = 0;

  // Stunt Ramps, Airtime, Freestyle Tricks & Combo Chain state
  const airStunt = {
    active: false,
    airTime: 0,
    spinRad: 0,
    flipRad: 0,
    rampName: /** @type {string | null} */ (null),
    startX: spawn.x,
    startZ: spawn.z,
    isRamp: false,
    lipPop: false,
    barspinCount: 0,
    tailwhipCount: 0,
    supermanDone: false,
    tabletopDone: false,
    wasOnRoof: false,
  };
  let visualSpin = 0;
  let visualFlip = 0;
  let visualRoll = 0;
  let jumpStartX = spawn.x;
  let jumpStartZ = spawn.z;
  let rampLaunchCooldown = 0;
  let hopChargeTimer = 0;
  let trickClock = 0;
  let lastJumpPressAt = -10;
  let lastRampLaunchAt = -10;
  let lastRampBaseVy = 0;
  let lastFloorY = groundY;
  let lastRoofFloorY = -Infinity;
  let lastBaseFloorY = groundY;
  let jumpStartedOnRoof = false;

  // Articulated 3D trick animation timers & holds
  let barspinTimer = 0;
  let barspinAnim = 0;
  let tailwhipTimer = 0;
  let tailwhipAnim = 0;
  let supermanHold = 0;
  let supermanHoldTime = 0;
  let supermanPulseTimer = 0;
  let supermanTouchDown = false;
  let tabletopHold = 0;
  let tabletopHoldTime = 0;
  let tabletopPulseTimer = 0;
  let tabletopTouchDown = false;
  let trickCycleIdx = 0;

  // Ground manual / nose-manual combo linkers
  /** @type {'none' | 'manual' | 'nose'} */
  let manualMode = 'none';
  let manualTime = 0;
  let manualAwardedInLink = false;
  let manualSparkAccum = 0;
  let touchManualDown = false;
  let touchManualTimer = 0;

  // Freestyle Combo Chain
  const COMBO_WINDOW_S = 3.2;
  let comboActive = false;
  let comboPoints = 0;
  let comboMult = 1;
  let comboTimer = 0;
  let comboEmitTimer = 0;
  /** @type {string[]} */
  let comboChain = [];
  /** @type {Map<string, number>} */
  const comboMoveCounts = new Map();
  let comboBestTrick = '';
  let comboBestTrickPts = 0;
  let comboLastGrade = 'CLEAN';

  // Boost Pads, Speed Surges, Tokens & Bell state
  let boostPadTimer = 0;
  let boostPadCooldown = 0;
  let surgeTimer = 0;
  let surgeBonusSpeed = 0;
  let tokensCollected = 0;
  let bellCooldown = 0;

  // Garage bike stats & customization state
  let equippedBikeId = 'RUSTY_SINGLE';
  let hasGarageOverride = false;
  /** @type {{ id: string, name: string, speed: number, accel: number, drift: number, stuntPop: number, negatesRegisterSlowdown: boolean, frameStyle: string }} */
  let bikeSpec = {
    id: 'RUSTY_SINGLE',
    name: 'Rusty Single-Speed',
    speed: TUNING.rustyBikeSpeed,
    accel: TUNING.bikeAccel,
    drift: 1.0,
    stuntPop: 1.0,
    negatesRegisterSlowdown: false,
    frameStyle: 'rusty',
  };
  /** @type {any} */
  let bikeColorVal = null;
  /** @type {any} */
  let hoodieColorVal = null;
  let accessoryId = 'none';

  // Real 3D bike lights state (auto-on at dusk & night unless toggled manually)
  let lightsOn = false;
  let manualLightsOverride = false;

  // Admin Console modifiers
  let noclipActive = false;
  let godModeActive = false;
  let adminSpeedMult = 1.0;
  let adminJumpMult = 1.0;

  // Named admin teleport destinations
  const ADMIN_LOCATIONS = (() => {
    const at = (loc) => latLonToWorld(loc.lat, loc.lon);
    const mu = at(CAMPUS_LANDMARKS.MU_SPAWN);
    const sh = at(CAMPUS_LANDMARKS.SHIELDS_LIBRARY);
    const ds = at(CAMPUS_LANDMARKS.DEATH_STAR);
    const silo = at(CAMPUS_LANDMARKS.SILO_CASINO);
    const cows = at(CAMPUS_LANDMARKS.TERCERO_COWS);
    const fence = at(CAMPUS_LANDMARKS.ARBORETUM_FENCE);
    const dep = at(CAMPUS_LANDMARKS.AMTRAK_DEPOT);
    const crazy = storeWorldPoint('CRAZY_DEEDS', -4.5, 0);
    const wood = storeWorldPoint('WOODCHUCKS_PIZZA', -4.5, 0);
    const pub = storeWorldPoint('WUNDERPUB', -4.5, 0);
    const mush = storeWorldPoint('MUSHKAS_CAFE', -4.5, 0);
    /** @type {Record<string, { name: string, x: number, z: number }>} */
    const map = {
      mu: { name: 'Memorial Union', x: mu.x, z: mu.z },
      spawn: { name: 'Memorial Union', x: mu.x, z: mu.z },
      quad: { name: 'Main Quad', x: 0, z: 95 },
      shields: { name: 'Shields Library', x: sh.x, z: sh.z - 6 },
      library: { name: 'Shields Library', x: sh.x, z: sh.z - 6 },
      deathstar: { name: 'The Death Star', x: ds.x, z: ds.z },
      ds: { name: 'The Death Star', x: ds.x, z: ds.z },
      silo: { name: 'The Silo & Speakeasy', x: silo.x, z: silo.z },
      casino: { name: 'Silo Speakeasy', x: -290, z: 360 },
      cows: { name: 'Tercero Dairy Cows', x: cows.x, z: cows.z },
      tercero: { name: 'Tercero Dairy Cows', x: cows.x, z: cows.z },
      fence: { name: 'Arboretum Culvert Fence', x: fence.x, z: fence.z },
      arboretum: { name: 'Arboretum Culvert Fence', x: fence.x, z: fence.z },
      depot: { name: 'Davis Amtrak Depot', x: dep.x, z: dep.z },
      amtrak: { name: 'Davis Amtrak Depot', x: dep.x, z: dep.z },
      gstreet: { name: 'Crazy Deeds (219 G St.)', x: crazy.x, z: crazy.z },
      crazy: { name: 'Crazy Deeds (219 G St.)', x: crazy.x, z: crazy.z },
      woodchucks: { name: "Woodchuck's Pizza (238 G St.)", x: wood.x, z: wood.z },
      wunderpub: { name: 'WunderPub (228 G St.)', x: pub.x, z: pub.z },
      mushkas: { name: "Mushka's Roasters (610 2nd St.)", x: mush.x, z: mush.z },
      taps: { name: 'TAPS Citation Vault', x: -763, z: 121 },
      egghead: { name: 'Shields Quad Eggheads', x: 26.5, z: 162.5 },
      eggheads: { name: 'Shields Quad Eggheads', x: 26.5, z: 162.5 },
      mrakegghead: { name: 'Mrak Mall Eggheads', x: 13.55, z: 470.5 },
      sac: { name: 'Sacramento Valley Station', x: SAC.x, z: SAC.z + 24 },
      sacramento: { name: 'Sacramento Valley Station', x: SAC.x, z: SAC.z + 24 },
    };
    return map;
  })();

  function adminTeleportTo(tx, tz, label = 'Coordinates') {
    if (ride) endRide();
    x = tx;
    z = tz;
    groundY = sampleGround(x, z);
    y = groundY + 0.35;
    vx = 0;
    vy = 0;
    vz = 0;
    isGrounded = false;
    isDrifting = false;
    resetDriftState(true);
    resetAirStunt();
    resetTrickAnimations();
    failCombo('Wipeout!');
    visualSpin = 0;
    visualFlip = 0;
    visualRoll = 0;
    ragdollTimer = 0;
    launch = null;
    ragdollCooldown = 0;
    ragdollAngleX = 0;
    ragdollAngleZ = 0;
    currentLean = 0;
    wheeliePitch = 0;
    visuals.root.position.set(x, y, z);
    spawnBurst(
      x,
      y + 0.9,
      z,
      16,
      [P.aggieGold, 0x00e5ff, 0xffffff],
      [2.5, 6.2],
      [1.4, 4.2],
      [0.5, 0.95],
      [0.35, 0.65],
      true,
    );
    engine?.addShake?.(0.22, 0.2);
    bus.emit('toast', { text: `[ADMIN] Teleported to ${label} (${Math.round(tx)}, ${Math.round(tz)})`, tone: 'good' });
  }

  // Inputs
  const keys = new Set();
  let virtualDx = 0;
  let virtualDz = 0;

  // Scratch vectors (zero per-frame allocations)
  const camFwd = new THREE.Vector3();
  const camRight = new THREE.Vector3();

  function getActiveBikeBaseSpeed() {
    if (hasGarageOverride) return bikeSpec.speed;
    return hasCargoEbike ? TUNING.cargoEbikeSpeed : TUNING.rustyBikeSpeed;
  }

  function getActiveBikeAccel() {
    if (hasGarageOverride) {
      return nitroActive ? Math.max(bikeSpec.accel, TUNING.bikeEbikeAccel) : bikeSpec.accel;
    }
    return (hasCargoEbike || nitroActive) ? TUNING.bikeEbikeAccel : TUNING.bikeAccel;
  }

  function applyGarageVisuals() {
    const style = hasGarageOverride ? bikeSpec.frameStyle : (hasCargoEbike ? 'cargo' : 'rusty');
    const showCargo = style === 'cargo' || hasCargoEbike || nitroActive;

    visuals.bmxGroup.visible = style === 'bmx';
    visuals.bmxBarGroup.visible = style === 'bmx';
    visuals.fixieGroup.visible = style === 'fixie';
    visuals.fixieBarGroup.visible = style === 'fixie';
    visuals.cruiserGroup.visible = style === 'cruiser';
    visuals.cruiserBarGroup.visible = style === 'cruiser';
    visuals.ebikeUpgradeGroup.visible = showCargo;
    visuals.bar.visible = style !== 'cruiser';

    const rimMat = style === 'cruiser' ? visuals.matGold : visuals.matMetal;
    for (let i = 0; i < visuals.wheelRims.length; i++) {
      visuals.wheelRims[i].material = rimMat;
    }

    const hasCrate = accessoryId === 'crate' || accessoryId === 'milk_crate';
    const hasUnderglow = accessoryId === 'underglow' || accessoryId === 'neon';
    const hasCowbell = accessoryId === 'cowbell' || accessoryId === 'bell';
    const hasCrown = accessoryId === 'crown' || accessoryId === 'picnic_crown';

    visuals.accCrateGroup.visible = hasCrate;
    visuals.accUnderglowGroup.visible = hasUnderglow;
    visuals.accCowbellGroup.visible = hasCowbell;
    visuals.accCrownGroup.visible = hasCrown;
    visuals.basket.visible = !showCargo && !hasCrate && style === 'rusty';

    const cowPaint = isCowColor(bikeColorVal);
    const defaultFrameHex =
      style === 'cargo'
        ? P.aggieNavy
        : style === 'cruiser'
          ? P.aggieGold
          : style === 'bmx'
            ? 0xd93829
            : style === 'fixie'
              ? 0x1e2430
              : 0x9b4b2b;
    const frameHex = cowPaint ? 0xf7f5ef : resolveColorHex(bikeColorVal, BIKE_COLOR_HEX, defaultFrameHex);
    visuals.matBikeFrame.color.setHex(frameHex);
    visuals.matBikeFrame.roughness = style === 'rusty' && !bikeColorVal ? 0.82 : 0.34;
    visuals.matBikeFrame.metalness = style === 'cruiser' ? 0.65 : (style === 'rusty' && !bikeColorVal ? 0.25 : 0.5);
    visuals.cowSpotsGroup.visible = cowPaint;

    const hoodieHex = resolveColorHex(hoodieColorVal, HOODIE_COLOR_HEX, P.aggieNavy);
    visuals.matHoodie.color.setHex(hoodieHex);
  }

  /** @param {boolean} [forceState] */
  function toggleLights(forceState) {
    lightsOn = typeof forceState === 'boolean' ? forceState : !lightsOn;
    manualLightsOverride = true;
    bus.emit('player:lights', { on: lightsOn });
    bus.emit('toast', {
      text: lightsOn ? 'Bike headlights ON 💡' : 'Bike headlights OFF',
      tone: 'info',
    });
    return lightsOn;
  }

  /** @param {any} splatRes */
  function handleTurkeySplat(splatRes) {
    const combo = Number.isFinite(splatRes?.combo) ? splatRes.combo : 1;
    const sx = Number.isFinite(splatRes?.x) ? splatRes.x : x;
    const sz = Number.isFinite(splatRes?.z) ? splatRes.z : z;
    engine?.addShake?.(0.22, 0.16);
    spawnBurst(
      sx,
      y + 0.55,
      sz,
      10,
      [0x7a4b2a, 0xd4a373, 0xd93829, 0xffffff],
      [2.2, 5.5],
      [1.8, 4.5],
      [0.35, 0.7],
      [0.28, 0.52]
    );
    bus.emit('turkey:splat', { combo, x: sx, z: sz });
    bus.emit('stunt:trick', {
      title: combo > 1 ? `TURKEY BOWLING x${combo}!` : 'TURKEY BOWLING!',
      subtitle: `+$${10 + combo * 5} Roadkill Bonus 🦃`,
      points: combo * 150,
      tone: 'orange',
    });
  }

  function spawnParticle(px, py, pz, pvx, pvy, pvz, colorHex, scale, maxLife) {
    const p = visuals.particles[particleCursor];
    particleCursor = (particleCursor + 1) % visuals.particles.length;
    if (p.life <= 0) liveParticleCount += 1;
    p.mesh.position.set(px, py, pz);
    p.mesh.scale.setScalar(scale);
    p.mesh.visible = true;
    p.mat.color.setHex(colorHex);
    p.mat.opacity = 0.85;
    p.vx = pvx;
    p.vy = pvy;
    p.vz = pvz;
    p.baseScale = scale;
    p.life = maxLife;
    p.maxLife = maxLife;
  }

  function spawnBurst(bx, by, bz, count, colors, speedRange, upRange, scaleRange, lifeRange, asRing = false) {
    for (let i = 0; i < count; i++) {
      const ang = asRing ? (i / count) * Math.PI * 2 + Math.random() * 0.2 : Math.random() * Math.PI * 2;
      const spd = lerp(speedRange[0], speedRange[1], Math.random());
      const pvx = Math.cos(ang) * spd;
      const pvz = Math.sin(ang) * spd;
      const pvy = lerp(upRange[0], upRange[1], Math.random());
      const colorHex = colors[i % colors.length];
      const sc = lerp(scaleRange[0], scaleRange[1], Math.random());
      const life = lerp(lifeRange[0], lifeRange[1], Math.random());
      spawnParticle(bx, by, bz, pvx, pvy, pvz, colorHex, sc, life);
    }
  }

  function emitDriftState(force = false) {
    const normCharge = +clamp(driftCharge / 2.2, 0, 1).toFixed(3);
    const activeChanged = isPowerDrifting !== lastDriftEmitActive;
    const tierChanged = driftTier !== lastDriftEmitTier;
    const chargeChanged = isPowerDrifting && driftEmitTimer >= 0.06 && Math.abs(normCharge - lastDriftEmitCharge) >= 0.025;
    if (force || activeChanged || tierChanged || chargeChanged) {
      lastDriftEmitActive = isPowerDrifting;
      lastDriftEmitTier = driftTier;
      lastDriftEmitCharge = normCharge;
      driftEmitTimer = 0;
      bus.emit('stunt:drift', {
        active: isPowerDrifting,
        charge: normCharge,
        tier: driftTier,
      });
    }
  }

  function resetDriftState(emitClear = true) {
    isPowerDrifting = false;
    driftCharge = 0;
    driftTier = 0;
    driftDir = 0;
    driftStraightenTimer = 0;
    if (emitClear) emitDriftState(false);
  }

  function releasePowerDrift() {
    const tier = driftTier;
    resetDriftState(true);
    if (tier >= 1 && isBiking && !isBusted && ragdollTimer <= 0) {
      driftBoostTimer = 1.0 + tier * 0.55;
      driftBoostMult = 1.18 + tier * 0.09 * Math.min(1.25, bikeSpec.drift);
      const fx = -Math.sin(yaw);
      const fz = -Math.cos(yaw);
      const curSpd = Math.hypot(vx, vz);
      const baseBike = getActiveBikeBaseSpeed();
      const targetSpd = Math.max(curSpd + 4.5 + tier * 2.5, baseBike * driftBoostMult * 0.88);
      vx = fx * targetSpd;
      vz = fz * targetSpd;
      wheeliePitch = Math.max(wheeliePitch, 0.22 + tier * 0.06);
      engine?.addShake?.(0.25 + tier * 0.12, 0.25);
      spawnBurst(
        x - fx * 0.85,
        y + 0.35,
        z - fz * 0.85,
        10 + tier * 4,
        tier === 3 ? [P.aggieGold, 0xfff3a0, 0xffffff] : tier === 2 ? [0xff8c00, P.aggieGold, 0xffe066] : [0x00e5ff, P.aggieGold, 0xffffff],
        [2.5, 6.5],
        [1.2, 3.8],
        [0.55, 1.05],
        [0.28, 0.55]
      );
      const turboMove = tier === 3 ? 'AGGIE GOLD TURBO' : tier === 2 ? 'SUPER DRIFT BOOST' : 'MINI-TURBO';
      const comboRes = addComboEntry(tier * 100, [turboMove], turboMove, 'CLEAN');
      bus.emit('stunt:trick', {
        title: `${turboMove}!`,
        points: comboRes.points,
        tier,
        grade: 'CLEAN',
        comboMult: comboRes.comboMult,
        comboTotal: comboRes.comboTotal,
        tricks: [turboMove],
        x,
        z,
      });
    }
  }

  function emitComboState(force = false) {
    if (!comboActive) {
      if (force) bus.emit('stunt:combo', { active: false });
      return;
    }
    const totalScore = Math.round(comboPoints * comboMult);
    bus.emit('stunt:combo', {
      active: true,
      points: comboPoints,
      multiplier: comboMult,
      totalScore,
      timerRatio: clamp(comboTimer / COMBO_WINDOW_S, 0, 1),
      chainText: comboChain.slice(-6).join(' + '),
      grade: comboLastGrade,
    });
  }

  function clearCombo(silent = false, reason = 'Bailed!') {
    if (!comboActive && comboPoints <= 0) return;
    comboActive = false;
    comboPoints = 0;
    comboMult = 1;
    comboTimer = 0;
    comboEmitTimer = 0;
    comboChain = [];
    comboMoveCounts.clear();
    comboBestTrick = '';
    comboBestTrickPts = 0;
    comboLastGrade = 'CLEAN';
    bus.emit('stunt:combo', silent ? { active: false } : { active: false, failed: true, reason });
  }

  function failCombo(reason = 'Bailed!') {
    clearCombo(false, reason);
  }

  function bankCombo() {
    if (!comboActive) return;
    const basePoints = Math.round(comboPoints);
    const multiplier = comboMult;
    const totalPoints = Math.round(basePoints * multiplier);
    const cashReward = totalPoints >= 400 ? Math.min(350, Math.max(10, Math.round(totalPoints / 42))) : 0;
    const xpReward = Math.min(300, Math.max(10, Math.round(totalPoints / 35)));
    const bestTrick = comboBestTrick || comboChain[0] || 'FREESTYLE';
    bus.emit('stunt:bank', {
      totalPoints,
      basePoints,
      multiplier,
      cashReward,
      xpReward,
      bestTrick,
    });
    clearCombo(true);
  }

  /**
   * Add a trick/link into the active freestyle combo chain with stale move scaling (1 -> 0.8 -> 0.6).
   * @param {number} rawPoints
   * @param {string[]} moveKeys
   * @param {string} chainLabel
   * @param {string} [grade]
   */
  function addComboEntry(rawPoints, moveKeys, chainLabel, grade = 'CLEAN') {
    if (!comboActive) {
      comboActive = true;
      comboPoints = 0;
      comboMult = 1;
      comboChain = [];
      comboMoveCounts.clear();
      comboBestTrick = '';
      comboBestTrickPts = 0;
    }
    const keysList = moveKeys.length > 0 ? moveKeys : [chainLabel];
    let scaleSum = 0;
    for (let i = 0; i < keysList.length; i++) {
      const k = keysList[i];
      const prev = comboMoveCounts.get(k) || 0;
      scaleSum += prev === 0 ? 1 : prev === 1 ? 0.8 : 0.6;
      comboMoveCounts.set(k, prev + 1);
    }
    const staleScale = scaleSum / keysList.length;
    const scaledPts = Math.max(10, Math.round(rawPoints * staleScale));
    const multStep = Math.max(1, keysList.length);
    if (comboChain.length === 0) {
      comboMult = Math.min(12, 1 + (multStep - 1));
    } else {
      comboMult = Math.min(12, comboMult + multStep);
    }
    comboPoints += scaledPts;
    comboTimer = COMBO_WINDOW_S;
    comboEmitTimer = 0;
    comboChain.push(chainLabel);
    comboLastGrade = grade;
    if (scaledPts >= comboBestTrickPts) {
      comboBestTrickPts = scaledPts;
      comboBestTrick = chainLabel;
    }
    emitComboState(true);
    return {
      points: scaledPts,
      comboMult,
      comboTotal: Math.round(comboPoints * comboMult),
    };
  }

  function resetAirStunt() {
    airStunt.active = false;
    airStunt.airTime = 0;
    airStunt.spinRad = 0;
    airStunt.flipRad = 0;
    airStunt.rampName = null;
    airStunt.isRamp = false;
    airStunt.lipPop = false;
    airStunt.barspinCount = 0;
    airStunt.tailwhipCount = 0;
    airStunt.supermanDone = false;
    airStunt.tabletopDone = false;
    airStunt.wasOnRoof = false;
  }

  function resetTrickAnimations() {
    hopChargeTimer = 0;
    barspinTimer = 0;
    barspinAnim = 0;
    tailwhipTimer = 0;
    tailwhipAnim = 0;
    supermanHold = 0;
    supermanHoldTime = 0;
    supermanPulseTimer = 0;
    supermanTouchDown = false;
    tabletopHold = 0;
    tabletopHoldTime = 0;
    tabletopPulseTimer = 0;
    tabletopTouchDown = false;
    manualMode = 'none';
    manualTime = 0;
    manualAwardedInLink = false;
    manualSparkAccum = 0;
    touchManualDown = false;
    touchManualTimer = 0;
  }

  function ensureAirStuntActive(minClearance = 0.14) {
    if (ride || isBusted || ragdollTimer > 0 || isGrounded) return false;
    if ((y - lastFloorY) <= minClearance) return false;
    if (!airStunt.active) {
      airStunt.active = true;
      airStunt.airTime = 0.15;
      airStunt.spinRad = 0;
      airStunt.flipRad = 0;
      airStunt.rampName = null;
      airStunt.startX = jumpStartX;
      airStunt.startZ = jumpStartZ;
      airStunt.isRamp = false;
      airStunt.lipPop = false;
      airStunt.barspinCount = 0;
      airStunt.tailwhipCount = 0;
      airStunt.supermanDone = false;
      airStunt.tabletopDone = false;
      airStunt.wasOnRoof = jumpStartedOnRoof || lastRoofFloorY > lastBaseFloorY + 2.5;
    }
    return true;
  }

  function triggerBarspin() {
    if (ride || isBusted || ragdollTimer > 0 || modalOpen || adShowing) return false;
    if (!isGrounded) {
      if (!ensureAirStuntActive(0.14)) return false;
      if (barspinTimer > 0.06) return false;
      airStunt.barspinCount += 1;
      barspinTimer = 0.34;
      barspinAnim = 0;
    } else if (isBiking && Math.hypot(vx, vz) > 2.5 && !isPowerDrifting) {
      if (barspinTimer > 0.06) return false;
      barspinTimer = 0.34;
      barspinAnim = 0;
      wheeliePitch = Math.max(wheeliePitch, 0.28);
      const comboRes = addComboEntry(100, ['HOP BARSPIN'], 'HOP BARSPIN', 'CLEAN');
      bus.emit('stunt:trick', {
        title: 'HOP BARSPIN!',
        subtitle: 'FLATGROUND',
        points: comboRes.points,
        grade: 'CLEAN',
        comboMult: comboRes.comboMult,
        comboTotal: comboRes.comboTotal,
        tricks: ['HOP BARSPIN'],
        x,
        z,
      });
    } else {
      return false;
    }
    const fx = -Math.sin(yaw);
    const fz = -Math.cos(yaw);
    spawnBurst(
      x + fx * (isBiking ? 0.52 : 0.15),
      y + (isBiking ? 1.05 : 1.35),
      z + fz * (isBiking ? 0.52 : 0.15),
      8,
      [P.aggieGold, 0xfff3a0, 0xffffff],
      [1.8, 4.2],
      [0.8, 2.5],
      [0.32, 0.62],
      [0.2, 0.38],
      true
    );
    return true;
  }

  function triggerTailwhip() {
    if (ride || isBusted || ragdollTimer > 0 || modalOpen || adShowing) return false;
    if (isGrounded || !ensureAirStuntActive(0.14)) return false;
    if (tailwhipTimer > 0.06) return false;
    airStunt.tailwhipCount += 1;
    tailwhipTimer = 0.42;
    tailwhipAnim = 0;
    const fx = -Math.sin(yaw);
    const fz = -Math.cos(yaw);
    spawnBurst(
      x - fx * 0.45,
      y + 0.5,
      z - fz * 0.45,
      8,
      [0x00e5ff, P.aggieGold, 0xffffff],
      [2.0, 4.5],
      [0.6, 2.2],
      [0.3, 0.58],
      [0.2, 0.36],
      true
    );
    return true;
  }

  function ringBell() {
    if (bellCooldown > 0 || isBusted || modalOpen || adShowing) return;
    bellCooldown = 0.6;
    const raw = ambient?.scatterNearby?.(x, z, 18);
    const scatterResult = {
      turkeysScattered: raw?.turkeysScattered || 0,
      bikersStartled: raw?.bikersStartled || 0,
      cowsMooed: raw?.cowsMooed || 0,
    };
    bus.emit('player:bell', { x, z, ...scatterResult });

    // Visual gold chime ring around handlebars/head
    const fx = -Math.sin(yaw);
    const fz = -Math.cos(yaw);
    spawnBurst(
      x + fx * (isBiking ? 0.55 : 0.25),
      y + (isBiking ? 1.15 : 1.45),
      z + fz * (isBiking ? 0.55 : 0.25),
      8,
      [P.aggieGold, 0xfff3a0],
      [2.8, 4.2],
      [0.3, 0.9],
      [0.32, 0.48],
      [0.22, 0.36],
      true
    );

    if (scatterResult.turkeysScattered > 0) {
      const n = scatterResult.turkeysScattered;
      bus.emit('toast', {
        text: `HONK! Scattered ${n} wild Davis ${n === 1 ? 'turkey' : 'turkeys'}! 🦃`,
        tone: 'info',
      });
    }
  }

  function triggerRagdoll(nx, nz, message) {
    if (ragdollTimer > 0 || ragdollCooldown > 0) return;
    resetDriftState(true);
    resetAirStunt();
    resetTrickAnimations();
    failCombo('Wipeout!');
    visualSpin = 0;
    visualFlip = 0;
    visualRoll = 0;
    ragdollTimer = TUNING.ragdollDurationS;
    ragdollCooldown = TUNING.ragdollCooldownS;

    // Bounce backward along normal or opposite current velocity
    let bx = nx;
    let bz = nz;
    const nLen = Math.hypot(bx, bz);
    if (nLen < 1e-4) {
      const spd = Math.hypot(vx, vz) || 1;
      bx = -vx / spd;
      bz = -vz / spd;
    } else {
      bx /= nLen;
      bz /= nLen;
    }

    vx = bx * 5.8;
    vz = bz * 5.8;
    vy = 4.6;
    isGrounded = false;
    ragdollSpinVelX = (Math.random() > 0.5 ? 1 : -1) * 9.5;
    ragdollSpinVelZ = (Math.random() > 0.5 ? 1 : -1) * 8.0;

    bus.emit('toast', {
      text: message || 'Wipeout! Classic Davis bike crash! 🚲💥',
      tone: 'bad',
    });
  }

  function toggleBike() {
    if (ride || isBusted || ragdollTimer > 0) return isBiking;
    if (isPowerDrifting) resetDriftState(true);
    isBiking = !isBiking;
    mountBounce = 0.16;
    return isBiking;
  }

  function applyCaffeineBoost() {
    caffeineTimer = TUNING.caffeineDurationS;
  }

  function applyMethaneBoost() {
    methaneTimer = TUNING.methaneDurationS;
    // Give a playful forward kick when triggered!
    const fx = -Math.sin(yaw);
    const fz = -Math.cos(yaw);
    vx += fx * 4.5;
    vz += fz * 4.5;
  }

  /**
   * Grant a temporary flat bonus speed surge (from campus espresso bars, repair docks, etc.).
   * @param {number} [bonusSpeed]
   * @param {number} [durationS]
   */
  function applySpeedSurge(bonusSpeed = 12, durationS = 8) {
    const safeBonus = Number.isFinite(bonusSpeed) ? clamp(bonusSpeed, 0, 28) : 12;
    const safeDur = Number.isFinite(durationS) ? clamp(durationS, 0.5, 30) : 8;
    surgeBonusSpeed = Math.max(surgeTimer > 0 ? surgeBonusSpeed : 0, safeBonus);
    surgeTimer = Math.max(surgeTimer, safeDur);
    const fx = -Math.sin(yaw);
    const fz = -Math.cos(yaw);
    const curSpd = Math.hypot(vx, vz);
    const kickSpd = Math.min(58, Math.max(curSpd + 4, (isBiking ? getActiveBikeBaseSpeed() : TUNING.sprintSpeed) + safeBonus * 0.5));
    if (curSpd > 0.25) {
      vx = (vx / curSpd) * kickSpd;
      vz = (vz / curSpd) * kickSpd;
    } else {
      vx = fx * kickSpd * 0.5;
      vz = fz * kickSpd * 0.5;
    }
    spawnBurst(
      x,
      y + 0.85,
      z,
      12,
      [P.aggieGold, 0x00e5ff, 0xffffff],
      [2.4, 5.5],
      [1.2, 3.6],
      [0.45, 0.85],
      [0.3, 0.58],
      true,
    );
  }

  /**
   * Teleport player smoothly to a world coordinate (including elevated walkable roofs).
   * @param {number} nx
   * @param {number} ny
   * @param {number} nz
   * @param {number} [nextYaw]
   */
  function teleportTo(nx, ny, nz, nextYaw) {
    if (ride || isBusted) return false;
    if (!Number.isFinite(nx) || !Number.isFinite(nz)) return false;
    x = nx;
    z = nz;
    groundY = sampleGround(x, z);
    y = Number.isFinite(ny) ? ny : groundY;
    if (Number.isFinite(nextYaw)) yaw = wrapAngle(/** @type {number} */ (nextYaw));
    vx = 0;
    vy = 0;
    vz = 0;
    isGrounded = true;
    isDrifting = false;
    resetDriftState(true);
    resetAirStunt();
    resetTrickAnimations();
    failCombo('Wipeout!');
    visualSpin = 0;
    visualFlip = 0;
    visualRoll = 0;
    ragdollTimer = 0;
    launch = null;
    ragdollCooldown = 0;
    ragdollAngleX = 0;
    ragdollAngleZ = 0;
    currentLean = 0;
    wheeliePitch = 0;
    visuals.root.position.set(x, y, z);
    visuals.root.rotation.y = yaw;
    spawnBurst(
      x,
      y + 0.9,
      z,
      16,
      [P.aggieGold, 0x00e5ff, 0xffffff],
      [2.5, 6.2],
      [1.4, 4.2],
      [0.5, 0.95],
      [0.35, 0.65],
      true,
    );
    bus.emit('player:move', {
      x,
      y,
      z,
      yaw,
      isBiking,
      carryingRegisterId,
      heatStars,
    });
    return true;
  }

  function setVirtualInput(dx, dz) {
    virtualDx = Number.isFinite(dx) ? clamp(dx, -1, 1) : 0;
    virtualDz = Number.isFinite(dz) ? clamp(dz, -1, 1) : 0;
  }

  function handleJump() {
    lastJumpPressAt = trickClock;
    if (isBusted || ragdollTimer > 0) return;
    if (!isGrounded && airStunt.active && airStunt.isRamp && !airStunt.lipPop && (trickClock - lastRampLaunchAt) <= 0.25) {
      airStunt.lipPop = true;
      vy += lastRampBaseVy * 0.18;
      wheeliePitch = Math.max(wheeliePitch, 0.48);
      spawnBurst(
        x,
        y + 0.35,
        z,
        10,
        [P.aggieGold, 0xfff3a0, 0xffffff],
        [2.4, 5.5],
        [1.2, 3.4],
        [0.4, 0.78],
        [0.22, 0.45],
        true
      );
      return;
    }
    if (!isGrounded) return;
    if (isPowerDrifting) resetDriftState(true);
    manualMode = 'none';
    manualTime = 0;
    manualAwardedInLink = false;
    isGrounded = false;
    hopChargeTimer = 0.22;
    jumpStartX = x;
    jumpStartZ = z;
    jumpStartedOnRoof = lastRoofFloorY > lastBaseFloorY + 2.5;
    if (isBiking) {
      vy = TUNING.bikeHopVel * bikeSpec.stuntPop * adminJumpMult;
      wheeliePitch = 0.36;
    } else {
      vy = TUNING.footJumpVel * adminJumpMult;
    }
  }

  // ---- Keyboard listeners ----
  const onKeyDown = (e) => {
    if (isTypingTarget(e.target) || modalOpen || adShowing) return;
    if (
      e.code === 'Space' ||
      e.code === 'ArrowUp' ||
      e.code === 'ArrowDown' ||
      e.code === 'ArrowLeft' ||
      e.code === 'ArrowRight'
    ) {
      e.preventDefault();
    }
    keys.add(e.code);
    if (!e.repeat) {
      if (e.code === 'KeyB') toggleBike();
      else if (e.code === 'Space') handleJump();
      else if (e.code === 'KeyH') ringBell();
      else if (e.code === 'KeyL') toggleLights();
      else if (e.code === 'KeyF') triggerBarspin();
      else if (e.code === 'KeyC' && !isGrounded) triggerTailwhip();
      else if (e.code === 'KeyV' && !isGrounded) ensureAirStuntActive(0.14);
      else if (e.code === 'KeyX' && !isGrounded) ensureAirStuntActive(0.14);
    }
  };

  const onKeyUp = (e) => {
    keys.delete(e.code);
  };

  const onBlur = () => {
    keys.clear();
    virtualDx = 0;
    virtualDz = 0;
    supermanTouchDown = false;
    tabletopTouchDown = false;
    touchManualDown = false;
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
  }

  // ---- DavisBus listeners ----
  const unsubs = [
    bus.on('player:speedMultiplier', (d) => {
      if (Number.isFinite(d?.multiplier) && d.multiplier > 0) {
        crimeSpeedMult = d.multiplier;
      }
    }),
    bus.on('unitrans:board', trip=>{
      if(ride || isBusted || adShowing || modalOpen || ragdollTimer>0 ||
        Math.hypot(trip.origin.x-x,trip.origin.z-z)>10) return;
      if(heatStars>0) {
        bus.emit('toast',{text:'Lose your heat before boarding Unitrans.',tone:'bad'});
        return;
      }
      ride={from:0,elapsed:0,trip};
      vx=vy=vz=0;
      resetDriftState(true);
      resetAirStunt();
      resetTrickAnimations();
      clearCombo(true);
      visuals.root.visible=false;
    }),
    bus.on('rail:board', ({from})=>{
      const stop=STOPS[from];
      if (!stop || ride || isBusted || adShowing || modalOpen || ragdollTimer>0 ||
          Math.hypot(stop.x-x,stop.z-z)>5) return;
      if (heatStars>0) {
        bus.emit('toast',{text:'Lose your heat before boarding Amtrak.',tone:'bad'});
        return;
      }
      ride={from,elapsed:0};
      vx=vy=vz=0;
      resetDriftState(true);
      resetAirStunt();
      resetTrickAnimations();
      clearCombo(true);
      visuals.root.visible=false;
      bus.emit('toast',{text:'Next stop · '+STOPS[1-from].name,tone:'info'});
    }),
    bus.on('player:respawn', (d) => {
      if (ride) endRide();
      x = Number.isFinite(d?.x) ? d.x : spawn.x;
      z = Number.isFinite(d?.z) ? d.z : spawn.z;
      groundY = sampleGround(x, z);
      y = groundY;
      vx = 0;
      vy = 0;
      vz = 0;
      isGrounded = true;
      isBusted = false;
      isDrifting = false;
      resetDriftState(true);
      resetAirStunt();
      resetTrickAnimations();
      clearCombo(true);
      driftBoostTimer = 0;
      boostPadTimer = 0;
      visualSpin = 0;
      visualFlip = 0;
      visualRoll = 0;
      ragdollTimer = 0;
      launch = null;
      ragdollCooldown = 0;
      ragdollAngleX = 0;
      ragdollAngleZ = 0;
      currentLean = 0;
      wheeliePitch = 0;
      carryingRegisterId = null;
    }),
    bus.on('player:knockback', (d) => {
      if (ride || isBusted || !d) return;
      if (godModeActive && !d.ignoreGod) return;
      const f = Number.isFinite(d.force) ? d.force : 0;
      if (f > 0 && f < 120) failCombo('Knockback!');
      ragdollTimer = 0;
      launch = null;
      ragdollCooldown = 0;
      triggerRagdoll(Number(d.dirX) || 0, Number(d.dirZ) || 0, d.message);
      if (f >= 120) {
        const l = Math.hypot(vx, vz) || 1;
        vx = (vx / l) * f;
        vz = (vz / l) * f;
        vy = Number.isFinite(d.lift) ? d.lift : f * 0.55;
        ragdollTimer = Math.max(ragdollTimer, 2.2);
        launch = { x, z };
      } else if (f > 0) {
        const l = Math.hypot(vx, vz) || 1;
        const bx = vx / l;
        const bz = vz / l;
        vx = bx * f;
        vz = bz * f;
        vy = Number.isFinite(d.lift) ? d.lift : Math.max(5.5, f * 0.35);
        ragdollTimer = Number.isFinite(d.duration) ? d.duration : 0.75;
        launch = null;
      }
      engine?.addShake?.(f > 0 && f < 120 ? 0.65 : 1.1, f > 0 && f < 120 ? 0.35 : 0.7);
    }),
    bus.on('player:teleport', (d) => {
      if (ride) return;
      if (!d || !Number.isFinite(d.x) || !Number.isFinite(d.z)) return;
      if (heatStars > 0) {
        bus.emit('toast', { text: "Can't fast-travel while cops are chasing you!", tone: 'bad' });
        return;
      }
      if (isBusted) return;
      x = d.x;
      z = d.z;
      groundY = sampleGround(x, z);
      y = groundY + 0.5;
      vx = 0;
      vy = 0;
      vz = 0;
      isGrounded = false;
      isDrifting = false;
      resetDriftState(true);
      resetAirStunt();
      visualSpin = 0;
      visualFlip = 0;
      ragdollTimer = 0;
      launch = null;
      ragdollCooldown = 0;
      ragdollAngleX = 0;
      ragdollAngleZ = 0;
      currentLean = 0;
      wheeliePitch = 0;
      visuals.root.position.set(x, y, z);
      spawnBurst(
        x,
        y + 0.9,
        z,
        16,
        [P.aggieGold, 0x00e5ff, 0xffffff],
        [2.5, 6.2],
        [1.4, 4.2],
        [0.5, 0.95],
        [0.35, 0.65],
        true
      );
      engine?.addShake?.(0.22, 0.2);
      bus.emit('toast', { text: `Warped to ${d.name || 'destination'}!`, tone: 'good' });
    }),
    bus.on('input:trick', (d) => {
      if (ride || isBusted || modalOpen || adShowing || ragdollTimer > 0) return;
      let trick = typeof d?.trick === 'string' ? d.trick.toLowerCase() : '';
      if (!trick) {
        if (isGrounded && isBiking) {
          trick = Math.hypot(vx, vz) > 2.5 && trickCycleIdx % 2 === 0 ? 'barspin' : 'manual';
        } else {
          const airCycle = ['barspin', 'tailwhip', 'superman', 'tabletop'];
          trick = airCycle[trickCycleIdx % airCycle.length];
        }
        trickCycleIdx = (trickCycleIdx + 1) % 4;
      }
      if (trick === 'barspin') {
        triggerBarspin();
      } else if (trick === 'tailwhip') {
        triggerTailwhip();
      } else if (trick === 'superman') {
        if (d?.down === false) {
          supermanTouchDown = false;
          supermanPulseTimer = 0;
        } else if (d?.down === true) {
          supermanTouchDown = true;
          ensureAirStuntActive(0.14);
        } else {
          supermanPulseTimer = 0.36;
          ensureAirStuntActive(0.14);
        }
      } else if (trick === 'tabletop') {
        if (d?.down === false) {
          tabletopTouchDown = false;
          tabletopPulseTimer = 0;
        } else if (d?.down === true) {
          tabletopTouchDown = true;
          ensureAirStuntActive(0.14);
        } else {
          tabletopPulseTimer = 0.36;
          ensureAirStuntActive(0.14);
        }
      } else if (trick === 'manual') {
        if (d?.down === false) {
          touchManualDown = false;
          touchManualTimer = 0;
        } else if (d?.down === true) {
          touchManualDown = true;
        } else {
          touchManualTimer = 0.75;
        }
      }
    }),
    bus.on('input:bell', () => {
      ringBell();
    }),
    bus.on('input:lights', (d) => {
      toggleLights(typeof d?.on === 'boolean' ? d.on : undefined);
    }),
    bus.on('time:command', () => {
      manualLightsOverride = false;
    }),
    bus.on('time:set', () => {
      manualLightsOverride = false;
    }),
    bus.on('time:tick', (d) => {
      const h = d?.hourFloat;
      if (!Number.isFinite(h)) return;
      const shouldBeOn = h >= 19.2 || h < 6.2;
      if (!manualLightsOverride && shouldBeOn !== lightsOn) {
        lightsOn = shouldBeOn;
        bus.emit('player:lights', { on: lightsOn });
      }
    }),
    bus.on('garage:update', (d) => {
      if (!d) return;
      if (typeof d.equippedBike === 'string' && d.equippedBike) {
        equippedBikeId = d.equippedBike;
      }
      if (d.bikeSpec && typeof d.bikeSpec === 'object') {
        hasGarageOverride = true;
        const s = d.bikeSpec;
        bikeSpec = {
          id: typeof s.id === 'string' ? s.id : equippedBikeId,
          name: typeof s.name === 'string' ? s.name : bikeSpec.name,
          speed: Number.isFinite(s.speed) ? clamp(s.speed, 30, 64) : bikeSpec.speed,
          accel: Number.isFinite(s.accel) ? clamp(s.accel, 24, 70) : bikeSpec.accel,
          drift: Number.isFinite(s.drift) ? clamp(s.drift, 0.8, 1.8) : 1.0,
          stuntPop: Number.isFinite(s.stuntPop) ? clamp(s.stuntPop, 0.8, 1.8) : 1.0,
          negatesRegisterSlowdown: Boolean(s.negatesRegisterSlowdown),
          frameStyle: typeof s.frameStyle === 'string' ? s.frameStyle : 'rusty',
        };
        if (bikeSpec.id) equippedBikeId = bikeSpec.id;
      }
      if (d.bikeColor !== undefined) bikeColorVal = d.bikeColor;
      if (d.hoodieColor !== undefined) hoodieColorVal = d.hoodieColor;
      if (d.accessory !== undefined) {
        accessoryId = typeof d.accessory === 'string' ? d.accessory.trim().toLowerCase() : 'none';
      }
      applyGarageVisuals();
    }),
    bus.on('heist:state', (d) => {
      const phase = d?.phase;
      isBusted = phase === 'BUSTED';
      if (phase === 'CARRYING') {
        carryingRegisterId = d?.storeId || 'REGISTER';
      } else if (phase === 'IDLE' || phase === 'CRACKED' || phase === 'RIPPING') {
        carryingRegisterId = null;
      }
      if (isBusted) {
        vx = 0;
        vz = 0;
        isDrifting = false;
        resetDriftState(true);
        resetAirStunt();
        resetTrickAnimations();
        failCombo('Busted!');
      }
    }),
    bus.on('heat:change', (d) => {
      if (Number.isFinite(d?.stars)) heatStars = d.stars;
    }),
    bus.on('inventory:update', (d) => {
      const tools = Array.isArray(d?.tools) ? d.tools : [];
      hasCargoEbike = tools.includes('CARGO_EBIKE');
      applyGarageVisuals();
    }),
    bus.on('buff:nitro', (d) => {
      nitroActive = !!d?.active;
      nitroSecondsLeft = Number.isFinite(d?.secondsLeft) ? d.secondsLeft : 0;
      applyGarageVisuals();
    }),
    bus.on('buff:caffeine', (d) => {
      crimeCaffeineActive = !!d?.active;
      crimeCaffeineSecondsLeft = Number.isFinite(d?.secondsLeft) ? Math.max(0, d.secondsLeft) : 0;
    }),
    bus.on('ui:modalOpen', (d) => {
      modalOpen = !!d?.open;
      if (modalOpen) keys.clear();
    }),
    bus.on('ads:showing', (d) => {
      adShowing = !!d?.showing;
      if (adShowing) keys.clear();
    }),
    bus.on('admin:command', (d) => {
      const cmd = String(d?.cmd || '').toLowerCase();
      const args = Array.isArray(d?.args) ? d.args.map((a) => String(a)) : [];
      const parseToggle = (cur) => {
        const a0 = (args[0] || '').toLowerCase();
        if (a0 === 'on' || a0 === '1' || a0 === 'true') return true;
        if (a0 === 'off' || a0 === '0' || a0 === 'false') return false;
        return !cur;
      };

      if (cmd === 'noclip' || cmd === 'ghost') {
        noclipActive = parseToggle(noclipActive);
        bus.emit('toast', {
          text: `[ADMIN] Noclip ${noclipActive ? 'ENABLED 👻 (walk/bike through walls)' : 'DISABLED'}`,
          tone: 'info',
        });
      } else if (cmd === 'god' || cmd === 'godmode') {
        godModeActive = parseToggle(godModeActive);
        if (godModeActive) {
          isBusted = false;
          ragdollTimer = 0;
          launch = null;
        }
        bus.emit('toast', {
          text: `[ADMIN] God Mode ${godModeActive ? 'ENABLED 🛡️ (immune to busts & crashes)' : 'DISABLED'}`,
          tone: 'good',
        });
      } else if (cmd === 'speed') {
        const a0 = (args[0] || '').toLowerCase();
        if (!a0 || a0 === 'reset' || a0 === 'normal') {
          adminSpeedMult = 1.0;
        } else {
          const val = Number(a0.replace(/x$/i, ''));
          adminSpeedMult = Number.isFinite(val) ? clamp(val, 0.25, 5.0) : (adminSpeedMult === 1.0 ? 2.0 : 1.0);
        }
        bus.emit('toast', { text: `[ADMIN] Speed multiplier set to ${adminSpeedMult}x ⚡`, tone: 'good' });
      } else if (cmd === 'jump' || cmd === 'superjump') {
        const a0 = (args[0] || '').toLowerCase();
        if (cmd === 'superjump' && !a0) {
          adminJumpMult = adminJumpMult > 1.05 ? 1.0 : 2.5;
        } else if (!a0 || a0 === 'reset' || a0 === 'normal') {
          adminJumpMult = 1.0;
        } else {
          const val = Number(a0.replace(/x$/i, ''));
          adminJumpMult = Number.isFinite(val) ? clamp(val, 0.5, 5.0) : 2.2;
        }
        bus.emit('toast', { text: `[ADMIN] Jump multiplier set to ${adminJumpMult}x 🚀`, tone: 'good' });
      } else if (cmd === 'nitro') {
        nitroActive = true;
        nitroSecondsLeft = 300;
        applyGarageVisuals();
        bus.emit('buff:nitro', { active: true, secondsLeft: 300 });
        bus.emit('toast', { text: '[ADMIN] Activated 5-minute Turbo Nitro! ⚡', tone: 'good' });
      } else if (cmd === 'caffeine' || cmd === 'coffee') {
        applyCaffeineBoost();
        bus.emit('toast', { text: '[ADMIN] Activated CoHo Cold Brew Speed Boost! ☕', tone: 'good' });
      } else if (cmd === 'methane' || cmd === 'cowboost') {
        applyMethaneBoost();
        bus.emit('toast', { text: '[ADMIN] Activated Tercero Methane Flame Boost! 🐄🔥', tone: 'good' });
      } else if (cmd === 'bike' || cmd === 'unlockall' || cmd === 'maxout') {
        if (!isBiking && !ride && !isBusted) {
          isBiking = true;
          mountBounce = 0.16;
        }
      } else if (cmd === 'tp' || cmd === 'teleport' || cmd === 'warp') {
        if (args.length >= 2 && Number.isFinite(Number(args[0])) && Number.isFinite(Number(args[1]))) {
          adminTeleportTo(Number(args[0]), Number(args[1]), 'Custom Coords');
        } else {
          const key = args.join('').toLowerCase().replace(/[^a-z0-9]/g, '');
          const dest = ADMIN_LOCATIONS[key];
          if (dest) {
            adminTeleportTo(dest.x, dest.z, dest.name);
          } else {
            bus.emit('toast', {
              text: 'Usage: /tp <mu|shields|silo|deathstar|cows|fence|gstreet|depot|sac> or /tp <x> <z>',
              tone: 'bad',
            });
          }
        }
      } else if (cmd === 'egghead' || cmd === 'boss') {
        bus.emit('egghead:awaken', { x, z, forced: true });
      } else if (cmd === 'pos' || cmd === 'coords' || cmd === 'where') {
        bus.emit('toast', {
          text: `[POS] x=${x.toFixed(1)}, y=${y.toFixed(1)}, z=${z.toFixed(1)} (${isBiking ? bikeSpec.name : 'On Foot'})`,
          tone: 'info',
        });
      }
    }),
  ];

  function getCameraBasis() {
    if (engine && typeof engine.getCameraYaw === 'function') {
      const cy = engine.getCameraYaw();
      camFwd.set(-Math.sin(cy), 0, -Math.cos(cy));
    } else if (engine && Number.isFinite(engine.cameraYaw)) {
      const cy = engine.cameraYaw;
      camFwd.set(-Math.sin(cy), 0, -Math.cos(cy));
    } else if (engine?.camera && typeof engine.camera.getWorldDirection === 'function') {
      engine.camera.getWorldDirection(camFwd);
      camFwd.y = 0;
      if (camFwd.lengthSq() < 1e-6) camFwd.set(0, 0, -1);
      else camFwd.normalize();
    } else {
      camFwd.set(0, 0, -1);
    }
    camRight.set(-camFwd.z, 0, camFwd.x);
  }

  /** @param {number} radius @param {any[] | null} [preloadedCols] */
  function resolveWorldCollisions(radius, preloadedCols = null) {
    hitScratch.maxImpact = 0;
    hitScratch.nx = 0;
    hitScratch.nz = 0;
    if (noclipActive || typeof getColliders !== 'function') return hitScratch;
    const raw = preloadedCols || getColliders(x, z, TUNING.colliderQueryRadius, frameColliders);
    if (!Array.isArray(raw) || raw.length === 0) return hitScratch;

    let maxImpact = 0;
    let hitNx = 0;
    let hitNz = 0;

    const clearanceH = isBiking ? 1.95 : 1.8;

    // Two slide passes so corner intersections resolve cleanly without snagging
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < raw.length; i++) {
        const col = normalizeCollider(raw[i]);
        if (!col) continue;
        // True 3D roof height check: never collide horizontally with buildings/curbs/benches below the player's feet!
        if (Number.isFinite(col.topY) && y >= col.topY - 0.22) continue;
        // True 3D overhead clearance check: walk & bike freely underneath upper-story slabs, portals, lintels & bridges!
        if (Number.isFinite(col.baseY) && y + clearanceH <= col.baseY + 0.05) continue;

        let nx = 0;
        let nz = 0;
        let pen = 0;

        if (raw[i].footprint) {
          // Fast AABB broadphase reject before exact polygon wallDistance test
          if (
            col.kind === 'aabb' &&
            (x < col.minX - radius || x > col.maxX + radius || z < col.minZ - radius || z > col.maxZ + radius)
          ) {
            continue;
          }
          const hit = wallDistance(raw[i], x, z);
          if (!Number.isFinite(hit.distance) || hit.distance >= radius) continue;
          nx = Number.isFinite(hit.nx) ? hit.nx : 0;
          nz = Number.isFinite(hit.nz) ? hit.nz : 0;
          if (nx === 0 && nz === 0) continue;
          pen = radius - hit.distance;
        } else if (col.kind === 'aabb') {
          const cx = clamp(x, col.minX, col.maxX);
          const cz = clamp(z, col.minZ, col.maxZ);
          const dx = x - cx;
          const dz = z - cz;
          const distSq = dx * dx + dz * dz;

          if (distSq >= radius * radius) continue;

          if (distSq > 1e-8) {
            const dist = Math.sqrt(distSq);
            nx = dx / dist;
            nz = dz / dist;
            pen = radius - dist;
          } else {
            // Center inside AABB: eject along shallowest face
            const dLeft = Math.abs(x - col.minX);
            const dRight = Math.abs(col.maxX - x);
            const dTop = Math.abs(z - col.minZ);
            const dBot = Math.abs(col.maxZ - z);
            const m = Math.min(dLeft, dRight, dTop, dBot);
            if (m === dLeft) { nx = -1; pen = dLeft + radius; }
            else if (m === dRight) { nx = 1; pen = dRight + radius; }
            else if (m === dTop) { nz = -1; pen = dTop + radius; }
            else { nz = 1; pen = dBot + radius; }
          }
        } else {
          const dx = x - col.x;
          const dz = z - col.z;
          const minDist = radius + col.radius;
          const distSq = dx * dx + dz * dz;
          if (distSq >= minDist * minDist) continue;
          const dist = Math.sqrt(distSq) || 1e-4;
          nx = dx / dist;
          nz = dz / dist;
          pen = minDist - dist;
        }

        x += nx * pen;
        z += nz * pen;

        const vn = vx * nx + vz * nz;
        if (vn < 0) {
          const impact = -vn;
          if (impact > maxImpact) {
            maxImpact = impact;
            hitNx = nx;
            hitNz = nz;
          }
          // Slide cleanly along tangent
          vx -= vn * nx;
          vz -= vn * nz;
        }
      }
    }

    hitScratch.maxImpact = maxImpact;
    hitScratch.nx = hitNx;
    hitScratch.nz = hitNz;
    return hitScratch;
  }

  /**
   * Support landing & riding on top of 3D building roofs, benches, and planters when above their topY
   * @param {number} px
   * @param {number} pz
   * @param {number} refY
   * @param {any[] | null} [preloadedCols]
   */
  function getColliderRoofFloorY(px, pz, refY, preloadedCols = null) {
    if (noclipActive || typeof getColliders !== 'function') return -Infinity;
    const raw = preloadedCols || getColliders(px, pz, TUNING.colliderQueryRadius, frameColliders);
    if (!Array.isArray(raw) || raw.length === 0) return -Infinity;
    let bestTop = -Infinity;
    for (let i = 0; i < raw.length; i++) {
      const col = normalizeCollider(raw[i]);
      if (!col || !Number.isFinite(col.topY) || col.topY > refY + 0.35) continue;
      let inside = false;
      if (raw[i].footprint) {
        if (
          col.kind === 'aabb' &&
          (px < col.minX - 0.1 || px > col.maxX + 0.1 || pz < col.minZ - 0.1 || pz > col.maxZ + 0.1)
        ) {
          continue;
        }
        inside = wallDistance(raw[i], px, pz).distance <= 0.05;
      } else if (col.kind === 'aabb') {
        inside = px >= col.minX && px <= col.maxX && pz >= col.minZ && pz <= col.maxZ;
      } else if (col.kind === 'circle') {
        const dx = px - col.x;
        const dz = pz - col.z;
        inside = dx * dx + dz * dz <= col.radius * col.radius;
      }
      if (inside && col.topY > bestTop) bestTop = col.topY;
    }
    return bestTop;
  }

  /**
   * Prevent jumping up through 2nd-floor ceilings, portals & bridges when standing indoors below baseY
   * @param {number} px
   * @param {number} pz
   * @param {number} refFootY
   * @param {number} clearanceH
   * @param {any[] | null} [preloadedCols]
   */
  function getColliderCeilingY(px, pz, refFootY, clearanceH, preloadedCols = null) {
    if (noclipActive || typeof getColliders !== 'function') return Infinity;
    const raw = preloadedCols || getColliders(px, pz, TUNING.colliderQueryRadius, frameColliders);
    if (!Array.isArray(raw) || raw.length === 0) return Infinity;
    let bestCeil = Infinity;
    for (let i = 0; i < raw.length; i++) {
      const col = normalizeCollider(raw[i]);
      if (!col || !Number.isFinite(col.baseY) || col.baseY < refFootY + clearanceH - 0.15) continue;
      let inside = false;
      if (raw[i].footprint) {
        if (
          col.kind === 'aabb' &&
          (px < col.minX - 0.1 || px > col.maxX + 0.1 || pz < col.minZ - 0.1 || pz > col.maxZ + 0.1)
        ) {
          continue;
        }
        inside = wallDistance(raw[i], px, pz).distance <= 0.05;
      } else if (col.kind === 'aabb') {
        inside = px >= col.minX && px <= col.maxX && pz >= col.minZ && pz <= col.maxZ;
      } else if (col.kind === 'circle') {
        const dx = px - col.x;
        const dz = pz - col.z;
        inside = dx * dx + dz * dz <= col.radius * col.radius;
      }
      if (inside && col.baseY < bestCeil) bestCeil = col.baseY;
    }
    return bestCeil;
  }

  function updateVisuals(dt, speed, steerInput, heightAboveGround = 0) {
    visuals.bikeGroup.visible = isBiking;
    visuals.registerGroup.visible = carryingRegisterId !== null;

    // Pulse battery & underglow emissives
    if (nitroActive) {
      visuals.matBattery.emissiveIntensity = 1.4 + Math.sin(animPhase * 3.0) * 0.6;
    } else {
      visuals.matBattery.emissiveIntensity = 0.9;
    }
    if (visuals.accUnderglowGroup.visible) {
      visuals.matUnderglow.emissiveIntensity = 1.45 + Math.sin(animPhase * 2.4) * 0.45;
    }

    // Real 3D bike LED headlight, volumetric beam cone, PointLight, and rear tail-light
    const beamActive = lightsOn && isBiking;
    visuals.headlightBeam.visible = beamActive;
    visuals.headlightLight.intensity = beamActive ? 3.2 : 0;
    visuals.matHeadlightLens.emissiveIntensity = beamActive ? 2.6 : 0.15;
    visuals.matTaillight.emissiveIntensity = beamActive ? 2.8 : 0.15;
    visuals.taillightGlow.visible = beamActive;

    // Position root
    visuals.root.position.set(x, y, z);
    visuals.root.rotation.y = yaw;

    // Mount spring bounce decay
    mountBounce = Math.max(0, mountBounce - dt * 1.1);

    // Midair spin, flip & corkscrew roll stunt pivot (auto-levels cleanly before landing)
    if (!isGrounded && airStunt.active && ragdollTimer <= 0) {
      const TWO_PI = Math.PI * 2;
      const approachingGround = vy < 0 && heightAboveGround < 2.2;
      const targetRoll = (Math.abs(airStunt.spinRad) > 0.25 && Math.abs(airStunt.flipRad) > 0.25)
        ? clamp(Math.sin(airStunt.spinRad * 0.5) * clamp(Math.abs(airStunt.flipRad) * 0.45, 0, 0.85), -0.85, 0.85)
        : 0;
      if (approachingGround) {
        const levelSpin = Math.round(visualSpin / TWO_PI) * TWO_PI;
        const levelFlip = Math.round(visualFlip / TWO_PI) * TWO_PI;
        const levelAlpha = Math.min(1, dt * 14);
        visualSpin = lerp(visualSpin, levelSpin, levelAlpha);
        visualFlip = lerp(visualFlip, levelFlip, levelAlpha);
        visualRoll = lerp(visualRoll, 0, levelAlpha);
      } else {
        const trackAlpha = Math.min(1, dt * 16);
        visualSpin = lerp(visualSpin, airStunt.spinRad, trackAlpha);
        visualFlip = lerp(visualFlip, airStunt.flipRad, trackAlpha);
        visualRoll = lerp(visualRoll, targetRoll, trackAlpha);
      }
      visuals.stuntPivot.rotation.set(visualFlip, visualSpin, visualRoll);
    } else {
      visualSpin = lerp(wrapAngle(visualSpin), 0, Math.min(1, dt * 18));
      visualFlip = lerp(wrapAngle(visualFlip), 0, Math.min(1, dt * 18));
      visualRoll = lerp(wrapAngle(visualRoll), 0, Math.min(1, dt * 18));
      if (Math.abs(visualSpin) < 0.004) visualSpin = 0;
      if (Math.abs(visualFlip) < 0.004) visualFlip = 0;
      if (Math.abs(visualRoll) < 0.004) visualRoll = 0;
      visuals.stuntPivot.rotation.set(visualFlip, visualSpin, visualRoll);
    }

    // Lean / wheelie / manual / ragdoll transform
    if (ragdollTimer > 0) {
      const recoverT = ragdollTimer < 0.22 ? 1 - ragdollTimer / 0.22 : 0;
      ragdollAngleX += ragdollSpinVelX * dt * (1 - recoverT);
      ragdollAngleZ += ragdollSpinVelZ * dt * (1 - recoverT);
      visuals.leanPivot.rotation.x = lerp(ragdollAngleX, 0, recoverT);
      visuals.leanPivot.rotation.z = lerp(ragdollAngleZ, 0, recoverT);
      visuals.leanPivot.position.y = -0.75 + (1 - recoverT) * 0.28;
    } else {
      const maxLean = isPowerDrifting ? 0.62 : 0.4;
      const leanGain = isPowerDrifting ? 1.45 : 1.0;
      const targetLean = isBiking ? clamp(steerInput * leanGain * clamp(speed / 12, 0.2, 1.15), -maxLean, maxLean) : 0;
      currentLean = lerp(currentLean, targetLean, Math.min(1, dt * (isPowerDrifting ? 13 : 10)));
      if (manualMode === 'manual' && isGrounded && isBiking) {
        wheeliePitch = lerp(wheeliePitch, 0.44 + Math.sin(animPhase * 2.1) * 0.045, Math.min(1, dt * 14));
      } else if (manualMode === 'nose' && isGrounded && isBiking) {
        wheeliePitch = lerp(wheeliePitch, -0.36 + Math.sin(animPhase * 2.3) * 0.035, Math.min(1, dt * 14));
      } else {
        wheeliePitch = lerp(wheeliePitch, 0, Math.min(1, dt * (isGrounded ? 10 : 2.2)));
      }
      visuals.leanPivot.rotation.z = currentLean + (isBiking ? tabletopHold * 0.92 : 0);
      visuals.leanPivot.rotation.x = wheeliePitch;
      visuals.leanPivot.position.y = -0.75 + Math.sin(mountBounce * Math.PI * 5) * mountBounce * 0.4;
    }

    // Always cleanly reset trick transforms before applying active pose/trick animations
    visuals.bikeGroup.position.set(0, 0, 0);
    visuals.bikeGroup.rotation.set(0, 0, 0);
    visuals.leftLeg.rotation.z = 0;
    visuals.rightLeg.rotation.z = 0;
    visuals.characterGroup.rotation.z = 0;

    // Character pose + limb animation + 3D freestyle tricks
    if (isBiking) {
      visuals.characterGroup.position.set(0, 0.28, 0.14);
      visuals.characterGroup.rotation.x = -0.18;

      // Spin wheels & pedals
      wheelAngle -= (speed / 0.34) * dt;
      visuals.frontWheel.rotation.x = wheelAngle;
      visuals.rearWheel.rotation.x = wheelAngle;
      visuals.crankGroup.rotation.x = wheelAngle * 0.7;

      const baseBarYaw = clamp(steerInput * 0.5, -0.45, 0.45);
      const barEase = barspinAnim > 0 ? barspinAnim * barspinAnim * (3 - 2 * barspinAnim) : 0;
      visuals.handlebarGroup.rotation.y = baseBarYaw + barEase * Math.PI * 2;

      if (tailwhipAnim > 0) {
        const whipEase = tailwhipAnim * tailwhipAnim * (3 - 2 * tailwhipAnim);
        const a = whipEase * Math.PI * 2;
        visuals.bikeGroup.rotation.y = a;
        visuals.bikeGroup.position.set(Math.sin(a) * 0.46, 0, -0.46 + Math.cos(a) * 0.46);
      }

      // Arms reach toward handlebars
      visuals.leftArm.rotation.x = -1.05;
      visuals.rightArm.rotation.x = -1.05;
      visuals.leftArm.rotation.z = 0.08;
      visuals.rightArm.rotation.z = -0.08;

      // Legs pedal cyclically
      const pedalPhase = wheelAngle * 0.7;
      visuals.leftLeg.rotation.x = -0.55 + Math.sin(pedalPhase) * 0.45;
      visuals.rightLeg.rotation.x = -0.55 - Math.sin(pedalPhase) * 0.45;

      if (barspinAnim > 0) {
        const barFlare = Math.sin(barspinAnim * Math.PI);
        visuals.leftArm.rotation.x = -1.05 + barFlare * 0.35;
        visuals.rightArm.rotation.x = -1.05 + barFlare * 0.35;
        visuals.leftArm.rotation.z = 0.08 - barFlare * 0.28;
        visuals.rightArm.rotation.z = -0.08 + barFlare * 0.28;
      }

      if (tailwhipAnim > 0) {
        const kick = Math.sin(tailwhipAnim * Math.PI);
        visuals.leftLeg.rotation.z = -kick * 0.55;
        visuals.rightLeg.rotation.z = kick * 0.55;
        visuals.leftLeg.rotation.x = -0.35 - kick * 0.45;
        visuals.rightLeg.rotation.x = -0.35 - kick * 0.45;
      }

      if (supermanHold > 0.001) {
        visuals.characterGroup.position.set(
          0,
          lerp(0.28, 0.72, supermanHold),
          lerp(0.14, 0.78, supermanHold)
        );
        visuals.characterGroup.rotation.x = lerp(-0.18, -1.18, supermanHold);
        visuals.leftLeg.rotation.x = lerp(visuals.leftLeg.rotation.x, 0.55, supermanHold);
        visuals.rightLeg.rotation.x = lerp(visuals.rightLeg.rotation.x, 0.55, supermanHold);
        visuals.leftArm.rotation.x = lerp(visuals.leftArm.rotation.x, -0.62, supermanHold);
        visuals.rightArm.rotation.x = lerp(visuals.rightArm.rotation.x, -0.62, supermanHold);
      }

      if (tabletopHold > 0.001) {
        visuals.leftArm.rotation.x = lerp(visuals.leftArm.rotation.x, -2.55, tabletopHold);
        visuals.rightArm.rotation.x = lerp(visuals.rightArm.rotation.x, -2.55, tabletopHold);
        visuals.leftArm.rotation.z = lerp(visuals.leftArm.rotation.z, -0.78, tabletopHold);
        visuals.rightArm.rotation.z = lerp(visuals.rightArm.rotation.z, 0.78, tabletopHold);
        visuals.leftLeg.rotation.z = lerp(visuals.leftLeg.rotation.z, -0.52, tabletopHold);
        visuals.rightLeg.rotation.z = lerp(visuals.rightLeg.rotation.z, 0.52, tabletopHold);
      }

      // Register strapped onto rear rack
      visuals.registerGroup.position.set(0, 0.94, 0.56);
      visuals.registerGroup.rotation.set(0, 0, 0);
    } else {
      const walkBob = speed > 0.3 && isGrounded ? Math.abs(Math.sin(animPhase)) * 0.06 : 0;
      visuals.characterGroup.position.set(0, walkBob, 0);
      visuals.characterGroup.rotation.x = speed > 0.5 ? -clamp(speed / 45, 0, 0.18) : 0;

      const strideAmp = clamp(speed / 9.5, 0, 1) * 0.78;
      const swing = Math.sin(animPhase) * strideAmp;
      visuals.leftLeg.rotation.x = swing;
      visuals.rightLeg.rotation.x = -swing;

      if (carryingRegisterId !== null) {
        // Both arms hold the stolen register out front
        visuals.leftArm.rotation.x = -1.15;
        visuals.rightArm.rotation.x = -1.15;
        visuals.leftArm.rotation.z = 0.18;
        visuals.rightArm.rotation.z = -0.18;
        visuals.registerGroup.position.set(0, 1.06 + walkBob * 0.5, -0.42);
        visuals.registerGroup.rotation.set(0.08, 0, Math.sin(animPhase) * 0.04);
      } else {
        visuals.leftArm.rotation.x = -swing * 0.85;
        visuals.rightArm.rotation.x = swing * 0.85;
        visuals.leftArm.rotation.z = 0.04;
        visuals.rightArm.rotation.z = -0.04;
      }

      if (barspinAnim > 0) {
        const spread = Math.sin(barspinAnim * Math.PI);
        visuals.leftArm.rotation.x = lerp(visuals.leftArm.rotation.x, -2.55, spread);
        visuals.rightArm.rotation.x = lerp(visuals.rightArm.rotation.x, -2.55, spread);
        visuals.leftArm.rotation.z = lerp(visuals.leftArm.rotation.z, -0.85, spread);
        visuals.rightArm.rotation.z = lerp(visuals.rightArm.rotation.z, 0.85, spread);
      }

      if (tailwhipAnim > 0) {
        const tuck = Math.sin(tailwhipAnim * Math.PI);
        visuals.leftLeg.rotation.x = lerp(visuals.leftLeg.rotation.x, -1.25, tuck);
        visuals.rightLeg.rotation.x = lerp(visuals.rightLeg.rotation.x, -1.25, tuck);
        visuals.leftArm.rotation.x = lerp(visuals.leftArm.rotation.x, -0.95, tuck);
        visuals.rightArm.rotation.x = lerp(visuals.rightArm.rotation.x, -0.95, tuck);
      }

      if (supermanHold > 0.001) {
        visuals.characterGroup.position.set(
          0,
          lerp(walkBob, 0.55, supermanHold),
          lerp(0, 0.25, supermanHold)
        );
        visuals.characterGroup.rotation.x = lerp(visuals.characterGroup.rotation.x, -1.35, supermanHold);
        visuals.leftArm.rotation.x = lerp(visuals.leftArm.rotation.x, -2.85, supermanHold);
        visuals.rightArm.rotation.x = lerp(visuals.rightArm.rotation.x, -2.85, supermanHold);
        visuals.leftLeg.rotation.x = lerp(visuals.leftLeg.rotation.x, 0.25, supermanHold);
        visuals.rightLeg.rotation.x = lerp(visuals.rightLeg.rotation.x, 0.25, supermanHold);
      }

      if (tabletopHold > 0.001) {
        visuals.characterGroup.position.y += tabletopHold * 0.16;
        visuals.leftArm.rotation.x = lerp(visuals.leftArm.rotation.x, -2.55, tabletopHold);
        visuals.rightArm.rotation.x = lerp(visuals.rightArm.rotation.x, -2.55, tabletopHold);
        visuals.leftArm.rotation.z = lerp(visuals.leftArm.rotation.z, -0.78, tabletopHold);
        visuals.rightArm.rotation.z = lerp(visuals.rightArm.rotation.z, 0.78, tabletopHold);
        visuals.leftLeg.rotation.z = lerp(visuals.leftLeg.rotation.z, -0.52, tabletopHold);
        visuals.rightLeg.rotation.z = lerp(visuals.rightLeg.rotation.z, 0.52, tabletopHold);
      }
    }

    // ---- Flame / Methane / Power Drift Sparks / Boost / Caffeine Trail Particles ----
    const fx = -Math.sin(yaw);
    const fz = -Math.cos(yaw);
    const rightX = -fz;
    const rightZ = fx;
    const backOffset = isBiking ? 0.95 : 0.45;
    const emitY = y + (isBiking ? 0.55 : 0.35);

    // Continuous tier-colored rear-tire spark stream during Power Drift!
    if (isPowerDrifting && isGrounded && isBiking) {
      driftSparkAccum += dt * (28 + driftTier * 10);
      const sparkPalette =
        driftTier >= 3
          ? [P.aggieGold, 0xffe66d, 0xffffff]
          : driftTier === 2
            ? [0xff7b00, 0xffae00, 0xffe066]
            : driftTier === 1
              ? [0x00e5ff, 0x56f5ff, 0xffffff]
              : [0xfff0cc, 0xd8cbb0];
      const outSide = driftDir !== 0 ? driftDir : 1;
      while (driftSparkAccum >= 1) {
        driftSparkAccum -= 1;
        const cHex = sparkPalette[Math.floor(Math.random() * sparkPalette.length)];
        const sideKick = outSide * (1.8 + Math.random() * 2.4);
        spawnParticle(
          x - fx * 0.72 + (Math.random() - 0.5) * 0.16,
          y + 0.16 + Math.random() * 0.08,
          z - fz * 0.72 + (Math.random() - 0.5) * 0.16,
          -fx * (2.6 + Math.random() * 1.8) + rightX * sideKick,
          1.2 + Math.random() * 1.8,
          -fz * (2.6 + Math.random() * 1.8) + rightZ * sideKick,
          cHex,
          0.42 + driftTier * 0.16,
          0.26 + driftTier * 0.05
        );
      }
    } else {
      driftSparkAccum = 0;
    }

    // Subtle sparks during Ground Manual / Nose-Manual balance links
    if (manualMode !== 'none' && isGrounded && isBiking) {
      manualSparkAccum += dt * 16;
      const isNose = manualMode === 'nose';
      const sparkZOff = isNose ? 0.62 : -0.72;
      while (manualSparkAccum >= 1) {
        manualSparkAccum -= 1;
        spawnParticle(
          x + fx * sparkZOff + (Math.random() - 0.5) * 0.14,
          y + 0.14 + Math.random() * 0.06,
          z + fz * sparkZOff + (Math.random() - 0.5) * 0.14,
          -fx * (1.8 + Math.random() * 1.4) + (Math.random() - 0.5) * 0.8,
          0.8 + Math.random() * 1.1,
          -fz * (1.8 + Math.random() * 1.4) + (Math.random() - 0.5) * 0.8,
          isNose ? (Math.random() > 0.4 ? 0x00e5ff : P.aggieGold) : (Math.random() > 0.35 ? P.aggieGold : 0xff9e00),
          0.34,
          0.22
        );
      }
    } else {
      manualSparkAccum = 0;
    }

    const hasFlameTrail = (nitroActive || methaneTimer > 0 || driftBoostTimer > 0 || boostPadTimer > 0 || surgeTimer > 0) && speed > 1.2;
    if (hasFlameTrail) {
      trailSpawnAccum += dt * 32;
      while (trailSpawnAccum >= 1) {
        trailSpawnAccum -= 1;
        const jitterX = (Math.random() - 0.5) * 0.24;
        const jitterZ = (Math.random() - 0.5) * 0.24;
        const isMethane = methaneTimer > 0;
        const isDriftTurbo = driftBoostTimer > 0 && !isMethane;
        const colorHex = isMethane
          ? (Math.random() > 0.4 ? 0x76ff03 : 0xd4ff00)
          : isDriftTurbo
            ? (Math.random() > 0.35 ? P.aggieGold : 0xff9e00)
            : (Math.random() > 0.45 ? 0x00e5ff : P.aggieGold);
        spawnParticle(
          x - fx * backOffset + jitterX,
          emitY + (Math.random() - 0.3) * 0.16,
          z - fz * backOffset + jitterZ,
          -fx * 2.2 + (Math.random() - 0.5) * 1.2,
          0.9 + Math.random() * 1.2,
          -fz * 2.2 + (Math.random() - 0.5) * 1.2,
          colorHex,
          isMethane ? 1.15 : 0.9,
          0.38
        );
      }
    } else if (isDrifting && !isPowerDrifting && isGrounded) {
      trailSpawnAccum += dt * 20;
      while (trailSpawnAccum >= 1) {
        trailSpawnAccum -= 1;
        spawnParticle(
          x - fx * 0.65 + (Math.random() - 0.5) * 0.22,
          y + 0.12,
          z - fz * 0.65 + (Math.random() - 0.5) * 0.22,
          (Math.random() - 0.5) * 1.5,
          0.6 + Math.random() * 0.7,
          (Math.random() - 0.5) * 1.5,
          0xd8cbb0,
          0.72,
          0.32
        );
      }
    } else if ((crimeCaffeineActive || caffeineTimer > 0) && speed > 3.0) {
      trailSpawnAccum += dt * 8;
      while (trailSpawnAccum >= 1) {
        trailSpawnAccum -= 1;
        spawnParticle(
          x + (Math.random() - 0.5) * 0.4,
          y + 0.6 + Math.random() * 0.5,
          z + (Math.random() - 0.5) * 0.4,
          0,
          1.4,
          0,
          P.aggieGold,
          0.42,
          0.35
        );
      }
    } else {
      trailSpawnAccum = 0;
    }

    if (liveParticleCount > 0) {
      for (let i = 0; i < visuals.particles.length; i++) {
        const p = visuals.particles[i];
        if (p.life <= 0) continue;
        p.life -= dt;
        if (p.life <= 0) {
          p.mesh.visible = false;
          liveParticleCount = Math.max(0, liveParticleCount - 1);
          continue;
        }
        const ratio = p.life / p.maxLife;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.mesh.scale.setScalar(p.baseScale * (0.4 + ratio * 0.85));
        p.mat.opacity = ratio * 0.85;
      }
    }
  }

  function update(rawDt) {
    const dt = clamp(Number.isFinite(rawDt) ? rawDt : 0.016, 0, 0.1);

    if (ride?.trip) {
      const trip=ride.trip;
      const frame=trip.frame(ride.elapsed+=dt);
      if(!frame.done) {
        x=frame.x; z=frame.z; yaw=frame.yaw; y=sampleGround(x,z);
        bus.emit('unitrans:motion',{...frame,line:trip.route.line});
        bus.emit('player:move',{x,y,z,yaw,isBiking:false,carryingRegisterId,heatStars});
        return;
      }
      x=trip.destination.x; z=trip.destination.z;
      y=groundY=sampleGround(x,z);
      isGrounded=true;
      endRide();
      bus.emit('toast',{text:'Unitrans '+trip.route.line+' · '+trip.destination.name,tone:'good'});
    }
    if (ride) {
      ride.elapsed+=dt;
      const frame=rideFrame(ride.from,ride.elapsed);
      if (!frame.done) {
        x=frame.x; z=frame.z; y=2;
        bus.emit('rail:motion',{active:true,...frame});
        bus.emit('player:move',{x,y,z,yaw,isBiking:false,carryingRegisterId,heatStars});
        return;
      }
      const destination=STOPS[1-ride.from];
      x=destination.x; z=destination.exit; yaw=0;
      groundY=sampleGround(x,z);
      y=groundY;
      isGrounded=true;
      endRide();
      bus.emit('toast',{text:destination.name+(destination===STOPS[1]?' · Fence on your left, return train behind you.':' · Welcome back!'),tone:'good'});
    }

    // Tick local buff, cooldown & freestyle trick timers
    trickClock += dt;
    if (caffeineTimer > 0) caffeineTimer = Math.max(0, caffeineTimer - dt);
    if (methaneTimer > 0) methaneTimer = Math.max(0, methaneTimer - dt);
    if (driftBoostTimer > 0) {
      driftBoostTimer = Math.max(0, driftBoostTimer - dt);
      if (driftBoostTimer === 0) driftBoostMult = 1;
    }
    if (boostPadTimer > 0) boostPadTimer = Math.max(0, boostPadTimer - dt);
    if (surgeTimer > 0) {
      surgeTimer = Math.max(0, surgeTimer - dt);
      if (surgeTimer === 0) surgeBonusSpeed = 0;
    }
    if (boostPadCooldown > 0) boostPadCooldown = Math.max(0, boostPadCooldown - dt);
    if (rampLaunchCooldown > 0) rampLaunchCooldown = Math.max(0, rampLaunchCooldown - dt);
    if (bellCooldown > 0) bellCooldown = Math.max(0, bellCooldown - dt);
    if (ragdollCooldown > 0 && ragdollTimer <= 0) ragdollCooldown = Math.max(0, ragdollCooldown - dt);
    if (barspinTimer > 0) {
      barspinTimer = Math.max(0, barspinTimer - dt);
      barspinAnim = barspinTimer > 0 ? 1 - barspinTimer / 0.34 : 0;
    } else {
      barspinAnim = 0;
    }
    if (tailwhipTimer > 0) {
      tailwhipTimer = Math.max(0, tailwhipTimer - dt);
      tailwhipAnim = tailwhipTimer > 0 ? 1 - tailwhipTimer / 0.42 : 0;
    } else {
      tailwhipAnim = 0;
    }
    if (supermanPulseTimer > 0) supermanPulseTimer = Math.max(0, supermanPulseTimer - dt);
    if (tabletopPulseTimer > 0) tabletopPulseTimer = Math.max(0, tabletopPulseTimer - dt);
    if (touchManualTimer > 0) touchManualTimer = Math.max(0, touchManualTimer - dt);
    driftEmitTimer += dt;

    let steerVisual = 0;
    isDrifting = false;
    const blocked = modalOpen || adShowing;

    if (isBusted) {
      vx = 0;
      vz = 0;
      if (isPowerDrifting) resetDriftState(true);
    } else if (launch) {
      // Ballistic flight: keep tumbling and keep every bit of speed until we hit the ground.
    } else if (ragdollTimer > 0) {
      ragdollTimer = Math.max(0, ragdollTimer - dt);
      const drag = Math.exp(-3.2 * dt);
      vx *= drag;
      vz *= drag;
      if (ragdollTimer === 0) {
        ragdollAngleX = 0;
        ragdollAngleZ = 0;
      }
    } else {
      // Read keyboard + virtual joystick input
      let inputX = virtualDx;
      let inputZ = virtualDz;

      if (!blocked) {
        if (keys.has('KeyA') || keys.has('ArrowLeft')) inputX -= 1;
        if (keys.has('KeyD') || keys.has('ArrowRight')) inputX += 1;
        if (keys.has('KeyW') || keys.has('ArrowUp')) inputZ -= 1;
        if (keys.has('KeyS') || keys.has('ArrowDown')) inputZ += 1;
      }

      const inputMag = Math.hypot(inputX, inputZ);
      if (inputMag > 1) {
        inputX /= inputMag;
        inputZ /= inputMag;
      }

      // Compute camera-relative wish direction
      getCameraBasis();
      const wishX = camRight.x * inputX + camFwd.x * (-inputZ);
      const wishZ = camRight.z * inputX + camFwd.z * (-inputZ);
      const hasMoveInput = inputMag > 0.04;

      // Speed calculation: base * crimeSpeedMult * localBoostMult + padBonus
      const shiftHeld = !blocked && (keys.has('ShiftLeft') || keys.has('ShiftRight'));
      const sprinting = !isBiking && shiftHeld;
      let baseSpeed;
      if (isBiking) {
        baseSpeed = getActiveBikeBaseSpeed();
      } else {
        baseSpeed = sprinting ? TUNING.sprintSpeed : TUNING.walkSpeed;
      }

      // Opus's player:speedMultiplier already applies caffeine when buff:caffeine is active (avoid double-stacking)
      const localCaffeineMult = (caffeineTimer > 0 && !crimeCaffeineActive) ? TUNING.caffeineMult : 1;
      const localBoostMult =
        localCaffeineMult *
        (methaneTimer > 0 ? TUNING.methaneMult : 1) *
        (driftBoostTimer > 0 ? driftBoostMult : 1);
      const waterMult = isInWater ? TUNING.waterSpeedMult : 1;
      const padBonus = (boostPadTimer > 0 ? 16.0 : 0) + (surgeTimer > 0 ? surgeBonusSpeed : 0);
      const maxSpeed = (baseSpeed * crimeSpeedMult * localBoostMult * adminSpeedMult + padBonus) * waterMult;

      if (isBiking) {
        const curSpeed = Math.hypot(vx, vz);
        const turboAccelBoost = (driftBoostTimer > 0 || boostPadTimer > 0) ? 1.6 : 1.0;
        const bikeAccel = getActiveBikeAccel() * turboAccelBoost;

        if (!isGrounded && airStunt.active) {
          // Preserve big-air stunt trajectory cleanly while player spins & flips!
          if (isPowerDrifting) resetDriftState(true);
        } else if (hasMoveInput) {
          const wishYaw = Math.atan2(-wishX, -wishZ);
          const yawDiff = wrapAngle(wishYaw - yaw);

          // Mario Kart Power Drift + Mini-Turbo check
          const isSteering = Math.abs(inputX) > 0.15 || Math.abs(yawDiff) > 0.22 || Math.abs(virtualDx) > 0.22;
          const speedOkForDrift = curSpeed > (isPowerDrifting ? 14.0 : 18.0);
          if (isGrounded && shiftHeld && speedOkForDrift) {
            if (isSteering) {
              isPowerDrifting = true;
              isDrifting = true;
              driftStraightenTimer = 0;
              const rawDir = Math.abs(yawDiff) > 0.08 ? Math.sign(yawDiff) : Math.sign(-inputX);
              if (rawDir !== 0) driftDir = rawDir;
              driftCharge = Math.min(2.2, driftCharge + dt * bikeSpec.drift);
              driftTier = driftCharge >= 2.0 ? 3 : driftCharge >= 1.4 ? 2 : driftCharge >= 0.7 ? 1 : 0;
              emitDriftState(false);
            } else if (isPowerDrifting) {
              driftStraightenTimer += dt;
              isDrifting = true;
              if (driftStraightenTimer >= 0.18) {
                releasePowerDrift();
              }
            }
          } else if (isPowerDrifting) {
            if (isGrounded && !shiftHeld) {
              releasePowerDrift();
            } else if (isGrounded && !isSteering) {
              releasePowerDrift();
            } else {
              resetDriftState(true);
            }
          }

          // Responsive carving: sharper at low speed, sweeping arc at high speed (extra sharp during Power Drift)
          const baseTurnRate = lerp(7.5, 4.4, clamp(curSpeed / 40, 0, 1));
          const turnRate = isPowerDrifting
            ? baseTurnRate * (1.26 + 0.12 * bikeSpec.drift)
            : baseTurnRate * (0.92 + 0.08 * bikeSpec.drift);
          const maxTurnStep = turnRate * dt;
          const appliedTurn = clamp(yawDiff, -maxTurnStep, maxTurnStep);
          yaw = wrapAngle(yaw + appliedTurn);
          steerVisual = isPowerDrifting
            ? clamp((Math.abs(yawDiff) > 0.1 ? yawDiff * 1.45 : driftDir * 0.9), -1.35, 1.35)
            : clamp(yawDiff * 0.9, -1, 1);

          // Passive high-speed carve skid detection
          const absDiff = Math.abs(yawDiff);
          if (curSpeed > 18.0 && absDiff > 0.55) {
            isDrifting = true;
          }

          // Braking if steering sharply opposite current heading (skip hard brake during Power Drift!)
          const dotAlign = curSpeed > 0.5 ? (vx * wishX + vz * wishZ) / curSpeed : 1;
          const targetVx = -Math.sin(yaw) * maxSpeed * Math.min(1, inputMag);
          const targetVz = -Math.cos(yaw) * maxSpeed * Math.min(1, inputMag);

          if (!isPowerDrifting && dotAlign < -0.35 && curSpeed > 4.0) {
            // Hard brake
            const brake = Math.max(0, curSpeed - TUNING.bikeBrakeDecel * dt);
            const scale = brake / curSpeed;
            vx *= scale;
            vz *= scale;
          } else {
            // Blend velocity toward carved heading (Power Drift slides wide with super-satisfying lateral slip)
            const blendRate = isPowerDrifting ? 3.2 : (isDrifting ? 4.2 : 8.5);
            const accelStep = Math.min(1, (bikeAccel / Math.max(maxSpeed, 1)) * dt * 2.5);
            const speedBlend = lerp(curSpeed, maxSpeed * Math.min(1, inputMag), accelStep);
            const headVx = -Math.sin(yaw) * speedBlend;
            const headVz = -Math.cos(yaw) * speedBlend;
            vx = lerp(vx, headVx, Math.min(1, blendRate * dt));
            vz = lerp(vz, headVz, Math.min(1, blendRate * dt));
            // Gentle push toward exact target when starting from rest
            if (curSpeed < 1.0) {
              vx = lerp(vx, targetVx, Math.min(1, dt * 6));
              vz = lerp(vz, targetVz, Math.min(1, dt * 6));
            }
          }
        } else {
          if (isPowerDrifting) {
            if (isGrounded) releasePowerDrift();
            else resetDriftState(true);
          }
          // Coasting drag (only on ground so jumps keep momentum)
          if (isGrounded) {
            const curSpeed = Math.hypot(vx, vz);
            if (curSpeed > 0.05) {
              const nextSpeed = Math.max(0, curSpeed - TUNING.bikeCoastDecel * dt);
              const scale = nextSpeed / curSpeed;
              vx *= scale;
              vz *= scale;
            } else {
              vx = 0;
              vz = 0;
            }
          }
        }
      } else {
        if (isPowerDrifting) resetDriftState(true);
        // Snappy on-foot movement
        const targetVx = hasMoveInput ? wishX * maxSpeed : 0;
        const targetVz = hasMoveInput ? wishZ * maxSpeed : 0;
        const rate = hasMoveInput ? TUNING.footAccel : TUNING.footDecel;
        const dx = targetVx - vx;
        const dz = targetVz - vz;
        const dMag = Math.hypot(dx, dz);
        const step = rate * dt;
        if (dMag <= step) {
          vx = targetVx;
          vz = targetVz;
        } else if (dMag > 1e-6) {
          vx += (dx / dMag) * step;
          vz += (dz / dMag) * step;
        }

        const speed2D = Math.hypot(vx, vz);
        if (speed2D > 0.25) {
          const targetYaw = Math.atan2(-vx, -vz);
          const diff = wrapAngle(targetYaw - yaw);
          yaw = wrapAngle(yaw + diff * Math.min(1, dt * 14));
        }
      }
    }

    // Sub-stepped horizontal motion + 3D collider resolution (prevents tunneling through thin walls at 45+ m/s!)
    const speedBeforeCollision = Math.hypot(vx, vz);
    const radius = isBiking ? TUNING.bikeRadius : TUNING.footRadius;
    const stepDist = speedBeforeCollision * dt;
    const subSteps = noclipActive ? 1 : Math.max(1, Math.min(6, Math.ceil(stepDist / 0.32)));
    const subDt = dt / subSteps;
    const frameCols = !noclipActive && typeof getColliders === 'function'
      ? getColliders(x, z, TUNING.colliderQueryRadius + stepDist + 1, frameColliders)
      : null;
    let maxWallImpact = 0;
    let wallNx = 0;
    let wallNz = 0;
    for (let s = 0; s < subSteps; s++) {
      x += vx * subDt;
      z += vz * subDt;
      const hit = resolveWorldCollisions(radius, frameCols);
      if (hit.maxImpact > maxWallImpact) {
        maxWallImpact = hit.maxImpact;
        wallNx = hit.nx;
        wallNz = hit.nz;
      }
    }
    if (!godModeActive && maxWallImpact > TUNING.ragdollSpeedThreshold && !isBusted) {
      triggerRagdoll(wallNx, wallNz, 'Slammed into a wall at full bike speed! 💥');
    }

    // Run over wild Davis turkeys at speed / on bike (never ragdolls or slows player!)
    if (!isBusted && typeof ambient?.checkTurkeyRunOver === 'function') {
      const turkeyRes = ambient.checkTurkeyRunOver(x, z, speedBeforeCollision, vx, vz, isBiking);
      if (turkeyRes?.hit) {
        handleTurkeySplat(turkeyRes);
      }
    }

    // Check ambient collisions (roundabout bikers, turkeys, etc.)
    if (ambient && typeof ambient.checkCollisions === 'function' && !isBusted) {
      const hit = ambient.checkCollisions(x, z, radius, speedBeforeCollision);
      const hitObj = Array.isArray(hit) ? hit[0] : hit;
      const collided = !!(hitObj && (hitObj === true || hitObj.hit !== false && hitObj.collided !== false));
      const hitType = String(hitObj?.type || hitObj?.kind || '').toLowerCase();

      if (collided && hitType === 'turkey_splat') {
        handleTurkeySplat(hitObj);
      } else {
        const isBikerHit = hitType === 'biker';

        if (collided && isBikerHit) {
          engine?.addShake?.(0.5, 0.3);
          bus.emit('toy:pileup', {
            count: hitObj?.pileupCount || 1,
            x,
            z,
          });
          spawnBurst(x, y + 0.65, z, 10, [P.aggieGold, 0xffffff, 0xff6b35], [2.5, 6.0], [1.5, 4.0], [0.45, 0.85], [0.25, 0.5]);
        }

        if (collided && speedBeforeCollision > TUNING.ragdollSpeedThreshold) {
          const msg =
            hitObj?.message ||
            (isBikerHit
              ? 'Silo roundabout bike pileup! 🚲💥'
              : 'High-speed Davis collision wipeout! 💥');
          triggerRagdoll(hitObj?.nx ?? 0, hitObj?.nz ?? 0, msg);
        } else if (collided && hitObj && Number.isFinite(hitObj.nx) && Number.isFinite(hitObj.nz)) {
          // Gentle bump pushout at lower speeds
          x += hitObj.nx * 0.25;
          z += hitObj.nz * 0.25;
        }
      }
    }

    // Unitrans Double-Decker bus roof surfing & side collisions
    /** @type {number | null} */
    let busRoofY = null;
    if (!isBusted && typeof unitrans?.checkBusInteraction === 'function') {
      const busRes = unitrans.checkBusInteraction(x, y, z, speedBeforeCollision);
      if (busRes?.ridingBus) {
        if (Number.isFinite(busRes.vx)) x += busRes.vx * dt;
        if (Number.isFinite(busRes.vz)) z += busRes.vz * dt;
        if (Number.isFinite(busRes.roofY)) busRoofY = busRes.roofY;
      } else if (busRes?.hit) {
        const bnx = Number.isFinite(busRes.nx) ? busRes.nx : 0;
        const bnz = Number.isFinite(busRes.nz) ? busRes.nz : 0;
        const push = Number.isFinite(busRes.pen) ? Math.max(0.35, busRes.pen) : 0.65;
        x += bnx * push;
        z += bnz * push;
        const vn = vx * bnx + vz * bnz;
        if (vn < 0) {
          vx -= vn * bnx;
          vz -= vn * bnz;
        }
        engine?.addShake?.(0.55, 0.3);
        const busSpeed = Number.isFinite(busRes.busSpeed)
          ? busRes.busSpeed
          : Math.hypot(busRes.vx || 0, busRes.vz || 0);
        if (!godModeActive && (speedBeforeCollision > 16 || busSpeed > 6)) {
          const lineLabel = busRes.line || 'A';
          triggerRagdoll(bnx, bnz, `WATCH OUT FOR UNITRANS LINE ${lineLabel}! 🚌`);
        }
      }
    }

    // ---- World Toys: Stunt Ramps, Boost Pads & Golden Aggie Token Magnet ----
    if (!isBusted && ragdollTimer <= 0) {
      const curSpd = Math.hypot(vx, vz);

      // Stunt ramp launch check
      if (rampLaunchCooldown <= 0 && curSpd > 3.5) {
        const rampHit = toys?.checkRampLaunch?.(x, z, y, curSpd);
        if (rampHit) {
          rampLaunchCooldown = 0.45;
          if (isPowerDrifting) resetDriftState(true);
          manualMode = 'none';
          manualTime = 0;
          manualAwardedInLink = false;
          hopChargeTimer = 0;
          lastRampLaunchAt = trickClock;
          const launchVy = Number.isFinite(rampHit.launchVy) ? rampHit.launchVy : 14.5;
          const baseLaunchVy = launchVy * (isBiking ? (1 + (bikeSpec.stuntPop - 1) * 0.6) : 1);
          lastRampBaseVy = baseLaunchVy;
          const lipPop = (trickClock - lastJumpPressAt <= 0.25) || (keys.has('Space') && !blocked);
          const boostSpd = Number.isFinite(rampHit.boostSpeed) ? rampHit.boostSpeed : 34.0;
          const targetSpd = Math.max(curSpd, boostSpd);
          const dirX = curSpd > 0.5 ? vx / curSpd : -Math.sin(yaw);
          const dirZ = curSpd > 0.5 ? vz / curSpd : -Math.cos(yaw);
          vx = dirX * targetSpd;
          vz = dirZ * targetSpd;
          vy = lipPop ? baseLaunchVy * 1.18 : baseLaunchVy;
          isGrounded = false;
          wheeliePitch = lipPop ? 0.48 : 0.42;
          engine?.addShake?.(0.45, 0.25);
          spawnBurst(x, y + 0.3, z, lipPop ? 18 : 12, [P.aggieGold, 0x00e5ff, 0xffffff], [3.0, 7.0], [1.8, 4.8], [0.5, 0.95], [0.28, 0.52]);

          airStunt.active = true;
          airStunt.airTime = 0;
          airStunt.spinRad = 0;
          airStunt.flipRad = 0;
          airStunt.rampName = rampHit?.ramp?.name || rampHit?.name || 'DAVIS RAMP';
          airStunt.startX = x;
          airStunt.startZ = z;
          airStunt.isRamp = true;
          airStunt.lipPop = lipPop;
          airStunt.barspinCount = 0;
          airStunt.tailwhipCount = 0;
          airStunt.supermanDone = false;
          airStunt.tabletopDone = false;
          airStunt.wasOnRoof = jumpStartedOnRoof || lastRoofFloorY > lastBaseFloorY + 2.5;
        }
      }

      // Turbo bike-lane boost pad check
      if (boostPadCooldown <= 0) {
        const padHit = toys?.checkBoostPad?.(x, z);
        if (padHit) {
          boostPadTimer = 2.2;
          boostPadCooldown = 0.35;
          const spdNow = Math.hypot(vx, vz);
          const dirX = spdNow > 0.5 ? vx / spdNow : -Math.sin(yaw);
          const dirZ = spdNow > 0.5 ? vz / spdNow : -Math.cos(yaw);
          const baseRef = isBiking ? getActiveBikeBaseSpeed() : TUNING.sprintSpeed;
          const surgedSpd = Math.min(62, Math.max(spdNow + 10.0, baseRef + 16.0));
          vx = dirX * surgedSpd;
          vz = dirZ * surgedSpd;
          engine?.addShake?.(0.32, 0.24);
          spawnBurst(x, y + 0.35, z, 14, [0x00e5ff, P.aggieGold, 0xffffff], [3.2, 7.5], [1.5, 4.5], [0.55, 1.0], [0.28, 0.55]);
          const padName = (typeof padHit === 'string' ? padHit : padHit?.padName || padHit?.name || padHit?.pad?.name) || 'Turbo Boost Pad';
          bus.emit('toy:boost', { padName });
        }
      }

      // Golden Aggie Token magnet pickup
      const tokenRes = toys?.collectTokensNear?.(x, y, z, isBiking ? 3.8 : 2.6);
      const collectedNow =
        typeof tokenRes === 'number'
          ? tokenRes
          : Array.isArray(tokenRes)
            ? tokenRes.length
            : (tokenRes?.collectedCount ?? tokenRes?.collected ?? tokenRes?.count ?? 0);
      if (collectedNow > 0) {
        tokensCollected += collectedNow;
        spawnBurst(x, y + 1.0, z, 10, [P.aggieGold, 0xfff3a0, 0xffffff], [2.0, 5.2], [1.5, 4.0], [0.42, 0.82], [0.28, 0.5]);
        const spdNow = Math.hypot(vx, vz);
        if (spdNow > 1.0) {
          const kickScale = Math.min(60, spdNow + 2.4) / spdNow;
          vx *= kickScale;
          vz *= kickScale;
        }
      }
    }

    // Vertical physics + terrain height + Arboretum water check + Unitrans roof + 3D building roof surface
    const prevY = y;
    groundY = sampleGround(x, z);
    isInWater = checkWater(x, z, groundY);
    const waterSurfaceY = Number.isFinite(terrain?.waterLevel) ? terrain.waterLevel : -1.6;
    const baseFloorY = isInWater ? Math.max(groundY, waterSurfaceY - 0.75) : groundY;
    const roofFloorY = getColliderRoofFloorY(x, z, prevY, frameCols);
    let floorY = roofFloorY > baseFloorY ? roofFloorY : baseFloorY;
    if (busRoofY !== null && busRoofY > floorY) floorY = busRoofY;
    const wasAirborne = !isGrounded;
    const prevGroundedOnRoof = isGrounded && lastRoofFloorY > lastBaseFloorY + 2.5;
    lastFloorY = floorY;
    lastRoofFloorY = roofFloorY;
    lastBaseFloorY = baseFloorY;
    const groundSnapTol = (busRoofY !== null || roofFloorY > baseFloorY) ? 0.28 : 0.02;

    if (!isGrounded || y > floorY + groundSnapTol) {
      if (!wasAirborne) {
        jumpStartedOnRoof = prevGroundedOnRoof || roofFloorY > baseFloorY + 2.5;
      }
      if (!isGrounded && !blocked && !isBusted && ragdollTimer <= 0 && keys.has('Space') && hopChargeTimer > 0 && vy > 0) {
        vy += 14 * (isBiking ? bikeSpec.stuntPop : 1) * dt;
        hopChargeTimer = Math.max(0, hopChargeTimer - dt);
      } else {
        hopChargeTimer = 0;
      }

      vy -= TUNING.gravity * dt;
      y += vy * dt;

      const clearanceH = isBiking ? 1.95 : 1.8;
      const ceilY = getColliderCeilingY(x, z, prevY, clearanceH, frameCols);
      if (Number.isFinite(ceilY) && y + clearanceH > ceilY) {
        y = Math.max(floorY, ceilY - clearanceH);
        if (vy > 0) vy = 0;
      }

      // Track natural hops, midair spins/flips & articulated tricks while airborne
      if (y > floorY) {
        if (!airStunt.active && !isBusted && ragdollTimer <= 0 && (y - floorY) > 0.36) {
          airStunt.active = true;
          airStunt.airTime = 0.15;
          airStunt.spinRad = 0;
          airStunt.flipRad = 0;
          airStunt.rampName = null;
          airStunt.startX = jumpStartX;
          airStunt.startZ = jumpStartZ;
          airStunt.isRamp = false;
          airStunt.lipPop = false;
          airStunt.barspinCount = 0;
          airStunt.tailwhipCount = 0;
          airStunt.supermanDone = false;
          airStunt.tabletopDone = false;
          airStunt.wasOnRoof = jumpStartedOnRoof || prevGroundedOnRoof || roofFloorY > baseFloorY + 2.5;
        }
        if (airStunt.active && roofFloorY > baseFloorY + 2.5) {
          airStunt.wasOnRoof = true;
        }
        if (airStunt.active && !isBusted && ragdollTimer <= 0) {
          airStunt.airTime += dt;
          if (!blocked) {
            const trickMult = isBiking ? (0.85 + 0.15 * bikeSpec.stuntPop) : 1;
            let spinInput = 0;
            if (keys.has('KeyA') || keys.has('ArrowLeft')) spinInput += 1;
            if (keys.has('KeyD') || keys.has('ArrowRight')) spinInput -= 1;
            if (spinInput === 0 && Math.abs(virtualDx) > 0.25) spinInput = -virtualDx;
            airStunt.spinRad += spinInput * 6.8 * trickMult * dt;

            let flipInput = 0;
            if (keys.has('KeyS') || keys.has('ArrowDown')) flipInput = 1;
            else if (keys.has('KeyW') || keys.has('ArrowUp')) flipInput = -1;
            airStunt.flipRad += flipInput * 6.4 * trickMult * dt;
          }
        }
        const airClear = (y - floorY) > 0.14;
        const supermanHeld = !blocked && !isBusted && ragdollTimer <= 0 && airClear && (keys.has('KeyV') || supermanTouchDown || supermanPulseTimer > 0);
        const tabletopHeld = !blocked && !isBusted && ragdollTimer <= 0 && airClear && (keys.has('KeyX') || tabletopTouchDown || tabletopPulseTimer > 0);
        if (supermanHeld) {
          ensureAirStuntActive(0.14);
          supermanHold = Math.min(1, supermanHold + dt * 7.5);
          supermanHoldTime += dt;
          if (supermanHoldTime >= 0.15) airStunt.supermanDone = true;
        } else {
          supermanHold = Math.max(0, supermanHold - dt * 9.0);
        }
        if (tabletopHeld) {
          ensureAirStuntActive(0.14);
          tabletopHold = Math.min(1, tabletopHold + dt * 7.5);
          tabletopHoldTime += dt;
          if (tabletopHoldTime >= 0.15) airStunt.tabletopDone = true;
        } else {
          tabletopHold = Math.max(0, tabletopHold - dt * 9.0);
        }
      }

      if (y <= floorY) {
        y = floorY;
        vy = 0;
        isGrounded = true;
        hopChargeTimer = 0;
        jumpStartedOnRoof = false;
        if (launch) {
          const km = Math.hypot(x - launch.x, z - launch.z) / 1000;
          launch = null;
          vx *= 0.15;
          vz *= 0.15;
          ragdollTimer = 1.4;
          engine?.addShake?.(1.2, 0.8);
          bus.emit('toast', { text: `You flew ${km.toFixed(2)} km. The herd thanks you for your cooperation. 🐄`, tone: 'bad' });
        }
      }
    } else {
      y = floorY;
      vy = 0;
      isGrounded = true;
      hopChargeTimer = 0;
      jumpStartedOnRoof = false;
    }

    if (isGrounded || isBusted || ragdollTimer > 0) {
      supermanHold = Math.max(0, supermanHold - dt * 12);
      supermanHoldTime = 0;
      supermanPulseTimer = 0;
      supermanTouchDown = false;
      tabletopHold = Math.max(0, tabletopHold - dt * 12);
      tabletopHoldTime = 0;
      tabletopPulseTimer = 0;
      tabletopTouchDown = false;
    }

    // Landing stunt scoring, bail check, gaps & combo linking!
    if (wasAirborne && isGrounded) {
      const flipErr = Math.abs(wrapAngle(airStunt.flipRad));
      if (airStunt.active && !isBusted && ragdollTimer <= 0 && Math.abs(airStunt.flipRad) > 1.2 && flipErr >= 1.48 && !godModeActive) {
        failCombo('Missed the flip rotation!');
        triggerRagdoll(0, 0, 'Missed the flip rotation! 🚲💥');
        resetAirStunt();
      } else {
        const hasStyleOrSpin =
          airStunt.barspinCount > 0 ||
          airStunt.tailwhipCount > 0 ||
          airStunt.supermanDone ||
          airStunt.tabletopDone ||
          airStunt.lipPop ||
          Math.abs(airStunt.spinRad) > 1.2 ||
          Math.abs(airStunt.flipRad) > 1.2;
        if (airStunt.active && (airStunt.airTime > 0.45 || hasStyleOrSpin) && !isBusted && ragdollTimer <= 0) {
          const dist = Math.hypot(x - airStunt.startX, z - airStunt.startZ);
          const halfSpins = Math.floor((Math.abs(airStunt.spinRad) + 0.35) / Math.PI);
          const spins = Math.floor(halfSpins / 2);
          const frontFlips = airStunt.flipRad < -0.5 ? Math.floor((Math.abs(airStunt.flipRad) + 0.38) / (Math.PI * 2)) : 0;
          const backFlips = airStunt.flipRad > 0.5 ? Math.floor((Math.abs(airStunt.flipRad) + 0.38) / (Math.PI * 2)) : 0;
          const flips = frontFlips + backFlips;

          const trickParts = [];
          const styleParts = [];
          const gapParts = [];
          let consumedSpin = false;
          let consumedFrontflip = false;
          let consumedBackflip = false;
          let consumedBarspin = false;
          let consumedTailwhip = false;
          let signatureBonus = 0;

          if (backFlips >= 1 && halfSpins === 1) {
            trickParts.push('FLAIR');
            consumedBackflip = true;
            consumedSpin = true;
            signatureBonus += 150;
          } else if (frontFlips >= 1 && halfSpins >= 2) {
            trickParts.push('MISTY FLIP');
            consumedFrontflip = true;
            consumedSpin = true;
            signatureBonus += 150;
          } else if (backFlips >= 1 && halfSpins >= 2) {
            trickParts.push(`${halfSpins * 180}° CORKSCREW`);
            consumedBackflip = true;
            consumedSpin = true;
            signatureBonus += 150;
          } else if (backFlips >= 1 && isBiking && airStunt.tailwhipCount >= 1) {
            trickParts.push('FLIPWHIP');
            consumedBackflip = true;
            consumedTailwhip = true;
            signatureBonus += 150;
          } else if (isBiking && halfSpins >= 2 && airStunt.tailwhipCount >= 1) {
            trickParts.push(`${halfSpins * 180}° TAILWHIP`);
            consumedSpin = true;
            consumedTailwhip = true;
            signatureBonus += 150;
          } else if (isBiking && halfSpins >= 2 && airStunt.barspinCount >= 1) {
            trickParts.push('TRUCKDRIVER');
            consumedSpin = true;
            consumedBarspin = true;
            signatureBonus += 150;
          }

          if (!consumedBackflip && backFlips >= 1 && isBiking && airStunt.tailwhipCount >= 1) {
            trickParts.push('FLIPWHIP');
            consumedBackflip = true;
            consumedTailwhip = true;
            signatureBonus += 150;
          }

          if (!consumedSpin && halfSpins > 0) {
            const spinName =
              halfSpins === 1 ? '180° HALF-CAB' :
              halfSpins === 2 ? '360° AGGIE SPIN' :
              halfSpins === 3 ? '540° RODEO' :
              halfSpins === 4 ? '720° SILO TORNADO' :
              halfSpins === 5 ? '900° LEGEND' :
              halfSpins === 6 ? '1080° DEATH STAR ORBIT' :
              `${halfSpins * 180}° DEATH STAR ORBIT`;
            trickParts.push(spinName);
          }
          if (!consumedFrontflip && frontFlips > 0) {
            trickParts.push(frontFlips > 1 ? `${frontFlips}x FRONTFLIP` : 'FRONTFLIP');
          }
          if (!consumedBackflip && backFlips > 0) {
            trickParts.push(backFlips > 1 ? `${backFlips}x BACKFLIP` : 'BACKFLIP');
          }

          if (!consumedBarspin && airStunt.barspinCount > 0) {
            styleParts.push(
              !isBiking
                ? 'STARGAZER SPREAD'
                : airStunt.barspinCount >= 2
                  ? (airStunt.barspinCount > 2 ? `${airStunt.barspinCount}x BARSPIN` : 'DOUBLE BARSPIN')
                  : 'BARSPIN'
            );
          }
          if (!consumedTailwhip && airStunt.tailwhipCount > 0) {
            styleParts.push(
              !isBiking
                ? 'TUCK KNEE GRAB'
                : airStunt.tailwhipCount >= 2
                  ? (airStunt.tailwhipCount > 2 ? `${airStunt.tailwhipCount}x TAILWHIP` : 'DOUBLE TAILWHIP')
                  : 'TAILWHIP'
            );
          }
          if (airStunt.supermanDone) {
            styleParts.push(isBiking ? 'SUPERMAN SEATGRAB' : 'BOOKHEAD DIVE');
          }
          if (airStunt.tabletopDone) {
            styleParts.push(isBiking ? 'NO-HANDER TABLETOP' : 'HEELCLICKER');
          }
          if (airStunt.lipPop) {
            styleParts.push('LIP POP');
          }

          let gapPoints = 0;
          if (busRoofY !== null) {
            gapParts.push('UNITRANS ROOF TRANSFER');
            gapPoints += 500;
          }
          if ((roofFloorY > baseFloorY + 2.5 || airStunt.wasOnRoof) && dist > 4) {
            gapParts.push('ROOFTOP GAP');
            gapPoints += 400;
          }

          const allTrickNames = [...trickParts, ...styleParts, ...gapParts];
          const grade =
            flipErr < 0.36 && (halfSpins > 0 || flips > 0 || styleParts.length > 0)
              ? 'PERFECT'
              : flipErr > 0.95
                ? 'SKETCHY'
                : 'CLEAN';
          const gradeMult = grade === 'PERFECT' ? 1.25 : grade === 'SKETCHY' ? 0.8 : 1.0;

          const baseTitle = airStunt.rampName
            ? (allTrickNames.length > 0
                ? `${airStunt.rampName.toUpperCase()}: ${allTrickNames.join(' + ')}!`
                : `${airStunt.rampName.toUpperCase()} ${dist >= 32 ? 'MEGA JUMP!' : 'STUNT!'}`)
            : allTrickNames.length > 0
              ? `${allTrickNames.join(' + ')}!`
              : 'BIG AIR!';
          const subtitleParts = [];
          if (grade !== 'CLEAN') subtitleParts.push(grade);
          if (allTrickNames.length > 0 && airStunt.rampName) subtitleParts.push(allTrickNames.join(' + '));
          subtitleParts.push(`${Math.round(dist)}m`);
          if (airStunt.airTime >= 0.8) subtitleParts.push(`${airStunt.airTime.toFixed(1)}s AIR`);
          const subtitle = subtitleParts.join(' • ');

          const rawPoints =
            dist * 5 +
            airStunt.airTime * 60 +
            halfSpins * 150 +
            flips * 320 +
            airStunt.barspinCount * 160 +
            airStunt.tailwhipCount * 220 +
            (airStunt.supermanDone ? 240 : 0) +
            (airStunt.tabletopDone ? 220 : 0) +
            (airStunt.lipPop ? 200 : 0) +
            (airStunt.isRamp ? 100 : 0) +
            signatureBonus +
            gapPoints;
          const gradedPoints = Math.round(rawPoints * gradeMult);
          const chainLabel = allTrickNames.length > 0 ? allTrickNames.join(' + ') : (airStunt.rampName ? `${airStunt.rampName.toUpperCase()} JUMP` : 'BIG AIR');
          const comboRes = addComboEntry(gradedPoints, allTrickNames, chainLabel, grade);

          if (grade === 'PERFECT') {
            const curSpd = Math.hypot(vx, vz);
            const dirX = curSpd > 0.3 ? vx / curSpd : -Math.sin(yaw);
            const dirZ = curSpd > 0.3 ? vz / curSpd : -Math.cos(yaw);
            const nextSpd = Math.min(64, curSpd + 4.5);
            vx = dirX * nextSpd;
            vz = dirZ * nextSpd;
          }

          engine?.addShake?.(grade === 'PERFECT' ? 0.45 : 0.38, 0.22);
          spawnBurst(
            x,
            y + 0.18,
            z,
            grade === 'PERFECT' ? 18 : 14,
            [P.aggieGold, 0xffe66d, 0xd8cbb0],
            [3.2, 6.2],
            [0.8, 2.4],
            [0.5, 0.95],
            [0.32, 0.58],
            true
          );
          bus.emit('stunt:trick', {
            title: baseTitle,
            subtitle,
            points: comboRes.points,
            spins,
            flips,
            distance: Math.round(dist),
            airTime: Number(airStunt.airTime.toFixed(1)),
            grade,
            comboMult: comboRes.comboMult,
            comboTotal: comboRes.comboTotal,
            tricks: allTrickNames,
            x,
            z,
          });
        }
        resetAirStunt();
      }
    }

    // Ground Balance Combo Linkers (KeyC = Manual / Wheelie, KeyV = Nose-Manual / Stoppie)
    const speed = Math.hypot(vx, vz);
    const wantManual = !blocked && isGrounded && isBiking && speed > 2.8 && !isPowerDrifting && !isBusted && ragdollTimer <= 0;
    /** @type {'none' | 'manual' | 'nose'} */
    const nextManual = wantManual
      ? ((keys.has('KeyC') || touchManualDown || touchManualTimer > 0) ? 'manual' : keys.has('KeyV') ? 'nose' : 'none')
      : 'none';
    if (nextManual !== manualMode) {
      manualMode = nextManual;
      manualTime = 0;
      manualAwardedInLink = false;
    }
    if (manualMode !== 'none') {
      manualTime += dt;
      if (comboActive) comboTimer = Math.max(comboTimer, 2.4);
      if (manualTime >= 0.45 && !manualAwardedInLink) {
        manualAwardedInLink = true;
        const manualTitle = manualMode === 'nose' ? 'NOSE MANUAL' : 'MANUAL';
        const comboRes = addComboEntry(120, [manualTitle], manualTitle, 'CLEAN');
        bus.emit('stunt:trick', {
          title: `${manualTitle}!`,
          subtitle: 'BALANCE LINK',
          points: comboRes.points,
          grade: 'CLEAN',
          comboMult: comboRes.comboMult,
          comboTotal: comboRes.comboTotal,
          tricks: [manualTitle],
          x,
          z,
        });
      }
    }

    // Live combo timer decay & clean banking
    if (comboActive) {
      if (isGrounded && manualMode === 'none' && !isPowerDrifting) {
        comboTimer = Math.max(0, comboTimer - dt);
        comboEmitTimer += dt;
        if (comboTimer <= 0) {
          bankCombo();
        } else if (comboEmitTimer >= 0.08) {
          comboEmitTimer = 0;
          emitComboState(false);
        }
      } else {
        comboEmitTimer += dt;
        if (comboEmitTimer >= 0.1) {
          comboEmitTimer = 0;
          emitComboState(false);
        }
      }
    }

    // Advance walk/pedal animation phase & feed speed ratio into camera FOV/juice
    animPhase += dt * (2.5 + speed * 1.45);
    engine?.setSpeedRatio?.(Math.min(1.4, speed / TUNING.rustyBikeSpeed));

    updateVisuals(dt, speed, steerVisual, Math.max(0, y - floorY));

    // Emit canonical player:move every frame
    bus.emit('player:move', {
      x,
      y,
      z,
      yaw,
      isBiking,
      carryingRegisterId,
      heatStars,
    });
  }

  function getState() {
    return {
      x,
      y,
      z,
      vx,
      vz,
      yaw,
      speed: Math.hypot(vx, vz),
      isBiking,
      hasCargoEbike,
      nitroActive,
      nitroSecondsLeft,
      carryingRegisterId,
      heatStars,
      ridingTrain: Boolean(ride && !ride.trip),
      ridingBus: Boolean(ride?.trip),
      isRagdolling: ragdollTimer > 0,
      isDrifting,
      isInWater,
      caffeineSecondsLeft: Math.max(Math.ceil(caffeineTimer), Math.ceil(crimeCaffeineSecondsLeft)),
      methaneSecondsLeft: Math.ceil(methaneTimer),
      driftCharge,
      driftTier,
      isAirborne: !isGrounded,
      boostPadTimer,
      driftBoostTimer,
      tokensCollected,
      lightsOn,
      equippedBike: equippedBikeId,
    };
  }

  function dispose() {
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    }
    for (const off of unsubs) off();
    scene?.remove?.(visuals.root);
    scene?.remove?.(visuals.trailGroup);
    visuals.dispose();
  }

  // Place mesh cleanly at spawn & sync initial bike appearance immediately
  applyGarageVisuals();
  visuals.root.position.set(x, y, z);
  visuals.root.rotation.y = yaw;

  return {
    update,
    getState,
    setVirtualInput,
    toggleBike,
    toggleLights,
    ringBell,
    applyCaffeineBoost,
    applyMethaneBoost,
    applySpeedSurge,
    teleportTo,
    getMesh: () => visuals.root,
    dispose,
  };
}
