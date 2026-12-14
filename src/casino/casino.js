/**
 * Casino wiring: 'slots:spin' -> wallet -> 'slots:result', Register Smash bonus, Tercero Cow progressive pot
 * (P2P-shared via net relaying 'jackpot:contribute' / 'jackpot:won'), and the "+5 free spins" ad reward.
 */
import { DavisBus, SLOT_CABINETS, AD_PLACEMENTS } from '../../contracts/WORLD_CONTRACT.js';
import { spinReels, evaluate, BONUS, FREE_SPIN, JACKPOT_SEED } from './slots.js';
import { createTableGames } from './table_games.js';
import { sharedWallet } from '../crime/wallet.js';
import { EXTRA_PLACEMENTS } from '../ads/ad_manager.js';

const POT_KEY = 'davisSim.cowPot.v1';
const TIMED_KEY = 'davisSim.timedSpins.v1';

/**
 * @param {{ bus?: import('../crime/wallet.js').Bus, rng?: () => number, wallet?: ReturnType<typeof sharedWallet>,
 *   storage?: import('../crime/wallet.js').KV | null, setTimeoutFn?: (fn: () => void, ms: number) => any,
 *   clearTimeoutFn?: (id: any) => void, now?: () => number }} [opts]
 */
export function createCasino({
  bus = DavisBus, rng = Math.random, wallet = sharedWallet(), storage = globalThis.localStorage,
  setTimeoutFn = globalThis.setTimeout, clearTimeoutFn = globalThis.clearTimeout, now = Date.now,
} = {}) {
  const TIMED = EXTRA_PLACEMENTS.REWARDED_TIMED_SPINS;
  let lastTimed = Number(storage?.getItem(TIMED_KEY)) || 0;
  const timedReadyAt = () => lastTimed + TIMED.cooldownHours * 3600e3;
  let pot = Number(storage?.getItem(POT_KEY)) || JACKPOT_SEED;
  /** @type {{ cabinetId: string, bet: number, total: number, smashesLeft: number, timer: any } | null} */
  let bonus = null;
  const toast = (text, tone = 'info') => bus.emit('toast', { text, tone });
  const savePot = () => { try { storage?.setItem(POT_KEY, String(Math.round(pot))); } catch { /* ignore */ } };
  const emitPot = () => { savePot(); bus.emit('jackpot:update', { pot: Math.round(pot) }); };

  /** @param {{ cabinetId?: string, bet?: number, useFreeSpin?: boolean }} [req] */
  function spin({ cabinetId, bet, useFreeSpin } = {}) {
    // Untrusted bus input: unknown ids fall through to undefined and are rejected.
    const cab = cabinetId ? SLOT_CABINETS[/** @type {keyof typeof SLOT_CABINETS} */ (cabinetId)] : undefined;
    if (!cab || !cabinetId || bonus) return null;
    let boost = 1;
    if (useFreeSpin) {
      if (!wallet.useSpin()) { toast('No free spins left.', 'bad'); return null; }
      bet = cab.minBet * FREE_SPIN.betMultipleOfMin;
      boost = FREE_SPIN.payoutBoost;
    } else {
      bet = Math.round(Math.min(cab.maxBet, Math.max(cab.minBet, Number(bet) || cab.minBet)));
      if (!wallet.spend(bet)) {
        toast('Out of AggieBucks!', 'bad');
        bus.emit('ads:offer', { placementId: AD_PLACEMENTS.REWARDED_SLOT_SPINS.placementId, cabinetId });
        return null;
      }
    }

    if ('progressiveContributionRate' in cab && cab.progressiveContributionRate) {
      const amount = bet * cab.progressiveContributionRate;
      pot += amount;
      bus.emit('jackpot:contribute', { amount });
      emitPot();
    }

    const stops = spinReels(cabinetId, rng);
    const r = evaluate(cabinetId, stops);
    let payout = Math.round(bet * r.multiplier * boost);
    if (r.isJackpot) {
      payout = Math.round(pot);
      bus.emit('jackpot:won', { amount: payout });
      pot = JACKPOT_SEED;
      emitPot();
      bus.emit('achievement:unlock', { id: 'COW_JACKPOT', name: 'Tercero Cow Tipper Supreme' });
    }
    if (payout) wallet.add(payout);
    const result = { cabinetId, stops, payout, isJackpot: r.isJackpot, isBonusRound: r.isBonusRound, bet };
    bus.emit('slots:result', result);
    if (r.isBonusRound) startBonus(cabinetId, bet);
    return result;
  }

  function startBonus(cabinetId, bet) {
    bonus = { cabinetId, bet, total: 0, smashesLeft: BONUS.maxSmashes, timer: setTimeoutFn(endBonus, BONUS.durationSeconds * 1000) };
    bus.emit('slots:bonus', { cabinetId, bet, durationSeconds: BONUS.durationSeconds, maxSmashes: BONUS.maxSmashes });
  }

  function smash() {
    if (!bonus || bonus.smashesLeft <= 0) return;
    const m = BONUS.smashMultipliers[Math.floor(rng() * BONUS.smashMultipliers.length)];
    const award = bonus.bet * m;
    bonus.total += award; bonus.smashesLeft--;
    wallet.add(award); // credit per smash so a closed tab never eats winnings
    bus.emit('slots:bonusSmashResult', { award, total: bonus.total, smashesLeft: bonus.smashesLeft });
    if (!bonus.smashesLeft) endBonus();
  }

  function endBonus() {
    if (!bonus) return;
    clearTimeoutFn(bonus.timer);
    bus.emit('slots:bonusEnd', { total: bonus.total });
    bonus = null;
  }

  const offs = [
    bus.on('slots:spin', spin),
    bus.on('slots:bonusSmash', smash),
    bus.on('casino:tableAction', (d) => {
      const snap = tableGames.dispatch(d);
      bus.emit('casino:tableState', snap);
      if (d?.game === 'DERBY' && d?.action === 'START_RACE' && snap.derby.lastBet > 0) {
        bus.emit('casino:derbyResult', {
          raceId: snap.derby.raceId,
          mode: snap.derby.mode,
          bet: snap.derby.lastBet,
          payout: snap.derby.lastPayout,
          won: snap.derby.lastPayout > 0,
        });
      }
      if (d?.game === 'PLINKO' && d?.action === 'DROP' && snap.plinko.lastTotalBet > 0) {
        bus.emit('casino:plinkoResult', {
          dropBatchId: snap.plinko.dropBatchId,
          count: snap.plinko.lastDrops.length,
          totalBet: snap.plinko.lastTotalBet,
          totalPayout: snap.plinko.lastTotalPayout,
          bestMultiplier: snap.plinko.bestMultiplier,
        });
      }
    }),
    bus.on('perks:grantSpins', (d) => {
      const n = Math.max(1, Math.min(10, Math.round(Number(d?.spins) || 0)));
      wallet.addSpins(n);
      toast(`🏆 Trophy VIP Perk: +${n} Daily Free Spins claimed!`, 'good');
    }),
    bus.on('casino:requestState', () => {
      bus.emit('casino:tableState', tableGames.getSnapshot(''));
    }),
    bus.on('jackpot:remoteContribute', (d) => {
      const a = Number(d?.amount);
      // Trust boundary: peers are untrusted. Cap to what one max-bet spin can add.
      if (a > 0 && a <= SLOT_CABINETS.COW_JACKPOT.maxBet * SLOT_CABINETS.COW_JACKPOT.progressiveContributionRate) { pot += a; emitPot(); }
    }),
    bus.on('jackpot:remoteWon', (d) => {
      pot = JACKPOT_SEED; emitPot();
      const amt = Math.round(Number(d?.amount) || 0);
      toast(`Someone just hit the Tercero Cow Jackpot${amt ? ` for $${amt.toLocaleString()}` : ''}! 🐄`, 'good');
    }),
    bus.on('slots:open', (d) => {
      if (now() >= timedReadyAt()) bus.emit('ads:offer', { placementId: TIMED.placementId, cabinetId: d?.cabinetId });
    }),
    bus.on('ads:rewarded', (d) => {
      if (d?.placementId !== TIMED.placementId || now() < timedReadyAt()) return;
      lastTimed = now();
      try { storage?.setItem(TIMED_KEY, String(lastTimed)); } catch { /* ignore */ }
      wallet.addSpins(TIMED.rewardSpins);
      toast(`+${TIMED.rewardSpins} free spins. Next batch in ${TIMED.cooldownHours}h.`, 'good');
    }),
    bus.on('ads:rewarded', (d) => {
      const p = AD_PLACEMENTS.REWARDED_SLOT_SPINS;
      if (d?.placementId !== p.placementId) return;
      wallet.addSpins(p.rewardSpins);
      wallet.add(p.rewardAggieBucks);
      toast(`+${p.rewardSpins} free spins & $${p.rewardAggieBucks}!`, 'good');
    }),
    bus.on('admin:command', (d) => {
      const cmd = String(d?.cmd || '').toLowerCase();
      if (cmd !== 'jackpot' && cmd !== 'pot') return;
      const raw = Number(d?.args?.[0]);
      pot = Math.max(1000, Math.min(100_000_000, Math.round(Number.isFinite(raw) && raw > 0 ? raw : 100000)));
      emitPot();
      toast(`[ADMIN] Tercero Cow Jackpot set to $${pot.toLocaleString()}! 🐄`, 'good');
    }),
  ];
  const tableGames = createTableGames({
    rng,
    wallet,
    onWager: (wager) => {
      const amount = Math.min(20, Math.max(1, Math.round(wager * 0.02)));
      pot += amount;
      bus.emit('jackpot:contribute', { amount });
      emitPot();
    },
    onBroke: (gameId) => {
      toast('Out of AggieBucks!', 'bad');
      bus.emit('ads:offer', { placementId: AD_PLACEMENTS.REWARDED_SLOT_SPINS.placementId, cabinetId: gameId });
    },
    onToast: toast,
  });

  emitPot();

  return { spin, smash, tableGames, get timedSpinsReadyAt() { return timedReadyAt(); }, get pot() { return pot; }, get bonus() { return bonus; }, dispose() { offs.forEach((f) => f()); } };
}

export const startCasino = () => createCasino();
