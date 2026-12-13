/**
 * B02: Peter J. Shields Library (campusId: 247) — Full-Scale 1:1 Walkable Interior Rework.
 * Four-wing Classical Modernist & Teal Glass-Block courtyard complex with walkable ground floor:
 *  1. 1940 North Main Quad Wing (h = 15.85m) with Walk-Through North Portal,
 *     North-West & North-East Main Reading Rooms, Special Collections & Map Room,
 *     and iconic semicircular faceted teal-and-glass-block drum tower facing Bookhead
 *  2. 1990 West Main Entrance & Scholars Colonnade Wing (h = 16.2m) with 22m-wide
 *     bike-portico breezeway, fluted limestone colonnade, RFID security gates,
 *     Circulation & Course Reserves Desk, walkable semicircular West Glass Rotunda,
 *     and 24-Hour Study Hall
 *  3. East 5-Story Research Stacks Wing (h = 17.4m) with parallel ground bookstack aisles
 *     & South Arboretum Reading Wing (h = 15.85m) with Walk-Through South Portal
 *  4. Open-Air 60m x 28m Interior Reading Courtyard with sandstone tree planters,
 *     scholar tables, carved book-relief stele, rotating brass armillary sphere,
 *     and 24-Hour Finals Study Espresso Cart (CAFFEINE boost)
 *
 * Pure BuildingKit module — zero `'three'` imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B02_SHIELDS_LIBRARY',
  slug: 'b02_shields_library',
  name: 'Peter J. Shields Library',
  district: 'CENTRAL_CAMPUS',
  campusId: 247,
  origin: Object.freeze({ x: 35.0, z: 240.0, yaw: 0.2189 }),
  detailRadius: 380,
  architecturalStyle: '1940 Classical Modernist & 1990 Teal Glass-Block Courtyard Complex',
  references: Object.freeze([
    'https://events.library.ucdavis.edu/shields_library',
    'https://library.ucdavis.edu/library/peter-j-shields-library/',
    'https://lettersandsciencemag.ucdavis.edu/arts-humanities/uc-davis-alum-reflects-on-art-history',
  ]),
});

const NO_SOLID = Object.freeze({ solid: false });
const NO_SHADOW = Object.freeze({ solid: false, castShadow: false });
const GROUND_H = 5.4;
const WALL_THICK = 0.55;

/**
 * Places an axis-aligned box where `w` runs along the wall axis and `d` runs perpendicular to it.
 * @param {import('./types.js').BuildingKit} kit
 * @param {'x' | 'z'} axis
 * @param {number} along
 * @param {number} ly
 * @param {number} across
 * @param {number} wAlong
 * @param {number} h
 * @param {number} dAcross
 * @param {import('./types.js').MaterialKey} mat
 * @param {import('./types.js').MeshOpts} [opts]
 */
function wallBox(kit, axis, along, ly, across, wAlong, h, dAcross, mat, opts) {
  if (axis === 'x') {
    kit.box(wAlong, h, dAcross, along, ly, across, mat, opts);
  } else {
    kit.box(dAcross, h, wAlong, across, ly, along, mat, opts);
  }
}

/**
 * Builds a 5.4m-tall ground-floor perimeter or partition wall along X or Z with
 * solid piers, 0.95m brick/oak sills, transparent m.glass windows, and unobstructed doorways.
 * @param {import('./types.js').BuildingKit} kit
 * @param {'x' | 'z'} axis
 * @param {number} fixedCoord
 * @param {number} start
 * @param {number} end
 * @param {{
 *   exteriorDir?: -1 | 0 | 1,
 *   openings?: ReadonlyArray<{ a: number, b: number, oakFrame?: boolean }>,
 * }} [opts]
 */
function buildSegmentedWall(kit, axis, fixedCoord, start, end, opts = {}) {
  const m = kit.mats;
  const extDir = opts.exteriorDir ?? 0;
  const isExt = extDir !== 0;
  const openings = (opts.openings ?? []).toSorted((p, q) => p.a - q.a);
  const pierThick = axis === 'x' ? 0.64 : 0.62;
  const pierHeight = axis === 'x' ? GROUND_H : 5.39;
  const sillMat = isExt ? m.brick : m.wood;
  const sillLedgeMat = isExt ? m.stuccoTrim : m.woodLight;
  const pierMat = isExt ? m.stuccoTrim : m.wood;
  const headerMat = isExt ? m.brick : m.stucco;

  /** @param {number} pos @param {boolean} oak */
  const addPier = (pos, oak) => {
    wallBox(kit, axis, pos, GROUND_H * 0.5, fixedCoord, 0.64, pierHeight, pierThick, oak ? m.wood : pierMat, {
      solid: true,
      collideH: GROUND_H,
    });
  };

  /** @param {number} a @param {number} b */
  const addWindowSpan = (a, b) => {
    const span = b - a;
    if (span <= 0.15) return;
    const mid = (a + b) * 0.5;
    if (isExt) {
      wallBox(kit, axis, mid, 0.375, fixedCoord + extDir * 0.04, span, 0.75, 0.62, m.sandstone, NO_SOLID);
    }
    wallBox(kit, axis, mid, 0.475, fixedCoord, span, 0.95, WALL_THICK, sillMat, {
      solid: true,
      collideH: GROUND_H,
    });
    wallBox(kit, axis, mid, 0.99, fixedCoord, span + 0.04, 0.12, 0.62, sillLedgeMat, NO_SHADOW);
    wallBox(kit, axis, mid, 2.725, fixedCoord, span, 3.45, 0.14, m.glass, NO_SHADOW);
    if (span > 2.6) {
      wallBox(kit, axis, mid, 2.725, fixedCoord, 0.14, 3.45, 0.2, m.teal, NO_SHADOW);
    }
    wallBox(kit, axis, mid, 4.925, fixedCoord, span, 0.95, WALL_THICK, headerMat, NO_SOLID);
  };

  /** @param {number} segStart @param {number} segEnd @param {boolean} skipStartPier @param {boolean} skipEndPier */
  const addSolidSegment = (segStart, segEnd, skipStartPier, skipEndPier) => {
    const segLen = segEnd - segStart;
    if (segLen <= 0.1) return;
    if (segLen <= 1.8) {
      const mid = (segStart + segEnd) * 0.5;
      wallBox(kit, axis, mid, GROUND_H * 0.5, fixedCoord, segLen, pierHeight, pierThick, pierMat, {
        solid: true,
        collideH: GROUND_H,
      });
      if (isExt) {
        wallBox(kit, axis, mid, 0.375, fixedCoord + extDir * 0.04, segLen, 0.75, 0.64, m.sandstone, NO_SOLID);
      }
      return;
    }

    let innerA = segStart;
    let innerB = segEnd;
    if (!skipStartPier) {
      addPier(segStart + 0.32, false);
      innerA += 0.64;
    } else {
      innerA += 0.32;
    }
    if (!skipEndPier) {
      addPier(segEnd - 0.32, false);
      innerB -= 0.64;
    } else {
      innerB -= 0.32;
    }

    const innerSpan = innerB - innerA;
    if (innerSpan <= 0.4) return;
    const bays = Math.max(1, Math.round(innerSpan / 4.8));
    const bayStep = innerSpan / bays;
    for (let i = 0; i < bays; i++) {
      const ba = innerA + i * bayStep;
      const bb = innerA + (i + 1) * bayStep;
      const wStart = i === 0 ? ba : ba + 0.28;
      const wEnd = i === bays - 1 ? bb : bb - 0.28;
      addWindowSpan(wStart, wEnd);
      if (i < bays - 1) {
        wallBox(kit, axis, bb, GROUND_H * 0.5, fixedCoord, 0.56, pierHeight, pierThick, pierMat, {
          solid: true,
          collideH: GROUND_H,
        });
      }
    }
  };

  let cursor = start;
  let prevWasOpening = false;
  for (const op of openings) {
    addSolidSegment(cursor, op.a, prevWasOpening, true);
    const frameMat = op.oakFrame ? m.wood : m.stuccoTrim;
    addPier(op.a - 0.32, Boolean(op.oakFrame));
    addPier(op.b + 0.32, Boolean(op.oakFrame));
    const opMid = (op.a + op.b) * 0.5;
    const opW = op.b - op.a;
    // Transom & header only at ly = 4.0..5.4m (zero ground collider across the doorway)
    wallBox(kit, axis, opMid, 4.02, fixedCoord, opW + 0.1, 0.12, 0.6, m.teal, NO_SHADOW);
    wallBox(kit, axis, opMid, 4.46, fixedCoord, opW, 0.8, 0.14, m.glass, NO_SHADOW);
    wallBox(kit, axis, opMid, 5.125, fixedCoord, opW + 0.2, 0.55, 0.62, frameMat, NO_SOLID);
    cursor = op.b;
    prevWasOpening = true;
  }
  addSolidSegment(cursor, end, prevWasOpening, false);
}

/**
 * Convenience wrapper for X-aligned ground walls at fixed `zWall`.
 * @param {import('./types.js').BuildingKit} kit
 * @param {number} zWall
 * @param {number} x0
 * @param {number} x1
 * @param {{ exteriorDir?: -1 | 0 | 1, openings?: ReadonlyArray<{ a: number, b: number, oakFrame?: boolean }> }} [opts]
 */
function addWallX(kit, zWall, x0, x1, opts) {
  buildSegmentedWall(kit, 'x', zWall, x0, x1, opts);
}

/**
 * Convenience wrapper for Z-aligned ground walls at fixed `xWall`.
 * @param {import('./types.js').BuildingKit} kit
 * @param {number} xWall
 * @param {number} z0
 * @param {number} z1
 * @param {{ exteriorDir?: -1 | 0 | 1, openings?: ReadonlyArray<{ a: number, b: number, oakFrame?: boolean }> }} [opts]
 */
function addWallZ(kit, xWall, z0, z1, opts) {
  buildSegmentedWall(kit, 'z', xWall, z0, z1, opts);
}

/**
 * Adds a UC Davis Shields oak study table with teal-backed chairs, tabletop banker's lamps,
 * suspended ceiling pendant reading lamps, and a tight furniture collider.
 * Modeled after `src/world/shields.js`.
 * @param {import('./types.js').BuildingKit} kit
 * @param {number} lx
 * @param {number} lz
 * @param {{ length?: number, rotY?: number }} [opts]
 */
function addShieldsStudyTable(kit, lx, lz, opts = {}) {
  const m = kit.mats;
  const length = opts.length ?? 4.6;
  const ry = opts.rotY ?? 0;
  const rotated = Math.abs(Math.sin(ry)) > 0.7;
  const dx = (ax, az) => lx + ax * Math.cos(ry) + az * Math.sin(ry);
  const dz = (ax, az) => lz - ax * Math.sin(ry) + az * Math.cos(ry);

  // Oak tabletop & trestle legs
  kit.box(length, 0.11, 1.15, lx, 0.78, lz, m.woodLight, { ...NO_SOLID, ry });
  for (const end of [-length * 0.42, length * 0.42]) {
    kit.box(0.18, 0.72, 0.92, dx(end, 0), 0.36, dz(end, 0), m.wood, { ...NO_SHADOW, ry });
  }

  // Six wooden chairs with signature Shields-teal backs
  const seatOff = length * 0.32;
  for (const side of [-1, 1]) {
    for (const off of [-seatOff, 0, seatOff]) {
      kit.box(0.46, 0.42, 0.44, dx(off, side * 0.78), 0.25, dz(off, side * 0.78), m.wood, { ...NO_SHADOW, ry });
      kit.box(0.48, 0.48, 0.08, dx(off, side * 0.98), 0.68, dz(off, side * 0.98), m.teal, { ...NO_SHADOW, ry });
    }
  }

  // Two glowing tabletop banker's lamps + two suspended ceiling pendant lamps
  for (const off of [-length * 0.28, length * 0.28]) {
    const px = dx(off, 0);
    const pz = dz(off, 0);
    kit.cyl(0.04, 0.07, 0.26, px, 0.96, pz, m.goldMetal, { ...NO_SHADOW, segs: 8 });
    kit.box(0.32, 0.14, 0.2, px, 1.12, pz, m.teal, { ...NO_SHADOW, ry });
    kit.box(0.24, 0.08, 0.14, px, 1.04, pz, m.windowWarm, NO_SHADOW);

    kit.cyl(0.025, 0.025, 1.0, px, 4.7, pz, m.darkMetal, { ...NO_SHADOW, segs: 6 });
    kit.cyl(0.42, 0.46, 0.18, px, 4.14, pz, m.windowWarm, { ...NO_SHADOW, segs: 12 });
    kit.cyl(0.46, 0.5, 0.09, px, 4.24, pz, m.teal, { ...NO_SHADOW, segs: 12 });
  }

  kit.collide(lx, lz, rotated ? 2.25 : length, rotated ? length : 2.25, 0.95);
}

/**
 * Adds a double-sided library bookstack row with oak frame, shelves, colorful book runs,
 * and a tight collider.
 * @param {import('./types.js').BuildingKit} kit
 * @param {number} lx
 * @param {number} lz
 * @param {number} length
 * @param {{ rotY?: number, seed?: number }} [opts]
 */
function addBookstack(kit, lx, lz, length, opts = {}) {
  const m = kit.mats;
  const ry = opts.rotY ?? 0;
  const seed = opts.seed ?? 0;
  const rotated = Math.abs(Math.sin(ry)) > 0.7;
  const dx = (ax, az) => lx + ax * Math.cos(ry) + az * Math.sin(ry);
  const dz = (ax, az) => lz - ax * Math.sin(ry) + az * Math.cos(ry);
  const bookMats = [m.navy, m.terracotta, m.teal, m.ochre, m.espresso, m.pubGreen];

  // Central spine & oak end panels
  kit.box(length - 0.16, 2.4, 0.14, lx, 1.2, lz, m.wood, { ...NO_SOLID, ry });
  for (const end of [-length * 0.5 + 0.08, length * 0.5 - 0.08]) {
    kit.box(0.16, 2.46, 0.84, dx(end, 0), 1.23, dz(end, 0), m.wood, { ...NO_SOLID, ry });
  }

  // Four shelf tiers & colorful book runs
  const runs = Math.max(3, Math.round(length / 1.5));
  const runW = (length - 0.44) / runs;
  for (let k = 0; k < 4; k++) {
    const sy = 0.2 + k * 0.58;
    kit.box(length - 0.24, 0.06, 0.78, lx, sy, lz, m.woodLight, { ...NO_SHADOW, ry });
    if (k === 3) break;
    for (let j = 0; j < runs; j++) {
      const bx = -length * 0.5 + 0.22 + (j + 0.5) * runW;
      const bh = 0.36 + ((j + k) % 3) * 0.05;
      const mat = bookMats[(k * 3 + j + seed) % bookMats.length];
      kit.box(runW * 0.88, bh, 0.58, dx(bx, 0), sy + 0.03 + bh * 0.5, dz(bx, 0), mat, {
        ...NO_SHADOW,
        ry,
      });
    }
  }

  kit.collide(lx, lz, rotated ? 0.88 : length, rotated ? length : 0.88, 2.5);
}

/**
 * Adds a dark oak & brass library service counter (Reference or Circulation Desk) with terminals.
 * @param {import('./types.js').BuildingKit} kit
 * @param {number} lx
 * @param {number} lz
 * @param {number} w
 * @param {number} d
 * @param {{ showTerminals?: boolean }} [opts]
 */
function addServiceCounter(kit, lx, lz, w, d, opts = {}) {
  const m = kit.mats;
  kit.box(w, 0.96, d, lx, 0.48, lz, m.espresso, { solid: true, collideH: 1.1 });
  kit.box(w + 0.14, 0.08, d + 0.14, lx, 1.0, lz, m.woodLight, NO_SOLID);
  kit.box(w + 0.04, 0.22, d + 0.04, lx, 0.82, lz, m.teal, NO_SHADOW);
  if (opts.showTerminals) {
    const span = Math.max(w, d);
    const alongX = w >= d;
    for (const off of [-span * 0.28, span * 0.28]) {
      const tx = alongX ? lx + off : lx;
      const tz = alongX ? lz : lz + off;
      kit.box(0.54, 0.38, 0.08, tx, 1.26, tz, m.darkMetal, NO_SHADOW);
      kit.box(0.46, 0.3, 0.09, tx, 1.26, tz, m.neonCyan, NO_SHADOW);
    }
  }
}

/**
 * Adds continuous horizontal reading-room window ribbons and alternating
 * limestone pilasters / teal vertical mullions along an X-aligned upper facade.
 * @param {import('./types.js').BuildingKit} kit
 * @param {number} xStart
 * @param {number} xEnd
 * @param {number} step
 * @param {number} zWall
 * @param {number} outDir
 * @param {readonly number[]} floorYs
 * @param {number} winH
 * @param {number} pilasterH
 * @param {number} pilasterY
 */
function addXFacadeRibbon(kit, xStart, xEnd, step, zWall, outDir, floorYs, winH, pilasterH, pilasterY) {
  const m = kit.mats;
  const span = xEnd - xStart;
  const cx = (xStart + xEnd) * 0.5;
  for (const wy of floorYs) {
    kit.box(span, winH, 0.14, cx, wy, zWall + outDir * 0.05, m.windowWarm, NO_SHADOW);
  }
  let idx = 0;
  for (let lx = xStart; lx <= xEnd + 0.01; lx += step) {
    const isPilaster = idx % 2 === 0;
    kit.box(
      isPilaster ? 0.54 : 0.2,
      pilasterH,
      isPilaster ? 0.24 : 0.2,
      lx,
      pilasterY,
      zWall + outDir * 0.09,
      isPilaster ? m.stuccoTrim : m.teal,
      NO_SOLID,
    );
    idx++;
  }
}

/**
 * Adds continuous horizontal reading-room window ribbons and alternating
 * limestone pilasters / teal vertical mullions along a Z-aligned upper facade.
 * @param {import('./types.js').BuildingKit} kit
 * @param {number} zStart
 * @param {number} zEnd
 * @param {number} step
 * @param {number} xWall
 * @param {number} outDir
 * @param {readonly number[]} floorYs
 * @param {number} winH
 * @param {number} pilasterH
 * @param {number} pilasterY
 */
function addZFacadeRibbon(kit, zStart, zEnd, step, xWall, outDir, floorYs, winH, pilasterH, pilasterY) {
  const m = kit.mats;
  const span = zEnd - zStart;
  const cz = (zStart + zEnd) * 0.5;
  for (const wy of floorYs) {
    kit.box(0.14, winH, span, xWall + outDir * 0.05, wy, cz, m.windowWarm, NO_SHADOW);
  }
  let idx = 0;
  for (let lz = zStart; lz <= zEnd + 0.01; lz += step) {
    const isPilaster = idx % 2 === 0;
    kit.box(
      isPilaster ? 0.24 : 0.2,
      pilasterH,
      isPilaster ? 0.54 : 0.2,
      xWall + outDir * 0.09,
      pilasterY,
      lz,
      isPilaster ? m.stuccoTrim : m.teal,
      NO_SOLID,
    );
    idx++;
  }
}

/**
 * Builds the 1940 North Main Quad Wing upper floors (ly = 5.4..15.85m), Walk-Through North Portal,
 * drum tower, and walkable ground-floor perimeters (North Wall & Courtyard North Wall).
 * @param {import('./types.js').BuildingKit} kit
 */
function buildNorthQuadWing(kit) {
  const m = kit.mats;

  // Walkable ground perimeter walls (North Quad facade + Courtyard North facade with 7m portals)
  addWallX(kit, -42.0, -61.0, -7.0, { exteriorDir: -1 });
  addWallX(kit, -42.0, 3.0, 58.0, { exteriorDir: -1 });
  addWallX(kit, -14.0, -33.0, -7.0, {
    exteriorDir: 1,
    openings: [{ a: -22.5, b: -15.5, oakFrame: true }],
  });
  addWallX(kit, -14.0, 3.0, 27.0, {
    exteriorDir: 1,
    openings: [{ a: 11.5, b: 18.5, oakFrame: true }],
  });

  // Walk-Through North Portal side partition walls (lx = -7 and +3) with 7m Grand Oak Portals
  addWallZ(kit, -7.0, -42.0, -14.0, {
    exteriorDir: 0,
    openings: [{ a: -31.5, b: -24.5, oakFrame: true }],
  });
  addWallZ(kit, 3.0, -42.0, -14.0, {
    exteriorDir: 0,
    openings: [{ a: -31.5, b: -24.5, oakFrame: true }],
  });

  // Upper 2nd–5th floors (ly = 5.4..15.85m): visual NO_SOLID + elevated baseOffset collider
  kit.box(60.0, 10.45, 28.0, -3.0, 10.625, -28.0, m.stucco, NO_SOLID);
  kit.collide(-3.0, -28.0, 118.0, 28.0, 10.45, { baseOffset: 5.4 });

  // Signature Shields teal horizontal spandrels & limestone roof cornice along full 116m North wing
  for (const sy of [5.55, 8.75, 11.95, 14.95]) {
    kit.box(116.3, 0.42, 0.22, 0.0, sy, -42.06, m.teal, NO_SOLID);
    kit.box(60.2, 0.42, 0.22, -3.0, sy, -13.94, m.teal, NO_SOLID);
  }
  kit.box(116.6, 0.58, 28.5, 0.0, 15.72, -28.0, m.stuccoTrim, NO_SOLID);
  kit.box(46.0, 0.9, 8.2, 16.0, 16.3, -28.0, m.concreteDark, NO_SOLID);

  // North facade window ribbons & pilasters flanking the central drum tower
  addXFacadeRibbon(kit, -56.0, -9.0, 4.7, -42.0, -1, [7.2, 10.4, 13.6], 1.7, 10.1, 10.65);
  addXFacadeRibbon(kit, 5.0, 55.0, 5.0, -42.0, -1, [7.2, 10.4, 13.6], 1.7, 10.1, 10.65);

  // Courtyard North facade upper window ribbons & pilasters
  addXFacadeRibbon(kit, -31.5, -8.5, 4.6, -14.0, 1, [7.2, 10.4, 13.6], 1.7, 10.1, 10.65);
  addXFacadeRibbon(kit, 4.5, 25.5, 5.25, -14.0, 1, [7.2, 10.4, 13.6], 1.7, 10.1, 10.65);

  // Walk-Through North Portal framing & overhead soffit (NO_SOLID so lx = -2 stays 100% clear)
  kit.box(0.85, 5.4, 0.85, -7.2, 2.7, -42.0, m.stuccoTrim, NO_SOLID);
  kit.box(0.85, 5.4, 0.85, 3.2, 2.7, -42.0, m.stuccoTrim, NO_SOLID);
  kit.box(10.8, 0.48, 28.2, -2.0, 5.2, -28.0, m.teal, NO_SOLID);

  // Iconic semicircular faceted teal-and-glass-block drum tower over North Portal (ly = 5.4..17.4m)
  const tx = -2.0;
  const tz = -42.4;
  kit.cyl(5.6, 5.2, 0.56, tx, 5.68, tz, m.stuccoTrim, { ...NO_SOLID, segs: 16 });
  kit.cyl(5.35, 5.35, 10.4, tx, 11.16, tz, m.teal, { ...NO_SOLID, segs: 12 });
  for (const ry of [7.35, 10.55, 13.75]) {
    kit.cyl(5.43, 5.43, 1.85, tx, ry, tz, m.windowWarm, { ...NO_SHADOW, segs: 12 });
    kit.cyl(5.5, 5.5, 0.34, tx, ry + 1.15, tz, m.teal, { ...NO_SOLID, segs: 12 });
  }
  for (let i = 0; i < 9; i++) {
    const ang = Math.PI * (0.08 + (i * 0.84) / 8);
    const fx = tx + Math.cos(ang) * 5.48;
    const fz = tz - Math.sin(ang) * 5.48;
    kit.box(0.24, 10.4, 0.36, fx, 11.16, fz, i % 2 === 0 ? m.stuccoTrim : m.teal, {
      ...NO_SOLID,
      ry: ang - Math.PI / 2,
    });
  }
  kit.cyl(5.72, 5.5, 0.56, tx, 16.58, tz, m.stuccoTrim, { ...NO_SOLID, segs: 16 });
  kit.cyl(3.4, 4.1, 0.55, tx, 17.12, tz, m.teal, { ...NO_SOLID, segs: 12 });
  kit.cyl(0.42, 0.58, 0.55, tx, 17.65, tz, m.goldMetal, { ...NO_SOLID, segs: 12 });

  kit.sign('PETER J. SHIELDS LIBRARY', 'MAIN QUAD WING • EST. 1940', 6.8, 0.85, -2.0, 4.95, -42.35, {
    ry: Math.PI,
    bg: '#022851',
    fg: '#FFBF00',
    subColor: '#F3EAD8',
    border: '#1E7874',
    emissive: true,
  });
}

/**
 * Builds the 1990 West Main Entrance & Scholars Colonnade Wing (h = 16.2m),
 * the open 22m-wide Bike-Portico Breezeway, and the walkable semicircular West Rotunda.
 * @param {import('./types.js').BuildingKit} kit
 */
function buildWestColonnadeWing(kit) {
  const m = kit.mats;

  // NW Corner Special Collections ground walls (lz in [-42..-23], lx in [-61..-33])
  addWallZ(kit, -61.0, -42.0, -23.0, { exteriorDir: -1 });
  addWallX(kit, -23.0, -61.0, -33.0, {
    exteriorDir: 1,
    openings: [{ a: -50.5, b: -43.5, oakFrame: true }],
  });
  addWallZ(kit, -33.0, -42.0, -23.0, {
    exteriorDir: 0,
    openings: [{ a: -31.5, b: -24.5, oakFrame: true }],
  });
  addWallZ(kit, -33.0, -23.0, -14.0, { exteriorDir: -1 });

  // 1990 West Lobby & 24-Hour Study Hall ground walls (lz in [+0.2..+40], lx in [-61..-33])
  addWallX(kit, 0.2, -61.0, -33.0, {
    exteriorDir: -1,
    openings: [{ a: -51.0, b: -43.0, oakFrame: false }],
  });
  addWallZ(kit, -61.0, 0.2, 1.35, { exteriorDir: -1 });
  addWallZ(kit, -61.0, 11.65, 40.0, { exteriorDir: -1 });
  addWallZ(kit, -33.0, 0.2, 14.0, {
    exteriorDir: 1,
    openings: [{ a: 3.5, b: 10.5, oakFrame: false }],
  });
  addWallZ(kit, -33.0, 14.0, 40.0, {
    exteriorDir: 0,
    openings: [{ a: 23.5, b: 30.5, oakFrame: true }],
  });

  // Upper 2nd–5th floors (ly = 5.4..16.2m): visual NO_SOLID + elevated baseOffset collider
  kit.box(28.0, 10.8, 82.0, -47.0, 10.8, -1.0, m.stucco, NO_SOLID);
  kit.collide(-47.0, -1.0, 28.0, 82.0, 10.8, { baseOffset: 5.4 });
  kit.box(28.6, 0.62, 82.6, -47.0, 16.4, -1.0, m.stuccoTrim, NO_SOLID);

  // Teal horizontal spandrel ribbons along West outer & Courtyard West facades
  for (const sy of [5.55, 8.95, 12.35, 15.45]) {
    kit.box(0.22, 0.44, 82.2, -61.06, sy, -1.0, m.teal, NO_SOLID);
    kit.box(0.22, 0.44, 28.2, -32.94, sy, 0.0, m.teal, NO_SOLID);
  }

  // Semicircular West Entrance Rotunda at lx = -61.5, lz = +6.5, r = 5.4m
  // Ground floor is walkable inside (7 tight curved perimeter segments + return piers);
  // upper floors (ly = 5.4..16.2m) use NO_SOLID + baseOffset: 5.4 circle collider.
  const rx = -61.5;
  const rz = 6.5;
  kit.cyl(5.35, 5.35, 0.04, rx, 0.022, rz, m.sandstone, { ...NO_SOLID, segs: 20 });
  kit.cyl(5.4, 5.4, 0.3, rx, 5.25, rz, m.teal, { ...NO_SOLID, segs: 16 });
  for (const rlz of [1.35, 11.65]) {
    kit.box(1.3, GROUND_H, 0.65, -61.6, GROUND_H * 0.5, rlz, m.stuccoTrim, {
      solid: true,
      collideH: GROUND_H,
    });
  }
  for (let i = 0; i < 7; i++) {
    const ang = Math.PI * (0.58 + (i * 0.84) / 6);
    const px = rx + Math.cos(ang) * 5.35;
    const pz = rz + Math.sin(ang) * 5.35;
    const segRy = -ang;
    kit.box(0.55, 0.72, 2.48, px, 0.36, pz, m.sandstone, { ...NO_SOLID, ry: segRy });
    kit.box(0.45, 0.95, 2.42, px, 0.475, pz, m.brick, {
      solid: true,
      collideH: GROUND_H,
      ry: segRy,
    });
    kit.box(0.14, 3.55, 2.34, px, 2.725, pz, m.glass, { ...NO_SHADOW, ry: segRy });
    kit.box(0.45, 0.9, 2.42, px, 4.95, pz, m.stucco, { ...NO_SOLID, ry: segRy });
    kit.box(0.52, GROUND_H, 0.34, px, GROUND_H * 0.5, pz, i % 2 === 0 ? m.stuccoTrim : m.teal, {
      ...NO_SOLID,
      ry: segRy,
    });
  }

  // Upper Rotunda (ly = 5.4..16.2m) — NO_SOLID visuals + elevated baseOffset collider
  kit.cyl(5.4, 5.4, 10.8, rx, 10.8, rz, m.stucco, { ...NO_SOLID, segs: 16 });
  kit.collide(rx, rz, 10.8, 10.8, 10.8, { baseOffset: 5.4, circleRadius: 5.4 });
  for (const ry of [6.9, 10.3, 13.7]) {
    kit.cyl(5.48, 5.48, 1.75, rx, ry, rz, m.windowWarm, { ...NO_SHADOW, segs: 16 });
    kit.cyl(5.54, 5.54, 0.36, rx, ry + 1.15, rz, m.teal, { ...NO_SOLID, segs: 16 });
  }
  kit.cyl(5.68, 5.48, 0.56, rx, 16.4, rz, m.stuccoTrim, { ...NO_SOLID, segs: 16 });

  // West outer facade & Courtyard West upper reading-room window ribbons & pilasters
  addZFacadeRibbon(kit, -40.5, -23.5, 4.25, -61.0, -1, [7.2, 10.6, 14.0], 1.7, 10.4, 10.8);
  addZFacadeRibbon(kit, -22.5, -0.5, 4.4, -61.0, -1, [7.2, 10.6, 14.0], 1.7, 10.4, 10.8);
  addZFacadeRibbon(kit, 13.0, 38.5, 4.25, -61.0, -1, [7.2, 10.6, 14.0], 1.7, 10.4, 10.8);
  addZFacadeRibbon(kit, -13.0, 13.0, 4.33, -33.0, 1, [7.2, 10.6, 14.0], 1.7, 10.4, 10.8);

  // Fluted limestone colonnade piers framing the Breezeway, Main Lobby & Special Collections doorways
  const pierCoords = [
    [-60.2, -22.0],
    [-60.2, -15.0],
    [-60.2, -8.0],
    [-60.2, -2.0],
    [-52.0, -22.0],
    [-42.0, -22.0],
    [-47.0, -9.6],
    [-52.0, -2.0],
    [-42.0, -2.0],
    [-33.8, -22.0],
    [-33.8, -9.6],
    [-33.8, 0.2],
  ];
  for (const [px, pz] of pierCoords) {
    kit.box(0.84, 0.34, 0.84, px, 0.17, pz, m.stuccoTrim, NO_SOLID);
    kit.cyl(0.3, 0.34, 4.72, px, 2.7, pz, m.stucco, { solid: true, collideH: 5.2, segs: 12 });
    kit.box(0.88, 0.34, 0.88, px, 5.22, pz, m.stuccoTrim, NO_SOLID);
  }

  // Timber & teal coffered soffit beams across the West Breezeway ceiling
  for (const bz of [-22.0, -15.0, -8.0, -2.0]) {
    kit.box(27.2, 0.26, 0.42, -47.0, 5.24, bz, m.woodLight, NO_SOLID);
  }

  kit.sign('PETER J. SHIELDS LIBRARY', '24-HOUR READING ROOM & STACKS', 7.2, 0.9, -61.3, 5.05, -11.5, {
    ry: -Math.PI / 2,
    bg: '#022851',
    fg: '#FFBF00',
    subColor: '#F3EAD8',
    border: '#1E7874',
    emissive: true,
  });
  kit.sign('SCHOLARS COLONNADE', 'COURTYARD BREEZEWAY', 5.2, 0.72, -32.85, 5.0, -11.5, {
    ry: Math.PI / 2,
    bg: '#022851',
    fg: '#FFBF00',
    subColor: '#F3EAD8',
    border: '#1E7874',
    emissive: true,
  });
}

/**
 * Builds the 5-Story East Research Stacks Wing (h = 17.4m) and the
 * South Arboretum Reading Wing (h = 15.85m) with walkable ground-floor walls & portals.
 * @param {import('./types.js').BuildingKit} kit
 */
function buildEastAndSouthWings(kit) {
  const m = kit.mats;

  // --- East 5-Story Research Stacks Wing (lx in [27..58], lz in [-42..+40], h = 17.4m) ---
  addWallZ(kit, 58.0, -42.0, 40.0, { exteriorDir: 1 });
  addWallZ(kit, 27.0, -42.0, -14.0, {
    exteriorDir: 0,
    openings: [{ a: -31.5, b: -24.5, oakFrame: true }],
  });
  addWallZ(kit, 27.0, -14.0, 14.0, {
    exteriorDir: -1,
    openings: [{ a: -4.0, b: 4.0, oakFrame: true }],
  });
  addWallZ(kit, 27.0, 14.0, 40.0, {
    exteriorDir: 0,
    openings: [{ a: 23.5, b: 30.5, oakFrame: true }],
  });

  // Upper East floors (ly = 5.4..17.4m): NO_SOLID + baseOffset collider
  kit.box(31.0, 12.0, 82.0, 42.5, 11.4, -1.0, m.stucco, NO_SOLID);
  kit.collide(42.5, -1.0, 31.0, 82.0, 12.0, { baseOffset: 5.4 });
  kit.box(31.6, 0.65, 82.6, 42.5, 17.58, -1.0, m.stuccoTrim, NO_SOLID);
  kit.box(14.0, 1.05, 42.0, 42.5, 18.25, -1.0, m.concreteDark, NO_SOLID);

  for (const sy of [5.55, 8.65, 11.75, 14.85]) {
    kit.box(0.22, 0.42, 82.2, 58.06, sy, -1.0, m.teal, NO_SOLID);
    kit.box(0.22, 0.42, 28.2, 26.94, sy, 0.0, m.teal, NO_SOLID);
  }
  addZFacadeRibbon(kit, -39.5, 37.5, 5.5, 58.0, 1, [7.1, 10.2, 13.3, 16.1], 1.5, 11.6, 11.5);
  addZFacadeRibbon(kit, -13.0, 13.0, 4.33, 27.0, -1, [7.1, 10.2, 13.3, 16.1], 1.5, 11.6, 11.5);

  // --- South Arboretum Reading Wing (lx in [-33..+27], lz in [14..40], h = 15.85m) ---
  addWallX(kit, 40.0, -61.0, -7.0, { exteriorDir: 1 });
  addWallX(kit, 40.0, 3.0, 58.0, { exteriorDir: 1 });
  addWallX(kit, 14.0, -33.0, -7.0, {
    exteriorDir: -1,
    openings: [{ a: -22.5, b: -15.5, oakFrame: true }],
  });
  addWallX(kit, 14.0, 3.0, 27.0, {
    exteriorDir: -1,
    openings: [{ a: 11.5, b: 18.5, oakFrame: true }],
  });
  addWallZ(kit, -7.0, 14.0, 40.0, {
    exteriorDir: 0,
    openings: [{ a: 23.5, b: 30.5, oakFrame: true }],
  });
  addWallZ(kit, 3.0, 14.0, 40.0, {
    exteriorDir: 0,
    openings: [{ a: 23.5, b: 30.5, oakFrame: true }],
  });

  // Upper South floors (ly = 5.4..15.85m): NO_SOLID + baseOffset collider
  kit.box(60.0, 10.45, 26.0, -3.0, 10.625, 27.0, m.stucco, NO_SOLID);
  kit.collide(-3.0, 27.0, 60.0, 26.0, 10.45, { baseOffset: 5.4 });
  kit.box(119.6, 0.58, 26.5, -1.5, 15.72, 27.0, m.stuccoTrim, NO_SOLID);

  for (const sy of [5.55, 8.75, 11.95, 14.95]) {
    kit.box(119.3, 0.42, 0.22, -1.5, sy, 40.06, m.teal, NO_SOLID);
    kit.box(60.2, 0.42, 0.22, -3.0, sy, 13.94, m.teal, NO_SOLID);
  }
  addXFacadeRibbon(kit, -58.5, -9.0, 4.95, 40.0, 1, [7.2, 10.4, 13.6], 1.7, 10.1, 10.65);
  addXFacadeRibbon(kit, 5.0, 55.0, 5.0, 40.0, 1, [7.2, 10.4, 13.6], 1.7, 10.1, 10.65);
  addXFacadeRibbon(kit, -31.5, -8.5, 4.6, 14.0, -1, [7.2, 10.4, 13.6], 1.7, 10.1, 10.65);
  addXFacadeRibbon(kit, 4.5, 25.5, 5.25, 14.0, -1, [7.2, 10.4, 13.6], 1.7, 10.1, 10.65);

  // Walk-Through South Portal piers, soffit & Mrak Mall sign
  kit.box(0.85, 5.4, 0.85, -7.2, 2.7, 40.0, m.stuccoTrim, NO_SOLID);
  kit.box(0.85, 5.4, 0.85, 3.2, 2.7, 40.0, m.stuccoTrim, NO_SOLID);
  kit.box(10.8, 0.48, 26.2, -2.0, 5.2, 27.0, m.teal, NO_SOLID);
  kit.sign('SHIELDS LIBRARY • SOUTH PORTAL', 'MRAK MALL & ARBORETUM WALK', 6.4, 0.82, -2.0, 4.95, 40.3, {
    ry: 0,
    bg: '#022851',
    fg: '#FFBF00',
    subColor: '#F3EAD8',
    border: '#1E7874',
    emissive: true,
  });
}

/**
 * Builds the walkable ground-floor interiors across every wing: warm terrazzo/oak flooring,
 * coffered ceiling beams, reading rooms, Special Collections, West Lobby & Rotunda,
 * East Research Stacks, and South Arboretum Reading Hall.
 * @param {import('./types.js').BuildingKit} kit
 */
function buildLibraryInteriors(kit) {
  const m = kit.mats;

  // 1. Flush room flooring (ly = 0.02, NO_SOLID) & finished acoustic ceiling slabs + beams (ly = 5.18..5.34, NO_SOLID)
  /** @type {Array<[number, number, number, number, import('./types.js').MaterialKey]>} */
  const floorRooms = [
    [-47.0, -32.5, 28.0, 19.0, m.woodLight], // NW Special Collections
    [-20.0, -28.0, 26.0, 28.0, m.woodLight], // NW Main Reading Room
    [15.0, -28.0, 24.0, 28.0, m.woodLight], // NE Main Reading Room
    [-47.0, 20.1, 28.0, 39.8, m.sandstone], // West Lobby & 24-Hr Study
    [42.5, -1.0, 31.0, 82.0, m.sandstone], // East Research Stacks
    [-20.0, 27.0, 26.0, 26.0, m.woodLight], // SW Arboretum Reading
    [15.0, 27.0, 24.0, 26.0, m.woodLight], // SE Arboretum Reading
  ];
  for (const [fx, fz, fw, fd, fmat] of floorRooms) {
    kit.box(fw, 0.04, fd, fx, 0.02, fz, fmat, NO_SHADOW);
    kit.box(fw - 0.4, 0.14, fd - 0.4, fx, 5.32, fz, m.stucco, NO_SHADOW);
  }

  // Coffered wood & teal ceiling beams across the reading halls & stacks
  for (const bz of [-37.0, -28.0, -19.0]) {
    kit.box(25.2, 0.22, 0.36, -20.0, 5.16, bz, m.wood, NO_SHADOW);
    kit.box(23.2, 0.22, 0.36, 15.0, 5.16, bz, m.wood, NO_SHADOW);
  }
  for (const bz of [5.0, 14.0, 23.0, 33.0]) {
    kit.box(27.2, 0.22, 0.38, -47.0, 5.16, bz, m.teal, NO_SHADOW);
  }
  for (const bz of [19.0, 27.0, 35.0]) {
    kit.box(25.2, 0.22, 0.36, -20.0, 5.16, bz, m.wood, NO_SHADOW);
    kit.box(23.2, 0.22, 0.36, 15.0, 5.16, bz, m.wood, NO_SHADOW);
  }
  for (let bz = -36.0; bz <= 36.0; bz += 12.0) {
    kit.box(30.2, 0.2, 0.36, 42.5, 5.16, bz, m.teal, NO_SHADOW);
  }

  // 2. NW Corner: Special Collections & Map Room (lx in [-61..-33], lz in [-42..-23])
  addBookstack(kit, -54.5, -40.2, 7.6, { seed: 1 });
  addBookstack(kit, -39.5, -40.2, 7.6, { seed: 2 });
  addBookstack(kit, -59.2, -33.5, 8.2, { rotY: Math.PI / 2, seed: 3 });
  addShieldsStudyTable(kit, -40.2, -34.2, { length: 4.4 });
  // Glass-topped rare folio & campus map display case
  kit.box(3.4, 0.92, 1.2, -54.0, 0.46, -30.5, m.espresso, { solid: true, collideH: 1.05 });
  kit.box(3.3, 0.42, 1.1, -54.0, 1.14, -30.5, m.glass, NO_SHADOW);
  kit.box(1.4, 0.06, 0.72, -54.0, 0.96, -30.5, m.goldMetal, NO_SHADOW);
  kit.sign('SPECIAL COLLECTIONS & ARCHIVES', 'RARE MAPS • FOLIOS • UC DAVIS HISTORY', 5.2, 0.72, -47.0, 3.85, -41.45, {
    ry: 0,
    bg: '#022851',
    fg: '#FFBF00',
    subColor: '#F3EAD8',
    border: '#1E7874',
    emissive: true,
  });

  // 3. 1940 North-West Main Reading Room (lx in [-33..-7], lz in [-42..-14])
  addBookstack(kit, -26.5, -40.4, 6.4, { seed: 4 });
  addBookstack(kit, -13.5, -40.4, 6.4, { seed: 5 });
  addShieldsStudyTable(kit, -26.5, -35.8, { length: 4.4 });
  addShieldsStudyTable(kit, -13.5, -35.8, { length: 4.4 });
  addShieldsStudyTable(kit, -28.0, -19.2, { length: 4.2, rotY: Math.PI / 2 });
  addShieldsStudyTable(kit, -11.5, -19.2, { length: 4.2, rotY: Math.PI / 2 });
  kit.sign('1940 MAIN READING ROOM', 'QUIET STUDY & PERIODICALS', 4.6, 0.68, -7.42, 4.15, -28.0, {
    ry: -Math.PI / 2,
    bg: '#022851',
    fg: '#FFBF00',
    subColor: '#F3EAD8',
    border: '#1E7874',
    emissive: true,
  });

  // 4. 1940 North-East Main Reading Room (lx in [+3..+27], lz in [-42..-14])
  addShieldsStudyTable(kit, 8.4, -36.0, { length: 4.4 });
  addShieldsStudyTable(kit, 21.6, -36.0, { length: 4.4 });
  addShieldsStudyTable(kit, 8.4, -19.0, { length: 4.4 });
  addShieldsStudyTable(kit, 21.6, -19.0, { length: 4.4 });
  addServiceCounter(kit, 15.0, -36.8, 3.8, 1.15, { showTerminals: true });
  kit.sign('SHIELDS REFERENCE DESK', 'RESEARCH ASSISTANCE & ARCHIVES', 4.8, 0.68, 15.0, 3.85, -41.45, {
    ry: 0,
    bg: '#022851',
    fg: '#FFBF00',
    subColor: '#F3EAD8',
    border: '#1E7874',
    emissive: true,
  });
  kit.sign('1940 MAIN READING ROOM', 'REFERENCE & RARE ARCHIVES', 4.6, 0.68, 3.42, 4.15, -28.0, {
    ry: Math.PI / 2,
    bg: '#022851',
    fg: '#FFBF00',
    subColor: '#F3EAD8',
    border: '#1E7874',
    emissive: true,
  });

  // 5. 1990 West Main Entrance Lobby, Rotunda & 24-Hour Study Hall (lx in [-61..-33], lz in [+0.2..+40])
  // Two narrow RFID Security Gate pillars flanking lx = -47.0 vestibule (4.4m clear aisle)
  for (const gx of [-49.32, -44.68]) {
    kit.box(0.24, 1.35, 0.95, gx, 0.675, 2.4, m.steel, { solid: true, collideH: 1.4 });
    kit.box(0.26, 0.95, 0.52, gx, 0.68, 2.4, m.teal, NO_SHADOW);
    kit.box(0.2, 0.08, 0.88, gx, 1.38, 2.4, m.neonCyan, NO_SHADOW);
  }
  // L-shaped Circulation & Course Reserves Desk
  addServiceCounter(kit, -54.5, 14.5, 5.4, 1.05, { showTerminals: true });
  addServiceCounter(kit, -56.7, 17.2, 1.05, 4.35, { showTerminals: true });
  kit.sign('CIRCULATION & COURSE RESERVES', '24-HOUR STUDY HALL • STUDENT ID CHECKOUT', 5.2, 0.7, -60.35, 3.85, 16.5, {
    ry: Math.PI / 2,
    bg: '#022851',
    fg: '#FFBF00',
    subColor: '#F3EAD8',
    border: '#1E7874',
    emissive: true,
  });

  // West Glass Rotunda center display kiosk & perimeter benches (lx = -61.5, lz = +6.5)
  kit.cyl(0.65, 0.72, 1.02, -63.2, 0.51, 6.5, m.espresso, { solid: true, collideH: 1.1, segs: 12 });
  kit.box(0.88, 0.65, 0.88, -63.2, 1.35, 6.5, m.glass, NO_SHADOW);
  kit.box(0.55, 0.16, 0.4, -63.2, 1.1, 6.5, m.goldMetal, { ...NO_SHADOW, ry: 0.35 });
  for (const bAng of [Math.PI * 0.76, Math.PI * 1.24]) {
    const bx = -61.5 + Math.cos(bAng) * 4.35;
    const bz = 6.5 + Math.sin(bAng) * 4.35;
    kit.box(0.55, 0.44, 1.7, bx, 0.22, bz, m.woodLight, { ...NO_SHADOW, ry: -bAng });
    kit.box(0.5, 0.08, 1.65, bx, 0.48, bz, m.teal, { ...NO_SHADOW, ry: -bAng });
  }

  // 24-Hour Study Table Clusters & West Study Carrel Bookstacks
  for (const tz of [18.0, 27.0, 35.0]) {
    addShieldsStudyTable(kit, -43.5, tz, { length: 4.8 });
  }
  addBookstack(kit, -58.6, 26.0, 6.0, { rotY: Math.PI / 2, seed: 6 });
  addBookstack(kit, -58.6, 34.5, 6.0, { rotY: Math.PI / 2, seed: 7 });

  // 6. East 5-Story Research Stacks Ground Gallery (lx in [+27..+58], lz in [-42..+40])
  const stackXs = [36.0, 40.5, 45.0, 49.5, 54.0];
  stackXs.forEach((sx, idx) => {
    addBookstack(kit, sx, -36.5, 7.6, { rotY: Math.PI / 2, seed: idx + 1 });
    addBookstack(kit, sx, -18.5, 11.0, { rotY: Math.PI / 2, seed: idx + 3 });
    addBookstack(kit, sx, 13.0, 14.0, { rotY: Math.PI / 2, seed: idx + 5 });
    addBookstack(kit, sx, 36.0, 5.8, { rotY: Math.PI / 2, seed: idx + 2 });
  });
  kit.sign('VITICULTURE & ENOLOGY • STACKS TP', 'WINE & FOOD SCIENCE COLLECTION', 4.6, 0.62, 35.4, 3.35, -13.0, {
    ry: Math.PI,
    bg: '#1C110A',
    fg: '#FFBF00',
    subColor: '#F3EAD8',
    border: '#1E7874',
    emissive: true,
  });
  kit.sign('AG & PLANT SCIENCES • STACKS S', 'LAND-GRANT HERITAGE COLLECTION', 4.6, 0.62, 45.0, 3.35, 6.0, {
    ry: 0,
    bg: '#022851',
    fg: '#FFBF00',
    subColor: '#F3EAD8',
    border: '#1E7874',
    emissive: true,
  });
  kit.sign('COMPUTER SCIENCE & ENGR • Q-T', 'RESEARCH STACKS GALLERY', 4.6, 0.62, 57.45, 3.8, 0.0, {
    ry: -Math.PI / 2,
    bg: '#022851',
    fg: '#FFBF00',
    subColor: '#F3EAD8',
    border: '#1E7874',
    emissive: true,
  });

  // 7. South Arboretum Reading Wing (lx in [-33..-7] and [+3..+27], lz in [+14..+40])
  addShieldsStudyTable(kit, -27.2, 19.2, { length: 4.4 });
  addShieldsStudyTable(kit, -11.8, 19.2, { length: 4.4 });
  addShieldsStudyTable(kit, -27.2, 34.2, { length: 4.4 });
  addShieldsStudyTable(kit, -11.8, 34.2, { length: 4.4 });

  addShieldsStudyTable(kit, 8.2, 19.2, { length: 4.2 });
  addShieldsStudyTable(kit, 21.8, 19.2, { length: 4.2 });
  addShieldsStudyTable(kit, 8.2, 34.2, { length: 4.2 });
  addShieldsStudyTable(kit, 21.8, 34.2, { length: 4.2 });

  // Arboretum-view window benches along South exterior facade
  for (const bx of [-27.0, -19.0, -11.5, 8.5, 15.0, 21.5]) {
    kit.box(3.4, 0.44, 0.62, bx, 0.22, 38.9, m.woodLight, { solid: true, collideH: 0.6 });
    kit.box(3.3, 0.08, 0.56, bx, 0.48, 38.9, m.teal, NO_SHADOW);
  }

  // Two subtle interior lights (total lights in b02 = 4) + indoor Special Collections interact zone
  kit.light(0xffd27d, 1.15, 22, 15.0, 4.5, -28.0);
  kit.light(0xffd27d, 1.15, 22, -49.0, 4.5, 11.0);

  kit.interact({
    id: 'SHIELDS_READING_SANCTUARY',
    lx: 15.0,
    lz: -28.0,
    radius: 3.4,
    holdDurationMs: 0,
    effect: 'SHOWCASE',
    label: 'Press E: Browse Shields Special Collections & Rare Archives',
    title: '📖 SHIELDS SPECIAL COLLECTIONS',
    subtitle: '1940 Main Reading Room • Rare Archives & Folios',
    toast: '📚 Browsed Peter J. Shields Library Rare Archives — Aggie scholarship unlocked!',
    tone: 'cyan',
  });
}

/**
 * Builds the 60m x 28m Open-Air Interior Reading Courtyard, keeping LORE_EGGHEADS
 * and N-S / W-E walkways clear.
 * @param {import('./types.js').BuildingKit} kit
 * @returns {{ outerRing: import('./types.js').MeshHandle, innerRing: import('./types.js').MeshHandle, celestialGlobe: import('./types.js').MeshHandle }}
 */
function buildReadingCourtyard(kit) {
  const m = kit.mats;

  // 1. Flush limestone courtyard floor, axial brick walks & central compass medallion
  kit.box(60.0, 0.04, 28.0, -3.0, 0.02, 0.0, m.sandstone, NO_SOLID);
  kit.box(9.6, 0.05, 84.0, -2.0, 0.025, -1.0, m.brick, NO_SOLID);
  kit.box(0.4, 0.055, 84.0, -6.7, 0.028, -1.0, m.stuccoTrim, NO_SOLID);
  kit.box(0.4, 0.055, 84.0, 2.7, 0.028, -1.0, m.stuccoTrim, NO_SOLID);
  kit.box(29.0, 0.05, 22.0, -47.5, 0.025, -12.0, m.brick, NO_SOLID);
  kit.box(60.0, 0.055, 8.0, -3.0, 0.028, -1.0, m.brick, NO_SOLID);
  kit.cyl(3.2, 3.2, 0.06, -2.0, 0.03, -1.0, m.sandstone, { ...NO_SOLID, segs: 24 });
  kit.ring(2.7, 2.95, -2.0, 0.065, -1.0, m.bronze, { ...NO_SOLID, rx: Math.PI / 2, segs: 24 });
  kit.ring(1.2, 1.38, -2.0, 0.066, -1.0, m.goldMetal, { ...NO_SOLID, rx: Math.PI / 2, segs: 20 });

  // 2. Four raised sandstone tree planters with wood trunks & canopyGreen crowns
  const planters = [
    [16.5, -7.5],
    [16.5, 7.5],
    [-16.0, 8.0],
    [5.5, 9.8],
  ];
  for (const [px, pz] of planters) {
    kit.box(2.6, 0.54, 2.6, px, 0.27, pz, m.sandstone, { solid: true, collideH: 0.9 });
    kit.box(2.2, 0.58, 2.2, px, 0.29, pz, m.espresso, NO_SOLID);
    kit.cyl(0.22, 0.28, 3.3, px, 2.1, pz, m.wood, { solid: true, collideH: 3.4, segs: 10 });
    kit.sphere(1.85, px, 4.45, pz, m.canopyGreen, { ...NO_SOLID, sy: 0.78, segs: 12 });
    kit.sphere(1.35, px + 0.65, 4.95, pz - 0.55, m.canopyGreen, { ...NO_SOLID, sy: 0.82, segs: 10 });
  }

  // 3. Outdoor scholar study tables & benches
  const tables = [
    [12.5, 2.0],
    [19.5, 1.5],
    [12.5, -9.5],
    [-22.5, 5.5],
  ];
  for (const [tx, tz] of tables) {
    kit.box(1.9, 0.09, 1.0, tx, 0.78, tz, m.woodLight, NO_SOLID);
    kit.box(0.22, 0.74, 0.65, tx, 0.37, tz, m.darkMetal, NO_SOLID);
    kit.box(1.8, 0.08, 0.42, tx, 0.46, tz - 0.82, m.wood, NO_SOLID);
    kit.box(1.8, 0.08, 0.42, tx, 0.46, tz + 0.82, m.wood, NO_SOLID);
    kit.collide(tx, tz, 2.05, 2.15, 0.85);
  }

  // 4. Carved book-relief limestone stele & stacked leather volumes (SW plaza)
  const sx = -10.5;
  const sz = 6.5;
  kit.box(1.25, 0.36, 1.55, sx, 0.18, sz - 0.65, m.sandstone, NO_SOLID);
  kit.box(0.58, 2.25, 1.15, sx - 0.05, 1.48, sz - 0.65, m.stuccoTrim, NO_SOLID);
  kit.box(0.08, 1.38, 0.78, sx + 0.25, 1.6, sz - 0.65, m.teal, NO_SOLID);
  kit.box(0.1, 0.56, 0.52, sx + 0.32, 1.6, sz - 0.65, m.goldMetal, NO_SOLID);
  kit.box(0.95, 0.24, 0.7, sx, 0.12, sz + 0.85, m.navy, { ...NO_SOLID, ry: 0.14 });
  kit.box(0.84, 0.22, 0.64, sx, 0.35, sz + 0.85, m.terracotta, { ...NO_SOLID, ry: -0.18 });
  kit.box(0.74, 0.2, 0.56, sx, 0.56, sz + 0.85, m.pubGreen, { ...NO_SOLID, ry: 0.28 });
  kit.collide(sx, sz + 0.05, 1.4, 2.9, 2.8);

  // 5. Kinetic brass celestial armillary sphere on carved octagonal plinth (lx = +8.5, lz = +6.5)
  const ax = 8.5;
  const az = 6.5;
  kit.cyl(0.54, 0.62, 0.96, ax, 0.48, az, m.sandstone, { ...NO_SOLID, segs: 8 });
  kit.cyl(0.34, 0.44, 0.18, ax, 1.04, az, m.bronze, { ...NO_SOLID, segs: 12 });
  const outerRing = kit.ring(0.6, 0.7, ax, 1.82, az, m.goldMetal, { ...NO_SOLID, dynamic: true, rx: 0.35 });
  const innerRing = kit.ring(0.44, 0.52, ax, 1.82, az, m.gold, {
    ...NO_SOLID,
    dynamic: true,
    rx: -0.45,
    ry: 0.9,
  });
  const celestialGlobe = kit.sphere(0.25, ax, 1.82, az, m.teal, { ...NO_SOLID, dynamic: true, segs: 14 });
  kit.collide(ax, az, 1.3, 1.3, 2.7);

  // 6. 24-Hour Finals Study Espresso Cart (lx = +9.0, lz = -3.0)
  const cx = 9.0;
  const cz = -3.0;
  kit.box(2.05, 0.92, 1.12, cx, 0.46, cz, m.espresso, NO_SOLID);
  kit.box(2.18, 0.09, 1.26, cx, 0.96, cz, m.woodLight, NO_SOLID);
  kit.cyl(0.22, 0.24, 0.56, cx - 0.52, 1.28, cz, m.steel, { ...NO_SOLID, segs: 12 });
  kit.cyl(0.08, 0.14, 0.28, cx - 0.52, 1.7, cz, m.windowWarm, { ...NO_SHADOW, segs: 10 });
  kit.box(2.24, 0.12, 1.36, cx, 2.34, cz, m.teal, NO_SOLID);
  kit.box(0.08, 1.32, 0.08, cx - 0.96, 1.68, cz + 0.5, m.darkMetal, NO_SOLID);
  kit.box(0.08, 1.32, 0.08, cx + 0.96, 1.68, cz + 0.5, m.darkMetal, NO_SOLID);
  kit.box(1.15, 0.62, 0.08, cx + 0.35, 1.44, cz + 0.44, m.neonGold, NO_SHADOW);
  kit.collide(cx, cz, 2.2, 1.3, 2.6);

  kit.sign('24-HR FINALS STUDY PAVILION', 'READING ROOM ESPRESSO CART', 2.05, 0.36, cx, 2.34, cz - 0.72, {
    ry: Math.PI,
    bg: '#1C110A',
    fg: '#FFBF00',
    subColor: '#FFF2CA',
    border: '#FFBF00',
    emissive: true,
  });

  // 7. Two warm pavilion lights & CAFFEINE interaction zone
  kit.light(0xffd27d, 1.25, 18, -44.0, 4.4, -12.0);
  kit.light(0xffd27d, 1.25, 20, 8.5, 4.2, 1.0);

  kit.interact({
    id: 'SHIELDS_FINALS_CART',
    lx: 9.0,
    lz: -4.6,
    radius: 3.8,
    holdDurationMs: 900,
    effect: 'CAFFEINE',
    label: 'Hold E: Grab Shields 24-Hour Finals Study Espresso (+25% Speed)',
    title: '📚 SHIELDS FINALS FUEL!',
    subtitle: 'Peter J. Shields Library • +25% Speed Boost',
    toast: '☕ Grabbed a late-night Shields Reading Room espresso — brain and bike at +25% speed!',
    tone: 'gold',
  });

  return { outerRing, innerRing, celestialGlobe };
}

/** @param {import('./types.js').BuildingKit} kit */
export function build(kit) {
  buildNorthQuadWing(kit);
  buildWestColonnadeWing(kit);
  buildEastAndSouthWings(kit);
  buildLibraryInteriors(kit);
  const { outerRing, innerRing, celestialGlobe } = buildReadingCourtyard(kit);

  let spinPhase = 0;
  kit.animate((s) => {
    const dt = Math.min(s.dt, 0.1);
    const boost = 1 + s.activeBoost * 3.0;
    spinPhase += dt * boost;
    outerRing.setRot(0.35, spinPhase * 0.65, Math.sin(spinPhase * 0.4) * 0.12);
    innerRing.setRot(-0.45 + Math.cos(spinPhase * 0.5) * 0.18, -spinPhase * 1.15, 0.25);
    celestialGlobe.setRot(0.15, spinPhase * 1.6, 0);
  });
}
