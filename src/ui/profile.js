/**
 * Player Profile, Username Persistence & Hashed Admin Allowlist.
 * Synchronous pure-JS SHA-256 ensures instant deterministic admin verification
 * on any origin (HTTPS, HTTP localhost, Node) without exposing plaintext handles.
 */
import { DavisBus } from '../../contracts/WORLD_CONTRACT.js';

export const USERNAME_STORAGE_KEY = 'davisSim.username.v1';
export const HANDLE_SESSION_KEY = 'aggieSim.handle.v1';
export const ADMIN_SALT = 'aggieSim:admin:v1:';

// Salted SHA-256 digests of normalized lowercase admin usernames.
// Add a new admin via: node -e "console.log(require('crypto').createHash('sha256').update('aggieSim:admin:v1:'+'HANDLE'.toLowerCase()).digest('hex'))"
export const ADMIN_USERNAME_HASHES = Object.freeze(new Set([
  '25b559750cd2d6aca1d7883fa85247f31d08e7e0797ebd6e5b7a3cb054e40d7f',
  '489291b6bb1f83e6c24eb18cb7fe863b42f447dc65aed1dcdbdcbff9e169e17f',
  '661e68602f9c691d79f38977597550b8fd49a0310a22952f2f1fc2209dbeab1d',
]));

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

const SHA256_K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

const SHA256_INIT = [
  0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
  0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
];

const rotr = (x, n) => (x >>> n) | (x << (32 - n));

/**
 * Compute lowercase hex SHA-256 digest of a UTF-8 string (FIPS 180-4).
 * @param {string} input
 * @returns {string}
 */
export function sha256Hex(input) {
  const bytes = new TextEncoder().encode(String(input ?? ''));
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const buf = new Uint8Array(paddedLen);
  buf.set(bytes);
  buf[bytes.length] = 0x80;

  const view = new DataView(buf.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  const hash = [...SHA256_INIT];
  const w = new Uint32Array(64);

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let [a, b, c, d, e, f, g, h] = hash;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ ((~e) & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    hash[0] = (hash[0] + a) >>> 0;
    hash[1] = (hash[1] + b) >>> 0;
    hash[2] = (hash[2] + c) >>> 0;
    hash[3] = (hash[3] + d) >>> 0;
    hash[4] = (hash[4] + e) >>> 0;
    hash[5] = (hash[5] + f) >>> 0;
    hash[6] = (hash[6] + g) >>> 0;
    hash[7] = (hash[7] + h) >>> 0;
  }

  return hash.map((v) => v.toString(16).padStart(8, '0')).join('');
}

/**
 * Sanitize and clamp a player username to safe characters and max 22 chars.
 * @param {unknown} raw
 * @returns {string}
 */
export function normalizeUsername(raw) {
  return String(raw ?? '')
    .trim()
    .replace(/[^a-zA-Z0-9_#.\- ]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 22);
}

/** @returns {string} */
export function generateDefaultUsername() {
  const prefix = HANDLE_PREFIXES[Math.floor(Math.random() * HANDLE_PREFIXES.length)];
  const num = 10 + Math.floor(Math.random() * 90);
  return `${prefix}#${num}`;
}

/**
 * Compute salted lowercase hash of a username for admin allowlist comparison.
 * @param {unknown} raw
 * @returns {string}
 */
export function hashAdminUsername(raw) {
  const clean = String(raw ?? '').trim().toLowerCase();
  if (!clean) return '';
  return sha256Hex(`${ADMIN_SALT}${clean}`);
}

/**
 * Check whether the given username is authorized for Admin commands.
 * @param {unknown} raw
 * @returns {boolean}
 */
export function isAdminUsername(raw) {
  const digest = hashAdminUsername(raw);
  return Boolean(digest && ADMIN_USERNAME_HASHES.has(digest));
}

/** @returns {string} */
export function getSavedUsername() {
  try {
    return normalizeUsername(globalThis.localStorage?.getItem(USERNAME_STORAGE_KEY) || '');
  } catch {
    return '';
  }
}

/** @returns {string} */
export function loadUsername() {
  const saved = getSavedUsername();
  if (saved) return saved;
  try {
    const existing = normalizeUsername(globalThis.sessionStorage?.getItem(HANDLE_SESSION_KEY) || '');
    if (existing) return existing;
  } catch { /* private mode / node */ }

  const generated = generateDefaultUsername();
  try {
    globalThis.sessionStorage?.setItem(HANDLE_SESSION_KEY, generated);
  } catch { /* ignore */ }
  return generated;
}

/**
 * Persist player username, compute admin status, and broadcast `profile:update`.
 * @param {unknown} raw
 * @param {{ bus?: typeof DavisBus }} [opts]
 * @returns {{ username: string, isAdmin: boolean }}
 */
export function setUsername(raw, { bus = DavisBus } = {}) {
  const cleaned = normalizeUsername(raw);
  const username = cleaned || generateDefaultUsername();
  try {
    if (cleaned) {
      globalThis.localStorage?.setItem(USERNAME_STORAGE_KEY, username);
    } else {
      globalThis.localStorage?.removeItem(USERNAME_STORAGE_KEY);
    }
  } catch { /* ignore */ }
  try {
    globalThis.sessionStorage?.setItem(HANDLE_SESSION_KEY, username);
  } catch { /* ignore */ }

  const isAdmin = isAdminUsername(username);
  bus?.emit?.('profile:update', { username, isAdmin });
  return { username, isAdmin };
}
