/**
 * Core HUD & Splash Screen for Aggie Simulator.
 * Renders frosted dark-glass HUD panels driven by DavisBus events.
 */
import {
  DavisBus,
  GAME_TITLE,
  CLOCK_CONFIG,
  PARODY_TARGETS,
} from '../../contracts/WORLD_CONTRACT.js';

const CHASER_LABELS = {
  TAPS: 'TAPS',
  AGGIE_HOST: 'AGGIE HOST',
  DAVIS_PD_BIKE: 'DAVIS PD BIKE',
  PD_CRUISER: 'PD CRUISER',
  CHOPPER: 'CHOPPER',
};

const HEIST_RING_R = 19;
const HEIST_RING_C = 2 * Math.PI * HEIST_RING_R;

const HOLD_RING_R = 16;
const HOLD_RING_C = 2 * Math.PI * HOLD_RING_R;

function formatClock(hourFloat) {
  const hNorm = ((Number(hourFloat) || 0) % 24 + 24) % 24;
  const h24 = Math.floor(hNorm);
  const mins = Math.floor((hNorm - h24) * 60);
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(mins).padStart(2, '0')} ${period}`;
}

function formatTimer(seconds) {
  const s = Math.max(0, Math.ceil(Number(seconds) || 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * @param {{ bus?: typeof DavisBus, audio?: ReturnType<typeof import('./audio.js').createAudio> | null, onJumpTo2AM?: (() => void) | null, onTogglePhone?: (() => void) | null, onToggleMap?: (() => void) | null, onToggleBike?: (() => void) | null }} [opts]
 */
export function createHud({
  bus = DavisBus,
  audio = null,
  onJumpTo2AM = null,
  onTogglePhone = null,
  onToggleMap = null,
  onToggleBike = null,
} = {}) {
  const mount = document.getElementById('ui-root') || document.body;

  const state = {
    aggieBucks: 0,
    freeSpins: 0,
    unbankedLoot: 0,
    isBiking: false,
    hasCargoEbike: false,
    busNitroSeconds: 0,
    worldBoostSeconds: 0,
    busCaffeineSeconds: 0,
    worldCaffeineSeconds: 0,
    rank: { rank: 0, name: 'Freshman', xp: 0, nextXp: 500, lootMultiplier: 1 },
    peersCount: 1,
    stars: 0,
    chaserType: 'NONE',
    activeTargetId: null,
  };

  // ---------- Build Splash Screen ----------

  const splashEl = document.createElement('div');
  splashEl.id = 'hud-splash';
  splashEl.className = 'splash-overlay';
  splashEl.innerHTML = `
    <div class="splash-card">
      <div class="splash-eyebrow">UC Davis • Open World Sandbox</div>
      <h1 class="splash-title">${escapeHtml(GAME_TITLE)}</h1>
      <p class="splash-tagline">
        UC Davis Open World • 2 AM G Street Heists • Silo Speakeasy Slots
      </p>
      <div class="splash-controls">
        <span class="splash-badge"><kbd>WASD</kbd> Move</span>
        <span class="splash-badge"><kbd>E</kbd> Interact / Rip</span>
        <span class="splash-badge"><kbd>B</kbd> Bike</span>
        <span class="splash-badge"><kbd>Q</kbd> Pepper Spray</span>
        <span class="splash-badge"><kbd>N</kbd> AggiePhone</span>
        <span class="splash-badge"><kbd>M</kbd> Map</span>
        <span class="splash-badge"><kbd>T</kbd> Jump to 2 AM</span>
      </div>
      <button type="button" id="hud-play-btn" class="glass-btn glass-btn--gold splash-cta">
        Play ${escapeHtml(GAME_TITLE)}
      </button>
    </div>
  `;

  // ---------- Build Main HUD Layer ----------

  const hudEl = document.createElement('div');
  hudEl.id = 'hud-layer';
  hudEl.className = 'hud-layer';
  hudEl.innerHTML = `
    <div class="hud-top-left">
      <div class="hud-wallet-pill">
        <div class="hud-money" id="hud-money">
          <span class="currency">$</span><span id="hud-bucks">0</span>
        </div>
        <div class="hud-divider"></div>
        <div class="hud-spins" id="hud-spins">
          <span>Spins</span> <strong id="hud-spins-count">0</strong>
        </div>
      </div>

      <div class="hud-rank-pill" id="hud-rank-pill">
        <div class="hud-rank-row">
          <span class="hud-rank-label" id="hud-rank-label">Lv.1 Freshman</span>
          <span class="hud-rank-bonus hidden" id="hud-rank-bonus">+0%</span>
        </div>
        <div class="hud-rank-bar-track">
          <div class="hud-rank-bar-fill" id="hud-rank-bar" style="width:0%"></div>
        </div>
      </div>

      <div class="hud-unbanked-badge hidden" id="hud-unbanked">
        <span>Hauling <strong id="hud-unbanked-val">$0</strong> &rarr; Arboretum Fence</span>
      </div>

      <div class="hud-status-row">
        <div class="hud-chip hud-chip--mode" id="hud-mode">
          <span class="dot"></span>
          <span id="hud-mode-label">On Foot</span>
        </div>
        <div class="hud-chip hud-chip--nitro hidden" id="hud-nitro">
          <span>⚡ Nitro</span>
          <span id="hud-nitro-time">0:00</span>
        </div>
        <div class="hud-chip hud-chip--caffeine hidden" id="hud-caffeine">
          <span>☕ CoHo</span>
          <span id="hud-caffeine-time">0:00</span>
        </div>
        <div class="hud-chip hud-chip--peers" id="hud-peers">
          <span class="dot"></span>
          <span id="hud-peers-label">1 Online</span>
        </div>
      </div>
    </div>

    <div class="hud-top-center">
      <div class="hud-clock-bar">
        <span class="hud-clock-time" id="hud-clock-time">${formatClock(CLOCK_CONFIG.startingHour)}</span>
        <span class="hud-robbery-badge hidden" id="hud-robbery-badge">2:00 AM HEIST WINDOW</span>
        <button type="button" class="hud-2am-btn" id="hud-2am-btn" title="Jump straight to 2:00 AM G Street heist window">
          2 AM (T)
        </button>
      </div>

      <div class="hud-heist-ring-wrap hidden" id="hud-heist-ring">
        <div class="hud-heist-svg-box">
          <svg class="hud-heist-svg" viewBox="0 0 46 46" aria-hidden="true">
            <circle class="track" cx="23" cy="23" r="${HEIST_RING_R}"></circle>
            <circle
              class="progress"
              id="hud-heist-progress"
              cx="23"
              cy="23"
              r="${HEIST_RING_R}"
              stroke-dasharray="${HEIST_RING_C}"
              stroke-dashoffset="0"
            ></circle>
          </svg>
          <div class="hud-heist-seconds" id="hud-heist-seconds">30</div>
        </div>
        <div class="hud-heist-meta">
          <span class="hud-heist-label">Silent Alarm Timer</span>
          <span class="hud-heist-store" id="hud-heist-store">G Street Heist</span>
        </div>
      </div>

      <div class="hud-carry-banner hidden" id="hud-carry-banner">
        <span id="hud-carry-text">Hauling Register • Crack at Arboretum Fence</span>
      </div>
    </div>

    <div class="hud-top-right">
      <div class="hud-wanted" id="hud-wanted" aria-label="Wanted level">
        <span class="hud-star" data-star="1">★</span>
        <span class="hud-star" data-star="2">★</span>
        <span class="hud-star" data-star="3">★</span>
        <span class="hud-star" data-star="4">★</span>
        <span class="hud-star" data-star="5">★</span>
      </div>
      <div class="hud-chaser-badge hidden" id="hud-chaser-badge">TAPS</div>
    </div>

    <div class="hud-achievement-wrap" id="hud-achievement-wrap"></div>

    <div class="hud-offer-wrap is-hidden" id="hud-offer-wrap">
      <button type="button" class="glass-btn glass-btn--gold hud-offer-cta" id="hud-offer-cta">
        Watch 15s Ad &rarr; Double Haul
      </button>
    </div>

    <div class="hud-interact-wrap is-hidden" id="hud-interact-wrap">
      <div class="hud-interact-pill">
        <div class="hud-interact-ring-box">
          <svg class="hud-interact-ring" viewBox="0 0 38 38" aria-hidden="true">
            <circle class="track" cx="19" cy="19" r="${HOLD_RING_R}"></circle>
            <circle
              class="fill"
              id="hud-interact-progress"
              cx="19"
              cy="19"
              r="${HOLD_RING_R}"
              stroke-dasharray="${HOLD_RING_C}"
              stroke-dashoffset="${HOLD_RING_C}"
            ></circle>
          </svg>
          <div class="hud-interact-key" id="hud-interact-key">E</div>
        </div>
        <span class="hud-interact-label" id="hud-interact-label"></span>
      </div>
    </div>

    <div class="hud-toast-stack" id="hud-toast-stack"></div>

    <div class="hud-action-bar" id="hud-action-bar">
      <button type="button" class="glass-btn hud-action-btn" id="hud-btn-phone" title="Toggle AggiePhone (N)">
        Phone <span class="key-hint">(N)</span>
      </button>
      <button type="button" class="glass-btn hud-action-btn" id="hud-btn-bike" title="Toggle Bike (B)">
        Bike <span class="key-hint">(B)</span>
      </button>
      <button type="button" class="glass-btn hud-action-btn" id="hud-btn-map" title="Toggle Full Map (M)">
        Map <span class="key-hint">(M)</span>
      </button>
      <button type="button" class="glass-btn hud-action-btn" id="hud-btn-mute" title="Mute / Unmute Audio">
        Sound
      </button>
    </div>
  `;

  mount.appendChild(hudEl);
  mount.appendChild(splashEl);

  // ---------- Element Refs ----------

  const playBtn = /** @type {HTMLElement} */ (splashEl.querySelector('#hud-play-btn'));
  const moneyEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-money'));
  const bucksEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-bucks'));
  const spinsWrapEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-spins'));
  const spinsCountEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-spins-count'));
  const unbankedEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-unbanked'));
  const unbankedValEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-unbanked-val'));
  const rankLabelEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-rank-label'));
  const rankBonusEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-rank-bonus'));
  const rankBarEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-rank-bar'));
  const modeEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-mode'));
  const modeLabelEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-mode-label'));
  const nitroEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-nitro'));
  const nitroTimeEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-nitro-time'));
  const caffeineEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-caffeine'));
  const caffeineTimeEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-caffeine-time'));
  const peersLabelEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-peers-label'));

  const clockTimeEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-clock-time'));
  const robberyBadgeEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-robbery-badge'));
  const jump2amBtn = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-2am-btn'));

  const heistRingEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-heist-ring'));
  const heistProgressEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-heist-progress'));
  const heistSecondsEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-heist-seconds'));
  const heistStoreEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-heist-store'));
  const carryBannerEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-carry-banner'));
  const carryTextEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-carry-text'));

  const wantedEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-wanted'));
  const starEls = /** @type {HTMLElement[]} */ ([...hudEl.querySelectorAll('.hud-star')]);
  const chaserBadgeEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-chaser-badge'));

  const interactWrapEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-interact-wrap'));
  const interactProgressEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-interact-progress'));
  const interactKeyEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-interact-key'));
  const interactLabelEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-interact-label'));

  const toastStackEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-toast-stack'));
  const achievementWrapEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-achievement-wrap'));
  const offerWrapEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-offer-wrap'));
  const offerCtaEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-offer-cta'));

  const btnPhone = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-btn-phone'));
  const btnBike = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-btn-bike'));
  const btnMap = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-btn-map'));
  const btnMute = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-btn-mute'));

  // ---------- Render Helpers ----------

  /** @type {number | null} */
  let moneyPopTimer = null;
  const activeTimers = new Set();

  function trackTimer(id) {
    activeTimers.add(id);
    return id;
  }

  function renderWallet() {
    bucksEl.textContent = Math.round(state.aggieBucks).toLocaleString();
    spinsCountEl.textContent = String(state.freeSpins);
    spinsWrapEl.classList.toggle('has-spins', state.freeSpins > 0);

    if (state.unbankedLoot > 0) {
      unbankedValEl.textContent = `$${Math.round(state.unbankedLoot).toLocaleString()}`;
      unbankedEl.classList.remove('hidden');
    } else {
      unbankedEl.classList.add('hidden');
    }
  }

  function renderRank() {
    const lv = (Number(state.rank.rank) || 0) + 1;
    rankLabelEl.textContent = `Lv.${lv} ${state.rank.name || 'Freshman'}`;
    const bonusPct = Math.round(((Number(state.rank.lootMultiplier) || 1) - 1) * 100);
    if (bonusPct > 0) {
      rankBonusEl.textContent = `+${bonusPct}%`;
      rankBonusEl.classList.remove('hidden');
    } else {
      rankBonusEl.classList.add('hidden');
    }
    const pct = state.rank.nextXp
      ? Math.max(0, Math.min(100, (state.rank.xp / state.rank.nextXp) * 100))
      : 100;
    rankBarEl.style.width = `${pct.toFixed(1)}%`;
  }

  function renderMode() {
    const nitroSecs = Math.max(state.busNitroSeconds, state.worldBoostSeconds);
    const caffeineSecs = Math.max(state.busCaffeineSeconds, state.worldCaffeineSeconds);

    let label = 'On Foot';
    let isEbike = false;
    if (state.isBiking) {
      if (state.hasCargoEbike || nitroSecs > 0) {
        label = 'Cargo E-Bike';
        isEbike = true;
      } else {
        label = 'Bike';
      }
    }
    modeLabelEl.textContent = label;
    modeEl.classList.toggle('is-ebike', isEbike);

    if (nitroSecs > 0) {
      nitroTimeEl.textContent = formatTimer(nitroSecs);
      nitroEl.classList.remove('hidden');
    } else {
      nitroEl.classList.add('hidden');
    }

    if (caffeineSecs > 0) {
      caffeineTimeEl.textContent = formatTimer(caffeineSecs);
      caffeineEl.classList.remove('hidden');
    } else {
      caffeineEl.classList.add('hidden');
    }
  }

  function renderMuteBtn() {
    const muted = !!audio?.isMuted?.();
    btnMute.textContent = muted ? 'Muted' : 'Sound';
    btnMute.classList.toggle('is-muted', muted);
  }

  function setHoldProgress(progress) {
    const p = Math.max(0, Math.min(1, Number(progress) || 0));
    interactProgressEl.style.strokeDashoffset = String(HOLD_RING_C * (1 - p));
  }

  function pushToast(text, tone = 'info') {
    if (!text) return;
    const item = document.createElement('div');
    item.className = `hud-toast hud-toast--${tone === 'good' || tone === 'bad' ? tone : 'info'}`;
    item.textContent = text;
    toastStackEl.appendChild(item);

    // Keep stack clean (max 4 visible)
    while (toastStackEl.children.length > 4) {
      toastStackEl.firstElementChild?.remove();
    }

    const fadeId = trackTimer(window.setTimeout(() => {
      activeTimers.delete(fadeId);
      item.classList.add('is-leaving');
      const rmId = trackTimer(window.setTimeout(() => {
        activeTimers.delete(rmId);
        item.remove();
      }, 260));
    }, 3600));
  }

  // Achievement Banner Queue
  const achievementQueue = [];
  let showingAchievement = false;

  function showNextAchievement() {
    if (showingAchievement || achievementQueue.length === 0) return;
    showingAchievement = true;
    const next = achievementQueue.shift();
    const kicker = next.kicker || 'Achievement Unlocked';
    const icon = next.icon || '★';
    achievementWrapEl.innerHTML = `
      <div class="hud-achievement-banner">
        <div class="hud-achievement-icon">${escapeHtml(icon)}</div>
        <div class="hud-achievement-copy">
          <span class="hud-achievement-kicker">${escapeHtml(kicker)}</span>
          <span class="hud-achievement-name">${escapeHtml(next.name || next.id)}</span>
        </div>
      </div>
    `;
    const timerId = trackTimer(window.setTimeout(() => {
      activeTimers.delete(timerId);
      achievementWrapEl.innerHTML = '';
      showingAchievement = false;
      showNextAchievement();
    }, 4200));
  }

  // Floating Double Haul Ad Offer CTA
  /** @type {number | null} */
  let offerIntervalId = null;
  let offerSecondsLeft = 0;
  let offerAmount = 0;

  function renderOfferLabel() {
    const amtStr = offerAmount > 0 ? ` (+$${Math.round(offerAmount).toLocaleString()})` : '';
    offerCtaEl.textContent = `Watch 15s Ad → Double Haul${amtStr} · ${Math.max(0, Math.ceil(offerSecondsLeft))}s`;
  }

  function hideDoubleHaulOffer() {
    if (offerIntervalId) {
      window.clearInterval(offerIntervalId);
      offerIntervalId = null;
    }
    offerSecondsLeft = 0;
    offerWrapEl.classList.add('is-hidden');
  }

  function showDoubleHaulOffer(amount, expiresInSeconds = 30) {
    hideDoubleHaulOffer();
    offerAmount = Math.max(0, Number(amount) || 0);
    offerSecondsLeft = Math.max(1, Math.ceil(Number(expiresInSeconds) || 30));
    renderOfferLabel();
    offerWrapEl.classList.remove('is-hidden');
    offerIntervalId = window.setInterval(() => {
      offerSecondsLeft -= 1;
      if (offerSecondsLeft <= 0) {
        hideDoubleHaulOffer();
      } else {
        renderOfferLabel();
      }
    }, 1000);
  }

  // ---------- Interactive Button Handlers ----------

  function setSplashVisible(visible) {
    splashEl.classList.toggle('is-hidden', !visible);
  }

  const onPlayClick = () => {
    audio?.unlock?.();
    audio?.play?.('click');
    setSplashVisible(false);
  };

  const on2amClick = () => {
    audio?.unlock?.();
    audio?.play?.('click');
    onJumpTo2AM?.();
  };

  const onPhoneClick = () => {
    audio?.unlock?.();
    audio?.play?.('click');
    onTogglePhone?.();
  };

  const onBikeClick = () => {
    audio?.unlock?.();
    audio?.play?.('bikeBell');
    onToggleBike?.();
  };

  const onMapClick = () => {
    audio?.unlock?.();
    audio?.play?.('click');
    onToggleMap?.();
  };

  const onMuteClick = () => {
    if (!audio) return;
    audio.unlock?.();
    const nextMuted = !audio.isMuted();
    audio.setMuted(nextMuted);
    bus.emit('audio:mute', { muted: nextMuted });
    if (!nextMuted) audio.play?.('click');
    renderMuteBtn();
  };

  const onOfferClick = () => {
    audio?.unlock?.();
    audio?.play?.('click');
    hideDoubleHaulOffer();
    bus.emit('ads:watch', { placementId: 'reward_double_haul' });
  };

  playBtn.addEventListener('click', onPlayClick);
  jump2amBtn.addEventListener('click', on2amClick);
  btnPhone.addEventListener('click', onPhoneClick);
  btnBike.addEventListener('click', onBikeClick);
  btnMap.addEventListener('click', onMapClick);
  btnMute.addEventListener('click', onMuteClick);
  offerCtaEl.addEventListener('click', onOfferClick);

  // ---------- DavisBus Event Subscriptions ----------

  const offs = [
    bus.on('wallet:update', (d) => {
      const nextBucks = Number(d?.aggieBucks ?? state.aggieBucks);
      const changed = nextBucks !== state.aggieBucks;
      state.aggieBucks = nextBucks;
      if (d?.freeSpins !== undefined) state.freeSpins = Number(d.freeSpins) || 0;
      if (d?.unbankedLoot !== undefined) state.unbankedLoot = Number(d.unbankedLoot) || 0;
      renderWallet();
      if (changed) {
        moneyEl.classList.add('pop');
        if (moneyPopTimer) window.clearTimeout(moneyPopTimer);
        moneyPopTimer = trackTimer(window.setTimeout(() => {
          activeTimers.delete(moneyPopTimer);
          moneyEl.classList.remove('pop');
        }, 220));
      }
    }),

    bus.on('inventory:update', (d) => {
      const tools = Array.isArray(d?.tools) ? d.tools : [];
      state.hasCargoEbike = tools.includes('CARGO_EBIKE');
      renderMode();
    }),

    bus.on('player:move', (d) => {
      if (typeof d?.isBiking === 'boolean' && d.isBiking !== state.isBiking) {
        state.isBiking = d.isBiking;
        renderMode();
      }
    }),

    bus.on('buff:nitro', (d) => {
      state.busNitroSeconds = d?.active ? Math.max(0, Number(d?.secondsLeft) || 0) : 0;
      renderMode();
    }),

    bus.on('buff:caffeine', (d) => {
      state.busCaffeineSeconds = d?.active ? Math.max(0, Number(d?.secondsLeft) || 0) : 0;
      renderMode();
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
      renderRank();
    }),

    bus.on('rank:up', (d) => {
      if (!d) return;
      const lv = (Number(d.rank) || 0) + 1;
      achievementQueue.push({
        id: `RANK_UP_${lv}`,
        kicker: 'Rank Up',
        icon: '👑',
        name: `RANK UP: Lv.${lv} ${d.name || ''}!`,
      });
      showNextAchievement();
    }),

    bus.on('ads:offer', (d) => {
      if (d?.placementId === 'reward_double_haul') {
        showDoubleHaulOffer(d.amount, d.expiresInSeconds);
      }
    }),

    bus.on('ads:rewarded', (d) => {
      if (d?.placementId === 'reward_double_haul') {
        hideDoubleHaulOffer();
      }
    }),

    bus.on('net:peers', (d) => {
      let count = 1;
      if (typeof d?.count === 'number') {
        count = Math.max(1, d.count);
      } else if (Array.isArray(d?.peers)) {
        count = d.peers.length + 1;
      } else if (typeof d?.peerCount === 'number') {
        count = Math.max(1, d.peerCount + 1);
      } else if (Array.isArray(d)) {
        count = d.length + 1;
      } else if (d?.peers && typeof d.peers === 'object') {
        count = Object.keys(d.peers).length + 1;
      }
      state.peersCount = count;
      peersLabelEl.textContent = `${count} Online`;
    }),

    bus.on('audio:mute', () => {
      renderMuteBtn();
    }),

    bus.on('time:tick', (d) => {
      const hour = Number(d?.hourFloat);
      if (Number.isFinite(hour)) {
        clockTimeEl.textContent = formatClock(hour);
      }
      const inWindow = typeof d?.isRobberyWindow === 'boolean'
        ? d.isRobberyWindow
        : (hour >= CLOCK_CONFIG.robberyStartHour && hour < CLOCK_CONFIG.robberyEndHour);
      robberyBadgeEl.classList.toggle('hidden', !inWindow);
      jump2amBtn.classList.toggle('hidden', inWindow);
    }),

    bus.on('heist:state', (d) => {
      const phase = d?.phase || 'IDLE';
      const store = d?.storeId ? PARODY_TARGETS[d.storeId] : null;
      if (phase === 'RIPPING') {
        const total = store?.ripDurationSeconds || 30;
        const left = Math.max(0, Number(d?.secondsLeft ?? total));
        const ratio = Math.max(0, Math.min(1, left / total));
        heistSecondsEl.textContent = String(Math.ceil(left));
        heistStoreEl.textContent = store?.displayName || 'G Street Register';
        heistProgressEl.style.strokeDashoffset = String(HEIST_RING_C * (1 - ratio));
        heistProgressEl.classList.toggle('urgent', left <= 8);
        heistRingEl.classList.remove('hidden');
        carryBannerEl.classList.add('hidden');
      } else if (phase === 'CARRYING') {
        const val = Number(d?.lootValue || state.unbankedLoot || 0);
        carryTextEl.textContent = val > 0
          ? `Hauling Register ($${val.toLocaleString()}) • Crack at Arboretum Fence`
          : 'Hauling Register • Crack at Arboretum Fence';
        heistRingEl.classList.add('hidden');
        carryBannerEl.classList.remove('hidden');
      } else {
        heistRingEl.classList.add('hidden');
        carryBannerEl.classList.add('hidden');
      }
    }),

    bus.on('heat:change', (d) => {
      const stars = Math.max(0, Math.min(5, Number(d?.stars) || 0));
      const chaser = d?.chaserType || 'NONE';
      state.stars = stars;
      state.chaserType = chaser;
      wantedEl.classList.toggle('is-hot', stars > 0);
      starEls.forEach((el, idx) => {
        el.classList.toggle('active', idx < stars);
      });
      if (stars > 0 && CHASER_LABELS[chaser]) {
        chaserBadgeEl.textContent = CHASER_LABELS[chaser];
        chaserBadgeEl.classList.remove('hidden');
      } else {
        chaserBadgeEl.classList.add('hidden');
      }
    }),

    bus.on('interact:prompt', (d) => {
      const targetId = d?.targetId ?? null;
      state.activeTargetId = targetId;
      if (!targetId) {
        interactWrapEl.classList.add('is-hidden');
        setHoldProgress(0);
        return;
      }
      interactKeyEl.textContent = d?.key || 'E';
      interactLabelEl.textContent = d?.label || '';
      setHoldProgress(0);
      interactWrapEl.classList.remove('is-hidden');
    }),

    bus.on('interact:progress', (d) => {
      if (!d || (state.activeTargetId && d.targetId && d.targetId !== state.activeTargetId)) return;
      setHoldProgress(d.progress);
    }),

    bus.on('toast', (d) => {
      pushToast(d?.text, d?.tone);
    }),

    bus.on('achievement:unlock', (d) => {
      if (!d) return;
      if (String(d.id || '').startsWith('RANK_')) return;
      achievementQueue.push({ id: d.id, name: d.name });
      showNextAchievement();
    }),
  ];

  renderWallet();
  renderRank();
  renderMode();
  renderMuteBtn();

  return {
    setSplashVisible,
    /** @param {{ isBiking?: boolean, hasCargoEbike?: boolean, boostSeconds?: number, caffeineSeconds?: number }} [mode] */
    updateMode({ isBiking, hasCargoEbike, boostSeconds, caffeineSeconds } = {}) {
      if (typeof isBiking === 'boolean') state.isBiking = isBiking;
      if (typeof hasCargoEbike === 'boolean') state.hasCargoEbike = hasCargoEbike;
      if (typeof boostSeconds === 'number' && Number.isFinite(boostSeconds)) {
        state.worldBoostSeconds = Math.max(0, boostSeconds);
      }
      if (typeof caffeineSeconds === 'number' && Number.isFinite(caffeineSeconds)) {
        state.worldCaffeineSeconds = Math.max(0, caffeineSeconds);
      }
      renderMode();
    },
    dispose() {
      offs.forEach((off) => off());
      hideDoubleHaulOffer();
      activeTimers.forEach((id) => window.clearTimeout(id));
      activeTimers.clear();
      playBtn.removeEventListener('click', onPlayClick);
      jump2amBtn.removeEventListener('click', on2amClick);
      btnPhone.removeEventListener('click', onPhoneClick);
      btnBike.removeEventListener('click', onBikeClick);
      btnMap.removeEventListener('click', onMapClick);
      btnMute.removeEventListener('click', onMuteClick);
      offerCtaEl.removeEventListener('click', onOfferClick);
      hudEl.remove();
      splashEl.remove();
    },
  };
}
