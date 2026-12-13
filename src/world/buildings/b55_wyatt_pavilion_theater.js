/**
 * B55: Wyatt Pavilion Historic 1907 Octagon Theater (UC Davis Arboretum).
 * Celebrates UC Davis's iconic 1907 redwood livestock-judging octagon pavilion
 * converted into an Elizabethan thrust stagehouse: warm redwood board-and-batten
 * porch & stepped veranda, carved timber gable pediment with copper cupola,
 * golden finial & spinning copper weathervane, Georgian multi-pane ticket windows,
 * Comedy & Tragedy medallions, and Arboretum playbill vitrines.
 *
 * Pure BuildingKit module — zero `'three'` imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B55_WYATT_PAVILION_THEATER',
  slug: 'b55_wyatt_pavilion_theater',
  name: 'Wyatt Pavilion Historic 1907 Octagon Theater',
  district: 'ARBORETUM',
  campusId: 242,
  origin: Object.freeze({ x: 233.98, z: 413.70, yaw: -2.0828 }),
  detailRadius: 175,
  architecturalStyle: '1907 Redwood Livestock-Judging Octagon & Elizabethan Stagehouse',
  references: Object.freeze([
    'https://arts.ucdavis.edu/wyatt-pavilion',
    'https://localwiki.org/davis/Wyatt_Pavilion',
  ]),
});

/** @param {import('./types.js').BuildingKit} kit */
export function build(kit) {
  const m = kit.mats;
  const noSolid = { solid: false };

  // =========================================================================
  // 1. STEPPED VERANDA, TERRACOTTA PLINTHS & REDWOOD PORCH DECK
  //    All colliders strictly inside lx in [-5.2 .. 5.2], lz in [0.1 .. 2.2]
  // =========================================================================

  // 1-4. Main redwood veranda deck (socketed to lz = -1.3m), light-timber runner & entry stairs
  kit.box(9.8, 0.24, 3.39, 0, 0.12, 0.395, m.wood, noSolid);
  kit.box(2.70, 0.04, 1.44, 0, 0.25, 1.32, m.woodLight, noSolid);
  kit.box(3.10, 0.12, 0.32, 0, 0.06, 2.02, m.terracotta, noSolid);
  kit.box(2.70, 0.12, 0.28, 0, 0.18, 1.84, m.woodLight, noSolid);

  // 5-9. Terracotta masonry foundation aprons, side return skirts & threshold skirt
  for (const sx of [-1, 1]) {
    kit.box(3.10, 0.32, 0.40, sx * 3.35, 0.16, 1.92, m.terracotta, noSolid);
    kit.box(0.24, 0.32, 3.10, sx * 4.82, 0.16, 0.25, m.terracotta, noSolid);
  }
  kit.box(9.8, 0.38, 2.05, 0, 0.19, -0.275, m.terracotta, noSolid);

  // =========================================================================
  // 2. 1907 OCTAGONAL REDWOOD BOARD-AND-BATTEN FACADE & ROOF EAVES
  // =========================================================================

  // 10-14. Central redwood stagehouse bay & angled octagonal wing facets (socketed to lz = -1.3m)
  kit.box(5.10, 4.30, 2.02, 0, 2.38, -0.29, m.wood, noSolid);
  for (const sx of [-1, 1]) {
    kit.box(2.54, 4.10, 2.30, sx * 3.62, 2.28, -0.46, m.wood, { ...noSolid, ry: sx * 0.21 });
    kit.box(0.14, 4.10, 0.14, sx * 4.82, 2.28, 0.42, m.terracotta, { ...noSolid, ry: sx * 0.21 });
  }

  // 15-18. Vertical redwood board-and-batten pilasters framing the entry & bays
  for (const bx of [-2.42, -1.34, 1.34, 2.42]) {
    kit.box(0.14, 4.12, 0.10, bx, 2.40, 0.73, m.terracotta, noSolid);
  }

  // 19-24. Horizontal wainscot belt course, upper cornice & octagonal wing cornice returns
  kit.box(5.26, 0.14, 2.07, 0, 1.24, -0.265, m.woodLight, noSolid);
  kit.box(5.50, 0.22, 2.14, 0, 4.48, -0.23, m.woodLight, noSolid);
  for (const sx of [-1, 1]) {
    kit.box(2.62, 0.14, 2.34, sx * 3.62, 1.24, -0.45, m.woodLight, { ...noSolid, ry: sx * 0.21 });
    kit.box(2.66, 0.18, 2.38, sx * 3.62, 4.30, -0.43, m.woodLight, { ...noSolid, ry: sx * 0.21 });
  }

  // 25-33. Angled octagon wing terracotta eaves, soffits, porch roof & marquee housing
  for (const sx of [-1, 1]) {
    kit.box(2.74, 0.18, 2.74, sx * 3.62, 4.599, -0.376, m.terracotta, {
      ...noSolid,
      ry: sx * 0.21,
      rx: 0.18,
    });
    kit.box(2.66, 0.10, 2.68, sx * 3.62, 4.48, -0.37, m.woodLight, {
      ...noSolid,
      ry: sx * 0.21,
      rx: 0.18,
    });
    kit.box(0.14, 0.22, 3.42, sx * 4.86, 3.30, 0.39, m.woodLight, { ...noSolid, rx: 0.14 });
  }
  kit.box(9.84, 0.18, 3.42, 0, 3.362, 0.39, m.terracotta, { ...noSolid, rx: 0.14 });
  kit.box(9.64, 0.08, 3.36, 0, 3.255, 0.38, m.woodLight, { ...noSolid, rx: 0.14 });
  kit.box(4.60, 0.88, 0.18, 0, 3.68, 1.92, m.wood, noSolid);
  kit.box(4.44, 0.84, 3.22, 0, 3.68, 0.31, m.wood, noSolid);
  kit.box(4.72, 0.12, 3.36, 0, 4.16, 0.35, m.terracotta, noSolid);

  // 21. Heritage Wyatt Pavilion marquee sign
  kit.sign('WYATT PAVILION', 'BUILT 1907 • ELIZABETHAN STAGEHOUSE', 4.4, 0.78, 0, 3.68, 2.02, {
    bg: '#2b1610',
    fg: '#f4c542',
    subColor: '#f6ebd8',
    border: '#c88b3a',
    emissive: true,
  });

  // Main rear wall collider
  kit.collide(0, 0.44, 9.6, 0.62, 5.2);

  // =========================================================================
  // 3. TIMBER PORCH COLUMNS, VERANDA BALUSTRADES & STAGEHOUSE ENTRY DOORS
  // =========================================================================

  // 21-28 (primitives): Four redwood porch columns, header beams & timber brackets
  for (const px of [-4.55, -1.45, 1.45, 4.55]) {
    kit.box(0.24, 2.84, 0.24, px, 1.66, 1.92, m.wood, noSolid);
    kit.box(0.34, 0.14, 0.34, px, 3.04, 1.92, m.woodLight, noSolid);
    kit.box(0.22, 0.20, 3.22, px, 3.05, 0.31, m.woodLight, noSolid);
    kit.box(0.16, 0.42, 0.42, px, 2.86, 1.70, m.wood, { ...noSolid, rx: 0.78 });
    kit.box(0.18, 0.28, 2.04, px, 2.92, -0.28, m.wood, noSolid);
  }
  for (const bx of [-2.42, -1.34, 1.34, 2.42]) {
    kit.box(0.16, 0.24, 2.16, bx, 4.28, -0.22, m.woodLight, noSolid);
  }
  for (const sx of [-1, 1]) {
    kit.collide(sx * 1.45, 1.92, 0.34, 0.34, 3.1);
  }

  // 29-34. Flanking veranda timber balustrade top/lower rails & side returns
  for (const sx of [-1, 1]) {
    kit.box(2.96, 0.10, 0.12, sx * 3.00, 1.06, 1.92, m.woodLight, noSolid);
    kit.box(2.96, 0.08, 0.10, sx * 3.00, 0.42, 1.92, m.wood, noSolid);
    kit.box(0.10, 0.10, 1.67, sx * 4.55, 1.06, 1.085, m.woodLight, noSolid);
    kit.box(0.10, 0.08, 1.67, sx * 4.55, 0.42, 1.085, m.wood, noSolid);
    kit.collide(sx * 3.45, 1.92, 2.90, 0.36, 1.3);
  }

  // 33-36. Recessed double theater entry doors, arched surround, transom & brass bar
  kit.box(1.92, 2.52, 0.16, 0, 1.50, 0.72, m.espresso, noSolid);
  kit.arch(2.26, 2.95, 0.22, 0.26, 0, 0.24, 0.76, m.woodLight, noSolid);
  kit.box(1.42, 0.92, 0.08, 0, 2.00, 0.78, m.windowWarm, noSolid);
  kit.box(1.48, 0.06, 0.10, 0, 1.24, 0.82, m.goldMetal, noSolid);

  // =========================================================================
  // 4. GLOWING GEORGIAN MULTI-PANE TICKET WINDOWS (LEFT & RIGHT BAYS)
  // =========================================================================

  // 37-44. Twin Georgian multi-pane box-office windows with wood mullions & sills
  for (const sx of [-1, 1]) {
    const wx = sx * 1.90;
    kit.box(0.84, 1.32, 0.08, wx, 2.02, 0.74, m.windowWarm, noSolid);
    kit.box(0.06, 1.36, 0.12, wx, 2.02, 0.76, m.woodLight, noSolid);
    kit.box(0.88, 0.06, 0.12, wx, 2.02, 0.76, m.woodLight, noSolid);
    kit.box(1.02, 0.10, 0.20, wx, 1.32, 0.78, m.woodLight, noSolid);
  }

  // =========================================================================
  // 5. HISTORIC ARBORETUM PLAYBILL VITRINES (LEFT & RIGHT VERANDA)
  // =========================================================================

  // 45-54. Twin illuminated Arboretum playbill vitrines
  for (const sx of [-1, 1]) {
    const vx = sx * 3.45;
    const vz = 1.18;
    kit.box(1.26, 1.62, 0.18, vx, 1.36, vz, m.espresso, noSolid);
    kit.box(1.06, 1.34, 0.08, vx, 1.38, vz + 0.06, m.windowWarm, noSolid);
    kit.box(0.76, 1.02, 0.04, vx, 1.40, vz + 0.10, sx < 0 ? m.hotRed : m.navy, noSolid);
    kit.box(1.16, 1.42, 0.06, vx, 1.38, vz + 0.13, m.glass, noSolid);
    kit.box(1.32, 0.10, 0.22, vx, 2.20, vz + 0.02, m.goldMetal, noSolid);
    kit.collide(vx, vz, 1.36, 0.40, 2.3);
  }

  // =========================================================================
  // 6. ILLUMINATED GOLD COMEDY & TRAGEDY MEDALLION MASKS
  // =========================================================================

  // 55-58. Left Comedy medallion mask
  kit.cyl(0.42, 0.42, 0.08, -2.06, 4.02, 0.82, m.hotRed, { ...noSolid, rx: Math.PI / 2, segs: 16 });
  kit.ring(0.36, 0.46, -2.06, 4.02, 0.88, m.goldMetal, { ...noSolid, segs: 18 });
  kit.sphere(0.23, -2.06, 4.04, 0.88, m.goldMetal, { ...noSolid, sy: 1.20, segs: 12 });
  kit.arch(0.24, 0.14, 0.05, 0.06, -2.06, 3.98, 1.09, m.hotRed, { ...noSolid, rz: Math.PI });

  // 59-62. Right Tragedy medallion mask
  kit.cyl(0.42, 0.42, 0.08, 2.06, 4.02, 0.82, m.hotRed, { ...noSolid, rx: Math.PI / 2, segs: 16 });
  kit.ring(0.36, 0.46, 2.06, 4.02, 0.88, m.goldMetal, { ...noSolid, segs: 18 });
  kit.sphere(0.23, 2.06, 4.04, 0.88, m.goldMetal, { ...noSolid, sy: 1.20, segs: 12 });
  kit.arch(0.24, 0.14, 0.05, 0.06, 2.06, 3.84, 1.09, m.hotRed, noSolid);

  // =========================================================================
  // 7. CARVED TIMBER GABLE PEDIMENT, COPPER CUPOLA & SPINNING WEATHERVANE
  // =========================================================================

  // 63-75. Carved timber gable (socketed to lz = -1.3m), sloped roof eaves, cupola & finial
  const gableSlope = Math.atan2(1.95, 2.80);
  kit.gable(5.60, 1.95, 2.25, 0, 4.58, -0.175, m.wood, noSolid);
  kit.gable(4.30, 1.42, 0.84, 0, 4.66, 0.60, m.woodLight, noSolid);
  for (const sx of [-1, 1]) {
    kit.box(3.72, 0.14, 2.40, sx * 1.44, 5.62, -0.10, m.terracotta, {
      ...noSolid,
      rz: -sx * gableSlope,
    });
    kit.box(3.66, 0.10, 2.36, sx * 1.44, 5.52, -0.12, m.woodLight, {
      ...noSolid,
      rz: -sx * gableSlope,
    });
  }
  kit.box(1.06, 0.46, 2.10, 0, 6.24, -0.25, m.wood, noSolid);
  kit.box(0.42, 0.18, 2.14, 0, 6.52, -0.27, m.copper, noSolid);
  kit.cyl(0.40, 0.40, 0.14, 0, 5.26, 1.00, m.terracotta, { ...noSolid, rx: Math.PI / 2, segs: 8 });
  kit.cyl(0.46, 0.54, 0.62, 0, 6.72, 0.56, m.copper, { ...noSolid, segs: 8 });
  kit.cone(0.56, 0.72, 0, 7.36, 0.56, m.copper, { ...noSolid, segs: 8 });
  kit.sphere(0.14, 0, 7.78, 0.56, m.goldMetal, { ...noSolid, segs: 12 });
  kit.cyl(0.03, 0.04, 0.92, 0, 8.20, 0.56, m.goldMetal, { ...noSolid, segs: 8 });

  // 70-71. Fixed cardinal compass crossbars below weathervane
  kit.box(0.58, 0.035, 0.035, 0, 8.16, 0.56, m.goldMetal, noSolid);
  kit.box(0.035, 0.035, 0.58, 0, 8.16, 0.56, m.goldMetal, noSolid);

  // 72-74. Dynamic slow-spinning copper & gold weathervane assembly
  const vaneArm = kit.box(1.24, 0.06, 0.05, 0, 8.48, 0.56, m.copper, {
    ...noSolid,
    dynamic: true,
  });
  const vaneTail = kit.box(0.36, 0.26, 0.04, -0.44, 8.54, 0.56, m.goldMetal, {
    ...noSolid,
    dynamic: true,
  });
  const vaneArrow = kit.cone(0.11, 0.26, 0.62, 8.48, 0.56, m.copper, {
    ...noSolid,
    rz: -Math.PI / 2,
    dynamic: true,
    segs: 8,
  });

  // Warm veranda & upper pediment architectural lights
  kit.light(0xffcf82, 1.45, 16, 0, 3.05, 1.55);
  kit.light(0xffb864, 1.15, 14, 0, 4.60, 1.80);

  // =========================================================================
  // 8. INTERACTION & WEATHERVANE ANIMATION
  // =========================================================================

  kit.interact({
    id: 'WYATT_SOLILOQUY',
    lx: 0,
    ly: 0,
    lz: 3.1,
    radius: 3.2,
    holdDurationMs: 0,
    cooldownMs: 5000,
    label: 'Press E · Deliver Shakespearean Soliloquy',
    effect: 'SHOWCASE',
    title: 'All the Quad\'s a Stage',
    subtitle: 'Historic 1907 Wyatt Pavilion Theater',
    toast: '"To bike, or not to bike — whether \'tis nobler to drift the Arboretum curves!"',
    tone: 'gold',
  });

  let vanePhase = 0.35;
  const vz = 0.56;

  kit.animate((s) => {
    const dt = Math.min(Math.max(s.dt, 0), 0.1);
    const boost = Math.max(0, Number(s.activeBoost) || 0);

    vanePhase += dt * (0.42 + boost * 3.1);
    const angle = vanePhase + Math.sin(s.time * 0.8) * 0.12;
    const c = Math.cos(angle);
    const sn = Math.sin(angle);

    vaneArm.setPos(0, 8.48, vz);
    vaneArm.setRot(0, angle, 0);

    vaneTail.setPos(-0.44 * c, 8.54, vz + 0.44 * sn);
    vaneTail.setRot(0, angle, 0);

    vaneArrow.setPos(0.62 * c, 8.48, vz - 0.62 * sn);
    vaneArrow.setRot(0, angle, -Math.PI / 2);
  });
}
