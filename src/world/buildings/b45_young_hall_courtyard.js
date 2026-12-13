/**
 * Young Hall Psychology & Cognitive Courtyard — Architectural Module B45.
 *
 * East Quad academic courtyard arcade pairing warm Yolo stucco and
 * terracotta-coped colonnade arches with timber-and-iron seminar tables,
 * olive and rosemary planter troughs, and an interactive counter-rotating
 * optical-illusion Moiré perceptual rotor celebrating UC Davis Psychology
 * and Cognitive Neuroscience.
 *
 * Pure BuildingKit module — zero runtime `'three'` imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B45_YOUNG_HALL_COURTYARD',
  slug: 'b45_young_hall_courtyard',
  name: 'Young Hall Psychology & Cognitive Courtyard',
  district: 'EAST_QUAD',
  campusId: 205,
  origin: Object.freeze({ x: 149.22, z: -79.90, yaw: -2.9220 }),
  detailRadius: 160,
  architecturalStyle: 'Classic East-Quad Stucco Arcade & Perceptual Kinetic Sculpture',
  references: Object.freeze([
    'https://psychology.ucdavis.edu/',
    'https://cogsci.ucdavis.edu/',
  ]),
});

/**
 * Builds the Young Hall courtyard portico, planters, seminar tables, and
 * counter-rotating Moiré perceptual rotor. All colliders stay strictly
 * within `lx in [-5.2 .. 5.2]`, `lz in [0.1 .. 2.2]`.
 *
 * @param {import('./types.js').BuildingKit} kit
 */
export function build(kit) {
  const m = kit.mats;
  const noSolid = { solid: false };

  // =========================================================================
  // 1. COURTYARD APRON, ENTRY WALL & EAST-QUAD STUCCO ARCHED PORTICO
  // =========================================================================

  // 1-2. Concrete courtyard apron (socketed to lz = -1.30) & inlaid sandstone ceremonial runner
  kit.box(10.2, 0.08, 3.50, 0, 0.04, 0.45, m.concrete, noSolid);
  kit.box(3.8, 0.02, 2.12, 0, 0.09, 1.06, m.sandstone, noSolid);

  // 3-8. Stucco arcade back wall, socketed backing core, glazed seminar entrance & corridor windows
  kit.box(8.8, 3.6, 0.22, 0, 1.84, 0.26, m.stucco, { solid: true, collideH: 3.8 });
  kit.box(9.4, 4.3, 1.56, 0, 2.19, -0.52, m.stucco, noSolid);
  kit.box(2.5, 2.75, 0.08, 0, 1.46, 0.39, m.windowWarm, noSolid);
  kit.box(0.08, 2.3, 0.08, 0, 1.24, 0.43, m.darkMetal, noSolid);
  kit.box(2.54, 0.08, 0.09, 0, 2.38, 0.43, m.darkMetal, noSolid);
  for (const sx of [-1, 1]) {
    kit.box(1.1, 1.7, 0.06, sx * 2.9, 1.75, 0.39, m.windowWarm, noSolid);
  }

  // 9-20. Four East-Quad stucco arcade piers with sandstone plinths, capitals & rear socketed returns
  for (const px of [-4.3, -1.65, 1.65, 4.3]) {
    kit.box(0.64, 0.24, 0.64, px, 0.2, 1.48, m.sandstone, noSolid);
    kit.box(0.54, 2.9, 0.54, px, 1.53, 1.48, m.stucco, { solid: true, collideH: 3.2 });
    kit.box(0.66, 0.16, 0.66, px, 3.06, 1.48, m.stuccoTrim, noSolid);
    // Engaged rear pilasters & transverse spandrel beams tying back to lz = -1.30
    kit.box(0.52, 3.06, 1.68, px, 1.61, -0.46, m.stucco, noSolid);
    kit.box(0.64, 0.24, 1.70, px, 0.20, -0.45, m.sandstone, noSolid);
    kit.box(0.64, 0.16, 1.70, px, 3.06, -0.45, m.stuccoTrim, noSolid);
    kit.box(0.46, 0.90, 2.95, px, 3.80, 0.175, m.stucco, noSolid);
  }

  // Flanking East-Quad stucco side wing walls (socketed to lz = -1.30; front colliders only)
  for (const sx of [-1, 1]) {
    const wx = sx * 4.55;
    kit.box(0.44, 4.30, 2.95, wx, 2.19, 0.175, m.stucco, noSolid);
    kit.box(0.54, 0.24, 3.05, wx, 0.20, 0.175, m.sandstone, noSolid);
    kit.box(0.54, 0.16, 3.05, wx, 3.06, 0.175, m.stuccoTrim, noSolid);
    kit.collide(wx, 0.82, 0.46, 1.34, 4.3);
  }

  // 21-23. Triple arched portico (wide central arch + flanking colonnade bays)
  kit.arch(3.3, 1.55, 0.36, 0.52, 0, 2.65, 1.48, m.stucco, noSolid);
  for (const sx of [-1, 1]) {
    kit.arch(2.65, 1.25, 0.34, 0.52, sx * 2.975, 2.65, 1.48, m.stucco, noSolid);
  }

  // 24-27. Portico soffit slab, frieze beam, stuccoTrim cornice & terracotta roof coping (all socketed to lz = -1.30)
  kit.box(9.0, 0.08, 2.98, 0, 4.22, 0.19, m.stuccoTrim, noSolid);
  kit.box(9.4, 0.42, 3.04, 0, 4.46, 0.22, m.stucco, noSolid);
  kit.box(9.6, 0.12, 3.12, 0, 4.72, 0.26, m.stuccoTrim, noSolid);
  kit.box(9.8, 0.24, 3.20, 0, 4.90, 0.30, m.terracotta, noSolid);

  // =========================================================================
  // 2. YOUNG HALL MARQUEE SIGN & ARCHITECTURAL LIGHTING
  // =========================================================================

  // 27. Dark-metal sign backing plate mounted on the central portico frieze
  kit.box(4.8, 0.92, 0.08, 0, 3.88, 1.82, m.darkMetal, noSolid);
  kit.sign('YOUNG HALL', 'PSYCHOLOGY • COGNITIVE NEUROSCIENCE', 4.6, 0.8, 0, 3.88, 1.88, {
    bg: '#022851',
    fg: '#ffbf00',
    subColor: '#f4f1ea',
    border: '#d4a24c',
    emissive: true,
  });

  kit.light(0xffd799, 1.45, 15, 0, 3.45, 1.85);
  kit.light(0x66e0ff, 0.85, 8, 0, 2.1, 1.85);

  // =========================================================================
  // 3. OLIVE & ROSEMARY PLANTER TROUGHS (LEFT & RIGHT COURTYARD BAYS)
  // =========================================================================

  // 28-39. Twin sandstone & terracotta planter troughs with canopyGreen shrubs
  for (const sx of [-1, 1]) {
    const px = sx * 3.0;
    const pz = 0.72;
    kit.box(1.5, 0.46, 0.56, px, 0.31, pz, m.sandstone, { solid: true, collideH: 0.65 });
    kit.box(1.58, 0.07, 0.64, px, 0.57, pz, m.terracotta, noSolid);
    kit.box(1.36, 0.04, 0.44, px, 0.56, pz, m.espresso, noSolid);
    kit.sphere(0.28, px, 0.76, pz, m.canopyGreen, { sy: 0.85, segs: 10, ...noSolid });
    kit.sphere(0.2, px - 0.42, 0.7, pz, m.canopyGreen, { sy: 0.9, segs: 8, ...noSolid });
    kit.sphere(0.2, px + 0.42, 0.7, pz, m.canopyGreen, { sy: 0.9, segs: 8, ...noSolid });
  }

  // =========================================================================
  // 4. TIMBER & WROUGHT-IRON OUTDOOR SEMINAR TABLES & BENCHES
  // =========================================================================

  // 40-53. Flanking outdoor seminar tables, iron trestles & timber benches
  for (const sx of [-1, 1]) {
    const tx = sx * 3.0;
    const tz = 1.9;
    kit.box(1.32, 0.06, 0.54, tx, 0.78, tz, m.wood, noSolid);
    kit.box(0.06, 0.72, 0.46, tx - 0.5, 0.4, tz, m.darkMetal, noSolid);
    kit.box(0.06, 0.72, 0.46, tx + 0.5, 0.4, tz, m.darkMetal, noSolid);
    kit.box(1.04, 0.05, 0.05, tx, 0.28, tz, m.darkMetal, noSolid);

    kit.box(1.24, 0.05, 0.28, tx, 0.46, 1.48, m.woodLight, noSolid);
    kit.box(0.06, 0.42, 0.24, tx - 0.46, 0.25, 1.48, m.darkMetal, noSolid);
    kit.box(0.06, 0.42, 0.24, tx + 0.46, 0.25, 1.48, m.darkMetal, noSolid);

    kit.collide(tx, 1.76, 1.38, 0.82, 0.9);
  }

  // 54-55. Cognitive field notebooks resting on the seminar tables
  kit.box(0.28, 0.03, 0.2, -2.85, 0.825, 1.92, m.white, { ry: 0.22, ...noSolid });
  kit.box(0.26, 0.04, 0.2, 3.1, 0.83, 1.9, m.navy, { ry: -0.18, ...noSolid });

  // =========================================================================
  // 5. COUNTER-ROTATING OPTICAL-ILLUSION MOIRE PERCEPTUAL SCULPTURE
  // =========================================================================

  const mx = 0;
  const mz = 1.68;
  const hubY = 1.98;

  // 56-60. Stepped pedestal, gold cap, stanchion mast & axle hub
  kit.box(0.96, 0.16, 0.76, mx, 0.16, mz, m.concreteDark, noSolid);
  kit.box(0.68, 0.78, 0.56, mx, 0.63, mz, m.stuccoTrim, noSolid);
  kit.box(0.74, 0.07, 0.62, mx, 1.055, mz, m.goldMetal, noSolid);
  kit.cyl(0.045, 0.055, 0.92, mx, 1.54, mz, m.darkMetal, { segs: 12, ...noSolid });
  kit.sphere(0.09, mx, hubY, mz, m.goldMetal, { segs: 12, ...noSolid });
  kit.collide(mx, mz, 0.96, 0.76, 2.2);

  // 61-66. Front clockwise Moiré rotor: navy & goldMetal concentric rings + spokes
  const frontDyn = { dynamic: true, ...noSolid };
  const frontParts = [
    { handle: kit.ring(0.54, 0.62, mx, hubY, mz + 0.05, m.navy, { segs: 28, ...frontDyn }), offset: 0 },
    { handle: kit.ring(0.32, 0.4, mx, hubY, mz + 0.05, m.goldMetal, { segs: 24, ...frontDyn }), offset: 0 },
    { handle: kit.ring(0.14, 0.2, mx, hubY, mz + 0.05, m.navy, { segs: 20, ...frontDyn }), offset: 0 },
    { handle: kit.box(1.18, 0.032, 0.024, mx, hubY, mz + 0.055, m.goldMetal, frontDyn), offset: 0 },
    {
      handle: kit.box(1.18, 0.032, 0.024, mx, hubY, mz + 0.055, m.navy, {
        rz: Math.PI / 3,
        ...frontDyn,
      }),
      offset: Math.PI / 3,
    },
    {
      handle: kit.box(1.18, 0.032, 0.024, mx, hubY, mz + 0.055, m.goldMetal, {
        rz: (2 * Math.PI) / 3,
        ...frontDyn,
      }),
      offset: (2 * Math.PI) / 3,
    },
  ];

  // 67-71. Rear counter-clockwise Moiré rotor: white & navy rings + interference spokes
  const rearParts = [
    { handle: kit.ring(0.45, 0.53, mx, hubY, mz - 0.05, m.white, { segs: 28, ...frontDyn }), offset: 0 },
    { handle: kit.ring(0.23, 0.3, mx, hubY, mz - 0.05, m.navy, { segs: 24, ...frontDyn }), offset: 0 },
    { handle: kit.box(1.1, 0.03, 0.024, mx, hubY, mz - 0.055, m.white, frontDyn), offset: 0 },
    {
      handle: kit.box(1.1, 0.03, 0.024, mx, hubY, mz - 0.055, m.white, {
        rz: Math.PI / 3,
        ...frontDyn,
      }),
      offset: Math.PI / 3,
    },
    {
      handle: kit.box(1.1, 0.03, 0.024, mx, hubY, mz - 0.055, m.white, {
        rz: (2 * Math.PI) / 3,
        ...frontDyn,
      }),
      offset: (2 * Math.PI) / 3,
    },
  ];

  // =========================================================================
  // 6. INTERACTION & COUNTER-ROTATING MOIRE ANIMATION
  // =========================================================================

  kit.interact({
    id: 'YOUNG_COGNITIVE_ROTOR',
    lx: 0,
    ly: 0,
    lz: 3.1,
    radius: 3.2,
    holdDurationMs: 0,
    cooldownMs: 5000,
    label: 'Press E · Test Cognitive Reaction Rotor',
    effect: 'SHOWCASE',
    title: 'Optical Perception Challenge',
    subtitle: 'Young Hall Center for Mind & Brain Corridor',
    toast: 'Visual cortex calibrated! Optical Moiré rotor spun to peak RPM!',
    tone: 'cyan',
  });

  let frontAngle = 0;
  let rearAngle = 0.4;

  kit.animate((s) => {
    const dt = Math.min(Math.max(s.dt, 0), 0.1);
    const boost = Math.max(0, Number(s.activeBoost) || 0);

    frontAngle -= dt * (0.65 + boost * 5.2);
    rearAngle += dt * (0.85 + boost * 6.4);

    for (let i = 0; i < frontParts.length; i++) {
      frontParts[i].handle.setRot(0, 0, frontAngle + frontParts[i].offset);
    }
    for (let i = 0; i < rearParts.length; i++) {
      rearParts[i].handle.setRot(0, 0, rearAngle + rearParts[i].offset);
    }
  });
}
