/**
 * B56: Everson Hall Mid-Century Breeze-Block & Polyhedron Court (Central Campus).
 * 1960s mid-century architectural pierced white concrete breeze-block screen
 * colonnade framing warm interior studio glow, cantilevered brutalist sun canopy,
 * terrazzo pedestal supporting an animated rotating golden gimbal gyroscope &
 * Platonic polyhedron sculpture celebrating Mathematics & Design.
 *
 * Pure BuildingKit module — zero `'three'` imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B56_EVERSON_HALL_ARCADE',
  slug: 'b56_everson_hall_arcade',
  name: 'Everson Hall Mid-Century Breeze-Block & Polyhedron Court',
  district: 'CENTRAL_CAMPUS',
  campusId: 238,
  origin: Object.freeze({ x: -86.30, z: 347.52, yaw: 3.1301 }),
  detailRadius: 160,
  architecturalStyle: '1960s Mid-Century Decorative Breeze-Block Arcade',
  references: Object.freeze([
    'https://www.math.ucdavis.edu/',
    'https://arts.ucdavis.edu/design',
  ]),
});

/** @param {import('./types.js').BuildingKit} kit */
export function build(kit) {
  const m = kit.mats;
  const noSolid = { solid: false };

  // =========================================================================
  // 1. TERRAZZO PLAZA APRON, FLANKING PIERS & CANTILEVERED BRUTALIST CANOPY
  //    All solids & colliders strictly inside lx in [-5.2 .. 5.2], lz in [0.1 .. 2.2]
  // =========================================================================

  // 1-2. Terrazzo courtyard apron & inlaid dark-terrazzo exhibition runner (socketed to lz = -1.3m)
  kit.box(10.4, 0.08, 3.46, 0, 0.04, 0.43, m.concrete, noSolid);
  kit.box(4.20, 0.02, 3.38, 0, 0.09, 0.39, m.concreteDark, noSolid);

  // 3-8. Twin flanking brutalist piers, cap stones & arcade colonnade end walls/beams
  for (const sx of [-1, 1]) {
    kit.box(1.00, 3.60, 2.20, sx * 4.70, 1.84, -0.20, m.concrete, noSolid);
    kit.box(1.06, 0.14, 2.24, sx * 4.70, 3.70, -0.18, m.stuccoTrim, noSolid);
    kit.box(0.28, 0.30, 3.38, sx * 4.88, 3.35, 0.39, m.stuccoTrim, noSolid);
    kit.collide(sx * 4.70, 0.56, 0.96, 0.76, 3.75);
  }

  // 9-20. Cantilevered brutalist sun canopy, dark-metal fascia wrap, soffits, ribs & parapet backs
  kit.box(10.4, 0.24, 3.40, 0, 3.58, 0.40, m.concrete, noSolid);
  kit.box(10.48, 0.10, 0.10, 0, 3.68, 2.08, m.darkMetal, noSolid);
  kit.box(10.0, 0.06, 3.34, 0, 3.44, 0.37, m.stuccoTrim, noSolid);
  for (const sx of [-1, 1]) {
    kit.box(0.10, 0.10, 3.44, sx * 5.19, 3.68, 0.41, m.darkMetal, noSolid);
    kit.box(2.50, 0.22, 3.38, sx * 3.95, 3.79, 0.39, m.stuccoTrim, noSolid);
    kit.box(0.06, 0.96, 3.36, sx * 2.69, 4.14, 0.38, m.darkMetal, noSolid);
  }
  for (const rx of [-3.4, -1.35, 1.35, 3.4]) {
    kit.box(0.18, 0.18, 3.35, rx, 3.38, 0.375, m.stuccoTrim, noSolid);
  }
  kit.box(5.40, 0.96, 0.14, 0, 4.14, 2.00, m.darkMetal, noSolid);
  kit.box(5.36, 0.94, 3.30, 0, 4.14, 0.35, m.concrete, noSolid);
  kit.box(5.44, 0.08, 3.38, 0, 4.64, 0.38, m.darkMetal, noSolid);

  // 14-21. Four slender 1960s white-enamel colonnade columns with dark-metal collars
  for (const cx of [-4.88, -1.68, 1.68, 4.88]) {
    kit.cyl(0.09, 0.11, 3.38, cx, 1.77, 1.94, m.white, { ...noSolid, segs: 12 });
    kit.cyl(0.14, 0.16, 0.16, cx, 0.16, 1.94, m.darkMetal, { ...noSolid, segs: 12 });
    kit.collide(cx, 1.94, 0.32, 0.32, 3.4, { circleRadius: 0.18 });
  }

  // Main Everson Hall marquee sign
  kit.sign('EVERSON HALL', 'MATHEMATICS & DESIGN EXHIBITION COURT', 5.2, 0.84, 0, 4.14, 2.10, {
    bg: '#0b2341',
    fg: '#ffbf00',
    subColor: '#f4f1ea',
    border: '#d99b26',
    emissive: true,
  });

  // =========================================================================
  // 2. CENTRAL RECESSED GALLERY WALL & GEOMETRIC DESIGN RELIEF
  // =========================================================================

  // 22-27. Recessed stuccoTrim backdrop wall (socketed to lz = -1.3m), clerestory & relief
  kit.box(3.60, 3.38, 1.65, 0, 1.77, -0.475, m.stuccoTrim, noSolid);
  kit.box(3.36, 0.44, 0.10, 0, 3.06, 0.34, m.windowWarm, noSolid);
  kit.box(3.42, 0.08, 0.14, 0, 2.82, 0.35, m.darkMetal, noSolid);
  kit.box(1.10, 1.60, 0.06, -0.78, 1.72, 0.36, m.navy, noSolid);
  kit.box(0.86, 1.12, 0.06, 0.68, 1.56, 0.36, m.teal, noSolid);
  kit.box(2.10, 0.08, 0.07, 0, 2.24, 0.37, m.goldMetal, noSolid);
  kit.collide(0, 0.24, 3.60, 0.24, 3.46);

  // =========================================================================
  // 3. 1960S PIERCED CONCRETE BREEZE-BLOCK SCREEN COLONNADE (LEFT & RIGHT)
  // =========================================================================

  // 28-59. Twin breeze-block bays (16 primitives per bay = 32 primitives)
  for (const sx of [-1, 1]) {
    const bx = sx * 3.00;
    const bz = 0.48;

    // Base curb, top lintel, backing wall (socketed to lz = -1.3m), glow panel & jambs
    kit.box(2.44, 3.46, 1.55, bx, 1.77, -0.525, m.stuccoTrim, noSolid);
    kit.box(2.40, 0.48, 2.00, bx, 0.32, -0.30, m.stuccoTrim, noSolid);
    kit.box(2.40, 0.36, 2.00, bx, 3.28, -0.30, m.stuccoTrim, noSolid);
    kit.box(2.16, 2.56, 0.08, bx, 1.83, 0.28, m.windowWarm, noSolid);
    kit.box(0.14, 2.56, 1.97, bx - 1.13, 1.83, -0.315, m.white, noSolid);
    kit.box(0.14, 2.56, 1.97, bx + 1.13, 1.83, -0.315, m.white, noSolid);

    // 3x3 modular stuccoTrim screen rails & mullions
    kit.box(2.12, 0.09, 0.30, bx, 1.40, bz, m.stuccoTrim, noSolid);
    kit.box(2.12, 0.09, 0.30, bx, 2.25, bz, m.stuccoTrim, noSolid);
    kit.box(0.09, 2.54, 0.30, bx - 0.35, 1.83, bz, m.stuccoTrim, noSolid);
    kit.box(0.09, 2.54, 0.30, bx + 0.35, 1.83, bz, m.stuccoTrim, noSolid);

    // 3D geometric white concrete diamond lattice grilles
    const diag = Math.PI / 4;
    kit.box(2.86, 0.075, 0.24, bx, 1.83, bz, m.white, { ...noSolid, rz: diag });
    kit.box(2.86, 0.075, 0.24, bx, 1.83, bz, m.white, { ...noSolid, rz: -diag });
    kit.box(1.44, 0.075, 0.24, bx - 0.52, 2.35, bz, m.white, { ...noSolid, rz: diag });
    kit.box(1.44, 0.075, 0.24, bx + 0.52, 1.31, bz, m.white, { ...noSolid, rz: diag });
    kit.box(1.44, 0.075, 0.24, bx - 0.52, 1.31, bz, m.white, { ...noSolid, rz: -diag });
    kit.box(1.44, 0.075, 0.24, bx + 0.52, 2.35, bz, m.white, { ...noSolid, rz: -diag });

    // Central pierced diamond breeze-block aperture ring
    kit.ring(0.13, 0.24, bx, 1.83, bz + 0.08, m.white, { ...noSolid, segs: 4 });

    kit.collide(bx, bz, 2.40, 0.46, 3.46);
  }

  // =========================================================================
  // 4. TERRAZZO PEDESTAL, CRADLE YOKE & GOLDEN POLYHEDRON GYROSCOPE
  // =========================================================================

  const gx = 0;
  const gy = 2.22;
  const gz = 1.24;

  // 60-70. Octagonal terrazzo pedestal, brass collar, bronze plaque & gimbal cradle yoke
  kit.cyl(0.82, 0.88, 0.16, gx, 0.16, gz, m.concreteDark, { ...noSolid, segs: 8 });
  kit.cyl(0.56, 0.64, 0.84, gx, 0.66, gz, m.stuccoTrim, { ...noSolid, segs: 8 });
  kit.cyl(0.60, 0.60, 0.08, gx, 1.12, gz, m.goldMetal, { ...noSolid, segs: 16 });
  kit.cyl(0.66, 0.60, 0.10, gx, 1.21, gz, m.concreteDark, { ...noSolid, segs: 8 });
  kit.box(0.56, 0.22, 0.05, gx, 0.72, 1.85, m.bronze, noSolid);
  kit.cyl(0.14, 0.20, 0.18, gx, 1.35, gz, m.darkMetal, { ...noSolid, segs: 12 });
  kit.box(1.58, 0.06, 0.08, gx, 1.44, gz, m.darkMetal, noSolid);
  kit.box(0.06, 0.84, 0.08, gx - 0.76, 1.84, gz, m.darkMetal, noSolid);
  kit.box(0.06, 0.84, 0.08, gx + 0.76, 1.84, gz, m.darkMetal, noSolid);
  kit.cyl(0.04, 0.04, 0.14, gx - 0.72, gy, gz, m.goldMetal, { ...noSolid, rz: Math.PI / 2, segs: 10 });
  kit.cyl(0.04, 0.04, 0.14, gx + 0.72, gy, gz, m.goldMetal, { ...noSolid, rz: Math.PI / 2, segs: 10 });
  kit.collide(gx, gz, 1.76, 1.76, 2.90, { circleRadius: 0.88 });

  // 71-76. Animated concentric gimbal rings & Platonic polyhedron core (3-axis spin)
  const outerGimbal = kit.ring(0.60, 0.69, gx, gy, gz, m.goldMetal, {
    dynamic: true,
    segs: 32,
    solid: false,
  });
  const middleGimbal = kit.ring(0.45, 0.53, gx, gy, gz, m.gold, {
    dynamic: true,
    segs: 28,
    solid: false,
  });
  const innerGimbal = kit.ring(0.31, 0.37, gx, gy, gz, m.bronze, {
    dynamic: true,
    segs: 24,
    solid: false,
  });
  const octaTop = kit.cone(0.24, 0.24, gx, gy + 0.12, gz, m.goldMetal, {
    dynamic: true,
    segs: 4,
    solid: false,
  });
  const octaBot = kit.cone(0.24, 0.24, gx, gy - 0.12, gz, m.goldMetal, {
    dynamic: true,
    rx: 0,
    rz: Math.PI,
    segs: 4,
    solid: false,
  });
  const dualCube = kit.box(0.20, 0.20, 0.20, gx, gy, gz, m.neonGold, {
    dynamic: true,
    solid: false,
  });

  // =========================================================================
  // 5. MID-CENTURY TEAK & TERRAZZO COURTYARD BENCHES
  // =========================================================================

  // 77-82. Twin exhibition court benches framing the side breeze-block screens
  for (const sx of [-1, 1]) {
    const benchX = sx * 3.00;
    const benchZ = 1.48;
    kit.box(1.52, 0.09, 0.48, benchX, 0.46, benchZ, m.woodLight, noSolid);
    kit.box(0.24, 0.34, 0.42, benchX - 0.50, 0.25, benchZ, m.concreteDark, noSolid);
    kit.box(0.24, 0.34, 0.42, benchX + 0.50, 0.25, benchZ, m.concreteDark, noSolid);
    kit.collide(benchX, benchZ, 1.56, 0.50, 0.55);
  }

  // =========================================================================
  // 6. ARCHITECTURAL LIGHTING & EULER POLYHEDRON INTERACTION
  // =========================================================================

  kit.light(0xffd699, 1.4, 16, 0, 3.35, 1.55);
  kit.light(0xffe1a8, 0.85, 11, 0, 2.15, 0.95);

  kit.interact({
    id: 'EVERSON_POLYHEDRON',
    lx: 0,
    ly: 0,
    lz: 3.1,
    radius: 3.2,
    holdDurationMs: 0,
    cooldownMs: 5000,
    label: 'Press E · Spin the Golden Polyhedron',
    effect: 'CHIME',
    title: "Euler's Characteristic V - E + F = 2",
    subtitle: 'Everson Hall • Math & Design Plaza',
    toast: 'Golden gyroscope rings align in harmonic topology!',
    tone: 'gold',
  });

  // =========================================================================
  // 7. 3-AXIS GIMBAL GYROSCOPE & PLATONIC POLYHEDRON ANIMATION
  // =========================================================================

  let phase = 0;

  kit.animate((s) => {
    const dt = Math.min(Math.max(Number(s.dt) || 0, 0), 0.1);
    const boost = Math.max(0, Number(s.activeBoost) || 0);
    phase += dt * (0.95 + boost * 3.85);

    outerGimbal.setRot(
      0.32 * Math.sin(phase * 0.45),
      phase * 0.58,
      0.16 * Math.cos(phase * 0.35),
    );
    middleGimbal.setRot(
      phase * 0.82,
      -phase * 0.46,
      0.34 * Math.sin(phase * 0.62),
    );
    innerGimbal.setRot(
      -phase * 0.68,
      phase * 1.12,
      phase * 0.88,
    );

    const rx = phase * (0.95 + boost * 0.42);
    const ry = phase * (1.38 + boost * 0.58);
    const rz = phase * (0.74 + boost * 0.32);

    // Three.js 'XYZ' Euler image of local +Y=(0,1,0) keeps both 4-sided pyramids locked base-to-base
    const sRx = Math.sin(rx);
    const cRx = Math.cos(rx);
    const sRy = Math.sin(ry);
    const cRy = Math.cos(ry);
    const sRz = Math.sin(rz);
    const cRz = Math.cos(rz);

    const ux = -cRy * sRz;
    const uy = cRx * cRz - sRx * sRy * sRz;
    const uz = sRx * cRz + cRx * sRy * sRz;
    const halfH = 0.12;

    octaTop.setPos(gx + ux * halfH, gy + uy * halfH, gz + uz * halfH);
    octaTop.setRot(rx, ry, rz);

    octaBot.setPos(gx - ux * halfH, gy - uy * halfH, gz - uz * halfH);
    octaBot.setRot(rx, ry, rz + Math.PI);

    dualCube.setPos(gx, gy, gz);
    dualCube.setRot(-rx * 0.85, ry * 1.15, rz * 0.95);
  });
}
