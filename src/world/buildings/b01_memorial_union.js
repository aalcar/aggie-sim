/**
 * B01 — Full-Scale 1:1 Surveyed UC Davis Memorial Union (campusId: 270).
 * Four-wing architectural assembly:
 *   A. 5-story 1966 East MU Administrative Tower (19.5m) & North Terminal Pavilion
 *   B. Central 2.5-story Renewal Concourse with 10m-wide open walk-through Quad Atrium
 *   C. West LEED-Gold Coffee House (The CoHo) with timber colonnade & clerestory monitors
 *   D. South-East UC Davis Campus Store & MU Games Area Loggia (10-pin bowling & arcade)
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

/**
 * Wing A: 5-story 1966 East MU Administrative Tower (h = 19.5m) & North Terminal Wing.
 * Tower footprint: lx in [+16.0 .. +49.0], lz in [-48.0 .. -6.0].
 * North Terminal Pavilion: lx in [+33.0 .. +49.0], lz in [-60.0 .. -48.0], canopy to lz = -62.0.
 * @param {import('./types.js').BuildingKit} kit
 */
function buildEastTowerAndTerminal(kit) {
  const m = kit.mats;
  const noSolid = { solid: false };

  // Tower base plinth & 5-story brick structural core
  kit.box(33.4, 1.0, 42.4, 32.5, 0.5, -27.0, m.concreteDark, noSolid);
  kit.box(33.0, 19.5, 42.0, 32.5, 9.75, -27.0, m.brick, { solid: true, collideH: 19.5 });

  // Four corner structural concrete piers
  for (const px of [16.15, 48.85]) {
    for (const pz of [-47.85, -6.15]) {
      kit.box(1.15, 19.6, 1.15, px, 9.8, pz, m.stuccoTrim, noSolid);
    }
  }

  // Five horizontal ribbon-window tiers & concrete floor spandrel bands
  const floorCentersY = [2.6, 6.2, 9.8, 13.4, 17.0];
  for (const fy of floorCentersY) {
    kit.box(33.14, 1.62, 42.14, 32.5, fy, -27.0, m.windowWarm, noSolid);
    kit.box(33.38, 0.48, 42.38, 32.5, fy + 1.65, -27.0, m.stuccoTrim, noSolid);
  }

  // Tower parapet crown & coping
  kit.box(33.54, 0.52, 42.54, 32.5, 19.52, -27.0, m.stuccoTrim, noSolid);
  kit.box(33.66, 0.18, 42.66, 32.5, 19.86, -27.0, m.darkMetal, noSolid);

  // Rhythmic vertical brise-soleil concrete fin ribs & dark-metal mullions (North & South)
  for (let lx = 18.5; lx <= 46.5; lx += 4.0) {
    kit.box(0.32, 18.1, 0.72, lx, 10.25, -48.18, m.stuccoTrim, noSolid);
    kit.box(0.32, 18.1, 0.72, lx, 10.25, -5.82, m.stuccoTrim, noSolid);
    if (lx < 46.5) {
      kit.box(0.14, 17.6, 0.24, lx + 2.0, 9.9, -48.08, m.darkMetal, noSolid);
      kit.box(0.14, 17.6, 0.24, lx + 2.0, 9.9, -5.92, m.darkMetal, noSolid);
    }
  }

  // Rhythmic vertical brise-soleil concrete fin ribs & mullions (East & West)
  for (let lz = -45.0; lz <= -9.0; lz += 4.5) {
    kit.box(0.72, 18.1, 0.32, 49.18, 10.25, lz, m.stuccoTrim, noSolid);
    kit.box(0.72, 18.1, 0.32, 15.82, 10.25, lz, m.stuccoTrim, noSolid);
    if (lz < -9.0) {
      kit.box(0.24, 17.6, 0.14, 49.08, 9.9, lz + 2.25, m.darkMetal, noSolid);
      kit.box(0.24, 17.6, 0.14, 15.92, 9.9, lz + 2.25, m.darkMetal, noSolid);
    }
  }

  // Rooftop mechanical penthouse screen, HVAC chillers & mast
  kit.box(18.0, 2.5, 22.0, 32.5, 21.0, -27.0, m.navy, noSolid);
  kit.box(18.4, 0.36, 22.4, 32.5, 22.25, -27.0, m.stuccoTrim, noSolid);
  kit.box(18.5, 0.16, 22.5, 32.5, 22.52, -27.0, m.gold, noSolid);
  for (const [hx, hz] of [
    [27.0, -33.0],
    [38.0, -33.0],
    [27.0, -21.0],
    [38.0, -21.0],
  ]) {
    kit.cyl(1.1, 1.1, 1.15, hx, 22.8, hz, m.steel, noSolid);
    kit.cyl(1.18, 1.18, 0.14, hx, 23.42, hz, m.darkMetal, noSolid);
  }
  kit.cyl(0.12, 0.18, 4.2, 32.5, 24.4, -27.0, m.steel, noSolid);
  kit.ring(0.55, 0.72, 32.5, 25.6, -27.0, m.goldMetal, { ...noSolid, rx: Math.PI / 2 });

  // North Terminal Pavilion Extension (lx in [33..49], lz in [-60..-48], h = 8.4m)
  kit.box(16.4, 0.8, 12.4, 41.0, 0.4, -54.0, m.concreteDark, noSolid);
  kit.box(16.0, 8.4, 12.0, 41.0, 4.2, -54.0, m.brick, { solid: true, collideH: 8.4 });
  for (const ly of [2.4, 6.0]) {
    kit.box(16.14, 1.85, 12.14, 41.0, ly, -54.0, m.windowWarm, noSolid);
  }
  kit.box(16.32, 0.42, 12.32, 41.0, 4.2, -54.0, m.stuccoTrim, noSolid);
  kit.box(16.42, 0.52, 12.42, 41.0, 8.52, -54.0, m.stuccoTrim, noSolid);
  kit.box(16.5, 0.18, 12.5, 41.0, 8.85, -54.0, m.darkMetal, noSolid);
  for (const px of [34.2, 37.6, 41.0, 44.4, 47.8]) {
    kit.box(0.32, 8.2, 0.56, px, 4.3, -60.12, m.stuccoTrim, noSolid);
  }

  // Cantilevered North Bus Terminal canopy (overhangs to lz = -61.98, non-solid)
  kit.box(14.6, 0.28, 2.2, 41.0, 4.35, -60.85, m.darkMetal, noSolid);
  kit.box(14.2, 0.1, 2.0, 41.0, 4.18, -60.85, m.wood, noSolid);
  kit.box(14.7, 0.08, 2.26, 41.0, 4.52, -60.85, m.gold, noSolid);
  for (const sx of [35.2, 39.0, 43.0, 46.8]) {
    kit.box(0.1, 0.1, 2.1, sx, 5.05, -60.75, m.steel, { ...noSolid, rx: 0.52 });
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
 * Wing B: Central 2.5-Story Renewal Concourse & Open Walk-Through Quad Atrium (h = 10.8m).
 * Spans lx in [-15.0 .. +16.0], lz in [-6.0 .. +18.0].
 * Open ground atrium: lx in [-8.0 .. +2.0] (10m wide, 5m tall) with overhead 2nd-floor bridge.
 * @param {import('./types.js').BuildingKit} kit
 */
function buildCentralConcourse(kit) {
  const m = kit.mats;
  const noSolid = { solid: false };

  // Ground-level West Lounge Hall (lx in [-15.0 .. -8.0], lz in [-6.0 .. +18.0])
  kit.box(7.2, 0.55, 24.2, -11.5, 0.275, 6.0, m.concreteDark, noSolid);
  kit.box(7.0, 5.0, 24.0, -11.5, 2.5, 6.0, m.brick, { solid: true, collideH: 5.0 });
  kit.box(0.14, 3.6, 20.4, -7.94, 2.55, 6.0, m.windowWarm, noSolid);
  kit.box(0.14, 3.6, 20.4, -15.04, 2.55, 6.0, m.windowWarm, noSolid);
  kit.box(5.0, 3.6, 0.14, -11.5, 2.55, 18.04, m.windowWarm, noSolid);
  kit.box(5.0, 3.6, 0.14, -11.5, 2.55, -6.04, m.windowWarm, noSolid);

  // Ground-level East Info Desk & Bookstore Link (lx in [+2.0 .. +16.0], lz in [-6.0 .. +18.0])
  kit.box(14.2, 0.55, 24.2, 9.0, 0.275, 6.0, m.concreteDark, noSolid);
  kit.box(14.0, 5.0, 24.0, 9.0, 2.5, 6.0, m.brick, { solid: true, collideH: 5.0 });
  kit.box(0.14, 3.6, 20.4, 1.94, 2.55, 6.0, m.windowWarm, noSolid);
  kit.box(11.6, 3.6, 0.14, 9.0, 2.55, 18.04, m.windowWarm, noSolid);
  kit.box(11.6, 3.6, 0.14, 9.0, 2.55, -6.04, m.windowWarm, noSolid);

  // Atrium inner curtainwall mullions & west exterior cedar ribs (clear of Freeborn)
  for (let lz = -3.0; lz <= 15.0; lz += 4.5) {
    kit.box(0.18, 4.4, 0.22, -7.9, 2.5, lz, m.darkMetal, noSolid);
    kit.box(0.18, 4.4, 0.22, 1.9, 2.5, lz, m.darkMetal, noSolid);
    kit.box(0.24, 4.5, 0.28, -15.02, 2.55, lz, m.wood, noSolid);
  }

  // Open Walk-Through Central Atrium floor runner, medallion & acoustic timber ceiling beams
  kit.box(10.0, 0.08, 24.4, -3.0, 0.04, 6.0, m.concrete, noSolid);
  kit.cyl(1.78, 1.78, 0.04, -3.0, 0.08, 6.0, m.navy, noSolid);
  kit.ring(1.8, 2.25, -3.0, 0.1, 6.0, m.gold, { ...noSolid, rx: -Math.PI / 2 });
  for (let lz = -3.0; lz <= 15.0; lz += 4.5) {
    kit.box(10.0, 0.22, 0.28, -3.0, 4.88, lz, m.wood, noSolid);
  }
  // ASUCD Info Desk counter inset along east atrium wall (lx = 1.65, non-blocking)
  kit.box(0.65, 1.05, 5.2, 1.62, 0.52, 6.0, m.woodLight, noSolid);
  kit.box(0.72, 0.14, 5.4, 1.62, 1.08, 6.0, m.navy, noSolid);

  // Upper 2nd Floor Bridge & Skylight Clerestory (ly = 5.0 .. 10.8m)
  // Explicit elevated collider keeps ground atrium open for walk-through & flood-fill!
  kit.collide(0.5, 6.0, 31.0, 24.0, 5.8, { baseOffset: 5.0 });

  kit.box(31.2, 0.45, 24.2, 0.5, 5.225, 6.0, m.concrete, noSolid);
  kit.box(29.8, 4.6, 22.6, 0.5, 7.75, 6.0, m.windowWarm, noSolid);
  kit.box(30.4, 4.5, 0.14, 0.5, 7.75, 17.98, m.glass, noSolid);
  kit.box(30.4, 4.5, 0.14, 0.5, 7.75, -5.98, m.glass, noSolid);
  kit.box(0.14, 4.5, 23.2, -14.98, 7.75, 6.0, m.glass, noSolid);
  kit.box(31.4, 0.42, 24.4, 0.5, 7.55, 6.0, m.stuccoTrim, noSolid);
  kit.box(31.6, 0.65, 24.6, 0.5, 10.48, 6.0, m.stuccoTrim, noSolid);
  kit.box(31.7, 0.22, 24.7, 0.5, 10.91, 6.0, m.navy, noSolid);

  // Flanking brick end piers & curtainwall vertical mullions on North and South facades
  kit.box(0.95, 5.6, 24.3, -14.55, 7.8, 6.0, m.brick, noSolid);
  kit.box(0.95, 5.6, 24.3, 15.55, 7.8, 6.0, m.brick, noSolid);
  for (let lx = -13.0; lx <= 14.0; lx += 3.0) {
    kit.box(0.16, 4.9, 0.22, lx, 7.75, 18.08, m.darkMetal, noSolid);
    kit.box(0.16, 4.9, 0.22, lx, 7.75, -6.08, m.darkMetal, noSolid);
  }

  // Cantilevered North & South Concourse Entrance Canopies (zero ground posts)
  for (const [lz, strutZ, strutRx] of [
    [19.65, 19.4, -0.42],
    [-7.65, -7.4, 0.42],
  ]) {
    kit.box(13.6, 0.34, 3.4, -3.0, 4.88, lz, m.navy, noSolid);
    kit.box(13.0, 0.12, 3.0, -3.0, 4.68, lz, m.wood, noSolid);
    kit.box(13.7, 0.08, 3.46, -3.0, 5.08, lz, m.gold, noSolid);
    kit.box(0.12, 0.12, 3.2, -8.5, 5.65, strutZ, m.steel, { ...noSolid, rx: strutRx });
    kit.box(0.12, 0.12, 3.2, 2.5, 5.65, strutZ, m.steel, { ...noSolid, rx: strutRx });
  }

  // Rooftop Mezzanine Clerestory Louvers (ly = 11.1+)
  kit.box(26.0, 0.32, 3.2, 0.5, 11.18, 6.0, m.darkMetal, noSolid);
  kit.box(25.6, 0.72, 2.8, 0.5, 11.68, 6.0, m.glass, noSolid);
  kit.box(26.4, 0.2, 3.4, 0.5, 12.14, 6.0, m.navy, noSolid);
  kit.box(26.5, 0.08, 3.46, 0.5, 12.28, 6.0, m.gold, noSolid);
  for (let lx = -11.5; lx <= 12.5; lx += 3.0) {
    kit.box(0.14, 0.78, 3.05, lx, 11.68, 6.0, m.steel, noSolid);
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
 * Solid enclosure: lx in [-62.0 .. -18.5], lz in [+10.0 .. +56.0].
 * East covered patio colonnade extends to lx = -13.2 with columns at lz = 14, 24, 34, 52.
 * @param {import('./types.js').BuildingKit} kit
 */
function buildWestCoHoWing(kit) {
  const m = kit.mats;
  const noSolid = { solid: false };

  // Main CoHo plinth, warm brick core, cedar upper band & parapet coping
  kit.box(43.9, 0.55, 46.4, -40.25, 0.275, 33.0, m.concreteDark, noSolid);
  kit.box(43.5, 5.6, 46.0, -40.25, 2.8, 33.0, m.brick, { solid: true, collideH: 6.0 });
  kit.box(43.68, 2.25, 46.18, -40.25, 6.3, 33.0, m.woodLight, noSolid);
  kit.box(43.84, 0.34, 46.34, -40.25, 7.58, 33.0, m.stuccoTrim, noSolid);
  kit.box(43.94, 0.14, 46.44, -40.25, 7.82, 33.0, m.darkMetal, noSolid);

  // Corner brick pilasters
  for (const px of [-61.85, -18.65]) {
    for (const pz of [10.15, 55.85]) {
      kit.box(1.1, 7.6, 1.1, px, 3.8, pz, m.brick, noSolid);
    }
  }

  // Glazed dining walls & vertical cedar sun-shading fins
  kit.box(0.14, 3.6, 40.4, -18.42, 2.45, 33.0, m.windowWarm, noSolid);
  kit.box(36.0, 3.6, 0.14, -40.25, 2.45, 56.08, m.windowWarm, noSolid);
  kit.box(0.14, 3.2, 36.0, -62.08, 2.45, 33.0, m.windowWarm, noSolid);
  kit.box(34.0, 3.2, 0.14, -40.25, 2.45, 9.92, m.windowWarm, noSolid);

  for (let lz = 15.0; lz <= 51.0; lz += 4.5) {
    kit.box(0.32, 4.3, 0.18, -18.28, 2.6, lz, m.wood, noSolid);
  }
  for (let lx = -56.0; lx <= -24.0; lx += 4.5) {
    kit.box(0.18, 4.3, 0.32, lx, 2.6, 56.22, m.wood, noSolid);
  }

  // Two stepped LEED-Gold daylighting clerestory monitors & rooftop solar PV array
  for (const mz of [22.0, 44.0]) {
    kit.box(34.0, 0.88, 6.4, -40.25, 8.08, mz, m.stuccoTrim, noSolid);
    kit.box(33.4, 0.56, 0.14, -40.25, 8.12, mz + 3.22, m.windowWarm, noSolid);
    kit.box(34.4, 0.18, 6.8, -40.25, 8.58, mz, m.darkMetal, noSolid);
  }
  for (let lx = -55.0; lx <= -25.0; lx += 6.0) {
    kit.box(4.4, 0.12, 3.0, lx, 8.18, 33.0, m.navy, { ...noSolid, rx: 0.24 });
  }

  // East covered patio colonnade (lx = -18.5 .. -13.2; columns strictly at lz = 14, 24, 34, 52)
  for (const lz of [14.0, 24.0, 34.0, 52.0]) {
    kit.cyl(0.15, 0.17, 4.5, -13.5, 2.25, lz, m.steel, { solid: true, collideH: 4.6 });
  }
  kit.box(0.24, 0.26, 44.2, -13.5, 4.58, 33.0, m.darkMetal, noSolid);
  kit.box(0.2, 0.2, 44.2, -15.9, 4.58, 33.0, m.wood, noSolid);
  kit.box(0.16, 0.16, 44.2, -18.2, 4.58, 33.0, m.wood, noSolid);
  for (let lz = 11.5; lz <= 54.5; lz += 3.0) {
    kit.box(5.3, 0.16, 0.18, -15.85, 4.74, lz, m.woodLight, noSolid);
  }

  // Outdoor umbrella & wood cafe tables (strictly west of lx = -16, clear of South Courtyard & Gunrock)
  const cafeSpots = [
    [-24.5, 58.6, true],
    [-32.5, 58.6, false],
    [-40.5, 58.6, true],
    [-48.5, 58.6, false],
    [-16.6, 15.5, true],
  ];
  for (const [tx, tz, goldTop] of cafeSpots) {
    const cx = Number(tx);
    const cz = Number(tz);
    kit.cyl(0.08, 0.1, 2.25, cx, 1.125, cz, m.steel, { solid: true, collideH: 2.3 });
    kit.cyl(0.68, 0.68, 0.08, cx, 0.78, cz, m.woodLight, noSolid);
    kit.cone(1.18, 0.62, cx, 2.36, cz, goldTop ? m.ochre : m.navy, { ...noSolid, segs: 6 });
  }

  // South CoHo terrace planters & cedar benches
  for (const px of [-21.0, -58.0]) {
    kit.box(1.4, 0.6, 0.9, px, 0.3, 57.6, m.concreteDark, noSolid);
    kit.sphere(0.48, px, 0.95, 57.6, m.canopyGreen, noSolid);
  }
  for (const bx of [-28.5, -36.5, -44.5]) {
    kit.box(2.1, 0.45, 0.62, bx, 0.225, 57.1, m.woodLight, noSolid);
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
 * Wing D: South-East UC Davis Campus Store (h = 11.4m) & Games Area Terrace Showcase Loggia.
 * Campus Store: lx in [+16.0 .. +42.0], lz in [+18.0 .. +43.0].
 * Games Area Loggia: lx in [+10.8 .. +16.0], lz in [+20.0 .. +34.0].
 * @param {import('./types.js').BuildingKit} kit
 * @returns {{ kingpin: import('./types.js').MeshHandle, laneBall: import('./types.js').MeshHandle, pinballSpinner: import('./types.js').MeshHandle }}
 */
function buildCampusStoreAndGames(kit) {
  const m = kit.mats;
  const noSolid = { solid: false };

  // Main 2.5-story UC Davis Campus Store mass
  kit.box(26.4, 0.65, 25.4, 29.0, 0.325, 30.5, m.concreteDark, noSolid);
  kit.box(26.0, 10.8, 25.0, 29.0, 5.4, 30.5, m.warmBrick, { solid: true, collideH: 11.4 });
  kit.box(26.3, 0.42, 25.3, 29.0, 5.4, 30.5, m.stuccoTrim, noSolid);
  kit.box(26.44, 0.55, 25.44, 29.0, 11.05, 30.5, m.stuccoTrim, noSolid);
  kit.box(26.54, 0.22, 25.54, 29.0, 11.4, 30.5, m.navy, noSolid);
  kit.box(26.6, 0.08, 25.6, 29.0, 11.54, 30.5, m.gold, noSolid);

  // Two-story Campus Store display window bays (West, South, East)
  for (const ly of [2.6, 8.1]) {
    kit.box(0.16, 3.6, 20.0, 15.92, ly, 30.5, m.windowWarm, noSolid);
    kit.box(20.0, 3.6, 0.16, 29.0, ly, 43.08, m.windowWarm, noSolid);
    kit.box(0.16, 3.2, 20.0, 42.08, ly, 30.5, m.windowWarm, noSolid);
  }

  // Campus Store pilasters & vertical curtainwall mullions
  for (const lx of [19.0, 24.0, 29.0, 34.0, 39.0]) {
    kit.box(0.36, 10.6, 0.32, lx, 5.5, 43.14, m.stuccoTrim, noSolid);
  }
  for (const lz of [21.5, 26.0, 30.5, 35.0, 39.5]) {
    kit.box(0.32, 10.6, 0.36, 42.14, 5.5, lz, m.stuccoTrim, noSolid);
    kit.box(0.18, 9.6, 0.18, 15.88, 5.4, lz, m.darkMetal, noSolid);
  }

  // South Campus Store entrance canopy (east of South Courtyard)
  kit.box(12.2, 0.32, 3.3, 29.0, 4.65, 44.75, m.navy, noSolid);
  kit.box(11.6, 0.12, 2.9, 29.0, 4.46, 44.75, m.woodLight, noSolid);
  kit.box(12.3, 0.08, 3.36, 29.0, 4.84, 44.75, m.gold, noSolid);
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

  // Games Area Terrace Showcase Loggia (lx in [10.8 .. 16.0], lz in [20.0 .. 34.0])
  kit.box(5.2, 0.16, 14.0, 13.4, 0.08, 27.0, m.concreteDark, noSolid);
  kit.box(4.8, 0.16, 13.4, 13.4, 0.24, 27.0, m.concrete, noSolid);

  for (const lx of [11.15, 15.65]) {
    for (const lz of [20.5, 27.0, 33.5]) {
      kit.cyl(0.12, 0.14, 4.4, lx, 2.52, lz, m.steel, { solid: true, collideH: 4.5 });
    }
    kit.box(0.2, 0.24, 13.4, lx, 4.74, 27.0, m.darkMetal, noSolid);
  }
  kit.box(5.1, 0.18, 13.8, 13.4, 4.96, 27.0, m.navy, noSolid);
  kit.box(4.7, 0.08, 13.2, 13.4, 4.84, 27.0, m.wood, noSolid);
  kit.box(5.16, 0.08, 13.86, 13.4, 5.08, 27.0, m.gold, noSolid);
  for (const lz of [22.0, 27.0, 32.0]) {
    kit.box(4.9, 0.16, 0.16, 13.4, 4.72, lz, m.woodLight, noSolid);
  }

  // Glazed 10-pin bowling lane showcase (lx in [11.4 .. 15.4], lz in [21.0 .. 26.8])
  kit.box(0.26, 4.0, 5.6, 15.3, 2.32, 23.9, m.warmBrick, { solid: true, collideH: 4.0 });
  kit.box(3.8, 4.0, 0.24, 13.4, 2.32, 21.12, m.espresso, { solid: true, collideH: 4.0 });
  kit.box(3.8, 0.92, 0.24, 13.4, 0.78, 26.68, m.concreteDark, { solid: true, collideH: 1.1 });
  kit.box(0.12, 3.4, 5.4, 11.52, 2.3, 23.9, m.glass, { solid: true, collideH: 3.6 });

  kit.box(1.45, 0.14, 4.4, 13.4, 0.39, 23.9, m.woodLight, noSolid);
  kit.box(1.75, 0.68, 1.0, 13.4, 1.98, 22.0, m.navy, noSolid);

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
        0.67,
        pz,
        isKingpin ? m.goldMetal : m.white,
        isKingpin ? { solid: false, dynamic: true } : noSolid,
      );
      if (isKingpin) kingpin = pin;
    }
  }

  const laneBall = kit.sphere(0.15, 13.4, 0.62, 25.4, m.neonCyan, {
    solid: false,
    dynamic: true,
  });

  // Retro pinball & upright arcade bank (lx in [14.1 .. 15.5], lz in [27.5 .. 31.6])
  kit.box(1.05, 0.9, 0.82, 14.75, 0.77, 28.2, m.hotRed, { solid: true, collideH: 1.8 });
  kit.box(0.4, 0.9, 0.82, 15.08, 1.64, 28.2, m.neonGold, noSolid);
  const pinballSpinner = kit.box(0.26, 0.26, 0.26, 14.62, 1.4, 28.2, m.neonCyan, {
    solid: false,
    dynamic: true,
  });

  kit.box(0.74, 1.9, 0.82, 14.85, 1.27, 29.6, m.navy, { solid: true, collideH: 2.0 });
  kit.box(0.08, 0.6, 0.6, 14.46, 1.5, 29.6, m.neonGold, noSolid);
  kit.box(0.74, 1.9, 0.82, 14.85, 1.27, 31.0, m.espresso, { solid: true, collideH: 2.0 });
  kit.box(0.08, 0.6, 0.6, 14.46, 1.5, 31.0, m.neonCyan, noSolid);
  kit.box(0.92, 0.36, 3.8, 14.85, 2.6, 29.6, m.neonMagenta, noSolid);

  // ASUCD Games Directory Monolith & Terrace Planter (inside loggia footprint)
  kit.box(1.15, 2.55, 0.44, 12.1, 1.6, 32.8, m.navy, { solid: true, collideH: 2.7 });
  kit.box(0.84, 0.62, 1.2, 14.4, 0.63, 32.8, m.concreteDark, { solid: true, collideH: 0.9 });
  kit.sphere(0.45, 14.4, 1.18, 32.8, m.canopyGreen, noSolid);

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
  kit.sign('ASUCD DIRECTORY', 'LOWER LEVEL • GAMES & LANES', 1.08, 0.72, 12.1, 2.05, 33.04, {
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

  // Two pooled lights: Central Open Atrium & Games Area Loggia
  kit.light(0xffd28a, 2.5, 22, -3.0, 4.6, 6.0);
  kit.light(0xffcf87, 2.4, 18, 13.4, 4.3, 27.0);

  // Animate dynamic bowling kingpin, rolling lane ball, and pinball spinner
  kit.animate(({ time, activeBoost }) => {
    const boost = 1 + activeBoost * 2.8;
    const t = time * boost;

    kingpin.setRot(0, t * 2.6, Math.sin(t * 3.2) * 0.08);
    kingpin.setPos(13.4, 0.67 + Math.abs(Math.sin(t * 2.8)) * (0.12 + activeBoost * 0.16), 22.6);

    const cycle = (t * 0.45) % 1;
    const ballZ = 25.55 - cycle * 2.75;
    laneBall.setPos(13.4, 0.62, ballZ);
    laneBall.setRot(-cycle * Math.PI * 6, 0, 0);

    pinballSpinner.setRot(Math.sin(t * 2.1) * 0.35, t * 3.8, Math.cos(t * 1.7) * 0.25);
  });

  // Two courtyard-accessible interactions
  kit.interact({
    id: 'MU_GAMES_STRIKE',
    lx: 12.0,
    lz: 35.5,
    radius: 4.0,
    holdDurationMs: 0,
    effect: 'SHOWCASE',
    label: 'Press E: Play MU Games Area Bowling & Pinball',
    title: '🎳 MU GAMES AREA STRIKE!',
    subtitle: 'Memorial Union Underground Lanes • Turkey X3!',
    toast: '🎳 Rolled a clean strike at the Memorial Union Games Area!',
    tone: 'gold',
  });

  kit.interact({
    id: 'MU_ATRIUM_EXPRESS',
    lx: -3.0,
    lz: 20.5,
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
