/**
 * 1913 Southern Pacific Davis Depot Platform Pavilion (West Platform Baggage Gazebo
 * & Brass Departure Bell). Pure BuildingKit module — zero `'three'` imports.
 */

import { DEPOT_POSE } from '../rail.js';

export const META = Object.freeze({
  id: 'B06_DAVIS_TRAIN_DEPOT',
  slug: 'b06_davis_train_depot',
  name: '1913 Southern Pacific Davis Depot Platform Pavilion',
  district: 'RAIL_CORRIDOR',
  campusId: null,
  origin: Object.freeze({...DEPOT_POSE}),
  detailRadius: 260,
  architecturalStyle: '1913 California Mission Revival Depot',
  references: Object.freeze([
    'https://www.greatamericanstations.com/stations/davis-ca-dav/',
    'https://localwiki.org/davis/Davis_Amtrak_Station',
    'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=38.54362,-121.73798&heading=110',
  ]),
});

const BELL_PIVOT = Object.freeze({ x: -19.45, y: 2.18, z: 1.70 });
const SEMA_PIVOT = Object.freeze({ x: -19.45, y: 3.95, z: -1.52 });

/**
 * Builds the raised Mission Revival platform apron, four-pier arched stucco shelter,
 * terracotta barrel-tiled roof, interior pendant lantern, and heritage plaque.
 * @param {import('./types.js').BuildingKit} kit
 */
function buildPlatformAndGazebo(kit) {
  // Stepped platform base strictly within lx [-23.90..-18.90], lz [-2.40..+2.40]
  kit.box(5.0, 0.08, 4.8, -21.4, 0.04, 0.0, 'concreteDark');
  kit.box(4.84, 0.08, 4.64, -21.4, 0.12, 0.0, 'stuccoTrim');
  kit.box(4.60, 0.015, 4.40, -21.4, 0.165, 0.0, 'terracotta');

  const cx = -22.0;
  const pierXs = [-23.55, -20.45];
  const pierZs = [-1.90, 1.90];

  for (const px of pierXs) {
    for (const pz of pierZs) {
      kit.box(0.54, 0.40, 0.54, px, 0.36, pz, 'stuccoTrim');
      kit.box(0.42, 2.84, 0.42, px, 1.98, pz, 'stucco');
      kit.box(0.52, 0.16, 0.52, px, 3.44, pz, 'stuccoTrim');
      kit.collide(px, pz, 0.52, 0.52, 3.55);
    }
  }

  // Mission Revival arched braces along all four sides of the baggage shelter
  for (const pz of pierZs) {
    kit.arch(2.70, 1.22, 0.30, 0.36, cx, 2.26, pz, 'stucco');
    kit.box(3.52, 0.24, 0.40, cx, 3.60, pz, 'stucco');
  }
  for (const px of pierXs) {
    kit.arch(3.40, 1.22, 0.30, 0.36, px, 2.26, 0.0, 'stucco', { ry: Math.PI / 2 });
    kit.box(0.40, 0.24, 4.22, px, 3.60, 0.0, 'stucco');
  }

  // Redwood knee-brace corbels under the eaves
  for (const px of pierXs) {
    const signX = px < cx ? 1 : -1;
    for (const pz of pierZs) {
      const signZ = pz < 0 ? 1 : -1;
      kit.box(0.14, 0.52, 0.14, px + signX * 0.28, 3.22, pz, 'wood', { rz: signX * 0.68 });
      kit.box(0.14, 0.52, 0.14, px, 3.22, pz + signZ * 0.28, 'wood', { rx: -signZ * 0.68 });
    }
  }

  // Exposed redwood eave fascia and rafter tails
  kit.box(3.72, 0.12, 4.46, cx, 3.74, 0.0, 'wood');
  for (let i = -3; i <= 3; i++) {
    const rxPos = cx + i * 0.54;
    kit.box(0.10, 0.12, 4.66, rxPos, 3.72, 0.0, 'wood');
  }

  // Pitched terracotta barrel-tile roof planes and ridge cap
  for (const side of [-1, 1]) {
    kit.box(3.84, 0.12, 2.42, cx, 4.21, side * 1.13, 'terracotta', { rx: side * 0.35 });
    for (let i = -5; i <= 5; i++) {
      kit.box(0.08, 0.07, 2.40, cx + i * 0.34, 4.28, side * 1.13, 'terracotta', { rx: side * 0.35 });
    }
    // Mission Revival scalloped gable crest and rosette medallion
    kit.gable(2.50, 0.82, 0.22, cx, 3.78, side * 2.04, 'stucco');
    kit.ring(0.10, 0.20, cx, 4.18, side * 2.16, 'stuccoTrim');
  }
  kit.box(3.88, 0.16, 0.24, cx, 4.66, 0.0, 'terracotta');
  for (const endX of [-23.82, -20.18]) {
    kit.cyl(0.08, 0.13, 0.26, endX, 4.82, 0.0, 'stuccoTrim', { segs: 8 });
  }

  // Hanging wrought-iron & amber glass shelter lantern + 1 warm point light
  kit.cyl(0.025, 0.025, 0.48, cx, 3.44, 0.0, 'darkMetal');
  kit.cone(0.24, 0.14, cx, 3.22, 0.0, 'copper', { segs: 8 });
  kit.sphere(0.14, cx, 3.08, 0.0, 'windowWarm', { segs: 10 });
  kit.light(0xffb454, 2.8, 15, -20.6, 3.15, 0.5);

  // Heritage Southern Pacific plaque on the south entablature
  kit.sign(
    'SOUTHERN PACIFIC • EST. 1913',
    'DAVIS MILEPOST 76.0',
    2.30,
    0.44,
    cx,
    3.54,
    2.18,
    { bg: '#2B1B12', fg: '#F5C451', subColor: '#F3E5D0', border: '#C58F36', emissive: true },
  );
}

/**
 * Builds one vintage wooden-spoked iron-tired wheel centered at (wx, wy, wz) facing Z.
 * @param {import('./types.js').BuildingKit} kit
 * @param {number} wx
 * @param {number} wy
 * @param {number} wz
 * @param {number} radius
 */
function addSpokedWheel(kit, wx, wy, wz, radius) {
  const segCount = 8;
  const segLen = 2 * radius * Math.sin(Math.PI / segCount) + 0.015;
  for (let i = 0; i < segCount; i++) {
    const angle = (i * Math.PI * 2) / segCount;
    const sx = wx + Math.cos(angle) * radius;
    const sy = wy + Math.sin(angle) * radius;
    kit.box(0.05, segLen, 0.06, sx, sy, wz, 'darkMetal', { rz: angle });
  }
  for (let i = 0; i < 4; i++) {
    kit.box(radius * 1.9, 0.035, 0.035, wx, wy, wz, 'wood', { rz: (i * Math.PI) / 4 });
  }
  kit.cyl(0.055, 0.055, 0.09, wx, wy, wz, 'goldMetal', { rx: Math.PI / 2, segs: 10 });
}

/**
 * Adds a brass-strapped vintage steamer trunk at local position (tx, ty, tz).
 * @param {import('./types.js').BuildingKit} kit
 * @param {number} tx
 * @param {number} ty
 * @param {number} tz
 * @param {number} w
 * @param {number} h
 * @param {number} d
 * @param {import('./types.js').MaterialKey} bodyMat
 * @param {number} ry
 */
function addSteamerTrunk(kit, tx, ty, tz, w, h, d, bodyMat, ry = 0) {
  kit.box(w, h, d, tx, ty, tz, bodyMat, { ry });
  const cos = Math.cos(ry);
  const sin = Math.sin(ry);
  for (const offset of [-w * 0.28, w * 0.28]) {
    kit.box(0.05, h + 0.025, d + 0.025, tx + offset * cos, ty, tz - offset * sin, 'goldMetal', { ry });
  }
  kit.box(w + 0.02, 0.04, d + 0.02, tx, ty + h * 0.22, tz, 'woodLight', { ry });
  kit.box(0.10, 0.08, 0.03, tx + (d * 0.5 + 0.01) * sin, ty + 0.02, tz + (d * 0.5 + 0.01) * cos, 'goldMetal', { ry });
}

/**
 * Builds the vintage wooden-spoked baggage cart loaded with brass-strapped steamer trunks.
 * @param {import('./types.js').BuildingKit} kit
 */
function buildBaggageCartAndTrunks(kit) {
  const cx = -22.10;
  const cz = -0.15;

  // Iron axles and wooden deck
  for (const ax of [cx - 0.52, cx + 0.52]) {
    kit.cyl(0.03, 0.03, 1.06, ax, 0.44, cz, 'darkMetal', { rx: Math.PI / 2, segs: 8 });
    addSpokedWheel(kit, ax, 0.44, cz - 0.51, 0.27);
    addSpokedWheel(kit, ax, 0.44, cz + 0.51, 0.27);
  }
  kit.box(1.56, 0.10, 0.90, cx, 0.58, cz, 'wood');
  kit.box(1.58, 0.04, 0.92, cx, 0.53, cz, 'darkMetal');

  // Stake side rails and east push-handle
  for (const sz of [cz - 0.41, cz + 0.41]) {
    kit.box(1.36, 0.06, 0.04, cx - 0.05, 0.78, sz, 'woodLight');
    for (const sx of [cx - 0.65, cx - 0.05, cx + 0.55]) {
      kit.box(0.05, 0.24, 0.05, sx, 0.72, sz, 'wood');
    }
  }
  for (const hz of [cz - 0.36, cz + 0.36]) {
    kit.box(0.05, 0.64, 0.05, cx + 0.76, 0.90, hz, 'darkMetal', { rz: -0.18 });
  }
  kit.box(0.05, 0.05, 0.80, cx + 0.82, 1.20, cz, 'woodLight');

  // Stacked brass-strapped steamer trunks and leather valise
  addSteamerTrunk(kit, cx - 0.20, 0.83, cz - 0.02, 0.92, 0.40, 0.66, 'espresso', 0.04);
  addSteamerTrunk(kit, cx - 0.24, 1.19, cz + 0.02, 0.68, 0.32, 0.50, 'warmBrick', -0.14);
  addSteamerTrunk(kit, cx + 0.42, 0.76, cz + 0.04, 0.40, 0.26, 0.52, 'ochre', 0.18);
  kit.box(0.18, 0.05, 0.06, cx - 0.24, 1.37, cz + 0.02, 'wood', { ry: -0.14 });

  kit.collide(cx, cz, 1.65, 1.12, 1.55);
}

/**
 * Builds the Capitol Corridor departure timetable kiosk on the south platform edge.
 * @param {import('./types.js').BuildingKit} kit
 */
function buildTimetableKiosk(kit) {
  const kx = -22.55;
  const kz = 2.24;

  for (const postX of [kx - 0.58, kx + 0.58]) {
    kit.cyl(0.045, 0.06, 1.82, postX, 1.07, kz, 'darkMetal', { segs: 10 });
    kit.sphere(0.065, postX, 2.02, kz, 'bronze', { segs: 10 });
  }
  kit.box(1.28, 0.72, 0.10, kx, 1.48, kz, 'darkMetal');
  kit.box(1.32, 0.06, 0.14, kx, 1.86, kz, 'bronze');
  kit.sign(
    'CAPITOL CORRIDOR • DEPARTURES',
    'SAC 10:15 • OAK 10:42 • SJC 11:58',
    1.20,
    0.62,
    kx,
    1.48,
    kz + 0.055,
    { bg: '#0E2238', fg: '#FFD166', subColor: '#E8F1FA', border: '#B8860B', emissive: true },
  );
  kit.collide(kx, kz, 1.32, 0.24, 2.1);
}

/**
 * Builds the cast-iron Southern Pacific heritage lamp post on the east platform apron.
 * @param {import('./types.js').BuildingKit} kit
 */
function buildHeritageLampPost(kit) {
  const lx = -19.30;
  const lz = 0.05;

  kit.cyl(0.20, 0.26, 0.22, lx, 0.27, lz, 'darkMetal', { segs: 8 });
  kit.cyl(0.11, 0.17, 0.58, lx, 0.67, lz, 'darkMetal', { segs: 10 });
  kit.cyl(0.06, 0.09, 2.52, lx, 2.22, lz, 'darkMetal', { segs: 10 });
  kit.cyl(0.11, 0.11, 0.08, lx, 1.00, lz, 'bronze', { segs: 12 });
  kit.cyl(0.10, 0.10, 0.08, lx, 3.44, lz, 'bronze', { segs: 12 });
  kit.box(0.54, 0.05, 0.05, lx, 3.32, lz, 'darkMetal');
  kit.sphere(0.20, lx, 3.68, lz, 'windowWarm', { segs: 12 });
  kit.cone(0.23, 0.16, lx, 3.88, lz, 'copper', { segs: 10 });
  kit.cyl(0.018, 0.03, 0.14, lx, 4.02, lz, 'goldMetal', { segs: 8 });
  kit.collide(lx, lz, 0.44, 0.44, 4.0);
}

/**
 * Builds the cast-iron locomotive bell yoke with dynamic brass bell and the
 * steel station semaphore mast with dynamic spinning semaphore arm.
 * @param {import('./types.js').BuildingKit} kit
 */
function buildBellAndSemaphore(kit) {
  // 1. Brass Locomotive Departure Bell Stand (east-south plaza facing player)
  const bx = BELL_PIVOT.x;
  const bz = BELL_PIVOT.z;
  kit.box(0.84, 0.18, 0.44, bx, 0.25, bz, 'concreteDark');
  for (const postX of [bx - 0.34, bx + 0.34]) {
    kit.cyl(0.045, 0.06, 2.02, postX, 1.35, bz, 'darkMetal', { segs: 10 });
    kit.sphere(0.065, postX, 2.40, bz, 'goldMetal', { segs: 10 });
  }
  kit.cyl(0.035, 0.035, 0.72, bx, BELL_PIVOT.y, bz, 'bronze', { rz: Math.PI / 2, segs: 10 });
  kit.arch(0.68, 0.28, 0.07, 0.08, bx, 2.26, bz, 'darkMetal');
  kit.collide(bx, bz, 0.84, 0.44, 2.5);

  /** @type {Array<{ handle: import('./types.js').MeshHandle, dy: number }>} */
  const bellParts = [
    {
      dy: -0.06,
      handle: kit.box(0.16, 0.10, 0.12, bx, BELL_PIVOT.y - 0.06, bz, 'darkMetal', { dynamic: true }),
    },
    {
      dy: -0.17,
      handle: kit.cyl(0.09, 0.14, 0.14, bx, BELL_PIVOT.y - 0.17, bz, 'goldMetal', { segs: 14, dynamic: true }),
    },
    {
      dy: -0.31,
      handle: kit.cyl(0.14, 0.21, 0.16, bx, BELL_PIVOT.y - 0.31, bz, 'goldMetal', { segs: 16, dynamic: true }),
    },
    {
      dy: -0.40,
      handle: kit.cyl(0.21, 0.24, 0.05, bx, BELL_PIVOT.y - 0.40, bz, 'gold', { segs: 16, dynamic: true }),
    },
  ];
  const clapper = kit.sphere(0.055, bx, BELL_PIVOT.y - 0.42, bz, 'gold', { segs: 10, dynamic: true });

  // 2. Station Semaphore Mast + Spinning Semaphore Arm (rail-facing north-east)
  const sx = SEMA_PIVOT.x;
  const sz = -1.65;
  kit.box(0.44, 0.24, 0.44, sx, 0.28, sz, 'darkMetal');
  kit.cyl(0.065, 0.09, 3.92, sx, 2.36, sz, 'steel', { segs: 10 });
  kit.cone(0.08, 0.20, sx, 4.42, sz, 'goldMetal', { segs: 10 });
  for (let i = 0; i < 8; i++) {
    kit.box(0.24, 0.03, 0.03, sx, 0.72 + i * 0.42, sz - 0.10, 'darkMetal');
  }
  kit.box(0.18, 0.22, 0.18, sx, 3.68, sz + 0.12, 'darkMetal');
  kit.sphere(0.065, sx, 3.68, sz + 0.21, 'neonRed', { segs: 8 });
  kit.collide(sx, sz, 0.46, 0.46, 4.5);

  const semaphoreHub = kit.cyl(0.11, 0.11, 0.07, sx, SEMA_PIVOT.y, SEMA_PIVOT.z, 'darkMetal', {
    rx: Math.PI / 2,
    segs: 12,
    dynamic: true,
  });
  const semaphoreBlade = kit.box(0.78, 0.15, 0.04, sx + 0.14, SEMA_PIVOT.y, SEMA_PIVOT.z, 'hotRed', {
    dynamic: true,
  });
  const semaphoreStripe = kit.box(0.14, 0.16, 0.05, sx + 0.34, SEMA_PIVOT.y, SEMA_PIVOT.z, 'white', {
    dynamic: true,
  });
  const semaphoreLamp = kit.sphere(0.055, sx - 0.18, SEMA_PIVOT.y, SEMA_PIVOT.z, 'neonCyan', {
    segs: 8,
    dynamic: true,
  });

  return {
    bellParts,
    clapper,
    semaphoreHub,
    semaphoreBlade,
    semaphoreStripe,
    semaphoreLamp,
  };
}

/**
 * Builds the 1913 Southern Pacific Davis Depot West Platform Baggage Gazebo,
 * brass locomotive departure bell, heritage lamp post, baggage cart, and semaphore.
 * @param {import('./types.js').BuildingKit} kit
 */
export function build(kit) {
  buildPlatformAndGazebo(kit);
  buildBaggageCartAndTrunks(kit);
  buildTimetableKiosk(kit);
  buildHeritageLampPost(kit);

  const {
    bellParts,
    clapper,
    semaphoreHub,
    semaphoreBlade,
    semaphoreStripe,
    semaphoreLamp,
  } = buildBellAndSemaphore(kit);

  kit.interact({
    id: 'DEPOT_STATION_BELL',
    lx: -20.5,
    lz: 4.8,
    radius: 3.8,
    holdDurationMs: 0,
    effect: 'BELL',
    label: 'Press E: Ring 1913 Southern Pacific Departure Bell',
    title: '🚂 ALL ABOARD CAPITOL CORRIDOR!',
    subtitle: '1913 Mission Revival Davis Station • Milepost 76.0',
    toast: '🔔 All aboard! The 1913 Southern Pacific brass platform bell rings down the tracks!',
    tone: 'gold',
  });

  kit.animate((s) => {
    const boost = s.activeBoost || 0;
    const bellAmp = 0.12 + 0.44 * boost;
    const bellFreq = 3.1 + 3.8 * boost;
    const theta = bellAmp * Math.sin(s.time * bellFreq);

    for (const part of bellParts) {
      part.handle.setPos(
        BELL_PIVOT.x,
        BELL_PIVOT.y + part.dy * Math.cos(theta),
        BELL_PIVOT.z + part.dy * Math.sin(theta),
      );
      part.handle.setRot(theta, 0, 0);
    }

    const clapperTheta = theta * 1.25 + 0.16 * Math.sin(s.time * 7.2);
    const clapperDy = -0.42;
    clapper.setPos(
      BELL_PIVOT.x,
      BELL_PIVOT.y + clapperDy * Math.cos(clapperTheta),
      BELL_PIVOT.z + clapperDy * Math.sin(clapperTheta),
    );
    clapper.setRot(clapperTheta, 0, 0);

    const semaAngle = s.time * (1.15 + 3.1 * boost);
    const cosA = Math.cos(semaAngle);
    const sinA = Math.sin(semaAngle);
    semaphoreHub.setRot(Math.PI / 2, 0, semaAngle);
    semaphoreBlade.setPos(SEMA_PIVOT.x + 0.14 * cosA, SEMA_PIVOT.y + 0.14 * sinA, SEMA_PIVOT.z);
    semaphoreBlade.setRot(0, 0, semaAngle);
    semaphoreStripe.setPos(SEMA_PIVOT.x + 0.34 * cosA, SEMA_PIVOT.y + 0.34 * sinA, SEMA_PIVOT.z);
    semaphoreStripe.setRot(0, 0, semaAngle);
    semaphoreLamp.setPos(SEMA_PIVOT.x - 0.18 * cosA, SEMA_PIVOT.y - 0.18 * sinA, SEMA_PIVOT.z);
  });
}
