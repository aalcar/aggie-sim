/**
 * Building 11 — Mushka's Roasters Drum Roastery & South Patio (610 2nd St.).
 *
 * Adds the walkable interior copper-and-cast-iron drum coffee roastery behind
 * the register counter and a cedar Nitro Cold-Brew Tap Cart on the safe south
 * patio (keeping the north 2nd Street / Unitrans bus corridor completely clear).
 */

import { STORE_PLACEMENTS } from '../storefronts.js';

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B11_MUSHKAS_ROASTERS',
  slug: 'b11_mushkas_roasters',
  name: "Mushka's Roasters Drum Roastery & South Patio",
  district: 'DOWNTOWN_DAVIS',
  campusId: null,
  origin: STORE_PLACEMENTS.MUSHKAS_CAFE,
  detailRadius: 240,
  architecturalStyle: 'Corner Second-Street Artisan Coffee Roastery',
  references: Object.freeze([
    'https://www.davis-central.com/redbrick',
    'https://localwiki.org/davis/Downtown',
  ]),
});

/** @param {import('./types.js').BuildingKit} kit */
export function build(kit) {
  const m = kit.mats;

  // =========================================================================
  // 1. INTERIOR DRUM ROASTERY (lx in [3.2..5.3], lz in [-1.5..1.5], ly <= 3.8)
  //    All interior props use solid: false (no colliders inside the cafe).
  // =========================================================================
  const interior = { solid: false };

  // Cast-iron plinth, burner firebox & brass control dials at (4.4, 0)
  kit.box(1.16, 0.10, 0.86, 4.4, 0.05, 0, m.darkMetal, interior);
  kit.box(0.88, 0.56, 0.62, 4.4, 0.38, 0, m.darkMetal, interior);
  kit.box(0.92, 0.07, 0.66, 4.4, 0.68, 0, m.bronze, interior);
  kit.box(0.03, 0.08, 0.30, 3.95, 0.42, 0, m.ember, { ...interior, castShadow: false });
  for (const dz of [-0.18, 0.18]) {
    kit.cyl(0.035, 0.035, 0.04, 3.94, 0.55, dz, m.goldMetal, {
      ...interior,
      rz: Math.PI / 2,
      segs: 8,
    });
  }

  // Horizontal copper roasting drum centered at (4.4, 1.12, 0)
  kit.cyl(0.38, 0.38, 0.96, 4.4, 1.12, 0, m.copper, {
    ...interior,
    rz: Math.PI / 2,
    segs: 16,
  });
  kit.cyl(0.41, 0.41, 0.08, 3.91, 1.12, 0, m.darkMetal, {
    ...interior,
    rz: Math.PI / 2,
    segs: 16,
  });
  kit.cyl(0.41, 0.41, 0.08, 4.89, 1.12, 0, m.darkMetal, {
    ...interior,
    rz: Math.PI / 2,
    segs: 16,
  });
  kit.cyl(0.395, 0.395, 0.06, 4.4, 1.12, 0, m.goldMetal, {
    ...interior,
    rz: Math.PI / 2,
    segs: 16,
  });

  // Glowing roast sight-glass, trier handle & bean discharge chute on -X face
  kit.cyl(0.11, 0.11, 0.04, 3.86, 1.16, 0.14, m.goldMetal, {
    ...interior,
    rz: Math.PI / 2,
    segs: 12,
  });
  kit.cyl(0.08, 0.08, 0.045, 3.85, 1.16, 0.14, m.ember, {
    ...interior,
    rz: Math.PI / 2,
    segs: 12,
    castShadow: false,
  });
  kit.cyl(0.02, 0.02, 0.18, 3.82, 1.05, -0.15, m.wood, {
    ...interior,
    rz: Math.PI / 2,
    segs: 8,
  });
  kit.box(0.24, 0.10, 0.24, 3.74, 0.84, 0, m.copper, { ...interior, rz: 0.36 });

  // Charging hopper cone above the drum
  kit.cyl(0.09, 0.11, 0.20, 4.18, 1.56, 0, m.darkMetal, { ...interior, segs: 12 });
  kit.cone(0.30, 0.44, 4.18, 1.88, 0, m.copper, { ...interior, rx: Math.PI, segs: 16 });
  kit.cyl(0.32, 0.30, 0.04, 4.18, 2.10, 0, m.goldMetal, { ...interior, segs: 16 });
  kit.sphere(0.22, 4.18, 2.02, 0, m.espresso, { ...interior, sy: 0.35, segs: 10 });

  // Vertical copper exhaust cyclone stack & chaff collector behind drum
  kit.box(0.20, 0.20, 0.48, 4.82, 1.38, -0.22, m.copper, interior);
  kit.cyl(0.18, 0.16, 0.72, 4.82, 0.36, -0.48, m.darkMetal, { ...interior, segs: 12 });
  kit.cone(0.24, 0.56, 4.82, 1.00, -0.48, m.copper, { ...interior, rx: Math.PI, segs: 14 });
  kit.cyl(0.24, 0.24, 0.52, 4.82, 1.54, -0.48, m.copper, { ...interior, segs: 14 });
  kit.cyl(0.26, 0.26, 0.05, 4.82, 1.80, -0.48, m.goldMetal, { ...interior, segs: 14 });
  kit.cyl(0.11, 0.11, 1.96, 4.82, 2.78, -0.48, m.copper, { ...interior, segs: 12 });
  kit.cyl(0.17, 0.17, 0.06, 4.82, 3.74, -0.48, m.darkMetal, { ...interior, segs: 12 });

  // Circular steel cooling tray at (3.66, 0) with dynamic rotating sweep arm
  kit.cyl(0.28, 0.34, 0.54, 3.66, 0.27, 0, m.darkMetal, { ...interior, segs: 14 });
  kit.cyl(0.45, 0.45, 0.24, 3.66, 0.66, 0, m.steel, { ...interior, segs: 20 });
  kit.cyl(0.41, 0.41, 0.16, 3.66, 0.66, 0, m.espresso, { ...interior, segs: 20 });
  kit.cyl(0.06, 0.06, 0.14, 3.66, 0.77, 0, m.goldMetal, { ...interior, segs: 10 });

  const sweepArmA = kit.box(0.78, 0.05, 0.045, 3.66, 0.79, 0, m.steel, {
    ...interior,
    dynamic: true,
  });
  const sweepArmB = kit.box(0.045, 0.05, 0.78, 3.66, 0.79, 0, m.goldMetal, {
    ...interior,
    dynamic: true,
  });

  // Stacked burlap espresso-bean sacks on low wood pallets (south & north flanks)
  kit.box(1.10, 0.08, 0.68, 4.45, 0.04, 1.08, m.wood, interior);
  kit.sphere(0.24, 4.14, 0.22, 1.08, m.ochre, { ...interior, sy: 0.58, segs: 10 });
  kit.sphere(0.24, 4.62, 0.22, 1.05, m.sandstone, { ...interior, sy: 0.58, segs: 10 });
  kit.sphere(0.23, 4.38, 0.21, 1.24, m.woodLight, { ...interior, sy: 0.56, segs: 10 });
  kit.sphere(0.22, 4.35, 0.44, 1.10, m.woodLight, { ...interior, sy: 0.56, segs: 10 });
  kit.cyl(0.18, 0.21, 0.54, 4.95, 0.35, 0.85, m.ochre, { ...interior, segs: 10 });
  kit.sphere(0.16, 4.95, 0.62, 0.85, m.espresso, { ...interior, sy: 0.38, segs: 8 });

  kit.box(0.90, 0.08, 0.60, 4.15, 0.04, -1.12, m.wood, interior);
  kit.sphere(0.23, 3.95, 0.21, -1.12, m.sandstone, { ...interior, sy: 0.56, segs: 10 });
  kit.sphere(0.23, 4.35, 0.21, -1.10, m.ochre, { ...interior, sy: 0.56, segs: 10 });
  kit.sphere(0.21, 4.15, 0.42, -1.11, m.woodLight, { ...interior, sy: 0.55, segs: 10 });

  // =========================================================================
  // 2. SAFE SOUTH PATIO (lz > +3.6) — Cedar Nitro Cold-Brew Tap Cart
  //    Cart strictly inside lx in [0.6..2.6], lz in [3.8..4.9].
  // =========================================================================

  // Undercarriage frame, four vintage caster wheels & cedar push bar
  kit.box(1.76, 0.08, 0.88, 1.6, 0.16, 4.35, m.darkMetal, { solid: false });
  for (const wx of [0.84, 2.36]) {
    for (const wz of [3.95, 4.75]) {
      kit.cyl(0.14, 0.14, 0.07, wx, 0.14, wz, m.darkMetal, {
        rx: Math.PI / 2,
        segs: 12,
        solid: false,
      });
      kit.cyl(0.05, 0.05, 0.08, wx, 0.14, wz, m.goldMetal, {
        rx: Math.PI / 2,
        segs: 8,
        solid: false,
      });
    }
  }
  for (const hz of [4.08, 4.62]) {
    kit.box(0.10, 0.05, 0.05, 0.67, 0.96, hz, m.darkMetal, { solid: false });
  }
  kit.cyl(0.03, 0.03, 0.64, 0.63, 0.96, 4.35, m.woodLight, {
    rx: Math.PI / 2,
    segs: 8,
    solid: false,
  });

  // Main cedar cart body (tight solid collider around 1.6, 4.35)
  kit.box(1.80, 0.84, 0.90, 1.6, 0.62, 4.35, m.wood, { solid: true });
  for (const ribX of [0.85, 1.22, 1.60, 1.98, 2.35]) {
    kit.box(0.05, 0.80, 0.94, ribX, 0.62, 4.35, m.woodLight, { solid: false });
  }
  kit.box(1.88, 0.07, 0.98, 1.6, 1.075, 4.35, m.woodLight, { solid: false });
  kit.box(0.86, 0.02, 0.22, 1.6, 1.115, 4.64, m.steel, { solid: false });

  // Dual stainless nitro kegs & central dual-tap stainless draft tower
  for (const kx of [1.02, 2.18]) {
    kit.cyl(0.16, 0.16, 0.44, kx, 1.33, 4.16, m.steel, { segs: 14, solid: false });
    kit.cyl(0.17, 0.17, 0.05, kx, 1.13, 4.16, m.darkMetal, { segs: 14, solid: false });
    kit.cyl(0.17, 0.17, 0.05, kx, 1.54, 4.16, m.darkMetal, { segs: 14, solid: false });
    kit.cyl(0.04, 0.04, 0.03, kx, 1.60, 4.24, m.goldMetal, {
      rx: Math.PI / 2,
      segs: 8,
      solid: false,
    });
    kit.cyl(0.03, 0.03, 0.035, kx, 1.60, 4.25, m.white, {
      rx: Math.PI / 2,
      segs: 8,
      solid: false,
    });
  }

  for (const tx of [1.42, 1.78]) {
    kit.cyl(0.055, 0.065, 0.46, tx, 1.34, 4.52, m.steel, { segs: 12, solid: false });
  }
  kit.box(0.54, 0.09, 0.11, 1.6, 1.56, 4.52, m.steel, { solid: false });
  for (const nx of [1.44, 1.76]) {
    kit.cyl(0.022, 0.022, 0.14, nx, 1.54, 4.61, m.steel, {
      rx: Math.PI / 2,
      segs: 8,
      solid: false,
    });
    kit.cyl(0.014, 0.011, 0.07, nx, 1.49, 4.67, m.steel, { segs: 8, solid: false });
    kit.cyl(0.018, 0.014, 0.16, nx, 1.67, 4.58, m.espresso, { segs: 8, solid: false });
    kit.sphere(0.024, nx, 1.76, 4.58, m.goldMetal, { segs: 8, solid: false });
    kit.cyl(0.045, 0.036, 0.12, nx, 1.18, 4.67, m.espresso, { segs: 10, solid: false });
  }

  // Shaded navy-and-gold umbrella centered over cart (canopy clears south wall at lz = 3.5)
  kit.cyl(0.032, 0.036, 1.52, 1.6, 1.84, 4.40, m.darkMetal, { segs: 10, solid: false });
  kit.cone(0.76, 0.44, 1.6, 2.58, 4.40, m.navy, { segs: 8, solid: false });
  kit.cone(0.44, 0.25, 1.6, 2.69, 4.40, m.gold, { segs: 8, solid: false });
  kit.cyl(0.77, 0.77, 0.08, 1.6, 2.34, 4.40, m.gold, { segs: 8, solid: false });
  kit.sphere(0.06, 1.6, 2.83, 4.40, m.goldMetal, { segs: 8, solid: false });

  // Dynamic gently bobbing neon coffee-bean emblem above the taps
  const beanBody = kit.sphere(0.14, 1.6, 1.98, 4.68, m.neonGold, {
    sy: 1.35,
    segs: 12,
    dynamic: true,
    solid: false,
    castShadow: false,
  });
  const beanCrease = kit.box(0.034, 0.27, 0.29, 1.6, 1.98, 4.68, m.espresso, {
    dynamic: true,
    solid: false,
    castShadow: false,
  });

  // Two crisp south-facing plaques on the cart
  kit.sign("MUSHKA'S ROASTERY", 'SMALL-BATCH DRUM ROASTED', 1.48, 0.44, 1.6, 0.64, 4.82, {
    ry: 0,
    bg: '#1F130B',
    fg: '#FFBF00',
    subColor: '#FFF3D6',
    border: '#FFBF00',
    emissive: true,
  });
  kit.sign('NITRO COLD-BREW', '610 2ND ST. • ON TAP', 0.92, 0.24, 1.6, 1.72, 4.58, {
    ry: 0,
    bg: '#022851',
    fg: '#32D7FF',
    subColor: '#FFBF00',
    border: '#32D7FF',
    emissive: true,
  });

  // One warm light illuminating the cart & south patio
  kit.light(0xffb85c, 1.8, 12, 1.6, 2.22, 4.55);

  // =========================================================================
  // 3. INTERACTION & ANIMATION
  // =========================================================================
  kit.interact({
    id: 'MUSHKAS_NITRO_TAP',
    lx: 1.5,
    lz: 6.2,
    radius: 3.0,
    holdDurationMs: 900,
    effect: 'CAFFEINE',
    label: 'Hold E: Pull Mushka Roastery Nitro Cold-Brew Tap (+25% Speed)',
    title: '☕ ROASTERY NITRO COLD-BREW!',
    subtitle: '610 2nd St. • Small-Batch Drum Roasted • +25% Speed',
    toast: "☕ Freshly drum-roasted Nitro Cold-Brew from Mushka's — +25% speed for 45s!",
    tone: 'cyan',
  });

  kit.animate(({ time }) => {
    const sweepAngle = time * 1.35;
    sweepArmA.setRot(0, sweepAngle, 0);
    sweepArmB.setRot(0, sweepAngle, 0);

    const bobY = 1.98 + Math.sin(time * 2.2) * 0.06;
    const spinY = time * 1.1;
    beanBody.setPos(1.6, bobY, 4.68);
    beanBody.setRot(0, spinY, 0.12);
    beanCrease.setPos(1.6, bobY, 4.68);
    beanCrease.setRot(0, spinY, 0.12);
  });
}
