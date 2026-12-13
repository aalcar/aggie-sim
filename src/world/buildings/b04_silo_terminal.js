/**
 * Historic 1909–1911 UC Davis Silo Complex:
 *  - East 1911 Dairy Silo tower steel tension hoops, timber grain chute, & Aggie Gold weathervane
 *  - Historic 1909 North Gambrel Dairy Barn (Spokes Grill, Silo Market & Peet's)
 *  - Iconic Twin Historic 1909 Cylindrical Dairy Silos + elevated grain bridge
 *  - Historic West Barn Wing (UC Davis Craft Center) + bike racks & parked bicycles
 *  - Expanded Gunrock Gastro-Pub Patio + swinging 1911 Foundry Bell
 *  - East Silo Food-Truck Courtyard (Star Ginger truck, cedar picnic tables, patio umbrellas)
 *
 * Pure BuildingKit module — zero `'three'` imports.
 */

export const META = Object.freeze({
  id: 'B04_SILO_TERMINAL',
  slug: 'b04_silo_terminal',
  name: 'Historic 1909–1911 Silo, Craft Center & Food-Truck Courtyard',
  district: 'SILO_ENGINEERING',
  campusId: 207,
  origin: Object.freeze({ x: -287.05, z: 355.22, yaw: 0 }),
  detailRadius: 260,
  architecturalStyle: '1909–1911 University Farm Gambrel Dairy Barn, Twin Silos & Craft Center',
  references: Object.freeze([
    'https://localwiki.org/davis/The_Silo',
    'https://campusmap.ucdavis.edu/',
  ]),
});

/**
 * Builds the 360-degree 1909–1911 UC Davis Silo complex around the Speakeasy pit,
 * keeping Unitrans routes (lz >= -26.0), Speakeasy pit/ramp, and pedestrian breezeways clear.
 *
 * @param {import('./types.js').BuildingKit} kit
 */
export function build(kit) {
  // -------------------------------------------------------------------------
  // 1. Historic 1911 East Dairy Silo Tower Enhancements at (lx = 18, lz = -16)
  // -------------------------------------------------------------------------
  const towerX = 18;
  const towerZ = -16;

  // Galvanized steel tension hoops wrapping the cylindrical shaft
  const hoopHeights = [3.2, 7.2, 11.2, 15.2];
  for (const ly of hoopHeights) {
    kit.ring(5.25, 5.55, towerX, ly, towerZ, 'steel', { rx: -Math.PI / 2, segs: 24, solid: false });
    kit.box(0.24, 0.22, 0.36, towerX + 5.42, ly, towerZ, 'darkMetal', { solid: false });
    kit.box(0.36, 0.22, 0.24, towerX, ly, towerZ + 5.42, 'darkMetal', { solid: false });
    kit.box(0.36, 0.22, 0.24, towerX, ly, towerZ - 5.42, 'darkMetal', { solid: false });
  }

  // Vertical timber grain chute along the west flank (lx = 12.6, lz = -16)
  const chuteX = 12.6;
  kit.box(1.05, 15.8, 1.48, chuteX, 8.4, towerZ, 'wood', { solid: false });
  kit.box(0.14, 15.9, 1.56, chuteX - 0.48, 8.4, towerZ, 'woodLight', { solid: false });
  kit.box(0.14, 15.9, 1.56, chuteX + 0.48, 8.4, towerZ, 'woodLight', { solid: false });
  for (const slatY of [2.2, 4.4, 6.6, 8.8, 11.0, 13.2, 15.2]) {
    kit.box(1.16, 0.16, 1.58, chuteX, slatY, towerZ, 'espresso', { solid: false });
  }
  kit.box(1.35, 0.45, 1.72, chuteX + 0.12, 16.45, towerZ, 'wood', { rz: 0.22, solid: false });
  kit.box(1.42, 0.14, 1.82, chuteX + 0.12, 16.68, towerZ, 'terracotta', { rz: 0.22, solid: false });
  kit.box(0.95, 1.25, 1.05, chuteX - 0.35, 1.15, towerZ, 'steel', { rz: 0.35, solid: false });
  kit.box(1.02, 0.14, 1.12, chuteX - 0.56, 0.58, towerZ, 'darkMetal', { rz: 0.35, solid: false });

  // Aggie Gold weathervane spire atop ly = 21.6 at (18, -16)
  kit.cyl(0.24, 0.44, 0.55, towerX, 21.48, towerZ, 'copper', { segs: 16, solid: false });
  kit.cyl(0.06, 0.08, 2.0, towerX, 22.55, towerZ, 'goldMetal', { segs: 10, solid: false });
  kit.box(1.5, 0.06, 0.06, towerX, 22.35, towerZ, 'darkMetal', { solid: false });
  kit.box(0.06, 0.06, 1.5, towerX, 22.35, towerZ, 'darkMetal', { solid: false });

  const vanePivotY = 23.15;
  const vaneOffset = 0.88;
  const vaneSpire = kit.cone(0.18, 0.65, towerX, 21.6 + 2.05, towerZ, 'gold', {
    segs: 12,
    dynamic: true,
    solid: false,
  });
  const vaneBar = kit.box(1.9, 0.08, 0.08, towerX, vanePivotY, towerZ, 'goldMetal', {
    dynamic: true,
    solid: false,
  });
  const vaneArrow = kit.cone(0.16, 0.42, towerX + vaneOffset, vanePivotY, towerZ, 'gold', {
    segs: 8,
    rz: -Math.PI / 2,
    dynamic: true,
    solid: false,
  });
  const vaneTail = kit.box(0.42, 0.38, 0.05, towerX - vaneOffset, vanePivotY + 0.08, towerZ, 'gold', {
    dynamic: true,
    solid: false,
  });

  // -------------------------------------------------------------------------
  // 2. Historic 1909 North Gambrel Dairy Barn (Spokes Grill & Silo Market)
  //    Centered at (lx = -18.5, lz = -19.6), keeping all parts at lz >= -26.0
  // -------------------------------------------------------------------------
  const barnX = -18.5;
  const barnZ = -19.6;

  kit.box(23.9, 0.45, 10.7, barnX, 0.225, barnZ, 'concreteDark', { solid: false });
  kit.box(23.6, 5.6, 10.4, barnX, 2.8, barnZ, 'stucco', { solid: true, collideH: 6.0 });
  kit.box(23.8, 0.3, 10.6, barnX, 1.35, barnZ, 'woodLight', { solid: false });
  kit.box(23.9, 0.35, 10.65, barnX, 5.48, barnZ, 'espresso', { solid: false });

  // Vertical trim pilasters along north (-24.84) & south (-14.36) facades
  for (const px of [-29.9, -24.5, -18.5, -12.5, -7.1]) {
    kit.box(0.32, 5.5, 0.16, px, 2.78, barnZ - 5.22, 'espresso', { solid: false });
    kit.box(0.32, 5.5, 0.16, px, 2.78, barnZ + 5.22, 'espresso', { solid: false });
  }

  // Double entrance doors on both north & south faces (Spokes Grill & Silo Market)
  for (const dx of [-24.0, -13.0]) {
    for (const dir of [-1, 1]) {
      const dz = barnZ + dir * 5.22;
      kit.box(2.5, 2.65, 0.16, dx, 1.45, dz, 'espresso', { solid: false });
      kit.box(2.15, 2.38, 0.2, dx, 1.4, dz + dir * 0.02, 'windowWarm', { castShadow: false, solid: false });
    }
  }

  // Warm glowing shopfront windows on north, south & west walls
  for (const wx of [-27.2, -21.2, -15.8, -9.8]) {
    for (const dir of [-1, 1]) {
      const wz = barnZ + dir * 5.22;
      kit.box(2.15, 1.9, 0.16, wx, 2.55, wz, 'espresso', { solid: false });
      kit.box(1.88, 1.62, 0.2, wx, 2.55, wz + dir * 0.02, 'windowWarm', { castShadow: false, solid: false });
    }
  }
  for (const wz of [-21.6, -17.6]) {
    kit.box(0.16, 1.9, 2.15, barnX - 11.82, 2.55, wz, 'espresso', { solid: false });
    kit.box(0.2, 1.62, 1.88, barnX - 11.84, 2.55, wz, 'windowWarm', { castShadow: false, solid: false });
  }

  // Dutch Gambrel Roof: lower steep mansard (rx = ±0.88) & upper pitched terracotta (rx = ±0.36)
  kit.box(24.4, 0.28, 3.5, barnX, 6.76, barnZ - 4.36, 'terracotta', { rx: -0.88, solid: false });
  kit.box(24.4, 0.28, 3.5, barnX, 6.76, barnZ + 4.36, 'terracotta', { rx: 0.88, solid: false });
  kit.box(24.4, 0.28, 3.6, barnX, 8.69, barnZ - 1.64, 'terracotta', { rx: -0.36, solid: false });
  kit.box(24.4, 0.28, 3.6, barnX, 8.69, barnZ + 1.64, 'terracotta', { rx: 0.36, solid: false });
  kit.box(24.6, 0.26, 0.34, barnX, 9.38, barnZ, 'espresso', { solid: false });
  kit.box(24.5, 0.2, 0.24, barnX, 8.07, barnZ - 3.28, 'espresso', { solid: false });
  kit.box(24.5, 0.2, 0.24, barnX, 8.07, barnZ + 3.28, 'espresso', { solid: false });

  // Gambrel east/west end infills
  for (const gx of [-30.25, -6.85]) {
    kit.box(0.3, 2.45, 6.56, gx, 6.82, barnZ, 'stucco', { solid: false });
    kit.gable(6.6, 1.32, 0.3, gx, 8.05, barnZ, 'stucco', { ry: Math.PI / 2, solid: false });
  }

  // Central timber ridge cupola
  kit.box(2.2, 0.9, 2.2, barnX, 9.75, barnZ, 'stuccoTrim', { solid: false });
  kit.box(1.85, 0.7, 1.85, barnX, 10.55, barnZ, 'espresso', { solid: false });
  kit.cone(1.65, 1.0, barnX, 11.4, barnZ, 'terracotta', { segs: 4, ry: Math.PI / 4, solid: false });

  // 4 gabled clerestory dormers (2 north, 2 south)
  for (const dx of [-23.5, -13.5]) {
    for (const dir of [-1, 1]) {
      const dz = barnZ + dir * 3.85;
      kit.box(1.9, 1.35, 1.7, dx, 7.2, dz, 'stucco', { solid: false });
      kit.box(1.15, 0.85, 0.18, dx, 7.2, dz + dir * 0.86, 'windowWarm', { castShadow: false, solid: false });
      kit.gable(2.1, 0.85, 1.85, dx, 7.86, dz, 'terracotta', { solid: false });
    }
  }

  // Covered north (lz = -25.1) & south (lz = -14.1) timber dining verandas
  for (const [vz, rSign] of [[-25.1, -1], [-14.1, 1]]) {
    kit.box(21.6, 0.16, 1.65, barnX, 3.55, vz, 'terracotta', { rx: rSign * 0.18, solid: false });
    kit.box(21.6, 0.2, 0.2, barnX, 3.35, vz + rSign * 0.55, 'espresso', { solid: false });
    for (const px of [-28.5, -23.5, -18.5, -13.5, -8.5]) {
      kit.box(0.22, 3.3, 0.22, px, 1.65, vz + rSign * 0.55, 'wood', { solid: false });
    }
  }

  // Crisp signs on both north & south barn facades
  const barnSignOpts = {
    bg: '#022851',
    fg: '#FFBF00',
    subColor: '#F4EFE4',
    border: '#FFBF00',
    emissive: true,
    doubleSide: true,
  };
  for (const [sz, ry] of [[barnZ - 5.34, Math.PI], [barnZ + 5.34, 0]]) {
    kit.sign('THE SILO • EST. 1909', 'UNIVERSITY FARM DAIRY BARN', 5.2, 0.92, barnX, 4.65, sz, {
      ...barnSignOpts,
      ry,
    });
    kit.sign('SPOKES GRILL', 'BURGERS • WAFFLE FRIES • SHAKES', 3.6, 0.72, -24.0, 3.85, sz, {
      ...barnSignOpts,
      bg: '#7A1215',
      ry,
    });
    kit.sign("SILO MARKET & PEET'S", 'COFFEE • ESPRESSO • GRAB & GO', 3.8, 0.72, -13.0, 3.85, sz, {
      ...barnSignOpts,
      bg: '#1D4D3A',
      ry,
    });
  }

  // -------------------------------------------------------------------------
  // 3. Iconic Twin Historic 1909 Cylindrical Dairy Silos at (-5.2, -22.2) & (1.0, -22.2)
  // -------------------------------------------------------------------------
  const twinSilos = [
    { x: -5.2, z: -22.2, r: 2.95, h: 15.6 },
    { x: 1.0, z: -22.2, r: 2.65, h: 14.2 },
  ];
  for (const s of twinSilos) {
    kit.cyl(s.r + 0.25, s.r + 0.35, 1.2, s.x, 0.6, s.z, 'concreteDark', { segs: 16, solid: false });
    kit.cyl(s.r, s.r + 0.1, s.h - 1.2, s.x, 1.2 + (s.h - 1.2) * 0.5, s.z, 'stucco', {
      segs: 16,
      solid: true,
      collideH: s.h,
    });
    kit.cyl(s.r + 0.15, s.r + 0.1, 0.7, s.x, s.h + 0.1, s.z, 'brick', { segs: 16, solid: false });

    const twinHoops = [3.0, 6.4, 9.8, 13.0];
    for (const hy of twinHoops) {
      kit.ring(s.r + 0.04, s.r + 0.2, s.x, hy, s.z, 'steel', { rx: -Math.PI / 2, segs: 20, solid: false });
      kit.box(0.24, 0.18, 0.22, s.x, hy, s.z + s.r + 0.16, 'darkMetal', { solid: false });
    }

    kit.cone(s.r + 0.3, 2.8, s.x, s.h + 1.85, s.z, 'terracotta', { segs: 16, solid: false });
    kit.cyl(0.7, 0.78, 0.52, s.x, s.h + 3.25, s.z, 'woodLight', { segs: 12, solid: false });
    kit.cone(0.92, 0.55, s.x, s.h + 3.72, s.z, 'terracotta', { segs: 12, solid: false });

    // North & South high lookout windows
    for (const dir of [-1, 1]) {
      const wy = s.h - 2.4;
      const wz = s.z + dir * (s.r + 0.04);
      kit.box(0.76, 1.25, 0.16, s.x, wy, wz, 'espresso', { solid: false });
      kit.box(0.54, 1.0, 0.2, s.x, wy, wz + dir * 0.02, 'windowWarm', { castShadow: false, solid: false });
    }
  }

  // Shared vertical timber grain chute & elevated timber grain bridge at y = 12.6m
  kit.box(1.0, 12.4, 1.1, -2.0, 6.8, -22.2, 'wood', { solid: false });
  for (const slatY of [3.2, 6.4, 9.6]) {
    kit.box(1.1, 0.16, 1.2, -2.0, slatY, -22.2, 'espresso', { solid: false });
  }
  kit.box(1.2, 0.2, 1.3, -2.0, 13.08, -22.2, 'terracotta', { rz: 0.18, solid: false });
  kit.box(6.2, 0.25, 1.1, -2.1, 12.6, -22.2, 'wood', { solid: false });
  kit.box(6.2, 0.75, 0.1, -2.1, 13.05, -21.7, 'espresso', { solid: false });
  kit.box(6.2, 0.75, 0.1, -2.1, 13.05, -22.7, 'espresso', { solid: false });

  // -------------------------------------------------------------------------
  // 4. Historic West Barn Wing — UC Davis Craft Center (lx = -35.8, lz = +5.2)
  // -------------------------------------------------------------------------
  const craftX = -35.8;
  const craftZ = 5.2;

  kit.box(11.5, 0.44, 28.3, craftX, 0.22, craftZ, 'concreteDark', { solid: false });
  kit.box(11.2, 5.2, 28.0, craftX, 2.6, craftZ, 'stucco', { solid: true, collideH: 5.5 });
  kit.box(11.36, 0.28, 28.18, craftX, 1.25, craftZ, 'woodLight', { solid: false });
  kit.box(11.4, 0.32, 28.22, craftX, 5.08, craftZ, 'espresso', { solid: false });

  for (const lz of [-7.5, 0.5, 9.5, 17.8]) {
    kit.box(0.16, 5.1, 0.32, craftX - 5.62, 2.55, lz, 'espresso', { solid: false });
    kit.box(0.16, 5.1, 0.32, craftX + 5.62, 2.55, lz, 'espresso', { solid: false });
  }

  // N-S Dutch Gambrel Terracotta Roof (rz = ±0.85 lower / ±0.35 upper)
  kit.box(3.4, 0.26, 28.6, craftX - 4.63, 6.32, craftZ, 'terracotta', { rz: 0.85, solid: false });
  kit.box(3.4, 0.26, 28.6, craftX + 4.63, 6.32, craftZ, 'terracotta', { rz: -0.85, solid: false });
  kit.box(3.8, 0.26, 28.6, craftX - 1.76, 8.24, craftZ, 'terracotta', { rz: 0.35, solid: false });
  kit.box(3.8, 0.26, 28.6, craftX + 1.76, 8.24, craftZ, 'terracotta', { rz: -0.35, solid: false });
  kit.box(0.34, 0.26, 28.8, craftX, 8.95, craftZ, 'espresso', { solid: false });

  for (const lz of [-8.7, 19.1]) {
    kit.box(7.0, 2.4, 0.28, craftX, 6.4, lz, 'stucco', { solid: false });
    kit.gable(7.0, 1.3, 0.28, craftX, 7.6, lz, 'stucco', { solid: false });
  }

  // Copper/steel kiln flue chimney
  kit.cyl(0.42, 0.48, 5.2, -37.2, 8.8, 11.5, 'steel', { segs: 12, solid: false });
  kit.cyl(0.36, 0.4, 1.8, -37.2, 12.1, 11.5, 'copper', { segs: 12, solid: false });
  kit.cone(0.62, 0.45, -37.2, 13.2, 11.5, 'darkMetal', { segs: 12, solid: false });

  // East-facing covered timber arcade porch (lx = -29.0)
  kit.box(2.5, 0.16, 25.6, -29.0, 3.65, craftZ, 'terracotta', { rz: -0.16, solid: false });
  kit.box(0.2, 0.22, 25.6, -27.9, 3.42, craftZ, 'espresso', { solid: false });
  for (const pz of [-7.0, -2.0, 3.0, 8.0, 13.0, 17.5]) {
    kit.box(0.22, 3.4, 0.22, -27.95, 1.7, pz, 'wood', { solid: true, collideH: 3.4 });
  }

  // Warm craft studio windows & double entrance doors along east & south walls
  for (const wz of [-4.5, -0.5, 7.0, 11.5, 15.5]) {
    kit.box(0.16, 1.95, 2.2, -30.16, 2.45, wz, 'espresso', { solid: false });
    kit.box(0.2, 1.65, 1.92, -30.14, 2.45, wz, 'windowWarm', { castShadow: false, solid: false });
  }
  kit.box(0.16, 2.55, 2.45, -30.16, 1.38, 3.0, 'espresso', { solid: false });
  kit.box(0.2, 2.28, 2.1, -30.14, 1.34, 3.0, 'windowWarm', { castShadow: false, solid: false });
  kit.box(2.4, 1.95, 0.16, craftX, 2.45, 19.24, 'espresso', { solid: false });
  kit.box(2.12, 1.65, 0.2, craftX, 2.45, 19.26, 'windowWarm', { castShadow: false, solid: false });

  // Galvanized steel U-rack bike parking loops + 4 parked stylized campus bicycles
  const bikeColors = /** @type {const} */ (['navy', 'gold', 'hotRed', 'teal']);
  const bikeZList = [-1.5, 0.2, 1.9, 3.6];
  for (let i = 0; i < bikeZList.length; i++) {
    const bz = bikeZList[i];
    kit.arch(0.76, 0.86, 0.08, 0.08, -26.8, 0, bz, 'steel', { ry: Math.PI / 2, solid: false });
    kit.cyl(0.3, 0.3, 0.06, -26.05, 0.3, bz, 'darkMetal', { rx: Math.PI / 2, segs: 12, solid: false });
    kit.cyl(0.3, 0.3, 0.06, -26.95, 0.3, bz, 'darkMetal', { rx: Math.PI / 2, segs: 12, solid: false });
    kit.box(0.92, 0.07, 0.06, -26.5, 0.62, bz, bikeColors[i], { rz: -0.15, solid: false });
    kit.box(0.06, 0.06, 0.42, -26.15, 0.86, bz, 'steel', { solid: false });
  }

  kit.sign('UC DAVIS CRAFT CENTER', 'CERAMICS • WOODSHOP • FLAMEWORKING', 4.8, 0.88, -27.76, 3.72, 5.2, {
    ry: Math.PI / 2,
    bg: '#022851',
    fg: '#FFBF00',
    subColor: '#F4EFE4',
    border: '#FFBF00',
    emissive: true,
    doubleSide: true,
  });
  kit.sign('UC DAVIS CRAFT CENTER', 'STUDENT UNION STUDIO WING', 4.4, 0.84, craftX, 4.5, -8.92, {
    ry: Math.PI,
    bg: '#2B1B12',
    fg: '#FFBF00',
    subColor: '#F4EFE4',
    border: '#FFBF00',
    emissive: true,
    doubleSide: true,
  });

  // -------------------------------------------------------------------------
  // 5. Expanded Gunrock Gastro-Pub Patio & 1911 Foundry Bell Cradle
  //    Strictly inside lx in [8.8 .. 18.8], lz in [-9.5 .. -5.0]
  // -------------------------------------------------------------------------
  kit.box(4.1, 0.16, 3.9, 10.9, 0.08, -7.5, 'brick', { solid: false });
  kit.box(5.4, 0.16, 3.8, 15.6, 0.08, -7.4, 'brick', { solid: false });

  const postCorners = [
    [9.0, -9.3],
    [12.8, -9.3],
    [9.0, -5.7],
    [12.8, -5.7],
    [18.2, -9.1],
    [18.2, -5.7],
  ];
  for (const [px, pz] of postCorners) {
    kit.box(0.36, 0.24, 0.36, px, 0.28, pz, 'concreteDark', { solid: false });
    kit.box(0.26, 3.4, 0.26, px, 1.88, pz, 'wood', { solid: true, collideH: 3.5 });
  }

  kit.box(4.08, 0.26, 0.22, 10.9, 3.55, -9.3, 'espresso', { solid: false });
  kit.box(4.08, 0.26, 0.22, 10.9, 3.55, -5.7, 'espresso', { solid: false });
  kit.box(0.22, 0.24, 3.84, 9.0, 3.55, -7.5, 'espresso', { solid: false });
  kit.box(0.22, 0.24, 3.84, 12.8, 3.55, -7.5, 'espresso', { solid: false });

  for (const rx of [9.1, 9.7, 10.3, 10.9, 11.5, 12.1, 12.7]) {
    kit.box(0.14, 0.2, 3.92, rx, 3.74, -7.5, 'wood', { solid: false });
  }
  for (const pz of [-9.1, -8.3, -7.5, -6.7, -5.9]) {
    kit.box(4.04, 0.09, 0.09, 10.9, 3.88, pz, 'woodLight', { solid: false });
  }

  // Festoon string-light cables & glowing Edison bulbs over east Gunrock patio
  kit.box(5.6, 0.05, 0.05, 15.5, 3.48, -9.1, 'darkMetal', { solid: false });
  kit.box(5.6, 0.05, 0.05, 15.5, 3.48, -5.7, 'darkMetal', { solid: false });
  for (const [bx, bz] of [[13.8, -9.1], [15.6, -9.1], [17.4, -9.1], [14.5, -5.7], [16.9, -5.7]]) {
    kit.sphere(0.11, bx, 3.32, bz, 'windowWarm', { segs: 8, castShadow: false, solid: false });
  }

  // Brick Foundry Bell Plinth at (lx = 10.1, lz = -6.5)
  const bellX = 10.1;
  const bellZ = -6.5;
  kit.box(1.5, 0.44, 1.1, bellX, 0.38, bellZ, 'warmBrick', { solid: true, collideH: 3.0 });
  kit.box(1.6, 0.12, 1.2, bellX, 0.66, bellZ, 'stuccoTrim', { solid: false });

  for (const legX of [9.45, 10.75]) {
    kit.box(0.16, 1.98, 0.16, legX, 1.66, bellZ + 0.22, 'wood', { rx: -0.22, solid: false });
    kit.box(0.16, 1.98, 0.16, legX, 1.66, bellZ - 0.22, 'wood', { rx: 0.22, solid: false });
    kit.box(0.14, 0.14, 0.88, legX, 1.22, bellZ, 'espresso', { solid: false });
    kit.box(0.24, 0.14, 0.24, legX, 2.58, bellZ, 'darkMetal', { solid: false });
  }
  kit.box(1.62, 0.2, 0.22, bellX, 2.66, bellZ, 'espresso', { solid: false });
  kit.cyl(0.05, 0.05, 1.38, bellX, 2.46, bellZ, 'darkMetal', {
    rz: Math.PI / 2,
    segs: 10,
    solid: false,
  });

  // Dynamic swinging bronze 1911 Foundry Bell suspended from pivot (bellX, 2.46, bellZ)
  const bellPivotY = 2.46;
  const bellParts = [
    { dy: -0.1, mesh: kit.box(0.52, 0.14, 0.2, bellX, bellPivotY - 0.1, bellZ, 'darkMetal', { dynamic: true, solid: false }) },
    { dy: -0.28, mesh: kit.sphere(0.22, bellX, bellPivotY - 0.28, bellZ, 'bronze', { segs: 12, dynamic: true, solid: false }) },
    { dy: -0.48, mesh: kit.cyl(0.21, 0.34, 0.4, bellX, bellPivotY - 0.48, bellZ, 'bronze', { segs: 16, dynamic: true, solid: false }) },
    { dy: -0.72, mesh: kit.cyl(0.34, 0.41, 0.14, bellX, bellPivotY - 0.72, bellZ, 'goldMetal', { segs: 16, dynamic: true, solid: false }) },
  ];
  const clapper = kit.sphere(0.09, bellX, bellPivotY - 0.8, bellZ, 'darkMetal', {
    segs: 8,
    dynamic: true,
    solid: false,
  });

  // Gunrock Pub patio cedar bench, 3 barrel bistro tables, planter & chalkboard menu
  kit.box(1.55, 0.12, 0.52, 11.65, 0.56, -8.85, 'woodLight', { solid: true, collideH: 0.9 });
  kit.box(0.14, 0.4, 0.46, 11.05, 0.36, -8.85, 'darkMetal', { solid: false });
  kit.box(0.14, 0.4, 0.46, 12.25, 0.36, -8.85, 'darkMetal', { solid: false });

  for (const [bx, bz] of [[12.0, -7.3], [14.8, -7.9], [17.0, -6.9]]) {
    kit.cyl(0.31, 0.35, 0.9, bx, 0.61, bz, 'wood', { segs: 14, solid: true, collideH: 1.15 });
    kit.cyl(0.36, 0.36, 0.06, bx, 0.38, bz, 'darkMetal', { segs: 14, solid: false });
    kit.cyl(0.54, 0.54, 0.07, bx, 1.09, bz, 'espresso', { segs: 16, solid: false });
    kit.cyl(0.07, 0.07, 0.16, bx - 0.12, 1.2, bz + 0.05, 'goldMetal', { segs: 8, solid: false });
  }

  kit.box(0.55, 0.45, 1.1, 12.45, 0.38, -8.35, 'pubGreen', { solid: false });
  kit.sphere(0.32, 12.45, 0.72, -8.15, 'canopyGreen', { segs: 8, solid: false });
  kit.sphere(0.28, 12.45, 0.7, -8.58, 'canopyGreen', { segs: 8, solid: false });

  // Gunrock chalkboard menu stand (non-solid)
  kit.box(0.84, 1.08, 0.08, 13.7, 0.6, -5.66, 'espresso', { rx: -0.18, solid: false });
  kit.box(0.84, 1.08, 0.08, 13.7, 0.6, -5.96, 'espresso', { rx: 0.18, solid: false });
  kit.sign('GUNROCK PUB', 'CRAFT POURS • BURGERS • FRIES', 0.76, 0.74, 13.7, 0.68, -5.6, {
    bg: '#1C2229',
    fg: '#FFBF00',
    subColor: '#F4EFE4',
    border: '#C99700',
    emissive: false,
    doubleSide: true,
  });

  // Heritage plaque sign ('1911 UNIVERSITY FARM SILO' / 'HISTORIC DAIRY LANDMARK')
  kit.cyl(0.06, 0.08, 1.15, 11.55, 0.68, -5.92, 'darkMetal', { segs: 8, solid: true, collideH: 1.5 });
  kit.box(1.48, 0.64, 0.08, 11.55, 1.35, -5.92, 'bronze', { solid: false });
  kit.sign(
    '1911 UNIVERSITY FARM SILO',
    'HISTORIC DAIRY LANDMARK',
    1.4,
    0.56,
    11.55,
    1.35,
    -5.87,
    {
      bg: '#2B1D14',
      fg: '#FFBF00',
      subColor: '#F3EAD8',
      border: '#B87333',
      emissive: true,
      doubleSide: true,
    },
  );

  // Gunrock Pub Patio timber fascia banner
  kit.sign(
    'THE GUNROCK PUB',
    'SILO TIMBER PATIO • EST. 1911',
    2.6,
    0.5,
    10.9,
    3.58,
    -5.56,
    {
      bg: '#1D4D3A',
      fg: '#FFBF00',
      subColor: '#F3EAD8',
      border: '#FFBF00',
      emissive: true,
      doubleSide: true,
    },
  );

  // Overhead warm lantern fixture + Light #1
  kit.cyl(0.03, 0.03, 0.45, 10.9, 3.45, -7.2, 'darkMetal', { segs: 6, solid: false });
  kit.box(0.26, 0.34, 0.26, 10.9, 3.15, -7.2, 'windowWarm', { castShadow: false, solid: false });
  kit.light(0xffb85c, 1.8, 14, 10.9, 3.15, -7.2);

  // -------------------------------------------------------------------------
  // 6. East Silo Food-Truck Courtyard (lx in [15.5 .. 25.5], lz in [6.0 .. 16.0])
  // -------------------------------------------------------------------------
  kit.box(10.2, 0.1, 10.4, 20.5, 0.05, 11.2, 'brick', { solid: false });

  // Second UC Davis Silo food truck ("STAR GINGER • SILO ASIAN GRILL") at (22.2, 11.2)
  const trX = 22.2;
  const trZ = 11.2;
  for (const wx of [trX - 1.15, trX + 1.15]) {
    for (const wz of [trZ - 1.85, trZ + 1.85]) {
      kit.cyl(0.42, 0.42, 0.24, wx, 0.42, wz, 'darkMetal', { rz: Math.PI / 2, segs: 10, solid: false });
      kit.cyl(0.2, 0.2, 0.27, wx, 0.42, wz, 'steel', { rz: Math.PI / 2, segs: 8, solid: false });
    }
  }
  kit.box(2.45, 2.55, 5.4, trX, 1.75, trZ, 'hotRed', { solid: true, collideH: 3.2 });
  kit.box(2.49, 0.38, 5.44, trX, 1.02, trZ, 'gold', { solid: false });
  kit.box(2.5, 0.16, 5.46, trX, 0.78, trZ, 'white', { solid: false });
  // Front cab facing north (-Z)
  kit.box(2.25, 2.15, 1.5, trX, 1.52, 7.75, 'white', { solid: true, collideH: 2.8 });
  kit.box(1.85, 0.85, 0.14, trX, 1.98, 6.99, 'windowWarm', { castShadow: false, solid: false });
  kit.box(0.38, 0.24, 0.14, trX - 0.72, 0.96, 6.98, 'neonGold', { castShadow: false, solid: false });
  kit.box(0.38, 0.24, 0.14, trX + 0.72, 0.96, 6.98, 'neonGold', { castShadow: false, solid: false });
  kit.box(1.05, 0.34, 1.25, trX, 3.2, 11.6, 'steel', { solid: false });

  // West-facing glowing serving window & stainless counter at lx = 20.9
  kit.box(0.16, 1.05, 3.0, 20.98, 1.98, trZ, 'windowWarm', { castShadow: false, solid: false });
  kit.box(0.56, 0.14, 3.2, 20.76, 1.4, trZ, 'steel', { solid: false });
  for (let i = 0; i < 5; i++) {
    kit.box(1.12, 0.08, 0.62, 20.55, 2.66, trZ - 1.24 + i * 0.62, i % 2 === 0 ? 'gold' : 'hotRed', {
      rz: 0.35,
      solid: false,
    });
  }
  kit.sign('STAR GINGER', 'SILO ASIAN GRILL • THAI ICED TEA', 3.6, 0.82, 20.92, 3.42, trZ, {
    ry: -Math.PI / 2,
    bg: '#7A1215',
    fg: '#FFBF00',
    subColor: '#FFF5E1',
    border: '#FFBF00',
    emissive: true,
    doubleSide: true,
  });

  // 3 cedar picnic tables with tilted Aggie Navy & Gold canvas patio umbrellas
  const tableZList = [7.8, 11.2, 14.6];
  for (let i = 0; i < tableZList.length; i++) {
    const tz = tableZList[i];
    kit.box(1.2, 0.1, 1.8, 17.2, 0.78, tz, 'wood', { solid: true, collideH: 0.9 });
    kit.box(0.38, 0.08, 1.75, 16.48, 0.46, tz, 'woodLight', { solid: false });
    kit.box(0.38, 0.08, 1.75, 17.92, 0.46, tz, 'woodLight', { solid: false });
    kit.box(1.35, 0.72, 0.92, 17.2, 0.38, tz, 'espresso', { solid: false });
    kit.cyl(0.045, 0.055, 2.55, 17.2, 1.32, tz, 'steel', { segs: 8, rz: 0.08, solid: false });
    kit.cone(1.35, 0.48, 17.1, 2.62, tz, i % 2 === 0 ? 'navy' : 'gold', { segs: 8, rz: 0.08, solid: false });
    kit.sphere(0.09, 17.08, 2.9, tz, 'goldMetal', { segs: 8, solid: false });
  }

  // Light #2 (food-truck courtyard warm lamp)
  kit.light(0xffcf82, 1.7, 15, 20.2, 3.2, 11.2);

  // -------------------------------------------------------------------------
  // 7. Interactions & Animation
  // -------------------------------------------------------------------------
  kit.interact({
    id: 'SILO_FOUNDRY_BELL',
    lx: 9.5,
    lz: -5.5,
    radius: 3.8,
    holdDurationMs: 0,
    effect: 'BELL',
    label: 'Press E: Ring the 1911 Silo Noon Bell',
    title: '🔔 1911 SILO BELL RUNG!',
    subtitle: 'Historic University Farm Dairy Silo • Est. 1911',
    toast: '🔔 Clang! The historic 1911 University Farm Silo bell echoes across Bike Circle!',
    tone: 'gold',
  });

  kit.interact({
    id: 'SILO_SPOKES_FOOD_TRUCK',
    lx: 19.2,
    lz: 11.2,
    radius: 3.6,
    holdDurationMs: 0,
    effect: 'CAFFEINE',
    label: 'Press E: Grab Spokes Waffle Fries & Thai Iced Tea',
    title: '🍟 SPOKES & STAR GINGER COMBO!',
    subtitle: 'UC Davis Silo Food-Truck Courtyard',
    toast: '🧋 Sweet Thai Iced Tea & waffle fries from the Silo Courtyard (+caffeine sprint)!',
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

    // Spin Aggie Gold weathervane spire atop (18, -16)
    const cosV = Math.cos(vaneAngle);
    const sinV = Math.sin(vaneAngle);
    vaneSpire.setRot(0, vaneAngle, 0);
    vaneBar.setRot(0, vaneAngle, 0);
    vaneArrow.setPos(towerX + vaneOffset * cosV, vanePivotY, towerZ - vaneOffset * sinV);
    vaneArrow.setRot(0, vaneAngle, -Math.PI / 2);
    vaneTail.setPos(towerX - vaneOffset * cosV, vanePivotY + 0.08, towerZ + vaneOffset * sinV);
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
