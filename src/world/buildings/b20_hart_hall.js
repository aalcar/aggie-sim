/**
 * B20: Hart Hall (1928 Spanish Colonial Revival Courtyard).
 *
 * Designed by UC Davis supervising architect William C. Hays in 1928 (originally
 * the Animal Science Building, later renamed George Hart Hall in 1983).
 * Features a carved-stucco arched entry portal with spiral pilasters and a
 * terracotta barrel-tile eave hood, wrought-iron courtyard lantern sconces,
 * tiled courtyard benches, and an octagonal Talavera-accented wishing fountain
 * centered at (lx: 0, lz: 1.85) with an animated water-jet plume.
 *
 * Pure BuildingKit module — zero `'three'` imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B20_HART_HALL',
  slug: 'b20_hart_hall',
  name: 'Hart Hall (1928 Spanish Colonial Revival Courtyard)',
  district: 'CENTRAL_CAMPUS',
  campusId: 182,
  origin: Object.freeze({ x: -95.58, z: 124.49, yaw: 1.7881 }),
  detailRadius: 240,
  architecturalStyle: '1928 William C. Hays Spanish Colonial / Mediterranean Revival',
  references: Object.freeze([
    'https://localwiki.org/davis/Hart_Hall',
    'https://campusmap.ucdavis.edu/',
  ]),
});

/**
 * Builds the Hart Hall 1928 Spanish Colonial Revival arched courtyard portal,
 * spiral pilasters, terracotta barrel-tile eave hood, upper Mediterranean Revival
 * facade bays, wrought-iron sconces, tiled benches, and animated wishing fountain.
 *
 * @param {import('./types.js').BuildingKit} kit
 */
export function build(kit) {
  const m = kit.mats;
  const noSolid = { solid: false };

  // 1. Courtyard sandstone plinth & terracotta threshold runner (socketed to lz = -1.2m)
  kit.box(13.6, 0.08, 3.65, 0, 0.04, 0.625, m.sandstone, noSolid);
  kit.box(5.80, 0.05, 2.32, 0, 0.105, -0.04, m.terracotta, noSolid);

  // 2. Carved-stucco Spanish Colonial Revival arched entry portal & oak doors (socketed to lz = -1.2m)
  kit.box(4.80, 4.85, 1.56, 0, 2.505, -0.42, m.stucco, noSolid);
  kit.box(2.20, 3.15, 0.22, 0, 1.705, 0.32, m.espresso, noSolid);
  kit.box(0.06, 2.60, 0.08, 0, 1.44, 0.44, m.darkMetal, noSolid);
  kit.arch(2.44, 1.22, 0.32, 1.85, 0, 2.48, -0.275, m.stuccoTrim, noSolid);
  kit.arch(2.86, 1.44, 0.22, 1.93, 0, 2.48, -0.235, m.terracotta, noSolid);
  kit.box(0.28, 0.36, 0.56, 0, 3.92, 0.50, m.sandstone, noSolid);

  // 3. Flanking spiral (Solomonic) pilasters on carved sandstone pedestals (socketed to lz = -1.2m)
  for (const side of [-1, 1]) {
    const px = side * 1.52;
    const pz = 0.54;
    kit.box(0.54, 0.46, 1.97, px, 0.36, -0.215, m.sandstone, noSolid);
    kit.cyl(0.14, 0.16, 2.12, px, 1.65, pz, m.stuccoTrim, { segs: 12, solid: false });
    for (const sy of [1.22, 2.04]) {
      kit.ring(0.145, 0.195, px, sy, pz, m.sandstone, {
        rx: 1.05,
        rz: side * 0.42,
        segs: 16,
        solid: false,
      });
    }
    kit.box(0.50, 0.24, 1.97, px, 2.83, -0.215, m.stuccoTrim, noSolid);
  }
  kit.collide(0, 0.44, 4.80, 0.64, 5.00);

  // 4. Carved "HART HALL • EST. 1928" frieze & terracotta barrel-tile eave hood (socketed to lz = -1.2m)
  kit.box(5.40, 0.72, 1.85, 0, 4.44, -0.275, m.stuccoTrim, noSolid);
  kit.box(5.16, 0.38, 1.85, 0, 4.98, -0.275, m.stucco, noSolid);
  kit.sign(
    'HART HALL • EST. 1928',
    'WILLIAM C. HAYS • SPANISH COLONIAL REVIVAL',
    4.30,
    0.58,
    0,
    4.44,
    0.68,
    {
      bg: '#3B2316',
      fg: '#F4D078',
      subColor: '#F3E5D0',
      border: '#C99642',
      emissive: true,
    },
  );
  kit.box(5.80, 0.22, 2.30, 0, 5.21, -0.05, m.terracotta, { rx: 0.28, solid: false });
  for (const tx of [-2.40, -1.60, -0.80, 0, 0.80, 1.60, 2.40]) {
    kit.cyl(0.08, 0.08, 2.32, tx, 5.33, -0.03, m.terracotta, {
      rx: Math.PI / 2 + 0.28,
      segs: 8,
      solid: false,
    });
  }

  // 4b. Flanking ground-floor arched Spanish Revival wing bays & upper facade (h = 13.4m, socketed to -1.2m)
  kit.box(13.4, 12.90, 1.38, 0, 6.53, -0.51, m.stucco, noSolid);
  for (const side of [-1, 1]) {
    // Full-height framing corner pilasters
    kit.box(0.68, 12.90, 1.56, side * 6.45, 6.53, -0.42, m.stuccoTrim, noSolid);
    kit.box(0.76, 0.36, 1.64, side * 6.45, 0.26, -0.38, m.sandstone, noSolid);
    kit.box(0.76, 0.28, 1.64, side * 6.45, 12.88, -0.38, m.stuccoTrim, noSolid);

    // Ground-floor courtyard windows behind benches
    const wx = side * 4.55;
    kit.box(1.56, 2.10, 0.10, wx, 2.35, 0.20, m.windowWarm, noSolid);
    kit.arch(1.74, 0.88, 0.20, 1.48, wx, 3.00, -0.46, m.stuccoTrim, noSolid);
    kit.box(1.78, 0.14, 1.52, wx, 1.24, -0.44, m.sandstone, noSolid);
    kit.box(0.06, 2.10, 0.10, wx, 2.35, 0.22, m.darkMetal, noSolid);
  }

  // Horizontal stringcourses & 2nd/3rd-story Mediterranean Revival arched windows
  for (const by of [5.58, 9.35]) {
    kit.box(13.5, 0.22, 1.58, 0, by, -0.41, m.stuccoTrim, noSolid);
  }
  for (const wy of [7.45, 11.10]) {
    for (const wx of [-4.55, 0, 4.55]) {
      const ww = wx === 0 ? 2.10 : 1.48;
      kit.box(ww, 2.05, 0.10, wx, wy, 0.20, m.windowWarm, noSolid);
      kit.arch(ww + 0.18, 0.92, 0.20, 1.48, wx, wy + 0.65, -0.46, m.stuccoTrim, noSolid);
      kit.box(ww + 0.24, 0.14, 1.54, wx, wy - 1.08, -0.43, m.sandstone, noSolid);
      kit.box(0.06, 2.05, 0.10, wx, wy, 0.22, m.darkMetal, noSolid);
    }
  }

  // Rooftop Spanish Colonial cornice & terracotta tile parapet coping (h = 13.4m)
  kit.box(13.7, 0.30, 1.72, 0, 13.02, -0.34, m.stuccoTrim, noSolid);
  kit.box(13.9, 0.22, 1.88, 0, 13.30, -0.26, m.terracotta, { rx: 0.16, solid: false });

  // 5. Wrought-iron courtyard lantern sconces flanking the arched portal
  for (const side of [-1, 1]) {
    const sx = side * 2.18;
    kit.box(0.10, 0.10, 0.34, sx, 2.75, 0.48, m.darkMetal, noSolid);
    kit.sphere(0.14, sx, 2.54, 0.60, m.windowWarm, { segs: 10, solid: false });
    kit.cone(0.18, 0.16, sx, 2.72, 0.60, m.darkMetal, { segs: 6, solid: false });
  }

  // 6. Octagonal Talavera-accented wishing fountain centered at (lx: 0, lz: 1.85)
  const fz = 1.85;
  kit.cyl(0.60, 0.62, 0.42, 0, 0.25, fz, m.stuccoTrim, { segs: 8, solid: false });
  kit.cyl(0.615, 0.615, 0.16, 0, 0.28, fz, m.teal, { segs: 8, solid: false });
  kit.ring(0.46, 0.62, 0, 0.465, fz, m.terracotta, {
    rx: -Math.PI / 2,
    segs: 8,
    solid: false,
  });
  kit.cyl(0.50, 0.50, 0.06, 0, 0.41, fz, m.water, { segs: 8, solid: false });
  kit.cyl(0.11, 0.15, 0.54, 0, 0.68, fz, m.sandstone, { segs: 8, solid: false });
  kit.cyl(0.28, 0.12, 0.15, 0, 0.96, fz, m.stuccoTrim, { segs: 8, solid: false });
  kit.cyl(0.045, 0.075, 0.16, 0, 1.10, fz, m.bronze, { segs: 10, solid: false });
  kit.collide(0, fz, 1.24, 1.24, 1.18, { circleRadius: 0.62 });

  // Dynamic sparkling water-jet plume + orbiting spray droplets
  const plumeCore = kit.cyl(0.04, 0.065, 0.54, 0, 1.45, fz, m.neonCyan, {
    segs: 10,
    dynamic: true,
    solid: false,
  });
  const plumeCrown = kit.sphere(0.085, 0, 1.72, fz, m.water, {
    segs: 10,
    dynamic: true,
    solid: false,
  });
  const droplets = [0, 1, 2].map((i) => {
    const angle = (i * Math.PI * 2) / 3;
    return kit.sphere(
      0.045,
      Math.cos(angle) * 0.24,
      1.35,
      fz + Math.sin(angle) * 0.24,
      m.neonCyan,
      { segs: 8, dynamic: true, solid: false },
    );
  });

  // 7. Tiled Spanish courtyard benches (west & east flanks)
  for (const side of [-1, 1]) {
    const bx = side * 4.55;
    const bz = 1.65;
    kit.box(1.92, 0.36, 0.52, bx, 0.26, bz, m.stuccoTrim, noSolid);
    kit.box(2.10, 0.09, 0.62, bx, 0.485, bz, m.terracotta, noSolid);
    kit.box(2.04, 0.44, 0.10, bx, 0.75, bz - 0.24, m.teal, noSolid);
    for (const armSide of [-1, 1]) {
      kit.box(0.14, 0.34, 0.56, bx + armSide * 0.96, 0.66, bz, m.stuccoTrim, noSolid);
    }
    kit.collide(bx, bz, 2.12, 0.66, 0.98);
  }

  // 8. Warm courtyard portal wash light
  kit.light(0xffd28a, 1.6, 16, 0, 3.65, 1.25);

  // 9. Fountain wish interaction
  kit.interact({
    id: 'HART_FOUNTAIN_WISH',
    lx: 0,
    lz: 4.2,
    radius: 3.8,
    holdDurationMs: 700,
    effect: 'CHIME',
    label: 'Hold E: Make a Good-Luck Wish at Hart Hall Spanish Fountain',
    title: '⛲ HART HALL FOUNTAIN WISH!',
    subtitle: '1928 Spanish Colonial Revival • A+ Midterm Karma!',
    toast: '⛲ Tossed a lucky token into Hart Hall’s 1928 Spanish Revival fountain!',
    tone: 'cyan',
  });

  // 10. Animated water-jet plume & orbiting droplets (activeBoost surges plume height)
  kit.animate((s) => {
    const boost = s.activeBoost || 0;
    const plumeScaleY = (1 + 0.16 * Math.sin(s.time * 5.2)) * (1 + 0.85 * boost);
    const plumeScaleXZ = 1 + 0.28 * boost;
    const plumeHeight = 0.54 * plumeScaleY;

    plumeCore.setScale(plumeScaleXZ, plumeScaleY, plumeScaleXZ);
    plumeCore.setPos(0, 1.18 + plumeHeight * 0.5, fz);

    const crownPulse = (0.92 + 0.22 * Math.sin(s.time * 6.4)) * (1 + 0.45 * boost);
    plumeCrown.setScale(crownPulse, crownPulse, crownPulse);
    plumeCrown.setPos(0, 1.18 + plumeHeight, fz);

    for (let i = 0; i < droplets.length; i++) {
      const phase = (s.time * (0.95 + 0.75 * boost) + i / droplets.length) % 1;
      const angle = s.time * (1.4 + 1.8 * boost) + (i * Math.PI * 2) / droplets.length;
      const arcR = 0.08 + phase * (0.34 + 0.10 * boost);
      const arcY = 1.18 + 4 * phase * (1 - phase) * (0.68 + 0.55 * boost) - phase * 0.65;
      const dropScale = (0.75 + 0.35 * Math.sin(phase * Math.PI)) * (1 + 0.35 * boost);
      droplets[i].setScale(dropScale, dropScale, dropScale);
      droplets[i].setPos(Math.cos(angle) * arcR, arcY, fz + Math.sin(angle) * arcR);
    }
  });
}
