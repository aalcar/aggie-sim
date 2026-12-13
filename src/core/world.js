/**
 * Aggie Simulator — 3D World Bootstrapper (Astra 6.3 lane).
 * Pure world/engine/player orchestration with ZERO cross-lane UI or Net imports.
 * Boots Three.js engine, dynamic lighting, terrain, OSM chunks, landmarks,
 * billboards, ambient Davis life, world entities, player controller, and
 * non-crime world interactions, exposing frame hooks for external UI/Net layers.
 */
import { DavisBus, GAME_TITLE } from '../../contracts/WORLD_CONTRACT.js';
import { createEngine } from './engine.js';
import { createLighting } from './lighting.js';
import { createTerrain } from '../world/terrain.js';
import { createChunkManager } from '../world/chunks.js';
import { createLandmarks } from '../world/landmarks.js';
import { createBillboards } from '../world/billboards.js';
import { createAmbient } from '../world/ambient.js';
import { createWorldEntities } from '../world/entities.js';
import { createToys } from '../world/toys.js';
import { createUnitrans } from '../world/unitrans.js';
import { createScooterOpps } from '../world/scooters.js';
import { createPlayerController } from '../player/controller.js';
import { createWorldInteract } from '../player/world_interact.js';

function findBillboardId(obj) {
  let cur = obj;
  while (cur) {
    if (cur.userData && cur.userData.billboardId) return cur.userData.billboardId;
    cur = cur.parent;
  }
  return null;
}

/**
 * @param {{ container?: HTMLElement | null, bus?: any, getCrimeClockT?: (() => number) | null, onBillboardClick?: ((billboardId: string) => void) | null }} [options]
 */
export async function createWorld({
  container = null,
  bus = DavisBus,
  getCrimeClockT = null,
  onBillboardClick = null,
} = {}) {
  if (typeof document !== 'undefined') {
    document.title = GAME_TITLE;
  }

  const gameRoot =
    container ||
    (typeof document !== 'undefined'
      ? document.getElementById('game-root') || document.body
      : null);

  // any: engine.js infers container's type from its `= null` default; type it there once PR #22 lands.
  const engine = createEngine({ container: /** @type {any} */ (gameRoot) });
  const lighting = createLighting(engine.scene, { bus });
  const terrain = createTerrain(engine.scene);
  engine.setLighting(lighting);
  engine.setTerrain(terrain);

  const chunks = createChunkManager(engine.scene, terrain, lighting);
  await chunks.load('./data/davis_chunks.json');

  const landmarks = createLandmarks(engine.scene, terrain, lighting, { bus });
  const billboards = createBillboards(engine.scene, { bus });

  const landmarkColliders = landmarks.colliders || [];
  function getColliders(x, z, radius = 25) {
    const chunkCols = chunks.getCollidersNear(x, z, radius) || [];
    const r = radius + 24;
    const nearLandmarks = [];
    for (let i = 0; i < landmarkColliders.length; i++) {
      const c = landmarkColliders[i];
      if (c.minX<=x+r && c.maxX>=x-r && c.minZ<=z+r && c.maxZ>=z-r) {
        nearLandmarks.push(c);
      }
    }
    return chunkCols.length ? chunkCols.concat(nearLandmarks) : nearLandmarks;
  }

  const ambient = createAmbient(engine.scene, terrain, { getColliders });
  const entities = createWorldEntities(engine.scene, terrain, { bus });
  const toys = createToys(engine.scene, terrain, { bus });
  const unitrans = createUnitrans(engine.scene, terrain, { bus });
  const scooters = createScooterOpps(engine.scene, terrain, { bus, getColliders });

  const player = createPlayerController({
    scene: engine.scene,
    terrain,
    engine,
    getColliders,
    ambient,
    toys,
    unitrans,
    scooters,
    bus,
  });

  const unsubGpsPin = bus.on('gps:pin', (d) => {
    toys?.setPinnedTarget?.(d ?? null);
  });

  const worldInteract = createWorldInteract({
    bus,
    player,
    landmarks,
    ambient,
    billboards,
  });

  // Prime initial chunk streaming around spawn before first frame
  const initState = player.getState();
  chunks.update(initState.x, initState.z);

  // Crime clock synchronization for sweeping security camera cones
  let clockT = 0;
  let currentCrimeGetter = getCrimeClockT;
  const resolveClockT = () => {
    const ext = typeof currentCrimeGetter === 'function' ? currentCrimeGetter() : null;
    return Number.isFinite(ext) ? ext : clockT;
  };

  // Optional per-frame listeners (used by UI/minimap layers without cross-lane imports)
  const frameListeners = new Set();
  function addFrameListener(fn) {
    if (typeof fn !== 'function') return () => {};
    frameListeners.add(fn);
    return () => frameListeners.delete(fn);
  }

  // Click 3D Sponsor Billboards directly in the viewport
  function onCanvasClick(e) {
    if (engine.wasLastPointerDrag()) return;
    const hit = engine.raycastClick(e.clientX, e.clientY, billboards.clickableMeshes);
    if (!hit) return;
    const billboardId = findBillboardId(hit.object);
    if (billboardId) {
      bus.emit('billboard:click', { billboardId });
      onBillboardClick?.(billboardId);
    }
  }
  engine.canvas.addEventListener('click', onCanvasClick);

  // Main 60 FPS Loop
  engine.startLoop((dt) => {
    clockT += dt;
    player.update(dt);
    const p = player.getState();

    lighting.update(dt, p);
    terrain.update(dt);
    chunks.update(p.x, p.z);

    const lightState = lighting.getState();
    const camClock = resolveClockT();
    landmarks.update(dt, camClock, lightState);
    billboards.update(dt);
    ambient.update(dt, p, p.speed);
    entities.update(dt);
    toys?.update?.(dt, p, lightState);
    unitrans.update(dt, p);
    scooters.update(dt, p);
    worldInteract.update(dt);

    engine.updateCamera(dt, p, p.yaw, p.isBiking);

    for (const fn of frameListeners) {
      fn(dt, p, lightState);
    }
  });

  return {
    engine,
    lighting,
    terrain,
    chunks,
    landmarks,
    billboards,
    ambient,
    entities,
    toys,
    unitrans,
    scooters,
    player,
    worldInteract,
    setCrimeClockGetter(fn) {
      currentCrimeGetter = fn;
    },
    addFrameListener,
    getDrawCalls: () => engine.getDrawCalls(),
    dispose() {
      unsubGpsPin?.();
      engine.canvas.removeEventListener('click', onCanvasClick);
      frameListeners.clear();
      worldInteract.dispose();
      player.dispose();
      scooters.dispose();
      unitrans.dispose();
      toys?.dispose?.();
      entities.dispose();
      ambient.dispose();
      billboards.dispose();
      landmarks.dispose();
      chunks.dispose?.();
      terrain.dispose?.();
      lighting.dispose();
      engine.dispose();
    },
  };
}
