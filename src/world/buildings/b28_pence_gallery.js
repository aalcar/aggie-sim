/**
 * B28: Pence Art Gallery & Sculpture Courtyard (212 D St., Downtown Davis).
 * Contemporary golden-ochre tower fin, dark-steel vitrine canopy, illuminated
 * gallery display vitrines, wrought-iron courtyard gates, and an interactive
 * Alexander Calder-inspired kinetic mobile celebrating 2nd Friday Art Walk.
 *
 * Pure BuildingKit module — zero `'three'` imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B28_PENCE_GALLERY',
  slug: 'b28_pence_gallery',
  name: 'Pence Art Gallery & Sculpture Courtyard (212 D St.)',
  district: 'DOWNTOWN_DAVIS',
  campusId: null,
  origin: Object.freeze({ x: 664.85, z: -186.2, yaw: 1.7587 }),
  detailRadius: 240,
  architecturalStyle: 'Contemporary Golden-Ochre Gallery Tower & Sculpture Garden',
  references: Object.freeze([
    'https://pencegallery.org/',
    'https://miyamotointernational.com/projects/pence-art-gallery/',
  ]),
});

/** @param {import('./types.js').BuildingKit} kit */
export function build(kit) {
  const m = kit.mats;
  const noSolid = { solid: false };

  // =========================================================================
  // 1. COURTYARD THRESHOLD & SIGNATURE GOLDEN-OCHRE TOWER FIN
  //    All solids & colliders strictly inside lx in [-5.5 .. 5.5], lz in [0.1 .. 2.4]
  // =========================================================================

  // 1-2. Concrete sculpture courtyard apron & inlaid dark-slate gallery runner (extended to lz = -1.2)
  kit.box(10.6, 0.08, 3.54, 0, 0.04, 0.57, m.concrete, noSolid);
  kit.box(4.40, 0.02, 3.39, 0, 0.085, 0.495, m.concreteDark, noSolid);

  // 3-8. Signature golden-ochre gallery tower fin with dark-steel reveal & crown (back at lz = -1.2)
  kit.box(1.10, 9.20, 2.305, -4.45, 4.60, -0.0475, m.ochre, noSolid);
  kit.box(0.14, 9.30, 2.34, -3.86, 4.65, -0.03, m.darkMetal, noSolid);
  for (const bandY of [3.10, 6.10, 8.95]) {
    kit.box(1.18, 0.14, 2.35, -4.45, bandY, -0.025, m.darkMetal, noSolid);
  }
  kit.box(1.22, 0.10, 2.37, -4.45, 9.28, -0.015, m.goldMetal, noSolid);
  kit.collide(-4.45, 0.68, 1.10, 0.85, 9.2);

  // =========================================================================
  // 2. DARK-STEEL VITRINE CANOPY, SIDE RETURN PILASTERS & GALLERY MARQUEE
  // =========================================================================

  // 9-13. Dark-steel vitrine canopy soffit (to lz = -1.2), brushed-steel fascia, marquee & piers
  kit.box(10.6, 0.22, 3.30, 0, 3.38, 0.45, m.darkMetal, noSolid);
  kit.box(10.64, 0.08, 0.08, 0, 3.46, 2.08, m.steel, noSolid);
  kit.box(5.04, 1.02, 0.14, 0, 3.85, 2.00, m.darkMetal, noSolid);
  for (const sx of [-1, 1]) {
    kit.box(0.28, 3.30, 1.90, sx * 5.15, 1.65, -0.25, m.darkMetal, noSolid);
    kit.box(0.24, 3.30, 0.24, sx * 5.05, 1.65, 1.92, m.darkMetal, noSolid);
    kit.collide(sx * 5.05, 1.92, 0.28, 0.28, 3.3);
  }

  // 14. Crisp backlit Pence Gallery marquee sign
  kit.sign('PENCE GALLERY', '212 D ST. • CONTEMPORARY ART', 4.8, 0.9, 0, 3.85, 2.1, {
    bg: '#161b22',
    fg: '#f4c542',
    subColor: '#f5efe6',
    border: '#d99b26',
    emissive: true,
  });

  // =========================================================================
  // 3. ILLUMINATED GLASS ART DISPLAY VITRINES (LEFT & RIGHT GALLERY BAYS)
  // =========================================================================

  // 15-22. Twin architectural vitrines (pedestal, rear bay housing, glow backdrop, glass, steel cap)
  for (const sx of [-1, 1]) {
    const vx = sx * 2.95;
    const vz = 0.72;
    kit.box(1.48, 0.78, 2.30, vx, 0.43, -0.05, m.concreteDark, noSolid);
    kit.box(1.48, 1.64, 1.68, vx, 1.64, -0.36, m.concreteDark, noSolid);
    kit.box(1.32, 1.56, 0.14, vx, 1.60, vz - 0.24, m.windowWarm, noSolid);
    kit.box(1.40, 1.64, 0.68, vx, 1.64, vz, m.glass, noSolid);
    kit.box(1.52, 0.12, 2.32, vx, 2.52, -0.04, m.darkMetal, noSolid);
    kit.collide(vx, vz, 1.52, 0.80, 2.58);
  }

  // 23-26. Curated contemporary artworks inside the illuminated vitrines
  kit.cyl(0.18, 0.12, 0.56, -2.95, 1.18, 0.76, m.terracotta, { ...noSolid, segs: 12 });
  kit.box(0.54, 0.72, 0.06, -2.95, 1.78, 0.60, m.ochre, noSolid);
  kit.box(0.32, 0.62, 0.32, 2.95, 1.22, 0.76, m.navy, { ...noSolid, ry: 0.45 });
  kit.box(0.58, 0.68, 0.06, 2.95, 1.78, 0.60, m.hotRed, noSolid);

  // =========================================================================
  // 4. WROUGHT-IRON SCULPTURE-COURTYARD GATE POSTS & RAILS
  // =========================================================================

  // 27-34. Twin wrought-iron gate posts with gold finials & flanking perimeter rails
  for (const sx of [-1, 1]) {
    kit.box(0.18, 1.75, 0.18, sx * 1.75, 0.92, 2.18, m.darkMetal, noSolid);
    kit.sphere(0.11, sx * 1.75, 1.88, 2.18, m.goldMetal, { ...noSolid, segs: 10 });
    kit.box(2.90, 0.07, 0.07, sx * 3.25, 1.05, 2.18, m.darkMetal, noSolid);
    kit.box(2.90, 0.07, 0.07, sx * 3.25, 0.35, 2.18, m.darkMetal, noSolid);
    kit.collide(sx * 1.75, 2.18, 0.24, 0.24, 1.95);
    kit.collide(sx * 3.25, 2.18, 2.90, 0.16, 1.1);
  }

  // =========================================================================
  // 5. CONCRETE SCULPTURE PLINTH & CALDER-INSPIRED KINETIC MOBILE
  // =========================================================================

  const mx = 0;
  const mz = 1.48;

  // 35-39. Stepped concrete plinth, bronze plaque, steel mast & fulcrum sphere
  kit.box(1.36, 0.18, 1.16, mx, 0.13, mz, m.concreteDark, noSolid);
  kit.box(1.04, 0.92, 0.88, mx, 0.68, mz, m.concrete, noSolid);
  kit.box(0.58, 0.16, 0.06, mx, 0.72, 1.94, m.bronze, noSolid);
  kit.cyl(0.032, 0.048, 1.62, mx, 1.95, mz, m.darkMetal, { ...noSolid, segs: 10 });
  kit.sphere(0.065, mx, 2.77, mz, m.steel, { ...noSolid, segs: 10 });
  kit.collide(mx, mz, 1.36, 1.16, 1.25);

  // 40-43. Upper primary Calder-style balance arm with crimson sail, gold sphere & navy fin
  const upperArm = kit.box(1.42, 0.028, 0.028, mx, 2.76, mz, m.darkMetal, {
    dynamic: true,
    solid: false,
  });
  const crimsonSail = kit.box(0.34, 0.44, 0.035, mx + 0.68, 2.54, mz, m.hotRed, {
    dynamic: true,
    rz: 0.22,
    solid: false,
  });
  const goldCounterweight = kit.sphere(0.14, mx - 0.68, 2.76, mz, m.gold, {
    dynamic: true,
    segs: 12,
    solid: false,
  });
  const navyFinSail = kit.box(0.30, 0.26, 0.03, mx + 0.22, 2.94, mz, m.navy, {
    dynamic: true,
    rz: -0.38,
    solid: false,
  });

  // 44-47. Lower counter-rotating steel arm with navy disc, gold diamond & crimson pendulum
  const lowerArm = kit.box(1.06, 0.024, 0.024, mx, 2.24, mz, m.steel, {
    dynamic: true,
    solid: false,
  });
  const navyDiscSail = kit.cyl(0.18, 0.18, 0.03, mx + 0.52, 2.02, mz, m.navy, {
    dynamic: true,
    rz: Math.PI / 2,
    segs: 16,
    solid: false,
  });
  const goldDiamondSail = kit.box(0.24, 0.24, 0.03, mx - 0.52, 2.05, mz, m.gold, {
    dynamic: true,
    rz: Math.PI / 4,
    solid: false,
  });
  const crimsonPendulum = kit.sphere(0.10, mx - 0.26, 1.76, mz, m.hotRed, {
    dynamic: true,
    segs: 10,
    solid: false,
  });

  // 48. Warm gallery courtyard architectural wash light
  kit.light(0xffd699, 1.4, 16, 0, 3.2, 1.75);

  // =========================================================================
  // 6. INTERACTION & SMOOTH KINETIC MOBILE ANIMATION
  // =========================================================================

  kit.interact({
    id: 'PENCE_KINETIC_MOBILE',
    lx: 0,
    lz: 4.1,
    radius: 3.6,
    holdDurationMs: 0,
    effect: 'SHOWCASE',
    label: 'Press E: Spin the Pence Gallery 2nd-Friday Art Walk Mobile',
    title: '🖼️ 2ND FRIDAY ART WALK!',
    subtitle: '212 D St. • Pence Gallery Kinetic Sculpture Courtyard',
    toast: '🖼️ Set the Pence Gallery courtyard mobile spinning under the golden-ochre tower!',
    tone: 'gold',
  });

  let upperPhase = 0;
  let lowerPhase = 1.4;

  kit.animate((s) => {
    const dt = Math.min(Math.max(s.dt, 0), 0.1);
    const boost = Math.max(0, Number(s.activeBoost) || 0);

    upperPhase += dt * (0.42 + boost * 2.65);
    lowerPhase -= dt * (0.62 + boost * 3.40);

    const upperTilt = Math.sin(s.time * 1.15) * (0.055 + boost * 0.09);
    const lowerTilt = Math.cos(s.time * 1.45) * (0.065 + boost * 0.11);

    // Upper primary tier orbit (Three.js +Y rotation sends +X to (cos, -sin))
    const uCos = Math.cos(upperPhase);
    const uSin = Math.sin(upperPhase);
    upperArm.setPos(mx, 2.76, mz);
    upperArm.setRot(0, upperPhase, upperTilt);

    crimsonSail.setPos(
      mx + 0.68 * uCos,
      2.54 + 0.68 * Math.sin(upperTilt),
      mz - 0.68 * uSin,
    );
    crimsonSail.setRot(0, upperPhase, 0.22 + upperTilt * 0.6);

    goldCounterweight.setPos(
      mx - 0.68 * uCos,
      2.76 - 0.68 * Math.sin(upperTilt),
      mz + 0.68 * uSin,
    );
    goldCounterweight.setRot(0, upperPhase, 0);

    navyFinSail.setPos(
      mx + 0.22 * uCos,
      2.94 + 0.22 * Math.sin(upperTilt),
      mz - 0.22 * uSin,
    );
    navyFinSail.setRot(0, upperPhase, -0.38 + upperTilt);

    // Lower counter-rotating tier orbit
    const lCos = Math.cos(lowerPhase);
    const lSin = Math.sin(lowerPhase);
    lowerArm.setPos(mx, 2.24, mz);
    lowerArm.setRot(0, lowerPhase, lowerTilt);

    navyDiscSail.setPos(
      mx + 0.52 * lCos,
      2.02 + 0.52 * Math.sin(lowerTilt),
      mz - 0.52 * lSin,
    );
    navyDiscSail.setRot(0, lowerPhase, Math.PI / 2 + lowerTilt * 0.5);

    goldDiamondSail.setPos(
      mx - 0.52 * lCos,
      2.05 - 0.52 * Math.sin(lowerTilt),
      mz + 0.52 * lSin,
    );
    goldDiamondSail.setRot(0, lowerPhase, Math.PI / 4 + lowerTilt);

    crimsonPendulum.setPos(
      mx - 0.26 * lCos,
      1.76 - 0.26 * Math.sin(lowerTilt) + Math.sin(s.time * 2.2) * (0.02 + boost * 0.04),
      mz + 0.26 * lSin,
    );
    crimsonPendulum.setRot(0, lowerPhase, 0);
  });
}
