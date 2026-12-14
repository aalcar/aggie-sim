/**
 * Expressive low-poly Aggie student & mountable bike/e-bike 3D visual assembly,
 * garage customization sync, pooled particle trail emitter, and articulated trick animations.
 */
import * as THREE from 'three';
import { STYLE_GUIDE } from '../../contracts/STYLE_GUIDE.js';

const P = STYLE_GUIDE.palette;
const PARTICLE_POOL_SIZE = 48;
const PARTICLE_INIT_COLOR = new THREE.Color(0x00e5ff);
const particleMatrixScratch = new THREE.Matrix4();

function writeParticleMatrix(mesh, idx, x, y, z, scale) {
  const e = particleMatrixScratch.elements;
  e[0] = scale;
  e[1] = 0;
  e[2] = 0;
  e[3] = 0;
  e[4] = 0;
  e[5] = scale;
  e[6] = 0;
  e[7] = 0;
  e[8] = 0;
  e[9] = 0;
  e[10] = scale;
  e[11] = 0;
  e[12] = x;
  e[13] = y;
  e[14] = z;
  e[15] = 1;
  mesh.setMatrixAt(idx, particleMatrixScratch);
}
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** @type {Record<string, number>} */
export const BIKE_COLOR_HEX = Object.freeze({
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
  trophy_bronze: 0xcd7f32,
  trophy_sapphire: 0x0ea5e9,
  trophy_amethyst: 0xc026d3,
  trophy_champion: 0xffe066,
});

/** @type {Record<string, number>} */
export const HOODIE_COLOR_HEX = Object.freeze({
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
export function resolveColorHex(val, map, fallback) {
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
export function isCowColor(val) {
  const raw = typeof val === 'object' && val !== null ? (val.id ?? val.name ?? val.color) : val;
  if (typeof raw !== 'string') return false;
  const norm = raw.trim().toLowerCase().replace(/[-\s]+/g, '_');
  return norm === 'cow' || norm === 'cow_print' || norm === 'dairy' || norm === 'tercero_cow';
}

export function buildPlayerVisuals() {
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

  const stripe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.08, 0.275)), matGold);
  stripe.position.set(0, 1.12, 0);
  characterGroup.add(stripe);

  const hood = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.14, 0.18)), matHoodie);
  hood.position.set(0, 1.33, 0.08);
  characterGroup.add(hood);

  const backpack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.34, 0.42, 0.18)), matGold);
  backpack.position.set(0, 1.08, 0.2);
  backpack.castShadow = true;
  characterGroup.add(backpack);

  const packPocket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.16, 0.06)), matHoodie);
  packPocket.position.set(0, 0.98, 0.3);
  characterGroup.add(packPocket);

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

  const tubeGeo = trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 1, 7));
  function addTube(parent, ax, ay, az, bx, by, bz, mat = matBikeFrame, radiusScale = 1) {
    const dx = bx - ax;
    const dy = by - ay;
    const dz = bz - az;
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

  addTube(bikeGroup, 0, 0.34, 0.05, 0, 0.86, 0.22);
  addTube(bikeGroup, 0, 0.82, 0.21, 0, 0.88, -0.42);
  addTube(bikeGroup, 0, 0.34, 0.05, 0, 0.82, -0.43);
  addTube(bikeGroup, 0, 0.34, 0.05, 0, 0.36, 0.58, matBikeFrame, 0.85);
  addTube(bikeGroup, 0, 0.82, 0.21, 0, 0.36, 0.58, matBikeFrame, 0.8);
  addTube(bikeGroup, 0, 0.98, -0.44, 0, 0.36, -0.62, matBikeFrame, 1.05);

  const saddle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.06, 0.28)), matDark);
  saddle.position.set(0, 0.92, 0.24);
  bikeGroup.add(saddle);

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

  const headlightLight = new THREE.PointLight(0xfff3cc, 0, 32, 1.5);
  headlightLight.position.set(0, 1.25, -7.5);
  headlightLight.visible = false;
  bikeGroup.add(headlightLight);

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

  // ---- Cow Print Spots Group ----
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

  const accCowbellGroup = new THREE.Group();
  accCowbellGroup.visible = false;
  accCowbellGroup.position.set(-0.14, -0.05, -0.06);
  const cowbellBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.052, 0.11, 4)), matGold);
  cowbellBody.rotation.y = Math.PI * 0.25;
  const cowbellClapper = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.018, 6, 6)), matDark);
  cowbellClapper.position.set(0, -0.06, 0);
  accCowbellGroup.add(cowbellBody, cowbellClapper);
  handlebarGroup.add(accCowbellGroup);

  const crankGroup = new THREE.Group();
  crankGroup.position.set(0, 0.34, 0.05);
  bikeGroup.add(crankGroup);
  const pedalBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.34, 0.03, 0.04)), matMetal);
  crankGroup.add(pedalBar);

  // ---- Cargo E-Bike Upgrade Group ----
  const ebikeUpgradeGroup = new THREE.Group();
  ebikeUpgradeGroup.visible = false;
  bikeGroup.add(ebikeUpgradeGroup);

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

  addTube(ebikeUpgradeGroup, -0.18, 0.76, 0.72, -0.06, 0.38, 0.58, matGold, 0.9);
  addTube(ebikeUpgradeGroup, 0.18, 0.76, 0.72, 0.06, 0.38, 0.58, matGold, 0.9);

  const batteryPack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.16, 0.38)), matBattery);
  batteryPack.position.set(0, 0.58, -0.18);
  batteryPack.rotation.x = 0.72;
  ebikeUpgradeGroup.add(batteryPack);

  const rearCell = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.12, 0.22)), matBattery);
  rearCell.position.set(0, 0.71, 0.78);
  ebikeUpgradeGroup.add(rearCell);

  const fairing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.22, 0.12)), matGold);
  fairing.position.set(0, 0.92, -0.56);
  const headlight = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.08, 0.05)), matHeadlight);
  headlight.position.set(0, 0.94, -0.63);
  ebikeUpgradeGroup.add(fairing);
  const rearLamp = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.19, 0.085, 0.06)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xff263c, emissive: 0xff0612, emissiveIntensity: 2 })),
  );
  rearLamp.position.set(0, 0.77, 0.94);
  addTube(bikeGroup, 0, 0.78, 0.23, 0, 0.77, 0.94, matBikeFrame, 0.65);
  bikeGroup.add(headlight, rearLamp);
  rearLamp.name = 'Bike tail light';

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

  // ---- Instanced Particle Trail Pool (1 draw call for all 48 particles) ----
  const trailGroup = new THREE.Group();
  trailGroup.name = 'AggiePlayerTrail';
  const particleGeo = trackGeo(new THREE.IcosahedronGeometry(0.18, 0));
  const particleMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  }));
  const particleMesh = new THREE.InstancedMesh(particleGeo, particleMat, PARTICLE_POOL_SIZE);
  particleMesh.name = 'AggiePlayerTrailInstanced';
  particleMesh.frustumCulled = false;
  particleMesh.visible = false;
  disposables.push(particleMesh);
  trailGroup.add(particleMesh);

  /** @type {Array<{ x: number, y: number, z: number, vx: number, vy: number, vz: number, color: any, life: number, maxLife: number, baseScale: number }>} */
  const particles = [];
  for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
    writeParticleMatrix(particleMesh, i, 0, -9999, 0, 0);
    particleMesh.setColorAt(i, PARTICLE_INIT_COLOR);
    particles.push({
      x: 0,
      y: -9999,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      color: PARTICLE_INIT_COLOR.clone(),
      life: 0,
      maxLife: 0.4,
      baseScale: 1,
    });
  }
  particleMesh.instanceMatrix.needsUpdate = true;
  if (particleMesh.instanceColor) particleMesh.instanceColor.needsUpdate = true;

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
    particleMesh,
    particles,
    matHoodie,
    matGold,
    matMetal,
    matBikeFrame,
    matBattery,
    matHeadlightLens,
    matTaillight,
    matUnderglow,
    matUnderglowHalo,
    underglowMode: /** @type {'solid' | 'prismatic'} */ ('solid'),
    dispose() {
      for (const d of disposables) d.dispose?.();
    },
  };
}

/**
 * Sync equipped bike frame style, paint color, hoodie color, and 3D accessories onto the player visuals.
 * @param {ReturnType<typeof buildPlayerVisuals>} visuals
 * @param {{ hasGarageOverride: boolean, frameStyle: string, hasCargoEbike: boolean, nitroActive: boolean, accessoryId: string, bikeColorVal: any, hoodieColorVal: any, underglowColor?: string, underglowHex?: number }} cfg
 */
export function syncGarageVisuals(visuals, cfg) {
  const style = cfg.hasGarageOverride ? cfg.frameStyle : (cfg.hasCargoEbike ? 'cargo' : 'rusty');
  const showCargo = style === 'cargo' || cfg.hasCargoEbike || cfg.nitroActive;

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

  const acc = cfg.accessoryId;
  const hasCrate = acc === 'crate' || acc === 'milk_crate';
  const hasUnderglow = acc === 'underglow' || acc === 'neon';
  const hasCowbell = acc === 'cowbell' || acc === 'bell';
  const hasCrown = acc === 'crown' || acc === 'picnic_crown';

  visuals.accCrateGroup.visible = hasCrate;
  visuals.accUnderglowGroup.visible = hasUnderglow;
  visuals.underglowMode = cfg.underglowColor === 'prismatic' ? 'prismatic' : 'solid';
  if (cfg.underglowColor !== 'prismatic') {
    const ugHex = Number.isFinite(cfg.underglowHex) ? /** @type {number} */ (cfg.underglowHex) : 0x00e5ff;
    visuals.matUnderglow.color.setHex(ugHex);
    visuals.matUnderglow.emissive?.setHex(ugHex);
    visuals.matUnderglowHalo.color.setHex(ugHex);
  }
  visuals.accCowbellGroup.visible = hasCowbell;
  visuals.accCrownGroup.visible = hasCrown;
  visuals.basket.visible = !showCargo && !hasCrate && style === 'rusty';

  const cowPaint = isCowColor(cfg.bikeColorVal);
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
  const frameHex = cowPaint ? 0xf7f5ef : resolveColorHex(cfg.bikeColorVal, BIKE_COLOR_HEX, defaultFrameHex);
  visuals.matBikeFrame.color.setHex(frameHex);
  visuals.matBikeFrame.roughness = style === 'rusty' && !cfg.bikeColorVal ? 0.82 : 0.34;
  visuals.matBikeFrame.metalness = style === 'cruiser' ? 0.65 : (style === 'rusty' && !cfg.bikeColorVal ? 0.25 : 0.5);
  visuals.cowSpotsGroup.visible = cowPaint;

  const hoodieHex = resolveColorHex(cfg.hoodieColorVal, HOODIE_COLOR_HEX, P.aggieNavy);
  visuals.matHoodie.color.setHex(hoodieHex);
}

/**
 * Pooled world-space particle emitter for bike trails, drift sparks, trick bursts, and caffeine shimmer.
 * @param {ReturnType<typeof buildPlayerVisuals>} visuals
 */
export function createParticleEmitter(visuals) {
  let particleCursor = 0;
  let liveParticleCount = 0;

  function spawnParticle(px, py, pz, pvx, pvy, pvz, colorHex, scale, maxLife) {
    const idx = particleCursor;
    const p = visuals.particles[idx];
    particleCursor = (idx + 1) % visuals.particles.length;
    if (p.life <= 0) liveParticleCount += 1;
    p.x = px;
    p.y = py;
    p.z = pz;
    p.vx = pvx;
    p.vy = pvy;
    p.vz = pvz;
    p.baseScale = scale;
    p.life = maxLife;
    p.maxLife = maxLife;
    p.color.setHex(colorHex);
    writeParticleMatrix(visuals.particleMesh, idx, px, py, pz, scale);
    visuals.particleMesh.setColorAt(idx, p.color);
    visuals.particleMesh.instanceMatrix.needsUpdate = true;
    if (visuals.particleMesh.instanceColor) visuals.particleMesh.instanceColor.needsUpdate = true;
    visuals.particleMesh.visible = true;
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

  function stepParticles(dt) {
    if (liveParticleCount <= 0) {
      if (visuals.particleMesh.visible) visuals.particleMesh.visible = false;
      return;
    }
    for (let i = 0; i < visuals.particles.length; i++) {
      const p = visuals.particles[i];
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) {
        writeParticleMatrix(visuals.particleMesh, i, 0, -9999, 0, 0);
        liveParticleCount = Math.max(0, liveParticleCount - 1);
        continue;
      }
      const ratio = p.life / p.maxLife;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      writeParticleMatrix(visuals.particleMesh, i, p.x, p.y, p.z, p.baseScale * ratio * (0.35 + ratio * 0.9));
    }
    visuals.particleMesh.instanceMatrix.needsUpdate = true;
    visuals.particleMesh.visible = liveParticleCount > 0;
  }

  return { spawnParticle, spawnBurst, stepParticles };
}

/**
 * Animate player root transform, stunt pivots, rider limbs, bike wheels/tricks, lights, and particle trails.
 * Mutates `poseState` in place for zero per-frame allocations.
 * @param {ReturnType<typeof buildPlayerVisuals>} visuals
 * @param {ReturnType<typeof createParticleEmitter>} emitter
 * @param {any} params
 * @param {any} pose
 */
export function updatePlayerVisuals(visuals, emitter, params, pose) {
  const {
    dt, x, y, z, yaw, speed, steerInput, heightAboveGround,
    isBiking, isGrounded, isDrifting, isPowerDrifting, driftTier, driftDir,
    nitroActive, lightsOn, carryingRegisterId, animPhase,
    airStunt, vy, ragdollTimer, ragdollSpinVelX, ragdollSpinVelZ,
    barspinAnim, tailwhipAnim, supermanHold, tabletopHold, manualMode, grindMode = 'none', grindSide = 1,
    methaneTimer, driftBoostTimer, boostPadTimer, surgeTimer, crimeCaffeineActive, caffeineTimer,
  } = params;

  visuals.bikeGroup.visible = isBiking;
  visuals.registerGroup.visible = carryingRegisterId !== null;

  visuals.matBattery.emissiveIntensity = nitroActive ? (1.4 + Math.sin(animPhase * 3.0) * 0.6) : 0.9;
  if (visuals.accUnderglowGroup.visible) {
    if (visuals.underglowMode === 'prismatic') {
      const hue = (animPhase * 0.18) % 1;
      visuals.matUnderglow.color.setHSL(hue, 0.95, 0.58);
      visuals.matUnderglow.emissive?.setHSL(hue, 0.95, 0.58);
      visuals.matUnderglowHalo.color.setHSL(hue, 0.95, 0.58);
    }
    visuals.matUnderglow.emissiveIntensity = 1.45 + Math.sin(animPhase * 2.4) * 0.45;
  }

  const beamActive = lightsOn && isBiking;
  visuals.headlightBeam.visible = beamActive;
  visuals.headlightLight.visible = beamActive;
  visuals.headlightLight.intensity = beamActive ? 3.2 : 0;
  visuals.matHeadlightLens.emissiveIntensity = beamActive ? 2.6 : 0.15;
  visuals.matTaillight.emissiveIntensity = beamActive ? 2.8 : 0.15;
  visuals.taillightGlow.visible = beamActive;

  visuals.root.position.set(x, y, z);
  visuals.root.rotation.y = yaw;

  pose.mountBounce = Math.max(0, pose.mountBounce - dt * 1.1);

  if (!isGrounded && airStunt.active && ragdollTimer <= 0) {
    const TWO_PI = Math.PI * 2;
    const approachingGround = vy < 0 && heightAboveGround < 2.2;
    const targetRoll = (Math.abs(airStunt.spinRad) > 0.25 && Math.abs(airStunt.flipRad) > 0.25)
      ? clamp(Math.sin(airStunt.spinRad * 0.5) * clamp(Math.abs(airStunt.flipRad) * 0.45, 0, 0.85), -0.85, 0.85)
      : 0;
    if (approachingGround) {
      const levelSpin = Math.round(pose.visualSpin / TWO_PI) * TWO_PI;
      const levelFlip = Math.round(pose.visualFlip / TWO_PI) * TWO_PI;
      const levelAlpha = Math.min(1, dt * 14);
      pose.visualSpin = lerp(pose.visualSpin, levelSpin, levelAlpha);
      pose.visualFlip = lerp(pose.visualFlip, levelFlip, levelAlpha);
      pose.visualRoll = lerp(pose.visualRoll, 0, levelAlpha);
    } else {
      const trackAlpha = Math.min(1, dt * 16);
      pose.visualSpin = lerp(pose.visualSpin, airStunt.spinRad, trackAlpha);
      pose.visualFlip = lerp(pose.visualFlip, airStunt.flipRad, trackAlpha);
      pose.visualRoll = lerp(pose.visualRoll, targetRoll, trackAlpha);
    }
    visuals.stuntPivot.rotation.set(pose.visualFlip, pose.visualSpin, pose.visualRoll);
  } else {
    pose.visualSpin = lerp(wrapAngle(pose.visualSpin), 0, Math.min(1, dt * 18));
    pose.visualFlip = lerp(wrapAngle(pose.visualFlip), 0, Math.min(1, dt * 18));
    pose.visualRoll = lerp(wrapAngle(pose.visualRoll), 0, Math.min(1, dt * 18));
    if (Math.abs(pose.visualSpin) < 0.004) pose.visualSpin = 0;
    if (Math.abs(pose.visualFlip) < 0.004) pose.visualFlip = 0;
    if (Math.abs(pose.visualRoll) < 0.004) pose.visualRoll = 0;
    visuals.stuntPivot.rotation.set(pose.visualFlip, pose.visualSpin, pose.visualRoll);
  }

  if (ragdollTimer > 0) {
    const recoverT = ragdollTimer < 0.22 ? 1 - ragdollTimer / 0.22 : 0;
    pose.ragdollAngleX += ragdollSpinVelX * dt * (1 - recoverT);
    pose.ragdollAngleZ += ragdollSpinVelZ * dt * (1 - recoverT);
    visuals.leanPivot.rotation.x = lerp(pose.ragdollAngleX, 0, recoverT);
    visuals.leanPivot.rotation.z = lerp(pose.ragdollAngleZ, 0, recoverT);
    visuals.leanPivot.position.y = -0.75 + (1 - recoverT) * 0.28;
  } else {
    const maxLean = isPowerDrifting ? 0.62 : 0.4;
    const leanGain = isPowerDrifting ? 1.45 : 1.0;
    const targetLean = isBiking ? clamp(steerInput * leanGain * clamp(speed / 12, 0.2, 1.15), -maxLean, maxLean) : 0;
    pose.currentLean = lerp(pose.currentLean, targetLean, Math.min(1, dt * (isPowerDrifting ? 13 : 10)));
    if (manualMode === 'manual' && isGrounded && isBiking) {
      pose.wheeliePitch = lerp(pose.wheeliePitch, 0.44 + Math.sin(animPhase * 2.1) * 0.045, Math.min(1, dt * 14));
    } else if (manualMode === 'nose' && isGrounded && isBiking) {
      pose.wheeliePitch = lerp(pose.wheeliePitch, -0.36 + Math.sin(animPhase * 2.3) * 0.035, Math.min(1, dt * 14));
    } else if (grindMode === 'feeble' && isBiking) {
      pose.wheeliePitch = lerp(pose.wheeliePitch, -0.09, Math.min(1, dt * 14));
    } else {
      pose.wheeliePitch = lerp(pose.wheeliePitch, 0, Math.min(1, dt * (isGrounded ? 10 : 2.2)));
    }
    const feebleLean = grindMode === 'feeble' && isBiking ? 0.16 * grindSide : 0;
    const grindChatter = grindMode !== 'none' && isBiking ? Math.sin(animPhase * 9.5) * 0.016 : 0;
    visuals.leanPivot.rotation.z = pose.currentLean + feebleLean + (isBiking ? tabletopHold * 0.92 : 0);
    visuals.leanPivot.rotation.x = pose.wheeliePitch;
    visuals.leanPivot.position.y = -0.75 + grindChatter + Math.sin(pose.mountBounce * Math.PI * 5) * pose.mountBounce * 0.4;
  }

  visuals.bikeGroup.position.set(0, 0, 0);
  visuals.bikeGroup.rotation.set(0, 0, 0);
  visuals.leftLeg.rotation.z = 0;
  visuals.rightLeg.rotation.z = 0;
  visuals.characterGroup.rotation.z = 0;

  if (isBiking) {
    visuals.characterGroup.position.set(0, 0.28, 0.14);
    visuals.characterGroup.rotation.x = -0.18;

    pose.wheelAngle -= (speed / 0.34) * dt;
    visuals.frontWheel.rotation.x = pose.wheelAngle;
    visuals.rearWheel.rotation.x = pose.wheelAngle;
    visuals.crankGroup.rotation.x = pose.wheelAngle * 0.7;

    const baseBarYaw = clamp(steerInput * 0.5, -0.45, 0.45);
    const barEase = barspinAnim > 0 ? barspinAnim * barspinAnim * (3 - 2 * barspinAnim) : 0;
    visuals.handlebarGroup.rotation.y = baseBarYaw + barEase * Math.PI * 2;

    if (tailwhipAnim > 0) {
      const whipEase = tailwhipAnim * tailwhipAnim * (3 - 2 * tailwhipAnim);
      const a = whipEase * Math.PI * 2;
      visuals.bikeGroup.rotation.y = a;
      visuals.bikeGroup.position.set(Math.sin(a) * 0.46, 0, -0.46 + Math.cos(a) * 0.46);
    } else if (grindMode === 'feeble') {
      visuals.bikeGroup.rotation.y = 0.24 * grindSide;
    }

    visuals.leftArm.rotation.x = -1.05;
    visuals.rightArm.rotation.x = -1.05;
    visuals.leftArm.rotation.z = 0.08;
    visuals.rightArm.rotation.z = -0.08;

    const pedalPhase = pose.wheelAngle * 0.7;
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
      visuals.characterGroup.position.set(0, lerp(0.28, 0.72, supermanHold), lerp(0.14, 0.78, supermanHold));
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
      visuals.characterGroup.position.set(0, lerp(walkBob, 0.55, supermanHold), lerp(0, 0.25, supermanHold));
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

  if (isPowerDrifting && isGrounded && isBiking) {
    pose.driftSparkAccum += dt * (28 + driftTier * 10);
    const sparkPalette =
      driftTier >= 3
        ? [P.aggieGold, 0xffe66d, 0xffffff]
        : driftTier === 2
          ? [0xff7b00, 0xffae00, 0xffe066]
          : driftTier === 1
            ? [0x00e5ff, 0x56f5ff, 0xffffff]
            : [0xfff0cc, 0xd8cbb0];
    const outSide = driftDir !== 0 ? driftDir : 1;
    while (pose.driftSparkAccum >= 1) {
      pose.driftSparkAccum -= 1;
      const cHex = sparkPalette[Math.floor(Math.random() * sparkPalette.length)];
      const sideKick = outSide * (1.8 + Math.random() * 2.4);
      emitter.spawnParticle(
        x - fx * 0.72 + (Math.random() - 0.5) * 0.16,
        y + 0.16 + Math.random() * 0.08,
        z - fz * 0.72 + (Math.random() - 0.5) * 0.16,
        -fx * (2.6 + Math.random() * 1.8) + rightX * sideKick,
        1.2 + Math.random() * 1.8,
        -fz * (2.6 + Math.random() * 1.8) + rightZ * sideKick,
        cHex,
        0.42 + driftTier * 0.16,
        0.26 + driftTier * 0.05,
      );
    }
  } else {
    pose.driftSparkAccum = 0;
  }

  if (manualMode !== 'none' && isGrounded && isBiking) {
    pose.manualSparkAccum += dt * 16;
    const isNose = manualMode === 'nose';
    const sparkZOff = isNose ? 0.62 : -0.72;
    while (pose.manualSparkAccum >= 1) {
      pose.manualSparkAccum -= 1;
      emitter.spawnParticle(
        x + fx * sparkZOff + (Math.random() - 0.5) * 0.14,
        y + 0.14 + Math.random() * 0.06,
        z + fz * sparkZOff + (Math.random() - 0.5) * 0.14,
        -fx * (1.8 + Math.random() * 1.4) + (Math.random() - 0.5) * 0.8,
        0.8 + Math.random() * 1.1,
        -fz * (1.8 + Math.random() * 1.4) + (Math.random() - 0.5) * 0.8,
        isNose ? (Math.random() > 0.4 ? 0x00e5ff : P.aggieGold) : (Math.random() > 0.35 ? P.aggieGold : 0xff9e00),
        0.34,
        0.22,
      );
    }
  } else {
    pose.manualSparkAccum = 0;
  }

  if (grindMode !== 'none' && isBiking) {
    pose.grindSparkAccum = (pose.grindSparkAccum || 0) + dt * 36;
    const sparkPalette = [P.aggieGold, 0xff7b00, 0xffe066, 0xffffff];
    while (pose.grindSparkAccum >= 1) {
      pose.grindSparkAccum -= 1;
      const frontAxle = Math.random() > 0.45 ? 0.56 : -0.56;
      const sideKick = (Math.random() - 0.5) * 3.4;
      const cHex = sparkPalette[Math.floor(Math.random() * sparkPalette.length)];
      emitter.spawnParticle(
        x + fx * frontAxle + (Math.random() - 0.5) * 0.12,
        y + 0.08 + Math.random() * 0.08,
        z + fz * frontAxle + (Math.random() - 0.5) * 0.12,
        -fx * (2.4 + Math.random() * 2.2) + rightX * sideKick,
        1.4 + Math.random() * 2.2,
        -fz * (2.4 + Math.random() * 2.2) + rightZ * sideKick,
        cHex,
        0.52,
        0.24,
      );
    }
  } else {
    pose.grindSparkAccum = 0;
  }

  const hasFlameTrail = (nitroActive || methaneTimer > 0 || driftBoostTimer > 0 || boostPadTimer > 0 || surgeTimer > 0) && speed > 1.2;
  if (hasFlameTrail) {
    pose.trailSpawnAccum += dt * 32;
    while (pose.trailSpawnAccum >= 1) {
      pose.trailSpawnAccum -= 1;
      const jitterX = (Math.random() - 0.5) * 0.24;
      const jitterZ = (Math.random() - 0.5) * 0.24;
      const isMethane = methaneTimer > 0;
      const isDriftTurbo = driftBoostTimer > 0 && !isMethane;
      const colorHex = isMethane
        ? (Math.random() > 0.4 ? 0x76ff03 : 0xd4ff00)
        : isDriftTurbo
          ? (Math.random() > 0.35 ? P.aggieGold : 0xff9e00)
          : (Math.random() > 0.45 ? 0x00e5ff : P.aggieGold);
      emitter.spawnParticle(
        x - fx * backOffset + jitterX,
        emitY + (Math.random() - 0.3) * 0.16,
        z - fz * backOffset + jitterZ,
        -fx * 2.2 + (Math.random() - 0.5) * 1.2,
        0.9 + Math.random() * 1.2,
        -fz * 2.2 + (Math.random() - 0.5) * 1.2,
        colorHex,
        isMethane ? 1.15 : 0.9,
        0.38,
      );
    }
  } else if (isDrifting && !isPowerDrifting && isGrounded) {
    pose.trailSpawnAccum += dt * 20;
    while (pose.trailSpawnAccum >= 1) {
      pose.trailSpawnAccum -= 1;
      emitter.spawnParticle(
        x - fx * 0.65 + (Math.random() - 0.5) * 0.22,
        y + 0.12,
        z - fz * 0.65 + (Math.random() - 0.5) * 0.22,
        (Math.random() - 0.5) * 1.5,
        0.6 + Math.random() * 0.7,
        (Math.random() - 0.5) * 1.5,
        0xd8cbb0,
        0.72,
        0.32,
      );
    }
  } else if ((crimeCaffeineActive || caffeineTimer > 0) && speed > 3.0) {
    pose.trailSpawnAccum += dt * 8;
    while (pose.trailSpawnAccum >= 1) {
      pose.trailSpawnAccum -= 1;
      emitter.spawnParticle(
        x + (Math.random() - 0.5) * 0.4,
        y + 0.6 + Math.random() * 0.5,
        z + (Math.random() - 0.5) * 0.4,
        0,
        1.4,
        0,
        P.aggieGold,
        0.42,
        0.35,
      );
    }
  } else {
    pose.trailSpawnAccum = 0;
  }

  emitter.stepParticles(dt);
}
