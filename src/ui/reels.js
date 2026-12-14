/**
 * Aggie Reels (`src/ui/reels.js`) — Vertical short-form UC Davis video feed for AggiePhone.
 * Zero-waste architecture: at most ONE requestAnimationFrame loop runs only while mounted,
 * visible, and drawing the active canvas slide. Supports live WebGL MediaRecorder capture
 * with automatic 216x384 snapshot fallback.
 */
import { DavisBus, CAMPUS_LANDMARKS, latLonToWorld } from '../../contracts/WORLD_CONTRACT.js';
import { STYLE_GUIDE } from '../../contracts/STYLE_GUIDE.js';
import { EGGHEAD_BY_ID } from '../world/egghead_data.js';

const STYLE_ID = 'aggie-reels-styles';
const STORAGE_KEY = 'davisSim.reels.v1';
const CLIP_DURATION_MS = 3400;
const SNAPSHOT_INTERVAL_MS = 280;
const MAX_SNAPSHOTS = 12;
const MAX_USER_CLIPS = 5;
const STAGE_W = 270;
const STAGE_H = 480;
const SNAP_W = 216;
const SNAP_H = 384;

const DEATH_STAR_POS = latLonToWorld(CAMPUS_LANDMARKS.DEATH_STAR.lat, CAMPUS_LANDMARKS.DEATH_STAR.lon);
const TERCERO_COWS_POS = latLonToWorld(CAMPUS_LANDMARKS.TERCERO_COWS.lat, CAMPUS_LANDMARKS.TERCERO_COWS.lon);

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
 *   cta: ReelCta,
 *   seedComments: readonly ReelComment[],
 *   isUserClip?: boolean,
 *   videoUrl?: string,
 *   mimeType?: string,
 *   snapshots?: HTMLCanvasElement[],
 * }} ReelItem
 */

/** @type {readonly Readonly<ReelItem>[]} */
export const AGGIE_REELS_SEED = Object.freeze([
  Object.freeze({
    id: 'reel_silo_circle',
    handle: '@silo_roundabout_pov',
    avatar: '🚲',
    badge: 'Silo Cyclist',
    verified: true,
    caption: 'Fixed-gear triple barspin through the Silo Bike Circle without touching brakes 🔥🌀',
    music: 'KDVS 90.3 FM — Bike Circle Roulette (138 BPM)',
    baseLikes: 4280,
    sceneKind: 'bike_circle',
    accent: '#FFBF00',
    cta: Object.freeze({
      label: 'Pin Bike Circle / Silo Plaza',
      kind: 'gps:pin',
      payload: Object.freeze({
        id: 'SILO_BIKE_CIRCLE',
        name: 'Bike Circle / Silo Plaza',
        x: -221.45,
        z: 313.2,
      }),
    }),
    seedComments: Object.freeze([
      Object.freeze({ user: '@coho_bagel_run', text: 'Week 1 freshmen watching from the curb like 😨', time: '14m' }),
      Object.freeze({ user: '@kdvs_dj', text: 'Zero brakes at 11:50 AM class rush is legendary.', time: '8m' }),
    ]),
  }),
  Object.freeze({
    id: 'reel_taps_chase',
    handle: '@taps_most_wanted',
    avatar: '🚨',
    badge: '5★ Outlaw',
    verified: true,
    caption: '5-star TAPS pursuit escape into Death Star brutalist courtyard (lost the chopper in Escher stairs) 🚁',
    music: 'Davis PD Scanner — 2:00 AM Siren Type Beat',
    baseLikes: 8910,
    sceneKind: 'taps_chase',
    accent: '#FF453A',
    cta: Object.freeze({
      label: 'Pin Death Star (Clears Heat)',
      kind: 'gps:pin',
      payload: Object.freeze({
        id: 'DEATH_STAR',
        name: CAMPUS_LANDMARKS.DEATH_STAR.name,
        x: DEATH_STAR_POS.x,
        z: DEATH_STAR_POS.z,
      }),
    }),
    seedComments: Object.freeze([
      Object.freeze({ user: '@ssh_architect', text: 'Even Davis PD GPS says "recalculating" inside SSH.', time: '22m' }),
      Object.freeze({ user: '@g_st_bandit', text: 'Those dead-end balconies clear 5★ every time.', time: '5m' }),
    ]),
  }),
  Object.freeze({
    id: 'reel_plinko_drop',
    handle: '@gunrock_degen',
    avatar: '🐎',
    badge: 'Speakeasy VIP',
    verified: true,
    caption: 'Dropping Gunrock Mustang right into the 1,000x Plinko slot at the Silo Speakeasy 🎰💰',
    music: 'Sub-Basement 777 — Neon Mustang Bounce',
    baseLikes: 12450,
    sceneKind: 'plinko_drop',
    accent: '#FFBF00',
    cta: Object.freeze({
      label: 'Play Gunrock Plinko',
      kind: 'casino:open',
      payload: Object.freeze({ gameId: 'PLINKO' }),
    }),
    seedComments: Object.freeze([
      Object.freeze({ user: '@silo_pub_regular', text: 'Bro just paid off Fall Quarter tuition on one peg bounce 💀', time: '41m' }),
      Object.freeze({ user: '@aggie_highroller', text: 'Aim slightly left of the top horseshoe pin!', time: '12m' }),
    ]),
  }),
  Object.freeze({
    id: 'reel_cheeto_cat',
    handle: '@cheeto_physics_cat',
    avatar: '🐈',
    badge: 'Physics Dept',
    verified: true,
    caption: 'Cheeto supervising quantum mechanics from his sunny Roessler bench (DO NOT OVERFEED) ☀️📐',
    music: 'Roessler Lo-Fi — Warm Concrete Purr',
    baseLikes: 24600,
    sceneKind: 'cheeto_cat',
    accent: '#FF9F0A',
    cta: Object.freeze({
      label: 'Pin Roessler Physics / Cheeto',
      kind: 'gps:pin',
      payload: Object.freeze({
        id: 'LORE_CHEETO',
        name: 'Roessler Physics / Cheeto',
        x: -178.5,
        z: 538.5,
      }),
    }),
    seedComments: Object.freeze([
      Object.freeze({ user: '@phy9a_survivor', text: 'Higher RateMyProfessors score than the whole department.', time: '1h' }),
      Object.freeze({ user: '@quantum_tabby', text: 'Schrödinger’s loaf: simultaneously asleep and judging your lab report.', time: '19m' }),
    ]),
  }),
  Object.freeze({
    id: 'reel_egghead_2am',
    handle: '@arneson_2am',
    avatar: '🗿',
    badge: '2:00 AM Raid',
    verified: true,
    caption: 'Awakening Bookhead at 2:00 AM outside Shields Library — bunny-hop the blue shockwaves! 📖⚡',
    music: 'Arneson Nightfall — Shields Bell Toll (Slowed)',
    baseLikes: 6730,
    sceneKind: 'egghead_2am',
    accent: '#A78BFA',
    cta: Object.freeze({
      label: 'Pin Shields Library / Bookhead',
      kind: 'gps:pin',
      payload: Object.freeze({
        id: 'POI_EGGHEAD_BOOKHEAD',
        name: 'Shields Library / Bookhead',
        x: EGGHEAD_BY_ID.BOOKHEAD.x,
        z: EGGHEAD_BY_ID.BOOKHEAD.z,
      }),
    }),
    seedComments: Object.freeze([
      Object.freeze({ user: '@shields_basement', text: 'Ring the bell (H) during dizzy phase for massive crit!', time: '33m' }),
      Object.freeze({ user: '@finals_4point0', text: 'Rubbed his head before OChem and somehow passed.', time: '9m' }),
    ]),
  }),
  Object.freeze({
    id: 'reel_methane_drift',
    handle: '@tercero_methane',
    avatar: '🐄',
    badge: 'Dairy Drifter',
    verified: false,
    caption: 'Tipping golden Tercero cows for glowing green Methane turbo boost down Hutchison Dr 💨🟢',
    music: 'Tercero Breeze — Bio-Turbo Bass Boosted',
    baseLikes: 5390,
    sceneKind: 'methane_drift',
    accent: '#34D399',
    cta: Object.freeze({
      label: 'Pin Tercero Dairy Cows',
      kind: 'gps:pin',
      payload: Object.freeze({
        id: 'TERCERO_COWS',
        name: CAMPUS_LANDMARKS.TERCERO_COWS.name,
        x: TERCERO_COWS_POS.x,
        z: TERCERO_COWS_POS.z,
      }),
    }),
    seedComments: Object.freeze([
      Object.freeze({ user: '@segundo_dc', text: 'Nothing smells like Davis quite like 5:30 PM cow wind turbo.', time: '47m' }),
      Object.freeze({ user: '@herd_enforcer', text: 'Careful at 20 cows tipped, the Giant Enforcer spawns 👀', time: '16m' }),
    ]),
  }),
  Object.freeze({
    id: 'reel_doxie_dash',
    handle: '@picnic_day_official',
    avatar: '🌭',
    badge: 'Picnic Day',
    verified: true,
    caption: 'Picnic Day Dachshund Dash sprint finish on the Quad — low-center-of-gravity aero tucked! 🏆🐾',
    music: 'Aggie Band-uh! — Picnic Day Fanfare',
    baseLikes: 15820,
    sceneKind: 'doxie_dash',
    accent: '#FFBF00',
    cta: Object.freeze({
      label: 'Launch Dachshund Dash',
      kind: 'campusEvent:trigger',
      payload: Object.freeze({ kind: 'DACHSHUND_DASH' }),
    }),
    seedComments: Object.freeze([
      Object.freeze({ user: '@mu_quad_vip', text: 'Lane 2 wiener dog had full DRS aero flaps open.', time: '2h' }),
      Object.freeze({ user: '@band_uh_trombone', text: 'Best event on campus, not even close.', time: '28m' }),
    ]),
  }),
  Object.freeze({
    id: 'reel_unitrans_bus',
    handle: '@unitrans_doubledecker',
    avatar: '🚌',
    badge: '1967 London',
    verified: true,
    caption: 'Top-deck evening sunset loop across Russell Blvd on the vintage red double-decker 🌅🔴',
    music: 'Unitrans A-Line — Golden Hour Airbrake',
    baseLikes: 7140,
    sceneKind: 'unitrans_bus',
    accent: '#C8102E',
    cta: Object.freeze({
      label: 'Pin Memorial Union Bus Terminal',
      kind: 'gps:pin',
      payload: Object.freeze({
        id: 'MU_BUS_TERMINAL',
        name: 'Memorial Union Bus Terminal',
        x: -65.6,
        z: -231.4,
      }),
    }),
    seedComments: Object.freeze([
      Object.freeze({ user: '@russell_rider', text: 'Front row top deck feels like piloting a spaceship through elms.', time: '54m' }),
      Object.freeze({ user: '@mu_terminal', text: 'You can even bunny-hop onto the roof and bus-surf 🏄', time: '11m' }),
    ]),
  }),
]);

/** @param {unknown} str */
function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** @param {number} n */
function fmtCount(n) {
  const num = Math.max(0, Math.round(Number(n) || 0));
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(num);
}

/** @returns {{ liked: Record<string, boolean>, comments: Record<string, ReelComment[]> }} */
function loadPersistedState() {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (!raw) return { liked: {}, comments: {} };
    const parsed = JSON.parse(raw);
    const liked = parsed && typeof parsed.liked === 'object' && parsed.liked !== null ? parsed.liked : {};
    const comments = parsed && typeof parsed.comments === 'object' && parsed.comments !== null ? parsed.comments : {};
    return { liked, comments };
  } catch {
    return { liked: {}, comments: {} };
  }
}

/** @param {{ liked: Record<string, boolean>, comments: Record<string, ReelComment[]> }} state */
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
      gap: 5px;
      pointer-events: auto;
    }
    .ar-badge {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 4px 9px;
      border-radius: 999px;
      background: rgba(7, 11, 20, 0.72);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      border: 1px solid rgba(255, 255, 255, 0.16);
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 0.05em;
      color: #fff;
    }
    .ar-counter {
      font-size: 10px;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      padding: 4px 8px;
      border-radius: 999px;
      background: rgba(7, 11, 20, 0.65);
      border: 1px solid rgba(255, 255, 255, 0.14);
      color: ${t.accentGoldCss};
    }
    .ar-rec-btn {
      border: 1px solid rgba(255, 69, 58, 0.55);
      background: rgba(20, 10, 14, 0.78);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      color: #fff;
      font-family: inherit;
      font-size: 10.5px;
      font-weight: 800;
      padding: 4px 9px;
      border-radius: 999px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 4px;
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
      transition: background 0.14s ease, opacity 0.14s ease;
    }
    .ar-nav-btn:hover:not(:disabled) { background: rgba(255, 191, 0, 0.25); color: ${t.accentGoldCss}; }
    .ar-nav-btn:disabled { opacity: 0.35; cursor: default; }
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
      padding: 46px 56px 14px 12px;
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
    .ar-cta-btn {
      pointer-events: auto;
      align-self: flex-start;
      margin-top: 2px;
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
  ctx.fillStyle = 'rgba(7, 11, 20, 0.55)';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1;
  const boxW = Math.min(w - 28, label.length * 6.4 + 22);
  const bx = 14;
  const by = h - 156;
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
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} w
 * @param {number} h
 * @param {number} t
 */
function drawBikeCircleScene(ctx, w, h, t) {
  drawGradientBg(ctx, w, h, '#10203a', '#1b2738', '#141923');
  const cx = w * 0.5;
  const cy = h * 0.46;

  // Asphalt apron & green UC Davis bike lane ring
  ctx.fillStyle = '#252b36';
  ctx.beginPath();
  ctx.arc(cx, cy, 122, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#2e8b57';
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.arc(cx, cy, 86, 0, Math.PI * 2);
  ctx.stroke();

  // Dashed lane ring
  ctx.save();
  ctx.setLineDash([10, 10]);
  ctx.lineDashOffset = -t * 48;
  ctx.strokeStyle = 'rgba(255, 191, 0, 0.72)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 86, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Central green island + oak canopy
  ctx.fillStyle = '#4c7a3f';
  ctx.beginPath();
  ctx.arc(cx, cy, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2f5c39';
  ctx.beginPath();
  ctx.arc(cx, cy, 28, 0, Math.PI * 2);
  ctx.fill();

  // Orbiting commuters
  const colors = ['#38bdf8', '#f472b6', '#a7f3d0', '#fb923c', '#facc15'];
  for (let i = 0; i < 5; i++) {
    const ang = t * 1.35 + (i * Math.PI * 2) / 5;
    const r = 74 + (i % 2) * 18;
    const bx = cx + Math.cos(ang) * r;
    const by = cy + Math.sin(ang) * r;
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(ang + Math.PI / 2);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-10, -2, 20, 4);
    ctx.fillStyle = colors[i];
    ctx.beginPath();
    ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Hero fixed-gear triple barspin wheel & spinning handlebars
  ctx.save();
  ctx.translate(cx, cy + 88);
  const wheelSpin = t * 8;
  ctx.strokeStyle = '#FFBF00';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.stroke();
  for (let s = 0; s < 6; s++) {
    const sa = wheelSpin + (s * Math.PI) / 3;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(sa) * 24, Math.sin(sa) * 24);
    ctx.stroke();
  }
  const barAngle = t * 7.2;
  ctx.rotate(barAngle);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-22, -4);
  ctx.lineTo(22, -4);
  ctx.stroke();
  ctx.restore();

  drawHudTag(ctx, w, h, 'SILO CIRCLE • 3X BARSPIN', '#FFBF00', t);
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} w
 * @param {number} h
 * @param {number} t
 */
function drawTapsChaseScene(ctx, w, h, t) {
  drawGradientBg(ctx, w, h, '#050814', '#0b142a', '#161b29');

  // Stars & moon
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  for (let i = 0; i < 18; i++) {
    const sx = ((i * 53) % (w - 20)) + 10;
    const sy = ((i * 37) % 140) + 18;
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
  const sweep1 = Math.sin(t * 2.3) * 75;
  const sweep2 = Math.cos(t * 1.9) * 75;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = 'rgba(255, 69, 58, 0.30)';
  ctx.beginPath();
  ctx.moveTo(w * 0.35, 58);
  ctx.lineTo(w * 0.5 + sweep1 - 45, 390);
  ctx.lineTo(w * 0.5 + sweep1 + 45, 390);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(56, 189, 248, 0.30)';
  ctx.beginPath();
  ctx.moveTo(w * 0.65, 64);
  ctx.lineTo(w * 0.5 + sweep2 - 42, 390);
  ctx.lineTo(w * 0.5 + sweep2 + 42, 390);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Chopper silhouette
  const hx = w * 0.5 + Math.sin(t * 1.4) * 44;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(hx - 16, 54, 32, 11);
  ctx.fillRect(hx - 28, 57, 16, 4);
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 2;
  const rotorW = 28 * Math.abs(Math.cos(t * 16));
  ctx.beginPath();
  ctx.moveTo(hx - rotorW, 49);
  ctx.lineTo(hx + rotorW, 49);
  ctx.stroke();

  // TAPS strobe bar at bottom
  const flash = Math.floor(t * 8) % 2 === 0;
  ctx.fillStyle = flash ? 'rgba(255, 69, 58, 0.7)' : 'rgba(59, 130, 246, 0.7)';
  ctx.fillRect(18, 345, w - 36, 4);

  // Getaway rider weaving into courtyard
  const px = w * 0.5 + Math.sin(t * 3.4) * 58;
  ctx.fillStyle = '#FFBF00';
  ctx.beginPath();
  ctx.arc(px, 322, 8, 0, Math.PI * 2);
  ctx.fill();

  drawHudTag(ctx, w, h, '★★★★★ TAPS PURSUIT', '#FF453A', t);
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} w
 * @param {number} h
 * @param {number} t
 */
function drawPlinkoScene(ctx, w, h, t) {
  drawGradientBg(ctx, w, h, '#140826', '#1e0f38', '#090b16');

  // Neon Speakeasy grid glow
  ctx.strokeStyle = 'rgba(255, 191, 0, 0.14)';
  ctx.lineWidth = 1;
  for (let y = 70; y < 380; y += 28) {
    ctx.beginPath();
    ctx.moveTo(18, y);
    ctx.lineTo(w - 18, y);
    ctx.stroke();
  }

  // Plinko pegs pyramid
  const rows = 7;
  const topY = 104;
  const rowGap = 32;
  for (let r = 0; r < rows; r++) {
    const cols = r + 3;
    const span = (cols - 1) * 26;
    const startX = w * 0.5 - span * 0.5;
    for (let c = 0; c < cols; c++) {
      const px = startX + c * 26;
      const py = topY + r * rowGap;
      const glow = 0.45 + 0.55 * Math.abs(Math.sin(t * 3 + r + c));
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

  // Bouncing Gunrock Mustang chip
  const cycle = (t * 0.45) % 1;
  const chipY = 82 + cycle * 244;
  const chipX = w * 0.5 + Math.sin(cycle * Math.PI * 7) * (1 - cycle) * 44;
  ctx.fillStyle = '#FFBF00';
  ctx.beginPath();
  ctx.arc(chipX, chipY, 9.5, 0, Math.PI * 2);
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

  drawHudTag(ctx, w, h, 'SILO SPEAKEASY • 1,000X', '#FFBF00', t);
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} w
 * @param {number} h
 * @param {number} t
 */
function drawCheetoScene(ctx, w, h, t) {
  drawGradientBg(ctx, w, h, '#5b8ec9', '#e59a5c', '#5b4331');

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
    const fx = 28 + ((i * 58) % (w - 85));
    const fy = 110 + ((i * 42) % 90) + Math.sin(t * 2 + i) * 7;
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
  const cy = 266 + Math.sin(t * 2.2) * 2;

  // Swishing tail
  ctx.strokeStyle = '#f97316';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx + 32, cy + 16);
  ctx.quadraticCurveTo(cx + 62, cy - 6 + Math.sin(t * 3.5) * 14, cx + 52, cy - 26);
  ctx.stroke();

  // Loaf body & head
  ctx.fillStyle = '#fb923c';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 8, 42, 30, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx - 12, cy - 22, 24, 0, Math.PI * 2);
  ctx.fill();

  // Ears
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

  // Happy blinking eyes
  const blink = Math.sin(t * 1.4) > 0.94;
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

  drawHudTag(ctx, w, h, 'ROESSLER • DO NOT OVERFEED', '#FF9F0A', t);
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} w
 * @param {number} h
 * @param {number} t
 */
function drawEggheadScene(ctx, w, h, t) {
  drawGradientBg(ctx, w, h, '#09071a', '#16133a', '#0a0f1f');
  const cx = w * 0.5;
  const cy = h * 0.44;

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
  ctx.rotate(t * 0.8);
  ctx.strokeStyle = 'rgba(255, 191, 0, 0.72)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 86, 30, 0.25, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Arneson Bookhead silhouette (powder-blue egg + open book crown)
  ctx.fillStyle = '#60a5fa';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 8, 36, 48, 0, 0, Math.PI * 2);
  ctx.fill();

  // Open book resting on top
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
  ctx.fillStyle = `rgba(255, 191, 0, ${eyeGlow.toFixed(2)})`;
  ctx.beginPath();
  ctx.arc(cx - 12, cy + 4, 4.2, 0, Math.PI * 2);
  ctx.arc(cx + 12, cy + 4, 4.2, 0, Math.PI * 2);
  ctx.fill();

  drawHudTag(ctx, w, h, '2:00 AM • BOOKHEAD AWAKENED', '#A78BFA', t);
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} w
 * @param {number} h
 * @param {number} t
 */
function drawMethaneScene(ctx, w, h, t) {
  drawGradientBg(ctx, w, h, '#102a24', '#163d33', '#0b1416');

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
    const py = 278 + Math.sin(t * 12 + i) * 7;
    const rad = Math.max(4, 18 - i * 2.4);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(52, 211, 153, 0.72)' : 'rgba(167, 243, 208, 0.55)';
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Golden-spotted Tercero cow silhouette
  const cowX = w * 0.62;
  const cowY = 260 + Math.sin(t * 7) * 2.5;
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

  drawHudTag(ctx, w, h, 'METHANE BIO-TURBO 1.6X', '#34D399', t);
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} w
 * @param {number} h
 * @param {number} t
 */
function drawDoxieScene(ctx, w, h, t) {
  drawGradientBg(ctx, w, h, '#4f91d9', '#7bb876', '#4a6b35');

  // Checkered finish banner
  ctx.fillStyle = '#022851';
  ctx.fillRect(24, 108, w - 48, 22);
  ctx.fillStyle = '#FFBF00';
  ctx.font = '800 10px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PICNIC DAY • DACHSHUND DASH', w * 0.5, 123);
  ctx.textAlign = 'left';

  // Racing lanes + 4 sprinting wiener dogs
  const coats = ['#92400e', '#b45309', '#78350f', '#d97706'];
  for (let lane = 0; lane < 4; lane++) {
    const ly = 166 + lane * 48;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(16, ly + 22);
    ctx.lineTo(w - 16, ly + 22);
    ctx.stroke();

    const speed = 78 + (lane % 3) * 14;
    const dx = ((t * speed + lane * 55) % (w + 60)) - 30;
    const bounce = Math.abs(Math.sin(t * 14 + lane)) * 4;
    ctx.fillStyle = coats[lane];
    ctx.beginPath();
    ctx.roundRect(dx - 20, ly - bounce, 36, 12, 6);
    ctx.fill();
    // Head + floppy ear
    ctx.beginPath();
    ctx.arc(dx + 18, ly - 3 - bounce, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#451a03';
    ctx.fillRect(dx + 14, ly - 5 - bounce, 5, 8);
    // Tiny legs
    ctx.fillStyle = coats[lane];
    const legSwing = Math.sin(t * 18 + lane) * 4;
    ctx.fillRect(dx - 14 + legSwing, ly + 10 - bounce, 4, 8);
    ctx.fillRect(dx + 6 - legSwing, ly + 10 - bounce, 4, 8);
  }

  drawHudTag(ctx, w, h, 'MAIN QUAD • PHOTO FINISH', '#FFBF00', t);
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} w
 * @param {number} h
 * @param {number} t
 */
function drawUnitransScene(ctx, w, h, t) {
  drawGradientBg(ctx, w, h, '#df8d5e', '#824b6b', '#1b2038');

  // Sunset sun orb
  ctx.fillStyle = 'rgba(255, 191, 0, 0.72)';
  ctx.beginPath();
  ctx.arc(w * 0.74, 126, 36, 0, Math.PI * 2);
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
  const by = 218 + Math.sin(t * 8) * 1.5;
  ctx.fillStyle = '#C8102E';
  ctx.beginPath();
  ctx.roundRect(bx - 76, by - 58, 152, 108, 10);
  ctx.fill();

  // Cream stripe & amber LED headsign
  ctx.fillStyle = '#f3ead8';
  ctx.fillRect(bx - 76, by - 6, 152, 6);
  ctx.fillStyle = '#111827';
  ctx.fillRect(bx - 42, by - 53, 84, 14);
  ctx.fillStyle = '#FFBF00';
  ctx.font = '800 8.5px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('A • MU TERMINAL', bx, by - 43);
  ctx.textAlign = 'left';

  // Glowing warm upper & lower deck windows
  ctx.fillStyle = 'rgba(255, 226, 154, 0.9)';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(bx - 64 + i * 33, by - 34, 24, 20);
    ctx.fillRect(bx - 64 + i * 33, by + 6, 24, 22);
  }

  // Spinning wheels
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

  drawHudTag(ctx, w, h, 'UNITRANS • 1967 DOUBLE-DECKER', '#C8102E', t);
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

/** @type {Record<string, (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => void>} */
const SCENE_RENDERERS = {
  bike_circle: drawBikeCircleScene,
  taps_chase: drawTapsChaseScene,
  plinko_drop: drawPlinkoScene,
  cheeto_cat: drawCheetoScene,
  egghead_2am: drawEggheadScene,
  methane_drift: drawMethaneScene,
  doxie_dash: drawDoxieScene,
  unitrans_bus: drawUnitransScene,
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
    fn(ctx, STAGE_W, STAGE_H, t);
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
  /** @type {ReelItem[]} */
  let userClips = [];
  /** @type {ReelItem[]} */
  let reels = [...AGGIE_REELS_SEED];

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

  function syncReelsList() {
    reels = [...userClips, ...AGGIE_REELS_SEED];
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

    const tick = (now) => {
      rafId = 0;
      if (!mounted || disposed || document.visibilityState === 'hidden') return;
      const slide = feedEl?.children?.[activeIndex];
      const canvas = /** @type {HTMLCanvasElement | null} */ (slide?.querySelector?.('canvas.ar-canvas') ?? null);
      const reel = reels[activeIndex];
      if (!canvas || !reel || reel.videoUrl) return;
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
    if (counterEl) counterEl.textContent = `${activeIndex + 1} / ${reels.length}`;

    const prevBtn = /** @type {HTMLButtonElement | null} */ (shellEl.querySelector('[data-ar-prev]'));
    const nextBtn = /** @type {HTMLButtonElement | null} */ (shellEl.querySelector('[data-ar-next]'));
    if (prevBtn) prevBtn.disabled = activeIndex <= 0;
    if (nextBtn) nextBtn.disabled = activeIndex >= reels.length - 1;

    const slides = feedEl.querySelectorAll('.ar-slide');
    slides.forEach((el, idx) => {
      el.classList.toggle('is-active', idx === activeIndex);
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
      bus.emit('toast', { text: `📍 Pinned ${String(payload.name || reel.cta.label)}`, tone: 'info' });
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
      handle: '@you_aggie',
      avatar: '🎥',
      badge: 'Creator',
      verified: true,
      caption: 'Live Davis campus clip — caught in 4K on AggieCam 🎥⚡',
      music: 'Original Audio — @you_aggie (Davis Live)',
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
    const mediaHtml = reel.videoUrl
      ? `<video class="ar-video" src="${escHtml(reel.videoUrl)}" muted loop playsinline autoplay></video>`
      : `<canvas class="ar-canvas" width="${STAGE_W}" height="${STAGE_H}"></canvas>`;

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
            <span class="ar-action-orb">📍</span>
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
          <button type="button" class="ar-cta-btn" data-ar-cta="${escHtml(reel.id)}">
            <span>📍</span>
            <span>${escHtml(reel.cta.label)}</span>
          </button>
        </div>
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
            <span class="ar-badge">🎬 AGGIE REELS</span>
            <span class="ar-counter" data-ar-counter>${activeIndex + 1} / ${reels.length}</span>
          </div>
          <div class="ar-topbar-right">
            <button type="button" class="ar-rec-btn${filming ? ' is-recording' : ''}" data-ar-record>${escHtml(filming ? filmingCountdownLabel : '🔴 Film 4s')}</button>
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
    list.push({ user: '@you_aggie', text, time: 'just now' });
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

  const offHeat = bus.on('heat:change', (d) => {
    heatStars = Math.max(0, Number(d?.stars) || 0);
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
    getActiveIndex: () => activeIndex,
    getReels: () => [...reels],
    isMounted: () => mounted,
  };
}
