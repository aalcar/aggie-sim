/**
 * Architect 08 — Crazy Deeds Hot Chicken Kitchen & Reaper Patio (Downtown Davis, 219 G St.)
 *
 * Adds the detailed interior Nashville hot-chicken kitchen behind the register
 * (all solid: false so the register -> back-restroom heist lane stays 100% open)
 * and the south-side Reaper Tasting Stand with a spinning neon chili-pepper
 * marquee and SPEED_SURGE interaction.
 */

import { STORE_PLACEMENTS } from '../storefronts.js';

export const META = Object.freeze({
  id: 'B08_CRAZY_DEEDS',
  slug: 'b08_crazy_deeds',
  name: 'Crazy Deeds Hot Chicken Kitchen & Reaper Patio',
  district: 'DOWNTOWN_DAVIS',
  campusId: null,
  origin: STORE_PLACEMENTS.CRAZY_DEEDS,
  detailRadius: 240,
  architecturalStyle: 'Downtown Davis Red-Brick Hot Chicken Shack',
  references: [
    'https://www.comingsandgoings.news/p/g-street-transformation-will-begin',
    'https://www.davis-central.com/redbrick',
  ],
});

/**
 * Helper to place a decorative hot-sauce bottle on the tasting counter.
 * @param {import('./types.js').BuildingKit} kit
 * @param {number} lx
 * @param {number} baseY
 * @param {number} lz
 * @param {import('./types.js').MaterialKey} sauceMat
 * @param {number} bodyH
 * @param {import('./types.js').MaterialKey} capMat
 */
function addSauceBottle(kit, lx, baseY, lz, sauceMat, bodyH, capMat) {
  kit.cyl(0.036, 0.038, bodyH, lx, baseY + bodyH * 0.5, lz, sauceMat, { solid: false, segs: 10 });
  kit.cyl(0.022, 0.036, 0.045, lx, baseY + bodyH + 0.022, lz, 'glass', { solid: false, segs: 10 });
  kit.cyl(0.018, 0.02, 0.04, lx, baseY + bodyH + 0.064, lz, capMat, { solid: false, segs: 10 });
  kit.box(0.056, bodyH * 0.45, 0.056, lx, baseY + bodyH * 0.48, lz, 'white', { solid: false });
}

/**
 * Helper to place an upright oak hot-sauce barrel with dark steel hoops.
 * @param {import('./types.js').BuildingKit} kit
 * @param {number} lx
 * @param {number} baseY
 * @param {number} lz
 * @param {number} radius
 * @param {number} height
 */
function addUprightBarrel(kit, lx, baseY, lz, radius, height) {
  const cy = baseY + height * 0.5;
  kit.cyl(radius * 0.92, radius * 0.92, height, lx, cy, lz, 'wood', { solid: false, segs: 12 });
  kit.cyl(radius, radius, height * 0.55, lx, cy, lz, 'wood', { solid: false, segs: 12 });
  kit.cyl(radius * 1.02, radius * 1.02, 0.04, lx, baseY + height * 0.22, lz, 'darkMetal', { solid: false, segs: 12 });
  kit.cyl(radius * 1.02, radius * 1.02, 0.04, lx, baseY + height * 0.78, lz, 'darkMetal', { solid: false, segs: 12 });
  kit.cyl(radius * 1.01, radius * 1.01, 0.10, lx, cy, lz, 'hotRed', { solid: false, segs: 12 });
}

/**
 * Build the Crazy Deeds Hot Chicken interior kitchen and south-side Reaper Tasting Stand.
 * @param {import('./types.js').BuildingKit} kit
 */
export function build(kit) {
  const floorTop = 0.12;

  // =========================================================================
  // 1. INTERIOR HOT-CHICKEN KITCHEN (lx in [3.2..5.5], lz in [-1.8..1.8], ly in [0..3.6])
  //    Every interior mesh uses solid: false and zero kit.collide so the heist path
  //    from register (0.95, 0) to back restroom (+6.24, 0) stays 100% unobstructed.
  // =========================================================================

  // Anti-fatigue rubber kitchen floor mat
  kit.box(1.96, 0.02, 3.16, 4.4, floorTop + 0.01, 0, 'concreteDark', { solid: false });

  // --- Twin Stainless Deep-Fryers & Wire Baskets (north kitchen bay) ---
  kit.box(0.88, 0.90, 1.32, 4.85, floorTop + 0.45, -0.95, 'steel', { solid: false });
  kit.box(0.06, 0.36, 1.32, 5.26, floorTop + 1.08, -0.95, 'steel', { solid: false });
  kit.box(0.04, 0.16, 1.26, 4.40, floorTop + 0.78, -0.95, 'darkMetal', { solid: false });

  for (const fz of [-1.24, -0.66]) {
    kit.box(0.56, 0.05, 0.48, 4.82, floorTop + 0.925, fz, 'darkMetal', { solid: false });
    kit.box(0.48, 0.03, 0.40, 4.82, floorTop + 0.94, fz, 'gold', { solid: false });
    // Wire basket + crispy chicken tenders
    kit.box(0.36, 0.14, 0.30, 4.80, floorTop + 1.01, fz, 'steel', { solid: false });
    kit.box(0.28, 0.06, 0.22, 4.80, floorTop + 1.04, fz, 'ochre', { solid: false });
    // Angled fryer basket handle + red insulated grip
    kit.box(0.32, 0.03, 0.04, 4.54, floorTop + 1.12, fz, 'steel', { rz: 0.35, solid: false });
    kit.box(0.14, 0.05, 0.06, 4.44, floorTop + 1.07, fz, 'hotRed', { rz: 0.35, solid: false });
  }

  // --- Bubbling Ghost-Pepper Glaze Pot & Spice Counter (south kitchen bay) ---
  kit.box(0.88, 0.84, 1.16, 4.85, floorTop + 0.42, 0.65, 'steel', { solid: false });
  kit.cyl(0.29, 0.31, 0.07, 4.82, floorTop + 0.875, 0.50, 'darkMetal', { solid: false, segs: 16 });
  kit.ring(0.16, 0.24, 4.82, floorTop + 0.915, 0.50, 'ember', { rx: Math.PI / 2, solid: false });
  kit.cyl(0.26, 0.24, 0.34, 4.82, floorTop + 1.08, 0.50, 'copper', { solid: false, segs: 16 });
  kit.ring(0.23, 0.27, 4.82, floorTop + 1.25, 0.50, 'steel', { rx: Math.PI / 2, solid: false });
  kit.box(0.06, 0.04, 0.10, 4.82, floorTop + 1.18, 0.22, 'darkMetal', { solid: false });
  kit.box(0.06, 0.04, 0.10, 4.82, floorTop + 1.18, 0.78, 'darkMetal', { solid: false });
  kit.cyl(0.23, 0.23, 0.03, 4.82, floorTop + 1.23, 0.50, 'ember', { solid: false, segs: 16 });
  kit.cyl(0.016, 0.016, 0.42, 4.70, floorTop + 1.36, 0.56, 'steel', {
    rx: -0.3,
    rz: 0.45,
    solid: false,
    segs: 8,
  });

  // Animated glaze bubbles inside the ghost-pepper pot
  const glazeBubbles = [
    { x: 4.76, z: 0.44, phase: 0.0, r: 0.042 },
    { x: 4.89, z: 0.56, phase: 2.1, r: 0.048 },
    { x: 4.84, z: 0.41, phase: 4.2, r: 0.036 },
  ].map((b) => ({
    x: b.x,
    z: b.z,
    phase: b.phase,
    mesh: kit.sphere(b.r, b.x, floorTop + 1.26, b.z, 'ember', { solid: false, dynamic: true, segs: 8 }),
  }));

  // Spice canisters on glaze prep surface
  kit.cyl(0.055, 0.055, 0.16, 4.76, floorTop + 0.92, 0.96, 'hotRed', { solid: false, segs: 10 });
  kit.cyl(0.055, 0.055, 0.14, 4.92, floorTop + 0.91, 1.06, 'ochre', { solid: false, segs: 10 });
  kit.cyl(0.06, 0.06, 0.18, 4.78, floorTop + 0.93, 1.12, 'ember', { solid: false, segs: 10 });

  // --- Brushed-Steel Commercial Exhaust Hood with Heat Lamps (ember) ---
  kit.box(1.06, 0.44, 2.86, 4.85, 2.40, -0.15, 'steel', { solid: false });
  kit.box(1.10, 0.10, 2.90, 4.85, 2.16, -0.15, 'darkMetal', { solid: false });
  kit.box(0.46, 0.92, 0.52, 4.95, 3.08, -0.90, 'steel', { solid: false });
  kit.box(0.46, 0.92, 0.52, 4.95, 3.08, 0.60, 'steel', { solid: false });
  kit.box(0.06, 0.34, 2.66, 5.22, 2.10, -0.15, 'steel', { rz: -0.35, solid: false });

  for (const lz of [-1.20, -0.50, 0.20, 0.90]) {
    kit.cone(0.10, 0.13, 4.44, 2.08, lz, 'copper', { solid: false, segs: 12 });
    kit.sphere(0.055, 4.44, 2.01, lz, 'ember', { solid: false, segs: 10 });
  }

  // --- Glowing Scoville Heat-Meter Neon Sign (above hood facing -X) ---
  kit.box(0.08, 0.66, 2.16, 4.28, 3.00, -0.15, 'darkMetal', { solid: false });
  kit.sign('CRAZY DEEDS HEAT', 'MILD -> GHOST -> REAPER', 2.04, 0.56, 4.23, 3.00, -0.15, {
    ry: -Math.PI / 2,
    bg: '#1B0404',
    fg: '#FFBF00',
    subColor: '#FF453A',
    border: '#FF3B30',
    emissive: true,
  });

  /** @type {readonly import('./types.js').MaterialKey[]} */
  const heatBarMats = ['pubGreen', 'gold', 'ochre', 'neonRed', 'ember'];
  heatBarMats.forEach((mat, idx) => {
    const barZ = -0.85 + idx * 0.35;
    kit.box(0.05, 0.08, 0.28, 4.25, 2.62, barZ, mat, { solid: false });
  });
  const reaperBarGlow = kit.box(0.06, 0.11, 0.30, 4.24, 2.62, 0.55, 'ember', {
    solid: false,
    dynamic: true,
  });

  // --- Hanging Menu Board (suspended in front of kitchen pass facing -X) ---
  kit.cyl(0.02, 0.02, 0.72, 3.45, 3.20, -0.90, 'darkMetal', { solid: false, segs: 8 });
  kit.cyl(0.02, 0.02, 0.72, 3.45, 3.20, 0.60, 'darkMetal', { solid: false, segs: 8 });
  kit.box(0.07, 0.78, 1.92, 3.45, 2.50, -0.15, 'espresso', { solid: false });
  kit.sign('HOT CHICKEN MENU', 'TENDERS $11 • REAPER SANDO $13 • EXTRA GHOST +$2', 1.82, 0.68, 3.40, 2.50, -0.15, {
    ry: -Math.PI / 2,
    bg: '#1F0C08',
    fg: '#FFF1CF',
    subColor: '#FF8A3D',
    border: '#E04F26',
    emissive: true,
  });

  // --- Stacked Oak Hot-Sauce Barrels ---
  addUprightBarrel(kit, 3.60, floorTop, 1.48, 0.24, 0.64);
  addUprightBarrel(kit, 4.14, floorTop, 1.48, 0.24, 0.64);
  // Top horizontal aging cask resting across the two base barrels
  kit.cyl(0.21, 0.21, 0.62, 3.87, floorTop + 0.86, 1.48, 'wood', { rz: Math.PI / 2, solid: false, segs: 12 });
  kit.cyl(0.22, 0.22, 0.04, 3.68, floorTop + 0.86, 1.48, 'darkMetal', { rz: Math.PI / 2, solid: false, segs: 12 });
  kit.cyl(0.22, 0.22, 0.04, 4.06, floorTop + 0.86, 1.48, 'darkMetal', { rz: Math.PI / 2, solid: false, segs: 12 });
  kit.cyl(0.02, 0.025, 0.09, 3.53, floorTop + 0.82, 1.48, 'goldMetal', { rz: Math.PI / 2, solid: false, segs: 8 });

  // =========================================================================
  // 2. EXTERIOR SOUTH-SIDE REAPER TASTING STAND (lx in [-2.6..-0.8], lz in [5.7..6.6])
  //    Outside south wall (lz = +5.5).
  // =========================================================================

  // Kickplate + tight solid red-brick & dark-steel tasting podium centered at (-1.7, 6.15)
  kit.box(1.48, 0.10, 0.76, -1.70, 0.05, 6.15, 'darkMetal', { solid: false });
  kit.box(1.44, 0.84, 0.72, -1.70, 0.52, 6.15, 'brick', { solid: true });
  kit.box(1.54, 0.08, 0.80, -1.70, 0.98, 6.15, 'darkMetal', { solid: false });

  // Dark-steel corner vertical trim angles
  for (const dx of [-0.71, 0.71]) {
    for (const dz of [-0.35, 0.35]) {
      kit.box(0.06, 0.84, 0.06, -1.70 + dx, 0.52, 6.15 + dz, 'darkMetal', { solid: false });
    }
  }

  // Front & side tasting signs on the brick podium
  kit.sign('REAPER WING TASTING', 'FREE SAMPLE • HOLD E FOR SPICE SPRINT', 1.18, 0.42, -1.70, 0.52, 6.53, {
    ry: 0,
    bg: '#220605',
    fg: '#FFD466',
    subColor: '#FF7034',
    border: '#FF3B30',
    emissive: true,
  });
  kit.sign('219 G ST', 'REAPER SAMPLE', 0.56, 0.36, -2.44, 0.52, 6.15, {
    ry: -Math.PI / 2,
    bg: '#220605',
    fg: '#FFD466',
    subColor: '#FF7034',
    border: '#FF3B30',
    emissive: true,
  });

  // Hot-sauce bottle display rack & graduated Scoville bottles
  kit.box(0.54, 0.10, 0.36, -1.48, 1.07, 6.28, 'darkMetal', { solid: false });
  addSauceBottle(kit, -1.66, 1.12, 6.28, 'pubGreen', 0.15, 'darkMetal');
  addSauceBottle(kit, -1.54, 1.12, 6.28, 'ochre', 0.17, 'darkMetal');
  addSauceBottle(kit, -1.42, 1.12, 6.28, 'hotRed', 0.19, 'hotRed');
  addSauceBottle(kit, -1.30, 1.12, 6.28, 'ember', 0.22, 'goldMetal');

  // Stainless wing sample platter & hot-chicken wing bites
  kit.box(0.46, 0.03, 0.40, -2.06, 1.035, 6.15, 'steel', { solid: false });
  for (const [wx, wz, mat] of /** @type {const} */ ([
    [-2.14, 6.06, 'ember'],
    [-2.00, 6.08, 'terracotta'],
    [-2.12, 6.22, 'ember'],
    [-1.98, 6.21, 'hotRed'],
  ])) {
    kit.sphere(0.048, wx, 1.07, wz, mat, { solid: false, segs: 8 });
  }
  kit.cyl(0.04, 0.03, 0.06, -1.88, 1.08, 6.04, 'white', { solid: false, segs: 10 });
  kit.cyl(0.04, 0.03, 0.06, -1.88, 1.08, 6.20, 'white', { solid: false, segs: 10 });

  // --- Steel Pole & Dynamic Spinning Neon Chili-Pepper & Scoville Flame Marquee ---
  const poleX = -1.12;
  const poleZ = 5.92;
  const crownY = 3.04;

  kit.cyl(0.09, 0.11, 0.06, poleX, 1.05, poleZ, 'steel', { solid: false, segs: 12 });
  kit.cyl(0.038, 0.045, 1.72, poleX, 1.91, poleZ, 'darkMetal', { solid: false, segs: 12 });

  kit.sign('SCOVILLE OVERDRIVE', '1,500,000+ SHU', 0.86, 0.28, poleX, 2.38, poleZ + 0.04, {
    ry: 0,
    bg: '#260404',
    fg: '#FFBF00',
    subColor: '#FF453A',
    border: '#FF3B30',
    emissive: true,
    doubleSide: true,
  });

  // Spinning marquee crown parts (all dynamic: true, rotated rigidly around poleX/poleZ)
  const crownParts = [
    {
      dx: 0,
      dy: 0,
      dz: 0,
      rx: 0,
      ry: 0,
      rz: 0,
      handle: kit.ring(0.33, 0.39, poleX, crownY, poleZ, 'neonGold', { dynamic: true, solid: false }),
    },
    {
      dx: 0,
      dy: 0,
      dz: 0,
      rx: 0,
      ry: 0,
      rz: 0,
      handle: kit.ring(0.25, 0.29, poleX, crownY, poleZ, 'neonRed', { dynamic: true, solid: false }),
    },
    {
      dx: 0,
      dy: -0.35,
      dz: 0,
      rx: 0,
      ry: 0,
      rz: 0,
      handle: kit.cyl(0.045, 0.055, 0.16, poleX, crownY - 0.35, poleZ, 'steel', {
        dynamic: true,
        solid: false,
        segs: 10,
      }),
    },
    // Chili pepper upper body, lower taper, tip, and green calyx stem
    {
      dx: -0.04,
      dy: 0.07,
      dz: 0,
      rx: 0,
      ry: 0,
      rz: -0.32,
      handle: kit.cyl(0.065, 0.075, 0.22, poleX - 0.04, crownY + 0.07, poleZ, 'neonRed', {
        dynamic: true,
        solid: false,
        segs: 10,
      }),
    },
    {
      dx: 0.04,
      dy: -0.10,
      dz: 0,
      rx: 0,
      ry: 0,
      rz: -0.58,
      handle: kit.cone(0.068, 0.22, poleX + 0.04, crownY - 0.10, poleZ, 'hotRed', {
        dynamic: true,
        solid: false,
        segs: 10,
      }),
    },
    {
      dx: -0.09,
      dy: 0.20,
      dz: 0,
      rx: 0,
      ry: 0,
      rz: -0.18,
      handle: kit.cyl(0.03, 0.058, 0.09, poleX - 0.09, crownY + 0.20, poleZ, 'pubGreen', {
        dynamic: true,
        solid: false,
        segs: 8,
      }),
    },
  ];

  // Glowing Scoville flames flanking the chili inside the spinning ring
  const flameParts = [
    {
      dx: 0.19,
      dy: 0.04,
      dz: 0.03,
      rx: 0,
      ry: 0,
      rz: -0.22,
      phase: 0,
      handle: kit.cone(0.07, 0.22, poleX + 0.19, crownY + 0.04, poleZ + 0.03, 'ember', {
        dynamic: true,
        solid: false,
        segs: 8,
      }),
    },
    {
      dx: -0.19,
      dy: -0.03,
      dz: -0.03,
      rx: 0,
      ry: 0,
      rz: 0.24,
      phase: 1.7,
      handle: kit.cone(0.06, 0.19, poleX - 0.19, crownY - 0.03, poleZ - 0.03, 'neonGold', {
        dynamic: true,
        solid: false,
        segs: 8,
      }),
    },
  ];

  // 1 warm point light illuminating the Reaper Tasting Stand & spinning chili marquee
  kit.light(0xff7426, 1.4, 7.5, -1.70, 2.35, 6.25);

  // Register Reaper Spice Surge interaction
  kit.interact({
    id: 'CRAZY_DEEDS_REAPER',
    lx: -2.6,
    lz: 5.8,
    radius: 2.8,
    holdDurationMs: 800,
    effect: 'SPEED_SURGE',
    surgeSpeed: 12,
    surgeSeconds: 6,
    label: 'Hold E: Try Reaper Hot-Sauce Wing Sample (Spice Sprint!)',
    title: '🌶️ REAPER SPICE SURGE!',
    subtitle: '219 G St. • Scoville Overdrive Speed Burst!',
    toast: '🌶️ YOWZA! Reaper hot-sauce sample kicked your sprint & pedal speed into overdrive!',
    tone: 'orange',
  });

  // Animation loop: spin chili-pepper marquee (faster on activeBoost), pulse flames & glaze bubbles
  let spinAngle = 0;
  kit.animate((s) => {
    const dt = Math.min(Math.max(s.dt || 0, 0), 0.1);
    const boost = Math.max(0, s.activeBoost || 0);
    spinAngle = (spinAngle + dt * (1.75 + boost * 5.25)) % (Math.PI * 2);

    const cos = Math.cos(spinAngle);
    const sin = Math.sin(spinAngle);

    for (const part of crownParts) {
      part.handle.setPos(
        poleX + part.dx * cos + part.dz * sin,
        crownY + part.dy,
        poleZ - part.dx * sin + part.dz * cos,
      );
      part.handle.setRot(part.rx, part.ry + spinAngle, part.rz);
    }

    for (const flame of flameParts) {
      const pulse = 1 + 0.16 * Math.sin(s.time * 7 + flame.phase) + 0.22 * boost;
      flame.handle.setPos(
        poleX + flame.dx * cos + flame.dz * sin,
        crownY + flame.dy,
        poleZ - flame.dx * sin + flame.dz * cos,
      );
      flame.handle.setRot(flame.rx, flame.ry + spinAngle, flame.rz);
      flame.handle.setScale(1, pulse, 1);
    }

    for (const b of glazeBubbles) {
      const wave = 0.5 + 0.5 * Math.sin(s.time * 4.5 + b.phase);
      b.mesh.setPos(b.x, floorTop + 1.24 + wave * 0.055, b.z);
      b.mesh.setScale(0.75 + wave * 0.5, 0.7 + wave * 0.6, 0.75 + wave * 0.5);
    }

    const heatPulse = 1 + 0.12 * Math.sin(s.time * 5.2) + 0.18 * boost;
    reaperBarGlow.setScale(1, heatPulse, 1);
  });
}
