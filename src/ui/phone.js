/**
 * AggiePhone Drawer (`N` key) — 4-tab frosted-glass smartphone UI for Aggie Simulator.
 * Tabs: Slots, Shop, Boosts & Ads, Davis (landmarks compass, P2P lobby peers, 1:55 AM jump, audio).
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
    .ap-header {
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
    .ap-tabs {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 4px;
      padding: 8px 10px;
      background: rgba(0, 0, 0, 0.25);
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    }
    .ap-tab {
      border: none;
      background: transparent;
      color: ${t.textMuted};
      font-family: inherit;
      font-size: 12px;
      font-weight: 600;
      padding: 8px 4px;
      border-radius: 10px;
      cursor: pointer;
      transition: background 0.15s ease, color 0.15s ease;
    }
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
      display: flex;
      flex-direction: column;
      gap: 10px;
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
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }
    .ap-stat-cell {
      padding: 8px 10px;
      border-radius: 12px;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.1);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      font-size: 11.5px;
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
  `;
  document.head.appendChild(style);
}

/** @param {{ bus?: typeof DavisBus, audio?: ReturnType<typeof import('./audio.js').createAudio>, onJumpTo2AM?: () => void }} [opts] */
export function createPhone({ bus = DavisBus, audio, onJumpTo2AM } = {}) {
  injectStyles();

  const state = {
    open: false,
    tab: 'slots',
    wallet: { aggieBucks: 20, freeSpins: 0, unbankedLoot: 0 },
    tools: new Set(['BRICK']),
    jackpotPot: 25000,
    nitro: { active: false, secondsLeft: 0 },
    rank: { rank: 0, name: 'Freshman', xp: 0, nextXp: 500, lootMultiplier: 1 },
    missions: { day: '', list: [] },
    player: { x: 0, z: 0, yaw: 0 },
    net: { peers: [], peerCount: 0, roomId: 'aggie-sim-davis-lobby-1', localName: 'Aggie', status: 'solo' },
    muted: Boolean(audio?.isMuted?.() ?? audio?.muted ?? false),
    heatStars: 0,
    gpsPin: /** @type {{ id: string, name: string, x: number, z: number } | null} */ (null),
    radio: { playing: false, trackName: 'KDVS 90.3 FM' },
    stuntStats: { tokens: 0, points: 0 },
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
      <button type="button" class="ap-tab is-active" data-ap-tab="slots" role="tab">🎰 Slots</button>
      <button type="button" class="ap-tab" data-ap-tab="shop" role="tab">🛠️ Shop</button>
      <button type="button" class="ap-tab" data-ap-tab="boosts" role="tab">⚡ Boosts</button>
      <button type="button" class="ap-tab" data-ap-tab="davis" role="tab">🗺️ Davis</button>
    </div>
    <div class="ap-body" data-ap-body></div>
  `;
  document.body.appendChild(root);

  const walletEl = /** @type {HTMLElement} */ (root.querySelector('[data-ap-wallet]'));
  const bodyEl = /** @type {HTMLElement} */ (root.querySelector('[data-ap-body]'));
  const tabBtns = /** @type {HTMLElement[]} */ ([...root.querySelectorAll('[data-ap-tab]')]);

  function playClick() {
    try { audio?.play?.('click'); } catch { /* ignore */ }
  }

  function renderWalletStrip() {
    const pills = [
      `<span class="ap-pill ap-pill--gold">💵 ${fmtMoney(state.wallet.aggieBucks)}</span>`,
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
    walletEl.innerHTML = pills.join('');
  }

  function renderSlotsTab() {
    const crazy = SLOT_CABINETS.CRAZY_HOT_777;
    const cow = SLOT_CABINETS.COW_JACKPOT;
    bodyEl.innerHTML = `
      <div class="ap-section-label">Silo Sub-Basement Cabinets</div>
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

  function renderDavisTab() {
    const px = state.player.x;
    const pz = state.player.z;
    const pyaw = state.player.yaw;

    const sortedLandmarks = LANDMARK_LIST
      .map((lm) => ({
        ...lm,
        dist: Math.hypot(lm.x - px, lm.z - pz),
        arrow: bearingArrow(px, pz, pyaw, lm.x, lm.z),
      }))
      .sort((a, b) => a.dist - b.dist);

    const isHot = state.heatStars > 0;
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

    bodyEl.innerHTML = `
      <button type="button" class="ap-btn ap-btn--gold" data-ap-jump2am>🌙 Fast-Forward to 1:55 AM</button>
      <div class="ap-row-2">
        <button type="button" class="ap-btn ap-btn--ghost" data-ap-mute>
          ${state.muted ? '🔇 Audio: Muted' : '🔊 Audio: On'}
        </button>
        <button type="button" class="ap-btn ${state.radio.playing ? 'ap-btn--radio-on' : 'ap-btn--ghost'}" data-ap-radio title="${escHtml(state.radio.trackName || 'KDVS 90.3 FM')}">
          ${state.radio.playing ? '📻 KDVS: On' : '📻 KDVS 90.3 FM'}
        </button>
      </div>

      <div class="ap-section-label">Session Stunts &amp; Golden Tokens</div>
      <div class="ap-stats-strip">
        <div class="ap-stat-cell">
          <span>🪙 Tokens</span>
          <span class="ap-stat-val">${state.stuntStats.tokens}</span>
        </div>
        <div class="ap-stat-cell">
          <span>🏆 Stunt Pts</span>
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

      <div class="ap-section-label">Key Davis Landmarks (Live Compass)</div>
      <div style="display:flex;flex-direction:column;gap:6px;" data-ap-landmarks>
        ${landmarkRows}
      </div>

      <div class="ap-section-label">Active Lobby Peers</div>
      <div class="ap-card" style="gap:6px;">
        <div class="ap-card-head">
          <span style="font-size:12px;font-weight:700;"><span class="${dotClass}"></span>${escHtml(statusLabel)}</span>
          <span class="ap-card-sub">${escHtml(state.net.roomId)}</span>
        </div>
        ${peerRows}
      </div>
    `;
  }

  function render() {
    renderWalletStrip();
    tabBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.apTab === state.tab));
    if (state.tab === 'slots') renderSlotsTab();
    else if (state.tab === 'shop') renderShopTab();
    else if (state.tab === 'boosts') renderBoostsTab();
    else renderDavisTab();
  }

  function open(tab) {
    if (tab && ['slots', 'shop', 'boosts', 'davis'].includes(tab)) state.tab = tab;
    if (!state.open) {
      state.open = true;
      root.classList.add('is-open');
      playClick();
    }
    render();
  }

  function close() {
    if (!state.open) return;
    state.open = false;
    root.classList.remove('is-open');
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

    const buyBtn = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('[data-ap-buy]'));
    if (buyBtn) {
      playClick();
      bus.emit('shop:buy', { toolId: buyBtn.dataset.apBuy });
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

    if (/** @type {Element} */ (e.target).closest('[data-ap-radio]')) {
      playClick();
      bus.emit('radio:toggle', {});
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
    }
  });

  const isTyping = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) || e.target?.isContentEditable;

  const onKeyDown = (e) => {
    if (isTyping(e) || e.repeat) return;
    if (e.code === 'KeyN') {
      e.preventDefault();
      toggle();
    } else if (e.code === 'Escape' && state.open && !document.querySelector('[data-aggie-modal="open"]')) {
      close();
    }
  };
  window.addEventListener('keydown', onKeyDown);

  let lastMoveRender = 0;
  const offs = [
    bus.on('wallet:update', (d) => {
      if (!d) return;
      state.wallet = {
        aggieBucks: Number(d.aggieBucks) || 0,
        freeSpins: Number(d.freeSpins) || 0,
        unbankedLoot: Number(d.unbankedLoot) || 0,
      };
      if (state.open) render();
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
    bus.on('player:move', (d) => {
      if (!d) return;
      if (Number.isFinite(d.x)) state.player.x = d.x;
      if (Number.isFinite(d.z)) state.player.z = d.z;
      if (Number.isFinite(d.yaw)) state.player.yaw = d.yaw;
      if (state.open && state.tab === 'davis') {
        const now = performance.now();
        if (now - lastMoveRender > 250) {
          lastMoveRender = now;
          renderDavisTab();
        }
      }
    }),
    bus.on('net:peers', (d) => {
      if (!d) return;
      state.net = {
        peers: Array.isArray(d.peers) ? d.peers : [],
        peerCount: Number(d.peerCount) || 0,
        roomId: d.roomId || state.net.roomId,
        localName: d.localName || state.net.localName,
        status: d.status || 'solo',
      };
      if (state.open && state.tab === 'davis') renderDavisTab();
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
      if (state.open && state.tab === 'davis') renderDavisTab();
    }),
    bus.on('audio:mute', (d) => {
      if (typeof d?.muted === 'boolean') {
        state.muted = d.muted;
        if (state.open && state.tab === 'davis') renderDavisTab();
      }
    }),
    bus.on('heat:change', (d) => {
      const next = Math.max(0, Number(d?.stars) || 0);
      if (next !== state.heatStars) {
        state.heatStars = next;
        if (state.open && state.tab === 'davis') renderDavisTab();
      }
    }),
    bus.on('gps:pin', (d) => {
      state.gpsPin = d && Number.isFinite(Number(d.x)) && Number.isFinite(Number(d.z))
        ? { id: d.id || 'custom', name: d.name || 'Waypoint', x: Number(d.x), z: Number(d.z) }
        : null;
      if (state.open && state.tab === 'davis') renderDavisTab();
    }),
    bus.on('radio:state', (d) => {
      if (!d) return;
      state.radio = {
        playing: Boolean(d.enabled ?? d.playing ?? d.active ?? d.isPlaying),
        trackName: d.trackName || d.track || d.title || 'KDVS 90.3 FM',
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
  ];

  render();

  return {
    toggle,
    open,
    close,
    isOpen,
    dispose() {
      window.removeEventListener('keydown', onKeyDown);
      offs.forEach((f) => f());
      root.remove();
    },
  };
}
