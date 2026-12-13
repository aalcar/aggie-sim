/**
 * B24 — Teaching & Learning Complex (Esau Hall & Sky Terrace)
 * Contemporary cantilevered steel, glass, and cedar academic commons near the Silo.
 * Pure BuildingKit module — zero `'three'` imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B24_TEACHING_LEARNING_COMPLEX',
  slug: 'b24_teaching_learning_complex',
  name: 'Teaching & Learning Complex (Esau Hall & Sky Terrace)',
  district: 'SILO_ENGINEERING',
  campusId: 1407,
  origin: Object.freeze({ x: -361.3, z: 385.04, yaw: -0.001 }),
  detailRadius: 260,
  architecturalStyle: 'Contemporary Cantilevered Steel & Timber Academic Commons',
  references: Object.freeze([
    'https://localwiki.org/davis/Teaching_and_Learning_Complex',
    'https://campusmap.ucdavis.edu/',
  ]),
});

/** @param {import('./types.js').BuildingKit} kit */
export function build(kit) {
  const m = kit.mats;

  // ===========================================================================
  // 1. GROUND PLAZA (lx in [-8.0 .. 8.0], lz in [0.1 .. 2.5])
  //    Landing zone at (0, 0, 4.2) stays completely clear for descending players.
  // ===========================================================================

  // Stepped concrete commons apron & raised interior threshold
  kit.box(16.0, 0.1, 2.38, 0, 0.05, 1.3, m.concrete, { solid: false });
  kit.box(15.6, 0.1, 0.88, 0, 0.15, 0.56, m.concreteDark, { solid: false });

  // Recessed glazed academic commons curtain wall & Grand Stairwell portal
  kit.box(14.8, 3.55, 0.08, 0, 1.98, 0.18, m.windowWarm, { solid: false });
  kit.box(14.8, 3.45, 0.06, 0, 1.94, 0.25, m.glass, { solid: false });
  kit.box(15.0, 0.14, 0.16, 0, 3.18, 0.28, m.darkMetal, { solid: false });
  for (const mx of [-7.2, -4.8, -2.4, -1.55, 1.55, 2.4, 4.8, 7.2]) {
    kit.box(0.12, 3.58, 0.16, mx, 1.99, 0.28, m.darkMetal, { solid: false });
  }

  // Grand Stairwell entry portal frame & illuminated threshold accent
  kit.box(3.25, 0.2, 0.34, 0, 3.56, 0.34, m.darkMetal, { solid: false });
  kit.box(2.7, 0.03, 0.14, 0, 0.215, 0.92, m.neonCyan, { solid: false });
  for (const sx of [-1, 1]) {
    kit.box(0.16, 3.4, 0.24, sx * 1.62, 1.9, 0.34, m.steel, { solid: false });
    kit.box(0.08, 2.5, 0.06, sx * 1.46, 1.48, 0.38, m.neonCyan, { solid: false });
  }

  // Sweeping cantilevered steel-and-cedar shade wing (lx in [-7.9 .. 7.9], lz in [0.12 .. 2.16])
  kit.box(15.8, 0.98, 0.16, 0, 4.12, 2.04, m.darkMetal, { solid: false });
  kit.box(15.9, 0.14, 2.04, 0, 4.68, 1.14, m.darkMetal, { solid: false });
  kit.box(15.4, 0.06, 1.84, 0, 3.84, 1.1, m.wood, { solid: false });
  for (const sx of [-1, 1]) {
    kit.box(0.16, 0.98, 1.98, sx * 7.82, 4.12, 1.14, m.darkMetal, { solid: false });
  }
  // Structural cantilevered steel ribs
  for (const rx of [-6.8, -4.4, -2.0, 2.0, 4.4, 6.8]) {
    kit.box(0.18, 0.34, 1.96, rx, 4.46, 1.12, m.steel, { solid: false });
  }
  // Cedar soffit slats under the cantilevered shade wing
  for (const sz of [0.36, 0.66, 0.96, 1.26, 1.56, 1.84]) {
    kit.box(15.2, 0.08, 0.15, 0, 3.74, sz, m.woodLight, { solid: false });
  }
  // Twin outer structural steel support piers anchoring the shade wing
  for (const sx of [-1, 1]) {
    const px = sx * 6.6;
    const pz = 1.86;
    kit.box(0.36, 0.14, 0.36, px, 0.17, pz, m.concreteDark, { solid: false });
    kit.box(0.24, 3.55, 0.24, px, 1.98, pz, m.steel, { solid: false });
    kit.collide(px, pz, 0.36, 0.36, 3.8);
  }

  // Tiered cedar social amphitheater bench steps on flanking plaza wings
  for (const sx of [-1, 1]) {
    const wx = sx * 4.35;
    const tiers = [
      { z: 2.18, h: 0.28 },
      { z: 1.72, h: 0.64 },
      { z: 1.26, h: 1.0 },
    ];
    for (const tier of tiers) {
      kit.box(3.04, tier.h - 0.08, 0.42, wx, 0.1 + (tier.h - 0.08) / 2, tier.z, m.concreteDark, {
        solid: false,
      });
      kit.box(3.12, 0.09, 0.46, wx, 0.1 + tier.h - 0.045, tier.z, m.woodLight, { solid: false });
    }
    kit.collide(wx, 1.72, 3.16, 1.42, 1.1);
  }

  // Digital class-change countdown clock monolith (lx = -2.15, lz = 2.08)
  const clockX = -2.15;
  const clockZ = 2.08;
  const dialY = 1.86;
  const handOffset = 0.11;
  kit.box(0.9, 0.22, 0.62, clockX, 0.21, clockZ, m.concreteDark, { solid: false });
  kit.box(0.74, 2.75, 0.42, clockX, 1.69, clockZ, m.darkMetal, { solid: false });
  kit.box(0.78, 0.12, 0.46, clockX, 3.12, clockZ, m.steel, { solid: false });
  for (const sx of [-1, 1]) {
    kit.box(0.06, 2.55, 0.36, clockX + sx * 0.39, 1.65, clockZ, m.woodLight, { solid: false });
  }
  kit.collide(clockX, clockZ, 0.9, 0.62, 3.2);

  // Digital class-change readout panel + analog dial bezel
  kit.box(0.56, 0.42, 0.04, clockX, 2.58, clockZ + 0.21, m.neonCyan, { solid: false });
  kit.box(0.48, 0.05, 0.05, clockX, 2.58, clockZ + 0.215, m.navy, { solid: false });
  kit.box(0.05, 0.28, 0.05, clockX - 0.01, 2.58, clockZ + 0.215, m.navy, { solid: false });
  kit.ring(0.27, 0.32, clockX, dialY, clockZ + 0.22, m.steel, { segs: 24, solid: false });
  kit.cyl(0.27, 0.27, 0.03, clockX, dialY, clockZ + 0.21, m.navy, {
    rx: Math.PI / 2,
    segs: 24,
    solid: false,
  });
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    kit.box(
      0.03,
      0.06,
      0.03,
      clockX + Math.sin(a) * 0.22,
      dialY + Math.cos(a) * 0.22,
      clockZ + 0.225,
      m.goldMetal,
      { rz: -a, solid: false },
    );
  }
  kit.sphere(0.035, clockX, dialY, clockZ + 0.245, m.goldMetal, { segs: 10, solid: false });

  // Dynamic sweeping second hand & slower minute hand
  const minuteHand = kit.box(0.03, 0.16, 0.02, clockX, dialY + 0.07, clockZ + 0.23, m.goldMetal, {
    dynamic: true,
    solid: false,
  });
  const secondHand = kit.box(0.02, 0.22, 0.02, clockX, dialY + handOffset, clockZ + 0.24, m.neonCyan, {
    dynamic: true,
    solid: false,
  });

  // Main architectural fascia signboard & warm plaza canopy light
  kit.sign('TEACHING & LEARNING COMPLEX', 'ESAU HALL • ROOFTOP TERRACE LIFT', 6.4, 0.95, 0, 4.1, 2.15);
  kit.light(0xffd79a, 1.8, 18, 0, 3.45, 1.65);

  // ===========================================================================
  // 2. ROOFTOP STUDY TERRACE (centered around lx: -27.93, ly: 9.0, lz: -27.81)
  //    ALL rooftop pieces MUST use solid: false.
  // ===========================================================================
  const rx = -27.93;
  const ry = 9.0;
  const rz = -27.81;

  // Cedar deck platform (ly: 9.04) with steel perimeter trim & dark wood inlays
  kit.box(12.0, 0.08, 11.0, rx, 9.04, rz, m.woodLight, { solid: false });
  for (const sx of [-1, 1]) {
    kit.box(0.18, 0.12, 11.2, rx + sx * 6.0, 9.04, rz, m.darkMetal, { solid: false });
    kit.box(0.24, 0.015, 9.6, rx + sx * 2.2, 9.085, rz, m.wood, { solid: false });
  }
  for (const sz of [-1, 1]) {
    kit.box(12.0, 0.12, 0.18, rx, 9.04, rz + sz * 5.5, m.darkMetal, { solid: false });
    kit.box(10.6, 0.015, 0.24, rx, 9.085, rz + sz * 2.0, m.wood, { solid: false });
  }

  // Rooftop glass safety parapet railing (east Silo-facing edge left open for stunt launch)
  kit.box(11.8, 0.96, 0.06, rx, ry + 0.58, rz - 5.42, m.glass, { solid: false });
  kit.box(11.9, 0.07, 0.12, rx, ry + 1.08, rz - 5.42, m.woodLight, { solid: false });
  kit.box(11.8, 0.96, 0.06, rx, ry + 0.58, rz + 5.42, m.glass, { solid: false });
  kit.box(11.9, 0.07, 0.12, rx, ry + 1.08, rz + 5.42, m.woodLight, { solid: false });
  kit.box(0.06, 0.96, 10.8, rx - 5.92, ry + 0.58, rz, m.glass, { solid: false });
  kit.box(0.12, 0.07, 10.9, rx - 5.92, ry + 1.08, rz, m.woodLight, { solid: false });
  for (const sz of [-1, 1]) {
    kit.box(0.16, 1.02, 1.8, rx + 5.92, ry + 0.6, rz + sz * 4.52, m.darkMetal, { solid: false });
  }

  // Solar shade pergola canopy (ly: 12.2) with photovoltaic panels
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      kit.box(0.22, 3.1, 0.22, rx + sx * 4.6, 10.63, rz + sz * 3.6, m.darkMetal, { solid: false });
    }
    kit.box(0.24, 0.24, 8.2, rx + sx * 4.6, 12.16, rz + 0.2, m.steel, { solid: false });
  }
  for (let i = -3; i <= 4; i++) {
    const pz = rz + i * 0.98;
    kit.box(10.2, 0.12, 0.16, rx, 12.2, pz, i % 2 === 0 ? m.woodLight : m.darkMetal, { solid: false });
  }
  for (const pvZ of [rz - 0.6, rz + 2.2]) {
    kit.box(9.2, 0.05, 1.65, rx, 12.42, pvZ, m.navy, { rx: 0.16, solid: false });
    kit.box(9.32, 0.04, 1.72, rx, 12.39, pvZ, m.steel, { rx: 0.16, solid: false });
  }

  // Collaborative study tables & cedar benches (clear of landing pad & kiosk)
  const studySpots = [
    { x: rx - 3.1, z: rz + 2.5 },
    { x: rx + 3.1, z: rz + 2.5 },
    { x: rx - 3.3, z: rz - 0.9 },
  ];
  for (const spot of studySpots) {
    // Table top & steel trestle legs
    kit.box(1.9, 0.08, 0.92, spot.x, 9.82, spot.z, m.woodLight, { solid: false });
    for (const lxOff of [-0.74, 0.74]) {
      kit.box(0.08, 0.7, 0.78, spot.x + lxOff, 9.43, spot.z, m.darkMetal, { solid: false });
    }
    // Flanking cedar benches
    for (const sz of [-1, 1]) {
      const bz = spot.z + sz * 0.76;
      kit.box(1.8, 0.07, 0.36, spot.x, 9.52, bz, m.wood, { solid: false });
      for (const lxOff of [-0.68, 0.68]) {
        kit.box(0.07, 0.4, 0.3, spot.x + lxOff, 9.29, bz, m.darkMetal, { solid: false });
      }
    }
    // Laptop & textbooks props
    kit.box(0.38, 0.03, 0.26, spot.x - 0.32, 9.875, spot.z, m.steel, { solid: false });
    kit.box(0.38, 0.24, 0.03, spot.x - 0.32, 9.99, spot.z - 0.12, m.neonCyan, {
      rx: -0.22,
      solid: false,
    });
    kit.box(0.28, 0.06, 0.2, spot.x + 0.38, 9.89, spot.z + 0.08, m.terracotta, {
      ry: 0.2,
      solid: false,
    });
  }

  // Glowing return stairwell kiosk (lx: -27.93, ly: 10.2, lz: -30.2)
  const kioskZ = -30.2;
  kit.box(2.8, 2.24, 1.32, rx, 10.2, kioskZ, m.concreteDark, { solid: false });
  kit.box(2.92, 0.4, 1.4, rx, 11.16, kioskZ, m.woodLight, { solid: false });
  kit.box(3.15, 0.14, 1.85, rx, 11.43, kioskZ + 0.22, m.darkMetal, { solid: false });
  kit.box(1.5, 1.94, 0.08, rx, 10.08, kioskZ + 0.68, m.neonCyan, { solid: false });
  kit.box(0.08, 1.98, 0.12, rx, 10.08, kioskZ + 0.7, m.darkMetal, { solid: false });
  for (const sx of [-1, 1]) {
    kit.box(0.12, 2.04, 0.14, rx + sx * 0.78, 10.08, kioskZ + 0.7, m.darkMetal, { solid: false });
  }
  kit.sign('GRAND STAIRWELL', 'DOWN TO TLC GROUND PLAZA', 2.3, 0.52, rx, 11.16, kioskZ + 0.74, {
    bg: '#022851',
    fg: '#7df9ff',
    subColor: '#f3ead8',
    border: '#00e5ff',
    emissive: true,
  });

  // Glowing return pad ring at (lx: -27.93, ly: 9.09, lz: -27.81)
  const roofPadRing = kit.ring(1.05, 1.24, rx, 9.09, rz, m.neonCyan, {
    rx: -Math.PI / 2,
    segs: 28,
    dynamic: true,
    solid: false,
  });

  // Dynamic rotating rooftop wind-vane beacon atop stairwell kiosk
  const vanePivotY = 12.76;
  const vaneArmOffset = 0.72;
  kit.cyl(0.06, 0.09, 1.52, rx, 12.24, kioskZ, m.steel, { segs: 12, solid: false });
  const beaconOrb = kit.sphere(0.16, rx, 13.08, kioskZ, m.neonCyan, {
    segs: 14,
    dynamic: true,
    solid: false,
  });
  const beaconRing = kit.ring(0.32, 0.42, rx, 13.08, kioskZ, m.neonCyan, {
    segs: 20,
    dynamic: true,
    solid: false,
  });
  const vaneBar = kit.box(1.5, 0.06, 0.06, rx, vanePivotY, kioskZ, m.goldMetal, {
    dynamic: true,
    solid: false,
  });
  const vaneArrow = kit.cone(0.12, 0.34, rx + vaneArmOffset, vanePivotY, kioskZ, m.neonGold, {
    segs: 8,
    rz: -Math.PI / 2,
    dynamic: true,
    solid: false,
  });
  const vaneTail = kit.box(0.36, 0.28, 0.04, rx - vaneArmOffset, vanePivotY + 0.06, kioskZ, m.teal, {
    dynamic: true,
    solid: false,
  });

  // ===========================================================================
  // 3. INTERACTIONS (Grand Stairwell Ground Plaza <-> Rooftop Study Terrace)
  // ===========================================================================
  kit.interact({
    id: 'TLC_TERRACE_UP',
    lx: 0,
    ly: 0,
    lz: 4.2,
    radius: 3.8,
    yRadius: 3.5,
    holdDurationMs: 0,
    effect: 'ELEVATOR',
    teleportWorld: { x: -389.2, y: 9.15, z: 357.2, yaw: 0 },
    label: 'Press E: Take Grand Stairwell to TLC Rooftop Study Terrace (9m)',
    title: '📐 TLC ROOFTOP TERRACE!',
    subtitle: 'Esau Hall • Overlooking Silo Bike Circle',
    toast: '📐 Stepped onto the Teaching & Learning Complex rooftop terrace — prime Silo stunt launch!',
    tone: 'cyan',
  });

  kit.interact({
    id: 'TLC_TERRACE_DOWN',
    lx: -27.93,
    ly: 9.0,
    lz: -27.81,
    radius: 3.8,
    yRadius: 3.5,
    holdDurationMs: 0,
    effect: 'ELEVATOR',
    teleportWorld: { x: -361.3, y: 0.15, z: 389.24, yaw: 0 },
    label: 'Press E: Descend Grand Stairwell to TLC Ground Plaza',
    title: '📐 TLC GROUND PLAZA!',
    subtitle: 'Teaching & Learning Complex • Silo Side',
    toast: '📐 Returned to the TLC ground-floor plaza!',
    tone: 'cyan',
  });

  // ===========================================================================
  // 4. SHARED DYNAMIC ANIMATION LOOP
  // ===========================================================================
  let vaneAngle = 0;

  kit.animate((s) => {
    const dt = Math.min(Math.max(Number(s.dt) || 0, 0), 0.1);
    const boost = Math.max(0, Number(s.activeBoost) || 0);

    // Smooth sweeping class-change countdown second & minute hands
    const secTheta = s.time * ((Math.PI * 2) / 10);
    const minTheta = secTheta / 12;
    secondHand.setPos(
      clockX + Math.sin(secTheta) * handOffset,
      dialY + Math.cos(secTheta) * handOffset,
      clockZ + 0.24,
    );
    secondHand.setRot(0, 0, -secTheta);
    minuteHand.setPos(
      clockX + Math.sin(minTheta) * 0.07,
      dialY + Math.cos(minTheta) * 0.07,
      clockZ + 0.23,
    );
    minuteHand.setRot(0, 0, -minTheta);

    // Rotating rooftop wind-vane beacon & pulsing terrace pad ring
    const vaneSpeed = 1.15 + Math.min(boost, 3) * 2.1;
    if (dt > 0) {
      vaneAngle += dt * vaneSpeed;
    } else {
      vaneAngle = s.time * vaneSpeed;
    }
    const cosV = Math.cos(vaneAngle);
    const sinV = Math.sin(vaneAngle);
    vaneBar.setRot(0, vaneAngle, 0);
    vaneArrow.setPos(rx + vaneArmOffset * cosV, vanePivotY, kioskZ - vaneArmOffset * sinV);
    vaneArrow.setRot(0, vaneAngle, -Math.PI / 2);
    vaneTail.setPos(rx - vaneArmOffset * cosV, vanePivotY + 0.06, kioskZ + vaneArmOffset * sinV);
    vaneTail.setRot(0, vaneAngle, 0);

    const pulse = 1 + 0.07 * Math.sin(s.time * 3.0);
    roofPadRing.setScale(pulse, pulse, 1);
    beaconOrb.setScale(pulse, pulse, pulse);
    beaconRing.setRot(0.35 * Math.sin(s.time * 0.9), -s.time * 1.4, 0.25);
  });
}
