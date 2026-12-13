/**
 * B33: UC Davis Iconic Campus Water Tower (Domestic Water Tower No. 1, Est. 1966).
 * Mid-century elevated steel watersphere crown with horizontal steel catwalk rings,
 * bold Aggie Navy & Gold equatorial band, pulsing aviation obstruction beacon,
 * tall flanged service standpipe with caged ladder mast, and a brick utility
 * pumphouse portico featuring an interactive high-pressure hydro booster manifold.
 *
 * Pure BuildingKit module — zero runtime `import` statements.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B33_UC_DAVIS_WATER_TOWER',
  slug: 'b33_uc_davis_water_tower',
  name: 'UC Davis Iconic Campus Water Tower',
  district: 'CENTRAL_CAMPUS',
  campusId: 816,
  origin: Object.freeze({ x: -125.04, z: 747.98, yaw: -2.8761 }),
  detailRadius: 260,
  architecturalStyle: 'Mid-Century Elevated Steel Watersphere & Utility Pumphouse',
  references: Object.freeze([
    'https://facilities.ucdavis.edu/',
    'https://localwiki.org/davis/Water_Towers',
  ]),
});

/** @param {import('./types.js').BuildingKit} kit */
export function build(kit) {
  const m = kit.mats;
  const noSolid = { solid: false };

  // =========================================================================
  // 1. CONCRETE UTILITY PAD & BRICK PUMPHOUSE PORTICO
  //    All colliders strictly inside lx in [-5.2..5.2], lz in [0.1..2.2]
  // =========================================================================

  // Stepped concrete equipment apron & inner walkway deck
  kit.box(9.8, 0.14, 1.98, 0, 0.07, 1.12, m.concreteDark, noSolid);
  kit.box(9.2, 0.05, 1.72, 0, 0.165, 1.12, m.concrete, noSolid);

  // Mid-century brick valve pumphouse wall, concrete water-table plinth & roof slab
  kit.box(9.0, 0.48, 0.96, 0, 0.42, 0.58, m.concrete, noSolid);
  kit.box(8.8, 3.60, 0.88, 0, 2.18, 0.56, m.brick, noSolid);
  kit.box(9.4, 0.28, 1.56, 0, 4.10, 0.88, m.concrete, noSolid);
  kit.box(9.46, 0.10, 0.08, 0, 4.12, 1.65, m.darkMetal, noSolid);

  // Twin structural steel portico columns & concrete pier bases
  for (const sx of [-1, 1]) {
    const cx = sx * 4.25;
    kit.box(0.44, 0.34, 0.44, cx, 0.31, 1.52, m.concreteDark, noSolid);
    kit.box(0.24, 3.62, 0.24, cx, 2.25, 1.52, m.steel, noSolid);
    kit.box(0.32, 0.14, 0.32, cx, 3.92, 1.52, m.darkMetal, noSolid);
  }

  // Flanking illuminated control-room observation windows with dark-steel mullions
  for (const sx of [-1, 1]) {
    const wx = sx * 2.45;
    kit.box(1.56, 1.46, 0.12, wx, 2.34, 1.00, m.darkMetal, noSolid);
    kit.box(1.38, 1.28, 0.06, wx, 2.34, 1.04, m.windowWarm, noSolid);
    kit.box(0.06, 1.28, 0.08, wx, 2.34, 1.06, m.darkMetal, noSolid);
    kit.box(1.38, 0.06, 0.08, wx, 2.34, 1.06, m.darkMetal, noSolid);
  }

  // Central steel pump-bay service doorway & louver transom
  kit.box(2.14, 3.04, 0.14, 0, 1.72, 0.98, m.darkMetal, noSolid);
  kit.box(1.86, 2.32, 0.08, 0, 1.36, 1.02, m.navy, noSolid);
  kit.box(0.06, 2.32, 0.10, 0, 1.36, 1.05, m.steel, noSolid);
  kit.box(1.86, 0.48, 0.08, 0, 2.86, 1.02, m.steel, noSolid);

  // Backlit pumphouse marquee sign
  kit.box(5.56, 1.04, 0.16, 0, 4.74, 1.44, m.darkMetal, noSolid);
  kit.sign('UC DAVIS WATER TOWER • EST. 1966', 'DOMESTIC WATER NO. 1 • HIGH-PRESSURE HYDRO', 5.4, 0.9, 0, 4.74, 1.55, {
    bg: '#0b2341',
    fg: '#ffbf00',
    subColor: '#9be7ff',
    border: '#d4a017',
    emissive: true,
  });

  // =========================================================================
  // 2. HIGH-PRESSURE HYDRO MANIFOLD & INTERACTIVE BRASS PRESSURE WHEEL
  // =========================================================================

  // Concrete manifold cradle & steel sump deck
  kit.box(2.74, 0.28, 0.72, 0, 0.32, 1.56, m.concreteDark, noSolid);

  // Twin navy vertical riser pipes with bolted steel flange collars
  for (const sx of [-1, 1]) {
    const rx = sx * 1.10;
    kit.cyl(0.20, 0.20, 0.92, rx, 0.74, 1.52, m.navy, { ...noSolid, segs: 14 });
    kit.cyl(0.27, 0.27, 0.08, rx, 1.14, 1.52, m.steel, { ...noSolid, segs: 14 });
    kit.cyl(0.27, 0.27, 0.08, rx, 0.48, 1.52, m.steel, { ...noSolid, segs: 14 });
  }

  // Horizontal teal high-pressure mainline header pipe & central bronze valve tee
  kit.cyl(0.18, 0.18, 2.48, 0, 1.02, 1.52, m.teal, { ...noSolid, rz: Math.PI / 2, segs: 14 });
  kit.cyl(0.24, 0.24, 0.26, 0, 1.02, 1.52, m.bronze, { ...noSolid, rz: Math.PI / 2, segs: 14 });
  kit.cyl(0.15, 0.16, 0.54, 0, 1.24, 1.54, m.bronze, { ...noSolid, segs: 12 });
  kit.cyl(0.055, 0.055, 0.30, 0, 1.42, 1.66, m.steel, { ...noSolid, rx: Math.PI / 2, segs: 10 });

  // Brass analog pressure gauge dial & glowing cyan readout face
  kit.cyl(0.04, 0.04, 0.28, 0.50, 1.22, 1.52, m.bronze, { ...noSolid, segs: 8 });
  kit.cyl(0.14, 0.14, 0.07, 0.50, 1.42, 1.54, m.goldMetal, { ...noSolid, rx: Math.PI / 2, segs: 14 });
  kit.cyl(0.10, 0.10, 0.08, 0.50, 1.42, 1.55, m.neonCyan, { ...noSolid, rx: Math.PI / 2, segs: 14 });

  // Glass hydro sight-gauge housing & dynamic cyan pressure fluid column
  kit.cyl(0.045, 0.045, 0.22, -0.52, 1.10, 1.52, m.bronze, { ...noSolid, segs: 8 });
  kit.cyl(0.085, 0.085, 0.62, -0.52, 1.46, 1.52, m.glass, { ...noSolid, segs: 12 });
  kit.cyl(0.10, 0.10, 0.05, -0.52, 1.78, 1.52, m.goldMetal, { ...noSolid, segs: 12 });
  const pressureBar = kit.cyl(0.052, 0.052, 0.54, -0.52, 1.44, 1.52, m.neonCyan, {
    ...noSolid,
    dynamic: true,
    segs: 10,
  });

  // Dynamic brass pressure manifold wheel (spins smoothly on hydro surge)
  const wheelX = 0;
  const wheelY = 1.42;
  const wheelZ = 1.81;
  const wheelRing = kit.ring(0.30, 0.37, wheelX, wheelY, wheelZ, m.goldMetal, {
    ...noSolid,
    dynamic: true,
    segs: 24,
  });
  const wheelHub = kit.cyl(0.075, 0.075, 0.12, wheelX, wheelY, wheelZ, m.bronze, {
    ...noSolid,
    rx: Math.PI / 2,
    dynamic: true,
    segs: 12,
  });
  const wheelSpokes = [0, 1, 2].map((k) => {
    const angle = (k * Math.PI) / 3;
    return {
      offset: angle,
      mesh: kit.box(0.64, 0.036, 0.036, wheelX, wheelY, wheelZ, m.goldMetal, {
        ...noSolid,
        rz: angle,
        dynamic: true,
      }),
    };
  });

  // =========================================================================
  // 3. TALL FLANGED STANDPIPE, CAGED LADDER MAST & VENT RISER
  // =========================================================================

  // Primary standpipe & caged service ladder at lx: -3.2, lz: 0.8
  kit.cyl(0.62, 0.66, 0.72, -3.2, 0.36, 0.80, m.concreteDark, { ...noSolid, segs: 14 });
  kit.cyl(0.34, 0.36, 14.4, -3.2, 7.60, 0.80, m.white, { ...noSolid, segs: 16 });
  kit.cyl(0.28, 0.32, 14.8, -3.2, 22.0, 0.80, m.white, { ...noSolid, segs: 16 });

  for (const flangeY of [4.2, 9.6, 14.8, 20.5, 26.2]) {
    kit.cyl(0.41, 0.41, 0.16, -3.2, flangeY, 0.80, m.steel, { ...noSolid, segs: 14 });
    kit.box(0.24, 0.14, 0.60, -3.2, flangeY, 0.45, m.darkMetal, noSolid);
  }
  kit.cyl(0.36, 0.36, 0.85, -3.2, 14.8, 0.80, m.navy, { ...noSolid, segs: 14 });

  // Vertical ladder rails & horizontal safety cage rings along front of standpipe
  for (const dx of [-0.16, 0.16]) {
    kit.box(0.045, 25.4, 0.045, -3.2 + dx, 15.8, 1.18, m.darkMetal, noSolid);
  }
  for (const hoopY of [6.2, 10.6, 15.0, 19.4, 23.8, 28.0]) {
    kit.ring(0.28, 0.33, -3.2, hoopY, 1.24, m.steel, {
      ...noSolid,
      rx: -Math.PI / 2,
      segs: 14,
    });
  }

  // Symmetric secondary overflow / vent pipe mast at lx: 3.35, lz: 0.78
  kit.cyl(0.32, 0.38, 0.56, 3.35, 0.28, 0.78, m.concreteDark, { ...noSolid, segs: 12 });
  kit.cyl(0.16, 0.18, 28.6, 3.35, 14.5, 0.78, m.steel, { ...noSolid, segs: 12 });
  for (const bracketY of [4.2, 12.0, 20.0, 27.6]) {
    kit.cyl(0.24, 0.24, 0.14, 3.35, bracketY, 0.78, m.navy, { ...noSolid, segs: 12 });
  }

  // =========================================================================
  // 4. ELEVATED WATERSPHERE CROWN, CATWALK RINGS & PULSING AVIATION BEACON
  //    Upper aerial overhang (y > 26m, solid: false) reaching toward lz: -4..0
  // =========================================================================

  const crownX = 0;
  const crownZ = -1.2;

  // Flared steel pedestal collar & 4 radial gusset ribs supporting the upper sphere
  kit.cyl(2.25, 1.48, 3.40, crownX, 28.2, crownZ, m.white, { ...noSolid, segs: 20 });
  kit.cyl(2.38, 2.38, 0.32, crownX, 29.7, crownZ, m.navy, { ...noSolid, segs: 20 });
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const rx = crownX + Math.cos(a) * 1.95;
    const rz = crownZ - Math.sin(a) * 1.95;
    kit.box(0.18, 2.8, 0.95, rx, 28.4, rz, m.steel, { ...noSolid, ry: a });
  }

  // Horizontal steel catwalk deck & guardrail rings (rx: -Math.PI / 2)
  kit.ring(2.15, 3.45, crownX, 29.85, crownZ, m.steel, {
    ...noSolid,
    rx: -Math.PI / 2,
    segs: 28,
  });
  kit.ring(3.32, 3.46, crownX, 30.88, crownZ, m.darkMetal, {
    ...noSolid,
    rx: -Math.PI / 2,
    segs: 28,
  });
  kit.ring(3.34, 3.44, crownX, 30.38, crownZ, m.darkMetal, {
    ...noSolid,
    rx: -Math.PI / 2,
    segs: 28,
  });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    kit.cyl(
      0.045,
      0.045,
      1.06,
      crownX + Math.cos(a) * 3.38,
      30.38,
      crownZ - Math.sin(a) * 3.38,
      m.darkMetal,
      { ...noSolid, segs: 8 },
    );
  }

  // Steel access bridge linking the standpipe ladder mast (-3.2, 0.8) to the catwalk
  kit.box(1.9, 0.14, 0.95, -2.15, 29.82, 0.32, m.steel, { ...noSolid, ry: 0.42 });
  kit.box(1.9, 0.08, 0.06, -2.15, 30.80, 0.74, m.darkMetal, { ...noSolid, ry: 0.42 });

  // Dynamic cyan hydro-status perimeter ring under the sphere overhang
  const catwalkGlow = kit.ring(3.46, 3.60, crownX, 30.92, crownZ, m.neonCyan, {
    ...noSolid,
    rx: -Math.PI / 2,
    dynamic: true,
    segs: 28,
  });

  // Iconic mid-century white steel watersphere crown with Aggie Navy & Gold belly band
  kit.sphere(3.85, crownX, 34.9, crownZ, m.white, { ...noSolid, sy: 0.90, segs: 24 });
  kit.cyl(3.92, 3.92, 1.30, crownX, 34.9, crownZ, m.navy, { ...noSolid, segs: 24 });
  kit.cyl(3.96, 3.96, 0.18, crownX, 35.62, crownZ, m.gold, { ...noSolid, segs: 24 });
  kit.cyl(3.96, 3.96, 0.18, crownX, 34.18, crownZ, m.gold, { ...noSolid, segs: 24 });

  // High aerial "UC DAVIS" illuminated watersphere emblem sign facing south
  kit.sign('UC DAVIS', 'WATER TOWER NO. 1', 4.8, 1.08, crownX, 34.9, crownZ + 3.98, {
    bg: '#0b2341',
    fg: '#ffbf00',
    subColor: '#ffffff',
    border: '#ffbf00',
    emissive: true,
  });

  // Top cupola hatch, finial spire & elevated catwalk beacon pole
  kit.cyl(1.18, 1.32, 0.72, crownX, 38.45, crownZ, m.steel, { ...noSolid, segs: 18 });
  kit.cone(1.36, 0.92, crownX, 39.25, crownZ, m.navy, { ...noSolid, segs: 18 });
  kit.cyl(0.065, 0.11, 5.85, crownX, 42.35, crownZ, m.steel, { ...noSolid, segs: 10 });
  kit.box(0.85, 0.08, 0.08, crownX, 44.65, crownZ, m.darkMetal, noSolid);

  // Secondary forward catwalk telemetry beacon pole at lz: 1.9
  kit.cyl(0.04, 0.055, 2.8, 0, 31.3, 1.92, m.steel, { ...noSolid, segs: 8 });
  kit.sphere(0.14, 0, 32.78, 1.92, m.neonCyan, { ...noSolid, segs: 10 });

  // Pulsing neonRed aviation obstruction beacon at 45.72m apex
  const aviationBeacon = kit.sphere(0.40, crownX, 45.55, crownZ, m.neonRed, {
    ...noSolid,
    dynamic: true,
    segs: 12,
  });
  const beaconHalo = kit.ring(0.48, 0.66, crownX, 45.55, crownZ, m.neonRed, {
    ...noSolid,
    rx: -Math.PI / 2,
    dynamic: true,
    segs: 16,
  });

  // =========================================================================
  // 5. COLLIDERS, ACCENT LIGHTING, INTERACTION & DYNAMIC ANIMATION
  // =========================================================================

  // Strict collider bounds: lx in [-5.2..5.2], lz in [0.1..2.2], clear of (0, 3.1)
  kit.collide(0, 0.60, 9.0, 0.96, 4.3);
  kit.collide(-4.25, 1.52, 0.46, 0.46, 4.1);
  kit.collide(4.25, 1.52, 0.46, 0.46, 4.1);
  kit.collide(-3.2, 0.80, 1.24, 1.24, 29.0, { circleRadius: 0.62 });
  kit.collide(0, 1.56, 2.74, 0.74, 1.85);

  kit.light(0x5ce6ff, 2.6, 18, 0, 3.15, 1.85);

  kit.interact({
    id: 'WATER_TOWER_HYDRO',
    lx: 0,
    ly: 0,
    lz: 3.1,
    radius: 3.2,
    holdDurationMs: 900,
    cooldownMs: 7000,
    label: 'Hold E · Crack High-Pressure Hydro Booster',
    effect: 'SPEED_SURGE',
    title: 'High-Pressure Mainline Surge',
    subtitle: 'UC Davis Domestic Water Tower #1',
    toast: 'Hydro booster cracked! Supercharged pedal momentum activated!',
    tone: 'cyan',
    surgeSpeed: 15,
    surgeSeconds: 9,
  });

  let wheelPhase = 0;

  kit.animate((s) => {
    const dt = Math.min(Math.max(s.dt, 0), 0.1);
    const boost = Math.max(0, Number(s.activeBoost) || 0);

    // Brass pressure manifold wheel creeps with line pressure & spins fast during surge
    wheelPhase += dt * (0.35 + boost * 8.5);
    wheelRing.setRot(0, 0, wheelPhase);
    wheelHub.setRot(Math.PI / 2, wheelPhase, 0);
    for (let i = 0; i < wheelSpokes.length; i++) {
      wheelSpokes[i].mesh.setRot(0, 0, wheelSpokes[i].offset + wheelPhase);
    }

    // Dynamic cyan sight-gauge pressure column anchored at bottom ly = 1.17
    const level = Math.min(1.12, 0.48 + 0.14 * Math.sin(s.time * 2.4) + boost * 0.52);
    pressureBar.setScale(1, level, 1);
    pressureBar.setPos(-0.52, 1.17 + 0.27 * level, 1.52);

    // Pulsing neonRed aviation obstruction beacon at 45.55m
    const strobe = Math.pow(0.5 + 0.5 * Math.sin(s.time * 3.1), 3);
    const nightBoost = 0.25 * Math.max(0, Math.min(1, s.nightFactor || 0));
    const beaconScale = 0.82 + (0.48 + nightBoost) * strobe + boost * 0.25;
    aviationBeacon.setScale(beaconScale, beaconScale, beaconScale);

    const haloScale = 0.85 + 0.75 * strobe + boost * 0.35;
    beaconHalo.setScale(haloScale, haloScale, 1);

    // Subtle catwalk ring pulse
    const catwalkScale = 1 + 0.014 * Math.sin(s.time * 2.2) + boost * 0.035;
    catwalkGlow.setScale(catwalkScale, catwalkScale, 1);
  });
}
