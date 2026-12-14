/**
 * Freestyle BMX / Parkour trick engine, combo chain scoring, Power Drift Mini-Turbo,
 * and ground balance manuals (`F` / `C` / `V` / `X` + touch inputs) for Aggie Simulator.
 */
import { STYLE_GUIDE } from '../../contracts/STYLE_GUIDE.js';
import { checkCentennialManualCorridor, evaluateSignatureAirGaps } from '../world/toys.js';

const P = STYLE_GUIDE.palette;
const COMBO_WINDOW_S = 3.2;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/**
 * Create the self-contained stunt, drift, manual, and combo subsystem.
 * @param {{ bus: any, engine: any, spawnBurst: Function, initialX: number, initialZ: number }} opts
 */
export function createStuntSystem({ bus, engine, spawnBurst, initialX, initialZ }) {
  // Power Drift + Mini-Turbo state
  let isPowerDrifting = false;
  let driftCharge = 0;
  let driftTier = 0;
  let driftDir = 0;
  let driftStraightenTimer = 0;
  let driftBoostTimer = 0;
  let driftBoostMult = 1;
  let lastDriftEmitActive = false;
  let lastDriftEmitTier = 0;
  let lastDriftEmitCharge = 0;
  let driftEmitTimer = 0;

  // Airtime trick state
  const airStunt = {
    active: false,
    airTime: 0,
    spinRad: 0,
    flipRad: 0,
    rampName: /** @type {string | null} */ (null),
    startX: initialX,
    startZ: initialZ,
    isRamp: false,
    lipPop: false,
    barspinCount: 0,
    tailwhipCount: 0,
    supermanDone: false,
    tabletopDone: false,
    wasOnRoof: false,
  };

  let jumpStartX = initialX;
  let jumpStartZ = initialZ;
  let rampLaunchCooldown = 0;
  let hopChargeTimer = 0;
  let trickClock = 0;
  let lastJumpPressAt = -10;
  let lastRampLaunchAt = -10;
  let lastRampBaseVy = 0;
  let lastFloorY = 0;
  let lastRoofFloorY = -Infinity;
  let lastBaseFloorY = 0;
  let jumpStartedOnRoof = false;

  // Articulated trick timers & holds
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

  // Ground manual / nose-manual state
  /** @type {'none' | 'manual' | 'nose'} */
  let manualMode = 'none';
  let manualTime = 0;
  let manualAwardedInLink = false;
  let touchManualDown = false;
  let touchManualTimer = 0;

  // Freestyle Combo Chain
  let activeComboWindowS = COMBO_WINDOW_S;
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

  // Rail / Ledge / Curb Grinding state (50-50 & Feeble)
  const grindState = {
    active: false,
    mode: /** @type {'none' | '50-50' | 'feeble'} */ ('none'),
    railId: /** @type {string | null} */ (null),
    railName: '',
    s: 0,
    len2D: 0,
    dir: 1,
    speed: 0,
    time: 0,
    tickAccum: 0,
    side: 1,
  };
  let grindCooldown = 0;
  /** @type {string | null} */
  let lastGrindRailId = null;

  // Named Gap tracking (Centennial Walk Manual distance, Roadblock Clear)
  let centennialManualDist = 0;
  let centennialManualAwarded = false;
  let roadblockClearedInAir = false;

  function emitDriftState(force = false) {
    const normCharge = Number(clamp(driftCharge / 2.2, 0, 1).toFixed(3));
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
      timerRatio: clamp(comboTimer / activeComboWindowS, 0, 1),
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
    comboMult = comboChain.length === 0 ? Math.min(12, 1 + (multStep - 1)) : Math.min(12, comboMult + multStep);
    comboPoints += scaledPts;
    comboTimer = activeComboWindowS;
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

  /** @param {{ phys: { x: number, y: number, z: number, vx: number, vz: number, yaw: number, isBiking: boolean }, isBusted: boolean, ragdollTimer: number, bikeDriftStat: number, baseBikeSpeed: number, pose: { wheeliePitch: number } }} ctx */
  function releasePowerDrift(ctx) {
    const tier = driftTier;
    resetDriftState(true);
    const { phys, isBusted, ragdollTimer, bikeDriftStat, baseBikeSpeed, pose } = ctx;
    if (tier >= 1 && phys.isBiking && !isBusted && ragdollTimer <= 0) {
      driftBoostTimer = 1.0 + tier * 0.55;
      driftBoostMult = 1.18 + tier * 0.09 * Math.min(1.25, bikeDriftStat);
      const fx = -Math.sin(phys.yaw);
      const fz = -Math.cos(phys.yaw);
      const curSpd = Math.hypot(phys.vx, phys.vz);
      const targetSpd = Math.max(curSpd + 4.5 + tier * 2.5, baseBikeSpeed * driftBoostMult * 0.88);
      phys.vx = fx * targetSpd;
      phys.vz = fz * targetSpd;
      pose.wheeliePitch = Math.max(pose.wheeliePitch, 0.22 + tier * 0.06);
      engine?.addShake?.(0.25 + tier * 0.12, 0.25);
      spawnBurst(
        phys.x - fx * 0.85,
        phys.y + 0.35,
        phys.z - fz * 0.85,
        10 + tier * 4,
        tier === 3 ? [P.aggieGold, 0xfff3a0, 0xffffff] : tier === 2 ? [0xff8c00, P.aggieGold, 0xffe066] : [0x00e5ff, P.aggieGold, 0xffffff],
        [2.5, 6.5],
        [1.2, 3.8],
        [0.55, 1.05],
        [0.28, 0.55],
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
        x: phys.x,
        z: phys.z,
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
    touchManualDown = false;
    touchManualTimer = 0;
    centennialManualDist = 0;
    centennialManualAwarded = false;
    grindState.active = false;
    grindState.mode = 'none';
    grindState.railId = null;
    grindState.time = 0;
    grindState.tickAccum = 0;
    roadblockClearedInAir = false;
  }

  /** @param {{ phys: { y: number, isGrounded: boolean }, hasRide: boolean, isBusted: boolean, ragdollTimer: number }} ctx */
  function ensureAirStuntActive(ctx, minClearance = 0.14) {
    if (ctx.hasRide || ctx.isBusted || ctx.ragdollTimer > 0 || ctx.phys.isGrounded) return false;
    if ((ctx.phys.y - lastFloorY) <= minClearance) return false;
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

  /** @param {{ phys: { x: number, y: number, z: number, vx: number, vz: number, yaw: number, isBiking: boolean, isGrounded: boolean }, hasRide: boolean, isBusted: boolean, ragdollTimer: number, modalOpen: boolean, adShowing: boolean, pose: { wheeliePitch: number } }} ctx */
  function triggerBarspin(ctx) {
    const { phys } = ctx;
    if (ctx.hasRide || ctx.isBusted || ctx.ragdollTimer > 0 || ctx.modalOpen || ctx.adShowing) return false;
    if (grindState.active) {
      if (barspinTimer > 0.06) return false;
      barspinTimer = 0.34;
      barspinAnim = 0;
      const comboRes = addComboEntry(200, ['GRIND BARSPIN'], 'GRIND BARSPIN', 'CLEAN');
      bus.emit('stunt:trick', {
        title: 'GRIND BARSPIN!',
        subtitle: grindState.railName.toUpperCase(),
        points: comboRes.points,
        grade: 'CLEAN',
        comboMult: comboRes.comboMult,
        comboTotal: comboRes.comboTotal,
        tricks: ['GRIND BARSPIN'],
        x: phys.x,
        z: phys.z,
      });
    } else if (!phys.isGrounded) {
      if (!ensureAirStuntActive(ctx, 0.14)) return false;
      if (barspinTimer > 0.06) return false;
      airStunt.barspinCount += 1;
      barspinTimer = 0.34;
      barspinAnim = 0;
    } else if (phys.isBiking && Math.hypot(phys.vx, phys.vz) > 2.5 && !isPowerDrifting) {
      if (barspinTimer > 0.06) return false;
      barspinTimer = 0.34;
      barspinAnim = 0;
      ctx.pose.wheeliePitch = Math.max(ctx.pose.wheeliePitch, 0.28);
      const comboRes = addComboEntry(100, ['HOP BARSPIN'], 'HOP BARSPIN', 'CLEAN');
      bus.emit('stunt:trick', {
        title: 'HOP BARSPIN!',
        subtitle: 'FLATGROUND',
        points: comboRes.points,
        grade: 'CLEAN',
        comboMult: comboRes.comboMult,
        comboTotal: comboRes.comboTotal,
        tricks: ['HOP BARSPIN'],
        x: phys.x,
        z: phys.z,
      });
    } else {
      return false;
    }
    const fx = -Math.sin(phys.yaw);
    const fz = -Math.cos(phys.yaw);
    spawnBurst(
      phys.x + fx * (phys.isBiking ? 0.52 : 0.15),
      phys.y + (phys.isBiking ? 1.05 : 1.35),
      phys.z + fz * (phys.isBiking ? 0.52 : 0.15),
      8,
      [P.aggieGold, 0xfff3a0, 0xffffff],
      [1.8, 4.2],
      [0.8, 2.5],
      [0.32, 0.62],
      [0.2, 0.38],
      true,
    );
    return true;
  }

  /** @param {{ phys: { x: number, y: number, z: number, yaw: number, isGrounded: boolean }, hasRide: boolean, isBusted: boolean, ragdollTimer: number, modalOpen: boolean, adShowing: boolean }} ctx */
  function triggerTailwhip(ctx) {
    const { phys } = ctx;
    if (ctx.hasRide || ctx.isBusted || ctx.ragdollTimer > 0 || ctx.modalOpen || ctx.adShowing) return false;
    if (phys.isGrounded || !ensureAirStuntActive(ctx, 0.14)) return false;
    if (tailwhipTimer > 0.06) return false;
    airStunt.tailwhipCount += 1;
    tailwhipTimer = 0.42;
    tailwhipAnim = 0;
    const fx = -Math.sin(phys.yaw);
    const fz = -Math.cos(phys.yaw);
    spawnBurst(
      phys.x - fx * 0.45,
      phys.y + 0.5,
      phys.z - fz * 0.45,
      8,
      [0x00e5ff, P.aggieGold, 0xffffff],
      [2.0, 4.5],
      [0.6, 2.2],
      [0.3, 0.58],
      [0.2, 0.36],
      true,
    );
    return true;
  }

  function handleInputTrick(d, ctx) {
    if (ctx.hasRide || ctx.isBusted || ctx.modalOpen || ctx.adShowing || ctx.ragdollTimer > 0) return;
    let trick = typeof d?.trick === 'string' ? d.trick.toLowerCase() : '';
    if (grindState.active && (!trick || trick === 'grind')) {
      switchGrindStyle(ctx);
      return;
    }
    if (!trick) {
      if (ctx.phys.isGrounded && ctx.phys.isBiking) {
        trick = Math.hypot(ctx.phys.vx, ctx.phys.vz) > 2.5 && trickCycleIdx % 2 === 0 ? 'barspin' : 'manual';
      } else {
        const airCycle = ['barspin', 'tailwhip', 'superman', 'tabletop'];
        trick = airCycle[trickCycleIdx % airCycle.length];
      }
      trickCycleIdx = (trickCycleIdx + 1) % 4;
    }
    if (trick === 'barspin') {
      triggerBarspin(ctx);
    } else if (trick === 'tailwhip') {
      triggerTailwhip(ctx);
    } else if (trick === 'grind') {
      if (grindState.active) {
        switchGrindStyle(ctx);
      }
    } else if (trick === 'superman') {
      if (d?.down === false) {
        supermanTouchDown = false;
        supermanPulseTimer = 0;
      } else if (d?.down === true) {
        supermanTouchDown = true;
        ensureAirStuntActive(ctx, 0.14);
      } else {
        supermanPulseTimer = 0.36;
        ensureAirStuntActive(ctx, 0.14);
      }
    } else if (trick === 'tabletop') {
      if (d?.down === false) {
        tabletopTouchDown = false;
        tabletopPulseTimer = 0;
      } else if (d?.down === true) {
        tabletopTouchDown = true;
        ensureAirStuntActive(ctx, 0.14);
      } else {
        tabletopPulseTimer = 0.36;
        ensureAirStuntActive(ctx, 0.14);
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
  }

  function clearTouchHolds() {
    supermanTouchDown = false;
    tabletopTouchDown = false;
    touchManualDown = false;
  }

  function tickTimers(dt) {
    trickClock += dt;
    if (driftBoostTimer > 0) {
      driftBoostTimer = Math.max(0, driftBoostTimer - dt);
      if (driftBoostTimer === 0) driftBoostMult = 1;
    }
    if (rampLaunchCooldown > 0) rampLaunchCooldown = Math.max(0, rampLaunchCooldown - dt);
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
    if (grindCooldown > 0) grindCooldown = Math.max(0, grindCooldown - dt);
    driftEmitTimer += dt;
  }

  /**
   * Release the active rail grind into flight (end of rail or pop-off).
   * @param {{ x: number, y: number, z: number, vx: number, vz: number, vy: number, yaw: number, isGrounded: boolean }} phys
   * @param {boolean} exitPop
   */
  function endGrind(phys, exitPop) {
    if (!grindState.active) return;
    lastGrindRailId = grindState.railId;
    grindCooldown = 0.26;
    grindState.active = false;
    grindState.mode = 'none';
    grindState.railId = null;
    grindState.time = 0;
    grindState.tickAccum = 0;
    phys.isGrounded = false;
    jumpStartX = phys.x;
    jumpStartZ = phys.z;
    jumpStartedOnRoof = false;
    if (exitPop) {
      phys.vy = Math.max(phys.vy, 2.4);
    }
  }

  /**
   * Lock onto a grind rail/ledge/curb into a 50-50 or Feeble grind, preserving & extending combos.
   * @param {any} hit
   * @param {{ phys: any, mode: '50-50' | 'feeble', pose: any }} ctx
   */
  function startGrind(hit, { phys, mode, pose }) {
    if (!hit || !phys?.isBiking) return false;
    if (airStunt.active) {
      scoreAirStuntIntoCombo({ phys, busRoofY: null, roofFloorY: -Infinity, baseFloorY: hit.y, requireTrickOrLongAir: true });
      resetAirStunt();
    }
    if (isPowerDrifting) resetDriftState(true);
    manualMode = 'none';
    manualTime = 0;
    manualAwardedInLink = false;
    hopChargeTimer = 0;

    const entrySpeed = Math.max(Math.hypot(phys.vx, phys.vz), 16.5);
    grindState.active = true;
    grindState.mode = mode === 'feeble' ? 'feeble' : '50-50';
    grindState.railId = hit.railId;
    grindState.railName = hit.railName;
    grindState.s = hit.s;
    grindState.len2D = hit.len2D;
    grindState.dir = hit.dir;
    grindState.speed = Math.min(48, entrySpeed);
    grindState.time = 0;
    grindState.tickAccum = 0;
    grindState.side = Math.random() < 0.5 ? -1 : 1;

    phys.x = hit.x;
    phys.y = hit.y;
    phys.z = hit.z;
    phys.vy = 0;
    phys.yaw = hit.yaw;
    phys.vx = hit.tx * grindState.speed;
    phys.vz = hit.tz * grindState.speed;
    phys.isGrounded = false;
    pose.visualSpin = 0;
    pose.visualFlip = 0;
    pose.visualRoll = 0;
    pose.wheeliePitch = grindState.mode === 'feeble' ? -0.09 : 0;

    const styleName = grindState.mode === 'feeble' ? 'FEEBLE GRIND' : '50-50 GRIND';
    const basePts = grindState.mode === 'feeble' ? 220 : 180;
    const comboRes = addComboEntry(basePts, [styleName], `${styleName} (${hit.railName.toUpperCase()})`, 'CLEAN');
    engine?.addShake?.(0.28, 0.16);
    spawnBurst(
      hit.x,
      hit.y + 0.18,
      hit.z,
      14,
      [P.aggieGold, 0xff8c00, 0xffffff],
      [2.5, 5.8],
      [1.2, 3.6],
      [0.42, 0.78],
      [0.24, 0.45],
      true,
    );
    bus.emit('stunt:trick', {
      title: `${styleName}!`,
      subtitle: `${hit.railName.toUpperCase()}`,
      points: comboRes.points,
      grade: 'CLEAN',
      comboMult: comboRes.comboMult,
      comboTotal: comboRes.comboTotal,
      tricks: [styleName],
      x: hit.x,
      z: hit.z,
    });
    return true;
  }

  /** @param {{ phys: { x: number, y: number, z: number } }} ctx */
  function switchGrindStyle(ctx) {
    if (!grindState.active || grindState.time < 0.18) return false;
    grindState.mode = grindState.mode === '50-50' ? 'feeble' : '50-50';
    grindState.time = 0.02;
    const label = grindState.mode === 'feeble' ? 'FEEBLE SWITCH' : '50-50 SWITCH';
    const comboRes = addComboEntry(160, [label], label, 'CLEAN');
    spawnBurst(
      ctx.phys.x,
      ctx.phys.y + 0.18,
      ctx.phys.z,
      10,
      [P.aggieGold, 0xff8c00, 0xffffff],
      [2.2, 4.8],
      [1.0, 3.0],
      [0.36, 0.68],
      [0.2, 0.4],
      true,
    );
    bus.emit('stunt:trick', {
      title: `${label}!`,
      subtitle: grindState.railName.toUpperCase(),
      points: comboRes.points,
      grade: 'CLEAN',
      comboMult: comboRes.comboMult,
      comboTotal: comboRes.comboTotal,
      tricks: [label],
      x: ctx.phys.x,
      z: ctx.phys.z,
    });
    return true;
  }

  /**
   * Advance active rail grind along the sampled rail polyline.
   * @param {number} dt
   * @param {any} toys
   * @param {{ phys: any, blocked: boolean, keys: Set<string>, isBusted: boolean, ragdollTimer: number }} ctx
   */
  function stepGrind(dt, toys, { phys, blocked, keys, isBusted, ragdollTimer }) {
    if (!grindState.active) return false;
    if (isBusted || ragdollTimer > 0 || !phys.isBiking || !toys?.sampleGrindRail) {
      endGrind(phys, false);
      return false;
    }
    if (blocked) return true;

    grindState.time += dt;
    grindState.s += grindState.dir * grindState.speed * dt;
    const sample = toys.sampleGrindRail(grindState.railId, grindState.s, grindState.dir);
    if (!sample) {
      endGrind(phys, false);
      return false;
    }

    if (sample.ty < -0.01) {
      grindState.speed = Math.min(48, grindState.speed + 6.5 * dt);
    } else if (!keys.has('KeyS') && !keys.has('ArrowDown')) {
      grindState.speed = Math.max(15.5, grindState.speed - 0.8 * dt);
    }

    phys.x = sample.x;
    phys.y = sample.y;
    phys.z = sample.z;
    phys.vy = 0;
    phys.yaw = sample.yaw;
    phys.vx = sample.tx * grindState.speed;
    phys.vz = sample.tz * grindState.speed;
    phys.isGrounded = false;

    if (comboActive) {
      comboTimer = activeComboWindowS;
      grindState.tickAccum += dt;
      if (grindState.tickAccum >= 0.25) {
        grindState.tickAccum -= 0.25;
        comboPoints += grindState.mode === 'feeble' ? 45 : 35;
        emitComboState(false);
      }
    }

    if (sample.ended) {
      endGrind(phys, true);
      return false;
    }
    return true;
  }

  /** @param {{ x: number, y: number, z: number }} phys */
  function markRoadblockClear(phys) {
    roadblockClearedInAir = true;
    const comboRes = addComboEntry(500, ['TAPS ROADBLOCK CLEAR'], 'TAPS ROADBLOCK CLEAR', 'PERFECT');
    roadblockClearedInAir = false;
    spawnBurst(
      phys.x,
      phys.y + 0.5,
      phys.z,
      16,
      [P.aggieGold, 0x00e5ff, 0xffffff],
      [3.0, 6.8],
      [1.8, 4.5],
      [0.45, 0.88],
      [0.28, 0.54],
      true,
    );
    bus.emit('stunt:trick', {
      title: 'TAPS ROADBLOCK CLEAR!',
      subtitle: '4★ PURSUIT GAP',
      points: comboRes.points,
      grade: 'PERFECT',
      comboMult: comboRes.comboMult,
      comboTotal: comboRes.comboTotal,
      tricks: ['TAPS ROADBLOCK CLEAR'],
      x: phys.x,
      z: phys.z,
    });
  }

  function handleJump(ctx) {
    const { phys, isBusted, ragdollTimer, stuntPop, bikeHopVel, footJumpVel, adminJumpMult, pose } = ctx;
    lastJumpPressAt = trickClock;
    if (isBusted || ragdollTimer > 0) return;
    if (grindState.active) {
      endGrind(phys, false);
      hopChargeTimer = 0.18;
      phys.vy = bikeHopVel * stuntPop * adminJumpMult * 1.08;
      pose.wheeliePitch = 0.36;
      spawnBurst(
        phys.x,
        phys.y + 0.2,
        phys.z,
        10,
        [P.aggieGold, 0xff8c00, 0xffffff],
        [2.2, 5.2],
        [1.2, 3.2],
        [0.36, 0.72],
        [0.2, 0.42],
        true,
      );
      return;
    }
    if (!phys.isGrounded && airStunt.active && airStunt.isRamp && !airStunt.lipPop && (trickClock - lastRampLaunchAt) <= 0.25) {
      airStunt.lipPop = true;
      phys.vy += lastRampBaseVy * 0.18;
      pose.wheeliePitch = Math.max(pose.wheeliePitch, 0.48);
      spawnBurst(
        phys.x,
        phys.y + 0.35,
        phys.z,
        10,
        [P.aggieGold, 0xfff3a0, 0xffffff],
        [2.4, 5.5],
        [1.2, 3.4],
        [0.4, 0.78],
        [0.22, 0.45],
        true,
      );
      return;
    }
    if (!phys.isGrounded) return;
    if (isPowerDrifting) resetDriftState(true);
    manualMode = 'none';
    manualTime = 0;
    manualAwardedInLink = false;
    phys.isGrounded = false;
    hopChargeTimer = 0.22;
    jumpStartX = phys.x;
    jumpStartZ = phys.z;
    jumpStartedOnRoof = lastRoofFloorY > lastBaseFloorY + 2.5;
    if (phys.isBiking) {
      phys.vy = bikeHopVel * stuntPop * adminJumpMult;
      pose.wheeliePitch = 0.36;
    } else {
      phys.vy = footJumpVel * adminJumpMult;
    }
  }

  function onRampLaunch(rampHit, ctx) {
    const { phys, curSpd, blocked, spaceHeld, bikeSpec, pose } = ctx;
    rampLaunchCooldown = 0.45;
    if (isPowerDrifting) resetDriftState(true);
    manualMode = 'none';
    manualTime = 0;
    manualAwardedInLink = false;
    hopChargeTimer = 0;
    lastRampLaunchAt = trickClock;
    const launchVy = Number.isFinite(rampHit.launchVy) ? rampHit.launchVy : 14.5;
    const baseLaunchVy = launchVy * (phys.isBiking ? (1 + (bikeSpec.stuntPop - 1) * 0.6) : 1);
    lastRampBaseVy = baseLaunchVy;
    const lipPop = (trickClock - lastJumpPressAt <= 0.25) || (spaceHeld && !blocked);
    const boostSpd = Number.isFinite(rampHit.boostSpeed) ? rampHit.boostSpeed : 34.0;
    const targetSpd = Math.max(curSpd, boostSpd);
    const dirX = curSpd > 0.5 ? phys.vx / curSpd : -Math.sin(phys.yaw);
    const dirZ = curSpd > 0.5 ? phys.vz / curSpd : -Math.cos(phys.yaw);
    phys.vx = dirX * targetSpd;
    phys.vz = dirZ * targetSpd;
    phys.vy = lipPop ? baseLaunchVy * 1.18 : baseLaunchVy;
    phys.isGrounded = false;
    pose.wheeliePitch = lipPop ? 0.48 : 0.42;
    engine?.addShake?.(0.45, 0.25);
    spawnBurst(phys.x, phys.y + 0.3, phys.z, lipPop ? 18 : 12, [P.aggieGold, 0x00e5ff, 0xffffff], [3.0, 7.0], [1.8, 4.8], [0.5, 0.95], [0.28, 0.52]);

    airStunt.active = true;
    airStunt.airTime = 0;
    airStunt.spinRad = 0;
    airStunt.flipRad = 0;
    airStunt.rampName = rampHit?.ramp?.name || rampHit?.name || 'DAVIS RAMP';
    airStunt.startX = phys.x;
    airStunt.startZ = phys.z;
    airStunt.isRamp = true;
    airStunt.lipPop = lipPop;
    airStunt.barspinCount = 0;
    airStunt.tailwhipCount = 0;
    airStunt.supermanDone = false;
    airStunt.tabletopDone = false;
    airStunt.wasOnRoof = jumpStartedOnRoof || lastRoofFloorY > lastBaseFloorY + 2.5;
  }

  function updateDrift(dt, { phys, curSpeed, hasMoveInput, shiftHeld, isSteering, yawDiff, inputX, bikeDriftStat, baseBikeSpeed, pose, isBusted, ragdollTimer }) {
    let drifting = false;
    if (isBusted || ragdollTimer > 0) {
      if (isPowerDrifting) resetDriftState(true);
      return false;
    }
    if (!hasMoveInput) {
      if (isPowerDrifting) {
        if (phys.isGrounded) releasePowerDrift({ phys, isBusted, ragdollTimer, bikeDriftStat, baseBikeSpeed, pose });
        else resetDriftState(true);
      }
      return false;
    }
    const speedOkForDrift = curSpeed > (isPowerDrifting ? 14.0 : 18.0);
    if (phys.isGrounded && shiftHeld && speedOkForDrift) {
      if (isSteering) {
        isPowerDrifting = true;
        drifting = true;
        driftStraightenTimer = 0;
        const rawDir = Math.abs(yawDiff) > 0.08 ? Math.sign(yawDiff) : Math.sign(-inputX);
        if (rawDir !== 0) driftDir = rawDir;
        driftCharge = Math.min(2.2, driftCharge + dt * bikeDriftStat);
        driftTier = driftCharge >= 2.0 ? 3 : driftCharge >= 1.4 ? 2 : driftCharge >= 0.7 ? 1 : 0;
        emitDriftState(false);
      } else if (isPowerDrifting) {
        driftStraightenTimer += dt;
        drifting = true;
        if (driftStraightenTimer >= 0.18) {
          releasePowerDrift({ phys, isBusted, ragdollTimer, bikeDriftStat, baseBikeSpeed, pose });
        }
      }
    } else if (isPowerDrifting) {
      if (phys.isGrounded && (!shiftHeld || !isSteering)) {
        releasePowerDrift({ phys, isBusted, ragdollTimer, bikeDriftStat, baseBikeSpeed, pose });
      } else {
        resetDriftState(true);
      }
    }
    if (curSpeed > 18.0 && Math.abs(yawDiff) > 0.55) {
      drifting = true;
    }
    return drifting;
  }

  function recordFloorMetrics(floorY, roofFloorY, baseFloorY, wasGroundedBeforeStep) {
    lastFloorY = floorY;
    lastRoofFloorY = roofFloorY;
    lastBaseFloorY = baseFloorY;
    if (wasGroundedBeforeStep) {
      jumpStartedOnRoof = roofFloorY > baseFloorY + 2.5;
    }
  }

  function applyHopCharge(dt, phys, blocked, isBusted, ragdollTimer, spaceHeld, stuntPop) {
    if (!phys.isGrounded && !blocked && !isBusted && ragdollTimer <= 0 && spaceHeld && hopChargeTimer > 0 && phys.vy > 0) {
      phys.vy += 14 * (phys.isBiking ? stuntPop : 1) * dt;
      hopChargeTimer = Math.max(0, hopChargeTimer - dt);
    } else {
      hopChargeTimer = 0;
    }
  }

  function stepAirborneStunts(dt, { phys, floorY, roofFloorY, baseFloorY, wasGrounded, blocked, isBusted, ragdollTimer, hasRide, keys, virtualDx, virtualDz = 0, stuntPop }) {
    if (phys.y <= floorY) return;
    if (!airStunt.active && !isBusted && ragdollTimer <= 0 && (phys.y - floorY) > 0.36) {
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
      airStunt.wasOnRoof = jumpStartedOnRoof || !wasGrounded && roofFloorY > baseFloorY + 2.5;
    }
    if (airStunt.active && roofFloorY > baseFloorY + 2.5) {
      airStunt.wasOnRoof = true;
    }
    if (airStunt.active && !isBusted && ragdollTimer <= 0) {
      airStunt.airTime += dt;
      if (!blocked) {
        const trickMult = phys.isBiking ? (0.85 + 0.15 * stuntPop) : 1;
        let spinInput = 0;
        if (keys.has('KeyA') || keys.has('ArrowLeft')) spinInput += 1;
        if (keys.has('KeyD') || keys.has('ArrowRight')) spinInput -= 1;
        if (spinInput === 0 && Math.abs(virtualDx) > 0.25) spinInput = -virtualDx;
        airStunt.spinRad += spinInput * 6.8 * trickMult * dt;

        let flipInput = 0;
        if (keys.has('KeyS') || keys.has('ArrowDown')) flipInput = 1;
        else if (keys.has('KeyW') || keys.has('ArrowUp')) flipInput = -1;
        else if (Math.abs(virtualDz) > 0.32) flipInput = virtualDz;
        airStunt.flipRad += flipInput * 6.4 * trickMult * dt;
      }
    }
    const airClear = (phys.y - floorY) > 0.14;
    const holdCtx = { phys, hasRide, isBusted, ragdollTimer };
    const supermanHeld = !blocked && !isBusted && ragdollTimer <= 0 && airClear && (keys.has('KeyV') || supermanTouchDown || supermanPulseTimer > 0);
    const tabletopHeld = !blocked && !isBusted && ragdollTimer <= 0 && airClear && (keys.has('KeyX') || tabletopTouchDown || tabletopPulseTimer > 0);
    if (supermanHeld) {
      ensureAirStuntActive(holdCtx, 0.14);
      supermanHold = Math.min(1, supermanHold + dt * 7.5);
      supermanHoldTime += dt;
      if (supermanHoldTime >= 0.15) airStunt.supermanDone = true;
    } else {
      supermanHold = Math.max(0, supermanHold - dt * 9.0);
    }
    if (tabletopHeld) {
      ensureAirStuntActive(holdCtx, 0.14);
      tabletopHold = Math.min(1, tabletopHold + dt * 7.5);
      tabletopHoldTime += dt;
      if (tabletopHoldTime >= 0.15) airStunt.tabletopDone = true;
    } else {
      tabletopHold = Math.max(0, tabletopHold - dt * 9.0);
    }
  }

  function decayAirHoldOnGround(dt, isGrounded, isBusted, ragdollTimer) {
    if (!isGrounded && !isBusted && ragdollTimer <= 0) return;
    supermanHold = Math.max(0, supermanHold - dt * 12);
    supermanHoldTime = 0;
    supermanPulseTimer = 0;
    supermanTouchDown = false;
    tabletopHold = Math.max(0, tabletopHold - dt * 12);
    tabletopHoldTime = 0;
    tabletopPulseTimer = 0;
    tabletopTouchDown = false;
  }

  function scoreAirStuntIntoCombo({ phys, busRoofY, roofFloorY, baseFloorY, requireTrickOrLongAir = false }) {
    const dist = Math.hypot(phys.x - airStunt.startX, phys.z - airStunt.startZ);
    const halfSpins = Math.floor((Math.abs(airStunt.spinRad) + 0.35) / Math.PI);
    const spins = Math.floor(halfSpins / 2);
    const frontFlips = airStunt.flipRad < -0.5 ? Math.floor((Math.abs(airStunt.flipRad) + 0.38) / (Math.PI * 2)) : 0;
    const backFlips = airStunt.flipRad > 0.5 ? Math.floor((Math.abs(airStunt.flipRad) + 0.38) / (Math.PI * 2)) : 0;
    const flips = frontFlips + backFlips;
    const sigGaps = evaluateSignatureAirGaps(airStunt.startX, airStunt.startZ, phys.x, phys.z, dist);

    const hasStyleOrSpin =
      airStunt.barspinCount > 0 ||
      airStunt.tailwhipCount > 0 ||
      airStunt.supermanDone ||
      airStunt.tabletopDone ||
      airStunt.lipPop ||
      halfSpins > 0 ||
      flips > 0 ||
      sigGaps.length > 0 ||
      roadblockClearedInAir;

    if (!airStunt.active) return false;
    if (requireTrickOrLongAir && !hasStyleOrSpin) return false;
    if (!requireTrickOrLongAir && airStunt.airTime <= 0.45 && !hasStyleOrSpin) return false;

    const flipErr = Math.abs(wrapAngle(airStunt.flipRad));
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
    } else if (backFlips >= 1 && phys.isBiking && airStunt.tailwhipCount >= 1) {
      trickParts.push('FLIPWHIP');
      consumedBackflip = true;
      consumedTailwhip = true;
      signatureBonus += 150;
    } else if (phys.isBiking && halfSpins >= 2 && airStunt.tailwhipCount >= 1) {
      trickParts.push(`${halfSpins * 180}° TAILWHIP`);
      consumedSpin = true;
      consumedTailwhip = true;
      signatureBonus += 150;
    } else if (phys.isBiking && halfSpins >= 2 && airStunt.barspinCount >= 1) {
      trickParts.push('TRUCKDRIVER');
      consumedSpin = true;
      consumedBarspin = true;
      signatureBonus += 150;
    }

    if (!consumedBackflip && backFlips >= 1 && phys.isBiking && airStunt.tailwhipCount >= 1) {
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
        !phys.isBiking
          ? 'STARGAZER SPREAD'
          : airStunt.barspinCount >= 2
            ? (airStunt.barspinCount > 2 ? `${airStunt.barspinCount}x BARSPIN` : 'DOUBLE BARSPIN')
            : 'BARSPIN',
      );
    }
    if (!consumedTailwhip && airStunt.tailwhipCount > 0) {
      styleParts.push(
        !phys.isBiking
          ? 'TUCK KNEE GRAB'
          : airStunt.tailwhipCount >= 2
            ? (airStunt.tailwhipCount > 2 ? `${airStunt.tailwhipCount}x TAILWHIP` : 'DOUBLE TAILWHIP')
            : 'TAILWHIP',
      );
    }
    if (airStunt.supermanDone) styleParts.push(phys.isBiking ? 'SUPERMAN SEATGRAB' : 'BOOKHEAD DIVE');
    if (airStunt.tabletopDone) styleParts.push(phys.isBiking ? 'NO-HANDER TABLETOP' : 'HEELCLICKER');
    if (airStunt.lipPop) styleParts.push('LIP POP');

    let gapPoints = 0;
    if (busRoofY !== null) {
      gapParts.push('UNITRANS ROOF TRANSFER');
      gapPoints += 500;
    }
    if ((roofFloorY > baseFloorY + 2.5 || airStunt.wasOnRoof) && dist > 4) {
      gapParts.push('ROOFTOP GAP');
      gapPoints += 400;
    }
    for (let i = 0; i < sigGaps.length; i++) {
      gapParts.push(sigGaps[i].title);
      gapPoints += sigGaps[i].points;
    }
    if (roadblockClearedInAir) {
      gapParts.push('TAPS ROADBLOCK CLEAR');
      gapPoints += 500;
      roadblockClearedInAir = false;
    }

    const allTrickNames = [...trickParts, ...styleParts, ...gapParts];
    const grade =
      flipErr < 0.36 && (halfSpins > 0 || flips > 0 || styleParts.length > 0 || sigGaps.length > 0)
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

    if (grade === 'PERFECT' && !requireTrickOrLongAir) {
      const curSpd = Math.hypot(phys.vx, phys.vz);
      const dirX = curSpd > 0.3 ? phys.vx / curSpd : -Math.sin(phys.yaw);
      const dirZ = curSpd > 0.3 ? phys.vz / curSpd : -Math.cos(phys.yaw);
      const nextSpd = Math.min(64, curSpd + 4.5);
      phys.vx = dirX * nextSpd;
      phys.vz = dirZ * nextSpd;
    }

    engine?.addShake?.(grade === 'PERFECT' ? 0.45 : 0.38, 0.22);
    spawnBurst(
      phys.x,
      phys.y + 0.18,
      phys.z,
      grade === 'PERFECT' ? 18 : 14,
      [P.aggieGold, 0xffe66d, 0xd8cbb0],
      [3.2, 6.2],
      [0.8, 2.4],
      [0.5, 0.95],
      [0.32, 0.58],
      true,
    );
    bus.emit('stunt:trick', {
      title: baseTitle,
      subtitle: subtitleParts.join(' • '),
      points: comboRes.points,
      spins,
      flips,
      distance: Math.round(dist),
      airTime: Number(airStunt.airTime.toFixed(1)),
      grade,
      comboMult: comboRes.comboMult,
      comboTotal: comboRes.comboTotal,
      tricks: allTrickNames,
      x: phys.x,
      z: phys.z,
    });
    return true;
  }

  function evaluateLanding({ phys, isBusted, ragdollTimer, godModeActive, busRoofY, roofFloorY, baseFloorY, triggerRagdoll }) {
    const flipErr = Math.abs(wrapAngle(airStunt.flipRad));
    if (airStunt.active && !isBusted && ragdollTimer <= 0 && Math.abs(airStunt.flipRad) > 1.2 && flipErr >= 1.48 && !godModeActive) {
      failCombo('Missed the flip rotation!');
      triggerRagdoll(0, 0, 'Missed the flip rotation! 🚲💥');
      roadblockClearedInAir = false;
      resetAirStunt();
      return;
    }
    if (!isBusted && ragdollTimer <= 0) {
      scoreAirStuntIntoCombo({ phys, busRoofY, roofFloorY, baseFloorY, requireTrickOrLongAir: false });
    }
    roadblockClearedInAir = false;
    resetAirStunt();
  }

  function updateGroundManualAndCombo(dt, { phys, speed, blocked, keys, isBusted, ragdollTimer }) {
    const wantManual = !blocked && !grindState.active && phys.isGrounded && phys.isBiking && speed > 2.8 && !isPowerDrifting && !isBusted && ragdollTimer <= 0;
    /** @type {'none' | 'manual' | 'nose'} */
    const nextManual = wantManual
      ? ((keys.has('KeyC') || touchManualDown || touchManualTimer > 0) ? 'manual' : keys.has('KeyV') ? 'nose' : 'none')
      : 'none';
    if (nextManual !== manualMode) {
      manualMode = nextManual;
      manualTime = 0;
      manualAwardedInLink = false;
      centennialManualDist = 0;
      centennialManualAwarded = false;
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
          x: phys.x,
          z: phys.z,
        });
      }
      if (!centennialManualAwarded) {
        if (checkCentennialManualCorridor(phys.x, phys.z)) {
          centennialManualDist += speed * dt;
          if (centennialManualDist >= 18) {
            centennialManualAwarded = true;
            const comboRes = addComboEntry(550, ['CENTENNIAL WALK MANUAL'], 'CENTENNIAL WALK MANUAL', 'PERFECT');
            spawnBurst(
              phys.x,
              phys.y + 0.35,
              phys.z,
              14,
              [P.aggieGold, 0x00e5ff, 0xffffff],
              [2.6, 5.8],
              [1.2, 3.6],
              [0.42, 0.8],
              [0.24, 0.48],
              true,
            );
            bus.emit('stunt:trick', {
              title: 'CENTENNIAL WALK MANUAL!',
              subtitle: 'SIGNATURE QUAD GAP • 18m',
              points: comboRes.points,
              grade: 'PERFECT',
              comboMult: comboRes.comboMult,
              comboTotal: comboRes.comboTotal,
              tricks: ['CENTENNIAL WALK MANUAL'],
              x: phys.x,
              z: phys.z,
            });
          }
        } else {
          centennialManualDist = 0;
        }
      }
    }

    if (comboActive) {
      if (phys.isGrounded && manualMode === 'none' && !isPowerDrifting && !grindState.active) {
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
  }

  /**
   * Adjust the freestyle combo expiration window by an active perk bonus (seconds).
   * @param {number | undefined} [sec]
   */
  function setComboBonusSeconds(sec) {
    const bonus = Math.max(0, Math.min(3.5, Number(sec) || 0));
    activeComboWindowS = COMBO_WINDOW_S + bonus;
  }

  return {
    airStunt,
    setComboBonusSeconds,
    resetDriftState,
    resetAirStunt,
    resetTrickAnimations,
    ensureAirStuntActive,
    failCombo,
    clearCombo,
    triggerBarspin,
    triggerTailwhip,
    handleInputTrick,
    clearTouchHolds,
    tickTimers,
    handleJump,
    onRampLaunch,
    startGrind,
    switchGrindStyle,
    stepGrind,
    endGrind,
    markRoadblockClear,
    isGrinding: () => grindState.active,
    canEnterGrind: () => !grindState.active && grindCooldown <= 0,
    getLastGrindRailId: () => (grindCooldown > 0 ? lastGrindRailId : null),
    updateDrift,
    recordFloorMetrics,
    applyHopCharge,
    stepAirborneStunts,
    decayAirHoldOnGround,
    evaluateLanding,
    updateGroundManualAndCombo,
    clearTimersOnRespawn() {
      driftBoostTimer = 0;
      hopChargeTimer = 0;
      grindCooldown = 0;
      lastGrindRailId = null;
      centennialManualDist = 0;
      centennialManualAwarded = false;
      roadblockClearedInAir = false;
    },
    setJumpStartedOnRoof(val) { jumpStartedOnRoof = Boolean(val); },
    canLaunchRamp: () => rampLaunchCooldown <= 0,
    getSnapshot() {
      return {
        isPowerDrifting,
        driftCharge,
        driftTier,
        driftDir,
        driftBoostTimer,
        barspinAnim,
        tailwhipAnim,
        supermanHold,
        tabletopHold,
        manualMode,
        grindMode: grindState.active ? grindState.mode : 'none',
        grindSide: grindState.side,
        isGrinding: grindState.active,
      };
    },
  };
}
