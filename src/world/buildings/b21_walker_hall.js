/**
 * Walker Hall (1927 Historic Graduate Center Promenade) — Architectural Module B21.
 *
 * Originally built in 1927 as the Agricultural Engineering Building and
 * transformed in 2021 by Leddy Maytum Stacy Architects into UC Davis's
 * LEED Platinum Graduate Center along Walker Promenade. Pairs a classical
 * limestone-trimmed arched brick loggia portal with a modern cedar-and-steel
 * shade pergola, outdoor dissertation espresso bar, and swinging bronze
 * thesis-defense bell.
 *
 * Pure JS module with zero `'three'` imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B21_WALKER_HALL',
  slug: 'b21_walker_hall',
  name: 'Walker Hall (1927 Historic Graduate Center Promenade)',
  district: 'CENTRAL_CAMPUS',
  campusId: 179,
  origin: Object.freeze({ x: -73.81, z: 258.56, yaw: 0.2197 }),
  detailRadius: 240,
  architecturalStyle: '1927 Beaux-Arts Classical Revival & Modernist Renewal',
  references: Object.freeze([
    'https://grad.ucdavis.edu/walker-hall',
    'https://localwiki.org/davis/Walker_Hall',
  ]),
});

const BELL_PIVOT = Object.freeze({ x: -2.55, y: 3.60, z: 1.45 });
const CLAPPER_DY = -0.48;

/**
 * Builds the Walker Hall Graduate Center Promenade with all plinths, brick piers,
 * wing walls, pergola beams, louvers, and upper cornice returns socketed to
 * `lz = -1.2m` inside the parent building (zero air gaps, zero colliders at `lz <= 0`).
 *
 * @param {import('./types.js').BuildingKit} kit
 */
export function build(kit) {
  const m = kit.mats;
  const noSolid = { solid: false };

  // ---------------------------------------------------------------------------
  // 1. Promenade Limestone Apron & 1927 Arched Brick Loggia Portal
  // ---------------------------------------------------------------------------
  // Apron extends from front edge (lz = 2.35) back to lz = -1.20 (depth 3.55, center 0.575)
  kit.box(8.60, 0.10, 3.55, 0, 0.05, 0.575, m.stuccoTrim, noSolid);

  // Brick & limestone portal backing wall socketed to lz = -1.20 (non-solid behind wall)
  kit.box(4.44, 3.76, 1.36, 0, 1.98, -0.52, m.brick, noSolid);

  // Recessed glazed Graduate Center entry wall behind the loggia arch (collider strictly at lz > 0)
  kit.box(2.64, 3.20, 0.12, 0, 1.70, 0.20, m.windowWarm, { solid: true, collideH: 3.6 });
  kit.box(0.08, 2.40, 0.06, 0, 1.30, 0.28, m.darkMetal, noSolid);
  kit.box(2.60, 0.08, 0.08, 0, 2.46, 0.28, m.darkMetal, noSolid);

  // Flanking 1927 brick portal piers with limestone plinths and capitals socketed to lz = -1.20
  for (const sx of [-1, 1]) {
    const px = sx * 1.72;
    kit.box(0.88, 0.36, 2.29, px, 0.28, -0.055, m.stuccoTrim, noSolid);
    kit.box(0.76, 3.00, 2.23, px, 1.96, -0.085, m.brick, noSolid);
    kit.collide(px, 0.62, 0.76, 0.82, 3.8);
    kit.box(0.90, 0.16, 2.30, px, 3.54, -0.05, m.stuccoTrim, noSolid);
  }

  // Classical limestone-trimmed arched brick loggia, entablature & upper pediment return
  kit.arch(2.68, 1.12, 0.34, 2.20, 0, 2.42, -0.10, m.brick, noSolid);
  kit.arch(2.76, 1.16, 0.12, 0.12, 0, 2.42, 1.02, m.stuccoTrim, noSolid);
  kit.box(0.26, 0.34, 0.16, 0, 3.48, 1.04, m.stuccoTrim, noSolid);
  kit.box(4.44, 0.24, 2.35, 0, 3.74, -0.025, m.stuccoTrim, noSolid);
  kit.box(4.56, 0.66, 2.16, 0, 4.19, -0.12, m.brick, noSolid);
  kit.box(4.74, 0.20, 2.26, 0, 4.62, -0.07, m.stuccoTrim, noSolid);
  kit.gable(4.56, 0.72, 2.04, 0, 4.72, -0.18, m.brick, noSolid);

  // ---------------------------------------------------------------------------
  // 2. Modern Cedar-and-Steel Graduate Center Shade Pergola & Signboard
  // ---------------------------------------------------------------------------
  // Side brick/limestone return wing piers behind rear pergola posts (lz in [-1.20 .. 0.36])
  for (const px of [-4.10, 4.10]) {
    kit.box(0.46, 0.36, 1.56, px, 0.28, -0.42, m.stuccoTrim, noSolid);
    kit.box(0.38, 3.46, 1.56, px, 2.19, -0.42, m.brick, noSolid);
    for (const pz of [0.42, 2.12]) {
      kit.box(0.20, 3.82, 0.20, px, 2.01, pz, m.darkMetal, { solid: true, collideH: 3.9 });
    }
    kit.box(0.16, 0.22, 3.43, px, 3.92, 0.515, m.steel, noSolid);
  }
  // Rear ledger header socketed to lz = -1.20 and front steel fascia beam
  kit.box(8.50, 0.22, 1.70, 0, 3.92, -0.35, m.steel, noSolid);
  kit.box(8.50, 0.22, 0.16, 0, 3.92, 2.12, m.steel, noSolid);

  // Seven warm cedar overhead shade louvers extended back to lz = -1.20
  for (const lx of [-3.3, -2.2, -1.1, 0, 1.1, 2.2, 3.3]) {
    kit.box(0.12, 0.18, 3.46, lx, 4.08, 0.53, m.woodLight, noSolid);
  }

  // Mounting backing plate & Walker Hall Graduate Center marquee sign
  kit.box(5.12, 0.96, 0.06, 0, 3.90, 2.15, m.darkMetal, noSolid);
  kit.sign('WALKER HALL', 'GRADUATE CENTER • EST. 1927', 5.0, 0.9, 0, 3.9, 2.2);

  // ---------------------------------------------------------------------------
  // 3. Outdoor Dissertation Espresso Bar (east bay: lx in [1.12 .. 2.98])
  // ---------------------------------------------------------------------------
  const barX = 2.05;
  const barZ = 1.52;
  kit.box(1.76, 0.88, 0.64, barX, 0.54, barZ, m.darkMetal, { solid: true, collideH: 1.4 });
  kit.box(1.66, 0.74, 0.04, barX, 0.52, 1.85, m.woodLight, noSolid);
  kit.box(1.86, 0.08, 0.74, barX, 1.02, barZ, m.wood, noSolid);

  // Dual-group espresso machine, copper boiler crown, grinder hopper & ceramic cups
  kit.box(0.68, 0.36, 0.42, 1.78, 1.24, 1.46, m.steel, noSolid);
  kit.box(0.70, 0.06, 0.44, 1.78, 1.45, 1.46, m.copper, noSolid);
  kit.box(0.56, 0.14, 0.08, 1.78, 1.24, 1.69, m.darkMetal, noSolid);
  kit.cyl(0.11, 0.07, 0.26, 1.32, 1.19, 1.48, m.espresso, { segs: 12, solid: false });
  kit.cyl(0.055, 0.04, 0.09, 2.34, 1.105, 1.62, m.white, { segs: 10, solid: false });
  kit.cyl(0.055, 0.04, 0.09, 2.54, 1.105, 1.56, m.white, { segs: 10, solid: false });
  kit.cyl(0.06, 0.045, 0.10, 2.72, 1.11, 1.64, m.stuccoTrim, { segs: 10, solid: false });

  // ---------------------------------------------------------------------------
  // 4. Suspended Bronze Thesis-Defense Bell (west bay: lx = -2.55, lz = 1.45)
  // ---------------------------------------------------------------------------
  kit.box(0.14, 0.12, 3.33, BELL_PIVOT.x, 3.76, 0.465, m.darkMetal, noSolid);
  kit.cyl(0.035, 0.035, 0.46, BELL_PIVOT.x, BELL_PIVOT.y, BELL_PIVOT.z, m.bronze, {
    rz: Math.PI / 2,
    segs: 10,
    solid: false,
  });

  /** @type {Array<{ dy: number, handle: import('./types.js').MeshHandle }>} */
  const bellParts = [
    {
      dy: -0.07,
      handle: kit.box(0.30, 0.09, 0.14, BELL_PIVOT.x, BELL_PIVOT.y - 0.07, BELL_PIVOT.z, m.darkMetal, {
        dynamic: true,
        solid: false,
      }),
    },
    {
      dy: -0.24,
      handle: kit.cyl(0.14, 0.22, 0.28, BELL_PIVOT.x, BELL_PIVOT.y - 0.24, BELL_PIVOT.z, m.bronze, {
        segs: 16,
        dynamic: true,
        solid: false,
      }),
    },
    {
      dy: -0.42,
      handle: kit.cyl(0.22, 0.28, 0.10, BELL_PIVOT.x, BELL_PIVOT.y - 0.42, BELL_PIVOT.z, m.goldMetal, {
        segs: 16,
        dynamic: true,
        solid: false,
      }),
    },
  ];
  const clapper = kit.sphere(0.065, BELL_PIVOT.x, BELL_PIVOT.y + CLAPPER_DY, BELL_PIVOT.z, m.gold, {
    segs: 10,
    dynamic: true,
    solid: false,
  });

  // ---------------------------------------------------------------------------
  // 5. Warm Promenade Light, Interaction & Animation
  // ---------------------------------------------------------------------------
  kit.light(0xffc978, 2.0, 16, 0, 3.45, 1.65);

  kit.interact({
    id: 'WALKER_GRAD_ESPRESSO',
    lx: 0,
    lz: 4.2,
    radius: 3.8,
    holdDurationMs: 900,
    effect: 'CAFFEINE',
    label: 'Hold E: Pour Graduate Center Dissertation Espresso (+25% Speed)',
    title: '🎓 THESIS DEFENSE FUEL!',
    subtitle: '1927 Walker Hall Graduate Center • +25% Speed Boost',
    toast: '☕ Double-shot Walker Hall Graduate Center espresso — thesis defended and bike flying!',
    tone: 'gold',
  });

  kit.animate((s) => {
    const boost = s.activeBoost || 0;
    const amp = 0.10 + 0.34 * boost;
    const freq = 2.6 + 3.4 * boost;
    const theta = amp * Math.sin(s.time * freq);

    for (const part of bellParts) {
      part.handle.setPos(
        BELL_PIVOT.x,
        BELL_PIVOT.y + part.dy * Math.cos(theta),
        BELL_PIVOT.z + part.dy * Math.sin(theta),
      );
      part.handle.setRot(theta, 0, 0);
    }

    const clapperTheta = theta * 1.25 + 0.12 * Math.sin(s.time * 6.4);
    clapper.setPos(
      BELL_PIVOT.x,
      BELL_PIVOT.y + CLAPPER_DY * Math.cos(clapperTheta),
      BELL_PIVOT.z + CLAPPER_DY * Math.sin(clapperTheta),
    );
    clapper.setRot(clapperTheta, 0, 0);
  });
}
