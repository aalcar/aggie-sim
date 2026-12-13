/**
 * B38: T. Elliot Weier Redwood Grove Timber Amphitheater (UC Davis Arboretum).
 * Low cedar timber stage platform, tall carved redwood trailhead arch totem
 * with engraved copper grove crest, "Sequoia sempervirens" botanical boards,
 * semicircular split-redwood council ring benches, bobbing woodland lantern
 * bollards, and an interactive suspended bronze acoustic chime frame.
 *
 * Pure BuildingKit module — zero `'three'` imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B38_REDWOOD_GROVE_AMPHITHEATER',
  slug: 'b38_redwood_grove_amphitheater',
  name: 'T. Elliot Weier Redwood Grove Timber Amphitheater',
  district: 'ARBORETUM',
  campusId: null,
  origin: Object.freeze({ x: -42.00, z: 756.00, yaw: 0.3500 }),
  detailRadius: 170,
  architecturalStyle: 'Rustic Coast-Redwood Timber Stage & Split-Log Council Ring',
  references: Object.freeze([
    'https://arboretum.ucdavis.edu/redwood-grove',
    'https://localwiki.org/davis/T._Elliot_Weier_Redwood_Grove',
  ]),
});

/** @param {import('./types.js').BuildingKit} kit */
export function build(kit) {
  const m = kit.mats;
  const noSolid = { solid: false };

  // =========================================================================
  // 1. LOW CEDAR TIMBER STAGE PLATFORM & ACOUSTIC BACK WALL (lx: 0, lz: -2.2)
  // =========================================================================

  // 1-2. Redwood timber crib foundation & cedar plank stage deck
  kit.box(7.2, 0.28, 2.4, 0, 0.14, -2.2, m.espresso, noSolid);
  kit.box(6.9, 0.10, 2.2, 0, 0.33, -2.2, m.wood, noSolid);

  // 3-4. Inlaid light-cedar stage deck planks
  for (const pz of [-2.58, -1.78]) {
    kit.box(6.4, 0.03, 0.42, 0, 0.39, pz, m.woodLight, noSolid);
  }

  // 5-7. Front cedar step apron & flanking horizontal timber curb logs
  kit.box(4.4, 0.18, 0.56, 0, 0.09, -0.78, m.woodLight, noSolid);
  for (const sx of [-1, 1]) {
    kit.cyl(0.14, 0.14, 2.45, sx * 3.55, 0.26, -2.2, m.wood, {
      ...noSolid,
      rx: Math.PI / 2,
      segs: 12,
    });
  }

  // 8-12. Stacked split-log acoustic back wall, cap rail & corner timber posts
  for (const beamY of [0.64, 1.06]) {
    kit.box(6.6, 0.32, 0.34, 0, beamY, -3.26, m.wood, noSolid);
  }
  kit.box(6.8, 0.10, 0.42, 0, 1.38, -3.26, m.woodLight, noSolid);
  for (const sx of [-1, 1]) {
    kit.cyl(0.15, 0.17, 1.85, sx * 3.25, 0.925, -3.26, m.espresso, {
      ...noSolid,
      segs: 12,
    });
  }
  kit.collide(0, -3.26, 6.8, 0.44, 3.2);

  // =========================================================================
  // 2. CARVED REDWOOD ARBORETUM TRAILHEAD ARCH TOTEM & BOTANICAL BOARDS
  // =========================================================================

  // 13-20. Twin carved redwood totem trunks with plinths, copper bands & finials
  for (const sx of [-1, 1]) {
    const tx = sx * 1.68;
    const tz = -3.05;
    kit.box(0.76, 0.44, 0.76, tx, 0.22, tz, m.espresso, noSolid);
    kit.cyl(0.26, 0.34, 4.30, tx, 2.35, tz, m.wood, { ...noSolid, segs: 14 });
    kit.cyl(0.30, 0.30, 0.14, tx, 2.75, tz, m.copper, { ...noSolid, segs: 14 });
    kit.cone(0.32, 0.48, tx, 4.74, tz, m.woodLight, { ...noSolid, segs: 12 });
    kit.collide(tx, tz, 0.78, 0.78, 4.8);
  }

  // 21-23. Carved redwood trailhead arch, inner copper arch & cross-lintel
  kit.arch(3.56, 2.25, 0.44, 0.46, 0, 2.85, -3.05, m.wood, noSolid);
  kit.arch(3.16, 2.02, 0.12, 0.50, 0, 2.85, -3.05, m.copper, noSolid);
  kit.box(4.2, 0.28, 0.52, 0, 2.95, -3.05, m.espresso, noSolid);

  // 24-26. Engraved copper grove crest medallion & redwood crown emblem
  kit.cyl(0.50, 0.50, 0.08, 0, 4.55, -2.76, m.copper, {
    ...noSolid,
    rx: Math.PI / 2,
    segs: 20,
  });
  kit.ring(0.34, 0.48, 0, 4.55, -2.70, m.bronze, { ...noSolid, segs: 20 });
  kit.cone(0.18, 0.44, 0, 4.58, -2.68, m.goldMetal, { ...noSolid, segs: 10 });

  // Grove trailhead arch sign
  kit.sign('REDWOOD GROVE', 'T. ELLIOT WEIER • EST. 1936', 3.4, 0.72, 0, 3.40, -2.74, {
    bg: '#22150e',
    fg: '#f4c552',
    subColor: '#e8dcc8',
    border: '#b8643a',
    emissive: true,
  });

  // 27-30. Flanking "Sequoia sempervirens" botanical info boards
  const boardSpecs = [
    { sx: -1, sub: 'COAST REDWOOD • FOG BELT' },
    { sx: 1, sub: 'WEIER GROVE • EST. 1936' },
  ];
  for (const b of boardSpecs) {
    const bx = b.sx * 2.62;
    const bz = -2.55;
    const ry = -b.sx * 0.24;
    kit.box(0.14, 1.38, 0.14, bx, 0.85, bz, m.espresso, { ...noSolid, ry });
    kit.box(1.18, 0.72, 0.08, bx, 1.56, bz, m.copper, { ...noSolid, ry });
    kit.sign(
      'Sequoia sempervirens',
      b.sub,
      1.12,
      0.64,
      bx + Math.sin(ry) * 0.055,
      1.56,
      bz + Math.cos(ry) * 0.055,
      {
        ry,
        bg: '#16281c',
        fg: '#f0c869',
        subColor: '#dfeadb',
        border: '#8c6239',
        emissive: true,
      },
    );
    kit.collide(bx, bz, 1.12, 0.38, 1.9);
  }

  // =========================================================================
  // 3. CURVED SEMICIRCULAR SPLIT-REDWOOD LOG COUNCIL RING (lz: 0.4..2.8)
  // =========================================================================

  // 31-54. 8 split-log benches (4 inner tier + 4 outer tier) curving around stage
  const ringCz = -0.55;
  const benchTiers = [
    { radius: 2.50, angles: [0.52, 0.98], withCollider: true },
    { radius: 3.55, angles: [0.52, 0.96], withCollider: false },
  ];

  for (const tier of benchTiers) {
    for (const baseTheta of tier.angles) {
      for (const sx of [-1, 1]) {
        const theta = sx * baseTheta;
        const bx = tier.radius * Math.sin(theta);
        const bz = ringCz + tier.radius * Math.cos(theta);
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);

        // Split-log cedar seat plank
        kit.box(0.96, 0.14, 0.40, bx, 0.44, bz, m.woodLight, { ...noSolid, ry: theta });

        // Twin redwood log-stump supports along bench local X axis
        for (const end of [-0.32, 0.32]) {
          kit.cyl(
            0.12,
            0.14,
            0.38,
            bx + cosT * end,
            0.19,
            bz - sinT * end,
            m.espresso,
            { ...noSolid, segs: 10 },
          );
        }

        // Colliders kept strictly inside lz in [-3.5..2.0]
        if (tier.withCollider || bz <= 1.62) {
          kit.collide(bx, bz, 0, 0, 0.55, { circleRadius: 0.36 });
        }
      }
    }
  }

  // =========================================================================
  // 4. WARM WOODLAND LANTERN BOLLARDS WITH BOBBING GLOWING ORBS
  // =========================================================================

  // 55-66. 4 timber lantern bollards flanking stage steps & council ring entrance
  const bollardCoords = [
    { x: -2.95, z: -0.68, phase: 0.0 },
    { x: 2.95, z: -0.68, phase: 1.5 },
    { x: -2.85, z: 1.80, phase: 3.1 },
    { x: 2.85, z: 1.80, phase: 4.6 },
  ];

  /** @type {Array<{ orb: import('./types.js').MeshHandle, x: number, baseY: number, z: number, phase: number }>} */
  const lanternOrbs = [];

  for (const bc of bollardCoords) {
    kit.box(0.20, 0.96, 0.20, bc.x, 0.48, bc.z, m.espresso, noSolid);
    const orbBaseY = 1.15;
    const orb = kit.sphere(0.13, bc.x, orbBaseY, bc.z, m.ember, {
      dynamic: true,
      segs: 12,
      solid: false,
    });
    lanternOrbs.push({ orb, x: bc.x, baseY: orbBaseY, z: bc.z, phase: bc.phase });
    kit.cone(0.24, 0.22, bc.x, 1.40, bc.z, m.copper, { ...noSolid, segs: 8 });
    kit.collide(bc.x, bc.z, 0.28, 0.28, 1.5);
  }

  // =========================================================================
  // 5. SUSPENDED BRONZE WIND-CHIME FRAME (clear of lx: 0, lz: 3.4 approach)
  // =========================================================================

  const chimeX = 1.35;
  const chimeZ = 1.72;
  const chimeHangY = 2.32;

  // 67-69. Cedar chime gallows uprights & crossbeam
  for (const sx of [-1, 1]) {
    kit.cyl(0.075, 0.09, 2.35, chimeX + sx * 0.55, 1.175, chimeZ, m.wood, {
      ...noSolid,
      segs: 10,
    });
  }
  kit.box(1.42, 0.14, 0.18, chimeX, 2.38, chimeZ, m.espresso, noSolid);
  kit.collide(chimeX, chimeZ, 1.30, 0.34, 2.5);

  // 70-73. 3 suspended bronze chime tubes + central gold acoustic striker
  const chimeTubeSpecs = [
    { dx: -0.26, len: 0.68, mat: m.bronze, phase: 0.2 },
    { dx: 0.0, len: 0.84, mat: m.goldMetal, phase: 1.4 },
    { dx: 0.26, len: 0.62, mat: m.bronze, phase: 2.6 },
  ];

  /** @type {Array<{ handle: import('./types.js').MeshHandle, baseX: number, len: number, phase: number }>} */
  const chimeTubes = [];
  for (const ct of chimeTubeSpecs) {
    const baseX = chimeX + ct.dx;
    const handle = kit.cyl(
      0.042,
      0.042,
      ct.len,
      baseX,
      chimeHangY - ct.len * 0.5,
      chimeZ,
      ct.mat,
      { dynamic: true, segs: 12, solid: false },
    );
    chimeTubes.push({ handle, baseX, len: ct.len, phase: ct.phase });
  }

  const chimeStriker = kit.sphere(0.085, chimeX, 1.48, chimeZ, m.goldMetal, {
    dynamic: true,
    segs: 10,
    solid: false,
  });

  // Warm woodland amber architectural light
  kit.light(0xffbd6e, 1.55, 18, 0, 3.1, -1.3);

  // =========================================================================
  // 6. INTERACTION & AMBIENT GROVE ANIMATION
  // =========================================================================

  kit.interact({
    id: 'REDWOOD_ACOUSTIC_CHIME',
    lx: 0,
    ly: 0,
    lz: 3.4,
    radius: 3.3,
    holdDurationMs: 0,
    cooldownMs: 5000,
    label: 'Press E · Strike the Redwood Acoustic Chime',
    effect: 'CHIME',
    title: 'Redwood Grove Resonance',
    subtitle: 'Sequoia sempervirens Sanctuary',
    toast: 'Deep woody resonance echoes through the Coast Redwoods!',
    tone: 'gold',
  });

  kit.animate((s) => {
    const t = s.time;
    const boost = Math.max(0, Number(s.activeBoost) || 0);
    const night = Math.max(0, Number(s.nightFactor) || 0);

    // Gentle woodland lantern orb bob & soft ember pulse
    for (const lo of lanternOrbs) {
      const bob = Math.sin(t * 1.85 + lo.phase) * (0.032 + boost * 0.025);
      const pulse = 1 + 0.08 * night + Math.sin(t * 2.6 + lo.phase) * (0.06 + boost * 0.12);
      lo.orb.setPos(lo.x, lo.baseY + bob, lo.z);
      lo.orb.setScale(pulse, pulse, pulse);
    }

    // Gentle forest breeze & harmonic chime resonance on strike
    const swayAmp = 0.045 + boost * 0.24;
    const freq = 2.1 + boost * 4.4;
    for (const ct of chimeTubes) {
      const angle = Math.sin(t * freq + ct.phase) * swayAmp;
      const halfLen = ct.len * 0.5;
      ct.handle.setPos(
        ct.baseX + halfLen * Math.sin(angle),
        chimeHangY - halfLen * Math.cos(angle),
        chimeZ,
      );
      ct.handle.setRot(0, 0, angle);
    }

    const strikerAngle = Math.cos(t * (freq * 1.15)) * (0.06 + boost * 0.32);
    const strikerCord = 0.84;
    chimeStriker.setPos(
      chimeX + strikerCord * Math.sin(strikerAngle),
      chimeHangY - strikerCord * Math.cos(strikerAngle),
      chimeZ,
    );
  });
}
