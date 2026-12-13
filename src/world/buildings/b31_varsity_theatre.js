/**
 * B31: Historic Varsity Theatre (616 2nd St., Downtown Davis).
 * 1950 Streamline Moderne cinema featuring a full 16.4m socketed storefront,
 * towering vertical neon "VARSITY" blade spire with speed bands & beacons
 * above the 9.8m roofline, wrap-around trapezoidal backlit marquee with
 * animated chaser bulbs, recessed sunburst terrazzo ticket lobby with round
 * glass/brass ticket booth, 4 illuminated movie poster vitrines, velvet-rope
 * stanchions, and upper cinema clerestory louver wings.
 *
 * Pure BuildingKit module — zero `'three'` imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B31_VARSITY_THEATRE',
  slug: 'b31_varsity_theatre',
  name: 'Historic Varsity Theatre (616 2nd St.)',
  district: 'DOWNTOWN_DAVIS',
  campusId: null,
  origin: Object.freeze({ x: 793.25, z: -151.75, yaw: -2.9223 }),
  detailRadius: 175,
  architecturalStyle: '1950 Streamline Moderne Cinema Blade Spire & Neon Marquee',
  references: Object.freeze([
    'https://www.varsitytheatre.org/',
    'https://localwiki.org/davis/Varsity_Theatre',
  ]),
});

/** @param {import('./types.js').BuildingKit} kit */
export function build(kit) {
  const m = kit.mats;
  const noSolid = { solid: false };

  /**
   * Place a non-solid structural box whose rear face sockets cleanly to lzBack
   * (-1.4m inside the 9.8m Varsity Theatre auditorium shell) so there is zero
   * air gap from any viewing angle.
   * @param {number} w
   * @param {number} h
   * @param {number} lx
   * @param {number} ly
   * @param {number} lzFront
   * @param {import('./types.js').MaterialKey} mat
   * @param {number} [lzBack]
   */
  function socketBox(w, h, lx, ly, lzFront, mat, lzBack = -1.4) {
    const d = lzFront - lzBack;
    const lz = (lzFront + lzBack) * 0.5;
    return kit.box(w, h, d, lx, ly, lz, mat, noSolid);
  }

  // =========================================================================
  // 1. FULL 16.4M FRONTAGE: TERRAZZO SUNBURST LOBBY, PIERS & VESTIBULE CHEEKS
  //    All colliders strictly inside lx in [-7.6 .. 7.6], lz in [0.1 .. 2.45]
  // =========================================================================

  // Full 16.4m terrazzo forecourt apron (socketed to -1.4m) & lobby sandstone carpet
  socketBox(16.4, 0.08, 0, 0.04, 2.24, m.concreteDark);
  kit.box(7.4, 0.02, 2.14, 0, 0.085, 1.13, m.sandstone, noSolid);

  // Sunburst terrazzo rays fanning across the recessed lobby from the ticket booth
  const sunburstAngles = [-0.9, -0.6, -0.3, 0, 0.3, 0.6, 0.9];
  for (let i = 0; i < sunburstAngles.length; i++) {
    const angle = sunburstAngles[i];
    const rayMat = i % 2 === 0 ? m.gold : m.terracotta;
    const rayLen = 1.18;
    const midDist = 0.62;
    kit.box(
      0.13,
      0.012,
      rayLen,
      Math.sin(angle) * midDist,
      0.098,
      1.38 - Math.cos(angle) * midDist,
      rayMat,
      { ...noSolid, ry: -angle },
    );
  }
  for (const sx of [-1, 1]) {
    kit.box(0.12, 0.012, 0.96, sx * 1.32, 0.098, 1.72, m.gold, {
      ...noSolid,
      ry: sx * 0.58,
    });
  }

  // Concentric brass terrazzo medallion rings around the round ticket booth
  kit.ring(0.68, 0.78, 0, 0.101, 1.38, m.goldMetal, {
    ...noSolid,
    rx: -Math.PI / 2,
    segs: 24,
  });
  kit.ring(0.92, 1.0, 0, 0.101, 1.38, m.goldMetal, {
    ...noSolid,
    rx: -Math.PI / 2,
    segs: 28,
  });

  // Outer structural side return piers (lx = +-7.80 -> spans full +-8.20m) & wing walls
  for (const sx of [-1, 1]) {
    // Full-height outer return pier (0 .. 9.85m), socketed back to lz = -1.4m
    socketBox(0.8, 9.85, sx * 7.8, 4.925, 0.76, m.stucco);
    socketBox(0.42, 9.8, sx * 7.99, 4.9, 0.82, m.teal);
    socketBox(0.84, 0.98, sx * 7.8, 0.49, 0.8, m.concreteDark);

    // Ground-floor streetfront showcase wing wall (lx in +-4.15 .. +-7.45)
    socketBox(3.3, 4.6, sx * 5.8, 2.3, 0.64, m.stucco);
    socketBox(3.34, 0.96, sx * 5.8, 0.48, 0.7, m.concreteDark);
    socketBox(3.38, 0.08, sx * 5.8, 0.98, 0.74, m.steel);
    socketBox(3.34, 0.44, sx * 5.8, 3.4, 0.7, m.teal);

    // Fluted Streamline Moderne entry pier flanking the central lobby
    socketBox(0.74, 5.25, sx * 4.15, 2.625, 0.88, m.teal);
    for (const bandY of [0.98, 2.28, 3.35, 4.68]) {
      socketBox(0.8, 0.09, sx * 4.15, bandY, 0.92, m.steel);
    }

    // Recessed vestibule cheeks stepping inward toward the glass entry doors
    socketBox(0.56, 3.38, sx * 3.66, 1.69, 0.6, m.stucco);
    socketBox(0.34, 3.35, sx * 2.08, 1.675, 0.4, m.teal);
    socketBox(0.38, 0.08, sx * 2.08, 2.38, 0.44, m.steel);

    // Ground wing & entry pier colliders strictly inside lx in [-7.6..7.6], lz in [0.1..2.45]
    kit.collide(sx * 5.8, 0.45, 3.6, 0.7, 5.4);
    kit.collide(sx * 4.15, 0.5, 0.72, 0.8, 5.4);
  }

  // Recessed cinema lobby backdrop, backlit interior glow, glazed doors & brass handles
  socketBox(7.8, 4.65, 0, 2.325, 0.14, m.concreteDark);
  kit.box(3.84, 3.0, 0.08, 0, 1.58, 0.17, m.windowWarm, noSolid);
  kit.box(3.88, 3.08, 0.1, 0, 1.62, 0.22, m.glass, noSolid);
  kit.box(3.92, 0.1, 0.14, 0, 2.36, 0.24, m.darkMetal, noSolid);
  kit.box(3.84, 0.1, 0.1, 0, 3.1, 0.28, m.neonGold, noSolid);
  for (const mx of [-1.88, -0.94, 0, 0.94, 1.88]) {
    kit.box(0.08, 3.08, 0.14, mx, 1.62, 0.24, m.darkMetal, noSolid);
  }
  for (const hx of [-0.76, -0.18, 0.18, 0.76]) {
    kit.cyl(0.022, 0.022, 0.72, hx, 1.24, 0.3, m.goldMetal, {
      ...noSolid,
      segs: 8,
    });
  }

  // =========================================================================
  // 2. UPPER STREAMLINE MODERNE STEPPED WING WALLS, LOUVER WINGS & CORNICE
  //    Socketed cleanly back to lz = -1.4m and rising to the 9.8m roofline
  // =========================================================================

  // Central pylon backing wall & teal speed ribs tying the spire to the 9.8m body
  socketBox(3.7, 6.05, 0, 7.525, 0.58, m.stucco);
  for (const sx of [-1, 1]) {
    socketBox(0.34, 5.8, sx * 1.55, 7.4, 0.68, m.teal);
  }

  // Full 16.4m horizontal Streamline Moderne speed bands & 9.8m cornice returns
  socketBox(16.44, 0.14, 0, 4.66, 0.88, m.steel);
  socketBox(16.44, 0.12, 0, 8.95, 0.76, m.teal);
  socketBox(16.46, 0.12, 0, 9.55, 0.84, m.steel);
  socketBox(16.42, 0.26, 0, 9.79, 0.8, m.stuccoTrim);

  // Upper stepped wing walls, stepped parapets & cinema clerestory louver wings
  for (const sx of [-1, 1]) {
    const wx = sx * 4.65;
    socketBox(5.7, 5.06, wx, 7.03, 0.42, m.stucco);
    socketBox(2.9, 0.26, sx * 6.75, 10.02, 0.72, m.stuccoTrim);
    socketBox(2.3, 0.32, sx * 2.9, 10.05, 0.66, m.stuccoTrim);

    // Clerestory hood & sill projections socketed to -1.4m
    socketBox(4.4, 0.14, wx, 8.22, 0.72, m.stuccoTrim);
    socketBox(4.4, 0.14, wx, 5.78, 0.72, m.stuccoTrim);
    kit.box(4.44, 0.06, 0.14, wx, 8.22, 0.68, m.steel, noSolid);
    kit.box(4.44, 0.06, 0.14, wx, 5.78, 0.68, m.steel, noSolid);

    // Glowing clerestory window band & vertical/horizontal louver fins
    kit.box(3.96, 2.2, 0.08, wx, 7.0, 0.45, m.windowWarm, noSolid);
    kit.box(4.02, 2.24, 0.04, wx, 7.0, 0.49, m.glass, noSolid);
    for (const offset of [-1.6, -0.8, 0, 0.8, 1.6]) {
      kit.box(0.1, 2.3, 0.28, wx + offset, 7.0, 0.56, m.teal, noSolid);
    }
    for (const railY of [6.5, 7.5]) {
      kit.box(4.16, 0.07, 0.18, wx, railY, 0.62, m.steel, noSolid);
    }
  }

  // =========================================================================
  // 3. ICONIC STREAMLINE MODERNE VERTICAL NEON "VARSITY" BLADE SPIRE
  //    Parapet tie-in to y = 9.8m + stepped speed bands & beacons above 10..13m
  // =========================================================================

  // Tall teal blade fin & stucco backing rib socketed back to lz = -1.4m
  socketBox(0.44, 6.9, 0, 8.25, 1.48, m.teal);
  socketBox(0.68, 6.2, 0, 8.0, 0.88, m.stucco);
  kit.box(0.14, 6.5, 0.12, 0, 8.4, 1.52, m.neonRed, noSolid);
  kit.box(0.06, 6.2, 0.08, -0.24, 8.35, 1.18, m.neonGold, noSolid);
  kit.box(0.06, 6.2, 0.08, 0.24, 8.35, 1.18, m.neonGold, noSolid);

  // Stepped Art Deco speed wings & mast above 10..13m
  socketBox(1.5, 0.14, 0, 10.5, 1.48, m.stuccoTrim);
  socketBox(1.56, 0.07, 0, 10.58, 1.5, m.steel);
  kit.box(1.14, 0.14, 1.38, 0, 10.95, 0.78, m.stuccoTrim, noSolid);
  kit.box(1.2, 0.07, 1.42, 0, 11.03, 0.78, m.steel, noSolid);
  kit.box(0.78, 0.14, 1.16, 0, 11.4, 0.78, m.stuccoTrim, noSolid);

  kit.ring(0.2, 0.3, 0, 11.78, 0.78, m.neonGold, {
    ...noSolid,
    rx: -Math.PI / 2,
    segs: 16,
  });
  kit.cyl(0.035, 0.085, 1.15, 0, 12.28, 0.78, m.steel, { ...noSolid, segs: 10 });

  // Secondary spire collar beacon & glowing top neon-red beacon orb (12.0..12.9m)
  const collarBeacon = kit.sphere(0.09, 0, 12.02, 0.78, m.neonGold, {
    dynamic: true,
    solid: false,
    segs: 10,
  });
  const spireBeacon = kit.sphere(0.15, 0, 12.92, 0.78, m.neonRed, {
    dynamic: true,
    solid: false,
    segs: 12,
  });

  // Seven vertical neon-gold letter blocks ("V-A-R-S-I-T-Y") down the spire
  /** @type {Array<{ handle: import('./types.js').MeshHandle, index: number }>} */
  const bladeLetters = [];
  for (let i = 0; i < 7; i++) {
    const ly = 10.15 - i * 0.7;
    const handle = kit.box(0.48, 0.36, 0.44, 0, ly, 1.18, m.neonGold, {
      dynamic: true,
      solid: false,
    });
    bladeLetters.push({ handle, index: i });
  }

  // =========================================================================
  // 4. WRAP-AROUND TRAPEZOIDAL ILLUMINATED MARQUEE & ANIMATED CHASER BULBS
  // =========================================================================

  // Canopy deck socketed back to lz = -1.4m + trapezoidal soffit & backlit underside
  socketBox(9.04, 0.26, 0, 3.35, 1.35, m.teal);
  kit.box(5.24, 0.26, 0.96, 0, 3.35, 1.65, m.teal, noSolid);
  const wingAngle = 0.702;
  for (const sx of [-1, 1]) {
    kit.box(2.15, 0.26, 1.3, sx * 3.18, 3.35, 1.18, m.teal, {
      ...noSolid,
      ry: sx * wingAngle,
    });
    // Marquee side return cheeks socketed to lz = -1.4m
    socketBox(0.22, 0.94, sx * 4.06, 3.82, 0.78, m.teal);
  }
  kit.box(4.64, 0.08, 1.44, 0, 3.21, 1.24, m.windowWarm, noSolid);
  for (const sx of [-1, 1]) {
    kit.box(0.08, 0.04, 1.4, sx * 1.45, 3.17, 1.24, m.goldMetal, noSolid);
  }

  // Wrap-around backlit marquee fascia boards & neon-red top/bottom moldings
  kit.box(5.04, 0.94, 0.16, 0, 3.82, 2.04, m.white, noSolid);
  kit.box(5.16, 0.1, 0.22, 0, 4.3, 2.06, m.neonRed, noSolid);
  kit.box(5.16, 0.1, 0.22, 0, 3.34, 2.06, m.neonRed, noSolid);
  for (const sx of [-1, 1]) {
    const ry = sx * wingAngle;
    kit.box(2.08, 0.9, 0.14, sx * 3.28, 3.82, 1.38, m.white, { ...noSolid, ry });
    kit.box(2.12, 0.1, 0.18, sx * 3.28, 4.28, 1.4, m.neonRed, { ...noSolid, ry });
    kit.box(2.12, 0.1, 0.18, sx * 3.28, 3.36, 1.4, m.neonRed, { ...noSolid, ry });
  }

  // Brushed-steel marquee roof cap & socketed upper header tie-in
  kit.box(5.2, 0.12, 1.0, 0, 4.38, 1.62, m.steel, noSolid);
  socketBox(8.44, 0.14, 0, 4.38, 1.28, m.steel);
  kit.box(2.84, 0.56, 0.16, 0, 4.68, 1.88, m.darkMetal, noSolid);
  socketBox(2.84, 0.56, 0, 4.68, 1.84, m.teal);

  // Backlit Varsity marquee sign, double-feature header & angled wing signs
  kit.sign('VARSITY', 'HISTORIC 1950 THEATRE • 616 2ND ST.', 4.65, 0.72, 0, 3.82, 2.13, {
    bg: '#fff8e7',
    fg: '#b81d24',
    subColor: '#173e43',
    border: '#d4a017',
    emissive: true,
  });
  kit.sign('DOUBLE FEATURE', 'MIDNIGHT ARTHOUSE • NOW PLAYING', 2.64, 0.44, 0, 4.68, 1.97, {
    bg: '#13242b',
    fg: '#ffd24d',
    subColor: '#ff5252',
    border: '#e04f3e',
    emissive: true,
  });
  for (const sx of [-1, 1]) {
    kit.sign('NOW SHOWING', 'INDIE CINEMA', 1.6, 0.62, sx * 3.34, 3.82, 1.45, {
      ry: sx * wingAngle,
      bg: '#fff8e7',
      fg: '#173e43',
      subColor: '#b81d24',
      border: '#d4a017',
      emissive: true,
    });
  }

  // Sixteen animated chaser bulbs wrapping continuously across wings & front soffit
  /** @type {Array<{ handle: import('./types.js').MeshHandle, index: number }>} */
  const chaserBulbs = [];
  /** @type {Array<[number, number]>} */
  const bulbCoords = [];
  for (const t of [0.78, 0.5, 0.22]) {
    bulbCoords.push([-2.5 - t * 1.56, 2.04 - t * 1.32]);
  }
  for (let i = 0; i < 10; i++) {
    bulbCoords.push([-2.16 + i * 0.48, 2.09]);
  }
  for (const t of [0.22, 0.5, 0.78]) {
    bulbCoords.push([2.5 + t * 1.56, 2.04 - t * 1.32]);
  }
  for (let i = 0; i < bulbCoords.length; i++) {
    const [bx, bz] = bulbCoords[i];
    const handle = kit.sphere(0.055, bx, 3.27, bz, m.neonGold, {
      dynamic: true,
      solid: false,
      segs: 8,
    });
    chaserBulbs.push({ handle, index: i });
  }

  // =========================================================================
  // 5. ROUND TERRAZZO BOX-OFFICE TICKET BOOTH WITH BRASS SPEAK-HOLE
  // =========================================================================

  kit.cyl(0.59, 0.59, 0.12, 0, 0.14, 1.38, m.goldMetal, { ...noSolid, segs: 20 });
  kit.cyl(0.56, 0.57, 0.92, 0, 0.66, 1.38, m.sandstone, { ...noSolid, segs: 20 });
  kit.cyl(0.52, 0.52, 1.18, 0, 1.71, 1.38, m.glass, { ...noSolid, segs: 20 });
  kit.cyl(0.38, 0.38, 1.06, 0, 1.69, 1.38, m.windowWarm, { ...noSolid, segs: 16 });
  for (const ma of [-0.62, 0.62, -2.52, 2.52]) {
    kit.cyl(0.022, 0.022, 1.18, Math.sin(ma) * 0.51, 1.71, 1.38 + Math.cos(ma) * 0.51, m.goldMetal, {
      ...noSolid,
      segs: 8,
    });
  }
  kit.cyl(0.62, 0.55, 0.22, 0, 2.41, 1.38, m.teal, { ...noSolid, segs: 20 });
  kit.cyl(0.46, 0.54, 0.12, 0, 2.56, 1.38, m.steel, { ...noSolid, segs: 20 });
  kit.ring(0.06, 0.11, 0, 1.62, 1.91, m.goldMetal, { ...noSolid, segs: 14 });
  kit.sphere(0.055, 0, 1.62, 1.9, m.bronze, { ...noSolid, segs: 10 });
  kit.box(0.56, 0.06, 0.22, 0, 1.13, 1.9, m.goldMetal, noSolid);
  kit.collide(0, 1.38, 1.18, 1.18, 2.6, { circleRadius: 0.6 });

  // =========================================================================
  // 6. FOUR ILLUMINATED MOVIE POSTER VITRINES (LOBBY & WING SHOWCASE BAYS)
  // =========================================================================

  const vitrines = [
    { lx: -2.85, lz: 0.25, posterMat: m.hotRed, collideLobby: true },
    { lx: 2.85, lz: 0.25, posterMat: m.navy, collideLobby: true },
    { lx: -5.8, lz: 0.74, posterMat: m.teal, collideLobby: false },
    { lx: 5.8, lz: 0.74, posterMat: m.ochre, collideLobby: false },
  ];
  for (const v of vitrines) {
    kit.box(1.44, 1.94, 0.22, v.lx, 1.72, v.lz, m.darkMetal, noSolid);
    kit.box(1.32, 1.8, 0.06, v.lx, 1.72, v.lz + 0.09, m.goldMetal, noSolid);
    kit.box(1.22, 1.66, 0.06, v.lx, 1.72, v.lz + 0.1, m.windowWarm, noSolid);
    kit.box(0.96, 1.36, 0.04, v.lx, 1.66, v.lz + 0.13, v.posterMat, noSolid);
    kit.box(0.86, 0.16, 0.045, v.lx, 2.43, v.lz + 0.13, m.neonGold, noSolid);
    kit.box(1.26, 1.7, 0.03, v.lx, 1.72, v.lz + 0.15, m.glass, noSolid);
    if (v.collideLobby) {
      kit.collide(v.lx, 0.28, 1.44, 0.28, 2.7);
    }
  }

  // =========================================================================
  // 7. VELVET-ROPE STANCHIONS (LEFT & RIGHT QUEUE LANES)
  // =========================================================================

  for (const sx of [-1, 1]) {
    for (const offset of [1.15, 2.15]) {
      const px = sx * offset;
      kit.cyl(0.14, 0.15, 0.04, px, 0.1, 1.95, m.goldMetal, { ...noSolid, segs: 12 });
      kit.cyl(0.032, 0.048, 0.86, px, 0.54, 1.95, m.goldMetal, {
        ...noSolid,
        segs: 12,
      });
      kit.sphere(0.055, px, 1.01, 1.95, m.goldMetal, { ...noSolid, segs: 10 });
    }
    kit.cyl(0.028, 0.028, 0.98, sx * 1.65, 0.84, 1.95, m.hotRed, {
      ...noSolid,
      rz: Math.PI / 2,
      segs: 10,
    });
    kit.collide(sx * 1.65, 1.95, 1.24, 0.3, 1.05);
  }

  // =========================================================================
  // 8. CINEMA LIGHTING & DOUBLE-FEATURE INTERACTION
  // =========================================================================

  kit.light(0xffd28a, 1.5, 16, 0, 3.05, 1.55);
  kit.light(0xff5c4d, 1.1, 16, 0, 8.2, 1.75);

  kit.interact({
    id: 'VARSITY_DOUBLE_FEATURE',
    lx: 0,
    ly: 0,
    lz: 3.1,
    radius: 3.2,
    holdDurationMs: 0,
    cooldownMs: 5000,
    label: 'Press E · Catch Midnight Arthouse Double-Feature',
    effect: 'SHOWCASE',
    title: 'Midnight Arthouse Screening',
    subtitle: 'Historic 1950 Varsity Theatre • 616 2nd St.',
    toast: 'Grabbed buttered popcorn & caught a midnight indie double-feature at Varsity Theatre!',
    tone: 'gold',
  });

  // =========================================================================
  // 9. MARQUEE CHASER BULBS & BLADE SPIRE ANIMATION
  // =========================================================================

  kit.animate((s) => {
    const boost = Math.max(0, Number(s.activeBoost) || 0);
    const night = Math.max(0, Math.min(1, Number(s.nightFactor) || 0));

    for (const bulb of chaserBulbs) {
      const wave = 0.5 + 0.5 * Math.sin(s.time * (5.5 + boost * 6.0) - bulb.index * 0.72);
      const scale = (0.55 + 0.75 * wave) * (0.85 + night * 0.25 + boost * 0.25);
      bulb.handle.setScale(scale, scale, scale);
    }

    for (const letter of bladeLetters) {
      const shimmer =
        0.95 +
        0.07 * Math.sin(s.time * 4.0 - letter.index * 0.55) +
        boost * 0.14 * (0.5 + 0.5 * Math.sin(s.time * 10.0 - letter.index * 0.8));
      letter.handle.setScale(shimmer, 1, shimmer);
    }

    const beaconPulse =
      0.88 +
      0.24 * (0.5 + 0.5 * Math.sin(s.time * (3.2 + boost * 5.0))) +
      night * 0.12 +
      boost * 0.25;
    spireBeacon.setScale(beaconPulse, beaconPulse, beaconPulse);

    const collarPulse =
      0.92 +
      0.16 * (0.5 + 0.5 * Math.cos(s.time * (4.0 + boost * 5.0))) +
      night * 0.1;
    collarBeacon.setScale(collarPulse, collarPulse, collarPulse);
  });
}
