/**
 * Authentic Robert Arneson UC Davis Eggheads (1991-1994) + 6 Unique 2:00 AM Boss Rigs.
 *
 * Sculpted after the real painted-bronze California Funk-Art installations on campus:
 *  1. Bookhead (1991)                   — Shields Library Quad (only powder sky-blue Egghead, nose buried in open flat book)
 *  2. Stargazer (1994)                  — North Hall East Quad (eggshell-white, reclined skyward with carved spiral eyes)
 *  3. Yin & Yang (1992)                 — Fine Arts / Wright-Art Courtyard (sleeping horizontal head + upright lecturing head)
 *  4. Eye on Mrak / Fatal Laff (1992)   — Mrak Hall Axial Mall (upside-down on flattened crown, manic laugh vs Cyclops eye)
 *  5. See No Evil / Hear No Evil (1992) — Mrak Hall Dr Roundabout near King Hall (two earless white heads on grassy knolls)
 *  6. Omega Egghead Pantheon            — Server-wide Final Boss awakened at Main Quad Compass (12.6, 87.3) after 5/5 seals
 */
import * as THREE from 'three';
import { DavisBus, CLOCK_CONFIG } from '../../contracts/WORLD_CONTRACT.js';

export const ALL_SEALS_MASK = 31;

/** @param {number} ox @param {number} oz @param {number} yaw @param {number} lx @param {number} lz */
function localToWorldXZ(ox, oz, yaw, lx, lz) {
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  return {
    x: Number((ox + cosY * lx + sinY * lz).toFixed(2)),
    z: Number((oz - sinY * lx + cosY * lz).toFixed(2)),
  };
}

const BOOKHEAD_POS = localToWorldXZ(26.5, 166.5, 3.3605, -3.45, -0.25);
const EYE_MRAK_POS = localToWorldXZ(13.55, 475.0, 3.3656, 0, -3.45);

/**
 * @typedef {'BOOKHEAD'|'STARGAZER'|'YIN_YANG'|'EYE_ON_MRAK'|'SEE_NO_EVIL'|'FINAL_OMEGA'} EggheadBossId
 */

/** @type {readonly EggheadBossId[]} */
export const EGGHEAD_ORDER = Object.freeze([
  'BOOKHEAD',
  'STARGAZER',
  'YIN_YANG',
  'EYE_ON_MRAK',
  'SEE_NO_EVIL',
]);

/**
 * @typedef {{
 *   id: EggheadBossId,
 *   index: number,
 *   bit: number,
 *   isFinal: boolean,
 *   zoneId: string,
 *   shortName: string,
 *   fullName: string,
 *   bossTitle: string,
 *   hintText: string,
 *   blessingTitle: string,
 *   blessingSubtitle: string,
 *   blessingToast: string,
 *   x: number,
 *   z: number,
 *   yaw: number,
 *   arenaX: number,
 *   arenaZ: number,
 *   arenaRadius: number,
 *   baseHp: number,
 *   padRadius: number,
 * }} EggheadDef
 */

/** @type {Record<EggheadBossId, EggheadDef>} */
export const EGGHEAD_BY_ID = Object.freeze({
  BOOKHEAD: Object.freeze({
    id: 'BOOKHEAD',
    index: 0,
    bit: 1,
    isFinal: false,
    zoneId: 'EGGHEAD_FINALS_LUCK',
    shortName: 'Bookhead',
    fullName: 'Bookhead (1991)',
    bossTitle: 'BOOKHEAD — THE BLUE FINALS SLEEPER',
    hintText: 'Double Textbook Shockwaves • Bunny-hop (Space) both rings • Land Tricks, Orbs, Bell (H), Spray (Q)',
    blessingTitle: 'Bookhead Finals Blessing',
    blessingSubtitle: 'Robert Arneson • Bookhead (1991)',
    blessingToast: "You rubbed Bookhead's powder-blue crown for 4.0 Finals Luck (+caffeine speed boost)!",
    x: BOOKHEAD_POS.x,
    z: BOOKHEAD_POS.z,
    yaw: 3.3605,
    arenaX: 14.0,
    arenaZ: 150.0,
    arenaRadius: 26,
    baseHp: 110,
    padRadius: 1.15,
  }),
  STARGAZER: Object.freeze({
    id: 'STARGAZER',
    index: 1,
    bit: 2,
    isFinal: false,
    zoneId: 'EGGHEAD_STARGAZER',
    shortName: 'Stargazer',
    fullName: 'Stargazer (1994)',
    bossTitle: 'STARGAZER — THE NORTH HALL DAYDREAMER',
    hintText: '3-Shot Starfall Meteor Shower • Keep weaving out of reticles • Land Tricks, Orbs, Bell (H), Spray (Q)',
    blessingTitle: 'Stargazer Daydream Blessing',
    blessingSubtitle: 'Robert Arneson • North Hall Courtyard (1994)',
    blessingToast: 'Stargazer’s spiral eyes cleared your mind across East Quad (+speed surge)!',
    x: 68.0,
    z: 4.0,
    yaw: -1.35,
    arenaX: 60.0,
    arenaZ: 12.0,
    arenaRadius: 24,
    baseHp: 120,
    padRadius: 1.45,
  }),
  YIN_YANG: Object.freeze({
    id: 'YIN_YANG',
    index: 2,
    bit: 4,
    isFinal: false,
    zoneId: 'EGGHEAD_YIN_YANG',
    shortName: 'Yin & Yang',
    fullName: 'Yin & Yang (1992)',
    bossTitle: 'YIN & YANG — THE FINE ARTS TWINS',
    hintText: 'Twin Whirlwind Cross-Dashes • Sidestep double rushes • Land Tricks, Orbs, Bell (H), Spray (Q)',
    blessingTitle: 'Yin & Yang Dialogue Blessing',
    blessingSubtitle: 'Robert Arneson • Wright-Art Courtyard (1992)',
    blessingToast: 'Yang interrupted Yin long enough to hand you a creative Fine Arts sprint surge!',
    x: 122.0,
    z: 340.0,
    yaw: 0.45,
    arenaX: 120.0,
    arenaZ: 336.0,
    arenaRadius: 15,
    baseHp: 135,
    padRadius: 1.65,
  }),
  EYE_ON_MRAK: Object.freeze({
    id: 'EYE_ON_MRAK',
    index: 3,
    bit: 8,
    isFinal: false,
    zoneId: 'EGGHEAD_EYE_ON_MRAK',
    shortName: 'Eye on Mrak',
    fullName: 'Eye on Mrak (Fatal Laff, 1992)',
    bossTitle: 'EYE ON MRAK — THE FATAL LAFF CYCLOPS',
    hintText: "Rapid Pogo Rings & Chancellor's Cyclops Gaze • Jump fast rings & dodge reticles • Tricks/Orbs/Bell/Spray",
    blessingTitle: 'Eye on Mrak (Fatal Laff, 1992)',
    blessingSubtitle: 'Robert Arneson • Mrak Hall Axial Mall',
    blessingToast: "Eye on Mrak stares unblinkingly at the Chancellor's tower while laughing behind your back!",
    x: EYE_MRAK_POS.x,
    z: EYE_MRAK_POS.z,
    yaw: 3.3656,
    arenaX: 13.55,
    arenaZ: 462.0,
    arenaRadius: 15,
    baseHp: 130,
    padRadius: 1.10,
  }),
  SEE_NO_EVIL: Object.freeze({
    id: 'SEE_NO_EVIL',
    index: 4,
    bit: 16,
    isFinal: false,
    zoneId: 'EGGHEAD_SEE_NO_EVIL',
    shortName: 'See No Evil / Hear No Evil',
    fullName: 'See No Evil / Hear No Evil (1992)',
    bossTitle: 'SEE NO EVIL / HEAR NO EVIL — EARLESS TWINS',
    hintText: '🙈🙉 NO EARS (Bike Bell Immune!) • Bike Tricks deal 1.25× DMG • Grab Golden Orbs • Spray (Q)',
    blessingTitle: 'See No Evil / Hear No Evil Blessing',
    blessingSubtitle: 'Robert Arneson • King Hall Roundabout Knolls (1992)',
    blessingToast: 'The earless twins whispered a secret from the corners of their mouths (+speed boost)!',
    x: 6.0,
    z: 596.0,
    yaw: 0.18,
    arenaX: 6.0,
    arenaZ: 588.0,
    arenaRadius: 18,
    baseHp: 140,
    padRadius: 2.35,
  }),
  FINAL_OMEGA: Object.freeze({
    id: 'FINAL_OMEGA',
    index: 5,
    bit: 0,
    isFinal: true,
    zoneId: '',
    shortName: 'Omega Egghead',
    fullName: "Arneson's Omega Pantheon",
    bossTitle: '⚡ OMEGA EGGHEAD — THE SERVER FINAL EXAM ⚡',
    hintText: '⚡ SERVER FINAL RAID (MAIN QUAD) • Double Rings, 3-Shot Starfall & Twin Dash • Team Up Across Davis!',
    blessingTitle: "Arneson's Omega Pantheon",
    blessingSubtitle: 'Server-Wide Final Raid Boss',
    blessingToast: "The 5 Eggheads have merged at the Main Quad!",
    x: 12.6,
    z: 87.3,
    yaw: 0.22,
    arenaX: 12.6,
    arenaZ: 87.3,
    arenaRadius: 28,
    baseHp: 260,
    padRadius: 2.5,
  }),
});

/** @type {Record<string, EggheadDef>} */
export const EGGHEAD_BY_ZONE = Object.freeze({
  EGGHEAD_FINALS_LUCK: EGGHEAD_BY_ID.BOOKHEAD,
  EGGHEAD_STARGAZER: EGGHEAD_BY_ID.STARGAZER,
  EGGHEAD_YIN_YANG: EGGHEAD_BY_ID.YIN_YANG,
  EGGHEAD_EYE_ON_MRAK: EGGHEAD_BY_ID.EYE_ON_MRAK,
  EGGHEAD_SEE_NO_EVIL: EGGHEAD_BY_ID.SEE_NO_EVIL,
});

/** @param {number} mask */
export function countDefeatedSeals(mask) {
  let count = 0;
  for (let i = 0; i < EGGHEAD_ORDER.length; i++) {
    if ((mask & EGGHEAD_BY_ID[EGGHEAD_ORDER[i]].bit) !== 0) count++;
  }
  return count;
}

/** @param {any} raw @returns {EggheadBossId | null} */
export function sanitizeEggheadBossId(raw) {
  const s = typeof raw === 'string' ? raw.trim().toUpperCase() : '';
  return s in EGGHEAD_BY_ID ? /** @type {EggheadBossId} */ (s) : null;
}

/** @param {any} token @returns {EggheadBossId | null} */
export function resolveEggheadToken(token) {
  const clean = typeof token === 'string' ? token.trim().toLowerCase().replace(/[^a-z0-9]/g, '') : '';
  if (!clean) return null;
  if (clean === '1' || clean.includes('book') || clean.includes('shields')) return 'BOOKHEAD';
  if (clean === '2' || clean.includes('star') || clean.includes('north')) return 'STARGAZER';
  if (clean === '3' || clean.includes('yin') || clean.includes('yang') || clean.includes('art')) return 'YIN_YANG';
  if (clean === '4' || clean.includes('mrak') || clean.includes('eye') || clean.includes('fatal')) return 'EYE_ON_MRAK';
  if (clean === '5' || clean.includes('see') || clean.includes('hear') || clean.includes('evil') || clean.includes('king')) return 'SEE_NO_EVIL';
  if (clean === 'final' || clean === 'omega' || clean === 'all' || clean === 'server' || clean === '6') return 'FINAL_OMEGA';
  return null;
}

/**
 * Resolve nearest campus guardian Egghead for a world coordinate.
 * @param {number} x
 * @param {number} z
 * @returns {EggheadBossId}
 */
export function resolveNearestEggheadId(x, z) {
  let bestId = /** @type {EggheadBossId} */ ('BOOKHEAD');
  let bestDist = Infinity;
  for (let i = 0; i < EGGHEAD_ORDER.length; i++) {
    const id = EGGHEAD_ORDER[i];
    const def = EGGHEAD_BY_ID[id];
    const d = Math.hypot(x - def.x, z - def.z);
    if (d < bestDist) {
      bestDist = d;
      bestId = id;
    }
  }
  return bestId;
}

/** @param {number} v */
function smoothBell(v) {
  return Math.exp(-v * v);
}

/**
 * True vertex-sculpted Robert Arneson Egg Geometry (tapered ovoid + hand-modeled
 * clay thumb relief + sculpted brow, eye sockets, nose bulge & chin taper).
 * @param {{
 *   segW?: number,
 *   segH?: number,
 *   lumpiness?: number,
 *   flattenCrown?: boolean,
 *   hasFaceRelief?: boolean,
 *   backCyclopsRelief?: boolean,
 *   laughCheeks?: boolean,
 * }} [opts]
 */
function createArnesonEggGeometry({
  segW = 28,
  segH = 22,
  lumpiness = 0.026,
  flattenCrown = false,
  hasFaceRelief = true,
  backCyclopsRelief = false,
  laughCheeks = false,
} = {}) {
  const geo = new THREE.SphereGeometry(1, segW, segH);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);

    const u = Math.max(-1, Math.min(1, vy));
    // Authentic Hügelschäffer egg taper: fuller heavy cranium/jaw tapering toward narrow apex
    const taper = 1.0 - 0.19 * u - 0.085 * u * u;
    const flatX = 0.94;
    const depthZ = 0.98;

    let rx = vx * taper * flatX;
    let rz = vz * taper * depthZ;
    let ry = u * 1.34;

    if (flattenCrown && u > 0.74) {
      const cap = 0.74 + (u - 0.74) * 0.28;
      ry = cap * 1.34;
    }

    const rHoriz = Math.hypot(vx, vz) || 1;
    const nx = vx / rHoriz;
    const nz = vz / rHoriz;
    const frontFactor = Math.max(0, nz);
    const frontPow = frontFactor * frontFactor;

    let radialOffset =
      (Math.sin(vx * 5.4 + vy * 3.9) * Math.cos(vz * 4.8 - vy * 3.1) +
        0.55 * Math.sin(vx * 9.3 - vz * 8.1 + vy * 5.2)) *
      lumpiness;

    if (hasFaceRelief && frontFactor > 0.05) {
      // Supraorbital brow ridge
      radialOffset += 0.082 * frontPow * smoothBell((u - 0.25) / 0.11);
      // Deeply recessed twin eye sockets
      const eyeU = smoothBell((u - 0.08) / 0.12);
      const eyeLeft = smoothBell((nx + 0.34) / 0.18);
      const eyeRight = smoothBell((nx - 0.34) / 0.18);
      radialOffset -= 0.068 * frontPow * eyeU * (eyeLeft + eyeRight);
      // Cheekbone swells
      const cheekAmp = laughCheeks ? 0.095 : 0.052;
      const cheekU = smoothBell((u + 0.11) / 0.14);
      const cheekSide = smoothBell((Math.abs(nx) - 0.44) / 0.22);
      radialOffset += cheekAmp * frontPow * cheekU * cheekSide;
      // Prominent sculpted Arneson nose bridge & bulb
      const noseWidth = smoothBell(nx / 0.16);
      const noseSpan = smoothBell((u - 0.02) / 0.22);
      radialOffset += 0.105 * frontPow * noseWidth * noseSpan;
      // Subtle jaw taper / chin swell
      radialOffset += 0.045 * frontPow * smoothBell((u + 0.56) / 0.16) * smoothBell(nx / 0.34);
    }

    if (backCyclopsRelief && nz < -0.1) {
      const backPow = nz * nz;
      const center = smoothBell(nx / 0.24);
      radialOffset -= 0.075 * backPow * center * smoothBell((u - 0.06) / 0.15);
      radialOffset += 0.068 * backPow * center * smoothBell((u - 0.28) / 0.10);
    }

    const scaleBoost = 1 + radialOffset;
    rx *= scaleBoost;
    rz *= scaleBoost;

    pos.setXYZ(i, rx, ry, rz);
  }

  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Procedural chalky painted-bronze patina texture + surface relief bump map.
 * Matches Arneson's acrylic-painted bronze surfaces (off-white or Bookhead powder blue)
 * with subtle weathered bronze kiss-sheen on the crown.
 * @param {'white'|'blue'|'omega'} variant
 * @param {<T>(obj: T) => T} trackTex
 */
function createPaintedBronzeMaps(variant, trackTex) {
  const size = 128;
  const colCanvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  const bumpCanvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  if (!colCanvas || !bumpCanvas) return { map: null, bumpMap: null };

  colCanvas.width = size;
  colCanvas.height = size;
  bumpCanvas.width = size;
  bumpCanvas.height = size;

  const ctx = colCanvas.getContext('2d');
  const bCtx = bumpCanvas.getContext('2d');
  if (!ctx || !bCtx) return { map: null, bumpMap: null };

  if (variant === 'blue') {
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, '#c6baa4'); // faint rubbed warm-bronze/ivory kiss sheen at apex
    grad.addColorStop(0.18, '#a4c8df');
    grad.addColorStop(0.65, '#8fb8d4');
    grad.addColorStop(1, '#7ea7c4');
    ctx.fillStyle = grad;
  } else if (variant === 'omega') {
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, '#fff4dc');
    grad.addColorStop(0.55, '#ece4d2');
    grad.addColorStop(1, '#c9b694');
    ctx.fillStyle = grad;
  } else {
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, '#f7f4ec');
    grad.addColorStop(0.55, '#f0ece1');
    grad.addColorStop(1, '#dcd6c7');
    ctx.fillStyle = grad;
  }
  ctx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Deterministic California Funk-Art thumb-trowel marks & fine patina pores
  let seed = variant === 'blue' ? 7919 : variant === 'omega' ? 5471 : 3571;
  const nextRand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 320; i++) {
    const px = nextRand() * size;
    const py = nextRand() * size;
    const rad = 1 + nextRand() * 7;
    const dark = nextRand() > 0.45;
    if (variant === 'blue') {
      ctx.fillStyle = dark ? 'rgba(65, 92, 118, 0.08)' : 'rgba(232, 240, 246, 0.09)';
    } else if (variant === 'omega') {
      ctx.fillStyle = dark ? 'rgba(130, 95, 42, 0.11)' : 'rgba(255, 248, 224, 0.12)';
    } else {
      ctx.fillStyle = dark ? 'rgba(125, 118, 105, 0.075)' : 'rgba(255, 255, 250, 0.11)';
    }
    ctx.beginPath();
    ctx.ellipse(px, py, rad, rad * (0.55 + nextRand() * 0.5), nextRand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();

    const bumpShade = Math.round(dark ? 96 + nextRand() * 24 : 138 + nextRand() * 26);
    bCtx.fillStyle = `rgba(${bumpShade},${bumpShade},${bumpShade},0.22)`;
    bCtx.beginPath();
    bCtx.arc(px, py, rad * 0.8, 0, Math.PI * 2);
    bCtx.fill();
  }

  if (variant === 'omega') {
    ctx.strokeStyle = 'rgba(232, 174, 42, 0.85)';
    ctx.lineWidth = 1.6;
    for (let k = 0; k < 6; k++) {
      ctx.beginPath();
      let cx = 10 + k * 19;
      let cy = 0;
      ctx.moveTo(cx, cy);
      for (let step = 0; step < 8; step++) {
        cx += (nextRand() - 0.5) * 14;
        cy += size / 8;
        ctx.lineTo(cx, cy);
      }
      ctx.stroke();
    }
  }

  const map = trackTex(new THREE.CanvasTexture(colCanvas));
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;

  const bumpMap = trackTex(new THREE.CanvasTexture(bumpCanvas));
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;

  return { map, bumpMap };
}

/**
 * Open book text texture for Bookhead's flat bronze book.
 * @param {<T>(obj: T) => T} trackTex
 */
function createBookPagesTexture(trackTex) {
  const canvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  if (!canvas) return null;
  canvas.width = 128;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#ece6d8';
  ctx.fillRect(0, 0, 128, 96);

  // Subtle parchment shading along spine & ruled text blocks
  const spineGrad = ctx.createLinearGradient(54, 0, 74, 0);
  spineGrad.addColorStop(0, 'rgba(0,0,0,0)');
  spineGrad.addColorStop(0.5, 'rgba(55,48,38,0.28)');
  spineGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = spineGrad;
  ctx.fillRect(54, 0, 20, 96);

  ctx.fillStyle = 'rgba(82, 74, 62, 0.35)';
  for (let row = 10; row < 86; row += 5) {
    ctx.fillRect(9, row, 46, 1.5);
    ctx.fillRect(73, row, 46, 1.5);
  }
  const tex = trackTex(new THREE.CanvasTexture(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * @param {<T>(g: T) => T} trackGeo
 * @param {<T>(m: T) => T} trackMat
 * @param {<T>(t: T) => T} trackTex
 */
function createEggheadAssetKit(trackGeo, trackMat, trackTex) {
  const whiteMaps = createPaintedBronzeMaps('white', trackTex);
  const blueMaps = createPaintedBronzeMaps('blue', trackTex);
  /** @type {any} */
  let cachedOmegaBronze = null;
  const pageMap = createBookPagesTexture(trackTex);

  const mats = {
    whiteBronze: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf4f0e6,
        map: whiteMaps.map,
        bumpMap: whiteMaps.bumpMap,
        bumpScale: 0.018,
        roughness: 0.64,
        metalness: 0.06,
      }),
    ),
    blueBronze: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xa8cde3,
        map: blueMaps.map,
        bumpMap: blueMaps.bumpMap,
        bumpScale: 0.018,
        roughness: 0.58,
        metalness: 0.08,
      }),
    ),
    getOmegaBronze() {
      if (!cachedOmegaBronze) {
        const omegaMaps = createPaintedBronzeMaps('omega', trackTex);
        cachedOmegaBronze = trackMat(
          new THREE.MeshStandardMaterial({
            color: 0xf7efd8,
            map: omegaMaps.map,
            bumpMap: omegaMaps.bumpMap,
            bumpScale: 0.022,
            roughness: 0.42,
            metalness: 0.25,
          }),
        );
      }
      return cachedOmegaBronze;
    },
    creviceDark: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x2a2723,
        roughness: 0.72,
        metalness: 0.16,
      }),
    ),
    openPage: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf0ebe0,
        map: pageMap,
        roughness: 0.72,
        metalness: 0.05,
      }),
    ),
    bookCover: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x5c5347,
        roughness: 0.68,
        metalness: 0.22,
      }),
    ),
    bronzeDark: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x4b3a26,
        roughness: 0.45,
        metalness: 0.68,
      }),
    ),
    bronzeGold: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xc89b3c,
        roughness: 0.34,
        metalness: 0.82,
      }),
    ),
    stonePad: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x8f887b,
        roughness: 0.86,
        metalness: 0.04,
      }),
    ),
    turfMound: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x3b7334,
        roughness: 0.92,
        metalness: 0.02,
      }),
    ),
    teethWhite: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf9f6ef,
        roughness: 0.45,
        metalness: 0.04,
      }),
    ),
    irisBrown: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x3d3024,
        roughness: 0.42,
        metalness: 0.18,
      }),
    ),
    crimsonGlow: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xff3b22,
        emissive: new THREE.Color(0xff2600),
        emissiveIntensity: 2.5,
        roughness: 0.2,
      }),
    ),
    goldGlow: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffdb5c,
        emissive: new THREE.Color(0xffb700),
        emissiveIntensity: 2.6,
        roughness: 0.2,
        metalness: 0.7,
      }),
    ),
  };

  const geos = {
    eggStandard: trackGeo(createArnesonEggGeometry({ hasFaceRelief: true })),
    eggLaugh: trackGeo(
      createArnesonEggGeometry({
        flattenCrown: true,
        hasFaceRelief: true,
        backCyclopsRelief: true,
        laughCheeks: true,
      }),
    ),
    eggClean: trackGeo(createArnesonEggGeometry({ hasFaceRelief: false, lumpiness: 0.022 })),
    sphereUnit: trackGeo(new THREE.SphereGeometry(1, 16, 12)),
    boxUnit: trackGeo(new THREE.BoxGeometry(1, 1, 1)),
    cylUnit: trackGeo(new THREE.CylinderGeometry(1, 1, 1, 20)),
    torusEye: trackGeo(new THREE.TorusGeometry(0.14, 0.028, 8, 20)),
    torusInnerSpiral: trackGeo(new THREE.TorusGeometry(0.075, 0.022, 8, 16)),
    torusLip: trackGeo(new THREE.TorusGeometry(0.24, 0.048, 8, 20, Math.PI)),
    moundUnit: trackGeo(new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.5)),
  };

  return { mats, geos };
}

/**
 * Helper to attach sculpted Arneson nose, ears, eyelids, spiral eyes, or corner mouth.
 * All meshes reuse shared unit geometries from `kit.geos`.
 * @param {any} parent
 * @param {ReturnType<typeof createEggheadAssetKit>} kit
 * @param {{
 *   bodyMat: any,
 *   eyeMode: 'closed'|'spiral'|'open_left_closed_right'|'closed_left_open_right'|'laughing_squint'|'open_both',
 *   mouthMode: 'neutral'|'sleeping'|'lecturing'|'corner_left'|'corner_right'|'fatal_laff'|'roar',
 *   hasEars?: boolean,
 * }} spec
 */
function populateFacialAnatomy(parent, kit, spec) {
  const { geos, mats } = kit;
  const { bodyMat, eyeMode, mouthMode, hasEars = true } = spec;

  // Bulbous California Funk-Art nose protruding organically from the upper face mound
  const nose = new THREE.Mesh(geos.sphereUnit, bodyMat);
  nose.scale.set(0.135, 0.23, 0.175);
  nose.position.set(0, 0.02, 0.99);
  nose.rotation.x = 0.22;
  nose.castShadow = true;
  parent.add(nose);

  // Nostril shadows
  for (const side of [-1, 1]) {
    const nos = new THREE.Mesh(geos.sphereUnit, mats.creviceDark);
    nos.scale.set(0.038, 0.032, 0.045);
    nos.position.set(side * 0.068, -0.11, 1.07);
    parent.add(nos);
  }

  // Sculpted ears (strictly omitted for See No Evil / Hear No Evil!)
  if (hasEars) {
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(geos.sphereUnit, bodyMat);
      ear.scale.set(0.095, 0.22, 0.14);
      ear.position.set(side * 0.94, 0.06, 0.02);
      ear.rotation.z = side * -0.14;
      ear.castShadow = true;
      parent.add(ear);

      const earHollow = new THREE.Mesh(geos.sphereUnit, mats.creviceDark);
      earHollow.scale.set(0.04, 0.12, 0.075);
      earHollow.position.set(side * 0.985, 0.05, 0.03);
      parent.add(earHollow);
    }
  }

  // Eyes (by side: -1 left, +1 right)
  /** @type {any[]} */
  const animatedEyeParts = [];
  for (const side of [-1, 1]) {
    const ex = side * 0.34;
    const ey = 0.16;
    const ez = 0.89;

    let style = 'open';
    if (eyeMode === 'closed') style = 'closed';
    else if (eyeMode === 'spiral') style = 'spiral';
    else if (eyeMode === 'laughing_squint') style = 'squint';
    else if (eyeMode === 'open_left_closed_right') style = side < 0 ? 'open' : 'closed';
    else if (eyeMode === 'closed_left_open_right') style = side < 0 ? 'closed' : 'open';

    if (style === 'closed') {
      const lid = new THREE.Mesh(geos.sphereUnit, bodyMat);
      lid.scale.set(0.18, 0.10, 0.12);
      lid.position.set(ex, ey, ez);
      parent.add(lid);

      const seam = new THREE.Mesh(geos.torusLip, mats.creviceDark);
      seam.scale.set(0.62, 0.42, 0.65);
      seam.position.set(ex, ey - 0.02, ez + 0.095);
      seam.rotation.x = Math.PI;
      parent.add(seam);
    } else if (style === 'squint') {
      const crease = new THREE.Mesh(geos.torusLip, mats.creviceDark);
      crease.scale.set(0.68, 0.48, 0.7);
      crease.position.set(ex, ey - 0.01, ez + 0.07);
      parent.add(crease);
    } else if (style === 'spiral') {
      const socketRim = new THREE.Mesh(geos.torusEye, bodyMat);
      socketRim.scale.set(1.18, 1.05, 1.0);
      socketRim.position.set(ex, ey, ez + 0.03);
      socketRim.rotation.y = side * 0.25;
      parent.add(socketRim);

      const spiralGroup = new THREE.Group();
      spiralGroup.position.set(ex, ey, ez + 0.065);
      spiralGroup.rotation.y = side * 0.25;
      const outerCoil = new THREE.Mesh(geos.torusEye, mats.creviceDark);
      outerCoil.scale.set(0.9, 0.9, 0.85);
      const innerCoil = new THREE.Mesh(geos.torusInnerSpiral, mats.creviceDark);
      innerCoil.scale.set(0.95, 0.95, 0.9);
      const centerDot = new THREE.Mesh(geos.sphereUnit, mats.creviceDark);
      centerDot.scale.set(0.038, 0.038, 0.038);
      spiralGroup.add(outerCoil, innerCoil, centerDot);
      parent.add(spiralGroup);
      animatedEyeParts.push(spiralGroup);
    } else {
      // Realistic sculpted open eye with upper/lower eyelids & deep iris
      const sclera = new THREE.Mesh(geos.sphereUnit, mats.teethWhite);
      sclera.scale.set(0.16, 0.125, 0.11);
      sclera.position.set(ex, ey, ez + 0.01);
      parent.add(sclera);

      const iris = new THREE.Mesh(geos.sphereUnit, mats.irisBrown);
      iris.scale.set(0.088, 0.088, 0.065);
      iris.position.set(ex, ey, ez + 0.075);
      parent.add(iris);

      const pupil = new THREE.Mesh(geos.sphereUnit, mats.creviceDark);
      pupil.scale.set(0.044, 0.044, 0.05);
      pupil.position.set(ex, ey, ez + 0.102);
      parent.add(pupil);

      const upperLid = new THREE.Mesh(geos.torusLip, bodyMat);
      upperLid.scale.set(0.74, 0.55, 0.85);
      upperLid.position.set(ex, ey + 0.02, ez + 0.075);
      parent.add(upperLid);

      const lowerLid = new THREE.Mesh(geos.torusLip, bodyMat);
      lowerLid.scale.set(0.72, 0.42, 0.82);
      lowerLid.position.set(ex, ey - 0.02, ez + 0.07);
      lowerLid.rotation.z = Math.PI;
      parent.add(lowerLid);
    }
  }

  // Mouth sculptures
  if (mouthMode === 'fatal_laff') {
    const lipRim = new THREE.Mesh(geos.torusEye, bodyMat);
    lipRim.scale.set(2.35, 1.55, 1.45);
    lipRim.position.set(0, -0.46, 0.78);
    lipRim.rotation.x = 0.34;
    parent.add(lipRim);

    const cavity = new THREE.Mesh(geos.sphereUnit, mats.creviceDark);
    cavity.scale.set(0.32, 0.21, 0.12);
    cavity.position.set(0, -0.46, 0.78);
    cavity.rotation.x = 0.34;
    parent.add(cavity);

    // Sculpted row of laughing teeth
    for (let t = -3; t <= 3; t++) {
      const tooth = new THREE.Mesh(geos.boxUnit, mats.teethWhite);
      tooth.scale.set(0.062, 0.078, 0.05);
      tooth.position.set(t * 0.074, -0.37, 0.87 - Math.abs(t) * 0.012);
      tooth.rotation.x = 0.25;
      parent.add(tooth);
    }
  } else if (mouthMode === 'lecturing' || mouthMode === 'roar') {
    const lipScale = mouthMode === 'roar' ? 1.55 : 1.15;
    const lipRim = new THREE.Mesh(geos.torusEye, bodyMat);
    lipRim.scale.set(1.45 * lipScale, 1.1 * lipScale, 1.15);
    lipRim.position.set(0, -0.42, 0.82);
    lipRim.rotation.x = 0.28;
    parent.add(lipRim);

    const cavity = new THREE.Mesh(geos.sphereUnit, mats.creviceDark);
    cavity.scale.set(0.18 * lipScale, 0.13 * lipScale, 0.10);
    cavity.position.set(0, -0.42, 0.83);
    cavity.rotation.x = 0.28;
    parent.add(cavity);
  } else if (mouthMode === 'corner_left' || mouthMode === 'corner_right') {
    // Twisted side-corner speaking mouth (See No Evil / Hear No Evil)
    const dir = mouthMode === 'corner_left' ? -1 : 1;
    const lipCorner = new THREE.Mesh(geos.torusEye, bodyMat);
    lipCorner.scale.set(1.05, 0.78, 1.0);
    lipCorner.position.set(dir * 0.22, -0.42, 0.83);
    lipCorner.rotation.set(0.24, dir * 0.38, dir * 0.18);
    parent.add(lipCorner);

    const hole = new THREE.Mesh(geos.sphereUnit, mats.creviceDark);
    hole.scale.set(0.12, 0.08, 0.08);
    hole.position.set(dir * 0.22, -0.42, 0.84);
    parent.add(hole);
  } else {
    // Serene closed lip line (Bookhead / Stargazer / sleeping Yin)
    const smile = new THREE.Mesh(geos.torusLip, mats.creviceDark);
    smile.scale.set(0.88, 0.36, 0.7);
    smile.position.set(0, -0.40, 0.83);
    smile.rotation.set(Math.PI * 0.92, 0, 0);
    parent.add(smile);
  }

  return { animatedEyeParts };
}

/**
 * Adds the single realistic wide-open Cyclops eye on the -Z side of Eye on Mrak,
 * staring down Mrak Mall at Mrak Hall.
 * @param {any} parent
 * @param {ReturnType<typeof createEggheadAssetKit>} kit
 * @param {any} bodyMat
 * @param {{ glowing?: boolean }} [opts]
 */
function populateMrakCyclopsBackEye(parent, kit, bodyMat, { glowing = false } = {}) {
  const { geos, mats } = kit;
  const eyeZ = -0.92;
  const eyeY = -0.04;

  const sclera = new THREE.Mesh(geos.sphereUnit, mats.teethWhite);
  sclera.scale.set(0.32, 0.22, 0.14);
  sclera.position.set(0, eyeY, eyeZ);
  parent.add(sclera);

  const iris = new THREE.Mesh(geos.sphereUnit, glowing ? mats.crimsonGlow : mats.irisBrown);
  iris.scale.set(0.18, 0.18, 0.08);
  iris.position.set(0, eyeY, eyeZ - 0.085);
  parent.add(iris);

  const pupil = new THREE.Mesh(geos.sphereUnit, glowing ? mats.goldGlow : mats.creviceDark);
  pupil.scale.set(0.082, 0.082, 0.065);
  pupil.position.set(0, eyeY, eyeZ - 0.12);
  parent.add(pupil);

  // Heavy sculpted upper & lower bronze eyelids framing the eye
  const upperLid = new THREE.Mesh(geos.torusLip, bodyMat);
  upperLid.scale.set(1.42, 0.92, 1.15);
  upperLid.position.set(0, eyeY + 0.02, eyeZ - 0.075);
  upperLid.rotation.y = Math.PI;
  parent.add(upperLid);

  const lowerLid = new THREE.Mesh(geos.torusLip, bodyMat);
  lowerLid.scale.set(1.38, 0.72, 1.12);
  lowerLid.position.set(0, eyeY - 0.03, eyeZ - 0.075);
  lowerLid.rotation.set(0, Math.PI, Math.PI);
  parent.add(lowerLid);
}

/**
 * Flat open bronze-and-white book sculpture for Bookhead.
 * @param {ReturnType<typeof createEggheadAssetKit>} kit
 * @param {number} scale
 */
function buildFlatOpenBook(kit, scale = 1) {
  const { geos, mats } = kit;
  const book = new THREE.Group();

  const coverLeft = new THREE.Mesh(geos.boxUnit, mats.bookCover);
  coverLeft.scale.set(0.84 * scale, 0.045 * scale, 1.16 * scale);
  coverLeft.position.set(-0.42 * scale, 0.045 * scale, 0);
  coverLeft.rotation.z = -0.09;
  coverLeft.castShadow = true;
  coverLeft.receiveShadow = true;
  book.add(coverLeft);

  const coverRight = new THREE.Mesh(geos.boxUnit, mats.bookCover);
  coverRight.scale.set(0.84 * scale, 0.045 * scale, 1.16 * scale);
  coverRight.position.set(0.42 * scale, 0.045 * scale, 0);
  coverRight.rotation.z = 0.09;
  coverRight.castShadow = true;
  coverRight.receiveShadow = true;
  book.add(coverRight);

  const pagesLeft = new THREE.Mesh(geos.boxUnit, mats.openPage);
  pagesLeft.scale.set(0.76 * scale, 0.09 * scale, 1.06 * scale);
  pagesLeft.position.set(-0.39 * scale, 0.095 * scale, 0);
  pagesLeft.rotation.z = -0.10;
  pagesLeft.receiveShadow = true;
  book.add(pagesLeft);

  const pagesRight = new THREE.Mesh(geos.boxUnit, mats.openPage);
  pagesRight.scale.set(0.76 * scale, 0.09 * scale, 1.06 * scale);
  pagesRight.position.set(0.39 * scale, 0.095 * scale, 0);
  pagesRight.rotation.z = 0.10;
  pagesRight.receiveShadow = true;
  book.add(pagesRight);

  const spineGutter = new THREE.Mesh(geos.cylUnit, mats.creviceDark);
  spineGutter.scale.set(0.065 * scale, 1.08 * scale, 0.065 * scale);
  spineGutter.rotation.x = Math.PI / 2;
  spineGutter.position.set(0, 0.072 * scale, 0);
  book.add(spineGutter);

  return book;
}

/**
 * Low bronze dedication marker for the 3 standalone Egghead sites.
 * @param {ReturnType<typeof createEggheadAssetKit>} kit
 * @param {number} x
 * @param {number} z
 */
function buildLowBronzePlaque(kit, x, z) {
  const { geos, mats } = kit;
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const stone = new THREE.Mesh(geos.boxUnit, mats.stonePad);
  stone.scale.set(0.72, 0.16, 0.44);
  stone.position.set(0, 0.08, 0);
  stone.castShadow = true;
  stone.receiveShadow = true;
  g.add(stone);

  const plate = new THREE.Mesh(geos.boxUnit, mats.bronzeGold);
  plate.scale.set(0.56, 0.04, 0.30);
  plate.position.set(0, 0.17, 0.02);
  plate.rotation.x = 0.34;
  g.add(plate);

  return g;
}

/**
 * Build each of the 5 authentic campus ground-level installations.
 * @param {EggheadBossId} id
 * @param {ReturnType<typeof createEggheadAssetKit>} kit
 * @param {{ scale?: number, glowingMrakEye?: boolean }} [opts]
 */
function buildEggheadSculptureAssembly(id, kit, { scale = 1, glowingMrakEye = false } = {}) {
  const { geos, mats } = kit;
  const assembly = new THREE.Group();
  /** @type {any[]} */
  const spiralEyes = [];

  if (id === 'BOOKHEAD') {
    const book = buildFlatOpenBook(kit, 1.02 * scale);
    book.position.set(0, 0.07 * scale, 0.22 * scale);
    assembly.add(book);

    const head = new THREE.Group();
    const body = new THREE.Mesh(geos.eggStandard, mats.blueBronze);
    body.castShadow = true;
    body.receiveShadow = true;
    head.add(body);
    populateFacialAnatomy(head, kit, {
      bodyMat: mats.blueBronze,
      eyeMode: 'closed',
      mouthMode: 'sleeping',
      hasEars: true,
    });
    // Slumped face-down horizontally into the flat open book crease (NO glasses!)
    head.scale.setScalar(0.74 * scale);
    head.rotation.set(1.22, 0.05, 0.08);
    head.position.set(0, 0.88 * scale, -0.14 * scale);
    assembly.add(head);
  } else if (id === 'STARGAZER') {
    const turf = new THREE.Mesh(geos.moundUnit, mats.turfMound);
    turf.scale.set(1.52 * scale, 0.22 * scale, 1.65 * scale);
    turf.receiveShadow = true;
    assembly.add(turf);

    const head = new THREE.Group();
    const body = new THREE.Mesh(geos.eggStandard, mats.whiteBronze);
    body.castShadow = true;
    body.receiveShadow = true;
    head.add(body);
    const { animatedEyeParts } = populateFacialAnatomy(head, kit, {
      bodyMat: mats.whiteBronze,
      eyeMode: 'spiral',
      mouthMode: 'neutral',
      hasEars: true,
    });
    spiralEyes.push(...animatedEyeParts);
    // Reclined skyward pose directly on the turf mound
    head.scale.setScalar(0.82 * scale);
    head.rotation.set(-1.12, 0.0, 0.06);
    head.position.set(0, 0.86 * scale, 0.02 * scale);
    assembly.add(head);
  } else if (id === 'YIN_YANG') {
    const pad = new THREE.Mesh(geos.cylUnit, mats.stonePad);
    pad.scale.set(1.72 * scale, 0.09 * scale, 1.25 * scale);
    pad.position.set(0, 0.045 * scale, 0);
    pad.receiveShadow = true;
    assembly.add(pad);

    // Yin (left): lying peacefully on its side/ear with eyes closed
    const yin = new THREE.Group();
    const yinBody = new THREE.Mesh(geos.eggStandard, mats.whiteBronze);
    yinBody.castShadow = true;
    yinBody.receiveShadow = true;
    yin.add(yinBody);
    populateFacialAnatomy(yin, kit, {
      bodyMat: mats.whiteBronze,
      eyeMode: 'closed',
      mouthMode: 'sleeping',
      hasEars: true,
    });
    yin.scale.setScalar(0.68 * scale);
    yin.rotation.set(0.18, -0.25, 1.48);
    yin.position.set(-0.72 * scale, 0.68 * scale, 0.06 * scale);
    assembly.add(yin);

    // Yang (right): sitting upright and gesturing/talking energetically
    const yang = new THREE.Group();
    const yangBody = new THREE.Mesh(geos.eggStandard, mats.whiteBronze);
    yangBody.castShadow = true;
    yangBody.receiveShadow = true;
    yang.add(yangBody);
    populateFacialAnatomy(yang, kit, {
      bodyMat: mats.whiteBronze,
      eyeMode: 'open_both',
      mouthMode: 'lecturing',
      hasEars: true,
    });
    yang.scale.setScalar(0.72 * scale);
    yang.rotation.set(-0.12, 0.42, -0.05);
    yang.position.set(0.74 * scale, 0.94 * scale, -0.08 * scale);
    assembly.add(yang);
  } else if (id === 'EYE_ON_MRAK') {
    const head = new THREE.Group();
    const body = new THREE.Mesh(geos.eggLaugh, mats.whiteBronze);
    body.castShadow = true;
    body.receiveShadow = true;
    head.add(body);
    populateFacialAnatomy(head, kit, {
      bodyMat: mats.whiteBronze,
      eyeMode: 'laughing_squint',
      mouthMode: 'fatal_laff',
      hasEars: true,
    });
    populateMrakCyclopsBackEye(head, kit, mats.whiteBronze, { glowing: glowingMrakEye });
    // Planted UPSIDE-DOWN directly on its flattened crown at ground level
    head.scale.setScalar(0.88 * scale);
    head.rotation.set(0, 0, Math.PI);
    head.position.set(0, 1.10 * scale, 0);
    assembly.add(head);
  } else if (id === 'SEE_NO_EVIL') {
    // Two earless Eggheads perched atop two rolling grassy knolls facing each other
    const configs = [
      {
        x: -1.42 * scale,
        ry: 1.05,
        eyeMode: /** @type {'open_left_closed_right'} */ ('open_left_closed_right'),
        mouthMode: /** @type {'corner_right'} */ ('corner_right'),
      },
      {
        x: 1.42 * scale,
        ry: -1.05,
        eyeMode: /** @type {'closed_left_open_right'} */ ('closed_left_open_right'),
        mouthMode: /** @type {'corner_left'} */ ('corner_left'),
      },
    ];
    for (const cfg of configs) {
      const mound = new THREE.Mesh(geos.moundUnit, mats.turfMound);
      mound.scale.set(1.22 * scale, 0.42 * scale, 1.22 * scale);
      mound.position.set(cfg.x, 0, 0);
      mound.receiveShadow = true;
      assembly.add(mound);

      const head = new THREE.Group();
      const body = new THREE.Mesh(geos.eggStandard, mats.whiteBronze);
      body.castShadow = true;
      body.receiveShadow = true;
      head.add(body);
      populateFacialAnatomy(head, kit, {
        bodyMat: mats.whiteBronze,
        eyeMode: cfg.eyeMode,
        mouthMode: cfg.mouthMode,
        hasEars: false, // STRICTLY EARLESS per real See No Evil / Hear No Evil reference
      });
      head.scale.setScalar(0.72 * scale);
      head.rotation.set(-0.08, cfg.ry, 0);
      head.position.set(cfg.x, 1.24 * scale, 0);
      assembly.add(head);
    }
  }

  return { assembly, spiralEyes };
}

/**
 * Create all 5 ground-level campus Egghead shrines + shrine interactive zones
 * + subtle witching-hour / conquered seal beacons.
 * @param {any} scene
 * @param {{ getGroundHeight: (x: number, z: number) => number }} terrain
 * @param {{ bus?: any }} [options]
 */
export function createCampusEggheadShrines(scene, terrain, { bus = DavisBus } = {}) {
  const trackedGeos = /** @type {any[]} */ ([]);
  const trackedMats = /** @type {any[]} */ ([]);
  const trackedTexs = /** @type {any[]} */ ([]);
  const trackGeo = /** @type {<T>(g: T) => T} */ ((g) => {
    trackedGeos.push(g);
    return g;
  });
  const trackMat = /** @type {<T>(m: T) => T} */ ((m) => {
    trackedMats.push(m);
    return m;
  });
  const trackTex = /** @type {<T>(t: T) => T} */ ((t) => {
    trackedTexs.push(t);
    return t;
  });

  const kit = createEggheadAssetKit(trackGeo, trackMat, trackTex);
  const root = new THREE.Group();
  root.name = 'CampusArnesonEggheads';
  scene.add(root);

  const sealBeaconGeo = trackGeo(new THREE.TorusGeometry(0.95, 0.055, 8, 28));
  sealBeaconGeo.rotateX(Math.PI / 2);

  let currentHour = CLOCK_CONFIG.startingHour;
  let sealsMask = 0;
  let bossActive = false;

  /** @type {Array<{ def: EggheadDef, group: any, beacon: any, beaconMat: any, spiralEyes: any[] }>} */
  const shrines = [];
  /** @type {any[]} */
  const colliders = [];
  /** @type {any[]} */
  const interactiveZones = [];

  for (let i = 0; i < EGGHEAD_ORDER.length; i++) {
    const id = EGGHEAD_ORDER[i];
    const def = EGGHEAD_BY_ID[id];
    const gY = terrain?.getGroundHeight?.(def.x, def.z) ?? 0;

    const group = new THREE.Group();
    group.name = `EggheadShrine_${id}`;
    group.position.set(def.x, gY, def.z);
    group.rotation.y = def.yaw;

    const { assembly, spiralEyes } = buildEggheadSculptureAssembly(id, kit, { scale: 1.0 });
    group.add(assembly);

    if (id !== 'BOOKHEAD' && id !== 'EYE_ON_MRAK') {
      group.add(buildLowBronzePlaque(kit, 0, id === 'SEE_NO_EVIL' ? 1.55 : 1.75));
      const r = def.padRadius;
      colliders.push({
        id: `SHRINE_${id}`,
        label: def.fullName,
        kind: 'circle',
        x: def.x,
        z: def.z,
        radius: r,
        minX: def.x - r,
        maxX: def.x + r,
        minZ: def.z - r,
        maxZ: def.z + r,
        height: 2.2,
        baseY: gY,
        topY: gY + 2.2,
      });

      interactiveZones.push({
        id: def.zoneId,
        buildingId: `SHRINE_${id}`,
        buildingName: def.fullName,
        title: def.blessingTitle,
        subtitle: def.blessingSubtitle,
        toast: def.blessingToast,
        label: `Press E · ${def.shortName} Blessing`,
        x: def.x,
        y: 0,
        z: def.z,
        radius: 5.2,
        yRadius: 3.5,
        holdDurationMs: 0,
        cooldownMs: 5000,
        cooldownUntilMs: 0,
        effect: 'CAFFEINE',
        surgeSpeed: 10,
        surgeSeconds: 7,
      });
    }

    const beaconMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xf4c542,
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    const beacon = new THREE.Mesh(sealBeaconGeo, beaconMat);
    beacon.position.set(0, id === 'SEE_NO_EVIL' ? 2.45 : 2.15, 0);
    beacon.visible = false;
    group.add(beacon);

    root.add(group);
    shrines.push({ def, group, beacon, beaconMat, spiralEyes });
  }

  let rumorShown = false;

  /** @param {any} zone @param {{ player?: any, engine?: any }} [ctx] */
  function triggerZone(zone, { player = null, engine = null } = {}) {
    if (!zone) return false;
    const now = Date.now();
    if (now < (zone.cooldownUntilMs || 0)) return false;

    const is2am = Number.isFinite(currentHour) && currentHour >= 1.85 && currentHour < 4.0;
    const def = EGGHEAD_BY_ZONE[zone.id];
    if (is2am && def) {
      if (bossActive) return false;
      zone.cooldownUntilMs = now + 8000;
      engine?.addShake?.(0.75, 0.55);
      bus.emit('egghead:awaken', {
        x: def.x,
        z: def.z,
        zoneId: zone.id,
        bossId: def.id,
      });
      return true;
    }

    zone.cooldownUntilMs = now + (zone.cooldownMs ?? 5000);
    player?.applyCaffeineBoost?.();
    player?.applySpeedSurge?.(zone.surgeSpeed ?? 10, zone.surgeSeconds ?? 7);
    engine?.addShake?.(0.16, 0.14);
    bus.emit('toy:boost', { padName: zone.title });
    bus.emit('stunt:trick', { title: zone.title, subtitle: zone.subtitle, points: 140 });
    let msg = zone.toast || def?.blessingToast || '';
    if (!rumorShown) {
      rumorShown = true;
      msg = `${msg} Rumor has it: awaken all 5 Eggheads at 2:00 AM to unlock the Main Quad Final Exam...`;
    }
    bus.emit('toast', { text: msg, tone: 'good' });
    return true;
  }

  let animTime = 0;

  /** @param {number} dt @param {{ x?: number, z?: number } | null} [playerPos] */
  function update(dt, playerPos = null) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
    animTime += safeDt;
    const px = Number.isFinite(playerPos?.x) ? /** @type {number} */ (playerPos?.x) : 0;
    const pz = Number.isFinite(playerPos?.z) ? /** @type {number} */ (playerPos?.z) : 0;
    const is2am = Number.isFinite(currentHour) && currentHour >= 1.85 && currentHour < 4.0;

    for (let i = 0; i < shrines.length; i++) {
      const sh = shrines[i];
      const distSq = (px - sh.def.x) ** 2 + (pz - sh.def.z) ** 2;
      const visible = distSq <= 180 * 180;
      sh.group.visible = visible;
      if (!visible) continue;

      for (let e = 0; e < sh.spiralEyes.length; e++) {
        sh.spiralEyes[e].rotation.z = animTime * 0.45;
      }

      const conquered = (sealsMask & sh.def.bit) !== 0;
      if (conquered) {
        sh.beacon.visible = true;
        sh.beaconMat.color.setHex(0x38d97a);
        sh.beaconMat.opacity = 0.42 + Math.sin(animTime * 3.0 + i) * 0.12;
        sh.beacon.rotation.z = animTime * 0.9;
        sh.beacon.position.y = (sh.def.id === 'SEE_NO_EVIL' ? 2.45 : 2.15) + Math.sin(animTime * 2.1 + i) * 0.08;
      } else if (is2am) {
        sh.beacon.visible = true;
        sh.beaconMat.color.setHex(0xff5232);
        sh.beaconMat.opacity = 0.48 + Math.sin(animTime * 5.2 + i) * 0.22;
        sh.beacon.rotation.z = -animTime * 1.3;
        sh.beacon.position.y = (sh.def.id === 'SEE_NO_EVIL' ? 2.45 : 2.15) + Math.sin(animTime * 3.1 + i) * 0.1;
      } else {
        sh.beacon.visible = false;
      }
    }
  }

  const unsubs = [
    bus.on('time:tick', (d) => {
      if (Number.isFinite(d?.hourFloat)) currentHour = d.hourFloat;
    }),
    bus.on('egghead:sealProgress', (d) => {
      if (Number.isFinite(d?.seals)) sealsMask = Math.max(0, Math.min(ALL_SEALS_MASK, Math.round(d.seals)));
    }),
    bus.on('egghead:bossState', (d) => {
      bossActive = Boolean(d?.active);
      if (Number.isFinite(d?.seals)) sealsMask = Math.max(0, Math.min(ALL_SEALS_MASK, Math.round(d.seals)));
    }),
  ];

  return {
    root,
    colliders,
    getInteractiveZones: () => interactiveZones,
    triggerZone,
    update,
    dispose() {
      for (const off of unsubs) off();
      scene.remove(root);
      for (const g of trackedGeos) g.dispose?.();
      for (const m of trackedMats) m.dispose?.();
      for (const t of trackedTexs) t.dispose?.();
    },
  };
}

/**
 * Builds the dynamically swappable 6-variant Boss Visual Rig mounted by `src/world/entities.js`.
 * Toggles cleanly between BOOKHEAD, STARGAZER, YIN_YANG, EYE_ON_MRAK, SEE_NO_EVIL, and FINAL_OMEGA.
 * @param {any} root
 * @param {<T>(g: T) => T} trackGeo
 * @param {<T>(m: T) => T} trackMat
 * @param {<T>(t: T) => T} trackTex
 */
export function createUniqueEggheadBossRig(root, trackGeo, trackMat, trackTex) {
  /** @type {ReturnType<typeof createEggheadAssetKit> | null} */
  let kit = null;
  const group = new THREE.Group();
  group.name = 'ArnesonUniqueEggheadBoss';
  group.visible = false;

  const modelPivot = new THREE.Group();
  group.add(modelPivot);

  /** @type {Record<EggheadBossId, any>} */
  const variantGroups = /** @type {any} */ ({});
  /** @type {any[]} */
  const animatedSpiralEyes = [];
  /** @type {any[]} */
  const omegaMinis = [];
  /** @type {any} */
  let yinYangPivot = null;
  /** @type {any} */
  let skyBeamMat = null;
  /** @type {Array<{ mesh: any, offset: number }>} */
  const orbitingProps = [];
  const BOSS_SCALE = 4.6;

  function ensureKitAndShared() {
    if (kit) return kit;
    kit = createEggheadAssetKit(trackGeo, trackMat, trackTex);
    const { mats } = kit;
    const starShardGeo = trackGeo(new THREE.OctahedronGeometry(0.75, 0));
    for (let i = 0; i < 3; i++) {
      const prop = new THREE.Group();
      const book = buildFlatOpenBook(kit, 0.82);
      prop.add(book);
      const shard = new THREE.Mesh(starShardGeo, mats.goldGlow);
      shard.visible = false;
      prop.add(shard);
      group.add(prop);
      orbitingProps.push({ mesh: prop, offset: (i * Math.PI * 2) / 3 });
    }
    return kit;
  }

  /** @param {EggheadBossId} bossId */
  function ensureVariantGroup(bossId) {
    if (variantGroups[bossId]) return variantGroups[bossId];
    const activeKit = ensureKitAndShared();
    const { geos, mats } = activeKit;

    if (bossId === 'FINAL_OMEGA') {
      const omegaGroup = new THREE.Group();
      omegaGroup.visible = false;

      const omegaPlinth = new THREE.Mesh(geos.cylUnit, mats.bronzeDark);
      omegaPlinth.scale.set(4.1, 1.3, 4.1);
      omegaPlinth.position.y = 0.65;
      omegaGroup.add(omegaPlinth);

      const omegaCrownRing = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(4.2, 0.24, 10, 32)),
        mats.bronzeGold,
      );
      omegaCrownRing.rotation.x = Math.PI / 2;
      omegaCrownRing.position.y = 1.32;
      omegaGroup.add(omegaCrownRing);

      const omegaBronzeMat = mats.getOmegaBronze();
      const omegaHead = new THREE.Group();
      const omegaBody = new THREE.Mesh(geos.eggStandard, omegaBronzeMat);
      omegaBody.castShadow = true;
      omegaHead.add(omegaBody);
      const { animatedEyeParts: omegaEyes } = populateFacialAnatomy(omegaHead, activeKit, {
        bodyMat: omegaBronzeMat,
        eyeMode: 'spiral',
        mouthMode: 'roar',
        hasEars: true,
      });
      animatedSpiralEyes.push(...omegaEyes);

      const thirdEye = new THREE.Mesh(geos.sphereUnit, mats.crimsonGlow);
      thirdEye.scale.set(0.20, 0.16, 0.12);
      thirdEye.position.set(0, 0.44, 0.85);
      const thirdPupil = new THREE.Mesh(geos.sphereUnit, mats.goldGlow);
      thirdPupil.scale.set(0.085, 0.085, 0.085);
      thirdPupil.position.set(0, 0.44, 0.92);
      omegaHead.add(thirdEye, thirdPupil);

      omegaHead.scale.setScalar(5.85);
      omegaHead.position.set(0, 8.9, 0);
      omegaGroup.add(omegaHead);

      for (let i = 0; i < EGGHEAD_ORDER.length; i++) {
        const subId = EGGHEAD_ORDER[i];
        const miniHolder = new THREE.Group();
        const { assembly } = buildEggheadSculptureAssembly(subId, activeKit, {
          scale: subId === 'SEE_NO_EVIL' ? 0.52 : 0.72,
          glowingMrakEye: true,
        });
        miniHolder.add(assembly);
        omegaGroup.add(miniHolder);
        omegaMinis.push(miniHolder);
      }

      const skyBeamGeo = trackGeo(new THREE.CylinderGeometry(1.1, 2.8, 140, 16, 1, true));
      skyBeamMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xffd24a,
          transparent: true,
          opacity: 0.16,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      const skyBeam = new THREE.Mesh(skyBeamGeo, skyBeamMat);
      skyBeam.position.y = 74;
      omegaGroup.add(skyBeam);

      modelPivot.add(omegaGroup);
      variantGroups.FINAL_OMEGA = omegaGroup;
      return omegaGroup;
    }

    const vGroup = new THREE.Group();
    vGroup.visible = false;
    const { assembly, spiralEyes } = buildEggheadSculptureAssembly(bossId, activeKit, {
      scale: BOSS_SCALE,
      glowingMrakEye: true,
    });
    animatedSpiralEyes.push(...spiralEyes);
    vGroup.add(assembly);
    if (bossId === 'YIN_YANG') {
      yinYangPivot = assembly;
    }
    modelPivot.add(vGroup);
    variantGroups[bossId] = vGroup;
    return vGroup;
  }

  const glow = new THREE.PointLight(0xffaa22, 0, 65, 1.5);
  glow.position.set(0, 8.5, 4.5);
  glow.visible = false;
  group.add(glow);

  root.add(group);

  // Twin Shockwave Rings (1 primary + 1 staggered aftershock for Bookhead & Final Omega)
  const shockwaveGeo = trackGeo(new THREE.TorusGeometry(1, 0.11, 8, 40));
  const makeShockwave = (colorHex) => {
    const mat = trackMat(
      new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    const mesh = new THREE.Mesh(shockwaveGeo, mat);
    mesh.rotation.x = Math.PI / 2;
    mesh.visible = false;
    root.add(mesh);
    return { mesh, mat };
  };
  const sw1 = makeShockwave(0xffd040);
  const sw2 = makeShockwave(0x64d2ff);

  // Target Reticle
  const reticleGroup = new THREE.Group();
  reticleGroup.visible = false;
  const reticleDiscGeo = trackGeo(new THREE.CircleGeometry(1, 32));
  reticleDiscGeo.rotateX(-Math.PI / 2);
  const reticleDiscMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff2d20,
      transparent: true,
      opacity: 0.26,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  reticleGroup.add(new THREE.Mesh(reticleDiscGeo, reticleDiscMat));

  const reticleRimGeo = trackGeo(new THREE.TorusGeometry(1, 0.05, 8, 36));
  reticleRimGeo.rotateX(Math.PI / 2);
  const reticleRimMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffcf40,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const reticleRim = new THREE.Mesh(reticleRimGeo, reticleRimMat);
  reticleRim.position.y = 0.04;
  reticleGroup.add(reticleRim);
  root.add(reticleGroup);

  // 4 Reusable Golden Scantron Relic Orbs
  const orbCrystalGeo = trackGeo(new THREE.IcosahedronGeometry(0.68, 0));
  const orbCrystalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffe066,
      emissive: new THREE.Color(0xffb300),
      emissiveIntensity: 2.2,
      roughness: 0.15,
      metalness: 0.65,
    }),
  );
  const orbAuraGeo = trackGeo(new THREE.TorusGeometry(1.15, 0.08, 8, 28));
  orbAuraGeo.rotateX(Math.PI / 2);
  const orbAuraMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x32d7ff,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const orbs = [];
  for (let i = 0; i < 4; i++) {
    const orbGroup = new THREE.Group();
    orbGroup.visible = false;
    const crystal = new THREE.Mesh(orbCrystalGeo, orbCrystalMat);
    crystal.position.y = 1.15;
    orbGroup.add(crystal);
    const aura = new THREE.Mesh(orbAuraGeo, orbAuraMat);
    aura.position.y = 0.12;
    orbGroup.add(aura);
    root.add(orbGroup);
    orbs.push({
      group: orbGroup,
      crystal,
      aura,
      active: false,
      x: 0,
      z: 0,
      bobPhase: i * 1.57,
    });
  }

  /** @type {EggheadBossId} */
  let activeVariant = 'BOOKHEAD';

  /** @param {EggheadBossId} bossId */
  function setVariant(bossId) {
    activeVariant = bossId in EGGHEAD_BY_ID ? bossId : 'BOOKHEAD';
    ensureVariantGroup(activeVariant);
    const keys = /** @type {EggheadBossId[]} */ (Object.keys(variantGroups));
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      variantGroups[k].visible = k === activeVariant;
    }
    const useStarShards = activeVariant === 'STARGAZER' || activeVariant === 'FINAL_OMEGA';
    const showOrbitProps = activeVariant === 'BOOKHEAD' || useStarShards;
    for (let i = 0; i < orbitingProps.length; i++) {
      const prop = orbitingProps[i].mesh;
      prop.visible = showOrbitProps;
      prop.children[0].visible = activeVariant === 'BOOKHEAD';
      prop.children[1].visible = useStarShards;
    }
  }

  /** @param {number} animT @param {number} dt @param {boolean} dizzy @param {number} hitFlash */
  function animateVariant(animT, dt, dizzy, hitFlash) {
    if (!kit) return;
    const speedMult = dizzy ? 0.35 : 1.0;

    for (let i = 0; i < animatedSpiralEyes.length; i++) {
      animatedSpiralEyes[i].rotation.z += dt * 1.8 * speedMult;
    }

    if (yinYangPivot && activeVariant === 'YIN_YANG') {
      yinYangPivot.rotation.y += dt * (dizzy ? 0.5 : 2.1);
    }

    const orbitRadius = activeVariant === 'FINAL_OMEGA' ? 7.6 : 5.4;
    const orbitHeight = activeVariant === 'FINAL_OMEGA' ? 9.5 : 5.4;
    for (let i = 0; i < orbitingProps.length; i++) {
      const p = orbitingProps[i];
      if (!p.mesh.visible) continue;
      const ang = animT * 1.75 * speedMult + p.offset;
      p.mesh.position.set(
        Math.cos(ang) * orbitRadius,
        orbitHeight + Math.sin(animT * 2.4 + p.offset) * 0.9,
        Math.sin(ang) * orbitRadius,
      );
      p.mesh.rotation.y = -ang;
      p.mesh.rotation.x = Math.sin(animT * 2 + p.offset) * 0.25;
    }

    if (activeVariant === 'FINAL_OMEGA') {
      for (let i = 0; i < omegaMinis.length; i++) {
        const ang = animT * 0.95 * speedMult + (i * Math.PI * 2) / omegaMinis.length;
        const m = omegaMinis[i];
        m.position.set(
          Math.cos(ang) * 7.2,
          14.8 + Math.sin(animT * 2.2 + i) * 0.75,
          Math.sin(ang) * 7.2,
        );
        m.rotation.y = -ang + Math.PI * 0.5;
      }
      if (skyBeamMat) skyBeamMat.opacity = 0.13 + Math.sin(animT * 4.5) * 0.05;
    }

    const flashBoost = hitFlash > 0 ? 2.8 : 0;
    kit.mats.crimsonGlow.emissiveIntensity = (dizzy ? 0.9 : 2.4 + Math.sin(animT * 7) * 0.5) + flashBoost;
    kit.mats.goldGlow.emissiveIntensity = (dizzy ? 1.1 : 2.6) + flashBoost;
    glow.intensity = dizzy ? 20 : (activeVariant === 'FINAL_OMEGA' ? 68 : 42) + Math.sin(animT * 6) * 10;
  }

  return {
    group,
    glow,
    shockwaveRing: sw1.mesh,
    shockwaveMat: sw1.mat,
    shockwaveRing2: sw2.mesh,
    shockwaveMat2: sw2.mat,
    reticleGroup,
    reticleDiscMat,
    reticleRimMat,
    orbs,
    setVariant,
    animateVariant,
  };
}
