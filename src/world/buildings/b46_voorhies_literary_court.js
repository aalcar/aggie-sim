/**
 * B46: Voorhies Hall English & Literary Fountain Court (UC Davis East Quad).
 * Spanish-Revival cream-stucco arched loggia with terracotta barrel-tile coping,
 * warm lit vestibule glazing, a tiered octagonal Spanish-tile fountain with animated
 * water ripples and spray finial, a carved bronze open-book Poet's Lectern, and a
 * glass-front Little Free Library stocked with colorful books.
 *
 * Pure BuildingKit module — zero `'three'` imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B46_VOORHIES_LITERARY_COURT',
  slug: 'b46_voorhies_literary_court',
  name: 'Voorhies Hall English & Literary Fountain Court',
  district: 'EAST_QUAD',
  campusId: 385,
  origin: Object.freeze({ x: 192.45, z: 84.99, yaw: -1.3534 }),
  detailRadius: 160,
  architecturalStyle: 'Spanish-Revival Stucco Loggia & Courtyard Fountain',
  references: Object.freeze([
    'https://english.ucdavis.edu/',
    'https://complit.ucdavis.edu/',
  ]),
});

/** @param {import('./types.js').BuildingKit} kit */
export function build(kit) {
  const m = kit.mats;
  const noSolid = { solid: false };

  // =========================================================================
  // 1. COURTYARD TERRACE & SPANISH-REVIVAL STUCCO LOGGIA
  //    All colliders strictly inside lx in [-5.2..5.2], lz in [0.1..2.2]
  // =========================================================================

  // 1-2. Sandstone courtyard apron (socketed to lz = -1.30) & inlaid terracotta tile literary runner
  kit.box(10.2, 0.08, 3.49, 0, 0.04, 0.445, m.sandstone, noSolid);
  kit.box(4.80, 0.02, 1.98, 0, 0.085, 1.09, m.terracotta, noSolid);

  // 3-8. Recessed cream-stucco back wall, trim plinth, soffit, cornice frieze & terracotta roof (all socketed to lz = -1.30)
  kit.box(9.80, 4.40, 1.78, 0, 2.24, -0.41, m.stucco, noSolid);
  kit.box(9.92, 0.38, 1.84, 0, 0.23, -0.38, m.stuccoTrim, noSolid);
  kit.box(9.60, 0.08, 2.66, 0, 4.20, 0.03, m.stucco, noSolid);
  kit.box(10.12, 0.36, 2.72, 0, 4.42, 0.06, m.stuccoTrim, noSolid);
  kit.box(10.30, 0.22, 1.56, 0, 4.70, 0.78, m.terracotta, { ...noSolid, rx: 0.14 });
  kit.box(10.30, 0.26, 1.50, 0, 4.78, -0.55, m.terracotta, noSolid);
  kit.box(10.34, 0.16, 1.56, 0, 4.88, -0.52, m.terracotta, noSolid);
  kit.collide(0, 0.36, 9.80, 0.44, 4.50);

  // 9-14. Terracotta barrel-tile roof ribs along the Spanish-Revival eave & rear return
  for (const ribX of [-4.2, -2.5, -0.85, 0.85, 2.5, 4.2]) {
    kit.box(0.16, 0.12, 1.52, ribX, 4.76, 0.78, m.warmBrick, { ...noSolid, rx: 0.14 });
    kit.box(0.16, 0.10, 1.48, ribX, 4.97, -0.56, m.warmBrick, noSolid);
  }

  // 15-20. Warm lit vestibule glazing bays & bronze transom mullions
  for (const bayX of [-3.10, 0, 3.10]) {
    kit.box(1.95, 2.65, 0.08, bayX, 1.80, 0.50, m.windowWarm, noSolid);
    kit.box(1.98, 0.08, 0.12, bayX, 2.25, 0.51, m.bronze, noSolid);
  }

  // 21-34. Four cream-stucco colonnade piers with trim bases, impost capitals & socketed overhead tie beams
  for (const px of [-4.65, -1.55, 1.55, 4.65]) {
    kit.box(0.44, 3.70, 0.44, px, 1.89, 1.24, m.stucco, noSolid);
    kit.box(0.54, 0.28, 0.54, px, 0.18, 1.24, m.stuccoTrim, noSolid);
    kit.box(0.56, 0.18, 0.56, px, 3.68, 1.24, m.stuccoTrim, noSolid);
    kit.collide(px, 1.24, 0.54, 0.54, 3.80);
    // Overhead transverse loggia tie beam & trim impost extending back to lz = -1.30
    kit.box(0.44, 0.68, 2.68, px, 3.94, 0.04, m.stucco, noSolid);
    kit.box(0.54, 0.16, 2.68, px, 3.68, 0.04, m.stuccoTrim, noSolid);
  }

  // Flanking Spanish-Revival side wing walls (socketed to lz = -1.30; front colliders only)
  for (const sx of [-1, 1]) {
    const wx = sx * 4.65;
    kit.box(0.44, 4.30, 2.68, wx, 2.19, 0.04, m.stucco, noSolid);
    kit.box(0.54, 0.28, 2.74, wx, 0.18, 0.04, m.stuccoTrim, noSolid);
    kit.collide(wx, 0.70, 0.50, 1.12, 4.30);
  }

  // 32-34. Three Spanish-Revival semicircular arches spanning the loggia bays
  for (const ax of [-3.10, 0, 3.10]) {
    kit.arch(2.90, 1.48, 0.44, 0.42, ax, 2.86, 1.24, m.stucco, noSolid);
  }

  // 35-36. Central parapet signboard & Voorhies Hall architectural sign
  kit.box(4.90, 0.86, 0.24, 0, 4.46, 1.38, m.stuccoTrim, noSolid);
  kit.sign('VOORHIES HALL', 'ENGLISH & COMPARATIVE LITERATURE', 4.5, 0.72, 0, 4.46, 1.52, {
    bg: '#2c1e16',
    fg: '#f4c542',
    subColor: '#f5efe6',
    border: '#a34d34',
    emissive: true,
  });

  // =========================================================================
  // 2. TIERED OCTAGONAL SPANISH-TILE FOUNTAIN (ANIMATED WATER & FINIAL)
  // =========================================================================

  const fx = 0;
  const fz = 1.56;

  // 37-44. Octagonal terracotta basin, stucco coping, teal tile floor, water & bronze spout
  kit.cyl(0.60, 0.62, 0.42, fx, 0.29, fz, m.terracotta, { ...noSolid, segs: 8 });
  kit.cyl(0.64, 0.64, 0.08, fx, 0.52, fz, m.stuccoTrim, { ...noSolid, segs: 8 });
  kit.cyl(0.54, 0.54, 0.04, fx, 0.24, fz, m.teal, { ...noSolid, segs: 8 });
  kit.cyl(0.52, 0.52, 0.10, fx, 0.43, fz, m.water, { ...noSolid, segs: 8 });
  kit.cyl(0.16, 0.22, 0.76, fx, 0.66, fz, m.stuccoTrim, { ...noSolid, segs: 8 });
  kit.cyl(0.36, 0.14, 0.18, fx, 1.06, fz, m.terracotta, { ...noSolid, segs: 8 });
  kit.cyl(0.30, 0.30, 0.05, fx, 1.14, fz, m.water, { ...noSolid, segs: 8 });
  kit.cyl(0.055, 0.09, 0.34, fx, 1.30, fz, m.bronze, { ...noSolid, segs: 8 });
  kit.collide(fx, fz, 1.24, 1.20, 1.50);

  // 45-48. Animated horizontal water ripple rings & rising fountain finial spray
  const innerRipple = kit.ring(0.18, 0.28, fx, 0.495, fz, m.water, {
    ...noSolid,
    rx: -Math.PI / 2,
    segs: 16,
    dynamic: true,
  });
  const outerRipple = kit.ring(0.32, 0.42, fx, 0.496, fz, m.water, {
    ...noSolid,
    rx: -Math.PI / 2,
    segs: 16,
    dynamic: true,
  });
  const sprayPlume = kit.cone(0.10, 0.40, fx, 1.64, fz, m.water, {
    ...noSolid,
    segs: 10,
    dynamic: true,
  });
  const crownDroplet = kit.sphere(0.07, fx, 1.88, fz, m.water, {
    ...noSolid,
    segs: 10,
    dynamic: true,
  });

  // =========================================================================
  // 3. CARVED BRONZE OPEN-BOOK POET'S LECTERN
  // =========================================================================

  const lxPos = -2.25;
  const lzPos = 1.72;

  // 49-54. Sandstone plinth, fluted bronze column, slanted cradle & open-book pages
  kit.box(0.68, 0.14, 0.58, lxPos, 0.15, lzPos, m.sandstone, noSolid);
  kit.cyl(0.12, 0.16, 0.86, lxPos, 0.65, lzPos, m.bronze, { ...noSolid, segs: 10 });
  kit.box(0.64, 0.06, 0.44, lxPos, 1.10, lzPos, m.bronze, { ...noSolid, rx: 0.36 });
  kit.box(0.26, 0.04, 0.34, lxPos - 0.13, 1.15, lzPos, m.white, {
    ...noSolid,
    rx: 0.36,
    rz: -0.14,
  });
  kit.box(0.26, 0.04, 0.34, lxPos + 0.13, 1.15, lzPos, m.white, {
    ...noSolid,
    rx: 0.36,
    rz: 0.14,
  });
  kit.box(0.05, 0.045, 0.38, lxPos, 1.14, lzPos, m.goldMetal, { ...noSolid, rx: 0.36 });
  kit.collide(lxPos, lzPos, 0.68, 0.58, 1.30);

  // =========================================================================
  // 4. LITTLE FREE LIBRARY GLASS-FRONT CABINET WITH COLORFUL BOOKS
  // =========================================================================

  const bxPos = 2.25;
  const bzPos = 1.72;

  // 55-59. Timber post, wooden cabinet body, glass front door, shelf & terracotta gable roof
  kit.box(0.14, 0.96, 0.14, bxPos, 0.56, bzPos, m.espresso, noSolid);
  kit.box(0.72, 0.78, 0.42, bxPos, 1.42, bzPos - 0.04, m.wood, noSolid);
  kit.box(0.62, 0.66, 0.04, bxPos, 1.42, bzPos + 0.18, m.glass, noSolid);
  kit.box(0.64, 0.04, 0.34, bxPos, 1.40, bzPos - 0.02, m.woodLight, noSolid);
  kit.gable(0.84, 0.26, 0.50, bxPos, 1.81, bzPos - 0.02, m.terracotta, noSolid);
  kit.collide(bxPos, bzPos, 0.74, 0.52, 1.95);

  // 60-66. Six colorful books on two shelves & brass cabinet latch
  kit.box(0.08, 0.24, 0.22, bxPos - 0.23, 1.54, bzPos, m.hotRed, noSolid);
  kit.box(0.07, 0.26, 0.22, bxPos - 0.14, 1.55, bzPos, m.navy, noSolid);
  kit.box(0.08, 0.22, 0.22, bxPos - 0.04, 1.53, bzPos, m.gold, { ...noSolid, rz: -0.10 });
  kit.box(0.09, 0.25, 0.22, bxPos + 0.11, 1.55, bzPos, m.teal, noSolid);
  kit.box(0.08, 0.23, 0.22, bxPos - 0.19, 1.22, bzPos, m.ochre, noSolid);
  kit.box(0.08, 0.24, 0.22, bxPos - 0.03, 1.22, bzPos, m.pubGreen, { ...noSolid, rz: 0.12 });
  kit.box(0.03, 0.12, 0.04, bxPos + 0.25, 1.42, bzPos + 0.21, m.goldMetal, noSolid);

  // =========================================================================
  // 5. COURTYARD READING BENCHES & ARCHITECTURAL LIGHTING
  // =========================================================================

  // 67-68. Twin cedar courtyard reading benches flanking the loggia court
  for (const sx of [-1, 1]) {
    kit.box(1.10, 0.42, 0.44, sx * 3.70, 0.29, 1.82, m.woodLight, noSolid);
    kit.collide(sx * 3.70, 1.82, 1.10, 0.44, 0.60);
  }

  // 69-70. Warm architectural loggia & fountain courtyard lights
  kit.light(0xffd28a, 1.35, 15, 0, 3.25, 1.35);
  kit.light(0xffe1a8, 1.05, 12, 0, 2.20, 1.85);

  // =========================================================================
  // 6. INTERACTION & ANIMATED FOUNTAIN RIPPLES / FINIAL SPRAY
  // =========================================================================

  kit.interact({
    id: 'VOORHIES_POET_LECTERN',
    lx: 0,
    ly: 0,
    lz: 3.1,
    radius: 3.2,
    holdDurationMs: 0,
    cooldownMs: 5000,
    label: "Press E · Read Campus Zine at Poet's Lectern",
    effect: 'CHIME',
    title: 'Voorhies Courtyard Reading',
    subtitle: 'UC Davis Creative Writing & Zine Archive',
    toast: 'Picked up a fresh poetry zine from the Voorhies Literary Fountain!',
    tone: 'gold',
  });

  kit.animate((s) => {
    const t = s.time;
    const boost = Math.max(0, Number(s.activeBoost) || 0);

    const p1 = (t * (0.68 + boost * 0.45)) % 1;
    const p2 = (t * (0.68 + boost * 0.45) + 0.5) % 1;

    const r1 = 0.72 + p1 * 0.66;
    const r2 = 0.72 + p2 * 0.56;
    innerRipple.setScale(r1, r1, 1);
    innerRipple.setPos(fx, 0.494 + Math.sin(p1 * Math.PI) * 0.008, fz);

    outerRipple.setScale(r2, r2, 1);
    outerRipple.setPos(fx, 0.495 + Math.sin(p2 * Math.PI) * 0.008, fz);

    const sprayPulse = 0.92 + Math.sin(t * 4.4) * 0.10 + boost * 0.42;
    const plumeWidth = 0.95 + Math.cos(t * 5.2) * 0.08 + boost * 0.16;
    sprayPlume.setScale(plumeWidth, sprayPulse, plumeWidth);
    sprayPlume.setPos(fx, 1.46 + 0.19 * sprayPulse, fz);

    const dropY = 1.72 + 0.28 * sprayPulse + Math.abs(Math.sin(t * 3.6)) * (0.09 + boost * 0.18);
    const dropScale = 0.90 + Math.sin(t * 6.0) * 0.12 + boost * 0.25;
    crownDroplet.setPos(fx, dropY, fz);
    crownDroplet.setScale(dropScale, dropScale, dropScale);
  });
}
