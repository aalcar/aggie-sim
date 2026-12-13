/**
 * B57: California Hall Grand Lecture Rotunda (Central Campus).
 * 2019 curved timber-slat and curtain-glass 600-seat lecture hall featuring a
 * sweeping glulam cedar-slat soffit canopy over a full-height double-glazed
 * rotunda curtain wall, vertical bronze-anodized solar brise-soleil louvers,
 * tiered precast concrete amphitheater entry steps, and a stainless-steel
 * nitro cold-brew & hydration tap tower with animated cyan chill-rings.
 *
 * Pure BuildingKit module — zero runtime `'three'` imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B57_CALIFORNIA_HALL_ROTUNDA',
  slug: 'b57_california_hall_rotunda',
  name: 'California Hall Grand Lecture Rotunda',
  district: 'CENTRAL_CAMPUS',
  campusId: 1369,
  origin: Object.freeze({ x: -290.83, z: 65.48, yaw: 1.7907 }),
  detailRadius: 170,
  architecturalStyle: '2019 Curved Timber-Slat & Curtain-Glass Lecture Rotunda',
  references: Object.freeze([
    'https://registrar.ucdavis.edu/',
    'https://facilities.ucdavis.edu/',
  ]),
});

/**
 * Builds the California Hall Grand Lecture Rotunda courtyard & canopy facade.
 * Recessed alcove segment is ~6.1m wide flanked by projecting N/S wings;
 * all colliders remain strictly within `lx in [-3.0 .. 3.0]`, `lz in [0.1 .. 2.1]`,
 * while architectural backing elements socket cleanly to `lz = -1.2m`.
 *
 * @param {import('./types.js').BuildingKit} kit
 */
export function build(kit) {
  const m = kit.mats;
  const noSolid = { solid: false };

  // Arc helper centered behind the recessed alcove so the curved rotunda bows
  // cleanly toward the quad while staying within lx in [-3.0..3.0], lz in [0.1..2.1].
  const arcCenterZ = -11.05;
  const arcPt = (r, theta) => ({
    lx: r * Math.sin(theta),
    lz: arcCenterZ + r * Math.cos(theta),
  });

  // =========================================================================
  // 1. TIERED PRECAST CONCRETE AMPHITHEATER ENTRY STEPS & TERRACE PLINTH
  // =========================================================================

  // 1-6. Socketed rotunda upper terrace plinth & 3-tier amphitheater precast steps
  kit.box(6.2, 0.12, 2.86, 0, 0.06, 0.23, m.concrete, noSolid);
  kit.box(5.6, 0.12, 0.34, 0, 0.18, 1.56, m.concrete, noSolid);
  kit.box(5.64, 0.03, 0.04, 0, 0.23, 1.72, m.concreteDark, noSolid);
  kit.box(5.84, 0.1, 0.3, 0, 0.11, 1.84, m.concrete, noSolid);
  kit.box(5.88, 0.03, 0.04, 0, 0.15, 1.98, m.concreteDark, noSolid);
  kit.box(6.0, 0.06, 0.24, 0, 0.03, 2.08, m.concreteDark, noSolid);

  // 7-8. Flanking precast amphitheater cheek seat-walls inside lx [-3.0..3.0]
  for (const sx of [-1, 1]) {
    kit.box(0.64, 0.44, 0.56, sx * 2.66, 0.22, 1.78, m.concreteDark, {
      solid: true,
      collideH: 0.55,
    });
  }

  // 9-13. Socketed rotunda drum backing & flanking reveal pilasters (back to lz = -1.2m)
  kit.box(6.18, 5.1, 1.75, 0, 2.55, -0.325, m.concreteDark, noSolid);
  for (const sx of [-1, 1]) {
    kit.box(0.36, 5.2, 2.4, sx * 2.92, 2.6, 0, m.concreteDark, noSolid);
    kit.box(0.1, 4.8, 1.32, sx * 2.86, 2.52, 0.58, m.bronze, noSolid);
  }

  // =========================================================================
  // 2. FULL-HEIGHT CURVED DOUBLE-GLAZED LECTURE ROTUNDA CURTAIN WALL
  // =========================================================================

  // 14-23. 5 curved curtain-glass bays backed by warm lecture-hall glazing
  for (let i = -2; i <= 2; i++) {
    const theta = i * 0.092;
    const glassPt = arcPt(12.0, theta);
    const backPt = arcPt(11.91, theta);
    kit.box(1.08, 4.45, 0.08, backPt.lx, 2.42, backPt.lz, m.windowWarm, {
      ry: theta,
      ...noSolid,
    });
    kit.box(1.12, 4.55, 0.08, glassPt.lx, 2.45, glassPt.lz, m.glass, {
      ry: theta,
      solid: true,
      collideH: 4.65,
    });
  }

  // 24-29. 6 vertical structural steel mullions framing the curved glass bays
  for (let i = -2; i <= 3; i++) {
    const theta = (i - 0.5) * 0.092;
    const mulPt = arcPt(12.04, theta);
    kit.box(0.1, 4.68, 0.16, mulPt.lx, 2.46, mulPt.lz, m.darkMetal, {
      ry: theta,
      ...noSolid,
    });
  }

  // 30-31. Central lecture rotunda double-entry portal transom & center stile
  kit.box(1.1, 0.14, 0.18, 0, 2.52, 0.9, m.darkMetal, noSolid);
  kit.box(0.08, 2.34, 0.16, 0, 1.29, 0.9, m.darkMetal, noSolid);

  // =========================================================================
  // 3. VERTICAL BRONZE-ANODIZED SOLAR BRISE-SOLEIL LOUVERS
  // =========================================================================

  // 32-39. 8 pitched bronze solar shading fins flanking the entry bay
  const louverAngles = [-0.215, -0.165, -0.115, -0.065, 0.065, 0.115, 0.165, 0.215];
  for (const theta of louverAngles) {
    const finPt = arcPt(12.17, theta);
    kit.box(0.06, 4.38, 0.24, finPt.lx, 2.46, finPt.lz, m.bronze, {
      ry: theta + (theta < 0 ? -0.32 : 0.32),
      ...noSolid,
    });
  }

  // =========================================================================
  // 4. SLEEK CURVED GLULAM CEDAR-SLAT SOFFIT CANOPY & MARQUEE SIGN
  // =========================================================================

  // 40-43. 4 brushed-steel canopy support columns along the outer curve
  for (const theta of [-0.2, -0.12, 0.12, 0.2]) {
    const colPt = arcPt(12.55, theta);
    kit.cyl(0.09, 0.11, 4.72, colPt.lx, 2.48, colPt.lz, m.steel, {
      segs: 12,
      solid: true,
      collideH: 4.75,
    });
  }

  // 44-50. Socketed canopy roof bridge, cedar ceiling & 5 curved steel chord segments
  kit.box(6.14, 0.14, 2.35, 0, 4.98, -0.025, m.steel, noSolid);
  kit.box(5.96, 0.08, 2.25, 0, 4.86, -0.025, m.woodLight, noSolid);
  for (let i = -2; i <= 2; i++) {
    const theta = i * 0.092;
    const deckPt = arcPt(12.5, theta);
    kit.box(1.18, 0.14, 1.24, deckPt.lx, 4.98, deckPt.lz, m.steel, {
      ry: theta,
      ...noSolid,
    });
  }

  // 51-59. 9 radial glulam cedar-slat soffit fins glowing beneath the steel canopy
  for (let i = -4; i <= 4; i++) {
    const theta = i * 0.048;
    const slatPt = arcPt(12.48, theta);
    kit.box(0.11, 0.11, 1.2, slatPt.lx, 4.85, slatPt.lz, m.woodLight, {
      ry: theta,
      ...noSolid,
    });
  }

  // 60. Dark-metal marquee sign backing plate & illuminated California Hall sign
  kit.box(4.6, 0.9, 0.08, 0, 5.56, 1.84, m.darkMetal, noSolid);
  kit.sign('CALIFORNIA HALL', 'GRAND LECTURE ROTUNDA • 600 SEATS', 4.4, 0.78, 0, 5.56, 1.9, {
    bg: '#0c2340',
    fg: '#ffbf00',
    subColor: '#f4f1ea',
    border: '#c48d3f',
    emissive: true,
  });

  // 2 Architectural lighting anchors (warm soffit wash + cyan tap-bar accent)
  kit.light(0xffe0a8, 1.45, 16, 0, 4.55, 1.75);
  kit.light(0x00e5ff, 0.95, 8.5, 0, 1.88, 1.78);

  // =========================================================================
  // 5. COURTYARD NITRO COLD-BREW & HYDRATION TAP TOWER BAR
  // =========================================================================

  const bx = 0;
  const bz = 1.62;

  // 56-59. Espresso timber courtyard bar, cedar-slat apron, steel deck & drip tray
  kit.box(2.04, 0.86, 0.62, bx, 0.49, bz, m.espresso, noSolid);
  kit.box(1.92, 0.68, 0.05, bx, 0.5, bz + 0.32, m.woodLight, noSolid);
  kit.box(2.14, 0.07, 0.7, bx, 0.955, bz, m.steel, noSolid);
  kit.box(0.86, 0.03, 0.24, bx, 1.005, bz + 0.14, m.darkMetal, noSolid);
  kit.collide(bx, bz, 2.14, 0.7, 1.15);

  // 60-63. Stainless-steel nitro tower flange, twin risers & tap manifold
  kit.cyl(0.16, 0.18, 0.08, bx, 1.03, bz - 0.06, m.steel, { segs: 14, ...noSolid });
  kit.cyl(0.055, 0.06, 0.58, bx - 0.22, 1.34, bz - 0.06, m.steel, { segs: 12, ...noSolid });
  kit.cyl(0.055, 0.06, 0.58, bx + 0.22, 1.34, bz - 0.06, m.steel, { segs: 12, ...noSolid });
  kit.box(0.66, 0.11, 0.12, bx, 1.62, bz - 0.04, m.steel, noSolid);

  // 64-69. Three nitro & hydration spouts + ergonomic tap handles
  const tapConfigs = [
    { dx: -0.2, handleMat: m.espresso },
    { dx: 0, handleMat: m.bronze },
    { dx: 0.2, handleMat: m.neonCyan },
  ];
  for (const tap of tapConfigs) {
    kit.cyl(0.02, 0.02, 0.14, bx + tap.dx, 1.58, bz + 0.07, m.steel, {
      rx: 0.45,
      segs: 10,
      ...noSolid,
    });
    kit.cyl(0.022, 0.015, 0.16, bx + tap.dx, 1.74, bz - 0.01, tap.handleMat, {
      segs: 10,
      ...noSolid,
    });
  }

  // 70-71. Pressurized nitro chiller keg & frosted glass hydration carafe
  kit.cyl(0.11, 0.11, 0.34, bx - 0.66, 1.16, bz - 0.08, m.steel, { segs: 14, ...noSolid });
  kit.cyl(0.09, 0.09, 0.22, bx + 0.66, 1.1, bz - 0.06, m.glass, { segs: 14, ...noSolid });

  // 72-74. Animated glowing cyan chill-rings & floating hydration chill orb
  const dynNoSolid = { dynamic: true, ...noSolid };
  const chillRingUpper = kit.ring(0.24, 0.3, bx, 1.62, bz - 0.04, m.neonCyan, {
    rx: Math.PI / 2,
    segs: 28,
    ...dynNoSolid,
  });
  const chillRingBase = kit.ring(0.15, 0.19, bx, 1.08, bz - 0.06, m.neonCyan, {
    rx: Math.PI / 2,
    segs: 24,
    ...dynNoSolid,
  });
  const chillOrb = kit.sphere(0.055, bx + 0.66, 1.32, bz - 0.06, m.neonCyan, {
    segs: 12,
    ...dynNoSolid,
  });

  // =========================================================================
  // 6. INTERACTION & ANIMATED NITRO CHILL-RING PULSE
  // =========================================================================

  kit.interact({
    id: 'CAL_HALL_COLD_BREW',
    lx: 0,
    ly: 0,
    lz: 3.1,
    radius: 3.2,
    holdDurationMs: 0,
    cooldownMs: 5500,
    label: 'Press E · Chug Pre-Midterm Nitro Cold Brew',
    effect: 'CAFFEINE',
    title: '8 AM Lecture Survival Kit',
    subtitle: 'California Hall Grand Rotunda',
    toast: 'Velvety nitro cold brew downed right before the lecture doors close!',
    tone: 'orange',
    surgeSpeed: 10,
    surgeSeconds: 7,
  });

  let ringPhase = 0;

  kit.animate((s) => {
    const dt = Math.min(Math.max(s.dt, 0), 0.1);
    const boost = Math.max(0, Number(s.activeBoost) || 0);

    ringPhase += dt * (1.2 + boost * 6.5);

    const upperPulse = 1 + Math.sin(s.time * 2.6) * 0.06 + boost * 0.14;
    const basePulse = 1 + Math.cos(s.time * 3.1) * 0.05 + boost * 0.12;

    chillRingUpper.setPos(bx, 1.62 + Math.sin(s.time * 2.0) * (0.025 + boost * 0.03), bz - 0.04);
    chillRingUpper.setRot(
      Math.PI / 2 + Math.sin(s.time * 1.9) * (0.14 + boost * 0.22),
      ringPhase,
      Math.cos(s.time * 1.5) * (0.1 + boost * 0.18),
    );
    chillRingUpper.setScale(upperPulse, upperPulse, 1);

    chillRingBase.setRot(Math.PI / 2, -ringPhase * 1.35, 0);
    chillRingBase.setScale(basePulse, basePulse, 1);

    const orbScale = 1 + boost * 0.35 + Math.sin(s.time * 4.2) * 0.08;
    chillOrb.setPos(
      bx + 0.66,
      1.32 + Math.sin(s.time * 2.8) * (0.035 + boost * 0.04),
      bz - 0.06,
    );
    chillOrb.setRot(0, ringPhase * 1.8, 0);
    chillOrb.setScale(orbScale, orbScale, orbScale);
  });
}
