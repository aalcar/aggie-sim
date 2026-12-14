/**
 * Pure metadata & authentic OSM-verified campus coordinates for all 5 Robert Arneson
 * UC Davis Eggheads + the Main Quad Server Final Exam Raid (Zero `'three'` imports).
 */

export const ALL_SEALS_MASK = 31;

/** @param {number} ox @param {number} oz @param {number} yaw @param {number} lx @param {number} lz */
export function localToWorldXZ(ox, oz, yaw, lx, lz) {
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  return {
    x: Number((ox + cosY * lx + sinY * lz).toFixed(2)),
    z: Number((oz - sinY * lx + cosY * lz).toFixed(2)),
  };
}

const BOOKHEAD_POS = localToWorldXZ(-36.36, 243.80, 1.7897, 2.40, 0.53);
const EYE_MRAK_POS = localToWorldXZ(11.12, 464.17, 3.3656, 0, -3.45);

/**
 * @typedef {'BOOKHEAD'|'STARGAZER'|'YIN_YANG'|'EYE_ON_MRAK'|'SEE_NO_EVIL'|'FINAL_OMEGA'} EggheadBossId
 */

/** @type {readonly EggheadBossId[]} */
export const EGGHEAD_ORDER = Object.freeze([
  'BOOKHEAD',
  'STARGAZER',
  'YIN_YANG',
  'EYE_ON_MRAK',
  'SEE_NO_EVIL',
]);

/**
 * @typedef {{
 *   id: EggheadBossId,
 *   index: number,
 *   bit: number,
 *   isFinal: boolean,
 *   zoneId: string,
 *   shortName: string,
 *   fullName: string,
 *   locationLabel: string,
 *   bossTitle: string,
 *   hintText: string,
 *   blessingTitle: string,
 *   blessingSubtitle: string,
 *   blessingToast: string,
 *   x: number,
 *   z: number,
 *   yaw: number,
 *   arenaX: number,
 *   arenaZ: number,
 *   arenaRadius: number,
 *   baseHp: number,
 *   padRadius: number,
 * }} EggheadDef
 */

/** @type {Record<EggheadBossId, EggheadDef>} */
export const EGGHEAD_BY_ID = Object.freeze({
  BOOKHEAD: Object.freeze({
    id: 'BOOKHEAD',
    index: 0,
    bit: 1,
    isFinal: false,
    zoneId: 'EGGHEAD_FINALS_LUCK',
    shortName: 'Bookhead',
    fullName: 'Bookhead (1991)',
    locationLabel: 'Shields Library West Entrance',
    bossTitle: 'BOOKHEAD — THE BLUE FINALS SLEEPER',
    hintText: 'Double Textbook Shockwaves • Bunny-hop (Space) both rings • Land Tricks, Orbs, Bell (H), Spray (Q)',
    blessingTitle: 'Bookhead Finals Blessing',
    blessingSubtitle: 'Robert Arneson • Bookhead (1991)',
    blessingToast: "You rubbed Bookhead's powder-blue crown for 4.0 Finals Luck (+caffeine speed boost)!",
    x: BOOKHEAD_POS.x,
    z: BOOKHEAD_POS.z,
    yaw: 1.7897,
    arenaX: -41.5,
    arenaZ: 241.35,
    arenaRadius: 16,
    baseHp: 110,
    padRadius: 1.15,
  }),
  STARGAZER: Object.freeze({
    id: 'STARGAZER',
    index: 1,
    bit: 2,
    isFinal: false,
    zoneId: 'EGGHEAD_STARGAZER',
    shortName: 'Stargazer',
    fullName: 'Stargazer (1994)',
    locationLabel: 'North Hall East Courtyard',
    bossTitle: 'STARGAZER — THE NORTH HALL DAYDREAMER',
    hintText: '3-Shot Starfall Meteor Shower • Keep weaving out of reticles • Land Tricks, Orbs, Bell (H), Spray (Q)',
    blessingTitle: 'Stargazer Daydream Blessing',
    blessingSubtitle: 'Robert Arneson • North Hall East Courtyard (1994)',
    blessingToast: 'Stargazer’s spiral eyes cleared your mind behind North Hall (+speed surge)!',
    x: 130.46,
    z: 5.42,
    yaw: 0.42,
    arenaX: 131.5,
    arenaZ: -1.5,
    arenaRadius: 12,
    baseHp: 120,
    padRadius: 1.45,
  }),
  YIN_YANG: Object.freeze({
    id: 'YIN_YANG',
    index: 2,
    bit: 4,
    isFinal: false,
    zoneId: 'EGGHEAD_YIN_YANG',
    shortName: 'Yin & Yang',
    fullName: 'Yin & Yang (1992)',
    locationLabel: 'Wright Hall Fine Arts Plaza',
    bossTitle: 'YIN & YANG — THE FINE ARTS TWINS',
    hintText: 'Twin Whirlwind Cross-Dashes • Sidestep double rushes • Land Tricks, Orbs, Bell (H), Spray (Q)',
    blessingTitle: 'Yin & Yang Dialogue Blessing',
    blessingSubtitle: 'Robert Arneson • Wright Hall Courtyard (1992)',
    blessingToast: 'Yang interrupted Yin long enough to hand you a creative Fine Arts sprint surge!',
    x: 135.86,
    z: 299.70,
    yaw: 0.22,
    arenaX: 135.86,
    arenaZ: 297.5,
    arenaRadius: 15,
    baseHp: 135,
    padRadius: 1.65,
  }),
  EYE_ON_MRAK: Object.freeze({
    id: 'EYE_ON_MRAK',
    index: 3,
    bit: 8,
    isFinal: false,
    zoneId: 'EGGHEAD_EYE_ON_MRAK',
    shortName: 'Eye on Mrak',
    fullName: 'Eye on Mrak (Fatal Laff, 1992)',
    locationLabel: 'Mrak Hall Axial Mall',
    bossTitle: 'EYE ON MRAK — THE FATAL LAFF CYCLOPS',
    hintText: "Rapid Pogo Rings & Chancellor's Cyclops Gaze • Jump fast rings & dodge reticles • Tricks/Orbs/Bell/Spray",
    blessingTitle: 'Eye on Mrak (Fatal Laff, 1992)',
    blessingSubtitle: 'Robert Arneson • Mrak Hall Axial Mall',
    blessingToast: "Eye on Mrak stares unblinkingly at the Chancellor's tower while laughing behind your back!",
    x: EYE_MRAK_POS.x,
    z: EYE_MRAK_POS.z,
    yaw: 3.3656,
    arenaX: 11.89,
    arenaZ: 465.0,
    arenaRadius: 16,
    baseHp: 130,
    padRadius: 1.10,
  }),
  SEE_NO_EVIL: Object.freeze({
    id: 'SEE_NO_EVIL',
    index: 4,
    bit: 16,
    isFinal: false,
    zoneId: 'EGGHEAD_SEE_NO_EVIL',
    shortName: 'See No Evil / Hear No Evil',
    fullName: 'See No Evil / Hear No Evil (1992)',
    locationLabel: 'Mrak Hall Dr Traffic Circle',
    bossTitle: 'SEE NO EVIL / HEAR NO EVIL — EARLESS TWINS',
    hintText: '🙈🙉 NO EARS (Bike Bell Immune!) • Bike Tricks deal 1.25× DMG • Grab Golden Orbs • Spray (Q)',
    blessingTitle: 'See No Evil / Hear No Evil Blessing',
    blessingSubtitle: 'Robert Arneson • Mrak Hall Dr Knoll (1992)',
    blessingToast: 'The earless twins whispered a secret from the corners of their mouths (+speed boost)!',
    x: 39.25,
    z: 606.91,
    yaw: -0.35,
    arenaX: 40.5,
    arenaZ: 604.5,
    arenaRadius: 18,
    baseHp: 140,
    padRadius: 2.35,
  }),
  FINAL_OMEGA: Object.freeze({
    id: 'FINAL_OMEGA',
    index: 5,
    bit: 0,
    isFinal: true,
    zoneId: '',
    shortName: 'Omega Egghead',
    fullName: "Arneson's Omega Pantheon",
    locationLabel: 'Main Quad Centennial Compass',
    bossTitle: '⚡ OMEGA EGGHEAD — THE SERVER FINAL EXAM ⚡',
    hintText: '⚡ SERVER FINAL RAID (MAIN QUAD) • Double Rings, 3-Shot Starfall & Twin Dash • Team Up Across Davis!',
    blessingTitle: "Arneson's Omega Pantheon",
    blessingSubtitle: 'Server-Wide Final Raid Boss',
    blessingToast: 'The 5 Eggheads have merged at the Main Quad!',
    x: 12.6,
    z: 87.3,
    yaw: 0.22,
    arenaX: 12.6,
    arenaZ: 87.3,
    arenaRadius: 28,
    baseHp: 260,
    padRadius: 2.5,
  }),
});

/** @type {Record<string, EggheadDef>} */
export const EGGHEAD_BY_ZONE = Object.freeze({
  EGGHEAD_FINALS_LUCK: EGGHEAD_BY_ID.BOOKHEAD,
  EGGHEAD_STARGAZER: EGGHEAD_BY_ID.STARGAZER,
  EGGHEAD_YIN_YANG: EGGHEAD_BY_ID.YIN_YANG,
  EGGHEAD_EYE_ON_MRAK: EGGHEAD_BY_ID.EYE_ON_MRAK,
  EGGHEAD_SEE_NO_EVIL: EGGHEAD_BY_ID.SEE_NO_EVIL,
});

/** @param {number} mask */
export function countDefeatedSeals(mask) {
  let count = 0;
  for (let i = 0; i < EGGHEAD_ORDER.length; i++) {
    if ((mask & EGGHEAD_BY_ID[EGGHEAD_ORDER[i]].bit) !== 0) count++;
  }
  return count;
}

/** @param {any} raw @returns {EggheadBossId | null} */
export function sanitizeEggheadBossId(raw) {
  const s = typeof raw === 'string' ? raw.trim().toUpperCase() : '';
  return s in EGGHEAD_BY_ID ? /** @type {EggheadBossId} */ (s) : null;
}

/** @param {any} token @returns {EggheadBossId | null} */
export function resolveEggheadToken(token) {
  const clean = typeof token === 'string' ? token.trim().toLowerCase().replace(/[^a-z0-9]/g, '') : '';
  if (!clean) return null;
  if (clean === '1' || clean.includes('book') || clean.includes('shields')) return 'BOOKHEAD';
  if (clean === '2' || clean.includes('star') || clean.includes('north')) return 'STARGAZER';
  if (clean === '3' || clean.includes('yin') || clean.includes('yang') || clean.includes('art') || clean.includes('wright')) return 'YIN_YANG';
  if (clean === '4' || clean.includes('mrak') || clean.includes('eye') || clean.includes('fatal')) return 'EYE_ON_MRAK';
  if (clean === '5' || clean.includes('see') || clean.includes('hear') || clean.includes('evil') || clean.includes('king')) return 'SEE_NO_EVIL';
  if (clean === 'final' || clean === 'omega' || clean === 'all' || clean === 'server' || clean === '6') return 'FINAL_OMEGA';
  return null;
}

/**
 * Resolve nearest campus guardian Egghead for a world coordinate.
 * @param {number} x
 * @param {number} z
 * @returns {EggheadBossId}
 */
export function resolveNearestEggheadId(x, z) {
  let bestId = /** @type {EggheadBossId} */ ('BOOKHEAD');
  let bestDist = Infinity;
  for (let i = 0; i < EGGHEAD_ORDER.length; i++) {
    const id = EGGHEAD_ORDER[i];
    const def = EGGHEAD_BY_ID[id];
    const d = Math.hypot(x - def.x, z - def.z);
    if (d < bestDist) {
      bestDist = d;
      bestId = id;
    }
  }
  return bestId;
}

/**
 * Safe open plaza point in front of an Egghead sculpture for warps & admin teleports.
 * @param {EggheadDef} def
 * @param {number} [dist]
 */
export function getEggheadSpawnPoint(def, dist = 3.2) {
  const y = Number.isFinite(def?.yaw) ? def.yaw : 0;
  return {
    x: Number((def.x + Math.sin(y) * dist).toFixed(2)),
    z: Number((def.z + Math.cos(y) * dist).toFixed(2)),
  };
}
