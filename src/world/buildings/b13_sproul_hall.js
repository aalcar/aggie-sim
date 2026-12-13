/**
 * Sproul Hall (10-Story Tower & Skydeck) — Architectural Module B13.
 *
 * 1963 International Style / mid-century curtain-wall tower designed by
 * Gardner A. Dailey & Associates. Adds the north plaza entrance canopy,
 * glazed elevator lobby vestibule, monument sign, and 10th-floor rooftop
 * observation skydeck with express elevator and panoramic telescope.
 *
 * Pure JS module with zero `'three'` imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B13_SPROUL_HALL',
  slug: 'b13_sproul_hall',
  name: 'Sproul Hall (10-Story Tower & Skydeck)',
  district: 'CENTRAL_CAMPUS',
  campusId: 446,
  origin: Object.freeze({ x: 224.64, z: 201.57, yaw: -2.925 }),
  detailRadius: 300,
  architecturalStyle: '1963 International Style / Mid-Century Curtain-Wall High-Rise',
  references: Object.freeze([
    'https://localwiki.org/davis/Sproul_Hall',
    'https://campusmap.ucdavis.edu/',
  ]),
});

/**
 * Builds the Sproul Hall ground entrance vestibule/canopy and the 10th-floor
 * rooftop observation skydeck.
 *
 * @param {import('./types.js').BuildingKit} kit
 */
export function build(kit) {
  const m = kit.mats;

  // ---------------------------------------------------------------------------
  // 1. GROUND ENTRANCE (lx in [-6.5 .. 6.5], lz in [0.05 .. 2.6])
  // ---------------------------------------------------------------------------

  // Terrazzo plaza apron & brass inlay threshold (walkable, non-solid)
  kit.box(12.6, 0.06, 2.45, 0, 0.03, 1.32, m.concrete, { solid: false });
  kit.box(4.6, 0.02, 1.35, 0, 0.065, 1.15, m.concreteDark, { solid: false });
  for (const x of [-1.45, 1.45]) {
    kit.box(0.05, 0.022, 1.7, x, 0.068, 1.45, m.goldMetal, { solid: false });
  }

  // Cantilevered mid-century aluminum-and-concrete entrance canopy (ly = 3.8)
  kit.box(12.2, 0.24, 2.44, 0, 3.8, 1.29, m.concrete, { solid: false });
  // Anodized aluminum perimeter fascia & drip lip
  kit.box(12.3, 0.14, 0.08, 0, 3.82, 2.5, m.steel, { solid: false });
  kit.box(12.3, 0.06, 0.1, 0, 3.93, 2.5, m.darkMetal, { solid: false });
  for (const side of [-1, 1]) {
    kit.box(0.08, 0.14, 2.46, side * 6.12, 3.82, 1.29, m.steel, { solid: false });
    kit.box(0.1, 0.06, 2.48, side * 6.12, 3.93, 1.29, m.darkMetal, { solid: false });
  }
  // Recessed warm wood soffit & transverse steel ribs
  kit.box(11.6, 0.06, 2.22, 0, 3.66, 1.28, m.woodLight, { solid: false });
  for (let x = -4.5; x <= 4.5; x += 1.5) {
    kit.box(0.07, 0.08, 2.26, x, 3.64, 1.28, m.darkMetal, { solid: false });
  }
  // Flush warm soffit light lenses over the lobby approach
  for (const x of [-1.6, 0, 1.6]) {
    kit.box(0.95, 0.04, 0.36, x, 3.62, 1.55, m.windowWarm, { solid: false });
  }

  // Four slender steel pilotis columns supporting the cantilevered canopy
  for (const x of [-5.6, -3.3, 3.3, 5.6]) {
    kit.cyl(0.11, 0.11, 3.66, x, 1.83, 2.32, m.steel, { segs: 12, solid: true });
    kit.cyl(0.16, 0.18, 0.1, x, 0.05, 2.32, m.darkMetal, { segs: 12, solid: false });
    kit.box(0.32, 0.08, 0.32, x, 3.63, 2.32, m.darkMetal, { solid: false });
  }

  // Glazed modernist lobby vestibule (open central bay so players walk up to doors)
  kit.box(5.8, 3.62, 0.16, 0, 1.81, 0.14, m.concreteDark, { solid: true });
  kit.box(2.8, 3.1, 0.06, 0, 1.65, 0.25, m.wood, { solid: false });

  // Precast concrete wing piers & glazed curtain-wall sidelights
  for (const side of [-1, 1]) {
    kit.box(0.66, 3.68, 1.12, side * 3.18, 1.84, 0.64, m.concrete, { solid: true });
    // Sidelight curtain-wall bay
    kit.box(1.5, 0.48, 0.36, side * 2.1, 0.24, 0.56, m.concreteDark, { solid: true });
    kit.box(1.5, 2.95, 0.08, side * 2.1, 1.95, 0.56, m.glass, { solid: true });
    kit.box(1.56, 0.12, 0.2, side * 2.1, 2.68, 0.56, m.darkMetal, { solid: false });
    kit.box(1.56, 0.14, 0.22, side * 2.1, 3.55, 0.56, m.steel, { solid: false });
    kit.box(0.08, 3.1, 0.16, side * 2.1, 1.98, 0.56, m.steel, { solid: false });
    // Glazed entry side-wing panels framing the vestibule alcove
    kit.box(0.08, 3.55, 0.92, side * 2.82, 1.78, 1.02, m.darkMetal, { solid: false });
    kit.box(1.05, 3.35, 0.1, side * 2.28, 1.68, 1.44, m.glass, { solid: true });
    kit.box(1.1, 0.12, 0.16, side * 2.28, 3.45, 1.44, m.steel, { solid: false });
    kit.box(0.08, 3.45, 0.16, side * 1.72, 1.72, 1.44, m.darkMetal, { solid: false });
  }

  // Brass elevator portal & twin doors
  for (const side of [-1, 1]) {
    kit.box(1.04, 2.38, 0.1, side * 0.55, 1.22, 0.32, m.goldMetal, { solid: true });
    kit.box(0.04, 1.8, 0.03, side * 0.14, 1.22, 0.38, m.bronze, { solid: false });
    kit.box(0.16, 2.58, 0.22, side * 1.18, 1.29, 0.38, m.darkMetal, { solid: true });
  }
  kit.box(0.05, 2.38, 0.04, 0, 1.22, 0.36, m.bronze, { solid: false });
  kit.box(2.52, 0.22, 0.24, 0, 2.56, 0.38, m.darkMetal, { solid: false });
  kit.box(2.6, 0.88, 0.08, 0, 3.12, 0.36, m.windowWarm, { solid: false });

  // Call-button plate with glowing cyan call indicator
  kit.box(0.18, 0.34, 0.06, 1.38, 1.18, 0.44, m.bronze, { solid: false });
  kit.box(0.06, 0.06, 0.03, 1.38, 1.22, 0.48, m.neonCyan, { solid: false });

  // Sweeping floor-indicator needle dial above elevator doors (dynamic: true)
  const dialY = 3.02;
  const dialZ = 0.48;
  kit.cyl(0.48, 0.48, 0.06, 0, dialY, dialZ, m.darkMetal, {
    rx: Math.PI / 2,
    segs: 24,
    solid: false,
  });
  kit.cyl(0.42, 0.42, 0.03, 0, dialY, dialZ + 0.025, m.bronze, {
    rx: Math.PI / 2,
    segs: 24,
    solid: false,
  });
  kit.ring(0.41, 0.47, 0, dialY, dialZ + 0.045, m.goldMetal, {
    segs: 24,
    solid: false,
  });
  // 10 floor indicator pips along the upper arc
  for (let i = 0; i < 10; i++) {
    const a = (-0.42 + (i / 9) * 0.84) * Math.PI;
    kit.box(
      0.03,
      0.06,
      0.02,
      Math.sin(a) * 0.34,
      dialY + Math.cos(a) * 0.34,
      dialZ + 0.05,
      i === 9 ? m.neonCyan : m.gold,
      { rz: -a, solid: false },
    );
  }
  // Dynamic sweeping needle + center pivot cap
  const dialNeedle = kit.box(0.032, 0.3, 0.024, 0, dialY + 0.14, dialZ + 0.06, m.neonGold, {
    dynamic: true,
    solid: false,
  });
  kit.cyl(0.055, 0.055, 0.04, 0, dialY, dialZ + 0.065, m.goldMetal, {
    rx: Math.PI / 2,
    segs: 12,
    solid: false,
  });

  // International-style monument sign ('SPROUL HALL • 10 FLOORS' / 'EXPRESS ELEVATOR TO SKYDECK')
  kit.box(2.36, 0.28, 0.52, -4.65, 0.14, 1.95, m.concreteDark, { solid: true });
  for (const x of [-5.5, -3.8]) {
    kit.box(0.1, 0.86, 0.14, x, 0.68, 1.95, m.steel, { solid: false });
  }
  kit.box(2.26, 0.84, 0.16, -4.65, 1.24, 1.95, m.darkMetal, { solid: true });
  kit.box(2.3, 0.06, 0.2, -4.65, 1.68, 1.95, m.goldMetal, { solid: false });
  kit.sign(
    'SPROUL HALL • 10 FLOORS',
    'EXPRESS ELEVATOR TO SKYDECK',
    2.12,
    0.72,
    -4.65,
    1.24,
    2.04,
    {
      bg: '#15202b',
      fg: '#f4efe2',
      subColor: '#e6b84c',
      border: '#c9a24d',
      emissive: true,
      doubleSide: false,
    },
  );

  // Single warm architectural canopy light
  kit.light(0xffdfa8, 1.4, 14, 0, 3.45, 1.55);

  // ---------------------------------------------------------------------------
  // 2. ROOFTOP SKYDECK (lx in [6.0 .. 17.5], lz in [-11.5 .. -1.5], all solid: false)
  // ---------------------------------------------------------------------------

  // Steel sleeper joists & cedar observation deck planks (ly = 25.04)
  for (const lz of [-10.6, -8.5, -6.5, -4.5, -2.4]) {
    kit.box(10.8, 0.04, 0.14, 11.75, 25.01, lz, m.darkMetal, { solid: false });
  }
  for (let i = 0; i < 18; i++) {
    const lz = -11.0 + i * 0.53;
    const mat = i % 2 === 0 ? m.wood : m.woodLight;
    kit.box(10.9, 0.04, 0.46, 11.75, 25.04, lz, mat, { solid: false });
  }

  // Express elevator arrival pad centered at (lx: 11.92, ly: 24.99, lz: -6.52)
  kit.box(2.1, 0.025, 2.1, 11.92, 25.065, -6.52, m.concreteDark, { solid: false });
  kit.ring(0.72, 0.86, 11.92, 25.085, -6.52, m.neonCyan, {
    rx: -Math.PI / 2,
    segs: 24,
    solid: false,
  });

  // Concrete elevator penthouse headhouse (lx: 14.5, ly: 26.6, lz: -8.5)
  kit.box(3.6, 3.2, 3.4, 14.5, 26.6, -8.5, m.concrete, { solid: false });
  kit.box(3.96, 0.22, 3.76, 14.5, 28.28, -8.5, m.concreteDark, { solid: false });
  // Penthouse louver bands & brass rooftop elevator doors facing the skydeck
  kit.box(2.6, 0.56, 0.08, 14.5, 27.62, -6.78, m.darkMetal, { solid: false });
  kit.box(2.6, 0.56, 0.08, 14.5, 27.62, -10.22, m.darkMetal, { solid: false });
  for (const side of [-1, 1]) {
    kit.box(0.68, 2.28, 0.08, 13.7 + side * 0.36, 26.18, -6.78, m.goldMetal, { solid: false });
  }
  kit.box(1.56, 2.42, 0.14, 13.7, 26.25, -6.82, m.darkMetal, { solid: false });
  kit.box(1.85, 0.12, 0.68, 13.7, 27.52, -6.52, m.steel, { solid: false });
  // Rooftop mechanical exhaust hood atop penthouse
  kit.box(1.4, 0.52, 1.2, 15.1, 28.65, -9.1, m.steel, { solid: false });

  // Perimeter safety rail posts & horizontal rails around deck edge (ly = 25.6)
  const xMin = 6.32;
  const xMax = 17.18;
  const zMin = -11.24;
  const zMax = -1.78;
  const deckW = xMax - xMin;
  const deckD = zMax - zMin;
  const deckCx = (xMin + xMax) * 0.5;
  const deckCz = (zMin + zMax) * 0.5;

  for (let i = 0; i <= 7; i++) {
    const px = xMin + (i / 7) * deckW;
    kit.box(0.06, 1.12, 0.06, px, 25.6, zMin, m.steel, { solid: false });
    kit.box(0.06, 1.12, 0.06, px, 25.6, zMax, m.steel, { solid: false });
  }
  for (let i = 1; i < 6; i++) {
    const pz = zMin + (i / 6) * deckD;
    kit.box(0.06, 1.12, 0.06, xMin, 25.6, pz, m.steel, { solid: false });
    kit.box(0.06, 1.12, 0.06, xMax, 25.6, pz, m.steel, { solid: false });
  }
  // Top handrails & mid safety bars
  /** @type {Array<[number, number, import('./types.js').MaterialKey]>} */
  const railSpecs = [
    [26.14, 0.06, m.darkMetal],
    [25.78, 0.035, m.steel],
    [25.44, 0.035, m.steel],
  ];
  for (const [ry, h, mat] of railSpecs) {
    kit.box(deckW, h, 0.06, deckCx, ry, zMin, mat, { solid: false });
    kit.box(deckW, h, 0.06, deckCx, ry, zMax, mat, { solid: false });
    kit.box(0.06, h, deckD, xMin, ry, deckCz, mat, { solid: false });
    kit.box(0.06, h, deckD, xMax, ry, deckCz, mat, { solid: false });
  }

  // Tall steel radio/aviation beacon mast (ly: 25..31) + dynamic pulsing neonRed beacon
  const mastX = 16.65;
  const mastZ = -10.45;
  kit.box(0.56, 0.14, 0.56, mastX, 25.07, mastZ, m.concreteDark, { solid: false });
  kit.cyl(0.11, 0.16, 3.4, mastX, 26.7, mastZ, m.steel, { segs: 10, solid: false });
  kit.cyl(0.07, 0.11, 2.0, mastX, 29.4, mastZ, m.steel, { segs: 10, solid: false });
  kit.cyl(0.035, 0.06, 0.8, mastX, 30.8, mastZ, m.darkMetal, { segs: 8, solid: false });
  kit.box(1.15, 0.05, 0.05, mastX, 29.55, mastZ, m.steel, { solid: false });
  kit.box(0.05, 0.05, 0.9, mastX, 30.25, mastZ, m.steel, { solid: false });
  const beaconSphere = kit.sphere(0.18, mastX, 31.26, mastZ, m.neonRed, {
    segs: 12,
    dynamic: true,
    solid: false,
  });

  // Brass campus observation telescope (lx: 8.5, ly: 25.0, lz: -3.0)
  const scopeX = 8.5;
  const scopeZ = -3.0;
  kit.cyl(0.24, 0.28, 0.08, scopeX, 25.08, scopeZ, m.darkMetal, { segs: 14, solid: false });
  kit.cyl(0.075, 0.1, 1.15, scopeX, 25.68, scopeZ, m.darkMetal, { segs: 12, solid: false });
  kit.cyl(0.09, 0.09, 0.1, scopeX, 26.28, scopeZ, m.goldMetal, { segs: 12, solid: false });
  kit.box(0.22, 0.14, 0.12, scopeX, 26.38, scopeZ, m.bronze, { ry: 0.35, solid: false });
  kit.cyl(0.065, 0.05, 0.68, scopeX + 0.04, 26.47, scopeZ + 0.08, m.goldMetal, {
    rx: Math.PI / 2 - 0.18,
    ry: 0.35,
    segs: 14,
    solid: false,
  });
  kit.cyl(0.08, 0.072, 0.14, scopeX + 0.15, 26.53, scopeZ + 0.39, m.bronze, {
    rx: Math.PI / 2 - 0.18,
    ry: 0.35,
    segs: 14,
    solid: false,
  });
  kit.cyl(0.062, 0.062, 0.03, scopeX + 0.17, 26.54, scopeZ + 0.45, m.glass, {
    rx: Math.PI / 2 - 0.18,
    ry: 0.35,
    segs: 12,
    solid: false,
  });
  // Step-up stool beneath the eyepiece
  kit.box(0.54, 0.16, 0.38, scopeX - 0.12, 25.12, scopeZ - 0.42, m.darkMetal, {
    ry: 0.35,
    solid: false,
  });

  // Cedar & steel skydeck viewing bench along the west rail
  kit.box(0.56, 0.08, 2.1, 7.25, 25.48, -6.5, m.wood, { solid: false });
  for (const lz of [-7.25, -5.75]) {
    kit.box(0.48, 0.42, 0.08, 7.25, 25.25, lz, m.darkMetal, { solid: false });
  }

  // ---------------------------------------------------------------------------
  // 3. INTERACTIONS (3 exact interactions, yRadius: 3.5 on all)
  // ---------------------------------------------------------------------------

  kit.interact({
    id: 'SPROUL_ELEVATOR_UP',
    lx: 0,
    ly: 0,
    lz: 4.0,
    radius: 3.8,
    yRadius: 3.5,
    holdDurationMs: 0,
    effect: 'ELEVATOR',
    teleportWorld: { x: 214.4, y: 25.12, z: 210.5, yaw: 0.22 },
    label: 'Press E: Ride Express Elevator to Sproul 10th-Floor Skydeck (25m)',
    title: '🏙️ SPROUL 10TH-FLOOR SKYDECK!',
    subtitle: 'Tallest Academic Tower on Campus • 25m Bike Drop Ready!',
    toast:
      '🛗 Ding! Welcome to the 10th-floor Sproul Hall roof — enjoy the Yolo skyline (or bike off the ramp)!',
    tone: 'cyan',
  });

  kit.interact({
    id: 'SPROUL_ELEVATOR_DOWN',
    lx: 11.92,
    ly: 24.99,
    lz: -6.52,
    radius: 3.8,
    yRadius: 3.5,
    holdDurationMs: 0,
    effect: 'ELEVATOR',
    teleportWorld: { x: 223.74, y: 0.15, z: 197.47, yaw: -2.925 },
    label: 'Press E: Ride Express Elevator Back to Ground Floor',
    title: '🛗 GROUND FLOOR ARRIVAL!',
    subtitle: 'Sproul Hall • Campus Core',
    toast: '🛗 Express elevator returned you safely to the Sproul Hall plaza!',
    tone: 'cyan',
  });

  kit.interact({
    id: 'SPROUL_SKYDECK_SCOPE',
    lx: 8.5,
    ly: 24.99,
    lz: -3.0,
    radius: 3.2,
    yRadius: 3.5,
    holdDurationMs: 0,
    effect: 'SHOWCASE',
    label: 'Press E: Spot Sacramento & Coast Range Through Skydeck Telescope',
    title: '🔭 YOL0 VALLEY PANORAMA!',
    subtitle: 'Sproul 10th Floor • Clear View from Sutter Buttes to Downtown Davis',
    toast:
      '🔭 Spotted the Capitol Dome, Monticello Dam ridges, and Downtown G Street from 25m up!',
    tone: 'gold',
  });

  // ---------------------------------------------------------------------------
  // 4. ANIMATION LOOP (elevator dial needle & rooftop aviation beacon)
  // ---------------------------------------------------------------------------

  kit.animate((s) => {
    // Express elevator dial sweeps smoothly from floor 1 to 10 and back
    const cycle = (s.time * 0.28) % 2;
    const linear = cycle < 1 ? cycle : 2 - cycle;
    const eased = linear * linear * (3 - 2 * linear);
    const theta = (-0.42 + eased * 0.84) * Math.PI;
    dialNeedle.setPos(Math.sin(theta) * 0.14, dialY + Math.cos(theta) * 0.14, dialZ + 0.06);
    dialNeedle.setRot(0, 0, -theta);

    // Rooftop aviation beacon pulses gently (brighter at night)
    const pulse = 0.72 + 0.48 * Math.pow(0.5 + 0.5 * Math.sin(s.time * 3.4), 2);
    const scale = pulse * (1 + 0.25 * s.nightFactor);
    beaconSphere.setScale(scale, scale, scale);
  });
}
