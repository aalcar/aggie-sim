/**
 * B19 — Wellman Hall (1968 Brutalist-Brick Lecture Rotunda).
 * Central Campus lecture complex west of the Quad, named for UC President Harry R. Wellman.
 * Pure BuildingKit module — zero `'three'` imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B19_WELLMAN_HALL',
  slug: 'b19_wellman_hall',
  name: 'Wellman Hall (1968 Brutalist-Brick Lecture Rotunda)',
  district: 'CENTRAL_CAMPUS',
  campusId: 627,
  origin: Object.freeze({ x: -149.56, z: 41.74, yaw: 1.79 }),
  detailRadius: 240,
  architecturalStyle: '1968 Mid-Century Brick & Precast Concrete Arch Modernism',
  references: Object.freeze([
    'https://localwiki.org/davis/Wellman_Hall',
    'https://campusmap.ucdavis.edu/',
  ]),
});

/** @param {import('./types.js').BuildingKit} kit */
export function build(kit) {
  const m = kit.mats;

  // 1-2. Stepped precast concrete entrance plinth & lecture threshold (walkable, non-solid)
  kit.box(5.9, 0.12, 2.2, 0, 0.06, 1.25, m.concreteDark, { solid: false });
  kit.box(4.2, 0.08, 1.4, 0, 0.16, 0.95, m.concrete, { solid: false });

  // 3-10. Flanking deep red-brick portal piers with concrete bases, capitals & pilasters
  for (const sx of [-1, 1]) {
    const px = sx * 2.42;
    kit.box(1.12, 0.34, 1.74, px, 0.17, 1.05, m.concreteDark, { solid: false });
    kit.box(1.04, 4.95, 1.62, px, 2.815, 1.05, m.brick, { solid: true, collideH: 5.4 });
    kit.box(1.12, 0.28, 1.74, px, 5.43, 1.05, m.concrete, { solid: false });
    kit.box(0.56, 3.6, 0.08, px, 2.35, 1.88, m.warmBrick, { solid: false });
  }

  // 11-15. Signature Wellman precast concrete semicircular arch, trim & frieze entablature
  kit.arch(3.8, 1.88, 0.42, 1.48, 0, 3.3, 1.08, m.concrete, { solid: false });
  kit.arch(3.6, 1.78, 0.16, 0.14, 0, 3.3, 1.84, m.stuccoTrim, { solid: false });
  kit.box(5.92, 0.44, 1.78, 0, 5.79, 1.06, m.concrete, { solid: false });
  kit.box(5.86, 0.56, 1.66, 0, 6.29, 1.04, m.brick, { solid: false });
  kit.box(5.98, 0.18, 1.84, 0, 6.66, 1.06, m.stuccoTrim, { solid: false });

  // 16-19. Illuminated semicircular arch transom glass & vertical mullions
  kit.box(3.3, 1.45, 0.08, 0, 4.02, 0.45, m.windowWarm, { solid: false });
  for (const mx of [-0.9, 0, 0.9]) {
    kit.box(0.08, 1.48, 0.14, mx, 4.04, 0.48, m.darkMetal, { solid: false });
  }

  // 20-25. Recessed circular concrete relief medallions on both brick piers
  for (const sx of [-1, 1]) {
    const rx = sx * 2.42;
    kit.ring(0.24, 0.34, rx, 4.62, 1.91, m.concrete, { segs: 24, solid: false });
    kit.cyl(0.22, 0.22, 0.06, rx, 4.62, 1.88, m.concreteDark, {
      rx: Math.PI / 2,
      segs: 20,
      solid: false,
    });
    kit.sphere(0.08, rx, 4.62, 1.92, m.bronze, { segs: 10, solid: false });
  }

  // 26-29. Digital lecture-hall schedule marquee housing, struts & sign
  kit.box(4.76, 1.02, 0.12, 0, 4.15, 2.07, m.darkMetal, { solid: false });
  for (const sx of [-1.8, 1.8]) {
    kit.box(0.14, 0.14, 0.24, sx, 4.15, 1.95, m.steel, { solid: false });
  }
  kit.sign('WELLMAN HALL', 'WELLMAN 2 • WELLMAN 26 • CHEM 2A', 4.6, 0.88, 0, 4.15, 2.15, {
    bg: '#022851',
    fg: '#FFBF00',
    subColor: '#F3EAD8',
    border: '#D4A24C',
    emissive: true,
  });

  // 30-40. Glazed double lecture doors, sidelights, mullions & bronze push-bars
  kit.box(3.72, 3.15, 0.14, 0, 1.775, 0.22, m.windowWarm, { solid: true, collideH: 3.3 });
  kit.box(3.76, 0.18, 0.22, 0, 2.95, 0.42, m.darkMetal, { solid: false });
  for (const sx of [-1, 1]) {
    kit.box(1.26, 2.65, 0.1, sx * 0.68, 1.56, 0.42, m.glass, { solid: true, collideH: 2.8 });
    kit.box(0.5, 2.65, 0.08, sx * 1.62, 1.56, 0.42, m.glass, { solid: false });
    kit.box(0.88, 0.05, 0.06, sx * 0.56, 1.15, 0.5, m.bronze, { solid: false });
  }
  for (const dx of [-1.33, 0, 1.33]) {
    kit.box(0.09, 2.75, 0.14, dx, 1.56, 0.44, m.darkMetal, { solid: false });
  }

  // 41-46. Bronze lecture-bell podium with rotating PA horn cone & pulsing acoustic ring
  const podX = 1.55;
  const podZ = 1.98;
  kit.cyl(0.32, 0.38, 0.24, podX, 0.22, podZ, m.concreteDark, { segs: 12, solid: false });
  kit.cyl(0.18, 0.24, 1.05, podX, 0.86, podZ, m.bronze, { segs: 12, solid: false });
  kit.cyl(0.28, 0.22, 0.14, podX, 1.44, podZ, m.goldMetal, { segs: 12, solid: false });
  kit.collide(podX, podZ, 0.72, 0.72, 2.3);

  const paStem = kit.cyl(0.05, 0.06, 0.34, podX, 1.66, podZ, m.darkMetal, {
    segs: 10,
    dynamic: true,
    solid: false,
  });
  const paHorn = kit.cone(0.28, 0.44, podX, 1.92, podZ, m.goldMetal, {
    rx: -Math.PI / 2 - 0.18,
    segs: 16,
    dynamic: true,
    solid: false,
  });
  const acousticRing = kit.ring(0.26, 0.32, podX, 1.94, podZ + 0.24, m.neonGold, {
    rx: -0.18,
    segs: 20,
    dynamic: true,
    solid: false,
  });

  // Warm arch portal & lecture marquee light
  kit.light(0xffd28a, 1.5, 14, 0, 3.6, 1.85);

  // Interactive 500-seat PA Chime
  kit.interact({
    id: 'WELLMAN_LECTURE_PA',
    lx: 0,
    lz: 4.2,
    radius: 3.8,
    holdDurationMs: 0,
    effect: 'CHIME',
    label: 'Press E: Test Wellman Lecture Hall 500-Seat PA Chime',
    title: '🎙️ WELLMAN 2 MIC CHECK!',
    subtitle: '1968 Brick Arch Rotunda • "Is This On The Midterm?"',
    toast: '🎙️ *Tap tap* — "Will this be on the midterm?" echoes across all of Wellman Hall!',
    tone: 'gold',
  });

  // Sweep the campus PA horn & pulse acoustic wave ring
  kit.animate((s) => {
    const t = s.time;
    const boost = s.activeBoost;
    const sweepYaw = Math.sin(t * (0.85 + boost * 3.2)) * (0.52 + boost * 0.24);

    paStem.setRot(0, sweepYaw, 0);
    paHorn.setRot(-Math.PI / 2 - 0.18, sweepYaw, 0);
    paHorn.setPos(podX + Math.sin(sweepYaw) * 0.08, 1.92, podZ + Math.cos(sweepYaw) * 0.08);

    const wave = (t * (1.15 + boost * 2.6)) % 1;
    const ringScale = 0.72 + wave * (0.62 + boost * 0.55);
    const dist = 0.22 + wave * 0.16;
    acousticRing.setPos(
      podX + Math.sin(sweepYaw) * dist,
      1.94 + wave * 0.04,
      podZ + Math.cos(sweepYaw) * dist,
    );
    acousticRing.setRot(-0.18, sweepYaw, 0);
    acousticRing.setScale(ringScale, ringScale, 1);
  });
}
