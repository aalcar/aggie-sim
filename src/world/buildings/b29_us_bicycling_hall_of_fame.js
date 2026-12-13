/**
 * Architect 29 — U.S. Bicycling Hall of Fame (303 3rd St., Downtown Davis).
 *
 * Heritage brick-and-cream cycling pavilion facade, UCI World Championship
 * rainbow accent frieze, twin illuminated museum vitrines displaying golden
 * track frames, and an oversized 3.2-meter Victorian High-Wheel Penny-Farthing
 * Bicycle Monument on a granite plinth with interactive dynamo speed surge.
 *
 * Pure BuildingKit module — zero `'three'` imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B29_US_BICYCLING_HALL_OF_FAME',
  slug: 'b29_us_bicycling_hall_of_fame',
  name: 'U.S. Bicycling Hall of Fame (303 3rd St.)',
  district: 'DOWNTOWN_DAVIS',
  campusId: null,
  origin: Object.freeze({ x: 437.45, z: -250.65, yaw: 0.2173 }),
  detailRadius: 250,
  architecturalStyle: 'Downtown Davis Cycling Heritage Pavilion & Victorian High-Wheel Monument',
  references: Object.freeze([
    'https://usbhof.org/',
    'https://localwiki.org/davis/United_States_Bicycling_Hall_of_Fame',
  ]),
});

/** @param {import('./types.js').BuildingKit} kit */
export function build(kit) {
  const m = kit.mats;
  const noSolid = { solid: false };

  // =========================================================================
  // 1. HERITAGE BRICK & CREAM CYCLING PAVILION FACADE & MARQUEE
  //    Colliders strictly inside lx in [-3.6..3.6], lz in [0.1..2.3] (width <= 7.04m)
  //    Visual backs extend to lz = -1.2m (solid: false) for zero air gap
  // =========================================================================

  // 1. Concrete courtyard step plinth
  kit.box(7.0, 0.16, 3.40, 0, 0.08, 0.50, m.concreteDark, noSolid);

  // 2. Main heritage brick pavilion wall
  kit.box(6.8, 4.50, 2.02, 0, 2.41, -0.19, m.brick, noSolid);

  // 3-4. Cream stucco corner pilasters
  for (const sx of [-1, 1]) {
    kit.box(0.42, 4.58, 2.11, sx * 3.28, 2.45, -0.145, m.stuccoTrim, noSolid);
  }

  // 5-6. Cream stucco crown cornice & stepped brick parapet crest
  kit.box(7.04, 0.28, 2.21, 0, 4.82, -0.095, m.stuccoTrim, noSolid);
  kit.box(4.40, 0.44, 2.08, 0, 5.18, -0.16, m.brick, noSolid);

  // 7-8. Central cream stucco heritage arch & warm backlit museum portal
  kit.arch(2.50, 0.92, 0.24, 0.22, 0, 2.38, 0.88, m.stuccoTrim, noSolid);
  kit.box(2.36, 2.26, 0.06, 0, 1.29, 0.84, m.windowWarm, noSolid);

  // 9. Cantilevered dark-steel entrance marquee backing & soffit
  kit.box(5.36, 1.04, 3.17, 0, 4.15, 0.385, m.darkMetal, noSolid);

  // 10. U.S. Bicycling Hall of Fame marquee sign
  kit.sign('U.S. BICYCLING HALL OF FAME', '303 3RD ST. • BIKE CAPITAL USA', 5.2, 0.92, 0, 4.15, 2.0, {
    bg: '#132238',
    fg: '#F5C451',
    subColor: '#F3EFE4',
    border: '#D4A33B',
    emissive: true,
  });

  // =========================================================================
  // 2. UCI WORLD CHAMPIONSHIP RAINBOW ACCENT STRIPE FRIEZE
  // =========================================================================

  // 11. Crisp white championship frieze band
  kit.box(6.16, 0.42, 0.06, 0, 3.36, 0.85, m.white, noSolid);

  // 12-16. Five UCI rainbow stripes (blue, red, black, yellow, green)
  /** @type {readonly import('./types.js').MaterialKey[]} */
  const uciColors = [m.neonCyan, m.neonRed, m.darkMetal, m.gold, m.pubGreen];
  uciColors.forEach((matKey, idx) => {
    kit.box(6.10, 0.064, 0.05, 0, 3.50 - idx * 0.07, 0.89, matKey, noSolid);
  });

  // =========================================================================
  // 3. ILLUMINATED MUSEUM VITRINES HOLDING GOLDEN TRACK FRAMES
  // =========================================================================

  // 17-32. Twin illuminated glass museum vitrines flanking the central arch
  for (const sx of [-1, 1]) {
    const vx = sx * 2.44;
    kit.box(1.12, 1.88, 0.16, vx, 1.96, 0.90, m.navy, noSolid);
    kit.box(1.00, 0.07, 0.18, vx, 2.86, 1.04, m.neonGold, noSolid);
    kit.box(1.12, 1.88, 0.03, vx, 1.96, 1.18, m.glass, noSolid);

    // Golden track frame wheels & diamond tubes inside each vitrine
    kit.ring(0.17, 0.205, vx - 0.28, 1.66, 1.07, m.goldMetal, { ...noSolid, segs: 18 });
    kit.ring(0.17, 0.205, vx + 0.28, 1.66, 1.07, m.goldMetal, { ...noSolid, segs: 18 });
    kit.cyl(0.018, 0.018, 0.42, vx, 2.06, 1.07, m.goldMetal, { ...noSolid, rz: Math.PI / 2, segs: 8 });
    kit.cyl(0.018, 0.018, 0.43, vx - 0.11, 1.86, 1.07, m.goldMetal, { ...noSolid, rz: 0.33, segs: 8 });
    kit.cyl(0.018, 0.018, 0.47, vx + 0.08, 1.86, 1.07, m.goldMetal, { ...noSolid, rz: -0.54, segs: 8 });
  }

  // =========================================================================
  // 4. OVERSIZED 3.2M VICTORIAN HIGH-WHEEL PENNY-FARTHING MONUMENT
  // =========================================================================

  // 33-34. Stepped granite monument plinth
  kit.box(3.84, 0.46, 0.84, 0, 0.23, 1.76, m.concreteDark, noSolid);
  kit.box(3.96, 0.08, 0.92, 0, 0.50, 1.76, m.stuccoTrim, noSolid);

  // 35-40. Giant front spoked wheel (diameter 2.96 m, bottom resting on plinth at y = 0.54)
  const fx = -0.38;
  const fy = 2.02;
  const fz = 1.78;
  const frontTire = kit.ring(1.39, 1.48, fx, fy, fz, m.darkMetal, { ...noSolid, dynamic: true, segs: 32 });
  const frontRim = kit.ring(1.32, 1.39, fx, fy, fz, m.goldMetal, { ...noSolid, dynamic: true, segs: 32 });
  kit.cyl(0.085, 0.085, 0.16, fx, fy, fz, m.goldMetal, { ...noSolid, rx: Math.PI / 2, segs: 12 });

  const frontSpokes = [0, 1, 2].map((k) => ({
    offset: (k * Math.PI) / 3,
    mesh: kit.box(2.64, 0.032, 0.032, fx, fy, fz, m.steel, {
      ...noSolid,
      rz: (k * Math.PI) / 3,
      dynamic: true,
    }),
  }));

  // 41-45. Small rear spoked wheel (diameter 0.88 m, bottom resting on plinth at y = 0.54)
  const rx = 1.46;
  const ry = 0.98;
  const rz = 1.78;
  const rearTire = kit.ring(0.38, 0.44, rx, ry, rz, m.darkMetal, { ...noSolid, dynamic: true, segs: 20 });
  const rearRim = kit.ring(0.33, 0.38, rx, ry, rz, m.goldMetal, { ...noSolid, dynamic: true, segs: 20 });
  kit.cyl(0.055, 0.055, 0.14, rx, ry, rz, m.goldMetal, { ...noSolid, rx: Math.PI / 2, segs: 10 });

  const rearSpokes = [0, 1].map((k) => ({
    offset: (k * Math.PI) / 2,
    mesh: kit.box(0.66, 0.026, 0.026, rx, ry, rz, m.steel, {
      ...noSolid,
      rz: (k * Math.PI) / 2,
      dynamic: true,
    }),
  }));

  // 46-50. Arched steel backbone, front fork, mustache handlebars & leather saddle
  kit.cyl(0.032, 0.038, 1.62, -0.35, 2.83, 1.78, m.steel, { ...noSolid, rz: -0.0375, segs: 10 });
  kit.cyl(0.034, 0.036, 1.28, 0.27, 3.40, 1.78, m.steel, { ...noSolid, rz: -1.928, segs: 10 });
  kit.cyl(0.028, 0.034, 2.30, 1.16, 2.08, 1.78, m.steel, { ...noSolid, rz: -2.875, segs: 10 });
  kit.cyl(0.025, 0.025, 0.68, -0.32, 3.66, 1.78, m.steel, { ...noSolid, rx: Math.PI / 2, segs: 10 });
  kit.box(0.40, 0.09, 0.22, 0.08, 3.56, 1.78, m.espresso, { ...noSolid, rz: -0.18 });

  // =========================================================================
  // 5. COLLIDERS, WARM LIGHTING, INTERACTION & DYNAMO WHEEL ANIMATION
  // =========================================================================

  kit.collide(0, 0.68, 7.0, 1.06, 5.4);
  kit.collide(0, 1.76, 3.96, 0.92, 3.8);

  kit.light(0xffb85c, 3.2, 16, 0, 3.45, 2.15);

  kit.interact({
    id: 'USBHOF_PENNY_FARTHING',
    lx: 0,
    lz: 4.1,
    radius: 3.8,
    holdDurationMs: 800,
    effect: 'SPEED_SURGE',
    surgeSpeed: 17,
    surgeSeconds: 9,
    label: 'Hold E: Crank the 1880 Penny-Farthing Dynamo for Pro-Peloton Draft Boost',
    title: '🏆 BIKE CAPITAL OF AMERICA!',
    subtitle: 'U.S. Bicycling Hall of Fame • Pro-Peloton Aero Boost!',
    toast: '🚲 Cranked the U.S. Bicycling Hall of Fame Penny-Farthing monument — Bike Capital aero boost!',
    tone: 'gold',
  });

  let frontAngle = 0;
  let rearAngle = 0;

  kit.animate((s) => {
    const safeDt = Math.min(Math.max(s.dt || 0, 0), 0.1);
    const boost = Math.max(0, Number(s.activeBoost) || 0);
    const omega = 1.15 + 10.5 * boost;

    frontAngle = (frontAngle + safeDt * omega) % (Math.PI * 2);
    rearAngle = (rearAngle + safeDt * omega * (1.48 / 0.44)) % (Math.PI * 2);

    frontTire.setRot(0, 0, frontAngle);
    frontRim.setRot(0, 0, frontAngle);
    for (const spoke of frontSpokes) {
      spoke.mesh.setRot(0, 0, frontAngle + spoke.offset);
    }

    rearTire.setRot(0, 0, rearAngle);
    rearRim.setRot(0, 0, rearAngle);
    for (const spoke of rearSpokes) {
      spoke.mesh.setRot(0, 0, rearAngle + spoke.offset);
    }
  });
}
