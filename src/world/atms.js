/**
 * Aggie Simulator — UCU Aggie Bank 3D Walk-Up ATM Kiosks (6 Outdoor Campus & Downtown Locations)
 * Built with shared geometries, shared materials, CanvasTextures, zero PointLights, and 225m distance culling.
 */
import * as THREE from 'three';
import { DavisBus } from '../../contracts/WORLD_CONTRACT.js';
import { ATM_LOCATIONS } from './atm_data.js';

const CULL_DIST_SQ = 225 * 225;

/**
 * Create a glowing emerald/cyan LCD screen CanvasTexture for the UCU Aggie Bank ATMs.
 * @returns {any}
 */
function createScreenTexture() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 192);
    grad.addColorStop(0, '#042f2e');
    grad.addColorStop(0.55, '#064e3b');
    grad.addColorStop(1, '#083344');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 192);

    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, 244, 180);

    ctx.fillStyle = '#ffbf00';
    ctx.font = 'bold 20px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('UCU AGGIE BANK', 128, 34);

    ctx.fillStyle = '#6ee7b7';
    ctx.font = 'bold 28px Inter, sans-serif';
    ctx.fillText('0% FEE ATM', 128, 78);

    ctx.fillStyle = '#a5f3fc';
    ctx.font = 'bold 16px Inter, sans-serif';
    ctx.fillText('DEPOSIT • WITHDRAW', 128, 120);

    ctx.fillStyle = '#10b981';
    ctx.fillRect(28, 142, 200, 28);
    ctx.fillStyle = '#042f2e';
    ctx.font = 'bold 15px Inter, sans-serif';
    ctx.fillText('PRESS [E] TO ACCESS', 128, 157);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Create the top "$ ATM" marquee CanvasTexture.
 * @returns {any}
 */
function createMarqueeTexture() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0d2240';
    ctx.fillRect(0, 0, 256, 96);

    ctx.strokeStyle = '#ffbf00';
    ctx.lineWidth = 6;
    ctx.strokeRect(5, 5, 246, 86);

    ctx.fillStyle = '#ffbf00';
    ctx.font = 'bold 42px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('$ ATM', 128, 42);

    ctx.fillStyle = '#6ee7b7';
    ctx.font = 'bold 15px Inter, sans-serif';
    ctx.fillText('UCU AGGIE BANK • 24/7', 128, 75);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * @param {any} scene
 * @param {any} terrain
 * @param {{ bus?: any }} [opts]
 */
export function createAtms(scene, terrain, { bus: _bus = DavisBus } = {}) {
  const root = new THREE.Group();
  root.name = 'UCUAggieBankATMs';
  scene?.add?.(root);

  /** @type {any[]} */
  const geos = [];
  /** @type {any[]} */
  const mats = [];
  /** @type {any[]} */
  const texs = [];
  const tGeo = (g) => { geos.push(g); return g; };
  const tMat = (m) => { mats.push(m); return m; };
  const tTex = (t) => { if (t) texs.push(t); return t; };

  // Shared geometries
  const plinthGeo = tGeo(new THREE.BoxGeometry(0.95, 0.14, 0.85));
  const chassisGeo = tGeo(new THREE.BoxGeometry(0.86, 1.88, 0.74));
  const trimPillarGeo = tGeo(new THREE.BoxGeometry(0.05, 1.84, 0.06));
  const awningGeo = tGeo(new THREE.BoxGeometry(0.96, 0.1, 0.94));
  const deskGeo = tGeo(new THREE.BoxGeometry(0.72, 0.14, 0.22));
  const keypadGeo = tGeo(new THREE.BoxGeometry(0.36, 0.04, 0.14));
  const screenBezelGeo = tGeo(new THREE.BoxGeometry(0.62, 0.46, 0.05));
  const screenPlaneGeo = tGeo(new THREE.PlaneGeometry(0.54, 0.38));
  const slotFrameGeo = tGeo(new THREE.BoxGeometry(0.24, 0.09, 0.05));
  const cardBeaconGeo = tGeo(new THREE.BoxGeometry(0.14, 0.035, 0.03));
  const cashSlotGeo = tGeo(new THREE.BoxGeometry(0.4, 0.07, 0.05));
  const marqueeBoxGeo = tGeo(new THREE.BoxGeometry(0.86, 0.34, 0.38));
  const marqueeFaceGeo = tGeo(new THREE.PlaneGeometry(0.82, 0.3));
  const topperBeaconGeo = tGeo(new THREE.BoxGeometry(0.76, 0.07, 0.18));

  // Shared materials (zero PointLights — pure emissive for mobile/PC FPS)
  const plinthMat = tMat(new THREE.MeshStandardMaterial({ color: 0x161d26, roughness: 0.78, metalness: 0.35 }));
  const navyMat = tMat(new THREE.MeshStandardMaterial({ color: 0x0d2240, roughness: 0.42, metalness: 0.25 }));
  const goldMat = tMat(new THREE.MeshStandardMaterial({
    color: 0xffbf00,
    roughness: 0.28,
    metalness: 0.65,
    emissive: new THREE.Color(0x5a3e00),
    emissiveIntensity: 0.25,
  }));
  const darkMetalMat = tMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.6 }));

  const screenTex = tTex(createScreenTexture());
  const screenMat = tMat(new THREE.MeshStandardMaterial({
    color: screenTex ? 0xffffff : 0x10b981,
    map: screenTex,
    emissiveMap: screenTex,
    emissive: new THREE.Color(screenTex ? 0xffffff : 0x10b981),
    emissiveIntensity: 0.95,
    roughness: 0.22,
    metalness: 0.08,
  }));

  const marqueeTex = tTex(createMarqueeTexture());
  const marqueeMat = tMat(new THREE.MeshStandardMaterial({
    color: marqueeTex ? 0xffffff : 0xffbf00,
    map: marqueeTex,
    emissiveMap: marqueeTex,
    emissive: new THREE.Color(marqueeTex ? 0xffffff : 0xffbf00),
    emissiveIntensity: 0.9,
    roughness: 0.25,
    metalness: 0.1,
  }));

  const cardBeaconMat = tMat(new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: new THREE.Color(0x10b981),
    emissiveIntensity: 1.45,
    roughness: 0.2,
  }));

  const topperBeaconMat = tMat(new THREE.MeshStandardMaterial({
    color: 0x6ee7b7,
    emissive: new THREE.Color(0x10b981),
    emissiveIntensity: 1.2,
    roughness: 0.2,
  }));

  /** @type {Array<{ group: any, x: number, z: number }>} */
  const kiosks = [];
  /** @type {any[]} */
  const colliders = [];
  /** @type {any[]} */
  const interactiveZones = [];

  for (let i = 0; i < ATM_LOCATIONS.length; i++) {
    const atm = ATM_LOCATIONS[i];
    if (atm.indoor) continue;

    const rawY = terrain?.getGroundHeight?.(atm.x, atm.z);
    const baseY = Number.isFinite(rawY) ? rawY : 0;

    const group = new THREE.Group();
    group.name = `ATM_${atm.id}`;
    group.position.set(atm.x, baseY, atm.z);
    group.rotation.y = atm.yaw;

    const addPart = (geo, mat, x, y, z, ry = 0) => {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      if (ry) mesh.rotation.y = ry;
      group.add(mesh);
      return mesh;
    };

    // Base plinth + UC Davis Navy body
    addPart(plinthGeo, plinthMat, 0, 0.07, 0);
    addPart(chassisGeo, navyMat, 0, 1.08, 0);

    // Aggie Gold side pillars + awning hood
    addPart(trimPillarGeo, goldMat, -0.41, 1.08, 0.37);
    addPart(trimPillarGeo, goldMat, 0.41, 1.08, 0.37);
    addPart(awningGeo, goldMat, 0, 2.02, 0.08);

    // Keypad desk & bezel
    addPart(deskGeo, goldMat, 0, 0.96, 0.42);
    addPart(keypadGeo, darkMetalMat, -0.06, 1.04, 0.43);

    // Illuminated emerald/cyan LCD screen
    addPart(screenBezelGeo, goldMat, 0, 1.48, 0.37);
    addPart(screenPlaneGeo, screenMat, 0, 1.48, 0.398);

    // Green card-slot beacon & cash dispenser
    addPart(slotFrameGeo, darkMetalMat, 0.22, 1.15, 0.375);
    addPart(cardBeaconGeo, cardBeaconMat, 0.22, 1.15, 0.402);
    addPart(cashSlotGeo, darkMetalMat, 0, 0.78, 0.375);

    // Top "$ ATM" marquee & pulsing beacon
    addPart(marqueeBoxGeo, navyMat, 0, 2.24, 0.04);
    addPart(marqueeFaceGeo, marqueeMat, 0, 2.24, 0.235);
    addPart(marqueeFaceGeo, marqueeMat, 0, 2.24, -0.155, Math.PI);
    addPart(topperBeaconGeo, topperBeaconMat, 0, 2.44, 0.04);

    root.add(group);
    kiosks.push({ group, x: atm.x, z: atm.z });

    const hw = 0.95 * 0.5;
    const hd = 0.85 * 0.5;
    const cosY = Math.abs(Math.cos(atm.yaw));
    const sinY = Math.abs(Math.sin(atm.yaw));
    const halfX = hw * cosY + hd * sinY;
    const halfZ = hw * sinY + hd * cosY;

    colliders.push({
      minX: atm.x - halfX,
      maxX: atm.x + halfX,
      minZ: atm.z - halfZ,
      maxZ: atm.z + halfZ,
      x: atm.x,
      z: atm.z,
      halfX,
      halfZ,
      baseY,
      topY: baseY + 2.25,
      height: 2.25,
      kind: 'box',
      label: atm.id,
    });

    interactiveZones.push({
      id: `WORLD:ATM:${atm.id}`,
      kind: 'ATM',
      atmId: atm.id,
      name: atm.name,
      x: atm.x + Math.sin(atm.yaw) * 0.85,
      z: atm.z + Math.cos(atm.yaw) * 0.85,
      y: baseY,
      yRadius: 3.5,
      radius: 2.9,
      label: `Press E · 🏦 Use ${atm.shortName} (0% Fee)`,
    });
  }

  let pulseTime = 0;

  /**
   * Distance-cull outdoor ATMs at 225m and smoothly pulse topper beacons for visible ATMs.
   * @param {number} dt
   * @param {{ x?: number, z?: number } | null} [playerState]
   */
  function update(dt, playerState = null) {
    const px = Number.isFinite(playerState?.x) ? /** @type {number} */ (playerState?.x) : 0;
    const pz = Number.isFinite(playerState?.z) ? /** @type {number} */ (playerState?.z) : 0;
    const safeDt = Math.max(0, Math.min(0.25, Number.isFinite(dt) ? dt : 0));
    pulseTime += safeDt;

    let anyVisible = false;
    for (let i = 0; i < kiosks.length; i++) {
      const k = kiosks[i];
      const dx = px - k.x;
      const dz = pz - k.z;
      const visible = dx * dx + dz * dz <= CULL_DIST_SQ;
      k.group.visible = visible;
      if (visible) anyVisible = true;
    }

    if (anyVisible) {
      topperBeaconMat.emissiveIntensity = 1.15 + 0.55 * Math.sin(pulseTime * 3.4);
    }
  }

  function dispose() {
    scene?.remove?.(root);
    for (let i = 0; i < geos.length; i++) geos[i].dispose?.();
    for (let i = 0; i < mats.length; i++) mats[i].dispose?.();
    for (let i = 0; i < texs.length; i++) texs[i].dispose?.();
  }

  return {
    root,
    colliders,
    interactiveZones,
    update,
    dispose,
  };
}
