/**
 * B41: Roy Bainer Hall Engineering & Wind-Tunnel Court (UC Davis).
 * 16.4m brutalist precast concrete colonnade, glazed MAE laboratory wing,
 * 2nd-story louvered precast mechanical spandrel & concrete fin assembly,
 * industrial steel-truss engineering portico canopy, miniature stainless-steel
 * supersonic wind-tunnel cowling with spinning turbine fan blades, meshing
 * bronze-and-steel CNC planetary gear monument, and Formula SAE / Solar Car
 * telemetry display kiosk.
 *
 * Pure BuildingKit module — zero runtime `import` statements.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B41_BAINER_ENGINEERING',
  slug: 'b41_bainer_engineering',
  name: 'Roy Bainer Hall Engineering & Wind-Tunnel Court',
  district: 'ENGINEERING',
  campusId: 618,
  origin: Object.freeze({ x: -334.71, z: 522.98, yaw: -1.3513 }),
  detailRadius: 170,
  architecturalStyle: 'Brutalist Precast Concrete, Louvered Spandrel & Brushed-Steel Engineering Portico',
  references: Object.freeze([
    'https://engineering.ucdavis.edu/',
    'https://mae.ucdavis.edu/',
  ]),
});

/** @param {import('./types.js').BuildingKit} kit */
export function build(kit) {
  const m = kit.mats;
  const noSolid = { solid: false };

  // =========================================================================
  // 1. PLAZA APRON, END RETURN WALLS & GLAZED MAE LAB CURTAIN WALL (16.4m WIDE)
  //    Socketed back to lz = -1.4m (solid: false); all front colliders strictly
  //    inside lx in [-8.2 .. 8.2], lz in [0.15 .. 2.6]
  // =========================================================================

  // Precast concrete plaza apron, approach curb & gallery walkway inlays
  kit.box(16.4, 0.12, 3.9, 0, 0.06, 0.55, m.concrete, noSolid);
  kit.box(16.4, 0.06, 0.24, 0, 0.03, 2.58, m.concreteDark, noSolid);
  kit.box(15.2, 0.025, 0.9, 0, 0.1325, 0.72, m.concreteDark, noSolid);
  kit.box(4.4, 0.03, 1.95, 0, 0.135, 1.48, m.concreteDark, noSolid);
  for (const sx of [-1, 1]) {
    kit.box(0.08, 0.035, 1.95, sx * 2.2, 0.1375, 1.48, m.steel, noSolid);
  }

  // Solid rear backup core behind curtain wall, socketed to lz = -1.4m
  kit.box(15.4, 4.48, 1.64, 0, 2.36, -0.58, m.concreteDark, noSolid);

  // Brutalist precast end return walls (lx in [±7.68..±8.20], socketed to lz = -1.4m)
  for (const sx of [-1, 1]) {
    kit.box(0.5, 4.48, 2.46, sx * 7.95, 2.36, -0.17, m.concrete, noSolid);
    kit.box(0.52, 0.36, 2.52, sx * 7.94, 0.3, -0.16, m.concreteDark, noSolid);
    kit.box(0.52, 0.14, 2.48, sx * 7.94, 2.48, -0.16, m.concreteDark, noSolid);
    // Front-only collider (lz in [0.15 .. 1.09])
    kit.collide(sx * 7.95, 0.62, 0.5, 0.94, 4.6);
  }

  // Illuminated MAE laboratory curtain wall, transoms, mullions & center double doors
  kit.box(15.3, 3.7, 0.1, 0, 2.0, 0.28, m.windowWarm, noSolid);
  kit.box(15.3, 3.55, 0.06, 0, 1.96, 0.35, m.glass, noSolid);
  for (const ty of [0.28, 1.38, 2.52, 3.68]) {
    kit.box(15.36, 0.1, 0.12, 0, ty, 0.38, m.darkMetal, noSolid);
  }
  for (const mx of [-7.65, -6.6, -5.55, -4.0, -2.4, -1.35, 0, 1.35, 2.4, 4.0, 5.55, 6.6, 7.65]) {
    kit.box(0.11, 3.66, 0.13, mx, 1.98, 0.38, m.darkMetal, noSolid);
  }
  // Central double lab doors, steel push bars & cyan doorway transom
  for (const sx of [-1, 1]) {
    kit.box(1.18, 0.06, 0.06, sx * 0.68, 1.15, 0.43, m.steel, noSolid);
  }
  kit.box(2.5, 0.06, 0.06, 0, 2.6, 0.41, m.neonCyan, noSolid);
  // Rear curtain-wall front collider (lz in [0.15 .. 0.49])
  kit.collide(0, 0.32, 15.4, 0.34, 8.4);

  // Brutalist precast concrete colonnade piers across 16.4m bay
  for (const px of [-7.88, -5.55, -2.4, 2.4, 5.55, 7.88]) {
    const isOuter = Math.abs(px) > 7;
    const pz = isOuter ? 0.86 : 0.82;
    const pw = isOuter ? 0.58 : 0.56;
    const pd = isOuter ? 0.64 : 0.62;
    kit.box(pw, 3.84, pd, px, 2.04, pz, m.concrete, noSolid);
    kit.box(pw + 0.06, 0.34, pd + 0.1, px, 0.29, pz, m.concreteDark, noSolid);
    kit.box(pw + 0.04, 0.12, pd + 0.06, px, 3.92, pz, m.steel, noSolid);
    kit.collide(px, pz, pw + 0.06, pd + 0.1, 4.2);
  }

  // Precast concrete colonnade entablature beam, soffit reveal & belt trim (socketed to lz = -1.4m)
  kit.box(16.4, 0.66, 2.64, 0, 4.3, -0.08, m.concrete, noSolid);
  kit.box(16.24, 0.14, 2.5, 0, 3.9, -0.15, m.concreteDark, noSolid);
  kit.box(16.4, 0.1, 2.7, 0, 4.65, -0.05, m.steel, noSolid);

  // =========================================================================
  // 2. 2ND-STORY LOUVERED PRECAST MECHANICAL SPANDREL & FIN ASSEMBLY (y = 4.6..8.4m)
  // =========================================================================

  // Solid 2nd-story precast mechanical backup core & lower spandrel sill (socketed to lz = -1.4m)
  kit.box(15.4, 3.3, 2.12, 0, 6.35, -0.34, m.concreteDark, noSolid);
  kit.box(16.4, 0.36, 2.76, 0, 4.83, -0.02, m.concrete, noSolid);

  // 2nd-story end spandrel cheek walls tying flush into Bainer Hall's 14m facade (lz = -1.4..1.38)
  for (const sx of [-1, 1]) {
    kit.box(0.5, 3.7, 2.78, sx * 7.95, 6.55, -0.01, m.concrete, noSolid);
    kit.box(0.52, 0.14, 2.8, sx * 7.94, 6.45, -0.01, m.concreteDark, noSolid);
  }

  // 2nd-story glazed MAE clerestory ribbon & horizontal sun-breaker louvers
  kit.box(10.3, 2.16, 0.1, 0, 6.15, 0.74, m.windowWarm, noSolid);
  kit.box(10.3, 2.1, 0.06, 0, 6.15, 0.8, m.glass, noSolid);
  for (const my of [5.08, 6.15, 7.22]) {
    kit.box(10.36, 0.09, 0.12, 0, my, 0.83, m.darkMetal, noSolid);
  }
  for (const [bx, bw] of [
    [-3.975, 2.7],
    [0, 4.35],
    [3.975, 2.7],
  ]) {
    for (const ly of [5.35, 5.85, 6.35, 6.85, 7.35]) {
      kit.box(bw, 0.07, 0.34, bx, ly, 1.06, m.steel, { ...noSolid, rx: 0.3 });
    }
  }

  // Flanking mechanical intake louver plenums (lx = ±6.62)
  for (const sx of [-1, 1]) {
    const lx = sx * 6.62;
    kit.box(2.08, 2.75, 0.24, lx, 6.22, 0.8, m.darkMetal, noSolid);
    for (let i = 0; i < 8; i++) {
      kit.box(1.98, 0.06, 0.28, lx, 5.05 + i * 0.34, 0.96, m.steel, { ...noSolid, rx: 0.38 });
    }
    kit.box(1.4, 0.05, 0.06, lx, 7.66, 0.94, m.neonCyan, noSolid);
  }

  // Deep primary precast concrete fins aligned with colonnade piers (socketed to lz = -1.4m)
  for (const fx of [-5.55, -2.4, 2.4, 5.55]) {
    kit.box(0.46, 3.65, 2.76, fx, 6.475, -0.02, m.concrete, noSolid);
    kit.box(0.32, 3.55, 0.14, fx, 6.48, 1.4, m.concreteDark, noSolid);
  }

  // Secondary intermediate precast concrete vertical fins
  for (const fx of [-6.62, -4.48, -3.48, -1.2, 0, 1.2, 3.48, 4.48, 6.62]) {
    kit.box(0.2, 3.16, 0.84, fx, 6.25, 0.94, m.concrete, noSolid);
  }

  // Upper precast crown spandrel beam, soffit reveal & brushed-steel coping cap (top at y = 8.40m)
  kit.box(16.4, 0.54, 2.82, 0, 8.05, 0.01, m.concrete, noSolid);
  kit.box(15.4, 0.14, 0.58, 0, 7.72, 1.12, m.concreteDark, noSolid);
  kit.box(16.4, 0.08, 2.88, 0, 8.36, 0.04, m.steel, noSolid);

  // =========================================================================
  // 3. INDUSTRIAL STEEL-TRUSS ENGINEERING PORTICO CANOPY & MARQUEE SIGN
  // =========================================================================

  // Four front dark-metal tubular portico columns (leaving central triple-bay open)
  for (const cx of [-7.8, -5.55, 5.55, 7.8]) {
    kit.cyl(0.13, 0.15, 3.62, cx, 1.93, 2.18, m.darkMetal, { ...noSolid, segs: 14 });
    kit.box(0.42, 0.12, 0.42, cx, 0.18, 2.18, m.steel, noSolid);
    kit.collide(cx, 2.18, 0.42, 0.42, 3.8, { circleRadius: 0.22 });
  }

  // Steel-truss longitudinal chords, socketed transverse rafters, roof deck & drip fascia
  kit.box(16.1, 0.12, 0.16, 0, 3.74, 2.18, m.steel, noSolid);
  kit.box(16.1, 0.14, 0.18, 0, 4.38, 2.18, m.darkMetal, noSolid);
  for (const rx of [-7.8, -5.55, -2.4, 2.4, 5.55, 7.8]) {
    kit.box(0.14, 0.14, 3.64, rx, 3.82, 0.42, m.steel, noSolid);
    kit.box(0.14, 0.12, 3.64, rx, 4.38, 0.42, m.darkMetal, noSolid);
  }
  kit.box(16.16, 0.08, 3.68, 0, 4.46, 0.44, m.darkMetal, noSolid);
  kit.box(16.22, 0.1, 0.08, 0, 4.48, 2.3, m.steel, noSolid);

  // Diagonal steel-truss web struts along front canopy beam
  const webStruts = [
    [-7.3, 0.62],
    [-6.15, -0.62],
    [-4.95, 0.62],
    [-3.95, -0.62],
    [-3.0, 0.62],
    [-2.55, -0.62],
    [2.55, 0.62],
    [3.0, -0.62],
    [3.95, 0.62],
    [4.95, -0.62],
    [6.15, 0.62],
    [7.3, -0.62],
  ];
  for (const [wx, tilt] of webStruts) {
    kit.box(0.08, 0.74, 0.08, wx, 4.06, 2.18, m.steel, { ...noSolid, rz: tilt });
  }

  // Sign backing plate & Bainer Hall architectural sign
  kit.box(4.8, 0.92, 0.12, 0, 4.06, 2.24, m.darkMetal, noSolid);
  kit.sign('BAINER HALL', 'COLLEGE OF ENGINEERING • MAE LABS', 4.6, 0.82, 0, 4.06, 2.32, {
    bg: '#0c1624',
    fg: '#ffd25a',
    subColor: '#72ecff',
    border: '#9fb4c8',
    emissive: true,
  });

  // =========================================================================
  // 4. SUPERSONIC WIND-TUNNEL COWLING & SPINNING TURBINE FAN BLADES
  // =========================================================================

  const wtY = 1.36;
  const wtHubZ = 1.9;

  // Wind-tunnel plinth & twin dark-metal support stanchions
  kit.box(1.46, 0.16, 1.12, 0, 0.18, 1.35, m.concreteDark, noSolid);
  for (const sx of [-1, 1]) {
    kit.box(0.22, 0.92, 0.86, sx * 0.52, 0.56, 1.35, m.darkMetal, noSolid);
  }

  // Stainless-steel supersonic cowling, intake bellmouth, Mach-1 cyan ring, nozzle & spinner cone
  kit.cyl(0.62, 0.68, 1.08, 0, wtY, 1.3, m.steel, { ...noSolid, rx: Math.PI / 2, segs: 24 });
  kit.cyl(0.72, 0.62, 0.28, 0, wtY, 1.9, m.steel, { ...noSolid, rx: Math.PI / 2, segs: 24 });
  kit.cyl(0.54, 0.54, 0.22, 0, wtY, 1.94, m.darkMetal, { ...noSolid, rx: Math.PI / 2, segs: 24 });
  kit.ring(0.56, 0.64, 0, wtY, 2.05, m.neonCyan, { ...noSolid, segs: 28 });
  kit.cyl(0.46, 0.62, 0.34, 0, wtY, 0.68, m.darkMetal, { ...noSolid, rx: Math.PI / 2, segs: 20 });
  kit.cone(0.16, 0.32, 0, wtY, 1.98, m.goldMetal, { ...noSolid, rx: Math.PI / 2, segs: 16 });

  // Six dynamic spinning turbine fan blades inside the wind-tunnel intake
  const fanBladeCount = 6;
  const fanRadiusMid = 0.3;
  /** @type {import('./types.js').MeshHandle[]} */
  const fanBlades = [];
  for (let i = 0; i < fanBladeCount; i++) {
    const a = (i * Math.PI * 2) / fanBladeCount;
    fanBlades.push(
      kit.box(0.09, 0.44, 0.028, -Math.sin(a) * fanRadiusMid, wtY + Math.cos(a) * fanRadiusMid, wtHubZ, m.steel, {
        dynamic: true,
        rz: a,
        solid: false,
      }),
    );
  }

  // =========================================================================
  // 5. MESHING BRONZE-AND-STEEL CNC PLANETARY GEAR MONUMENT (LEFT BAY)
  // =========================================================================

  const gx = -3.98;
  const gy = 1.82;
  const gz = 1.56;

  // Monument plinth, dark-metal pedestal, bronze plaque & central steel spindle
  kit.box(1.24, 0.22, 0.88, gx, 0.21, gz, m.concreteDark, noSolid);
  kit.box(0.78, 0.72, 0.56, gx, 0.68, gz, m.darkMetal, noSolid);
  kit.box(0.56, 0.16, 0.06, gx, 0.68, gz + 0.3, m.bronze, noSolid);
  kit.cyl(0.1, 0.1, 0.42, gx, gy, gz, m.steel, { ...noSolid, rx: Math.PI / 2, segs: 14 });

  // Outer dynamic bronze gear ring
  const outerGearRing = kit.ring(0.62, 0.78, gx, gy, gz + 0.02, m.bronze, {
    dynamic: true,
    segs: 28,
    solid: false,
  });

  // Four outer bronze gear teeth lugs so clockwise spin reads clearly
  const outerToothCount = 4;
  const outerToothR = 0.8;
  /** @type {import('./types.js').MeshHandle[]} */
  const outerTeeth = [];
  for (let i = 0; i < outerToothCount; i++) {
    const a = (i * Math.PI * 2) / outerToothCount;
    outerTeeth.push(
      kit.box(0.12, 0.14, 0.08, gx - Math.sin(a) * outerToothR, gy + Math.cos(a) * outerToothR, gz + 0.02, m.bronze, {
        dynamic: true,
        rz: a,
        solid: false,
      }),
    );
  }

  // Counter-rotating inner dynamic steel gear ring
  const innerGearRing = kit.ring(0.28, 0.44, gx, gy, gz + 0.06, m.steel, {
    dynamic: true,
    segs: 24,
    solid: false,
  });

  // Three meshing gold-metal planetary gears orbiting between inner & outer rings
  const planetCount = 3;
  const planetOrbitR = 0.52;
  /** @type {import('./types.js').MeshHandle[]} */
  const planetGears = [];
  for (let i = 0; i < planetCount; i++) {
    const a = (i * Math.PI * 2) / planetCount;
    planetGears.push(
      kit.cyl(0.085, 0.085, 0.1, gx - Math.sin(a) * planetOrbitR, gy + Math.cos(a) * planetOrbitR, gz + 0.04, m.goldMetal, {
        dynamic: true,
        rx: Math.PI / 2,
        segs: 12,
        solid: false,
      }),
    );
  }

  // =========================================================================
  // 6. FORMULA SAE / SOLAR CAR TELEMETRY DISPLAY KIOSK (RIGHT BAY)
  // =========================================================================

  const kx = 3.98;
  const kz = 1.56;

  // Kiosk plinth, dark-metal cabinet, steel visor, FSAE header, neonCyan display & solar wing
  kit.box(1.2, 0.18, 0.82, kx, 0.19, kz, m.concreteDark, noSolid);
  kit.box(0.98, 1.32, 0.52, kx, 0.94, kz - 0.02, m.darkMetal, noSolid);
  kit.box(1.1, 0.12, 0.64, kx, 1.66, kz, m.steel, noSolid);
  kit.box(0.94, 0.2, 0.08, kx, 1.46, kz + 0.24, m.navy, noSolid);
  kit.box(0.82, 0.58, 0.06, kx, 1.04, kz + 0.25, m.neonCyan, noSolid);
  kit.box(0.88, 0.64, 0.04, kx, 1.04, kz + 0.28, m.glass, noSolid);
  kit.box(0.7, 0.08, 0.05, kx, 0.62, kz + 0.25, m.neonGold, noSolid);
  kit.box(1.18, 0.05, 0.72, kx, 1.78, kz - 0.04, m.navy, { ...noSolid, rx: 0.24 });

  // =========================================================================
  // 7. ARCHITECTURAL LIGHTING, EXHIBIT COLLIDERS & WIND-TUNNEL INTERACTION
  // =========================================================================

  kit.light(0x66e8ff, 1.6, 18, 0, 3.3, 2.05);

  // Supersonic wind-tunnel plinth & cowling collider (lx in [-0.76..0.76], lz in [0.69..2.07])
  kit.collide(0, 1.38, 1.52, 1.38, 2.1);
  // Planetary gear monument plinth collider (lx in [-4.60..-3.36], lz in [1.12..2.00])
  kit.collide(gx, gz, 1.24, 0.88, 2.6);
  // Telemetry kiosk collider (lx in [3.38..4.58], lz in [1.15..1.97])
  kit.collide(kx, kz, 1.2, 0.82, 1.9);

  kit.interact({
    id: 'BAINER_WIND_TUNNEL',
    lx: 0,
    ly: 0,
    lz: 3.1,
    radius: 3.2,
    holdDurationMs: 800,
    cooldownMs: 6500,
    label: 'Hold E · Spool Up Aerospace Wind-Tunnel Boost',
    effect: 'SPEED_SURGE',
    title: 'Bainer Mach-1 Slipstream',
    subtitle: 'Mechanical & Aerospace Engineering Lab',
    toast: 'Wind-tunnel turbine spooled! Aero slipstream boost active!',
    tone: 'cyan',
    surgeSpeed: 15,
    surgeSeconds: 9,
  });

  // =========================================================================
  // 8. KINETIC ANIMATION (SUPERSONIC TURBINE & OPPOSITE-SPINNING CNC GEARS)
  // =========================================================================

  let fanPhase = 0;
  let outerGearPhase = 0;
  let innerGearPhase = 0;

  kit.animate((s) => {
    const dt = Math.min(Math.max(Number(s.dt) || 0, 0), 0.1);
    const boost = Math.max(0, Number(s.activeBoost) || 0);

    // Turbine fan accelerates sharply during Mach-1 slipstream boost
    fanPhase += dt * (2.6 + boost * 16.0);
    for (let i = 0; i < fanBladeCount; i++) {
      const a = fanPhase + (i * Math.PI * 2) / fanBladeCount;
      fanBlades[i].setPos(-Math.sin(a) * fanRadiusMid, wtY + Math.cos(a) * fanRadiusMid, wtHubZ);
      fanBlades[i].setRot(0, 0, a);
    }

    // Opposite-spinning CNC planetary gear rings & orbiting gold satellites
    outerGearPhase += dt * (0.55 + boost * 2.4);
    innerGearPhase -= dt * (0.95 + boost * 4.2);

    outerGearRing.setRot(0, 0, outerGearPhase);
    for (let i = 0; i < outerToothCount; i++) {
      const a = outerGearPhase + (i * Math.PI * 2) / outerToothCount;
      outerTeeth[i].setPos(gx - Math.sin(a) * outerToothR, gy + Math.cos(a) * outerToothR, gz + 0.02);
      outerTeeth[i].setRot(0, 0, a);
    }

    innerGearRing.setRot(0, 0, innerGearPhase);

    const carrierAngle = (outerGearPhase + innerGearPhase) * 0.5;
    for (let i = 0; i < planetCount; i++) {
      const a = carrierAngle + (i * Math.PI * 2) / planetCount;
      planetGears[i].setPos(gx - Math.sin(a) * planetOrbitR, gy + Math.cos(a) * planetOrbitR, gz + 0.04);
      planetGears[i].setRot(Math.PI / 2, -a * 2.0, 0);
    }
  });
}
