/**
 * B34: Robert Arneson Egghead — Bookhead (1991) at Shields Library Quad.
 * Flush sandstone & brick plaza framing the powder sky-blue painted-bronze
 * Bookhead sculpture rendered by `src/world/eggheads.js` directly on the pad at
 * `(lx: -3.45, lz: -0.25)` outside the `|lx| <= 2.2` Centennial Walk promenade.
 *
 * Pure BuildingKit module — zero `'three'` imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B34_EGGHEAD_SHIELDS_QUAD',
  slug: 'b34_egghead_shields_quad',
  name: 'Robert Arneson Egghead: Bookhead (1991)',
  district: 'MAIN_QUAD',
  campusId: null,
  origin: Object.freeze({ x: 26.50, z: 166.50, yaw: 3.3605 }),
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
  // 1. FLUSH SANDSTONE & BRICK CENTENNIAL COURTYARD (|lx| <= 2.2 PROMENADE CLEAR)
  // =========================================================================

  // Outer sandstone apron & inner brick plaza field (all non-solid, topY <= 0.08m)
  kit.box(13.2, 0.056, 7.60, 0, 0.028, 0, m.sandstone, noSolid);
  kit.cyl(6.20, 6.26, 0.056, 0, 0.028, 0, m.sandstone, { ...noSolid, segs: 36 });
  kit.cyl(5.55, 5.55, 0.064, 0, 0.032, 0, m.brick, { ...noSolid, segs: 36 });
  kit.ring(5.22, 5.58, 0, 0.068, 0, m.warmBrick, {
    ...noSolid,
    rx: Math.PI / 2,
    segs: 36,
  });

  // Central Centennial Walk flush sandstone promenade (|lx| <= 2.2) & bronze medallion
  kit.box(4.20, 0.070, 8.40, 0, 0.035, 0, m.sandstone, noSolid);
  kit.box(0.16, 0.074, 8.30, -2.04, 0.037, 0, m.warmBrick, noSolid);
  kit.box(0.16, 0.074, 8.30, 2.04, 0.037, 0, m.warmBrick, noSolid);
  kit.box(12.2, 0.068, 1.50, 0, 0.034, -0.35, m.sandstone, noSolid);

  // Flush central compass medallion & bronze inlays along the clear promenade
  kit.cyl(1.48, 1.48, 0.073, 0, 0.0365, 0.25, m.sandstone, { ...noSolid, segs: 28 });
  kit.ring(1.22, 1.38, 0, 0.076, 0.25, m.bronze, {
    ...noSolid,
    rx: Math.PI / 2,
    segs: 28,
  });
  kit.ring(0.56, 0.66, 0, 0.077, 0.25, m.goldMetal, {
    ...noSolid,
    rx: Math.PI / 2,
    segs: 24,
  });
  kit.box(0.42, 0.078, 0.42, 0, 0.039, 0.25, m.terracotta, { ...noSolid, ry: Math.PI / 4 });
  kit.box(2.80, 0.074, 0.36, 0, 0.037, 3.95, m.concreteDark, noSolid);
  kit.box(2.80, 0.074, 0.36, 0, 0.037, -3.95, m.concreteDark, noSolid);

  // =========================================================================
  // 2. BOOKHEAD (1991) FLUSH GROUND PAD (lx: -3.45, lz: -0.25, clear of |lx| <= 2.2)
  //    Authentic painted-bronze Bookhead mesh rendered by src/world/eggheads.js
  // =========================================================================

  const bx = -3.45;
  const bz = -0.25;

  // Flush ground-level sandstone apron & bronze inset collar (topY <= 0.085m)
  kit.cyl(1.38, 1.42, 0.045, bx, 0.0225, bz, m.concreteDark, { ...noSolid, segs: 24 });
  kit.cyl(1.24, 1.28, 0.055, bx, 0.048, bz, m.sandstone, { ...noSolid, segs: 24 });
  kit.ring(1.18, 1.28, bx, 0.078, bz, m.bronze, { ...noSolid, rx: Math.PI / 2, segs: 24 });
  kit.collide(bx, bz, 2.30, 2.30, 1.45, { circleRadius: 1.15 });

  // =========================================================================
  // 3. EAST QUAD PLAZA COMPANION PAVING MEDALLION (lx: +3.85, lz: -0.35)
  // =========================================================================

  const sx = 3.85;
  const sz = -0.35;

  // Flush herringbone brick & sandstone viewing apron across from Bookhead
  kit.cyl(1.32, 1.36, 0.045, sx, 0.0225, sz, m.concreteDark, { ...noSolid, segs: 24 });
  kit.cyl(1.18, 1.22, 0.056, sx, 0.048, sz, m.brick, { ...noSolid, segs: 24 });
  kit.ring(1.10, 1.22, sx, 0.078, sz, m.sandstone, { ...noSolid, rx: Math.PI / 2, segs: 24 });
  kit.ring(0.62, 0.72, sx, 0.080, sz, m.bronze, { ...noSolid, rx: Math.PI / 2, segs: 20 });

  // =========================================================================
  // 4. BRICK PLANTER CURBS & MANICURED BOXWOOD (STRICTLY |lx| > 2.30)
  // =========================================================================

  for (const side of [-1, 1]) {
    for (const endZ of [-2.85, 2.85]) {
      const px = side * 3.85;
      kit.box(2.70, 0.36, 0.78, px, 0.21, endZ, m.brick, noSolid);
      kit.box(2.82, 0.08, 0.88, px, 0.43, endZ, m.sandstone, noSolid);
      kit.box(2.50, 0.04, 0.62, px, 0.45, endZ, m.espresso, noSolid);
      kit.box(2.26, 0.46, 0.52, px, 0.68, endZ, m.canopyGreen, noSolid);
      kit.sphere(0.32, px - 0.65, 0.88, endZ, m.canopyGreen, { ...noSolid, sy: 0.92, segs: 10 });
      kit.sphere(0.32, px + 0.65, 0.88, endZ, m.canopyGreen, { ...noSolid, sy: 0.92, segs: 10 });
      kit.sphere(0.16, px, 0.96, endZ, m.terracotta, { ...noSolid, sy: 0.75, segs: 8 });
      kit.collide(px, endZ, 2.82, 0.88, 0.95);
    }
  }

  // =========================================================================
  // 5. SANDSTONE CRESCENT BENCHES (lx: ±5.45, lz: 0.85)
  // =========================================================================

  for (const side of [-1, 1]) {
    const cx = side * 5.45;
    const cz = 0.85;
    const benchRy = side * 0.22;
    kit.box(0.58, 0.14, 1.48, cx, 0.46, cz, m.sandstone, { ...noSolid, ry: benchRy });
    kit.box(0.22, 0.24, 1.42, cx + side * 0.20, 0.63, cz, m.sandstone, {
      ...noSolid,
      ry: benchRy,
    });
    kit.box(0.46, 0.39, 0.28, cx - side * 0.06, 0.195, cz + 0.48, m.concreteDark, {
      ...noSolid,
      ry: benchRy,
    });
    kit.box(0.46, 0.39, 0.28, cx + side * 0.06, 0.195, cz - 0.48, m.concreteDark, {
      ...noSolid,
      ry: benchRy,
    });
    kit.box(0.60, 0.05, 0.10, cx, 0.54, cz + 0.68, m.bronze, { ...noSolid, ry: benchRy });
    kit.box(0.60, 0.05, 0.10, cx, 0.54, cz - 0.68, m.bronze, { ...noSolid, ry: benchRy });
    kit.collide(cx, cz, 0.95, 1.56, 0.75);
  }

  // =========================================================================
  // 6. BRONZE DEDICATION PLAQUES, MARQUEE STELE & AGGIE LAMP POSTS (|lx| > 2.3)
  // =========================================================================

  // Twin low bronze plaque pedestals flanking the clear promenade
  for (const side of [-1, 1]) {
    const tx = side * 2.68;
    const tz = 1.65;
    kit.cyl(0.24, 0.28, 0.14, tx, 0.07, tz, m.concreteDark, { ...noSolid, segs: 12 });
    kit.cyl(0.08, 0.10, 0.82, tx, 0.52, tz, m.bronze, { ...noSolid, segs: 12 });
    kit.box(0.58, 0.38, 0.06, tx, 0.94, tz + 0.03, m.goldMetal, {
      ...noSolid,
      rx: -0.44,
      ry: side * -0.32,
    });
    kit.box(0.62, 0.42, 0.04, tx, 0.93, tz + 0.01, m.bronze, {
      ...noSolid,
      rx: -0.44,
      ry: side * -0.32,
    });
    kit.collide(tx, tz, 0.56, 0.56, 1.1, { circleRadius: 0.28 });
  }

  // Formal bronze-trimmed Arneson dedication stele & sign (flanking west side, |lx| > 2.3)
  const stX = -3.45;
  const stZ = -1.95;
  const stRy = 0.26;
  kit.box(2.05, 0.18, 0.62, stX, 0.09, stZ, m.concreteDark, { ...noSolid, ry: stRy });
  kit.box(1.88, 1.38, 0.34, stX, 0.87, stZ, m.bronze, { ...noSolid, ry: stRy });
  kit.box(1.98, 0.10, 0.42, stX, 1.61, stZ, m.goldMetal, { ...noSolid, ry: stRy });
  kit.collide(stX, stZ, 2.05, 0.88, 1.72);

  kit.sign('ROBERT ARNESON', 'BOOKHEAD (1991) • SHIELDS LIBRARY QUAD', 1.72, 0.58, stX, 1.14, stZ, {
    ry: stRy,
    bg: '#1d1610',
    fg: '#f4c542',
    subColor: '#f4f1ea',
    border: '#c48d3f',
    emissive: true,
    doubleSide: true,
  });

  // Four Aggie Navy & Gold heritage lamp posts framing the outer corners
  for (const side of [-1, 1]) {
    for (const lz of [-2.40, 2.40]) {
      const lx = side * 5.45;
      kit.cyl(0.20, 0.26, 0.36, lx, 0.18, lz, m.concreteDark, { ...noSolid, segs: 12 });
      kit.cyl(0.12, 0.17, 0.55, lx, 0.635, lz, m.navy, { ...noSolid, segs: 12 });
      kit.cyl(0.065, 0.095, 2.55, lx, 2.185, lz, m.navy, { ...noSolid, segs: 12 });
      kit.cyl(0.11, 0.11, 0.08, lx, 1.65, lz, m.bronze, { ...noSolid, segs: 12 });
      kit.cyl(0.15, 0.10, 0.14, lx, 3.52, lz, m.goldMetal, { ...noSolid, segs: 12 });
      kit.sphere(0.20, lx, 3.74, lz, m.neonGold, { ...noSolid, segs: 12 });
      kit.cone(0.16, 0.16, lx, 3.98, lz, m.goldMetal, { ...noSolid, segs: 12 });
      kit.collide(lx, lz, 0.52, 0.52, 4.0, { circleRadius: 0.26 });
    }
  }

  // Warm museum courtyard & sculpture accent lighting
  kit.light(0xffe0a3, 1.5, 16, 0, 3.5, 0.2);
  kit.light(0xffd28a, 1.15, 11, bx, 2.6, 0.2);
  kit.light(0xffdf9e, 1.2, 12, sx, 3.0, 0.2);

  // =========================================================================
  // 7. INTERACTION ZONE
  // =========================================================================

  kit.interact({
    id: 'EGGHEAD_FINALS_LUCK',
    lx: -2.1,
    ly: 0,
    lz: -0.1,
    radius: 5.2,
    holdDurationMs: 0,
    cooldownMs: 5000,
    label: 'Press E · Rub Bookhead (1991) for 4.0 Finals Luck',
    effect: 'CAFFEINE',
    title: 'Bookhead Finals Blessing',
    subtitle: 'Robert Arneson • Bookhead (1991)',
    toast: 'You rubbed Bookhead\'s blue painted-bronze crown for 4.0 Finals Luck (+caffeine speed boost)!',
    tone: 'gold',
    surgeSpeed: 9,
    surgeSeconds: 7,
  });
}
