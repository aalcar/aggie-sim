/**
 * B37: Lake Spafford Waterfront Gazebo & Viewing Deck (UC Davis Arboretum).
 * Octagonal cedar boardwalk overlook facing West across Lake Spafford, with
 * 8 turned redwood perimeter columns, stepped hipped cedar-and-copper cupola roof,
 * brass bird-watching telescope, Arboretum plant taxonomy signage, and an animated
 * rising lake fountain plume & expanding water ripple rings out on Lake Spafford.
 *
 * Pure BuildingKit module — zero runtime imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B37_LAKE_SPAFFORD_GAZEBO',
  slug: 'b37_lake_spafford_gazebo',
  name: 'Lake Spafford Waterfront Gazebo & Viewing Deck',
  district: 'ARBORETUM',
  campusId: null,
  origin: Object.freeze({ x: 165.00, z: 472.00, yaw: -1.5708 }),
  detailRadius: 175,
  architecturalStyle: 'Redwood Octagonal Waterfront Pavilion & Boardwalk Overlook',
  references: Object.freeze([
    'https://arboretum.ucdavis.edu/',
    'https://arboretum.ucdavis.edu/gardens-and-collections',
  ]),
});

/** @param {import('./types.js').BuildingKit} kit */
export function build(kit) {
  const m = kit.mats;
  const noSolid = { solid: false };

  const cx = 0;
  const cz = 0.55;
  const deckR = 2.65;
  const colR = 2.28;
  const octRy = Math.PI / 8;

  // =========================================================================
  // 1. OCTAGONAL CEDAR BOARDWALK DECK & SHORELINE OVERLOOK PILINGS
  //    Deck spans lx in [-2.45 .. 2.45], lz in [-1.95 .. 3.00]
  // =========================================================================

  // 1-4. Main cedar octagonal deck, inlaid plank rosette & center bronze compass medallion
  kit.cyl(deckR, deckR, 0.16, cx, 0.08, cz, m.wood, { ...noSolid, segs: 8, ry: octRy });
  kit.cyl(2.10, 2.10, 0.02, cx, 0.165, cz, m.woodLight, { ...noSolid, segs: 8, ry: octRy });
  kit.cyl(0.42, 0.42, 0.025, cx, 0.178, cz, m.bronze, { ...noSolid, segs: 16 });
  kit.ring(0.24, 0.34, cx, 0.193, cz, m.goldMetal, { ...noSolid, rx: -Math.PI / 2, segs: 16 });

  // 5-7. East Arboretum lawn boardwalk entry apron & flanking cedar sleepers
  kit.box(2.00, 0.12, 0.72, cx, 0.06, -1.64, m.woodLight, noSolid);
  for (const sx of [-1, 1]) {
    kit.box(0.14, 0.18, 0.76, sx * 0.96, 0.09, -1.64, m.espresso, noSolid);
  }

  // 8-10. Timber overhang pilings & under-deck cross-beam facing Lake Spafford (+Z)
  kit.cyl(0.13, 0.15, 1.35, -1.15, -0.58, 2.55, m.espresso, { ...noSolid, segs: 10 });
  kit.cyl(0.13, 0.15, 1.35, 1.15, -0.58, 2.55, m.espresso, { ...noSolid, segs: 10 });
  kit.box(3.10, 0.14, 0.18, cx, -0.06, 2.38, m.wood, noSolid);

  // =========================================================================
  // 2. 8 TURNED REDWOOD PERIMETER COLUMNS, RAILS & CEDAR OVERLOOK BENCHES
  //    Compact colliders ONLY on the 8 perimeter posts inside lx [-4.5..4.5], lz [-1.8..3.2]
  // =========================================================================

  // 11-26. 8 turned redwood columns & dark-timber base plinths around octagon perimeter
  for (let i = 0; i < 8; i++) {
    const a = (i + 0.5) * (Math.PI / 4);
    const px = cx + Math.sin(a) * colR;
    const pz = cz + Math.cos(a) * colR;
    kit.box(0.32, 0.22, 0.32, px, 0.25, pz, m.espresso, { ...noSolid, ry: a });
    kit.cyl(0.105, 0.13, 2.48, px, 1.56, pz, m.terracotta, { ...noSolid, segs: 12 });
    kit.collide(px, pz, 0.32, 0.32, 3.1, { circleRadius: 0.16 });
  }

  // 27-40. Cedar balustrade top & mid rails on 7 bays (leaving East entry bay i=3->4 open)
  const railApothem = colR * Math.cos(Math.PI / 8);
  const railSpan = 2 * colR * Math.sin(Math.PI / 8) - 0.14;
  for (let i = 0; i < 8; i++) {
    if (i === 3) continue; // Open east lawn entrance at lz ~ -1.55
    const midA = (i + 1) * (Math.PI / 4);
    const rx = cx + Math.sin(midA) * railApothem;
    const rz = cz + Math.cos(midA) * railApothem;
    kit.box(railSpan, 0.08, 0.12, rx, 1.02, rz, m.woodLight, { ...noSolid, ry: midA });
    kit.box(railSpan, 0.07, 0.09, rx, 0.58, rz, m.wood, { ...noSolid, ry: midA });
  }

  // 41-42. Built-in cedar viewing benches along NW (i=6) & SW (i=0) lake-facing bays
  for (const bayIdx of [0, 6]) {
    const midA = (bayIdx + 1) * (Math.PI / 4);
    const br = railApothem - 0.34;
    const bx = cx + Math.sin(midA) * br;
    const bz = cz + Math.cos(midA) * br;
    kit.box(1.36, 0.10, 0.42, bx, 0.46, bz, m.woodLight, { ...noSolid, ry: midA });
  }

  // =========================================================================
  // 3. STEPPED HIPPED CEDAR-AND-COPPER OCTAGONAL ROOF, CUPOLA & FINIAL
  // =========================================================================

  // 43-55. Eave fascia, soffit, lower hipped cedar roof, warm clerestory cupola, copper cap & finial
  kit.cyl(2.62, 2.70, 0.22, cx, 2.86, cz, m.espresso, { ...noSolid, segs: 8, ry: octRy });
  kit.cyl(2.48, 2.56, 0.08, cx, 2.74, cz, m.woodLight, { ...noSolid, segs: 8, ry: octRy });
  kit.cone(2.88, 1.15, cx, 3.52, cz, m.wood, { ...noSolid, segs: 8, ry: octRy });
  kit.cyl(1.14, 1.20, 0.38, cx, 4.06, cz, m.woodLight, { ...noSolid, segs: 8, ry: octRy });
  kit.cyl(1.06, 1.06, 0.22, cx, 4.06, cz, m.windowWarm, { ...noSolid, segs: 8, ry: octRy });
  kit.cyl(1.38, 1.40, 0.07, cx, 4.25, cz, m.teal, { ...noSolid, segs: 8, ry: octRy });
  kit.cone(1.36, 0.94, cx, 4.72, cz, m.copper, { ...noSolid, segs: 8, ry: octRy });
  kit.cyl(0.15, 0.22, 0.14, cx, 5.18, cz, m.bronze, { ...noSolid, segs: 10 });
  kit.sphere(0.10, cx, 5.36, cz, m.goldMetal, { ...noSolid, segs: 10 });
  kit.cone(0.08, 0.56, cx, 5.62, cz, m.goldMetal, { ...noSolid, segs: 10 });

  // Hanging craftsman ceiling lantern at gazebo center
  kit.cyl(0.02, 0.02, 0.24, cx, 2.78, cz, m.darkMetal, { ...noSolid, segs: 8 });
  kit.cone(0.20, 0.10, cx, 2.66, cz, m.darkMetal, { ...noSolid, segs: 8 });
  kit.cyl(0.13, 0.16, 0.22, cx, 2.52, cz, m.windowWarm, { ...noSolid, segs: 8 });

  // =========================================================================
  // 4. BRASS BIRD-WATCHING TELESCOPE MOUNTED AT WEST OVERLOOK RAIL
  // =========================================================================

  // 56-60. Cast-iron mount, brass swivel yoke, barrel, flared hood & glass lens aimed over Lake Spafford
  const tx = 0.58;
  const tz = cz + railApothem - 0.04;
  kit.cyl(0.055, 0.08, 0.34, tx, 1.21, tz, m.darkMetal, { ...noSolid, segs: 10 });
  kit.box(0.12, 0.12, 0.12, tx, 1.42, tz, m.bronze, noSolid);
  kit.cyl(0.052, 0.040, 0.52, tx + 0.02, 1.48, tz + 0.08, m.goldMetal, {
    ...noSolid,
    rx: Math.PI / 2 - 0.10,
    ry: 0.18,
    segs: 12,
  });
  kit.cyl(0.068, 0.052, 0.14, tx + 0.07, 1.45, tz + 0.35, m.bronze, {
    ...noSolid,
    rx: Math.PI / 2 - 0.10,
    ry: 0.18,
    segs: 12,
  });
  kit.cyl(0.058, 0.058, 0.02, tx + 0.08, 1.44, tz + 0.41, m.glass, {
    ...noSolid,
    rx: Math.PI / 2 - 0.10,
    ry: 0.18,
    segs: 12,
  });

  // =========================================================================
  // 5. TRAILSIDE ARBORETUM PLANT TAXONOMY SIGNAGE
  // =========================================================================

  // 61-64. Twin timber posts, cedar cap beam, botanical badge & Arboretum interpretive plaque
  const sxSign = 2.48;
  const szSign = -1.24;
  const signRy = -0.36;
  kit.cyl(0.048, 0.058, 1.32, sxSign - 0.36, 0.66, szSign - 0.13, m.espresso, { ...noSolid, segs: 8 });
  kit.cyl(0.048, 0.058, 1.32, sxSign + 0.36, 0.66, szSign + 0.13, m.espresso, { ...noSolid, segs: 8 });
  kit.box(0.96, 0.07, 0.10, sxSign, 1.54, szSign, m.wood, { ...noSolid, ry: signRy });
  kit.box(0.26, 0.18, 0.04, sxSign, 0.86, szSign, m.canopyGreen, { ...noSolid, ry: signRy });
  kit.sign('LAKE SPAFFORD', 'UC DAVIS ARBORETUM & PUBLIC GARDEN', 0.88, 0.48, sxSign, 1.24, szSign, {
    ry: signRy,
    bg: '#163626',
    fg: '#f5d26b',
    subColor: '#e6f0e8',
    border: '#8cb369',
    emissive: false,
    doubleSide: true,
  });

  // =========================================================================
  // 6. ANIMATED LAKE SPAFFORD WATER FOUNTAIN PLUME & EXPANDING RINGS (lx: 0, lz: 14)
  //    Lake Spafford water surface sits at WATER_SURFACE_Y = -1.6 relative to shore ground
  // =========================================================================

  const fx = 0;
  const fz = 14;
  const waterY = -1.6;

  // 65-66. Floating aerator collar & central bronze nozzle
  kit.cyl(0.46, 0.52, 0.14, fx, waterY, fz, m.darkMetal, { ...noSolid, segs: 14 });
  kit.cyl(0.08, 0.14, 0.24, fx, waterY + 0.12, fz, m.bronze, { ...noSolid, segs: 10 });

  // 67-71. Rising animated water plume, mist veil, frothy crown & 2 expanding water rings
  const plumeCore = kit.cyl(0.11, 0.22, 2.20, fx, waterY + 1.22, fz, m.water, {
    ...noSolid,
    dynamic: true,
    segs: 12,
  });
  const plumeMist = kit.cyl(0.32, 0.15, 1.45, fx, waterY + 0.84, fz, m.water, {
    ...noSolid,
    dynamic: true,
    segs: 12,
  });
  const plumeCrown = kit.sphere(0.28, fx, waterY + 2.38, fz, m.white, {
    ...noSolid,
    dynamic: true,
    segs: 10,
  });
  const waterRingInner = kit.ring(0.55, 0.82, fx, waterY + 0.04, fz, m.water, {
    ...noSolid,
    dynamic: true,
    rx: -Math.PI / 2,
    segs: 24,
  });
  const waterRingOuter = kit.ring(0.88, 1.14, fx, waterY + 0.03, fz, m.water, {
    ...noSolid,
    dynamic: true,
    rx: -Math.PI / 2,
    segs: 24,
  });

  // 72-74. 3 arcing fountain spray droplets
  /** @type {import('./types.js').MeshHandle[]} */
  const sprayDrops = [0, 1, 2].map((i) => {
    const a = (i * Math.PI * 2) / 3;
    return kit.sphere(0.09, fx + Math.cos(a) * 0.45, waterY + 1.6, fz + Math.sin(a) * 0.45, m.white, {
      ...noSolid,
      dynamic: true,
      segs: 8,
    });
  });

  // =========================================================================
  // 7. WARM LANTERN LIGHTING & WISHING-COIN INTERACTION
  // =========================================================================

  kit.light(0xffd28a, 1.6, 16, cx, 2.45, cz);

  kit.interact({
    id: 'LAKE_SPAFFORD_COIN',
    lx: -2.2,
    ly: 0,
    lz: -2.8,
    radius: 3.4,
    holdDurationMs: 0,
    cooldownMs: 5000,
    label: 'Press E · Toss Wishing Coin at Lake Spafford',
    effect: 'CHIME',
    title: 'Lake Spafford Reflection',
    subtitle: 'UC Davis Arboretum • Putah Creek Riparian Basin',
    toast: 'Plink! Ripples dance across Lake Spafford as mallards swim by!',
    tone: 'cyan',
  });

  // =========================================================================
  // 8. ANIMATION: RISING FOUNTAIN PLUME, SPRAY ARCS & EXPANDING WATER RINGS
  // =========================================================================

  kit.animate((s) => {
    const t = s.time;
    const boost = Math.max(0, Number(s.activeBoost) || 0);

    const jetPulse = (1 + 0.14 * Math.sin(t * 3.4)) * (1 + 0.65 * boost);
    const jetWidth = 1 + 0.10 * Math.cos(t * 4.6) + 0.22 * boost;
    const plumeH = 2.20 * jetPulse;

    plumeCore.setScale(jetWidth, jetPulse, jetWidth);
    plumeCore.setPos(fx, waterY + 0.12 + plumeH * 0.5, fz);

    const mistPulse = (0.94 + 0.16 * Math.sin(t * 2.8 + 0.9)) * (1 + 0.45 * boost);
    plumeMist.setScale(1 + 0.14 * Math.sin(t * 3.1) + 0.25 * boost, mistPulse, 1 + 0.14 * Math.cos(t * 3.1) + 0.25 * boost);
    plumeMist.setPos(fx, waterY + 0.12 + 0.725 * mistPulse, fz);

    const crownS = (0.92 + 0.18 * Math.sin(t * 5.2)) * (1 + 0.35 * boost);
    plumeCrown.setScale(crownS, crownS * 0.85, crownS);
    plumeCrown.setPos(fx, waterY + 0.14 + plumeH, fz);

    // Expanding concentric ripple rings across Lake Spafford surface
    const rPhase1 = (t * (0.45 + 0.35 * boost)) % 1;
    const rScale1 = 0.75 + rPhase1 * (1.85 + 0.65 * boost);
    waterRingInner.setScale(rScale1, rScale1, 1);
    waterRingInner.setRot(-Math.PI / 2, 0, t * 0.25);

    const rPhase2 = (t * (0.45 + 0.35 * boost) + 0.5) % 1;
    const rScale2 = 0.75 + rPhase2 * (2.15 + 0.75 * boost);
    waterRingOuter.setScale(rScale2, rScale2, 1);
    waterRingOuter.setRot(-Math.PI / 2, 0, -t * 0.2);

    // 3 arcing spray droplets spiraling outward from the crown
    for (let i = 0; i < sprayDrops.length; i++) {
      const p = (t * (0.85 + 0.65 * boost) + i / sprayDrops.length) % 1;
      const a = t * (0.9 + 1.1 * boost) + (i * Math.PI * 2) / sprayDrops.length;
      const arcR = 0.14 + p * (0.78 + 0.28 * boost);
      const arcY = waterY + 0.22 + plumeH * (1 - p * p) + Math.sin(p * Math.PI) * 0.42;
      const ds = Math.max(0.35, 1.05 - p * 0.6);
      sprayDrops[i].setPos(fx + Math.cos(a) * arcR, arcY, fz + Math.sin(a) * arcR);
      sprayDrops[i].setScale(ds, ds, ds);
    }
  });
}
