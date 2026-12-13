/**
 * B51: Quad Parking Structure Brick Tower & EV Superhub (North Campus Entry).
 * Classic red-brick stair & elevator beacon tower with concrete cornices,
 * illuminated clock face with rotating hands, glowing digital green LED
 * occupancy counter, dark-steel cantilevered photovoltaic solar canopy,
 * three EV & E-Bike fast-chargers, and a yellow/blue public bike repair stand.
 *
 * Pure BuildingKit module — zero `'three'` imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B51_QUAD_PARKING_BEACON',
  slug: 'b51_quad_parking_beacon',
  name: 'Quad Parking Structure Brick Tower & EV Superhub',
  district: 'NORTH_ENTRY',
  campusId: null,
  origin: Object.freeze({ x: 7.60, z: -258.90, yaw: 0.2194 }),
  detailRadius: 175,
  architecturalStyle: 'Brick-Clad Campus Mobility Hub & Solar EV Fast-Charge Canopy',
  references: Object.freeze([
    'https://transportation.ucdavis.edu/parking',
    'https://transportation.ucdavis.edu/sustainability',
  ]),
});

/** @param {import('./types.js').BuildingKit} kit */
export function build(kit) {
  const m = kit.mats;
  const noSolid = { solid: false };

  // =========================================================================
  // 1. MOBILITY PLAZA APRON & EV CHARGING PAD
  //    All colliders strictly inside lx in [-5.4 .. +5.4], lz in [0.1 .. 2.6]
  //    All rear returns extend to lz = -1.3m with { solid: false }.
  // =========================================================================

  // Concrete apron slab, dark charging bay inlay & safety curb strip
  kit.box(10.2, 0.08, 3.46, 0, 0.04, 0.43, m.concrete, noSolid);
  kit.box(6.4, 0.02, 3.36, 1.65, 0.085, 0.38, m.concreteDark, noSolid);
  kit.box(6.2, 0.03, 0.1, 1.65, 0.09, 2.04, m.gold, noSolid);

  // =========================================================================
  // 2. CLASSIC RED-BRICK STAIR & ELEVATOR BEACON TOWER (LEFT BAY)
  // =========================================================================

  const tx = -3.45;
  const tz = 1.05;

  // Concrete base plinth, lower brick shaft & corner/return pilasters (to lz = -1.30m)
  kit.box(2.76, 0.45, 3.27, tx, 0.26, 0.335, m.concreteDark, noSolid);
  kit.box(2.56, 4.2, 3.18, tx, 2.58, 0.29, m.brick, noSolid);
  for (const sx of [-1, 1]) {
    kit.box(0.32, 7.8, 0.28, tx + sx * 1.16, 4.38, tz + 0.72, m.warmBrick, noSolid);
    kit.box(0.32, 7.8, 1.77, tx + sx * 1.16, 4.38, -0.415, m.warmBrick, noSolid);
  }

  // Mid-tower concrete belt course & upper brick belfry shaft
  kit.box(2.76, 0.22, 3.27, tx, 4.74, 0.335, m.concrete, noSolid);
  kit.box(2.52, 3.4, 3.16, tx, 6.55, 0.28, m.brick, noSolid);

  // Illuminated stairwell vertical glass slot & dark-steel mullions
  kit.box(0.72, 3.1, 0.08, tx, 2.65, 1.88, m.windowWarm, noSolid);
  kit.box(0.66, 3.04, 0.06, tx, 2.65, 1.92, m.glass, noSolid);
  kit.box(0.76, 0.08, 0.08, tx, 2.15, 1.93, m.darkMetal, noSolid);
  kit.box(0.76, 0.08, 0.08, tx, 3.15, 1.93, m.darkMetal, noSolid);

  // Stepped concrete cornice & warm-brick attic parapet (to lz = -1.30m)
  kit.box(2.84, 0.24, 3.31, tx, 8.36, 0.355, m.concrete, noSolid);
  kit.box(3.02, 0.2, 3.39, tx, 8.58, 0.395, m.concrete, noSolid);
  kit.box(2.36, 0.72, 3.09, tx, 9.04, 0.245, m.warmBrick, noSolid);
  kit.box(2.54, 0.16, 3.17, tx, 9.48, 0.285, m.concrete, noSolid);

  // Glass & concrete EV stair-tower beacon crown (y = 9.56..13.80m) tying into 13.6m roofline
  kit.box(2.58, 0.30, 3.18, tx, 9.71, 0.29, m.concreteDark, noSolid);
  kit.box(2.34, 2.80, 1.90, tx, 11.26, -0.35, m.concreteDark, noSolid);
  kit.box(1.96, 2.72, 1.06, tx, 11.22, 1.02, m.windowWarm, noSolid);
  kit.box(2.22, 2.82, 2.94, tx, 11.27, 0.17, m.glass, noSolid);
  for (const sx of [-1, 1]) {
    kit.box(0.32, 2.84, 0.32, tx + sx * 1.08, 11.28, 1.56, m.concrete, noSolid);
    kit.box(0.28, 2.84, 1.80, tx + sx * 1.08, 11.28, -0.40, m.concrete, noSolid);
    kit.box(0.10, 2.50, 0.08, tx + sx * 0.62, 11.26, 1.66, m.neonCyan, noSolid);
  }
  for (const ty of [10.78, 11.74]) {
    kit.box(2.32, 0.10, 3.00, tx, ty, 0.20, m.darkMetal, noSolid);
  }
  kit.box(2.74, 0.30, 3.16, tx, 12.81, 0.28, m.concrete, noSolid);
  kit.box(2.58, 0.64, 3.06, tx, 13.28, 0.23, m.concreteDark, noSolid);
  kit.box(2.86, 0.20, 3.24, tx, 13.70, 0.32, m.concrete, noSolid);
  kit.cyl(0.06, 0.09, 0.85, tx, 14.22, tz, m.darkMetal, { ...noSolid, segs: 12 });
  kit.sphere(0.16, tx, 14.72, tz, m.neonCyan, { ...noSolid, segs: 12 });

  kit.collide(tx, tz, 2.76, 1.84, 13.8);

  // =========================================================================
  // 3. ILLUMINATED CLOCK FACE & ROTATING CLOCK HANDS
  // =========================================================================

  const cy = 6.95;
  const cz = 1.88;

  // 22-28. Warm illuminated clock dial, dark-steel bezel, 4 cardinal ticks & hub
  kit.cyl(0.74, 0.74, 0.1, tx, cy, cz, m.windowWarm, { ...noSolid, rx: Math.PI / 2, segs: 24 });
  kit.ring(0.72, 0.84, tx, cy, cz + 0.06, m.darkMetal, { ...noSolid, segs: 24 });
  kit.box(0.06, 0.14, 0.03, tx, cy + 0.56, cz + 0.06, m.darkMetal, noSolid);
  kit.box(0.06, 0.14, 0.03, tx, cy - 0.56, cz + 0.06, m.darkMetal, noSolid);
  kit.box(0.14, 0.06, 0.03, tx + 0.56, cy, cz + 0.06, m.darkMetal, noSolid);
  kit.box(0.14, 0.06, 0.03, tx - 0.56, cy, cz + 0.06, m.darkMetal, noSolid);
  kit.sphere(0.06, tx, cy, cz + 0.09, m.darkMetal, { ...noSolid, segs: 10 });

  // 29-30. Dynamic rotating minute & hour clock hands
  const minuteHand = kit.box(0.055, 0.54, 0.035, tx, cy + 0.2, cz + 0.08, m.darkMetal, {
    dynamic: true,
    solid: false,
  });
  const hourHand = kit.box(0.07, 0.36, 0.035, tx, cy + 0.13, cz + 0.075, m.navy, {
    dynamic: true,
    solid: false,
  });

  // =========================================================================
  // 4. GLOWING DIGITAL GREEN LED OCCUPANCY COUNTER
  // =========================================================================

  // 31-37. Weatherproof housing, deep LED green display & glowing cyan readout bars
  kit.box(1.96, 0.68, 0.14, tx, 5.35, 1.9, m.darkMetal, noSolid);
  kit.box(1.82, 0.54, 0.06, tx, 5.35, 1.96, m.pubGreen, noSolid);
  kit.box(0.09, 0.32, 0.03, tx - 0.62, 5.33, 1.995, m.neonCyan, noSolid);
  kit.box(0.22, 0.32, 0.03, tx - 0.3, 5.33, 1.995, m.neonCyan, noSolid);
  kit.box(0.22, 0.32, 0.03, tx + 0.04, 5.33, 1.995, m.neonCyan, noSolid);
  kit.box(0.56, 0.09, 0.03, tx + 0.52, 5.44, 1.995, m.neonCyan, noSolid);
  kit.box(0.42, 0.09, 0.03, tx + 0.45, 5.24, 1.995, m.neonCyan, noSolid);

  // =========================================================================
  // 5. CANTILEVERED DARK-STEEL PHOTOVOLTAIC SOLAR CANOPY & SIGN
  // =========================================================================

  // Rear EV service wall, wing returns & steel H-columns with wall-tie struts (to lz = -1.30m)
  kit.box(6.50, 1.15, 1.46, 1.65, 0.62, -0.57, m.concrete, noSolid);
  kit.box(6.56, 0.10, 1.50, 1.65, 1.24, -0.55, m.concreteDark, noSolid);
  kit.box(0.60, 3.45, 1.72, -1.86, 1.78, -0.44, m.concreteDark, noSolid);
  kit.box(0.32, 3.40, 1.80, 4.82, 1.75, -0.40, m.concreteDark, noSolid);
  kit.box(6.60, 0.22, 1.72, 1.65, 3.38, -0.44, m.darkMetal, noSolid);

  for (const colX of [-0.75, 3.75]) {
    kit.box(0.46, 0.24, 0.46, colX, 0.16, 0.42, m.concreteDark, noSolid);
    kit.box(0.24, 3.25, 0.24, colX, 1.78, 0.42, m.darkMetal, noSolid);
    kit.box(0.2, 0.22, 1.72, colX, 3.28, -0.44, m.darkMetal, noSolid);
    kit.box(0.2, 0.22, 1.85, colX, 3.4, 1.18, m.darkMetal, { ...noSolid, rx: -0.14 });
    kit.collide(colX, 0.42, 0.46, 0.46, 3.4);
  }

  // 44-45. Tilted steel canopy deck frame & brushed-steel front drip fascia
  kit.box(6.6, 0.14, 1.82, 1.65, 3.52, 1.18, m.darkMetal, { ...noSolid, rx: -0.14 });
  kit.box(6.64, 0.08, 0.08, 1.65, 3.64, 2.06, m.steel, noSolid);

  // 46-52. 4 rooftop photovoltaic solar modules & 3 brushed-steel seam rails
  for (const panelX of [-0.6, 0.9, 2.4, 3.9]) {
    kit.box(1.38, 0.05, 1.66, panelX, 3.6, 1.18, m.navy, { ...noSolid, rx: -0.14 });
  }
  for (const railX of [0.15, 1.65, 3.15]) {
    kit.box(0.06, 0.07, 1.68, railX, 3.61, 1.18, m.steel, { ...noSolid, rx: -0.14 });
  }

  // 53. Marquee backing & illuminated Quad Structure sign
  kit.box(4.64, 0.86, 0.12, 1.65, 3.74, 2.02, m.darkMetal, noSolid);
  kit.sign('QUAD STRUCTURE', '142 OPEN • EV & E-BIKE SUPERHUB', 4.46, 0.72, 1.65, 3.74, 2.1, {
    bg: '#0c1d2c',
    fg: '#00e5ff',
    subColor: '#e8f7fa',
    border: '#2ec4b6',
    emissive: true,
  });

  // =========================================================================
  // 6. THREE SLEEK WHITE / NEON-CYAN EV & E-BIKE FAST-CHARGERS
  // =========================================================================

  // 54-65. 3 fast-charger pedestals (plinth, white body, cyan beacon face, cable holster)
  for (const cx of [-0.55, 1.0, 2.55]) {
    kit.box(0.5, 0.14, 0.44, cx, 0.16, 1.18, m.darkMetal, noSolid);
    kit.box(0.38, 1.48, 0.28, cx, 0.97, 1.18, m.white, noSolid);
    kit.box(0.24, 0.96, 0.04, cx, 1.08, 1.32, m.neonCyan, noSolid);
    kit.cyl(0.04, 0.04, 0.56, cx + 0.22, 0.96, 1.18, m.darkMetal, { ...noSolid, segs: 10 });
    kit.collide(cx, 1.18, 0.5, 0.44, 1.75);
  }

  // =========================================================================
  // 7. YELLOW & BLUE PUBLIC BIKE REPAIR STAND WITH AIR PUMP GAUGE
  // =========================================================================

  // 66-73. Base plate, yellow repair post, blue bike cradle, tool pod, pump, handle & gauge
  kit.box(0.56, 0.06, 0.56, 4.25, 0.12, 1.28, m.darkMetal, noSolid);
  kit.cyl(0.065, 0.08, 1.28, 4.1, 0.78, 1.28, m.gold, { ...noSolid, segs: 12 });
  kit.box(0.46, 0.08, 0.1, 4.1, 1.42, 1.28, m.navy, noSolid);
  kit.box(0.18, 0.16, 0.14, 4.1, 1.22, 1.36, m.gold, noSolid);
  kit.cyl(0.055, 0.065, 0.76, 4.44, 0.52, 1.28, m.navy, { ...noSolid, segs: 12 });
  kit.box(0.24, 0.05, 0.05, 4.44, 0.96, 1.28, m.gold, noSolid);
  kit.cyl(0.085, 0.085, 0.04, 4.44, 0.76, 1.35, m.white, { ...noSolid, rx: Math.PI / 2, segs: 14 });
  kit.ring(0.075, 0.095, 4.44, 0.76, 1.375, m.darkMetal, { ...noSolid, segs: 14 });
  kit.collide(4.26, 1.28, 0.68, 0.56, 1.5);

  // =========================================================================
  // 8. LIGHTING, INTERACTION & CLOCK ANIMATION
  // =========================================================================

  kit.light(0x6be8ff, 1.35, 16, 1.65, 3.1, 1.55);
  kit.light(0xffd699, 1.15, 14, tx, 7.2, 2.3);
  kit.light(0x6be8ff, 1.1, 16, tx, 11.4, 2.2);

  kit.interact({
    id: 'QUAD_EV_OVERDRIVE',
    lx: 0,
    ly: 0,
    lz: 3.1,
    radius: 3.2,
    holdDurationMs: 800,
    cooldownMs: 6500,
    label: 'Hold E · Supercharge E-Bike Overdrive',
    effect: 'SPEED_SURGE',
    title: 'Solar EV Supercharge',
    subtitle: 'Quad Parking & Mobility Hub',
    toast: 'Battery topped off to 100%! E-Bike overdrive surge active!',
    tone: 'cyan',
    surgeSpeed: 15,
    surgeSeconds: 9,
  });

  let clockAngle = 0.75;

  kit.animate((s) => {
    const dt = Math.min(Math.max(Number(s.dt) || 0, 0), 0.1);
    const boost = Math.max(0, Number(s.activeBoost) || 0);

    clockAngle += dt * (0.45 + boost * 3.2);
    const hourAngle = clockAngle * (1 / 12) + 1.15;

    const mOff = 0.21;
    minuteHand.setPos(tx + mOff * Math.sin(clockAngle), cy + mOff * Math.cos(clockAngle), cz + 0.08);
    minuteHand.setRot(0, 0, -clockAngle);

    const hOff = 0.13;
    hourHand.setPos(tx + hOff * Math.sin(hourAngle), cy + hOff * Math.cos(hourAngle), cz + 0.075);
    hourHand.setRot(0, 0, -hourAngle);
  });
}
