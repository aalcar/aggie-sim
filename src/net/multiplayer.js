/**
 * Zero-server WebRTC P2P Multiplayer via Trystero (up to 30 players in Davis).
 * Syncs compact player transforms at ~10 Hz and relays Tercero Cow progressive jackpot events.
 * Gracefully degrades to offline solo mode if Trystero/relays are unavailable.
 */
import { DavisBus } from '../../contracts/WORLD_CONTRACT.js';

const APP_ID = 'aggie-simulator-v1';
const DEFAULT_ROOM_ID = 'aggie-sim-davis-lobby-1';
const NOSTR_RELAYS = Object.freeze(['wss://relay.damus.io', 'wss://nos.lol']);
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
  /** @type {number | null} */
  let latestTimeOffset = null;
  let lastRemoteCowToastMs = 0;
  let disposed = false;

  // Cached local state fallback from player:move events
  const cachedLocal = {
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    isBiking: false,
    carryingRegisterId: null,
    heatStars: 0,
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
    return {
      x: round2(src.x),
      y: round2(src.y),
      z: round2(src.z),
      yaw: round2(src.yaw),
      isBiking: Boolean(src.isBiking),
      carryingRegisterId: src.carryingRegisterId || null,
      heatStars: Math.max(0, Math.min(5, Math.round(Number(src.heatStars) || 0))),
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
  async function connect() {
    if (connectStarted || disposed) return;
    connectStarted = true;
    try {
      const trystero = await loadTrystero();
      if (disposed || !trystero) return;

      room = trystero.joinRoom({ appId: APP_ID, relayUrls: [...NOSTR_RELAYS] }, roomId);
      status = 'connected';

      const [sendState, getState] = room.makeAction('pState');
      const [sendJpC, getJpC] = room.makeAction('jpContrib');
      const [sendJpW, getJpW] = room.makeAction('jpWon');
      const [sendEm, getEm] = room.makeAction('emote');
      const [sendTimeSync, getTimeSync] = room.makeAction('tSync');
      const [sendCowTip, getCowTip] = room.makeAction('cowTip');

      sendStateAction = sendState;
      sendJackpotContrib = sendJpC;
      sendJackpotWon = sendJpW;
      sendEmoteAction = sendEm;
      sendTimeSyncAction = sendTimeSync;
      sendCowTipAction = sendCowTip;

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
            lastSeen: Date.now(),
            emote: null,
            emoteAt: 0,
          });
        }
        try { sendState(buildLocalPacket(), peerId); } catch { /* ignore */ }
        if (latestTimeOffset !== null) {
          try { sendTimeSync({ offsetSeconds: latestTimeOffset, silent: true }, peerId); } catch { /* ignore */ }
        }
        emitPeers(true);
      });

      room.onPeerLeave((peerId) => {
        if (disposed) return;
        connectedPeerIds.delete(peerId);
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

      emitPeers(true);
    } catch {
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
      sendTimeSyncAction = null;
      sendCowTipAction = null;
      peers.clear();
      connectedPeerIds.clear();
    },
  };
}
