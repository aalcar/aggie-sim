/**
 * Kemper Hall & College of Engineering Robotics Plaza (B25)
 * Postmodern Concrete Frame & High-Tech Cleanroom Engineering.
 * Pure BuildingKit module — zero `'three'` imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B25_KEMPER_HALL',
  slug: 'b25_kemper_hall',
  name: 'Kemper Hall & College of Engineering Robotics Plaza',
  district: 'SILO_ENGINEERING',
  campusId: 1063,
  origin: Object.freeze({ x: -434.32, z: 519.61, yaw: -2.9168 }),
  detailRadius: 260,
  architecturalStyle: 'Postmodern Concrete Frame & High-Tech Cleanroom Engineering',
  references: Object.freeze([
    'https://ece.ucdavis.edu/',
    'https://localwiki.org/davis/Kemper_Hall',
    'https://campusmap.ucdavis.edu/',
  ]),
});

/**
 * Builds Kemper Hall's postmodern concrete portal, cleanroom stainless louver
 * bays, 48V inductive E-Bike Supercharger plaza pad with cyan busbar conduits,
 * and kinetic 6-DOF robotics & dual-axis gyroscope sculpture.
 *
 * @param {import('./types.js').BuildingKit} kit
 */
export function build(kit) {
  const m = kit.mats;

  // -------------------------------------------------------------------------
  // 1. Concrete Plaza Apron, Postmodern Portal Frame & Cleanroom Airlock
  //    Front colliders stay strictly at lz > 0; rear socket returns extend
  //    to lz = -1.2m ({ solid: false }) for zero side/back daylight gaps.
  // -------------------------------------------------------------------------

  // 1-2. Walkable concrete plaza apron & raised lab threshold (socketed to lz = -1.2)
  kit.box(12.8, 0.12, 3.67, 0, 0.06, 0.635, m.concrete, { solid: false });
  kit.box(5.6, 0.06, 2.74, 0, 0.15, 0.17, m.concreteDark, { solid: false });

  // Recessed full-height structural backing wall & flank glazing returns (lz = -1.2 .. 0.40)
  kit.box(12.2, 4.55, 1.42, 0, 2.34, -0.49, m.concreteDark, { solid: false });
  kit.box(4.92, 0.56, 0.28, 0, 3.98, 0.34, m.darkMetal, { solid: false });

  // 3-6. Postmodern concrete outer portal wing walls, dark inner fin piers & mullions
  for (const sx of [-1, 1]) {
    kit.box(1.10, 4.65, 2.75, sx * 5.65, 2.325, 0.175, m.concrete, { solid: false });
    kit.box(0.08, 4.65, 2.70, sx * 6.22, 2.325, 0.15, m.concreteDark, { solid: false });
    kit.box(1.18, 0.22, 2.78, sx * 5.65, 0.11, 0.19, m.concreteDark, { solid: false });
    kit.collide(sx * 5.65, 0.90, 1.10, 1.30, 4.8);

    kit.box(0.46, 4.40, 2.66, sx * 2.85, 2.20, 0.13, m.concreteDark, { solid: false });
    kit.collide(sx * 2.85, 1.10, 0.46, 0.72, 4.8);

    // Flank bay backing wall, transom spandrel & vertical seam mullions
    kit.box(2.04, 4.10, 1.60, sx * 4.10, 2.15, -0.40, m.concreteDark, { solid: false });
    kit.box(1.98, 0.54, 0.26, sx * 4.10, 3.96, 0.44, m.darkMetal, { solid: false });
    kit.box(0.24, 4.05, 0.44, sx * 2.52, 2.15, 0.36, m.darkMetal, { solid: false });
    kit.box(0.14, 4.05, 0.44, sx * 3.12, 2.15, 0.38, m.darkMetal, { solid: false });
    kit.box(0.14, 4.05, 0.44, sx * 5.06, 2.15, 0.38, m.darkMetal, { solid: false });
  }

  // 7-9. Underside soffit deck, concrete portal entablature, steel cornice & sign backing
  kit.box(12.2, 0.10, 3.30, 0, 4.21, 0.45, m.concreteDark, { solid: false });
  kit.box(12.6, 0.62, 3.35, 0, 4.55, 0.475, m.concrete, { solid: false });
  kit.box(12.7, 0.16, 3.44, 0, 4.94, 0.52, m.darkMetal, { solid: false });
  kit.box(5.88, 1.02, 0.20, 0, 4.20, 2.10, m.darkMetal, { solid: false });

  // 10-16. Illuminated robotics lobby, glazed cleanroom airlock & bay windows
  kit.box(4.80, 3.60, 0.14, 0, 1.95, 0.25, m.windowWarm, { solid: false });
  kit.box(4.80, 2.85, 0.08, 0, 1.58, 0.36, m.glass, { solid: false });
  kit.box(4.92, 0.18, 0.28, 0, 3.12, 0.42, m.steel, { solid: false });
  kit.box(0.10, 2.95, 0.16, -0.05, 1.62, 0.42, m.darkMetal, { solid: false });
  kit.box(1.90, 3.55, 0.12, -4.10, 1.95, 0.45, m.windowWarm, { solid: false });
  kit.box(1.90, 3.55, 0.12, 4.10, 1.95, 0.45, m.windowWarm, { solid: false });
  kit.box(2.80, 0.06, 0.08, 0, 3.45, 0.44, m.neonCyan, { solid: false });

  // 17-24. Cleanroom stainless-steel sun-breaker louver bays (4 per flank) & cheek tie-in rails
  for (const sx of [-1, 1]) {
    kit.box(0.08, 2.30, 0.62, sx * 3.11, 2.45, 0.63, m.darkMetal, { solid: false });
    kit.box(0.08, 2.30, 0.62, sx * 5.09, 2.45, 0.63, m.darkMetal, { solid: false });
    for (const ly of [1.55, 2.15, 2.75, 3.35]) {
      kit.box(2.02, 0.08, 0.34, sx * 4.10, ly, 0.72, m.steel, {
        rx: 0.28,
        solid: false,
      });
    }
  }

  // Upper cleanroom louver penthouse & structural truss tie-ins (lz = -1.2 .. 1.35, clear of gyro)
  kit.box(11.4, 1.44, 1.40, 0, 5.74, -0.50, m.concreteDark, { solid: false });
  kit.box(11.6, 0.14, 1.48, 0, 6.53, -0.46, m.darkMetal, { solid: false });
  for (const ly of [5.35, 5.75, 6.15]) {
    kit.box(10.8, 0.08, 0.18, 0, ly, 0.18, m.steel, { rx: 0.25, solid: false });
  }
  for (const sx of [-1, 1]) {
    kit.box(0.20, 0.20, 2.55, sx * 2.40, 5.56, 0.075, m.steel, { solid: false });
    kit.box(0.20, 0.62, 0.20, sx * 2.40, 5.25, 1.24, m.darkMetal, { solid: false });
    kit.box(0.22, 0.22, 2.55, sx * 4.50, 5.66, 0.075, m.steel, { solid: false });
    kit.box(0.22, 0.72, 0.22, sx * 4.50, 5.30, 1.24, m.darkMetal, { solid: false });
  }

  // -------------------------------------------------------------------------
  // 2. High-Voltage E-Bike Inductive Supercharger Pad & Cyan Busbar Conduits
  // -------------------------------------------------------------------------

  // 25-27. Inductive Supercharger plaza pad, glowing cyan coil ring & core disc
  kit.box(2.70, 0.08, 1.06, 0, 0.12, 1.92, m.concreteDark, { solid: false });
  kit.ring(0.38, 0.48, 0, 0.17, 1.92, m.neonCyan, {
    rx: -Math.PI / 2,
    segs: 28,
    solid: false,
  });
  kit.cyl(0.24, 0.26, 0.04, 0, 0.16, 1.92, m.neonCyan, {
    segs: 20,
    solid: false,
  });

  // 28-35. Flanking 48V supercapacitor cabinets & glowing cyan busbar conduits
  for (const sx of [-1, 1]) {
    kit.box(0.56, 1.35, 0.56, sx * 2.05, 0.79, 1.72, m.darkMetal, {
      solid: true,
      collideH: 1.6,
    });
    kit.box(0.60, 0.14, 0.60, sx * 2.05, 1.50, 1.72, m.goldMetal, { solid: false });
    kit.box(0.95, 0.05, 0.12, sx * 1.30, 0.15, 1.88, m.neonCyan, { solid: false });
    kit.box(0.10, 0.06, 1.50, sx * 2.05, 0.15, 0.97, m.neonCyan, { solid: false });
    kit.collide(sx * 2.05, 1.72, 0.58, 0.58, 1.6);
  }

  // -------------------------------------------------------------------------
  // 3. UC Davis Engineering Kinetic Gyroscope & 6-DOF Articulated Robotics
  // -------------------------------------------------------------------------

  // 36-41. 6-DOF articulated robotics turret, shoulder links, elbow drum & pylons
  kit.cyl(0.55, 0.68, 0.24, 0, 5.14, 1.45, m.steel, { segs: 16, solid: false });
  kit.box(0.32, 0.56, 0.36, -0.34, 5.52, 1.45, m.darkMetal, { rz: -0.24, solid: false });
  kit.box(0.32, 0.56, 0.36, 0.34, 5.52, 1.45, m.darkMetal, { rz: 0.24, solid: false });
  kit.cyl(0.18, 0.18, 0.88, 0, 5.76, 1.45, m.bronze, {
    rz: Math.PI / 2,
    segs: 14,
    solid: false,
  });
  kit.box(0.22, 0.72, 0.22, -0.52, 6.14, 1.45, m.goldMetal, { rz: 0.18, solid: false });
  kit.box(0.22, 0.72, 0.22, 0.52, 6.14, 1.45, m.goldMetal, { rz: -0.18, solid: false });

  // 42-45. Dual-axis brushed-steel & Aggie Gold gimbal rings + telemetry/sensor spheres
  const gyroCenterY = 6.45;
  const gyroCenterZ = 1.45;
  const gyroOuter = kit.ring(0.92, 1.08, 0, gyroCenterY, gyroCenterZ, m.steel, {
    segs: 28,
    dynamic: true,
    solid: false,
  });
  const gyroInner = kit.ring(0.62, 0.75, 0, gyroCenterY, gyroCenterZ, m.goldMetal, {
    rx: 0.9,
    segs: 24,
    dynamic: true,
    solid: false,
  });
  const coreSphere = kit.sphere(0.24, 0, gyroCenterY, gyroCenterZ, m.neonCyan, {
    segs: 16,
    dynamic: true,
    solid: false,
  });
  const sensorSphere = kit.sphere(0.14, 0.78, gyroCenterY, gyroCenterZ, m.neonGold, {
    segs: 12,
    dynamic: true,
    solid: false,
  });

  // -------------------------------------------------------------------------
  // 4. Signage, Lighting, Colliders & Overclock Interaction
  // -------------------------------------------------------------------------

  // 46. Kemper Hall Engineering sign
  kit.sign('KEMPER HALL • ENGINEERING', 'ECE ROBOTICS & 48V SUPERCHARGER', 5.8, 0.95, 0, 4.2, 2.2, {
    bg: '#0b1829',
    fg: '#ffd25a',
    subColor: '#78e8ff',
    border: '#d4a24c',
    emissive: true,
  });

  // 47. Cyan engineering plaza & supercharger wash light
  kit.light(0x66e6ff, 1.8, 18, 0, 3.6, 2.0);

  // Main facade & portal wall collider
  kit.collide(0, 0.85, 12.4, 1.40, 4.8);

  // 48V Supercapacitor E-Bike Overclock interaction
  kit.interact({
    id: 'KEMPER_SUPERCHARGER',
    lx: 0,
    lz: 4.2,
    radius: 4.0,
    holdDurationMs: 900,
    effect: 'SPEED_SURGE',
    surgeSpeed: 18,
    surgeSeconds: 9,
    label: 'Hold E: Overclock Bike at Kemper Engineering Lab Supercharger',
    title: '🤖 KEMPER LAB OVERCLOCK!',
    subtitle: 'College of Engineering • 48V Supercapacitor Boost!',
    toast: '⚡ Kemper Hall ECE Robotics Lab dumped 48V straight into your drivetrain — HOLD ON!',
    tone: 'cyan',
  });

  // Kinetic gyroscope animation — activeBoost overclocks gimbal & sensor spin rate
  kit.animate((s) => {
    const t = s.time;
    const boost = s.activeBoost;
    const baseSpin = 0.65 + boost * 4.8;

    gyroOuter.setRot(
      Math.sin(t * (0.8 + boost * 2.5)) * 0.42,
      t * baseSpin,
      Math.cos(t * 0.55) * 0.18,
    );
    gyroInner.setRot(
      0.9 + t * baseSpin * 1.45,
      -t * baseSpin * 1.15,
      Math.sin(t * (1.1 + boost * 3.0)) * 0.35,
    );

    const corePulse = 1 + (0.08 + boost * 0.32) * (0.5 + 0.5 * Math.sin(t * (4.0 + boost * 8.0)));
    coreSphere.setScale(corePulse, corePulse, corePulse);

    const orbitAngle = t * (1.35 + boost * 5.2);
    const orbitR = 0.78;
    sensorSphere.setPos(
      Math.cos(orbitAngle) * orbitR,
      gyroCenterY + Math.sin(orbitAngle * 1.5) * 0.34,
      gyroCenterZ + Math.sin(orbitAngle) * orbitR,
    );
  });
}
