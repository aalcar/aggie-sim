/**
 * B30 — Hattie Weber Museum of Davis (1911 Carnegie-Era Library, 445 C St.)
 *
 * Classical Revival white-painted timber library pavilion in Davis Central Park:
 * four Doric portico columns, carved triangular pediment gable, arched fanlight
 * doorway, Central Park wooden rose-planter boxes with blooming flowers,
 * freestanding 1868 Davisville brass stereoscope viewer pedestal, and an animated
 * rooftop town-clock dial & brass wind-vane.
 *
 * Pure BuildingKit module — zero `'three'` imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B30_HATTIE_WEBER_MUSEUM',
  slug: 'b30_hattie_weber_museum',
  name: 'Hattie Weber Museum of Davis (1911 Carnegie-Era Library, 445 C St.)',
  district: 'DOWNTOWN_DAVIS',
  campusId: null,
  origin: Object.freeze({ x: 421.6, z: -505.9, yaw: -1.3322 }),
  detailRadius: 240,
  architecturalStyle: '1911 Classical Revival Timber Library Pavilion in Central Park',
  references: Object.freeze([
    'https://www.hattiewebermuseum.org/',
    'https://localwiki.org/davis/Hattie_Weber_Museum',
  ]),
});

/**
 * Builds the 1911 Classical Revival Hattie Weber Museum portico, pediment clock
 * cupola, Central Park rose planters, and 1868 Davisville brass stereoscope
 * strictly within lx in [-3.4 .. 3.4], lz in [0.1 .. 2.3].
 *
 * @param {import('./types.js').BuildingKit} kit
 */
export function build(kit) {
  const m = kit.mats;
  const noSolid = { solid: false };

  // 1-2. Raised timber veranda deck (back at lz = -1.2) & central front steps
  kit.box(6.50, 0.24, 3.15, 0, 0.12, 0.375, m.white, noSolid);
  kit.box(2.00, 0.16, 0.36, 0, 0.08, 2.08, m.wood, noSolid);

  // 3-5. 1911 white clapboard front wall, corner pilasters (back at lz = -1.2) & sash windows
  kit.box(6.30, 3.20, 1.58, 0, 1.84, -0.41, m.white, noSolid);
  for (const px of [-3.05, 3.05]) {
    kit.box(0.32, 3.20, 1.62, px, 1.84, -0.39, m.white, noSolid);
  }
  kit.collide(0, 0.36, 6.32, 0.44, 4.20);
  for (const wx of [-1.90, 1.90]) {
    kit.box(1.10, 1.56, 0.08, wx, 1.82, 0.40, m.windowWarm, noSolid);
  }

  // 6-8. Oak museum double doors & arched fanlight doorway
  kit.box(1.36, 2.08, 0.10, 0, 1.28, 0.40, m.espresso, noSolid);
  kit.cyl(0.68, 0.68, 0.06, 0, 2.32, 0.40, m.windowWarm, {
    rx: Math.PI / 2,
    segs: 16,
    solid: false,
  });
  kit.arch(1.52, 0.76, 0.14, 0.22, 0, 2.30, 0.45, m.white, noSolid);

  // 9-20. Four Classical Revival Doric portico columns (plinth + shaft + capital)
  for (const cx of [-2.65, -1.08, 1.08, 2.65]) {
    kit.box(0.42, 0.18, 0.42, cx, 0.33, 1.68, m.stuccoTrim, noSolid);
    kit.cyl(0.135, 0.165, 2.74, cx, 1.79, 1.68, m.white, { segs: 16 });
    kit.box(0.44, 0.16, 0.44, cx, 3.24, 1.68, m.white, noSolid);
    kit.collide(cx, 1.68, 0.44, 0.44, 3.40);
  }

  // 21-22. Entablature frieze beam / portico soffit (back at lz = -1.2) & historic museum sign
  kit.box(6.48, 0.72, 3.16, 0, 3.68, 0.38, m.white, noSolid);
  kit.sign('HATTIE WEBER MUSEUM', '1911 DAVIS LIBRARY • 445 C ST.', 4.6, 0.88, 0, 3.85, 2.05);

  // 23-26. Carved triangular pediment gable, tympanum & pitched roof planes (backs at lz = -1.2)
  const slopeAngle = Math.atan2(1.48, 3.28);
  kit.gable(6.56, 1.48, 3.22, 0, 4.04, 0.41, m.white, noSolid);
  kit.gable(5.50, 1.16, 0.10, 0, 4.14, 2.02, m.stuccoTrim, noSolid);
  kit.box(3.56, 0.10, 3.31, -1.60, 4.82, 0.455, m.concreteDark, { rz: slopeAngle, solid: false });
  kit.box(3.56, 0.10, 3.31, 1.60, 4.82, 0.455, m.concreteDark, { rz: -slopeAngle, solid: false });

  // 27-35. Vintage rooftop town-clock cupola (back at lz = -1.2), dynamic clock dial & brass wind-vane
  const clockY = 5.72;
  const cupolaZ = 1.30;
  kit.box(1.16, 0.92, 2.98, 0, 5.68, 0.29, m.white, noSolid);
  kit.box(1.24, 0.10, 3.04, 0, 6.17, 0.32, m.white, noSolid);
  kit.box(1.16, 0.22, 2.50, 0, 6.32, 0.05, m.copper, noSolid);
  kit.cone(0.84, 0.56, 0, 6.42, cupolaZ, m.copper, { segs: 4, ry: Math.PI / 4, solid: false });
  kit.ring(0.32, 0.39, 0, clockY, 1.80, m.goldMetal, { segs: 20, solid: false });
  kit.cyl(0.33, 0.33, 0.04, 0, clockY, 1.79, m.white, {
    rx: Math.PI / 2,
    segs: 20,
    dynamic: true,
    solid: false,
  });
  const minuteHand = kit.box(0.032, 0.25, 0.025, 0, clockY + 0.095, 1.825, m.darkMetal, {
    dynamic: true,
    solid: false,
  });
  const hourHand = kit.box(0.042, 0.17, 0.025, 0, clockY + 0.06, 1.835, m.goldMetal, {
    dynamic: true,
    solid: false,
  });

  const vaneY = 7.20;
  kit.cyl(0.025, 0.032, 0.62, 0, 6.91, cupolaZ, m.goldMetal, { segs: 10, solid: false });
  const vaneBar = kit.box(0.76, 0.06, 0.035, 0, vaneY, cupolaZ, m.gold, {
    dynamic: true,
    solid: false,
  });
  const vaneHead = kit.cone(0.065, 0.16, 0.42, vaneY, cupolaZ, m.goldMetal, {
    rz: -Math.PI / 2,
    segs: 8,
    dynamic: true,
    solid: false,
  });

  // 36-43. Central Park wooden rose-planter boxes with blooming red & gold roses
  for (const px of [-2.05, 2.05]) {
    kit.box(1.12, 0.36, 0.38, px, 0.18, 2.08, m.wood);
    kit.collide(px, 2.08, 1.12, 0.38, 0.65);
    kit.box(0.98, 0.18, 0.28, px, 0.41, 2.08, m.canopyGreen, noSolid);
    kit.sphere(0.11, px - 0.24, 0.54, 2.08, m.hotRed, { segs: 10, solid: false });
    kit.sphere(0.10, px + 0.24, 0.55, 2.08, m.gold, { segs: 10, solid: false });
  }

  // 44-48. Freestanding 1868 Davisville brass stereoscope viewer pedestal & wheel
  const sx = 0.88;
  const sz = 2.10;
  const wheelY = 1.24;
  const wheelZ = 2.00;
  kit.cyl(0.085, 0.14, 1.08, sx, 0.54, sz, m.bronze, { segs: 12 });
  kit.collide(sx, sz, 0.32, 0.32, 1.35);
  kit.box(0.28, 0.16, 0.30, sx, 1.15, sz, m.goldMetal, { rx: -0.22, solid: false });
  kit.cyl(0.055, 0.065, 0.14, sx, 1.12, 2.21, m.gold, {
    rx: Math.PI / 2 - 0.22,
    segs: 12,
    solid: false,
  });
  const stereoWheel = kit.ring(0.14, 0.19, sx, wheelY, wheelZ, m.goldMetal, {
    dynamic: true,
    segs: 16,
    solid: false,
  });
  const stereoSpoke = kit.box(0.32, 0.028, 0.028, sx, wheelY, wheelZ, m.gold, {
    dynamic: true,
    solid: false,
  });

  // 49. Warm Classical portico lantern wash light
  kit.light(0xffd79a, 1.9, 16, 0, 3.10, 1.25);

  kit.interact({
    id: 'HATTIE_WEBER_STEREOSCOPE',
    lx: 0,
    lz: 4.1,
    radius: 3.8,
    holdDurationMs: 0,
    effect: 'SHOWCASE',
    label: 'Press E: Peer Through 1911 Davisville Heritage Brass Stereoscope',
    title: '🏛️ DAVISVILLE EST. 1868!',
    subtitle: '445 C St. • 1911 Historic Library & Hattie Weber Museum',
    toast: '🔭 Viewed 1911 Davisville Farm & Depot stereographs on the steps of the Hattie Weber Museum!',
    tone: 'gold',
  });

  kit.animate((s) => {
    const boost = s.activeBoost || 0;

    // Town-clock hands sweeping steadily (accelerated on showcase interaction)
    const minAngle = s.time * (0.6 + 3.6 * boost);
    minuteHand.setPos(Math.sin(minAngle) * 0.095, clockY + Math.cos(minAngle) * 0.095, 1.825);
    minuteHand.setRot(0, 0, -minAngle);

    const hourAngle = minAngle / 12 + 0.52;
    hourHand.setPos(Math.sin(hourAngle) * 0.06, clockY + Math.cos(hourAngle) * 0.06, 1.835);
    hourHand.setRot(0, 0, -hourAngle);

    // Rooftop brass wind-vane gently weathercocking in Central Park breeze
    const vaneYaw = Math.sin(s.time * 0.55) * 0.45 + s.time * (0.25 + 4.2 * boost);
    vaneBar.setRot(0, vaneYaw, 0);
    vaneHead.setPos(0.42 * Math.cos(vaneYaw), vaneY, cupolaZ - 0.42 * Math.sin(vaneYaw));
    vaneHead.setRot(0, vaneYaw, -Math.PI / 2);

    // 1868 Davisville brass stereograph slide-reel wheel
    const wheelAngle = s.time * (0.45 + 3.8 * boost);
    stereoWheel.setRot(0, 0, wheelAngle);
    stereoSpoke.setRot(0, 0, wheelAngle);
  });
}
