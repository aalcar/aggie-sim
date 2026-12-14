/**
 * AggiePhone Drawer (`N` key) — 9-tab frosted-glass smartphone UI for Aggie Simulator.
 * Tabs: Casino, Reels, Bank, Garage, Shop, Awards, Lore, Boosts, Davis.
 */
import {
  DavisBus,
  HEIST_TOOLS,
  AD_PLACEMENTS,
  SLOT_CABINETS,
  CAMPUS_LANDMARKS,
  PARODY_TARGETS,
  latLonToWorld,
} from '../../contracts/WORLD_CONTRACT.js';
import { STYLE_GUIDE } from '../../contracts/STYLE_GUIDE.js';
import { BIKE_CATALOG, CUSTOM_COLORS, TROPHY_COSMETICS } from '../crime/bikes.js';
import { LORE_ENTRIES } from '../crime/lore.js';
import { SPRINT_COURSES } from '../world/sprints.js';
import { ATM_LOCATIONS, ATM_PROXIMITY_METERS, findNearestAtm } from '../world/atm_data.js';
import {
  EGGHEAD_ORDER,
  EGGHEAD_BY_ID,
  ALL_SEALS_MASK,
  countDefeatedSeals,
  getEggheadSpawnPoint,
} from '../world/egghead_data.js';
import {
  ACHIEVEMENT_CATEGORIES,
  ACHIEVEMENT_CATALOG,
  TROPHY_MILESTONES,
  computeTrophyPerks,
  loadUnlockedAchievements,
  saveUnlockedAchievements,
} from './achievements.js';
import { createReelsController } from './reels.js';
import { loadUsername, isAdminUsername, setUsername } from './profile.js';

const STYLE_ID = 'aggie-phone-styles';

const TOOL_DESCRIPTIONS = {
  BRICK: 'Smash downtown G St. restaurant doors in 1.2s.',
  BOLT_CUTTERS: 'Snip campus bike racks in 3.5s. Chop bikes at Train Depot.',
  GOLDEN_CUTTERS: 'Precision 1.2s bike cuts. Maximum campus heist speed.',
  HOT_SAUCE_SPRAY: 'Press Q to ghost-pepper stun chasing cops for 4s.',
  CARGO_EBIKE: 'Carry stolen cash registers at full speed (no slowdown).',
};

const LANDMARK_LIST = [
  { id: 'CRAZY_DEEDS', name: 'Crazy Deeds Hot Chicken (G St.)', tag: '2 AM Heist', ...latLonToWorld(PARODY_TARGETS.CRAZY_DEEDS.lat, PARODY_TARGETS.CRAZY_DEEDS.lon) },
  { id: 'SILO_CASINO', name: CAMPUS_LANDMARKS.SILO_CASINO.name, tag: 'Slots', ...latLonToWorld(CAMPUS_LANDMARKS.SILO_CASINO.lat, CAMPUS_LANDMARKS.SILO_CASINO.lon) },
  { id: 'ARBORETUM_FENCE', name: CAMPUS_LANDMARKS.ARBORETUM_FENCE.name, tag: 'Crack & Hide', ...latLonToWorld(CAMPUS_LANDMARKS.ARBORETUM_FENCE.lat, CAMPUS_LANDMARKS.ARBORETUM_FENCE.lon) },
  { id: 'DEATH_STAR', name: CAMPUS_LANDMARKS.DEATH_STAR.name, tag: 'Clears Heat', ...latLonToWorld(CAMPUS_LANDMARKS.DEATH_STAR.lat, CAMPUS_LANDMARKS.DEATH_STAR.lon) },
  { id: 'AMTRAK_DEPOT', name: CAMPUS_LANDMARKS.AMTRAK_DEPOT.name, tag: 'Chop Bikes', ...latLonToWorld(CAMPUS_LANDMARKS.AMTRAK_DEPOT.lat, CAMPUS_LANDMARKS.AMTRAK_DEPOT.lon) },
  { id: 'MU_SPAWN', name: CAMPUS_LANDMARKS.MU_SPAWN.name, tag: 'Spawn', ...latLonToWorld(CAMPUS_LANDMARKS.MU_SPAWN.lat, CAMPUS_LANDMARKS.MU_SPAWN.lon) },
  { id: 'SHIELDS_LIBRARY', name: CAMPUS_LANDMARKS.SHIELDS_LIBRARY.name, tag: 'Bike Racks', ...latLonToWorld(CAMPUS_LANDMARKS.SHIELDS_LIBRARY.lat, CAMPUS_LANDMARKS.SHIELDS_LIBRARY.lon) },
  { id: 'TERCERO_COWS', name: CAMPUS_LANDMARKS.TERCERO_COWS.name, tag: 'Jackpot Cows', ...latLonToWorld(CAMPUS_LANDMARKS.TERCERO_COWS.lat, CAMPUS_LANDMARKS.TERCERO_COWS.lon) },
];

const COMPASS_ARROWS = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'];

function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtMoney(n) {
  return `$${Math.round(Number(n) || 0).toLocaleString()}`;
}

function fmtClock(sec) {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

function statPct(val, max) {
  return Math.max(0, Math.min(100, Math.round((Number(val) / max) * 100)));
}

function isTypingEvent(e) {
  return /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) || Boolean(e.target?.isContentEditable);
}

function bearingArrow(px, pz, pyaw, tx, tz) {
  const dx = tx - px;
  const dz = tz - pz;
  // World north is -Z, east is +X. Bearing 0 = North, PI/2 = East.
  const worldBearing = Math.atan2(dx, -dz);
  const relative = Number.isFinite(pyaw) ? worldBearing + pyaw : worldBearing;
  const norm = ((relative % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const idx = Math.round(norm / (Math.PI / 4)) % 8;
  return COMPASS_ARROWS[idx];
}

/** @param {string} raw */
function formatDistrictLabel(raw) {
  return String(raw || 'Campus')
    .toLowerCase()
    .split('_')
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
    .join(' ');
}

/** @param {number} dist */
function formatDistShort(dist) {
  return dist >= 1000 ? `${(dist / 1000).toFixed(1)}km` : `${Math.round(dist)}m`;
}

/** @param {number} ms */
function fmtSprintTime(ms) {
  const totalMs = Math.max(0, Math.round(Number(ms) || 0));
  const mins = Math.floor(totalMs / 60000);
  const secs = ((totalMs % 60000) / 1000).toFixed(2).padStart(5, '0');
  return mins > 0 ? `${mins}:${secs}` : `${(totalMs / 1000).toFixed(2)}s`;
}

/** @param {string | undefined} medal */
function medalBadge(medal) {
  const m = String(medal || '').toUpperCase();
  if (m === 'GOLD') return '🥇 Gold';
  if (m === 'SILVER') return '🥈 Silver';
  if (m === 'BRONZE') return '🥉 Bronze';
  return m ? `🏁 ${m}` : '';
}

/** @param {any} course */
function getCourseStart(course) {
  const pt = course?.start || course?.waypoints?.[0] || course?.checkpoints?.[0];
  const x = Number(course?.startX ?? course?.x ?? pt?.x);
  const z = Number(course?.startZ ?? course?.z ?? pt?.z);
  return Number.isFinite(x) && Number.isFinite(z) ? { x, z } : null;
}

/** @param {Record<string, any>} entry */
function formatBankLedgerEntry(entry) {
  const rawType = String(entry?.type || entry?.kind || '').toUpperCase();
  const rawLabel = String(entry?.label || entry?.title || '');
  let isOutflow = rawType.includes('WITHDRAW');
  let label = rawLabel;
  if (!label) {
    if (rawType.includes('CREATOR') || rawType.includes('REEL')) label = '🎬 Creator Deposit';
    else if (rawType.includes('INTEREST') || rawType.includes('APY')) label = '📈 APY Interest';
    else if (rawType.includes('WIRE') || rawType.includes('MOBILE')) label = 'Mobile Wire';
    else if (rawType.includes('ATM')) label = 'ATM Deposit';
    else if (rawType.includes('DIRECT')) label = 'Direct Deposit';
    else if (isOutflow) label = 'Withdrawal';
    else label = 'Bank Transaction';
  }
  const rawAmt = Number(entry?.amount) || 0;
  if (rawAmt < 0) isOutflow = true;
  const absAmt = Math.abs(rawAmt);
  const fee = Number(entry?.fee) || 0;
  const ts = Number(entry?.ts ?? entry?.timestamp ?? entry?.at);
  let when = typeof entry?.timeLabel === 'string'
    ? entry.timeLabel
    : (typeof entry?.dayLabel === 'string' ? entry.dayLabel : '');
  if (!when && Number.isFinite(ts) && ts > 0) {
    try {
      when = new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch { /* ignore */ }
  }
  /** @type {string[]} */
  const subParts = [];
  const note = entry?.note || entry?.atmName || entry?.desc;
  if (typeof note === 'string' && note) subParts.push(note);
  if (fee > 0) subParts.push(`Fee: ${fmtMoney(fee)}`);
  if (when) subParts.push(when);
  return {
    label,
    isOutflow,
    absAmt,
    sub: subParts.join(' · '),
  };
}

/**
 * @param {number} px
 * @param {number} pz
 */
function resolveNearestAtm(px, pz) {
  const res = /** @type {any} */ (findNearestAtm(px, pz));
  if (res && typeof res === 'object') {
    const atm = res.atm && typeof res.atm === 'object' ? res.atm : res;
    if (atm && Number.isFinite(Number(atm.x)) && Number.isFinite(Number(atm.z))) {
      const dist = Number.isFinite(Number(res.dist))
        ? Number(res.dist)
        : Math.hypot(Number(atm.x) - px, Number(atm.z) - pz);
      return { atm, dist };
    }
  }
  const list = /** @type {Array<any>} */ (ATM_LOCATIONS || []);
  if (list.length === 0) return null;
  let best = list[0];
  let bestDist = Math.hypot(best.x - px, best.z - pz);
  for (let i = 1; i < list.length; i++) {
    const d = Math.hypot(list[i].x - px, list[i].z - pz);
    if (d < bestDist) {
      best = list[i];
      bestDist = d;
    }
  }
  return { atm: best, dist: bestDist };
}

function injectStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const t = STYLE_GUIDE.uiTokens;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    .aggie-phone {
      position: fixed;
      right: 18px;
      bottom: 18px;
      width: min(370px, calc(100vw - 24px));
      max-height: min(620px, calc(100vh - 90px));
      display: flex;
      flex-direction: column;
      border-radius: 24px;
      background: ${t.glassSurface};
      backdrop-filter: blur(${t.glassBlurPx + 6}px);
      -webkit-backdrop-filter: blur(${t.glassBlurPx + 6}px);
      border: 1px solid ${t.glassBorder};
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.14);
      color: ${t.textPrimary};
      font-family: ${t.fontFamily};
      z-index: 400;
      overflow: hidden;
      transform: translateX(calc(100% + 36px)) scale(0.97);
      opacity: 0;
      pointer-events: none;
      transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.22s ease;
    }
    .aggie-phone.is-open {
      transform: translateX(0) scale(1);
      opacity: 1;
      pointer-events: auto;
    }
    .aggie-phone.is-filming-reel {
      opacity: 0.14;
      pointer-events: none;
      transform: translateY(10px) scale(0.95);
    }
    .ap-header {
      flex-shrink: 0;
      padding: 14px 16px 10px;
      background: linear-gradient(180deg, rgba(2, 40, 81, 0.85), rgba(13, 19, 33, 0.3));
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    }
    .ap-top-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .ap-brand {
      display: flex;
      align-items: center;
      gap: 8px;
      font-weight: 700;
      font-size: 15px;
      letter-spacing: 0.02em;
    }
    .ap-brand-badge {
      padding: 2px 7px;
      border-radius: 999px;
      font-size: 10px;
      font-weight: 700;
      background: rgba(255, 191, 0, 0.2);
      color: ${t.accentGoldCss};
      border: 1px solid rgba(255, 191, 0, 0.4);
    }
    .ap-close {
      width: 28px;
      height: 28px;
      border-radius: 50%;
      border: 1px solid rgba(255, 255, 255, 0.16);
      background: rgba(255, 255, 255, 0.08);
      color: ${t.textPrimary};
      cursor: pointer;
      display: grid;
      place-items: center;
      font-size: 14px;
      transition: background 0.15s ease;
    }
    .ap-close:hover { background: rgba(255, 255, 255, 0.18); }
    .ap-wallet-strip {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 9px;
    }
    .ap-pill {
      font-size: 11px;
      font-weight: 600;
      padding: 3px 9px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.1);
      color: ${t.textPrimary};
    }
    .ap-pill--gold {
      background: rgba(255, 191, 0, 0.16);
      border-color: rgba(255, 191, 0, 0.35);
      color: ${t.accentGoldCss};
    }
    .ap-pill--nitro {
      background: rgba(52, 199, 89, 0.2);
      border-color: rgba(52, 199, 89, 0.45);
      color: #6ee7b7;
    }
    .ap-pill--methane {
      background: linear-gradient(135deg, rgba(48, 209, 88, 0.24), rgba(255, 191, 0, 0.2));
      border-color: rgba(110, 231, 183, 0.55);
      color: #a7f3d0;
    }
    .ap-pill--bank {
      background: linear-gradient(135deg, rgba(2, 40, 81, 0.78), rgba(16, 185, 129, 0.22));
      border-color: rgba(52, 211, 153, 0.5);
      color: #a7f3d0;
    }
    .ap-tabs {
      flex-shrink: 0;
      display: flex;
      align-items: stretch;
      gap: 3px;
      overflow-x: auto;
      scrollbar-width: none;
      padding: 6px 8px;
      background: rgba(0, 0, 0, 0.25);
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    }
    .ap-tabs::-webkit-scrollbar { display: none; }
    .ap-tab {
      flex: 0 0 auto;
      min-width: 50px;
      border: none;
      background: transparent;
      color: ${t.textMuted};
      font-family: inherit;
      font-size: 9.5px;
      font-weight: 600;
      padding: 6px 5px;
      border-radius: 10px;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 2px;
      line-height: 1.1;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      transition: background 0.15s ease, color 0.15s ease;
    }
    .ap-tab-ic { font-size: 14px; line-height: 1; }
    .ap-tab:hover { color: ${t.textPrimary}; background: rgba(255, 255, 255, 0.06); }
    .ap-tab.is-active {
      background: linear-gradient(135deg, rgba(255, 191, 0, 0.24), rgba(255, 191, 0, 0.1));
      color: ${t.accentGoldCss};
      box-shadow: inset 0 0 0 1px rgba(255, 191, 0, 0.35);
    }
    .ap-body {
      padding: 12px 14px 16px;
      overflow-y: auto;
      flex: 1;
      min-height: 0;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .ap-body--reels {
      padding: 0;
      overflow: hidden;
      gap: 0;
      flex: 1 1 480px;
      min-height: 440px;
      display: flex;
      flex-direction: column;
    }
    .ap-body::-webkit-scrollbar { width: 5px; }
    .ap-body::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.18); border-radius: 99px; }
    .ap-card {
      padding: 13px;
      border-radius: 15px;
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.12);
      display: flex;
      flex-direction: column;
      gap: 7px;
      transition: transform 0.15s ease, border-color 0.15s ease, background 0.15s ease;
    }
    .ap-card--click { cursor: pointer; text-align: left; color: inherit; font-family: inherit; width: 100%; }
    .ap-card--click:hover {
      transform: translateY(-1px);
      background: rgba(255, 255, 255, 0.1);
      border-color: rgba(255, 191, 0, 0.55);
    }
    .ap-card-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .ap-card-title { font-size: 14px; font-weight: 700; color: ${t.textPrimary}; }
    .ap-card-sub { font-size: 12px; color: ${t.textMuted}; line-height: 1.35; }
    .ap-jackpot-live {
      margin-top: 2px;
      padding: 8px 10px;
      border-radius: 10px;
      background: linear-gradient(90deg, rgba(255, 191, 0, 0.2), rgba(217, 56, 41, 0.18));
      border: 1px solid rgba(255, 191, 0, 0.45);
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 12px;
      font-weight: 700;
    }
    .ap-jackpot-val {
      font-size: 16px;
      color: ${t.accentGoldCss};
      text-shadow: 0 0 12px rgba(255, 191, 0, 0.45);
    }
    .ap-btn {
      border: none;
      border-radius: 12px;
      padding: 10px 13px;
      font-family: inherit;
      font-size: 12.5px;
      font-weight: 700;
      cursor: pointer;
      transition: transform 0.12s ease, filter 0.15s ease, opacity 0.15s ease;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
    }
    .ap-btn:active { transform: scale(0.98); }
    .ap-btn:disabled { opacity: 0.45; cursor: not-allowed; }
    .ap-btn--gold {
      background: linear-gradient(135deg, #ffd447, #ffaa00);
      color: #0b1320;
      box-shadow: 0 6px 18px rgba(255, 191, 0, 0.28);
      width: 100%;
    }
    .ap-btn--gold:hover:not(:disabled) { filter: brightness(1.07); }
    .ap-btn--ghost {
      background: rgba(255, 255, 255, 0.09);
      border: 1px solid rgba(255, 255, 255, 0.16);
      color: ${t.textPrimary};
      width: 100%;
    }
    .ap-btn--ghost:hover:not(:disabled) { background: rgba(255, 255, 255, 0.15); }
    .ap-btn--sm { padding: 6px 11px; font-size: 11.5px; width: auto; border-radius: 9px; }
    .ap-owned {
      font-size: 11px;
      font-weight: 700;
      color: #6ee7b7;
      background: rgba(16, 185, 129, 0.16);
      border: 1px solid rgba(16, 185, 129, 0.35);
      padding: 4px 9px;
      border-radius: 999px;
      white-space: nowrap;
    }
    .ap-section-label {
      font-size: 10.5px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: ${t.textMuted};
      margin-top: 2px;
    }
    .ap-landmark-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 8px 10px;
      border-radius: 11px;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.08);
      font-size: 12px;
    }
    .ap-lm-left { display: flex; align-items: center; gap: 8px; min-width: 0; }
    .ap-lm-arrow {
      width: 24px;
      height: 24px;
      border-radius: 7px;
      background: rgba(255, 191, 0, 0.16);
      color: ${t.accentGoldCss};
      display: grid;
      place-items: center;
      font-weight: 700;
      flex-shrink: 0;
    }
    .ap-lm-name {
      font-weight: 600;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .ap-lm-tag {
      font-size: 10px;
      color: ${t.textMuted};
    }
    .ap-lm-dist {
      font-variant-numeric: tabular-nums;
      font-weight: 700;
      color: ${t.accentGoldCss};
      flex-shrink: 0;
      font-size: 11px;
    }
    .ap-lm-right {
      display: flex;
      align-items: center;
      gap: 5px;
      flex-shrink: 0;
    }
    .ap-lm-btn {
      border: 1px solid rgba(255, 255, 255, 0.16);
      background: rgba(255, 255, 255, 0.08);
      color: ${t.textPrimary};
      font-family: inherit;
      font-size: 10.5px;
      font-weight: 700;
      padding: 4px 7px;
      border-radius: 8px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 3px;
      white-space: nowrap;
      transition: background 0.14s ease, border-color 0.14s ease, transform 0.1s ease, opacity 0.14s ease;
    }
    .ap-lm-btn:hover {
      background: rgba(255, 255, 255, 0.16);
      border-color: rgba(255, 255, 255, 0.3);
    }
    .ap-lm-btn:active {
      transform: scale(0.95);
    }
    .ap-lm-btn--pin.is-pinned {
      background: rgba(90, 200, 250, 0.22);
      border-color: rgba(90, 200, 250, 0.55);
      color: #8be0ff;
    }
    .ap-lm-btn--warp {
      background: rgba(255, 191, 0, 0.16);
      border-color: rgba(255, 191, 0, 0.42);
      color: ${t.accentGoldCss};
    }
    .ap-lm-btn--warp:hover {
      background: rgba(255, 191, 0, 0.28);
      border-color: rgba(255, 191, 0, 0.7);
    }
    .ap-lm-btn--warp.is-hot {
      background: rgba(255, 69, 58, 0.14);
      border-color: rgba(255, 69, 58, 0.35);
      color: #fca5a5;
      opacity: 0.56;
    }
    .ap-btn--radio-on {
      background: rgba(255, 191, 0, 0.2);
      border: 1px solid rgba(255, 191, 0, 0.5);
      color: ${t.accentGoldCss};
      width: 100%;
    }
    .ap-btn--radio-on:hover:not(:disabled) {
      background: rgba(255, 191, 0, 0.3);
    }
    .ap-stats-strip {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 6px;
    }
    .ap-stat-cell {
      padding: 8px 8px;
      border-radius: 12px;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.1);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 4px;
      font-size: 11px;
    }
    .ap-stat-val {
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      color: ${t.accentGoldCss};
    }
    .ap-row-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }
    .ap-peer-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 6px 10px;
      border-radius: 9px;
      background: rgba(255, 255, 255, 0.05);
      font-size: 12px;
    }
    .ap-status-dot {
      display: inline-block;
      width: 7px;
      height: 7px;
      border-radius: 50%;
      margin-right: 6px;
      background: #34c759;
    }
    .ap-status-dot--solo { background: #94a3b8; }
    .ap-rank-bar-track {
      width: 100%;
      height: 5px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.12);
      overflow: hidden;
      margin-top: 2px;
    }
    .ap-rank-bar-fill {
      height: 100%;
      border-radius: 999px;
      background: linear-gradient(90deg, #ffaa00, #ffd84d);
      transition: width 0.25s ease;
    }
    .ap-mission-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 8px 10px;
      border-radius: 10px;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.08);
      font-size: 12px;
    }
    .ap-mission-row.is-done {
      background: rgba(52, 199, 89, 0.1);
      border-color: rgba(52, 199, 89, 0.3);
      opacity: 0.78;
    }
    .ap-mission-left {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      min-width: 0;
      flex: 1;
    }
    .ap-mission-check {
      width: 18px;
      height: 18px;
      border-radius: 50%;
      display: grid;
      place-items: center;
      font-size: 10.5px;
      font-weight: 800;
      flex-shrink: 0;
      margin-top: 1px;
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.18);
      color: ${t.textMuted};
    }
    .ap-mission-row.is-done .ap-mission-check {
      background: rgba(52, 199, 89, 0.25);
      border-color: rgba(52, 199, 89, 0.55);
      color: #6ee7b7;
    }
    .ap-mission-label {
      font-weight: 600;
      line-height: 1.25;
      color: ${t.textPrimary};
    }
    .ap-mission-row.is-done .ap-mission-label {
      text-decoration: line-through;
      color: ${t.textMuted};
    }
    .ap-mission-prog {
      font-size: 10.5px;
      color: ${t.textMuted};
      font-variant-numeric: tabular-nums;
      margin-top: 2px;
    }
    .ap-mission-reward {
      font-size: 11px;
      font-weight: 700;
      color: ${t.accentGoldCss};
      background: rgba(255, 191, 0, 0.14);
      border: 1px solid rgba(255, 191, 0, 0.32);
      padding: 3px 8px;
      border-radius: 999px;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .ap-mission-row.is-done .ap-mission-reward {
      color: #6ee7b7;
      background: rgba(52, 199, 89, 0.16);
      border-color: rgba(52, 199, 89, 0.35);
    }
    .ap-bike-card.is-equipped {
      border-color: rgba(255, 191, 0, 0.55);
      background: rgba(255, 191, 0, 0.08);
    }
    .ap-bike-perk {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 10px;
      font-weight: 700;
      color: #6ee7b7;
      background: rgba(16, 185, 129, 0.14);
      border: 1px solid rgba(16, 185, 129, 0.35);
      padding: 2px 7px;
      border-radius: 999px;
      width: fit-content;
    }
    .ap-stat-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 6px 10px;
      margin-top: 2px;
    }
    .ap-stat-row {
      display: flex;
      flex-direction: column;
      gap: 3px;
    }
    .ap-stat-meta {
      display: flex;
      justify-content: space-between;
      font-size: 10px;
      color: ${t.textMuted};
      font-weight: 600;
      font-variant-numeric: tabular-nums;
    }
    .ap-stat-track {
      width: 100%;
      height: 5px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.12);
      overflow: hidden;
    }
    .ap-stat-fill {
      height: 100%;
      border-radius: 999px;
      background: linear-gradient(90deg, #ffaa00, #ffd84d);
    }
    .ap-stat-fill--cyan {
      background: linear-gradient(90deg, #38bdf8, #5ac8fa);
    }
    .ap-stat-fill--green {
      background: linear-gradient(90deg, #22c55e, #6ee7b7);
    }
    .ap-stat-fill--purple {
      background: linear-gradient(90deg, #a855f7, #e879f9);
    }
    .ap-swatch-row {
      display: flex;
      flex-wrap: wrap;
      gap: 7px;
    }
    .ap-swatch {
      position: relative;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 4px 8px 4px 5px;
      border-radius: 999px;
      border: 1px solid rgba(255, 255, 255, 0.16);
      background: rgba(255, 255, 255, 0.06);
      color: ${t.textPrimary};
      font-family: inherit;
      font-size: 10.5px;
      font-weight: 600;
      cursor: pointer;
      transition: transform 0.1s ease, border-color 0.15s ease, background 0.15s ease;
    }
    .ap-swatch:hover {
      background: rgba(255, 255, 255, 0.14);
      border-color: rgba(255, 255, 255, 0.34);
    }
    .ap-swatch:active { transform: scale(0.95); }
    .ap-swatch.is-active {
      border-color: ${t.accentGoldCss};
      background: rgba(255, 191, 0, 0.2);
      box-shadow: 0 0 0 1px rgba(255, 191, 0, 0.4);
    }
    .ap-swatch-dot {
      width: 14px;
      height: 14px;
      border-radius: 50%;
      border: 1.5px solid rgba(255, 255, 255, 0.55);
      flex-shrink: 0;
    }
    .ap-swatch-dot--cow {
      background-color: #f7f4ec !important;
      background-image:
        radial-gradient(circle at 30% 32%, #1d2128 0 3.2px, transparent 3.5px),
        radial-gradient(circle at 74% 68%, #1d2128 0 2.9px, transparent 3.2px) !important;
      border-color: rgba(255, 191, 0, 0.8);
    }
    .ap-cow-card {
      border-color: rgba(244, 241, 234, 0.35);
      background:
        radial-gradient(circle at 92% 18%, rgba(255, 255, 255, 0.09) 0 18px, transparent 19px),
        linear-gradient(135deg, rgba(48, 209, 88, 0.12), rgba(255, 191, 0, 0.1));
    }
    .ap-emote-bar {
      display: grid;
      grid-template-columns: repeat(6, 1fr);
      gap: 5px;
      margin-top: 2px;
    }
    .ap-emote-btn {
      padding: 6px 0;
      border-radius: 10px;
      border: 1px solid rgba(255, 255, 255, 0.14);
      background: rgba(255, 255, 255, 0.07);
      font-size: 15px;
      line-height: 1;
      cursor: pointer;
      transition: transform 0.1s ease, background 0.14s ease, border-color 0.14s ease;
    }
    .ap-emote-btn:hover {
      background: rgba(255, 191, 0, 0.22);
      border-color: rgba(255, 191, 0, 0.55);
      transform: translateY(-1px);
    }
    .ap-emote-btn:active {
      transform: scale(0.92);
    }
    .ap-swatch-cost {
      font-size: 9.5px;
      color: ${t.accentGoldCss};
      font-variant-numeric: tabular-nums;
    }
    .ap-acc-row {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .ap-acc-pill {
      padding: 5px 10px;
      border-radius: 999px;
      border: 1px solid rgba(255, 255, 255, 0.16);
      background: rgba(255, 255, 255, 0.06);
      color: ${t.textPrimary};
      font-family: inherit;
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      transition: background 0.14s ease, border-color 0.14s ease, transform 0.1s ease;
    }
    .ap-acc-pill:hover {
      background: rgba(255, 255, 255, 0.14);
      border-color: rgba(255, 255, 255, 0.3);
    }
    .ap-acc-pill.is-active {
      border-color: ${t.accentGoldCss};
      background: rgba(255, 191, 0, 0.2);
      color: ${t.accentGoldCss};
    }
    .ap-lore-card.is-unlocked {
      border-color: rgba(90, 200, 250, 0.35);
      background: rgba(90, 200, 250, 0.07);
    }
    .ap-lore-text {
      font-size: 11.8px;
      color: rgba(255, 255, 255, 0.88);
      line-height: 1.45;
    }
    .ap-lore-bar-fill {
      height: 100%;
      border-radius: 999px;
      background: linear-gradient(90deg, #38bdf8, #ffbf00);
      transition: width 0.25s ease;
    }
    .ap-ach-filters {
      display: flex;
      gap: 6px;
      margin-top: 2px;
    }
    .ap-ach-filter {
      flex: 1;
      border: 1px solid rgba(255, 255, 255, 0.14);
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.06);
      color: ${t.textMuted};
      font-family: inherit;
      font-size: 11px;
      font-weight: 600;
      padding: 5px 8px;
      cursor: pointer;
      transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;
    }
    .ap-ach-filter.is-active {
      background: rgba(255, 191, 0, 0.2);
      border-color: rgba(255, 191, 0, 0.45);
      color: ${t.accentGoldCss};
    }
    .ap-ach-card {
      padding: 11px 12px;
      gap: 5px;
    }
    .ap-ach-card.is-unlocked {
      border-color: rgba(52, 199, 89, 0.42);
      background: rgba(52, 199, 89, 0.09);
    }
    .ap-status-badge {
      font-size: 10.5px;
      font-weight: 700;
      padding: 2px 7px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.08);
      color: ${t.textMuted};
      white-space: nowrap;
    }
    .ap-status-badge.is-unlocked {
      background: rgba(52, 199, 89, 0.2);
      color: #6ee7b7;
      border: 1px solid rgba(52, 199, 89, 0.4);
    }
    .ap-egghead-row.is-pinned {
      border-color: rgba(90, 200, 250, 0.55);
      background: rgba(90, 200, 250, 0.12);
    }
    .ap-egghead-card {
      border-color: rgba(255, 191, 0, 0.34);
      background: linear-gradient(155deg, rgba(255, 191, 0, 0.09), rgba(90, 200, 250, 0.07));
    }
    .ap-bldg-scroll {
      max-height: 265px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding-right: 2px;
    }
    .ap-bldg-scroll::-webkit-scrollbar { width: 4px; }
    .ap-bldg-scroll::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.2); border-radius: 99px; }
    .ap-bldg-row.is-visited {
      border-color: rgba(52, 199, 89, 0.34);
      background: rgba(52, 199, 89, 0.07);
    }
    .ap-bldg-row.is-pinned {
      border-color: rgba(90, 200, 250, 0.55);
      background: rgba(90, 200, 250, 0.12);
    }
    .ap-dossier-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 6px;
    }
    .ap-dossier-cell {
      padding: 7px 9px;
      border-radius: 10px;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.09);
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
    }
    .ap-dossier-label {
      font-size: 10px;
      color: ${t.textMuted};
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .ap-dossier-val {
      font-size: 12.5px;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      color: ${t.accentGoldCss};
    }
    .ap-perk-tiers {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 5px;
    }
    .ap-perk-tier {
      padding: 5px 4px;
      border-radius: 9px;
      border: 1px solid rgba(255, 255, 255, 0.14);
      background: rgba(255, 255, 255, 0.05);
      color: ${t.textMuted};
      font-size: 10.5px;
      font-weight: 700;
      text-align: center;
      white-space: nowrap;
    }
    .ap-perk-tier.is-unlocked {
      background: rgba(255, 191, 0, 0.18);
      border-color: rgba(255, 191, 0, 0.48);
      color: ${t.accentGoldCss};
    }
    .ap-swatch.is-locked {
      opacity: 0.68;
      border-style: dashed;
    }
    .ap-casino-strip {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 6px;
    }
    .ap-casino-mini {
      padding: 7px 6px;
      border-radius: 10px;
      border: 1px solid rgba(255, 191, 0, 0.25);
      background: rgba(255, 191, 0, 0.08);
      color: ${t.textPrimary};
      font-family: inherit;
      font-size: 10.5px;
      font-weight: 700;
      cursor: pointer;
      text-align: center;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      transition: background 0.14s ease, border-color 0.14s ease;
    }
    .ap-casino-mini:hover {
      background: rgba(255, 191, 0, 0.2);
      border-color: rgba(255, 191, 0, 0.55);
    }
    .ap-casino-mini--derby {
      grid-column: span 3;
      background: linear-gradient(135deg, rgba(255, 191, 0, 0.2), rgba(52, 199, 89, 0.14));
      border-color: rgba(255, 191, 0, 0.48);
      color: #ffe8a3;
    }
    .ap-sprint-row {
      padding: 8px 10px;
      border-radius: 11px;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.1);
      display: flex;
      flex-direction: column;
      gap: 5px;
    }
    .ap-sprint-meta {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      font-size: 10.5px;
      color: ${t.textMuted};
    }
    .ap-bank-hero {
      padding: 14px;
      border-radius: 16px;
      background: linear-gradient(145deg, rgba(2, 40, 81, 0.85), rgba(16, 185, 129, 0.18));
      border: 1px solid rgba(52, 211, 153, 0.42);
      box-shadow: 0 10px 26px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.12);
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .ap-bank-balances {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }
    .ap-bank-bal-box {
      padding: 8px 10px;
      border-radius: 11px;
      background: rgba(0, 0, 0, 0.24);
      border: 1px solid rgba(255, 255, 255, 0.1);
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .ap-bank-bal-label {
      font-size: 10px;
      font-weight: 600;
      color: ${t.textMuted};
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }
    .ap-bank-bal-val {
      font-size: 18px;
      font-weight: 800;
      font-variant-numeric: tabular-nums;
      color: #a7f3d0;
    }
    .ap-bank-bal-val--pocket {
      color: ${t.accentGoldCss};
    }
    .ap-bank-status {
      padding: 9px 11px;
      border-radius: 12px;
      background: rgba(255, 191, 0, 0.12);
      border: 1px solid rgba(255, 191, 0, 0.35);
      color: #fde68a;
      font-size: 11px;
      font-weight: 700;
      line-height: 1.35;
    }
    .ap-bank-status.is-atm {
      background: rgba(16, 185, 129, 0.16);
      border-color: rgba(52, 211, 153, 0.5);
      color: #a7f3d0;
    }
    .ap-bank-chips {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 5px;
    }
    .ap-bank-chip {
      border: 1px solid rgba(255, 255, 255, 0.16);
      background: rgba(255, 255, 255, 0.07);
      color: ${t.textPrimary};
      font-family: inherit;
      font-size: 11.5px;
      font-weight: 700;
      padding: 7px 3px;
      border-radius: 10px;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 1px;
      transition: background 0.14s ease, border-color 0.14s ease, transform 0.1s ease;
    }
    .ap-bank-chip:hover {
      background: rgba(255, 191, 0, 0.2);
      border-color: rgba(255, 191, 0, 0.5);
    }
    .ap-bank-chip:active { transform: scale(0.96); }
    .ap-bank-chip--wd:hover {
      background: rgba(52, 211, 153, 0.18);
      border-color: rgba(52, 211, 153, 0.5);
    }
    .ap-bank-chip-fee {
      font-size: 9px;
      font-weight: 600;
      color: ${t.textMuted};
      white-space: nowrap;
    }
    .ap-bank-input-row {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .ap-bank-input {
      flex: 1;
      min-width: 0;
      padding: 8px 10px;
      border-radius: 10px;
      border: 1px solid rgba(255, 255, 255, 0.18);
      background: rgba(0, 0, 0, 0.28);
      color: ${t.textPrimary};
      font-family: inherit;
      font-size: 12.5px;
      font-weight: 600;
      outline: none;
    }
    .ap-bank-input:focus {
      border-color: rgba(255, 191, 0, 0.6);
    }
    .ap-atm-row.is-near {
      border-color: rgba(52, 211, 153, 0.55);
      background: rgba(16, 185, 129, 0.12);
    }
    .ap-atm-row.is-pinned {
      border-color: rgba(90, 200, 250, 0.55);
      background: rgba(90, 200, 250, 0.12);
    }
    .ap-bank-ledger {
      display: flex;
      flex-direction: column;
      gap: 5px;
    }
    .ap-bank-ledger-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 7px 10px;
      border-radius: 10px;
      background: rgba(255, 255, 255, 0.045);
      border: 1px solid rgba(255, 255, 255, 0.08);
      font-size: 11.5px;
    }
    .ap-bank-ledger-amt {
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      color: #6ee7b7;
      flex-shrink: 0;
    }
    .ap-bank-ledger-amt.is-out {
      color: #fca5a5;
    }
  `;
  document.head.appendChild(style);
}

/** @param {{ bus?: typeof DavisBus, audio?: ReturnType<typeof import('./audio.js').createAudio>, onJumpTo2AM?: () => void, getCanvas?: (() => HTMLCanvasElement | null) | null }} [opts] */
export function createPhone({ bus = DavisBus, audio, onJumpTo2AM, getCanvas = null } = {}) {
  injectStyles();

  const initialUnlocked = loadUnlockedAchievements();
  const initialCourses = Array.isArray(SPRINT_COURSES) ? [...SPRINT_COURSES] : Object.values(SPRINT_COURSES || {});
  const initialUsername = loadUsername();
  const initialIsAdmin = isAdminUsername(initialUsername);

  const state = {
    open: false,
    tab: 'slots',
    wallet: { aggieBucks: 20, freeSpins: 0, unbankedLoot: 0 },
    bank: {
      balance: 0,
      totalInterestEarned: 0,
      apyRate: 0.025,
      nearAtm: false,
      nearestAtmId: 'ATM_MU_PLAZA',
      nearestAtmName: 'Memorial Union Quad Plaza ATM',
      nearestAtmDist: 0,
      ledger: /** @type {Array<Record<string, any>>} */ ([]),
    },
    bankCustomAmount: '',
    tools: new Set(['BRICK']),
    jackpotPot: 25000,
    nitro: { active: false, secondsLeft: 0 },
    methane: { active: false, secondsLeft: 0 },
    rank: { rank: 0, name: 'Freshman', xp: 0, nextXp: 500, lootMultiplier: 1 },
    missions: { day: '', list: [] },
    player: { x: 0, z: 0, yaw: 0 },
    net: { peers: [], peerCount: 0, roomId: 'aggie-sim-davis-lobby-1', localName: initialUsername, status: 'solo' },
    profile: { username: initialUsername, isAdmin: initialIsAdmin },
    profileInput: initialUsername,
    muted: Boolean(audio?.isMuted?.() ?? false),
    navPrefs: (() => {
      try {
        const raw = globalThis.localStorage?.getItem('davisSim.navHud.v1');
        if (raw) {
          const parsed = JSON.parse(raw);
          return {
            showWaypoints: typeof parsed?.showWaypoints === 'boolean' ? parsed.showWaypoints : true,
            showArrow: typeof parsed?.showArrow === 'boolean' ? parsed.showArrow : true,
          };
        }
      } catch { /* ignore storage errors */ }
      return { showWaypoints: true, showArrow: true };
    })(),
    heatStars: 0,
    gpsPin: /** @type {{ id: string, name: string, x: number, z: number } | null} */ (null),
    radio: { playing: false, mode: 'AUTO', trackName: 'KDVS 90.3 FM', isLiveStream: false, streamStatus: '' },
    stuntStats: { tokens: 0, cows: 0, points: 0 },
    garage: {
      ownedBikes: /** @type {Set<string>} */ (new Set(['RUSTY_SINGLE'])),
      equippedBike: 'RUSTY_SINGLE',
      ownedCosmetics: {
        bike: /** @type {Set<string>} */ (new Set(CUSTOM_COLORS.bike.filter((c) => c.cost === 0).map((c) => c.id))),
        hoodie: /** @type {Set<string>} */ (new Set(CUSTOM_COLORS.hoodie.filter((c) => c.cost === 0).map((c) => c.id))),
        accessories: /** @type {Set<string>} */ (new Set(CUSTOM_COLORS.accessories.filter((a) => a.cost === 0).map((a) => a.id))),
        underglow: /** @type {Set<string>} */ (new Set(TROPHY_COSMETICS.underglow.filter((u) => (Number(u.requiredTrophies) || 0) === 0).map((u) => u.id))),
      },
      bikeColor: 'rust',
      hoodieColor: 'navy',
      accessory: 'none',
      underglowColor: TROPHY_COSMETICS.underglow[0]?.id || 'cyan',
    },
    lore: {
      unlockedIds: /** @type {Set<string>} */ (new Set()),
      count: 0,
      total: LORE_ENTRIES.length,
    },
    achievements: {
      unlockedIds: initialUnlocked,
      filter: /** @type {'all' | 'unlocked' | 'todo'} */ ('all'),
      eggheadsVisitedMask: 0,
      eggheadSealsMask: 0,
      buildingsInteracted: 0,
      buildingsTotal: 65,
    },
    career: {
      stats: {
        totalCashCracked: 0,
        bestStuntCombo: 0,
        totalCowsTipped: 0,
        bikesChopped: 0,
        eggheadBossesDefeated: 0,
        fiveStarEscapes: 0,
        sprintsCompleted: 0,
        derbiesWon: 0,
      },
      perks: computeTrophyPerks(initialUnlocked.size),
      dailySpinsClaimable: false,
      lastDailySpinDay: '',
    },
    sprints: {
      courses: /** @type {any[]} */ (initialCourses),
      personalBests: /** @type {Record<string, { timeMs: number, medal?: string }>} */ ({}),
      lobbyRecords: /** @type {Record<string, { timeMs: number, by?: string, medal?: string }>} */ ({}),
      activeSprint: /** @type {Record<string, any> | null} */ (null),
      activeEvent: /** @type {Record<string, any> | null} */ (null),
    },
    landmarksExplorer: {
      catalog: /** @type {Array<{ id: string, num: number, code: string, name: string, district: string, x: number, z: number, warpX: number, warpZ: number, prompt: string }>} */ ([]),
      interactedIds: /** @type {Set<string>} */ (new Set()),
      filter: /** @type {'todo' | 'visited' | 'all'} */ ('todo'),
    },
  };

  const root = document.createElement('aside');
  root.className = 'aggie-phone';
  root.setAttribute('aria-label', 'AggiePhone');
  root.innerHTML = `
    <div class="ap-header">
      <div class="ap-top-row">
        <div class="ap-brand">
          <span>📱 AggiePhone</span>
          <span class="ap-brand-badge">N</span>
        </div>
        <button type="button" class="ap-close" data-ap-close aria-label="Close AggiePhone">✕</button>
      </div>
      <div class="ap-wallet-strip" data-ap-wallet></div>
    </div>
    <div class="ap-tabs" role="tablist">
      <button type="button" class="ap-tab is-active" data-ap-tab="slots" role="tab"><span class="ap-tab-ic">🎰</span><span>Casino</span></button>
      <button type="button" class="ap-tab" data-ap-tab="reels" role="tab"><span class="ap-tab-ic">🎬</span><span>Reels</span></button>
      <button type="button" class="ap-tab" data-ap-tab="bank" role="tab"><span class="ap-tab-ic">🏦</span><span>Bank</span></button>
      <button type="button" class="ap-tab" data-ap-tab="garage" role="tab"><span class="ap-tab-ic">🚲</span><span>Garage</span></button>
      <button type="button" class="ap-tab" data-ap-tab="shop" role="tab"><span class="ap-tab-ic">🛠️</span><span>Shop</span></button>
      <button type="button" class="ap-tab" data-ap-tab="achievements" role="tab"><span class="ap-tab-ic">🏆</span><span>Awards</span></button>
      <button type="button" class="ap-tab" data-ap-tab="lore" role="tab"><span class="ap-tab-ic">📜</span><span>Lore</span></button>
      <button type="button" class="ap-tab" data-ap-tab="boosts" role="tab"><span class="ap-tab-ic">⚡</span><span>Boosts</span></button>
      <button type="button" class="ap-tab" data-ap-tab="davis" role="tab"><span class="ap-tab-ic">🗺️</span><span>Davis</span></button>
    </div>
    <div class="ap-body" data-ap-body></div>
  `;
  document.body.appendChild(root);

  const walletEl = /** @type {HTMLElement} */ (root.querySelector('[data-ap-wallet]'));
  const bodyEl = /** @type {HTMLElement} */ (root.querySelector('[data-ap-body]'));
  const tabBtns = /** @type {HTMLElement[]} */ ([...root.querySelectorAll('[data-ap-tab]')]);

  const reels = createReelsController({
    bus,
    audio,
    getCanvas,
    onClosePhone: () => close(),
    onFilmingChange: (filming) => root.classList.toggle('is-filming-reel', Boolean(filming)),
  });

  function playClick() {
    try { audio?.play?.('click'); } catch { /* ignore */ }
  }

  function renderWalletStrip() {
    const pills = [
      `<span class="ap-pill ap-pill--gold">💵 ${fmtMoney(state.wallet.aggieBucks)}</span>`,
      `<span class="ap-pill ap-pill--bank">🏦 ${fmtMoney(state.bank.balance)}</span>`,
    ];
    if (state.wallet.freeSpins > 0) {
      pills.push(`<span class="ap-pill ap-pill--gold">🎟️ ${state.wallet.freeSpins} Free Spins</span>`);
    }
    if (state.wallet.unbankedLoot > 0) {
      pills.push(`<span class="ap-pill">💼 Hot Loot: ${fmtMoney(state.wallet.unbankedLoot)}</span>`);
    }
    if (state.nitro.active && state.nitro.secondsLeft > 0) {
      pills.push(`<span class="ap-pill ap-pill--nitro">⚡ Nitro ${fmtClock(state.nitro.secondsLeft)}</span>`);
    }
    if (state.methane.active && state.methane.secondsLeft > 0) {
      pills.push(`<span class="ap-pill ap-pill--methane">🐄🔥 Methane ${fmtClock(state.methane.secondsLeft)}</span>`);
    }
    walletEl.innerHTML = pills.join('');
  }

  function renderSlotsTab() {
    const crazy = SLOT_CABINETS.CRAZY_HOT_777;
    const cow = SLOT_CABINETS.COW_JACKPOT;
    const isHot = state.heatStars > 0;
    const doorPinned = Boolean(state.gpsPin && state.gpsPin.id === 'SILO_SPEAKEASY_DOOR');
    bodyEl.innerHTML = `
      <div class="ap-card" style="gap:6px;border-color:rgba(255,191,0,0.42);background:rgba(255,191,0,0.08);">
        <div class="ap-card-head">
          <span class="ap-card-title">🕵️ Secret Silo Speakeasy Door</span>
          <span class="ap-pill ap-pill--gold">Sub-Basement</span>
        </div>
        <div class="ap-card-sub">Find the hidden back-alley door behind The Silo's southwest barn wing to enter the underground 3D casino!</div>
        <div class="ap-lm-right" style="justify-content:flex-end;">
          <button type="button" class="ap-lm-btn ap-lm-btn--pin${doorPinned ? ' is-pinned' : ''}" data-ap-speakeasy-pin>📍 Pin Back Alley</button>
          <button type="button" class="ap-lm-btn ap-lm-btn--warp${isHot ? ' is-hot' : ''}" data-ap-speakeasy-warp>${isHot ? 'Heat!' : '⚡ Warp Outside Door'}</button>
        </div>
      </div>

      <div class="ap-section-label">Table &amp; Arcade Games</div>
      <div class="ap-row-2">
        <button type="button" class="ap-card ap-card--click" data-ap-slot="BLACKJACK">
          <div class="ap-card-head">
            <span class="ap-card-title">🃏 Aggie 21</span>
            <span class="ap-pill ap-pill--gold">3:2</span>
          </div>
          <div class="ap-card-sub">Blackjack · Split, Double &amp; Surrender</div>
        </button>
        <button type="button" class="ap-card ap-card--click" data-ap-slot="POKER">
          <div class="ap-card-head">
            <span class="ap-card-title">♠️ Silo Poker</span>
            <span class="ap-pill ap-pill--gold">250x</span>
          </div>
          <div class="ap-card-sub">Texas Hold'em &amp; 5-Card Draw</div>
        </button>
      </div>
      <div class="ap-row-2">
        <button type="button" class="ap-card ap-card--click" data-ap-slot="ROULETTE">
          <div class="ap-card-head">
            <span class="ap-card-title">🎡 Roulette</span>
            <span class="ap-pill ap-pill--gold">35:1</span>
          </div>
          <div class="ap-card-sub">European Single-Zero Wheel</div>
        </button>
        <button type="button" class="ap-card ap-card--click" data-ap-slot="DICE">
          <div class="ap-card-head">
            <span class="ap-card-title">🎲 Cowbell Dice</span>
            <span class="ap-pill ap-pill--gold">32x</span>
          </div>
          <div class="ap-card-sub">High-Low, Field &amp; Hardways</div>
        </button>
      </div>
      <div class="ap-row-2">
        <button type="button" class="ap-card ap-card--click" data-ap-slot="CRASH">
          <div class="ap-card-head">
            <span class="ap-card-title">🚀 Methane Crash</span>
            <span class="ap-pill ap-pill--gold">100×</span>
          </div>
          <div class="ap-card-sub">Cash out before the Cow Rocket pops!</div>
        </button>
        <button type="button" class="ap-card ap-card--click" data-ap-casino-open="DERBY">
          <div class="ap-card-head">
            <span class="ap-card-title">🏇 Cow &amp; Dachshund Derby</span>
            <span class="ap-pill ap-pill--gold">Exacta</span>
          </div>
          <div class="ap-card-sub">Bet Win &amp; Exacta on Davis racers!</div>
        </button>
      </div>
      <button type="button" class="ap-card ap-card--click" data-ap-casino-open="PLINKO" style="border-color:rgba(255,191,0,0.42);background:linear-gradient(135deg,rgba(255,191,0,0.12),rgba(236,72,153,0.1));">
        <div class="ap-card-head">
          <span class="ap-card-title">🐴 Horse Plinko</span>
          <span class="ap-pill ap-pill--gold">1,000×</span>
        </div>
        <div class="ap-card-sub">Drop Gunrock Mustangs down 8/12/16 pyramid pegs!</div>
      </button>

      <div class="ap-section-label">Silo Sub-Basement Slot Cabinets</div>
      <button type="button" class="ap-card ap-card--click" data-ap-slot="${crazy.id}">
        <div class="ap-card-head">
          <span class="ap-card-title">🌶️ ${escHtml(crazy.title)}</span>
          <span class="ap-pill ap-pill--gold">3-Reel</span>
        </div>
        <div class="ap-card-sub">Fast dopamine spins + 3x 🧾 triggers the 30s Register Smash Bonus!</div>
        <div class="ap-card-head" style="margin-top:2px;">
          <span class="ap-card-sub">Bet ${fmtMoney(crazy.minBet)}–${fmtMoney(crazy.maxBet)} · Top 77x</span>
          <span style="color:#ffbf00;font-weight:700;font-size:12px;">Play →</span>
        </div>
      </button>

      <button type="button" class="ap-card ap-card--click" data-ap-slot="${cow.id}">
        <div class="ap-card-head">
          <span class="ap-card-title">🐄 ${escHtml(cow.title)}</span>
          <span class="ap-pill ap-pill--gold">5-Reel</span>
        </div>
        <div class="ap-card-sub">Shared live P2P lobby pot! Hit 5x Golden Cow to win it all.</div>
        <div class="ap-jackpot-live">
          <span>LIVE PROGRESSIVE POT</span>
          <span class="ap-jackpot-val" data-ap-jackpot>${fmtMoney(state.jackpotPot)}</span>
        </div>
        <div class="ap-card-head">
          <span class="ap-card-sub">Bet ${fmtMoney(cow.minBet)}–${fmtMoney(cow.maxBet)}</span>
          <span style="color:#ffbf00;font-weight:700;font-size:12px;">Play →</span>
        </div>
      </button>

      ${state.wallet.freeSpins > 0 ? `
        <div class="ap-card" style="border-color:rgba(255,191,0,0.4);background:rgba(255,191,0,0.09);">
          <div class="ap-card-title">🎟️ ${state.wallet.freeSpins} High-Multiplier Free Spins Ready</div>
          <div class="ap-card-sub">Free Spins play at 5x min bet with 2x payout boost!</div>
        </div>
      ` : ''}
    `;
  }

  function renderShopTab() {
    const items = Object.values(HEIST_TOOLS).map((tool) => {
      const owned = state.tools.has(tool.id);
      const canAfford = state.wallet.aggieBucks >= tool.cost;
      const desc = TOOL_DESCRIPTIONS[tool.id] || 'Slapstick Davis heist gear.';
      return `
        <div class="ap-card">
          <div class="ap-card-head">
            <span class="ap-card-title">${escHtml(tool.name)}</span>
            ${owned
              ? `<span class="ap-owned">✓ Owned</span>`
              : `<button type="button" class="ap-btn ap-btn--gold ap-btn--sm" data-ap-buy="${escHtml(tool.id)}" ${canAfford ? '' : 'title="Need more AggieBucks"'}>Buy ${fmtMoney(tool.cost)}</button>`
            }
          </div>
          <div class="ap-card-sub">${escHtml(desc)}</div>
        </div>
      `;
    }).join('');
    bodyEl.innerHTML = `
      <div class="ap-section-label">Slapstick Heist Gear (Zero Firearms)</div>
      ${items}
    `;
  }

  function renderGarageTab() {
    const g = state.garage;
    const bikes = Object.values(BIKE_CATALOG);

    const bikeCards = bikes.map((bike) => {
      const owned = g.ownedBikes.has(bike.id);
      const equipped = g.equippedBike === bike.id;
      const speedPct = statPct(bike.speed, 56);
      const accelPct = statPct(bike.accel, 54);
      const driftPct = statPct(bike.drift, 1.45);
      const stuntPct = statPct(bike.stuntPop, 1.45);

      let actionHtml = '';
      if (equipped) {
        actionHtml = '<span class="ap-owned">✓ Equipped</span>';
      } else if (owned) {
        actionHtml = `<button type="button" class="ap-btn ap-btn--ghost ap-btn--sm" data-ap-equip-bike="${escHtml(bike.id)}">Equip</button>`;
      } else {
        const canAfford = state.wallet.aggieBucks >= bike.cost;
        actionHtml = `<button type="button" class="ap-btn ap-btn--gold ap-btn--sm" data-ap-buy-bike="${escHtml(bike.id)}" ${canAfford ? '' : 'title="Need more AggieBucks"'}>Buy ${fmtMoney(bike.cost)}</button>`;
      }

      return `
        <div class="ap-card ap-bike-card${equipped ? ' is-equipped' : ''}">
          <div class="ap-card-head">
            <span class="ap-card-title">🚲 ${escHtml(bike.name)}</span>
            ${actionHtml}
          </div>
          ${bike.negatesRegisterSlowdown ? '<span class="ap-bike-perk">⚡ No Register Slowdown</span>' : ''}
          <div class="ap-card-sub">${escHtml(bike.desc)}</div>
          <div class="ap-stat-grid">
            <div class="ap-stat-row">
              <div class="ap-stat-meta"><span>Speed</span><span>${speedPct}%</span></div>
              <div class="ap-stat-track"><div class="ap-stat-fill" style="width:${speedPct}%"></div></div>
            </div>
            <div class="ap-stat-row">
              <div class="ap-stat-meta"><span>Accel</span><span>${accelPct}%</span></div>
              <div class="ap-stat-track"><div class="ap-stat-fill ap-stat-fill--cyan" style="width:${accelPct}%"></div></div>
            </div>
            <div class="ap-stat-row">
              <div class="ap-stat-meta"><span>Drift</span><span>${driftPct}%</span></div>
              <div class="ap-stat-track"><div class="ap-stat-fill ap-stat-fill--green" style="width:${driftPct}%"></div></div>
            </div>
            <div class="ap-stat-row">
              <div class="ap-stat-meta"><span>Stunt Pop</span><span>${stuntPct}%</span></div>
              <div class="ap-stat-track"><div class="ap-stat-fill ap-stat-fill--purple" style="width:${stuntPct}%"></div></div>
            </div>
          </div>
        </div>
      `;
    }).join('');

    const bikeSwatches = CUSTOM_COLORS.bike.map((c) => {
      const owned = g.ownedCosmetics.bike.has(c.id);
      const active = g.bikeColor === c.id;
      const isCow = c.id === 'cow';
      return `
        <button
          type="button"
          class="ap-swatch${active ? ' is-active' : ''}"
          data-ap-bike-color="${escHtml(c.id)}"
          title="${escHtml(c.name)}${owned ? ' (Owned)' : ` (${fmtMoney(c.cost)})`}"
        >
          <span class="ap-swatch-dot${isCow ? ' ap-swatch-dot--cow' : ''}" style="background:${escHtml(c.css)}"></span>
          <span>${isCow ? '🐄 ' : ''}${escHtml(c.name)}</span>
          ${!owned && c.cost > 0 ? `<span class="ap-swatch-cost">${fmtMoney(c.cost)}</span>` : ''}
        </button>
      `;
    }).join('');

    const hoodieSwatches = CUSTOM_COLORS.hoodie.map((c) => {
      const owned = g.ownedCosmetics.hoodie.has(c.id);
      const active = g.hoodieColor === c.id;
      return `
        <button
          type="button"
          class="ap-swatch${active ? ' is-active' : ''}"
          data-ap-hoodie-color="${escHtml(c.id)}"
          title="${escHtml(c.name)}${owned ? ' (Owned)' : ` (${fmtMoney(c.cost)})`}"
        >
          <span class="ap-swatch-dot" style="background:${escHtml(c.css)}"></span>
          <span>${escHtml(c.name)}</span>
          ${!owned && c.cost > 0 ? `<span class="ap-swatch-cost">${fmtMoney(c.cost)}</span>` : ''}
        </button>
      `;
    }).join('');

    const accessoryPills = CUSTOM_COLORS.accessories.map((a) => {
      const owned = g.ownedCosmetics.accessories.has(a.id);
      const active = g.accessory === a.id;
      return `
        <button
          type="button"
          class="ap-acc-pill${active ? ' is-active' : ''}"
          data-ap-accessory="${escHtml(a.id)}"
          title="${escHtml(a.name)}${owned ? ' (Owned)' : ` (${fmtMoney(a.cost)})`}"
        >
          <span>${active ? '✓ ' : ''}${escHtml(a.name)}</span>
          ${!owned && a.cost > 0 ? `<span class="ap-swatch-cost">${fmtMoney(a.cost)}</span>` : ''}
        </button>
      `;
    }).join('');

    const trophyCount = Math.max(state.achievements.unlockedIds.size, state.career.perks.trophyCount);

    const trophyBikeSwatches = TROPHY_COSMETICS.bike.map((c) => {
      const req = Number(c.requiredTrophies) || 0;
      const unlocked = trophyCount >= req || g.ownedCosmetics.bike.has(c.id);
      const active = g.bikeColor === c.id;
      return `
        <button
          type="button"
          class="ap-swatch${active ? ' is-active' : ''}${unlocked ? '' : ' is-locked'}"
          data-ap-trophy-bike="${escHtml(c.id)}"
          title="${escHtml(c.name)}${unlocked ? ' (Unlocked Trophy Paint)' : ` (Requires ${req} 🏆)`}"
        >
          <span class="ap-swatch-dot" style="background:${escHtml(c.css)}"></span>
          <span>${escHtml(c.name)}</span>
          ${!unlocked ? `<span class="ap-swatch-cost">🔒 ${req}🏆</span>` : ''}
        </button>
      `;
    }).join('');

    const underglowSwatches = TROPHY_COSMETICS.underglow.map((u) => {
      const req = Number(u.requiredTrophies) || 0;
      const unlocked = trophyCount >= req || g.ownedCosmetics.underglow.has(u.id);
      const active = g.underglowColor === u.id;
      return `
        <button
          type="button"
          class="ap-swatch${active ? ' is-active' : ''}${unlocked ? '' : ' is-locked'}"
          data-ap-underglow="${escHtml(u.id)}"
          title="${escHtml(u.name)}${unlocked ? ' (Unlocked Underglow)' : ` (Requires ${req} 🏆)`}"
        >
          <span class="ap-swatch-dot" style="background:${escHtml(u.css)}"></span>
          <span>${escHtml(u.name)}</span>
          ${!unlocked ? `<span class="ap-swatch-cost">🔒 ${req}🏆</span>` : ''}
        </button>
      `;
    }).join('');

    bodyEl.innerHTML = `
      <div class="ap-section-label">Davis Bike Fleet (${g.ownedBikes.size}/${bikes.length} Owned)</div>
      ${bikeCards}

      <div class="ap-section-label" style="margin-top:4px;">Customization Studio</div>
      <div class="ap-card" style="gap:10px;">
        <div>
          <div class="ap-card-sub" style="margin-bottom:6px;font-weight:700;color:#fff;">🎨 Bike Paint</div>
          <div class="ap-swatch-row">${bikeSwatches}</div>
        </div>
        <div>
          <div class="ap-card-sub" style="margin-bottom:6px;font-weight:700;color:#fff;">🧥 Hoodie Color</div>
          <div class="ap-swatch-row">${hoodieSwatches}</div>
        </div>
        <div>
          <div class="ap-card-sub" style="margin-bottom:6px;font-weight:700;color:#fff;">✨ Bike Accessories</div>
          <div class="ap-acc-row">${accessoryPills}</div>
        </div>
      </div>

      <div class="ap-section-label" style="margin-top:4px;">🏆 Trophy Vault Exclusives (${trophyCount} / 22 🏆)</div>
      <div class="ap-card" style="gap:10px;border-color:rgba(255,191,0,0.34);background:rgba(255,191,0,0.06);">
        <div>
          <div class="ap-card-sub" style="margin-bottom:6px;font-weight:700;color:#fff;">🏅 Trophy Bike Paints</div>
          <div class="ap-swatch-row">${trophyBikeSwatches}</div>
        </div>
        <div>
          <div class="ap-card-sub" style="margin-bottom:6px;font-weight:700;color:#fff;">🌈 Underglow Colors</div>
          <div class="ap-swatch-row">${underglowSwatches}</div>
        </div>
      </div>
    `;
  }

  function renderLoreTab() {
    const px = state.player.x;
    const pz = state.player.z;
    const total = LORE_ENTRIES.length;
    const count = state.lore.unlockedIds.size;
    const progPct = total > 0 ? Math.round((count / total) * 100) : 0;
    const isHot = state.heatStars > 0;

    const cards = LORE_ENTRIES.map((entry) => {
      const unlocked = state.lore.unlockedIds.has(entry.id);
      const dist = Math.round(Math.hypot(entry.x - px, entry.z - pz));
      const isPinned = state.gpsPin && state.gpsPin.id === entry.id;

      if (unlocked) {
        return `
          <div class="ap-card ap-lore-card is-unlocked">
            <div class="ap-card-head">
              <span class="ap-card-title">📜 ${escHtml(entry.title)}</span>
              <span class="ap-owned">✓ Found</span>
            </div>
            <div class="ap-card-sub">📍 ${escHtml(entry.location)}</div>
            <div class="ap-lore-text">${escHtml(entry.text)}</div>
          </div>
        `;
      }

      return `
        <div class="ap-card ap-lore-card">
          <div class="ap-card-head">
            <span class="ap-card-title">🔒 Undiscovered Plaque</span>
            <span class="ap-pill ap-pill--gold">+${fmtMoney(entry.reward)}</span>
          </div>
          <div class="ap-card-sub">Hint: ${escHtml(entry.location)} · <strong style="color:#ffbf00;">${dist}m</strong></div>
          <div class="ap-lm-right" style="margin-top:2px;">
            <button type="button" class="ap-lm-btn ap-lm-btn--pin${isPinned ? ' is-pinned' : ''}" data-ap-lore-pin="${escHtml(entry.id)}" title="Pin GPS to ${escHtml(entry.location)}">📍 Pin</button>
            <button type="button" class="ap-lm-btn ap-lm-btn--warp${isHot ? ' is-hot' : ''}" data-ap-lore-warp="${escHtml(entry.id)}" title="${isHot ? 'Clear wanted stars (0★) to Warp' : `Warp near ${escHtml(entry.location)}`}">${isHot ? 'Heat!' : '⚡ Warp'}</button>
          </div>
        </div>
      `;
    }).join('');

    bodyEl.innerHTML = `
      <div class="ap-card" style="gap:6px;">
        <div class="ap-card-head">
          <span class="ap-card-title">📜 UC Davis Lore Codex</span>
          <span class="ap-pill ap-pill--gold">${count} / ${total} Discovered</span>
        </div>
        <div class="ap-card-sub">Ride near glowing campus plaques to unlock Davis legends &amp; earn +$50 each!</div>
        <div class="ap-rank-bar-track">
          <div class="ap-lore-bar-fill" style="width:${progPct}%"></div>
        </div>
      </div>
      ${cards}
    `;
  }

  /** @param {import('./achievements.js').AchievementDef} def */
  function getAchievementProgress(def) {
    if (!def.progressKind || !def.goal) return null;
    let cur = 0;
    if (def.progressKind === 'eggheadsVisited') cur = countDefeatedSeals(state.achievements.eggheadsVisitedMask);
    else if (def.progressKind === 'eggheadSeals') cur = countDefeatedSeals(state.achievements.eggheadSealsMask);
    else if (def.progressKind === 'lore') cur = state.lore.unlockedIds.size;
    else if (def.progressKind === 'buildings') cur = state.achievements.buildingsInteracted;
    else if (def.progressKind === 'xp') cur = Math.round(Number(state.rank.xp) || 0);
    return { cur: Math.min(def.goal, cur), goal: def.goal };
  }

  function renderAchievementsTab() {
    const aState = state.achievements;
    const total = ACHIEVEMENT_CATALOG.length;
    const unlockedCount = ACHIEVEMENT_CATALOG.filter((a) => aState.unlockedIds.has(a.id)).length;
    const pct = total > 0 ? Math.round((unlockedCount / total) * 100) : 0;
    const stats = state.career.stats;
    const perks = state.career.perks.trophyCount === unlockedCount
      ? state.career.perks
      : computeTrophyPerks(unlockedCount);
    const holdPct = Math.round((1 - perks.holdDurationMult) * 100);
    const perkTierPills = TROPHY_MILESTONES.map((m) => {
      const done = unlockedCount >= m.trophies;
      return `<div class="ap-perk-tier${done ? ' is-unlocked' : ''}" title="${escHtml(`${m.title}: ${m.perkSummary}`)}">${m.badge} ${m.trophies}🏆</div>`;
    }).join('');
    const dailySpinsHtml = perks.dailyFreeSpins > 0
      ? (state.career.dailySpinsClaimable
        ? `<button type="button" class="ap-btn ap-btn--gold" data-ap-claim-daily-spins>🎁 Claim +${perks.dailyFreeSpins} Daily VIP Spins</button>`
        : `<span class="ap-owned" style="align-self:flex-start;">✓ VIP Spins Claimed Today</span>`)
      : '';

    const filterBtn = (key, label) => `
      <button
        type="button"
        class="ap-ach-filter${aState.filter === key ? ' is-active' : ''}"
        data-ap-ach-filter="${key}"
      >${label}</button>
    `;

    const sectionsHtml = ACHIEVEMENT_CATEGORIES.map((cat) => {
      const items = ACHIEVEMENT_CATALOG.filter((a) => {
        if (a.category !== cat.id) return false;
        const done = aState.unlockedIds.has(a.id);
        if (aState.filter === 'unlocked') return done;
        if (aState.filter === 'todo') return !done;
        return true;
      });
      if (items.length === 0) return '';

      const cards = items.map((a) => {
        const unlocked = aState.unlockedIds.has(a.id);
        const prog = getAchievementProgress(a);
        const progPct = prog ? Math.round((prog.cur / prog.goal) * 100) : 0;
        const progText = prog
          ? `${prog.cur.toLocaleString()} / ${prog.goal.toLocaleString()}`
          : '';
        const actionBtn = a.action
          ? `<button type="button" class="ap-lm-btn" data-ap-ach-action="${escHtml(a.action.kind)}"${a.action.pinId ? ` data-ap-ach-pin="${escHtml(a.action.pinId)}"` : ''}>🧭 ${escHtml(a.action.label)}</button>`
          : '';

        return `
          <div class="ap-card ap-ach-card${unlocked ? ' is-unlocked' : ''}">
            <div class="ap-card-head">
              <span class="ap-card-title">${a.icon} ${escHtml(a.name)}</span>
              <span class="ap-status-badge${unlocked ? ' is-unlocked' : ''}">${unlocked ? '✓ Unlocked' : 'Locked'}</span>
            </div>
            <div class="ap-card-sub">${escHtml(a.desc)}</div>
            ${(prog || actionBtn) ? `
              <div class="ap-card-head" style="margin-top:3px;gap:8px;">
                ${prog ? `
                  <div style="flex:1;display:flex;flex-direction:column;gap:3px;">
                    <div class="ap-card-sub" style="font-size:10.5px;color:#ffbf00;">${escHtml(progText)}</div>
                    <div class="ap-rank-bar-track" style="height:5px;">
                      <div class="ap-lore-bar-fill" style="width:${progPct}%"></div>
                    </div>
                  </div>
                ` : '<span></span>'}
                ${actionBtn}
              </div>
            ` : ''}
          </div>
        `;
      }).join('');

      return `
        <div class="ap-section-label">${cat.label}</div>
        ${cards}
      `;
    }).join('');

    bodyEl.innerHTML = `
      <div class="ap-card" style="gap:8px;">
        <div class="ap-card-head">
          <span class="ap-card-title">📋 Lifetime Career Dossier</span>
          <span class="ap-pill ap-pill--gold">${unlockedCount} / ${total} 🏆</span>
        </div>
        <div class="ap-dossier-grid">
          <div class="ap-dossier-cell">
            <span class="ap-dossier-label">💵 Cash Cracked</span>
            <span class="ap-dossier-val">${fmtMoney(stats.totalCashCracked)}</span>
          </div>
          <div class="ap-dossier-cell">
            <span class="ap-dossier-label">🔥 Best Stunt</span>
            <span class="ap-dossier-val">${Math.round(stats.bestStuntCombo).toLocaleString()} pts</span>
          </div>
          <div class="ap-dossier-cell">
            <span class="ap-dossier-label">🐄 Cows Tipped</span>
            <span class="ap-dossier-val">${stats.totalCowsTipped.toLocaleString()}</span>
          </div>
          <div class="ap-dossier-cell">
            <span class="ap-dossier-label">🔧 Bikes Chopped</span>
            <span class="ap-dossier-val">${stats.bikesChopped.toLocaleString()}</span>
          </div>
          <div class="ap-dossier-cell">
            <span class="ap-dossier-label">👁️ Egghead Bosses</span>
            <span class="ap-dossier-val">${stats.eggheadBossesDefeated.toLocaleString()}</span>
          </div>
          <div class="ap-dossier-cell">
            <span class="ap-dossier-label">🚨 5★ Escapes</span>
            <span class="ap-dossier-val">${stats.fiveStarEscapes.toLocaleString()}</span>
          </div>
          <div class="ap-dossier-cell">
            <span class="ap-dossier-label">🏁 Sprints Done</span>
            <span class="ap-dossier-val">${stats.sprintsCompleted.toLocaleString()}</span>
          </div>
          <div class="ap-dossier-cell">
            <span class="ap-dossier-label">🏇 Derbies Won</span>
            <span class="ap-dossier-val">${stats.derbiesWon.toLocaleString()}</span>
          </div>
        </div>
      </div>

      <div class="ap-card" style="gap:8px;border-color:rgba(255,191,0,0.36);background:rgba(255,191,0,0.07);">
        <div class="ap-card-head">
          <span class="ap-card-title">⚡ Trophy Milestone Perks</span>
          <span class="ap-pill ap-pill--gold">${perks.tierBadge} ${escHtml(perks.tierTitle)}</span>
        </div>
        <div class="ap-card-sub">
          Hold-E: <strong>${holdPct > 0 ? `-${holdPct}% time` : 'Standard'}</strong> ·
          Combo: <strong>+${perks.comboBonusSeconds.toFixed(1)}s</strong> ·
          VIP Spins: <strong>${perks.dailyFreeSpins}/day</strong>
        </div>
        <div class="ap-perk-tiers">${perkTierPills}</div>
        <div class="ap-card-sub" style="font-size:11px;">
          ${perks.nextMilestone
            ? `Next (${perks.nextMilestone.trophies} 🏆): ${escHtml(perks.nextMilestone.perkSummary)}`
            : '💎 Maximum Pantheon Legend perks active!'}
        </div>
        ${dailySpinsHtml}
      </div>

      <div class="ap-card" style="gap:7px;">
        <div class="ap-card-head">
          <span class="ap-card-title">🏆 Aggie Achievements</span>
          <span class="ap-pill ap-pill--gold">${unlockedCount} / ${total} Unlocked</span>
        </div>
        <div class="ap-card-sub">Every milestone, heist trophy, stunt record &amp; campus secret in Davis.</div>
        <div class="ap-rank-bar-track">
          <div class="ap-rank-bar-fill" style="width:${pct}%"></div>
        </div>
        <div class="ap-ach-filters">
          ${filterBtn('all', `All (${total})`)}
          ${filterBtn('unlocked', `Unlocked (${unlockedCount})`)}
          ${filterBtn('todo', `To Do (${total - unlockedCount})`)}
        </div>
      </div>
      ${sectionsHtml || '<div class="ap-card-sub" style="padding:10px;text-align:center;">No achievements match this filter yet!</div>'}
    `;
  }

  /** Pin GPS to the next unfound Egghead (or unbroken 2 AM seal, or Main Quad Omega arena). */
  function locateNextEgghead() {
    const px = state.player.x;
    const pz = state.player.z;
    const vMask = state.achievements.eggheadsVisitedMask;
    const sMask = state.achievements.eggheadSealsMask;

    let candidates = EGGHEAD_ORDER.map((id) => EGGHEAD_BY_ID[id]).filter((d) => (vMask & d.bit) === 0);
    if (candidates.length === 0) {
      candidates = EGGHEAD_ORDER.map((id) => EGGHEAD_BY_ID[id]).filter((d) => (sMask & d.bit) === 0);
    }

    const target = candidates.length > 0
      ? candidates.reduce((best, cur) => (
        Math.hypot(cur.x - px, cur.z - pz) < Math.hypot(best.x - px, best.z - pz) ? cur : best
      ))
      : EGGHEAD_BY_ID.FINAL_OMEGA;

    const pinId = target.isFinal ? 'final_egghead_raid' : `POI_EGGHEAD_${target.id}`;
    const pinLabel = target.isFinal ? 'Omega Egghead Raid (Main Quad)' : `Egghead: ${target.shortName}`;
    state.gpsPin = { id: pinId, name: pinLabel, x: target.x, z: target.z };
    bus.emit('gps:pin', { id: pinId, name: pinLabel, x: target.x, z: target.z });
    bus.emit('toast', {
      text: `🧭 GPS pinned: ${target.fullName} — ${target.locationLabel} (${Math.round(Math.hypot(target.x - px, target.z - pz))}m)`,
      tone: 'good',
    });
    return target;
  }

  function renderBoostsTab() {
    const nitroAd = AD_PLACEMENTS.REWARDED_NITRO_BIKE;
    const spinsAd = AD_PLACEMENTS.REWARDED_SLOT_SPINS;
    bodyEl.innerHTML = `
      <div class="ap-section-label">Rewarded Boosts & Reloads</div>
      ${state.nitro.active && state.nitro.secondsLeft > 0 ? `
        <div class="ap-card" style="border-color:rgba(52,199,89,0.45);background:rgba(52,199,89,0.12);">
          <div class="ap-card-title">⚡ Turbo Cargo E-Bike Active</div>
          <div class="ap-card-sub">1.35x getaway speed · ${fmtClock(state.nitro.secondsLeft)} remaining</div>
        </div>
      ` : ''}

      <div class="ap-card">
        <div class="ap-card-title">⚡ 5-Min Turbo Cargo E-Bike</div>
        <div class="ap-card-sub">Outrun TAPS & Davis PD at 1.35x max speed for 5 full minutes.</div>
        <button type="button" class="ap-btn ap-btn--gold" data-ap-ad="${escHtml(nitroAd.placementId)}">
          ${escHtml(nitroAd.ctaLabel)}
        </button>
      </div>

      <div class="ap-card">
        <div class="ap-card-title">🎰 High-Multiplier Spin Reload</div>
        <div class="ap-card-sub">Instant +5 Free Spins (2x payouts!) plus $150 AggieBucks.</div>
        <button type="button" class="ap-btn ap-btn--gold" data-ap-ad="${escHtml(spinsAd.placementId)}">
          ${escHtml(spinsAd.ctaLabel)}
        </button>
      </div>

      <div class="ap-section-label">Local Davis Sponsorships</div>
      <div class="ap-card">
        <div class="ap-card-title">📣 Live 3D Davis Billboards</div>
        <div class="ap-card-sub">Put your UC Davis club, boba shop, or apartment directly on Silo Circle or G St. Arch.</div>
        <button type="button" class="ap-btn ap-btn--ghost" data-ap-billboard="billboard_g_street_arch">
          Advertise Your Davis Club / Boba Shop
        </button>
      </div>
    `;
  }

  /** Pin GPS to the nearest unvisited landmark in the 65-building catalog (Davis corridor preferred first). */
  function locateNextLandmark() {
    const { catalog, interactedIds } = state.landmarksExplorer;
    if (!catalog.length) return null;
    const unvisited = catalog.filter((lm) => !interactedIds.has(lm.id));
    const pool = unvisited.length > 0 ? unvisited : catalog;
    const davisPool = pool.filter((lm) => Math.abs(lm.x) < 5000);
    const candidates = davisPool.length > 0 ? davisPool : pool;
    const px = state.player.x;
    const pz = state.player.z;
    const target = candidates.reduce((best, cur) => (
      Math.hypot(cur.x - px, cur.z - pz) < Math.hypot(best.x - px, best.z - pz) ? cur : best
    ));
    const pinId = `LANDMARK_${target.id}`;
    const pinName = `${target.code} ${target.name}`;
    state.gpsPin = { id: pinId, name: pinName, x: target.x, z: target.z };
    bus.emit('gps:pin', { id: pinId, name: pinName, x: target.x, z: target.z });
    const dist = Math.hypot(target.x - px, target.z - pz);
    bus.emit('toast', {
      text: `🏛️ GPS pinned: ${target.code} ${target.name} (${formatDistShort(dist)})`,
      tone: 'good',
    });
    return target;
  }

  function renderDavisTab() {
    const px = state.player.x;
    const pz = state.player.z;
    const pyaw = state.player.yaw;
    const prevBldgList = /** @type {HTMLElement | null} */ (bodyEl.querySelector('[data-ap-bldg-list]'));
    const prevBldgScroll = prevBldgList ? prevBldgList.scrollTop : 0;
    const prevProfileInput = /** @type {HTMLInputElement | null} */ (bodyEl.querySelector('[data-ap-username-input]'));
    const profileFocused = Boolean(prevProfileInput && document.activeElement === prevProfileInput);
    const profSelStart = profileFocused ? prevProfileInput?.selectionStart ?? null : null;
    const profSelEnd = profileFocused ? prevProfileInput?.selectionEnd ?? null : null;
    if (prevProfileInput && prevProfileInput.value !== state.profileInput) {
      state.profileInput = prevProfileInput.value;
    }

    const sortedLandmarks = LANDMARK_LIST
      .map((lm) => ({
        ...lm,
        dist: Math.hypot(lm.x - px, lm.z - pz),
        arrow: bearingArrow(px, pz, pyaw, lm.x, lm.z),
      }))
      .toSorted((a, b) => a.dist - b.dist);

    const cowLm = sortedLandmarks.find((lm) => lm.id === 'TERCERO_COWS');
    const isHot = state.heatStars > 0;
    const cowPinned = Boolean(cowLm && state.gpsPin && state.gpsPin.id === cowLm.id);
    const landmarkRows = sortedLandmarks.map((lm) => {
      const isPinned = state.gpsPin && state.gpsPin.id === lm.id;
      return `
        <div class="ap-landmark-row">
          <div class="ap-lm-left">
            <span class="ap-lm-arrow">${lm.arrow}</span>
            <div style="min-width:0;">
              <div class="ap-lm-name">${escHtml(lm.name)}</div>
              <div class="ap-lm-tag">${escHtml(lm.tag)} · <span class="ap-lm-dist">${Math.round(lm.dist)}m</span></div>
            </div>
          </div>
          <div class="ap-lm-right">
            <button type="button" class="ap-lm-btn ap-lm-btn--pin${isPinned ? ' is-pinned' : ''}" data-ap-pin="${escHtml(lm.id)}" title="Pin GPS to ${escHtml(lm.name)}">📍 Pin</button>
            <button type="button" class="ap-lm-btn ap-lm-btn--warp${isHot ? ' is-hot' : ''}" data-ap-warp="${escHtml(lm.id)}" title="${isHot ? 'Clear wanted stars (0★) to Warp' : `Fast-Travel to ${escHtml(lm.name)}`}">${isHot ? 'Heat!' : '⚡ Warp'}</button>
          </div>
        </div>
      `;
    }).join('');

    const vMask = state.achievements.eggheadsVisitedMask;
    const sMask = state.achievements.eggheadSealsMask;
    const visitedCount = countDefeatedSeals(vMask);
    const sealsCount = countDefeatedSeals(sMask);
    const eggheadRows = EGGHEAD_ORDER.map((id) => {
      const def = EGGHEAD_BY_ID[id];
      const found = (vMask & def.bit) !== 0;
      const sealed = (sMask & def.bit) !== 0;
      const dist = Math.round(Math.hypot(def.x - px, def.z - pz));
      const arrow = bearingArrow(px, pz, pyaw, def.x, def.z);
      const pinId = `POI_EGGHEAD_${def.id}`;
      const isPinned = state.gpsPin && (state.gpsPin.id === pinId || Math.hypot(state.gpsPin.x - def.x, state.gpsPin.z - def.z) < 3.5);
      const badge = sealed
        ? '🔥 Seal Broken'
        : (found ? '✓ Found' : 'Unvisited');
      return `
        <div class="ap-landmark-row ap-egghead-row${isPinned ? ' is-pinned' : ''}">
          <div class="ap-lm-left">
            <span class="ap-lm-arrow">${arrow}</span>
            <div style="min-width:0;">
              <div class="ap-lm-name">${escHtml(def.shortName)} <span style="font-size:10px;color:${sealed ? '#6ee7b7' : (found ? '#7dd3fc' : '#ffbf00')};">(${badge})</span></div>
              <div class="ap-lm-tag">${escHtml(def.locationLabel)} · <span class="ap-lm-dist">${dist}m</span></div>
            </div>
          </div>
          <div class="ap-lm-right">
            <button type="button" class="ap-lm-btn ap-lm-btn--pin${isPinned ? ' is-pinned' : ''}" data-ap-egghead-pin="${escHtml(def.id)}" title="Pin GPS & 3D sky-beacon to ${escHtml(def.fullName)}">📍 Pin</button>
            <button type="button" class="ap-lm-btn ap-lm-btn--warp${isHot ? ' is-hot' : ''}" data-ap-egghead-warp="${escHtml(def.id)}" title="${isHot ? 'Clear wanted stars (0★) to Warp' : `Warp to ${escHtml(def.fullName)}`}">${isHot ? 'Heat!' : '⚡ Warp'}</button>
          </div>
        </div>
      `;
    }).join('');

    const bldgCatalog = state.landmarksExplorer.catalog;
    const bldgVisited = state.landmarksExplorer.interactedIds;
    const bldgTotal = bldgCatalog.length || state.achievements.buildingsTotal || 65;
    const bldgVisitedCount = bldgCatalog.length
      ? bldgCatalog.filter((b) => bldgVisited.has(b.id)).length
      : state.achievements.buildingsInteracted;
    const bldgPct = bldgTotal > 0 ? Math.round((bldgVisitedCount / bldgTotal) * 100) : 0;
    const nextBldgTier = [5, 15, 30, 60].find((tier) => bldgVisitedCount < tier);
    const bldgFilter = state.landmarksExplorer.filter;
    const bldgFilterBtn = (key, label) => `
      <button
        type="button"
        class="ap-ach-filter${bldgFilter === key ? ' is-active' : ''}"
        data-ap-bldg-filter="${key}"
      >${label}</button>
    `;
    const bldgRowsHtml = bldgCatalog
      .filter((lm) => {
        const done = bldgVisited.has(lm.id);
        if (bldgFilter === 'visited') return done;
        if (bldgFilter === 'todo') return !done;
        return true;
      })
      .map((lm) => ({
        lm,
        done: bldgVisited.has(lm.id),
        dist: Math.hypot(lm.x - px, lm.z - pz),
        arrow: bearingArrow(px, pz, pyaw, lm.x, lm.z),
      }))
      .toSorted((a, b) => a.dist - b.dist)
      .map(({ lm, done, dist, arrow }) => {
        const pinId = `LANDMARK_${lm.id}`;
        const isPinned = Boolean(state.gpsPin && (state.gpsPin.id === pinId || Math.hypot(state.gpsPin.x - lm.x, state.gpsPin.z - lm.z) < 2.5));
        return `
          <div class="ap-landmark-row ap-bldg-row${done ? ' is-visited' : ''}${isPinned ? ' is-pinned' : ''}">
            <div class="ap-lm-left">
              <span class="ap-lm-arrow">${arrow}</span>
              <div style="min-width:0;">
                <div class="ap-lm-name">${escHtml(lm.code)} · ${escHtml(lm.name)}${done ? ' <span style="font-size:10px;color:#6ee7b7;">(✓ Visited)</span>' : ''}</div>
                <div class="ap-lm-tag">${escHtml(formatDistrictLabel(lm.district))} · <span class="ap-lm-dist">${formatDistShort(dist)}</span></div>
              </div>
            </div>
            <div class="ap-lm-right">
              <button type="button" class="ap-lm-btn ap-lm-btn--pin${isPinned ? ' is-pinned' : ''}" data-ap-bldg-pin="${escHtml(lm.id)}" title="Pin GPS & 3D sky-beam to ${escHtml(lm.name)}">📍 Pin</button>
              <button type="button" class="ap-lm-btn ap-lm-btn--warp${isHot ? ' is-hot' : ''}" data-ap-bldg-warp="${escHtml(lm.id)}" title="${isHot ? 'Clear wanted stars (0★) to Warp' : `Warp safely to ${escHtml(lm.name)}`}">${isHot ? 'Heat!' : '⚡ Warp'}</button>
            </div>
          </div>
        `;
      })
      .join('');

    const peers = state.net.peers || [];
    const statusLabel = state.net.status === 'connected'
      ? `Live P2P · ${peers.length + 1} in Davis`
      : 'Solo Davis Mode';
    const dotClass = state.net.status === 'connected' ? 'ap-status-dot' : 'ap-status-dot ap-status-dot--solo';

    const peerRows = peers.length
      ? peers.map((p) => {
          const stars = p.heatStars > 0 ? '★'.repeat(Math.min(5, p.heatStars)) : '';
          const tag = p.carryingRegisterId ? '🧾 Carrying' : p.isBiking ? '🚲 Bike' : '🚶 Foot';
          return `
            <div class="ap-peer-row">
              <span>${escHtml(p.name || p.id)}</span>
              <span style="font-size:11px;color:rgba(255,255,255,0.7);">${tag}${stars ? ` · <span style="color:#ffbf00;">${stars}</span>` : ''}</span>
            </div>
          `;
        }).join('')
      : `<div class="ap-card-sub" style="padding:4px 2px;">You (${escHtml(state.net.localName)}) are roaming solo. Share <code>?room=${escHtml(state.net.roomId)}</code> to play P2P!</div>`;

    const lv = (Number(state.rank.rank) || 0) + 1;
    const bonusPct = Math.round(((Number(state.rank.lootMultiplier) || 1) - 1) * 100);
    const rankPct = state.rank.nextXp
      ? Math.max(0, Math.min(100, (state.rank.xp / state.rank.nextXp) * 100))
      : 100;
    const xpLine = state.rank.nextXp
      ? `${Math.round(state.rank.xp).toLocaleString()} / ${Math.round(state.rank.nextXp).toLocaleString()} XP`
      : `${Math.round(state.rank.xp).toLocaleString()} XP · MAX RANK`;

    const missionsList = state.missions.list || [];
    const doneCount = missionsList.filter((m) => m.done).length;
    const missionRows = missionsList.length
      ? missionsList.map((m) => `
          <div class="ap-mission-row${m.done ? ' is-done' : ''}">
            <div class="ap-mission-left">
              <span class="ap-mission-check">${m.done ? '✓' : '•'}</span>
              <div style="min-width:0;">
                <div class="ap-mission-label">${escHtml(m.label)}</div>
                <div class="ap-mission-prog">${Math.round(m.progress).toLocaleString()} / ${Math.round(m.goal).toLocaleString()}</div>
              </div>
            </div>
            <span class="ap-mission-reward">${m.done ? '✓ ' : '+'}${fmtMoney(m.reward)}</span>
          </div>
        `).join('')
      : `<div class="ap-card-sub" style="padding:2px;">Daily jobs will load shortly…</div>`;

    const sprintRowsHtml = state.sprints.courses.map((course) => {
      const cid = String(course.id || '');
      const cname = String(course.name || course.title || cid);
      const cdesc = String(course.desc || course.description || course.subtitle || 'Beat the clock & chain stunts for bonus seconds!');
      const pb = state.sprints.personalBests[cid];
      const lr = state.sprints.lobbyRecords[cid];
      const startPt = getCourseStart(course);
      const pinId = `SPRINT_${cid}`;
      const isPinned = Boolean(startPt && state.gpsPin && state.gpsPin.id === pinId);
      const isRunning = Boolean(state.sprints.activeSprint?.active && state.sprints.activeSprint?.courseId === cid);
      return `
        <div class="ap-sprint-row">
          <div class="ap-card-head">
            <span class="ap-card-title" style="font-size:12.5px;">${escHtml(cname)}</span>
            ${pb?.medal ? `<span class="ap-pill ap-pill--gold">${medalBadge(pb.medal)}</span>` : ''}
          </div>
          <div class="ap-card-sub" style="font-size:11px;">${escHtml(cdesc)}</div>
          <div class="ap-sprint-meta">
            <span>PB: <strong style="color:#ffbf00;">${pb ? fmtSprintTime(pb.timeMs) : '—'}</strong></span>
            ${lr ? `<span>· 🌐 ${escHtml(lr.by || 'Aggie')}: <strong style="color:#6ee7b7;">${fmtSprintTime(lr.timeMs)}</strong></span>` : ''}
          </div>
          <div class="ap-lm-right" style="justify-content:flex-end;">
            ${startPt ? `<button type="button" class="ap-lm-btn ap-lm-btn--pin${isPinned ? ' is-pinned' : ''}" data-ap-sprint-pin="${escHtml(cid)}">📍 Pin</button>` : ''}
            <button type="button" class="ap-lm-btn ap-lm-btn--warp${isHot ? ' is-hot' : ''}" data-ap-sprint-start="${escHtml(cid)}">${isRunning ? '🔄 Restart' : '🏁 Warp & Race'}</button>
          </div>
        </div>
      `;
    }).join('');

    const activeEvent = state.sprints.activeEvent;
    const activeEventHtml = activeEvent?.active
      ? `<span class="ap-pill ap-pill--nitro">${activeEvent.kind === 'GOLDEN_STAMPEDE' ? '🐄 Stampede Live' : '🐕 Dash Live'}</span>`
      : '';

    bodyEl.innerHTML = `
      <button type="button" class="ap-btn ap-btn--gold" data-ap-jump2am>🌙 Fast-Forward to 1:55 AM</button>
      <div class="ap-row-2">
        <button type="button" class="ap-btn ap-btn--ghost" data-ap-mute>
          ${state.muted ? '🔇 Audio: Muted' : '🔊 Audio: On'}
        </button>
        <button type="button" class="ap-btn ${state.radio.playing ? 'ap-btn--radio-on' : 'ap-btn--ghost'}" data-ap-radio title="${escHtml(state.radio.trackName || 'KDVS 90.3 FM')}">
          ${state.radio.playing ? (state.radio.isLiveStream ? '🔴 LIVE 90.3 FM' : '📻 KDVS: On') : '📻 KDVS 90.3 FM'}
        </button>
      </div>
      <div class="ap-row-2">
        <button type="button" class="ap-btn ap-btn--ghost" data-ap-nav-waypoints title="Show or hide 3D waypoint sky-beams, HUD objective & map pins (Y)">
          ${state.navPrefs.showWaypoints ? '📍 Waypoints: On' : '🚫 Waypoints: Off'}
        </button>
        <button type="button" class="ap-btn ap-btn--ghost" data-ap-nav-arrow title="Show or hide the 3D directional arrow floating above your player (Y)">
          ${state.navPrefs.showArrow ? '⬆️ Player Arrow: On' : '🚫 Player Arrow: Off'}
        </button>
      </div>
      <div class="ap-card" style="gap:7px;">
        <div class="ap-card-head">
          <span class="ap-card-title" style="font-size:12.5px;">👤 Player Profile</span>
          <span class="ap-pill ${state.profile.isAdmin ? 'ap-pill--gold' : ''}">${state.profile.isAdmin ? '👑 Admin' : '🎓 Aggie'}</span>
        </div>
        <div class="ap-bank-input-row">
          <input type="text" maxlength="22" class="ap-bank-input" style="font-size:12px;" placeholder="Enter username…" value="${escHtml(state.profileInput)}" data-ap-username-input autocomplete="off" spellcheck="false" aria-label="Player username" />
          <button type="button" class="ap-btn ap-btn--gold ap-btn--sm" data-ap-username-save>Save</button>
        </div>
      </div>
      ${state.radio.playing ? `
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
          <button type="button" class="ap-btn ap-btn--ghost ap-btn--sm" style="flex:1;min-width:0;" data-ap-radio-cycle title="Cycle KDVS 90.3 FM station vibe">
            ${state.radio.isLiveStream
              ? `🔴 LIVE 90.3 FM · ${escHtml(state.radio.streamStatus || state.radio.trackName || 'kdvs.org')}`
              : `🔀 Station: ${escHtml(state.radio.mode || 'AUTO')} · ${escHtml(state.radio.trackName)}`}
          </button>
          ${state.radio.isLiveStream
            ? `<a href="https://kdvs.org/" target="_blank" rel="noopener noreferrer" style="color:#ffbf00;font-size:11.5px;font-weight:700;text-decoration:none;white-space:nowrap;padding:4px 8px;border-radius:8px;border:1px solid rgba(255,191,0,0.4);background:rgba(255,191,0,0.12);">kdvs.org ↗</a>`
            : ''}
        </div>
      ` : ''}

      ${cowLm ? `
        <div class="ap-card ap-cow-card" style="gap:7px;">
          <div class="ap-card-head">
            <span class="ap-card-title">🐄 Tercero Dairy Cows</span>
            <span class="ap-pill ap-pill--gold">${cowLm.arrow} ${Math.round(cowLm.dist)}m</span>
          </div>
          <div class="ap-card-sub">Hold <strong>E</strong> by any cow for cash + Methane Flame Boost, or ring <strong>H</strong> to make the herd moo!</div>
          <div class="ap-lm-right" style="justify-content:space-between;">
            <button type="button" class="ap-lm-btn" data-ap-emote="🐄" title="Send Cow Moo Emote (G)">🔊 Moo (G)</button>
            <div style="display:flex;gap:5px;">
              <button type="button" class="ap-lm-btn ap-lm-btn--pin${cowPinned ? ' is-pinned' : ''}" data-ap-pin="TERCERO_COWS">📍 Pin</button>
              <button type="button" class="ap-lm-btn ap-lm-btn--warp${isHot ? ' is-hot' : ''}" data-ap-warp="TERCERO_COWS">${isHot ? 'Heat!' : '⚡ Warp'}</button>
            </div>
          </div>
        </div>
      ` : ''}

      <div class="ap-section-label">🎰 Speakeasy Casino Quick-Launch</div>
      <div class="ap-card" style="gap:8px;">
        <div class="ap-casino-strip">
          <button type="button" class="ap-casino-mini" data-ap-casino-open="BLACKJACK">🃏 Aggie 21</button>
          <button type="button" class="ap-casino-mini" data-ap-casino-open="POKER">♠️ Poker</button>
          <button type="button" class="ap-casino-mini" data-ap-casino-open="ROULETTE">🎡 Roulette</button>
          <button type="button" class="ap-casino-mini" data-ap-casino-open="DICE">🎲 Dice</button>
          <button type="button" class="ap-casino-mini" data-ap-casino-open="CRASH">🚀 Crash</button>
          <button type="button" class="ap-casino-mini" data-ap-slot="COW_JACKPOT">🐄 Jackpot</button>
          <button type="button" class="ap-casino-mini ap-casino-mini--derby" data-ap-casino-open="DERBY">🏇 Cow &amp; Dachshund Derby</button>
          <button type="button" class="ap-casino-mini ap-casino-mini--derby" data-ap-casino-open="PLINKO">🐴 Horse Plinko (1,000×)</button>
        </div>
      </div>

      <div class="ap-section-label">🏁 Timed Bike Sprints &amp; Campus Events</div>
      <div class="ap-card" style="gap:8px;">
        <div class="ap-card-head">
          <span class="ap-card-title">Campus Sprint Courses</span>
          ${activeEventHtml || `<span class="ap-pill">${state.sprints.courses.length} Tracks</span>`}
        </div>
        ${sprintRowsHtml || '<div class="ap-card-sub">Sprint courses will load shortly…</div>'}
        <div class="ap-row-2" style="margin-top:2px;">
          <button type="button" class="ap-btn ap-btn--ghost" data-ap-campus-event="DACHSHUND_DASH">🐕 Dachshund Dash</button>
          <button type="button" class="ap-btn ap-btn--ghost" data-ap-campus-event="GOLDEN_STAMPEDE">🐄 Cow Stampede</button>
        </div>
      </div>

      <div class="ap-section-label">Session Stunts, Cows &amp; Tokens</div>
      <div class="ap-stats-strip">
        <div class="ap-stat-cell">
          <span>🪙 Tokens</span>
          <span class="ap-stat-val">${state.stuntStats.tokens}</span>
        </div>
        <div class="ap-stat-cell">
          <span>🐄 Cows</span>
          <span class="ap-stat-val">${state.stuntStats.cows}</span>
        </div>
        <div class="ap-stat-cell">
          <span>🏆 Pts</span>
          <span class="ap-stat-val">${Math.round(state.stuntStats.points).toLocaleString()}</span>
        </div>
      </div>

      <div class="ap-section-label">Notoriety Rank &amp; Loot Bonus</div>
      <div class="ap-card" style="gap:6px;">
        <div class="ap-card-head">
          <span class="ap-card-title">👑 Lv.${lv} ${escHtml(state.rank.name)}</span>
          <span class="ap-pill ap-pill--gold">${bonusPct > 0 ? `+${bonusPct}% Register Loot` : '×1.00 Loot'}</span>
        </div>
        <div class="ap-card-sub">${escHtml(xpLine)}</div>
        <div class="ap-rank-bar-track">
          <div class="ap-rank-bar-fill" style="width:${rankPct.toFixed(1)}%"></div>
        </div>
      </div>

      <div class="ap-card-head" style="margin-top:2px;">
        <div class="ap-section-label" style="margin:0;">Today's 3 Jobs</div>
        <span class="ap-card-sub" style="font-weight:700;color:#ffbf00;">${doneCount}/${missionsList.length || 3} Done</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:6px;" data-ap-missions>
        ${missionRows}
      </div>

      <div class="ap-section-label">🥚 Arneson Egghead Locator</div>
      <div class="ap-card ap-egghead-card" style="gap:8px;" data-ap-egghead-locator>
        <div class="ap-card-head">
          <span class="ap-card-title">Sculptures Across Campus</span>
          <div style="display:flex;gap:4px;flex-wrap:wrap;">
            <span class="ap-pill ap-pill--gold">Found ${visitedCount}/5</span>
            <span class="ap-pill">2 AM Seals ${sealsCount}/5</span>
          </div>
        </div>
        <div class="ap-card-sub">Pin any Egghead for a 3D GPS sky-beam + compass arrow. Defeat all 5 at 2:00 AM to unlock the Main Quad Omega Exam!</div>
        <button type="button" class="ap-btn ap-btn--gold" data-ap-locate-next-egghead>
          🧭 ${sMask === ALL_SEALS_MASK ? 'Locate Omega Egghead (Main Quad)' : (visitedCount < 5 ? 'Locate Nearest Unfound Egghead' : 'Locate Next 2:00 AM Seal')}
        </button>
        <div style="display:flex;flex-direction:column;gap:6px;">
          ${eggheadRows}
        </div>
      </div>

      <div class="ap-section-label">🏛️ 65-Landmark Explorer Checklist</div>
      <div class="ap-card" style="gap:8px;" data-ap-landmarks-explorer>
        <div class="ap-card-head">
          <span class="ap-card-title">Detailed Buildings &amp; Plazas</span>
          <span class="ap-pill ap-pill--gold">Visited ${bldgVisitedCount} / ${bldgTotal}</span>
        </div>
        <div class="ap-card-sub">${nextBldgTier ? `Next Trophy: Press E at ${nextBldgTier} landmarks (${nextBldgTier - bldgVisitedCount} more).` : 'All Architectural Trophies Unlocked!'}</div>
        <div class="ap-rank-bar-track">
          <div class="ap-lore-bar-fill" style="width:${bldgPct}%"></div>
        </div>
        <button type="button" class="ap-btn ap-btn--gold" data-ap-locate-next-bldg${bldgCatalog.length === 0 ? ' disabled' : ''}>
          🧭 ${bldgVisitedCount < bldgTotal ? 'Locate Nearest Unvisited Landmark' : 'Locate Nearest Detailed Landmark'}
        </button>
        <div class="ap-ach-filters">
          ${bldgFilterBtn('todo', `Unvisited (${Math.max(0, bldgTotal - bldgVisitedCount)})`)}
          ${bldgFilterBtn('visited', `Visited (${bldgVisitedCount})`)}
          ${bldgFilterBtn('all', `All (${bldgTotal})`)}
        </div>
        <div class="ap-bldg-scroll" data-ap-bldg-list>
          ${bldgRowsHtml || `<div class="ap-card-sub" style="padding:8px;text-align:center;">${bldgCatalog.length === 0 ? 'Loading 65 landmarks…' : (bldgFilter === 'todo' ? '🎉 All 65 detailed landmarks visited!' : 'No landmarks in this filter yet — press E at any campus building!')}</div>`}
        </div>
      </div>

      <div class="ap-section-label">Key Davis Landmarks (Live Compass)</div>
      <div style="display:flex;flex-direction:column;gap:6px;" data-ap-landmarks>
        ${landmarkRows}
      </div>

      <div class="ap-section-label">Active Lobby Peers &amp; Emotes</div>
      <div class="ap-card" style="gap:8px;">
        <div class="ap-card-head">
          <span style="font-size:12px;font-weight:700;"><span class="${dotClass}"></span>${escHtml(statusLabel)}</span>
          <button type="button" class="ap-lm-btn" data-ap-copy-room title="Copy shareable multiplayer lobby link">🔗 Invite</button>
        </div>
        <div class="ap-emote-bar" aria-label="Send lobby emote">
          <button type="button" class="ap-emote-btn" data-ap-emote="🐄" title="Moo! (G)">🐄</button>
          <button type="button" class="ap-emote-btn" data-ap-emote="🚲" title="Bike Gang">🚲</button>
          <button type="button" class="ap-emote-btn" data-ap-emote="🔥" title="Heist Hype">🔥</button>
          <button type="button" class="ap-emote-btn" data-ap-emote="🎰" title="Silo Slots">🎰</button>
          <button type="button" class="ap-emote-btn" data-ap-emote="🚓" title="Davis PD!">🚓</button>
          <button type="button" class="ap-emote-btn" data-ap-emote="🦃" title="Wild Turkey">🦃</button>
        </div>
        ${peerRows}
      </div>
    `;
    const nextBldgList = /** @type {HTMLElement | null} */ (bodyEl.querySelector('[data-ap-bldg-list]'));
    if (nextBldgList && prevBldgScroll > 0) nextBldgList.scrollTop = prevBldgScroll;
    if (profileFocused) {
      const nextProfInput = /** @type {HTMLInputElement | null} */ (bodyEl.querySelector('[data-ap-username-input]'));
      if (nextProfInput) {
        nextProfInput.focus({ preventScroll: true });
        if (profSelStart !== null && profSelEnd !== null) {
          try { nextProfInput.setSelectionRange(profSelStart, profSelEnd); } catch { /* ignore */ }
        }
      }
    }
  }

  function locateNearestAtm() {
    const px = state.player.x;
    const pz = state.player.z;
    const hit = resolveNearestAtm(px, pz);
    if (!hit) return null;
    const { atm, dist } = hit;
    const pinName = atm.shortName || atm.name || 'UCU ATM';
    state.gpsPin = { id: atm.id, name: pinName, x: atm.x, z: atm.z };
    bus.emit('gps:pin', { id: atm.id, name: pinName, x: atm.x, z: atm.z });
    bus.emit('toast', {
      text: `🏧 GPS pinned: ${atm.name} (${Math.round(dist)}m — 0% fee within ${ATM_PROXIMITY_METERS}m)`,
      tone: 'good',
    });
    return hit;
  }

  function renderReelsTab() {
    bodyEl.classList.add('ap-body--reels');
    if (!reels.isMounted()) {
      bodyEl.innerHTML = '';
      reels.mount(bodyEl);
    }
  }

  function renderBankTab() {
    const px = state.player.x;
    const pz = state.player.z;
    const pyaw = state.player.yaw;
    const bank = state.bank;

    const prevList = /** @type {HTMLElement | null} */ (bodyEl.querySelector('[data-ap-bank-list]'));
    const prevListScroll = prevList ? prevList.scrollTop : 0;
    const prevBodyScroll = state.tab === 'bank' ? bodyEl.scrollTop : 0;
    const prevInput = /** @type {HTMLInputElement | null} */ (bodyEl.querySelector('[data-ap-bank-input]'));
    const inputFocused = Boolean(prevInput && document.activeElement === prevInput);
    const selStart = inputFocused ? prevInput?.selectionStart ?? null : null;
    const selEnd = inputFocused ? prevInput?.selectionEnd ?? null : null;
    if (prevInput && prevInput.value !== state.bankCustomAmount) {
      state.bankCustomAmount = prevInput.value;
    }

    const nearestHit = resolveNearestAtm(px, pz);
    const liveNearestDist = nearestHit ? nearestHit.dist : 0;
    const nearestDist = (px === 0 && pz === 0 && bank.nearestAtmDist > 0)
      ? bank.nearestAtmDist
      : (liveNearestDist > 0 ? liveNearestDist : bank.nearestAtmDist);
    const nearestName = bank.nearestAtmName || nearestHit?.atm?.name || 'Memorial Union Quad Plaza ATM';
    const nearAtm = Boolean(bank.nearAtm);
    const apyPct = ((Number(bank.apyRate) || 0.025) * 100).toFixed(1);
    const isHot = state.heatStars > 0;

    const wireChipFee = (amt) => (nearAtm ? '0% fee' : `-$${Math.max(1, Math.round(amt * 0.02))} fee`);
    const wirePctFee = nearAtm ? '0% fee' : '2% fee';

    const sortedAtms = (/** @type {Array<any>} */ (ATM_LOCATIONS || []))
      .map((atm) => ({
        atm,
        dist: Math.hypot(atm.x - px, atm.z - pz),
        arrow: bearingArrow(px, pz, pyaw, atm.x, atm.z),
      }))
      .toSorted((a, b) => a.dist - b.dist);

    const atmRowsHtml = sortedAtms.map(({ atm, dist, arrow }) => {
      const isNear = dist <= ATM_PROXIMITY_METERS;
      const isPinned = Boolean(
        state.gpsPin && (state.gpsPin.id === atm.id || Math.hypot(state.gpsPin.x - atm.x, state.gpsPin.z - atm.z) < 2.5),
      );
      return `
        <div class="ap-landmark-row ap-atm-row${isNear ? ' is-near' : ''}${isPinned ? ' is-pinned' : ''}">
          <div class="ap-lm-left">
            <span class="ap-lm-arrow">${arrow}</span>
            <div style="min-width:0;">
              <div class="ap-lm-name">${escHtml(atm.shortName || atm.name)}</div>
              <div class="ap-lm-tag">
                ${escHtml(formatDistrictLabel(atm.district))}${atm.indoor ? ' · Indoor' : ''} ·
                <span class="ap-lm-dist">${Math.round(dist)}m</span> ·
                <span style="color:#6ee7b7;font-weight:700;">0% Fee</span>
              </div>
            </div>
          </div>
          <div class="ap-lm-right">
            <button type="button" class="ap-lm-btn ap-lm-btn--pin${isPinned ? ' is-pinned' : ''}" data-ap-atm-pin="${escHtml(atm.id)}" title="Pin GPS to ${escHtml(atm.name)}">📍 Pin</button>
            <button type="button" class="ap-lm-btn ap-lm-btn--warp${isHot ? ' is-hot' : ''}" data-ap-atm-warp="${escHtml(atm.id)}" title="${isHot ? 'Clear wanted stars (0★) to Warp' : `Warp to ${escHtml(atm.name)}`}">${isHot ? 'Heat!' : '⚡ Warp'}</button>
          </div>
        </div>
      `;
    }).join('');

    const rawLedger = Array.isArray(bank.ledger) ? bank.ledger : [];
    /** @type {Array<Record<string, any>>} */
    let recentLedger = [];
    if (rawLedger.length >= 2) {
      const t0 = Number(rawLedger[0]?.ts ?? rawLedger[0]?.timestamp ?? rawLedger[0]?.at);
      const t1 = Number(rawLedger[1]?.ts ?? rawLedger[1]?.timestamp ?? rawLedger[1]?.at);
      if (Number.isFinite(t0) && Number.isFinite(t1) && t0 >= t1) {
        recentLedger = rawLedger.slice(0, 10);
      } else {
        recentLedger = rawLedger.slice(-10).toReversed();
      }
    } else {
      recentLedger = rawLedger.slice(0, 10);
    }

    const ledgerRowsHtml = recentLedger.length > 0
      ? recentLedger.map((entry) => {
          const meta = formatBankLedgerEntry(entry);
          return `
            <div class="ap-bank-ledger-row">
              <div style="min-width:0;">
                <div class="ap-lm-name">${escHtml(meta.label)}</div>
                ${meta.sub ? `<div class="ap-lm-tag">${escHtml(meta.sub)}</div>` : ''}
              </div>
              <span class="ap-bank-ledger-amt${meta.isOutflow ? ' is-out' : ''}">${meta.isOutflow ? '-' : '+'}${fmtMoney(meta.absAmt)}</span>
            </div>
          `;
        }).join('')
      : '<div class="ap-card-sub" style="padding:4px 2px;">No bank transactions yet. Deposit cash at any ATM (0% fee) or via Mobile Wire!</div>';

    bodyEl.innerHTML = `
      <div class="ap-bank-hero">
        <div class="ap-card-head">
          <span class="ap-card-title">🏦 UCU Aggie Bank</span>
          <span class="ap-pill ap-pill--bank">Campus Vault</span>
        </div>
        <div class="ap-bank-balances">
          <div class="ap-bank-bal-box">
            <span class="ap-bank-bal-label">Vaulted Balance</span>
            <span class="ap-bank-bal-val">${fmtMoney(bank.balance)}</span>
          </div>
          <div class="ap-bank-bal-box">
            <span class="ap-bank-bal-label">Pocket Cash</span>
            <span class="ap-bank-bal-val ap-bank-bal-val--pocket">${fmtMoney(state.wallet.aggieBucks)}</span>
          </div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          <span class="ap-pill ap-pill--bank">🛡️ 100% Bust-Protected</span>
          <span class="ap-pill ap-pill--gold">📈 +${apyPct}% Daily APY (${fmtMoney(bank.totalInterestEarned)} earned)</span>
        </div>
      </div>

      <div class="ap-bank-status${nearAtm ? ' is-atm' : ''}">
        ${nearAtm
          ? `🟢 AT ATM (${escHtml(nearestName)}) — 0% FEE DEPOSITS &amp; WITHDRAWALS`
          : `📱 MOBILE WIRE MODE — 0% Debit Withdraw · 2% Remote Wire Deposit (Nearest ATM: ${Math.round(nearestDist)}m)`}
      </div>

      <div class="ap-card" style="gap:8px;">
        <div class="ap-card-head">
          <span class="ap-card-title" style="font-size:12.5px;">Deposit (Pocket → Vault)</span>
          <span class="ap-pill ${nearAtm ? 'ap-pill--bank' : 'ap-pill--gold'}" style="font-size:10px;">
            ${nearAtm ? '0% ATM Fee' : '2% Wire Fee · $1 min'}
          </span>
        </div>
        <div class="ap-bank-chips">
          <button type="button" class="ap-bank-chip" data-ap-bank-deposit="100"><span>$100</span><span class="ap-bank-chip-fee">${wireChipFee(100)}</span></button>
          <button type="button" class="ap-bank-chip" data-ap-bank-deposit="500"><span>$500</span><span class="ap-bank-chip-fee">${wireChipFee(500)}</span></button>
          <button type="button" class="ap-bank-chip" data-ap-bank-deposit="1000"><span>$1k</span><span class="ap-bank-chip-fee">${wireChipFee(1000)}</span></button>
          <button type="button" class="ap-bank-chip" data-ap-bank-deposit="HALF"><span>50%</span><span class="ap-bank-chip-fee">${wirePctFee}</span></button>
          <button type="button" class="ap-bank-chip" data-ap-bank-deposit="MAX"><span>MAX</span><span class="ap-bank-chip-fee">${wirePctFee}</span></button>
        </div>

        <div class="ap-card-head" style="margin-top:2px;">
          <span class="ap-card-title" style="font-size:12.5px;">Withdraw (Vault → Pocket)</span>
          <span class="ap-pill ap-pill--bank" style="font-size:10px;">0% Fee</span>
        </div>
        <div class="ap-bank-chips">
          <button type="button" class="ap-bank-chip ap-bank-chip--wd" data-ap-bank-withdraw="100"><span>$100</span></button>
          <button type="button" class="ap-bank-chip ap-bank-chip--wd" data-ap-bank-withdraw="500"><span>$500</span></button>
          <button type="button" class="ap-bank-chip ap-bank-chip--wd" data-ap-bank-withdraw="1000"><span>$1k</span></button>
          <button type="button" class="ap-bank-chip ap-bank-chip--wd" data-ap-bank-withdraw="HALF"><span>50%</span></button>
          <button type="button" class="ap-bank-chip ap-bank-chip--wd" data-ap-bank-withdraw="MAX"><span>MAX</span></button>
        </div>

        <div class="ap-bank-input-row" style="margin-top:2px;">
          <input type="number" min="1" step="1" class="ap-bank-input" placeholder="Custom $" value="${escHtml(state.bankCustomAmount)}" data-ap-bank-input>
          <button type="button" class="ap-btn ap-btn--gold ap-btn--sm" data-ap-bank-custom-dep>Deposit</button>
          <button type="button" class="ap-btn ap-btn--ghost ap-btn--sm" data-ap-bank-custom-wd>Withdraw</button>
        </div>
      </div>

      <div class="ap-section-label">UCU Campus &amp; Downtown ATMs (${sortedAtms.length} Locations)</div>
      <div class="ap-card" style="gap:8px;">
        <button type="button" class="ap-btn ap-btn--gold" data-ap-atm-nearest title="Walk within ${ATM_PROXIMITY_METERS}m for 0% fee deposits">
          🧭 Pin Nearest ATM
        </button>
        <div class="ap-bldg-scroll" data-ap-bank-list>
          ${atmRowsHtml}
        </div>
      </div>

      <div class="ap-section-label">Transaction Ledger</div>
      <div class="ap-card" style="gap:6px;">
        <div class="ap-bank-ledger">
          ${ledgerRowsHtml}
        </div>
      </div>
    `;

    const nextList = /** @type {HTMLElement | null} */ (bodyEl.querySelector('[data-ap-bank-list]'));
    if (nextList && prevListScroll > 0) nextList.scrollTop = prevListScroll;
    if (prevBodyScroll > 0) bodyEl.scrollTop = prevBodyScroll;
    if (inputFocused) {
      const nextInput = /** @type {HTMLInputElement | null} */ (bodyEl.querySelector('[data-ap-bank-input]'));
      if (nextInput) {
        nextInput.focus({ preventScroll: true });
        if (selStart !== null && selEnd !== null) {
          try { nextInput.setSelectionRange(selStart, selEnd); } catch { /* type=number in some browsers */ }
        }
      }
    }
  }

  function render() {
    renderWalletStrip();
    tabBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.apTab === state.tab));
    tabBtns.find((b) => b.dataset.apTab === state.tab)?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    if (state.tab !== 'reels') {
      root.classList.remove('is-filming-reel');
      bodyEl.classList.remove('ap-body--reels');
      if (reels.isMounted()) reels.unmount();
    }
    if (state.tab === 'slots') renderSlotsTab();
    else if (state.tab === 'reels') renderReelsTab();
    else if (state.tab === 'bank') renderBankTab();
    else if (state.tab === 'garage') renderGarageTab();
    else if (state.tab === 'shop') renderShopTab();
    else if (state.tab === 'achievements') renderAchievementsTab();
    else if (state.tab === 'lore') renderLoreTab();
    else if (state.tab === 'boosts') renderBoostsTab();
    else renderDavisTab();
  }

  function open(tab) {
    if (tab && ['slots', 'reels', 'bank', 'garage', 'shop', 'achievements', 'lore', 'boosts', 'davis'].includes(tab)) {
      state.tab = tab;
    }
    if (!state.open) {
      state.open = true;
      root.classList.add('is-open');
      playClick();
    }
    bus.emit('career:requestState', {});
    bus.emit('sprint:requestState', {});
    bus.emit('bank:requestState', {});
    render();
  }

  function close() {
    if (!state.open) return;
    state.open = false;
    root.classList.remove('is-open', 'is-filming-reel');
    bodyEl.classList.remove('ap-body--reels');
    if (reels.isMounted()) reels.unmount();
    playClick();
  }

  function toggle() {
    if (state.open) close();
    else open();
  }

  function isOpen() {
    return state.open;
  }

  root.addEventListener('click', (e) => {
    const closeBtn = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('[data-ap-close]'));
    if (closeBtn) { close(); return; }

    const tabBtn = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('[data-ap-tab]'));
    if (tabBtn) {
      state.tab = /** @type {string} */ (tabBtn.dataset.apTab);
      playClick();
      render();
      return;
    }

    const slotBtn = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('[data-ap-slot]'));
    if (slotBtn) {
      const cabinetId = slotBtn.dataset.apSlot;
      playClick();
      close();
      bus.emit('slots:open', { cabinetId });
      return;
    }

    const casinoOpenBtn = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('[data-ap-casino-open]'));
    if (casinoOpenBtn) {
      const gameId = casinoOpenBtn.dataset.apCasinoOpen;
      playClick();
      close();
      bus.emit('casino:open', { gameId });
      return;
    }

    if (/** @type {Element} */ (e.target).closest('[data-ap-claim-daily-spins]')) {
      playClick();
      bus.emit('perks:claimDailySpins', {});
      return;
    }

    if (/** @type {Element} */ (e.target).closest('[data-ap-speakeasy-pin]')) {
      playClick();
      const pinId = 'SILO_SPEAKEASY_DOOR';
      state.gpsPin = { id: pinId, name: 'Hidden Silo Speakeasy Door', x: -333.0, z: 355.0 };
      bus.emit('gps:pin', { id: pinId, name: 'Hidden Silo Speakeasy Door', x: -333.0, z: 355.0 });
      bus.emit('toast', { text: '📍 Pinned Hidden Speakeasy Door behind The Silo!', tone: 'info' });
      renderSlotsTab();
      return;
    }

    if (/** @type {Element} */ (e.target).closest('[data-ap-speakeasy-warp]')) {
      playClick();
      if (state.heatStars > 0) {
        bus.emit('toast', { text: 'Lose your wanted stars (0★) before fast-traveling!', tone: 'bad' });
        return;
      }
      bus.emit('player:teleport', { x: -333.0, z: 355.5, name: 'Hidden Silo Speakeasy Door' });
      close();
      return;
    }

    const buyBtn = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('[data-ap-buy]'));
    if (buyBtn) {
      playClick();
      bus.emit('shop:buy', { toolId: buyBtn.dataset.apBuy });
      return;
    }

    const buyBikeBtn = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('[data-ap-buy-bike]'));
    if (buyBikeBtn) {
      playClick();
      bus.emit('garage:buyBike', { bikeId: buyBikeBtn.dataset.apBuyBike });
      return;
    }

    const equipBikeBtn = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('[data-ap-equip-bike]'));
    if (equipBikeBtn) {
      playClick();
      bus.emit('garage:equipBike', { bikeId: equipBikeBtn.dataset.apEquipBike });
      return;
    }

    const bikeColorBtn = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('[data-ap-bike-color]'));
    if (bikeColorBtn) {
      playClick();
      bus.emit('garage:customize', { bikeColor: bikeColorBtn.dataset.apBikeColor });
      return;
    }

    const hoodieColorBtn = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('[data-ap-hoodie-color]'));
    if (hoodieColorBtn) {
      playClick();
      bus.emit('garage:customize', { hoodieColor: hoodieColorBtn.dataset.apHoodieColor });
      return;
    }

    const accBtn = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('[data-ap-accessory]'));
    if (accBtn) {
      playClick();
      bus.emit('garage:customize', { accessory: accBtn.dataset.apAccessory });
      return;
    }

    const trophyBikeBtn = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('[data-ap-trophy-bike]'));
    if (trophyBikeBtn) {
      playClick();
      bus.emit('garage:customize', { bikeColor: trophyBikeBtn.dataset.apTrophyBike });
      return;
    }

    const underglowBtn = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('[data-ap-underglow]'));
    if (underglowBtn) {
      playClick();
      bus.emit('garage:customize', { underglowColor: underglowBtn.dataset.apUnderglow });
      return;
    }

    const sprintPinBtn = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('[data-ap-sprint-pin]'));
    if (sprintPinBtn) {
      const course = state.sprints.courses.find((c) => c.id === sprintPinBtn.dataset.apSprintPin);
      const startPt = getCourseStart(course);
      if (course && startPt) {
        playClick();
        const pinId = `SPRINT_${course.id}`;
        const pinName = `Sprint: ${course.name || course.title || course.id}`;
        state.gpsPin = { id: pinId, name: pinName, x: startPt.x, z: startPt.z };
        bus.emit('gps:pin', { id: pinId, name: pinName, x: startPt.x, z: startPt.z });
        bus.emit('toast', { text: `📍 Pinned ${pinName}!`, tone: 'info' });
        renderDavisTab();
      }
      return;
    }

    const sprintStartBtn = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('[data-ap-sprint-start]'));
    if (sprintStartBtn) {
      playClick();
      bus.emit('sprint:start', {
        courseId: sprintStartBtn.dataset.apSprintStart,
        warp: state.heatStars === 0,
      });
      close();
      return;
    }

    const campusEvtBtn = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('[data-ap-campus-event]'));
    if (campusEvtBtn) {
      playClick();
      bus.emit('campusEvent:trigger', {
        kind: campusEvtBtn.dataset.apCampusEvent,
        warp: state.heatStars === 0,
      });
      close();
      return;
    }

    const lorePinBtn = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('[data-ap-lore-pin]'));
    if (lorePinBtn) {
      const entry = LORE_ENTRIES.find((item) => item.id === lorePinBtn.dataset.apLorePin);
      if (entry) {
        playClick();
        const pinLabel = `Lore: ${entry.location}`;
        state.gpsPin = { id: entry.id, name: pinLabel, x: entry.x, z: entry.z };
        bus.emit('gps:pin', { id: entry.id, name: pinLabel, x: entry.x, z: entry.z });
        bus.emit('toast', { text: `GPS pinned: ${pinLabel}`, tone: 'info' });
        renderLoreTab();
      }
      return;
    }

    const loreWarpBtn = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('[data-ap-lore-warp]'));
    if (loreWarpBtn) {
      const entry = LORE_ENTRIES.find((item) => item.id === loreWarpBtn.dataset.apLoreWarp);
      if (entry) {
        playClick();
        if (state.heatStars > 0) {
          bus.emit('toast', { text: 'Lose your wanted stars (0★) before fast-traveling!', tone: 'bad' });
          return;
        }
        bus.emit('player:teleport', { x: entry.x, z: entry.z, name: entry.location });
        close();
      }
      return;
    }

    const adBtn = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('[data-ap-ad]'));
    if (adBtn) {
      playClick();
      bus.emit('ads:watch', { placementId: adBtn.dataset.apAd });
      return;
    }

    const bbBtn = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('[data-ap-billboard]'));
    if (bbBtn) {
      playClick();
      close();
      bus.emit('billboard:open', { billboardId: bbBtn.dataset.apBillboard });
      return;
    }

    if (/** @type {Element} */ (e.target).closest('[data-ap-jump2am]')) {
      playClick();
      if (typeof onJumpTo2AM === 'function') onJumpTo2AM();
      else bus.emit('time:jumpTo2AM', { hourFloat: 1.92 });
      return;
    }

    if (/** @type {Element} */ (e.target).closest('[data-ap-mute]')) {
      if (typeof audio?.toggleMute === 'function') {
        const res = audio.toggleMute();
        state.muted = typeof res === 'boolean' ? res : !state.muted;
      } else {
        state.muted = !state.muted;
        audio?.setMuted?.(state.muted);
      }
      bus.emit('audio:mute', { muted: state.muted });
      if (!state.muted) playClick();
      render();
      return;
    }

    if (/** @type {Element} */ (e.target).closest('[data-ap-username-save]')) {
      playClick();
      const inputEl = /** @type {HTMLInputElement | null} */ (bodyEl.querySelector('[data-ap-username-input]'));
      saveProfileUsername(inputEl ? inputEl.value : state.profileInput);
      return;
    }

    if (/** @type {Element} */ (e.target).closest('[data-ap-nav-waypoints]')) {
      playClick();
      state.navPrefs.showWaypoints = !state.navPrefs.showWaypoints;
      try { globalThis.localStorage?.setItem('davisSim.navHud.v1', JSON.stringify(state.navPrefs)); } catch { /* ignore */ }
      bus.emit('ui:navPrefs', { ...state.navPrefs });
      bus.emit('toast', { text: state.navPrefs.showWaypoints ? '📍 Waypoints & sky-beams enabled' : '🚫 Waypoints & sky-beams hidden', tone: 'info' });
      renderDavisTab();
      return;
    }

    if (/** @type {Element} */ (e.target).closest('[data-ap-nav-arrow]')) {
      playClick();
      state.navPrefs.showArrow = !state.navPrefs.showArrow;
      try { globalThis.localStorage?.setItem('davisSim.navHud.v1', JSON.stringify(state.navPrefs)); } catch { /* ignore */ }
      bus.emit('ui:navPrefs', { ...state.navPrefs });
      bus.emit('toast', { text: state.navPrefs.showArrow ? '⬆️ Overhead arrow enabled' : '🚫 Overhead arrow hidden', tone: 'info' });
      renderDavisTab();
      return;
    }

    if (/** @type {Element} */ (e.target).closest('[data-ap-radio]')) {
      playClick();
      bus.emit('radio:toggle', {});
      return;
    }

    if (/** @type {Element} */ (e.target).closest('[data-ap-radio-cycle]')) {
      playClick();
      bus.emit('radio:cycle', {});
      return;
    }

    const emoteBtn = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('[data-ap-emote]'));
    if (emoteBtn && emoteBtn.dataset.apEmote) {
      playClick();
      bus.emit('emote:send', { emoji: emoteBtn.dataset.apEmote });
      return;
    }

    if (/** @type {Element} */ (e.target).closest('[data-ap-copy-room]')) {
      playClick();
      const base = `${globalThis.location?.origin || ''}${globalThis.location?.pathname || '/'}`;
      const url = `${base}?room=${encodeURIComponent(state.net.roomId)}`;
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(url).then(() => {
          bus.emit('toast', { text: `🔗 Copied P2P invite link (?room=${state.net.roomId})!`, tone: 'good' });
          return true;
        }).catch(() => {
          bus.emit('toast', { text: `Share ?room=${state.net.roomId} to invite friends!`, tone: 'info' });
        });
      } else {
        bus.emit('toast', { text: `Share ?room=${state.net.roomId} to invite friends!`, tone: 'info' });
      }
      return;
    }

    const pinBtn = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('[data-ap-pin]'));
    if (pinBtn) {
      const lm = LANDMARK_LIST.find((item) => item.id === pinBtn.dataset.apPin);
      if (lm) {
        playClick();
        state.gpsPin = { id: lm.id, name: lm.name, x: lm.x, z: lm.z };
        bus.emit('gps:pin', { id: lm.id, name: lm.name, x: lm.x, z: lm.z });
        bus.emit('toast', { text: `GPS pinned: ${lm.name}`, tone: 'info' });
        renderDavisTab();
      }
      return;
    }

    const warpBtn = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('[data-ap-warp]'));
    if (warpBtn) {
      const lm = LANDMARK_LIST.find((item) => item.id === warpBtn.dataset.apWarp);
      if (lm) {
        playClick();
        if (state.heatStars > 0) {
          bus.emit('toast', { text: 'Lose your wanted stars (0★) before fast-traveling!', tone: 'bad' });
          return;
        }
        bus.emit('player:teleport', { x: lm.x, z: lm.z, name: lm.name });
        close();
      }
      return;
    }

    const achFilterBtn = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('[data-ap-ach-filter]'));
    if (achFilterBtn) {
      const nextFilter = achFilterBtn.dataset.apAchFilter;
      if (nextFilter === 'all' || nextFilter === 'unlocked' || nextFilter === 'todo') {
        state.achievements.filter = nextFilter;
        playClick();
        renderAchievementsTab();
      }
      return;
    }

    const achActionBtn = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('[data-ap-ach-action]'));
    if (achActionBtn) {
      const actKind = achActionBtn.dataset.apAchAction;
      playClick();
      if (actKind === 'eggheads') {
        locateNextEgghead();
        state.tab = 'davis';
        render();
        const locEl = /** @type {HTMLElement | null} */ (bodyEl.querySelector('[data-ap-egghead-locator]'));
        locEl?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
      } else if (actKind === 'lore') {
        state.tab = 'lore';
        render();
      } else if (actKind === 'slots') {
        state.tab = 'slots';
        render();
      } else if (actKind === 'landmarks') {
        locateNextLandmark();
        state.tab = 'davis';
        render();
        const expEl = /** @type {HTMLElement | null} */ (bodyEl.querySelector('[data-ap-landmarks-explorer]'));
        expEl?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
      } else if (actKind === 'pin' && achActionBtn.dataset.apAchPin) {
        const lm = LANDMARK_LIST.find((item) => item.id === achActionBtn.dataset.apAchPin);
        if (lm) {
          state.gpsPin = { id: lm.id, name: lm.name, x: lm.x, z: lm.z };
          bus.emit('gps:pin', { id: lm.id, name: lm.name, x: lm.x, z: lm.z });
          bus.emit('toast', { text: `GPS pinned: ${lm.name}`, tone: 'info' });
        }
      }
      return;
    }

    if (/** @type {Element} */ (e.target).closest('[data-ap-locate-next-egghead]')) {
      playClick();
      locateNextEgghead();
      renderDavisTab();
      return;
    }

    const eggPinBtn = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('[data-ap-egghead-pin]'));
    if (eggPinBtn) {
      const def = EGGHEAD_BY_ID[/** @type {import('../world/egghead_data.js').EggheadBossId} */ (eggPinBtn.dataset.apEggheadPin)];
      if (def) {
        playClick();
        const pinId = `POI_EGGHEAD_${def.id}`;
        const pinName = `Egghead: ${def.shortName}`;
        state.gpsPin = { id: pinId, name: pinName, x: def.x, z: def.z };
        bus.emit('gps:pin', { id: pinId, name: pinName, x: def.x, z: def.z });
        bus.emit('toast', { text: `📍 GPS & sky-beam pinned: ${def.fullName} (${def.locationLabel})`, tone: 'info' });
        renderDavisTab();
      }
      return;
    }

    const eggWarpBtn = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('[data-ap-egghead-warp]'));
    if (eggWarpBtn) {
      const def = EGGHEAD_BY_ID[/** @type {import('../world/egghead_data.js').EggheadBossId} */ (eggWarpBtn.dataset.apEggheadWarp)];
      if (def) {
        playClick();
        if (state.heatStars > 0) {
          bus.emit('toast', { text: 'Lose your wanted stars (0★) before fast-traveling!', tone: 'bad' });
          return;
        }
        const pt = getEggheadSpawnPoint(def, 3.2);
        bus.emit('player:teleport', { x: pt.x, z: pt.z, name: def.fullName });
        close();
      }
      return;
    }

    const bldgFilterBtn = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('[data-ap-bldg-filter]'));
    if (bldgFilterBtn) {
      const nextF = bldgFilterBtn.dataset.apBldgFilter;
      if (nextF === 'todo' || nextF === 'visited' || nextF === 'all') {
        state.landmarksExplorer.filter = nextF;
        playClick();
        renderDavisTab();
      }
      return;
    }

    if (/** @type {Element} */ (e.target).closest('[data-ap-locate-next-bldg]')) {
      playClick();
      locateNextLandmark();
      renderDavisTab();
      return;
    }

    const bldgPinBtn = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('[data-ap-bldg-pin]'));
    if (bldgPinBtn) {
      const lm = state.landmarksExplorer.catalog.find((item) => item.id === bldgPinBtn.dataset.apBldgPin);
      if (lm) {
        playClick();
        const pinId = `LANDMARK_${lm.id}`;
        const pinName = `${lm.code} ${lm.name}`;
        state.gpsPin = { id: pinId, name: pinName, x: lm.x, z: lm.z };
        bus.emit('gps:pin', { id: pinId, name: pinName, x: lm.x, z: lm.z });
        bus.emit('toast', { text: `📍 GPS & 3D sky-beam pinned: ${lm.code} ${lm.name}`, tone: 'info' });
        renderDavisTab();
      }
      return;
    }

    const bldgWarpBtn = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('[data-ap-bldg-warp]'));
    if (bldgWarpBtn) {
      const lm = state.landmarksExplorer.catalog.find((item) => item.id === bldgWarpBtn.dataset.apBldgWarp);
      if (lm) {
        playClick();
        if (state.heatStars > 0) {
          bus.emit('toast', { text: 'Lose your wanted stars (0★) before fast-traveling!', tone: 'bad' });
          return;
        }
        bus.emit('player:teleport', { x: lm.warpX, z: lm.warpZ, name: lm.name });
        close();
      }
      return;
    }

    const bankDepBtn = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('[data-ap-bank-deposit]'));
    if (bankDepBtn) {
      playClick();
      const raw = bankDepBtn.dataset.apBankDeposit;
      let amount = 0;
      if (raw === 'MAX') amount = Math.floor(state.wallet.aggieBucks);
      else if (raw === 'HALF') amount = state.wallet.aggieBucks >= 1 ? Math.max(1, Math.floor(state.wallet.aggieBucks / 2)) : 0;
      else amount = Math.floor(Number(raw) || 0);
      if (amount <= 0) {
        bus.emit('toast', { text: 'No pocket AggieBucks available to deposit!', tone: 'bad' });
        return;
      }
      bus.emit('bank:deposit', { amount });
      return;
    }

    const bankWdBtn = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('[data-ap-bank-withdraw]'));
    if (bankWdBtn) {
      playClick();
      const raw = bankWdBtn.dataset.apBankWithdraw;
      let amount = 0;
      if (raw === 'MAX') amount = Math.floor(state.bank.balance);
      else if (raw === 'HALF') amount = state.bank.balance >= 1 ? Math.max(1, Math.floor(state.bank.balance / 2)) : 0;
      else amount = Math.floor(Number(raw) || 0);
      if (amount <= 0) {
        bus.emit('toast', { text: 'Your UCU Bank vault balance is $0!', tone: 'bad' });
        return;
      }
      bus.emit('bank:withdraw', { amount });
      return;
    }

    if (/** @type {Element} */ (e.target).closest('[data-ap-bank-custom-dep]')) {
      playClick();
      const inputEl = /** @type {HTMLInputElement | null} */ (bodyEl.querySelector('[data-ap-bank-input]'));
      const amount = Math.floor(Number(inputEl ? inputEl.value : state.bankCustomAmount));
      if (!Number.isFinite(amount) || amount <= 0) {
        bus.emit('toast', { text: 'Enter a valid deposit amount ($1 minimum).', tone: 'bad' });
        return;
      }
      state.bankCustomAmount = '';
      if (inputEl) inputEl.value = '';
      bus.emit('bank:deposit', { amount });
      return;
    }

    if (/** @type {Element} */ (e.target).closest('[data-ap-bank-custom-wd]')) {
      playClick();
      const inputEl = /** @type {HTMLInputElement | null} */ (bodyEl.querySelector('[data-ap-bank-input]'));
      const amount = Math.floor(Number(inputEl ? inputEl.value : state.bankCustomAmount));
      if (!Number.isFinite(amount) || amount <= 0) {
        bus.emit('toast', { text: 'Enter a valid withdrawal amount ($1 minimum).', tone: 'bad' });
        return;
      }
      state.bankCustomAmount = '';
      if (inputEl) inputEl.value = '';
      bus.emit('bank:withdraw', { amount });
      return;
    }

    if (/** @type {Element} */ (e.target).closest('[data-ap-atm-nearest]')) {
      playClick();
      locateNearestAtm();
      renderBankTab();
      return;
    }

    const atmPinBtn = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('[data-ap-atm-pin]'));
    if (atmPinBtn) {
      const atm = (/** @type {Array<any>} */ (ATM_LOCATIONS || [])).find((item) => item.id === atmPinBtn.dataset.apAtmPin);
      if (atm) {
        playClick();
        const pinName = atm.shortName || atm.name || 'UCU ATM';
        state.gpsPin = { id: atm.id, name: pinName, x: atm.x, z: atm.z };
        bus.emit('gps:pin', { id: atm.id, name: pinName, x: atm.x, z: atm.z });
        bus.emit('toast', { text: `📍 GPS pinned: ${atm.name}`, tone: 'info' });
        renderBankTab();
      }
      return;
    }

    const atmWarpBtn = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('[data-ap-atm-warp]'));
    if (atmWarpBtn) {
      const atm = (/** @type {Array<any>} */ (ATM_LOCATIONS || [])).find((item) => item.id === atmWarpBtn.dataset.apAtmWarp);
      if (atm) {
        playClick();
        if (state.heatStars > 0) {
          bus.emit('toast', { text: 'Lose your wanted stars (0★) before fast-traveling!', tone: 'bad' });
          return;
        }
        bus.emit('player:teleport', { x: atm.warpX ?? atm.x, z: atm.warpZ ?? atm.z, name: atm.name });
        close();
      }
    }
  });

  function saveProfileUsername(raw) {
    const res = setUsername(raw, { bus });
    state.profile = res;
    state.profileInput = res.username;
    state.net.localName = res.username;
    bus.emit('toast', {
      text: res.isAdmin
        ? `👑 Signed in as ${res.username} (Admin commands unlocked!)`
        : `👤 Username set to ${res.username}`,
      tone: res.isAdmin ? 'good' : 'info',
    });
    renderDavisTab();
  }

  root.addEventListener('input', (e) => {
    const bankInput = /** @type {HTMLInputElement | null} */ (/** @type {Element} */ (e.target).closest('[data-ap-bank-input]'));
    if (bankInput) {
      state.bankCustomAmount = bankInput.value;
      return;
    }
    const profInput = /** @type {HTMLInputElement | null} */ (/** @type {Element} */ (e.target).closest('[data-ap-username-input]'));
    if (profInput) {
      state.profileInput = profInput.value;
    }
  });

  root.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    const profInput = /** @type {HTMLInputElement | null} */ (/** @type {Element} */ (e.target).closest('[data-ap-username-input]'));
    if (profInput) {
      e.preventDefault();
      playClick();
      saveProfileUsername(profInput.value);
    }
  });

  const onKeyDown = (e) => {
    if (isTypingEvent(e) || e.repeat) return;
    if (e.code === 'KeyN') {
      e.preventDefault();
      toggle();
    } else if (e.code === 'Escape' && state.open && !document.querySelector('[data-aggie-modal="open"]')) {
      close();
    }
  };
  window.addEventListener('keydown', onKeyDown);

  let lastMoveRender = 0;
  let lastRenderPx = NaN;
  let lastRenderPz = NaN;
  let lastRenderYaw = NaN;
  const offs = [
    bus.on('wallet:update', (d) => {
      if (!d) return;
      state.wallet = {
        aggieBucks: Number(d.aggieBucks) || 0,
        freeSpins: Number(d.freeSpins) || 0,
        unbankedLoot: Number(d.unbankedLoot) || 0,
      };
      if (state.open) {
        if (state.tab === 'reels') renderWalletStrip();
        else render();
      }
    }),
    bus.on('bank:state', (d) => {
      if (!d || typeof d !== 'object') return;
      state.bank = {
        balance: Math.max(0, Number(d.balance) || 0),
        totalInterestEarned: Math.max(0, Number(d.totalInterestEarned) || 0),
        apyRate: Number.isFinite(Number(d.apyRate)) ? Number(d.apyRate) : state.bank.apyRate,
        nearAtm: Boolean(d.nearAtm),
        nearestAtmId: typeof d.nearestAtmId === 'string' && d.nearestAtmId ? d.nearestAtmId : state.bank.nearestAtmId,
        nearestAtmName: typeof d.nearestAtmName === 'string' && d.nearestAtmName ? d.nearestAtmName : state.bank.nearestAtmName,
        nearestAtmDist: Number.isFinite(Number(d.nearestAtmDist))
          ? Math.max(0, Number(d.nearestAtmDist))
          : state.bank.nearestAtmDist,
        ledger: Array.isArray(d.ledger) ? d.ledger : state.bank.ledger,
      };
      if (state.open) {
        renderWalletStrip();
        if (state.tab === 'bank') renderBankTab();
      }
    }),
    bus.on('inventory:update', (d) => {
      if (Array.isArray(d?.tools)) {
        state.tools = new Set(d.tools);
        if (state.open && state.tab === 'shop') render();
      }
    }),
    bus.on('jackpot:update', (d) => {
      if (Number.isFinite(d?.pot)) {
        state.jackpotPot = d.pot;
        const jpEl = /** @type {HTMLElement} */ (root.querySelector('[data-ap-jackpot]'));
        if (jpEl) jpEl.textContent = fmtMoney(state.jackpotPot);
      }
    }),
    bus.on('buff:nitro', (d) => {
      state.nitro = { active: Boolean(d?.active), secondsLeft: Number(d?.secondsLeft) || 0 };
      if (state.open) {
        renderWalletStrip();
        if (state.tab === 'boosts') render();
      }
    }),
    bus.on('buff:methane', (d) => {
      state.methane = { active: Boolean(d?.active), secondsLeft: Number(d?.secondsLeft) || 0 };
      if (state.open) renderWalletStrip();
    }),
    bus.on('cow:tipped', () => {
      state.stuntStats.cows += 1;
      if (state.open && state.tab === 'davis') renderDavisTab();
    }),
    bus.on('player:move', (d) => {
      if (!d) return;
      if (Number.isFinite(d.x)) state.player.x = d.x;
      if (Number.isFinite(d.z)) state.player.z = d.z;
      if (Number.isFinite(d.yaw)) state.player.yaw = d.yaw;
      if (state.open && (state.tab === 'davis' || state.tab === 'lore' || state.tab === 'bank')) {
        const activeEl = document.activeElement;
        const typingHere = Boolean(activeEl && bodyEl.contains(activeEl) && /^(INPUT|TEXTAREA|SELECT)$/.test(activeEl.tagName));
        if (typingHere) return;
        const moved = !Number.isFinite(lastRenderPx)
          || Math.hypot(state.player.x - lastRenderPx, state.player.z - lastRenderPz) > 1.2
          || Math.abs(state.player.yaw - lastRenderYaw) > 0.14;
        if (!moved) return;
        const now = performance.now();
        if (now - lastMoveRender > 400) {
          lastMoveRender = now;
          lastRenderPx = state.player.x;
          lastRenderPz = state.player.z;
          lastRenderYaw = state.player.yaw;
          if (state.tab === 'davis') renderDavisTab();
          else if (state.tab === 'lore') renderLoreTab();
          else renderBankTab();
        }
      }
    }),
    bus.on('net:peers', (d) => {
      if (!d) return;
      const nextPeers = Array.isArray(d.peers) ? d.peers : [];
      const nextCount = Number(d.peerCount) || 0;
      const nextRoom = d.roomId || state.net.roomId;
      const nextName = d.localName || state.net.localName;
      const nextStatus = d.status || 'solo';
      const changed =
        nextCount !== state.net.peerCount
        || nextStatus !== state.net.status
        || nextRoom !== state.net.roomId
        || nextName !== state.net.localName
        || (nextCount > 0 && nextPeers.length !== state.net.peers.length);
      state.net = {
        peers: nextPeers,
        peerCount: nextCount,
        roomId: nextRoom,
        localName: nextName,
        status: nextStatus,
      };
      if (changed && state.open && state.tab === 'davis') renderDavisTab();
    }),
    bus.on('missions:update', (d) => {
      if (!d) return;
      state.missions = {
        day: d.day || '',
        list: Array.isArray(d.missions) ? d.missions : [],
      };
      if (state.open && state.tab === 'davis') renderDavisTab();
    }),
    bus.on('rank:update', (d) => {
      if (!d) return;
      state.rank = {
        rank: Number(d.rank) || 0,
        name: d.name || 'Freshman',
        xp: Number(d.xp) || 0,
        nextXp: d.nextXp ?? null,
        lootMultiplier: Number(d.lootMultiplier) || 1,
      };
      let credited = false;
      for (let r = 1; r <= state.rank.rank; r++) {
        const rid = `RANK_${r}`;
        if (!state.achievements.unlockedIds.has(rid)) {
          state.achievements.unlockedIds.add(rid);
          credited = true;
        }
      }
      if (credited) saveUnlockedAchievements(state.achievements.unlockedIds);
      if (state.open && (state.tab === 'davis' || state.tab === 'achievements')) render();
    }),
    bus.on('achievement:unlock', (d) => {
      const id = typeof d?.id === 'string' ? d.id : '';
      if (!id) return;
      if (!state.achievements.unlockedIds.has(id)) {
        state.achievements.unlockedIds.add(id);
        saveUnlockedAchievements(state.achievements.unlockedIds);
        state.career.perks = computeTrophyPerks(state.achievements.unlockedIds.size);
      }
      if (state.open && (state.tab === 'achievements' || state.tab === 'garage')) render();
    }),
    bus.on('career:update', (d) => {
      if (!d || typeof d !== 'object') return;
      if (Array.isArray(d.unlockedIds)) {
        state.achievements.unlockedIds = new Set(d.unlockedIds.filter((id) => typeof id === 'string'));
        saveUnlockedAchievements(state.achievements.unlockedIds);
      }
      if (d.stats && typeof d.stats === 'object') {
        state.career.stats = {
          totalCashCracked: Number(d.stats.totalCashCracked) || 0,
          bestStuntCombo: Number(d.stats.bestStuntCombo) || 0,
          totalCowsTipped: Number(d.stats.totalCowsTipped) || 0,
          bikesChopped: Number(d.stats.bikesChopped) || 0,
          eggheadBossesDefeated: Number(d.stats.eggheadBossesDefeated) || 0,
          fiveStarEscapes: Number(d.stats.fiveStarEscapes) || 0,
          sprintsCompleted: Number(d.stats.sprintsCompleted) || 0,
          derbiesWon: Number(d.stats.derbiesWon) || 0,
        };
      }
      state.career.perks = d.perks && typeof d.perks === 'object'
        ? d.perks
        : computeTrophyPerks(state.achievements.unlockedIds.size);
      state.career.dailySpinsClaimable = Boolean(d.dailySpinsClaimable);
      if (typeof d.lastDailySpinDay === 'string') {
        state.career.lastDailySpinDay = d.lastDailySpinDay;
      }
      if (state.open && (state.tab === 'achievements' || state.tab === 'garage')) render();
    }),
    bus.on('sprint:catalog', (d) => {
      if (!d) return;
      if (Array.isArray(d.courses)) {
        state.sprints.courses = d.courses;
      }
      if (d.personalBests && typeof d.personalBests === 'object') {
        Object.assign(state.sprints.personalBests, d.personalBests);
      }
      if (d.lobbyRecords && typeof d.lobbyRecords === 'object') {
        Object.assign(state.sprints.lobbyRecords, d.lobbyRecords);
      }
      if (state.open && state.tab === 'davis') renderDavisTab();
    }),
    bus.on('sprint:state', (d) => {
      state.sprints.activeSprint = d?.active ? { ...d } : null;
      if (state.open && state.tab === 'davis') renderDavisTab();
    }),
    bus.on('sprint:complete', (d) => {
      state.sprints.activeSprint = null;
      if (d?.courseId) {
        const cid = String(d.courseId);
        const ms = Number(d.netTimeMs ?? d.timeMs);
        if (Number.isFinite(ms) && ms > 0) {
          const prev = state.sprints.personalBests[cid];
          if (!prev || ms < prev.timeMs) {
            state.sprints.personalBests[cid] = { timeMs: ms, medal: d.medal };
          }
        }
      }
      if (state.open && state.tab === 'davis') renderDavisTab();
    }),
    bus.on('sprint:remoteRecord', (d) => {
      if (!d?.courseId) return;
      const cid = String(d.courseId);
      const ms = Number(d.bestTimeMs ?? d.timeMs);
      if (!Number.isFinite(ms) || ms <= 0) return;
      const prev = state.sprints.lobbyRecords[cid];
      if (!prev || d.isLobbyRecord || ms < prev.timeMs) {
        state.sprints.lobbyRecords[cid] = {
          timeMs: ms,
          by: d.by || 'Aggie',
          medal: d.medal,
        };
      }
      if (state.open && state.tab === 'davis') renderDavisTab();
    }),
    bus.on('campusEvent:state', (d) => {
      state.sprints.activeEvent = d?.active ? { ...d } : null;
      if (state.open && state.tab === 'davis') renderDavisTab();
    }),
    bus.on('egghead:visitedProgress', (d) => {
      if (Number.isFinite(d?.visited)) {
        state.achievements.eggheadsVisitedMask = Math.max(0, Math.min(ALL_SEALS_MASK, Math.round(d.visited)));
        if (state.achievements.eggheadsVisitedMask === ALL_SEALS_MASK && !state.achievements.unlockedIds.has('EGGHEAD_PILGRIM')) {
          state.achievements.unlockedIds.add('EGGHEAD_PILGRIM');
          saveUnlockedAchievements(state.achievements.unlockedIds);
        }
        if (state.open && (state.tab === 'davis' || state.tab === 'achievements')) render();
      }
    }),
    bus.on('egghead:sealProgress', (d) => {
      if (Number.isFinite(d?.seals)) {
        const mask = Math.max(0, Math.min(ALL_SEALS_MASK, Math.round(d.seals)));
        state.achievements.eggheadSealsMask = mask;
        state.achievements.eggheadsVisitedMask |= mask;
        if (mask > 0 && !state.achievements.unlockedIds.has('SECRET_2AM_EGGHEAD')) {
          state.achievements.unlockedIds.add('SECRET_2AM_EGGHEAD');
          saveUnlockedAchievements(state.achievements.unlockedIds);
        }
        if (state.open && (state.tab === 'davis' || state.tab === 'achievements')) render();
      }
    }),
    bus.on('egghead:bossState', (d) => {
      if (Number.isFinite(d?.seals)) {
        state.achievements.eggheadSealsMask = Math.max(0, Math.min(ALL_SEALS_MASK, Math.round(d.seals)));
        state.achievements.eggheadsVisitedMask |= state.achievements.eggheadSealsMask;
      }
      if (d?.defeated && d?.isFinal && !state.achievements.unlockedIds.has('EGGHEAD_PANTHEON_CONQUEROR')) {
        state.achievements.unlockedIds.add('EGGHEAD_PANTHEON_CONQUEROR');
        saveUnlockedAchievements(state.achievements.unlockedIds);
      }
      if (state.open && (state.tab === 'davis' || state.tab === 'achievements')) render();
    }),
    bus.on('buildings:progress', (d) => {
      const cnt = Number(d?.count) || 0;
      state.achievements.buildingsInteracted = Math.max(0, cnt);
      if (Number.isFinite(d?.total)) state.achievements.buildingsTotal = Number(d.total);
      if (Array.isArray(d?.catalog) && d.catalog.length > 0) {
        state.landmarksExplorer.catalog = d.catalog;
      }
      if (Array.isArray(d?.interactedIds)) {
        state.landmarksExplorer.interactedIds = new Set(d.interactedIds.filter((id) => typeof id === 'string'));
      }
      let credited = false;
      for (const tier of [5, 15, 30, 60]) {
        const aid = `CAMPUS_ARCHITECT_${tier}`;
        if (cnt >= tier && !state.achievements.unlockedIds.has(aid)) {
          state.achievements.unlockedIds.add(aid);
          credited = true;
        }
      }
      if (credited) saveUnlockedAchievements(state.achievements.unlockedIds);
      if (state.open && (state.tab === 'achievements' || state.tab === 'davis')) render();
    }),
    bus.on('audio:mute', (d) => {
      if (typeof d?.muted === 'boolean') {
        state.muted = d.muted;
        if (state.open && state.tab === 'davis') renderDavisTab();
      }
    }),
    bus.on('ui:navPrefs', (d) => {
      if (!d) return;
      let changed = false;
      if (typeof d.showWaypoints === 'boolean' && d.showWaypoints !== state.navPrefs.showWaypoints) {
        state.navPrefs.showWaypoints = d.showWaypoints;
        changed = true;
      }
      if (typeof d.showArrow === 'boolean' && d.showArrow !== state.navPrefs.showArrow) {
        state.navPrefs.showArrow = d.showArrow;
        changed = true;
      }
      if (changed && state.open && state.tab === 'davis') renderDavisTab();
    }),
    bus.on('profile:update', (d) => {
      if (!d || typeof d.username !== 'string' || !d.username) return;
      const isAdm = Boolean(d.isAdmin && isAdminUsername(d.username));
      state.profile = { username: d.username, isAdmin: isAdm };
      state.profileInput = d.username;
      state.net.localName = d.username;
      if (state.open && state.tab === 'davis') renderDavisTab();
    }),
    bus.on('heat:change', (d) => {
      const next = Math.max(0, Number(d?.stars) || 0);
      if (next !== state.heatStars) {
        state.heatStars = next;
        if (state.open && state.tab === 'davis') renderDavisTab();
        else if (state.open && state.tab === 'lore') renderLoreTab();
        else if (state.open && state.tab === 'bank') renderBankTab();
      }
    }),
    bus.on('gps:pin', (d) => {
      state.gpsPin = d && Number.isFinite(Number(d.x)) && Number.isFinite(Number(d.z))
        ? { id: d.id || 'custom', name: d.name || 'Waypoint', x: Number(d.x), z: Number(d.z) }
        : null;
      if (state.open && state.tab === 'davis') renderDavisTab();
      else if (state.open && state.tab === 'lore') renderLoreTab();
      else if (state.open && state.tab === 'bank') renderBankTab();
    }),
    bus.on('garage:update', (d) => {
      if (!d) return;
      if (Array.isArray(d.ownedBikes)) state.garage.ownedBikes = new Set(d.ownedBikes);
      if (typeof d.equippedBike === 'string') state.garage.equippedBike = d.equippedBike;
      if (d.ownedCosmetics && typeof d.ownedCosmetics === 'object') {
        if (Array.isArray(d.ownedCosmetics.bike)) state.garage.ownedCosmetics.bike = new Set(d.ownedCosmetics.bike);
        if (Array.isArray(d.ownedCosmetics.hoodie)) state.garage.ownedCosmetics.hoodie = new Set(d.ownedCosmetics.hoodie);
        if (Array.isArray(d.ownedCosmetics.accessories)) state.garage.ownedCosmetics.accessories = new Set(d.ownedCosmetics.accessories);
        if (Array.isArray(d.ownedCosmetics.underglow)) state.garage.ownedCosmetics.underglow = new Set(d.ownedCosmetics.underglow);
      }
      if (typeof d.bikeColor === 'string') state.garage.bikeColor = d.bikeColor;
      if (typeof d.hoodieColor === 'string') state.garage.hoodieColor = d.hoodieColor;
      if (typeof d.accessory === 'string') state.garage.accessory = d.accessory;
      if (typeof d.underglowColor === 'string') state.garage.underglowColor = d.underglowColor;
      if (state.open && state.tab === 'garage') renderGarageTab();
    }),
    bus.on('lore:update', (d) => {
      if (!d) return;
      if (Array.isArray(d.unlockedIds)) state.lore.unlockedIds = new Set(d.unlockedIds);
      state.lore.count = Number.isFinite(Number(d.count)) ? Number(d.count) : state.lore.unlockedIds.size;
      if (Number.isFinite(Number(d.total))) state.lore.total = Number(d.total);
      if (state.lore.count >= state.lore.total && state.lore.total > 0 && !state.achievements.unlockedIds.has('DAVIS_HISTORIAN')) {
        state.achievements.unlockedIds.add('DAVIS_HISTORIAN');
        saveUnlockedAchievements(state.achievements.unlockedIds);
      }
      if (state.open && (state.tab === 'lore' || state.tab === 'achievements')) render();
    }),
    bus.on('lore:discovered', (d) => {
      if (d?.entry?.id) {
        state.lore.unlockedIds.add(d.entry.id);
        state.lore.count = state.lore.unlockedIds.size;
        if (state.open && state.tab === 'lore') renderLoreTab();
      }
    }),
    bus.on('radio:state', (d) => {
      if (!d) return;
      state.radio = {
        playing: Boolean(d.enabled ?? d.playing ?? d.active ?? d.isPlaying),
        mode: d.mode || 'AUTO',
        trackName: d.trackName || d.track || d.title || 'KDVS 90.3 FM',
        isLiveStream: Boolean(d.isLiveStream),
        streamStatus: typeof d.streamStatus === 'string' ? d.streamStatus : '',
      };
      if (state.open && state.tab === 'davis') renderDavisTab();
    }),
    bus.on('toy:token', (d) => {
      const next = Number(d?.totalCollected ?? d?.total ?? d?.tokensCollected ?? d?.count);
      state.stuntStats.tokens = Number.isFinite(next)
        ? Math.max(0, Math.round(next))
        : state.stuntStats.tokens + 1;
      if (state.open && state.tab === 'davis') renderDavisTab();
    }),
    bus.on('stunt:trick', (d) => {
      const pts = Number(d?.points) || 0;
      if (pts > 0) {
        state.stuntStats.points += pts;
        if (state.open && state.tab === 'davis') renderDavisTab();
      }
    }),
    bus.on('phone:toggle', () => toggle()),
    bus.on('phone:open', (d) => open(d?.tab)),
    bus.on('atm:open', () => open('bank')),
    bus.on('reels:open', () => open('reels')),
  ];

  bus.emit('egghead:requestProgress', {});
  bus.emit('career:requestState', {});
  bus.emit('sprint:requestState', {});
  bus.emit('bank:requestState', {});
  render();

  return {
    toggle,
    open,
    close,
    isOpen,
    dispose() {
      window.removeEventListener('keydown', onKeyDown);
      offs.forEach((f) => f());
      bodyEl.classList.remove('ap-body--reels');
      if (reels.isMounted()) reels.unmount();
      reels.dispose();
      root.remove();
    },
  };
}
