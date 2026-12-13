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

function hashString(str) {
  let h = 2166136261;
  const s = String(str || 'peer');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function createWorldEntities(scene, terrain, { bus = DavisBus } = {}) {
  const root = new THREE.Group();
  root.name = 'AggieDynamicEntities';
  scene.add(root);

  /** @type {{ geometries: any[], materials: any[], textures: any[] }} three objects (shimmed as any) */
  const disposables = { geometries: [], materials: [], textures: [] };
  const trackGeo = (g) => { disposables.geometries.push(g); return g; };
  const trackMat = (m) => { disposables.materials.push(m); return m; };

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
      spotlightCone: null,
      spotlightDisc: null,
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
      const coneHeight = 22;
      const coneGeo = trackGeo(new THREE.ConeGeometry(5.6, coneHeight, 20, 1, true));
      coneGeo.translate(0, -coneHeight * 0.5, 0);
      const spotlightCone = new THREE.Mesh(coneGeo, mats.spotlightCone);
      spotlightCone.position.set(0, -0.8, -1.6);
      spotlightCone.renderOrder = 5;
      container.add(spotlightCone);
      meta.spotlightCone = spotlightCone;

      const discGeo = trackGeo(new THREE.CircleGeometry(5.6, 20));
      discGeo.rotateX(-Math.PI / 2);
      const spotlightDisc = new THREE.Mesh(discGeo, mats.spotlightDisc);
      spotlightDisc.position.set(0, -coneHeight + 0.12, -1.6);
      spotlightDisc.renderOrder = 4;
      container.add(spotlightDisc);
      meta.spotlightDisc = spotlightDisc;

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
  const activePeers = new Map(); // id -> peerEntry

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

  function buildPeerVisual(id, name, heatStars) {
    const group = new THREE.Group();
    const shirtHex = peerPalette[hashString(id) % peerPalette.length];
    const shirtMat = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.7 });

    // Aggie walker/rider body (facing -Z)
    const character = new THREE.Group();
    addBox(character, 0.46, 0.72, 0.3, 0, 1.08, 0, shirtMat);
    addBox(character, 0.18, 0.64, 0.2, -0.12, 0.36, 0, mats.navy);
    addBox(character, 0.18, 0.64, 0.2, 0.12, 0.36, 0, mats.navy);
    const head = new THREE.Mesh(headGeo, mats.skin);
    head.position.set(0, 1.66, 0);
    character.add(head);
    addBox(character, 0.34, 0.12, 0.36, 0, 1.84, -0.02, mats.gold); // Aggie cap
    group.add(character);

    // Bike subgroup (toggled by peer.isBiking)
    const bikeGroup = new THREE.Group();
    const wf = new THREE.Mesh(wheelGeo, mats.black);
    wf.position.set(0, 0.34, -0.58);
    const wr = new THREE.Mesh(wheelGeo, mats.black);
    wr.position.set(0, 0.34, 0.58);
    bikeGroup.add(wf, wr);
    addBox(bikeGroup, 0.14, 0.4, 1.35, 0, 0.62, 0, mats.gold);
    addBox(bikeGroup, 0.54, 0.07, 0.07, 0, 1.02, -0.45, mats.steel);
    bikeGroup.visible = false;
    group.add(bikeGroup);

    // Carried stolen golden/red cash register box on back (toggled by carryingRegisterId)
    const regBox = new THREE.Group();
    addBox(regBox, 0.56, 0.36, 0.46, 0, 1.24, 0.42, mats.hotRed);
    addBox(regBox, 0.48, 0.12, 0.48, 0, 1.14, 0.44, mats.gold); // golden cash drawer
    addBox(regBox, 0.2, 0.22, 0.18, 0.12, 1.5, 0.38, mats.black);
    regBox.visible = false;
    group.add(regBox);

    const tag = createNameTagSprite(name, heatStars);
    group.add(tag.sprite);

    root.add(group);
    return {
      group,
      character,
      bikeGroup,
      regBox,
      tag,
      shirtMat,
      dispose() {
        root.remove(group);
        shirtMat.dispose();
        tag.dispose();
      },
    };
  }

  function syncPeers(rawPeers) {
    let list = [];
    if (Array.isArray(rawPeers)) {
      list = rawPeers;
    } else if (rawPeers && typeof rawPeers === 'object') {
      list = Object.entries(rawPeers).map(([id, p]) => ({ id, ...p }));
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
        };
        activePeers.set(id, entry);
      } else {
        entry.targetX = px;
        entry.targetY = py;
        entry.targetZ = pz;
        entry.targetYaw = pyaw;
        entry.isBiking = isBiking;
        entry.carrying = carrying;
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
        if (e.t > 2.6) { e.phase = 'idle'; e.group.visible = false; e.glow.intensity = 0; return; }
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
  // BUS SUBSCRIPTIONS
  // =========================================================================
  const siloPos = latLonToWorld(CAMPUS_LANDMARKS.SILO_CASINO.lat, CAMPUS_LANDMARKS.SILO_CASINO.lon);
  const lastPlayer = { x: 0, y: 1.5, z: 0, valid: false };
  const unsubs = [];

  if (bus && typeof bus.on === 'function') {
    unsubs.push(bus.on('cops:update', (detail) => {
      syncCops(detail?.cops);
    }));
    unsubs.push(bus.on('net:peers', (detail) => {
      syncPeers(detail?.peers ?? detail);
    }));
    unsubs.push(bus.on('player:move', (detail) => {
      if (detail && Number.isFinite(detail.x) && Number.isFinite(detail.z)) {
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

    // 1. Update Cops
    for (const entry of activeCops.values()) {
      entry.x = THREE.MathUtils.lerp(entry.x, entry.targetX, posLerp);
      entry.z = THREE.MathUtils.lerp(entry.z, entry.targetZ, posLerp);
      entry.yaw = lerpAngle(entry.yaw, entry.targetYaw, yawLerp);

      const gY = safeGroundY(terrain, entry.x, entry.z);
      const isChopper = entry.visual.type === 'CHOPPER';
      const y = isChopper ? gY + 22 + Math.sin(animT * 2.5) * 0.45 : gY;

      entry.visual.container.position.set(entry.x, y, entry.z);
      entry.visual.container.rotation.y = entry.yaw;

      // Keep chopper spotlight disc flush on ground even over uneven terrain
      if (isChopper && entry.visual.spotlightDisc) {
        entry.visual.spotlightDisc.position.y = -(y - gY) + 0.12;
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

    updateEnforcer(safeDt);

    // 2. Update Multiplayer Peers
    for (const entry of activePeers.values()) {
      entry.x = THREE.MathUtils.lerp(entry.x, entry.targetX, posLerp);
      entry.y = THREE.MathUtils.lerp(entry.y, entry.targetY, posLerp);
      entry.z = THREE.MathUtils.lerp(entry.z, entry.targetZ, posLerp);
      entry.yaw = lerpAngle(entry.yaw, entry.targetYaw, yawLerp);
      entry.visual.group.position.set(entry.x, entry.y, entry.z);
      entry.visual.group.rotation.y = entry.yaw;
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
