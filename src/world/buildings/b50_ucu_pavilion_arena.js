import {arena} from './pavilion.js';
/**
 * B50: University Credit Union Center (The Pavilion) — Aggie Athletics West.
 *
 * Aggie Athletics Championship Arena Portal & Trophy Plaza:
 * soaring Aggie Navy & Gold steel championship entry arch, illuminated arena
 * glass box office bays, flanking Big West championship banner standards,
 * digital LED scoreboard marquee, and a monument plinth holding a giant
 * spinning bronze basketball framed by a golden Gunrock Mustang horseshoe crest.
 *
 * Pure BuildingKit module — zero `'three'` imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B50_UCU_PAVILION_ARENA',
  slug: 'b50_ucu_pavilion_arena',
  name: 'University Credit Union Center (The Pavilion)',
  district: 'ATHLETICS_WEST',
  campusId: 937,
  origin: Object.freeze({ x: -843.32, z: 9.65, yaw: 1.5600 }),
  detailRadius: 480,
  architecturalStyle: 'Aggie Athletics Championship Arena Portal & Trophy Plaza',
  references: Object.freeze([
    'https://ucdavisaggies.com/facilities/university-credit-union-center/1',
    'https://campusrecreation.ucdavis.edu/',
  ]),
});

/**
 * Builds the UCU Pavilion Championship Arena Portal & Trophy Plaza with deep
 * backward architectural returns to lz = -1.3m (solid: false) and all colliders
 * strictly inside lx in [-5.2 .. 5.2], lz in [0.1 .. 2.2].
 *
 * @param {import('./types.js').BuildingKit} kit
 */
export function build(kit) {
  arena(kit);
  const m = kit.mats;
  const noSolid = { solid: false };

  // =========================================================================
  // 1. TROPHY PLAZA APRON & COURT-INSPIRED ENTRY RUNNER
  // =========================================================================

  kit.box(10.4, 0.10, 3.50, 0, 0.05, 0.45, m.concrete, noSolid);
  kit.box(4.00, 0.03, 3.44, 0, 0.115, 0.42, m.navy, noSolid);
  kit.box(4.16, 0.02, 0.08, 0, 0.125, 2.12, m.gold, noSolid);
  kit.box(2.20, 0.02, 0.08, 0, 0.125, 1.24, m.gold, noSolid);

  // =========================================================================
  // 2. ARENA GLASS CONCOURSE, RETURN WING WALLS & ILLUMINATED BOX OFFICE BAYS
  // =========================================================================

  // Central arena concourse glass portal (anchored back to lz = -1.30m)
  kit.box(2.70, 3.60, 1.58, 0, 1.90, -0.51, m.concreteDark, noSolid);
  kit.box(2.44, 3.10, 0.12, 0, 1.85, 0.31, m.windowWarm, noSolid);
  kit.box(2.58, 3.30, 0.24, 0, 1.85, 0.43, m.glass, noSolid);
  kit.box(0.10, 3.32, 0.28, 0, 1.86, 0.44, m.steel, noSolid);
  kit.box(2.74, 0.18, 1.89, 0, 3.60, -0.355, m.darkMetal, noSolid);

  // Flanking left & right illuminated arena glass box office bays & side wing returns
  for (const sx of [-1, 1]) {
    const bx = sx * 3.10;
    kit.box(2.22, 0.18, 1.90, bx, 0.19, -0.35, m.concreteDark, noSolid);
    kit.box(2.16, 0.88, 1.88, bx, 0.72, -0.36, m.navy, noSolid);
    kit.box(2.28, 0.09, 1.98, bx, 1.20, -0.31, m.steel, noSolid);
    kit.box(2.18, 2.00, 1.56, bx, 2.22, -0.52, m.concreteDark, noSolid);
    kit.box(1.94, 1.86, 0.12, bx, 2.18, 0.22, m.windowWarm, noSolid);
    kit.box(2.08, 1.94, 0.32, bx, 2.22, 0.36, m.glass, noSolid);
    kit.box(2.30, 0.16, 2.05, bx, 3.26, -0.275, m.darkMetal, noSolid);
    kit.box(1.98, 0.08, 0.10, bx, 2.02, 0.54, m.gold, noSolid);

    // Outer side return wing wall socketing into UCU Center wall (lz = -1.30m)
    kit.box(0.36, 5.10, 1.92, sx * 4.32, 2.65, -0.34, m.concreteDark, noSolid);
    kit.box(0.42, 0.14, 1.98, sx * 4.32, 5.24, -0.34, m.steel, noSolid);
  }
  kit.collide(0, 0.36, 8.60, 0.48, 3.65);

  // =========================================================================
  // 3. SOARING AGGIE NAVY & GOLD STEEL CHAMPIONSHIP ENTRY ARCH
  // =========================================================================

  for (const sx of [-1, 1]) {
    const px = sx * 1.68;
    const pz = 1.12;
    kit.box(0.56, 0.90, 0.68, px, 0.55, pz, m.navy, noSolid);
    kit.box(0.62, 0.10, 0.74, px, 1.05, pz, m.goldMetal, noSolid);
    kit.box(0.42, 3.55, 0.50, px, 2.88, pz, m.steel, noSolid);
    kit.box(0.54, 0.14, 0.62, px, 4.62, pz, m.gold, noSolid);
    kit.cyl(0.06, 0.06, 1.05, px, 3.85, 0.74, m.steel, {
      ...noSolid,
      rx: 0.74,
      segs: 10,
    });
    // Concourse pier tie-backs extending from the arch piers to lz = -1.30m
    kit.box(0.54, 0.90, 2.12, px, 0.55, -0.24, m.navy, noSolid);
    kit.box(0.36, 3.60, 2.16, px, 2.84, -0.22, m.concreteDark, noSolid);
    kit.box(0.44, 0.24, 2.22, px, 4.62, -0.19, m.steel, noSolid);
    kit.collide(px, pz, 0.56, 0.68, 4.95);
  }

  // Soaring tri-layered championship arch ribs & steel portal crossbeam
  kit.arch(3.84, 2.68, 0.42, 0.52, 0, 4.66, 1.12, m.navy, noSolid);
  kit.arch(4.12, 2.88, 0.14, 0.58, 0, 4.72, 1.12, m.gold, noSolid);
  kit.arch(3.38, 2.34, 0.16, 0.40, 0, 4.60, 1.12, m.steel, noSolid);
  kit.box(4.06, 0.44, 0.54, 0, 4.52, 1.12, m.navy, noSolid);
  kit.box(4.20, 0.10, 0.62, 0, 4.78, 1.12, m.steel, noSolid);

  // =========================================================================
  // 4. FLANKING BIG WEST CHAMPIONSHIP BANNER STANDARDS (14 primitives)
  // =========================================================================

  for (const sx of [-1, 1]) {
    const fx = sx * 4.75;
    const fz = 1.25;
    kit.cyl(0.28, 0.34, 0.42, fx, 0.31, fz, m.concreteDark, { ...noSolid, segs: 12 });
    kit.cyl(0.14, 0.18, 0.22, fx, 0.63, fz, m.goldMetal, { ...noSolid, segs: 12 });
    kit.cyl(0.065, 0.08, 5.75, fx, 3.60, fz, m.steel, { ...noSolid, segs: 12 });
    kit.box(0.84, 0.08, 0.08, fx, 6.26, fz, m.goldMetal, noSolid);
    kit.sphere(0.13, fx, 6.56, fz, m.goldMetal, { ...noSolid, segs: 12 });
    kit.box(0.74, 2.25, 0.06, fx, 5.08, fz + 0.06, m.navy, noSolid);
    kit.box(0.66, 0.18, 0.08, fx, 5.65, fz + 0.07, m.goldMetal, noSolid);
    kit.collide(fx, fz, 0.70, 0.70, 6.50);
  }

  // =========================================================================
  // 5. MONUMENT PLINTH (lx: -3.4, lz: 1.1) — SPINNING BRONZE BASKETBALL
  //    & GOLDEN GUNROCK MUSTANG HORSESHOE CREST (15 primitives)
  // =========================================================================

  const mx = -3.4;
  const mz = 1.1;
  const trophyY = 2.24;

  // Stepped monument plinth & commemorative bronze plaque
  kit.box(1.12, 0.18, 0.84, mx, 0.19, mz, m.concreteDark, noSolid);
  kit.box(0.88, 0.96, 0.68, mx, 0.76, mz, m.navy, noSolid);
  kit.box(0.96, 0.10, 0.76, mx, 1.29, mz, m.goldMetal, noSolid);
  kit.box(0.60, 0.26, 0.06, mx, 0.80, mz + 0.36, m.bronze, noSolid);
  kit.cyl(0.055, 0.075, 0.42, mx, 1.55, mz, m.steel, { ...noSolid, segs: 12 });
  kit.collide(mx, mz, 1.12, 0.84, 3.10);

  // Giant spinning bronze basketball & inlaid seam rings (dynamic: true)
  const basketball = kit.sphere(0.44, mx, trophyY, mz, m.bronze, {
    dynamic: true,
    segs: 16,
    solid: false,
  });
  const seamEquator = kit.ring(0.436, 0.458, mx, trophyY, mz, m.darkMetal, {
    dynamic: true,
    rx: Math.PI / 2,
    segs: 24,
    solid: false,
  });
  const seamMeridian = kit.ring(0.436, 0.458, mx, trophyY, mz, m.darkMetal, {
    dynamic: true,
    segs: 24,
    solid: false,
  });

  // Golden Gunrock Mustang horseshoe crest framing the basketball (dynamic: true)
  const crestHalo = kit.ring(0.54, 0.65, mx, trophyY, mz, m.goldMetal, {
    dynamic: true,
    segs: 24,
    solid: false,
  });
  const horseshoeHeel = kit.box(0.44, 0.09, 0.10, mx, trophyY - 0.56, mz, m.goldMetal, {
    dynamic: true,
    solid: false,
  });
  const horseshoeLeftArm = kit.box(0.09, 0.52, 0.10, mx - 0.34, trophyY - 0.24, mz, m.goldMetal, {
    dynamic: true,
    rz: 0.28,
    solid: false,
  });
  const horseshoeRightArm = kit.box(0.09, 0.52, 0.10, mx + 0.34, trophyY - 0.24, mz, m.goldMetal, {
    dynamic: true,
    rz: -0.28,
    solid: false,
  });
  const horseshoeLeftCalk = kit.sphere(0.075, mx - 0.42, trophyY + 0.04, mz, m.gold, {
    dynamic: true,
    segs: 10,
    solid: false,
  });
  const horseshoeRightCalk = kit.sphere(0.075, mx + 0.42, trophyY + 0.04, mz, m.gold, {
    dynamic: true,
    segs: 10,
    solid: false,
  });
  const mustangCrestFin = kit.cone(0.14, 0.32, mx, trophyY + 0.78, mz, m.goldMetal, {
    dynamic: true,
    segs: 12,
    solid: false,
  });

  // =========================================================================
  // 6. DIGITAL LED SCOREBOARD MARQUEE, PARAPET RETURNS, SIGN, KIOSK & LIGHTS
  // =========================================================================

  // Upper concourse roof deck & parapet returns socketing back to lz = -1.30m
  kit.box(8.80, 0.24, 1.92, 0, 3.74, -0.34, m.concreteDark, noSolid);
  kit.box(8.80, 1.32, 1.62, 0, 4.50, -0.49, m.navy, noSolid);
  kit.box(8.92, 0.16, 1.70, 0, 5.22, -0.45, m.steel, noSolid);
  kit.box(5.26, 1.44, 2.16, 0, 5.20, -0.22, m.darkMetal, noSolid);
  kit.box(5.42, 0.14, 2.20, 0, 5.99, -0.20, m.steel, noSolid);

  kit.box(5.26, 1.44, 0.34, 0, 5.20, 1.38, m.darkMetal, noSolid);
  kit.box(5.42, 0.14, 0.42, 0, 5.99, 1.38, m.steel, noSolid);
  kit.box(0.14, 1.24, 0.08, -2.50, 5.20, 1.56, m.neonGold, noSolid);
  kit.box(0.14, 1.24, 0.08, 2.50, 5.20, 1.56, m.neonGold, noSolid);
  kit.box(0.70, 0.46, 0.08, -2.04, 5.20, 1.56, m.neonCyan, noSolid);
  kit.box(0.70, 0.46, 0.08, 2.04, 5.20, 1.56, m.neonCyan, noSolid);
  kit.box(4.74, 0.09, 0.08, 0, 5.79, 1.56, m.neonGold, noSolid);
  kit.box(4.74, 0.08, 0.08, 0, 4.60, 1.56, m.neonCyan, noSolid);

  const buzzerBeacon = kit.sphere(0.17, 0, 6.24, 1.38, m.neonGold, {
    dynamic: true,
    segs: 12,
    solid: false,
  });

  kit.sign('AGGIES HOME ARENA', 'UNIVERSITY CREDIT UNION CENTER • GO AGS!', 3.28, 0.94, 0, 5.20, 1.58, {
    bg: '#022851',
    fg: '#ffbf00',
    subColor: '#00e5ff',
    border: '#ffbf00',
    emissive: true,
  });

  // Right-side plaza game-day schedule LED kiosk (balances trophy plinth)
  kit.box(0.96, 0.16, 0.72, 3.4, 0.18, 1.1, m.concreteDark, noSolid);
  kit.box(0.82, 1.72, 0.56, 3.4, 1.12, 1.1, m.navy, noSolid);
  kit.box(0.64, 0.92, 0.08, 3.4, 1.32, 1.38, m.neonCyan, noSolid);
  kit.box(0.88, 0.10, 0.62, 3.4, 2.02, 1.1, m.goldMetal, noSolid);
  kit.collide(3.4, 1.1, 0.96, 0.72, 2.15);

  // Two architectural arena lights (portal arch wash + trophy plaza spot)
  kit.light(0xffd27a, 1.7, 18, 0, 4.2, 1.75);
  kit.light(0x6be5ff, 1.15, 13, -3.4, 3.4, 1.45);

  // =========================================================================
  // 7. INTERACTION & ANIMATION
  // =========================================================================

  kit.interact({
    id: 'PAVILION_OVERTIME_BUZZER',
    lx: 0,
    ly: 0,
    lz: 3.1,
    radius: 3.2,
    holdDurationMs: 0,
    cooldownMs: 6000,
    label: 'Press E · Sound the Overtime Buzzer',
    effect: 'SPEED_SURGE',
    title: 'UCU Pavilion Game-Winner!',
    subtitle: 'Aggie Athletics • Big West Arena',
    toast: 'BUZZZZ! Championship crowd hype triggers fast-break speed surge!',
    tone: 'gold',
    surgeSpeed: 14,
    surgeSeconds: 8,
  });

  let trophySpin = 0;

  /**
   * Place a sculpture piece at an X-offset rotated around the trophy Y-axis.
   * @param {import('./types.js').MeshHandle} handle
   * @param {number} dx
   * @param {number} dy
   * @param {number} c
   * @param {number} s
   * @param {number} bobY
   * @param {number} rz
   */
  function placeOrbit(handle, dx, dy, c, s, bobY, rz = 0) {
    handle.setPos(mx + dx * c, trophyY + dy + bobY, mz - dx * s);
    handle.setRot(0, trophySpin, rz);
  }

  kit.animate((s) => {
    const dt = Math.min(Math.max(s.dt, 0), 0.1);
    const boost = Math.max(0, Number(s.activeBoost) || 0);

    trophySpin += dt * (0.95 + boost * 4.5);
    const bobY = Math.sin(s.time * 2.1) * (0.03 + boost * 0.04);
    const cosY = Math.cos(trophySpin);
    const sinY = Math.sin(trophySpin);

    basketball.setPos(mx, trophyY + bobY, mz);
    basketball.setRot(0, trophySpin, 0);

    seamEquator.setPos(mx, trophyY + bobY, mz);
    seamEquator.setRot(Math.PI / 2, 0, 0);

    seamMeridian.setPos(mx, trophyY + bobY, mz);
    seamMeridian.setRot(0, trophySpin, 0);

    crestHalo.setPos(mx, trophyY + bobY, mz);
    crestHalo.setRot(0, trophySpin, 0);

    placeOrbit(horseshoeHeel, 0, -0.56, cosY, sinY, bobY, 0);
    placeOrbit(horseshoeLeftArm, -0.34, -0.24, cosY, sinY, bobY, 0.28);
    placeOrbit(horseshoeRightArm, 0.34, -0.24, cosY, sinY, bobY, -0.28);
    placeOrbit(horseshoeLeftCalk, -0.42, 0.04, cosY, sinY, bobY, 0);
    placeOrbit(horseshoeRightCalk, 0.42, 0.04, cosY, sinY, bobY, 0);
    placeOrbit(mustangCrestFin, 0, 0.78, cosY, sinY, bobY, 0);

    const pulse = 1 + Math.sin(s.time * (3.2 + boost * 9.0)) * (0.08 + boost * 0.16);
    buzzerBeacon.setPos(0, 6.24 + boost * 0.08, 1.38);
    buzzerBeacon.setScale(pulse, pulse, pulse);
  });
}
