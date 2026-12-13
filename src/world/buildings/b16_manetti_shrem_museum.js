/**
 * Jan Shrem and Maria Manetti Shrem Museum of Art (B16)
 * SO-IL & Bohlin Cywinski Jackson Perforated Grand Canopy.
 * Pure BuildingKit module — zero `'three'` imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B16_MANETTI_SHREM_MUSEUM',
  slug: 'b16_manetti_shrem_museum',
  name: 'Jan Shrem and Maria Manetti Shrem Museum of Art',
  district: 'ARTS_QUAD',
  campusId: 1321,
  origin: Object.freeze({ x: 176.4, z: 927.9, yaw: 2.541 }),
  detailRadius: 260,
  architecturalStyle: 'SO-IL & Bohlin Cywinski Jackson Perforated Grand Canopy',
  references: Object.freeze([
    'https://manettishremmuseum.ucdavis.edu/',
    'https://solidobjectives.com/work/shrem-museum-of-art/',
    'https://campusmap.ucdavis.edu/',
  ]),
});

/** @param {import('./types.js').BuildingKit} kit */
export function build(kit) {
  const m = kit.mats;

  // 1-3. Museum forecourt concrete plinth, white terrazzo threshold & steel inlay
  kit.box(9.4, 0.10, 2.40, 0, 0.05, 1.35, m.concrete, { solid: false, receiveShadow: true });
  kit.box(6.4, 0.06, 1.50, 0, 0.13, 0.95, m.white, { solid: false, receiveShadow: true });
  kit.box(5.6, 0.02, 0.12, 0, 0.17, 1.62, m.steel, { solid: false });

  // 4-5. Illuminated museum lobby backdrop & recessed shadow header
  kit.box(5.4, 3.25, 0.18, 0, 1.78, 0.25, m.windowWarm, { solid: false });
  kit.box(5.6, 0.24, 0.34, 0, 3.48, 0.34, m.darkMetal, { solid: false });

  // 6-10. Frameless curved glass gallery entry vestibule (5 faceted arc bays)
  /** @type {Array<[number, number, number, number]>} */
  const glassBays = [
    [-1.98, 0.76, 1.06, -0.52],
    [-1.04, 1.09, 1.08, -0.26],
    [0.0, 1.22, 1.10, 0.0],
    [1.04, 1.09, 1.08, 0.26],
    [1.98, 0.76, 1.06, 0.52],
  ];
  for (const [gx, gz, gw, gry] of glassBays) {
    kit.box(gw, 3.05, 0.06, gx, 1.685, gz, m.glass, { ry: gry, solid: false });
  }

  // 11-15. Minimal stainless glass-door mullions, transom bar & tubular pulls
  for (const sx of [-1, 1]) {
    kit.box(0.05, 3.05, 0.08, sx * 0.55, 1.685, 1.22, m.steel, { solid: false });
  }
  kit.box(2.35, 0.08, 0.14, 0, 2.38, 1.22, m.steel, { solid: false });
  for (const sx of [-1, 1]) {
    kit.cyl(0.025, 0.025, 0.85, sx * 0.14, 1.20, 1.28, m.steel, { segs: 10, solid: false });
  }
  kit.collide(0, 0.72, 5.4, 1.12, 3.6);

  // 16-19. Slender white steel Grand Canopy support columns
  for (const cx of [-4.35, -2.55, 2.55, 4.35]) {
    kit.cyl(0.10, 0.12, 4.35, cx, 2.275, 2.22, m.white, {
      segs: 12,
      solid: false,
      castShadow: true,
    });
    kit.collide(cx, 2.22, 0.30, 0.30, 4.4);
  }

  // 20-24. Curved white steel Grand Canopy transverse extension ribs
  for (const rx of [-4.2, -2.1, 0, 2.1, 4.2]) {
    kit.arch(2.15, 0.42, 0.14, 0.16, rx, 4.42, 1.32, m.white, {
      ry: Math.PI / 2,
      solid: false,
      castShadow: true,
    });
  }

  // 25-31. Sweeping front canopy arch, perforated-lattice purlins & rear tie beam
  kit.arch(9.1, 0.48, 0.16, 0.18, 0, 4.42, 2.32, m.white, {
    solid: false,
    castShadow: true,
  });
  /** @type {Array<[number, number]>} */
  const latticePurlins = [
    [0.45, 4.54],
    [0.88, 4.74],
    [1.32, 4.82],
    [1.76, 4.74],
    [2.20, 4.54],
  ];
  for (const [pz, py] of latticePurlins) {
    kit.box(9.2, 0.09, 0.08, 0, py, pz, m.white, { solid: false, castShadow: true });
  }
  kit.box(9.2, 0.18, 0.20, 0, 4.45, 0.28, m.white, { solid: false });

  // 32-34. Illuminated museum monolith backing, signboard & warm architectural wash light
  kit.box(5.36, 1.08, 0.18, 0, 3.60, 1.68, m.darkMetal, { solid: false });
  kit.sign('MANETTI SHREM MUSEUM', 'CALIFORNIA ART • GRAND CANOPY', 5.2, 0.95, 0, 3.6, 1.8, {
    bg: '#0c121c',
    fg: '#ffffff',
    subColor: '#67e8f9',
    border: '#e2e8f0',
    emissive: true,
  });
  kit.light(0xffe6bd, 1.45, 16, 0, 4.15, 1.95);

  // 35-37. Architectural board-formed concrete gallery bench
  kit.box(1.90, 0.14, 0.56, 3.30, 0.52, 1.65, m.concrete, {
    solid: false,
    castShadow: true,
    receiveShadow: true,
  });
  for (const bx of [2.60, 4.00]) {
    kit.box(0.24, 0.36, 0.44, bx, 0.27, 1.65, m.concreteDark, {
      solid: false,
      castShadow: true,
    });
  }
  kit.collide(3.30, 1.65, 1.90, 0.56, 0.65);

  // 38-48. Wayne Thiebaud / California Funk Art homage polychrome geometric totem
  const tx = 0;
  const tz = 2.05;
  kit.cyl(0.38, 0.42, 0.18, tx, 0.19, tz, m.concreteDark, {
    segs: 16,
    solid: false,
    castShadow: true,
  });
  kit.cyl(0.24, 0.28, 0.72, tx, 0.64, tz, m.steel, {
    segs: 20,
    solid: false,
    castShadow: true,
  });
  kit.cyl(0.05, 0.08, 0.20, tx, 1.08, tz, m.steel, { segs: 12, solid: false });
  kit.collide(tx, tz, 0.84, 0.84, 2.85);

  const cubeA = kit.box(0.34, 0.34, 0.34, tx, 1.38, tz, m.neonCyan, {
    rx: 0.25,
    ry: 0.4,
    dynamic: true,
    solid: false,
    castShadow: true,
  });
  const cubeB = kit.box(0.28, 0.28, 0.28, tx, 1.76, tz, m.neonMagenta, {
    ry: -0.6,
    rz: 0.35,
    dynamic: true,
    solid: false,
    castShadow: true,
  });
  const cubeC = kit.box(0.22, 0.22, 0.22, tx, 2.08, tz, m.neonGold, {
    rx: -0.3,
    ry: 0.8,
    dynamic: true,
    solid: false,
    castShadow: true,
  });

  const iceCone = kit.cone(0.16, 0.36, tx, 2.40, tz, m.ochre, {
    rx: Math.PI,
    segs: 14,
    dynamic: true,
    solid: false,
    castShadow: true,
  });
  const scoopMain = kit.sphere(0.15, tx, 2.62, tz, m.white, {
    segs: 14,
    dynamic: true,
    solid: false,
    castShadow: true,
  });
  const cherry = kit.sphere(0.055, tx, 2.79, tz, m.hotRed, {
    segs: 10,
    dynamic: true,
    solid: false,
  });

  const ringOuter = kit.ring(0.38, 0.44, tx, 1.92, tz, m.teal, {
    rx: 0.95,
    segs: 24,
    dynamic: true,
    solid: false,
  });
  const ringInner = kit.ring(0.29, 0.34, tx, 1.92, tz, m.goldMetal, {
    rx: -0.95,
    segs: 24,
    dynamic: true,
    solid: false,
  });

  // Kinetic totem interaction
  kit.interact({
    id: 'SHREM_ART_TOTEM',
    lx: 0,
    lz: 4.2,
    radius: 4.0,
    holdDurationMs: 0,
    effect: 'SHOWCASE',
    label: 'Press E: Activate California Funk-Art Kinetic Sculpture',
    title: '🎨 GRAND CANOPY PAVILION!',
    subtitle: 'Manetti Shrem Museum • California Pop & Funk Art Spin!',
    toast: '🎨 The outdoor kinetic sculpture spins beneath SO-IL’s 50,000-sq-ft Grand Canopy!',
    tone: 'cyan',
  });

  // Counter-rotating kinetic sculpture animation (activeBoost speeds up spin & float)
  let phase = 0;
  kit.animate((s) => {
    const dt = Math.min(Math.max(s.dt || 0, 0), 0.1);
    const boost = Math.max(0, s.activeBoost || 0);
    phase += dt * (0.75 + boost * 3.8);

    const floatAmp = 0.025 + boost * 0.055;
    const coneBob = Math.sin(phase * 1.4) * floatAmp;

    cubeA.setRot(0.25 + Math.sin(phase * 0.7) * 0.15, phase * 0.9, 0);
    cubeB.setRot(0, -phase * 1.45, 0.35 + Math.cos(phase * 0.8) * 0.15);
    cubeC.setRot(-0.3 + Math.sin(phase * 1.1) * 0.18, phase * 2.1, 0);

    iceCone.setPos(tx, 2.40 + coneBob, tz);
    iceCone.setRot(Math.PI + Math.sin(phase * 0.9) * 0.08, phase * 1.2, 0);
    scoopMain.setPos(tx, 2.62 + coneBob, tz);
    scoopMain.setRot(0, -phase * 1.1, 0);
    cherry.setPos(tx, 2.79 + coneBob * 1.15, tz);

    const pulse = 1 + boost * 0.16 * (0.5 + 0.5 * Math.sin(s.time * 7.5));
    cherry.setScale(pulse, pulse, pulse);

    ringOuter.setRot(0.95 + Math.sin(phase * 0.6) * 0.16, phase * 1.15, Math.cos(phase * 0.5) * 0.12);
    ringInner.setRot(-0.95 + Math.cos(phase * 0.75) * 0.16, -phase * 1.7, Math.sin(phase * 0.65) * 0.14);
  });
}
