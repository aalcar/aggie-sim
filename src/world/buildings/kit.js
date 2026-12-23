/**
 * Shared 3D Building Assembly Kit for Aggie Simulator.
 * Converts zero-Three.js building modules into batched Three.js scene graphs,
 * CanvasTexture architectural signs, distance-culled lighting anchors, world colliders,
 * and 3D interactive zones.
 */
import * as THREE from 'three';
import { STYLE_GUIDE } from '../../../contracts/STYLE_GUIDE.js';
import { batchArchitecture } from '../architecture.js';

const P = STYLE_GUIDE.palette;

/**
 * @param {any} bumpMap
 * @param {number} bumpScale
 */
const bumpOpt = (bumpMap, bumpScale) => (bumpMap ? { bumpMap, bumpScale } : {});

/**
 * @param {number} x
 * @param {number} y
 * @param {number} seed
 */
const hash2d = (x, y, seed) => {
  let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};

/**
 * Seamless periodic 2D value noise over [0, 1)^2.
 * @param {number} u
 * @param {number} v
 * @param {number} period
 * @param {number} seed
 */
const tileNoise = (u, v, period, seed) => {
  const x = u * period;
  const y = v * period;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const ix0 = ((x0 % period) + period) % period;
  const iy0 = ((y0 % period) + period) % period;
  const ix1 = (ix0 + 1) % period;
  const iy1 = (iy0 + 1) % period;
  const n00 = hash2d(ix0, iy0, seed);
  const n10 = hash2d(ix1, iy0, seed);
  const n01 = hash2d(ix0, iy1, seed);
  const n11 = hash2d(ix1, iy1, seed);
  const nx0 = n00 + (n10 - n00) * sx;
  const nx1 = n01 + (n11 - n01) * sx;
  return nx0 + (nx1 - nx0) * sy;
};

/** @type {Readonly<Record<import('./types.js').MaterialKey, import('./types.js').MaterialKey>>} */
export const MAT_KEYS = Object.freeze({
  stucco: 'stucco',
  stuccoTrim: 'stuccoTrim',
  brick: 'brick',
  warmBrick: 'warmBrick',
  sandstone: 'sandstone',
  terracotta: 'terracotta',
  concrete: 'concrete',
  concreteDark: 'concreteDark',
  navy: 'navy',
  gold: 'gold',
  goldMetal: 'goldMetal',
  bronze: 'bronze',
  copper: 'copper',
  steel: 'steel',
  darkMetal: 'darkMetal',
  wood: 'wood',
  woodLight: 'woodLight',
  espresso: 'espresso',
  white: 'white',
  hotRed: 'hotRed',
  pubGreen: 'pubGreen',
  canopyGreen: 'canopyGreen',
  teal: 'teal',
  ochre: 'ochre',
  sage: 'sage',
  clearGlass: 'clearGlass',
  glass: 'glass',
  windowWarm: 'windowWarm',
  neonGold: 'neonGold',
  neonCyan: 'neonCyan',
  neonRed: 'neonRed',
  neonMagenta: 'neonMagenta',
  water: 'water',
  ember: 'ember',
});

/**
 * Create a single shared set of materials & cached primitive geometries for all 30 buildings.
 * @param {any} [lighting]
 */
export function createSharedBuildingResources(lighting = null) {
  /** @type {any[]} */
  const geometries = [];
  /** @type {any[]} */
  const materials = [];
  /** @type {any[]} */
  const textures = [];
  /** @type {any[]} */
  const instances = [];

  /** @param {any} g */
  const trackGeo = (g) => {
    geometries.push(g);
    return g;
  };
  /** @param {any} m */
  const trackMat = (m) => {
    materials.push(m);
    return m;
  };
  /**
   * @param {number} color
   * @param {Record<string, any>} [extra]
   */
  const std = (color, extra = {}) =>
    trackMat(
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.72,
        metalness: 0.08,
        ...extra,
      }),
    );

  const windowWarm = std(0xffdfa0, {
    emissive: 0xffc966,
    emissiveIntensity: 0.5,
    roughness: 0.3,
    metalness: 0.05,
  });
  const neonGold = std(P.aggieGold, {
    emissive: P.aggieGold,
    emissiveIntensity: 0.9,
    roughness: 0.28,
    metalness: 0.12,
  });
  const neonCyan = std(0x00e5ff, {
    emissive: 0x00e5ff,
    emissiveIntensity: 0.95,
    roughness: 0.25,
    metalness: 0.12,
  });
  const neonRed = std(0xff3b30, {
    emissive: 0xff3b30,
    emissiveIntensity: 0.9,
    roughness: 0.28,
    metalness: 0.1,
  });
  const neonMagenta = std(0xff2e93, {
    emissive: 0xff2e93,
    emissiveIntensity: 0.9,
    roughness: 0.28,
    metalness: 0.1,
  });
  const ember = std(0xff5a1f, {
    emissive: 0xff4500,
    emissiveIntensity: 0.95,
    roughness: 0.32,
    metalness: 0.06,
  });

  if (lighting && typeof lighting.registerWindowMaterial === 'function') {
    lighting.registerWindowMaterial(windowWarm, 'window');
    lighting.registerWindowMaterial(neonGold, { kind: 'neon', scale: 1.15 });
    lighting.registerWindowMaterial(neonCyan, { kind: 'neon', scale: 1.2 });
    lighting.registerWindowMaterial(neonRed, { kind: 'neon', scale: 1.15 });
    lighting.registerWindowMaterial(neonMagenta, { kind: 'neon', scale: 1.15 });
    lighting.registerWindowMaterial(ember, { kind: 'neon', scale: 1.15 });
  }

  /** @param {(data: Uint8Array, size: number) => void} fillFn */
  const makeBumpTex = (fillFn) => {
    const size = 64;
    const data = new Uint8Array(size * size * 4);
    fillFn(data, size);
    const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    textures.push(tex);
    return tex;
  };

  const brickBump = makeBumpTex((data, size) => {
    for (let py = 0; py < size; py++) {
      const row = Math.floor(py / 8);
      const ry = py & 7;
      const stagger = (row & 1) * 8;
      for (let px = 0; px < size; px++) {
        const sx = (px + stagger) & 63;
        const col = Math.floor(sx / 16);
        const rx = sx & 15;
        const grain = hash2d(px, py, 13);
        let v;
        if (ry === 0 || rx === 0) {
          v = 52 + grain * 18;
        } else {
          const brickTone = (hash2d(col, row, 11) - 0.5) * 44;
          const bevel = ry === 1 || ry === 7 || rx === 1 || rx === 15 ? -20 : 0;
          v = 186 + brickTone + bevel + (grain - 0.5) * 26;
        }
        const idx = (py * size + px) * 4;
        data[idx] = data[idx + 1] = data[idx + 2] = v;
        data[idx + 3] = 255;
      }
    }
  });

  const stuccoBump = makeBumpTex((data, size) => {
    for (let py = 0; py < size; py++) {
      const nv = py / size;
      for (let px = 0; px < size; px++) {
        const nu = px / size;
        const trowel = tileNoise(nu, nv, 6, 21) * 0.45 + tileNoise(nu, nv, 16, 22) * 0.3;
        const sand = hash2d(px, py, 23) * 0.25;
        const val = 92 + (trowel + sand) * 136;
        const idx = (py * size + px) * 4;
        data[idx] = data[idx + 1] = data[idx + 2] = val;
        data[idx + 3] = 255;
      }
    }
  });

  const concreteBump = makeBumpTex((data, size) => {
    for (let py = 0; py < size; py++) {
      const nv = py / size;
      const boardIdx = Math.floor(py / 16);
      const by = py & 15;
      const boardTone = (hash2d(boardIdx, 0, 31) - 0.5) * 18;
      for (let px = 0; px < size; px++) {
        const nu = px / size;
        const grain = hash2d(px, py, 34);
        let val;
        if (by === 0) {
          val = 58 + grain * 18;
        } else {
          const formGrain = tileNoise(nu, nv * 2, 8, 32) * 26;
          const agg = tileNoise(nu, nv, 32, 33) * 32;
          val = 132 + boardTone + formGrain + agg + (grain - 0.5) * 24;
        }
        const idx = (py * size + px) * 4;
        data[idx] = data[idx + 1] = data[idx + 2] = val;
        data[idx + 3] = 255;
      }
    }
  });

  const woodBump = makeBumpTex((data, size) => {
    for (let py = 0; py < size; py++) {
      const nv = py / size;
      const plankIdx = Math.floor(py / 16);
      const by = py & 15;
      const plankTone = (hash2d(plankIdx, 1, 42) - 0.5) * 26;
      for (let px = 0; px < size; px++) {
        const nu = px / size;
        const grain = hash2d(px, py, 43);
        let val;
        if (by === 0) {
          val = 46 + grain * 16;
        } else {
          const wave = Math.sin(nu * Math.PI * 2 + plankIdx * 1.7) * 2.2;
          const phase = (py * 2 + wave) * 0.45 + tileNoise(nu, nv, 4, 41) * 3.0;
          const ring = Math.sin(phase * 2.2) * 0.5 + 0.5;
          val = 116 + plankTone + ring * 56 + (grain - 0.5) * 20;
        }
        const idx = (py * size + px) * 4;
        data[idx] = data[idx + 1] = data[idx + 2] = val;
        data[idx + 3] = 255;
      }
    }
  });

  /** @type {Record<import('./types.js').MaterialKey, any>} */
  const matMap = {
    stucco: std(P.yoloStucco, { roughness: 0.84, ...bumpOpt(stuccoBump, 0.012) }),
    stuccoTrim: std(P.stuccoTrim, { roughness: 0.78, ...bumpOpt(stuccoBump, 0.012) }),
    brick: std(P.downtownBrick, { roughness: 0.86, ...bumpOpt(brickBump, 0.022) }),
    warmBrick: std(0xc96c4d, { roughness: 0.82, ...bumpOpt(brickBump, 0.022) }),
    sandstone: std(0xd9c39e, { roughness: 0.82, ...bumpOpt(stuccoBump, 0.012) }),
    terracotta: std(0xa34d34, { roughness: 0.78, ...bumpOpt(brickBump, 0.022) }),
    concrete: std(P.deathStarConcrete, { roughness: 0.88, ...bumpOpt(concreteBump, 0.016) }),
    concreteDark: std(P.concreteShadow, { roughness: 0.9, ...bumpOpt(concreteBump, 0.016) }),
    navy: std(P.aggieNavy, { roughness: 0.65, metalness: 0.14 }),
    gold: std(P.aggieGold, { roughness: 0.42, metalness: 0.25 }),
    goldMetal: std(0xe5b842, { roughness: 0.28, metalness: 0.78 }),
    bronze: std(0x8c6239, { roughness: 0.36, metalness: 0.72 }),
    copper: std(0xb8643a, { roughness: 0.34, metalness: 0.74 }),
    steel: std(0xb9c2cc, { roughness: 0.32, metalness: 0.78 }),
    darkMetal: std(0x282d36, { roughness: 0.45, metalness: 0.65 }),
    wood: std(0x6d472b, { roughness: 0.82, metalness: 0.04, ...bumpOpt(woodBump, 0.018) }),
    woodLight: std(0xb68a5c, { roughness: 0.76, metalness: 0.04, ...bumpOpt(woodBump, 0.018) }),
    espresso: std(0x3a2316, { roughness: 0.78, metalness: 0.05, ...bumpOpt(woodBump, 0.018) }),
    white: std(0xf4f1ea, { roughness: 0.72 }),
    hotRed: std(P.crazyHotRed, { roughness: 0.56 }),
    pubGreen: std(0x1f5c3a, { roughness: 0.68 }),
    canopyGreen: std(P.arboretumCanopy, { roughness: 0.85, metalness: 0.02 }),
    teal: std(0x1e7874, { roughness: 0.58 }),
    ochre: std(0xd6963a, { roughness: 0.74 }),
    sage: std(0x9da78c,{roughness:.91}),
    clearGlass: std(0x87cedd,{transparent:true,opacity:.17,roughness:.12,depthWrite:false}),
    glass: std(0x9bd2e6, {
      transparent: true,
      opacity: 0.56,
      roughness: 0.16,
      metalness: 0.25,
    }),
    windowWarm,
    neonGold,
    neonCyan,
    neonRed,
    neonMagenta,
    water: std(P.arboretumWater, {
      transparent: true,
      opacity: 0.78,
      roughness: 0.14,
      metalness: 0.1,
    }),
    ember,
  };

  const unitBox = trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const unitCyl = trackGeo(new THREE.CylinderGeometry(1, 1, 1, 16));
  const unitCone = trackGeo(new THREE.ConeGeometry(1, 1, 16));
  const unitSphere = trackGeo(new THREE.SphereGeometry(1, 14, 10));

  /** @type {Map<string, any>} */
  const geoCache = new Map();
  /** @type {Map<string, any>} */
  const signMatCache = new Map();

  /** @param {string} key @param {() => any} factory */
  const cachedGeo = (key, factory) => {
    let g = geoCache.get(key);
    if (!g) {
      g = trackGeo(factory());
      geoCache.set(key, g);
    }
    return g;
  };

  /** @param {number} rTop @param {number} rBot @param {number} segs */
  function getCylGeo(rTop, rBot, segs = 16) {
    const maxR = Math.max(Math.abs(rTop), Math.abs(rBot), 0.001);
    const nTop = rTop / maxR;
    const nBot = rBot / maxR;
    if (segs === 16 && Math.abs(nTop - 1) < 0.002 && Math.abs(nBot - 1) < 0.002) {
      return unitCyl;
    }
    const key = `cyl:${nTop.toFixed(3)}:${nBot.toFixed(3)}:${segs}`;
    return cachedGeo(key, () => new THREE.CylinderGeometry(nTop, nBot, 1, segs));
  }

  /** @param {number} segs */
  function getConeGeo(segs = 16) {
    if (segs === 16) return unitCone;
    return cachedGeo(`cone:${segs}`, () => new THREE.ConeGeometry(1, 1, segs));
  }

  /** @param {number} segs */
  function getSphereGeo(segs = 14) {
    if (segs === 14) return unitSphere;
    const wSegs = Math.max(6, segs);
    const hSegs = Math.max(5, Math.round(wSegs * 0.72));
    return cachedGeo(`sph:${wSegs}:${hSegs}`, () => new THREE.SphereGeometry(1, wSegs, hSegs));
  }

  /**
   * Two-sided XY ring geometry (front +Z and reversed-winding back -Z triangles)
   * so rings work with shared single-sided MeshStandardMaterials from every angle.
   * @param {number} innerR
   * @param {number} outerR
   * @param {number} [segs]
   */
  function getRingGeo(innerR, outerR, segs = 24) {
    const s = Math.max(6, Math.round(segs));
    const r0 = Math.max(0.005, Math.min(innerR, outerR - 0.005));
    const r1 = Math.max(r0 + 0.005, outerR);
    const key = `ring:${r0.toFixed(3)}:${r1.toFixed(3)}:${s}`;
    return cachedGeo(key, () => {
      const pos = [];
      const norm = [];
      const idx = [];
      // Front face (+Z)
      const frontBase = 0;
      for (let i = 0; i <= s; i++) {
        const a = (i / s) * Math.PI * 2;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        pos.push(ca * r0, sa * r0, 0, ca * r1, sa * r1, 0);
        norm.push(0, 0, 1, 0, 0, 1);
      }
      for (let i = 0; i < s; i++) {
        const b = frontBase + i * 2;
        idx.push(b, b + 1, b + 3, b, b + 3, b + 2);
      }
      // Back face (-Z)
      const backBase = pos.length / 3;
      for (let i = 0; i <= s; i++) {
        const a = (i / s) * Math.PI * 2;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        pos.push(ca * r0, sa * r0, 0, ca * r1, sa * r1, 0);
        norm.push(0, 0, -1, 0, 0, -1);
      }
      for (let i = 0; i < s; i++) {
        const b = backBase + i * 2;
        idx.push(b, b + 3, b + 1, b, b + 2, b + 3);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
      geo.setIndex(idx);
      return geo;
    });
  }

  /**
   * Extruded semicircular arch with optional straight spring legs centered at (0, 0, 0).
   * @param {number} span
   * @param {number} height
   * @param {number} thickness
   * @param {number} depth
   */
  function getArchGeo(span, height, thickness, depth) {
    const sp = Math.max(0.2, span);
    const h = Math.max(0.2, height);
    const th = Math.max(0.04, Math.min(thickness, sp * 0.44));
    const d = Math.max(0.04, depth);
    const key = `arch:${sp.toFixed(2)}:${h.toFixed(2)}:${th.toFixed(2)}:${d.toFixed(2)}`;
    return cachedGeo(key, () => {
      const outerR = sp * 0.5;
      const innerR = Math.max(0.04, outerR - th);
      const springY = Math.max(0, h - outerR);
      const shape = new THREE.Shape();
      shape.moveTo(-outerR, 0);
      if (springY > 0.001) shape.lineTo(-outerR, springY);
      shape.absarc(0, springY, outerR, Math.PI, 0, true);
      if (springY > 0.001) shape.lineTo(outerR, 0);
      shape.lineTo(innerR, 0);
      if (springY > 0.001) shape.lineTo(innerR, springY);
      shape.absarc(0, springY, innerR, 0, Math.PI, false);
      if (springY > 0.001) shape.lineTo(-innerR, 0);
      shape.closePath();

      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: d,
        bevelEnabled: false,
        curveSegments: 12,
      });
      geo.translate(0, 0, -d * 0.5);
      return geo;
    });
  }

  /**
   * Extruded triangular gable centered at (0, 0, 0) rising from y = 0 to y = rise.
   * @param {number} width
   * @param {number} rise
   * @param {number} depth
   */
  function getGableGeo(width, rise, depth) {
    const w = Math.max(0.2, width);
    const r = Math.max(0.1, rise);
    const d = Math.max(0.04, depth);
    const key = `gable:${w.toFixed(2)}:${r.toFixed(2)}:${d.toFixed(2)}`;
    return cachedGeo(key, () => {
      const shape = new THREE.Shape();
      shape.moveTo(-w * 0.5, 0);
      shape.lineTo(w * 0.5, 0);
      shape.lineTo(0, r);
      shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: d,
        bevelEnabled: false,
      });
      geo.translate(0, 0, -d * 0.5);
      return geo;
    });
  }

  function resolveMat(key) {
    if (key && typeof key === 'object' && key.isMaterial) return key;
    if (typeof key === 'string' && Object.hasOwn(matMap, key)) {
      return matMap[/** @type {import('./types.js').MaterialKey} */ (key)];
    }
    return matMap.stucco;
  }

  /**
   * @param {string} text
   * @param {string} subtext
   * @param {number} cw
   * @param {number} ch
   * @param {import('./types.js').SignOpts} opts
   */
  function getOrCreateSignMaterial(text, subtext, cw, ch, opts) {
    const bg = opts.bg || '#0b2341';
    const fg = opts.fg || '#ffbf00';
    const subColor = opts.subColor || '#f2ead9';
    const border = opts.border || '#d4a017';
    const isEmissive = opts.emissive !== false;
    const textStr = String(text || '');
    const subStr = String(subtext || '');
    const cacheKey = `${opts.paintRadius || 0}|${cw}x${ch}|${bg}|${fg}|${subColor}|${border}|${isEmissive ? 1 : 0}|${textStr}|${subStr}`;
    const existing = signMatCache.get(cacheKey);
    if (existing) return existing;

    const canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    if (opts.paintRadius) {
      ctx.fillStyle = fg;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      ctx.font = `900 ${ch}px Arial, sans-serif`;
      ctx.fillText(textStr, cw / 2, ch * .54, cw * .98);
    } else {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, cw, ch);

      const sheen = ctx.createLinearGradient(0, 0, 0, ch);
      sheen.addColorStop(0, 'rgba(255,255,255,0.12)');
      sheen.addColorStop(0.5, 'rgba(255,255,255,0.02)');
      sheen.addColorStop(1, 'rgba(0,0,0,0.18)');
      ctx.fillStyle = sheen;
      ctx.fillRect(0, 0, cw, ch);

      const pad = Math.max(4, Math.round(ch * 0.055));
      const lineW = Math.max(3, Math.round(ch * 0.045));
      ctx.strokeStyle = border;
      ctx.lineWidth = lineW;
      ctx.strokeRect(pad, pad, cw - pad * 2, ch - pad * 2);

      const innerPad = pad + lineW + Math.max(2, Math.round(ch * 0.02));
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.strokeRect(innerPad, innerPad, cw - innerPad * 2, ch - innerPad * 2);
      ctx.restore();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = 4;

      const hasSub = Boolean(subtext && subStr.trim().length > 0);
      const mainSize = Math.max(20, Math.round(ch * (hasSub ? 0.38 : 0.48)));
      ctx.font = `800 ${mainSize}px "Inter", "Segoe UI", Arial, sans-serif`;
      ctx.fillStyle = fg;
      ctx.fillText(textStr, cw * 0.5, hasSub ? ch * 0.37 : ch * 0.5, cw - pad * 5);

      if (hasSub) {
        const subSize = Math.max(12, Math.round(ch * 0.21));
        ctx.font = `600 ${subSize}px "Inter", "Segoe UI", Arial, sans-serif`;
        ctx.fillStyle = subColor;
        ctx.fillText(subStr, cw * 0.5, ch * 0.72, cw - pad * 5);
      }
      ctx.shadowBlur = 0;

    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 2;
    tex.needsUpdate = true;
    textures.push(tex);

    const faceMat = trackMat(
      isEmissive
        ? new THREE.MeshStandardMaterial({
            map: tex,
            emissiveMap: tex,
            emissive: 0xffffff,
            emissiveIntensity: 0.72,
            roughness: 0.36,
            metalness: 0.06,
          })
        : new THREE.MeshStandardMaterial({
            map: tex,
            roughness: 0.62,
            metalness: 0.06,
          }),
    );
    if (isEmissive && lighting && typeof lighting.registerWindowMaterial === 'function') {
      lighting.registerWindowMaterial(faceMat, { kind: 'neon', scale: 0.75 });
    }
    if (opts.paintRadius) faceMat.alphaTest = .35;
    signMatCache.set(cacheKey, faceMat);
    return faceMat;
  }

  /**
   * Build the sign backing immediately and defer CanvasTexture rasterization until the building enters range.
   * @param {string} text
   * @param {string} subtext
   * @param {number} width
   * @param {number} height
   * @param {import('./types.js').SignOpts} [opts]
   * @param {number} [maxCanvasWidth]
   */
  function buildSignGroup(text, subtext, width, height, opts = {}, maxCanvasWidth = 512) {
    const signGroup = new THREE.Group();
    const radius = opts.paintRadius;
    if (!radius) {
      const backing = new THREE.Mesh(unitBox, matMap.darkMetal);
      backing.scale.set(width, height, 0.06);
      backing.castShadow = false;
      backing.receiveShadow = true;
      backing.updateMatrix();
      backing.matrixAutoUpdate = false;
      signGroup.add(backing);

    }
    if (opts.ry) signGroup.rotation.y = opts.ry;

    let rasterized = false;
    function rasterize() {
      if (rasterized || typeof document === 'undefined') return;
      rasterized = true;
      const aspect = Math.max(1.2, Math.min(8, width / Math.max(0.15, height)));
      const cw = Math.min(maxCanvasWidth, width < 2.6 ? 256 : 512);
      const ch = Math.max(64, Math.round(cw / aspect));
      const faceMat = getOrCreateSignMaterial(text, subtext, cw, ch, opts);
      if (!faceMat) return;

      const faceGeo = cachedGeo(`signface:${radius || 0}:${width.toFixed(2)}:${height.toFixed(2)}`, () =>
        radius ? new THREE.CylinderGeometry(radius, radius, height, 40, 1, true, -width / (2 * radius), width / radius)
          : new THREE.PlaneGeometry(width * 0.96, height * 0.92),
      );
      const frontFace = new THREE.Mesh(faceGeo, faceMat);
      frontFace.position.z = radius ? 0 : 0.034;
      frontFace.castShadow = false;
      frontFace.receiveShadow = false;
      frontFace.updateMatrix();
      frontFace.matrixAutoUpdate = false;
      signGroup.add(frontFace);

      if (opts.doubleSide) {
        const backFace = new THREE.Mesh(faceGeo, faceMat);
        backFace.position.z = -0.034;
        backFace.rotation.y = Math.PI;
        backFace.castShadow = false;
        backFace.receiveShadow = false;
        backFace.updateMatrix();
        backFace.matrixAutoUpdate = false;
        signGroup.add(backFace);
      }

      signGroup.updateMatrix();
      signGroup.updateMatrixWorld(true);
    }

    return { signGroup, rasterize };
  }

  function dispose() {
    for (const inst of instances) {
      inst?.dispose?.();
    }
    for (const tex of textures) {
      tex?.dispose?.();
    }
    for (const mat of materials) {
      mat?.dispose?.();
    }
    for (const geo of geometries) {
      geo?.dispose?.();
    }
    geoCache.clear();
    signMatCache.clear();
  }

  return {
    matMap,
    unitBox,
    unitCyl,
    unitCone,
    unitSphere,
    getCylGeo,
    getConeGeo,
    getSphereGeo,
    getRingGeo,
    getArchGeo,
    getGableGeo,
    resolveMat,
    buildSignGroup,
    instances,
    dispose,
  };
}

/**
 * Transform local building (lx, lz) into world XZ coordinates matching group.rotation.y = yaw.
 * @param {number} ox
 * @param {number} oz
 * @param {number} yaw
 * @param {number} lx
 * @param {number} lz
 */
export function localToWorldXZ(ox, oz, yaw, lx, lz) {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  return {
    x: ox + c * lx + s * lz,
    z: oz - s * lx + c * lz,
  };
}

/**
 * Build rotated positive-area XZ rectangle collider compatible with wallDistance() & /hitboxes.
 * @param {string} label
 * @param {number} ox
 * @param {number} oz
 * @param {number} yaw
 * @param {number} baseY
 * @param {number} lx
 * @param {number} lz
 * @param {number} w
 * @param {number} d
 * @param {number} height
 * @param {number} [baseOffset]
 * @param {number} [localRy]
 */
function makeBoxCollider(label, ox, oz, yaw, baseY, lx, lz, w, d, height, baseOffset = 0, localRy = 0) {
  const center = localToWorldXZ(ox, oz, yaw, lx, lz);
  const totYaw = yaw + localRy;
  const c = Math.cos(totYaw);
  const s = Math.sin(totYaw);
  const hw = Math.max(0.15, w * 0.5);
  const hd = Math.max(0.15, d * 0.5);
  const footprint = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([ix, iz]) => [center.x + c * ix * hw + s * iz * hd, center.z - s * ix * hw + c * iz * hd]);

  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (let i = 0; i < footprint.length; i++) {
    const px = footprint[i][0];
    const pz = footprint[i][1];
    if (px < minX) minX = px;
    if (px > maxX) maxX = px;
    if (pz < minZ) minZ = pz;
    if (pz > maxZ) maxZ = pz;
  }

  const colBaseY = baseY + baseOffset;
  return {
    x: center.x,
    z: center.z,
    footprint,
    holes: [],
    minX,
    maxX,
    minZ,
    maxZ,
    baseY: colBaseY,
    topY: colBaseY + height,
    height,
    label,
  };
}

/**
 * @param {string} label
 * @param {number} ox
 * @param {number} oz
 * @param {number} yaw
 * @param {number} baseY
 * @param {number} lx
 * @param {number} lz
 * @param {number} radius
 * @param {number} height
 * @param {number} [baseOffset]
 */
function makeCircleCollider(label, ox, oz, yaw, baseY, lx, lz, radius, height, baseOffset = 0) {
  const center = localToWorldXZ(ox, oz, yaw, lx, lz);
  const r = Math.max(0.15, radius);
  const colBaseY = baseY + baseOffset;
  return {
    kind: 'circle',
    x: center.x,
    z: center.z,
    radius: r,
    minX: center.x - r,
    maxX: center.x + r,
    minZ: center.z - r,
    maxZ: center.z + r,
    baseY: colBaseY,
    topY: colBaseY + height,
    height,
    label,
  };
}

/**
 * Fast zero-Three.js metadata extraction pass for a building module (colliders, interact zones, lights).
 * Lets createBuildings() populate physics & UI immediately without allocating any 3D meshes at boot.
 * @param {{ META: import('./types.js').BuildingMeta, build: (kit: import('./types.js').BuildingKit) => void }} mod
 * @param {any} [terrain]
 */
export function extractBuildingMetadata(mod, terrain = null) {
  const meta = mod.META;
  const { x: ox, z: oz, yaw } = meta.origin;
  const rawBaseY = terrain?.getGroundHeight?.(ox, oz) ?? 0;
  const baseY = Number.isFinite(rawBaseY) ? rawBaseY : 0;

  /** @type {any[]} */
  const colliders = [];
  /** @type {any[]} */
  const cameraPanels = [];
  /** @type {any[]} */
  const interactiveZones = [];
  /** @type {Array<{ colorHex: number, intensity: number, distance: number, x: number, y: number, z: number }>} */
  const lightDescs = [];
  const noopHandle = Object.freeze({
    setPos() {},
    setRot() {},
    setScale() {},
  });

  /** @type {import('./types.js').BuildingKit} */
  const kit = {
    mats: MAT_KEYS,
    box(w, h, d, lx, ly, lz, _mat, opts = {}) {
      if (opts.solid === true) {
        const ch = opts.collideH ?? h;
        const bo = Math.max(0, ly - h * 0.5);
        colliders.push(makeBoxCollider(meta.id, ox, oz, yaw, baseY, lx, lz, w, d, ch, bo, opts.ry ?? 0));
      } else if (!opts.dynamic && !opts.rx && !opts.rz &&
          ((w>=1.2 && d>=1.2 && ly>=1.8) || (h>=1.45 && Math.max(w,d)>=1.1))) {
        // Render-only ceilings, mezzanines and partitions also block the
        // camera. Keep these out of walking, navigation and spawn checks.
        cameraPanels.push(makeBoxCollider(meta.id,ox,oz,yaw,baseY,lx,lz,w,d,h,ly-h*.5,opts.ry??0));
      }
      return noopHandle;
    },
    cyl(rTop, rBot, h, lx, ly, lz, _mat, opts = {}) {
      if (opts.solid === true) {
        const maxR = Math.max(Math.abs(rTop), Math.abs(rBot), 0.001);
        const ch = opts.collideH ?? h;
        const bo = Math.max(0, ly - h * 0.5);
        colliders.push(makeCircleCollider(meta.id, ox, oz, yaw, baseY, lx, lz, maxR, ch, bo));
      }
      return noopHandle;
    },
    cone(radius, h, lx, ly, lz, _mat, opts = {}) {
      if (opts.solid === true) {
        const ch = opts.collideH ?? h;
        const bo = Math.max(0, ly - h * 0.5);
        colliders.push(makeCircleCollider(meta.id, ox, oz, yaw, baseY, lx, lz, radius, ch, bo));
      }
      return noopHandle;
    },
    sphere(radius, lx, ly, lz, _mat, opts = {}) {
      if (opts.solid === true) {
        const syMult = opts.sy ?? 1;
        const ch = opts.collideH ?? radius * 2 * syMult;
        const bo = Math.max(0, ly - radius * syMult);
        colliders.push(makeCircleCollider(meta.id, ox, oz, yaw, baseY, lx, lz, radius, ch, bo));
      }
      return noopHandle;
    },
    ring(_innerR, outerR, lx, ly, lz, _mat, opts = {}) {
      if (opts.solid === true) {
        colliders.push(makeCircleCollider(meta.id, ox, oz, yaw, baseY, lx, lz, outerR, opts.collideH ?? 0.5, Math.max(0, ly)));
      }
      return noopHandle;
    },
    arch(span, height, _thickness, depth, lx, ly, lz, _mat, opts = {}) {
      if (opts.solid === true) {
        colliders.push(makeBoxCollider(meta.id, ox, oz, yaw, baseY, lx, lz, span, depth, opts.collideH ?? height, Math.max(0, ly), opts.ry ?? 0));
      }
    },
    gable(width, rise, depth, lx, ly, lz, _mat, opts = {}) {
      if (opts.solid === true) {
        colliders.push(makeBoxCollider(meta.id, ox, oz, yaw, baseY, lx, lz, width, depth, opts.collideH ?? rise, Math.max(0, ly), opts.ry ?? 0));
      }
    },
    sign() {
      return noopHandle;
    },
    light(colorHex, intensity, distance, lx, ly, lz) {
      const pos = localToWorldXZ(ox, oz, yaw, lx, lz);
      lightDescs.push({
        colorHex,
        intensity,
        distance,
        x: pos.x,
        y: baseY + ly,
        z: pos.z,
      });
    },
    collide(lx, lz, w, d, height = 3.0, opts = {}) {
      const baseOffset = opts.baseOffset ?? 0;
      if (opts.circleRadius && opts.circleRadius > 0) {
        colliders.push(makeCircleCollider(meta.id, ox, oz, yaw, baseY, lx, lz, opts.circleRadius, height, baseOffset));
      } else {
        colliders.push(makeBoxCollider(meta.id, ox, oz, yaw, baseY, lx, lz, w, d, height, baseOffset, 0));
      }
    },
    interact(spec) {
      const pos = localToWorldXZ(ox, oz, yaw, spec.lx, spec.lz);
      interactiveZones.push({
        ...spec,
        buildingId: meta.id,
        buildingName: meta.name,
        targetId: `WORLD:BLDG:${spec.id}`,
        x: pos.x,
        y: baseY + (spec.ly ?? 0),
        z: pos.z,
        originBaseY: baseY,
        radius: spec.radius ?? 3.4,
        yRadius: spec.yRadius ?? 3.2,
        holdDurationMs: spec.holdDurationMs ?? 0,
        cooldownMs: spec.cooldownMs ?? 6000,
        cooldownUntilMs: 0,
      });
    },
    animate() {},
  };

  mod.build(kit);
  return { meta, baseY, colliders, cameraPanels, interactiveZones, lightDescs };
}

/**
 * Instantiate one detailed building module into a Three.js scene group.
 * @param {{ META: import('./types.js').BuildingMeta, build: (kit: import('./types.js').BuildingKit) => void }} mod
 * @param {{ root: any, terrain?: any, resources: ReturnType<typeof createSharedBuildingResources>, skipMetadata?: boolean, maxSignWidth?: number }} ctx
 */
export function instantiateBuildingModule(mod, { root, terrain, resources, skipMetadata = false, maxSignWidth = 512 }) {
  const meta = mod.META;
  const { x: ox, z: oz, yaw } = meta.origin;
  const rawBaseY = terrain?.getGroundHeight?.(ox, oz) ?? 0;
  const baseY = Number.isFinite(rawBaseY) ? rawBaseY : 0;

  const group = new THREE.Group();
  group.name = `Building_${meta.id}`;
  group.position.set(ox, baseY, oz);
  group.rotation.y = yaw;
  root.add(group);

  // Two-tier sub-groups: shell (structure + marquees) renders to detailRadius; detail (micro-props/interior) within propDist
  const shellGroup = new THREE.Group();
  shellGroup.name = `${meta.id}_Shell`;
  const detailGroup = new THREE.Group();
  detailGroup.name = `${meta.id}_Detail`;
  group.add(shellGroup, detailGroup);

  /** @type {any[]} */
  const colliders = [];
  /** @type {any[]} */
  const interactiveZones = [];
  /** @type {Array<{ colorHex: number, intensity: number, distance: number, x: number, y: number, z: number }>} */
  const lightDescs = [];
  /** @type {Array<(s: import('./types.js').AnimState) => void>} */
  const animFns = [];
  /** @type {Array<() => void>} */
  const pendingShellSigns = [];
  /** @type {Array<() => void>} */
  const pendingDetailSigns = [];
  /** @type {any[]} */
  const localInstances = [];

  /**
   * @param {any} mesh
   * @param {number} baseSx
   * @param {number} baseSy
   * @param {number} baseSz
   * @param {number} lx
   * @param {number} ly
   * @param {number} lz
   * @param {import('./types.js').MeshOpts & { hintMaxDim?: number, hintVolume?: number, forceShell?: boolean }} [opts]
   * @returns {import('./types.js').MeshHandle}
   */
  function mountMesh(mesh, baseSx, baseSy, baseSz, lx, ly, lz, opts = {}) {
    mesh.position.set(lx, ly, lz);
    mesh.scale.set(baseSx, baseSy, baseSz);
    if (opts.rx) mesh.rotation.x = opts.rx;
    if (opts.ry) mesh.rotation.y = opts.ry;
    if (opts.rz) mesh.rotation.z = opts.rz;
    const effMax = opts.hintMaxDim ?? Math.max(Math.abs(baseSx), Math.abs(baseSy), Math.abs(baseSz));
    const effVol = opts.hintVolume ?? Math.abs(baseSx * baseSy * baseSz);
    const isMicroDetail = !opts.dynamic && !opts.forceShell && opts.castShadow !== true && effMax < 1.75 && effVol < 1.2;
    const mObj = mesh.material;
    const defaultCast =
      !isMicroDetail &&
      !mObj?.transparent &&
      !((mObj?.emissiveIntensity ?? 0) > 0.35) &&
      baseSy >= 1.65 &&
      Math.max(Math.abs(baseSx), Math.abs(baseSz)) >= 0.75;
    mesh.castShadow = opts.castShadow ?? defaultCast;
    mesh.receiveShadow = opts.receiveShadow ?? !isMicroDetail;
    if (opts.dynamic) {
      mesh.userData.dynamic = true;
    } else {
      mesh.updateMatrix();
      mesh.matrixAutoUpdate = false;
    }
    (isMicroDetail ? detailGroup : shellGroup).add(mesh);
    return {
      setPos(nx, ny, nz) {
        mesh.position.set(nx, ny, nz);
      },
      setRot(rx, ry, rz) {
        mesh.rotation.set(rx, ry, rz);
      },
      setScale(sx, sy, sz) {
        mesh.scale.set(baseSx * sx, baseSy * sy, baseSz * sz);
      },
    };
  }

  /** @type {import('./types.js').BuildingKit} */
  const kit = {
    mats: MAT_KEYS,

    box(w, h, d, lx, ly, lz, mat, opts = {}) {
      const mesh = new THREE.Mesh(resources.unitBox, resources.resolveMat(mat));
      if (!skipMetadata && opts.solid === true) {
        const ch = opts.collideH ?? h;
        const bo = Math.max(0, ly - h * 0.5);
        colliders.push(makeBoxCollider(meta.id, ox, oz, yaw, baseY, lx, lz, w, d, ch, bo, opts.ry ?? 0));
      }
      return mountMesh(mesh, w, h, d, lx, ly, lz, opts);
    },

    cyl(rTop, rBot, h, lx, ly, lz, mat, opts = {}) {
      const segs = opts.segs ?? 16;
      const geo = resources.getCylGeo(rTop, rBot, segs);
      const maxR = Math.max(Math.abs(rTop), Math.abs(rBot), 0.001);
      const mesh = new THREE.Mesh(geo, resources.resolveMat(mat));
      if (!skipMetadata && opts.solid === true) {
        const ch = opts.collideH ?? h;
        const bo = Math.max(0, ly - h * 0.5);
        colliders.push(makeCircleCollider(meta.id, ox, oz, yaw, baseY, lx, lz, maxR, ch, bo));
      }
      return mountMesh(mesh, maxR, h, maxR, lx, ly, lz, opts);
    },

    cone(radius, h, lx, ly, lz, mat, opts = {}) {
      const geo = resources.getConeGeo(opts.segs ?? 16);
      const mesh = new THREE.Mesh(geo, resources.resolveMat(mat));
      if (!skipMetadata && opts.solid === true) {
        const ch = opts.collideH ?? h;
        const bo = Math.max(0, ly - h * 0.5);
        colliders.push(makeCircleCollider(meta.id, ox, oz, yaw, baseY, lx, lz, radius, ch, bo));
      }
      return mountMesh(mesh, radius, h, radius, lx, ly, lz, opts);
    },

    sphere(radius, lx, ly, lz, mat, opts = {}) {
      const geo = resources.getSphereGeo(opts.segs ?? 14);
      const mesh = new THREE.Mesh(geo, resources.resolveMat(mat));
      const syMult = opts.sy ?? 1;
      if (!skipMetadata && opts.solid === true) {
        const ch = opts.collideH ?? radius * 2 * syMult;
        const bo = Math.max(0, ly - radius * syMult);
        colliders.push(makeCircleCollider(meta.id, ox, oz, yaw, baseY, lx, lz, radius, ch, bo));
      }
      return mountMesh(mesh, radius, radius * syMult, radius, lx, ly, lz, opts);
    },

    ring(innerR, outerR, lx, ly, lz, mat, opts = {}) {
      const geo = resources.getRingGeo(innerR, outerR, opts.segs ?? 24);
      const mesh = new THREE.Mesh(geo, resources.resolveMat(mat));
      if (!skipMetadata && opts.solid === true) {
        colliders.push(makeCircleCollider(meta.id, ox, oz, yaw, baseY, lx, lz, outerR, opts.collideH ?? 0.5, Math.max(0, ly)));
      }
      return mountMesh(mesh, 1, 1, 1, lx, ly, lz, { ...opts, hintMaxDim: outerR * 2, hintVolume: outerR * outerR });
    },

    arch(span, height, thickness, depth, lx, ly, lz, mat, opts = {}) {
      const geo = resources.getArchGeo(span, height, thickness, depth);
      const mesh = new THREE.Mesh(geo, resources.resolveMat(mat));
      if (!skipMetadata && opts.solid === true) {
        colliders.push(makeBoxCollider(meta.id, ox, oz, yaw, baseY, lx, lz, span, depth, opts.collideH ?? height, Math.max(0, ly), opts.ry ?? 0));
      }
      mountMesh(mesh, 1, 1, 1, lx, ly, lz, { ...opts, forceShell: true });
    },

    gable(width, rise, depth, lx, ly, lz, mat, opts = {}) {
      const geo = resources.getGableGeo(width, rise, depth);
      const mesh = new THREE.Mesh(geo, resources.resolveMat(mat));
      if (!skipMetadata && opts.solid === true) {
        colliders.push(makeBoxCollider(meta.id, ox, oz, yaw, baseY, lx, lz, width, depth, opts.collideH ?? rise, Math.max(0, ly), opts.ry ?? 0));
      }
      mountMesh(mesh, 1, 1, 1, lx, ly, lz, { ...opts, forceShell: true });
    },

    sign(text, subtext, width, height, lx, ly, lz, opts = {}) {
      const { signGroup, rasterize } = resources.buildSignGroup(text, subtext, width, height, opts, maxSignWidth);
      signGroup.position.set(lx, ly, lz);
      const isSmallSign = width < 3.2;
      (isSmallSign ? detailGroup : shellGroup).add(signGroup);
      (isSmallSign ? pendingDetailSigns : pendingShellSigns).push(rasterize);
      return {
        setPos(nx, ny, nz) {
          signGroup.position.set(nx, ny, nz);
        },
        setRot(rx, ry, rz) {
          signGroup.rotation.set(rx, ry, rz);
        },
        setScale(sx, sy, sz) {
          signGroup.scale.set(sx, sy, sz);
        },
      };
    },

    light(colorHex, intensity, distance, lx, ly, lz) {
      if (skipMetadata) return;
      const pos = localToWorldXZ(ox, oz, yaw, lx, lz);
      lightDescs.push({
        colorHex,
        intensity,
        distance,
        x: pos.x,
        y: baseY + ly,
        z: pos.z,
      });
    },

    collide(lx, lz, w, d, height = 3.0, opts = {}) {
      if (skipMetadata) return;
      const baseOffset = opts.baseOffset ?? 0;
      if (opts.circleRadius && opts.circleRadius > 0) {
        colliders.push(makeCircleCollider(meta.id, ox, oz, yaw, baseY, lx, lz, opts.circleRadius, height, baseOffset));
      } else {
        colliders.push(makeBoxCollider(meta.id, ox, oz, yaw, baseY, lx, lz, w, d, height, baseOffset, 0));
      }
    },

    interact(spec) {
      if ((spec.ly ?? 0) <= 0.6) {
        const ringMat =
          spec.tone === 'cyan' ? resources.matMap.neonCyan : resources.matMap.neonGold;
        const ringMesh = new THREE.Mesh(resources.getRingGeo(0.52, 0.68, 24), ringMat);
        mountMesh(ringMesh, 1, 1, 1, spec.lx, (spec.ly ?? 0) + 0.035, spec.lz, {
          rx: -Math.PI / 2,
          castShadow: false,
          receiveShadow: false,
          forceShell: true,
        });
      }
      if (!skipMetadata) {
        const pos = localToWorldXZ(ox, oz, yaw, spec.lx, spec.lz);
        interactiveZones.push({
          ...spec,
          buildingId: meta.id,
          buildingName: meta.name,
          targetId: `WORLD:BLDG:${spec.id}`,
          x: pos.x,
          y: baseY + (spec.ly ?? 0),
          z: pos.z,
          originBaseY: baseY,
          radius: spec.radius ?? 3.4,
          yRadius: spec.yRadius ?? 3.2,
          holdDurationMs: spec.holdDurationMs ?? 0,
          cooldownMs: spec.cooldownMs ?? 6000,
          cooldownUntilMs: 0,
        });
      }
    },

    animate(fn) {
      if (typeof fn === 'function') {
        animFns.push(fn);
      }
    },
  };

  mod.build(kit);
  batchArchitecture(shellGroup, { instances: localInstances });
  batchArchitecture(detailGroup, { instances: localInstances });
  // Small micro-props & interior furnishings never need to cast directional sun shadows
  detailGroup.traverse((obj) => {
    if (obj.isMesh || obj.isInstancedMesh) {
      obj.castShadow = false;
    }
  });
  shellGroup.updateMatrix();
  shellGroup.matrixAutoUpdate = false;
  detailGroup.updateMatrix();
  detailGroup.matrixAutoUpdate = false;
  group.updateMatrix();
  group.matrixAutoUpdate = false;
  group.updateMatrixWorld(true);

  function ensureShellSigns() {
    if (pendingShellSigns.length === 0) return;
    for (let i = 0; i < pendingShellSigns.length; i++) {
      pendingShellSigns[i]();
    }
    pendingShellSigns.length = 0;
  }

  function ensureDetailSigns() {
    if (pendingDetailSigns.length === 0) return;
    for (let i = 0; i < pendingDetailSigns.length; i++) {
      pendingDetailSigns[i]();
    }
    pendingDetailSigns.length = 0;
  }

  function disposeScene() {
    for (let i = 0; i < localInstances.length; i++) {
      localInstances[i]?.dispose?.();
    }
    localInstances.length = 0;
    pendingShellSigns.length = 0;
    pendingDetailSigns.length = 0;
    animFns.length = 0;
    root.remove(group);
  }

  return {
    meta,
    group,
    shellGroup,
    detailGroup,
    colliders,
    interactiveZones,
    lightDescs,
    animFns,
    ensureShellSigns,
    ensureDetailSigns,
    disposeScene,
    activeBoost: 0,
  };
}
