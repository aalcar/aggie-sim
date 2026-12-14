/**
 * Persistent Career Dossier & Trophy Perk Tracker for Aggie Simulator.
 * Tracks lifetime stats, syncs all 22 achievements, computes Trophy Milestone Perks,
 * and emits 'perks:update' + 'career:update' across DavisBus.
 */
import { DavisBus } from '../../contracts/WORLD_CONTRACT.js';
import {
  ACHIEVEMENT_CATALOG,
  computeTrophyPerks,
  loadUnlockedAchievements,
  saveUnlockedAchievements,
} from './achievements.js';

export const STORAGE_KEY = 'davisSim.career.v1';

const VALID_ACHIEVEMENT_IDS = new Set(ACHIEVEMENT_CATALOG.map((a) => a.id));
const ARCHITECT_TIERS = [5, 15, 30, 60];

/**
 * @typedef {{
 *   totalCashCracked: number,
 *   bestStuntCombo: number,
 *   totalCowsTipped: number,
 *   bikesChopped: number,
 *   eggheadBossesDefeated: number,
 *   fiveStarEscapes: number,
 *   sprintsCompleted: number,
 *   derbiesWon: number,
 * }} CareerStats
 */

/**
 * @typedef {{
 *   unlockedIds: string[],
 *   stats: CareerStats,
 *   lastDailySpinDay: string,
 *   perks: import('./achievements.js').TrophyPerks,
 *   dailySpinsClaimable: boolean,
 * }} CareerSnapshot
 */

/** @param {number} ms @returns {string} */
function toDayKey(ms) {
  const d = new Date(ms);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

/** @param {unknown} v @returns {number} */
function nonNegInt(v) {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
}

/** @param {unknown} mask @returns {number} */
function countMaskBits(mask) {
  let n = Math.max(0, Math.floor(Number(mask) || 0));
  let count = 0;
  while (n > 0) {
    if ((n & 1) === 1) count += 1;
    n >>= 1;
  }
  return count;
}

/**
 * @param {Storage | null | undefined} storage
 * @returns {{ unlockedIds: Set<string>, stats: CareerStats, lastDailySpinDay: string }}
 */
function loadInitialCareer(storage) {
  /** @type {Record<string, any>} */
  let parsed = {};
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (raw) {
      const json = JSON.parse(raw);
      if (json && typeof json === 'object') parsed = json;
    }
  } catch {
    /* ignore corrupt career JSON */
  }

  const unlockedIds = new Set();
  if (Array.isArray(parsed.unlockedIds)) {
    for (const id of parsed.unlockedIds) {
      if (typeof id === 'string' && VALID_ACHIEVEMENT_IDS.has(id)) {
        unlockedIds.add(id);
      }
    }
  }

  const legacyUnlocked = loadUnlockedAchievements(storage);
  for (const id of legacyUnlocked) {
    if (VALID_ACHIEVEMENT_IDS.has(id)) {
      unlockedIds.add(id);
    }
  }

  const rawStats = parsed.stats && typeof parsed.stats === 'object' ? parsed.stats : {};
  /** @type {CareerStats} */
  const stats = {
    totalCashCracked: nonNegInt(rawStats.totalCashCracked),
    bestStuntCombo: nonNegInt(rawStats.bestStuntCombo),
    totalCowsTipped: nonNegInt(rawStats.totalCowsTipped),
    bikesChopped: nonNegInt(rawStats.bikesChopped),
    eggheadBossesDefeated: nonNegInt(rawStats.eggheadBossesDefeated),
    fiveStarEscapes: nonNegInt(rawStats.fiveStarEscapes),
    sprintsCompleted: nonNegInt(rawStats.sprintsCompleted),
    derbiesWon: nonNegInt(rawStats.derbiesWon),
  };

  const lastDailySpinDay = typeof parsed.lastDailySpinDay === 'string' ? parsed.lastDailySpinDay : '';
  return { unlockedIds, stats, lastDailySpinDay };
}

/**
 * @param {{ bus?: typeof DavisBus, storage?: Storage | null, now?: () => number }} [opts]
 */
export function createCareerTracker({ bus = DavisBus, storage = globalThis.localStorage, now = Date.now } = {}) {
  const initial = loadInitialCareer(storage);
  const unlockedIds = initial.unlockedIds;
  const stats = initial.stats;
  let lastDailySpinDay = initial.lastDailySpinDay;

  function save() {
    try {
      storage?.setItem(STORAGE_KEY, JSON.stringify({
        unlockedIds: [...unlockedIds],
        stats,
        lastDailySpinDay,
      }));
    } catch {
      /* ignore storage errors */
    }
    saveUnlockedAchievements(unlockedIds, storage);
  }

  /** @returns {CareerSnapshot} */
  function getState() {
    const perks = computeTrophyPerks(unlockedIds.size);
    const todayKey = toDayKey(now());
    return {
      unlockedIds: [...unlockedIds],
      stats: { ...stats },
      lastDailySpinDay,
      perks,
      dailySpinsClaimable: perks.dailyFreeSpins > 0 && todayKey !== lastDailySpinDay,
    };
  }

  function emitPerks() {
    bus.emit('perks:update', computeTrophyPerks(unlockedIds.size));
  }

  function emitCareer() {
    bus.emit('career:update', getState());
  }

  function emitAll() {
    emitPerks();
    emitCareer();
  }

  /** @param {string[]} ids */
  function grantAchievements(ids) {
    let added = false;
    for (const id of ids) {
      if (typeof id === 'string' && VALID_ACHIEVEMENT_IDS.has(id) && !unlockedIds.has(id)) {
        unlockedIds.add(id);
        added = true;
      }
    }
    if (added) {
      save();
      emitAll();
    }
    return added;
  }

  const offs = [
    bus.on('achievement:unlock', (d) => {
      if (typeof d?.id === 'string') {
        grantAchievements([d.id]);
      }
    }),

    bus.on('egghead:visitedProgress', (d) => {
      const count = Number.isFinite(Number(d?.count)) ? Number(d.count) : countMaskBits(d?.visited);
      if (count >= 5) grantAchievements(['EGGHEAD_PILGRIM']);
    }),

    bus.on('egghead:sealProgress', (d) => {
      const count = Number.isFinite(Number(d?.count)) ? Number(d.count) : countMaskBits(d?.seals);
      /** @type {string[]} */
      const earned = [];
      if (count >= 1) earned.push('SECRET_2AM_EGGHEAD');
      if (count >= 5) earned.push('EGGHEAD_PANTHEON_CONQUEROR');
      if (earned.length > 0) grantAchievements(earned);
    }),

    bus.on('egghead:bossState', (d) => {
      if (d?.defeated && d?.isFinal) {
        grantAchievements(['SECRET_2AM_EGGHEAD', 'EGGHEAD_PANTHEON_CONQUEROR']);
      }
    }),

    bus.on('lore:update', (d) => {
      const total = Number.isFinite(Number(d?.total)) && Number(d.total) > 0 ? Number(d.total) : 10;
      const count = Number.isFinite(Number(d?.count))
        ? Number(d.count)
        : (Array.isArray(d?.unlockedIds) ? d.unlockedIds.length : 0);
      if (count >= Math.min(10, total)) {
        grantAchievements(['DAVIS_HISTORIAN']);
      }
    }),

    bus.on('buildings:progress', (d) => {
      const count = Math.max(0, Number(d?.count) || 0);
      const earned = ARCHITECT_TIERS
        .filter((tier) => count >= tier)
        .map((tier) => `CAMPUS_ARCHITECT_${tier}`);
      if (earned.length > 0) grantAchievements(earned);
    }),

    bus.on('rank:update', (d) => {
      const rank = Math.max(0, Math.min(6, Math.floor(Number(d?.rank) || 0)));
      if (rank >= 1) {
        /** @type {string[]} */
        const earned = [];
        for (let r = 1; r <= rank; r++) {
          earned.push(`RANK_${r}`);
        }
        grantAchievements(earned);
      }
    }),

    bus.on('crime:done', (d) => {
      const kind = String(d?.kind || '').toUpperCase();
      if (kind === 'CRACK' || kind === 'CAMPUS_HEIST') {
        stats.totalCashCracked += Math.max(0, Math.round(Number(d?.value) || 0));
        save();
        emitCareer();
      } else if (kind === 'CHOP') {
        stats.bikesChopped += Math.max(1, Math.round(Number(d?.count) || 1));
        save();
        emitCareer();
      } else if (kind === 'ESCAPE' && Number(d?.stars) >= 5) {
        stats.fiveStarEscapes += 1;
        save();
        emitCareer();
      }
    }),

    bus.on('stunt:bank', (d) => {
      if (!d || d.bailed) return;
      const pts = Math.max(0, Math.round(Number(d.totalPoints) || 0));
      if (pts > stats.bestStuntCombo) {
        stats.bestStuntCombo = pts;
        save();
        emitCareer();
      }
    }),

    bus.on('cow:tipped', () => {
      stats.totalCowsTipped += 1;
      save();
      emitCareer();
    }),

    bus.on('egghead:defeated', (d) => {
      stats.eggheadBossesDefeated += 1;
      /** @type {string[]} */
      const earned = ['SECRET_2AM_EGGHEAD'];
      if (d?.isFinal) earned.push('EGGHEAD_PANTHEON_CONQUEROR');
      const unlockedChanged = grantAchievements(earned);
      if (!unlockedChanged) {
        save();
        emitCareer();
      }
    }),

    bus.on('sprint:complete', () => {
      stats.sprintsCompleted += 1;
      save();
      emitCareer();
    }),

    bus.on('casino:derbyResult', (d) => {
      if (d?.won) {
        stats.derbiesWon += 1;
        save();
        emitCareer();
      }
    }),

    bus.on('perks:claimDailySpins', () => {
      const perks = computeTrophyPerks(unlockedIds.size);
      const todayKey = toDayKey(now());
      if (perks.dailyFreeSpins > 0 && todayKey !== lastDailySpinDay) {
        lastDailySpinDay = todayKey;
        save();
        bus.emit('perks:grantSpins', { spins: perks.dailyFreeSpins });
        emitCareer();
      }
    }),

    bus.on('admin:command', (d) => {
      const cmd = String(d?.cmd || '').toLowerCase();
      if (cmd === 'unlockall' || cmd === 'maxout') {
        for (const a of ACHIEVEMENT_CATALOG) {
          unlockedIds.add(a.id);
        }
        save();
        emitAll();
      }
    }),

    bus.on('career:requestState', () => {
      emitAll();
    }),
  ];

  save();
  emitAll();

  return {
    getState,
    emitAll,
    dispose() {
      offs.forEach((off) => off());
    },
  };
}
