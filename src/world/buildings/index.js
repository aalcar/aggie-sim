/**
 * Registry, Distance Culling, Pooled Lights, Animation Clock & Interactive Dispatch
 * for Aggie Simulator's 30 Detailed Buildings.
 */
import * as THREE from 'three';
import { DavisBus } from '../../../contracts/WORLD_CONTRACT.js';
import { createSharedBuildingResources, instantiateBuildingModule } from './kit.js';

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
]);

/**
 * Mount all 30 detailed interactive buildings into the Three.js scene.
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
  /** @type {Array<ReturnType<typeof instantiateBuildingModule>>} */
  const records = [];
  /** @type {Map<string, ReturnType<typeof instantiateBuildingModule>>} */
  const recordById = new Map();
  /** @type {any[]} */
  const colliders = [];
  /** @type {any[]} */
  const interactiveZones = [];

  for (let i = 0; i < ALL_BUILDINGS.length; i++) {
    const rec = instantiateBuildingModule(ALL_BUILDINGS[i], { root, terrain, resources });
    records.push(rec);
    recordById.set(rec.meta.id, rec);
    for (let j = 0; j < rec.colliders.length; j++) {
      colliders.push(rec.colliders[j]);
    }
    for (let j = 0; j < rec.interactiveZones.length; j++) {
      interactiveZones.push(rec.interactiveZones[j]);
    }
  }

  // Fixed pool of 2 distance-culled accent PointLights to stay lightweight at night
  const pooledLights = [0, 1].map(() => {
    const light = new THREE.PointLight(0xffcf87, 0, 22, 1.5);
    light.castShadow = false;
    root.add(light);
    return light;
  });

  const interactedBuildingIds = new Set();
  const unlockedTiers = new Set();
  let elapsedTime = 0;

  /**
   * Execute an interactive building zone effect (caffeine, speed surge, milk, elevator, bell, chime, showcase).
   * @param {any} zone
   * @param {{ player?: any, engine?: any }} [ctx]
   */
  function triggerZone(zone, { player = null, engine = null } = {}) {
    if (!zone) return false;
    const now = Date.now();
    if (now < (zone.cooldownUntilMs || 0)) return false;
    zone.cooldownUntilMs = now + (zone.cooldownMs ?? 6000);

    const rec = recordById.get(zone.buildingId);
    if (rec) rec.activeBoost = 1.0;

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
      bus.emit('toast', {
        text: zone.toast,
        tone: zone.tone === 'orange' ? 'info' : 'good',
      });
    }

    if (zone.buildingId && !interactedBuildingIds.has(zone.buildingId)) {
      interactedBuildingIds.add(zone.buildingId);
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
          name: 'Master Campus Architect (All 30 Buildings)',
        });
      }
    }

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

    /** @type {any} */
    let best0 = null;
    /** @type {any} */
    let best1 = null;

    for (let i = 0; i < records.length; i++) {
      const rec = records[i];
      if (rec.activeBoost > 0) {
        rec.activeBoost = Math.max(0, rec.activeBoost - safeDt / 4.5);
      }

      const dist = Math.hypot(px - rec.meta.origin.x, pz - rec.meta.origin.z);
      const visible = dist <= (rec.meta.detailRadius || 60);
      rec.group.visible = visible;

      if (!visible) continue;

      if (rec.animFns.length > 0) {
        const animState = {
          time: elapsedTime,
          dt: safeDt,
          nightFactor,
          activeBoost: rec.activeBoost,
        };
        for (let a = 0; a < rec.animFns.length; a++) {
          rec.animFns[a](animState);
        }
      }

      for (let l = 0; l < rec.lightDescs.length; l++) {
        const desc = rec.lightDescs[l];
        const lDist = Math.hypot(px - desc.x, pz - desc.z);
        if (lDist > 42) continue;
        const cand = { desc, rec, dist: lDist };
        if (!best0 || cand.dist < best0.dist) {
          best1 = best0;
          best0 = cand;
        } else if (!best1 || cand.dist < best1.dist) {
          best1 = cand;
        }
      }
    }

    const chosen = [best0, best1];
    for (let i = 0; i < pooledLights.length; i++) {
      const light = pooledLights[i];
      const slot = chosen[i];
      if (!slot) {
        light.intensity = 0;
        continue;
      }
      const { desc, rec } = slot;
      const mult = Math.max(nightFactor, rec.activeBoost * 0.85);
      light.color.setHex(desc.colorHex);
      light.distance = Math.min(24, desc.distance || 22);
      light.position.set(desc.x, desc.y, desc.z);
      light.intensity = mult > 0.02 ? desc.intensity * mult : 0;
    }
  }

  function getInteractiveZones() {
    return interactiveZones;
  }

  function dispose() {
    scene?.remove?.(root);
    resources.dispose();
  }

  return {
    root,
    colliders,
    getInteractiveZones,
    triggerZone,
    update,
    dispose,
  };
}
