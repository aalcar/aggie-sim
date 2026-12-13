/**
 * Hickey Gymnasium (1938 Streamline Moderne Hall) — Architectural Module B23.
 *
 * Dedicated in spring 1938 as a WPA-funded concrete Physical Education Building
 * designed by William C. Hays and renamed in 1972 for legendary UC Davis coach
 * and athletic director Vernard B. "Vern" Hickey. Features a stepped Streamline
 * Moderne portal, fluted vertical pilasters, horizontal speed-stripe moldings,
 * Art Deco chevron frieze, championship banners, rotating golden trophy globe,
 * and interactive Aggie Athletics victory bass drum.
 *
 * Pure BuildingKit module — zero `'three'` imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B23_HICKEY_GYM',
  slug: 'b23_hickey_gym',
  name: 'Hickey Gymnasium (1938 Streamline Moderne Hall)',
  district: 'CENTRAL_CAMPUS',
  campusId: 232,
  origin: Object.freeze({ x: 13.80, z: -181.72, yaw: -1.3546 }),
  detailRadius: 250,
  architecturalStyle: '1938 WPA Streamline Moderne / Art Deco Concrete',
  references: Object.freeze([
    'https://localwiki.org/davis/Hickey_Gym',
    'https://campusmap.ucdavis.edu/',
  ]),
});

/**
 * Builds the 1938 Hickey Gymnasium Streamline Moderne entrance portal,
 * championship banners, rotating golden athletics trophy globe, and
 * interactive Aggie victory bass drum.
 *
 * All structural returns socket to `lz = -1.2m` inside the parent building
 * (`{ solid: false }`), with all colliders strictly at `lz > 0` within
 * `lx in [-6.5 .. 6.5]`, `lz in [0.1 .. 2.4]`.
 *
 * @param {import('./types.js').BuildingKit} kit
 */
export function build(kit) {
  const m = kit.mats;

  // 1-2. Stepped concrete entrance plinth & upper threshold step (walkable, socketed to lz = -1.2)
  kit.box(12.6, 0.14, 3.5, 0, 0.07, 0.55, m.concrete, { solid: false });
  kit.box(5.8, 0.1, 2.42, 0, 0.19, 0.01, m.concreteDark, { solid: false });

  // 3. Recessed WPA concrete facade wall (mesh socketed to lz = -1.2; collider strictly at lz > 0)
  kit.box(12.2, 5.2, 1.56, 0, 2.74, -0.42, m.stucco, { solid: false });
  kit.collide(0, 0.24, 12.2, 0.24, 5.2, { baseOffset: 0.14 });

  // 4-9. Glazed Art Deco lobby doors, bronze lintel & radial transom grille
  kit.box(3.4, 3.2, 0.08, 0, 1.84, 0.39, m.windowWarm, { solid: false });
  kit.box(2.5, 2.45, 0.06, 0, 1.46, 0.45, m.glass, { solid: false });
  kit.box(0.08, 2.48, 0.1, 0, 1.48, 0.47, m.bronze, { solid: false });
  kit.box(2.74, 0.14, 0.16, 0, 2.74, 0.46, m.bronze, { solid: false });
  kit.box(2.74, 0.08, 0.12, 0, 3.44, 0.46, m.goldMetal, { solid: false });
  kit.box(0.1, 0.64, 0.1, 0, 3.1, 0.47, m.goldMetal, { solid: false });

  // 10-19. Stepped concrete portal piers, corner fins & vertical fluted pilasters (socketed to lz = -1.2)
  for (const sx of [-1, 1]) {
    // Inner stepped portal pilasters
    kit.box(0.92, 4.95, 2.28, sx * 2.05, 2.61, -0.06, m.concrete, { solid: false });
    kit.collide(sx * 2.05, 0.65, 0.92, 0.86, 4.95, { baseOffset: 0.135 });
    // Outer stepped portal wing piers
    kit.box(1.15, 4.55, 2.12, sx * 3.95, 2.41, -0.14, m.concrete, { solid: false });
    kit.collide(sx * 3.95, 0.56, 1.15, 0.72, 4.55, { baseOffset: 0.135 });
    // Vertical fluted pilaster ribs
    kit.box(0.22, 4.75, 0.12, sx * 2.05, 2.62, 1.11, m.stuccoTrim, { solid: false });
    kit.box(0.22, 4.35, 0.12, sx * 3.95, 2.42, 0.95, m.stuccoTrim, { solid: false });
    // Corner Streamline Moderne dark-concrete end fins
    kit.box(0.66, 4.15, 1.93, sx * 5.85, 2.21, -0.235, m.concreteDark, { solid: false });
    kit.collide(sx * 5.85, 0.45, 0.66, 0.56, 4.15, { baseOffset: 0.135 });
  }

  // 20-24. Cantilevered Streamline Moderne canopy & horizontal speed-stripe moldings
  kit.box(7.8, 0.26, 3.29, 0, 3.68, 0.445, m.concrete, { solid: false });
  kit.box(8.0, 0.08, 0.1, 0, 3.6, 2.11, m.goldMetal, { solid: false });
  kit.box(8.0, 0.08, 0.1, 0, 3.78, 2.11, m.navy, { solid: false });
  for (const sx of [-1, 1]) {
    kit.box(0.1, 0.08, 3.36, sx * 3.95, 3.6, 0.48, m.goldMetal, { solid: false });
    kit.box(0.1, 0.08, 3.36, sx * 3.95, 3.78, 0.48, m.navy, { solid: false });
  }
  kit.box(12.2, 0.14, 1.76, 0, 5.1, -0.32, m.concreteDark, { solid: false });
  kit.box(12.3, 0.08, 1.8, 0, 5.28, -0.3, m.goldMetal, { solid: false });

  // 25-31. Stepped Art Deco central crown parapet & chevron frieze (socketed to lz = -1.2)
  kit.box(6.4, 0.86, 1.88, 0, 5.72, -0.26, m.concrete, { solid: false });
  kit.box(3.2, 0.44, 1.91, 0, 6.32, -0.245, m.stuccoTrim, { solid: false });
  kit.box(0.42, 0.42, 0.08, 0, 5.76, 0.71, m.goldMetal, { rz: Math.PI / 4, solid: false });
  for (const sx of [-1, 1]) {
    kit.box(1.55, 0.12, 0.08, sx * 1.05, 5.76, 0.71, m.goldMetal, {
      rz: sx * -0.45,
      solid: false,
    });
    kit.box(1.1, 0.12, 0.08, sx * 2.25, 5.76, 0.71, m.navy, {
      rz: sx * 0.45,
      solid: false,
    });
  }

  // 32-37. Twin Aggie Navy & Gold championship banners flanking the portal
  for (const sx of [-1, 1]) {
    kit.box(1.02, 2.35, 0.08, sx * 4.95, 2.65, 0.46, m.navy, { solid: false });
    kit.box(1.12, 0.16, 0.1, sx * 4.95, 3.85, 0.48, m.goldMetal, { solid: false });
    kit.box(0.68, 0.42, 0.09, sx * 4.95, 2.35, 0.5, m.gold, { solid: false });
  }

  // 38-42. Brass victory bass-drum stand with pulsing drumhead (lx = 2.85, lz = 1.75)
  kit.box(0.88, 0.14, 0.62, 2.85, 0.21, 1.75, m.darkMetal, { solid: false });
  kit.cyl(0.06, 0.09, 0.72, 2.85, 0.58, 1.75, m.goldMetal, { segs: 12, solid: false });
  kit.cyl(0.46, 0.46, 0.44, 2.85, 1.04, 1.75, m.navy, {
    rx: Math.PI / 2,
    segs: 24,
    solid: false,
  });
  kit.ring(0.42, 0.49, 2.85, 1.04, 1.98, m.goldMetal, { segs: 24, solid: false });
  const drumHead = kit.cyl(0.41, 0.41, 0.05, 2.85, 1.04, 1.98, m.stuccoTrim, {
    rx: Math.PI / 2,
    segs: 24,
    dynamic: true,
    solid: false,
  });
  kit.collide(2.85, 1.75, 0.96, 0.7, 1.55);

  // 43-46. Rotating golden athletics trophy globe on pedestal (lx = -2.85, lz = 1.75)
  kit.box(0.84, 1.08, 0.84, -2.85, 0.68, 1.75, m.concreteDark, { solid: true });
  kit.cyl(0.22, 0.34, 0.22, -2.85, 1.32, 1.75, m.bronze, { segs: 16, solid: false });
  const trophyGlobe = kit.sphere(0.36, -2.85, 1.82, 1.75, m.goldMetal, {
    segs: 16,
    dynamic: true,
    solid: false,
  });
  const trophyOrbit = kit.ring(0.42, 0.48, -2.85, 1.82, 1.75, m.neonGold, {
    rx: 0.95,
    segs: 24,
    dynamic: true,
    solid: false,
  });

  // 47-48. Streamline Moderne marquee sign housing, support struts & Hickey Gymnasium plaque
  for (const sx of [-1, 1]) {
    kit.box(0.18, 0.68, 1.74, sx * 2.25, 4.15, 1.12, m.darkMetal, { solid: false });
  }
  kit.box(6.0, 1.06, 0.2, 0, 4.4, 1.98, m.darkMetal, { solid: false });
  kit.sign('HICKEY GYMNASIUM', 'WPA STREAMLINE MODERNE • 1938', 5.8, 0.95, 0, 4.4, 2.1);

  // 49. Warm architectural portal wash light
  kit.light(0xffe0a8, 1.6, 18, 0, 3.45, 1.7);

  // Interactive victory bass drum speed surge
  kit.interact({
    id: 'HICKEY_PEP_DRUM',
    lx: 0,
    lz: 4.2,
    radius: 3.8,
    holdDurationMs: 0,
    effect: 'SPEED_SURGE',
    surgeSpeed: 12,
    surgeSeconds: 6,
    label: 'Press E: Strike the 1938 Aggie Athletics Victory Bass Drum',
    title: '🥁 GO AGS! VICTORY DRUM!',
    subtitle: '1938 Hickey Gymnasium • Art Deco Athletics Pride!',
    toast: '🥁 BOOM! Cal Aggie Marching Band-uh victory beat powers up your sprint!',
    tone: 'gold',
  });

  // Spin golden athletics trophy globe & pulse the victory drumhead
  kit.animate((s) => {
    const t = s.time;
    const boost = s.activeBoost;
    const spinRate = 0.85 + boost * 4.5;

    trophyGlobe.setRot(0.18, t * spinRate, 0.12);
    trophyGlobe.setPos(-2.85, 1.82 + Math.sin(t * 2.2) * (0.04 + boost * 0.08), 1.75);
    trophyOrbit.setRot(
      0.95 + Math.sin(t * 1.3) * 0.15,
      -t * spinRate * 1.4,
      Math.cos(t * 0.9) * 0.18,
    );

    const beat = Math.abs(Math.sin(t * (3.2 + boost * 14.0)));
    const headScale = 1 + (0.025 + boost * 0.12) * beat;
    drumHead.setScale(headScale, 1 + boost * 0.35 * beat, headScale);
    drumHead.setPos(2.85, 1.04, 1.98 + beat * (0.008 + boost * 0.035));
  });
}
