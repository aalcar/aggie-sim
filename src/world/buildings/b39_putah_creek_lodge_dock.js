/**
 * B39: Putah Creek Lodge & Arboretum Kayak Boathouse (Arboretum West).
 * Complete 4-sided enclosed mid-century redwood boathouse cabin & South creek
 * veranda with stone foundation plinth, clerestory windows on all 4 elevations,
 * rear cedar trailside mudroom porch & bench, overhanging dual-pitch cedar gable
 * roof with exposed ridge beam & rafter tails, stacked river-stone fireplace
 * chimney rising through the roof, 3-tier cedar kayak & crew-scull rack, nautical
 * lifebuoy post with rope cleat, campfire stone ring, and swinging brass lantern.
 *
 * Pure BuildingKit module — zero `'three'` imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B39_PUTAH_CREEK_LODGE_DOCK',
  slug: 'b39_putah_creek_lodge_dock',
  name: 'Putah Creek Lodge & Arboretum Kayak Boathouse',
  district: 'ARBORETUM_WEST',
  campusId: 588,
  origin: Object.freeze({ x: -799.30, z: 1094.80, yaw: 0.0000 }),
  detailRadius: 180,
  architecturalStyle: 'Mid-Century Redwood Boathouse Cabin & Creek Veranda',
  references: Object.freeze([
    'https://ces.ucdavis.edu/putah-creek-lodge',
    'https://arboretum.ucdavis.edu/putah-creek-ripple-effect',
  ]),
});

/** @param {import('./types.js').BuildingKit} kit */
export function build(kit) {
  const m = kit.mats;
  const noSolid = { solid: false };

  // =========================================================================
  // 1. TIMBER VERANDA DECK, STONE FIREPAD & HEAVY REDWOOD SILLS
  //    Veranda & shoreline approach strictly north of Lake[1] (z < 1097)
  // =========================================================================

  // Veranda deck, stone campfire terrace inlay, front entry step & redwood rim beams
  kit.box(9.80, 0.24, 3.84, 0, 0.12, -0.82, m.wood, noSolid);
  kit.box(3.30, 0.26, 1.56, -2.15, 0.13, 0.36, m.concreteDark, noSolid);
  kit.box(2.70, 0.12, 0.32, 0.45, 0.06, 1.18, m.woodLight, noSolid);
  kit.box(9.60, 0.14, 0.20, 0, 0.28, -2.68, m.espresso, noSolid);
  kit.box(9.60, 0.16, 0.20, 0, 0.28, 1.00, m.espresso, noSolid);

  // =========================================================================
  // 2. ENCLOSED 4-SIDED REDWOOD BOATHOUSE CABIN (lx in [-4.8..4.0], lz in [-5.8..-2.4])
  // =========================================================================

  const cabinCx = -0.40;
  const cabinCz = -4.10;
  const cabinW = 8.80;
  const cabinD = 3.40;
  const wallThick = 0.28;
  const wallBaseY = 0.50;
  const wallTopY = 3.40;
  const wallH = wallTopY - wallBaseY;
  const wallMidY = wallBaseY + wallH * 0.5;

  // Roof pitch constants (East-West ridge at lz = -2.40, spanning lz in [-6.10..+1.30])
  const ridgeZ = -2.40;
  const roofHalfSpan = 3.70;
  const roofRise = 1.40;
  const roofPitch = Math.atan2(roofRise, roofHalfSpan);
  const roofSlopeLen = 3.98;
  const roofCenterY = 4.26;
  const ridgeTopY = roofCenterY + roofSlopeLen * 0.5 * Math.sin(roofPitch); // ~4.96

  // Stone foundation plinth & sandstone water-table course under all 4 cabin walls
  kit.box(cabinW + 0.12, 0.36, cabinD + 0.12, cabinCx, 0.18, cabinCz, m.concreteDark, noSolid);
  kit.box(cabinW + 0.06, 0.16, cabinD + 0.06, cabinCx, 0.42, cabinCz, m.sandstone, noSolid);

  // Solid redwood exterior walls: North (rear), South (veranda), West & East
  kit.box(cabinW, wallH, wallThick, cabinCx, wallMidY, -5.66, m.wood, noSolid);
  kit.box(cabinW, wallH, wallThick, cabinCx, wallMidY, -2.54, m.wood, noSolid);
  // Upper South gable-spine wall closing the cabin cleanly up to the ridge
  kit.box(cabinW, 1.32, wallThick, cabinCx, wallTopY + 0.66, -2.54, m.wood, noSolid);
  kit.box(wallThick, wallH, cabinD, -4.66, wallMidY, cabinCz, m.wood, noSolid);
  kit.box(wallThick, wallH, cabinD, 3.86, wallMidY, cabinCz, m.wood, noSolid);

  // Dark espresso corner posts & wall-plate frieze trim on all 4 elevations
  for (const [cx, cz] of [
    [-4.74, -5.74],
    [3.94, -5.74],
    [-4.74, -2.46],
    [3.94, -2.46],
  ]) {
    kit.box(0.24, 3.04, 0.24, cx, 1.98, cz, m.espresso, noSolid);
  }
  kit.box(cabinW + 0.20, 0.20, 0.36, cabinCx, 3.36, -5.66, m.espresso, noSolid);
  kit.box(cabinW + 0.20, 0.20, 0.36, cabinCx, 3.36, -2.54, m.espresso, noSolid);
  kit.box(0.36, 0.20, cabinD + 0.20, -4.66, 3.36, cabinCz, m.espresso, noSolid);
  kit.box(0.36, 0.20, cabinD + 0.20, 3.86, 3.36, cabinCz, m.espresso, noSolid);

  // Intermediate vertical board-and-batten timber pilasters on North, West & East walls (below clerestory sill)
  const lowerWallH = 2.02;
  const lowerWallMidY = wallBaseY + lowerWallH * 0.5;
  for (const bx of [-2.90, -0.40, 2.10]) {
    kit.box(0.12, lowerWallH, 0.06, bx, lowerWallMidY, -5.81, m.espresso, noSolid);
  }
  for (const bz of [-4.10]) {
    kit.box(0.06, lowerWallH, 0.12, -4.81, lowerWallMidY, bz, m.espresso, noSolid);
    kit.box(0.06, lowerWallH, 0.12, 4.01, lowerWallMidY, bz, m.espresso, noSolid);
  }

  // Upper West & East half-gable redwood siding infill & sloped espresso rake fascia (lz in [-5.80..-2.40])
  const gableCourses = 10;
  const courseH = 0.132;
  for (const wallX of [-4.66, 3.86]) {
    kit.box(0.34, 0.16, 3.70, wallX, 4.18, cabinCz, m.espresso, { ...noSolid, rx: -roofPitch });
    for (let i = 0; i < gableCourses; i++) {
      const cy = 3.46 + i * courseH;
      const frac = (cy - 3.44) / roofRise;
      const lzStart = Math.max(-5.78, -6.08 + frac * roofHalfSpan + 0.18);
      const lzEnd = -2.42;
      const len = lzEnd - lzStart;
      if (len > 0.12) {
        kit.box(0.28, courseH + 0.01, len, wallX, cy, (lzStart + lzEnd) * 0.5, m.wood, noSolid);
      }
    }
  }

  // Diagonal timber knee braces under East roof overhang (lx in [4.0..4.8])
  for (const bz of [-5.55, -2.65]) {
    kit.box(0.14, 0.14, 0.96, 4.35, 3.10, bz, m.espresso, { ...noSolid, ry: Math.PI / 2, rx: -0.68 });
  }

  // South elevation: lodge double doors, main warm windows & upper clerestory band
  kit.box(1.16, 2.18, 0.08, -0.10, 1.33, -2.38, m.espresso, noSolid);
  kit.box(0.98, 2.02, 0.06, -0.10, 1.29, -2.34, m.woodLight, noSolid);
  kit.box(1.28, 1.24, 0.08, -1.75, 1.82, -2.38, m.espresso, noSolid);
  kit.box(1.10, 1.06, 0.05, -1.75, 1.82, -2.34, m.windowWarm, noSolid);
  kit.box(1.28, 1.24, 0.08, 1.55, 1.82, -2.38, m.espresso, noSolid);
  kit.box(1.10, 1.06, 0.05, 1.55, 1.82, -2.34, m.windowWarm, noSolid);
  for (const cx of [-1.75, -0.10, 1.55]) {
    kit.box(1.24, 0.48, 0.08, cx, 2.86, -2.38, m.espresso, noSolid);
    kit.box(1.08, 0.34, 0.05, cx, 2.86, -2.34, m.windowWarm, noSolid);
    kit.box(0.06, 0.38, 0.07, cx, 2.86, -2.33, m.espresso, noSolid);
  }

  // North (rear) elevation: 3 wide clerestory warm-lit windows under the eaves
  for (const cx of [-3.15, -0.40, 2.35]) {
    kit.box(1.88, 0.62, 0.08, cx, 2.84, -5.81, m.espresso, noSolid);
    kit.box(1.70, 0.46, 0.05, cx, 2.84, -5.84, m.windowWarm, noSolid);
    for (const mx of [-0.42, 0.42]) {
      kit.box(0.06, 0.48, 0.07, cx + mx, 2.84, -5.85, m.espresso, noSolid);
    }
  }

  // West & East elevations: clerestory warm-lit windows + high gable-peak clerestory pane
  for (const [wx, sign] of [
    [-4.80, -1],
    [4.00, 1],
  ]) {
    for (const cz of [-4.90, -3.30]) {
      kit.box(0.08, 0.58, 1.18, wx + sign * 0.02, 2.84, cz, m.espresso, noSolid);
      kit.box(0.05, 0.42, 1.02, wx + sign * 0.04, 2.84, cz, m.windowWarm, noSolid);
      kit.box(0.07, 0.44, 0.06, wx + sign * 0.05, 2.84, cz, m.espresso, noSolid);
    }
    kit.box(0.08, 0.46, 0.78, wx + sign * 0.02, 3.74, -3.05, m.espresso, noSolid);
    kit.box(0.05, 0.32, 0.64, wx + sign * 0.04, 3.74, -3.05, m.windowWarm, noSolid);
  }

  // Rear cedar trailside mudroom porch, step, mudroom door, sconce & cedar bench (lz = -6.0)
  kit.box(4.40, 0.20, 0.74, -0.40, 0.10, -6.17, m.wood, noSolid);
  kit.box(4.44, 0.12, 0.14, -0.40, 0.16, -6.50, m.espresso, noSolid);
  kit.box(2.00, 0.10, 0.28, 0.65, 0.05, -6.66, m.woodLight, noSolid);
  kit.box(1.04, 2.08, 0.08, 0.65, 1.24, -5.81, m.espresso, noSolid);
  kit.box(0.88, 1.94, 0.06, 0.65, 1.21, -5.84, m.woodLight, noSolid);
  kit.box(0.36, 0.36, 0.05, 0.65, 1.72, -5.85, m.windowWarm, noSolid);
  // Rear cedar trailside bench at lz = -6.02
  kit.box(1.68, 0.08, 0.40, -1.45, 0.58, -6.02, m.woodLight, noSolid);
  kit.box(1.68, 0.28, 0.06, -1.45, 0.88, -5.86, m.woodLight, noSolid);
  for (const bx of [-2.16, -0.74]) {
    kit.box(0.08, 0.38, 0.36, bx, 0.39, -6.02, m.espresso, noSolid);
    kit.box(0.07, 0.44, 0.07, bx, 0.78, -5.86, m.espresso, noSolid);
  }
  // Rear mudroom sconce & lantern bulb
  kit.box(0.18, 0.10, 0.18, 0.65, 2.38, -5.90, m.darkMetal, noSolid);
  kit.sphere(0.07, 0.65, 2.28, -5.92, m.neonGold, { ...noSolid, segs: 10 });

  // ONE clean box collider for the entire 4-sided cabin body (leaves lz > -2.3 open)
  kit.collide(-0.4, -4.1, 8.8, 3.4, 3.5);

  // =========================================================================
  // 3. HEAVY REDWOOD VERANDA POSTS, TRUSS RAFTERS & OVERHANGING CEDAR GABLE ROOF
  // =========================================================================

  // Four heavy redwood veranda posts, front lintel beam & four cross-tie rafters
  for (const px of [-4.65, -0.95, 1.65, 4.65]) {
    kit.box(0.24, 3.04, 0.24, px, 1.76, 0.94, m.espresso, noSolid);
    kit.box(0.22, 0.22, 3.82, px, 3.36, -0.82, m.espresso, noSolid);
    kit.collide(px, 0.94, 0.28, 0.28, 3.2);
  }
  kit.box(9.72, 0.24, 0.28, 0, 3.28, 0.94, m.espresso, noSolid);

  // Dual-pitch overhanging cedar gable roof spanning lz in [-6.1..+1.3]
  kit.box(10.30, 0.16, roofSlopeLen, 0, roofCenterY, -4.25, m.wood, { ...noSolid, rx: -roofPitch });
  kit.box(10.30, 0.16, roofSlopeLen, 0, roofCenterY, -0.55, m.wood, { ...noSolid, rx: roofPitch });

  // Exposed ridge beam, ridge cap & North/South eave fascia boards
  kit.box(10.60, 0.24, 0.20, 0, 4.86, ridgeZ, m.espresso, noSolid);
  kit.box(10.42, 0.10, 0.34, 0, ridgeTopY + 0.08, ridgeZ, m.espresso, noSolid);
  kit.box(10.36, 0.14, 0.12, 0, 3.54, -6.10, m.espresso, noSolid);
  kit.box(10.36, 0.14, 0.12, 0, 3.54, 1.30, m.espresso, noSolid);

  // Exposed rafter tails along both North (lz = -6.10) and South (lz = +1.30) eaves
  for (const rxPos of [-4.90, -3.70, -2.50, -1.30, -0.10, 1.10, 2.30, 3.50, 4.70]) {
    kit.box(0.10, 0.14, 0.56, rxPos, 3.49, -5.94, m.espresso, { ...noSolid, rx: -roofPitch });
    kit.box(0.10, 0.14, 0.56, rxPos, 3.49, 1.14, m.espresso, { ...noSolid, rx: roofPitch });
  }

  // Veranda side open-timber gable trusses & roof bargeboards at lx = ±4.65 / ±5.08
  for (const vx of [-4.65, 4.65]) {
    kit.box(0.16, 1.48, 0.18, vx, 4.14, ridgeZ, m.espresso, noSolid);
    kit.box(0.14, 0.72, 0.14, vx, 3.80, -0.75, m.espresso, noSolid);
    kit.box(0.16, 0.16, 3.94, vx, 4.16, -0.55, m.espresso, { ...noSolid, rx: roofPitch });
  }
  for (const bx of [-5.08, 5.08]) {
    kit.box(0.12, 0.18, 4.02, bx, 4.24, -4.25, m.espresso, { ...noSolid, rx: -roofPitch });
    kit.box(0.12, 0.18, 4.02, bx, 4.24, -0.55, m.espresso, { ...noSolid, rx: roofPitch });
  }

  // Central front entry cross-gable pediment & dormer cheeks over the sign
  kit.gable(5.20, 0.92, 0.28, 0, 3.58, 1.00, m.espresso, noSolid);
  kit.box(2.80, 0.14, 1.25, -1.32, 4.14, 0.44, m.wood, { ...noSolid, rz: 0.34 });
  kit.box(2.80, 0.14, 1.25, 1.32, 4.14, 0.44, m.wood, { ...noSolid, rz: -0.34 });

  // =========================================================================
  // 4. STACKED RIVER-STONE FIREPLACE CHIMNEY COLUMN (lx: -3.6, lz: -1.4)
  // =========================================================================

  // Stepped river-stone hearth, mantel, full 4-sided chimney rising through roof, cap & flues
  kit.box(1.56, 0.56, 1.36, -3.6, 0.52, -1.4, m.concreteDark, noSolid);
  kit.box(1.36, 1.16, 1.16, -3.6, 1.36, -1.4, m.sandstone, noSolid);
  kit.box(1.44, 0.14, 1.24, -3.6, 1.98, -1.4, m.concrete, noSolid);
  kit.box(1.12, 1.66, 0.96, -3.6, 2.86, -1.4, m.sandstone, noSolid);
  kit.box(0.96, 1.80, 0.84, -3.6, 4.58, -1.4, m.concrete, noSolid);
  kit.box(1.18, 0.18, 1.06, -3.6, 4.56, -1.4, m.concreteDark, noSolid);
  kit.box(1.02, 0.12, 0.90, -3.6, 5.06, -1.4, m.sandstone, noSolid);
  kit.box(1.12, 0.14, 1.00, -3.6, 5.55, -1.4, m.concreteDark, noSolid);
  kit.cyl(0.14, 0.16, 0.24, -3.80, 5.72, -1.4, m.terracotta, { ...noSolid, segs: 12 });
  kit.cyl(0.14, 0.16, 0.24, -3.40, 5.72, -1.4, m.terracotta, { ...noSolid, segs: 12 });
  kit.box(0.68, 0.62, 0.26, -3.6, 1.14, -0.92, m.concreteDark, noSolid);
  kit.sphere(0.22, -3.6, 1.02, -0.88, m.ember, { ...noSolid, sy: 0.72, segs: 10 });
  kit.cyl(0.08, 0.08, 0.52, -3.6, 0.96, -0.84, m.wood, { ...noSolid, rz: Math.PI / 2, segs: 8 });
  kit.collide(-3.6, -1.4, 1.56, 1.36, 5.6);

  // =========================================================================
  // 5. 3-TIER CEDAR KAYAK & CREW-SCULL RACK (lx: 3.0, lz: -1.0) + OARS
  // =========================================================================

  // 35-39. Cedar A-frame uprights & three horizontal cradle rails
  kit.box(0.12, 2.38, 0.84, 2.18, 1.43, -1.0, m.woodLight, noSolid);
  kit.box(0.12, 2.38, 0.84, 3.82, 1.43, -1.0, m.woodLight, noSolid);
  for (const ty of [0.80, 1.50, 2.20]) {
    kit.box(1.94, 0.08, 0.12, 3.0, ty, -1.0, m.wood, noSolid);
  }

  // 40-51. Aggie Navy (bottom), Gold (middle) & Crimson (top) kayaks
  const kayakTiers = [
    { y: 0.96, mat: m.navy },
    { y: 1.66, mat: m.gold },
    { y: 2.36, mat: m.hotRed },
  ];
  for (const tier of kayakTiers) {
    kit.cyl(0.14, 0.14, 1.72, 3.0, tier.y, -1.0, tier.mat, { ...noSolid, rz: Math.PI / 2, segs: 12 });
    kit.cone(0.14, 0.52, 4.12, tier.y, -1.0, tier.mat, { ...noSolid, rz: -Math.PI / 2, segs: 12 });
    kit.cone(0.14, 0.52, 1.88, tier.y, -1.0, tier.mat, { ...noSolid, rz: Math.PI / 2, segs: 12 });
    kit.cyl(0.10, 0.10, 0.06, 3.0, tier.y + 0.13, -1.0, m.espresso, { ...noSolid, segs: 10 });
  }

  // 52-55. Twin cedar crew oars leaning beside the regatta rack
  kit.cyl(0.025, 0.025, 1.84, 4.18, 1.16, -0.66, m.woodLight, { ...noSolid, rz: -0.14, segs: 8 });
  kit.box(0.14, 0.42, 0.03, 4.32, 1.96, -0.66, m.gold, { ...noSolid, rz: -0.14 });
  kit.cyl(0.025, 0.025, 1.84, 4.28, 1.16, -0.78, m.woodLight, { ...noSolid, rz: -0.06, segs: 8 });
  kit.box(0.14, 0.42, 0.03, 4.35, 1.98, -0.78, m.navy, { ...noSolid, rz: -0.06 });
  kit.collide(3.0, -1.0, 2.86, 0.96, 2.6);

  // =========================================================================
  // 6. NAUTICAL RED-AND-WHITE LIFEBUOY RING ON CEDAR POST WITH ROPE CLEAT
  // =========================================================================

  // 56-63. Cedar post, white lifebuoy ring, 4 crimson stripes, steel cleat & coiled line
  kit.cyl(0.09, 0.10, 1.38, 2.35, 0.93, 1.02, m.wood, { ...noSolid, segs: 10 });
  kit.ring(0.22, 0.38, 2.35, 1.18, 1.14, m.white, { ...noSolid, segs: 20 });
  kit.box(0.12, 0.17, 0.06, 2.35, 1.48, 1.14, m.hotRed, noSolid);
  kit.box(0.12, 0.17, 0.06, 2.35, 0.88, 1.14, m.hotRed, noSolid);
  kit.box(0.17, 0.12, 0.06, 2.05, 1.18, 1.14, m.hotRed, noSolid);
  kit.box(0.17, 0.12, 0.06, 2.65, 1.18, 1.14, m.hotRed, noSolid);
  kit.box(0.22, 0.05, 0.08, 2.35, 0.72, 1.13, m.steel, noSolid);
  kit.ring(0.09, 0.16, 2.35, 0.56, 1.14, m.ochre, { ...noSolid, segs: 14 });
  kit.collide(2.35, 1.02, 0.36, 0.36, 1.6);

  // =========================================================================
  // 7. CAMPFIRE RING STONES & GLOWING EMBER PIT (lx: -2.15, lz: 0.50)
  // =========================================================================

  // 64-72. Six river-stone ring boulders, crossed charred logs & pulsing ember core
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    kit.sphere(
      0.16,
      -2.15 + Math.cos(ang) * 0.54,
      0.34,
      0.50 + Math.sin(ang) * 0.54,
      i % 2 === 0 ? m.concrete : m.sandstone,
      { ...noSolid, sy: 0.65, segs: 8 },
    );
  }
  kit.cyl(0.055, 0.06, 0.66, -2.15, 0.34, 0.50, m.espresso, { ...noSolid, rx: 0.18, rz: 1.32, segs: 8 });
  kit.cyl(0.055, 0.06, 0.66, -2.15, 0.36, 0.50, m.espresso, { ...noSolid, rx: -0.18, rz: -1.28, segs: 8 });
  const campfireEmber = kit.sphere(0.20, -2.15, 0.38, 0.50, m.ember, {
    dynamic: true,
    sy: 0.85,
    segs: 10,
    solid: false,
  });
  kit.collide(-2.15, 0.50, 1.24, 1.24, 0.7);

  // =========================================================================
  // 8. SWINGING BRASS REGATTA LANTERN, SIGNAGE, LIGHTING & INTERACTION
  // =========================================================================

  const lanternPivotY = 3.24;
  const lanternZ = 1.04;

  // 73-76. Dynamic swinging hanging brass regatta lantern
  const lanternRod = kit.cyl(0.018, 0.018, 0.36, 0, lanternPivotY - 0.18, lanternZ, m.bronze, {
    dynamic: true,
    segs: 8,
    solid: false,
  });
  const lanternCap = kit.cone(0.18, 0.14, 0, lanternPivotY - 0.38, lanternZ, m.goldMetal, {
    dynamic: true,
    segs: 12,
    solid: false,
  });
  const lanternCore = kit.cyl(0.11, 0.09, 0.22, 0, lanternPivotY - 0.54, lanternZ, m.neonGold, {
    dynamic: true,
    segs: 12,
    solid: false,
  });
  const lanternBase = kit.cyl(0.13, 0.09, 0.06, 0, lanternPivotY - 0.67, lanternZ, m.bronze, {
    dynamic: true,
    segs: 12,
    solid: false,
  });

  // 77. Putah Creek Lodge veranda gable sign
  kit.sign('PUTAH CREEK LODGE', 'ARBORETUM REGATTA & TRAILHEAD', 4.6, 0.82, 0, 3.82, 1.18, {
    bg: '#1e2b22',
    fg: '#f4c542',
    subColor: '#f4f1ea',
    border: '#8c6239',
    emissive: true,
  });

  // Warm veranda regatta lantern light, campfire glow & rear mudroom sconce light
  kit.light(0xffcf80, 1.5, 18, 0, 2.75, 1.15);
  kit.light(0xff7b29, 1.1, 10, -2.15, 0.75, 0.50);
  kit.light(0xffcf80, 1.1, 14, 0.65, 2.20, -6.10);

  kit.interact({
    id: 'PUTAH_CREEK_REGATTA',
    lx: 0,
    ly: 0,
    lz: 2.8,
    radius: 3.3,
    holdDurationMs: 0,
    cooldownMs: 6000,
    label: 'Press E · Launch Putah Creek Regatta Sprint',
    effect: 'SPEED_SURGE',
    title: 'Putah Creek Crew Sprint',
    subtitle: 'Arboretum West • Outdoor Adventures Outpost',
    toast: 'Regatta horn sounded! Aggie endurance sprint boost active!',
    tone: 'cyan',
    surgeSpeed: 13,
    surgeSeconds: 8,
  });

  const lanternParts = [
    { handle: lanternRod, dy: -0.18 },
    { handle: lanternCap, dy: -0.38 },
    { handle: lanternCore, dy: -0.54 },
    { handle: lanternBase, dy: -0.67 },
  ];

  kit.animate((s) => {
    const boost = Math.max(0, Number(s.activeBoost) || 0);
    const swayZ = Math.sin(s.time * 1.55) * (0.045 + boost * 0.14);
    const swayX = Math.cos(s.time * 1.10) * (0.025 + boost * 0.08);
    const sinZ = Math.sin(swayZ);
    const cosZ = Math.cos(swayZ);
    const sinX = Math.sin(swayX);
    const cosX = Math.cos(swayX);

    for (const part of lanternParts) {
      part.handle.setPos(
        -part.dy * sinZ,
        lanternPivotY + part.dy * cosZ * cosX,
        lanternZ + part.dy * sinX,
      );
      part.handle.setRot(swayX, 0, swayZ);
    }

    const pulse = 1 + Math.sin(s.time * 4.6) * 0.08 + boost * 0.18;
    const flameY = pulse * (1 + Math.cos(s.time * 6.4) * 0.12);
    campfireEmber.setScale(pulse, flameY, pulse);
  });
}
