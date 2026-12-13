/**
 * B59: Walter A. Buehler Alumni Center Heritage Rotunda (Gateway Arts District).
 * Postmodern sandstone/limestone curved columned rotunda portico with dentil
 * cornice, illuminated arched French doors, engraved red-brick Alumni Walk
 * obelisk crowned by an animated flickering Aggie Heritage Torch, and a
 * rooftop limestone balustrade & brass overlook telescope deck overlooking
 * the Mondavi Center and UC Davis Arboretum.
 *
 * Pure BuildingKit module — zero runtime imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B59_BUEHLER_ALUMNI_ROTUNDA',
  slug: 'b59_buehler_alumni_rotunda',
  name: 'Walter A. Buehler Alumni Center Heritage Rotunda',
  district: 'GATEWAY_ARTS',
  campusId: 1065,
  origin: Object.freeze({ x: 89.10, z: 755.70, yaw: -1.3507 }),
  detailRadius: 170,
  architecturalStyle: 'Postmodern Limestone Rotunda & Aggie Heritage Walk',
  references: Object.freeze([
    'https://alumni.ucdavis.edu/',
    'https://ces.ucdavis.edu/alumni-center',
  ]),
});

/** @param {import('./types.js').BuildingKit} kit */
export function build(kit) {
  const m = kit.mats;
  const noSolid = { solid: false };

  // =========================================================================
  // 1. ALUMNI WALK FORECOURT & ILLUMINATED FRENCH-DOOR FACADE
  //    All ground colliders strictly inside lx in [-5.2 .. 5.2], lz in [0.1 .. 2.2]
  // =========================================================================

  // 1-3. Stepped sandstone terrace apron, dark slate runner & curved rotunda plinth
  kit.box(10.4, 0.10, 2.10, 0, 0.05, 1.15, m.sandstone, noSolid);
  kit.box(3.40, 0.03, 1.85, 0, 0.115, 1.18, m.concreteDark, noSolid);
  kit.cyl(1.98, 1.98, 0.14, 0, 0.14, 0.20, m.stuccoTrim, { ...noSolid, segs: 24 });

  // 4. Recessed limestone facade wall backing
  kit.box(9.80, 4.60, 0.24, 0, 2.40, 0.22, m.sandstone, noSolid);
  kit.collide(0, 0.28, 9.80, 0.34, 4.80);

  // 5-12. Illuminated twin French doors, bronze mullions & arched transom fanlight
  for (const sx of [-1, 1]) {
    kit.box(1.10, 2.90, 0.08, sx * 0.62, 1.65, 0.34, m.windowWarm, noSolid);
    kit.box(0.12, 3.10, 0.14, sx * 1.22, 1.75, 0.36, m.bronze, noSolid);
  }
  kit.box(0.08, 2.90, 0.10, 0, 1.65, 0.38, m.bronze, noSolid);
  kit.box(2.56, 0.12, 0.16, 0, 3.16, 0.38, m.bronze, noSolid);
  kit.arch(2.44, 1.25, 0.24, 0.14, 0, 3.22, 0.36, m.stuccoTrim, noSolid);
  kit.cyl(1.00, 1.00, 0.08, 0, 3.30, 0.32, m.windowWarm, { ...noSolid, rx: Math.PI / 2, segs: 16 });

  // 13-18. Flanking illuminated ground sidelight bays with limestone sills & lintels
  for (const sx of [-1, 1]) {
    const bx = sx * 2.55;
    kit.box(1.10, 2.40, 0.08, bx, 1.85, 0.34, m.windowWarm, noSolid);
    kit.box(1.28, 0.14, 0.18, bx, 0.62, 0.38, m.stuccoTrim, noSolid);
    kit.box(1.28, 0.14, 0.18, bx, 3.12, 0.38, m.stuccoTrim, noSolid);
  }

  // =========================================================================
  // 2. CURVED COLUMNED ROTUNDA PORTICO, DENTIL CORNICE & BRONZE CUPOLA
  // =========================================================================

  // 19-36. Six classical sandstone columns with limestone bases & bronze capitals
  const rotundaCenterZ = 0.20;
  const colRadius = 1.88;
  const colAngles = [-1.28, -0.88, -0.46, 0.46, 0.88, 1.28];
  for (const angle of colAngles) {
    const cx = Math.sin(angle) * colRadius;
    const cz = rotundaCenterZ + Math.cos(angle) * colRadius;
    kit.cyl(0.16, 0.19, 3.90, cx, 2.25, cz, m.sandstone, { ...noSolid, segs: 14 });
    kit.box(0.46, 0.22, 0.46, cx, 0.21, cz, m.stuccoTrim, noSolid);
    kit.box(0.48, 0.16, 0.48, cx, 4.26, cz, m.bronze, noSolid);
    kit.collide(cx, cz, 0.48, 0.48, 4.40, { circleRadius: 0.26 });
  }

  // 37-38. Curved sandstone entablature drum & projecting limestone cornice ring
  kit.cyl(2.10, 2.10, 0.62, 0, 4.65, rotundaCenterZ, m.sandstone, { ...noSolid, segs: 24 });
  kit.cyl(2.26, 2.18, 0.20, 0, 5.04, rotundaCenterZ, m.stuccoTrim, { ...noSolid, segs: 24 });

  // 39-47. Rhythmic dentil cornice blocks curving across the rotunda frieze
  for (let i = -4; i <= 4; i++) {
    const da = i * 0.30;
    const dx = Math.sin(da) * 2.16;
    const dz = rotundaCenterZ + Math.cos(da) * 2.16;
    kit.box(0.14, 0.14, 0.14, dx, 4.90, dz, m.stuccoTrim, { ...noSolid, ry: da });
  }

  // 48-51. Bronze cornice trim, upper rotunda drum, dome cupola & gold finial
  kit.cyl(2.04, 2.04, 0.10, 0, 5.18, rotundaCenterZ, m.bronze, { ...noSolid, segs: 24 });
  kit.cyl(1.92, 1.98, 1.10, 0, 5.68, rotundaCenterZ, m.sandstone, { ...noSolid, segs: 24 });
  kit.sphere(1.75, 0, 6.22, rotundaCenterZ, m.bronze, { ...noSolid, sy: 0.48, segs: 20 });
  kit.cone(0.16, 0.65, 0, 7.25, rotundaCenterZ, m.goldMetal, { ...noSolid, segs: 12 });

  // Rotunda frieze signage
  kit.sign('BUEHLER ALUMNI', 'CAL AGGIE ALUMNI HERITAGE ROTUNDA', 3.4, 0.66, 0, 4.65, 2.34, {
    bg: '#0b2341',
    fg: '#ffbf00',
    subColor: '#f5efe6',
    border: '#d4a017',
    emissive: true,
  });

  // =========================================================================
  // 3. ENGRAVED RED-BRICK ALUMNI WALK OBELISK & FLICKERING HERITAGE TORCH
  // =========================================================================

  const obX = -3.85;
  const obZ = 1.48;

  // 52-57. Stepped sandstone plinth, engraved brick pedestal, tapered shaft & bronze brazier
  kit.box(1.18, 0.26, 1.18, obX, 0.23, obZ, m.sandstone, noSolid);
  kit.box(0.88, 0.86, 0.88, obX, 0.79, obZ, m.brick, noSolid);
  kit.box(0.62, 0.42, 0.06, obX, 0.82, obZ + 0.45, m.bronze, noSolid);
  kit.cyl(0.24, 0.38, 1.85, obX, 2.14, obZ, m.warmBrick, { ...noSolid, segs: 4, ry: Math.PI / 4 });
  kit.box(0.56, 0.14, 0.56, obX, 3.12, obZ, m.stuccoTrim, noSolid);
  kit.cyl(0.32, 0.16, 0.28, obX, 3.33, obZ, m.bronze, { ...noSolid, segs: 12 });
  kit.collide(obX, obZ, 1.18, 1.18, 3.60);

  // 58-59. Animated flickering Aggie Heritage Torch flame (ember outer + neonGold inner)
  const torchEmber = kit.cone(0.18, 0.52, obX, 3.68, obZ, m.ember, {
    ...noSolid,
    segs: 10,
    dynamic: true,
  });
  const torchCore = kit.sphere(0.11, obX, 3.58, obZ, m.neonGold, {
    ...noSolid,
    sy: 1.5,
    segs: 10,
    dynamic: true,
  });

  // 60-64. East forecourt brick donor pier & glowing cyan elevator call indicator
  const pierX = 3.85;
  const pierZ = 1.48;
  kit.box(1.00, 0.24, 0.90, pierX, 0.22, pierZ, m.sandstone, noSolid);
  kit.box(0.76, 1.45, 0.68, pierX, 1.06, pierZ, m.brick, noSolid);
  kit.box(0.88, 0.14, 0.80, pierX, 1.85, pierZ, m.stuccoTrim, noSolid);
  kit.box(0.50, 0.36, 0.06, pierX, 1.15, pierZ + 0.35, m.bronze, noSolid);
  kit.box(0.10, 0.12, 0.04, pierX, 1.15, pierZ + 0.39, m.neonCyan, noSolid);
  kit.collide(pierX, pierZ, 1.00, 0.90, 1.95);

  // Warm portico wash light & Heritage Torch accent light
  kit.light(0xffdfa8, 1.45, 16, 0, 3.80, 1.50);
  kit.light(0xff9438, 1.15, 10, obX, 3.85, obZ);

  // =========================================================================
  // 4. ROOFTOP LIMESTONE BALUSTRADE & BRASS OVERLOOK TELESCOPE DECK (ly = 16.8m)
  //    All rooftop props kept { solid: false }
  // =========================================================================

  const roofY = 16.80;
  const roofZ = -3.50;

  // 65-67. Limestone terrace slab & elevator landing pad with cyan ring
  kit.box(8.40, 0.08, 6.40, 0, roofY + 0.02, roofZ, m.sandstone, noSolid);
  kit.box(2.00, 0.03, 2.00, 0, roofY + 0.07, roofZ, m.concreteDark, noSolid);
  kit.ring(0.68, 0.82, 0, roofY + 0.09, roofZ, m.neonCyan, {
    ...noSolid,
    rx: -Math.PI / 2,
    segs: 24,
  });

  // 68-77. Limestone balustrade perimeter rails, corner piers & low stone walls
  for (const sz of [-1, 1]) {
    kit.box(8.20, 0.12, 0.24, 0, roofY + 1.06, roofZ + sz * 3.05, m.stuccoTrim, noSolid);
    kit.box(7.80, 0.56, 0.16, 0, roofY + 0.34, roofZ + sz * 3.05, m.sandstone, noSolid);
  }
  for (const sx of [-1, 1]) {
    kit.box(0.24, 0.12, 6.20, sx * 4.05, roofY + 1.06, roofZ, m.stuccoTrim, noSolid);
  }
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      kit.box(0.42, 1.16, 0.42, sx * 4.05, roofY + 0.62, roofZ + sz * 3.05, m.sandstone, noSolid);
    }
  }

  // 78-81. Brass Mondavi & Arboretum overlook telescope on the terrace edge
  const scopeX = 2.20;
  const scopeZ = roofZ + 2.15;
  kit.cyl(0.08, 0.11, 1.15, scopeX, roofY + 0.62, scopeZ, m.darkMetal, { ...noSolid, segs: 12 });
  kit.box(0.20, 0.14, 0.12, scopeX, roofY + 1.24, scopeZ, m.bronze, { ...noSolid, ry: 0.30 });
  kit.cyl(0.06, 0.048, 0.66, scopeX + 0.04, roofY + 1.33, scopeZ + 0.08, m.goldMetal, {
    ...noSolid,
    rx: Math.PI / 2 - 0.16,
    ry: 0.30,
    segs: 12,
  });
  kit.cyl(0.058, 0.058, 0.03, scopeX + 0.14, roofY + 1.38, scopeZ + 0.40, m.glass, {
    ...noSolid,
    rx: Math.PI / 2 - 0.16,
    ry: 0.30,
    segs: 12,
  });

  // =========================================================================
  // 5. INTERACTIONS (Ground <-> Rooftop Mondavi Overlook Elevator)
  // =========================================================================

  kit.interact({
    id: 'BUEHLER_ELEVATOR_UP',
    lx: 0,
    ly: 0,
    lz: 3.1,
    radius: 3.2,
    yRadius: 3.5,
    holdDurationMs: 0,
    cooldownMs: 4000,
    label: 'Press E · Ride Alumni Rotunda Lift to Mondavi Overlook',
    effect: 'ELEVATOR',
    title: 'Buehler Alumni Roof Overlook',
    subtitle: 'Gateway & Arboretum Panoramic Terrace (16.8m)',
    toast: 'Ding! Overlooking Mondavi Center & the UC Davis Arboretum!',
    tone: 'cyan',
    teleportWorld: { x: 92.8, y: 17.0, z: 754.9, yaw: -1.35 },
  });

  kit.interact({
    id: 'BUEHLER_ELEVATOR_DOWN',
    lx: 0,
    ly: 16.8,
    lz: -3.5,
    radius: 3.8,
    yRadius: 4.0,
    holdDurationMs: 0,
    cooldownMs: 4000,
    label: 'Press E · Return to Alumni Walk Court',
    effect: 'ELEVATOR',
    title: 'Alumni Heritage Walk',
    subtitle: 'Buehler Alumni Center Lobby',
    toast: 'Back down to Alumni Heritage Walk!',
    tone: 'cyan',
    teleportWorld: { x: 86.2, y: 0, z: 756.3, yaw: -1.35 },
  });

  // =========================================================================
  // 6. ANIMATION (Flickering Aggie Heritage Torch)
  // =========================================================================

  kit.animate((s) => {
    const t = s.time;
    const boost = Math.max(0, Number(s.activeBoost) || 0);
    const nightBoost = 1 + 0.25 * (Number(s.nightFactor) || 0) + boost * 0.35;
    const flickerA = Math.sin(t * 9.5) * 0.11 + Math.sin(t * 17.3) * 0.06;
    const flickerB = Math.cos(t * 11.2) * 0.09 + Math.sin(t * 21.7) * 0.05;

    const sx = (0.94 + flickerA) * nightBoost;
    const sy = (1.02 + flickerB * 1.6) * nightBoost;
    const sz = (0.94 - flickerA * 0.8) * nightBoost;

    torchEmber.setScale(sx, sy, sz);
    torchEmber.setPos(obX + flickerA * 0.03, 3.68 + flickerB * 0.05, obZ);
    torchEmber.setRot(flickerB * 0.25, t * 1.4, flickerA * 0.3);

    const coreScale = (0.95 + flickerB * 1.2) * nightBoost;
    torchCore.setScale(coreScale, coreScale * 1.1, coreScale);
    torchCore.setPos(obX - flickerA * 0.02, 3.58 + flickerB * 0.04, obZ);
  });
}
