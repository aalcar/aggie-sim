/**
 * Mrak Hall (1966) — UC Davis Central Administration Tower & 6th-Floor Arboretum Overlook.
 * Designed by Gardner A. Dailey & Associates; named in 1969 for Chancellor Emil M. Mrak.
 * Pure BuildingKit module (zero 'three' imports).
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B14_MRAK_HALL',
  slug: 'b14_mrak_hall',
  name: "Mrak Hall (Chancellor's Tower & Lake Spafford Overlook)",
  district: 'CENTRAL_CAMPUS',
  campusId: 474,
  origin: { x: 50.0, z: 517.56, yaw: -2.925 },
  detailRadius: 300,
  architecturalStyle: '1966 Mid-Century Brutalist Precast Waffle Sun-Screen Modernism',
  references: Object.freeze([
    'https://localwiki.org/davis/Mrak_Hall',
    'https://www.arboretum.ucdavis.edu/directions',
  ]),
});

/**
 * Populate Mrak Hall's ground ceremonial plaza, 1966 precast waffle sun-screen portico,
 * 6th-floor Arboretum overlook terrace, dynamic sculptures, and elevator interactions.
 * @param {import('./types.js').BuildingKit} kit
 */
export function build(kit) {
  const m = kit.mats;

  // ===========================================================================
  // 1. GROUND CEREMONIAL PLAZA (lx in [-6.5 .. 6.5], lz in [0.05 .. 2.6])
  // ===========================================================================

  // Stepped precast granite/concrete ceremonial apron & upper entrance threshold
  kit.box(13.0, 0.14, 2.50, 0, 0.07, 1.30, m.concrete, { solid: false });
  kit.box(6.20, 0.10, 1.10, 0, 0.19, 0.62, m.stuccoTrim, { solid: false });

  // Recessed modernist lobby curtain wall & glazed double entry doors
  kit.box(4.60, 3.30, 0.08, 0, 1.89, 0.14, m.windowWarm, { solid: false });
  kit.box(4.60, 2.55, 0.06, 0, 1.52, 0.19, m.glass, { solid: false });
  kit.box(5.55, 0.30, 0.36, 0, 3.70, 0.26, m.darkMetal, { solid: false });
  for (const sx of [-1, 1]) {
    kit.box(0.45, 3.70, 0.36, sx * 2.55, 1.99, 0.26, m.concreteDark, { solid: false });
    kit.box(0.08, 3.30, 0.12, sx * 1.15, 1.89, 0.21, m.darkMetal, { solid: false });
    kit.box(0.06, 2.55, 0.12, sx * 0.04, 1.52, 0.21, m.darkMetal, { solid: false });
    // Brushed bronze vertical entry door pulls
    kit.box(0.05, 0.55, 0.08, sx * 0.22, 1.25, 0.28, m.bronze, { solid: false });
  }

  // Flanking glazed ground-floor administrative window bays behind the brise-soleil
  for (const sx of [-1, 1]) {
    kit.box(3.00, 3.55, 0.14, sx * 4.65, 2.00, 0.16, m.windowWarm, { solid: false });
    kit.box(3.10, 0.22, 0.20, sx * 4.65, 3.85, 0.18, m.concreteDark, { solid: false });
  }

  // Central portico fascia (stays behind lz = 1.40 so the MRAK HALL sign is crisp & proud)
  kit.box(6.20, 0.72, 1.24, 0, 4.30, 0.72, m.concrete, { solid: false });
  kit.box(6.30, 0.14, 1.28, 0, 3.92, 0.72, m.stuccoTrim, { solid: false });

  // Flanking cantilevered precast concrete canopy wings
  for (const sx of [-1, 1]) {
    kit.box(3.20, 0.30, 2.25, sx * 4.75, 4.25, 1.225, m.concrete, { solid: false });
    kit.box(3.24, 0.12, 2.28, sx * 4.75, 4.44, 1.225, m.stuccoTrim, { solid: false });
  }

  // Four structural portico columns with bronze base shoes
  for (const [cx, cz] of [[-3.25, 1.20], [3.25, 1.20], [-6.05, 1.95], [6.05, 1.95]]) {
    kit.box(0.44, 0.18, 0.44, cx, 0.23, cz, m.bronze, { solid: false });
    kit.box(0.38, 4.05, 0.38, cx, 2.21, cz, m.concrete);
    kit.box(0.46, 0.18, 0.46, cx, 4.18, cz, m.concreteDark, { solid: false });
  }

  // Sculptural 1966 Precast Concrete Waffle Sun-Screen Grilles (flanking portico bays)
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const rx = sx * (3.75 + i * 0.5);
      kit.box(0.12, 2.95, 0.42, rx, 2.58, 1.95, m.concrete, { solid: false });
    }
    for (const ry of [1.25, 2.05, 2.85, 3.65]) {
      kit.box(2.55, 0.12, 0.44, sx * 4.75, ry, 1.95, m.stuccoTrim, { solid: false });
    }
  }

  // Upper Precast Waffle Crown Cornice above the entrance sign (ly = 4.95 .. 6.02, lz <= 1.38)
  kit.box(12.70, 0.18, 1.25, 0, 4.95, 0.72, m.concrete, { solid: false });
  kit.box(12.70, 0.18, 1.25, 0, 6.02, 0.72, m.concrete, { solid: false });
  for (let x = -6.0; x <= 6.01; x += 1.0) {
    kit.box(0.16, 1.08, 1.28, x, 5.48, 0.74, m.stuccoTrim, { solid: false });
  }
  for (const ry of [5.30, 5.70]) {
    kit.box(12.60, 0.10, 0.28, 0, ry, 1.24, m.concreteDark, { solid: false });
  }

  // Crisp Entrance Signboard
  kit.sign('MRAK HALL', "CHANCELLOR'S TOWER • EST. 1966", 5.2, 0.9, 0, 4.3, 1.4);

  // Warm Ceremonial Portico Downlight
  kit.light(0xffe0a8, 1.8, 18, 0, 3.5, 1.55);

  // Reflecting Fountain Basin (lx in [-1.6 .. 1.6], lz in [1.56 .. 2.48])
  kit.box(3.20, 0.26, 0.92, 0, 0.20, 2.02, m.concreteDark, { solid: false });
  kit.box(2.96, 0.08, 0.68, 0, 0.30, 2.02, m.water, { solid: false });
  kit.collide(0, 2.02, 3.20, 0.92, 0.45);
  kit.cyl(0.20, 0.28, 0.34, 0, 0.32, 2.02, m.bronze, { solid: false });

  // Dynamic rotating bronze UC Davis Centennial Seal medallion above fountain
  const sealRing = kit.ring(0.22, 0.30, 0, 0.74, 2.02, m.bronze, { dynamic: true, solid: false });
  const sealCore = kit.box(0.30, 0.30, 0.06, 0, 0.74, 2.02, m.goldMetal, {
    rz: Math.PI / 4,
    dynamic: true,
    solid: false,
  });
  const sealCrest = kit.box(0.18, 0.18, 0.08, 0, 0.74, 2.02, m.navy, { dynamic: true, solid: false });

  // Twin Ceremonial Navy & Gold Flagpoles (lx = +-4.65, lz = 2.34)
  /** @type {Array<{ sx: number, px: number, pz: number, flag: import('./types.js').MeshHandle, stripe: import('./types.js').MeshHandle }>} */
  const flagpoles = [];
  for (const sx of [-1, 1]) {
    const px = sx * 4.65;
    const pz = 2.34;
    kit.cyl(0.22, 0.25, 0.24, px, 0.20, pz, m.concreteDark, { solid: false });
    kit.cyl(0.15, 0.18, 0.22, px, 0.42, pz, m.navy, { solid: false });
    kit.cyl(0.05, 0.075, 7.20, px, 4.10, pz, m.steel, { solid: false });
    kit.sphere(0.14, px, 7.78, pz, m.goldMetal, { solid: false });
    kit.collide(px, pz, 0.50, 0.50, 7.8);

    const flag = kit.box(1.10, 0.68, 0.04, px - sx * 0.58, 7.18, pz, m.navy, {
      dynamic: true,
      solid: false,
    });
    const stripe = kit.box(1.12, 0.16, 0.05, px - sx * 0.58, 7.18, pz, m.gold, {
      dynamic: true,
      solid: false,
    });
    flagpoles.push({ sx, px, pz, flag, stripe });
  }

  // ===========================================================================
  // 2. ROOFTOP TERRACE OVERLOOK (center lx: 25.89, ly: 25.6, lz: -15.74)
  //    ALL rooftop pieces MUST use solid: false.
  // ===========================================================================
  const rx = 25.89;
  const ry = 25.6;
  const rz = -15.74;

  // Terrazzo terrace deck & expansion inlays
  kit.box(16.0, 0.08, 14.0, rx, ry + 0.04, rz, m.concrete, { solid: false });
  kit.box(14.8, 0.02, 12.8, rx, ry + 0.085, rz, m.stuccoTrim, { solid: false });
  kit.box(15.2, 0.025, 0.22, rx, ry + 0.09, rz, m.concreteDark, { solid: false });
  kit.box(0.22, 0.025, 13.2, rx, ry + 0.09, rz, m.concreteDark, { solid: false });

  // Perimeter architectural glass safety balustrade & steel posts
  for (const sz of [-1, 1]) {
    kit.box(15.6, 1.02, 0.06, rx, ry + 0.60, rz + sz * 6.85, m.glass, { solid: false });
    kit.box(15.7, 0.07, 0.12, rx, ry + 1.13, rz + sz * 6.85, m.woodLight, { solid: false });
  }
  for (const sx of [-1, 1]) {
    kit.box(0.06, 1.02, 13.7, rx + sx * 7.85, ry + 0.60, rz, m.glass, { solid: false });
    kit.box(0.12, 0.07, 13.8, rx + sx * 7.85, ry + 1.13, rz, m.woodLight, { solid: false });
  }
  for (let x = -7.8; x <= 7.81; x += 2.6) {
    for (const sz of [-1, 1]) {
      kit.box(0.09, 1.10, 0.09, rx + x, ry + 0.60, rz + sz * 6.85, m.steel, { solid: false });
    }
  }
  for (let z = -6.8; z <= 6.81; z += 3.4) {
    for (const sx of [-1, 1]) {
      kit.box(0.09, 1.10, 0.09, rx + sx * 7.85, ry + 0.60, rz + z, m.steel, { solid: false });
    }
  }

  // Modernist Concrete Pergola Beams (columns + girders + rhythmic louvers)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      kit.box(0.36, 3.40, 0.36, rx + sx * 5.8, ry + 1.78, rz + sz * 4.8, m.concrete, { solid: false });
      kit.box(0.46, 0.14, 0.46, rx + sx * 5.8, ry + 0.14, rz + sz * 4.8, m.concreteDark, { solid: false });
    }
    kit.box(0.38, 0.42, 10.6, rx + sx * 5.8, ry + 3.60, rz, m.concrete, { solid: false });
  }
  for (let i = -4; i <= 4; i++) {
    const bz = rz + i * 1.15;
    kit.box(12.8, 0.32, 0.18, rx, ry + 3.92, bz, m.stuccoTrim, { solid: false });
  }

  // Rooftop Succulent Planters & Redwood Overlook Benches
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const px = rx + sx * 4.6;
      const pz = rz + sz * 3.6;
      kit.box(2.20, 0.56, 1.20, px, ry + 0.36, pz, m.concreteDark, { solid: false });
      kit.box(2.02, 0.10, 1.02, px, ry + 0.62, pz, m.espresso, { solid: false });

      // Sculpted agave & succulent rosettes inside each trough
      for (const ox of [-0.55, 0.0, 0.55]) {
        const plantMat = ox === 0 ? m.teal : m.canopyGreen;
        kit.sphere(0.16, px + ox, ry + 0.78, pz, m.ochre, { solid: false });
        for (let b = 0; b < 6; b++) {
          const ang = (b * Math.PI) / 3;
          kit.cone(0.08, 0.42, px + ox + Math.cos(ang) * 0.16, ry + 0.84, pz + Math.sin(ang) * 0.16, plantMat, {
            rx: Math.sin(ang) * 0.55,
            rz: -Math.cos(ang) * 0.55,
            solid: false,
          });
        }
      }
    }
  }

  // Two overlook benches facing Lake Spafford & Arboretum (-Z local / South world)
  for (const sx of [-1, 1]) {
    const bx = rx + sx * 2.5;
    const bz = rz + 5.2;
    kit.box(2.20, 0.09, 0.62, bx, ry + 0.50, bz, m.woodLight, { solid: false });
    kit.box(2.20, 0.36, 0.08, bx, ry + 0.72, bz + 0.27, m.woodLight, { solid: false });
    for (const lxOff of [-0.85, 0.85]) {
      kit.box(0.09, 0.42, 0.52, bx + lxOff, ry + 0.26, bz, m.steel, { solid: false });
    }
  }

  // Bronze Arboretum Directional Compass Rose (true-world oriented via ry = 2.925)
  const compX = rx;
  const compY = ry + 0.10;
  const compZ = rz + 2.4;
  kit.ring(1.05, 1.32, compX, compY, compZ, m.bronze, { rx: Math.PI / 2, solid: false });
  kit.ring(0.55, 0.70, compX, compY + 0.01, compZ, m.goldMetal, { rx: Math.PI / 2, solid: false });
  kit.cyl(0.28, 0.34, 0.12, compX, compY + 0.05, compZ, m.bronze, { solid: false });
  kit.box(0.14, 0.04, 2.35, compX, compY + 0.02, compZ, m.goldMetal, { ry: 2.925, solid: false });
  kit.box(2.35, 0.04, 0.14, compX, compY + 0.02, compZ, m.bronze, { ry: 2.925, solid: false });
  kit.sign('LAKE SPAFFORD OVERLOOK', 'UC DAVIS ARBORETUM • SOUTH', 2.6, 0.56, compX, ry + 1.48, rz + 6.45, {
    ry: Math.PI,
    bg: '#022851',
    fg: '#FFBF00',
    subColor: '#F3EAD8',
    border: '#FFBF00',
    emissive: true,
    doubleSide: true,
  });

  // Dynamic Rotating Solar Anemometer / Weather Wind Spire (NW pergola corner)
  const mastX = rx - 5.8;
  const mastZ = rz - 4.8;
  const hubY = ry + 5.75;
  kit.cyl(0.06, 0.10, 2.15, mastX, ry + 4.75, mastZ, m.steel, { solid: false });
  kit.box(0.85, 0.05, 0.55, mastX + 0.42, ry + 4.45, mastZ, m.navy, { rx: 0.48, solid: false });
  kit.box(0.88, 0.03, 0.58, mastX + 0.42, ry + 4.43, mastZ, m.goldMetal, { rx: 0.48, solid: false });
  kit.cyl(0.10, 0.10, 0.18, mastX, hubY, mastZ, m.bronze, { solid: false });
  kit.sphere(0.11, mastX, hubY + 0.14, mastZ, m.goldMetal, { solid: false });

  /** @type {Array<{ arm: import('./types.js').MeshHandle, cup: import('./types.js').MeshHandle, phase: number }>} */
  const anemometerArms = [];
  for (let i = 0; i < 3; i++) {
    const phase = (i * Math.PI * 2) / 3;
    const arm = kit.box(0.70, 0.04, 0.04, mastX, hubY, mastZ, m.steel, { dynamic: true, solid: false });
    const cup = kit.cone(0.11, 0.18, mastX, hubY, mastZ, i === 0 ? m.goldMetal : m.copper, {
      rz: Math.PI / 2,
      dynamic: true,
      solid: false,
    });
    anemometerArms.push({ arm, cup, phase });
  }

  // Illuminated Rooftop Elevator Kiosk (just north of landing pad, facing +Z toward player)
  const kioskX = rx;
  const kioskZ = rz - 3.0;
  kit.box(3.10, 2.75, 1.55, kioskX, ry + 1.46, kioskZ, m.concrete, { solid: false });
  kit.box(3.35, 0.22, 2.15, kioskX, ry + 2.92, kioskZ + 0.22, m.stuccoTrim, { solid: false });
  kit.box(1.90, 2.25, 0.08, kioskX, ry + 1.22, kioskZ + 0.78, m.windowWarm, { solid: false });
  kit.box(2.08, 2.36, 0.12, kioskX, ry + 1.26, kioskZ + 0.75, m.darkMetal, { solid: false });
  kit.box(0.06, 2.25, 0.10, kioskX, ry + 1.22, kioskZ + 0.80, m.steel, { solid: false });
  kit.box(0.16, 0.34, 0.08, kioskX + 1.18, ry + 1.20, kioskZ + 0.80, m.neonGold, { solid: false });
  kit.sign('ELEVATOR LOBBY', 'DOWN TO MRAK PLAZA', 2.4, 0.52, kioskX, ry + 2.52, kioskZ + 0.84, {
    bg: '#022851',
    fg: '#FFBF00',
    subColor: '#F3EAD8',
    border: '#FFBF00',
    emissive: true,
  });

  // ===========================================================================
  // 3. SHARED DYNAMIC ANIMATION LOOP
  // ===========================================================================
  kit.animate((s) => {
    // Rotate bronze Centennial Seal medallion above reflecting fountain
    const spin = s.time * 0.95;
    const bob = 0.74 + Math.sin(s.time * 2.1) * 0.025;
    sealRing.setPos(0, bob, 2.02);
    sealRing.setRot(0, spin, 0);
    sealCore.setPos(0, bob, 2.02);
    sealCore.setRot(0, spin, Math.PI / 4);
    sealCrest.setPos(0, bob, 2.02);
    sealCrest.setRot(0, spin, 0);

    // Gentle ceremonial flag breeze sway
    for (const fp of flagpoles) {
      const sway = Math.sin(s.time * 2.4 + fp.sx * 0.9) * 0.16;
      const fx = fp.px - fp.sx * 0.58 * Math.cos(sway);
      const fz = fp.pz + fp.sx * 0.58 * Math.sin(sway);
      fp.flag.setPos(fx, 7.18, fz);
      fp.flag.setRot(0, sway, 0);
      fp.stripe.setPos(fx, 7.18, fz);
      fp.stripe.setRot(0, sway, 0);
    }

    // Spin rooftop solar anemometer wind spire with subtle Yolo breeze gusts
    const windSpin = s.time * 3.4 + Math.sin(s.time * 0.7) * 0.6;
    for (const { arm, cup, phase } of anemometerArms) {
      const a = windSpin + phase;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      arm.setPos(mastX + ca * 0.35, hubY, mastZ - sa * 0.35);
      arm.setRot(0, a, 0);
      cup.setPos(mastX + ca * 0.72, hubY, mastZ - sa * 0.72);
      cup.setRot(0, a + Math.PI / 2, Math.PI / 2);
    }
  });

  // ===========================================================================
  // 4. INTERACTIONS (Ground <-> 6th-Floor Overlook Elevator)
  // ===========================================================================
  kit.interact({
    id: 'MRAK_ELEVATOR_UP',
    lx: 0,
    ly: 0,
    lz: 4.0,
    radius: 3.8,
    yRadius: 3.5,
    holdDurationMs: 0,
    effect: 'ELEVATOR',
    teleportWorld: { x: 28.1, y: 25.72, z: 538.5, yaw: 0 },
    label: 'Press E: Ride Elevator to Mrak Hall 6th-Floor Arboretum Overlook',
    title: '🏛️ CHANCELLOR OVERLOOK!',
    subtitle: 'Mrak Hall Roof Terrace • Lake Spafford & Arboretum Panorama',
    toast: '🛗 Arrived atop Mrak Hall — panoramic view over Lake Spafford and the Main Quad!',
    tone: 'gold',
  });

  kit.interact({
    id: 'MRAK_ELEVATOR_DOWN',
    lx: 25.89,
    ly: 25.6,
    lz: -15.74,
    radius: 3.8,
    yRadius: 3.5,
    holdDurationMs: 0,
    effect: 'ELEVATOR',
    teleportWorld: { x: 49.1, y: 0.15, z: 513.45, yaw: -2.925 },
    label: 'Press E: Return to Mrak Hall Ceremonial Plaza',
    title: '🏛️ MRAK PLAZA ARRIVAL!',
    subtitle: 'Mrak Hall • South Quad Entrance',
    toast: '🛗 Back down on the Mrak Hall ceremonial plaza!',
    tone: 'gold',
  });
}
