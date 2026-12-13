/**
 * Architect 10 — G St. Wunderpub Biergarten & Copper Tap Hall (`B10_WUNDERPUB`).
 *
 * Adds the Bavarian taproom interior (8-spout copper draught-tap tower,
 * iron-hooped oak beer barrels, dark-timber hammerbeam trusses, festoon bulbs)
 * with strictly `solid: false` interior props so the heist path stays clear,
 * plus the exterior north-alley Pretzel & Root-Beer Cask Stand with interactive
 * Biergarten toast bell & rotating windmill/stein emblem.
 */

import { STORE_PLACEMENTS } from '../storefronts.js';

export const META = Object.freeze({
  id: 'B10_WUNDERPUB',
  slug: 'b10_wunderpub',
  name: 'G St. Wunderpub Biergarten & Copper Tap Hall',
  district: 'DOWNTOWN_DAVIS',
  campusId: null,
  origin: STORE_PLACEMENTS.WUNDERPUB,
  detailRadius: 240,
  architecturalStyle: 'Davis Bavarian Biergarten & Two-Story Stucco Pub',
  references: Object.freeze([
    'https://localwiki.org/davis/G_Street',
    'https://www.davis-central.com/redbrick',
    'https://www.comingsandgoings.news/p/g-street-transformation-will-begin',
    'https://www.comingsandgoings.news/p/frustrations-rise-over-g-street-patios',
  ]),
});

/**
 * Place a non-solid oak beer barrel banded with `darkMetal` hoops and a copper spigot.
 * @param {import('./types.js').BuildingKit} kit
 * @param {number} lx
 * @param {number} ly
 * @param {number} lz
 * @param {boolean} horizontal
 */
function buildOakBarrel(kit, lx, ly, lz, horizontal) {
  const m = kit.mats;
  const noSolid = { solid: false };

  if (horizontal) {
    // Timber chock cradle under horizontal cask
    for (const dx of [-0.22, 0.22]) {
      kit.box(0.10, 0.14, 0.56, lx + dx, ly + 0.07, lz, m.espresso, noSolid);
    }
    const cy = ly + 0.36;
    // Barrel stave cylinder along X
    kit.cyl(0.25, 0.25, 0.70, lx, cy, lz, m.wood, { rz: Math.PI / 2, segs: 14, solid: false });
    kit.cyl(0.275, 0.275, 0.38, lx, cy, lz, m.woodLight, { rz: Math.PI / 2, segs: 14, solid: false });
    // Dark-metal iron hoops
    for (const hx of [-0.28, -0.14, 0.14, 0.28]) {
      const hoopR = Math.abs(hx) < 0.2 ? 0.282 : 0.262;
      kit.cyl(hoopR, hoopR, 0.036, lx + hx, cy, lz, m.darkMetal, {
        rz: Math.PI / 2,
        segs: 14,
        solid: false,
      });
    }
    // End heads & copper spigot facing -X
    kit.cyl(0.23, 0.23, 0.02, lx - 0.355, cy, lz, m.espresso, {
      rz: Math.PI / 2,
      segs: 12,
      solid: false,
    });
    kit.cyl(0.018, 0.014, 0.10, lx - 0.40, cy - 0.06, lz, m.copper, {
      rz: Math.PI / 2,
      segs: 8,
      solid: false,
    });
    kit.cyl(0.014, 0.014, 0.05, lx - 0.44, cy - 0.02, lz, m.goldMetal, { segs: 8, solid: false });
    return;
  }

  // Upright oak barrel
  const cy = ly + 0.39;
  kit.cyl(0.26, 0.25, 0.78, lx, cy, lz, m.wood, { segs: 14, solid: false });
  kit.cyl(0.29, 0.28, 0.42, lx, cy, lz, m.woodLight, { segs: 14, solid: false });
  kit.cyl(0.24, 0.24, 0.02, lx, ly + 0.785, lz, m.espresso, { segs: 12, solid: false });
  for (const hy of [-0.30, -0.14, 0.14, 0.30]) {
    const hoopR = Math.abs(hy) < 0.2 ? 0.298 : 0.272;
    kit.cyl(hoopR, hoopR, 0.038, lx, cy + hy, lz, m.darkMetal, { segs: 14, solid: false });
  }
  // Brass bung tap facing -X
  kit.cyl(0.016, 0.014, 0.09, lx - 0.31, cy + 0.08, lz, m.copper, {
    rz: Math.PI / 2,
    segs: 8,
    solid: false,
  });
}

/**
 * Build the gleaming 8-spout copper draught-tap tower at `lx = 3.8, lz = 0` (`solid: false`).
 * @param {import('./types.js').BuildingKit} kit
 */
function buildTapTower(kit) {
  const m = kit.mats;
  const noSolid = { solid: false };
  const tx = 3.8;

  // Timber & copper draught-tap island pedestal (floor top is at ly = 0.12)
  kit.box(0.62, 0.90, 2.26, tx, 0.57, 0, m.espresso, noSolid);
  kit.box(0.66, 0.12, 2.30, tx, 0.18, 0, m.wood, noSolid);
  // Decorative front wainscot panels
  for (const pz of [-0.72, 0, 0.72]) {
    kit.box(0.04, 0.62, 0.56, tx - 0.32, 0.58, pz, m.woodLight, noSolid);
    kit.box(0.02, 0.46, 0.42, tx - 0.34, 0.58, pz, m.pubGreen, noSolid);
  }
  // Copper countertop & recessed drip grate
  kit.box(0.70, 0.07, 2.38, tx, 1.055, 0, m.copper, noSolid);
  kit.box(0.20, 0.03, 2.02, tx - 0.21, 1.105, 0, m.darkMetal, noSolid);

  // Twin vertical copper risers + gold collars + domed finials
  for (const rz of [-0.96, 0.96]) {
    kit.cyl(0.095, 0.105, 0.06, tx, 1.12, rz, m.goldMetal, { segs: 12, solid: false });
    kit.cyl(0.062, 0.072, 0.58, tx, 1.43, rz, m.copper, { segs: 12, solid: false });
    kit.cyl(0.082, 0.082, 0.04, tx, 1.66, rz, m.goldMetal, { segs: 12, solid: false });
    kit.sphere(0.08, tx, 1.77, rz, m.copper, { segs: 12, solid: false });
  }

  // Horizontal copper manifold bridge & glowing crest medallion
  kit.cyl(0.056, 0.056, 2.04, tx, 1.66, 0, m.copper, {
    rx: Math.PI / 2,
    segs: 12,
    solid: false,
  });
  kit.box(0.09, 0.19, 0.38, tx - 0.02, 1.78, 0, m.goldMetal, noSolid);
  kit.box(0.03, 0.13, 0.30, tx - 0.07, 1.78, 0, m.neonGold, noSolid);

  // 8 gleaming copper draught spouts with alternating pubGreen & gold tap handles
  for (let i = 0; i < 8; i++) {
    const sz = -0.84 + i * 0.24;
    const handleMat = i % 2 === 0 ? m.pubGreen : m.gold;
    const capMat = i % 2 === 0 ? m.gold : m.pubGreen;

    // Horizontal spout body + angled pour nozzle
    kit.cyl(0.022, 0.018, 0.16, tx - 0.09, 1.58, sz, m.copper, {
      rz: Math.PI / 2,
      segs: 10,
      solid: false,
    });
    kit.cyl(0.013, 0.009, 0.085, tx - 0.165, 1.535, sz, m.goldMetal, {
      segs: 8,
      solid: false,
    });
    // Tap collar & tall lever handle
    kit.cyl(0.024, 0.024, 0.04, tx - 0.04, 1.68, sz, m.goldMetal, { segs: 8, solid: false });
    kit.cyl(0.017, 0.012, 0.22, tx - 0.055, 1.79, sz, handleMat, {
      rz: 0.12,
      segs: 8,
      solid: false,
    });
    kit.sphere(0.024, tx - 0.07, 1.90, sz, capMat, { segs: 8, solid: false });
  }

  // Frothy Biergarten pint glasses waiting on the counter
  for (const gz of [-0.62, 0.22, 0.78]) {
    kit.cyl(0.044, 0.036, 0.15, tx - 0.20, 1.195, gz, m.glass, { segs: 10, solid: false });
    kit.cyl(0.041, 0.035, 0.10, tx - 0.20, 1.17, gz, m.ochre, { segs: 10, solid: false });
    kit.cyl(0.042, 0.042, 0.03, tx - 0.20, 1.245, gz, m.white, { segs: 10, solid: false });
  }
}

/**
 * Build Bavarian dark-timber ceiling hammerbeam trusses (`ly = 3.55`) and glowing festoon bulbs.
 * Kept strictly within `lx in [3.2 .. 5.5], lz in [-2.8 .. 2.8], ly in [0 .. 3.8]` (`solid: false`).
 * @param {import('./types.js').BuildingKit} kit
 */
function buildTrussesAndFestoons(kit) {
  const m = kit.mats;
  const noSolid = { solid: false };

  // Longitudinal timber purlins & ridge beam
  kit.box(2.10, 0.14, 0.18, 4.35, 3.71, 0, m.espresso, noSolid);
  for (const pz of [-1.45, 1.45]) {
    kit.box(2.10, 0.12, 0.14, 4.35, 3.66, pz, m.espresso, noSolid);
  }

  // Three transverse hammerbeam trusses
  for (const tx of [3.45, 4.35, 5.25]) {
    kit.box(0.16, 0.18, 5.44, tx, 3.55, 0, m.espresso, noSolid);
    kit.box(0.18, 0.20, 0.22, tx, 3.55, 0, m.darkMetal, noSolid);
    kit.box(0.15, 0.22, 0.16, tx, 3.67, 0, m.espresso, noSolid);

    for (const side of [-1, 1]) {
      kit.box(0.14, 0.34, 0.20, tx, 3.16, side * 2.62, m.wood, noSolid);
      kit.box(0.13, 0.68, 0.13, tx, 3.26, side * 2.30, m.espresso, {
        rx: side * 0.66,
        solid: false,
      });
      kit.box(0.17, 0.16, 0.08, tx, 3.55, side * 1.45, m.darkMetal, noSolid);
    }
  }

  // Two draped Biergarten festoon bulb runs across lz
  for (const fx of [3.90, 4.80]) {
    const bulbCount = 9;
    for (let i = 0; i < bulbCount; i++) {
      const t = (i / (bulbCount - 1)) * 2 - 1; // -1 .. +1
      const bz = t * 2.35;
      const sag = 0.28 * (1 - t * t);
      const by = 3.46 - sag;
      kit.cyl(0.018, 0.018, 0.04, fx, by + 0.05, bz, m.darkMetal, { segs: 6, solid: false });
      kit.sphere(0.048, fx, by, bz, m.neonGold, { segs: 8, solid: false });

      if (i < bulbCount - 1) {
        const tNext = ((i + 1) / (bulbCount - 1)) * 2 - 1;
        const bzNext = tNext * 2.35;
        const byNext = 3.46 - 0.28 * (1 - tNext * tNext);
        const dz = bzNext - bz;
        const dy = byNext - by;
        const len = Math.hypot(dz, dy);
        kit.box(0.018, 0.018, len, fx, (by + byNext) / 2 + 0.07, (bz + bzNext) / 2, m.darkMetal, {
          rx: -Math.atan2(dy, dz),
          solid: false,
        });
      }
    }
  }
}

/**
 * Build the exterior north-alley Pretzel & Root-Beer Cask Stand (`lx in [-2.6 .. -0.8], lz in [-6.8 .. -6.1]`).
 * @param {import('./types.js').BuildingKit} kit
 */
function buildExteriorStand(kit) {
  const m = kit.mats;
  const noSolid = { solid: false };

  // Low timber duckboard mat under the stand (non-solid)
  kit.box(1.72, 0.04, 0.64, -1.70, 0.02, -6.45, m.espresso, noSolid);

  // Oak barrel podium — ONLY tight solid collider around (-1.7, -6.45)
  kit.cyl(0.33, 0.31, 0.94, -1.70, 0.49, -6.45, m.wood, {
    segs: 16,
    solid: true,
    collideH: 1.05,
  });
  // Decorative belly staves, dark-metal iron hoops, and serving top (non-solid)
  kit.cyl(0.355, 0.355, 0.44, -1.70, 0.50, -6.45, m.woodLight, { segs: 16, solid: false });
  for (const hy of [0.16, 0.36, 0.64, 0.84]) {
    const r = hy > 0.25 && hy < 0.75 ? 0.362 : 0.338;
    kit.cyl(r, r, 0.036, -1.70, hy, -6.45, m.darkMetal, { segs: 16, solid: false });
  }
  kit.cyl(0.41, 0.39, 0.055, -1.70, 0.985, -6.45, m.woodLight, { segs: 16, solid: false });
  kit.cyl(0.42, 0.42, 0.028, -1.70, 0.985, -6.45, m.copper, { segs: 16, solid: false });

  // Root-beer cask spigot & frothy stein on the west side of the podium
  kit.cyl(0.022, 0.018, 0.13, -2.07, 0.68, -6.45, m.copper, {
    rz: Math.PI / 2,
    segs: 8,
    solid: false,
  });
  kit.cyl(0.015, 0.012, 0.09, -2.12, 0.74, -6.45, m.pubGreen, { segs: 8, solid: false });
  // Frothy root-beer stein resting on top of the podium
  kit.cyl(0.065, 0.058, 0.16, -1.80, 1.09, -6.42, m.glass, { segs: 10, solid: false });
  kit.cyl(0.058, 0.052, 0.12, -1.80, 1.075, -6.42, m.espresso, { segs: 10, solid: false });
  kit.cyl(0.062, 0.062, 0.035, -1.80, 1.155, -6.42, m.white, { segs: 10, solid: false });

  // Bavarian pretzel warming rack at lx in [-1.32 .. -0.84], lz in [-6.73 .. -6.17]
  const rx = -1.08;
  const rz = -6.45;
  kit.box(0.46, 0.86, 0.54, rx, 0.47, rz, m.wood, noSolid);
  kit.box(0.48, 0.08, 0.56, rx, 0.92, rz, m.copper, noSolid);
  // Corner glass-case uprights & warm glowing interior tray
  for (const dx of [-0.20, 0.20]) {
    for (const dz of [-0.24, 0.24]) {
      kit.box(0.04, 0.62, 0.04, rx + dx, 1.27, rz + dz, m.darkMetal, noSolid);
    }
  }
  kit.box(0.38, 0.03, 0.46, rx, 0.97, rz, m.ember, noSolid);
  kit.box(0.42, 0.56, 0.50, rx, 1.26, rz, m.glass, noSolid);
  kit.box(0.48, 0.08, 0.56, rx, 1.59, rz, m.copper, noSolid);
  // Brass pretzel hanging bars & golden salted pretzels inside the warming case
  for (const py of [1.16, 1.38]) {
    kit.cyl(0.012, 0.012, 0.36, rx, py, rz, m.goldMetal, { rz: Math.PI / 2, segs: 8, solid: false });
    for (const px of [-0.11, 0, 0.11]) {
      kit.ring(0.035, 0.056, rx + px, py - 0.055, rz, m.ochre, { segs: 12, solid: false });
      kit.sphere(0.012, rx + px + 0.02, py - 0.04, rz - 0.02, m.white, { segs: 6, solid: false });
    }
  }

  // Timber Biergarten gantry posts, crossbeam & pitched Bavarian shingle canopy
  kit.box(0.14, 2.34, 0.14, -2.38, 1.21, -6.45, m.espresso, noSolid);
  kit.box(0.10, 0.78, 0.10, -1.08, 1.98, -6.45, m.espresso, noSolid);
  kit.box(1.52, 0.14, 0.18, -1.72, 2.34, -6.45, m.espresso, noSolid);
  kit.gable(1.60, 0.34, 0.56, -1.72, 2.41, -6.45, m.terracotta, noSolid);
  kit.box(1.62, 0.05, 0.58, -1.72, 2.40, -6.45, m.pubGreen, noSolid);

  // Two verified Biergarten signage plaques
  kit.box(1.42, 0.38, 0.04, -1.72, 2.46, -6.62, m.espresso, noSolid);
  kit.sign('G ST. WUNDERPUB', 'BIERGARTEN & PRETZEL HALL', 1.38, 0.34, -1.72, 2.46, -6.66, {
    ry: Math.PI,
    bg: '#091E1A',
    fg: '#FFBF00',
    subColor: '#FFF3D6',
    border: '#30D158',
    emissive: true,
  });

  kit.box(0.04, 0.34, 0.60, -2.42, 1.54, -6.45, m.espresso, noSolid);
  kit.sign('PRETZELS & ROOT BEER', '228 G ST. • RING FOR TOAST', 0.56, 0.30, -2.46, 1.54, -6.45, {
    ry: -Math.PI / 2,
    bg: '#1B1208',
    fg: '#FFBF00',
    subColor: '#FFE8B8',
    border: '#D48A3B',
    emissive: true,
  });

  // Dynamic rotating wooden Biergarten windmill / stein emblem on the north-west post
  const hubX = -2.38;
  const hubY = 2.66;
  const hubZ = -6.68;
  kit.cyl(0.045, 0.045, 0.12, hubX, hubY, hubZ + 0.04, m.darkMetal, {
    rx: Math.PI / 2,
    segs: 10,
    solid: false,
  });
  const bladeA = kit.box(0.54, 0.085, 0.028, hubX, hubY, hubZ, m.woodLight, {
    dynamic: true,
    solid: false,
  });
  const bladeB = kit.box(0.085, 0.54, 0.028, hubX, hubY, hubZ, m.woodLight, {
    dynamic: true,
    solid: false,
  });
  const emblemStein = kit.box(0.18, 0.18, 0.036, hubX, hubY, hubZ - 0.006, m.pubGreen, {
    dynamic: true,
    solid: false,
  });
  kit.sphere(0.042, hubX, hubY, hubZ - 0.032, m.goldMetal, { segs: 10, solid: false });

  // Dynamic swinging brass toast bell hung from the gantry crossbeam
  const bellX = -1.68;
  const bellPivotY = 2.27;
  const bellZ = -6.45;
  kit.box(0.06, 0.10, 0.06, bellX, bellPivotY, bellZ, m.darkMetal, noSolid);
  const bellCrown = kit.cone(0.11, 0.18, bellX, bellPivotY - 0.14, bellZ, m.goldMetal, {
    segs: 14,
    dynamic: true,
    solid: false,
  });
  const bellLip = kit.cyl(0.122, 0.134, 0.036, bellX, bellPivotY - 0.22, bellZ, m.gold, {
    segs: 14,
    dynamic: true,
    solid: false,
  });
  const bellClapper = kit.sphere(0.032, bellX, bellPivotY - 0.25, bellZ, m.darkMetal, {
    segs: 8,
    dynamic: true,
    solid: false,
  });

  // Hanging lantern globe + single warm amber Biergarten light
  kit.cyl(0.015, 0.015, 0.18, -1.98, 2.20, -6.45, m.darkMetal, { segs: 8, solid: false });
  kit.sphere(0.075, -1.98, 2.08, -6.45, m.neonGold, { segs: 10, solid: false });
  kit.light(0xffb85c, 1.7, 9.0, -1.70, 2.15, -6.45);

  // Animate rotating Biergarten windmill emblem & swinging brass toast bell
  let spinAngle = 0;
  kit.animate((s) => {
    const speed = 1.15 + 4.5 * s.activeBoost;
    spinAngle += speed * s.dt;
    bladeA.setRot(0, 0, spinAngle);
    bladeB.setRot(0, 0, spinAngle);
    emblemStein.setRot(0, 0, spinAngle + Math.PI / 4);

    const swingFreq = 2.4 + 3.2 * s.activeBoost;
    const swingAmp = 0.14 + 0.34 * s.activeBoost;
    const theta = Math.sin(s.time * swingFreq) * swingAmp;
    const sinT = Math.sin(theta);
    const cosT = Math.cos(theta);

    bellCrown.setPos(bellX + sinT * 0.14, bellPivotY - cosT * 0.14, bellZ);
    bellCrown.setRot(0, 0, theta);
    bellLip.setPos(bellX + sinT * 0.22, bellPivotY - cosT * 0.22, bellZ);
    bellLip.setRot(0, 0, theta);
    bellClapper.setPos(bellX + sinT * 0.25, bellPivotY - cosT * 0.25, bellZ);
    bellClapper.setRot(0, 0, theta);
  });
}

/**
 * Populate G St. Wunderpub's Bavarian tap hall interior and north-alley pretzel stand.
 * @param {import('./types.js').BuildingKit} kit
 */
export function build(kit) {
  buildTapTower(kit);

  // Oak beer barrels banded with dark-metal hoops inside lx in [4.5 .. 5.45], lz in [-2.6 .. 2.6]
  buildOakBarrel(kit, 4.78, 0.12, -2.22, false);
  buildOakBarrel(kit, 4.78, 0.12, 2.22, false);
  buildOakBarrel(kit, 5.02, 0.12, -1.42, true);
  buildOakBarrel(kit, 5.02, 0.12, 0, true);
  buildOakBarrel(kit, 5.02, 0.12, 1.42, true);
  buildOakBarrel(kit, 5.04, 0.80, 0, true);

  buildTrussesAndFestoons(kit);
  buildExteriorStand(kit);

  kit.interact({
    id: 'WUNDERPUB_PRETZEL',
    lx: -2.6,
    lz: -6.2,
    radius: 2.8,
    holdDurationMs: 0,
    effect: 'CHIME',
    label: 'Press E: Ring Wunderpub Biergarten Toast Bell & Grab Giant Pretzel',
    title: '🥨 PROST! BIERGARTEN BELL!',
    subtitle: '228 G St. • Bavarian Timber Hall & Patio',
    toast: '🥨 Prost! Warm Bavarian salted pretzel & root-beer toast on G Street!',
    tone: 'gold',
  });
}
