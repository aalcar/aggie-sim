/**
 * UCU Aggie Bank — Savings Vault, 0% Fee ATM Deposits, 2% Mobile Wire Fee,
 * 0% Fee Anywhere AggiePay Withdrawals, 2.5% Daily APY Yield, and AggieReels Creator Payouts.
 */
import { CLOCK_CONFIG, DavisBus } from '../../contracts/WORLD_CONTRACT.js';
import { sharedWallet } from './wallet.js';
import { ATM_LOCATIONS, ATM_PROXIMITY_METERS, findNearestAtm } from '../world/atm_data.js';

const KEY = 'davisSim.bank.v1';
const APY_RATE = 0.025;
const INTEREST_CAP = 25000;
const MIN_INTEREST_BALANCE = 40;
const MAX_LEDGER = 12;
const CREATOR_PAYOUT_COOLDOWN_MS = 20000;
const ATM_SESSION_MS = 15000;

/**
 * @param {unknown} rawAmount
 * @param {number} maxAmount
 * @returns {number}
 */
function resolveRequestedAmount(rawAmount, maxAmount) {
  if (maxAmount <= 0) return 0;
  if (typeof rawAmount === 'string') {
    const token = rawAmount.trim().toUpperCase();
    if (token === 'MAX') return maxAmount;
    if (token === 'HALF') return Math.min(maxAmount, Math.max(1, Math.round(maxAmount * 0.5)));
  }
  const num = Number(rawAmount);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.min(maxAmount, Math.round(num)));
}

/**
 * @typedef {{
 *   ts: number,
 *   kind: string,
 *   amount: number,
 *   fee: number,
 *   balanceAfter: number,
 *   note: string,
 * }} BankLedgerEntry
 */

/**
 * @param {{
 *   bus?: import('./wallet.js').Bus,
 *   wallet?: ReturnType<typeof sharedWallet>,
 *   storage?: import('./wallet.js').KV | null,
 * }} [opts]
 */
export function createBank({
  bus = DavisBus,
  wallet = sharedWallet(),
  storage = globalThis.localStorage,
} = {}) {
  let saved = {};
  try {
    saved = JSON.parse(storage?.getItem(KEY) || '{}') || {};
  } catch {
    saved = {};
  }

  let balance = Number.isFinite(saved.balance) && saved.balance >= 0 ? Math.round(saved.balance) : 0;
  let totalInterestEarned =
    Number.isFinite(saved.totalInterestEarned) && saved.totalInterestEarned >= 0
      ? Math.round(saved.totalInterestEarned)
      : 0;
  let gameDayAccumS =
    Number.isFinite(saved.gameDayAccumS) && saved.gameDayAccumS >= 0 ? saved.gameDayAccumS : 0;

  /** @type {BankLedgerEntry[]} */
  const ledger = Array.isArray(saved.ledger)
    ? saved.ledger
        .filter((e) => e && typeof e === 'object' && Number.isFinite(e.amount))
        .slice(-MAX_LEDGER)
    : [];

  let px = 0;
  let pz = 0;
  let atAtmUntilMs = 0;
  /** @type {string | null} */
  let activeAtmId = null;
  let lastCreatorPayoutMs = 0;

  const toast = (text, tone = 'info') => bus.emit('toast', { text, tone });

  /** @param {BankLedgerEntry} entry */
  function pushLedger(entry) {
    ledger.push(entry);
    if (ledger.length > MAX_LEDGER) {
      ledger.splice(0, ledger.length - MAX_LEDGER);
    }
  }

  function save() {
    try {
      storage?.setItem(
        KEY,
        JSON.stringify({
          balance,
          totalInterestEarned,
          gameDayAccumS,
          ledger,
        }),
      );
    } catch {
      /* quota/private mode */
    }
  }

  function resolveAtmStatus() {
    const nearest = findNearestAtm(px, pz);
    const atmSessionActive = Date.now() < atAtmUntilMs;
    const withinRange = Boolean(nearest && nearest.dist <= ATM_PROXIMITY_METERS);
    const nearAtm = withinRange || atmSessionActive;

    let resolvedAtm = nearest ? nearest.atm : null;
    if (!withinRange && atmSessionActive && activeAtmId) {
      const matched = ATM_LOCATIONS.find((a) => a.id === activeAtmId);
      if (matched) resolvedAtm = matched;
    }

    return {
      nearAtm,
      nearestAtmId: resolvedAtm ? resolvedAtm.id : null,
      nearestAtmName: resolvedAtm ? resolvedAtm.name : null,
      nearestAtmDist: nearest ? Math.round(nearest.dist * 10) / 10 : null,
    };
  }

  let lastNearAtm = false;
  /** @type {string | null} */
  let lastNearestAtmId = null;
  {
    const initialStatus = resolveAtmStatus();
    lastNearAtm = initialStatus.nearAtm;
    lastNearestAtmId = initialStatus.nearestAtmId;
  }

  function getState() {
    const status = resolveAtmStatus();
    const dayS = CLOCK_CONFIG.realSecondsPerGameDay;
    const nextInterestSeconds =
      balance >= MIN_INTEREST_BALANCE ? Math.max(0, Math.ceil(dayS - gameDayAccumS)) : dayS;
    return {
      balance,
      totalInterestEarned,
      apyRate: APY_RATE,
      nearAtm: status.nearAtm,
      nearestAtmId: status.nearestAtmId,
      nearestAtmName: status.nearestAtmName,
      nearestAtmDist: status.nearestAtmDist,
      nextInterestSeconds,
      ledger: ledger.slice(),
      atms: ATM_LOCATIONS,
    };
  }

  function emitState() {
    const state = getState();
    lastNearAtm = state.nearAtm;
    lastNearestAtmId = state.nearestAtmId;
    bus.emit('bank:state', state);
  }

  /** @param {number} dt */
  function update(dt) {
    const safeDt = Math.max(0, Number.isFinite(dt) ? dt : 0);
    if (balance < MIN_INTEREST_BALANCE || safeDt <= 0) return;

    gameDayAccumS += safeDt;
    const dayS = CLOCK_CONFIG.realSecondsPerGameDay;
    if (gameDayAccumS < dayS) return;

    while (gameDayAccumS >= dayS && balance >= MIN_INTEREST_BALANCE) {
      gameDayAccumS -= dayS;
      const interest = Math.min(INTEREST_CAP, Math.max(1, Math.round(balance * APY_RATE)));
      balance += interest;
      totalInterestEarned += interest;
      pushLedger({
        ts: Date.now(),
        kind: 'INTEREST',
        amount: interest,
        fee: 0,
        balanceAfter: balance,
        note: 'Daily 2.5% APY Yield',
      });
      save();
      emitState();
      toast(`🏦 UCU Aggie Bank paid +$${interest.toLocaleString()} daily APY interest!`, 'good');
    }
  }

  const offs = [
    bus.on('player:move', (d) => {
      if (!Number.isFinite(d?.x) || !Number.isFinite(d?.z)) return;
      px = d.x;
      pz = d.z;
      const status = resolveAtmStatus();
      if (status.nearAtm !== lastNearAtm || status.nearestAtmId !== lastNearestAtmId) {
        emitState();
      }
    }),
    bus.on('bank:requestState', () => {
      emitState();
    }),
    bus.on('atm:open', (d) => {
      atAtmUntilMs = Date.now() + ATM_SESSION_MS;
      if (typeof d?.atmId === 'string' && ATM_LOCATIONS.some((a) => a.id === d.atmId)) {
        activeAtmId = d.atmId;
      }
      emitState();
    }),
    bus.on('bank:deposit', (d) => {
      const pocket = wallet.aggieBucks;
      const gross = resolveRequestedAmount(d?.amount, pocket);
      if (gross <= 0) {
        toast('No pocket AggieBucks available to deposit!', 'bad');
        return;
      }
      const status = resolveAtmStatus();
      const fee = status.nearAtm ? 0 : Math.max(1, Math.round(gross * 0.02));
      if (gross <= fee) {
        toast('Minimum mobile wire deposit is $2 (or 0% fee at any ATM)!', 'bad');
        return;
      }
      if (!wallet.spend(gross)) {
        toast('No pocket AggieBucks available to deposit!', 'bad');
        return;
      }
      const net = gross - fee;
      balance += net;
      const atmLabel = status.nearestAtmName || 'UCU Aggie Bank ATM';
      pushLedger({
        ts: Date.now(),
        kind: fee > 0 ? 'WIRE_DEPOSIT' : 'ATM_DEPOSIT',
        amount: net,
        fee,
        balanceAfter: balance,
        note: fee > 0 ? 'Mobile Wire Deposit (2% fee)' : `${atmLabel} (0% fee)`,
      });
      save();
      emitState();
      toast(
        fee > 0
          ? `📱 Wired $${net.toLocaleString()} to UCU Aggie Bank ($${fee.toLocaleString()} wire fee).`
          : `🏦 Deposited $${net.toLocaleString()} at ${atmLabel} (0% fee)!`,
        'good',
      );
    }),
    bus.on('bank:withdraw', (d) => {
      const amt = resolveRequestedAmount(d?.amount, balance);
      if (amt <= 0) {
        toast('UCU Aggie Bank balance is $0!', 'bad');
        return;
      }
      balance -= amt;
      wallet.add(amt);
      pushLedger({
        ts: Date.now(),
        kind: 'WITHDRAW',
        amount: amt,
        fee: 0,
        balanceAfter: balance,
        note: 'AggiePay 0% Fee Withdrawal',
      });
      save();
      emitState();
      toast(`💸 Withdrew $${amt.toLocaleString()} to pocket wallet (0% fee).`, 'good');
    }),
    bus.on('reels:creatorPayout', (d) => {
      const now = Date.now();
      if (now - lastCreatorPayoutMs < CREATOR_PAYOUT_COOLDOWN_MS) return;
      lastCreatorPayoutMs = now;
      const payout = Math.max(10, Math.min(100, Math.round(Number(d?.amount) || 50)));
      balance += payout;
      const title =
        typeof d?.title === 'string' && d.title.trim() ? d.title.trim() : 'AggieReels Creator Bonus';
      pushLedger({
        ts: now,
        kind: 'CREATOR_PAYOUT',
        amount: payout,
        fee: 0,
        balanceAfter: balance,
        note: title,
      });
      save();
      emitState();
      toast(`🎬 +$${payout} AggieReels Creator Payout deposited to UCU Bank!`, 'good');
    }),
    bus.on('admin:command', (d) => {
      const cmd = String(d?.cmd || '').toLowerCase();
      const args = Array.isArray(d?.args) ? d.args.map((a) => String(a)) : [];
      if (cmd === 'bank') {
        if ((args[0] || '').toLowerCase() === 'set' && args[1] !== undefined && args[1] !== '' && Number.isFinite(Number(args[1]))) {
          const target = Math.max(0, Math.min(999_999_999, Math.round(Number(args[1]))));
          balance = target;
          pushLedger({
            ts: Date.now(),
            kind: 'DIRECT_DEPOSIT',
            amount: target,
            fee: 0,
            balanceAfter: balance,
            note: 'Admin Balance Set',
          });
          save();
          emitState();
          toast(`[ADMIN] UCU Aggie Bank balance set to $${balance.toLocaleString()}! 🏦`, 'good');
        } else if (args[0] !== undefined && args[0] !== '' && Number.isFinite(Number(args[0])) && Number(args[0]) > 0) {
          const addAmt = Math.min(999_999_999, Math.round(Number(args[0])));
          balance += addAmt;
          pushLedger({
            ts: Date.now(),
            kind: 'DIRECT_DEPOSIT',
            amount: addAmt,
            fee: 0,
            balanceAfter: balance,
            note: 'Direct Deposit',
          });
          save();
          emitState();
          toast(`[ADMIN] Direct Deposit +$${addAmt.toLocaleString()} to UCU Aggie Bank! 🏦`, 'good');
        } else {
          bus.emit('phone:open', { tab: 'bank' });
        }
      } else if (cmd === 'atm') {
        const nearest = findNearestAtm(px, pz, { includeIndoor: false });
        if (nearest) {
          bus.emit('gps:pin', {
            id: nearest.atm.id,
            name: nearest.atm.name,
            x: nearest.atm.x,
            z: nearest.atm.z,
            tone: 'good',
          });
          toast(`📍 Pinned nearest ATM: ${nearest.atm.name} (${Math.round(nearest.dist)}m) — 0% fee!`, 'info');
        }
      } else if (cmd === 'reels' || cmd === 'shorts') {
        bus.emit('reels:open', {});
      }
    }),
  ];

  emitState();

  return {
    update,
    getState,
    emitState,
    dispose() {
      for (let i = 0; i < offs.length; i++) offs[i]();
    },
  };
}
