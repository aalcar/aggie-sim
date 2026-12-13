/**
 * Daily missions + notoriety rank. Listens to 'crime:done' and 'slots:result'.
 * Emits 'missions:update', 'rank:update' (incl. lootMultiplier the crime system applies), 'rank:up'.
 * Three missions per local calendar day, same three for everyone (seeded by date).
 */
import { DavisBus } from '../../contracts/WORLD_CONTRACT.js';
import { sharedWallet } from './wallet.js';

const KEY = 'davisSim.missions.v1';
export const MISSIONS_PER_DAY = 3;
export const LOOT_BONUS_PER_RANK = 0.05;

export const RANKS = [
  { name: 'Freshman', xp: 0 },
  { name: 'Sophomore', xp: 500 },
  { name: 'Junior', xp: 1500 },
  { name: 'Senior', xp: 4000 },
  { name: 'Super Senior', xp: 9000 },
  { name: 'Grad Student', xp: 18000 },
  { name: 'Davis Kingpin', xp: 35000 },
];

/** XP per 'crime:done' kind (number, or function of the event detail). */
const XP = {
  RIP: 150, CRACK: (d) => Math.round(d.value / 5), BATHROOM: 20, BIKE_CUT: 40, CHOP: 30,
  ESCAPE: (d) => 60 * d.stars, COW_TIP: 15, COUNTERFEIT: 25, SLOTS_WIN: (d) => Math.round(d.value / 20), JACKPOT: 1000,
};

/** sum: add d.value instead of 1. when: only count events that pass. */
export const MISSION_POOL = [
  { id: 'RIP_2', label: 'Rip 2 registers', kind: 'RIP', goal: 2, reward: 300 },
  { id: 'NIGHT_RIP', label: 'Rip a register in the 2 AM window', kind: 'RIP', goal: 1, when: (d) => d.night, reward: 200 },
  { id: 'CRACK_1000', label: 'Crack $1,000 of registers', kind: 'CRACK', goal: 1000, sum: true, reward: 250 },
  { id: 'BATHROOM_3', label: 'Raid 3 bathrooms', kind: 'BATHROOM', goal: 3, reward: 100 },
  { id: 'BIKES_3', label: 'Cut 3 Shields bikes', kind: 'BIKE_CUT', goal: 3, reward: 150 },
  { id: 'CHOP_300', label: 'Chop $300 of bikes', kind: 'CHOP', goal: 300, sum: true, reward: 150 },
  { id: 'ESCAPE_3', label: 'Escape a 3★+ chase', kind: 'ESCAPE', goal: 1, when: (d) => d.stars >= 3, reward: 400 },
  { id: 'COWS_5', label: 'Tip 5 Tercero cows', kind: 'COW_TIP', goal: 5, reward: 120 },
  { id: 'FAKES_3', label: 'Pass 3 counterfeit bills', kind: 'COUNTERFEIT', goal: 3, reward: 150 },
  { id: 'SLOTS_500', label: 'Win $500 at the slots', kind: 'SLOTS_WIN', goal: 500, sum: true, reward: 150 },
];

const dayKey = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

/** Deterministic pick of N distinct missions for a day. */
export function missionsForDay(key, n = MISSIONS_PER_DAY) {
  let h = 2166136261; // FNV-1a
  for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const pool = [...MISSION_POOL];
  const out = [];
  while (out.length < n && pool.length) { h = Math.imul(h ^ (h >>> 13), 0x5bd1e995) >>> 0; out.push(pool.splice(h % pool.length, 1)[0]); }
  return out;
}

export const rankFor = (xp) => RANKS.reduce((best, r, i) => (xp >= r.xp ? i : best), 0);

/**
 * @param {{ bus?: import('./wallet.js').Bus, wallet?: ReturnType<typeof sharedWallet>, storage?: import('./wallet.js').KV | null, now?: () => number }} [opts]
 */
export function createMissions({ bus = DavisBus, wallet = sharedWallet(), storage = globalThis.localStorage, now = Date.now } = {}) {
  let saved = {};
  try { saved = JSON.parse(storage?.getItem(KEY) || '{}'); } catch { /* corrupt save */ }
  let xp = Number.isFinite(saved.xp) ? saved.xp : 0;
  let day = saved.day, progress = saved.progress || {}, claimed = new Set(saved.claimed || []);
  let today = [];

  const save = () => { try { storage?.setItem(KEY, JSON.stringify({ xp, day, progress, claimed: [...claimed] })); } catch { /* ignore */ } };
  const rankInfo = () => {
    const r = rankFor(xp);
    return { rank: r, name: RANKS[r].name, xp, nextXp: RANKS[r + 1]?.xp ?? null, lootMultiplier: 1 + r * LOOT_BONUS_PER_RANK };
  };
  const emitRank = () => bus.emit('rank:update', rankInfo());
  const emitMissions = () => bus.emit('missions:update', {
    day, missions: today.map((m) => ({ id: m.id, label: m.label, progress: Math.min(m.goal, progress[m.id] || 0), goal: m.goal, reward: m.reward, done: claimed.has(m.id) })),
  });

  function rollDay() {
    const k = dayKey(now());
    if (k !== day) { day = k; progress = {}; claimed = new Set(); save(); }
    today = missionsForDay(day);
  }

  function addXp(n) {
    if (!n) return;
    const before = rankFor(xp);
    xp += n;
    const after = rankFor(xp);
    if (after > before) {
      bus.emit('rank:up', { rank: after, name: RANKS[after].name });
      bus.emit('toast', { text: `RANK UP: ${RANKS[after].name}! Register hauls +${Math.round(after * LOOT_BONUS_PER_RANK * 100)}%`, tone: 'good' });
      bus.emit('achievement:unlock', { id: `RANK_${after}`, name: RANKS[after].name });
    }
    emitRank();
  }

  function record(kind, d = {}) {
    rollDay();
    const x = XP[kind];
    addXp(typeof x === 'function' ? x(d) : x || 0);
    let changed = false;
    for (const m of today) {
      if (m.kind !== kind || claimed.has(m.id) || (m.when && !m.when(d))) continue;
      progress[m.id] = (progress[m.id] || 0) + (m.sum ? Math.max(0, d.value || 0) : 1);
      changed = true;
      if (progress[m.id] >= m.goal) {
        claimed.add(m.id);
        wallet.add(m.reward);
        bus.emit('toast', { text: `MISSION DONE: ${m.label}. +$${m.reward}`, tone: 'good' });
        addXp(m.reward);
      }
    }
    save();
    if (changed) emitMissions();
  }

  /** @param {string} [rawQuery] */
  function resolveRankIndex(rawQuery) {
    const q = String(rawQuery || '').trim().toLowerCase();
    if (!q || q === 'max' || q.includes('kingpin')) return RANKS.length - 1;
    const asNum = Number(q);
    if (Number.isFinite(asNum)) {
      const idx = asNum >= 1 ? Math.round(asNum) - 1 : 0;
      return Math.max(0, Math.min(RANKS.length - 1, idx));
    }
    if (q.includes('fresh')) return 0;
    if (q.includes('soph')) return 1;
    if (q.includes('jun')) return 2;
    if (q.includes('super')) return 4;
    if (q.includes('sen')) return 3;
    if (q.includes('grad')) return 5;
    return RANKS.length - 1;
  }

  const offs = [
    bus.on('crime:done', (d) => record(d?.kind, d)),
    bus.on('slots:result', (r) => {
      if (r?.isJackpot) record('JACKPOT', r);
      if (r?.payout > r?.bet) record('SLOTS_WIN', { value: r.payout - r.bet });
    }),
    bus.on('stunt:bank', (d) => {
      if (!d || d.bailed) return;
      const bonusXp = Math.max(0, Math.round(Number(d.xpReward) || 0));
      if (bonusXp > 0) {
        addXp(bonusXp);
        save();
      }
    }),
    bus.on('egghead:defeated', (d) => {
      const bonusXp = Math.max(0, Math.round(Number(d?.rewardXp) || 1200));
      if (bonusXp > 0) {
        addXp(bonusXp);
        save();
      }
    }),
    bus.on('admin:command', (d) => {
      const cmd = String(d?.cmd || '').toLowerCase();
      const args = Array.isArray(d?.args) ? d.args.map((a) => String(a)) : [];
      if (cmd === 'xp') {
        const amt = Math.max(1, Math.round(Number(args[0]) || 2500));
        addXp(amt);
        save();
        bus.emit('toast', { text: `[ADMIN] +${amt.toLocaleString()} XP (${RANKS[rankFor(xp)].name})`, tone: 'good' });
      } else if (cmd === 'rank') {
        const idx = resolveRankIndex(args.join(' '));
        xp = RANKS[idx].xp;
        save();
        emitRank();
        bus.emit('rank:up', { rank: idx, name: RANKS[idx].name });
        bus.emit('toast', {
          text: `[ADMIN] Rank set to Lv.${idx + 1} ${RANKS[idx].name} (+${Math.round(idx * LOOT_BONUS_PER_RANK * 100)}% loot)!`,
          tone: 'good',
        });
      } else if (cmd === 'missions' || cmd === 'completemissions') {
        rollDay();
        for (const m of today) {
          progress[m.id] = m.goal;
          if (!claimed.has(m.id)) {
            claimed.add(m.id);
            wallet.add(m.reward);
          }
        }
        save();
        emitMissions();
        bus.emit('toast', { text: '[ADMIN] Completed all daily missions! 🎯', tone: 'good' });
      } else if (cmd === 'unlockall' || cmd === 'maxout') {
        const maxIdx = RANKS.length - 1;
        if (xp < RANKS[maxIdx].xp) {
          xp = RANKS[maxIdx].xp;
          save();
          emitRank();
          bus.emit('rank:up', { rank: maxIdx, name: RANKS[maxIdx].name });
        }
      }
    }),
  ];

  rollDay();
  emitRank();
  emitMissions();

  return {
    get xp() { return xp; },
    get today() { return today; },
    get progress() { return progress; },
    rankInfo,
    record,
    dispose() { offs.forEach((f) => f()); },
  };
}
