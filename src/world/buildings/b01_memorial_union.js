/**
 * B01 — Full-Scale 1:1 Surveyed UC Davis Memorial Union (campusId: 270).
 * Four-wing architectural assembly with fully walkable ground-floor interiors:
 *   A. 5-story 1966 East MU Administrative Tower (19.5m) & North Unitrans Terminal Lounge
 *   B. Central 2.5-story Renewal Concourse with 10m-wide open walk-through Quad Atrium & ASUCD Info Desk
 *   C. West LEED-Gold Coffee House (The CoHo) with espresso bar, TxMx/Croutons/Ciao counters & dining tables
 *   D. South-East UC Davis Campus Store & Walk-In MU Games Area Loggia (10-pin bowling & arcade)
 *
 * Pure BuildingKit module — zero `'three'` imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B01_MEMORIAL_UNION',
  slug: 'b01_memorial_union',
  name: 'Memorial Union, CoHo & Campus Store',
  district: 'CENTRAL_CAMPUS',
  campusId: 270,
  origin: Object.freeze({ x: -8.0, z: -56.0, yaw: 0.2189 }),
  detailRadius: 380,
  architecturalStyle: 'Mid-Century Campus Renewal Modernism & Collegiate Brick',
  references: Object.freeze([
    'https://memorialunion.ucdavis.edu/building-directory',
    'https://www.usgbc.org/projects/uc-davis-memorial-union-renewal',
    'https://memorialunion.ucdavis.edu/games-area',
  ]),
});

const NO_SOLID = Object.freeze({ solid: false });
const WALL_THICK = 0.5;
const DOOR_CLEAR_H = 4.0;
const KNEE_H = 0.9;
const WINDOW_TOP_H = 4.3;

/**
 * @typedef {{
 *   from: number,
 *   to: number,
 *   kind: 'door' | 'window',
 *   kneeMat?: import('./types.js').MaterialKey,
 *   headerMat?: import('./types.js').MaterialKey,
 * }} WallOpening
 */

/**
 * Builds a ground-floor perimeter wall along the X axis with solid masonry segments,
 * wide open doorways (0..4.0m completely clear, non-solid transom above), and
 * transparent glazed window bays (0.9m solid knee-wall + glass pane + mullions).
 * @param {import('./types.js').BuildingKit} kit
 * @param {number} lz
 * @param {number} wallH
 * @param {number} xStart
 * @param {number} xEnd
 * @param {readonly WallOpening[]} openings
 * @param {import('./types.js').MaterialKey} mat
 * @param {import('./types.js').MaterialKey} trimMat
 */
function addSegmentedWallX(kit, lz, wallH, xStart, xEnd, openings, mat, trimMat) {
  const m = kit.mats;
  const sorted = openings.toSorted((a, b) => a.from - b.from);
  let cursor = xStart;

  for (const op of sorted) {
    if (op.from > cursor + 0.02) {
      const sw = op.from - cursor;
      kit.box(sw, wallH, WALL_THICK, (cursor + op.from) * 0.5, wallH * 0.5, lz, mat, {
        solid: true,
        collideH: wallH,
      });
    }
    const span = op.to - op.from;
    const cx = (op.from + op.to) * 0.5;
    if (op.kind === 'door') {
      const headerH = Math.max(0.25, wallH - DOOR_CLEAR_H);
      kit.box(span, 0.1, WALL_THICK + 0.06, cx, DOOR_CLEAR_H + 0.05, lz, m.darkMetal, NO_SOLID);
      if (headerH > 0.4) {
        const transomH = Math.min(0.55, headerH - 0.25);
        kit.box(span, transomH, 0.1, cx, DOOR_CLEAR_H + 0.1 + transomH * 0.5, lz, m.glass, {
          ...NO_SOLID,
          castShadow: false,
        });
        const friezeH = headerH - transomH - 0.1;
        if (friezeH > 0.05) {
          kit.box(span, friezeH, WALL_THICK, cx, wallH - friezeH * 0.5, lz, op.headerMat ?? mat, NO_SOLID);
        }
      } else {
        kit.box(span, headerH, WALL_THICK, cx, DOOR_CLEAR_H + headerH * 0.5, lz, op.headerMat ?? mat, NO_SOLID);
      }
      kit.box(0.08, DOOR_CLEAR_H, WALL_THICK + 0.04, op.from + 0.04, DOOR_CLEAR_H * 0.5, lz, m.darkMetal, NO_SOLID);
      kit.box(0.08, DOOR_CLEAR_H, WALL_THICK + 0.04, op.to - 0.04, DOOR_CLEAR_H * 0.5, lz, m.darkMetal, NO_SOLID);
    } else {
      kit.box(span, KNEE_H, WALL_THICK, cx, KNEE_H * 0.5, lz, op.kneeMat ?? mat, {
        solid: true,
        collideH: wallH,
      });
      kit.box(span, 0.08, WALL_THICK + 0.06, cx, KNEE_H + 0.04, lz, trimMat, NO_SOLID);
      const glassH = WINDOW_TOP_H - (KNEE_H + 0.08);
      kit.box(span, glassH, 0.1, cx, KNEE_H + 0.08 + glassH * 0.5, lz, m.glass, {
        ...NO_SOLID,
        castShadow: false,
      });
      for (let mx = op.from + 2.8; mx < op.to - 0.5; mx += 2.8) {
        kit.box(0.1, glassH + 0.04, 0.18, mx, KNEE_H + 0.08 + glassH * 0.5, lz, m.darkMetal, NO_SOLID);
      }
      const headH = wallH - WINDOW_TOP_H;
      if (headH > 0.05) {
        kit.box(span, headH, WALL_THICK, cx, WINDOW_TOP_H + headH * 0.5, lz, op.headerMat ?? mat, NO_SOLID);
      }
    }
    cursor = Math.max(cursor, op.to);
  }

  if (xEnd > cursor + 0.02) {
    const sw = xEnd - cursor;
    kit.box(sw, wallH, WALL_THICK, (cursor + xEnd) * 0.5, wallH * 0.5, lz, mat, {
      solid: true,
      collideH: wallH,
    });
  }
}

/**
 * Builds a ground-floor perimeter wall along the Z axis with solid masonry segments,
 * wide open doorways (0..4.0m completely clear, non-solid transom above), and
 * transparent glazed window bays (0.9m solid knee-wall + glass pane + mullions).
 * @param {import('./types.js').BuildingKit} kit
 * @param {number} lx
 * @param {number} wallH
 * @param {number} zStart
 * @param {number} zEnd
 * @param {readonly WallOpening[]} openings
 * @param {import('./types.js').MaterialKey} mat
 * @param {import('./types.js').MaterialKey} trimMat
 */
function addSegmentedWallZ(kit, lx, wallH, zStart, zEnd, openings, mat, trimMat) {
  const m = kit.mats;
  const sorted = openings.toSorted((a, b) => a.from - b.from);
  let cursor = zStart;

  for (const op of sorted) {
    if (op.from > cursor + 0.02) {
      const sd = op.from - cursor;
      kit.box(WALL_THICK, wallH, sd, lx, wallH * 0.5, (cursor + op.from) * 0.5, mat, {
        solid: true,
        collideH: wallH,
      });
    }
    const span = op.to - op.from;
    const cz = (op.from + op.to) * 0.5;
    if (op.kind === 'door') {
      const headerH = Math.max(0.25, wallH - DOOR_CLEAR_H);
      kit.box(WALL_THICK + 0.06, 0.1, span, lx, DOOR_CLEAR_H + 0.05, cz, m.darkMetal, NO_SOLID);
      if (headerH > 0.4) {
        const transomH = Math.min(0.55, headerH - 0.25);
        kit.box(0.1, transomH, span, lx, DOOR_CLEAR_H + 0.1 + transomH * 0.5, cz, m.glass, {
          ...NO_SOLID,
          castShadow: false,
        });
        const friezeH = headerH - transomH - 0.1;
        if (friezeH > 0.05) {
          kit.box(WALL_THICK, friezeH, span, lx, wallH - friezeH * 0.5, cz, op.headerMat ?? mat, NO_SOLID);
        }
      } else {
        kit.box(WALL_THICK, headerH, span, lx, DOOR_CLEAR_H + headerH * 0.5, cz, op.headerMat ?? mat, NO_SOLID);
      }
      kit.box(WALL_THICK + 0.04, DOOR_CLEAR_H, 0.08, lx, DOOR_CLEAR_H * 0.5, op.from + 0.04, m.darkMetal, NO_SOLID);
      kit.box(WALL_THICK + 0.04, DOOR_CLEAR_H, 0.08, lx, DOOR_CLEAR_H * 0.5, op.to - 0.04, m.darkMetal, NO_SOLID);
    } else {
      kit.box(WALL_THICK, KNEE_H, span, lx, KNEE_H * 0.5, cz, op.kneeMat ?? mat, {
        solid: true,
        collideH: wallH,
      });
      kit.box(WALL_THICK + 0.06, 0.08, span, lx, KNEE_H + 0.04, cz, trimMat, NO_SOLID);
      const glassH = WINDOW_TOP_H - (KNEE_H + 0.08);
      kit.box(0.1, glassH, span, lx, KNEE_H + 0.08 + glassH * 0.5, cz, m.glass, {
        ...NO_SOLID,
        castShadow: false,
      });
      for (let mz = op.from + 2.8; mz < op.to - 0.5; mz += 2.8) {
        kit.box(0.18, glassH + 0.04, 0.1, lx, KNEE_H + 0.08 + glassH * 0.5, mz, m.darkMetal, NO_SOLID);
      }
      const headH = wallH - WINDOW_TOP_H;
      if (headH > 0.05) {
        kit.box(WALL_THICK, headH, span, lx, WINDOW_TOP_H + headH * 0.5, cz, op.headerMat ?? mat, NO_SOLID);
      }
    }
    cursor = Math.max(cursor, op.to);
  }

  if (zEnd > cursor + 0.02) {
    const sd = zEnd - cursor;
    kit.box(WALL_THICK, wallH, sd, lx, wallH * 0.5, (cursor + zEnd) * 0.5, mat, {
      solid: true,
      collideH: wallH,
    });
  }
}

/**
 * Wing A: 5-story 1966 East MU Administrative Tower (h = 19.5m) & North Unitrans Terminal Wing.
 * Walkable West Tower Ground Gallery (lx in [+16..+33]) + North Terminal Lounge (lx in [+33..+49], lz in [-60..-48]).
 * @param {import('./types.js').BuildingKit} kit
 */
function buildEastTowerAndTerminal(kit) {
  const m = kit.mats;

  // Flush terrazzo floor & acoustic ceiling across Tower Gallery and North Terminal Lounge
  kit.box(32.4, 0.06, 41.4, 32.5, 0.03, -27.0, m.concrete, NO_SOLID);
  kit.box(15.4, 0.06, 11.4, 41.0, 0.03, -54.0, m.concrete, NO_SOLID);
  kit.box(32.2, 0.14, 41.2, 32.5, 4.92, -27.0, m.wood, NO_SOLID);
  kit.box(15.2, 0.14, 11.2, 41.0, 4.92, -54.0, m.wood, NO_SOLID);

  // Compact central structural elevator core (lx in [+33.0 .. +48.5], lz in [-40.0 .. -12.0])
  kit.box(15.5, 5.0, 28.0, 40.75, 2.5, -26.0, m.brick, { solid: true, collideH: 5.0 });

  // Ground-floor perimeter walls of East Tower (wallH = 5.0m)
  addSegmentedWallZ(kit, 16.25, 5.0, -47.5, -6.5, [
    { from: -46.0, to: -31.5, kind: 'window' },
    { from: -30.5, to: -24.5, kind: 'door' },
    { from: -23.5, to: -8.0, kind: 'window' },
  ], m.brick, m.stuccoTrim);
  addSegmentedWallX(kit, -6.25, 5.0, 16.0, 49.0, [
    { from: 17.2, to: 19.2, kind: 'window' },
    { from: 20.0, to: 26.5, kind: 'door' },
    { from: 28.0, to: 47.5, kind: 'window' },
  ], m.brick, m.stuccoTrim);
  addSegmentedWallX(kit, -47.75, 5.0, 16.0, 33.0, [
    { from: 17.5, to: 32.0, kind: 'window' },
  ], m.brick, m.stuccoTrim);
  addSegmentedWallZ(kit, 48.75, 5.0, -47.5, -6.5, [
    { from: -46.5, to: -40.5, kind: 'window' },
    { from: -11.5, to: -7.5, kind: 'window' },
  ], m.brick, m.stuccoTrim);

  // Ground-floor perimeter walls of North Unitrans Terminal Waiting Lounge (open south to Tower Gallery at lz = -48.0)
  addSegmentedWallX(kit, -59.75, 5.0, 33.0, 49.0, [
    { from: 34.0, to: 36.8, kind: 'window' },
    { from: 37.5, to: 44.5, kind: 'door' },
    { from: 45.2, to: 48.0, kind: 'window' },
  ], m.brick, m.stuccoTrim);
  addSegmentedWallZ(kit, 33.25, 5.0, -59.5, -48.0, [
    { from: -58.5, to: -49.0, kind: 'window' },
  ], m.brick, m.stuccoTrim);
  addSegmentedWallZ(kit, 48.75, 5.0, -59.5, -48.0, [
    { from: -58.5, to: -49.0, kind: 'window' },
  ], m.brick, m.stuccoTrim);

  // Brushed steel elevator doors along West face of elevator core (lx = 32.92)
  for (const ez of [-33.0, -26.0, -19.0]) {
    kit.box(0.14, 2.55, 2.35, 32.94, 1.275, ez, m.steel, NO_SOLID);
    kit.box(0.08, 2.32, 1.9, 32.9, 1.16, ez, m.bronze, NO_SOLID);
    kit.box(0.04, 2.32, 0.06, 32.87, 1.16, ez, m.darkMetal, NO_SOLID);
    kit.box(0.06, 0.24, 0.14, 32.88, 1.15, ez + 1.15, m.neonGold, NO_SOLID);
  }

  // Waiting benches inside Tower Gallery & Terminal Lounge
  for (const bz of [-33.0, -19.0]) {
    kit.box(0.8, 0.46, 3.2, 23.0, 0.23, bz, m.woodLight, { solid: true, collideH: 0.6 });
    kit.box(0.7, 0.08, 3.0, 23.0, 0.48, bz, m.navy, NO_SOLID);
  }
  for (const bx of [36.0, 46.0]) {
    kit.box(0.8, 0.46, 3.6, bx, 0.23, -54.0, m.woodLight, { solid: true, collideH: 0.6 });
    kit.box(0.7, 0.08, 3.4, bx, 0.48, -54.0, m.navy, NO_SOLID);
  }

  kit.sign('MEMORIAL UNION ELEVATORS', 'FLOORS 1-5 • ASUCD • BALLROOM', 4.6, 0.84, 32.82, 3.35, -26.0, {
    ry: -Math.PI / 2,
    bg: '#022851',
    fg: '#FFBF00',
    subColor: '#F3EAD8',
    border: '#FFBF00',
    emissive: true,
    doubleSide: true,
  });
  kit.sign('UNITRANS TRANSIT LOUNGE', 'REAL-TIME BUS ARRIVALS • MU TERMINAL', 5.2, 0.88, 41.0, 3.65, -48.4, {
    ry: Math.PI,
    bg: '#022851',
    fg: '#FFBF00',
    subColor: '#9FE7F5',
    border: '#2774AE',
    emissive: true,
    doubleSide: true,
  });

  // Explicit elevated upper-story colliders (floors 2-5, baseOffset = 5.0m)
  kit.collide(32.5, -27.0, 33.0, 42.0, 14.5, { baseOffset: 5.0 });
  kit.collide(41.0, -54.0, 16.0, 12.0, 3.4, { baseOffset: 5.0 });

  // Upper 4 tiers of 5-story East Tower (ly = 5.0 .. 19.5m, strictly NO_SOLID)
  kit.box(33.0, 14.5, 42.0, 32.5, 12.25, -27.0, m.brick, NO_SOLID);
  for (const px of [16.15, 48.85]) {
    for (const pz of [-47.85, -6.15]) {
      kit.box(1.15, 14.6, 1.15, px, 12.3, pz, m.stuccoTrim, NO_SOLID);
    }
  }
  const floorCentersY = [6.2, 9.8, 13.4, 17.0];
  for (const fy of floorCentersY) {
    kit.box(33.14, 1.62, 42.14, 32.5, fy, -27.0, m.windowWarm, NO_SOLID);
    kit.box(33.38, 0.48, 42.38, 32.5, fy + 1.65, -27.0, m.stuccoTrim, NO_SOLID);
  }
  kit.box(33.38, 0.48, 42.38, 32.5, 5.05, -27.0, m.stuccoTrim, NO_SOLID);
  kit.box(33.54, 0.52, 42.54, 32.5, 19.52, -27.0, m.stuccoTrim, NO_SOLID);
  kit.box(33.66, 0.18, 42.66, 32.5, 19.86, -27.0, m.darkMetal, NO_SOLID);

  // Upper brise-soleil concrete fin ribs & mullions (ly = 5.0 .. 19.3m, clear of ground doorways)
  for (let lx = 18.5; lx <= 46.5; lx += 4.0) {
    kit.box(0.32, 14.2, 0.72, lx, 12.1, -48.18, m.stuccoTrim, NO_SOLID);
    kit.box(0.32, 14.2, 0.72, lx, 12.1, -5.82, m.stuccoTrim, NO_SOLID);
    if (lx < 46.5) {
      kit.box(0.14, 13.8, 0.24, lx + 2.0, 11.9, -48.08, m.darkMetal, NO_SOLID);
      kit.box(0.14, 13.8, 0.24, lx + 2.0, 11.9, -5.92, m.darkMetal, NO_SOLID);
    }
  }
  for (let lz = -45.0; lz <= -9.0; lz += 4.5) {
    kit.box(0.72, 14.2, 0.32, 49.18, 12.1, lz, m.stuccoTrim, NO_SOLID);
    kit.box(0.72, 14.2, 0.32, 15.82, 12.1, lz, m.stuccoTrim, NO_SOLID);
    if (lz < -9.0) {
      kit.box(0.24, 13.8, 0.14, 49.08, 11.9, lz + 2.25, m.darkMetal, NO_SOLID);
      kit.box(0.24, 13.8, 0.14, 15.92, 11.9, lz + 2.25, m.darkMetal, NO_SOLID);
    }
  }

  // Rooftop mechanical penthouse screen, HVAC chillers & mast (NO_SOLID)
  kit.box(18.0, 2.5, 22.0, 32.5, 21.0, -27.0, m.navy, NO_SOLID);
  kit.box(18.4, 0.36, 22.4, 32.5, 22.25, -27.0, m.stuccoTrim, NO_SOLID);
  kit.box(18.5, 0.16, 22.5, 32.5, 22.52, -27.0, m.gold, NO_SOLID);
  for (const [hx, hz] of [
    [27.0, -33.0],
    [38.0, -33.0],
    [27.0, -21.0],
    [38.0, -21.0],
  ]) {
    kit.cyl(1.1, 1.1, 1.15, hx, 22.8, hz, m.steel, NO_SOLID);
    kit.cyl(1.18, 1.18, 0.14, hx, 23.42, hz, m.darkMetal, NO_SOLID);
  }
  kit.cyl(0.12, 0.18, 4.2, 32.5, 24.4, -27.0, m.steel, NO_SOLID);
  kit.ring(0.55, 0.72, 32.5, 25.6, -27.0, m.goldMetal, { ...NO_SOLID, rx: Math.PI / 2 });

  // Upper tier of North Terminal Pavilion (ly = 5.0 .. 8.85m, strictly NO_SOLID)
  kit.box(16.0, 3.4, 12.0, 41.0, 6.7, -54.0, m.brick, NO_SOLID);
  kit.box(16.14, 1.85, 12.14, 41.0, 6.4, -54.0, m.windowWarm, NO_SOLID);
  kit.box(16.32, 0.42, 12.32, 41.0, 5.0, -54.0, m.stuccoTrim, NO_SOLID);
  kit.box(16.42, 0.52, 12.42, 41.0, 8.52, -54.0, m.stuccoTrim, NO_SOLID);
  kit.box(16.5, 0.18, 12.5, 41.0, 8.85, -54.0, m.darkMetal, NO_SOLID);
  for (const px of [34.0, 37.2, 44.8, 48.0]) {
    kit.box(0.32, 8.2, 0.56, px, 4.3, -60.12, m.stuccoTrim, NO_SOLID);
  }
  for (const px of [37.6, 41.0, 44.4]) {
    kit.box(0.32, 3.6, 0.56, px, 6.6, -60.12, m.stuccoTrim, NO_SOLID);
  }

  // Cantilevered North Bus Terminal canopy (overhangs to lz = -61.98, NO_SOLID)
  kit.box(14.6, 0.28, 2.2, 41.0, 4.35, -60.85, m.darkMetal, NO_SOLID);
  kit.box(14.2, 0.1, 2.0, 41.0, 4.18, -60.85, m.wood, NO_SOLID);
  kit.box(14.7, 0.08, 2.26, 41.0, 4.52, -60.85, m.gold, NO_SOLID);
  for (const sx of [35.2, 39.0, 43.0, 46.8]) {
    kit.box(0.1, 0.1, 2.1, sx, 5.05, -60.75, m.steel, { ...NO_SOLID, rx: 0.52 });
  }

  // Skyline Tower & Terminal Signage
  kit.sign('MEMORIAL UNION', 'UC DAVIS • EST. 1955', 14.0, 2.4, 32.5, 18.25, -48.5, {
    ry: Math.PI,
    bg: '#022851',
    fg: '#FFBF00',
    subColor: '#F3EAD8',
    border: '#FFBF00',
    emissive: true,
    doubleSide: true,
  });
  kit.sign('MEMORIAL UNION', 'UC DAVIS • EST. 1955', 14.0, 2.4, 32.5, 18.25, -5.5, {
    ry: 0,
    bg: '#022851',
    fg: '#FFBF00',
    subColor: '#F3EAD8',
    border: '#FFBF00',
    emissive: true,
    doubleSide: true,
  });
  kit.sign('MU TERMINAL', 'UNITRANS • HOWARD WAY TRANSIT', 7.2, 0.88, 41.0, 4.98, -61.8, {
    ry: Math.PI,
    bg: '#022851',
    fg: '#FFBF00',
    subColor: '#9FE7F5',
    border: '#2774AE',
    emissive: true,
    doubleSide: true,
  });
}

/**
 * Wing B: Central 2.5-Story Renewal Concourse & Walkable Student Lounge (h = 10.8m).
 * Spans lx in [-15.0 .. +16.0], lz in [-6.0 .. +18.0] with 10m North/South Quad entrances,
 * 6m NE passage, 6m West CoHo bridge passage, and 7m East Tower/Store passage.
 * @param {import('./types.js').BuildingKit} kit
 */
function buildCentralConcourse(kit) {
  const m = kit.mats;

  // Flush terrazzo floor, center Aggie medallion, & warm acoustic cedar ceiling
  kit.box(30.4, 0.06, 23.4, 0.5, 0.03, 6.0, m.concrete, NO_SOLID);
  kit.cyl(2.1, 2.1, 0.03, -3.0, 0.075, 6.0, m.navy, NO_SOLID);
  kit.ring(2.12, 2.55, -3.0, 0.095, 6.0, m.gold, { ...NO_SOLID, rx: -Math.PI / 2 });

  kit.box(30.2, 0.14, 23.2, 0.5, 4.92, 6.0, m.wood, NO_SOLID);
  for (let lz = -3.0; lz <= 15.0; lz += 4.5) {
    kit.box(29.8, 0.22, 0.28, 0.5, 4.78, lz, m.woodLight, NO_SOLID);
  }

  // Covered pedestrian bridge linking Wing B West Passage (-15.0) to CoHo (-18.5) at lz in [+11.5..+17.5]
  kit.box(3.5, 0.06, 6.0, -16.75, 0.03, 14.5, m.concrete, NO_SOLID);
  kit.box(3.7, 0.24, 6.4, -16.75, 4.86, 14.5, m.navy, NO_SOLID);
  kit.box(3.4, 0.1, 6.0, -16.75, 4.7, 14.5, m.woodLight, NO_SOLID);

  // Ground-floor perimeter walls of Wing B (wallH = 5.0m)
  addSegmentedWallX(kit, 17.75, 5.0, -15.0, 16.0, [
    { from: -13.8, to: -9.0, kind: 'window' },
    { from: -8.0, to: 2.0, kind: 'door' },
    { from: 3.0, to: 14.8, kind: 'window' },
  ], m.brick, m.stuccoTrim);
  addSegmentedWallX(kit, -5.75, 5.0, -15.0, 16.0, [
    { from: -13.8, to: -9.0, kind: 'window' },
    { from: -8.0, to: 2.0, kind: 'door' },
    { from: 3.0, to: 8.2, kind: 'window' },
    { from: 9.0, to: 15.0, kind: 'door' },
  ], m.brick, m.stuccoTrim);
  addSegmentedWallZ(kit, -14.75, 5.0, -5.5, 17.5, [
    { from: -4.8, to: 10.5, kind: 'window' },
    { from: 11.5, to: 17.5, kind: 'door' },
  ], m.brick, m.stuccoTrim);
  addSegmentedWallZ(kit, 15.75, 5.0, -5.5, 17.5, [
    { from: -4.8, to: 0.7, kind: 'window' },
    { from: 1.5, to: 8.5, kind: 'door' },
    { from: 9.5, to: 16.8, kind: 'window' },
  ], m.brick, m.stuccoTrim);

  // ASUCD Information & Welcome Desk at (+8.5, +11.0)
  kit.collide(8.5, 11.0, 4.2, 1.4, 1.2);
  kit.box(4.2, 1.0, 1.35, 8.5, 0.5, 11.0, m.brick, NO_SOLID);
  kit.box(4.36, 0.12, 1.5, 8.5, 1.06, 11.0, m.woodLight, NO_SOLID);
  kit.box(4.0, 0.2, 0.14, 8.5, 0.9, 11.68, m.navy, NO_SOLID);
  kit.sign('ASUCD INFO DESK', 'CAMPUS MAPS • EVENTS • LOST & FOUND', 3.4, 0.72, 8.5, 2.45, 11.0, {
    ry: 0,
    bg: '#022851',
    fg: '#FFBF00',
    subColor: '#F3EAD8',
    border: '#FFBF00',
    emissive: true,
    doubleSide: true,
  });

  // West Lounge Aggie Navy & Gold sofas and coffee tables along lx = -12.0 (leaving 6.5m+ central walkway)
  for (const lz of [-1.5, 5.5]) {
    kit.box(1.1, 0.82, 3.2, -12.4, 0.41, lz, m.navy, { solid: true, collideH: 0.9 });
    kit.box(0.32, 0.36, 3.0, -12.78, 0.92, lz, m.gold, NO_SOLID);
    kit.box(0.9, 0.44, 1.8, -10.8, 0.22, lz, m.woodLight, { solid: true, collideH: 0.6 });
  }

  // Upper 2nd Floor Bridge & Skylight Clerestory (ly = 5.0 .. 10.8m, strictly NO_SOLID + baseOffset: 5.0)
  kit.collide(0.5, 6.0, 31.0, 24.0, 5.8, { baseOffset: 5.0 });

  kit.box(31.2, 0.45, 24.2, 0.5, 5.225, 6.0, m.concrete, NO_SOLID);
  kit.box(29.8, 4.6, 22.6, 0.5, 7.75, 6.0, m.windowWarm, NO_SOLID);
  kit.box(30.4, 4.5, 0.14, 0.5, 7.75, 17.98, m.glass, NO_SOLID);
  kit.box(30.4, 4.5, 0.14, 0.5, 7.75, -5.98, m.glass, NO_SOLID);
  kit.box(0.14, 4.5, 23.2, -14.98, 7.75, 6.0, m.glass, NO_SOLID);
  kit.box(31.4, 0.42, 24.4, 0.5, 7.55, 6.0, m.stuccoTrim, NO_SOLID);
  kit.box(31.6, 0.65, 24.6, 0.5, 10.48, 6.0, m.stuccoTrim, NO_SOLID);
  kit.box(31.7, 0.22, 24.7, 0.5, 10.91, 6.0, m.navy, NO_SOLID);

  kit.box(0.95, 5.6, 24.3, -14.55, 7.8, 6.0, m.brick, NO_SOLID);
  kit.box(0.95, 5.6, 24.3, 15.55, 7.8, 6.0, m.brick, NO_SOLID);
  for (let lx = -13.0; lx <= 14.0; lx += 3.0) {
    kit.box(0.16, 4.9, 0.22, lx, 7.75, 18.08, m.darkMetal, NO_SOLID);
    kit.box(0.16, 4.9, 0.22, lx, 7.75, -6.08, m.darkMetal, NO_SOLID);
  }

  // Cantilevered North & South Concourse Entrance Canopies (NO_SOLID)
  for (const [lz, strutZ, strutRx] of [
    [19.65, 19.4, -0.42],
    [-7.65, -7.4, 0.42],
  ]) {
    kit.box(13.6, 0.34, 3.4, -3.0, 4.88, lz, m.navy, NO_SOLID);
    kit.box(13.0, 0.12, 3.0, -3.0, 4.68, lz, m.wood, NO_SOLID);
    kit.box(13.7, 0.08, 3.46, -3.0, 5.08, lz, m.gold, NO_SOLID);
    kit.box(0.12, 0.12, 3.2, -8.5, 5.65, strutZ, m.steel, { ...NO_SOLID, rx: strutRx });
    kit.box(0.12, 0.12, 3.2, 2.5, 5.65, strutZ, m.steel, { ...NO_SOLID, rx: strutRx });
  }

  // Rooftop Mezzanine Clerestory Louvers (ly = 11.1+, NO_SOLID)
  kit.box(26.0, 0.32, 3.2, 0.5, 11.18, 6.0, m.darkMetal, NO_SOLID);
  kit.box(25.6, 0.72, 2.8, 0.5, 11.68, 6.0, m.glass, NO_SOLID);
  kit.box(26.4, 0.2, 3.4, 0.5, 12.14, 6.0, m.navy, NO_SOLID);
  kit.box(26.5, 0.08, 3.46, 0.5, 12.28, 6.0, m.gold, NO_SOLID);
  for (let lx = -11.5; lx <= 12.5; lx += 3.0) {
    kit.box(0.14, 0.78, 3.05, lx, 11.68, 6.0, m.steel, NO_SOLID);
  }

  // North & South Concourse Canopy Signs
  kit.sign('MEMORIAL UNION • MAIN CONCOURSE', 'ASUCD • STUDENT UNION • ATRIUM', 9.2, 1.05, -3.0, 5.65, 21.42, {
    ry: 0,
    bg: '#022851',
    fg: '#FFBF00',
    subColor: '#E2E8F0',
    border: '#FFBF00',
    emissive: true,
    doubleSide: true,
  });
  kit.sign('ASUCD • STUDENT UNION', 'MEMORIAL UNION • NORTH ATRIUM', 9.2, 1.05, -3.0, 5.65, -9.42, {
    ry: Math.PI,
    bg: '#022851',
    fg: '#FFBF00',
    subColor: '#9FE7F5',
    border: '#FFBF00',
    emissive: true,
    doubleSide: true,
  });
}

/**
 * Wing C: West LEED-Gold CoHo (Coffee House) Wing (h = 8.4m).
 * Hollow brick & glass perimeter walls: lx in [-62.0 .. -18.5], lz in [+10.0 .. +56.0].
 * East covered patio colonnade extends to lx = -13.2 with columns at lz = 14, 24, 34, 52.
 * @param {import('./types.js').BuildingKit} kit
 */
function buildWestCoHoWing(kit) {
  const m = kit.mats;

  // Flush warm sandstone & quarry-tile floor + exposed cedar ceiling beams
  kit.box(43.0, 0.06, 45.5, -40.25, 0.03, 33.0, m.sandstone, NO_SOLID);
  kit.box(9.0, 0.07, 36.0, -57.0, 0.035, 31.0, m.terracotta, NO_SOLID);
  kit.box(42.8, 0.14, 45.2, -40.25, 5.32, 33.0, m.wood, NO_SOLID);
  for (const bz of [18.0, 26.0, 34.0, 42.0, 50.0]) {
    kit.box(42.4, 0.28, 0.34, -40.25, 5.14, bz, m.woodLight, NO_SOLID);
  }

  // Ground-floor perimeter walls (wallH = 5.4m) with 3 wide open doorways
  addSegmentedWallZ(kit, -18.75, 5.4, 10.0, 56.0, [
    { from: 11.5, to: 17.5, kind: 'door' },
    { from: 19.0, to: 34.0, kind: 'window' },
    { from: 35.5, to: 42.5, kind: 'door' },
    { from: 44.0, to: 54.5, kind: 'window' },
  ], m.brick, m.stuccoTrim);
  addSegmentedWallX(kit, 55.75, 5.4, -61.5, -19.0, [
    { from: -60.5, to: -39.5, kind: 'window' },
    { from: -38.0, to: -30.0, kind: 'door' },
    { from: -28.5, to: -20.0, kind: 'window' },
  ], m.brick, m.stuccoTrim);
  addSegmentedWallZ(kit, -61.75, 5.4, 10.0, 56.0, [
    { from: 13.0, to: 21.0, kind: 'window' },
    { from: 26.0, to: 38.0, kind: 'window' },
    { from: 43.0, to: 53.0, kind: 'window' },
  ], m.brick, m.stuccoTrim);
  addSegmentedWallX(kit, 10.25, 5.4, -61.5, -19.0, [
    { from: -58.0, to: -42.0, kind: 'window' },
    { from: -37.0, to: -21.0, kind: 'window' },
  ], m.brick, m.stuccoTrim);

  // CoHo Coffee & Bakery Espresso Bar (lx in [-35..-24], lz = 13.0)
  kit.box(11.0, 1.08, 1.5, -29.5, 0.54, 13.0, m.wood, { solid: true, collideH: 1.2 });
  kit.box(11.2, 0.1, 1.66, -29.5, 1.12, 13.0, m.concreteDark, NO_SOLID);
  kit.box(9.0, 1.4, 0.85, -29.5, 0.7, 11.2, m.espresso, { solid: true, collideH: 1.5 });
  kit.box(2.2, 0.55, 0.6, -32.2, 1.44, 13.0, m.glass, NO_SOLID);
  kit.box(1.8, 0.65, 0.55, -27.2, 1.48, 11.2, m.steel, NO_SOLID);
  kit.sign('COHO COFFEE & BAKERY', 'ESPRESSO • COLD BREW • PASTRIES', 6.4, 0.96, -29.5, 3.65, 11.1, {
    ry: 0,
    bg: '#1D140E',
    fg: '#FFBF00',
    subColor: '#F3EAD8',
    border: '#D9822B',
    emissive: true,
    doubleSide: true,
  });

  // TxMx Grill / Croutons & Ciao Pizza Counter (lx = -58.5, lz in [20..44])
  kit.box(1.8, 1.08, 24.0, -58.5, 0.54, 32.0, m.woodLight, { solid: true, collideH: 1.2 });
  kit.box(1.94, 0.1, 24.2, -58.5, 1.12, 32.0, m.terracotta, NO_SOLID);
  kit.box(1.4, 2.5, 22.0, -60.5, 1.25, 32.0, m.brick, { solid: true, collideH: 2.7 });
  kit.box(0.8, 0.7, 1.4, -59.9, 1.35, 40.0, m.ember, NO_SOLID);
  kit.sign('TXMX GRILL', 'BURRITOS • BOWLS • TACOS', 5.2, 1.0, -59.7, 3.55, 24.0, {
    ry: Math.PI / 2,
    bg: '#7C2D12',
    fg: '#FFBF00',
    subColor: '#F3EAD8',
    border: '#D9822B',
    emissive: true,
    doubleSide: true,
  });
  kit.sign('CROUTONS', 'FRESH SALADS • SOUPS • PANINIS', 5.2, 1.0, -59.7, 3.55, 32.0, {
    ry: Math.PI / 2,
    bg: '#14532D',
    fg: '#FFBF00',
    subColor: '#E2E8F0',
    border: '#34D399',
    emissive: true,
    doubleSide: true,
  });
  kit.sign('CIAO PIZZA', 'WOOD-FIRED SLICES • PASTA', 5.2, 1.0, -59.7, 3.55, 40.0, {
    ry: Math.PI / 2,
    bg: '#7F1D1D',
    fg: '#FFBF00',
    subColor: '#F3EAD8',
    border: '#F87171',
    emissive: true,
    doubleSide: true,
  });

  // Communal wooden dining tables & benches (grid at lx = [-45, -36, -27], lz = [24, 34, 44], >= 6m aisles)
  for (const tx of [-45.0, -36.0, -27.0]) {
    for (const tz of [24.0, 34.0, 44.0]) {
      kit.collide(tx, tz, 2.6, 2.0, 0.85);
      kit.box(2.4, 0.08, 1.1, tx, 0.74, tz, m.woodLight, NO_SOLID);
      kit.box(0.12, 0.7, 0.9, tx - 0.9, 0.35, tz, m.darkMetal, NO_SOLID);
      kit.box(0.12, 0.7, 0.9, tx + 0.9, 0.35, tz, m.darkMetal, NO_SOLID);
      kit.box(2.2, 0.07, 0.42, tx, 0.44, tz - 0.78, m.wood, NO_SOLID);
      kit.box(2.2, 0.07, 0.42, tx, 0.44, tz + 0.78, m.wood, NO_SOLID);
    }
  }

  // Explicit elevated upper cedar clerestory collider (ly = 5.4 .. 8.4m)
  kit.collide(-40.25, 33.0, 43.5, 46.0, 3.0, { baseOffset: 5.4 });

  // Upper CoHo cedar band, parapet & pilasters (ly >= 5.4m, strictly NO_SOLID)
  kit.box(43.68, 2.25, 46.18, -40.25, 6.525, 33.0, m.woodLight, NO_SOLID);
  kit.box(43.84, 0.34, 46.34, -40.25, 7.78, 33.0, m.stuccoTrim, NO_SOLID);
  kit.box(43.94, 0.14, 46.44, -40.25, 8.02, 33.0, m.darkMetal, NO_SOLID);

  for (const px of [-61.85, -18.65]) {
    for (const pz of [10.15, 55.85]) {
      kit.box(0.9, 7.8, 0.9, px, 3.9, pz, m.brick, NO_SOLID);
    }
  }

  // Vertical cedar sun-shading fins (clear of doorways)
  for (const lz of [19.5, 24.0, 28.5, 33.0, 45.0, 49.5, 53.5]) {
    kit.box(0.28, 4.3, 0.18, -18.3, 2.7, lz, m.wood, NO_SOLID);
  }
  for (const lx of [-56.0, -51.5, -47.0, -42.5, -27.5, -23.0]) {
    kit.box(0.18, 4.3, 0.28, lx, 2.7, 56.2, m.wood, NO_SOLID);
  }

  // Two stepped LEED-Gold daylighting clerestory monitors & rooftop solar PV array (NO_SOLID)
  for (const mz of [22.0, 44.0]) {
    kit.box(34.0, 0.88, 6.4, -40.25, 8.28, mz, m.stuccoTrim, NO_SOLID);
    kit.box(33.4, 0.56, 0.14, -40.25, 8.32, mz + 3.22, m.windowWarm, NO_SOLID);
    kit.box(34.4, 0.18, 6.8, -40.25, 8.78, mz, m.darkMetal, NO_SOLID);
  }
  for (let lx = -55.0; lx <= -25.0; lx += 6.0) {
    kit.box(4.4, 0.12, 3.0, lx, 8.38, 33.0, m.navy, { ...NO_SOLID, rx: 0.24 });
  }

  // East covered patio colonnade (lx = -18.5 .. -13.2; columns clear of NE bridge lz in [11.5..17.5] and East doorway)
  for (const lz of [10.8, 19.0, 26.5, 34.0, 52.0]) {
    kit.cyl(0.15, 0.17, 4.5, -13.5, 2.25, lz, m.steel, { solid: true, collideH: 4.6 });
  }
  kit.box(0.24, 0.26, 44.2, -13.5, 4.58, 33.0, m.darkMetal, NO_SOLID);
  kit.box(0.2, 0.2, 44.2, -15.9, 4.58, 33.0, m.wood, NO_SOLID);
  kit.box(0.16, 0.16, 44.2, -18.2, 4.58, 33.0, m.wood, NO_SOLID);
  for (let lz = 11.5; lz <= 54.5; lz += 3.0) {
    kit.box(5.3, 0.16, 0.18, -15.85, 4.74, lz, m.woodLight, NO_SOLID);
  }

  // Outdoor umbrella & wood cafe tables (clear of South 8m doorway at [-38..-30], NE bridge, & MU_BOOKSTORE_CART)
  const cafeSpots = [
    [-25.0, 58.8, true],
    [-43.5, 58.8, false],
    [-51.0, 58.8, true],
    [-16.2, 29.0, false],
  ];
  for (const [tx, tz, goldTop] of cafeSpots) {
    const cx = Number(tx);
    const cz = Number(tz);
    kit.cyl(0.08, 0.1, 2.25, cx, 1.125, cz, m.steel, { solid: true, collideH: 2.3 });
    kit.cyl(0.68, 0.68, 0.08, cx, 0.78, cz, m.woodLight, NO_SOLID);
    kit.cone(1.18, 0.62, cx, 2.36, cz, goldTop ? m.ochre : m.navy, { ...NO_SOLID, segs: 6 });
  }

  // South CoHo terrace planters & cedar benches (clear of South 8m doorway at [-38..-30])
  for (const px of [-20.5, -58.0]) {
    kit.box(1.4, 0.6, 0.9, px, 0.3, 57.6, m.concreteDark, NO_SOLID);
    kit.sphere(0.48, px, 0.95, 57.6, m.canopyGreen, NO_SOLID);
  }
  for (const bx of [-22.8, -46.0, -54.0]) {
    kit.box(2.1, 0.45, 0.62, bx, 0.225, 57.1, m.woodLight, NO_SOLID);
  }

  // CoHo Signage facing South Courtyard & East Patio
  kit.sign('THE COHO • COFFEE HOUSE', 'FRESH ROAST • BAKERY • DINING', 7.4, 1.15, -13.18, 4.15, 38.0, {
    ry: Math.PI / 2,
    bg: '#1D140E',
    fg: '#FFBF00',
    subColor: '#F3EAD8',
    border: '#D9822B',
    emissive: true,
    doubleSide: true,
  });
  kit.sign('THE COHO • COFFEE HOUSE', 'LEED GOLD • STUDENT RUN SINCE 1968', 8.0, 1.15, -34.0, 5.2, 56.25, {
    ry: 0,
    bg: '#1D140E',
    fg: '#FFBF00',
    subColor: '#F3EAD8',
    border: '#D9822B',
    emissive: true,
    doubleSide: true,
  });
}

/**
 * Wing D: South-East UC Davis Campus Store (h = 11.4m) & Walk-In MU Games Area Loggia.
 * Campus Store: lx in [+16.0 .. +42.0], lz in [+18.0 .. +43.0].
 * Games Area Loggia: lx in [+10.8 .. +16.0], lz in [+19.5 .. +34.0].
 * @param {import('./types.js').BuildingKit} kit
 * @returns {{ kingpin: import('./types.js').MeshHandle, laneBall: import('./types.js').MeshHandle, pinballSpinner: import('./types.js').MeshHandle }}
 */
function buildCampusStoreAndGames(kit) {
  const m = kit.mats;

  // Walkable tiled retail floor & ceiling for UC Davis Campus Store
  kit.box(25.4, 0.06, 24.4, 29.0, 0.03, 30.5, m.concrete, NO_SOLID);
  kit.box(25.2, 0.14, 24.2, 29.0, 5.32, 30.5, m.stucco, NO_SOLID);

  // Ground-floor perimeter walls of Campus Store (wallH = 5.4m)
  addSegmentedWallX(kit, 42.75, 5.4, 16.0, 42.0, [
    { from: 17.2, to: 24.5, kind: 'window' },
    { from: 25.5, to: 32.5, kind: 'door' },
    { from: 33.5, to: 40.8, kind: 'window' },
  ], m.warmBrick, m.stuccoTrim);
  addSegmentedWallX(kit, 18.25, 5.4, 16.0, 42.0, [
    { from: 19.5, to: 26.0, kind: 'door' },
    { from: 27.5, to: 40.5, kind: 'window' },
  ], m.warmBrick, m.stuccoTrim);
  addSegmentedWallZ(kit, 16.25, 5.4, 18.5, 42.5, [
    { from: 27.5, to: 33.5, kind: 'window' },
    { from: 34.5, to: 40.5, kind: 'door' },
  ], m.warmBrick, m.stuccoTrim);
  addSegmentedWallZ(kit, 41.75, 5.4, 18.5, 42.5, [
    { from: 20.0, to: 28.0, kind: 'window' },
    { from: 33.0, to: 41.0, kind: 'window' },
  ], m.warmBrick, m.stuccoTrim);

  // Campus Store interior furnishings (>= 3.8m clear aisles)
  for (const iz of [29.0, 35.5]) {
    kit.collide(23.5, iz, 2.6, 1.6, 1.1);
    kit.box(2.5, 0.9, 1.5, 23.5, 0.45, iz, m.woodLight, NO_SOLID);
    kit.box(0.85, 0.24, 0.85, 22.8, 1.02, iz, m.navy, NO_SOLID);
    kit.box(0.85, 0.24, 0.85, 24.2, 1.02, iz, m.gold, NO_SOLID);
  }

  // TechHub Apple/Campus Computer Counter
  kit.collide(32.0, 23.0, 4.8, 1.4, 1.1);
  kit.box(4.7, 0.96, 1.35, 32.0, 0.48, 23.0, m.white, NO_SOLID);
  kit.box(4.8, 0.08, 1.45, 32.0, 0.98, 23.0, m.steel, NO_SOLID);
  for (const mx of [30.4, 32.0, 33.6]) {
    kit.box(0.54, 0.36, 0.06, mx, 1.24, 23.0, m.neonCyan, NO_SOLID);
    kit.box(0.24, 0.08, 0.2, mx, 1.06, 23.0, m.steel, NO_SOLID);
  }
  kit.sign('TECHHUB', 'AUTHORIZED CAMPUS TECH', 3.6, 0.72, 32.0, 3.2, 23.0, {
    ry: 0,
    bg: '#0F172A',
    fg: '#9FE7F5',
    subColor: '#E2E8F0',
    border: '#38BDF8',
    emissive: true,
    doubleSide: true,
  });

  // East Textbook Wall Shelving (along lx = 40.6, lz in [23.5 .. 37.5])
  kit.box(1.0, 2.2, 14.0, 40.6, 1.1, 30.5, m.wood, { solid: true, collideH: 2.3 });
  /** @type {Array<[number, import('./types.js').MaterialKey]>} */
  const shelfRunMats = [
    [25.5, m.navy],
    [28.5, m.gold],
    [31.5, m.hotRed],
    [34.5, m.teal],
  ];
  for (const [sz, bookMat] of shelfRunMats) {
    kit.box(0.26, 1.4, 2.2, 40.05, 1.2, sz, bookMat, NO_SOLID);
  }

  // South Checkout Counter (east of South entrance, lx = 36.2, lz = 38.8)
  kit.box(4.0, 1.05, 1.2, 36.2, 0.525, 38.8, m.navy, { solid: true, collideH: 1.15 });
  kit.box(4.1, 0.1, 1.3, 36.2, 1.08, 38.8, m.woodLight, NO_SOLID);
  kit.box(0.45, 0.32, 0.45, 35.2, 1.28, 38.8, m.darkMetal, NO_SOLID);
  kit.box(0.45, 0.32, 0.45, 37.2, 1.28, 38.8, m.darkMetal, NO_SOLID);

  // Explicit elevated upper-floor collider for Campus Store (ly = 5.4 .. 11.4m)
  kit.collide(29.0, 30.5, 26.0, 25.0, 6.0, { baseOffset: 5.4 });

  // Upper 2nd story of UC Davis Campus Store (ly = 5.4 .. 11.54m, strictly NO_SOLID)
  kit.box(26.0, 5.4, 25.0, 29.0, 8.1, 30.5, m.warmBrick, NO_SOLID);
  kit.box(26.3, 0.42, 25.3, 29.0, 5.4, 30.5, m.stuccoTrim, NO_SOLID);
  kit.box(26.44, 0.55, 25.44, 29.0, 11.05, 30.5, m.stuccoTrim, NO_SOLID);
  kit.box(26.54, 0.22, 25.54, 29.0, 11.4, 30.5, m.navy, NO_SOLID);
  kit.box(26.6, 0.08, 25.6, 29.0, 11.54, 30.5, m.gold, NO_SOLID);

  kit.box(0.16, 3.6, 20.0, 15.92, 8.1, 30.5, m.windowWarm, NO_SOLID);
  kit.box(20.0, 3.6, 0.16, 29.0, 8.1, 43.08, m.windowWarm, NO_SOLID);
  kit.box(0.16, 3.2, 20.0, 42.08, 8.1, 30.5, m.windowWarm, NO_SOLID);

  for (const lx of [19.0, 24.0, 29.0, 34.0, 39.0]) {
    kit.box(0.36, 5.4, 0.32, lx, 8.2, 43.14, m.stuccoTrim, NO_SOLID);
  }
  for (const lz of [21.5, 26.0, 30.5, 35.0, 39.5]) {
    kit.box(0.32, 5.4, 0.36, 42.14, 8.2, lz, m.stuccoTrim, NO_SOLID);
    kit.box(0.18, 5.2, 0.18, 15.88, 8.2, lz, m.darkMetal, NO_SOLID);
  }

  // South Campus Store entrance canopy (canopy NO_SOLID, ground columns solid)
  kit.box(12.2, 0.32, 3.3, 29.0, 4.65, 44.75, m.navy, NO_SOLID);
  kit.box(11.6, 0.12, 2.9, 29.0, 4.46, 44.75, m.woodLight, NO_SOLID);
  kit.box(12.3, 0.08, 3.36, 29.0, 4.84, 44.75, m.gold, NO_SOLID);
  for (const cx of [23.6, 34.4]) {
    kit.cyl(0.14, 0.16, 4.5, cx, 2.25, 45.8, m.steel, { solid: true, collideH: 4.5 });
  }

  // Campus Store Signage
  kit.sign('UC DAVIS CAMPUS STORE', 'AGGIE GEAR • BOOKS • TECHHUB', 9.0, 1.25, 29.0, 5.48, 46.48, {
    ry: 0,
    bg: '#022851',
    fg: '#FFBF00',
    subColor: '#E2E8F0',
    border: '#FFBF00',
    emissive: true,
    doubleSide: true,
  });
  kit.sign('UC DAVIS CAMPUS STORE', 'TEXTBOOKS • APPAREL • SUPPLIES', 7.6, 1.1, 15.78, 9.6, 37.5, {
    ry: -Math.PI / 2,
    bg: '#022851',
    fg: '#FFBF00',
    subColor: '#9FE7F5',
    border: '#FFBF00',
    emissive: true,
    doubleSide: true,
  });

  // Walk-In MU Games Area Loggia (lx in [10.8 .. 16.0], lz in [19.5 .. 34.0])
  kit.box(5.2, 0.06, 14.5, 13.4, 0.03, 26.75, m.concrete, NO_SOLID);
  kit.collide(13.4, 26.75, 5.2, 14.5, 0.5, { baseOffset: 4.65 });

  for (const lx of [11.05, 15.75]) {
    for (const lz of [20.0, 27.0, 33.6]) {
      kit.cyl(0.12, 0.14, 4.65, lx, 2.325, lz, m.steel, { solid: true, collideH: 4.65 });
    }
    kit.box(0.2, 0.24, 14.2, lx, 4.74, 26.75, m.darkMetal, NO_SOLID);
  }
  kit.box(5.2, 0.18, 14.6, 13.4, 4.96, 26.75, m.navy, NO_SOLID);
  kit.box(4.8, 0.08, 14.0, 13.4, 4.84, 26.75, m.wood, NO_SOLID);
  kit.box(5.26, 0.08, 14.66, 13.4, 5.08, 26.75, m.gold, NO_SOLID);
  for (const lz of [22.0, 26.75, 31.5]) {
    kit.box(4.9, 0.16, 0.16, 13.4, 4.72, lz, m.woodLight, NO_SOLID);
  }

  // Open walk-in 10-pin bowling lane (lx in [12.4 .. 14.4], lz in [21.2 .. 26.0], low 0.8m transparent barrier)
  kit.collide(13.4, 23.85, 1.9, 5.4, 0.9);
  kit.box(2.0, 3.8, 0.22, 13.4, 1.9, 21.12, m.espresso, NO_SOLID);
  kit.box(1.9, 0.8, 0.14, 13.4, 0.4, 26.5, m.glass, NO_SOLID);
  kit.box(0.08, 0.72, 5.2, 12.46, 0.36, 23.85, m.glass, NO_SOLID);
  kit.box(0.08, 0.72, 5.2, 14.34, 0.36, 23.85, m.glass, NO_SOLID);
  kit.box(1.45, 0.12, 4.6, 13.4, 0.12, 23.7, m.woodLight, NO_SOLID);
  kit.box(1.75, 0.68, 1.0, 13.4, 1.75, 21.9, m.navy, NO_SOLID);

  // 10-pin triangle rack (lead pin is dynamic golden kingpin)
  /** @type {import('./types.js').MeshHandle | null} */
  let kingpin = null;
  const rowOffsets = [0, -0.22, -0.44, -0.66];
  for (let row = 0; row < rowOffsets.length; row += 1) {
    const count = row + 1;
    const pz = 22.6 + rowOffsets[row];
    for (let col = 0; col < count; col += 1) {
      const px = 13.4 + (col - (count - 1) * 0.5) * 0.24;
      const isKingpin = row === 0 && col === 0;
      const pin = kit.cyl(
        0.055,
        0.075,
        0.4,
        px,
        0.38,
        pz,
        isKingpin ? m.goldMetal : m.white,
        isKingpin ? { solid: false, dynamic: true } : NO_SOLID,
      );
      if (isKingpin) kingpin = pin;
    }
  }

  const laneBall = kit.sphere(0.15, 13.4, 0.33, 25.4, m.neonCyan, {
    solid: false,
    dynamic: true,
  });

  // Retro pinball & upright arcade bank along east side of walk-in Games Area
  kit.box(1.05, 0.9, 0.82, 14.75, 0.5, 28.2, m.hotRed, { solid: true, collideH: 1.8 });
  kit.box(0.4, 0.9, 0.82, 15.08, 1.37, 28.2, m.neonGold, NO_SOLID);
  const pinballSpinner = kit.box(0.26, 0.26, 0.26, 14.62, 1.13, 28.2, m.neonCyan, {
    solid: false,
    dynamic: true,
  });

  kit.box(0.74, 1.9, 0.82, 14.85, 0.98, 29.6, m.navy, { solid: true, collideH: 2.0 });
  kit.box(0.08, 0.6, 0.6, 14.46, 1.22, 29.6, m.neonGold, NO_SOLID);
  kit.box(0.74, 1.9, 0.82, 14.85, 0.98, 31.0, m.espresso, { solid: true, collideH: 2.0 });
  kit.box(0.08, 0.6, 0.6, 14.46, 1.22, 31.0, m.neonCyan, NO_SOLID);
  kit.box(0.92, 0.36, 3.8, 14.85, 2.32, 29.6, m.neonMagenta, NO_SOLID);

  // ASUCD Games Directory Monolith & Terrace Planter (keeping wide walk-in lane between 12.1 and 14.4)
  kit.box(0.9, 2.5, 0.42, 11.75, 1.25, 32.8, m.navy, { solid: true, collideH: 2.6 });
  kit.box(0.76, 0.62, 1.1, 14.95, 0.31, 32.7, m.concreteDark, { solid: true, collideH: 0.9 });
  kit.sphere(0.42, 14.95, 0.88, 32.7, m.canopyGreen, NO_SOLID);

  // Games Area & Directory Signage
  kit.sign('MU GAMES AREA', 'BOWLING • BILLIARDS • ARCADE', 4.8, 0.88, 10.96, 4.18, 27.0, {
    ry: -Math.PI / 2,
    bg: '#022851',
    fg: '#FFBF00',
    subColor: '#9FE7F5',
    border: '#FFBF00',
    emissive: true,
    doubleSide: true,
  });
  kit.sign('ASUCD DIRECTORY', 'WALK-IN GAMES & LANES', 0.88, 0.68, 11.75, 1.72, 33.04, {
    ry: 0,
    bg: '#0A1628',
    fg: '#FFBF00',
    subColor: '#E2E8F0',
    border: '#2774AE',
    emissive: true,
    doubleSide: true,
  });

  return {
    kingpin: /** @type {import('./types.js').MeshHandle} */ (kingpin),
    laneBall,
    pinballSpinner,
  };
}

/**
 * Builds B01 Memorial Union, CoHo & Campus Store.
 * @param {import('./types.js').BuildingKit} kit
 */
export function build(kit) {
  buildEastTowerAndTerminal(kit);
  buildCentralConcourse(kit);
  buildWestCoHoWing(kit);
  const { kingpin, laneBall, pinballSpinner } = buildCampusStoreAndGames(kit);

  // Four pooled interior lights: Atrium, CoHo, Campus Store, Games Area
  kit.light(0xffd28a, 2.5, 24, -3.0, 4.6, 6.0);
  kit.light(0xffcf87, 2.4, 34, -39.0, 4.8, 33.0);
  kit.light(0xfff1d6, 2.2, 26, 29.0, 4.8, 30.5);
  kit.light(0xffcf87, 2.2, 16, 13.4, 4.3, 27.0);

  // Animate dynamic bowling kingpin, rolling lane ball, and pinball spinner
  kit.animate(({ time, activeBoost }) => {
    const boost = 1 + activeBoost * 2.8;
    const t = time * boost;

    kingpin.setRot(0, t * 2.6, Math.sin(t * 3.2) * 0.08);
    kingpin.setPos(13.4, 0.38 + Math.abs(Math.sin(t * 2.8)) * (0.12 + activeBoost * 0.16), 22.6);

    const cycle = (t * 0.45) % 1;
    const ballZ = 25.55 - cycle * 2.75;
    laneBall.setPos(13.4, 0.33, ballZ);
    laneBall.setRot(-cycle * Math.PI * 6, 0, 0);

    pinballSpinner.setRot(Math.sin(t * 2.1) * 0.35, t * 3.8, Math.cos(t * 1.7) * 0.25);
  });

  // Two walk-in interactions inside MU Games Area & Central Concourse Atrium
  kit.interact({
    id: 'MU_GAMES_STRIKE',
    lx: 12.8,
    lz: 28.5,
    radius: 4.0,
    holdDurationMs: 0,
    effect: 'SHOWCASE',
    label: 'Press E: Play MU Games Area Bowling & Pinball',
    title: '🎳 MU GAMES AREA STRIKE!',
    subtitle: 'Memorial Union Lanes & Arcade • Turkey X3!',
    toast: '🎳 Rolled a clean strike at the Memorial Union Games Area!',
    tone: 'gold',
  });

  kit.interact({
    id: 'MU_ATRIUM_EXPRESS',
    lx: -3.0,
    lz: 8.5,
    radius: 4.0,
    holdDurationMs: 0,
    effect: 'CAFFEINE',
    label: 'Press E: Grab CoHo Cold Brew at MU Atrium',
    title: '☕ COHO COLD BREW BOOST!',
    subtitle: 'Memorial Union Main Concourse • Aggie Espresso Rush',
    toast: '☕ Grabbed a CoHo Cold Brew at the MU Atrium (+Speed)!',
    tone: 'cyan',
  });
}
