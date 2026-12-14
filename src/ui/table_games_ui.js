/**
 * Silo Sub-Basement Speakeasy Interactive Table & Arcade UI:
 * Blackjack, Texas Hold'em & 5-Card Draw Poker, European Roulette,
 * Cowbell High-Low Dice, and Real-Time Methane Multiplier Crash.
 */
import { STYLE_GUIDE } from '../../contracts/STYLE_GUIDE.js';

const STYLE_ID = 'aggie-table-games-styles';

const RED_NUMS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);

const ROULETTE_BET_LABELS = Object.freeze({
  red: 'Red (2x)',
  black: 'Black (2x)',
  even: 'Even (2x)',
  odd: 'Odd (2x)',
  low: '1–18 (2x)',
  high: '19–36 (2x)',
  dozen1: '1st 12 (3x)',
  dozen2: '2nd 12 (3x)',
  dozen3: '3rd 12 (3x)',
});

const DICE_OPTIONS = Object.freeze([
  { kind: 'under7', title: 'Under 7', sub: '2.3x' },
  { kind: 'lucky7', title: 'Lucky 7', sub: '5.5x' },
  { kind: 'over7', title: 'Over 7', sub: '2.3x' },
  { kind: 'field', title: 'Field 2,3,4,9-12', sub: '2x–4x' },
  { kind: 'hardways', title: 'Hardways 4-10', sub: '8x' },
  { kind: 'boxcars_snake', title: '2 or 12', sub: '32x' },
]);

const DERBY_CHIPS = Object.freeze([10, 25, 50, 100, 250, 500]);
const DERBY_RACE_DURATION_MS = 2800;

/** @param {number} winOdds */
function derbyPlaceOdds(winOdds) {
  return Math.max(1.4, Number((winOdds * 0.48).toFixed(2)));
}

/** @param {number} odds1 @param {number} odds2 */
function derbyExactaOdds(odds1, odds2) {
  return Math.min(28, Math.round(odds1 * odds2 * 0.55));
}

/**
 * Interpolate a 12-point 0..1 curve at normalized time t in [0, 1].
 * @param {number[] | undefined} curve
 * @param {number} t
 */
function interpolateDerbyCurve(curve, t) {
  if (!Array.isArray(curve) || curve.length === 0) return 0;
  const maxIdx = curve.length - 1;
  const pos = Math.max(0, Math.min(1, t)) * maxIdx;
  const i0 = Math.floor(pos);
  const i1 = Math.min(maxIdx, i0 + 1);
  const frac = pos - i0;
  const v0 = Number(curve[i0]) || 0;
  const v1 = Number(curve[i1]) || 0;
  return v0 + (v1 - v0) * frac;
}

/** @param {number} rank */
function derbyRankBadge(rank) {
  if (rank === 0) return '🥇';
  if (rank === 1) return '🥈';
  if (rank === 2) return '🥉';
  return `${rank + 1}th`;
}

const fmtMoney = (n) => `$${Math.round(Number(n) || 0).toLocaleString()}`;

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** @param {any} card @param {{ clickable?: boolean, held?: boolean, idx?: number }} [opts] */
function renderCardHtml(card, opts = {}) {
  if (!card || card.hidden) {
    return `<div class="tg-card is-back" aria-label="Hidden Card">🐄</div>`;
  }
  const cls = ['tg-card'];
  if (card.color === 'red') cls.push('is-red');
  if (opts.clickable) cls.push('tg-card-btn');
  if (opts.held) cls.push('is-held');
  return opts.clickable
    ? `<button type="button" class="${cls.join(' ')}" data-tg-hold="${opts.idx}">${esc(card.label)}<span class="tg-card-suit">${esc(card.suit)}</span>${opts.held ? '<span class="tg-hold-tag">HOLD</span>' : ''}</button>`
    : `<div class="${cls.join(' ')}"><span class="tg-card-rank">${esc(card.label)}</span><span class="tg-card-suit">${esc(card.suit)}</span></div>`;
}

function injectStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const t = STYLE_GUIDE.uiTokens;
  const s = document.createElement('style');
  s.id = STYLE_ID;
  s.textContent = `
    .tg-root { display: flex; flex-direction: column; gap: 11px; color: ${t.textPrimary}; }
    .tg-felt {
      border-radius: 18px;
      padding: 14px;
      border: 1.5px solid rgba(255, 191, 0, 0.32);
      background: radial-gradient(circle at 50% 20%, rgba(16, 86, 52, 0.56), rgba(8, 22, 18, 0.94));
      box-shadow: inset 0 10px 26px rgba(0,0,0,0.65);
      display: flex;
      flex-direction: column;
      gap: 11px;
    }
    .tg-felt--blue {
      background: radial-gradient(circle at 50% 20%, rgba(18, 66, 118, 0.56), rgba(8, 16, 32, 0.94));
    }
    .tg-felt--crimson {
      background: radial-gradient(circle at 50% 20%, rgba(112, 22, 36, 0.56), rgba(22, 8, 14, 0.95));
    }
    .tg-felt--space {
      background: radial-gradient(circle at 50% 25%, rgba(92, 26, 88, 0.52), rgba(7, 11, 22, 0.96));
    }
    .tg-head-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
    .tg-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; font-weight: 800; color: rgba(255, 228, 158, 0.85); }
    .tg-pill { font-size: 11.5px; font-weight: 700; padding: 3px 9px; border-radius: 999px; background: rgba(0,0,0,0.42); border: 1px solid rgba(255,255,255,0.16); color: #fff; }
    .tg-pill--gold { color: ${t.accentGoldCss}; border-color: rgba(255,191,0,0.48); }
    .tg-cards { display: flex; flex-wrap: wrap; gap: 8px; min-height: 82px; align-items: center; }
    .tg-card {
      width: 56px; height: 78px; border-radius: 10px; padding: 5px 6px;
      background: linear-gradient(160deg, #ffffff, #edf2f7); color: #111827;
      border: 1.5px solid rgba(15, 23, 42, 0.25); box-shadow: 0 6px 14px rgba(0,0,0,0.45);
      display: flex; flex-direction: column; justify-content: space-between;
      font-weight: 900; user-select: none; position: relative; transition: transform 0.12s ease, box-shadow 0.12s ease;
    }
    .tg-card.is-red { color: #d92d20; }
    .tg-card.is-back {
      background: repeating-linear-gradient(45deg, #022851, #022851 6px, #0b3c75 6px, #0b3c75 12px);
      color: #ffbf00; border-color: rgba(255,191,0,0.7); align-items: center; justify-content: center; font-size: 22px;
    }
    .tg-card-btn { cursor: pointer; }
    .tg-card-btn:hover { transform: translateY(-3px); }
    .tg-card-btn.is-held {
      transform: translateY(-6px);
      border-color: #ffbf00;
      box-shadow: 0 0 18px rgba(255,191,0,0.65);
    }
    .tg-hold-tag {
      position: absolute; bottom: -8px; left: 50%; transform: translateX(-50%);
      background: #ffbf00; color: #09101d; font-size: 9px; font-weight: 900;
      padding: 1px 6px; border-radius: 999px; letter-spacing: 0.05em;
    }
    .tg-card-rank { font-size: 14px; line-height: 1; }
    .tg-card-suit { font-size: 22px; line-height: 1; align-self: center; }
    .tg-hand-box {
      padding: 9px 11px; border-radius: 13px; background: rgba(0,0,0,0.28);
      border: 1px solid rgba(255,255,255,0.12); display: flex; flex-direction: column; gap: 6px;
    }
    .tg-hand-box.is-active { border-color: #ffbf00; box-shadow: 0 0 16px rgba(255,191,0,0.25); }
    .tg-banner {
      padding: 9px 12px; border-radius: 12px; font-size: 13px; font-weight: 700; text-align: center;
      background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.12); color: #e2e8f0;
    }
    .tg-banner.is-win { background: rgba(52, 199, 89, 0.2); border-color: rgba(52, 199, 89, 0.55); color: #a7f3d0; }
    .tg-banner.is-lose { background: rgba(239, 68, 68, 0.16); border-color: rgba(239, 68, 68, 0.45); color: #fecaca; }
    .tg-actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; justify-content: space-between; }
    .tg-btn-row { display: flex; flex-wrap: wrap; gap: 7px; align-items: center; }
    .tg-btn {
      border: 1px solid rgba(255,255,255,0.18); border-radius: 11px; padding: 9px 13px;
      background: rgba(255,255,255,0.1); color: #fff; font-family: inherit;
      font-size: 12.5px; font-weight: 800; cursor: pointer; transition: filter 0.12s ease, transform 0.08s ease;
    }
    .tg-btn:hover:not(:disabled) { filter: brightness(1.15); border-color: rgba(255,191,0,0.55); }
    .tg-btn:active:not(:disabled) { transform: scale(0.97); }
    .tg-btn:disabled { opacity: 0.36; cursor: not-allowed; }
    .tg-btn--gold {
      background: linear-gradient(135deg, #ffd84d, #ffaa00); color: #09101d; border-color: #ffbf00;
      box-shadow: 0 6px 18px rgba(255,191,0,0.3);
    }
    .tg-btn--emerald {
      background: linear-gradient(135deg, rgba(16,185,129,0.85), rgba(5,150,105,0.9)); border-color: #34d399; color: #fff;
    }
    .tg-btn--red {
      background: linear-gradient(135deg, rgba(225,29,72,0.85), rgba(159,18,57,0.9)); border-color: #fb7185; color: #fff;
    }
    .tg-btn.is-active { background: rgba(255,191,0,0.24); border-color: #ffbf00; color: #ffdf73; }
    .tg-chips { display: flex; gap: 5px; align-items: center; flex-wrap: wrap; }
    .tg-chip {
      border: 1.5px dashed rgba(255,255,255,0.35); border-radius: 999px; padding: 5px 10px;
      background: rgba(2,40,81,0.75); color: #ffdf73; font-family: inherit; font-size: 11.5px; font-weight: 800; cursor: pointer;
    }
    .tg-chip:hover { border-color: #ffbf00; background: rgba(255,191,0,0.2); color: #fff; }
    .tg-roul-grid {
      display: grid; grid-template-columns: 44px repeat(12, minmax(0, 1fr)); gap: 4px; align-items: stretch;
    }
    .tg-roul-cell {
      border: 1px solid rgba(255,255,255,0.22); border-radius: 7px; padding: 6px 2px;
      font-family: inherit; font-size: 11px; font-weight: 800; color: #fff; cursor: pointer;
      display: flex; flex-direction: column; align-items: center; justify-content: center; position: relative;
    }
    .tg-roul-cell.is-zero { grid-row: span 3; background: #047857; }
    .tg-roul-cell.is-red { background: #991b1b; }
    .tg-roul-cell.is-black { background: #111827; }
    .tg-roul-cell.is-picked { box-shadow: 0 0 0 2px #ffbf00 inset, 0 0 12px rgba(255,191,0,0.65); }
    .tg-outside-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
    .tg-dice-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 7px; }
    .tg-die-pair { display: flex; justify-content: center; gap: 14px; font-size: 32px; font-weight: 900; padding: 6px 0; }
    .tg-die {
      width: 54px; height: 54px; border-radius: 13px; background: #f8fafc; color: #0f172a;
      display: grid; place-items: center; box-shadow: 0 6px 16px rgba(0,0,0,0.45); border: 2px solid #ffbf00;
    }
    .tg-crash-readout {
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      padding: 16px 12px; border-radius: 15px; background: rgba(0,0,0,0.38); border: 1px solid rgba(255,255,255,0.14);
    }
    .tg-crash-mult {
      font-size: 42px; font-weight: 900; font-variant-numeric: tabular-nums;
      color: #6ee7b7; text-shadow: 0 0 24px rgba(52,199,89,0.5);
    }
    .tg-crash-mult.is-crashed { color: #fb7185; text-shadow: 0 0 24px rgba(244,63,94,0.55); }
    .tg-hist { display: flex; gap: 5px; flex-wrap: wrap; align-items: center; }
    .tg-hist-dot { font-size: 11px; font-weight: 800; padding: 2px 7px; border-radius: 999px; background: rgba(0,0,0,0.42); border: 1px solid rgba(255,255,255,0.15); }
    .tg-derby-track {
      display: flex; flex-direction: column; gap: 5px; padding: 9px 10px; border-radius: 13px;
      background: linear-gradient(90deg, rgba(6,44,24,0.85), rgba(10,64,34,0.75));
      border: 1px solid rgba(255,191,0,0.32); position: relative;
    }
    .tg-derby-lane { display: grid; grid-template-columns: 30px 1fr 30px; align-items: center; gap: 7px; }
    .tg-derby-lane-num { font-size: 11px; font-weight: 900; text-align: center; color: #ffdf73; background: rgba(0,0,0,0.4); border-radius: 6px; padding: 3px 0; }
    .tg-derby-lane-bar {
      position: relative; height: 24px; border-radius: 999px;
      background: rgba(0,0,0,0.36); border: 1px solid rgba(255,255,255,0.1); overflow: hidden;
    }
    .tg-derby-finish-line {
      position: absolute; top: 0; bottom: 0; right: 10%; width: 3px;
      background: repeating-linear-gradient(180deg, #ffbf00 0 4px, #111827 4px 8px); opacity: 0.85;
    }
    .tg-derby-fill { position: absolute; left: 0; top: 0; bottom: 0; width: 0%; opacity: 0.3; pointer-events: none; }
    .tg-derby-runner {
      position: absolute; top: 50%; left: 0%; transform: translateY(-50%) scaleX(-1);
      font-size: 17px; line-height: 1; user-select: none; will-change: left, transform;
      filter: drop-shadow(0 2px 4px rgba(0,0,0,0.7));
    }
    .tg-derby-rank { font-size: 12px; font-weight: 900; text-align: center; color: #e2e8f0; }
    .tg-derby-callout { font-size: 12px; font-weight: 800; color: #fde047; text-align: center; min-height: 18px; }
    .tg-derby-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
    @media (max-width: 560px) { .tg-derby-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    .tg-derby-card {
      border: 1.5px solid rgba(255,255,255,0.16); border-radius: 11px; padding: 7px 9px;
      background: rgba(0,0,0,0.34); color: #fff; font-family: inherit; text-align: left;
      cursor: pointer; display: flex; flex-direction: column; gap: 3px; position: relative;
      transition: border-color 0.12s ease, background 0.12s ease, transform 0.08s ease;
    }
    .tg-derby-card:hover { border-color: rgba(255,191,0,0.55); transform: translateY(-1px); }
    .tg-derby-card.is-pick1 { border-color: #ffbf00; background: rgba(255,191,0,0.18); box-shadow: 0 0 14px rgba(255,191,0,0.28); }
    .tg-derby-card.is-pick2 { border-color: #38bdf8; background: rgba(56,189,248,0.16); box-shadow: 0 0 14px rgba(56,189,248,0.25); }
    .tg-derby-badge {
      position: absolute; top: 5px; right: 6px; font-size: 9px; font-weight: 900;
      padding: 1px 6px; border-radius: 999px; letter-spacing: 0.04em;
    }
    .tg-derby-badge--1 { background: #ffbf00; color: #09101d; }
    .tg-derby-badge--2 { background: #38bdf8; color: #09101d; }
  `;
  document.head.appendChild(s);
}

/**
 * @param {{
 *   container: HTMLElement,
 *   bus: any,
 *   audio?: any,
 *   launchConfetti?: (ms?: number) => void,
 *   getWallet?: () => { aggieBucks: number, freeSpins: number },
 * }} opts
 */
export function createTableGamesUI({ container, bus, audio, launchConfetti, getWallet }) {
  injectStyles();

  let activeGame = 'BLACKJACK';
  let unitBet = 25;
  let rouletteBets = /** @type {Record<string, number>} */ ({ red: 25 });
  let diceBets = /** @type {Record<string, number>} */ ({ lucky7: 25 });
  let crashAuto = 2.0;
  let crashStartMs = 0;
  let crashRaf = 0;
  let crashLastTickSent = 0;

  const localDerby = {
    mode: /** @type {'COW' | 'DACHSHUND'} */ ('COW'),
    betType: /** @type {'WIN' | 'PLACE' | 'EXACTA'} */ ('WIN'),
    pick1: 1,
    pick2: 2,
    bet: 25,
  };
  let derbyExactaSlot = 1;
  let derbyAnimRaf = 0;
  let derbyAnimRaceId = 0;
  let derbyAnimStartMs = 0;
  let derbyAnimating = false;

  /** @type {any} */
  let snapshot = null;

  const playSfx = (name) => {
    try { audio?.play?.(name); } catch { /* ignore */ }
  };

  const send = (payload) => {
    bus.emit('casino:tableAction', payload);
  };

  function wagerControlsHtml(maxAllowed) {
    const bucks = getWallet?.()?.aggieBucks ?? snapshot?.aggieBucks ?? 0;
    return `
      <div class="tg-chips">
        <span class="tg-pill tg-pill--gold" data-tg-wager-val>Bet ${fmtMoney(unitBet)}</span>
        <button type="button" class="tg-chip" data-tg-chip="10">$10</button>
        <button type="button" class="tg-chip" data-tg-chip="25">$25</button>
        <button type="button" class="tg-chip" data-tg-chip="50">$50</button>
        <button type="button" class="tg-chip" data-tg-chip="100">$100</button>
        <button type="button" class="tg-chip" data-tg-chip-mult="2">2×</button>
        <button type="button" class="tg-chip" data-tg-chip-mult="0.5">½</button>
        <button type="button" class="tg-chip" data-tg-chip-max="${maxAllowed}">Max (${fmtMoney(Math.min(maxAllowed, Math.max(10, bucks)))})</button>
      </div>
    `;
  }

  function renderBlackjack() {
    const bj = snapshot?.blackjack;
    if (!bj) return '';
    const isPlaying = bj.phase === 'PLAYER_TURN';
    const bannerCls = bj.phase === 'SETTLED'
      ? (bj.totalPayout > 0 ? 'tg-banner is-win' : 'tg-banner is-lose')
      : 'tg-banner';

    const dealerCardsHtml = (bj.dealerCards || []).map((c) => renderCardHtml(c)).join('');
    const handsHtml = (bj.hands || []).length
      ? bj.hands.map((h, i) => `
          <div class="tg-hand-box${isPlaying && i === bj.activeHandIdx ? ' is-active' : ''}">
            <div class="tg-head-row">
              <span class="tg-label">${bj.hands.length > 1 ? `Hand #${i + 1}` : 'Your Hand'} (${h.total}${h.soft ? ' Soft' : ''}${h.isBlackjack ? ' Blackjack!' : h.isBust ? ' BUST' : ''})</span>
              <span class="tg-pill">${fmtMoney(h.bet)}${h.outcome ? ` · ${esc(h.outcome)}` : ''}</span>
            </div>
            <div class="tg-cards">${h.cards.map((c) => renderCardHtml(c)).join('')}</div>
          </div>
        `).join('')
      : `<div class="tg-hand-box"><span class="tg-label">Your Hand</span><div class="tg-cards" style="color:rgba(255,255,255,0.55);font-size:12.5px;">Click DEAL to start Aggie 21! Blackjack pays 3:2 · Dealer stands on all 17s.</div></div>`;

    return `
      <div class="tg-felt">
        <div class="tg-hand-box">
          <div class="tg-head-row">
            <span class="tg-label">Dealer Hand ${bj.dealerCards?.length ? `(${bj.dealerTotal}${bj.dealerHoleHidden ? ' + ?' : ''})` : ''}</span>
            <span class="tg-pill">S17 · 3:2 Pays</span>
          </div>
          <div class="tg-cards">${dealerCardsHtml || '<span style="color:rgba(255,255,255,0.45);font-size:12px;">Waiting for Deal…</span>'}</div>
        </div>
        ${handsHtml}
        <div class="${bannerCls}" data-tg-bj-msg>${esc(bj.message)}</div>
        <div class="tg-actions">
          ${isPlaying ? `
            <div class="tg-btn-row">
              <button type="button" class="tg-btn tg-btn--gold" data-tg-bj="HIT">Hit</button>
              <button type="button" class="tg-btn tg-btn--emerald" data-tg-bj="STAND">Stand</button>
              <button type="button" class="tg-btn" data-tg-bj="DOUBLE"${bj.canDouble ? '' : ' disabled'}>Double</button>
              <button type="button" class="tg-btn" data-tg-bj="SPLIT"${bj.canSplit ? '' : ' disabled'}>Split</button>
              <button type="button" class="tg-btn tg-btn--red" data-tg-bj="SURRENDER"${bj.canSurrender ? '' : ' disabled'}>Surrender</button>
            </div>
          ` : `
            ${wagerControlsHtml(1000)}
            <button type="button" class="tg-btn tg-btn--gold" data-tg-bj="DEAL">DEAL (${fmtMoney(unitBet)})</button>
          `}
        </div>
      </div>
    `;
  }

  function renderPoker() {
    const pk = snapshot?.poker;
    if (!pk) return '';
    const isHoldem = pk.mode !== 'DRAW';
    const subTabs = `
      <div class="tg-head-row">
        <div class="tg-btn-row">
          <button type="button" class="tg-btn${isHoldem ? ' is-active' : ''}" data-tg-pk-mode="HOLDEM">♠️ Texas Hold'em</button>
          <button type="button" class="tg-btn${!isHoldem ? ' is-active' : ''}" data-tg-pk-mode="DRAW">👑 5-Card Draw (9/6)</button>
        </div>
        <span class="tg-pill tg-pill--gold">${isHoldem ? 'Trips+ Ante Bonus up to 100x' : 'Royal Flush 250x'}</span>
      </div>
    `;

    if (isHoldem) {
      const h = pk.holdem;
      const inFlop = h.stage === 'FLOP';
      const bannerCls = h.stage === 'SETTLED'
        ? (h.payout > 0 ? 'tg-banner is-win' : 'tg-banner is-lose')
        : 'tg-banner';
      return `
        <div class="tg-felt tg-felt--blue">
          ${subTabs}
          <div class="tg-hand-box">
            <div class="tg-head-row">
              <span class="tg-label">Dealer Hole ${h.dealerBestName ? `· ${esc(h.dealerBestName)}` : ''}</span>
              <span class="tg-pill">Ante ${fmtMoney(h.ante)}${h.playBet ? ` + Play ${fmtMoney(h.playBet)}` : ''}</span>
            </div>
            <div class="tg-cards">${(h.dealerHole || []).map((c) => renderCardHtml(c)).join('') || '<span style="font-size:12px;color:rgba(255,255,255,0.5);">Ante up to see the Flop!</span>'}</div>
          </div>
          <div class="tg-hand-box">
            <span class="tg-label">Community Board (Flop / Turn / River)</span>
            <div class="tg-cards">${(h.community || []).map((c) => renderCardHtml(c)).join('') || '<span style="font-size:12px;color:rgba(255,255,255,0.5);">5 Community Cards</span>'}</div>
          </div>
          <div class="tg-hand-box">
            <div class="tg-head-row">
              <span class="tg-label">Your Hand ${h.playerBestName ? `· ${esc(h.playerBestName)}` : ''}</span>
            </div>
            <div class="tg-cards">${(h.playerHole || []).map((c) => renderCardHtml(c)).join('')}</div>
          </div>
          <div class="${bannerCls}" data-tg-pk-msg>${esc(h.message)}</div>
          <div class="tg-actions">
            ${inFlop ? `
              <div class="tg-btn-row">
                <button type="button" class="tg-btn tg-btn--gold" data-tg-holdem-act="raise2x"${h.canRaise2x ? '' : ' disabled'}>Raise 2× (${fmtMoney(h.ante * 2)})</button>
                <button type="button" class="tg-btn tg-btn--emerald" data-tg-holdem-act="call1x"${h.canCall1x ? '' : ' disabled'}>Call 1× (${fmtMoney(h.ante)})</button>
                <button type="button" class="tg-btn tg-btn--red" data-tg-holdem-act="fold">Fold</button>
              </div>
            ` : `
              ${wagerControlsHtml(500)}
              <button type="button" class="tg-btn tg-btn--gold" data-tg-holdem-deal>DEAL FLOP (${fmtMoney(unitBet)})</button>
            `}
          </div>
        </div>
      `;
    }

    const d = pk.draw;
    const inDraw = d.stage === 'DRAW';
    const bannerCls = d.stage === 'SETTLED'
      ? (d.payout > 0 ? 'tg-banner is-win' : 'tg-banner is-lose')
      : 'tg-banner';
    return `
      <div class="tg-felt tg-felt--blue">
        ${subTabs}
        <div class="tg-hand-box">
          <div class="tg-head-row">
            <span class="tg-label">5-Card Hand ${d.handName ? `· ${esc(d.handName)}` : ''}</span>
            <span class="tg-pill">J+ 1x · 2P 2x · 3K 3x · St 4x · Fl 6x · FH 9x · 4K 25x · SF 50x · RF 250x</span>
          </div>
          <div class="tg-cards">
            ${(d.cards || []).map((c, idx) => renderCardHtml(c, { clickable: inDraw, held: Boolean(d.held?.[idx]), idx })).join('') || '<span style="font-size:12px;color:rgba(255,255,255,0.5);">Tap cards after deal to toggle HOLD, then hit DRAW!</span>'}
          </div>
        </div>
        <div class="${bannerCls}" data-tg-pk-msg>${esc(d.message)}</div>
        <div class="tg-actions">
          ${inDraw ? `
            <div class="tg-btn-row">
              <button type="button" class="tg-btn tg-btn--gold" data-tg-draw-go>DRAW REPLACEMENT CARDS</button>
              <button type="button" class="tg-btn" data-tg-draw-suggest>✨ Smart Hold</button>
            </div>
          ` : `
            ${wagerControlsHtml(500)}
            <button type="button" class="tg-btn tg-btn--gold" data-tg-draw-deal>DEAL 5 CARDS (${fmtMoney(unitBet)})</button>
          `}
        </div>
      </div>
    `;
  }

  function renderRoulette() {
    const r = snapshot?.roulette;
    if (!r) return '';
    const totalBet = Object.values(rouletteBets).reduce((a, b) => a + b, 0);
    const numOrder = [];
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 12; col++) {
        numOrder.push(col * 3 + (3 - row));
      }
    }
    const zeroAmt = rouletteBets['number:0'] || 0;
    const gridHtml = `
      <div class="tg-roul-grid">
        <button type="button" class="tg-roul-cell is-zero${zeroAmt ? ' is-picked' : ''}" data-tg-roul-bet="number:0">0${zeroAmt ? `<span style="font-size:9px;color:#ffdf73;">$${zeroAmt}</span>` : ''}</button>
        ${numOrder.map((n) => {
          const key = `number:${n}`;
          const amt = rouletteBets[key] || 0;
          const colorCls = RED_NUMS.has(n) ? 'is-red' : 'is-black';
          return `<button type="button" class="tg-roul-cell ${colorCls}${amt ? ' is-picked' : ''}" data-tg-roul-bet="${key}">${n}${amt ? `<span style="font-size:8.5px;color:#ffdf73;">$${amt}</span>` : ''}</button>`;
        }).join('')}
      </div>
    `;
    const outsideHtml = `
      <div class="tg-outside-grid">
        ${Object.entries(ROULETTE_BET_LABELS).map(([k, lbl]) => {
          const amt = rouletteBets[k] || 0;
          return `<button type="button" class="tg-btn${amt ? ' is-active' : ''}" data-tg-roul-bet="${k}">${lbl}${amt ? ` · $${amt}` : ''}</button>`;
        }).join('')}
      </div>
    `;
    const histHtml = (r.history || []).map((h) => {
      const bg = h.color === 'green' ? '#047857' : h.color === 'red' ? '#b91c1c' : '#111827';
      return `<span class="tg-hist-dot" style="background:${bg};">${h.n}</span>`;
    }).join('');
    const bannerCls = r.lastNumber !== null ? (r.payout > 0 ? 'tg-banner is-win' : 'tg-banner is-lose') : 'tg-banner';
    return `
      <div class="tg-felt">
        <div class="tg-head-row">
          <span class="tg-label">European Single-Zero Wheel (Click spots to add ${fmtMoney(unitBet)} chips)</span>
          <div class="tg-hist">${histHtml || '<span class="tg-pill">No Spins Yet</span>'}</div>
        </div>
        ${gridHtml}
        ${outsideHtml}
        <div class="${bannerCls}" data-tg-roul-msg>${esc(r.message)}</div>
        <div class="tg-actions">
          ${wagerControlsHtml(500)}
          <div class="tg-btn-row">
            <button type="button" class="tg-btn" data-tg-roul-clear>Clear</button>
            <button type="button" class="tg-btn tg-btn--gold" data-tg-roul-spin${totalBet < 10 ? ' disabled' : ''}>SPIN (${fmtMoney(totalBet)})</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderDice() {
    const d = snapshot?.dice;
    if (!d) return '';
    const totalBet = Object.values(diceBets).reduce((a, b) => a + b, 0);
    const dieFaces = d.dice || ['?', '?'];
    const bannerCls = d.dice ? (d.payout > 0 ? 'tg-banner is-win' : 'tg-banner is-lose') : 'tg-banner';
    return `
      <div class="tg-felt tg-felt--crimson">
        <div class="tg-head-row">
          <span class="tg-label">Cowbell Craps Pit (Click tiles to stack ${fmtMoney(unitBet)} bets)</span>
          <div class="tg-hist">${(d.history || []).map((n) => `<span class="tg-hist-dot">${n}</span>`).join('') || '<span class="tg-pill">2d6</span>'}</div>
        </div>
        <div class="tg-die-pair">
          <div class="tg-die">${esc(dieFaces[0])}</div>
          <div class="tg-die">${esc(dieFaces[1])}</div>
        </div>
        <div class="tg-dice-grid">
          ${DICE_OPTIONS.map((opt) => {
            const amt = diceBets[opt.kind] || 0;
            return `
              <button type="button" class="tg-btn${amt ? ' is-active' : ''}" data-tg-dice-bet="${opt.kind}">
                <div>${opt.title}</div>
                <div style="font-size:10.5px;color:#ffdf73;">${opt.sub}${amt ? ` · $${amt}` : ''}</div>
              </button>
            `;
          }).join('')}
        </div>
        <div class="${bannerCls}" data-tg-dice-msg>${esc(d.message)}</div>
        <div class="tg-actions">
          ${wagerControlsHtml(500)}
          <div class="tg-btn-row">
            <button type="button" class="tg-btn" data-tg-dice-clear>Clear</button>
            <button type="button" class="tg-btn tg-btn--gold" data-tg-dice-roll${totalBet < 10 ? ' disabled' : ''}>ROLL DICE (${fmtMoney(totalBet)})</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderCrash() {
    const c = snapshot?.crash;
    if (!c) return '';
    const flying = c.status === 'FLYING';
    const crashed = c.status === 'CRASHED';
    const bannerCls = flying
      ? 'tg-banner'
      : c.status === 'CASHED_OUT'
        ? 'tg-banner is-win'
        : crashed
          ? 'tg-banner is-lose'
          : 'tg-banner';
    return `
      <div class="tg-felt tg-felt--space">
        <div class="tg-head-row">
          <span class="tg-label">Tercero Cow Rocket Multiplier</span>
          <div class="tg-hist">
            ${(c.history || []).map((m) => `<span class="tg-hist-dot" style="color:${m >= 2 ? '#6ee7b7' : '#fda4af'};">${m.toFixed(2)}×</span>`).join('') || '<span class="tg-pill">Up to 100×</span>'}
          </div>
        </div>
        <div class="tg-crash-readout">
          <div style="font-size:12px;color:rgba(255,255,255,0.75);font-weight:700;">
            ${flying ? '🐄🚀 CLIMBING...' : crashed ? '💥 TANK POPPED AT' : c.status === 'CASHED_OUT' ? '💰 CASHED OUT AT' : 'READY ON PAD'}
          </div>
          <div class="tg-crash-mult${crashed ? ' is-crashed' : ''}" data-tg-crash-mult>${Number(c.mult || 1).toFixed(2)}×</div>
          ${flying ? `<div style="font-size:12px;color:#ffdf73;font-weight:800;" data-tg-crash-win>Live Payout: ${fmtMoney(Math.round(c.bet * (c.mult || 1)))}</div>` : ''}
        </div>
        <div class="${bannerCls}" data-tg-crash-msg>${esc(c.message)}</div>
        <div class="tg-actions">
          ${flying ? `
            <button type="button" class="tg-btn tg-btn--emerald" style="flex:1;padding:13px;" data-tg-crash-cashout>CASH OUT NOW</button>
          ` : `
            ${wagerControlsHtml(1000)}
            <div class="tg-btn-row">
              <label class="tg-pill" style="display:flex;align-items:center;gap:5px;">
                Auto
                <input type="number" min="0" max="100" step="0.1" value="${crashAuto}" data-tg-crash-auto style="width:54px;background:rgba(0,0,0,0.45);border:1px solid rgba(255,255,255,0.2);color:#ffdf73;border-radius:6px;padding:2px 4px;font-weight:800;" />×
              </label>
              <button type="button" class="tg-btn tg-btn--gold" data-tg-crash-start>LAUNCH (${fmtMoney(unitBet)})</button>
            </div>
          `}
        </div>
      </div>
    `;
  }

  function stopCrashLoop() {
    if (crashRaf) {
      cancelAnimationFrame(crashRaf);
      crashRaf = 0;
    }
  }

  function stopDerbyAnim() {
    if (derbyAnimRaf) {
      cancelAnimationFrame(derbyAnimRaf);
      derbyAnimRaf = 0;
    }
    derbyAnimating = false;
  }

  function renderDerby() {
    const db = snapshot?.derby;
    if (!db) return '';
    const runners = Array.isArray(db.runners) ? db.runners : [];
    const mode = localDerby.mode;
    const betType = localDerby.betType;
    const isExacta = betType === 'EXACTA';
    const r1 = runners.find((r) => r.id === localDerby.pick1) || runners[0];
    const r2 = runners.find((r) => r.id === localDerby.pick2) || runners[1];
    const estExacta = r1 && r2 ? derbyExactaOdds(r1.odds, r2.odds) : 12;

    const showFinal = !derbyAnimating && db.raceId > 0 && Array.isArray(db.keyframes);
    const lanesHtml = runners.map((r, idx) => {
      const endProg = showFinal ? (Number(db.keyframes[idx]?.[11]) || 0) : 0;
      const rank = showFinal && Array.isArray(db.order) ? db.order.indexOf(r.id) : -1;
      return `
        <div class="tg-derby-lane">
          <div class="tg-derby-lane-num">#${r.id}</div>
          <div class="tg-derby-lane-bar">
            <div class="tg-derby-finish-line"></div>
            <div class="tg-derby-fill" data-tg-derby-fill="${idx}" style="width:${(endProg * 94).toFixed(2)}%;background:${esc(r.color)};"></div>
            <div class="tg-derby-runner" data-tg-derby-runner="${idx}" style="left:${(endProg * 88).toFixed(2)}%;">${esc(r.emoji)}</div>
          </div>
          <div class="tg-derby-rank" data-tg-derby-rank="${idx}">${rank >= 0 ? derbyRankBadge(rank) : ''}</div>
        </div>
      `;
    }).join('');

    const cardsHtml = runners.map((r) => {
      const isP1 = r.id === localDerby.pick1;
      const isP2 = isExacta && r.id === localDerby.pick2;
      const cls = ['tg-derby-card'];
      if (isP1) cls.push('is-pick1');
      if (isP2) cls.push('is-pick2');
      const badge = isP1
        ? '<span class="tg-derby-badge tg-derby-badge--1">1ST</span>'
        : isP2
          ? '<span class="tg-derby-badge tg-derby-badge--2">2ND</span>'
          : '';
      return `
        <button type="button" class="${cls.join(' ')}" data-tg-derby-pick="${r.id}">
          ${badge}
          <div style="display:flex;align-items:center;gap:5px;font-size:12px;font-weight:800;">
            <span style="color:${esc(r.color)};">#${r.id}</span>
            <span>${esc(r.emoji)}</span>
            <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(r.name)}</span>
          </div>
          <div style="font-size:10.5px;color:rgba(255,228,158,0.88);font-weight:700;">
            WIN ${r.odds}× · PLACE ${derbyPlaceOdds(r.odds)}×
          </div>
        </button>
      `;
    }).join('');

    const bannerCls = derbyAnimating
      ? 'tg-banner'
      : db.raceId > 0
        ? (db.lastPayout > 0 ? 'tg-banner is-win' : 'tg-banner is-lose')
        : 'tg-banner';
    const bannerText = derbyAnimating
      ? "🏇 AND THEY'RE OFF! Watch the turf down the backstretch!"
      : db.message;
    const calloutText = derbyAnimating
      ? '📣 Breaking from the Silo starting gate...'
      : (db.calloutText || '🏁 Pick your runner(s) and hit POST TIME!');

    return `
      <div class="tg-felt">
        <div class="tg-head-row">
          <div class="tg-btn-row">
            <button type="button" class="tg-btn${mode === 'COW' ? ' is-active' : ''}" data-tg-derby-mode="COW">🐄 Tercero Cow Derby</button>
            <button type="button" class="tg-btn${mode === 'DACHSHUND' ? ' is-active' : ''}" data-tg-derby-mode="DACHSHUND">🐕 Picnic Day Dachshunds</button>
          </div>
          <span class="tg-pill tg-pill--gold" data-tg-derby-odds-pill>${isExacta ? `Exacta Est. ${estExacta}× (Max 28×)` : 'Up to 28× Exacta'}</span>
        </div>

        <div class="tg-head-row">
          <div class="tg-btn-row">
            <button type="button" class="tg-btn${betType === 'WIN' ? ' is-active' : ''}" data-tg-derby-type="WIN">🥇 WIN</button>
            <button type="button" class="tg-btn${betType === 'PLACE' ? ' is-active' : ''}" data-tg-derby-type="PLACE">🥈 PLACE (Top 2)</button>
            <button type="button" class="tg-btn${betType === 'EXACTA' ? ' is-active' : ''}" data-tg-derby-type="EXACTA">🎯 EXACTA (1st+2nd)</button>
          </div>
          <span class="tg-pill" data-tg-derby-pick-hint>${isExacta ? `1st #${localDerby.pick1} → 2nd #${localDerby.pick2}` : `Backed #${localDerby.pick1}`}</span>
        </div>

        <div class="tg-derby-track">${lanesHtml}</div>
        <div class="tg-derby-callout" data-tg-derby-callout>${esc(calloutText)}</div>
        <div class="tg-derby-grid">${cardsHtml}</div>
        <div class="${bannerCls}" data-tg-derby-msg>${esc(bannerText)}</div>

        <div class="tg-actions">
          <div class="tg-chips">
            ${DERBY_CHIPS.map((amt) => `<button type="button" class="tg-chip${localDerby.bet === amt ? ' is-active' : ''}" data-tg-derby-chip="${amt}" style="${localDerby.bet === amt ? 'border-color:#ffbf00;background:rgba(255,191,0,0.28);color:#fff;' : ''}">$${amt}</button>`).join('')}
          </div>
          <button type="button" class="tg-btn tg-btn--gold" data-tg-derby-start${derbyAnimating ? ' disabled' : ''}>🏇 POST TIME — START RACE! (${fmtMoney(localDerby.bet)})</button>
        </div>
      </div>
    `;
  }

  function syncDerbySelectionDom() {
    const isExacta = localDerby.betType === 'EXACTA';
    const runners = Array.isArray(snapshot?.derby?.runners) ? snapshot.derby.runners : [];
    const r1 = runners.find((r) => r.id === localDerby.pick1) || runners[0];
    const r2 = runners.find((r) => r.id === localDerby.pick2) || runners[1];
    const estExacta = r1 && r2 ? derbyExactaOdds(r1.odds, r2.odds) : 12;

    container.querySelectorAll('[data-tg-derby-type]').forEach((el) => {
      const btn = /** @type {HTMLElement} */ (el);
      btn.classList.toggle('is-active', btn.dataset.tgDerbyType === localDerby.betType);
    });
    container.querySelectorAll('[data-tg-derby-chip]').forEach((el) => {
      const btn = /** @type {HTMLElement} */ (el);
      const active = Number(btn.dataset.tgDerbyChip) === localDerby.bet;
      btn.classList.toggle('is-active', active);
      btn.style.borderColor = active ? '#ffbf00' : '';
      btn.style.background = active ? 'rgba(255,191,0,0.28)' : '';
      btn.style.color = active ? '#fff' : '';
    });
    container.querySelectorAll('[data-tg-derby-pick]').forEach((el) => {
      const card = /** @type {HTMLElement} */ (el);
      const id = Number(card.dataset.tgDerbyPick);
      const isP1 = id === localDerby.pick1;
      const isP2 = isExacta && id === localDerby.pick2;
      card.classList.toggle('is-pick1', isP1);
      card.classList.toggle('is-pick2', isP2);
      const existingBadge = card.querySelector('.tg-derby-badge');
      if (existingBadge) existingBadge.remove();
      if (isP1 || isP2) {
        const badge = document.createElement('span');
        badge.className = `tg-derby-badge ${isP1 ? 'tg-derby-badge--1' : 'tg-derby-badge--2'}`;
        badge.textContent = isP1 ? '1ST' : '2ND';
        card.prepend(badge);
      }
    });
    const oddsPill = container.querySelector('[data-tg-derby-odds-pill]');
    if (oddsPill) {
      oddsPill.textContent = isExacta ? `Exacta Est. ${estExacta}× (Max 28×)` : 'Up to 28× Exacta';
    }
    const hintEl = container.querySelector('[data-tg-derby-pick-hint]');
    if (hintEl) {
      hintEl.textContent = isExacta
        ? `1st #${localDerby.pick1} → 2nd #${localDerby.pick2}`
        : `Backed #${localDerby.pick1}`;
    }
    const startBtn = /** @type {HTMLButtonElement | null} */ (container.querySelector('[data-tg-derby-start]'));
    if (startBtn) {
      startBtn.textContent = `🏇 POST TIME — START RACE! (${fmtMoney(localDerby.bet)})`;
    }
  }

  /** @param {any} derbySnap */
  function startDerbyAnim(derbySnap) {
    stopDerbyAnim();
    if (!Array.isArray(derbySnap?.keyframes)) return;
    derbyAnimating = true;
    derbyAnimStartMs = performance.now();
    let calloutShown = false;

    const step = (now) => {
      if (activeGame !== 'DERBY' || !derbyAnimating) {
        stopDerbyAnim();
        return;
      }
      const t = Math.min(1, Math.max(0, (now - derbyAnimStartMs) / DERBY_RACE_DURATION_MS));
      for (let idx = 0; idx < 6; idx++) {
        const prog = interpolateDerbyCurve(derbySnap.keyframes[idx], t);
        const runnerEl = /** @type {HTMLElement | null} */ (container.querySelector(`[data-tg-derby-runner="${idx}"]`));
        const fillEl = /** @type {HTMLElement | null} */ (container.querySelector(`[data-tg-derby-fill="${idx}"]`));
        if (runnerEl) {
          runnerEl.style.left = `${(prog * 88).toFixed(2)}%`;
          const bob = t < 1 ? Math.sin(t * 28 + idx * 1.1) * -2.5 : 0;
          runnerEl.style.transform = `translateY(calc(-50% + ${bob.toFixed(2)}px)) scaleX(-1)`;
        }
        if (fillEl) {
          fillEl.style.width = `${(prog * 94).toFixed(2)}%`;
        }
      }
      if (!calloutShown && t >= 0.35) {
        calloutShown = true;
        const calloutEl = container.querySelector('[data-tg-derby-callout]');
        if (calloutEl && derbySnap.calloutText) calloutEl.textContent = derbySnap.calloutText;
      }
      if (t < 1) {
        derbyAnimRaf = requestAnimationFrame(step);
        return;
      }

      derbyAnimating = false;
      derbyAnimRaf = 0;
      const runners = Array.isArray(derbySnap.runners) ? derbySnap.runners : [];
      for (let idx = 0; idx < runners.length; idx++) {
        const rank = Array.isArray(derbySnap.order) ? derbySnap.order.indexOf(runners[idx].id) : -1;
        const rankEl = container.querySelector(`[data-tg-derby-rank="${idx}"]`);
        if (rankEl && rank >= 0) rankEl.textContent = derbyRankBadge(rank);
      }
      const msgEl = container.querySelector('[data-tg-derby-msg]');
      if (msgEl) {
        msgEl.textContent = derbySnap.message;
        msgEl.className = `tg-banner ${derbySnap.lastPayout > 0 ? 'is-win' : 'is-lose'}`;
      }
      const startBtn = /** @type {HTMLButtonElement | null} */ (container.querySelector('[data-tg-derby-start]'));
      if (startBtn) startBtn.disabled = false;

      if (derbySnap.lastPayout > 0) {
        playSfx('win');
        if (derbySnap.lastMultiplier >= 4 || derbySnap.lastPayout >= derbySnap.lastBet * 4) {
          launchConfetti?.(2600);
        }
      }
    };

    derbyAnimRaf = requestAnimationFrame(step);
  }

  function ensureCrashLoop() {
    if (snapshot?.crash?.status !== 'FLYING') {
      stopCrashLoop();
      return;
    }
    if (!crashStartMs) crashStartMs = performance.now();
    if (crashRaf) return;
    const step = (now) => {
      if (snapshot?.crash?.status !== 'FLYING') {
        stopCrashLoop();
        return;
      }
      const elapsedSec = Math.max(0, (now - crashStartMs) / 1000);
      const localMult = Math.max(1.0, Math.floor(Math.exp(0.145 * elapsedSec) * 100) / 100);
      const multEl = container.querySelector('[data-tg-crash-mult]');
      const winEl = container.querySelector('[data-tg-crash-win]');
      if (multEl) multEl.textContent = `${localMult.toFixed(2)}×`;
      if (winEl) winEl.textContent = `Live Payout: ${fmtMoney(Math.round(snapshot.crash.bet * localMult))}`;
      if (now - crashLastTickSent >= 100) {
        crashLastTickSent = now;
        send({ game: 'CRASH', action: 'TICK', elapsedSec });
      }
      if (snapshot?.crash?.status === 'FLYING') {
        crashRaf = requestAnimationFrame(step);
      } else {
        crashRaf = 0;
      }
    };
    crashRaf = requestAnimationFrame(step);
  }

  function render() {
    if (!snapshot) {
      bus.emit('casino:requestState', {});
      return;
    }
    if (activeGame === 'BLACKJACK') container.innerHTML = renderBlackjack();
    else if (activeGame === 'POKER') container.innerHTML = renderPoker();
    else if (activeGame === 'ROULETTE') container.innerHTML = renderRoulette();
    else if (activeGame === 'DICE') container.innerHTML = renderDice();
    else if (activeGame === 'CRASH') {
      container.innerHTML = renderCrash();
      ensureCrashLoop();
    } else if (activeGame === 'DERBY') {
      container.innerHTML = renderDerby();
    }
  }

  function setGame(gameId) {
    if (gameId !== 'DERBY') stopDerbyAnim();
    if (gameId === 'POKER_HOLDEM') {
      activeGame = 'POKER';
      send({ game: 'POKER', action: 'SET_MODE', mode: 'HOLDEM' });
    } else if (gameId === 'POKER_DRAW') {
      activeGame = 'POKER';
      send({ game: 'POKER', action: 'SET_MODE', mode: 'DRAW' });
    } else if (['BLACKJACK', 'POKER', 'ROULETTE', 'DICE', 'CRASH', 'DERBY'].includes(gameId)) {
      activeGame = gameId;
    }
    render();
  }

  function parseRoulBets() {
    return Object.entries(rouletteBets)
      .filter(([, amt]) => amt > 0)
      .map(([k, amount]) => {
        if (k.startsWith('number:')) return { kind: 'number', value: Number(k.slice(7)), amount };
        return { kind: k, amount };
      });
  }

  container.addEventListener('change', (e) => {
    const autoInput = /** @type {HTMLInputElement | null} */ (/** @type {Element} */ (e.target).closest('[data-tg-crash-auto]'));
    if (autoInput) {
      const v = Number(autoInput.value);
      crashAuto = Number.isFinite(v) && v >= 0 ? Math.min(100, Number(v.toFixed(2))) : 0;
    }
  });

  container.addEventListener('click', (e) => {
    const target = /** @type {Element} */ (e.target);

    const chipBtn = /** @type {HTMLElement | null} */ (target.closest('[data-tg-chip]'));
    if (chipBtn) {
      unitBet = Math.max(10, Number(chipBtn.dataset.tgChip) || 25);
      playSfx('click');
      render();
      return;
    }

    const multBtn = /** @type {HTMLElement | null} */ (target.closest('[data-tg-chip-mult]'));
    if (multBtn) {
      const m = Number(multBtn.dataset.tgChipMult) || 1;
      unitBet = Math.round(Math.min(1000, Math.max(10, unitBet * m)));
      playSfx('click');
      render();
      return;
    }

    const maxBtn = /** @type {HTMLElement | null} */ (target.closest('[data-tg-chip-max]'));
    if (maxBtn) {
      const lim = Number(maxBtn.dataset.tgChipMax) || 500;
      const bucks = getWallet?.()?.aggieBucks ?? snapshot?.aggieBucks ?? 25;
      unitBet = Math.round(Math.min(lim, Math.max(10, bucks)));
      playSfx('click');
      render();
      return;
    }

    const bjBtn = /** @type {HTMLElement | null} */ (target.closest('[data-tg-bj]'));
    if (bjBtn) {
      playSfx('click');
      send({ game: 'BLACKJACK', action: bjBtn.dataset.tgBj, bet: unitBet });
      return;
    }

    const pkModeBtn = /** @type {HTMLElement | null} */ (target.closest('[data-tg-pk-mode]'));
    if (pkModeBtn) {
      playSfx('click');
      send({ game: 'POKER', action: 'SET_MODE', mode: pkModeBtn.dataset.tgPkMode });
      return;
    }

    if (target.closest('[data-tg-holdem-deal]')) {
      playSfx('click');
      send({ game: 'POKER', action: 'HOLDEM_DEAL', bet: unitBet });
      return;
    }

    const holdemActBtn = /** @type {HTMLElement | null} */ (target.closest('[data-tg-holdem-act]'));
    if (holdemActBtn) {
      playSfx('click');
      send({ game: 'POKER', action: 'HOLDEM_ACT', decision: holdemActBtn.dataset.tgHoldemAct });
      return;
    }

    if (target.closest('[data-tg-draw-deal]')) {
      playSfx('click');
      send({ game: 'POKER', action: 'DRAW_DEAL', bet: unitBet });
      return;
    }

    const holdBtn = /** @type {HTMLElement | null} */ (target.closest('[data-tg-hold]'));
    if (holdBtn) {
      playSfx('click');
      send({ game: 'POKER', action: 'DRAW_TOGGLE_HOLD', index: Number(holdBtn.dataset.tgHold) });
      return;
    }

    if (target.closest('[data-tg-draw-suggest]')) {
      const d = snapshot?.poker?.draw;
      if (d?.stage === 'DRAW' && Array.isArray(d.suggestedHeld)) {
        playSfx('click');
        for (let i = 0; i < 5; i++) {
          if (Boolean(d.held?.[i]) !== Boolean(d.suggestedHeld[i])) {
            send({ game: 'POKER', action: 'DRAW_TOGGLE_HOLD', index: i });
          }
        }
      }
      return;
    }

    if (target.closest('[data-tg-draw-go]')) {
      playSfx('click');
      send({ game: 'POKER', action: 'DRAW_CARDS' });
      return;
    }

    const roulPick = /** @type {HTMLElement | null} */ (target.closest('[data-tg-roul-bet]'));
    if (roulPick && roulPick.dataset.tgRoulBet) {
      const key = roulPick.dataset.tgRoulBet;
      rouletteBets[key] = (rouletteBets[key] || 0) + unitBet;
      playSfx('click');
      render();
      return;
    }

    if (target.closest('[data-tg-roul-clear]')) {
      rouletteBets = {};
      playSfx('click');
      render();
      return;
    }

    if (target.closest('[data-tg-roul-spin]')) {
      playSfx('reelStop');
      send({ game: 'ROULETTE', action: 'SPIN', bets: parseRoulBets() });
      return;
    }

    const dicePick = /** @type {HTMLElement | null} */ (target.closest('[data-tg-dice-bet]'));
    if (dicePick && dicePick.dataset.tgDiceBet) {
      const kind = dicePick.dataset.tgDiceBet;
      diceBets[kind] = (diceBets[kind] || 0) + unitBet;
      playSfx('click');
      render();
      return;
    }

    if (target.closest('[data-tg-dice-clear]')) {
      diceBets = {};
      playSfx('click');
      render();
      return;
    }

    if (target.closest('[data-tg-dice-roll]')) {
      playSfx('smash');
      const bets = Object.entries(diceBets)
        .filter(([, amount]) => amount > 0)
        .map(([kind, amount]) => ({ kind, amount }));
      send({ game: 'DICE', action: 'ROLL', bets });
      return;
    }

    if (target.closest('[data-tg-crash-start]')) {
      const autoEl = /** @type {HTMLInputElement | null} */ (container.querySelector('[data-tg-crash-auto]'));
      if (autoEl) crashAuto = Number(autoEl.value) || 0;
      crashStartMs = performance.now();
      crashLastTickSent = 0;
      playSfx('click');
      send({ game: 'CRASH', action: 'START', bet: unitBet, autoCashout: crashAuto });
      return;
    }

    if (target.closest('[data-tg-crash-cashout]')) {
      const elapsedSec = crashStartMs ? Math.max(0, (performance.now() - crashStartMs) / 1000) : 0;
      playSfx('win');
      send({ game: 'CRASH', action: 'CASHOUT', elapsedSec });
      return;
    }

    const derbyModeBtn = /** @type {HTMLElement | null} */ (target.closest('[data-tg-derby-mode]'));
    if (derbyModeBtn && derbyModeBtn.dataset.tgDerbyMode) {
      const mode = derbyModeBtn.dataset.tgDerbyMode === 'DACHSHUND' ? 'DACHSHUND' : 'COW';
      stopDerbyAnim();
      localDerby.mode = mode;
      playSfx('click');
      send({ game: 'DERBY', action: 'SET_MODE', mode });
      return;
    }

    const derbyTypeBtn = /** @type {HTMLElement | null} */ (target.closest('[data-tg-derby-type]'));
    if (derbyTypeBtn && derbyTypeBtn.dataset.tgDerbyType) {
      const t = derbyTypeBtn.dataset.tgDerbyType;
      if (t === 'WIN' || t === 'PLACE' || t === 'EXACTA') {
        localDerby.betType = t;
        if (t === 'EXACTA' && localDerby.pick2 === localDerby.pick1) {
          localDerby.pick2 = (localDerby.pick1 % 6) + 1;
        }
        derbyExactaSlot = 1;
        playSfx('click');
        syncDerbySelectionDom();
      }
      return;
    }

    const derbyPickBtn = /** @type {HTMLElement | null} */ (target.closest('[data-tg-derby-pick]'));
    if (derbyPickBtn) {
      const id = Math.max(1, Math.min(6, Number(derbyPickBtn.dataset.tgDerbyPick) || 1));
      if (localDerby.betType === 'EXACTA') {
        if (id === localDerby.pick1) {
          derbyExactaSlot = 2;
        } else if (derbyExactaSlot === 1) {
          localDerby.pick1 = id;
          if (localDerby.pick2 === id) localDerby.pick2 = (id % 6) + 1;
          derbyExactaSlot = 2;
        } else {
          localDerby.pick2 = id;
          derbyExactaSlot = 1;
        }
      } else {
        localDerby.pick1 = id;
        if (localDerby.pick2 === id) localDerby.pick2 = (id % 6) + 1;
      }
      playSfx('click');
      syncDerbySelectionDom();
      return;
    }

    const derbyChipBtn = /** @type {HTMLElement | null} */ (target.closest('[data-tg-derby-chip]'));
    if (derbyChipBtn) {
      localDerby.bet = Math.max(10, Math.min(1000, Number(derbyChipBtn.dataset.tgDerbyChip) || 25));
      playSfx('click');
      syncDerbySelectionDom();
      return;
    }

    if (target.closest('[data-tg-derby-start]')) {
      if (derbyAnimating) return;
      playSfx('click');
      send({
        game: 'DERBY',
        action: 'START_RACE',
        mode: localDerby.mode,
        betType: localDerby.betType,
        pick1: localDerby.pick1,
        pick2: localDerby.pick2,
        bet: localDerby.bet,
      });
    }
  });

  const offState = bus.on('casino:tableState', (nextSnap) => {
    const prevCrashStatus = snapshot?.crash?.status;
    snapshot = nextSnap;
    const g = nextSnap?.lastEventGame;
    const stayFlyingCrash =
      activeGame === 'CRASH'
      && prevCrashStatus === 'FLYING'
      && nextSnap?.crash?.status === 'FLYING'
      && Boolean(container.querySelector('[data-tg-crash-cashout]'));
    if (stayFlyingCrash) return;
    if (activeGame === 'DERBY' && derbyAnimating && nextSnap?.derby?.raceId === derbyAnimRaceId) {
      return;
    }
    if (g === 'BLACKJACK' && nextSnap.blackjack?.phase === 'SETTLED' && nextSnap.blackjack?.totalPayout > 0) {
      playSfx('win');
      if (nextSnap.blackjack.hands?.some((h) => h.outcome === 'BLACKJACK')) launchConfetti?.(2600);
    } else if (g === 'POKER') {
      const winH = nextSnap.poker?.mode === 'HOLDEM' && nextSnap.poker.holdem?.stage === 'SETTLED' && nextSnap.poker.holdem?.payout > 0;
      const winD = nextSnap.poker?.mode === 'DRAW' && nextSnap.poker.draw?.stage === 'SETTLED' && nextSnap.poker.draw?.payout > 0;
      if (winH || winD) playSfx('win');
    } else if (g === 'ROULETTE' && nextSnap.roulette?.payout > 0) {
      playSfx('win');
      if (nextSnap.roulette.payout >= nextSnap.roulette.totalBet * 5) launchConfetti?.(2400);
    } else if (g === 'DICE' && nextSnap.dice?.payout > 0) {
      playSfx('win');
    } else if (g === 'CRASH') {
      if (prevCrashStatus !== 'FLYING' && nextSnap.crash?.status === 'FLYING') {
        crashStartMs = performance.now();
      } else if (nextSnap.crash?.status === 'CASHED_OUT') {
        playSfx('win');
        if (nextSnap.crash.mult >= 4) launchConfetti?.(2400);
      } else if (nextSnap.crash?.status === 'CRASHED') {
        playSfx('smash');
      }
    } else if (g === 'DERBY' && nextSnap.derby) {
      if (nextSnap.derby.mode === 'COW' || nextSnap.derby.mode === 'DACHSHUND') {
        localDerby.mode = nextSnap.derby.mode;
      }
      if (nextSnap.derby.raceId > derbyAnimRaceId && Array.isArray(nextSnap.derby.keyframes)) {
        derbyAnimRaceId = nextSnap.derby.raceId;
        if (activeGame === 'DERBY') {
          derbyAnimating = true;
          render();
          startDerbyAnim(nextSnap.derby);
          return;
        }
      }
    }
    render();
  });

  bus.emit('casino:requestState', {});

  return {
    setGame,
    render,
    isFlyingCrash: () => snapshot?.crash?.status === 'FLYING',
    dispose() {
      stopCrashLoop();
      stopDerbyAnim();
      offState();
      container.innerHTML = '';
    },
  };
}
