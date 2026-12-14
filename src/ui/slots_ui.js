/**
 * Slots Machine Modal UI — Crazy Deeds Hot Cash 777 (3-Reel + 30s Register Smash Bonus)
 * & Tercero Cow Progressive Jackpot (5-Reel Live Pot + Confetti Celebration).
 */
import {
  DavisBus,
  SLOT_CABINETS,
  AD_PLACEMENTS,
} from '../../contracts/WORLD_CONTRACT.js';
import { STYLE_GUIDE } from '../../contracts/STYLE_GUIDE.js';
import { EXTRA_PLACEMENTS } from '../ads/ad_manager.js';
import { createTableGamesUI } from './table_games_ui.js';

const STYLE_ID = 'aggie-slots-styles';

const SYMBOLS = Object.freeze({
  DRUMSTICK:     { emoji: '🍗', label: 'Hot Chicken', color: '#ff7b29', bg: 'rgba(255, 123, 41, 0.2)' },
  PAPER_TOWEL:   { emoji: '🧻', label: 'Paper Towel', color: '#dbeafe', bg: 'rgba(219, 234, 254, 0.16)' },
  HOT_SAUCE:     { emoji: '🌶️', label: 'Ghost Pepper', color: '#ff3b30', bg: 'rgba(255, 59, 48, 0.22)' },
  CASH_REGISTER: { emoji: '🧾', label: 'Register', color: '#34c759', bg: 'rgba(52, 199, 89, 0.22)' },
  AGGIE_777:     { emoji: '7️⃣', label: 'Aggie 777', color: '#ffbf00', bg: 'rgba(255, 191, 0, 0.26)' },
  BIKE_WHEEL:    { emoji: '🚲', label: 'Bike Wheel', color: '#38bdf8', bg: 'rgba(56, 189, 248, 0.2)' },
  TURKEY:        { emoji: '🦃', label: 'Davis Turkey', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.22)' },
  DEATH_STAR:    { emoji: '🏢', label: 'Death Star', color: '#cbd5e1', bg: 'rgba(148, 163, 184, 0.22)' },
  MILK_JUG:      { emoji: '🥛', label: 'Dairy Jug', color: '#f8fafc', bg: 'rgba(248, 250, 252, 0.2)' },
  GOLDEN_COW:    { emoji: '🐄', label: 'Golden Cow', color: '#ffd700', bg: 'rgba(255, 215, 0, 0.28)' },
});

function fmtMoney(n) {
  return `$${Math.round(Number(n) || 0).toLocaleString()}`;
}

function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function emitModalState(bus) {
  const anyOpen = typeof document !== 'undefined' && document.querySelectorAll('[data-aggie-modal="open"]').length > 0;
  bus.emit('ui:modalOpen', { open: anyOpen });
}

function launchConfetti(durationMs = 4200) {
  if (typeof document === 'undefined') return;
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:900;';
  const isLow = document.documentElement?.dataset?.quality === 'low';
  const dpr = 1;
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  document.body.appendChild(canvas);
  const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
  ctx.scale(dpr, dpr);

  const colors = ['#FFBF00', '#FFD700', '#022851', '#FF453A', '#34C759', '#FFFFFF', '#38BDF8'];
  const count = isLow ? 72 : 120;
  const pieces = Array.from({ length: count }, () => ({
    x: w * (0.15 + Math.random() * 0.7),
    y: h * (0.2 + Math.random() * 0.25),
    vx: (Math.random() - 0.5) * 16,
    vy: -6 - Math.random() * 14,
    size: 6 + Math.random() * 7,
    rot: Math.random() * Math.PI * 2,
    vrot: (Math.random() - 0.5) * 0.28,
    color: colors[Math.floor(Math.random() * colors.length)],
  }));

  const start = performance.now();
  function frame(now) {
    const elapsed = now - start;
    if (elapsed > durationMs) {
      canvas.width = 1;
      canvas.height = 1;
      canvas.remove();
      return;
    }
    ctx.clearRect(0, 0, w, h);
    const alpha = elapsed > durationMs - 800 ? Math.max(0, (durationMs - elapsed) / 800) : 1;
    ctx.globalAlpha = alpha;
    for (const p of pieces) {
      p.vy += 0.34;
      p.vx *= 0.992;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vrot;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66);
      ctx.restore();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

function injectStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const t = STYLE_GUIDE.uiTokens;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    .as-slots-backdrop {
      position: fixed;
      inset: 0;
      display: none;
      align-items: center;
      justify-content: center;
      padding: 16px;
      background: radial-gradient(circle at 50% 35%, rgba(2, 40, 81, 0.72), rgba(5, 9, 18, 0.86));
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      z-index: 500;
      font-family: ${t.fontFamily};
      color: ${t.textPrimary};
    }
    .as-slots-backdrop.is-open { display: flex; }
    .as-slots-shell {
      position: relative;
      width: min(860px, 100%);
      max-height: calc(100vh - 28px);
      overflow-y: auto;
      border-radius: 26px;
      background: linear-gradient(165deg, rgba(16, 26, 48, 0.92), rgba(8, 12, 24, 0.95));
      border: 1.5px solid rgba(255, 191, 0, 0.42);
      box-shadow: 0 30px 90px rgba(0, 0, 0, 0.7), 0 0 42px rgba(255, 191, 0, 0.16);
      padding: 18px 20px 20px;
      display: flex;
      flex-direction: column;
      gap: 13px;
      transition: border-color 0.25s ease, box-shadow 0.25s ease;
    }
    .as-slots-shell.is-cow-cabinet {
      border-color: rgba(244, 241, 234, 0.62);
      box-shadow: 0 30px 90px rgba(0, 0, 0, 0.72), 0 0 46px rgba(255, 215, 0, 0.24);
      background:
        radial-gradient(circle at 96% 10%, rgba(244, 241, 234, 0.08) 0 26px, transparent 27px),
        radial-gradient(circle at 4% 90%, rgba(244, 241, 234, 0.07) 0 32px, transparent 33px),
        linear-gradient(165deg, rgba(18, 30, 44, 0.94), rgba(8, 13, 24, 0.96));
    }
    .as-cow-mascot {
      font-size: 28px;
      line-height: 1;
      display: inline-block;
      transition: transform 0.22s ease;
    }
    .as-slots-shell.is-cow-cabinet .as-cow-mascot {
      animation: as-cow-graze 2.2s ease-in-out infinite;
    }
    @keyframes as-cow-graze {
      0%, 100% { transform: translateY(0) rotate(0deg); }
      50% { transform: translateY(-3px) rotate(-6deg) scale(1.07); }
    }
    .as-jp-amount.is-pop {
      transform: scale(1.08);
      color: #fff3a3;
    }
    .as-slots-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
    }
    .as-slots-tabs {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }
    .as-slots-tab {
      border: 1px solid rgba(255, 255, 255, 0.16);
      background: rgba(255, 255, 255, 0.06);
      color: ${t.textMuted};
      font-family: inherit;
      font-size: 12.5px;
      font-weight: 700;
      padding: 8px 13px;
      border-radius: 12px;
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .as-slots-tab:hover:not(:disabled) { color: ${t.textPrimary}; border-color: rgba(255, 191, 0, 0.45); }
    .as-slots-tab.is-active {
      background: linear-gradient(135deg, rgba(255, 191, 0, 0.28), rgba(255, 191, 0, 0.1));
      color: ${t.accentGoldCss};
      border-color: ${t.accentGoldCss};
      box-shadow: 0 0 18px rgba(255, 191, 0, 0.22);
    }
    .as-slots-close {
      width: 34px;
      height: 34px;
      border-radius: 50%;
      border: 1px solid rgba(255, 255, 255, 0.18);
      background: rgba(255, 255, 255, 0.08);
      color: ${t.textPrimary};
      font-size: 16px;
      cursor: pointer;
      display: grid;
      place-items: center;
    }
    .as-slots-close:hover { background: rgba(255, 69, 58, 0.25); border-color: rgba(255, 69, 58, 0.55); }
    .as-slots-marquee {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px;
      padding: 11px 16px;
      border-radius: 16px;
      background: linear-gradient(90deg, rgba(255, 191, 0, 0.16), rgba(217, 56, 41, 0.15), rgba(255, 191, 0, 0.16));
      border: 1px solid rgba(255, 191, 0, 0.45);
    }
    .as-jp-block { display: flex; align-items: center; gap: 10px; }
    .as-jp-label { font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.1em; color: rgba(255, 232, 163, 0.85); font-weight: 700; }
    .as-jp-amount {
      font-size: 24px;
      font-weight: 800;
      color: ${t.accentGoldCss};
      font-variant-numeric: tabular-nums;
      text-shadow: 0 0 18px rgba(255, 191, 0, 0.55);
      line-height: 1.05;
      transition: transform 0.18s ease, color 0.18s ease;
    }
    .as-wallet-stats {
      display: flex;
      gap: 10px;
      align-items: center;
    }
    .as-stat-box {
      padding: 6px 12px;
      border-radius: 11px;
      background: rgba(0, 0, 0, 0.38);
      border: 1px solid rgba(255, 255, 255, 0.12);
      text-align: right;
    }
    .as-stat-k { font-size: 10px; text-transform: uppercase; letter-spacing: 0.06em; color: ${t.textMuted}; }
    .as-stat-v { font-size: 15px; font-weight: 800; font-variant-numeric: tabular-nums; color: #fff; }
    .as-stat-v--gold { color: ${t.accentGoldCss}; }

    .as-reel-stage {
      position: relative;
      padding: 18px 14px;
      border-radius: 20px;
      background: linear-gradient(180deg, rgba(4, 7, 15, 0.94), rgba(14, 21, 38, 0.92), rgba(4, 7, 15, 0.94));
      border: 2px solid rgba(255, 191, 0, 0.32);
      box-shadow: inset 0 12px 26px rgba(0, 0, 0, 0.72), inset 0 -12px 26px rgba(0, 0, 0, 0.72);
    }
    .as-payline {
      position: absolute;
      left: 8px;
      right: 8px;
      top: 50%;
      height: 2px;
      background: linear-gradient(90deg, rgba(255, 191, 0, 0.8), rgba(255, 191, 0, 0.15), rgba(255, 191, 0, 0.8));
      pointer-events: none;
      transform: translateY(-50%);
    }
    .as-reels {
      display: grid;
      gap: 10px;
      position: relative;
      z-index: 1;
    }
    .as-reels--3 { grid-template-columns: repeat(3, 1fr); }
    .as-reels--5 { grid-template-columns: repeat(5, 1fr); }
    .as-reel {
      height: 132px;
      border-radius: 16px;
      background: linear-gradient(180deg, rgba(255, 255, 255, 0.04), rgba(255, 255, 255, 0.11), rgba(255, 255, 255, 0.04));
      border: 1.5px solid rgba(255, 255, 255, 0.16);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 6px;
      padding: 8px 4px;
      transition: transform 0.14s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.2s ease, box-shadow 0.2s ease;
      overflow: hidden;
    }
    .as-reel.is-spinning .as-sym-emoji {
      filter: blur(1.2px);
      transform: scale(0.95);
    }
    .as-reel.is-thud {
      animation: as-reel-thud 0.22s cubic-bezier(0.2, 1.4, 0.4, 1);
    }
    .as-reel.is-win {
      border-color: #ffbf00;
      box-shadow: 0 0 26px rgba(255, 191, 0, 0.55), inset 0 0 18px rgba(255, 191, 0, 0.25);
    }
    @keyframes as-reel-thud {
      0% { transform: translateY(-10px) scale(0.97); }
      60% { transform: translateY(5px) scale(1.03); }
      100% { transform: translateY(0) scale(1); }
    }
    .as-sym-badge {
      width: 68px;
      height: 68px;
      border-radius: 18px;
      display: grid;
      place-items: center;
      border: 1.5px solid var(--sym-color, #ffbf00);
      background: var(--sym-bg, rgba(255, 191, 0, 0.16));
      box-shadow: 0 0 18px color-mix(in srgb, var(--sym-color, #ffbf00) 40%, transparent);
    }
    .as-sym-emoji { font-size: 36px; line-height: 1; transition: transform 0.08s ease; }
    .as-sym-name {
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.02em;
      color: var(--sym-color, #fff);
      text-align: center;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 100%;
    }
    .as-result-banner {
      min-height: 36px;
      border-radius: 12px;
      padding: 8px 14px;
      display: flex;
      align-items: center;
      justify-content: center;
      text-align: center;
      font-size: 14px;
      font-weight: 700;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.1);
      color: ${t.textMuted};
    }
    .as-result-banner.is-win {
      background: rgba(255, 191, 0, 0.18);
      border-color: rgba(255, 191, 0, 0.55);
      color: ${t.accentGoldCss};
    }
    .as-result-banner.is-jackpot {
      background: linear-gradient(90deg, rgba(255, 191, 0, 0.32), rgba(52, 199, 89, 0.25), rgba(255, 191, 0, 0.32));
      border-color: #ffd700;
      color: #fff;
      font-size: 16px;
    }
    .as-paytable {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 6px;
    }
    .as-pt-chip {
      font-size: 11px;
      font-weight: 600;
      padding: 4px 8px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.1);
      color: rgba(255, 255, 255, 0.8);
    }
    .as-controls {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
    }
    .as-bet-group {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 5px;
      border-radius: 14px;
      background: rgba(0, 0, 0, 0.35);
      border: 1px solid rgba(255, 255, 255, 0.12);
    }
    .as-bet-btn {
      border: none;
      border-radius: 10px;
      padding: 8px 12px;
      background: rgba(255, 255, 255, 0.1);
      color: #fff;
      font-family: inherit;
      font-weight: 800;
      font-size: 13px;
      cursor: pointer;
    }
    .as-bet-btn:hover:not(:disabled) { background: rgba(255, 255, 255, 0.2); }
    .as-bet-btn:disabled { opacity: 0.4; cursor: not-allowed; }
    .as-bet-val {
      min-width: 78px;
      text-align: center;
      font-weight: 800;
      font-size: 14px;
      color: ${t.accentGoldCss};
      font-variant-numeric: tabular-nums;
    }
    .as-spin-actions {
      display: flex;
      gap: 8px;
      flex: 1;
      justify-content: flex-end;
      min-width: 240px;
    }
    .as-spin-btn {
      flex: 1;
      border: none;
      border-radius: 14px;
      padding: 13px 18px;
      font-family: inherit;
      font-size: 15px;
      font-weight: 800;
      letter-spacing: 0.04em;
      cursor: pointer;
      background: linear-gradient(135deg, #ffd84d, #ffaa00);
      color: #0b1320;
      box-shadow: 0 8px 24px rgba(255, 191, 0, 0.35);
      transition: transform 0.1s ease, filter 0.15s ease;
    }
    .as-spin-btn:hover:not(:disabled) { filter: brightness(1.07); }
    .as-spin-btn:active:not(:disabled) { transform: scale(0.98); }
    .as-spin-btn:disabled { opacity: 0.45; cursor: not-allowed; }
    .as-freespin-btn {
      border: 1.5px solid rgba(52, 199, 89, 0.75);
      border-radius: 14px;
      padding: 12px 15px;
      font-family: inherit;
      font-size: 13px;
      font-weight: 800;
      cursor: pointer;
      background: linear-gradient(135deg, rgba(16, 185, 129, 0.32), rgba(52, 199, 89, 0.16));
      color: #a7f3d0;
      box-shadow: 0 0 20px rgba(52, 199, 89, 0.25);
      transition: transform 0.1s ease, filter 0.15s ease;
      white-space: nowrap;
    }
    .as-freespin-btn:hover:not(:disabled) { filter: brightness(1.12); }
    .as-freespin-btn:disabled { opacity: 0.35; cursor: not-allowed; box-shadow: none; }

    .as-reload-banner {
      display: none;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
      padding: 11px 14px;
      border-radius: 14px;
      background: linear-gradient(90deg, rgba(217, 56, 41, 0.24), rgba(255, 191, 0, 0.22));
      border: 1px solid rgba(255, 191, 0, 0.55);
    }
    .as-reload-banner.is-visible { display: flex; }
    .as-timed-banner {
      display: none;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
      padding: 9px 14px;
      border-radius: 14px;
      background: linear-gradient(90deg, rgba(255, 191, 0, 0.2), rgba(52, 199, 89, 0.16));
      border: 1px solid rgba(255, 191, 0, 0.52);
    }
    .as-timed-banner.is-visible { display: flex; }
    .as-reload-cta {
      border: none;
      border-radius: 11px;
      padding: 9px 14px;
      background: linear-gradient(135deg, #ffd84d, #ffaa00);
      color: #0b1320;
      font-family: inherit;
      font-size: 12.5px;
      font-weight: 800;
      cursor: pointer;
      box-shadow: 0 6px 18px rgba(255, 191, 0, 0.3);
    }

    /* 30s Register Smash Bonus Overlay */
    .as-bonus-overlay {
      position: absolute;
      inset: 0;
      border-radius: 26px;
      background: radial-gradient(circle at 50% 35%, rgba(34, 15, 10, 0.96), rgba(8, 12, 24, 0.98));
      display: none;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 14px;
      padding: 24px;
      z-index: 10;
      text-align: center;
      overflow: hidden;
    }
    .as-bonus-overlay.is-active { display: flex; }
    .as-bonus-title {
      font-size: 26px;
      font-weight: 900;
      color: ${t.accentGoldCss};
      text-shadow: 0 0 22px rgba(255, 191, 0, 0.55);
      letter-spacing: 0.03em;
    }
    .as-bonus-bar-wrap {
      width: min(440px, 100%);
      height: 12px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.12);
      overflow: hidden;
      border: 1px solid rgba(255, 255, 255, 0.16);
    }
    .as-bonus-bar {
      height: 100%;
      width: 100%;
      background: linear-gradient(90deg, #ff453a, #ffbf00, #34c759);
      transition: width 0.1s linear;
    }
    .as-bonus-stats {
      display: flex;
      gap: 18px;
      flex-wrap: wrap;
      justify-content: center;
      font-size: 14px;
      font-weight: 700;
    }
    .as-smash-stage {
      position: relative;
      width: 220px;
      height: 180px;
      display: grid;
      place-items: center;
    }
    .as-smash-btn {
      width: 156px;
      height: 156px;
      border-radius: 28px;
      border: 3px solid #ffbf00;
      background: radial-gradient(circle at 35% 30%, rgba(255, 191, 0, 0.35), rgba(217, 56, 41, 0.35));
      box-shadow: 0 0 36px rgba(255, 191, 0, 0.45);
      color: #fff;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 6px;
      font-family: inherit;
      font-weight: 900;
      font-size: 14px;
      animation: as-bonus-bounce 0.9s ease-in-out infinite;
      user-select: none;
    }
    .as-smash-btn:active, .as-smash-btn.is-hit {
      transform: scale(0.88) rotate(-4deg);
      animation: none;
    }
    @keyframes as-bonus-bounce {
      0%, 100% { transform: translateY(0) scale(1); }
      50% { transform: translateY(-9px) scale(1.04); }
    }
    .as-float-award {
      position: absolute;
      left: 50%;
      top: 40%;
      font-size: 24px;
      font-weight: 900;
      color: #6ee7b7;
      text-shadow: 0 2px 12px rgba(0, 0, 0, 0.85);
      pointer-events: none;
      animation: as-float-up 0.85s ease-out forwards;
    }
    @keyframes as-float-up {
      0% { opacity: 1; transform: translate(-50%, 0) scale(0.8); }
      100% { opacity: 0; transform: translate(-50%, -88px) scale(1.25); }
    }
    .as-bonus-summary {
      padding: 16px 22px;
      border-radius: 18px;
      background: rgba(52, 199, 89, 0.16);
      border: 1.5px solid rgba(52, 199, 89, 0.55);
      display: flex;
      flex-direction: column;
      gap: 10px;
      align-items: center;
    }
    @media (max-width: 560px) {
      .as-reels--5 .as-reel { height: 104px; }
      .as-reels--5 .as-sym-badge { width: 46px; height: 46px; border-radius: 12px; }
      .as-reels--5 .as-sym-emoji { font-size: 24px; }
      .as-reels--5 .as-sym-name { font-size: 9px; }
    }
  `;
  document.head.appendChild(style);
}

/** @param {{ bus?: typeof DavisBus, audio?: ReturnType<typeof import('./audio.js').createAudio> }} [opts] */
export function createSlotsUI({ bus = DavisBus, audio } = {}) {
  injectStyles();

  const TABLE_GAME_IDS = new Set(['BLACKJACK', 'POKER', 'POKER_HOLDEM', 'POKER_DRAW', 'ROULETTE', 'DICE', 'CRASH', 'DERBY', 'PLINKO']);

  const state = {
    open: false,
    mode: /** @type {'SLOTS' | 'TABLE'} */ ('SLOTS'),
    activeGame: 'CRAZY_HOT_777',
    cabinetId: 'CRAZY_HOT_777',
    bets: {
      CRAZY_HOT_777: SLOT_CABINETS.CRAZY_HOT_777.minBet,
      COW_JACKPOT: SLOT_CABINETS.COW_JACKPOT.minBet,
    },
    wallet: { aggieBucks: 20, freeSpins: 0 },
    jackpotPot: 25000,
    spinning: false,
    offerReload: false,
    offerTimedSpins: false,
    bonus: /** @type {{ cabinetId: string, bet: number, durationSeconds: number, maxSmashes: number, smashesLeft: number, total: number, startedAt: number, ended: boolean, rafId: number } | null} */ (null), // { cabinetId, bet, durationSeconds, maxSmashes, smashesLeft, total, startedAt, ended, rafId }
    pendingResult: null,
  };

  let spinTimers = [];
  let spinIntervals = [];

  const backdrop = document.createElement('div');
  backdrop.className = 'as-slots-backdrop';
  backdrop.innerHTML = `
    <div class="as-slots-shell" role="dialog" aria-modal="true" aria-label="Aggie Simulator Slots">
      <div class="as-slots-top">
        <div class="as-slots-tabs">
          <button type="button" class="as-slots-tab is-active" data-sl-cab="CRAZY_HOT_777">🌶️ 777 Slots</button>
          <button type="button" class="as-slots-tab" data-sl-cab="COW_JACKPOT">🐄 Cow Jackpot</button>
          <button type="button" class="as-slots-tab" data-sl-game="BLACKJACK">🃏 Blackjack</button>
          <button type="button" class="as-slots-tab" data-sl-game="POKER">♠️ Poker</button>
          <button type="button" class="as-slots-tab" data-sl-game="ROULETTE">🎡 Roulette</button>
          <button type="button" class="as-slots-tab" data-sl-game="DICE">🎲 Dice</button>
          <button type="button" class="as-slots-tab" data-sl-game="CRASH">🚀 Crash</button>
          <button type="button" class="as-slots-tab" data-sl-game="DERBY">🏇 Derby</button>
          <button type="button" class="as-slots-tab" data-sl-game="PLINKO">🐴 Horse Plinko</button>
        </div>
        <button type="button" class="as-slots-close" data-sl-close aria-label="Close Slots">✕</button>
      </div>

      <div class="as-slots-marquee">
        <div class="as-jp-block">
          <span class="as-cow-mascot">🐄</span>
          <div>
            <div class="as-jp-label">Tercero Cow Progressive Jackpot · 4% Live P2P Feed</div>
            <div class="as-jp-amount" data-sl-jackpot>${fmtMoney(state.jackpotPot)}</div>
          </div>
        </div>
        <div class="as-wallet-stats">
          <div class="as-stat-box">
            <div class="as-stat-k">AggieBucks</div>
            <div class="as-stat-v as-stat-v--gold" data-sl-bucks>${fmtMoney(state.wallet.aggieBucks)}</div>
          </div>
          <div class="as-stat-box">
            <div class="as-stat-k">Free Spins (2x)</div>
            <div class="as-stat-v" data-sl-spins>0</div>
          </div>
        </div>
      </div>

      <div class="as-reel-stage" data-sl-reel-stage>
        <div class="as-payline"></div>
        <div class="as-reels as-reels--3" data-sl-reels></div>
      </div>

      <div class="as-result-banner" data-sl-banner>Pull SPIN to test your luck in the Silo Speakeasy!</div>
      <div class="as-paytable" data-sl-paytable></div>
      <div data-sl-table-stage style="display:none;"></div>

      <div class="as-timed-banner" data-sl-timed>
        <div>
          <div style="font-weight:800;font-size:12.5px;color:#ffbf00;">🎁 4-Hour Bonus Spins Ready</div>
          <div style="font-size:11.5px;color:rgba(255,255,255,0.8);">Grab +3 high-multiplier free spins on the house!</div>
        </div>
        <button type="button" class="as-reload-cta" data-sl-watch-timed>Watch 15s Ad → +3 Free Spins (every 4h)</button>
      </div>

      <div class="as-reload-banner" data-sl-reload>
        <div>
          <div style="font-weight:800;font-size:13.5px;color:#ffbf00;">Low on AggieBucks?</div>
          <div style="font-size:12px;color:rgba(255,255,255,0.8);">Reload instantly with 5 high-multiplier free spins + $150!</div>
        </div>
        <button type="button" class="as-reload-cta" data-sl-watch-reload>${escHtml(AD_PLACEMENTS.REWARDED_SLOT_SPINS.ctaLabel)}</button>
      </div>

      <div class="as-controls" data-sl-controls>
        <div class="as-bet-group">
          <button type="button" class="as-bet-btn" data-sl-bet="dec">−</button>
          <div class="as-bet-val" data-sl-bet-val>$10</div>
          <button type="button" class="as-bet-btn" data-sl-bet="inc">+</button>
          <button type="button" class="as-bet-btn" data-sl-bet="max">MAX</button>
        </div>
        <div class="as-spin-actions">
          <button type="button" class="as-freespin-btn" data-sl-freespin disabled>FREE SPIN (2x!)</button>
          <button type="button" class="as-spin-btn" data-sl-spin>SPIN</button>
        </div>
      </div>

      <div class="as-bonus-overlay" data-sl-bonus></div>
    </div>
  `;
  document.body.appendChild(backdrop);

  const shellEl = /** @type {HTMLElement} */ (backdrop.querySelector('.as-slots-shell'));
  const cabTabs = /** @type {HTMLButtonElement[]} */ ([...backdrop.querySelectorAll('[data-sl-cab]')]);
  const gameTabs = /** @type {HTMLButtonElement[]} */ ([...backdrop.querySelectorAll('[data-sl-game]')]);
  const jackpotEl = /** @type {HTMLElement} */ (backdrop.querySelector('[data-sl-jackpot]'));
  const bucksEl = /** @type {HTMLElement} */ (backdrop.querySelector('[data-sl-bucks]'));
  const spinsEl = /** @type {HTMLElement} */ (backdrop.querySelector('[data-sl-spins]'));
  const reelStageEl = /** @type {HTMLElement} */ (backdrop.querySelector('[data-sl-reel-stage]'));
  const reelsEl = /** @type {HTMLElement} */ (backdrop.querySelector('[data-sl-reels]'));
  const bannerEl = /** @type {HTMLElement} */ (backdrop.querySelector('[data-sl-banner]'));
  const paytableEl = /** @type {HTMLElement} */ (backdrop.querySelector('[data-sl-paytable]'));
  const tableStageEl = /** @type {HTMLElement} */ (backdrop.querySelector('[data-sl-table-stage]'));
  const controlsEl = /** @type {HTMLElement} */ (backdrop.querySelector('[data-sl-controls]'));
  const timedEl = /** @type {HTMLElement} */ (backdrop.querySelector('[data-sl-timed]'));
  const reloadEl = /** @type {HTMLElement} */ (backdrop.querySelector('[data-sl-reload]'));
  const betValEl = /** @type {HTMLElement} */ (backdrop.querySelector('[data-sl-bet-val]'));
  const spinBtn = /** @type {HTMLButtonElement} */ (backdrop.querySelector('[data-sl-spin]'));
  const freeSpinBtn = /** @type {HTMLButtonElement} */ (backdrop.querySelector('[data-sl-freespin]'));
  const betBtns = /** @type {HTMLButtonElement[]} */ ([...backdrop.querySelectorAll('[data-sl-bet]')]);
  const bonusEl = /** @type {HTMLElement} */ (backdrop.querySelector('[data-sl-bonus]'));

  const tableGamesUI = createTableGamesUI({
    container: tableStageEl,
    bus,
    audio,
    launchConfetti,
    getWallet: () => state.wallet,
  });

  function playSfx(name) {
    try { audio?.play?.(name); } catch { /* ignore */ }
  }

  function clearSpinTimers() {
    spinTimers.forEach((id) => clearTimeout(id));
    spinIntervals.forEach((id) => clearInterval(id));
    spinTimers = [];
    spinIntervals = [];
  }

  function symbolMarkup(symId) {
    const info = SYMBOLS[symId] || { emoji: '⭐', label: symId, color: '#ffbf00', bg: 'rgba(255,191,0,0.2)' };
    return `
      <div class="as-sym-badge" style="--sym-color:${info.color};--sym-bg:${info.bg};">
        <span class="as-sym-emoji">${info.emoji}</span>
      </div>
      <div class="as-sym-name" style="--sym-color:${info.color};">${escHtml(info.label)}</div>
    `;
  }

  function currentCabinet() {
    return SLOT_CABINETS[state.cabinetId] || SLOT_CABINETS.CRAZY_HOT_777;
  }

  function renderReelsIdle() {
    const cab = currentCabinet();
    reelsEl.className = `as-reels as-reels--${cab.reels}`;
    const defaults = cab.id === 'CRAZY_HOT_777'
      ? ['HOT_SAUCE', 'AGGIE_777', 'CASH_REGISTER']
      : ['BIKE_WHEEL', 'TURKEY', 'GOLDEN_COW', 'MILK_JUG', 'DEATH_STAR'];
    reelsEl.innerHTML = defaults.slice(0, cab.reels).map((sym, idx) => `
      <div class="as-reel" data-reel-idx="${idx}">${symbolMarkup(sym)}</div>
    `).join('');
  }

  function renderPaytable() {
    const cab = currentCabinet();
    const chips = cab.symbols.map((sym) => {
      const s = SYMBOLS[sym];
      const mult = cab.payoutMultipliers[sym];
      const extra = sym === 'GOLDEN_COW'
        ? '5x = JACKPOT'
        : sym === 'CASH_REGISTER'
          ? `3x = ${mult}x + BONUS`
          : `${cab.reels === 3 ? '3x' : 'Run'} = ${mult}x`;
      return `<span class="as-pt-chip">${s?.emoji ?? ''} ${extra}</span>`;
    });
    paytableEl.innerHTML = chips.join('');
  }

  function updateControls() {
    const cab = currentCabinet();
    const bet = state.bets[cab.id];
    const isTable = state.mode === 'TABLE';
    shellEl.classList.toggle('is-cow-cabinet', !isTable && cab.id === 'COW_JACKPOT');
    reelStageEl.style.display = isTable ? 'none' : '';
    bannerEl.style.display = isTable ? 'none' : '';
    paytableEl.style.display = isTable ? 'none' : '';
    controlsEl.style.display = isTable ? 'none' : '';
    tableStageEl.style.display = isTable ? '' : 'none';

    betValEl.textContent = fmtMoney(bet);
    bucksEl.textContent = fmtMoney(state.wallet.aggieBucks);
    spinsEl.textContent = String(state.wallet.freeSpins);
    jackpotEl.textContent = fmtMoney(state.jackpotPot);

    const locked = state.spinning || Boolean(state.bonus && !state.bonus.ended) || tableGamesUI.isFlyingCrash();
    cabTabs.forEach((b) => {
      b.classList.toggle('is-active', !isTable && b.dataset.slCab === cab.id);
      b.disabled = locked;
    });
    const normGame = state.activeGame.startsWith('POKER') ? 'POKER' : state.activeGame;
    gameTabs.forEach((b) => {
      b.classList.toggle('is-active', isTable && b.dataset.slGame === normGame);
      b.disabled = locked;
    });
    betBtns.forEach((b) => { b.disabled = locked; });
    spinBtn.disabled = locked;
    spinBtn.textContent = state.spinning ? 'SPINNING…' : `SPIN (${fmtMoney(bet)})`;
    spinBtn.title = 'Pull Spin (or press Space)';

    freeSpinBtn.disabled = locked || state.wallet.freeSpins <= 0;
    freeSpinBtn.textContent = state.wallet.freeSpins > 0
      ? `FREE SPIN (2x!) · ${state.wallet.freeSpins}`
      : 'FREE SPIN (2x!)';

    const broke = state.wallet.aggieBucks < 10;
    reloadEl.classList.toggle('is-visible', state.offerReload || (broke && (isTable || state.wallet.freeSpins <= 0)));
    timedEl.classList.toggle('is-visible', !isTable && state.offerTimedSpins);
  }

  function setBanner(text, tone = '') {
    bannerEl.textContent = text;
    bannerEl.className = `as-result-banner${tone ? ` is-${tone}` : ''}`;
  }

  function switchCabinet(cabinetId) {
    if (!SLOT_CABINETS[cabinetId] || state.spinning || (state.bonus && !state.bonus.ended) || tableGamesUI.isFlyingCrash()) return;
    state.mode = 'SLOTS';
    state.cabinetId = cabinetId;
    state.activeGame = cabinetId;
    renderReelsIdle();
    renderPaytable();
    setBanner(
      cabinetId === 'CRAZY_HOT_777'
        ? 'Crazy Deeds Hot Cash 777 — Land 3x 🧾 for 30s Register Smash Bonus!'
        : 'Tercero Cow Progressive — Land 5x 🐄 to claim the live lobby Jackpot!',
    );
    updateControls();
  }

  function switchTableGame(gameId) {
    if (!TABLE_GAME_IDS.has(gameId) || state.spinning || (state.bonus && !state.bonus.ended) || tableGamesUI.isFlyingCrash()) return;
    state.mode = 'TABLE';
    state.activeGame = gameId;
    tableGamesUI.setGame(gameId);
    updateControls();
  }

  function adjustBet(action) {
    const cab = currentCabinet();
    const step = cab.id === 'CRAZY_HOT_777' ? 10 : 25;
    let bet = state.bets[cab.id];
    if (action === 'dec') bet -= step;
    else if (action === 'inc') bet += step;
    else if (action === 'max') bet = Math.min(cab.maxBet, Math.max(cab.minBet, state.wallet.aggieBucks));
    state.bets[cab.id] = Math.round(Math.min(cab.maxBet, Math.max(cab.minBet, bet)));
    playSfx('click');
    updateControls();
  }

  function triggerSpin(useFreeSpin = false) {
    if (state.spinning || (state.bonus && !state.bonus.ended)) return;
    const cab = currentCabinet();
    const bet = state.bets[cab.id];
    state.pendingResult = null;
    state.spinning = true;
    setBanner(useFreeSpin ? '🎟️ FREE SPIN (2x Payout Boost)...' : 'Spinning the reels...');
    updateControls();

    // Emit synchronously to casino.js; if valid, slots:result fires immediately and populates state.pendingResult
    bus.emit('slots:spin', useFreeSpin ? { cabinetId: cab.id, useFreeSpin: true } : { cabinetId: cab.id, bet });

    if (!state.pendingResult) {
      // Spin was rejected (out of cash or no free spins)
      state.spinning = false;
      updateControls();
      return;
    }

    animateSpinResult(state.pendingResult);
  }

  function animateSpinResult(res) {
    clearSpinTimers();
    const cab = SLOT_CABINETS[res.cabinetId] || currentCabinet();
    if (cab.id !== state.cabinetId) {
      state.cabinetId = cab.id;
      renderReelsIdle();
      renderPaytable();
    }

    const reelEls = /** @type {HTMLElement[]} */ ([...reelsEl.querySelectorAll('.as-reel')]);
    const pool = cab.symbols;
    const stopped = Array.from({ length: reelEls.length }, () => false);

    reelEls.forEach((el) => {
      el.classList.remove('is-win', 'is-thud');
      el.classList.add('is-spinning');
    });

    let tickCount = 0;
    const cycleId = setInterval(() => {
      tickCount++;
      if (tickCount % 2 === 1) playSfx('reelTick');
      reelEls.forEach((el, idx) => {
        if (stopped[idx]) return;
        const sym = pool[Math.floor(Math.random() * pool.length)];
        el.innerHTML = symbolMarkup(sym);
      });
    }, 55);
    spinIntervals.push(cycleId);

    const baseDelay = cab.reels === 3 ? 420 : 380;
    const stagger = cab.reels === 3 ? 310 : 280;

    reelEls.forEach((el, idx) => {
      const stopAt = baseDelay + idx * stagger;
      const tid = setTimeout(() => {
        stopped[idx] = true;
        el.classList.remove('is-spinning');
        el.innerHTML = symbolMarkup(res.stops[idx]);
        void el.offsetWidth;
        el.classList.add('is-thud');
        playSfx('reelStop');

        if (idx === reelEls.length - 1) {
          clearSpinTimers();
          finishSpinAnimation(res, reelEls);
        }
      }, stopAt);
      spinTimers.push(tid);
    });
  }

  function finishSpinAnimation(res, reelEls) {
    state.spinning = false;
    state.pendingResult = null;

    if (res.payout > 0 || res.isJackpot || res.isBonusRound) {
      reelEls.forEach((el) => el.classList.add('is-win'));
    }

    if (res.isJackpot) {
      playSfx('jackpot');
      setBanner(`🐄 JACKPOT!! YOU WON ${fmtMoney(res.payout)} AGGIEBUCKS!! 🐄`, 'jackpot');
      launchConfetti(4800);
    } else if (res.isBonusRound) {
      playSfx('win');
      setBanner(`🧾 3x CASH REGISTERS! +${fmtMoney(res.payout)} + 30s REGISTER SMASH BONUS!`, 'win');
      if (state.bonus && !state.bonus.ended) renderBonusOverlay();
    } else if (res.payout > 0) {
      playSfx('win');
      const lead = Array.isArray(res.stops) ? res.stops[0] : '';
      if (res.cabinetId === 'COW_JACKPOT' && (lead === 'GOLDEN_COW' || lead === 'MILK_JUG')) {
        playSfx('cowMoo');
        launchConfetti(2200);
        setBanner(`🐄 DAIRY WINNER! +${fmtMoney(res.payout)} AggieBucks!`, 'win');
      } else {
        setBanner(`🔥 WINNER! +${fmtMoney(res.payout)} AggieBucks!`, 'win');
      }
    } else {
      setBanner('No match — spin again!');
    }
    updateControls();
  }

  // ---------- 30-Second Register Smash Bonus ----------
  function startBonusUI(d) {
    if (state.bonus?.rafId) cancelAnimationFrame(state.bonus.rafId);
    state.bonus = {
      cabinetId: d.cabinetId,
      bet: Number(d.bet) || 10,
      durationSeconds: Number(d.durationSeconds) || 30,
      maxSmashes: Number(d.maxSmashes) || 10,
      smashesLeft: Number(d.maxSmashes) || 10,
      total: 0,
      startedAt: performance.now(),
      ended: false,
      rafId: 0,
    };

    // Wait briefly if reels are still landing so player sees the 3x registers, then reveal bonus overlay
    if (!state.spinning) renderBonusOverlay();
  }

  function renderBonusOverlay() {
    const b = state.bonus;
    if (!b) {
      bonusEl.classList.remove('is-active');
      bonusEl.innerHTML = '';
      return;
    }
    bonusEl.classList.add('is-active');

    if (b.ended) {
      bonusEl.innerHTML = `
        <div class="as-bonus-title">🧾 REGISTER SMASH COMPLETE!</div>
        <div class="as-bonus-summary">
          <div style="font-size:14px;color:rgba(255,255,255,0.85);">Total Bonus Winnings Banked</div>
          <div style="font-size:36px;font-weight:900;color:#ffbf00;">+${fmtMoney(b.total)}</div>
          <button type="button" class="as-spin-btn" style="flex:none;min-width:210px;" data-sl-bonus-done>Collect & Keep Spinning</button>
        </div>
      `;
      return;
    }

    bonusEl.innerHTML = `
      <div class="as-bonus-title">💥 30s REGISTER SMASH BONUS!</div>
      <div style="font-size:13px;color:rgba(255,255,255,0.8);">Smash the stolen Crazy Deeds register as fast as you can!</div>
      <div class="as-bonus-bar-wrap"><div class="as-bonus-bar" data-sl-bbar></div></div>
      <div class="as-bonus-stats">
        <span>⏱️ <strong data-sl-btime>${b.durationSeconds}s</strong></span>
        <span>🔨 Smashes Left: <strong data-sl-bleft>${b.smashesLeft}</strong> / ${b.maxSmashes}</span>
        <span>💵 Bonus Total: <strong style="color:#ffbf00;" data-sl-btotal>${fmtMoney(b.total)}</strong></span>
      </div>
      <div class="as-smash-stage" data-sl-stage>
        <button type="button" class="as-smash-btn" data-sl-smash>
          <span style="font-size:58px;line-height:1;">🧾</span>
          <span>SMASH!</span>
        </button>
      </div>
    `;

    const barEl = /** @type {HTMLElement} */ (bonusEl.querySelector('[data-sl-bbar]'));
    const timeEl = /** @type {HTMLElement} */ (bonusEl.querySelector('[data-sl-btime]'));

    const tick = () => {
      if (!state.bonus || state.bonus.ended) return;
      const elapsed = (performance.now() - state.bonus.startedAt) / 1000;
      const left = Math.max(0, state.bonus.durationSeconds - elapsed);
      const pct = Math.max(0, Math.min(100, (left / state.bonus.durationSeconds) * 100));
      if (barEl) barEl.style.width = `${pct}%`;
      if (timeEl) timeEl.textContent = `${Math.ceil(left)}s`;
      state.bonus.rafId = requestAnimationFrame(tick);
    };
    /** @type {NonNullable<typeof state.bonus>} */ (state.bonus).rafId = requestAnimationFrame(tick);
  }

  function handleBonusSmashResult(d) {
    if (!state.bonus) return;
    state.bonus.total = Number(d?.total) || state.bonus.total;
    // Number() never returns null, so `??` never fell back: a missing field became NaN.
    if (Number.isFinite(Number(d?.smashesLeft))) state.bonus.smashesLeft = Number(d.smashesLeft);
    playSfx('smash');

    const leftEl = /** @type {HTMLElement} */ (bonusEl.querySelector('[data-sl-bleft]'));
    const totalEl = /** @type {HTMLElement} */ (bonusEl.querySelector('[data-sl-btotal]'));
    const stageEl = /** @type {HTMLElement} */ (bonusEl.querySelector('[data-sl-stage]'));
    const btnEl = /** @type {HTMLElement} */ (bonusEl.querySelector('[data-sl-smash]'));
    if (leftEl) leftEl.textContent = String(state.bonus.smashesLeft);
    if (totalEl) totalEl.textContent = fmtMoney(state.bonus.total);

    if (btnEl) {
      btnEl.classList.add('is-hit');
      setTimeout(() => btnEl.classList.remove('is-hit'), 110);
    }
    if (stageEl && Number(d?.award) > 0) {
      const pop = document.createElement('div');
      pop.className = 'as-float-award';
      pop.textContent = `+${fmtMoney(d.award)}`;
      pop.style.left = `${40 + Math.random() * 20}%`;
      stageEl.appendChild(pop);
      setTimeout(() => pop.remove(), 900);
    }
  }

  function handleBonusEnd(d) {
    if (!state.bonus) return;
    if (state.bonus.rafId) cancelAnimationFrame(state.bonus.rafId);
    state.bonus.ended = true;
    if (Number.isFinite(Number(d?.total))) state.bonus.total = Number(d.total);
    playSfx('win');
    launchConfetti(2800);
    renderBonusOverlay();
    updateControls();
  }

  function open(targetId = 'CRAZY_HOT_777') {
    if (TABLE_GAME_IDS.has(targetId)) {
      state.mode = 'TABLE';
      state.activeGame = targetId;
      tableGamesUI.setGame(targetId);
    } else if (SLOT_CABINETS[targetId]) {
      state.mode = 'SLOTS';
      state.cabinetId = targetId;
      state.activeGame = targetId;
    } else {
      state.mode = 'SLOTS';
      state.cabinetId = 'CRAZY_HOT_777';
      state.activeGame = 'CRAZY_HOT_777';
    }
    if (!state.open) {
      state.open = true;
      backdrop.classList.add('is-open');
      backdrop.setAttribute('data-aggie-modal', 'open');
      emitModalState(bus);
      playSfx('click');
    }
    renderReelsIdle();
    renderPaytable();
    if (state.mode === 'TABLE') tableGamesUI.render();
    updateControls();
  }

  function close() {
    if (!state.open) return;
    if (state.bonus && !state.bonus.ended) {
      bus.emit('toast', { text: 'Finish your Register Smash Bonus first!', tone: 'info' });
      return;
    }
    clearSpinTimers();
    state.spinning = false;
    state.bonus = null;
    bonusEl.classList.remove('is-active');
    state.open = false;
    backdrop.classList.remove('is-open');
    backdrop.removeAttribute('data-aggie-modal');
    emitModalState(bus);
    playSfx('click');
  }

  function isOpen() {
    return state.open;
  }

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) { close(); return; }
    if (/** @type {Element} */ (e.target).closest('[data-sl-close]')) { close(); return; }

    const cabBtn = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('[data-sl-cab]'));
    if (cabBtn) { playSfx('click'); switchCabinet(cabBtn.dataset.slCab); return; }

    const gameBtn = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('[data-sl-game]'));
    if (gameBtn && gameBtn.dataset.slGame) { playSfx('click'); switchTableGame(gameBtn.dataset.slGame); return; }

    const betBtn = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('[data-sl-bet]'));
    if (betBtn) { adjustBet(betBtn.dataset.slBet); return; }

    if (/** @type {Element} */ (e.target).closest('[data-sl-spin]')) { triggerSpin(false); return; }
    if (/** @type {Element} */ (e.target).closest('[data-sl-freespin]')) { triggerSpin(true); return; }

    if (/** @type {Element} */ (e.target).closest('[data-sl-watch-reload]')) {
      playSfx('click');
      bus.emit('ads:watch', { placementId: AD_PLACEMENTS.REWARDED_SLOT_SPINS.placementId });
      return;
    }

    if (/** @type {Element} */ (e.target).closest('[data-sl-watch-timed]')) {
      playSfx('click');
      state.offerTimedSpins = false;
      updateControls();
      bus.emit('ads:watch', { placementId: EXTRA_PLACEMENTS.REWARDED_TIMED_SPINS.placementId });
      return;
    }

    if (/** @type {Element} */ (e.target).closest('[data-sl-smash]')) {
      bus.emit('slots:bonusSmash', {});
      return;
    }

    if (/** @type {Element} */ (e.target).closest('[data-sl-bonus-done]')) {
      playSfx('click');
      state.bonus = null;
      bonusEl.classList.remove('is-active');
      bonusEl.innerHTML = '';
      updateControls();
    }
  });

  const onKeyDown = (e) => {
    if (!state.open) return;
    if (e.code === 'Escape') {
      // Do not close while Register Smash bonus is active (or while another higher modal like House Ad is open)
      if (state.bonus && !state.bonus.ended) return;
      if (document.querySelector('[data-aggie-top-modal="open"]')) return;
      e.preventDefault();
      close();
    } else if (e.code === 'Space' && !e.repeat) {
      if (document.querySelector('[data-aggie-top-modal="open"]')) return;
      if (state.mode === 'TABLE') return;
      if (state.bonus && !state.bonus.ended) {
        e.preventDefault();
        bus.emit('slots:bonusSmash', {});
      } else if (!state.spinning && !state.bonus) {
        e.preventDefault();
        const cab = currentCabinet();
        const useFree = state.wallet.aggieBucks < state.bets[cab.id] && state.wallet.freeSpins > 0;
        triggerSpin(useFree);
      }
    }
  };
  window.addEventListener('keydown', onKeyDown);

  const offs = [
    bus.on('slots:open', (d) => open(d?.cabinetId || d?.gameId || 'CRAZY_HOT_777')),
    bus.on('casino:open', (d) => open(d?.gameId || d?.cabinetId || 'BLACKJACK')),
    bus.on('casino:tableState', () => {
      if (state.open && state.mode === 'TABLE') updateControls();
    }),
    bus.on('slots:result', (d) => {
      if (!d) return;
      state.pendingResult = d;
    }),
    bus.on('slots:bonus', (d) => startBonusUI(d)),
    bus.on('slots:bonusSmashResult', (d) => handleBonusSmashResult(d)),
    bus.on('slots:bonusEnd', (d) => handleBonusEnd(d)),
    bus.on('jackpot:update', (d) => {
      if (Number.isFinite(d?.pot)) {
        const grew = d.pot > state.jackpotPot;
        state.jackpotPot = d.pot;
        jackpotEl.textContent = fmtMoney(state.jackpotPot);
        if (grew && state.open) {
          jackpotEl.classList.add('is-pop');
          setTimeout(() => jackpotEl.classList.remove('is-pop'), 220);
        }
      }
    }),
    bus.on('jackpot:remoteWon', () => {
      playSfx('jackpot');
      launchConfetti(4200);
    }),
    bus.on('wallet:update', (d) => {
      if (!d) return;
      state.wallet.aggieBucks = Number(d.aggieBucks) || 0;
      state.wallet.freeSpins = Number(d.freeSpins) || 0;
      if (state.wallet.aggieBucks >= currentCabinet().minBet || state.wallet.freeSpins > 0) {
        state.offerReload = false;
      }
      if (state.open) updateControls();
    }),
    bus.on('ads:offer', (d) => {
      if (d?.placementId === AD_PLACEMENTS.REWARDED_SLOT_SPINS.placementId) {
        state.offerReload = true;
        if (state.open) updateControls();
      } else if (d?.placementId === EXTRA_PLACEMENTS.REWARDED_TIMED_SPINS.placementId) {
        state.offerTimedSpins = true;
        if (state.open) updateControls();
      }
    }),
    bus.on('ads:rewarded', (d) => {
      if (d?.placementId === AD_PLACEMENTS.REWARDED_SLOT_SPINS.placementId) {
        state.offerReload = false;
        if (state.open) {
          setBanner('🎟️ Reloaded! +5 Free Spins (2x!) & +$150 AggieBucks!', 'win');
          updateControls();
        }
      } else if (d?.placementId === EXTRA_PLACEMENTS.REWARDED_TIMED_SPINS.placementId) {
        state.offerTimedSpins = false;
        if (state.open) {
          setBanner('🎟️ Bonus Claimed! +3 Free Spins (2x!) added!', 'win');
          updateControls();
        }
      }
    }),
  ];

  renderReelsIdle();
  renderPaytable();
  updateControls();

  return {
    open,
    close,
    isOpen,
    dispose() {
      clearSpinTimers();
      if (state.bonus?.rafId) cancelAnimationFrame(state.bonus.rafId);
      tableGamesUI.dispose();
      window.removeEventListener('keydown', onKeyDown);
      offs.forEach((f) => f());
      backdrop.remove();
    },
  };
}
