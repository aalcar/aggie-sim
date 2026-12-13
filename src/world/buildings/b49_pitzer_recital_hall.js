/**
 * B49: Ann E. Pitzer Center & Outdoor Concert Chimes (UC Davis Arts District).
 * 2016 Contemporary Acoustic Cedar-Slat Recital Pavilion pairing vertical cedar
 * acoustic fins and a cantilevered dark-steel recital canopy with a warm-lit
 * glass clerestory box office, illuminated concert season marquee, and playable
 * 7-tube golden-bronze outdoor acoustic tubular chimes.
 *
 * Pure BuildingKit module — zero runtime `'three'` imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B49_PITZER_RECITAL_HALL',
  slug: 'b49_pitzer_recital_hall',
  name: 'Ann E. Pitzer Center & Outdoor Concert Chimes',
  district: 'ARTS_DISTRICT',
  campusId: 1359,
  origin: Object.freeze({ x: 209.25, z: 276.62, yaw: -1.3514 }),
  detailRadius: 165,
  architecturalStyle: '2016 Contemporary Acoustic Cedar-Slat Recital Pavilion',
  references: Object.freeze([
    'https://arts.ucdavis.edu/pitzer-center',
    'https://music.ucdavis.edu/',
  ]),
});

/**
 * Builds the Ann E. Pitzer Center acoustic cedar-slat entry screen, cantilevered
 * dark-steel canopy, clerestory box office, concert marquee, and playable
 * 7-tube golden-bronze outdoor chimes. All colliders stay strictly inside
 * `lx in [-5.2 .. 5.2]`, `lz in [0.1 .. 2.2]`.
 *
 * @param {import('./types.js').BuildingKit} kit
 */
export function build(kit) {
  const m = kit.mats;
  const noSolid = { solid: false };

  // =========================================================================
  // 1. COURTYARD PLINTH, ENTRY RUNNER & ACOUSTIC THRESHOLD DECKS
  // =========================================================================

  // 1-4. Concrete plaza apron (extended to lz = -1.3m), dark slate runner & flanking cedar threshold pads
  kit.box(10.0, 0.08, 3.49, 0, 0.04, 0.445, m.concrete, noSolid);
  kit.box(3.8, 0.02, 1.88, 0, 0.09, 1.18, m.concreteDark, noSolid);
  for (const sx of [-1, 1]) {
    kit.box(2.5, 0.03, 1.1, sx * 3.15, 0.095, 1.12, m.wood, noSolid);
  }

  // =========================================================================
  // 2. WARM-LIT GLASS CLERESTORY, FOYER & BOX OFFICE
  // =========================================================================

  // 5. Rear dark concrete recital hall acoustic wall (extended to lz = -1.3m; front collider only)
  kit.box(9.6, 4.1, 1.66, 0, 2.09, -0.47, m.concreteDark, noSolid);
  kit.collide(0, 0.24, 9.6, 0.24, 4.2);

  // 6-11. Upper glowing warm-lit glass clerestory ribbon & steel mullions
  kit.box(9.2, 0.92, 0.1, 0, 3.36, 0.39, m.windowWarm, noSolid);
  kit.box(9.28, 0.96, 0.08, 0, 3.36, 0.46, m.glass, noSolid);
  for (const mx of [-3.1, -1.05, 1.05, 3.1]) {
    kit.box(0.08, 0.98, 0.1, mx, 3.36, 0.49, m.darkMetal, noSolid);
  }

  // 12-15. Central glazed recital hall foyer doors & transom
  kit.box(2.5, 2.65, 0.08, 0, 1.42, 0.39, m.windowWarm, noSolid);
  kit.box(2.6, 2.7, 0.08, 0, 1.44, 0.45, m.glass, noSolid);
  kit.box(0.08, 2.55, 0.08, 0, 1.38, 0.49, m.darkMetal, noSolid);
  kit.box(2.64, 0.08, 0.12, 0, 2.78, 0.47, m.darkMetal, noSolid);

  // 16-19. Left-bay glowing warm-lit glass box office booth & cedar counter ledge
  kit.box(1.56, 0.92, 0.44, -2.85, 0.54, 0.62, m.concreteDark, { solid: true, collideH: 1.0 });
  kit.box(1.64, 0.07, 0.52, -2.85, 1.03, 0.64, m.woodLight, noSolid);
  kit.box(1.42, 1.38, 0.08, -2.85, 1.76, 0.42, m.windowWarm, noSolid);
  kit.box(1.48, 1.44, 0.08, -2.85, 1.76, 0.48, m.glass, noSolid);

  // =========================================================================
  // 3. CONTEMPORARY VERTICAL CEDAR-SLAT ACOUSTIC ENTRY SCREEN
  // =========================================================================

  // 20-26. Left acoustic wing: 5 vertical cedar fins & 2 horizontal steel tie rails
  const leftSlats = [-4.55, -4.33, -4.11, -3.89, -3.67];
  for (let i = 0; i < leftSlats.length; i++) {
    const mat = i % 2 === 0 ? m.woodLight : m.wood;
    kit.box(0.11, 2.75, 0.22, leftSlats[i], 1.5, 0.64, mat, noSolid);
  }
  for (const ry of [0.85, 2.25]) {
    kit.box(1.06, 0.06, 0.08, -4.11, ry, 0.58, m.darkMetal, noSolid);
  }
  kit.collide(-4.11, 0.64, 1.05, 0.3, 2.85);

  // 27-37. Right acoustic wing: 9 vertical cedar fins & 2 horizontal steel tie rails
  for (let i = 0; i < 9; i++) {
    const sx = 1.95 + i * 0.32;
    const mat = i % 2 === 0 ? m.woodLight : m.wood;
    kit.box(0.11, 2.75, 0.22, sx, 1.5, 0.64, mat, noSolid);
  }
  for (const ry of [0.85, 2.25]) {
    kit.box(2.74, 0.06, 0.08, 3.23, ry, 0.58, m.darkMetal, noSolid);
  }
  kit.collide(3.23, 0.64, 2.75, 0.3, 2.85);

  // =========================================================================
  // 4. CANTILEVERED DARK-STEEL CANOPY, SEASON VITRINE & MARQUEE
  // =========================================================================

  // 38-41. Four slender dark-steel architectural canopy columns
  for (const px of [-4.55, -1.65, 1.65, 4.55]) {
    kit.box(0.2, 3.85, 0.2, px, 2.0, 1.72, m.darkMetal, { solid: true, collideH: 3.9 });
  }

  // 42-44. Cantilevered dark-steel canopy deck (extended to lz = -1.3m), brushed-steel fascia & cedar soffit
  kit.box(10.0, 0.22, 3.34, 0, 4.02, 0.37, m.darkMetal, noSolid);
  kit.box(10.06, 0.08, 0.08, 0, 4.06, 2.04, m.steel, noSolid);
  kit.box(9.6, 0.06, 3.22, 0, 3.89, 0.31, m.woodLight, noSolid);

  // 45-46. Illuminated concert season marquee housing & warm-gold accent strip
  kit.box(5.4, 0.96, 0.14, 0, 4.46, 1.94, m.darkMetal, noSolid);
  kit.box(5.2, 0.05, 0.08, 0, 3.96, 2.02, m.neonGold, noSolid);

  kit.sign('ANN E. PITZER CENTER', 'CHAMBER RECITAL HALL • UC DAVIS MUSIC', 5.2, 0.84, 0, 4.46, 2.03, {
    bg: '#151820',
    fg: '#f6c953',
    subColor: '#f5efe6',
    border: '#d4a24c',
    emissive: true,
  });

  // 47-49. Illuminated concert season display vitrine on the right cedar bay
  kit.box(1.52, 1.78, 0.14, 3.15, 1.62, 0.86, m.bronze, { solid: true, collideH: 2.5 });
  kit.box(1.28, 1.48, 0.06, 3.15, 1.62, 0.94, m.windowWarm, noSolid);
  kit.box(1.28, 0.1, 0.07, 3.15, 2.41, 0.94, m.neonGold, noSolid);

  // =========================================================================
  // 5. PLAYABLE 7-TUBE GOLDEN-BRONZE OUTDOOR ACOUSTIC TUBULAR CHIMES
  // =========================================================================

  const cx = 0;
  const cz = 1.68;

  // 50-52. Stepped acoustic plinth & bronze dedication plaque
  kit.box(1.96, 0.14, 0.78, cx, 0.15, cz, m.concreteDark, noSolid);
  kit.box(1.76, 0.12, 0.62, cx, 0.28, cz, m.concrete, noSolid);
  kit.box(0.68, 0.14, 0.05, cx, 0.25, 2.01, m.bronze, noSolid);
  kit.collide(cx, cz, 1.96, 0.78, 2.65);

  // 53-58. Dark-steel acoustic arch frame, bronze base collars & suspension bar
  for (const sx of [-1, 1]) {
    kit.cyl(0.055, 0.065, 1.95, cx + sx * 0.82, 1.31, cz, m.darkMetal, { segs: 12, ...noSolid });
    kit.cyl(0.085, 0.095, 0.12, cx + sx * 0.82, 0.4, cz, m.bronze, { segs: 12, ...noSolid });
  }
  kit.arch(1.64, 0.68, 0.11, 0.11, cx, 2.28, cz, m.darkMetal, noSolid);
  kit.box(1.62, 0.055, 0.055, cx, 2.26, cz, m.steel, noSolid);

  // 59-65. Seven graduated golden-bronze tubular chimes suspended inside the arch
  const topY = 2.18;
  const chimeSpecs = [];
  for (let i = 0; i < 7; i++) {
    const tx = cx + (i - 3) * 0.18;
    const h = 1.46 - i * 0.1;
    const mat = i % 2 === 0 ? m.goldMetal : m.bronze;
    const handle = kit.cyl(0.036, 0.036, h, tx, topY - h * 0.5, cz, mat, {
      dynamic: true,
      segs: 12,
      ...noSolid,
    });
    chimeSpecs.push({ handle, tx, h, phase: i * 0.65 });
  }

  // 66-68. Dynamic brass note striker mallet, swing arm & pulsing resonance ring
  const strikerPivotY = 0.96;
  const strikerArmLen = 0.52;
  const strikerZ = cz + 0.18;
  const strikerArm = kit.cyl(0.016, 0.02, strikerArmLen, cx, strikerPivotY + strikerArmLen * 0.5, strikerZ, m.steel, {
    dynamic: true,
    segs: 8,
    ...noSolid,
  });
  const strikerHead = kit.sphere(0.072, cx, strikerPivotY + strikerArmLen, strikerZ, m.goldMetal, {
    dynamic: true,
    segs: 12,
    ...noSolid,
  });
  const pulseRing = kit.ring(0.1, 0.145, cx, 1.48, strikerZ - 0.02, m.neonGold, {
    dynamic: true,
    segs: 20,
    ...noSolid,
  });

  // Warm canopy recital lighting & box-office accent wash (2 lights)
  kit.light(0xffd494, 1.45, 16, 0, 3.65, 1.85);
  kit.light(0xffe4ad, 0.95, 10, -2.85, 2.65, 1.25);

  // =========================================================================
  // 6. INTERACTION & HARMONIC CHIME ANIMATION
  // =========================================================================

  kit.interact({
    id: 'PITZER_CONCERT_CHIMES',
    lx: 0,
    ly: 0,
    lz: 3.1,
    radius: 3.2,
    holdDurationMs: 0,
    cooldownMs: 5000,
    label: 'Press E · Play the Pitzer Concert Chimes',
    effect: 'CHIME',
    title: 'Pitzer Center Acoustic Resonance',
    subtitle: 'UC Davis Department of Music',
    toast: 'Harmonic golden-bronze chimes ring softly across the Arts Quad!',
    tone: 'gold',
  });

  kit.animate((s) => {
    const t = s.time;
    const boost = Math.max(0, Number(s.activeBoost) || 0);

    // Sway each chime tube from its top suspension pin in a gentle cascade
    for (let i = 0; i < chimeSpecs.length; i++) {
      const c = chimeSpecs[i];
      const halfH = c.h * 0.5;
      const swayZ =
        Math.sin(t * 1.45 + c.phase) * 0.018 +
        Math.sin(t * 5.8 - i * 0.55) * (0.11 * boost);
      const swayX =
        Math.cos(t * 1.15 + c.phase) * 0.012 +
        Math.cos(t * 4.9 - i * 0.45) * (0.065 * boost);

      c.handle.setRot(swayX, 0, swayZ);
      c.handle.setPos(
        c.tx + halfH * Math.sin(swayZ),
        topY - halfH * Math.cos(swayZ) * Math.cos(swayX),
        cz - halfH * Math.sin(swayX),
      );
    }

    // Sweeping striker mallet across the 7 chime tubes when played
    const sweepAngle =
      Math.sin(t * 1.6) * 0.14 +
      Math.sin(t * 4.4) * (0.68 * boost);
    const armMid = strikerArmLen * 0.5;
    strikerArm.setRot(0, 0, sweepAngle);
    strikerArm.setPos(
      cx - armMid * Math.sin(sweepAngle),
      strikerPivotY + armMid * Math.cos(sweepAngle),
      strikerZ,
    );

    const headX = cx - strikerArmLen * Math.sin(sweepAngle);
    const headY = strikerPivotY + strikerArmLen * Math.cos(sweepAngle);
    strikerHead.setPos(headX, headY, strikerZ);

    // Pulsing golden resonance ring tracking the striker head
    const pulse = 1 + 0.12 * Math.sin(t * 3.2) + boost * (0.55 + 0.35 * Math.abs(Math.sin(t * 9.5)));
    pulseRing.setPos(headX, headY, strikerZ - 0.02);
    pulseRing.setScale(pulse, pulse, pulse);
    pulseRing.setRot(0, Math.sin(t * 2.1) * 0.25, t * (0.6 + boost * 3.5));
  });
}
