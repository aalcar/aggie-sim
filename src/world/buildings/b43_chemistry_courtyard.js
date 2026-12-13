/**
 * B43: Chemistry Building Molecular Lattice Courtyard (UC Davis Physical Sciences).
 * Modernist precast concrete lab loggia with backlit periodic-table element tiles,
 * campus emergency eyewash/safety shower column, paired brushed-steel Dewar LN2
 * cryo cylinders with copper manifolds, and an elevated 3D atomic orbital sculpture.
 *
 * Pure BuildingKit module — zero `'three'` imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B43_CHEMISTRY_COURTYARD',
  slug: 'b43_chemistry_courtyard',
  name: 'Chemistry Building Molecular Lattice Courtyard',
  district: 'PHYSICAL_SCIENCES',
  campusId: 579,
  origin: Object.freeze({ x: -128.60, z: 387.92, yaw: 1.7895 }),
  detailRadius: 165,
  architecturalStyle: 'Modernist Concrete Lab Loggia & 3D Molecular Sculpture',
  references: Object.freeze([
    'https://chemistry.ucdavis.edu/',
    'https://campusmap.ucdavis.edu/',
  ]),
});

/**
 * Rotate local (x, y, z) by Three.js default Euler 'XYZ' order (Rz -> Ry -> Rx).
 * @param {number} x
 * @param {number} y
 * @param {number} z
 * @param {number} rx
 * @param {number} ry
 * @param {number} rz
 */
function rotateEulerXYZ(x, y, z, rx, ry, rz) {
  const cz = Math.cos(rz);
  const sz = Math.sin(rz);
  const x1 = x * cz - y * sz;
  const y1 = x * sz + y * cz;

  const cy = Math.cos(ry);
  const sy = Math.sin(ry);
  const x2 = x1 * cy + z * sy;
  const z2 = -x1 * sy + z * cy;

  const cx = Math.cos(rx);
  const sx = Math.sin(rx);
  return {
    x: x2,
    y: y1 * cx - z2 * sx,
    z: y1 * sx + z2 * cx,
  };
}

/** @param {import('./types.js').BuildingKit} kit */
export function build(kit) {
  const m = kit.mats;
  const noSolid = { solid: false };

  // =========================================================================
  // 1. MODERNIST PRECAST LAB LOGGIA (lx: -5..5, lz: -1.30..2.03)
  //    All colliders strictly at lz > 0; returns extend to lz = -1.30 { solid: false }
  // =========================================================================

  // 1-2. Concrete courtyard apron (extended to lz=-1.30) & dark-slate molecular runner
  kit.box(10.0, 0.10, 3.30, 0, 0.05, 0.35, m.concrete, noSolid);
  kit.box(4.60, 0.03, 1.56, 0, 0.115, 1.15, m.concreteDark, noSolid);

  // 3-7. Back modernist lab wall (extended to lz=-1.30) & flanking clean-lab windows
  kit.box(9.60, 3.80, 1.66, 0, 2.00, -0.47, m.concreteDark, noSolid);
  for (const sx of [-1, 1]) {
    kit.box(3.40, 2.20, 0.10, sx * 2.85, 1.85, 0.38, m.windowWarm, noSolid);
    kit.box(3.46, 2.26, 0.06, sx * 2.85, 1.85, 0.44, m.glass, noSolid);
    kit.box(0.36, 0.22, 3.15, sx * 4.82, 0.21, 0.275, m.concreteDark, noSolid);
    kit.box(0.28, 3.90, 2.03, sx * 4.86, 1.95, -0.285, m.concrete, noSolid);
  }

  // 8-11. Precast concrete vertical sun-fin ribs framing the three lab bays (to lz=-1.30)
  for (const fx of [-4.65, -1.10, 1.10, 4.65]) {
    kit.box(0.34, 3.90, 2.03, fx, 1.95, -0.285, m.concrete, noSolid);
  }

  // 12-19. Front loggia colonnade columns, plinth collars & soffit return beams (to lz=-1.30)
  for (const cx of [-4.65, -2.15, 2.15, 4.65]) {
    kit.cyl(0.16, 0.18, 3.70, cx, 1.95, 1.85, m.concrete, { ...noSolid, segs: 12 });
    kit.box(0.42, 0.16, 0.42, cx, 0.18, 1.85, m.concreteDark, noSolid);
    kit.box(0.34, 0.20, 3.15, cx, 3.64, 0.275, m.concrete, noSolid);
  }

  // 20-23. Cantilevered roof slab, soffits, upper spandrel cheeks, parapet & marquee backing
  kit.box(10.0, 0.28, 3.33, 0, 3.88, 0.365, m.concrete, noSolid);
  kit.box(9.40, 0.04, 2.40, 0, 3.72, -0.10, m.concreteDark, noSolid);
  kit.box(9.40, 0.04, 0.59, 0, 3.72, 1.555, m.concreteDark, noSolid);
  kit.box(10.08, 0.10, 0.10, 0, 3.98, 2.02, m.steel, noSolid);
  kit.box(5.40, 0.88, 0.14, 0, 4.44, 1.92, m.darkMetal, noSolid);
  kit.box(8.80, 0.05, 0.14, 0, 3.72, 1.18, m.neonCyan, noSolid);
  kit.box(9.96, 0.86, 1.80, 0, 4.45, -0.40, m.concrete, noSolid);
  kit.box(10.04, 0.08, 1.84, 0, 4.92, -0.40, m.steel, noSolid);
  for (const sx of [-1, 1]) {
    kit.box(0.36, 0.86, 3.32, sx * 4.82, 4.45, 0.36, m.concrete, noSolid);
    kit.box(0.40, 0.08, 3.36, sx * 4.82, 4.92, 0.36, m.darkMetal, noSolid);
  }

  // =========================================================================
  // 2. BACKLIT PERIODIC-TABLE ELEMENT TILES (Au, Cu, Ag, C, H, O)
  // =========================================================================

  // 24-26. Dark-metal periodic wall frame & upper/lower brushed-steel busbars
  kit.box(2.04, 1.44, 0.10, 0, 2.22, 0.42, m.darkMetal, noSolid);
  kit.box(1.96, 0.05, 0.08, 0, 2.91, 0.46, m.steel, noSolid);
  kit.box(1.96, 0.05, 0.08, 0, 1.53, 0.46, m.steel, noSolid);

  // 27-32. Six backlit periodic-table tile housings + emissive element signs
  const elements = [
    { sym: 'H', sub: '1 • HYDROGEN', x: -0.62, y: 2.51, mat: m.neonCyan, bg: '#0c2738', fg: '#66f0ff', border: '#00d8ff' },
    { sym: 'C', sub: '6 • CARBON', x: 0.00, y: 2.51, mat: m.neonCyan, bg: '#111b29', fg: '#f4f8ff', border: '#6ee7ff' },
    { sym: 'O', sub: '8 • OXYGEN', x: 0.62, y: 2.51, mat: m.neonCyan, bg: '#0d2636', fg: '#7ae8ff', border: '#00d8ff' },
    { sym: 'Cu', sub: '29 • COPPER', x: -0.62, y: 1.93, mat: m.copper, bg: '#2c170f', fg: '#ffb07a', border: '#d97845' },
    { sym: 'Ag', sub: '47 • SILVER', x: 0.00, y: 1.93, mat: m.steel, bg: '#1b222c', fg: '#e6eef7', border: '#b8c4d0' },
    { sym: 'Au', sub: '79 • GOLD', x: 0.62, y: 1.93, mat: m.neonGold, bg: '#281f0b', fg: '#ffd652', border: '#f0b92b' },
  ];

  for (const el of elements) {
    kit.box(0.56, 0.48, 0.08, el.x, el.y, 0.46, el.mat, noSolid);
    kit.sign(el.sym, el.sub, 0.54, 0.45, el.x, el.y, 0.50, {
      bg: el.bg,
      fg: el.fg,
      subColor: '#d9e6f2',
      border: el.border,
      emissive: true,
    });
  }

  // =========================================================================
  // 3. YELLOW CAMPUS EMERGENCY EYEWASH / SAFETY SHOWER COLUMN
  // =========================================================================

  // 33-42. Base flange, vertical gold safety column, eyewash bowl, push handle, drench head & beacon
  kit.box(0.36, 0.06, 0.36, -3.45, 0.13, 1.38, m.steel, noSolid);
  kit.cyl(0.055, 0.065, 2.35, -3.45, 1.32, 1.38, m.gold, { ...noSolid, segs: 12 });
  kit.cyl(0.03, 0.03, 0.24, -3.45, 1.05, 1.48, m.gold, { ...noSolid, rx: Math.PI / 2, segs: 10 });
  kit.cyl(0.19, 0.09, 0.12, -3.45, 1.12, 1.58, m.steel, { ...noSolid, segs: 14 });
  kit.box(0.18, 0.04, 0.04, -3.45, 1.18, 1.58, m.gold, noSolid);
  kit.box(0.14, 0.10, 0.03, -3.26, 1.12, 1.58, m.hotRed, noSolid);
  kit.cyl(0.04, 0.04, 0.28, -3.45, 2.48, 1.48, m.gold, { ...noSolid, rx: Math.PI / 2, segs: 10 });
  kit.cyl(0.05, 0.19, 0.18, -3.45, 2.38, 1.60, m.gold, { ...noSolid, segs: 14 });
  kit.box(0.16, 0.20, 0.03, -3.28, 1.98, 1.48, m.steel, noSolid);
  kit.cyl(0.07, 0.07, 0.12, -3.45, 2.55, 1.38, m.canopyGreen, { ...noSolid, segs: 12 });

  // =========================================================================
  // 4. PAIRED BRUSHED-STEEL DEWAR LN2 CRYO CYLINDERS & COPPER MANIFOLDS
  // =========================================================================

  // 43. Cryo containment pad
  kit.box(1.56, 0.08, 0.92, 3.48, 0.14, 1.32, m.concreteDark, noSolid);

  // 44-53. Twin brushed-steel LN2 Dewar vessels with domed shoulders, guard collars & cryo rings
  for (const dx of [3.12, 3.84]) {
    kit.cyl(0.28, 0.28, 0.16, dx, 0.26, 1.32, m.darkMetal, { ...noSolid, segs: 16 });
    kit.cyl(0.27, 0.27, 1.24, dx, 0.96, 1.32, m.steel, { ...noSolid, segs: 16 });
    kit.sphere(0.27, dx, 1.58, 1.32, m.steel, { ...noSolid, sy: 0.45, segs: 14 });
    kit.cyl(0.22, 0.22, 0.18, dx, 1.74, 1.32, m.darkMetal, { ...noSolid, segs: 14 });
    kit.cyl(0.276, 0.276, 0.07, dx, 0.52, 1.32, m.neonCyan, { ...noSolid, segs: 16 });
  }

  // 54-60. Copper manifold bridge, risers, central valve wheel, gauge box & cryo vent nozzle
  kit.cyl(0.032, 0.032, 0.92, 3.48, 1.92, 1.32, m.copper, { ...noSolid, rz: Math.PI / 2, segs: 10 });
  kit.cyl(0.025, 0.025, 0.26, 3.12, 1.80, 1.32, m.copper, { ...noSolid, segs: 10 });
  kit.cyl(0.025, 0.025, 0.26, 3.84, 1.80, 1.32, m.copper, { ...noSolid, segs: 10 });
  kit.cyl(0.07, 0.07, 0.05, 3.48, 2.02, 1.36, m.copper, { ...noSolid, rx: Math.PI / 2, segs: 12 });
  kit.box(0.24, 0.22, 0.14, 3.48, 2.16, 1.30, m.darkMetal, noSolid);
  kit.cyl(0.03, 0.03, 0.56, 3.48, 1.64, 1.32, m.copper, { ...noSolid, segs: 10 });
  kit.cone(0.11, 0.22, 3.48, 0.29, 1.68, m.steel, { ...noSolid, segs: 12 });

  // =========================================================================
  // 5. ELEVATED ROTATING 3D ATOMIC ORBITAL SCULPTURE
  // =========================================================================

  const atomY = 6.25;
  const atomZ = 1.22;

  // 61-64. Roof sculpture plinth (extended to lz=-1.30), twin support struts & hub collar
  kit.box(1.50, 0.22, 3.17, 0, 4.13, 0.285, m.concreteDark, noSolid);
  kit.cyl(0.045, 0.065, 1.15, -0.36, 4.72, atomZ, m.steel, { ...noSolid, rz: -0.28, segs: 10 });
  kit.cyl(0.045, 0.065, 1.15, 0.36, 4.72, atomZ, m.steel, { ...noSolid, rz: 0.28, segs: 10 });
  kit.cyl(0.24, 0.30, 0.14, 0, 5.18, atomZ, m.darkMetal, { ...noSolid, segs: 14 });

  // 65-67. Dynamic central atomic nucleus cluster
  const nucleusCore = kit.sphere(0.26, 0, atomY, atomZ, m.neonCyan, {
    ...noSolid,
    dynamic: true,
    segs: 16,
  });
  const nucleonGold = kit.sphere(0.16, 0.12, atomY + 0.07, atomZ + 0.08, m.goldMetal, {
    ...noSolid,
    dynamic: true,
    segs: 12,
  });
  const nucleonGlow = kit.sphere(0.16, -0.12, atomY - 0.07, atomZ - 0.08, m.neonGold, {
    ...noSolid,
    dynamic: true,
    segs: 12,
  });

  // 68-70. Three angled 3D orbital rings
  const orbitalRings = [
    {
      mesh: kit.ring(0.98, 1.08, 0, atomY, atomZ, m.neonCyan, { ...noSolid, dynamic: true, segs: 32 }),
      radius: 1.03,
      rx: 0.55,
      rySpeed: 0.45,
      rz: 0.25,
      electronSpeed: 1.45,
    },
    {
      mesh: kit.ring(0.98, 1.08, 0, atomY, atomZ, m.goldMetal, { ...noSolid, dynamic: true, segs: 32 }),
      radius: 1.03,
      rx: -0.58,
      rySpeed: -0.52,
      rz: 1.05,
      electronSpeed: -1.70,
    },
    {
      mesh: kit.ring(1.12, 1.22, 0, atomY, atomZ, m.steel, { ...noSolid, dynamic: true, segs: 32 }),
      radius: 1.17,
      rx: 1.22,
      rySpeed: 0.34,
      rz: -0.82,
      electronSpeed: 1.25,
    },
  ];

  // 71-76. Six orbiting neonCyan & goldMetal electron spheres (two per orbital plane)
  const electrons = [
    { mesh: kit.sphere(0.11, 1.03, atomY, atomZ, m.neonCyan, { ...noSolid, dynamic: true, segs: 12 }), ringIdx: 0, phase: 0 },
    { mesh: kit.sphere(0.11, -1.03, atomY, atomZ, m.goldMetal, { ...noSolid, dynamic: true, segs: 12 }), ringIdx: 0, phase: Math.PI },
    { mesh: kit.sphere(0.11, 1.03, atomY, atomZ, m.neonCyan, { ...noSolid, dynamic: true, segs: 12 }), ringIdx: 1, phase: 1.1 },
    { mesh: kit.sphere(0.11, -1.03, atomY, atomZ, m.goldMetal, { ...noSolid, dynamic: true, segs: 12 }), ringIdx: 1, phase: 1.1 + Math.PI },
    { mesh: kit.sphere(0.10, 1.17, atomY, atomZ, m.neonCyan, { ...noSolid, dynamic: true, segs: 12 }), ringIdx: 2, phase: 2.2 },
    { mesh: kit.sphere(0.10, -1.17, atomY, atomZ, m.goldMetal, { ...noSolid, dynamic: true, segs: 12 }), ringIdx: 2, phase: 2.2 + Math.PI },
  ];

  // =========================================================================
  // 6. MARQUEE SIGN, WASH LIGHT, BOUNDED COLLIDERS & INTERACTION
  // =========================================================================

  kit.sign('CHEMISTRY', 'MOLECULAR SCIENCES LAB LOGGIA', 5.2, 0.84, 0, 4.44, 2.01, {
    bg: '#0c1b2e',
    fg: '#ffd24c',
    subColor: '#7be8ff',
    border: '#00d8ff',
    emissive: true,
  });

  kit.light(0x66e8ff, 1.7, 18, 0, 3.4, 2.0);

  // All colliders strictly inside lx in [-5.2..5.2], lz in [0.1..2.2]
  kit.collide(0, 0.42, 9.8, 0.56, 4.0);
  kit.collide(-4.65, 1.85, 0.48, 0.48, 3.8);
  kit.collide(4.65, 1.85, 0.48, 0.48, 3.8);
  kit.collide(-2.15, 1.85, 0.44, 0.44, 3.8);
  kit.collide(2.15, 1.85, 0.44, 0.44, 3.8);
  kit.collide(-3.45, 1.48, 0.44, 0.54, 2.6);
  kit.collide(3.48, 1.38, 1.56, 0.96, 2.2);

  kit.interact({
    id: 'CHEM_LN2_SURGE',
    lx: 0,
    ly: 0,
    lz: 3.1,
    radius: 3.2,
    holdDurationMs: 800,
    cooldownMs: 6500,
    label: 'Hold E · Vent Liquid-Nitrogen Cryo Surge',
    effect: 'SPEED_SURGE',
    title: 'LN₂ Superconductor Boost',
    subtitle: 'UC Davis Department of Chemistry',
    toast: 'PSSSHT! Cryogenic thruster boost chilled the frame for top speed!',
    tone: 'cyan',
    surgeSpeed: 14,
    surgeSeconds: 8,
  });

  // =========================================================================
  // 7. ATOMIC ORBITAL SCULPTURE ANIMATION
  // =========================================================================

  let orbitalClock = 0;

  kit.animate((s) => {
    const dt = Math.min(Math.max(s.dt, 0), 0.1);
    const boost = Math.max(0, Number(s.activeBoost) || 0);
    orbitalClock += dt * (1 + boost * 4.5);

    const nucScale = 1 + (0.06 + boost * 0.24) * (0.5 + 0.5 * Math.sin(s.time * (3.2 + boost * 6.0)));
    nucleusCore.setScale(nucScale, nucScale, nucScale);
    nucleusCore.setRot(orbitalClock * 0.4, orbitalClock * 0.7, 0);

    const n1 = rotateEulerXYZ(0.12, 0.07, 0.08, orbitalClock * 0.9, orbitalClock * 1.1, 0);
    nucleonGold.setPos(n1.x, atomY + n1.y, atomZ + n1.z);
    nucleonGold.setRot(orbitalClock, orbitalClock * 0.5, 0);

    const n2 = rotateEulerXYZ(-0.12, -0.07, -0.08, orbitalClock * 0.9, orbitalClock * 1.1, 0);
    nucleonGlow.setPos(n2.x, atomY + n2.y, atomZ + n2.z);
    nucleonGlow.setRot(-orbitalClock, orbitalClock * 0.6, 0);

    const ringOrientations = orbitalRings.map((ring) => {
      const rx = ring.rx + Math.sin(orbitalClock * 0.35) * 0.08;
      const ry = orbitalClock * ring.rySpeed;
      const rz = ring.rz;
      ring.mesh.setRot(rx, ry, rz);
      return { rx, ry, rz, radius: ring.radius, speed: ring.electronSpeed };
    });

    for (const el of electrons) {
      const o = ringOrientations[el.ringIdx];
      const theta = el.phase + orbitalClock * o.speed;
      const localX = o.radius * Math.cos(theta);
      const localY = o.radius * Math.sin(theta);
      const pos = rotateEulerXYZ(localX, localY, 0, o.rx, o.ry, o.rz);
      el.mesh.setPos(pos.x, atomY + pos.y, atomZ + pos.z);
    }
  });
}
