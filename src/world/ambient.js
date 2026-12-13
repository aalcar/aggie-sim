/**
 * Ambient Davis Life for Aggie Simulator (InstancedMesh for minimal draw calls):
 *  - 20 Silo Roundabout & Campus Loop Bikers (scatter & tumble on collision!)
 *  - 12 Tercero Dairy Cows (wandering, head-bob grazing, 6s dramatic tipCow() + spring recovery)
 *  - 12 Wild Davis Turkeys (strutting around Arboretum & Quad, briefly chasing nearby players)
 */
import * as THREE from 'three';
import { wallDistance } from './footprint.js';
import { CAMPUS_LANDMARKS, DavisBus, latLonToWorld } from '../../contracts/WORLD_CONTRACT.js';
import { STYLE_GUIDE } from '../../contracts/STYLE_GUIDE.js';

const P = STYLE_GUIDE.palette;

function safeGroundY(terrain, x, z) {
  if (terrain && typeof terrain.getGroundHeight === 'function') {
    const h = terrain.getGroundHeight(x, z);
    return Number.isFinite(h) ? h : 0;
  }
  return 0;
}

function seededRng(seed = 2026) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * @param {any} scene
 * @param {any} terrain
 * @param {{ getColliders?: ((x: number, z: number, radius?: number, out?: any[] | null) => any[]) | null, bus?: { emit: (name: string, detail?: any) => void } }} [options]
 */
export function createAmbient(scene, terrain, { getColliders = null, bus = DavisBus } = {}) {
  let cowEmitT = 0;
  const root = new THREE.Group();
  root.name = 'AggieAmbientLife';
  scene.add(root);
  /** @type {any[]} */
  const ambientColliderBuf = [];

  /** Push an ambient entity (biker/turkey) outside any building polygon, AABB, or circle collider */
  function resolveAmbientWalls(ent, radius = 0.6) {
    if (typeof getColliders !== 'function') return;
    const cols = getColliders(ent.x, ent.z, 12, ambientColliderBuf);
    if (!Array.isArray(cols) || cols.length === 0) return;
    for (let c = 0; c < cols.length; c++) {
      const col = cols[c];
      if (!col) continue;
      let nx = 0;
      let nz = 0;
      let pen = 0;
      if (col.kind === 'circle' && Number.isFinite(col.x) && Number.isFinite(col.z) && Number.isFinite(col.radius)) {
        const dx = ent.x - col.x;
        const dz = ent.z - col.z;
        const minD = radius + col.radius;
        const dSq = dx * dx + dz * dz;
        if (dSq >= minD * minD) continue;
        const d = Math.sqrt(dSq) || 1e-4;
        nx = dx / d;
        nz = dz / d;
        pen = minD - d;
      } else if (col.footprint) {
        if (
          Number.isFinite(col.minX) &&
          (ent.x < col.minX - radius || ent.x > col.maxX + radius || ent.z < col.minZ - radius || ent.z > col.maxZ + radius)
        ) {
          continue;
        }
        const hit = wallDistance(col, ent.x, ent.z);
        if (!Number.isFinite(hit.distance) || hit.distance >= radius) continue;
        nx = Number.isFinite(hit.nx) ? hit.nx : 0;
        nz = Number.isFinite(hit.nz) ? hit.nz : 0;
        if (nx === 0 && nz === 0) continue;
        pen = radius - hit.distance;
      } else if (
        Number.isFinite(col.minX) &&
        Number.isFinite(col.maxX) &&
        Number.isFinite(col.minZ) &&
        Number.isFinite(col.maxZ)
      ) {
        const cx = Math.max(col.minX, Math.min(col.maxX, ent.x));
        const cz = Math.max(col.minZ, Math.min(col.maxZ, ent.z));
        const dx = ent.x - cx;
        const dz = ent.z - cz;
        const dSq = dx * dx + dz * dz;
        if (dSq >= radius * radius) continue;
        if (dSq > 1e-8) {
          const d = Math.sqrt(dSq);
          nx = dx / d;
          nz = dz / d;
          pen = radius - d;
        } else {
          const dL = Math.abs(ent.x - col.minX);
          const dR = Math.abs(col.maxX - ent.x);
          const dT = Math.abs(ent.z - col.minZ);
          const dB = Math.abs(col.maxZ - ent.z);
          const m = Math.min(dL, dR, dT, dB);
          if (m === dL) { nx = -1; pen = dL + radius; }
          else if (m === dR) { nx = 1; pen = dR + radius; }
          else if (m === dT) { nz = -1; pen = dT + radius; }
          else { nz = 1; pen = dB + radius; }
        }
      } else {
        continue;
      }
      ent.x += nx * pen;
      ent.z += nz * pen;
    }
  }

  const rng = seededRng(530);
  /** @type {{ geometries: any[], materials: any[] }} three objects (shimmed as any) */
  const disposables = { geometries: [], materials: [] };
  const trackGeo = (g) => { disposables.geometries.push(g); return g; };
  const trackMat = (m) => { disposables.materials.push(m); return m; };

  const silo = latLonToWorld(CAMPUS_LANDMARKS.SILO_CASINO.lat, CAMPUS_LANDMARKS.SILO_CASINO.lon);
  const cowsHome = latLonToWorld(CAMPUS_LANDMARKS.TERCERO_COWS.lat, CAMPUS_LANDMARKS.TERCERO_COWS.lon);
  const arbHome = latLonToWorld(CAMPUS_LANDMARKS.ARBORETUM_FENCE.lat, CAMPUS_LANDMARKS.ARBORETUM_FENCE.lon);
  const muHome = latLonToWorld(CAMPUS_LANDMARKS.MU_SPAWN.lat, CAMPUS_LANDMARKS.MU_SPAWN.lon);

  const dummy = new THREE.Object3D();
  const subDummy = new THREE.Object3D();
  const matA = new THREE.Matrix4();
  const matB = new THREE.Matrix4();

  // =========================================================================
  // 1. SILO ROUNDABOUT & CAMPUS LOOP BIKERS (20 cyclists, 4 InstancedMeshes)
  // =========================================================================
  const BIKER_COUNT = 20;
  const bikers = [];

  // 10 orbit the painted Silo Bike Circle (silo.x, silo.z - 36); 10 cruise the MU-Shields Quad Loop
  for (let i = 0; i < BIKER_COUNT; i++) {
    const isSilo = i < 10;
    const lane = i % 3;
    bikers.push({
      isSilo,
      centerX: isSilo ? silo.x : muHome.x,
      centerZ: isSilo ? silo.z - 36 : muHome.z + 115,
      radiusX: isSilo ? (7.0 + lane * 1.8) : (48 + lane * 4.5),
      radiusZ: isSilo ? (7.0 + lane * 1.8) : (88 + lane * 4.5),
      angle: (i / 10) * Math.PI * 2 + rng() * 0.4,
      angSpeed: (isSilo ? 0.46 : 0.14) * (0.85 + rng() * 0.3), // counter-clockwise
      x: 0,
      y: 0,
      z: 0,
      yaw: 0,
      // Scatter / pileup state
      scatterTimer: 0,
      swerveTimer: 0,
      swerveDir: 1,
      vx: 0,
      vz: 0,
      roll: 0,
      spinVel: 0,
      pedalPhase: rng() * Math.PI * 2,
    });
  }

  const bikeFrameGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.48, 1.45));
  const bikeWheelGeo = trackGeo(new THREE.TorusGeometry(0.32, 0.06, 6, 12));
  bikeWheelGeo.rotateY(Math.PI / 2);
  const riderTorsoGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.72, 0.34));
  const riderHeadGeo = trackGeo(new THREE.SphereGeometry(0.2, 8, 8));

  const bikeFrameMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45, metalness: 0.35 }));
  const bikeWheelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.7 }));
  const riderTorsoMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75 }));
  const riderHeadMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4e8d4, roughness: 0.6 }));

  const bikerFrameInst = new THREE.InstancedMesh(bikeFrameGeo, bikeFrameMat, BIKER_COUNT);
  const bikerWheelInst = new THREE.InstancedMesh(bikeWheelGeo, bikeWheelMat, BIKER_COUNT * 2);
  const bikerTorsoInst = new THREE.InstancedMesh(riderTorsoGeo, riderTorsoMat, BIKER_COUNT);
  const bikerHeadInst = new THREE.InstancedMesh(riderHeadGeo, riderHeadMat, BIKER_COUNT);
  bikerFrameInst.castShadow = true;
  bikerTorsoInst.castShadow = true;

  const jerseyColors = [P.aggieNavy, P.aggieGold, P.crazyHotRed, P.bikeLaneGreen, 0x3b82f6, 0xf97316, 0x9333ea];
  const colorTmp = new THREE.Color();
  for (let i = 0; i < BIKER_COUNT; i++) {
    colorTmp.setHex(jerseyColors[i % jerseyColors.length]);
    bikerTorsoInst.setColorAt(i, colorTmp);
    colorTmp.setHex(jerseyColors[(i + 2) % jerseyColors.length]);
    bikerFrameInst.setColorAt(i, colorTmp);
  }
  bikerTorsoInst.instanceColor.needsUpdate = true;
  bikerFrameInst.instanceColor.needsUpdate = true;

  root.add(bikerFrameInst, bikerWheelInst, bikerTorsoInst, bikerHeadInst);

  // =========================================================================
  // 2. TERCERO DAIRY COWS (12 spotted cows, 3 InstancedMeshes)
  // =========================================================================
  const COW_COUNT = 12;
  const cows = [];
  const cowTelemetry = [];
  for (let i = 0; i < COW_COUNT; i++) {
    const ox = (rng() - 0.5) * 32;
    const oz = (rng() - 0.5) * 22;
    cows.push({
      homeX: cowsHome.x,
      homeZ: cowsHome.z,
      x: cowsHome.x + ox,
      y: 0,
      z: cowsHome.z + oz,
      yaw: rng() * Math.PI * 2,
      targetYaw: rng() * Math.PI * 2,
      speed: 0.55 + rng() * 0.45,
      wanderTimer: 2 + rng() * 5,
      grazePhase: rng() * Math.PI * 2,
      // Tipping state (6 seconds on side + spring recovery)
      tipTimer: 0,
      tipDir: i % 2 === 0 ? 1 : -1,
      roll: 0,
      mooTimer: 0,
    });
    cowTelemetry.push({ id: i, x: cowsHome.x + ox, z: cowsHome.z + oz, tipped: false });
  }

  const cowBodyGeo = trackGeo(new THREE.BoxGeometry(0.95, 0.92, 1.85));
  const cowSpotGeo = trackGeo(new THREE.BoxGeometry(1.0, 0.48, 0.65));
  const cowHeadGeo = trackGeo(new THREE.BoxGeometry(0.55, 0.52, 0.68));

  const cowWhiteMat = trackMat(new THREE.MeshStandardMaterial({ color: P.cowWhite, roughness: 0.85 }));
  const cowBlackMat = trackMat(new THREE.MeshStandardMaterial({ color: P.cowSpotBlack, roughness: 0.85 }));

  const cowBodyInst = new THREE.InstancedMesh(cowBodyGeo, cowWhiteMat, COW_COUNT);
  const cowSpotInst = new THREE.InstancedMesh(cowSpotGeo, cowBlackMat, COW_COUNT * 2);
  const cowHeadInst = new THREE.InstancedMesh(cowHeadGeo, cowWhiteMat, COW_COUNT);
  cowBodyInst.castShadow = true;
  cowHeadInst.castShadow = true;

  root.add(cowBodyInst, cowSpotInst, cowHeadInst);

  // =========================================================================
  // 3. WILD DAVIS TURKEYS (12 strutting turkeys + 36-feather splat pool)
  // =========================================================================
  const TURKEY_COUNT = 12;
  const TURKEY_RESPAWN_SECONDS = 15.0;
  const TURKEY_SPLAT_FLY_SECONDS = 2.6;
  const TURKEY_COMBO_WINDOW = 5.0;
  const turkeys = [];
  for (let i = 0; i < TURKEY_COUNT; i++) {
    const inArboretum = i < 6;
    const hx = inArboretum ? arbHome.x : muHome.x;
    const hz = inArboretum ? arbHome.z + 18 : muHome.z + 52;
    turkeys.push({
      homeX: hx,
      homeZ: hz,
      x: hx + (rng() - 0.5) * 30,
      y: 0,
      z: hz + (rng() - 0.5) * 30,
      yaw: rng() * Math.PI * 2,
      wanderTimer: 1 + rng() * 3,
      strutPhase: rng() * Math.PI * 2,
      chaseTimer: 0,
      chaseCooldown: 0,
      peckCooldown: 0,
      fleeTimer: 0,
      // Roadkill / Turkey Bowling splat state
      splatTimer: 0,
      respawnTimer: 0,
      airY: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      rotX: 0,
      rotZ: 0,
      spinX: 0,
      spinZ: 0,
    });
  }

  const turkeyBodyGeo = trackGeo(new THREE.SphereGeometry(0.36, 8, 8));
  turkeyBodyGeo.scale(0.85, 0.8, 1.2);
  const turkeyTailGeo = trackGeo(new THREE.CylinderGeometry(0.45, 0.14, 0.08, 7, 1, false, 0, Math.PI));
  turkeyTailGeo.rotateX(Math.PI / 2);
  const turkeyHeadGeo = trackGeo(new THREE.ConeGeometry(0.13, 0.42, 6));

  const turkeyBodyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4e3629, roughness: 0.85 }));
  const turkeyTailMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7c5436, roughness: 0.8, side: THREE.DoubleSide }));
  const turkeyHeadMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd93829, roughness: 0.6 }));

  const turkeyBodyInst = new THREE.InstancedMesh(turkeyBodyGeo, turkeyBodyMat, TURKEY_COUNT);
  const turkeyTailInst = new THREE.InstancedMesh(turkeyTailGeo, turkeyTailMat, TURKEY_COUNT);
  const turkeyHeadInst = new THREE.InstancedMesh(turkeyHeadGeo, turkeyHeadMat, TURKEY_COUNT);
  turkeyBodyInst.castShadow = true;

  root.add(turkeyBodyInst, turkeyTailInst, turkeyHeadInst);

  // Lightweight pooled feather-explosion InstancedMesh (36 tumbling brown/white/gold feathers)
  const FEATHER_POOL_SIZE = 36;
  const featherGeo = trackGeo(new THREE.BoxGeometry(0.15, 0.025, 0.34));
  const featherMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }));
  const featherInst = new THREE.InstancedMesh(featherGeo, featherMat, FEATHER_POOL_SIZE);
  const featherPalette = [0x6b4423, 0xf5f0e6, P.aggieGold];
  const feathers = [];
  for (let i = 0; i < FEATHER_POOL_SIZE; i++) {
    colorTmp.setHex(featherPalette[i % featherPalette.length]);
    featherInst.setColorAt(i, colorTmp);
    feathers.push({
      active: false,
      x: 0,
      y: -50,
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
      life: 0,
      maxLife: 2.2,
      flutterPhase: rng() * Math.PI * 2,
    });
    dummy.position.set(0, -50, 0);
    dummy.scale.set(0, 0, 0);
    dummy.updateMatrix();
    featherInst.setMatrixAt(i, dummy.matrix);
  }
  featherInst.instanceColor.needsUpdate = true;
  featherInst.instanceMatrix.needsUpdate = true;
  root.add(featherInst);

  let featherCursor = 0;
  /**
   * Spawn a burst of tumbling feathers from the 36-feather ring pool.
   * @param {number} ox
   * @param {number} oy
   * @param {number} oz
   * @param {number} inheritVx
   * @param {number} inheritVz
   * @param {number} [count]
   */
  function spawnFeathers(ox, oy, oz, inheritVx, inheritVz, count = 12) {
    for (let k = 0; k < count; k++) {
      const f = feathers[featherCursor];
      featherCursor = (featherCursor + 1) % FEATHER_POOL_SIZE;
      const a = rng() * Math.PI * 2;
      const spd = 2.2 + rng() * 5.4;
      f.active = true;
      f.x = ox + (rng() - 0.5) * 0.5;
      f.y = oy + rng() * 0.45;
      f.z = oz + (rng() - 0.5) * 0.5;
      f.vx = Math.cos(a) * spd + inheritVx;
      f.vy = 3.8 + rng() * 5.8;
      f.vz = Math.sin(a) * spd + inheritVz;
      f.rx = rng() * Math.PI * 2;
      f.ry = rng() * Math.PI * 2;
      f.rz = rng() * Math.PI * 2;
      f.vrx = (rng() - 0.5) * 14;
      f.vry = (rng() - 0.5) * 12;
      f.vrz = (rng() - 0.5) * 14;
      f.maxLife = 1.8 + rng() * 0.9;
      f.life = f.maxLife;
      f.flutterPhase = rng() * Math.PI * 2;
    }
  }

  // =========================================================================
  // PUBLIC HELPERS: Cow Tipping, Bike-Bell Scatter, Turkey Bowling & Pileup
  // =========================================================================
  let pileupCount = 0;
  let pileupTimer = 0;
  let turkeyCombo = 0;
  let turkeyComboTimer = 0;

  function getNearestCow(x, z, maxDist = 4.5) {
    /** @type {{ index: number, x: number, z: number, dist: number, tipped: boolean } | null} */
    let best = null;
    let bestDist = maxDist;
    for (let i = 0; i < cows.length; i++) {
      const c = cows[i];
      const d = Math.hypot(c.x - x, c.z - z);
      if (d <= bestDist) {
        bestDist = d;
        best = { index: i, x: c.x, z: c.z, dist: d, tipped: c.tipTimer > 0 };
      }
    }
    return best;
  }

  function tipCow(idx) {
    const c = cows[idx];
    if (!c || c.tipTimer > 0) return false;
    c.tipTimer = 6.0;
    c.tipDir = (rng() > 0.5 ? 1 : -1);
    return true;
  }

  function scatterNearby(x, z, radius = 16) {
    const r = Math.max(1, Number(radius) || 16);
    let turkeysScattered = 0;
    let bikersStartled = 0;
    let cowsMooed = 0;

    // 1. Wild turkeys squawk & sprint wildly away from (x, z) for 4 seconds!
    for (let i = 0; i < turkeys.length; i++) {
      const tk = turkeys[i];
      if (tk.respawnTimer > 0) continue;
      const dx = tk.x - x;
      const dz = tk.z - z;
      const d = Math.hypot(dx, dz);
      if (d <= r) {
        const awayYaw = d > 0.05 ? Math.atan2(dx, dz) : (rng() * Math.PI * 2);
        tk.yaw = awayYaw + (rng() - 0.5) * 0.45;
        tk.fleeTimer = 4.0;
        tk.chaseTimer = 0;
        tk.chaseCooldown = 5.0;
        turkeysScattered += 1;
      }
    }

    // 2. Nearby roundabout bikers swerve & wobble!
    for (let i = 0; i < bikers.length; i++) {
      const b = bikers[i];
      if (b.scatterTimer > 0) continue;
      const d = Math.hypot(b.x - x, b.z - z);
      if (d <= r) {
        b.swerveTimer = 1.8;
        b.swerveDir = rng() > 0.5 ? 1 : -1;
        bikersStartled += 1;
      }
    }

    // 3. Nearby Tercero cows lift their heads and moo!
    for (let i = 0; i < cows.length; i++) {
      const c = cows[i];
      if (c.tipTimer > 0) continue;
      const d = Math.hypot(c.x - x, c.z - z);
      if (d <= r) {
        c.mooTimer = 2.2;
        cowsMooed += 1;
      }
    }

    return { turkeysScattered, bikersStartled, cowsMooed };
  }

  /**
   * Launch a bowled-over wild turkey skyward with a 12-feather explosion & 5s combo tracking.
   * @param {any} tk
   * @param {number} px
   * @param {number} pz
   * @param {number} speed
   * @param {number} pvx
   * @param {number} pvz
   */
  function splatTurkey(tk, px, pz, speed, pvx, pvz) {
    turkeyCombo = turkeyComboTimer > 0 ? turkeyCombo + 1 : 1;
    turkeyComboTimer = TURKEY_COMBO_WINDOW;

    let dirX = 0;
    let dirZ = 0;
    const pSpd = Math.hypot(pvx, pvz);
    if (pSpd > 0.5) {
      dirX = pvx / pSpd;
      dirZ = pvz / pSpd;
    } else {
      const dx = tk.x - px;
      const dz = tk.z - pz;
      const d = Math.hypot(dx, dz);
      dirX = d > 0.05 ? dx / d : Math.sin(tk.yaw);
      dirZ = d > 0.05 ? dz / d : Math.cos(tk.yaw);
    }

    const forwardImpulse = Math.max(9.0, Math.min(22.0, (Number(speed) || 12) * 0.65 + 4.0));
    tk.splatTimer = TURKEY_SPLAT_FLY_SECONDS;
    tk.respawnTimer = TURKEY_RESPAWN_SECONDS;
    tk.chaseTimer = 0;
    tk.fleeTimer = 0;
    tk.peckCooldown = 4.0;
    tk.airY = 0.2;
    tk.vx = dirX * forwardImpulse + (rng() - 0.5) * 4.5;
    tk.vz = dirZ * forwardImpulse + (rng() - 0.5) * 4.5;
    tk.vy = 8.0 + rng() * 6.0; // 8..14 m/s skyward launch
    tk.rotX = 0;
    tk.rotZ = 0;
    tk.spinX = (rng() > 0.5 ? 1 : -1) * (9.5 + rng() * 7.5);
    tk.spinZ = (rng() > 0.5 ? 1 : -1) * (10.5 + rng() * 7.5);

    spawnFeathers(tk.x, tk.y + 0.55, tk.z, tk.vx * 0.35, tk.vz * 0.35, 12);

    return {
      hit: true,
      type: 'turkey_splat',
      combo: turkeyCombo,
      x: tk.x,
      z: tk.z,
    };
  }

  /**
   * Dedicated Turkey Roadkill / Bowling check when biking or moving fast (speed >= 10).
   * Never slows or ragdolls the player; launches turkey skyward with 12 flying feathers!
   * @param {number} x
   * @param {number} z
   * @param {number} [speed]
   * @param {number} [pvx]
   * @param {number} [pvz]
   * @param {boolean} [isBiking]
   */
  function checkTurkeyRunOver(x, z, speed = 0, pvx = 0, pvz = 0, isBiking = false) {
    const spd = Number(speed) || 0;
    if (!isBiking && spd < 10) return null;

    const hitDist = isBiking ? 1.55 : 1.35;
    for (let i = 0; i < turkeys.length; i++) {
      const tk = turkeys[i];
      if (tk.respawnTimer > 0) continue;
      const d = Math.hypot(tk.x - x, tk.z - z);
      if (d < hitDist) {
        return splatTurkey(tk, x, z, spd, Number(pvx) || 0, Number(pvz) || 0);
      }
    }
    return null;
  }

  function checkCollisions(x, z, arg3 = 0, arg4 = undefined, arg5 = false) {
    const playerRadius = arg4 !== undefined && Number.isFinite(arg3) ? arg3 : 0.7;
    const speed = arg4 !== undefined ? (Number(arg4) || 0) : (Number(arg3) || 0);
    const isBiking = Boolean(arg5);
    const bikerHitDist = 1.15 + playerRadius;
    const turkeyHitDist = 0.6 + playerRadius;

    // 1. Check bikers for fun roundabout pileup scatter
    for (let i = 0; i < bikers.length; i++) {
      const b = bikers[i];
      if (b.scatterTimer > 0) continue;
      const dx = b.x - x;
      const dz = b.z - z;
      const d = Math.hypot(dx, dz);
      if (d < bikerHitDist) {
        const bx = d > 0.01 ? dx / d : Math.cos(b.angle);
        const bz = d > 0.01 ? dz / d : Math.sin(b.angle);
        const impulse = Math.max(6.5, Math.min(16, (speed || 6) * 1.15));
        b.scatterTimer = 3.5;
        b.swerveTimer = 0;
        b.vx = bx * impulse;
        b.vz = bz * impulse;
        b.spinVel = (rng() > 0.5 ? 1 : -1) * (5 + rng() * 4);
        pileupCount = pileupTimer > 0 ? pileupCount + 1 : 1;
        pileupTimer = 4.0;
        return {
          hit: true,
          type: 'BIKER',
          index: i,
          nx: -bx,
          nz: -bz,
          pushX: -bx * 2.5,
          pushZ: -bz * 2.5,
          pileupCount,
          message: pileupCount >= 2
            ? `Silo roundabout bike pileup! x${pileupCount}`
            : 'Silo roundabout bike pileup!',
        };
      }
    }

    // 2. Check wild turkeys: bowl them over when biking or fast (speed >= 10);
    //    when walking slowly, chasing turkeys playfully peck as before!
    if (isBiking || speed >= 10) {
      const bowlHitDist = 0.8 + playerRadius;
      for (let i = 0; i < turkeys.length; i++) {
        const tk = turkeys[i];
        if (tk.respawnTimer > 0) continue;
        const d = Math.hypot(tk.x - x, tk.z - z);
        if (d < bowlHitDist) {
          return splatTurkey(tk, x, z, speed, 0, 0);
        }
      }
    } else {
      for (let i = 0; i < turkeys.length; i++) {
        const tk = turkeys[i];
        if (tk.respawnTimer > 0 || tk.peckCooldown > 0 || tk.chaseTimer <= 0) continue;
        const dx = x - tk.x;
        const dz = z - tk.z;
        const d = Math.hypot(dx, dz);
        if (d < turkeyHitDist) {
          tk.peckCooldown = 4.0;
          tk.chaseTimer = 0;
          tk.chaseCooldown = 6.0;
          const nx = d > 0.01 ? dx / d : 1;
          const nz = d > 0.01 ? dz / d : 0;
          return {
            hit: true,
            type: 'TURKEY',
            index: i,
            nx,
            nz,
            pushX: nx * 1.6,
            pushZ: nz * 1.6,
            message: 'Ambushed by a wild Davis turkey!',
          };
        }
      }
    }

    return null;
  }

  // =========================================================================
  // MAIN ANIMATION UPDATE
  // =========================================================================
  let clock = 0;

  function update(dt, playerPos, playerSpeed = 0) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
    clock += safeDt;

    if (pileupTimer > 0) {
      pileupTimer = Math.max(0, pileupTimer - safeDt);
      if (pileupTimer === 0) pileupCount = 0;
    }

    if (turkeyComboTimer > 0) {
      turkeyComboTimer = Math.max(0, turkeyComboTimer - safeDt);
      if (turkeyComboTimer === 0) turkeyCombo = 0;
    }

    const hasPlayer = playerPos && Number.isFinite(playerPos.x) && Number.isFinite(playerPos.z);
    const px = hasPlayer ? playerPos.x : 0;
    const pz = hasPlayer ? playerPos.z : 0;

    // -----------------------------------------------------------------------
    // Update 20 Silo & Campus Loop Bikers
    // -----------------------------------------------------------------------
    for (let i = 0; i < BIKER_COUNT; i++) {
      const b = bikers[i];
      b.pedalPhase += safeDt * 7.5;

      if (b.scatterTimer > 0) {
        b.scatterTimer = Math.max(0, b.scatterTimer - safeDt);
        b.x += b.vx * safeDt;
        b.z += b.vz * safeDt;
        resolveAmbientWalls(b, 0.7);
        b.vx *= Math.pow(0.22, safeDt);
        b.vz *= Math.pow(0.22, safeDt);
        b.yaw += b.spinVel * safeDt;
        b.spinVel *= Math.pow(0.3, safeDt);
        // Dramatic tumble on ground then spring back up in last 0.8s
        if (b.scatterTimer > 0.8) {
          b.roll = THREE.MathUtils.lerp(b.roll, Math.PI * 0.46, Math.min(1, safeDt * 10));
        } else {
          const rec = b.scatterTimer / 0.8;
          b.roll = Math.PI * 0.46 * rec;
        }
      } else {
        b.angle -= b.angSpeed * safeDt; // counter-clockwise orbit
        let swerveRad = 0;
        let swerveRoll = 0;
        if (b.swerveTimer > 0) {
          b.swerveTimer = Math.max(0, b.swerveTimer - safeDt);
          const swFrac = b.swerveTimer / 1.8;
          swerveRad = b.swerveDir * Math.sin((1 - swFrac) * Math.PI) * 2.6;
          swerveRoll = Math.sin(clock * 22 + i * 1.7) * 0.34 * swFrac;
        }
        const targetX = b.centerX + Math.cos(b.angle) * (b.radiusX + swerveRad);
        const targetZ = b.centerZ + Math.sin(b.angle) * (b.radiusZ + swerveRad);
        // Smoothly rejoin orbit after a scatter
        b.x = b.x === 0 && b.z === 0 ? targetX : THREE.MathUtils.lerp(b.x, targetX, Math.min(1, safeDt * 4.5));
        b.z = b.z === 0 && b.x === targetX ? targetZ : THREE.MathUtils.lerp(b.z, targetZ, Math.min(1, safeDt * 4.5));
        // Tangent heading along ellipse
        const tx = Math.sin(b.angle) * b.radiusX;
        const tz = -Math.cos(b.angle) * b.radiusZ;
        b.yaw = Math.atan2(tx, tz) + swerveRoll * 0.45;
        b.roll = Math.sin(b.pedalPhase) * 0.06 + swerveRoll;
      }

      b.y = safeGroundY(terrain, b.x, b.z);

      // Base biker transform
      dummy.position.set(b.x, b.y + 0.62, b.z);
      dummy.rotation.set(0, b.yaw, b.roll);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      bikerFrameInst.setMatrixAt(i, dummy.matrix);
      matA.copy(dummy.matrix);

      // Front & rear wheels
      subDummy.position.set(0, -0.28, 0.56);
      subDummy.rotation.set(0, 0, 0);
      subDummy.scale.set(1, 1, 1);
      subDummy.updateMatrix();
      matB.multiplyMatrices(matA, subDummy.matrix);
      bikerWheelInst.setMatrixAt(i * 2, matB);

      subDummy.position.set(0, -0.28, -0.56);
      subDummy.updateMatrix();
      matB.multiplyMatrices(matA, subDummy.matrix);
      bikerWheelInst.setMatrixAt(i * 2 + 1, matB);

      // Rider torso leaning slightly forward + pedaling bob
      const bob = Math.abs(Math.sin(b.pedalPhase)) * 0.06;
      subDummy.position.set(0, 0.62 + bob, -0.08);
      subDummy.rotation.set(0.24, 0, 0);
      subDummy.updateMatrix();
      matB.multiplyMatrices(matA, subDummy.matrix);
      bikerTorsoInst.setMatrixAt(i, matB);

      // Rider head / helmet
      subDummy.position.set(0, 1.12 + bob, 0.06);
      subDummy.rotation.set(0, 0, 0);
      subDummy.updateMatrix();
      matB.multiplyMatrices(matA, subDummy.matrix);
      bikerHeadInst.setMatrixAt(i, matB);
    }
    bikerFrameInst.instanceMatrix.needsUpdate = true;
    bikerWheelInst.instanceMatrix.needsUpdate = true;
    bikerTorsoInst.instanceMatrix.needsUpdate = true;
    bikerHeadInst.instanceMatrix.needsUpdate = true;

    // -----------------------------------------------------------------------
    // Update 12 Tercero Dairy Cows
    // -----------------------------------------------------------------------
    cowEmitT -= safeDt;
    if (cowEmitT <= 0) {
      cowEmitT = 0.2; // 5 Hz: crime tips these live cows, minimap draws them
      for (let i = 0; i < COW_COUNT; i++) {
        cowTelemetry[i].x = cows[i].x;
        cowTelemetry[i].z = cows[i].z;
        cowTelemetry[i].tipped = cows[i].tipTimer > 0;
      }
      bus.emit('cows:update', { cows: cowTelemetry });
    }
    for (let i = 0; i < COW_COUNT; i++) {
      const c = cows[i];
      c.grazePhase += safeDt * 2.1;

      if (c.tipTimer > 0) {
        c.tipTimer = Math.max(0, c.tipTimer - safeDt);
        if (c.tipTimer > 0.9) {
          // Tipped dramatically on its side with funny little leg wiggle
          const wiggle = Math.sin(clock * 14 + i) * 0.08;
          c.roll = THREE.MathUtils.lerp(c.roll, c.tipDir * (Math.PI * 0.5 + wiggle), Math.min(1, safeDt * 9));
        } else {
          // Springy bounce recovery over the final 0.9 seconds
          const t = 1 - c.tipTimer / 0.9; // 0 -> 1
          const spring = Math.exp(-t * 4.5) * Math.cos(t * Math.PI * 3.5);
          c.roll = c.tipDir * Math.PI * 0.5 * spring;
        }
      } else {
        c.roll = THREE.MathUtils.lerp(c.roll, 0, Math.min(1, safeDt * 8));
        c.wanderTimer -= safeDt;
        if (c.wanderTimer <= 0) {
          c.wanderTimer = 3 + rng() * 5;
          // Steer back toward pasture center if wandering near the fence
          const dx = c.homeX - c.x;
          const dz = c.homeZ - c.z;
          if (Math.hypot(dx, dz) > 14) {
            c.targetYaw = Math.atan2(dx, dz) + (rng() - 0.5) * 0.7;
          } else {
            c.targetYaw = c.yaw + (rng() - 0.5) * 2.2;
          }
        }
        // Smooth yaw turn
        let dyaw = c.targetYaw - c.yaw;
        dyaw = Math.atan2(Math.sin(dyaw), Math.cos(dyaw));
        c.yaw += dyaw * Math.min(1, safeDt * 1.4);

        // Gentle grazing pace
        const grazingPause = Math.sin(c.grazePhase * 0.4) > 0.25 ? 0.15 : 1.0;
        c.x += Math.sin(c.yaw) * c.speed * grazingPause * safeDt;
        c.z += Math.cos(c.yaw) * c.speed * grazingPause * safeDt;
        // Clamp softly inside pasture
        c.x = THREE.MathUtils.clamp(c.x, c.homeX - 18, c.homeX + 18);
        c.z = THREE.MathUtils.clamp(c.z, c.homeZ - 11, c.homeZ + 13);
      }

      c.y = safeGroundY(terrain, c.x, c.z);
      const liftY = c.tipTimer > 0.9 ? 0.55 : 0.92;

      dummy.position.set(c.x, c.y + liftY, c.z);
      dummy.rotation.set(0, c.yaw, c.roll);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      cowBodyInst.setMatrixAt(i, dummy.matrix);
      matA.copy(dummy.matrix);

      // Two black cow spots on flanks
      subDummy.position.set(0, 0.12, 0.28);
      subDummy.rotation.set(0, 0, 0);
      subDummy.scale.set(1, 1, 1);
      subDummy.updateMatrix();
      matB.multiplyMatrices(matA, subDummy.matrix);
      cowSpotInst.setMatrixAt(i * 2, matB);

      subDummy.position.set(0, -0.05, -0.45);
      subDummy.scale.set(1.01, 0.85, 0.8);
      subDummy.updateMatrix();
      matB.multiplyMatrices(matA, subDummy.matrix);
      cowSpotInst.setMatrixAt(i * 2 + 1, matB);

      // Gentle grazing head-bob (or startled moo lift!)
      if (c.mooTimer > 0) c.mooTimer = Math.max(0, c.mooTimer - safeDt);
      const headPitch = c.tipTimer > 0
        ? -0.35
        : (c.mooTimer > 0
          ? (-0.42 + Math.sin(clock * 16 + i) * 0.14)
          : (0.28 + Math.sin(c.grazePhase) * 0.34));
      subDummy.position.set(0, 0.18 - Math.max(0, headPitch) * 0.25, 1.16);
      subDummy.rotation.set(headPitch, 0, 0);
      subDummy.scale.set(1, 1, 1);
      subDummy.updateMatrix();
      matB.multiplyMatrices(matA, subDummy.matrix);
      cowHeadInst.setMatrixAt(i, matB);
    }
    cowBodyInst.instanceMatrix.needsUpdate = true;
    cowSpotInst.instanceMatrix.needsUpdate = true;
    cowHeadInst.instanceMatrix.needsUpdate = true;

    // -----------------------------------------------------------------------
    // Update 12 Wild Davis Turkeys (including airborne roadkill tumble & respawn)
    // -----------------------------------------------------------------------
    for (let i = 0; i < TURKEY_COUNT; i++) {
      const tk = turkeys[i];
      tk.peckCooldown = Math.max(0, tk.peckCooldown - safeDt);
      tk.chaseCooldown = Math.max(0, tk.chaseCooldown - safeDt);

      // Handle bowled-over airborne tumble + 15s respawn cooldown
      if (tk.respawnTimer > 0) {
        tk.respawnTimer = Math.max(0, tk.respawnTimer - safeDt);

        if (tk.splatTimer > 0) {
          tk.splatTimer = Math.max(0, tk.splatTimer - safeDt);
          tk.x += tk.vx * safeDt;
          tk.z += tk.vz * safeDt;
          const airDrag = tk.airY > 0.05 ? 0.78 : 0.22;
          tk.vx *= Math.pow(airDrag, safeDt);
          tk.vz *= Math.pow(airDrag, safeDt);

          tk.vy -= 19.5 * safeDt;
          tk.airY += tk.vy * safeDt;
          if (tk.airY < 0) {
            tk.airY = 0;
            if (Math.abs(tk.vy) > 2.2) {
              tk.vy = -tk.vy * 0.42;
              tk.spinX *= 0.72;
              tk.spinZ *= 0.72;
            } else {
              tk.vy = 0;
              tk.spinX *= Math.pow(0.18, safeDt);
              tk.spinZ *= Math.pow(0.18, safeDt);
            }
          }

          tk.rotX += tk.spinX * safeDt;
          tk.rotZ += tk.spinZ * safeDt;
          tk.y = safeGroundY(terrain, tk.x, tk.z);

          const fadeScale = tk.splatTimer < 0.45 ? Math.max(0.01, tk.splatTimer / 0.45) : 1.0;
          dummy.position.set(tk.x, tk.y + 0.36 + tk.airY, tk.z);
          dummy.rotation.set(tk.rotX, tk.yaw, tk.rotZ);
          dummy.scale.set(fadeScale, fadeScale, fadeScale);
          dummy.updateMatrix();
          turkeyBodyInst.setMatrixAt(i, dummy.matrix);
          matA.copy(dummy.matrix);

          subDummy.position.set(0, 0.2, -0.34);
          subDummy.rotation.set(-0.35, 0, 0);
          subDummy.scale.set(1.35, 1.35, 1.35);
          subDummy.updateMatrix();
          matB.multiplyMatrices(matA, subDummy.matrix);
          turkeyTailInst.setMatrixAt(i, matB);

          subDummy.position.set(0, 0.32, 0.34);
          subDummy.rotation.set(0.3, 0, 0);
          subDummy.scale.set(1, 1, 1);
          subDummy.updateMatrix();
          matB.multiplyMatrices(matA, subDummy.matrix);
          turkeyHeadInst.setMatrixAt(i, matB);
        } else {
          // Hidden cleanly while waiting for 15s respawn
          dummy.position.set(tk.homeX, -50, tk.homeZ);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(0, 0, 0);
          dummy.updateMatrix();
          turkeyBodyInst.setMatrixAt(i, dummy.matrix);
          turkeyTailInst.setMatrixAt(i, dummy.matrix);
          turkeyHeadInst.setMatrixAt(i, dummy.matrix);
        }

        if (tk.respawnTimer === 0) {
          // Respawn back cleanly on home turf
          tk.x = tk.homeX + (rng() - 0.5) * 26;
          tk.z = tk.homeZ + (rng() - 0.5) * 26;
          tk.y = safeGroundY(terrain, tk.x, tk.z);
          tk.yaw = rng() * Math.PI * 2;
          tk.airY = 0;
          tk.vx = 0;
          tk.vy = 0;
          tk.vz = 0;
          tk.rotX = 0;
          tk.rotZ = 0;
          tk.splatTimer = 0;
          tk.chaseTimer = 0;
          tk.fleeTimer = 0;
        }
        continue;
      }

      let speed = 1.15;
      const fleeing = tk.fleeTimer > 0;
      if (fleeing) {
        tk.fleeTimer = Math.max(0, tk.fleeTimer - safeDt);
        // Wild zigzag sprint away from bike bell / airhorn!
        tk.yaw += Math.sin(clock * 14 + i * 2.3) * 1.6 * safeDt;
        speed = 8.2;
      } else if (hasPlayer) {
        const dxP = px - tk.x;
        const dzP = pz - tk.z;
        const distSqP = dxP * dxP + dzP * dzP;
        if (tk.chaseTimer <= 0) {
          if (tk.chaseCooldown <= 0 && distSqP < 132.25 && distSqP > 1.0) {
            tk.chaseTimer = 4.5; // Chase nearby player with attitude!
          }
        }
        if (tk.chaseTimer > 0) {
          tk.chaseTimer = Math.max(0, tk.chaseTimer - safeDt);
          if (distSqP > 484) {
            tk.chaseTimer = 0;
            tk.chaseCooldown = 5.0;
          } else {
            const wantYaw = Math.atan2(dxP, dzP);
            let dy = wantYaw - tk.yaw;
            dy = Math.atan2(Math.sin(dy), Math.cos(dy));
            tk.yaw += dy * Math.min(1, safeDt * 6.5);
            speed = Math.min(5.8, Math.max(3.8, (playerSpeed || 4) * 0.75));
          }
        }
      }

      if (!fleeing && tk.chaseTimer <= 0) {
        tk.wanderTimer -= safeDt;
        if (tk.wanderTimer <= 0) {
          tk.wanderTimer = 1.6 + rng() * 3.2;
          const dxH = tk.homeX - tk.x;
          const dzH = tk.homeZ - tk.z;
          if (Math.hypot(dxH, dzH) > 22) {
            tk.yaw = Math.atan2(dxH, dzH) + (rng() - 0.5) * 0.6;
          } else {
            tk.yaw += (rng() - 0.5) * 2.4;
          }
        }
      }

      tk.strutPhase += safeDt * (fleeing ? 24.0 : (tk.chaseTimer > 0 ? 15.0 : 6.0));
      tk.x += Math.sin(tk.yaw) * speed * safeDt;
      tk.z += Math.cos(tk.yaw) * speed * safeDt;
      resolveAmbientWalls(tk, 0.55);
      tk.y = safeGroundY(terrain, tk.x, tk.z);

      const angry = tk.chaseTimer > 0 || fleeing;
      const waddle = Math.sin(tk.strutPhase) * (fleeing ? 0.32 : (angry ? 0.24 : 0.12));
      const hop = Math.abs(Math.sin(tk.strutPhase)) * (fleeing ? 0.22 : (angry ? 0.14 : 0.05));

      dummy.position.set(tk.x, tk.y + 0.36 + hop, tk.z);
      dummy.rotation.set(0, tk.yaw, waddle);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      turkeyBodyInst.setMatrixAt(i, dummy.matrix);
      matA.copy(dummy.matrix);

      // Fanned tail feathers (puffs up big when chasing!)
      const tailScale = angry ? 1.45 : 1.0;
      subDummy.position.set(0, 0.2, -0.34);
      subDummy.rotation.set(-0.28, 0, 0);
      subDummy.scale.set(tailScale, tailScale, tailScale);
      subDummy.updateMatrix();
      matB.multiplyMatrices(matA, subDummy.matrix);
      turkeyTailInst.setMatrixAt(i, matB);

      // Bobbing red wattle & head
      const neckBob = Math.sin(tk.strutPhase * 1.2) * 0.12;
      subDummy.position.set(0, 0.32 + neckBob, 0.34);
      subDummy.rotation.set(angry ? 0.45 : 0.1, 0, 0);
      subDummy.scale.set(1, 1, 1);
      subDummy.updateMatrix();
      matB.multiplyMatrices(matA, subDummy.matrix);
      turkeyHeadInst.setMatrixAt(i, matB);
    }
    turkeyBodyInst.instanceMatrix.needsUpdate = true;
    turkeyTailInst.instanceMatrix.needsUpdate = true;
    turkeyHeadInst.instanceMatrix.needsUpdate = true;

    // -----------------------------------------------------------------------
    // Update 36 Pooled Tumbling Feathers (only writes when any feather active)
    // -----------------------------------------------------------------------
    let feathersDirty = false;
    for (let i = 0; i < FEATHER_POOL_SIZE; i++) {
      const f = feathers[i];
      if (!f.active) continue;
      feathersDirty = true;
      f.life -= safeDt;
      if (f.life <= 0) {
        f.active = false;
        dummy.position.set(0, -50, 0);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0, 0, 0);
        dummy.updateMatrix();
        featherInst.setMatrixAt(i, dummy.matrix);
        continue;
      }

      // Gentle air drag + flutter drift + slow feather descent
      const drag = Math.pow(0.28, safeDt);
      f.vx *= drag;
      f.vz *= drag;
      f.vy = Math.max(-2.2, f.vy - 6.8 * safeDt);

      const flutter = Math.sin(clock * 8.5 + f.flutterPhase) * 1.1;
      f.x += (f.vx + flutter) * safeDt;
      f.z += (f.vz + Math.cos(clock * 7.2 + f.flutterPhase) * 0.9) * safeDt;
      f.y += f.vy * safeDt;
      const fg = safeGroundY(terrain, f.x, f.z) + 0.04;
      if (f.y < fg) {
        f.y = fg;
        f.vy = 0;
        f.vx *= 0.5;
        f.vz *= 0.5;
      }

      f.rx += f.vrx * safeDt;
      f.ry += f.vry * safeDt;
      f.rz += f.vrz * safeDt;

      const s = Math.min(1, (f.life / f.maxLife) * 2.2);
      dummy.position.set(f.x, f.y, f.z);
      dummy.rotation.set(f.rx, f.ry, f.rz);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      featherInst.setMatrixAt(i, dummy.matrix);
    }
    if (feathersDirty) {
      featherInst.instanceMatrix.needsUpdate = true;
    }
  }

  function dispose() {
    scene.remove(root);
    for (const g of disposables.geometries) g.dispose();
    for (const m of disposables.materials) m.dispose();
  }

  // Initial placement pass so entities are positioned cleanly on frame 0
  update(0.016, null, 0);

  return {
    update,
    getNearestCow,
    tipCow,
    checkCollisions,
    checkTurkeyRunOver,
    scatterNearby,
    dispose,
  };
}
