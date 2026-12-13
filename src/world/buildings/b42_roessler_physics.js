/**
 * B42: Roessler Hall Physics & Cheeto the Cat Shrine (Physical Sciences District).
 * Mid-century brick & concrete lecture portico with illuminated chalkboard
 * equation vitrine, glass-enclosed swinging brass Foucault pendulum, and
 * campus legend Dr. Cheeto the Physics Cat lounging by his cedar A-frame.
 *
 * Pure BuildingKit module — zero `'three'` imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B42_ROESSLER_PHYSICS',
  slug: 'b42_roessler_physics',
  name: 'Roessler Hall Physics & Cheeto the Cat Shrine',
  district: 'PHYSICAL_SCIENCES',
  campusId: 776,
  origin: Object.freeze({ x: -183.78, z: 535.50, yaw: 1.7936 }),
  detailRadius: 165,
  architecturalStyle: 'Mid-Century Brick Lecture Portico & Campus Physics Cat Sanctuary',
  references: Object.freeze([
    'https://physics.ucdavis.edu/',
    'https://www.ucdavis.edu/news/cheeto-physics-cat',
  ]),
});

/** @param {import('./types.js').BuildingKit} kit */
export function build(kit) {
  const m = kit.mats;
  const noSolid = { solid: false };

  // =========================================================================
  // 1. MID-CENTURY BRICK & CONCRETE LECTURE PORTICO CANOPY
  //    All colliders strictly inside lx in [-5.2 .. 5.2], lz in [0.1 .. 2.2];
  //    architectural returns extend to lz = -1.30 with { solid: false }
  // =========================================================================

  // 1-2. Concrete plaza apron & dark-slate entrance runner (extended to lz=-1.30)
  kit.box(10.4, 0.08, 3.46, 0, 0.04, 0.43, m.concrete, noSolid);
  kit.box(4.60, 0.03, 3.38, 0, 0.09, 0.39, m.concreteDark, noSolid);

  // 3-6. Twin mid-century brick flanking piers & cap stones (extended to lz=-1.30)
  for (const sx of [-1, 1]) {
    kit.box(1.10, 3.60, 2.22, sx * 4.55, 1.84, -0.19, m.brick, noSolid);
    kit.box(1.18, 0.12, 2.26, sx * 4.55, 3.70, -0.17, m.concrete, noSolid);
    kit.collide(sx * 4.55, 0.56, 1.18, 0.80, 3.75);
  }

  // 7-9. Central warm-brick lecture alcove wall, full-width backing & concrete fin ribs
  kit.box(10.2, 3.56, 1.40, 0, 1.82, -0.60, m.brick, noSolid);
  kit.box(3.40, 3.40, 1.81, 0, 1.78, -0.395, m.warmBrick, noSolid);
  kit.box(0.18, 3.44, 1.92, -1.65, 1.80, -0.34, m.concrete, noSolid);
  kit.box(0.18, 3.44, 1.92, 1.65, 1.80, -0.34, m.concrete, noSolid);
  kit.collide(0, 0.34, 3.48, 0.44, 3.50);

  // 10-12. Cantilevered concrete lecture portico canopy, soffit, upper spandrel cheeks & marquee
  kit.box(10.4, 0.24, 3.43, 0, 3.56, 0.415, m.concrete, noSolid);
  kit.box(10.0, 0.05, 3.26, 0, 3.42, 0.33, m.concreteDark, noSolid);
  kit.box(10.46, 0.10, 0.10, 0, 3.64, 2.12, m.darkMetal, noSolid);
  kit.box(5.10, 0.96, 3.39, 0, 4.10, 0.395, m.darkMetal, noSolid);
  kit.box(10.2, 0.88, 1.52, 0, 4.12, -0.54, m.brick, noSolid);
  kit.box(10.4, 0.14, 1.62, 0, 4.63, -0.51, m.concrete, noSolid);
  for (const sx of [-1, 1]) {
    kit.box(0.36, 0.88, 3.36, sx * 5.02, 4.12, 0.38, m.brick, noSolid);
    kit.box(0.42, 0.14, 3.44, sx * 5.02, 4.63, 0.40, m.concrete, noSolid);
  }

  // 13-20. Four brushed-steel portico columns with base collars & soffit return beams
  for (const cx of [-4.85, -1.78, 1.78, 4.85]) {
    kit.cyl(0.11, 0.13, 3.38, cx, 1.77, 1.96, m.steel, { ...noSolid, segs: 12 });
    kit.cyl(0.16, 0.18, 0.16, cx, 0.16, 1.96, m.darkMetal, { ...noSolid, segs: 12 });
    kit.box(0.22, 0.14, 3.26, cx, 3.39, 0.33, m.concreteDark, noSolid);
    kit.collide(cx, 1.96, 0.32, 0.32, 3.4, { circleRadius: 0.18 });
  }

  // Main Roessler Hall Physics marquee sign
  kit.sign('ROESSLER HALL', 'PHYSICS • DR. CHEETO OFFICE HOURS', 4.9, 0.84, 0, 4.10, 2.12, {
    bg: '#0b2341',
    fg: '#ffbf00',
    subColor: '#f4f1ea',
    border: '#d99b26',
    emissive: true,
  });

  // =========================================================================
  // 2. ILLUMINATED CHALKBOARD EQUATION VITRINE
  // =========================================================================

  // 21-29. Concrete plinth, wood chalk tray, green slate, glass cover & chalk props
  kit.box(2.86, 0.72, 0.52, 0, 0.44, 0.62, m.concreteDark, noSolid);
  kit.box(2.74, 0.08, 0.24, 0, 0.84, 0.72, m.wood, noSolid);
  kit.box(2.58, 1.38, 0.08, 0, 1.62, 0.54, m.pubGreen, noSolid);
  kit.box(2.74, 1.54, 0.12, 0, 1.62, 0.50, m.wood, noSolid);
  kit.box(2.68, 1.48, 0.10, 0, 1.62, 0.72, m.glass, noSolid);
  kit.box(2.80, 0.12, 0.34, 0, 2.42, 0.64, m.darkMetal, noSolid);
  kit.box(2.56, 0.05, 0.08, 0, 2.34, 0.66, m.windowWarm, noSolid);
  kit.cyl(0.025, 0.025, 0.18, -0.45, 0.90, 0.76, m.white, {
    ...noSolid,
    rz: Math.PI / 2,
    segs: 8,
  });
  kit.box(0.22, 0.07, 0.09, 0.52, 0.91, 0.76, m.espresso, noSolid);
  kit.collide(0, 0.62, 2.86, 0.54, 2.50);

  // Illuminated quantum & relativity chalkboard vitrine plaque
  kit.sign('E = mc² • ΔpΔx ≥ ℏ/2', 'ROESSLER LECTURE VITRINE • QUANTUM & RELATIVITY', 2.46, 1.24, 0, 1.62, 0.60, {
    bg: '#133324',
    fg: '#f4f1ea',
    subColor: '#9be7ff',
    border: '#b68a5c',
    emissive: true,
  });

  // =========================================================================
  // 3. GLASS-ENCLOSED SWINGING BRASS FOUCAULT PENDULUM (lx: -3.2, lz: 1.0)
  // =========================================================================

  const px = -3.2;
  const pz = 1.0;
  const pivotY = 2.58;
  const cableLen = 1.82;

  // 30-36. Foucault pit plinth, compass dial, brass degree ring & 4 cardinal pegs
  kit.cyl(0.84, 0.90, 0.24, px, 0.20, pz, m.concreteDark, { ...noSolid, segs: 16 });
  kit.cyl(0.70, 0.70, 0.06, px, 0.34, pz, m.navy, { ...noSolid, segs: 24 });
  kit.ring(0.58, 0.68, px, 0.38, pz, m.goldMetal, { ...noSolid, rx: -Math.PI / 2, segs: 24 });
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    kit.cyl(
      0.024,
      0.028,
      0.14,
      px + Math.cos(a) * 0.54,
      0.44,
      pz + Math.sin(a) * 0.54,
      m.goldMetal,
      { ...noSolid, segs: 8 },
    );
  }

  // 37-43. Cylindrical museum glass vitrine, 4 stanchion posts, top crown & brass pivot hub
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      kit.box(0.06, 2.38, 0.06, px + sx * 0.66, 1.52, pz + sz * 0.66, m.darkMetal, noSolid);
    }
  }
  kit.cyl(0.72, 0.72, 2.26, px, 1.48, pz, m.glass, { ...noSolid, segs: 20 });
  kit.cyl(0.80, 0.80, 0.14, px, 2.68, pz, m.darkMetal, { ...noSolid, segs: 20 });
  kit.sphere(0.07, px, pivotY, pz, m.goldMetal, { ...noSolid, segs: 10 });
  kit.collide(px, pz, 1.72, 1.72, 2.75, { circleRadius: 0.88 });

  // 44-46. Swinging Foucault pendulum cable, heavy brass bob & bottom pointer tip
  const pendulumCable = kit.cyl(0.012, 0.012, cableLen, px, pivotY - cableLen * 0.5, pz, m.steel, {
    dynamic: true,
    segs: 8,
    solid: false,
  });
  const pendulumBob = kit.sphere(0.18, px, pivotY - cableLen, pz, m.goldMetal, {
    dynamic: true,
    segs: 14,
    solid: false,
  });
  const pendulumTip = kit.cone(0.055, 0.16, px, pivotY - cableLen - 0.20, pz, m.goldMetal, {
    dynamic: true,
    rx: Math.PI,
    segs: 10,
    solid: false,
  });

  // =========================================================================
  // 4. DR. CHEETO THE PHYSICS CAT & CEDAR A-FRAME SANCTUARY (lx: 3.1, lz: 1.1)
  // =========================================================================

  const hx = 3.25;
  const hz = 0.78;

  // 47-52. Miniature cedar A-frame cat-house, recessed entry, gable & overhanging roof
  kit.box(1.32, 0.10, 1.04, hx, 0.13, hz, m.wood, noSolid);
  kit.box(0.56, 0.54, 0.72, hx, 0.45, hz, m.espresso, noSolid);
  kit.gable(1.18, 0.98, 0.86, hx, 0.18, hz, m.woodLight, noSolid);
  kit.box(1.28, 0.08, 1.04, hx - 0.33, 0.69, hz, m.wood, { ...noSolid, rz: 1.029 });
  kit.box(1.28, 0.08, 1.04, hx + 0.33, 0.69, hz, m.wood, { ...noSolid, rz: -1.029 });
  kit.box(0.14, 0.10, 1.08, hx, 1.19, hz, m.espresso, noSolid);

  // Miniature cedar A-frame nameplate
  kit.sign('DR. CHEETO • TENURED CAT', 'DEPT. OF PHYSICS & ASTRONOMY', 0.92, 0.24, hx, 0.96, 1.28, {
    bg: '#3a2316',
    fg: '#f4c542',
    subColor: '#f4f1ea',
    border: '#d6963a',
    emissive: true,
  });

  // 53-68. Cheeto the Physics Cat lounging at (lx: 3.1, lz: 1.1)
  const cx = 3.1;
  const cz = 1.1;

  kit.sphere(0.24, cx, 0.26, cz, m.ochre, { ...noSolid, sy: 0.78, segs: 14 });
  kit.sphere(0.20, cx - 0.04, 0.28, cz + 0.14, m.ochre, { ...noSolid, sy: 0.86, segs: 12 });
  kit.box(0.28, 0.05, 0.08, cx + 0.01, 0.43, cz - 0.05, m.terracotta, { ...noSolid, ry: 0.15 });
  kit.box(0.26, 0.05, 0.08, cx + 0.02, 0.41, cz - 0.16, m.terracotta, { ...noSolid, ry: 0.15 });
  kit.sphere(0.16, cx - 0.08, 0.45, cz + 0.26, m.ochre, { ...noSolid, sy: 0.92, segs: 12 });
  kit.sphere(0.085, cx - 0.09, 0.42, cz + 0.39, m.white, { ...noSolid, sy: 0.75, segs: 10 });
  kit.sphere(0.025, cx - 0.09, 0.45, cz + 0.46, m.terracotta, { ...noSolid, segs: 8 });
  kit.sphere(0.024, cx - 0.15, 0.49, cz + 0.39, m.darkMetal, { ...noSolid, segs: 8 });
  kit.sphere(0.024, cx - 0.03, 0.49, cz + 0.39, m.darkMetal, { ...noSolid, segs: 8 });
  kit.cone(0.065, 0.13, cx - 0.18, 0.60, cz + 0.25, m.terracotta, { ...noSolid, rz: 0.24, segs: 8 });
  kit.cone(0.065, 0.13, cx + 0.02, 0.60, cz + 0.25, m.terracotta, { ...noSolid, rz: -0.24, segs: 8 });
  kit.sphere(0.065, cx - 0.17, 0.14, cz + 0.32, m.white, { ...noSolid, sy: 0.65, segs: 10 });
  kit.sphere(0.065, cx + 0.01, 0.14, cz + 0.32, m.white, { ...noSolid, sy: 0.65, segs: 10 });
  kit.sphere(0.075, cx + 0.14, 0.14, cz - 0.06, m.white, { ...noSolid, sy: 0.65, segs: 10 });
  kit.cyl(0.13, 0.13, 0.04, cx - 0.07, 0.36, cz + 0.22, m.navy, { ...noSolid, rx: 0.55, segs: 12 });
  kit.cyl(0.036, 0.036, 0.018, cx - 0.09, 0.31, cz + 0.34, m.goldMetal, {
    ...noSolid,
    rx: Math.PI / 2,
    segs: 10,
  });

  // 69-70. Cheeto's wagging animated tail (rooted at rear of torso)
  const tailRootX = cx + 0.06;
  const tailRootY = 0.24;
  const tailRootZ = cz - 0.22;
  const cheetoTail = kit.cyl(0.038, 0.045, 0.34, tailRootX, 0.32, tailRootZ - 0.12, m.ochre, {
    dynamic: true,
    rx: -0.85,
    segs: 10,
    solid: false,
  });
  const cheetoTailTip = kit.sphere(0.042, tailRootX, 0.44, tailRootZ - 0.24, m.white, {
    dynamic: true,
    segs: 8,
    solid: false,
  });

  // 71-74. Stainless steel kibble & water bowls beside Cheeto
  kit.cyl(0.13, 0.16, 0.08, 2.46, 0.12, 1.38, m.steel, { ...noSolid, segs: 14 });
  kit.sphere(0.095, 2.46, 0.14, 1.38, m.espresso, { ...noSolid, sy: 0.42, segs: 10 });
  kit.cyl(0.13, 0.16, 0.08, 2.46, 0.12, 1.68, m.steel, { ...noSolid, segs: 14 });
  kit.cyl(0.11, 0.11, 0.02, 2.46, 0.15, 1.68, m.water, { ...noSolid, segs: 14 });
  kit.collide(3.15, 1.05, 1.75, 1.35, 1.25);

  // =========================================================================
  // 5. ARCHITECTURAL LIGHTING & QUANTUM PURR INTERACTION
  // =========================================================================

  kit.light(0xffd699, 1.4, 16, 0, 3.3, 1.7);
  kit.light(0xffe1a8, 0.9, 10, 3.1, 1.5, 1.3);

  kit.interact({
    id: 'PET_CHEETO_CAT',
    lx: 0,
    ly: 0,
    lz: 3.1,
    radius: 3.2,
    holdDurationMs: 0,
    cooldownMs: 5000,
    label: 'Press E · Pet Cheeto the Physics Cat',
    effect: 'CAFFEINE',
    title: "Cheeto's Quantum Purr",
    subtitle: 'Department of Physics & Astronomy Celebrity',
    toast: 'Purrrrr! Cheeto the Physics Cat blessed your bike with quantum momentum!',
    tone: 'orange',
    surgeSpeed: 10,
    surgeSeconds: 7,
  });

  // =========================================================================
  // 6. FOUCAULT PENDULUM & CHEETO TAIL ANIMATION
  // =========================================================================

  kit.animate((s) => {
    const boost = Math.max(0, Number(s.activeBoost) || 0);

    // Precessing brass Foucault pendulum inside its glass showcase
    const precess = s.time * 0.14;
    const amp = 0.20 + Math.min(0.06, boost * 0.05);
    const theta = Math.sin(s.time * 1.9 + boost * 1.2) * amp;
    const sT = Math.sin(theta);
    const cT = Math.cos(theta);
    const cP = Math.cos(precess);
    const sP = Math.sin(precess);

    const midDist = cableLen * 0.5;
    pendulumCable.setPos(px + midDist * sT * cP, pivotY - midDist * cT, pz + midDist * sT * sP);
    pendulumCable.setRot(0, -precess, theta);

    pendulumBob.setPos(px + cableLen * sT * cP, pivotY - cableLen * cT, pz + cableLen * sT * sP);
    pendulumBob.setRot(0, -precess, theta);

    const tipDist = cableLen + 0.20;
    pendulumTip.setPos(px + tipDist * sT * cP, pivotY - tipDist * cT, pz + tipDist * sT * sP);
    pendulumTip.setRot(0, -precess, Math.PI + theta);

    // Cheeto's wagging tail (faster & perkier when recently petted)
    const wag = Math.sin(s.time * (2.6 + boost * 4.8)) * (0.36 + Math.min(0.24, boost * 0.22));
    const lift = Math.cos(s.time * (1.8 + boost * 2.5)) * 0.08;
    const tailRx = -0.85 + lift;
    const dirX = -Math.sin(wag);
    const dirY = Math.cos(wag) * Math.cos(tailRx);
    const dirZ = Math.cos(wag) * Math.sin(tailRx);

    cheetoTail.setPos(tailRootX + 0.17 * dirX, tailRootY + 0.17 * dirY, tailRootZ + 0.17 * dirZ);
    cheetoTail.setRot(tailRx, 0, wag);

    cheetoTailTip.setPos(tailRootX + 0.34 * dirX, tailRootY + 0.34 * dirY, tailRootZ + 0.34 * dirZ);
  });
}
