/**
 * Historic 1911 University Farm Dairy Silo enhancements and Gunrock Pub
 * timber trellis patio + 1911 Foundry Bell cradle.
 *
 * Pure BuildingKit module — zero `'three'` imports.
 */

export const META = Object.freeze({
  id: 'B04_SILO_TERMINAL',
  slug: 'b04_silo_terminal',
  name: 'Historic 1911 Silo & Gunrock Pub Patio',
  district: 'SILO_ENGINEERING',
  campusId: 207,
  origin: Object.freeze({ x: -287.05, z: 355.22, yaw: 0 }),
  detailRadius: 260,
  architecturalStyle: '1911 Historic Dairy Silo & Timber Student Union',
  references: Object.freeze([
    'https://localwiki.org/davis/The_Silo',
    'https://campusmap.ucdavis.edu/',
  ]),
});

/**
 * Builds the 1911 Dairy Silo tower steel tension hoops, timber grain chute,
 * spinning Aggie Gold weathervane, and the Gunrock Pub timber trellis pavilion
 * with its swinging 1911 Foundry Bell.
 *
 * @param {import('./types.js').BuildingKit} kit
 */
export function build(kit) {
  // -------------------------------------------------------------------------
  // 1. Historic 1911 Dairy Silo Tower Enhancements at (lx = 18, lz = -16)
  // -------------------------------------------------------------------------
  const towerX = 18;
  const towerZ = -16;

  // Galvanized steel tension hoops wrapping the cylindrical brick/stucco shaft
  const hoopHeights = [3.2, 7.2, 11.2, 15.2];
  for (const ly of hoopHeights) {
    kit.ring(5.25, 5.55, towerX, ly, towerZ, 'steel', { rx: -Math.PI / 2, segs: 24, solid: false });
    // Tension turnbuckle lugs at cardinal points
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
  // Sloped timber chute roof hood connecting into the silo eave
  kit.box(1.35, 0.45, 1.72, chuteX + 0.12, 16.45, towerZ, 'wood', { rz: 0.22, solid: false });
  kit.box(1.42, 0.14, 1.82, chuteX + 0.12, 16.68, towerZ, 'terracotta', { rz: 0.22, solid: false });
  // Lower galvanized grain hopper discharge spout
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
  // 2. Gunrock Pub Timber Trellis Pavilion & 1911 Foundry Bell Cradle
  //    Strictly inside lx in [8.8 .. 13.0], lz in [-9.5 .. -5.5]
  // -------------------------------------------------------------------------
  // Low brick & flagstone patio pad
  kit.box(4.1, 0.16, 3.9, 10.9, 0.08, -7.5, 'brick', { solid: false });

  // Four corner heavy cedar posts + dark concrete plinth shoes
  const postCorners = [
    [9.0, -9.3],
    [12.8, -9.3],
    [9.0, -5.7],
    [12.8, -5.7],
  ];
  for (const [px, pz] of postCorners) {
    kit.box(0.36, 0.24, 0.36, px, 0.28, pz, 'concreteDark', { solid: false });
    kit.box(0.26, 3.4, 0.26, px, 1.88, pz, 'wood', { solid: true, collideH: 3.5 });
  }

  // Timber perimeter headers & Gunrock pergola rafters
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

  // Brick Foundry Bell Plinth at (lx = 10.1, lz = -6.5) — clear of posts and open to (9.5, -5.5)
  const bellX = 10.1;
  const bellZ = -6.5;
  kit.box(1.5, 0.44, 1.1, bellX, 0.38, bellZ, 'warmBrick', { solid: true, collideH: 3.0 });
  kit.box(1.6, 0.12, 1.2, bellX, 0.66, bellZ, 'stuccoTrim', { solid: false });

  // Heavy cedar A-frame bell yoke legs straddling the bell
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

  // Gunrock Pub patio cedar bench, barrel bistro table, and planters (east half)
  kit.box(1.55, 0.12, 0.52, 11.65, 0.56, -8.85, 'woodLight', { solid: true, collideH: 0.9 });
  kit.box(0.14, 0.4, 0.46, 11.05, 0.36, -8.85, 'darkMetal', { solid: false });
  kit.box(0.14, 0.4, 0.46, 12.25, 0.36, -8.85, 'darkMetal', { solid: false });

  kit.cyl(0.31, 0.35, 0.9, 12.0, 0.61, -7.3, 'wood', { segs: 14, solid: true, collideH: 1.15 });
  kit.cyl(0.36, 0.36, 0.06, 12.0, 0.38, -7.3, 'darkMetal', { segs: 14, solid: false });
  kit.cyl(0.36, 0.36, 0.06, 12.0, 0.84, -7.3, 'darkMetal', { segs: 14, solid: false });
  kit.cyl(0.54, 0.54, 0.07, 12.0, 1.09, -7.3, 'espresso', { segs: 16, solid: false });
  kit.cyl(0.07, 0.07, 0.16, 11.86, 1.2, -7.25, 'goldMetal', { segs: 8, solid: false });
  kit.cyl(0.07, 0.07, 0.16, 12.14, 1.2, -7.36, 'goldMetal', { segs: 8, solid: false });

  // Planter box with campus greenery along east flank
  kit.box(0.55, 0.45, 1.1, 12.45, 0.38, -8.35, 'pubGreen', { solid: false });
  kit.sphere(0.32, 12.45, 0.72, -8.15, 'canopyGreen', { segs: 8, solid: false });
  kit.sphere(0.28, 12.45, 0.7, -8.58, 'canopyGreen', { segs: 8, solid: false });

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

  // Overhead warm lantern fixture + 1 warm point light
  kit.cyl(0.03, 0.03, 0.45, 10.9, 3.45, -7.2, 'darkMetal', { segs: 6, solid: false });
  kit.box(0.26, 0.34, 0.26, 10.9, 3.15, -7.2, 'windowWarm', { solid: false });
  kit.light(0xffb85c, 1.8, 14, 10.9, 3.15, -7.2);

  // -------------------------------------------------------------------------
  // 3. Interaction & Animation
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
