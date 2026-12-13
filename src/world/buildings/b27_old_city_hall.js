/**
 * 1938 Historic Davis City Hall & Firehouse (226 F St.) — Architectural Module B27.
 * Spanish Mission Revival stucco civic hall, hose-drying tower & arched belfry,
 * and freestanding brick memorial cradle with swinging Engine Co. No. 1 brass bell.
 * Pure BuildingKit module — zero `'three'` imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B27_OLD_CITY_HALL',
  slug: 'b27_old_city_hall',
  name: '1938 Historic Davis City Hall & Firehouse (226 F St.)',
  district: 'DOWNTOWN_DAVIS',
  campusId: null,
  origin: Object.freeze({ x: 831.0, z: -263.35, yaw: 0.2241 }),
  detailRadius: 240,
  architecturalStyle: '1938 Spanish Mission Revival Civic Hall & Hose Tower',
  references: Object.freeze([
    'https://localwiki.org/davis/Historic_City_Hall',
    'https://www.cityofdavis.org/',
  ]),
});

const BELL_PIVOT = Object.freeze({ x: 3.45, y: 2.04, z: 1.62 });

/**
 * Builds the 1938 Historic Davis City Hall & Firehouse civic facade, Mission Revival
 * hose-drying tower with arched belfry, freestanding brick memorial bell cradle,
 * and swinging Engine Co. No. 1 brass alarm bell.
 *
 * @param {import('./types.js').BuildingKit} kit
 */
export function build(kit) {
  const m = kit.mats;

  // =========================================================================
  // 1. CIVIC TERRACE PLINTH & SPANISH MISSION REVIVAL FACADE
  //    Colliders strictly within lx in [-4.9 .. 4.9], lz in [0.1 .. 2.2]
  //    Visual backs extend to lz = -1.2m (solid: false) for zero air gap
  // =========================================================================
  kit.box(9.8, 0.14, 3.46, 0, 0.07, 0.53, m.concreteDark, { solid: false });
  kit.box(4.4, 0.06, 3.35, 0, 0.16, 0.475, m.warmBrick, { solid: false });

  // Main stucco civic hall wall & right-wing brick wainscot + arched window
  kit.box(9.6, 5.1, 1.84, 0, 2.69, -0.28, m.stucco, { solid: false });
  kit.collide(0, 0.4, 9.6, 0.48, 5.4);

  kit.box(3.3, 0.96, 0.12, 3.15, 0.62, 0.66, m.brick, { solid: false });
  kit.box(0.12, 0.96, 1.92, 4.78, 0.62, -0.24, m.brick, { solid: false });
  kit.box(1.2, 1.8, 0.08, 3.45, 2.35, 0.66, m.windowWarm, { solid: false });
  kit.arch(1.35, 0.65, 0.16, 0.14, 3.45, 3.1, 0.68, m.stuccoTrim, { solid: false });

  // Mission Revival cornice molding & terracotta barrel-tile coping
  kit.box(9.7, 0.18, 2.03, 0, 5.3, -0.185, m.stuccoTrim, { solid: false });
  kit.box(9.8, 0.16, 2.16, 0, 5.47, -0.12, m.terracotta, { solid: false });

  // =========================================================================
  // 2. ARCHED CIVIC PORTAL, ENGINE CO. NO. 1 DOORS & RED LANTERN SCONCES
  // =========================================================================
  kit.box(2.1, 3.3, 0.08, 0, 1.84, 0.68, m.hotRed, { solid: true });
  kit.box(0.08, 3.2, 0.12, 0, 1.82, 0.72, m.darkMetal, { solid: false });
  for (const sx of [-1, 1]) {
    kit.box(0.54, 0.92, 0.06, sx * 0.52, 2.38, 0.73, m.windowWarm, { solid: false });
    kit.box(0.56, 3.65, 2.43, sx * 1.45, 1.96, 0.015, m.stucco, { solid: false });
    kit.collide(sx * 1.45, 0.95, 0.56, 0.56, 3.8);

    // Red firehouse lantern sconces flanking the portal
    kit.box(0.1, 0.12, 0.24, sx * 1.45, 2.55, 1.32, m.darkMetal, { solid: false });
    kit.sphere(0.13, sx * 1.45, 2.4, 1.42, m.neonRed, { segs: 10, solid: false });
  }

  kit.arch(2.45, 1.15, 0.34, 0.62, 0, 2.85, 0.91, m.stuccoTrim, { solid: false });
  kit.box(5.1, 0.24, 3.17, 0, 4.1, 0.385, m.stucco, { solid: false });

  // Historical landmark plaque & 1 warm civic portal light
  kit.sign('HISTORIC CITY HALL • 1938', '226 F ST. • ENGINE CO. NO. 1', 4.8, 0.9, 0, 4.1, 2.0, {
    bg: '#2B1810',
    fg: '#F7D277',
    subColor: '#F5E6D3',
    border: '#C98A32',
    emissive: true,
  });
  kit.light(0xffaa55, 2.2, 16, 0, 3.25, 1.65);

  // =========================================================================
  // 3. 1938 SPANISH MISSION REVIVAL HOSE-DRYING TOWER & ARCHED BELFRY
  //    Rising against lz = 0.8 (ly = 0 .. 11.8), square plan at lx = -3.65
  // =========================================================================
  const tx = -3.65;
  const tz = 1.15;

  kit.box(1.56, 0.42, 3.09, tx, 0.35, 0.345, m.brick, { solid: false });
  kit.box(1.36, 7.2, 2.99, tx, 4.16, 0.295, m.stucco, { solid: false });
  kit.collide(tx, tz, 1.56, 1.48, 11.8);

  // Vertical hose-drying shaft louver window & belfry belt-course ledge
  kit.box(0.68, 2.2, 0.08, tx, 6.1, tz + 0.66, m.windowWarm, { solid: false });
  kit.box(1.5, 0.2, 3.06, tx, 7.86, 0.33, m.stuccoTrim, { solid: false });

  // Four belfry corner piers (rear piers & back extended to lz = -1.2) & four Mission arched openings
  for (const dx of [-0.52, 0.52]) {
    kit.box(0.26, 1.8, 0.26, tx + dx, 8.86, tz + 0.48, m.stucco, { solid: false });
    kit.box(0.26, 1.8, 2.0, tx + dx, 8.86, -0.2, m.stucco, { solid: false });
  }
  kit.box(1.3, 1.8, 1.74, tx, 8.86, -0.33, m.stucco, { solid: false });
  kit.arch(0.84, 0.62, 0.18, 0.2, tx, 8.95, tz + 0.48, m.stuccoTrim, { solid: false });
  kit.arch(0.84, 0.62, 0.18, 0.2, tx, 8.95, tz - 0.48, m.stuccoTrim, { solid: false });
  kit.arch(0.76, 0.62, 0.18, 0.2, tx - 0.52, 8.95, tz, m.stuccoTrim, {
    ry: Math.PI / 2,
    solid: false,
  });
  kit.arch(0.76, 0.62, 0.18, 0.2, tx + 0.52, 8.95, tz, m.stuccoTrim, {
    ry: Math.PI / 2,
    solid: false,
  });

  // Belfry cornice, rear roof ridge, terracotta hipped pyramid cap & brass finial (tops at ly = 11.80)
  kit.box(1.54, 0.24, 3.08, tx, 9.88, 0.34, m.stuccoTrim, { solid: false });
  kit.box(1.36, 0.32, 1.74, tx, 10.16, -0.33, m.terracotta, { solid: false });
  kit.cone(1.04, 1.62, tx, 10.81, tz, m.terracotta, {
    segs: 4,
    ry: Math.PI / 4,
    solid: false,
  });
  kit.sphere(0.11, tx, 11.69, tz, m.goldMetal, { segs: 10, solid: false });

  // =========================================================================
  // 4. FREESTANDING BRICK MEMORIAL BELL CRADLE & SWINGING 1938 BRASS BELL
  //    Centered at lx = 3.45, lz = 1.62 (lx [2.76..4.14], lz [1.29..1.95])
  // =========================================================================
  const bx = BELL_PIVOT.x;
  const by = BELL_PIVOT.y;
  const bz = BELL_PIVOT.z;

  kit.box(1.38, 0.36, 0.66, bx, 0.32, bz, m.brick, { solid: true });
  kit.box(1.46, 0.08, 0.74, bx, 0.54, bz, m.stuccoTrim, { solid: false });
  kit.collide(bx, bz, 1.38, 0.66, 2.7);

  for (const sx of [-1, 1]) {
    kit.box(0.3, 1.64, 0.42, bx + sx * 0.48, 1.4, bz, m.warmBrick, { solid: true });
  }
  kit.arch(0.96, 0.36, 0.12, 0.28, bx, 2.18, bz, m.stuccoTrim, { solid: false });
  kit.box(1.42, 0.16, 0.54, bx, 2.6, bz, m.terracotta, { solid: false });
  kit.cyl(0.035, 0.035, 0.92, bx, by, bz, m.darkMetal, {
    rz: Math.PI / 2,
    segs: 10,
    solid: false,
  });

  /** @type {Array<{ handle: import('./types.js').MeshHandle, dy: number }>} */
  const bellParts = [
    {
      dy: -0.05,
      handle: kit.box(0.22, 0.1, 0.14, bx, by - 0.05, bz, m.darkMetal, {
        dynamic: true,
        solid: false,
      }),
    },
    {
      dy: -0.21,
      handle: kit.cone(0.22, 0.3, bx, by - 0.21, bz, m.goldMetal, {
        segs: 16,
        dynamic: true,
        solid: false,
      }),
    },
    {
      dy: -0.35,
      handle: kit.cyl(0.21, 0.25, 0.07, bx, by - 0.35, bz, m.gold, {
        segs: 16,
        dynamic: true,
        solid: false,
      }),
    },
  ];
  const clapper = kit.sphere(0.055, bx, by - 0.4, bz, m.bronze, {
    segs: 10,
    dynamic: true,
    solid: false,
  });

  // =========================================================================
  // 5. INTERACTION & BELL ANIMATION
  // =========================================================================
  kit.interact({
    id: 'OLD_CITY_HALL_BELL',
    lx: 0,
    lz: 4.1,
    radius: 3.6,
    holdDurationMs: 0,
    effect: 'BELL',
    label: 'Press E: Ring the 1938 Davis Firehouse & City Hall Brass Bell',
    title: '🚒 1938 FIREHOUSE BELL!',
    subtitle: '226 F St. • Historic Davis City Hall & Engine Co. No. 1',
    toast: '🔔 Clang-clang! The 1938 Historic Davis City Hall & Firehouse brass bell rings across Downtown!',
    tone: 'gold',
  });

  kit.animate((s) => {
    const boost = s.activeBoost || 0;
    const bellAmp = 0.07 + 0.48 * boost;
    const bellFreq = 2.3 + 4.3 * boost;
    const theta = bellAmp * Math.sin(s.time * bellFreq);

    for (const part of bellParts) {
      part.handle.setPos(bx, by + part.dy * Math.cos(theta), bz + part.dy * Math.sin(theta));
      part.handle.setRot(theta, 0, 0);
    }

    const clapperTheta = theta * 1.25 + 0.14 * Math.sin(s.time * 7.4);
    const clapperDy = -0.4;
    clapper.setPos(
      bx,
      by + clapperDy * Math.cos(clapperTheta),
      bz + clapperDy * Math.sin(clapperTheta),
    );
    clapper.setRot(clapperTheta, 0, 0);
  });
}
