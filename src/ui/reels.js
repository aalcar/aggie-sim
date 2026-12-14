/**
 * Aggie Reels (`src/ui/reels.js`) — Vertical short-form UC Davis video feed for AggiePhone.
 * Zero-waste architecture: at most ONE requestAnimationFrame loop runs only while mounted,
 * visible, and drawing the active canvas slide, with a ±1 off-screen canvas memory window.
 * Supports 12-from-50 shuffled deck rotation, 16 procedural scenes, and live WebGL
 * MediaRecorder capture with automatic 216x384 snapshot fallback.
 */
import { DavisBus } from '../../contracts/WORLD_CONTRACT.js';
import { STYLE_GUIDE } from '../../contracts/STYLE_GUIDE.js';
import { AGGIE_REELS_POOL } from './reels_pool.js';
import { loadUsername } from './profile.js';

export { AGGIE_REELS_POOL };
export const AGGIE_REELS_SEED = AGGIE_REELS_POOL;

const STYLE_ID = 'aggie-reels-styles';
const STORAGE_KEY = 'davisSim.reels.v1';
const ROTATION_BATCH_SIZE = 12;
const CLIP_DURATION_MS = 3400;
const SNAPSHOT_INTERVAL_MS = 280;
const MAX_SNAPSHOTS = 12;
const MAX_USER_CLIPS = 5;
const STAGE_W = 270;
const STAGE_H = 480;
const SNAP_W = 216;
const SNAP_H = 384;

const POOL_IDS = AGGIE_REELS_POOL.map((r) => r.id);
const POOL_BY_ID = new Map(AGGIE_REELS_POOL.map((r) => [r.id, r]));

/**
 * @typedef {{ user: string, text: string, time: string }} ReelComment
 * @typedef {{ label: string, kind: string, payload: Record<string, unknown> }} ReelCta
 * @typedef {{
 *   id: string,
 *   handle: string,
 *   avatar: string,
 *   badge: string,
 *   verified: boolean,
 *   caption: string,
 *   music: string,
 *   baseLikes: number,
 *   sceneKind: string,
 *   accent: string,
 *   palette?: readonly [string, string, string],
 *   hudTag?: string,
 *   kineticHook?: string,
 *   seed?: number,
 *   cta: ReelCta,
 *   seedComments: readonly ReelComment[],
 *   isUserClip?: boolean,
 *   videoUrl?: string,
 *   mimeType?: string,
 *   snapshots?: HTMLCanvasElement[],
 * }} ReelItem
 * @typedef {{
 *   liked: Record<string, boolean>,
 *   comments: Record<string, ReelComment[]>,
 *   deckOrder: string[],
 *   deckCursor: number,
 * }} PersistedReelsState
 */

/** @param {unknown} str */
function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** @param {string} name */
function toReelHandle(name) {
  const slug = String(name || 'you_aggie')
    .trim()
    .replace(/^@+/, '')
    .replace(/[^a-zA-Z0-9_.]/g, '_')
    .slice(0, 22);
  return `@${slug || 'you_aggie'}`;
}

/** @param {number} n */
function fmtCount(n) {
  const num = Math.max(0, Math.round(Number(n) || 0));
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(num);
}

/**
 * @template T
 * @param {readonly T[]} arr
 * @returns {T[]}
 */
function fisherYatesShuffle(arr) {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

/** @param {unknown} order @returns {order is string[]} */
function isValidDeckOrder(order) {
  if (!Array.isArray(order) || order.length !== POOL_IDS.length) return false;
  const seen = new Set();
  for (let i = 0; i < order.length; i++) {
    const id = order[i];
    if (typeof id !== 'string' || !POOL_BY_ID.has(id) || seen.has(id)) return false;
    seen.add(id);
  }
  return seen.size === POOL_IDS.length;
}

/** @returns {PersistedReelsState} */
function loadPersistedState() {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = { liked: {}, comments: {}, deckOrder: fisherYatesShuffle(POOL_IDS), deckCursor: 0 };
      savePersistedState(fresh);
      return fresh;
    }
    const parsed = JSON.parse(raw);
    const liked = parsed && typeof parsed.liked === 'object' && parsed.liked !== null ? parsed.liked : {};
    const comments = parsed && typeof parsed.comments === 'object' && parsed.comments !== null ? parsed.comments : {};
    const validDeck = isValidDeckOrder(parsed?.deckOrder);
    const deckOrder = validDeck ? [...parsed.deckOrder] : fisherYatesShuffle(POOL_IDS);
    const rawCursor = Number(parsed?.deckCursor);
    const validCursor = validDeck && Number.isInteger(rawCursor) && rawCursor >= 0 && rawCursor < POOL_IDS.length;
    const deckCursor = validCursor ? rawCursor : 0;
    const state = { liked, comments, deckOrder, deckCursor };
    if (!validDeck || !validCursor) savePersistedState(state);
    return state;
  } catch {
    return { liked: {}, comments: {}, deckOrder: fisherYatesShuffle(POOL_IDS), deckCursor: 0 };
  }
}

/** @param {PersistedReelsState} state */
function savePersistedState(state) {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* ignore storage quota / private mode errors */
  }
}

function injectStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const t = STYLE_GUIDE.uiTokens;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    .ar-shell {
      position: relative;
      width: 100%;
      flex: 1 1 auto;
      height: 480px;
      min-height: 440px;
      max-height: 100%;
      display: flex;
      flex-direction: column;
      background: #070b14;
      border-radius: 16px;
      overflow: hidden;
      font-family: ${t.fontFamily};
      color: ${t.textPrimary};
      border: 1px solid rgba(255, 255, 255, 0.12);
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08);
    }
    .ar-feed {
      flex: 1 1 0;
      width: 100%;
      min-height: 0;
      overflow-y: auto;
      scroll-snap-type: y mandatory;
      scrollbar-width: none;
      position: relative;
    }
    .ar-feed::-webkit-scrollbar { display: none; }
    .ar-topbar {
      position: absolute;
      top: 10px;
      left: 10px;
      right: 10px;
      z-index: 12;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      pointer-events: none;
    }
    .ar-topbar-left, .ar-topbar-right {
      display: flex;
      align-items: center;
      gap: 4px;
      pointer-events: auto;
    }
    .ar-badge {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 4px 8px;
      border-radius: 999px;
      background: rgba(7, 11, 20, 0.72);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      border: 1px solid rgba(255, 255, 255, 0.16);
      font-size: 9.5px;
      font-weight: 800;
      letter-spacing: 0.04em;
      color: #fff;
      white-space: nowrap;
    }
    .ar-counter {
      font-size: 9.5px;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      padding: 4px 7px;
      border-radius: 999px;
      background: rgba(7, 11, 20, 0.65);
      border: 1px solid rgba(255, 255, 255, 0.14);
      color: ${t.accentGoldCss};
      white-space: nowrap;
    }
    .ar-rec-btn {
      border: 1px solid rgba(255, 69, 58, 0.55);
      background: rgba(20, 10, 14, 0.78);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      color: #fff;
      font-family: inherit;
      font-size: 10px;
      font-weight: 800;
      padding: 4px 8px;
      border-radius: 999px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      white-space: nowrap;
      transition: transform 0.12s ease, background 0.15s ease, box-shadow 0.15s ease;
    }
    .ar-rec-btn:hover { background: rgba(255, 69, 58, 0.28); }
    .ar-rec-btn:active { transform: scale(0.95); }
    .ar-rec-btn.is-recording {
      background: rgba(255, 69, 58, 0.9);
      border-color: #ff9f97;
      color: #fff;
      box-shadow: 0 0 14px rgba(255, 69, 58, 0.65);
      animation: arPulse 0.9s ease-in-out infinite;
    }
    .ar-nav-btn {
      width: 24px;
      height: 24px;
      border-radius: 50%;
      border: 1px solid rgba(255, 255, 255, 0.18);
      background: rgba(7, 11, 20, 0.72);
      color: ${t.textPrimary};
      font-size: 10px;
      font-weight: 700;
      cursor: pointer;
      display: grid;
      place-items: center;
      transition: background 0.14s ease, opacity 0.14s ease, transform 0.12s ease;
    }
    .ar-nav-btn:hover:not(:disabled) { background: rgba(255, 191, 0, 0.25); color: ${t.accentGoldCss}; }
    .ar-nav-btn:active:not(:disabled) { transform: scale(0.92); }
    .ar-nav-btn:disabled { opacity: 0.35; cursor: default; }
    .ar-rotate-btn {
      border-color: rgba(255, 191, 0, 0.4);
      color: ${t.accentGoldCss};
      font-size: 11px;
    }
    .ar-slide {
      height: 100%;
      min-height: 100%;
      scroll-snap-align: start;
      scroll-snap-stop: always;
      position: relative;
      overflow: hidden;
      background: #070b14;
      user-select: none;
    }
    .ar-stage {
      position: absolute;
      inset: 0;
      cursor: pointer;
    }
    .ar-canvas, .ar-video {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .ar-watermark {
      position: absolute;
      top: 44px;
      left: 12px;
      z-index: 4;
      pointer-events: none;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 2px 7px;
      border-radius: 6px;
      background: rgba(2, 40, 81, 0.45);
      border: 1px solid rgba(255, 191, 0, 0.25);
      font-size: 9px;
      font-weight: 700;
      letter-spacing: 0.08em;
      color: rgba(255, 255, 255, 0.75);
      text-transform: uppercase;
    }
    .ar-watermark-dot {
      width: 5px;
      height: 5px;
      border-radius: 50%;
      background: ${t.accentGoldCss};
    }
    .ar-rail {
      position: absolute;
      right: 9px;
      bottom: 18px;
      z-index: 8;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 11px;
    }
    .ar-action {
      border: none;
      background: transparent;
      color: #fff;
      font-family: inherit;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 2px;
      padding: 0;
      transition: transform 0.14s ease;
    }
    .ar-action:active { transform: scale(0.9); }
    .ar-action-orb {
      width: 38px;
      height: 38px;
      border-radius: 50%;
      background: rgba(7, 11, 20, 0.58);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      border: 1px solid rgba(255, 255, 255, 0.16);
      display: grid;
      place-items: center;
      font-size: 16px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.35);
      transition: background 0.15s ease, border-color 0.15s ease, transform 0.15s ease;
    }
    .ar-action:hover .ar-action-orb {
      background: rgba(255, 255, 255, 0.18);
      transform: translateY(-1px);
    }
    .ar-action.is-liked .ar-action-orb {
      background: rgba(255, 69, 58, 0.25);
      border-color: rgba(255, 69, 58, 0.7);
      box-shadow: 0 0 14px rgba(255, 69, 58, 0.45);
    }
    .ar-action-count {
      font-size: 10px;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      text-shadow: 0 1px 4px rgba(0, 0, 0, 0.9);
      color: rgba(255, 255, 255, 0.92);
    }
    .ar-disc {
      width: 34px;
      height: 34px;
      border-radius: 50%;
      background: radial-gradient(circle at center, #ffbf00 0 5px, #111827 6px 10px, #273244 11px 12px, #0b101b 13px);
      border: 2px solid rgba(255, 255, 255, 0.28);
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.5);
      display: grid;
      place-items: center;
      font-size: 8px;
    }
    .ar-slide.is-active .ar-disc {
      animation: arSpin 4.2s linear infinite;
    }
    .ar-meta {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      z-index: 6;
      padding: 46px 56px 15px 12px;
      background: linear-gradient(180deg, rgba(7, 11, 20, 0) 0%, rgba(7, 11, 20, 0.68) 42%, rgba(7, 11, 20, 0.94) 100%);
      pointer-events: none;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .ar-author-row {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }
    .ar-avatar {
      width: 26px;
      height: 26px;
      border-radius: 50%;
      background: rgba(2, 40, 81, 0.9);
      border: 1.5px solid ${t.accentGoldCss};
      display: grid;
      place-items: center;
      font-size: 14px;
      flex-shrink: 0;
    }
    .ar-handle {
      font-size: 12.5px;
      font-weight: 800;
      color: #fff;
      text-shadow: 0 1px 4px rgba(0, 0, 0, 0.85);
    }
    .ar-verified {
      display: inline-grid;
      place-items: center;
      width: 14px;
      height: 14px;
      border-radius: 50%;
      background: ${t.accentGoldCss};
      color: #022851;
      font-size: 9px;
      font-weight: 900;
      flex-shrink: 0;
    }
    .ar-verified--blue {
      background: #38bdf8;
      color: #071324;
    }
    .ar-role-pill {
      font-size: 9.5px;
      font-weight: 700;
      padding: 2px 6px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.14);
      border: 1px solid rgba(255, 255, 255, 0.2);
      color: rgba(255, 255, 255, 0.9);
    }
    .ar-caption {
      font-size: 12px;
      font-weight: 600;
      line-height: 1.32;
      color: rgba(255, 255, 255, 0.95);
      text-shadow: 0 1px 5px rgba(0, 0, 0, 0.9);
    }
    .ar-music {
      display: flex;
      align-items: center;
      gap: 5px;
      overflow: hidden;
      font-size: 10.5px;
      font-weight: 600;
      color: rgba(255, 255, 255, 0.82);
    }
    .ar-music-track {
      white-space: nowrap;
      overflow: hidden;
      flex: 1;
      mask-image: linear-gradient(90deg, #000 84%, transparent);
      -webkit-mask-image: linear-gradient(90deg, #000 84%, transparent);
    }
    .ar-slide.is-active .ar-music-inner {
      display: inline-block;
      animation: arMarquee 10s linear infinite;
    }
    .ar-cta-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      margin-top: 2px;
    }
    .ar-cta-btn {
      pointer-events: auto;
      border: 1px solid rgba(255, 191, 0, 0.55);
      background: linear-gradient(135deg, rgba(255, 191, 0, 0.94), rgba(255, 165, 0, 0.9));
      color: #07101e;
      font-family: inherit;
      font-size: 11px;
      font-weight: 800;
      padding: 6px 11px;
      border-radius: 10px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      box-shadow: 0 4px 14px rgba(255, 191, 0, 0.28);
      transition: transform 0.12s ease, filter 0.14s ease;
    }
    .ar-cta-btn:hover { filter: brightness(1.07); }
    .ar-cta-btn:active { transform: scale(0.96); }
    .ar-rotate-end-btn {
      pointer-events: auto;
      border: 1px solid rgba(255, 191, 0, 0.5);
      background: rgba(7, 15, 32, 0.86);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      color: ${t.accentGoldCss};
      font-family: inherit;
      font-size: 10.5px;
      font-weight: 800;
      padding: 6px 10px;
      border-radius: 10px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      transition: transform 0.12s ease, background 0.14s ease;
    }
    .ar-rotate-end-btn:hover { background: rgba(255, 191, 0, 0.2); }
    .ar-rotate-end-btn:active { transform: scale(0.96); }
    .ar-progress {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      height: 2px;
      z-index: 9;
      background: rgba(255, 255, 255, 0.14);
      pointer-events: none;
    }
    .ar-progress-bar {
      width: 0%;
      height: 100%;
      background: linear-gradient(90deg, ${t.accentGoldCss}, #fef08a);
      box-shadow: 0 0 8px rgba(255, 191, 0, 0.75);
    }
    .ar-slide.is-active .ar-progress-bar {
      animation: arProgressSweep 7.2s linear infinite;
    }
    .ar-heart-burst {
      position: absolute;
      z-index: 15;
      pointer-events: none;
      font-size: 56px;
      transform: translate(-50%, -50%) scale(0.4);
      filter: drop-shadow(0 6px 18px rgba(255, 69, 58, 0.7));
      animation: arHeartBurst 0.72s cubic-bezier(0.18, 0.89, 0.32, 1.28) forwards;
    }
    .ar-comments-backdrop {
      position: absolute;
      inset: 0;
      z-index: 20;
      background: rgba(4, 7, 14, 0.58);
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.2s ease;
    }
    .ar-comments-backdrop.is-open {
      opacity: 1;
      pointer-events: auto;
    }
    .ar-comments-sheet {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      z-index: 21;
      max-height: 74%;
      display: flex;
      flex-direction: column;
      border-radius: 18px 18px 0 0;
      background: rgba(11, 17, 30, 0.96);
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      border-top: 1px solid rgba(255, 255, 255, 0.18);
      transform: translateY(104%);
      transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
      box-shadow: 0 -14px 36px rgba(0, 0, 0, 0.65);
    }
    .ar-comments-sheet.is-open {
      transform: translateY(0);
    }
    .ar-sheet-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 10px 13px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
      font-size: 12px;
      font-weight: 800;
    }
    .ar-sheet-close {
      width: 26px;
      height: 26px;
      border-radius: 50%;
      border: 1px solid rgba(255, 255, 255, 0.16);
      background: rgba(255, 255, 255, 0.08);
      color: #fff;
      cursor: pointer;
      display: grid;
      place-items: center;
      font-size: 12px;
    }
    .ar-sheet-close:hover { background: rgba(255, 255, 255, 0.18); }
    .ar-sheet-list {
      flex: 1;
      overflow-y: auto;
      padding: 10px 13px;
      display: flex;
      flex-direction: column;
      gap: 9px;
      min-height: 120px;
    }
    .ar-comment-item {
      display: flex;
      flex-direction: column;
      gap: 2px;
      padding: 7px 9px;
      border-radius: 10px;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.08);
    }
    .ar-comment-meta {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      font-size: 10.5px;
      font-weight: 700;
      color: ${t.accentGoldCss};
    }
    .ar-comment-time { color: ${t.textMuted}; font-weight: 600; font-size: 9.5px; }
    .ar-comment-text { font-size: 11.5px; line-height: 1.32; color: ${t.textPrimary}; }
    .ar-sheet-form {
      display: flex;
      gap: 6px;
      padding: 9px 11px 11px;
      border-top: 1px solid rgba(255, 255, 255, 0.1);
      background: rgba(0, 0, 0, 0.25);
    }
    .ar-sheet-input {
      flex: 1;
      min-width: 0;
      border-radius: 999px;
      border: 1px solid rgba(255, 255, 255, 0.18);
      background: rgba(255, 255, 255, 0.08);
      color: #fff;
      font-family: inherit;
      font-size: 11.5px;
      padding: 7px 11px;
      outline: none;
    }
    .ar-sheet-input:focus { border-color: ${t.accentGoldCss}; }
    .ar-sheet-post {
      border: none;
      border-radius: 999px;
      padding: 7px 13px;
      background: ${t.accentGoldCss};
      color: #07101e;
      font-family: inherit;
      font-size: 11.5px;
      font-weight: 800;
      cursor: pointer;
    }
    .ar-sheet-post:hover { filter: brightness(1.08); }
    @keyframes arSpin {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }
    @keyframes arMarquee {
      0% { transform: translateX(0%); }
      75% { transform: translateX(-28%); }
      100% { transform: translateX(0%); }
    }
    @keyframes arPulse {
      0%, 100% { transform: scale(1); }
      50% { transform: scale(1.04); }
    }
    @keyframes arProgressSweep {
      0% { width: 0%; opacity: 0.75; }
      50% { width: 52%; opacity: 1; }
      100% { width: 100%; opacity: 0.82; }
    }
    @keyframes arHeartBurst {
      0% { opacity: 0; transform: translate(-50%, -50%) scale(0.35) rotate(-12deg); }
      28% { opacity: 1; transform: translate(-50%, -62%) scale(1.18) rotate(6deg); }
      65% { opacity: 0.95; transform: translate(-50%, -84%) scale(1) rotate(-4deg); }
      100% { opacity: 0; transform: translate(-50%, -128%) scale(1.28) rotate(4deg); }
    }
  `;
  document.head.appendChild(style);
}

/* ---------- Procedural 270x480 UC Davis Reel Canvas Renderers ---------- */

/**
 * @param {ReelItem | undefined} reel
 * @param {string} d0
 * @param {string} d1
 * @param {string} d2
 * @returns {readonly [string, string, string]}
 */
function getPalette(reel, d0, d1, d2) {
  const p = reel?.palette;
  if (Array.isArray(p) && p.length >= 3) return [p[0], p[1], p[2]];
  return [d0, d1, d2];
}

/** @param {ReelItem | undefined} reel */
function getSeed(reel) {
  return Number.isFinite(Number(reel?.seed)) ? Number(reel?.seed) : 101;
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} w
 * @param {number} h
 * @param {string} topColor
 * @param {string} midColor
 * @param {string} botColor
 */
function drawGradientBg(ctx, w, h, topColor, midColor, botColor) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, topColor);
  g.addColorStop(0.55, midColor);
  g.addColorStop(1, botColor);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} w
 * @param {number} h
 * @param {string} label
 * @param {string} accent
 * @param {number} t
 */
function drawHudTag(ctx, w, h, label, accent, t) {
  ctx.save();
  ctx.fillStyle = 'rgba(7, 11, 20, 0.58)';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1;
  const boxW = Math.min(w - 28, label.length * 6.3 + 22);
  const bx = 14;
  const by = h - 166;
  ctx.beginPath();
  ctx.roundRect(bx, by, boxW, 20, 99);
  ctx.fill();
  ctx.stroke();

  const pulse = 0.55 + 0.45 * Math.sin(t * 5);
  ctx.fillStyle = accent;
  ctx.globalAlpha = pulse;
  ctx.beginPath();
  ctx.arc(bx + 10, by + 10, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 9.5px Inter, sans-serif';
  ctx.fillText(label, bx + 18, by + 13.5);
  ctx.restore();
}

/**
 * Punchy Shorts-style kinetic title overlay above the scene focal zone.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} w
 * @param {number} _h
 * @param {string | undefined} text
 * @param {string} accent
 * @param {number} t
 * @param {number} seed
 */
function drawKineticHook(ctx, w, _h, text, accent, t, seed) {
  if (!text) return;
  ctx.save();
  const yBob = Math.sin(t * 3.1 + seed * 0.7) * 2.2;
  const scale = 1 + Math.sin(t * 4.2 + seed) * 0.025;
  const cx = w * 0.5;
  const cy = 126 + yBob;
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  const fontSize = text.length > 22 ? 11 : 12.5;
  ctx.font = `900 ${fontSize}px Inter, sans-serif`;
  const textW = Math.min(w - 34, ctx.measureText(text).width);
  const pillW = textW + 22;
  const pillH = 24;

  ctx.fillStyle = 'rgba(7, 11, 20, 0.72)';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(-pillW * 0.5, -pillH * 0.5, pillW, pillH, 8);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(text, 0, 0.5, w - 42);

  // Small accent underline tick
  ctx.fillStyle = accent;
  ctx.fillRect(-pillW * 0.25, pillH * 0.5 - 2, pillW * 0.5, 2);
  ctx.restore();
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} w
 * @param {number} h
 * @param {number} t
 * @param {ReelItem} reel
 */
function drawBikeCircleScene(ctx, w, h, t, reel) {
  const [c0, c1, c2] = getPalette(reel, '#10203a', '#1b2738', '#141923');
  const seed = getSeed(reel);
  drawGradientBg(ctx, w, h, c0, c1, c2);
  const cx = w * 0.5;
  const cy = h * 0.47;

  // Asphalt apron & green UC Davis bike lane ring
  ctx.fillStyle = '#252b36';
  ctx.beginPath();
  ctx.arc(cx, cy, 120, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#2e8b57';
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.arc(cx, cy, 84, 0, Math.PI * 2);
  ctx.stroke();

  // Dashed lane ring
  ctx.save();
  ctx.setLineDash([10, 10]);
  ctx.lineDashOffset = -t * (42 + (seed % 5) * 6);
  ctx.strokeStyle = reel.accent || 'rgba(255, 191, 0, 0.72)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 84, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Central green island + oak canopy
  ctx.fillStyle = '#4c7a3f';
  ctx.beginPath();
  ctx.arc(cx, cy, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2f5c39';
  ctx.beginPath();
  ctx.arc(cx, cy, 26, 0, Math.PI * 2);
  ctx.fill();

  // Orbiting commuters
  const colors = ['#38bdf8', '#f472b6', '#a7f3d0', '#fb923c', '#facc15', '#c084fc'];
  const riders = 5 + (seed % 2);
  const dir = seed % 2 === 0 ? 1 : -1;
  for (let i = 0; i < riders; i++) {
    const ang = dir * t * (1.25 + (seed % 3) * 0.18) + (i * Math.PI * 2) / riders + seed;
    const r = 72 + (i % 2) * 18;
    const bx = cx + Math.cos(ang) * r;
    const by = cy + Math.sin(ang) * r;
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(ang + Math.PI / 2);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-10, -2, 20, 4);
    ctx.fillStyle = colors[(i + seed) % colors.length];
    ctx.beginPath();
    ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Hero fixed-gear barspin wheel & spinning handlebars
  ctx.save();
  ctx.translate(cx, cy + 88);
  const wheelSpin = t * (7.5 + (seed % 4));
  ctx.strokeStyle = reel.accent || '#FFBF00';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 25, 0, Math.PI * 2);
  ctx.stroke();
  for (let s = 0; s < 6; s++) {
    const sa = wheelSpin + (s * Math.PI) / 3;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(sa) * 23, Math.sin(sa) * 23);
    ctx.stroke();
  }
  ctx.rotate(t * (6.5 + (seed % 3)));
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-22, -4);
  ctx.lineTo(22, -4);
  ctx.stroke();
  ctx.restore();

  drawKineticHook(ctx, w, h, reel.kineticHook, reel.accent, t, seed);
  drawHudTag(ctx, w, h, reel.hudTag || 'SILO CIRCLE · 3X BARSPIN', reel.accent || '#FFBF00', t);
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} w
 * @param {number} h
 * @param {number} t
 * @param {ReelItem} reel
 */
function drawRailGrindScene(ctx, w, h, t, reel) {
  const [c0, c1, c2] = getPalette(reel, '#081d2d', '#14324a', '#09111c');
  const seed = getSeed(reel);
  const accent = reel.accent || '#00E5FF';
  drawGradientBg(ctx, w, h, c0, c1, c2);

  // Subtle architectural grid lines
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 6; i++) {
    const gy = 130 + i * 42;
    ctx.beginPath();
    ctx.moveTo(12, gy);
    ctx.lineTo(w - 12, gy - 20);
    ctx.stroke();
  }

  // Diagonal brutalist steps / planter ledge
  const steps = 6;
  for (let i = 0; i < steps; i++) {
    const sx = 24 + i * 38;
    const sy = 195 + i * 26;
    ctx.fillStyle = i % 2 === 0 ? '#334155' : '#475569';
    ctx.fillRect(sx, sy, 52, 220 - i * 18);
  }

  // Brushed steel grind rail
  const rx0 = 22;
  const ry0 = 176;
  const rx1 = w - 20;
  const ry1 = 318;
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(rx0, ry0);
  ctx.lineTo(rx1, ry1);
  ctx.stroke();

  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(rx0, ry0 - 2);
  ctx.lineTo(rx1, ry1 - 2);
  ctx.stroke();

  // Grinding BMX bike sliding down the rail
  const prog = ((t * 0.58 + (seed % 7) * 0.11) % 1);
  const bx = rx0 + (rx1 - rx0) * prog;
  const by = ry0 + (ry1 - ry0) * prog - 14;
  const angle = Math.atan2(ry1 - ry0, rx1 - rx0) + Math.sin(t * 14 + seed) * 0.06;

  // Sparks flying behind rear peg
  for (let s = 0; s < 10; s++) {
    const sp = ((t * 4.5 + s * 0.23 + seed) % 1);
    const sx = bx - 8 - sp * (36 + (s % 4) * 10);
    const sy = by + 10 - Math.sin(sp * Math.PI) * (16 + (s % 3) * 8);
    ctx.fillStyle = s % 2 === 0 ? '#FFBF00' : accent;
    ctx.globalAlpha = Math.max(0, 1 - sp);
    ctx.beginPath();
    ctx.arc(sx, sy, 2.2 + (s % 2), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.save();
  ctx.translate(bx, by);
  ctx.rotate(angle);
  // Wheels
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(-16, 4, 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(16, 4, 10, 0, Math.PI * 2);
  ctx.stroke();
  // Frame & rider
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-16, 4);
  ctx.lineTo(0, -10);
  ctx.lineTo(16, 4);
  ctx.moveTo(0, -10);
  ctx.lineTo(10, -24);
  ctx.stroke();
  ctx.fillStyle = '#FFBF00';
  ctx.beginPath();
  ctx.arc(4, -27, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Balance meter arc at top-right of rail
  const bal = Math.sin(t * 5 + seed) * 0.65;
  ctx.save();
  ctx.translate(w - 54, 152);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 18, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(Math.cos(-Math.PI * 0.5 + bal) * 18, Math.sin(-Math.PI * 0.5 + bal) * 18, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  drawKineticHook(ctx, w, h, reel.kineticHook, accent, t, seed);
  drawHudTag(ctx, w, h, reel.hudTag || '50-50 RAIL GRIND', accent, t);
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} w
 * @param {number} h
 * @param {number} t
 * @param {ReelItem} reel
 */
function drawGStreetHeistScene(ctx, w, h, t, reel) {
  const [c0, c1, c2] = getPalette(reel, '#1f0a12', '#38121e', '#100a14');
  const seed = getSeed(reel);
  const accent = reel.accent || '#FF453A';
  drawGradientBg(ctx, w, h, c0, c1, c2);

  // 2:00 AM digital clock glow
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.fillRect(16, 118, w - 32, 232);

  // Storefront brick facade & striped awning
  ctx.fillStyle = '#2d1c22';
  ctx.fillRect(24, 156, w - 48, 194);
  const stripes = 7;
  const sw = (w - 32) / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? accent : '#f8fafc';
    ctx.fillRect(16 + i * sw, 170, sw + 1, 22);
  }

  // Neon sign box
  const signPulse = 0.72 + 0.28 * Math.sin(t * 7 + seed);
  ctx.save();
  ctx.fillStyle = '#090d16';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.globalAlpha = signPulse;
  ctx.beginPath();
  ctx.roundRect(48, 130, w - 96, 28, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FFBF00';
  ctx.font = '900 10.5px Inter, sans-serif';
  ctx.textAlign = 'center';
  const signs = ['CRAZY DEEDS 219 G', 'WOODCHUCKS 238 G', 'WUNDERPUB 228 G', 'MUSHKAS 610 2ND', 'ARBORETUM FENCE'];
  ctx.fillText(signs[seed % signs.length], w * 0.5, 148);
  ctx.restore();

  // Glass doorway + glowing cash register counter
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(46, 206, 74, 130);
  ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
  ctx.fillRect(134, 206, 92, 92);

  // Cash register & floating dollar bills
  const ripBob = Math.sin(t * 8) * 3;
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.roundRect(156, 260 + ripBob, 46, 28, 4);
  ctx.fill();
  ctx.fillStyle = '#10b981';
  ctx.fillRect(166, 248 + ripBob, 26, 12);
  for (let b = 0; b < 4; b++) {
    const bt = (t * 1.4 + b * 0.25 + seed) % 1;
    ctx.save();
    ctx.globalAlpha = 1 - bt;
    ctx.fillStyle = '#34D399';
    ctx.font = '800 11px Inter, sans-serif';
    ctx.fillText('$100', 150 + b * 14, 246 - bt * 48);
    ctx.restore();
  }

  // Sweeping security camera FOV cone
  const camX = 38;
  const camY = 198;
  const aim = 0.45 + Math.sin(t * 1.8 + seed) * 0.42;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = 'rgba(255, 69, 58, 0.26)';
  ctx.beginPath();
  ctx.moveTo(camX, camY);
  ctx.arc(camX, camY, 158, aim - 0.32, aim + 0.32);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Camera housing
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(camX, camY, 5, 0, Math.PI * 2);
  ctx.fill();

  // Thief silhouette darting past with crowbar/register
  const thiefX = 48 + ((t * 88) % (w - 86));
  ctx.fillStyle = '#FFBF00';
  ctx.beginPath();
  ctx.arc(thiefX, 326, 9, 0, Math.PI * 2);
  ctx.fill();

  drawKineticHook(ctx, w, h, reel.kineticHook, accent, t, seed);
  drawHudTag(ctx, w, h, reel.hudTag || 'G ST · 2:00 AM HEIST', accent, t);
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} w
 * @param {number} h
 * @param {number} t
 * @param {ReelItem} reel
 */
function drawTapsChaseScene(ctx, w, h, t, reel) {
  const [c0, c1, c2] = getPalette(reel, '#050814', '#0b142a', '#161b29');
  const seed = getSeed(reel);
  const accent = reel.accent || '#FF453A';
  drawGradientBg(ctx, w, h, c0, c1, c2);

  // Stars
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  for (let i = 0; i < 18; i++) {
    const sx = (((i * 53 + seed * 17) % (w - 20)) + 10);
    const sy = (((i * 37 + seed * 11) % 140) + 18);
    ctx.fillRect(sx, sy, 1.5, 1.5);
  }

  // Death Star brutalist concrete towers
  ctx.fillStyle = '#3c424d';
  ctx.fillRect(16, 170, 62, 200);
  ctx.fillRect(92, 138, 86, 232);
  ctx.fillRect(190, 185, 64, 185);
  ctx.fillStyle = '#5c6370';
  for (let row = 0; row < 5; row++) {
    ctx.fillRect(24, 185 + row * 28, 46, 8);
    ctx.fillRect(102, 154 + row * 32, 66, 9);
    ctx.fillRect(198, 200 + row * 26, 48, 8);
  }

  // Sweeping red & blue helicopter searchlights
  const sweep1 = Math.sin(t * 2.3 + seed) * 75;
  const sweep2 = Math.cos(t * 1.9 + seed) * 75;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = 'rgba(255, 69, 58, 0.30)';
  ctx.beginPath();
  ctx.moveTo(w * 0.35, 110);
  ctx.lineTo(w * 0.5 + sweep1 - 45, 390);
  ctx.lineTo(w * 0.5 + sweep1 + 45, 390);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(56, 189, 248, 0.30)';
  ctx.beginPath();
  ctx.moveTo(w * 0.65, 114);
  ctx.lineTo(w * 0.5 + sweep2 - 42, 390);
  ctx.lineTo(w * 0.5 + sweep2 + 42, 390);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Chopper silhouette
  const hx = w * 0.5 + Math.sin(t * 1.4 + seed) * 44;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(hx - 16, 108, 32, 11);
  ctx.fillRect(hx - 28, 111, 16, 4);
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 2;
  const rotorW = 28 * Math.abs(Math.cos(t * 16));
  ctx.beginPath();
  ctx.moveTo(hx - rotorW, 103);
  ctx.lineTo(hx + rotorW, 103);
  ctx.stroke();

  // TAPS strobe bar at bottom
  const flash = Math.floor(t * 8) % 2 === 0;
  ctx.fillStyle = flash ? 'rgba(255, 69, 58, 0.7)' : 'rgba(59, 130, 246, 0.7)';
  ctx.fillRect(18, 345, w - 36, 4);

  // Getaway rider weaving into courtyard
  const px = w * 0.5 + Math.sin(t * 3.4 + seed) * 58;
  const hop = Math.abs(Math.sin(t * 4.5 + seed)) * 18;
  ctx.fillStyle = '#FFBF00';
  ctx.beginPath();
  ctx.arc(px, 322 - hop, 8, 0, Math.PI * 2);
  ctx.fill();

  drawKineticHook(ctx, w, h, reel.kineticHook, accent, t, seed);
  drawHudTag(ctx, w, h, reel.hudTag || '★★★★★ TAPS PURSUIT', accent, t);
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} w
 * @param {number} h
 * @param {number} t
 * @param {ReelItem} reel
 */
function drawPlinkoScene(ctx, w, h, t, reel) {
  const [c0, c1, c2] = getPalette(reel, '#140826', '#1e0f38', '#090b16');
  const seed = getSeed(reel);
  const accent = reel.accent || '#FFBF00';
  drawGradientBg(ctx, w, h, c0, c1, c2);

  // Neon Speakeasy grid glow
  ctx.strokeStyle = 'rgba(255, 191, 0, 0.14)';
  ctx.lineWidth = 1;
  for (let y = 104; y < 370; y += 28) {
    ctx.beginPath();
    ctx.moveTo(18, y);
    ctx.lineTo(w - 18, y);
    ctx.stroke();
  }

  // Plinko pegs pyramid
  const rows = 7;
  const topY = 122;
  const rowGap = 29;
  for (let r = 0; r < rows; r++) {
    const cols = r + 3;
    const span = (cols - 1) * 26;
    const startX = w * 0.5 - span * 0.5;
    for (let c = 0; c < cols; c++) {
      const px = startX + c * 26;
      const py = topY + r * rowGap;
      const glow = 0.45 + 0.55 * Math.abs(Math.sin(t * 3 + r + c + seed));
      ctx.fillStyle = `rgba(255, 224, 130, ${glow.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(px, py, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Multiplier slots at bottom
  const mults = ['2x', '10x', '1000x', '10x', '2x'];
  const slotW = (w - 44) / mults.length;
  for (let i = 0; i < mults.length; i++) {
    const sx = 22 + i * slotW;
    const isJackpot = i === 2;
    ctx.fillStyle = isJackpot ? 'rgba(255, 191, 0, 0.92)' : 'rgba(255, 255, 255, 0.12)';
    ctx.beginPath();
    ctx.roundRect(sx + 2, 326, slotW - 4, 28, 6);
    ctx.fill();
    ctx.fillStyle = isJackpot ? '#07101e' : '#f8fafc';
    ctx.font = '800 10px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(mults[i], sx + slotW * 0.5, 344);
  }
  ctx.textAlign = 'left';

  // Bouncing Gunrock Mustang chips (1 or 3 in multi-ball mode)
  const balls = seed % 2 === 0 ? 3 : 1;
  for (let b = 0; b < balls; b++) {
    const cycle = (t * 0.45 + b * 0.31) % 1;
    const chipY = 104 + cycle * 222;
    const chipX = w * 0.5 + Math.sin(cycle * Math.PI * 7 + b + seed) * (1 - cycle) * 44;
    ctx.fillStyle = b === 0 ? accent : '#34D399';
    ctx.beginPath();
    ctx.arc(chipX, chipY, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();

    if (cycle > 0.85) {
      for (let p = 0; p < 8; p++) {
        const a = (p * Math.PI) / 4 + t * 2;
        const dist = (cycle - 0.85) * 260;
        ctx.fillStyle = p % 2 === 0 ? '#FFBF00' : '#34D399';
        ctx.beginPath();
        ctx.arc(w * 0.5 + Math.cos(a) * dist, 324 + Math.sin(a) * dist * 0.6, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  drawKineticHook(ctx, w, h, reel.kineticHook, accent, t, seed);
  drawHudTag(ctx, w, h, reel.hudTag || 'SILO SPEAKEASY · 1,000X', accent, t);
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} w
 * @param {number} h
 * @param {number} t
 * @param {ReelItem} reel
 */
function drawCasinoTableScene(ctx, w, h, t, reel) {
  const [c0, c1, c2] = getPalette(reel, '#071f17', '#0d3629', '#070f12');
  const seed = getSeed(reel);
  const accent = reel.accent || '#34D399';
  drawGradientBg(ctx, w, h, c0, c1, c2);

  const cx = w * 0.5;
  const cy = h * 0.48;

  // Felt table ellipse with mahogany rail
  ctx.fillStyle = '#4a2511';
  ctx.beginPath();
  ctx.ellipse(cx, cy, 114, 86, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0f5132';
  ctx.beginPath();
  ctx.ellipse(cx, cy, 102, 74, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 191, 0, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 90, 62, 0, 0, Math.PI * 2);
  ctx.stroke();

  if (seed % 4 === 2) {
    // Roulette spinning wheel
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(t * 2.1);
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = i === 0 ? '#16a34a' : (i % 2 === 0 ? '#dc2626' : '#0f172a');
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 50, (i * Math.PI) / 6, ((i + 1) * Math.PI) / 6);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#FFBF00';
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    const ballA = -t * 4.5;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx + Math.cos(ballA) * 40, cy + Math.sin(ballA) * 40, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Fanned Blackjack / Poker cards
    const cards = [
      { label: 'A♠', col: '#0f172a', rot: -0.24, dx: -26 },
      { label: 'K♥', col: '#dc2626', rot: 0, dx: 0 },
      { label: 'Q♦', col: '#dc2626', rot: 0.24, dx: 26 },
    ];
    for (let i = 0; i < cards.length; i++) {
      const c = cards[i];
      const lift = Math.sin(t * 3.5 + i) * 3.5;
      ctx.save();
      ctx.translate(cx + c.dx, cy - 10 + lift);
      ctx.rotate(c.rot);
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-18, -26, 36, 52, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = c.col;
      ctx.font = '900 13px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(c.label, 0, -4);
      ctx.restore();
    }
  }

  // Stacked neon casino chips
  const chipCols = ['#FFBF00', '#ef4444', '#38bdf8'];
  for (let i = 0; i < 3; i++) {
    const chx = cx - 44 + i * 44;
    const chy = cy + 52 + Math.sin(t * 4 + i) * 3;
    ctx.fillStyle = chipCols[i];
    ctx.beginPath();
    ctx.ellipse(chx, chy, 13, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  drawKineticHook(ctx, w, h, reel.kineticHook, accent, t, seed);
  drawHudTag(ctx, w, h, reel.hudTag || 'SILO SPEAKEASY · VIP TABLE', accent, t);
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} w
 * @param {number} h
 * @param {number} t
 * @param {ReelItem} reel
 */
function drawAtmVaultScene(ctx, w, h, t, reel) {
  const [c0, c1, c2] = getPalette(reel, '#04192c', '#082d4a', '#06111c');
  const seed = getSeed(reel);
  const accent = reel.accent || '#34D399';
  drawGradientBg(ctx, w, h, c0, c1, c2);

  // UCU Aggie Bank ATM kiosk body
  const kx = w * 0.5 - 64;
  const ky = 122;
  ctx.fillStyle = '#0f2744';
  ctx.strokeStyle = 'rgba(255, 191, 0, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(kx, ky, 128, 212, 12);
  ctx.fill();
  ctx.stroke();

  // Glowing ATM screen
  ctx.fillStyle = '#06202a';
  ctx.fillRect(kx + 14, ky + 18, 100, 74);
  ctx.fillStyle = accent;
  ctx.font = '800 10px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('UCU AGGIE BANK', w * 0.5, ky + 38);
  ctx.fillStyle = '#FFBF00';
  ctx.font = '900 15px Inter, sans-serif';
  const bal = 4500 + Math.floor((t * 180) % 900);
  ctx.fillText(`$${bal.toLocaleString()}`, w * 0.5, ky + 62);
  ctx.fillStyle = '#a7f3d0';
  ctx.font = '700 9px Inter, sans-serif';
  ctx.fillText('0% ATM FEE · 12% APY', w * 0.5, ky + 80);

  // Vault lock dial below screen
  ctx.save();
  ctx.translate(w * 0.5, ky + 150);
  ctx.rotate(t * 1.4 + seed);
  ctx.strokeStyle = '#FFBF00';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 30, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * 28, Math.sin(a) * 28);
    ctx.stroke();
  }
  ctx.restore();

  // Cascading gold coins & $100 bills
  for (let i = 0; i < 8; i++) {
    const prog = (t * 0.75 + i * 0.14 + seed * 0.05) % 1;
    const cx = 36 + ((i * 31) % (w - 72));
    const cy = 112 + prog * 238;
    ctx.fillStyle = i % 2 === 0 ? '#FFBF00' : '#34D399';
    ctx.globalAlpha = Math.sin(prog * Math.PI);
    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';

  drawKineticHook(ctx, w, h, reel.kineticHook, accent, t, seed);
  drawHudTag(ctx, w, h, reel.hudTag || 'UCU VAULT · 0% ATM FEE', accent, t);
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} w
 * @param {number} h
 * @param {number} t
 * @param {ReelItem} reel
 */
function drawCheetoScene(ctx, w, h, t, reel) {
  const [c0, c1, c2] = getPalette(reel, '#5b8ec9', '#e59a5c', '#5b4331');
  const seed = getSeed(reel);
  const accent = reel.accent || '#FF9F0A';
  drawGradientBg(ctx, w, h, c0, c1, c2);

  // Warm Roessler sunbeams
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = 'rgba(255, 224, 150, 0.14)';
    ctx.beginPath();
    ctx.moveTo(w + 20, -10);
    ctx.lineTo(30 + i * 52, h);
    ctx.lineTo(68 + i * 52, h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Floating physics formulas
  const formulas = ['E = mc²', 'ψ(x,t)', 'ℏω', '∇²ψ'];
  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.font = '700 12px Inter, sans-serif';
  for (let i = 0; i < formulas.length; i++) {
    const fx = 28 + ((i * 58 + seed * 9) % (w - 85));
    const fy = 126 + ((i * 38) % 85) + Math.sin(t * 2 + i + seed) * 7;
    ctx.fillText(formulas[i], fx, fy);
  }

  // Sunny wooden Roessler bench
  ctx.fillStyle = '#8b5a2b';
  ctx.fillRect(36, 294, w - 72, 16);
  ctx.fillStyle = '#5c3a1a';
  ctx.fillRect(54, 310, 12, 40);
  ctx.fillRect(w - 66, 310, 12, 40);

  // Cheeto the round orange tabby
  const cx = w * 0.5;
  const cy = 266 + Math.sin(t * 2.2 + seed) * 2;

  ctx.strokeStyle = '#f97316';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx + 32, cy + 16);
  ctx.quadraticCurveTo(cx + 62, cy - 6 + Math.sin(t * 3.5) * 14, cx + 52, cy - 26);
  ctx.stroke();

  ctx.fillStyle = '#fb923c';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 8, 42, 30, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx - 12, cy - 22, 24, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(cx - 30, cy - 36);
  ctx.lineTo(cx - 24, cy - 54);
  ctx.lineTo(cx - 12, cy - 42);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - 8, cy - 42);
  ctx.lineTo(cx + 4, cy - 54);
  ctx.lineTo(cx + 10, cy - 36);
  ctx.fill();

  const blink = Math.sin(t * 1.4 + seed) > 0.94;
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  if (blink) {
    ctx.moveTo(cx - 23, cy - 22);
    ctx.lineTo(cx - 16, cy - 22);
    ctx.moveTo(cx - 7, cy - 22);
    ctx.lineTo(cx, cy - 22);
  } else {
    ctx.arc(cx - 19, cy - 21, 3.5, Math.PI, 0);
    ctx.moveTo(cx - 8, cy - 21);
    ctx.arc(cx - 4, cy - 21, 3.5, Math.PI, 0);
  }
  ctx.stroke();

  drawKineticHook(ctx, w, h, reel.kineticHook, accent, t, seed);
  drawHudTag(ctx, w, h, reel.hudTag || 'ROESSLER • DO NOT OVERFEED', accent, t);
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} w
 * @param {number} h
 * @param {number} t
 * @param {ReelItem} reel
 */
function drawTurkeyChaosScene(ctx, w, h, t, reel) {
  const [c0, c1, c2] = getPalette(reel, '#1d2a1b', '#364526', '#161b18');
  const seed = getSeed(reel);
  const accent = reel.accent || '#EF4444';
  drawGradientBg(ctx, w, h, c0, c1, c2);

  // Crosswalk stripes on Arboretum road
  ctx.fillStyle = '#272c36';
  ctx.fillRect(0, 232, w, 128);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(20 + i * 50, 252, 28, 86);
  }

  // Strutting wild Davis turkeys
  const count = 4;
  for (let i = 0; i < count; i++) {
    const tx = 44 + ((i * 56 + t * (28 + (i % 2) * 14) + seed * 13) % (w - 40));
    const ty = 224 + (i % 3) * 32 + Math.abs(Math.sin(t * 7 + i)) * -5;

    // Fanned tail feathers
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.arc(tx - 10, ty - 6, 18, Math.PI * 0.75, Math.PI * 1.9);
    ctx.fill();
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Plump turkey body
    ctx.fillStyle = '#451a03';
    ctx.beginPath();
    ctx.ellipse(tx, ty, 15, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Neck, head & bright red wattle
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(tx + 14, ty - 14, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(tx + 17, ty - 10, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(tx + 19, ty - 15);
    ctx.lineTo(tx + 25, ty - 13);
    ctx.lineTo(tx + 19, ty - 11);
    ctx.fill();
  }

  // Flying feathers & HONK! rings
  for (let f = 0; f < 6; f++) {
    const fx = 28 + ((f * 41 + t * 50) % (w - 56));
    const fy = 152 + Math.sin(t * 3 + f) * 28 + f * 12;
    ctx.fillStyle = f % 2 === 0 ? '#d97706' : '#fef3c7';
    ctx.beginPath();
    ctx.ellipse(fx, fy, 5, 2, t * 3 + f, 0, Math.PI * 2);
    ctx.fill();
  }

  drawKineticHook(ctx, w, h, reel.kineticHook, accent, t, seed);
  drawHudTag(ctx, w, h, reel.hudTag || 'ARBORETUM • TURKEY TURF', accent, t);
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} w
 * @param {number} h
 * @param {number} t
 * @param {ReelItem} reel
 */
function drawEggheadScene(ctx, w, h, t, reel) {
  const [c0, c1, c2] = getPalette(reel, '#09071a', '#16133a', '#0a0f1f');
  const seed = getSeed(reel);
  const accent = reel.accent || '#A78BFA';
  drawGradientBg(ctx, w, h, c0, c1, c2);
  const cx = w * 0.5;
  const cy = h * 0.46;

  // Expanding Bookhead textbook shockwaves
  for (let i = 0; i < 3; i++) {
    const prog = (t * 0.55 + i / 3) % 1;
    ctx.strokeStyle = `rgba(167, 139, 250, ${(1 - prog).toFixed(2)})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 70, 24 + prog * 105, 10 + prog * 36, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Orbiting gold seal ring
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(t * 0.8 + seed);
  ctx.strokeStyle = 'rgba(255, 191, 0, 0.72)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 86, 30, 0.25, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Arneson Egghead silhouette
  ctx.fillStyle = seed % 2 === 0 ? '#FFBF00' : '#60a5fa';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 8, 36, 48, 0, 0, Math.PI * 2);
  ctx.fill();

  // Open book crown
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 34);
  ctx.lineTo(cx - 38, cy - 48);
  ctx.lineTo(cx - 32, cy - 26);
  ctx.lineTo(cx, cy - 18);
  ctx.lineTo(cx + 32, cy - 26);
  ctx.lineTo(cx + 38, cy - 48);
  ctx.closePath();
  ctx.fill();

  // Glowing 2:00 AM eyes
  const eyeGlow = 0.65 + 0.35 * Math.sin(t * 6);
  ctx.fillStyle = `rgba(255, 69, 58, ${eyeGlow.toFixed(2)})`;
  ctx.beginPath();
  ctx.arc(cx - 12, cy + 4, 4.2, 0, Math.PI * 2);
  ctx.arc(cx + 12, cy + 4, 4.2, 0, Math.PI * 2);
  ctx.fill();

  drawKineticHook(ctx, w, h, reel.kineticHook, accent, t, seed);
  drawHudTag(ctx, w, h, reel.hudTag || '2:00 AM • BOOKHEAD AWAKENED', accent, t);
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} w
 * @param {number} h
 * @param {number} t
 * @param {ReelItem} reel
 */
function drawMethaneScene(ctx, w, h, t, reel) {
  const [c0, c1, c2] = getPalette(reel, '#102a24', '#163d33', '#0b1416');
  const seed = getSeed(reel);
  const accent = reel.accent || '#34D399';
  drawGradientBg(ctx, w, h, c0, c1, c2);

  // Tercero silo silhouette
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(28, 138, 40, 120);
  ctx.beginPath();
  ctx.arc(48, 138, 20, Math.PI, 0);
  ctx.fill();

  // Rushing asphalt lane stripes
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 258, w, 120);
  const dashOffset = (t * 240) % 48;
  ctx.fillStyle = '#FFBF00';
  for (let x = -48; x < w + 48; x += 48) {
    ctx.fillRect(x - dashOffset, 314, 24, 4);
  }

  // Glowing green methane turbo plumes
  for (let i = 0; i < 6; i++) {
    const px = 148 - i * 22 - ((t * 140) % 22);
    const py = 278 + Math.sin(t * 12 + i + seed) * 7;
    const rad = Math.max(4, 18 - i * 2.4);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(52, 211, 153, 0.72)' : 'rgba(167, 243, 208, 0.55)';
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Golden-spotted Tercero cow silhouette
  const cowX = w * 0.62;
  const cowY = 260 + Math.sin(t * 7 + seed) * 2.5;
  ctx.fillStyle = '#f4f1ea';
  ctx.beginPath();
  ctx.roundRect(cowX - 30, cowY - 18, 60, 34, 12);
  ctx.fill();
  ctx.fillStyle = '#FFBF00';
  ctx.beginPath();
  ctx.arc(cowX - 8, cowY - 4, 8, 0, Math.PI * 2);
  ctx.arc(cowX + 12, cowY + 4, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f4f1ea';
  ctx.fillRect(cowX - 24, cowY + 14, 8, 14);
  ctx.fillRect(cowX + 14, cowY + 14, 8, 14);

  drawKineticHook(ctx, w, h, reel.kineticHook, accent, t, seed);
  drawHudTag(ctx, w, h, reel.hudTag || 'METHANE BIO-TURBO 1.6X', accent, t);
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} w
 * @param {number} h
 * @param {number} t
 * @param {ReelItem} reel
 */
function drawDoxieScene(ctx, w, h, t, reel) {
  const [c0, c1, c2] = getPalette(reel, '#4f91d9', '#7bb876', '#4a6b35');
  const seed = getSeed(reel);
  const accent = reel.accent || '#FFBF00';
  drawGradientBg(ctx, w, h, c0, c1, c2);

  // Checkered finish banner
  ctx.fillStyle = '#022851';
  ctx.fillRect(24, 114, w - 48, 22);
  ctx.fillStyle = '#FFBF00';
  ctx.font = '800 10px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PICNIC DAY • DACHSHUND DASH', w * 0.5, 129);
  ctx.textAlign = 'left';

  // Racing lanes + 4 sprinting wiener dogs
  const coats = ['#92400e', '#b45309', '#78350f', '#d97706'];
  for (let lane = 0; lane < 4; lane++) {
    const ly = 166 + lane * 46;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(16, ly + 22);
    ctx.lineTo(w - 16, ly + 22);
    ctx.stroke();

    const speed = 78 + ((lane + seed) % 3) * 14;
    const dx = ((t * speed + lane * 55 + seed * 17) % (w + 60)) - 30;
    const bounce = Math.abs(Math.sin(t * 14 + lane)) * 4;
    ctx.fillStyle = coats[lane];
    ctx.beginPath();
    ctx.roundRect(dx - 20, ly - bounce, 36, 12, 6);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(dx + 18, ly - 3 - bounce, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#451a03';
    ctx.fillRect(dx + 14, ly - 5 - bounce, 5, 8);
    ctx.fillStyle = coats[lane];
    const legSwing = Math.sin(t * 18 + lane) * 4;
    ctx.fillRect(dx - 14 + legSwing, ly + 10 - bounce, 4, 8);
    ctx.fillRect(dx + 6 - legSwing, ly + 10 - bounce, 4, 8);
  }

  drawKineticHook(ctx, w, h, reel.kineticHook, accent, t, seed);
  drawHudTag(ctx, w, h, reel.hudTag || 'MAIN QUAD • PHOTO FINISH', accent, t);
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} w
 * @param {number} h
 * @param {number} t
 * @param {ReelItem} reel
 */
function drawUnitransScene(ctx, w, h, t, reel) {
  const [c0, c1, c2] = getPalette(reel, '#df8d5e', '#824b6b', '#1b2038');
  const seed = getSeed(reel);
  const accent = reel.accent || '#C8102E';
  drawGradientBg(ctx, w, h, c0, c1, c2);

  // Sunset sun orb
  ctx.fillStyle = 'rgba(255, 191, 0, 0.72)';
  ctx.beginPath();
  ctx.arc(w * 0.74, 132, 34, 0, Math.PI * 2);
  ctx.fill();

  // Passing Russell Blvd trees
  ctx.fillStyle = 'rgba(20, 26, 40, 0.55)';
  for (let i = 0; i < 5; i++) {
    const tx = ((i * 80 - t * 65) % (w + 80) + w + 80) % (w + 80) - 40;
    ctx.beginPath();
    ctx.arc(tx, 192, 34, 0, Math.PI * 2);
    ctx.fill();
  }

  // Asphalt road
  ctx.fillStyle = '#242936';
  ctx.fillRect(0, 275, w, 120);

  // 1967 Red Unitrans London Double-Decker Bus
  const bx = w * 0.5;
  const by = 222 + Math.sin(t * 8 + seed) * 1.5;
  ctx.fillStyle = '#C8102E';
  ctx.beginPath();
  ctx.roundRect(bx - 76, by - 58, 152, 108, 10);
  ctx.fill();

  ctx.fillStyle = '#f3ead8';
  ctx.fillRect(bx - 76, by - 6, 152, 6);
  ctx.fillStyle = '#111827';
  ctx.fillRect(bx - 42, by - 53, 84, 14);
  ctx.fillStyle = '#FFBF00';
  ctx.font = '800 8.5px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(seed % 2 === 0 ? 'B • ARBORETUM LOOP' : 'A • MU TERMINAL', bx, by - 43);
  ctx.textAlign = 'left';

  ctx.fillStyle = 'rgba(255, 226, 154, 0.9)';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(bx - 64 + i * 33, by - 34, 24, 20);
    ctx.fillRect(bx - 64 + i * 33, by + 6, 24, 22);
  }

  for (const wx of [bx - 44, bx + 44]) {
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(wx, by + 50, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.arc(wx, by + 50, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  drawKineticHook(ctx, w, h, reel.kineticHook, accent, t, seed);
  drawHudTag(ctx, w, h, reel.hudTag || 'UNITRANS • 1967 DOUBLE-DECKER', accent, t);
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} w
 * @param {number} h
 * @param {number} t
 * @param {ReelItem} reel
 */
function drawAmtrakExpressScene(ctx, w, h, t, reel) {
  const [c0, c1, c2] = getPalette(reel, '#0f1d38', '#223b5e', '#111622');
  const seed = getSeed(reel);
  const accent = reel.accent || '#38BDF8';
  drawGradientBg(ctx, w, h, c0, c1, c2);

  // Mission-style Davis Train Depot silhouette
  ctx.fillStyle = '#d9b588';
  ctx.fillRect(28, 166, w - 56, 78);
  ctx.fillStyle = '#9a3412';
  ctx.fillRect(20, 156, w - 40, 14);
  ctx.fillStyle = '#0f172a';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(58 + i * 50, 218, 14, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(44 + i * 50, 218, 28, 26);
  }

  // Railroad ties & steel rails
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 276, w, 62);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(0, 290, w, 3);
  ctx.fillRect(0, 314, w, 3);

  // Streaking Capitol Corridor / California Zephyr train consist
  const trainX = ((t * 210 + seed * 40) % (w + 320)) - 220;
  const bodyColor = seed % 2 === 0 ? '#0369a1' : '#cbd5e1';
  const stripeColor = seed % 2 === 0 ? '#FFBF00' : '#dc2626';
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.roundRect(trainX, 240, 210, 48, 8);
  ctx.fill();
  ctx.fillStyle = stripeColor;
  ctx.fillRect(trainX, 266, 210, 6);
  ctx.fillStyle = '#fef08a';
  for (let i = 0; i < 6; i++) {
    ctx.fillRect(trainX + 16 + i * 31, 248, 20, 12);
  }
  // Headlight beam
  ctx.fillStyle = 'rgba(254, 240, 138, 0.32)';
  ctx.beginPath();
  ctx.moveTo(trainX + 210, 264);
  ctx.lineTo(trainX + 275, 242);
  ctx.lineTo(trainX + 275, 286);
  ctx.closePath();
  ctx.fill();

  // Flashing railroad crossing bell post
  const blink = Math.floor(t * 6) % 2 === 0;
  ctx.fillStyle = '#475569';
  ctx.fillRect(w - 42, 188, 5, 110);
  ctx.fillStyle = blink ? '#ef4444' : '#7f1d1d';
  ctx.beginPath();
  ctx.arc(w - 46, 204, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = !blink ? '#ef4444' : '#7f1d1d';
  ctx.beginPath();
  ctx.arc(w - 32, 204, 5, 0, Math.PI * 2);
  ctx.fill();

  drawKineticHook(ctx, w, h, reel.kineticHook, accent, t, seed);
  drawHudTag(ctx, w, h, reel.hudTag || 'AMTRAK • DAVIS DEPOT', accent, t);
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} w
 * @param {number} h
 * @param {number} t
 * @param {ReelItem} reel
 */
function drawKdvsRadioScene(ctx, w, h, t, reel) {
  const [c0, c1, c2] = getPalette(reel, '#180b28', '#2a1345', '#0b0c18');
  const seed = getSeed(reel);
  const accent = reel.accent || '#F472B6';
  drawGradientBg(ctx, w, h, c0, c1, c2);

  const cx = w * 0.5;
  const cy = 205;

  // Broadcast tower ripples
  for (let i = 0; i < 3; i++) {
    const prog = (t * 0.7 + i / 3) % 1;
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 1 - prog;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 46 + prog * 74, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Spinning KDVS 90.3 FM vinyl record
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(t * 2.4);
  ctx.fillStyle = '#090d16';
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1.5;
  for (const r of [44, 34, 24]) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(0, 0, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#090d16';
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Tonearm
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx + 68, cy - 44);
  ctx.lineTo(cx + 32, cy + 16);
  ctx.stroke();

  // Spectrum analyzer bars
  const bars = 12;
  const barW = (w - 48) / bars;
  for (let i = 0; i < bars; i++) {
    const bh = 12 + Math.abs(Math.sin(t * 6.5 + i * 0.8 + seed)) * 46;
    ctx.fillStyle = i % 2 === 0 ? accent : '#FFBF00';
    ctx.beginPath();
    ctx.roundRect(24 + i * barW + 2, 342 - bh, barW - 4, bh, 3);
    ctx.fill();
  }

  drawKineticHook(ctx, w, h, reel.kineticHook, accent, t, seed);
  drawHudTag(ctx, w, h, reel.hudTag || 'KDVS 90.3 FM • LIVE VINYL', accent, t);
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} w
 * @param {number} h
 * @param {number} t
 * @param {ReelItem} reel
 */
function drawWaterTowerSunsetScene(ctx, w, h, t, reel) {
  const [c0, c1, c2] = getPalette(reel, '#ff7b3b', '#9e3b6d', '#161b33');
  const seed = getSeed(reel);
  const accent = reel.accent || '#FFBF00';
  drawGradientBg(ctx, w, h, c0, c1, c2);

  // Large Yolo golden sun dipping behind horizon
  const sunY = 205 + Math.sin(t * 0.4 + seed) * 6;
  ctx.fillStyle = 'rgba(255, 214, 102, 0.88)';
  ctx.beginPath();
  ctx.arc(w * 0.5, sunY, 54, 0, Math.PI * 2);
  ctx.fill();

  // Drifting warm clouds
  ctx.fillStyle = 'rgba(255, 224, 178, 0.28)';
  for (let i = 0; i < 3; i++) {
    const cx = ((t * (12 + i * 4) + i * 95 + seed * 15) % (w + 90)) - 45;
    ctx.beginPath();
    ctx.roundRect(cx, 128 + i * 26, 68, 12, 6);
    ctx.fill();
  }

  // Lake Spafford / horizon reflection
  ctx.fillStyle = '#151c36';
  ctx.fillRect(0, 266, w, 120);
  for (let r = 0; r < 6; r++) {
    const rw = 52 - r * 6 + Math.sin(t * 3 + r) * 6;
    ctx.fillStyle = 'rgba(255, 191, 0, 0.42)';
    ctx.fillRect(w * 0.5 - rw * 0.5, 276 + r * 11, rw, 3);
  }

  // Iconic UC Davis Domestic Water Tower silhouette
  const tx = w * 0.5;
  ctx.strokeStyle = '#0b1020';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(tx - 24, 272);
  ctx.lineTo(tx - 12, 182);
  ctx.moveTo(tx + 24, 272);
  ctx.lineTo(tx + 12, 182);
  ctx.moveTo(tx, 272);
  ctx.lineTo(tx, 184);
  ctx.moveTo(tx - 18, 224);
  ctx.lineTo(tx + 18, 224);
  ctx.stroke();

  ctx.fillStyle = '#0b1020';
  ctx.beginPath();
  ctx.roundRect(tx - 22, 146, 44, 38, 10);
  ctx.fill();
  ctx.fillStyle = '#FFBF00';
  ctx.font = '800 8px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('UC DAVIS', tx, 168);
  ctx.textAlign = 'left';

  drawKineticHook(ctx, w, h, reel.kineticHook, accent, t, seed);
  drawHudTag(ctx, w, h, reel.hudTag || 'WATER TOWER • GOLDEN HOUR', accent, t);
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} w
 * @param {number} h
 * @param {ReelItem} reel
 * @param {number} t
 */
function drawUserClipScene(ctx, w, h, reel, t) {
  const snaps = reel.snapshots;
  if (Array.isArray(snaps) && snaps.length > 0) {
    const idx = Math.floor(t * 5) % snaps.length;
    const frame = snaps[idx];
    try {
      ctx.drawImage(frame, 0, 0, w, h);
    } catch {
      drawGradientBg(ctx, w, h, '#022851', '#0d1a33', '#070b14');
    }
  } else {
    drawGradientBg(ctx, w, h, '#022851', '#0e2447', '#070b14');
    ctx.fillStyle = 'rgba(255, 191, 0, 0.25)';
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.44, 52 + Math.sin(t * 4) * 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFBF00';
    ctx.font = '800 16px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('AGGIE CAM LIVE', w * 0.5, h * 0.44);
    ctx.textAlign = 'left';
  }
  drawHudTag(ctx, w, h, 'AGGIE CAM • LIVE REPLAY', '#FFBF00', t);
}

/** @type {Record<string, (ctx: CanvasRenderingContext2D, w: number, h: number, t: number, reel: ReelItem) => void>} */
const SCENE_RENDERERS = {
  bike_circle: drawBikeCircleScene,
  rail_grind: drawRailGrindScene,
  gstreet_heist: drawGStreetHeistScene,
  taps_chase: drawTapsChaseScene,
  plinko_drop: drawPlinkoScene,
  casino_table: drawCasinoTableScene,
  atm_vault_flex: drawAtmVaultScene,
  cheeto_cat: drawCheetoScene,
  turkey_chaos: drawTurkeyChaosScene,
  egghead_2am: drawEggheadScene,
  methane_drift: drawMethaneScene,
  doxie_dash: drawDoxieScene,
  unitrans_bus: drawUnitransScene,
  amtrak_express: drawAmtrakExpressScene,
  kdvs_radio: drawKdvsRadioScene,
  water_tower_sunset: drawWaterTowerSunsetScene,
};

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {ReelItem} reel
 * @param {number} t
 */
function renderReelFrame(ctx, reel, t) {
  ctx.clearRect(0, 0, STAGE_W, STAGE_H);
  const fn = SCENE_RENDERERS[reel.sceneKind];
  if (fn) {
    fn(ctx, STAGE_W, STAGE_H, t, reel);
  } else {
    drawUserClipScene(ctx, STAGE_W, STAGE_H, reel, t);
  }
}

/** @param {HTMLCanvasElement | null} srcCanvas @returns {HTMLCanvasElement | null} */
function captureSnapshotFrame(srcCanvas) {
  if (typeof document === 'undefined' || !srcCanvas) return null;
  try {
    const snap = document.createElement('canvas');
    snap.width = SNAP_W;
    snap.height = SNAP_H;
    const ctx = snap.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(srcCanvas, 0, 0, SNAP_W, SNAP_H);
    return snap;
  } catch {
    return null;
  }
}

/** @returns {HTMLCanvasElement[]} */
function buildSyntheticSnapshots() {
  if (typeof document === 'undefined') return [];
  const frames = [];
  for (let i = 0; i < 4; i++) {
    const snap = document.createElement('canvas');
    snap.width = SNAP_W;
    snap.height = SNAP_H;
    const ctx = snap.getContext('2d');
    if (ctx) {
      drawGradientBg(ctx, SNAP_W, SNAP_H, '#022851', '#0f274d', '#070b14');
      ctx.fillStyle = '#FFBF00';
      ctx.font = '800 14px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('UC DAVIS LIVE CLIP', SNAP_W * 0.5, SNAP_H * 0.44);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.font = '600 11px Inter, sans-serif';
      ctx.fillText(`FRAME ${i + 1} / 4`, SNAP_W * 0.5, SNAP_H * 0.52);
      ctx.textAlign = 'left';
    }
    frames.push(snap);
  }
  return frames;
}

/** @param {string} kind */
function ctaIconForKind(kind) {
  if (kind === 'casino:open') return '🎰';
  if (kind === 'campusEvent:trigger') return '🏆';
  if (kind === 'phone:open') return '📱';
  if (kind === 'reels:record') return '🎥';
  return '📍';
}

/**
 * Create a self-contained Aggie Reels controller for AggiePhone.
 * @param {{
 *   bus?: typeof DavisBus,
 *   audio?: { play?: (name: string, opts?: unknown) => void } | null,
 *   getCanvas?: (() => HTMLCanvasElement | null) | null,
 *   onClosePhone?: (() => void) | null,
 *   onFilmingChange?: ((filming: boolean) => void) | null,
 * }} [opts]
 */
export function createReelsController({
  bus = DavisBus,
  audio = null,
  getCanvas = null,
  onClosePhone = null,
  onFilmingChange = null,
} = {}) {
  injectStyles();

  const persisted = loadPersistedState();
  let currentReelHandle = toReelHandle(loadUsername());
  /** @type {ReelItem[]} */
  let userClips = [];
  /** @type {ReelItem[]} */
  let reels = [];

  let mounted = false;
  let disposed = false;
  let activeIndex = 0;
  let filming = false;
  let filmingToken = 0;
  let filmingCountdownLabel = '⏹ 3.4s';
  let heatStars = 0;
  /** @type {string | null} */
  let openCommentsReelId = null;
  let rafId = 0;
  let lastTapTime = 0;
  let lastTapReelId = '';

  /** @type {HTMLElement | null} */
  let containerEl = null;
  /** @type {HTMLElement | null} */
  let shellEl = null;
  /** @type {HTMLElement | null} */
  let feedEl = null;
  /** @type {IntersectionObserver | null} */
  let observer = null;
  /** @type {ActiveRecorder | null} */
  let activeRecorder = null;

  /**
   * @typedef {{
   *   stop: () => void,
   * }} ActiveRecorder
   */

  /** @type {Set<ReturnType<typeof setTimeout> | ReturnType<typeof setInterval>>} */
  const activeTimers = new Set();
  /** @type {Set<string>} */
  const objectUrls = new Set();

  /** @param {ReturnType<typeof setTimeout> | ReturnType<typeof setInterval>} id */
  function trackTimer(id) {
    activeTimers.add(id);
    return id;
  }

  function clearTimers() {
    for (const id of activeTimers) {
      clearTimeout(id);
      clearInterval(id);
    }
    activeTimers.clear();
  }

  /** @returns {ReelItem[]} */
  function getBatchReels() {
    const order = persisted.deckOrder;
    const len = order.length;
    /** @type {ReelItem[]} */
    const batch = [];
    const seen = new Set();
    for (let i = 0; i < len && batch.length < ROTATION_BATCH_SIZE; i++) {
      const id = order[(persisted.deckCursor + i) % len];
      if (seen.has(id)) continue;
      const item = POOL_BY_ID.get(id);
      if (!item) continue;
      seen.add(id);
      batch.push(item);
    }
    return batch;
  }

  function syncReelsList() {
    reels = [...userClips, ...getBatchReels()];
  }

  syncReelsList();

  function rotateBatch() {
    if (disposed) return [...reels];
    const total = AGGIE_REELS_POOL.length;
    const nextCursor = persisted.deckCursor + ROTATION_BATCH_SIZE;
    if (nextCursor >= total) {
      persisted.deckOrder = fisherYatesShuffle(POOL_IDS);
      persisted.deckCursor = 0;
    } else if (nextCursor + ROTATION_BATCH_SIZE > total) {
      const unseenTail = persisted.deckOrder.slice(nextCursor);
      const unseenSet = new Set(unseenTail);
      const rest = fisherYatesShuffle(POOL_IDS.filter((id) => !unseenSet.has(id)));
      persisted.deckOrder = [...unseenTail, ...rest];
      persisted.deckCursor = 0;
    } else {
      persisted.deckCursor = nextCursor;
    }
    savePersistedState(persisted);
    openCommentsReelId = null;
    activeIndex = 0;
    syncReelsList();
    if (mounted && containerEl) {
      renderFeed();
      if (feedEl) feedEl.scrollTop = 0;
    }
    playClick();
    return [...reels];
  }

  /** @param {string} reelId */
  function isLiked(reelId) {
    return Boolean(persisted.liked[reelId]);
  }

  /** @param {ReelItem} reel */
  function getLikeCount(reel) {
    return reel.baseLikes + (isLiked(reel.id) ? 1 : 0);
  }

  /** @param {ReelItem} reel @returns {ReelComment[]} */
  function getComments(reel) {
    const userList = Array.isArray(persisted.comments[reel.id]) ? persisted.comments[reel.id] : [];
    return [...reel.seedComments, ...userList];
  }

  function playClick() {
    audio?.play?.('click');
  }

  function stopAnimationLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function pauseAllVideos() {
    if (!feedEl) return;
    const videos = feedEl.querySelectorAll('video');
    for (const vid of videos) {
      try {
        vid.pause();
      } catch {
        /* ignore */
      }
    }
  }

  function syncVideoPlayback() {
    if (!feedEl) return;
    const slides = feedEl.querySelectorAll('.ar-slide');
    slides.forEach((slide, idx) => {
      const vid = /** @type {HTMLVideoElement | null} */ (slide.querySelector('video'));
      if (!vid) return;
      if (mounted && idx === activeIndex && document.visibilityState !== 'hidden') {
        try {
          const p = vid.play();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        } catch {
          /* ignore autoplay block in headless env */
        }
      } else {
        try {
          vid.pause();
        } catch {
          /* ignore */
        }
      }
    });
  }

  function startAnimationLoop() {
    stopAnimationLoop();
    if (!mounted || disposed || document.visibilityState === 'hidden') return;
    const activeReel = reels[activeIndex];
    if (!activeReel || activeReel.videoUrl) return;

    /** @param {number} now */
    const tick = (now) => {
      rafId = 0;
      if (!mounted || disposed || document.visibilityState === 'hidden') return;
      const slide = feedEl?.children?.[activeIndex];
      const canvas = /** @type {HTMLCanvasElement | null} */ (slide?.querySelector?.('canvas.ar-canvas') ?? null);
      const reel = reels[activeIndex];
      if (!canvas || !reel || reel.videoUrl) return;
      if (canvas.width !== STAGE_W || canvas.height !== STAGE_H) {
        canvas.width = STAGE_W;
        canvas.height = STAGE_H;
      }
      const ctx = canvas.getContext('2d');
      if (ctx) {
        renderReelFrame(ctx, reel, now * 0.001);
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
  }

  function updateActiveSlideUi() {
    if (!shellEl || !feedEl) return;
    const counterEl = shellEl.querySelector('[data-ar-counter]');
    if (counterEl) counterEl.textContent = `${activeIndex + 1} / ${reels.length} · ${AGGIE_REELS_POOL.length} Pool`;

    const prevBtn = /** @type {HTMLButtonElement | null} */ (shellEl.querySelector('[data-ar-prev]'));
    const nextBtn = /** @type {HTMLButtonElement | null} */ (shellEl.querySelector('[data-ar-next]'));
    if (prevBtn) prevBtn.disabled = activeIndex <= 0;
    if (nextBtn) nextBtn.disabled = activeIndex >= reels.length - 1;

    const slides = feedEl.querySelectorAll('.ar-slide');
    slides.forEach((el, idx) => {
      el.classList.toggle('is-active', idx === activeIndex);
      const canvas = /** @type {HTMLCanvasElement | null} */ (el.querySelector('canvas.ar-canvas'));
      if (!canvas) return;
      const inWindow = Math.abs(idx - activeIndex) <= 1;
      const targetW = inWindow ? STAGE_W : 1;
      const targetH = inWindow ? STAGE_H : 1;
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
        if (inWindow && idx !== activeIndex) {
          const reel = reels[idx];
          const ctx = canvas.getContext('2d');
          if (ctx && reel && !reel.videoUrl) {
            renderReelFrame(ctx, reel, 0.5);
          }
        }
      }
    });

    syncVideoPlayback();
    startAnimationLoop();
  }

  /** @param {number} idx */
  function setActiveIndex(idx) {
    const clamped = Math.max(0, Math.min(reels.length - 1, idx));
    if (clamped === activeIndex && feedEl?.children?.[clamped]?.classList.contains('is-active')) return;
    activeIndex = clamped;
    updateActiveSlideUi();
  }

  /** @param {number} idx */
  function scrollToIndex(idx) {
    if (!feedEl) return;
    const clamped = Math.max(0, Math.min(reels.length - 1, idx));
    const h = feedEl.clientHeight || STAGE_H;
    if (typeof feedEl.scrollTo === 'function') {
      feedEl.scrollTo({ top: clamped * h, behavior: 'smooth' });
    } else {
      feedEl.scrollTop = clamped * h;
    }
    setActiveIndex(clamped);
  }

  /** @param {string} reelId @param {boolean} [forceLike] */
  function toggleLike(reelId, forceLike = false) {
    const currentlyLiked = isLiked(reelId);
    if (forceLike && currentlyLiked) return;
    persisted.liked[reelId] = !currentlyLiked;
    savePersistedState(persisted);

    const reel = reels.find((r) => r.id === reelId);
    const btn = shellEl?.querySelector(`[data-ar-like="${reelId}"]`);
    if (btn && reel) {
      btn.classList.toggle('is-liked', isLiked(reelId));
      const countEl = btn.querySelector('.ar-action-count');
      if (countEl) countEl.textContent = fmtCount(getLikeCount(reel));
    }
    audio?.play?.(isLiked(reelId) ? 'coin' : 'click');
  }

  /** @param {HTMLElement} slideEl @param {number} clientX @param {number} clientY */
  function spawnHeartBurst(slideEl, clientX, clientY) {
    const rect = slideEl.getBoundingClientRect();
    const x = clientX ? clientX - rect.left : rect.width * 0.5;
    const y = clientY ? clientY - rect.top : rect.height * 0.45;
    const heart = document.createElement('div');
    heart.className = 'ar-heart-burst';
    heart.textContent = '❤️';
    heart.style.left = `${x}px`;
    heart.style.top = `${y}px`;
    slideEl.appendChild(heart);
    const tid = setTimeout(() => {
      activeTimers.delete(tid);
      heart.remove();
    }, 760);
    trackTimer(tid);
  }

  function renderCommentsSheet() {
    if (!shellEl) return;
    const backdrop = shellEl.querySelector('[data-ar-comments-backdrop]');
    const sheet = shellEl.querySelector('[data-ar-comments-sheet]');
    if (!backdrop || !sheet) return;

    const reel = openCommentsReelId ? reels.find((r) => r.id === openCommentsReelId) : null;
    if (!reel) {
      backdrop.classList.remove('is-open');
      sheet.classList.remove('is-open');
      return;
    }

    const list = getComments(reel);
    const titleEl = sheet.querySelector('[data-ar-sheet-title]');
    const listEl = sheet.querySelector('[data-ar-sheet-list]');
    if (titleEl) titleEl.textContent = `Comments (${list.length}) • ${reel.handle}`;
    if (listEl) {
      listEl.innerHTML = list
        .map(
          (c) => `
          <div class="ar-comment-item">
            <div class="ar-comment-meta">
              <span>${escHtml(c.user)}</span>
              <span class="ar-comment-time">${escHtml(c.time)}</span>
            </div>
            <div class="ar-comment-text">${escHtml(c.text)}</div>
          </div>
        `
        )
        .join('');
      listEl.scrollTop = listEl.scrollHeight;
    }

    backdrop.classList.add('is-open');
    sheet.classList.add('is-open');
  }

  /** @param {string | null} reelId */
  function openComments(reelId) {
    openCommentsReelId = reelId;
    renderCommentsSheet();
  }

  /** @param {string} reelId */
  function triggerCta(reelId) {
    const reel = reels.find((r) => r.id === reelId);
    if (!reel) return;
    playClick();
    const { kind, payload } = reel.cta;
    if (kind === 'gps:pin') {
      bus.emit('gps:pin', { ...payload });
      bus.emit('toast', { text: `📍 GPS Sky-Beam pinned: ${String(payload.name || reel.cta.label)}`, tone: 'info' });
      onClosePhone?.();
      return;
    }
    if (kind === 'phone:open') {
      bus.emit('phone:open', { ...payload });
      return;
    }
    if (kind === 'casino:open') {
      bus.emit('casino:open', { ...payload });
      onClosePhone?.();
      return;
    }
    if (kind === 'campusEvent:trigger') {
      bus.emit('campusEvent:trigger', { ...payload, warp: heatStars === 0 });
      onClosePhone?.();
      return;
    }
    if (kind === 'reels:record') {
      startRecording();
    }
  }

  /** @param {string} reelId */
  function shareReel(reelId) {
    const reel = reels.find((r) => r.id === reelId);
    if (!reel) return;
    playClick();
    const base = `${globalThis.location?.origin || ''}${globalThis.location?.pathname || '/'}`;
    const link = `${base}?reel=${encodeURIComponent(reel.id)}`;
    if (globalThis.navigator?.clipboard?.writeText) {
      globalThis.navigator.clipboard
        .writeText(link)
        .then(() => {
          bus.emit('toast', { text: `🔗 Copied Aggie Reel link (${reel.handle})!`, tone: 'good' });
          return true;
        })
        .catch(() => {
          bus.emit('toast', { text: `🔗 Share ${reel.handle}: ?reel=${reel.id}`, tone: 'info' });
        });
    } else {
      bus.emit('toast', { text: `🔗 Share ${reel.handle}: ?reel=${reel.id}`, tone: 'info' });
    }
  }

  function updateRecordButtonUi() {
    if (!shellEl) return;
    const btn = shellEl.querySelector('[data-ar-record]');
    if (!btn) return;
    btn.classList.toggle('is-recording', filming);
    btn.textContent = filming ? filmingCountdownLabel : '🔴 Film 4s';
  }

  /** @param {{ videoUrl?: string, mimeType?: string, snapshots?: HTMLCanvasElement[] }} media */
  function finalizeRecordedClip(media) {
    if (disposed) {
      if (media.videoUrl) {
        try { URL.revokeObjectURL(media.videoUrl); } catch { /* ignore */ }
      }
      return;
    }
    const reelId = `user_reel_${Date.now()}`;
    /** @type {ReelItem} */
    const clip = {
      id: reelId,
      handle: currentReelHandle,
      avatar: '🎥',
      badge: 'Creator',
      verified: true,
      caption: 'Live Davis campus clip — caught in 4K on AggieCam 🎥⚡',
      music: `Original Audio — ${currentReelHandle} (Davis Live)`,
      baseLikes: 1,
      sceneKind: 'user_clip',
      accent: '#FFBF00',
      isUserClip: true,
      videoUrl: media.videoUrl,
      mimeType: media.mimeType,
      snapshots: media.snapshots,
      cta: {
        label: 'Film Another Clip',
        kind: 'reels:record',
        payload: {},
      },
      seedComments: [
        { user: '@gunrock_official', text: 'Clean angle!! Drop the tutorial 🔥', time: 'just now' },
      ],
    };

    userClips.unshift(clip);
    while (userClips.length > MAX_USER_CLIPS) {
      const evicted = userClips.pop();
      if (evicted?.videoUrl) {
        objectUrls.delete(evicted.videoUrl);
        try {
          URL.revokeObjectURL(evicted.videoUrl);
        } catch {
          /* ignore */
        }
      }
    }
    syncReelsList();
    activeIndex = 0;

    if (mounted && containerEl) {
      renderFeed();
      if (feedEl) feedEl.scrollTop = 0;
    }

    audio?.play?.('click');
    bus.emit('reels:creatorPayout', { reelId, amount: 50, title: clip.caption });
    bus.emit('toast', { text: '🎬 Reel posted! +$50 Creator Payout!', tone: 'good' });
  }

  function startRecording() {
    if (filming || disposed) return;
    filming = true;
    filmingToken += 1;
    const token = filmingToken;
    filmingCountdownLabel = `⏹ ${(CLIP_DURATION_MS / 1000).toFixed(1)}s`;
    updateRecordButtonUi();
    playClick();
    onFilmingChange?.(true);

    const srcCanvas = typeof getCanvas === 'function' ? getCanvas() : null;
    const capCanvas = /** @type {any} */ (srcCanvas);
    /** @type {HTMLCanvasElement[]} */
    const snapshots = [];

    const firstSnap = captureSnapshotFrame(srcCanvas);
    if (firstSnap) snapshots.push(firstSnap);

    /** @type {BlobPart[]} */
    const chunks = [];
    let chosenMime = '';
    /** @type {MediaRecorder | null} */
    let recorder = null;

    if (typeof capCanvas?.captureStream === 'function' && typeof MediaRecorder === 'function') {
      try {
        const stream = capCanvas.captureStream(24);
        const candidates = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
        if (typeof MediaRecorder.isTypeSupported === 'function') {
          for (const mime of candidates) {
            if (MediaRecorder.isTypeSupported(mime)) {
              chosenMime = mime;
              break;
            }
          }
        }
        recorder = chosenMime ? new MediaRecorder(stream, { mimeType: chosenMime }) : new MediaRecorder(stream);
        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) chunks.push(ev.data);
        };
        recorder.start(250);
        activeRecorder = {
          stop() {
            try {
              if (recorder && recorder.state !== 'inactive') recorder.stop();
            } catch {
              /* ignore */
            }
          },
        };
      } catch {
        recorder = null;
      }
    }

    const startedAt = Date.now();
    const countdownId = setInterval(() => {
      if (disposed || token !== filmingToken) {
        clearInterval(countdownId);
        activeTimers.delete(countdownId);
        return;
      }
      const leftMs = Math.max(0, CLIP_DURATION_MS - (Date.now() - startedAt));
      filmingCountdownLabel = `⏹ ${(leftMs / 1000).toFixed(1)}s`;
      updateRecordButtonUi();
    }, 100);
    trackTimer(countdownId);

    const snapId = setInterval(() => {
      if (disposed || token !== filmingToken) {
        clearInterval(snapId);
        activeTimers.delete(snapId);
        return;
      }
      if (snapshots.length < MAX_SNAPSHOTS && srcCanvas) {
        const snap = captureSnapshotFrame(srcCanvas);
        if (snap) snapshots.push(snap);
      }
    }, SNAPSHOT_INTERVAL_MS);
    trackTimer(snapId);

    const finishRecording = () => {
      clearInterval(countdownId);
      clearInterval(snapId);
      activeTimers.delete(countdownId);
      activeTimers.delete(snapId);
      activeRecorder = null;

      if (disposed || token !== filmingToken) {
        filming = false;
        onFilmingChange?.(false);
        return;
      }

      const completeWithFallbackOrBlob = () => {
        filming = false;
        filmingCountdownLabel = '🔴 Film 4s';
        onFilmingChange?.(false);
        updateRecordButtonUi();

        if (disposed || token !== filmingToken) return;

        const blobType = chosenMime || 'video/webm';
        const blob = chunks.length > 0 ? new Blob(chunks, { type: blobType }) : null;
        if (blob && blob.size > 0 && typeof URL?.createObjectURL === 'function') {
          const videoUrl = URL.createObjectURL(blob);
          objectUrls.add(videoUrl);
          finalizeRecordedClip({ videoUrl, mimeType: blobType });
          return;
        }

        const usableSnaps = snapshots.length > 0 ? snapshots : buildSyntheticSnapshots();
        finalizeRecordedClip({ snapshots: usableSnaps });
      };

      if (recorder && recorder.state !== 'inactive') {
        let settled = false;
        const safetyTid = setTimeout(() => {
          activeTimers.delete(safetyTid);
          if (settled) return;
          settled = true;
          completeWithFallbackOrBlob();
        }, 450);
        trackTimer(safetyTid);

        recorder.onstop = () => {
          if (settled) return;
          settled = true;
          clearTimeout(safetyTid);
          activeTimers.delete(safetyTid);
          completeWithFallbackOrBlob();
        };
        try {
          recorder.stop();
        } catch {
          if (!settled) {
            settled = true;
            clearTimeout(safetyTid);
            activeTimers.delete(safetyTid);
            completeWithFallbackOrBlob();
          }
        }
      } else {
        completeWithFallbackOrBlob();
      }
    };

    const endTid = setTimeout(() => {
      activeTimers.delete(endTid);
      finishRecording();
    }, CLIP_DURATION_MS);
    trackTimer(endTid);
  }

  /** @param {ReelItem} reel @param {number} idx */
  function buildSlideMarkup(reel, idx) {
    const liked = isLiked(reel.id);
    const likeCount = fmtCount(getLikeCount(reel));
    const commentCount = fmtCount(getComments(reel).length);
    const verifiedClass = reel.verified ? 'ar-verified' : 'ar-verified ar-verified--blue';
    const inWindow = Math.abs(idx - activeIndex) <= 1;
    const cw = inWindow ? STAGE_W : 1;
    const ch = inWindow ? STAGE_H : 1;
    const mediaHtml = reel.videoUrl
      ? `<video class="ar-video" src="${escHtml(reel.videoUrl)}" muted loop playsinline autoplay></video>`
      : `<canvas class="ar-canvas" width="${cw}" height="${ch}"></canvas>`;
    const ctaIcon = ctaIconForKind(reel.cta.kind);
    const rotateEndBtn = idx === reels.length - 1 && reels.length > 1
      ? `<button type="button" class="ar-rotate-end-btn" data-ar-rotate-end><span>🔀</span><span>Next ${ROTATION_BATCH_SIZE} of ${AGGIE_REELS_POOL.length}</span></button>`
      : '';

    return `
      <article class="ar-slide${idx === activeIndex ? ' is-active' : ''}" data-ar-slide-index="${idx}" data-ar-reel-id="${escHtml(reel.id)}">
        <div class="ar-stage" data-ar-stage="${escHtml(reel.id)}">
          ${mediaHtml}
        </div>
        <div class="ar-watermark">
          <span class="ar-watermark-dot"></span>
          <span>${reel.isUserClip ? 'AGGIE CAM • 24FPS' : 'UC DAVIS • SHORTS'}</span>
        </div>
        <div class="ar-rail">
          <button type="button" class="ar-action${liked ? ' is-liked' : ''}" data-ar-like="${escHtml(reel.id)}" aria-label="Like Reel">
            <span class="ar-action-orb">❤️</span>
            <span class="ar-action-count">${likeCount}</span>
          </button>
          <button type="button" class="ar-action" data-ar-comments="${escHtml(reel.id)}" aria-label="Comments">
            <span class="ar-action-orb">💬</span>
            <span class="ar-action-count">${commentCount}</span>
          </button>
          <button type="button" class="ar-action" data-ar-cta="${escHtml(reel.id)}" aria-label="${escHtml(reel.cta.label)}">
            <span class="ar-action-orb">${ctaIcon}</span>
            <span class="ar-action-count">Go</span>
          </button>
          <button type="button" class="ar-action" data-ar-share="${escHtml(reel.id)}" aria-label="Share Reel">
            <span class="ar-action-orb">🔗</span>
            <span class="ar-action-count">Share</span>
          </button>
          <div class="ar-disc" aria-hidden="true">🎵</div>
        </div>
        <div class="ar-meta">
          <div class="ar-author-row">
            <span class="ar-avatar">${escHtml(reel.avatar)}</span>
            <span class="ar-handle">${escHtml(reel.handle)}</span>
            <span class="${verifiedClass}" title="${reel.verified ? 'Verified Aggie' : 'Campus Creator'}">✓</span>
            <span class="ar-role-pill">${escHtml(reel.badge)}</span>
          </div>
          <div class="ar-caption">${escHtml(reel.caption)}</div>
          <div class="ar-music">
            <span>🎵</span>
            <div class="ar-music-track"><span class="ar-music-inner">${escHtml(reel.music)}</span></div>
          </div>
          <div class="ar-cta-row">
            <button type="button" class="ar-cta-btn" data-ar-cta="${escHtml(reel.id)}">
              <span>${ctaIcon}</span>
              <span>${escHtml(reel.cta.label)}</span>
            </button>
            ${rotateEndBtn}
          </div>
        </div>
        <div class="ar-progress" aria-hidden="true"><div class="ar-progress-bar"></div></div>
      </article>
    `;
  }

  function setupObservers() {
    if (observer) {
      observer.disconnect();
      observer = null;
    }
    if (!feedEl) return;

    if (typeof IntersectionObserver === 'function') {
      observer = new IntersectionObserver(
        (entries) => {
          if (!feedEl || feedEl.clientHeight < 50) return;
          let bestIdx = -1;
          let bestRatio = 0.59;
          for (const entry of entries) {
            if (entry.isIntersecting && entry.intersectionRatio >= bestRatio && entry.boundingClientRect.height > 50) {
              const idx = Number(/** @type {HTMLElement} */ (entry.target).dataset.arSlideIndex);
              if (Number.isFinite(idx)) {
                bestRatio = entry.intersectionRatio;
                bestIdx = idx;
              }
            }
          }
          if (bestIdx >= 0) setActiveIndex(bestIdx);
        },
        { root: feedEl, threshold: 0.6 }
      );
      const slides = feedEl.querySelectorAll('.ar-slide');
      slides.forEach((s) => observer?.observe(s));
    }
  }

  function renderFeed() {
    if (!containerEl) return;
    containerEl.innerHTML = `
      <div class="ar-shell">
        <div class="ar-topbar">
          <div class="ar-topbar-left">
            <span class="ar-badge">🎬 REELS</span>
            <span class="ar-counter" data-ar-counter>${activeIndex + 1} / ${reels.length} · ${AGGIE_REELS_POOL.length} Pool</span>
          </div>
          <div class="ar-topbar-right">
            <button type="button" class="ar-rec-btn${filming ? ' is-recording' : ''}" data-ar-record>${escHtml(filming ? filmingCountdownLabel : '🔴 Film 4s')}</button>
            <button type="button" class="ar-nav-btn ar-rotate-btn" data-ar-rotate title="Load next ${ROTATION_BATCH_SIZE} Reels from ${AGGIE_REELS_POOL.length}-Reel pool" aria-label="Load next ${ROTATION_BATCH_SIZE} Reels">🔀</button>
            <button type="button" class="ar-nav-btn" data-ar-prev aria-label="Previous Reel">▲</button>
            <button type="button" class="ar-nav-btn" data-ar-next aria-label="Next Reel">▼</button>
          </div>
        </div>
        <div class="ar-feed" data-ar-feed>
          ${reels.map((r, i) => buildSlideMarkup(r, i)).join('')}
        </div>
        <div class="ar-comments-backdrop" data-ar-comments-backdrop></div>
        <div class="ar-comments-sheet" data-ar-comments-sheet>
          <div class="ar-sheet-head">
            <span data-ar-sheet-title>Comments</span>
            <button type="button" class="ar-sheet-close" data-ar-comments-close aria-label="Close comments">✕</button>
          </div>
          <div class="ar-sheet-list" data-ar-sheet-list></div>
          <form class="ar-sheet-form" data-ar-comment-form>
            <input type="text" class="ar-sheet-input" data-ar-comment-input maxlength="160" placeholder="Add an Aggie comment..." />
            <button type="submit" class="ar-sheet-post">Post</button>
          </form>
        </div>
      </div>
    `;

    shellEl = /** @type {HTMLElement | null} */ (containerEl.querySelector('.ar-shell'));
    feedEl = /** @type {HTMLElement | null} */ (containerEl.querySelector('[data-ar-feed]'));

    if (feedEl) {
      feedEl.addEventListener('scroll', onFeedScroll, { passive: true });
    }
    if (shellEl) {
      shellEl.addEventListener('click', onShellClick);
      shellEl.addEventListener('dblclick', onShellDblClick);
      shellEl.addEventListener('submit', onShellSubmit);
    }

    setupObservers();
    updateActiveSlideUi();
    renderCommentsSheet();
  }

  function onFeedScroll() {
    if (!feedEl) return;
    const h = feedEl.clientHeight || STAGE_H;
    if (h <= 0) return;
    const idx = Math.round(feedEl.scrollTop / h);
    if (idx !== activeIndex) setActiveIndex(idx);
  }

  /** @param {MouseEvent} e */
  function onShellDblClick(e) {
    const target = /** @type {Element | null} */ (e.target);
    const stage = /** @type {HTMLElement | null} */ (target?.closest('[data-ar-stage]'));
    const slide = /** @type {HTMLElement | null} */ (target?.closest('.ar-slide'));
    if (!stage || !slide) return;
    const reelId = stage.dataset.arStage;
    if (!reelId) return;
    spawnHeartBurst(slide, e.clientX, e.clientY);
    toggleLike(reelId, true);
  }

  /** @param {MouseEvent} e */
  function onShellClick(e) {
    const target = /** @type {Element | null} */ (e.target);
    if (!target) return;

    if (target.closest('[data-ar-record]')) {
      startRecording();
      return;
    }
    if (target.closest('[data-ar-rotate]') || target.closest('[data-ar-rotate-end]')) {
      rotateBatch();
      return;
    }
    if (target.closest('[data-ar-prev]')) {
      playClick();
      scrollToIndex(activeIndex - 1);
      return;
    }
    if (target.closest('[data-ar-next]')) {
      playClick();
      scrollToIndex(activeIndex + 1);
      return;
    }
    const likeBtn = /** @type {HTMLElement | null} */ (target.closest('[data-ar-like]'));
    if (likeBtn && likeBtn.dataset.arLike) {
      toggleLike(likeBtn.dataset.arLike, false);
      return;
    }
    const commBtn = /** @type {HTMLElement | null} */ (target.closest('[data-ar-comments]'));
    if (commBtn && commBtn.dataset.arComments) {
      playClick();
      openComments(commBtn.dataset.arComments);
      return;
    }
    if (target.closest('[data-ar-comments-close]') || target.closest('[data-ar-comments-backdrop]')) {
      playClick();
      openComments(null);
      return;
    }
    const ctaBtn = /** @type {HTMLElement | null} */ (target.closest('[data-ar-cta]'));
    if (ctaBtn && ctaBtn.dataset.arCta) {
      triggerCta(ctaBtn.dataset.arCta);
      return;
    }
    const shareBtn = /** @type {HTMLElement | null} */ (target.closest('[data-ar-share]'));
    if (shareBtn && shareBtn.dataset.arShare) {
      shareReel(shareBtn.dataset.arShare);
      return;
    }

    // Touch-friendly double-tap detection on stage
    const stage = /** @type {HTMLElement | null} */ (target.closest('[data-ar-stage]'));
    const slide = /** @type {HTMLElement | null} */ (target.closest('.ar-slide'));
    if (stage && slide && stage.dataset.arStage) {
      const now = Date.now();
      const reelId = stage.dataset.arStage;
      if (lastTapReelId === reelId && now - lastTapTime < 300) {
        lastTapTime = 0;
        lastTapReelId = '';
        spawnHeartBurst(slide, e.clientX, e.clientY);
        toggleLike(reelId, true);
      } else {
        lastTapTime = now;
        lastTapReelId = reelId;
      }
    }
  }

  /** @param {SubmitEvent} e */
  function onShellSubmit(e) {
    const form = /** @type {HTMLFormElement | null} */ (/** @type {Element} */ (e.target).closest('[data-ar-comment-form]'));
    if (!form || !openCommentsReelId) return;
    e.preventDefault();
    const input = /** @type {HTMLInputElement | null} */ (form.querySelector('[data-ar-comment-input]'));
    const text = String(input?.value || '').trim();
    if (!text) return;

    const reel = reels.find((r) => r.id === openCommentsReelId);
    if (!reel) return;

    const list = Array.isArray(persisted.comments[reel.id]) ? persisted.comments[reel.id] : [];
    list.push({ user: currentReelHandle, text, time: 'just now' });
    persisted.comments[reel.id] = list;
    savePersistedState(persisted);

    if (input) input.value = '';
    playClick();

    const commBtn = shellEl?.querySelector(`[data-ar-comments="${reel.id}"] .ar-action-count`);
    if (commBtn) commBtn.textContent = fmtCount(getComments(reel).length);
    renderCommentsSheet();
  }

  function onVisibilityChange() {
    if (!mounted || disposed) return;
    if (document.visibilityState === 'hidden') {
      stopAnimationLoop();
      pauseAllVideos();
    } else {
      syncVideoPlayback();
      startAnimationLoop();
    }
  }

  const offHeat = bus.on('heat:change', (/** @type {any} */ d) => {
    heatStars = Math.max(0, Number(d?.stars) || 0);
  });
  const offProfile = bus.on('profile:update', (/** @type {any} */ d) => {
    if (typeof d?.username === 'string' && d.username) {
      currentReelHandle = toReelHandle(d.username);
    }
  });

  /** @param {HTMLElement} container */
  function mount(container) {
    if (disposed || !container) return;
    if (mounted && containerEl === container) {
      startAnimationLoop();
      return;
    }
    unmount();
    mounted = true;
    containerEl = container;
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVisibilityChange);
    }
    renderFeed();
  }

  function unmount() {
    mounted = false;
    stopAnimationLoop();
    if (observer) {
      observer.disconnect();
      observer = null;
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', onVisibilityChange);
    }
    if (feedEl) {
      feedEl.removeEventListener('scroll', onFeedScroll);
      pauseAllVideos();
    }
    if (shellEl) {
      shellEl.removeEventListener('click', onShellClick);
      shellEl.removeEventListener('dblclick', onShellDblClick);
      shellEl.removeEventListener('submit', onShellSubmit);
    }
    if (filming) {
      filmingToken += 1;
      filming = false;
      clearTimers();
      activeRecorder?.stop();
      activeRecorder = null;
      onFilmingChange?.(false);
    }
    openCommentsReelId = null;
    if (containerEl) {
      containerEl.innerHTML = '';
    }
    containerEl = null;
    shellEl = null;
    feedEl = null;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    filmingToken += 1;
    unmount();
    clearTimers();
    offHeat();
    offProfile();
    for (const url of objectUrls) {
      try {
        URL.revokeObjectURL(url);
      } catch {
        /* ignore */
      }
    }
    objectUrls.clear();
    userClips = [];
    syncReelsList();
  }

  return {
    mount,
    unmount,
    dispose,
    scrollTo: scrollToIndex,
    startRecording,
    rotateBatch,
    getActiveIndex: () => activeIndex,
    getReels: () => [...reels],
    getPoolSize: () => AGGIE_REELS_POOL.length,
    isMounted: () => mounted,
  };
}
