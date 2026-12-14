/**
 * B34: Robert Arneson Egghead — Bookhead (1991) outside Shields Library West Entrance.
 * Flush sandstone & brick planter courtyard positioned at the authentic Shields Library
 * West Main Entrance plaza (`origin: { x: -36.36, z: 243.80, yaw: 1.7897 }`), keeping all
 * walkers, steps, and colliders (`|lx| <= 3.90m`, `|lz| <= 1.80m`) clear of all surrounding
 * campus footpaths (`>1.2m` clearance on every edge).
 * The painted-bronze Bookhead sculpture is rendered by `src/world/eggheads.js` on the pad
 * at `(lx: 2.40, lz: 0.53)` -> world `(-36.36, 241.35)`.
 *
 * Pure BuildingKit module — zero `'three'` imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B34_EGGHEAD_SHIELDS_QUAD',
  slug: 'b34_egghead_shields_quad',
  name: 'Robert Arneson Egghead: Bookhead (1991)',
  district: 'CENTRAL_CAMPUS',
  campusId: null,
  origin: Object.freeze({ x: -36.36, z: 243.80, yaw: 1.7897 }),
  detailRadius: 170,
  architecturalStyle: '1991 Painted-Bronze California Funk-Art Sculpture Plaza',
  references: Object.freeze([
    'https://eggheads.ucdavis.edu/',
    'https://arts.ucdavis.edu/eggheads',
  ]),
});

/** @param {import('./types.js').BuildingKit} kit */
export function build(kit) {
  const m = kit.mats;
  const noSolid = { solid: false };

  // =========================================================================
  // 1. FLUSH SANDSTONE & BRICK WEST-ENTRANCE PLAZA APRON (8.2m x 3.9m)
  // =========================================================================

  kit.box(8.20, 0.056, 3.90, 0, 0.028, 0, m.sandstone, noSolid);
  kit.box(7.70, 0.064, 3.40, 0, 0.032, 0, m.brick, noSolid);
  kit.box(7.36, 0.070, 3.06, 0, 0.035, 0, m.warmBrick, noSolid);
  kit.box(4.60, 0.074, 1.35, -0.10, 0.037, 0.25, m.sandstone, noSolid);

  // Flush central compass medallion along the plaza apron
  kit.cyl(0.95, 0.95, 0.076, 0.10, 0.038, 0.22, m.sandstone, { ...noSolid, segs: 24 });
  kit.ring(0.76, 0.88, 0.10, 0.078, 0.22, m.bronze, {
    ...noSolid,
    rx: Math.PI / 2,
    segs: 24,
  });
  kit.box(0.32, 0.080, 0.32, 0.10, 0.040, 0.22, m.terracotta, { ...noSolid, ry: Math.PI / 4 });

  // =========================================================================
  // 2. BOOKHEAD (1991) FLUSH GROUND PAD (lx: +2.40, lz: +0.53 -> OSM -36.36, 241.35)
  //    Authentic painted-bronze Bookhead mesh rendered by src/world/eggheads.js
  // =========================================================================

  const bx = 2.40;
  const bz = 0.53;

  kit.cyl(1.30, 1.34, 0.046, bx, 0.023, bz, m.concreteDark, { ...noSolid, segs: 24 });
  kit.cyl(1.18, 1.22, 0.058, bx, 0.048, bz, m.sandstone, { ...noSolid, segs: 24 });
  kit.ring(1.12, 1.22, bx, 0.080, bz, m.bronze, { ...noSolid, rx: Math.PI / 2, segs: 24 });
  kit.collide(bx, bz, 2.30, 2.30, 1.45, { circleRadius: 1.15 });

  // =========================================================================
  // 3. COMPANION PAVING MEDALLION & BRICK BOXWOOD PLANTERS (|lx| <= 3.9, |lz| <= 1.8)
  // =========================================================================

  const sx = -2.20;
  const sz = 0.20;
  kit.cyl(1.12, 1.16, 0.046, sx, 0.023, sz, m.concreteDark, { ...noSolid, segs: 24 });
  kit.cyl(0.98, 1.02, 0.058, sx, 0.048, sz, m.brick, { ...noSolid, segs: 24 });
  kit.ring(0.90, 1.02, sx, 0.078, sz, m.sandstone, { ...noSolid, rx: Math.PI / 2, segs: 24 });

  for (const endZ of [-1.18, 1.18]) {
    const px = -3.25;
    kit.box(1.24, 0.34, 0.68, px, 0.20, endZ, m.brick, noSolid);
    kit.box(1.30, 0.08, 0.72, px, 0.41, endZ, m.sandstone, noSolid);
    kit.box(1.12, 0.04, 0.52, px, 0.45, endZ, m.espresso, noSolid);
    kit.box(1.06, 0.42, 0.46, px, 0.64, endZ, m.canopyGreen, noSolid);
    kit.sphere(0.24, px, 0.84, endZ, m.canopyGreen, { ...noSolid, sy: 0.9, segs: 10 });
    kit.sphere(0.11, px - 0.30, 0.90, endZ, m.terracotta, { ...noSolid, sy: 0.8, segs: 8 });
    kit.sphere(0.11, px + 0.30, 0.90, endZ, m.terracotta, { ...noSolid, sy: 0.8, segs: 8 });
    kit.collide(px, endZ, 1.30, 0.72, 0.9);
  }

  // =========================================================================
  // 4. SANDSTONE BENCH, ARNESON STELE & LAMP POSTS
  // =========================================================================

  const benchX = -0.15;
  const benchZ = -1.35;
  kit.box(1.48, 0.14, 0.54, benchX, 0.46, benchZ, m.sandstone, noSolid);
  kit.box(1.42, 0.22, 0.20, benchX, 0.62, benchZ - 0.18, m.sandstone, noSolid);
  for (const end of [-0.66, 0.66]) {
    kit.box(0.08, 0.06, 0.50, benchX + end, 0.55, benchZ, m.bronze, noSolid);
  }
  for (const end of [-0.48, 0.48]) {
    kit.box(0.26, 0.39, 0.44, benchX + end, 0.195, benchZ, m.concreteDark, noSolid);
  }
  kit.collide(benchX, benchZ, 1.50, 0.56, 0.75);

  const stX = 0.35;
  const stZ = 1.32;
  const stRy = -0.18;
  kit.box(1.70, 0.16, 0.52, stX, 0.08, stZ, m.concreteDark, { ...noSolid, ry: stRy });
  kit.box(1.56, 1.28, 0.30, stX, 0.80, stZ, m.bronze, { ...noSolid, ry: stRy });
  kit.box(1.64, 0.10, 0.38, stX, 1.48, stZ, m.goldMetal, { ...noSolid, ry: stRy });
  kit.box(1.68, 0.05, 0.42, stX, 0.18, stZ, m.warmBrick, { ...noSolid, ry: stRy });
  kit.collide(stX, stZ, 1.72, 0.64, 1.6);

  kit.sign('ROBERT ARNESON', 'BOOKHEAD (1991) • SHIELDS MAIN ENTRANCE', 1.44, 0.52, stX, 1.04, stZ, {
    ry: stRy,
    bg: '#1d1610',
    fg: '#f4c542',
    subColor: '#f4f1ea',
    border: '#c48d3f',
    emissive: true,
    doubleSide: true,
  });

  for (const lx of [-3.65, 3.65]) {
    const lz = -1.35;
    kit.cyl(0.18, 0.24, 0.34, lx, 0.17, lz, m.concreteDark, { ...noSolid, segs: 12 });
    kit.cyl(0.11, 0.15, 0.52, lx, 0.60, lz, m.navy, { ...noSolid, segs: 12 });
    kit.cyl(0.06, 0.09, 2.45, lx, 2.08, lz, m.navy, { ...noSolid, segs: 12 });
    kit.sphere(0.19, lx, 3.48, lz, m.neonGold, { ...noSolid, segs: 12 });
    kit.cone(0.15, 0.15, lx, 3.71, lz, m.goldMetal, { ...noSolid, segs: 12 });
    kit.collide(lx, lz, 0.48, 0.48, 3.8, { circleRadius: 0.24 });
  }

  kit.light(0xffe0a3, 1.45, 16, 0, 3.5, 0);
  kit.light(0xffd28a, 1.15, 11, bx, 2.6, bz);

  // =========================================================================
  // 5. INTERACTION ZONE
  // =========================================================================

  kit.interact({
    id: 'EGGHEAD_FINALS_LUCK',
    lx: 2.1,
    ly: 0,
    lz: 0.35,
    radius: 5.2,
    holdDurationMs: 0,
    cooldownMs: 5000,
    label: 'Press E · Rub Bookhead (1991) for 4.0 Finals Luck',
    effect: 'CAFFEINE',
    title: 'Bookhead Finals Blessing',
    subtitle: 'Robert Arneson • Bookhead (1991)',
    toast: "You rubbed Bookhead's blue painted-bronze crown for 4.0 Finals Luck (+caffeine speed boost)!",
    tone: 'gold',
    surgeSpeed: 9,
    surgeSeconds: 7,
  });
}
