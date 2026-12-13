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
  origin: Object.freeze({ x: 109.66, z: 67.95, yaw: -1.3511 }),
  detailRadius: 240,
  architecturalStyle: '1912 University Farm Classical Veranda Revival',
  references: Object.freeze([
    'https://localwiki.org/davis/South_Hall',
    'https://campusmap.ucdavis.edu/',
  ]),
});

/**
 * Builds South Hall's 1912 Classical Veranda Revival Quad entrance portico,
 * brick plinth steps, arched fanlight doorway, upper Quad facade articulation,
 * heritage lantern, and Aggie Sticker Kiosk.
 *
 * All front colliders stay strictly within lx in [-3.4 .. 3.4], lz in [0.08 .. 2.3],
 * while all non-solid architectural returns socket back to lz = -1.2m.
 *
 * @param {import('./types.js').BuildingKit} kit
 */
export function build(kit) {
  const m = kit.mats;
  const nonSolid = { solid: false };

  // ---------------------------------------------------------------------------
  // 1. Symmetrical Quad-facing brick plinth & porch steps (socketed to lz = -1.2m)
  // ---------------------------------------------------------------------------
  kit.box(6.5, 0.12, 3.53, 0, 0.06, 0.565, m.brick, nonSolid);
  kit.box(5.0, 0.12, 3.13, 0, 0.18, 0.365, m.warmBrick, nonSolid);
  kit.box(4.2, 0.12, 2.73, 0, 0.30, 0.165, m.sandstone, nonSolid);

  for (const sx of [-1, 1]) {
    kit.box(0.34, 0.36, 0.72, sx * 2.15, 0.30, 1.88, m.brick, { solid: true });
    kit.box(0.38, 0.06, 0.76, sx * 2.15, 0.51, 1.88, m.sandstone, nonSolid);
    kit.collide(sx * 2.15, 1.88, 0.34, 0.72, 0.54);
  }

  // ---------------------------------------------------------------------------
  // 2. Socketed entry wall bay, corner piers, sidelights, oak doors & fanlight
  // ---------------------------------------------------------------------------
  // Continuous backing wall & corner return piers socketed 1.2m into South Hall
  kit.box(5.30, 3.30, 1.36, 0, 1.98, -0.52, m.brick, nonSolid);
  kit.box(3.40, 3.24, 1.38, 0, 1.98, -0.51, m.stucco, nonSolid);

  for (const sx of [-1, 1]) {
    // Inner classical door pilasters (front collider + socketed return to lz = -1.2m)
    kit.box(0.46, 3.20, 0.22, sx * 1.48, 1.96, 0.24, m.stucco, { solid: true });
    kit.box(0.46, 3.24, 1.35, sx * 1.48, 1.98, -0.525, m.stucco, nonSolid);
    kit.box(0.54, 0.24, 1.60, sx * 1.48, 0.48, -0.40, m.white, nonSolid);
    kit.box(0.54, 0.18, 1.60, sx * 1.48, 3.48, -0.40, m.white, nonSolid);

    // Outer framing brick corner piers & white capitals (socketed to lz = -1.2m)
    kit.box(0.56, 3.26, 0.32, sx * 2.52, 1.97, 0.24, m.brick, { solid: true, collideH: 3.6 });
    kit.box(0.56, 3.26, 1.30, sx * 2.52, 1.97, -0.55, m.brick, nonSolid);
    kit.box(0.64, 0.26, 1.64, sx * 2.52, 0.49, -0.38, m.sandstone, nonSolid);
    kit.box(0.64, 0.20, 1.64, sx * 2.52, 3.50, -0.38, m.white, nonSolid);

    // Flanking heritage sidelight windows between door & corner piers
    kit.box(0.52, 1.72, 0.08, sx * 1.98, 2.02, 0.19, m.windowWarm, nonSolid);
    kit.box(0.58, 0.10, 0.20, sx * 1.98, 1.12, 0.20, m.sandstone, nonSolid);
    kit.box(0.58, 0.12, 0.20, sx * 1.98, 2.94, 0.20, m.white, nonSolid);
    kit.box(0.05, 1.72, 0.10, sx * 1.98, 2.02, 0.21, m.white, nonSolid);

    // Paneled oak double doors & brass hardware
    kit.box(1.00, 2.32, 0.10, sx * 0.52, 1.52, 0.20, m.wood, { solid: true });
    kit.box(0.56, 0.82, 0.04, sx * 0.52, 2.02, 0.25, m.windowWarm, nonSolid);
    kit.box(0.05, 0.26, 0.06, sx * 0.14, 1.38, 0.28, m.goldMetal, nonSolid);
  }

  kit.box(2.50, 0.14, 1.44, 0, 2.75, -0.48, m.wood, nonSolid);
  kit.box(2.50, 0.14, 0.20, 0, 2.75, 0.24, m.wood, nonSolid);
  kit.box(1.96, 0.56, 0.08, 0, 3.10, 0.18, m.windowWarm, nonSolid);
  kit.arch(2.26, 0.72, 0.16, 1.55, 0, 2.82, -0.425, m.white, nonSolid);
  kit.box(0.16, 0.22, 0.24, 0, 3.48, 0.25, m.goldMetal, nonSolid);
  kit.box(0.04, 0.56, 0.04, 0, 3.10, 0.23, m.white, nonSolid);
  kit.collide(0, 0.24, 3.40, 0.24, 3.60);

  // ---------------------------------------------------------------------------
  // 3. White twin-columned classical entry portico, capitals & socketed pediment
  // ---------------------------------------------------------------------------
  for (const sx of [-1, 1]) {
    const cx = sx * 2.05;
    kit.box(0.52, 0.16, 0.52, cx, 0.32, 1.92, m.white, { solid: true });
    kit.cyl(0.16, 0.19, 2.86, cx, 1.93, 1.92, m.white, { segs: 16, solid: true });
    kit.cyl(0.24, 0.16, 0.14, cx, 3.43, 1.92, m.white, { segs: 16, solid: false });
    kit.box(0.54, 0.10, 0.54, cx, 3.55, 1.92, m.stuccoTrim, nonSolid);
    kit.collide(cx, 1.92, 0.52, 0.52, 3.65);
  }

  // Entablature, cornice, terracotta deck & solid full-depth pediment socketed to lz = -1.2m
  kit.box(4.80, 0.16, 3.29, 0, 3.64, 0.445, m.white, nonSolid);
  kit.box(4.74, 0.64, 3.29, 0, 3.96, 0.445, m.stucco, nonSolid);
  kit.box(5.04, 0.12, 3.45, 0, 4.34, 0.525, m.white, nonSolid);
  kit.box(5.20, 0.10, 3.53, 0, 4.45, 0.565, m.terracotta, nonSolid);
  kit.gable(4.70, 0.85, 3.35, 0, 4.50, 0.475, m.white, nonSolid);
  kit.gable(4.10, 0.68, 0.10, 0, 4.56, 2.13, m.stuccoTrim, nonSolid);

  // Sloped terracotta gable roof wings & dentil fascia blocks (360° solid finish)
  for (const sx of [-1, 1]) {
    kit.box(2.58, 0.08, 3.46, sx * 1.24, 4.92, 0.53, m.terracotta, {
      rz: -sx * 0.345,
      solid: false,
    });
    kit.box(0.14, 0.08, 3.44, sx * 2.48, 4.26, 0.52, m.white, nonSolid);
  }
  for (const dx of [-1.8, -0.9, 0, 0.9, 1.8]) {
    kit.box(0.18, 0.08, 0.12, dx, 4.27, 2.24, m.white, nonSolid);
  }
  kit.box(0.16, 0.12, 3.52, 0, 5.36, 0.56, m.terracotta, nonSolid);

  // Bronze & navy heritage pavilion signboard (backed flush into frieze)
  kit.box(4.48, 0.90, 0.10, 0, 3.85, 2.10, m.bronze, nonSolid);
  kit.sign(
    'SOUTH HALL • EST. 1912',
    'EAST QUAD HERITAGE PAVILION',
    4.4,
    0.85,
    0,
    3.85,
    2.17,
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
  // 4. Upper-story Quad brick bays, windows & roof cornice (ly = 5.4..11.6m, socketed to -1.2m)
  // ---------------------------------------------------------------------------
  kit.box(6.80, 0.20, 1.48, 0, 5.52, -0.46, m.sandstone, nonSolid);
  kit.box(6.70, 5.60, 1.34, 0, 8.38, -0.53, m.brick, nonSolid);
  kit.box(6.80, 0.18, 1.48, 0, 8.18, -0.46, m.sandstone, nonSolid);

  for (const sx of [-1, 1]) {
    kit.box(0.54, 10.90, 1.48, sx * 3.06, 5.75, -0.46, m.brick, nonSolid);
    kit.box(0.62, 0.24, 1.56, sx * 3.06, 0.42, -0.42, m.sandstone, nonSolid);
    kit.box(0.62, 0.22, 1.56, sx * 3.06, 11.12, -0.42, m.white, nonSolid);
  }

  for (const wy of [6.85, 9.55]) {
    for (const wx of [-1.72, 0, 1.72]) {
      kit.box(0.96, 1.56, 0.10, wx, wy, 0.13, m.windowWarm, nonSolid);
      kit.box(1.12, 0.12, 1.44, wx, wy - 0.82, -0.48, m.sandstone, nonSolid);
      kit.box(1.14, 0.16, 1.44, wx, wy + 0.84, -0.48, m.white, nonSolid);
      kit.box(0.05, 1.56, 0.08, wx, wy, 0.16, m.white, nonSolid);
      kit.box(0.96, 0.05, 0.08, wx, wy + 0.14, 0.16, m.white, nonSolid);
    }
  }

  // Top entablature & terracotta coping aligned to South Hall h = 11.6m
  kit.box(7.04, 0.26, 1.58, 0, 11.28, -0.41, m.white, nonSolid);
  kit.box(7.16, 0.18, 1.66, 0, 11.50, -0.37, m.sandstone, nonSolid);
  kit.box(7.24, 0.10, 1.72, 0, 11.63, -0.34, m.terracotta, nonSolid);

  // ---------------------------------------------------------------------------
  // 5. Campus Advising & Aggie Sticker Kiosk (east side of steps)
  // ---------------------------------------------------------------------------
  const kx = 2.85;
  const kz = 1.75;
  kit.box(0.76, 0.14, 0.66, kx, 0.19, kz, m.concreteDark, { solid: true });
  kit.box(0.64, 1.18, 0.52, kx, 0.85, kz, m.navy, { solid: true });
  kit.box(0.48, 0.64, 0.04, kx, 0.98, 2.02, m.windowWarm, nonSolid);
  kit.box(0.48, 0.64, 0.04, kx, 0.98, 1.48, m.windowWarm, nonSolid);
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
  // 6. Heritage Quad lantern post (west side of steps for classical symmetry)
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
