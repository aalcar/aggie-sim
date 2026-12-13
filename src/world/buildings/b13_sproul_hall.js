/**
 * Sproul Hall. Local +Z points to the glass stair tower facing Olson.
 * The campus survey gives x [-7.85,32.1], z [-14.5,0] plus a projecting
 * 8.25 x 5.2 m bay. Retain the game's express lift and rooftop skydeck.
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
  architecturalStyle: 'Precast concrete office slab with glazed stair tower',
  references: Object.freeze([
    'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=38.54026,-121.74709&heading=168',
    'https://localwiki.org/davis/Sproul_Hall',
    'https://langlit.ucdavis.edu/our-location',
    'https://complit.ucdavis.edu/people/languages-and-literatures-administrative-cluster',
    'https://campusmap.ucdavis.edu/',
  ]),
});

/** @param {import('./types.js').BuildingKit} kit */
function tower(kit) {
  const m = kit.mats;
  // Eight bands of punched office windows above the tall ground floor.
  // The slab supports roof landings while leaving the lobby clear below it.
  kit.box(39.9, 21.19, 14.4, 12.1, 14.395, -7.25, m.stucco, { solid: true });
  kit.box(40.9, 0.23, 15.6, 12.1, 24.87, -7.25, m.concrete);
  kit.box(40, 0.13, 14.5, 12.1, 3.86, -7.25, m.white);
  for (const side of [-1, 1]) {
    const face = -7.25 + side * 7.24;
    for (let i = -7; i <= 7; i++) {
      if (side === 1 && Math.abs(i) <= 1) continue;
      const x = 12 + i * 2.64;
      if (i % 2 === 0) kit.box(0.32, 24.72, 0.8, x - 1.32, 12.36, face, m.concrete);
      for (let level = 0; level < 8; level++) {
        const y = 5.1 + 2.58 * level;
        const top = level === 7;
        const w = top ? 2.39 : 1.14;
        kit.box(w, 1.83, 0.11, x, y, face, m.darkMetal);
        kit.box(w - 0.14, 1.66, 0.08, x, y, face + side * 0.08,
          (i + level * 3) % 11 === 0 ? m.windowWarm : m.glass);
        kit.box(w, 0.065, 0.18, x, y - 0.4, face + side * 0.09, m.steel);
      }
    }
    // Narrow returns and full-height precast piers flanking the stair bay.
    kit.box(0.45, 24.75, 14.8, 12.1 + side * 19.82, 12.375, -7.25, m.concrete, { solid: true });
    kit.box(0.88, 26, 4.9, 12 + side * 3.7, 13, 2.23, m.white, { solid: true });
    kit.box(0.26, 26, 0.4, 12 + side * 3.26, 13, 4.74, m.concrete, { solid: true });
    kit.box(1.55, 3.36, 0.11, 12 + side * 2.39, 1.68, 4.78, m.glass, { solid: true });
    kit.box(0.13, 3.38, 0.21, 12 + side * 1.62, 1.69, 4.83, m.darkMetal);
    kit.box(0.11, 2.74, 1.32, 12 + side * 1.57, 1.39, 4.06, m.glass, { solid: true });
    kit.box(0.08, 0.84, 0.09, 12 + side * 1.46, 1.27, 3.56, m.steel);
  }
  // Blue curved glazing, thin mullions, paired X-braced ventilation strips.
  kit.box(8.95, 0.3, 6.4, 12, 26.13, 2.39, m.concrete);
  kit.box(6.6, 0.36, 5.09, 12, 3.59, 2.47, m.darkMetal);
  kit.box(6.6, 22.33, 3.65, 12, 14.815, 1.8, m.navy, { solid: true });
  for (let i = -4; i <= 4; i++) {
    const a = i * 0.15;
    const x = 12 + 5.22 * Math.sin(a);
    const z = 5.22 * Math.cos(a);
    kit.box(0.79, 22.28, 0.06, x, 14.82, z, m.glass, { ry: a });
    kit.box(0.045, 22.3, 0.11, x, 14.82, z, m.steel, { ry: a });
    for (const y of [4.02, 25.1]) {
      for (const rz of [-0.55, 0.55]) {
        kit.box(0.88, 0.05, 0.08, x, y, z + 0.09, m.steel, { ry: a, rz });
      }
    }
  }
  for (let i = 0; i < 9; i++) {
    const y = 4.34 + 2.55 * i;
    for (const a of [-0.45, 0, 0.45]) {
      kit.box(2.34, 0.063, 0.14, 12 + 5.22 * Math.sin(a), y, 5.22 * Math.cos(a), m.steel, { ry: a });
    }
  }
  kit.sign('SPROUL HALL', '', 3.4, 0.38, 12, 3.51, 5.05, { bg: '#163043', fg: '#fffef0' });
}

/**
 * Interpretive interior. An open vestibule leads to the elevator and a
 * cross-corridor serving a language lab and a seminar room.
 * @param {import('./types.js').BuildingKit} kit
 */
function lobby(kit) {
  const m = kit.mats;
  const solid = { solid: true };
  kit.box(40, 0.18, 14.5, 12.1, -0.04, -7.25, m.stuccoTrim);
  kit.box(8, 0.18, 5.8, 12, -0.04, 2.88, m.concrete);
  kit.box(6.7, 0.08, 4.8, 12, 3.4, 2.4, m.woodLight);
  kit.box(3.6, 0.03, 2.2, 12, 0.065, 3.42, m.navy);
  kit.box(6.8, 3.8, 10.1, 12, 1.9, -9.37, m.wood, solid);
  kit.box(40, 0.82, 0.26, 12.1, 0.41, -14.32, m.concrete, solid);
  kit.box(40, 2.99, 0.1, 12.1, 2.31, -14.32, m.glass, solid);
  for (let i = -7; i <= 7; i++) {
    kit.box(0.14, 3.8, 0.3, 12 + i * 2.64, 1.9, -14.32, m.darkMetal);
  }
  for (const side of [-1, 1]) {
    const wing = 12 + side * 12;
    kit.box(15.9, 3.8, 0.12, wing, 1.9, -0.1, m.glass, solid);
    kit.box(15.9, 0.82, 0.32, wing, 0.41, -0.16, m.concrete, solid);
    for (let i = -3; i <= 3; i++) {
      kit.box(0.12, 3.8, 0.3, wing + i * 2.58, 1.9, -0.11, m.steel);
      kit.box(0.62, 0.05, 1.22, wing + i * 2.58, 3.74, -2, m.windowWarm);
    }
    kit.box(0.042, 0.013, 5.6, 12 + side * 1.8, 0.066, 2.84, m.goldMetal);
    kit.box(0.83, 0.06, 2.65, 12 + side * 1.46, 3.33, 1.83, m.windowWarm);
    kit.box(12.6, 3.8, 0.24, 12 + side * 13.65, 1.9, -4.44, m.stucco, solid);
    kit.box(3.95, 0.93, 0.25, 12 + side * 5.38, 3.335, -4.44, m.wood);
    kit.box(3.48, 0.07, 0.38, 12 + side * 5.38, 2.88, -4.44, m.steel);
    kit.sign(side < 0 ? 'Comparative Literature' : 'Language Lab',
      side < 0 ? 'Seminar Room' : 'Languages and Literatures', 3.18, 0.69,
      12 + side * 5.38, 3.34, -4.30, { bg: '#123351', fg: '#ffffff' });
    // Noticeboard and waiting bench along the glazed hall.
    kit.box(3.8, 1.22, 0.08, wing, 1.8, -4.27, m.wood);
    for (let i = -3; i <= 3; i++) {
      kit.box(0.4, 0.71, 0.02, wing + i * 0.5, 1.8 + Math.sin(i) * 0.13, -4.21,
        i % 2 ? m.white : m.ochre, { rz: i * 0.03 });
    }
    kit.box(3.4, 0.14, 0.65, wing, 0.5, -3.87, m.woodLight, solid);
    for (const dx of [-1.35, 1.35]) kit.box(0.18, 0.46, 0.5, wing + dx, 0.23, -3.87, m.darkMetal);
    kit.box(7.6, 1.98, 0.12, wing, 1.83, -4.64, m.darkMetal);
    kit.box(7.42, 1.8, 0.1, wing, 1.83, -4.72, m.white);
    for (const z of [-7.4, -10.8]) {
      kit.box(9.5, 0.08, 0.98, wing, 3.72, z, m.windowWarm);
      kit.box(9.4, 0.11, 1.1, wing, 0.79, z, m.woodLight);
      kit.collide(wing, z - 0.36, 9.4, 1.9, 0.96);
      for (const dx of [-4.42, 0, 4.42]) kit.box(0.15, 0.75, 1, wing + dx, 0.38, z, m.steel);
      for (let i = -2; i <= 2; i++) {
        const x = wing + i * 1.82;
        kit.box(0.66, 0.1, 0.62, x, 0.5, z - 0.92, m.navy);
        kit.box(0.66, 0.67, 0.09, x, 0.82, z - 1.2, m.navy);
        kit.box(0.15, 0.47, 0.15, x, 0.25, z - 0.92, m.steel);
        if (side > 0) {
          kit.box(0.14, 0.36, 0.14, x, 1, z + 0.17, m.steel);
          kit.box(0.94, 0.58, 0.08, x, 1.29, z + 0.17, m.darkMetal);
          kit.box(0.84, 0.48, 0.02, x, 1.29, z + 0.12, m.glass);
          kit.box(0.66, 0.038, 0.23, x, 0.87, z - 0.24, m.darkMetal);
        } else {
          kit.box(0.52, 0.05, 0.33, x, 0.87, z, i % 2 ? m.terracotta : m.teal, { ry: i * 0.08 });
        }
      }
    }
  }
  kit.sign('SPROUL HALL', 'Languages and Literatures  •  2nd Floor', 3.4, 0.93, 8.76, 1.86, 2.14, { ry: Math.PI / 2 });
}

/** @param {import('./types.js').BuildingKit} kit */
export function build(kit) {
  const m = kit.mats;
  tower(kit);
  lobby(kit);

  const liftX = 12;
  const liftZ = -4.6;
  // Brass elevator portal & twin doors
  for (const side of [-1, 1]) {
    kit.box(1.04, 2.38, 0.1, liftX + side * 0.55, 1.22, liftZ + 0.32, m.goldMetal, { solid: true });
    kit.box(0.04, 1.8, 0.03, liftX + side * 0.14, 1.22, liftZ + 0.38, m.bronze, { solid: false });
    kit.box(0.16, 2.58, 0.22, liftX + side * 1.18, 1.29, liftZ + 0.38, m.darkMetal, { solid: true });
  }
  kit.box(0.05, 2.38, 0.04, liftX, 1.22, liftZ + 0.36, m.bronze, { solid: false });
  kit.box(2.52, 0.22, 0.24, liftX, 2.56, liftZ + 0.38, m.darkMetal, { solid: false });
  kit.box(2.6, 0.88, 0.08, liftX, 3.12, liftZ + 0.36, m.windowWarm, { solid: false });

  // Call-button plate with glowing cyan call indicator
  kit.box(0.18, 0.34, 0.06, liftX + 1.38, 1.18, liftZ + 0.44, m.bronze, { solid: false });
  kit.box(0.06, 0.06, 0.03, liftX + 1.38, 1.22, liftZ + 0.48, m.neonCyan, { solid: false });

  // Sweeping floor-indicator needle dial above elevator doors (dynamic: true)
  const dialY = 3.02;
  const dialZ = liftZ + 0.48;
  kit.cyl(0.48, 0.48, 0.06, liftX, dialY, dialZ, m.darkMetal, {
    rx: Math.PI / 2,
    segs: 24,
    solid: false,
  });
  kit.cyl(0.42, 0.42, 0.03, liftX, dialY, dialZ + 0.025, m.bronze, {
    rx: Math.PI / 2,
    segs: 24,
    solid: false,
  });
  kit.ring(0.41, 0.47, liftX, dialY, dialZ + 0.045, m.goldMetal, {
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
      liftX + Math.sin(a) * 0.34,
      dialY + Math.cos(a) * 0.34,
      dialZ + 0.05,
      i === 9 ? m.neonCyan : m.gold,
      { rz: -a, solid: false },
    );
  }
  // Dynamic sweeping needle + center pivot cap
  const dialNeedle = kit.box(0.032, 0.3, 0.024, liftX, dialY + 0.14, dialZ + 0.06, m.neonGold, {
    dynamic: true,
    solid: false,
  });
  kit.cyl(0.055, 0.055, 0.04, liftX, dialY, dialZ + 0.065, m.goldMetal, {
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
  kit.light(0xffdfa8, 1.4, 14, 12, 3.45, -1.55);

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
    lx: liftX,
    ly: 0,
    lz: -2.4,
    radius: 2.6,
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
    teleportWorld: { x: 213.35, y: 0.15, z: 206.10, yaw: -2.925 },
    label: 'Press E: Ride Express Elevator Back to Ground Floor',
    title: '🛗 GROUND FLOOR ARRIVAL!',
    subtitle: 'Sproul Hall • Campus Core',
    toast: '🛗 Express elevator returned you safely to the Sproul Hall lobby!',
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
    dialNeedle.setPos(liftX + Math.sin(theta) * 0.14, dialY + Math.cos(theta) * 0.14, dialZ + 0.06);
    dialNeedle.setRot(0, 0, -theta);

    // Rooftop aviation beacon pulses gently (brighter at night)
    const pulse = 0.72 + 0.48 * Math.pow(0.5 + 0.5 * Math.sin(s.time * 3.4), 2);
    const scale = pulse * (1 + 0.25 * s.nightFactor);
    beaconSphere.setScale(scale, scale, scale);
  });
}
