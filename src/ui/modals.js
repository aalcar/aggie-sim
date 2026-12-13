/**
 * High-converting modals for Aggie Simulator:
 *  1. Busted! Instant Bail Modal (flashing siren, 30s countdown, rewarded bail ad CTA)
 *  2. Fallback House-Ad Countdown Player Modal (Davis sponsor spotlight + SVG ring)
 *  3. Interactive "Sponsor This Davis Billboard" Modal (live 3D billboard preview + Venmo pitch)
 */
import {
  DavisBus,
  AD_PLACEMENTS,
  GAME_TITLE,
} from '../../contracts/WORLD_CONTRACT.js';
import { STYLE_GUIDE } from '../../contracts/STYLE_GUIDE.js';

const STYLE_ID = 'aggie-modals-styles';

const BILLBOARD_META = Object.freeze({
  billboard_silo_casino_wall: {
    id: 'billboard_silo_casino_wall',
    label: 'Silo Speakeasy Wall',
    tier: 'Campus',
    price: '$250/mo',
    location: 'Silo Sub-Basement Casino',
  },
  billboard_silo_circle: {
    id: 'billboard_silo_circle',
    label: 'Silo Circle Plaza',
    tier: 'Silo Circle',
    price: '$500/mo',
    location: 'Main Campus Bike Loop',
  },
  billboard_g_street_arch: {
    id: 'billboard_g_street_arch',
    label: 'Downtown G St. Arch',
    tier: 'G St. Arch',
    price: '$1,000/mo',
    location: '2 AM Heist Strip Entrance',
  },
});

const COLOR_SWATCHES = [
  { name: 'Aggie Gold', hex: '#FFBF00' },
  { name: 'Boba Rose', hex: '#FF4F8B' },
  { name: 'Matcha Green', hex: '#34C759' },
  { name: 'Electric Cyan', hex: '#00D2FF' },
  { name: 'Hot Chicken Red', hex: '#FF453A' },
  { name: 'Royal Violet', hex: '#A855F7' },
];

const HOUSE_AD_SPOTS = [
  {
    badge: 'DAVIS LOCAL SPOTLIGHT',
    headline: 'Your Davis Boba Shop, Club, or Apartment Could Be Right Here!',
    body: 'Reach UC Davis students live inside Aggie Simulator with clickable 3D billboards on Silo Circle & Downtown G Street.',
  },
  {
    badge: 'UC DAVIS CAMPUS CLUBS',
    headline: 'Promote Your Picnic Day Booth, Rush Week, or Show in 3D Davis!',
    body: 'Live billboards update instantaneously across the campus map — starting at $250/mo.',
  },
];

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

function emitModalState(bus) {
  const anyOpen = typeof document !== 'undefined' && document.querySelectorAll('[data-aggie-modal="open"]').length > 0;
  bus.emit('ui:modalOpen', { open: anyOpen });
}

async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch { /* fallback below */ }
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none;';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

function injectStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const t = STYLE_GUIDE.uiTokens;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    .as-modal-backdrop {
      position: fixed;
      inset: 0;
      display: none;
      align-items: center;
      justify-content: center;
      padding: 16px;
      background: rgba(5, 9, 18, 0.78);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      font-family: ${t.fontFamily};
      color: ${t.textPrimary};
    }
    .as-modal-backdrop.is-open { display: flex; }
    .as-modal-backdrop--sponsor { z-index: 600; }
    .as-modal-backdrop--busted  { z-index: 700; }
    .as-modal-backdrop--housead { z-index: 800; }
    .as-modal-backdrop--sponsor-top { z-index: 850; }

    .as-modal-card {
      position: relative;
      width: min(520px, 100%);
      max-height: calc(100vh - 28px);
      overflow-y: auto;
      border-radius: 24px;
      background: linear-gradient(165deg, rgba(16, 25, 45, 0.95), rgba(8, 13, 24, 0.97));
      border: 1px solid rgba(255, 255, 255, 0.16);
      box-shadow: 0 28px 80px rgba(0, 0, 0, 0.7);
      padding: 22px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .as-modal-card--wide { width: min(640px, 100%); }

    /* Busted Siren */
    .as-siren-bar {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 6px;
      border-radius: 24px 24px 0 0;
      background: linear-gradient(90deg, #ff3b30, #007aff, #ff3b30);
      background-size: 200% 100%;
      animation: as-siren-flash 0.55s linear infinite;
    }
    @keyframes as-siren-flash {
      0% { background-position: 0% 50%; box-shadow: 0 0 24px rgba(255, 59, 48, 0.85); }
      50% { background-position: 100% 50%; box-shadow: 0 0 24px rgba(0, 122, 255, 0.85); }
      100% { background-position: 0% 50%; box-shadow: 0 0 24px rgba(255, 59, 48, 0.85); }
    }
    .as-busted-title {
      font-size: 34px;
      font-weight: 900;
      letter-spacing: 0.06em;
      text-align: center;
      color: #ff453a;
      text-shadow: 0 0 24px rgba(255, 69, 58, 0.55);
      margin-top: 4px;
    }
    .as-busted-sub {
      text-align: center;
      font-size: 13.5px;
      color: ${t.textMuted};
    }
    .as-stake-box {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 13px 16px;
      border-radius: 15px;
      background: rgba(255, 69, 58, 0.14);
      border: 1px solid rgba(255, 69, 58, 0.4);
    }
    .as-stake-val {
      font-size: 24px;
      font-weight: 900;
      color: ${t.accentGoldCss};
      font-variant-numeric: tabular-nums;
    }
    .as-timer-track {
      width: 100%;
      height: 8px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.12);
      overflow: hidden;
    }
    .as-timer-fill {
      height: 100%;
      width: 100%;
      background: linear-gradient(90deg, #ff453a, #ffbf00);
      transition: width 0.15s linear;
    }
    .as-btn-gold {
      width: 100%;
      border: none;
      border-radius: 15px;
      padding: 14px 18px;
      font-family: inherit;
      font-size: 15px;
      font-weight: 800;
      cursor: pointer;
      background: linear-gradient(135deg, #ffd84d, #ffaa00);
      color: #0b1320;
      box-shadow: 0 10px 28px rgba(255, 191, 0, 0.34);
      transition: transform 0.1s ease, filter 0.15s ease;
    }
    .as-btn-gold:hover { filter: brightness(1.07); }
    .as-btn-gold:active { transform: scale(0.985); }
    .as-btn-muted {
      width: 100%;
      border: 1px solid rgba(255, 255, 255, 0.16);
      border-radius: 13px;
      padding: 11px 16px;
      font-family: inherit;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      background: rgba(255, 255, 255, 0.06);
      color: ${t.textMuted};
      transition: background 0.15s ease, color 0.15s ease;
    }
    .as-btn-muted:hover { background: rgba(255, 255, 255, 0.12); color: ${t.textPrimary}; }

    /* House Ad Countdown */
    .as-ad-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .as-ad-badge {
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 10.5px;
      font-weight: 800;
      letter-spacing: 0.08em;
      background: rgba(255, 191, 0, 0.18);
      color: ${t.accentGoldCss};
      border: 1px solid rgba(255, 191, 0, 0.4);
    }
    .as-ring-wrap {
      position: relative;
      width: 68px;
      height: 68px;
      display: grid;
      place-items: center;
      flex-shrink: 0;
    }
    .as-ring-svg { width: 68px; height: 68px; transform: rotate(-90deg); }
    .as-ring-bg { fill: none; stroke: rgba(255, 255, 255, 0.14); stroke-width: 5; }
    .as-ring-fg {
      fill: none;
      stroke: ${t.accentGoldCss};
      stroke-width: 5;
      stroke-linecap: round;
      transition: stroke-dashoffset 0.15s linear;
    }
    .as-ring-num {
      position: absolute;
      font-size: 18px;
      font-weight: 900;
      font-variant-numeric: tabular-nums;
      color: ${t.accentGoldCss};
    }
    .as-spotlight {
      padding: 18px;
      border-radius: 18px;
      background: linear-gradient(135deg, rgba(2, 40, 81, 0.85), rgba(255, 191, 0, 0.14));
      border: 1.5px solid rgba(255, 191, 0, 0.45);
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .as-spotlight h3 { margin: 0; font-size: 19px; line-height: 1.25; color: #fff; }
    .as-spotlight p { margin: 0; font-size: 13px; line-height: 1.45; color: rgba(255, 255, 255, 0.8); }
    .as-ad-reward-pill {
      padding: 9px 12px;
      border-radius: 11px;
      background: rgba(52, 199, 89, 0.14);
      border: 1px solid rgba(52, 199, 89, 0.35);
      font-size: 12.5px;
      font-weight: 700;
      color: #a7f3d0;
      text-align: center;
    }

    /* Sponsor Billboard Modal */
    .as-modal-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .as-modal-close {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      border: 1px solid rgba(255, 255, 255, 0.18);
      background: rgba(255, 255, 255, 0.08);
      color: #fff;
      cursor: pointer;
      display: grid;
      place-items: center;
      font-size: 15px;
    }
    .as-modal-close:hover { background: rgba(255, 255, 255, 0.18); }
    .as-bb-preview {
      border-radius: 16px;
      padding: 20px 18px;
      background: linear-gradient(135deg, #022851, #0b162c);
      border: 3px solid var(--bb-accent, #ffbf00);
      box-shadow: 0 0 32px color-mix(in srgb, var(--bb-accent, #ffbf00) 35%, transparent);
      text-align: center;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .as-bb-preview-loc {
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: var(--bb-accent, #ffbf00);
    }
    .as-bb-preview-title {
      font-size: 24px;
      font-weight: 900;
      color: #fff;
      line-height: 1.15;
      word-break: break-word;
    }
    .as-bb-preview-sub {
      font-size: 13.5px;
      font-weight: 600;
      color: rgba(255, 255, 255, 0.86);
      word-break: break-word;
    }
    .as-form-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
    }
    @media (max-width: 560px) { .as-form-grid { grid-template-columns: 1fr; } }
    .as-field { display: flex; flex-direction: column; gap: 5px; }
    .as-field label { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: ${t.textMuted}; }
    .as-input, .as-select {
      width: 100%;
      box-sizing: border-box;
      border-radius: 11px;
      border: 1px solid rgba(255, 255, 255, 0.18);
      background: rgba(0, 0, 0, 0.38);
      color: #fff;
      font-family: inherit;
      font-size: 13.5px;
      padding: 10px 12px;
      outline: none;
    }
    .as-input:focus, .as-select:focus { border-color: ${t.accentGoldCss}; }
    .as-swatches {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .as-swatch {
      width: 28px;
      height: 28px;
      border-radius: 50%;
      border: 2px solid rgba(255, 255, 255, 0.25);
      cursor: pointer;
      padding: 0;
      transition: transform 0.12s ease, border-color 0.12s ease;
    }
    .as-swatch.is-selected {
      transform: scale(1.16);
      border-color: #fff;
      box-shadow: 0 0 12px rgba(255, 255, 255, 0.55);
    }
    .as-pricing-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
    }
    .as-tier {
      border-radius: 13px;
      padding: 10px 8px;
      text-align: center;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.14);
      cursor: pointer;
      color: inherit;
      font-family: inherit;
      transition: border-color 0.15s ease, background 0.15s ease;
    }
    .as-tier.is-selected {
      background: rgba(255, 191, 0, 0.16);
      border-color: ${t.accentGoldCss};
    }
    .as-tier-price { font-size: 16px; font-weight: 900; color: ${t.accentGoldCss}; }
    .as-tier-name { font-size: 11px; font-weight: 700; margin-top: 2px; }
    .as-invoice-box {
      display: none;
      padding: 10px 12px;
      border-radius: 12px;
      background: rgba(52, 199, 89, 0.14);
      border: 1px solid rgba(52, 199, 89, 0.4);
      font-size: 12px;
      line-height: 1.45;
      color: #d1fae5;
      white-space: pre-wrap;
    }
    .as-invoice-box.is-visible { display: block; }
  `;
  document.head.appendChild(style);
}

/** @param {{ bus?: typeof DavisBus, audio?: ReturnType<typeof import('./audio.js').createAudio> }} [opts] */
export function createModals({ bus = DavisBus, audio } = {}) {
  injectStyles();

  const playSfx = (name) => { try { audio?.play?.(name); } catch { /* ignore */ } };

  // =========================================================================
  // 1. BUSTED! INSTANT BAIL MODAL
  // =========================================================================
  let unbankedLoot = 0;
  let bustedOpen = false;
  let bustSecondsLeft = 30;
  let bustTotalSeconds = 30;
  let bustPausedByAd = false;
  /** @type {ReturnType<typeof setInterval> | null} */
  let bustTimerId = null;

  const bustedBackdrop = document.createElement('div');
  bustedBackdrop.className = 'as-modal-backdrop as-modal-backdrop--busted';
  bustedBackdrop.innerHTML = `
    <div class="as-modal-card" role="dialog" aria-modal="true" aria-label="Busted Instant Bail">
      <div class="as-siren-bar"></div>
      <div class="as-busted-title">🚨 BUSTED! 🚨</div>
      <div class="as-busted-sub">Davis PD & TAPS have you cornered. Post bail before booking!</div>

      <div class="as-stake-box">
        <div>
          <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:rgba(255,255,255,0.75);">Unbanked Loot At Stake</div>
          <div style="font-size:12px;color:rgba(255,255,255,0.6);">Keep every stolen register & bike with Instant Bail</div>
        </div>
        <div class="as-stake-val" data-b-loot>$0</div>
      </div>

      <div>
        <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;margin-bottom:6px;">
          <span data-b-status>Time until citation & confiscation</span>
          <span style="color:#ffbf00;" data-b-time>30s</span>
        </div>
        <div class="as-timer-track"><div class="as-timer-fill" data-b-bar></div></div>
      </div>

      <button type="button" class="as-btn-gold" data-b-bail>
        ${escHtml(AD_PLACEMENTS.REWARDED_INSTANT_BAIL.ctaLabel)}
      </button>
      <button type="button" class="as-btn-muted" data-b-accept>
        Take the L (Accept Citation & Respawn)
      </button>
    </div>
  `;
  document.body.appendChild(bustedBackdrop);

  const bLootEl = /** @type {HTMLElement} */ (bustedBackdrop.querySelector('[data-b-loot]'));
  const bTimeEl = /** @type {HTMLElement} */ (bustedBackdrop.querySelector('[data-b-time]'));
  const bBarEl = /** @type {HTMLElement} */ (bustedBackdrop.querySelector('[data-b-bar]'));
  const bStatusEl = /** @type {HTMLElement} */ (bustedBackdrop.querySelector('[data-b-status]'));

  function renderBustCountdown() {
    bTimeEl.textContent = bustPausedByAd ? 'PAUSED (AD)' : `${Math.max(0, Math.ceil(bustSecondsLeft))}s`;
    bStatusEl.textContent = bustPausedByAd ? 'Bail ad playing — timer frozen!' : 'Time until citation & confiscation';
    const pct = Math.max(0, Math.min(100, (bustSecondsLeft / Math.max(1, bustTotalSeconds)) * 100));
    bBarEl.style.width = `${pct}%`;
  }

  function openBustedModal(d) {
    const loot = Number.isFinite(d?.lootValue) ? d.lootValue : unbankedLoot;
    bustTotalSeconds = Number(d?.secondsLeft) > 0 ? Number(d.secondsLeft) : 30;
    bustSecondsLeft = bustTotalSeconds;
    bustPausedByAd = false;
    bLootEl.textContent = fmtMoney(loot);
    renderBustCountdown();

    if (!bustedOpen) {
      bustedOpen = true;
      bustedBackdrop.classList.add('is-open');
      bustedBackdrop.setAttribute('data-aggie-modal', 'open');
      bustedBackdrop.setAttribute('data-aggie-top-modal', 'open');
      emitModalState(bus);
      playSfx('siren');
    }

    if (bustTimerId) clearInterval(bustTimerId);
    let lastTick = performance.now();
    bustTimerId = setInterval(() => {
      const now = performance.now();
      const dt = (now - lastTick) / 1000;
      lastTick = now;
      if (!bustPausedByAd) {
        bustSecondsLeft = Math.max(0, bustSecondsLeft - dt);
      }
      renderBustCountdown();
    }, 100);
  }

  function closeBustedModal() {
    if (bustTimerId) { clearInterval(bustTimerId); bustTimerId = null; }
    bustPausedByAd = false;
    if (!bustedOpen) return;
    bustedOpen = false;
    bustedBackdrop.classList.remove('is-open');
    bustedBackdrop.removeAttribute('data-aggie-modal');
    bustedBackdrop.removeAttribute('data-aggie-top-modal');
    emitModalState(bus);
  }

  bustedBackdrop.addEventListener('click', (e) => {
    if (/** @type {Element} */ (e.target).closest('[data-b-bail]')) {
      playSfx('click');
      bustPausedByAd = true;
      renderBustCountdown();
      bus.emit('ads:watch', { placementId: AD_PLACEMENTS.REWARDED_INSTANT_BAIL.placementId });
    } else if (/** @type {Element} */ (e.target).closest('[data-b-accept]')) {
      playSfx('click');
      bus.emit('bust:accept', {});
    }
  });

  // =========================================================================
  // 2. FALLBACK HOUSE-AD COUNTDOWN PLAYER MODAL
  // =========================================================================
  let houseAdOpen = false;
  let houseAdRaf = 0;
  let houseAdIdx = 0;

  const RING_R = 28;
  const RING_C = 2 * Math.PI * RING_R;

  const houseAdBackdrop = document.createElement('div');
  houseAdBackdrop.className = 'as-modal-backdrop as-modal-backdrop--housead';
  houseAdBackdrop.innerHTML = `
    <div class="as-modal-card" role="dialog" aria-modal="true" aria-label="Rewarded Sponsor Spotlight">
      <div class="as-ad-top">
        <span class="as-ad-badge" data-ha-badge>DAVIS LOCAL SPOTLIGHT</span>
        <div class="as-ring-wrap">
          <svg class="as-ring-svg" viewBox="0 0 68 68">
            <circle class="as-ring-bg" cx="34" cy="34" r="${RING_R}"></circle>
            <circle class="as-ring-fg" data-ha-ring cx="34" cy="34" r="${RING_R}"
              stroke-dasharray="${RING_C.toFixed(2)}" stroke-dashoffset="0"></circle>
          </svg>
          <div class="as-ring-num" data-ha-secs>15</div>
        </div>
      </div>

      <div class="as-spotlight">
        <h3 data-ha-head>Your Davis Boba Shop, Club, or Apartment Could Be Right Here!</h3>
        <p data-ha-body>Reach UC Davis students live inside Aggie Simulator with clickable 3D billboards on Silo Circle & Downtown G Street.</p>
      </div>

      <div class="as-ad-reward-pill" data-ha-cta>Reward unlocking shortly…</div>

      <button type="button" class="as-btn-gold" data-ha-sponsor>
        📣 Sponsor a Billboard ($250/mo)
      </button>
      <button type="button" class="as-btn-muted" data-ha-cancel>
        Close Early (No Reward)
      </button>
    </div>
  `;
  document.body.appendChild(houseAdBackdrop);

  const haBadgeEl = /** @type {HTMLElement} */ (houseAdBackdrop.querySelector('[data-ha-badge]'));
  const haHeadEl = /** @type {HTMLElement} */ (houseAdBackdrop.querySelector('[data-ha-head]'));
  const haBodyEl = /** @type {HTMLElement} */ (houseAdBackdrop.querySelector('[data-ha-body]'));
  const haCtaEl = /** @type {HTMLElement} */ (houseAdBackdrop.querySelector('[data-ha-cta]'));
  const haSecsEl = /** @type {HTMLElement} */ (houseAdBackdrop.querySelector('[data-ha-secs]'));
  const haRingEl = /** @type {HTMLElement} */ (houseAdBackdrop.querySelector('[data-ha-ring]'));

  /** @param {{ placementId?: string, durationSeconds?: number, ctaLabel?: string }} [opts] */
  function openHouseAdModal({ placementId, durationSeconds = 15, ctaLabel = 'Reward' } = {}) {
    void placementId;
    if (houseAdRaf) cancelAnimationFrame(houseAdRaf);
    const spot = HOUSE_AD_SPOTS[houseAdIdx++ % HOUSE_AD_SPOTS.length];
    haBadgeEl.textContent = spot.badge;
    haHeadEl.textContent = spot.headline;
    haBodyEl.textContent = spot.body;
    haCtaEl.textContent = `🎁 Reward: ${ctaLabel}`;

    const totalMs = Math.max(1000, Number(durationSeconds) * 1000);
    const start = performance.now();

    if (!houseAdOpen) {
      houseAdOpen = true;
      houseAdBackdrop.classList.add('is-open');
      houseAdBackdrop.setAttribute('data-aggie-modal', 'open');
      houseAdBackdrop.setAttribute('data-aggie-top-modal', 'open');
      emitModalState(bus);
    }

    const tick = (now) => {
      if (!houseAdOpen) return;
      const elapsed = now - start;
      const frac = Math.min(1, elapsed / totalMs);
      const leftSec = Math.max(0, Math.ceil((totalMs - elapsed) / 1000));
      haSecsEl.textContent = String(leftSec);
      haRingEl.style.strokeDashoffset = (RING_C * frac).toFixed(2);
      if (frac < 1) houseAdRaf = requestAnimationFrame(tick);
    };
    houseAdRaf = requestAnimationFrame(tick);
  }

  function closeHouseAdModal() {
    if (houseAdRaf) { cancelAnimationFrame(houseAdRaf); houseAdRaf = 0; }
    if (!houseAdOpen) return;
    houseAdOpen = false;
    houseAdBackdrop.classList.remove('is-open');
    houseAdBackdrop.removeAttribute('data-aggie-modal');
    houseAdBackdrop.removeAttribute('data-aggie-top-modal');
    emitModalState(bus);
  }

  houseAdBackdrop.addEventListener('click', (e) => {
    if (/** @type {Element} */ (e.target).closest('[data-ha-cancel]')) {
      playSfx('click');
      closeHouseAdModal();
      bus.emit('ads:cancel', {});
    } else if (/** @type {Element} */ (e.target).closest('[data-ha-sponsor]')) {
      playSfx('click');
      // Open Sponsor modal on top without cancelling the user's ad reward countdown
      openSponsorModal('billboard_silo_casino_wall', { aboveHouseAd: true });
    }
  });

  // =========================================================================
  // 3. INTERACTIVE "SPONSOR THIS DAVIS BILLBOARD" MODAL
  // =========================================================================
  let sponsorOpen = false;
  const sponsorState = {
    billboardId: 'billboard_g_street_arch',
    title: 'DAVIS BOBA HOUSE',
    subtitle: 'Show Aggie ID for 20% Off Brown Sugar Milk Tea!',
    accentColor: '#FFBF00',
  };

  const sponsorBackdrop = document.createElement('div');
  sponsorBackdrop.className = 'as-modal-backdrop as-modal-backdrop--sponsor';
  sponsorBackdrop.innerHTML = `
    <div class="as-modal-card as-modal-card--wide" role="dialog" aria-modal="true" aria-label="Sponsor a Davis Billboard">
      <div class="as-modal-head">
        <div>
          <div style="font-size:19px;font-weight:900;">📣 Sponsor This Davis Billboard</div>
          <div style="font-size:12px;color:rgba(255,255,255,0.65);">Preview your local business or UC Davis club live in the 3D world!</div>
        </div>
        <button type="button" class="as-modal-close" data-sp-close aria-label="Close Sponsor Modal">✕</button>
      </div>

      <div class="as-bb-preview" data-sp-preview>
        <div class="as-bb-preview-loc" data-sp-prev-loc>DOWNTOWN G ST. ARCH · $1,000/MO</div>
        <div class="as-bb-preview-title" data-sp-prev-title></div>
        <div class="as-bb-preview-sub" data-sp-prev-sub></div>
      </div>

      <div class="as-pricing-grid" data-sp-tiers>
        ${Object.values(BILLBOARD_META).map((m) => `
          <button type="button" class="as-tier" data-sp-tier="${m.id}">
            <div class="as-tier-price">${m.price}</div>
            <div class="as-tier-name">${m.tier}</div>
            <div style="font-size:10px;color:rgba(255,255,255,0.58);margin-top:2px;">${m.label}</div>
          </button>
        `).join('')}
      </div>

      <div class="as-form-grid">
        <div class="as-field">
          <label for="as-sp-select">Billboard Location</label>
          <select id="as-sp-select" class="as-select" data-sp-select>
            ${AD_PLACEMENTS.IN_WORLD_BILLBOARDS.map((b) => {
              const m = BILLBOARD_META[b.id] || { label: b.id, price: '$250/mo' };
              return `<option value="${b.id}">${escHtml(m.label)} (${escHtml(m.price)})</option>`;
            }).join('')}
          </select>
        </div>
        <div class="as-field">
          <label for="as-sp-title">Sponsor Name / Headline</label>
          <input id="as-sp-title" class="as-input" type="text" maxlength="36" data-sp-title placeholder="e.g. Mandro Tea House" />
        </div>
      </div>

      <div class="as-field">
        <label for="as-sp-sub">Tagline / Promo Code</label>
        <input id="as-sp-sub" class="as-input" type="text" maxlength="64" data-sp-sub placeholder="e.g. Code AGGIE20 for 20% off tonight!" />
      </div>

      <div class="as-field">
        <label>Brand Color Accent</label>
        <div class="as-swatches" data-sp-swatches>
          ${COLOR_SWATCHES.map((sw) => `
            <button type="button" class="as-swatch" data-sp-color="${sw.hex}" style="background:${sw.hex};" title="${sw.name}"></button>
          `).join('')}
          <input type="color" data-sp-color-input value="#FFBF00" title="Custom color"
            style="width:30px;height:30px;border:none;background:transparent;cursor:pointer;padding:0;" />
        </div>
      </div>

      <div class="as-form-grid">
        <button type="button" class="as-btn-gold" data-sp-apply>✨ Preview Live in 3D World</button>
        <button type="button" class="as-btn-muted" data-sp-invoice style="color:#ffbf00;border-color:rgba(255,191,0,0.4);">
          📄 Generate Sponsor Inquiry / Venmo Invoice
        </button>
      </div>

      <div class="as-invoice-box" data-sp-invoice-box></div>
    </div>
  `;
  document.body.appendChild(sponsorBackdrop);

  const spPreview = /** @type {HTMLElement} */ (sponsorBackdrop.querySelector('[data-sp-preview]'));
  const spPrevLoc = /** @type {HTMLElement} */ (sponsorBackdrop.querySelector('[data-sp-prev-loc]'));
  const spPrevTitle = /** @type {HTMLElement} */ (sponsorBackdrop.querySelector('[data-sp-prev-title]'));
  const spPrevSub = /** @type {HTMLElement} */ (sponsorBackdrop.querySelector('[data-sp-prev-sub]'));
  const spSelect = /** @type {HTMLSelectElement} */ (sponsorBackdrop.querySelector('[data-sp-select]'));
  const spTitleInput = /** @type {HTMLInputElement} */ (sponsorBackdrop.querySelector('[data-sp-title]'));
  const spSubInput = /** @type {HTMLInputElement} */ (sponsorBackdrop.querySelector('[data-sp-sub]'));
  const spColorInput = /** @type {HTMLInputElement} */ (sponsorBackdrop.querySelector('[data-sp-color-input]'));
  const spInvoiceBox = /** @type {HTMLElement} */ (sponsorBackdrop.querySelector('[data-sp-invoice-box]'));
  const spTiers = /** @type {HTMLElement[]} */ ([...sponsorBackdrop.querySelectorAll('[data-sp-tier]')]);
  const spSwatches = /** @type {HTMLElement[]} */ ([...sponsorBackdrop.querySelectorAll('[data-sp-color]')]);

  function syncSponsorUI() {
    const meta = BILLBOARD_META[sponsorState.billboardId] || BILLBOARD_META.billboard_g_street_arch;
    spSelect.value = meta.id;
    spTitleInput.value = sponsorState.title;
    spSubInput.value = sponsorState.subtitle;
    spColorInput.value = sponsorState.accentColor;

    spPreview.style.setProperty('--bb-accent', sponsorState.accentColor);
    spPrevLoc.textContent = `${meta.label.toUpperCase()} · ${meta.price.toUpperCase()}`;
    spPrevTitle.textContent = sponsorState.title.trim() || 'YOUR BRAND HERE';
    spPrevSub.textContent = sponsorState.subtitle.trim() || 'Live in 3D Downtown Davis & UC Davis Campus';

    spTiers.forEach((btn) => btn.classList.toggle('is-selected', btn.dataset.spTier === meta.id));
    spSwatches.forEach((btn) => btn.classList.toggle('is-selected', /** @type {string} */ (btn.dataset.spColor).toLowerCase() === sponsorState.accentColor.toLowerCase()));
  }

  function openSponsorModal(billboardId, { aboveHouseAd = false } = {}) {
    if (billboardId && BILLBOARD_META[billboardId]) {
      sponsorState.billboardId = billboardId;
    }
    spInvoiceBox.classList.remove('is-visible');
    sponsorBackdrop.classList.toggle('as-modal-backdrop--sponsor-top', Boolean(aboveHouseAd));
    syncSponsorUI();
    if (!sponsorOpen) {
      sponsorOpen = true;
      sponsorBackdrop.classList.add('is-open');
      sponsorBackdrop.setAttribute('data-aggie-modal', 'open');
      sponsorBackdrop.setAttribute('data-aggie-top-modal', 'open');
      emitModalState(bus);
      playSfx('click');
    }
  }

  function closeSponsorModal() {
    if (!sponsorOpen) return;
    sponsorOpen = false;
    sponsorBackdrop.classList.remove('is-open', 'as-modal-backdrop--sponsor-top');
    sponsorBackdrop.removeAttribute('data-aggie-modal');
    sponsorBackdrop.removeAttribute('data-aggie-top-modal');
    emitModalState(bus);
    playSfx('click');
  }

  spSelect.addEventListener('change', () => {
    sponsorState.billboardId = spSelect.value;
    syncSponsorUI();
  });
  spTitleInput.addEventListener('input', () => {
    sponsorState.title = spTitleInput.value;
    syncSponsorUI();
  });
  spSubInput.addEventListener('input', () => {
    sponsorState.subtitle = spSubInput.value;
    syncSponsorUI();
  });
  spColorInput.addEventListener('input', () => {
    sponsorState.accentColor = spColorInput.value;
    syncSponsorUI();
  });

  sponsorBackdrop.addEventListener('click', async (e) => {
    if (e.target === sponsorBackdrop || /** @type {Element} */ (e.target).closest('[data-sp-close]')) {
      closeSponsorModal();
      return;
    }
    const tierBtn = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('[data-sp-tier]'));
    if (tierBtn) {
      sponsorState.billboardId = /** @type {string} */ (tierBtn.dataset.spTier);
      playSfx('click');
      syncSponsorUI();
      return;
    }
    const swBtn = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('[data-sp-color]'));
    if (swBtn) {
      sponsorState.accentColor = /** @type {string} */ (swBtn.dataset.spColor);
      playSfx('click');
      syncSponsorUI();
      return;
    }
    if (/** @type {Element} */ (e.target).closest('[data-sp-apply]')) {
      const payload = {
        billboardId: sponsorState.billboardId,
        title: sponsorState.title.trim() || 'DAVIS SPONSOR',
        subtitle: sponsorState.subtitle.trim() || 'Live in Aggie Simulator',
        accentColor: sponsorState.accentColor,
      };
      bus.emit('billboard:update', payload);
      bus.emit('toast', { text: `Live 3D billboard updated: "${payload.title}"!`, tone: 'good' });
      playSfx('win');
      return;
    }
    if (/** @type {Element} */ (e.target).closest('[data-sp-invoice]')) {
      const meta = BILLBOARD_META[sponsorState.billboardId] || BILLBOARD_META.billboard_g_street_arch;
      const pitch = [
        `${GAME_TITLE} — 3D Billboard Sponsorship Inquiry`,
        `Placement: ${meta.label} (${meta.location})`,
        `Rate: ${meta.price} (${meta.tier} Tier)`,
        `Headline: ${sponsorState.title.trim() || 'TBD'}`,
        `Tagline / Promo: ${sponsorState.subtitle.trim() || 'TBD'}`,
        `Brand Accent: ${sponsorState.accentColor}`,
        `Payment: Venmo Invoice upon art confirmation (goes live same-day!)`,
      ].join('\n');
      const copied = await copyText(pitch);
      spInvoiceBox.textContent = pitch;
      spInvoiceBox.classList.add('is-visible');
      playSfx('click');
      bus.emit('toast', {
        text: copied
          ? 'Sponsor inquiry & Venmo invoice copied to clipboard!'
          : 'Sponsor inquiry generated below — ready to copy!',
        tone: 'good',
      });
    }
  });

  const onKeyDown = (e) => {
    if (e.code === 'Escape' && sponsorOpen) {
      e.preventDefault();
      closeSponsorModal();
    }
  };
  window.addEventListener('keydown', onKeyDown);

  const offs = [
    bus.on('wallet:update', (d) => {
      if (Number.isFinite(d?.unbankedLoot)) {
        unbankedLoot = d.unbankedLoot;
        if (bustedOpen) bLootEl.textContent = fmtMoney(unbankedLoot);
      }
    }),
    bus.on('heist:state', (d) => {
      if (d?.phase === 'BUSTED') openBustedModal(d);
      else if (bustedOpen) closeBustedModal();
    }),
    bus.on('ads:houseAd', (d) => openHouseAdModal(d)),
    bus.on('ads:watch', (d) => {
      if (bustedOpen && d?.placementId === AD_PLACEMENTS.REWARDED_INSTANT_BAIL.placementId) {
        bustPausedByAd = true;
        renderBustCountdown();
      }
    }),
    bus.on('ads:rewarded', (d) => {
      closeHouseAdModal();
      if (d?.placementId === AD_PLACEMENTS.REWARDED_INSTANT_BAIL.placementId) {
        closeBustedModal();
      }
    }),
    bus.on('ads:failed', (d) => {
      closeHouseAdModal();
      if (bustedOpen && d?.placementId === AD_PLACEMENTS.REWARDED_INSTANT_BAIL.placementId) {
        bustPausedByAd = false;
        renderBustCountdown();
      }
    }),
    bus.on('billboard:open', (d) => openSponsorModal(d?.billboardId)),
    bus.on('billboard:click', (d) => openSponsorModal(d?.billboardId)),
  ];

  return {
    openSponsorModal,
    dispose() {
      if (bustTimerId) clearInterval(bustTimerId);
      if (houseAdRaf) cancelAnimationFrame(houseAdRaf);
      window.removeEventListener('keydown', onKeyDown);
      offs.forEach((f) => f());
      bustedBackdrop.remove();
      houseAdBackdrop.remove();
      sponsorBackdrop.remove();
    },
  };
}
