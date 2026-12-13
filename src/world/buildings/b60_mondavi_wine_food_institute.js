/**
 * B60: Robert Mondavi Institute for Wine & Food Science (UC Davis South Entry).
 * Warm Napa sandstone & terracotta-tile mission arcade colonnade, redwood
 * overhead vineyard trellis draped in vine foliage and crimson grape clusters,
 * stacked French-oak cooperage barrels, gleaming copper distillation alembic
 * coil sculpture, and a revolving granite UC Davis Olive Center millstone press.
 *
 * Pure BuildingKit module — zero `'three'` imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B60_MONDAVI_WINE_FOOD_INSTITUTE',
  slug: 'b60_mondavi_wine_food_institute',
  name: 'Robert Mondavi Institute for Wine & Food Science',
  district: 'SOUTH_ENTRY',
  campusId: 1217,
  origin: Object.freeze({ x: -83.54, z: 996.99, yaw: 1.7857 }),
  detailRadius: 185,
  architecturalStyle: 'Napa-Mission Sandstone Arcade, Vineyard Trellis & Cooperage Court',
  references: Object.freeze([
    'https://rmi.ucdavis.edu/',
    'https://wineserver.ucdavis.edu/',
  ]),
});

/** @param {import('./types.js').BuildingKit} kit */
export function build(kit) {
  const m = kit.mats;
  const noSolid = { solid: false };

  // =========================================================================
  // 1. NAPA SANDSTONE & TERRACOTTA-TILE MISSION ARCADE COLONNADE
  //    All colliders strictly inside lx in [-5.2..5.2], lz in [0.1..2.2]
  // =========================================================================

  // 1-2. Sandstone courtyard plinth & recessed terracotta tasting-court inlay
  kit.box(10.2, 0.10, 3.47, 0, 0.05, 0.435, m.sandstone, noSolid);
  kit.box(7.80, 0.02, 1.56, 0, 0.105, 1.25, m.terracotta, noSolid);

  // 3-8. Mission facade backdrop (socketed to lz = -1.3m), backlit winery glazing & central oak doors
  kit.box(9.60, 3.60, 1.63, 0, 1.85, -0.485, m.sandstone, noSolid);
  kit.box(2.30, 2.20, 0.08, 0, 1.55, 0.34, m.windowWarm, noSolid);
  kit.box(1.50, 2.10, 0.10, 0, 1.15, 0.36, m.espresso, noSolid);
  kit.box(0.08, 1.20, 0.14, 0, 1.15, 0.38, m.bronze, noSolid);
  for (const sx of [-1, 1]) {
    kit.box(1.90, 1.80, 0.08, sx * 3.00, 1.65, 0.34, m.windowWarm, noSolid);
  }

  // 9-19. Sandstone arcade & rammed-earth wing piers (socketed to lz = -1.3m), bases & arch bays
  for (const px of [-4.5, -1.5, 1.5, 4.5]) {
    const isWing = Math.abs(px) > 3;
    kit.box(0.52, 3.40, isWing ? 2.11 : 1.72, px, 1.75, isWing ? -0.245 : -0.05, m.sandstone, noSolid);
    kit.box(0.64, 0.24, isWing ? 2.17 : 1.78, px, 0.22, isWing ? -0.215 : -0.02, m.stuccoTrim, noSolid);
  }
  for (const ax of [-3.0, 0, 3.0]) {
    kit.arch(2.76, 1.68, 0.34, 0.48, ax, 1.88, 0.55, m.sandstone, noSolid);
  }

  // 20-23. StuccoTrim cornice frieze, terracotta mission roof/canopy & central gable (to lz = -1.3m)
  kit.box(10.0, 0.32, 2.19, 0, 3.68, -0.205, m.stuccoTrim, noSolid);
  kit.box(10.3, 0.18, 1.28, 0, 4.02, 0.66, m.terracotta, { ...noSolid, rx: 0.24 });
  kit.box(10.3, 0.18, 1.66, 0, 4.16, -0.47, m.terracotta, noSolid);
  kit.gable(3.60, 1.05, 2.08, 0, 3.84, -0.26, m.sandstone, noSolid);
  kit.box(10.3, 0.14, 0.28, 0, 4.18, 0.22, m.terracotta, noSolid);

  // 24. Backlit Robert Mondavi Institute marquee sign
  kit.sign('MONDAVI INSTITUTE', 'WINE & FOOD SCIENCE • OLIVE CENTER', 4.6, 0.84, 0, 3.74, 0.94, {
    bg: '#2b161b',
    fg: '#f4c542',
    subColor: '#f5efe6',
    border: '#c78b3b',
    emissive: true,
  });

  kit.collide(0, 0.46, 9.8, 0.68, 3.6);

  // =========================================================================
  // 2. REDWOOD VINEYARD TRELLIS, VINE CANOPY & HANGING GRAPE CLUSTERS
  // =========================================================================

  // 25-28. Twin front redwood pergola posts on sandstone plinths
  for (const sx of [-1, 1]) {
    kit.box(0.24, 3.20, 0.24, sx * 4.50, 1.65, 1.96, m.wood, noSolid);
    kit.box(0.42, 0.44, 0.42, sx * 4.50, 0.30, 1.96, m.sandstone, noSolid);
    kit.collide(sx * 4.50, 1.96, 0.36, 0.36, 3.2);
  }

  // 29-36. Redwood cross-purlins & outrigger pergola rafters (socketed to lz = -1.3m)
  for (const pz of [0.55, 1.10, 1.54, 1.98]) {
    kit.box(9.60, 0.12, 0.12, 0, 3.36, pz, m.wood, noSolid);
  }
  for (const rx of [-4.5, -2.25, 0, 2.25, 4.5]) {
    kit.box(0.14, 0.18, 3.43, rx, 3.24, 0.415, m.wood, noSolid);
  }

  // 37-44. Lush green vine canopy clusters across trellis & climbing posts
  for (const vx of [-3.8, -2.4, -1.0, 1.0, 2.4, 3.8]) {
    const vz = 1.45 + (Math.abs(vx) > 2 ? 0.22 : 0.05);
    kit.sphere(0.48, vx, 3.48, vz, m.canopyGreen, { ...noSolid, sy: 0.56, segs: 10 });
  }
  for (const sx of [-1, 1]) {
    kit.sphere(0.24, sx * 4.50, 2.45, 1.96, m.canopyGreen, { ...noSolid, sy: 1.50, segs: 8 });
  }

  // 45-50. Hanging crimson/purple wine-grape bunches beneath trellis purlins
  for (const gx of [-3.4, -2.0, -0.7, 0.7, 2.0, 3.4]) {
    kit.sphere(0.14, gx, 3.06, 1.66, m.hotRed, { ...noSolid, sy: 1.45, segs: 8 });
  }

  // =========================================================================
  // 3. MONUMENTAL STACKED FRENCH-OAK WINE BARRELS (LEFT COOPERAGE BAY)
  // =========================================================================

  // 51-52. Timber barrel cradle beams
  for (const cz of [1.08, 1.68]) {
    kit.box(1.62, 0.16, 0.14, -2.85, 0.18, cz, m.espresso, noSolid);
  }

  // 53-61. Three monumental French-oak barrels with darkMetal cooperage hoops
  const barrelPositions = [
    [-3.26, 0.54],
    [-2.44, 0.54],
    [-2.85, 1.18],
  ];
  for (const [bx, by] of barrelPositions) {
    kit.cyl(0.38, 0.38, 1.02, bx, by, 1.38, m.wood, {
      ...noSolid,
      rx: Math.PI / 2,
      segs: 16,
    });
    for (const hz of [1.06, 1.70]) {
      kit.cyl(0.395, 0.395, 0.055, bx, by, hz, m.darkMetal, {
        ...noSolid,
        rx: Math.PI / 2,
        segs: 16,
      });
    }
  }

  // 62-63. Bronze barrel spigots on lower-left and crown oak barrels
  kit.cyl(0.045, 0.055, 0.10, -3.26, 0.42, 1.92, m.bronze, { ...noSolid, rx: Math.PI / 2, segs: 8 });
  kit.cyl(0.045, 0.055, 0.10, -2.85, 1.06, 1.92, m.bronze, { ...noSolid, rx: Math.PI / 2, segs: 8 });

  kit.collide(-2.85, 1.38, 1.68, 1.12, 1.65);

  // =========================================================================
  // 4. GLEAMING COPPER DISTILLATION ALEMBIC COIL SCULPTURE (RIGHT BAY)
  // =========================================================================

  // 64-73. Plinth, pot-still boiler, onion dome, swan neck, lyne arm & coil column
  kit.box(1.38, 0.32, 1.04, 2.85, 0.26, 1.38, m.concreteDark, noSolid);
  kit.cyl(0.38, 0.42, 0.64, 2.58, 0.74, 1.38, m.copper, { ...noSolid, segs: 16 });
  kit.sphere(0.36, 2.58, 1.10, 1.38, m.copper, { ...noSolid, sy: 0.85, segs: 14 });
  kit.cone(0.14, 0.56, 2.58, 1.56, 1.38, m.copper, { ...noSolid, segs: 12 });
  kit.cyl(0.055, 0.065, 0.68, 2.88, 1.68, 1.38, m.copper, { ...noSolid, rz: -1.18, segs: 10 });
  kit.cyl(0.05, 0.08, 1.12, 3.18, 0.98, 1.38, m.darkMetal, { ...noSolid, segs: 10 });
  for (const cy of [0.82, 1.04, 1.26]) {
    kit.ring(0.14, 0.20, 3.18, cy, 1.38, m.copper, {
      ...noSolid,
      rx: Math.PI / 2 + 0.14,
      segs: 18,
    });
  }
  kit.cyl(0.10, 0.12, 0.28, 3.18, 0.56, 1.68, m.bronze, { ...noSolid, segs: 12 });

  kit.collide(2.85, 1.38, 1.42, 1.08, 2.0);

  // =========================================================================
  // 5. REVOLVING GRANITE UC DAVIS OLIVE CENTER MILLSTONE PRESS (CENTER)
  // =========================================================================

  const pressZ = 1.45;

  // 74-78. Granite press basin, crushing bed, golden olive-oil pool, spout & kingpin
  kit.cyl(0.62, 0.66, 0.48, 0, 0.34, pressZ, m.concrete, { ...noSolid, segs: 20 });
  kit.cyl(0.54, 0.54, 0.06, 0, 0.58, pressZ, m.concreteDark, { ...noSolid, segs: 20 });
  kit.cyl(0.42, 0.42, 0.02, 0, 0.615, pressZ, m.gold, { ...noSolid, segs: 18 });
  kit.box(0.14, 0.08, 0.18, 0, 0.44, 2.06, m.bronze, noSolid);
  kit.cyl(0.065, 0.08, 0.88, 0, 1.02, pressZ, m.darkMetal, { ...noSolid, segs: 12 });

  // 79-81. Revolving granite runner millstone, oak yoke arm & brass crown finial
  const runnerStone = kit.cyl(0.32, 0.32, 0.18, 0.28, 0.94, pressZ, m.concrete, {
    dynamic: true,
    solid: false,
    rz: Math.PI / 2,
    segs: 18,
  });
  const yokeArm = kit.box(0.96, 0.075, 0.085, 0.06, 0.94, pressZ, m.wood, {
    dynamic: true,
    solid: false,
  });
  const crownFinial = kit.sphere(0.095, 0, 1.48, pressZ, m.goldMetal, {
    dynamic: true,
    solid: false,
    segs: 12,
  });

  kit.collide(0, pressZ, 1.32, 1.32, 1.5, { circleRadius: 0.66 });

  // =========================================================================
  // 6. LIGHTING, INTERACTION & MILLSTONE ANIMATION
  // =========================================================================

  kit.light(0xffd28a, 1.5, 18, 0, 3.3, 1.65);
  kit.light(0xffb866, 1.1, 14, 2.6, 2.4, 1.55);

  kit.interact({
    id: 'RMI_OLIVE_ESPRESSO',
    lx: 0,
    ly: 0,
    lz: 3.1,
    radius: 3.2,
    holdDurationMs: 850,
    cooldownMs: 6500,
    label: 'Hold E · Sample Aggie Olive-Harvest Espresso Tonic',
    effect: 'SPEED_SURGE',
    title: 'RMI Silver-Medal Estate Blend',
    subtitle: 'UC Davis Viticulture, Enology & Olive Center',
    toast: 'Cold-pressed California olive oil & espresso tonic gives sustained speed!',
    tone: 'gold',
    surgeSpeed: 14,
    surgeSeconds: 8,
  });

  let pressPhase = 0;

  kit.animate((s) => {
    const dt = Math.min(Math.max(s.dt, 0), 0.1);
    const boost = Math.max(0, Number(s.activeBoost) || 0);

    pressPhase += dt * (0.55 + boost * 3.1);
    const cos = Math.cos(pressPhase);
    const sin = Math.sin(pressPhase);
    const crushBob = Math.sin(pressPhase * 3) * (0.008 + boost * 0.014);

    runnerStone.setPos(0.28 * cos, 0.94 + crushBob, pressZ - 0.28 * sin);
    runnerStone.setRot(0, pressPhase, Math.PI / 2);

    yokeArm.setPos(0.06 * cos, 0.94, pressZ - 0.06 * sin);
    yokeArm.setRot(0, pressPhase, 0);

    crownFinial.setPos(0, 1.48 + crushBob * 0.5, pressZ);
    crownFinial.setRot(0, pressPhase, 0);
  });
}
