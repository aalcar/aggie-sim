import { wallDistance } from '../world/footprint.js';
/**
 * Aggie Simulator — 3D Player Controller (On-Foot + Mountable Bike + Cargo E-Bike)
 * Owns expressive low-poly Aggie student mesh, bike/e-bike visuals, carried cash register,
 * camera-relative WASD/Arrow/virtual joystick movement, carving/drift/bunny-hop/ragdoll physics,
 * AABB slide collisions, boosts, and DavisBus synchronization.
 */
import * as THREE from 'three';
import { STOPS, rideFrame } from '../world/rail.js';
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
  footRadius: 0.55,
  bikeRadius: 0.7,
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

function normalizeCollider(c) {
  if (!c) return null;
  if (Number.isFinite(c.minX) && Number.isFinite(c.maxX) && Number.isFinite(c.minZ) && Number.isFinite(c.maxZ)) {
    return { kind: 'aabb', minX: c.minX, maxX: c.maxX, minZ: c.minZ, maxZ: c.maxZ };
  }
  if (c.min && c.max && Number.isFinite(c.min.x) && Number.isFinite(c.max.x)) {
    return { kind: 'aabb', minX: c.min.x, maxX: c.max.x, minZ: c.min.z, maxZ: c.max.z };
  }
  if (Number.isFinite(c.x) && Number.isFinite(c.z)) {
    const hw = c.hw ?? c.halfW ?? (Number.isFinite(c.w) ? c.w * 0.5 : Number.isFinite(c.width) ? c.width * 0.5 : null);
    const hd = c.hd ?? c.halfD ?? (Number.isFinite(c.d) ? c.d * 0.5 : Number.isFinite(c.depth) ? c.depth * 0.5 : null);
    if (Number.isFinite(hw) && Number.isFinite(hd)) {
      return { kind: 'aabb', minX: c.x - hw, maxX: c.x + hw, minZ: c.z - hd, maxZ: c.z + hd };
    }
    if (Number.isFinite(c.radius) && c.radius > 0) {
      return { kind: 'circle', x: c.x, z: c.z, radius: c.radius };
    }
  }
  return null;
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

  function makeWheel(zPos) {
    const wheel = new THREE.Group();
    wheel.position.set(0, 0.36, zPos);
    const tire = new THREE.Mesh(tireGeo, matDark);
    tire.rotation.y = Math.PI * 0.5;
    tire.castShadow = true;
    const rim = new THREE.Mesh(rimGeo, matMetal);
    rim.rotation.y = Math.PI * 0.5;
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
    handlebarGroup,
    crankGroup,
    basket,
    registerGroup,
    trailGroup,
    particles,
    matBikeFrame,
    matBattery,
    dispose() {
      for (const d of disposables) d.dispose?.();
    },
  };
}

/**
 * @param {{ scene?: any, terrain?: any, engine?: any, getColliders?: (x: number, z: number, radius?: number) => any[], ambient?: any, toys?: any, bus?: any }} [options]
 */
export function createPlayerController({
  scene,
  terrain,
  engine,
  getColliders,
  ambient,
  toys = null,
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

  // Stunt Ramps, Airtime & Midair Tricks state
  const airStunt = {
    active: false,
    airTime: 0,
    spinRad: 0,
    flipRad: 0,
    rampName: /** @type {string | null} */ (null),
    startX: spawn.x,
    startZ: spawn.z,
    isRamp: false,
  };
  let visualSpin = 0;
  let visualFlip = 0;
  let jumpStartX = spawn.x;
  let jumpStartZ = spawn.z;
  let rampLaunchCooldown = 0;

  // Boost Pads, Tokens & Bell state
  let boostPadTimer = 0;
  let boostPadCooldown = 0;
  let tokensCollected = 0;
  let bellCooldown = 0;

  // Inputs
  const keys = new Set();
  let virtualDx = 0;
  let virtualDz = 0;

  // Scratch vectors (zero per-frame allocations)
  const camFwd = new THREE.Vector3();
  const camRight = new THREE.Vector3();

  function spawnParticle(px, py, pz, pvx, pvy, pvz, colorHex, scale, maxLife) {
    const p = visuals.particles[particleCursor];
    particleCursor = (particleCursor + 1) % visuals.particles.length;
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
      driftBoostMult = 1.18 + tier * 0.09;
      const fx = -Math.sin(yaw);
      const fz = -Math.cos(yaw);
      const curSpd = Math.hypot(vx, vz);
      const baseBike = hasCargoEbike ? TUNING.cargoEbikeSpeed : TUNING.rustyBikeSpeed;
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
      bus.emit('stunt:trick', {
        title: tier === 3 ? 'AGGIE GOLD TURBO!' : tier === 2 ? 'SUPER DRIFT BOOST!' : 'MINI-TURBO!',
        points: tier * 100,
        tier,
      });
    }
  }

  function resetAirStunt() {
    airStunt.active = false;
    airStunt.airTime = 0;
    airStunt.spinRad = 0;
    airStunt.flipRad = 0;
    airStunt.rampName = null;
    airStunt.isRamp = false;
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
    visualSpin = 0;
    visualFlip = 0;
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

  function setVirtualInput(dx, dz) {
    virtualDx = Number.isFinite(dx) ? clamp(dx, -1, 1) : 0;
    virtualDz = Number.isFinite(dz) ? clamp(dz, -1, 1) : 0;
  }

  function handleJump() {
    if (isBusted || ragdollTimer > 0 || !isGrounded) return;
    if (isPowerDrifting) resetDriftState(true);
    isGrounded = false;
    jumpStartX = x;
    jumpStartZ = z;
    if (isBiking) {
      vy = TUNING.bikeHopVel;
      wheeliePitch = 0.36;
    } else {
      vy = TUNING.footJumpVel;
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
    }
  };

  const onKeyUp = (e) => {
    keys.delete(e.code);
  };

  const onBlur = () => {
    keys.clear();
    virtualDx = 0;
    virtualDz = 0;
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
      driftBoostTimer = 0;
      boostPadTimer = 0;
      visualSpin = 0;
      visualFlip = 0;
      ragdollTimer = 0;
      ragdollCooldown = 0;
      ragdollAngleX = 0;
      ragdollAngleZ = 0;
      currentLean = 0;
      wheeliePitch = 0;
      carryingRegisterId = null;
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
    bus.on('input:bell', () => {
      ringBell();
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
      }
    }),
    bus.on('heat:change', (d) => {
      if (Number.isFinite(d?.stars)) heatStars = d.stars;
    }),
    bus.on('inventory:update', (d) => {
      const tools = Array.isArray(d?.tools) ? d.tools : [];
      hasCargoEbike = tools.includes('CARGO_EBIKE');
    }),
    bus.on('buff:nitro', (d) => {
      nitroActive = !!d?.active;
      nitroSecondsLeft = Number.isFinite(d?.secondsLeft) ? d.secondsLeft : 0;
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

  function resolveWorldCollisions(radius) {
    if (typeof getColliders !== 'function') return { maxImpact: 0, nx: 0, nz: 0 };
    const raw = getColliders(x, z, TUNING.colliderQueryRadius);
    if (!Array.isArray(raw) || raw.length === 0) return { maxImpact: 0, nx: 0, nz: 0 };

    let maxImpact = 0;
    let hitNx = 0;
    let hitNz = 0;

    // Two slide passes so corner intersections resolve cleanly without snagging
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < raw.length; i++) {
        const col = normalizeCollider(raw[i]);
        if (!col) continue;

        let nx = 0;
        let nz = 0;
        let pen = 0;

        if (raw[i].footprint) {
          const hit = wallDistance(raw[i], x, z);
          if (hit.distance >= radius) continue;
          nx = hit.nx;
          nz = hit.nz;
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

    return { maxImpact, nx: hitNx, nz: hitNz };
  }

  function updateVisuals(dt, speed, steerInput, heightAboveGround = 0) {
    const showEbike = hasCargoEbike || nitroActive;
    visuals.bikeGroup.visible = isBiking;
    visuals.ebikeUpgradeGroup.visible = showEbike;
    visuals.basket.visible = !showEbike;
    visuals.registerGroup.visible = carryingRegisterId !== null;

    // Frame color swaps from rusty single-speed to sleek Aggie Navy when upgraded
    visuals.matBikeFrame.color.setHex(showEbike ? P.aggieNavy : 0x9b4b2b);
    visuals.matBikeFrame.roughness = showEbike ? 0.35 : 0.82;
    visuals.matBikeFrame.metalness = showEbike ? 0.55 : 0.25;

    // Pulse battery emissive when nitro is active
    if (nitroActive) {
      visuals.matBattery.emissiveIntensity = 1.4 + Math.sin(animPhase * 3.0) * 0.6;
    } else {
      visuals.matBattery.emissiveIntensity = 0.9;
    }

    // Position root
    visuals.root.position.set(x, y, z);
    visuals.root.rotation.y = yaw;

    // Mount spring bounce decay
    mountBounce = Math.max(0, mountBounce - dt * 1.1);

    // Midair spin & flip stunt pivot (auto-levels cleanly before landing)
    if (!isGrounded && airStunt.active && ragdollTimer <= 0) {
      const TWO_PI = Math.PI * 2;
      const approachingGround = vy < 0 && heightAboveGround < 2.2;
      if (approachingGround) {
        const levelSpin = Math.round(visualSpin / TWO_PI) * TWO_PI;
        const levelFlip = Math.round(visualFlip / TWO_PI) * TWO_PI;
        const levelAlpha = Math.min(1, dt * 14);
        visualSpin = lerp(visualSpin, levelSpin, levelAlpha);
        visualFlip = lerp(visualFlip, levelFlip, levelAlpha);
      } else {
        const trackAlpha = Math.min(1, dt * 16);
        visualSpin = lerp(visualSpin, airStunt.spinRad, trackAlpha);
        visualFlip = lerp(visualFlip, airStunt.flipRad, trackAlpha);
      }
      visuals.stuntPivot.rotation.set(visualFlip, visualSpin, 0);
    } else {
      visualSpin = lerp(wrapAngle(visualSpin), 0, Math.min(1, dt * 18));
      visualFlip = lerp(wrapAngle(visualFlip), 0, Math.min(1, dt * 18));
      if (Math.abs(visualSpin) < 0.004) visualSpin = 0;
      if (Math.abs(visualFlip) < 0.004) visualFlip = 0;
      visuals.stuntPivot.rotation.set(visualFlip, visualSpin, 0);
    }

    // Lean / wheelie / ragdoll transform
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
      wheeliePitch = lerp(wheeliePitch, 0, Math.min(1, dt * (isGrounded ? 10 : 2.2)));
      visuals.leanPivot.rotation.z = currentLean;
      visuals.leanPivot.rotation.x = wheeliePitch;
      visuals.leanPivot.position.y = -0.75 + Math.sin(mountBounce * Math.PI * 5) * mountBounce * 0.4;
    }

    // Character pose + limb animation
    if (isBiking) {
      visuals.characterGroup.position.set(0, 0.28, 0.14);
      visuals.characterGroup.rotation.x = -0.18;

      // Spin wheels & pedals
      wheelAngle -= (speed / 0.34) * dt;
      visuals.frontWheel.rotation.x = wheelAngle;
      visuals.rearWheel.rotation.x = wheelAngle;
      visuals.crankGroup.rotation.x = wheelAngle * 0.7;
      visuals.handlebarGroup.rotation.y = clamp(steerInput * 0.5, -0.45, 0.45);

      // Arms reach toward handlebars
      visuals.leftArm.rotation.x = -1.05;
      visuals.rightArm.rotation.x = -1.05;
      visuals.leftArm.rotation.z = 0.08;
      visuals.rightArm.rotation.z = -0.08;

      // Legs pedal cyclically
      const pedalPhase = wheelAngle * 0.7;
      visuals.leftLeg.rotation.x = -0.55 + Math.sin(pedalPhase) * 0.45;
      visuals.rightLeg.rotation.x = -0.55 - Math.sin(pedalPhase) * 0.45;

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

    const hasFlameTrail = (nitroActive || methaneTimer > 0 || driftBoostTimer > 0 || boostPadTimer > 0) && speed > 1.2;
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

    for (let i = 0; i < visuals.particles.length; i++) {
      const p = visuals.particles[i];
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.mesh.visible = false;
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

    // Tick local buff & cooldown timers
    if (caffeineTimer > 0) caffeineTimer = Math.max(0, caffeineTimer - dt);
    if (methaneTimer > 0) methaneTimer = Math.max(0, methaneTimer - dt);
    if (driftBoostTimer > 0) {
      driftBoostTimer = Math.max(0, driftBoostTimer - dt);
      if (driftBoostTimer === 0) driftBoostMult = 1;
    }
    if (boostPadTimer > 0) boostPadTimer = Math.max(0, boostPadTimer - dt);
    if (boostPadCooldown > 0) boostPadCooldown = Math.max(0, boostPadCooldown - dt);
    if (rampLaunchCooldown > 0) rampLaunchCooldown = Math.max(0, rampLaunchCooldown - dt);
    if (bellCooldown > 0) bellCooldown = Math.max(0, bellCooldown - dt);
    if (ragdollCooldown > 0 && ragdollTimer <= 0) ragdollCooldown = Math.max(0, ragdollCooldown - dt);
    driftEmitTimer += dt;

    let steerVisual = 0;
    isDrifting = false;
    const blocked = modalOpen || adShowing;

    if (isBusted) {
      vx = 0;
      vz = 0;
      if (isPowerDrifting) resetDriftState(true);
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
        baseSpeed = hasCargoEbike ? TUNING.cargoEbikeSpeed : TUNING.rustyBikeSpeed;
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
      const padBonus = boostPadTimer > 0 ? 16.0 : 0;
      const maxSpeed = (baseSpeed * crimeSpeedMult * localBoostMult + padBonus) * waterMult;

      if (isBiking) {
        const curSpeed = Math.hypot(vx, vz);
        const turboAccelBoost = (driftBoostTimer > 0 || boostPadTimer > 0) ? 1.6 : 1.0;
        const bikeAccel = ((hasCargoEbike || nitroActive) ? TUNING.bikeEbikeAccel : TUNING.bikeAccel) * turboAccelBoost;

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
              driftCharge = Math.min(2.2, driftCharge + dt);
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
          const turnRate = isPowerDrifting ? baseTurnRate * 1.38 : baseTurnRate;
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

    // Integrate horizontal motion
    const speedBeforeCollision = Math.hypot(vx, vz);
    x += vx * dt;
    z += vz * dt;

    // Resolve world AABB/circle colliders
    const radius = isBiking ? TUNING.bikeRadius : TUNING.footRadius;
    const wallHit = resolveWorldCollisions(radius);
    if (wallHit.maxImpact > TUNING.ragdollSpeedThreshold && !isBusted) {
      triggerRagdoll(wallHit.nx, wallHit.nz, 'Slammed into a wall at full bike speed! 💥');
    }

    // Check ambient collisions (roundabout bikers, turkeys, etc.)
    if (ambient && typeof ambient.checkCollisions === 'function' && !isBusted) {
      const hit = ambient.checkCollisions(x, z, radius, speedBeforeCollision);
      const hitObj = Array.isArray(hit) ? hit[0] : hit;
      const collided = !!(hitObj && (hitObj === true || hitObj.hit !== false && hitObj.collided !== false));
      const hitType = String(hitObj?.type || hitObj?.kind || '').toLowerCase();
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

    // ---- World Toys: Stunt Ramps, Boost Pads & Golden Aggie Token Magnet ----
    if (!isBusted && ragdollTimer <= 0) {
      const curSpd = Math.hypot(vx, vz);

      // Stunt ramp launch check
      if (rampLaunchCooldown <= 0 && curSpd > 3.5) {
        const rampHit = toys?.checkRampLaunch?.(x, z, y, curSpd);
        if (rampHit) {
          rampLaunchCooldown = 0.45;
          if (isPowerDrifting) resetDriftState(true);
          const launchVy = Number.isFinite(rampHit.launchVy) ? rampHit.launchVy : 14.5;
          const boostSpd = Number.isFinite(rampHit.boostSpeed) ? rampHit.boostSpeed : 34.0;
          const targetSpd = Math.max(curSpd, boostSpd);
          const dirX = curSpd > 0.5 ? vx / curSpd : -Math.sin(yaw);
          const dirZ = curSpd > 0.5 ? vz / curSpd : -Math.cos(yaw);
          vx = dirX * targetSpd;
          vz = dirZ * targetSpd;
          vy = launchVy;
          isGrounded = false;
          wheeliePitch = 0.42;
          engine?.addShake?.(0.45, 0.25);
          spawnBurst(x, y + 0.3, z, 12, [P.aggieGold, 0x00e5ff, 0xffffff], [3.0, 7.0], [1.8, 4.8], [0.5, 0.95], [0.28, 0.52]);

          airStunt.active = true;
          airStunt.airTime = 0;
          airStunt.spinRad = 0;
          airStunt.flipRad = 0;
          airStunt.rampName = rampHit?.ramp?.name || rampHit?.name || 'DAVIS RAMP';
          airStunt.startX = x;
          airStunt.startZ = z;
          airStunt.isRamp = true;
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
          const baseRef = isBiking ? (hasCargoEbike ? TUNING.cargoEbikeSpeed : TUNING.rustyBikeSpeed) : TUNING.sprintSpeed;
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

    // Vertical physics + terrain height + Arboretum water check
    groundY = sampleGround(x, z);
    isInWater = checkWater(x, z, groundY);
    const waterSurfaceY = Number.isFinite(terrain?.waterLevel) ? terrain.waterLevel : -1.6;
    const floorY = isInWater ? Math.max(groundY, waterSurfaceY - 0.75) : groundY;
    const wasAirborne = !isGrounded;

    if (!isGrounded || y > floorY + 0.02) {
      vy -= TUNING.gravity * dt;
      y += vy * dt;

      // Track big natural hops & midair spin/flip tricks while airborne
      if (y > floorY) {
        if (!airStunt.active && !isBusted && ragdollTimer <= 0 && (y - floorY) > 1.2) {
          airStunt.active = true;
          airStunt.airTime = 0.15;
          airStunt.spinRad = 0;
          airStunt.flipRad = 0;
          airStunt.rampName = null;
          airStunt.startX = jumpStartX;
          airStunt.startZ = jumpStartZ;
          airStunt.isRamp = false;
        }
        if (airStunt.active && !isBusted && ragdollTimer <= 0) {
          airStunt.airTime += dt;
          if (!blocked) {
            let spinInput = 0;
            if (keys.has('KeyA') || keys.has('ArrowLeft')) spinInput += 1;
            if (keys.has('KeyD') || keys.has('ArrowRight')) spinInput -= 1;
            if (spinInput === 0 && Math.abs(virtualDx) > 0.25) spinInput = -virtualDx;
            airStunt.spinRad += spinInput * 6.8 * dt;

            let flipInput = 0;
            if (keys.has('Space') || keys.has('KeyS') || keys.has('ArrowDown')) flipInput = 1;
            else if (keys.has('KeyW') || keys.has('ArrowUp')) flipInput = -1;
            airStunt.flipRad += flipInput * 6.4 * dt;
          }
        }
      }

      if (y <= floorY) {
        y = floorY;
        vy = 0;
        isGrounded = true;
      }
    } else {
      y = floorY;
      vy = 0;
      isGrounded = true;
    }

    // Landing stunt scoring & celebration!
    if (wasAirborne && isGrounded) {
      if (airStunt.active && airStunt.airTime > 0.45 && !isBusted && ragdollTimer <= 0) {
        const dist = Math.hypot(x - airStunt.startX, z - airStunt.startZ);
        const spins = Math.floor(Math.abs(airStunt.spinRad) / (Math.PI * 1.5));
        const flips = Math.floor(Math.abs(airStunt.flipRad) / (Math.PI * 1.5));
        const trickParts = [];
        if (spins > 0) trickParts.push(`${spins * 360}° SPIN`);
        if (flips > 0) trickParts.push(flips > 1 ? `${flips}x FLIP` : 'FLIP');

        const baseTitle = airStunt.rampName
          ? `${airStunt.rampName.toUpperCase()} ${dist >= 32 ? 'MEGA JUMP!' : 'STUNT!'}`
          : trickParts.length > 0
            ? `${trickParts.join(' + ')}!`
            : 'BIG AIR!';
        const subtitleParts = [];
        if (trickParts.length > 0 && airStunt.rampName) subtitleParts.push(trickParts.join(' + '));
        subtitleParts.push(`${Math.round(dist)}m`);
        if (airStunt.airTime >= 0.8) subtitleParts.push(`${airStunt.airTime.toFixed(1)}s AIR`);
        const subtitle = subtitleParts.join(' • ');
        const points = Math.round(
          dist * 5 +
          airStunt.airTime * 60 +
          spins * 250 +
          flips * 300 +
          (airStunt.isRamp ? 100 : 0)
        );

        engine?.addShake?.(0.38, 0.22);
        spawnBurst(
          x,
          y + 0.18,
          z,
          14,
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
          points,
          spins,
          flips,
          distance: Math.round(dist),
          airTime: +airStunt.airTime.toFixed(1),
        });
      }
      resetAirStunt();
    }

    // Advance walk/pedal animation phase & feed speed ratio into camera FOV/juice
    const speed = Math.hypot(vx, vz);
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

  // Place mesh cleanly at spawn immediately
  visuals.root.position.set(x, y, z);
  visuals.root.rotation.y = yaw;

  return {
    update,
    getState,
    setVirtualInput,
    toggleBike,
    ringBell,
    applyCaffeineBoost,
    applyMethaneBoost,
    getMesh: () => visuals.root,
    dispose,
  };
}
