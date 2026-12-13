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
  origin: Object.freeze({ x: 176.4, z: 927.9, yaw: 2.5413 }),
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

  // 1-3. Full 11.1m museum forecourt concrete plinth, white terrazzo threshold & steel inlay (lz = -1.2)
  kit.box(11.10, 0.10, 3.75, 0, 0.05, 0.675, m.concrete, { solid: false, receiveShadow: true });
  kit.box(6.60, 0.06, 2.90, 0, 0.13, 0.25, m.white, { solid: false, receiveShadow: true });
  kit.box(5.6, 0.02, 0.12, 0, 0.17, 1.62, m.steel, { solid: false });

  // 4-5. Solid vestibule backing shell, illuminated lobby backdrop & shadow header (lz = -1.2)
  kit.box(5.40, 3.40, 1.36, 0, 1.85, -0.52, m.darkMetal, { solid: false });
  kit.box(5.20, 3.25, 0.20, 0, 1.78, 0.26, m.windowWarm, { solid: false });
  kit.box(5.60, 0.28, 1.71, 0, 3.50, -0.345, m.darkMetal, { solid: false });

  // Side return cheeks & full 11.1m x 7.4m board-formed concrete gallery walls (lz = -1.2)
  for (const sx of [-1, 1]) {
    kit.box(0.22, 3.50, 1.90, sx * 2.48, 1.86, -0.25, m.darkMetal, { solid: false });
    kit.box(3.05, 7.40, 1.46, sx * 4.025, 3.70, -0.47, m.concrete, { solid: false });
    kit.box(0.18, 7.46, 1.56, sx * 5.46, 3.73, -0.42, m.concreteDark, { solid: false });
    for (const ry of [3.55, 4.45, 7.35]) {
      kit.box(3.08, 0.10, 1.52, sx * 4.025, ry, -0.44, m.steel, { solid: false });
    }
  }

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

  // 16-19. Slender white steel Grand Canopy support columns spanning full 11.1m forecourt
  for (const cx of [-5.10, -2.55, 2.55, 5.10]) {
    kit.cyl(0.10, 0.12, 4.35, cx, 2.275, 2.22, m.white, {
      segs: 12,
      solid: false,
      castShadow: true,
    });
    kit.collide(cx, 2.22, 0.30, 0.30, 4.4);
  }

  // 20-24. Curved white steel Grand Canopy transverse extension ribs & full soffit tie-ins (lz = -1.2)
  for (const rx of [-5.35, -3.55, -1.80, 0, 1.80, 3.55, 5.35]) {
    kit.arch(2.15, 0.42, 0.14, 0.16, rx, 4.42, 1.32, m.white, {
      ry: Math.PI / 2,
      solid: false,
      castShadow: true,
    });
    kit.box(0.16, 0.22, 3.58, rx, 4.45, 0.59, m.white, { solid: false });
  }
  for (const sx of [-1, 1]) {
    kit.box(0.18, 0.24, 3.58, sx * 5.46, 4.45, 0.59, m.white, { solid: false });
  }

  // 25-31. Sweeping 11.1m front canopy arch, perforated-lattice purlins & rear tie beam (lz = -1.2)
  kit.arch(10.90, 0.48, 0.16, 0.18, 0, 4.42, 2.32, m.white, {
    solid: false,
    castShadow: true,
  });
  /** @type {Array<[number, number]>} */
  const latticePurlins = [
    [-0.95, 4.54],
    [-0.48, 4.54],
    [0.00, 4.54],
    [0.45, 4.54],
    [0.88, 4.74],
    [1.32, 4.82],
    [1.76, 4.74],
    [2.20, 4.54],
  ];
  for (const [pz, py] of latticePurlins) {
    kit.box(11.10, 0.09, 0.08, 0, py, pz, m.white, { solid: false, castShadow: true });
  }
  kit.box(11.10, 0.24, 1.60, 0, 4.45, -0.40, m.white, { solid: false });

  // 31b. Upper 7.4m clerestory glass gallery & full 11.1m Shrem perforated canopy soffit tie-in (lz = -1.2)
  kit.box(6.20, 2.35, 1.46, 0, 5.95, -0.47, m.windowWarm, { solid: false });
  kit.box(6.20, 2.35, 0.08, 0, 5.95, 0.29, m.glass, { solid: false });
  for (const mx of [-2.05, 0, 2.05]) {
    kit.box(0.08, 2.40, 1.56, mx, 5.95, -0.42, m.steel, { solid: false });
  }
  kit.box(11.10, 0.18, 2.45, 0, 7.36, 0.025, m.white, { solid: false });
  kit.box(11.10, 0.24, 0.18, 0, 7.44, 1.18, m.steel, { solid: false });
  for (const rx of [-5.40, -3.60, -1.80, 0, 1.80, 3.60, 5.40]) {
    kit.box(0.14, 0.26, 2.50, rx, 7.62, 0.05, m.white, { solid: false });
  }
  for (const pz of [-0.85, -0.35, 0.15, 0.65, 1.15]) {
    kit.box(11.10, 0.09, 0.09, 0, 7.82, pz, m.white, { solid: false });
  }

  // 32-34. Illuminated museum monolith backing, canopy hanger struts, signboard & warm wash light
  kit.box(5.36, 1.08, 0.18, 0, 3.60, 1.68, m.darkMetal, { solid: false });
  for (const sx of [-1, 1]) {
    kit.box(0.14, 0.20, 2.95, sx * 2.55, 4.18, 0.275, m.darkMetal, { solid: false });
  }
  kit.box(5.36, 0.16, 1.85, 0, 4.22, 0.85, m.darkMetal, { solid: false });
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
