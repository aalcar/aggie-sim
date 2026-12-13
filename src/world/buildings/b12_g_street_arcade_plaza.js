/**
 * B12: G Street Promenade Arch & Cycle Works Co-Op (Downtown Davis, 2nd–3rd St).
 * Anchored at the exact plaza() origin (900, -289), yaw 0.216, enhancing the
 * pedestrianized streetscape without intruding on the central promenade aisle.
 */

export const META = Object.freeze({
  id: 'B12_G_STREET_PROMENADE',
  slug: 'b12_g_street_arcade_plaza',
  name: 'G Street Promenade Arch & Cycle Works Co-Op',
  district: 'DOWNTOWN_DAVIS',
  campusId: null,
  origin: Object.freeze({ x: 900, z: -289, yaw: 0.216 }),
  detailRadius: 260,
  architecturalStyle: 'Downtown Davis Pedestrianized Streetscape & Brick Boutiques',
  references: Object.freeze([
    'https://www.comingsandgoings.news/p/g-street-transformation-will-begin',
    'https://www.comingsandgoings.news/p/frustrations-rise-over-g-street-patios',
    'https://www.davis-central.com/redbrick',
  ]),
});

/** @param {import('./types.js').BuildingKit} kit */
function buildPromenadeArch(kit) {
  const z = -29.5;
  const staticOpts = { solid: false };

  // Twin wrought-iron columns tucked right beside existing poles (lx = ±9.0, lz = -29.0)
  for (const side of [-1, 1]) {
    const cx = side * 9.1;
    kit.box(0.54, 0.72, 0.54, cx, 0.36, z, 'darkMetal', staticOpts);
    kit.box(0.42, 0.16, 0.42, cx, 0.78, z, 'bronze', staticOpts);
    for (const dz of [-0.15, 0.15]) {
      kit.cyl(0.06, 0.072, 6.45, cx, 4.02, z + dz, 'darkMetal', { ...staticOpts, segs: 10 });
    }
    for (const ly of [1.65, 2.95, 4.25, 5.6]) {
      kit.box(0.2, 0.1, 0.42, cx, ly, z, 'darkMetal', staticOpts);
      kit.box(0.24, 0.04, 0.46, cx, ly + 0.05, z, 'goldMetal', staticOpts);
    }
    // Diagonal wrought-iron lacing inside column bays
    for (const ly of [2.3, 3.6, 4.92]) {
      kit.box(0.05, 1.32, 0.05, cx, ly, z, 'darkMetal', { ...staticOpts, rx: 0.24 });
      kit.box(0.05, 1.32, 0.05, cx, ly, z, 'darkMetal', { ...staticOpts, rx: -0.24 });
    }
    // Ornamental haunch brace into the overhead truss
    kit.box(1.55, 0.1, 0.14, side * 8.4, 5.28, z, 'darkMetal', {
      ...staticOpts,
      rz: side * -0.46,
    });
    // Heritage globe lantern sconce facing inward
    kit.box(0.32, 0.06, 0.08, side * 8.82, 4.58, z, 'darkMetal', staticOpts);
    kit.sphere(0.14, side * 8.66, 4.72, z, 'neonGold', { ...staticOpts, segs: 10 });
    // Column cap & finial
    kit.box(0.32, 0.12, 0.48, cx, 7.25, z, 'bronze', staticOpts);
    kit.sphere(0.11, cx, 7.42, z, 'goldMetal', { ...staticOpts, segs: 10 });
  }

  // Overhead truss span lx = -9.0 .. +9.0, ly = 5.6 .. 7.2
  kit.box(18.2, 0.14, 0.28, 0, 5.67, z, 'darkMetal', staticOpts);
  kit.box(18.2, 0.14, 0.28, 0, 7.13, z, 'darkMetal', staticOpts);
  kit.box(18.2, 0.045, 0.32, 0, 5.76, z, 'goldMetal', staticOpts);
  kit.box(18.2, 0.045, 0.32, 0, 7.04, z, 'goldMetal', staticOpts);

  // Outer lattice truss bays (leaving center clear for the hero sign)
  for (const side of [-1, 1]) {
    for (const bx of [4.1, 5.3, 6.5, 7.7, 8.85]) {
      kit.box(0.09, 1.36, 0.16, side * bx, 6.4, z, 'darkMetal', staticOpts);
    }
    for (const bx of [4.7, 5.9, 7.1, 8.27]) {
      kit.box(0.06, 1.72, 0.08, side * bx, 6.4, z, 'darkMetal', {
        ...staticOpts,
        rz: side * 0.72,
      });
      kit.box(0.06, 1.72, 0.08, side * bx, 6.4, z, 'darkMetal', {
        ...staticOpts,
        rz: side * -0.72,
      });
    }
    // Flanking heritage medallions
    kit.ring(0.18, 0.28, side * 3.88, 6.4, z, 'goldMetal', { ...staticOpts, segs: 16 });
    kit.sphere(0.1, side * 3.88, 6.4, z, 'neonGold', { ...staticOpts, segs: 10 });
  }

  // Crest arch & Davis bicycle wheel crown above the sign
  kit.arch(5.6, 0.85, 0.12, 0.2, 0, 7.18, z, 'darkMetal', staticOpts);
  kit.ring(0.22, 0.34, 0, 7.78, z, 'goldMetal', { ...staticOpts, segs: 18 });
  kit.cyl(0.06, 0.06, 0.1, 0, 7.78, z, 'bronze', { ...staticOpts, rx: Math.PI / 2, segs: 10 });

  // Crisp G Street Promenade marquee sign
  kit.sign('G STREET PROMENADE', 'DOWNTOWN DAVIS • CAR-FREE PLAZA', 7.2, 1.15, 0, 6.4, z, {
    bg: '#132238',
    fg: '#f5c85b',
    subColor: '#e8eef5',
    border: '#d4a33b',
    emissive: true,
    doubleSide: true,
  });
}

/**
 * Builds the 5 storefront window-box displays at lx = -13.0 (solid: false).
 * @param {import('./types.js').BuildingKit} kit
 * @returns {{ spinMeshes: Array<{ handle: import('./types.js').MeshHandle, rotZ: number }> }}
 */
function buildWestWindowDisplays(kit) {
  const x = -13.0;
  const noSolid = { solid: false };
  /** @type {Array<{ handle: import('./types.js').MeshHandle, rotZ: number }>} */
  const spinMeshes = [];

  // 1. Paper Moon (lz = -24): Stacked books display
  {
    const z = -24;
    kit.box(0.56, 0.66, 1.54, x, 0.33, z, 'espresso', noSolid);
    kit.box(0.6, 0.06, 1.6, x, 0.68, z, 'goldMetal', noSolid);

    const stacks = [
      { dz: -0.44, colors: /** @type {const} */ (['pubGreen', 'navy', 'terracotta', 'ochre']) },
      { dz: 0.0, colors: /** @type {const} */ (['navy', 'hotRed', 'pubGreen', 'wood', 'terracotta']) },
      { dz: 0.44, colors: /** @type {const} */ (['ochre', 'espresso', 'navy']) },
    ];
    for (const s of stacks) {
      let y = 0.72;
      for (let i = 0; i < s.colors.length; i++) {
        const bh = 0.11;
        const ry = (i % 2 === 0 ? 1 : -1) * 0.12;
        kit.box(0.32, bh, 0.24, x + 0.02, y + bh * 0.5, z + s.dz, s.colors[i], { ...noSolid, ry });
        kit.box(0.28, bh * 0.72, 0.21, x + 0.04, y + bh * 0.5, z + s.dz, 'stuccoTrim', {
          ...noSolid,
          ry,
        });
        y += bh;
      }
    }
    // Open book on brass lectern atop center stack
    kit.box(0.26, 0.04, 0.38, x + 0.04, 1.38, z, 'goldMetal', { ...noSolid, rz: -0.35 });
    kit.box(0.22, 0.04, 0.16, x + 0.06, 1.42, z - 0.09, 'stuccoTrim', {
      ...noSolid,
      rz: -0.35,
      rx: 0.14,
    });
    kit.box(0.22, 0.04, 0.16, x + 0.06, 1.42, z + 0.09, 'stuccoTrim', {
      ...noSolid,
      rz: -0.35,
      rx: -0.14,
    });
    kit.sphere(0.07, x + 0.08, 1.72, z - 0.36, 'neonGold', { ...noSolid, segs: 8 });
  }

  // 2. The Record Room (lz = -12): Spinning dynamic giant neon vinyl record
  {
    const z = -12;
    kit.box(0.56, 0.78, 1.62, x, 0.39, z, 'espresso', noSolid);
    kit.box(0.6, 0.06, 1.66, x, 0.8, z, 'steel', noSolid);
    kit.box(0.06, 0.22, 1.12, x + 0.28, 0.52, z, 'neonCyan', noSolid);

    const recordY = 1.68;
    const recordX = x + 0.06;
    // Outer neon halo frame (static)
    kit.ring(0.69, 0.75, recordX - 0.02, recordY, z, 'neonMagenta', {
      ...noSolid,
      ry: Math.PI / 2,
      segs: 28,
    });
    // Spinning vinyl body, neon center label, and visible rotation cue stripe
    const disc = kit.cyl(0.66, 0.66, 0.055, recordX, recordY, z, 'concreteDark', {
      ...noSolid,
      rz: Math.PI / 2,
      segs: 24,
      dynamic: true,
    });
    const label = kit.cyl(0.24, 0.24, 0.07, recordX + 0.01, recordY, z, 'neonCyan', {
      ...noSolid,
      rz: Math.PI / 2,
      segs: 18,
      dynamic: true,
    });
    const spindle = kit.cyl(0.04, 0.04, 0.11, recordX + 0.02, recordY, z, 'goldMetal', {
      ...noSolid,
      rz: Math.PI / 2,
      segs: 10,
      dynamic: true,
    });
    const grooveMarker = kit.box(0.08, 0.56, 0.045, recordX + 0.02, recordY, z, 'neonGold', {
      ...noSolid,
      dynamic: true,
    });
    const labelStripe = kit.box(0.085, 0.045, 0.42, recordX + 0.022, recordY, z, 'hotRed', {
      ...noSolid,
      dynamic: true,
    });

    spinMeshes.push(
      { handle: disc, rotZ: Math.PI / 2 },
      { handle: label, rotZ: Math.PI / 2 },
      { handle: spindle, rotZ: Math.PI / 2 },
      { handle: grooveMarker, rotZ: 0 },
      { handle: labelStripe, rotZ: 0 },
    );

    // Turntable tonearm beside the vinyl
    kit.cyl(0.035, 0.04, 0.14, recordX + 0.02, 1.02, z + 0.62, 'steel', noSolid);
    kit.box(0.04, 0.72, 0.04, recordX + 0.04, 1.38, z + 0.54, 'steel', {
      ...noSolid,
      rx: 0.28,
    });
  }

  // 3. Olive & Fig (lz = 0): Terracotta amphora jars
  {
    const z = 0;
    kit.box(0.58, 0.52, 1.72, x, 0.26, z, 'sandstone', noSolid);
    kit.box(0.62, 0.07, 1.76, x, 0.54, z, 'navy', noSolid);

    const jars = [
      { dz: -0.5, scale: 0.82 },
      { dz: 0.0, scale: 1.08 },
      { dz: 0.5, scale: 0.88 },
    ];
    for (const jar of jars) {
      const s = jar.scale;
      const jz = z + jar.dz;
      kit.cyl(0.11 * s, 0.15 * s, 0.22 * s, x + 0.04, 0.58 + 0.11 * s, jz, 'terracotta', {
        ...noSolid,
        segs: 14,
      });
      kit.sphere(0.24 * s, x + 0.04, 0.58 + 0.36 * s, jz, 'terracotta', {
        ...noSolid,
        segs: 14,
        sy: 1.25,
      });
      kit.cyl(0.11 * s, 0.14 * s, 0.24 * s, x + 0.04, 0.58 + 0.66 * s, jz, 'terracotta', {
        ...noSolid,
        segs: 12,
      });
      kit.cyl(0.15 * s, 0.12 * s, 0.07 * s, x + 0.04, 0.58 + 0.79 * s, jz, 'ochre', {
        ...noSolid,
        segs: 12,
      });
      // Twin ear handles
      for (const hSide of [-1, 1]) {
        kit.box(0.045, 0.24 * s, 0.045, x + 0.04, 0.58 + 0.56 * s, jz + hSide * 0.18 * s, 'copper', {
          ...noSolid,
          rx: hSide * 0.26,
        });
      }
    }
    // Olive branches rising from central amphora
    kit.sphere(0.16, x + 0.04, 1.56, z, 'canopyGreen', { ...noSolid, segs: 8 });
    kit.sphere(0.12, x + 0.06, 1.66, z - 0.12, 'pubGreen', { ...noSolid, segs: 8 });
    kit.sphere(0.12, x + 0.06, 1.64, z + 0.12, 'canopyGreen', { ...noSolid, segs: 8 });
  }

  // 4. Cycle Works (lz = +12): Suspended golden track bike frame
  {
    const z = 12;
    kit.box(0.52, 0.1, 2.08, x, 0.05, z, 'darkMetal', noSolid);
    for (const pz of [-0.94, 0.94]) {
      kit.cyl(0.035, 0.035, 2.55, x, 1.32, z + pz, 'darkMetal', { ...noSolid, segs: 8 });
    }
    kit.box(0.08, 0.08, 2.04, x, 2.6, z, 'darkMetal', noSolid);
    // Suspension cables
    for (const cz of [-0.28, 0.34]) {
      kit.cyl(0.008, 0.008, 0.74, x + 0.05, 2.22, z + cz, 'steel', { ...noSolid, segs: 6 });
    }

    const bx = x + 0.05;
    const wheelY = 1.24;
    for (const wz of [-0.56, 0.56]) {
      kit.ring(0.24, 0.29, bx, wheelY, z + wz, 'darkMetal', {
        ...noSolid,
        ry: Math.PI / 2,
        segs: 20,
      });
      kit.ring(0.21, 0.24, bx, wheelY, z + wz, 'goldMetal', {
        ...noSolid,
        ry: Math.PI / 2,
        segs: 20,
      });
      kit.cyl(0.035, 0.035, 0.08, bx, wheelY, z + wz, 'steel', {
        ...noSolid,
        rz: Math.PI / 2,
        segs: 10,
      });
    }
    // Track bike diamond frame in goldMetal
    kit.cyl(0.022, 0.022, 0.62, bx, 1.5, z - 0.22, 'goldMetal', {
      ...noSolid,
      rx: -0.24,
      segs: 8,
    }); // seat tube
    kit.cyl(0.022, 0.022, 0.58, bx, 1.76, z + 0.04, 'goldMetal', {
      ...noSolid,
      rx: Math.PI / 2,
      segs: 8,
    }); // top tube
    kit.cyl(0.024, 0.024, 0.68, bx, 1.48, z + 0.12, 'goldMetal', {
      ...noSolid,
      rx: 0.72,
      segs: 8,
    }); // down tube
    kit.cyl(0.018, 0.018, 0.48, bx, 1.24, z - 0.34, 'goldMetal', {
      ...noSolid,
      rx: Math.PI / 2,
      segs: 8,
    }); // chainstay
    kit.cyl(0.016, 0.016, 0.56, bx, 1.5, z - 0.38, 'goldMetal', {
      ...noSolid,
      rx: 0.62,
      segs: 8,
    }); // seatstay
    kit.cyl(0.02, 0.02, 0.64, bx, 1.5, z + 0.45, 'goldMetal', {
      ...noSolid,
      rx: -0.28,
      segs: 8,
    }); // fork + head tube
    // Track saddle & drop handlebars
    kit.box(0.11, 0.045, 0.26, bx, 1.84, z - 0.28, 'concreteDark', noSolid);
    kit.cyl(0.018, 0.018, 0.26, bx, 1.8, z + 0.4, 'hotRed', {
      ...noSolid,
      rz: Math.PI / 2,
      segs: 8,
    });
  }

  // 5. Sweet Pea (lz = +24): Flower planter box & botanical trellis
  {
    const z = 24;
    kit.box(0.58, 0.64, 2.04, x, 0.32, z, 'wood', noSolid);
    kit.box(0.62, 0.08, 2.1, x, 0.66, z, 'woodLight', noSolid);
    kit.box(0.5, 0.06, 1.94, x, 0.71, z, 'espresso', noSolid);
    for (const bz of [-0.98, 0, 0.98]) {
      kit.box(0.62, 0.62, 0.05, x, 0.32, z + bz, 'darkMetal', noSolid);
    }
    // Trellis screen behind the planter
    for (const tz of [-0.8, 0, 0.8]) {
      kit.box(0.04, 1.75, 0.05, x - 0.22, 1.52, z + tz, 'woodLight', noSolid);
    }
    for (const ty of [1.15, 1.65, 2.15]) {
      kit.box(0.04, 0.045, 1.72, x - 0.22, ty, z, 'woodLight', noSolid);
    }
    // Lush greenery & flower blooms
    const flowerMats = /** @type {const} */ (['neonMagenta', 'gold', 'white', 'hotRed', 'neonMagenta']);
    for (let i = 0; i < 5; i++) {
      const fz = z - 0.74 + i * 0.37;
      kit.sphere(0.24, x + 0.04, 0.86 + (i % 2) * 0.06, fz, i % 2 ? 'canopyGreen' : 'pubGreen', {
        ...noSolid,
        segs: 9,
      });
      kit.sphere(0.11, x + 0.14, 1.04 + (i % 2) * 0.07, fz, flowerMats[i], {
        ...noSolid,
        segs: 8,
      });
      kit.sphere(0.085, x - 0.06, 1.0 + ((i + 1) % 2) * 0.08, fz + 0.08, flowerMats[(i + 2) % 5], {
        ...noSolid,
        segs: 8,
      });
    }
  }

  return { spinMeshes };
}

/**
 * Builds the Cycle Works Free Public Bike Repair & Air-Pump Stand at (-11.6, 12.0).
 * @param {import('./types.js').BuildingKit} kit
 * @returns {import('./types.js').MeshHandle} needle handle
 */
function buildRepairStand(kit) {
  const sx = -11.6;
  const sz = 12.0;
  const noSolid = { solid: false };

  // Solid 0.7 x 0.7 footprint, height 1.8 collision box
  kit.box(0.7, 0.1, 0.7, sx, 0.05, sz, 'darkMetal', { solid: true, collideH: 1.8 });
  kit.box(0.46, 0.06, 0.46, sx, 0.13, sz, 'steel', noSolid);

  // Main upright Cycle Works steel repair post
  kit.cyl(0.085, 0.095, 1.56, sx, 0.94, sz, 'hotRed', { ...noSolid, segs: 14 });
  kit.cyl(0.105, 0.105, 0.08, sx, 1.74, sz, 'goldMetal', { ...noSolid, segs: 14 });
  kit.sphere(0.09, sx, 1.8, sz, 'steel', { ...noSolid, segs: 10 });

  // Twin bike-cradle support arms facing east toward the sidewalk
  for (const dz of [-0.14, 0.14]) {
    kit.cyl(0.022, 0.022, 0.36, sx + 0.18, 1.54, sz + dz, 'steel', {
      ...noSolid,
      rz: Math.PI / 2,
      segs: 8,
    });
    kit.box(0.06, 0.08, 0.05, sx + 0.34, 1.55, sz + dz, 'darkMetal', noSolid);
  }

  // Side-mounted air-pump cylinder & T-handle (north-ish/east-ish side z = 12.2)
  kit.cyl(0.052, 0.058, 0.72, sx + 0.06, 0.52, sz + 0.2, 'steel', { ...noSolid, segs: 12 });
  kit.cyl(0.018, 0.018, 0.22, sx + 0.06, 0.96, sz + 0.2, 'goldMetal', { ...noSolid, segs: 8 });
  kit.cyl(0.02, 0.02, 0.24, sx + 0.06, 1.07, sz + 0.2, 'darkMetal', {
    ...noSolid,
    rx: Math.PI / 2,
    segs: 8,
  });

  // Pressure dial gauge facing +X with dynamic needle
  const gx = sx + 0.11;
  const gy = 1.28;
  kit.cyl(0.125, 0.125, 0.05, gx, gy, sz, 'goldMetal', {
    ...noSolid,
    rz: Math.PI / 2,
    segs: 16,
  });
  kit.cyl(0.1, 0.1, 0.055, gx + 0.008, gy, sz, 'white', {
    ...noSolid,
    rz: Math.PI / 2,
    segs: 16,
  });
  kit.sphere(0.018, gx + 0.04, gy, sz, 'darkMetal', { ...noSolid, segs: 8 });
  const needle = kit.box(0.014, 0.072, 0.012, gx + 0.036, gy + 0.025, sz, 'hotRed', {
    ...noSolid,
    dynamic: true,
  });

  // Hanging wrench rack on the south side (z = 11.78)
  kit.box(0.06, 0.04, 0.26, sx + 0.04, 1.24, sz - 0.18, 'darkMetal', noSolid);
  for (let i = 0; i < 4; i++) {
    const wz = sz - 0.26 + i * 0.055;
    const len = 0.28 - i * 0.035;
    kit.box(0.016, len, 0.024, sx + 0.06, 1.22 - len * 0.5, wz, i % 2 ? 'steel' : 'goldMetal', noSolid);
    kit.cyl(0.02, 0.02, 0.018, sx + 0.06, 1.22 - len, wz, 'steel', {
      ...noSolid,
      rz: Math.PI / 2,
      segs: 8,
    });
  }

  // Coiled air hose on the north hook
  kit.box(0.14, 0.03, 0.04, sx + 0.08, 0.96, sz + 0.24, 'darkMetal', noSolid);
  for (let i = 0; i < 3; i++) {
    kit.ring(0.085, 0.105, sx + 0.1 + i * 0.022, 0.86, sz + 0.24, 'neonCyan', {
      ...noSolid,
      ry: Math.PI / 2,
      segs: 14,
    });
  }

  // Warm light illuminating the repair stand and Cycle Works bay
  kit.light(0xffcf88, 1.6, 18, -10.8, 2.9, 12.0);

  return needle;
}

/** @param {import('./types.js').BuildingKit} kit */
export function build(kit) {
  buildPromenadeArch(kit);
  const { spinMeshes } = buildWestWindowDisplays(kit);
  const gaugeNeedle = buildRepairStand(kit);

  kit.interact({
    id: 'CYCLE_WORKS_AIRPUMP',
    lx: -9.8,
    lz: 12.0,
    radius: 3.4,
    holdDurationMs: 900,
    effect: 'SPEED_SURGE',
    surgeSpeed: 15,
    surgeSeconds: 8,
    label: 'Hold E: Pump Tires to 110 PSI at Cycle Works Repair Stand',
    title: '🚲 110 PSI TRACK TUNE-UP!',
    subtitle: 'G St. Cycle Works • Max Tire Pressure Speed Boost!',
    toast: '🚲 Pumped tires to 110 PSI & lubed chain at Cycle Works — rolling fast!',
    tone: 'cyan',
  });

  kit.animate((s) => {
    const spin = s.time * 1.65;
    for (const m of spinMeshes) {
      m.handle.setRot(spin, 0, m.rotZ);
    }

    // Sweep pressure gauge needle gently, pinning near 110 PSI during an active boost
    const needleAngle =
      s.activeBoost > 0
        ? 0.85 + 0.08 * Math.sin(s.time * 18)
        : -0.45 + 0.4 * Math.sin(s.time * 2.1);
    gaugeNeedle.setPos(
      -11.454,
      1.28 + 0.026 * Math.cos(needleAngle),
      12.0 + 0.026 * Math.sin(needleAngle),
    );
    gaugeNeedle.setRot(needleAngle, 0, 0);
  });
}
