/**
 * B35: Robert Arneson Egghead — Eye on Mrak (Fatal Laff, 1992)
 * (Mrak Hall Axial Mall, UC Davis).
 *
 * Aligned directly down the real surveyed Mrak Mall twin-walkway median
 * (`origin: { x: 13.55, z: 475.00, yaw: 3.3656 }`, `Math.PI + 0.2240`)
 * toward Mrak Hall. All flush pads, brick seatwalls, bronze tablets, sundial,
 * and colliders stay strictly inside the central median (`|lx| <= 2.40`)
 * so both surveyed walkways at `lx ≈ -3.7` and `lx ≈ +3.5` remain open.
 * The ground-level sculpted Eye on Mrak sculpture is mounted by `src/world/eggheads.js`.
 *
 * Pure BuildingKit module — zero `'three'` imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B35_EGGHEAD_MRAK_MALL',
  slug: 'b35_egghead_mrak_mall',
  name: 'Robert Arneson Egghead: Eye on Mrak (Fatal Laff, 1992)',
  district: 'MRAK_MALL',
  campusId: null,
  origin: Object.freeze({ x: 11.12, z: 464.17, yaw: 3.3656 }),
  detailRadius: 170,
  architecturalStyle: '1992 Painted-Bronze Axial Mall Sculpture Court',
  references: Object.freeze([
    'https://eggheads.ucdavis.edu/about/',
    'https://www.ucdavis.edu/campus-life/arts-culture/eggheads',
  ]),
});

/** @param {import('./types.js').BuildingKit} kit */
export function build(kit) {
  const m = kit.mats;
  const noSolid = { solid: false };

  // =========================================================================
  // 1. FLUSH GROUND APRON & AXIAL MEDIAN COURT (walkways at lx ≈ ±3.6 clear)
  // =========================================================================

  // Stepped flush travertine & brick median apron (topY <= 0.075, non-solid)
  kit.box(5.10, 0.048, 11.80, 0, 0.024, 0, m.sandstone, noSolid);
  kit.box(4.56, 0.054, 11.20, 0, 0.027, 0, m.stuccoTrim, noSolid);
  kit.box(3.80, 0.060, 10.40, 0, 0.030, 0, m.concreteDark, noSolid);
  kit.box(1.36, 0.066, 11.40, 0, 0.033, 0, m.sandstone, noSolid);

  // Flush cross-walkway thresholds tying seamlessly into the twin Mall paths
  for (const tz of [-3.45, 0.25, 3.45]) {
    kit.box(9.20, 0.044, 1.50, 0, 0.022, tz, m.sandstone, noSolid);
    kit.box(9.20, 0.048, 0.22, 0, 0.024, tz - 0.64, m.warmBrick, noSolid);
    kit.box(9.20, 0.048, 0.22, 0, 0.024, tz + 0.64, m.warmBrick, noSolid);
  }

  // Twin shallow reflecting mirror water strips inside the median court
  for (const sx of [-1, 1]) {
    kit.box(0.56, 0.066, 2.20, sx * 1.24, 0.033, 0.85, m.water, noSolid);
    kit.box(0.08, 0.070, 10.40, sx * 1.92, 0.035, 0, m.bronze, noSolid);
    kit.cyl(0.18, 0.18, 0.074, sx * 1.92, 0.037, 5.18, m.goldMetal, { ...noSolid, segs: 14 });
    kit.cyl(0.18, 0.18, 0.074, sx * 1.92, 0.037, -5.18, m.goldMetal, { ...noSolid, segs: 14 });
  }
  kit.box(3.92, 0.070, 0.08, 0, 0.035, 5.20, m.bronze, noSolid);
  kit.box(3.92, 0.070, 0.08, 0, 0.035, -5.20, m.bronze, noSolid);

  // =========================================================================
  // 2. EYE ON MRAK (FATAL LAFF, 1992) FLUSH MEDIAN PAD (lx: 0, lz: -3.45)
  //    Authentic upside-down painted-bronze Eye on Mrak rendered by eggheads.js
  // =========================================================================

  const ex = 0;
  const ez = -3.45;

  // Flush travertine & dark-granite median court pad with bronze curb collar
  kit.cyl(1.32, 1.36, 0.048, ex, 0.024, ez, m.concreteDark, { ...noSolid, segs: 24 });
  kit.cyl(1.16, 1.20, 0.062, ex, 0.046, ez, m.sandstone, { ...noSolid, segs: 24 });
  kit.ring(1.08, 1.20, ex, 0.080, ez, m.bronze, { ...noSolid, rx: Math.PI / 2, segs: 24 });
  kit.collide(ex, ez, 2.20, 2.20, 1.85, { circleRadius: 1.10 });

  // =========================================================================
  // 3. NORTH MEDIAN REFLECTING MEDALLION (lx: 0, lz: +3.45)
  // =========================================================================

  const yx = 0;
  const yz = 3.45;

  kit.cyl(1.24, 1.28, 0.048, yx, 0.024, yz, m.concreteDark, { ...noSolid, segs: 24 });
  kit.cyl(1.06, 1.10, 0.060, yx, 0.046, yz, m.sandstone, { ...noSolid, segs: 24 });
  kit.ring(0.94, 1.08, yx, 0.078, yz, m.bronze, { ...noSolid, rx: Math.PI / 2, segs: 24 });
  kit.cyl(0.68, 0.68, 0.070, yx, 0.045, yz, m.water, { ...noSolid, segs: 20 });

  // =========================================================================
  // 4. DOUBLE-SIDED BRONZE TABLET PLINTH & GALLERY SIGN (lx: 0, lz: -1.15)
  // =========================================================================

  const tx0 = 0;
  const tz0 = -1.15;

  // Stepped sandstone & granite tablet plinth with front AND back bronze tablets
  kit.box(1.88, 0.14, 0.80, tx0, 0.11, tz0, m.sandstone, noSolid);
  kit.box(1.56, 0.84, 0.52, tx0, 0.60, tz0, m.concreteDark, noSolid);
  kit.box(1.68, 0.10, 0.62, tx0, 1.07, tz0, m.stuccoTrim, noSolid);
  for (const dir of [-1, 1]) {
    kit.box(1.28, 0.52, 0.06, tx0, 0.64, tz0 + dir * 0.27, m.bronze, noSolid);
    kit.box(1.16, 0.40, 0.03, tx0, 0.64, tz0 + dir * 0.295, m.goldMetal, noSolid);
  }
  for (const sx of [-1, 1]) {
    kit.cyl(0.055, 0.07, 0.42, sx * 0.68, 1.32, tz0, m.bronze, { ...noSolid, segs: 10 });
  }
  kit.collide(tx0, tz0, 1.88, 0.80, 1.8);

  kit.sign(
    'ROBERT ARNESON',
    'EYE ON MRAK (FATAL LAFF, 1992) • MRAK MALL',
    2.04,
    0.58,
    tx0,
    1.62,
    tz0,
    {
      bg: '#0e1b2e',
      fg: '#f2c14e',
      subColor: '#f4f1ea',
      border: '#b8862b',
      emissive: true,
      doubleSide: true,
    },
  );

  // =========================================================================
  // 5. KINETIC GOLD SOLAR SUNDIAL (lx: 0, lz: +0.95)
  // =========================================================================

  const sx0 = 0;
  const sz0 = 0.95;

  kit.cyl(0.68, 0.72, 0.24, sx0, 0.16, sz0, m.sandstone, { ...noSolid, segs: 20 });
  kit.cyl(0.58, 0.58, 0.06, sx0, 0.31, sz0, m.concreteDark, { ...noSolid, segs: 20 });
  kit.ring(0.42, 0.54, sx0, 0.35, sz0, m.bronze, { ...noSolid, rx: Math.PI / 2, segs: 24 });
  kit.cyl(0.08, 0.08, 0.16, sx0, 0.41, sz0, m.bronze, { ...noSolid, segs: 12 });
  kit.collide(sx0, sz0, 1.44, 1.44, 0.9, { circleRadius: 0.72 });

  const sundialNeedle = kit.box(0.88, 0.045, 0.055, sx0, 0.47, sz0, m.goldMetal, {
    dynamic: true,
    solid: false,
  });
  const solarOrb = kit.sphere(0.06, sx0 + 0.44, 0.47, sz0, m.neonGold, {
    dynamic: true,
    segs: 12,
    solid: false,
  });
  const gnomonFin = kit.box(0.32, 0.22, 0.035, sx0 + 0.15, 0.59, sz0, m.gold, {
    dynamic: true,
    rz: 0.45,
    solid: false,
  });

  // =========================================================================
  // 6. ARCHITECTURAL BRICK SEATWALLS ALONG MEDIAN EDGES (|lx| <= 2.38)
  // =========================================================================

  for (const sx of [-1, 1]) {
    const bx = sx * 2.08;
    const bz = -0.10;
    kit.box(0.46, 0.08, 2.74, bx, 0.07, bz, m.concreteDark, noSolid);
    kit.box(0.48, 0.30, 2.70, bx, 0.26, bz, m.brick, noSolid);
    kit.box(0.50, 0.05, 2.72, bx, 0.43, bz, m.bronze, noSolid);
    kit.box(0.58, 0.10, 2.82, bx, 0.50, bz, m.sandstone, noSolid);
    for (const endZ of [-1.36, 1.36]) {
      kit.box(0.52, 0.40, 0.08, bx, 0.28, bz + endZ, m.warmBrick, noSolid);
    }
    kit.collide(bx, bz, 0.60, 2.84, 0.62);
  }

  // Twin gallery lamp standards at the north & south median tips
  for (const endZ of [-5.20, 5.20]) {
    kit.cyl(0.16, 0.20, 0.30, 0, 0.18, endZ, m.concreteDark, { ...noSolid, segs: 12 });
    kit.cyl(0.07, 0.09, 2.40, 0, 1.53, endZ, m.darkMetal, { ...noSolid, segs: 12 });
    kit.cyl(0.11, 0.11, 0.08, 0, 2.75, endZ, m.bronze, { ...noSolid, segs: 12 });
    kit.sphere(0.18, 0, 2.94, endZ, m.neonGold, { ...noSolid, segs: 12 });
    kit.cone(0.14, 0.14, 0, 3.16, endZ, m.goldMetal, { ...noSolid, segs: 12 });
    kit.collide(0, endZ, 0.40, 0.40, 3.2, { circleRadius: 0.20 });
  }

  // =========================================================================
  // 7. ARCHITECTURAL GALLERY LIGHTING, INTERACTION & SUNDIAL ANIMATION
  // =========================================================================

  kit.light(0xffe0a3, 1.4, 15, 0, 3.6, -3.2);
  kit.light(0xffe0a3, 1.4, 15, 0, 3.2, 3.2);
  kit.light(0xffd27d, 1.2, 14, 0, 2.6, 0);

  kit.interact({
    id: 'EGGHEAD_EYE_ON_MRAK',
    lx: 0,
    ly: 0,
    lz: -2.8,
    radius: 5.2,
    holdDurationMs: 0,
    cooldownMs: 5000,
    label: 'Press E · Gaze Into Eye on Mrak (Fatal Laff, 1992)',
    effect: 'SHOWCASE',
    title: 'Eye on Mrak (Fatal Laff, 1992)',
    subtitle: 'Robert Arneson • Mrak Hall Axial Mall',
    toast: "Eye on Mrak stares unblinkingly at the Chancellor's building while laughing from behind!",
    tone: 'gold',
  });

  let needleAngle = 0.4;

  kit.animate((s) => {
    const dt = Math.min(Math.max(Number(s.dt) || 0, 0), 0.1);
    const boost = Math.max(0, Number(s.activeBoost) || 0);

    needleAngle += dt * (0.28 + boost * 3.2);

    const c = Math.cos(needleAngle);
    const sn = Math.sin(needleAngle);
    const bob = Math.sin(s.time * 2.2) * (0.015 + boost * 0.025);

    sundialNeedle.setPos(sx0, 0.47, sz0);
    sundialNeedle.setRot(0, needleAngle, 0);

    solarOrb.setPos(sx0 + 0.44 * c, 0.47 + bob, sz0 - 0.44 * sn);
    solarOrb.setRot(0, needleAngle, 0);

    gnomonFin.setPos(sx0 + 0.15 * c, 0.59, sz0 - 0.15 * sn);
    gnomonFin.setRot(0, needleAngle, 0.45 + Math.sin(s.time * 1.6) * (0.04 + boost * 0.06));
  });
}
