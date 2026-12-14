/**
 * Ambient Davis Life for Aggie Simulator (InstancedMesh for minimal draw calls):
 *  - 80 Surveyed Campus Roundabout & Bike Boulevard Cyclists (scatter & tumble on collision!)
 *  - 12 Tercero Dairy Cows (wandering, head-bob grazing, 6s dramatic tipCow() + spring recovery)
 *  - 12 Wild Davis Turkeys (strutting around Arboretum & Quad, briefly chasing nearby players)
 *  - 20 Strolling Aggie Backpack Pedestrians along campus walks & malls
 *  - 16 Mallard Ducks swimming on Lake Spafford & West Arboretum Lake
 */
import * as THREE from 'three';
import { wallDistance } from './footprint.js';
import { CAMPUS_LANDMARKS, DavisBus, latLonToWorld } from '../../contracts/WORLD_CONTRACT.js';
import { STYLE_GUIDE } from '../../contracts/STYLE_GUIDE.js';

const P = STYLE_GUIDE.palette;

function safeGroundY(terrain, x, z) {
  if (terrain && typeof terrain.getGroundHeight === 'function') {
    const h = terrain.getGroundHeight(x, z);
    return Number.isFinite(h) ? h : 0;
  }
  return 0;
}

function seededRng(seed = 2026) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * @typedef {{
 *   name: string,
 *   closed: boolean,
 *   verts: Array<[number, number]>,
 *   segTx: Float64Array,
 *   segTz: Float64Array,
 *   segLen: Float64Array,
 *   cumDist: Float64Array,
 *   vNx: Float64Array,
 *   vNz: Float64Array,
 *   totalLen: number,
 *   segCount: number,
 *   laneOffsets: number[],
 *   speedMin: number,
 *   speedMax: number,
 * }} CompiledBikeRoute
 */

/**
 * Precompute segment lengths, tangents, cumulative distances, and smooth mitered
 * right-hand normals for a surveyed bike route polyline.
 * @param {string} name
 * @param {Array<[number, number]>} pts
 * @param {boolean} closed
 * @param {number[]} laneOffsets
 * @param {number} speedMin
 * @param {number} speedMax
 * @returns {CompiledBikeRoute}
 */
function compileBikeRoute(name, pts, closed, laneOffsets, speedMin, speedMax) {
  /** @type {Array<[number, number]>} */
  const verts = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (verts.length > 0) {
      const prev = verts[verts.length - 1];
      if (Math.hypot(p[0] - prev[0], p[1] - prev[1]) < 1e-4) continue;
    }
    verts.push([p[0], p[1]]);
  }
  if (closed && verts.length > 2) {
    const first = verts[0];
    const last = verts[verts.length - 1];
    if (Math.hypot(last[0] - first[0], last[1] - first[1]) < 1e-4) {
      verts.pop();
    }
  }

  const nVerts = verts.length;
  const segCount = closed ? nVerts : Math.max(1, nVerts - 1);
  const segTx = new Float64Array(segCount);
  const segTz = new Float64Array(segCount);
  const segNx = new Float64Array(segCount);
  const segNz = new Float64Array(segCount);
  const segLen = new Float64Array(segCount);
  const cumDist = new Float64Array(segCount + 1);

  let totalLen = 0;
  for (let k = 0; k < segCount; k++) {
    const p0 = verts[k];
    const p1 = verts[(k + 1) % nVerts];
    const dx = p1[0] - p0[0];
    const dz = p1[1] - p0[1];
    const len = Math.hypot(dx, dz) || 1;
    const tx = dx / len;
    const tz = dz / len;
    segTx[k] = tx;
    segTz[k] = tz;
    segNx[k] = -tz;
    segNz[k] = tx;
    segLen[k] = len;
    cumDist[k] = totalLen;
    totalLen += len;
  }
  cumDist[segCount] = totalLen;

  const vNx = new Float64Array(nVerts);
  const vNz = new Float64Array(nVerts);
  for (let k = 0; k < nVerts; k++) {
    const prevSeg = closed ? (k - 1 + segCount) % segCount : Math.max(0, k - 1);
    const nextSeg = closed ? k % segCount : Math.min(segCount - 1, k);
    const ax = segNx[prevSeg] + segNx[nextSeg];
    const az = segNz[prevSeg] + segNz[nextSeg];
    const aLen = Math.hypot(ax, az);
    if (aLen > 1e-5) {
      const ux = ax / aLen;
      const uz = az / aLen;
      const dot = ux * segNx[nextSeg] + uz * segNz[nextSeg];
      const miter = Math.min(1.35, 1 / Math.max(0.65, dot));
      vNx[k] = ux * miter;
      vNz[k] = uz * miter;
    } else {
      vNx[k] = segNx[nextSeg];
      vNz[k] = segNz[nextSeg];
    }
  }

  return {
    name,
    closed,
    verts,
    segTx,
    segTz,
    segLen,
    cumDist,
    vNx,
    vNz,
    totalLen,
    segCount,
    laneOffsets,
    speedMin,
    speedMax,
  };
}

/**
 * Sample centerline position, forward unit tangent, and right-hand normal at distance `s`.
 * @param {CompiledBikeRoute} route
 * @param {number} s
 * @param {{ x: number, z: number, tx: number, tz: number, nx: number, nz: number }} out
 */
function sampleBikeRoute(route, s, out) {
  const total = route.totalLen;
  const clamped = route.closed
    ? ((s % total) + total) % total
    : Math.max(0, Math.min(total, s));

  let lo = 0;
  let hi = route.segCount - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (route.cumDist[mid] <= clamped) lo = mid;
    else hi = mid - 1;
  }

  const k = lo;
  const sLen = route.segLen[k];
  const u = sLen > 1e-6 ? Math.max(0, Math.min(1, (clamped - route.cumDist[k]) / sLen)) : 0;
  const nVerts = route.verts.length;
  const kNext = route.closed ? (k + 1) % nVerts : k + 1;
  const p0 = route.verts[k];
  const p1 = route.verts[kNext];

  out.x = p0[0] + (p1[0] - p0[0]) * u;
  out.z = p0[1] + (p1[1] - p0[1]) * u;
  out.tx = route.segTx[k];
  out.tz = route.segTz[k];
  out.nx = route.vNx[k] + (route.vNx[kNext] - route.vNx[k]) * u;
  out.nz = route.vNz[k] + (route.vNz[kNext] - route.vNz[k]) * u;
}

/**
 * Signed shortest angular delta from `current` to `target` in radians.
 * @param {number} target
 * @param {number} current
 */
function shortestAngle(target, current) {
  return Math.atan2(Math.sin(target - current), Math.cos(target - current));
}

const CIRCLE_LANES = [-1.05, -0.35, 0.35, 1.05];
const WIDE_BLVD_LANES = [0.95, 1.55];
const PATH_LANES = [0.65, 0.95];

/** @type {Array<{ count: number, route: CompiledBikeRoute }>} */
const SURVEYED_BIKE_ROUTE_SPECS = [
  // 7 Closed Surveyed Bike Roundabouts (28 cyclists, CCW)
  {
    count: 10,
    route: compileBikeRoute(
      'Silo roundabout',
      [[-229.6,317.1],[-227.5,319.1],[-224.8,320.7],[-221.4,321.6],[-218,321.9],[-214.7,321.2],[-212.9,319.7],[-211.6,317.5],[-211.5,313.8],[-212.1,311.1],[-214,308.1],[-217.4,305.7],[-221.5,304.5],[-225.3,304.5],[-228,305.5],[-229.5,306.5],[-230.6,308.1],[-231.4,311.1],[-231.1,314.3],[-229.6,317.1]],
      true,
      CIRCLE_LANES,
      4.4,
      6.2,
    ),
  },
  {
    count: 3,
    route: compileBikeRoute(
      'Bainer roundabout',
      [[-402.7,459.8],[-403.1,457.8],[-404.1,456],[-405.5,454.5],[-406.9,453.7],[-408.5,453.2],[-410.6,453.1],[-412.7,453.7],[-414.5,454.9],[-415.9,456.5],[-416.7,458.5],[-416.9,460.9],[-416.3,463.1],[-415,465],[-413.2,466.4],[-411,467.1],[-408.8,467.2],[-407.2,466.6],[-405,465.3],[-403.7,463.7],[-402.9,461.8],[-402.7,459.8]],
      true,
      CIRCLE_LANES,
      4.3,
      5.9,
    ),
  },
  {
    count: 3,
    route: compileBikeRoute(
      'California Ave roundabout',
      [[-258.9,126.7],[-257.1,125.2],[-255.9,123.2],[-255.3,121],[-255.5,118.7],[-256.3,116.5],[-257.8,114.6],[-259.8,113.4],[-262.1,112.7],[-264.4,112.9],[-266.6,113.7],[-268.5,115.2],[-269.7,117.1],[-270.4,119.4],[-270.3,121.5],[-269.4,124],[-267.9,125.9],[-265.8,127.2],[-263.5,127.8],[-261.1,127.6],[-258.9,126.7]],
      true,
      CIRCLE_LANES,
      4.3,
      5.9,
    ),
  },
  {
    count: 3,
    route: compileBikeRoute(
      'Chemistry roundabout',
      [[-242.2,221.8],[-242.6,223.4],[-242.5,225.1],[-241.9,226.6],[-240.8,227.9],[-239.4,228.7],[-237.7,229],[-236.1,228.8],[-234.6,228.1],[-233.4,227],[-232.7,225.6],[-232.4,224],[-232.6,222.3],[-233.3,221],[-234.3,219.9],[-235.6,219.1],[-237.1,218.8],[-238.5,218.9],[-240,219.4],[-241.3,220.4],[-242.2,221.8]],
      true,
      CIRCLE_LANES,
      4.0,
      5.4,
    ),
  },
  {
    count: 3,
    route: compileBikeRoute(
      'North Quad roundabout',
      [[-302,-59.5],[-298.5,-60.5],[-295.8,-63.2],[-294.7,-66],[-294.7,-69.5],[-295.5,-71.7],[-297.4,-73.8],[-302.7,-76.8],[-304.9,-77.3],[-307.4,-77.3],[-311,-75.7],[-312.8,-73.8],[-313.8,-71],[-313.7,-68.3],[-312.9,-66],[-311.6,-64.2],[-306.1,-60.5],[-304.2,-59.8],[-302,-59.5]],
      true,
      CIRCLE_LANES,
      4.4,
      6.1,
    ),
  },
  {
    count: 3,
    route: compileBikeRoute(
      'West Quad roundabout',
      [[-48.5,175],[-49.9,174.4],[-51.7,174],[-53.7,174.1],[-55.5,174.8],[-57.1,175.9],[-58.4,177.4],[-59.1,179.1],[-59.5,181.3],[-59.1,183.5],[-58.1,185.5],[-56.5,187.1],[-54.4,188.1],[-52.1,188.4],[-49.8,188],[-47.7,186.9],[-46.1,185.1],[-45.3,183.3],[-45,181.3],[-45.3,179.3],[-46.1,177.4],[-47.4,175.9],[-48.5,175]],
      true,
      CIRCLE_LANES,
      4.3,
      5.9,
    ),
  },
  {
    count: 3,
    route: compileBikeRoute(
      'East Quad roundabout',
      [[117.7,140.6],[116.5,138.8],[114.5,137.4],[112.1,136.7],[109.6,136.8],[107.3,137.7],[105.4,139.3],[104.6,140.6],[104,142.1],[103.8,144.2],[104.1,146.3],[105.1,148.2],[106.9,150.1],[108,150.7],[109.5,151.3],[112.1,151.3],[114.3,150.7],[116.3,149.4],[117.3,148.2],[118,146.9],[118.5,144.8],[118.4,142.6],[117.7,140.6]],
      true,
      CIRCLE_LANES,
      4.3,
      5.9,
    ),
  },
  // Open Surveyed Campus Bike Boulevards (52 cyclists, bidirectional right-hand lanes)
  {
    count: 4,
    route: compileBikeRoute(
      'Hutchison Dr',
      [[-253.7,313],[-283.2,312.8],[-292.1,312.6],[-302.3,312.6],[-342.9,312.3],[-389,311.4]],
      false,
      WIDE_BLVD_LANES,
      5.4,
      7.6,
    ),
  },
  {
    count: 2,
    route: compileBikeRoute(
      'California Ave',
      [[-218.8,337.8],[-218.9,346],[-219,361.5],[-219.7,388.2],[-219.5,400.3],[-218,412.5]],
      false,
      PATH_LANES,
      5.0,
      6.8,
    ),
  },
  {
    count: 5,
    route: compileBikeRoute(
      'Hutchison Dr',
      [[160.7,270.6],[155.7,273.6],[154,274.3],[151.3,275.2],[141,276.3],[135.4,276.8],[131.3,277.6],[127.2,278.9],[118.8,282.4],[111.5,285.5],[108.9,286.3],[5.9,309.2],[-14.1,313.4],[-22.8,314.8],[-28.9,315.4],[-49.2,315.1],[-123.6,314.4],[-187,313.7]],
      false,
      WIDE_BLVD_LANES,
      5.6,
      7.8,
    ),
  },
  {
    count: 3,
    route: compileBikeRoute(
      'Hutchison Dr',
      [[-389,311.4],[-395.3,311.2],[-426.2,310.4],[-435.3,310.3],[-465.5,309.8],[-484.6,309.4],[-501.3,308.4],[-517.1,307.4],[-567.8,306.1],[-575,305.4]],
      false,
      WIDE_BLVD_LANES,
      5.4,
      7.6,
    ),
  },
  {
    count: 4,
    route: compileBikeRoute(
      'North Quad',
      [[-294.7,-69.5],[-290.1,-70.3],[-134.3,-105.8],[-116.1,-108.5],[-42.8,-125.5],[-25.8,-129.5],[-21.2,-130.6],[46.2,-146]],
      false,
      WIDE_BLVD_LANES,
      5.4,
      7.6,
    ),
  },
  {
    count: 4,
    route: compileBikeRoute(
      'East Quad',
      [[46.2,-146],[48.7,-135.2],[76.4,-16.1],[80,-0.1],[80.5,2.7],[90.1,49.6],[106,123.5]],
      false,
      WIDE_BLVD_LANES,
      5.4,
      7.6,
    ),
  },
  {
    count: 4,
    route: compileBikeRoute(
      'West Quad',
      [[-116.1,-108.5],[-114.5,-99.5],[-85,37.5],[-74.1,84.8],[-56.7,160.7]],
      false,
      WIDE_BLVD_LANES,
      5.4,
      7.6,
    ),
  },
  {
    count: 3,
    route: compileBikeRoute(
      'Shields Ave',
      [[-232.6,222.3],[-226.4,220.8],[-159.2,205.6],[-77.3,187.1]],
      false,
      WIDE_BLVD_LANES,
      5.2,
      7.4,
    ),
  },
  {
    count: 3,
    route: compileBikeRoute(
      'Shields Ave',
      [[-26.9,176.3],[29.6,163.5],[85.6,151]],
      false,
      WIDE_BLVD_LANES,
      5.2,
      7.4,
    ),
  },
  {
    count: 3,
    route: compileBikeRoute(
      'California Ave',
      [[-302,-59.5],[-301.2,-53.7],[-300.1,-46.9],[-285.7,17.4],[-282.4,31.5],[-272.6,76.3],[-266.1,104.8],[-264.4,112.9]],
      false,
      WIDE_BLVD_LANES,
      5.2,
      7.4,
    ),
  },
  {
    count: 2,
    route: compileBikeRoute(
      'California Ave',
      [[-261.1,127.6],[-260,132.7],[-244.5,202.4],[-241.1,215.5],[-240,219.4]],
      false,
      WIDE_BLVD_LANES,
      5.0,
      7.0,
    ),
  },
  {
    count: 3,
    route: compileBikeRoute(
      'Bioletti Way',
      [[-582.7,311.2],[-582.7,318.9],[-581.8,339.6],[-580.3,349.3],[-562.6,431.6],[-557.8,452.4],[-551,487],[-551.1,492.1]],
      false,
      WIDE_BLVD_LANES,
      5.4,
      7.4,
    ),
  },
  {
    count: 2,
    route: compileBikeRoute(
      'Bainer Hall Dr',
      [[-522.6,622.7],[-511.3,619.9],[-486,613.8],[-447.9,605.3],[-405.3,595.8],[-401.6,595]],
      false,
      WIDE_BLVD_LANES,
      5.2,
      7.2,
    ),
  },
  {
    count: 3,
    route: compileBikeRoute(
      'Sprocket Bikeway',
      [[-531.5,-73.8],[-489.5,-62.2],[-478.9,-61.4],[-469.2,-62.3],[-444.5,-68.3],[-434.3,-69.6],[-428.3,-69.9],[-411.7,-71.5],[-399.3,-71.6],[-364.2,-67.1],[-347.7,-66.1],[-321.1,-66.8],[-313.7,-68.3]],
      false,
      PATH_LANES,
      5.2,
      7.4,
    ),
  },
  {
    count: 3,
    route: compileBikeRoute(
      'North Dairy Bikeway',
      [[-805.3,-67.4],[-806.1,-61.1],[-806.3,-51.8],[-806.3,-49.2],[-807.1,7.8],[-807.6,46.5],[-807.9,80.3],[-808.6,135.5],[-810.2,229.4],[-810,232.3]],
      false,
      PATH_LANES,
      5.4,
      7.6,
    ),
  },
  {
    count: 4,
    route: compileBikeRoute(
      'Arboretum Dr',
      [[323.5,303.5],[308.4,313.5],[299.5,320.1],[288.8,329.3],[284.9,332.9],[257.3,360],[249.6,368.7],[235.8,385],[228.2,396.7],[221.8,407.4],[215.3,420],[210,433.5],[199.8,466.8],[189.3,505.7],[184.8,522.4],[176.1,550.3],[170.8,565.4],[161.4,585.3],[153.6,600.6],[140.7,621.9],[130.9,636.6],[93.5,692.5],[84,705.5],[77.9,713.1],[76.6,714.7],[69.5,722.6]],
      false,
      PATH_LANES,
      5.2,
      7.2,
    ),
  },
];

/**
 * @param {any} scene
 * @param {any} terrain
 * @param {{ getColliders?: ((x: number, z: number, radius?: number, out?: any[] | null) => any[]) | null, bus?: { emit: (name: string, detail?: any) => void } }} [options]
 */
export function createAmbient(scene, terrain, { getColliders = null, bus = DavisBus } = {}) {
  let cowEmitT = 0;
  const root = new THREE.Group();
  root.name = 'AggieAmbientLife';
  scene.add(root);
  /** @type {any[]} */
  const ambientColliderBuf = [];

  /** Push an ambient entity (biker/turkey) outside any building polygon, AABB, or circle collider */
  function resolveAmbientWalls(ent, radius = 0.6) {
    if (typeof getColliders !== 'function') return;
    const cols = getColliders(ent.x, ent.z, 12, ambientColliderBuf);
    if (!Array.isArray(cols) || cols.length === 0) return;
    for (let c = 0; c < cols.length; c++) {
      const col = cols[c];
      if (!col) continue;
      const entY = Number.isFinite(ent.y) ? ent.y : 0;
      if (Number.isFinite(col.baseY) && col.baseY > entY + 1.85) continue;
      if (Number.isFinite(col.topY) && entY >= col.topY - 0.22) continue;
      let nx = 0;
      let nz = 0;
      let pen = 0;
      if (col.kind === 'circle' && Number.isFinite(col.x) && Number.isFinite(col.z) && Number.isFinite(col.radius)) {
        const dx = ent.x - col.x;
        const dz = ent.z - col.z;
        const minD = radius + col.radius;
        const dSq = dx * dx + dz * dz;
        if (dSq >= minD * minD) continue;
        const d = Math.sqrt(dSq) || 1e-4;
        nx = dx / d;
        nz = dz / d;
        pen = minD - d;
      } else if (col.footprint) {
        if (
          Number.isFinite(col.minX) &&
          (ent.x < col.minX - radius || ent.x > col.maxX + radius || ent.z < col.minZ - radius || ent.z > col.maxZ + radius)
        ) {
          continue;
        }
        const hit = wallDistance(col, ent.x, ent.z);
        if (!Number.isFinite(hit.distance) || hit.distance >= radius) continue;
        nx = Number.isFinite(hit.nx) ? hit.nx : 0;
        nz = Number.isFinite(hit.nz) ? hit.nz : 0;
        if (nx === 0 && nz === 0) continue;
        pen = radius - hit.distance;
      } else if (
        Number.isFinite(col.minX) &&
        Number.isFinite(col.maxX) &&
        Number.isFinite(col.minZ) &&
        Number.isFinite(col.maxZ)
      ) {
        const cx = Math.max(col.minX, Math.min(col.maxX, ent.x));
        const cz = Math.max(col.minZ, Math.min(col.maxZ, ent.z));
        const dx = ent.x - cx;
        const dz = ent.z - cz;
        const dSq = dx * dx + dz * dz;
        if (dSq >= radius * radius) continue;
        if (dSq > 1e-8) {
          const d = Math.sqrt(dSq);
          nx = dx / d;
          nz = dz / d;
          pen = radius - d;
        } else {
          const dL = Math.abs(ent.x - col.minX);
          const dR = Math.abs(col.maxX - ent.x);
          const dT = Math.abs(ent.z - col.minZ);
          const dB = Math.abs(col.maxZ - ent.z);
          const m = Math.min(dL, dR, dT, dB);
          if (m === dL) { nx = -1; pen = dL + radius; }
          else if (m === dR) { nx = 1; pen = dR + radius; }
          else if (m === dT) { nz = -1; pen = dT + radius; }
          else { nz = 1; pen = dB + radius; }
        }
      } else {
        continue;
      }
      ent.x += nx * pen;
      ent.z += nz * pen;
    }
  }

  const rng = seededRng(530);
  /** @type {{ geometries: any[], materials: any[] }} three objects (shimmed as any) */
  const disposables = { geometries: [], materials: [] };
  const trackGeo = (g) => { disposables.geometries.push(g); return g; };
  const trackMat = (m) => { disposables.materials.push(m); return m; };

  const cowsHome = latLonToWorld(CAMPUS_LANDMARKS.TERCERO_COWS.lat, CAMPUS_LANDMARKS.TERCERO_COWS.lon);
  const arbHome = latLonToWorld(CAMPUS_LANDMARKS.ARBORETUM_FENCE.lat, CAMPUS_LANDMARKS.ARBORETUM_FENCE.lon);
  const muHome = latLonToWorld(CAMPUS_LANDMARKS.MU_SPAWN.lat, CAMPUS_LANDMARKS.MU_SPAWN.lon);

  const dummy = new THREE.Object3D();
  const subDummy = new THREE.Object3D();
  const matA = new THREE.Matrix4();
  const matB = new THREE.Matrix4();

  // =========================================================================
  // 1. SURVEYED CAMPUS ROUNDABOUT & BIKE BOULEVARD CYCLISTS (80 cyclists, 5 InstancedMeshes)
  // =========================================================================
  const bikeInitSample = { x: 0, z: 0, tx: 0, tz: 0, nx: 1, nz: 0 };
  /**
   * @type {Array<{
   *   route: CompiledBikeRoute,
   *   routeLabel: string,
   *   s: number,
   *   dir: number,
   *   laneRight: number,
   *   latOffset: number,
   *   speed: number,
   *   x: number,
   *   y: number,
   *   z: number,
   *   yaw: number,
   *   roll: number,
   *   turnSlow: number,
   *   scatterTimer: number,
   *   swerveTimer: number,
   *   swerveDir: number,
   *   vx: number,
   *   vz: number,
   *   spinVel: number,
   *   pedalPhase: number,
   *   wheelPhase: number,
   *   lastDistSq: number,
   * }>}
   */
  const bikers = [];
  for (let rIdx = 0; rIdx < SURVEYED_BIKE_ROUTE_SPECS.length; rIdx++) {
    const spec = SURVEYED_BIKE_ROUTE_SPECS[rIdx];
    const rt = spec.route;
    for (let j = 0; j < spec.count; j++) {
      const s = ((j + 0.15 + rng() * 0.7) / spec.count) * rt.totalLen;
      const dir = rt.closed ? 1 : (j % 2 === 0 ? 1 : -1);
      const laneRight = rt.laneOffsets[j % rt.laneOffsets.length];
      const latOffset = rt.closed ? laneRight : dir * laneRight;
      const speed = rt.speedMin + rng() * (rt.speedMax - rt.speedMin);
      sampleBikeRoute(rt, s, bikeInitSample);
      const ux = dir * bikeInitSample.tx;
      const uz = dir * bikeInitSample.tz;
      const bx = bikeInitSample.x + bikeInitSample.nx * latOffset;
      const bz = bikeInitSample.z + bikeInitSample.nz * latOffset;
      bikers.push({
        route: rt,
        routeLabel: rt.name,
        s,
        dir,
        laneRight,
        latOffset,
        speed,
        x: bx,
        y: safeGroundY(terrain, bx, bz),
        z: bz,
        yaw: Math.atan2(ux, uz),
        roll: 0,
        turnSlow: 0,
        scatterTimer: 0,
        swerveTimer: 0,
        swerveDir: 1,
        vx: 0,
        vz: 0,
        spinVel: 0,
        pedalPhase: rng() * Math.PI * 2,
        wheelPhase: rng() * Math.PI * 2,
        lastDistSq: 0,
      });
    }
  }
  const BIKER_COUNT = bikers.length;

  const bikeFrameGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.48, 1.45));
  const bikeWheelGeo = trackGeo(new THREE.TorusGeometry(0.32, 0.06, 6, 12));
  bikeWheelGeo.rotateY(Math.PI / 2);
  const riderTorsoGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.72, 0.34));
  const riderHeadGeo = trackGeo(new THREE.SphereGeometry(0.2, 8, 8));
  const bikerPackGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.42, 0.2));

  const bikeFrameMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45, metalness: 0.35 }));
  const bikeWheelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.7 }));
  const riderTorsoMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75 }));
  const riderHeadMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 }));
  const bikerPackMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }));

  const bikerFrameInst = new THREE.InstancedMesh(bikeFrameGeo, bikeFrameMat, BIKER_COUNT);
  const bikerWheelInst = new THREE.InstancedMesh(bikeWheelGeo, bikeWheelMat, BIKER_COUNT * 2);
  const bikerTorsoInst = new THREE.InstancedMesh(riderTorsoGeo, riderTorsoMat, BIKER_COUNT);
  const bikerHeadInst = new THREE.InstancedMesh(riderHeadGeo, riderHeadMat, BIKER_COUNT);
  const bikerPackInst = new THREE.InstancedMesh(bikerPackGeo, bikerPackMat, BIKER_COUNT);
  bikerFrameInst.castShadow = true;
  bikerTorsoInst.castShadow = true;
  bikerPackInst.castShadow = true;

  const jerseyColors = [P.aggieNavy, P.aggieGold, P.crazyHotRed, P.bikeLaneGreen, 0x3b82f6, 0xf97316, 0x9333ea];
  const helmetColors = [0xf8fafc, P.aggieGold, P.aggieNavy, 0xef4444, 0x3b82f6, 0x10b981, 0xf97316, 0x1e293b];
  const bikerPackColors = [0x1e293b, P.aggieNavy, P.aggieGold, 0xd97706, 0x0f766e, 0x7c2d12, 0x4338ca, 0xbe123c];
  const colorTmp = new THREE.Color();
  for (let i = 0; i < BIKER_COUNT; i++) {
    colorTmp.setHex(jerseyColors[i % jerseyColors.length]);
    bikerTorsoInst.setColorAt(i, colorTmp);
    colorTmp.setHex(jerseyColors[(i + 2) % jerseyColors.length]);
    bikerFrameInst.setColorAt(i, colorTmp);
    colorTmp.setHex(helmetColors[(i * 3 + 1) % helmetColors.length]);
    bikerHeadInst.setColorAt(i, colorTmp);
    colorTmp.setHex(bikerPackColors[(i * 5 + 2) % bikerPackColors.length]);
    bikerPackInst.setColorAt(i, colorTmp);
  }
  bikerTorsoInst.instanceColor.needsUpdate = true;
  bikerFrameInst.instanceColor.needsUpdate = true;
  bikerHeadInst.instanceColor.needsUpdate = true;
  bikerPackInst.instanceColor.needsUpdate = true;

  root.add(bikerFrameInst, bikerWheelInst, bikerTorsoInst, bikerHeadInst, bikerPackInst);

  // =========================================================================
  // 2. TERCERO DAIRY COWS (12 spotted cows, 3 InstancedMeshes)
  // =========================================================================
  const COW_COUNT = 12;
  const cows = [];
  const cowTelemetry = [];
  for (let i = 0; i < COW_COUNT; i++) {
    const ox = (rng() - 0.5) * 32;
    const oz = (rng() - 0.5) * 22;
    cows.push({
      homeX: cowsHome.x,
      homeZ: cowsHome.z,
      x: cowsHome.x + ox,
      y: 0,
      z: cowsHome.z + oz,
      yaw: rng() * Math.PI * 2,
      targetYaw: rng() * Math.PI * 2,
      speed: 0.55 + rng() * 0.45,
      wanderTimer: 2 + rng() * 5,
      grazePhase: rng() * Math.PI * 2,
      // Tipping state (6 seconds on side + spring recovery)
      tipTimer: 0,
      tipDir: i % 2 === 0 ? 1 : -1,
      roll: 0,
      mooTimer: 0,
    });
    cowTelemetry.push({ id: i, x: cowsHome.x + ox, z: cowsHome.z + oz, tipped: false });
  }

  const cowBodyGeo = trackGeo(new THREE.BoxGeometry(0.95, 0.92, 1.85));
  const cowSpotGeo = trackGeo(new THREE.BoxGeometry(1.0, 0.48, 0.65));
  const cowHeadGeo = trackGeo(new THREE.BoxGeometry(0.55, 0.52, 0.68));

  const cowWhiteMat = trackMat(new THREE.MeshStandardMaterial({ color: P.cowWhite, roughness: 0.85 }));
  const cowBlackMat = trackMat(new THREE.MeshStandardMaterial({ color: P.cowSpotBlack, roughness: 0.85 }));

  const cowBodyInst = new THREE.InstancedMesh(cowBodyGeo, cowWhiteMat, COW_COUNT);
  const cowSpotInst = new THREE.InstancedMesh(cowSpotGeo, cowBlackMat, COW_COUNT * 2);
  const cowHeadInst = new THREE.InstancedMesh(cowHeadGeo, cowWhiteMat, COW_COUNT);
  cowBodyInst.castShadow = true;
  cowHeadInst.castShadow = true;

  root.add(cowBodyInst, cowSpotInst, cowHeadInst);

  // =========================================================================
  // 3. WILD DAVIS TURKEYS (12 strutting turkeys + 36-feather splat pool)
  // =========================================================================
  const TURKEY_COUNT = 12;
  const TURKEY_RESPAWN_SECONDS = 15.0;
  const TURKEY_SPLAT_FLY_SECONDS = 2.6;
  const TURKEY_COMBO_WINDOW = 5.0;
  const turkeys = [];
  for (let i = 0; i < TURKEY_COUNT; i++) {
    const inArboretum = i < 6;
    const hx = inArboretum ? arbHome.x : muHome.x;
    const hz = inArboretum ? arbHome.z + 18 : muHome.z + 52;
    turkeys.push({
      homeX: hx,
      homeZ: hz,
      x: hx + (rng() - 0.5) * 30,
      y: 0,
      z: hz + (rng() - 0.5) * 30,
      yaw: rng() * Math.PI * 2,
      wanderTimer: 1 + rng() * 3,
      strutPhase: rng() * Math.PI * 2,
      chaseTimer: 0,
      chaseCooldown: 0,
      peckCooldown: 0,
      fleeTimer: 0,
      // Roadkill / Turkey Bowling splat state
      splatTimer: 0,
      respawnTimer: 0,
      airY: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      rotX: 0,
      rotZ: 0,
      spinX: 0,
      renderMode: 0,
    });
  }

  const turkeyBodyGeo = trackGeo(new THREE.SphereGeometry(0.36, 8, 8));
  turkeyBodyGeo.scale(0.85, 0.8, 1.2);
  const turkeyTailGeo = trackGeo(new THREE.CylinderGeometry(0.45, 0.14, 0.08, 7, 1, false, 0, Math.PI));
  turkeyTailGeo.rotateX(Math.PI / 2);
  const turkeyHeadGeo = trackGeo(new THREE.ConeGeometry(0.13, 0.42, 6));

  const turkeyBodyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4e3629, roughness: 0.85 }));
  const turkeyTailMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7c5436, roughness: 0.8, side: THREE.DoubleSide }));
  const turkeyHeadMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd93829, roughness: 0.6 }));

  const turkeyBodyInst = new THREE.InstancedMesh(turkeyBodyGeo, turkeyBodyMat, TURKEY_COUNT);
  const turkeyTailInst = new THREE.InstancedMesh(turkeyTailGeo, turkeyTailMat, TURKEY_COUNT);
  const turkeyHeadInst = new THREE.InstancedMesh(turkeyHeadGeo, turkeyHeadMat, TURKEY_COUNT);
  turkeyBodyInst.castShadow = true;

  root.add(turkeyBodyInst, turkeyTailInst, turkeyHeadInst);

  // Lightweight pooled feather-explosion InstancedMesh (36 tumbling brown/white/gold feathers)
  const FEATHER_POOL_SIZE = 36;
  const featherGeo = trackGeo(new THREE.BoxGeometry(0.15, 0.025, 0.34));
  const featherMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }));
  const featherInst = new THREE.InstancedMesh(featherGeo, featherMat, FEATHER_POOL_SIZE);
  const featherPalette = [0x6b4423, 0xf5f0e6, P.aggieGold];
  const feathers = [];
  for (let i = 0; i < FEATHER_POOL_SIZE; i++) {
    colorTmp.setHex(featherPalette[i % featherPalette.length]);
    featherInst.setColorAt(i, colorTmp);
    feathers.push({
      active: false,
      x: 0,
      y: -50,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      rx: 0,
      ry: 0,
      rz: 0,
      vrx: 0,
      vry: 0,
      vrz: 0,
      life: 0,
      maxLife: 2.2,
      flutterPhase: rng() * Math.PI * 2,
    });
    dummy.position.set(0, -50, 0);
    dummy.scale.set(0, 0, 0);
    dummy.updateMatrix();
    featherInst.setMatrixAt(i, dummy.matrix);
  }
  featherInst.instanceColor.needsUpdate = true;
  featherInst.instanceMatrix.needsUpdate = true;
  root.add(featherInst);

  let featherCursor = 0;
  /**
   * Spawn a burst of tumbling feathers from the 36-feather ring pool.
   * @param {number} ox
   * @param {number} oy
   * @param {number} oz
   * @param {number} inheritVx
   * @param {number} inheritVz
   * @param {number} [count]
   */
  function spawnFeathers(ox, oy, oz, inheritVx, inheritVz, count = 12) {
    for (let k = 0; k < count; k++) {
      const f = feathers[featherCursor];
      featherCursor = (featherCursor + 1) % FEATHER_POOL_SIZE;
      const a = rng() * Math.PI * 2;
      const spd = 2.2 + rng() * 5.4;
      f.active = true;
      f.x = ox + (rng() - 0.5) * 0.5;
      f.y = oy + rng() * 0.45;
      f.z = oz + (rng() - 0.5) * 0.5;
      f.vx = Math.cos(a) * spd + inheritVx;
      f.vy = 3.8 + rng() * 5.8;
      f.vz = Math.sin(a) * spd + inheritVz;
      f.rx = rng() * Math.PI * 2;
      f.ry = rng() * Math.PI * 2;
      f.rz = rng() * Math.PI * 2;
      f.vrx = (rng() - 0.5) * 14;
      f.vry = (rng() - 0.5) * 12;
      f.vrz = (rng() - 0.5) * 14;
      f.maxLife = 1.8 + rng() * 0.9;
      f.life = f.maxLife;
      f.flutterPhase = rng() * Math.PI * 2;
    }
  }

  // =========================================================================
  // 4. STROLLING AGGIE BACKPACK PEDESTRIANS (20 students, 3 InstancedMeshes)
  // =========================================================================
  const STUDENT_COUNT = 20;
  const STUDENT_ROUTES = [
    { ax: -71.0, az: 39.0, bx: -44.0, bz: 163.0 },   // Route 0: West Quad Walk
    { ax: 68.5, az: 8.0, bx: 93.5, bz: 135.0 },      // Route 1: East Quad Walk
    { ax: -273, az: 334, bx: -235, bz: 334 },        // Route 2: Silo / Hutchison Pedestrian Mall
    { ax: -16.0, az: 330.0, bx: 15.5, bz: 468.0 },   // Route 3: Mrak Mall
    { ax: 455.0, az: -352.0, bx: 470.0, bz: -284.0 }, // Route 4: Central Park Farmers Market Walk
  ];
  const students = [];
  for (let i = 0; i < STUDENT_COUNT; i++) {
    const routeIdx = Math.floor(i / 4);
    const slot = i % 4;
    const rt = STUDENT_ROUTES[routeIdx];
    const dx = rt.bx - rt.ax;
    const dz = rt.bz - rt.az;
    const segLen = Math.hypot(dx, dz) || 1;
    const dirX = dx / segLen;
    const dirZ = dz / segLen;
    // Right-hand perpendicular vector for gentle lateral sidesteps
    const perpX = -dirZ;
    const perpZ = dirX;
    const dir = slot % 2 === 0 ? 1 : -1;
    const t = Math.min(0.95, Math.max(0.05, (slot + 0.5) / 4 + (rng() - 0.5) * 0.08));
    students.push({
      ax: rt.ax,
      az: rt.az,
      bx: rt.bx,
      bz: rt.bz,
      segLen,
      dirX,
      dirZ,
      perpX,
      perpZ,
      t,
      dir,
      speed: 1.2 + rng() * 0.5, // 1.2..1.7 m/s
      walkPhase: rng() * Math.PI * 2,
      hopTimer: 0,
      hopDuration: 0.65,
      sidestepOffset: 0,
      sidestepTarget: 0,
      sidestepTimer: 0,
      x: rt.ax + dx * t,
      y: 0,
      z: rt.az + dz * t,
      yaw: Math.atan2(dirX * dir, dirZ * dir),
      hopY: 0,
    });
  }

  const studentTorsoGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.74, 0.28));
  const studentHeadGeo = trackGeo(new THREE.SphereGeometry(0.19, 8, 8));
  const studentPackGeo = trackGeo(new THREE.BoxGeometry(0.36, 0.48, 0.2));

  const studentTorsoMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 }));
  const studentHeadMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65 }));
  const studentPackMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }));

  const studentTorsoInst = new THREE.InstancedMesh(studentTorsoGeo, studentTorsoMat, STUDENT_COUNT);
  const studentHeadInst = new THREE.InstancedMesh(studentHeadGeo, studentHeadMat, STUDENT_COUNT);
  const studentPackInst = new THREE.InstancedMesh(studentPackGeo, studentPackMat, STUDENT_COUNT);
  studentTorsoInst.castShadow = true;
  studentPackInst.castShadow = true;

  const hoodiePalette = [P.aggieNavy, P.aggieGold, 0x64748b, 0x2f6b47, 0xb91c1c];
  const packPalette = [0x1e293b, 0xd97706, 0x334155, 0x7c2d12, 0x475569];
  const skinPalette = [0xf4d8be, 0xe2b895, 0xc68b59, 0x8d5524, 0xf2ccb0];
  for (let i = 0; i < STUDENT_COUNT; i++) {
    colorTmp.setHex(hoodiePalette[i % hoodiePalette.length]);
    studentTorsoInst.setColorAt(i, colorTmp);
    colorTmp.setHex(packPalette[(i + 2) % packPalette.length]);
    studentPackInst.setColorAt(i, colorTmp);
    colorTmp.setHex(skinPalette[(i * 3) % skinPalette.length]);
    studentHeadInst.setColorAt(i, colorTmp);
  }
  studentTorsoInst.instanceColor.needsUpdate = true;
  studentPackInst.instanceColor.needsUpdate = true;
  studentHeadInst.instanceColor.needsUpdate = true;

  root.add(studentTorsoInst, studentHeadInst, studentPackInst);

  // =========================================================================
  // 5. LAKE SPAFFORD & WEST ARBORETUM MALLARD DUCKS (16 ducks, 2 InstancedMeshes)
  // =========================================================================
  const DUCK_COUNT = 16;
  const DUCK_WATER_Y = -1.58; // Floating cleanly on the -1.6m water surface
  const ducks = [];
  for (let i = 0; i < DUCK_COUNT; i++) {
    const isSpafford = i < 12;
    const figure8 = isSpafford && (i % 3 === 0);
    const centerX = isSpafford ? (i < 6 ? 144 : 138) : -735;
    const centerZ = isSpafford ? (i < 6 ? 495 : 504) : 1114;
    const rx = isSpafford ? (9.0 + (i % 4) * 0.7) : (12 + (i - 12) * 1.0);
    const rz = isSpafford
      ? (i < 6 ? (18 + (i % 4) * 2.5) : (22 + (i % 4) * 3.0))
      : (2.4 + ((i - 12) % 2) * 0.5);
    const tilt = isSpafford ? (i < 6 ? 0.28 : 0.34) : -0.18;
    const dir = i % 2 === 0 ? 1 : -1;
    ducks.push({
      isSpafford,
      figure8,
      centerX,
      centerZ,
      rx,
      rz,
      cosTilt: Math.cos(tilt),
      sinTilt: Math.sin(tilt),
      theta: (i / DUCK_COUNT) * Math.PI * 2 + rng() * 0.5,
      angSpeed: (isSpafford ? (0.14 + rng() * 0.09) : (0.18 + rng() * 0.08)) * dir,
      bobPhase: rng() * Math.PI * 2,
      burstTimer: 0,
      isMale: i % 2 === 0,
      x: centerX,
      y: DUCK_WATER_Y,
      z: centerZ,
      yaw: 0,
      wakePitch: 0,
    });
  }

  const duckBodyGeo = trackGeo(new THREE.SphereGeometry(0.24, 8, 7));
  duckBodyGeo.scale(0.85, 0.72, 1.35);
  const duckHeadGeo = trackGeo(new THREE.SphereGeometry(0.13, 8, 7));
  duckHeadGeo.scale(0.88, 0.92, 1.15);

  const duckBodyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75 }));
  const duckHeadMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }));

  const duckBodyInst = new THREE.InstancedMesh(duckBodyGeo, duckBodyMat, DUCK_COUNT);
  const duckHeadInst = new THREE.InstancedMesh(duckHeadGeo, duckHeadMat, DUCK_COUNT);

  for (let i = 0; i < DUCK_COUNT; i++) {
    const isMale = ducks[i].isMale;
    colorTmp.setHex(isMale ? 0x6b6761 : 0x8c7355);
    duckBodyInst.setColorAt(i, colorTmp);
    colorTmp.setHex(isMale ? 0x1b6b45 : 0x8c7355);
    duckHeadInst.setColorAt(i, colorTmp);
  }
  duckBodyInst.instanceColor.needsUpdate = true;
  duckHeadInst.instanceColor.needsUpdate = true;

  root.add(duckBodyInst, duckHeadInst);

  // =========================================================================
  // PUBLIC HELPERS: Cow Tipping, Bike-Bell Scatter, Turkey Bowling & Pileup
  // =========================================================================
  let pileupCount = 0;
  let pileupTimer = 0;
  let turkeyCombo = 0;
  let turkeyComboTimer = 0;

  function getNearestCow(x, z, maxDist = 4.5) {
    /** @type {{ index: number, x: number, z: number, dist: number, tipped: boolean } | null} */
    let best = null;
    let bestDist = maxDist;
    for (let i = 0; i < cows.length; i++) {
      const c = cows[i];
      const d = Math.hypot(c.x - x, c.z - z);
      if (d <= bestDist) {
        bestDist = d;
        best = { index: i, x: c.x, z: c.z, dist: d, tipped: c.tipTimer > 0 };
      }
    }
    return best;
  }

  function tipCow(idx) {
    const c = cows[idx];
    if (!c || c.tipTimer > 0) return false;
    c.tipTimer = 6.0;
    c.tipDir = (rng() > 0.5 ? 1 : -1);
    return true;
  }

  function scatterNearby(x, z, radius = 16) {
    const r = Math.max(1, Number(radius) || 16);
    let turkeysScattered = 0;
    let bikersStartled = 0;
    let cowsMooed = 0;
    let studentsGreeted = 0;
    let ducksStartled = 0;

    // 1. Wild turkeys squawk & sprint wildly away from (x, z) for 4 seconds!
    for (let i = 0; i < turkeys.length; i++) {
      const tk = turkeys[i];
      if (tk.respawnTimer > 0) continue;
      const dx = tk.x - x;
      const dz = tk.z - z;
      const d = Math.hypot(dx, dz);
      if (d <= r) {
        const awayYaw = d > 0.05 ? Math.atan2(dx, dz) : (rng() * Math.PI * 2);
        tk.yaw = awayYaw + (rng() - 0.5) * 0.45;
        tk.fleeTimer = 4.0;
        tk.chaseTimer = 0;
        tk.chaseCooldown = 5.0;
        turkeysScattered += 1;
      }
    }

    // 2. Nearby roundabout bikers swerve & wobble!
    for (let i = 0; i < bikers.length; i++) {
      const b = bikers[i];
      if (b.scatterTimer > 0) continue;
      const d = Math.hypot(b.x - x, b.z - z);
      if (d <= r) {
        b.swerveTimer = 1.8;
        b.swerveDir = rng() > 0.5 ? 1 : -1;
        bikersStartled += 1;
      }
    }

    // 3. Nearby Tercero cows lift their heads and moo!
    for (let i = 0; i < cows.length; i++) {
      const c = cows[i];
      if (c.tipTimer > 0) continue;
      const d = Math.hypot(c.x - x, c.z - z);
      if (d <= r) {
        c.mooTimer = 2.2;
        cowsMooed += 1;
      }
    }

    // 4. Nearby strolling students hop & sidestep playfully!
    for (let i = 0; i < students.length; i++) {
      const s = students[i];
      const dx = s.x - x;
      const dz = s.z - z;
      const d = Math.hypot(dx, dz);
      if (d <= r) {
        s.hopDuration = 0.65;
        s.hopTimer = 0.65;
        const sideDot = dx * s.perpX + dz * s.perpZ;
        const side = sideDot >= 0 ? 1 : -1;
        s.sidestepTarget = side * 1.15;
        s.sidestepTimer = 1.25;
        studentsGreeted += 1;
      }
    }

    // 5. Nearby mallard ducks paddle-burst across the lake for 2.5s!
    const duckR = Math.max(r, 26);
    for (let i = 0; i < ducks.length; i++) {
      const dk = ducks[i];
      const d = Math.hypot(dk.x - x, dk.z - z);
      if (d <= duckR) {
        dk.burstTimer = 2.5;
        ducksStartled += 1;
      }
    }

    return { turkeysScattered, bikersStartled, cowsMooed, studentsGreeted, ducksStartled };
  }

  /**
   * Launch a bowled-over wild turkey skyward with a 12-feather explosion & 5s combo tracking.
   * @param {any} tk
   * @param {number} px
   * @param {number} pz
   * @param {number} speed
   * @param {number} pvx
   * @param {number} pvz
   */
  function splatTurkey(tk, px, pz, speed, pvx, pvz) {
    turkeyCombo = turkeyComboTimer > 0 ? turkeyCombo + 1 : 1;
    turkeyComboTimer = TURKEY_COMBO_WINDOW;

    let dirX = 0;
    let dirZ = 0;
    const pSpd = Math.hypot(pvx, pvz);
    if (pSpd > 0.5) {
      dirX = pvx / pSpd;
      dirZ = pvz / pSpd;
    } else {
      const dx = tk.x - px;
      const dz = tk.z - pz;
      const d = Math.hypot(dx, dz);
      dirX = d > 0.05 ? dx / d : Math.sin(tk.yaw);
      dirZ = d > 0.05 ? dz / d : Math.cos(tk.yaw);
    }

    const forwardImpulse = Math.max(9.0, Math.min(22.0, (Number(speed) || 12) * 0.65 + 4.0));
    tk.splatTimer = TURKEY_SPLAT_FLY_SECONDS;
    tk.respawnTimer = TURKEY_RESPAWN_SECONDS;
    tk.chaseTimer = 0;
    tk.fleeTimer = 0;
    tk.peckCooldown = 4.0;
    tk.airY = 0.2;
    tk.vx = dirX * forwardImpulse + (rng() - 0.5) * 4.5;
    tk.vz = dirZ * forwardImpulse + (rng() - 0.5) * 4.5;
    tk.vy = 8.0 + rng() * 6.0; // 8..14 m/s skyward launch
    tk.rotX = 0;
    tk.rotZ = 0;
    tk.spinX = (rng() > 0.5 ? 1 : -1) * (9.5 + rng() * 7.5);
    tk.spinZ = (rng() > 0.5 ? 1 : -1) * (10.5 + rng() * 7.5);

    spawnFeathers(tk.x, tk.y + 0.55, tk.z, tk.vx * 0.35, tk.vz * 0.35, 12);

    return {
      hit: true,
      type: 'turkey_splat',
      combo: turkeyCombo,
      x: tk.x,
      z: tk.z,
    };
  }

  /**
   * Dedicated Turkey Roadkill / Bowling check when biking or moving fast (speed >= 10).
   * Never slows or ragdolls the player; launches turkey skyward with 12 flying feathers!
   * @param {number} x
   * @param {number} z
   * @param {number} [speed]
   * @param {number} [pvx]
   * @param {number} [pvz]
   * @param {boolean} [isBiking]
   * @param {number} [playerY]
   */
  function checkTurkeyRunOver(x, z, speed = 0, pvx = 0, pvz = 0, isBiking = false, playerY = undefined) {
    const spd = Number(speed) || 0;
    if (!isBiking && spd < 10) return null;

    const hasPlayerY = Number.isFinite(playerY);
    const hitDist = isBiking ? 1.55 : 1.35;
    for (let i = 0; i < turkeys.length; i++) {
      const tk = turkeys[i];
      if (tk.respawnTimer > 0) continue;
      if (hasPlayerY) {
        const tkY = Number.isFinite(tk.y) ? tk.y : 0;
        const dy = Number(playerY) - tkY;
        if (dy >= 0.65 || dy <= -1.2) continue;
      }
      const d = Math.hypot(tk.x - x, tk.z - z);
      if (d < hitDist) {
        return splatTurkey(tk, x, z, spd, Number(pvx) || 0, Number(pvz) || 0);
      }
    }
    return null;
  }

  function checkCollisions(x, z, arg3 = 0, arg4 = undefined, arg5 = false, arg6 = undefined) {
    const playerRadius = arg4 !== undefined && Number.isFinite(arg3) ? arg3 : 0.7;
    const speed = arg4 !== undefined ? (Number(arg4) || 0) : (Number(arg3) || 0);
    const isBiking = Boolean(arg5);
    const playerY = Number.isFinite(arg6) ? Number(arg6) : undefined;
    const turkeyHitDist = 0.6 + playerRadius;

    // 1. Check bikers with a 3D vertical window + tight oriented bicycle capsule
    const spineHalfLen = 0.58;
    const capRadius = 0.26 + playerRadius * 0.85;
    for (let i = 0; i < bikers.length; i++) {
      const b = bikers[i];
      if (b.scatterTimer > 0) continue;
      const bikerY = Number.isFinite(b.y) ? b.y : safeGroundY(terrain, b.x, b.z);
      if (playerY !== undefined) {
        const dy = playerY - bikerY;
        if (dy >= 0.55 || dy <= -1.35) continue;
      }
      const fx = Math.sin(b.yaw);
      const fz = Math.cos(b.yaw);
      const pxVec = x - b.x;
      const pzVec = z - b.z;
      const t = Math.max(-spineHalfLen, Math.min(spineHalfLen, pxVec * fx + pzVec * fz));
      const cx = b.x + fx * t;
      const cz = b.z + fz * t;
      const rx = cx - x;
      const rz = cz - z;
      const dist = Math.hypot(rx, rz);
      if (dist < capRadius) {
        const bx = dist > 0.01 ? rx / dist : fx;
        const bz = dist > 0.01 ? rz / dist : fz;
        const impulse = Math.max(6.5, Math.min(16, (speed || 6) * 1.15));
        b.scatterTimer = 3.5;
        b.swerveTimer = 0;
        b.vx = bx * impulse;
        b.vz = bz * impulse;
        b.spinVel = (rng() > 0.5 ? 1 : -1) * (5 + rng() * 4);
        pileupCount = pileupTimer > 0 ? pileupCount + 1 : 1;
        pileupTimer = 4.0;
        return {
          hit: true,
          type: 'BIKER',
          index: i,
          nx: -bx,
          nz: -bz,
          pushX: -bx * 2.5,
          pushZ: -bz * 2.5,
          pileupCount,
          message: pileupCount >= 2
            ? `${b.routeLabel} bike pileup! x${pileupCount}`
            : `${b.routeLabel} bike pileup!`,
        };
      }
    }

    // 2. Check wild turkeys: bowl them over when biking or fast (speed >= 10);
    //    when walking slowly, chasing turkeys playfully peck as before!
    if (isBiking || speed >= 10) {
      const bowlHitDist = 0.8 + playerRadius;
      for (let i = 0; i < turkeys.length; i++) {
        const tk = turkeys[i];
        if (tk.respawnTimer > 0) continue;
        if (playerY !== undefined) {
          const tkY = Number.isFinite(tk.y) ? tk.y : 0;
          const dy = playerY - tkY;
          if (dy >= 0.65 || dy <= -1.2) continue;
        }
        const d = Math.hypot(tk.x - x, tk.z - z);
        if (d < bowlHitDist) {
          return splatTurkey(tk, x, z, speed, 0, 0);
        }
      }
    } else {
      for (let i = 0; i < turkeys.length; i++) {
        const tk = turkeys[i];
        if (tk.respawnTimer > 0 || tk.peckCooldown > 0 || tk.chaseTimer <= 0) continue;
        if (playerY !== undefined) {
          const tkY = Number.isFinite(tk.y) ? tk.y : 0;
          const dy = playerY - tkY;
          if (dy >= 0.65 || dy <= -1.2) continue;
        }
        const dx = x - tk.x;
        const dz = z - tk.z;
        const d = Math.hypot(dx, dz);
        if (d < turkeyHitDist) {
          tk.peckCooldown = 4.0;
          tk.chaseTimer = 0;
          tk.chaseCooldown = 6.0;
          const nx = d > 0.01 ? dx / d : 1;
          const nz = d > 0.01 ? dz / d : 0;
          return {
            hit: true,
            type: 'TURKEY',
            index: i,
            nx,
            nz,
            pushX: nx * 1.6,
            pushZ: nz * 1.6,
            message: 'Ambushed by a wild Davis turkey!',
          };
        }
      }
    }

    return null;
  }

  // =========================================================================
  // MAIN ANIMATION UPDATE
  // =========================================================================
  const WALL_CHECK_DIST_SQ = 140 * 140;
  let shadowDistSq = 85 * 85;
  let nearMatrixDistSq = 185 * 185;
  const FAR_MATRIX_DIST_SQ = 800 * 800;

  let clock = 0;
  let frameTick = 0;

  /** @param {'low' | 'medium' | 'high'} tier */
  function setQualityTier(tier) {
    if (tier === 'low') {
      shadowDistSq = 0;
      nearMatrixDistSq = 140 * 140;
    } else if (tier === 'high') {
      shadowDistSq = 115 * 115;
      nearMatrixDistSq = 240 * 240;
    } else {
      shadowDistSq = 85 * 85;
      nearMatrixDistSq = 185 * 185;
    }
  }

  /**
   * Throttle matrix composition/upload for distant ambient groups while keeping
   * initial placement, frame 1, and nearby groups at full rate.
   * @param {number} minDistSq
   * @param {boolean} hasPlayer
   */
  function shouldUpdateMatrices(minDistSq, hasPlayer) {
    if (!hasPlayer || frameTick <= 2 || minDistSq <= nearMatrixDistSq) return true;
    if (minDistSq > FAR_MATRIX_DIST_SQ) return false;
    return (frameTick % 4) === 0;
  }

  /**
   * @param {number} dt
   * @param {{ x?: number, z?: number } | null} [playerPos]
   * @param {number} [playerSpeed]
   */
  function update(dt, playerPos = null, playerSpeed = 0) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
    clock += safeDt;
    frameTick += 1;

    if (pileupTimer > 0) {
      pileupTimer = Math.max(0, pileupTimer - safeDt);
      if (pileupTimer === 0) pileupCount = 0;
    }

    if (turkeyComboTimer > 0) {
      turkeyComboTimer = Math.max(0, turkeyComboTimer - safeDt);
      if (turkeyComboTimer === 0) turkeyCombo = 0;
    }

    const hasPlayer = Boolean(playerPos && Number.isFinite(playerPos.x) && Number.isFinite(playerPos.z));
    const px = hasPlayer ? /** @type {number} */ (playerPos?.x) : 0;
    const pz = hasPlayer ? /** @type {number} */ (playerPos?.z) : 0;

    // -----------------------------------------------------------------------
    // Update 80 Surveyed Campus Roundabout & Bike Boulevard Cyclists
    // -----------------------------------------------------------------------
    const bikeSample = { x: 0, z: 0, tx: 0, tz: 0, nx: 1, nz: 0 };
    let bikerMinDistSq = Infinity;
    for (let i = 0; i < BIKER_COUNT; i++) {
      const b = bikers[i];
      const wasFar = hasPlayer && frameTick > 2 && b.lastDistSq > 190 * 190 && b.scatterTimer <= 0;
      if (wasFar && ((i + frameTick) & 1) !== 0) {
        if (b.lastDistSq < bikerMinDistSq) bikerMinDistSq = b.lastDistSq;
        continue;
      }
      const bikeDt = wasFar ? safeDt * 2 : safeDt;
      b.pedalPhase += bikeDt * (b.speed * 1.45);

      if (b.scatterTimer > 0) {
        b.scatterTimer = Math.max(0, b.scatterTimer - bikeDt);
        b.x += b.vx * bikeDt;
        b.z += b.vz * bikeDt;
        if (!hasPlayer || (b.x - px) * (b.x - px) + (b.z - pz) * (b.z - pz) <= WALL_CHECK_DIST_SQ) {
          resolveAmbientWalls(b, 0.7);
        }
        b.vx *= Math.pow(0.22, bikeDt);
        b.vz *= Math.pow(0.22, bikeDt);
        b.yaw += b.spinVel * bikeDt;
        b.spinVel *= Math.pow(0.3, bikeDt);
        b.wheelPhase += Math.hypot(b.vx, b.vz) * bikeDt * 2.0;
        // Dramatic tumble on ground then spring back up in last 0.8s
        if (b.scatterTimer > 0.8) {
          b.roll = THREE.MathUtils.lerp(b.roll, Math.PI * 0.46, Math.min(1, bikeDt * 10));
        } else {
          const rec = b.scatterTimer / 0.8;
          b.roll = Math.PI * 0.46 * rec;
        }
      } else {
        const rt = b.route;
        const speedScale = b.turnSlow > 0 ? 0.55 : 1.0;
        b.s += b.dir * b.speed * speedScale * bikeDt;
        if (rt.closed) {
          b.s = ((b.s % rt.totalLen) + rt.totalLen) % rt.totalLen;
        } else if (b.s >= rt.totalLen) {
          b.s = rt.totalLen;
          b.dir = -1;
        } else if (b.s <= 0) {
          b.s = 0;
          b.dir = 1;
        }

        sampleBikeRoute(rt, b.s, bikeSample);
        const ux = b.dir * bikeSample.tx;
        const uz = b.dir * bikeSample.tz;
        const rx = -uz;
        const rz = ux;

        const targetLat = rt.closed ? b.laneRight : b.dir * b.laneRight;
        const latLerp = 1 - Math.exp(-bikeDt * 5.8);
        b.latOffset = THREE.MathUtils.lerp(b.latOffset, targetLat, latLerp);

        let swerveLat = 0;
        let swerveRoll = 0;
        if (b.swerveTimer > 0) {
          b.swerveTimer = Math.max(0, b.swerveTimer - bikeDt);
          const swFrac = b.swerveTimer / 1.8;
          swerveLat = b.swerveDir * Math.sin((1 - swFrac) * Math.PI) * 1.45;
          swerveRoll = Math.sin(clock * 22 + i * 1.7) * 0.34 * swFrac;
        }

        const targetX = bikeSample.x + bikeSample.nx * b.latOffset + rx * swerveLat;
        const targetZ = bikeSample.z + bikeSample.nz * b.latOffset + rz * swerveLat;
        const rejoinLerp = Math.min(1, bikeDt * 6.5);
        b.x = THREE.MathUtils.lerp(b.x, targetX, rejoinLerp);
        b.z = THREE.MathUtils.lerp(b.z, targetZ, rejoinLerp);

        const wantYaw = Math.atan2(ux, uz);
        let dYaw = shortestAngle(wantYaw, b.yaw);
        if (!rt.closed && Math.abs(Math.abs(dYaw) - Math.PI) < 0.08) {
          dYaw = Math.PI - 0.08;
        }
        b.turnSlow = Math.abs(dYaw) > 0.65 ? 1 : 0;
        b.yaw += dYaw * Math.min(1, bikeDt * 8.5);
        b.wheelPhase += b.speed * speedScale * bikeDt * 3.1;

        const cornerBank = THREE.MathUtils.clamp(-dYaw * 0.24, -0.3, 0.3);
        const targetRoll = cornerBank + Math.sin(b.pedalPhase) * 0.05 + swerveRoll;
        b.roll = THREE.MathUtils.lerp(b.roll, targetRoll, Math.min(1, bikeDt * 10));
      }

      let dSq = Infinity;
      if (hasPlayer) {
        const dx = b.x - px;
        const dz = b.z - pz;
        dSq = dx * dx + dz * dz;
        b.lastDistSq = dSq;
        if (dSq < bikerMinDistSq) bikerMinDistSq = dSq;
      }
      if (!hasPlayer || frameTick <= 2 || dSq <= 160 * 160 || ((i + frameTick) % 4) === 0) {
        b.y = safeGroundY(terrain, b.x, b.z);
      }
    }

    const bikerShadow = hasPlayer ? bikerMinDistSq < shadowDistSq : (shadowDistSq > 0);
    bikerFrameInst.castShadow = bikerShadow;
    bikerTorsoInst.castShadow = bikerShadow;
    bikerPackInst.castShadow = bikerShadow;

    const uploadBikers = shouldUpdateMatrices(bikerMinDistSq, hasPlayer) &&
      (!hasPlayer || frameTick <= 2 || bikerMinDistSq <= 110 * 110 || (frameTick & 1) === 0);
    if (uploadBikers) {
      for (let i = 0; i < BIKER_COUNT; i++) {
        const b = bikers[i];
        // Base biker transform
        dummy.position.set(b.x, b.y + 0.62, b.z);
        dummy.rotation.set(0, b.yaw, b.roll);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        bikerFrameInst.setMatrixAt(i, dummy.matrix);
        matA.copy(dummy.matrix);

        // Front & rear wheels spinning around local X
        subDummy.position.set(0, -0.28, 0.56);
        subDummy.rotation.set(b.wheelPhase, 0, 0);
        subDummy.scale.set(1, 1, 1);
        subDummy.updateMatrix();
        matB.multiplyMatrices(matA, subDummy.matrix);
        bikerWheelInst.setMatrixAt(i * 2, matB);

        subDummy.position.set(0, -0.28, -0.56);
        subDummy.updateMatrix();
        matB.multiplyMatrices(matA, subDummy.matrix);
        bikerWheelInst.setMatrixAt(i * 2 + 1, matB);

        // Rider torso leaning slightly forward + pedaling bob
        const bob = Math.abs(Math.sin(b.pedalPhase)) * 0.06;
        subDummy.position.set(0, 0.62 + bob, -0.08);
        subDummy.rotation.set(0.24, 0, 0);
        subDummy.updateMatrix();
        matB.multiplyMatrices(matA, subDummy.matrix);
        bikerTorsoInst.setMatrixAt(i, matB);

        // Student backpack on rider's back
        subDummy.position.set(0, 0.69 + bob, -0.31);
        subDummy.rotation.set(0.26, 0, 0);
        subDummy.updateMatrix();
        matB.multiplyMatrices(matA, subDummy.matrix);
        bikerPackInst.setMatrixAt(i, matB);

        // Rider head / helmet
        subDummy.position.set(0, 1.12 + bob, 0.06);
        subDummy.rotation.set(0, 0, 0);
        subDummy.updateMatrix();
        matB.multiplyMatrices(matA, subDummy.matrix);
        bikerHeadInst.setMatrixAt(i, matB);
      }
      bikerFrameInst.instanceMatrix.needsUpdate = true;
      bikerWheelInst.instanceMatrix.needsUpdate = true;
      bikerTorsoInst.instanceMatrix.needsUpdate = true;
      bikerPackInst.instanceMatrix.needsUpdate = true;
      bikerHeadInst.instanceMatrix.needsUpdate = true;
    }

    // -----------------------------------------------------------------------
    // Update 12 Tercero Dairy Cows
    // -----------------------------------------------------------------------
    cowEmitT -= safeDt;
    if (cowEmitT <= 0) {
      cowEmitT = 0.2; // 5 Hz: crime tips these live cows, minimap draws them
      for (let i = 0; i < COW_COUNT; i++) {
        cowTelemetry[i].x = cows[i].x;
        cowTelemetry[i].z = cows[i].z;
        cowTelemetry[i].tipped = cows[i].tipTimer > 0;
      }
      bus.emit('cows:update', { cows: cowTelemetry });
    }
    let cowMinDistSq = Infinity;
    for (let i = 0; i < COW_COUNT; i++) {
      const c = cows[i];
      c.grazePhase += safeDt * 2.1;
      if (c.mooTimer > 0) c.mooTimer = Math.max(0, c.mooTimer - safeDt);

      if (c.tipTimer > 0) {
        c.tipTimer = Math.max(0, c.tipTimer - safeDt);
        if (c.tipTimer > 0.9) {
          // Tipped dramatically on its side with funny little leg wiggle
          const wiggle = Math.sin(clock * 14 + i) * 0.08;
          c.roll = THREE.MathUtils.lerp(c.roll, c.tipDir * (Math.PI * 0.5 + wiggle), Math.min(1, safeDt * 9));
        } else {
          // Springy bounce recovery over the final 0.9 seconds
          const t = 1 - c.tipTimer / 0.9; // 0 -> 1
          const spring = Math.exp(-t * 4.5) * Math.cos(t * Math.PI * 3.5);
          c.roll = c.tipDir * Math.PI * 0.5 * spring;
        }
      } else {
        c.roll = THREE.MathUtils.lerp(c.roll, 0, Math.min(1, safeDt * 8));
        c.wanderTimer -= safeDt;
        if (c.wanderTimer <= 0) {
          c.wanderTimer = 3 + rng() * 5;
          // Steer back toward pasture center if wandering near the fence
          const dx = c.homeX - c.x;
          const dz = c.homeZ - c.z;
          if (Math.hypot(dx, dz) > 14) {
            c.targetYaw = Math.atan2(dx, dz) + (rng() - 0.5) * 0.7;
          } else {
            c.targetYaw = c.yaw + (rng() - 0.5) * 2.2;
          }
        }
        // Smooth yaw turn
        let dyaw = c.targetYaw - c.yaw;
        dyaw = Math.atan2(Math.sin(dyaw), Math.cos(dyaw));
        c.yaw += dyaw * Math.min(1, safeDt * 1.4);

        // Gentle grazing pace
        const grazingPause = Math.sin(c.grazePhase * 0.4) > 0.25 ? 0.15 : 1.0;
        c.x += Math.sin(c.yaw) * c.speed * grazingPause * safeDt;
        c.z += Math.cos(c.yaw) * c.speed * grazingPause * safeDt;
        // Clamp softly inside pasture
        c.x = THREE.MathUtils.clamp(c.x, c.homeX - 18, c.homeX + 18);
        c.z = THREE.MathUtils.clamp(c.z, c.homeZ - 11, c.homeZ + 13);
      }

      c.y = safeGroundY(terrain, c.x, c.z);
      if (hasPlayer) {
        const dx = c.x - px;
        const dz = c.z - pz;
        const dSq = dx * dx + dz * dz;
        if (dSq < cowMinDistSq) cowMinDistSq = dSq;
      }
    }

    const cowShadow = hasPlayer ? cowMinDistSq < shadowDistSq : (shadowDistSq > 0);
    cowBodyInst.castShadow = cowShadow;
    cowHeadInst.castShadow = cowShadow;

    if (shouldUpdateMatrices(cowMinDistSq, hasPlayer)) {
      for (let i = 0; i < COW_COUNT; i++) {
        const c = cows[i];
        const liftY = c.tipTimer > 0.9 ? 0.55 : 0.92;

        dummy.position.set(c.x, c.y + liftY, c.z);
        dummy.rotation.set(0, c.yaw, c.roll);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        cowBodyInst.setMatrixAt(i, dummy.matrix);
        matA.copy(dummy.matrix);

        // Two black cow spots on flanks
        subDummy.position.set(0, 0.12, 0.28);
        subDummy.rotation.set(0, 0, 0);
        subDummy.scale.set(1, 1, 1);
        subDummy.updateMatrix();
        matB.multiplyMatrices(matA, subDummy.matrix);
        cowSpotInst.setMatrixAt(i * 2, matB);

        subDummy.position.set(0, -0.05, -0.45);
        subDummy.scale.set(1.01, 0.85, 0.8);
        subDummy.updateMatrix();
        matB.multiplyMatrices(matA, subDummy.matrix);
        cowSpotInst.setMatrixAt(i * 2 + 1, matB);

        // Gentle grazing head-bob (or startled moo lift!)
        const headPitch = c.tipTimer > 0
          ? -0.35
          : (c.mooTimer > 0
            ? (-0.42 + Math.sin(clock * 16 + i) * 0.14)
            : (0.28 + Math.sin(c.grazePhase) * 0.34));
        subDummy.position.set(0, 0.18 - Math.max(0, headPitch) * 0.25, 1.16);
        subDummy.rotation.set(headPitch, 0, 0);
        subDummy.scale.set(1, 1, 1);
        subDummy.updateMatrix();
        matB.multiplyMatrices(matA, subDummy.matrix);
        cowHeadInst.setMatrixAt(i, matB);
      }
      cowBodyInst.instanceMatrix.needsUpdate = true;
      cowSpotInst.instanceMatrix.needsUpdate = true;
      cowHeadInst.instanceMatrix.needsUpdate = true;
    }

    // -----------------------------------------------------------------------
    // Update 12 Wild Davis Turkeys (including airborne roadkill tumble & respawn)
    // -----------------------------------------------------------------------
    let turkeyMinDistSq = Infinity;
    for (let i = 0; i < TURKEY_COUNT; i++) {
      const tk = turkeys[i];
      tk.peckCooldown = Math.max(0, tk.peckCooldown - safeDt);
      tk.chaseCooldown = Math.max(0, tk.chaseCooldown - safeDt);

      // Handle bowled-over airborne tumble + 15s respawn cooldown
      if (tk.respawnTimer > 0) {
        tk.respawnTimer = Math.max(0, tk.respawnTimer - safeDt);

        if (tk.splatTimer > 0) {
          tk.renderMode = 1;
          tk.splatTimer = Math.max(0, tk.splatTimer - safeDt);
          tk.x += tk.vx * safeDt;
          tk.z += tk.vz * safeDt;
          const airDrag = tk.airY > 0.05 ? 0.78 : 0.22;
          tk.vx *= Math.pow(airDrag, safeDt);
          tk.vz *= Math.pow(airDrag, safeDt);

          tk.vy -= 19.5 * safeDt;
          tk.airY += tk.vy * safeDt;
          if (tk.airY < 0) {
            tk.airY = 0;
            if (Math.abs(tk.vy) > 2.2) {
              tk.vy = -tk.vy * 0.42;
              tk.spinX *= 0.72;
              tk.spinZ *= 0.72;
            } else {
              tk.vy = 0;
              tk.spinX *= Math.pow(0.18, safeDt);
              tk.spinZ *= Math.pow(0.18, safeDt);
            }
          }

          tk.rotX += tk.spinX * safeDt;
          tk.rotZ += tk.spinZ * safeDt;
          tk.y = safeGroundY(terrain, tk.x, tk.z);
        } else {
          tk.renderMode = 2;
        }

        if (hasPlayer) {
          const dx = tk.x - px;
          const dz = tk.z - pz;
          const dSq = dx * dx + dz * dz;
          if (dSq < turkeyMinDistSq) turkeyMinDistSq = dSq;
        }

        if (tk.respawnTimer === 0) {
          // Respawn back cleanly on home turf
          tk.x = tk.homeX + (rng() - 0.5) * 26;
          tk.z = tk.homeZ + (rng() - 0.5) * 26;
          tk.y = safeGroundY(terrain, tk.x, tk.z);
          tk.yaw = rng() * Math.PI * 2;
          tk.airY = 0;
          tk.vx = 0;
          tk.vy = 0;
          tk.vz = 0;
          tk.rotX = 0;
          tk.rotZ = 0;
          tk.splatTimer = 0;
          tk.chaseTimer = 0;
          tk.fleeTimer = 0;
        }
        continue;
      }

      tk.renderMode = 0;
      let speed = 1.15;
      const fleeing = tk.fleeTimer > 0;
      if (fleeing) {
        tk.fleeTimer = Math.max(0, tk.fleeTimer - safeDt);
        // Wild zigzag sprint away from bike bell / airhorn!
        tk.yaw += Math.sin(clock * 14 + i * 2.3) * 1.6 * safeDt;
        speed = 8.2;
      } else if (hasPlayer) {
        const dxP = px - tk.x;
        const dzP = pz - tk.z;
        const distSqP = dxP * dxP + dzP * dzP;
        if (tk.chaseTimer <= 0) {
          if (tk.chaseCooldown <= 0 && distSqP < 132.25 && distSqP > 1.0) {
            tk.chaseTimer = 4.5; // Chase nearby player with attitude!
          }
        }
        if (tk.chaseTimer > 0) {
          tk.chaseTimer = Math.max(0, tk.chaseTimer - safeDt);
          if (distSqP > 484) {
            tk.chaseTimer = 0;
            tk.chaseCooldown = 5.0;
          } else {
            const wantYaw = Math.atan2(dxP, dzP);
            let dy = wantYaw - tk.yaw;
            dy = Math.atan2(Math.sin(dy), Math.cos(dy));
            tk.yaw += dy * Math.min(1, safeDt * 6.5);
            speed = Math.min(5.8, Math.max(3.8, (playerSpeed || 4) * 0.75));
          }
        }
      }

      if (!fleeing && tk.chaseTimer <= 0) {
        tk.wanderTimer -= safeDt;
        if (tk.wanderTimer <= 0) {
          tk.wanderTimer = 1.6 + rng() * 3.2;
          const dxH = tk.homeX - tk.x;
          const dzH = tk.homeZ - tk.z;
          if (Math.hypot(dxH, dzH) > 22) {
            tk.yaw = Math.atan2(dxH, dzH) + (rng() - 0.5) * 0.6;
          } else {
            tk.yaw += (rng() - 0.5) * 2.4;
          }
        }
      }

      tk.strutPhase += safeDt * (fleeing ? 24.0 : (tk.chaseTimer > 0 ? 15.0 : 6.0));
      tk.x += Math.sin(tk.yaw) * speed * safeDt;
      tk.z += Math.cos(tk.yaw) * speed * safeDt;
      if (!hasPlayer || (tk.x - px) * (tk.x - px) + (tk.z - pz) * (tk.z - pz) <= WALL_CHECK_DIST_SQ) {
        resolveAmbientWalls(tk, 0.55);
      }
      tk.y = safeGroundY(terrain, tk.x, tk.z);

      if (hasPlayer) {
        const dx = tk.x - px;
        const dz = tk.z - pz;
        const dSq = dx * dx + dz * dz;
        if (dSq < turkeyMinDistSq) turkeyMinDistSq = dSq;
      }
    }

    turkeyBodyInst.castShadow = hasPlayer ? turkeyMinDistSq < shadowDistSq : (shadowDistSq > 0);

    if (shouldUpdateMatrices(turkeyMinDistSq, hasPlayer)) {
      for (let i = 0; i < TURKEY_COUNT; i++) {
        const tk = turkeys[i];
        if (tk.renderMode === 1) {
          const fadeScale = tk.splatTimer < 0.45 ? Math.max(0.01, tk.splatTimer / 0.45) : 1.0;
          dummy.position.set(tk.x, tk.y + 0.36 + tk.airY, tk.z);
          dummy.rotation.set(tk.rotX, tk.yaw, tk.rotZ);
          dummy.scale.set(fadeScale, fadeScale, fadeScale);
          dummy.updateMatrix();
          turkeyBodyInst.setMatrixAt(i, dummy.matrix);
          matA.copy(dummy.matrix);

          subDummy.position.set(0, 0.2, -0.34);
          subDummy.rotation.set(-0.35, 0, 0);
          subDummy.scale.set(1.35, 1.35, 1.35);
          subDummy.updateMatrix();
          matB.multiplyMatrices(matA, subDummy.matrix);
          turkeyTailInst.setMatrixAt(i, matB);

          subDummy.position.set(0, 0.32, 0.34);
          subDummy.rotation.set(0.3, 0, 0);
          subDummy.scale.set(1, 1, 1);
          subDummy.updateMatrix();
          matB.multiplyMatrices(matA, subDummy.matrix);
          turkeyHeadInst.setMatrixAt(i, matB);
          continue;
        }
        if (tk.renderMode === 2) {
          // Hidden cleanly while waiting for 15s respawn
          dummy.position.set(tk.homeX, -50, tk.homeZ);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(0, 0, 0);
          dummy.updateMatrix();
          turkeyBodyInst.setMatrixAt(i, dummy.matrix);
          turkeyTailInst.setMatrixAt(i, dummy.matrix);
          turkeyHeadInst.setMatrixAt(i, dummy.matrix);
          continue;
        }

        const angry = tk.chaseTimer > 0 || tk.fleeTimer > 0;
        const waddle = Math.sin(tk.strutPhase) * (tk.fleeTimer > 0 ? 0.32 : (angry ? 0.24 : 0.12));
        const hop = Math.abs(Math.sin(tk.strutPhase)) * (tk.fleeTimer > 0 ? 0.22 : (angry ? 0.14 : 0.05));

        dummy.position.set(tk.x, tk.y + 0.36 + hop, tk.z);
        dummy.rotation.set(0, tk.yaw, waddle);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        turkeyBodyInst.setMatrixAt(i, dummy.matrix);
        matA.copy(dummy.matrix);

        // Fanned tail feathers (puffs up big when chasing!)
        const tailScale = angry ? 1.45 : 1.0;
        subDummy.position.set(0, 0.2, -0.34);
        subDummy.rotation.set(-0.28, 0, 0);
        subDummy.scale.set(tailScale, tailScale, tailScale);
        subDummy.updateMatrix();
        matB.multiplyMatrices(matA, subDummy.matrix);
        turkeyTailInst.setMatrixAt(i, matB);

        // Bobbing red wattle & head
        const neckBob = Math.sin(tk.strutPhase * 1.2) * 0.12;
        subDummy.position.set(0, 0.32 + neckBob, 0.34);
        subDummy.rotation.set(angry ? 0.45 : 0.1, 0, 0);
        subDummy.scale.set(1, 1, 1);
        subDummy.updateMatrix();
        matB.multiplyMatrices(matA, subDummy.matrix);
        turkeyHeadInst.setMatrixAt(i, matB);
      }
      turkeyBodyInst.instanceMatrix.needsUpdate = true;
      turkeyTailInst.instanceMatrix.needsUpdate = true;
      turkeyHeadInst.instanceMatrix.needsUpdate = true;
    }

    // -----------------------------------------------------------------------
    // Update 36 Pooled Tumbling Feathers (only writes when any feather active)
    // -----------------------------------------------------------------------
    let feathersDirty = false;
    for (let i = 0; i < FEATHER_POOL_SIZE; i++) {
      const f = feathers[i];
      if (!f.active) continue;
      feathersDirty = true;
      f.life -= safeDt;
      if (f.life <= 0) {
        f.active = false;
        dummy.position.set(0, -50, 0);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0, 0, 0);
        dummy.updateMatrix();
        featherInst.setMatrixAt(i, dummy.matrix);
        continue;
      }

      // Gentle air drag + flutter drift + slow feather descent
      const drag = Math.pow(0.28, safeDt);
      f.vx *= drag;
      f.vz *= drag;
      f.vy = Math.max(-2.2, f.vy - 6.8 * safeDt);

      const flutter = Math.sin(clock * 8.5 + f.flutterPhase) * 1.1;
      f.x += (f.vx + flutter) * safeDt;
      f.z += (f.vz + Math.cos(clock * 7.2 + f.flutterPhase) * 0.9) * safeDt;
      f.y += f.vy * safeDt;
      const fg = safeGroundY(terrain, f.x, f.z) + 0.04;
      if (f.y < fg) {
        f.y = fg;
        f.vy = 0;
        f.vx *= 0.5;
        f.vz *= 0.5;
      }

      f.rx += f.vrx * safeDt;
      f.ry += f.vry * safeDt;
      f.rz += f.vrz * safeDt;

      const s = Math.min(1, (f.life / f.maxLife) * 2.2);
      dummy.position.set(f.x, f.y, f.z);
      dummy.rotation.set(f.rx, f.ry, f.rz);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      featherInst.setMatrixAt(i, dummy.matrix);
    }
    if (feathersDirty) {
      featherInst.instanceMatrix.needsUpdate = true;
    }

    // -----------------------------------------------------------------------
    // Update 20 Strolling Aggie Backpack Pedestrians
    // -----------------------------------------------------------------------
    let studentMinDistSq = Infinity;
    for (let i = 0; i < STUDENT_COUNT; i++) {
      const s = students[i];
      s.t += (s.dir * s.speed * safeDt) / s.segLen;
      if (s.t >= 1) {
        s.t = 1;
        s.dir = -1;
      } else if (s.t <= 0) {
        s.t = 0;
        s.dir = 1;
      }
      s.walkPhase += safeDt * s.speed * 5.4;

      const baseX = s.ax + (s.bx - s.ax) * s.t;
      const baseZ = s.az + (s.bz - s.az) * s.t;

      // Gently sidestep & hop if fast player approaches within 2.6m
      if (hasPlayer && playerSpeed > 5) {
        const dxP = s.x - px;
        const dzP = s.z - pz;
        if (dxP * dxP + dzP * dzP < 2.6 * 2.6 && s.sidestepTimer <= 0.25) {
          const sideDot = dxP * s.perpX + dzP * s.perpZ;
          const side = sideDot >= 0 ? 1 : -1;
          s.sidestepTarget = side * 1.45;
          s.sidestepTimer = 1.4;
          if (s.hopTimer <= 0) {
            s.hopDuration = 0.52;
            s.hopTimer = 0.52;
          }
        }
      }

      if (s.sidestepTimer > 0) {
        s.sidestepTimer = Math.max(0, s.sidestepTimer - safeDt);
      }
      const targetSide = s.sidestepTimer > 0 ? s.sidestepTarget : 0;
      s.sidestepOffset = THREE.MathUtils.lerp(s.sidestepOffset, targetSide, Math.min(1, safeDt * 7.5));

      let hopY = 0;
      if (s.hopTimer > 0) {
        s.hopTimer = Math.max(0, s.hopTimer - safeDt);
        const hopFrac = s.hopDuration > 0 ? (s.hopTimer / s.hopDuration) : 0;
        hopY = Math.sin(hopFrac * Math.PI) * 0.42;
      }
      s.hopY = hopY;

      s.x = baseX + s.perpX * s.sidestepOffset;
      s.z = baseZ + s.perpZ * s.sidestepOffset;
      s.y = safeGroundY(terrain, s.x, s.z);

      const wantYaw = Math.atan2(s.dirX * s.dir, s.dirZ * s.dir);
      let dyaw = wantYaw - s.yaw;
      dyaw = Math.atan2(Math.sin(dyaw), Math.cos(dyaw));
      s.yaw += dyaw * Math.min(1, safeDt * 8.0);

      if (hasPlayer) {
        const dx = s.x - px;
        const dz = s.z - pz;
        const dSq = dx * dx + dz * dz;
        if (dSq < studentMinDistSq) studentMinDistSq = dSq;
      }
    }

    const studentShadow = hasPlayer ? studentMinDistSq < shadowDistSq : (shadowDistSq > 0);
    studentTorsoInst.castShadow = studentShadow;
    studentPackInst.castShadow = studentShadow;

    if (shouldUpdateMatrices(studentMinDistSq, hasPlayer)) {
      for (let i = 0; i < STUDENT_COUNT; i++) {
        const s = students[i];
        const stepBob = Math.abs(Math.sin(s.walkPhase)) * 0.07;
        const sway = Math.sin(s.walkPhase) * 0.045;

        dummy.position.set(s.x, s.y + 0.92 + stepBob + s.hopY, s.z);
        dummy.rotation.set(0, s.yaw, sway);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        studentTorsoInst.setMatrixAt(i, dummy.matrix);
        matA.copy(dummy.matrix);

        // Head
        subDummy.position.set(0, 0.54, 0.02);
        subDummy.rotation.set(0, 0, 0);
        subDummy.scale.set(1, 1, 1);
        subDummy.updateMatrix();
        matB.multiplyMatrices(matA, subDummy.matrix);
        studentHeadInst.setMatrixAt(i, matB);

        // Contrasting canvas backpack on back (-Z local)
        subDummy.position.set(0, 0.04, -0.22);
        subDummy.rotation.set(0.06, 0, 0);
        subDummy.scale.set(1, 1, 1);
        subDummy.updateMatrix();
        matB.multiplyMatrices(matA, subDummy.matrix);
        studentPackInst.setMatrixAt(i, matB);
      }
      studentTorsoInst.instanceMatrix.needsUpdate = true;
      studentHeadInst.instanceMatrix.needsUpdate = true;
      studentPackInst.instanceMatrix.needsUpdate = true;
    }

    // -----------------------------------------------------------------------
    // Update 16 Lake Spafford & West Arboretum Mallard Ducks
    // -----------------------------------------------------------------------
    let duckMinDistSq = Infinity;
    for (let i = 0; i < DUCK_COUNT; i++) {
      const dk = ducks[i];
      let boost = 1.0;
      if (dk.burstTimer > 0) {
        dk.burstTimer = Math.max(0, dk.burstTimer - safeDt);
        boost = 2.35;
      }
      dk.theta += dk.angSpeed * boost * safeDt;

      const s1 = Math.sin(dk.theta);
      const c1 = Math.cos(dk.theta);
      let lx;
      let lz;
      let dlx;
      let dlz;
      if (dk.figure8) {
        const s2 = Math.sin(2 * dk.theta);
        const c2 = Math.cos(2 * dk.theta);
        lx = s2 * dk.rx * 0.68;
        lz = s1 * dk.rz;
        dlx = 2 * c2 * dk.rx * 0.68 * dk.angSpeed;
        dlz = c1 * dk.rz * dk.angSpeed;
      } else {
        lx = c1 * dk.rx;
        lz = s1 * dk.rz;
        dlx = -s1 * dk.rx * dk.angSpeed;
        dlz = c1 * dk.rz * dk.angSpeed;
      }

      dk.x = dk.centerX + lx * dk.cosTilt - lz * dk.sinTilt;
      dk.z = dk.centerZ + lx * dk.sinTilt + lz * dk.cosTilt;
      const vx = dlx * dk.cosTilt - dlz * dk.sinTilt;
      const vz = dlx * dk.sinTilt + dlz * dk.cosTilt;
      dk.yaw = Math.atan2(vx, vz);

      const bobFreq = dk.burstTimer > 0 ? 7.2 : 2.8;
      const bob = Math.sin(clock * bobFreq + dk.bobPhase) * (dk.burstTimer > 0 ? 0.04 : 0.025);
      dk.wakePitch = Math.sin(clock * (bobFreq + 0.6) + dk.bobPhase) * (dk.burstTimer > 0 ? 0.14 : 0.06);
      dk.y = DUCK_WATER_Y + bob;

      if (hasPlayer) {
        const dx = dk.x - px;
        const dz = dk.z - pz;
        const dSq = dx * dx + dz * dz;
        if (dSq < duckMinDistSq) duckMinDistSq = dSq;
      }
    }

    if (shouldUpdateMatrices(duckMinDistSq, hasPlayer)) {
      for (let i = 0; i < DUCK_COUNT; i++) {
        const dk = ducks[i];
        dummy.position.set(dk.x, dk.y, dk.z);
        dummy.rotation.set(dk.wakePitch, dk.yaw, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        duckBodyInst.setMatrixAt(i, dummy.matrix);
        matA.copy(dummy.matrix);

        // Mallard head forward & slightly up (+Z local)
        subDummy.position.set(0, 0.19, 0.25);
        subDummy.rotation.set(-dk.wakePitch * 0.5, 0, 0);
        subDummy.scale.set(1, 1, 1);
        subDummy.updateMatrix();
        matB.multiplyMatrices(matA, subDummy.matrix);
        duckHeadInst.setMatrixAt(i, matB);
      }
      duckBodyInst.instanceMatrix.needsUpdate = true;
      duckHeadInst.instanceMatrix.needsUpdate = true;
    }
  }

  function dispose() {
    scene.remove(root);
    for (const g of disposables.geometries) g.dispose();
    for (const m of disposables.materials) m.dispose();
  }

  const roamingInsts = [
    bikerFrameInst, bikerWheelInst, bikerTorsoInst, bikerHeadInst, bikerPackInst,
    cowBodyInst, cowSpotInst, cowHeadInst,
    turkeyBodyInst, turkeyTailInst, turkeyHeadInst, featherInst,
    studentTorsoInst, studentHeadInst, studentPackInst,
    duckBodyInst, duckHeadInst,
  ];

  // Initial placement pass so entities are positioned cleanly on frame 0
  update(0.016, null, 0);

  for (let i = 0; i < roamingInsts.length; i++) {
    const inst = roamingInsts[i];
    if (typeof inst.computeBoundingSphere === 'function') {
      inst.computeBoundingSphere();
    }
    inst.frustumCulled = false;
  }

  return {
    update,
    setQualityTier,
    getNearestCow,
    getBikers: () => bikers,
    tipCow,
    checkCollisions,
    checkTurkeyRunOver,
    scatterNearby,
    onBell: (bx, bz, radius = 16) => scatterNearby(bx, bz, radius),
    dispose,
  };
}
