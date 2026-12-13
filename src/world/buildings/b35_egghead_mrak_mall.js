/**
 * B35: Robert Arneson Eggheads — Eye on Mrak (Fatal Laff) & Yin-Yang
 * (Mrak Hall Axial Mall, UC Davis).
 *
 * Aligned directly down the real surveyed Mrak Mall twin-walkway median
 * (`origin: { x: 13.55, z: 475.00, yaw: 3.3656 }`, `Math.PI + 0.2240`)
 * toward Mrak Hall. All raised pedestals, brick seatwalls, bronze tablets,
 * and colliders stay strictly inside the central median (`|lx| <= 2.40`)
 * so both surveyed walkways at `lx ≈ -3.7` and `lx ≈ +3.5` remain open.
 *
 * Pure BuildingKit module — zero `'three'` imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B35_EGGHEAD_MRAK_MALL',
  slug: 'b35_egghead_mrak_mall',
  name: 'Robert Arneson Eggheads: Eye on Mrak & Yin-Yang',
  district: 'MRAK_MALL',
  campusId: null,
  origin: Object.freeze({ x: 13.55, z: 475.00, yaw: 3.3656 }),
  detailRadius: 170,
  architecturalStyle: 'Axial Mall Ceramic & Bronze Sculpture Court',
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
  // 2. EYE ON MRAK (FATAL LAFF) — SOUTH MEDIAN END (lx: 0, lz: -3.45)
  //    Oriented toward -Z (Mrak Hall) with 360-degree sculpted pedestal & rear
  // =========================================================================

  const ex = 0;
  const ez = -3.45;

  // Multi-tiered circular granite & sandstone pedestal with 360-deg bronze medallions
  kit.cyl(1.22, 1.26, 0.20, ex, 0.14, ez, m.concreteDark, { ...noSolid, segs: 24 });
  kit.cyl(0.98, 1.02, 0.60, ex, 0.54, ez, m.sandstone, { ...noSolid, segs: 24 });
  kit.ring(0.92, 1.06, ex, 0.86, ez, m.bronze, { ...noSolid, rx: Math.PI / 2, segs: 24 });
  kit.cyl(0.56, 0.42, 0.24, ex, 0.98, ez, m.bronze, { ...noSolid, segs: 20 });
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    kit.box(0.38, 0.24, 0.04, ex + Math.sin(a), 0.54, ez + Math.cos(a), m.bronze, {
      ...noSolid,
      ry: a,
    });
  }
  kit.collide(ex, ez, 2.48, 2.48, 3.6, { circleRadius: 1.24 });

  // Monumental upside-down ovoid white ceramic Egghead facing Mrak Hall (-Z)
  kit.sphere(0.72, ex, 1.78, ez, m.white, { ...noSolid, sy: 1.18, segs: 20 });
  kit.sphere(0.80, ex, 2.38, ez, m.white, { ...noSolid, sy: 1.05, segs: 20 });
  kit.sphere(0.58, ex, 2.88, ez, m.white, { ...noSolid, sy: 0.85, segs: 16 });
  kit.box(0.92, 0.14, 0.22, ex, 2.56, ez - 0.64, m.stuccoTrim, { ...noSolid, rx: 0.18 });
  kit.box(0.56, 0.12, 0.18, ex, 1.52, ez - 0.62, m.darkMetal, { ...noSolid, rx: -0.20 });
  kit.box(0.38, 0.08, 0.14, ex, 1.46, ez - 0.66, m.terracotta, { ...noSolid, rx: -0.20 });
  kit.box(0.18, 0.34, 0.24, ex, 1.88, ez - 0.74, m.white, { ...noSolid, rx: -0.15 });

  // Giant stylized cobalt-and-gold eye watching Mrak Hall (-Z face)
  kit.ring(0.34, 0.42, ex, 2.24, ez - 0.76, m.bronze, { ...noSolid, segs: 20 });
  kit.sphere(0.34, ex, 2.24, ez - 0.68, m.white, { ...noSolid, sy: 0.92, segs: 16 });
  kit.cyl(0.25, 0.25, 0.08, ex, 2.24, ez - 0.95, m.navy, {
    ...noSolid,
    rx: Math.PI / 2,
    segs: 18,
  });
  kit.cyl(0.12, 0.12, 0.09, ex, 2.24, ez - 0.97, m.goldMetal, {
    ...noSolid,
    rx: Math.PI / 2,
    segs: 16,
  });
  kit.ring(0.14, 0.18, ex, 2.24, ez - 1.01, m.neonGold, { ...noSolid, segs: 18 });
  kit.box(0.72, 0.09, 0.16, ex, 2.64, ez - 0.75, m.navy, { ...noSolid, rz: 0.06 });
  kit.sphere(0.045, ex - 0.12, 2.33, ez - 1.01, m.white, { ...noSolid, segs: 10 });

  // 360-degree sculptural finish on sides & north (+Z) back of Eye on Mrak
  for (const side of [-1, 1]) {
    kit.sphere(0.16, ex + side * 0.74, 2.16, ez, m.stuccoTrim, { ...noSolid, sy: 1.32, segs: 10 });
  }
  kit.sphere(0.46, ex, 2.32, ez + 0.54, m.stuccoTrim, { ...noSolid, sy: 1.08, segs: 14 });
  kit.sphere(0.28, ex, 1.56, ez + 0.56, m.terracotta, { ...noSolid, sy: 0.78, segs: 12 });
  kit.box(0.48, 0.10, 0.16, ex, 1.24, ez + 0.42, m.terracotta, { ...noSolid, rx: -0.22 });

  // =========================================================================
  // 3. YIN & YANG — NORTH MEDIAN END (lx: 0, lz: +3.45)
  // =========================================================================

  const yx = 0;
  const yz = 3.45;

  // Dual circular granite & sandstone plinth with Yin-Yang inlays & 360-deg bronze plaques
  kit.cyl(1.22, 1.26, 0.20, yx, 0.14, yz, m.concreteDark, { ...noSolid, segs: 24 });
  kit.cyl(1.04, 1.06, 0.54, yx, 0.51, yz, m.sandstone, { ...noSolid, segs: 24 });
  kit.ring(0.94, 1.08, yx, 0.80, yz, m.bronze, { ...noSolid, rx: Math.PI / 2, segs: 24 });
  kit.cyl(0.42, 0.42, 0.10, yx - 0.50, 0.82, yz + 0.04, m.white, { ...noSolid, segs: 16 });
  kit.cyl(0.42, 0.42, 0.10, yx + 0.50, 0.82, yz - 0.04, m.darkMetal, { ...noSolid, segs: 16 });
  kit.cyl(0.10, 0.10, 0.11, yx - 0.50, 0.83, yz + 0.40, m.darkMetal, { ...noSolid, segs: 12 });
  kit.cyl(0.10, 0.10, 0.11, yx + 0.50, 0.83, yz - 0.40, m.white, { ...noSolid, segs: 12 });
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    kit.box(0.38, 0.22, 0.04, yx + Math.sin(a) * 1.05, 0.51, yz + Math.cos(a) * 1.05, m.bronze, {
      ...noSolid,
      ry: a,
    });
  }
  kit.collide(yx, yz, 2.48, 2.48, 2.8, { circleRadius: 1.24 });

  /**
   * Build one of the paired Yin-Yang Eggheads with full 360-degree ears, collar & crown relief.
   * @param {number} cx
   * @param {number} cz
   * @param {number} ry
   * @param {import('./types.js').MaterialKey} bodyMat
   * @param {import('./types.js').MaterialKey} collarMat
   * @param {import('./types.js').MaterialKey} noseMat
   * @param {import('./types.js').MaterialKey} eyeMat
   * @param {import('./types.js').MaterialKey} mouthMat
   */
  const buildCompanionEgghead = (cx, cz, ry, bodyMat, collarMat, noseMat, eyeMat, mouthMat) => {
    const c = Math.cos(ry);
    const s = Math.sin(ry);
    /** @param {number} dx @param {number} dz */
    const pt = (dx, dz) => [cx + c * dx + s * dz, cz - s * dx + c * dz];

    kit.cyl(0.27, 0.33, 0.20, cx, 0.96, cz, collarMat, { ...noSolid, segs: 14 });
    kit.sphere(0.43, cx, 1.40, cz, bodyMat, { ...noSolid, sy: 1.24, segs: 16 });
    kit.sphere(0.39, cx, 1.88, cz, bodyMat, { ...noSolid, sy: 1.15, segs: 16 });

    const [nx, nz] = pt(0, 0.39);
    kit.box(0.10, 0.22, 0.14, nx, 1.58, nz, noseMat, { ...noSolid, ry });

    for (const side of [-1, 1]) {
      const [ex1, ez1] = pt(side * 0.14, 0.35);
      kit.sphere(0.072, ex1, 1.70, ez1, eyeMat, { ...noSolid, segs: 10 });
      // Side ears
      const [earX, earZ] = pt(side * 0.42, 0);
      kit.sphere(0.095, earX, 1.56, earZ, collarMat, { ...noSolid, sy: 1.3, segs: 8 });
    }

    // Rear hair/crown curl for 360-degree finish
    const [bx1, bz1] = pt(0, -0.34);
    kit.sphere(0.24, bx1, 1.66, bz1, collarMat, { ...noSolid, sy: 1.12, segs: 10 });

    const [mx, mz] = pt(0, 0.38);
    kit.box(0.22, 0.045, 0.08, mx, 1.34, mz, mouthMat, { ...noSolid, ry });
  };

  buildCompanionEgghead(
    yx - 0.50,
    yz + 0.04,
    0.34,
    m.white,
    m.stuccoTrim,
    m.stuccoTrim,
    m.darkMetal,
    m.navy,
  );
  buildCompanionEgghead(
    yx + 0.50,
    yz - 0.04,
    -0.34,
    m.darkMetal,
    m.bronze,
    m.concreteDark,
    m.white,
    m.goldMetal,
  );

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
    'ROBERT ARNESON EGGHEADS',
    'EYE ON MRAK & YIN-YANG • MRAK MALL',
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
    lz: 0,
    radius: 4.8,
    holdDurationMs: 0,
    cooldownMs: 5000,
    label: 'Press E · Gaze Through Eye on Mrak',
    effect: 'SHOWCASE',
    title: 'Eye on Mrak (Fatal Laff)',
    subtitle: 'Robert Arneson • Mrak Hall Axial Mall',
    toast: "Eye on Mrak winks knowingly at the Chancellor's tower!",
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
