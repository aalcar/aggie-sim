/**
 * Live Rounded-Glass Minimap & Full-Screen UC Davis / Downtown Map Modal.
 * Toggled via `M` key or clicking the minimap.
 */
import {
  DavisBus,
  GAME_TITLE,
  CAMPUS_LANDMARKS,
  PARODY_TARGETS,
  latLonToWorld,
} from '../../contracts/WORLD_CONTRACT.js';
import { LAKES, WATERWAY } from '../world/arboretum.js';
import { buildingLayer, baseCache, mapLabels } from './cartography.js';
import { SPOTS, CAMERAS, HIDE_ZONES, RESPAWN, cameraAngle } from '../crime/spots.js';
import { LORE_ENTRIES } from '../crime/lore.js';
import {
  EGGHEAD_ORDER,
  EGGHEAD_BY_ID,
  ALL_SEALS_MASK,
  getEggheadSpawnPoint,
} from '../world/egghead_data.js';

const SPOT_COLORS = {
  REGISTER: '#FF453A',
  BATHROOM: '#BF5AF2',
  BIKE_RACK: '#30D158',
  FENCE: '#FFBF00',
  CHOP: '#FF9F0A',
  COUNTERFEIT: '#fbbf24',
  COW: '#f4f1ea',
  COFFEE: '#d97706',
  CAMPUS_HEIST: '#f43f5e',
};

const waterwayPath = typeof Path2D !== 'undefined' ? new Path2D() : null;
const lakesPath = typeof Path2D !== 'undefined' ? new Path2D() : null;
if (waterwayPath && lakesPath) {
  for (let i = 0; i < WATERWAY.length; i++) {
    const [x, z] = WATERWAY[i];
    if (i === 0) waterwayPath.moveTo(x, z);
    else waterwayPath.lineTo(x, z);
  }
  for (const lake of LAKES) {
    for (let i = 0; i < lake.length; i++) {
      const [x, z] = lake[i];
      if (i === 0) lakesPath.moveTo(x, z);
      else lakesPath.lineTo(x, z);
    }
    lakesPath.closePath();
  }
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x
 * @param {number} y
 * @param {number} w
 * @param {number} h
 * @param {number} r
 */
function roundedRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

const LANDMARKS = Object.values(CAMPUS_LANDMARKS).map((l) => {
  const pos = latLonToWorld(l.lat, l.lon);
  return {
    id: l.id,
    name: l.name,
    lat: l.lat,
    lon: l.lon,
    x: pos.x,
    z: pos.z,
    shortName: l.name.replace(/\s*\(.*?\)/g, '').replace(' & Sub-Basement Speakeasy', ''),
  };
});

const TARGETS = Object.values(PARODY_TARGETS).map((t) => {
  const reg = SPOTS.find((s) => s.kind === 'REGISTER' && s.storeId === t.id);
  const pos = reg ? { x: reg.x, z: reg.z } : latLonToWorld(t.lat, t.lon);
  return {
    id: t.id,
    displayName: t.displayName,
    parodyAddress: t.parodyAddress,
    lat: t.lat,
    lon: t.lon,
    x: pos.x,
    z: pos.z,
  };
});

/**
 * @param {HTMLCanvasElement} canvas
 * @param {number} cssW
 * @param {number} cssH
 * @param {number} [maxDpr]
 */
function fitCanvas(canvas, cssW, cssH, maxDpr = 1.75) {
  const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
  const w = Math.max(1, Math.round(cssW * dpr));
  const h = Math.max(1, Math.round(cssH * dpr));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  return { dpr, w: cssW, h: cssH };
}

/**
 * Draw a crisp spotted Holstein (or Golden) cow icon on the map canvas.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} px
 * @param {number} py
 * @param {{ isFull?: boolean, tipped?: boolean, golden?: boolean }} [opts]
 */
function drawCowMarker(ctx, px, py, { isFull = false, tipped = false, golden = false } = {}) {
  const r = isFull ? 5.6 : 4.4;
  ctx.save();
  ctx.translate(px, py);
  if (tipped) ctx.rotate(0.65);

  if (golden || tipped) {
    ctx.beginPath();
    ctx.arc(0, 0, r + (isFull ? 3.5 : 2.6), 0, Math.PI * 2);
    ctx.fillStyle = golden ? 'rgba(255, 215, 0, 0.32)' : 'rgba(48, 209, 88, 0.28)';
    ctx.fill();
  }

  // Body circle
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = golden ? '#ffd84d' : '#f7f4ec';
  ctx.fill();

  // Two Holstein black cow spots clipped inside body
  ctx.save();
  ctx.clip();
  ctx.fillStyle = golden ? '#b45309' : '#1e2229';
  ctx.beginPath();
  ctx.arc(-r * 0.42, -r * 0.28, r * 0.5, 0, Math.PI * 2);
  ctx.arc(r * 0.46, r * 0.32, r * 0.46, 0, Math.PI * 2);
  ctx.fill();
  if (isFull) {
    // Tiny pink dairy nose accent at bottom
    ctx.fillStyle = golden ? '#fef08a' : '#f4a4b0';
    ctx.beginPath();
    ctx.arc(0, r * 0.68, r * 0.34, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Crisp border
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.strokeStyle = golden ? '#fffbeb' : (tipped ? '#30D158' : '#0b1220');
  ctx.lineWidth = isFull ? 1.35 : 1.1;
  ctx.stroke();
  ctx.restore();
}

/** Draw an Arneson Egghead oval icon on minimap & full map */
function drawEggheadIcon(ctx, px, py, { isBookhead, visited, sealed, is2am, isFull }) {
  const rx = isFull ? 4.4 : 3.4;
  const ry = isFull ? 5.8 : 4.5;
  ctx.save();
  ctx.translate(px, py);

  if (sealed || is2am) {
    ctx.beginPath();
    ctx.ellipse(0, 0, rx + 2.4, ry + 2.4, 0, 0, Math.PI * 2);
    ctx.fillStyle = sealed ? 'rgba(48, 209, 88, 0.25)' : 'rgba(255, 82, 50, 0.28)';
    ctx.fill();
  }

  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = isBookhead ? '#78b4de' : '#efe7d6';
  ctx.fill();
  ctx.strokeStyle = sealed ? '#30D158' : (is2am ? '#FF453A' : (visited ? '#FFBF00' : '#0a101d'));
  ctx.lineWidth = isFull ? 1.5 : 1.2;
  ctx.stroke();

  if (visited) {
    ctx.beginPath();
    ctx.arc(0, 0, isFull ? 1.5 : 1.2, 0, Math.PI * 2);
    ctx.fillStyle = sealed ? '#30D158' : '#1d4ed8';
    ctx.fill();
  }
  ctx.restore();
}

const ATLAS_ICONS = [
  { id: 'POI_VARSITY', name: 'Varsity Theatre', shortName: 'Varsity', x: 793.3, z: -151.8, kind: 'atlas' },
  { id: 'POI_FARMERS_MKT', name: 'Farmers Market Pavilion', shortName: 'Farmers Mkt', x: 470.7, z: -319.4, kind: 'atlas' },
  { id: 'POI_QUAD_COMPASS', name: 'Quad Centennial Walk', shortName: 'Centennial Walk', x: 12.6, z: 87.3, kind: 'atlas' },
  { id: 'POI_SPAFFORD_GAZEBO', name: 'Lake Spafford Gazebo', shortName: 'Spafford Deck', x: 165.0, z: 472.0, kind: 'atlas' },
  { id: 'POI_WATER_TOWER', name: 'UC Davis Water Tower', shortName: 'Water Tower', x: -125.0, z: 748.0, kind: 'atlas' },
  { id: 'POI_KING_HALL', name: 'King Hall Law School', shortName: 'King Hall', x: -40.6, z: 626.7, kind: 'atlas' },
  { id: 'POI_BAINER_ENG', name: 'Bainer Hall Engineering', shortName: 'Bainer Hall', x: -334.7, z: 523.0, kind: 'atlas' },
  { id: 'POI_CHEETO_CAT', name: 'Cheeto @ Roessler Hall', shortName: 'Cheeto Cat', x: -184.2, z: 535.6, kind: 'atlas' },
  { id: 'POI_UCU_PAVILION', name: 'UCU Center (Pavilion)', shortName: 'The Pavilion', x: -843.7, z: 9.7, kind: 'atlas' },
  { id: 'POI_GATEWAY_ARCH', name: 'South Gateway Monument', shortName: 'Gateway Arch', x: 25.8, z: 932.1, kind: 'atlas' },
  { id: 'POI_E_STREET_PLAZA', name: 'E Street Festoon Plaza', shortName: 'E St. Plaza', x: 736.5, z: -222.5, kind: 'atlas' },
];

const EGGHEAD_POIS = EGGHEAD_ORDER.map((id) => {
  const def = EGGHEAD_BY_ID[id];
  const warpPt = getEggheadSpawnPoint(def, 3.2);
  return {
    id: `POI_EGGHEAD_${def.id}`,
    name: `${def.fullName} — ${def.locationLabel}`,
    shortName: def.shortName,
    x: def.x,
    z: def.z,
    warpX: warpPt.x,
    warpZ: warpPt.z,
    kind: 'egghead',
  };
});

/** @type {Array<{ id: string, name: string, shortName: string, x: number, z: number, kind: string, warpX?: number, warpZ?: number }>} */
const MAP_POIS = [
  ...LANDMARKS.map((l) => ({
    id: l.id,
    name: l.name,
    shortName: l.shortName,
    x: l.x,
    z: l.z,
    kind: 'landmark',
  })),
  ...TARGETS.map((t) => ({
    id: t.id,
    name: t.displayName,
    shortName: t.displayName,
    x: t.x,
    z: t.z,
    kind: 'target',
  })),
  ...ATLAS_ICONS,
  ...EGGHEAD_POIS,
];

function normalizePeers(detail) {
  if (!detail) return [];
  const raw = Array.isArray(detail) ? detail : (detail.peers ?? []);
  const list = Array.isArray(raw) ? raw : Object.values(raw);
  return list
    .map((p) => {
      if (!p || typeof p !== 'object') return null;
      const x = Number(p.x ?? p.pos?.x);
      const z = Number(p.z ?? p.pos?.z);
      if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
      return { id: p.id || '', x, z, yaw: Number(p.yaw) || 0, name: p.name || '' };
    })
    .filter(Boolean);
}

/**
 * @param {{ bus?: typeof DavisBus, landmarks?: any[], mergedChunks?: any, getRoadSegments?: () => any[], getClockT?: () => number, getLiveCows?: (() => any[] | null) | null }} [opts]
 */
export function createMinimap({
  bus = DavisBus,
  getRoadSegments = () => [],
  landmarks = [],
  mergedChunks = null,
  getClockT = () => performance.now() / 1000,
  getLiveCows = null,
} = {}) {
  const mount = document.getElementById('ui-root') || document.body;

  const player = { x: RESPAWN.x, z: RESPAWN.z, yaw: 0 };
  let cops = [];
  let peers = [];
  /** @type {{ id?: string, line?: string, x: number, z: number, yaw?: number, stopped?: boolean }[]} */
  let unitransBuses = [];
  /** @type {{ id?: string, x: number, z: number, tipped?: boolean, golden?: boolean }[]} */
  let busCows = [];
  /** @type {{ x: number, z: number, at: number }[]} */
  const cowTipRipples = [];
  /** @type {Set<string>} */
  let unlockedLoreIds = new Set();
  let eggheadsVisitedMask = 0;
  let eggheadSealsMask = 0;
  let currentHour = 17.25;
  let eggheadCycleIdx = 0;
  /** @type {{ id: string, name: string, x: number, z: number } | null} */
  let gpsPin = null;
  /** @type {typeof MAP_POIS[number] | null} */
  let hoveredPoi = null;
  /** @type {{ fw: number, fh: number, cx: number, cz: number, scale: number } | null} */
  let lastFullTransform = null;
  let fullMapOpen = false;
  let lastPointerWasDrag = false;
  let disposed = false;
  let miniCssW = 0;
  let miniCssH = 0;
  let fullCssW = 0;
  let fullCssH = 0;
  let miniDirty = true;
  let lastMiniDrawMs = -Infinity;
  let lastDrawnX = NaN;
  let lastDrawnZ = NaN;
  let lastDrawnYaw = NaN;
  let gamepadCursorActive = false;
  let layer;
  const miniBase=baseCache(), fullBase=baseCache();
  let miniWidth = 120;
  let zoom = 1;
  /** @type {{x:number,z:number}|null} */
  let center = null;
  let viewScale = 1;
  /** @type {{x:number,z:number}|null} */
  let waypoint = null;
  let showWaypoints = true;
  try {
    const rawNav = globalThis.localStorage?.getItem('davisSim.navHud.v1');
    if (rawNav) {
      const parsed = JSON.parse(rawNav);
      if (typeof parsed?.showWaypoints === 'boolean') showWaypoints = parsed.showWaypoints;
    }
  } catch { /* ignore storage errors */ }
  const pointers = new Map();
  const events = new AbortController();
  const options = {signal:events.signal};
  const ready = buildingLayer(landmarks, mergedChunks)
    .then((result) => {
      layer = result;
      miniDirty = true;
      update();
      return result;
    })
    .catch((error) => {
      console.warn('Map buildings unavailable', error);
      return null;
    });

  // ---------- Minimap DOM ----------

  const miniWrap = document.createElement('div');
  miniWrap.id = 'minimap-container';
  miniWrap.className = 'minimap-container';
  miniWrap.title = 'Click or press M for Full Map';
  miniWrap.innerHTML = `
    <canvas class="minimap-canvas" id="minimap-canvas"></canvas>
    <span class="minimap-compass">N</span>
    <span class="minimap-hint">M</span>
    <span class="map-distance"></span>
    <div class="mini-zoom"><button type="button" aria-label="Zoom minimap in" data-step="1">+</button><button type="button" aria-label="Zoom minimap out" data-step="-1">−</button></div>
  `;

  // ---------- Full Map Modal DOM ----------

  const fullOverlay = document.createElement('div');
  fullOverlay.id = 'fullmap-overlay';
  fullOverlay.className = 'fullmap-overlay hidden';
  fullOverlay.innerHTML = `
    <div class="fullmap-modal">
      <div class="fullmap-header">
        <div>
          <h2 class="fullmap-title">${GAME_TITLE} — UC Davis &amp; Downtown Map</h2>
          <div class="fullmap-subtitle">Drag to pan · Scroll or pinch to zoom · Tap to mark a destination</div>
        </div>
        <div class="map-actions">
          <button type="button" data-map="follow">Find me</button>
          <button type="button" data-map="egghead" title="Cycle &amp; pin all 5 Arneson Eggheads">🥚 Eggheads</button>
          <button type="button" data-map="all">Overview</button>
          <button type="button" data-map="clear" hidden>Clear pin</button>
          <button type="button" id="fullmap-close-btn" aria-label="Close map">×</button>
        </div>
      </div>
      <div class="fullmap-canvas-wrap" id="fullmap-canvas-wrap">
        <canvas class="fullmap-canvas" id="fullmap-canvas"></canvas>
        <div class="fullmap-tooltip hidden" id="fullmap-tooltip"></div>
        <div class="map-zoom"><button type="button" data-step="1" aria-label="Zoom map in">+</button><button type="button" data-step="-1" aria-label="Zoom map out">−</button></div>
        <span class="map-distance"></span>
      </div>
      <div class="fullmap-legend">
        <a class="map-credit" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>
        <span class="fullmap-legend-item"><span class="legend-swatch" style="background:#FFBF00"></span>You</span>
        <span class="fullmap-legend-item"><span class="legend-swatch" style="background:#FF453A"></span>Targets &amp; cameras</span>
        <span class="fullmap-legend-item"><span class="legend-swatch" style="background:#30D158"></span>Hide Zones &amp; Bike Racks</span>
        <span class="fullmap-legend-item"><span class="legend-swatch" style="background:#5AC8FA"></span>Online Players</span>
        <span class="fullmap-legend-item"><span class="legend-swatch" style="background:#FF9F0A"></span>Depot Chop Shop</span>
        <span class="fullmap-legend-item"><span class="legend-swatch" style="background:#fbbf24"></span>Counters</span>
        <span class="fullmap-legend-item"><span class="legend-swatch" style="background:#f4f1ea"></span>Tercero Cows</span>
        <span class="fullmap-legend-item"><span class="legend-swatch" style="background:#d97706"></span>CoHo Coffee</span>
        <span class="fullmap-legend-item"><span class="legend-swatch" style="background:#f43f5e"></span>Campus Heists</span>
        <span class="fullmap-legend-item"><span class="legend-swatch" style="background:#dc2626"></span>Unitrans</span>
        <span class="fullmap-legend-item"><span class="legend-swatch" style="background:#38bdf8;border:1px solid #FFBF00"></span>Lore Plaques</span>
        <span class="fullmap-legend-item"><span class="legend-swatch" style="background:#efe7d6;border:1px solid #78b4de"></span>Eggheads (5)</span>
        <span class="fullmap-legend-item"><span class="legend-swatch" style="background:#5AC8FA;border:1px solid #FFBF00"></span>GPS Pin</span>
      </div>
      <div class="fullmap-caption">Click any landmark to Warp (0★) or right-click to Pin GPS</div>
    </div>
  `;

  mount.appendChild(miniWrap);
  mount.appendChild(fullOverlay);

  const miniCanvas = /** @type {HTMLCanvasElement} */ (miniWrap.querySelector('#minimap-canvas'));
  const miniCtx = /** @type {CanvasRenderingContext2D} */ (miniCanvas.getContext('2d'));
  const fullCanvasWrap = /** @type {HTMLElement} */ (fullOverlay.querySelector('#fullmap-canvas-wrap'));
  const fullCanvas = /** @type {HTMLCanvasElement} */ (fullOverlay.querySelector('#fullmap-canvas'));
  const fullCtx = /** @type {CanvasRenderingContext2D} */ (fullCanvas.getContext('2d'));
  const fullTooltipEl = /** @type {HTMLElement} */ (fullOverlay.querySelector('#fullmap-tooltip'));
  const fullCloseBtn = /** @type {HTMLElement} */ (fullOverlay.querySelector('#fullmap-close-btn'));
  const clearButton = /** @type {HTMLButtonElement} */ (fullOverlay.querySelector('[data-map="clear"]'));
  const resizeObserver = typeof ResizeObserver !== 'undefined'
    ? new ResizeObserver((entries) => {
        let fullChanged = false;
        for (const entry of entries) {
          const w = entry.contentRect.width;
          const h = entry.contentRect.height;
          if (w <= 0 || h <= 0) continue;
          if (entry.target === miniWrap && (w !== miniCssW || h !== miniCssH)) {
            miniCssW = w;
            miniCssH = h;
            miniDirty = true;
          } else if (entry.target === fullCanvasWrap && (w !== fullCssW || h !== fullCssH)) {
            fullCssW = w;
            fullCssH = h;
            fullChanged = true;
          }
        }
        if (fullMapOpen && fullChanged) update();
      })
    : null;
  if (resizeObserver) {
    resizeObserver.observe(miniWrap);
    resizeObserver.observe(fullCanvasWrap);
  }

  // Precompute full-map world bounds from all landmarks, targets, spots, waterway
  const bounds = (() => {
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    const include = (x, z) => {
      if (!Number.isFinite(x) || !Number.isFinite(z)) return;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
    };
    LANDMARKS.forEach((l) => include(l.x, l.z));
    TARGETS.forEach((t) => include(t.x, t.z));
    ATLAS_ICONS.forEach((a) => include(a.x, a.z));
    SPOTS.forEach((s) => include(s.x, s.z));
    for (const path of [WATERWAY, ...LAKES]) {
      for (const [x, z] of path) include(x, z);
    }
    const pad = 160;
    return { minX: minX - pad, maxX: maxX + pad, minZ: minZ - pad, maxZ: maxZ + pad };
  })();

  function resolveCowsList() {
    if (busCows.length > 0) return busCows;
    const ext = typeof getLiveCows === 'function' ? getLiveCows() : null;
    if (Array.isArray(ext) && ext.length > 0) return ext;
    return null;
  }

  function renderMap(ctx, w, h, toCanvas, scale, { isFull = false } = {}) {
    ctx.clearRect(0, 0, w, h);

    // Subtle dark navy-glass backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#142b38');
    bg.addColorStop(1, '#0d1c2a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle coordinate grid
    const gridStep = scale > 1 ? 25 : 100;
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.lineWidth = 1;
    const origin = toCanvas(0,0);
    const startX = Math.floor(-origin.x/scale/gridStep)*gridStep;
    const startZ = Math.floor(-origin.y/scale/gridStep)*gridStep;
    const endX = (w-origin.x)/scale;
    const endZ = (h-origin.y)/scale;
    ctx.beginPath();
    for (let gx = startX; gx <= endX; gx += gridStep) {
      const p = toCanvas(gx, 0);
      ctx.moveTo(p.x, 0);
      ctx.lineTo(p.x, h);
    }
    for (let gz = startZ; gz <= endZ; gz += gridStep) {
      const p = toCanvas(0, gz);
      ctx.moveTo(0, p.y);
      ctx.lineTo(w, p.y);
    }
    ctx.stroke();
    ctx.restore();

    // 1. Arboretum Waterway
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = ctx.fillStyle = '#327b96';
    if (waterwayPath && lakesPath && scale > 0) {
      ctx.translate(origin.x, origin.y);
      ctx.scale(scale, scale);
      ctx.lineWidth = Math.max(2, 10 * scale) / scale;
      ctx.stroke(waterwayPath);
      ctx.fill(lakesPath);
    } else {
      ctx.lineWidth = Math.max(2, 10 * scale);
      for (const path of [WATERWAY, ...LAKES]) {
        ctx.beginPath();
        path.forEach(([x, z], idx) => {
          const p = toCanvas(x, z);
          if (idx === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        });
        if (path === WATERWAY) {
          ctx.stroke();
        } else {
          ctx.closePath();
          ctx.fill();
        }
      }
    }
    ctx.restore();

    // 2. Roads from getRoadSegments()
    const roads = typeof getRoadSegments === 'function' ? getRoadSegments() : [];
    const names = (isFull ? fullBase : miniBase)(ctx,layer,roads,toCanvas,scale,w,h);
    const label = mapLabels(ctx,w,h,toCanvas(player.x,player.z),isFull);

    // 3. Hide Zones (dashed emerald circles)
    ctx.save();
    for (const hz of HIDE_ZONES) {
      const p = toCanvas(hz.x, hz.z);
      const r = Math.max(6, hz.radius * scale);
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(48, 209, 88, 0.14)';
      ctx.fill();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = 'rgba(48, 209, 88, 0.78)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();

    // 4. Sweeping Security Camera Cones
    const clockT = typeof getClockT === 'function' ? getClockT() : performance.now() / 1000;
    ctx.save();
    for (const cam of CAMERAS) {
      const p = toCanvas(cam.x, cam.z);
      const r = Math.max(isFull ? 14 : 10, cam.range * scale);
      const ang = cameraAngle(cam, clockT);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.arc(p.x, p.y, r, ang - cam.halfAngle, ang + cam.halfAngle);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255, 69, 58, 0.30)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 69, 58, 0.75)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = '#FF453A';
      ctx.fill();
    }
    ctx.restore();

    // 5. All Crime Spots (color-coded dots) + Spotted Holstein Cows
    const dynamicCows = resolveCowsList();
    for (const s of SPOTS) {
      if (s.kind === 'REGISTER' || (scale < 1 && s.storeId)) continue;
      if (s.kind === 'COW' && dynamicCows) continue;
      const p = toCanvas(s.x, s.z);
      if (p.x < -14 || p.x > w + 14 || p.y < -14 || p.y > h + 14) continue;
      if (s.kind === 'COW') {
        drawCowMarker(ctx, p.x, p.y, { isFull });
        continue;
      }
      ctx.beginPath();
      ctx.arc(p.x, p.y, isFull ? 4 : 3.2, 0, Math.PI * 2);
      ctx.fillStyle = SPOT_COLORS[s.kind] || '#ffffff';
      ctx.fill();
      ctx.strokeStyle = 'rgba(10, 15, 27, 0.85)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    if (dynamicCows) {
      for (const cow of dynamicCows) {
        const cx = Number(cow?.x);
        const cz = Number(cow?.z);
        if (!Number.isFinite(cx) || !Number.isFinite(cz)) continue;
        const p = toCanvas(cx, cz);
        if (p.x < -14 || p.x > w + 14 || p.y < -14 || p.y > h + 14) continue;
        const tipped = Boolean(cow?.tipped) || Number(cow?.tipTimer) > 0;
        const golden = Boolean(cow?.golden || cow?.isGolden);
        drawCowMarker(ctx, p.x, p.y, { isFull, tipped, golden });
      }
    }

    // 5a. Expanding Methane / Cow-Tip Ripples (4s duration)
    if (cowTipRipples.length > 0) {
      const nowMs = performance.now();
      ctx.save();
      for (let i = cowTipRipples.length - 1; i >= 0; i--) {
        const rip = cowTipRipples[i];
        const age = (nowMs - rip.at) / 3800;
        if (age >= 1) {
          cowTipRipples.splice(i, 1);
          continue;
        }
        const p = toCanvas(rip.x, rip.z);
        if (p.x < -30 || p.x > w + 30 || p.y < -30 || p.y > h + 30) continue;
        const radius = (isFull ? 7 : 5) + age * (isFull ? 24 : 18);
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(48, 209, 88, ${(0.9 * (1 - age)).toFixed(2)})`;
        ctx.lineWidth = isFull ? 2.2 : 1.8;
        ctx.stroke();
      }
      ctx.restore();
    }

    // 5b. Undiscovered UC Davis Lore Plaques (glowing cyan/gold diamonds)
    const lorePulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.005);
    ctx.save();
    for (const entry of LORE_ENTRIES) {
      if (unlockedLoreIds.has(entry.id)) continue;
      const p = toCanvas(entry.x, entry.z);
      if (p.x < -14 || p.x > w + 14 || p.y < -14 || p.y > h + 14) continue;
      const glowR = (isFull ? 7.5 : 5.5) + lorePulse * 2.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, glowR, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(56, 189, 248, ${(0.2 + lorePulse * 0.16).toFixed(2)})`;
      ctx.fill();

      const sz = isFull ? 4.8 : 3.8;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - sz);
      ctx.lineTo(p.x + sz, p.y);
      ctx.lineTo(p.x, p.y + sz);
      ctx.lineTo(p.x - sz, p.y);
      ctx.closePath();
      ctx.fillStyle = '#38bdf8';
      ctx.fill();
      ctx.strokeStyle = '#FFBF00';
      ctx.lineWidth = 1.3;
      ctx.stroke();
    }
    ctx.restore();

    // 6. Campus Landmarks & Parody Targets
    ctx.save();
    ctx.font = isFull
      ? '500 11px Inter, -apple-system, sans-serif'
      : '500 9.5px Inter, -apple-system, sans-serif';
    ctx.textAlign = 'center';

    for (const lm of LANDMARKS) {
      const p = toCanvas(lm.x, lm.z);
      const onScreen = p.x >= -10 && p.x <= w + 10 && p.y >= -10 && p.y <= h + 10;
      if (!onScreen) continue;

      // Diamond marker
      const sz = isFull ? 5.5 : 4.2;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - sz);
      ctx.lineTo(p.x + sz, p.y);
      ctx.lineTo(p.x, p.y + sz);
      ctx.lineTo(p.x - sz, p.y);
      ctx.closePath();
      ctx.fillStyle = lm.id === 'SILO_CASINO' ? '#FFBF00' : '#f4f1ea';
      ctx.fill();
      ctx.strokeStyle = '#0a101d';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      label(lm.id==='MU_SPAWN' ? 'Memorial Union' : lm.shortName,p,'#ffffff');
    }

    for (const t of TARGETS) {
      const p = toCanvas(t.x, t.z);
      if (p.x < -10 || p.x > w + 10 || p.y < -10 || p.y > h + 10) continue;
      ctx.beginPath();
      ctx.arc(p.x, p.y, isFull ? 5 : 4, 0, Math.PI * 2);
      ctx.fillStyle = '#FF453A';
      ctx.fill();
      ctx.strokeStyle = '#FFBF00';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      if (scale>1.45) label(t.displayName,p,'#ffd1cd');
      else if (t===TARGETS[0]) label('G Street',p,'#ffd1cd');
    }
    if (isFull) {
      const sz = 4.6;
      for (const poi of ATLAS_ICONS) {
        const p = toCanvas(poi.x, poi.z);
        if (p.x < -10 || p.x > w + 10 || p.y < -10 || p.y > h + 10) continue;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - sz);
        ctx.lineTo(p.x + sz, p.y);
        ctx.lineTo(p.x, p.y + sz);
        ctx.lineTo(p.x - sz, p.y);
        ctx.closePath();
        ctx.fillStyle = '#38bdf8';
        ctx.fill();
        ctx.strokeStyle = '#0a101d';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        label(poi.shortName, p, '#7dd3fc', true);
      }
    }

    // 6a. All 5 Authentic Robert Arneson Eggheads on both Minimap and Full Map
    const is2am = Number.isFinite(currentHour) && currentHour >= 1.85 && currentHour < 4.0;
    for (let i = 0; i < EGGHEAD_ORDER.length; i++) {
      const def = EGGHEAD_BY_ID[EGGHEAD_ORDER[i]];
      const ep = toCanvas(def.x, def.z);
      if (ep.x < -14 || ep.x > w + 14 || ep.y < -14 || ep.y > h + 14) continue;
      const visited = ((eggheadsVisitedMask | eggheadSealsMask) & def.bit) !== 0;
      const sealed = (eggheadSealsMask & def.bit) !== 0;
      drawEggheadIcon(ctx, ep.x, ep.y, {
        isBookhead: def.id === 'BOOKHEAD',
        visited,
        sealed,
        is2am,
        isFull,
      });
      if (isFull) {
        label(def.shortName, ep, def.id === 'BOOKHEAD' ? '#bae6fd' : '#fde68a', true);
      }
    }
    for (const name of names) {
      if (!isFull && !name.road) continue;
      label(name.name,toCanvas(name.x,name.z),name.road?'#d7f4fa':'#b5c7d7',true);
    }

    // Hover highlight on Full Map for clickable landmarks/targets
    if (isFull && hoveredPoi) {
      const hp = toCanvas(hoveredPoi.x, hoveredPoi.z);
      ctx.beginPath();
      ctx.arc(hp.x, hp.y, 13, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 191, 0, 0.16)';
      ctx.fill();
      ctx.strokeStyle = '#FFBF00';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    ctx.restore();

    // 6b. Active Pinned GPS Target Pulsing Crosshair (both minimap & full map)
    if (showWaypoints && gpsPin && Number.isFinite(gpsPin.x) && Number.isFinite(gpsPin.z)) {
      const gp = toCanvas(gpsPin.x, gpsPin.z);
      const tNow = performance.now() * 0.006;
      const gpsPulse = 0.5 + 0.5 * Math.sin(tNow);
      const inView = gp.x >= 4 && gp.x <= w - 4 && gp.y >= 4 && gp.y <= h - 4;

      ctx.save();
      if (inView || isFull) {
        const ringR = (isFull ? 11 : 8.5) + gpsPulse * (isFull ? 5.5 : 4);
        const tickIn = isFull ? 4.5 : 3.5;
        const tickOut = isFull ? 13 : 9.5;

        // Pulsing outer ring
        ctx.beginPath();
        ctx.arc(gp.x, gp.y, ringR, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(90, 200, 250, ${(0.85 - gpsPulse * 0.45).toFixed(2)})`;
        ctx.lineWidth = isFull ? 2 : 1.6;
        ctx.stroke();

        // Crisp Aggie Gold crosshair ticks
        ctx.beginPath();
        ctx.moveTo(gp.x, gp.y - tickOut);
        ctx.lineTo(gp.x, gp.y - tickIn);
        ctx.moveTo(gp.x, gp.y + tickIn);
        ctx.lineTo(gp.x, gp.y + tickOut);
        ctx.moveTo(gp.x - tickOut, gp.y);
        ctx.lineTo(gp.x - tickIn, gp.y);
        ctx.moveTo(gp.x + tickIn, gp.y);
        ctx.lineTo(gp.x + tickOut, gp.y);
        ctx.strokeStyle = '#FFBF00';
        ctx.lineWidth = isFull ? 1.8 : 1.5;
        ctx.stroke();

        // Center bullseye dot
        ctx.beginPath();
        ctx.arc(gp.x, gp.y, isFull ? 3.5 : 2.6, 0, Math.PI * 2);
        ctx.fillStyle = '#5AC8FA';
        ctx.fill();
        ctx.strokeStyle = '#09101d';
        ctx.lineWidth = 1;
        ctx.stroke();

        if (isFull && gpsPin.name) {
          ctx.font = '600 11px Inter, -apple-system, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#8be0ff';
          ctx.fillText(`📍 ${gpsPin.name}`, gp.x, gp.y - tickOut - 5);
        }
      } else {
        // Off-screen minimap edge beacon pointing toward pinned GPS
        const pad = 11;
        const dx = gp.x - w / 2;
        const dy = gp.y - h / 2;
        const maxDx = w / 2 - pad;
        const maxDy = h / 2 - pad;
        const k = Math.min(
          maxDx / Math.max(0.001, Math.abs(dx)),
          maxDy / Math.max(0.001, Math.abs(dy)),
        );
        const ex = w / 2 + dx * k;
        const ey = h / 2 + dy * k;

        ctx.beginPath();
        ctx.arc(ex, ey, 5.5 + gpsPulse * 2.5, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(90, 200, 250, ${(0.85 - gpsPulse * 0.45).toFixed(2)})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(ex, ey, 3.4, 0, Math.PI * 2);
        ctx.fillStyle = '#FFBF00';
        ctx.fill();
        ctx.strokeStyle = '#09101d';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.restore();
    }

    // 7. Remote Peers (cyan dots)
    for (const peer of peers) {
      const p = toCanvas(peer.x, peer.z);
      if (p.x < -12 || p.x > w + 12 || p.y < -12 || p.y > h + 12) continue;
      ctx.beginPath();
      ctx.arc(p.x, p.y, isFull ? 7 : 5.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(90, 200, 250, 0.25)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(p.x, p.y, isFull ? 4 : 3.2, 0, Math.PI * 2);
      ctx.fillStyle = '#5AC8FA';
      ctx.fill();
      if (isFull && peer.name) {
        ctx.font = '400 10px Inter, sans-serif';
        ctx.textAlign = 'center';
        label(peer.name,p,'#a8e4ff');
      }
    }

    // 7b. Live Unitrans Buses (crimson red rounded rectangles with white route letter)
    if (unitransBuses.length > 0) {
      ctx.save();
      const bw = isFull ? 14 : 11;
      const bh = isFull ? 11 : 9;
      ctx.font = isFull ? '700 8.5px Inter, sans-serif' : '700 7.5px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const busObj of unitransBuses) {
        if (!Number.isFinite(busObj.x) || !Number.isFinite(busObj.z)) continue;
        const p = toCanvas(busObj.x, busObj.z);
        if (p.x < -18 || p.x > w + 18 || p.y < -18 || p.y > h + 18) continue;
        roundedRectPath(ctx, p.x - bw / 2, p.y - bh / 2, bw, bh, 3);
        ctx.fillStyle = '#dc2626';
        ctx.fill();
        ctx.strokeStyle = '#fef2f2';
        ctx.lineWidth = 1.1;
        ctx.stroke();
        const routeChar = String(busObj.line || 'U').slice(0, 2).toUpperCase();
        ctx.fillStyle = '#ffffff';
        ctx.fillText(routeChar, p.x, p.y + 0.5);
      }
      ctx.restore();
    }

    // 8. Live Cops & Chopper Spotlight
    const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.012);
    for (const cop of cops) {
      const p = toCanvas(cop.x, cop.z);
      if (p.x < -30 || p.x > w + 30 || p.y < -30 || p.y > h + 30) continue;

      if (cop.type === 'CHOPPER') {
        const spotR = Math.max(14, 24 * scale);
        const grad = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, spotR);
        grad.addColorStop(0, 'rgba(255, 255, 255, 0.36)');
        grad.addColorStop(0.6, 'rgba(90, 200, 250, 0.16)');
        grad.addColorStop(1, 'rgba(90, 200, 250, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, spotR, 0, Math.PI * 2);
        ctx.fill();

        // Spinning rotor cross
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(performance.now() * 0.014);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-6, 0); ctx.lineTo(6, 0);
        ctx.moveTo(0, -6); ctx.lineTo(0, 6);
        ctx.stroke();
        ctx.restore();
      } else {
        const color = cop.stunned
          ? '#FF9F0A'
          : (pulse > 0.5 ? '#FF453A' : '#409CFF');
        ctx.beginPath();
        ctx.arc(p.x, p.y, isFull ? 7 : 5.5, 0, Math.PI * 2);
        ctx.fillStyle = cop.stunned ? 'rgba(255, 159, 10, 0.25)' : 'rgba(255, 69, 58, 0.24)';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(p.x, p.y, isFull ? 4 : 3.2, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
      }
    }

    // 9. Oriented Aggie Gold Player Arrow + Route Line to Active GPS Pin
    const pp = toCanvas(player.x, player.z);
    ctx.save();
    const activeTarget = showWaypoints ? (gpsPin || waypoint) : null;
    if (activeTarget) {
      const pin = toCanvas(activeTarget.x, activeTarget.z);
      const dx = pin.x - pp.x;
      const dy = pin.y - pp.y;
      const ratio = isFull
        ? 1
        : Math.min(1, (w / 2 - 12) / Math.max(1, Math.abs(dx)), (h / 2 - 12) / Math.max(1, Math.abs(dy)));
      const x = pp.x + dx * ratio;
      const y = pp.y + dy * ratio;
      ctx.beginPath();
      ctx.moveTo(pp.x, pp.y);
      ctx.lineTo(x, y);
      ctx.setLineDash([4, 5]);
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#61f4da';
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.translate(pp.x, pp.y);
    // Three.js rotation.y: forward = -Z (north = 0), east = -PI/2 -> canvas clockwise rotation is -yaw
    ctx.rotate(-player.yaw);

    // Subtle vision cone ahead of player
    const coneGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, isFull ? 22 : 24);
    coneGrad.addColorStop(0, 'rgba(255, 191, 0, 0.26)');
    coneGrad.addColorStop(1, 'rgba(255, 191, 0, 0)');
    ctx.fillStyle = coneGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, isFull ? 22 : 24, -Math.PI / 2 - 0.45, -Math.PI / 2 + 0.45);
    ctx.closePath();
    ctx.fill();

    // Crisp Aggie Gold arrow
    const s = 1.36;
    ctx.beginPath();
    ctx.moveTo(0, -8 * s);
    ctx.lineTo(6 * s, 6.5 * s);
    ctx.lineTo(0, 3.5 * s);
    ctx.lineTo(-6 * s, 6.5 * s);
    ctx.closePath();
    ctx.fillStyle = '#FFBF00';
    ctx.fill();
    ctx.strokeStyle = '#09101d';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();

    // 10. Gamepad center reticle when navigating Full Map by controller
    if (isFull && gamepadCursorActive) {
      const mx = w * 0.5;
      const my = h * 0.5;
      ctx.save();
      ctx.beginPath();
      ctx.arc(mx, my, 14, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 191, 0, 0.88)';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(mx - 20, my);
      ctx.lineTo(mx - 6, my);
      ctx.moveTo(mx + 6, my);
      ctx.lineTo(mx + 20, my);
      ctx.moveTo(mx, my - 20);
      ctx.lineTo(mx, my - 6);
      ctx.moveTo(mx, my + 6);
      ctx.lineTo(mx, my + 20);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(mx, my, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = '#FFBF00';
      ctx.fill();
      ctx.restore();
    }
  }

  function drawMini() {
    lastDrawnX = player.x;
    lastDrawnZ = player.z;
    lastDrawnYaw = player.yaw;

    // Keep the player centered independently of the full map camera.
    if (miniCssW <= 0 || miniCssH <= 0) {
      const rect = miniWrap.getBoundingClientRect();
      miniCssW = rect.width || 186;
      miniCssH = rect.height || 186;
    }
    const cssW = miniCssW;
    const cssH = miniCssH;
    const isLow = typeof document !== 'undefined' && document.documentElement?.dataset?.quality === 'low';
    const { dpr } = fitCanvas(miniCanvas, cssW, cssH, isLow ? 1.0 : 1.5);
    miniCtx.save();
    miniCtx.scale(dpr, dpr);
    const miniScale = cssW / miniWidth;
    const activePin = showWaypoints ? (gpsPin || waypoint) : null;
    const distance = activePin
      ? `${Math.round(Math.hypot(player.x - activePin.x, player.z - activePin.z))} m to pin`
      : `${miniWidth} m`;
    if (miniDistance && miniDistance.textContent!==distance) miniDistance.textContent=distance;
    const miniToCanvas = (wx, wz) => ({
      x: cssW / 2 + (wx - player.x) * miniScale,
      y: cssH / 2 + (wz - player.z) * miniScale,
    });
    renderMap(miniCtx, cssW, cssH, miniToCanvas, miniScale, { isFull: false });
    miniCtx.restore();

  }

  function update() {
    if (disposed) return;
    if (!fullMapOpen) {
      const now = performance.now();
      const isLow = typeof document !== 'undefined' && document.documentElement?.dataset?.quality === 'low';
      const movingCadence = isLow ? 80 : 48;
      const idle = !miniDirty
        && cops.length === 0
        && cowTipRipples.length === 0
        && Math.abs(player.x - lastDrawnX) < 0.06
        && Math.abs(player.z - lastDrawnZ) < 0.06
        && Math.abs(player.yaw - lastDrawnYaw) < 0.008;
      const cadenceMs = miniDirty ? movingCadence : (idle ? 250 : movingCadence);
      if (now - lastMiniDrawMs >= cadenceMs) {
        miniDirty = false;
        lastMiniDrawMs = now;
        drawMini();
      }
    }
    // Draw Full Map if visible
    if (fullMapOpen) {
      if (fullCssW <= 0 || fullCssH <= 0) {
        const fRect = fullCanvasWrap.getBoundingClientRect();
        fullCssW = fRect.width || 800;
        fullCssH = fRect.height || 520;
      }
      const fw = fullCssW;
      const fh = fullCssH;
      const isLowFull = typeof document !== 'undefined' && document.documentElement?.dataset?.quality === 'low';
      const { dpr: fDpr } = fitCanvas(fullCanvas, fw, fh, isLowFull ? 1.0 : 1.35);
      fullCtx.save();
      fullCtx.scale(fDpr, fDpr);

      const worldW = Math.max(1, bounds.maxX - bounds.minX);
      const worldH = Math.max(1, bounds.maxZ - bounds.minZ);
      const overview = Math.max(0.02, Math.min((fw - 48) / worldW, (fh - 48) / worldH));
      const fullScale = center ? zoom : overview;
      viewScale = fullScale;
      const cx = center?.x ?? (bounds.minX + bounds.maxX) / 2;
      const cz = center?.z ?? (bounds.minZ + bounds.maxZ) / 2;
      lastFullTransform = { fw, fh, cx, cz, scale: fullScale };
      const widthText = Math.round(fw / fullScale) + ' m across';
      if (fullDistance && fullDistance.textContent !== widthText) fullDistance.textContent = widthText;
      const fullToCanvas = (wx, wz) => ({
        x: fw / 2 + (wx - cx) * fullScale,
        y: fh / 2 + (wz - cz) * fullScale,
      });

      renderMap(fullCtx, fw, fh, fullToCanvas, fullScale, { isFull: true });
      fullCtx.restore();
    }
  }

  function canvasPointFromEvent(e) {
    const rect = fullCanvas.getBoundingClientRect();
    return {
      mx: e.clientX - rect.left,
      my: e.clientY - rect.top,
    };
  }

  function findNearestPoi(mx, my, maxPx = 28) {
    if (!lastFullTransform) return null;
    const { fw, fh, cx, cz, scale } = lastFullTransform;
    /** @type {typeof MAP_POIS[number] | null} */
    let best = null;
    let bestDist = maxPx;
    for (const poi of MAP_POIS) {
      const px = fw / 2 + (poi.x - cx) * scale;
      const py = fh / 2 + (poi.z - cz) * scale;
      const d = Math.hypot(px - mx, py - my);
      if (d <= bestDist) {
        bestDist = d;
        best = poi;
      }
    }
    return best;
  }

  function canvasToWorld(mx, my) {
    if (!lastFullTransform) return null;
    const { fw, fh, cx, cz, scale } = lastFullTransform;
    return {
      x: Math.round(cx + (mx - fw / 2) / scale),
      z: Math.round(cz + (my - fh / 2) / scale),
    };
  }

  function syncClearButton() {
    clearButton.hidden = !(gpsPin || waypoint);
  }

  function pinAtEvent(e) {
    const { mx, my } = canvasPointFromEvent(e);
    const poi = findNearestPoi(mx, my, 28);
    if (poi) {
      gpsPin = { id: poi.id, name: poi.name, x: poi.x, z: poi.z };
      waypoint = { x: poi.x, z: poi.z };
      syncClearButton();
      bus.emit('gps:pin', { id: poi.id, name: poi.name, x: poi.x, z: poi.z });
      bus.emit('toast', { text: `📍 GPS pinned: ${poi.name}`, tone: 'info' });
      update();
      return;
    }
    const worldPt = canvasToWorld(mx, my);
    if (worldPt) {
      gpsPin = { id: 'custom_pin', name: 'Custom Waypoint', x: worldPt.x, z: worldPt.z };
      waypoint = { x: worldPt.x, z: worldPt.z };
      syncClearButton();
      bus.emit('gps:pin', { id: 'custom_pin', name: 'Custom Waypoint', x: worldPt.x, z: worldPt.z });
      bus.emit('toast', { text: `📍 GPS pinned (${worldPt.x}, ${worldPt.z})`, tone: 'info' });
      update();
    }
  }

  function setFullMapOpen(open) {
    const next = Boolean(open);
    if (next === fullMapOpen) return;
    fullMapOpen = next;
    fullOverlay.classList.toggle('hidden', !fullMapOpen);
    if (fullMapOpen) {
      fullOverlay.setAttribute('data-aggie-modal', 'open');
    } else {
      fullOverlay.removeAttribute('data-aggie-modal');
      hoveredPoi = null;
      gamepadCursorActive = false;
      fullTooltipEl.classList.add('hidden');
    }
    const anyOpen = typeof document !== 'undefined' && document.querySelectorAll('[data-aggie-modal="open"]').length > 0;
    bus.emit('ui:modalOpen', { open: anyOpen });
    pointers.clear();
    lastPointerWasDrag = false;
    if (fullMapOpen) {
      const fRect = fullCanvasWrap.getBoundingClientRect();
      fullCssW = fRect.width || 800;
      fullCssH = fRect.height || 520;
      locate();
    } else {
      fullBase.clear();
      fullCanvas.width = 1;
      fullCanvas.height = 1;
      miniDirty = true;
      lastMiniDrawMs = -Infinity;
      update();
    }
  }

  function toggleFullMap() {
    setFullMapOpen(!fullMapOpen);
  }

  // ---------- Event Listeners ----------

  const miniDistance=miniWrap.querySelector('.map-distance');
  const fullDistance=fullOverlay.querySelector('.map-distance');
  if (!clearButton) throw new Error('Missing clear button');
  function locate() {
    center={x:player.x,z:player.z};
    zoom=Math.max(.75,(fullCssW || fullCanvasWrap.clientWidth)/560);
    update();
  }
  function adjustMini(step) {
    miniWidth=Math.max(60,Math.min(300,miniWidth-step*30));
    miniDirty = true;
    lastMiniDrawMs = -Infinity;
    update();
  }
  function worldPoint(x,z) {
    const rect=fullCanvas.getBoundingClientRect();
    return {
      x:(center?.x ?? (bounds.minX+bounds.maxX)/2)+(x-rect.left-rect.width/2)/viewScale,
      z:(center?.z ?? (bounds.minZ+bounds.maxZ)/2)+(z-rect.top-rect.height/2)/viewScale,
    };
  }
  function magnify(factor,x,y) {
    const before=worldPoint(x,y);
    const rect=fullCanvas.getBoundingClientRect();
    zoom=Math.max(.06,Math.min(9,viewScale*factor));
    center={x:before.x-(x-rect.left-rect.width/2)/zoom,z:before.z-(y-rect.top-rect.height/2)/zoom};
    update();
  }
  fullOverlay.addEventListener('click',e=>{
    if (!(e.target instanceof HTMLElement)) return;
    const {step,map}=e.target.dataset;
    if (step) {
      const rect=fullCanvas.getBoundingClientRect();
      magnify(1.5**Number(step),rect.left+rect.width/2,rect.top+rect.height/2);
    }
    if(map==='follow') locate();
    if (map === 'egghead') {
      const targetId = EGGHEAD_ORDER[eggheadCycleIdx % EGGHEAD_ORDER.length];
      eggheadCycleIdx = (eggheadCycleIdx + 1) % EGGHEAD_ORDER.length;
      const def = EGGHEAD_BY_ID[targetId];
      center = { x: def.x, z: def.z };
      zoom = Math.max(1.6, (fullCssW || fullCanvasWrap.clientWidth) / 260);
      const pinId = `POI_EGGHEAD_${def.id}`;
      const pinName = `Egghead: ${def.shortName}`;
      gpsPin = { id: pinId, name: pinName, x: def.x, z: def.z };
      waypoint = { x: def.x, z: def.z };
      syncClearButton();
      bus.emit('gps:pin', { id: pinId, name: pinName, x: def.x, z: def.z });
      bus.emit('toast', {
        text: `🥚 Located (${def.index + 1}/5): ${def.fullName} — ${def.locationLabel}`,
        tone: 'info',
      });
      miniDirty = true;
      update();
    }
    if(map==='all') {center=null;update();}
    if (map === 'clear') {
      waypoint = null;
      gpsPin = null;
      syncClearButton();
      bus.emit('gps:pin', undefined);
      miniDirty = true;
      update();
    }
  },options);
  for (const canvas of [miniCanvas,fullCanvas]) {
    canvas.addEventListener('wheel',e=>{
      e.preventDefault();
      if (canvas===miniCanvas) adjustMini(-Math.sign(e.deltaY));
      else magnify(Math.exp(-e.deltaY*.002),e.clientX,e.clientY);
    },{...options,passive:false});
  }
  fullCanvas.addEventListener('pointerdown',e=>{
    if (e.button !== undefined && e.button !== 0) return;
    lastPointerWasDrag = false;
    fullCanvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,drag:false});
    if(pointers.size>1) for(const point of pointers.values()) point.drag=true;
  },options);
  fullCanvas.addEventListener('pointermove',e=>{
    const point=pointers.get(e.pointerId);
    if (!point) return;
    const dx=e.clientX-point.x, dy=e.clientY-point.y;
    if(!point.drag && Math.hypot(dx,dy)<4) return;
    point.drag=true;
    lastPointerWasDrag = true;
    const other=[...pointers.values()].find(p=>p!==point);
    if(other) {
      const ratio=Math.hypot(other.x-e.clientX,other.y-e.clientY)/Math.max(1,Math.hypot(other.x-point.x,other.y-point.y));
      magnify(ratio,other.x,other.y);
    } else {
      const rect=fullCanvas.getBoundingClientRect();
      center=worldPoint(rect.left+rect.width/2-dx,rect.top+rect.height/2-dy);
      zoom=viewScale;
    }
    point.x=e.clientX; point.y=e.clientY;
  },options);
  fullCanvas.addEventListener('pointerup',e=>{
    const point=pointers.get(e.pointerId);
    pointers.delete(e.pointerId);
    if (point?.drag) {
      lastPointerWasDrag = true;
    }
  },options);
  fullCanvas.addEventListener('lostpointercapture',e=>pointers.delete(e.pointerId),options);
  const onMiniClick = e => {
    if(e.target.dataset.step) adjustMini(Number(e.target.dataset.step));
    else toggleFullMap();
  };
  const onCloseClick = () => setFullMapOpen(false);
  const onOverlayClick = (e) => {
    if (e.target === fullOverlay) setFullMapOpen(false);
  };
  const onKeyDown = (e) => {
    const tag = e.target?.tagName;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag) || e.target?.isContentEditable || e.repeat) return;
    if (fullMapOpen && (e.code === 'KeyM' || e.code === 'Escape')) {
      e.preventDefault();
      setFullMapOpen(false);
      return;
    }
    if (document.querySelector('[data-aggie-modal="open"]')) return;
    if (e.code === 'KeyM') {
      toggleFullMap();
    }
  };

  const onFullCanvasClick = (e) => {
    if (!fullMapOpen) return;
    if (lastPointerWasDrag) {
      lastPointerWasDrag = false;
      return;
    }
    if (e.shiftKey) {
      pinAtEvent(e);
      return;
    }
    const { mx, my } = canvasPointFromEvent(e);
    const poi = findNearestPoi(mx, my, 26);
    if (poi) {
      bus.emit('player:teleport', { x: poi.warpX ?? poi.x, z: poi.warpZ ?? poi.z, name: poi.name });
      setFullMapOpen(false);
      return;
    }
    pinAtEvent(e);
  };

  const onFullCanvasContextMenu = (e) => {
    if (!fullMapOpen) return;
    e.preventDefault();
    pinAtEvent(e);
  };

  const onFullCanvasMove = (e) => {
    if (!fullMapOpen) return;
    gamepadCursorActive = false;
    const { mx, my } = canvasPointFromEvent(e);
    const nextHover = findNearestPoi(mx, my, 28);
    if (nextHover) {
      const dist = Math.round(Math.hypot(nextHover.x - player.x, nextHover.z - player.z));
      const icon = nextHover.kind === 'egghead'
        ? '🥚'
        : nextHover.id === 'TERCERO_COWS'
          ? '🐄'
          : nextHover.kind === 'target'
            ? '🌶️'
            : nextHover.id === 'SILO_CASINO'
              ? '🎰'
              : '📍';
      fullTooltipEl.textContent = `${icon} ${nextHover.name} (${dist}m) — Click to Warp · Right-click to Pin`;
      fullTooltipEl.style.left = `${Math.min(Math.max(12, mx), Math.max(12, fullCanvasWrap.clientWidth - 280))}px`;
      fullTooltipEl.style.top = `${Math.max(12, my - 38)}px`;
      fullTooltipEl.classList.remove('hidden');
    } else {
      fullTooltipEl.classList.add('hidden');
    }
    if (nextHover !== hoveredPoi) {
      hoveredPoi = nextHover;
      fullCanvas.style.cursor = hoveredPoi ? 'pointer' : 'crosshair';
      update();
    }
  };

  const onFullCanvasLeave = () => {
    fullTooltipEl.classList.add('hidden');
    if (hoveredPoi) {
      hoveredPoi = null;
      fullCanvas.style.cursor = 'crosshair';
      update();
    }
  };

  miniWrap.addEventListener('click', onMiniClick);
  fullCloseBtn.addEventListener('click', onCloseClick);
  fullOverlay.addEventListener('click', onOverlayClick);
  fullCanvas.addEventListener('click', onFullCanvasClick);
  fullCanvas.addEventListener('contextmenu', onFullCanvasContextMenu);
  fullCanvas.addEventListener('mousemove', onFullCanvasMove);
  fullCanvas.addEventListener('mouseleave', onFullCanvasLeave);
  window.addEventListener('keydown', onKeyDown);

  const offs = [
    bus.on('player:move', (d) => {
      if (Number.isFinite(d?.x)) player.x = d.x;
      if (Number.isFinite(d?.z)) player.z = d.z;
      if (Number.isFinite(d?.yaw)) player.yaw = d.yaw;
    }),
    bus.on('cops:update', (d) => {
      cops = Array.isArray(d?.cops) ? d.cops : [];
      miniDirty = true;
    }),
    bus.on('net:peers', (d) => {
      peers = normalizePeers(d);
      miniDirty = true;
    }),
    bus.on('unitrans:update', (d) => {
      unitransBuses = Array.isArray(d?.buses) ? d.buses : [];
      miniDirty = true;
    }),
    bus.on('cows:update', (d) => {
      busCows = Array.isArray(d?.cows) ? d.cows : [];
      miniDirty = true;
    }),
    bus.on('cow:tipped', (d) => {
      const cx = Number.isFinite(Number(d?.x)) ? Number(d.x) : player.x;
      const cz = Number.isFinite(Number(d?.z)) ? Number(d.z) : player.z;
      cowTipRipples.push({ x: cx, z: cz, at: performance.now() });
      miniDirty = true;
      update();
    }),
    bus.on('cow:remoteTipped', (d) => {
      if (Number.isFinite(Number(d?.x)) && Number.isFinite(Number(d?.z))) {
        cowTipRipples.push({ x: Number(d.x), z: Number(d.z), at: performance.now() });
        miniDirty = true;
        update();
      }
    }),
    bus.on('lore:update', (d) => {
      unlockedLoreIds = new Set(Array.isArray(d?.unlockedIds) ? d.unlockedIds : []);
      miniDirty = true;
      update();
    }),
    bus.on('lore:discovered', (d) => {
      if (d?.entry?.id) {
        unlockedLoreIds.add(d.entry.id);
        miniDirty = true;
        update();
      }
    }),
    bus.on('egghead:visitedProgress', (d) => {
      if (Number.isFinite(d?.visited)) {
        eggheadsVisitedMask = Math.max(0, Math.min(ALL_SEALS_MASK, Math.round(d.visited)));
        miniDirty = true;
        update();
      }
    }),
    bus.on('egghead:sealProgress', (d) => {
      if (Number.isFinite(d?.seals)) {
        eggheadSealsMask = Math.max(0, Math.min(ALL_SEALS_MASK, Math.round(d.seals)));
        miniDirty = true;
        update();
      }
    }),
    bus.on('egghead:bossState', (d) => {
      if (Number.isFinite(d?.seals)) {
        eggheadSealsMask = Math.max(0, Math.min(ALL_SEALS_MASK, Math.round(d.seals)));
        miniDirty = true;
        update();
      }
    }),
    bus.on('time:tick', (d) => {
      if (Number.isFinite(d?.hourFloat)) currentHour = d.hourFloat;
    }),
    bus.on('ui:navPrefs', (d) => {
      if (typeof d?.showWaypoints === 'boolean' && d.showWaypoints !== showWaypoints) {
        showWaypoints = d.showWaypoints;
        miniDirty = true;
        update();
      }
    }),
    bus.on('gps:pin', (d) => {
      if (d && Number.isFinite(Number(d.x)) && Number.isFinite(Number(d.z))) {
        gpsPin = {
          id: d.id || 'custom_pin',
          name: d.name || 'Waypoint',
          x: Number(d.x),
          z: Number(d.z),
        };
        waypoint = { x: gpsPin.x, z: gpsPin.z };
      } else {
        gpsPin = null;
        waypoint = null;
      }
      syncClearButton();
      miniDirty = true;
      lastMiniDrawMs = -Infinity;
      update();
    }),
  ];

  // Initial draw
  update();

  function showCenterTooltip() {
    if (!fullMapOpen || !lastFullTransform) return;
    const { fw, fh } = lastFullTransform;
    const nextHover = findNearestPoi(fw * 0.5, fh * 0.5, 34);
    hoveredPoi = nextHover;
    if (nextHover) {
      const dist = Math.round(Math.hypot(nextHover.x - player.x, nextHover.z - player.z));
      fullTooltipEl.textContent = `📍 ${nextHover.name} (${dist}m) — A to Warp · X to Pin`;
      fullTooltipEl.style.left = `${Math.max(12, Math.round(fw * 0.5 - 120))}px`;
      fullTooltipEl.style.top = `${Math.max(12, Math.round(fh * 0.5 - 52))}px`;
      fullTooltipEl.classList.remove('hidden');
    } else {
      fullTooltipEl.classList.add('hidden');
    }
  }

  function panBy(dxPx, dyPx) {
    if (!fullMapOpen) return;
    gamepadCursorActive = true;
    const base = center ?? { x: (bounds.minX + bounds.maxX) / 2, z: (bounds.minZ + bounds.maxZ) / 2 };
    const safeScale = Math.max(0.02, viewScale || 1);
    center = {
      x: base.x + dxPx / safeScale,
      z: base.z + dyPx / safeScale,
    };
    zoom = viewScale;
    showCenterTooltip();
    update();
  }

  function zoomBy(factor) {
    if (!fullMapOpen) return;
    gamepadCursorActive = true;
    const rect = fullCanvas.getBoundingClientRect();
    magnify(factor, rect.left + rect.width * 0.5, rect.top + rect.height * 0.5);
    showCenterTooltip();
  }

  function centerOnPlayer() {
    if (!fullMapOpen) return;
    gamepadCursorActive = true;
    locate();
    showCenterTooltip();
  }

  function clearPin() {
    waypoint = null;
    gpsPin = null;
    syncClearButton();
    bus.emit('gps:pin', undefined);
    miniDirty = true;
    update();
  }

  function activateAtCenter({ pinOnly = false } = {}) {
    if (!fullMapOpen || !lastFullTransform) return false;
    gamepadCursorActive = true;
    const { fw, fh } = lastFullTransform;
    const poi = findNearestPoi(fw * 0.5, fh * 0.5, 34);
    if (poi) {
      if (pinOnly) {
        gpsPin = { id: poi.id, name: poi.name, x: poi.x, z: poi.z };
        waypoint = { x: poi.x, z: poi.z };
        syncClearButton();
        bus.emit('gps:pin', { id: poi.id, name: poi.name, x: poi.x, z: poi.z });
        bus.emit('toast', { text: `📍 GPS pinned: ${poi.name}`, tone: 'info' });
        update();
      } else {
        bus.emit('player:teleport', { x: poi.warpX ?? poi.x, z: poi.warpZ ?? poi.z, name: poi.name });
        setFullMapOpen(false);
      }
      return true;
    }
    const worldPt = canvasToWorld(fw * 0.5, fh * 0.5);
    if (worldPt) {
      gpsPin = { id: 'custom_pin', name: 'Custom Waypoint', x: worldPt.x, z: worldPt.z };
      waypoint = { x: worldPt.x, z: worldPt.z };
      syncClearButton();
      bus.emit('gps:pin', { id: 'custom_pin', name: 'Custom Waypoint', x: worldPt.x, z: worldPt.z });
      bus.emit('toast', { text: `📍 GPS pinned (${worldPt.x}, ${worldPt.z})`, tone: 'info' });
      update();
      return true;
    }
    return false;
  }

  return {
    ready,
    update,
    setFullMapOpen,
    toggleFullMap,
    panBy,
    zoomBy,
    centerOnPlayer,
    clearPin,
    activateAtCenter,
    isFullMapOpen() {
      return fullMapOpen;
    },
    dispose() {
      disposed = true;
      resizeObserver?.disconnect();
      events.abort();
      offs.forEach((off) => off());
      miniWrap.removeEventListener('click', onMiniClick);
      fullCloseBtn.removeEventListener('click', onCloseClick);
      fullOverlay.removeEventListener('click', onOverlayClick);
      fullCanvas.removeEventListener('click', onFullCanvasClick);
      fullCanvas.removeEventListener('contextmenu', onFullCanvasContextMenu);
      fullCanvas.removeEventListener('mousemove', onFullCanvasMove);
      fullCanvas.removeEventListener('mouseleave', onFullCanvasLeave);
      window.removeEventListener('keydown', onKeyDown);
      miniBase.clear();
      fullBase.clear();
      miniCanvas.width = 1;
      miniCanvas.height = 1;
      fullCanvas.width = 1;
      fullCanvas.height = 1;
      miniWrap.remove();
      fullOverlay.remove();
    },
  };
}
