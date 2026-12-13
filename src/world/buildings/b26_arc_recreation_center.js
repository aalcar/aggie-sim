/**
 * Activities and Recreation Center (ARC Rotunda) — Architectural Module B26.
 *
 * Curved Glass Fitness Rotunda & Climbing Tower Modernism at UC Davis:
 * faceted curved-glass & steel rotunda entry canopy, outdoor bouldering/climbing
 * pinnacle fin with colorful geometric holds and brass summit bell, and the
 * Shake Smart / Pre-Workout Smoothie Kiosk topped by a spinning golden dumbbell
 * weathervane.
 *
 * Pure BuildingKit module — zero `'three'` imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B26_ARC_RECREATION_CENTER',
  slug: 'b26_arc_recreation_center',
  name: 'Activities and Recreation Center (ARC Rotunda)',
  district: 'WEST_CAMPUS_AG',
  campusId: 1175,
  origin: Object.freeze({ x: -893.59, z: -178.12, yaw: 2.7545 }),
  detailRadius: 280,
  architecturalStyle: 'Curved Glass Fitness Rotunda & Climbing Tower Modernism',
  references: Object.freeze([
    'https://campusrecreation.ucdavis.edu/arc',
    'https://localwiki.org/davis/Activities_and_Recreation_Center',
    'https://campusmap.ucdavis.edu/',
  ]),
});

/**
 * Builds the UC Davis ARC rotunda entry canopy, outdoor climbing pinnacle fin,
 * and Shake Smart smoothie kiosk with front colliders strictly at lz > 0 and
 * full-depth 360° side/rear return wing walls socketed to lz = -1.2m.
 *
 * @param {import('./types.js').BuildingKit} kit
 */
export function build(kit) {
  const m = kit.mats;

  // =========================================================================
  // 1. PLAZA APRON & FACETED CURVED-GLASS ROTUNDA CANOPY (lx in [-3.6..3.6])
  // =========================================================================

  // Stepped concrete entry apron & dark athletic runner (socketed to lz = -1.2)
  kit.box(12.8, 0.12, 3.67, 0, 0.06, 0.635, m.concrete, { solid: false });
  kit.box(4.8, 0.04, 3.65, 0, 0.14, 0.625, m.concreteDark, { solid: false });

  // Sealed interior rotunda backing shell, flank wing returns & mullions (lz = -1.2 .. 0.90)
  kit.box(6.70, 4.00, 1.36, 0, 2.08, -0.52, m.concreteDark, { solid: false });
  for (const sx of [-1, 1]) {
    kit.box(2.05, 3.92, 0.56, sx * 2.45, 2.08, 0.12, m.concreteDark, {
      ry: -sx * 0.24,
      solid: false,
    });
    kit.box(0.36, 4.08, 2.10, sx * 3.42, 2.10, -0.15, m.concreteDark, { solid: false });
    kit.box(0.12, 3.98, 0.22, sx * 1.58, 2.11, 0.28, m.steel, { solid: false });
    kit.box(0.16, 3.98, 0.22, sx * 3.35, 2.11, 0.76, m.steel, { solid: false });
  }

  // Faceted curved-glass rotunda curtain wall & illuminated entry lobby
  kit.box(3.2, 3.85, 0.16, 0, 2.04, 0.24, m.windowWarm, { solid: true });
  kit.box(2.0, 3.85, 0.16, -2.45, 2.04, 0.48, m.glass, { ry: 0.24, solid: true });
  kit.box(2.0, 3.85, 0.16, 2.45, 2.04, 0.48, m.glass, { ry: -0.24, solid: true });
  kit.collide(0, 0.35, 6.8, 0.48, 4.2);

  // Automatic entry sliding-door transom & center mullion
  kit.box(3.3, 0.18, 0.22, 0, 2.75, 0.30, m.darkMetal, { solid: false });
  kit.box(0.10, 2.55, 0.20, 0, 1.42, 0.30, m.steel, { solid: false });

  // Four structural steel rotunda columns along the curved canopy arc
  for (const [cx, cz] of [[-3.35, 1.05], [-1.55, 1.85], [1.55, 1.85], [3.35, 1.05]]) {
    kit.cyl(0.13, 0.15, 3.92, cx, 2.08, cz, m.steel, { segs: 12, solid: true });
  }

  // Faceted steel rotunda canopy fascia wings, soffit & rear roof tie-in deck (lz = -1.2 .. 1.98)
  kit.box(3.2, 0.30, 3.18, 0, 4.18, 0.39, m.darkMetal, { solid: false });
  kit.box(2.1, 0.28, 1.35, -2.45, 4.18, 1.22, m.darkMetal, { ry: 0.22, solid: false });
  kit.box(2.1, 0.28, 1.35, 2.45, 4.18, 1.22, m.darkMetal, { ry: -0.22, solid: false });
  kit.box(7.00, 0.08, 2.00, 0, 3.99, -0.20, m.concreteDark, { solid: false });
  kit.box(7.05, 0.24, 1.80, 0, 4.18, -0.30, m.darkMetal, { solid: false });

  // Faceted curved-glass rotunda skylight panels
  kit.box(2.9, 0.08, 1.40, 0, 4.36, 1.15, m.glass, { solid: false });
  kit.box(1.9, 0.08, 1.12, -2.45, 4.35, 1.22, m.glass, { ry: 0.22, solid: false });
  kit.box(1.9, 0.08, 1.12, 2.45, 4.35, 1.22, m.glass, { ry: -0.22, solid: false });

  // Upper rotunda louver gallery & structural steel truss tie-ins (lz = -1.2 .. 1.15)
  kit.box(6.90, 1.35, 1.45, 0, 5.01, -0.475, m.concreteDark, { solid: false });
  kit.box(7.10, 0.14, 1.55, 0, 5.75, -0.425, m.steel, { solid: false });
  for (const ly of [4.70, 5.05, 5.40]) {
    kit.box(6.40, 0.08, 0.24, 0, ly, 0.32, m.steel, { rx: 0.24, solid: false });
  }
  for (const lx of [-3.25, -1.55, 1.55, 3.25]) {
    kit.box(0.16, 0.18, 2.35, lx, 4.45, -0.025, m.steel, { solid: false });
  }

  // Steel sign backing & primary ARC marquee sign
  kit.box(5.96, 1.06, 0.22, 0, 4.40, 2.05, m.steel, { solid: false });
  kit.sign('THE ARC • UC DAVIS', 'CLIMBING WALL • SHAKE SMART • FITNESS', 5.8, 0.95, 0, 4.4, 2.2, {
    bg: '#022851',
    fg: '#ffbf00',
    subColor: '#f5efe0',
    border: '#d97706',
    emissive: true,
  });

  // Warm architectural rotunda canopy light
  kit.light(0xffd699, 1.6, 16, 0, 3.6, 1.65);

  // =========================================================================
  // 2. OUTDOOR BOULDERING / CLIMBING WALL PINNACLE FIN (lx in [-6.25..-3.95])
  // =========================================================================

  // Padded navy bouldering crash mat, vertical slab, & overhanging pinnacle fin
  kit.box(2.30, 0.32, 1.90, -5.10, 0.28, 1.25, m.navy, { solid: true });
  kit.box(1.90, 3.60, 0.85, -5.10, 2.24, 1.05, m.concreteDark, { solid: true });
  kit.box(1.65, 3.80, 0.70, -5.10, 5.75, 1.24, m.stuccoTrim, { rx: 0.08, solid: false });
  kit.box(0.24, 4.30, 0.86, -5.10, 5.82, 1.12, m.steel, { solid: false });
  kit.collide(-5.10, 1.25, 2.30, 1.90, 7.6);

  // Rear plinth, return buttress wall, transition wing & upper pinnacle truss tie-ins (lz = -1.2)
  kit.box(2.30, 0.30, 1.60, -5.10, 0.27, -0.40, m.concreteDark, { solid: false });
  kit.box(1.84, 3.58, 1.90, -5.10, 2.23, -0.25, m.concreteDark, { solid: false });
  kit.box(0.76, 4.06, 1.75, -3.72, 2.09, -0.325, m.concreteDark, { solid: false });
  kit.box(0.22, 3.45, 2.20, -5.10, 5.78, -0.10, m.steel, { solid: false });
  for (const ly of [4.30, 5.65, 6.95]) {
    kit.box(1.50, 0.18, 2.25, -5.10, ly, -0.075, m.darkMetal, { solid: false });
  }
  for (const sx of [-1, 1]) {
    kit.box(0.14, 3.20, 2.10, -5.10 + sx * 0.72, 5.65, -0.15, m.concreteDark, { solid: false });
  }

  // Colorful geometric climbing holds ascending the lower slab & upper overhang
  /** @type {Array<[number, number, number, import('./types.js').MaterialKey, number]>} */
  const holds = [
    [-5.65, 1.10, 1.50, m.hotRed, 0.40],
    [-4.65, 1.65, 1.50, m.neonGold, -0.35],
    [-5.35, 2.35, 1.50, m.teal, 0.15],
    [-4.55, 3.05, 1.50, m.neonCyan, 0.25],
    [-5.50, 3.70, 1.50, m.canopyGreen, -0.45],
    [-4.70, 4.75, 1.52, m.ochre, 0.30],
    [-5.35, 5.85, 1.62, m.neonMagenta, -0.25],
  ];
  for (const [hx, hy, hz, mat, rz] of holds) {
    kit.box(0.24, 0.18, 0.12, hx, hy, hz, mat, { rz, solid: false });
  }

  // Brass summit bell & bracket at the top of the climbing pinnacle
  kit.box(0.14, 0.14, 0.42, -5.10, 7.50, 1.68, m.darkMetal, { solid: false });
  kit.cyl(0.12, 0.26, 0.34, -5.10, 7.28, 1.84, m.goldMetal, { segs: 16, solid: false });
  kit.sphere(0.08, -5.10, 7.08, 1.84, m.bronze, { segs: 10, solid: false });

  // =========================================================================
  // 3. SHAKE SMART / PRE-WORKOUT SMOOTHIE KIOSK (lx in [3.85..6.35])
  // =========================================================================

  // Kiosk base counter, crisp prep countertop, awning posts, & sloped canopy
  kit.box(2.30, 0.96, 1.20, 5.10, 0.60, 1.35, m.espresso, { solid: true });
  kit.box(2.42, 0.10, 1.32, 5.10, 1.13, 1.35, m.white, { solid: false });
  kit.collide(5.10, 1.35, 2.30, 1.20, 2.8);

  // Kiosk rear alcove housing, side return wing walls, menu board & canopy tie-in (lz = -1.2)
  kit.box(0.64, 4.06, 1.75, 3.70, 2.09, -0.325, m.concreteDark, { solid: false });
  kit.box(2.26, 1.04, 2.00, 5.10, 0.60, -0.20, m.espresso, { solid: false });
  kit.box(2.26, 1.62, 1.90, 5.10, 1.93, -0.25, m.stuccoTrim, { solid: false });
  kit.box(1.55, 0.75, 0.08, 5.10, 1.95, 0.72, m.darkMetal, { solid: false });
  kit.box(1.40, 0.60, 0.04, 5.10, 1.95, 0.75, m.windowWarm, { solid: false });
  kit.box(0.22, 2.66, 2.20, 3.98, 1.42, -0.10, m.espresso, { solid: false });
  kit.box(0.22, 2.66, 2.20, 6.22, 1.42, -0.10, m.espresso, { solid: false });
  kit.box(2.46, 0.18, 2.15, 5.10, 2.76, -0.125, m.darkMetal, { solid: false });

  kit.cyl(0.06, 0.06, 1.55, 4.15, 1.95, 0.95, m.darkMetal, { segs: 10, solid: false });
  kit.cyl(0.06, 0.06, 1.55, 6.05, 1.95, 0.95, m.darkMetal, { segs: 10, solid: false });
  kit.box(2.50, 0.16, 1.48, 5.10, 2.75, 1.35, m.terracotta, { rx: 0.14, solid: false });
  kit.box(2.54, 0.08, 0.12, 5.10, 2.66, 2.08, m.neonGold, { solid: false });

  // Twin Pre-Workout Smoothie Blender Domes (Berry Surge & Citrus Fuel)
  kit.box(0.28, 0.18, 0.28, 4.65, 1.27, 1.40, m.darkMetal, { solid: false });
  kit.cyl(0.13, 0.10, 0.34, 4.65, 1.53, 1.40, m.neonMagenta, { segs: 12, solid: false });
  kit.box(0.28, 0.18, 0.28, 5.55, 1.27, 1.40, m.darkMetal, { solid: false });
  kit.cyl(0.13, 0.10, 0.34, 5.55, 1.53, 1.40, m.ochre, { segs: 12, solid: false });

  // Spinning golden dumbbell weathervane mounted atop the Shake Smart canopy
  const vaneX = 5.10;
  const vaneY = 3.45;
  const vaneZ = 1.35;
  const bellOffset = 0.44;

  kit.cyl(0.045, 0.06, 0.68, vaneX, 3.16, vaneZ, m.darkMetal, { segs: 10, solid: false });
  const vaneBar = kit.box(0.88, 0.06, 0.06, vaneX, vaneY, vaneZ, m.goldMetal, {
    dynamic: true,
    solid: false,
  });
  const vaneLeftBell = kit.cyl(0.16, 0.16, 0.12, vaneX - bellOffset, vaneY, vaneZ, m.gold, {
    rz: Math.PI / 2,
    segs: 12,
    dynamic: true,
    solid: false,
  });
  const vaneRightBell = kit.cyl(0.16, 0.16, 0.12, vaneX + bellOffset, vaneY, vaneZ, m.gold, {
    rz: Math.PI / 2,
    segs: 12,
    dynamic: true,
    solid: false,
  });

  // =========================================================================
  // 4. INTERACTION & ANIMATION
  // =========================================================================

  kit.interact({
    id: 'ARC_PREWORKOUT',
    lx: 0,
    lz: 4.2,
    radius: 4.0,
    holdDurationMs: 800,
    effect: 'SPEED_SURGE',
    surgeSpeed: 15,
    surgeSeconds: 8,
    label: 'Hold E: Chug ARC Pre-Workout Berry Smoothie & Ring Summit Bell',
    title: '💪 ARC PR UNLOCKED!',
    subtitle: 'Activities & Recreation Center • Maximum Wattage Legs!',
    toast: '💪 Chugged an ARC pre-workout smoothie and rang the climbing wall summit bell — 1,000W legs!',
    tone: 'orange',
  });

  let vaneAngle = 0;

  kit.animate((s) => {
    const dt = Math.min(Math.max(Number(s.dt) || 0, 0), 0.1);
    const boost = Math.max(0, Number(s.activeBoost) || 0);
    const spinSpeed = 1.15 + Math.min(boost, 3) * 3.2;

    if (dt > 0) {
      vaneAngle += dt * spinSpeed;
    } else {
      vaneAngle = s.time * spinSpeed;
    }

    const cosV = Math.cos(vaneAngle);
    const sinV = Math.sin(vaneAngle);
    vaneBar.setRot(0, vaneAngle, 0);
    vaneLeftBell.setPos(vaneX - bellOffset * cosV, vaneY, vaneZ + bellOffset * sinV);
    vaneLeftBell.setRot(0, vaneAngle, Math.PI / 2);
    vaneRightBell.setPos(vaneX + bellOffset * cosV, vaneY, vaneZ - bellOffset * sinV);
    vaneRightBell.setRot(0, vaneAngle, Math.PI / 2);
  });
}
