import {scienceFloor} from '../world/physicalSciences.js';
import {guardDeck} from '../world/sr113.js';
/**
 * Aggie Simulator — 3D Player Controller Orchestrator
 * Coordinates on-foot/bike/e-bike movement, DavisBus events, World/Unitrans/Rail
 * interactions, camera-relative input, and delegates collisions, visuals, stunts,
 * and admin warps to dedicated player sub-modules.
 */
import * as THREE from 'three';
import { STOPS, rideFrame } from '../world/rail.js';
import { DavisBus, CAMPUS_LANDMARKS, latLonToWorld } from '../../contracts/WORLD_CONTRACT.js';
import { STYLE_GUIDE } from '../../contracts/STYLE_GUIDE.js';
import {
  resolveHorizontalCollisions,
  getColliderRoofFloorY,
  getColliderCeilingY,
} from './collisions.js';
import {
  BIKE_COLOR_HEX,
  HOODIE_COLOR_HEX,
  resolveColorHex,
  isCowColor,
  buildPlayerVisuals,
  syncGarageVisuals,
  createParticleEmitter,
  updatePlayerVisuals,
} from './visuals.js';
import { createStuntSystem } from './stunts.js';
import { runPlayerAdminCommand } from './admin_locations.js';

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
  Boolean(el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable));

/**
 * Create the 3D player controller and attach its mesh + trail group to `scene`.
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
  const sampleGround = (sx, sz, previousY=Infinity) => {
    const h = scienceFloor(sx,sz,previousY) || terrain?.getGroundHeight?.(sx, sz, previousY);
    return Number.isFinite(h) ? h : 0;
  };
  const checkWater = (wx, wz, gY) => {
    if (typeof terrain?.isWater === 'function') return Boolean(terrain.isWater(wx, wz));
    if (typeof terrain?.isInWater === 'function') return Boolean(terrain.isInWater(wx, wz));
    return Number.isFinite(terrain?.waterLevel) ? gY < terrain.waterLevel : false;
  };

  const visuals = buildPlayerVisuals();
  scene?.add?.(visuals.root);
  scene?.add?.(visuals.trailGroup);
  const emitter = createParticleEmitter(visuals);

  let groundY = sampleGround(spawn.x, spawn.z);

  /** Mutable core physics state shared safely with stunt & collision helpers */
  const phys = {
    x: spawn.x,
    y: groundY,
    z: spawn.z,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: Math.PI, // Face South into Main Quad at spawn
    isGrounded: true,
    isBiking: false,
  };

  /** Mutable visual pose state updated smoothly per frame */
  const pose = {
    visualSpin: 0,
    visualFlip: 0,
    visualRoll: 0,
    mountBounce: 0,
    currentLean: 0,
    wheeliePitch: 0,
    wheelAngle: 0,
    ragdollAngleX: 0,
    ragdollAngleZ: 0,
    trailSpawnAccum: 0,
    driftSparkAccum: 0,
    manualSparkAccum: 0,
    grindSparkAccum: 0,
  };

  let isDrifting = false;
  let isInWater = false;
  let isBusted = false;
  /** @type {{ from: number, elapsed: number, trip?: any, stopRequested?: boolean, stopAtElapsed?: number, stopTarget?: any } | null} */
  let ride = null;
  function endRide(arrived=false) {
    if (ride?.trip) bus.emit('unitrans:motion', null);
    else bus.emit('rail:motion', { active: false, arrived });
    ride = null;
    visuals.root.visible = true;
  }

  function disembarkUnitransAt(stop, line) {
    if (!stop) {
      endRide();
      return;
    }
    phys.x = stop.x;
    phys.z = stop.z;
    groundY = sampleGround(phys.x, phys.z);
    phys.y = groundY;
    phys.vx = 0;
    phys.vy = 0;
    phys.vz = 0;
    phys.isGrounded = true;
    endRide();
    emitPlayerMove(false);
    bus.emit('unitrans:airbrake', { line, stopId: stop.id || '', dist: 0, gainScale: 0.9 });
    bus.emit('toast', { text: `🚌 Unitrans ${line} · Stopped at ${stop.name}`, tone: 'good' });
  }

  function requestUnitransStop(immediate = false) {
    if (!ride?.trip) return false;
    const trip = ride.trip;
    const f = trip.frame(ride.elapsed);
    const line = trip.route.line;
    const nearOriginStop = (Number(f.legProgress) <= 0.12 && f.prevStop) ? f.prevStop : null;
    const upcomingStop = f.next || trip.destination;
    if (immediate) {
      disembarkUnitransAt(nearOriginStop || ride.stopTarget || upcomingStop, line);
      return true;
    }
    if (ride.stopRequested || f.atStop) {
      disembarkUnitransAt(ride.stopTarget || upcomingStop, line);
      return true;
    }
    ride.stopRequested = true;
    ride.stopTarget = upcomingStop;
    ride.stopAtElapsed = Number.isFinite(f.legEndElapsed) ? f.legEndElapsed : ride.elapsed;
    bus.emit('unitrans:motion', Object.assign({}, f, {
      line,
      destinationName: upcomingStop.name,
      stopRequested: true,
      stopTargetName: upcomingStop.name,
    }));
    bus.emit('toast', {
      text: `🔔 Stop Requested · Stopping at ${upcomingStop.name}! (Press again or click Stop Now to exit)`,
      tone: 'info',
    });
    return true;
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

  // Local buffs & ragdoll state
  let caffeineTimer = 0;
  let methaneTimer = 0;
  let ragdollTimer = 0;
  /** @type {{ x: number, z: number } | null} ballistic Herd Enforcer launch: no drag until landing */
  let launch = null;
  let ragdollCooldown = 0;
  let ragdollSpinVelX = 0;
  let ragdollSpinVelZ = 0;
  let animPhase = 0;

  /** @type {any[]} */
  const frameColliders = [];
  const hitScratch = { maxImpact: 0, nx: 0, nz: 0 };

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
  let underglowColor = 'cyan';
  let underglowHex = 0x00e5ff;

  // Real 3D bike lights state (auto-on at dusk & night unless toggled manually)
  let lightsOn = false;
  let manualLightsOverride = false;

  // Admin Console modifiers
  let noclipActive = false;
  let godModeActive = false;
  let adminSpeedMult = 1.0;
  let adminJumpMult = 1.0;

  // Inputs & camera basis scratch vectors
  const keys = new Set();
  let virtualDx = 0;
  let virtualDz = 0;
  let virtualJumpDown = false;
  let virtualShiftDown = false;
  let virtualThrottle = 0;
  const camFwd = new THREE.Vector3();
  const camRight = new THREE.Vector3();
  const camForwardScratch = new THREE.Vector3();

  const stunts = createStuntSystem({
    bus,
    engine,
    spawnBurst: emitter.spawnBurst,
    initialX: spawn.x,
    initialZ: spawn.z,
  });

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
    syncGarageVisuals(visuals, {
      hasGarageOverride,
      frameStyle: bikeSpec.frameStyle,
      hasCargoEbike,
      nitroActive,
      accessoryId,
      bikeColorVal,
      hoodieColorVal,
      underglowColor,
      underglowHex,
    });
  }

  /** @param {boolean} [isBikingOverride] */
  function emitPlayerMove(isBikingOverride) {
    let cameraYaw = phys.yaw;
    if (engine?.camera?.getWorldDirection) {
      engine.camera.getWorldDirection(camForwardScratch);
      cameraYaw = Math.atan2(-camForwardScratch.x, -camForwardScratch.z);
    }
    bus.emit('player:move', {
      x: phys.x,
      y: phys.y,
      z: phys.z,
      yaw: phys.yaw,
      cameraYaw,
      isBiking: isBikingOverride !== undefined ? isBikingOverride : phys.isBiking,
      speed: Math.hypot(phys.vx, phys.vz),
      carryingRegisterId,
      heatStars,
    });
  }

  function buildTrickCtx() {
    return {
      phys,
      hasRide: Boolean(ride),
      isBusted,
      ragdollTimer,
      modalOpen,
      adShowing,
      pose,
    };
  }

  function resetPoseToUpright() {
    pose.visualSpin = 0;
    pose.visualFlip = 0;
    pose.visualRoll = 0;
    ragdollTimer = 0;
    launch = null;
    ragdollCooldown = 0;
    pose.ragdollAngleX = 0;
    pose.ragdollAngleZ = 0;
    pose.currentLean = 0;
    pose.wheeliePitch = 0;
    pose.manualSparkAccum = 0;
    pose.grindSparkAccum = 0;
  }

  function adminTeleportTo(tx, tz, label = 'Coordinates') {
    if (ride) endRide();
    phys.x = tx;
    phys.z = tz;
    groundY = sampleGround(phys.x, phys.z);
    phys.y = groundY + 0.35;
    phys.vx = 0;
    phys.vy = 0;
    phys.vz = 0;
    phys.isGrounded = false;
    isDrifting = false;
    stunts.resetDriftState(true);
    stunts.resetAirStunt();
    stunts.resetTrickAnimations();
    stunts.failCombo('Wipeout!');
    resetPoseToUpright();
    visuals.root.position.set(phys.x, phys.y, phys.z);
    emitter.spawnBurst(
      phys.x,
      phys.y + 0.9,
      phys.z,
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
    const sx = Number.isFinite(splatRes?.x) ? splatRes.x : phys.x;
    const sz = Number.isFinite(splatRes?.z) ? splatRes.z : phys.z;
    engine?.addShake?.(0.22, 0.16);
    emitter.spawnBurst(
      sx,
      phys.y + 0.55,
      sz,
      10,
      [0x7a4b2a, 0xd4a373, 0xd93829, 0xffffff],
      [2.2, 5.5],
      [1.8, 4.5],
      [0.35, 0.7],
      [0.28, 0.52],
    );
    bus.emit('turkey:splat', { combo, x: sx, z: sz });
    bus.emit('stunt:trick', {
      title: combo > 1 ? `TURKEY BOWLING x${combo}!` : 'TURKEY BOWLING!',
      subtitle: `+$${10 + combo * 5} Roadkill Bonus 🦃`,
      points: combo * 150,
      tone: 'orange',
    });
  }

  function ringBell() {
    if (bellCooldown > 0 || isBusted || modalOpen || adShowing) return;
    bellCooldown = 0.6;
    const raw = ambient?.scatterNearby?.(phys.x, phys.z, 18);
    const scatterResult = {
      turkeysScattered: raw?.turkeysScattered || 0,
      bikersStartled: raw?.bikersStartled || 0,
      cowsMooed: raw?.cowsMooed || 0,
    };
    bus.emit('player:bell', Object.assign({ x: phys.x, z: phys.z }, scatterResult));

    const fx = -Math.sin(phys.yaw);
    const fz = -Math.cos(phys.yaw);
    emitter.spawnBurst(
      phys.x + fx * (phys.isBiking ? 0.55 : 0.25),
      phys.y + (phys.isBiking ? 1.15 : 1.45),
      phys.z + fz * (phys.isBiking ? 0.55 : 0.25),
      8,
      [P.aggieGold, 0xfff3a0],
      [2.8, 4.2],
      [0.3, 0.9],
      [0.32, 0.48],
      [0.22, 0.36],
      true,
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
    stunts.resetDriftState(true);
    stunts.resetAirStunt();
    stunts.resetTrickAnimations();
    stunts.failCombo('Wipeout!');
    pose.visualSpin = 0;
    pose.visualFlip = 0;
    pose.visualRoll = 0;
    pose.manualSparkAccum = 0;
    pose.grindSparkAccum = 0;
    ragdollTimer = TUNING.ragdollDurationS;
    ragdollCooldown = TUNING.ragdollCooldownS;

    let bx = nx;
    let bz = nz;
    const nLen = Math.hypot(bx, bz);
    if (nLen < 1e-4) {
      const spd = Math.hypot(phys.vx, phys.vz) || 1;
      bx = -phys.vx / spd;
      bz = -phys.vz / spd;
    } else {
      bx /= nLen;
      bz /= nLen;
    }

    phys.vx = bx * 5.8;
    phys.vz = bz * 5.8;
    phys.vy = 4.6;
    phys.isGrounded = false;
    ragdollSpinVelX = (Math.random() > 0.5 ? 1 : -1) * 9.5;
    ragdollSpinVelZ = (Math.random() > 0.5 ? 1 : -1) * 8.0;

    bus.emit('toast', {
      text: message || 'Wipeout! Classic Davis bike crash! 🚲💥',
      tone: 'bad',
    });
  }

  function toggleBike() {
    if (ride || isBusted || ragdollTimer > 0) return phys.isBiking;
    if (stunts.getSnapshot().isPowerDrifting) stunts.resetDriftState(true);
    phys.isBiking = !phys.isBiking;
    pose.mountBounce = 0.16;
    return phys.isBiking;
  }

  function applyCaffeineBoost() {
    caffeineTimer = TUNING.caffeineDurationS;
  }

  function applyMethaneBoost() {
    methaneTimer = TUNING.methaneDurationS;
    const fx = -Math.sin(phys.yaw);
    const fz = -Math.cos(phys.yaw);
    phys.vx += fx * 4.5;
    phys.vz += fz * 4.5;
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
    const fx = -Math.sin(phys.yaw);
    const fz = -Math.cos(phys.yaw);
    const curSpd = Math.hypot(phys.vx, phys.vz);
    const kickSpd = Math.min(58, Math.max(curSpd + 4, (phys.isBiking ? getActiveBikeBaseSpeed() : TUNING.sprintSpeed) + safeBonus * 0.5));
    if (curSpd > 0.25) {
      phys.vx = (phys.vx / curSpd) * kickSpd;
      phys.vz = (phys.vz / curSpd) * kickSpd;
    } else {
      phys.vx = fx * kickSpd * 0.5;
      phys.vz = fz * kickSpd * 0.5;
    }
    emitter.spawnBurst(
      phys.x,
      phys.y + 0.85,
      phys.z,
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
    phys.x = nx;
    phys.z = nz;
    groundY = sampleGround(phys.x, phys.z);
    phys.y = Number.isFinite(ny) ? ny : groundY;
    if (Number.isFinite(nextYaw)) phys.yaw = wrapAngle(/** @type {number} */ (nextYaw));
    phys.vx = 0;
    phys.vy = 0;
    phys.vz = 0;
    phys.isGrounded = true;
    isDrifting = false;
    stunts.resetDriftState(true);
    stunts.resetAirStunt();
    stunts.resetTrickAnimations();
    stunts.failCombo('Wipeout!');
    resetPoseToUpright();
    visuals.root.position.set(phys.x, phys.y, phys.z);
    visuals.root.rotation.y = phys.yaw;
    emitter.spawnBurst(
      phys.x,
      phys.y + 0.9,
      phys.z,
      16,
      [P.aggieGold, 0x00e5ff, 0xffffff],
      [2.5, 6.2],
      [1.4, 4.2],
      [0.5, 0.95],
      [0.35, 0.65],
      true,
    );
    emitPlayerMove();
    return true;
  }

  function setVirtualInput(dx, dz) {
    virtualDx = Number.isFinite(dx) ? clamp(dx, -1, 1) : 0;
    virtualDz = Number.isFinite(dz) ? clamp(dz, -1, 1) : 0;
  }

  function setVirtualJump(down) {
    const next = Boolean(down);
    if (next && !virtualJumpDown && !modalOpen && !adShowing) {
      stunts.handleJump({
        phys,
        isBusted,
        ragdollTimer,
        stuntPop: bikeSpec.stuntPop,
        bikeHopVel: TUNING.bikeHopVel,
        footJumpVel: TUNING.footJumpVel,
        adminJumpMult,
        pose,
      });
    }
    virtualJumpDown = next;
  }

  function setVirtualShift(down) {
    virtualShiftDown = Boolean(down);
  }

  function setVirtualThrottle(amount) {
    virtualThrottle = Number.isFinite(amount) ? clamp(amount, 0, 1) : 0;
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
    if (ride?.trip) {
      if (e.code === 'KeyE' || e.code === 'Space') {
        e.preventDefault();
        if (!e.repeat) requestUnitransStop(false);
        return;
      }
      if (e.code === 'KeyX' || e.code === 'Escape') {
        e.preventDefault();
        if (!e.repeat) requestUnitransStop(true);
        return;
      }
    }
    keys.add(e.code);
    if (!e.repeat) {
      if (e.code === 'KeyB') {
        toggleBike();
      } else if (e.code === 'Space') {
        stunts.handleJump({
          phys,
          isBusted,
          ragdollTimer,
          stuntPop: bikeSpec.stuntPop,
          bikeHopVel: TUNING.bikeHopVel,
          footJumpVel: TUNING.footJumpVel,
          adminJumpMult,
          pose,
        });
      } else if (e.code === 'KeyH') {
        ringBell();
      } else if (e.code === 'KeyL') {
        toggleLights();
      } else if (e.code === 'KeyF') {
        stunts.triggerBarspin(buildTrickCtx());
      } else if (e.code === 'KeyC' && !phys.isGrounded) {
        stunts.triggerTailwhip(buildTrickCtx());
      } else if (e.code === 'KeyX') {
        if (stunts.isGrinding()) {
          stunts.switchGrindStyle(buildTrickCtx());
        } else if (!phys.isGrounded) {
          stunts.ensureAirStuntActive(buildTrickCtx(), 0.14);
        } else if (phys.isBiking && !ride && !isBusted && ragdollTimer <= 0 && stunts.canEnterGrind()) {
          const railHit = toys?.findGrindRail?.(phys.x, phys.y, phys.z, phys.vx, phys.vz, {
            snapRadius: 2.1,
            minUpTol: -1.15,
            maxUpTol: 0.45,
          });
          if (railHit) {
            stunts.startGrind(railHit, { phys, mode: 'feeble', pose });
          }
        }
      } else if (e.code === 'KeyV' && !phys.isGrounded) {
        stunts.ensureAirStuntActive(buildTrickCtx(), 0.14);
      }
    }
  };

  const onKeyUp = (e) => {
    keys.delete(e.code);
  };

  const onBlur = () => {
    keys.clear();
    virtualDx = 0;
    virtualDz = 0;
    virtualJumpDown = false;
    virtualShiftDown = false;
    virtualThrottle = 0;
    stunts.clearTouchHolds();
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
    bus.on('unitrans:board', (trip) => {
      if (ride || isBusted || adShowing || modalOpen || ragdollTimer > 0 || Math.hypot(trip.origin.x - phys.x, trip.origin.z - phys.z) > 10) return;
      if (heatStars > 0) {
        bus.emit('toast', { text: 'Lose your heat before boarding Unitrans.', tone: 'bad' });
        return;
      }
      ride = { from: 0, elapsed: 0, trip };
      phys.vx = 0;
      phys.vy = 0;
      phys.vz = 0;
      stunts.resetDriftState(true);
      stunts.resetAirStunt();
      stunts.resetTrickAnimations();
      stunts.clearCombo(true);
      visuals.root.visible = false;
    }),
    bus.on('unitrans:requestStop', (d) => {
      requestUnitransStop(Boolean(d?.immediate));
    }),
    bus.on('rail:board', ({ from }) => {
      const stop = STOPS[from];
      if (!stop || ride || isBusted || adShowing || modalOpen || ragdollTimer > 0 || Math.hypot(stop.x - phys.x, stop.z - phys.z) > 5) return;
      if (heatStars > 0) {
        bus.emit('toast', { text: 'Lose your heat before boarding Amtrak.', tone: 'bad' });
        return;
      }
      ride = { from, elapsed: 0 };
      phys.vx = 0;
      phys.vy = 0;
      phys.vz = 0;
      stunts.resetDriftState(true);
      stunts.resetAirStunt();
      stunts.resetTrickAnimations();
      stunts.clearCombo(true);
      visuals.root.visible = false;
      bus.emit('toast', { text: `Next stop · ${STOPS[1 - from].name}`, tone: 'info' });
    }),
    bus.on('player:respawn', (d) => {
      if (ride) endRide();
      phys.x = Number.isFinite(d?.x) ? d.x : spawn.x;
      phys.z = Number.isFinite(d?.z) ? d.z : spawn.z;
      groundY = sampleGround(phys.x, phys.z);
      phys.y = groundY;
      phys.vx = 0;
      phys.vy = 0;
      phys.vz = 0;
      phys.isGrounded = true;
      isBusted = false;
      isDrifting = false;
      stunts.resetDriftState(true);
      stunts.resetAirStunt();
      stunts.resetTrickAnimations();
      stunts.clearCombo(true);
      stunts.clearTimersOnRespawn();
      boostPadTimer = 0;
      resetPoseToUpright();
      carryingRegisterId = null;
    }),
    bus.on('player:knockback', (d) => {
      if (ride || isBusted || !d) return;
      if (godModeActive && !d.ignoreGod) return;
      const f = Number.isFinite(d.force) ? d.force : 0;
      if (f > 0 && f < 120) stunts.failCombo('Knockback!');
      ragdollTimer = 0;
      launch = null;
      ragdollCooldown = 0;
      triggerRagdoll(Number(d.dirX) || 0, Number(d.dirZ) || 0, d.message);
      if (f >= 120) {
        const l = Math.hypot(phys.vx, phys.vz) || 1;
        phys.vx = (phys.vx / l) * f;
        phys.vz = (phys.vz / l) * f;
        phys.vy = Number.isFinite(d.lift) ? d.lift : f * 0.55;
        ragdollTimer = Math.max(ragdollTimer, 2.2);
        launch = { x: phys.x, z: phys.z };
      } else if (f > 0) {
        const l = Math.hypot(phys.vx, phys.vz) || 1;
        phys.vx = (phys.vx / l) * f;
        phys.vz = (phys.vz / l) * f;
        phys.vy = Number.isFinite(d.lift) ? d.lift : Math.max(5.5, f * 0.35);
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
      phys.x = d.x;
      phys.z = d.z;
      groundY = sampleGround(phys.x, phys.z);
      phys.y = groundY + 0.5;
      phys.vx = 0;
      phys.vy = 0;
      phys.vz = 0;
      phys.isGrounded = false;
      isDrifting = false;
      stunts.resetDriftState(true);
      stunts.resetAirStunt();
      resetPoseToUpright();
      visuals.root.position.set(phys.x, phys.y, phys.z);
      emitter.spawnBurst(
        phys.x,
        phys.y + 0.9,
        phys.z,
        16,
        [P.aggieGold, 0x00e5ff, 0xffffff],
        [2.5, 6.2],
        [1.4, 4.2],
        [0.5, 0.95],
        [0.35, 0.65],
        true,
      );
      engine?.addShake?.(0.22, 0.2);
      bus.emit('toast', { text: `Warped to ${d.name || 'destination'}!`, tone: 'good' });
    }),
    bus.on('input:trick', (d) => {
      const trickName = typeof d?.trick === 'string' ? d.trick.toLowerCase() : '';
      if (
        phys.isGrounded &&
        phys.isBiking &&
        !ride &&
        !isBusted &&
        ragdollTimer <= 0 &&
        !stunts.isGrinding() &&
        stunts.canEnterGrind() &&
        (!trickName || trickName === 'grind')
      ) {
        const railHit = toys?.findGrindRail?.(phys.x, phys.y, phys.z, phys.vx, phys.vz, {
          snapRadius: 2.1,
          minUpTol: -1.15,
          maxUpTol: 0.45,
        });
        if (railHit) {
          stunts.startGrind(railHit, { phys, mode: 'feeble', pose });
          return;
        }
      }
      stunts.handleInputTrick(d, buildTrickCtx());
    }),
    bus.on('pursuit:roadblockClear', () => {
      if (ride || isBusted || ragdollTimer > 0) return;
      stunts.markRoadblockClear(phys);
      applySpeedSurge(8, 1.4);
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
      if (d.underglowColor !== undefined) {
        underglowColor = d.underglowColor || 'cyan';
      }
      if (d.underglowHex !== undefined) {
        underglowHex = Number.isFinite(d.underglowHex) ? d.underglowHex : 0x00e5ff;
      }
      applyGarageVisuals();
    }),
    bus.on('perks:update', (d) => {
      stunts.setComboBonusSeconds?.(d?.comboBonusSeconds);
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
        phys.vx = 0;
        phys.vz = 0;
        isDrifting = false;
        stunts.resetDriftState(true);
        stunts.resetAirStunt();
        stunts.resetTrickAnimations();
        stunts.failCombo('Busted!');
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
      nitroActive = Boolean(d?.active);
      nitroSecondsLeft = Number.isFinite(d?.secondsLeft) ? d.secondsLeft : 0;
      applyGarageVisuals();
    }),
    bus.on('buff:caffeine', (d) => {
      crimeCaffeineActive = Boolean(d?.active);
      crimeCaffeineSecondsLeft = Number.isFinite(d?.secondsLeft) ? Math.max(0, d.secondsLeft) : 0;
    }),
    bus.on('ui:modalOpen', (d) => {
      modalOpen = Boolean(d?.open);
      if (modalOpen) {
        keys.clear();
        virtualJumpDown = false;
        virtualShiftDown = false;
        virtualThrottle = 0;
      }
    }),
    bus.on('ads:showing', (d) => {
      adShowing = Boolean(d?.showing);
      if (adShowing) {
        keys.clear();
        virtualJumpDown = false;
        virtualShiftDown = false;
        virtualThrottle = 0;
      }
    }),
    bus.on('admin:command', (d) => {
      runPlayerAdminCommand(d, {
        bus,
        getPos: () => ({ x: phys.x, y: phys.y, z: phys.z, isBiking: phys.isBiking, bikeName: bikeSpec.name }),
        getNoclip: () => noclipActive,
        setNoclip: (v) => { noclipActive = v; },
        getGodMode: () => godModeActive,
        setGodMode: (v) => {
          godModeActive = v;
          if (godModeActive) {
            isBusted = false;
            ragdollTimer = 0;
            launch = null;
            ragdollCooldown = 0;
          }
        },
        getSpeedMult: () => adminSpeedMult,
        setSpeedMult: (v) => { adminSpeedMult = v; },
        getJumpMult: () => adminJumpMult,
        setJumpMult: (v) => { adminJumpMult = v; },
        activateNitro: () => {
          nitroActive = true;
          nitroSecondsLeft = 300;
          applyGarageVisuals();
        },
        applyCaffeineBoost,
        applyMethaneBoost,
        mountBikeForAdmin: () => {
          if (!phys.isBiking && !ride && !isBusted) {
            phys.isBiking = true;
            pose.mountBounce = 0.16;
          }
        },
        adminTeleportTo,
      });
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

  function stepTransitRide(dt) {
    if (ride?.trip) {
      const trip = ride.trip;
      const frame = trip.frame(ride.elapsed += dt);
      if (ride.stopRequested && ride.stopTarget && ride.elapsed >= (ride.stopAtElapsed ?? 0)) {
        disembarkUnitransAt(ride.stopTarget, trip.route.line);
        return false;
      }
      if (!frame.done) {
        phys.x = frame.x;
        phys.z = frame.z;
        phys.yaw = frame.yaw;
        phys.y = sampleGround(phys.x, phys.z);
        bus.emit('unitrans:motion', Object.assign({}, frame, {
          line: trip.route.line,
          destinationName: (ride.stopRequested && ride.stopTarget ? ride.stopTarget.name : trip.destination?.name || ''),
          stopRequested: Boolean(ride.stopRequested),
          stopTargetName: ride.stopTarget?.name || '',
        }));
        emitPlayerMove(false);
        return true;
      }
      phys.x = trip.destination.x;
      phys.z = trip.destination.z;
      groundY = sampleGround(phys.x, phys.z);
      phys.y = groundY;
      phys.isGrounded = true;
      endRide();
      bus.emit('toast', { text: `Unitrans ${trip.route.line} · ${trip.destination.name}`, tone: 'good' });
      return false;
    }
    if (ride) {
      ride.elapsed += dt;
      const frame = rideFrame(ride.from, ride.elapsed);
      if (!frame.done) {
        phys.x = frame.x;
        phys.z = frame.z;
        phys.y = 2;
        bus.emit('rail:motion', Object.assign({ active: true }, frame));
        emitPlayerMove(false);
        return true;
      }
      const destination = STOPS[1 - ride.from];
      phys.x = destination.x;
      phys.z = destination.exit;
      phys.yaw = 0;
      groundY = sampleGround(phys.x, phys.z);
      phys.y = groundY;
      phys.isGrounded = true;
      endRide(true);
      bus.emit('toast', {
        text: destination.name + (destination === STOPS[1] ? ' · Fence on your left, return train behind you.' : ' · Welcome back!'),
        tone: 'good',
      });
    }
    return false;
  }

  function stepMovement(dt, blocked, driftBoostTimer) {
    let steerVisual = 0;
    isDrifting = false;

    if (isBusted) {
      phys.vx = 0;
      phys.vz = 0;
      if (stunts.getSnapshot().isPowerDrifting) stunts.resetDriftState(true);
      return steerVisual;
    }
    if (launch) {
      return steerVisual;
    }
    if (ragdollTimer > 0) {
      ragdollTimer = Math.max(0, ragdollTimer - dt);
      const drag = Math.exp(-3.2 * dt);
      phys.vx *= drag;
      phys.vz *= drag;
      if (ragdollTimer === 0) {
        pose.ragdollAngleX = 0;
        pose.ragdollAngleZ = 0;
      }
      return steerVisual;
    }

    let inputX = virtualDx;
    let inputZ = virtualDz;
    if (!blocked) {
      if (keys.has('KeyA') || keys.has('ArrowLeft')) inputX -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) inputX += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) inputZ -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) inputZ += 1;
    }

    let inputMag = Math.hypot(inputX, inputZ);
    if (inputMag > 1) {
      inputX /= inputMag;
      inputZ /= inputMag;
    }

    getCameraBasis();
    let wishX = camRight.x * inputX + camFwd.x * (-inputZ);
    let wishZ = camRight.z * inputX + camFwd.z * (-inputZ);
    let hasMoveInput = inputMag > 0.04;

    if (phys.isBiking && !blocked && virtualThrottle > 0.04) {
      if (!hasMoveInput) {
        wishX = -Math.sin(phys.yaw) * virtualThrottle;
        wishZ = -Math.cos(phys.yaw) * virtualThrottle;
        inputMag = virtualThrottle;
        hasMoveInput = true;
      } else {
        inputMag = Math.min(1, Math.max(inputMag, virtualThrottle));
      }
    }

    const shiftHeld = !blocked && (keys.has('ShiftLeft') || keys.has('ShiftRight') || virtualShiftDown);
    const sprinting = !phys.isBiking && shiftHeld;
    const baseSpeed = phys.isBiking
      ? getActiveBikeBaseSpeed()
      : (sprinting ? TUNING.sprintSpeed : TUNING.walkSpeed);

    const localCaffeineMult = (caffeineTimer > 0 && !crimeCaffeineActive) ? TUNING.caffeineMult : 1;
    const stuntSnap = stunts.getSnapshot();
    const driftMult = driftBoostTimer > 0 ? (1.18 + stuntSnap.driftTier * 0.09 * Math.min(1.25, bikeSpec.drift)) : 1;
    const localBoostMult = localCaffeineMult * (methaneTimer > 0 ? TUNING.methaneMult : 1) * driftMult;
    const waterMult = isInWater ? TUNING.waterSpeedMult : 1;
    const padBonus = (boostPadTimer > 0 ? 16.0 : 0) + (surgeTimer > 0 ? surgeBonusSpeed : 0);
    const maxSpeed = (baseSpeed * crimeSpeedMult * localBoostMult * adminSpeedMult + padBonus) * waterMult;

    if (phys.isBiking) {
      const curSpeed = Math.hypot(phys.vx, phys.vz);
      const turboAccelBoost = (driftBoostTimer > 0 || boostPadTimer > 0) ? 1.6 : 1.0;
      const bikeAccel = getActiveBikeAccel() * turboAccelBoost;

      if (!phys.isGrounded && stunts.airStunt.active) {
        if (stuntSnap.isPowerDrifting) stunts.resetDriftState(true);
        return steerVisual;
      }
      if (!hasMoveInput) {
        if (stuntSnap.isPowerDrifting) {
          stunts.updateDrift(dt, {
            phys,
            curSpeed,
            hasMoveInput: false,
            shiftHeld,
            isSteering: false,
            yawDiff: 0,
            inputX,
            bikeDriftStat: bikeSpec.drift,
            baseBikeSpeed: getActiveBikeBaseSpeed(),
            pose,
            isBusted,
            ragdollTimer,
          });
        }
        if (phys.isGrounded) {
          if (curSpeed > 0.05) {
            const nextSpeed = Math.max(0, curSpeed - TUNING.bikeCoastDecel * dt);
            const scale = nextSpeed / curSpeed;
            phys.vx *= scale;
            phys.vz *= scale;
          } else {
            phys.vx = 0;
            phys.vz = 0;
          }
        }
        return steerVisual;
      }

      const wishYaw = Math.atan2(-wishX, -wishZ);
      const yawDiff = wrapAngle(wishYaw - phys.yaw);
      const isSteering = Math.abs(inputX) > 0.15 || Math.abs(yawDiff) > 0.22 || Math.abs(virtualDx) > 0.22;

      isDrifting = stunts.updateDrift(dt, {
        phys,
        curSpeed,
        hasMoveInput: true,
        shiftHeld,
        isSteering,
        yawDiff,
        inputX,
        bikeDriftStat: bikeSpec.drift,
        baseBikeSpeed: getActiveBikeBaseSpeed(),
        pose,
        isBusted,
        ragdollTimer,
      });

      const driftNow = stunts.getSnapshot();
      const baseTurnRate = lerp(7.5, 4.4, clamp(curSpeed / 40, 0, 1));
      const turnRate = driftNow.isPowerDrifting
        ? baseTurnRate * (1.26 + 0.12 * bikeSpec.drift)
        : baseTurnRate * (0.92 + 0.08 * bikeSpec.drift);
      const maxTurnStep = turnRate * dt;
      phys.yaw = wrapAngle(phys.yaw + clamp(yawDiff, -maxTurnStep, maxTurnStep));
      steerVisual = driftNow.isPowerDrifting
        ? clamp((Math.abs(yawDiff) > 0.1 ? yawDiff * 1.45 : driftNow.driftDir * 0.9), -1.35, 1.35)
        : clamp(yawDiff * 0.9, -1, 1);

      const dotAlign = curSpeed > 0.5 ? (phys.vx * wishX + phys.vz * wishZ) / curSpeed : 1;
      const targetVx = -Math.sin(phys.yaw) * maxSpeed * Math.min(1, inputMag);
      const targetVz = -Math.cos(phys.yaw) * maxSpeed * Math.min(1, inputMag);

      if (!driftNow.isPowerDrifting && dotAlign < -0.35 && curSpeed > 4.0) {
        const brake = Math.max(0, curSpeed - TUNING.bikeBrakeDecel * dt);
        const scale = brake / curSpeed;
        phys.vx *= scale;
        phys.vz *= scale;
      } else {
        const blendRate = driftNow.isPowerDrifting ? 3.2 : (isDrifting ? 4.2 : 8.5);
        const accelStep = Math.min(1, (bikeAccel / Math.max(maxSpeed, 1)) * dt * 2.5);
        const speedBlend = lerp(curSpeed, maxSpeed * Math.min(1, inputMag), accelStep);
        const headVx = -Math.sin(phys.yaw) * speedBlend;
        const headVz = -Math.cos(phys.yaw) * speedBlend;
        phys.vx = lerp(phys.vx, headVx, Math.min(1, blendRate * dt));
        phys.vz = lerp(phys.vz, headVz, Math.min(1, blendRate * dt));
        if (curSpeed < 1.0) {
          phys.vx = lerp(phys.vx, targetVx, Math.min(1, dt * 6));
          phys.vz = lerp(phys.vz, targetVz, Math.min(1, dt * 6));
        }
      }
      return steerVisual;
    }

    if (stuntSnap.isPowerDrifting) stunts.resetDriftState(true);
    const targetVx = hasMoveInput ? wishX * maxSpeed : 0;
    const targetVz = hasMoveInput ? wishZ * maxSpeed : 0;
    const rate = hasMoveInput ? TUNING.footAccel : TUNING.footDecel;
    const dx = targetVx - phys.vx;
    const dz = targetVz - phys.vz;
    const dMag = Math.hypot(dx, dz);
    const step = rate * dt;
    if (dMag <= step) {
      phys.vx = targetVx;
      phys.vz = targetVz;
    } else if (dMag > 1e-6) {
      phys.vx += (dx / dMag) * step;
      phys.vz += (dz / dMag) * step;
    }

    const speed2D = Math.hypot(phys.vx, phys.vz);
    if (speed2D > 0.25) {
      const targetYaw = Math.atan2(-phys.vx, -phys.vz);
      phys.yaw = wrapAngle(phys.yaw + wrapAngle(targetYaw - phys.yaw) * Math.min(1, dt * 14));
    }
    return steerVisual;
  }

  function stepWorldInteractions(dt, radius, speedBeforeCollision, blocked) {
    const effectiveY = (!phys.isGrounded && phys.vy > 0)
      ? Math.max(phys.y, phys.y + phys.vy * dt)
      : phys.y;

    if (!isBusted && typeof ambient?.checkTurkeyRunOver === 'function') {
      const turkeyRes = ambient.checkTurkeyRunOver(phys.x, phys.z, speedBeforeCollision, phys.vx, phys.vz, phys.isBiking, effectiveY);
      if (turkeyRes?.hit) {
        handleTurkeySplat(turkeyRes);
      }
    }

    if (ambient && typeof ambient.checkCollisions === 'function' && !isBusted) {
      const hit = ambient.checkCollisions(phys.x, phys.z, radius, speedBeforeCollision, phys.isBiking, effectiveY);
      const hitObj = Array.isArray(hit) ? hit[0] : hit;
      const collided = Boolean(hitObj && (hitObj === true || (hitObj.hit !== false && hitObj.collided !== false)));
      const hitType = String(hitObj?.type || hitObj?.kind || '').toLowerCase();

      if (collided && hitType === 'turkey_splat') {
        handleTurkeySplat(hitObj);
      } else {
        const isBikerHit = hitType === 'biker';
        if (collided && isBikerHit) {
          engine?.addShake?.(0.5, 0.3);
          bus.emit('toy:pileup', {
            count: hitObj?.pileupCount || 1,
            x: phys.x,
            z: phys.z,
          });
          emitter.spawnBurst(phys.x, phys.y + 0.65, phys.z, 10, [P.aggieGold, 0xffffff, 0xff6b35], [2.5, 6.0], [1.5, 4.0], [0.45, 0.85], [0.25, 0.5]);
        }

        if (collided && speedBeforeCollision > TUNING.ragdollSpeedThreshold) {
          const msg =
            hitObj?.message ||
            (isBikerHit ? 'Silo roundabout bike pileup! 🚲💥' : 'High-speed Davis collision wipeout! 💥');
          triggerRagdoll(hitObj?.nx ?? 0, hitObj?.nz ?? 0, msg);
        } else if (collided && hitObj && Number.isFinite(hitObj.nx) && Number.isFinite(hitObj.nz)) {
          phys.x += hitObj.nx * 0.25;
          phys.z += hitObj.nz * 0.25;
        }
      }
    }

    /** @type {number | null} */
    let busRoofY = null;
    if (!isBusted && typeof unitrans?.checkBusInteraction === 'function') {
      const busRes = unitrans.checkBusInteraction(phys.x, phys.y, phys.z, speedBeforeCollision);
      if (busRes?.ridingBus) {
        if (Number.isFinite(busRes.vx)) phys.x += busRes.vx * dt;
        if (Number.isFinite(busRes.vz)) phys.z += busRes.vz * dt;
        if (Number.isFinite(busRes.roofY)) busRoofY = busRes.roofY;
      } else if (busRes?.hit) {
        const bnx = Number.isFinite(busRes.nx) ? busRes.nx : 0;
        const bnz = Number.isFinite(busRes.nz) ? busRes.nz : 0;
        const push = Number.isFinite(busRes.pen) ? Math.max(0.35, busRes.pen) : 0.65;
        phys.x += bnx * push;
        phys.z += bnz * push;
        const vn = phys.vx * bnx + phys.vz * bnz;
        if (vn < 0) {
          phys.vx -= vn * bnx;
          phys.vz -= vn * bnz;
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

    if (!isBusted && ragdollTimer <= 0) {
      const curSpd = Math.hypot(phys.vx, phys.vz);

      if (stunts.canLaunchRamp() && curSpd > 3.5) {
        const rampHit = toys?.checkRampLaunch?.(phys.x, phys.z, phys.y, curSpd);
        if (rampHit) {
          stunts.onRampLaunch(rampHit, {
            phys,
            curSpd,
            blocked,
            spaceHeld: keys.has('Space') || virtualJumpDown,
            bikeSpec,
            pose,
          });
        }
      }

      if (boostPadCooldown <= 0) {
        const padHit = toys?.checkBoostPad?.(phys.x, phys.z);
        if (padHit) {
          boostPadTimer = 2.2;
          boostPadCooldown = 0.35;
          const spdNow = Math.hypot(phys.vx, phys.vz);
          const dirX = spdNow > 0.5 ? phys.vx / spdNow : -Math.sin(phys.yaw);
          const dirZ = spdNow > 0.5 ? phys.vz / spdNow : -Math.cos(phys.yaw);
          const baseRef = phys.isBiking ? getActiveBikeBaseSpeed() : TUNING.sprintSpeed;
          const surgedSpd = Math.min(62, Math.max(spdNow + 10.0, baseRef + 16.0));
          phys.vx = dirX * surgedSpd;
          phys.vz = dirZ * surgedSpd;
          engine?.addShake?.(0.32, 0.24);
          emitter.spawnBurst(phys.x, phys.y + 0.35, phys.z, 14, [0x00e5ff, P.aggieGold, 0xffffff], [3.2, 7.5], [1.5, 4.5], [0.55, 1.0], [0.28, 0.55]);
          const padName = (typeof padHit === 'string' ? padHit : padHit?.padName || padHit?.name || padHit?.pad?.name) || 'Turbo Boost Pad';
          bus.emit('toy:boost', { padName });
        }
      }

      const tokenRes = toys?.collectTokensNear?.(phys.x, phys.y, phys.z, phys.isBiking ? 3.8 : 2.6);
      const collectedNow =
        typeof tokenRes === 'number'
          ? tokenRes
          : Array.isArray(tokenRes)
            ? tokenRes.length
            : (tokenRes?.collectedCount ?? tokenRes?.collected ?? tokenRes?.count ?? 0);
      if (collectedNow > 0) {
        tokensCollected += collectedNow;
        emitter.spawnBurst(phys.x, phys.y + 1.0, phys.z, 10, [P.aggieGold, 0xfff3a0, 0xffffff], [2.0, 5.2], [1.5, 4.0], [0.42, 0.82], [0.28, 0.5]);
        const spdNow = Math.hypot(phys.vx, phys.vz);
        if (spdNow > 1.0) {
          const kickScale = Math.min(60, spdNow + 2.4) / spdNow;
          phys.vx *= kickScale;
          phys.vz *= kickScale;
        }
      }
    }

    return busRoofY;
  }

  function update(rawDt) {
    const dt = clamp(Number.isFinite(rawDt) ? rawDt : 0.016, 0, 0.1);

    if (stepTransitRide(dt)) return;

    stunts.tickTimers(dt);
    if (caffeineTimer > 0) caffeineTimer = Math.max(0, caffeineTimer - dt);
    if (methaneTimer > 0) methaneTimer = Math.max(0, methaneTimer - dt);
    if (boostPadTimer > 0) boostPadTimer = Math.max(0, boostPadTimer - dt);
    if (surgeTimer > 0) {
      surgeTimer = Math.max(0, surgeTimer - dt);
      if (surgeTimer === 0) surgeBonusSpeed = 0;
    }
    if (boostPadCooldown > 0) boostPadCooldown = Math.max(0, boostPadCooldown - dt);
    if (bellCooldown > 0) bellCooldown = Math.max(0, bellCooldown - dt);
    if (ragdollCooldown > 0 && ragdollTimer <= 0) ragdollCooldown = Math.max(0, ragdollCooldown - dt);

    const blocked = modalOpen || adShowing;
    if (stunts.isGrinding()) {
      const stillGrinding = stunts.stepGrind(dt, toys, { phys, blocked, keys, isBusted, ragdollTimer });
      if (stillGrinding) {
        const tokenRes = toys?.collectTokensNear?.(phys.x, phys.y, phys.z, 3.8);
        const collectedNow = typeof tokenRes === 'number' ? tokenRes : (tokenRes?.collectedCount ?? 0);
        if (collectedNow > 0) tokensCollected += collectedNow;
        groundY = sampleGround(phys.x, phys.z);
        const spd = Math.hypot(phys.vx, phys.vz);
        animPhase += dt * (2.5 + spd * 1.45);
        engine?.setSpeedRatio?.(Math.min(1.4, spd / TUNING.rustyBikeSpeed));
        const snap = stunts.getSnapshot();
        updatePlayerVisuals(
          visuals,
          emitter,
          {
            dt,
            x: phys.x,
            y: phys.y,
            z: phys.z,
            yaw: phys.yaw,
            speed: spd,
            steerInput: 0,
            heightAboveGround: Math.max(0, phys.y - groundY),
            isBiking: phys.isBiking,
            isGrounded: false,
            isDrifting: false,
            isPowerDrifting: false,
            driftTier: 0,
            driftDir: 0,
            nitroActive,
            lightsOn,
            carryingRegisterId,
            animPhase,
            airStunt: stunts.airStunt,
            vy: 0,
            ragdollTimer,
            ragdollSpinVelX,
            ragdollSpinVelZ,
            barspinAnim: snap.barspinAnim,
            tailwhipAnim: snap.tailwhipAnim,
            supermanHold: snap.supermanHold,
            tabletopHold: snap.tabletopHold,
            manualMode: 'none',
            grindMode: snap.grindMode,
            grindSide: snap.grindSide,
            methaneTimer,
            driftBoostTimer: snap.driftBoostTimer,
            boostPadTimer,
            surgeTimer,
            crimeCaffeineActive,
            caffeineTimer,
          },
          pose,
        );
        emitPlayerMove();
        return;
      }
    }

    const steerVisual = stepMovement(dt, blocked, stunts.getSnapshot().driftBoostTimer);

    const speedBeforeCollision = Math.hypot(phys.vx, phys.vz);
    const radius = phys.isBiking ? TUNING.bikeRadius : TUNING.footRadius;
    const stepDist = speedBeforeCollision * dt;
    const subSteps = noclipActive ? 1 : Math.max(1, Math.min(6, Math.ceil(stepDist / 0.32)));
    const subDt = dt / subSteps;
    const frameCols = !noclipActive && typeof getColliders === 'function'
      ? getColliders(phys.x, phys.z, TUNING.colliderQueryRadius + stepDist + 1, frameColliders)
      : null;

    let maxWallImpact = 0;
    let wallNx = 0;
    let wallNz = 0;
    const clearanceH = phys.isBiking ? 1.95 : 1.8;
    for (let s = 0; s < subSteps; s++) {
      phys.x += phys.vx * subDt;
      phys.z += phys.vz * subDt;
      if (!noclipActive) guardDeck(phys,radius);
      if (!noclipActive && frameCols) {
        const hit = resolveHorizontalCollisions(phys, radius, clearanceH, frameCols, hitScratch);
        if (hit.maxImpact > maxWallImpact) {
          maxWallImpact = hit.maxImpact;
          wallNx = hit.nx;
          wallNz = hit.nz;
        }
      }
    }
    if (!godModeActive && maxWallImpact > TUNING.ragdollSpeedThreshold && !isBusted) {
      triggerRagdoll(wallNx, wallNz, 'Slammed into a wall at full bike speed! 💥');
    }

    const busRoofY = stepWorldInteractions(dt, radius, speedBeforeCollision, blocked);

    const prevY = phys.y;
    groundY = sampleGround(phys.x, phys.z, prevY);
    isInWater = checkWater(phys.x, phys.z, groundY);
    const waterSurfaceY = Number.isFinite(terrain?.waterLevel) ? terrain.waterLevel : -1.6;
    const baseFloorY = isInWater ? Math.max(groundY, waterSurfaceY - 0.75) : groundY;
    const roofFloorY = !noclipActive && frameCols ? getColliderRoofFloorY(phys.x, phys.z, prevY, frameCols) : -Infinity;
    let floorY = roofFloorY > baseFloorY ? roofFloorY : baseFloorY;
    if (busRoofY !== null && busRoofY > floorY) floorY = busRoofY;

    const wasAirborne = !phys.isGrounded;
    const prevGrounded = phys.isGrounded;
    stunts.recordFloorMetrics(floorY, roofFloorY, baseFloorY, prevGrounded);
    const groundSnapTol = (busRoofY !== null || roofFloorY > baseFloorY) ? 0.28 : 0.02;

    if (!phys.isGrounded || phys.y > floorY + groundSnapTol) {
      if (!wasAirborne) {
        stunts.setJumpStartedOnRoof(roofFloorY > baseFloorY + 2.5);
      }
      stunts.applyHopCharge(dt, phys, blocked, isBusted, ragdollTimer, keys.has('Space') || virtualJumpDown, bikeSpec.stuntPop);

      phys.vy -= TUNING.gravity * dt;
      phys.y += phys.vy * dt;

      if (
        phys.isBiking &&
        !noclipActive &&
        !launch &&
        ragdollTimer <= 0 &&
        !isBusted &&
        phys.vy <= 3.0 &&
        stunts.canEnterGrind()
      ) {
        const railHit = toys?.findGrindRail?.(phys.x, phys.y, phys.z, phys.vx, phys.vz, {
          snapRadius: 1.45,
          minUpTol: -0.65,
          maxUpTol: 0.95,
          excludeRailId: stunts.getLastGrindRailId(),
        });
        if (railHit) {
          const mode = (keys.has('KeyX') || keys.has('KeyC') || Math.abs(steerVisual) > 0.35) ? 'feeble' : '50-50';
          stunts.startGrind(railHit, { phys, mode, pose });
        }
      }

      const ceilY = !noclipActive && frameCols ? getColliderCeilingY(phys.x, phys.z, prevY, clearanceH, frameCols) : Infinity;
      if (Number.isFinite(ceilY) && phys.y + clearanceH > ceilY) {
        phys.y = Math.max(floorY, ceilY - clearanceH);
        if (phys.vy > 0) phys.vy = 0;
      }

      if (!stunts.isGrinding()) {
        stunts.stepAirborneStunts(dt, {
          phys,
          floorY,
          roofFloorY,
          baseFloorY,
          wasGrounded: prevGrounded,
          blocked,
          isBusted,
          ragdollTimer,
          hasRide: Boolean(ride),
          keys,
          virtualDx,
          virtualDz,
          stuntPop: bikeSpec.stuntPop,
        });

        if (phys.y <= floorY) {
          phys.y = floorY;
          phys.vy = 0;
          phys.isGrounded = true;
          stunts.setJumpStartedOnRoof(false);
          if (launch) {
            const km = Math.hypot(phys.x - launch.x, phys.z - launch.z) / 1000;
            launch = null;
            phys.vx *= 0.15;
            phys.vz *= 0.15;
            ragdollTimer = 1.4;
            engine?.addShake?.(1.2, 0.8);
            bus.emit('toast', { text: `You flew ${km.toFixed(2)} km. The herd thanks you for your cooperation. 🐄`, tone: 'bad' });
          }
        }
      }
    } else {
      phys.y = floorY;
      phys.vy = 0;
      phys.isGrounded = true;
      stunts.setJumpStartedOnRoof(false);
    }

    stunts.decayAirHoldOnGround(dt, phys.isGrounded, isBusted, ragdollTimer);

    if (wasAirborne && phys.isGrounded) {
      stunts.evaluateLanding({
        phys,
        isBusted,
        ragdollTimer,
        godModeActive,
        busRoofY,
        roofFloorY,
        baseFloorY,
        triggerRagdoll,
      });
    }

    const speed = Math.hypot(phys.vx, phys.vz);
    stunts.updateGroundManualAndCombo(dt, { phys, speed, blocked, keys, isBusted, ragdollTimer });

    animPhase += dt * (2.5 + speed * 1.45);
    engine?.setSpeedRatio?.(Math.min(1.4, speed / TUNING.rustyBikeSpeed));

    const snap = stunts.getSnapshot();
    updatePlayerVisuals(
      visuals,
      emitter,
      {
        dt,
        x: phys.x,
        y: phys.y,
        z: phys.z,
        yaw: phys.yaw,
        speed,
        steerInput: steerVisual,
        heightAboveGround: Math.max(0, phys.y - floorY),
        isBiking: phys.isBiking,
        isGrounded: phys.isGrounded,
        isDrifting,
        isPowerDrifting: snap.isPowerDrifting,
        driftTier: snap.driftTier,
        driftDir: snap.driftDir,
        nitroActive,
        lightsOn,
        carryingRegisterId,
        animPhase,
        airStunt: stunts.airStunt,
        vy: phys.vy,
        ragdollTimer,
        ragdollSpinVelX,
        ragdollSpinVelZ,
        barspinAnim: snap.barspinAnim,
        tailwhipAnim: snap.tailwhipAnim,
        supermanHold: snap.supermanHold,
        tabletopHold: snap.tabletopHold,
        manualMode: snap.manualMode,
        grindMode: snap.grindMode,
        grindSide: snap.grindSide,
        methaneTimer,
        driftBoostTimer: snap.driftBoostTimer,
        boostPadTimer,
        surgeTimer,
        crimeCaffeineActive,
        caffeineTimer,
      },
      pose,
    );

    emitPlayerMove();
  }

  function getState() {
    const snap = stunts.getSnapshot();
    const rawStyle = bikeSpec.frameStyle || 'rusty';
    const bikeFrame = (hasCargoEbike || nitroActive) && rawStyle === 'rusty' ? 'cargo' : rawStyle;
    const defaultFrameHex =
      bikeFrame === 'cargo'
        ? P.aggieNavy
        : bikeFrame === 'cruiser'
          ? P.aggieGold
          : bikeFrame === 'bmx'
            ? 0xd93829
            : bikeFrame === 'fixie'
              ? 0x1e2430
              : 0x9b4b2b;
    const bikeCowPrint = isCowColor(bikeColorVal);
    const bikeHex = bikeCowPrint ? 0xf7f5ef : resolveColorHex(bikeColorVal, BIKE_COLOR_HEX, defaultFrameHex);
    const hoodieHex = resolveColorHex(hoodieColorVal, HOODIE_COLOR_HEX, P.aggieNavy);
    const activeTrick =
      snap.grindMode === 'feeble'
        ? 'feeble'
        : snap.grindMode === '50-50'
          ? '50-50'
          : snap.barspinAnim > 0.02
            ? 'bar'
            : snap.tailwhipAnim > 0.02
              ? 'whip'
              : snap.supermanHold > 0.2
                ? 'super'
                : snap.tabletopHold > 0.2
                  ? 'table'
                  : snap.manualMode === 'manual'
                    ? 'manual'
                    : snap.manualMode === 'nose'
                      ? 'nose'
                      : '';
    return {
      x: phys.x,
      y: phys.y,
      z: phys.z,
      vx: phys.vx,
      vz: phys.vz,
      yaw: phys.yaw,
      speed: Math.hypot(phys.vx, phys.vz),
      isBiking: phys.isBiking,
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
      driftCharge: snap.driftCharge,
      driftTier: snap.driftTier,
      isAirborne: !phys.isGrounded,
      boostPadTimer,
      driftBoostTimer: snap.driftBoostTimer,
      tokensCollected,
      lightsOn,
      equippedBike: equippedBikeId,
      bikeFrame,
      bikeHex,
      bikeCowPrint,
      hoodieHex,
      accessory: accessoryId,
      airSpin: pose.visualSpin,
      airFlip: pose.visualFlip,
      leanRoll: pose.visualRoll + pose.currentLean + (phys.isBiking ? snap.tabletopHold * 0.92 : 0),
      wheeliePitch: pose.wheeliePitch,
      activeTrick,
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

  applyGarageVisuals();
  visuals.root.position.set(phys.x, phys.y, phys.z);
  visuals.root.rotation.y = phys.yaw;

  return {
    update,
    getState,
    setVirtualInput,
    setVirtualJump,
    setVirtualShift,
    setVirtualThrottle,
    toggleBike,
    toggleLights,
    ringBell,
    requestUnitransStop,
    applyCaffeineBoost,
    applyMethaneBoost,
    applySpeedSurge,
    teleportTo,
    getMesh: () => visuals.root,
    dispose,
  };
}
