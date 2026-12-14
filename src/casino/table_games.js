/**
 * Pure Casino Table & Arcade Game Engine for the Silo Sub-Basement Speakeasy:
 *  - Aggie 21 Blackjack (3:2 Blackjack, Hit, Stand, Double Down, Split, Surrender, S17)
 *  - Silo Poker: Casino Texas Hold'em & 5-Card Jacks-or-Better Video Poker
 *  - Gunrock European Roulette (Single-Zero 0-36, 35:1 inside + outside bets)
 *  - Cowbell High-Low Craps Dice
 *  - Tercero Methane Multiplier Crash (Real-time curve + auto/manual cashout)
 *
 * Pure ES module (no DOM, no Three.js) — safely testable in Node & browser.
 */

export const ROULETTE_WHEEL_ORDER = Object.freeze([
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10,
  5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
]);

export const ROULETTE_RED_NUMS = new Set([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
]);

export const PLINKO_MULTIPLIERS = Object.freeze({
  8: Object.freeze({
    LOW: Object.freeze([5.6, 2.1, 1.1, 1.0, 0.5, 1.0, 1.1, 2.1, 5.6]),
    MEDIUM: Object.freeze([13, 3.0, 1.3, 0.7, 0.4, 0.7, 1.3, 3.0, 13]),
    HIGH: Object.freeze([29, 4.0, 1.5, 0.3, 0.2, 0.3, 1.5, 4.0, 29]),
  }),
  12: Object.freeze({
    LOW: Object.freeze([10, 3.0, 1.6, 1.4, 1.1, 1.0, 0.5, 1.0, 1.1, 1.4, 1.6, 3.0, 10]),
    MEDIUM: Object.freeze([33, 11, 4.0, 2.0, 1.1, 0.6, 0.3, 0.6, 1.1, 2.0, 4.0, 11, 33]),
    HIGH: Object.freeze([170, 24, 8.1, 2.0, 0.7, 0.2, 0.2, 0.2, 0.7, 2.0, 8.1, 24, 170]),
  }),
  16: Object.freeze({
    LOW: Object.freeze([16, 9.0, 2.0, 1.4, 1.4, 1.2, 1.1, 1.0, 0.5, 1.0, 1.1, 1.2, 1.4, 1.4, 2.0, 9.0, 16]),
    MEDIUM: Object.freeze([110, 41, 10, 5.0, 3.0, 1.5, 1.0, 0.5, 0.3, 0.5, 1.0, 1.5, 3.0, 5.0, 10, 41, 110]),
    HIGH: Object.freeze([1000, 130, 26, 9.0, 4.0, 2.0, 0.2, 0.2, 0.2, 0.2, 0.2, 2.0, 4.0, 9.0, 26, 130, 1000]),
  }),
});

const SUITS = Object.freeze(['♠', '♥', '♦', '♣']);
const RANK_LABELS = Object.freeze({
  2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7', 8: '8', 9: '9',
  10: '10', 11: 'J', 12: 'Q', 13: 'K', 14: 'A',
});

/** @typedef {{ rank: number, label: string, suit: string, color: 'red' | 'black', id: string }} Card */

/**
 * Create a shuffled `decks`-deck 52-card shoe using Fisher-Yates.
 * @param {() => number} [rng]
 * @param {number} [decks]
 * @returns {Card[]}
 */
export function createDeck(rng = Math.random, decks = 1) {
  /** @type {Card[]} */
  const cards = [];
  for (let d = 0; d < decks; d++) {
    for (let s = 0; s < SUITS.length; s++) {
      const suit = SUITS[s];
      const color = (suit === '♥' || suit === '♦') ? 'red' : 'black';
      for (let rank = 2; rank <= 14; rank++) {
        const label = RANK_LABELS[/** @type {keyof typeof RANK_LABELS} */ (rank)];
        cards.push({ rank, label, suit, color, id: `${label}${suit}` });
      }
    }
  }
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = cards[i];
    cards[i] = cards[j];
    cards[j] = tmp;
  }
  return cards;
}

/**
 * Evaluate a Blackjack hand total.
 * @param {Card[]} cards
 */
export function blackjackHandValue(cards) {
  let total = 0;
  let aces = 0;
  for (let i = 0; i < cards.length; i++) {
    const r = cards[i].rank;
    if (r === 14) {
      total += 11;
      aces += 1;
    } else if (r >= 10) {
      total += 10;
    } else {
      total += r;
    }
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }
  return {
    total,
    soft: aces > 0,
    isBlackjack: cards.length === 2 && total === 21,
    isBust: total > 21,
  };
}

/**
 * Numerical Blackjack rank value for split comparison (all 10/J/Q/K equal 10).
 * @param {Card} card
 */
function bjSplitGroup(card) {
  return card.rank === 14 ? 11 : Math.min(10, card.rank);
}

/**
 * Evaluate a 5-card poker hand (supports Ace-low straight A-2-3-4-5).
 * @param {Card[]} cards5
 * @returns {{ rankCategory: number, name: string, tiebreakers: number[], isJacksOrBetter: boolean }}
 */
export function evaluate5CardPoker(cards5) {
  const ranks = cards5.map((c) => c.rank).toSorted((a, b) => b - a);
  const suits = cards5.map((c) => c.suit);
  const isFlush = suits.every((s) => s === suits[0]);

  /** @type {Map<number, number>} */
  const counts = new Map();
  for (let i = 0; i < ranks.length; i++) {
    counts.set(ranks[i], (counts.get(ranks[i]) || 0) + 1);
  }
  const groups = [...counts.entries()].toSorted((a, b) => (b[1] - a[1]) || (b[0] - a[0]));

  let isStraight = false;
  let straightHigh = 0;
  if (groups.length === 5) {
    if (ranks[0] - ranks[4] === 4) {
      isStraight = true;
      straightHigh = ranks[0];
    } else if (ranks[0] === 14 && ranks[1] === 5 && ranks[2] === 4 && ranks[3] === 3 && ranks[4] === 2) {
      isStraight = true;
      straightHigh = 5;
    }
  }

  if (isFlush && isStraight) {
    if (straightHigh === 14) {
      return { rankCategory: 9, name: 'Royal Flush', tiebreakers: [14], isJacksOrBetter: true };
    }
    return { rankCategory: 8, name: 'Straight Flush', tiebreakers: [straightHigh], isJacksOrBetter: true };
  }
  if (groups[0][1] === 4) {
    return { rankCategory: 7, name: 'Four of a Kind', tiebreakers: [groups[0][0], groups[1][0]], isJacksOrBetter: true };
  }
  if (groups[0][1] === 3 && groups[1][1] === 2) {
    return { rankCategory: 6, name: 'Full House', tiebreakers: [groups[0][0], groups[1][0]], isJacksOrBetter: true };
  }
  if (isFlush) {
    return { rankCategory: 5, name: 'Flush', tiebreakers: ranks, isJacksOrBetter: true };
  }
  if (isStraight) {
    return { rankCategory: 4, name: 'Straight', tiebreakers: [straightHigh], isJacksOrBetter: true };
  }
  if (groups[0][1] === 3) {
    return {
      rankCategory: 3,
      name: 'Three of a Kind',
      tiebreakers: [groups[0][0], groups[1][0], groups[2][0]],
      isJacksOrBetter: true,
    };
  }
  if (groups[0][1] === 2 && groups[1][1] === 2) {
    return {
      rankCategory: 2,
      name: 'Two Pair',
      tiebreakers: [groups[0][0], groups[1][0], groups[2][0]],
      isJacksOrBetter: true,
    };
  }
  if (groups[0][1] === 2) {
    const pairRank = groups[0][0];
    const isJacksOrBetter = pairRank >= 11;
    return {
      rankCategory: 1,
      name: isJacksOrBetter ? `Pair of ${RANK_LABELS[/** @type {keyof typeof RANK_LABELS} */ (pairRank)]}s` : 'Low Pair',
      tiebreakers: [pairRank, groups[1][0], groups[2][0], groups[3][0]],
      isJacksOrBetter,
    };
  }
  return { rankCategory: 0, name: `${RANK_LABELS[/** @type {keyof typeof RANK_LABELS} */ (ranks[0])]} High`, tiebreakers: ranks, isJacksOrBetter: false };
}

/**
 * Compare two evaluated poker hands: returns 1 if `a > b`, -1 if `a < b`, 0 on exact tie.
 * @param {{ rankCategory: number, tiebreakers: number[] }} a
 * @param {{ rankCategory: number, tiebreakers: number[] }} b
 */
export function comparePokerHands(a, b) {
  if (a.rankCategory !== b.rankCategory) return a.rankCategory > b.rankCategory ? 1 : -1;
  const len = Math.max(a.tiebreakers.length, b.tiebreakers.length);
  for (let i = 0; i < len; i++) {
    const va = a.tiebreakers[i] || 0;
    const vb = b.tiebreakers[i] || 0;
    if (va !== vb) return va > vb ? 1 : -1;
  }
  return 0;
}

/**
 * Evaluate the best 5-card hand from 5..7 cards.
 * @param {Card[]} cards
 */
export function evaluateBest5Of7(cards) {
  const n = cards.length;
  if (n === 5) return evaluate5CardPoker(cards);
  /** @type {ReturnType<typeof evaluate5CardPoker> | null} */
  let best = null;
  for (let a = 0; a < n - 4; a++) {
    for (let b = a + 1; b < n - 3; b++) {
      for (let c = b + 1; c < n - 2; c++) {
        for (let d = c + 1; d < n - 1; d++) {
          for (let e = d + 1; e < n; e++) {
            const ev = evaluate5CardPoker([cards[a], cards[b], cards[c], cards[d], cards[e]]);
            if (!best || comparePokerHands(ev, best) > 0) best = ev;
          }
        }
      }
    }
  }
  return best || evaluate5CardPoker(cards.slice(0, 5));
}

/**
 * Suggest intuitive holds (pair+, 4 to flush) for 5-card Draw Video Poker UI hint.
 * @param {Card[]} cards5
 * @returns {boolean[]}
 */
function suggestDrawHolds(cards5) {
  /** @type {Map<number, number[]>} */
  const byRank = new Map();
  /** @type {Map<string, number[]>} */
  const bySuit = new Map();
  for (let i = 0; i < cards5.length; i++) {
    const r = cards5[i].rank;
    const s = cards5[i].suit;
    if (!byRank.has(r)) byRank.set(r, []);
    byRank.get(r)?.push(i);
    if (!bySuit.has(s)) bySuit.set(s, []);
    bySuit.get(s)?.push(i);
  }
  const ev = evaluate5CardPoker(cards5);
  if (ev.rankCategory >= 4) return [true, true, true, true, true];
  const holds = [false, false, false, false, false];
  let anyPair = false;
  for (const idxs of byRank.values()) {
    if (idxs.length >= 2) {
      anyPair = true;
      for (const idx of idxs) holds[idx] = true;
    }
  }
  if (anyPair) return holds;
  for (const idxs of bySuit.values()) {
    if (idxs.length === 4) {
      for (const idx of idxs) holds[idx] = true;
      return holds;
    }
  }
  for (let i = 0; i < cards5.length; i++) {
    if (cards5[i].rank >= 11) holds[i] = true;
  }
  return holds;
}

const HOLDEM_ANTE_BONUS = Object.freeze({ 3: 1, 4: 2, 5: 3, 6: 5, 7: 15, 8: 40, 9: 100 });
const DRAW_PAYTABLE_MULT = Object.freeze({ 9: 250, 8: 50, 7: 25, 6: 9, 5: 6, 4: 4, 3: 3, 2: 2 });

/** @typedef {{ id: number, name: string, odds: number, color: string, emoji: string }} DerbyRunner */

export const DERBY_ROSTERS = Object.freeze({
  COW: Object.freeze([
    Object.freeze({ id: 1, name: 'Gunrock Gold', odds: 2.4, color: '#ffbf00', emoji: '🐄' }),
    Object.freeze({ id: 2, name: 'Methane Rocket', odds: 3.2, color: '#00e5ff', emoji: '🐮' }),
    Object.freeze({ id: 3, name: 'Bessie 777', odds: 4.5, color: '#f43f5e', emoji: '🐮' }),
    Object.freeze({ id: 4, name: 'Arboretum Belle', odds: 6.5, color: '#34d399', emoji: '🐄' }),
    Object.freeze({ id: 5, name: 'Silo Tank', odds: 10, color: '#a78bfa', emoji: '🐂' }),
    Object.freeze({ id: 6, name: 'Sleepy Heifer', odds: 15, color: '#fb923c', emoji: '🐄' }),
  ]),
  DACHSHUND: Object.freeze([
    Object.freeze({ id: 1, name: 'Bratwurst Bolt', odds: 2.4, color: '#ffbf00', emoji: '🐕' }),
    Object.freeze({ id: 2, name: 'Mustard Missile', odds: 3.2, color: '#facc15', emoji: '🌭' }),
    Object.freeze({ id: 3, name: 'Pretzel Torpedo', odds: 4.5, color: '#fb7185', emoji: '🐕' }),
    Object.freeze({ id: 4, name: 'Cheddar Bullet', odds: 6.5, color: '#34d399', emoji: '🐶' }),
    Object.freeze({ id: 5, name: 'Longboi Louie', odds: 10, color: '#38bdf8', emoji: '🐕' }),
    Object.freeze({ id: 6, name: 'Naptime Noodle', odds: 15, color: '#c084fc', emoji: '🌭' }),
  ]),
});

/**
 * Sample a weighted permutation of runner IDs [1st..6th] using 1 / odds weights.
 * @param {readonly DerbyRunner[]} runners
 * @param {() => number} [rng]
 * @returns {number[]}
 */
export function sampleDerbyOrder(runners, rng = Math.random) {
  const pool = runners.map((r) => ({ id: r.id, w: 1 / Math.max(1.01, r.odds) }));
  /** @type {number[]} */
  const order = [];
  while (pool.length > 0) {
    let totalW = 0;
    for (let i = 0; i < pool.length; i++) totalW += pool[i].w;
    let roll = rng() * totalW;
    let pickedIdx = pool.length - 1;
    for (let i = 0; i < pool.length; i++) {
      roll -= pool[i].w;
      if (roll <= 0) {
        pickedIdx = i;
        break;
      }
    }
    order.push(pool[pickedIdx].id);
    pool.splice(pickedIdx, 1);
  }
  return order;
}

/**
 * Build 6 normalized 12-point progression curves (0..1) keyed by lane index (0..5),
 * ordered at the finish line by finish rank with mid-race underdog surges.
 * @param {number[]} finishOrder
 * @param {readonly DerbyRunner[]} runners
 * @param {() => number} [rng]
 * @returns {number[][]}
 */
function buildDerbyKeyframes(finishOrder, runners, rng = Math.random) {
  const finishTargets = [1.0, 0.95, 0.9, 0.85, 0.8, 0.75];
  return runners.map((runner) => {
    const rank = Math.max(0, finishOrder.indexOf(runner.id));
    const end = finishTargets[rank] ?? 0.75;
    const isUnderdog = runner.odds >= 6.5;
    const paceExp = rank === 0
      ? 1.05 + rng() * 0.25
      : (isUnderdog ? 0.76 + rng() * 0.2 : 0.88 + rng() * 0.3);
    const surgeAmp = (isUnderdog || rank > 0 ? 0.09 : 0.04) * (0.6 + rng() * 0.7);
    const curve = [0];
    let prev = 0;
    for (let step = 1; step <= 10; step++) {
      const u = step / 11;
      const base = Math.pow(u, paceExp) * end;
      const surge = Math.sin(u * Math.PI) * surgeAmp + (rng() - 0.45) * 0.025;
      const maxAllowed = end - (11 - step) * 0.012;
      const val = Math.max(prev, Math.min(maxAllowed, base + surge));
      const rounded = Number(val.toFixed(4));
      curve.push(rounded);
      prev = rounded;
    }
    curve.push(end);
    return curve;
  });
}

/**
 * Generate lively race commentary from the finish order.
 * @param {'COW' | 'DACHSHUND'} mode
 * @param {number[]} finishOrder
 * @param {readonly DerbyRunner[]} runners
 * @param {() => number} [rng]
 * @returns {string}
 */
function buildDerbyCallout(mode, finishOrder, runners, rng = Math.random) {
  const first = runners.find((r) => r.id === finishOrder[0]) || runners[0];
  const second = runners.find((r) => r.id === finishOrder[1]) || runners[1];
  const lines = mode === 'COW'
    ? [
      `💨 ${first.name} hit the turf jets down the backstretch!`,
      `🔥 ${first.name} edged out ${second.name} at the brass wire!`,
      `🐄 ${first.name} stampeded past ${second.name} for the crown!`,
    ]
    : [
      `💨 ${first.name} hit the turf jets down the backstretch!`,
      `🌭 ${first.name} stretched a nose past ${second.name} at the wire!`,
      `🐕 ${first.name} zoomed ahead of ${second.name} for Picnic Day glory!`,
    ];
  return lines[Math.floor(rng() * lines.length)] || lines[0];
}

const clampBet = (raw, min, max) => Math.round(Math.min(max, Math.max(min, Number(raw) || min)));

function evaluateRouletteBet(b, pocket) {
  const amt = Math.max(0, Math.round(Number(b?.amount) || 0));
  if (!amt) return 0;
  const isRed = ROULETTE_RED_NUMS.has(pocket);
  const isBlack = pocket > 0 && !isRed;
  switch (b?.kind) {
    case 'number':
      return Number(b?.value) === pocket ? amt * 36 : 0;
    case 'red':
      return isRed ? amt * 2 : 0;
    case 'black':
      return isBlack ? amt * 2 : 0;
    case 'even':
      return pocket > 0 && pocket % 2 === 0 ? amt * 2 : 0;
    case 'odd':
      return pocket % 2 === 1 ? amt * 2 : 0;
    case 'low':
      return pocket >= 1 && pocket <= 18 ? amt * 2 : 0;
    case 'high':
      return pocket >= 19 && pocket <= 36 ? amt * 2 : 0;
    case 'dozen1':
      return pocket >= 1 && pocket <= 12 ? amt * 3 : 0;
    case 'dozen2':
      return pocket >= 13 && pocket <= 24 ? amt * 3 : 0;
    case 'dozen3':
      return pocket >= 25 && pocket <= 36 ? amt * 3 : 0;
    case 'col1':
      return pocket > 0 && pocket % 3 === 1 ? amt * 3 : 0;
    case 'col2':
      return pocket > 0 && pocket % 3 === 2 ? amt * 3 : 0;
    case 'col3':
      return pocket > 0 && pocket % 3 === 0 ? amt * 3 : 0;
    default:
      return 0;
  }
}

function evaluateDiceBet(b, d1, d2) {
  const amt = Math.max(0, Math.round(Number(b?.amount) || 0));
  if (!amt) return 0;
  const sum = d1 + d2;
  switch (b?.kind) {
    case 'under7':
      return sum < 7 ? Math.round(amt * 2.3) : 0;
    case 'lucky7':
      return sum === 7 ? Math.round(amt * 5.5) : 0;
    case 'over7':
      return sum > 7 ? Math.round(amt * 2.3) : 0;
    case 'field':
      if (sum === 2) return amt * 3;
      if (sum === 12) return amt * 4;
      return (sum === 3 || sum === 4 || sum === 9 || sum === 10 || sum === 11) ? amt * 2 : 0;
    case 'hardways':
      return (d1 === d2 && d1 >= 2 && d1 <= 5) ? amt * 8 : 0;
    case 'boxcars_snake':
      return (sum === 2 || sum === 12) ? amt * 32 : 0;
    default:
      return 0;
  }
}

/**
 * Create the unified Silo Speakeasy Table & Arcade Games controller.
 * @param {{
 *   rng?: () => number,
 *   wallet: { readonly aggieBucks: number, add(n: number): void, spend(n: number): boolean },
 *   onWager?: (amount: number, gameId: string) => void,
 *   onBroke?: (gameId: string) => void,
 *   onToast?: (text: string, tone?: 'info' | 'good' | 'bad') => void,
 * }} opts
 */
export function createTableGames({ rng = Math.random, wallet, onWager, onBroke, onToast }) {
  /** @param {number} amount @param {string} gameId */
  function spendOrBroke(amount, gameId) {
    if (!wallet.spend(amount)) {
      onBroke?.(gameId);
      return false;
    }
    onWager?.(amount, gameId);
    return true;
  }

  // ---------------- 1. BLACKJACK ----------------
  /** @type {Card[]} */
  let bjShoe = [];
  const drawBjCard = () => {
    if (bjShoe.length < 52) bjShoe = createDeck(rng, 6);
    return /** @type {Card} */ (bjShoe.pop());
  };

  /**
   * @type {{
   *   phase: 'IDLE' | 'PLAYER_TURN' | 'SETTLED',
   *   hands: Array<{ cards: Card[], bet: number, doubled: boolean, surrendered: boolean, splitAce: boolean, outcome: string, payout: number }>,
   *   activeHandIdx: number,
   *   dealerCards: Card[],
   *   message: string,
   *   lastBet: number,
   *   totalPayout: number,
   * }}
   */
  const bj = {
    phase: 'IDLE',
    hands: [],
    activeHandIdx: 0,
    dealerCards: [],
    message: 'Place your wager and hit DEAL for Aggie 21!',
    lastBet: 25,
    totalPayout: 0,
  };

  function settleBlackjackRound() {
    const dealerNeeded = bj.hands.some((h) => !h.surrendered && !blackjackHandValue(h.cards).isBust && !blackjackHandValue(h.cards).isBlackjack);
    if (dealerNeeded) {
      while (blackjackHandValue(bj.dealerCards).total < 17) {
        bj.dealerCards.push(drawBjCard());
      }
    }
    const dealerEval = blackjackHandValue(bj.dealerCards);
    let totalPay = 0;
    const parts = [];
    for (let i = 0; i < bj.hands.length; i++) {
      const h = bj.hands[i];
      const pEval = blackjackHandValue(h.cards);
      const isNatural = bj.hands.length === 1 && h.cards.length === 2 && pEval.isBlackjack;
      if (h.surrendered) {
        const ref = Math.floor(h.bet * 0.5);
        h.outcome = 'SURRENDER';
        h.payout = ref;
        totalPay += ref;
        parts.push(`Surrendered (+$${ref})`);
      } else if (pEval.isBust) {
        h.outcome = 'BUST';
        h.payout = 0;
        parts.push('Bust');
      } else if (isNatural && !dealerEval.isBlackjack) {
        const pay = Math.round(h.bet * 2.5);
        h.outcome = 'BLACKJACK';
        h.payout = pay;
        totalPay += pay;
        parts.push(`BLACKJACK 3:2! +$${pay}`);
      } else if (dealerEval.isBlackjack && !isNatural) {
        h.outcome = 'LOSE';
        h.payout = 0;
        parts.push('Dealer Blackjack');
      } else if (dealerEval.isBust || pEval.total > dealerEval.total) {
        const pay = h.bet * 2;
        h.outcome = 'WIN';
        h.payout = pay;
        totalPay += pay;
        parts.push(`Win +$${pay}`);
      } else if (pEval.total === dealerEval.total) {
        h.outcome = 'PUSH';
        h.payout = h.bet;
        totalPay += h.bet;
        parts.push(`Push ($${h.bet})`);
      } else {
        h.outcome = 'LOSE';
        h.payout = 0;
        parts.push('Dealer Wins');
      }
    }
    if (totalPay > 0) wallet.add(totalPay);
    bj.phase = 'SETTLED';
    bj.totalPayout = totalPay;
    bj.message = `${parts.join(' · ')} (Dealer ${dealerEval.total}${dealerEval.isBust ? ' Bust' : ''})`;
  }

  function advanceBjHandOrSettle() {
    while (bj.activeHandIdx < bj.hands.length) {
      const cur = bj.hands[bj.activeHandIdx];
      const val = blackjackHandValue(cur.cards);
      if (cur.surrendered || cur.splitAce || val.total >= 21) {
        bj.activeHandIdx += 1;
      } else {
        return;
      }
    }
    settleBlackjackRound();
  }

  function bjSnapshot() {
    const hideHole = bj.phase === 'PLAYER_TURN';
    const dealerVisibleCards = hideHole && bj.dealerCards.length >= 2
      ? [bj.dealerCards[0], { ...bj.dealerCards[1], rank: 0, label: '?', suit: '?', hidden: true }]
      : bj.dealerCards.map((c) => ({ ...c, hidden: false }));
    const dealerEval = hideHole && bj.dealerCards.length >= 1
      ? blackjackHandValue([bj.dealerCards[0]])
      : blackjackHandValue(bj.dealerCards);
    const active = bj.hands[bj.activeHandIdx] || null;
    const canAct = bj.phase === 'PLAYER_TURN' && Boolean(active);
    const canDouble = canAct && active.cards.length === 2 && !active.splitAce && wallet.aggieBucks >= active.bet;
    const canSplit = canAct
      && bj.hands.length === 1
      && active.cards.length === 2
      && bjSplitGroup(active.cards[0]) === bjSplitGroup(active.cards[1])
      && wallet.aggieBucks >= active.bet;
    const canSurrender = canAct && bj.hands.length === 1 && active.cards.length === 2;
    return {
      phase: bj.phase,
      activeHandIdx: bj.activeHandIdx,
      lastBet: bj.lastBet,
      totalPayout: bj.totalPayout,
      message: bj.message,
      dealerCards: dealerVisibleCards,
      dealerTotal: dealerEval.total,
      dealerHoleHidden: hideHole,
      hands: bj.hands.map((h) => ({
        cards: h.cards,
        bet: h.bet,
        doubled: h.doubled,
        outcome: h.outcome,
        payout: h.payout,
        ...blackjackHandValue(h.cards),
      })),
      canDouble,
      canSplit,
      canSurrender,
    };
  }

  // ---------------- 2. SILO POKER (HOLDEM + 5-CARD DRAW) ----------------
  /** @type {{ mode: 'HOLDEM' | 'DRAW', holdem: any, draw: any }} */
  const poker = {
    mode: 'HOLDEM',
    holdem: {
      stage: 'IDLE',
      ante: 25,
      playBet: 0,
      deck: /** @type {Card[]} */ ([]),
      playerHole: /** @type {Card[]} */ ([]),
      dealerHole: /** @type {Card[]} */ ([]),
      community: /** @type {Card[]} */ ([]),
      playerBestName: '',
      dealerBestName: '',
      outcome: '',
      payout: 0,
      message: "Ante up & see the Flop in Silo Texas Hold'em!",
    },
    draw: {
      stage: 'IDLE',
      bet: 25,
      deck: /** @type {Card[]} */ ([]),
      cards: /** @type {Card[]} */ ([]),
      held: [false, false, false, false, false],
      suggestedHeld: [false, false, false, false, false],
      handName: '',
      outcome: '',
      payout: 0,
      message: 'Deal 5 cards — Hold winners & Draw for Royal Flush (250x)!',
    },
  };

  function holdemSnapshot() {
    const h = poker.holdem;
    const hideDealer = h.stage === 'FLOP';
    return {
      stage: h.stage,
      ante: h.ante,
      playBet: h.playBet,
      playerHole: h.playerHole,
      dealerHole: hideDealer
        ? h.dealerHole.map((c) => ({ ...c, rank: 0, label: '?', suit: '?', hidden: true }))
        : h.dealerHole.map((c) => ({ ...c, hidden: false })),
      community: h.community,
      playerBestName: h.playerHole.length && h.community.length >= 3
        ? evaluateBest5Of7([...h.playerHole, ...h.community]).name
        : h.playerBestName,
      dealerBestName: h.dealerBestName,
      outcome: h.outcome,
      payout: h.payout,
      canRaise2x: h.stage === 'FLOP' && wallet.aggieBucks >= h.ante * 2,
      canCall1x: h.stage === 'FLOP' && wallet.aggieBucks >= h.ante,
      message: h.message,
    };
  }

  function drawSnapshot() {
    const d = poker.draw;
    return {
      stage: d.stage,
      bet: d.bet,
      cards: d.cards,
      held: [...d.held],
      suggestedHeld: [...d.suggestedHeld],
      handName: d.handName,
      outcome: d.outcome,
      payout: d.payout,
      message: d.message,
    };
  }

  // ---------------- 3. ROULETTE & 4. DICE & 5. CRASH ----------------
  /** @type {{ lastNumber: number | null, lastColor: string, history: Array<{ n: number, color: string }>, totalBet: number, payout: number, message: string }} */
  const roulette = {
    lastNumber: null,
    lastColor: 'green',
    history: [],
    totalBet: 0,
    payout: 0,
    message: 'Pick numbers, Red/Black, Even/Odd, or Dozens and SPIN!',
  };

  /** @type {{ dice: [number, number] | null, sum: number | null, history: number[], totalBet: number, payout: number, message: string }} */
  const diceState = {
    dice: null,
    sum: null,
    history: [],
    totalBet: 0,
    payout: 0,
    message: 'Wager Under 7, Lucky 7, Over 7, Field, Hardways, or Snake/Boxcars!',
  };

  let nextCrashId = 1;
  /** @type {{ id: number, status: 'IDLE' | 'FLYING' | 'CASHED_OUT' | 'CRASHED', bet: number, autoCashout: number, crashAt: number, mult: number, payout: number, history: number[], message: string }} */
  const crash = {
    id: 0,
    status: 'IDLE',
    bet: 25,
    autoCashout: 2.0,
    crashAt: 0,
    mult: 1.0,
    payout: 0,
    history: [],
    message: 'Launch the Tercero Cow Rocket and cash out before it pops!',
  };

  function crashPublicSnapshot() {
    return {
      id: crash.id,
      status: crash.status,
      bet: crash.bet,
      autoCashout: crash.autoCashout,
      mult: crash.mult,
      payout: crash.payout,
      crashAt: crash.status === 'FLYING' ? null : crash.crashAt,
      history: [...crash.history],
      message: crash.message,
    };
  }

  // ---------------- 6. TERCERO & PICNIC DAY DERBY ----------------
  /**
   * @type {{
   *   mode: 'COW' | 'DACHSHUND',
   *   runners: DerbyRunner[],
   *   betType: 'WIN' | 'PLACE' | 'EXACTA',
   *   pick1: number,
   *   pick2: number,
   *   bet: number,
   *   raceId: number,
   *   order: number[],
   *   keyframes: number[][] | null,
   *   calloutText: string,
   *   lastBet: number,
   *   lastPayout: number,
   *   lastMultiplier: number,
   *   message: string,
   * }}
   */
  const derby = {
    mode: 'COW',
    runners: [...DERBY_ROSTERS.COW],
    betType: 'WIN',
    pick1: 1,
    pick2: 2,
    bet: 25,
    raceId: 0,
    order: [1, 2, 3, 4, 5, 6],
    keyframes: null,
    calloutText: '',
    lastBet: 0,
    lastPayout: 0,
    lastMultiplier: 0,
    message: 'Pick a champion Cow or Dachshund & back WIN / PLACE / EXACTA!',
  };

  // ---------------- 7. GUNROCK HORSE PLINKO ----------------
  /**
   * @type {{
   *   rows: 8 | 12 | 16,
   *   risk: 'LOW' | 'MEDIUM' | 'HIGH',
   *   count: 1 | 3 | 5,
   *   bet: number,
   *   buckets: readonly number[],
   *   dropBatchId: number,
   *   lastDrops: Array<{ path: number[], bucketIndex: number, multiplier: number, payout: number, bet: number }>,
   *   lastTotalBet: number,
   *   lastTotalPayout: number,
   *   bestMultiplier: number,
   *   history: Array<{ bucketIndex: number, multiplier: number, payout: number, bet: number }>,
   *   message: string,
   * }}
   */
  const plinko = {
    rows: 12,
    risk: 'MEDIUM',
    count: 1,
    bet: 25,
    buckets: PLINKO_MULTIPLIERS[12].MEDIUM,
    dropBatchId: 0,
    lastDrops: [],
    lastTotalBet: 0,
    lastTotalPayout: 0,
    bestMultiplier: 0,
    history: [],
    message: 'Drop Gunrock the Mustang down the pyramid pegs — up to 1,000x!',
  };

  /** @param {any} cfg */
  function applyPlinkoConfig(cfg = {}) {
    const r = Number(cfg?.rows);
    if (r === 8 || r === 12 || r === 16) plinko.rows = r;
    const riskRaw = String(cfg?.risk || '').toUpperCase();
    if (riskRaw === 'LOW' || riskRaw === 'MEDIUM' || riskRaw === 'HIGH') plinko.risk = riskRaw;
    const cnt = Number(cfg?.count);
    if (cnt === 1 || cnt === 3 || cnt === 5) plinko.count = cnt;
    if (cfg?.bet != null) plinko.bet = clampBet(cfg.bet, 5, 500);
    plinko.buckets = PLINKO_MULTIPLIERS[plinko.rows][plinko.risk];
  }

  function getSnapshot(lastEventGame = '') {
    return {
      lastEventGame,
      aggieBucks: wallet.aggieBucks,
      blackjack: bjSnapshot(),
      poker: {
        mode: poker.mode,
        holdem: holdemSnapshot(),
        draw: drawSnapshot(),
      },
      roulette: {
        ...roulette,
        history: [...roulette.history],
      },
      dice: {
        ...diceState,
        history: [...diceState.history],
      },
      crash: crashPublicSnapshot(),
      derby: {
        ...derby,
        runners: [...derby.runners],
        order: [...derby.order],
        keyframes: derby.keyframes ? derby.keyframes.map((curve) => [...curve]) : null,
      },
      plinko: {
        ...plinko,
        buckets: [...plinko.buckets],
        lastDrops: plinko.lastDrops.map((d) => ({ ...d, path: [...d.path] })),
        history: plinko.history.map((h) => ({ ...h })),
      },
    };
  }

  /** @param {any} req */
  function dispatch(req = {}) {
    const game = String(req?.game || '').toUpperCase();
    const action = String(req?.action || '').toUpperCase();

    // ---- BLACKJACK ----
    if (game === 'BLACKJACK') {
      if (action === 'DEAL') {
        if (bj.phase === 'PLAYER_TURN') return getSnapshot('BLACKJACK');
        const bet = clampBet(req?.bet, 10, 1000);
        if (!spendOrBroke(bet, 'BLACKJACK')) return getSnapshot('BLACKJACK');
        bj.lastBet = bet;
        bj.totalPayout = 0;
        if (bjShoe.length < 52) bjShoe = createDeck(rng, 6);
        const p1 = drawBjCard();
        const d1 = drawBjCard();
        const p2 = drawBjCard();
        const d2 = drawBjCard();
        bj.dealerCards = [d1, d2];
        bj.hands = [{ cards: [p1, p2], bet, doubled: false, surrendered: false, splitAce: false, outcome: '', payout: 0 }];
        bj.activeHandIdx = 0;
        bj.phase = 'PLAYER_TURN';
        const pEval = blackjackHandValue([p1, p2]);
        const dEval = blackjackHandValue([d1, d2]);
        if (pEval.isBlackjack || dEval.isBlackjack) {
          settleBlackjackRound();
        } else {
          bj.message = `Your total: ${pEval.total}${pEval.soft ? ' (Soft)' : ''} — Hit, Stand, Double, or Surrender!`;
        }
        return getSnapshot('BLACKJACK');
      }

      if (bj.phase === 'PLAYER_TURN') {
        const hand = bj.hands[bj.activeHandIdx];
        if (!hand) return getSnapshot('BLACKJACK');

        if (action === 'HIT') {
          hand.cards.push(drawBjCard());
          const ev = blackjackHandValue(hand.cards);
          if (ev.isBust || ev.total === 21) {
            advanceBjHandOrSettle();
          } else {
            bj.message = `Hand ${bj.hands.length > 1 ? `#${bj.activeHandIdx + 1} ` : ''}Total: ${ev.total}${ev.soft ? ' (Soft)' : ''}`;
          }
        } else if (action === 'STAND') {
          bj.activeHandIdx += 1;
          advanceBjHandOrSettle();
        } else if (action === 'DOUBLE') {
          if (hand.cards.length === 2 && !hand.splitAce && spendOrBroke(hand.bet, 'BLACKJACK')) {
            hand.bet *= 2;
            hand.doubled = true;
            hand.cards.push(drawBjCard());
            bj.activeHandIdx += 1;
            advanceBjHandOrSettle();
          }
        } else if (action === 'SPLIT') {
          if (
            bj.hands.length === 1
            && hand.cards.length === 2
            && bjSplitGroup(hand.cards[0]) === bjSplitGroup(hand.cards[1])
            && spendOrBroke(hand.bet, 'BLACKJACK')
          ) {
            const isAces = hand.cards[0].rank === 14 && hand.cards[1].rank === 14;
            const c0 = hand.cards[0];
            const c1 = hand.cards[1];
            bj.hands = [
              { cards: [c0, drawBjCard()], bet: hand.bet, doubled: false, surrendered: false, splitAce: isAces, outcome: '', payout: 0 },
              { cards: [c1, drawBjCard()], bet: hand.bet, doubled: false, surrendered: false, splitAce: isAces, outcome: '', payout: 0 },
            ];
            bj.activeHandIdx = 0;
            bj.message = isAces ? 'Split Aces — 1 card dealt per hand!' : 'Split Pair! Play Hand #1 first.';
            advanceBjHandOrSettle();
          }
        } else if (action === 'SURRENDER') {
          if (bj.hands.length === 1 && hand.cards.length === 2) {
            hand.surrendered = true;
            settleBlackjackRound();
          }
        }
      }
      return getSnapshot('BLACKJACK');
    }

    // ---- SILO POKER ----
    if (game === 'POKER') {
      if (action === 'SET_MODE') {
        if (req?.mode === 'HOLDEM' || req?.mode === 'DRAW') poker.mode = req.mode;
        return getSnapshot('POKER');
      }

      if (action === 'HOLDEM_DEAL') {
        poker.mode = 'HOLDEM';
        const h = poker.holdem;
        if (h.stage === 'FLOP') return getSnapshot('POKER');
        const ante = clampBet(req?.bet, 10, 500);
        if (!spendOrBroke(ante, 'POKER')) return getSnapshot('POKER');
        const deck = createDeck(rng, 1);
        h.ante = ante;
        h.playBet = 0;
        h.deck = deck;
        h.playerHole = [/** @type {Card} */ (deck.pop()), /** @type {Card} */ (deck.pop())];
        h.dealerHole = [/** @type {Card} */ (deck.pop()), /** @type {Card} */ (deck.pop())];
        h.community = [/** @type {Card} */ (deck.pop()), /** @type {Card} */ (deck.pop()), /** @type {Card} */ (deck.pop())];
        h.dealerBestName = '';
        h.outcome = '';
        h.payout = 0;
        h.stage = 'FLOP';
        const curName = evaluateBest5Of7([...h.playerHole, ...h.community]).name;
        h.playerBestName = curName;
        h.message = `Flop dealt (${curName}) — Raise 2× ($${ante * 2}), Call 1× ($${ante}), or Fold!`;
        return getSnapshot('POKER');
      }

      if (action === 'HOLDEM_ACT') {
        const h = poker.holdem;
        if (h.stage !== 'FLOP') return getSnapshot('POKER');
        const decision = String(req?.decision || 'call1x').toLowerCase();
        if (decision === 'fold') {
          h.stage = 'SETTLED';
          h.outcome = 'FOLD';
          h.payout = 0;
          h.message = 'Folded pre-turn — House claims the Ante.';
          return getSnapshot('POKER');
        }
        const playBet = decision === 'raise2x' ? h.ante * 2 : h.ante;
        if (!spendOrBroke(playBet, 'POKER')) return getSnapshot('POKER');
        h.playBet = playBet;
        h.community.push(/** @type {Card} */ (h.deck.pop()), /** @type {Card} */ (h.deck.pop()));
        const pBest = evaluateBest5Of7([...h.playerHole, ...h.community]);
        const dBest = evaluateBest5Of7([...h.dealerHole, ...h.community]);
        h.playerBestName = pBest.name;
        h.dealerBestName = dBest.name;
        const cmp = comparePokerHands(pBest, dBest);
        const bonusMult = HOLDEM_ANTE_BONUS[/** @type {keyof typeof HOLDEM_ANTE_BONUS} */ (pBest.rankCategory)] || 0;
        const bonusPay = bonusMult * h.ante;
        let payout = 0;
        if (cmp > 0) {
          payout = (h.ante + h.playBet) * 2 + bonusPay;
          h.outcome = 'WIN';
          h.message = `YOU WIN with ${pBest.name} vs ${dBest.name}! +$${payout.toLocaleString()}${bonusPay ? ` (incl. $${bonusPay} Ante Bonus)` : ''}`;
        } else if (cmp === 0) {
          payout = (h.ante + h.playBet) + bonusPay;
          h.outcome = 'PUSH';
          h.message = `SPLIT POT (${pBest.name}) — Returned $${payout.toLocaleString()}!`;
        } else {
          h.outcome = 'LOSE';
          h.message = `Dealer wins with ${dBest.name} over your ${pBest.name}.`;
        }
        if (payout > 0) wallet.add(payout);
        h.payout = payout;
        h.stage = 'SETTLED';
        return getSnapshot('POKER');
      }

      if (action === 'DRAW_DEAL') {
        poker.mode = 'DRAW';
        const d = poker.draw;
        if (d.stage === 'DRAW') return getSnapshot('POKER');
        const bet = clampBet(req?.bet, 10, 500);
        if (!spendOrBroke(bet, 'POKER')) return getSnapshot('POKER');
        const deck = createDeck(rng, 1);
        d.bet = bet;
        d.deck = deck;
        d.cards = Array.from({ length: 5 }, () => /** @type {Card} */ (deck.pop()));
        d.held = [false, false, false, false, false];
        d.suggestedHeld = suggestDrawHolds(d.cards);
        const ev = evaluate5CardPoker(d.cards);
        d.handName = ev.name;
        d.outcome = '';
        d.payout = 0;
        d.stage = 'DRAW';
        d.message = `Select cards to HOLD (${ev.name}) and hit DRAW!`;
        return getSnapshot('POKER');
      }

      if (action === 'DRAW_TOGGLE_HOLD') {
        const d = poker.draw;
        const idx = Number(req?.index);
        if (d.stage === 'DRAW' && Number.isInteger(idx) && idx >= 0 && idx < 5) {
          d.held[idx] = !d.held[idx];
        }
        return getSnapshot('POKER');
      }

      if (action === 'DRAW_CARDS') {
        const d = poker.draw;
        if (d.stage !== 'DRAW') return getSnapshot('POKER');
        for (let i = 0; i < 5; i++) {
          if (!d.held[i]) d.cards[i] = /** @type {Card} */ (d.deck.pop());
        }
        const ev = evaluate5CardPoker(d.cards);
        d.handName = ev.name;
        const baseMult = DRAW_PAYTABLE_MULT[/** @type {keyof typeof DRAW_PAYTABLE_MULT} */ (ev.rankCategory)] || 0;
        const mult = ev.rankCategory === 1 && ev.isJacksOrBetter ? 1 : baseMult;
        const payout = d.bet * mult;
        if (payout > 0) wallet.add(payout);
        d.payout = payout;
        d.outcome = payout > 0 ? 'WIN' : 'LOSE';
        d.stage = 'SETTLED';
        d.message = payout > 0
          ? `${ev.name} (${mult}x)! +$${payout.toLocaleString()} AggieBucks!`
          : `${ev.name} — Need Jacks or Better to pay.`;
        return getSnapshot('POKER');
      }
      return getSnapshot('POKER');
    }

    // ---- ROULETTE ----
    if (game === 'ROULETTE' && action === 'SPIN') {
      const bets = Array.isArray(req?.bets) ? req.bets : [];
      const totalBet = bets.reduce((s, b) => s + Math.max(0, Math.round(Number(b?.amount) || 0)), 0);
      if (totalBet < 10 || totalBet > 2000) {
        onToast?.('Roulette table wager must be between $10 and $2,000.', 'bad');
        return getSnapshot('ROULETTE');
      }
      if (!spendOrBroke(totalBet, 'ROULETTE')) return getSnapshot('ROULETTE');
      const pocket = ROULETTE_WHEEL_ORDER[Math.floor(rng() * ROULETTE_WHEEL_ORDER.length)];
      const color = pocket === 0 ? 'green' : (ROULETTE_RED_NUMS.has(pocket) ? 'red' : 'black');
      let payout = 0;
      for (let i = 0; i < bets.length; i++) {
        payout += evaluateRouletteBet(bets[i], pocket);
      }
      if (payout > 0) wallet.add(payout);
      roulette.lastNumber = pocket;
      roulette.lastColor = color;
      roulette.totalBet = totalBet;
      roulette.payout = payout;
      roulette.history.unshift({ n: pocket, color });
      if (roulette.history.length > 14) roulette.history.pop();
      roulette.message = payout > 0
        ? `Ball landed on ${pocket} (${color.toUpperCase()}) — YOU WON $${payout.toLocaleString()}!`
        : `Ball landed on ${pocket} (${color.toUpperCase()}) — Spin again!`;
      return getSnapshot('ROULETTE');
    }

    // ---- COWBELL DICE ----
    if (game === 'DICE' && action === 'ROLL') {
      const bets = Array.isArray(req?.bets) ? req.bets : [];
      const totalBet = bets.reduce((s, b) => s + Math.max(0, Math.round(Number(b?.amount) || 0)), 0);
      if (totalBet < 10 || totalBet > 1000) {
        onToast?.('Dice wager must be between $10 and $1,000.', 'bad');
        return getSnapshot('DICE');
      }
      if (!spendOrBroke(totalBet, 'DICE')) return getSnapshot('DICE');
      const d1 = 1 + Math.floor(rng() * 6);
      const d2 = 1 + Math.floor(rng() * 6);
      const sum = d1 + d2;
      let payout = 0;
      for (let i = 0; i < bets.length; i++) {
        payout += evaluateDiceBet(bets[i], d1, d2);
      }
      if (payout > 0) wallet.add(payout);
      diceState.dice = [d1, d2];
      diceState.sum = sum;
      diceState.totalBet = totalBet;
      diceState.payout = payout;
      diceState.history.unshift(sum);
      if (diceState.history.length > 12) diceState.history.pop();
      diceState.message = payout > 0
        ? `Rolled ${d1} + ${d2} = ${sum}! +$${payout.toLocaleString()} AggieBucks!`
        : `Rolled ${d1} + ${d2} = ${sum} — House clears the felt.`;
      return getSnapshot('DICE');
    }

    // ---- METHANE CRASH ----
    if (game === 'CRASH') {
      if (action === 'START') {
        if (crash.status === 'FLYING') return getSnapshot('CRASH');
        const bet = clampBet(req?.bet, 10, 1000);
        const autoRaw = Number(req?.autoCashout);
        const autoCashout = Number.isFinite(autoRaw) && autoRaw >= 1.1 ? Math.min(100, Number(autoRaw.toFixed(2))) : 0;
        if (!spendOrBroke(bet, 'CRASH')) return getSnapshot('CRASH');
        const crashAt = Math.min(100, Math.max(1.0, Math.floor(96 / Math.max(0.0001, 1 - rng())) / 100));
        crash.id = nextCrashId++;
        crash.bet = bet;
        crash.autoCashout = autoCashout;
        crash.crashAt = crashAt;
        crash.mult = 1.0;
        crash.payout = 0;
        if (crashAt <= 1.0) {
          crash.status = 'CRASHED';
          crash.history.unshift(1.0);
          if (crash.history.length > 12) crash.history.pop();
          crash.message = 'BOOM! Instant 1.00x Methane Backfire!';
        } else {
          crash.status = 'FLYING';
          crash.message = 'Rocket launched! Cash out before the Methane tank blows!';
        }
        return getSnapshot('CRASH');
      }

      if (crash.status === 'FLYING') {
        const elapsed = Math.max(0, Number(req?.elapsedSec) || 0);
        const mult = Number(Math.max(1.0, Math.floor(Math.exp(0.145 * elapsed) * 100) / 100).toFixed(2));
        if (action === 'TICK') {
          if (crash.autoCashout >= 1.1 && mult >= crash.autoCashout && crash.autoCashout < crash.crashAt) {
            const payout = Math.round(crash.bet * crash.autoCashout);
            wallet.add(payout);
            crash.mult = crash.autoCashout;
            crash.payout = payout;
            crash.status = 'CASHED_OUT';
            crash.history.unshift(crash.crashAt);
            if (crash.history.length > 12) crash.history.pop();
            crash.message = `AUTO CASH OUT @ ${crash.autoCashout.toFixed(2)}x! +$${payout.toLocaleString()}!`;
          } else if (mult >= crash.crashAt) {
            crash.mult = crash.crashAt;
            crash.payout = 0;
            crash.status = 'CRASHED';
            crash.history.unshift(crash.crashAt);
            if (crash.history.length > 12) crash.history.pop();
            crash.message = `BOOM! Tank popped at ${crash.crashAt.toFixed(2)}x!`;
          } else {
            crash.mult = mult;
          }
          return getSnapshot('CRASH');
        }

        if (action === 'CASHOUT') {
          if (mult >= crash.crashAt) {
            crash.mult = crash.crashAt;
            crash.payout = 0;
            crash.status = 'CRASHED';
            crash.history.unshift(crash.crashAt);
            if (crash.history.length > 12) crash.history.pop();
            crash.message = `Too late! Rocket blew at ${crash.crashAt.toFixed(2)}x!`;
          } else {
            const cashMult = Math.max(1.01, mult);
            const payout = Math.round(crash.bet * cashMult);
            wallet.add(payout);
            crash.mult = cashMult;
            crash.payout = payout;
            crash.status = 'CASHED_OUT';
            crash.history.unshift(crash.crashAt);
            if (crash.history.length > 12) crash.history.pop();
            crash.message = `CASHED OUT @ ${cashMult.toFixed(2)}x! +$${payout.toLocaleString()} AggieBucks! (Would pop at ${crash.crashAt.toFixed(2)}x)`;
          }
          return getSnapshot('CRASH');
        }
      }
      return getSnapshot('CRASH');
    }

    // ---- TERCERO & PICNIC DAY DERBY ----
    if (game === 'DERBY') {
      if (action === 'SET_MODE') {
        const nextMode = req?.mode === 'DACHSHUND' ? 'DACHSHUND' : req?.mode === 'COW' ? 'COW' : null;
        if (nextMode) {
          derby.mode = nextMode;
          derby.runners = [...DERBY_ROSTERS[nextMode]];
          derby.keyframes = null;
          derby.calloutText = '';
          derby.message = nextMode === 'COW'
            ? '🐄 Tercero Cow Derby — Back WIN, PLACE, or EXACTA!'
            : '🐕 Picnic Day Dachshund Derby — Back WIN, PLACE, or EXACTA!';
        }
        return getSnapshot('DERBY');
      }

      if (action === 'SET_CONFIG') {
        if (req?.betType === 'WIN' || req?.betType === 'PLACE' || req?.betType === 'EXACTA') {
          derby.betType = req.betType;
        }
        if (req?.pick1 != null) derby.pick1 = clampBet(req.pick1, 1, 6);
        if (req?.pick2 != null) derby.pick2 = clampBet(req.pick2, 1, 6);
        if (derby.betType === 'EXACTA' && derby.pick2 === derby.pick1) {
          derby.pick2 = (derby.pick1 % 6) + 1;
        }
        if (req?.bet != null) derby.bet = clampBet(req.bet, 10, 1000);
        return getSnapshot('DERBY');
      }

      if (action === 'START_RACE') {
        if (req?.mode === 'COW' || req?.mode === 'DACHSHUND') {
          derby.mode = req.mode;
          derby.runners = [...DERBY_ROSTERS[req.mode]];
        }
        const betType = (req?.betType === 'PLACE' || req?.betType === 'EXACTA' || req?.betType === 'WIN')
          ? req.betType
          : derby.betType;
        const pick1 = clampBet(req?.pick1 ?? derby.pick1, 1, 6);
        let pick2 = clampBet(req?.pick2 ?? derby.pick2, 1, 6);
        if (betType === 'EXACTA' && pick2 === pick1) {
          pick2 = (pick1 % 6) + 1;
        }
        const bet = clampBet(req?.bet ?? derby.bet, 10, 1000);
        derby.betType = betType;
        derby.pick1 = pick1;
        derby.pick2 = pick2;
        derby.bet = bet;

        if (!spendOrBroke(bet, 'DERBY')) {
          derby.lastBet = 0;
          derby.lastPayout = 0;
          derby.lastMultiplier = 0;
          return getSnapshot('DERBY');
        }

        const finishOrder = sampleDerbyOrder(derby.runners, rng);
        const r1 = derby.runners.find((r) => r.id === pick1) || derby.runners[0];
        const r2 = derby.runners.find((r) => r.id === pick2) || derby.runners[1];
        let payout = 0;
        let mult = 0;
        if (betType === 'WIN') {
          if (finishOrder[0] === pick1) {
            mult = r1.odds;
            payout = Math.round(bet * r1.odds);
          }
        } else if (betType === 'PLACE') {
          if (finishOrder[0] === pick1 || finishOrder[1] === pick1) {
            mult = Math.max(1.4, Number((r1.odds * 0.48).toFixed(2)));
            payout = Math.round(bet * mult);
          }
        } else if (betType === 'EXACTA') {
          if (finishOrder[0] === pick1 && finishOrder[1] === pick2) {
            mult = Math.min(28, Math.round(r1.odds * r2.odds * 0.55));
            payout = Math.round(bet * mult);
          }
        }

        if (payout > 0) wallet.add(payout);
        derby.keyframes = buildDerbyKeyframes(finishOrder, derby.runners, rng);
        derby.calloutText = buildDerbyCallout(derby.mode, finishOrder, derby.runners, rng);
        derby.raceId += 1;
        derby.order = finishOrder;
        derby.lastBet = bet;
        derby.lastPayout = payout;
        derby.lastMultiplier = mult;

        const winR = derby.runners.find((r) => r.id === finishOrder[0]) || derby.runners[0];
        const secR = derby.runners.find((r) => r.id === finishOrder[1]) || derby.runners[1];
        derby.message = payout > 0
          ? `🏆 #${winR.id} ${winR.name} wins (${mult}x)! +$${payout.toLocaleString()} AggieBucks!`
          : `#${winR.id} ${winR.name} 1st · #${secR.id} ${secR.name} 2nd — Back in the next heat!`;
        return getSnapshot('DERBY');
      }
      return getSnapshot('DERBY');
    }

    // ---- GUNROCK HORSE PLINKO ----
    if (game === 'PLINKO') {
      if (action === 'SET_CONFIG') {
        applyPlinkoConfig(req);
        plinko.lastDrops = [];
        return getSnapshot('PLINKO');
      }

      if (action === 'DROP') {
        applyPlinkoConfig(req);
        const totalBet = plinko.bet * plinko.count;
        if (!spendOrBroke(totalBet, 'PLINKO')) {
          plinko.lastDrops = [];
          plinko.lastTotalBet = 0;
          plinko.lastTotalPayout = 0;
          plinko.bestMultiplier = 0;
          return getSnapshot('PLINKO');
        }

        const drops = [];
        let totalPayout = 0;
        let bestMultiplier = 0;
        const newHist = [];
        for (let i = 0; i < plinko.count; i++) {
          const path = [];
          let bucketIndex = 0;
          for (let r = 0; r < plinko.rows; r++) {
            const step = rng() < 0.5 ? 0 : 1;
            path.push(step);
            bucketIndex += step;
          }
          const multiplier = plinko.buckets[bucketIndex] ?? 0;
          const payout = Math.round(plinko.bet * multiplier);
          totalPayout += payout;
          if (multiplier > bestMultiplier) bestMultiplier = multiplier;
          drops.push({ path, bucketIndex, multiplier, payout, bet: plinko.bet });
          newHist.push({ bucketIndex, multiplier, payout, bet: plinko.bet });
        }

        if (totalPayout > 0) wallet.add(totalPayout);
        plinko.history = [...newHist.toReversed(), ...plinko.history].slice(0, 15);
        plinko.dropBatchId += 1;
        plinko.lastDrops = drops;
        plinko.lastTotalBet = totalBet;
        plinko.lastTotalPayout = totalPayout;
        plinko.bestMultiplier = bestMultiplier;
        plinko.message = totalPayout >= totalBet
          ? `🐴 GUNROCK HIT ${bestMultiplier}×! +$${totalPayout.toLocaleString()} AggieBucks!`
          : `🐴 Dropped ${plinko.count}× Mustang${plinko.count > 1 ? 's' : ''} (${bestMultiplier}× best) — Returned $${totalPayout.toLocaleString()}`;
        return getSnapshot('PLINKO');
      }
      return getSnapshot('PLINKO');
    }

    return getSnapshot(game);
  }

  return {
    dispatch,
    getSnapshot,
  };
}
