/**
 * Student Community Center (LEED Platinum Terrace) — Architectural Module B22.
 *
 * Leddy Maytum Stacy LEED Platinum Sustainable Modernism terrace featuring a
 * horizontal terracotta-and-aluminum solar brise-soleil shade canopy with rooftop
 * PV panels, cedar lounge pod seating, a chilled filtered hydration & solar
 * e-bike charging totem with an animated cyan power gauge, and a spinning
 * rooftop micro-wind-turbine anemometer.
 *
 * Pure BuildingKit module — zero `'three'` imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B22_STUDENT_COMMUNITY_CENTER',
  slug: 'b22_student_community_center',
  name: 'Student Community Center (LEED Platinum Terrace)',
  district: 'CENTRAL_CAMPUS',
  campusId: 1256,
  origin: Object.freeze({ x: -208.90, z: 241.78, yaw: -2.9213 }),
  detailRadius: 240,
  architecturalStyle: 'Leddy Maytum Stacy LEED Platinum Sustainable Modernism',
  references: Object.freeze([
    'https://scc.ucdavis.edu/',
    'https://www.usgbc.org/projects/uc-davis-student-community-center',
    'https://campusmap.ucdavis.edu/',
  ]),
});

/**
 * Builds the Student Community Center LEED Platinum Terrace with plinth, curtain-wall
 * backing, terracotta return wing walls, brise-soleil edge beams, and parapet returns
 * socketed to `lz = -1.2m` inside the parent building (zero air gaps, zero colliders at `lz <= 0`).
 *
 * @param {import('./types.js').BuildingKit} kit
 */
export function build(kit) {
  const m = kit.mats;
  const nonSolid = { solid: false };

  // ---------------------------------------------------------------------------
  // 1. Terrace Plinth, Side Wing Walls & Glazed Curtain-Wall Backdrop
  // ---------------------------------------------------------------------------
  kit.box(6.8, 0.12, 3.575, 0, 0.06, 0.5875, m.concrete, nonSolid);
  kit.box(5.8, 0.02, 3.30, 0, 0.13, 0.45, m.wood, nonSolid);
  kit.box(6.32, 3.32, 1.37, 0, 1.78, -0.515, m.darkMetal, nonSolid);
  for (const sx of [-1, 1]) {
    kit.box(0.36, 3.32, 1.64, sx * 3.18, 1.78, -0.38, m.terracotta, nonSolid);
  }
  kit.box(6.2, 3.30, 0.14, 0, 1.77, 0.22, m.windowWarm, nonSolid);
  for (const mx of [-1.9, 0, 1.9]) {
    kit.box(0.10, 3.30, 0.18, mx, 1.77, 0.28, m.darkMetal, nonSolid);
  }
  kit.collide(0, 0.26, 6.4, 0.28, 3.6);

  // ---------------------------------------------------------------------------
  // 2. Terracotta & Aluminum Solar Brise-Soleil Shade Canopy & PV Array
  // ---------------------------------------------------------------------------
  for (const px of [-3.15, 3.15]) {
    kit.cyl(0.09, 0.09, 3.20, px, 1.72, 0.35, m.steel, { segs: 12, solid: false });
    kit.cyl(0.09, 0.09, 3.20, px, 1.72, 2.05, m.steel, { segs: 12, solid: false });
    kit.collide(px, 2.05, 0.26, 0.26, 3.3);
    kit.box(0.16, 0.20, 3.44, px, 3.30, 0.52, m.steel, nonSolid);
    kit.box(0.16, 0.98, 3.38, px, 3.88, 0.49, m.darkMetal, nonSolid);
    kit.box(0.20, 0.16, 3.40, px, 4.30, 0.49, m.terracotta, nonSolid);
  }

  // Rear steel ledger & terracotta parapet return socketed to lz = -1.20; front sign parapet fascia
  kit.box(6.46, 0.20, 1.63, 0, 3.30, -0.385, m.steel, nonSolid);
  kit.box(6.46, 0.98, 1.63, 0, 3.88, -0.385, m.terracotta, nonSolid);
  kit.box(6.54, 0.12, 1.68, 0, 4.42, -0.36, m.darkMetal, nonSolid);
  kit.box(6.46, 1.04, 0.14, 0, 3.85, 2.11, m.darkMetal, nonSolid);

  // Horizontal terracotta solar brise-soleil blades
  for (const lz of [0.62, 0.98, 1.34, 1.70]) {
    kit.box(6.14, 0.06, 0.18, 0, 3.30, lz, m.terracotta, { rx: 0.26, solid: false });
  }

  // Alternating anodized aluminum (steel) louver fins
  for (const lz of [0.80, 1.16, 1.52]) {
    kit.box(6.14, 0.04, 0.14, 0, 3.33, lz, m.steel, { rx: 0.26, solid: false });
  }

  // Rooftop photovoltaic solar panels angled toward the Davis sun
  for (const sx of [-1.45, 1.45]) {
    kit.box(2.40, 0.05, 1.10, sx, 3.48, 1.15, m.navy, { rx: 0.18, solid: false });
  }

  // ---------------------------------------------------------------------------
  // 3. Outdoor Cedar Lounge Pod Seating (24..31)
  // ---------------------------------------------------------------------------
  for (const side of [-1, 1]) {
    const px = side * 1.95;
    kit.box(1.45, 0.16, 0.72, px, 0.20, 1.25, m.darkMetal, nonSolid);
    kit.box(1.52, 0.10, 0.78, px, 0.33, 1.25, m.woodLight, nonSolid);
    kit.box(1.48, 0.42, 0.09, px, 0.56, 0.92, m.wood, { rx: -0.18, solid: false });
    kit.box(0.30, 0.26, 0.74, px + side * 0.61, 0.46, 1.25, m.woodLight, nonSolid);
    kit.collide(px, 1.25, 1.56, 0.80, 0.85);
  }

  // ---------------------------------------------------------------------------
  // 4. Chilled Filtered Hydration & Solar E-Bike Charging Totem (32..38)
  // ---------------------------------------------------------------------------
  const totemZ = 1.65;
  kit.box(0.92, 0.14, 0.62, 0, 0.19, totemZ, m.concreteDark, nonSolid);
  kit.box(0.76, 1.62, 0.42, 0, 1.07, totemZ, m.steel, nonSolid);
  kit.box(0.84, 0.10, 0.50, 0, 1.93, totemZ, m.terracotta, nonSolid);
  kit.box(0.34, 0.52, 0.10, -0.15, 1.12, totemZ + 0.19, m.darkMetal, nonSolid);
  kit.cyl(0.025, 0.025, 0.14, -0.15, 1.26, totemZ + 0.25, m.steel, {
    rx: Math.PI / 2,
    segs: 10,
    solid: false,
  });
  const powerGauge = kit.box(0.18, 0.44, 0.06, 0.18, 1.20, totemZ + 0.21, m.neonCyan, {
    dynamic: true,
    solid: false,
  });
  kit.cyl(0.04, 0.05, 0.22, 0.18, 0.82, totemZ + 0.24, m.darkMetal, { segs: 10, solid: false });
  kit.collide(0, totemZ, 0.94, 0.64, 2.0);

  // ---------------------------------------------------------------------------
  // 5. Rotating Rooftop Micro-Wind-Turbine Anemometer (39..46)
  // ---------------------------------------------------------------------------
  const turbX = 2.35;
  const turbY = 4.93;
  const turbZ = 1.15;
  kit.cyl(0.035, 0.085, 1.48, turbX, 4.14, turbZ, m.steel, { segs: 12, solid: false });
  const turbineHub = kit.cyl(0.075, 0.075, 0.10, turbX, turbY, turbZ, m.darkMetal, {
    segs: 12,
    dynamic: true,
    solid: false,
  });

  /** @type {Array<{ arm: import('./types.js').MeshHandle, cup: import('./types.js').MeshHandle, offset: number }>} */
  const turbineBlades = [0, 1, 2].map((idx) => {
    const offset = (idx * Math.PI * 2) / 3;
    const arm = kit.box(
      0.30,
      0.025,
      0.03,
      turbX + Math.cos(offset) * 0.16,
      turbY,
      turbZ + Math.sin(offset) * 0.16,
      m.steel,
      { ry: -offset, dynamic: true, solid: false },
    );
    const cup = kit.cyl(
      0.055,
      0.045,
      0.085,
      turbX + Math.cos(offset) * 0.30,
      turbY,
      turbZ + Math.sin(offset) * 0.30,
      m.terracotta,
      { segs: 10, dynamic: true, solid: false },
    );
    return { arm, cup, offset };
  });

  // ---------------------------------------------------------------------------
  // 6. Terrace Signage, Warm Canopy Wash Light & Solar Charge Interaction (47..48)
  // ---------------------------------------------------------------------------
  kit.sign('STUDENT COMMUNITY CENTER', 'LEED PLATINUM • SOLAR HYDRATION', 5.2, 0.9, 0, 3.85, 2.2);
  kit.light(0xffdfb0, 1.5, 14, 0, 3.15, 1.55);

  kit.interact({
    id: 'SCC_SOLAR_CHARGE',
    lx: 0,
    lz: 4.2,
    radius: 3.8,
    holdDurationMs: 800,
    effect: 'SPEED_SURGE',
    surgeSpeed: 13,
    surgeSeconds: 7,
    label: 'Hold E: Quick-Charge at SCC LEED Platinum Solar Hydration Pod',
    title: '⚡ LEED PLATINUM BOOST!',
    subtitle: 'Student Community Center • Solar Charge & Cool Refill',
    toast: '⚡ Topped off hydration & solar bike charge on the Student Community Center terrace!',
    tone: 'cyan',
  });

  // ---------------------------------------------------------------------------
  // 7. Animation Loop — Micro-Wind-Turbine Anemometer & Cyan Solar Power Gauge
  // ---------------------------------------------------------------------------
  kit.animate((s) => {
    const boost = s.activeBoost > 0 ? s.activeBoost : 0;
    const spin = s.time * (2.6 + boost * 6.5);
    turbineHub.setRot(0, -spin, 0);

    for (let i = 0; i < turbineBlades.length; i++) {
      const blade = turbineBlades[i];
      const angle = spin + blade.offset;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      blade.arm.setPos(turbX + cosA * 0.16, turbY, turbZ + sinA * 0.16);
      blade.arm.setRot(0, -angle, 0);
      blade.cup.setPos(turbX + cosA * 0.30, turbY, turbZ + sinA * 0.30);
      blade.cup.setRot(0, -angle, 0);
    }

    const pulse = 0.5 + 0.5 * Math.sin(s.time * (2.4 + boost * 5.0));
    const gaugeScaleY = boost > 0 ? 0.92 + 0.16 * pulse : 0.72 + 0.24 * pulse;
    powerGauge.setScale(1, gaugeScaleY, 1);
    powerGauge.setPos(0.18, 0.98 + 0.22 * gaugeScaleY, totemZ + 0.21);
  });
}
