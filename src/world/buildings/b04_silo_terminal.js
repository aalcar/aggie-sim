/**
 * Historic 1909–1911 UC Davis Silo Terminal & Student Union Complex (campusId 207):
 *  - Wing 1: Main E-W 1909 Dairy Barn Hall (Spokes Grill, Silo Market & Peet's Coffee),
 *    2-story central hay-loft cross-gable pediment, Dutch gambrel roof, dormers & verandas,
 *    plus the surveyed North-West Barn Gable Wing facing Hutchison Drive
 *  - Iconic Twin 1909 Cream-White Cylindrical Dairy Silos at exact surveyed OSM coordinates
 *    with steel tension hoops, elevated timber grain headhouse, silage chute & Aggie Gold weathervane
 *  - Wing 2: Connected West Courtyard Wing (The Gunrock Pub + UC Davis Craft Center)
 *    with intersecting N-S Dutch gambrel roof, cedar pergola, 1911 Foundry Bell & bike racks
 *  - Spokes Courtyard umbrella picnic tables & instant Spokes/Peet's interaction
 *
 * Pure BuildingKit module — zero `'three'` imports.
 */

export const META = Object.freeze({
  id: 'B04_SILO_TERMINAL',
  slug: 'b04_silo_terminal',
  name: 'Historic 1909–1911 Silo, Craft Center & Gunrock Courtyard',
  district: 'SILO_ENGINEERING',
  campusId: 207,
  origin: Object.freeze({ x: -308.0, z: 347.0, yaw: 0 }),
  detailRadius: 260,
  architecturalStyle: '1909–1911 University Farm Gambrel Dairy Barn, Twin Silos & Student Union',
  references: Object.freeze([
    'https://localwiki.org/davis/The_Silo',
    'https://campusmap.ucdavis.edu/',
  ]),
});

/**
 * Builds the connected 1909–1911 UC Davis Silo complex on exact 1:1 surveyed campus.json id=207
 * geometry over flat y = 0.000m ground, keeping GTFS Unitrans routes, SILO_CASINO,
 * LORE_SPEAKEASY, and SILO_FOOD_TRUCK open and clear.
 *
 * @param {import('./types.js').BuildingKit} kit
 */
export function build(kit) {
  // -------------------------------------------------------------------------
  // 1. Wing 1 — Main E-W 1909 Dairy Barn Hall
  //    wx in [-338.0 .. -278.0] (lx = 0.0, w = 60.0)
  //    wz in [340.3 .. 353.3]   (lz = -0.2, d = 13.0)
  // -------------------------------------------------------------------------
  const barnX = 0.0;
  const barnZ = -0.2;
  const barnW = 60.0;
  const barnD = 13.0;

  kit.box(barnW + 0.3, 0.45, barnD + 0.3, barnX, 0.225, barnZ, 'concreteDark', { solid: false });
  kit.box(barnW, 6.0, barnD, barnX, 3.0, barnZ, 'stucco', { solid: true, collideH: 6.2 });
  kit.box(barnW + 0.16, 1.3, barnD + 0.16, barnX, 1.1, barnZ, 'woodLight', { solid: false });
  kit.box(barnW + 0.22, 0.14, barnD + 0.22, barnX, 1.8, barnZ, 'espresso', { solid: false });
  kit.box(barnW + 0.22, 0.32, barnD + 0.22, barnX, 5.84, barnZ, 'espresso', { solid: false });

  // Vertical board-and-batten pilasters along exposed north & south facades
  for (const px of [-27.5, -23.0, -5.5, 5.5, 11.5, 17.5, 23.5, 28.0]) {
    kit.box(0.28, 5.4, 0.16, px, 3.15, barnZ - 6.52, 'espresso', { solid: false });
    kit.box(0.28, 5.4, 0.16, px, 3.15, barnZ + 6.52, 'espresso', { solid: false });
  }
  for (const px of [-4.5, 4.5]) {
    kit.box(0.32, 5.4, 0.2, px, 3.15, barnZ - 6.94, 'white', { solid: false });
    kit.box(0.32, 5.4, 0.2, px, 3.15, barnZ + 6.94, 'white', { solid: false });
  }

  // Double glazed timber entrance doors (North, South & East/West ends — [-25.0, barnZ + 6.52] reserved for Hidden Speakeasy Door)
  for (const [dx, dz, dir] of [
    [-25.0, barnZ - 6.52, -1],
    [0.0, barnZ - 6.92, -1],
    [9.5, barnZ - 6.52, -1],
    [0.0, barnZ + 6.92, 1],
    [11.0, barnZ + 6.52, 1],
  ]) {
    kit.box(2.6, 2.75, 0.16, dx, 1.825, dz, 'espresso', { solid: false });
    kit.box(2.24, 2.45, 0.2, dx, 1.8, dz + dir * 0.02, 'windowWarm', { castShadow: false, solid: false });
    if (dx === 0.0) {
      kit.box(0.12, 2.48, 0.24, dx, 1.8, dz + dir * 0.03, 'espresso', { solid: false });
    }
  }
  kit.box(0.16, 2.75, 2.6, 30.02, 1.825, barnZ, 'espresso', { solid: false });
  kit.box(0.2, 2.45, 2.24, 30.04, 1.8, barnZ, 'windowWarm', { castShadow: false, solid: false });
  kit.box(0.16, 2.75, 2.6, -30.02, 1.825, barnZ, 'espresso', { solid: false });
  kit.box(0.2, 2.45, 2.24, -30.04, 1.8, barnZ, 'windowWarm', { castShadow: false, solid: false });

  // Multi-pane shopfront windows along north, south, east & west facades
  for (const wx of [-28.0, -22.5, -5.5, 5.5, 21.5, 26.5]) {
    kit.box(2.3, 2.0, 0.16, wx, 2.9, barnZ - 6.52, 'espresso', { solid: false });
    kit.box(2.0, 1.72, 0.2, wx, 2.9, barnZ - 6.54, 'windowWarm', { castShadow: false, solid: false });
  }
  for (const wx of [-28.0, -22.5, -5.5, 6.0, 17.5, 24.5]) {
    kit.box(2.3, 2.0, 0.16, wx, 2.9, barnZ + 6.52, 'espresso', { solid: false });
    kit.box(2.0, 1.72, 0.2, wx, 2.9, barnZ + 6.54, 'windowWarm', { castShadow: false, solid: false });
  }
  for (const wz of [-3.6, 3.2]) {
    kit.box(0.16, 2.0, 2.2, 30.02, 2.9, wz, 'espresso', { solid: false });
    kit.box(0.2, 1.72, 1.9, 30.04, 2.9, wz, 'windowWarm', { castShadow: false, solid: false });
    kit.box(0.16, 2.0, 2.2, -30.02, 2.9, wz, 'espresso', { solid: false });
    kit.box(0.2, 1.72, 1.9, -30.04, 2.9, wz, 'windowWarm', { castShadow: false, solid: false });
  }

  // Central 2-story Cross-Gable Hay-Loft Pediment (lx = 0.0, w = 9.0, d = 13.8)
  kit.box(9.2, 0.45, 14.0, barnX, 0.225, barnZ, 'concreteDark', { solid: false });
  kit.box(9.0, 8.9, 13.8, barnX, 4.45, barnZ, 'stucco', { solid: false });
  kit.gable(9.2, 2.8, 13.9, barnX, 8.9, barnZ, 'stucco', { solid: false });
  kit.box(5.6, 0.26, 14.5, barnX - 2.35, 10.3, barnZ, 'terracotta', { rz: 0.547, solid: false });
  kit.box(5.6, 0.26, 14.5, barnX + 2.35, 10.3, barnZ, 'terracotta', { rz: -0.547, solid: false });
  kit.box(0.32, 0.28, 14.7, barnX, 11.75, barnZ, 'espresso', { solid: false });

  // Upper hay-loft double doors & projecting espresso hay-pulley hoist beams (ly = 9.9)
  for (const dir of [-1, 1]) {
    const hz = barnZ + dir * 6.92;
    kit.box(2.4, 2.3, 0.16, barnX, 7.4, hz, 'espresso', { solid: false });
    kit.box(2.1, 2.05, 0.18, barnX, 7.4, hz + dir * 0.02, 'wood', { solid: false });
    kit.box(2.1, 0.55, 0.18, barnX, 8.95, hz + dir * 0.02, 'windowWarm', { castShadow: false, solid: false });
    kit.box(0.28, 0.28, 1.8, barnX, 9.9, barnZ + dir * 7.6, 'espresso', { solid: false });
    kit.cyl(0.18, 0.18, 0.12, barnX, 9.55, barnZ + dir * 8.3, 'darkMetal', { rz: Math.PI / 2, segs: 10, solid: false });
  }

  // Full-length Dutch Gambrel Roof: lower mansard (rx = ±0.88) & upper pitched (rx = ±0.36)
  kit.box(60.8, 0.28, 4.45, barnX, 7.515, barnZ - 5.48, 'terracotta', { rx: -0.88, solid: false });
  kit.box(60.8, 0.28, 4.45, barnX, 7.515, barnZ + 5.48, 'terracotta', { rx: 0.88, solid: false });
  kit.box(60.8, 0.28, 4.35, barnX, 9.995, barnZ - 2.035, 'terracotta', { rx: -0.36, solid: false });
  kit.box(60.8, 0.28, 4.35, barnX, 9.995, barnZ + 2.035, 'terracotta', { rx: 0.36, solid: false });
  kit.box(61.0, 0.28, 0.34, barnX, 10.76, barnZ, 'espresso', { solid: false });
  kit.box(60.9, 0.2, 0.24, barnX, 9.23, barnZ - 4.06, 'espresso', { solid: false });
  kit.box(60.9, 0.2, 0.24, barnX, 9.23, barnZ + 4.06, 'espresso', { solid: false });

  // End gambrel infills at West (-29.95) & East (+29.95)
  for (const gx of [-29.95, 29.95]) {
    kit.box(0.3, 3.23, 8.12, gx, 7.615, barnZ, 'stucco', { solid: false });
    kit.gable(8.12, 1.53, 0.3, gx, 9.23, barnZ, 'stucco', { ry: Math.PI / 2, solid: false });
  }

  // Central louvered ridge cupola
  kit.box(2.4, 0.8, 2.4, barnX, 11.95, barnZ, 'stuccoTrim', { solid: false });
  kit.box(2.0, 0.85, 2.0, barnX, 12.75, barnZ, 'espresso', { solid: false });
  kit.cone(1.85, 1.15, barnX, 13.72, barnZ, 'terracotta', { segs: 4, ry: Math.PI / 4, solid: false });
  kit.cyl(0.05, 0.08, 0.8, barnX, 14.6, barnZ, 'goldMetal', { segs: 8, solid: false });

  // 6 gabled clerestory dormers (3 north, 3 south, clear of NW wing, West wing & Twin Silos)
  for (const dx of [-24.5, -5.2, 9.5]) {
    for (const dir of [-1, 1]) {
      const dz = barnZ + dir * 4.8;
      kit.box(2.0, 1.45, 1.9, dx, 8.05, dz, 'stucco', { solid: false });
      kit.box(1.3, 0.95, 0.2, dx, 8.05, dz + dir * 0.96, 'windowWarm', { castShadow: false, solid: false });
      kit.gable(2.25, 0.9, 2.1, dx, 8.76, dz, 'terracotta', { solid: false });
    }
  }

  // -------------------------------------------------------------------------
  // 1b. Surveyed North-West Barn Gable Wing (id=207)
  //     wx in [-329.0 .. -314.7] (lx = -13.85, w = 14.3)
  //     wz in [330.3 .. 340.3]   (lz = -11.7,  d = 10.0)
  // -------------------------------------------------------------------------
  const nwX = -13.85;
  const nwZ = -11.7;
  const nwW = 14.3;
  const nwD = 10.0;

  kit.box(nwW + 0.3, 0.45, nwD + 0.3, nwX, 0.225, nwZ, 'concreteDark', { solid: false });
  kit.box(nwW, 6.0, nwD, nwX, 3.0, nwZ, 'stucco', { solid: true, collideH: 6.2 });
  kit.box(nwW + 0.16, 1.3, nwD + 0.16, nwX, 1.1, nwZ, 'woodLight', { solid: false });
  kit.box(nwW + 0.22, 0.14, nwD + 0.22, nwX, 1.8, nwZ, 'espresso', { solid: false });
  kit.box(nwW + 0.22, 0.32, nwD + 0.22, nwX, 5.84, nwZ, 'espresso', { solid: false });

  // NW Wing pilasters, windows & North Unitrans Terminal entrance
  for (const px of [nwX - 6.6, nwX - 2.6, nwX + 2.6, nwX + 6.6]) {
    kit.box(0.28, 5.4, 0.16, px, 3.15, nwZ - 5.02, 'espresso', { solid: false });
  }
  for (const pz of [-15.2, -11.7, -8.2]) {
    kit.box(0.16, 5.4, 0.28, nwX - 7.17, 3.15, pz, 'espresso', { solid: false });
    kit.box(0.16, 5.4, 0.28, nwX + 7.17, 3.15, pz, 'espresso', { solid: false });
  }
  kit.box(2.6, 2.75, 0.16, nwX, 1.825, nwZ - 5.02, 'espresso', { solid: false });
  kit.box(2.24, 2.45, 0.2, nwX, 1.8, nwZ - 5.04, 'windowWarm', { castShadow: false, solid: false });
  for (const wx of [nwX - 4.6, nwX + 4.6]) {
    kit.box(2.1, 2.0, 0.16, wx, 2.9, nwZ - 5.02, 'espresso', { solid: false });
    kit.box(1.8, 1.72, 0.2, wx, 2.9, nwZ - 5.04, 'windowWarm', { castShadow: false, solid: false });
  }
  for (const sx of [nwX - 7.17, nwX + 7.17]) {
    kit.box(0.16, 2.0, 2.2, sx, 2.9, nwZ - 0.5, 'espresso', { solid: false });
    kit.box(0.2, 1.72, 1.9, sx + Math.sign(sx - nwX) * 0.02, 2.9, nwZ - 0.5, 'windowWarm', {
      castShadow: false,
      solid: false,
    });
  }

  // Intersecting N-S Dutch Gambrel Terracotta Roof over NW Wing (merges cleanly into Main Barn ridge)
  kit.box(4.45, 0.28, 16.8, nwX - 6.07, 7.515, -8.5, 'terracotta', { rz: 0.88, solid: false });
  kit.box(4.45, 0.28, 16.8, nwX + 6.07, 7.515, -8.5, 'terracotta', { rz: -0.88, solid: false });
  kit.box(4.95, 0.28, 16.8, nwX - 2.32, 10.1, -8.5, 'terracotta', { rz: 0.36, solid: false });
  kit.box(4.95, 0.28, 16.8, nwX + 2.32, 10.1, -8.5, 'terracotta', { rz: -0.36, solid: false });
  kit.box(0.34, 0.28, 17.0, nwX, 10.97, -8.5, 'espresso', { solid: false });
  kit.box(0.24, 0.2, 16.9, nwX - 4.65, 9.23, -8.5, 'espresso', { solid: false });
  kit.box(0.24, 0.2, 16.9, nwX + 4.65, 9.23, -8.5, 'espresso', { solid: false });
  kit.box(9.3, 3.43, 0.3, nwX, 7.515, -16.65, 'stucco', { solid: false });
  kit.gable(9.3, 1.74, 0.3, nwX, 9.23, -16.65, 'stucco', { solid: false });

  // Covered North Terminal Veranda (lz = -7.6, east of NW Gable Wing & west of Twin Silos)
  kit.box(18.2, 0.16, 2.2, 2.5, 3.65, -7.6, 'terracotta', { rx: -0.18, solid: false });
  kit.box(18.2, 0.22, 0.22, 2.5, 3.4, -8.55, 'espresso', { solid: false });
  for (const px of [-6.0, -2.0, 2.5, 7.0, 11.0]) {
    kit.box(0.38, 0.28, 0.38, px, 0.14, -8.55, 'concreteDark', { solid: false });
    kit.box(0.24, 3.2, 0.24, px, 1.88, -8.55, 'wood', { solid: true, collideH: 3.4 });
  }

  // Covered South Courtyard Dining Veranda (lz = +7.2, spanning center courtyard edge)
  kit.box(21.2, 0.16, 2.2, 2.5, 3.65, 7.2, 'terracotta', { rx: 0.18, solid: false });
  kit.box(21.2, 0.22, 0.22, 2.5, 3.4, 8.15, 'espresso', { solid: false });
  for (const px of [-7.6, -2.5, 2.5, 7.5, 12.6]) {
    kit.box(0.38, 0.28, 0.38, px, 0.14, 8.15, 'concreteDark', { solid: false });
    kit.box(0.24, 3.2, 0.24, px, 1.88, 8.15, 'wood', { solid: true, collideH: 3.4 });
  }

  // Main Barn, NW Unitrans Terminal & Dining Veranda Signs
  const unionSignOpts = {
    bg: '#022851',
    fg: '#FFBF00',
    subColor: '#F4EFE4',
    border: '#FFBF00',
    emissive: true,
    doubleSide: true,
  };
  kit.sign('THE SILO • UNIVERSITY FARM', 'UNITRANS TERMINAL • EST. 1909', 6.4, 1.05, nwX, 5.15, -16.82, {
    ...unionSignOpts,
    ry: Math.PI,
  });
  kit.sign('THE SILO • EST. 1909', 'UNIVERSITY FARM STUDENT UNION', 6.4, 1.05, barnX, 5.15, barnZ - 6.98, {
    ...unionSignOpts,
    ry: Math.PI,
  });
  kit.sign('THE SILO • EST. 1909', 'UNIVERSITY FARM STUDENT UNION', 6.4, 1.05, barnX, 5.15, barnZ + 6.98, {
    ...unionSignOpts,
    ry: 0,
  });
  kit.sign('SPOKES GRILL', 'BURGERS • WAFFLE FRIES • SHAKES', 4.4, 0.78, -2.5, 3.95, 8.35, {
    ...unionSignOpts,
    bg: '#7A1215',
    ry: 0,
  });
  kit.sign("SILO MARKET & PEET'S", 'COFFEE • ESPRESSO • GRAB & GO', 4.6, 0.78, 7.5, 3.95, 8.35, {
    ...unionSignOpts,
    bg: '#1D4D3A',
    ry: 0,
  });

  // -------------------------------------------------------------------------
  // 2. Iconic Twin 1909 Cream-White Cylindrical Dairy Silos (Exact OSM Coords)
  //    West Silo: wx = -292.15, wz = 337.6 -> lx = +15.85, lz = -9.4 (r = 3.25)
  //    East Silo: wx = -284.80, wz = 337.6 -> lx = +23.20, lz = -9.4 (r = 3.00)
  // -------------------------------------------------------------------------
  const twinSilos = [
    { x: 15.85, z: -9.4, r: 3.25, h: 18.4, hoops: [2.6, 5.8, 9.0, 12.2, 15.2] },
    { x: 23.2, z: -9.4, r: 3.0, h: 16.8, hoops: [2.4, 5.2, 8.0, 10.8, 13.6] },
  ];
  for (const s of twinSilos) {
    kit.cyl(s.r + 0.28, s.r + 0.36, 1.2, s.x, 0.6, s.z, 'concreteDark', { segs: 20, solid: false });
    kit.cyl(s.r, s.r + 0.08, s.h - 1.2, s.x, 1.2 + (s.h - 1.2) * 0.5, s.z, 'stucco', {
      segs: 20,
      solid: true,
      collideH: s.h,
    });
    kit.cyl(s.r + 0.14, s.r + 0.16, 0.34, s.x, 1.28, s.z, 'white', { segs: 20, solid: false });
    kit.cyl(s.r + 0.12, s.r + 0.1, 0.34, s.x, s.h - 0.65, s.z, 'white', { segs: 20, solid: false });
    kit.cyl(s.r + 0.15, s.r + 0.11, 0.75, s.x, s.h + 0.15, s.z, 'brick', { segs: 20, solid: false });

    for (const hy of s.hoops) {
      kit.ring(s.r + 0.05, s.r + 0.22, s.x, hy, s.z, 'steel', { rx: -Math.PI / 2, segs: 24, solid: false });
      kit.box(0.28, 0.2, 0.26, s.x, hy, s.z - s.r - 0.16, 'darkMetal', { solid: false });
    }

    for (const dir of [-1, 1]) {
      const wy = s.h - 2.3;
      const wz = s.z + dir * (s.r + 0.04);
      kit.box(0.84, 1.35, 0.16, s.x, wy, wz, 'espresso', { solid: false });
      kit.box(0.6, 1.08, 0.2, s.x, wy, wz + dir * 0.02, 'windowWarm', { castShadow: false, solid: false });
    }

    kit.cone(s.r + 0.35, 3.0, s.x, s.h + 2.0, s.z, 'terracotta', { segs: 20, solid: false });
    kit.cyl(0.75, 0.85, 0.58, s.x, s.h + 3.45, s.z, 'woodLight', { segs: 12, solid: false });
    kit.cone(1.0, 0.65, s.x, s.h + 3.98, s.z, 'terracotta', { segs: 12, solid: false });
  }

  // Elevated timber grain headhouse, vertical silage chute & ground discharge hopper
  kit.box(4.8, 2.2, 3.8, 19.5, 13.4, -8.2, 'wood', { solid: false });
  kit.box(5.0, 0.2, 4.0, 19.5, 14.6, -8.2, 'terracotta', { solid: false });
  kit.box(1.4, 0.9, 0.18, 19.5, 13.4, -10.12, 'windowWarm', { castShadow: false, solid: false });

  kit.box(1.15, 12.6, 1.35, 19.5, 6.9, -9.4, 'wood', { solid: true, collideH: 13.0 });
  for (const slatY of [3.4, 6.8, 10.2]) {
    kit.box(1.26, 0.16, 1.46, 19.5, slatY, -9.4, 'espresso', { solid: false });
  }
  kit.box(1.36, 0.22, 1.56, 19.5, 13.3, -9.4, 'terracotta', { solid: false });

  kit.box(1.25, 0.35, 1.45, 19.5, 0.175, -9.4, 'concreteDark', { solid: false });
  kit.box(1.0, 1.0, 1.15, 19.5, 0.85, -9.4, 'steel', { solid: false });
  kit.box(1.12, 0.2, 1.25, 19.5, 1.38, -9.4, 'darkMetal', { solid: false });

  // Dynamic Aggie Gold weathervane atop the taller West Twin Silo (15.85, -9.4)
  const vaneX = 15.85;
  const vaneZ = -9.4;
  const vanePivotY = 23.1;
  const vaneOffset = 0.84;
  kit.cyl(0.22, 0.36, 0.45, vaneX, 22.55, vaneZ, 'copper', { segs: 12, solid: false });
  kit.cyl(0.05, 0.07, 1.3, vaneX, 23.1, vaneZ, 'goldMetal', { segs: 8, solid: false });
  kit.box(1.2, 0.05, 0.05, vaneX, 22.88, vaneZ, 'darkMetal', { solid: false });
  kit.box(0.05, 0.05, 1.2, vaneX, 22.88, vaneZ, 'darkMetal', { solid: false });

  const vaneSpire = kit.cone(0.16, 0.56, vaneX, 23.75, vaneZ, 'gold', {
    segs: 10,
    dynamic: true,
    solid: false,
  });
  const vaneBar = kit.box(1.75, 0.07, 0.07, vaneX, vanePivotY, vaneZ, 'goldMetal', {
    dynamic: true,
    solid: false,
  });
  const vaneArrow = kit.cone(0.15, 0.38, vaneX + vaneOffset, vanePivotY, vaneZ, 'gold', {
    segs: 8,
    rz: -Math.PI / 2,
    dynamic: true,
    solid: false,
  });
  const vaneTail = kit.box(0.38, 0.34, 0.05, vaneX - vaneOffset, vanePivotY + 0.07, vaneZ, 'gold', {
    dynamic: true,
    solid: false,
  });

  // -------------------------------------------------------------------------
  // 3. Wing 2 — Connected West Courtyard Wing (The Gunrock & Craft Center)
  //    wx in [-329.3 .. -316.6] (lx = -14.95, w = 12.7)
  //    wz in [353.3 .. 385.0]   (lz = +22.15, d = 31.7), joining Main Barn at lz = +6.3
  // -------------------------------------------------------------------------
  const westX = -14.95;
  const westZ = 22.15;
  const westW = 12.7;
  const westD = 31.7;

  kit.box(westW + 0.3, 0.45, westD + 0.3, westX, 0.225, westZ, 'concreteDark', { solid: false });
  kit.box(westW, 6.0, westD, westX, 3.0, westZ, 'stucco', { solid: true, collideH: 6.2 });
  kit.box(westW + 0.16, 1.3, westD + 0.16, westX, 1.1, westZ, 'woodLight', { solid: false });
  kit.box(westW + 0.22, 0.14, westD + 0.22, westX, 1.8, westZ, 'espresso', { solid: false });
  kit.box(westW + 0.22, 0.32, westD + 0.22, westX, 5.84, westZ, 'espresso', { solid: false });

  for (const pz of [8.5, 15.0, 22.0, 29.0, 35.5]) {
    kit.box(0.16, 5.4, 0.28, westX - 6.37, 3.15, pz, 'espresso', { solid: false });
    kit.box(0.16, 5.4, 0.28, westX + 6.37, 3.15, pz, 'espresso', { solid: false });
  }

  // Intersecting N-S Dutch Gambrel Terracotta Roof (rz = ±0.88 / ±0.36) meeting Main Barn ridge
  kit.box(4.35, 0.28, 38.4, westX - 5.36, 7.475, 19.0, 'terracotta', { rz: 0.88, solid: false });
  kit.box(4.35, 0.28, 38.4, westX + 5.36, 7.475, 19.0, 'terracotta', { rz: -0.88, solid: false });
  kit.box(4.25, 0.28, 38.4, westX - 1.98, 9.83, 19.0, 'terracotta', { rz: 0.36, solid: false });
  kit.box(4.25, 0.28, 38.4, westX + 1.98, 9.83, 19.0, 'terracotta', { rz: -0.36, solid: false });
  kit.box(0.34, 0.28, 38.6, westX, 10.58, 19.0, 'espresso', { solid: false });
  kit.box(0.24, 0.2, 38.5, westX - 3.97, 9.15, 19.0, 'espresso', { solid: false });
  kit.box(0.24, 0.2, 38.5, westX + 3.97, 9.15, 19.0, 'espresso', { solid: false });

  // South gambrel end wall infill (lz = 37.95)
  kit.box(7.94, 3.35, 0.3, westX, 7.475, 37.95, 'stucco', { solid: false });
  kit.gable(7.94, 1.5, 0.3, westX, 9.15, 37.95, 'stucco', { solid: false });

  // East-facing studio dormers & Craft Center ceramics kiln flue chimney
  for (const dz of [15.0, 29.0]) {
    kit.box(1.9, 1.45, 2.0, westX + 4.6, 8.05, dz, 'stucco', { solid: false });
    kit.box(0.2, 0.95, 1.3, westX + 5.56, 8.05, dz, 'windowWarm', { castShadow: false, solid: false });
    kit.gable(2.25, 0.9, 2.1, westX + 4.6, 8.76, dz, 'terracotta', { ry: Math.PI / 2, solid: false });
  }
  kit.cyl(0.45, 0.52, 4.8, -17.0, 10.4, 29.0, 'steel', { segs: 12, solid: false });
  kit.cyl(0.38, 0.42, 1.8, -17.0, 13.6, 29.0, 'copper', { segs: 12, solid: false });
  kit.cone(0.66, 0.48, -17.0, 14.7, 29.0, 'darkMetal', { segs: 12, solid: false });

  // Gunrock Pub & Craft Center doors and studio windows (east face at lx = -8.6)
  for (const dz of [15.0, 29.5]) {
    kit.box(0.16, 2.75, 2.6, westX + 6.37, 1.825, dz, 'espresso', { solid: false });
    kit.box(0.2, 2.45, 2.24, westX + 6.39, 1.8, dz, 'windowWarm', { castShadow: false, solid: false });
  }
  for (const wz of [11.2, 18.8, 25.0, 34.0]) {
    kit.box(0.16, 2.0, 2.25, westX + 6.37, 2.9, wz, 'espresso', { solid: false });
    kit.box(0.2, 1.72, 1.95, westX + 6.39, 2.9, wz, 'windowWarm', { castShadow: false, solid: false });
  }
  for (const wz of [14.0, 28.0]) {
    kit.box(0.16, 2.0, 2.25, westX - 6.37, 2.9, wz, 'espresso', { solid: false });
    kit.box(0.2, 1.72, 1.95, westX - 6.39, 2.9, wz, 'windowWarm', { castShadow: false, solid: false });
  }
  kit.box(2.5, 2.0, 0.16, westX, 2.9, 38.02, 'espresso', { solid: false });
  kit.box(2.2, 1.72, 0.2, westX, 2.9, 38.04, 'windowWarm', { castShadow: false, solid: false });

  // -------------------------------------------------------------------------
  // 3a. North Courtyard Section — THE GUNROCK Pub & Timber Pergola Patio
  //     lx in [-8.6 .. -1.2], lz in [+9.0 .. +21.0]
  //     wx in [-316.6 .. -309.2], wz in [356.0 .. 368.0]
  // -------------------------------------------------------------------------
  kit.box(7.4, 0.14, 12.0, -4.9, 0.07, 15.0, 'brick', { solid: false });

  for (const px of [-8.2, -1.5]) {
    for (const pz of [9.4, 15.0, 20.6]) {
      kit.box(0.42, 0.28, 0.42, px, 0.22, pz, 'concreteDark', { solid: false });
      kit.box(0.28, 3.35, 0.28, px, 1.98, pz, 'wood', { solid: true, collideH: 3.5 });
    }
  }
  kit.box(0.24, 0.28, 12.0, -8.2, 3.65, 15.0, 'espresso', { solid: false });
  kit.box(0.24, 0.28, 12.0, -1.5, 3.65, 15.0, 'espresso', { solid: false });
  for (const pz of [9.4, 15.0, 20.6]) {
    kit.box(7.0, 0.24, 0.24, -4.85, 3.65, pz, 'espresso', { solid: false });
  }
  for (const rz of [11.2, 13.1, 15.0, 16.9, 18.8]) {
    kit.box(7.2, 0.16, 0.14, -4.85, 3.85, rz, 'wood', { solid: false });
  }
  for (const rx of [-6.4, -3.3]) {
    kit.box(0.1, 0.1, 12.2, rx, 3.98, 15.0, 'woodLight', { solid: false });
  }

  // Festoon string-light cables & glowing Edison bulbs
  for (const sz of [11.8, 18.2]) {
    kit.box(6.7, 0.05, 0.05, -4.85, 3.5, sz, 'darkMetal', { solid: false });
    for (const bx of [-6.8, -4.85, -2.9]) {
      kit.sphere(0.11, bx, 3.34, sz, 'windowWarm', { segs: 8, castShadow: false, solid: false });
    }
  }

  // Barrel bistro tables, planter & heritage plaque
  for (const [bx, bz] of [[-6.0, 11.0], [-6.0, 17.6], [-3.2, 18.8]]) {
    kit.cyl(0.31, 0.35, 0.9, bx, 0.59, bz, 'wood', { segs: 14, solid: true, collideH: 1.15 });
    kit.cyl(0.54, 0.54, 0.07, bx, 1.07, bz, 'espresso', { segs: 16, solid: false });
    kit.cyl(0.07, 0.07, 0.16, bx - 0.12, 1.18, bz + 0.05, 'goldMetal', { segs: 8, solid: false });
  }
  kit.box(1.1, 0.45, 0.55, -5.0, 0.36, 20.2, 'pubGreen', { solid: false });
  kit.sphere(0.3, -5.25, 0.72, 20.2, 'canopyGreen', { segs: 8, solid: false });
  kit.sphere(0.28, -4.75, 0.7, 20.2, 'canopyGreen', { segs: 8, solid: false });

  kit.cyl(0.06, 0.08, 1.15, -3.0, 0.7, 20.3, 'darkMetal', { segs: 8, solid: true, collideH: 1.5 });
  kit.box(1.48, 0.64, 0.08, -3.0, 1.38, 20.3, 'bronze', { solid: false });

  kit.sign('THE GUNROCK', 'GASTROPUB • PATIO • EST. 1909', 4.4, 0.82, -1.35, 3.72, 15.0, {
    ry: Math.PI / 2,
    bg: '#1D4D3A',
    fg: '#FFBF00',
    subColor: '#F4EFE4',
    border: '#FFBF00',
    emissive: true,
    doubleSide: true,
  });
  kit.sign('1911 UNIVERSITY FARM SILO', 'HISTORIC DAIRY LANDMARK', 1.4, 0.56, -3.0, 1.38, 20.35, {
    bg: '#2B1D14',
    fg: '#FFBF00',
    subColor: '#F3EAD8',
    border: '#B87333',
    emissive: true,
    doubleSide: true,
  });

  // Dynamic swinging bronze 1911 Foundry Bell at (lx = -3.4, lz = +13.5)
  const bellX = -3.4;
  const bellZ = 13.5;
  kit.box(1.4, 0.44, 1.1, bellX, 0.36, bellZ, 'warmBrick', { solid: true, collideH: 3.0 });
  kit.box(1.5, 0.12, 1.2, bellX, 0.64, bellZ, 'stuccoTrim', { solid: false });

  for (const legX of [bellX - 0.55, bellX + 0.55]) {
    kit.box(0.16, 1.98, 0.16, legX, 1.66, bellZ + 0.22, 'wood', { rx: -0.22, solid: false });
    kit.box(0.16, 1.98, 0.16, legX, 1.66, bellZ - 0.22, 'wood', { rx: 0.22, solid: false });
    kit.box(0.24, 0.14, 0.24, legX, 2.58, bellZ, 'darkMetal', { solid: false });
  }
  kit.box(1.48, 0.2, 0.22, bellX, 2.66, bellZ, 'espresso', { solid: false });
  kit.cyl(0.05, 0.05, 1.24, bellX, 2.46, bellZ, 'darkMetal', { rz: Math.PI / 2, segs: 10, solid: false });

  const bellPivotY = 2.46;
  const bellParts = [
    { dy: -0.1, mesh: kit.box(0.5, 0.14, 0.2, bellX, bellPivotY - 0.1, bellZ, 'darkMetal', { dynamic: true, solid: false }) },
    { dy: -0.28, mesh: kit.sphere(0.22, bellX, bellPivotY - 0.28, bellZ, 'bronze', { segs: 12, dynamic: true, solid: false }) },
    { dy: -0.48, mesh: kit.cyl(0.21, 0.34, 0.4, bellX, bellPivotY - 0.48, bellZ, 'bronze', { segs: 16, dynamic: true, solid: false }) },
    { dy: -0.72, mesh: kit.cyl(0.34, 0.41, 0.14, bellX, bellPivotY - 0.72, bellZ, 'goldMetal', { segs: 16, dynamic: true, solid: false }) },
  ];
  const clapper = kit.sphere(0.09, bellX, bellPivotY - 0.8, bellZ, 'darkMetal', {
    segs: 8,
    dynamic: true,
    solid: false,
  });

  // Light #1: Warm Gunrock pergola lantern
  kit.light(0xffb85c, 1.8, 15, -4.85, 3.25, 15.0);

  // -------------------------------------------------------------------------
  // 3b. South Courtyard Section — UC DAVIS CRAFT CENTER East Arcade & Bike Racks
  //     Arcade at lx = -7.6, lz in [+22.0 .. +36.5]
  // -------------------------------------------------------------------------
  kit.box(2.0, 0.16, 15.0, -7.6, 0.08, 29.25, 'concreteDark', { solid: false });
  kit.box(2.2, 0.16, 15.2, -7.5, 3.65, 29.25, 'terracotta', { rz: -0.16, solid: false });
  kit.box(0.22, 0.22, 15.2, -6.55, 3.42, 29.25, 'espresso', { solid: false });
  for (const pz of [22.2, 25.7, 29.25, 32.8, 36.3]) {
    kit.box(0.38, 0.28, 0.38, -6.55, 0.22, pz, 'concreteDark', { solid: false });
    kit.box(0.24, 3.2, 0.24, -6.55, 1.94, pz, 'wood', { solid: true, collideH: 3.5 });
  }

  // 5 galvanized steel U-rack bike parking loops + parked geometric bikes at lx = -5.2, lz in [+25..+35]
  const bikeColors = /** @type {const} */ (['navy', 'gold', 'hotRed', 'teal', 'pubGreen']);
  const bikeZList = [25.0, 27.5, 30.0, 32.5, 35.0];
  for (let i = 0; i < bikeZList.length; i++) {
    const bz = bikeZList[i];
    kit.arch(0.76, 0.86, 0.08, 0.08, -5.2, 0, bz, 'steel', { ry: Math.PI / 2, solid: false });
    kit.cyl(0.3, 0.3, 0.06, -5.55, 0.3, bz, 'darkMetal', { rx: Math.PI / 2, segs: 12, solid: false });
    kit.cyl(0.3, 0.3, 0.06, -4.65, 0.3, bz, 'darkMetal', { rx: Math.PI / 2, segs: 12, solid: false });
    kit.box(0.92, 0.07, 0.06, -5.1, 0.62, bz, bikeColors[i], { rz: -0.15, solid: false });
    kit.box(0.06, 0.06, 0.42, -4.75, 0.86, bz, 'steel', { solid: false });
  }

  kit.sign('UC DAVIS CRAFT CENTER', 'CERAMICS • WOODSHOP • FLAMEWORKING', 5.2, 0.88, -6.37, 3.72, 29.25, {
    ry: Math.PI / 2,
    bg: '#022851',
    fg: '#FFBF00',
    subColor: '#F4EFE4',
    border: '#FFBF00',
    emissive: true,
    doubleSide: true,
  });

  // -------------------------------------------------------------------------
  // 4. Spokes Courtyard Umbrella Picnic Tables & Interaction (Flat y = 0.000m)
  //    lx in [+2.0 .. +14.0], lz = +10.5 (keeps SILO_CASINO, LORE_SPEAKEASY & SILO_FOOD_TRUCK clear)
  // -------------------------------------------------------------------------
  const picnicXList = [2.5, 6.5, 13.0];
  for (let i = 0; i < picnicXList.length; i++) {
    const tx = picnicXList[i];
    const tz = 10.5;
    kit.box(1.5, 0.1, 1.0, tx, 0.78, tz, 'wood', { solid: true, collideH: 0.9 });
    kit.box(1.45, 0.08, 0.32, tx, 0.46, tz - 0.52, 'woodLight', { solid: false });
    kit.box(1.45, 0.08, 0.32, tx, 0.46, tz + 0.52, 'woodLight', { solid: false });
    kit.box(0.95, 0.74, 1.05, tx, 0.37, tz, 'espresso', { solid: false });
    kit.cyl(0.045, 0.055, 2.55, tx, 1.32, tz, 'steel', { segs: 8, rz: 0.08, solid: false });
    kit.cone(1.3, 0.46, tx - 0.1, 2.62, tz, i % 2 === 0 ? 'navy' : 'gold', { segs: 8, rz: 0.08, solid: false });
    kit.sphere(0.08, tx - 0.12, 2.88, tz, 'goldMetal', { segs: 8, solid: false });
  }

  // Light #2: Spokes plaza warm lamp
  kit.light(0xffcf82, 1.7, 15, 9.0, 3.2, 10.8);

  // -------------------------------------------------------------------------
  // 4b. Hidden Prohibition Speakeasy Back Door (SW Back Alley at lx=-25, lz=6.32)
  // -------------------------------------------------------------------------
  kit.box(2.55, 2.95, 0.22, -25.0, 1.88, 6.42, 'warmBrick', { solid: false });
  kit.box(2.08, 2.55, 0.2, -25.0, 1.68, 6.46, 'espresso', { solid: false });
  kit.box(1.9, 2.38, 0.16, -25.0, 1.64, 6.5, 'darkMetal', { solid: false });
  // Iron hinge straps, peep-slit brass grille & weathered copper rain hood
  kit.box(0.75, 0.08, 0.18, -25.45, 2.25, 6.54, 'goldMetal', { solid: false });
  kit.box(0.75, 0.08, 0.18, -25.45, 1.05, 6.54, 'goldMetal', { solid: false });
  kit.box(0.46, 0.18, 0.18, -25.0, 2.15, 6.55, 'neonGold', { castShadow: false, solid: false });
  kit.cyl(0.06, 0.06, 0.14, -24.28, 1.5, 6.56, 'goldMetal', { rx: Math.PI / 2, segs: 10, solid: false });
  kit.box(2.75, 0.14, 0.65, -25.0, 3.22, 6.65, 'copper', { rx: 0.18, solid: false });
  // Vintage barrel & crates tucked beside the back door (visual props, walkable clear apron)
  kit.cyl(0.32, 0.36, 0.85, -26.75, 0.44, 6.72, 'wood', { segs: 12, solid: false });
  kit.cyl(0.37, 0.37, 0.08, -26.75, 0.68, 6.72, 'darkMetal', { segs: 12, solid: false });
  kit.cyl(0.37, 0.37, 0.08, -26.75, 0.2, 6.72, 'darkMetal', { segs: 12, solid: false });
  kit.sign('SPEAKEASY • 1909', 'KNOCK TWICE • ♠ 777 ♥', 2.2, 0.46, -25.0, 3.62, 6.52, {
    bg: '#160b0f',
    fg: '#FFBF00',
    subColor: '#FDE68A',
    border: '#B45309',
    emissive: true,
    doubleSide: true,
  });

  // -------------------------------------------------------------------------
  // 5. Interactions & Animation
  // -------------------------------------------------------------------------
  kit.interact({
    id: 'SILO_SPEAKEASY_HIDDEN_DOOR',
    lx: -25.0,
    ly: 0,
    lz: 7.75,
    radius: 3.2,
    holdDurationMs: 0,
    cooldownMs: 800,
    effect: 'ELEVATOR',
    dismountOnTeleport: true,
    teleportWorld: { x: -1850.0, y: 0.16, z: 1858.0, yaw: 0 },
    label: 'Press E · Enter Hidden Silo Speakeasy Door 🃏🎰',
    title: '🕵️ SILO SUB-BASEMENT SPEAKEASY',
    subtitle: 'Secret Underground Casino & Card Room',
    toast: '🕵️ Slipped through the hidden back door into the Silo Sub-Basement Speakeasy!',
    tone: 'gold',
  });

  kit.interact({
    id: 'SILO_FOUNDRY_BELL',
    lx: -2.6,
    lz: 13.5,
    radius: 3.8,
    holdDurationMs: 0,
    effect: 'BELL',
    label: 'Press E: Ring the 1911 Silo Noon Bell',
    title: '🔔 1911 SILO BELL RUNG!',
    subtitle: 'Historic University Farm Dairy Silo • Est. 1911',
    toast: '🔔 Clang! The historic 1911 University Farm Silo bell echoes across The Silo!',
    tone: 'gold',
  });

  kit.interact({
    id: 'SILO_SPOKES_GRILL',
    lx: 9.0,
    lz: 11.2,
    radius: 3.6,
    holdDurationMs: 0,
    effect: 'CAFFEINE',
    label: "Press E: Grab Spokes Waffle Fries & Peet's Iced Latte",
    title: "🍟 SPOKES & PEET'S COMBO!",
    subtitle: 'UC Davis Silo Student Union Courtyard',
    toast: "☕ Iced latte & Spokes waffle fries from The Silo (+caffeine sprint)!",
    tone: 'gold',
    surgeSpeed: 9,
    surgeSeconds: 7,
  });

  let vaneAngle = 0;
  let bellPhase = 0;

  kit.animate((s) => {
    const dt = Math.min(Math.max(Number(s.dt) || 0, 0), 0.1);
    const boost = Math.max(0, Number(s.activeBoost) || 0);
    const boostClamped = Math.min(boost, 1);

    const vaneSpeed = 0.85 + Math.min(boost, 3) * 2.2;
    const bellFreq = 1.9 + boostClamped * 4.3;

    if (dt > 0) {
      vaneAngle += dt * vaneSpeed;
      bellPhase += dt * bellFreq;
    } else {
      vaneAngle = s.time * vaneSpeed;
      bellPhase = s.time * bellFreq;
    }

    // Spin Aggie Gold weathervane atop West Twin Silo (15.85, -9.4)
    const cosV = Math.cos(vaneAngle);
    const sinV = Math.sin(vaneAngle);
    vaneSpire.setRot(0, vaneAngle, 0);
    vaneBar.setRot(0, vaneAngle, 0);
    vaneArrow.setPos(vaneX + vaneOffset * cosV, vanePivotY, vaneZ - vaneOffset * sinV);
    vaneArrow.setRot(0, vaneAngle, -Math.PI / 2);
    vaneTail.setPos(vaneX - vaneOffset * cosV, vanePivotY + 0.07, vaneZ + vaneOffset * sinV);
    vaneTail.setRot(0, vaneAngle, 0);

    // Swing the 1911 bronze Foundry Bell (faster & wider during activeBoost)
    const bellAmp = 0.06 + boostClamped * 0.42;
    const bellTheta = Math.sin(bellPhase) * bellAmp;
    const cosB = Math.cos(bellTheta);
    const sinB = Math.sin(bellTheta);
    for (const part of bellParts) {
      part.mesh.setPos(bellX, bellPivotY + part.dy * cosB, bellZ + part.dy * sinB);
      part.mesh.setRot(bellTheta, 0, 0);
    }

    const clapperTheta = bellTheta * 1.28 + Math.sin(bellPhase * 1.5) * 0.05 * boostClamped;
    clapper.setPos(
      bellX,
      bellPivotY - 0.8 * Math.cos(clapperTheta),
      bellZ - 0.8 * Math.sin(clapperTheta),
    );
    clapper.setRot(clapperTheta, 0, 0);
  });
}
