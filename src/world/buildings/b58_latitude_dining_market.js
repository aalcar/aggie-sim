/**
 * B58: Latitude Dining Commons Global Street-Food Patio (Tercero / Silo).
 * Contemporary terracotta, warm cedar & dark-steel cantilevered dining
 * pavilion overhang with swaying globe paper lanterns, an engraved brass
 * latitude-longitude coordinate plaque (38°32'N • 121°45'W), outdoor wooden
 * bistro dining tables, and a rolling global street-food market cart stacked
 * with steaming bamboo dim-sum baskets, ramen bowls, and Thai iced tea & boba.
 *
 * Pure BuildingKit module — zero `'three'` imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B58_LATITUDE_DINING_MARKET',
  slug: 'b58_latitude_dining_market',
  name: 'Latitude Dining Commons Global Street-Food Patio',
  district: 'TERCERO_SILO',
  campusId: 1379,
  origin: Object.freeze({ x: -584.37, z: 414.12, yaw: 1.7789 }),
  detailRadius: 170,
  architecturalStyle: 'Contemporary Terracotta, Cedar & Steel Global Dining Hall',
  references: Object.freeze([
    'https://housing.ucdavis.edu/dining/latitude/',
    'https://campusmap.ucdavis.edu/',
  ]),
});

/** @param {import('./types.js').BuildingKit} kit */
export function build(kit) {
  const m = kit.mats;
  const noSolid = { solid: false };

  // =========================================================================
  // 1. PATIO APRON & WARM CEDAR DECK INLAY (2 prims)
  //    All colliders strictly inside lx in [-5.2..5.2], lz in [0.1..2.2]
  // =========================================================================
  kit.box(10.40, 0.08, 3.45, 0, 0.04, 0.525, m.concreteDark, noSolid);
  kit.box(9.60, 0.03, 1.80, 0, 0.095, 1.18, m.wood, noSolid);

  // =========================================================================
  // 2. TERRACOTTA SPINE WALL, CLERESTORY & BRASS COORDINATE PLAQUE (9 prims)
  // =========================================================================
  kit.box(9.80, 3.60, 1.75, 0, 1.91, -0.325, m.terracotta, noSolid);
  for (const sx of [-1, 1]) {
    kit.box(0.76, 4.30, 1.96, sx * 4.65, 2.20, -0.22, m.terracotta, noSolid);
    kit.box(0.84, 0.12, 2.00, sx * 4.65, 4.38, -0.20, m.darkMetal, noSolid);
    kit.collide(sx * 4.65, 0.45, 0.84, 0.68, 4.4);
  }
  kit.collide(0, 0.36, 9.8, 0.50, 3.7);

  // Warm illuminated clerestory transom band & dark-steel lintel
  kit.box(8.40, 0.72, 0.14, 0, 3.05, 0.54, m.windowWarm, noSolid);
  kit.box(8.56, 0.10, 0.22, 0, 3.44, 0.56, m.darkMetal, noSolid);

  // Brass latitude-longitude coordinate plaque on left terracotta pier
  kit.box(0.72, 0.50, 0.06, -4.65, 1.92, 0.78, m.bronze, noSolid);
  kit.ring(0.11, 0.16, -4.65, 2.38, 0.79, m.goldMetal, { ...noSolid, segs: 16 });
  kit.sign("38°32'N • 121°45'W", 'LATITUDE COMMONS', 0.64, 0.40, -4.65, 1.92, 0.82, {
    bg: '#523819',
    fg: '#ffd86b',
    subColor: '#f8e6bd',
    border: '#e5b842',
    emissive: false,
  });

  // =========================================================================
  // 3. CANTILEVERED DARK-STEEL & CEDAR PAVILION OVERHANG (12 prims)
  // =========================================================================
  for (const sx of [-1, 1]) {
    kit.box(0.22, 3.70, 0.22, sx * 4.65, 1.96, 1.92, m.darkMetal, noSolid);
    kit.box(0.24, 0.28, 3.38, sx * 4.65, 3.88, 0.49, m.darkMetal, noSolid);
    kit.collide(sx * 4.65, 1.92, 0.28, 0.28, 3.8);
  }

  kit.box(10.20, 0.26, 3.62, 0, 4.02, 0.61, m.darkMetal, noSolid);
  kit.box(10.28, 0.14, 0.12, 0, 4.08, 2.40, m.terracotta, noSolid);
  kit.box(10.28, 0.08, 0.08, 0, 4.18, 2.42, m.goldMetal, noSolid);

  // Warm cedar slatted soffit under the cantilevered canopy
  kit.box(9.40, 0.06, 3.46, 0, 3.86, 0.53, m.wood, noSolid);
  for (const bx of [-2.8, 0, 2.8]) {
    kit.box(0.14, 0.10, 3.49, bx, 3.80, 0.545, m.woodLight, noSolid);
  }

  // Marquee backing & main Latitude Market sign
  kit.box(5.04, 0.96, 0.14, 0, 4.54, 2.34, m.darkMetal, noSolid);
  kit.sign('LATITUDE MARKET', "GLOBAL STREET FOOD • 38°32'N 121°45'W", 4.80, 0.84, 0, 4.54, 2.44, {
    bg: '#261812',
    fg: '#ffbe3d',
    subColor: '#f7efe2',
    border: '#c96c4d',
    emissive: true,
  });

  // =========================================================================
  // 4. HANGING SPHERICAL GLOBE PAPER LANTERNS UNDER SOFFIT (15 prims, dynamic)
  // =========================================================================
  const dyn = { dynamic: true, solid: false };
  const anchorY = 3.83;
  const lanternZ = 1.92;

  /** @type {Array<{ ax: number, L: number, r: number, phase: number, freq: number, mat: import('./types.js').MaterialKey }>} */
  const lanternSpecs = [
    { ax: -3.4, L: 0.46, r: 0.20, phase: 0.2, freq: 1.35, mat: m.neonGold },
    { ax: -1.7, L: 0.58, r: 0.21, phase: 1.4, freq: 1.15, mat: m.windowWarm },
    { ax: 0, L: 0.42, r: 0.24, phase: 2.3, freq: 1.25, mat: m.neonGold },
    { ax: 1.7, L: 0.56, r: 0.21, phase: 3.1, freq: 1.18, mat: m.windowWarm },
    { ax: 3.4, L: 0.48, r: 0.20, phase: 4.2, freq: 1.32, mat: m.neonGold },
  ];

  const lanterns = lanternSpecs.map((spec) => {
    const cord = kit.cyl(0.012, 0.012, spec.L, spec.ax, anchorY - spec.L * 0.5, lanternZ, m.darkMetal, {
      ...dyn,
      segs: 6,
    });
    const globe = kit.sphere(spec.r, spec.ax, anchorY - spec.L - spec.r, lanternZ, spec.mat, {
      ...dyn,
      segs: 12,
    });
    const collar = kit.cyl(
      0.055,
      0.035,
      0.05,
      spec.ax,
      anchorY - spec.L - 2 * spec.r - 0.025,
      lanternZ,
      m.goldMetal,
      { ...dyn, segs: 8 },
    );
    return {
      ax: spec.ax,
      L: spec.L,
      r: spec.r,
      phase: spec.phase,
      freq: spec.freq,
      cord,
      globe,
      collar,
    };
  });

  // =========================================================================
  // 5. ROLLING STREET-FOOD MARKET CART: DIM-SUM, RAMEN & THAI BOBA (21 prims)
  // =========================================================================
  const cx = 0;
  const cz = 1.38;

  // Cedar cart body, butcher-block top, terracotta apron & push handle
  kit.box(1.92, 0.72, 0.82, cx, 0.64, cz, m.wood, noSolid);
  kit.box(2.04, 0.07, 0.94, cx, 1.035, cz, m.woodLight, noSolid);
  kit.box(1.80, 0.42, 0.04, cx, 0.66, cz + 0.43, m.terracotta, noSolid);
  kit.cyl(0.025, 0.025, 0.64, cx - 1.04, 0.96, cz, m.steel, {
    ...noSolid,
    rx: Math.PI / 2,
    segs: 8,
  });

  // Four caster wheels beneath the rolling market cart
  for (const wx of [cx - 0.82, cx + 0.82]) {
    for (const wz of [cz - 0.36, cz + 0.36]) {
      kit.cyl(0.11, 0.11, 0.06, wx, 0.19, wz, m.darkMetal, {
        ...noSolid,
        rx: Math.PI / 2,
        segs: 12,
      });
    }
  }

  // Stacked steaming bamboo dim-sum baskets on left counter
  kit.cyl(0.16, 0.16, 0.11, -0.58, 1.125, 1.36, m.woodLight, { ...noSolid, segs: 14 });
  kit.cyl(0.158, 0.158, 0.11, -0.58, 1.24, 1.36, m.ochre, { ...noSolid, segs: 14 });
  kit.cone(0.165, 0.08, -0.58, 1.335, 1.36, m.woodLight, { ...noSolid, segs: 14 });

  const steamA = kit.sphere(0.06, -0.58, 1.44, 1.36, m.white, { ...dyn, segs: 8 });
  const steamB = kit.sphere(0.075, -0.56, 1.60, 1.36, m.white, { ...dyn, segs: 8 });

  // Twin ceramic ramen bowls with golden broth & resting chopsticks
  kit.cyl(0.125, 0.075, 0.09, 0.02, 1.115, 1.44, m.terracotta, { ...noSolid, segs: 14 });
  kit.cyl(0.115, 0.115, 0.02, 0.02, 1.155, 1.44, m.ochre, { ...noSolid, segs: 14 });
  kit.cyl(0.12, 0.07, 0.09, 0.34, 1.115, 1.34, m.navy, { ...noSolid, segs: 14 });
  kit.cyl(0.11, 0.11, 0.02, 0.34, 1.155, 1.34, m.gold, { ...noSolid, segs: 14 });
  kit.box(0.24, 0.012, 0.016, 0.02, 1.175, 1.44, m.woodLight, { ...noSolid, ry: 0.4 });

  // Thai Iced Tea & Boba pearl dispenser urn on right counter
  kit.cyl(0.14, 0.14, 0.32, 0.72, 1.26, 1.34, m.ember, { ...noSolid, segs: 14 });
  kit.cyl(0.145, 0.145, 0.06, 0.72, 1.11, 1.34, m.espresso, { ...noSolid, segs: 14 });
  kit.cone(0.15, 0.08, 0.72, 1.46, 1.34, m.goldMetal, { ...noSolid, segs: 14 });

  kit.collide(cx, cz, 2.06, 0.96, 1.55);

  // =========================================================================
  // 6. OUTDOOR WOODEN BISTRO DINING TABLES & STOOLS (14 prims)
  // =========================================================================
  for (const sx of [-1, 1]) {
    const tx = sx * 2.85;
    const tz = 1.38;
    kit.cyl(0.26, 0.30, 0.05, tx, 0.135, tz, m.darkMetal, { ...noSolid, segs: 12 });
    kit.cyl(0.045, 0.05, 0.64, tx, 0.48, tz, m.darkMetal, { ...noSolid, segs: 10 });
    kit.cyl(0.56, 0.56, 0.06, tx, 0.83, tz, m.woodLight, { ...noSolid, segs: 16 });

    for (const dx of [-0.72, 0.72]) {
      kit.cyl(0.17, 0.17, 0.05, tx + dx, 0.54, tz, m.wood, { ...noSolid, segs: 10 });
      kit.cyl(0.035, 0.12, 0.42, tx + dx, 0.31, tz, m.darkMetal, { ...noSolid, segs: 8 });
    }
    kit.collide(tx, tz, 1.78, 1.16, 0.95);
  }

  // =========================================================================
  // 7. ARCHITECTURAL WARM PATIO LIGHTING (2 lights)
  // =========================================================================
  kit.light(0xffcc7a, 1.5, 18, 0, 3.25, 1.60);
  kit.light(0xffb45c, 1.05, 12, -4.2, 2.35, 1.15);

  // =========================================================================
  // 8. INTERACTION & GENTLE LANTERN SWAY / STEAM ANIMATION
  // =========================================================================
  kit.interact({
    id: 'LATITUDE_THAI_BOBA',
    lx: 0,
    ly: 0,
    lz: 3.1,
    radius: 3.2,
    holdDurationMs: 850,
    cooldownMs: 6000,
    label: 'Hold E · Grab Thai Iced Tea & Boba Boost',
    effect: 'CAFFEINE',
    title: 'Latitude Global Refuel',
    subtitle: 'UC Davis Student Housing & Dining Services',
    toast: 'Double-sweet Thai Iced Tea with boba pearls (+fast caffeine sprint)!',
    tone: 'orange',
    surgeSpeed: 11,
    surgeSeconds: 7,
  });

  kit.animate((s) => {
    const boost = Math.max(0, Number(s.activeBoost) || 0);

    for (const l of lanterns) {
      const sway = Math.sin(s.time * l.freq + l.phase) * (0.045 + boost * 0.075);
      const sinS = Math.sin(sway);
      const cosS = Math.cos(sway);

      l.cord.setPos(l.ax + 0.5 * l.L * sinS, anchorY - 0.5 * l.L * cosS, lanternZ);
      l.cord.setRot(0, 0, sway);

      const globeDist = l.L + l.r;
      l.globe.setPos(l.ax + globeDist * sinS, anchorY - globeDist * cosS, lanternZ);
      l.globe.setRot(0, 0, sway);

      const collarDist = l.L + 2 * l.r + 0.025;
      l.collar.setPos(l.ax + collarDist * sinS, anchorY - collarDist * cosS, lanternZ);
      l.collar.setRot(0, 0, sway);
    }

    const p1 = (s.time * 0.55) % 1;
    const p2 = (s.time * 0.55 + 0.5) % 1;
    const s1 = 0.65 + Math.sin(p1 * Math.PI) * 0.60;
    const s2 = 0.65 + Math.sin(p2 * Math.PI) * 0.60;

    steamA.setPos(-0.58 + Math.sin(s.time * 2.1) * 0.025, 1.40 + p1 * 0.36, 1.36);
    steamA.setScale(s1, s1 * 0.85, s1);

    steamB.setPos(-0.56 + Math.cos(s.time * 1.9) * 0.03, 1.42 + p2 * 0.38, 1.36);
    steamB.setScale(s2, s2 * 0.85, s2);
  });
}
