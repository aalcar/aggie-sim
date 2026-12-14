/**
 * Aggie Simulator — Silo Sub-Basement Speakeasy (Remote Underground Vault)
 * Accessible exclusively through the hidden Prohibition back door behind The Silo.
 * Distance-culled at >120m so GPU/CPU cost is zero while roaming Davis.
 */
import * as THREE from 'three';
import { DavisBus } from '../../contracts/WORLD_CONTRACT.js';

export const SPEAKEASY_ORIGIN = Object.freeze({ x: -1850.0, y: 0.0, z: 1850.0 });
export const SPEAKEASY_ENTRY = Object.freeze({ x: -1850.0, y: 0.16, z: 1858.0, yaw: 0 });
export const SILO_BACK_DOOR_EXIT = Object.freeze({ x: -333.0, y: 0.08, z: 355.8, yaw: 0 });

/**
 * Draw a crisp glowing neon/brass casino sign onto a CanvasTexture.
 * @param {string} title
 * @param {string} subtitle
 * @param {{ bg?: string, fg?: string, sub?: string, border?: string }} [opts]
 */
function createNeonSign(title, subtitle, opts = {}) {
  if (typeof document === 'undefined') return { texture: null, material: null };
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = opts.bg || '#140c18';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = opts.border || '#ffbf00';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, 500, 116);
    ctx.fillStyle = opts.fg || '#ffbf00';
    ctx.font = 'bold 34px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 256, 48, 470);
    ctx.fillStyle = opts.sub || '#f4efe4';
    ctx.font = 'bold 20px Inter, sans-serif';
    ctx.fillText(subtitle, 256, 90, 470);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.9,
    roughness: 0.3,
    metalness: 0.1,
  });
  return { texture: tex, material: mat };
}

/**
 * @param {any} scene
 * @param {{ bus?: any }} [opts]
 */
export function createSpeakeasy(scene, { bus: _bus = DavisBus } = {}) {
  const ox = SPEAKEASY_ORIGIN.x;
  const oz = SPEAKEASY_ORIGIN.z;
  const halfW = 14.4;
  const halfD = 11.4;
  const wallH = 5.0;

  const root = new THREE.Group();
  root.name = 'SiloSubBasementSpeakeasy';
  root.position.set(ox, 0, oz);
  root.visible = false;
  scene.add(root);

  /** @type {any[]} */
  const geos = [];
  /** @type {any[]} */
  const mats = [];
  /** @type {any[]} */
  const texs = [];
  const tGeo = (g) => { geos.push(g); return g; };
  const tMat = (m) => { mats.push(m); return m; };
  const tTex = (t) => { texs.push(t); return t; };

  const unitBox = tGeo(new THREE.BoxGeometry(1, 1, 1));
  const unitCyl = tGeo(new THREE.CylinderGeometry(0.5, 0.5, 1, 16));

  const m = {
    floor: tMat(new THREE.MeshStandardMaterial({ color: 0x2b1b14, roughness: 0.78 })),
    rug: tMat(new THREE.MeshStandardMaterial({ color: 0x5c1118, roughness: 0.88 })),
    brick: tMat(new THREE.MeshStandardMaterial({ color: 0x4d251d, roughness: 0.88 })),
    brickDark: tMat(new THREE.MeshStandardMaterial({ color: 0x2e1713, roughness: 0.9 })),
    ceiling: tMat(new THREE.MeshStandardMaterial({ color: 0x160f0d, roughness: 0.92 })),
    wood: tMat(new THREE.MeshStandardMaterial({ color: 0x542c1a, roughness: 0.55 })),
    woodDark: tMat(new THREE.MeshStandardMaterial({ color: 0x26130b, roughness: 0.6 })),
    felt: tMat(new THREE.MeshStandardMaterial({ color: 0x0d5c36, roughness: 0.85 })),
    feltBlue: tMat(new THREE.MeshStandardMaterial({ color: 0x10446b, roughness: 0.85 })),
    feltCrimson: tMat(new THREE.MeshStandardMaterial({ color: 0x701522, roughness: 0.85 })),
    brass: tMat(new THREE.MeshStandardMaterial({ color: 0xd4a017, roughness: 0.25, metalness: 0.82 })),
    navy: tMat(new THREE.MeshStandardMaterial({ color: 0x0d2240, roughness: 0.36, metalness: 0.35 })),
    iron: tMat(new THREE.MeshStandardMaterial({ color: 0x1d2128, roughness: 0.45, metalness: 0.65 })),
    white: tMat(new THREE.MeshStandardMaterial({ color: 0xf4efe4, roughness: 0.5 })),
    amberGlow: tMat(new THREE.MeshStandardMaterial({
      color: 0xffbf40,
      emissive: new THREE.Color(0xff9d00),
      emissiveIntensity: 1.5,
      roughness: 0.2,
    })),
    cyanGlow: tMat(new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: new THREE.Color(0x00e5ff),
      emissiveIntensity: 1.5,
      roughness: 0.2,
    })),
    emeraldGlow: tMat(new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: new THREE.Color(0x10b981),
      emissiveIntensity: 1.4,
      roughness: 0.2,
    })),
    crimsonGlow: tMat(new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: new THREE.Color(0xe11d48),
      emissiveIntensity: 1.45,
      roughness: 0.2,
    })),
    neonPink: tMat(new THREE.MeshStandardMaterial({
      color: 0xff4da6,
      emissive: new THREE.Color(0xff2e93),
      emissiveIntensity: 1.4,
      roughness: 0.25,
    })),
  };

  function box(parent, w, h, d, lx, ly, lz, mat, opts = {}) {
    const mesh = new THREE.Mesh(unitBox, mat);
    mesh.scale.set(w, h, d);
    mesh.position.set(lx, ly, lz);
    if (opts.rx) mesh.rotation.x = opts.rx;
    if (opts.ry) mesh.rotation.y = opts.ry;
    if (opts.rz) mesh.rotation.z = opts.rz;
    parent.add(mesh);
    return mesh;
  }

  function cyl(parent, rTop, rBot, h, lx, ly, lz, mat, segs = 16, opts = {}) {
    const geo = (rTop === rBot && segs === 16)
      ? unitCyl
      : tGeo(new THREE.CylinderGeometry(rTop, rBot, h, segs));
    const mesh = new THREE.Mesh(geo, mat);
    if (geo === unitCyl) {
      mesh.scale.set(rTop * 2, h, rBot * 2);
    }
    mesh.position.set(lx, ly, lz);
    if (opts.rx) mesh.rotation.x = opts.rx;
    if (opts.ry) mesh.rotation.y = opts.ry;
    if (opts.rz) mesh.rotation.z = opts.rz;
    parent.add(mesh);
    return mesh;
  }

  function addSign(title, sub, w, h, lx, ly, lz, ry = 0, opts = {}) {
    const { texture, material } = createNeonSign(title, sub, opts);
    if (texture) tTex(texture);
    if (!material) return;
    tMat(material);
    const mesh = new THREE.Mesh(tGeo(new THREE.PlaneGeometry(w, h)), material);
    mesh.position.set(lx, ly, lz);
    mesh.rotation.y = ry;
    root.add(mesh);
  }

  // 1. Sealed Prohibition Vault Shell (Floor, Ceiling, Brick Walls, Beams, Chandeliers)
  box(root, halfW * 2 + 2, 0.24, halfD * 2 + 2, 0, 0.0, 0, m.floor);
  box(root, 12.0, 0.03, 17.6, 0, 0.135, 0.5, m.rug);
  box(root, 12.4, 0.025, 18.0, 0, 0.13, 0.5, m.brass);
  box(root, halfW * 2 + 2, 0.36, halfD * 2 + 2, 0, wallH + 0.18, 0, m.ceiling);

  // Brick Perimeter Walls + Exposed Wood Pilasters + Ceiling Trusses
  box(root, halfW * 2 + 0.8, wallH, 0.6, 0, wallH * 0.5, -halfD, m.brick); // North
  box(root, halfW * 2 + 0.8, wallH, 0.6, 0, wallH * 0.5, halfD, m.brick);  // South
  box(root, 0.6, wallH, halfD * 2, -halfW, wallH * 0.5, 0, m.brick);       // West
  box(root, 0.6, wallH, halfD * 2, halfW, wallH * 0.5, 0, m.brick);        // East

  for (let x = -12; x <= 12; x += 6) {
    box(root, 0.48, wallH, 0.42, x, wallH * 0.5, -halfD + 0.35, m.woodDark);
    box(root, 0.48, wallH, 0.42, x, wallH * 0.5, halfD - 0.35, m.woodDark);
    box(root, 0.42, 0.38, halfD * 2 - 0.4, x, wallH - 0.16, 0, m.woodDark);
  }
  for (let z = -8; z <= 8; z += 8) {
    box(root, 0.42, wallH, 0.48, -halfW + 0.35, wallH * 0.5, z, m.woodDark);
    box(root, 0.42, wallH, 0.48, halfW - 0.35, wallH * 0.5, z, m.woodDark);
  }

  // Brass Chandeliers
  for (const cx of [-6.0, 0, 6.0]) {
    cyl(root, 0.04, 0.04, 1.0, cx, 4.5, 0, m.brass, 8);
    cyl(root, 0.95, 0.95, 0.09, cx, 4.0, 0, m.brass, 16);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      cyl(root, 0.07, 0.07, 0.16, cx + Math.cos(a) * 0.82, 4.12, Math.sin(a) * 0.82, m.amberGlow, 8);
    }
  }

  // 2. North Wall: Prohibition Mahogany Bar (x = 0, z = -9.2)
  box(root, 7.6, 1.15, 1.3, 0, 0.68, -9.1, m.woodDark);
  box(root, 7.9, 0.12, 1.5, 0, 1.28, -9.1, m.wood);
  box(root, 7.4, 0.08, 0.08, 0, 0.32, -8.32, m.brass);
  box(root, 7.2, 2.8, 0.45, 0, 1.55, -10.8, m.woodDark);
  box(root, 6.8, 1.8, 0.12, 0, 2.0, -10.55, m.amberGlow);
  for (let bx = -2.4; bx <= 2.4; bx += 0.8) {
    cyl(root, 0.11, 0.13, 0.45, bx, 1.56, -9.1, bx === 0 ? m.brass : m.emeraldGlow, 10);
  }
  addSign("SILO SPEAKEASY • EST. 1909", "HIGH-STAKES UNDERGROUND VAULT", 6.4, 1.15, 0, 3.85, -10.95, 0);

  // 3. North-West & North-East Slot Machine Banks (CRAZY_HOT_777 & COW_JACKPOT)
  const buildSlotBank = (baseX, colorMat, title, sub) => {
    for (let i = -1; i <= 1; i++) {
      const sx = baseX + i * 1.28;
      box(root, 1.05, 2.05, 0.95, sx, 1.12, -9.2, m.iron);
      box(root, 0.88, 0.65, 0.12, sx, 1.48, -8.7, colorMat);
      box(root, 0.92, 0.18, 0.25, sx, 0.96, -8.62, m.brass);
      cyl(root, 0.06, 0.06, 0.26, sx + 0.54, 1.55, -8.85, m.crimsonGlow, 8);
    }
    addSign(title, sub, 3.8, 0.78, baseX, 2.85, -10.85, 0);
  };
  buildSlotBank(-9.6, m.crimsonGlow, "CRAZY HOT CASH 777", "30S REGISTER SMASH");
  buildSlotBank(9.6, m.amberGlow, "TERCERO COW JACKPOT", "LIVE P2P PROGRESSIVE");

  // 4. Blackjack Table (-7.2, -2.4)
  cyl(root, 1.65, 1.45, 0.16, -7.2, 0.96, -2.4, m.wood, 18);
  cyl(root, 1.45, 1.45, 0.05, -7.2, 1.06, -2.4, m.felt, 18);
  cyl(root, 0.35, 0.55, 0.9, -7.2, 0.48, -2.4, m.woodDark, 12);
  box(root, 0.34, 0.04, 0.46, -7.2, 1.11, -2.75, m.white);
  box(root, 0.34, 0.04, 0.46, -6.75, 1.11, -2.15, m.white, { ry: 0.22 });
  cyl(root, 0.18, 0.18, 0.22, -7.75, 1.19, -2.0, m.amberGlow, 10);
  addSign("AGGIE 21 BLACKJACK", "BLACKJACK PAYS 3:2 • SPLIT & DOUBLE", 3.6, 0.72, -7.2, 2.35, -2.4, 0, { fg: '#6ee7b7', border: '#34d399' });

  // 5. Silo Poker Oval Table (+7.2, -2.4)
  box(root, 3.3, 0.18, 1.9, 7.2, 0.96, -2.4, m.wood);
  box(root, 2.95, 0.05, 1.55, 7.2, 1.06, -2.4, m.feltBlue);
  box(root, 2.1, 0.88, 0.9, 7.2, 0.44, -2.4, m.woodDark);
  for (let k = -2; k <= 2; k++) {
    box(root, 0.28, 0.03, 0.38, 7.2 + k * 0.38, 1.11, -2.4, m.white);
  }
  cyl(root, 0.15, 0.15, 0.24, 6.3, 1.2, -2.0, m.crimsonGlow, 10);
  cyl(root, 0.15, 0.15, 0.24, 8.1, 1.2, -2.0, m.cyanGlow, 10);
  addSign("SILO CASINO POKER", "TEXAS HOLD'EM • 5-CARD DRAW", 3.6, 0.72, 7.2, 2.35, -2.4, 0, { fg: '#93c5fd', border: '#38bdf8' });

  // 6. Gunrock European Roulette (-7.2, +4.0) with spinning 3D wheel
  box(root, 3.3, 0.18, 1.85, -7.2, 0.96, 4.0, m.wood);
  box(root, 2.95, 0.05, 1.5, -7.2, 1.06, 4.0, m.felt);
  box(root, 2.1, 0.88, 0.85, -7.2, 0.44, 4.0, m.woodDark);
  cyl(root, 0.68, 0.72, 0.14, -7.95, 1.12, 4.0, m.woodDark, 20);
  const rouletteRotor = new THREE.Group();
  rouletteRotor.position.set(-7.95, 1.21, 4.0);
  root.add(rouletteRotor);
  cyl(rouletteRotor, 0.56, 0.56, 0.06, 0, 0, 0, m.crimsonGlow, 18);
  box(rouletteRotor, 0.82, 0.08, 0.08, 0, 0.07, 0, m.brass);
  box(rouletteRotor, 0.08, 0.08, 0.82, 0, 0.07, 0, m.brass);
  cyl(rouletteRotor, 0.12, 0.15, 0.22, 0, 0.12, 0, m.brass, 12);
  addSign("GUNROCK ROULETTE", "EUROPEAN SINGLE-ZERO • 35:1", 3.6, 0.72, -7.2, 2.35, 4.0, 0, { fg: '#fda4af', border: '#f43f5e' });

  // 7. Cowbell High-Low Dice Craps Pit (+7.2, +4.0)
  box(root, 3.3, 0.34, 1.85, 7.2, 0.98, 4.0, m.wood);
  box(root, 2.95, 0.06, 1.5, 7.2, 0.92, 4.0, m.feltCrimson);
  box(root, 2.2, 0.85, 0.9, 7.2, 0.42, 4.0, m.woodDark);
  box(root, 0.24, 0.24, 0.24, 6.85, 1.08, 4.0, m.white, { ry: 0.4 });
  box(root, 0.24, 0.24, 0.24, 7.35, 1.08, 3.9, m.white, { ry: -0.35 });
  addSign("COWBELL HIGH-LOW DICE", "FIELD • LUCKY 7 • SNAKE EYES", 3.6, 0.72, 7.2, 2.35, 4.0, 0, { fg: '#fcd34d', border: '#f59e0b' });

  // 8. Centerpiece Tercero Methane Multiplier Crash Kiosk (0, -0.8)
  cyl(root, 0.95, 1.05, 0.95, 0, 0.55, -0.8, m.iron, 16);
  cyl(root, 0.85, 0.85, 0.08, 0, 1.05, -0.8, m.neonPink, 16);
  const rocketPivot = new THREE.Group();
  rocketPivot.position.set(0, 1.45, -0.8);
  root.add(rocketPivot);
  cyl(rocketPivot, 0.06, 0.28, 0.82, 0, 0.2, 0, m.amberGlow, 12);
  cyl(rocketPivot, 0.32, 0.32, 0.14, 0, -0.22, 0, m.cyanGlow, 12);
  addSign("METHANE CRASH", "RIDE THE COW ROCKET · UP TO 100X", 3.2, 0.68, 0, 2.55, -0.8, 0, { fg: '#f9a8d4', border: '#ec4899' });

  // 9. Tercero Turf & Picnic Day Derby Mechanical Mini-Track (0, +4.4)
  box(root, 2.7, 0.85, 1.05, 0, 0.425, 4.4, m.woodDark);
  box(root, 2.76, 0.1, 1.12, 0, 0.88, 4.4, m.wood);
  box(root, 2.48, 0.05, 0.86, 0, 0.94, 4.4, m.felt);
  box(root, 0.05, 0.14, 0.88, -1.14, 1.0, 4.4, m.brass);
  box(root, 0.05, 0.16, 0.88, 1.14, 1.01, 4.4, m.brass);
  box(root, 2.24, 0.02, 0.025, 0, 0.975, 4.28, m.brass);
  box(root, 2.24, 0.02, 0.025, 0, 0.975, 4.52, m.brass);
  cyl(root, 0.035, 0.035, 0.34, 1.14, 1.14, 3.98, m.brass, 8);
  cyl(root, 0.035, 0.035, 0.34, 1.14, 1.14, 4.82, m.brass, 8);
  box(root, 0.05, 0.05, 0.88, 1.14, 1.3, 4.4, m.amberGlow);

  /** @type {Array<{ group: any, speed: number, offset: number }>} */
  const derbyRacers = [];
  // Lane 1: Glowing Cow Racer
  const cowRacer = new THREE.Group();
  cowRacer.position.set(0, 1.01, 4.16);
  box(cowRacer, 0.18, 0.1, 0.1, 0, 0.05, 0, m.white);
  box(cowRacer, 0.09, 0.09, 0.08, 0.11, 0.08, 0, m.cyanGlow);
  box(cowRacer, 0.03, 0.04, 0.12, 0.11, 0.13, 0, m.amberGlow);
  root.add(cowRacer);
  derbyRacers.push({ group: cowRacer, speed: 1.85, offset: 0.2 });

  // Lane 2: Glowing Dachshund Racer
  const dachshundRacer = new THREE.Group();
  dachshundRacer.position.set(0, 1.01, 4.4);
  box(dachshundRacer, 0.24, 0.07, 0.07, 0, 0.04, 0, m.crimsonGlow);
  box(dachshundRacer, 0.09, 0.07, 0.06, 0.14, 0.07, 0, m.neonPink);
  box(dachshundRacer, 0.04, 0.06, 0.09, 0.11, 0.06, 0, m.woodDark);
  root.add(dachshundRacer);
  derbyRacers.push({ group: dachshundRacer, speed: 2.15, offset: 2.1 });

  // Lane 3: Gold Trophy Racer
  const goldRacer = new THREE.Group();
  goldRacer.position.set(0, 1.01, 4.64);
  box(goldRacer, 0.19, 0.1, 0.09, 0, 0.05, 0, m.amberGlow);
  box(goldRacer, 0.08, 0.08, 0.07, 0.11, 0.085, 0, m.brass);
  cyl(goldRacer, 0.035, 0.035, 0.05, 0, 0.12, 0, m.emeraldGlow, 8);
  root.add(goldRacer);
  derbyRacers.push({ group: goldRacer, speed: 1.65, offset: 4.0 });

  addSign("TERCERO & PICNIC DERBY", "COWS & DACHSHUNDS · UP TO 28X", 3.4, 0.7, 0, 2.25, 4.4, 0, { fg: '#fde047', border: '#22c55e' });

  // 9b. Gunrock Horse Plinko Pyramid Pegboard Cabinet (-13.25, +0.8, facing East +X)
  const plinkoGroup = new THREE.Group();
  plinkoGroup.position.set(-13.25, 0, 0.8);
  plinkoGroup.rotation.y = Math.PI / 2;
  root.add(plinkoGroup);

  // Mahogany & brass cabinet (3.0m wide along world Z, 0.95m deep along world X, 3.3m tall)
  box(plinkoGroup, 3.0, 0.76, 0.95, 0, 0.38, 0, m.woodDark);
  box(plinkoGroup, 3.04, 0.08, 0.98, 0, 0.78, 0.01, m.brass);
  box(plinkoGroup, 2.98, 2.42, 0.62, 0, 2.02, -0.14, m.wood);
  box(plinkoGroup, 2.68, 2.18, 0.08, 0, 2.02, 0.16, m.iron);
  box(plinkoGroup, 0.15, 2.48, 0.76, -1.42, 2.04, 0.02, m.woodDark);
  box(plinkoGroup, 0.15, 2.48, 0.76, 1.42, 2.04, 0.02, m.woodDark);
  box(plinkoGroup, 0.05, 2.42, 0.1, -1.35, 2.04, 0.36, m.brass);
  box(plinkoGroup, 0.05, 2.42, 0.1, 1.35, 2.04, 0.36, m.brass);
  box(plinkoGroup, 3.04, 0.16, 0.86, 0, 3.24, 0.02, m.woodDark);
  box(plinkoGroup, 3.06, 0.06, 0.88, 0, 3.15, 0.03, m.brass);

  // Glowing pyramid pegs (6 rows: row + 3 pegs per row)
  const plinkoPegRows = 6;
  const plinkoPegDx = 0.28;
  const plinkoTopPegY = 2.86;
  const plinkoPegDy = 0.27;
  for (let row = 0; row < plinkoPegRows; row++) {
    const count = row + 3;
    const py = plinkoTopPegY - row * plinkoPegDy;
    for (let col = 0; col < count; col++) {
      const px = (col - (count - 1) * 0.5) * plinkoPegDx;
      cyl(plinkoGroup, 0.028, 0.028, 0.12, px, py, 0.24, (row + col) % 2 === 0 ? m.amberGlow : m.brass, 10, { rx: Math.PI / 2 });
    }
  }

  // Multiplier pockets along the base (emerald / amber / pink)
  const pocketMats = [m.neonPink, m.crimsonGlow, m.amberGlow, m.emeraldGlow, m.iron, m.emeraldGlow, m.amberGlow, m.crimsonGlow, m.neonPink];
  for (let b = 0; b < pocketMats.length; b++) {
    const bx = (b - (pocketMats.length - 1) * 0.5) * 0.27;
    box(plinkoGroup, 0.22, 0.24, 0.16, bx, 0.96, 0.24, pocketMats[b]);
    if (b < pocketMats.length - 1) {
      box(plinkoGroup, 0.03, 0.3, 0.18, bx + 0.135, 0.99, 0.25, m.brass);
    }
  }

  // Animated golden horse puck
  const plinkoPuck = new THREE.Group();
  plinkoPuck.position.set(0, 3.02, 0.29);
  plinkoGroup.add(plinkoPuck);
  cyl(plinkoPuck, 0.085, 0.085, 0.06, 0, 0, 0, m.amberGlow, 14, { rx: Math.PI / 2 });
  box(plinkoPuck, 0.075, 0.085, 0.075, 0, 0.01, 0.01, m.brass);
  box(plinkoPuck, 0.04, 0.05, 0.08, 0.025, 0.045, 0.01, m.white, { rz: -0.3 });

  addSign("GUNROCK HORSE PLINKO", "DROP THE MUSTANG · UP TO 1,000X", 3.2, 0.72, -13.12, 3.72, 0.8, Math.PI / 2, { fg: '#fde047', border: '#ff2e93' });

  // 10. Hidden Exit Door Back to Behind The Silo (0, +11.0)
  box(root, 2.8, 3.2, 0.4, 0, 1.6, halfD - 0.35, m.woodDark);
  box(root, 2.1, 2.75, 0.36, 0, 1.45, halfD - 0.3, m.iron);
  box(root, 0.36, 0.18, 0.4, 0, 2.05, halfD - 0.3, m.amberGlow);
  addSign("EXIT TO SILO ALLEY 🚪", "PRESS E TO RETURN ABOVEGROUND", 3.2, 0.65, 0, 3.55, halfD - 0.55, Math.PI, { fg: '#ffbf00', border: '#ffbf00' });

  // 11. UCU Aggie Bank VIP Gold ATM (+13.25, +0.8, facing West -X)
  const vipAtmGroup = new THREE.Group();
  vipAtmGroup.position.set(13.25, 0, 0.8);
  vipAtmGroup.rotation.y = -Math.PI / 2;
  root.add(vipAtmGroup);

  box(vipAtmGroup, 1.15, 0.14, 0.95, 0, 0.07, 0, m.iron);
  box(vipAtmGroup, 1.04, 2.1, 0.82, 0, 1.19, 0, m.navy);
  box(vipAtmGroup, 0.07, 2.04, 0.08, -0.49, 1.19, 0.39, m.brass);
  box(vipAtmGroup, 0.07, 2.04, 0.08, 0.49, 1.19, 0.39, m.brass);
  box(vipAtmGroup, 1.12, 0.14, 0.94, 0, 2.28, 0.04, m.brass);
  box(vipAtmGroup, 0.86, 0.14, 0.24, 0, 0.98, 0.44, m.brass);
  box(vipAtmGroup, 0.42, 0.04, 0.14, -0.08, 1.06, 0.45, m.iron);
  box(vipAtmGroup, 0.72, 0.52, 0.05, 0, 1.54, 0.41, m.amberGlow);
  box(vipAtmGroup, 0.62, 0.42, 0.04, 0, 1.54, 0.43, m.emeraldGlow);
  box(vipAtmGroup, 0.24, 0.08, 0.05, 0.24, 1.18, 0.42, m.emeraldGlow);
  box(vipAtmGroup, 0.46, 0.07, 0.05, 0, 0.8, 0.42, m.iron);
  box(vipAtmGroup, 0.96, 0.28, 0.36, 0, 2.5, 0.06, m.navy);
  box(vipAtmGroup, 0.98, 0.05, 0.38, 0, 2.66, 0.06, m.amberGlow);
  box(vipAtmGroup, 0.78, 0.06, 0.05, 0, 2.5, 0.25, m.amberGlow);
  addSign("$ ATM", "VIP GOLD TERMINAL", 0.9, 0.24, 13.0, 2.5, 0.8, -Math.PI / 2, { fg: '#ffbf00', border: '#6ee7b7' });
  addSign("UCU SPEAKEASY VIP ATM", "0% FEE VAULT DEPOSIT & WITHDRAW", 2.8, 0.65, 13.12, 3.35, 0.8, -Math.PI / 2, { fg: '#6ee7b7', border: '#ffbf00' });

  // Two pooled Speakeasy PointLights (off unless player is inside)
  const warmLight = new THREE.PointLight(0xffb85c, 0, 28, 1.4);
  warmLight.position.set(0, 4.2, -3.5);
  const neonLight = new THREE.PointLight(0xff5cb8, 0, 24, 1.4);
  neonLight.position.set(0, 4.0, 4.5);
  root.add(warmLight, neonLight);

  /** Helper to create an AABB collider centered at Speakeasy-local (lx, lz) */
  const boxCol = (lx, lz, w, d, label, baseY = 0, topY = 2.0) => ({
    minX: ox + lx - w * 0.5,
    maxX: ox + lx + w * 0.5,
    minZ: oz + lz - d * 0.5,
    maxZ: oz + lz + d * 0.5,
    x: ox + lx,
    z: oz + lz,
    halfX: w * 0.5,
    halfZ: d * 0.5,
    baseY,
    topY,
    height: topY - baseY,
    kind: 'box',
    label,
  });

  const circleCol = (lx, lz, radius, label, baseY = 0, topY = 1.6) => ({
    minX: ox + lx - radius,
    maxX: ox + lx + radius,
    minZ: oz + lz - radius,
    maxZ: oz + lz + radius,
    x: ox + lx,
    z: oz + lz,
    radius,
    baseY,
    topY,
    height: topY - baseY,
    kind: 'circle',
    label,
  });

  const colliders = [
    // Solid floor & ceiling slabs
    boxCol(0, 0, halfW * 2 + 2, halfD * 2 + 2, 'SPEAKEASY_FLOOR', -1.2, 0.12),
    boxCol(0, 0, halfW * 2 + 2, halfD * 2 + 2, 'SPEAKEASY_CEILING', wallH - 0.1, wallH + 1.0),
    // 4 Perimeter walls
    boxCol(0, -halfD, halfW * 2 + 1, 1.0, 'SPEAKEASY_WALL_N', 0, wallH + 0.5),
    boxCol(0, halfD, halfW * 2 + 1, 1.0, 'SPEAKEASY_WALL_S', 0, wallH + 0.5),
    boxCol(-halfW, 0, 1.0, halfD * 2 + 1, 'SPEAKEASY_WALL_W', 0, wallH + 0.5),
    boxCol(halfW, 0, 1.0, halfD * 2 + 1, 'SPEAKEASY_WALL_E', 0, wallH + 0.5),
    // Furniture & gaming tables
    boxCol(0, -9.1, 7.8, 1.5, 'SPEAKEASY_BAR', 0, 1.4),
    boxCol(-9.6, -9.2, 3.8, 1.2, 'SPEAKEASY_SLOTS_777', 0, 2.2),
    boxCol(9.6, -9.2, 3.8, 1.2, 'SPEAKEASY_SLOTS_COW', 0, 2.2),
    circleCol(-7.2, -2.4, 1.68, 'SPEAKEASY_BLACKJACK', 0, 1.25),
    boxCol(7.2, -2.4, 3.35, 1.9, 'SPEAKEASY_POKER', 0, 1.25),
    boxCol(-7.2, 4.0, 3.35, 1.9, 'SPEAKEASY_ROULETTE', 0, 1.25),
    boxCol(7.2, 4.0, 3.35, 1.9, 'SPEAKEASY_DICE', 0, 1.25),
    boxCol(0, 4.4, 2.75, 1.1, 'SPEAKEASY_DERBY', 0, 1.45),
    circleCol(0, -0.8, 1.05, 'SPEAKEASY_CRASH', 0, 2.0),
    boxCol(-13.3, 0.8, 1.05, 3.05, 'SPEAKEASY_PLINKO', 0, 3.2),
    boxCol(13.25, 0.8, 0.95, 1.15, 'SPEAKEASY_VIP_ATM', 0, 2.35),
  ];

  const interactiveZones = [
    {
      id: 'WORLD:SPEAKEASY:EXIT',
      kind: 'TELEPORT',
      x: ox + 0,
      z: oz + 9.4,
      radius: 2.8,
      teleportWorld: { ...SILO_BACK_DOOR_EXIT },
      label: 'Press E · Exit Hidden Door Back Behind The Silo 🚪',
      toast: '🚪 Stepped out the secret alley door behind The Silo!',
    },
    {
      id: 'WORLD:CASINO:BLACKJACK',
      kind: 'CASINO',
      cabinetId: 'BLACKJACK',
      x: ox - 7.2,
      z: oz - 2.4,
      radius: 3.3,
      label: 'Press E · Play Aggie 21 Blackjack (Pays 3:2) 🃏',
    },
    {
      id: 'WORLD:CASINO:POKER',
      kind: 'CASINO',
      cabinetId: 'POKER',
      x: ox + 7.2,
      z: oz - 2.4,
      radius: 3.4,
      label: "Press E · Play Silo Poker (Texas Hold'em & 5-Card Draw) ♠️",
    },
    {
      id: 'WORLD:CASINO:ROULETTE',
      kind: 'CASINO',
      cabinetId: 'ROULETTE',
      x: ox - 7.2,
      z: oz + 4.0,
      radius: 3.4,
      label: 'Press E · Spin Gunrock European Roulette (35:1) 🎡',
    },
    {
      id: 'WORLD:CASINO:DICE',
      kind: 'CASINO',
      cabinetId: 'DICE',
      x: ox + 7.2,
      z: oz + 4.0,
      radius: 3.4,
      label: 'Press E · Roll Cowbell High-Low Craps Dice 🎲',
    },
    {
      id: 'WORLD:CASINO:CRASH',
      kind: 'CASINO',
      cabinetId: 'CRASH',
      x: ox + 0,
      z: oz - 0.8,
      radius: 2.8,
      label: 'Press E · Launch Tercero Methane Multiplier Crash 🚀',
    },
    {
      id: 'WORLD:CASINO:DERBY',
      kind: 'CASINO',
      cabinetId: 'DERBY',
      x: ox + 0,
      z: oz + 4.4,
      radius: 2.9,
      label: 'Press E · Bet Tercero Cow & Picnic Day Dachshund Derby (Up to 28x) 🏇',
    },
    {
      id: 'WORLD:CASINO:PLINKO',
      kind: 'CASINO',
      cabinetId: 'PLINKO',
      x: ox - 12.2,
      z: oz + 0.8,
      radius: 2.9,
      label: 'Press E · Play Gunrock Horse Plinko (Up to 1,000x) 🐴',
    },
    {
      id: 'WORLD:SLOTS:CRAZY_HOT_777',
      kind: 'SLOTS',
      cabinetId: 'CRAZY_HOT_777',
      x: ox - 9.6,
      z: oz - 7.7,
      radius: 2.9,
      label: 'Press E · Spin Crazy Deeds Hot Cash 777 Slots 🌶️',
    },
    {
      id: 'WORLD:SLOTS:COW_JACKPOT',
      kind: 'SLOTS',
      cabinetId: 'COW_JACKPOT',
      x: ox + 9.6,
      z: oz - 7.7,
      radius: 2.9,
      label: 'Press E · Spin Tercero Cow Progressive Jackpot Slots 🐄',
    },
    {
      id: 'WORLD:SPEAKEASY:BAR',
      kind: 'BAR_DRINK',
      x: ox + 0,
      z: oz - 7.4,
      radius: 2.7,
      label: 'Press E · Order Prohibition Espresso Old Fashioned (+Sprint) 🥃',
      toast: '🥃 Ice-cold Speakeasy Espresso Old Fashioned! (+Caffeine Sprint)',
    },
    {
      id: 'WORLD:ATM:ATM_SPEAKEASY_VIP',
      kind: 'ATM',
      atmId: 'ATM_SPEAKEASY_VIP',
      name: 'Silo Speakeasy VIP Gold ATM',
      x: ox + 12.15,
      z: oz + 0.8,
      radius: 2.85,
      label: 'Press E · 🏦 Use Speakeasy VIP Gold ATM (0% Fee)',
    },
  ];

  let animTime = 0;

  /**
   * @param {number} dt
   * @param {{ x?: number, z?: number } | null} [playerState]
   */
  function update(dt, playerState = null) {
    const px = Number.isFinite(playerState?.x) ? /** @type {number} */ (playerState?.x) : 0;
    const pz = Number.isFinite(playerState?.z) ? /** @type {number} */ (playerState?.z) : 0;
    const inside = Math.hypot(px - ox, pz - oz) <= 120;
    root.visible = inside;
    warmLight.intensity = inside ? 2.8 : 0;
    neonLight.intensity = inside ? 2.1 : 0;
    if (!inside) return;

    const safeDt = Math.max(0, Math.min(0.1, Number(dt) || 0));
    animTime += safeDt;
    rouletteRotor.rotation.y += safeDt * 1.45;
    rocketPivot.position.y = 1.45 + Math.sin(animTime * 2.8) * 0.08;
    rocketPivot.rotation.y = animTime * 0.9;
    for (let i = 0; i < derbyRacers.length; i++) {
      const r = derbyRacers[i];
      const phase = animTime * r.speed + r.offset;
      r.group.position.x = Math.sin(phase) * 0.92;
      r.group.position.y = 1.01 + Math.abs(Math.sin(phase * 4.5)) * 0.035;
      r.group.rotation.y = Math.cos(phase) >= 0 ? 0 : Math.PI;
    }

    // Zig-zagging golden horse puck down the Gunrock Horse Plinko pyramid
    const plinkoCycle = (animTime * 0.52) % 1;
    const plinkoSteps = [-1, 1, 1, -1, 1, 1];
    const dropSpan = 0.84;
    if (plinkoCycle < dropSpan) {
      const norm = plinkoCycle / dropSpan;
      const segFloat = norm * plinkoSteps.length;
      const segIdx = Math.min(plinkoSteps.length - 1, Math.floor(segFloat));
      const frac = segFloat - segIdx;
      let xAccum = 0;
      for (let s = 0; s < segIdx; s++) xAccum += plinkoSteps[s] * 0.14;
      const nextX = xAccum + plinkoSteps[segIdx] * 0.14;
      const smooth = frac * frac * (3 - 2 * frac);
      const yStart = 2.94 - segIdx * 0.3;
      const yEnd = 2.94 - (segIdx + 1) * 0.3;
      plinkoPuck.position.x = xAccum + (nextX - xAccum) * smooth;
      plinkoPuck.position.y = yStart + (yEnd - yStart) * (frac * frac) + Math.sin(frac * Math.PI) * 0.09;
      plinkoPuck.rotation.z = -plinkoSteps[segIdx] * Math.sin(frac * Math.PI) * 0.35;
    } else {
      const restNorm = (plinkoCycle - dropSpan) / (1 - dropSpan);
      plinkoPuck.position.x = 0.28;
      plinkoPuck.position.y = 1.08 + Math.sin(restNorm * Math.PI * 2) * 0.03;
      plinkoPuck.rotation.z = 0;
    }
  }

  return {
    root,
    colliders,
    interactiveZones,
    update,
    dispose() {
      scene.remove(root);
      geos.forEach((g) => g.dispose?.());
      mats.forEach((mat) => mat.dispose?.());
      texs.forEach((t) => t.dispose?.());
    },
  };
}
