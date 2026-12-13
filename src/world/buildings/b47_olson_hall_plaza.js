/**
 * Olson Hall Global Languages Colonnade — Architectural Module B47.
 *
 * 1963 Mid-Century precast waffle-slab portico in the UC Davis East Quad,
 * featuring coffered concrete overhang ribs on crisp square pilasters, a
 * colorful row of international banner standards, a rotating bronze
 * terrestrial globe on a tilted meridian ring atop a granite pedestal,
 * and an interactive European sidewalk espresso kiosk cart.
 *
 * Pure BuildingKit module — zero runtime `'three'` imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B47_OLSON_HALL_PLAZA',
  slug: 'b47_olson_hall_plaza',
  name: 'Olson Hall Global Languages Colonnade',
  district: 'EAST_QUAD',
  campusId: 439,
  origin: Object.freeze({ x: 143.08, z: 213.56, yaw: -1.3501 }),
  detailRadius: 160,
  architecturalStyle: '1963 Mid-Century Precast Waffle-Slab Portico',
  references: Object.freeze([
    'https://langlit.ucdavis.edu/',
    'https://linguistics.ucdavis.edu/',
  ]),
});

/**
 * Convert `Rz(tilt) * Ry(spin) * Rx(lat)` to Three.js `'XYZ'` Euler angles
 * and return the rotated surface point `(0, 0, radius)` for globe elements.
 * @param {number} tilt
 * @param {number} spin
 * @param {number} lat
 * @param {number} radius
 */
function tiltedGlobeTransform(tilt, spin, lat, radius) {
  const ct = Math.cos(tilt);
  const st = Math.sin(tilt);
  const cs = Math.cos(spin);
  const ss = Math.sin(spin);
  const cl = Math.cos(lat);
  const sl = Math.sin(lat);

  // Rz(tilt) * Ry(spin)
  const a00 = ct * cs;
  const a01 = -st;
  const a02 = ct * ss;
  const a11 = ct;
  const a12 = st * ss;
  const a21 = 0;
  const a22 = cs;

  // * Rx(lat)
  const m00 = a00;
  const m01 = a01 * cl + a02 * sl;
  const m02 = -a01 * sl + a02 * cl;
  const m11 = a11 * cl + a12 * sl;
  const m12 = -a11 * sl + a12 * cl;
  const m21 = a21 * cl + a22 * sl;
  const m22 = -a21 * sl + a22 * cl;

  let rx;
  let ry;
  let rz;
  if (Math.abs(m02) < 0.9999) {
    ry = Math.asin(m02);
    rx = Math.atan2(-m12, m22);
    rz = Math.atan2(-m01, m00);
  } else {
    ry = m02 > 0 ? Math.PI / 2 : -Math.PI / 2;
    rx = Math.atan2(m21, m11);
    rz = 0;
  }

  return {
    rx,
    ry,
    rz,
    dx: m02 * radius,
    dy: m12 * radius,
    dz: m22 * radius,
  };
}

/**
 * Builds Olson Hall's 1963 precast waffle-slab portico, square pilasters,
 * international banner standards, rotating bronze globe monument, and
 * European espresso kiosk cart. All colliders stay strictly within
 * `lx in [-5.2 .. 5.2]`, `lz in [0.1 .. 2.2]`.
 *
 * @param {import('./types.js').BuildingKit} kit
 */
export function build(kit) {
  const m = kit.mats;
  const noSolid = { solid: false };

  // =========================================================================
  // 1. COURTYARD APRON, PRECAST BACK WALL & COFFERED WAFFLE-SLAB PORTICO
  // =========================================================================

  // 1-2. Concrete plaza apron (extended to lz = -1.3m) & inlaid dark-slate central walkway runner
  kit.box(10.2, 0.08, 3.49, 0, 0.04, 0.445, m.concrete, noSolid);
  kit.box(3.4, 0.02, 1.86, 0, 0.09, 1.18, m.concreteDark, noSolid);

  // 3-8. Mid-century precast concrete facade wall (extended to lz = -1.3m), glazed doors & ribbon windows
  kit.box(9.6, 3.6, 1.68, 0, 1.88, -0.46, m.concrete, noSolid);
  kit.collide(0, 0.26, 9.6, 0.24, 3.8);
  kit.box(2.4, 2.7, 0.08, 0, 1.43, 0.4, m.windowWarm, noSolid);
  kit.box(0.08, 2.25, 0.08, 0, 1.21, 0.44, m.darkMetal, noSolid);
  kit.box(2.46, 0.08, 0.09, 0, 2.34, 0.44, m.darkMetal, noSolid);
  for (const sx of [-1, 1]) {
    kit.box(1.5, 1.45, 0.06, sx * 2.85, 1.95, 0.4, m.windowWarm, noSolid);
  }

  // 9-20. Four crisp square pilasters (concrete plinth, stuccoTrim shaft, darkMetal collar)
  for (const px of [-4.4, -1.65, 1.65, 4.4]) {
    kit.box(0.48, 0.2, 0.48, px, 0.18, 1.62, m.concrete, noSolid);
    kit.box(0.36, 3.1, 0.36, px, 1.83, 1.62, m.stuccoTrim, noSolid);
    kit.box(0.42, 0.12, 0.42, px, 3.44, 1.62, m.darkMetal, noSolid);
    kit.collide(px, 1.62, 0.48, 0.48, 3.6);
  }

  // 21-29. Coffered concrete waffle-slab overhang roof, trim fascia & intersecting ceiling ribs (extended to lz = -1.3m)
  kit.box(10.0, 0.18, 3.2, 0, 3.84, 0.3, m.concrete, noSolid);
  kit.box(10.16, 0.14, 3.26, 0, 3.92, 0.33, m.stuccoTrim, noSolid);
  for (const rz of [0.56, 1.54]) {
    kit.box(9.8, 0.24, 0.12, 0, 3.63, rz, m.concrete, noSolid);
  }
  for (const rx of [-4.4, -2.2, 0, 2.2, 4.4]) {
    kit.box(0.12, 0.24, 3.15, rx, 3.63, 0.275, m.concrete, noSolid);
  }

  // =========================================================================
  // 2. OLSON HALL SIGNAGE, LIGHTING & INTERNATIONAL BANNER STANDARDS
  // =========================================================================

  kit.sign('OLSON HALL', 'WORLD LANGUAGES • TRANSLATION & LINGUISTICS', 5.0, 0.68, 0, 3.92, 1.99, {
    bg: '#022851',
    fg: '#ffbf00',
    subColor: '#f4f1ea',
    border: '#d4a017',
    emissive: true,
  });

  kit.light(0xffd799, 1.45, 16, 0, 3.35, 1.55);
  kit.light(0xffb866, 0.95, 10, 0, 2.35, 2.05);

  // 30-44. Row of 5 international banner standards crowning the portico parapet
  const bannerDefs = [
    { x: -3.4, mat: m.navy },
    { x: -1.7, mat: m.gold },
    { x: 0, mat: m.hotRed },
    { x: 1.7, mat: m.teal },
    { x: 3.4, mat: m.pubGreen },
  ];
  for (let i = 0; i < bannerDefs.length; i++) {
    const b = bannerDefs[i];
    kit.cyl(0.028, 0.032, 1.5, b.x, 4.73, 1.68, m.darkMetal, { segs: 10, ...noSolid });
    kit.box(0.62, 0.035, 0.035, b.x, 5.4, 1.78, m.darkMetal, noSolid);
    kit.box(0.52, 0.88, 0.04, b.x, 4.92, 1.82, b.mat, noSolid);
  }

  // =========================================================================
  // 3. ROTATING BRONZE TERRESTRIAL GLOBE ON TILTED MERIDIAN RING (LEFT BAY)
  // =========================================================================

  const gx = -3.0;
  const gy = 1.64;
  const gz = 1.38;
  const axialTilt = -0.41;

  // 45-50. Stepped granite pedestal, goldMetal cradle, tilted meridian ring & polar spindle
  kit.box(0.94, 0.16, 0.94, gx, 0.16, gz, m.concreteDark, noSolid);
  kit.box(0.66, 0.72, 0.66, gx, 0.6, gz, m.concrete, noSolid);
  kit.box(0.78, 0.1, 0.78, gx, 1.01, gz, m.concreteDark, noSolid);
  kit.cyl(0.22, 0.28, 0.08, gx, 1.1, gz, m.goldMetal, { segs: 16, ...noSolid });
  kit.ring(0.5, 0.56, gx, gy, gz, m.goldMetal, { segs: 28, ...noSolid });
  kit.cyl(0.022, 0.022, 1.16, gx, gy, gz, m.darkMetal, { rz: axialTilt, segs: 10, ...noSolid });
  kit.collide(gx, gz, 0.94, 0.94, 2.2);

  // 51-55. Dynamic rotating bronze globe sphere, prime meridian ring & continent reliefs
  const dynNoSolid = { dynamic: true, ...noSolid };
  const globeSphere = kit.sphere(0.42, gx, gy, gz, m.bronze, { segs: 16, ...dynNoSolid });
  const meridianBand = kit.ring(0.425, 0.445, gx, gy, gz, m.goldMetal, { segs: 24, ...dynNoSolid });
  const continentSpecs = [
    { lat: 0.35, lon: 0.2, w: 0.18, h: 0.15, mat: m.copper },
    { lat: -0.25, lon: 2.3, w: 0.2, h: 0.16, mat: m.gold },
    { lat: 0.15, lon: 4.3, w: 0.16, h: 0.2, mat: m.copper },
  ];
  const continents = continentSpecs.map((c) => ({
    lat: c.lat,
    lon: c.lon,
    handle: kit.box(c.w, c.h, 0.04, gx, gy, gz, c.mat, dynNoSolid),
  }));

  // =========================================================================
  // 4. EUROPEAN SIDEWALK ESPRESSO KIOSK CART (CENTER COURTYARD)
  // =========================================================================

  const kx = 0;
  const kz = 1.48;

  // 56-64. Espresso-wood cart body, brushed-steel counter, wheels & striped red/white awning
  kit.box(1.44, 0.78, 0.68, kx, 0.54, kz, m.espresso, noSolid);
  kit.box(1.54, 0.07, 0.78, kx, 0.965, kz, m.steel, noSolid);
  kit.box(1.2, 0.52, 0.04, kx, 0.56, kz + 0.35, m.woodLight, noSolid);
  for (const sx of [-1, 1]) {
    kit.cyl(0.18, 0.18, 0.06, kx + sx * 0.76, 0.24, kz, m.darkMetal, { rz: Math.PI / 2, segs: 14, ...noSolid });
    kit.box(0.045, 1.24, 0.045, kx + sx * 0.68, 1.6, kz - 0.26, m.darkMetal, noSolid);
  }
  kit.box(1.66, 0.06, 0.94, kx, 2.2, kz + 0.02, m.hotRed, { rx: 0.24, ...noSolid });
  kit.box(1.66, 0.14, 0.04, kx, 2.04, kz + 0.46, m.white, noSolid);
  kit.collide(kx, kz, 1.64, 0.84, 2.3);

  // 65-72. Brushed-steel espresso machine, group head, portafilter, steam wand & cups
  kit.box(0.62, 0.42, 0.36, kx, 1.21, kz - 0.1, m.steel, noSolid);
  kit.box(0.58, 0.05, 0.18, kx, 1.025, kz + 0.1, m.darkMetal, noSolid);
  kit.cyl(0.065, 0.055, 0.1, kx - 0.06, 1.22, kz + 0.11, m.steel, { segs: 12, ...noSolid });
  kit.cyl(0.048, 0.036, 0.06, kx - 0.06, 1.15, kz + 0.11, m.steel, { segs: 12, ...noSolid });
  kit.cyl(0.016, 0.02, 0.18, kx - 0.06, 1.15, kz + 0.21, m.darkMetal, { rx: Math.PI / 2, segs: 8, ...noSolid });
  kit.cyl(0.012, 0.012, 0.18, kx + 0.18, 1.16, kz + 0.11, m.steel, { rx: 0.35, segs: 8, ...noSolid });
  kit.cyl(0.045, 0.035, 0.08, kx - 0.16, 1.09, kz + 0.12, m.white, { segs: 10, ...noSolid });
  kit.cyl(0.045, 0.035, 0.08, kx + 0.05, 1.09, kz + 0.12, m.white, { segs: 10, ...noSolid });

  // =========================================================================
  // 5. RIGHT BAY COURTYARD SEMINAR BENCH & LEXICON VOLUME
  // =========================================================================

  // 73-76. Timber-and-concrete language courtyard bench & translation lexicon
  const bx = 3.0;
  const bz = 1.38;
  kit.box(1.44, 0.07, 0.52, bx, 0.5, bz, m.wood, noSolid);
  for (const sx of [-1, 1]) {
    kit.box(0.14, 0.39, 0.44, bx + sx * 0.54, 0.275, bz, m.concreteDark, noSolid);
  }
  kit.box(0.26, 0.05, 0.19, bx + 0.24, 0.56, bz + 0.04, m.navy, { ry: -0.22, ...noSolid });
  kit.collide(bx, bz, 1.48, 0.56, 0.7);

  // =========================================================================
  // 6. INTERACTION & SMOOTH ROTATING GLOBE ANIMATION
  // =========================================================================

  kit.interact({
    id: 'OLSON_DOPPIO_ESPRESSO',
    lx: 0,
    ly: 0,
    lz: 3.1,
    radius: 3.2,
    holdDurationMs: 0,
    cooldownMs: 5500,
    label: 'Press E · Pull Double Doppio Espresso',
    effect: 'CAFFEINE',
    title: 'Olson Language Café Doppio',
    subtitle: 'Foreign Languages Courtyard Cart',
    toast: 'Double Italian espresso pulled! Multilingual study stamina surged!',
    tone: 'orange',
    surgeSpeed: 10,
    surgeSeconds: 7,
  });

  let spinPhase = 0;

  kit.animate((s) => {
    const dt = Math.min(Math.max(s.dt, 0), 0.1);
    const boost = Math.max(0, Number(s.activeBoost) || 0);
    spinPhase += dt * (0.45 + boost * 3.2);

    const gRot = tiltedGlobeTransform(axialTilt, spinPhase, 0, 0);
    globeSphere.setRot(gRot.rx, gRot.ry, gRot.rz);
    meridianBand.setRot(gRot.rx, gRot.ry, gRot.rz);

    for (let i = 0; i < continents.length; i++) {
      const c = continents[i];
      const t = tiltedGlobeTransform(axialTilt, spinPhase + c.lon, c.lat, 0.415);
      c.handle.setPos(gx + t.dx, gy + t.dy, gz + t.dz);
      c.handle.setRot(t.rx, t.ry, t.rz);
    }
  });
}
