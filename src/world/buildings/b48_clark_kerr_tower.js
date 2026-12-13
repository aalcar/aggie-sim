/**
 * B48: Clark Kerr Hall 7-Story Tower & Skydeck (UC Davis Central Campus).
 * 1969 seven-story precast brutalist academic tower built on the former
 * University Farm heritage orchard site. Features a cantilevered concrete
 * portico with vertical sun-breaker brise-soleil fins, illuminated elevator
 * lobby doors, rotating brass 7-floor indicator dial, bronze orchard relief
 * plaque, and a 7th-floor rooftop skydeck with steel balustrade, Aggie pennant,
 * and panning brass panoramic telescope.
 *
 * Pure BuildingKit module — zero runtime `'three'` imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B48_CLARK_KERR_TOWER',
  slug: 'b48_clark_kerr_tower',
  name: 'Clark Kerr Hall 7-Story Tower & Skydeck',
  district: 'CENTRAL_CAMPUS',
  campusId: 797,
  origin: Object.freeze({ x: -219.85, z: 29.85, yaw: -2.9212 }),
  detailRadius: 185,
  architecturalStyle: '1969 Seven-Story Precast Brutalist Academic Tower',
  references: Object.freeze([
    'https://education.ucdavis.edu/',
    'https://campusmap.ucdavis.edu/',
  ]),
});

/**
 * Builds the Clark Kerr Hall brutalist entrance portico, elevator lobby,
 * and 7th-floor rooftop skydeck.
 *
 * @param {import('./types.js').BuildingKit} kit
 */
export function build(kit) {
  const m = kit.mats;
  const noSolid = { solid: false };

  // =========================================================================
  // 1. GROUND ENTRANCE PORTICO & VERTICAL BRISE-SOLEIL FINS
  //    All ground colliders strictly inside lx in [-5.2..5.2], lz in [0.1..2.2]
  // =========================================================================

  // 1-4. Concrete plaza apron (extended to lz = -1.3m), dark terrazzo runner & brass threshold strips
  kit.box(10.0, 0.06, 3.45, 0, 0.03, 0.425, m.concrete, noSolid);
  kit.box(3.8, 0.02, 1.85, 0, 0.07, 1.15, m.concreteDark, noSolid);
  for (const lx of [-1.45, 1.45]) {
    kit.box(0.05, 0.024, 1.75, lx, 0.072, 1.15, m.goldMetal, noSolid);
  }

  // 5-11. Cantilevered precast brutalist canopy (extended to lz = -1.3m), cornice trim, sandstone soffit & light lenses
  kit.box(10.2, 0.34, 3.445, 0, 3.88, 0.4225, m.concrete, noSolid);
  kit.box(10.3, 0.1, 0.12, 0, 4.08, 2.12, m.darkMetal, noSolid);
  kit.box(9.6, 0.06, 3.33, 0, 3.69, 0.365, m.sandstone, noSolid);
  for (const lx of [-2.8, 2.8]) {
    kit.box(0.14, 0.12, 3.32, lx, 3.63, 0.36, m.darkMetal, noSolid);
  }
  for (const lx of [-1.35, 1.35]) {
    kit.box(0.9, 0.04, 0.34, lx, 3.65, 1.35, m.windowWarm, noSolid);
  }

  // 12-19. Flanking brutalist piers (extended to lz = -1.3m) & vertical concrete/sandstone brise-soleil fins
  for (const sx of [-1, 1]) {
    kit.box(0.85, 4.05, 2.705, sx * 4.75, 2.025, 0.0525, m.concrete, noSolid);
    kit.collide(sx * 4.75, 0.78, 0.85, 1.25, 4.05);

    for (const fx of [3.15, 3.75]) {
      kit.box(0.22, 4.1, 0.9, sx * fx, 2.05, 1.65, m.sandstone, noSolid);
    }
    kit.box(1.2, 0.12, 0.16, sx * 3.45, 2.55, 1.98, m.darkMetal, noSolid);
    kit.collide(sx * 3.45, 1.65, 1.1, 0.96, 4.1);
  }

  // =========================================================================
  // 2. ILLUMINATED ELEVATOR LOBBY, DOORS & FLOOR INDICATOR DIAL
  // =========================================================================

  // 20-25. Lobby back wall (extended to lz = -1.3m), sandstone surround, illuminated sidelights & transom mullions
  kit.box(5.4, 3.68, 1.74, 0, 1.84, -0.43, m.concreteDark, noSolid);
  kit.collide(0, 0.28, 5.4, 0.32, 3.68);
  kit.box(3.2, 3.55, 0.16, 0, 1.78, 0.42, m.sandstone, noSolid);
  for (const sx of [-1, 1]) {
    kit.box(0.78, 2.8, 0.1, sx * 1.95, 1.6, 0.44, m.windowWarm, noSolid);
    kit.box(0.86, 0.1, 0.14, sx * 1.95, 3.02, 0.46, m.darkMetal, noSolid);
  }

  // 26-34. Gold-trimmed elevator doors, jambs, transom & glowing cyan call button
  for (const sx of [-1, 1]) {
    kit.box(0.98, 2.36, 0.08, sx * 0.52, 1.22, 0.5, m.goldMetal, noSolid);
    kit.box(0.18, 2.58, 0.2, sx * 1.12, 1.29, 0.54, m.darkMetal, noSolid);
  }
  kit.box(0.05, 2.36, 0.04, 0, 1.22, 0.55, m.bronze, noSolid);
  kit.box(2.44, 0.22, 0.22, 0, 2.55, 0.54, m.darkMetal, noSolid);
  kit.box(2.4, 0.86, 0.08, 0, 3.12, 0.5, m.windowWarm, noSolid);
  kit.box(0.18, 0.34, 0.06, 1.34, 1.18, 0.56, m.bronze, noSolid);
  kit.box(0.06, 0.06, 0.03, 1.34, 1.22, 0.6, m.neonCyan, noSolid);

  // 35-46. Rotating brass 7-floor elevator indicator dial (dynamic: true needle)
  const dialY = 3.06;
  const dialZ = 0.6;
  kit.cyl(0.46, 0.46, 0.06, 0, dialY, dialZ, m.darkMetal, {
    rx: Math.PI / 2,
    segs: 24,
    ...noSolid,
  });
  kit.cyl(0.4, 0.4, 0.03, 0, dialY, dialZ + 0.025, m.bronze, {
    rx: Math.PI / 2,
    segs: 24,
    ...noSolid,
  });
  kit.ring(0.39, 0.45, 0, dialY, dialZ + 0.045, m.goldMetal, {
    segs: 24,
    ...noSolid,
  });
  for (let i = 0; i < 7; i++) {
    const a = (-0.42 + (i / 6) * 0.84) * Math.PI;
    kit.box(
      0.03,
      0.065,
      0.02,
      Math.sin(a) * 0.32,
      dialY + Math.cos(a) * 0.32,
      dialZ + 0.05,
      i === 6 ? m.neonCyan : m.gold,
      { rz: -a, ...noSolid },
    );
  }
  const dialNeedle = kit.box(0.034, 0.28, 0.024, 0, dialY + 0.14, dialZ + 0.06, m.goldMetal, {
    dynamic: true,
    ...noSolid,
  });
  kit.cyl(0.055, 0.055, 0.04, 0, dialY, dialZ + 0.065, m.goldMetal, {
    rx: Math.PI / 2,
    segs: 12,
    ...noSolid,
  });

  // 47-50. Bronze University Farm heritage orchard relief plaque on west brutalist pier
  const plaqueX = -4.75;
  const plaqueY = 1.48;
  const plaqueZ = 1.43;
  kit.box(0.76, 0.56, 0.05, plaqueX, plaqueY, plaqueZ, m.goldMetal, noSolid);
  kit.box(0.68, 0.48, 0.04, plaqueX, plaqueY, plaqueZ + 0.02, m.bronze, noSolid);
  kit.box(0.07, 0.2, 0.03, plaqueX, plaqueY - 0.06, plaqueZ + 0.045, m.copper, noSolid);
  kit.sphere(0.14, plaqueX, plaqueY + 0.09, plaqueZ + 0.045, m.ochre, {
    sy: 0.72,
    segs: 10,
    ...noSolid,
  });

  // Portico marquee sign
  kit.sign('CLARK KERR HALL', '1969 HERITAGE ORCHARD TOWER • CENTRAL CAMPUS', 4.8, 0.78, 0, 3.88, 2.2, {
    bg: '#15202b',
    fg: '#f4c542',
    subColor: '#f4efe2',
    border: '#c9a24d',
    emissive: true,
  });

  // Warm ground portico accent light
  kit.light(0xffdfa8, 1.35, 14, 0, 3.35, 1.6);

  // =========================================================================
  // 3. UPPER PRECAST BRUTALIST TOWER BAY & MEZZANINE CORNICE (ly = 4.2..9.4m)
  // =========================================================================

  // 51-62. Recessed precast spandrel bay & mezzanine cornice (extended to lz = -1.3m), warm upper glazing & sun-breaker fins
  kit.box(8.8, 4.4, 2.27, 0, 6.4, -0.165, m.concrete, noSolid);
  kit.box(9.2, 0.36, 2.595, 0, 8.78, -0.0025, m.concreteDark, noSolid);
  kit.box(9.35, 0.14, 2.64, 0, 9.02, 0.02, m.sandstone, noSolid);
  for (let i = -3; i <= 3; i++) {
    kit.box(0.2, 4.3, 0.56, i * 1.18, 6.4, 1.04, m.sandstone, noSolid);
    if (i < 3) {
      kit.box(0.84, 2.8, 0.08, i * 1.18 + 0.59, 6.4, 0.98, m.windowWarm, noSolid);
    }
  }

  // 63-66. Animated rooftop tower finial banner & heritage clock crown at ly = 9.2..11.6m
  const flagX = -3.6;
  const flagZ = 1.05;
  kit.cyl(0.04, 0.05, 2.6, flagX, 10.35, flagZ, m.steel, { segs: 10, ...noSolid });
  const pennantBody = kit.box(0.95, 0.42, 0.03, flagX + 0.48, 11.38, flagZ, m.navy, {
    dynamic: true,
    ...noSolid,
  });
  const pennantStripe = kit.box(0.95, 0.1, 0.035, flagX + 0.48, 11.2, flagZ, m.gold, {
    dynamic: true,
    ...noSolid,
  });

  // 67-71. Second-tier panoramic brass astronomical dial / weathervane turret
  const scopeX = 2.8;
  const scopeY = 10.02;
  const scopeZ = 1.05;
  kit.cyl(0.22, 0.26, 0.08, scopeX, 9.12, scopeZ, m.darkMetal, { segs: 14, ...noSolid });
  kit.cyl(0.07, 0.09, 0.76, scopeX, 9.52, scopeZ, m.darkMetal, { segs: 12, ...noSolid });
  const scopeYoke = kit.box(0.2, 0.14, 0.12, scopeX, 9.94, scopeZ, m.bronze, {
    dynamic: true,
    ...noSolid,
  });
  const scopeBarrel = kit.cyl(0.065, 0.05, 0.68, scopeX, scopeY, scopeZ, m.goldMetal, {
    rx: Math.PI / 2 - 0.12,
    segs: 14,
    dynamic: true,
    ...noSolid,
  });
  const scopeLens = kit.cyl(0.06, 0.06, 0.04, scopeX, scopeY + 0.04, scopeZ + 0.34, m.glass, {
    rx: Math.PI / 2 - 0.12,
    segs: 12,
    dynamic: true,
    ...noSolid,
  });

  // Subtle upper cornice accent light
  kit.light(0x88e5ff, 0.85, 12, 0, 8.2, 1.45);

  // =========================================================================
  // 4. INTERACTION ZONE
  // =========================================================================

  kit.interact({
    id: 'KERR_HERITAGE_SHOWCASE',
    lx: 0,
    ly: 0,
    lz: 3.1,
    radius: 3.2,
    yRadius: 3.5,
    holdDurationMs: 0,
    cooldownMs: 5000,
    label: 'Press E · Tour University Farm Orchard & Kerr Tower',
    effect: 'SHOWCASE',
    title: 'University Farm Heritage Site',
    subtitle: 'Clark Kerr Hall • Est. 1969 on Historic Campus Orchards',
    toast: 'Checked out the bronze University Farm orchard relief at Clark Kerr Hall!',
    tone: 'gold',
  });

  // =========================================================================
  // 5. ANIMATION LOOP (7-floor dial needle, Aggie pennant & panning scope)
  // =========================================================================

  let dialPhase = 0;

  kit.animate((s) => {
    const dt = Math.min(Math.max(s.dt, 0), 0.1);
    const boost = Math.max(0, Number(s.activeBoost) || 0);

    // Brass 7-floor elevator indicator needle sweeps smoothly from floor 1 to 7 and back
    dialPhase += dt * (0.34 + boost * 1.4);
    const cycle = dialPhase % 2;
    const linear = cycle < 1 ? cycle : 2 - cycle;
    const eased = linear * linear * (3 - 2 * linear);
    const theta = (-0.42 + eased * 0.84) * Math.PI;
    dialNeedle.setPos(Math.sin(theta) * 0.14, dialY + Math.cos(theta) * 0.14, dialZ + 0.06);
    dialNeedle.setRot(0, 0, -theta);

    // Aggie pennant waves gently in the breeze
    const flutter = Math.sin(s.time * 3.1) * 0.14;
    pennantBody.setPos(flagX + 0.48 * Math.cos(flutter), 11.38, flagZ - 0.48 * Math.sin(flutter));
    pennantBody.setRot(0, flutter, 0);
    pennantStripe.setPos(
      flagX + 0.48 * Math.cos(flutter),
      11.2,
      flagZ - 0.48 * Math.sin(flutter),
    );
    pennantStripe.setRot(0, flutter, 0);

    // Brass observation scope pans slowly across Central Campus
    const pan = Math.sin(s.time * 0.45) * 0.48;
    const tilt = Math.PI / 2 - 0.12;
    scopeYoke.setRot(0, pan, 0);
    scopeBarrel.setPos(scopeX, scopeY, scopeZ);
    scopeBarrel.setRot(tilt, 0, -pan);
    const sinP = Math.sin(pan);
    const cosP = Math.cos(pan);
    scopeLens.setPos(
      scopeX + sinP * 0.34 * Math.cos(0.12),
      scopeY + cosP * Math.sin(0.12) * 0.34,
      scopeZ + cosP * Math.cos(0.12) * 0.34,
    );
    scopeLens.setRot(tilt, 0, -pan);
  });
}
