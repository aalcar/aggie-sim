/**
 * Aggie Simulator — Non-Crime World Interactions & Area Discovery
 * Coordinates cleanly with Opus 5.5's crime.js on DavisBus without ever fighting or
 * overwriting crime's interact:prompt. Handles Silo slots, sponsor billboards,
 * cow-tip 3D animation + methane exhaust boost on `cow:tipped`, and one-time
 * Davis zone discovery toasts.
 */
import {
  DavisBus,
  CLOCK_CONFIG,
  CAMPUS_LANDMARKS,
  PARODY_TARGETS,
  SLOT_CABINETS,
  latLonToWorld,
} from '../../contracts/WORLD_CONTRACT.js';

import { STOPS } from '../world/rail.js';

const EGGHEAD_ZONE_NAMES = Object.freeze({
  EGGHEAD_FINALS_LUCK: 'Bookhead (1991)',
  EGGHEAD_STARGAZER: 'Stargazer (1994)',
  EGGHEAD_YIN_YANG: 'Yin & Yang (1992)',
  EGGHEAD_EYE_ON_MRAK: 'Eye on Mrak (1992)',
  EGGHEAD_SEE_NO_EVIL: 'See No Evil / Hear No Evil (1992)',
});

const isTypingTarget = (el) =>
  Boolean(el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable));

const isEggheadZone = (z) => Boolean(z && typeof z.id === 'string' && z.id in EGGHEAD_ZONE_NAMES);

const is2amWitchingHour = (h) => Number.isFinite(h) && h >= 1.85 && h < 4.0;

const atLandmark = (loc) => latLonToWorld(loc.lat, loc.lon);

function buildDiscoveryZones() {
  return [
    {
      id: 'DEATH_STAR',
      ...atLandmark(CAMPUS_LANDMARKS.DEATH_STAR),
      radius: 48,
      toast: 'Discovered: Social Sciences and Humanities (The Death Star) — duck into the concrete maze to lose heat!',
    },
    {
      id: 'SILO_CASINO',
      ...atLandmark(CAMPUS_LANDMARKS.SILO_CASINO),
      radius: 42,
      toast: 'Discovered: The Silo & Sub-Basement Speakeasy — spin the slots downstairs!',
    },
    {
      id: 'DOWNTOWN_G_ST',
      ...atLandmark(PARODY_TARGETS.CRAZY_DEEDS),
      radius: 55,
      toast: 'Discovered: Downtown G Street — prime 2:00 AM register-heist strip!',
    },
    {
      id: 'ARBORETUM_FENCE',
      ...atLandmark(CAMPUS_LANDMARKS.ARBORETUM_FENCE),
      radius: 36,
      toast: 'Discovered: Arboretum Culvert — crack stolen registers & hide from PD here!',
    },
    {
      id: 'TERCERO_COWS',
      ...atLandmark(CAMPUS_LANDMARKS.TERCERO_COWS),
      radius: 48,
      toast: 'Discovered: Tercero Dairy Cows — hold E near a cow to tip it for cash & a methane boost!',
    },
    {
      id: 'AMTRAK_DEPOT',
      ...atLandmark(CAMPUS_LANDMARKS.AMTRAK_DEPOT),
      radius: 42,
      toast: 'Discovered: Davis Train Depot — chop stolen bikes & shake pursuers!',
    },
    {
      id: 'MAIN_QUAD_CENTENNIAL',
      x: 12.6,
      z: 87.3,
      radius: 42,
      toast: 'Discovered: UC Davis Main Quad & Centennial Walk — ring the Centennial Chime & rub the Eggheads for luck!',
    },
    {
      id: 'CENTRAL_PARK_MARKET',
      x: 470.65,
      z: -319.4,
      radius: 44,
      toast: 'Discovered: Central Park Farmers Market Pavilion — grab hot spiced cider for a speed boost!',
    },
  ];
}

function getZonePos(z) {
  const x = z?.x ?? z?.worldPos?.x ?? z?.pos?.x;
  const zCoord = z?.z ?? z?.worldPos?.z ?? z?.pos?.z;
  return Number.isFinite(x) && Number.isFinite(zCoord) ? { x, z: zCoord } : null;
}

/**
 * Apply the perk hold-duration multiplier while enforcing a 220ms floor for hold targets.
 * @param {number} rawMs
 * @param {number} mult
 * @returns {number}
 */
function effectiveHoldDuration(rawMs, mult) {
  return rawMs > 0 ? Math.max(220, Math.round(rawMs * mult)) : 0;
}

/**
 * @param {{
 *   bus?: any,
 *   player?: any,
 *   landmarks?: any,
 *   ambient?: any,
 *   billboards?: any,
 *   transit?: any,
 *   buildings?: any,
 *   eggheads?: any,
 *   speakeasy?: any,
 *   atms?: any,
 *   engine?: any,
 * }} [options]
 */
export function createWorldInteract({
  bus = DavisBus,
  player,
  landmarks,
  ambient,
  billboards,
  transit,
  buildings = null,
  eggheads = null,
  speakeasy = null,
  atms = null,
  engine = null,
} = {}) {
  const discoveryZones = buildDiscoveryZones();
  const discovered = new Set();

  let crimePromptActive = false;
  let modalOpen = false;
  let adShowing = false;
  let currentHour = CLOCK_CONFIG.startingHour;
  let eggheadBossActive = false;
  let eggheadSealsMask = 0;
  let eggheadSealsCount = 0;
  /**
   * @typedef {{
   *   action: 'SLOTS'|'BILLBOARD'|'TRAIN'|'BUS'|'BUILDING'|'EGGHEAD_SHRINE'|'SPEAKEASY_TELEPORT'|'SPEAKEASY_BAR'|'ATM',
   *   stop?: any,
   *   from?: number,
   *   targetId: string,
   *   label: string,
   *   holdDurationMs?: number,
   *   cabinetId?: string,
   *   billboardId?: string,
   *   atmId?: string,
   *   atmName?: string,
   *   zone?: any,
   * }} WorldTarget
   */
  /** @type {WorldTarget | null} */
  let activeWorldTarget = null;
  /** @type {string | null} */
  let lastEmittedTargetId = null;
  let lastEmittedLabel = '';
  let lastEmittedHoldMs = 0;

  let eHeld = false;
  /** @type {string | null} */
  let holdTargetId = null;
  let holdElapsedMs = 0;
  let holdEmittedProgress = 0;
  let holdDurationMult = 1;

  // Track player position from player:move as fallback if player.getState() isn't passed
  let fallbackX = 0;
  let fallbackY = 0;
  let fallbackZ = 0;

  function getPlayerPos() {
    const st = player?.getState?.();
    if (st && Number.isFinite(st.x) && Number.isFinite(st.z)) {
      return {
        x: st.x,
        y: Number.isFinite(st.y) ? st.y : 0,
        z: st.z,
      };
    }
    return { x: fallbackX, y: fallbackY, z: fallbackZ };
  }

  function resetHold(emitZero = true) {
    if (emitZero && holdEmittedProgress > 0 && !crimePromptActive && holdTargetId) {
      bus.emit('interact:progress', { targetId: holdTargetId, progress: 0 });
    }
    holdTargetId = null;
    holdElapsedMs = 0;
    holdEmittedProgress = 0;
  }

  function clearOwnPrompt() {
    resetHold(true);
    if (lastEmittedTargetId !== null) {
      lastEmittedTargetId = null;
      lastEmittedLabel = '';
      lastEmittedHoldMs = 0;
      activeWorldTarget = null;
      bus.emit('interact:prompt', {
        targetId: null,
        label: '',
        key: 'E',
        holdDurationMs: 0,
      });
    } else {
      activeWorldTarget = null;
    }
  }

  function findNearestWorldTarget(px, py, pz) {
    const now = Date.now();
    /** @type {WorldTarget | null} */
    let best = null;
    let bestDist = Infinity;

    /** @param {WorldTarget} candidate @param {number} dist */
    const consider = (candidate, dist) => {
      if (dist < bestDist) {
        bestDist = dist;
        best = candidate;
      }
    };

    const stop=transit?.nearest(px,pz);
    if(stop) consider({action:'BUS',stop,targetId:'WORLD:BUS:'+stop.id,
      label:'E · Unitrans · '+stop.departures.map(d=>d.route.line).join(' / ')},
      Math.hypot(px-stop.x,pz-stop.z));
    STOPS.forEach((railStop, from) => {
      const distance = Math.hypot(px - railStop.x, pz - railStop.z);
      if (distance <= 5) {
        consider({
          action: 'TRAIN',
          from,
          targetId: 'WORLD:TRAIN:' + from,
          label: 'Press E · Amtrak to ' + STOPS[1 - from].name,
        }, distance);
      }
    });

    // 1. Landmarks, Remote Silo Speakeasy & UCU Aggie Bank ATM interactiveZones
    const landmarkZonesRaw = Array.isArray(landmarks?.interactiveZones)
      ? landmarks.interactiveZones
      : typeof landmarks?.getInteractiveZones === 'function'
        ? landmarks.getInteractiveZones()
        : [];
    const speakeasyZonesRaw = Array.isArray(speakeasy?.interactiveZones) ? speakeasy.interactiveZones : [];
    const atmZonesRaw = Array.isArray(atms?.interactiveZones) ? atms.interactiveZones : [];
    const landmarkZones = (speakeasyZonesRaw.length || atmZonesRaw.length)
      ? [...landmarkZonesRaw, ...speakeasyZonesRaw, ...atmZonesRaw]
      : landmarkZonesRaw;

    if (landmarkZones.length > 0) {
      for (let i = 0; i < landmarkZones.length; i++) {
        const zone = landmarkZones[i];
        const pos = getZonePos(zone);
        if (!pos) continue;
        if (Number.isFinite(zone.y) && Math.abs(py - zone.y) > (Number.isFinite(zone.yRadius) ? zone.yRadius : 3.5)) continue;
        const radius = Number.isFinite(zone.radius) ? zone.radius : 4.5;
        if (Math.abs(px - pos.x) > radius || Math.abs(pz - pos.z) > radius) continue;
        const dist = Math.hypot(px - pos.x, pz - pos.z);
        if (dist > radius) continue;

        const kind = String(zone.type || zone.kind || zone.action || '').toUpperCase();
        const idStr = String(zone.id || '').toUpperCase();

        if (kind === 'TELEPORT' && zone.teleportWorld) {
          consider({
            action: 'SPEAKEASY_TELEPORT',
            targetId: zone.id || `WORLD:SPEAKEASY:TP:${i}`,
            label: zone.label || 'Press E · Exit Speakeasy Door',
            zone,
          }, dist);
        } else if (kind === 'BAR_DRINK') {
          consider({
            action: 'SPEAKEASY_BAR',
            targetId: zone.id || `WORLD:SPEAKEASY:BAR:${i}`,
            label: zone.label || 'Press E · Order Speakeasy Espresso Drink',
            zone,
          }, dist);
        } else if (kind === 'ATM') {
          consider({
            action: 'ATM',
            targetId: zone.id || `WORLD:ATM:${zone.atmId || i}`,
            label: zone.label || 'Press E · 🏦 Use UCU Aggie Bank ATM (0% Fee)',
            atmId: zone.atmId || 'ATM_MU_PLAZA',
            atmName: zone.name || 'UCU Aggie Bank ATM',
            zone,
          }, dist);
        } else if (
          kind === 'SLOTS' ||
          kind === 'SLOT' ||
          kind === 'CASINO' ||
          zone.cabinetId ||
          idStr.includes('CRAZY_HOT_777') ||
          idStr.includes('COW_JACKPOT') ||
          idStr.includes('SLOT')
        ) {
          const cabinetId =
            zone.cabinetId ||
            (idStr.includes('COW') ? 'COW_JACKPOT' : 'CRAZY_HOT_777');
          const cabinet = SLOT_CABINETS[cabinetId];
          const label =
            zone.label ||
            `Press E: Play ${cabinet ? cabinet.title : cabinetId}`;
          const targetId =
            zone.id && String(zone.id).startsWith('WORLD:')
              ? String(zone.id)
              : `WORLD:SLOTS:${cabinetId}`;
          consider(
            {
              action: 'SLOTS',
              targetId,
              label,
              cabinetId,
            },
            dist
          );
        }
      }
    }

    // 2. In-World Sponsor Billboards
    const billboardZones =
      typeof billboards?.getInteractiveZones === 'function'
        ? billboards.getInteractiveZones()
        : Array.isArray(billboards?.interactiveZones)
          ? billboards.interactiveZones
          : [];

    if (Array.isArray(billboardZones)) {
      for (let i = 0; i < billboardZones.length; i++) {
        const zone = billboardZones[i];
        const pos = getZonePos(zone);
        if (!pos) continue;
        const radius = Number.isFinite(zone.radius) ? zone.radius : 10;
        if (Math.abs(px - pos.x) > radius || Math.abs(pz - pos.z) > radius) continue;
        const dist = Math.hypot(px - pos.x, pz - pos.z);
        if (dist > radius) continue;

        const billboardId = zone.billboardId ?? zone.id ?? `billboard_${i}`;
        consider(
          {
            action: 'BILLBOARD',
            targetId: `WORLD:BILLBOARD:${billboardId}`,
            label: zone.label || 'Press E: Sponsor This Davis Billboard',
            billboardId,
          },
          dist
        );
      }
    }

    // 3. Detailed Interactive Buildings (elevation-aware Press E / Hold E spots)
    const buildingZones =
      typeof buildings?.getInteractiveZones === 'function'
        ? buildings.getInteractiveZones()
        : Array.isArray(buildings?.interactiveZones)
          ? buildings.interactiveZones
          : [];

    if (Array.isArray(buildingZones)) {
      for (let i = 0; i < buildingZones.length; i++) {
        const zone = buildingZones[i];
        if (!zone) continue;
        if (isEggheadZone(zone) && eggheadBossActive) continue;
        if (Number.isFinite(zone.cooldownUntilMs) && now < zone.cooldownUntilMs) continue;
        const pos = getZonePos(zone);
        if (!pos) continue;
        const zy = Number.isFinite(zone.y) ? zone.y : 0;
        const yRad = Number.isFinite(zone.yRadius) ? zone.yRadius : 3.2;
        if (Math.abs(py - zy) > yRad) continue;
        const radius = Number.isFinite(zone.radius) ? zone.radius : 3.4;
        if (Math.abs(px - pos.x) > radius || Math.abs(pz - pos.z) > radius) continue;
        const dist = Math.hypot(px - pos.x, pz - pos.z);
        if (dist > radius) continue;

        const targetId = zone.targetId || `WORLD:BLDG:${zone.id ?? i}`;
        let label = zone.label || `Press E · ${zone.title || zone.buildingName || 'Interact'}`;
        if (isEggheadZone(zone) && is2amWitchingHour(currentHour)) {
          const zName = EGGHEAD_ZONE_NAMES[zone.id] || 'Arneson Egghead';
          label = `Press E · 👁️ [2:00 AM SECRET] Awaken ${zName} (${eggheadSealsCount}/5 Seals)`;
        }
        consider(
          {
            action: 'BUILDING',
            targetId,
            label,
            holdDurationMs: Number.isFinite(zone.holdDurationMs) ? zone.holdDurationMs : 0,
            zone,
          },
          dist,
        );
      }
    }

    // 4. Standalone Campus Egghead Shrines (Stargazer, Yin & Yang, See No Evil / Hear No Evil)
    const shrineZones =
      typeof eggheads?.getInteractiveZones === 'function'
        ? eggheads.getInteractiveZones()
        : [];
    if (Array.isArray(shrineZones)) {
      for (let i = 0; i < shrineZones.length; i++) {
        const zone = shrineZones[i];
        if (!zone || eggheadBossActive) continue;
        if (Number.isFinite(zone.cooldownUntilMs) && now < zone.cooldownUntilMs) continue;
        const pos = getZonePos(zone);
        if (!pos) continue;
        const radius = Number.isFinite(zone.radius) ? zone.radius : 5.2;
        if (Math.abs(px - pos.x) > radius || Math.abs(pz - pos.z) > radius) continue;
        const dist = Math.hypot(px - pos.x, pz - pos.z);
        if (dist > radius) continue;

        const zName = EGGHEAD_ZONE_NAMES[zone.id] || zone.buildingName || 'Egghead';
        const label = is2amWitchingHour(currentHour)
          ? `Press E · 👁️ [2:00 AM SECRET] Awaken ${zName} (${eggheadSealsCount}/5 Seals)`
          : (zone.label || `Press E · ${zName} Blessing`);
        consider(
          {
            action: 'EGGHEAD_SHRINE',
            targetId: `WORLD:SHRINE:${zone.id}`,
            label,
            holdDurationMs: 0,
            zone,
          },
          dist,
        );
      }
    }

    // Cast: `best` is assigned inside the consider() closure, which TS flow analysis can't see.
    return /** @type {WorldTarget | null} */ (best);
  }

  function triggerActiveTarget() {
    if (crimePromptActive || modalOpen || adShowing || !activeWorldTarget) return;

    switch (activeWorldTarget.action) {
      case 'BUS':
        bus.emit('unitrans:open', activeWorldTarget.stop);
        break;
      case 'TRAIN':
        bus.emit('rail:board', { from: activeWorldTarget.from });
        break;
      case 'SLOTS':
        bus.emit('slots:open', { cabinetId: activeWorldTarget.cabinetId });
        break;
      case 'BILLBOARD':
        bus.emit('billboard:open', { billboardId: activeWorldTarget.billboardId });
        break;
      case 'BUILDING':
        if (isEggheadZone(activeWorldTarget.zone)) {
          bus.emit('egghead:visited', { zoneId: activeWorldTarget.zone.id });
        }
        buildings?.triggerZone?.(activeWorldTarget.zone, { player, engine });
        break;
      case 'EGGHEAD_SHRINE':
        if (isEggheadZone(activeWorldTarget.zone)) {
          bus.emit('egghead:visited', { zoneId: activeWorldTarget.zone.id });
        }
        eggheads?.triggerZone?.(activeWorldTarget.zone, { player, engine });
        break;
      case 'SPEAKEASY_TELEPORT': {
        const tp = activeWorldTarget.zone?.teleportWorld;
        if (tp && Number.isFinite(tp.x) && Number.isFinite(tp.z)) {
          player?.teleportTo?.(tp.x, Number.isFinite(tp.y) ? tp.y : 0.1, tp.z, tp.yaw);
          engine?.addShake?.(0.18, 0.15);
        }
        if (activeWorldTarget.zone?.toast) {
          bus.emit('toast', { text: activeWorldTarget.zone.toast, tone: 'info' });
        }
        break;
      }
      case 'SPEAKEASY_BAR':
        player?.applyCaffeineBoost?.();
        player?.applySpeedSurge?.(9, 7);
        if (activeWorldTarget.zone?.toast) {
          bus.emit('toast', { text: activeWorldTarget.zone.toast, tone: 'good' });
        }
        break;
      case 'ATM':
        bus.emit('atm:open', {
          atmId: activeWorldTarget.atmId,
          name: activeWorldTarget.atmName,
          x: activeWorldTarget.zone?.x,
          z: activeWorldTarget.zone?.z,
        });
        break;
    }
  }

  function checkDiscoveryZones(px, pz) {
    for (let i = 0; i < discoveryZones.length; i++) {
      const zone = discoveryZones[i];
      if (discovered.has(zone.id)) continue;
      if (Math.hypot(px - zone.x, pz - zone.z) <= zone.radius) {
        discovered.add(zone.id);
        bus.emit('toast', { text: zone.toast, tone: 'info' });
      }
    }
  }

  function update(dt) {
    const safeDt = Math.max(0, Math.min(0.25, Number.isFinite(dt) ? dt : 0.016));
    const { x: px, y: py, z: pz } = getPlayerPos();
    if (player?.getState?.().ridingTrain || player?.getState?.().ridingBus) {
      eHeld = false;
      clearOwnPrompt();
      return;
    }
    checkDiscoveryZones(px, pz);

    // Yield immediately whenever crime.js owns the interact prompt (never emit null over crime)
    if (crimePromptActive) {
      resetHold(false);
      activeWorldTarget = null;
      lastEmittedTargetId = null;
      lastEmittedLabel = '';
      lastEmittedHoldMs = 0;
      return;
    }

    const nearest = findNearestWorldTarget(px, py, pz);
    if (nearest) {
      const holdMs = effectiveHoldDuration(nearest.holdDurationMs || 0, holdDurationMult);
      if (holdTargetId && holdTargetId !== nearest.targetId) {
        resetHold(true);
      }
      activeWorldTarget = nearest;
      if (
        nearest.targetId !== lastEmittedTargetId ||
        nearest.label !== lastEmittedLabel ||
        holdMs !== lastEmittedHoldMs
      ) {
        lastEmittedTargetId = nearest.targetId;
        lastEmittedLabel = nearest.label;
        lastEmittedHoldMs = holdMs;
        bus.emit('interact:prompt', {
          targetId: nearest.targetId,
          label: nearest.label,
          key: 'E',
          holdDurationMs: holdMs,
        });
      }

      if (holdMs > 0 && eHeld && !modalOpen && !adShowing) {
        if (holdTargetId !== nearest.targetId) {
          holdTargetId = nearest.targetId;
          holdElapsedMs = 0;
        }
        holdElapsedMs += safeDt * 1000;
        const progress = Math.max(0, Math.min(1, holdElapsedMs / holdMs));
        holdEmittedProgress = progress;
        bus.emit('interact:progress', { targetId: nearest.targetId, progress });
        if (progress >= 1) {
          triggerActiveTarget();
          eHeld = false;
          resetHold(true);
        }
      } else if (holdEmittedProgress > 0 && !eHeld) {
        resetHold(true);
      }
    } else {
      clearOwnPrompt();
    }
  }

  // ---- Keyboard E listener ----
  const onKeyDown = (e) => {
    if (e.repeat || isTypingTarget(e.target) || modalOpen || adShowing) return;
    if (e.code === 'KeyU' && transit && !player?.getState?.().ridingBus && !player?.getState?.().ridingTrain) {
      const { x, z } = getPlayerPos();
      bus.emit('unitrans:open', transit.nearest(x, z) ?? null);
    }
    if (e.code === 'KeyE') {
      eHeld = true;
      if (activeWorldTarget && !(activeWorldTarget.holdDurationMs && activeWorldTarget.holdDurationMs > 0)) {
        triggerActiveTarget();
      }
    }
  };

  const onKeyUp = (e) => {
    if (e.code === 'KeyE') {
      eHeld = false;
      resetHold(true);
    }
  };

  const onBlur = () => {
    eHeld = false;
    resetHold(true);
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
  }

  // ---- DavisBus listeners ----
  const unsubs = [
    bus.on('interact:prompt', (d) => {
      if (d?.targetId && !String(d.targetId).startsWith('WORLD:')) {
        crimePromptActive = true;
        resetHold(false);
        activeWorldTarget = null;
        lastEmittedTargetId = null;
        lastEmittedLabel = '';
        lastEmittedHoldMs = 0;
      } else if (!d?.targetId) {
        crimePromptActive = false;
      }
    }),
    bus.on('input:interact', (d) => {
      if (d?.down) {
        eHeld = true;
        if (activeWorldTarget && !(activeWorldTarget.holdDurationMs && activeWorldTarget.holdDurationMs > 0)) {
          triggerActiveTarget();
        }
      } else {
        eHeld = false;
        resetHold(true);
      }
    }),
    bus.on('player:move', (d) => {
      if (Number.isFinite(d?.x) && Number.isFinite(d?.z)) {
        fallbackX = d.x;
        fallbackZ = d.z;
      }
      if (Number.isFinite(d?.y)) {
        fallbackY = d.y;
      }
    }),
    bus.on('cow:tipped', (d) => {
      const fallback = getPlayerPos();
      const cx = Number.isFinite(d?.x) ? d.x : fallback.x;
      const cz = Number.isFinite(d?.z) ? d.z : fallback.z;
      if (Number.isInteger(d?.cowIndex)) ambient?.tipCow?.(d.cowIndex);
      else if (ambient && typeof ambient.getNearestCow === 'function') {
        const cow = ambient.getNearestCow(cx, cz, 25);
        if (cow) {
          const cowIdx = cow.index ?? cow.idx ?? cow.id;
          if (cowIdx !== undefined) ambient.tipCow?.(cowIdx);
        }
      }
      player?.applyMethaneBoost?.();
    }),
    bus.on('ui:modalOpen', (d) => {
      modalOpen = Boolean(d?.open);
    }),
    bus.on('ads:showing', (d) => {
      adShowing = Boolean(d?.showing);
    }),
    bus.on('time:tick', (d) => {
      if (Number.isFinite(d?.hourFloat)) currentHour = d.hourFloat;
    }),
    bus.on('egghead:bossState', (d) => {
      eggheadBossActive = Boolean(d?.active);
      if (Number.isFinite(d?.sealsCount)) eggheadSealsCount = d.sealsCount;
      if (Number.isFinite(d?.seals)) eggheadSealsMask = d.seals;
    }),
    bus.on('egghead:sealProgress', (d) => {
      if (Number.isFinite(d?.seals)) eggheadSealsMask = d.seals;
      if (Number.isFinite(d?.count)) eggheadSealsCount = d.count;
      else eggheadSealsCount = eggheadSealsMask.toString(2).replace(/0/g, '').length;
    }),
    bus.on('perks:update', (d) => {
      if (d?.holdDurationMult !== null && d?.holdDurationMult !== undefined && Number.isFinite(Number(d.holdDurationMult))) {
        holdDurationMult = Math.max(0.6, Math.min(1, Number(d.holdDurationMult)));
      }
    }),
  ];

  function dispose() {
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    }
    for (const off of unsubs) off();
    clearOwnPrompt();
  }

  return {
    update,
    dispose,
  };
}
