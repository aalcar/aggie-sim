/**
 * Core Three.js renderer, scene, responsive resize, orbitable third-person follow camera,
 * raycast picking, and clamped requestAnimationFrame loop for Aggie Simulator.
 * Pure ES Module — uses `three` via browser importmap.
 */
import * as THREE from 'three';
import { indoorCamera } from '../world/storefronts.js';
import { railCamera } from '../world/rail.js';

const MIN_CAM_DIST = 6;
const MAX_CAM_DIST = 18;
const MIN_CAM_PITCH = 0.08;
const MAX_CAM_PITCH = 1.18;

const QUALITY_STORAGE_KEY = 'aggie_quality_tier';

/**
 * Graphics quality presets balancing sharpness, shadow cost, and world detail distance.
 * @type {Record<'low' | 'medium' | 'high', { tier: 'low' | 'medium' | 'high', label: string, maxDpr: number, minDpr: number, shadows: boolean, shadowInterval: number, cameraFar: number, detailScale: number, propDist: number }>}
 */
export const QUALITY_PRESETS = Object.freeze({
  low: Object.freeze({
    tier: 'low',
    label: 'Low',
    maxDpr: 1.0,
    minDpr: 0.7,
    shadows: false,
    shadowInterval: 0,
    cameraFar: 680,
    detailScale: 0.72,
    propDist: 70,
  }),
  medium: Object.freeze({
    tier: 'medium',
    label: 'Balanced',
    maxDpr: 1.35,
    minDpr: 0.8,
    shadows: true,
    shadowInterval: 3,
    cameraFar: 880,
    detailScale: 0.88,
    propDist: 105,
  }),
  high: Object.freeze({
    tier: 'high',
    label: 'High',
    maxDpr: 1.75,
    minDpr: 0.9,
    shadows: true,
    shadowInterval: 2,
    cameraFar: 1050,
    detailScale: 1.0,
    propDist: 145,
  }),
});

/** @param {string | null | undefined} raw @returns {'low' | 'medium' | 'high'} */
export function normalizeQualityTier(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (s === 'low' || s === 'l' || s === 'fast' || s === 'saver') return 'low';
  if (s === 'high' || s === 'h' || s === 'ultra' || s === 'max') return 'high';
  return 'medium';
}

function loadSavedQualityTier() {
  try {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem(QUALITY_STORAGE_KEY);
      if (saved) return normalizeQualityTier(saved);
    }
  } catch {
    // Ignore restricted storage environments
  }
  return 'medium';
}

function persistQualityTier(tier) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(QUALITY_STORAGE_KEY, tier);
    }
  } catch {
    // Ignore restricted storage environments
  }
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.dataset.quality = tier;
  }
}

function shortestAngleDiff(from, to) {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * @param {{ container?: HTMLElement | null, lighting?: any, terrain?: any }} [opts] lighting/terrain are Three-backed (untyped)
 */
export function createEngine({ container = null, lighting = null, terrain = null } = {}) {
  const host = container || (typeof document !== 'undefined' ? document.body : null);
  let activeLighting = lighting;
  let activeTerrain = terrain;

  const scene = new THREE.Scene();

  const initWidth = (host && host.clientWidth) || (typeof window !== 'undefined' ? window.innerWidth : 1280);
  const initHeight = (host && host.clientHeight) || (typeof window !== 'undefined' ? window.innerHeight : 720);

  let qualityTier = loadSavedQualityTier();
  let activePreset = QUALITY_PRESETS[qualityTier];
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.dataset.quality = qualityTier;
  }

  const camera = new THREE.PerspectiveCamera(
    60,
    Math.max(1, initWidth) / Math.max(1, initHeight),
    0.3,
    activePreset.cameraFar,
  );
  camera.position.set(0, 6, 12);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = activePreset.shadows;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = activePreset.shadows;

  const getNativeDpr = () => (typeof window !== 'undefined' ? window.devicePixelRatio : 1) || 1;
  let maxDpr = Math.min(getNativeDpr(), activePreset.maxDpr);
  let currentDpr = maxDpr;
  let forceShadowUpdate = true;
  renderer.setPixelRatio(currentDpr);
  renderer.setSize(initWidth, initHeight, false);

  const canvas = renderer.domElement;
  canvas.style.display = 'block';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.touchAction = 'none';

  if (host) {
    host.appendChild(canvas);
  }

  // Responsive resize
  function onResize() {
    const w = (host && host.clientWidth) || (typeof window !== 'undefined' ? window.innerWidth : 1280);
    const h = (host && host.clientHeight) || (typeof window !== 'undefined' ? window.innerHeight : 720);
    if (w <= 0 || h <= 0) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    maxDpr = Math.min(getNativeDpr(), activePreset.maxDpr);
    currentDpr = THREE.MathUtils.clamp(currentDpr, activePreset.minDpr, maxDpr);
    renderer.setPixelRatio(currentDpr);
    renderer.setSize(w, h, false);
  }

  /** @param {string} nextTier */
  function setQualityTier(nextTier) {
    qualityTier = normalizeQualityTier(nextTier);
    activePreset = QUALITY_PRESETS[qualityTier];
    persistQualityTier(qualityTier);
    maxDpr = Math.min(getNativeDpr(), activePreset.maxDpr);
    currentDpr = maxDpr;
    renderer.setPixelRatio(currentDpr);
    renderer.shadowMap.enabled = activePreset.shadows;
    if (activePreset.shadows) {
      forceShadowUpdate = true;
      renderer.shadowMap.needsUpdate = true;
    }
    if (camera.far !== activePreset.cameraFar) {
      camera.far = activePreset.cameraFar;
      camera.updateProjectionMatrix();
    }
    if (activeLighting && typeof activeLighting.setShadowEnabled === 'function') {
      activeLighting.setShadowEnabled(activePreset.shadows);
    }
    return activePreset;
  }

  function requestShadowUpdate() {
    forceShadowUpdate = true;
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('resize', onResize);
  }
  /** @type {ResizeObserver | null} */
  let resizeObserver = null;
  if (typeof ResizeObserver !== 'undefined' && host) {
    resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(host);
  }

  // ---------- Third-person orbitable follow camera (no pointer-lock required) ----------
  let camYaw = 0;           // Heading camera looks toward (0 = -Z, matching Three.js rotation.y)
  let camPitch = 0.36;      // Elevation angle above horizon
  let baseDistance = 10.5;  // User-controlled zoom distance in [6, 18]
  let currentDist = 10.5;

  // Dynamic speed FOV, bike-turn bank & micro camera shake
  let targetFov = 60;
  let currentFov = 60;
  let prevCamYaw = 0;
  let currentBank = 0;
  let shakeIntensity = 0;
  let shakeTimeLeft = 0;
  let shakeDuration = 0;
  let shakeClock = 0;

  function setSpeedRatio(ratio = 0) {
    const r = THREE.MathUtils.clamp(Number(ratio) || 0, 0, 1.4);
    if (r <= 1.0) {
      targetFov = 60 + r * 16; // 60 -> 76
    } else {
      const over = Math.min(1, (r - 1.0) / 0.35);
      targetFov = 76 + over * 8; // 76 -> 84 at 1.35+
    }
  }

  function addShake(intensity = 0.4, duration = 0.28) {
    const add = Math.max(0, Number(intensity) || 0);
    if (add <= 0) return;
    const dur = Math.max(0.05, Number(duration) || 0.28);
    shakeIntensity = Math.min(1.2, shakeIntensity + add);
    shakeTimeLeft = Math.max(shakeTimeLeft, dur);
    shakeDuration = Math.max(shakeDuration, shakeTimeLeft);
  }

  const smoothCamPos = new THREE.Vector3(0, 6, 12);
  const smoothLookAt = new THREE.Vector3(0, 1.8, 0);
  const desiredCamPos = new THREE.Vector3();
  const desiredLookAt = new THREE.Vector3();
  let cameraInitialized = false;
  let lastTargetX = 0;
  let lastTargetZ = 0;

  let isDragging = false;
  let activePointerId = null;
  let dragStartX = 0;
  let dragStartY = 0;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let dragMoved = false;
  let timeSinceDrag = 99;

  function onPointerDown(e) {
    // Allow left (0) or right (2) button mouse drag, or single touch on canvas
    if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 2) return;
    if (activePointerId !== null) return;
    activePointerId = e.pointerId;
    isDragging = true;
    dragMoved = false;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
  }

  function onPointerMove(e) {
    if (!isDragging || e.pointerId !== activePointerId) return;
    const dx = e.clientX - lastPointerX;
    const dy = e.clientY - lastPointerY;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;

    if (!dragMoved && Math.hypot(e.clientX - dragStartX, e.clientY - dragStartY) > 4) {
      dragMoved = true;
    }

    camYaw -= dx * 0.0055;
    camPitch = THREE.MathUtils.clamp(camPitch + dy * 0.0045, MIN_CAM_PITCH, MAX_CAM_PITCH);
    timeSinceDrag = 0;
  }

  function onPointerUp(e) {
    if (e.pointerId !== activePointerId) return;
    isDragging = false;
    activePointerId = null;
  }

  function onWheel(e) {
    // Zoom camera smoothly within 6..18m
    e.preventDefault();
    const step = Math.sign(e.deltaY) * Math.min(2.2, Math.abs(e.deltaY) * 0.012);
    baseDistance = THREE.MathUtils.clamp(baseDistance + step, MIN_CAM_DIST, MAX_CAM_DIST);
  }

  function onContextMenu(e) {
    // Prevent context menu on canvas so right-drag orbiting is seamless
    e.preventDefault();
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  if (typeof window !== 'undefined') {
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
  }
  canvas.addEventListener('wheel', onWheel, { passive: false });
  canvas.addEventListener('contextmenu', onContextMenu);

  function updateCamera(dt, targetPos, targetYaw, isBiking = false) {
    const safeDt = Math.max(0.0001, Math.min(0.05, dt || 0.016));
    const tx = targetPos?.x ?? 0;
    const ty = targetPos?.y ?? 0;
    const tz = targetPos?.z ?? 0;

    if (targetPos?.ridingBus) {
      camera.position.set(tx+Math.sin(targetYaw)*16,ty+10,tz+Math.cos(targetYaw)*16);
      camera.lookAt(tx,ty+1,tz);
      cameraInitialized=false;
      prevCamYaw = camYaw;
      currentBank = 0;
      return;
    }
    if (targetPos?.ridingTrain) {
      const {eye,target}=railCamera(tx,tz);
      camera.position.set(eye[0],eye[1],eye[2]);
      camera.lookAt(target[0],target[1],target[2]);
      cameraInitialized=false;
      prevCamYaw = camYaw;
      currentBank = 0;
      return;
    }
    if (!cameraInitialized || Math.hypot(tx-lastTargetX,tz-lastTargetZ)>500) {
      smoothCamPos.set(tx+Math.sin(targetYaw||0)*9,ty+5,tz+Math.cos(targetYaw||0)*9);
      smoothLookAt.set(tx,ty+1.75,tz);
      cameraInitialized = true;
      lastTargetX = tx;
      lastTargetZ = tz;
      if (typeof targetYaw === 'number') camYaw = targetYaw;
      prevCamYaw = camYaw;
      currentBank = 0;
    }

    const moveDist = Math.hypot(tx - lastTargetX, tz - lastTargetZ);
    lastTargetX = tx;
    lastTargetZ = tz;

    if (!isDragging) {
      timeSinceDrag += safeDt;
      // Gently auto-align behind player movement heading when not dragging
      if (timeSinceDrag > 1.6 && moveDist > 0.015 && typeof targetYaw === 'number') {
        const alignRate = isBiking ? 2.6 : 1.35;
        const alpha = 1 - Math.exp(-alignRate * safeDt);
        camYaw += shortestAngleDiff(camYaw, targetYaw) * alpha;
      }
    }

    // Subtle buttery bike-turn camera bank
    const camYawDelta = shortestAngleDiff(prevCamYaw, camYaw);
    prevCamYaw = camYaw;
    const yawRate = isBiking && moveDist > 0.05 ? camYawDelta / safeDt : 0;
    const targetBank = THREE.MathUtils.clamp(-yawRate * 0.014, -0.026, 0.026);
    currentBank += (targetBank - currentBank) * (1 - Math.exp(-8.5 * safeDt));

    // Pull back slightly when biking for better speed awareness
    const targetDist = THREE.MathUtils.clamp(baseDistance + (isBiking ? 1.8 : 0), MIN_CAM_DIST, MAX_CAM_DIST + 2);
    currentDist += (targetDist - currentDist) * (1 - Math.exp(-6 * safeDt));

    const horizDist = currentDist * Math.cos(camPitch);
    const vertDist = currentDist * Math.sin(camPitch);

    // Camera sits behind heading: forward = (-sin(yaw), -cos(yaw)), behind = (+sin(yaw), +cos(yaw))
    desiredCamPos.set(
      tx + Math.sin(camYaw) * horizDist,
      ty + 1.85 + vertDist,
      tz + Math.cos(camYaw) * horizDist,
    );

    // Prevent camera from clipping underground using terrain height
    if (activeTerrain && typeof activeTerrain.getGroundHeight === 'function') {
      const groundAtCam = activeTerrain.getGroundHeight(desiredCamPos.x, desiredCamPos.z);
      const midX = (tx + desiredCamPos.x) * 0.5;
      const midZ = (tz + desiredCamPos.z) * 0.5;
      const groundAtMid = activeTerrain.getGroundHeight(midX, midZ);
      const minY = Math.max(groundAtCam + 0.85, groundAtMid + 0.45);
      if (desiredCamPos.y < minY) {
        desiredCamPos.y = minY;
      }
    }

    // Look slightly ahead of the player for natural third-person framing
    const lookAhead = isBiking ? 2.2 : 1.0;
    desiredLookAt.set(
      tx - Math.sin(camYaw) * lookAhead,
      ty + (isBiking ? 1.9 : 1.75),
      tz - Math.cos(camYaw) * lookAhead,
    );

    // Smooth exponential spring follow
    const posLerp = 1 - Math.exp(-11 * safeDt);
    const lookLerp = 1 - Math.exp(-14 * safeDt);
    smoothCamPos.lerp(desiredCamPos, posLerp);
    smoothLookAt.lerp(desiredLookAt, lookLerp);

    // Final hard clamp on smoothed camera position so spring lag never dips below terrain
    if (activeTerrain && typeof activeTerrain.getGroundHeight === 'function') {
      const g = activeTerrain.getGroundHeight(smoothCamPos.x, smoothCamPos.z);
      if (smoothCamPos.y < g + 0.65) {
        smoothCamPos.y = g + 0.65;
      }
    }

    camera.position.copy(smoothCamPos);
    indoorCamera(tx,tz,camera.position);

    // Subtle high-frequency micro camera shake (applied strictly after copy so smoothCamPos never drifts)
    if (shakeTimeLeft > 0 && shakeIntensity > 0.001) {
      shakeClock += safeDt;
      shakeTimeLeft = Math.max(0, shakeTimeLeft - safeDt);
      const frac = shakeDuration > 0 ? (shakeTimeLeft / shakeDuration) : 0;
      const amp = shakeIntensity * frac * frac * 0.42;
      camera.position.x += (Math.sin(shakeClock * 63.7) * 0.65 + Math.cos(shakeClock * 107.3) * 0.35) * amp;
      camera.position.y += (Math.cos(shakeClock * 71.9) * 0.65 + Math.sin(shakeClock * 119.1) * 0.35) * amp * 0.85;
      camera.position.z += (Math.sin(shakeClock * 53.3 + 1.3) * 0.65 + Math.cos(shakeClock * 97.7) * 0.35) * amp * 0.7;
      if (shakeTimeLeft <= 0) {
        shakeIntensity = 0;
        shakeDuration = 0;
      }
    }

    // Dynamic speed FOV smoothing — only rebuild projection matrix when delta > 0.02 deg
    const fovLerp = 1 - Math.exp(-7.5 * safeDt);
    currentFov += (targetFov - currentFov) * fovLerp;
    if (Math.abs(currentFov - camera.fov) > 0.02) {
      camera.fov = currentFov;
      camera.updateProjectionMatrix();
    }

    camera.lookAt(smoothLookAt);
    if (Math.abs(currentBank) > 0.0004) camera.rotateZ(currentBank);
  }

  function getCameraYaw() {
    return camYaw;
  }

  function wasLastPointerDrag() {
    return dragMoved;
  }

  // ---------- Raycast Click Picking ----------
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();

  function raycastClick(clientX, clientY, meshes) {
    if (!meshes) return null;
    const list = Array.isArray(meshes) ? meshes : [meshes];
    if (list.length === 0) return null;

    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;

    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(list, true);
    return hits.length > 0 ? hits[0] : null;
  }

  // ---------- Clamped Render Loop ----------
  /** @type {number | null} */
  let rafId = null;
  let running = false;
  let lastTimeMs = 0;
  let emaDt = 0.016;
  let slowFrames = 0;
  let fastFrames = 0;
  let frameCounter = 0;

  function startLoop(onFrame) {
    if (running) return;
    running = true;
    lastTimeMs = typeof performance !== 'undefined' ? performance.now() : Date.now();

    function frame(nowMs) {
      if (!running) return;
      rafId = requestAnimationFrame(frame);

      if (typeof document !== 'undefined' && document.hidden) {
        lastTimeMs = nowMs;
        return;
      }

      const rawDt = (nowMs - lastTimeMs) * 0.001;
      lastTimeMs = nowMs;
      const dt = Math.max(0.0001, Math.min(0.05, rawDt));
      frameCounter += 1;

      // Smooth adaptive DPR with hysteresis: down quickly if <45 FPS, back up slowly only when locked >70 FPS
      emaDt = emaDt * 0.9 + Math.min(0.1, Math.max(0.004, rawDt)) * 0.1;
      if (emaDt > 0.022 && currentDpr > activePreset.minDpr) {
        fastFrames = 0;
        slowFrames += 1;
        if (slowFrames >= 40) {
          slowFrames = 0;
          currentDpr = Math.max(activePreset.minDpr, Number((currentDpr - 0.15).toFixed(2)));
          renderer.setPixelRatio(currentDpr);
        }
      } else if (emaDt < 0.014 && currentDpr < maxDpr) {
        slowFrames = 0;
        fastFrames += 1;
        if (fastFrames >= 240) {
          fastFrames = 0;
          currentDpr = Math.min(maxDpr, Number((currentDpr + 0.1).toFixed(2)));
          renderer.setPixelRatio(currentDpr);
        }
      } else {
        slowFrames = 0;
        fastFrames = 0;
      }

      if (typeof onFrame === 'function') {
        onFrame(dt, nowMs * 0.001);
      }

      if (renderer.shadowMap.enabled && activePreset.shadowInterval > 0) {
        if (forceShadowUpdate || (frameCounter % activePreset.shadowInterval) === 0) {
          renderer.shadowMap.needsUpdate = true;
          forceShadowUpdate = false;
        }
      }

      renderer.render(scene, camera);
    }

    rafId = requestAnimationFrame(frame);
  }

  function stopLoop() {
    running = false;
    if (rafId !== null && typeof cancelAnimationFrame !== 'undefined') {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function getDrawCalls() {
    return renderer.info.render.calls;
  }

  function setTerrain(t) {
    activeTerrain = t;
  }

  function setLighting(l) {
    activeLighting = l;
    if (activeLighting && typeof activeLighting.setShadowEnabled === 'function') {
      activeLighting.setShadowEnabled(activePreset.shadows);
    }
  }

  function dispose() {
    stopLoop();
    if (typeof window !== 'undefined') {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    }
    if (resizeObserver) resizeObserver.disconnect();
    canvas.removeEventListener('pointerdown', onPointerDown);
    canvas.removeEventListener('wheel', onWheel);
    canvas.removeEventListener('contextmenu', onContextMenu);
    renderer.dispose();
    if (canvas.parentElement) canvas.parentElement.removeChild(canvas);
  }

  return {
    scene,
    camera,
    renderer,
    canvas,
    updateCamera,
    setSpeedRatio,
    addShake,
    getCameraYaw,
    wasLastPointerDrag,
    raycastClick,
    startLoop,
    stopLoop,
    getDrawCalls,
    setTerrain,
    setLighting,
    setQualityTier,
    getQualityTier: () => qualityTier,
    getQualityPreset: () => activePreset,
    requestShadowUpdate,
    dispose,
    get lighting() { return activeLighting; },
    get terrain() { return activeTerrain; },
  };
}
