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

/** @param {string} raw */
function parseTimeCommand(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return null;
  const cleaned = trimmed
    .replace(/^\/?time\b/i, '')
    .replace(/^\//, '')
    .trim()
    .toLowerCase();
  if (!cleaned) return null;

  if (cleaned === 'sync' || cleaned === 'reset' || cleaned === 'global') {
    return { syncGlobal: true };
  }
  if (cleaned === 'day' || cleaned === 'noon') return { hourFloat: 12.0 };
  if (cleaned === 'golden' || cleaned === 'sunset') return { hourFloat: 17.5 };
  if (cleaned === 'dusk') return { hourFloat: 20.0 };
  if (cleaned === 'night' || cleaned === '2am' || cleaned === 'heist') return { hourFloat: 1.92 };

  const match = cleaned.match(/^(\d{1,2})(?::(\d{1,2}))?\s*(am|pm)?$/i);
  if (!match) return null;
  let h = Number(match[1]);
  const m = match[2] !== undefined ? Number(match[2]) : 0;
  const meridiem = match[3] ? match[3].toLowerCase() : null;
  if (!Number.isFinite(h) || !Number.isFinite(m) || m < 0 || m > 59) return null;

  if (meridiem) {
    if (h < 1 || h > 12) return null;
    if (meridiem === 'am') h = h === 12 ? 0 : h;
    else h = h === 12 ? 12 : h + 12;
  } else if (h < 0 || h > 24) {
    return null;
  }
  return { hourFloat: (h + m / 60) % 24 };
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
    speed: 0,
    driftCharge: 0,
    driftTier: /** @type {number | string} */ (0),
    tokensCollected: 0,
    gpsPin: /** @type {{ id: string, name: string, x: number, z: number } | null} */ (null),
    objective: /** @type {{ label: string, targetName: string, distance: number | null, tone: string, isPinned: boolean, pinned?: boolean, customPin?: boolean } | null} */ (null),
    hasWorldObjective: false,
    playerPos: { x: 0, z: 0 },
    radioPlaying: false,
    radioTrack: 'KDVS 90.3 FM',
    lightsOn: false,
    hp: 3,
    maxHp: 3,
    oppAggro: { active: false, count: 0 },
    cmdBarOpen: false,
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
    <div class="hud-speedlines" id="hud-speedlines" aria-hidden="true"></div>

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
        <div class="hud-chip hud-chip--hp" id="hud-hp" title="Bike Integrity (HP)">
          <span class="hud-hp-icon">🛡️</span>
          <span class="hud-hp-pips" id="hud-hp-pips">
            <span class="hud-hp-pip is-full"></span>
            <span class="hud-hp-pip is-full"></span>
            <span class="hud-hp-pip is-full"></span>
          </span>
          <span class="hud-hp-text" id="hud-hp-text">3/3</span>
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
        <span class="hud-clock-time" id="hud-clock-time" role="button" tabindex="0" title="Click or press / for /time command bar">${formatClock(CLOCK_CONFIG.startingHour)}</span>
        <span class="hud-robbery-badge hidden" id="hud-robbery-badge">2:00 AM HEIST WINDOW</span>
        <button type="button" class="hud-2am-btn" id="hud-2am-btn" title="Jump straight to 2:00 AM G Street heist window">
          2 AM (T)
        </button>
      </div>

      <div class="hud-cmdbar hidden" id="hud-cmdbar" role="dialog" aria-label="Time command bar">
        <form class="hud-cmdbar-form" id="hud-cmdbar-form" autocomplete="off">
          <span class="hud-cmdbar-prefix">&gt;_</span>
          <input
            type="text"
            id="hud-cmdbar-input"
            class="hud-cmdbar-input"
            placeholder="Type /time day, /time golden, /time dusk, /time 2am, /time 14:30, or /time sync"
            spellcheck="false"
          />
          <button type="submit" class="hud-cmdbar-go" title="Execute /time command">Go</button>
          <button type="button" class="hud-cmdbar-close" id="hud-cmdbar-close" aria-label="Close command bar">✕</button>
        </form>
        <div class="hud-cmdbar-presets" id="hud-cmdbar-presets">
          <button type="button" class="hud-cmd-pill" data-cmd-hour="12">☀️ Day (12 PM)</button>
          <button type="button" class="hud-cmd-pill" data-cmd-hour="17.5">🌇 Golden (5:30 PM)</button>
          <button type="button" class="hud-cmd-pill" data-cmd-hour="20">🌆 Dusk (8 PM)</button>
          <button type="button" class="hud-cmd-pill" data-cmd-hour="1.92">🌙 2 AM Heist</button>
          <button type="button" class="hud-cmd-pill hud-cmd-pill--sync" data-cmd-sync="1">🌐 Global Sync</button>
        </div>
      </div>

      <div class="hud-objective hidden" id="hud-objective">
        <span class="hud-objective-icon" id="hud-objective-icon">🎯</span>
        <span class="hud-objective-text" id="hud-objective-text"></span>
        <button type="button" class="hud-objective-clear hidden" id="hud-objective-clear" title="Clear GPS Pin" aria-label="Clear GPS Pin">✕</button>
      </div>

      <div class="hud-opp-alert hidden" id="hud-opp-alert" role="status">
        <span class="hud-opp-alert-text" id="hud-opp-alert-text">⚡ E-SCOOTER OPP INCOMING! Boost &gt;41 m/s or Q Spray!</span>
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

    <div class="hud-stunt-feed" id="hud-stunt-feed"></div>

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

    <div class="hud-speedo" id="hud-speedo">
      <div class="hud-speedo-top">
        <div class="hud-speedo-readout">
          <span class="hud-speedo-mph" id="hud-speedo-mph">0</span>
          <span class="hud-speedo-unit">MPH</span>
        </div>
        <div class="hud-token-badge" id="hud-token-badge" title="Golden Campus Tokens">
          <span>🪙</span><span id="hud-token-count">x0</span>
        </div>
      </div>
      <div class="hud-drift-section">
        <div class="hud-drift-header">
          <span>Drift Charge</span>
          <span class="hud-drift-label" id="hud-drift-label">READY</span>
        </div>
        <div class="hud-drift-track">
          <div class="hud-drift-fill" id="hud-drift-fill" style="width:0%"></div>
        </div>
      </div>
    </div>

    <div class="hud-action-bar" id="hud-action-bar">
      <button type="button" class="glass-btn hud-action-btn" id="hud-btn-lights" title="Toggle Bike Headlights (L)">
        💡 Lights <span class="key-hint">(L)</span>
      </button>
      <button type="button" class="glass-btn hud-action-btn" id="hud-btn-radio" title="Toggle KDVS 90.3 FM Radio (R)">
        📻 Radio
      </button>
      <button type="button" class="glass-btn hud-action-btn" id="hud-btn-bell" title="Ring Bike Bell (H)">
        🔔 Bell <span class="key-hint">(H)</span>
      </button>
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
  const hpEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-hp'));
  const hpPipsEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-hp-pips'));
  const hpTextEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-hp-text'));
  const nitroEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-nitro'));
  const nitroTimeEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-nitro-time'));
  const caffeineEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-caffeine'));
  const caffeineTimeEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-caffeine-time'));
  const peersLabelEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-peers-label'));

  const clockTimeEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-clock-time'));
  const robberyBadgeEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-robbery-badge'));
  const jump2amBtn = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-2am-btn'));
  const cmdBarEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-cmdbar'));
  const cmdFormEl = /** @type {HTMLFormElement} */ (hudEl.querySelector('#hud-cmdbar-form'));
  const cmdInputEl = /** @type {HTMLInputElement} */ (hudEl.querySelector('#hud-cmdbar-input'));
  const cmdCloseBtn = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-cmdbar-close'));
  const cmdPresetsEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-cmdbar-presets'));
  const oppAlertEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-opp-alert'));
  const oppAlertTextEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-opp-alert-text'));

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
  const btnRadio = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-btn-radio'));
  const btnBell = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-btn-bell'));
  const btnLights = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-btn-lights'));

  const speedlinesEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-speedlines'));
  const objectiveEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-objective'));
  const objectiveIconEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-objective-icon'));
  const objectiveTextEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-objective-text'));
  const objectiveClearBtn = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-objective-clear'));
  const stuntFeedEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-stunt-feed'));
  const speedoEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-speedo'));
  const speedoMphEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-speedo-mph'));
  const tokenBadgeEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-token-badge'));
  const tokenCountEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-token-count'));
  const driftLabelEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-drift-label'));
  const driftFillEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-drift-fill'));

  // ---------- Render Helpers ----------

  /** @type {number | null} */
  let moneyPopTimer = null;
  let tokenPopTimer = null;
  let bellRingTimer = null;
  /** @type {number | null} */
  let hpDamageTimer = null;
  let lastRenderedMph = -1;
  let lastSpeedlineOp = -1;
  let lastDriftPct = -1;
  let lastDriftTier = -1;
  let lastRenderedTokens = -1;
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

  function renderRadioBtn() {
    const on = Boolean(state.radioPlaying);
    const track = state.radioTrack || 'KDVS 90.3 FM';
    btnRadio.classList.toggle('is-radio-on', on);
    btnRadio.textContent = on ? '📻 KDVS' : '📻 Radio';
    btnRadio.title = on
      ? `KDVS 90.3 FM — ${track} (Click to stop)`
      : 'Toggle KDVS 90.3 FM Radio (R)';
  }

  function renderLightsBtn() {
    const on = Boolean(state.lightsOn);
    btnLights.classList.toggle('is-lights-on', on);
    btnLights.title = on ? 'Bike Headlights ON (L)' : 'Toggle Bike Headlights (L)';
  }

  function renderHp({ flashDamage = false } = {}) {
    const maxHp = Math.max(1, Math.min(6, Math.round(Number(state.maxHp) || 3)));
    const hp = Math.max(0, Math.min(maxHp, Math.round(Number(state.hp) || 0)));
    hpTextEl.textContent = `${hp}/${maxHp}`;
    hpEl.classList.toggle('is-low', hp <= 1);
    const pips = [];
    for (let i = 0; i < maxHp; i++) {
      pips.push(`<span class="hud-hp-pip${i < hp ? ' is-full' : ''}"></span>`);
    }
    hpPipsEl.innerHTML = pips.join('');
    if (flashDamage) {
      hpEl.classList.add('is-damaged');
      if (hpDamageTimer) window.clearTimeout(hpDamageTimer);
      hpDamageTimer = trackTimer(window.setTimeout(() => {
        activeTimers.delete(hpDamageTimer);
        hpDamageTimer = null;
        hpEl.classList.remove('is-damaged');
      }, 450));
    }
  }

  function renderOppAlert() {
    const active = Boolean(state.oppAggro.active);
    const count = Math.max(1, Number(state.oppAggro.count) || 1);
    oppAlertEl.classList.toggle('hidden', !active);
    if (active) {
      oppAlertTextEl.textContent = count > 1
        ? `⚡ ${count} E-SCOOTER OPPS INCOMING! Boost >41 m/s or Q Spray!`
        : '⚡ E-SCOOTER OPP INCOMING! Boost >41 m/s or Q Spray!';
    }
  }

  function openCmdBar(initialValue = '') {
    if (state.cmdBarOpen) {
      cmdInputEl.focus();
      return;
    }
    state.cmdBarOpen = true;
    cmdBarEl.classList.remove('hidden');
    cmdBarEl.setAttribute('data-aggie-modal', 'open');
    cmdInputEl.value = initialValue;
    bus.emit('ui:modalOpen', { open: true });
    cmdInputEl.focus();
    const end = cmdInputEl.value.length;
    try { cmdInputEl.setSelectionRange(end, end); } catch { /* ignore */ }
  }

  function closeCmdBar() {
    if (!state.cmdBarOpen) return;
    state.cmdBarOpen = false;
    cmdBarEl.classList.add('hidden');
    cmdBarEl.removeAttribute('data-aggie-modal');
    cmdInputEl.blur();
    const anyOpen = typeof document !== 'undefined' && document.querySelectorAll('[data-aggie-modal="open"]').length > 0;
    bus.emit('ui:modalOpen', { open: anyOpen });
  }

  /** @param {{ hourFloat?: number, syncGlobal?: boolean }} cmd */
  function executeTimeCommand(cmd) {
    audio?.unlock?.();
    audio?.play?.('click');
    bus.emit('time:command', cmd);
    closeCmdBar();
  }

  function resolveDriftTier(rawTier, charge) {
    if (typeof rawTier === 'string') {
      const t = rawTier.toLowerCase();
      if (t === 'gold' || t === 'max' || t === 'super' || t === '3') return 3;
      if (t === 'orange' || t === 'amber' || t === 'turbo' || t === '2') return 2;
      if (t === 'cyan' || t === 'blue' || t === 'spark' || t === '1') return 1;
      return 0;
    }
    const num = Math.max(0, Math.min(3, Math.round(Number(rawTier) || 0)));
    if (num > 0) return num;
    if (charge >= 0.85) return 3;
    if (charge >= 0.45) return 2;
    if (charge >= 0.05) return 1;
    return 0;
  }

  function renderSpeedo({ popToken = false } = {}) {
    const speed = Math.max(0, Number(state.speed) || 0);
    const mph = Math.round(speed * 2.237);
    if (mph !== lastRenderedMph) {
      lastRenderedMph = mph;
      speedoMphEl.textContent = String(mph);
    }

    const nitroSecs = Math.max(state.busNitroSeconds, state.worldBoostSeconds);
    speedoEl.classList.toggle('is-boost', speed >= 30 || nitroSecs > 0);

    // Radial arcade speed lines: 0 below 30 m/s, scales smoothly up to 0.55 at 48+ m/s
    const op = speed <= 30 ? 0 : Math.min(0.55, ((speed - 30) / 18) * 0.55);
    if (Math.abs(op - lastSpeedlineOp) > 0.005 || (op === 0 && lastSpeedlineOp !== 0)) {
      lastSpeedlineOp = op;
      speedlinesEl.style.opacity = op.toFixed(3);
      speedlinesEl.classList.toggle('is-fast', op > 0.04);
    }

    // Drift charge bar (cyan -> orange -> Aggie Gold)
    const rawCharge = Number(state.driftCharge) || 0;
    const charge = rawCharge > 1 ? Math.min(1, rawCharge / 100) : Math.max(0, Math.min(1, rawCharge));
    const pct = Math.round(charge * 100);
    const tier = charge > 0.01 ? resolveDriftTier(state.driftTier, charge) : 0;

    if (pct !== lastDriftPct) {
      lastDriftPct = pct;
      driftFillEl.style.width = `${pct}%`;
    }
    if (tier !== lastDriftTier) {
      lastDriftTier = tier;
      driftFillEl.classList.remove('tier-1', 'tier-2', 'tier-3');
      driftLabelEl.classList.remove('tier-1', 'tier-2', 'tier-3');
      if (tier >= 1) {
        driftFillEl.classList.add(`tier-${tier}`);
        driftLabelEl.classList.add(`tier-${tier}`);
      }
      driftLabelEl.textContent = tier === 3
        ? 'GOLD TURBO!'
        : tier === 2
          ? 'TURBO'
          : tier === 1
            ? 'SPARK'
            : 'READY';
    }

    // Token streak badge
    const tokens = Math.max(0, Math.round(Number(state.tokensCollected) || 0));
    if (tokens !== lastRenderedTokens) {
      const increased = lastRenderedTokens >= 0 && tokens > lastRenderedTokens;
      lastRenderedTokens = tokens;
      tokenCountEl.textContent = `x${tokens}`;
      tokenBadgeEl.classList.toggle('has-tokens', tokens > 0);
      if (popToken || increased) {
        tokenBadgeEl.classList.add('pop');
        if (tokenPopTimer) window.clearTimeout(tokenPopTimer);
        tokenPopTimer = trackTimer(window.setTimeout(() => {
          activeTimers.delete(tokenPopTimer);
          tokenBadgeEl.classList.remove('pop');
        }, 260));
      }
    }
  }

  function renderObjective() {
    const pin = state.gpsPin;
    let obj = state.objective;

    if (!obj && pin) {
      const dist = Math.hypot(pin.x - state.playerPos.x, pin.z - state.playerPos.z);
      obj = {
        label: 'GPS Pin',
        targetName: pin.name || 'Waypoint',
        distance: dist,
        tone: 'cyan',
        isPinned: true,
      };
    }

    if (!obj || (!obj.label && !obj.targetName)) {
      objectiveEl.classList.add('hidden');
      return;
    }

    const isPinned = Boolean(pin || obj.isPinned || obj.pinned || obj.customPin);
    const toneRaw = String(obj.tone || (isPinned ? 'cyan' : 'info')).toLowerCase();
    objectiveEl.className = 'hud-objective';
    if (toneRaw === 'gold') {
      objectiveEl.classList.add('hud-objective--gold');
    } else if (toneRaw === 'red' || toneRaw === 'bad' || toneRaw === 'danger' || toneRaw === 'heist') {
      objectiveEl.classList.add('hud-objective--red');
    } else if (toneRaw === 'green' || toneRaw === 'emerald' || toneRaw === 'good') {
      objectiveEl.classList.add('hud-objective--emerald');
    } else if (toneRaw === 'cyan' || toneRaw === 'pin' || isPinned) {
      objectiveEl.classList.add('hud-objective--cyan');
    }

    objectiveIconEl.textContent = isPinned ? '📍' : '🎯';

    const label = String(obj.label || '').trim();
    const targetName = String(obj.targetName || '').trim();
    const parts = [];
    if (label && targetName && !label.toLowerCase().includes(targetName.toLowerCase())) {
      parts.push(`<span>${escapeHtml(label)}</span>`);
      parts.push(`<span class="hud-objective-sep">•</span>`);
      parts.push(`<strong>${escapeHtml(targetName)}</strong>`);
    } else if (targetName) {
      parts.push(`<strong>${escapeHtml(targetName)}</strong>`);
    } else if (label) {
      parts.push(`<strong>${escapeHtml(label)}</strong>`);
    }
    if (Number.isFinite(Number(obj.distance))) {
      parts.push(`<span class="hud-objective-sep">•</span>`);
      parts.push(`<span class="hud-objective-dist">${Math.max(0, Math.round(Number(obj.distance)))}m</span>`);
    }

    objectiveTextEl.innerHTML = parts.join('');
    objectiveClearBtn.classList.toggle('hidden', !isPinned);
  }

  /** @param {{ title?: string, subtitle?: string, tone?: string }} [opts] */
  function pushStuntCallout({ title, subtitle = '', tone = 'gold' } = {}) {
    if (!title) return;
    const item = document.createElement('div');
    const toneClass = tone === 'cyan' || tone === 'orange' ? ` hud-stunt--${tone}` : '';
    item.className = `hud-stunt-callout${toneClass}`;
    item.innerHTML = `
      <div class="hud-stunt-title">${escapeHtml(title)}</div>
      ${subtitle ? `<div class="hud-stunt-sub">${escapeHtml(subtitle)}</div>` : ''}
    `;
    stuntFeedEl.appendChild(item);

    while (stuntFeedEl.children.length > 2) {
      stuntFeedEl.firstElementChild?.remove();
    }

    const fadeId = trackTimer(window.setTimeout(() => {
      activeTimers.delete(fadeId);
      item.classList.add('is-leaving');
      const rmId = trackTimer(window.setTimeout(() => {
        activeTimers.delete(rmId);
        item.remove();
      }, 280));
    }, 2400));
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

  const onRadioClick = () => {
    audio?.unlock?.();
    audio?.play?.('click');
    bus.emit('radio:toggle', {});
  };

  const onBellClick = () => {
    audio?.unlock?.();
    bus.emit('input:bell', {});
    btnBell.classList.add('is-bell-ring');
    if (bellRingTimer) window.clearTimeout(bellRingTimer);
    bellRingTimer = trackTimer(window.setTimeout(() => {
      activeTimers.delete(bellRingTimer);
      btnBell.classList.remove('is-bell-ring');
    }, 220));
  };

  const onLightsClick = () => {
    audio?.unlock?.();
    bus.emit('input:lights', {});
  };

  const onClockClick = () => {
    audio?.unlock?.();
    audio?.play?.('click');
    if (state.cmdBarOpen) closeCmdBar();
    else openCmdBar('');
  };

  const onClockKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClockClick();
    }
  };

  const onCmdSubmit = (e) => {
    e.preventDefault();
    const parsed = parseTimeCommand(cmdInputEl.value);
    if (!parsed) {
      pushToast('Try /time day, /time golden, /time dusk, /time 2am, /time 14:30, or /time sync', 'bad');
      cmdInputEl.select();
      return;
    }
    executeTimeCommand(parsed);
  };

  const onCmdPresetClick = (e) => {
    const btn = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('.hud-cmd-pill'));
    if (!btn) return;
    if (btn.dataset.cmdSync) {
      executeTimeCommand({ syncGlobal: true });
      return;
    }
    const hour = Number(btn.dataset.cmdHour);
    if (Number.isFinite(hour)) {
      executeTimeCommand({ hourFloat: hour });
    }
  };

  const onCmdInputKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeCmdBar();
    }
  };

  const onGlobalKeyDown = (e) => {
    if (state.cmdBarOpen) {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeCmdBar();
      }
      return;
    }
    const target = /** @type {HTMLElement | null} */ (e.target);
    const tag = target?.tagName || '';
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag) || target?.isContentEditable || e.repeat) return;
    if (document.querySelector('[data-aggie-modal="open"]')) return;
    if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      audio?.unlock?.();
      audio?.play?.('click');
      openCmdBar('/');
    }
  };

  const onGlobalPointerDown = (e) => {
    if (!state.cmdBarOpen) return;
    const target = /** @type {Node | null} */ (e.target);
    if (target && (cmdBarEl.contains(target) || clockTimeEl.contains(target))) return;
    closeCmdBar();
  };

  const onObjectiveClearClick = () => {
    audio?.unlock?.();
    audio?.play?.('click');
    state.gpsPin = null;
    if (!state.hasWorldObjective) state.objective = null;
    bus.emit('gps:pin', /** @type {any} */ (null)); // null = clear the pin; contract types detail as an object
    renderObjective();
  };

  playBtn.addEventListener('click', onPlayClick);
  jump2amBtn.addEventListener('click', on2amClick);
  btnPhone.addEventListener('click', onPhoneClick);
  btnBike.addEventListener('click', onBikeClick);
  btnMap.addEventListener('click', onMapClick);
  btnMute.addEventListener('click', onMuteClick);
  btnRadio.addEventListener('click', onRadioClick);
  btnBell.addEventListener('click', onBellClick);
  btnLights.addEventListener('click', onLightsClick);
  clockTimeEl.addEventListener('click', onClockClick);
  clockTimeEl.addEventListener('keydown', onClockKeyDown);
  cmdFormEl.addEventListener('submit', onCmdSubmit);
  cmdCloseBtn.addEventListener('click', closeCmdBar);
  cmdPresetsEl.addEventListener('click', onCmdPresetClick);
  cmdInputEl.addEventListener('keydown', onCmdInputKeyDown);
  window.addEventListener('keydown', onGlobalKeyDown);
  window.addEventListener('pointerdown', onGlobalPointerDown);
  objectiveClearBtn.addEventListener('click', onObjectiveClearClick);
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
      if (Number.isFinite(d?.x)) state.playerPos.x = d.x;
      if (Number.isFinite(d?.z)) state.playerPos.z = d.z;
      if (typeof d?.isBiking === 'boolean' && d.isBiking !== state.isBiking) {
        state.isBiking = d.isBiking;
        renderMode();
      }
      if (state.gpsPin && !state.hasWorldObjective) {
        renderObjective();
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

    bus.on('world:objective', (d) => {
      if (!d || (!d.label && !d.targetName)) {
        state.objective = null;
        state.hasWorldObjective = false;
      } else {
        state.objective = {
          label: d.label || '',
          targetName: d.targetName || '',
          distance: Number.isFinite(Number(d.distance)) ? Number(d.distance) : null,
          tone: d.tone || 'info',
          isPinned: Boolean(d.isPinned || d.pinned || d.customPin),
        };
        state.hasWorldObjective = true;
      }
      renderObjective();
    }),

    bus.on('gps:pin', (d) => {
      if (d && Number.isFinite(Number(d.x)) && Number.isFinite(Number(d.z))) {
        state.gpsPin = {
          id: d.id || 'custom_pin',
          name: d.name || 'Waypoint',
          x: Number(d.x),
          z: Number(d.z),
        };
      } else {
        state.gpsPin = null;
      }
      renderObjective();
    }),

    bus.on('stunt:drift', (d) => {
      if (!d) return;
      if (Number.isFinite(Number(d.charge ?? d.driftCharge))) {
        state.driftCharge = Number(d.charge ?? d.driftCharge);
      }
      if (d.tier !== undefined || d.driftTier !== undefined) {
        state.driftTier = d.tier ?? d.driftTier;
      }
      renderSpeedo();
    }),

    bus.on('stunt:trick', (d) => {
      if (!d) return;
      const baseTitle = String(d.title || 'STUNT!').trim();
      const distPart = Number.isFinite(Number(d.distance)) && Number(d.distance) >= 3
        ? `${Math.round(Number(d.distance))}m`
        : '';
      const airPart = Number.isFinite(Number(d.airTime)) && Number(d.airTime) >= 0.35
        ? `${Number(d.airTime).toFixed(1)}s air`
        : '';
      const ptsPart = Number.isFinite(Number(d.points)) && Number(d.points) > 0
        ? `+${Math.round(Number(d.points)).toLocaleString()} PTS`
        : '';
      const titleWithDist = distPart && !baseTitle.includes(`${Math.round(Number(d.distance))}m`)
        ? `${baseTitle} • ${distPart}`
        : baseTitle;
      const subParts = [d.subtitle, airPart, ptsPart].filter(Boolean);
      pushStuntCallout({
        title: titleWithDist,
        subtitle: subParts.join(' • '),
        tone: d.tone || 'gold',
      });
    }),

    bus.on('toy:pileup', (d) => {
      const count = Math.max(1, Math.round(Number(d?.count) || 1));
      pushStuntCallout({
        title: count > 1 ? `ROUNDABOUT PILEUP x${count}!` : 'ROUNDABOUT PILEUP!',
        subtitle: d?.subtitle || 'Davis Bike Chaos!',
        tone: 'orange',
      });
    }),

    bus.on('toy:boost', (d) => {
      const padName = String(d?.padName || 'TURBO BIKE LANE!').trim();
      pushStuntCallout({
        title: padName.endsWith('!') ? padName : `${padName}!`,
        subtitle: d?.subtitle || 'SPEED BOOST!',
        tone: 'cyan',
      });
    }),

    bus.on('toy:token', (d) => {
      const next = Number(d?.totalCollected ?? d?.total ?? d?.tokensCollected ?? d?.count);
      state.tokensCollected = Number.isFinite(next)
        ? Math.max(0, Math.round(next))
        : state.tokensCollected + 1;
      renderSpeedo({ popToken: true });
    }),

    bus.on('radio:state', (d) => {
      if (!d) return;
      state.radioPlaying = Boolean(d.enabled ?? d.playing ?? d.active ?? d.isPlaying);
      state.radioTrack = d.trackName || d.track || d.title || 'KDVS 90.3 FM';
      renderRadioBtn();
    }),

    bus.on('player:lights', (d) => {
      state.lightsOn = Boolean(d?.on);
      renderLightsBtn();
    }),

    bus.on('player:hp', (d) => {
      if (!d) return;
      const nextMax = Number.isFinite(Number(d.maxHp)) ? Number(d.maxHp) : state.maxHp;
      const nextHp = Number.isFinite(Number(d.hp)) ? Number(d.hp) : state.hp;
      const damaged = nextHp < state.hp;
      state.maxHp = nextMax;
      state.hp = nextHp;
      renderHp({ flashDamage: damaged });
    }),

    bus.on('scooter:aggro', (d) => {
      state.oppAggro = {
        active: Boolean(d?.active),
        count: Math.max(0, Math.round(Number(d?.count) || 0)),
      };
      renderOppAlert();
    }),
  ];

  renderWallet();
  renderRank();
  renderMode();
  renderHp();
  renderMuteBtn();
  renderRadioBtn();
  renderLightsBtn();
  renderOppAlert();
  renderSpeedo();
  renderObjective();

  return {
    setSplashVisible,
    /** @param {{ isBiking?: boolean, hasCargoEbike?: boolean, boostSeconds?: number, caffeineSeconds?: number, speed?: number, driftCharge?: number, driftTier?: number | string, tokensCollected?: number }} [mode] */
    updateMode({
      isBiking,
      hasCargoEbike,
      boostSeconds,
      caffeineSeconds,
      speed,
      driftCharge,
      driftTier,
      tokensCollected,
    } = {}) {
      let modeDirty = false;
      if (typeof isBiking === 'boolean' && isBiking !== state.isBiking) {
        state.isBiking = isBiking;
        modeDirty = true;
      }
      if (typeof hasCargoEbike === 'boolean' && hasCargoEbike !== state.hasCargoEbike) {
        state.hasCargoEbike = hasCargoEbike;
        modeDirty = true;
      }
      if (typeof boostSeconds === 'number' && Number.isFinite(boostSeconds)) {
        const nextBoost = Math.max(0, boostSeconds);
        if (Math.ceil(nextBoost) !== Math.ceil(state.worldBoostSeconds) || (nextBoost === 0) !== (state.worldBoostSeconds === 0)) {
          modeDirty = true;
        }
        state.worldBoostSeconds = nextBoost;
      }
      if (typeof caffeineSeconds === 'number' && Number.isFinite(caffeineSeconds)) {
        const nextCaf = Math.max(0, caffeineSeconds);
        if (Math.ceil(nextCaf) !== Math.ceil(state.worldCaffeineSeconds) || (nextCaf === 0) !== (state.worldCaffeineSeconds === 0)) {
          modeDirty = true;
        }
        state.worldCaffeineSeconds = nextCaf;
      }
      if (modeDirty) renderMode();

      if (typeof speed === 'number' && Number.isFinite(speed)) {
        state.speed = Math.max(0, speed);
      }
      if (typeof driftCharge === 'number' && Number.isFinite(driftCharge)) {
        state.driftCharge = driftCharge;
      }
      if (driftTier !== undefined && driftTier !== null) {
        state.driftTier = driftTier;
      }
      if (typeof tokensCollected === 'number' && Number.isFinite(tokensCollected)) {
        state.tokensCollected = Math.max(state.tokensCollected, Math.round(tokensCollected));
      }
      renderSpeedo();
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
      btnRadio.removeEventListener('click', onRadioClick);
      btnBell.removeEventListener('click', onBellClick);
      btnLights.removeEventListener('click', onLightsClick);
      clockTimeEl.removeEventListener('click', onClockClick);
      clockTimeEl.removeEventListener('keydown', onClockKeyDown);
      cmdFormEl.removeEventListener('submit', onCmdSubmit);
      cmdCloseBtn.removeEventListener('click', closeCmdBar);
      cmdPresetsEl.removeEventListener('click', onCmdPresetClick);
      cmdInputEl.removeEventListener('keydown', onCmdInputKeyDown);
      window.removeEventListener('keydown', onGlobalKeyDown);
      window.removeEventListener('pointerdown', onGlobalPointerDown);
      closeCmdBar();
      objectiveClearBtn.removeEventListener('click', onObjectiveClearClick);
      offerCtaEl.removeEventListener('click', onOfferClick);
      hudEl.remove();
      splashEl.remove();
    },
  };
}
