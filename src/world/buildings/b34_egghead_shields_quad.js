/**
 * B34: Robert Arneson Eggheads — Bookhead & Stargazer (Shields Quad / Main Quad).
 * Monumental glazed ceramic Egghead sculptures by Robert Arneson (1991-1994)
 * anchored at the south terminus of the 0.2189 rad Centennial Walk in front
 * of Shields Library's NE Quad Lawn.
 *
 * The central promenade (`|lx| <= 2.2`) contains strictly flush paving
 * (`solid: false`), flanked outside `|lx| > 2.2` by Bookhead & Stargazer,
 * brick planter curbs, bronze dedication plaques, sandstone benches, and
 * Aggie heritage lamp posts — all finished 360 degrees.
 *
 * Pure BuildingKit module — zero `'three'` imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B34_EGGHEAD_SHIELDS_QUAD',
  slug: 'b34_egghead_shields_quad',
  name: 'Robert Arneson Eggheads: Bookhead & Stargazer',
  district: 'MAIN_QUAD',
  campusId: null,
  origin: Object.freeze({ x: 26.50, z: 166.50, yaw: 3.3605 }),
  detailRadius: 170,
  architecturalStyle: '1991-1994 Monumental Glazed Ceramic Public Art Installation',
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
  // 2. EGGHEAD #1 — "BOOKHEAD" (lx: -3.85, lz: -0.35, clear of |lx| <= 2.2)
  // =========================================================================

  const bx = -3.85;
  const bz = -0.35;

  // Low stepped granite & sandstone plinth with 360-degree bronze collar & radial plaques
  kit.cyl(1.26, 1.30, 0.16, bx, 0.08, bz, m.concreteDark, { ...noSolid, segs: 24 });
  kit.cyl(1.12, 1.16, 0.46, bx, 0.39, bz, m.concrete, { ...noSolid, segs: 24 });
  kit.cyl(1.14, 1.14, 0.045, bx, 0.60, bz, m.bronze, { ...noSolid, segs: 24 });
  kit.cyl(1.16, 1.12, 0.09, bx, 0.665, bz, m.sandstone, { ...noSolid, segs: 24 });
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    kit.box(0.36, 0.22, 0.04, bx + Math.sin(a) * 1.14, 0.39, bz + Math.cos(a) * 1.14, m.bronze, {
      ...noSolid,
      ry: a,
    });
  }

  // Thick open terracotta & gold leather tome with layered ceramic book pages & ribbon
  kit.box(0.26, 0.14, 1.22, bx, 0.78, bz + 0.22, m.terracotta, noSolid);
  kit.box(0.78, 0.08, 1.22, bx - 0.39, 0.85, bz + 0.22, m.hotRed, { ...noSolid, rz: -0.26 });
  kit.box(0.78, 0.08, 1.22, bx + 0.39, 0.85, bz + 0.22, m.hotRed, { ...noSolid, rz: 0.26 });
  kit.box(0.28, 0.06, 1.24, bx, 0.73, bz + 0.22, m.gold, noSolid);
  kit.box(0.74, 0.035, 0.10, bx - 0.39, 0.82, bz + 0.78, m.goldMetal, { ...noSolid, rz: -0.26 });
  kit.box(0.74, 0.035, 0.10, bx + 0.39, 0.82, bz + 0.78, m.goldMetal, { ...noSolid, rz: 0.26 });
  // Stepped ceramic page blocks & fanned upper page sheets
  kit.box(0.70, 0.18, 1.10, bx - 0.36, 0.97, bz + 0.22, m.white, { ...noSolid, rz: -0.24 });
  kit.box(0.70, 0.18, 1.10, bx + 0.36, 0.97, bz + 0.22, m.white, { ...noSolid, rz: 0.24 });
  kit.box(0.62, 0.04, 1.04, bx - 0.32, 1.07, bz + 0.22, m.stuccoTrim, { ...noSolid, rz: -0.18 });
  kit.box(0.62, 0.04, 1.04, bx + 0.32, 1.07, bz + 0.22, m.stuccoTrim, { ...noSolid, rz: 0.18 });
  kit.box(0.10, 0.30, 0.04, bx + 0.06, 0.74, bz + 0.86, m.gold, { ...noSolid, rx: -0.18 });

  // Monumental glazed ceramic Bookhead buried nose-deep with round gold reading glasses
  kit.cyl(0.42, 0.50, 0.42, bx, 0.92, bz - 0.34, m.terracotta, {
    ...noSolid,
    rx: 0.35,
    segs: 16,
  });
  kit.sphere(0.64, bx, 1.58, bz - 0.10, m.white, {
    ...noSolid,
    sy: 1.34,
    rx: 0.78,
    segs: 20,
  });
  // Rear ceramic crown & hair-curl relief for 360-degree sculptural finish
  kit.sphere(0.44, bx, 1.72, bz - 0.44, m.stuccoTrim, {
    ...noSolid,
    sy: 0.92,
    rx: 0.50,
    segs: 14,
  });
  kit.sphere(0.24, bx, 1.32, bz - 0.56, m.terracotta, {
    ...noSolid,
    sy: 0.78,
    segs: 12,
  });
  // Brow, nose, ears & gold reading spectacles perched on the nose bridge
  kit.sphere(0.46, bx, 1.26, bz + 0.14, m.stuccoTrim, {
    ...noSolid,
    sy: 0.88,
    rx: 0.65,
    segs: 14,
  });
  kit.box(0.16, 0.26, 0.22, bx, 1.14, bz + 0.26, m.terracotta, { ...noSolid, rx: 0.45 });
  for (const side of [-1, 1]) {
    kit.sphere(0.16, bx + side * 0.58, 1.50, bz - 0.04, m.stuccoTrim, {
      ...noSolid,
      sy: 1.35,
      segs: 10,
    });
    // Round gold spectacle frames & tinted lenses angled toward the book
    kit.ring(0.11, 0.15, bx + side * 0.20, 1.22, bz + 0.33, m.goldMetal, {
      ...noSolid,
      rx: 0.82,
      segs: 16,
    });
    kit.cyl(0.105, 0.105, 0.02, bx + side * 0.20, 1.22, bz + 0.33, m.glass, {
      ...noSolid,
      rx: 0.82 + Math.PI / 2,
      segs: 14,
    });
    // Temple arms wrapping back to sculpted ceramic ears
    kit.box(0.028, 0.028, 0.44, bx + side * 0.44, 1.38, bz + 0.14, m.goldMetal, {
      ...noSolid,
      rx: 0.42,
      ry: side * -0.45,
    });
  }
  // Spectacle nose bridge bar
  kit.box(0.16, 0.03, 0.03, bx, 1.23, bz + 0.34, m.goldMetal, noSolid);
  kit.collide(bx, bz, 2.64, 2.64, 2.8, { circleRadius: 1.32 });

  // =========================================================================
  // 3. EGGHEAD #2 — "STARGAZER" (lx: +3.85, lz: -0.35, clear of |lx| <= 2.2)
  // =========================================================================

  const sx = 3.85;
  const sz = -0.35;

  // Matching stepped granite & sandstone plinth with 360-degree bronze collar & radial plaques
  kit.cyl(1.26, 1.30, 0.16, sx, 0.08, sz, m.concreteDark, { ...noSolid, segs: 24 });
  kit.cyl(1.12, 1.16, 0.50, sx, 0.41, sz, m.concrete, { ...noSolid, segs: 24 });
  kit.cyl(1.14, 1.14, 0.045, sx, 0.64, sz, m.bronze, { ...noSolid, segs: 24 });
  kit.cyl(1.16, 1.12, 0.09, sx, 0.705, sz, m.sandstone, { ...noSolid, segs: 24 });
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    kit.box(0.36, 0.22, 0.04, sx + Math.sin(a) * 1.14, 0.41, sz + Math.cos(a) * 1.14, m.bronze, {
      ...noSolid,
      ry: a,
    });
  }

  // Skyward-tilted white & terracotta ceramic Egghead with sculpted brow, eyes, glasses & rear crown
  kit.cyl(0.40, 0.52, 0.46, sx, 0.94, sz - 0.04, m.terracotta, {
    ...noSolid,
    rx: -0.22,
    segs: 16,
  });
  kit.sphere(0.66, sx, 1.72, sz, m.white, {
    ...noSolid,
    sy: 1.38,
    rx: -0.58,
    segs: 20,
  });
  // Rear occiput & sculpted terracotta hair/neck fold for 360-degree craft
  kit.sphere(0.42, sx, 1.56, sz - 0.36, m.stuccoTrim, {
    ...noSolid,
    sy: 1.15,
    rx: -0.42,
    segs: 14,
  });
  kit.sphere(0.40, sx, 1.50, sz + 0.28, m.stuccoTrim, {
    ...noSolid,
    sy: 0.92,
    rx: -0.58,
    segs: 14,
  });
  kit.box(0.56, 0.13, 0.22, sx, 1.98, sz + 0.16, m.terracotta, { ...noSolid, rx: -0.58 });
  kit.cone(0.11, 0.30, sx, 1.88, sz + 0.36, m.stuccoTrim, {
    ...noSolid,
    rx: 0.98,
    segs: 10,
  });
  // Expressive cobalt-and-gold gazing eyes & gold spectacle rings
  for (const side of [-1, 1]) {
    kit.sphere(0.095, sx + side * 0.21, 1.92, sz + 0.24, m.navy, { ...noSolid, segs: 10 });
    kit.sphere(0.052, sx + side * 0.21, 1.94, sz + 0.31, m.goldMetal, { ...noSolid, segs: 8 });
    kit.ring(0.10, 0.135, sx + side * 0.21, 1.94, sz + 0.32, m.goldMetal, {
      ...noSolid,
      rx: -0.58,
      segs: 14,
    });
    kit.sphere(0.15, sx + side * 0.62, 1.66, sz - 0.04, m.stuccoTrim, {
      ...noSolid,
      sy: 1.35,
      rx: -0.45,
      segs: 10,
    });
  }
  kit.box(0.16, 0.03, 0.03, sx, 1.95, sz + 0.32, m.goldMetal, { ...noSolid, rx: -0.58 });
  kit.collide(sx, sz, 2.64, 2.64, 3.2, { circleRadius: 1.32 });

  // Glowing constellation orbit halo & star nodes rotating softly above Stargazer
  const outerHaloTilt = Math.PI / 2 - 0.28;
  const innerHaloTilt = Math.PI / 2 + 0.24;
  const haloY = 2.62;

  const haloOuter = kit.ring(1.02, 1.12, sx, haloY, sz, m.neonGold, {
    dynamic: true,
    solid: false,
    rx: outerHaloTilt,
    segs: 32,
  });
  const haloInner = kit.ring(0.84, 0.92, sx, haloY, sz, m.goldMetal, {
    dynamic: true,
    solid: false,
    rx: innerHaloTilt,
    segs: 28,
  });
  const starNodeOuter = kit.sphere(0.075, sx + 1.07, haloY, sz, m.neonGold, {
    dynamic: true,
    solid: false,
    segs: 10,
  });
  const starNodeInner = kit.sphere(0.065, sx - 0.88, haloY, sz, m.goldMetal, {
    dynamic: true,
    solid: false,
    segs: 10,
  });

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

  kit.sign('ARNÉSON EGGHEADS', 'BOOKHEAD & STARGAZER • SHIELDS QUAD', 1.72, 0.58, stX, 1.14, stZ, {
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
  // 7. INTERACTION & CONSTELLATION HALO ANIMATION
  // =========================================================================

  kit.interact({
    id: 'EGGHEAD_FINALS_LUCK',
    lx: 0,
    ly: 0,
    lz: 0.4,
    radius: 4.8,
    holdDurationMs: 0,
    cooldownMs: 5000,
    label: 'Press E · Kiss the Bookhead Egghead for Finals Luck',
    effect: 'CAFFEINE',
    title: 'Egghead Finals Blessing',
    subtitle: 'Robert Arneson Sculpture Tradition (1991)',
    toast: 'You kissed Bookhead for 4.0 GPA Finals Luck (+caffeine speed boost)!',
    tone: 'gold',
    surgeSpeed: 9,
    surgeSeconds: 7,
  });

  let outerPhase = 0;
  let innerPhase = 1.1;

  kit.animate((s) => {
    const dt = Math.min(Math.max(s.dt, 0), 0.1);
    const boost = Math.max(0, Number(s.activeBoost) || 0);

    outerPhase += dt * (0.45 + boost * 1.9);
    innerPhase += dt * (0.68 + boost * 2.4);

    const bob = Math.sin(s.time * 1.35) * 0.045;
    const curY = haloY + bob;

    haloOuter.setPos(sx, curY, sz);
    haloOuter.setRot(outerHaloTilt, 0, outerPhase);

    haloInner.setPos(sx, curY, sz);
    haloInner.setRot(innerHaloTilt, 0, -innerPhase);

    const cosO = Math.cos(outerPhase);
    const sinO = Math.sin(outerPhase);
    starNodeOuter.setPos(
      sx + 1.07 * cosO,
      curY + 1.07 * sinO * Math.cos(outerHaloTilt),
      sz + 1.07 * sinO * Math.sin(outerHaloTilt),
    );

    const cosI = Math.cos(-innerPhase);
    const sinI = Math.sin(-innerPhase);
    starNodeInner.setPos(
      sx + 0.88 * cosI,
      curY + 0.88 * sinI * Math.cos(innerHaloTilt),
      sz + 0.88 * sinI * Math.sin(innerHaloTilt),
    );
  });
}
