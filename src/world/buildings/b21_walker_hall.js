/** Walker Hall Graduate Center. The main volumes stream with walker.js. */
/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B21_WALKER_HALL',
  slug: 'b21_walker_hall',
  name: 'Walker Hall (1927 Historic Graduate Center Promenade)',
  district: 'CENTRAL_CAMPUS',
  campusId: 179,
  origin: Object.freeze({ x: -73.81, z: 258.56, yaw: 0.2197 }),
  detailRadius: 240,
  architecturalStyle: 'Historic stucco, steel and timber renewal',
  references: Object.freeze([
    'https://grad.ucdavis.edu/walker-hall',
    'https://lmsarch.rubymuse.com/projects/uc-davis-walker-hall-graduate-student-center',
    'https://leadership.ucdavis.edu/news/spring-update-raises-added-state-support-more',
    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/100615/42415',
  ]),
});

const BELL_PIVOT = Object.freeze({ x: -2.55, y: 3.60, z: 1.45 });
const CLAPPER_DY = -0.48;

/** @param {import('./types.js').BuildingKit} kit */
export function build(kit) {
  const m=kit.mats, noSolid={solid:false};
  for(const x of [0,-63]){
    kit.box(16,.075,4.8,x,.035,1.35,m.concrete,noSolid);
    for(const side of [-1,1]){
      kit.sign('WALKER HALL', '', 2.14,.33,x+6.1*side,3.31,.17,
        {bg:'#29353d',fg:'#fff6e3'});
    }
    for(let i=-9;i<=9;i++){
      kit.sphere(.23,x+i*.49,.52,1.05,m.pubGreen,{segs:6,sy:.76,solid:false});
    }
  }
  kit.sign('GRADUATE CENTER','',4,.46,-15.75,4.12,-21.45,{bg:'#e5d7be',fg:'#2f3538'});
  // Retain the espresso and bell interactions on the east terrace.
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
