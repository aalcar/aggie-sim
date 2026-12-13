/**
 * B32: Davis Farmers Market Pavilion (Central Park).
 * Monumental 10.6m x 36.0m open-air steel & Douglas-fir arched truss pavilion
 * at Central Park with a continuous brick-edged concrete promenade deck, five
 * paired arched truss bents on lx = ±4.65m perimeter steel columns, a continuous
 * vaulted standing-seam canopyGreen gable roof with a raised translucent
 * clerestory ridge monitor, warm under-eave festoon lighting, North & South
 * timber gable pediments with illuminated signs, a spinning golden rooster
 * weathervane, and side market bays (Yolo produce crates, artisan bakery tables,
 * sunflower buckets, picnic benches, and the spiced apple cider & honey stand).
 *
 * Pure BuildingKit module — zero `'three'` imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B32_FARMERS_MARKET_PAVILION',
  slug: 'b32_farmers_market_pavilion',
  name: 'Davis Farmers Market Pavilion (Central Park)',
  district: 'CENTRAL_PARK',
  campusId: null,
  origin: Object.freeze({ x: 470.65, z: -319.40, yaw: 0.2180 }),
  detailRadius: 210,
  architecturalStyle: 'Monumental Open-Air Steel & Douglas-Fir Arched Market Pavilion',
  references: Object.freeze([
    'https://www.davisfarmersmarket.org/',
    'https://www.cityofdavis.org/city-hall/parks-and-community-services/parks/central-park',
  ]),
});

const NO_SOLID = Object.freeze({ solid: false });

/**
 * Build a slanted Yolo orchard produce stand overflowing with fruit & veg crates.
 * @param {import('./types.js').BuildingKit} kit
 * @param {number} lx
 * @param {number} lz
 * @param {number} dir Facing sign toward center aisle (+1 for West bay facing +X, -1 for East bay facing -X)
 * @param {import('./types.js').MaterialKey} awningMat
 * @param {string} signTitle
 * @param {string} signSub
 */
function buildProduceBay(kit, lx, lz, dir, awningMat, signTitle, signSub) {
  const m = kit.mats;
  const rotY = dir > 0 ? Math.PI / 2 : -Math.PI / 2;

  // Timber stall base & slanted display deck
  kit.box(1.06, 0.72, 3.04, lx, 0.48, lz, m.wood, NO_SOLID);
  kit.box(1.12, 0.08, 3.12, lx + dir * 0.04, 0.88, lz, m.woodLight, {
    ...NO_SOLID,
    rz: -dir * 0.16,
  });

  // Back awning posts & pitched canopy kept strictly outside lx in [-2.3..+2.3]
  const postX = lx - dir * 0.46;
  for (const dz of [-1.42, 1.42]) {
    kit.cyl(0.032, 0.036, 1.62, postX, 1.62, lz + dz, m.darkMetal, { ...NO_SOLID, segs: 8 });
  }
  kit.box(1.26, 0.07, 3.24, lx + dir * 0.06, 2.40, lz, awningMat, {
    ...NO_SOLID,
    rz: -dir * 0.24,
  });

  /** @type {Array<{ dz: number, mat: import('./types.js').MaterialKey, r: number }>} */
  const crates = [
    { dz: -1.12, mat: m.hotRed, r: 0.092 },
    { dz: -0.56, mat: m.ochre, r: 0.088 },
    { dz: 0.0, mat: m.canopyGreen, r: 0.098 },
    { dz: 0.56, mat: m.gold, r: 0.086 },
    { dz: 1.12, mat: m.ember, r: 0.092 },
  ];
  for (const spec of crates) {
    const cz = lz + spec.dz;
    kit.box(0.68, 0.16, 0.44, lx + dir * 0.04, 0.98, cz, m.woodLight, {
      ...NO_SOLID,
      rz: -dir * 0.16,
    });
    kit.sphere(spec.r, lx + dir * 0.12, 1.07, cz - 0.08, spec.mat, { ...NO_SOLID, segs: 8 });
    kit.sphere(spec.r, lx + dir * 0.08, 1.09, cz + 0.09, spec.mat, { ...NO_SOLID, segs: 8 });
    kit.sphere(spec.r, lx - dir * 0.08, 1.13, cz, spec.mat, { ...NO_SOLID, segs: 8 });
  }

  kit.sign(signTitle, signSub, 1.88, 0.40, lx + dir * 0.44, 2.12, lz, {
    ry: rotY,
    bg: '#1c3b28',
    fg: '#f7c948',
    subColor: '#f5efe6',
    border: '#d6963a',
    emissive: true,
  });
  kit.collide(lx, lz, 1.22, 3.16, 2.35);
}

/**
 * Build an artisan bakery display table with loaves, pastries, and glass cloche.
 * @param {import('./types.js').BuildingKit} kit
 * @param {number} lx
 * @param {number} lz
 * @param {number} dir
 */
function buildBakeryBay(kit, lx, lz, dir) {
  const m = kit.mats;
  const rotY = dir > 0 ? Math.PI / 2 : -Math.PI / 2;

  kit.box(1.04, 0.78, 2.74, lx, 0.51, lz, m.wood, NO_SOLID);
  kit.box(1.12, 0.07, 2.84, lx, 0.94, lz, m.woodLight, NO_SOLID);
  kit.box(0.86, 0.025, 2.48, lx + dir * 0.04, 0.99, lz, m.white, NO_SOLID);
  kit.box(0.36, 0.028, 2.52, lx + dir * 0.04, 0.995, lz, m.terracotta, NO_SOLID);

  // Back frame & awning
  const postX = lx - dir * 0.46;
  for (const dz of [-1.28, 1.28]) {
    kit.cyl(0.032, 0.032, 1.56, postX, 1.64, lz + dz, m.darkMetal, { ...NO_SOLID, segs: 8 });
  }
  kit.box(1.24, 0.07, 2.94, lx + dir * 0.06, 2.40, lz, m.ochre, {
    ...NO_SOLID,
    rz: -dir * 0.22,
  });

  // Sourdough boules, golden pastries & glass pastry cloche
  for (const dz of [-0.92, -0.44, 0.46, 0.94]) {
    kit.sphere(0.14, lx + dir * 0.06, 1.08, lz + dz, m.ochre, { ...NO_SOLID, sy: 0.62, segs: 10 });
  }
  for (const dz of [-0.68, 0.70]) {
    kit.box(0.28, 0.09, 0.34, lx - dir * 0.16, 1.05, lz + dz, m.woodLight, NO_SOLID);
    kit.sphere(0.08, lx - dir * 0.16, 1.13, lz + dz, m.gold, { ...NO_SOLID, sy: 0.7, segs: 8 });
  }
  kit.cyl(0.24, 0.24, 0.04, lx + dir * 0.05, 1.02, lz, m.woodLight, { ...NO_SOLID, segs: 12 });
  kit.sphere(0.22, lx + dir * 0.05, 1.14, lz, m.glass, { ...NO_SOLID, sy: 0.85, segs: 12 });

  kit.sign('YOLO ARTISAN BAKERY', 'SOURDOUGH • CROISSANTS • GALETTES', 1.76, 0.38, lx + dir * 0.42, 2.12, lz, {
    ry: rotY,
    bg: '#3a2316',
    fg: '#ffcf66',
    subColor: '#f5efe6',
    border: '#d6963a',
    emissive: true,
  });
  kit.collide(lx, lz, 1.18, 2.86, 2.3);
}

/**
 * Build a stepped wooden sunflower bucket display with golden blooms.
 * @param {import('./types.js').BuildingKit} kit
 * @param {number} lx
 * @param {number} lz
 * @param {number} dir
 */
function buildSunflowerBuckets(kit, lx, lz, dir) {
  const m = kit.mats;
  kit.box(0.96, 0.30, 1.88, lx, 0.27, lz, m.wood, NO_SOLID);
  kit.box(0.46, 0.26, 1.84, lx - dir * 0.22, 0.54, lz, m.woodLight, NO_SOLID);

  /** @type {Array<{ dx: number, dz: number, y: number, bucketMat: import('./types.js').MaterialKey }>} */
  const buckets = [
    { dx: dir * 0.22, dz: -0.58, y: 0.42, bucketMat: m.steel },
    { dx: dir * 0.22, dz: 0.0, y: 0.42, bucketMat: m.copper },
    { dx: dir * 0.22, dz: 0.58, y: 0.42, bucketMat: m.steel },
    { dx: -dir * 0.22, dz: -0.34, y: 0.67, bucketMat: m.copper },
    { dx: -dir * 0.22, dz: 0.34, y: 0.67, bucketMat: m.steel },
  ];
  for (const b of buckets) {
    const bx = lx + b.dx;
    const bz = lz + b.dz;
    kit.cyl(0.16, 0.13, 0.34, bx, b.y + 0.17, bz, b.bucketMat, { ...NO_SOLID, segs: 10 });
    kit.cyl(0.08, 0.11, 0.42, bx, b.y + 0.46, bz, m.canopyGreen, { ...NO_SOLID, segs: 8 });
    kit.sphere(0.16, bx, b.y + 0.72, bz, m.gold, { ...NO_SOLID, sy: 0.85, segs: 10 });
    kit.sphere(0.075, bx + dir * 0.06, b.y + 0.74, bz, m.espresso, { ...NO_SOLID, segs: 8 });
  }
  kit.collide(lx, lz, 1.06, 1.94, 1.4);
}

/**
 * Build a Central Park redwood picnic table & flanking benches parallel to the aisle.
 * @param {import('./types.js').BuildingKit} kit
 * @param {number} lx
 * @param {number} lz
 */
function buildPicnicBench(kit, lx, lz) {
  const m = kit.mats;
  // Tabletop + twin benches (total X width 1.64m, strictly outside lx in [-2.3..+2.3])
  kit.box(0.86, 0.07, 2.52, lx, 0.78, lz, m.woodLight, NO_SOLID);
  kit.box(0.30, 0.06, 2.52, lx - 0.66, 0.46, lz, m.wood, NO_SOLID);
  kit.box(0.30, 0.06, 2.52, lx + 0.66, 0.46, lz, m.wood, NO_SOLID);

  for (const dz of [-0.88, 0.88]) {
    kit.box(1.48, 0.07, 0.09, lx, 0.40, lz + dz, m.darkMetal, NO_SOLID);
    kit.box(0.07, 0.64, 0.07, lx - 0.28, 0.44, lz + dz, m.darkMetal, { ...NO_SOLID, rz: -0.32 });
    kit.box(0.07, 0.64, 0.07, lx + 0.28, 0.44, lz + dz, m.darkMetal, { ...NO_SOLID, rz: 0.32 });
  }
  kit.collide(lx, lz, 1.66, 2.58, 0.88);
}

/** @param {import('./types.js').BuildingKit} kit */
export function build(kit) {
  const m = kit.mats;

  // =========================================================================
  // 1. CONTINUOUS BRICK-EDGED CONCRETE MARKET PROMENADE DECK (10.6m x 36.0m)
  //    All deck slabs are strictly { solid: false } for seamless walking/biking
  // =========================================================================
  kit.box(10.00, 0.12, 35.40, 0, 0.06, 0, m.concrete, NO_SOLID);
  for (const sx of [-1, 1]) {
    kit.box(0.30, 0.13, 36.00, sx * 5.15, 0.065, 0, m.brick, NO_SOLID);
    kit.box(0.14, 0.018, 35.40, sx * 2.26, 0.129, 0, m.warmBrick, NO_SOLID);
  }
  for (const sz of [-1, 1]) {
    kit.box(10.00, 0.13, 0.30, 0, 0.065, sz * 17.85, m.brick, NO_SOLID);
  }
  // Central 4.4m continuous promenade aisle runner
  kit.box(4.38, 0.015, 35.40, 0, 0.1275, 0, m.concreteDark, NO_SOLID);

  // =========================================================================
  // 2. FIVE PAIRED HEAVY STEEL & DOUGLAS-FIR ARCHED TRUSS BENTS
  //    At lz = -16, -8, 0, +8, +16; columns strictly at lx = ±4.65m
  //    Central 8.2m+ aisle runs unbroken from north to south
  // =========================================================================
  const bentZs = [-16, -8, 0, 8, 16];
  const roofSlope = Math.atan2(2.72, 5.45);

  for (const bz of bentZs) {
    // Transverse subtle expansion band across the promenade
    kit.box(4.38, 0.012, 0.22, 0, 0.133, bz, m.stuccoTrim, NO_SOLID);

    for (const sx of [-1, 1]) {
      const px = sx * 4.65;
      // Pier plinth & base plate
      kit.box(0.54, 0.42, 0.68, px, 0.34, bz, m.concreteDark, NO_SOLID);
      kit.box(0.46, 0.06, 0.60, px, 0.58, bz, m.darkMetal, NO_SOLID);
      // Paired perimeter steel columns
      for (const dz of [-0.16, 0.16]) {
        kit.cyl(0.095, 0.11, 3.84, px, 2.53, bz + dz, m.steel, { ...NO_SOLID, segs: 12 });
      }
      // Steel tie plates & Douglas-fir knee braces
      kit.box(0.24, 0.18, 0.46, px, 1.68, bz, m.darkMetal, NO_SOLID);
      kit.box(0.32, 0.18, 0.50, px, 4.36, bz, m.darkMetal, NO_SOLID);
      kit.box(0.14, 1.32, 0.14, sx * 4.20, 3.74, bz, m.woodLight, {
        ...NO_SOLID,
        rz: sx * 0.72,
      });
      // Compact perimeter column collider (inner face at |lx| = 4.37m -> 8.74m clear)
      kit.collide(px, bz, 0.56, 0.70, 4.45);

      // Sloped Douglas-fir top truss chords & steel diagonal web struts
      kit.box(5.24, 0.20, 0.18, sx * 2.325, 5.64, bz, m.wood, {
        ...NO_SOLID,
        rz: -sx * 0.4628,
      });
      kit.box(2.44, 0.07, 0.07, sx * 1.10, 5.00, bz, m.steel, {
        ...NO_SOLID,
        rz: sx * 0.471,
      });
    }

    // Laminated Douglas-fir arched chord flanked by paired dark-steel arch flanges
    kit.arch(9.00, 4.50, 0.26, 0.18, 0, 1.75, bz, m.wood, NO_SOLID);
    for (const dz of [-0.115, 0.115]) {
      kit.arch(9.04, 4.52, 0.10, 0.04, 0, 1.75, bz + dz, m.darkMetal, NO_SOLID);
    }

    // Steel tension tie rod, king post & central truss gusset
    kit.cyl(0.036, 0.036, 9.20, 0, 4.42, bz, m.darkMetal, {
      ...NO_SOLID,
      rz: Math.PI / 2,
      segs: 10,
    });
    kit.cyl(0.055, 0.055, 2.38, 0, 5.61, bz, m.steel, { ...NO_SOLID, segs: 10 });
    kit.box(0.24, 0.24, 0.24, 0, 4.42, bz, m.darkMetal, NO_SOLID);
  }

  // =========================================================================
  // 3. CONTINUOUS VAULTED STANDING-SEAM ROOF & CLERESTORY RIDGE MONITOR
  //    Roof spans lz in [-18.2..+18.2] with translucent ridge monitor & eaves
  // =========================================================================
  for (const sx of [-1, 1]) {
    // Longitudinal steel eave girders, timber fascia & under-roof purlins
    kit.box(0.24, 0.24, 36.20, sx * 4.65, 4.44, 0, m.darkMetal, NO_SOLID);
    kit.box(0.14, 0.24, 36.40, sx * 5.48, 4.28, 0, m.wood, NO_SOLID);
    kit.box(0.14, 0.16, 36.20, sx * 2.60, 5.64, 0, m.wood, NO_SOLID);
    kit.box(0.14, 0.16, 36.20, sx * 3.90, 4.99, 0, m.wood, NO_SOLID);

    // Timber soffit sheathing & continuous standing-seam canopyGreen roof slopes
    kit.box(4.96, 0.09, 36.32, sx * 3.30, 5.31, 0, m.woodLight, {
      ...NO_SOLID,
      rz: -sx * roofSlope,
    });
    kit.box(5.02, 0.08, 36.40, sx * 3.30, 5.39, 0, m.canopyGreen, {
      ...NO_SOLID,
      rz: -sx * roofSlope,
    });

    // Standing-seam metal roof ribs along the 36.4m length
    for (let rz = -18; rz <= 18; rz += 4) {
      kit.box(5.02, 0.06, 0.07, sx * 3.30, 5.45, rz, m.canopyGreen, {
        ...NO_SOLID,
        rz: -sx * roofSlope,
      });
    }

    // Raised translucent clerestory ridge monitor sides & monitor roof cap
    kit.box(0.14, 0.18, 35.00, sx * 1.10, 6.50, 0, m.darkMetal, NO_SOLID);
    kit.box(0.06, 0.72, 34.80, sx * 1.06, 6.96, 0, m.glass, NO_SOLID);
    kit.box(1.54, 0.08, 35.30, sx * 0.70, 7.46, 0, m.woodLight, {
      ...NO_SOLID,
      rz: -sx * 0.3855,
    });
    kit.box(1.58, 0.08, 35.40, sx * 0.70, 7.54, 0, m.canopyGreen, {
      ...NO_SOLID,
      rz: -sx * 0.3855,
    });

    // Under-eave festoon string cord & warm festoon bulbs
    kit.cyl(0.018, 0.018, 35.60, sx * 4.28, 4.16, 0, m.darkMetal, {
      ...NO_SOLID,
      rx: Math.PI / 2,
      segs: 6,
    });
    for (let fz = -16; fz <= 16; fz += 4) {
      kit.sphere(0.09, sx * 4.28, 4.02, fz, m.windowWarm, { ...NO_SOLID, segs: 8 });
    }
  }

  // Clerestory monitor vertical mullions & ridge cap
  for (let mz = -16; mz <= 16; mz += 4) {
    for (const sx of [-1, 1]) {
      kit.box(0.08, 0.78, 0.08, sx * 1.09, 6.96, mz, m.darkMetal, NO_SOLID);
    }
  }
  kit.box(0.42, 0.14, 35.50, 0, 7.84, 0, m.darkMetal, NO_SOLID);
  kit.box(0.22, 0.09, 35.56, 0, 7.94, 0, m.goldMetal, NO_SOLID);

  // =========================================================================
  // 4. NORTH (lz = -17.8) & SOUTH (lz = +17.8) TIMBER GABLE PEDIMENTS & SIGNS
  // =========================================================================
  for (const sz of [-1, 1]) {
    const gz = sz * 17.80;
    kit.gable(10.70, 2.68, 0.22, 0, 4.30, gz, m.wood, NO_SOLID);
    kit.box(10.64, 0.28, 0.26, 0, 4.36, gz, m.woodLight, NO_SOLID);
    kit.gable(2.36, 0.56, 0.16, 0, 7.28, sz * 17.40, m.wood, NO_SOLID);

    kit.sign(
      'DAVIS FARMERS MARKET · CENTRAL PARK',
      'OPEN-AIR MARKET PAVILION • EST. 1976',
      5.40,
      0.94,
      0,
      5.08,
      sz * 17.95,
      {
        ry: sz > 0 ? 0 : Math.PI,
        bg: '#1c3b28',
        fg: '#f7c948',
        subColor: '#f5efe6',
        border: '#d6963a',
        emissive: true,
      },
    );
  }

  // =========================================================================
  // 5. MARKET BAYS ALONG lx = ±3.35m (KEEPING lx IN [-2.3..+2.3] CLEAR)
  // =========================================================================
  // West Bays (dir = +1 facing East toward central aisle)
  buildProduceBay(
    kit,
    -3.35,
    -12.0,
    1,
    m.terracotta,
    'YOLO ORCHARD PRODUCE',
    'HEIRLOOM TOMATOES • PEACHES • CORN',
  );
  buildBakeryBay(kit, -3.35, -4.0, 1);

  // West Bay 3: Spiced Apple Cider & Honey Stand (lx = -3.35, lz = +2.0)
  const cx = -3.35;
  const cz = 2.0;
  kit.box(1.06, 0.92, 2.60, cx, 0.58, cz, m.wood, NO_SOLID);
  kit.box(1.14, 0.08, 2.70, cx + 0.04, 1.08, cz, m.woodLight, NO_SOLID);
  for (const dz of [-1.20, 1.20]) {
    kit.cyl(0.035, 0.035, 1.40, cx - 0.46, 1.78, cz + dz, m.copper, { ...NO_SOLID, segs: 8 });
  }
  kit.box(1.26, 0.08, 2.82, cx + 0.06, 2.46, cz, m.terracotta, { ...NO_SOLID, rz: -0.22 });
  // Copper spiced cider urn, lid & tasting mugs
  kit.cyl(0.21, 0.23, 0.46, cx + 0.06, 1.35, cz - 0.45, m.copper, { ...NO_SOLID, segs: 14 });
  kit.cone(0.22, 0.14, cx + 0.06, 1.64, cz - 0.45, m.goldMetal, { ...NO_SOLID, segs: 14 });
  kit.cyl(0.06, 0.055, 0.12, cx + 0.34, 1.18, cz - 0.22, m.white, { ...NO_SOLID, segs: 10 });
  kit.cyl(0.06, 0.055, 0.12, cx + 0.34, 1.18, cz - 0.02, m.white, { ...NO_SOLID, segs: 10 });
  // Golden Yolo wildflower honey jars & chalkboard menu
  kit.cyl(0.08, 0.08, 0.19, cx + 0.16, 1.21, cz + 0.38, m.gold, { ...NO_SOLID, segs: 10 });
  kit.cyl(0.08, 0.08, 0.19, cx + 0.16, 1.21, cz + 0.62, m.ochre, { ...NO_SOLID, segs: 10 });
  kit.cyl(0.075, 0.075, 0.17, cx + 0.16, 1.20, cz + 0.84, m.gold, { ...NO_SOLID, segs: 10 });
  kit.box(0.05, 0.38, 0.56, cx - 0.22, 1.30, cz + 0.58, m.espresso, { ...NO_SOLID, rz: 0.18 });
  kit.sign('HOT SPICED CIDER', 'YOLO HONEY • ORCHARD PRESS', 1.72, 0.40, cx + 0.44, 2.16, cz, {
    ry: Math.PI / 2,
    bg: '#3a2316',
    fg: '#ffbf00',
    subColor: '#f2ead9',
    border: '#b8643a',
    emissive: true,
  });
  kit.collide(cx, cz, 1.22, 2.74, 2.5);

  buildSunflowerBuckets(kit, -3.35, 5.4, 1);
  buildPicnicBench(kit, -3.40, 12.0);

  // East Bays (dir = -1 facing West toward central aisle)
  buildPicnicBench(kit, 3.40, -12.0);
  buildProduceBay(
    kit,
    3.35,
    -4.0,
    -1,
    m.pubGreen,
    'CAPAY VALLEY CITRUS',
    'MANDARINS • MELONS • HONEY',
  );
  buildSunflowerBuckets(kit, 3.35, 2.8, -1);
  buildBakeryBay(kit, 3.35, 11.5, -1);

  // =========================================================================
  // 6. SPINNING GOLDEN ROOSTER WEATHERVANE ON MONITOR RIDGE (lx = 0, lz = 0)
  // =========================================================================
  kit.cyl(0.036, 0.05, 1.05, 0, 8.48, 0, m.darkMetal, { ...NO_SOLID, segs: 10 });
  kit.box(0.035, 0.035, 0.68, 0, 8.62, 0, m.goldMetal, NO_SOLID);
  kit.box(0.68, 0.035, 0.035, 0, 8.62, 0, m.goldMetal, NO_SOLID);

  const dyn = { dynamic: true, solid: false };
  const vaneArm = kit.box(0.84, 0.036, 0.036, 0, 9.04, 0, m.goldMetal, dyn);
  const roosterBody = kit.sphere(0.17, 0.02, 9.21, 0, m.goldMetal, { ...dyn, sy: 0.85, segs: 10 });
  const roosterTail = kit.box(0.24, 0.28, 0.036, -0.22, 9.33, 0, m.goldMetal, { ...dyn, rz: 0.45 });
  const roosterHead = kit.sphere(0.09, 0.17, 9.35, 0, m.goldMetal, { ...dyn, segs: 10 });
  const roosterComb = kit.box(0.11, 0.08, 0.032, 0.17, 9.46, 0, m.hotRed, dyn);

  // =========================================================================
  // 7. WARM MARKET LIGHTING ANCHORS (North, Center, South bays)
  // =========================================================================
  kit.light(0xffd28a, 1.75, 22, 0, 4.10, -10.0);
  kit.light(0xffcf82, 1.85, 22, 0, 4.10, 0.0);
  kit.light(0xffb866, 1.75, 22, 0, 4.10, 10.0);

  // =========================================================================
  // 8. CLEAR CENTER-AISLE INTERACTION ZONES & WEATHERVANE ANIMATION
  // =========================================================================
  kit.interact({
    id: 'FARMERS_MARKET_CIDER',
    lx: -2.2,
    ly: 0,
    lz: 1.5,
    radius: 3.4,
    holdDurationMs: 900,
    cooldownMs: 6000,
    label: 'Hold E · Pour Fresh Hot Spiced Apple Cider',
    effect: 'CAFFEINE',
    title: 'Davis Farmers Market Cider',
    subtitle: 'Saturday & Picnic in the Park • Central Park',
    toast: 'Poured a mug of hot Yolo spiced apple cider (+speed boost)!',
    tone: 'orange',
    surgeSpeed: 9,
    surgeSeconds: 7,
  });

  kit.interact({
    id: 'FARMERS_MARKET_PRODUCE',
    lx: 2.2,
    ly: 0,
    lz: -4.0,
    radius: 3.2,
    holdDurationMs: 750,
    cooldownMs: 6000,
    label: 'Hold E · Sample Sun-Ripened Capay Valley Citrus',
    effect: 'SPEED_SURGE',
    title: 'Capay Valley Orchard Tasting',
    subtitle: 'Central Park Farmers Market Pavilion',
    toast: 'Snacked on sweet Yolo mandarins (+speed surge)!',
    tone: 'gold',
    surgeSpeed: 10,
    surgeSeconds: 6,
  });

  let vaneYaw = 0.35;
  kit.animate((s) => {
    const dt = Math.min(Math.max(s.dt, 0), 0.1);
    const boost = Math.max(0, Number(s.activeBoost) || 0);
    const breeze = 0.55 + Math.sin(s.time * 0.7) * 0.35 + boost * 5.2;
    vaneYaw += dt * breeze;

    const cosY = Math.cos(vaneYaw);
    const sinY = Math.sin(vaneYaw);

    vaneArm.setPos(0, 9.04, 0);
    vaneArm.setRot(0, vaneYaw, 0);

    roosterBody.setPos(0.02 * cosY, 9.21, -0.02 * sinY);
    roosterBody.setRot(0, vaneYaw, 0);

    roosterTail.setPos(-0.22 * cosY, 9.33, 0.22 * sinY);
    roosterTail.setRot(0, vaneYaw, 0.45);

    roosterHead.setPos(0.17 * cosY, 9.35, -0.17 * sinY);
    roosterHead.setRot(0, vaneYaw, 0);

    roosterComb.setPos(0.17 * cosY, 9.46, -0.17 * sinY);
    roosterComb.setRot(0, vaneYaw, 0);
  });
}
