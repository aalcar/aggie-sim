/**
 * Robert & Margrit Mondavi Center for the Performing Arts (B15)
 * BOORA Architects Sandstone & Glass Grand Lobby Modernism.
 * Pure BuildingKit module — zero `'three'` imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B15_MONDAVI_CENTER',
  slug: 'b15_mondavi_center',
  name: 'Robert & Margrit Mondavi Center for the Performing Arts',
  district: 'ARTS_QUAD',
  campusId: 1125,
  origin: { x: 69.81, z: 830.74, yaw: 1.79 },
  detailRadius: 320,
  architecturalStyle: 'BOORA Architects Sandstone & Glass Grand Lobby Modernism',
  references: Object.freeze([
    'https://www.mondaviarts.org/',
    'https://localwiki.org/davis/Mondavi_Center',
    'https://campusmap.ucdavis.edu/',
  ]),
});

/** @param {import('./types.js').BuildingKit} kit */
export function build(kit) {
  // 1-2. Grand stepped sandstone & concrete plinth
  kit.box(27.6, 0.22, 2.30, 0, 0.11, 1.40, 'sandstone', { solid: false });
  kit.box(26.4, 0.22, 1.80, 0, 0.33, 1.15, 'concrete', { solid: false });

  // 3. Red-carpet premiere runner on the upper gallery landing
  kit.box(4.0, 0.04, 1.75, 0, 0.45, 1.15, 'hotRed', { solid: false });

  // 4-7. Soaring warm Indian-sandstone colonnade piers
  const pierXs = [-12.8, -5.4, 5.4, 12.8];
  for (const px of pierXs) {
    kit.box(1.45, 11.4, 1.10, px, 5.92, 1.90, 'sandstone');
    kit.collide(px, 1.90, 1.45, 1.10, 11.6);
  }

  // 8-9. Sandstone entablature beam & dark steel canopy roof cornice
  kit.box(27.4, 0.48, 2.20, 0, 11.86, 1.42, 'sandstone');
  kit.box(27.8, 0.24, 2.32, 0, 12.22, 1.40, 'darkMetal');

  // 10-13. Diagonal steel truss braces tying canopy to piers
  for (const px of pierXs) {
    kit.box(0.16, 2.20, 0.16, px, 10.75, 1.15, 'steel', { rx: 0.65, solid: false });
  }

  // 14. Horizontal steel atrium spandrel beam
  kit.box(9.4, 0.24, 0.28, 0, 6.35, 1.18, 'steel', { solid: false });

  // 15. Illuminated warm lobby interior backdrop
  kit.box(25.2, 11.0, 0.20, 0, 5.94, 0.28, 'windowWarm');

  // 16-17. Reclaimed Douglas-fir-inspired warm wood acoustic wall panels
  for (const wx of [-9.1, 9.1]) {
    kit.box(4.8, 10.2, 0.14, wx, 5.54, 0.45, 'woodLight', { solid: false });
  }

  // 18-20. Translucent glass-curtain atrium bays (center + flanking)
  kit.box(9.4, 10.9, 0.10, 0, 5.89, 1.15, 'glass');
  for (const gx of [-9.1, 9.1]) {
    kit.box(6.0, 10.9, 0.10, gx, 5.89, 1.15, 'glass');
  }

  // 21-22. Vertical steel curtain-wall mullions
  for (const mx of [-2.2, 2.2]) {
    kit.box(0.14, 10.9, 0.20, mx, 5.89, 1.18, 'steel', { solid: false });
  }

  // 23-25. Entrance portal canopy soffit & bronze double-door stiles
  kit.box(9.4, 0.22, 1.20, 0, 4.35, 1.72, 'darkMetal', { solid: false });
  for (const bx of [-2.2, 2.2]) {
    kit.box(0.22, 3.85, 0.24, bx, 2.36, 1.26, 'bronze', { solid: false });
  }

  // 26. Acoustic chandelier suspension rod
  kit.cyl(0.035, 0.035, 2.30, 0, 10.45, 1.50, 'steel', { solid: false });

  // 27-29. Counter-rotating shimmering golden acoustic chandelier rings
  const outerRing = kit.ring(0.70, 0.86, 0, 8.55, 1.50, 'goldMetal', {
    dynamic: true,
    rx: 1.12,
    solid: false,
  });
  const innerRing = kit.ring(0.45, 0.58, 0, 8.30, 1.50, 'neonGold', {
    dynamic: true,
    rx: -1.12,
    solid: false,
  });
  const coreRing = kit.ring(0.24, 0.32, 0, 8.05, 1.50, 'gold', {
    dynamic: true,
    rx: 0.72,
    solid: false,
  });

  // 30-33. Golden acoustic pendant spheres (1 central + 3 orbiting)
  const centerSphere = kit.sphere(0.20, 0, 7.65, 1.50, 'gold', {
    dynamic: true,
    solid: false,
  });
  const pendantSpheres = [0, 1, 2].map((idx) => {
    const angle = (idx * Math.PI * 2) / 3;
    return kit.sphere(
      0.12,
      Math.cos(angle) * 0.60,
      7.88,
      1.50 + Math.sin(angle) * 0.60,
      'neonGold',
      { dynamic: true, solid: false },
    );
  });

  // 34-35. Backlit box-office marquee housing & sign
  kit.box(8.7, 1.50, 0.16, 0, 5.20, 2.18, 'darkMetal', { solid: false });
  kit.sign('MONDAVI CENTER', 'JACKSON HALL • VANDERHOEF STUDIO', 8.5, 1.35, 0, 5.2, 2.3, {
    bg: '#0c1629',
    fg: '#ffcf5c',
    subColor: '#f5e6c8',
    border: '#d4a24c',
    emissive: true,
  });

  // 36-41. Brass & velvet red-carpet premiere stanchion bollards
  for (const sx of [-2.35, 2.35]) {
    kit.cyl(0.055, 0.13, 0.90, sx, 0.89, 1.75, 'goldMetal', { solid: false });
    kit.cyl(0.055, 0.13, 0.90, sx, 0.67, 2.38, 'goldMetal', { solid: false });
    kit.cyl(0.032, 0.032, 0.66, sx, 1.12, 2.065, 'hotRed', { rx: 1.24, solid: false });
    kit.collide(sx, 2.06, 0.26, 0.88, 1.1);
  }

  // 42-43. Concert poster vitrine (east facade right bay)
  kit.box(2.10, 2.55, 0.22, 9.1, 1.95, 1.98, 'bronze');
  kit.box(1.72, 2.12, 0.08, 9.1, 1.95, 2.10, 'windowWarm', { solid: false });
  kit.collide(9.1, 1.98, 2.10, 0.30, 3.2);

  // 44-45. Box-office ticket showcase kiosk (east facade left bay)
  kit.box(2.20, 2.55, 0.22, -9.1, 1.95, 1.98, 'bronze');
  kit.box(1.80, 1.55, 0.08, -9.1, 2.25, 2.10, 'windowWarm', { solid: false });
  kit.collide(-9.1, 1.98, 2.20, 0.30, 3.2);

  // Main facade curtain-wall collider
  kit.collide(0, 0.72, 26.8, 1.15, 12.0);

  // 46. Warm architectural lobby & marquee wash light
  kit.light(0xffd28a, 1.4, 18, 0, 6.8, 2.1);

  // Interactive intermission concert chimes
  kit.interact({
    id: 'MONDAVI_CHIME',
    lx: 0,
    lz: 4.2,
    radius: 4.2,
    holdDurationMs: 0,
    effect: 'CHIME',
    label: 'Press E: Sound the Mondavi Center Intermission Concert Chimes',
    title: '🎼 JACKSON HALL ACOUSTICS!',
    subtitle: 'Mondavi Center for the Performing Arts • Curtain Call!',
    toast: '🎶 Resonant four-note concert hall chimes shimmer through the Mondavi sandstone lobby!',
    tone: 'gold',
  });

  // Kinetic acoustic chandelier mobile animation (boosts shimmer & spin on chime)
  kit.animate((s) => {
    const t = s.time;
    const boost = s.activeBoost;
    const spinRate = 0.45 + boost * 3.2;
    const shimmer = 0.08 + boost * 0.16;

    outerRing.setRot(
      1.12 + Math.sin(t * 0.9) * shimmer,
      t * spinRate,
      Math.cos(t * 0.7) * 0.12,
    );
    innerRing.setRot(
      -1.12 + Math.cos(t * 1.1) * shimmer,
      -t * spinRate * 1.45,
      Math.sin(t * 0.85) * 0.15,
    );
    coreRing.setRot(
      0.72 + Math.sin(t * 1.4) * shimmer,
      t * spinRate * 2.1,
      Math.cos(t * 1.2) * 0.22,
    );

    const centerPulse = 1 + boost * 0.25 * (0.5 + 0.5 * Math.sin(t * 7.0));
    centerSphere.setPos(0, 7.65 + Math.sin(t * 2.0) * (0.06 + boost * 0.14), 1.50);
    centerSphere.setScale(centerPulse, centerPulse, centerPulse);

    for (let i = 0; i < pendantSpheres.length; i++) {
      const angle = t * (0.7 + boost * 2.6) + (i * Math.PI * 2) / pendantSpheres.length;
      const orbitR = 0.60 + boost * 0.08 * Math.sin(t * 5.0 + i);
      const bobY = 7.88 + Math.sin(t * 2.4 + i * 2.1) * (0.09 + boost * 0.15);
      const pScale = 1 + boost * 0.28 * (0.5 + 0.5 * Math.sin(t * 8.0 + i));
      const sphere = pendantSpheres[i];
      sphere.setPos(Math.cos(angle) * orbitR, bobY, 1.50 + Math.sin(angle) * orbitR);
      sphere.setScale(pScale, pScale, pScale);
    }
  });
}
