/**
 * B36: Main Quad Centennial Walk & Compass Pergola (12.60, 87.30, yaw 0.2189).
 * Aligned with the real UC Davis Main Quad Centennial Walk & Center Circle
 * framed by surveyed crescent planter beds (Area[182] & Area[183] in davis.json).
 *
 * Features a flush inlaid brick, sandstone, Aggie Navy, and bronze 1908
 * Centennial Compass Medallion plaza (ly <= 0.05m, { solid: false }) leaving
 * the 8m Centennial Walk promenade (lx in [-3.8..+3.8]) completely unobstructed,
 * flanked by twin 4-sided redwood-and-copper wisteria pergolas, curved brick
 * bench planters (lx = ±5.4..±6.8m), purple/lavender wisteria blooms,
 * commemorative Centennial bronze plaques, and the animated golden Centennial Chime.
 *
 * Pure BuildingKit module — zero `'three'` imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B36_QUAD_CENTENNIAL_PERGOLA',
  slug: 'b36_quad_centennial_pergola',
  name: 'Main Quad Centennial Walk & Compass Pergola',
  district: 'MAIN_QUAD',
  campusId: null,
  origin: Object.freeze({ x: 12.6, z: 87.3, yaw: 0.2189 }),
  detailRadius: 185,
  architecturalStyle: 'Centennial Brick Compass Medallion & Redwood-Copper Wisteria Arbor',
  references: Object.freeze([
    'https://www.ucdavis.edu/about/visit/campus-tour',
    'https://campusmap.ucdavis.edu/',
  ]),
});

/** @param {import('./types.js').BuildingKit} kit */
export function build(kit) {
  const m = kit.mats;
  const noSolid = { solid: false };

  // =========================================================================
  // 1. FLUSH CENTENNIAL COMPASS MEDALLION PLAZA (lx in [-3.8..+3.8])
  //    Strictly { solid: false } and top y <= 0.05m so walk & bike traffic
  //    passes straight down the 8m Centennial Walk completely unobstructed.
  // =========================================================================

  kit.cyl(3.74, 3.74, 0.01, 0, 0.005, 0, m.sandstone, { ...noSolid, segs: 36 });
  kit.cyl(3.46, 3.46, 0.014, 0, 0.007, 0, m.brick, { ...noSolid, segs: 36 });
  kit.cyl(3.12, 3.12, 0.018, 0, 0.009, 0, m.sandstone, { ...noSolid, segs: 36 });
  kit.ring(2.84, 3.04, 0, 0.02, 0, m.bronze, { ...noSolid, rx: -Math.PI / 2, segs: 36 });
  kit.cyl(2.02, 2.02, 0.022, 0, 0.011, 0, m.navy, { ...noSolid, segs: 32 });
  kit.ring(1.92, 2.06, 0, 0.025, 0, m.goldMetal, { ...noSolid, rx: -Math.PI / 2, segs: 32 });
  kit.cyl(1.3, 1.3, 0.028, 0, 0.014, 0, m.warmBrick, { ...noSolid, segs: 28 });
  kit.cyl(0.94, 0.94, 0.032, 0, 0.016, 0, m.sandstone, { ...noSolid, segs: 28 });
  kit.cyl(0.64, 0.66, 0.036, 0, 0.018, 0, m.bronze, { ...noSolid, segs: 24 });
  kit.ring(0.46, 0.56, 0, 0.038, 0, m.goldMetal, { ...noSolid, rx: -Math.PI / 2, segs: 24 });
  kit.cyl(0.24, 0.24, 0.04, 0, 0.02, 0, m.gold, { ...noSolid, segs: 18 });

  // Cardinal N-S & E-W bronze compass bars + 4 flush gold-metal cardinal arrowheads
  kit.box(0.22, 0.026, 5.64, 0, 0.017, 0, m.bronze, noSolid);
  kit.box(5.64, 0.026, 0.22, 0, 0.017, 0, m.bronze, noSolid);
  for (const [cx, cz] of [
    [0, -2.94],
    [0, 2.94],
    [-2.94, 0],
    [2.94, 0],
  ]) {
    kit.box(0.36, 0.024, 0.36, cx, 0.022, cz, m.goldMetal, { ...noSolid, ry: Math.PI / 4 });
  }

  // Intercardinal gold rays (NE, NW, SE, SW) + 4 corner diamond inlays
  kit.box(0.13, 0.022, 4.2, 0, 0.018, 0, m.goldMetal, { ...noSolid, ry: Math.PI / 4 });
  kit.box(0.13, 0.022, 4.2, 0, 0.018, 0, m.goldMetal, { ...noSolid, ry: -Math.PI / 4 });
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      kit.box(0.22, 0.024, 0.22, sx * 1.7, 0.021, sz * 1.7, m.gold, noSolid);
    }
  }

  // North & South Centennial Walk flush threshold bands (top y <= 0.02m)
  for (const sz of [-1, 1]) {
    kit.box(3.4, 0.016, 0.54, 0, 0.008, sz * 3.8, m.warmBrick, noSolid);
    kit.box(3.64, 0.014, 0.14, 0, 0.007, sz * 4.12, m.sandstone, noSolid);
  }

  // =========================================================================
  // 2. TWIN 4-SIDED REDWOOD & COPPER WISTERIA PERGOLAS (|lx| >= 4.15m)
  //    All pier & planter colliders strictly outside |lx| >= 4.4m.
  // =========================================================================

  /** @type {Array<{ banner: import('./types.js').MeshHandle, stripe: import('./types.js').MeshHandle, x: number, z: number, phase: number }>} */
  const banners = [];

  for (const side of [-1, 1]) {
    const innerX = side * 4.75;
    const outerX = side * 7.1;
    const midX = side * 5.925;

    // Flush sandstone pergola wing plinth apron (|lx| in [4.18..7.67])
    kit.box(3.48, 0.018, 7.42, midX, 0.009, 0, m.sandstone, noSolid);

    // 8 stone-and-brick piers per pergola (4 inner + 4 outer framing 3 bays)
    for (const px of [innerX, outerX]) {
      for (const pz of [-3.2, -1.1, 1.1, 3.2]) {
        kit.box(0.58, 0.2, 0.58, px, 0.1, pz, m.sandstone, noSolid);
        kit.box(0.46, 0.86, 0.46, px, 0.63, pz, m.brick, noSolid);
        kit.box(0.54, 0.12, 0.54, px, 1.12, pz, m.sandstone, noSolid);
        kit.box(0.32, 0.12, 0.32, px, 1.24, pz, m.copper, noSolid);
        kit.box(0.26, 2.34, 0.26, px, 2.41, pz, m.wood, noSolid);
        kit.box(0.34, 0.14, 0.34, px, 3.55, pz, m.copper, noSolid);
        kit.collide(px, pz, 0.58, 0.58, 3.65);
      }
    }

    // Longitudinal redwood carrier girders + North/South copper end-caps
    for (const px of [innerX, outerX]) {
      kit.box(0.18, 0.24, 7.44, px, 3.74, 0, m.wood, noSolid);
      for (const sz of [-1, 1]) {
        kit.box(0.22, 0.26, 0.05, px, 3.74, sz * 3.73, m.copper, noSolid);
      }
    }

    // 4-sided copper fascia headers around all 4 edges of the pergola roof
    kit.box(0.06, 0.14, 7.4, side * 4.22, 3.84, 0, m.copper, noSolid);
    kit.box(0.06, 0.14, 7.4, side * 7.62, 3.84, 0, m.copper, noSolid);
    for (const sz of [-1, 1]) {
      kit.box(3.46, 0.14, 0.06, midX, 3.84, sz * 3.66, m.copper, noSolid);
      // Center-bay inner decorative copper arch transom rails (lz = ±1.10)
      kit.box(2.35, 0.14, 0.12, midX, 3.52, sz * 1.1, m.wood, noSolid);
      kit.box(2.35, 0.04, 0.14, midX, 3.44, sz * 1.1, m.copper, noSolid);
    }

    // 9 transverse redwood rafters topped with copper ridge flashing
    for (const rz of [-3.4, -2.55, -1.7, -0.85, 0.0, 0.85, 1.7, 2.55, 3.4]) {
      kit.box(3.5, 0.18, 0.12, midX, 3.92, rz, m.wood, noSolid);
      kit.box(3.52, 0.035, 0.13, midX, 4.02, rz, m.copper, noSolid);
    }

    // 5 longitudinal copper trellis purlins completing the overhead lattice
    for (const purlinOffset of [-1.5, -0.75, 0.0, 0.75, 1.5]) {
      kit.box(0.06, 0.06, 7.36, midX + purlinOffset, 4.05, 0, m.copper, noSolid);
    }

    // Climbing woody wisteria vine trunks up the outer corner piers
    for (const vz of [-3.2, 3.2]) {
      kit.cyl(0.055, 0.085, 2.55, outerX - side * 0.18, 2.4, vz, m.espresso, {
        ...noSolid,
        segs: 8,
      });
    }

    // Overhead canopy green wisteria foliage mats (all 3 bays, inner & outer)
    /** @type {Array<[number, number, number, number]>} */
    const foliageMats = [
      [-2.65, -0.85, 4.16, 0.56],
      [-2.45, 0.75, 4.18, 0.54],
      [-1.35, 0.05, 4.18, 0.58],
      [0.0, -0.75, 4.2, 0.56],
      [0.1, 0.8, 4.18, 0.56],
      [1.4, -0.1, 4.18, 0.58],
      [2.6, -0.8, 4.16, 0.54],
      [2.7, 0.85, 4.16, 0.56],
    ];
    for (const [fz, fxOff, fy, r] of foliageMats) {
      kit.sphere(r, midX + fxOff, fy, fz, m.canopyGreen, { ...noSolid, sy: 0.48, segs: 10 });
    }

    // Cascading purple/lavender wisteria bloom racemes visible from all 4 sides
    /** @type {Array<[number, number, number]>} */
    const wisteriaRacemes = [
      [-2.95, -1.25, 3.58],
      [-2.3, -0.55, 3.54],
      [-1.95, 1.15, 3.56],
      [-1.3, -1.2, 3.55],
      [-0.7, 0.65, 3.56],
      [-0.25, -1.3, 3.54],
      [0.4, 1.2, 3.55],
      [1.15, -0.6, 3.58],
      [1.75, 1.1, 3.54],
      [2.3, -1.25, 3.56],
      [2.95, 0.55, 3.55],
      [3.05, 1.25, 3.58],
    ];
    for (const [wz, wxOff, wy] of wisteriaRacemes) {
      const wx = midX + wxOff;
      kit.cone(0.1, 0.4, wx, wy, wz, m.neonMagenta, { ...noSolid, rx: Math.PI, segs: 8 });
      kit.sphere(0.065, wx, wy - 0.18, wz, m.stuccoTrim, {
        ...noSolid,
        sy: 1.35,
        segs: 8,
      });
    }

    // =======================================================================
    // 3. CURVED BRICK BENCH PLANTERS (lx = ±5.4..±6.8m, matching Area[182]/[183])
    // =======================================================================

    const arcRadius = 6.18;
    const benchRadius = 5.48;

    for (const theta of [-0.4, -0.2, 0.0, 0.2, 0.4]) {
      const bx = side * arcRadius * Math.cos(theta);
      const bz = arcRadius * Math.sin(theta);
      const ry = -side * theta;

      // Brick planter wall (colliders stay strictly at |lx| >= 5.05m)
      kit.box(0.82, 0.56, 1.26, bx, 0.28, bz, m.brick, { solid: true, ry });
      kit.box(0.92, 0.09, 1.32, bx, 0.6, bz, m.sandstone, { ...noSolid, ry });
      kit.box(0.64, 0.06, 1.14, bx, 0.59, bz, m.espresso, { ...noSolid, ry });

      // Planter foliage & lavender tufts inside each crescent planter segment
      kit.sphere(0.28, bx, 0.74, bz, m.canopyGreen, { ...noSolid, sy: 0.72, segs: 8 });
      kit.sphere(0.11, bx - side * 0.08, 0.86, bz - 0.26, m.neonMagenta, {
        ...noSolid,
        sy: 1.25,
        segs: 7,
      });
      kit.sphere(0.1, bx + side * 0.08, 0.84, bz + 0.26, m.stuccoTrim, {
        ...noSolid,
        sy: 1.2,
        segs: 7,
      });

      // Curved redwood bench seats cantilevered along the North & South planter bays
      if (Math.abs(theta) > 0.1) {
        const sx = side * benchRadius * Math.cos(theta);
        const sz = benchRadius * Math.sin(theta);
        kit.box(0.42, 0.07, 1.04, sx, 0.44, sz, m.woodLight, { ...noSolid, ry });
        kit.box(0.34, 0.36, 0.08, sx, 0.22, sz - 0.34, m.darkMetal, { ...noSolid, ry });
        kit.box(0.34, 0.36, 0.08, sx, 0.22, sz + 0.34, m.darkMetal, { ...noSolid, ry });
      }
    }

    // =======================================================================
    // 4. SWAYING AGGIE NAVY & GOLD CORNER BANNERS (|lx| >= 4.25m)
    // =======================================================================

    /** @type {Array<[number, boolean]>} */
    const cornerFlags = [
      [-3.2, side < 0],
      [3.2, side > 0],
    ];
    for (const [pz, isNavy] of cornerFlags) {
      const poleX = innerX;
      kit.cyl(0.032, 0.042, 1.72, poleX, 4.74, pz, m.copper, { ...noSolid, segs: 10 });
      kit.sphere(0.065, poleX, 5.62, pz, m.goldMetal, { ...noSolid, segs: 10 });
      kit.cyl(0.018, 0.018, 0.52, poleX - side * 0.24, 5.34, pz, m.copper, {
        ...noSolid,
        rz: Math.PI / 2,
        segs: 8,
      });

      const flagX = poleX - side * 0.28;
      const mainMat = isNavy ? m.navy : m.gold;
      const trimMat = isNavy ? m.gold : m.navy;
      const banner = kit.box(0.4, 0.88, 0.03, flagX, 4.9, pz, mainMat, {
        dynamic: true,
        solid: false,
      });
      const stripe = kit.box(0.41, 0.16, 0.036, flagX, 4.64, pz, trimMat, {
        dynamic: true,
        solid: false,
      });
      banners.push({
        banner,
        stripe,
        x: flagX,
        z: pz,
        phase: (side + 1) * 0.9 + (pz > 0 ? 1.3 : 0.2),
      });
    }

    // Copper medallion nameplates on both North & South pergola end fascias
    for (const sz of [-1, 1]) {
      kit.box(0.92, 0.22, 0.05, midX, 3.84, sz * 3.71, m.bronze, noSolid);
      kit.box(0.76, 0.12, 0.06, midX, 3.84, sz * 3.72, m.goldMetal, noSolid);
    }
  }

  // =========================================================================
  // 5. COMMEMORATIVE CENTENNIAL BRONZE PLAQUES (WEST BAY, lx = -4.85m)
  // =========================================================================

  const westX = -4.85;
  kit.box(0.58, 0.2, 1.12, westX, 0.1, 0, m.sandstone, noSolid);
  kit.box(0.46, 0.84, 0.96, westX, 0.62, 0, m.brick, noSolid);
  kit.box(0.54, 0.1, 1.04, westX, 1.09, 0, m.sandstone, noSolid);
  kit.collide(westX, 0, 0.58, 1.12, 1.85);

  // Double-sided cast-bronze plaques (walk-facing & outer-quad-facing)
  for (const fxOff of [-0.24, 0.24]) {
    kit.box(0.05, 0.44, 0.72, westX + fxOff, 0.66, 0, m.bronze, noSolid);
    kit.box(0.06, 0.32, 0.6, westX + fxOff, 0.66, 0, m.goldMetal, noSolid);
  }
  // Centennial bronze-and-copper sundial crest atop the West stele
  kit.cyl(0.14, 0.18, 0.24, westX, 1.26, 0, m.bronze, { ...noSolid, segs: 12 });
  kit.cyl(0.24, 0.24, 0.05, westX, 1.4, 0, m.copper, { ...noSolid, segs: 18 });
  kit.cone(0.12, 0.22, westX, 1.52, 0, m.goldMetal, { ...noSolid, segs: 8 });

  kit.sign('UC DAVIS QUAD', 'CENTENNIAL WALK • EST. 1908', 1.65, 0.44, -4.75, 3.05, 0, {
    ry: Math.PI / 2,
    bg: '#0b2341',
    fg: '#ffbf00',
    subColor: '#f2ead9',
    border: '#d4a017',
    emissive: true,
    doubleSide: true,
  });

  // =========================================================================
  // 6. ANIMATED GOLDEN CENTENNIAL CHIME & PLAQUE (EAST BAY, lx = +4.85m)
  // =========================================================================

  const eastX = 4.85;
  kit.box(0.58, 0.2, 1.12, eastX, 0.1, 0, m.sandstone, noSolid);
  kit.box(0.46, 0.68, 0.96, eastX, 0.54, 0, m.brick, noSolid);
  kit.box(0.54, 0.1, 1.04, eastX, 0.93, 0, m.sandstone, noSolid);
  kit.collide(eastX, 0, 0.58, 1.12, 2.55);

  // Double-sided commemorative bronze plaques on the East Chime plinth
  for (const fxOff of [-0.24, 0.24]) {
    kit.box(0.05, 0.36, 0.68, eastX + fxOff, 0.56, 0, m.bronze, noSolid);
    kit.box(0.06, 0.24, 0.56, eastX + fxOff, 0.56, 0, m.goldMetal, noSolid);
  }

  // Copper-and-dark-steel Chime Arch frame
  for (const sz of [-1, 1]) {
    kit.cyl(0.055, 0.065, 1.42, eastX, 1.68, sz * 0.72, m.darkMetal, { ...noSolid, segs: 12 });
    kit.cyl(0.085, 0.095, 0.12, eastX, 1.04, sz * 0.72, m.copper, { ...noSolid, segs: 12 });
    kit.sphere(0.07, eastX, 2.46, sz * 0.78, m.goldMetal, { ...noSolid, segs: 10 });
  }
  kit.box(0.09, 0.09, 1.56, eastX, 2.4, 0, m.copper, noSolid);

  // 5 graduated golden-metal & bronze tubular Centennial Chimes
  const chimeTopY = 2.36;
  /** @type {Array<{ tube: import('./types.js').MeshHandle, z: number, halfH: number, phase: number }>} */
  const chimes = [];
  for (let i = 0; i < 5; i++) {
    const cz = (i - 2) * 0.22;
    const h = 1.08 - i * 0.095;
    const halfH = h * 0.5;
    const mat = i % 2 === 0 ? m.goldMetal : m.bronze;
    const tube = kit.cyl(0.036, 0.036, h, eastX, chimeTopY - halfH, cz, mat, {
      dynamic: true,
      solid: false,
      segs: 12,
    });
    chimes.push({ tube, z: cz, halfH, phase: i * 0.75 });
  }

  // Animated golden wind-sail striker pendulum & resonance halo ring
  const strikerPivotY = 2.38;
  const strikerLen = 0.72;
  const strikerX = eastX - 0.12;
  const strikerRod = kit.cyl(0.014, 0.014, strikerLen, strikerX, strikerPivotY - strikerLen * 0.5, 0, m.copper, {
    dynamic: true,
    solid: false,
    segs: 8,
  });
  const strikerBall = kit.sphere(0.065, strikerX, strikerPivotY - strikerLen, 0, m.goldMetal, {
    dynamic: true,
    solid: false,
    segs: 12,
  });
  const chimeHalo = kit.ring(0.14, 0.19, eastX - 0.14, 1.78, 0, m.neonGold, {
    dynamic: true,
    solid: false,
    ry: Math.PI / 2,
    segs: 20,
  });

  kit.sign('CENTENNIAL CHIME', '1908 • MAIN QUAD CIRCLE • 2008', 1.65, 0.44, 4.75, 3.05, 0, {
    ry: Math.PI / 2,
    bg: '#0b2341',
    fg: '#ffbf00',
    subColor: '#f2ead9',
    border: '#d4a017',
    emissive: true,
    doubleSide: true,
  });

  // =========================================================================
  // 7. ARCHITECTURAL LIGHTING, INTERACTION ZONE & ANIMATION
  // =========================================================================

  kit.light(0xffd699, 1.4, 18, -5.8, 3.35, 0);
  kit.light(0xffd699, 1.4, 18, 5.8, 3.35, 0);
  kit.light(0xffe0a3, 1.15, 16, 0, 3.6, 0);

  kit.interact({
    id: 'QUAD_NOON_CARILLON',
    lx: 3.2,
    ly: 0,
    lz: 0.0,
    radius: 3.8,
    holdDurationMs: 0,
    cooldownMs: 5000,
    label: 'Press E · Sound the Centennial Quad Chime',
    effect: 'CHIME',
    title: 'Centennial Walk Golden Chime',
    subtitle: 'UC Davis Main Quad • Est. 1908',
    toast: 'CHIME! Golden Centennial chimes shimmer across the Main Quad!',
    tone: 'gold',
  });

  kit.animate((s) => {
    const boost = Math.max(0, Number(s.activeBoost) || 0);
    const t = s.time;

    // Gently swaying Aggie Navy/Gold corner banners pinned at y = 5.34
    for (let i = 0; i < banners.length; i++) {
      const b = banners[i];
      const sway = Math.sin(t * (1.7 + boost * 1.4) + b.phase) * (0.09 + boost * 0.14);
      const yawFlutter = Math.cos(t * 2.3 + b.phase) * (0.06 + boost * 0.12);
      const sinS = Math.sin(sway);
      const cosS = Math.cos(sway);

      b.banner.setPos(b.x + 0.44 * sinS, 5.34 - 0.44 * cosS, b.z);
      b.banner.setRot(0, yawFlutter, sway);

      b.stripe.setPos(b.x + 0.7 * sinS, 5.34 - 0.7 * cosS, b.z);
      b.stripe.setRot(0, yawFlutter, sway);
    }

    // Harmonic golden Centennial Chime cascade swinging along the Z-axis
    const chimeFreq = boost > 0.05 ? 6.8 : 1.9;
    const chimeAmp = 0.03 + boost * 0.24;
    for (let i = 0; i < chimes.length; i++) {
      const c = chimes[i];
      const swing = Math.sin(t * chimeFreq + c.phase) * chimeAmp;
      c.tube.setPos(eastX, chimeTopY - c.halfH * Math.cos(swing), c.z + c.halfH * Math.sin(swing));
      c.tube.setRot(swing, 0, 0);
    }

    // Golden wind-sail striker pendulum & resonance halo pulse
    const strikerAngle = Math.sin(t * (boost > 0.05 ? 8.5 : 1.6)) * (0.08 + boost * 0.55);
    const sinA = Math.sin(strikerAngle);
    const cosA = Math.cos(strikerAngle);
    strikerRod.setPos(strikerX, strikerPivotY - strikerLen * 0.5 * cosA, strikerLen * 0.5 * sinA);
    strikerRod.setRot(strikerAngle, 0, 0);
    strikerBall.setPos(strikerX, strikerPivotY - strikerLen * cosA, strikerLen * sinA);

    const haloScale = 1 + boost * (0.55 + 0.28 * Math.sin(t * 14.0));
    chimeHalo.setScale(haloScale, haloScale, haloScale);
  });
}
