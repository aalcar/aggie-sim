/**
 * 1926 Sacramento Valley Station Forecourt Rotunda — Architect 07.
 * Inspired by Bliss & Faville's 1926 Renaissance Revival / Beaux-Arts
 * Southern Pacific Depot at 401 I Street, Sacramento.
 *
 * Placement & Clearance:
 * - Origin: world (21620.99, -4731.03), yaw 0 (aligns with SAC).
 * - Forecourt slab top is at ly = 0.06; main hall spans lz <= 11.5;
 *   forecourt lamps stand at (7, 17) and (21, 17); FENCER at (-13, 34);
 *   STOPS[1] at (0, 44).
 * - All solid structures & colliders stay strictly inside
 *   lx in [15.0 .. 21.0], lz in [14.0 .. 18.0].
 */

export const META = Object.freeze({
  id: 'B07_SACRAMENTO_VALLEY_STATION',
  slug: 'b07_sacramento_valley_station',
  name: '1926 Sacramento Valley Station Forecourt Rotunda',
  district: 'RAIL_CORRIDOR',
  campusId: null,
  origin: { x: 21620.99, z: -4731.03, yaw: 0 },
  detailRadius: 340,
  architecturalStyle: '1926 Bliss & Faville Renaissance / Beaux-Arts Revival',
  references: [
    'https://www.greatamericanstations.com/stations/sacramento-ca-sac/',
    'https://en.wikipedia.org/wiki/Sacramento_Valley_Station',
  ],
});

/** @param {import('./types.js').BuildingKit} kit */
export function build(kit) {
  const S = { solid: false };
  const DYN = { solid: false, dynamic: true };

  // ---------------------------------------------------------------------------
  // 1. Stepped Beaux-Arts Travertine Terrace Plinth
  //    Spans lx in [15.3 .. 20.3], lz in [14.3 .. 17.7] (clear of lamp at (21, 17))
  // ---------------------------------------------------------------------------
  const tx = 17.8;
  const tz = 16.0;
  kit.box(5.0, 0.16, 3.4, tx, 0.08, tz, 'concreteDark', S);
  kit.box(4.6, 0.16, 3.0, tx, 0.24, tz, 'stuccoTrim', S);
  kit.box(4.44, 0.04, 2.84, tx, 0.34, tz, 'sandstone', S);
  kit.collide(tx, tz, 5.0, 3.4, 0.36);

  // Corner travertine bollards with bronze collars & spherical finials
  for (const cx of [15.58, 20.02]) {
    for (const cz of [14.58, 17.42]) {
      kit.box(0.26, 0.08, 0.26, cx, 0.38, cz, 'stuccoTrim', S);
      kit.cyl(0.09, 0.11, 0.56, cx, 0.70, cz, 'sandstone', S);
      kit.cyl(0.11, 0.11, 0.05, cx, 0.99, cz, 'bronze', S);
      kit.sphere(0.10, cx, 1.09, cz, 'goldMetal', S);
    }
  }

  // ---------------------------------------------------------------------------
  // 2. Tiered Classical Travertine Fountain Basin (West Bay: lx = 16.3, lz = 16.2)
  //    Radius 0.92m -> lx in [15.38 .. 17.22], lz in [15.28 .. 17.12]
  // ---------------------------------------------------------------------------
  const fx = 16.3;
  const fz = 16.2;

  // Octagonal stepped travertine basin rim & floor
  kit.cyl(0.92, 0.96, 0.14, fx, 0.41, fz, 'stuccoTrim', { ...S, segs: 8 });
  kit.cyl(0.86, 0.88, 0.42, fx, 0.69, fz, 'sandstone', { ...S, segs: 12 });
  kit.cyl(0.74, 0.74, 0.38, fx, 0.72, fz, 'concreteDark', { ...S, segs: 12 });
  kit.ring(0.72, 0.89, fx, 0.91, fz, 'stuccoTrim', { ...S, rx: -Math.PI / 2, segs: 16 });
  kit.collide(fx, fz, 1.84, 1.84, 1.9, { circleRadius: 0.92 });

  // Lower basin water surface + shimmering ripple ring
  kit.cyl(0.73, 0.73, 0.04, fx, 0.84, fz, 'water', { ...S, segs: 16 });
  const basinRipple = kit.ring(0.32, 0.56, fx, 0.865, fz, 'water', {
    ...DYN,
    rx: -Math.PI / 2,
    segs: 20,
  });

  // Fluted travertine pedestal & upper shell bowl
  kit.cyl(0.18, 0.25, 0.74, fx, 1.21, fz, 'stuccoTrim', { ...S, segs: 10 });
  kit.cyl(0.24, 0.24, 0.06, fx, 1.20, fz, 'bronze', { ...S, segs: 12 });
  kit.cyl(0.48, 0.20, 0.22, fx, 1.64, fz, 'sandstone', { ...S, segs: 14 });
  kit.ring(0.42, 0.50, fx, 1.76, fz, 'terracotta', { ...S, rx: -Math.PI / 2, segs: 16 });
  kit.cyl(0.43, 0.43, 0.03, fx, 1.72, fz, 'water', { ...S, segs: 14 });

  // Bronze nozzle & dynamic shimmering water plume + spray droplets
  kit.cyl(0.05, 0.09, 0.24, fx, 1.84, fz, 'bronze', { ...S, segs: 10 });
  const plumeCore = kit.cyl(0.05, 0.11, 0.72, fx, 2.26, fz, 'water', { ...DYN, segs: 10 });
  const plumeCrown = kit.sphere(0.14, fx, 2.66, fz, 'water', { ...DYN, segs: 10 });

  /** @type {import('./types.js').MeshHandle[]} */
  const sprayDrops = [];
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    sprayDrops.push(
      kit.sphere(0.065, fx + Math.cos(a) * 0.22, 2.18, fz + Math.sin(a) * 0.22, 'water', {
        ...DYN,
        segs: 8,
      }),
    );
  }

  // ---------------------------------------------------------------------------
  // 3. Grand Beaux-Arts Travertine & Brick Clock Obelisk (Center-Rear: lx = 17.95, lz = 15.25)
  //    Base 1.32m x 1.32m -> lx in [17.29 .. 18.61], lz in [14.59 .. 15.91]
  // ---------------------------------------------------------------------------
  const ox = 17.95;
  const oz = 15.25;

  // Travertine pedestal & terracotta cornice base
  kit.box(1.32, 0.34, 1.32, ox, 0.51, oz, 'stuccoTrim', S);
  kit.box(1.18, 1.54, 1.18, ox, 1.45, oz, 'sandstone', S);
  kit.box(1.26, 0.14, 1.26, ox, 2.26, oz, 'terracotta', S);
  kit.collide(ox, oz, 1.32, 1.32, 7.6);

  // Corner pilasters framing the Italian sienna brick shaft
  for (const dx of [-0.46, 0.46]) {
    for (const dz of [-0.46, 0.46]) {
      kit.box(0.16, 1.54, 0.16, ox + dx, 1.45, oz + dz, 'stuccoTrim', S);
      kit.box(0.14, 1.90, 0.14, ox + dx * 0.90, 3.28, oz + dz * 0.90, 'stuccoTrim', S);
    }
  }

  // Italian sienna brick middle shaft with recessed bronze-framed pendulum niche (+Z)
  kit.box(0.98, 1.90, 0.98, ox, 3.28, oz, 'warmBrick', S);
  kit.box(0.56, 1.24, 0.10, ox, 3.12, oz + 0.48, 'darkMetal', S);
  kit.box(0.46, 1.12, 0.04, ox, 3.12, oz + 0.52, 'glass', S);
  kit.box(0.62, 0.08, 0.14, ox, 3.76, oz + 0.49, 'terracotta', S);
  kit.box(0.62, 0.08, 0.14, ox, 2.48, oz + 0.49, 'stuccoTrim', S);

  // Dynamic swinging brass pendulum inside the glass niche
  const pendPivotY = 3.56;
  const pendZ = oz + 0.50;
  kit.sphere(0.035, ox, pendPivotY, pendZ, 'bronze', S);
  const pendulumRod = kit.box(0.025, 0.64, 0.02, ox, pendPivotY - 0.32, pendZ, 'goldMetal', DYN);
  const pendulumBob = kit.sphere(0.085, ox, pendPivotY - 0.66, pendZ, 'goldMetal', {
    ...DYN,
    segs: 12,
  });

  // Clock drum housing (terracotta entablature + brick lantern stage)
  kit.box(1.12, 0.16, 1.12, ox, 4.30, oz, 'stuccoTrim', S);
  kit.box(0.94, 1.12, 0.94, ox, 4.94, oz, 'brick', S);
  kit.box(1.06, 0.14, 1.06, ox, 5.56, oz, 'terracotta', S);
  kit.box(1.14, 0.10, 1.14, ox, 5.68, oz, 'stuccoTrim', S);

  // Illuminated front (+Z) & rear (-Z) clock dials
  const clockY = 4.94;
  const frontClockZ = oz + 0.49;
  for (const dir of [1, -1]) {
    const cz = oz + dir * 0.48;
    kit.cyl(0.36, 0.36, 0.04, ox, clockY, cz, 'windowWarm', {
      ...S,
      rx: Math.PI / 2,
      segs: 24,
    });
    kit.ring(0.34, 0.41, ox, clockY, cz + dir * 0.015, 'bronze', {
      ...S,
      segs: 24,
    });
    for (let h = 0; h < 12; h++) {
      const a = (h * Math.PI) / 6;
      kit.box(
        0.024,
        0.06,
        0.02,
        ox + Math.sin(a) * 0.29,
        clockY + Math.cos(a) * 0.29,
        cz + dir * 0.02,
        'darkMetal',
        { ...S, rz: -a },
      );
    }
  }

  // Dynamic rotating brass hour & minute hands on the forecourt-facing (+Z) dial
  kit.cyl(0.035, 0.035, 0.04, ox, clockY, frontClockZ + 0.025, 'bronze', {
    ...S,
    rx: Math.PI / 2,
    segs: 12,
  });
  const hourHandLen = 0.22;
  const minHandLen = 0.31;
  const hourHand = kit.box(
    0.032,
    hourHandLen,
    0.016,
    ox,
    clockY + hourHandLen * 0.3,
    frontClockZ + 0.02,
    'goldMetal',
    DYN,
  );
  const minuteHand = kit.box(
    0.022,
    minHandLen,
    0.016,
    ox,
    clockY + minHandLen * 0.32,
    frontClockZ + 0.03,
    'goldMetal',
    DYN,
  );

  // Tapered Beaux-Arts obelisk spire, gold pyramidion & beacon finial
  kit.cyl(0.28, 0.48, 1.15, ox, 6.30, oz, 'sandstone', { ...S, segs: 4, ry: Math.PI / 4 });
  kit.cyl(0.29, 0.31, 0.08, ox, 6.90, oz, 'bronze', { ...S, segs: 4, ry: Math.PI / 4 });
  kit.cone(0.26, 0.54, ox, 7.21, oz, 'goldMetal', { ...S, segs: 4, ry: Math.PI / 4 });
  const obeliskBeacon = kit.sphere(0.11, ox, 7.56, oz, 'neonGold', { ...DYN, segs: 12 });

  // Plaque 1: Forecourt-facing plaque on the Obelisk base
  kit.sign(
    '1926 BEAUX-ARTS TERMINAL',
    'BLISS & FAVILLE  •  SOUTHERN PACIFIC',
    1.22,
    0.40,
    ox,
    1.62,
    oz + 0.61,
    {
      bg: '#1c1510',
      fg: '#f6d27a',
      subColor: '#e6caa1',
      border: '#c78c3a',
      emissive: false,
    },
  );

  // ---------------------------------------------------------------------------
  // 4. Golden Spike Transcontinental Monument Plinth (East Bay: lx = 19.35, lz = 16.45)
  //    Base 1.04m x 1.04m -> lx in [18.83 .. 19.87], lz in [15.93 .. 16.97]
  // ---------------------------------------------------------------------------
  const gx = 19.35;
  const gz = 16.45;

  // Monument plinth with sienna brick inlay & terracotta cap
  kit.box(1.04, 0.22, 1.04, gx, 0.45, gz, 'concreteDark', S);
  kit.box(0.88, 0.68, 0.88, gx, 0.90, gz, 'stuccoTrim', S);
  kit.box(0.92, 0.48, 0.92, gx, 0.90, gz, 'warmBrick', S);
  kit.box(0.98, 0.12, 0.98, gx, 1.30, gz, 'terracotta', S);
  kit.box(0.82, 0.08, 0.82, gx, 1.40, gz, 'sandstone', S);
  kit.collide(gx, gz, 1.04, 1.04, 2.4);

  // Miniature railroad tie sleeper & polished steel rail section
  kit.box(0.68, 0.08, 0.24, gx, 1.48, gz, 'wood', S);
  kit.box(0.54, 0.04, 0.14, gx, 1.54, gz, 'darkMetal', S);
  kit.box(0.56, 0.09, 0.07, gx, 1.60, gz, 'steel', S);

  // Iconic Golden Railroad Spike anchored beside the rail
  kit.box(0.06, 0.34, 0.06, gx + 0.14, 1.68, gz + 0.06, 'goldMetal', { ...S, rz: -0.18 });
  kit.box(0.12, 0.045, 0.09, gx + 0.17, 1.85, gz + 0.06, 'goldMetal', { ...S, rz: -0.18 });

  // Bronze Winged-Wheel Finial cresting the monument behind the spike
  const wheelY = 1.98;
  const wheelZ = gz - 0.14;
  kit.cyl(0.06, 0.10, 0.38, gx, 1.62, wheelZ, 'bronze', { ...S, segs: 10 });
  kit.ring(0.14, 0.20, gx, wheelY, wheelZ, 'bronze', { ...S, segs: 20 });
  kit.cyl(0.06, 0.06, 0.07, gx, wheelY, wheelZ, 'goldMetal', {
    ...S,
    rx: Math.PI / 2,
    segs: 12,
  });
  for (let i = 0; i < 6; i++) {
    kit.box(0.02, 0.32, 0.02, gx, wheelY, wheelZ, 'bronze', { ...S, rz: (i * Math.PI) / 6 });
  }
  // Swept bronze wings flanking the wheel
  for (const side of [-1, 1]) {
    kit.box(0.32, 0.08, 0.03, gx + side * 0.30, wheelY + 0.06, wheelZ, 'bronze', {
      ...S,
      rz: side * 0.24,
    });
    kit.box(0.24, 0.06, 0.03, gx + side * 0.26, wheelY - 0.01, wheelZ, 'goldMetal', {
      ...S,
      rz: side * 0.14,
    });
  }

  // Plaque 2: Forecourt-facing plaque on the Golden Spike Plinth
  kit.sign(
    'GOLDEN SPIKE PLAZA',
    'TRANSCONTINENTAL HUB  •  EST. 1926',
    0.96,
    0.34,
    gx,
    0.90,
    gz + 0.48,
    {
      bg: '#0d1e36',
      fg: '#ffd15c',
      subColor: '#e8e2d3',
      border: '#d69c38',
      emissive: false,
    },
  );

  // ---------------------------------------------------------------------------
  // 5. Warm Architectural Accent Light & Interactive Showcase
  // ---------------------------------------------------------------------------
  kit.light(0xffb866, 2.2, 16, 18.0, 4.2, 16.8);

  kit.interact({
    id: 'SAC_GOLDEN_SPIKE',
    lx: 18.0,
    lz: 20.0,
    radius: 4.2,
    holdDurationMs: 0,
    effect: 'SHOWCASE',
    label: 'Press E: Sound the Transcontinental Capitol Whistle',
    title: '🏛️ SACRAMENTO VALLEY 1926!',
    subtitle: 'Southern Pacific Beaux-Arts Terminal • Transcontinental Hub',
    toast: '🚂 Historic 1926 Sacramento Valley Station whistle echoes off the terracotta colonnade!',
    tone: 'gold',
  });

  // ---------------------------------------------------------------------------
  // 6. Frame Animation: Clock Hands, Pendulum, Fountain Plume & Beacon
  // ---------------------------------------------------------------------------
  kit.animate((s) => {
    const t = s.time;

    // Swinging brass pendulum
    const swing = 0.24 * Math.sin(t * 2.2);
    pendulumRod.setPos(ox + 0.32 * Math.sin(swing), pendPivotY - 0.32 * Math.cos(swing), pendZ);
    pendulumRod.setRot(0, 0, swing);
    pendulumBob.setPos(ox + 0.66 * Math.sin(swing), pendPivotY - 0.66 * Math.cos(swing), pendZ);
    pendulumBob.setRot(0, 0, swing);

    // Clock hands (minute hand sweeps briskly; hour hand tracks 1/12 rate; boost accelerates)
    const speed = 1 + s.activeBoost * 3.0;
    const minAngle = -t * 0.42 * speed;
    const hourAngle = minAngle / 12 - Math.PI / 6;
    minuteHand.setPos(
      ox - Math.sin(minAngle) * (minHandLen * 0.32),
      clockY + Math.cos(minAngle) * (minHandLen * 0.32),
      frontClockZ + 0.03,
    );
    minuteHand.setRot(0, 0, minAngle);
    hourHand.setPos(
      ox - Math.sin(hourAngle) * (hourHandLen * 0.30),
      clockY + Math.cos(hourAngle) * (hourHandLen * 0.30),
      frontClockZ + 0.02,
    );
    hourHand.setRot(0, 0, hourAngle);

    // Fountain shimmering water plume, spray droplets & basin ripple
    const jetPulse = 1 + 0.14 * Math.sin(t * 3.8);
    const jetWidth = 1 + 0.08 * Math.cos(t * 5.1);
    plumeCore.setPos(fx, 1.90 + 0.36 * jetPulse, fz);
    plumeCore.setScale(jetWidth, jetPulse, jetWidth);

    const crownY = 1.90 + 0.72 * jetPulse + 0.04 * Math.sin(t * 6.2);
    plumeCrown.setPos(fx, crownY, fz);
    const crownS = 0.92 + 0.18 * Math.sin(t * 4.5);
    plumeCrown.setScale(crownS, crownS * 1.1, crownS);

    for (let i = 0; i < sprayDrops.length; i++) {
      const a = (i * Math.PI) / 2 + t * 0.7;
      const phase = (t * 1.35 + i * 0.25) % 1;
      const r = 0.10 + phase * 0.26;
      const dy = Math.sin(phase * Math.PI) * 0.44;
      const dropScale = Math.max(0.35, 1.15 - phase * 0.65);
      sprayDrops[i].setPos(fx + Math.cos(a) * r, 1.96 + dy, fz + Math.sin(a) * r);
      sprayDrops[i].setScale(dropScale, dropScale, dropScale);
    }

    const rip = 1 + 0.06 * Math.sin(t * 2.5);
    basinRipple.setScale(rip, rip, 1);
    basinRipple.setRot(-Math.PI / 2, 0, t * 0.35);

    // Subtle obelisk pinnacle beacon pulse (enhanced at night / boost)
    const glow = 1 + (0.08 + 0.12 * s.nightFactor + 0.15 * s.activeBoost) * Math.sin(t * 2.4);
    obeliskBeacon.setScale(glow, glow, glow);
  });
}
