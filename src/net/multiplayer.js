/**
 * Zero-server WebRTC P2P Multiplayer via Trystero (up to 30 players in Davis).
 * Syncs compact player transforms at ~10 Hz and relays Tercero Cow progressive jackpot events.
 * Gracefully degrades to offline solo mode if Trystero/relays are unavailable.
 */
import { DavisBus } from '../../contracts/WORLD_CONTRACT.js';

const APP_ID = 'aggie-simulator-v1';
const DEFAULT_ROOM_ID = 'aggie-sim-davis-lobby-1';
export const HEALTHY_NOSTR_RELAYS = Object.freeze([
  'wss://relay.primal.net',
  'wss://nos.lol',
  'wss://purplepag.es',
  'wss://relay.snort.social',
]);
const RELAY_HEALTH_KEY = 'davisSim.relayHealth.v1';
const RELAY_ROTATION_KEY = 'davisSim.relayRotation.v1';
const RELAY_BACKOFF_BASE_MS = 5 * 60 * 1000;
const RELAY_BACKOFF_MAX_MS = 30 * 60 * 1000;
const HANDLE_KEY = 'aggieSim.handle.v1';
const MAX_PEERS = 30;
const STALE_PEER_MS = 8000;
const BROADCAST_MS = 100; // ~10 Hz

const HANDLE_PREFIXES = [
  'AggieBike',
  'SiloBandit',
  'CowTipper',
  'DavisTurkey',
  'QuadRacer',
  'CoHoBandit',
  'TapsDodger',
  'ArboretumFox',
  'MushkaSipper',
  'DeathStarGhost',
];

function getOrCreateHandle() {
  try {
    const existing = globalThis.sessionStorage?.getItem(HANDLE_KEY);
    if (existing && existing.length <= 28) return existing;
  } catch { /* private mode / node */ }

  const prefix = HANDLE_PREFIXES[Math.floor(Math.random() * HANDLE_PREFIXES.length)];
  const num = 10 + Math.floor(Math.random() * 90);
  const handle = `${prefix}#${num}`;
  try { globalThis.sessionStorage?.setItem(HANDLE_KEY, handle); } catch { /* ignore */ }
  return handle;
}

function getRoomId() {
  try {
    const search = globalThis.location?.search || '';
    const raw = new URLSearchParams(search).get('room');
    if (raw) {
      const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
      if (cleaned) return cleaned;
    }
  } catch { /* ignore */ }
  return DEFAULT_ROOM_ID;
}

function round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

const VALID_FRAMES = new Set(['rusty', 'fixie', 'bmx', 'cargo', 'cruiser']);
const VALID_ACCESSORIES = new Set(['none', 'crate', 'underglow', 'cowbell', 'crown']);
const VALID_TRICKS = new Set(['', 'bar', 'whip', 'super', 'table', '50-50', 'feeble', 'manual', 'nose']);
const VALID_BOSS_KINDS = new Set(['awaken', 'finalAwaken', 'state', 'hit', 'defeat']);
const VALID_BOSS_REASONS = new Set(['', 'trick', 'orb', 'bell', 'spray']);
const VALID_BOSS_IDS = new Set(['BOOKHEAD', 'STARGAZER', 'YIN_YANG', 'EYE_ON_MRAK', 'SEE_NO_EVIL', 'FINAL_OMEGA']);
const VALID_SPRINT_MEDALS = new Set(['GOLD', 'SILVER', 'BRONZE', 'FINISHED']);
const VALID_CAMPUS_EVENT_KINDS = new Set(['DACHSHUND_DASH', 'GOLDEN_STAMPEDE']);
const VALID_CAMPUS_EVENT_ACTIONS = new Set(['start', 'win']);

/** @returns {Record<string, { fails: number, cooldownUntil: number }>} */
export function loadRelayHealth() {
  try {
    const raw = globalThis.sessionStorage?.getItem(RELAY_HEALTH_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    /** @type {Record<string, { fails: number, cooldownUntil: number }>} */
    const out = {};
    for (const url of HEALTHY_NOSTR_RELAYS) {
      const entry = parsed[url];
      if (entry && typeof entry === 'object') {
        const fails = Math.max(0, Math.round(Number(entry.fails) || 0));
        const cooldownUntil = Math.max(0, Number(entry.cooldownUntil) || 0);
        if (fails > 0 || cooldownUntil > 0) {
          out[url] = { fails, cooldownUntil };
        }
      }
    }
    return out;
  } catch {
    return {};
  }
}

/** @param {Record<string, { fails: number, cooldownUntil: number }>} health */
export function saveRelayHealth(health) {
  try {
    globalThis.sessionStorage?.setItem(RELAY_HEALTH_KEY, JSON.stringify(health || {}));
  } catch { /* private mode / node */ }
}

/**
 * Marks a Nostr relay as failed with exponential backoff (5m * 2^(fails-1), capped at 30m).
 * @param {string} url
 * @param {number} [now]
 * @returns {Record<string, { fails: number, cooldownUntil: number }>}
 */
export function markRelayFailure(url, now = Date.now()) {
  const health = loadRelayHealth();
  if (!HEALTHY_NOSTR_RELAYS.includes(url)) return health;
  const prevFails = health[url]?.fails || 0;
  const fails = prevFails + 1;
  const backoff = RELAY_BACKOFF_BASE_MS * (2 ** Math.min(10, fails - 1));
  const delayMs = Math.min(RELAY_BACKOFF_MAX_MS, backoff);
  health[url] = { fails, cooldownUntil: now + delayMs };
  saveRelayHealth(health);
  return health;
}

/**
 * Selects up to `maxCount` healthy relays starting at `rotationOffset`,
 * skipping relays in cooldown (or falling back to the first 2 if all are in cooldown).
 * @param {number} [maxCount]
 * @param {number} [rotationOffset]
 * @returns {string[]}
 */
export function selectActiveRelays(maxCount = 3, rotationOffset = 0) {
  const n = HEALTHY_NOSTR_RELAYS.length;
  const count = Math.max(1, Math.min(n, Math.round(Number(maxCount) || 3)));
  const offset = ((Math.round(Number(rotationOffset) || 0) % n) + n) % n;
  /** @type {string[]} */
  const rotated = [];
  for (let i = 0; i < n; i++) {
    rotated.push(HEALTHY_NOSTR_RELAYS[(offset + i) % n]);
  }
  const now = Date.now();
  const health = loadRelayHealth();
  const healthy = rotated.filter((url) => !((health[url]?.cooldownUntil || 0) > now));
  if (healthy.length === 0) {
    return HEALTHY_NOSTR_RELAYS.slice(0, Math.min(2, count));
  }
  return healthy.slice(0, count);
}

/** @returns {number} */
function loadInitialRelayRotationOffset() {
  const n = HEALTHY_NOSTR_RELAYS.length;
  try {
    const raw = globalThis.sessionStorage?.getItem(RELAY_ROTATION_KEY);
    const parsed = raw !== null ? Number(raw) : Number.NaN;
    const current = Number.isFinite(parsed) ? ((Math.round(parsed) % n) + n) % n : 0;
    const next = (current + 1) % n;
    globalThis.sessionStorage?.setItem(RELAY_ROTATION_KEY, String(next));
    return current;
  } catch {
    return 0;
  }
}

/** @param {number} offset */
function saveRelayRotationOffset(offset) {
  const n = HEALTHY_NOSTR_RELAYS.length;
  const norm = ((Math.round(Number(offset) || 0) % n) + n) % n;
  try {
    globalThis.sessionStorage?.setItem(RELAY_ROTATION_KEY, String((norm + 1) % n));
  } catch { /* private mode / node */ }
}

/** @param {any} v @returns {string | null} */
function toHexCss(v) {
  if (typeof v === 'number' && Number.isFinite(v)) {
    const n = Math.round(v);
    if (n < 0 || n > 0xffffff) return null;
    return `#${n.toString(16).padStart(6, '0')}`;
  }
  if (typeof v === 'string') {
    const s = v.trim().toLowerCase();
    if (/^#[0-9a-f]{6}$/.test(s)) return s;
    if (/^[0-9a-f]{6}$/.test(s)) return `#${s}`;
    if (/^#[0-9a-f]{3}$/.test(s)) {
      return `#${s[1]}${s[1]}${s[2]}${s[2]}${s[3]}${s[3]}`;
    }
  }
  return null;
}

/** @param {any} v @returns {string | null} */
export function sanitizeUnderglow(v) {
  if (typeof v !== 'string') return null;
  const s = v.trim().toLowerCase();
  if (s === 'pris') return 'pris';
  return /^#[0-9a-f]{6}$/.test(s) ? s : null;
}

/** @param {any} v @returns {string} */
function sanitizeSprintMedal(v) {
  const s = typeof v === 'string' ? v.trim().toUpperCase() : '';
  return VALID_SPRINT_MEDALS.has(s) ? s : 'FINISHED';
}

/** @param {any} v @returns {string} */
function sanitizeCampusEventKind(v) {
  const s = typeof v === 'string' ? v.trim().toUpperCase() : '';
  return VALID_CAMPUS_EVENT_KINDS.has(s) ? s : '';
}

/** @param {any} v @returns {string} */
function sanitizeCampusEventAction(v) {
  const s = typeof v === 'string' ? v.trim().toLowerCase() : '';
  return VALID_CAMPUS_EVENT_ACTIONS.has(s) ? s : '';
}

/** @param {any} v */
function sanitizeBossId(v) {
  const s = typeof v === 'string' ? v.trim().toUpperCase() : '';
  return VALID_BOSS_IDS.has(s) ? s : '';
}

/** @param {any} v */
function sanitizeFrame(v) {
  const s = typeof v === 'string' ? v.trim().toLowerCase() : '';
  return VALID_FRAMES.has(s) ? s : 'rusty';
}

/** @param {any} v */
function sanitizeAccessory(v) {
  const s = typeof v === 'string' ? v.trim().toLowerCase() : '';
  return VALID_ACCESSORIES.has(s) ? s : 'none';
}

/** @param {any} v */
function sanitizeTrick(v) {
  const s = typeof v === 'string' ? v.trim().toLowerCase() : '';
  return VALID_TRICKS.has(s) ? s : '';
}

/** @param {any} v @returns {number | null} */
function sanitizeHex(v) {
  if (typeof v !== 'number' || !Number.isFinite(v)) return null;
  const n = Math.round(v);
  return n >= 0 && n <= 0xffffff ? n : null;
}

/** @param {any} v @param {number} lo @param {number} hi @param {number} [fallback] */
function clampNum(v, lo, hi, fallback = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fallback;
}

async function loadTrystero() {
  try {
    const mod = await import('trystero/nostr');
    if (typeof mod?.joinRoom === 'function') return mod;
  } catch { /* try root package */ }
  try {
    const mod = await import('trystero');
    if (typeof mod?.joinRoom === 'function') return mod;
  } catch { /* offline / no importmap */ }
  return null;
}

/** @param {{ bus?: any, getPlayerState?: () => any }} [options] */
export function startMultiplayer({ bus = DavisBus, getPlayerState } = {}) {
  const roomId = getRoomId();
  const localName = getOrCreateHandle();

  const peers = new Map(); // peerId -> { id, name, x, y, z, yaw, isBiking, carryingRegisterId, heatStars, lastSeen, emote, emoteAt }
  const connectedPeerIds = new Set();

  let status = 'solo';
  /** @type {any} Trystero room (untyped CDN module) */
  let room = null;
  /** @typedef {((data: any) => void) | null} SendAction */
  /** @type {SendAction} */
  let sendStateAction = null;
  /** @type {SendAction} */
  let sendJackpotContrib = null;
  /** @type {SendAction} */
  let sendJackpotWon = null;
  /** @type {SendAction} */
  let sendEmoteAction = null;
  /** @type {SendAction} */
  let sendTimeSyncAction = null;
  /** @type {SendAction} */
  let sendCowTipAction = null;
  /** @type {SendAction} */
  let sendStuntHiAction = null;
  /** @type {SendAction} */
  let sendEggBossAction = null;
  /** @type {SendAction} */
  let sendSprintHiAction = null;
  /** @type {SendAction} */
  let sendCampEvtAction = null;
  /** @type {string[]} */
  let activeRelays = [];
  let relayRotationOffset = loadInitialRelayRotationOffset();
  /** @type {number | null} */
  let latestTimeOffset = null;
  let lastRemoteCowToastMs = 0;
  let lobbyBestScore = 0;
  let lobbyBestHolder = '';
  let localBestSent = 0;
  let lastStuntSendMs = 0;
  let lastRemoteStuntToastMs = 0;
  const peerStuntCooldown = new Map();
  const peerSprintCooldown = new Map();
  /** @type {Map<string, { timeMs: number, by: string, medal: string, courseName: string }>} */
  const lobbySprintRecords = new Map();
  /** @type {string | null} */
  let localUnderglow = null;
  /** @type {{ active: boolean, bossId: string, seals: number, x: number, z: number, hp: number, maxHp: number, dizzy: boolean } | null} */
  let latestBossSnapshot = null;
  let latestSealsMask = 0;
  let disposed = false;

  // Cached local state fallback from player:move / garage:update events
  /** @type {{ x: number, y: number, z: number, yaw: number, isBiking: boolean, carryingRegisterId: string | null, heatStars: number, bikeFrame: string, bikeHex: number | null, bikeCowPrint: boolean, hoodieHex: number | null, accessory: string, isAirborne: boolean, airSpin: number, airFlip: number, leanRoll: number, wheeliePitch: number, activeTrick: string }} */
  const cachedLocal = {
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    isBiking: false,
    carryingRegisterId: null,
    heatStars: 0,
    bikeFrame: 'rusty',
    bikeHex: null,
    bikeCowPrint: false,
    hoodieHex: null,
    accessory: 'none',
    isAirborne: false,
    airSpin: 0,
    airFlip: 0,
    leanRoll: 0,
    wheeliePitch: 0,
    activeTrick: '',
  };

  function snapshotPeers() {
    /** @type {any[]} */
    const out = [];
    for (const p of peers.values()) {
      out.push(Object.assign({}, p));
    }
    return out;
  }

  let lastEmitMs = 0;
  function emitPeers(force = false) {
    const now = Date.now();
    if (!force && now - lastEmitMs < 90) return;
    lastEmitMs = now;
    bus.emit('net:peers', {
      peers: snapshotPeers(),
      peerCount: peers.size,
      roomId,
      localName,
      status,
    });
  }

  function buildLocalPacket() {
    /** @type {any} */
    let raw = null;
    try { raw = typeof getPlayerState === 'function' ? getPlayerState() : null; } catch { raw = null; }
    const src = raw && typeof raw === 'object' ? { ...cachedLocal, ...raw } : cachedLocal;
    const trick = sanitizeTrick(src.activeTrick);
    return {
      x: round2(src.x),
      y: round2(src.y),
      z: round2(src.z),
      yaw: round2(src.yaw),
      isBiking: Boolean(src.isBiking),
      carryingRegisterId: src.carryingRegisterId || null,
      heatStars: Math.max(0, Math.min(5, Math.round(Number(src.heatStars) || 0))),
      frame: sanitizeFrame(src.bikeFrame),
      bHex: sanitizeHex(src.bikeHex),
      cow: Boolean(src.bikeCowPrint),
      hHex: sanitizeHex(src.hoodieHex),
      uHex: localUnderglow,
      acc: sanitizeAccessory(src.accessory),
      air: Boolean(src.isAirborne && trick !== '50-50' && trick !== 'feeble'),
      spin: round2(clampNum(src.airSpin, -64, 64, 0)),
      flip: round2(clampNum(src.airFlip, -64, 64, 0)),
      roll: round2(clampNum(src.leanRoll, -3.2, 3.2, 0)),
      pitch: round2(clampNum(src.wheeliePitch, -3.2, 3.2, 0)),
      trick,
      name: localName,
    };
  }

  function sendEmote(emoji) {
    const clean = String(emoji || '').slice(0, 8);
    if (!clean) return;
    const payload = { emoji: clean, name: localName, ts: Date.now() };
    bus.emit('net:emote', { peerId: 'local', ...payload });
    if (sendEmoteAction && connectedPeerIds.size > 0) {
      try { sendEmoteAction(payload); } catch { /* ignore */ }
    }
  }

  // Bus subscriptions (work immediately even while Trystero connects asynchronously)
  const offs = [
    bus.on('player:move', (d) => {
      if (!d) return;
      if (Number.isFinite(d.x)) cachedLocal.x = d.x;
      if (Number.isFinite(d.y)) cachedLocal.y = d.y;
      if (Number.isFinite(d.z)) cachedLocal.z = d.z;
      if (Number.isFinite(d.yaw)) cachedLocal.yaw = d.yaw;
      if (typeof d.isBiking === 'boolean') cachedLocal.isBiking = d.isBiking;
      if ('carryingRegisterId' in d) cachedLocal.carryingRegisterId = d.carryingRegisterId || null;
      if (Number.isFinite(d.heatStars)) cachedLocal.heatStars = d.heatStars;
    }),
    bus.on('heat:change', (d) => {
      if (Number.isFinite(d?.stars)) cachedLocal.heatStars = d.stars;
    }),
    bus.on('garage:update', (d) => {
      if (!d) return;
      if (typeof d.bikeSpec?.frameStyle === 'string') {
        cachedLocal.bikeFrame = sanitizeFrame(d.bikeSpec.frameStyle);
      }
      const nextAccessory = typeof d.accessory === 'string'
        ? sanitizeAccessory(d.accessory)
        : cachedLocal.accessory;
      if (typeof d.accessory === 'string') {
        cachedLocal.accessory = nextAccessory;
      }
      const rawBikeHex = sanitizeHex(d.bikeHex ?? d.bikeColorHex);
      if (rawBikeHex !== null) cachedLocal.bikeHex = rawBikeHex;
      const rawHoodieHex = sanitizeHex(d.hoodieHex ?? d.hoodieColorHex);
      if (rawHoodieHex !== null) cachedLocal.hoodieHex = rawHoodieHex;
      const ugColor = typeof d.underglowColor === 'string' ? d.underglowColor.trim().toLowerCase() : '';
      if (nextAccessory === 'underglow') {
        if (ugColor === 'prismatic') {
          localUnderglow = 'pris';
        } else if (d.underglowColor !== undefined || d.underglowHex !== undefined || localUnderglow === null) {
          localUnderglow = toHexCss(d.underglowHex) || '#00e5ff';
        }
      } else {
        localUnderglow = null;
      }
    }),
    bus.on('sprint:record', (d) => {
      if (!d || typeof d !== 'object') return;
      const courseId = typeof d.courseId === 'string' ? d.courseId.trim().slice(0, 32) : '';
      if (!courseId) return;
      const rawMs = Number(d.timeMs);
      if (!Number.isFinite(rawMs)) return;
      const timeMs = Math.round(rawMs);
      if (timeMs < 3000 || timeMs > 600000) return;
      const medal = sanitizeSprintMedal(d.medal);
      const courseName = (typeof d.courseName === 'string' && d.courseName.trim())
        ? d.courseName.trim().slice(0, 48)
        : courseId;
      const prev = lobbySprintRecords.get(courseId);
      if (!prev || timeMs < prev.timeMs) {
        lobbySprintRecords.set(courseId, { timeMs, by: localName, medal, courseName });
      }
      if (sendSprintHiAction && connectedPeerIds.size > 0) {
        try {
          sendSprintHiAction({
            id: courseId,
            name: courseName,
            ms: timeMs,
            medal,
            by: localName,
          });
        } catch { /* ignore */ }
      }
    }),
    bus.on('campusEvent:sync', (d) => {
      if (!d || typeof d !== 'object') return;
      const kind = sanitizeCampusEventKind(d.kind);
      const action = sanitizeCampusEventAction(d.action);
      if (!kind || !action) return;
      if (!sendCampEvtAction || connectedPeerIds.size === 0) return;
      const eventId = typeof d.eventId === 'string' ? d.eventId.trim().slice(0, 40) : '';
      const seed = Math.round(clampNum(d.seed, 0, 2147483647, 0));
      const score = Math.round(clampNum(d.score, 0, 1000000, 0));
      const cash = Math.round(clampNum(d.cash, 0, 1000000, 0));
      try {
        sendCampEvtAction({
          kind,
          action,
          eventId,
          seed,
          score,
          cash,
          by: localName,
        });
      } catch { /* ignore */ }
    }),
    bus.on('net:rotateRelays', (d) => {
      rotateRelays(d && typeof d === 'object' ? d : {});
    }),
    bus.on('admin:command', (d) => {
      const cmd = typeof d?.cmd === 'string' ? d.cmd.trim().toLowerCase() : '';
      if (cmd !== 'relays' && cmd !== 'relay') return;
      const arg0 = typeof d?.args?.[0] === 'string' ? d.args[0].trim().toLowerCase() : '';
      const arg1 = typeof d?.args?.[1] === 'string' ? d.args[1].trim() : '';
      if (arg0 === 'reset') {
        saveRelayHealth({});
        rotateRelays({ silent: false });
        return;
      }
      if (arg0 === 'fail' && arg1) {
        rotateRelays({ failedUrl: arg1, silent: false });
        return;
      }
      rotateRelays({ markCurrentFailed: arg0 === 'stalled', silent: false });
    }),
    bus.on('stunt:bank', (d) => {
      if (!d || d.bailed) return;
      const pts = Math.round(Number(d.totalPoints) || 0);
      const mult = Math.max(1, Math.min(99, Math.round(Number(d.multiplier) || 1)));
      if (pts > lobbyBestScore) {
        lobbyBestScore = pts;
        lobbyBestHolder = localName;
      }
      const now = Date.now();
      if (pts >= 1000 && (pts > localBestSent || pts >= 2500) && now - lastStuntSendMs >= 2500) {
        localBestSent = Math.max(localBestSent, pts);
        lastStuntSendMs = now;
        if (sendStuntHiAction && connectedPeerIds.size > 0) {
          try {
            sendStuntHiAction({
              pts: Math.min(9999999, pts),
              mult,
              trick: String(d.bestTrick || 'FREESTYLE').slice(0, 36),
              by: localName,
            });
          } catch { /* ignore */ }
        }
      }
    }),
    bus.on('egghead:sealProgress', (d) => {
      if (Number.isFinite(d?.seals)) {
        latestSealsMask = Math.max(0, Math.min(31, Math.round(Number(d.seals) || 0)));
      }
    }),
    bus.on('egghead:bossState', (d) => {
      if (Number.isFinite(d?.seals)) {
        latestSealsMask = Math.max(0, Math.min(31, Math.round(Number(d.seals) || 0)));
      }
      if (d?.active) {
        latestBossSnapshot = {
          active: true,
          bossId: sanitizeBossId(d.bossId) || 'BOOKHEAD',
          seals: latestSealsMask,
          x: round2(d.x),
          z: round2(d.z),
          hp: Math.round(Number(d.hp) || 0),
          maxHp: Math.round(Number(d.maxHp) || 100),
          dizzy: Boolean(d.dizzy),
        };
      } else {
        latestBossSnapshot = null;
      }
    }),
    bus.on('egghead:coopSync', (d) => {
      if (!d || !sendEggBossAction || connectedPeerIds.size === 0) return;
      const kind = String(d.kind || '').slice(0, 14);
      if (!VALID_BOSS_KINDS.has(kind)) return;
      const bossId = sanitizeBossId(d.bossId) || 'BOOKHEAD';
      const seals = Number.isFinite(d.seals) ? Math.max(0, Math.min(31, Math.round(Number(d.seals) || 0))) : latestSealsMask;
      try {
        sendEggBossAction({
          kind,
          bossId,
          seals,
          x: round2(d.x),
          z: round2(d.z),
          hp: Math.max(0, Math.min(2500, Math.round(Number(d.hp) || 0))),
          maxHp: Math.max(100, Math.min(2500, Math.round(Number(d.maxHp) || 100))),
          dmg: Math.max(0, Math.min(200, Math.round(Number(d.dmg) || 0))),
          reason: VALID_BOSS_REASONS.has(String(d.reason || '')) ? String(d.reason || '') : '',
          dizzy: Boolean(d.dizzy),
          by: localName,
        });
      } catch { /* ignore */ }
    }),
    bus.on('jackpot:contribute', (d) => {
      const amount = Number(d?.amount);
      if (!(amount > 0) || !sendJackpotContrib || connectedPeerIds.size === 0) return;
      try { sendJackpotContrib({ amount: round2(amount) }); } catch { /* ignore */ }
    }),
    bus.on('jackpot:won', (d) => {
      const amount = Math.round(Number(d?.amount) || 0);
      sendEmote('🐄');
      if (!sendJackpotWon || connectedPeerIds.size === 0) return;
      try { sendJackpotWon({ amount, winner: localName }); } catch { /* ignore */ }
    }),
    bus.on('emote:send', (d) => {
      if (d?.emoji) sendEmote(d.emoji);
    }),
    bus.on('cow:tipped', (d) => {
      if (!sendCowTipAction || connectedPeerIds.size === 0) return;
      try {
        sendCowTipAction({
          spotId: typeof d?.spotId === 'string' ? d.spotId.slice(0, 32) : 'TERCERO_COW',
          x: round2(d?.x),
          z: round2(d?.z),
          by: localName,
        });
      } catch { /* ignore */ }
    }),
    bus.on('time:broadcast', (d) => {
      const offsetSeconds = Number(d?.offsetSeconds);
      if (!Number.isFinite(offsetSeconds)) return;
      latestTimeOffset = offsetSeconds;
      if (!sendTimeSyncAction || connectedPeerIds.size === 0) return;
      const hourFloat = Number(d?.hourFloat);
      try {
        sendTimeSyncAction({
          offsetSeconds,
          ...(Number.isFinite(hourFloat) ? { hourFloat } : {}),
          setBy: localName,
        });
      } catch { /* ignore */ }
    }),
  ];

  // Broadcast player state at ~10 Hz only when at least 1 peer is connected
  const broadcastTimer = setInterval(() => {
    if (disposed || !sendStateAction || connectedPeerIds.size === 0) return;
    try { sendStateAction(buildLocalPacket()); } catch { /* ignore */ }
  }, BROADCAST_MS);

  // Prune stale peers > 8 seconds without an update
  const pruneTimer = setInterval(() => {
    if (disposed || peers.size === 0) return;
    const cutoff = Date.now() - STALE_PEER_MS;
    let changed = false;
    for (const [id, p] of peers) {
      if (p.lastSeen < cutoff) {
        peers.delete(id);
        connectedPeerIds.delete(id);
        changed = true;
      }
    }
    if (changed) emitPeers(true);
  }, 1000);

  // Emit initial solo state right away so UI/HUD renders immediately
  emitPeers(true);

  let connectStarted = false;

  /**
   * @param {{ failedUrl?: string, failedUrls?: string[], markCurrentFailed?: boolean, stalled?: boolean, silent?: boolean }} [opts]
   */
  function rotateRelays(opts = {}) {
    if (disposed) return;
    if (typeof opts.failedUrl === 'string' && opts.failedUrl) {
      markRelayFailure(opts.failedUrl);
    }
    if (Array.isArray(opts.failedUrls)) {
      for (const u of opts.failedUrls) {
        if (typeof u === 'string' && u) markRelayFailure(u);
      }
    }
    if (opts.markCurrentFailed || opts.stalled) {
      for (const u of activeRelays) markRelayFailure(u);
    }
    relayRotationOffset = (relayRotationOffset + 1) % HEALTHY_NOSTR_RELAYS.length;
    saveRelayRotationOffset(relayRotationOffset);
    activeRelays = selectActiveRelays(3, relayRotationOffset);
    if (!opts.silent) {
      const summary = activeRelays.map((u) => u.replace(/^wss:\/\//, '')).join(', ');
      bus.emit('toast', {
        text: `📡 Rotated Nostr relays: ${summary}`,
        tone: 'info',
      });
    }
    if (connectStarted) {
      try { room?.leave?.(); } catch { /* ignore */ }
      room = null;
      sendStateAction = null;
      sendJackpotContrib = null;
      sendJackpotWon = null;
      sendEmoteAction = null;
      sendTimeSyncAction = null;
      sendCowTipAction = null;
      sendStuntHiAction = null;
      sendEggBossAction = null;
      sendSprintHiAction = null;
      sendCampEvtAction = null;
      connectedPeerIds.clear();
      peers.clear();
      peerStuntCooldown.clear();
      peerSprintCooldown.clear();
      status = 'solo';
      connectStarted = false;
      emitPeers(true);
      connect();
    }
  }

  async function connect() {
    if (connectStarted || disposed) return;
    connectStarted = true;
    activeRelays = selectActiveRelays(3, relayRotationOffset);
    try {
      const trystero = await loadTrystero();
      if (disposed || !trystero) return;

      room = trystero.joinRoom({ appId: APP_ID, relayUrls: [...activeRelays] }, roomId);
      status = 'connected';

      const [sendState, getState] = room.makeAction('pState');
      const [sendJpC, getJpC] = room.makeAction('jpContrib');
      const [sendJpW, getJpW] = room.makeAction('jpWon');
      const [sendEm, getEm] = room.makeAction('emote');
      const [sendTimeSync, getTimeSync] = room.makeAction('tSync');
      const [sendCowTip, getCowTip] = room.makeAction('cowTip');
      const [sendStuntHi, getStuntHi] = room.makeAction('stuntHi');
      const [sendEggBoss, getEggBoss] = room.makeAction('eggBoss');
      const [sendSprintHi, getSprintHi] = room.makeAction('sprintHi');
      const [sendCampEvt, getCampEvt] = room.makeAction('campEvt');

      sendStateAction = sendState;
      sendJackpotContrib = sendJpC;
      sendJackpotWon = sendJpW;
      sendEmoteAction = sendEm;
      sendTimeSyncAction = sendTimeSync;
      sendCowTipAction = sendCowTip;
      sendStuntHiAction = sendStuntHi;
      sendEggBossAction = sendEggBoss;
      sendSprintHiAction = sendSprintHi;
      sendCampEvtAction = sendCampEvt;

      room.onPeerJoin((peerId) => {
        if (disposed) return;
        if (connectedPeerIds.size >= MAX_PEERS && !connectedPeerIds.has(peerId)) return;
        connectedPeerIds.add(peerId);
        if (!peers.has(peerId)) {
          peers.set(peerId, {
            id: peerId,
            name: `Aggie#${peerId.slice(0, 4)}`,
            x: 0,
            y: 0,
            z: 0,
            yaw: 0,
            isBiking: false,
            carryingRegisterId: null,
            heatStars: 0,
            frame: 'rusty',
            bHex: null,
            cow: false,
            hHex: null,
            uHex: null,
            acc: 'none',
            air: false,
            spin: 0,
            flip: 0,
            roll: 0,
            pitch: 0,
            trick: '',
            bestScore: 0,
            lastSeen: Date.now(),
            emote: null,
            emoteAt: 0,
          });
        }
        try { sendState(buildLocalPacket(), peerId); } catch { /* ignore */ }
        if (latestTimeOffset !== null) {
          try { sendTimeSync({ offsetSeconds: latestTimeOffset, silent: true }, peerId); } catch { /* ignore */ }
        }
        if (latestBossSnapshot?.active && latestBossSnapshot.hp > 0) {
          try {
            sendEggBoss({
              kind: 'state',
              bossId: latestBossSnapshot.bossId,
              seals: latestSealsMask,
              x: latestBossSnapshot.x,
              z: latestBossSnapshot.z,
              hp: latestBossSnapshot.hp,
              maxHp: latestBossSnapshot.maxHp,
              dizzy: latestBossSnapshot.dizzy,
              by: localName,
            }, peerId);
          } catch { /* ignore */ }
        } else if (latestSealsMask > 0) {
          try {
            sendEggBoss({
              kind: 'state',
              bossId: 'BOOKHEAD',
              seals: latestSealsMask,
              x: 14,
              z: 150,
              hp: 0,
              maxHp: 110,
              dizzy: false,
              by: localName,
            }, peerId);
          } catch { /* ignore */ }
        }
        for (const [courseId, rec] of lobbySprintRecords) {
          try {
            sendSprintHi({
              id: courseId,
              name: rec.courseName,
              ms: rec.timeMs,
              medal: rec.medal,
              by: rec.by,
              silent: true,
            }, peerId);
          } catch { /* ignore */ }
        }
        emitPeers(true);
      });

      room.onPeerLeave((peerId) => {
        if (disposed) return;
        connectedPeerIds.delete(peerId);
        peerStuntCooldown.delete(peerId);
        peerSprintCooldown.delete(peerId);
        if (peers.delete(peerId)) emitPeers(true);
      });

      getState((data, peerId) => {
        if (disposed || !data || typeof data !== 'object') return;
        if (!peers.has(peerId) && peers.size >= MAX_PEERS) return;
        connectedPeerIds.add(peerId);
        const prev = peers.get(peerId);
        peers.set(peerId, {
          id: peerId,
          name: typeof data.name === 'string' ? data.name.slice(0, 28) : (prev?.name || `Aggie#${peerId.slice(0, 4)}`),
          x: Number.isFinite(data.x) ? data.x : (prev?.x || 0),
          y: Number.isFinite(data.y) ? data.y : (prev?.y || 0),
          z: Number.isFinite(data.z) ? data.z : (prev?.z || 0),
          yaw: Number.isFinite(data.yaw) ? data.yaw : (prev?.yaw || 0),
          isBiking: Boolean(data.isBiking),
          carryingRegisterId: typeof data.carryingRegisterId === 'string' ? data.carryingRegisterId.slice(0, 32) : null,
          heatStars: Math.max(0, Math.min(5, Math.round(Number(data.heatStars) || 0))),
          frame: data.frame !== undefined ? sanitizeFrame(data.frame) : (prev?.frame || 'rusty'),
          bHex: data.bHex !== undefined ? sanitizeHex(data.bHex) : (prev?.bHex ?? null),
          cow: data.cow !== undefined ? Boolean(data.cow) : Boolean(prev?.cow),
          hHex: data.hHex !== undefined ? sanitizeHex(data.hHex) : (prev?.hHex ?? null),
          uHex: data.uHex !== undefined ? sanitizeUnderglow(data.uHex) : (prev?.uHex ?? null),
          acc: data.acc !== undefined ? sanitizeAccessory(data.acc) : (prev?.acc || 'none'),
          air: Boolean(data.air),
          spin: clampNum(data.spin, -64, 64, 0),
          flip: clampNum(data.flip, -64, 64, 0),
          roll: clampNum(data.roll, -3.2, 3.2, 0),
          pitch: clampNum(data.pitch, -3.2, 3.2, 0),
          trick: sanitizeTrick(data.trick),
          bestScore: prev?.bestScore || 0,
          lastSeen: Date.now(),
          emote: prev?.emote || null,
          emoteAt: prev?.emoteAt || 0,
        });
        emitPeers(false);
      });

      getJpC((data) => {
        if (disposed) return;
        const amount = Number(data?.amount);
        if (amount > 0) bus.emit('jackpot:remoteContribute', { amount });
      });

      getJpW((data) => {
        if (disposed) return;
        const amount = Math.round(Number(data?.amount) || 0);
        bus.emit('jackpot:remoteWon', { amount });
      });

      getEm((data, peerId) => {
        if (disposed || !data?.emoji) return;
        const emoji = String(data.emoji).slice(0, 8);
        const existing = peers.get(peerId);
        if (existing) {
          existing.emote = emoji;
          existing.emoteAt = Date.now();
          existing.lastSeen = Date.now();
        }
        bus.emit('net:emote', {
          peerId,
          name: existing?.name || String(data.name || peerId).slice(0, 28),
          emoji,
          ts: Date.now(),
        });
        emitPeers(true);
      });

      getTimeSync((data) => {
        if (disposed || !data || typeof data !== 'object') return;
        const offsetSeconds = Number(data.offsetSeconds);
        if (!Number.isFinite(offsetSeconds)) return;
        latestTimeOffset = offsetSeconds;
        const setBy = typeof data.setBy === 'string' ? data.setBy.slice(0, 28) : undefined;
        bus.emit('time:remoteSync', { offsetSeconds, setBy });
        if (!data.silent) {
          bus.emit('toast', {
            text: `⏰ ${setBy || 'A peer'} synced Davis time!`,
            tone: 'info',
          });
        }
      });

      getCowTip((data, peerId) => {
        if (disposed || !data || typeof data !== 'object') return;
        const existing = peers.get(peerId);
        const by = typeof data.by === 'string'
          ? data.by.slice(0, 28)
          : (existing?.name || `Aggie#${String(peerId).slice(0, 4)}`);
        const x = Number.isFinite(Number(data.x)) ? Number(data.x) : 0;
        const z = Number.isFinite(Number(data.z)) ? Number(data.z) : 0;
        const spotId = typeof data.spotId === 'string' ? data.spotId.slice(0, 32) : 'TERCERO_COW';
        bus.emit('cow:remoteTipped', { peerId, by, spotId, x, z });
        const now = Date.now();
        if (now - lastRemoteCowToastMs > 4500) {
          lastRemoteCowToastMs = now;
          bus.emit('toast', {
            text: `🐄 ${by} just tipped a Tercero dairy cow!`,
            tone: 'info',
          });
        }
      });

      getStuntHi((data, peerId) => {
        if (disposed || !data || typeof data !== 'object') return;
        const pts = Math.round(Number(data.pts) || 0);
        if (!(pts >= 500 && pts <= 9999999)) return;
        const now = Date.now();
        if (now - (peerStuntCooldown.get(peerId) || 0) < 2000) return;
        peerStuntCooldown.set(peerId, now);

        const existing = peers.get(peerId);
        const by = typeof data.by === 'string'
          ? data.by.slice(0, 28)
          : (existing?.name || `Aggie#${String(peerId).slice(0, 4)}`);
        const mult = Math.max(1, Math.min(99, Math.round(Number(data.mult) || 1)));
        const trick = String(data.trick || 'FREESTYLE').slice(0, 36);
        if (existing) {
          existing.bestScore = Math.max(existing.bestScore || 0, pts);
          existing.lastSeen = now;
        }
        const isLobbyRecord = pts > lobbyBestScore;
        if (isLobbyRecord) {
          lobbyBestScore = pts;
          lobbyBestHolder = by;
        }
        bus.emit('stunt:remoteHighScore', {
          peerId,
          by,
          totalPoints: pts,
          multiplier: mult,
          bestTrick: trick,
          isLobbyRecord,
          lobbyBestScore,
        });
        if (now - lastRemoteStuntToastMs > 2500) {
          lastRemoteStuntToastMs = now;
          bus.emit('toast', {
            text: isLobbyRecord
              ? `🏆 NEW LOBBY RECORD! ${by} landed ${pts.toLocaleString()} PTS (×${mult} • ${trick})!`
              : `🚲 ${by} banked ${pts.toLocaleString()} PTS (×${mult} • ${trick})!`,
            tone: isLobbyRecord ? 'good' : 'info',
          });
        }
      });

      getEggBoss((data, peerId) => {
        if (disposed || !data || typeof data !== 'object') return;
        const kind = String(data.kind || '');
        if (!VALID_BOSS_KINDS.has(kind)) return;
        const existing = peers.get(peerId);
        const by = typeof data.by === 'string'
          ? data.by.slice(0, 28)
          : (existing?.name || `Aggie#${String(peerId).slice(0, 4)}`);
        const bossId = sanitizeBossId(data.bossId) || (kind === 'finalAwaken' ? 'FINAL_OMEGA' : '');
        const seals = Number.isFinite(data.seals) ? Math.max(0, Math.min(31, Math.round(Number(data.seals) || 0))) : 0;
        const maxHp = Math.max(100, Math.min(2500, Math.round(Number(data.maxHp) || 100)));
        const hp = Math.max(0, Math.min(maxHp, Math.round(Number(data.hp) || 0)));
        const dmg = Math.max(0, Math.min(200, Math.round(Number(data.dmg) || 0)));
        const reason = VALID_BOSS_REASONS.has(String(data.reason || '')) ? String(data.reason || '') : '';
        bus.emit('egghead:remoteSync', {
          peerId,
          by,
          kind,
          bossId,
          seals,
          x: clampNum(data.x, -5000, 30000, 14),
          z: clampNum(data.z, -5000, 30000, 150),
          hp,
          maxHp,
          dmg,
          reason,
          dizzy: Boolean(data.dizzy),
        });
      });

      getSprintHi((data, peerId) => {
        if (disposed || !data || typeof data !== 'object') return;
        const id = typeof data.id === 'string' ? data.id.trim().slice(0, 32) : '';
        if (!id) return;
        const rawMs = Number(data.ms);
        if (!Number.isFinite(rawMs)) return;
        const ms = Math.round(rawMs);
        if (ms < 3000 || ms > 600000) return;

        const now = Date.now();
        if (!data.silent) {
          if (now - (peerSprintCooldown.get(peerId) || 0) < 1500) return;
          peerSprintCooldown.set(peerId, now);
        }

        const existing = peers.get(peerId);
        const by = typeof data.by === 'string'
          ? data.by.slice(0, 28)
          : (existing?.name || `Aggie#${String(peerId).slice(0, 4)}`);
        const medal = sanitizeSprintMedal(data.medal);
        const courseName = (typeof data.name === 'string' && data.name.trim())
          ? data.name.trim().slice(0, 48)
          : id;

        const prevBest = lobbySprintRecords.get(id)?.timeMs ?? Infinity;
        const isLobbyRecord = ms < prevBest;
        if (isLobbyRecord) {
          lobbySprintRecords.set(id, { timeMs: ms, by, medal, courseName });
        }
        const bestTimeMs = lobbySprintRecords.get(id)?.timeMs ?? ms;

        bus.emit('sprint:remoteRecord', {
          peerId,
          by,
          courseId: id,
          courseName,
          timeMs: ms,
          medal,
          isLobbyRecord,
          bestTimeMs,
        });

        if (!data.silent) {
          const secs = (ms / 1000).toFixed(2);
          bus.emit('toast', {
            text: isLobbyRecord
              ? `🏁 NEW SPRINT RECORD! ${by} finished ${courseName} in ${secs}s!`
              : `⏱️ ${by} finished ${courseName} in ${secs}s!`,
            tone: isLobbyRecord ? 'good' : 'info',
          });
        }
      });

      getCampEvt((data, peerId) => {
        if (disposed || !data || typeof data !== 'object') return;
        const kind = sanitizeCampusEventKind(data.kind);
        const action = sanitizeCampusEventAction(data.action);
        if (!kind || !action) return;
        const existing = peers.get(peerId);
        const by = typeof data.by === 'string'
          ? data.by.slice(0, 28)
          : (existing?.name || `Aggie#${String(peerId).slice(0, 4)}`);
        const eventId = typeof data.eventId === 'string' ? data.eventId.trim().slice(0, 40) : '';
        const seed = Math.round(clampNum(data.seed, 0, 2147483647, 0));
        const score = Math.round(clampNum(data.score, 0, 1000000, 0));
        const cash = Math.round(clampNum(data.cash, 0, 1000000, 0));
        bus.emit('campusEvent:remoteSync', {
          peerId,
          by,
          kind,
          action,
          eventId,
          seed,
          score,
          cash,
        });
      });

      emitPeers(true);
    } catch {
      for (const u of activeRelays) markRelayFailure(u);
      status = 'solo';
      emitPeers(true);
    }
  }

  // Defer WebRTC/Nostr relay connection until first user interaction (Play click / keypress),
  // or immediately when joining an explicit ?room= lobby. Avoids noisy external WebSocket errors on passive load.
  const hasExplicitRoom = (() => {
    try { return Boolean(new URLSearchParams(globalThis.location?.search || '').get('room')); } catch { return false; }
  })();
  const onFirstGesture = () => {
    globalThis.removeEventListener?.('pointerdown', onFirstGesture, true);
    globalThis.removeEventListener?.('keydown', onFirstGesture, true);
    connect();
  };
  if (hasExplicitRoom) {
    connect();
  } else if (typeof globalThis.addEventListener === 'function') {
    globalThis.addEventListener('pointerdown', onFirstGesture, { once: true, capture: true });
    globalThis.addEventListener('keydown', onFirstGesture, { once: true, capture: true });
  }

  return {
    connect,
    getPeers: snapshotPeers,
    getRoomInfo() {
      return {
        roomId,
        appId: APP_ID,
        localName,
        status,
        peerCount: peers.size,
        lobbyBestScore,
        lobbyBestHolder,
        activeRelays: [...activeRelays],
        lobbySprintRecords: Object.fromEntries(lobbySprintRecords),
      };
    },
    sendEmote,
    dispose() {
      disposed = true;
      globalThis.removeEventListener?.('pointerdown', onFirstGesture, true);
      globalThis.removeEventListener?.('keydown', onFirstGesture, true);
      clearInterval(broadcastTimer);
      clearInterval(pruneTimer);
      offs.forEach((f) => f());
      try { room?.leave?.(); } catch { /* ignore */ }
      room = null;
      sendStateAction = null;
      sendJackpotContrib = null;
      sendJackpotWon = null;
      sendEmoteAction = null;
      sendTimeSyncAction = null;
      sendCowTipAction = null;
      sendStuntHiAction = null;
      sendEggBossAction = null;
      sendSprintHiAction = null;
      sendCampEvtAction = null;
      peers.clear();
      connectedPeerIds.clear();
      peerStuntCooldown.clear();
      peerSprintCooldown.clear();
      lobbySprintRecords.clear();
    },
  };
}
