/**
 * Dynamic 3D World Entities for Aggie Simulator:
 *  - 1-5 Star Pursuing Cops ('cops:update'): TAPS, AGGIE_HOST, DAVIS_PD_BIKE, PD_CRUISER, CHOPPER
 *    with flashing beacons, volumetric helicopter spotlight, and ghost-pepper stun halo + wobble!
 *  - Remote Multiplayer Peers ('net:peers'): up to 30 Aggie cyclists/walkers with carried stolen
 *    cash register boxes and floating name + wanted-star sprites!
 *  - Confetti Burst Particles (InstancedMesh) triggered by spawnConfetti() and 'jackpot:won' / 'jackpot:remoteWon'.
 */
import * as THREE from 'three';
import { CAMPUS_LANDMARKS, DavisBus, latLonToWorld } from '../../contracts/WORLD_CONTRACT.js';
import { STYLE_GUIDE } from '../../contracts/STYLE_GUIDE.js';
import { HIDE_ZONES, PURSUIT_ROADBLOCK_SITES } from '../crime/spots.js';
import {
  ALL_SEALS_MASK,
  EGGHEAD_BY_ID,
  EGGHEAD_BY_ZONE,
  countDefeatedSeals,
  createUniqueEggheadBossRig,
  resolveEggheadToken,
  resolveNearestEggheadId,
  sanitizeEggheadBossId,
} from './eggheads.js';

const P = STYLE_GUIDE.palette;
const MAX_PEERS = 30;
const CONFETTI_POOL_SIZE = 240;

function safeGroundY(terrain, x, z) {
  if (terrain && typeof terrain.getGroundHeight === 'function') {
    const h = terrain.getGroundHeight(x, z);
    return Number.isFinite(h) ? h : 0;
  }
  return 0;
}

function lerpAngle(current, target, alpha) {
  const diff = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  return current + diff * alpha;
}

/** @param {any} entry */
function applyPeerCustomization(entry) {
  const v = entry.visual;
  const frame = entry.frame || 'rusty';
  const defaultHex =
    frame === 'cargo'
      ? P.aggieNavy
      : frame === 'cruiser'
        ? P.aggieGold
        : frame === 'bmx'
          ? 0xd93829
          : frame === 'fixie'
            ? 0x1e2430
            : 0x9b4b2b;
  const bikeColor = Number.isFinite(entry.bHex) ? entry.bHex : defaultHex;
  v.frameMat.color.setHex(entry.cow ? 0xf7f5ef : bikeColor);
  v.frameMat.metalness = frame === 'cruiser' ? 0.65 : 0.45;
  if (Number.isFinite(entry.hHex)) {
    v.shirtMat.color.setHex(entry.hHex);
  }
  v.bmxPegsGroup.visible = frame === 'bmx';
  v.cargoGroup.visible = frame === 'cargo';
  v.cruiserGroup.visible = frame === 'cruiser';
  v.fixieBarGroup.visible = frame === 'fixie';
  v.cruiserBarGroup.visible = frame === 'cruiser';
  v.stdBarMesh.visible = frame !== 'fixie' && frame !== 'cruiser';
  v.cowSpotsGroup.visible = Boolean(entry.cow);

  const acc = entry.acc || 'none';
  v.crateGroup.visible = acc === 'crate';
  v.underglowMesh.visible = acc === 'underglow' || Boolean(entry.uHex);
  entry.underglowPrismatic = entry.uHex === 'pris';
  if (entry.uHex && entry.uHex !== 'pris') {
    v.underglowMat.color.set(entry.uHex);
  } else if (!entry.uHex) {
    v.underglowMat.color.setHex(0x00e5ff);
  }
  v.cowbellGroup.visible = acc === 'cowbell';
  v.crownGroup.visible = acc === 'crown';
}

function hashString(str) {
  let h = 2166136261;
  const s = String(str || 'peer');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createNameTagSprite(name, stars) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 72;
  const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.4, 0.68, 1);
  sprite.position.set(0, 2.35, 0);

  function draw(label, heatStars) {
    ctx.clearRect(0, 0, 256, 72);
    ctx.fillStyle = 'rgba(13, 19, 33, 0.72)';
    ctx.fillRect(10, 8, 236, 56);
    ctx.strokeStyle = heatStars > 0 ? '#FF453A' : 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 3;
    ctx.strokeRect(10, 8, 236, 56);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 22px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(label || 'Aggie').slice(0, 14), 128, heatStars > 0 ? 27 : 36);
    if (heatStars > 0) {
      const clamped = Math.min(5, Math.max(0, Math.round(heatStars)));
      ctx.fillStyle = '#FFBF00';
      ctx.font = 'bold 20px Inter, sans-serif';
      ctx.fillText('★'.repeat(clamped), 128, 50);
    }
    texture.needsUpdate = true;
  }

  draw(name, stars);
  return {
    sprite,
    draw,
    dispose() {
      texture.dispose();
      mat.dispose();
    },
  };
}

export function createWorldEntities(scene, terrain, { bus = DavisBus } = {}) {
  const root = new THREE.Group();
  root.name = 'AggieDynamicEntities';
  scene.add(root);

  /** @type {{ geometries: any[], materials: any[], textures: any[] }} three objects (shimmed as any) */
  const disposables = { geometries: [], materials: [], textures: [] };
  const trackGeo = (g) => { disposables.geometries.push(g); return g; };
  const trackMat = (m) => { disposables.materials.push(m); return m; };
  const trackTex = (t) => { disposables.textures.push(t); return t; };

  // Shared geometries
  const unitBox = trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const unitCyl = trackGeo(new THREE.CylinderGeometry(0.5, 0.5, 1, 10));
  const wheelGeo = trackGeo(new THREE.TorusGeometry(0.32, 0.06, 6, 12));
  wheelGeo.rotateY(Math.PI / 2);
  const carWheelGeo = trackGeo(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 10));
  carWheelGeo.rotateZ(Math.PI / 2);
  const headGeo = trackGeo(new THREE.SphereGeometry(0.22, 8, 8));
  const stunRingGeo = trackGeo(new THREE.TorusGeometry(0.55, 0.08, 6, 16));
  stunRingGeo.rotateX(Math.PI / 2);

  // Shared materials
  const mats = {
    tapsVest: trackMat(new THREE.MeshStandardMaterial({
      color: P.tapsNeonVest,
      emissive: new THREE.Color(P.tapsNeonVest),
      emissiveIntensity: 0.35,
      roughness: 0.45,
    })),
    navy: trackMat(new THREE.MeshStandardMaterial({ color: P.aggieNavy, roughness: 0.5 })),
    gold: trackMat(new THREE.MeshStandardMaterial({ color: P.aggieGold, roughness: 0.35, metalness: 0.35 })),
    white: trackMat(new THREE.MeshStandardMaterial({ color: 0xf7f8fa, roughness: 0.5 })),
    black: trackMat(new THREE.MeshStandardMaterial({ color: 0x1b1e24, roughness: 0.55 })),
    darkMetal: trackMat(new THREE.MeshStandardMaterial({ color: 0x2f3540, roughness: 0.4, metalness: 0.6 })),
    steel: trackMat(new THREE.MeshStandardMaterial({ color: 0x9aa4b2, roughness: 0.35, metalness: 0.7 })),
    skin: trackMat(new THREE.MeshStandardMaterial({ color: 0xf0c9a8, roughness: 0.7 })),
    glass: trackMat(new THREE.MeshStandardMaterial({ color: 0x26384d, roughness: 0.15, metalness: 0.4 })),
    hotRed: trackMat(new THREE.MeshStandardMaterial({ color: P.crazyHotRed, roughness: 0.45 })),
    beaconAmber: trackMat(new THREE.MeshStandardMaterial({
      color: 0xffb300,
      emissive: new THREE.Color(0xff9d00),
      emissiveIntensity: 1.6,
      roughness: 0.2,
    })),
    beaconBlue: trackMat(new THREE.MeshStandardMaterial({
      color: 0x2e8bff,
      emissive: new THREE.Color(0x007aff),
      emissiveIntensity: 1.8,
      roughness: 0.2,
    })),
    beaconRed: trackMat(new THREE.MeshStandardMaterial({
      color: 0xff3b30,
      emissive: new THREE.Color(0xff2d20),
      emissiveIntensity: 1.8,
      roughness: 0.2,
    })),
    headlight: trackMat(new THREE.MeshStandardMaterial({
      color: 0xfff7d6,
      emissive: new THREE.Color(0xffecaa),
      emissiveIntensity: 1.4,
      roughness: 0.2,
    })),
    stunPepper: trackMat(new THREE.MeshStandardMaterial({
      color: 0xff4500,
      emissive: new THREE.Color(0xff3300),
      emissiveIntensity: 1.8,
      roughness: 0.25,
    })),
    spotlightCone: trackMat(new THREE.MeshBasicMaterial({
      color: 0xfff5d6,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
    })),
    spotlightDisc: trackMat(new THREE.MeshBasicMaterial({
      color: 0xfff2c2,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
    })),
    barricadeOrange: trackMat(new THREE.MeshStandardMaterial({
      color: 0xff6b00,
      emissive: new THREE.Color(0xff4500),
      emissiveIntensity: 0.28,
      roughness: 0.45,
    })),
    flareGlow: trackMat(new THREE.MeshBasicMaterial({
      color: 0xff3b30,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    })),
  };

  function addBox(parent, w, h, d, x, y, z, mat) {
    const m = new THREE.Mesh(unitBox, mat);
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    m.castShadow = true;
    parent.add(m);
    return m;
  }

  function buildStunHalo(height) {
    const halo = new THREE.Group();
    halo.position.set(0, height, 0);
    halo.visible = false;
    const ring = new THREE.Mesh(stunRingGeo, mats.stunPepper);
    halo.add(ring);
    // 3 little glowing chili-pepper orbs orbiting the stun ring
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const orb = new THREE.Mesh(unitCyl, mats.beaconAmber);
      orb.scale.set(0.14, 0.32, 0.14);
      orb.position.set(Math.cos(a) * 0.58, 0.06, Math.sin(a) * 0.58);
      orb.rotation.z = 0.5;
      halo.add(orb);
    }
    return halo;
  }

  // =========================================================================
  // 1. COP MESH BUILDERS (all facing model forward = -Z to match heat.js yaw)
  // =========================================================================
  function buildCopVisual(type) {
    const container = new THREE.Group();
    const body = new THREE.Group();
    container.add(body);

    const meta = {
      type,
      container,
      body,
      /** @type {{ mat: any, onIntensity: number, offIntensity: number, offset: number }[]} */
      flashers: [],
      /** @type {{ mesh: any, axis: string, speed: number }[]} */
      rotors: [],
      /** @type {any} */
      spotlightPivot: null,
      /** @type {any} */
      spotlightCone: null,
      /** @type {any} */
      spotlightDisc: null,
      /** @type {any} */
      spotlightConeMat: null,
      /** @type {any} */
      spotlightDiscMat: null,
      spotlightSweepOffset: 0,
      /** @type {any} */
      stunHalo: null,
    };

    if (type === 'TAPS') {
      // Neon-yellow vest TAPS officer on e-bike with flashing amber beacon
      const wF = new THREE.Mesh(wheelGeo, mats.black);
      wF.position.set(0, 0.34, -0.58);
      const wR = new THREE.Mesh(wheelGeo, mats.black);
      wR.position.set(0, 0.34, 0.58);
      body.add(wF, wR);
      addBox(body, 0.18, 0.42, 1.35, 0, 0.62, 0, mats.darkMetal); // e-bike battery frame
      addBox(body, 0.56, 0.08, 0.08, 0, 1.05, -0.46, mats.steel); // handlebars
      addBox(body, 0.48, 0.72, 0.34, 0, 1.24, 0.08, mats.tapsVest); // neon yellow vest!
      const head = new THREE.Mesh(headGeo, mats.skin);
      head.position.set(0, 1.76, 0.02);
      body.add(head);
      addBox(body, 0.36, 0.14, 0.42, 0, 1.94, 0.0, mats.tapsVest); // helmet
      // Flashing amber rear beacon
      const amberMat = mats.beaconAmber.clone();
      trackMat(amberMat);
      const beacon = new THREE.Mesh(unitCyl, amberMat);
      beacon.scale.set(0.2, 0.24, 0.2);
      beacon.position.set(0, 1.05, 0.66);
      body.add(beacon);
      meta.flashers.push({ mat: amberMat, onIntensity: 2.2, offIntensity: 0.15, offset: 0 });
      meta.stunHalo = buildStunHalo(2.35);
      container.add(meta.stunHalo);
    } else if (type === 'AGGIE_HOST') {
      // White campus golf cart with blue roof beacon
      addBox(body, 1.45, 0.65, 2.35, 0, 0.62, 0, mats.white);
      addBox(body, 1.48, 0.14, 2.38, 0, 0.68, 0, mats.navy); // Aggie blue stripe
      // Canopy roof + 4 pillars
      addBox(body, 1.42, 0.14, 2.15, 0, 2.05, 0.05, mats.white);
      for (const [px, pz] of [[-0.64, -0.9], [0.64, -0.9], [-0.64, 0.95], [0.64, 0.95]]) {
        addBox(body, 0.08, 1.25, 0.08, px, 1.42, pz, mats.darkMetal);
      }
      addBox(body, 1.28, 0.55, 0.06, 0, 1.38, -0.92, mats.glass); // windshield
      // Seated Aggie Host driver
      addBox(body, 0.44, 0.58, 0.34, -0.25, 1.22, 0.15, mats.navy);
      const head = new THREE.Mesh(headGeo, mats.skin);
      head.position.set(-0.25, 1.66, 0.12);
      body.add(head);
      // 4 wheels
      for (const [wx, wz] of [[-0.76, -0.78], [0.76, -0.78], [-0.76, 0.78], [0.76, 0.78]]) {
        const cw = new THREE.Mesh(carWheelGeo, mats.black);
        cw.scale.set(0.75, 0.75, 0.75);
        cw.position.set(wx, 0.28, wz);
        body.add(cw);
      }
      // Blue roof beacon
      const blueMat = mats.beaconBlue.clone();
      trackMat(blueMat);
      const beacon = new THREE.Mesh(unitCyl, blueMat);
      beacon.scale.set(0.24, 0.24, 0.24);
      beacon.position.set(0, 2.24, -0.2);
      body.add(beacon);
      meta.flashers.push({ mat: blueMat, onIntensity: 2.5, offIntensity: 0.2, offset: 0 });
      meta.stunHalo = buildStunHalo(2.65);
      container.add(meta.stunHalo);
    } else if (type === 'DAVIS_PD_BIKE') {
      // Navy/blue Davis PD bike cop with spinning/alternating red & blue flashers
      const wF = new THREE.Mesh(wheelGeo, mats.black);
      wF.position.set(0, 0.34, -0.58);
      const wR = new THREE.Mesh(wheelGeo, mats.black);
      wR.position.set(0, 0.34, 0.58);
      body.add(wF, wR);
      addBox(body, 0.16, 0.45, 1.38, 0, 0.62, 0, mats.navy);
      addBox(body, 0.58, 0.08, 0.08, 0, 1.06, -0.46, mats.steel);
      addBox(body, 0.5, 0.74, 0.34, 0, 1.25, 0.06, mats.navy); // PD uniform
      addBox(body, 0.18, 0.18, 0.36, 0.12, 1.4, 0.06, mats.gold); // gold badge
      const head = new THREE.Mesh(headGeo, mats.skin);
      head.position.set(0, 1.78, 0.0);
      body.add(head);
      addBox(body, 0.36, 0.16, 0.42, 0, 1.96, -0.02, mats.white); // white PD bike helmet
      // Red & Blue handlebar flashers
      const redMat = mats.beaconRed.clone();
      const blueMat = mats.beaconBlue.clone();
      trackMat(redMat);
      trackMat(blueMat);
      addBox(body, 0.14, 0.14, 0.14, -0.24, 1.16, -0.5, redMat);
      addBox(body, 0.14, 0.14, 0.14, 0.24, 1.16, -0.5, blueMat);
      meta.flashers.push(
        { mat: redMat, onIntensity: 2.5, offIntensity: 0.12, offset: 0 },
        { mat: blueMat, onIntensity: 2.5, offIntensity: 0.12, offset: Math.PI },
      );
      meta.stunHalo = buildStunHalo(2.35);
      container.add(meta.stunHalo);
    } else if (type === 'PD_CRUISER') {
      // Low-poly black-and-white Davis PD police cruiser with alternating red/blue lightbar
      addBox(body, 1.95, 0.72, 4.2, 0, 0.64, 0, mats.black); // lower chassis
      addBox(body, 1.98, 0.62, 1.65, 0, 0.66, 0.05, mats.white); // iconic white police doors
      addBox(body, 1.7, 0.68, 2.05, 0, 1.32, 0.15, mats.white); // cabin roof
      addBox(body, 1.62, 0.56, 1.9, 0, 1.3, 0.15, mats.glass); // windows
      // Push bumper & headlights at front (-Z)
      addBox(body, 1.45, 0.4, 0.18, 0, 0.56, -2.18, mats.darkMetal);
      addBox(body, 0.38, 0.2, 0.08, -0.64, 0.72, -2.12, mats.headlight);
      addBox(body, 0.38, 0.2, 0.08, 0.64, 0.72, -2.12, mats.headlight);
      // Taillights at rear (+Z)
      addBox(body, 0.44, 0.2, 0.08, -0.64, 0.74, 2.12, mats.beaconRed);
      addBox(body, 0.44, 0.2, 0.08, 0.64, 0.74, 2.12, mats.beaconRed);
      // 4 cruiser wheels
      for (const [wx, wz] of [[-0.98, -1.3], [0.98, -1.3], [-0.98, 1.3], [0.98, 1.3]]) {
        const cw = new THREE.Mesh(carWheelGeo, mats.black);
        cw.position.set(wx, 0.36, wz);
        body.add(cw);
      }
      // Roof lightbar (red left, blue right)
      const redMat = mats.beaconRed.clone();
      const blueMat = mats.beaconBlue.clone();
      trackMat(redMat);
      trackMat(blueMat);
      addBox(body, 0.58, 0.18, 0.28, -0.34, 1.74, 0.05, redMat);
      addBox(body, 0.58, 0.18, 0.28, 0.34, 1.74, 0.05, blueMat);
      meta.flashers.push(
        { mat: redMat, onIntensity: 2.8, offIntensity: 0.12, offset: 0 },
        { mat: blueMat, onIntensity: 2.8, offIntensity: 0.12, offset: Math.PI },
      );

      // Sweeping forward Cruiser searchlight cone & ground disc (visible at 4★–5★)
      const cruiserConeMat = mats.spotlightCone.clone();
      const cruiserDiscMat = mats.spotlightDisc.clone();
      trackMat(cruiserConeMat);
      trackMat(cruiserDiscMat);
      const beamPivot = new THREE.Group();
      beamPivot.position.set(0, 1.82, -0.2);
      const cruiserLen = Math.hypot(12.0, 1.82);
      const cruiserConeGeo = trackGeo(new THREE.ConeGeometry(2.9, cruiserLen, 14, 1, true));
      cruiserConeGeo.translate(0, -cruiserLen * 0.5, 0);
      const beamCone = new THREE.Mesh(cruiserConeGeo, cruiserConeMat);
      beamCone.rotation.x = Math.atan2(12.0, 1.82);
      beamCone.renderOrder = 4;
      beamPivot.add(beamCone);
      const beamDiscGeo = trackGeo(new THREE.CircleGeometry(3.4, 16));
      beamDiscGeo.rotateX(-Math.PI / 2);
      const beamDisc = new THREE.Mesh(beamDiscGeo, cruiserDiscMat);
      beamDisc.position.set(0, -1.7, -12.0);
      beamDisc.renderOrder = 3;
      beamPivot.add(beamDisc);
      container.add(beamPivot);
      meta.spotlightPivot = beamPivot;
      meta.spotlightCone = beamCone;
      meta.spotlightDisc = beamDisc;
      meta.spotlightConeMat = cruiserConeMat;
      meta.spotlightDiscMat = cruiserDiscMat;
      meta.spotlightSweepOffset = Math.random() * Math.PI * 2;

      meta.stunHalo = buildStunHalo(2.35);
      container.add(meta.stunHalo);
    } else if (type === 'CHOPPER') {
      // Hovering helicopter at y = ground + 22 with spinning rotor & volumetric spotlight cone
      addBox(body, 1.9, 1.5, 4.1, 0, 0, -0.2, mats.navy);
      addBox(body, 1.94, 0.45, 3.6, 0, -0.15, -0.1, mats.white);
      addBox(body, 1.72, 1.05, 1.6, 0, 0.15, -1.75, mats.glass); // bubble cockpit
      // Tail boom & vertical stabilizer (+Z)
      addBox(body, 0.48, 0.48, 4.2, 0, 0.25, 3.4, mats.navy);
      addBox(body, 0.18, 1.35, 0.8, 0, 0.65, 5.2, mats.white);
      // Landing skids
      addBox(body, 0.12, 0.12, 3.4, -1.05, -1.15, -0.2, mats.darkMetal);
      addBox(body, 0.12, 0.12, 3.4, 1.05, -1.15, -0.2, mats.darkMetal);
      addBox(body, 0.1, 0.6, 0.1, -1.0, -0.85, -1.0, mats.darkMetal);
      addBox(body, 0.1, 0.6, 0.1, 1.0, -0.85, -1.0, mats.darkMetal);
      addBox(body, 0.1, 0.6, 0.1, -1.0, -0.85, 0.8, mats.darkMetal);
      addBox(body, 0.1, 0.6, 0.1, 1.0, -0.85, 0.8, mats.darkMetal);

      // Spinning Main Rotor
      const mainRotor = new THREE.Group();
      mainRotor.position.set(0, 1.05, 0);
      addBox(mainRotor, 0.2, 0.4, 0.2, 0, -0.15, 0, mats.darkMetal);
      addBox(mainRotor, 8.6, 0.08, 0.28, 0, 0.05, 0, mats.black);
      addBox(mainRotor, 0.28, 0.08, 8.6, 0, 0.05, 0, mats.black);
      body.add(mainRotor);
      meta.rotors.push({ mesh: mainRotor, axis: 'y', speed: 18 });

      // Spinning Tail Rotor
      const tailRotor = new THREE.Group();
      tailRotor.position.set(0.24, 0.65, 5.25);
      addBox(tailRotor, 0.06, 1.45, 0.16, 0, 0, 0, mats.black);
      body.add(tailRotor);
      meta.rotors.push({ mesh: tailRotor, axis: 'x', speed: 26 });

      // Flashing belly strobe
      const redMat = mats.beaconRed.clone();
      trackMat(redMat);
      addBox(body, 0.22, 0.22, 0.22, 0, -0.85, 1.2, redMat);
      meta.flashers.push({ mat: redMat, onIntensity: 2.6, offIntensity: 0.1, offset: 0 });

      // Volumetric Spotlight Cone projected 22m down onto ground below helicopter
      const chopperConeMat = mats.spotlightCone.clone();
      const chopperDiscMat = mats.spotlightDisc.clone();
      trackMat(chopperConeMat);
      trackMat(chopperDiscMat);
      const coneHeight = 22.8;
      const coneGeo = trackGeo(new THREE.ConeGeometry(5.6, coneHeight, 20, 1, true));
      coneGeo.translate(0, -coneHeight * 0.5, 0);
      const spotlightCone = new THREE.Mesh(coneGeo, chopperConeMat);
      spotlightCone.position.set(0, -0.8, -1.6);
      spotlightCone.renderOrder = 5;
      container.add(spotlightCone);
      meta.spotlightCone = spotlightCone;
      meta.spotlightConeMat = chopperConeMat;

      const discGeo = trackGeo(new THREE.CircleGeometry(5.6, 20));
      discGeo.rotateX(-Math.PI / 2);
      const spotlightDisc = new THREE.Mesh(discGeo, chopperDiscMat);
      spotlightDisc.position.set(0, -22 + 0.12, -1.6);
      spotlightDisc.renderOrder = 4;
      container.add(spotlightDisc);
      meta.spotlightDisc = spotlightDisc;
      meta.spotlightDiscMat = chopperDiscMat;

      meta.stunHalo = buildStunHalo(1.8);
      container.add(meta.stunHalo);
    }

    root.add(container);
    return meta;
  }

  // Active cops map: id -> { visual, x, z, yaw, targetX, targetZ, targetYaw, stunned }
  const activeCops = new Map();

  function syncCops(copsList) {
    const incoming = Array.isArray(copsList) ? copsList : [];
    const seen = new Set();

    for (const c of incoming) {
      if (!c || !c.id) continue;
      seen.add(c.id);
      let entry = activeCops.get(c.id);

      // Rebuild mesh if cop type upgraded (e.g. TAPS -> AGGIE_HOST -> PD_CRUISER)
      if (entry && entry.visual.type !== c.type) {
        root.remove(entry.visual.container);
        entry = null;
      }

      if (!entry) {
        const visual = buildCopVisual(c.type || 'TAPS');
        const gx = Number(c.x) || 0;
        const gz = Number(c.z) || 0;
        const gyaw = Number(c.yaw) || 0;
        const baseY = safeGroundY(terrain, gx, gz) + (c.type === 'CHOPPER' ? 22 : 0);
        visual.container.position.set(gx, baseY, gz);
        visual.container.rotation.y = gyaw;
        entry = {
          visual,
          x: gx,
          z: gz,
          yaw: gyaw,
          targetX: gx,
          targetZ: gz,
          targetYaw: gyaw,
          stunned: Boolean(c.stunned),
        };
        activeCops.set(c.id, entry);
      } else {
        entry.targetX = Number(c.x) || entry.targetX;
        entry.targetZ = Number(c.z) || entry.targetZ;
        entry.targetYaw = Number(c.yaw) || entry.targetYaw;
        entry.stunned = Boolean(c.stunned);
      }
    }

    for (const [id, entry] of activeCops) {
      if (!seen.has(id)) {
        root.remove(entry.visual.container);
        activeCops.delete(id);
      }
    }
  }

  // =========================================================================
  // 2. REMOTE MULTIPLAYER PEERS ('net:peers', up to 30 peers)
  // =========================================================================
  const peerPalette = [0xffbf00, 0x3b82f6, 0x30d158, 0xff3ea5, 0xf97316, 0x32d7ff, 0xa855f7, 0xd93829];
  const underglowGeo = trackGeo(new THREE.PlaneGeometry(0.95, 1.8));
  underglowGeo.rotateX(-Math.PI / 2);
  const activePeers = new Map(); // id -> peerEntry

  function buildPeerVisual(id, name, heatStars) {
    const group = new THREE.Group();
    const stuntPivot = new THREE.Group();
    stuntPivot.position.set(0, 0.75, 0);
    group.add(stuntPivot);
    const leanPivot = new THREE.Group();
    leanPivot.position.set(0, -0.75, 0);
    stuntPivot.add(leanPivot);

    const shirtHex = peerPalette[hashString(id) % peerPalette.length];
    const shirtMat = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.7 });
    const frameMat = new THREE.MeshStandardMaterial({ color: P.aggieGold, roughness: 0.36, metalness: 0.5 });
    const underglowMat = new THREE.MeshBasicMaterial({
      color: 0x00e5ff,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    // Aggie walker/rider body (facing -Z)
    const character = new THREE.Group();
    addBox(character, 0.46, 0.72, 0.3, 0, 1.08, 0, shirtMat);
    addBox(character, 0.18, 0.64, 0.2, -0.12, 0.36, 0, mats.navy);
    addBox(character, 0.18, 0.64, 0.2, 0.12, 0.36, 0, mats.navy);
    const head = new THREE.Mesh(headGeo, mats.skin);
    head.position.set(0, 1.66, 0);
    character.add(head);
    addBox(character, 0.34, 0.12, 0.36, 0, 1.84, -0.02, mats.gold); // Aggie cap
    const crownGroup = new THREE.Group();
    crownGroup.position.set(0, 1.94, -0.02);
    for (const cx of [-0.11, 0, 0.11]) {
      addBox(crownGroup, 0.08, 0.14, 0.08, cx, 0, 0, mats.gold);
    }
    crownGroup.visible = false;
    character.add(crownGroup);
    leanPivot.add(character);

    // Bike whip pivot + frame variants (toggled by peer.isBiking & peer.frame)
    const bikeWhipPivot = new THREE.Group();
    const bikeGroup = new THREE.Group();
    const wf = new THREE.Mesh(wheelGeo, mats.black);
    wf.position.set(0, 0.34, -0.58);
    const wr = new THREE.Mesh(wheelGeo, mats.black);
    wr.position.set(0, 0.34, 0.58);
    bikeGroup.add(wf, wr);
    addBox(bikeGroup, 0.14, 0.4, 1.35, 0, 0.62, 0, frameMat);

    const bmxPegsGroup = new THREE.Group();
    addBox(bmxPegsGroup, 0.38, 0.06, 0.06, 0, 0.34, -0.58, mats.steel);
    addBox(bmxPegsGroup, 0.38, 0.06, 0.06, 0, 0.34, 0.58, mats.steel);
    bmxPegsGroup.visible = false;
    bikeGroup.add(bmxPegsGroup);

    const cargoGroup = new THREE.Group();
    addBox(cargoGroup, 0.44, 0.16, 0.52, 0, 0.84, 0.54, mats.navy);
    addBox(cargoGroup, 0.22, 0.34, 0.24, 0, 0.64, 0.18, mats.beaconBlue);
    cargoGroup.visible = false;
    bikeGroup.add(cargoGroup);

    const cruiserGroup = new THREE.Group();
    addBox(cruiserGroup, 0.16, 0.08, 0.45, 0, 0.72, -0.56, mats.gold);
    addBox(cruiserGroup, 0.16, 0.08, 0.45, 0, 0.72, 0.56, mats.gold);
    cruiserGroup.visible = false;
    bikeGroup.add(cruiserGroup);

    const cowSpotsGroup = new THREE.Group();
    addBox(cowSpotsGroup, 0.16, 0.16, 0.22, 0, 0.68, -0.22, mats.black);
    addBox(cowSpotsGroup, 0.16, 0.18, 0.24, 0, 0.56, 0.25, mats.black);
    cowSpotsGroup.visible = false;
    bikeGroup.add(cowSpotsGroup);

    const handlebarGroup = new THREE.Group();
    handlebarGroup.position.set(0, 1.02, -0.45);
    const stdBarMesh = addBox(handlebarGroup, 0.54, 0.07, 0.07, 0, 0, 0, mats.steel);
    const fixieBarGroup = new THREE.Group();
    addBox(fixieBarGroup, 0.42, 0.06, 0.06, 0, -0.06, -0.08, mats.darkMetal);
    fixieBarGroup.visible = false;
    handlebarGroup.add(fixieBarGroup);
    const cruiserBarGroup = new THREE.Group();
    addBox(cruiserBarGroup, 0.66, 0.07, 0.09, 0, 0.06, 0.06, mats.gold);
    cruiserBarGroup.visible = false;
    handlebarGroup.add(cruiserBarGroup);
    const crateGroup = new THREE.Group();
    addBox(crateGroup, 0.34, 0.24, 0.26, 0, -0.14, -0.18, mats.barricadeOrange);
    crateGroup.visible = false;
    handlebarGroup.add(crateGroup);
    const cowbellGroup = new THREE.Group();
    addBox(cowbellGroup, 0.11, 0.13, 0.09, 0.14, 0.06, -0.03, mats.gold);
    cowbellGroup.visible = false;
    handlebarGroup.add(cowbellGroup);
    bikeGroup.add(handlebarGroup);

    const underglowMesh = new THREE.Mesh(underglowGeo, underglowMat);
    underglowMesh.position.set(0, 0.06, 0);
    underglowMesh.visible = false;
    bikeGroup.add(underglowMesh);

    bikeGroup.visible = false;
    bikeWhipPivot.add(bikeGroup);
    leanPivot.add(bikeWhipPivot);

    // Carried stolen golden/red cash register box on back (toggled by carryingRegisterId)
    const regBox = new THREE.Group();
    addBox(regBox, 0.56, 0.36, 0.46, 0, 1.24, 0.42, mats.hotRed);
    addBox(regBox, 0.48, 0.12, 0.48, 0, 1.14, 0.44, mats.gold); // golden cash drawer
    addBox(regBox, 0.2, 0.22, 0.18, 0.12, 1.5, 0.38, mats.black);
    regBox.visible = false;
    leanPivot.add(regBox);

    const tag = createNameTagSprite(name, heatStars);
    group.add(tag.sprite);

    root.add(group);
    return {
      group,
      stuntPivot,
      leanPivot,
      character,
      bikeWhipPivot,
      bikeGroup,
      wf,
      wr,
      handlebarGroup,
      stdBarMesh,
      bmxPegsGroup,
      cargoGroup,
      cruiserGroup,
      fixieBarGroup,
      cruiserBarGroup,
      cowSpotsGroup,
      crateGroup,
      cowbellGroup,
      crownGroup,
      underglowMesh,
      regBox,
      tag,
      shirtMat,
      frameMat,
      underglowMat,
      dispose() {
        root.remove(group);
        shirtMat.dispose();
        frameMat.dispose();
        underglowMat.dispose();
        tag.dispose();
      },
    };
  }

  function syncPeers(rawPeers) {
    let list = [];
    if (Array.isArray(rawPeers)) {
      list = rawPeers;
    } else if (rawPeers && typeof rawPeers === 'object') {
      list = Object.entries(rawPeers).map(([id, p]) => Object.assign({ id }, p));
    }

    const seen = new Set();
    let count = 0;

    for (const p of list) {
      if (count >= MAX_PEERS) break;
      const id = p?.id ?? p?.peerId;
      if (!id) continue;
      seen.add(id);
      count++;

      const px = Number(p.x) || 0;
      const pz = Number(p.z) || 0;
      const py = Number.isFinite(p.y) ? p.y : safeGroundY(terrain, px, pz);
      const pyaw = Number(p.yaw) || 0;
      const name = p.name || `Aggie ${String(id).slice(0, 4)}`;
      const stars = Number(p.heatStars) || 0;
      const isBiking = Boolean(p.isBiking);
      const carrying = Boolean(p.carryingRegisterId);
      const frame = typeof p.frame === 'string' ? p.frame : 'rusty';
      const bHex = Number.isFinite(p.bHex) ? p.bHex : null;
      const cow = Boolean(p.cow);
      const hHex = Number.isFinite(p.hHex) ? p.hHex : null;
      const acc = typeof p.acc === 'string' ? p.acc : 'none';
      const uHex = typeof p.uHex === 'string' && p.uHex ? p.uHex : null;
      const air = Boolean(p.air);
      const targetSpin = Number.isFinite(p.spin) ? p.spin : 0;
      const targetFlip = Number.isFinite(p.flip) ? p.flip : 0;
      const targetRoll = Number.isFinite(p.roll) ? p.roll : 0;
      const targetPitch = Number.isFinite(p.pitch) ? p.pitch : 0;
      const trick = typeof p.trick === 'string' ? p.trick : '';

      let entry = activePeers.get(id);
      if (!entry) {
        const visual = buildPeerVisual(id, name, stars);
        visual.group.position.set(px, py, pz);
        visual.group.rotation.y = pyaw;
        entry = {
          visual,
          x: px,
          y: py,
          z: pz,
          yaw: pyaw,
          targetX: px,
          targetY: py,
          targetZ: pz,
          targetYaw: pyaw,
          name,
          stars,
          isBiking,
          carrying,
          frame,
          bHex,
          cow,
          hHex,
          acc,
          uHex,
          underglowPrismatic: uHex === 'pris',
          air,
          spin: targetSpin,
          flip: targetFlip,
          roll: targetRoll,
          pitch: targetPitch,
          targetSpin,
          targetFlip,
          targetRoll,
          targetPitch,
          trick,
          wheelAngle: 0,
        };
        applyPeerCustomization(entry);
        activePeers.set(id, entry);
      } else {
        entry.targetX = px;
        entry.targetY = py;
        entry.targetZ = pz;
        entry.targetYaw = pyaw;
        entry.isBiking = isBiking;
        entry.carrying = carrying;
        entry.air = air;
        entry.targetSpin = targetSpin;
        entry.targetFlip = targetFlip;
        entry.targetRoll = targetRoll;
        entry.targetPitch = targetPitch;
        entry.trick = trick;
        const customChanged =
          entry.frame !== frame ||
          entry.bHex !== bHex ||
          entry.cow !== cow ||
          entry.hHex !== hHex ||
          entry.acc !== acc ||
          entry.uHex !== uHex;
        if (customChanged) {
          entry.frame = frame;
          entry.bHex = bHex;
          entry.cow = cow;
          entry.hHex = hHex;
          entry.acc = acc;
          entry.uHex = uHex;
          applyPeerCustomization(entry);
        }
        if (entry.name !== name || entry.stars !== stars) {
          entry.name = name;
          entry.stars = stars;
          entry.visual.tag.draw(name, stars);
        }
      }

      entry.visual.bikeGroup.visible = entry.isBiking;
      entry.visual.character.position.y = entry.isBiking ? 0.25 : 0;
      entry.visual.regBox.visible = entry.carrying;
    }

    for (const [id, entry] of activePeers) {
      if (!seen.has(id)) {
        entry.visual.dispose();
        activePeers.delete(id);
      }
    }
  }

  // =========================================================================
  // 3. POOLED CONFETTI BURST PARTICLES (1 InstancedMesh draw call)
  // =========================================================================
  const confettiGeo = trackGeo(new THREE.PlaneGeometry(0.24, 0.14));
  const confettiMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0xffffff,
    side: THREE.DoubleSide,
  }));
  const confettiInst = new THREE.InstancedMesh(confettiGeo, confettiMat, CONFETTI_POOL_SIZE);
  confettiInst.frustumCulled = false;
  confettiInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

  const confettiColors = [P.aggieGold, P.aggieNavy, 0xff3b30, 0x32d7ff, 0x30d158, 0xff3ea5];
  const particles = [];
  const cTmp = new THREE.Color();
  const cDummy = new THREE.Object3D();

  for (let i = 0; i < CONFETTI_POOL_SIZE; i++) {
    cTmp.setHex(confettiColors[i % confettiColors.length]);
    confettiInst.setColorAt(i, cTmp);
    cDummy.position.set(0, -9999, 0);
    cDummy.scale.set(0, 0, 0);
    cDummy.updateMatrix();
    confettiInst.setMatrixAt(i, cDummy.matrix);
    particles.push({
      alive: false,
      life: 0,
      maxLife: 1,
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      rx: 0,
      ry: 0,
      rz: 0,
      vrx: 0,
      vry: 0,
      vrz: 0,
    });
  }
  confettiInst.instanceColor.needsUpdate = true;
  confettiInst.instanceMatrix.needsUpdate = true;
  root.add(confettiInst);

  let nextConfettiIdx = 0;
  let activeConfettiCount = 0;

  function spawnConfetti(x, y, z, count = 80) {
    const n = Math.min(count, CONFETTI_POOL_SIZE);
    for (let i = 0; i < n; i++) {
      const p = particles[nextConfettiIdx];
      nextConfettiIdx = (nextConfettiIdx + 1) % CONFETTI_POOL_SIZE;
      if (!p.alive) activeConfettiCount++;
      p.alive = true;
      p.maxLife = 2.6 + Math.random() * 1.6;
      p.life = p.maxLife;
      p.x = x + (Math.random() - 0.5) * 1.4;
      p.y = y + (Math.random() - 0.5) * 0.8;
      p.z = z + (Math.random() - 0.5) * 1.4;
      const ang = Math.random() * Math.PI * 2;
      const spd = 2.2 + Math.random() * 6.5;
      p.vx = Math.cos(ang) * spd;
      p.vy = 5.5 + Math.random() * 7.5;
      p.vz = Math.sin(ang) * spd;
      p.rx = Math.random() * Math.PI;
      p.ry = Math.random() * Math.PI;
      p.rz = Math.random() * Math.PI;
      p.vrx = (Math.random() - 0.5) * 12;
      p.vry = (Math.random() - 0.5) * 12;
      p.vrz = (Math.random() - 0.5) * 12;
    }
  }

  // =========================================================================
  // HERD ENFORCER: colossal bull that answers every 20th tipped cow ('cow:guardian').
  // Bursts out of the ground, charges, punts the player across campus, sinks away.
  // =========================================================================
  const GUARDIAN_SPEED = 34;
  const enforcer = (() => {
    const hide = trackMat(new THREE.MeshStandardMaterial({ color: 0x1a1414, roughness: 0.85 }));
    const patch = trackMat(new THREE.MeshStandardMaterial({ color: 0xe9e2d6, roughness: 0.8 }));
    const bone = trackMat(new THREE.MeshStandardMaterial({ color: 0xd8cbb0, roughness: 0.5 }));
    const iron = trackMat(new THREE.MeshStandardMaterial({ color: 0x3a3f47, roughness: 0.3, metalness: 0.8 }));
    const eye = trackMat(new THREE.MeshStandardMaterial({ color: 0xff2200, emissive: new THREE.Color(0xff2200), emissiveIntensity: 4 }));
    const hornGeo = trackGeo(new THREE.ConeGeometry(1.1, 9, 10));
    const spikeGeo = trackGeo(new THREE.ConeGeometry(0.6, 3, 6));
    const eyeGeo = trackGeo(new THREE.SphereGeometry(0.7, 10, 10));
    const ringGeo = trackGeo(new THREE.TorusGeometry(1.4, 0.3, 8, 18));
    const part = (geo, mat, x, y, z, sx = 1, sy = 1, sz = 1, parent = group) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.scale.set(sx, sy, sz);
      m.castShadow = true;
      parent.add(m);
      return m;
    };
    const group = new THREE.Group();
    group.name = 'HerdEnforcer';
    group.visible = false;
    // Body (faces +Z): ~22 m tall, ~30 m long. Player is ~1.8 m.
    part(unitBox, hide, 0, 14, 0, 14, 11, 28);
    part(unitBox, hide, 0, 20, 6, 15, 6, 12);           // shoulder hump
    part(unitBox, patch, 7.05, 14, -3, 0.2, 6, 9);       // hide patches
    part(unitBox, patch, -7.05, 15, 4, 0.2, 5, 7);
    for (let i = 0; i < 6; i++) part(spikeGeo, bone, 0, 23.5 + (i % 2) * 0.5, 10 - i * 3.5, 1, 1.2, 1); // spine spikes
    const legs = [];
    for (const [lx, lz] of [[-5, 10], [5, 10], [-5, -10], [5, -10]]) {
      const pivot = new THREE.Group();
      pivot.position.set(lx, 9, lz);
      group.add(pivot);
      part(unitBox, hide, 0, -4.5, 0, 3.6, 9, 3.6, pivot);
      part(unitBox, iron, 0, -8.6, 0, 4.2, 1, 4.2, pivot); // hooves
      legs.push(pivot);
    }
    const head = new THREE.Group();
    head.position.set(0, 17, 15.5);
    group.add(head);
    part(unitBox, hide, 0, 0, 3, 9, 8, 8, head);
    part(unitBox, patch, 0, -1.8, 7.2, 6.5, 4, 1.2, head); // muzzle
    part(ringGeo, iron, 0, -3.4, 7.9, 1, 1, 1, head);       // nose ring
    part(eyeGeo, eye, -3, 1.6, 7.05, 1, 0.6, 0.6, head);
    part(eyeGeo, eye, 3, 1.6, 7.05, 1, 0.6, 0.6, head);
    for (const side of [-1, 1]) {
      const horn = part(hornGeo, bone, side * 7, 4.5, 2, 1, 1, 1, head);
      horn.rotation.set(0.5, 0, -side * 1.05);
    }
    const tail = part(unitBox, hide, 0, 16, -15, 1, 1, 9);
    tail.rotation.x = 0.6;
    const glow = new THREE.PointLight(0xff3010, 0, 60, 1.6);
    glow.position.set(0, 18, 24);
    glow.visible = false;
    group.add(glow);
    root.add(group);
    return { group, legs, head, tail, glow, phase: 'idle', t: 0, x: 0, z: 0, yaw: 0, hit: false };
  })();

  function summonEnforcer(px, pz) {
    const ang = Math.random() * Math.PI * 2;
    enforcer.x = px + Math.cos(ang) * 55;
    enforcer.z = pz + Math.sin(ang) * 55;
    enforcer.yaw = Math.atan2(px - enforcer.x, pz - enforcer.z);
    enforcer.phase = 'rise';
    enforcer.t = 0;
    enforcer.hit = false;
    enforcer.glow.visible = true;
    enforcer.group.visible = true;
  }

  function updateEnforcer(dt) {
    const e = enforcer;
    if (e.phase === 'idle') return;
    e.t += dt;
    let sink = 0;
    if (e.phase === 'rise') {
      sink = (1 - Math.min(1, e.t / 1.6)) * 26;
      e.head.rotation.x = -0.35 + Math.sin(e.t * 9) * 0.08; // roar shake
      if (e.t >= 2.2) { e.phase = 'charge'; e.t = 0; }
    } else if (e.phase === 'charge' || e.phase === 'leave') {
      if (e.phase === 'charge' && lastPlayer.valid) {
        e.yaw = lerpAngle(e.yaw, Math.atan2(lastPlayer.x - e.x, lastPlayer.z - e.z), Math.min(1, dt * 4));
      }
      e.x += Math.sin(e.yaw) * GUARDIAN_SPEED * dt;
      e.z += Math.cos(e.yaw) * GUARDIAN_SPEED * dt;
      e.head.rotation.x = 0.25; // horns down
      if (e.phase === 'charge') {
        const dx = lastPlayer.x - e.x, dz = lastPlayer.z - e.z;
        if (!e.hit && (Math.hypot(dx, dz) < 16 || e.t > 6)) {
          e.hit = true;
          const l = Math.hypot(dx, dz) || 1;
          bus.emit('player:knockback', {
            dirX: dx / l || Math.sin(e.yaw), dirZ: dz / l || Math.cos(e.yaw), force: 400, lift: 125,
            message: 'BOVINE JUSTICE. The herd has been avenged. 🐂💥',
          });
          e.phase = 'leave';
          e.t = 0;
        }
      } else {
        sink = Math.max(0, e.t - 1.2) * 22;
        if (e.t > 2.6) { e.phase = 'idle'; e.group.visible = false; e.glow.intensity = 0; e.glow.visible = false; return; }
      }
      const gait = e.phase === 'leave' && e.t > 1.2 ? 0 : Math.sin(e.t * 11) * 0.55;
      e.legs[0].rotation.x = e.legs[3].rotation.x = gait;
      e.legs[1].rotation.x = e.legs[2].rotation.x = -gait;
    }
    e.tail.rotation.y = Math.sin(e.t * 6) * 0.5;
    e.glow.intensity = 60 + Math.sin(e.t * 20) * 25;
    const gY = safeGroundY(terrain, e.x, e.z);
    e.group.position.set(e.x, gY - sink + (e.phase === 'charge' ? Math.abs(Math.sin(e.t * 11)) * 0.8 : 0), e.z);
    e.group.rotation.y = e.yaw;
  }

  // =========================================================================
  // SECRET 2:00 AM BOSSES: 5 UNIQUE ARNESON EGGHEADS + SERVER FINAL OMEGA RAID
  // =========================================================================
  const eggheadBossVisual = createUniqueEggheadBossRig(root, trackGeo, trackMat, trackTex);

  // =========================================================================
  // BUS SUBSCRIPTIONS & SHARED PLAYER TRACKER
  // =========================================================================
  const siloPos = latLonToWorld(CAMPUS_LANDMARKS.SILO_CASINO.lat, CAMPUS_LANDMARKS.SILO_CASINO.lon);
  const lastPlayer = { x: 0, y: 1.5, z: 0, valid: false };
  let playerVelX = 0;
  let playerVelZ = 0;
  let currentHeatStars = 0;
  let isPlayerBusted = false;
  let spotlightEmitCooldown = 0;
  const colSpotNormalCone = new THREE.Color(0xfff5d6);
  const colSpotNormalDisc = new THREE.Color(0xfff2c2);
  const colSpotAlert = new THREE.Color(0xff6b3d);

  // =========================================================================
  // DYNAMIC 4★–5★ TAPS / DAVIS PD BIKE ROADBLOCKS (2 Pooled Reusable Rigs)
  // =========================================================================
  const flareGeo = trackGeo(new THREE.CircleGeometry(0.45, 12));
  flareGeo.rotateX(-Math.PI / 2);

  function buildRoadblockRig() {
    const group = new THREE.Group();
    group.visible = false;
    /** @type {{ mat: any, onIntensity: number, offIntensity: number, offset: number }[]} */
    const flashers = [];

    // Two A-frame striped barricades spanning ~6.8m across the getaway lane
    for (const bx of [-1.75, 1.75]) {
      addBox(group, 3.1, 0.28, 0.14, bx, 0.82, 0, mats.barricadeOrange);
      addBox(group, 3.1, 0.22, 0.14, bx, 0.44, 0, mats.white);
      for (const lx of [-1.35, 1.35]) {
        addBox(group, 0.14, 0.96, 0.12, bx + lx, 0.48, -0.22, mats.darkMetal).rotation.x = 0.22;
        addBox(group, 0.14, 0.96, 0.12, bx + lx, 0.48, 0.22, mats.darkMetal).rotation.x = -0.22;
      }
    }

    // Two parked flanking TAPS patrol e-bikes + standing neon-vest officers
    for (const side of [-1, 1]) {
      const unit = new THREE.Group();
      unit.position.set(side * 3.15, 0, side > 0 ? 0.85 : -0.85);
      unit.rotation.y = side * 0.65;
      const wF = new THREE.Mesh(wheelGeo, mats.black);
      wF.position.set(0, 0.34, -0.58);
      const wR = new THREE.Mesh(wheelGeo, mats.black);
      wR.position.set(0, 0.34, 0.58);
      unit.add(wF, wR);
      addBox(unit, 0.18, 0.42, 1.35, 0, 0.62, 0, mats.darkMetal);
      addBox(unit, 0.56, 0.08, 0.08, 0, 1.05, -0.46, mats.steel);
      addBox(unit, 0.48, 0.72, 0.34, side * 0.55, 1.08, 0.15, mats.tapsVest);
      const head = new THREE.Mesh(headGeo, mats.skin);
      head.position.set(side * 0.55, 1.62, 0.15);
      unit.add(head);
      addBox(unit, 0.36, 0.14, 0.42, side * 0.55, 1.8, 0.15, mats.tapsVest);

      const beaconMat = (side < 0 ? mats.beaconRed : mats.beaconBlue).clone();
      trackMat(beaconMat);
      const beacon = new THREE.Mesh(unitCyl, beaconMat);
      beacon.scale.set(0.22, 0.26, 0.22);
      beacon.position.set(0, 1.08, 0.66);
      unit.add(beacon);
      flashers.push({ mat: beaconMat, onIntensity: 2.6, offIntensity: 0.14, offset: side < 0 ? 0 : Math.PI });
      group.add(unit);
    }

    // Center amber strobe + 3 ground road flares
    const amberMat = mats.beaconAmber.clone();
    trackMat(amberMat);
    const centerBeacon = new THREE.Mesh(unitCyl, amberMat);
    centerBeacon.scale.set(0.24, 0.24, 0.24);
    centerBeacon.position.set(0, 1.06, 0);
    group.add(centerBeacon);
    flashers.push({ mat: amberMat, onIntensity: 2.8, offIntensity: 0.12, offset: 1.5 });

    for (const fx of [-2.4, 0, 2.4]) {
      const flare = new THREE.Mesh(flareGeo, mats.flareGlow);
      flare.position.set(fx, 0.05, 1.35);
      group.add(flare);
    }

    const stunHalo = buildStunHalo(2.15);
    group.add(stunHalo);
    root.add(group);

    return {
      group,
      flashers,
      stunHalo,
      active: false,
      siteId: '',
      x: 0,
      z: 0,
      groundY: 0,
      yaw: 0,
      hitCooldown: 0,
      clearCooldown: 0,
      stunTimer: 0,
    };
  }

  const roadblocks = [buildRoadblockRig(), buildRoadblockRig()];
  let roadblockPickAccum = 0;

  function clearRoadblocks() {
    for (const rb of roadblocks) {
      rb.active = false;
      rb.siteId = '';
      rb.group.visible = false;
      rb.stunHalo.visible = false;
    }
  }

  function updateRoadblocks(dt) {
    if (currentHeatStars < 4 || isPlayerBusted || !lastPlayer.valid) {
      clearRoadblocks();
      return;
    }

    roadblockPickAccum -= dt;
    const spd = Math.hypot(playerVelX, playerVelZ);
    const fwdX = spd > 1.2 ? playerVelX / spd : 0;
    const fwdZ = spd > 1.2 ? playerVelZ / spd : 0;

    for (const rb of roadblocks) {
      if (rb.hitCooldown > 0) rb.hitCooldown = Math.max(0, rb.hitCooldown - dt);
      if (rb.clearCooldown > 0) rb.clearCooldown = Math.max(0, rb.clearCooldown - dt);
      if (rb.stunTimer > 0) rb.stunTimer = Math.max(0, rb.stunTimer - dt);

      if (rb.active && Math.hypot(rb.x - lastPlayer.x, rb.z - lastPlayer.z) > 150) {
        rb.active = false;
        rb.siteId = '';
        rb.group.visible = false;
      }
    }

    if (roadblockPickAccum <= 0) {
      roadblockPickAccum = 0.65;
      for (const rb of roadblocks) {
        if (rb.active) continue;
        /** @type {(typeof PURSUIT_ROADBLOCK_SITES)[number] | null} */
        let bestSite = null;
        let bestScore = Infinity;
        for (let i = 0; i < PURSUIT_ROADBLOCK_SITES.length; i++) {
          const site = PURSUIT_ROADBLOCK_SITES[i];
          if (roadblocks.some((other) => other.active && other.siteId === site.id)) continue;
          const dx = site.x - lastPlayer.x;
          const dz = site.z - lastPlayer.z;
          const d = Math.hypot(dx, dz);
          if (d < 34 || d > 140) continue;
          const align = spd > 1.2 ? (dx * fwdX + dz * fwdZ) / d : 0;
          const score = Math.abs(d - 68) - align * 48;
          if (score < bestScore) {
            bestScore = score;
            bestSite = site;
          }
        }
        if (bestSite) {
          rb.active = true;
          rb.siteId = bestSite.id;
          rb.x = bestSite.x;
          rb.z = bestSite.z;
          rb.yaw = bestSite.yaw;
          rb.groundY = safeGroundY(terrain, rb.x, rb.z);
          rb.hitCooldown = 0;
          rb.clearCooldown = 0;
          rb.stunTimer = 0;
          rb.group.position.set(rb.x, rb.groundY, rb.z);
          rb.group.rotation.y = rb.yaw;
          rb.group.visible = true;
        }
      }
    }

    for (const rb of roadblocks) {
      if (!rb.active) continue;
      for (const fl of rb.flashers) {
        const on = Math.sin(animT * 14 + fl.offset) > 0;
        fl.mat.emissiveIntensity = on ? fl.onIntensity : fl.offIntensity;
      }
      if (rb.stunTimer > 0) {
        rb.stunHalo.visible = true;
        rb.stunHalo.rotation.y = animT * 6.5;
        rb.group.rotation.z = Math.sin(animT * 15) * 0.08;
      } else {
        rb.stunHalo.visible = false;
        rb.group.rotation.z = 0;
      }

      const dx = lastPlayer.x - rb.x;
      const dz = lastPlayer.z - rb.z;
      if (Math.abs(dx) > 6 || Math.abs(dz) > 6 || rb.stunTimer > 0) continue;

      const sinY = Math.sin(rb.yaw);
      const cosY = Math.cos(rb.yaw);
      const localRight = dx * cosY - dz * sinY;
      const localForward = -dx * sinY - dz * cosY;

      if (Math.abs(localRight) <= 3.6 && Math.abs(localForward) <= 1.45) {
        const clearanceY = lastPlayer.y - rb.groundY;
        if (clearanceY >= 0.78) {
          if (rb.clearCooldown <= 0) {
            rb.clearCooldown = 3.5;
            rb.hitCooldown = 3.5;
            spawnConfetti(rb.x, rb.groundY + 1.8, rb.z, 34);
            bus.emit('pursuit:roadblockClear', { id: rb.siteId, x: rb.x, z: rb.z });
          }
        } else if (rb.hitCooldown <= 0) {
          rb.hitCooldown = 3.5;
          const l = Math.hypot(dx, dz) || 1;
          bus.emit('player:knockback', {
            dirX: dx / l,
            dirZ: dz / l,
            force: 22,
            lift: 6.5,
            duration: 0.7,
            message: '🚧 Crashed into a TAPS Bike Roadblock! Bunny-hop (Space) over barricades!',
          });
        }
      }
    }
  }

  const unsubs = [];

  const SEALS_STORAGE_KEY = 'davisSim.eggheadSeals.v1';
  let defeatedSealsMask = (() => {
    try {
      const n = Number(globalThis.localStorage?.getItem(SEALS_STORAGE_KEY) ?? 0);
      return Number.isFinite(n) ? Math.max(0, Math.min(ALL_SEALS_MASK, Math.round(n))) : 0;
    } catch {
      return 0;
    }
  })();
  let pendingFinalTimer = 0;

  function emitSealProgress() {
    bus.emit('egghead:sealProgress', {
      seals: defeatedSealsMask,
      count: countDefeatedSeals(defeatedSealsMask),
      total: 5,
    });
  }

  function setSealsMask(nextMask, emitEvent = true) {
    const clean = Math.max(0, Math.min(ALL_SEALS_MASK, Math.round(Number(nextMask) || 0)));
    defeatedSealsMask = clean;
    try {
      globalThis.localStorage?.setItem(SEALS_STORAGE_KEY, String(defeatedSealsMask));
    } catch {
      /* ignore storage errors */
    }
    if (emitEvent) emitSealProgress();
  }

  const eggheadBoss = {
    active: false,
    /** @type {import('./eggheads.js').EggheadBossId} */
    bossId: 'BOOKHEAD',
    phase: 'idle', // 'idle' | 'rise' | 'hover' | 'slam' | 'gaze' | 'dash' | 'dizzy' | 'defeat'
    t: 0,
    hp: 100,
    maxHp: 100,
    x: 0,
    z: 0,
    arenaX: 0,
    arenaZ: 0,
    arenaRadius: 24,
    yaw: 0,
    bellCooldown: 0,
    sprayCooldown: 0,
    farTimer: 0,
    attackIndex: 0,
    dizzyDur: 3.2,
    hitFlash: 0,
    slamWaveActive: false,
    slamRadius: 1.8,
    slamHitPlayer: false,
    slamDodgedPlayer: false,
    slamWave2Active: false,
    slamRadius2: 1.8,
    slam2HitPlayer: false,
    slam2DodgedPlayer: false,
    gazeX: 0,
    gazeZ: 0,
    gazePopped: false,
    gazeBurstLeft: 0,
    dashTargetX: 0,
    dashTargetZ: 0,
    dashDirX: 0,
    dashDirZ: 1,
    dashLocked: false,
    dashHitPlayer: false,
    dashChainLeft: 0,
    localContributed: false,
    rewardedDefeat: false,
  };

  function clearBossOrbs() {
    for (const orb of eggheadBossVisual.orbs) {
      orb.active = false;
      orb.group.visible = false;
    }
  }

  function spawnBossOrbs(addCount, maxActive = 4, minRadius = 9, maxRadius = 15) {
    const safeMin = Math.min(minRadius, Math.max(5, eggheadBoss.arenaRadius * 0.48));
    const safeMax = Math.min(maxRadius, Math.max(safeMin + 3, eggheadBoss.arenaRadius * 0.85));
    let activeCount = 0;
    for (const orb of eggheadBossVisual.orbs) {
      if (orb.active) activeCount++;
    }
    let spawned = 0;
    for (const orb of eggheadBossVisual.orbs) {
      if (spawned >= addCount || activeCount >= maxActive) break;
      if (orb.active) continue;

      let chosenX = eggheadBoss.arenaX + safeMin;
      let chosenZ = eggheadBoss.arenaZ;
      for (let attempt = 0; attempt < 12; attempt++) {
        const ang = Math.random() * Math.PI * 2;
        const r = safeMin + Math.random() * (safeMax - safeMin);
        const cx = eggheadBoss.arenaX + Math.cos(ang) * r;
        const cz = eggheadBoss.arenaZ + Math.sin(ang) * r;
        let ok = true;
        if (lastPlayer.valid && Math.hypot(cx - lastPlayer.x, cz - lastPlayer.z) < 4.0) {
          ok = false;
        }
        for (const other of eggheadBossVisual.orbs) {
          if (other.active && Math.hypot(cx - other.x, cz - other.z) < 4.5) {
            ok = false;
            break;
          }
        }
        chosenX = cx;
        chosenZ = cz;
        if (ok) break;
      }

      orb.active = true;
      orb.x = chosenX;
      orb.z = chosenZ;
      const ogY = safeGroundY(terrain, chosenX, chosenZ);
      orb.group.position.set(chosenX, ogY, chosenZ);
      orb.group.visible = true;
      spawned++;
      activeCount++;
    }
  }

  function emitBossState(extra = {}) {
    const def = EGGHEAD_BY_ID[eggheadBoss.bossId] || EGGHEAD_BY_ID.BOOKHEAD;
    bus.emit('egghead:bossState', {
      active: eggheadBoss.active,
      bossId: eggheadBoss.bossId,
      isFinal: Boolean(def.isFinal),
      seals: defeatedSealsMask,
      sealsCount: countDefeatedSeals(defeatedSealsMask),
      hp: Math.max(0, Math.round(eggheadBoss.hp)),
      maxHp: eggheadBoss.maxHp,
      name: def.bossTitle,
      hint: def.hintText,
      phase: eggheadBoss.phase,
      dizzy: eggheadBoss.phase === 'dizzy',
      x: eggheadBoss.x,
      z: eggheadBoss.z,
      ...extra,
    });
  }

  function finishBossEncounter(defeated, { silent = false } = {}) {
    eggheadBoss.active = false;
    eggheadBoss.phase = 'idle';
    eggheadBossVisual.group.visible = false;
    eggheadBossVisual.group.scale.set(1, 1, 1);
    eggheadBossVisual.group.rotation.set(0, 0, 0);
    eggheadBossVisual.glow.intensity = 0;
    eggheadBossVisual.glow.visible = false;
    eggheadBossVisual.shockwaveRing.visible = false;
    eggheadBossVisual.shockwaveRing2.visible = false;
    eggheadBossVisual.reticleGroup.visible = false;
    clearBossOrbs();
    if (!silent) {
      bus.emit('egghead:bossState', {
        active: false,
        bossId: eggheadBoss.bossId,
        seals: defeatedSealsMask,
        sealsCount: countDefeatedSeals(defeatedSealsMask),
        hp: 0,
        maxHp: eggheadBoss.maxHp,
        ...(defeated ? { defeated: true } : { abandoned: true }),
      });
    }
  }

  function damageBoss(amount, reason = '', opts = {}) {
    if (!eggheadBoss.active || eggheadBoss.phase === 'rise' || eggheadBoss.phase === 'defeat') return false;
    const dmg = Math.max(0, Math.round(amount));
    if (dmg <= 0) return false;
    if (!opts.fromRemote) eggheadBoss.localContributed = true;
    if (Number.isFinite(opts.maxHp) && opts.maxHp > eggheadBoss.maxHp) {
      eggheadBoss.maxHp = Math.round(opts.maxHp);
    }
    eggheadBoss.hp = Number.isFinite(opts.remoteHp)
      ? Math.max(0, Math.min(eggheadBoss.hp, Math.round(opts.remoteHp)))
      : Math.max(0, eggheadBoss.hp - dmg);
    eggheadBoss.hitFlash = 0.25;
    bus.emit('egghead:hit', {
      bossId: eggheadBoss.bossId,
      hp: eggheadBoss.hp,
      maxHp: eggheadBoss.maxHp,
      damage: dmg,
      reason,
      by: opts.by || null,
    });
    if (eggheadBoss.hp <= 0) {
      eggheadBoss.phase = 'defeat';
      eggheadBoss.t = 0;
      eggheadBossVisual.shockwaveRing.visible = false;
      eggheadBossVisual.shockwaveRing2.visible = false;
      eggheadBossVisual.reticleGroup.visible = false;
      clearBossOrbs();
      emitBossState({ lastHitReason: reason, lastDamage: dmg, lastHitBy: opts.by || null });
    } else {
      emitBossState({ lastHitReason: reason, lastDamage: dmg, lastHitBy: opts.by || null });
    }
    if (!opts.fromRemote) {
      bus.emit('egghead:coopSync', {
        kind: eggheadBoss.hp <= 0 ? 'defeat' : 'hit',
        bossId: eggheadBoss.bossId,
        seals: defeatedSealsMask,
        x: eggheadBoss.arenaX,
        z: eggheadBoss.arenaZ,
        hp: eggheadBoss.hp,
        maxHp: eggheadBoss.maxHp,
        dmg,
        reason,
        dizzy: reason === 'spray',
      });
    }
    return true;
  }

  function summonEggheadBoss(ax, az, opts = {}) {
    const resolvedId =
      sanitizeEggheadBossId(opts.bossId) ||
      (opts.zoneId ? EGGHEAD_BY_ZONE[opts.zoneId]?.id : null) ||
      resolveNearestEggheadId(ax, az);

    if (eggheadBoss.active) {
      if (opts.forced) {
        finishBossEncounter(false, { silent: true });
      } else {
        return;
      }
    }

    const def = EGGHEAD_BY_ID[resolvedId] || EGGHEAD_BY_ID.BOOKHEAD;
    const arenaX = opts.fromRemote && Number.isFinite(ax) ? ax : def.arenaX;
    const arenaZ = opts.fromRemote && Number.isFinite(az) ? az : def.arenaZ;
    const peerBonus = def.isFinal
      ? Math.min(8, activePeers.size) * 85
      : Math.min(4, activePeers.size) * 45;
    const coopMaxHp =
      Number.isFinite(opts.maxHp) && opts.maxHp >= 100
        ? Math.round(opts.maxHp)
        : def.baseHp + peerBonus;
    const startHp = Number.isFinite(opts.hp)
      ? Math.max(1, Math.min(coopMaxHp, Math.round(opts.hp)))
      : coopMaxHp;

    eggheadBoss.active = true;
    eggheadBoss.bossId = def.id;
    eggheadBoss.phase = 'rise';
    eggheadBoss.t = 0;
    eggheadBoss.hp = startHp;
    eggheadBoss.maxHp = coopMaxHp;
    eggheadBoss.arenaX = arenaX;
    eggheadBoss.arenaZ = arenaZ;
    eggheadBoss.arenaRadius = def.arenaRadius;
    eggheadBoss.x = arenaX;
    eggheadBoss.z = arenaZ;
    eggheadBoss.yaw = lastPlayer.valid ? Math.atan2(lastPlayer.x - arenaX, lastPlayer.z - arenaZ) : def.yaw;
    eggheadBoss.bellCooldown = 0;
    eggheadBoss.sprayCooldown = 0;
    eggheadBoss.farTimer = 0;
    eggheadBoss.attackIndex = 0;
    eggheadBoss.hitFlash = 0;
    eggheadBoss.gazeBurstLeft = 0;
    eggheadBoss.dashChainLeft = 0;
    eggheadBoss.localContributed = !opts.fromRemote;
    eggheadBoss.rewardedDefeat = false;

    eggheadBossVisual.setVariant(def.id);
    clearBossOrbs();
    eggheadBossVisual.shockwaveRing.visible = false;
    eggheadBossVisual.shockwaveRing2.visible = false;
    eggheadBossVisual.reticleGroup.visible = false;
    eggheadBossVisual.group.scale.set(1, 1, 1);
    eggheadBossVisual.group.rotation.set(0, eggheadBoss.yaw, 0);
    eggheadBossVisual.glow.visible = true;
    eggheadBossVisual.group.visible = true;

    if (def.isFinal) {
      bus.emit('gps:pin', {
        id: 'final_egghead_raid',
        name: '⚡ FINAL SERVER EGGHEAD (MAIN QUAD)',
        x: def.arenaX,
        z: def.arenaZ,
      });
    }

    emitBossState();
    if (!opts.fromRemote) {
      bus.emit('egghead:coopSync', {
        kind: def.isFinal ? 'finalAwaken' : 'awaken',
        bossId: def.id,
        seals: defeatedSealsMask,
        x: arenaX,
        z: arenaZ,
        hp: startHp,
        maxHp: coopMaxHp,
      });
      if (def.isFinal) {
        bus.emit('toast', {
          text: '⚡ ALL 5 EGGHEADS DEFEATED! OMEGA EGGHEAD HAS RISEN AT THE MAIN QUAD — ENTIRE SERVER, ATTACK!',
          tone: 'bad',
        });
      } else {
        bus.emit('toast', {
          text:
            def.id === 'SEE_NO_EVIL'
              ? `🙈🙉 ${def.bossTitle}! NO EARS (Bell Immune!) — Land Tricks (1.25× DMG), Orbs & Spray (Q)!`
              : `👁️ ${def.bossTitle} AWAKENED! Land Tricks, Grab Golden Orbs, Ring Bell (H) or Spray (Q)!`,
          tone: 'bad',
        });
      }
    }
  }

  function updateEggheadBoss(dt) {
    if (!eggheadBoss.active && pendingFinalTimer > 0) {
      pendingFinalTimer = Math.max(0, pendingFinalTimer - dt);
      if (pendingFinalTimer <= 0) {
        const finalDef = EGGHEAD_BY_ID.FINAL_OMEGA;
        summonEggheadBoss(finalDef.arenaX, finalDef.arenaZ, { bossId: 'FINAL_OMEGA' });
      }
      return;
    }

    const b = eggheadBoss;
    if (!b.active) return;

    const def = EGGHEAD_BY_ID[b.bossId] || EGGHEAD_BY_ID.BOOKHEAD;
    const isFinal = Boolean(def.isFinal);

    b.t += dt;
    b.bellCooldown = Math.max(0, b.bellCooldown - dt);
    b.sprayCooldown = Math.max(0, b.sprayCooldown - dt);
    b.hitFlash = Math.max(0, b.hitFlash - dt);

    if (lastPlayer.valid && Math.hypot(lastPlayer.x - b.x, lastPlayer.z - b.z) <= 65) {
      b.localContributed = true;
    }

    // Despawn guardian bosses if all local & remote players leave for 15s (Server Final Boss stays active until defeated!)
    if (b.phase !== 'defeat' && !isFinal) {
      const localNear = lastPlayer.valid && Math.hypot(lastPlayer.x - b.x, lastPlayer.z - b.z) <= 95;
      let peerNear = false;
      for (const peer of activePeers.values()) {
        if (Math.hypot(peer.x - b.x, peer.z - b.z) <= 95) {
          peerNear = true;
          break;
        }
      }
      if (!localNear && !peerNear) {
        b.farTimer += dt;
        if (b.farTimer >= 15) {
          finishBossEncounter(false);
          bus.emit('toast', { text: `${def.shortName} slumbers back beneath Davis...`, tone: 'info' });
          return;
        }
      } else {
        b.farTimer = 0;
      }
    }

    // Update active Golden Scantron Relic Orbs & check touch damage
    for (const orb of eggheadBossVisual.orbs) {
      if (!orb.active) continue;
      const ogY = safeGroundY(terrain, orb.x, orb.z);
      orb.group.position.set(orb.x, ogY, orb.z);
      orb.crystal.rotation.y += dt * 2.8;
      orb.crystal.rotation.x += dt * 1.4;
      orb.crystal.position.y = 1.15 + Math.sin(animT * 3.6 + orb.bobPhase) * 0.24;
      const pulse = 1 + Math.sin(animT * 4.5 + orb.bobPhase) * 0.12;
      orb.aura.scale.set(pulse, pulse, 1);

      if (
        b.phase !== 'rise' &&
        b.phase !== 'defeat' &&
        lastPlayer.valid &&
        Math.hypot(lastPlayer.x - orb.x, lastPlayer.z - orb.z) < 2.9
      ) {
        orb.active = false;
        orb.group.visible = false;
        const orbDmg = isFinal ? 24 : 20;
        damageBoss(orbDmg, 'orb');
        bus.emit('stunt:trick', {
          title: '📘 4.0 SCANTRON ORB STRIKE!',
          subtitle: `-${orbDmg} Boss HP!`,
          points: 250,
          tone: 'gold',
          fromBoss: true,
        });
        if (!b.active || b.phase === 'defeat') break;
      }
    }

    let sink = 0;
    let extraY = 0;
    let tiltX = 0;
    let tiltZ = 0;
    let bossScale = 1;

    if (b.phase === 'rise') {
      const p = Math.min(1, b.t / 1.9);
      sink = (1 - p) * (isFinal ? 16 : 11);
      if (lastPlayer.valid) {
        b.yaw = lerpAngle(b.yaw, Math.atan2(lastPlayer.x - b.x, lastPlayer.z - b.z), Math.min(1, dt * 4));
      }
      if (b.t >= 1.9) {
        b.phase = 'hover';
        b.t = 0;
        emitBossState();
      }
    } else if (b.phase === 'hover') {
      extraY = 0.45 + Math.sin(animT * 2.8) * 0.32;
      b.x = THREE.MathUtils.lerp(b.x, b.arenaX, Math.min(1, dt * 2.4));
      b.z = THREE.MathUtils.lerp(b.z, b.arenaZ, Math.min(1, dt * 2.4));
      if (lastPlayer.valid) {
        b.yaw = lerpAngle(b.yaw, Math.atan2(lastPlayer.x - b.x, lastPlayer.z - b.z), Math.min(1, dt * 5));
      }
      if (b.t >= (isFinal ? 1.55 : 1.95)) {
        const hpRatio = b.hp / Math.max(1, b.maxHp);
        /** @type {Array<'slam'|'gaze'|'dash'>} */
        let pool;
        if (isFinal) {
          pool = ['slam', 'gaze', 'dash'];
        } else if (b.bossId === 'STARGAZER') {
          pool = hpRatio <= 0.48 ? ['gaze', 'slam', 'dash'] : ['gaze', 'slam', 'gaze'];
        } else if (b.bossId === 'YIN_YANG') {
          pool = hpRatio <= 0.58 ? ['dash', 'gaze', 'slam'] : ['dash', 'slam', 'dash'];
        } else {
          pool = ['slam'];
          if (hpRatio <= 0.8) pool.push('gaze');
          if (hpRatio <= 0.52) pool.push('dash');
        }
        const nextAttack = pool[b.attackIndex % pool.length];
        b.attackIndex = (b.attackIndex + 1) % pool.length;

        b.phase = nextAttack;
        b.t = 0;
        if (nextAttack === 'slam') {
          b.slamWaveActive = false;
          b.slamRadius = 1.8;
          b.slamHitPlayer = false;
          b.slamDodgedPlayer = false;
          b.slamWave2Active = false;
          b.slamRadius2 = 1.8;
          b.slam2HitPlayer = false;
          b.slam2DodgedPlayer = false;
        } else if (nextAttack === 'gaze') {
          b.gazeX = lastPlayer.valid ? lastPlayer.x : b.x;
          b.gazeZ = lastPlayer.valid ? lastPlayer.z : b.z;
          b.gazePopped = false;
          b.gazeBurstLeft = (b.bossId === 'STARGAZER' || isFinal) ? 3 : 1;
        } else if (nextAttack === 'dash') {
          b.dashTargetX = lastPlayer.valid ? lastPlayer.x : b.x;
          b.dashTargetZ = lastPlayer.valid ? lastPlayer.z : b.z + 10;
          b.dashLocked = false;
          b.dashHitPlayer = false;
          b.dashChainLeft = (b.bossId === 'YIN_YANG' || isFinal) ? 2 : 1;
        }
        emitBossState();
      }
    } else if (b.phase === 'slam') {
      const hasDoubleWave = b.bossId === 'BOOKHEAD' || isFinal;
      const waveSpeed = b.bossId === 'EYE_ON_MRAK' || isFinal ? 20.5 : 16.5;
      const waveDur = hasDoubleWave ? 2.1 : 1.6;
      if (b.t < 1.15) {
        extraY = Math.sin((b.t / 1.15) * Math.PI * 0.5) * (b.bossId === 'EYE_ON_MRAK' ? 4.4 : 3.2);
        const rgY = safeGroundY(terrain, b.x, b.z);
        eggheadBossVisual.reticleGroup.visible = true;
        eggheadBossVisual.reticleGroup.position.set(b.x, rgY + 0.1, b.z);
        eggheadBossVisual.reticleGroup.scale.set(3.8, 1, 3.8);
        eggheadBossVisual.reticleDiscMat.opacity = 0.18 + Math.sin(b.t * 14) * 0.08;
        eggheadBossVisual.shockwaveRing.visible = false;
        eggheadBossVisual.shockwaveRing2.visible = false;
      } else {
        if (!b.slamWaveActive) {
          b.slamWaveActive = true;
          b.slamRadius = 1.8;
          eggheadBossVisual.reticleGroup.visible = false;
          eggheadBossVisual.shockwaveRing.visible = true;
          spawnBossOrbs(isFinal ? 4 : 3, 4, 9, 15);
        }
        const waveT = b.t - 1.15;
        b.slamRadius = 1.8 + waveT * waveSpeed;
        const ringG = safeGroundY(terrain, b.x, b.z);
        eggheadBossVisual.shockwaveRing.position.set(b.x, ringG + 0.24, b.z);
        eggheadBossVisual.shockwaveRing.scale.set(b.slamRadius, b.slamRadius, 1.3);
        eggheadBossVisual.shockwaveMat.opacity = Math.max(0.18, 0.92 - (waveT / waveDur) * 0.55);

        if (b.bossId === 'EYE_ON_MRAK') {
          extraY = Math.abs(Math.sin(waveT * 8.5)) * 1.9;
        }

        if (hasDoubleWave && waveT >= 0.52) {
          if (!b.slamWave2Active) {
            b.slamWave2Active = true;
            eggheadBossVisual.shockwaveRing2.visible = true;
          }
          const waveT2 = waveT - 0.52;
          b.slamRadius2 = 1.8 + waveT2 * waveSpeed;
          eggheadBossVisual.shockwaveRing2.position.set(b.x, ringG + 0.28, b.z);
          eggheadBossVisual.shockwaveRing2.scale.set(b.slamRadius2, b.slamRadius2, 1.3);
          eggheadBossVisual.shockwaveMat2.opacity = Math.max(0.18, 0.92 - (waveT2 / (waveDur - 0.45)) * 0.55);
        }

        if (lastPlayer.valid) {
          const dx = lastPlayer.x - b.x;
          const dz = lastPlayer.z - b.z;
          const playerDist = Math.hypot(dx, dz);
          const footClear = lastPlayer.y - safeGroundY(terrain, lastPlayer.x, lastPlayer.z);
          if (Math.abs(playerDist - b.slamRadius) < 1.25) {
            if (footClear >= 0.72) {
              if (!b.slamDodgedPlayer && !b.slamHitPlayer) {
                b.slamDodgedPlayer = true;
                bus.emit('stunt:trick', {
                  title: '👁️ SHOCKWAVE BUNNY-HOP!',
                  subtitle: `Leapt over ${def.shortName}'s Wave!`,
                  points: 300,
                  tone: 'cyan',
                  fromBoss: true,
                });
              }
            } else if (!b.slamHitPlayer && !b.slamDodgedPlayer) {
              b.slamHitPlayer = true;
              const len = playerDist || 1;
              bus.emit('player:knockback', {
                dirX: dx / len,
                dirZ: dz / len,
                force: 18,
                lift: 7.5,
                duration: 0.75,
                message: `${def.shortName} Shockwave! Bunny-hop (Space) over expanding rings! 💥`,
              });
            }
          }
          if (b.slamWave2Active && Math.abs(playerDist - b.slamRadius2) < 1.25) {
            if (footClear >= 0.72) {
              if (!b.slam2DodgedPlayer && !b.slam2HitPlayer) {
                b.slam2DodgedPlayer = true;
                bus.emit('stunt:trick', {
                  title: '📘 DOUBLE WAVE CLEAR!',
                  subtitle: 'Clears Bookhead Aftershock!',
                  points: 350,
                  tone: 'gold',
                  fromBoss: true,
                });
              }
            } else if (!b.slam2HitPlayer && !b.slam2DodgedPlayer) {
              b.slam2HitPlayer = true;
              const len = playerDist || 1;
              bus.emit('player:knockback', {
                dirX: dx / len,
                dirZ: dz / len,
                force: 18,
                lift: 7.5,
                duration: 0.75,
                message: 'Second Textbook Shockwave clipped you! Double bunny-hop (Space)! 📚💥',
              });
            }
          }
        }

        if (waveT >= waveDur) {
          eggheadBossVisual.shockwaveRing.visible = false;
          eggheadBossVisual.shockwaveRing2.visible = false;
          b.phase = 'dizzy';
          b.t = 0;
          b.dizzyDur = isFinal ? 3.5 : 3.2;
          emitBossState();
        }
      }
    } else if (b.phase === 'gaze') {
      const isBurst = b.bossId === 'STARGAZER' || isFinal;
      const lockTime = isBurst ? 0.95 : (b.bossId === 'EYE_ON_MRAK' ? 1.55 : 2.25);
      const fireTime = isBurst ? 1.25 : (b.bossId === 'EYE_ON_MRAK' ? 1.95 : 2.75);
      if (b.t < lockTime && lastPlayer.valid) {
        const trackAlpha = Math.min(1, dt * (isBurst ? 5.5 : 3.8));
        b.gazeX = THREE.MathUtils.lerp(b.gazeX, lastPlayer.x + playerVelX * 0.25, trackAlpha);
        b.gazeZ = THREE.MathUtils.lerp(b.gazeZ, lastPlayer.z + playerVelZ * 0.25, trackAlpha);
      }
      b.yaw = lerpAngle(b.yaw, Math.atan2(b.gazeX - b.x, b.gazeZ - b.z), Math.min(1, dt * 8));
      const rgY = safeGroundY(terrain, b.gazeX, b.gazeZ);
      eggheadBossVisual.reticleGroup.visible = true;
      eggheadBossVisual.reticleGroup.position.set(b.gazeX, rgY + 0.1, b.gazeZ);
      eggheadBossVisual.reticleGroup.scale.set(4.3, 1, 4.3);
      const locked = b.t >= lockTime;
      eggheadBossVisual.reticleDiscMat.opacity = locked ? 0.45 + Math.sin(b.t * 28) * 0.14 : 0.24;
      eggheadBossVisual.reticleRimMat.opacity = locked ? 1.0 : 0.75;

      if (b.t >= fireTime && !b.gazePopped) {
        b.gazePopped = true;
        if (lastPlayer.valid) {
          const dx = lastPlayer.x - b.gazeX;
          const dz = lastPlayer.z - b.gazeZ;
          const dist = Math.hypot(dx, dz);
          if (dist <= 4.3) {
            const len = dist || 1;
            bus.emit('player:knockback', {
              dirX: dx / len,
              dirZ: dz / len,
              force: 16,
              lift: 7.0,
              duration: 0.7,
              message: `${def.shortName} Starfall Gaze blasted you! Keep weaving! 👁️💥`,
            });
          }
        }
        b.gazeBurstLeft = Math.max(0, b.gazeBurstLeft - 1);
        if (b.gazeBurstLeft > 0 && lastPlayer.valid) {
          b.t = 0;
          b.gazePopped = false;
          b.gazeX = lastPlayer.x + playerVelX * 0.22;
          b.gazeZ = lastPlayer.z + playerVelZ * 0.22;
        } else {
          eggheadBossVisual.reticleGroup.visible = false;
          spawnBossOrbs(isFinal ? 4 : 2, 4, 9, 15);
          b.phase = 'hover';
          b.t = 0;
          emitBossState();
        }
      }
    } else if (b.phase === 'dash') {
      const rushSpeed = (b.bossId === 'YIN_YANG' || isFinal) ? 25 : 21;
      const rushWindup = 0.85;
      const rushEnd = 2.05;
      if (b.t < rushWindup) {
        if (!b.dashLocked && b.t >= 0.42 && lastPlayer.valid) {
          b.dashTargetX = lastPlayer.x;
          b.dashTargetZ = lastPlayer.z;
          b.dashLocked = true;
        } else if (!b.dashLocked && lastPlayer.valid) {
          b.dashTargetX = lastPlayer.x;
          b.dashTargetZ = lastPlayer.z;
        }
        const dx = b.dashTargetX - b.x;
        const dz = b.dashTargetZ - b.z;
        const len = Math.hypot(dx, dz) || 1;
        b.dashDirX = dx / len;
        b.dashDirZ = dz / len;
        b.yaw = lerpAngle(b.yaw, Math.atan2(b.dashDirX, b.dashDirZ), Math.min(1, dt * 10));
        tiltX = -0.16;

        const rx = b.x + b.dashDirX * Math.min(len, 18);
        const rz = b.z + b.dashDirZ * Math.min(len, 18);
        const rgY = safeGroundY(terrain, rx, rz);
        eggheadBossVisual.reticleGroup.visible = true;
        eggheadBossVisual.reticleGroup.position.set(rx, rgY + 0.1, rz);
        eggheadBossVisual.reticleGroup.scale.set(5.0, 1, 5.0);
        eggheadBossVisual.reticleDiscMat.opacity = 0.25 + Math.sin(b.t * 18) * 0.1;
      } else if (b.t < rushEnd) {
        eggheadBossVisual.reticleGroup.visible = false;
        const nextX = b.x + b.dashDirX * rushSpeed * dt;
        const nextZ = b.z + b.dashDirZ * rushSpeed * dt;
        if (Math.hypot(nextX - b.arenaX, nextZ - b.arenaZ) <= b.arenaRadius + 3) {
          b.x = nextX;
          b.z = nextZ;
        }
        tiltX = 0.24;
        if (lastPlayer.valid && !b.dashHitPlayer) {
          const dx = lastPlayer.x - b.x;
          const dz = lastPlayer.z - b.z;
          const dist = Math.hypot(dx, dz);
          if (dist < (isFinal ? 6.2 : 5.0)) {
            b.dashHitPlayer = true;
            const len = dist || 1;
            bus.emit('player:knockback', {
              dirX: dx / len || b.dashDirX,
              dirZ: dz / len || b.dashDirZ,
              force: 22,
              lift: 8.5,
              duration: 0.85,
              message: `${def.shortName} Whirlwind Charge! Side-step the Egghead rush! 🥚💥`,
            });
          }
        }
      } else {
        b.dashChainLeft = Math.max(0, b.dashChainLeft - 1);
        if (b.dashChainLeft > 0) {
          b.t = 0;
          b.dashLocked = false;
          b.dashHitPlayer = false;
          b.dashTargetX = lastPlayer.valid ? lastPlayer.x : b.arenaX;
          b.dashTargetZ = lastPlayer.valid ? lastPlayer.z : b.arenaZ;
        } else {
          spawnBossOrbs(isFinal ? 4 : 3, 4, 9, 15);
          b.phase = 'dizzy';
          b.t = 0;
          b.dizzyDur = 3.0;
          emitBossState();
        }
      }
    } else if (b.phase === 'dizzy') {
      tiltX = Math.sin(animT * 7.5) * 0.18;
      tiltZ = Math.cos(animT * 6.5) * 0.22;
      if (b.t >= b.dizzyDur) {
        b.phase = 'hover';
        b.t = 0;
        emitBossState();
      }
    } else if (b.phase === 'defeat') {
      const p = Math.min(1, b.t / 2.0);
      b.yaw += dt * 12;
      extraY = p * (isFinal ? 12.0 : 8.0);
      bossScale = Math.max(0.02, 1 - p * 0.96);
      if (b.t >= 2.0) {
        const gY = safeGroundY(terrain, b.x, b.z);
        spawnConfetti(b.x, gY + 6, b.z, isFinal ? 220 : 120);
        const nearby = lastPlayer.valid && Math.hypot(lastPlayer.x - b.x, lastPlayer.z - b.z) <= 90;
        if (isFinal) {
          bus.emit('gps:pin', undefined);
          setSealsMask(0);
          if (!b.rewardedDefeat) {
            b.rewardedDefeat = true;
            bus.emit('egghead:defeated', {
              x: b.x,
              z: b.z,
              bossId: 'FINAL_OMEGA',
              bossName: def.bossTitle,
              isFinal: true,
              sealsCount: 5,
              rewardCash: 10000,
              rewardSpins: 15,
              rewardXp: 4000,
            });
          }
        } else {
          const nextMask = defeatedSealsMask | def.bit;
          setSealsMask(nextMask);
          const sealsCount = countDefeatedSeals(nextMask);
          if (!b.rewardedDefeat && (b.localContributed || nearby)) {
            b.rewardedDefeat = true;
            bus.emit('egghead:defeated', {
              x: b.x,
              z: b.z,
              bossId: b.bossId,
              bossName: def.fullName,
              isFinal: false,
              sealsCount,
              rewardCash: 2500,
              rewardSpins: 5,
              rewardXp: 1200,
            });
          }
          if (nextMask === ALL_SEALS_MASK) {
            pendingFinalTimer = 3.2;
            bus.emit('toast', {
              text: '⚡ ALL 5 EGGHEAD SEALS SHATTERED! The Main Quad is splitting open for the FINAL SERVER EXAM...',
              tone: 'bad',
            });
          } else {
            bus.emit('toast', {
              text: `👁️ Seal Broken (${sealsCount}/5): ${def.shortName}! ${5 - sealsCount} unique Egghead${5 - sealsCount === 1 ? '' : 's'} remain for the Final Server Boss!`,
              tone: 'good',
            });
          }
        }
        finishBossEncounter(true);
        return;
      }
    }

    eggheadBossVisual.animateVariant(animT, dt, b.phase === 'dizzy', b.hitFlash);

    const gY = safeGroundY(terrain, b.x, b.z);
    eggheadBossVisual.group.position.set(b.x, gY - sink + extraY, b.z);
    eggheadBossVisual.group.rotation.set(tiltX, b.yaw, tiltZ);
    eggheadBossVisual.group.scale.set(bossScale, bossScale, bossScale);
  }

  if (bus && typeof bus.on === 'function') {
    unsubs.push(bus.on('cops:update', (detail) => {
      syncCops(detail?.cops);
    }));
    unsubs.push(bus.on('heat:change', (detail) => {
      if (Number.isFinite(detail?.stars)) {
        currentHeatStars = detail.stars;
        if (currentHeatStars < 4) clearRoadblocks();
      }
    }));
    unsubs.push(bus.on('heist:state', (detail) => {
      isPlayerBusted = detail?.phase === 'BUSTED';
      if (isPlayerBusted) clearRoadblocks();
    }));
    unsubs.push(bus.on('net:peers', (detail) => {
      syncPeers(detail?.peers ?? detail);
    }));
    unsubs.push(bus.on('player:move', (detail) => {
      if (detail && Number.isFinite(detail.x) && Number.isFinite(detail.z)) {
        if (lastPlayer.valid) {
          const dvx = detail.x - lastPlayer.x;
          const dvz = detail.z - lastPlayer.z;
          if (Math.hypot(dvx, dvz) > 0.05) {
            playerVelX = dvx * 30;
            playerVelZ = dvz * 30;
          }
        }
        lastPlayer.x = detail.x;
        lastPlayer.y = Number.isFinite(detail.y) ? detail.y : safeGroundY(terrain, detail.x, detail.z);
        lastPlayer.z = detail.z;
        lastPlayer.valid = true;
      }
    }));
    const onJackpotCelebration = () => {
      const sy = safeGroundY(terrain, siloPos.x, siloPos.z);
      spawnConfetti(siloPos.x, sy + 3.5, siloPos.z + 3, 90);
      if (lastPlayer.valid) {
        spawnConfetti(lastPlayer.x, lastPlayer.y + 2.5, lastPlayer.z, 90);
      }
    };
    unsubs.push(bus.on('jackpot:won', onJackpotCelebration));
    unsubs.push(bus.on('cow:guardian', (detail) => {
      const px = Number.isFinite(detail?.x) ? detail.x : lastPlayer.x;
      const pz = Number.isFinite(detail?.z) ? detail.z : lastPlayer.z;
      summonEnforcer(px, pz);
    }));
    unsubs.push(bus.on('jackpot:remoteWon', onJackpotCelebration));
    unsubs.push(bus.on('egghead:requestProgress', () => {
      emitSealProgress();
    }));
    if (defeatedSealsMask > 0) emitSealProgress();
    unsubs.push(bus.on('stunt:remoteHighScore', (detail) => {
      const peer = detail?.peerId ? activePeers.get(detail.peerId) : null;
      if (peer) {
        spawnConfetti(peer.x, peer.y + 2.2, peer.z, 36);
      }
    }));
    unsubs.push(bus.on('egghead:remoteSync', (detail) => {
      if (!detail || !detail.kind) return;
      if (Number.isFinite(detail.seals)) {
        const merged = eggheadBoss.bossId === 'FINAL_OMEGA'
          ? 0
          : (defeatedSealsMask | Math.max(0, Math.min(ALL_SEALS_MASK, Math.round(detail.seals))));
        if (merged !== defeatedSealsMask) setSealsMask(merged);
      }
      const remoteBossId = sanitizeEggheadBossId(detail.bossId);
      if (detail.kind === 'awaken' || detail.kind === 'finalAwaken' || detail.kind === 'state') {
        if (!eggheadBoss.active && (detail.hp ?? 0) > 0) {
          summonEggheadBoss(detail.x, detail.z, {
            fromRemote: true,
            bossId: remoteBossId || (detail.kind === 'finalAwaken' ? 'FINAL_OMEGA' : undefined),
            hp: detail.hp,
            maxHp: detail.maxHp,
          });
          if (detail.kind === 'finalAwaken') {
            bus.emit('toast', {
              text: '⚡ SERVER FINAL BOSS RISEN! All 5 Eggheads defeated — rush the Main Quad Compass Circle!',
              tone: 'bad',
            });
          } else if (detail.kind === 'awaken') {
            const def = EGGHEAD_BY_ID[remoteBossId || 'BOOKHEAD'];
            bus.emit('toast', {
              text: `👁️ ${detail.by || 'An Aggie'} awakened ${def.fullName}! Team up at Davis!`,
              tone: 'bad',
            });
          }
        } else if (eggheadBoss.active) {
          if (remoteBossId && remoteBossId !== eggheadBoss.bossId && detail.kind === 'finalAwaken') {
            finishBossEncounter(false, { silent: true });
            summonEggheadBoss(detail.x, detail.z, {
              fromRemote: true,
              bossId: 'FINAL_OMEGA',
              hp: detail.hp,
              maxHp: detail.maxHp,
            });
            return;
          }
          eggheadBoss.maxHp = Math.max(eggheadBoss.maxHp, detail.maxHp || 100);
          if (Number.isFinite(detail.hp)) {
            eggheadBoss.hp = Math.max(0, Math.min(eggheadBoss.hp, Math.round(detail.hp)));
          }
          emitBossState();
        }
      } else if (detail.kind === 'hit') {
        if (!eggheadBoss.active && (detail.hp ?? 0) > 0) {
          const restoredHp = Math.min(detail.maxHp || 100, (detail.hp || 0) + (detail.dmg || 0));
          summonEggheadBoss(detail.x, detail.z, {
            fromRemote: true,
            bossId: remoteBossId || undefined,
            hp: restoredHp,
            maxHp: detail.maxHp || 100,
          });
          eggheadBoss.phase = 'hover';
        }
        damageBoss(detail.dmg || 10, detail.reason || 'trick', {
          fromRemote: true,
          remoteHp: detail.hp,
          maxHp: detail.maxHp,
          by: detail.by,
        });
        if (detail.dizzy && eggheadBoss.active && eggheadBoss.phase !== 'defeat') {
          eggheadBoss.phase = 'dizzy';
          eggheadBoss.t = 0;
          eggheadBoss.dizzyDur = 2.6;
          eggheadBossVisual.shockwaveRing.visible = false;
          eggheadBossVisual.shockwaveRing2.visible = false;
          eggheadBossVisual.reticleGroup.visible = false;
          emitBossState({ lastHitReason: 'spray', lastHitBy: detail.by || null });
          bus.emit('toast', {
            text: `🌶️ ${detail.by || 'Teammate'} stunned the Egghead! 2× Co-op Trick Damage!`,
            tone: 'good',
          });
        }
      } else if (detail.kind === 'defeat') {
        if (eggheadBoss.active && eggheadBoss.phase !== 'defeat') {
          eggheadBoss.hp = 0;
          eggheadBoss.phase = 'defeat';
          eggheadBoss.t = 0;
          eggheadBossVisual.shockwaveRing.visible = false;
          eggheadBossVisual.shockwaveRing2.visible = false;
          eggheadBossVisual.reticleGroup.visible = false;
          clearBossOrbs();
          emitBossState({ lastHitReason: detail.reason || 'trick', lastHitBy: detail.by || null });
        }
      }
    }));
    unsubs.push(bus.on('egghead:awaken', (detail) => {
      const ax = Number.isFinite(detail?.x) ? detail.x : lastPlayer.x;
      const az = Number.isFinite(detail?.z) ? detail.z : lastPlayer.z;
      const resolvedTokenId = resolveEggheadToken(detail?.bossKey);
      const bossId = sanitizeEggheadBossId(detail?.bossId) || resolvedTokenId;
      summonEggheadBoss(ax, az, {
        zoneId: detail?.zoneId,
        bossId: bossId || undefined,
        forced: Boolean(detail?.forced),
      });
    }));
    unsubs.push(bus.on('stunt:trick', (detail) => {
      if (detail?.fromBoss) return;
      if (!eggheadBoss.active || eggheadBoss.phase === 'rise' || eggheadBoss.phase === 'defeat') return;
      if (!lastPlayer.valid || Math.hypot(lastPlayer.x - eggheadBoss.x, lastPlayer.z - eggheadBoss.z) > 42) return;
      const pts = Number(detail?.points) || 0;
      if (pts < 80) return;
      const earlessMult = eggheadBoss.bossId === 'SEE_NO_EVIL' ? 1.25 : 1.0;
      const dmg = Math.round(
        Math.min(34, Math.max(12, pts / 18)) * (eggheadBoss.phase === 'dizzy' ? 2 : 1) * earlessMult,
      );
      damageBoss(dmg, 'trick');
    }));
    unsubs.push(bus.on('player:bell', (detail) => {
      if (!eggheadBoss.active || eggheadBoss.phase === 'rise' || eggheadBoss.phase === 'defeat') return;
      if (eggheadBoss.bellCooldown > 0) return;
      const px = Number.isFinite(detail?.x) ? detail.x : lastPlayer.x;
      const pz = Number.isFinite(detail?.z) ? detail.z : lastPlayer.z;
      if ((!Number.isFinite(detail?.x) && !lastPlayer.valid) || Math.hypot(px - eggheadBoss.x, pz - eggheadBoss.z) > 18) {
        return;
      }
      eggheadBoss.bellCooldown = 1.4;
      if (eggheadBoss.bossId === 'SEE_NO_EVIL') {
        bus.emit('toast', {
          text: '🙈🙉 THEY HAVE NO EARS! Bike Bell has no effect — land Tricks (1.25× DMG), grab Orbs or Spray (Q)!',
          tone: 'info',
        });
        return;
      }
      damageBoss(10, 'bell');
    }));
    unsubs.push(bus.on('input:spray', () => {
      if (currentHeatStars >= 4 && lastPlayer.valid) {
        for (const rb of roadblocks) {
          if (rb.active && Math.hypot(rb.x - lastPlayer.x, rb.z - lastPlayer.z) <= 12) {
            rb.stunTimer = 5.0;
          }
        }
      }
      if (!eggheadBoss.active || eggheadBoss.phase === 'rise' || eggheadBoss.phase === 'defeat') return;
      if (eggheadBoss.sprayCooldown > 0) return;
      if (!lastPlayer.valid || Math.hypot(lastPlayer.x - eggheadBoss.x, lastPlayer.z - eggheadBoss.z) > 16) return;
      eggheadBoss.sprayCooldown = 3.0;
      damageBoss(18, 'spray');
      if (eggheadBoss.active && eggheadBoss.phase !== 'defeat') {
        eggheadBoss.phase = 'dizzy';
        eggheadBoss.t = 0;
        eggheadBoss.dizzyDur = 2.6;
        eggheadBossVisual.shockwaveRing.visible = false;
        eggheadBossVisual.shockwaveRing2.visible = false;
        eggheadBossVisual.reticleGroup.visible = false;
        emitBossState({ lastHitReason: 'spray' });
        bus.emit('toast', {
          text: '🌶️ Ghost-Pepper Spray stunned the Egghead! 2× Trick Damage!',
          tone: 'good',
        });
      }
    }));
  }

  // =========================================================================
  // FRAME UPDATE
  // =========================================================================
  let animT = 0;

  function update(dt) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
    animT += safeDt;
    const posLerp = Math.min(1, safeDt * 12);
    const yawLerp = Math.min(1, safeDt * 10);
    if (spotlightEmitCooldown > 0) spotlightEmitCooldown = Math.max(0, spotlightEmitCooldown - safeDt);

    const playerHidden = lastPlayer.valid && HIDE_ZONES.some((h) => Math.hypot(lastPlayer.x - h.x, lastPlayer.z - h.z) <= h.radius);
    let anySpotlightLocked = false;
    let lockedSource = '';

    // 1. Update Cops & 4★–5★ Spotlight Beams
    for (const entry of activeCops.values()) {
      entry.x = THREE.MathUtils.lerp(entry.x, entry.targetX, posLerp);
      entry.z = THREE.MathUtils.lerp(entry.z, entry.targetZ, posLerp);
      entry.yaw = lerpAngle(entry.yaw, entry.targetYaw, yawLerp);

      const gY = safeGroundY(terrain, entry.x, entry.z);
      const isChopper = entry.visual.type === 'CHOPPER';
      const y = isChopper ? gY + 22 + Math.sin(animT * 2.5) * 0.45 : gY;

      entry.visual.container.position.set(entry.x, y, entry.z);
      entry.visual.container.rotation.y = entry.yaw;

      let unitLocked = false;
      if (isChopper && entry.visual.spotlightDisc && entry.visual.spotlightCone) {
        const lx = Math.sin(animT * 2.1) * 3.6;
        const lz = -1.6 + Math.cos(animT * 1.7) * 3.6;
        const dropY = y - gY;
        entry.visual.spotlightDisc.position.set(lx, -dropY + 0.12, lz);
        entry.visual.spotlightCone.rotation.z = Math.atan2(lx, dropY - 0.8);
        entry.visual.spotlightCone.rotation.x = Math.atan2(-(lz + 1.6), dropY - 0.8);

        if (currentHeatStars >= 4 && !isPlayerBusted && lastPlayer.valid && !playerHidden) {
          const sinY = Math.sin(entry.yaw);
          const cosY = Math.cos(entry.yaw);
          const spotWorldX = entry.x + lx * cosY + lz * sinY;
          const spotWorldZ = entry.z - lx * sinY + lz * cosY;
          if (Math.hypot(lastPlayer.x - spotWorldX, lastPlayer.z - spotWorldZ) <= 5.8) {
            unitLocked = true;
            anySpotlightLocked = true;
            lockedSource = 'CHOPPER';
          }
        }
      } else if (entry.visual.type === 'PD_CRUISER' && entry.visual.spotlightPivot) {
        const showBeam = currentHeatStars >= 4 && !entry.stunned && !isPlayerBusted;
        entry.visual.spotlightPivot.visible = showBeam;
        if (showBeam) {
          const sweep = Math.sin(animT * 2.4 + (entry.visual.spotlightSweepOffset || 0)) * 0.28;
          entry.visual.spotlightPivot.rotation.y = sweep;
          if (lastPlayer.valid && !playerHidden) {
            const beamYaw = entry.yaw + sweep;
            const spotWorldX = entry.x - Math.sin(beamYaw) * 12.0;
            const spotWorldZ = entry.z - Math.cos(beamYaw) * 12.0;
            if (Math.hypot(lastPlayer.x - spotWorldX, lastPlayer.z - spotWorldZ) <= 4.0) {
              unitLocked = true;
              anySpotlightLocked = true;
              if (!lockedSource) lockedSource = 'PD_CRUISER';
            }
          }
        }
      }

      if (entry.visual.spotlightConeMat && entry.visual.spotlightDiscMat) {
        entry.visual.spotlightConeMat.color.copy(unitLocked ? colSpotAlert : colSpotNormalCone);
        entry.visual.spotlightConeMat.opacity = unitLocked ? 0.24 : 0.14;
        entry.visual.spotlightDiscMat.color.copy(unitLocked ? colSpotAlert : colSpotNormalDisc);
        entry.visual.spotlightDiscMat.opacity = unitLocked ? 0.52 : 0.34;
      }

      // Flashing police beacons & lightbars
      for (const fl of entry.visual.flashers) {
        const on = Math.sin(animT * 14 + fl.offset) > 0;
        fl.mat.emissiveIntensity = on ? fl.onIntensity : fl.offIntensity;
      }

      // Helicopter rotors
      for (const rot of entry.visual.rotors) {
        rot.mesh.rotation[rot.axis] += rot.speed * safeDt;
      }

      // Ghost-pepper stunned wobble + spinning glowing chili ring
      if (entry.stunned) {
        entry.visual.body.rotation.y += 8.5 * safeDt;
        entry.visual.body.rotation.z = Math.sin(animT * 16) * 0.22;
        if (entry.visual.stunHalo) {
          entry.visual.stunHalo.visible = true;
          entry.visual.stunHalo.rotation.y = animT * 6.5;
        }
      } else {
        entry.visual.body.rotation.y = lerpAngle(entry.visual.body.rotation.y, 0, yawLerp);
        entry.visual.body.rotation.z = THREE.MathUtils.lerp(entry.visual.body.rotation.z, 0, yawLerp);
        if (entry.visual.stunHalo) {
          entry.visual.stunHalo.visible = false;
        }
      }
    }

    if (anySpotlightLocked && spotlightEmitCooldown <= 0 && bus && typeof bus.emit === 'function') {
      spotlightEmitCooldown = 0.5;
      bus.emit('pursuit:spotlight', {
        source: lockedSource || 'PD_CRUISER',
        x: lastPlayer.x,
        z: lastPlayer.z,
      });
    }

    updateRoadblocks(safeDt);
    updateEnforcer(safeDt);
    updateEggheadBoss(safeDt);

    // 2. Update Multiplayer Peers (interpolated transforms + live trick & customization animations)
    for (const entry of activePeers.values()) {
      const prevX = entry.x;
      const prevZ = entry.z;
      entry.x = THREE.MathUtils.lerp(entry.x, entry.targetX, posLerp);
      entry.y = THREE.MathUtils.lerp(entry.y, entry.targetY, posLerp);
      entry.z = THREE.MathUtils.lerp(entry.z, entry.targetZ, posLerp);
      entry.yaw = lerpAngle(entry.yaw, entry.targetYaw, yawLerp);
      entry.visual.group.position.set(entry.x, entry.y, entry.z);
      entry.visual.group.rotation.y = entry.yaw;

      if (entry.isBiking) {
        const peerDist = Math.hypot(entry.x - prevX, entry.z - prevZ);
        entry.wheelAngle -= peerDist / 0.34;
        entry.visual.wf.rotation.x = entry.wheelAngle;
        entry.visual.wr.rotation.x = entry.wheelAngle;
      }

      if (entry.air) {
        entry.spin = THREE.MathUtils.lerp(entry.spin, entry.targetSpin, posLerp);
        entry.flip = THREE.MathUtils.lerp(entry.flip, entry.targetFlip, posLerp);
      } else {
        entry.spin = lerpAngle(entry.spin, 0, posLerp);
        entry.flip = lerpAngle(entry.flip, 0, posLerp);
      }
      entry.roll = THREE.MathUtils.lerp(entry.roll, entry.targetRoll, posLerp);
      entry.pitch = THREE.MathUtils.lerp(entry.pitch, entry.targetPitch, posLerp);
      entry.visual.stuntPivot.rotation.set(entry.flip, entry.spin, 0);
      entry.visual.leanPivot.rotation.set(entry.pitch, 0, entry.roll);

      if (entry.trick === 'bar') {
        entry.visual.handlebarGroup.rotation.y = (animT * 18) % (Math.PI * 2);
      } else {
        entry.visual.handlebarGroup.rotation.y = 0;
      }

      if (entry.trick === 'whip') {
        entry.visual.bikeWhipPivot.rotation.y = Math.sin(animT * 15) * 1.45;
      } else if (entry.trick === 'feeble') {
        entry.visual.bikeWhipPivot.rotation.y = 0.24;
      } else {
        entry.visual.bikeWhipPivot.rotation.y = 0;
      }

      if (entry.trick === 'super') {
        entry.visual.character.rotation.x = -1.1;
        entry.visual.character.position.set(0, 0.65, 0.55);
      } else {
        entry.visual.character.rotation.x = entry.isBiking ? -0.14 : 0;
        entry.visual.character.position.set(0, entry.isBiking ? 0.25 : 0, 0);
      }

      if (entry.visual.underglowMesh.visible) {
        if (entry.underglowPrismatic) {
          entry.visual.underglowMat.color.setHSL((animT * 0.35) % 1, 0.95, 0.58);
        }
        entry.visual.underglowMat.opacity = 0.55 + Math.sin(animT * 4.5) * 0.22;
      }
    }

    // 3. Update Confetti Particles
    if (activeConfettiCount > 0) {
      let needsUpload = false;
      for (let i = 0; i < CONFETTI_POOL_SIZE; i++) {
        const p = particles[i];
        if (!p.alive) continue;
        needsUpload = true;
        p.life -= safeDt;
        if (p.life <= 0) {
          p.alive = false;
          activeConfettiCount--;
          cDummy.position.set(0, -9999, 0);
          cDummy.scale.set(0, 0, 0);
          cDummy.updateMatrix();
          confettiInst.setMatrixAt(i, cDummy.matrix);
          continue;
        }
        p.vy -= 9.2 * safeDt; // gravity
        // Flutter air drag
        p.vx *= Math.pow(0.42, safeDt);
        p.vz *= Math.pow(0.42, safeDt);
        p.vy = Math.max(p.vy, -3.2);
        p.x += p.vx * safeDt;
        p.y += p.vy * safeDt;
        p.z += p.vz * safeDt;
        p.rx += p.vrx * safeDt;
        p.ry += p.vry * safeDt;
        p.rz += p.vrz * safeDt;

        const fade = Math.min(1, p.life / 0.5);
        cDummy.position.set(p.x, p.y, p.z);
        cDummy.rotation.set(p.rx, p.ry, p.rz);
        cDummy.scale.set(fade, fade, fade);
        cDummy.updateMatrix();
        confettiInst.setMatrixAt(i, cDummy.matrix);
      }
      if (needsUpload) {
        confettiInst.instanceMatrix.needsUpdate = true;
      }
    }
  }

  function dispose() {
    for (const off of unsubs) off();
    for (const entry of activePeers.values()) {
      entry.visual.dispose();
    }
    activePeers.clear();
    activeCops.clear();
    scene.remove(root);
    for (const g of disposables.geometries) g.dispose();
    for (const m of disposables.materials) m.dispose();
    for (const t of disposables.textures) t.dispose();
  }

  return {
    update,
    spawnConfetti,
    dispose,
  };
}
