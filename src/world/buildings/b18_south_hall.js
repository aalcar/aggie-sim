/**
 * South Hall (1912 Historic Quad Pavilion) — Architectural Module B18.
 *
 * Built in early 1912 as part of the UC Berkeley University Farm expansion (designed
 * by Harold Louis Cunningham and Matthew V. Politeo) and converted in 1961 to house
 * student advising and support services along East Quad. Adds the symmetrical brick
 * plinth steps, twin-columned classical entry portico, arched fanlight transom over
 * paneled oak double doors, heritage lantern post, and Campus Advising & Aggie
 * Sticker Kiosk with a kinetic spinning golden Mustang emblem.
 *
 * Pure BuildingKit module — zero `'three'` imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B18_SOUTH_HALL',
  slug: 'b18_south_hall',
  name: 'South Hall (1912 Historic Quad Pavilion)',
  district: 'CENTRAL_CAMPUS',
  campusId: 209,
  origin: Object.freeze({ x: 109.66, z: 67.95, yaw: -1.351 }),
  detailRadius: 240,
  architecturalStyle: '1912 University Farm Classical Veranda Revival',
  references: Object.freeze([
    'https://localwiki.org/davis/South_Hall',
    'https://campusmap.ucdavis.edu/',
  ]),
});

/**
 * Builds South Hall's 1912 Classical Veranda Revival Quad entrance portico,
 * brick plinth steps, arched fanlight doorway, and Aggie Sticker Kiosk.
 *
 * All solid structures and colliders stay strictly within:
 *   lx in [-3.4 .. 3.4], lz in [0.1 .. 2.4]
 *
 * @param {import('./types.js').BuildingKit} kit
 */
export function build(kit) {
  const m = kit.mats;
  const nonSolid = { solid: false };

  // ---------------------------------------------------------------------------
  // 1. Symmetrical Quad-facing brick plinth & porch steps (walkable, non-solid)
  // ---------------------------------------------------------------------------
  kit.box(6.5, 0.12, 2.16, 0, 0.06, 1.25, m.brick, nonSolid);
  kit.box(5.0, 0.12, 1.76, 0, 0.18, 1.05, m.warmBrick, nonSolid);
  kit.box(4.2, 0.12, 1.36, 0, 0.30, 0.85, m.sandstone, nonSolid);

  for (const sx of [-1, 1]) {
    kit.box(0.34, 0.36, 0.72, sx * 2.15, 0.30, 1.88, m.brick, { solid: true });
    kit.collide(sx * 2.15, 1.88, 0.34, 0.72, 0.50);
  }

  // ---------------------------------------------------------------------------
  // 2. Paneled oak double doors & arched fanlight transom (lz in [0.13 .. 0.35])
  // ---------------------------------------------------------------------------
  for (const sx of [-1, 1]) {
    kit.box(0.46, 3.20, 0.22, sx * 1.48, 1.96, 0.24, m.stucco, { solid: true });
    kit.box(1.00, 2.32, 0.10, sx * 0.52, 1.52, 0.20, m.wood, { solid: true });
    kit.box(0.56, 0.82, 0.04, sx * 0.52, 2.02, 0.25, m.windowWarm, nonSolid);
    kit.box(0.05, 0.26, 0.06, sx * 0.14, 1.38, 0.28, m.goldMetal, nonSolid);
  }
  kit.box(2.50, 0.14, 0.20, 0, 2.75, 0.24, m.wood, nonSolid);
  kit.box(1.96, 0.56, 0.08, 0, 3.10, 0.18, m.windowWarm, nonSolid);
  kit.arch(2.26, 0.72, 0.16, 0.22, 0, 2.82, 0.24, m.white, nonSolid);
  kit.box(0.16, 0.22, 0.24, 0, 3.48, 0.25, m.goldMetal, nonSolid);
  kit.box(0.04, 0.56, 0.04, 0, 3.10, 0.23, m.white, nonSolid);
  kit.collide(0, 0.24, 3.40, 0.24, 3.60);

  // ---------------------------------------------------------------------------
  // 3. White twin-columned classical entry portico, capitals & entablature cornice
  // ---------------------------------------------------------------------------
  for (const sx of [-1, 1]) {
    const cx = sx * 2.05;
    kit.box(0.52, 0.16, 0.52, cx, 0.32, 1.92, m.white, { solid: true });
    kit.cyl(0.16, 0.19, 2.86, cx, 1.93, 1.92, m.white, { segs: 16, solid: true });
    kit.cyl(0.24, 0.16, 0.14, cx, 3.43, 1.92, m.white, { segs: 16, solid: false });
    kit.box(0.54, 0.10, 0.54, cx, 3.55, 1.92, m.stuccoTrim, nonSolid);
    kit.collide(cx, 1.92, 0.52, 0.52, 3.65);
  }

  kit.box(4.80, 0.16, 1.94, 0, 3.64, 1.12, m.white, nonSolid);
  kit.box(4.74, 0.64, 1.94, 0, 3.96, 1.12, m.stucco, nonSolid);
  kit.box(5.04, 0.12, 2.10, 0, 4.34, 1.20, m.white, nonSolid);
  kit.box(5.20, 0.10, 2.18, 0, 4.45, 1.24, m.terracotta, nonSolid);
  kit.gable(4.70, 0.85, 0.22, 0, 4.50, 2.04, m.white, nonSolid);

  // Bronze & navy heritage pavilion signboard
  kit.sign(
    'SOUTH HALL • EST. 1912',
    'EAST QUAD HERITAGE PAVILION',
    4.4,
    0.85,
    0,
    3.85,
    2.15,
    {
      bg: '#022851',
      fg: '#ffbf00',
      subColor: '#f5ead6',
      border: '#8c6239',
      emissive: true,
    },
  );

  // Warm veranda soffit light illuminating the 1912 doorway and steps
  kit.light(0xffd79a, 1.5, 14, 0, 3.35, 1.45);

  // ---------------------------------------------------------------------------
  // 4. Campus Advising & Aggie Sticker Kiosk (east side of steps)
  // ---------------------------------------------------------------------------
  const kx = 2.85;
  const kz = 1.75;
  kit.box(0.76, 0.14, 0.66, kx, 0.19, kz, m.concreteDark, { solid: true });
  kit.box(0.64, 1.18, 0.52, kx, 0.85, kz, m.navy, { solid: true });
  kit.box(0.48, 0.64, 0.04, kx, 0.98, 2.02, m.windowWarm, nonSolid);
  kit.box(0.68, 0.06, 0.16, kx, 0.60, 2.05, m.goldMetal, nonSolid);
  kit.box(0.76, 0.10, 0.62, kx, 1.49, kz, m.bronze, nonSolid);
  kit.cyl(0.04, 0.06, 0.24, kx, 1.66, kz, m.goldMetal, { segs: 10, solid: false });
  kit.collide(kx, kz, 0.78, 0.68, 2.35);

  // Dynamic spinning golden Mustang emblem topper
  const emblemRing = kit.ring(0.20, 0.26, kx, 2.06, kz, m.goldMetal, {
    dynamic: true,
    solid: false,
    segs: 20,
  });
  const emblemCore = kit.box(0.22, 0.22, 0.05, kx, 2.06, kz, m.neonGold, {
    rz: Math.PI / 4,
    dynamic: true,
    solid: false,
  });
  const emblemCrest = kit.box(0.11, 0.18, 0.07, kx, 2.06, kz, m.navy, {
    dynamic: true,
    solid: false,
  });

  // ---------------------------------------------------------------------------
  // 5. Heritage Quad lantern post (west side of steps for classical symmetry)
  // ---------------------------------------------------------------------------
  const lxPost = -2.85;
  kit.box(0.68, 0.34, 0.68, lxPost, 0.29, kz, m.sandstone, { solid: true });
  kit.cyl(0.05, 0.07, 1.50, lxPost, 1.21, kz, m.darkMetal, { segs: 10, solid: false });
  kit.sphere(0.18, lxPost, 2.08, kz, m.windowWarm, { segs: 12, solid: false });
  kit.cone(0.14, 0.16, lxPost, 2.28, kz, m.goldMetal, { segs: 10, solid: false });
  kit.collide(lxPost, kz, 0.70, 0.70, 2.35);

  // ---------------------------------------------------------------------------
  // 6. Interaction & animation
  // ---------------------------------------------------------------------------
  kit.interact({
    id: 'SOUTH_HALL_KIOSK',
    lx: 0,
    lz: 4.2,
    radius: 3.8,
    holdDurationMs: 0,
    effect: 'SHOWCASE',
    label: 'Press E: Grab Free Aggie Finals Care-Pack & Quad Map',
    title: '⭐ AGGIE PRIDE CARE-PACK!',
    subtitle: '1912 South Hall Veranda • East Quad Heritage Row',
    toast: '⭐ Picked up a fresh Aggie Mustang laptop sticker & cold brew voucher on South Hall’s 1912 porch!',
    tone: 'gold',
  });

  let spinPhase = 0;
  kit.animate((s) => {
    const dt = Math.min(s.dt || 0, 0.1);
    const boost = 1 + (s.activeBoost || 0) * 3.5;
    spinPhase += dt * boost * 1.4;
    emblemRing.setRot(0, spinPhase, 0);
    emblemCore.setRot(0, spinPhase, Math.PI / 4);
    emblemCrest.setRot(0, spinPhase, 0);
  });
}
