/**
 * Iconic UC Davis Unitrans Red London Double-Decker Buses & Glowing Bus Stop Shelters.
 *
 * Features:
 *  - 6 moving 3D Unitrans Red Double-Decker Buses (#C8102E + Aggie Gold stripe) with
 *    upper & lower deck warm glowing windows, spinning black tires, glowing headlights,
 *    red tail-lights, and dynamic CanvasTexture glowing amber LED headsigns (front & sides).
 *  - 6 glowing 3D Unitrans Bus Stop Shelters along Davis road corridors with 3.2s dwell stops.
 *  - Bus-surfing roof physics + ground-level collision honk via checkBusInteraction().
 *  - Emits 'unitrans:update' at ~6 Hz and 'unitrans:honk' on bumper collisions.
 *
 * Model convention: forward = -Z, yaw = Math.atan2(-fx, -fz) (matches Three.js rotation.y & minimap).
 */
import * as THREE from 'three';
import {
  CAMPUS_LANDMARKS,
  PARODY_TARGETS,
  DavisBus,
  latLonToWorld,
} from '../../contracts/WORLD_CONTRACT.js';
import { STYLE_GUIDE } from '../../contracts/STYLE_GUIDE.js';

const P = STYLE_GUIDE.palette;
const UNITRANS_RED = 0xc8102e;
const DWELL_SECONDS = 3.2;
const BUS_ROOF_HEIGHT = 4.35;
const BUS_SURF_MIN_Y = 3.2;
const BUS_HALF_W = 1.42;
const BUS_HALF_L = 5.4;

/**
 * @typedef {{ id: string, name: string, roadX: number, roadZ: number, shelterX: number, shelterZ: number, shelterYaw: number, lines: string }} BusStopDef
 * @typedef {{ id: string, line: string, headsign: string, speed: number, phase: number, points: Array<[number, number]> }} RouteDef
 * @typedef {{
 *   id: string,
 *   line: string,
 *   headsign: string,
 *   group: any,
 *   wheels: any[],
 *   tailMat: any,
 *   points: Array<[number, number]>,
 *   segLengths: number[],
 *   cumLengths: number[],
 *   totalLength: number,
 *   stopDists: Array<{ dist: number, stopId: string }>,
 *   dist: number,
 *   cruiseSpeed: number,
 *   speed: number,
 *   dwellTimer: number,
 *   lastStopIdx: number,
 *   x: number,
 *   y: number,
 *   z: number,
 *   vx: number,
 *   vz: number,
 *   yaw: number,
 *   wheelSpin: number,
 *   honkCooldown: number,
 *   stopped: boolean,
 * }} BusRecord
 */

/** @param {any} terrain @param {number} x @param {number} z */
function safeGroundY(terrain, x, z) {
  if (terrain && typeof terrain.getGroundHeight === 'function') {
    const h = terrain.getGroundHeight(x, z);
    return Number.isFinite(h) ? h : 0;
  }
  return 0;
}

/** @param {number} a */
function wrapAngle(a) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

/**
 * Build a glowing amber LED matrix CanvasTexture for Unitrans headsigns.
 * @param {string} line
 * @param {string} text
 * @param {boolean} isSide
 * @param {{ textures: any[], materials: any[] }} disposables
 */
function createLedHeadsignMaterial(line, text, isSide, disposables) {
  if (typeof document === 'undefined') {
    const fallback = new THREE.MeshStandardMaterial({
      color: 0xffb000,
      emissive: 0xff9d00,
      emissiveIntensity: 1.4,
      roughness: 0.35,
    });
    disposables.materials.push(fallback);
    return fallback;
  }

  const canvas = document.createElement('canvas');
  canvas.width = isSide ? 512 : 384;
  canvas.height = 96;
  const ctx = /** @type {CanvasRenderingContext2D | null} */ (canvas.getContext('2d'));

  if (ctx) {
    // Deep matte LED housing background
    ctx.fillStyle = '#110d08';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle amber LED dot-matrix border
    ctx.strokeStyle = '#ff9d00';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);

    // Glowing route badge pill on the left
    ctx.fillStyle = '#c8102e';
    ctx.fillRect(12, 14, 72, canvas.height - 28);
    ctx.strokeStyle = '#ffbf00';
    ctx.lineWidth = 3;
    ctx.strokeRect(12, 14, 72, canvas.height - 28);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffdf6b';
    ctx.font = 'bold 48px "Courier New", monospace';
    ctx.fillText(line, 48, canvas.height * 0.52);

    // Amber LED route text
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffb81c';
    ctx.shadowColor = '#ff8c00';
    ctx.shadowBlur = 10;
    ctx.font = isSide ? 'bold 34px "Courier New", monospace' : 'bold 26px "Courier New", monospace';
    const label = text.toUpperCase();
    ctx.fillText(label, 98, canvas.height * 0.52, canvas.width - 112);

    // Subtle horizontal scanlines for authentic Unitrans LED sign look
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
    for (let y = 0; y < canvas.height; y += 6) {
      ctx.fillRect(0, y, canvas.width, 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  disposables.textures.push(tex);

  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: new THREE.Color(0xffb830),
    emissiveIntensity: 1.35,
    roughness: 0.3,
    metalness: 0.1,
  });
  disposables.materials.push(mat);
  return mat;
}

/**
 * Build a glowing CanvasTexture sign for a Unitrans Bus Stop Shelter.
 * @param {string} stopName
 * @param {string} linesText
 * @param {{ textures: any[], materials: any[] }} disposables
 */
function createShelterSignMaterial(stopName, linesText, disposables) {
  if (typeof document === 'undefined') {
    const fallback = new THREE.MeshStandardMaterial({
      color: UNITRANS_RED,
      emissive: 0xffbf00,
      emissiveIntensity: 0.5,
    });
    disposables.materials.push(fallback);
    return fallback;
  }

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = /** @type {CanvasRenderingContext2D | null} */ (canvas.getContext('2d'));

  if (ctx) {
    ctx.fillStyle = '#022851';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Top Unitrans red header band
    ctx.fillStyle = '#c8102e';
    ctx.fillRect(0, 0, canvas.width, 52);

    // Gold accent stripe
    ctx.fillStyle = '#ffbf00';
    ctx.fillRect(0, 52, canvas.width, 6);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('UNITRANS • UC DAVIS', canvas.width * 0.5, 27);

    ctx.fillStyle = '#ffdf70';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(stopName.toUpperCase(), canvas.width * 0.5, 92, canvas.width - 28);

    ctx.fillStyle = '#d7e7ff';
    ctx.font = 'bold 24px "Courier New", monospace';
    ctx.fillText(`LINES: ${linesText}`, canvas.width * 0.5, 134, canvas.width - 28);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  disposables.textures.push(tex);

  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: new THREE.Color(0xfff0c8),
    emissiveIntensity: 0.85,
    roughness: 0.35,
    metalness: 0.08,
  });
  disposables.materials.push(mat);
  return mat;
}

/**
 * Compute closed polyline cumulative segment lengths and stop distances.
 * @param {Array<[number, number]>} points
 * @param {BusStopDef[]} stops
 */
function buildRouteMetrics(points, stops) {
  const n = points.length;
  /** @type {number[]} */
  const segLengths = [];
  /** @type {number[]} */
  const cumLengths = [0];
  let totalLength = 0;

  for (let i = 0; i < n; i++) {
    const a = points[i];
    const b = points[(i + 1) % n];
    const len = Math.max(0.001, Math.hypot(b[0] - a[0], b[1] - a[1]));
    segLengths.push(len);
    totalLength += len;
    cumLengths.push(totalLength);
  }

  /** @type {Array<{ dist: number, stopId: string }>} */
  const stopDists = [];
  for (let i = 0; i < n; i++) {
    const [px, pz] = points[i];
    for (let s = 0; s < stops.length; s++) {
      const st = stops[s];
      if (Math.hypot(px - st.roadX, pz - st.roadZ) < 6.0) {
        stopDists.push({ dist: cumLengths[i], stopId: st.id });
        break;
      }
    }
  }

  return { segLengths, cumLengths, totalLength, stopDists };
}

/**
 * Sample a closed polyline at arc-length distance `s` (wrapped to [0, totalLength)).
 * @param {Array<[number, number]>} points
 * @param {number[]} segLengths
 * @param {number[]} cumLengths
 * @param {number} totalLength
 * @param {number} s
 */
function sampleClosedPolyline(points, segLengths, cumLengths, totalLength, s) {
  const wrapped = ((s % totalLength) + totalLength) % totalLength;
  const n = points.length;
  let segIdx = 0;
  for (let i = 0; i < n; i++) {
    if (wrapped <= cumLengths[i + 1] || i === n - 1) {
      segIdx = i;
      break;
    }
  }

  const segLen = segLengths[segIdx];
  const t = Math.max(0, Math.min(1, (wrapped - cumLengths[segIdx]) / segLen));
  const a = points[segIdx];
  const b = points[(segIdx + 1) % n];
  const x = a[0] + (b[0] - a[0]) * t;
  const z = a[1] + (b[1] - a[1]) * t;
  const fx = (b[0] - a[0]) / segLen;
  const fz = (b[1] - a[1]) / segLen;
  return { x, z, fx, fz, yaw: Math.atan2(-fx, -fz) };
}

/**
 * Create the 6 moving Unitrans Red Double-Decker Buses and 6 glowing Bus Stop Shelters.
 * @param {any} scene
 * @param {any} terrain
 * @param {{ bus?: any }} [options]
 */
export function createUnitrans(scene, terrain, { bus = DavisBus } = {}) {
  const root = new THREE.Group();
  root.name = 'UnitransDoubleDeckers';
  scene.add(root);

  /** @type {{ geometries: any[], materials: any[], textures: any[] }} */
  const disposables = { geometries: [], materials: [], textures: [] };
  const trackGeo = (g) => { disposables.geometries.push(g); return g; };
  const trackMat = (m) => { disposables.materials.push(m); return m; };

  // Contract-derived key landmarks
  const mu = latLonToWorld(CAMPUS_LANDMARKS.MU_SPAWN.lat, CAMPUS_LANDMARKS.MU_SPAWN.lon);
  const shields = latLonToWorld(CAMPUS_LANDMARKS.SHIELDS_LIBRARY.lat, CAMPUS_LANDMARKS.SHIELDS_LIBRARY.lon);
  const silo = latLonToWorld(CAMPUS_LANDMARKS.SILO_CASINO.lat, CAMPUS_LANDMARKS.SILO_CASINO.lon);
  const crazy = latLonToWorld(PARODY_TARGETS.CRAZY_DEEDS.lat, PARODY_TARGETS.CRAZY_DEEDS.lon);
  const depot = latLonToWorld(CAMPUS_LANDMARKS.AMTRAK_DEPOT.lat, CAMPUS_LANDMARKS.AMTRAK_DEPOT.lon);

  // =========================================================================
  // 1. SIX GLOWING UNITRANS BUS STOP SHELTERS (verified >= 11m clear of all buildings)
  // =========================================================================
  const gStX = Math.round(crazy.x - 14); // ~882 (G Street corridor)
  const siloX = Math.round(silo.x);      // ~-287 (California Ave)
  const depotX = Math.round(depot.x - 16); // ~1010
  const depotZ = Math.round(depot.z + 6);  // ~-172

  /** @type {BusStopDef[]} */
  const BUS_STOPS = [
    {
      id: 'STOP_MU',
      name: 'MU Terminal',
      roadX: Math.round(mu.x),
      roadZ: -140,
      shelterX: Math.round(mu.x),
      shelterZ: -148,
      shelterYaw: 0,
      lines: 'A • B • D • G • V • W',
    },
    {
      id: 'STOP_SILO',
      name: 'Silo Terminal',
      roadX: siloX,
      roadZ: 290,
      shelterX: siloX - 8,
      shelterZ: 290,
      shelterYaw: Math.PI * 0.5,
      lines: 'A • B • V • W',
    },
    {
      id: 'STOP_SHIELDS',
      name: 'Shields Plaza',
      roadX: Math.round(shields.x),
      roadZ: 214,
      shelterX: Math.round(shields.x) - 9,
      shelterZ: 214,
      shelterYaw: Math.PI * 0.5,
      lines: 'A • B',
    },
    {
      id: 'STOP_TERCERO',
      name: 'Tercero Stop',
      roadX: -810,
      roadZ: 560,
      shelterX: -818,
      shelterZ: 560,
      shelterYaw: Math.PI * 0.5,
      lines: 'V • W',
    },
    {
      id: 'STOP_DOWNTOWN_G',
      name: 'Downtown G St.',
      roadX: gStX,
      roadZ: -240,
      shelterX: gStX - 8,
      shelterZ: -240,
      shelterYaw: Math.PI * 0.5,
      lines: 'G • D',
    },
    {
      id: 'STOP_AMTRAK',
      name: 'Amtrak Depot',
      roadX: depotX,
      roadZ: depotZ,
      shelterX: depotX + 8,
      shelterZ: depotZ,
      shelterYaw: -Math.PI * 0.5,
      lines: 'G • D',
    },
  ];

  // Shared shelter geometries & materials
  const matShelterNavy = trackMat(new THREE.MeshStandardMaterial({ color: P.aggieNavy, roughness: 0.55, metalness: 0.25 }));
  const matShelterRed = trackMat(new THREE.MeshStandardMaterial({ color: UNITRANS_RED, roughness: 0.45, metalness: 0.15 }));
  const matShelterGold = trackMat(new THREE.MeshStandardMaterial({ color: P.aggieGold, roughness: 0.4, metalness: 0.2 }));
  const matShelterGlass = trackMat(new THREE.MeshStandardMaterial({
    color: 0xaad8ff,
    emissive: 0x1c3d5a,
    emissiveIntensity: 0.35,
    roughness: 0.15,
    metalness: 0.1,
    transparent: true,
    opacity: 0.42,
  }));
  const matShelterBench = trackMat(new THREE.MeshStandardMaterial({ color: 0x8f623c, roughness: 0.8 }));
  const matBeaconGlow = trackMat(new THREE.MeshStandardMaterial({
    color: 0xffd166,
    emissive: 0xffaa00,
    emissiveIntensity: 1.8,
    roughness: 0.2,
  }));
  const matPadConcrete = trackMat(new THREE.MeshStandardMaterial({ color: P.deathStarConcrete, roughness: 0.9 }));

  const shelterPadGeo = trackGeo(new THREE.BoxGeometry(6.8, 0.16, 3.0));
  const shelterPostGeo = trackGeo(new THREE.BoxGeometry(0.16, 2.7, 0.16));
  const shelterRoofGeo = trackGeo(new THREE.BoxGeometry(6.4, 0.22, 2.6));
  const shelterTrimGeo = trackGeo(new THREE.BoxGeometry(6.5, 0.1, 2.7));
  const shelterBackGlassGeo = trackGeo(new THREE.BoxGeometry(5.6, 2.1, 0.08));
  const shelterBenchGeo = trackGeo(new THREE.BoxGeometry(3.8, 0.14, 0.6));
  const shelterBenchLegGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.48, 0.5));
  const shelterSignBoxGeo = trackGeo(new THREE.BoxGeometry(4.4, 0.92, 0.16));
  const shelterTotemPoleGeo = trackGeo(new THREE.CylinderGeometry(0.09, 0.11, 3.6, 8));
  const shelterBeaconGeo = trackGeo(new THREE.SphereGeometry(0.24, 10, 8));

  /** @type {any[]} */
  const shelterBeacons = [];

  for (let i = 0; i < BUS_STOPS.length; i++) {
    const st = BUS_STOPS[i];
    const g = new THREE.Group();
    g.name = `UnitransShelter_${st.id}`;
    const sy = safeGroundY(terrain, st.shelterX, st.shelterZ);
    g.position.set(st.shelterX, sy, st.shelterZ);
    g.rotation.y = st.shelterYaw;

    const pad = new THREE.Mesh(shelterPadGeo, matPadConcrete);
    pad.position.set(0, 0.08, 0);
    pad.receiveShadow = true;
    g.add(pad);

    // Four steel support posts
    const postCoords = [[-2.8, -0.95], [2.8, -0.95], [-2.8, 0.95], [2.8, 0.95]];
    for (let k = 0; k < postCoords.length; k++) {
      const post = new THREE.Mesh(shelterPostGeo, matShelterNavy);
      post.position.set(postCoords[k][0], 1.45, postCoords[k][1]);
      post.castShadow = true;
      g.add(post);
    }

    // Iconic red roof canopy + Aggie Gold edge trim
    const roof = new THREE.Mesh(shelterRoofGeo, matShelterRed);
    roof.position.set(0, 2.86, 0);
    roof.castShadow = true;
    g.add(roof);

    const trim = new THREE.Mesh(shelterTrimGeo, matShelterGold);
    trim.position.set(0, 2.72, 0);
    g.add(trim);

    // Glowing overhead backlit sign facing the road (+Z local)
    const signMat = createShelterSignMaterial(st.name, st.lines, disposables);
    const signBoard = new THREE.Mesh(shelterSignBoxGeo, signMat);
    signBoard.position.set(0, 3.42, 0.9);
    g.add(signBoard);

    // Glass windbreak back panel
    const backGlass = new THREE.Mesh(shelterBackGlassGeo, matShelterGlass);
    backGlass.position.set(0, 1.45, -0.92);
    g.add(backGlass);

    // Waiting bench
    const bench = new THREE.Mesh(shelterBenchGeo, matShelterBench);
    bench.position.set(-0.3, 0.62, -0.32);
    g.add(bench);
    const legL = new THREE.Mesh(shelterBenchLegGeo, matShelterNavy);
    legL.position.set(-1.7, 0.34, -0.32);
    const legR = new THREE.Mesh(shelterBenchLegGeo, matShelterNavy);
    legR.position.set(1.1, 0.34, -0.32);
    g.add(legL, legR);

    // Glowing amber Unitrans bus-stop beacon pole on the side
    const totem = new THREE.Mesh(shelterTotemPoleGeo, matShelterRed);
    totem.position.set(3.5, 1.85, 0.7);
    g.add(totem);

    const beacon = new THREE.Mesh(shelterBeaconGeo, matBeaconGlow);
    beacon.position.set(3.5, 3.76, 0.7);
    g.add(beacon);
    shelterBeacons.push(beacon);

    root.add(g);
  }

  // =========================================================================
  // 2. SIX MOVING UNITRANS LONDON DOUBLE-DECKER BUSES
  //    Every loop is surveyed clear of all 1,965 campus buildings, landmarks & water (>= 3.0m clearance)
  // =========================================================================
  /** @type {RouteDef[]} */
  const ROUTE_DEFS = [
    {
      id: 'unitrans_A',
      line: 'A',
      headsign: 'A • SILO TERMINAL',
      speed: 16.5,
      phase: 0.04,
      points: [
        [0, -140],        // MU Terminal
        [-156, 132],
        [-162, 156],
        [-168, 192],
        [-234, 252],
        [-264, 294],
        [siloX, 290],     // Silo Terminal
        [-48, 294],
        [-12, 228],
        [0, 214],         // Shields Plaza
        [114, 42],
        [234, -84],
        [222, -156],
        [204, -174],
        [18, -150],
      ],
    },
    {
      id: 'unitrans_V',
      line: 'V',
      headsign: 'V • WEST VILLAGE',
      speed: 18.0,
      phase: 0.12,
      points: [
        [siloX, 290],     // Silo Terminal
        [-750, 306],
        [-810, 504],
        [-810, 560],      // Tercero Stop
        [-810, 200],
        [-804, -6],
        [-756, -60],
        [-600, -180],
        [-594, -114],
        [-570, -96],
        [-282, -78],
        [0, -140],        // MU Terminal
        [-156, 132],
        [-162, 156],
        [-168, 192],
        [-234, 252],
        [-264, 294],
      ],
    },
    {
      id: 'unitrans_G',
      line: 'G',
      headsign: 'G • DOWNTOWN G ST',
      speed: 19.0,
      phase: 0.08,
      points: [
        [0, -140],        // MU Terminal
        [432, -228],
        [732, -294],
        [786, -306],
        [834, -240],
        [gStX, -240],     // Downtown G St. Stop (Crazy Deeds)
        [948, -198],
        [996, -186],
        [depotX, depotZ], // Amtrak Depot Stop
        [960, -198],
        [936, -186],
        [918, -156],
        [876, -144],
        [840, -144],
        [816, -162],
        [762, -168],
        [606, -126],
        [456, -96],
        [396, -216],
      ],
    },
    {
      id: 'unitrans_W',
      line: 'W',
      headsign: 'W • TERCERO EXPRESS',
      speed: 18.0,
      phase: 0.62, // Opposite phase of V
      points: [
        [siloX, 290],     // Silo Terminal
        [-750, 306],
        [-810, 504],
        [-810, 560],      // Tercero Stop
        [-810, 200],
        [-804, -6],
        [-756, -60],
        [-600, -180],
        [-594, -114],
        [-570, -96],
        [-282, -78],
        [0, -140],        // MU Terminal
        [-156, 132],
        [-162, 156],
        [-168, 192],
        [-234, 252],
        [-264, 294],
      ],
    },
    {
      id: 'unitrans_B',
      line: 'B',
      headsign: 'B • ARBORETUM LOOP',
      speed: 15.5,
      phase: 0.3,
      points: [
        [0, -140],        // MU Terminal
        [198, -174],
        [210, -168],
        [222, -156],
        [324, 234],
        [320, 250],
        [84, 426],
        [0, 420],         // North Arboretum Bridgehead
        [-54, 330],
        [-204, 324],
        [siloX, 290],     // Silo Terminal
        [-48, 294],
        [-12, 228],
        [0, 214],         // Shields Plaza
        [0, 50],          // Quad Spine North
        [48, -96],
      ],
    },
    {
      id: 'unitrans_D',
      line: 'D',
      headsign: 'D • DAVIS DEPOT',
      speed: 19.0,
      phase: 0.58, // Opposite phase of G
      points: [
        [0, -140],        // MU Terminal
        [432, -228],
        [732, -294],
        [786, -306],
        [834, -240],
        [gStX, -240],     // Downtown G St. Stop
        [948, -198],
        [996, -186],
        [depotX, depotZ], // Amtrak Depot Stop
        [960, -198],
        [936, -186],
        [918, -156],
        [876, -144],
        [840, -144],
        [816, -162],
        [762, -168],
        [606, -126],
        [456, -96],
        [396, -216],
      ],
    },
  ];

  // Shared double-decker bus geometries & materials (minimizes draw calls & memory)
  const matBusRed = trackMat(new THREE.MeshStandardMaterial({ color: UNITRANS_RED, roughness: 0.38, metalness: 0.18 }));
  const matBusRedDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x990b22, roughness: 0.48, metalness: 0.2 }));
  const matBusGold = trackMat(new THREE.MeshStandardMaterial({ color: P.aggieGold, roughness: 0.35, metalness: 0.25 }));
  const matBusWindow = trackMat(new THREE.MeshStandardMaterial({
    color: 0xfff0c8,
    emissive: 0xffc864,
    emissiveIntensity: 0.72,
    roughness: 0.18,
    metalness: 0.25,
  }));
  const matWindshield = trackMat(new THREE.MeshStandardMaterial({
    color: 0x1e2c3d,
    emissive: 0x3b4d63,
    emissiveIntensity: 0.35,
    roughness: 0.12,
    metalness: 0.55,
  }));
  const matTire = trackMat(new THREE.MeshStandardMaterial({ color: 0x1a1d21, roughness: 0.85 }));
  const matHubcap = trackMat(new THREE.MeshStandardMaterial({ color: 0xd0d5dc, roughness: 0.35, metalness: 0.65 }));
  const matBumper = trackMat(new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.65, metalness: 0.35 }));
  const matHeadlight = trackMat(new THREE.MeshStandardMaterial({
    color: 0xfffce0,
    emissive: 0xffe994,
    emissiveIntensity: 2.1,
    roughness: 0.15,
  }));

  // Geometries for double-decker bus (total roof top = 4.35m)
  const lowerBodyGeo = trackGeo(new THREE.BoxGeometry(2.65, 1.85, 10.4));
  const upperBodyGeo = trackGeo(new THREE.BoxGeometry(2.62, 1.82, 10.2));
  const roofCapGeo = trackGeo(new THREE.BoxGeometry(2.48, 0.18, 9.9));
  const roofRailGeo = trackGeo(new THREE.BoxGeometry(2.54, 0.08, 9.6));
  const goldStripeGeo = trackGeo(new THREE.BoxGeometry(2.71, 0.24, 10.48));
  const lowerSkirtGeo = trackGeo(new THREE.BoxGeometry(2.70, 0.14, 10.46));
  const sideWinStripGeo = trackGeo(new THREE.BoxGeometry(2.70, 0.82, 8.6));
  const frontUpperWinGeo = trackGeo(new THREE.BoxGeometry(2.34, 0.88, 0.08));
  const frontLowerWinGeo = trackGeo(new THREE.BoxGeometry(2.28, 0.96, 0.08));
  const rearWinGeo = trackGeo(new THREE.BoxGeometry(2.24, 0.82, 0.08));
  const bumperGeo = trackGeo(new THREE.BoxGeometry(2.72, 0.34, 0.35));
  const headlightGeo = trackGeo(new THREE.BoxGeometry(0.38, 0.22, 0.1));
  const taillightGeo = trackGeo(new THREE.BoxGeometry(0.34, 0.32, 0.1));
  const grilleGeo = trackGeo(new THREE.BoxGeometry(1.18, 0.44, 0.1));
  const frontSignGeo = trackGeo(new THREE.BoxGeometry(2.22, 0.46, 0.12));
  const sideSignGeo = trackGeo(new THREE.BoxGeometry(0.1, 0.42, 2.9));
  const doorGeo = trackGeo(new THREE.BoxGeometry(0.08, 1.72, 1.15));
  const wheelTireGeo = trackGeo(new THREE.CylinderGeometry(0.52, 0.52, 0.34, 12));
  wheelTireGeo.rotateZ(Math.PI * 0.5);
  const wheelHubGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.37, 8));
  wheelHubGeo.rotateZ(Math.PI * 0.5);
  const mirrorArmGeo = trackGeo(new THREE.BoxGeometry(0.34, 0.06, 0.06));
  const mirrorGlassGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.32, 0.16));

  /**
   * Build one complete 3D Unitrans London Double-Decker Bus mesh hierarchy (forward = -Z).
   * @param {RouteDef} def
   */
  function buildDoubleDeckerBus(def) {
    const group = new THREE.Group();
    group.name = `UnitransBus_${def.line}`;

    // Per-bus tail-light material so brake lights flare bright red while stopped
    const tailMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0xff2424,
      emissive: 0xff1212,
      emissiveIntensity: 1.4,
      roughness: 0.25,
    }));

    // Body sub-group for subtle engine/suspension bounce
    const body = new THREE.Group();
    group.add(body);

    // Lower deck hull (y: 0.56 .. 2.41)
    const lowerDeck = new THREE.Mesh(lowerBodyGeo, matBusRed);
    lowerDeck.position.set(0, 1.48, 0);
    lowerDeck.castShadow = true;
    lowerDeck.receiveShadow = true;
    body.add(lowerDeck);

    // Aggie Gold signature belt stripe between decks (y = 2.40)
    const goldBelt = new THREE.Mesh(goldStripeGeo, matBusGold);
    goldBelt.position.set(0, 2.4, 0);
    body.add(goldBelt);

    // Lower skirt gold pinstripe
    const lowerTrim = new THREE.Mesh(lowerSkirtGeo, matBusGold);
    lowerTrim.position.set(0, 0.64, 0);
    body.add(lowerTrim);

    // Upper deck hull (y: 2.39 .. 4.21)
    const upperDeck = new THREE.Mesh(upperBodyGeo, matBusRed);
    upperDeck.position.set(0, 3.3, 0.05);
    upperDeck.castShadow = true;
    upperDeck.receiveShadow = true;
    body.add(upperDeck);

    // Curved-feel London bus roof cap topping out cleanly at y = 4.35m (bus-surf surface!)
    const roofCap = new THREE.Mesh(roofCapGeo, matBusRedDark);
    roofCap.position.set(0, 4.26, 0.05);
    roofCap.receiveShadow = true;
    body.add(roofCap);

    const roofRail = new THREE.Mesh(roofRailGeo, matBusGold);
    roofRail.position.set(0, 4.33, 0.05);
    body.add(roofRail);

    // Warm glowing upper & lower side window bands
    const lowerSideWins = new THREE.Mesh(sideWinStripGeo, matBusWindow);
    lowerSideWins.position.set(0, 1.72, 0.28);
    body.add(lowerSideWins);

    const upperSideWins = new THREE.Mesh(sideWinStripGeo, matBusWindow);
    upperSideWins.position.set(0, 3.45, 0.15);
    body.add(upperSideWins);

    // Front lower & upper windshields (-Z is front!)
    const frontLowerWin = new THREE.Mesh(frontLowerWinGeo, matWindshield);
    frontLowerWin.position.set(0, 1.72, -5.21);
    body.add(frontLowerWin);

    const frontUpperWin = new THREE.Mesh(frontUpperWinGeo, matBusWindow);
    frontUpperWin.position.set(0, 3.48, -5.06);
    body.add(frontUpperWin);

    // Rear deck windows (+Z is back)
    const rearUpperWin = new THREE.Mesh(rearWinGeo, matBusWindow);
    rearUpperWin.position.set(0, 3.45, 5.16);
    const rearLowerWin = new THREE.Mesh(rearWinGeo, matBusWindow);
    rearLowerWin.position.set(0, 1.72, 5.21);
    body.add(rearUpperWin, rearLowerWin);

    // Front & rear dark bumpers + London front grille
    const frontBumper = new THREE.Mesh(bumperGeo, matBumper);
    frontBumper.position.set(0, 0.62, -5.26);
    const rearBumper = new THREE.Mesh(bumperGeo, matBumper);
    rearBumper.position.set(0, 0.62, 5.26);
    const grille = new THREE.Mesh(grilleGeo, matBumper);
    grille.position.set(0, 0.98, -5.22);
    body.add(frontBumper, rearBumper, grille);

    // Glowing headlights (front -Z)
    const hlL = new THREE.Mesh(headlightGeo, matHeadlight);
    hlL.position.set(-0.95, 0.96, -5.22);
    const hlR = new THREE.Mesh(headlightGeo, matHeadlight);
    hlR.position.set(0.95, 0.96, -5.22);
    body.add(hlL, hlR);

    // Glowing red tail-lights (rear +Z)
    const tlL = new THREE.Mesh(taillightGeo, tailMat);
    tlL.position.set(-1.02, 1.05, 5.22);
    const tlR = new THREE.Mesh(taillightGeo, tailMat);
    tlR.position.set(1.02, 1.05, 5.22);
    body.add(tlL, tlR);

    // Curbside boarding door on +X side near front
    const door = new THREE.Mesh(doorGeo, matBumper);
    door.position.set(1.33, 1.44, -3.55);
    body.add(door);

    // Side mirrors
    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(mirrorArmGeo, matBumper);
      arm.position.set(side * 1.45, 2.05, -5.05);
      const mir = new THREE.Mesh(mirrorGlassGeo, matBumper);
      mir.position.set(side * 1.62, 1.94, -5.12);
      body.add(arm, mir);
    }

    // Dynamic glowing amber LED headsigns (front & both sides)
    const frontLedMat = createLedHeadsignMaterial(def.line, def.headsign, false, disposables);
    const sideLedMat = createLedHeadsignMaterial(def.line, def.headsign, true, disposables);

    const frontSign = new THREE.Mesh(frontSignGeo, frontLedMat);
    frontSign.position.set(0, 2.66, -5.18);
    body.add(frontSign);

    const sideSignR = new THREE.Mesh(sideSignGeo, sideLedMat);
    sideSignR.position.set(1.36, 2.66, -1.8);
    const sideSignL = new THREE.Mesh(sideSignGeo, sideLedMat);
    sideSignL.position.set(-1.36, 2.66, -1.8);
    body.add(sideSignR, sideSignL);

    // 6 black rubber tires with metallic hubs (2 front steer + 4 dual rear axles)
    /** @type {any[]} */
    const wheels = [];
    const wheelCoords = [
      [-1.22, -3.25],
      [1.22, -3.25],
      [-1.22, 2.35],
      [1.22, 2.35],
      [-1.22, 3.65],
      [1.22, 3.65],
    ];
    for (let i = 0; i < wheelCoords.length; i++) {
      const wg = new THREE.Group();
      wg.position.set(wheelCoords[i][0], 0.52, wheelCoords[i][1]);
      const tire = new THREE.Mesh(wheelTireGeo, matTire);
      const hub = new THREE.Mesh(wheelHubGeo, matHubcap);
      wg.add(tire, hub);
      group.add(wg);
      wheels.push(wg);
    }

    return { group, wheels, tailMat, body };
  }

  /** @type {BusRecord[]} */
  const buses = [];

  for (let i = 0; i < ROUTE_DEFS.length; i++) {
    const def = ROUTE_DEFS[i];
    const metrics = buildRouteMetrics(def.points, BUS_STOPS);
    const built = buildDoubleDeckerBus(def);
    root.add(built.group);

    const initDist = def.phase * metrics.totalLength;
    const pose = sampleClosedPolyline(
      def.points,
      metrics.segLengths,
      metrics.cumLengths,
      metrics.totalLength,
      initDist,
    );
    const gy = safeGroundY(terrain, pose.x, pose.z);
    built.group.position.set(pose.x, gy, pose.z);
    built.group.rotation.y = pose.yaw;

    buses.push({
      id: def.id,
      line: def.line,
      headsign: def.headsign,
      group: built.group,
      wheels: built.wheels,
      tailMat: built.tailMat,
      points: def.points,
      segLengths: metrics.segLengths,
      cumLengths: metrics.cumLengths,
      totalLength: metrics.totalLength,
      stopDists: metrics.stopDists,
      dist: initDist,
      cruiseSpeed: def.speed,
      speed: def.speed,
      dwellTimer: 0,
      lastStopIdx: -1,
      x: pose.x,
      y: gy,
      z: pose.z,
      vx: pose.fx * def.speed,
      vz: pose.fz * def.speed,
      yaw: pose.yaw,
      wheelSpin: 0,
      honkCooldown: 0,
      stopped: false,
    });
  }

  // =========================================================================
  // 3. UPDATE LOOP & 6 Hz MINIMAP TELEMETRY
  // =========================================================================
  let clock = 0;
  let emitAccum = 0;

  /**
   * Advance all 6 Unitrans buses along their routes, stopping 3.2s at shelters.
   * @param {number} dt
   * @param {{ x?: number, y?: number, z?: number } | null} [_playerPos]
   */
  function update(dt, _playerPos = null) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
    clock += safeDt;

    // Gentle beacon pulse on the 6 Unitrans shelters
    matBeaconGlow.emissiveIntensity = 1.45 + Math.sin(clock * 3.8) * 0.45;
    for (let i = 0; i < shelterBeacons.length; i++) {
      const s = 0.94 + Math.sin(clock * 3.8 + i) * 0.08;
      shelterBeacons[i].scale.set(s, s, s);
    }

    for (let i = 0; i < buses.length; i++) {
      const b = buses[i];
      if (b.honkCooldown > 0) b.honkCooldown = Math.max(0, b.honkCooldown - safeDt);

      const prevX = b.x;
      const prevZ = b.z;

      if (b.dwellTimer > 0) {
        b.dwellTimer = Math.max(0, b.dwellTimer - safeDt);
        b.speed = Math.max(0, b.speed - 18 * safeDt);
        b.stopped = true;
        b.tailMat.emissiveIntensity = 2.6 + Math.sin(clock * 12) * 0.4;
      } else {
        b.stopped = false;
        b.tailMat.emissiveIntensity = 1.25;

        // Check distance to nearest upcoming stop for smooth braking & exact stop trigger
        let distToNextStop = Infinity;
        let nextStopIdx = -1;
        for (let s = 0; s < b.stopDists.length; s++) {
          let ahead = b.stopDists[s].dist - b.dist;
          if (ahead < -0.5) ahead += b.totalLength;
          if (ahead >= 0 && ahead < distToNextStop) {
            distToNextStop = ahead;
            nextStopIdx = s;
          }
        }

        // Smooth approach deceleration within 26m of a shelter
        let targetSpeed = b.cruiseSpeed;
        if (nextStopIdx !== -1 && nextStopIdx !== b.lastStopIdx && distToNextStop < 26) {
          targetSpeed = Math.max(3.2, b.cruiseSpeed * (distToNextStop / 26));
        }

        const accel = targetSpeed < b.speed ? 14.0 : 8.5;
        if (b.speed < targetSpeed) {
          b.speed = Math.min(targetSpeed, b.speed + accel * safeDt);
        } else {
          b.speed = Math.max(targetSpeed, b.speed - accel * safeDt);
        }

        const step = b.speed * safeDt;
        // Trigger 3.2s shelter stop when crossing a bus stop distance
        if (nextStopIdx !== -1 && nextStopIdx !== b.lastStopIdx && distToNextStop <= step + 0.85) {
          b.dist = b.stopDists[nextStopIdx].dist;
          b.dwellTimer = DWELL_SECONDS;
          b.lastStopIdx = nextStopIdx;
          b.speed = 0;
          b.stopped = true;
        } else {
          b.dist = (b.dist + step) % b.totalLength;
          if (b.lastStopIdx !== -1 && distToNextStop > 18) {
            // Clear lastStopIdx once bus has departed the stop
            let distFromLast = b.dist - b.stopDists[b.lastStopIdx].dist;
            if (distFromLast < 0) distFromLast += b.totalLength;
            if (distFromLast > 18 && distFromLast < b.totalLength - 18) {
              b.lastStopIdx = -1;
            }
          }
        }
      }

      const pose = sampleClosedPolyline(
        b.points,
        b.segLengths,
        b.cumLengths,
        b.totalLength,
        b.dist,
      );

      // Smoothly interpolate yaw around corners so double-deckers turn naturally
      const yawDiff = wrapAngle(pose.yaw - b.yaw);
      b.yaw = wrapAngle(b.yaw + yawDiff * Math.min(1, safeDt * 6.5));

      b.x = pose.x;
      b.z = pose.z;
      b.y = safeGroundY(terrain, b.x, b.z);

      if (safeDt > 1e-5) {
        b.vx = (b.x - prevX) / safeDt;
        b.vz = (b.z - prevZ) / safeDt;
      } else {
        b.vx = 0;
        b.vz = 0;
      }

      // Subtle engine idle / road suspension bounce
      const bounceY = b.stopped
        ? Math.sin(clock * 8.5 + i) * 0.015
        : Math.sin(clock * 14 + i * 2) * 0.03;

      b.group.position.set(b.x, b.y + bounceY, b.z);
      b.group.rotation.y = b.yaw;

      // Spin wheels proportional to road speed
      b.wheelSpin -= (b.speed * safeDt) / 0.52;
      for (let w = 0; w < b.wheels.length; w++) {
        b.wheels[w].rotation.x = b.wheelSpin;
      }
    }

    // Emit 'unitrans:update' at ~6 Hz for Carbon's minimap
    emitAccum += safeDt;
    if (emitAccum >= 1 / 6) {
      emitAccum = 0;
      bus?.emit?.('unitrans:update', {
        buses: buses.map((b) => ({
          id: b.id,
          line: b.line,
          x: b.x,
          z: b.z,
          yaw: b.yaw,
          stopped: b.stopped,
        })),
      });
    }
  }

  // =========================================================================
  // 4. BUS-SURFING & BUMPER COLLISION INTERACTION
  // =========================================================================
  /**
   * Check whether the player is bus-surfing on a Unitrans double-decker roof
   * or colliding with a bus at street level.
   * @param {number} x
   * @param {number} y
   * @param {number} z
   * @param {number} [_speed]
   */
  function checkBusInteraction(x, y, z, _speed = 0) {
    for (let i = 0; i < buses.length; i++) {
      const b = buses[i];
      const dx = x - b.x;
      const dz = z - b.z;
      // Fast coarse bounding sphere reject
      if (dx * dx + dz * dz > 72) continue;

      const cosY = Math.cos(b.yaw);
      const sinY = Math.sin(b.yaw);
      // World offset -> bus local space (local -Z = front, +X = right)
      const localX = dx * cosY - dz * sinY;
      const localZ = dx * sinY + dz * cosY;

      const busGroundY = b.y;
      const absX = Math.abs(localX);
      const absZ = Math.abs(localZ);

      // 1) Roof bus-surfing check
      if (
        y >= busGroundY + BUS_SURF_MIN_Y &&
        y <= busGroundY + BUS_ROOF_HEIGHT + 1.6 &&
        absX <= BUS_HALF_W + 0.32 &&
        absZ <= BUS_HALF_L + 0.32
      ) {
        return {
          ridingBus: true,
          roofY: busGroundY + BUS_ROOF_HEIGHT,
          vx: b.vx,
          vz: b.vz,
          line: b.line,
        };
      }

      // 2) Ground-level OBB collision check
      const hitHalfW = BUS_HALF_W + 0.68;
      const hitHalfL = BUS_HALF_L + 0.68;
      if (y < busGroundY + BUS_SURF_MIN_Y && absX <= hitHalfW && absZ <= hitHalfL) {
        const penX = hitHalfW - absX;
        const penZ = hitHalfL - absZ;

        // Outward normal in local space
        let lnx = 0;
        let lnz = 0;
        if (penX < penZ) {
          lnx = localX >= 0 ? 1 : -1;
        } else {
          lnz = localZ >= 0 ? 1 : -1;
        }

        // Transform local normal back to world space
        const nx = lnx * cosY + lnz * sinY;
        const nz = -lnx * sinY + lnz * cosY;

        if (b.honkCooldown <= 0) {
          b.honkCooldown = 1.1;
          bus?.emit?.('unitrans:honk', { line: b.line, x: b.x, z: b.z });
        }

        return {
          hit: true,
          nx,
          nz,
          line: b.line,
          busSpeed: b.speed,
        };
      }
    }

    return null;
  }

  /** Return read-only snapshots of all 6 Unitrans buses */
  function getBuses() {
    return buses.map((b) => ({
      id: b.id,
      line: b.line,
      headsign: b.headsign,
      x: b.x,
      y: b.y,
      z: b.z,
      vx: b.vx,
      vz: b.vz,
      yaw: b.yaw,
      speed: b.speed,
      stopped: b.stopped,
      roofY: b.y + BUS_ROOF_HEIGHT,
    }));
  }

  function dispose() {
    scene.remove(root);
    for (const g of disposables.geometries) g.dispose();
    for (const m of disposables.materials) m.dispose();
    for (const t of disposables.textures) t.dispose();
  }

  // Initial placement pass so buses sit cleanly on roads at frame 0
  update(0.016, null);

  return {
    update,
    checkBusInteraction,
    getBuses,
    dispose,
  };
}
