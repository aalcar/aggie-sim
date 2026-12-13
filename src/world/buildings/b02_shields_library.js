/**
 * B02: Peter J. Shields Library West Colonnade.
 * Scholars colonnade pergola, fluted columns, book-relief stele, stacked volumes,
 * kinetic brass celestial armillary sphere, and 24-hour finals espresso cart.
 * Strictly occupies local lx in [-26.5 .. -20.2], lz in [-11.0 .. -3.0] so the
 * main library shell, north Quad bike racks, and reading-room aisles remain clear.
 */

export const META = Object.freeze({
  id: 'B02_SHIELDS_LIBRARY',
  slug: 'b02_shields_library',
  name: 'Peter J. Shields Library West Colonnade',
  district: 'CENTRAL_CAMPUS',
  campusId: null,
  origin: { x: 0, z: 260.21, yaw: 0 },
  detailRadius: 260,
  architecturalStyle: 'Classical Modernist & Teal Glass-Block Tower',
  references: [
    'https://events.library.ucdavis.edu/shields_library',
    'https://library.ucdavis.edu/library/peter-j-shields-library/',
    'https://lettersandsciencemag.ucdavis.edu/arts-humanities/uc-davis-alum-reflects-on-art-history',
  ],
});

/** @param {import('./types.js').BuildingKit} kit */
export function build(kit) {
  // 1. Stepped limestone colonnade plinth and teal glass-block accent curb
  kit.box(6.1, 0.14, 7.8, -23.35, 0.07, -7.0, 'concrete', { receiveShadow: true });
  kit.box(5.7, 0.12, 7.4, -23.35, 0.2, -7.0, 'stuccoTrim', { receiveShadow: true });
  kit.box(0.32, 0.45, 7.2, -26.05, 0.48, -7.0, 'teal', { castShadow: true, receiveShadow: true });

  // 2. Four fluted limestone columns with bases and Classical Modernist capitals
  const colPositions = [
    [-25.55, -8.1],
    [-21.15, -8.1],
    [-25.55, -3.8],
    [-21.15, -3.8],
  ];
  for (const [cx, cz] of colPositions) {
    kit.box(0.64, 0.22, 0.64, cx, 0.37, cz, 'stuccoTrim', { castShadow: true, receiveShadow: true });
    kit.cyl(0.22, 0.25, 3.6, cx, 2.28, cz, 'stucco', { segs: 12, castShadow: true, receiveShadow: true });
    kit.box(0.68, 0.22, 0.68, cx, 4.19, cz, 'stuccoTrim', { castShadow: true, receiveShadow: true });
    kit.collide(cx, cz, 0.68, 0.68, 4.3);
  }

  // 3. Teal-and-stucco Scholars Colonnade pergola entablature & rafters
  kit.box(0.42, 0.36, 5.2, -25.55, 4.48, -5.95, 'stucco', { castShadow: true });
  kit.box(0.42, 0.36, 5.2, -21.15, 4.48, -5.95, 'stucco', { castShadow: true });
  kit.box(5.2, 0.38, 0.36, -23.35, 4.49, -8.3, 'teal', { castShadow: true });
  kit.box(5.2, 0.38, 0.36, -23.35, 4.49, -3.6, 'teal', { castShadow: true });
  for (const rz of [-7.2, -5.95, -4.7]) {
    kit.box(4.9, 0.18, 0.2, -23.35, 4.74, rz, 'wood', { castShadow: true });
  }
  kit.box(1.4, 0.1, 4.6, -23.35, 4.86, -5.95, 'glass');

  // 4. Carved book-relief limestone stele & oversized stacked leather-bound volumes
  kit.box(1.1, 0.36, 1.5, -24.6, 0.44, -5.95, 'sandstone', { castShadow: true, receiveShadow: true });
  kit.box(0.55, 2.2, 1.15, -24.65, 1.72, -5.95, 'stuccoTrim', { castShadow: true, receiveShadow: true });
  kit.box(0.08, 1.35, 0.78, -24.35, 1.85, -5.95, 'teal', { castShadow: true });
  kit.box(0.1, 0.56, 0.52, -24.28, 1.85, -5.95, 'goldMetal', { castShadow: true });

  kit.box(0.92, 0.24, 0.68, -24.55, 0.38, -4.55, 'navy', { ry: 0.14, castShadow: true });
  kit.box(0.82, 0.22, 0.62, -24.55, 0.61, -4.55, 'terracotta', { ry: -0.18, castShadow: true });
  kit.box(0.72, 0.2, 0.54, -24.55, 0.82, -4.55, 'pubGreen', { ry: 0.28, castShadow: true });
  kit.collide(-24.6, -5.25, 1.2, 2.9, 2.8);

  // 5. Rotating brass celestial armillary sphere on carved octagonal plinth
  kit.cyl(0.52, 0.6, 0.95, -24.8, 0.735, -9.6, 'sandstone', { segs: 8, castShadow: true, receiveShadow: true });
  kit.cyl(0.32, 0.42, 0.16, -24.8, 1.28, -9.6, 'bronze', { segs: 12, castShadow: true });
  const outerRing = kit.ring(0.58, 0.68, -24.8, 2.02, -9.6, 'goldMetal', { dynamic: true, rx: 0.35, castShadow: true });
  const innerRing = kit.ring(0.42, 0.5, -24.8, 2.02, -9.6, 'gold', { dynamic: true, rx: -0.45, ry: 0.9, castShadow: true });
  const celestialGlobe = kit.sphere(0.24, -24.8, 2.02, -9.6, 'teal', { dynamic: true, segs: 14, castShadow: true });
  kit.collide(-24.8, -9.6, 1.25, 1.25, 2.7);

  // 6. Shaded scholar study benches
  for (const bz of [-6.7, -4.8]) {
    kit.box(0.62, 0.1, 1.45, -22.15, 0.72, bz, 'wood', { castShadow: true, receiveShadow: true });
    kit.box(0.54, 0.42, 1.3, -22.15, 0.46, bz, 'darkMetal', { castShadow: true });
    kit.collide(-22.15, bz, 0.66, 1.48, 0.8);
  }

  // 7. Late-night finals espresso cart with steam canister & glowing menu board
  kit.box(2.0, 0.92, 1.1, -22.0, 0.72, -10.05, 'espresso', { castShadow: true, receiveShadow: true });
  kit.box(2.14, 0.09, 1.24, -22.0, 1.22, -10.05, 'woodLight', { castShadow: true, receiveShadow: true });
  kit.cyl(0.22, 0.24, 0.56, -22.52, 1.54, -10.05, 'steel', { segs: 12, castShadow: true });
  kit.cyl(0.08, 0.14, 0.28, -22.52, 1.96, -10.05, 'windowWarm', { segs: 10 });
  kit.box(2.2, 0.12, 1.35, -22.0, 2.58, -10.05, 'teal', { castShadow: true });
  kit.box(0.08, 1.32, 0.08, -22.96, 1.92, -9.55, 'darkMetal', { castShadow: true });
  kit.box(0.08, 1.32, 0.08, -21.04, 1.92, -9.55, 'darkMetal', { castShadow: true });
  kit.box(1.15, 0.62, 0.08, -21.65, 1.68, -9.62, 'neonGold');
  kit.collide(-22.0, -10.05, 2.16, 1.26, 2.6);

  // 8. Architectural plaques & warm pavilion light
  kit.sign('SHIELDS SCHOLARS COLONNADE', 'PETER J. SHIELDS LIBRARY • EST. 1940', 3.8, 0.56, -23.35, 4.49, -8.5, {
    ry: Math.PI,
    bg: '#022851',
    fg: '#FFBF00',
    subColor: '#F3EAD8',
    border: '#498780',
    emissive: true,
  });
  kit.sign('24-HR FINALS STUDY PAVILION', 'READING ROOM ESPRESSO FUEL', 2.0, 0.34, -22.0, 2.58, -10.75, {
    ry: Math.PI,
    bg: '#1C110A',
    fg: '#FFBF00',
    subColor: '#FFF2CA',
    border: '#FFBF00',
    emissive: true,
  });
  kit.light(0xffd27d, 1.35, 14, -23.2, 3.6, -7.8);

  // 9. Interaction: 24-Hour Finals Study Espresso (+25% Speed)
  kit.interact({
    id: 'SHIELDS_FINALS_CART',
    lx: -22.0,
    lz: -11.8,
    radius: 3.8,
    holdDurationMs: 900,
    effect: 'CAFFEINE',
    label: 'Hold E: Grab Shields 24-Hour Finals Study Espresso (+25% Speed)',
    title: '📚 SHIELDS FINALS FUEL!',
    subtitle: 'Peter J. Shields Library • +25% Speed Boost',
    toast: '☕ Grabbed a late-night Shields Reading Room espresso — brain and bike at +25% speed!',
    tone: 'gold',
  });

  // 10. Kinetic animation for the brass celestial armillary sphere
  let spinPhase = 0;
  kit.animate((s) => {
    const dt = Math.min(s.dt, 0.1);
    const boost = 1 + s.activeBoost * 3.0;
    spinPhase += dt * boost;
    outerRing.setRot(0.35, spinPhase * 0.65, Math.sin(spinPhase * 0.4) * 0.12);
    innerRing.setRot(-0.45 + Math.cos(spinPhase * 0.5) * 0.18, -spinPhase * 1.15, 0.25);
    celestialGlobe.setRot(0.15, spinPhase * 1.6, 0);
  });
}
