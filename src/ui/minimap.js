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
import { SPOTS, CAMERAS, HIDE_ZONES, RESPAWN, cameraAngle } from '../crime/spots.js';

const SPOT_COLORS = {
  REGISTER: '#FF453A',
  BATHROOM: '#BF5AF2',
  BIKE_RACK: '#30D158',
  FENCE: '#FFBF00',
  CHOP: '#FF9F0A',
  COUNTERFEIT: '#fbbf24',
  COW: '#f4f1ea',
  COFFEE: '#d97706',
};

// Authentic Arboretum Waterway curve running east-west through ARBORETUM_FENCE
const ARBORETUM_WATERWAY = [
  { x: -860, z: 545 },
  { x: -580, z: 525 },
  { x: -290, z: 490 },
  { x: -70, z: 468 },
  { x: 87, z: 455 },
  { x: 265, z: 446 },
  { x: 470, z: 422 },
  { x: 690, z: 375 },
  { x: 920, z: 315 },
];

const LANDMARKS = Object.values(CAMPUS_LANDMARKS).map((l) => ({
  ...l,
  ...latLonToWorld(l.lat, l.lon),
  shortName: l.name.replace(/\s*\(.*?\)/g, '').replace(' & Sub-Basement Speakeasy', ''),
}));

const TARGETS = Object.values(PARODY_TARGETS).map((t) => ({
  ...t,
  ...latLonToWorld(t.lat, t.lon),
}));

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

function drawRoadSegments(ctx, segments, toCanvas, scale) {
  if (!Array.isArray(segments) || segments.length === 0) return;

  const traceAll = () => {
    for (const seg of segments) {
      if (!seg) continue;
      if (Array.isArray(seg.points) && seg.points.length >= 2) {
        const p0 = toCanvas(seg.points[0].x, seg.points[0].z);
        ctx.moveTo(p0.x, p0.y);
        for (let i = 1; i < seg.points.length; i++) {
          const pi = toCanvas(seg.points[i].x, seg.points[i].z);
          ctx.lineTo(pi.x, pi.y);
        }
        continue;
      }
      let x1, z1, x2, z2;
      if (Array.isArray(seg) && seg.length >= 2) {
        [x1, z1] = seg[0];
        [x2, z2] = seg[1];
      } else if (seg.a && seg.b) {
        x1 = seg.a.x; z1 = seg.a.z; x2 = seg.b.x; z2 = seg.b.z;
      } else if (seg.start && seg.end) {
        x1 = seg.start.x; z1 = seg.start.z; x2 = seg.end.x; z2 = seg.end.z;
      } else {
        x1 = seg.x1; z1 = seg.z1; x2 = seg.x2; z2 = seg.z2;
      }
      if (!Number.isFinite(x1) || !Number.isFinite(z1) || !Number.isFinite(x2) || !Number.isFinite(z2)) continue;
      const p1 = toCanvas(x1, z1);
      const p2 = toCanvas(x2, z2);
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
    }
  };

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Outer road casing
  ctx.beginPath();
  traceAll();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = Math.max(3, 10 * scale);
  ctx.stroke();

  // Asphalt fill
  ctx.beginPath();
  traceAll();
  ctx.strokeStyle = 'rgba(130, 148, 178, 0.32)';
  ctx.lineWidth = Math.max(1.8, 7 * scale);
  ctx.stroke();

  ctx.restore();
}

/**
 * @param {{ bus?: typeof DavisBus, getRoadSegments?: () => any[], getClockT?: () => number }} [opts]
 */
export function createMinimap({
  bus = DavisBus,
  getRoadSegments = () => [],
  getClockT = () => performance.now() / 1000,
} = {}) {
  const mount = document.getElementById('ui-root') || document.body;

  const player = { x: RESPAWN.x, z: RESPAWN.z, yaw: 0 };
  let cops = [];
  let peers = [];
  /** @type {{ id: string, name: string, x: number, z: number } | null} */
  let gpsPin = null;
  /** @type {typeof MAP_POIS[number] | null} */
  let hoveredPoi = null;
  /** @type {{ fw: number, fh: number, cx: number, cz: number, scale: number } | null} */
  let lastFullTransform = null;
  let fullMapOpen = false;
  let disposed = false;

  // ---------- Minimap DOM ----------

  const miniWrap = document.createElement('div');
  miniWrap.id = 'minimap-container';
  miniWrap.className = 'minimap-container';
  miniWrap.title = 'Click or press M for Full Map';
  miniWrap.innerHTML = `
    <canvas class="minimap-canvas" id="minimap-canvas"></canvas>
    <span class="minimap-compass">N</span>
    <span class="minimap-hint">M</span>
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
          <div class="fullmap-subtitle">G Street Heist Targets • Arboretum Fence • Security Cameras • Live Patrols</div>
        </div>
        <button type="button" class="glass-btn" id="fullmap-close-btn">Close (M)</button>
      </div>
      <div class="fullmap-canvas-wrap" id="fullmap-canvas-wrap">
        <canvas class="fullmap-canvas" id="fullmap-canvas"></canvas>
      </div>
      <div class="fullmap-legend">
        <span class="fullmap-legend-item"><span class="legend-swatch" style="background:#FFBF00"></span>You / Landmarks</span>
        <span class="fullmap-legend-item"><span class="legend-swatch" style="background:#FF453A"></span>2 AM Heist Targets &amp; Cameras</span>
        <span class="fullmap-legend-item"><span class="legend-swatch" style="background:#30D158"></span>Hide Zones &amp; Bike Racks</span>
        <span class="fullmap-legend-item"><span class="legend-swatch" style="background:#5AC8FA"></span>Online Players</span>
        <span class="fullmap-legend-item"><span class="legend-swatch" style="background:#FF9F0A"></span>Depot Chop Shop</span>
        <span class="fullmap-legend-item"><span class="legend-swatch" style="background:#fbbf24"></span>Counterfeit Counters</span>
        <span class="fullmap-legend-item"><span class="legend-swatch" style="background:#f4f1ea"></span>Tercero Cows</span>
        <span class="fullmap-legend-item"><span class="legend-swatch" style="background:#d97706"></span>CoHo Coffee</span>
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
  const fullCloseBtn = /** @type {HTMLElement} */ (fullOverlay.querySelector('#fullmap-close-btn'));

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
    SPOTS.forEach((s) => include(s.x, s.z));
    ARBORETUM_WATERWAY.forEach((p) => include(p.x, p.z));
    const pad = 160;
    return { minX: minX - pad, maxX: maxX + pad, minZ: minZ - pad, maxZ: maxZ + pad };
  })();

  function fitCanvas(canvas, cssW, cssH) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(cssW * dpr));
    const h = Math.max(1, Math.round(cssH * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    return { dpr, w: cssW, h: cssH };
  }

  function renderMap(ctx, w, h, toCanvas, scale, { isFull = false } = {}) {
    ctx.clearRect(0, 0, w, h);

    // Subtle dark navy-glass backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#0c1526');
    bg.addColorStop(1, '#09101d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle coordinate grid
    const gridStep = isFull ? 200 : 100;
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.lineWidth = 1;
    const startX = Math.floor((isFull ? bounds.minX : player.x - 400) / gridStep) * gridStep;
    const endX = isFull ? bounds.maxX : player.x + 400;
    const startZ = Math.floor((isFull ? bounds.minZ : player.z - 400) / gridStep) * gridStep;
    const endZ = isFull ? bounds.maxZ : player.z + 400;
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
    ctx.beginPath();
    ARBORETUM_WATERWAY.forEach((pt, idx) => {
      const p = toCanvas(pt.x, pt.z);
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(45, 106, 125, 0.55)';
    ctx.lineWidth = Math.max(5, 24 * scale);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(90, 200, 250, 0.25)';
    ctx.lineWidth = Math.max(2, 8 * scale);
    ctx.stroke();
    ctx.restore();

    // 2. Roads from getRoadSegments()
    const roads = typeof getRoadSegments === 'function' ? getRoadSegments() : [];
    drawRoadSegments(ctx, roads, toCanvas, scale);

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

    // 5. All Crime Spots (color-coded dots)
    for (const s of SPOTS) {
      const p = toCanvas(s.x, s.z);
      if (p.x < -12 || p.x > w + 12 || p.y < -12 || p.y > h + 12) continue;
      ctx.beginPath();
      ctx.arc(p.x, p.y, isFull ? 4 : 3.2, 0, Math.PI * 2);
      ctx.fillStyle = SPOT_COLORS[s.kind] || '#ffffff';
      ctx.fill();
      ctx.strokeStyle = 'rgba(10, 15, 27, 0.85)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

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

      if (isFull || Math.hypot(lm.x - player.x, lm.z - player.z) < 220) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
        ctx.fillText(lm.shortName, p.x, p.y - sz - 4);
      }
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

      if (isFull) {
        ctx.fillStyle = '#ffd1cd';
        ctx.fillText(t.displayName, p.x, p.y - 9);
      }
    }

    // On minimap, show a single clean Downtown G Street label if near G St.
    if (!isFull) {
      const gSt = TARGETS[0];
      if (gSt && Math.hypot(gSt.x - player.x, gSt.z - player.z) < 260) {
        const gp = toCanvas(gSt.x, gSt.z);
        ctx.fillStyle = '#ffb3ae';
        ctx.fillText('G St. Targets', gp.x, gp.y - 9);
      }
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
    if (gpsPin && Number.isFinite(gpsPin.x) && Number.isFinite(gpsPin.z)) {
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
        ctx.fillStyle = '#a8e4ff';
        ctx.fillText(peer.name, p.x, p.y - 9);
      }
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

    // 9. Oriented Aggie Gold Player Arrow
    const pp = toCanvas(player.x, player.z);
    ctx.save();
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
    const s = isFull ? 1.15 : 1.0;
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
  }

  function update() {
    if (disposed) return;

    // Draw Minimap (player-centered, ~320m diameter view)
    const rect = miniWrap.getBoundingClientRect();
    const cssW = rect.width || 186;
    const cssH = rect.height || 186;
    const { dpr } = fitCanvas(miniCanvas, cssW, cssH);
    miniCtx.save();
    miniCtx.scale(dpr, dpr);
    const miniScale = cssW / 340;
    const miniToCanvas = (wx, wz) => ({
      x: cssW / 2 + (wx - player.x) * miniScale,
      y: cssH / 2 + (wz - player.z) * miniScale,
    });
    renderMap(miniCtx, cssW, cssH, miniToCanvas, miniScale, { isFull: false });
    miniCtx.restore();

    // Draw Full Map if visible
    if (fullMapOpen) {
      const fRect = fullCanvasWrap.getBoundingClientRect();
      const fw = fRect.width || 800;
      const fh = fRect.height || 520;
      const { dpr: fDpr } = fitCanvas(fullCanvas, fw, fh);
      fullCtx.save();
      fullCtx.scale(fDpr, fDpr);

      const worldW = Math.max(1, bounds.maxX - bounds.minX);
      const worldH = Math.max(1, bounds.maxZ - bounds.minZ);
      const fullScale = Math.min((fw - 48) / worldW, (fh - 48) / worldH);
      const cx = (bounds.minX + bounds.maxX) / 2;
      const cz = (bounds.minZ + bounds.maxZ) / 2;
      lastFullTransform = { fw, fh, cx, cz, scale: fullScale };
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

  function pinAtEvent(e) {
    const { mx, my } = canvasPointFromEvent(e);
    const poi = findNearestPoi(mx, my, 28);
    if (poi) {
      gpsPin = { id: poi.id, name: poi.name, x: poi.x, z: poi.z };
      bus.emit('gps:pin', { id: poi.id, name: poi.name, x: poi.x, z: poi.z });
      bus.emit('toast', { text: `GPS pinned: ${poi.name}`, tone: 'info' });
      update();
      return;
    }
    const worldPt = canvasToWorld(mx, my);
    if (worldPt) {
      gpsPin = { id: 'custom_pin', name: 'Custom Waypoint', x: worldPt.x, z: worldPt.z };
      bus.emit('gps:pin', { id: 'custom_pin', name: 'Custom Waypoint', x: worldPt.x, z: worldPt.z });
      bus.emit('toast', { text: 'GPS pinned: Custom Waypoint', tone: 'info' });
      update();
    }
  }

  function setFullMapOpen(open) {
    fullMapOpen = !!open;
    fullOverlay.classList.toggle('hidden', !fullMapOpen);
    if (fullMapOpen) update();
  }

  function toggleFullMap() {
    setFullMapOpen(!fullMapOpen);
  }

  // ---------- Event Listeners ----------

  const onMiniClick = () => toggleFullMap();
  const onCloseClick = () => setFullMapOpen(false);
  const onOverlayClick = (e) => {
    if (e.target === fullOverlay) setFullMapOpen(false);
  };
  const onKeyDown = (e) => {
    const tag = e.target?.tagName;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag) || e.target?.isContentEditable || e.repeat) return;
    if (document.querySelector('[data-aggie-modal="open"]')) return;
    if (e.code === 'KeyM') {
      toggleFullMap();
    } else if (e.code === 'Escape' && fullMapOpen) {
      setFullMapOpen(false);
    }
  };

  const onFullCanvasClick = (e) => {
    if (!fullMapOpen) return;
    if (e.shiftKey) {
      pinAtEvent(e);
      return;
    }
    const { mx, my } = canvasPointFromEvent(e);
    const poi = findNearestPoi(mx, my, 28);
    if (!poi) return;
    bus.emit('player:teleport', { x: poi.x, z: poi.z, name: poi.name });
    setFullMapOpen(false);
  };

  const onFullCanvasContextMenu = (e) => {
    if (!fullMapOpen) return;
    e.preventDefault();
    pinAtEvent(e);
  };

  const onFullCanvasMove = (e) => {
    if (!fullMapOpen) return;
    const { mx, my } = canvasPointFromEvent(e);
    const nextHover = findNearestPoi(mx, my, 28);
    if (nextHover !== hoveredPoi) {
      hoveredPoi = nextHover;
      fullCanvas.style.cursor = hoveredPoi ? 'pointer' : 'crosshair';
      update();
    }
  };

  const onFullCanvasLeave = () => {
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
    }),
    bus.on('net:peers', (d) => {
      peers = normalizePeers(d);
    }),
    bus.on('gps:pin', (d) => {
      if (d && Number.isFinite(Number(d.x)) && Number.isFinite(Number(d.z))) {
        gpsPin = {
          id: d.id || 'custom_pin',
          name: d.name || 'Waypoint',
          x: Number(d.x),
          z: Number(d.z),
        };
      } else {
        gpsPin = null;
      }
      update();
    }),
  ];

  // Initial draw
  update();

  return {
    update,
    toggleFullMap,
    isFullMapOpen() {
      return fullMapOpen;
    },
    dispose() {
      disposed = true;
      offs.forEach((off) => off());
      miniWrap.removeEventListener('click', onMiniClick);
      fullCloseBtn.removeEventListener('click', onCloseClick);
      fullOverlay.removeEventListener('click', onOverlayClick);
      fullCanvas.removeEventListener('click', onFullCanvasClick);
      fullCanvas.removeEventListener('contextmenu', onFullCanvasContextMenu);
      fullCanvas.removeEventListener('mousemove', onFullCanvasMove);
      fullCanvas.removeEventListener('mouseleave', onFullCanvasLeave);
      window.removeEventListener('keydown', onKeyDown);
      miniWrap.remove();
      fullOverlay.remove();
    },
  };
}
