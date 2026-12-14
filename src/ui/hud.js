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
import {
  getSavedUsername,
  loadUsername,
  isAdminUsername,
  setUsername,
  normalizeUsername,
} from './profile.js';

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
const HUD_EXTRA_STYLE_ID = 'hud-compass-activity-styles';

function injectHudExtraStyles() {
  if (typeof document === 'undefined' || document.getElementById(HUD_EXTRA_STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = HUD_EXTRA_STYLE_ID;
  style.textContent = `
    .hud-objective-compass {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 18px;
      height: 18px;
      border-radius: 50%;
      background: rgba(90, 200, 250, 0.16);
      border: 1px solid rgba(90, 200, 250, 0.42);
      color: #7dd3fc;
      flex-shrink: 0;
      transition: transform 0.08s linear;
    }
    .hud-objective-compass.hidden {
      display: none;
    }
    .hud-objective-getaway {
      display: inline-flex;
      align-items: center;
      padding: 1px 6px;
      border-radius: 999px;
      background: rgba(255, 69, 58, 0.28);
      border: 1px solid rgba(255, 69, 58, 0.65);
      color: #fecaca;
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 0.04em;
      flex-shrink: 0;
    }
    .hud-activity {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      max-width: min(460px, 88vw);
      padding: 5px 12px;
      border-radius: 999px;
      background: rgba(13, 19, 33, 0.78);
      border: 1px solid rgba(255, 191, 0, 0.42);
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.4);
      font-size: 12px;
      font-weight: 600;
      color: #f8fafc;
      font-variant-numeric: tabular-nums;
    }
    .hud-activity.is-event {
      border-color: rgba(52, 199, 89, 0.5);
      background: rgba(10, 30, 20, 0.82);
    }
    .hud-activity-text {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .hud-activity-bonus {
      color: #6ee7b7;
      font-weight: 700;
    }
    .hud-activity-cancel {
      pointer-events: auto;
      border: 1px solid rgba(255, 255, 255, 0.24);
      background: rgba(255, 255, 255, 0.1);
      color: #f8fafc;
      border-radius: 999px;
      font-size: 10.5px;
      font-weight: 700;
      padding: 2px 7px;
      cursor: pointer;
      flex-shrink: 0;
      transition: background 0.14s ease, border-color 0.14s ease;
    }
    .hud-activity-cancel:hover {
      background: rgba(255, 69, 58, 0.35);
      border-color: rgba(255, 69, 58, 0.65);
    }
    .hud-bus-bar {
      pointer-events: auto;
      display: inline-flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 8px;
      max-width: min(640px, 94vw);
      padding: 6px 12px;
      border-radius: 16px;
      background: rgba(13, 19, 33, 0.86);
      border: 1px solid rgba(255, 191, 0, 0.48);
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      box-shadow: 0 12px 30px rgba(0, 0, 0, 0.45);
      font-size: 12px;
      font-weight: 600;
      color: #f8fafc;
    }
    .hud-bus-bar.hidden {
      display: none;
    }
    .hud-bus-line {
      padding: 2px 8px;
      border-radius: 999px;
      background: rgba(217, 4, 41, 0.85);
      border: 1px solid rgba(255, 255, 255, 0.25);
      color: #ffffff;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.04em;
      white-space: nowrap;
    }
    .hud-bus-stop {
      color: #fde68a;
      font-weight: 700;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 240px;
    }
    .hud-bus-btn {
      pointer-events: auto;
      border: 1px solid rgba(255, 255, 255, 0.24);
      background: rgba(255, 255, 255, 0.1);
      color: #f8fafc;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 700;
      padding: 4px 10px;
      cursor: pointer;
      white-space: nowrap;
      transition: background 0.14s ease, border-color 0.14s ease, transform 0.1s ease;
    }
    .hud-bus-btn:hover {
      background: rgba(255, 255, 255, 0.2);
    }
    .hud-bus-btn:active {
      transform: scale(0.97);
    }
    .hud-bus-btn--cord {
      background: rgba(245, 158, 11, 0.22);
      border-color: rgba(251, 191, 36, 0.55);
      color: #fef3c7;
    }
    .hud-bus-btn--cord.is-requested {
      background: rgba(34, 197, 94, 0.28);
      border-color: rgba(74, 222, 128, 0.72);
      color: #dcfce7;
    }
    .hud-bus-btn--exit {
      background: rgba(239, 68, 68, 0.24);
      border-color: rgba(248, 113, 113, 0.58);
      color: #fee2e2;
    }
    .hud-bus-btn--exit:hover {
      background: rgba(239, 68, 68, 0.42);
    }
    .splash-disclaimer {
      margin-top: 10px;
      font-size: 10.5px;
      line-height: 1.35;
      color: rgba(255, 255, 255, 0.5);
      text-align: center;
      max-width: 460px;
    }
    .splash-profile-row {
      margin-top: 14px;
      display: flex;
      align-items: center;
      gap: 8px;
      width: 100%;
      max-width: 390px;
      margin-left: auto;
      margin-right: auto;
    }
    .splash-username-input {
      flex: 1;
      min-width: 0;
      padding: 10px 13px;
      border-radius: 12px;
      border: 1px solid rgba(255, 255, 255, 0.2);
      background: rgba(8, 15, 30, 0.72);
      color: #fff;
      font-family: inherit;
      font-size: 13px;
      font-weight: 600;
      outline: none;
      transition: border-color 0.15s ease, box-shadow 0.15s ease;
    }
    .splash-username-input::placeholder {
      color: rgba(255, 255, 255, 0.45);
      font-weight: 400;
    }
    .splash-username-input:focus {
      border-color: rgba(255, 191, 0, 0.75);
      box-shadow: 0 0 0 2px rgba(255, 191, 0, 0.18);
    }
    .splash-role-badge {
      padding: 7px 11px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 700;
      white-space: nowrap;
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.16);
      color: rgba(255, 255, 255, 0.78);
    }
    .splash-role-badge.is-admin {
      background: rgba(255, 191, 0, 0.22);
      border-color: rgba(255, 191, 0, 0.6);
      color: #ffbf00;
    }
  `;
  document.head.appendChild(style);
}

/** @param {number} ms */
function formatSplitMs(ms) {
  const totalMs = Math.max(0, Math.round(Number(ms) || 0));
  const mins = Math.floor(totalMs / 60000);
  const secs = ((totalMs % 60000) / 1000).toFixed(1).padStart(4, '0');
  return `${String(mins).padStart(2, '0')}:${secs}`;
}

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

const TIME_SHORTHANDS = new Set(['day', 'noon', 'golden', 'sunset', 'dusk', 'night', '2am', 'heist', 'sync']);

const KNOWN_ADMIN_COMMANDS = new Set([
  'hitboxes', 'hitbox', 'colliders',
  'cash', 'money', 'bucks', 'give',
  'spins', 'freespins',
  'jackpot', 'pot',
  'unlockall', 'maxout',
  'bike', 'tools', 'lore',
  'xp', 'rank', 'missions', 'completemissions',
  'cooldowns', 'resetcooldowns',
  'heat', 'wanted', 'stars',
  'clearheat', 'noheat', 'bail',
  'tp', 'teleport', 'warp',
  'pos', 'coords', 'where',
  'speed', 'jump', 'superjump',
  'noclip', 'ghost',
  'god', 'godmode',
  'nitro', 'caffeine', 'coffee', 'methane', 'cowboost',
  'cow', 'cows', 'spawncow', 'herd', 'stampede', 'tipcow', 'tipcows', 'goldencow', 'moo', 'dairy', 'milk',
  'egghead', 'boss',
  'quality', 'perf', 'gfx',
  'waypoints', 'waypoint', 'arrow', 'guide',
  'bank', 'atm', 'reels', 'shorts',
]);

const ADMIN_HELP_ITEMS = Object.freeze([
  Object.freeze({ syntax: '/quality [low|med|high]', sample: '/quality low', desc: 'Switch Graphics Quality (Low, Balanced, High) for FPS boost' }),
  Object.freeze({ syntax: '/hitboxes', sample: '/hitboxes', desc: 'Toggle 3D building & landmark wireframe colliders' }),
  Object.freeze({ syntax: '/unlockall', sample: '/unlockall', desc: '+$50k, 50 spins, all bikes/tools/lore & Lv.7 Kingpin' }),
  Object.freeze({ syntax: '/cash [amt|set N]', sample: '/cash 25000', desc: 'Add AggieBucks (or /cash set 100000)' }),
  Object.freeze({ syntax: '/spins [n]', sample: '/spins 25', desc: 'Grant free Silo Speakeasy slot spins' }),
  Object.freeze({ syntax: '/heat <0-5>', sample: '/heat 5', desc: 'Set 0–5★ wanted level (/clearheat wipes cops)' }),
  Object.freeze({ syntax: '/tp <place|x z>', sample: '/tp shields', desc: 'mu, shields, silo, deathstar, cows, fence, gstreet, depot, sac' }),
  Object.freeze({ syntax: '/bike <type>', sample: '/bike cruiser', desc: 'Spawn rusty, fixie, bmx, cargo, or cruiser free' }),
  Object.freeze({ syntax: '/noclip & /god', sample: '/noclip', desc: 'Phase through walls or toggle bust/crash immunity' }),
  Object.freeze({ syntax: '/speed <0.25-5>', sample: '/speed 2', desc: 'Set speed multiplier (/speed reset for 1x)' }),
  Object.freeze({ syntax: '/jump <0.5-5>', sample: '/jump 2.5', desc: 'Super-jump onto roofs (/superjump toggles)' }),
  Object.freeze({ syntax: '/rank <1-7>', sample: '/rank 7', desc: 'Set notoriety rank (/xp 5000, /missions, /lore, /tools)' }),
  Object.freeze({ syntax: '/jackpot <amt>', sample: '/jackpot 100000', desc: 'Set Tercero Cow progressive jackpot & /cooldowns' }),
  Object.freeze({ syntax: '/nitro | /methane', sample: '/methane', desc: 'Trigger Turbo Nitro, /caffeine, or Tercero Cow /methane flame boost' }),
  Object.freeze({ syntax: '/tp cows | /moo', sample: '/tp cows', desc: 'Warp to Tercero Dairy Cows, /moo herd chorus, or /cows' }),
  Object.freeze({ syntax: '/egghead | /boss', sample: '/egghead', desc: 'Summon secret 2:00 AM Egghead Colossus boss (/tp egghead)' }),
  Object.freeze({ syntax: '/bank | /reels', sample: '/bank 5000', desc: 'Open UCU Aggie Bank (/atm pins nearest) or Aggie Reels' }),
  Object.freeze({ syntax: '/time <preset>', sample: '/time 2am', desc: 'day, golden, dusk, 2am, 14:30, or sync' }),
]);

/**
 * @param {number | string} rawTier
 * @param {number} charge
 */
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

/**
 * @param {string} raw
 * @returns {{ kind: 'help' } | { kind: 'time', payload: { hourFloat?: number, syncGlobal?: boolean } } | { kind: 'admin', payload: { cmd: string, args: string[], raw: string } } | { kind: 'error', message: string } | null}
 */
function parseConsoleCommand(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed || trimmed === '/') return null;
  const body = trimmed.replace(/^\//, '').trim();
  if (!body) return null;

  const parts = body.split(/\s+/);
  const cmd = parts[0].toLowerCase();
  const args = parts.slice(1);

  if (cmd === 'help' || cmd === '?' || cmd === 'commands' || cmd === 'cmds') {
    return { kind: 'help' };
  }

  if (cmd === 'time') {
    const parsedTime = parseTimeCommand(trimmed);
    if (!parsedTime) {
      return { kind: 'error', message: 'Usage: /time <day|golden|dusk|2am|14:30|sync>' };
    }
    return { kind: 'time', payload: parsedTime };
  }

  if (args.length === 0 && (TIME_SHORTHANDS.has(cmd) || /^(\d{1,2})(?::(\d{1,2}))?(am|pm)?$/i.test(cmd))) {
    const parsedShorthand = parseTimeCommand(`/time ${cmd}`);
    if (parsedShorthand) {
      return { kind: 'time', payload: parsedShorthand };
    }
  }

  if (KNOWN_ADMIN_COMMANDS.has(cmd)) {
    return { kind: 'admin', payload: { cmd, args, raw: trimmed } };
  }

  return { kind: 'error', message: `Unknown command "/${cmd}". Type /help to see all admin commands.` };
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
  injectHudExtraStyles();
  const mount = document.getElementById('ui-root') || document.body;

  const savedQuality = (() => {
    try {
      const domQ = typeof document !== 'undefined' ? document.documentElement?.dataset?.quality : null;
      if (domQ === 'low' || domQ === 'medium' || domQ === 'high') return domQ;
      const q = typeof localStorage !== 'undefined' ? localStorage.getItem('aggie_quality_tier') : null;
      return q === 'low' || q === 'high' ? q : 'medium';
    } catch {
      return 'medium';
    }
  })();

  const NAV_PREFS_KEY = 'davisSim.navHud.v1';
  const savedNavPrefs = (() => {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(NAV_PREFS_KEY) : null;
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          showWaypoints: typeof parsed?.showWaypoints === 'boolean' ? parsed.showWaypoints : true,
          showArrow: typeof parsed?.showArrow === 'boolean' ? parsed.showArrow : true,
        };
      }
    } catch {
      // Ignore storage errors
    }
    return { showWaypoints: true, showArrow: true };
  })();

  const initialUsername = loadUsername();
  const initialIsAdmin = isAdminUsername(initialUsername);

  const state = {
    aggieBucks: 0,
    freeSpins: 0,
    unbankedLoot: 0,
    isBiking: false,
    hasCargoEbike: false,
    qualityTier: /** @type {'low' | 'medium' | 'high'} */ (savedQuality),
    busNitroSeconds: 0,
    worldNitroSeconds: 0,
    busMethaneSeconds: 0,
    worldMethaneSeconds: 0,
    busCaffeineSeconds: 0,
    worldCaffeineSeconds: 0,
    rank: { rank: 0, name: 'Freshman', xp: 0, nextXp: 500, lootMultiplier: 1 },
    peersCount: 1,
    stars: 0,
    chaserType: 'NONE',
    activeTargetId: null,
    interactKeyGlyph: 'E',
    speed: 0,
    driftCharge: 0,
    driftTier: /** @type {number | string} */ (0),
    tokensCollected: 0,
    cowsTipped: 0,
    cowCombo: 0,
    lastCowTipMs: 0,
    splashOpen: true,
    gpsPin: /** @type {{ id: string, name: string, x: number, z: number, tone: string, autoGetaway: boolean } | null} */ (null),
    objective: /** @type {{ label: string, targetName: string, distance: number | null, x: number | null, z: number | null, autoGetaway: boolean, tone: string, isPinned: boolean, pinned?: boolean, customPin?: boolean } | null} */ (null),
    hasWorldObjective: false,
    playerPos: { x: 0, z: 0 },
    cameraYaw: 0,
    activeSprint: /** @type {Record<string, any> | null} */ (null),
    activeEvent: /** @type {Record<string, any> | null} */ (null),
    radioPlaying: false,
    radioTrack: 'KDVS 90.3 FM',
    radioLive: false,
    radioStatus: 'off',
    lightsOn: false,
    showWaypoints: savedNavPrefs.showWaypoints,
    showArrow: savedNavPrefs.showArrow,
    username: initialUsername,
    isAdmin: initialIsAdmin,
    cmdBarOpen: false,
  };

  // ---------- Build Splash Screen ----------

  const splashEl = document.createElement('div');
  splashEl.id = 'hud-splash';
  splashEl.className = 'splash-overlay';
  splashEl.innerHTML = `
    <div class="splash-card">
      <div class="splash-eyebrow">🐄 UC Davis • Open World Sandbox</div>
      <h1 class="splash-title">${escapeHtml(GAME_TITLE)}</h1>
      <p class="splash-tagline">
        Tercero Dairy Cows • Bike Drifts &amp; Stunts • 2 AM G St. Heists • Silo Speakeasy Slots
      </p>
      <div class="splash-highlights" aria-hidden="true">
        <span class="splash-pill">🐄 Tip Cows &amp; Methane Boost</span>
        <span class="splash-pill">🚲 Roundabout Pileups</span>
        <span class="splash-pill">🌶️ 30s Register Heists</span>
        <span class="splash-pill">🎰 P2P Cow Jackpot</span>
      </div>
      <div class="splash-controls">
        <span class="splash-badge"><kbd>WASD</kbd> Move</span>
        <span class="splash-badge"><kbd>Space</kbd> Hop</span>
        <span class="splash-badge"><kbd>F/C/V/X</kbd> Tricks &amp; Manual</span>
        <span class="splash-badge"><kbd>Shift</kbd> Drift</span>
        <span class="splash-badge"><kbd>B</kbd> Bike</span>
        <span class="splash-badge"><kbd>E</kbd> Interact / Tip Cow</span>
        <span class="splash-badge"><kbd>H</kbd> Bell</span>
        <span class="splash-badge"><kbd>L</kbd> Lights</span>
        <span class="splash-badge"><kbd>G</kbd> Moo</span>
        <span class="splash-badge"><kbd>Q</kbd> Spray</span>
        <span class="splash-badge"><kbd>R</kbd> KDVS</span>
        <span class="splash-badge"><kbd>N</kbd> Phone</span>
        <span class="splash-badge"><kbd>M</kbd> Map</span>
        <span class="splash-badge"><kbd>T</kbd> 2 AM</span>
        <span class="splash-badge"><kbd>🎮</kbd> Xbox / PS / Switch &amp; 📱 Touch</span>
      </div>
      <div class="splash-profile-row">
        <input type="text" id="hud-username-input" class="splash-username-input" maxlength="22" placeholder="Choose your username (optional)…" value="${escapeHtml(getSavedUsername())}" autocomplete="off" spellcheck="false" aria-label="Player username" />
        <span class="splash-role-badge${initialIsAdmin ? ' is-admin' : ''}" id="hud-splash-role">${initialIsAdmin ? '👑 Admin' : '🎓 Aggie'}</span>
      </div>
      <button type="button" id="hud-play-btn" class="glass-btn glass-btn--gold splash-cta">
        Play ${escapeHtml(GAME_TITLE)}
      </button>
      <div class="splash-disclaimer">
        Unofficial fan-made UC Davis parody sandbox — not affiliated with UC Davis, Unitrans, KDVS, or UCU.
      </div>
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
        <div class="hud-chip hud-chip--nitro hidden" id="hud-nitro">
          <span>⚡ Nitro</span>
          <span id="hud-nitro-time">0:00</span>
        </div>
        <div class="hud-chip hud-chip--methane hidden" id="hud-methane">
          <span>🐄🔥 Methane</span>
          <span id="hud-methane-time">0:00</span>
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
        <span class="hud-clock-time" id="hud-clock-time" role="button" tabindex="0" title="Click or press / for Admin & Time Console">${formatClock(CLOCK_CONFIG.startingHour)}</span>
        <span class="hud-robbery-badge hidden" id="hud-robbery-badge">2:00 AM HEIST WINDOW</span>
        <button type="button" class="hud-2am-btn" id="hud-2am-btn" title="Jump straight to 2:00 AM G Street heist window">
          2 AM (T)
        </button>
        <button type="button" class="hud-quality-btn" id="hud-quality-btn" title="Cycle Graphics Quality (Low / Balanced / High)">
          ⚡ Balanced
        </button>
        <button type="button" class="hud-admin-btn${initialIsAdmin ? '' : ' hidden'}" id="hud-admin-btn" title="Open Admin & Dev Console (/ or \`)">
          &gt;_ Admin (/)
        </button>
      </div>

      <div class="hud-cmdbar hidden" id="hud-cmdbar" role="dialog" aria-label="Admin and time command console">
        <form class="hud-cmdbar-form" id="hud-cmdbar-form" autocomplete="off">
          <span class="hud-cmdbar-prefix">&gt;_</span>
          <input
            type="text"
            id="hud-cmdbar-input"
            class="hud-cmdbar-input"
            placeholder="Type /help, /hitboxes, /cash 50000, /unlockall, /tp silo, /heat 5, /noclip, /god…"
            spellcheck="false"
          />
          <button type="submit" class="hud-cmdbar-go" title="Execute command">Run</button>
          <button type="button" class="hud-cmdbar-close" id="hud-cmdbar-close" aria-label="Close command bar">✕</button>
        </form>
        <div class="hud-cmdbar-presets" id="hud-cmdbar-presets">
          <button type="button" class="hud-cmd-pill" data-cmd-hour="12">☀️ Day</button>
          <button type="button" class="hud-cmd-pill" data-cmd-hour="17.5">🌇 Golden</button>
          <button type="button" class="hud-cmd-pill" data-cmd-hour="20">🌆 Dusk</button>
          <button type="button" class="hud-cmd-pill" data-cmd-hour="1.92">🌙 2 AM</button>
          <button type="button" class="hud-cmd-pill hud-cmd-pill--sync" data-cmd-sync="1">🌐 Sync</button>
          <button type="button" class="hud-cmd-pill hud-cmd-pill--admin" data-admin-cmd="/tp cows">🐄 Cows</button>
          <button type="button" class="hud-cmd-pill hud-cmd-pill--admin" data-admin-cmd="/egghead">👁️ 2AM Boss</button>
          <button type="button" class="hud-cmd-pill hud-cmd-pill--admin" data-admin-cmd="/methane">🐄🔥 Methane</button>
          <button type="button" class="hud-cmd-pill hud-cmd-pill--admin" data-admin-cmd="/moo">🔊 Moo!</button>
          <button type="button" class="hud-cmd-pill hud-cmd-pill--admin" data-admin-cmd="/hitboxes">📦 Hitboxes</button>
          <button type="button" class="hud-cmd-pill hud-cmd-pill--admin" data-admin-cmd="/quality">⚡ Quality</button>
          <button type="button" class="hud-cmd-pill hud-cmd-pill--admin" data-admin-cmd="/cash 10000">💰 +$10k</button>
          <button type="button" class="hud-cmd-pill hud-cmd-pill--admin" data-admin-cmd="/unlockall">👑 Unlock All</button>
          <button type="button" class="hud-cmd-pill hud-cmd-pill--admin" data-admin-cmd="/clearheat">⭐ 0★ Clear</button>
          <button type="button" class="hud-cmd-pill hud-cmd-pill--admin" data-admin-cmd="/heat 5">🚓 5★ Chase</button>
          <button type="button" class="hud-cmd-pill hud-cmd-pill--admin" data-admin-cmd="/speed 2">⚡ Speed 2x</button>
          <button type="button" class="hud-cmd-pill hud-cmd-pill--admin" data-admin-cmd="/noclip">👻 Noclip</button>
          <button type="button" class="hud-cmd-pill hud-cmd-pill--admin" data-admin-cmd="/god">🛡️ God</button>
          <button type="button" class="hud-cmd-pill hud-cmd-pill--help" data-cmd-help="1">❓ Help</button>
        </div>
        <div class="hud-cmdbar-help hidden" id="hud-cmdbar-help">
          <div class="hud-cmdbar-help-header">Admin &amp; World Commands — click any row to load into prompt:</div>
          <div class="hud-cmdbar-help-grid">
            ${ADMIN_HELP_ITEMS.map((item) => `
              <button type="button" class="hud-cmdbar-help-item" data-help-sample="${escapeHtml(item.sample)}">
                <code>${escapeHtml(item.syntax)}</code>
                <span>${escapeHtml(item.desc)}</span>
              </button>
            `).join('')}
          </div>
        </div>
      </div>

      <div class="hud-objective hidden" id="hud-objective">
        <span class="hud-objective-icon" id="hud-objective-icon">🎯</span>
        <span class="hud-objective-compass hidden" id="hud-objective-compass" aria-hidden="true">
          <svg viewBox="0 0 16 16" width="12" height="12" focusable="false">
            <path d="M8 1.5L13 13.5L8 10.6L3 13.5Z" fill="currentColor"></path>
          </svg>
        </span>
        <span class="hud-objective-text" id="hud-objective-text"></span>
        <button type="button" class="hud-objective-clear hidden" id="hud-objective-clear" title="Clear GPS Pin" aria-label="Clear GPS Pin">✕</button>
        <button type="button" class="hud-objective-clear" id="hud-objective-hide" title="Hide Waypoints (Y)" aria-label="Hide Waypoints">👁️</button>
      </div>

      <div class="hud-activity hidden" id="hud-activity" aria-live="polite">
        <span class="hud-activity-text" id="hud-activity-text"></span>
        <button type="button" class="hud-activity-cancel" id="hud-activity-cancel" title="Cancel active run">✕ Cancel</button>
      </div>

      <div class="hud-bus-bar hidden" id="hud-bus-bar" aria-live="polite">
        <span class="hud-bus-line" id="hud-bus-line">🚌 UNITRANS</span>
        <span class="hud-bus-stop" id="hud-bus-stop">Next Stop: Memorial Union</span>
        <button type="button" class="hud-bus-btn hud-bus-btn--cord" id="hud-bus-request-btn">🔔 Pull Cord: Next Stop (E)</button>
        <button type="button" class="hud-bus-btn hud-bus-btn--exit" id="hud-bus-exit-btn">🚪 Stop at Bus Stop Now</button>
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

      <div class="hud-boss-bar hidden" id="hud-boss-bar" aria-live="polite">
        <div class="hud-boss-head">
          <span class="hud-boss-name" id="hud-boss-name">👁️ ARNESON'S MIDNIGHT EGGHEAD</span>
          <span class="hud-boss-state hidden" id="hud-boss-state">⚡ DIZZY — 2× TRICK DMG!</span>
          <span class="hud-boss-hp-text" id="hud-boss-hp-text">100 / 100 HP</span>
        </div>
        <div class="hud-boss-track">
          <div class="hud-boss-fill" id="hud-boss-fill" style="width:100%"></div>
        </div>
        <div class="hud-boss-sub" id="hud-boss-sub">Land Bike Tricks (F/C/V/X) • Grab Golden Orbs • Bell (H) / Spray (Q)</div>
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

    <div class="hud-combo-meter hidden" id="hud-combo-meter" aria-live="polite">
      <div class="hud-combo-top">
        <span class="hud-combo-mult" id="hud-combo-mult">×1</span>
        <span class="hud-combo-score" id="hud-combo-score">0 PTS</span>
        <span class="hud-combo-grade hidden" id="hud-combo-grade">PERFECT!</span>
      </div>
      <div class="hud-combo-chain" id="hud-combo-chain">FREESTYLE LINE</div>
      <div class="hud-combo-track">
        <div class="hud-combo-fill" id="hud-combo-fill" style="width:100%"></div>
      </div>
    </div>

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
        <div class="hud-speedo-badges">
          <div class="hud-cow-badge" id="hud-cow-badge" title="Tercero Cows Tipped">
            <span>🐄</span><span id="hud-cow-count">x0</span>
          </div>
          <div class="hud-token-badge" id="hud-token-badge" title="Golden Campus Tokens">
            <span>🪙</span><span id="hud-token-count">x0</span>
          </div>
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
      <button type="button" class="glass-btn hud-action-btn" id="hud-btn-moo" title="Moo & Send Cow Emote to Lobby (G)">
        🐄 Moo <span class="key-hint">(G)</span>
      </button>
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
      <button type="button" class="glass-btn hud-action-btn" id="hud-btn-nav" title="Cycle Waypoints & Overhead Arrow (Y)">
        🧭 Guide <span class="key-hint">(Y)</span>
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
  const usernameInputEl = /** @type {HTMLInputElement} */ (splashEl.querySelector('#hud-username-input'));
  const splashRoleEl = /** @type {HTMLElement} */ (splashEl.querySelector('#hud-splash-role'));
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
  const methaneEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-methane'));
  const methaneTimeEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-methane-time'));
  const caffeineEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-caffeine'));
  const caffeineTimeEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-caffeine-time'));
  const peersLabelEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-peers-label'));

  const clockTimeEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-clock-time'));
  const robberyBadgeEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-robbery-badge'));
  const jump2amBtn = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-2am-btn'));
  const qualityBtn = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-quality-btn'));
  const adminBtn = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-admin-btn'));
  const cmdBarEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-cmdbar'));
  const cmdFormEl = /** @type {HTMLFormElement} */ (hudEl.querySelector('#hud-cmdbar-form'));
  const cmdInputEl = /** @type {HTMLInputElement} */ (hudEl.querySelector('#hud-cmdbar-input'));
  const cmdCloseBtn = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-cmdbar-close'));
  const cmdPresetsEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-cmdbar-presets'));
  const cmdHelpEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-cmdbar-help'));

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
  const btnNav = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-btn-nav'));
  const btnMute = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-btn-mute'));
  const btnRadio = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-btn-radio'));
  const btnBell = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-btn-bell'));
  const btnLights = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-btn-lights'));
  const btnMoo = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-btn-moo'));

  const speedlinesEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-speedlines'));
  const objectiveEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-objective'));
  const objectiveIconEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-objective-icon'));
  const objectiveCompassEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-objective-compass'));
  const objectiveTextEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-objective-text'));
  const objectiveClearBtn = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-objective-clear'));
  const objectiveHideBtn = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-objective-hide'));
  const activityEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-activity'));
  const activityTextEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-activity-text'));
  const activityCancelBtn = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-activity-cancel'));
  const busBarEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-bus-bar'));
  const busLineEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-bus-line'));
  const busStopEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-bus-stop'));
  const busRequestBtn = /** @type {HTMLButtonElement} */ (hudEl.querySelector('#hud-bus-request-btn'));
  const busExitBtn = /** @type {HTMLButtonElement} */ (hudEl.querySelector('#hud-bus-exit-btn'));
  const stuntFeedEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-stunt-feed'));
  const comboMeterEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-combo-meter'));
  const comboMultEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-combo-mult'));
  const comboScoreEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-combo-score'));
  const comboGradeEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-combo-grade'));
  const comboChainEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-combo-chain'));
  const comboFillEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-combo-fill'));
  const bossBarEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-boss-bar'));
  const bossNameEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-boss-name'));
  const bossStateEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-boss-state'));
  const bossHpTextEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-boss-hp-text'));
  const bossFillEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-boss-fill'));
  const bossSubEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-boss-sub'));
  const speedoEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-speedo'));
  const speedoMphEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-speedo-mph'));
  const cowBadgeEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-cow-badge'));
  const cowCountEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-cow-count'));
  const tokenBadgeEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-token-badge'));
  const tokenCountEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-token-count'));
  const driftLabelEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-drift-label'));
  const driftFillEl = /** @type {HTMLElement} */ (hudEl.querySelector('#hud-drift-fill'));

  // ---------- Render Helpers ----------

  /** @type {number | null} */
  let moneyPopTimer = null;
  /** @type {number | null} */
  let tokenPopTimer = null;
  /** @type {number | null} */
  let cowPopTimer = null;
  /** @type {number | null} */
  let bellRingTimer = null;
  /** @type {number | null} */
  let mooBtnTimer = null;
  let lastRenderedMph = -1;
  let lastIsBoost = false;
  let lastSpeedlineOp = -1;
  let lastDriftPct = -1;
  let lastDriftTier = -1;
  let lastRenderedTokens = -1;
  let lastRenderedCows = -1;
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
    const nitroSecs = Math.max(state.busNitroSeconds, state.worldNitroSeconds);
    const methaneSecs = Math.max(state.busMethaneSeconds, state.worldMethaneSeconds);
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

    if (methaneSecs > 0) {
      methaneTimeEl.textContent = formatTimer(methaneSecs);
      methaneEl.classList.remove('hidden');
    } else {
      methaneEl.classList.add('hidden');
    }

    if (caffeineSecs > 0) {
      caffeineTimeEl.textContent = formatTimer(caffeineSecs);
      caffeineEl.classList.remove('hidden');
    } else {
      caffeineEl.classList.add('hidden');
    }
  }

  function renderMuteBtn() {
    const muted = Boolean(audio?.isMuted?.());
    btnMute.textContent = muted ? 'Muted' : 'Sound';
    btnMute.classList.toggle('is-muted', muted);
  }

  function renderRadioBtn() {
    const on = Boolean(state.radioPlaying);
    const track = state.radioTrack || 'KDVS 90.3 FM';
    btnRadio.classList.toggle('is-radio-on', on);
    if (on && state.radioLive) {
      btnRadio.textContent = state.radioStatus === 'connecting' ? '📻 Tuning…' : '📻 90.3 LIVE';
      btnRadio.title = `KDVS 90.3 FM Live Broadcast (https://kdvs.org/) — ${track} (Click to stop)`;
    } else {
      btnRadio.textContent = on ? '📻 KDVS' : '📻 Radio';
      btnRadio.title = on
        ? `KDVS 90.3 FM — ${track} (Click to stop)`
        : 'Toggle KDVS 90.3 FM Radio (R)';
    }
  }

  function renderLightsBtn() {
    const on = Boolean(state.lightsOn);
    btnLights.classList.toggle('is-lights-on', on);
    btnLights.title = on ? 'Bike Headlights ON (L)' : 'Toggle Bike Headlights (L)';
  }

  function renderQualityBtn() {
    const t = state.qualityTier;
    qualityBtn.dataset.tier = t;
    qualityBtn.textContent = t === 'low' ? '⚡ Low' : t === 'high' ? '⚡ High' : '⚡ Balanced';
  }

  /** @type {string[]} */
  const cmdHistory = [];
  let cmdHistoryIdx = -1;

  function toggleCmdHelp(forceOpen) {
    const next = typeof forceOpen === 'boolean' ? forceOpen : cmdHelpEl.classList.contains('hidden');
    cmdHelpEl.classList.toggle('hidden', !next);
  }

  function recordCommandHistory(rawText) {
    const clean = String(rawText || '').trim();
    if (!clean) return;
    if (cmdHistory[cmdHistory.length - 1] !== clean) {
      cmdHistory.push(clean);
      if (cmdHistory.length > 25) cmdHistory.shift();
    }
    cmdHistoryIdx = cmdHistory.length;
  }

  function openCmdBar(initialValue = '') {
    if (state.cmdBarOpen) {
      cmdInputEl.focus();
      return;
    }
    state.cmdBarOpen = true;
    cmdHistoryIdx = cmdHistory.length;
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
    cmdHelpEl.classList.add('hidden');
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

  /** @param {string} rawText */
  function runConsoleInput(rawText) {
    if (!state.isAdmin) {
      closeCmdBar();
      pushToast('🔒 Admin commands are restricted to authorized usernames.', 'bad');
      return;
    }
    const parsed = parseConsoleCommand(rawText);
    if (!parsed) {
      toggleCmdHelp(true);
      cmdInputEl.focus();
      return;
    }
    if (parsed.kind === 'error') {
      pushToast(parsed.message, 'bad');
      cmdInputEl.select();
      return;
    }
    recordCommandHistory(rawText);
    if (parsed.kind === 'help') {
      audio?.unlock?.();
      audio?.play?.('click');
      toggleCmdHelp(true);
      cmdInputEl.value = '/';
      cmdInputEl.focus();
      return;
    }
    if (parsed.kind === 'time') {
      executeTimeCommand(parsed.payload);
      return;
    }
    audio?.unlock?.();
    if (parsed.payload.cmd === 'moo') {
      audio?.play?.('cowStampede');
      bus.emit('emote:send', { emoji: '🐄' });
      pushStuntCallout({
        title: '🐄 TERCERO DAIRY CHORUS!',
        subtitle: 'MOOOOO across UC Davis!',
        tone: 'cow',
      });
    } else {
      audio?.play?.('click');
    }
    bus.emit('admin:command', parsed.payload);
    closeCmdBar();
  }

  function renderCowBadge({ popCow = false } = {}) {
    const cows = Math.max(0, Math.round(Number(state.cowsTipped) || 0));
    if (cows !== lastRenderedCows) {
      const increased = lastRenderedCows >= 0 && cows > lastRenderedCows;
      lastRenderedCows = cows;
      cowCountEl.textContent = `x${cows}`;
      cowBadgeEl.classList.toggle('has-cows', cows > 0);
      if (popCow || increased) {
        cowBadgeEl.classList.add('pop');
        if (cowPopTimer) window.clearTimeout(cowPopTimer);
        cowPopTimer = trackTimer(window.setTimeout(() => {
          activeTimers.delete(cowPopTimer);
          cowBadgeEl.classList.remove('pop');
        }, 280));
      }
    }
  }

  function renderSpeedo({ popToken = false } = {}) {
    const speed = Math.max(0, Number(state.speed) || 0);
    const mph = Math.round(speed * 2.237);
    if (mph !== lastRenderedMph) {
      lastRenderedMph = mph;
      speedoMphEl.textContent = String(mph);
    }

    const nitroSecs = Math.max(state.busNitroSeconds, state.worldNitroSeconds);
    const methaneSecs = Math.max(state.busMethaneSeconds, state.worldMethaneSeconds);
    const isBoost = speed >= 30 || nitroSecs > 0 || methaneSecs > 0;
    if (isBoost !== lastIsBoost) {
      lastIsBoost = isBoost;
      speedoEl.classList.toggle('is-boost', isBoost);
    }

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
    const tokensIncreased = lastRenderedTokens >= 0 && tokens > lastRenderedTokens;
    if (tokens !== lastRenderedTokens) {
      lastRenderedTokens = tokens;
      tokenCountEl.textContent = `x${tokens}`;
      tokenBadgeEl.classList.toggle('has-tokens', tokens > 0);
    }
    if (popToken || tokensIncreased) {
      tokenBadgeEl.classList.add('pop');
      if (tokenPopTimer) window.clearTimeout(tokenPopTimer);
      tokenPopTimer = trackTimer(window.setTimeout(() => {
        activeTimers.delete(tokenPopTimer);
        tokenBadgeEl.classList.remove('pop');
      }, 260));
    }
  }

  function renderNavBtn() {
    if (!btnNav) return;
    if (state.showWaypoints && state.showArrow) {
      btnNav.innerHTML = '🧭 Guide <span class="key-hint">(Y)</span>';
      btnNav.classList.add('is-active');
    } else if (state.showWaypoints) {
      btnNav.innerHTML = '📍 No Arrow <span class="key-hint">(Y)</span>';
      btnNav.classList.remove('is-active');
    } else if (state.showArrow) {
      btnNav.innerHTML = '⬆️ Arrow Only <span class="key-hint">(Y)</span>';
      btnNav.classList.remove('is-active');
    } else {
      btnNav.innerHTML = '🚫 Guide Off <span class="key-hint">(Y)</span>';
      btnNav.classList.remove('is-active');
    }
  }

  /**
   * @param {{ showWaypoints?: boolean, showArrow?: boolean }} patch
   * @param {{ notify?: boolean }} [opts]
   */
  function setNavPrefs(patch, { notify = true } = {}) {
    if (typeof patch?.showWaypoints === 'boolean') state.showWaypoints = patch.showWaypoints;
    if (typeof patch?.showArrow === 'boolean') state.showArrow = patch.showArrow;
    try {
      localStorage?.setItem(NAV_PREFS_KEY, JSON.stringify({
        showWaypoints: state.showWaypoints,
        showArrow: state.showArrow,
      }));
    } catch { /* ignore storage errors */ }
    renderNavBtn();
    renderObjective();
    bus.emit('ui:navPrefs', { showWaypoints: state.showWaypoints, showArrow: state.showArrow });
    if (notify) {
      const wpLabel = state.showWaypoints ? 'Waypoints ON' : 'Waypoints OFF';
      const arLabel = state.showArrow ? 'Arrow ON' : 'Arrow OFF';
      pushToast(`🧭 ${wpLabel} • ${arLabel}`, 'info');
    }
    return { showWaypoints: state.showWaypoints, showArrow: state.showArrow };
  }

  function cycleNavPrefs() {
    if (state.showWaypoints && state.showArrow) {
      return setNavPrefs({ showWaypoints: true, showArrow: false });
    }
    if (state.showWaypoints || state.showArrow) {
      return setNavPrefs({ showWaypoints: false, showArrow: false });
    }
    return setNavPrefs({ showWaypoints: true, showArrow: true });
  }

  function renderObjective() {
    if (!state.showWaypoints) {
      objectiveEl.classList.add('hidden');
      return;
    }
    const pin = state.gpsPin;
    let obj = state.objective;

    if (pin) {
      obj = {
        label: pin.autoGetaway ? 'Escape Getaway' : 'GPS Pin',
        targetName: pin.name || 'Waypoint',
        distance: null,
        x: pin.x,
        z: pin.z,
        autoGetaway: pin.autoGetaway,
        tone: pin.tone || 'cyan',
        isPinned: true,
      };
    }

    if (!obj || (!obj.label && !obj.targetName)) {
      objectiveEl.classList.add('hidden');
      return;
    }

    const tx = pin && Number.isFinite(pin.x) ? pin.x : (Number.isFinite(obj.x) ? obj.x : null);
    const tz = pin && Number.isFinite(pin.z) ? pin.z : (Number.isFinite(obj.z) ? obj.z : null);
    const px = state.playerPos.x;
    const pz = state.playerPos.z;
    const hasCoords = tx !== null && tz !== null && Number.isFinite(tx) && Number.isFinite(tz);
    const liveDist = hasCoords
      ? Math.hypot(tx - px, tz - pz)
      : (Number.isFinite(Number(obj.distance)) ? Number(obj.distance) : null);

    const isPinned = Boolean(pin || obj.isPinned || obj.pinned || obj.customPin);
    const isAutoGetaway = Boolean(pin?.autoGetaway || obj.autoGetaway);
    const toneRaw = String(pin?.tone || obj.tone || (isPinned ? 'cyan' : 'info')).toLowerCase();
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

    if (state.showArrow && hasCoords) {
      const dx = tx - px;
      const dz = tz - pz;
      const yaw = Number.isFinite(state.cameraYaw) ? state.cameraYaw : 0;
      const fwdDot = -dx * Math.sin(yaw) - dz * Math.cos(yaw);
      const rightDot = dx * Math.cos(yaw) - dz * Math.sin(yaw);
      const relClockRad = Math.atan2(rightDot, fwdDot);
      const deg = Math.hypot(dx, dz) < 0.01 ? 0 : Math.round((relClockRad * 180) / Math.PI);
      objectiveCompassEl.classList.remove('hidden');
      objectiveCompassEl.style.transform = `rotate(${deg}deg)`;
    } else {
      objectiveCompassEl.classList.add('hidden');
    }

    const label = String(obj.label || '').trim();
    const targetName = String(obj.targetName || '').trim();
    const parts = [];
    if (isAutoGetaway) {
      parts.push('<span class="hud-objective-getaway">🚨 GETAWAY</span>');
    }
    if (!isAutoGetaway && label && targetName && !label.toLowerCase().includes(targetName.toLowerCase())) {
      parts.push(`<span>${escapeHtml(label)}</span>`);
      parts.push(`<span class="hud-objective-sep">•</span>`);
      parts.push(`<strong>${escapeHtml(targetName)}</strong>`);
    } else if (targetName) {
      if (isAutoGetaway) parts.push('<span class="hud-objective-sep">•</span>');
      parts.push(`<strong>${escapeHtml(targetName)}</strong>`);
    } else if (label) {
      parts.push(`<strong>${escapeHtml(label)}</strong>`);
    }
    if (liveDist !== null && Number.isFinite(liveDist)) {
      parts.push(`<span class="hud-objective-sep">•</span>`);
      parts.push(`<span class="hud-objective-dist">${Math.max(0, Math.round(liveDist))}m</span>`);
    }

    objectiveTextEl.innerHTML = parts.join('');
    objectiveClearBtn.classList.toggle('hidden', !isPinned);
  }

  function renderActivity() {
    const sprint = state.activeSprint;
    const evt = state.activeEvent;

    if (sprint?.active) {
      const elapsedMs = Number(sprint.elapsedMs ?? (Number(sprint.elapsedSeconds) * 1000)) || 0;
      const cpIdx = Math.max(0, Math.round(Number(sprint.checkpointIndex ?? sprint.cpIndex ?? sprint.checkpoint ?? 0)));
      const cpTotal = Math.max(0, Math.round(Number(sprint.cpCount ?? sprint.checkpointCount ?? sprint.checkpointsTotal ?? sprint.totalCheckpoints ?? 0)));
      const bonusSec = Number(sprint.stuntBonusSeconds ?? sprint.bonusSeconds ?? (Number(sprint.stuntBonusMs) / 1000)) || 0;
      const parts = [
        `🏁 ${escapeHtml(sprint.courseName || sprint.name || 'Bike Sprint')}`,
        `<strong>${formatSplitMs(elapsedMs)}</strong>`,
      ];
      if (cpTotal > 0) parts.push(`CP ${Math.min(cpTotal, cpIdx + 1)}/${cpTotal}`);
      if (bonusSec > 0) parts.push(`<span class="hud-activity-bonus">-${bonusSec.toFixed(1)}s Stunt Bonus</span>`);
      activityTextEl.innerHTML = parts.join(' • ');
      activityEl.className = 'hud-activity';
      activityCancelBtn.textContent = '✕ Cancel';
      return;
    }

    if (evt?.active) {
      const kind = String(evt.kind || '').toUpperCase();
      const isCow = kind.includes('COW') || kind.includes('STAMPEDE');
      const icon = isCow ? '🐄' : '🐕';
      const title = String(evt.title || evt.name || (isCow ? 'Cow Stampede' : 'Dachshund Dash'));
      const rawSecs = evt.timeLeftS ?? evt.secondsLeft ?? evt.timeLeft
        ?? (Number.isFinite(Number(evt.timeLeftMs)) ? Number(evt.timeLeftMs) / 1000 : 0);
      const secs = Math.max(0, Math.ceil(Number(rawSecs) || 0));
      const score = Math.max(0, Math.round(Number(evt.collected ?? evt.score ?? 0)));
      const rawGoal = evt.goal ?? evt.totalOrbs ?? evt.targetCount;
      const goal = Number.isFinite(Number(rawGoal)) && Number(rawGoal) > 0 ? Math.round(Number(rawGoal)) : null;
      const scoreStr = goal ? `${score}/${goal}` : `${score}`;
      activityTextEl.innerHTML = `${icon} <strong>${escapeHtml(title)}</strong> • ${secs}s • Score: <strong>${scoreStr}</strong>`;
      activityEl.className = 'hud-activity is-event';
      activityCancelBtn.textContent = '✕ End';
      return;
    }

    activityEl.className = 'hud-activity hidden';
  }

  /** @param {{ title?: string, subtitle?: string, tone?: string }} [opts] */
  function pushStuntCallout({ title, subtitle = '', tone = 'gold' } = {}) {
    if (!title) return;
    const item = document.createElement('div');
    const toneClass = tone === 'cyan' || tone === 'orange' || tone === 'cow' ? ` hud-stunt--${tone}` : '';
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
      <div class="hud-achievement-banner" title="Click to open Awards & Progress in AggiePhone">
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

  function onAchievementBannerClick() {
    bus.emit('phone:open', { tab: 'achievements' });
  }
  achievementWrapEl.addEventListener('click', onAchievementBannerClick);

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
    state.splashOpen = Boolean(visible);
    splashEl.classList.toggle('is-hidden', !state.splashOpen);
  }

  function applySplashUsername() {
    const raw = normalizeUsername(usernameInputEl?.value || '');
    if (raw) {
      const res = setUsername(raw, { bus });
      state.username = res.username;
      state.isAdmin = res.isAdmin;
    } else {
      bus.emit('profile:update', { username: state.username, isAdmin: state.isAdmin });
    }
    adminBtn.classList.toggle('hidden', !state.isAdmin);
    if (!state.isAdmin) closeCmdBar();
  }

  const onSplashUsernameInput = () => {
    const preview = normalizeUsername(usernameInputEl?.value || '');
    const adm = isAdminUsername(preview || loadUsername());
    if (splashRoleEl) {
      splashRoleEl.classList.toggle('is-admin', adm);
      splashRoleEl.textContent = adm ? '👑 Admin' : '🎓 Aggie';
    }
  };

  const onPlayClick = () => {
    audio?.unlock?.();
    audio?.play?.('click');
    applySplashUsername();
    setSplashVisible(false);
  };

  const on2amClick = () => {
    audio?.unlock?.();
    audio?.play?.('click');
    onJumpTo2AM?.();
  };

  const onQualityClick = () => {
    audio?.unlock?.();
    audio?.play?.('click');
    const next = state.qualityTier === 'medium' ? 'low' : state.qualityTier === 'low' ? 'high' : 'medium';
    state.qualityTier = next;
    renderQualityBtn();
    bus.emit('perf:quality', { tier: next, notify: true });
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

  const onNavClick = () => {
    audio?.unlock?.();
    audio?.play?.('click');
    cycleNavPrefs();
  };

  const onObjectiveHideClick = () => {
    audio?.unlock?.();
    audio?.play?.('click');
    setNavPrefs({ showWaypoints: false });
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

  const onMooClick = () => {
    audio?.unlock?.();
    bus.emit('emote:send', { emoji: '🐄' });
    btnMoo.classList.add('is-moo-active');
    if (mooBtnTimer) window.clearTimeout(mooBtnTimer);
    mooBtnTimer = trackTimer(window.setTimeout(() => {
      activeTimers.delete(mooBtnTimer);
      btnMoo.classList.remove('is-moo-active');
    }, 320));
  };

  const onClockClick = () => {
    audio?.unlock?.();
    audio?.play?.('click');
    if (!state.isAdmin) {
      pushToast('🔒 Admin console is restricted to authorized usernames.', 'info');
      return;
    }
    if (state.cmdBarOpen) closeCmdBar();
    else openCmdBar('/');
  };

  const onAdminBtnClick = () => {
    audio?.unlock?.();
    audio?.play?.('click');
    if (!state.isAdmin) {
      pushToast('🔒 Admin console is restricted to authorized usernames.', 'info');
      return;
    }
    if (state.cmdBarOpen) closeCmdBar();
    else openCmdBar('/');
  };

  const onClockKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClockClick();
    }
  };

  const onCmdSubmit = (e) => {
    e.preventDefault();
    runConsoleInput(cmdInputEl.value);
  };

  const onCmdPresetClick = (e) => {
    const btn = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('.hud-cmd-pill'));
    if (!btn) return;
    if (btn.dataset.cmdHelp) {
      audio?.unlock?.();
      audio?.play?.('click');
      toggleCmdHelp();
      cmdInputEl.focus();
      return;
    }
    if (btn.dataset.adminCmd) {
      runConsoleInput(btn.dataset.adminCmd);
      return;
    }
    if (btn.dataset.cmdSync) {
      executeTimeCommand({ syncGlobal: true });
      return;
    }
    const hour = Number(btn.dataset.cmdHour);
    if (Number.isFinite(hour)) {
      executeTimeCommand({ hourFloat: hour });
    }
  };

  const onCmdHelpClick = (e) => {
    const btn = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest('.hud-cmdbar-help-item'));
    if (!btn || !btn.dataset.helpSample) return;
    audio?.unlock?.();
    audio?.play?.('click');
    cmdInputEl.value = btn.dataset.helpSample;
    cmdInputEl.focus();
    const end = cmdInputEl.value.length;
    try { cmdInputEl.setSelectionRange(end, end); } catch { /* ignore */ }
  };

  const onCmdInputKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeCmdBar();
      return;
    }
    if (e.key === 'ArrowUp' && cmdHistory.length > 0) {
      e.preventDefault();
      cmdHistoryIdx = Math.max(0, cmdHistoryIdx - 1);
      cmdInputEl.value = cmdHistory[cmdHistoryIdx] || '';
      return;
    }
    if (e.key === 'ArrowDown' && cmdHistory.length > 0) {
      e.preventDefault();
      cmdHistoryIdx = Math.min(cmdHistory.length, cmdHistoryIdx + 1);
      cmdInputEl.value = cmdHistoryIdx < cmdHistory.length ? cmdHistory[cmdHistoryIdx] : '/';
    }
  };

  const onGlobalKeyDown = (e) => {
    const target = /** @type {HTMLElement | null} */ (e.target);
    const tag = target?.tagName || '';
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(tag) || Boolean(target?.isContentEditable);
    if (state.splashOpen && !e.repeat) {
      if (e.key === 'Enter' || (e.code === 'Space' && !typing)) {
        e.preventDefault();
        onPlayClick();
        return;
      }
    }
    if (state.cmdBarOpen) {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeCmdBar();
      }
      return;
    }
    if (typing || e.repeat) return;
    if (document.querySelector('[data-aggie-modal="open"]')) return;
    if ((e.key === '/' || e.code === 'Backquote') && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      audio?.unlock?.();
      audio?.play?.('click');
      if (!state.isAdmin) {
        pushToast('🔒 Admin console is restricted to authorized usernames.', 'info');
        return;
      }
      openCmdBar('/');
    }
  };

  const onGlobalPointerDown = (e) => {
    if (!state.cmdBarOpen) return;
    const target = /** @type {Node | null} */ (e.target);
    if (target && (cmdBarEl.contains(target) || clockTimeEl.contains(target) || adminBtn.contains(target))) return;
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

  const onActivityCancelClick = () => {
    audio?.unlock?.();
    audio?.play?.('click');
    if (state.activeSprint?.active) {
      bus.emit('sprint:cancel', {});
    } else if (state.activeEvent?.active) {
      bus.emit('campusEvent:cancel', {});
    }
  };

  const onBusRequestClick = () => {
    audio?.unlock?.();
    audio?.play?.('click');
    bus.emit('unitrans:requestStop', { immediate: false });
  };

  const onBusExitClick = () => {
    audio?.unlock?.();
    audio?.play?.('click');
    bus.emit('unitrans:requestStop', { immediate: true });
  };

  playBtn.addEventListener('click', onPlayClick);
  usernameInputEl?.addEventListener('input', onSplashUsernameInput);
  jump2amBtn.addEventListener('click', on2amClick);
  qualityBtn.addEventListener('click', onQualityClick);
  btnPhone.addEventListener('click', onPhoneClick);
  btnBike.addEventListener('click', onBikeClick);
  btnMap.addEventListener('click', onMapClick);
  btnNav.addEventListener('click', onNavClick);
  objectiveHideBtn.addEventListener('click', onObjectiveHideClick);
  btnMute.addEventListener('click', onMuteClick);
  btnRadio.addEventListener('click', onRadioClick);
  btnBell.addEventListener('click', onBellClick);
  btnLights.addEventListener('click', onLightsClick);
  btnMoo.addEventListener('click', onMooClick);
  clockTimeEl.addEventListener('click', onClockClick);
  clockTimeEl.addEventListener('keydown', onClockKeyDown);
  adminBtn.addEventListener('click', onAdminBtnClick);
  cmdFormEl.addEventListener('submit', onCmdSubmit);
  cmdCloseBtn.addEventListener('click', closeCmdBar);
  cmdPresetsEl.addEventListener('click', onCmdPresetClick);
  cmdHelpEl.addEventListener('click', onCmdHelpClick);
  cmdInputEl.addEventListener('keydown', onCmdInputKeyDown);
  window.addEventListener('keydown', onGlobalKeyDown);
  window.addEventListener('pointerdown', onGlobalPointerDown);
  objectiveClearBtn.addEventListener('click', onObjectiveClearClick);
  activityCancelBtn.addEventListener('click', onActivityCancelClick);
  busRequestBtn.addEventListener('click', onBusRequestClick);
  busExitBtn.addEventListener('click', onBusExitClick);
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
      state.cameraYaw = Number.isFinite(d?.cameraYaw)
        ? d.cameraYaw
        : (Number.isFinite(d?.yaw) ? d.yaw : state.cameraYaw);
      if (typeof d?.isBiking === 'boolean' && d.isBiking !== state.isBiking) {
        state.isBiking = d.isBiking;
        renderMode();
      }
      if ((state.gpsPin || state.objective) && state.showWaypoints) {
        renderObjective();
      }
    }),

    bus.on('buff:nitro', (d) => {
      state.busNitroSeconds = d?.active ? Math.max(0, Number(d?.secondsLeft) || 0) : 0;
      renderMode();
    }),

    bus.on('buff:methane', (d) => {
      state.busMethaneSeconds = d?.active ? Math.max(0, Number(d?.secondsLeft) || 0) : 0;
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
      interactKeyEl.textContent = d?.key || state.interactKeyGlyph;
      interactLabelEl.textContent = d?.label || '';
      setHoldProgress(0);
      interactWrapEl.classList.remove('is-hidden');
    }),

    bus.on('input:device', (d) => {
      const mode = d?.mode;
      const nextGlyph = mode === 'gamepad'
        ? (d?.glyphs?.interact || 'X')
        : mode === 'touch'
          ? 'TAP'
          : 'E';
      state.interactKeyGlyph = nextGlyph;
      if (state.activeTargetId) {
        interactKeyEl.textContent = nextGlyph;
      }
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
          x: Number.isFinite(Number(d.x)) ? Number(d.x) : null,
          z: Number.isFinite(Number(d.z)) ? Number(d.z) : null,
          autoGetaway: Boolean(d.autoGetaway),
          tone: d.tone || 'info',
          isPinned: Boolean(d.isPinned || d.pinned || d.customPin),
        };
        state.hasWorldObjective = true;
      }
      renderObjective();
    }),

    bus.on('sprint:state', (d) => {
      state.activeSprint = d?.active ? { ...d } : null;
      renderActivity();
    }),

    bus.on('sprint:complete', () => {
      state.activeSprint = null;
      renderActivity();
    }),

    bus.on('campusEvent:state', (d) => {
      state.activeEvent = d?.active ? { ...d } : null;
      renderActivity();
    }),

    bus.on('gps:pin', (d) => {
      if (d && Number.isFinite(Number(d.x)) && Number.isFinite(Number(d.z))) {
        state.gpsPin = {
          id: d.id || 'custom_pin',
          name: d.name || 'Waypoint',
          x: Number(d.x),
          z: Number(d.z),
          tone: String(d.tone || 'cyan'),
          autoGetaway: Boolean(d.autoGetaway),
        };
      } else {
        state.gpsPin = null;
      }
      renderObjective();
    }),

    bus.on('ui:navPrefs', (d) => {
      if (!d) return;
      let changed = false;
      if (typeof d.showWaypoints === 'boolean' && d.showWaypoints !== state.showWaypoints) {
        state.showWaypoints = d.showWaypoints;
        changed = true;
      }
      if (typeof d.showArrow === 'boolean' && d.showArrow !== state.showArrow) {
        state.showArrow = d.showArrow;
        changed = true;
      }
      if (changed) {
        renderNavBtn();
        renderObjective();
      }
    }),

    bus.on('admin:command', (d) => {
      const cmd = String(d?.cmd || '').toLowerCase();
      if (cmd !== 'waypoints' && cmd !== 'waypoint' && cmd !== 'arrow' && cmd !== 'guide') return;
      const arg = String(d?.args?.[0] || '').toLowerCase();
      const parseFlag = (cur) => (arg === 'on' || arg === '1' || arg === 'true' ? true : arg === 'off' || arg === '0' || arg === 'false' ? false : !cur);
      if (cmd === 'arrow') setNavPrefs({ showArrow: parseFlag(state.showArrow) });
      else if (cmd === 'waypoints' || cmd === 'waypoint') setNavPrefs({ showWaypoints: parseFlag(state.showWaypoints) });
      else {
        const next = parseFlag(state.showWaypoints || state.showArrow);
        setNavPrefs({ showWaypoints: next, showArrow: next });
      }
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

    bus.on('stunt:combo', (d) => {
      if (!d || !d.active) {
        comboMeterEl.classList.add('hidden');
        return;
      }
      comboMeterEl.classList.remove('hidden', 'is-bailed', 'is-banked');
      const mult = Math.max(1, Math.round(Number(d.multiplier) || 1));
      const total = Math.max(0, Math.round(Number(d.totalScore) || 0));
      const rawRatio = Number(d.timerRatio);
      const ratio = Math.max(0, Math.min(1, Number.isFinite(rawRatio) ? rawRatio : 1));
      comboMultEl.textContent = `×${mult}`;
      comboScoreEl.textContent = `${total.toLocaleString()} PTS`;
      comboChainEl.textContent = String(d.chainText || 'FREESTYLE LINE');
      comboFillEl.style.width = `${Math.round(ratio * 100)}%`;
      const grade = String(d.grade || '').toUpperCase();
      if (grade === 'PERFECT' || grade === 'SKETCHY') {
        comboGradeEl.textContent = grade === 'PERFECT' ? '✨ PERFECT!' : '⚠ SKETCHY';
        comboGradeEl.className = `hud-combo-grade hud-combo-grade--${grade.toLowerCase()}`;
      } else {
        comboGradeEl.className = 'hud-combo-grade hidden';
      }
    }),

    bus.on('stunt:bank', (d) => {
      comboMeterEl.classList.add('hidden');
      if (!d || d.bailed) {
        pushStuntCallout({
          title: '💥 COMBO BAILED!',
          subtitle: 'Stick the landing next time!',
          tone: 'orange',
        });
        return;
      }
      const total = Math.max(0, Math.round(Number(d.totalPoints) || 0));
      const mult = Math.max(1, Math.round(Number(d.multiplier) || 1));
      const cash = Math.max(0, Math.round(Number(d.cashReward) || 0));
      if (mult >= 2 || total >= 400) {
        pushStuntCallout({
          title: `🔥 ×${mult} COMBO BANKED! • ${total.toLocaleString()} PTS`,
          subtitle: cash > 0 ? `+$${cash} Freestyle Cash${d.bestTrick ? ` • Best: ${d.bestTrick}` : ''}` : (d.bestTrick || 'Clean Line!'),
          tone: 'gold',
        });
      }
    }),

    bus.on('stunt:remoteHighScore', (d) => {
      if (!d?.isLobbyRecord) return;
      const pts = Math.round(Number(d.totalPoints) || 0);
      if (pts < 1000) return;
      const mult = Math.max(1, Math.round(Number(d.multiplier) || 1));
      const who = String(d.by || 'Aggie').toUpperCase();
      pushStuntCallout({
        title: `🏆 LOBBY RECORD: ${who}!`,
        subtitle: `${pts.toLocaleString()} PTS • ×${mult} • ${d.bestTrick || 'FREESTYLE'}`,
        tone: 'cyan',
      });
    }),

    bus.on('egghead:bossState', (d) => {
      if (!d || !d.active) {
        bossBarEl.classList.add('hidden');
        return;
      }
      const hp = Math.max(0, Math.round(Number(d.hp) || 0));
      const maxHp = Math.max(1, Math.round(Number(d.maxHp) || 100));
      const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
      const sealsCount = Math.max(0, Math.min(5, Math.round(Number(d.sealsCount) || 0)));
      bossNameEl.textContent = d.isFinal
        ? String(d.name || '⚡ OMEGA EGGHEAD — THE SERVER FINAL EXAM ⚡')
        : `👁️ ${String(d.name || "ARNESON'S MIDNIGHT EGGHEAD")} • SEAL ${sealsCount}/5`;
      bossHpTextEl.textContent = `${hp} / ${maxHp} HP`;
      bossFillEl.style.width = `${pct.toFixed(1)}%`;
      bossStateEl.classList.toggle('hidden', !d.dizzy);
      bossBarEl.classList.toggle('is-dizzy', Boolean(d.dizzy));
      if (d.dizzy) {
        bossSubEl.textContent = '⚡ EGGHEAD STUNNED! Land Any Trick Now for 2× Damage!';
      } else if (d.lastHitBy && Number(d.lastDamage) > 0) {
        bossSubEl.textContent = `⚔️ ${d.lastHitBy} dealt -${Math.round(Number(d.lastDamage))} HP! • ${d.hint || 'Tricks, Golden Orbs, Bell (H) / Spray (Q)'}`;
      } else {
        bossSubEl.textContent = d.hint || 'Land Bike Tricks (F/C/V/X) • Grab Golden Orbs • Bell (H) / Spray (Q) • Jump Rings (Space)';
      }
      bossBarEl.classList.remove('hidden');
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

    bus.on('profile:update', (d) => {
      if (!d) return;
      if (typeof d.username === 'string' && d.username) state.username = d.username;
      const nextAdmin = Boolean(d.isAdmin && isAdminUsername(d.username || state.username));
      state.isAdmin = nextAdmin;
      adminBtn.classList.toggle('hidden', !nextAdmin);
      if (!nextAdmin) closeCmdBar();
      if (splashRoleEl) {
        splashRoleEl.classList.toggle('is-admin', nextAdmin);
        splashRoleEl.textContent = nextAdmin ? '👑 Admin' : '🎓 Aggie';
      }
      if (usernameInputEl && document.activeElement !== usernameInputEl) {
        usernameInputEl.value = getSavedUsername();
      }
    }),

    bus.on('radio:state', (d) => {
      if (!d) return;
      state.radioPlaying = Boolean(d.enabled ?? d.playing ?? d.active ?? d.isPlaying);
      state.radioTrack = d.trackName || d.track || d.title || 'KDVS 90.3 FM';
      const rawStatus = d.streamStatus ?? d.status;
      state.radioLive = Boolean(d.isLiveStream ?? d.live ?? d.isLive ?? (rawStatus === 'connecting' || rawStatus === 'live'));
      state.radioStatus = typeof rawStatus === 'string' && rawStatus
        ? rawStatus
        : (state.radioPlaying ? (state.radioLive ? 'live' : 'on') : 'off');
      renderRadioBtn();
    }),

    bus.on('unitrans:motion', (f) => {
      if (f && f.line) {
        busBarEl.classList.remove('hidden');
        busLineEl.textContent = `🚌 LINE ${f.line}`;
        busStopEl.textContent = f.stopRequested
          ? `🔔 STOPPING AT: ${f.stopTargetName || f.next?.name || 'Next Stop'}`
          : `Next Stop: ${f.next?.name || f.destinationName || 'Campus'}`;
        busRequestBtn.classList.toggle('is-requested', Boolean(f.stopRequested));
        busRequestBtn.textContent = f.stopRequested
          ? '🔔 Cord Pulled · Tap to Exit Now'
          : '🔔 Pull Cord: Next Stop (E)';
      } else if (!f) {
        busBarEl.classList.add('hidden');
        busRequestBtn.classList.remove('is-requested');
        busRequestBtn.textContent = '🔔 Pull Cord: Next Stop (E)';
      }
    }),

    bus.on('player:lights', (d) => {
      state.lightsOn = Boolean(d?.on);
      renderLightsBtn();
    }),

    bus.on('cow:tipped', () => {
      const now = performance.now();
      state.cowCombo = now - state.lastCowTipMs <= 25000 ? state.cowCombo + 1 : 1;
      state.lastCowTipMs = now;
      state.cowsTipped += 1;
      renderCowBadge({ popCow: true });
      pushStuntCallout({
        title: state.cowCombo > 1
          ? `🐄 COW TIPPING SPREE x${state.cowCombo}!`
          : '🐄 TERCERO COW TIPPED!',
        subtitle: state.cowsTipped === 5
          ? '🏆 5 Cows Tipped • Methane Flame Boost! 🔥'
          : 'Dairy Barn Chaos • Methane Flame Boost! 🔥',
        tone: 'cow',
      });
    }),

    bus.on('cow:pet', () => {
      pushStuntCallout({
        title: '🐄 HAPPY TERCERO COW!',
        subtitle: 'UC Davis Aggie Dairy Pride!',
        tone: 'cow',
      });
    }),

    bus.on('cow:milk', (d) => {
      const val = Number(d?.value) || 0;
      pushStuntCallout({
        title: '🥛 FRESH TERCERO MILK!',
        subtitle: val > 0 ? `+$${Math.round(val)} Aggie Dairy Bonus!` : 'Aggie Dairy Boost!',
        tone: 'cow',
      });
    }),

    bus.on('cow:stampede', () => {
      pushStuntCallout({
        title: '🐄 TERCERO COW STAMPEDE!',
        subtitle: 'Watch out for the herd!',
        tone: 'cow',
      });
    }),

    bus.on('player:bell', (d) => {
      const cowsMooed = Number(d?.cowsMooed) || 0;
      const turkeys = Number(d?.turkeysScattered) || 0;
      if (cowsMooed > 0 && turkeys === 0) {
        pushToast(
          `🔔 MOO! ${cowsMooed} Tercero ${cowsMooed === 1 ? 'cow' : 'cows'} mooed back at you! 🐄`,
          'info',
        );
      }
    }),

    bus.on('net:emote', (d) => {
      if (!d?.emoji) return;
      const who = d.peerId === 'local' ? 'You' : (d.name || 'Aggie');
      const label = d.emoji === '🐄'
        ? `${d.emoji} ${who} mooed across Davis!`
        : `${d.emoji} ${who}`;
      pushToast(label, 'info');
    }),
    bus.on('perf:qualityState', (d) => {
      if (d?.tier === 'low' || d?.tier === 'medium' || d?.tier === 'high') {
        state.qualityTier = d.tier;
        renderQualityBtn();
      }
    }),
  ];

  renderWallet();
  renderRank();
  renderMode();
  renderMuteBtn();
  renderRadioBtn();
  renderLightsBtn();
  renderQualityBtn();
  renderNavBtn();
  renderCowBadge();
  renderSpeedo();
  renderObjective();
  renderActivity();

  return {
    setSplashVisible,
    setNavPrefs,
    cycleNavPrefs,
    /** @param {{ isBiking?: boolean, hasCargoEbike?: boolean, boostSeconds?: number, nitroSeconds?: number, methaneSeconds?: number, caffeineSeconds?: number, speed?: number, driftCharge?: number, driftTier?: number | string, tokensCollected?: number }} [mode] */
    updateMode({
      isBiking,
      hasCargoEbike,
      boostSeconds,
      nitroSeconds,
      methaneSeconds,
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
      const rawNitro = typeof nitroSeconds === 'number' && Number.isFinite(nitroSeconds)
        ? nitroSeconds
        : boostSeconds;
      if (typeof rawNitro === 'number' && Number.isFinite(rawNitro)) {
        const nextNitro = Math.max(0, rawNitro);
        if (Math.ceil(nextNitro) !== Math.ceil(state.worldNitroSeconds) || (nextNitro === 0) !== (state.worldNitroSeconds === 0)) {
          modeDirty = true;
        }
        state.worldNitroSeconds = nextNitro;
      }
      if (typeof methaneSeconds === 'number' && Number.isFinite(methaneSeconds)) {
        const nextMethane = Math.max(0, methaneSeconds);
        if (Math.ceil(nextMethane) !== Math.ceil(state.worldMethaneSeconds) || (nextMethane === 0) !== (state.worldMethaneSeconds === 0)) {
          modeDirty = true;
        }
        state.worldMethaneSeconds = nextMethane;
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
      usernameInputEl?.removeEventListener('input', onSplashUsernameInput);
      jump2amBtn.removeEventListener('click', on2amClick);
      qualityBtn.removeEventListener('click', onQualityClick);
      btnPhone.removeEventListener('click', onPhoneClick);
      btnBike.removeEventListener('click', onBikeClick);
      btnMap.removeEventListener('click', onMapClick);
      btnNav.removeEventListener('click', onNavClick);
      objectiveHideBtn.removeEventListener('click', onObjectiveHideClick);
      btnMute.removeEventListener('click', onMuteClick);
      btnRadio.removeEventListener('click', onRadioClick);
      btnBell.removeEventListener('click', onBellClick);
      btnLights.removeEventListener('click', onLightsClick);
      btnMoo.removeEventListener('click', onMooClick);
      clockTimeEl.removeEventListener('click', onClockClick);
      clockTimeEl.removeEventListener('keydown', onClockKeyDown);
      adminBtn.removeEventListener('click', onAdminBtnClick);
      cmdFormEl.removeEventListener('submit', onCmdSubmit);
      cmdCloseBtn.removeEventListener('click', closeCmdBar);
      cmdPresetsEl.removeEventListener('click', onCmdPresetClick);
      cmdHelpEl.removeEventListener('click', onCmdHelpClick);
      cmdInputEl.removeEventListener('keydown', onCmdInputKeyDown);
      window.removeEventListener('keydown', onGlobalKeyDown);
      window.removeEventListener('pointerdown', onGlobalPointerDown);
      closeCmdBar();
      objectiveClearBtn.removeEventListener('click', onObjectiveClearClick);
      activityCancelBtn.removeEventListener('click', onActivityCancelClick);
      busRequestBtn.removeEventListener('click', onBusRequestClick);
      busExitBtn.removeEventListener('click', onBusExitClick);
      offerCtaEl.removeEventListener('click', onOfferClick);
      achievementWrapEl.removeEventListener('click', onAchievementBannerClick);
      hudEl.remove();
      splashEl.remove();
    },
  };
}
