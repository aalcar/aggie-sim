/**
 * B44: Lower Freeborn Plaza & KDVS 90.3 FM Broadcast Kiosk.
 * 1961 mid-century zig-zag folded-plate modernist canopy, cylindrical student
 * poster kiosk ringed with zine & concert flyers, steel lattice KDVS 90.3 FM
 * broadcast mast with spinning dipole array and glowing "ON AIR" neon bar,
 * plus an outdoor DJ turntable pedestal and crate of freeform vinyl records.
 *
 * Pure BuildingKit module — zero `'three'` imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B44_FREEBORN_PLAZA',
  slug: 'b44_freeborn_plaza',
  name: 'Lower Freeborn Plaza & KDVS 90.3 FM Broadcast Kiosk',
  district: 'CENTRAL_CAMPUS',
  campusId: 418,
  origin: Object.freeze({ x: -94.79, z: -85.04, yaw: -1.6183 }),
  detailRadius: 165,
  architecturalStyle: '1961 Mid-Century Folded-Plate Modernist Canopy & Radio Mast',
  references: Object.freeze(['https://kdvs.org/', 'https://localwiki.org/davis/Freeborn_Hall']),
});

/** @param {import('./types.js').BuildingKit} kit */
export function build(kit) {
  const m = kit.mats;
  const noSolid = { solid: false };

  // =========================================================================
  // 1. LOWER FREEBORN CONCRETE PLAZA APRON, COLUMNS & BACKDROP SCREEN
  //    All colliders strictly inside lx in [-5.2..5.2], lz in [0.1..2.2]
  // =========================================================================

  // 1-2. Concrete plaza deck (socketed to lz = -1.30) & inlaid dark-aggregate broadcast bay pad
  kit.box(10.4, 0.08, 3.45, 0, 0.04, 0.425, m.concrete, noSolid);
  kit.box(4.6, 0.02, 1.98, 0, 0.09, 0.99, m.concreteDark, noSolid);

  // 3-6. Four mid-century tapered concrete/stucco canopy columns
  for (const cx of [-4.2, -1.4, 1.4, 4.2]) {
    kit.cyl(0.11, 0.15, 3.35, cx, 1.75, 1.78, m.stuccoTrim, { ...noSolid, segs: 12 });
    kit.collide(cx, 1.78, 0.32, 0.32, 3.4, { circleRadius: 0.16 });
  }

  // 7-10. Rear acoustic stucco screen behind outdoor DJ station + socketed return core
  kit.box(3.8, 2.9, 0.22, 0, 1.49, 0.28, m.stucco, noSolid);
  kit.box(3.8, 2.9, 1.50, 0, 1.49, -0.55, m.stucco, noSolid);
  kit.box(3.9, 0.12, 1.72, 0, 2.98, -0.44, m.darkMetal, noSolid);
  kit.collide(0, 0.28, 3.8, 0.26, 3.0);

  // =========================================================================
  // 2. 1961 ZIG-ZAG FOLDED-PLATE MODERNIST CANOPY & MARQUEE CHEEK WINGS
  // =========================================================================

  // 11-16. Full-height 1961 concrete marquee cheek wing walls (socketed to lz = -1.30, tying into 10.4m Freeborn)
  for (const sx of [-1, 1]) {
    const wx = sx * 4.85;
    kit.box(0.42, 10.02, 3.38, wx, 5.09, 0.39, m.concrete, noSolid);
    kit.box(0.46, 10.06, 0.10, wx, 5.11, 2.09, m.stuccoTrim, noSolid);
    kit.box(0.48, 0.28, 3.42, wx, 0.22, 0.39, m.concreteDark, noSolid);
    kit.collide(wx, 1.10, 0.44, 1.90, 10.0);
    // Longitudinal canopy ledger beam inside each cheek fin
    kit.box(0.16, 0.22, 3.38, sx * 4.56, 3.38, 0.39, m.stuccoTrim, noSolid);
  }

  // Six zig-zag folded-plate concrete/stucco canopy bays across lx [-4.5..4.5] extended back to lz = -1.30
  const bayWidth = 1.5;
  const halfBay = bayWidth * 0.5;
  const foldRise = 0.42;
  const plateSlope = Math.atan2(foldRise, halfBay);
  const plateSpan = Math.hypot(halfBay, foldRise) + 0.03;

  for (let i = 0; i < 6; i++) {
    const xStart = -4.5 + i * bayWidth;
    kit.box(plateSpan, 0.09, 3.38, xStart + 0.375, 3.66, 0.39, m.white, {
      ...noSolid,
      rz: plateSlope,
    });
    kit.box(plateSpan, 0.09, 3.38, xStart + 1.125, 3.66, 0.39, m.stuccoTrim, {
      ...noSolid,
      rz: -plateSlope,
    });
  }

  // Front canopy eaves tie beam, rear socketed marquee soffit slab & ledger beam
  kit.box(9.3, 0.14, 0.14, 0, 3.40, 2.02, m.stuccoTrim, noSolid);
  kit.box(9.4, 0.22, 1.58, 0, 3.36, -0.51, m.stuccoTrim, noSolid);
  kit.box(9.3, 0.08, 3.34, 0, 3.30, 0.37, m.concreteDark, noSolid);

  // =========================================================================
  // 2B. 2ND-STORY MID-CENTURY CONCRETE SUN-SCREEN & UPPER CORNICE RETURN
  //     Sits cleanly on Freeborn's 10.4m facade; right bay recesses around spinning KDVS dipole
  // =========================================================================

  // Upper 2nd-story cantilevered precast concrete cornice & parapet return (above 8.42m mast beacon)
  kit.box(10.30, 0.36, 3.46, 0, 9.76, 0.43, m.concrete, noSolid);
  kit.box(10.42, 0.18, 3.52, 0, 10.03, 0.46, m.stuccoTrim, noSolid);
  kit.box(10.48, 0.08, 3.56, 0, 10.16, 0.48, m.darkMetal, noSolid);

  // Warm backlit 2nd-story Freeborn clerestory behind left/center sun-screen & full-width spandrel returns
  kit.box(6.65, 4.10, 1.38, -1.32, 7.45, -0.61, m.stucco, noSolid);
  kit.box(6.30, 3.30, 0.08, -1.32, 7.45, 0.10, m.windowWarm, noSolid);
  kit.box(6.68, 0.22, 1.96, -1.32, 5.45, -0.32, m.concrete, noSolid);
  kit.box(6.68, 0.20, 1.96, -1.32, 7.45, -0.32, m.concrete, noSolid);
  kit.box(6.68, 0.22, 1.96, -1.32, 9.45, -0.32, m.concrete, noSolid);

  // Vertical mid-century brise-soleil concrete sun-screen blades (all socketed to lz = -1.30)
  for (const fx of [-4.2, -3.1, -2.0, -0.9, 0.2, 1.3, 1.95]) {
    kit.box(0.14, 4.22, 1.98, fx, 7.45, -0.31, m.stuccoTrim, noSolid);
  }

  // Right mast-bay spandrel returns below (y=5.45) and above (y=8.95) the y=7.55 dipole sweep
  kit.box(2.70, 1.50, 1.46, 3.30, 6.05, -0.57, m.stucco, noSolid);
  kit.box(2.70, 0.22, 1.85, 3.30, 5.45, -0.375, m.concrete, noSolid);
  kit.box(2.70, 1.25, 1.46, 3.30, 8.95, -0.57, m.stucco, noSolid);
  kit.box(2.70, 0.22, 1.85, 3.30, 8.55, -0.375, m.concrete, noSolid);

  // Main KDVS 90.3 FM architectural fascia sign
  kit.sign('KDVS 90.3 FM', 'LOWER FREEBORN • FREEFORM RADIO SINCE 1964', 4.4, 0.86, 0, 4.34, 2.02, {
    bg: '#16111c',
    fg: '#ff9524',
    subColor: '#f5efe6',
    border: '#ff3b30',
    emissive: true,
  });

  // =========================================================================
  // 3. CYLINDRICAL STUDENT-POSTER KIOSK RINGED WITH ZINE & CONCERT FLYERS
  // =========================================================================

  const kx = -3.15;
  const kz = 1.18;

  // 23-27. Concrete plinth, timber drum, steel collar, conical roof & brass finial
  kit.cyl(0.68, 0.74, 0.18, kx, 0.13, kz, m.concreteDark, { ...noSolid, segs: 16 });
  kit.cyl(0.56, 0.56, 2.15, kx, 1.30, kz, m.wood, { ...noSolid, segs: 18 });
  kit.cyl(0.60, 0.60, 0.12, kx, 2.38, kz, m.darkMetal, { ...noSolid, segs: 18 });
  kit.cone(0.78, 0.42, kx, 2.65, kz, m.terracotta, { ...noSolid, segs: 18 });
  kit.sphere(0.09, kx, 2.90, kz, m.goldMetal, { ...noSolid, segs: 10 });
  kit.collide(kx, kz, 1.48, 1.48, 2.8, { circleRadius: 0.74 });

  // 28-36. Nine colorful zine & campus concert flyers pinned around the cylinder
  /** @type {Array<{ angle: number, y: number, tilt: number, mat: import('./types.js').MaterialKey }>} */
  const flyers = [
    { angle: 0.15, y: 1.72, tilt: 0.06, mat: m.hotRed },
    { angle: 1.35, y: 1.66, tilt: -0.08, mat: m.gold },
    { angle: 2.60, y: 1.74, tilt: 0.05, mat: m.teal },
    { angle: 3.90, y: 1.68, tilt: -0.05, mat: m.neonMagenta },
    { angle: 5.15, y: 1.70, tilt: 0.07, mat: m.gold },
    { angle: 0.75, y: 1.04, tilt: -0.06, mat: m.teal },
    { angle: 2.00, y: 1.00, tilt: 0.08, mat: m.neonMagenta },
    { angle: 3.25, y: 1.06, tilt: -0.04, mat: m.hotRed },
    { angle: 4.55, y: 1.02, tilt: 0.05, mat: m.teal },
  ];

  for (const flyer of flyers) {
    const r = 0.57;
    kit.box(
      0.32,
      0.42,
      0.025,
      kx + Math.sin(flyer.angle) * r,
      flyer.y,
      kz + Math.cos(flyer.angle) * r,
      flyer.mat,
      { ...noSolid, ry: flyer.angle, rz: flyer.tilt },
    );
  }

  // =========================================================================
  // 4. STEEL LATTICE KDVS 90.3 FM BROADCAST ANTENNA MAST & "ON AIR" NEON BAR
  // =========================================================================

  const ax = 3.15;
  const az = 0.95;

  // 37-38. Reinforced base pad & transmitter cabinet
  kit.box(1.36, 0.28, 1.24, ax, 0.22, az, m.concreteDark, noSolid);
  kit.box(0.78, 0.86, 0.56, ax, 0.79, az, m.darkMetal, noSolid);
  kit.collide(ax, az, 1.36, 1.24, 8.5);

  // 39-42. Four steel lattice corner legs rising above the folded-plate canopy
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      kit.cyl(0.055, 0.065, 4.35, ax + sx * 0.34, 2.54, az + sz * 0.34, m.steel, {
        ...noSolid,
        segs: 8,
      });
    }
  }

  // 43-46. Steel lattice crossbars & diagonal X-bracing
  kit.box(0.76, 0.06, 0.06, ax, 2.05, az + 0.34, m.steel, noSolid);
  kit.box(0.76, 0.06, 0.06, ax, 4.42, az + 0.34, m.steel, noSolid);
  kit.box(0.84, 0.045, 0.045, ax, 2.85, az + 0.34, m.steel, { ...noSolid, rz: 0.68 });
  kit.box(0.84, 0.045, 0.045, ax, 3.65, az + 0.34, m.steel, { ...noSolid, rz: -0.68 });

  // 47-48. Upper tapered mast spire & pulsing broadcast beacon bulb
  kit.cyl(0.05, 0.10, 3.9, ax, 6.40, az, m.steel, { ...noSolid, segs: 10 });
  const beaconBulb = kit.sphere(0.12, ax, 8.42, az, m.neonRed, {
    ...noSolid,
    segs: 10,
    dynamic: true,
  });

  // 49-53. Spinning dipole antenna array mounted on upper mast (dynamic)
  const dipoleY = 7.55;
  const dipoleHalfSpan = 0.92;
  const dipoleHub = kit.cyl(0.11, 0.11, 0.18, ax, dipoleY, az, m.darkMetal, {
    ...noSolid,
    dynamic: true,
    segs: 12,
  });
  const dipoleBar = kit.box(1.90, 0.05, 0.05, ax, dipoleY, az, m.goldMetal, {
    ...noSolid,
    dynamic: true,
  });
  const dipoleReflector = kit.box(0.05, 0.05, 1.15, ax, dipoleY, az, m.steel, {
    ...noSolid,
    dynamic: true,
  });
  const dipoleLeft = kit.cyl(0.032, 0.032, 0.92, ax - dipoleHalfSpan, dipoleY, az, m.steel, {
    ...noSolid,
    dynamic: true,
    segs: 8,
  });
  const dipoleRight = kit.cyl(0.032, 0.032, 0.92, ax + dipoleHalfSpan, dipoleY, az, m.steel, {
    ...noSolid,
    dynamic: true,
    segs: 8,
  });

  // 54-55. Glowing "ON AIR" neon bar & mast-mounted ON AIR plaque
  kit.box(1.24, 0.14, 0.10, ax, 4.58, az + 0.38, m.darkMetal, noSolid);
  const onAirBar = kit.box(1.16, 0.08, 0.08, ax, 4.58, az + 0.44, m.neonRed, {
    ...noSolid,
    dynamic: true,
  });
  kit.sign('ON AIR', 'LIVE 90.3 FM', 1.18, 0.36, ax, 4.86, az + 0.42, {
    bg: '#290608',
    fg: '#ff453a',
    subColor: '#ffd2cc',
    border: '#ff3b30',
    emissive: true,
  });

  // =========================================================================
  // 5. OUTDOOR DJ TURNTABLE PEDESTAL & CRATE OF VINYL RECORDS
  // =========================================================================

  // 56-59. Broadcast pedestal, kickplate, brushed-steel deck & turntable chassis
  kit.box(1.65, 0.96, 0.82, 0, 0.52, 1.18, m.wood, noSolid);
  kit.box(1.56, 0.12, 0.74, 0, 0.10, 1.18, m.darkMetal, noSolid);
  kit.box(1.72, 0.07, 0.88, 0, 1.03, 1.18, m.steel, noSolid);
  kit.box(0.64, 0.08, 0.54, -0.32, 1.10, 1.18, m.darkMetal, noSolid);

  // 60-62. Spinning turntable platter, vinyl LP record & gold center label
  const platter = kit.cyl(0.21, 0.21, 0.03, -0.32, 1.155, 1.18, m.steel, {
    ...noSolid,
    dynamic: true,
    segs: 18,
  });
  const vinylRecord = kit.cyl(0.19, 0.19, 0.015, -0.32, 1.178, 1.18, m.espresso, {
    ...noSolid,
    dynamic: true,
    segs: 18,
  });
  const vinylLabel = kit.cyl(0.065, 0.065, 0.018, -0.32, 1.182, 1.18, m.gold, {
    ...noSolid,
    dynamic: true,
    segs: 12,
  });

  // 63-67. Tonearm, broadcast mixer, VU strip & studio condenser microphone
  kit.box(0.04, 0.04, 0.24, -0.10, 1.18, 1.10, m.goldMetal, { ...noSolid, ry: 0.35 });
  kit.box(0.54, 0.10, 0.48, 0.42, 1.11, 1.18, m.darkMetal, noSolid);
  kit.box(0.42, 0.03, 0.08, 0.42, 1.17, 1.32, m.neonGold, noSolid);
  kit.cyl(0.025, 0.03, 0.48, 0.14, 1.30, 0.96, m.steel, { ...noSolid, segs: 8 });
  kit.sphere(0.065, 0.14, 1.56, 1.04, m.goldMetal, { ...noSolid, segs: 10 });

  // 68-73. Wooden vinyl crate beside pedestal with four colorful LP sleeves
  kit.box(0.58, 0.34, 0.48, 1.32, 0.25, 1.24, m.woodLight, noSolid);
  kit.box(0.62, 0.07, 0.52, 1.32, 0.40, 1.24, m.espresso, noSolid);

  /** @type {import('./types.js').MaterialKey[]} */
  const sleeveMats = [m.hotRed, m.teal, m.gold, m.neonMagenta];
  for (let i = 0; i < sleeveMats.length; i++) {
    kit.box(0.44, 0.42, 0.03, 1.32, 0.44, 1.10 + i * 0.09, sleeveMats[i], {
      ...noSolid,
      rx: -0.18 + i * 0.08,
    });
  }

  // Single combined collider covering pedestal + vinyl crate
  kit.collide(0.39, 1.20, 2.50, 0.90, 1.35);

  // Warm broadcast plaza wash light
  kit.light(0xff9d42, 1.45, 16, 0, 3.2, 1.65);

  // =========================================================================
  // 6. INTERACTION & LIVE RADIO BROADCAST ANIMATION
  // =========================================================================

  kit.interact({
    id: 'KDVS_SPIN_VINYL',
    lx: 0,
    ly: 0,
    lz: 3.1,
    radius: 3.2,
    holdDurationMs: 0,
    cooldownMs: 5000,
    label: 'Press E · Spin Freeform Vinyl on KDVS 90.3 FM',
    effect: 'BELL',
    title: 'KDVS 90.3 FM Live Broadcast',
    subtitle: 'Student-Run Freeform Radio • Lower Freeborn',
    toast: 'Broadcasting live college rock & Aggie jams across Yolo County!',
    tone: 'orange',
  });

  let dipoleAngle = 0;
  let vinylAngle = 0;

  kit.animate((s) => {
    const dt = Math.min(Math.max(s.dt, 0), 0.1);
    const boost = Math.max(0, Number(s.activeBoost) || 0);

    dipoleAngle += dt * (0.95 + boost * 4.2);
    vinylAngle -= dt * (1.85 + boost * 6.5);

    const cosD = Math.cos(dipoleAngle);
    const sinD = Math.sin(dipoleAngle);

    dipoleHub.setRot(0, dipoleAngle, 0);
    dipoleBar.setRot(0, dipoleAngle, 0);
    dipoleReflector.setRot(0, dipoleAngle, 0);

    dipoleLeft.setPos(ax - dipoleHalfSpan * cosD, dipoleY, az + dipoleHalfSpan * sinD);
    dipoleLeft.setRot(0, dipoleAngle, 0);
    dipoleRight.setPos(ax + dipoleHalfSpan * cosD, dipoleY, az - dipoleHalfSpan * sinD);
    dipoleRight.setRot(0, dipoleAngle, 0);

    platter.setRot(0, vinylAngle, 0);
    vinylRecord.setRot(0, vinylAngle, 0);
    vinylLabel.setRot(0, vinylAngle, 0);

    const pulse = 1 + 0.08 * Math.sin(s.time * (3.2 + boost * 8.0)) + boost * 0.14;
    onAirBar.setScale(1, pulse, pulse);
    beaconBulb.setScale(pulse, pulse, pulse);
  });
}
