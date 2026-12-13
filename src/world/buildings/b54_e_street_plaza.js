/**
 * B54: Downtown E Street Plaza Festoon Courtyard (Downtown Davis).
 * Surveyed Pedestrian Plaza Courtyard east of E Street (`x: 736.50, z: -222.50`,
 * `yaw: -1.3528`, 100% clear of all road lanes and buildings).
 *
 * Finished on all 4 sides with segmented perimeter brick planters, 4 dark-steel
 * corner poles supporting an overhead criss-cross warm festoon café light canopy,
 * an acoustic brick busker stage & listening bench, shaded striped-umbrella bistro
 * tables, and a central granite misting fountain.
 *
 * Pure BuildingKit module — zero `'three'` imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B54_E_STREET_PLAZA',
  slug: 'b54_e_street_plaza',
  name: 'Downtown E Street Plaza String-Light Pavilion',
  district: 'DOWNTOWN_DAVIS',
  campusId: null,
  origin: Object.freeze({ x: 736.50, z: -222.50, yaw: -1.3528 }),
  detailRadius: 175,
  architecturalStyle: 'Pedestrian Festoon-Light Courtyard, Granite Misting Fountain & Brick Busker Stage',
  references: Object.freeze([
    'https://downtowndavis.org/e-street-plaza/',
    'https://www.cityofdavis.org/',
  ]),
});

/** @param {import('./types.js').BuildingKit} kit */
export function build(kit) {
  const m = kit.mats;
  const noSolid = { solid: false };

  // =========================================================================
  // 1. COURTYARD PAVING & 4-WAY OPEN PEDESTRIAN AISLES (ALL SOLID: FALSE)
  // =========================================================================

  kit.box(10.2, 0.044, 8.6, 0, 0.022, 0, m.concrete, noSolid);
  kit.box(10.0, 0.016, 2.20, 0, 0.048, 0, m.sandstone, noSolid);
  kit.box(2.30, 0.016, 8.40, 0, 0.048, 0, m.sandstone, noSolid);
  kit.cyl(1.78, 1.82, 0.022, 0, 0.046, 0, m.warmBrick, { ...noSolid, segs: 28 });
  kit.ring(1.52, 1.72, 0, 0.059, 0, m.sandstone, { ...noSolid, rx: Math.PI / 2, segs: 28 });

  // =========================================================================
  // 2. ALL 4 SIDES: SEGMENTED PERIMETER BRICK PLANTERS (4 CARDINAL OPENINGS)
  // =========================================================================

  /**
   * Build a 360-degree finished brick planter with sandstone coping & boxwood shrubs.
   * @param {number} px
   * @param {number} pz
   * @param {number} w
   * @param {number} d
   */
  const buildBrickPlanter = (px, pz, w, d) => {
    kit.box(w, 0.38, d, px, 0.21, pz, m.brick, noSolid);
    kit.box(w + 0.08, 0.08, d + 0.08, px, 0.44, pz, m.sandstone, noSolid);
    kit.box(w - 0.14, 0.04, d - 0.14, px, 0.45, pz, m.espresso, noSolid);
    kit.box(w - 0.26, 0.44, d - 0.26, px, 0.68, pz, m.canopyGreen, noSolid);
    const alongX = w >= d;
    for (const off of [-0.62, 0, 0.62]) {
      const sx = alongX ? px + off : px;
      const sz = alongX ? pz : pz + off;
      kit.sphere(0.24, sx, 0.88, sz, m.canopyGreen, { ...noSolid, sy: 0.9, segs: 9 });
    }
    kit.sphere(0.14, px, 0.96, pz, m.ochre, { ...noSolid, sy: 0.72, segs: 8 });
    kit.collide(px, pz, w + 0.08, d + 0.08, 0.92);
  };

  // North & South brick planter pairs (leaving center |lx| <= 1.25 open)
  for (const sz of [-1, 1]) {
    for (const sx of [-1, 1]) {
      buildBrickPlanter(sx * 2.72, sz * 3.92, 2.35, 0.56);
    }
  }
  // East & West brick planter pairs (leaving center |lz| <= 1.20 open)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      buildBrickPlanter(sx * 4.72, sz * 2.35, 0.56, 2.05);
    }
  }

  // =========================================================================
  // 3. FOUR DARK-STEEL CORNER POLES & E STREET PLAZA OVERHEAD PORTALS
  // =========================================================================

  const archSpanX = 4.35;
  const archSpanZ = 3.45;
  const cableY = 4.32;
  const diagAngle = Math.atan2(archSpanZ, archSpanX);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const cx = sx * archSpanX;
      const cz = sz * archSpanZ;
      const inwardYaw = sx * sz > 0 ? -diagAngle : diagAngle;

      kit.box(0.44, 0.26, 0.44, cx, 0.15, cz, m.concreteDark, noSolid);
      kit.box(0.34, 0.10, 0.34, cx, 0.33, cz, m.darkMetal, noSolid);
      kit.cyl(0.08, 0.105, 4.18, cx, 2.42, cz, m.darkMetal, { ...noSolid, segs: 12 });

      for (const bandY of [0.85, 2.65, 4.32]) {
        kit.cyl(0.115, 0.115, 0.07, cx, bandY, cz, m.bronze, { ...noSolid, segs: 12 });
      }
      kit.sphere(0.11, cx, 4.58, cz, m.goldMetal, { ...noSolid, segs: 10 });

      const normLen = Math.hypot(archSpanX, archSpanZ);
      const ux = (-sx * archSpanX) / normLen;
      const uz = (-sz * archSpanZ) / normLen;
      kit.box(1.15, 0.08, 0.08, cx + ux * 0.48, 3.85, cz + uz * 0.48, m.darkMetal, {
        ...noSolid,
        ry: inwardYaw,
        rz: sx * -0.48,
      });
      kit.arch(0.92, 0.68, 0.08, 0.08, cx + ux * 0.42, 3.65, cz + uz * 0.42, m.darkMetal, {
        ...noSolid,
        ry: inwardYaw,
      });

      kit.collide(cx, cz, 0.44, 0.44, 4.5);
    }
  }

  // E-Street-facing (+Z) & Courtyard-facing (-Z) overhead tie beams + marquee sign
  for (const sz of [-1, 1]) {
    kit.box(archSpanX * 2 + 0.12, 0.12, 0.16, 0, 4.26, sz * archSpanZ, m.darkMetal, noSolid);
    kit.box(archSpanX * 2 + 0.12, 0.04, 0.20, 0, 4.34, sz * archSpanZ, m.goldMetal, noSolid);
  }
  for (const sx of [-1, 1]) {
    kit.box(0.12, 0.10, archSpanZ * 2 + 0.12, sx * archSpanX, 4.26, 0, m.darkMetal, noSolid);
  }

  kit.sign('E STREET PLAZA', 'DOWNTOWN DAVIS COMMONS • LIVE MUSIC NIGHTLY', 4.8, 0.88, 0, 3.92, archSpanZ, {
    bg: '#142132',
    fg: '#ffd166',
    subColor: '#f5efe6',
    border: '#d99b26',
    emissive: true,
    doubleSide: true,
  });

  // =========================================================================
  // 4. OVERHEAD CRISS-CROSS & PERIMETER WARM FESTOON CAFE LIGHT CANOPY
  // =========================================================================

  const diagSpan = Math.hypot(archSpanX * 2, archSpanZ * 2);
  kit.box(diagSpan, 0.032, 0.032, 0, cableY, 0, m.darkMetal, {
    ...noSolid,
    ry: -diagAngle,
  });
  kit.box(diagSpan, 0.032, 0.032, 0, cableY, 0, m.darkMetal, {
    ...noSolid,
    ry: diagAngle,
  });
  kit.ring(0.16, 0.25, 0, cableY, 0, m.goldMetal, {
    ...noSolid,
    rx: -Math.PI / 2,
    segs: 18,
  });

  /** @type {Array<{ bulb: import('./types.js').MeshHandle, x: number, y: number, z: number, phase: number, swayAxisX: number, swayAxisZ: number }>} */
  const festoonBulbs = [];
  const tSlots = [-0.40, -0.26, -0.12, 0.12, 0.26, 0.40];
  const cableConfigs = [
    { dirX: archSpanX * 2, dirZ: archSpanZ * 2, offX: 0, offZ: 0 },
    { dirX: archSpanX * 2, dirZ: -archSpanZ * 2, offX: 0, offZ: 0 },
    { dirX: 0, dirZ: archSpanZ * 2, offX: -archSpanX, offZ: 0 },
    { dirX: 0, dirZ: archSpanZ * 2, offX: archSpanX, offZ: 0 },
  ];

  let bulbIdx = 0;
  for (let cIdx = 0; cIdx < cableConfigs.length; cIdx++) {
    const cfg = cableConfigs[cIdx];
    const spanLen = Math.hypot(cfg.dirX, cfg.dirZ);
    const perpX = -cfg.dirZ / spanLen;
    const perpZ = cfg.dirX / spanLen;
    const slots = cIdx < 2 ? tSlots : [-0.34, -0.12, 0.12, 0.34];
    for (const t of slots) {
      const bx = cfg.offX + t * cfg.dirX;
      const bz = cfg.offZ + t * cfg.dirZ;
      const sag = (1 - (t / 0.5) * (t / 0.5)) * 0.15;
      const socketY = cableY - 0.04 - sag;
      const bulbY = socketY - 0.095;
      const mat = bulbIdx % 2 === 0 ? m.neonGold : m.windowWarm;

      kit.cyl(0.024, 0.032, 0.065, bx, socketY, bz, m.darkMetal, { ...noSolid, segs: 8 });
      const bulb = kit.sphere(0.085, bx, bulbY, bz, mat, {
        ...noSolid,
        segs: 10,
        dynamic: true,
      });

      festoonBulbs.push({
        bulb,
        x: bx,
        y: bulbY,
        z: bz,
        phase: bulbIdx * 0.72,
        swayAxisX: perpX,
        swayAxisZ: perpZ,
      });
      bulbIdx += 1;
    }
  }

  // =========================================================================
  // 5. CENTRAL GRANITE MISTING FOUNTAIN (lx: 0, lz: 0, 360-DEG CENTERPIECE)
  // =========================================================================

  kit.cyl(1.12, 1.18, 0.16, 0, 0.10, 0, m.concreteDark, { ...noSolid, segs: 24 });
  kit.cyl(1.04, 1.08, 0.24, 0, 0.28, 0, m.concrete, { ...noSolid, segs: 24 });
  kit.ring(0.86, 1.08, 0, 0.405, 0, m.sandstone, {
    ...noSolid,
    rx: -Math.PI / 2,
    segs: 24,
  });
  kit.cyl(0.90, 0.90, 0.04, 0, 0.35, 0, m.water, { ...noSolid, segs: 24 });
  const fountainRipple = kit.ring(0.30, 0.62, 0, 0.378, 0, m.water, {
    ...noSolid,
    rx: -Math.PI / 2,
    segs: 22,
    dynamic: true,
  });

  // Central carved granite pedestal, bronze nozzle collar & upper misting basin
  kit.cyl(0.32, 0.40, 0.56, 0, 0.62, 0, m.concreteDark, { ...noSolid, segs: 16 });
  kit.cyl(0.36, 0.36, 0.07, 0, 0.88, 0, m.bronze, { ...noSolid, segs: 16 });
  kit.cyl(0.56, 0.24, 0.18, 0, 1.02, 0, m.concrete, { ...noSolid, segs: 18 });
  kit.ring(0.46, 0.57, 0, 1.115, 0, m.concreteDark, {
    ...noSolid,
    rx: -Math.PI / 2,
    segs: 18,
  });
  kit.cyl(0.48, 0.48, 0.03, 0, 1.09, 0, m.water, { ...noSolid, segs: 18 });
  kit.cyl(0.08, 0.13, 0.36, 0, 1.28, 0, m.bronze, { ...noSolid, segs: 12 });
  kit.cone(0.09, 0.18, 0, 1.54, 0, m.goldMetal, { ...noSolid, segs: 12 });

  /** @type {Array<{ mesh: import('./types.js').MeshHandle, angle: number, radius: number, baseY: number }>} */
  const mistPlumes = [];
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const radius = 0.22;
    const baseY = 1.48;
    const mesh = kit.sphere(0.11, Math.cos(angle) * radius, baseY, Math.sin(angle) * radius, m.glass, {
      ...noSolid,
      segs: 8,
      dynamic: true,
    });
    mistPlumes.push({ mesh, angle, radius, baseY });
  }
  kit.collide(0, 0, 2.30, 2.30, 2.0, { circleRadius: 1.15 });

  // =========================================================================
  // 6. ACOUSTIC BRICK BUSKER STAGE & COURTYARD LISTENING BENCH (WEST FLANK)
  // =========================================================================

  const bx = -2.85;
  const bz = -1.75;

  // Raised brick & sandstone acoustic busker stage with timber deck & rear brick screen
  kit.box(2.04, 0.22, 1.78, bx, 0.13, bz, m.brick, noSolid);
  kit.box(2.12, 0.05, 1.86, bx, 0.25, bz, m.sandstone, noSolid);
  kit.box(1.80, 0.025, 1.54, bx, 0.278, bz, m.woodLight, noSolid);
  // Low curved-style acoustic brick back wall (finished on both inner & outer sides)
  kit.box(1.96, 0.56, 0.24, bx, 0.55, bz - 0.78, m.warmBrick, noSolid);
  kit.box(2.04, 0.07, 0.32, bx, 0.86, bz - 0.78, m.sandstone, noSolid);

  // Busker acoustic amp & wooden cajón stool
  kit.box(0.36, 0.44, 0.34, bx - 0.56, 0.50, bz - 0.26, m.espresso, noSolid);
  kit.box(0.03, 0.34, 0.26, bx - 0.37, 0.50, bz - 0.26, m.goldMetal, noSolid);
  kit.box(0.32, 0.44, 0.32, bx - 0.48, 0.50, bz + 0.34, m.woodLight, noSolid);

  // Leaning acoustic guitar on steel stand
  kit.box(0.05, 0.36, 0.28, bx + 0.08, 0.54, bz - 0.36, m.woodLight, {
    ...noSolid,
    ry: 0.35,
    rz: 0.22,
  });
  kit.box(0.04, 0.56, 0.07, bx + 0.01, 0.94, bz - 0.39, m.espresso, {
    ...noSolid,
    ry: 0.35,
    rz: 0.22,
  });

  // Steel mic stand with boom arm & retro capsule mic
  const mx = bx + 0.38;
  const mz = bz - 0.02;
  kit.cyl(0.14, 0.16, 0.04, mx, 0.30, mz, m.darkMetal, { ...noSolid, segs: 12 });
  kit.cyl(0.018, 0.022, 1.38, mx, 1.00, mz, m.steel, { ...noSolid, segs: 8 });
  kit.box(0.42, 0.022, 0.022, mx + 0.12, 1.66, mz, m.steel, { ...noSolid, rz: 0.32 });
  kit.sphere(0.048, mx + 0.32, 1.74, mz, m.steel, { ...noSolid, segs: 10 });

  // Open velvet-lined guitar case with shimmering tip spark
  const gx = bx + 0.36;
  const gz = bz + 0.42;
  kit.box(0.56, 0.09, 0.32, gx, 0.33, gz, m.espresso, { ...noSolid, ry: -0.35 });
  kit.box(0.50, 0.03, 0.26, gx, 0.37, gz, m.hotRed, { ...noSolid, ry: -0.35 });
  kit.box(0.56, 0.05, 0.32, gx - 0.08, 0.50, gz - 0.16, m.espresso, {
    ...noSolid,
    ry: -0.35,
    rx: -1.18,
  });
  kit.box(0.50, 0.02, 0.26, gx - 0.07, 0.50, gz - 0.14, m.hotRed, {
    ...noSolid,
    ry: -0.35,
    rx: -1.18,
  });
  const tipSpark = kit.sphere(0.065, gx + 0.02, 0.44, gz + 0.02, m.goldMetal, {
    ...noSolid,
    segs: 8,
    dynamic: true,
  });
  kit.collide(bx, bz, 2.08, 1.82, 1.75);

  // SW Quadrant: Acoustic Brick & Wood Listening Bench + Café Lantern Table
  const lxBench = -2.85;
  const lzBench = 1.85;
  kit.box(1.90, 0.42, 0.56, lxBench, 0.23, lzBench + 0.28, m.brick, noSolid);
  kit.box(1.98, 0.08, 0.64, lxBench, 0.48, lzBench + 0.28, m.sandstone, noSolid);
  kit.box(1.76, 0.06, 0.44, lxBench, 0.54, lzBench + 0.26, m.woodLight, noSolid);
  kit.box(1.84, 0.24, 0.12, lxBench, 0.72, lzBench + 0.52, m.wood, noSolid);
  kit.collide(lxBench, lzBench + 0.28, 1.98, 0.68, 0.90);

  // =========================================================================
  // 7. TWO SHADED CAFÉ BISTRO TABLES & STRIPED PATIO UMBRELLAS (EAST FLANK)
  // =========================================================================

  const bistroPositions = [
    { tx: 2.85, tz: -1.75, topAccent: m.hotRed },
    { tx: 2.85, tz: 1.75, topAccent: m.teal },
  ];
  const stripeColors = /** @type {const} */ ([m.hotRed, m.white, m.teal]);

  for (const { tx, tz, topAccent } of bistroPositions) {
    kit.cyl(0.24, 0.28, 0.05, tx, 0.065, tz, m.darkMetal, { ...noSolid, segs: 14 });
    kit.cyl(0.04, 0.045, 0.72, tx, 0.44, tz, m.darkMetal, { ...noSolid, segs: 10 });
    kit.cyl(0.52, 0.52, 0.05, tx, 0.80, tz, m.wood, { ...noSolid, segs: 16 });
    kit.cyl(0.055, 0.042, 0.09, tx - 0.16, 0.87, tz - 0.12, m.white, { ...noSolid, segs: 10 });
    kit.cyl(0.055, 0.042, 0.09, tx + 0.15, 0.87, tz + 0.14, topAccent, { ...noSolid, segs: 10 });

    for (const cxOff of [-0.58, 0.58]) {
      const chX = tx + cxOff;
      const backDir = Math.sign(cxOff);
      kit.cyl(0.18, 0.18, 0.04, chX, 0.46, tz, m.woodLight, { ...noSolid, segs: 12 });
      kit.cyl(0.03, 0.03, 0.42, chX, 0.25, tz, m.darkMetal, { ...noSolid, segs: 8 });
      kit.box(0.04, 0.36, 0.32, chX + backDir * 0.16, 0.66, tz, m.darkMetal, noSolid);
    }

    kit.cyl(0.026, 0.026, 2.35, tx, 1.82, tz, m.darkMetal, { ...noSolid, segs: 10 });
    kit.cone(1.06, 0.46, tx, 2.74, tz, m.white, { ...noSolid, segs: 12 });

    const ribCount = 6;
    for (let r = 0; r < ribCount; r++) {
      const ang = (r / ribCount) * Math.PI * 2;
      const stripeMat = stripeColors[r % stripeColors.length];
      const rxMid = tx + Math.cos(ang) * 0.52;
      const rzMid = tz - Math.sin(ang) * 0.52;
      kit.box(1.04, 0.045, 0.34, rxMid, 2.76, rzMid, stripeMat, {
        ...noSolid,
        ry: ang,
        rz: -0.41,
      });
      const rxEdge = tx + Math.cos(ang) * 1.03;
      const rzEdge = tz - Math.sin(ang) * 1.03;
      kit.box(0.04, 0.13, 0.46, rxEdge, 2.47, rzEdge, stripeMat, {
        ...noSolid,
        ry: ang,
      });
    }
    kit.sphere(0.06, tx, 3.01, tz, m.goldMetal, { ...noSolid, segs: 10 });

    kit.collide(tx, tz, 1.38, 1.38, 2.8, { circleRadius: 0.72 });
  }

  // =========================================================================
  // 8. WARM STRING-LIGHT & BUSKER LIGHTING (2 LIGHTS)
  // =========================================================================

  kit.light(0xffd27d, 1.5, 18, 0, 3.85, 0);
  kit.light(0xffb85c, 1.05, 12, bx + 0.2, 1.9, bz + 0.1);

  // =========================================================================
  // 9. INTERACTION & GENTLE STRING-LIGHT / MIST SHIMMER ANIMATION
  // =========================================================================

  kit.interact({
    id: 'E_STREET_BUSKER_TIP',
    lx: -1.1,
    ly: 0,
    lz: -0.6,
    radius: 4.5,
    holdDurationMs: 0,
    cooldownMs: 5000,
    label: 'Press E · Tip the E Street Acoustic Busker',
    effect: 'BELL',
    title: 'E Street Plaza Jam Session',
    subtitle: 'Downtown Davis Under the String Lights',
    toast: 'Dropped a tip! Warm acoustic guitar fills E Street Plaza!',
    tone: 'gold',
  });

  kit.animate((s) => {
    const t = s.time;
    const boost = Math.max(0, Number(s.activeBoost) || 0);

    for (let i = 0; i < festoonBulbs.length; i++) {
      const b = festoonBulbs[i];
      const shimmer = 0.90 + 0.13 * Math.sin(t * (2.1 + (i % 4) * 0.32) + b.phase) + boost * 0.22;
      const sway = Math.sin(t * 1.35 + b.phase) * (0.014 + boost * 0.026);
      b.bulb.setScale(shimmer, shimmer, shimmer);
      b.bulb.setPos(b.x + b.swayAxisX * sway, b.y + Math.abs(sway) * 0.25, b.z + b.swayAxisZ * sway);
    }

    const ripple = 0.90 + 0.14 * Math.sin(t * 2.4) + boost * 0.08;
    fountainRipple.setScale(ripple, ripple, 1);

    // Subtle rising mist plumes around the central granite fountain nozzle
    for (let i = 0; i < mistPlumes.length; i++) {
      const p = mistPlumes[i];
      const cycle = (t * 0.75 + i / mistPlumes.length) % 1;
      const r = p.radius + cycle * 0.36;
      const y = p.baseY + Math.sin(cycle * Math.PI) * 0.34;
      const sc = 0.65 + Math.sin(cycle * Math.PI) * 0.65 + boost * 0.2;
      p.mesh.setPos(Math.cos(p.angle + t * 0.25) * r, y, Math.sin(p.angle + t * 0.25) * r);
      p.mesh.setScale(sc, sc * 0.85, sc);
    }

    const tipBob = Math.sin(t * 2.8) * (0.015 + boost * 0.045);
    const tipScale = 1 + boost * 0.35;
    tipSpark.setPos(gx + 0.02, 0.44 + tipBob, gz + 0.02);
    tipSpark.setScale(tipScale, tipScale, tipScale);
  });
}
