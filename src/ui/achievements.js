/**
 * Complete catalog & persistent tracker for all 22 Aggie Simulator achievements.
 */

export const ACHIEVEMENTS_STORAGE_KEY = 'davisSim.achievements.v1';

export const ACHIEVEMENT_CATEGORIES = Object.freeze([
  Object.freeze({ id: 'eggheads', label: '🥚 Arneson Egghead Mysteries' }),
  Object.freeze({ id: 'heists', label: '🦝 Midnight Heists & Getaways' }),
  Object.freeze({ id: 'stunts', label: '🚲 Freestyle Stunts & Silo Casino' }),
  Object.freeze({ id: 'exploration', label: '🏛️ Campus Landmarks & Lore' }),
  Object.freeze({ id: 'ranks', label: '👑 Notoriety Ranks' }),
]);

/**
 * @typedef {{
 *   id: string,
 *   name: string,
 *   category: 'eggheads' | 'heists' | 'stunts' | 'exploration' | 'ranks',
 *   icon: string,
 *   desc: string,
 *   progressKind?: 'eggheadsVisited' | 'eggheadSeals' | 'lore' | 'buildings' | 'xp',
 *   goal?: number,
 *   action?: { kind: 'eggheads' | 'lore' | 'slots' | 'landmarks' | 'pin', pinId?: string, label: string },
 * }} AchievementDef
 */

/** @type {readonly Readonly<AchievementDef>[]} */
export const ACHIEVEMENT_CATALOG = Object.freeze([
  // 1. Arneson Egghead Mysteries
  Object.freeze({
    id: 'EGGHEAD_PILGRIM',
    name: 'Arneson Art Pilgrim',
    category: 'eggheads',
    icon: '🥚',
    desc: 'Find and interact (E) with all 5 authentic Robert Arneson Egghead sculptures around UC Davis.',
    progressKind: 'eggheadsVisited',
    goal: 5,
    action: Object.freeze({ kind: 'eggheads', label: 'Locate Eggheads' }),
  }),
  Object.freeze({
    id: 'SECRET_2AM_EGGHEAD',
    name: '4.0 at 2:00 AM',
    category: 'eggheads',
    icon: '👁️',
    desc: 'Fast-forward to 2:00 AM (T or Davis tab), awaken any Egghead sculpture with E, and defeat the boss.',
    progressKind: 'eggheadSeals',
    goal: 1,
    action: Object.freeze({ kind: 'eggheads', label: 'Locate Eggheads' }),
  }),
  Object.freeze({
    id: 'EGGHEAD_PANTHEON_CONQUEROR',
    name: 'Pantheon of Arneson',
    category: 'eggheads',
    icon: '⚡',
    desc: 'Break all 5 Egghead 2:00 AM seals to summon and defeat the Omega Egghead at Main Quad Compass.',
    progressKind: 'eggheadSeals',
    goal: 5,
    action: Object.freeze({ kind: 'eggheads', label: 'Locate Eggheads' }),
  }),

  // 2. Midnight Heists & Getaways
  Object.freeze({
    id: 'FIRST_CRACK',
    name: 'Culvert Capitalist',
    category: 'heists',
    icon: '🧾',
    desc: 'Rip a G Street register between 2:00–5:00 AM and crack it at the Arboretum Culvert Fence.',
    action: Object.freeze({ kind: 'pin', pinId: 'CRAZY_DEEDS', label: 'Pin G St.' }),
  }),
  Object.freeze({
    id: 'BIG_REGISTER',
    name: 'The $1,100 Register',
    category: 'heists',
    icon: '💵',
    desc: 'Crack a stolen register haul paying $1,100+ (boost your Notoriety rank or chain multiple registers).',
    action: Object.freeze({ kind: 'pin', pinId: 'ARBORETUM_FENCE', label: 'Pin Culvert' }),
  }),
  Object.freeze({
    id: 'G_STREET_DOUBLE',
    name: 'G Street Double-Dipper',
    category: 'heists',
    icon: '🔥',
    desc: 'Carry 2 stolen G Street registers at the same time before escaping to the Arboretum Culvert.',
    action: Object.freeze({ kind: 'pin', pinId: 'CRAZY_DEEDS', label: 'Pin G St.' }),
  }),
  Object.freeze({
    id: 'G_STREET_SWEEP',
    name: 'Midnight G Street Kingpin',
    category: 'heists',
    icon: '🚨',
    desc: 'Chain all 3 downtown registers before the silent alarm trips and crack them cleanly at the Culvert.',
    action: Object.freeze({ kind: 'pin', pinId: 'CRAZY_DEEDS', label: 'Pin G St.' }),
  }),
  Object.freeze({
    id: '2AM_HAIRCUT',
    name: '2 AM Mystery Bathroom Haircut',
    category: 'heists',
    icon: '💈',
    desc: 'Raid a downtown G Street restaurant bathroom during the 2:00–5:00 AM robbery window.',
    action: Object.freeze({ kind: 'pin', pinId: 'CRAZY_DEEDS', label: 'Pin G St.' }),
  }),

  // 3. Freestyle Stunts & Silo Casino
  Object.freeze({
    id: 'AGGIE_BMX_PRO',
    name: 'Shields X-Games Pro',
    category: 'stunts',
    icon: '🚲',
    desc: 'Bank a single freestyle bike trick combo worth 2,500+ points without bailing.',
  }),
  Object.freeze({
    id: 'DAVIS_STUNT_LEGEND',
    name: 'Legend of the Main Quad',
    category: 'stunts',
    icon: '🏆',
    desc: 'Bank a mega combo worth 6,000+ points by chaining hops, midair tricks, manuals & rail grinds.',
  }),
  Object.freeze({
    id: 'COW_JACKPOT',
    name: 'Tercero Cow Tipper Supreme',
    category: 'stunts',
    icon: '🐄',
    desc: 'Spin 5 Golden Cows on the Tercero Cow Progressive Jackpot slot machine.',
    action: Object.freeze({ kind: 'slots', label: 'Open Slots' }),
  }),

  // 4. Campus Landmarks & Lore
  Object.freeze({
    id: 'DAVIS_HISTORIAN',
    name: 'UC Davis Lore Historian',
    category: 'exploration',
    icon: '📜',
    desc: 'Find and collect all 10 glowing UC Davis campus Lore Plaques.',
    progressKind: 'lore',
    goal: 10,
    action: Object.freeze({ kind: 'lore', label: 'Open Lore' }),
  }),
  Object.freeze({
    id: 'CAMPUS_ARCHITECT_5',
    name: 'Davis Explorer',
    category: 'exploration',
    icon: '🏛️',
    desc: 'Press E at 5 interactive campus or downtown landmarks.',
    progressKind: 'buildings',
    goal: 5,
    action: Object.freeze({ kind: 'landmarks', label: 'Landmarks (65)' }),
  }),
  Object.freeze({
    id: 'CAMPUS_ARCHITECT_15',
    name: 'Aggie Preservationist',
    category: 'exploration',
    icon: '🗺️',
    desc: 'Press E at 15 interactive campus or downtown landmarks.',
    progressKind: 'buildings',
    goal: 15,
    action: Object.freeze({ kind: 'landmarks', label: 'Landmarks (65)' }),
  }),
  Object.freeze({
    id: 'CAMPUS_ARCHITECT_30',
    name: 'Master Campus Architect',
    category: 'exploration',
    icon: '🧱',
    desc: 'Press E at 30 interactive campus or downtown landmarks.',
    progressKind: 'buildings',
    goal: 30,
    action: Object.freeze({ kind: 'landmarks', label: 'Landmarks (65)' }),
  }),
  Object.freeze({
    id: 'CAMPUS_ARCHITECT_60',
    name: 'Grand Master of Davis',
    category: 'exploration',
    icon: '🌟',
    desc: 'Press E at 60 interactive UC Davis & Davis landmarks (out of 65 total).',
    progressKind: 'buildings',
    goal: 60,
    action: Object.freeze({ kind: 'landmarks', label: 'Landmarks (65)' }),
  }),

  // 5. Notoriety Ranks
  Object.freeze({
    id: 'RANK_1',
    name: 'Sophomore',
    category: 'ranks',
    icon: '🎓',
    desc: 'Earn 500 Notoriety XP from crimes, stunts, daily jobs & raids (+5% register loot).',
    progressKind: 'xp',
    goal: 500,
  }),
  Object.freeze({
    id: 'RANK_2',
    name: 'Junior',
    category: 'ranks',
    icon: '🎓',
    desc: 'Earn 1,500 Notoriety XP (+10% register loot).',
    progressKind: 'xp',
    goal: 1500,
  }),
  Object.freeze({
    id: 'RANK_3',
    name: 'Senior',
    category: 'ranks',
    icon: '🎓',
    desc: 'Earn 4,000 Notoriety XP (+15% register loot).',
    progressKind: 'xp',
    goal: 4000,
  }),
  Object.freeze({
    id: 'RANK_4',
    name: 'Super Senior',
    category: 'ranks',
    icon: '🎓',
    desc: 'Earn 9,000 Notoriety XP (+20% register loot).',
    progressKind: 'xp',
    goal: 9000,
  }),
  Object.freeze({
    id: 'RANK_5',
    name: 'Grad Student',
    category: 'ranks',
    icon: '🔬',
    desc: 'Earn 18,000 Notoriety XP (+25% register loot).',
    progressKind: 'xp',
    goal: 18000,
  }),
  Object.freeze({
    id: 'RANK_6',
    name: 'Davis Kingpin',
    category: 'ranks',
    icon: '👑',
    desc: 'Earn 35,000 Notoriety XP to reach maximum rank (+30% register loot).',
    progressKind: 'xp',
    goal: 35000,
  }),
]);

/** @param {Storage | null | undefined} [storage] @returns {Set<string>} */
export function loadUnlockedAchievements(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem(ACHIEVEMENTS_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((id) => typeof id === 'string'));
  } catch {
    return new Set();
  }
}

/** @param {Set<string>} set @param {Storage | null | undefined} [storage] */
export function saveUnlockedAchievements(set, storage = globalThis.localStorage) {
  try {
    storage?.setItem(ACHIEVEMENTS_STORAGE_KEY, JSON.stringify([...set]));
  } catch {
    /* ignore storage errors */
  }
}

/**
 * @typedef {{
 *   trophies: number,
 *   id: string,
 *   badge: string,
 *   title: string,
 *   holdDurationMult: number,
 *   comboBonusSeconds: number,
 *   dailyFreeSpins: number,
 *   perkSummary: string,
 * }} TrophyMilestone
 */

/** @type {readonly Readonly<TrophyMilestone>[]} */
export const TROPHY_MILESTONES = Object.freeze([
  Object.freeze({
    trophies: 5,
    id: 'BRONZE_VETERAN',
    badge: '🥉',
    title: 'Bronze Veteran (5 🏆)',
    holdDurationMult: 0.85,
    comboBonusSeconds: 0,
    dailyFreeSpins: 0,
    perkSummary: '15% faster Hold-E actions + Centennial Bronze paint & Aggie Gold underglow',
  }),
  Object.freeze({
    trophies: 10,
    id: 'SILVER_QUAD_PRO',
    badge: '🥈',
    title: 'Silver Quad Pro (10 🏆)',
    holdDurationMult: 0.85,
    comboBonusSeconds: 1.0,
    dailyFreeSpins: 0,
    perkSummary: '+1.0s combo timer + Free Neon Underglow accessory, Gunrock Sapphire paint & Emerald glow',
  }),
  Object.freeze({
    trophies: 15,
    id: 'GOLD_KINGPIN',
    badge: '🥇',
    title: 'Gold 2AM Kingpin (15 🏆)',
    holdDurationMult: 0.78,
    comboBonusSeconds: 1.5,
    dailyFreeSpins: 3,
    perkSummary: '22% faster Hold-E, +1.5s combo, +3 Daily VIP Spins + Phantom Amethyst paint & Crimson glow',
  }),
  Object.freeze({
    trophies: 22,
    id: 'DIAMOND_PANTHEON',
    badge: '💎',
    title: 'Pantheon Legend (22 🏆)',
    holdDurationMult: 0.70,
    comboBonusSeconds: 2.2,
    dailyFreeSpins: 5,
    perkSummary: '30% faster Hold-E, +2.2s combo, +5 Daily VIP Spins + Champion 22K Gold & Prismatic Underglow!',
  }),
]);

/**
 * @typedef {{
 *   trophyCount: number,
 *   tierBadge: string,
 *   tierTitle: string,
 *   holdDurationMult: number,
 *   comboBonusSeconds: number,
 *   dailyFreeSpins: number,
 *   nextMilestone: Readonly<TrophyMilestone> | null,
 * }} TrophyPerks
 */

/**
 * Compute active trophy milestone perks for a given number of unlocked achievements.
 * @param {number} trophyCount
 * @returns {TrophyPerks}
 */
export function computeTrophyPerks(trophyCount) {
  const count = Math.max(0, Math.floor(Number(trophyCount) || 0));
  /** @type {Readonly<TrophyMilestone> | null} */
  let active = null;
  /** @type {Readonly<TrophyMilestone> | null} */
  let nextMilestone = null;

  for (const milestone of TROPHY_MILESTONES) {
    if (count >= milestone.trophies) {
      active = milestone;
    } else if (!nextMilestone) {
      nextMilestone = milestone;
    }
  }

  return {
    trophyCount: count,
    tierBadge: active ? active.badge : '🎓',
    tierTitle: active ? active.title : 'Aggie Prospect',
    holdDurationMult: active ? active.holdDurationMult : 1,
    comboBonusSeconds: active ? active.comboBonusSeconds : 0,
    dailyFreeSpins: active ? active.dailyFreeSpins : 0,
    nextMilestone,
  };
}
