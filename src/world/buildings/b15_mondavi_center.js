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
  origin: Object.freeze({ x: 69.81, z: 830.74, yaw: 1.7901 }),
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
  // 1-2. Grand stepped sandstone & concrete plinth (socketed to lz = -1.2)
  kit.box(27.8, 0.22, 3.75, 0, 0.11, 0.675, 'sandstone', { solid: false });
  kit.box(26.8, 0.22, 3.25, 0, 0.33, 0.425, 'concrete', { solid: false });

  // 3. Red-carpet premiere runner on the upper gallery landing (socketed to lz = -1.2)
  kit.box(4.0, 0.04, 3.225, 0, 0.45, 0.4125, 'hotRed', { solid: false });

  // 4-7. Soaring warm Indian-sandstone colonnade piers + deep return wing walls (lz = -1.2)
  const pierXs = [-12.8, -5.4, 5.4, 12.8];
  for (const px of pierXs) {
    kit.box(1.45, 11.4, 1.10, px, 5.92, 1.90, 'sandstone', { solid: false });
    kit.box(1.42, 11.4, 2.65, px, 5.92, 0.125, 'sandstone', { solid: false });
    kit.collide(px, 1.90, 1.45, 1.10, 11.6);
  }

  // Outer side architectural return wing cheeks & stepped reveal pilasters (lz = -1.2 .. 2.35)
  for (const side of [-1, 1]) {
    kit.box(0.24, 11.90, 3.50, side * 13.62, 6.06, 0.55, 'sandstone', { solid: false });
    kit.box(0.08, 11.80, 3.55, side * 13.76, 6.06, 0.55, 'darkMetal', { solid: false });
    for (const ry of [4.35, 6.35, 8.80]) {
      kit.box(0.34, 0.16, 3.60, side * 13.68, ry, 0.58, 'stuccoTrim', { solid: false });
    }
  }

  // 8-9. Acoustic wood soffit, sandstone entablature beam & dark steel canopy roof cornice (lz = -1.2)
  kit.box(27.2, 0.14, 3.66, 0, 11.56, 0.63, 'woodLight', { solid: false });
  kit.box(27.6, 0.48, 3.72, 0, 11.86, 0.66, 'sandstone', { solid: false });
  kit.box(28.0, 0.24, 3.76, 0, 12.22, 0.68, 'darkMetal', { solid: false });

  // 10-13. Diagonal steel truss braces & horizontal tie-beams tying canopy into parent wall (lz = -1.2)
  for (const px of pierXs) {
    kit.box(0.16, 2.20, 0.16, px, 10.75, 1.15, 'steel', { rx: 0.65, solid: false });
    kit.box(0.22, 0.24, 3.40, px, 11.38, 0.50, 'steel', { solid: false });
  }

  // 14. Horizontal steel atrium spandrel beams across center & side bays (lz = -1.2)
  kit.box(9.4, 0.24, 2.38, 0, 6.35, -0.01, 'steel', { solid: false });
  for (const gx of [-9.1, 9.1]) {
    kit.box(6.0, 0.24, 2.38, gx, 6.35, -0.01, 'steel', { solid: false });
  }

  // 15. Solid backing shell & illuminated warm lobby interior backdrop (lz = -1.2 .. 0.38)
  kit.box(26.8, 11.20, 1.36, 0, 6.04, -0.52, 'darkMetal', { solid: false });
  kit.box(25.2, 11.0, 0.22, 0, 5.94, 0.27, 'windowWarm', { solid: false });

  // 16-17. Reclaimed Douglas-fir-inspired warm wood acoustic wall panels & return headers
  for (const wx of [-9.1, 9.1]) {
    kit.box(4.8, 10.2, 0.14, wx, 5.54, 0.45, 'woodLight', { solid: false });
    kit.box(4.8, 0.22, 1.68, wx, 10.68, -0.36, 'woodLight', { solid: false });
  }

  // 18-20. Translucent glass-curtain atrium bays (center + flanking)
  kit.box(9.4, 10.9, 0.10, 0, 5.89, 1.15, 'glass', { solid: false });
  for (const gx of [-9.1, 9.1]) {
    kit.box(6.0, 10.9, 0.10, gx, 5.89, 1.15, 'glass', { solid: false });
  }

  // 21-22. Vertical steel curtain-wall mullions
  for (const mx of [-2.2, 2.2]) {
    kit.box(0.14, 10.9, 0.20, mx, 5.89, 1.18, 'steel', { solid: false });
  }

  // 23-25. Entrance portal canopy soffit & bronze double-door stile returns (lz = -1.2)
  kit.box(9.4, 0.22, 3.52, 0, 4.35, 0.56, 'darkMetal', { solid: false });
  for (const bx of [-2.2, 2.2]) {
    kit.box(0.22, 3.85, 2.58, bx, 2.36, 0.09, 'bronze', { solid: false });
  }

  // 25b. Upper Grand Acoustic Clerestory Glass Tie-In & Crown (ly = 12.34 .. 15.84, lz = -1.2)
  kit.box(24.4, 2.85, 1.40, 0, 13.76, -0.50, 'windowWarm', { solid: false });
  kit.box(24.6, 2.85, 0.14, 0, 13.76, 0.55, 'glass', { solid: false });
  for (const px of pierXs) {
    kit.box(1.36, 3.15, 2.40, px, 13.88, 0.00, 'sandstone', { solid: false });
  }
  for (const mx of [-9.1, -2.2, 2.2, 9.1]) {
    kit.box(0.14, 2.88, 1.80, mx, 13.76, -0.30, 'steel', { solid: false });
  }
  for (const side of [-1, 1]) {
    kit.box(0.24, 3.20, 2.25, side * 13.62, 13.90, -0.075, 'sandstone', { solid: false });
    kit.box(0.08, 3.18, 2.28, side * 13.76, 13.90, -0.075, 'darkMetal', { solid: false });
  }
  kit.box(27.6, 0.44, 2.55, 0, 15.42, 0.075, 'sandstone', { solid: false });
  kit.box(28.0, 0.20, 2.65, 0, 15.74, 0.125, 'darkMetal', { solid: false });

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
