/**
 * B05 — UC Davis Dairy Cattle Milkhouse & Hay Loft (Tercero Creamery Annex)
 *
 * Adds the East Creamery Milkhouse Annex & Loading Dock adjacent to the classic
 * red Tercero Dairy Barn (origin -774.17, 588.53), featuring a raised timber and
 * concrete loading dock, red-brick & white-trim pitched gable canopy, gleaming
 * stainless bulk milk cooler tank with brass pressure gauge & tap spigot,
 * vintage galvanized milk cans, hay bales, an animated overhead hay-loft hoist
 * pulley hook, and a spinning roof ventilator turbine.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B05_TERCERO_DAIRY_BARN',
  slug: 'b05_tercero_dairy_barn',
  name: 'UC Davis Dairy Cattle Milkhouse & Hay Loft',
  district: 'WEST_CAMPUS_AG',
  campusId: 393,
  origin: { x: -774.17, z: 588.53, yaw: 0 },
  detailRadius: 260,
  architecturalStyle: 'Classic Red Agricultural Gambrel Barn & Stainless Creamery',
  references: Object.freeze([
    'https://animalscience.ucdavis.edu/facilities/dairy',
    'https://localwiki.org/davis/Dairy_Cattle_Facility',
  ]),
});

/**
 * Builds the East Creamery Milkhouse Annex & Loading Dock strictly within
 * lx in [12.5 .. 18.2], lz in [-3.2 .. 2.8] relative to the main Dairy Barn.
 *
 * @param {import('./types.js').BuildingKit} kit
 */
export function build(kit) {
  const M = kit.mats;
  const noSolid = { solid: false };

  /**
   * Builds a vintage 10-gallon galvanized dairy milk can resting at baseY.
   * @param {number} lx
   * @param {number} baseY
   * @param {number} lz
   * @param {number} [scale]
   */
  function buildMilkCan(lx, baseY, lz, scale = 1) {
    const s = scale;
    kit.cyl(0.165 * s, 0.18 * s, 0.44 * s, lx, baseY + 0.22 * s, lz, M.steel, { segs: 14, solid: false });
    kit.cyl(0.185 * s, 0.185 * s, 0.04 * s, lx, baseY + 0.02 * s, lz, M.darkMetal, { segs: 14, solid: false });
    kit.cyl(0.105 * s, 0.165 * s, 0.11 * s, lx, baseY + 0.495 * s, lz, M.steel, { segs: 14, solid: false });
    kit.cyl(0.105 * s, 0.105 * s, 0.08 * s, lx, baseY + 0.59 * s, lz, M.steel, { segs: 14, solid: false });
    kit.cyl(0.125 * s, 0.135 * s, 0.045 * s, lx, baseY + 0.65 * s, lz, M.darkMetal, { segs: 14, solid: false });
    kit.box(0.08 * s, 0.045 * s, 0.03 * s, lx, baseY + 0.695 * s, lz, M.darkMetal, noSolid);
    kit.box(0.40 * s, 0.035 * s, 0.035 * s, lx, baseY + 0.42 * s, lz, M.darkMetal, noSolid);
  }

  /**
   * Builds a rectangular golden hay bale with twin baling twine straps.
   * @param {number} lx
   * @param {number} baseY
   * @param {number} lz
   * @param {number} [ry]
   */
  function buildHayBale(lx, baseY, lz, ry = 0) {
    const cy = baseY + 0.22;
    kit.box(0.92, 0.44, 0.50, lx, cy, lz, M.ochre, { ry, solid: false });
    const c = Math.cos(ry);
    const s = Math.sin(ry);
    for (const offset of [-0.24, 0.24]) {
      kit.box(0.03, 0.455, 0.515, lx + offset * c, cy, lz - offset * s, M.espresso, { ry, solid: false });
    }
  }

  /**
   * Builds a white timber canopy column atop a red-brick plinth pier.
   * @param {number} lx
   * @param {number} lz
   * @param {number} deckY
   */
  function buildCanopyPost(lx, lz, deckY) {
    kit.box(0.36, 0.62, 0.36, lx, deckY + 0.31, lz, M.brick, noSolid);
    kit.box(0.40, 0.08, 0.40, lx, deckY + 0.66, lz, M.white, noSolid);
    kit.box(0.22, 2.66, 0.22, lx, deckY + 2.03, lz, M.white, noSolid);
  }

  // ---------------------------------------------------------------------------
  // 1. Concrete Foundation Apron, Raised Timber/Concrete Loading Dock & Steps
  // ---------------------------------------------------------------------------
  const dockY = 0.66;

  // Ground concrete apron pad: lx [12.65..18.05], lz [-3.00..2.60]
  kit.box(5.40, 0.14, 5.60, 15.35, 0.07, -0.20, M.concreteDark, noSolid);

  // Raised concrete loading dock stem wall: lx [12.85..17.85], lz [-2.80..2.10]
  kit.box(5.00, 0.56, 4.90, 15.35, 0.28, -0.35, M.concrete, noSolid);
  kit.collide(15.35, -0.35, 5.00, 4.90, dockY);

  // Heavy timber plank loading dock surface (top at ly = 0.66)
  kit.box(5.12, 0.10, 5.00, 15.35, 0.61, -0.35, M.wood, noSolid);
  for (let i = -3; i <= 3; i++) {
    kit.box(5.08, 0.015, 0.04, 15.35, 0.662, -0.35 + i * 0.68, M.espresso, noSolid);
  }
  // Timber edge bullnose trim along south loading face
  kit.box(5.16, 0.12, 0.14, 15.35, 0.61, 2.15, M.woodLight, noSolid);

  // Concrete access steps on the southeast corner leading up onto the dock
  kit.box(1.40, 0.22, 0.44, 17.10, 0.11, 2.38, M.concrete, noSolid);
  kit.collide(17.10, 2.38, 1.40, 0.44, 0.22);
  kit.box(1.40, 0.44, 0.44, 17.10, 0.22, 1.94, M.concrete, noSolid);
  kit.collide(17.10, 1.94, 1.40, 0.44, 0.44);

  // Rubberized dock bumpers & yellow-gold safety bollards along the south face
  for (const bx of [13.65, 15.85]) {
    kit.box(0.46, 0.22, 0.16, bx, 0.52, 2.24, M.darkMetal, noSolid);
  }
  for (const px of [12.88, 17.85]) {
    kit.cyl(0.085, 0.085, 0.96, px, 0.48, 2.34, M.gold, { segs: 12, solid: false });
    kit.cyl(0.095, 0.095, 0.08, px, 0.98, 2.34, M.darkMetal, { segs: 12, solid: false });
    kit.collide(px, 2.34, 0.22, 0.22, 1.05);
  }

  // ---------------------------------------------------------------------------
  // 2. Red-Brick & White-Trim Milkhouse Bay + Pitched Gable Canopy
  // ---------------------------------------------------------------------------
  // North rear red-brick wall: lx [12.85..17.85], lz [-2.80..-2.44]
  kit.box(5.00, 3.24, 0.36, 15.35, dockY + 1.62, -2.62, M.brick, noSolid);
  kit.box(5.12, 0.16, 0.42, 15.35, dockY + 3.28, -2.62, M.white, noSolid);
  kit.collide(15.35, -2.62, 5.00, 0.36, dockY + 3.35);

  // West red-brick wall: lx [12.77..13.13], lz [-2.75..0.45]
  kit.box(0.36, 3.24, 3.20, 12.95, dockY + 1.62, -1.15, M.brick, noSolid);
  kit.box(0.42, 0.16, 3.28, 12.95, dockY + 3.28, -1.15, M.white, noSolid);
  kit.collide(12.95, -1.15, 0.36, 3.20, dockY + 3.35);

  // Warm-lit milkhouse window inset on the west brick wall
  kit.box(0.40, 1.12, 1.24, 12.95, dockY + 1.90, -1.15, M.white, noSolid);
  kit.box(0.42, 0.94, 1.06, 12.95, dockY + 1.90, -1.15, M.windowWarm, noSolid);
  kit.box(0.44, 0.06, 1.08, 12.95, dockY + 1.90, -1.15, M.white, noSolid);
  kit.box(0.44, 0.96, 0.06, 12.95, dockY + 1.90, -1.15, M.white, noSolid);

  // Corner pilasters & open-bay canopy support posts
  kit.box(0.38, 3.30, 0.38, 12.95, dockY + 1.65, -2.60, M.white, noSolid);
  buildCanopyPost(12.95, 2.00, dockY);
  buildCanopyPost(17.65, -2.55, dockY);
  buildCanopyPost(17.65, -0.25, dockY);
  buildCanopyPost(17.65, 2.00, dockY);

  // White perimeter fascia beams at eave height (ly = 4.00)
  const eaveY = dockY + 3.34;
  kit.box(5.12, 0.24, 0.24, 15.30, eaveY, 2.00, M.white, noSolid);
  kit.box(0.24, 0.24, 4.86, 12.95, eaveY, -0.30, M.white, noSolid);
  kit.box(0.24, 0.24, 4.86, 17.65, eaveY, -0.30, M.white, noSolid);

  // Pitched red-brick & white-trim milkhouse canopy using kit.gable
  const roofBaseY = eaveY + 0.12;
  kit.gable(5.02, 1.56, 4.96, 15.30, roofBaseY, -0.30, M.brick, noSolid);
  // Crisp white front gable bargeboard frame + inset red-brick pediment face
  kit.gable(5.10, 1.64, 0.14, 15.30, roofBaseY, 2.22, M.white, noSolid);
  kit.gable(4.74, 1.48, 0.16, 15.30, roofBaseY, 2.24, M.brick, noSolid);
  // Sloped brick roof overhangs & white ridge cap
  const slopeAngle = Math.atan2(1.56, 2.51);
  kit.box(3.00, 0.14, 5.24, 14.05, roofBaseY + 0.85, -0.30, M.brick, { rz: slopeAngle, solid: false });
  kit.box(3.00, 0.14, 5.24, 16.55, roofBaseY + 0.85, -0.30, M.brick, { rz: -slopeAngle, solid: false });
  kit.box(0.26, 0.14, 5.30, 15.30, roofBaseY + 1.60, -0.30, M.white, noSolid);

  // ---------------------------------------------------------------------------
  // 3. Gleaming Stainless Bulk Milk Cooler Tank, Brass Gauge & Tap Spigot
  // ---------------------------------------------------------------------------
  const tankX = 14.90;
  const tankY = dockY + 1.12;
  const tankZ = -0.55;

  // Stainless saddle cradles supporting the horizontal tank on the timber dock
  for (const cx of [tankX - 0.68, tankX + 0.68]) {
    kit.box(0.22, 0.56, 1.16, cx, dockY + 0.28, tankZ, M.darkMetal, noSolid);
    kit.box(0.26, 0.08, 1.24, cx, dockY + 0.04, tankZ, M.steel, noSolid);
  }

  // Main horizontal stainless steel cylinder (oriented along X)
  kit.cyl(0.68, 0.68, 2.00, tankX, tankY, tankZ, M.steel, { rz: Math.PI / 2, segs: 20, solid: false });
  kit.sphere(0.66, tankX - 1.00, tankY, tankZ, M.steel, { segs: 16, solid: false });
  kit.sphere(0.66, tankX + 1.00, tankY, tankZ, M.steel, { segs: 16, solid: false });
  for (const bx of [tankX - 0.68, tankX + 0.68]) {
    kit.cyl(0.695, 0.695, 0.07, bx, tankY, tankZ, M.white, { rz: Math.PI / 2, segs: 20, solid: false });
  }
  kit.collide(tankX, tankZ, 2.90, 1.44, dockY + 2.00);

  // Top agitator motor housing & copper cooling feed line to rear wall
  kit.cyl(0.28, 0.30, 0.18, tankX, tankY + 0.72, tankZ, M.steel, { segs: 16, solid: false });
  kit.cyl(0.16, 0.18, 0.28, tankX, tankY + 0.94, tankZ, M.darkMetal, { segs: 12, solid: false });
  kit.cyl(0.04, 0.04, 1.90, tankX + 0.38, tankY + 0.78, tankZ - 0.95, M.copper, { rx: Math.PI / 2, segs: 10, solid: false });
  kit.cyl(0.04, 0.04, 0.42, tankX + 0.38, tankY + 0.58, tankZ, M.copper, { segs: 10, solid: false });

  // Brass pressure gauge on the front-south face of the bulk cooler tank
  const gaugeX = 14.28;
  const gaugeY = tankY + 0.34;
  const gaugeZ = tankZ + 0.78;
  kit.cyl(0.032, 0.032, 0.20, gaugeX, gaugeY, gaugeZ - 0.10, M.goldMetal, { rx: Math.PI / 2, segs: 10, solid: false });
  kit.cyl(0.17, 0.17, 0.07, gaugeX, gaugeY, gaugeZ, M.goldMetal, { rx: Math.PI / 2, segs: 16, solid: false });
  kit.cyl(0.13, 0.13, 0.02, gaugeX, gaugeY, gaugeZ + 0.035, M.white, { rx: Math.PI / 2, segs: 16, solid: false });
  const gaugeNeedle = kit.box(0.018, 0.10, 0.012, gaugeX, gaugeY + 0.03, gaugeZ + 0.05, M.hotRed, {
    dynamic: true,
    solid: false,
  });

  // Stainless sanitary milk delivery pipe & front brass tap spigot at lx = 14.80
  const tapX = 14.80;
  kit.cyl(0.042, 0.042, 1.72, tapX, dockY + 0.82, 0.98, M.steel, { rx: Math.PI / 2, segs: 12, solid: false });
  kit.cyl(0.065, 0.085, 0.84, tapX, dockY + 0.42, 1.82, M.steel, { segs: 12, solid: false });
  kit.cyl(0.075, 0.075, 0.18, tapX, dockY + 0.84, 1.88, M.goldMetal, { rx: Math.PI / 2, segs: 12, solid: false });
  kit.cyl(0.032, 0.026, 0.15, tapX, dockY + 0.74, 1.96, M.goldMetal, { segs: 10, solid: false });
  kit.box(0.18, 0.04, 0.04, tapX, dockY + 0.95, 1.88, M.hotRed, noSolid);
  // Stainless drip tray & chilled milk pitcher resting on dock edge
  kit.box(0.46, 0.06, 0.34, tapX, dockY + 0.03, 1.94, M.steel, noSolid);
  kit.cyl(0.075, 0.09, 0.18, tapX + 0.12, dockY + 0.15, 1.94, M.glass, { segs: 12, solid: false });
  kit.cyl(0.065, 0.078, 0.12, tapX + 0.12, dockY + 0.125, 1.94, M.white, { segs: 12, solid: false });

  // ---------------------------------------------------------------------------
  // 4. Vintage Galvanized Milk Cans & Stacked Hay Bales
  // ---------------------------------------------------------------------------
  buildMilkCan(16.65, dockY, 1.25, 1.0);
  buildMilkCan(17.18, dockY, 1.38, 0.96);
  buildMilkCan(16.92, dockY, 0.76, 1.04);
  buildMilkCan(13.62, dockY, 1.62, 1.0);
  buildMilkCan(13.38, 0.14, 2.46, 0.95);

  // Stacked hay bales on the east loading bay under the hoist
  buildHayBale(16.95, dockY, -1.45, 0.08);
  buildHayBale(16.90, dockY, -0.82, -0.06);
  buildHayBale(16.92, dockY + 0.44, -1.14, 0.14);
  buildHayBale(13.75, dockY, 0.95, 0.04);
  kit.collide(16.92, -1.14, 1.04, 1.22, dockY + 0.88);

  // ---------------------------------------------------------------------------
  // 5. Overhead Hay-Loft Hoist Beam + Dynamic Swinging Iron Pulley Hook
  // ---------------------------------------------------------------------------
  const hoistX = 16.85;
  const hoistBeamY = eaveY - 0.22;
  kit.box(0.22, 0.24, 2.75, hoistX, hoistBeamY, 1.02, M.espresso, noSolid);
  kit.box(0.26, 0.28, 0.18, hoistX, hoistBeamY, 2.15, M.darkMetal, noSolid);
  // Diagonal timber knee brace from east mid-post up to hoist beam
  kit.box(0.14, 0.14, 1.15, hoistX + 0.36, hoistBeamY - 0.34, 0.35, M.wood, {
    rx: -0.45,
    ry: -0.55,
    solid: false,
  });

  // Trolley pulley wheel fixed in beam carriage at pivot
  const pivotY = hoistBeamY - 0.20;
  const pivotZ = 2.15;
  kit.box(0.18, 0.18, 0.22, hoistX, pivotY + 0.06, pivotZ, M.darkMetal, noSolid);
  kit.cyl(0.11, 0.11, 0.07, hoistX, pivotY, pivotZ, M.steel, { rz: Math.PI / 2, segs: 14, solid: false });

  // Dynamic swinging iron drop rod, shackle block & forged hook
  const hoistRod = kit.cyl(0.022, 0.022, 0.74, hoistX, pivotY - 0.37, pivotZ, M.darkMetal, {
    segs: 8,
    dynamic: true,
    solid: false,
  });
  const hoistShackle = kit.box(0.11, 0.14, 0.08, hoistX, pivotY - 0.78, pivotZ, M.darkMetal, {
    dynamic: true,
    solid: false,
  });
  const hoistHookShank = kit.cyl(0.024, 0.024, 0.14, hoistX, pivotY - 0.90, pivotZ, M.darkMetal, {
    segs: 8,
    dynamic: true,
    solid: false,
  });
  const hoistHookTip = kit.box(0.12, 0.045, 0.045, hoistX + 0.04, pivotY - 0.97, pivotZ, M.darkMetal, {
    dynamic: true,
    solid: false,
  });

  // ---------------------------------------------------------------------------
  // 6. Spinning Barn Roof Ventilator Turbine
  // ---------------------------------------------------------------------------
  const ventX = 15.30;
  const ventZ = -0.30;
  const ventBaseY = roofBaseY + 1.66;
  kit.box(0.68, 0.24, 0.68, ventX, ventBaseY + 0.12, ventZ, M.darkMetal, noSolid);
  kit.cyl(0.24, 0.28, 0.24, ventX, ventBaseY + 0.34, ventZ, M.steel, { segs: 16, solid: false });

  /** @type {import('./types.js').MeshHandle[]} */
  const turbineVanes = [
    kit.box(0.56, 0.26, 0.035, ventX, ventBaseY + 0.58, ventZ, M.steel, { dynamic: true, solid: false }),
    kit.box(0.56, 0.26, 0.035, ventX, ventBaseY + 0.58, ventZ, M.steel, { ry: Math.PI / 3, dynamic: true, solid: false }),
    kit.box(0.56, 0.26, 0.035, ventX, ventBaseY + 0.58, ventZ, M.steel, { ry: (Math.PI * 2) / 3, dynamic: true, solid: false }),
  ];
  const turbineCap = kit.cyl(0.18, 0.28, 0.12, ventX, ventBaseY + 0.76, ventZ, M.steel, {
    segs: 12,
    dynamic: true,
    solid: false,
  });
  kit.cone(0.10, 0.14, ventX, ventBaseY + 0.88, ventZ, M.darkMetal, { segs: 12, solid: false });

  // ---------------------------------------------------------------------------
  // 7. Signage Plaques & Warm Barn Sconce Light
  // ---------------------------------------------------------------------------
  kit.sign('TERCERO CREAMERY', 'UC DAVIS ANIMAL SCIENCE DAIRY', 2.45, 0.54, 15.30, roofBaseY + 0.58, 2.34, {
    ry: 0,
    bg: '#022851',
    fg: '#FFBF00',
    subColor: '#F3EAD8',
    border: '#FFBF00',
    emissive: false,
  });
  kit.sign('FRESH AGGIE DAIRY', 'CHILLED BULK TANK • HOLD [E] AT TAP', 3.20, 0.46, 15.30, eaveY - 0.02, 2.15, {
    ry: 0,
    bg: '#F6F4EE',
    fg: '#022851',
    subColor: '#B55239',
    border: '#022851',
    emissive: false,
  });

  // Gooseneck barn sconce fixture + single warm kit.light(...)
  kit.cyl(0.025, 0.025, 0.34, 14.85, eaveY - 0.34, 1.84, M.darkMetal, { rx: Math.PI / 2, segs: 8, solid: false });
  kit.cone(0.22, 0.14, 14.85, eaveY - 0.40, 1.68, M.darkMetal, { segs: 14, solid: false });
  const sconceBulb = kit.sphere(0.08, 14.85, eaveY - 0.48, 1.68, M.neonGold, { segs: 10, dynamic: true, solid: false });
  kit.light(0xffb85c, 1.8, 12, 14.85, eaveY - 0.58, 1.68);

  // ---------------------------------------------------------------------------
  // 8. Interactive Fresh Milk Tap Registration
  // ---------------------------------------------------------------------------
  kit.interact({
    id: 'TERCERO_MILK_TAP',
    lx: 14.8,
    lz: 4.5,
    radius: 3.8,
    holdDurationMs: 900,
    effect: 'METHANE_MILK',
    label: 'Hold E: Sample Fresh Tercero Creamery Milk (Dairy Boost!)',
    title: '🥛 TERCERO CREAMERY FRESH!',
    subtitle: 'UC Davis Animal Science Dairy • Methane Turbo Boost!',
    toast: '🥛 Fresh chilled Tercero Dairy milk — Aggie Dairy power unlocked!',
    tone: 'cow',
  });

  // ---------------------------------------------------------------------------
  // 9. Animation Loop (Roof Turbine, Swinging Pulley Hook & Pressure Gauge)
  // ---------------------------------------------------------------------------
  kit.animate((s) => {
    const boostScale = s.activeBoost > 0 ? 1 : 0;
    const spin = s.time * (2.2 + boostScale * 3.2);
    for (let i = 0; i < turbineVanes.length; i++) {
      turbineVanes[i].setRot(0, spin + (i * Math.PI) / 3, 0);
    }
    turbineCap.setRot(0, spin, 0);

    // Rigid pendulum swing around (hoistX, pivotY, pivotZ) in the XY plane
    const swing = Math.sin(s.time * 1.55) * (0.12 + boostScale * 0.08);
    const sinA = Math.sin(swing);
    const cosA = Math.cos(swing);
    hoistRod.setPos(hoistX + sinA * 0.37, pivotY - cosA * 0.37, pivotZ);
    hoistRod.setRot(0, 0, swing);
    hoistShackle.setPos(hoistX + sinA * 0.78, pivotY - cosA * 0.78, pivotZ);
    hoistShackle.setRot(0, 0, swing);
    hoistHookShank.setPos(hoistX + sinA * 0.90, pivotY - cosA * 0.90, pivotZ);
    hoistHookShank.setRot(0, 0, swing);
    hoistHookTip.setPos(
      hoistX + sinA * 0.97 + cosA * 0.04,
      pivotY - cosA * 0.97 + sinA * 0.04,
      pivotZ,
    );
    hoistHookTip.setRot(0, 0, swing);

    // Gentle pressure gauge needle vibration
    const needleAngle = -0.32 + Math.sin(s.time * 4.2) * 0.07 + boostScale * 0.45;
    gaugeNeedle.setRot(0, 0, needleAngle);

    // Subtle warm sconce pulse at night
    const bulbScale = 0.95 + s.nightFactor * 0.2 + Math.sin(s.time * 3.0) * 0.04;
    sconceBulb.setScale(bulbScale, bulbScale, bulbScale);
  });
}
