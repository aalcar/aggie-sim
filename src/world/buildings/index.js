/**
 * Registry, Distance Culling, Pooled Lights, Animation Clock & Interactive Dispatch
 * for Aggie Simulator's 60 Detailed Buildings, Plazas & Landmarks.
 */
import * as THREE from 'three';
import { CLOCK_CONFIG, DavisBus } from '../../../contracts/WORLD_CONTRACT.js';
import { wallDistance } from '../footprint.js';
import { createSharedBuildingResources, extractBuildingMetadata, instantiateBuildingModule } from './kit.js';

import * as b01 from './b01_memorial_union.js';
import * as b02 from './b02_shields_library.js';
import * as b03 from './b03_death_star.js';
import * as b04 from './b04_silo_terminal.js';
import * as b05 from './b05_tercero_dairy_barn.js';
import * as b06 from './b06_davis_train_depot.js';
import * as b07 from './b07_sacramento_valley_station.js';
import * as b08 from './b08_crazy_deeds.js';
import * as b09 from './b09_woodchucks_pizza.js';
import * as b10 from './b10_wunderpub.js';
import * as b11 from './b11_mushkas_roasters.js';
import * as b12 from './b12_g_street_arcade_plaza.js';
import * as b13 from './b13_sproul_hall.js';
import * as b14 from './b14_mrak_hall.js';
import * as b15 from './b15_mondavi_center.js';
import * as b16 from './b16_manetti_shrem_museum.js';
import * as b17 from './b17_north_hall.js';
import * as b18 from './b18_south_hall.js';
import * as b19 from './b19_wellman_hall.js';
import * as b20 from './b20_hart_hall.js';
import * as b21 from './b21_walker_hall.js';
import * as b22 from './b22_student_community_center.js';
import * as b23 from './b23_hickey_gym.js';
import * as b24 from './b24_teaching_learning_complex.js';
import * as b25 from './b25_kemper_hall.js';
import * as b26 from './b26_arc_recreation_center.js';
import * as b27 from './b27_old_city_hall.js';
import * as b28 from './b28_pence_gallery.js';
import * as b29 from './b29_us_bicycling_hall_of_fame.js';
import * as b30 from './b30_hattie_weber_museum.js';
import * as b31 from './b31_varsity_theatre.js';
import * as b32 from './b32_farmers_market_pavilion.js';
import * as b33 from './b33_uc_davis_water_tower.js';
import * as b34 from './b34_egghead_shields_quad.js';
import * as b35 from './b35_egghead_mrak_mall.js';
import * as b36 from './b36_quad_centennial_pergola.js';
import * as b37 from './b37_lake_spafford_gazebo.js';
import * as b38 from './b38_redwood_grove_amphitheater.js';
import * as b39 from './b39_putah_creek_lodge_dock.js';
import * as b40 from './b40_king_hall_law.js';
import * as b41 from './b41_bainer_engineering.js';
import * as b42 from './b42_roessler_physics.js';
import * as b43 from './b43_chemistry_courtyard.js';
import * as b44 from './b44_freeborn_plaza.js';
import * as b45 from './b45_young_hall_courtyard.js';
import * as b46 from './b46_voorhies_literary_court.js';
import * as b47 from './b47_olson_hall_plaza.js';
import * as b48 from './b48_clark_kerr_tower.js';
import * as b49 from './b49_pitzer_recital_hall.js';
import * as b50 from './b50_ucu_pavilion_arena.js';
import * as b51 from './b51_quad_parking_beacon.js';
import * as b52 from './b52_gateway_welcome_arch.js';
import * as b53 from './b53_hallmark_inn_clock.js';
import * as b54 from './b54_e_street_plaza.js';
import * as b55 from './b55_wyatt_pavilion_theater.js';
import * as b56 from './b56_everson_hall_arcade.js';
import * as b57 from './b57_california_hall_rotunda.js';
import * as b58 from './b58_latitude_dining_market.js';
import * as b59 from './b59_buehler_alumni_rotunda.js';
import * as b60 from './b60_mondavi_wine_food_institute.js';

import * as b61 from './b61_kearney_hall.js';
import * as b62 from './b62_currant_hall.js';
import * as b63 from './b63_aggie_stadium.js';
import * as b64 from './b64_dobbins.js';
import * as b65 from './b65_welch.js';
import * as b66 from './b66_utility_tower.js';
import * as b67 from './b67_unitrans_maintenance.js';
import * as b68 from './b68_the_grove.js';

import * as b69 from './b69_regal_holiday.js';
import * as b70 from './b70_davis_commons.js';
import * as b71 from './b71_baggins_end.js';

import * as b72 from './b72_roessler_hall.js';
import * as b74 from './b74_kemper_lobby.js';
import * as b76 from './b76_rock_hall.js';
import * as b78 from './b78_chemistry_179.js';
import * as b77 from './b77_hutchison_gatehouse.js';
import * as b75 from './b75_esau_hall.js';
import * as b73 from './b73_bainer_east.js';

export const ALL_BUILDINGS = Object.freeze([
  b01,
  b02,
  b03,
  b04,
  b05,
  b06,
  b07,
  b08,
  b09,
  b10,
  b11,
  b12,
  b13,
  b14,
  b15,
  b16,
  b17,
  b18,
  b19,
  b20,
  b21,
  b22,
  b23,
  b24,
  b25,
  b26,
  b27,
  b28,
  b29,
  b30,
  b31,
  b32,
  b33,
  b34,
  b35,
  b36,
  b37,
  b38,
  b39,
  b40,
  b41,
  b42,
  b43,
  b44,
  b45,
  b46,
  b47,
  b48,
  b49,
  b50,
  b51,
  b52,
  b53,
  b54,
  b55,
  b56,
  b57,
  b58,
  b59,
  b60,
  b61,b62,b63,b64,b65,b66,b67,b68,b69,b70,b71,b72,b73,b74,b75,b76,b77,b78,
]);

const EGGHEAD_ZONE_IDS = new Set([
  'EGGHEAD_FINALS_LUCK',
  'EGGHEAD_STARGAZER',
  'EGGHEAD_YIN_YANG',
  'EGGHEAD_EYE_ON_MRAK',
  'EGGHEAD_SEE_NO_EVIL',
]);

function isEggheadZone(z) {
  return Boolean(z && EGGHEAD_ZONE_IDS.has(z.id));
}

function is2amWitchingHour(h) {
  return Number.isFinite(h) && h >= 1.85 && h < 4.0;
}

/**
 * Minimum distance from `(px, pz)` to any ground-level building collider.
 * @param {any[]} localCols
 * @param {number} px
 * @param {number} pz
 * @param {number} groundY
 */
function minGroundColliderClearance(localCols, px, pz, groundY) {
  let minD = Infinity;
  for (let i = 0; i < localCols.length; i++) {
    const c = localCols[i];
    if (!c || (c.baseY ?? 0) - groundY > 2.2) continue;
    const d = c.kind === 'circle'
      ? Math.hypot(px - c.x, pz - c.z) - c.radius
      : wallDistance(c, px, pz).distance;
    if (d < minD) minD = d;
  }
  return minD;
}

/**
 * Pick an unobstructed ground teleport coordinate inside `primaryZone` near `(zx, zz)`.
 * @param {any} primaryZone
 * @param {any[]} localCols
 * @param {number} yaw
 * @param {number} groundY
 */
function computeSafeLandmarkWarp(primaryZone, localCols, yaw, groundY) {
  const zx = Number(primaryZone?.x ?? 0);
  const zz = Number(primaryZone?.z ?? 0);
  const maxR = Math.max(2.0, Number(primaryZone?.radius ?? 3.4) - 0.25);
  const centerClr = minGroundColliderClearance(localCols, zx, zz, groundY);
  if (centerClr >= 0.65) {
    return { x: Number(zx.toFixed(2)), z: Number(zz.toFixed(2)) };
  }
  let bestX = zx;
  let bestZ = zz;
  let bestClr = centerClr;
  const radii = [1.6, 2.3, 3.0, 3.8];
  for (let ri = 0; ri < radii.length; ri++) {
    const r = Math.min(radii[ri], maxR);
    for (let k = 0; k < 8; k++) {
      const ang = yaw + (k * Math.PI) / 4;
      const cx = zx + Math.sin(ang) * r;
      const cz = zz + Math.cos(ang) * r;
      const clr = minGroundColliderClearance(localCols, cx, cz, groundY);
      if (clr >= 0.65) {
        return { x: Number(cx.toFixed(2)), z: Number(cz.toFixed(2)) };
      }
      if (clr > bestClr) {
        bestClr = clr;
        bestX = cx;
        bestZ = cz;
      }
    }
  }
  return { x: Number(bestX.toFixed(2)), z: Number(bestZ.toFixed(2)) };
}

/**
 * @param {any} light
 * @param {{ colorHex: number, intensity: number, distance: number, x: number, y: number, z: number } | null} desc
 * @param {{ activeBoost: number } | null} rec
 * @param {number} distSq
 * @param {number} nightFactor
 */
function applyPooledLight(light, desc, rec, distSq, nightFactor) {
  if (!desc || !rec) {
    light.intensity = 0;
    light.visible = false;
    return;
  }
  const d = Math.sqrt(distSq);
  const fade = d < 26 ? 1 : (42 - d) / 16;
  const mult = Math.max(nightFactor, rec.activeBoost * 0.85) * Math.max(0, fade);
  const nextInt = mult > 0.02 ? desc.intensity * mult : 0;
  light.intensity = nextInt;
  light.visible = nextInt > 0.01;
  if (light.visible) {
    light.color.setHex(desc.colorHex);
    light.distance = Math.min(24, desc.distance || 22);
    light.position.set(desc.x, desc.y, desc.z);
  }
}

/**
 * Mount all 60 detailed interactive buildings and landmarks into the Three.js scene.
 * @param {any} scene
 * @param {any} [terrain]
 * @param {any} [lighting]
 * @param {{ bus?: any }} [options]
 */
export function createBuildings(scene, terrain = null, lighting = null, { bus = DavisBus } = {}) {
  const root = new THREE.Group();
  root.name = 'AggieDetailedBuildings';
  scene?.add?.(root);

  const resources = createSharedBuildingResources(lighting);
  /** @type {Array<{ mod: any, meta: import('./types.js').BuildingMeta, lightDescs: Array<{ colorHex: number, intensity: number, distance: number, x: number, y: number, z: number }>, scene: ReturnType<typeof instantiateBuildingModule> | null, activeBoost: number, activeZone: string }>} */
  const records = [];
  /** @type {Map<string, (typeof records)[number]>} */
  const recordById = new Map();
  /** @type {any[]} */
  const colliders = [];
  /** @type {any[]} */
  const cameraPanels = [];
  /** @type {any[]} */
  const interactiveZones = [];
  /** @type {Array<{ id: string, num: number, code: string, name: string, district: string, x: number, z: number, warpX: number, warpZ: number, prompt: string }>} */
  const landmarkCatalog = [];

  for (let i = 0; i < ALL_BUILDINGS.length; i++) {
    const mod = ALL_BUILDINGS[i];
    const info = extractBuildingMetadata(mod, terrain);
    cameraPanels.push(...info.cameraPanels);
    const rec = {
      mod,
      meta: info.meta,
      lightDescs: info.lightDescs,
      scene: /** @type {ReturnType<typeof instantiateBuildingModule> | null} */ (null),
      activeBoost: 0, activeZone: "",
    };
    records.push(rec);
    recordById.set(info.meta.id, rec);
    for (let j = 0; j < info.colliders.length; j++) {
      colliders.push(info.colliders[j]);
    }
    for (let j = 0; j < info.interactiveZones.length; j++) {
      interactiveZones.push(info.interactiveZones[j]);
    }
    const primaryZone = info.interactiveZones.find((z) => (z.y ?? 0) <= 1.5) || info.interactiveZones[0] || {
      x: info.meta.origin.x,
      z: info.meta.origin.z,
      radius: 3.6,
      label: `Press E · ${info.meta.name}`,
    };
    const baseY = terrain?.getGroundHeight?.(primaryZone.x, primaryZone.z) ?? 0;
    const safeWarp = computeSafeLandmarkWarp(primaryZone, info.colliders, info.meta.origin.yaw || 0, baseY);
    landmarkCatalog.push(Object.freeze({
      id: info.meta.id,
      num: i + 1,
      code: `B${String(i + 1).padStart(2, '0')}`,
      name: info.meta.name,
      district: info.meta.district || 'CAMPUS',
      x: Number(Number(primaryZone.x).toFixed(2)),
      z: Number(Number(primaryZone.z).toFixed(2)),
      warpX: safeWarp.x,
      warpZ: safeWarp.z,
      prompt: primaryZone.label || `Press E · ${info.meta.name}`,
    }));
  }

  // Fixed pool of up to 2 distance-culled accent PointLights (1 on Balanced, 2 on High, 0 on Low; off in daytime)
  const pooledLights = [0, 1].map(() => {
    const light = new THREE.PointLight(0xffcf87, 0, 22, 1.5);
    light.castShadow = false;
    light.visible = false;
    root.add(light);
    return light;
  });
  /** @type {'low' | 'medium' | 'high'} */
  let qualityTier = 'medium';
  let detailScale = 0.85;
  let propDist = 96;
  let lightSlotsAllowed = 1;

  /** @param {'low' | 'medium' | 'high'} tier */
  function setQualityTier(tier) {
    qualityTier = tier === 'low' || tier === 'high' ? tier : 'medium';
    if (qualityTier === 'low') {
      detailScale = 0.64;
      propDist = 54;
      lightSlotsAllowed = 0;
      for (let i = 0; i < records.length; i++) {
        const rec = records[i];
        if (rec.scene && !rec.scene.group.visible && rec.activeBoost <= 0) {
          rec.scene.disposeScene();
          rec.scene = null;
        }
      }
    } else if (qualityTier === 'high') {
      detailScale = 1.0;
      propDist = 145;
      lightSlotsAllowed = 2;
    } else {
      detailScale = 0.85;
      propDist = 96;
      lightSlotsAllowed = 1;
    }
  }

  const INTERACTED_STORAGE_KEY = 'davisSim.interactedBuildings.v1';
  const interactedBuildingIds = new Set((() => {
    try {
      const raw = globalThis.localStorage?.getItem(INTERACTED_STORAGE_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr.filter((id) => typeof id === 'string') : [];
    } catch {
      return [];
    }
  })());
  const unlockedTiers = new Set();
  for (const t of [5, 15, 30, 60]) {
    if (interactedBuildingIds.size >= t) unlockedTiers.add(t);
  }
  const emitBuildingsProgress = () => {
    bus?.emit?.('buildings:progress', {
      count: interactedBuildingIds.size,
      total: ALL_BUILDINGS.length,
      interactedIds: [...interactedBuildingIds],
      catalog: landmarkCatalog,
    });
  };
  emitBuildingsProgress();
  let elapsedTime = 0;
  let currentHour = CLOCK_CONFIG.startingHour;
  let eggheadBossActive = false;
  let eggheadRumorShown = false;
  /** @type {import('./types.js').AnimState} */
  const animState = { time: 0, dt: 0.016, nightFactor: 0, activeBoost: 0, activeZone: "" };

  /** @type {Array<() => void>} */
  const unsubs = [];
  if (bus && typeof bus.on === 'function') {
    unsubs.push(
      bus.on('time:tick', (d) => {
        if (Number.isFinite(d?.hourFloat)) currentHour = d.hourFloat;
      }),
      bus.on('egghead:bossState', (d) => {
        eggheadBossActive = Boolean(d?.active);
      }),
      bus.on('egghead:requestProgress', () => {
        emitBuildingsProgress();
      }),
    );
  }

  /** @param {string | undefined} buildingId */
  function creditBuildingAchievement(buildingId) {
    if (!buildingId || interactedBuildingIds.has(buildingId)) return;
    interactedBuildingIds.add(buildingId);
    try {
      globalThis.localStorage?.setItem(INTERACTED_STORAGE_KEY, JSON.stringify([...interactedBuildingIds]));
    } catch {
      /* ignore storage errors */
    }
    emitBuildingsProgress();
    const count = interactedBuildingIds.size;
    if (count >= 5 && !unlockedTiers.has(5)) {
      unlockedTiers.add(5);
      bus.emit('achievement:unlock', {
        id: 'CAMPUS_ARCHITECT_5',
        name: 'Davis Explorer (5 Landmarks)',
      });
    }
    if (count >= 15 && !unlockedTiers.has(15)) {
      unlockedTiers.add(15);
      bus.emit('achievement:unlock', {
        id: 'CAMPUS_ARCHITECT_15',
        name: 'Aggie Preservationist (15 Landmarks)',
      });
    }
    if (count >= 30 && !unlockedTiers.has(30)) {
      unlockedTiers.add(30);
      bus.emit('achievement:unlock', {
        id: 'CAMPUS_ARCHITECT_30',
        name: 'Master Campus Architect (30 Landmarks)',
      });
    }
    if (count >= 60 && !unlockedTiers.has(60)) {
      unlockedTiers.add(60);
      bus.emit('achievement:unlock', {
        id: 'CAMPUS_ARCHITECT_60',
        name: 'Grand Master of Davis (All 60 Landmarks)',
      });
    }
  }

  /**
   * Execute an interactive building zone effect (caffeine, speed surge, milk, elevator, bell, chime, showcase).
   * @param {any} zone
   * @param {{ player?: any, engine?: any }} [ctx]
   */
  function triggerZone(zone, { player = null, engine = null } = {}) {
    if (!zone) return false;
    const now = Date.now();
    if (now < (zone.cooldownUntilMs || 0)) return false;

    const egghead = isEggheadZone(zone);
    if (egghead) {
      if (eggheadBossActive) return false;
      if (is2amWitchingHour(currentHour)) {
        zone.cooldownUntilMs = now + 8000;
        const rec = recordById.get(zone.buildingId);
        if (rec) rec.activeBoost = 1.0;
        engine?.addShake?.(0.75, 0.55);
        bus.emit('egghead:awaken', {
          x: zone.x,
          z: zone.z,
          zoneId: zone.id,
          buildingId: zone.buildingId,
        });
        creditBuildingAchievement(zone.buildingId);
        return true;
      }
    }

    zone.cooldownUntilMs = now + (zone.cooldownMs ?? 6000);

    const rec = recordById.get(zone.buildingId);
    if (rec) { rec.activeBoost = 1.0; rec.activeZone = zone.id; }

    switch (zone.effect) {
      case 'CAFFEINE':
        player?.applyCaffeineBoost?.();
        player?.applySpeedSurge?.(zone.surgeSpeed ?? 8, zone.surgeSeconds ?? 6);
        bus.emit('toy:boost', { padName: zone.title });
        break;
      case 'METHANE_MILK':
        player?.applyMethaneBoost?.();
        bus.emit('cow:milk', { x: zone.x, z: zone.z });
        break;
      case 'SPEED_SURGE':
        player?.applySpeedSurge?.(zone.surgeSpeed ?? 12, zone.surgeSeconds ?? 8);
        bus.emit('toy:boost', { padName: zone.title });
        break;
      case 'ELEVATOR':
        if (zone.dismountOnTeleport && player?.getState?.().isBiking) {
          player?.toggleBike?.();
        }
        if (zone.teleportWorld) {
          const tp = zone.teleportWorld;
          const groundAtDest = terrain?.getGroundHeight?.(tp.x, tp.z) ?? 0;
          const baseOriginY = rec ? zone.originBaseY : groundAtDest;
          const ty = tp.y > 2 ? baseOriginY + tp.y : groundAtDest + tp.y;
          player?.teleportTo?.(tp.x, ty, tp.z, tp.yaw);
        }
        engine?.addShake?.(0.22, 0.18);
        bus.emit('stunt:trick', { title: zone.title, subtitle: zone.subtitle, points: 150 });
        break;
      case 'BELL':
        bus.emit('player:bell', {
          x: zone.x,
          z: zone.z,
          turkeysScattered: 0,
          bikersStartled: 0,
          cowsMooed: 0,
        });
        bus.emit('stunt:trick', { title: zone.title, subtitle: zone.subtitle, points: 100 });
        break;
      case 'CHIME':
      case 'SHOWCASE':
      default:
        engine?.addShake?.(0.16, 0.14);
        bus.emit('stunt:trick', { title: zone.title, subtitle: zone.subtitle, points: 125 });
        break;
    }

    if (zone.toast) {
      let toastText = zone.toast;
      if (egghead && !eggheadRumorShown) {
        eggheadRumorShown = true;
        toastText = `${toastText} Rumor has it: awaken all 5 Eggheads at 2:00 AM to unlock the Main Quad Final Exam...`;
      }
      bus.emit('toast', {
        text: toastText,
        tone: zone.tone === 'orange' ? 'info' : 'good',
      });
    }

    creditBuildingAchievement(zone.buildingId);

    return true;
  }

  /**
   * @param {number} dt
   * @param {{ x?: number, y?: number, z?: number } | null} [playerPos]
   * @param {{ streetlampIntensity?: number } | null} [lightState]
   */
  function update(dt, playerPos = null, lightState = null) {
    const safeDt = Math.max(0, Math.min(0.1, Number.isFinite(dt) ? dt : 0.016));
    elapsedTime += safeDt;

    const px = Number.isFinite(playerPos?.x) ? /** @type {number} */ (playerPos?.x) : 0;
    const pz = Number.isFinite(playerPos?.z) ? /** @type {number} */ (playerPos?.z) : 0;
    const rawLamp = Number.isFinite(lightState?.streetlampIntensity)
      ? /** @type {number} */ (lightState?.streetlampIntensity)
      : 0.2;
    const nightFactor = Math.max(0, Math.min(1, (rawLamp - 0.1) / 1.0));

    animState.time = elapsedTime;
    animState.dt = safeDt;
    animState.nightFactor = nightFactor;

    /** @type {{ colorHex: number, intensity: number, distance: number, x: number, y: number, z: number } | null} */
    let best0Desc = null;
    /** @type {(typeof records)[number] | null} */
    let best0Rec = null;
    let best0DistSq = Infinity;
    /** @type {{ colorHex: number, intensity: number, distance: number, x: number, y: number, z: number } | null} */
    let best1Desc = null;
    /** @type {(typeof records)[number] | null} */
    let best1Rec = null;
    let best1DistSq = Infinity;

    const maxLightDistSq = 42 * 42;
    const maxCap = qualityTier === 'low' ? 92 : 115;
    const evictMargin = qualityTier === 'low' ? 75 : 200;
    const maxSignWidth = qualityTier === 'high' ? 512 : 256;

    for (let i = 0; i < records.length; i++) {
      const rec = records[i];
      if (rec.activeBoost > 0) {
        rec.activeBoost = Math.max(0, rec.activeBoost - safeDt / 4.5);
      }

      const dx = px - rec.meta.origin.x;
      const dz = pz - rec.meta.origin.z;
      const dSq = dx * dx + dz * dz;
      const baseR = rec.meta.detailRadius || 60;
      const r = Math.max(Math.min(baseR, maxCap), baseR * detailScale);
      const wasVisible = Boolean(rec.scene && rec.scene.group.visible);
      const thresh = wasVisible ? r + 6 : r;
      const visible = dSq <= thresh * thresh;

      if (!visible) {
        if (rec.scene) {
          rec.scene.group.visible = false;
          const evictR = r + evictMargin;
          if (dSq > evictR * evictR && rec.activeBoost <= 0) {
            rec.scene.disposeScene();
            rec.scene = null;
          }
        }
        continue;
      }

      if (!rec.scene) {
        rec.scene = instantiateBuildingModule(rec.mod, {
          root,
          terrain,
          resources,
          skipMetadata: true,
          maxSignWidth,
        });
      }
      const sc = rec.scene;
      sc.group.visible = true;
      sc.ensureShellSigns();

      if (sc.detailGroup) {
        const effectivePropR = baseR >= 350 ? Math.max(propDist, qualityTier === 'low' ? 96 : 128) : propDist;
        const propThresh = sc.detailGroup.visible ? effectivePropR + 8 : effectivePropR;
        const detailVisible = dSq <= propThresh * propThresh;
        sc.detailGroup.visible = detailVisible;
        if (detailVisible) sc.ensureDetailSigns();
      }

      if (sc.animFns.length > 0 && (dSq <= 125 * 125 || rec.activeBoost > 0)) {
        animState.activeBoost = rec.activeBoost;
        animState.activeZone = rec.activeBoost > 0 ? rec.activeZone : "";
        for (let a = 0; a < sc.animFns.length; a++) {
          sc.animFns[a](animState);
        }
      }

      if (lightSlotsAllowed === 0) continue;

      for (let l = 0; l < rec.lightDescs.length; l++) {
        const desc = rec.lightDescs[l];
        const ldx = px - desc.x;
        const ldz = pz - desc.z;
        const lDistSq = ldx * ldx + ldz * ldz;
        if (lDistSq > maxLightDistSq) continue;
        if (lDistSq < best0DistSq) {
          best1Desc = best0Desc;
          best1Rec = best0Rec;
          best1DistSq = best0DistSq;
          best0Desc = desc;
          best0Rec = rec;
          best0DistSq = lDistSq;
        } else if (lDistSq < best1DistSq) {
          best1Desc = desc;
          best1Rec = rec;
          best1DistSq = lDistSq;
        }
      }
    }

    if (lightSlotsAllowed >= 1) {
      applyPooledLight(pooledLights[0], best0Desc, best0Rec, best0DistSq, nightFactor);
    } else {
      applyPooledLight(pooledLights[0], null, null, Infinity, 0);
    }
    if (lightSlotsAllowed >= 2) {
      applyPooledLight(pooledLights[1], best1Desc, best1Rec, best1DistSq, nightFactor);
    } else {
      applyPooledLight(pooledLights[1], null, null, Infinity, 0);
    }
  }

  function getInteractiveZones() {
    return interactiveZones;
  }

  function dispose() {
    for (const off of unsubs) off();
    for (let i = 0; i < records.length; i++) {
      records[i].scene?.disposeScene?.();
      records[i].scene = null;
    }
    scene?.remove?.(root);
    resources.dispose();
  }

  return {
    root,
    colliders,
    cameraPanels,
    getInteractiveZones,
    getLandmarkCatalog: () => landmarkCatalog,
    getInteractedIds: () => [...interactedBuildingIds],
    triggerZone,
    setQualityTier,
    update,
    dispose,
  };
}
