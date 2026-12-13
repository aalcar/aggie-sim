/**
 * B53: Downtown Hallmark Inn Porte-Cochère & Street Clock (F St. & 1st St., Downtown Davis).
 * Victorian-Revival brick hotel porte-cochère with cream Tuscan columns, wrought-iron
 * roof cresting, warm brass carriage wall lanterns, manicured boxwood topiary urns,
 * gleaming golden-brass luggage bellhop cart with crimson velvet pad, and an iconic
 * emerald-green cast-iron Downtown Davis post clock with twin illuminated sweeping dials.
 *
 * Pure BuildingKit module — zero `'three'` imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B53_HALLMARK_INN_CLOCK',
  slug: 'b53_hallmark_inn_clock',
  name: 'Downtown Hallmark Inn Porte-Cochère & Street Clock',
  district: 'DOWNTOWN_DAVIS',
  campusId: null,
  origin: Object.freeze({ x: 887.95, z: -109.50, yaw: -1.3560 }),
  detailRadius: 170,
  architecturalStyle: 'Victorian-Revival Brick Porte-Cochère & Cast-Iron Post Clock',
  references: Object.freeze([
    'https://www.hallmarkinn.com/',
    'https://downtowndavis.org/',
  ]),
});

/** @param {import('./types.js').BuildingKit} kit */
export function build(kit) {
  const m = kit.mats;
  const noSolid = { solid: false };

  // =========================================================================
  // 1. SIDEWALK APRON, BRICK FACADE & CREAM COLUMNED PORTE-COCHÈRE
  //    All colliders strictly inside lx in [-5.4 .. 5.4], lz in [0.1 .. 2.3]
  //    Visual facade, apron & porte-cochère extend back to lz = -1.30m into Hallmark Inn
  // =========================================================================

  // 1-4. Concrete sidewalk apron, brick carpet runner & twin brass threshold trims
  kit.box(10.2, 0.08, 3.46, 0, 0.04, 0.43, m.concrete, noSolid);
  kit.box(2.40, 0.03, 3.40, 0, 0.095, 0.40, m.brick, noSolid);
  for (const sx of [-1, 1]) {
    kit.box(0.08, 0.035, 3.40, sx * 1.24, 0.098, 0.40, m.goldMetal, noSolid);
  }

  // 5. Victorian brick rear hotel facade wall extended back to lz = -1.30m
  kit.box(9.20, 4.40, 1.65, 0, 2.24, -0.475, m.brick, noSolid);
  kit.collide(0, 0.23, 9.20, 0.24, 4.4);

  // 6-9. Recessed hotel lobby glass doors, warm interior glow, woodLight mullion & arch transom
  kit.box(2.20, 2.65, 0.06, 0, 1.42, 0.35, m.windowWarm, noSolid);
  kit.box(2.36, 2.75, 0.08, 0, 1.45, 0.38, m.glass, noSolid);
  kit.box(0.10, 2.65, 0.10, 0, 1.42, 0.40, m.woodLight, noSolid);
  kit.arch(2.40, 0.90, 0.18, 0.16, 0, 2.78, 0.38, m.white, noSolid);

  // 10-13. Twin Victorian parlor windows with cream sills flanking the main doors
  for (const sx of [-1, 1]) {
    kit.box(1.36, 1.78, 0.08, sx * 2.55, 1.84, 0.36, m.windowWarm, noSolid);
    kit.box(1.52, 0.12, 0.16, sx * 2.55, 0.92, 0.38, m.white, noSolid);
  }

  // 14-25. Four cream Tuscan porte-cochère columns on brick plinths
  for (const cx of [-2.15, -1.35, 1.35, 2.15]) {
    kit.box(0.36, 0.56, 0.36, cx, 0.36, 1.90, m.brick, noSolid);
    kit.cyl(0.12, 0.14, 2.40, cx, 1.84, 1.90, m.white, { ...noSolid, segs: 14 });
    kit.box(0.38, 0.14, 0.38, cx, 3.11, 1.90, m.white, noSolid);
  }
  for (const sx of [-1, 1]) {
    kit.collide(sx * 1.75, 1.90, 1.20, 0.40, 3.2);
  }

  // 26-30. Porte-cochère woodLight coffered soffit, cream fascia, brick frieze, cornice & gable roof (extended to lz = -1.30m)
  kit.box(4.90, 0.12, 3.36, 0, 3.24, 0.38, m.woodLight, noSolid);
  kit.box(5.10, 0.42, 3.42, 0, 3.51, 0.41, m.white, noSolid);
  kit.box(5.16, 0.20, 3.44, 0, 3.78, 0.42, m.brick, noSolid);
  kit.box(5.28, 0.12, 3.49, 0, 3.94, 0.445, m.white, noSolid);
  kit.gable(3.20, 0.72, 3.46, 0, 4.00, 0.43, m.white, noSolid);

  // 31-36. Wrought-iron Victorian roof cresting with side returns & central brass gable finial
  kit.box(4.96, 0.04, 0.04, 0, 4.22, 2.08, m.darkMetal, noSolid);
  for (const sx of [-1, 1]) {
    kit.box(0.04, 0.04, 3.38, sx * 2.46, 4.22, 0.39, m.darkMetal, noSolid);
    for (const pz of [1.20, 0.35]) {
      kit.cyl(0.022, 0.028, 0.34, sx * 2.46, 4.17, pz, m.darkMetal, { ...noSolid, segs: 8 });
    }
  }
  for (const px of [-2.35, -1.85, 1.85, 2.35]) {
    kit.cyl(0.022, 0.028, 0.34, px, 4.17, 2.08, m.darkMetal, { ...noSolid, segs: 8 });
  }
  kit.cone(0.06, 0.26, 0, 4.85, 2.04, m.goldMetal, { ...noSolid, segs: 10 });

  // Hotel marquee sign centered on the porte-cochère frieze
  kit.sign('HALLMARK INN', 'HISTORIC DOWNTOWN DAVIS • EST. 1966', 3.9, 0.56, 0, 3.56, 2.15, {
    bg: '#1c3b2b',
    fg: '#f5d26b',
    subColor: '#f7f1e3',
    border: '#d4a63a',
    emissive: true,
  });

  // =========================================================================
  // 2. WARM BRASS CARRIAGE WALL LANTERNS
  // =========================================================================

  // 37-42. Twin carriage lanterns flanking the hotel entry doors
  for (const sx of [-1, 1]) {
    const lx = sx * 1.12;
    kit.box(0.06, 0.06, 0.22, lx, 2.14, 0.44, m.darkMetal, noSolid);
    kit.cyl(0.09, 0.07, 0.24, lx, 2.04, 0.54, m.neonGold, { ...noSolid, segs: 8 });
    kit.cone(0.13, 0.12, lx, 2.22, 0.54, m.goldMetal, { ...noSolid, segs: 8 });
  }

  // =========================================================================
  // 3. MANICURED BOXWOOD TOPIARY URNS
  // =========================================================================

  // 43-48. Twin sculpted boxwood topiary urns guarding the red-carpet entry
  for (const sx of [-1, 1]) {
    const ux = sx * 0.92;
    const uz = 1.88;
    kit.cyl(0.24, 0.16, 0.46, ux, 0.31, uz, m.concrete, { ...noSolid, segs: 14 });
    kit.sphere(0.25, ux, 0.72, uz, m.canopyGreen, { ...noSolid, segs: 12 });
    kit.sphere(0.16, ux, 1.05, uz, m.canopyGreen, { ...noSolid, segs: 10 });
    kit.collide(ux, uz, 0.48, 0.48, 1.3, { circleRadius: 0.24 });
  }

  // =========================================================================
  // 4. GOLDEN-BRASS HOTEL LUGGAGE BELLHOP CART
  // =========================================================================

  const cartX = 3.25;
  const cartZ = 1.35;

  // 49-58. Brass luggage cart with caster wheels, red velvet pad, birdcage arch & suitcases
  for (const wx of [-0.40, 0.40]) {
    for (const wz of [-0.22, 0.22]) {
      kit.cyl(0.065, 0.065, 0.05, cartX + wx, 0.145, cartZ + wz, m.darkMetal, {
        ...noSolid,
        rz: Math.PI / 2,
        segs: 10,
      });
    }
  }
  kit.box(1.04, 0.06, 0.60, cartX, 0.21, cartZ, m.goldMetal, noSolid);
  kit.box(0.96, 0.04, 0.52, cartX, 0.26, cartZ, m.hotRed, noSolid);
  kit.arch(0.96, 1.45, 0.045, 0.045, cartX, 0.24, cartZ, m.goldMetal, noSolid);
  kit.sphere(0.06, cartX, 1.74, cartZ, m.goldMetal, { ...noSolid, segs: 10 });
  kit.box(0.48, 0.26, 0.34, cartX - 0.16, 0.41, cartZ, m.espresso, { ...noSolid, ry: 0.08 });
  kit.box(0.36, 0.20, 0.26, cartX - 0.12, 0.64, cartZ - 0.01, m.woodLight, { ...noSolid, ry: -0.14 });
  kit.collide(cartX, cartZ, 1.12, 0.68, 1.75);

  // =========================================================================
  // 5. EMERALD-GREEN CAST-IRON DOWNTOWN DAVIS POST CLOCK (lx: -3.2, lz: 1.4)
  // =========================================================================

  const clkX = -3.2;
  const clkZ = 1.4;
  const dialY = 3.36;

  // 59-64. Cast-iron stepped base, fluted pedestal, gold collars, column & clock drum
  kit.cyl(0.34, 0.38, 0.24, clkX, 0.20, clkZ, m.pubGreen, { ...noSolid, segs: 8 });
  kit.cyl(0.20, 0.28, 0.78, clkX, 0.71, clkZ, m.pubGreen, { ...noSolid, segs: 12 });
  kit.cyl(0.23, 0.23, 0.08, clkX, 1.14, clkZ, m.goldMetal, { ...noSolid, segs: 14 });
  kit.cyl(0.11, 0.16, 1.65, clkX, 2.00, clkZ, m.pubGreen, { ...noSolid, segs: 14 });
  kit.cyl(0.17, 0.13, 0.12, clkX, 2.88, clkZ, m.goldMetal, { ...noSolid, segs: 14 });
  kit.cyl(0.46, 0.46, 0.34, clkX, dialY, clkZ, m.pubGreen, {
    ...noSolid,
    rx: Math.PI / 2,
    segs: 20,
  });

  // 65-70. Twin brass bezels, illuminated dials & center hand pivot caps
  for (const sz of [-1, 1]) {
    kit.ring(0.34, 0.44, clkX, dialY, clkZ + sz * 0.18, m.goldMetal, { ...noSolid, segs: 24 });
    kit.cyl(0.35, 0.35, 0.03, clkX, dialY, clkZ + sz * 0.17, m.windowWarm, {
      ...noSolid,
      rx: Math.PI / 2,
      segs: 20,
    });
    kit.sphere(0.028, clkX, dialY, clkZ + sz * 0.204, m.goldMetal, { ...noSolid, segs: 8 });
  }

  // 71-74. Twin sets of sweeping dynamic minute & hour hands
  const initMinAngle = (10 / 60) * Math.PI * 2;
  const initHourAngle = ((10 + 10 / 60) / 12) * Math.PI * 2;

  const frontMinHand = kit.box(
    0.024,
    0.28,
    0.014,
    clkX + Math.sin(initMinAngle) * 0.10,
    dialY + Math.cos(initMinAngle) * 0.10,
    clkZ + 0.195,
    m.darkMetal,
    { dynamic: true, rz: -initMinAngle, solid: false },
  );
  const frontHourHand = kit.box(
    0.034,
    0.19,
    0.014,
    clkX + Math.sin(initHourAngle) * 0.065,
    dialY + Math.cos(initHourAngle) * 0.065,
    clkZ + 0.202,
    m.darkMetal,
    { dynamic: true, rz: -initHourAngle, solid: false },
  );
  const backMinHand = kit.box(
    0.024,
    0.28,
    0.014,
    clkX - Math.sin(initMinAngle) * 0.10,
    dialY + Math.cos(initMinAngle) * 0.10,
    clkZ - 0.195,
    m.darkMetal,
    { dynamic: true, rz: initMinAngle, solid: false },
  );
  const backHourHand = kit.box(
    0.034,
    0.19,
    0.014,
    clkX - Math.sin(initHourAngle) * 0.065,
    dialY + Math.cos(initHourAngle) * 0.065,
    clkZ - 0.202,
    m.darkMetal,
    { dynamic: true, rz: initHourAngle, solid: false },
  );

  // 75-76. Ornate cast-iron crown spire & brass orb atop the clock housing
  kit.cone(0.24, 0.30, clkX, 3.96, clkZ, m.pubGreen, { ...noSolid, segs: 12 });
  kit.sphere(0.06, clkX, 4.15, clkZ, m.goldMetal, { ...noSolid, segs: 10 });
  kit.collide(clkX, clkZ, 0.76, 0.76, 4.2, { circleRadius: 0.38 });

  // Warm hospitality wash & post-clock accent lights
  kit.light(0xffd89b, 1.5, 16, 0, 3.1, 1.35);
  kit.light(0xffe0a3, 1.1, 12, clkX, 3.35, 1.65);

  // =========================================================================
  // 6. WESTMINSTER CHIME INTERACTION & SWEEPING CLOCK HAND ANIMATION
  // =========================================================================

  kit.interact({
    id: 'HALLMARK_STREET_CLOCK',
    lx: 0,
    ly: 0,
    lz: 3.1,
    radius: 3.2,
    holdDurationMs: 0,
    cooldownMs: 5000,
    label: 'Press E · Chime the Downtown Post Clock',
    effect: 'CHIME',
    title: 'Downtown Post Clock Westminster Chime',
    subtitle: 'F Street & 1st Street Hospitality Corner',
    toast: 'Bong-bong-bong! Classic Westminster clock chimes echo down F Street!',
    tone: 'gold',
  });

  let minAngle = initMinAngle;
  let hourAngle = initHourAngle;

  kit.animate((s) => {
    const dt = Math.min(Math.max(s.dt, 0), 0.1);
    const boost = Math.max(0, Number(s.activeBoost) || 0);

    const minDelta = dt * (0.45 + boost * 7.8);
    minAngle += minDelta;
    hourAngle += minDelta / 12;

    const mSin = Math.sin(minAngle);
    const mCos = Math.cos(minAngle);
    const hSin = Math.sin(hourAngle);
    const hCos = Math.cos(hourAngle);

    frontMinHand.setPos(clkX + mSin * 0.10, dialY + mCos * 0.10, clkZ + 0.195);
    frontMinHand.setRot(0, 0, -minAngle);

    frontHourHand.setPos(clkX + hSin * 0.065, dialY + hCos * 0.065, clkZ + 0.202);
    frontHourHand.setRot(0, 0, -hourAngle);

    backMinHand.setPos(clkX - mSin * 0.10, dialY + mCos * 0.10, clkZ - 0.195);
    backMinHand.setRot(0, 0, minAngle);

    backHourHand.setPos(clkX - hSin * 0.065, dialY + hCos * 0.065, clkZ - 0.202);
    backHourHand.setRot(0, 0, hourAngle);
  });
}
