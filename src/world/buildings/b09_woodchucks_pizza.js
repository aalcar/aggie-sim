/**
 * Architect 09 — Woodchuck's Brick-Oven Pizzeria & Slice Window (238 G St.)
 * Interior wood-fired terracotta oven, oak log stack, marble dough prep slab,
 * and exterior north-side walk-up slice warming counter.
 *
 * Pure data/kit module — zero `'three'` imports.
 */

import { STORE_PLACEMENTS } from '../storefronts.js';

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B09_WOODCHUCKS_PIZZA',
  slug: 'b09_woodchucks_pizza',
  name: "Woodchuck's Brick-Oven Pizzeria & Slice Window",
  district: 'DOWNTOWN_DAVIS',
  campusId: null,
  origin: STORE_PLACEMENTS.WOODCHUCKS_PIZZA,
  detailRadius: 240,
  architecturalStyle: 'Contemporary G Street Brick-Oven Pizzeria',
  references: Object.freeze([
    'https://www.comingsandgoings.news/p/frustrations-rise-over-g-street-patios',
    'https://www.davis-central.com/redbrick',
    'https://www.comingsandgoings.news/p/g-street-transformation-will-begin',
  ]),
});

/**
 * Build Woodchuck's interior brick-oven hearth & exterior walk-up slice window.
 * @param {import('./types.js').BuildingKit} kit
 */
export function build(kit) {
  const m = kit.mats;

  // =========================================================================
  // 1. INTERIOR HEARTH, PREP SLAB & PENDANTS (solid: false, NO colliders)
  //    Bounds: lx in [3.4 .. 5.6], lz in [-2.6 .. 2.6], ly in [0 .. 3.8]
  //    Keeps the register (lx ~ 1.38) and rear restroom path completely open.
  // =========================================================================
  buildInteriorOven(kit, m);
  buildFirewoodRack(kit, m);
  buildMarblePrepSlab(kit, m);
  buildInteriorPendants(kit, m);

  // =========================================================================
  // 2. EXTERIOR NORTH-SIDE WALK-UP SLICE WARMING COUNTER
  //    Bounds: lx in [-2.4 .. -0.6], lz in [-7.8 .. -7.1] (outside north wall)
  // =========================================================================
  buildSliceWindow(kit, m);

  // =========================================================================
  // 3. INTERACTION REGISTRATION
  // =========================================================================
  kit.interact({
    id: 'WOODCHUCKS_SLICE',
    lx: -2.4,
    lz: -7.2,
    radius: 2.8,
    holdDurationMs: 800,
    effect: 'SPEED_SURGE',
    surgeSpeed: 10,
    surgeSeconds: 6,
    label: 'Hold E: Grab Fresh Wood-Fired Pepperoni Slice',
    title: '🍕 WOOD-FIRED SLICE FRESH!',
    subtitle: "238 G St. • 900°F Oak-Fired Brick Oven",
    toast: "🍕 Piping-hot wood-fired slice straight out of Woodchuck's 900°F oak hearth!",
    tone: 'orange',
  });
}

/**
 * Domed terracotta & brick wood-fired oven at (lx = 4.6, lz = 0), copper flue,
 * flickering ember firebox, and leaning wooden pizza peels.
 * @param {import('./types.js').BuildingKit} kit
 * @param {Record<import('./types.js').MaterialKey, import('./types.js').MaterialKey>} m
 */
function buildInteriorOven(kit, m) {
  const ox = 4.6;
  const oz = 0;

  // Brick pedestal base & front wood-storage alcove facing -X
  kit.box(1.16, 0.90, 1.60, ox + 0.18, 0.45, oz, m.brick, { solid: false });
  kit.box(0.40, 0.88, 0.34, ox - 0.56, 0.44, oz - 0.62, m.warmBrick, { solid: false });
  kit.box(0.40, 0.88, 0.34, ox - 0.56, 0.44, oz + 0.62, m.warmBrick, { solid: false });
  kit.box(0.32, 0.12, 0.92, ox - 0.56, 0.84, oz, m.warmBrick, { solid: false });
  kit.box(0.18, 0.76, 0.90, ox - 0.42, 0.38, oz, m.concreteDark, { solid: false });

  // Neat stack of split oak logs tucked inside the under-hearth alcove
  placeLogStack(kit, m, ox - 0.54, 0.12, oz, 3, 2, 0.22, 0.44);

  // Sandstone hearth deck & dark metal lip
  kit.box(1.74, 0.12, 1.72, ox - 0.10, 0.96, oz, m.sandstone, { solid: false });
  kit.box(1.78, 0.04, 1.76, ox - 0.10, 0.91, oz, m.darkMetal, { solid: false });

  // Domed terracotta oven shell
  kit.cyl(0.76, 0.80, 0.38, ox, 1.21, oz, m.terracotta, { segs: 16, solid: false });
  kit.cyl(0.81, 0.81, 0.08, ox, 1.40, oz, m.warmBrick, { segs: 16, solid: false });
  kit.sphere(0.76, ox, 1.42, oz, m.terracotta, { segs: 16, sy: 0.82, solid: false });
  kit.cyl(0.24, 0.30, 0.08, ox, 2.02, oz, m.warmBrick, { segs: 12, solid: false });

  // Brick arch mouth facing -X toward the dining aisle
  kit.box(0.32, 0.34, 0.16, ox - 0.76, 1.19, oz - 0.34, m.warmBrick, { solid: false });
  kit.box(0.32, 0.34, 0.16, ox - 0.76, 1.19, oz + 0.34, m.warmBrick, { solid: false });
  for (let i = 0; i < 7; i++) {
    const a = ((i - 3) / 3) * (Math.PI * 0.42);
    kit.box(
      0.34,
      0.12,
      0.13,
      ox - 0.76,
      1.34 + Math.cos(a) * 0.33,
      oz + Math.sin(a) * 0.33,
      i % 2 === 0 ? m.brick : m.warmBrick,
      { rx: -a, solid: false },
    );
  }

  // Soot-darkened firebox recess & glowing ember coal bed
  kit.box(0.22, 0.50, 0.54, ox - 0.46, 1.27, oz, m.concreteDark, { solid: false });
  kit.box(0.26, 0.07, 0.44, ox - 0.60, 1.07, oz, m.ember, { solid: false });
  kit.cyl(0.04, 0.045, 0.34, ox - 0.58, 1.13, oz - 0.09, m.espresso, {
    rx: 0.25,
    rz: 0.15,
    solid: false,
  });
  kit.cyl(0.04, 0.045, 0.32, ox - 0.60, 1.14, oz + 0.10, m.wood, {
    rx: -0.30,
    rz: -0.10,
    solid: false,
  });
  kit.sphere(0.06, ox - 0.62, 1.11, oz + 0.02, m.ember, { segs: 8, solid: false });

  // Dynamic flickering hearth glow core inside the firebox
  const hearthCore = kit.sphere(0.17, ox - 0.62, 1.21, oz, m.ember, {
    segs: 10,
    sy: 0.78,
    solid: false,
    dynamic: true,
  });
  const hearthFlame = kit.cone(0.10, 0.22, ox - 0.63, 1.29, oz, m.neonGold, {
    segs: 8,
    solid: false,
    dynamic: true,
  });

  // Copper chimney hood & flue pipe rising cleanly to ceiling ly = 3.80
  const fx = ox - 0.32;
  kit.cone(0.32, 0.36, fx, 2.02, oz, m.copper, { segs: 12, solid: false });
  kit.cyl(0.19, 0.19, 0.06, fx, 2.18, oz, m.goldMetal, { segs: 12, solid: false });
  kit.cyl(0.15, 0.15, 1.60, fx, 3.00, oz, m.copper, { segs: 12, solid: false });
  kit.cyl(0.17, 0.17, 0.05, fx, 3.00, oz, m.bronze, { segs: 12, solid: false });
  kit.cyl(0.24, 0.24, 0.07, fx, 3.76, oz, m.darkMetal, { segs: 12, solid: false });

  // Warm hearth glow light inside the oven mouth
  kit.light(0xff6a1a, 2.1, 6.5, ox - 0.85, 1.42, oz);

  // Two wooden pizza peels leaning against the front corners of the hearth
  const peels = [
    { z: -0.78, tilt: -0.17, bladeMat: m.woodLight, handleMat: m.wood },
    { z: 0.80, tilt: -0.15, bladeMat: m.wood, handleMat: m.woodLight },
  ];
  for (const p of peels) {
    kit.box(0.025, 0.34, 0.30, 3.73, 0.20, p.z, p.bladeMat, { rz: p.tilt, solid: false });
    kit.cyl(0.018, 0.02, 1.16, 3.82, 0.84, p.z, p.handleMat, { rz: p.tilt, solid: false });
  }

  kit.animate(({ time, nightFactor }) => {
    const flicker = 0.88 + 0.16 * Math.sin(time * 9.3) + 0.09 * Math.cos(time * 15.7);
    const boost = 1 + nightFactor * 0.14;
    hearthCore.setScale(flicker * boost, (0.72 + 0.18 * Math.sin(time * 11.1)) * boost, flicker);
    hearthFlame.setScale(
      0.85 + 0.20 * Math.cos(time * 13.4),
      0.80 + 0.35 * Math.sin(time * 10.5),
      0.85 + 0.20 * Math.sin(time * 12.1),
    );
    hearthFlame.setPos(ox - 0.63, 1.28 + 0.025 * Math.sin(time * 14.2), oz);
  });
}

/**
 * Stack cylindrical oak firewood logs in staggered rows (axis along X).
 * @param {import('./types.js').BuildingKit} kit
 * @param {Record<import('./types.js').MaterialKey, import('./types.js').MaterialKey>} m
 * @param {number} cx
 * @param {number} baseY
 * @param {number} cz
 * @param {number} cols
 * @param {number} rows
 * @param {number} spacingZ
 * @param {number} length
 */
function placeLogStack(kit, m, cx, baseY, cz, cols, rows, spacingZ, length) {
  const mats = [m.wood, m.espresso, m.woodLight];
  for (let r = 0; r < rows; r++) {
    const rowCols = r % 2 === 1 ? Math.max(1, cols - 1) : cols;
    const ly = baseY + r * 0.11;
    for (let c = 0; c < rowCols; c++) {
      const lz = cz + (c - (rowCols - 1) / 2) * spacingZ;
      kit.cyl(0.058, 0.062, length, cx, ly, lz, mats[(r + c) % mats.length], {
        segs: 8,
        rz: Math.PI / 2,
        solid: false,
      });
    }
  }
}

/**
 * Stacked oak firewood cradle beside the oven (+Z side, lx = 4.52, lz = 1.48).
 * @param {import('./types.js').BuildingKit} kit
 * @param {Record<import('./types.js').MaterialKey, import('./types.js').MaterialKey>} m
 */
function buildFirewoodRack(kit, m) {
  const rx = 4.52;
  const rz = 1.48;
  // Dark metal cradle rails & uprights
  kit.box(0.76, 0.05, 0.90, rx, 0.06, rz, m.darkMetal, { solid: false });
  for (const dx of [-0.34, 0.34]) {
    for (const dz of [-0.42, 0.42]) {
      kit.box(0.04, 0.74, 0.04, rx + dx, 0.40, rz + dz, m.darkMetal, { solid: false });
    }
  }
  placeLogStack(kit, m, rx, 0.14, rz, 4, 4, 0.18, 0.68);
}

/**
 * Cool marble pizza prep table with proofing dough balls, stretched pie & sauce pot.
 * @param {import('./types.js').BuildingKit} kit
 * @param {Record<import('./types.js').MaterialKey, import('./types.js').MaterialKey>} m
 */
function buildMarblePrepSlab(kit, m) {
  const tx = 4.42;
  const tz = -1.68;

  // Stainless steel legs & undershelf
  for (const dx of [-0.40, 0.40]) {
    for (const dz of [-0.66, 0.66]) {
      kit.cyl(0.03, 0.03, 0.90, tx + dx, 0.45, tz + dz, m.steel, { segs: 8, solid: false });
    }
  }
  kit.box(0.84, 0.04, 1.38, tx, 0.24, tz, m.steel, { solid: false });
  kit.box(0.36, 0.16, 0.46, tx + 0.05, 0.34, tz - 0.32, m.white, { solid: false });
  kit.box(0.36, 0.16, 0.46, tx + 0.05, 0.34, tz + 0.30, m.white, { solid: false });

  // Marble prep slab & trim apron
  kit.box(0.96, 0.04, 1.50, tx, 0.90, tz, m.stuccoTrim, { solid: false });
  kit.box(0.94, 0.09, 1.48, tx, 0.945, tz, m.white, { solid: false });

  // Wooden proofing board & 6 dough balls
  const bx = tx + 0.04;
  const bz = tz - 0.36;
  kit.box(0.42, 0.025, 0.58, bx, 1.00, bz, m.woodLight, { solid: false });
  for (let ix = 0; ix < 2; ix++) {
    for (let iz = 0; iz < 3; iz++) {
      kit.sphere(0.062, bx + (ix - 0.5) * 0.17, 1.05, bz + (iz - 1) * 0.17, m.stuccoTrim, {
        segs: 10,
        sy: 0.66,
        solid: false,
      });
    }
  }

  // Stretched pizza pie being dressed + stainless sauce pot
  const px = tx - 0.08;
  const pz = tz + 0.34;
  kit.cyl(0.20, 0.20, 0.018, px, 1.00, pz, m.woodLight, { segs: 14, solid: false });
  kit.cyl(0.16, 0.16, 0.012, px, 1.012, pz, m.hotRed, { segs: 12, solid: false });
  kit.sphere(0.032, px - 0.05, 1.022, pz - 0.04, m.white, { segs: 8, sy: 0.5, solid: false });
  kit.sphere(0.032, px + 0.06, 1.022, pz + 0.03, m.white, { segs: 8, sy: 0.5, solid: false });
  kit.sphere(0.028, px + 0.02, 1.022, pz - 0.07, m.canopyGreen, { segs: 8, sy: 0.5, solid: false });

  kit.cyl(0.09, 0.08, 0.13, tx + 0.24, 1.055, tz + 0.36, m.steel, { segs: 10, solid: false });
  kit.cyl(0.078, 0.078, 0.02, tx + 0.24, 1.11, tz + 0.36, m.hotRed, { segs: 10, solid: false });
}

/**
 * Three warm copper pendant lamps suspended inside ly <= 3.8.
 * @param {import('./types.js').BuildingKit} kit
 * @param {Record<import('./types.js').MaterialKey, import('./types.js').MaterialKey>} m
 */
function buildInteriorPendants(kit, m) {
  const spots = [
    [4.34, -1.68],
    [3.64, 0],
    [4.34, 1.48],
  ];
  for (const [px, pz] of spots) {
    kit.cyl(0.065, 0.065, 0.04, px, 3.78, pz, m.darkMetal, { segs: 10, solid: false });
    kit.cyl(0.012, 0.012, 0.54, px, 3.51, pz, m.darkMetal, { segs: 6, solid: false });
    kit.cone(0.21, 0.16, px, 3.22, pz, m.copper, { segs: 14, solid: false });
    kit.sphere(0.06, px, 3.14, pz, m.neonGold, { segs: 8, solid: false });
  }
}

/**
 * Exterior north-side walk-up slice warming counter at lx in [-2.4 .. -0.6], lz in [-7.8 .. -7.1].
 * @param {import('./types.js').BuildingKit} kit
 * @param {Record<import('./types.js').MaterialKey, import('./types.js').MaterialKey>} m
 */
function buildSliceWindow(kit, m) {
  const cx = -1.5;
  const cz = -7.45;

  // Compact brick & cedar slice counter (single tight solid collider around -1.5, -7.45)
  kit.box(1.68, 0.92, 0.62, cx, 0.46, cz, m.brick, { solid: true, collideH: 1.55 });
  kit.box(1.70, 0.08, 0.64, cx, 0.04, cz, m.darkMetal, { solid: false });
  for (let i = -2; i <= 2; i++) {
    kit.box(0.24, 0.74, 0.03, cx + i * 0.31, 0.48, cz - 0.32, i % 2 === 0 ? m.wood : m.woodLight, {
      solid: false,
    });
  }
  kit.box(1.78, 0.035, 0.70, cx, 0.92, cz, m.wood, { solid: false });
  kit.box(1.76, 0.08, 0.68, cx, 0.96, cz, m.sandstone, { solid: false });

  // Flush walk-up pass-through window on north wall & sloped mini canopy
  kit.box(1.56, 1.24, 0.08, cx, 1.66, -7.06, m.wood, { solid: false });
  kit.box(1.36, 1.04, 0.04, cx, 1.66, -7.09, m.windowWarm, { solid: false });
  kit.box(1.40, 0.05, 0.06, cx, 1.66, -7.10, m.darkMetal, { solid: false });

  kit.box(1.74, 0.08, 0.70, cx, 2.42, -7.38, m.terracotta, { rx: 0.20, solid: false });
  kit.box(1.76, 0.10, 0.05, cx, 2.34, -7.72, m.wood, { solid: false });
  for (const bx of [cx - 0.78, cx + 0.78]) {
    kit.box(0.05, 0.36, 0.05, bx, 2.24, -7.24, m.darkMetal, { rx: -0.65, solid: false });
  }

  // Glass slice warmer case with glowing golden pizza slices
  kit.box(1.20, 0.04, 0.40, cx, 1.02, cz, m.steel, { solid: false });
  kit.box(1.08, 0.02, 0.28, cx, 1.045, cz, m.ember, { solid: false });
  for (const px of [cx - 0.58, cx + 0.58]) {
    for (const pz of [cz - 0.18, cz + 0.18]) {
      kit.box(0.04, 0.52, 0.04, px, 1.28, pz, m.darkMetal, { solid: false });
    }
  }
  kit.box(1.22, 0.06, 0.42, cx, 1.56, cz, m.copper, { solid: false });
  kit.box(1.04, 0.025, 0.12, cx, 1.515, cz, m.neonGold, { solid: false });

  // Clear warmer panes
  kit.box(1.14, 0.48, 0.02, cx, 1.28, cz - 0.19, m.glass, { solid: false });
  kit.box(1.14, 0.48, 0.02, cx, 1.28, cz + 0.19, m.glass, { solid: false });
  kit.box(0.02, 0.48, 0.36, cx - 0.59, 1.28, cz, m.glass, { solid: false });
  kit.box(0.02, 0.48, 0.36, cx + 0.59, 1.28, cz, m.glass, { solid: false });

  // Two tiers of stainless pans holding glowing golden pepperoni slices
  for (const ty of [1.11, 1.32]) {
    for (const tx of [cx - 0.28, cx + 0.28]) {
      kit.cyl(0.20, 0.20, 0.015, tx, ty, cz, m.steel, { segs: 12, solid: false });
      for (let s = 0; s < 4; s++) {
        const a = (s * Math.PI) / 2 + 0.35;
        const sx = tx + Math.cos(a) * 0.08;
        const sz = cz + Math.sin(a) * 0.08;
        kit.cyl(0.095, 0.095, 0.02, sx, ty + 0.018, sz, m.neonGold, {
          segs: 3,
          ry: -a,
          solid: false,
        });
        kit.cyl(0.02, 0.02, 0.012, sx, ty + 0.032, sz, m.hotRed, { segs: 8, solid: false });
      }
    }
  }

  // Spinning golden pizza-pie sign mounted at the northwest corner (lx = -2.26, lz = -7.62)
  const sx = -2.26;
  const sy = 3.26;
  const sz = -7.62;
  kit.cyl(0.032, 0.038, 0.72, sx, 2.66, sz, m.darkMetal, { segs: 10, solid: false });
  kit.sphere(0.048, sx, 3.04, sz, m.goldMetal, { segs: 10, solid: false });

  const pieCrust = kit.cyl(0.32, 0.32, 0.06, sx, sy, sz, m.goldMetal, {
    segs: 16,
    solid: false,
    dynamic: true,
  });
  const pieCheese = kit.cyl(0.26, 0.26, 0.075, sx, sy, sz, m.neonGold, {
    segs: 16,
    solid: false,
    dynamic: true,
  });
  const pieCenterPep = kit.cyl(0.065, 0.065, 0.086, sx, sy, sz, m.hotRed, {
    segs: 10,
    solid: false,
    dynamic: true,
  });

  // Outer pepperoni dots positioned symmetrically on both faces of the spinning pie
  const pepSpec = [
    { u: 0.13, v: 0.09, h: 0.042 },
    { u: -0.13, v: 0.09, h: 0.042 },
    { u: 0.0, v: -0.15, h: 0.042 },
    { u: 0.13, v: 0.09, h: -0.042 },
    { u: -0.13, v: 0.09, h: -0.042 },
    { u: 0.0, v: -0.15, h: -0.042 },
  ].map((spec) => Object.assign({}, spec, {
    mesh: kit.cyl(0.048, 0.048, 0.018, sx + spec.u, sy + spec.v, sz + spec.h, m.hotRed, {
      segs: 10,
      solid: false,
      dynamic: true,
    }),
  }));

  kit.animate(({ time }) => {
    const angle = time * 1.45;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    pieCrust.setRot(Math.PI / 2, 0, angle);
    pieCheese.setRot(Math.PI / 2, 0, angle);
    pieCenterPep.setRot(Math.PI / 2, 0, angle);
    for (const p of pepSpec) {
      p.mesh.setPos(sx + p.u * cosA - p.h * sinA, sy + p.v, sz + p.u * sinA + p.h * cosA);
      p.mesh.setRot(Math.PI / 2, 0, angle);
    }
  });

  // Exterior plaques (north-facing canopy header + G-Street west-facing menu plaque)
  kit.sign("WOODCHUCK'S 900°F HEARTH", 'OAK-FIRED SLICES • 238 G ST.', 1.72, 0.42, cx, 2.68, -7.68, {
    ry: Math.PI,
    bg: '#261408',
    fg: '#FFE08A',
    subColor: '#FF9F0A',
    border: '#FF9F0A',
    emissive: true,
    doubleSide: true,
  });
  kit.sign('OAK-FIRED SLICES', 'HOLD E • PEPPERONI SLICE', 0.60, 0.34, -2.36, 1.88, -7.32, {
    ry: -Math.PI / 2,
    bg: '#2A0E06',
    fg: '#FFE08A',
    subColor: '#FFFFFF',
    border: '#FF9F0A',
    emissive: true,
    doubleSide: true,
  });

  // One warm overhead canopy light illuminating the slice counter
  kit.light(0xff9b3d, 2.0, 7.5, cx, 2.24, -7.52);
}
