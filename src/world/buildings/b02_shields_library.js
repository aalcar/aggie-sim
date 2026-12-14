import {memorial} from './shieldsCourt.js';

// Existing 119 × 82 m envelope. The public entrance is on the west,
// with enclosed circulation around an open-air reading court.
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
    'https://library.ucdavis.edu/floor-map-shields/',
    'https://giving.ucdavis.edu/impacts-giving/new-artwork-library-courtyard-commemorates-jewish-resistance-during-world-war-ii',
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
  const sillMat = isExt ? m.concrete : m.wood;
  const sillLedgeMat = isExt ? m.stuccoTrim : m.woodLight;
  const pierMat = isExt ? m.stuccoTrim : m.wood;
  const headerMat = isExt ? m.stuccoTrim : m.stucco;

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
    // Close the stacks and study rooms with opaque partitions. Leave
    // clerestories at the top and glazing facing the court and west lobby.
    if (!isExt || (axis==='x' && Math.abs(fixedCoord)>=40) || fixedCoord===58) {
      wallBox(kit,axis,mid,2.1,fixedCoord,span,4.2,WALL_THICK,isExt?m.stuccoTrim:m.stucco,{solid:true,collideH:GROUND_H});
      wallBox(kit,axis,mid,4.6,fixedCoord,span,.8,.16,m.glass,NO_SHADOW);
      wallBox(kit,axis,mid,5.2,fixedCoord,span,.4,WALL_THICK,m.stuccoTrim,NO_SOLID);
      wallBox(kit,axis,mid,.55,fixedCoord,span,1.1,.59,isExt?m.concrete:m.wood,NO_SOLID);
      if(isExt){
        wallBox(kit,axis,mid,2.4,fixedCoord+extDir*.29,span*.54,2.14,.12,m.steel,NO_SOLID);
        wallBox(kit,axis,mid,2.4,fixedCoord+extDir*.37,.075,2.14,.08,m.stuccoTrim,NO_SOLID);
      }
      return;
    }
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
    // Sidelights frame a 3.2 m clear opening. The door leaves are folded back.
    const sideWidth=(opW-3.2)/2;
    if(sideWidth>.12) for(const d of [-1,1]){
      const pos=opMid+d*(1.6+sideWidth/2);
      wallBox(kit,axis,pos,1.53,fixedCoord,sideWidth,3.06,.18,m.glass,{solid:true,collideH:4});
      wallBox(kit,axis,pos,.33,fixedCoord,sideWidth,.66,.28,frameMat,NO_SOLID);
      wallBox(kit,axis,opMid+d*1.6,1.53,fixedCoord,.12,3.06,.28,m.darkMetal,NO_SOLID);
      wallBox(kit,axis,opMid+d*1.58,1.45,fixedCoord+.7,.085,2.9,1.38,m.glass,NO_SHADOW);
      wallBox(kit,axis,opMid+d*1.58,1.1,fixedCoord+.7,.14,.08,1.38,m.bronze,NO_SOLID);
    }
    wallBox(kit,axis,opMid,3.5,fixedCoord,opW,1,.35,frameMat,NO_SOLID);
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
    kit.box(length*.44, 0.14, 0.2, px, 1.12, pz, m.wood, { ...NO_SHADOW, ry });
    kit.box(length*.43, 0.08, 0.14, px, 1.04, pz, m.windowWarm, NO_SHADOW);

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
  const m=kit.mats,n=Math.round((xEnd-xStart)/step);
  const bay=(xEnd-xStart)/n;
  for(let i=0;i<n;i++){
    const x=xStart+(i+.5)*bay,z=zWall+outDir*.23;
    for(const y of floorYs){
      const w=bay*.53;
      kit.box(w+.26,winH+.22,.21,x,y,z,m.stuccoTrim);
      kit.box(w,winH,.12,x,y,z+outDir*.15,m.steel);
      kit.box(.08,winH,.08,x,y,z+outDir*.24,m.stuccoTrim);
      kit.box(w,.08,.08,x,y,z+outDir*.24,m.stuccoTrim);
    }
    if(i%2===0) kit.box(.26,pilasterH,.28,x-bay/2,pilasterY,z,m.stuccoTrim);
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
    kit.box(0.14, winH, span, xWall + outDir * 0.12, wy, cz, m.steel, NO_SHADOW);
    kit.box(.67,.13,span,xWall+outDir*.32,wy+winH/2,cz,m.stuccoTrim);
    for(let z=zStart;z<zEnd;z+=step/3) kit.box(.21,winH,.069,xWall+outDir*.22,wy,z,m.stuccoTrim);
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
 * Builds the 1940 North Main Quad Wing upper floors (ly = 5.4..15.85m), enclosed north gallery, and walkable ground-floor perimeters (North Wall & Courtyard North Wall).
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

  // enclosed north gallery side partition walls (lx = -7 and +3) with 7m Grand Oak Portals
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

  // Tall divided lights along the historic Quad reading room.
  for(let j=0;j<23;j++){
    const x=-56.5+j*5;
    kit.box(4.99,10.06,.48,x,10.36,-42.41,m.stuccoTrim);
    kit.box(3.43,7.12,.24,x,10.06,-42.73,m.steel);
    for(let i=-2;i<=2;i++) kit.box(.079,7.15,.09,x+i*.59,10.06,-42.91,m.stuccoTrim);
    for(let i=-4;i<=4;i++) kit.box(3.46,.063,.1,x,10.06+i*.73,-42.93,m.stuccoTrim);
    kit.box(.57,10.56,.61,x+2.5,10.49,-42.79,m.stuccoTrim);
    kit.box(4.78,.25,.79,x,6.35,-42.72,m.concrete);
  }
  kit.box(118,.59,1.64,-1,15.68,-42.4,m.stuccoTrim);

  // Courtyard North facade upper window ribbons & pilasters
  addXFacadeRibbon(kit, -31.5, -8.5, 4.6, -14.0, 1, [7.2, 10.4, 13.6], 1.7, 10.1, 10.65);
  addXFacadeRibbon(kit, 4.5, 25.5, 5.25, -14.0, 1, [7.2, 10.4, 13.6], 1.7, 10.1, 10.65);

  addWallX(kit,-42,-7,3,{exteriorDir:-1});
  addWallX(kit,-14,-7,3,{exteriorDir:1});
  kit.box(10,.18,28,-2,5.26,-28,m.stuccoTrim);
  addBookstack(kit,-2,-40.5,6.8,{seed:5});
}

/**
 * Builds the 1990 West Main Entrance & Scholars Colonnade Wing (h = 16.2m),
 * the glazed west entrance vestibule, and the walkable semicircular West Rotunda.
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
    kit.cyl(5.48, 5.48, 1.75, rx, ry, rz, m.steel, { ...NO_SHADOW, segs: 16 });
    kit.cyl(5.54, 5.54, 0.36, rx, ry + 1.15, rz, m.teal, { ...NO_SOLID, segs: 16 });
  }
  kit.cyl(5.68, 5.48, 0.56, rx, 16.4, rz, m.stuccoTrim, { ...NO_SOLID, segs: 16 });

  // Glass-block joints and projecting horizontal shades around the drum.
  for(let i=0;i<=16;i++){
    const angle=i*Math.PI/16;
    const x=rx-5.48*Math.sin(angle),z=rz+5.48*Math.cos(angle);
    kit.box(.087,10.54,.19,x,10.76,z,m.stuccoTrim,{ry:-angle});
  }
  for(const y of [6.9,10.3,13.7]){
    for(const dy of [-.55,0,.55]) kit.cyl(5.53,5.53,.064,rx,y+dy,rz,m.concrete,{segs:32});
  }
  for(const z of [-36,-28,-22,-1,15,23,31,39]){
    kit.box(1.2,16.19,.92,-61.12,8.1,z,m.concrete);
  }
  for(const z of [-29,-34,-39,18,24,30]){
    kit.box(.68,.16,3.72,-62.66,.53,z,m.stuccoTrim);
    for(const dz of [-1.48,1.48]) kit.box(.56,.44,.12,-62.66,.25,z+dz,m.steel);
    for(let j=0;j<12;j++) kit.box(.1,.61,.095,-62.33,.87,z-1.68+j*.305,m.stuccoTrim);
  }
  // West outer facade & Courtyard West upper reading-room window ribbons & pilasters
  addZFacadeRibbon(kit, -40.5, -23.5, 4.25, -61.0, -1, [7.2, 10.6, 14.0], 1.7, 10.4, 10.8);
  addZFacadeRibbon(kit, -22.5, -0.5, 4.4, -61.0, -1, [7.2, 10.6, 14.0], 1.7, 10.4, 10.8);
  addZFacadeRibbon(kit, 13.0, 38.5, 4.25, -61.0, -1, [7.2, 10.6, 14.0], 1.7, 10.4, 10.8);
  addZFacadeRibbon(kit, -13.0, 13.0, 4.33, -33.0, 1, [7.2, 10.6, 14.0], 1.7, 10.4, 10.8);

  // Glazed entrance, enclosed vestibule, controlled entry and inner court wall.
  addWallZ(kit,-57,-23,.2,{exteriorDir:-1,openings:[{a:-14.6,b:-8.4}]});
  addWallZ(kit,-53,-23,.2,{exteriorDir:0,openings:[{a:-14.6,b:-8.4}]});
  addWallZ(kit,-33,-14,.2,{exteriorDir:1});
  kit.box(24,.11,23,-45,.029,-11.4,m.sandstone);
  kit.box(7,.035,4.4,-55,.099,-11.5,m.concreteDark);
  for(const z of [-13.36,-9.64]){
    kit.box(1.28,1.19,.19,-51,.64,z,m.steel,{solid:true});
    kit.box(1.3,.09,.22,-51,1.27,z,m.teal);
  }
  addServiceCounter(kit,-41,-6.72,6.3,1.47,{showTerminals:true});
  kit.sign('WELCOME','INFORMATION',3.5,.73,-41,2.8,-6.8,{ry:Math.PI});
  // Stair facing the courtyard, with a glazed landing and twin return rails.
  for(let i=0;i<16;i++){
    const h=(i+1)*.165;
    kit.box(.35,h,5.24,-45+i*.34,h/2,-17.9,m.stuccoTrim,{solid:true});
    if(i%3===0) for(const d of [-1,1])
      kit.cyl(.043,.043,1,-45+i*.34,h+.49,-17.9+d*2.45,m.darkMetal,{segs:7});
  }
  kit.box(5.39,.22,5.24,-37.04,2.53,-17.9,m.stuccoTrim,{solid:true});
  for(const d of [-1,1]) for(let r=0;r<3;r++)
    kit.box(6.12,.067,.085,-42.44,1.78+r*.31,-17.9+d*2.45,m.darkMetal,{rz:.452});
  for(let i=0;i<9;i++) kit.box(.19,5.04,.073,-33.47,2.57,-21.5+i*.87,m.white);
  kit.box(.08,4.88,7.47,-33.41,2.57,-18.05,m.teal);
  // Fluted limestone colonnade piers framing the Breezeway, Main Lobby & Special Collections doorways
  const pierCoords = [
    [-60.2, -22.0],
    [-60.2, -15.0],
    [-60.2, -8.0],
    [-60.2, -2.0],
    [-52.0, -22.0],
    [-42.0, -22.0],

    [-52.0, -2.0],
    [-42.0, -2.0],
    [-33.8, -22.0],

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

  addWallX(kit,40,-7,3,{exteriorDir:1});
  addWallX(kit,14,-7,3,{exteriorDir:-1});
  kit.box(10,.18,26,-2,5.26,27,m.stuccoTrim);
  addBookstack(kit,-2,38.8,7,{seed:8});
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

  for(const x of [-26.5,-13.5,8.4,21.6]){
    for(const z of [-31.9,-24.1]) addShieldsStudyTable(kit,x,z,{length:5.54});
  }
  for(const x of [-20,15]){
    kit.box(24,.024,26,x,.055,-28,m.concrete);
    for(const z of [-35.8,-31.9,-24.1,-19.2]) kit.box(23,.016,2.55,x,.074,z,m.stuccoTrim);
  }
  // Low bookcases and art panels between the reading room doorways.
  for(const x of [-32.35,-7.63,3.67,26.37]){
    for(const z of [-35.5,-20.6]){
      addBookstack(kit,x,z,7.27,{rotY:Math.PI/2,seed:4});
      const side=x===-32.35 || x===3.67?1:-1;
      kit.box(.17,1.43,4.62,x,3.68,z,m.woodLight);
      for(let k=0;k<7;k++) kit.box(.09,.84+.27*Math.cos(k),.56,x+side*.13,3.61,z+(.62*k-1.86),
        [m.ochre,m.brick,m.teal,m.sandstone][k%4]);
    }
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
 */
function buildReadingCourtyard(kit) {
  const m = kit.mats;

  // 1. Flush limestone courtyard floor, axial brick walks & central compass medallion
  kit.box(60.0, 0.04, 28.0, -3.0, 0.02, 0.0, m.sandstone, NO_SOLID);
  kit.box(9.6, 0.05, 28.0, -2.0, 0.025, 0, m.brick, NO_SOLID);
  kit.box(0.4, 0.055, 28.0, -6.7, 0.028, 0, m.stuccoTrim, NO_SOLID);
  kit.box(0.4, 0.055, 28.0, 2.7, 0.028, 0, m.stuccoTrim, NO_SOLID);
  kit.box(29.0, 0.05, 22.0, -47.5, 0.025, -12.0, m.brick, NO_SOLID);
  kit.box(60.0, 0.055, 8.0, -3.0, 0.028, -1.0, m.brick, NO_SOLID);
  kit.cyl(3.2, 3.2, 0.06, -2.0, 0.03, -1.0, m.sandstone, { ...NO_SOLID, segs: 24 });
  kit.ring(2.7, 2.95, -2.0, 0.065, -1.0, m.bronze, { ...NO_SOLID, rx: Math.PI / 2, segs: 24 });
  kit.ring(1.2, 1.38, -2.0, 0.066, -1.0, m.goldMetal, { ...NO_SOLID, rx: Math.PI / 2, segs: 20 });

  // 2. Raised sandstone tree planters with wood trunks & canopyGreen crowns
  const planters = [
    [16.5, -7.5],
    [16.5, 7.5],
    [-24.3, -7.2],
    [-11.2, -8.1],
    [-16.0, 8.0],
    [5.5, 9.8],
  ];
  for (const [px, pz] of planters) {
    kit.box(2.6, 0.54, 2.6, px, 0.27, pz, m.sandstone, { solid: true, collideH: 0.9 });
    kit.box(2.2, 0.58, 2.2, px, 0.29, pz, m.espresso, NO_SOLID);
    kit.cyl(0.22, 0.28, 3.3, px, 2.1, pz, m.wood, { solid: true, collideH: 3.4, segs: 10 });
    kit.sphere(2.37, px, 4.66, pz, m.canopyGreen, { ...NO_SOLID, sy: 0.78, segs: 12 });
    kit.sphere(2.06, px + 0.65, 5.85, pz - 0.55, m.canopyGreen, { ...NO_SOLID, sy: 0.82, segs: 10 });
  }

  for(const x of [-14,1,19]){
    for(let i=0;i<5;i++){
      kit.sphere(.69,x+i*1.3-2.6,.51,-10.94,i%2?m.pubGreen:m.canopyGreen,{segs:7,sy:.72});
    }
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

  memorial(kit);
  // Courtyard planting beds and low concrete seat edges.
  for(const [x,z,w,d] of [[-22,-6,14,9],[1,7.6,9,8],[20,7.6,9,7],[-24,10,11,4]]){
    kit.box(w,.19,d,x,.14,z,m.canopyGreen);
    kit.box(w,.41,.23,x,.24,z+Math.sign(z)*d/2,m.stuccoTrim);
    for(let i=-2;i<=2;i++) kit.sphere(.64,x+i*w*.18,.44,z,m.pubGreen,{segs:7,sy:.7});
  }
  // 5. 24-Hour Finals Study Espresso Cart (lx = +9.0, lz = -3.0)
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

  // 6. Two warm pavilion lights & CAFFEINE interaction zone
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


}

/** @param {import('./types.js').BuildingKit} kit */
export function build(kit) {
  buildNorthQuadWing(kit);
  buildWestColonnadeWing(kit);
  buildEastAndSouthWings(kit);
  buildLibraryInteriors(kit);
  buildReadingCourtyard(kit);
}
