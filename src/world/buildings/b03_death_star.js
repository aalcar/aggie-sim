/**
 * B03 — Social Sciences & Humanities Building ("The Death Star")
 * Architect: Antoine Predock (completed 1994) — Deconstructivist Brutalism.
 *
 * Adds the ground courtyard Escher stairwell portal & rotating brutalist wind-vane
 * gyroscope inside the central courtyard safe zone, plus the 19.5m West Wing
 * rooftop overlook deck and illuminated return stairwell beacon.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B03_DEATH_STAR',
  slug: 'b03_death_star',
  name: 'Social Sciences & Humanities (The Death Star)',
  district: 'CENTRAL_CAMPUS',
  campusId: 1081,
  origin: { x: 110.47, z: -85.47, yaw: 0 },
  detailRadius: 280,
  architecturalStyle: 'Antoine Predock Deconstructivist Brutalism',
  references: Object.freeze([
    'https://localwiki.org/davis/Social_Sciences_and_Humanities_Building',
    'https://campusmap.ucdavis.edu/',
    'https://theaggie.org/2016/11/01/maneuvering-through-the-maze/',
    'https://lettersandsciencemag.ucdavis.edu/uc-davis-death-star-lost-and-found-myth-and-fact-social-sciences-and-humanities',
    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/100612/42417',
  ]),
});

/** @param {import('./types.js').BuildingKit} kit */
export function build(kit) {
  // -------------------------------------------------------------------------
  // 1. Ground Courtyard Portal & Brutalist Sculpture
  //    All solid ground parts & colliders strictly inside:
  //    lx in [6.5 .. 11.5], lz in [4.5 .. 9.5]
  //    Portal pad sits open at (8.0, 0, 6.2) so descending players land cleanly.
  // -------------------------------------------------------------------------

  // Concrete compass ring & glowing cyan elevator call pad around (8.0, 6.2)
  kit.ring(1.32, 1.48, 8.0, 0.03, 6.2, 'concreteDark', {
    rx: -Math.PI / 2,
    segs: 32,
    solid: false,
  });
  kit.cyl(1.12, 1.18, 0.08, 8.0, 0.04, 6.2, 'concrete', {
    segs: 24,
    solid: false,
  });
  kit.ring(0.84, 1.04, 8.0, 0.09, 6.2, 'neonCyan', {
    rx: -Math.PI / 2,
    segs: 24,
    solid: false,
  });
  kit.cyl(0.52, 0.56, 0.03, 8.0, 0.085, 6.2, 'neonCyan', {
    segs: 18,
    solid: false,
  });

  // Cardinal compass ticks around the ground ring (within +/- 1.42m of (8.0, 6.2))
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2;
    const tx = 8.0 + Math.cos(angle) * 1.4;
    const tz = 6.2 + Math.sin(angle) * 1.4;
    kit.box(0.22, 0.09, 0.22, tx, 0.045, tz, 'steel', {
      ry: angle,
      solid: false,
    });
  }

  // Antoine Predock angular brutalist concrete stairwell kiosk / obelisk at (10.2, 7.8)
  // Footprint [9.1 .. 11.3] x [6.7 .. 8.9] stays clear of (8.0, 6.2) and inside [6.5..11.5] x [4.5..9.5]
  kit.box(2.1, 0.44, 2.1, 10.2, 0.22, 7.8, 'concreteDark', {
    solid: true,
    collideH: 5.8,
  });
  kit.box(1.48, 5.4, 1.48, 10.2, 2.7, 7.8, 'concrete', {
    solid: true,
    collideH: 5.4,
  });
  kit.box(0.42, 6.0, 1.85, 10.85, 3.0, 7.8, 'concreteDark', {
    solid: true,
    collideH: 6.0,
  });

  // Escher-inspired cantilevered stair-step blocks wrapping the obelisk
  const steps = [
    [9.45, 0.85, 7.05],
    [9.45, 1.45, 7.55],
    [9.45, 2.05, 8.05],
    [9.95, 2.65, 8.45],
    [10.45, 3.25, 8.45],
  ];
  for (const [sx, sy, sz] of steps) {
    kit.box(0.68, 0.28, 0.68, sx, sy, sz, 'concreteDark', { solid: false });
  }

  // Recessed cyan vertical stairwell light slit facing the portal pad
  kit.box(0.14, 3.4, 0.14, 9.44, 2.4, 7.22, 'neonCyan', { solid: false });

  // Tilted steel canopy fin projecting diagonally overhead toward the elevator pad
  kit.box(3.3, 0.16, 1.5, 9.35, 4.75, 7.05, 'steel', {
    rx: 0.16,
    ry: 0.62,
    rz: -0.26,
    solid: false,
  });
  kit.box(3.1, 0.24, 0.26, 9.35, 4.66, 7.05, 'darkMetal', {
    rx: 0.16,
    ry: 0.62,
    rz: -0.26,
    solid: false,
  });

  // Dynamic rotating brutalist steel wind-vane gyroscope atop the obelisk
  kit.cyl(0.08, 0.13, 1.35, 10.2, 6.08, 7.8, 'darkMetal', {
    segs: 12,
    solid: false,
  });
  const gyroOuter = kit.ring(0.76, 0.92, 10.2, 7.05, 7.8, 'steel', {
    segs: 24,
    dynamic: true,
    solid: false,
  });
  const gyroInner = kit.ring(0.46, 0.56, 10.2, 7.05, 7.8, 'neonCyan', {
    segs: 20,
    dynamic: true,
    solid: false,
  });
  const gyroVane = kit.box(1.85, 0.1, 0.14, 10.2, 7.05, 7.8, 'steel', {
    dynamic: true,
    solid: false,
  });
  kit.sphere(0.2, 10.2, 7.05, 7.8, 'bronze', {
    segs: 12,
    solid: false,
  });

  // Courtyard plaque & stairwell accent light
  kit.sign(
    'THE DEATH STAR • ESCHER STAIRWELL',
    'SSHB (1994) • Antoine Predock',
    2.0,
    0.68,
    9.4,
    2.25,
    7.4,
    {
      ry: -Math.PI * 0.72,
      bg: '#1e2228',
      fg: '#7df9ff',
      subColor: '#e6d7b9',
      border: '#00e5ff',
      emissive: true,
      doubleSide: true,
    },
  );
  kit.light(0x00e5ff, 1.8, 18, 8.8, 3.4, 6.9);

  kit.interact({
    id: 'DEATH_STAR_ROOF_UP',
    lx: 8.0,
    ly: 0,
    lz: 6.2,
    radius: 3.8,
    yRadius: 3.5,
    holdDurationMs: 0,
    effect: 'ELEVATOR',
    teleportWorld: { x: 86.47, y: 19.65, z: -85.47, yaw: 1.57 },
    label: 'Press E: Ascend Escher Stairwell to Death Star Roof (19.5m)',
    title: '🏛️ DEATH STAR ROOFTOP LABYRINTH!',
    subtitle: 'Antoine Predock Concrete Overlook • 19.5m Elevation',
    toast: '🌀 Climbed the Escher concrete stairwell to the Death Star roof!',
    tone: 'cyan',
  });

  // -------------------------------------------------------------------------
  // 2. Rooftop Overlook & Return Portal (West Wing Roof)
  //    lx = -24.0, ly = 19.51, lz = 0.0 -> world (86.47, 19.51, -85.47)
  // -------------------------------------------------------------------------

  // Concrete parapet deck pad: lx in [-27..-21], lz in [-3..3], base at ly = 19.51
  kit.box(6.0, 0.12, 6.0, -24.0, 19.57, 0.0, 'concrete', { solid: false });
  kit.box(4.5, 0.04, 4.5, -24.0, 19.64, 0.0, 'concreteDark', { solid: false });

  // Perimeter parapet curbs & east overlook steel rail framing the view
  kit.box(0.3, 0.85, 6.0, -26.85, 20.05, 0.0, 'concreteDark', { solid: false });
  kit.box(5.7, 0.55, 0.3, -24.0, 19.9, -2.85, 'concreteDark', { solid: false });
  kit.box(5.7, 0.55, 0.3, -24.0, 19.9, 2.85, 'concreteDark', { solid: false });
  kit.box(0.3, 0.75, 1.4, -21.15, 20.0, -2.3, 'concrete', { solid: false });
  kit.box(0.3, 0.75, 1.4, -21.15, 20.0, 2.3, 'concrete', { solid: false });
  kit.box(0.08, 0.08, 3.2, -21.15, 20.42, 0.0, 'steel', { solid: false });

  // Illuminated return stairwell beacon kiosk at lx = -24, ly = 20.6, lz = -2.2
  kit.box(1.8, 2.1, 0.9, -24.0, 20.6, -2.2, 'concrete', { solid: false });
  kit.box(2.15, 0.22, 1.3, -24.0, 21.75, -2.15, 'steel', {
    rx: 0.22,
    solid: false,
  });
  kit.box(1.1, 1.35, 0.14, -24.0, 20.6, -1.72, 'neonCyan', { solid: false });
  kit.box(0.14, 1.55, 0.2, -24.55, 20.6, -1.7, 'darkMetal', { solid: false });
  kit.box(0.14, 1.55, 0.2, -23.45, 20.6, -1.7, 'darkMetal', { solid: false });
  kit.cyl(0.08, 0.12, 1.2, -24.0, 22.35, -2.2, 'darkMetal', {
    segs: 12,
    solid: false,
  });

  // Rooftop kiosk plaque
  kit.sign(
    'DEATH STAR ROOFTOP OVERLOOK',
    'Central Valley & Sierra Axis • 19.5m',
    2.1,
    0.64,
    -24.0,
    21.35,
    -1.62,
    {
      ry: 0,
      bg: '#1e2228',
      fg: '#7df9ff',
      subColor: '#f3ead8',
      border: '#00e5ff',
      emissive: true,
      doubleSide: false,
    },
  );

  // Dynamic pulsing neon beacon rings (pad ring + elevated kiosk halo)
  const roofPadRing = kit.ring(1.05, 1.28, -24.0, 19.67, 0.0, 'neonCyan', {
    rx: -Math.PI / 2,
    segs: 28,
    dynamic: true,
    solid: false,
  });
  const roofHaloRing = kit.ring(0.52, 0.7, -24.0, 22.95, -2.2, 'neonCyan', {
    segs: 24,
    dynamic: true,
    solid: false,
  });

  kit.interact({
    id: 'DEATH_STAR_ROOF_DOWN',
    lx: -24.0,
    ly: 19.51,
    lz: 0.0,
    radius: 3.8,
    yRadius: 3.5,
    holdDurationMs: 0,
    effect: 'ELEVATOR',
    teleportWorld: { x: 118.47, y: 0.15, z: -79.27, yaw: 0 },
    label: 'Press E: Descend Escher Stairwell to Death Star Courtyard',
    title: '🌀 BACK TO THE COURTYARD!',
    subtitle: 'Social Sciences & Humanities • Ground Level',
    toast: '🌀 Descended the Death Star concrete labyrinth back to the courtyard!',
    tone: 'cyan',
  });

  // -------------------------------------------------------------------------
  // 3. Animations (gyroscope rotation + pulsing rooftop neon beacons)
  // -------------------------------------------------------------------------
  kit.animate((s) => {
    const t = s.time;
    const boost = 1 + s.activeBoost * 1.6;
    gyroOuter.setRot(0.35 * Math.sin(t * 0.7), t * 0.9 * boost, 0.25 * Math.cos(t * 0.5));
    gyroInner.setRot(-t * 1.4 * boost, t * 0.6, 0.5);
    gyroVane.setRot(0, -t * 1.25 * boost, 0.14 * Math.sin(t * 1.6));

    const pulse = 1 + 0.08 * Math.sin(t * 3.2);
    roofPadRing.setScale(pulse, pulse, 1);

    const haloPulse = 1 + 0.12 * Math.sin(t * 2.6 + 1.0);
    roofHaloRing.setRot(Math.PI * 0.35 * Math.sin(t * 0.8), t * 1.1, 0);
    roofHaloRing.setScale(haloPulse, haloPulse, 1);
  });
}
