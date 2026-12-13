/**
 * Aggie Simulator — Non-Crime World Interactions & Area Discovery
 * Coordinates cleanly with Opus 5.5's crime.js on DavisBus without ever fighting or
 * overwriting crime's interact:prompt. Handles Silo slots, sponsor billboards,
 * cow-tip 3D animation + methane exhaust boost on `cow:tipped`, and one-time
 * Davis zone discovery toasts.
 */
import {
  DavisBus,
  CAMPUS_LANDMARKS,
  PARODY_TARGETS,
  SLOT_CABINETS,
  latLonToWorld,
} from '../../contracts/WORLD_CONTRACT.js';

import { STOPS } from '../world/rail.js';

const isTypingTarget = (el) =>
  !!(el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable));

function buildDiscoveryZones() {
  const at = (loc) => latLonToWorld(loc.lat, loc.lon);
  return [
    {
      id: 'DEATH_STAR',
      ...at(CAMPUS_LANDMARKS.DEATH_STAR),
      radius: 48,
      toast: 'Discovered: Social Sciences and Humanities (The Death Star) — duck into the concrete maze to lose heat!',
    },
    {
      id: 'SILO_CASINO',
      ...at(CAMPUS_LANDMARKS.SILO_CASINO),
      radius: 42,
      toast: 'Discovered: The Silo & Sub-Basement Speakeasy — spin the slots downstairs!',
    },
    {
      id: 'DOWNTOWN_G_ST',
      ...at(PARODY_TARGETS.CRAZY_DEEDS),
      radius: 55,
      toast: 'Discovered: Downtown G Street — prime 2:00 AM register-heist strip!',
    },
    {
      id: 'ARBORETUM_FENCE',
      ...at(CAMPUS_LANDMARKS.ARBORETUM_FENCE),
      radius: 36,
      toast: 'Discovered: Arboretum Culvert — crack stolen registers & hide from PD here!',
    },
    {
      id: 'TERCERO_COWS',
      ...at(CAMPUS_LANDMARKS.TERCERO_COWS),
      radius: 48,
      toast: 'Discovered: Tercero Dairy Cows — hold E near a cow to tip it for cash & a methane boost!',
    },
    {
      id: 'AMTRAK_DEPOT',
      ...at(CAMPUS_LANDMARKS.AMTRAK_DEPOT),
      radius: 42,
      toast: 'Discovered: Davis Train Depot — chop stolen bikes & shake pursuers!',
    },
  ];
}

function getZonePos(z) {
  const x = z?.x ?? z?.worldPos?.x ?? z?.pos?.x;
  const zCoord = z?.z ?? z?.worldPos?.z ?? z?.pos?.z;
  return Number.isFinite(x) && Number.isFinite(zCoord) ? { x, z: zCoord } : null;
}

/**
 * @param {{ bus?: any, player?: any, landmarks?: any, ambient?: any, billboards?: any, transit?: any }} [options]
 */
export function createWorldInteract({
  bus = DavisBus,
  player,
  landmarks,
  ambient,
  billboards, transit,
} = {}) {
  const discoveryZones = buildDiscoveryZones();
  const discovered = new Set();

  let crimePromptActive = false;
  let modalOpen = false;
  let adShowing = false;
  /** @typedef {{ action: 'SLOTS'|'BILLBOARD'|'TRAIN'|'BUS', stop?:any, from?: number, targetId: string, label: string, cabinetId?: string, billboardId?: string }} WorldTarget */
  /** @type {WorldTarget | null} */
  let activeWorldTarget = null;
  /** @type {string | null} */
  let lastEmittedTargetId = null;
  let lastEmittedLabel = '';

  // Track player position from player:move as fallback if player.getState() isn't passed
  let fallbackX = 0;
  let fallbackZ = 0;

  function getPlayerPos() {
    const st = player?.getState?.();
    if (st && Number.isFinite(st.x) && Number.isFinite(st.z)) {
      return { x: st.x, z: st.z };
    }
    return { x: fallbackX, z: fallbackZ };
  }

  function clearOwnPrompt() {
    if (lastEmittedTargetId !== null) {
      lastEmittedTargetId = null;
      lastEmittedLabel = '';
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

  function findNearestWorldTarget(px, pz) {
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
    STOPS.forEach((stop,from)=>{
      const distance=Math.hypot(px-stop.x,pz-stop.z);
      if(distance<=5) consider({action:'TRAIN',from,targetId:'WORLD:TRAIN:'+from,
        label:'Press E · Amtrak to '+STOPS[1-from].name},distance);
    });

    // 1. Landmarks interactiveZones (Silo Speakeasy Slots)
    const landmarkZones = Array.isArray(landmarks?.interactiveZones)
      ? landmarks.interactiveZones
      : typeof landmarks?.getInteractiveZones === 'function'
        ? landmarks.getInteractiveZones()
        : [];

    if (Array.isArray(landmarkZones)) {
      for (let i = 0; i < landmarkZones.length; i++) {
        const zone = landmarkZones[i];
        const pos = getZonePos(zone);
        if (!pos) continue;
        const radius = Number.isFinite(zone.radius) ? zone.radius : 4.5;
        const dist = Math.hypot(px - pos.x, pz - pos.z);
        if (dist > radius) continue;

        const kind = String(zone.type || zone.kind || zone.action || '').toUpperCase();
        const idStr = String(zone.id || '').toUpperCase();

        if (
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

    // Cast: `best` is assigned inside the consider() closure, which TS flow analysis can't see.
    return /** @type {WorldTarget | null} */ (best);
  }

  function triggerActiveTarget() {
    if (crimePromptActive || modalOpen || adShowing || !activeWorldTarget) return;

    switch (activeWorldTarget.action) {
      case 'BUS':
        bus.emit('unitrans:open',activeWorldTarget.stop);
        break;
      case 'TRAIN':
        bus.emit('rail:board',{from:activeWorldTarget.from});
        break;
      case 'SLOTS':
        bus.emit('slots:open', { cabinetId: activeWorldTarget.cabinetId });
        break;

      case 'BILLBOARD':
        bus.emit('billboard:open', { billboardId: activeWorldTarget.billboardId });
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

  function update(_dt) {
    const { x: px, z: pz } = getPlayerPos();
    if (player?.getState?.().ridingTrain || player?.getState?.().ridingBus) {
      clearOwnPrompt();
      return;
    }
    checkDiscoveryZones(px, pz);

    // Yield immediately whenever crime.js owns the interact prompt (never emit null over crime)
    if (crimePromptActive) {
      activeWorldTarget = null;
      lastEmittedTargetId = null;
      lastEmittedLabel = '';
      return;
    }

    const nearest = findNearestWorldTarget(px, pz);
    if (nearest) {
      activeWorldTarget = nearest;
      if (
        nearest.targetId !== lastEmittedTargetId ||
        nearest.label !== lastEmittedLabel
      ) {
        lastEmittedTargetId = nearest.targetId;
        lastEmittedLabel = nearest.label;
        bus.emit('interact:prompt', {
          targetId: nearest.targetId,
          label: nearest.label,
          key: 'E',
          holdDurationMs: 0,
        });
      }
    } else {
      clearOwnPrompt();
    }
  }

  // ---- Keyboard E listener ----
  const onKeyDown = (e) => {
    if (e.repeat || isTypingTarget(e.target) || modalOpen || adShowing) return;
    if (e.code === 'KeyU' && transit && !player?.getState?.().ridingBus && !player?.getState?.().ridingTrain) {
      const {x,z}=getPlayerPos();
      bus.emit('unitrans:open',transit.nearest(x,z)??null);
    }
    if (e.code === 'KeyE') {
      triggerActiveTarget();
    }
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', onKeyDown);
  }

  // ---- DavisBus listeners ----
  const unsubs = [
    bus.on('interact:prompt', (d) => {
      if (d?.targetId && !String(d.targetId).startsWith('WORLD:')) {
        crimePromptActive = true;
        activeWorldTarget = null;
        lastEmittedTargetId = null;
        lastEmittedLabel = '';
      } else if (!d?.targetId) {
        crimePromptActive = false;
      }
    }),
    bus.on('input:interact', (d) => {
      if (d?.down) triggerActiveTarget();
    }),
    bus.on('player:move', (d) => {
      if (Number.isFinite(d?.x) && Number.isFinite(d?.z)) {
        fallbackX = d.x;
        fallbackZ = d.z;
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
      modalOpen = !!d?.open;
    }),
    bus.on('ads:showing', (d) => {
      adShowing = !!d?.showing;
    }),
  ];

  function dispose() {
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', onKeyDown);
    }
    for (const off of unsubs) off();
    clearOwnPrompt();
  }

  return {
    update,
    dispose,
  };
}
