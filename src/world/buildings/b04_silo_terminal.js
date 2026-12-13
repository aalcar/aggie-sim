/**
 * Historic 1909–1911 UC Davis Silo Terminal & Student Union Complex (campusId 207):
 *  - Wing 1: Main E-W 1909 Dairy Barn Hall (Spokes Grill, Silo Market & Peet's Coffee),
 *    2-story central hay-loft cross-gable pediment, Dutch gambrel roof, dormers & verandas
 *  - Iconic Twin 1909 Cream-White Cylindrical Dairy Silos with steel tension hoops,
 *    elevated timber grain headhouse, silage chute & dynamic Aggie Gold weathervane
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
  origin: Object.freeze({ x: -308.0, z: 334.0, yaw: 0 }),
  detailRadius: 260,
  architecturalStyle: '1909–1911 University Farm Gambrel Dairy Barn, Twin Silos & Student Union',
  references: Object.freeze([
    'https://localwiki.org/davis/The_Silo',
    'https://campusmap.ucdavis.edu/',
  ]),
});

/**
 * Builds the connected L-shaped 1909–1911 UC Davis Silo complex on flat y = 0.000m ground,
 * keeping GTFS Unitrans routes, the Speakeasy pit/ramp, and Shah's Truck clear.
 *
 * @param {import('./types.js').BuildingKit} kit
 */
export function build(kit) {
  // -------------------------------------------------------------------------
  // 1. Wing 1 — Main E-W 1909 Dairy Barn Hall (lx = +2.0, lz = -3.0, 50m x 12m)
  // -------------------------------------------------------------------------
  const barnX = 2.0;
  const barnZ = -3.0;

  kit.box(50.3, 0.45, 12.3, barnX, 0.225, barnZ, 'concreteDark', { solid: false });
  kit.box(50.0, 6.0, 12.0, barnX, 3.0, barnZ, 'stucco', { solid: true, collideH: 6.2 });
  kit.box(50.16, 1.3, 12.16, barnX, 1.1, barnZ, 'woodLight', { solid: false });
  kit.box(50.22, 0.14, 12.22, barnX, 1.8, barnZ, 'espresso', { solid: false });
  kit.box(50.22, 0.32, 12.22, barnX, 5.84, barnZ, 'espresso', { solid: false });

  // Vertical board-and-batten pilasters along north (lz = -9.04) & south (lz = +3.04) facades
  for (const px of [-22.5, -16.5, -10.5, -4.5, 8.5, 14.5, 20.5, 26.5]) {
    kit.box(0.28, 5.4, 0.16, px, 3.15, barnZ - 6.02, 'espresso', { solid: false });
    kit.box(0.28, 5.4, 0.16, px, 3.15, barnZ + 6.02, 'espresso', { solid: false });
  }
  for (const px of [-2.5, 6.5]) {
    kit.box(0.32, 5.4, 0.2, px, 3.15, barnZ - 6.04, 'white', { solid: false });
    kit.box(0.32, 5.4, 0.2, px, 3.15, barnZ + 6.04, 'white', { solid: false });
  }

  // Double glazed timber entrance doors (North: -15, +2, +10; South: -6, +2, +14; East: +27.02)
  for (const [dx, dz, dir] of [
    [-15.0, barnZ - 6.02, -1],
    [2.0, barnZ - 6.42, -1],
    [10.0, barnZ - 6.02, -1],
    [-6.0, barnZ + 6.02, 1],
    [2.0, barnZ + 6.42, 1],
    [14.0, barnZ + 6.02, 1],
  ]) {
    kit.box(2.6, 2.75, 0.16, dx, 1.825, dz, 'espresso', { solid: false });
    kit.box(2.24, 2.45, 0.2, dx, 1.8, dz + dir * 0.02, 'windowWarm', { castShadow: false, solid: false });
    if (dx === 2.0) {
      kit.box(0.12, 2.48, 0.24, dx, 1.8, dz + dir * 0.03, 'espresso', { solid: false });
    }
  }
  kit.box(0.16, 2.75, 2.6, 27.02, 1.825, barnZ, 'espresso', { solid: false });
  kit.box(0.2, 2.45, 2.24, 27.04, 1.8, barnZ, 'windowWarm', { castShadow: false, solid: false });

  // Multi-pane shopfront windows along north, south & east facades
  for (const wx of [-20.0, -8.0, 14.0, 19.5]) {
    kit.box(2.3, 2.0, 0.16, wx, 2.9, barnZ - 6.02, 'espresso', { solid: false });
    kit.box(2.0, 1.72, 0.2, wx, 2.9, barnZ - 6.04, 'windowWarm', { castShadow: false, solid: false });
  }
  for (const wx of [-8.8, 9.5, 19.5, 24.0]) {
    kit.box(2.3, 2.0, 0.16, wx, 2.9, barnZ + 6.02, 'espresso', { solid: false });
    kit.box(2.0, 1.72, 0.2, wx, 2.9, barnZ + 6.04, 'windowWarm', { castShadow: false, solid: false });
  }
  for (const wz of [-6.0, 0.0]) {
    kit.box(0.16, 2.0, 2.2, 27.02, 2.9, wz, 'espresso', { solid: false });
    kit.box(0.2, 1.72, 1.9, 27.04, 2.9, wz, 'windowWarm', { castShadow: false, solid: false });
  }

  // Central 2-story Cross-Gable Hay-Loft Pediment (lx = +2.0, w = 9.0, d = 12.8)
  kit.box(9.2, 0.45, 13.0, barnX, 0.225, barnZ, 'concreteDark', { solid: false });
  kit.box(9.0, 8.6, 12.8, barnX, 4.3, barnZ, 'stucco', { solid: false });
  kit.gable(9.2, 2.8, 12.9, barnX, 8.6, barnZ, 'stucco', { solid: false });
  kit.box(5.6, 0.26, 13.5, barnX - 2.35, 10.0, barnZ, 'terracotta', { rz: 0.547, solid: false });
  kit.box(5.6, 0.26, 13.5, barnX + 2.35, 10.0, barnZ, 'terracotta', { rz: -0.547, solid: false });
  kit.box(0.32, 0.28, 13.7, barnX, 11.45, barnZ, 'espresso', { solid: false });

  // Upper hay-loft double doors & projecting espresso hay-pulley hoist beams (ly = 9.6)
  for (const dir of [-1, 1]) {
    const hz = barnZ + dir * 6.42;
    kit.box(2.4, 2.3, 0.16, barnX, 7.1, hz, 'espresso', { solid: false });
    kit.box(2.1, 2.05, 0.18, barnX, 7.1, hz + dir * 0.02, 'wood', { solid: false });
    kit.box(2.1, 0.55, 0.18, barnX, 8.65, hz + dir * 0.02, 'windowWarm', { castShadow: false, solid: false });
    kit.box(0.28, 0.28, 1.8, barnX, 9.6, barnZ + dir * 7.1, 'espresso', { solid: false });
    kit.cyl(0.18, 0.18, 0.12, barnX, 9.25, barnZ + dir * 7.8, 'darkMetal', { rz: Math.PI / 2, segs: 10, solid: false });
  }

  // Full-length Dutch Gambrel Roof: lower mansard (rx = ±0.88) & upper pitched (rx = ±0.36)
  kit.box(50.8, 0.28, 4.15, barnX, 7.3, barnZ - 5.075, 'terracotta', { rx: -0.88, solid: false });
  kit.box(50.8, 0.28, 4.15, barnX, 7.3, barnZ + 5.075, 'terracotta', { rx: 0.88, solid: false });
  kit.box(50.8, 0.28, 4.15, barnX, 9.565, barnZ - 1.9, 'terracotta', { rx: -0.36, solid: false });
  kit.box(50.8, 0.28, 4.15, barnX, 9.565, barnZ + 1.9, 'terracotta', { rx: 0.36, solid: false });
  kit.box(51.0, 0.28, 0.34, barnX, 10.35, barnZ, 'espresso', { solid: false });
  kit.box(50.9, 0.2, 0.24, barnX, 8.85, barnZ - 3.8, 'espresso', { solid: false });
  kit.box(50.9, 0.2, 0.24, barnX, 8.85, barnZ + 3.8, 'espresso', { solid: false });

  // End gambrel infills at West (-22.95) & East (+26.95)
  for (const gx of [-22.95, 26.95]) {
    kit.box(0.3, 2.85, 7.6, gx, 7.425, barnZ, 'stucco', { solid: false });
    kit.gable(7.6, 1.43, 0.3, gx, 8.85, barnZ, 'stucco', { ry: Math.PI / 2, solid: false });
  }

  // Central louvered ridge cupola
  kit.box(2.4, 0.8, 2.4, barnX, 11.65, barnZ, 'stuccoTrim', { solid: false });
  kit.box(2.0, 0.85, 2.0, barnX, 12.45, barnZ, 'espresso', { solid: false });
  kit.cone(1.85, 1.15, barnX, 13.42, barnZ, 'terracotta', { segs: 4, ry: Math.PI / 4, solid: false });
  kit.cyl(0.05, 0.08, 0.8, barnX, 14.3, barnZ, 'goldMetal', { segs: 8, solid: false });

  // 6 gabled clerestory dormers (3 north, 3 south)
  for (const dx of [-16.0, -8.0, 11.5]) {
    for (const dir of [-1, 1]) {
      const dz = barnZ + dir * 4.5;
      kit.box(2.0, 1.45, 1.9, dx, 7.75, dz, 'stucco', { solid: false });
      kit.box(1.3, 0.95, 0.2, dx, 7.75, dz + dir * 0.96, 'windowWarm', { castShadow: false, solid: false });
      kit.gable(2.25, 0.9, 2.1, dx, 8.46, dz, 'terracotta', { solid: false });
    }
  }

  // Covered North Terminal Veranda (lx = -3.0, w = 34.0, lz = -9.9)
  kit.box(34.2, 0.16, 2.2, -3.0, 3.65, -9.9, 'terracotta', { rx: -0.18, solid: false });
  kit.box(34.2, 0.22, 0.22, -3.0, 3.4, -10.85, 'espresso', { solid: false });
  for (const px of [-19.5, -13.0, -6.5, 0.0, 6.5, 13.5]) {
    kit.box(0.38, 0.28, 0.38, px, 0.14, -10.85, 'concreteDark', { solid: false });
    kit.box(0.24, 3.2, 0.24, px, 1.88, -10.85, 'wood', { solid: true, collideH: 3.4 });
  }

  // Covered South Courtyard Dining Veranda (lx = -1.0, w = 18.5, lz = +3.9)
  kit.box(18.6, 0.16, 2.2, -1.0, 3.65, 3.9, 'terracotta', { rx: 0.18, solid: false });
  kit.box(18.6, 0.22, 0.22, -1.0, 3.4, 4.1, 'espresso', { solid: false });
  for (const px of [-9.8, -3.0, 2.0, 7.8]) {
    kit.box(0.38, 0.28, 0.38, px, 0.14, 4.1, 'concreteDark', { solid: false });
    kit.box(0.24, 3.2, 0.24, px, 1.88, 4.1, 'wood', { solid: true, collideH: 3.4 });
  }

  // Main Barn & Dining Veranda Signs
  const unionSignOpts = {
    bg: '#022851',
    fg: '#FFBF00',
    subColor: '#F4EFE4',
    border: '#FFBF00',
    emissive: true,
    doubleSide: true,
  };
  kit.sign('THE SILO • EST. 1909', 'UNIVERSITY FARM STUDENT UNION', 6.4, 1.05, barnX, 5.15, barnZ - 6.48, {
    ...unionSignOpts,
    ry: Math.PI,
  });
  kit.sign('THE SILO • EST. 1909', 'UNIVERSITY FARM STUDENT UNION', 6.4, 1.05, barnX, 5.15, barnZ + 6.48, {
    ...unionSignOpts,
    ry: 0,
  });
  kit.sign('SPOKES GRILL', 'BURGERS • WAFFLE FRIES • SHAKES', 4.4, 0.78, -5.5, 3.95, 4.55, {
    ...unionSignOpts,
    bg: '#7A1215',
    ry: 0,
  });
  kit.sign("SILO MARKET & PEET'S", 'COFFEE • ESPRESSO • GRAB & GO', 4.6, 0.78, 3.8, 3.95, 4.55, {
    ...unionSignOpts,
    bg: '#1D4D3A',
    ry: 0,
  });

  // -------------------------------------------------------------------------
  // 2. Iconic Twin 1909 Cream-White Cylindrical Dairy Silos (Attached to NE Barn)
  // -------------------------------------------------------------------------
  const twinSilos = [
    { x: 17.5, z: -11.6, r: 3.4, h: 18.4, hoops: [2.6, 5.8, 9.0, 12.2, 15.2] },
    { x: 24.8, z: -11.6, r: 3.1, h: 16.8, hoops: [2.4, 5.2, 8.0, 10.8, 13.6] },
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
  kit.box(4.8, 2.2, 3.8, 21.15, 13.4, -10.2, 'wood', { solid: false });
  kit.box(5.0, 0.2, 4.0, 21.15, 14.6, -10.2, 'terracotta', { solid: false });
  kit.box(1.4, 0.9, 0.18, 21.15, 13.4, -12.12, 'windowWarm', { castShadow: false, solid: false });

  kit.box(1.15, 12.6, 1.35, 21.15, 6.9, -11.6, 'wood', { solid: true, collideH: 13.0 });
  for (const slatY of [3.4, 6.8, 10.2]) {
    kit.box(1.26, 0.16, 1.46, 21.15, slatY, -11.6, 'espresso', { solid: false });
  }
  kit.box(1.36, 0.22, 1.56, 21.15, 13.3, -11.6, 'terracotta', { solid: false });

  kit.box(1.25, 0.35, 1.45, 21.15, 0.175, -11.6, 'concreteDark', { solid: false });
  kit.box(1.0, 1.0, 1.15, 21.15, 0.85, -11.6, 'steel', { solid: false });
  kit.box(1.12, 0.2, 1.25, 21.15, 1.38, -11.6, 'darkMetal', { solid: false });

  // Dynamic Aggie Gold weathervane atop the taller West Twin Silo (17.5, -11.6)
  const vaneX = 17.5;
  const vaneZ = -11.6;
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
  //    Socketed cleanly into Wing 1 at lz = +3.0 (lx = -16.75, lz = +22.0)
  // -------------------------------------------------------------------------
  const westX = -16.75;
  const westZ = 22.0;

  kit.box(12.8, 0.45, 38.3, westX, 0.225, westZ, 'concreteDark', { solid: false });
  kit.box(12.5, 6.0, 38.0, westX, 3.0, westZ, 'stucco', { solid: true, collideH: 6.2 });
  kit.box(12.66, 1.3, 38.16, westX, 1.1, westZ, 'woodLight', { solid: false });
  kit.box(12.72, 0.14, 38.22, westX, 1.8, westZ, 'espresso', { solid: false });
  kit.box(12.72, 0.32, 38.22, westX, 5.84, westZ, 'espresso', { solid: false });

  for (const pz of [5.0, 12.0, 19.5, 27.5, 36.0]) {
    kit.box(0.16, 5.4, 0.28, westX - 6.27, 3.15, pz, 'espresso', { solid: false });
    kit.box(0.16, 5.4, 0.28, westX + 6.27, 3.15, pz, 'espresso', { solid: false });
  }

  // Intersecting N-S Dutch Gambrel Terracotta Roof (rz = ±0.88 / ±0.36) meeting Wing 1 ridge
  kit.box(4.15, 0.28, 44.6, westX - 5.2, 7.3, 19.2, 'terracotta', { rz: 0.88, solid: false });
  kit.box(4.15, 0.28, 44.6, westX + 5.2, 7.3, 19.2, 'terracotta', { rz: -0.88, solid: false });
  kit.box(4.25, 0.28, 44.6, westX - 1.98, 9.565, 19.2, 'terracotta', { rz: 0.36, solid: false });
  kit.box(4.25, 0.28, 44.6, westX + 1.98, 9.565, 19.2, 'terracotta', { rz: -0.36, solid: false });
  kit.box(0.34, 0.28, 44.8, westX, 10.35, 19.2, 'espresso', { solid: false });
  kit.box(0.24, 0.2, 44.7, westX - 3.9, 8.85, 19.2, 'espresso', { solid: false });
  kit.box(0.24, 0.2, 44.7, westX + 3.9, 8.85, 19.2, 'espresso', { solid: false });

  // South gambrel end wall infill
  kit.box(7.8, 2.85, 0.3, westX, 7.425, 40.95, 'stucco', { solid: false });
  kit.gable(7.8, 1.43, 0.3, westX, 8.85, 40.95, 'stucco', { solid: false });

  // East-facing studio dormers & ceramics kiln flue chimney
  for (const dz of [13.0, 31.0]) {
    kit.box(1.9, 1.45, 2.0, westX + 4.6, 7.75, dz, 'stucco', { solid: false });
    kit.box(0.2, 0.95, 1.3, westX + 5.56, 7.75, dz, 'windowWarm', { castShadow: false, solid: false });
    kit.gable(2.25, 0.9, 2.1, westX + 4.6, 8.46, dz, 'terracotta', { ry: Math.PI / 2, solid: false });
  }
  kit.cyl(0.45, 0.52, 4.8, -18.8, 10.2, 32.0, 'steel', { segs: 12, solid: false });
  kit.cyl(0.38, 0.42, 1.8, -18.8, 13.4, 32.0, 'copper', { segs: 12, solid: false });
  kit.cone(0.66, 0.48, -18.8, 14.5, 32.0, 'darkMetal', { segs: 12, solid: false });

  // Gunrock Pub & Craft Center doors and studio windows
  for (const dz of [12.5, 31.0]) {
    kit.box(0.16, 2.75, 2.6, westX + 6.27, 1.825, dz, 'espresso', { solid: false });
    kit.box(0.2, 2.45, 2.24, westX + 6.29, 1.8, dz, 'windowWarm', { castShadow: false, solid: false });
  }
  for (const wz of [8.0, 17.0, 25.0, 36.5]) {
    kit.box(0.16, 2.0, 2.25, westX + 6.27, 2.9, wz, 'espresso', { solid: false });
    kit.box(0.2, 1.72, 1.95, westX + 6.29, 2.9, wz, 'windowWarm', { castShadow: false, solid: false });
  }
  for (const wz of [12.0, 29.0]) {
    kit.box(0.16, 2.0, 2.25, westX - 6.27, 2.9, wz, 'espresso', { solid: false });
    kit.box(0.2, 1.72, 1.95, westX - 6.29, 2.9, wz, 'windowWarm', { castShadow: false, solid: false });
  }
  kit.box(2.5, 2.0, 0.16, westX, 2.9, 41.02, 'espresso', { solid: false });
  kit.box(2.2, 1.72, 0.2, westX, 2.9, 41.04, 'windowWarm', { castShadow: false, solid: false });

  // -------------------------------------------------------------------------
  // 3a. North Courtyard Section — THE GUNROCK Pub & Timber Pergola Patio
  //     lx in [-10.5 .. -3.8], lz in [+6.0 .. +18.5]
  // -------------------------------------------------------------------------
  kit.box(6.8, 0.14, 12.6, -7.15, 0.07, 12.25, 'brick', { solid: false });

  for (const px of [-10.2, -3.9]) {
    for (const pz of [6.2, 12.25, 18.3]) {
      kit.box(0.42, 0.28, 0.42, px, 0.22, pz, 'concreteDark', { solid: false });
      kit.box(0.28, 3.35, 0.28, px, 1.98, pz, 'wood', { solid: true, collideH: 3.5 });
    }
  }
  kit.box(0.24, 0.28, 12.6, -10.2, 3.65, 12.25, 'espresso', { solid: false });
  kit.box(0.24, 0.28, 12.6, -3.9, 3.65, 12.25, 'espresso', { solid: false });
  for (const pz of [6.2, 12.25, 18.3]) {
    kit.box(6.6, 0.24, 0.24, -7.05, 3.65, pz, 'espresso', { solid: false });
  }
  for (const rz of [8.2, 10.2, 12.25, 14.3, 16.3]) {
    kit.box(6.9, 0.16, 0.14, -7.05, 3.85, rz, 'wood', { solid: false });
  }
  for (const rx of [-8.4, -5.7]) {
    kit.box(0.1, 0.1, 12.8, rx, 3.98, 12.25, 'woodLight', { solid: false });
  }

  // Festoon string-light cables & glowing Edison bulbs
  for (const sz of [9.0, 15.5]) {
    kit.box(6.2, 0.05, 0.05, -7.05, 3.5, sz, 'darkMetal', { solid: false });
    for (const bx of [-8.8, -7.05, -5.3]) {
      kit.sphere(0.11, bx, 3.34, sz, 'windowWarm', { segs: 8, castShadow: false, solid: false });
    }
  }

  // Barrel bistro tables, planter & heritage plaque
  for (const [bx, bz] of [[-8.0, 8.2], [-8.0, 15.0], [-5.4, 16.4]]) {
    kit.cyl(0.31, 0.35, 0.9, bx, 0.59, bz, 'wood', { segs: 14, solid: true, collideH: 1.15 });
    kit.cyl(0.54, 0.54, 0.07, bx, 1.07, bz, 'espresso', { segs: 16, solid: false });
    kit.cyl(0.07, 0.07, 0.16, bx - 0.12, 1.18, bz + 0.05, 'goldMetal', { segs: 8, solid: false });
  }
  kit.box(1.1, 0.45, 0.55, -7.2, 0.36, 17.8, 'pubGreen', { solid: false });
  kit.sphere(0.3, -7.45, 0.72, 17.8, 'canopyGreen', { segs: 8, solid: false });
  kit.sphere(0.28, -6.95, 0.7, 17.8, 'canopyGreen', { segs: 8, solid: false });

  kit.cyl(0.06, 0.08, 1.15, -5.2, 0.7, 18.0, 'darkMetal', { segs: 8, solid: true, collideH: 1.5 });
  kit.box(1.48, 0.64, 0.08, -5.2, 1.38, 18.0, 'bronze', { solid: false });

  kit.sign('THE GUNROCK', 'GASTROPUB • PATIO • EST. 1909', 4.4, 0.82, -3.74, 3.72, 12.25, {
    ry: Math.PI / 2,
    bg: '#1D4D3A',
    fg: '#FFBF00',
    subColor: '#F4EFE4',
    border: '#FFBF00',
    emissive: true,
    doubleSide: true,
  });
  kit.sign('1911 UNIVERSITY FARM SILO', 'HISTORIC DAIRY LANDMARK', 1.4, 0.56, -5.2, 1.38, 18.05, {
    bg: '#2B1D14',
    fg: '#FFBF00',
    subColor: '#F3EAD8',
    border: '#B87333',
    emissive: true,
    doubleSide: true,
  });

  // Dynamic swinging bronze 1911 Foundry Bell at (lx = -5.4, lz = +10.5)
  const bellX = -5.4;
  const bellZ = 10.5;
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
  kit.light(0xffb85c, 1.8, 15, -7.05, 3.25, 12.25);

  // -------------------------------------------------------------------------
  // 3b. South Courtyard Section — UC DAVIS CRAFT CENTER & Bike Racks
  // -------------------------------------------------------------------------
  kit.box(2.4, 0.16, 17.4, -9.5, 0.08, 31.0, 'concreteDark', { solid: false });
  kit.box(2.6, 0.16, 17.6, -9.4, 3.65, 31.0, 'terracotta', { rz: -0.16, solid: false });
  kit.box(0.22, 0.22, 17.6, -8.35, 3.42, 31.0, 'espresso', { solid: false });
  for (const pz of [22.8, 26.9, 31.0, 35.1, 39.2]) {
    kit.box(0.38, 0.28, 0.38, -8.4, 0.22, pz, 'concreteDark', { solid: false });
    kit.box(0.24, 3.2, 0.24, -8.4, 1.94, pz, 'wood', { solid: true, collideH: 3.5 });
  }

  // 5 galvanized steel U-rack bike parking loops + parked geometric bikes at lx = -7.2
  const bikeColors = /** @type {const} */ (['navy', 'gold', 'hotRed', 'teal', 'pubGreen']);
  const bikeZList = [25.0, 28.0, 31.0, 34.0, 37.0];
  for (let i = 0; i < bikeZList.length; i++) {
    const bz = bikeZList[i];
    kit.arch(0.76, 0.86, 0.08, 0.08, -7.2, 0, bz, 'steel', { ry: Math.PI / 2, solid: false });
    kit.cyl(0.3, 0.3, 0.06, -7.55, 0.3, bz, 'darkMetal', { rx: Math.PI / 2, segs: 12, solid: false });
    kit.cyl(0.3, 0.3, 0.06, -6.65, 0.3, bz, 'darkMetal', { rx: Math.PI / 2, segs: 12, solid: false });
    kit.box(0.92, 0.07, 0.06, -7.1, 0.62, bz, bikeColors[i], { rz: -0.15, solid: false });
    kit.box(0.06, 0.06, 0.42, -6.75, 0.86, bz, 'steel', { solid: false });
  }

  kit.sign('UC DAVIS CRAFT CENTER', 'CERAMICS • WOODSHOP • FLAMEWORKING', 5.2, 0.88, -8.22, 3.72, 31.0, {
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
  // -------------------------------------------------------------------------
  const picnicXList = [-5.5, -0.5, 4.5];
  for (let i = 0; i < picnicXList.length; i++) {
    const tx = picnicXList[i];
    const tz = 4.8;
    kit.box(1.5, 0.1, 1.0, tx, 0.78, tz, 'wood', { solid: true, collideH: 0.9 });
    kit.box(1.45, 0.08, 0.32, tx, 0.46, tz - 0.52, 'woodLight', { solid: false });
    kit.box(1.45, 0.08, 0.32, tx, 0.46, tz + 0.52, 'woodLight', { solid: false });
    kit.box(0.95, 0.74, 1.05, tx, 0.37, tz, 'espresso', { solid: false });
    kit.cyl(0.045, 0.055, 2.55, tx, 1.32, tz, 'steel', { segs: 8, rz: 0.08, solid: false });
    kit.cone(1.3, 0.46, tx - 0.1, 2.62, tz, i % 2 === 0 ? 'navy' : 'gold', { segs: 8, rz: 0.08, solid: false });
    kit.sphere(0.08, tx - 0.12, 2.88, tz, 'goldMetal', { segs: 8, solid: false });
  }

  // Light #2: Spokes plaza warm lamp
  kit.light(0xffcf82, 1.7, 15, 1.5, 3.2, 5.2);

  // -------------------------------------------------------------------------
  // 5. Interactions & Animation
  // -------------------------------------------------------------------------
  kit.interact({
    id: 'SILO_FOUNDRY_BELL',
    lx: -4.6,
    lz: 10.5,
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
    lx: 1.5,
    lz: 5.2,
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

    // Spin Aggie Gold weathervane atop West Twin Silo (17.5, -11.6)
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
