/**
 * B52: UC Davis South Gateway Monument & Solar Promenade.
 * Grand campus sandstone and Aggie-Navy entry monument spanning the south approach,
 * crowned with a spinning golden UC Davis Centennial medallion seal, overhead
 * steel-and-solar welcome trellis colonnade with architectural neonGold uplights,
 * landscaped olive-and-lavender planter terraces, and an interactive brass campus bell.
 *
 * Pure BuildingKit module — zero `'three'` imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B52_GATEWAY_WELCOME_ARCH',
  slug: 'b52_gateway_welcome_arch',
  name: 'UC Davis South Gateway Monument & Solar Promenade',
  district: 'GATEWAY_ARTS',
  campusId: null,
  origin: Object.freeze({ x: 25.85, z: 932.35, yaw: -2.9228 }),
  detailRadius: 210,
  architecturalStyle: 'Grand Campus Limestone & Aggie-Navy Entry Monument',
  references: Object.freeze([
    'https://www.ucdavis.edu/about/visit',
    'https://arts.ucdavis.edu/gateway-district',
  ]),
});

/** @param {import('./types.js').BuildingKit} kit */
export function build(kit) {
  const m = kit.mats;
  const noSolid = { solid: false };

  // =========================================================================
  // 1. PROMENADE PLINTH & CEREMONIAL APPROACH RUNNER (4 primitives)
  //    All colliders strictly inside lx in [-5.2..5.2], lz in [0.1..2.4]
  //    Visual plinth/runner extend back to lz = -1.30m into Gateway Parking Structure
  // =========================================================================
  kit.box(10.4, 0.10, 3.50, 0, 0.05, 0.45, m.concrete, noSolid);
  kit.box(3.80, 0.02, 3.46, 0, 0.11, 0.43, m.navy, noSolid);
  for (const sx of [-1, 1]) {
    kit.box(0.08, 0.024, 3.46, sx * 1.94, 0.112, 0.43, m.goldMetal, noSolid);
  }

  // =========================================================================
  // 2. GRAND SANDSTONE & AGGIE-NAVY MONUMENT WALL, PYLONS & PORTAL ARCH (20)
  // =========================================================================
  for (const sx of [-1, 1]) {
    // Wing walls (sandstone masonry, Aggie-Navy frieze, goldMetal trim) extended to lz = -1.30
    kit.box(2.70, 0.42, 2.36, sx * 3.25, 0.31, -0.12, m.sandstone, noSolid);
    kit.box(2.50, 2.30, 2.26, sx * 3.25, 1.67, -0.17, m.sandstone, noSolid);
    kit.box(2.05, 1.25, 0.08, sx * 3.25, 1.72, 0.98, m.navy, noSolid);
    kit.box(2.58, 0.09, 2.31, sx * 3.25, 1.02, -0.145, m.goldMetal, noSolid);
    kit.box(2.68, 0.16, 2.35, sx * 3.25, 2.90, -0.125, m.sandstone, noSolid);
    kit.collide(sx * 3.25, 0.62, 2.70, 0.90, 3.0);

    // Twin portal pylons flanking the central gateway opening extended to lz = -1.30
    kit.box(0.86, 4.40, 2.36, sx * 1.62, 2.30, -0.12, m.sandstone, noSolid);
    kit.box(0.46, 3.60, 2.39, sx * 1.62, 2.35, -0.105, m.navy, noSolid);
    kit.box(0.96, 0.14, 2.41, sx * 1.62, 4.57, -0.095, m.goldMetal, noSolid);
    kit.collide(sx * 1.62, 0.62, 0.96, 0.98, 5.8);
  }

  // Semicircular limestone portal arch & grand Aggie-Navy entablature header extended to lz = -1.30
  kit.arch(2.80, 3.90, 0.44, 2.31, 0, 0.10, -0.145, m.sandstone, noSolid);
  kit.box(4.36, 1.15, 2.39, 0, 5.215, -0.105, m.navy, noSolid);
  kit.box(4.54, 0.14, 2.44, 0, 5.86, -0.08, m.goldMetal, noSolid);
  kit.box(4.20, 0.24, 2.35, 0, 6.05, -0.125, m.sandstone, noSolid);

  // =========================================================================
  // 3. UC DAVIS GATEWAY MONUMENT SIGN (1 primitive)
  // =========================================================================
  kit.sign('UC DAVIS', 'UNIVERSITY OF CALIFORNIA • GATEWAY TO DISCOVERY', 3.9, 0.88, 0, 5.215, 1.12, {
    bg: '#022851',
    fg: '#ffbf00',
    subColor: '#f5efe6',
    border: '#e5b842',
    emissive: true,
  });

  // =========================================================================
  // 4. RAISED SPINNING GOLDEN UC DAVIS CENTENNIAL MEDALLION SEAL (7)
  // =========================================================================
  const sealY = 7.18;
  const sealZ = 0.62;
  kit.box(1.10, 0.24, 2.20, 0, 6.29, -0.20, m.sandstone, noSolid);
  kit.cyl(0.06, 0.08, 0.56, 0, 6.69, sealZ, m.darkMetal, { ...noSolid, segs: 12 });

  const medallionRing = kit.ring(0.56, 0.72, 0, sealY, sealZ, m.goldMetal, {
    dynamic: true,
    segs: 28,
    solid: false,
  });
  const medallionCore = kit.cyl(0.55, 0.55, 0.10, 0, sealY, sealZ, m.navy, {
    dynamic: true,
    rx: Math.PI / 2,
    segs: 24,
    solid: false,
  });
  const medallionVert = kit.box(0.15, 0.86, 0.14, 0, sealY, sealZ, m.gold, {
    dynamic: true,
    solid: false,
  });
  const medallionHoriz = kit.box(0.86, 0.15, 0.14, 0, sealY, sealZ, m.gold, {
    dynamic: true,
    solid: false,
  });
  const medallionJewel = kit.sphere(0.16, 0, sealY, sealZ, m.neonGold, {
    dynamic: true,
    segs: 12,
    solid: false,
  });

  // =========================================================================
  // 5. OVERHEAD STEEL-AND-SOLAR WELCOME TRELLIS COLONNADE & UPLIGHTS (26)
  // =========================================================================
  for (const cx of [-4.75, -2.15, 2.15, 4.75]) {
    kit.cyl(0.18, 0.22, 0.22, cx, 0.21, 1.82, m.darkMetal, { ...noSolid, segs: 12 });
    kit.cyl(0.11, 0.12, 3.65, cx, 2.14, 1.82, m.steel, { ...noSolid, segs: 12 });
    kit.box(0.16, 0.16, 3.19, cx, 4.02, 0.295, m.darkMetal, noSolid);
    kit.collide(cx, 1.82, 0.42, 0.42, 3.8);
  }

  for (const sx of [-1, 1]) {
    kit.box(3.10, 0.18, 0.22, sx * 3.45, 4.02, 1.82, m.darkMetal, noSolid);
    kit.box(2.70, 0.06, 3.20, sx * 3.45, 4.372, 0.30, m.steel, { ...noSolid, rx: 0.16 });
    kit.box(2.54, 0.04, 3.14, sx * 3.45, 4.407, 0.27, m.navy, { ...noSolid, rx: 0.16 });
  }

  // Architectural neonGold uplight fixtures washing the sandstone & navy pylons
  for (const ux of [-4.50, -1.62, 1.62, 4.50]) {
    kit.cyl(0.16, 0.18, 0.10, ux, 0.15, 1.22, m.darkMetal, { ...noSolid, segs: 12 });
    kit.cyl(0.12, 0.12, 0.04, ux, 0.20, 1.22, m.neonGold, { ...noSolid, segs: 12 });
  }

  // =========================================================================
  // 6. LANDSCAPED OLIVE-AND-LAVENDER PLANTER TERRACES (14 primitives)
  // =========================================================================
  for (const sx of [-1, 1]) {
    kit.box(1.96, 0.44, 0.74, sx * 3.45, 0.32, 1.58, m.terracotta, noSolid);
    kit.box(2.04, 0.08, 0.82, sx * 3.45, 0.56, 1.58, m.sandstone, noSolid);
    kit.box(1.80, 0.08, 0.58, sx * 3.45, 0.55, 1.58, m.espresso, noSolid);
    kit.cyl(0.08, 0.11, 0.78, sx * 3.45, 0.94, 1.58, m.wood, { ...noSolid, segs: 10 });
    kit.sphere(0.46, sx * 3.45, 1.48, 1.58, m.canopyGreen, { ...noSolid, sy: 0.78, segs: 12 });
    kit.sphere(0.24, sx * 2.86, 0.70, 1.58, m.teal, { ...noSolid, sy: 0.85, segs: 10 });
    kit.sphere(0.24, sx * 4.04, 0.70, 1.58, m.canopyGreen, { ...noSolid, sy: 0.85, segs: 10 });
    kit.collide(sx * 3.45, 1.58, 2.04, 0.82, 1.1);
  }

  // =========================================================================
  // 7. BRASS CENTENNIAL CAMPUS BELL PEDESTAL (7 primitives)
  // =========================================================================
  const bellZ = 1.65;
  const bellPivotY = 1.66;
  kit.box(0.96, 0.16, 0.96, 0, 0.18, bellZ, m.sandstone, noSolid);
  kit.box(0.66, 0.82, 0.66, 0, 0.67, bellZ, m.navy, noSolid);
  kit.box(0.46, 0.24, 0.05, 0, 0.70, 2.00, m.goldMetal, noSolid);
  kit.arch(0.56, 0.78, 0.08, 0.10, 0, 1.08, bellZ, m.bronze, noSolid);
  kit.collide(0, bellZ, 0.96, 0.96, 1.85);

  const bellSkirt = kit.cyl(0.11, 0.22, 0.34, 0, 1.44, bellZ, m.goldMetal, {
    dynamic: true,
    segs: 18,
    solid: false,
  });
  const bellCrown = kit.sphere(0.11, 0, 1.61, bellZ, m.goldMetal, {
    dynamic: true,
    segs: 12,
    solid: false,
  });
  const bellClapper = kit.sphere(0.055, 0, 1.27, bellZ, m.bronze, {
    dynamic: true,
    segs: 10,
    solid: false,
  });

  // =========================================================================
  // 8. ARCHITECTURAL ACCENT LIGHTS (2) & INTERACTIVE GATEWAY BELL
  // =========================================================================
  kit.light(0xffcf70, 1.5, 18, 0, 4.4, 1.55);
  kit.light(0xffe099, 1.1, 14, 0, 7.2, 1.35);

  kit.interact({
    id: 'GATEWAY_WELCOME_BELL',
    lx: 0,
    ly: 0,
    lz: 3.1,
    radius: 3.2,
    holdDurationMs: 0,
    cooldownMs: 5000,
    label: 'Press E · Ring the Centennial Gateway Bell',
    effect: 'BELL',
    title: 'Welcome to UC Davis!',
    subtitle: 'Mondavi & Gateway District South Approach',
    toast: 'CLANG! Centennial Welcome Bell greets visitors entering Davis!',
    tone: 'gold',
  });

  // =========================================================================
  // 9. CENTENNIAL MEDALLION ROTATION & BELL SWING ANIMATION
  // =========================================================================
  let sealPhase = 0;

  kit.animate((s) => {
    const dt = Math.min(Math.max(s.dt, 0), 0.1);
    const boost = Math.max(0, Number(s.activeBoost) || 0);

    sealPhase += dt * (0.55 + boost * 3.8);
    const jewelPulse = 1 + Math.sin(s.time * 2.6) * 0.06 + boost * 0.18;

    medallionRing.setRot(0, sealPhase, 0);
    medallionCore.setRot(Math.PI / 2, 0, -sealPhase);
    medallionVert.setRot(0, sealPhase, 0);
    medallionHoriz.setRot(0, sealPhase, 0);
    medallionJewel.setRot(0, sealPhase, 0);
    medallionJewel.setScale(jewelPulse, jewelPulse, jewelPulse);

    const bellAngle = Math.sin(s.time * 11.0) * boost * 0.42 + Math.sin(s.time * 1.4) * 0.025;
    const clapperAngle = bellAngle * 1.25;

    bellCrown.setPos(0, bellPivotY - 0.05 * Math.cos(bellAngle), bellZ - 0.05 * Math.sin(bellAngle));
    bellCrown.setRot(bellAngle, 0, 0);

    bellSkirt.setPos(0, bellPivotY - 0.22 * Math.cos(bellAngle), bellZ - 0.22 * Math.sin(bellAngle));
    bellSkirt.setRot(bellAngle, 0, 0);

    bellClapper.setPos(
      0,
      bellPivotY - 0.39 * Math.cos(clapperAngle),
      bellZ - 0.39 * Math.sin(clapperAngle),
    );
    bellClapper.setRot(clapperAngle, 0, 0);
  });
}
