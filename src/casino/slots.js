/**
 * Pure slot math. No bus, no DOM: safe to import in Node for tools/verify.mjs.
 * Reels are independent weighted strips. Tune REEL_WEIGHTS + the rule tables, then run
 * `node tools/verify.mjs` — it prints the exact RTP and fails outside the target band.
 */
import { SLOT_CABINETS } from '../../contracts/WORLD_CONTRACT.js';

export const REEL_WEIGHTS = Object.freeze({
  CRAZY_HOT_777: { DRUMSTICK: 10, PAPER_TOWEL: 7, HOT_SAUCE: 5, CASH_REGISTER: 3, AGGIE_777: 2 },
  COW_JACKPOT: { BIKE_WHEEL: 8, TURKEY: 6, DEATH_STAR: 5, MILK_JUG: 3, GOLDEN_COW: 3 },
});

/** CRAZY_HOT_777: any two AGGIE_777 pays this; any other pair pays PAIR_MULT. */
export const CRAZY_RULES = Object.freeze({ PAIR_777_MULT: 2, PAIR_MULT: 1 });
/** COW_JACKPOT: left-to-right run from reel 1 pays contract multiplier x RUNn factor. GOLDEN_COW x5 = whole pot. */
export const COW_RULES = Object.freeze({ RUN3: 0.85, RUN4: 2.5, RUN5: 8 });

/** Register Smash bonus (3x CASH_REGISTER): each smash pays bet * random pick. */
export const BONUS = Object.freeze({ durationSeconds: 30, maxSmashes: 10, smashMultipliers: [1, 1, 1, 2, 2, 3, 5] });

/** Free spins play at this bet and pay double ("high-multiplier" spins from the reload ad). */
export const FREE_SPIN = Object.freeze({ betMultipleOfMin: 5, payoutBoost: 2 });

export const JACKPOT_SEED = 25000;

function pickWeighted(weights, rng) {
  const entries = Object.entries(weights);
  let r = rng() * entries.reduce((s, [, w]) => s + w, 0);
  for (const [sym, w] of entries) if ((r -= w) < 0) return sym;
  return entries[entries.length - 1][0];
}

export function spinReels(cabinetId, rng = Math.random) {
  const cab = SLOT_CABINETS[cabinetId];
  return Array.from({ length: cab.reels }, () => pickWeighted(REEL_WEIGHTS[cabinetId], rng));
}

/** Multiplier for a stop combo (jackpot pot is paid by the caller, multiplier 0 here). */
export function evaluate(cabinetId, stops) {
  const cab = SLOT_CABINETS[cabinetId];
  if (cabinetId === 'CRAZY_HOT_777') {
    const counts = {};
    for (const s of stops) counts[s] = (counts[s] || 0) + 1;
    const [top, n] = Object.entries(counts).toSorted((a, b) => b[1] - a[1])[0];
    if (n === 3) return { multiplier: cab.payoutMultipliers[top], isBonusRound: top === cab.bonusTriggerSymbol, isJackpot: false };
    if (n === 2) return { multiplier: top === 'AGGIE_777' ? CRAZY_RULES.PAIR_777_MULT : CRAZY_RULES.PAIR_MULT, isBonusRound: false, isJackpot: false };
    return { multiplier: 0, isBonusRound: false, isJackpot: false };
  }
  // COW_JACKPOT
  let run = 1;
  while (run < stops.length && stops[run] === stops[0]) run++;
  const base = cab.payoutMultipliers[stops[0]];
  if (run === 5) return stops[0] === 'GOLDEN_COW'
    ? { multiplier: 0, isBonusRound: false, isJackpot: true }
    : { multiplier: base * COW_RULES.RUN5, isBonusRound: false, isJackpot: false };
  if (run === 4) return { multiplier: base * COW_RULES.RUN4, isBonusRound: false, isJackpot: false };
  if (run === 3) return { multiplier: base * COW_RULES.RUN3, isBonusRound: false, isJackpot: false };
  return { multiplier: 0, isBonusRound: false, isJackpot: false };
}

/** Exact return-to-player by full enumeration (bonus counted at full smashes, jackpot excluded). */
export function exactRtp(cabinetId) {
  const cab = SLOT_CABINETS[cabinetId];
  const w = REEL_WEIGHTS[cabinetId];
  const syms = Object.keys(w);
  const total = syms.reduce((s, k) => s + w[k], 0);
  const avgSmash = BONUS.smashMultipliers.reduce((a, b) => a + b, 0) / BONUS.smashMultipliers.length;
  let rtp = 0, jackpotProb = 0;
  const walk = (stops, p) => {
    if (stops.length === cab.reels) {
      const r = evaluate(cabinetId, stops);
      rtp += p * (r.multiplier + (r.isBonusRound ? BONUS.maxSmashes * avgSmash : 0));
      if (r.isJackpot) jackpotProb += p;
      return;
    }
    for (const s of syms) walk([...stops, s], p * w[s] / total);
  };
  walk([], 1);
  return { rtp, jackpotProb };
}
