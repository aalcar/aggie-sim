/**
 * Aggie Simulator — 3D World Bootstrapper (Astra 6.3 lane).
 * Pure world/engine/player orchestration with ZERO cross-lane UI or Net imports.
 * Boots Three.js engine, dynamic lighting, terrain, OSM chunks, landmarks,
 * billboards, ambient Davis life, world entities, player controller, and
 * non-crime world interactions, exposing frame hooks for external UI/Net layers.
 */
import * as THREE from 'three';
import { DavisBus, GAME_TITLE } from '../../contracts/WORLD_CONTRACT.js';
import { createEngine } from './engine.js';
import { createLighting } from './lighting.js';
import { createTerrain } from '../world/terrain.js';
import { createChunkManager } from '../world/chunks.js';
import { createLandmarks } from '../world/landmarks.js';
import { createBuildings } from '../world/buildings/index.js';
import { createCampusEggheadShrines } from '../world/eggheads.js';
import { createSpeakeasy } from '../world/speakeasy.js';
import { createAtms } from '../world/atms.js';
import { createBillboards } from '../world/billboards.js';
import { createAmbient } from '../world/ambient.js';
import { createWorldEntities } from '../world/entities.js';
import { createToys } from '../world/toys.js';
import { createCampusActivities } from '../world/sprints.js';
import { createUnitrans } from '../world/unitrans.js';
import { createPlayerController } from '../player/controller.js';
import { createWorldInteract } from '../player/world_interact.js';

const STATIC_COL_CELL = 32;

function pushRingPrism(out, ring, y0, y1) {
  const n = ring.length;
  if (n < 3) return;
  for (let i = 0; i < n; i++) {
    const [x0, z0] = ring[i];
    const [x1, z1] = ring[(i + 1) % n];
    // Bottom edge, top edge, vertical corner post
    out.push(x0, y0, z0, x1, y0, z1);
    out.push(x0, y1, z0, x1, y1, z1);
    out.push(x0, y0, z0, x0, y1, z0);
  }
}

/**
 * Spatial hash key for 32m static collider grid cells.
 * @param {number} gx
 * @param {number} gz
 */
function staticCellKey(gx, gz) {
  return gx * 65536 + gz;
}

/**
 * Index static colliders into a 32m spatial hash grid once at boot.
 * @param {Map<number, any[]>} grid
 * @param {any[]} list
 */
function indexStaticColliders(grid, list) {
  for (let i = 0; i < list.length; i++) {
    const c = list[i];
    if (
      !c ||
      !Number.isFinite(c.minX) ||
      !Number.isFinite(c.maxX) ||
      !Number.isFinite(c.minZ) ||
      !Number.isFinite(c.maxZ)
    ) {
      continue;
    }
    const gx0 = Math.floor(c.minX / STATIC_COL_CELL);
    const gx1 = Math.floor(c.maxX / STATIC_COL_CELL);
    const gz0 = Math.floor(c.minZ / STATIC_COL_CELL);
    const gz1 = Math.floor(c.maxZ / STATIC_COL_CELL);
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const k = staticCellKey(gx, gz);
        let cell = grid.get(k);
        if (!cell) {
          cell = [];
          grid.set(k, cell);
        }
        cell.push(c);
      }
    }
  }
}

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
  (/** @type {any} */ (chunks)).setQualityTier?.(engine.getQualityTier());
  const [,transit]=await Promise.all([
    chunks.load('./data/davis_chunks.json'),
    createUnitrans(engine.scene,terrain,bus,lighting).catch(error=>{
      console.warn('Unitrans unavailable',error);
      return null;
    }),
  ]);

  const landmarks = createLandmarks(engine.scene, terrain, lighting, { bus });
  const buildings = createBuildings(engine.scene, terrain, lighting, { bus });
  const eggheads = createCampusEggheadShrines(engine.scene, terrain, { bus });
  const speakeasy = createSpeakeasy(engine.scene, { bus });
  const atms = createAtms(engine.scene, terrain, { bus });
  const billboards = createBillboards(engine.scene, { bus });

  const landmarkColliders = landmarks.colliders || [];
  const buildingColliders = buildings.colliders || [];
  const eggheadColliders = eggheads.colliders || [];
  const speakeasyColliders = speakeasy.colliders || [];
  const atmColliders = atms.colliders || [];
  /** @type {Map<number, any[]>} */
  const staticColGrid = new Map();
  const seenStaticCols = new Set();
  /** @type {Map<number, any[]>} */
  const panelGrid = new Map();
  indexStaticColliders(panelGrid, buildings.cameraPanels);
  indexStaticColliders(staticColGrid, landmarkColliders);
  indexStaticColliders(staticColGrid, buildingColliders);
  indexStaticColliders(staticColGrid, eggheadColliders);
  indexStaticColliders(staticColGrid, speakeasyColliders);
  indexStaticColliders(staticColGrid, atmColliders);

  /**
   * @param {number} x
   * @param {number} z
   * @param {number} [radius]
   * @param {any[] | null} [out]
   */
  function getColliders(x, z, radius = 25, out = null) {
    const target = Array.isArray(out) ? out : [];
    const chunkCols = chunks.getCollidersNear(x, z, radius, target) || target;
    appendNearby(staticColGrid,x,z,radius,chunkCols);
    return chunkCols;
  }

  function appendNearby(grid,x,z,radius,chunkCols){
    const r = radius + 2;
    const minX = x - r;
    const maxX = x + r;
    const minZ = z - r;
    const maxZ = z + r;
    const gx0 = Math.floor(minX / STATIC_COL_CELL);
    const gx1 = Math.floor(maxX / STATIC_COL_CELL);
    const gz0 = Math.floor(minZ / STATIC_COL_CELL);
    const gz1 = Math.floor(maxZ / STATIC_COL_CELL);
    seenStaticCols.clear();
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const cell = grid.get(staticCellKey(gx, gz));
        if (!cell) continue;
        for (let i = 0; i < cell.length; i++) {
          const c = cell[i];
          if (seenStaticCols.has(c)) continue;
          seenStaticCols.add(c);
          if (c.minX <= maxX && c.maxX >= minX && c.minZ <= maxZ && c.maxZ >= minZ) {
            chunkCols.push(c);
          }
        }
      }
    }
  }

  /** @type {any[]} */
  const cameraCols=[];
  function cameraObstacles(x,z,radius){
    getColliders(x,z,radius,cameraCols);
    appendNearby(panelGrid,x,z,radius,cameraCols);
    return cameraCols;
  }

  const ambient = createAmbient(engine.scene, terrain, { getColliders });
  const entities = createWorldEntities(engine.scene, terrain, { bus });
  const toys = createToys(engine.scene, terrain, { bus });
  const sprints = createCampusActivities(engine.scene, terrain, { bus });
  const unitrans = transit;

  const player = createPlayerController({
    scene: engine.scene,
    terrain,
    engine,
    getColliders,
    ambient,
    toys,
    unitrans,
    bus,
  });

  const unsubGpsPin = bus.on('gps:pin', (d) => {
    toys?.setPinnedTarget?.(d ?? null);
  });

  // ---- Real-time 3D Hitbox Wireframe Debug Visualizer (/hitboxes admin command) ----
  const hitboxDebugGroup = new THREE.Group();
  hitboxDebugGroup.name = 'AdminHitboxDebugOverlay';
  hitboxDebugGroup.visible = false;
  engine.scene.add(hitboxDebugGroup);

  const hitboxBldgMat = new THREE.LineBasicMaterial({ color: 0x00ff88, transparent: true, opacity: 0.92 });
  const hitboxLandmarkMat = new THREE.LineBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.95 });
  let showHitboxes = false;
  let lastHitboxBuildX = Infinity;
  let lastHitboxBuildZ = Infinity;

  function clearHitboxMeshes() {
    while (hitboxDebugGroup.children.length > 0) {
      const ch = hitboxDebugGroup.children.pop();
      ch?.geometry?.dispose?.();
    }
  }

  function rebuildHitboxOverlay(px, pz) {
    clearHitboxMeshes();
    lastHitboxBuildX = px;
    lastHitboxBuildZ = pz;
    const cols = getColliders(px, pz, 95);
    const bldgVerts = [];
    const lmVerts = [];

    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      if (!c) continue;
      const isLandmark = Boolean(c.label);
      const out = isLandmark ? lmVerts : bldgVerts;
      const y0 = (Number.isFinite(c.baseY) ? c.baseY : terrain.getGroundHeight(c.x ?? c.minX ?? px, c.z ?? c.minZ ?? pz)) + 0.04;
      const y1 = Number.isFinite(c.topY) ? c.topY : y0 + (Number(c.height) || 8);

      if (Array.isArray(c.footprint) && c.footprint.length >= 3) {
        pushRingPrism(out, c.footprint, y0, y1);
        if (Array.isArray(c.holes)) {
          for (let h = 0; h < c.holes.length; h++) {
            if (Array.isArray(c.holes[h]) && c.holes[h].length >= 3) {
              pushRingPrism(out, c.holes[h], y0, y1);
            }
          }
        }
      } else if (c.kind === 'circle' && Number.isFinite(c.x) && Number.isFinite(c.z) && Number.isFinite(c.radius)) {
        const segs = 20;
        const ring = [];
        for (let s = 0; s < segs; s++) {
          const a = (s / segs) * Math.PI * 2;
          ring.push([c.x + Math.cos(a) * c.radius, c.z + Math.sin(a) * c.radius]);
        }
        pushRingPrism(out, ring, y0, y1);
      } else if (Number.isFinite(c.minX) && Number.isFinite(c.maxX) && Number.isFinite(c.minZ) && Number.isFinite(c.maxZ)) {
        pushRingPrism(
          out,
          [
            [c.minX, c.minZ],
            [c.maxX, c.minZ],
            [c.maxX, c.maxZ],
            [c.minX, c.maxZ],
          ],
          y0,
          y1,
        );
      }
    }

    if (bldgVerts.length > 0) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(bldgVerts, 3));
      hitboxDebugGroup.add(new THREE.LineSegments(geo, hitboxBldgMat));
    }
    if (lmVerts.length > 0) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(lmVerts, 3));
      hitboxDebugGroup.add(new THREE.LineSegments(geo, hitboxLandmarkMat));
    }
  }

  const unsubAdminWorld = bus.on('admin:command', (d) => {
    const cmd = String(d?.cmd || '').toLowerCase();
    if (cmd !== 'hitboxes' && cmd !== 'colliders' && cmd !== 'hitbox') return;
    const arg = String(d?.args?.[0] || '').toLowerCase();
    showHitboxes = arg === 'on' || arg === '1' ? true : arg === 'off' || arg === '0' ? false : !showHitboxes;
    hitboxDebugGroup.visible = showHitboxes;
    if (showHitboxes) {
      const st = player.getState();
      rebuildHitboxOverlay(st.x, st.z);
    } else {
      clearHitboxMeshes();
    }
    bus.emit('toast', {
      text: `[ADMIN] 3D Building Hitbox Wireframes ${showHitboxes ? 'VISIBLE 📦 (green=buildings, cyan=landmarks)' : 'HIDDEN'}`,
      tone: 'info',
    });
  });

  const worldInteract = createWorldInteract({
    bus,
    player,
    landmarks,
    ambient,
    billboards,
    transit,
    buildings,
    eggheads,
    speakeasy,
    atms,
    engine,
  });

  function applyQualityTier(rawTier, { notify = true } = {}) {
    const preset = engine.setQualityTier(rawTier);
    const t = preset.tier;
    (/** @type {any} */ (chunks)).setQualityTier?.(t);
    (/** @type {any} */ (buildings)).setQualityTier?.(t);
    (/** @type {any} */ (ambient)).setQualityTier?.(t);
    const st = player.getState();
    chunks.update(st.x, st.z);
    if (notify) {
      const desc = t === 'low'
        ? 'Low (Max FPS / Battery Saver)'
        : t === 'high'
          ? 'High (Max Detail & Draw Distance)'
          : 'Balanced (Crisp & Cool)';
      bus.emit('toast', { text: `⚡ Graphics Quality: ${desc}`, tone: 'info' });
    }
    bus.emit('perf:qualityState', { tier: t, label: preset.label });
    return preset;
  }

  applyQualityTier(engine.getQualityTier(), { notify: false });

  const unsubQuality = bus.on('perf:quality', (d) => {
    const raw = typeof d === 'string' ? d : d?.tier;
    applyQualityTier(raw, { notify: d?.notify !== false });
  });

  const unsubAdminQuality = bus.on('admin:command', (d) => {
    const cmd = String(d?.cmd || '').toLowerCase();
    if (cmd !== 'quality' && cmd !== 'perf' && cmd !== 'gfx') return;
    const raw = d?.tier || d?.args?.[0];
    if (raw) {
      applyQualityTier(raw, { notify: true });
    } else {
      const cur = engine.getQualityTier();
      const next = cur === 'medium' ? 'low' : cur === 'low' ? 'high' : 'medium';
      applyQualityTier(next, { notify: true });
    }
  });

  // Prime initial chunk streaming & landmark/building distance culling around spawn before first frame
  const initState = player.getState();
  chunks.update(initState.x, initState.z);
  (/** @type {any} */ (landmarks)).update(0, 0, lighting.getState(), initState);
  buildings.update(0, initState, lighting.getState());
  eggheads.update(0, initState);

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
    const lightState = lighting.getState();
    // any: terrain.update and landmarks.update accept extra args once terrain.js / landmarks.js update their JSDoc/params.
    (/** @type {any} */ (terrain)).update(dt, lightState);
    chunks.update(p.x, p.z);
    if (showHitboxes && Math.hypot(p.x - lastHitboxBuildX, p.z - lastHitboxBuildZ) > 12) {
      rebuildHitboxOverlay(p.x, p.z);
    }

    const camClock = resolveClockT();
    (/** @type {any} */ (landmarks)).update(dt, camClock, lightState, p);
    buildings.update(dt, p, lightState);
    eggheads.update(dt, p);
    speakeasy.update(dt, p);
    atms.update(dt, p);
    billboards.update(dt);
    ambient.update(dt, p, p.speed);
    entities.update(dt);
    toys?.update?.(dt, p, lightState);
    sprints?.update?.(dt, p, lightState);
    transit?.update(dt,p);
    worldInteract.update(dt);

    const closeView=engine.updateCamera(dt, p, p.yaw, p.isBiking, cameraObstacles);
    player.getMesh().visible = !closeView && !p.ridingBus && !p.ridingTrain;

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
    buildings,
    eggheads,
    speakeasy,
    atms,
    billboards,
    ambient,
    entities,
    toys,
    sprints,
    unitrans,
    player,
    worldInteract, transit,
    setCrimeClockGetter(fn) {
      currentCrimeGetter = fn;
    },
    addFrameListener,
    getDrawCalls: () => engine.getDrawCalls(),
    dispose() {
      unsubGpsPin?.();
      unsubAdminWorld?.();
      unsubQuality?.();
      unsubAdminQuality?.();
      clearHitboxMeshes();
      hitboxBldgMat.dispose();
      hitboxLandmarkMat.dispose();
      engine.scene.remove(hitboxDebugGroup);
      engine.canvas.removeEventListener('click', onCanvasClick);
      frameListeners.clear();
      staticColGrid.clear();
      worldInteract.dispose();
      transit?.dispose();
      player.dispose();
      sprints?.dispose?.();
      toys?.dispose?.();
      entities.dispose();
      ambient.dispose();
      billboards.dispose();
      atms.dispose();
      speakeasy.dispose();
      eggheads.dispose();
      buildings.dispose();
      landmarks.dispose();
      chunks.dispose?.();
      terrain.dispose?.();
      lighting.dispose();
      engine.dispose();
    },
  };
}
