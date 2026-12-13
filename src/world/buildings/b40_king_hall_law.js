/**
 * B40: King Hall — UC Davis School of Law.
 * Mid-Century Modernist fluted travertine colonnade with precast cornice soffit,
 * grand double oak-and-glass appellate lobby doors, illuminated California Law
 * Review vitrines, engraved bronze Martin Luther King Jr. dedication stele, and
 * an animated kinetic bronze Scales of Justice monument.
 *
 * Pure BuildingKit module — zero `'three'` imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B40_KING_HALL_LAW',
  slug: 'b40_king_hall_law',
  name: 'King Hall — UC Davis School of Law',
  district: 'SOUTH_CAMPUS',
  campusId: 628,
  origin: Object.freeze({ x: -40.57, z: 626.90, yaw: -2.9259 }),
  detailRadius: 165,
  architecturalStyle: 'Mid-Century Modernist Travertine Colonnade & Law Courtyard',
  references: Object.freeze([
    'https://law.ucdavis.edu/',
    'https://law.ucdavis.edu/about/king-hall',
  ]),
});

/** @param {import('./types.js').BuildingKit} kit */
export function build(kit) {
  const m = kit.mats;
  const noSolid = { solid: false };

  // =========================================================================
  // 1. TRAVERTINE TERRACE, APPROACH STEP & REAR APPELLATE FACADE
  //    All colliders strictly inside lx in [-5.2 .. 5.2], lz in [0.1 .. 2.2];
  //    architectural returns extend to lz = -1.30 with { solid: false }
  // =========================================================================

  // 1-3. Travertine terrace deck (extended to lz=-1.30), approach step & granite runner
  kit.box(10.0, 0.14, 3.00, 0, 0.07, 0.20, m.sandstone, noSolid);
  kit.box(10.0, 0.07, 0.30, 0, 0.035, 1.85, m.stuccoTrim, noSolid);
  kit.box(2.70, 0.02, 1.68, 0, 0.145, 1.12, m.concreteDark, noSolid);

  // 4-8. Rear travertine facade walls, dado plinths, side return cheeks & central backing
  for (const sx of [-1, 1]) {
    kit.box(3.55, 4.45, 1.74, sx * 3.22, 2.36, -0.43, m.sandstone, noSolid);
    kit.box(3.58, 0.45, 1.77, sx * 3.22, 0.36, -0.415, m.concreteDark, noSolid);
    kit.box(0.32, 4.45, 1.78, sx * 4.86, 2.36, -0.41, m.stuccoTrim, noSolid);
    kit.box(0.28, 0.28, 3.00, sx * 4.88, 0.22, 0.20, m.concreteDark, noSolid);
  }
  kit.box(3.00, 0.95, 1.76, 0, 4.10, -0.42, m.sandstone, noSolid);
  kit.box(2.96, 3.56, 1.60, 0, 1.92, -0.50, m.concreteDark, noSolid);
  kit.collide(0, 0.34, 10.0, 0.32, 4.6);

  // =========================================================================
  // 2. PRECAST CORNICE SOFFIT, UPPER SPANDREL CHEEKS & KING HALL MARQUEE
  // =========================================================================

  // 9-15. Precast cornice canopy, coffered soffit, fascia reveals, parapet cheeks & marquee
  kit.box(10.0, 0.36, 3.30, 0, 4.78, 0.35, m.concrete, noSolid);
  kit.box(9.60, 0.06, 3.12, 0, 4.58, 0.26, m.concreteDark, noSolid);
  kit.box(10.04, 0.14, 0.10, 0, 4.92, 1.97, m.stuccoTrim, noSolid);
  kit.box(10.02, 0.05, 0.08, 0, 4.62, 1.98, m.bronze, noSolid);
  for (const sx of [-1, 1]) {
    kit.box(0.24, 0.14, 3.18, sx * 1.70, 4.54, 0.29, m.stuccoTrim, noSolid);
    kit.box(0.48, 0.18, 3.26, sx * 4.60, 4.54, 0.33, m.stuccoTrim, noSolid);
    kit.box(0.32, 0.54, 3.28, sx * 4.86, 5.20, 0.34, m.sandstone, noSolid);
    kit.box(0.38, 0.12, 3.34, sx * 4.86, 5.53, 0.35, m.concrete, noSolid);
  }
  kit.box(10.0, 0.54, 1.80, 0, 5.20, -0.40, m.sandstone, noSolid);
  kit.box(10.12, 0.12, 1.84, 0, 5.53, -0.38, m.concrete, noSolid);
  kit.box(5.10, 0.86, 0.10, 0, 4.90, 2.02, m.navy, noSolid);

  kit.sign('KING HALL', 'UC DAVIS SCHOOL OF LAW • EST. 1965', 4.90, 0.74, 0, 4.90, 2.09, {
    bg: '#0b2341',
    fg: '#f4c542',
    subColor: '#f5efe6',
    border: '#c48d3a',
    emissive: true,
  });

  // =========================================================================
  // 3. TALL FLUTED TRAVERTINE COLONNADE PIERS
  // =========================================================================

  // 16-35. Four fluted sandstone/travertine piers with granite plinths & precast capitals
  for (const px of [-4.60, -1.70, 1.70, 4.60]) {
    const pz = 1.70;
    kit.box(0.58, 0.34, 0.52, px, 0.31, pz, m.concreteDark, noSolid);
    kit.box(0.46, 3.84, 0.42, px, 2.40, pz, m.sandstone, noSolid);
    kit.box(0.11, 3.74, 0.46, px - 0.14, 2.40, pz, m.stuccoTrim, noSolid);
    kit.box(0.11, 3.74, 0.46, px + 0.14, 2.40, pz, m.stuccoTrim, noSolid);
    kit.box(0.58, 0.24, 0.52, px, 4.44, pz, m.concrete, noSolid);
    kit.collide(px, pz, 0.60, 0.54, 4.6);
  }
  for (const px of [-4.60, 4.60]) {
    kit.box(0.58, 0.34, 1.76, px, 0.31, -0.42, m.concreteDark, noSolid);
    kit.box(0.46, 3.84, 1.74, px, 2.40, -0.43, m.sandstone, noSolid);
    kit.box(0.58, 0.24, 1.76, px, 4.44, -0.42, m.concrete, noSolid);
  }

  // =========================================================================
  // 4. GRAND DOUBLE OAK-AND-GLASS APPELLATE LOBBY DOORS
  // =========================================================================

  // 36-47. Portal frame, warm lobby glow, oak-and-glass double doors, transom & brass pulls
  kit.box(2.74, 3.44, 0.18, 0, 1.86, 0.42, m.darkMetal, noSolid);
  kit.box(2.44, 3.24, 0.08, 0, 1.84, 0.38, m.windowWarm, noSolid);
  for (const sx of [-1, 1]) {
    kit.box(0.96, 2.44, 0.09, sx * 0.56, 1.38, 0.46, m.wood, noSolid);
    kit.box(0.62, 1.86, 0.11, sx * 0.56, 1.46, 0.47, m.glass, noSolid);
    kit.cyl(0.025, 0.025, 0.88, sx * 0.14, 1.38, 0.54, m.goldMetal, { ...noSolid, segs: 10 });
  }
  kit.box(0.10, 2.48, 0.13, 0, 1.38, 0.47, m.bronze, noSolid);
  kit.box(2.50, 0.12, 0.14, 0, 2.66, 0.47, m.bronze, noSolid);
  kit.box(2.36, 0.72, 0.10, 0, 3.08, 0.45, m.glass, noSolid);
  kit.box(2.48, 0.16, 0.12, 0, 0.22, 0.49, m.goldMetal, noSolid);

  // =========================================================================
  // 5. ILLUMINATED CALIFORNIA LAW REVIEW VITRINES
  // =========================================================================

  // 48-59. Twin illuminated vitrines displaying bound California Law Review volumes
  for (const sx of [-1, 1]) {
    const vx = sx * 3.15;
    const vz = 0.58;
    kit.box(1.56, 0.72, 0.36, vx, 0.50, vz, m.concreteDark, noSolid);
    kit.box(1.42, 1.38, 0.08, vx, 1.56, vz - 0.11, m.windowWarm, noSolid);
    kit.box(1.46, 1.44, 0.30, vx, 1.56, vz, m.glass, noSolid);
    kit.box(1.58, 0.10, 0.38, vx, 2.33, vz, m.bronze, noSolid);
    kit.box(0.32, 0.46, 0.10, vx - 0.34, 1.28, vz + 0.02, m.navy, noSolid);
    kit.box(0.32, 0.46, 0.10, vx + 0.34, 1.28, vz + 0.02, m.terracotta, noSolid);
    kit.collide(vx, vz, 1.58, 0.40, 2.4);
  }

  // =========================================================================
  // 6. ENGRAVED BRONZE MARTIN LUTHER KING JR. DEDICATION STELE
  // =========================================================================

  const sx = -3.15;
  const sz = 1.38;

  // 60-65. Granite plinth, travertine stele monolith, bronze cap & engraved MLK Jr. tablet
  kit.box(1.44, 0.18, 0.72, sx, 0.23, sz, m.concreteDark, noSolid);
  kit.box(1.24, 1.42, 0.38, sx, 1.03, sz, m.sandstone, noSolid);
  kit.box(1.32, 0.10, 0.44, sx, 1.79, sz, m.bronze, noSolid);
  kit.box(1.08, 0.72, 0.06, sx, 1.12, sz + 0.19, m.bronze, noSolid);
  kit.box(1.12, 0.04, 0.08, sx, 1.50, sz + 0.19, m.goldMetal, noSolid);
  kit.box(1.12, 0.04, 0.08, sx, 0.74, sz + 0.19, m.goldMetal, noSolid);
  kit.collide(sx, sz, 1.44, 0.74, 1.85);

  kit.sign(
    '"INJUSTICE ANYWHERE IS A THREAT TO JUSTICE EVERYWHERE"',
    'REV. DR. MARTIN LUTHER KING JR. • KING HALL',
    1.02,
    0.56,
    sx,
    1.12,
    sz + 0.23,
    {
      bg: '#4a3219',
      fg: '#f4cf70',
      subColor: '#efe1c4',
      border: '#c48d3a',
      emissive: false,
    },
  );

  // =========================================================================
  // 7. KINETIC BRONZE SCALES OF JUSTICE MONUMENT ON GRANITE PLINTH
  // =========================================================================

  const jx = 3.15;
  const jz = 1.38;
  const beamY = 2.48;
  const armLen = 0.56;

  // 66-70. Stepped granite plinth, bronze collar, vertical column & finial spire
  kit.box(1.32, 0.18, 0.96, jx, 0.23, jz, m.concreteDark, noSolid);
  kit.box(0.96, 0.72, 0.72, jx, 0.68, jz, m.concrete, noSolid);
  kit.cyl(0.26, 0.30, 0.12, jx, 1.10, jz, m.bronze, { ...noSolid, segs: 16 });
  kit.cyl(0.055, 0.085, 1.36, jx, 1.84, jz, m.bronze, { ...noSolid, segs: 14 });
  kit.cone(0.075, 0.26, jx, 2.65, jz, m.goldMetal, { ...noSolid, segs: 12 });
  kit.collide(jx, jz, 1.32, 0.96, 1.6);

  // 71-76. Kinetic balance beam, fulcrum orb, suspension rods & suspended brass scale pans
  const balanceBeam = kit.box(1.24, 0.045, 0.045, jx, beamY, jz, m.bronze, {
    dynamic: true,
    solid: false,
  });
  const pivotOrb = kit.sphere(0.075, jx, beamY, jz, m.goldMetal, {
    dynamic: true,
    segs: 12,
    solid: false,
  });
  const leftRod = kit.cyl(0.012, 0.012, 0.64, jx - armLen, beamY - 0.32, jz, m.goldMetal, {
    dynamic: true,
    segs: 8,
    solid: false,
  });
  const rightRod = kit.cyl(0.012, 0.012, 0.64, jx + armLen, beamY - 0.32, jz, m.goldMetal, {
    dynamic: true,
    segs: 8,
    solid: false,
  });
  const leftPan = kit.cyl(0.22, 0.13, 0.07, jx - armLen, beamY - 0.65, jz, m.goldMetal, {
    dynamic: true,
    segs: 16,
    solid: false,
  });
  const rightPan = kit.cyl(0.22, 0.13, 0.07, jx + armLen, beamY - 0.65, jz, m.goldMetal, {
    dynamic: true,
    segs: 16,
    solid: false,
  });

  // Warm architectural colonnade & appellate courtyard wash light
  kit.light(0xffd79a, 1.5, 16, 0, 3.8, 1.45);

  // =========================================================================
  // 8. INTERACTION & KINETIC SCALES OF JUSTICE ANIMATION
  // =========================================================================

  kit.interact({
    id: 'KING_MOOT_GAVEL',
    lx: 0,
    ly: 0,
    lz: 3.1,
    radius: 3.2,
    holdDurationMs: 0,
    cooldownMs: 5000,
    label: 'Press E · Drop the Moot Court Gavel',
    effect: 'SHOWCASE',
    title: 'Supreme Court of Aggie Moot Hall',
    subtitle: 'King Hall • UC Davis School of Law',
    toast: 'ORDER IN THE QUAD! Moot Court session adjourned with honors!',
    tone: 'gold',
  });

  kit.animate((s) => {
    const t = Number(s.time) || 0;
    const boost = Math.max(0, Number(s.activeBoost) || 0);

    const tilt = Math.sin(t * 1.35) * (0.085 + boost * 0.14) + boost * 0.07 * Math.cos(t * 4.2);
    const sway = Math.sin(t * 2.1) * (0.015 + boost * 0.04);

    const cTilt = Math.cos(tilt);
    const sTilt = Math.sin(tilt);
    const sSway = Math.sin(sway);
    const cSway = Math.cos(sway);

    balanceBeam.setPos(jx, beamY, jz);
    balanceBeam.setRot(0, 0, tilt);
    pivotOrb.setPos(jx, beamY, jz);
    pivotOrb.setRot(0, t * (0.4 + boost * 1.6), 0);

    const lxLeft = jx - armLen * cTilt;
    const lyLeft = beamY - armLen * sTilt;
    leftRod.setPos(lxLeft + 0.32 * sSway, lyLeft - 0.32 * cSway, jz);
    leftRod.setRot(0, 0, sway);
    leftPan.setPos(lxLeft + 0.65 * sSway, lyLeft - 0.65 * cSway, jz);
    leftPan.setRot(0, 0, sway);

    const lxRight = jx + armLen * cTilt;
    const lyRight = beamY + armLen * sTilt;
    rightRod.setPos(lxRight - 0.32 * sSway, lyRight - 0.32 * cSway, jz);
    rightRod.setRot(0, 0, -sway);
    rightPan.setPos(lxRight - 0.65 * sSway, lyRight - 0.65 * cSway, jz);
    rightPan.setRot(0, 0, -sway);
  });
}
