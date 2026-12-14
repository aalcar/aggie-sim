/**
 * Crime system: register smash-and-grab, bathroom raids, bike-rack cutting, fence cracking,
 * bike chopping, petty crimes (counterfeit bills, cow tipping), CoHo caffeine, busts + bail, tool shop,
 * speed multipliers, nitro buff, double-haul ad offer. Every finished crime emits 'crime:done' (missions/rank listen).
 * Input: hold E (keyboard or 'input:interact'), Q = ghost-pepper spray (or 'input:spray').
 */
import { DavisBus, PARODY_TARGETS, HEIST_TOOLS, AD_PLACEMENTS, CLOCK_CONFIG } from '../../contracts/WORLD_CONTRACT.js';
import { SPOTS, CAMERAS, inCameraCone, RESPAWN } from './spots.js';
import { createHeat } from './heat.js';
import { sharedWallet } from './wallet.js';
import { EXTRA_PLACEMENTS } from '../ads/ad_manager.js';
import { createMissions } from './missions.js';
import { createGarage } from './bikes.js';
import { createLore } from './lore.js';
import { createBank } from './bank.js';

export const CRIME_TUNING = {
  ripHoldMs: 9000,          // E-hold needed to yank the register (inside the 30s silent alarm)
  chainRipHoldMs: 5500,     // adrenaline fast-rip when chaining G Street registers before the 30s alarm
  chainMultipliers: [1, 1, 1.35, 1.75, 2.25], // 1..4 chained registers combo multiplier at Fence
  abandonDistance: 25,      // walk this far from a store mid-rip and the heist is off
  storeCooldownS: 240,
  bathroomHoldMs: 2500, bathroomCooldownS: 120, bathroomDayWitnessChance: 0.5,
  rackCooldownS: 90, bikeValue: [40, 160], maxBikes: 2, cutWitnessChance: { day: 0.6, night: 0.3 },
  crackHoldMs: 3000, chopHoldMs: 1500,
  bustDecisionS: 30, citationPerStar: 65,
  nitroMultiplier: 1.35,
  counterfeitHoldMs: 2000, counterfeitCooldownS: 90, counterfeitValue: [40, 90], counterfeitCatchChance: 0.35, storeOpenHour: 7,
  cowHoldMs: 1500, cowCooldownS: 7, cowPayout: 10, cowWitnessChance: 0.25, cowGuardianEvery: 20,
  coffeeCost: 5, coffeeHoldMs: 800, caffeineSeconds: 60, caffeineMultiplier: 1.25,
  doubleHaulWindowS: 30,
};

const ACHIEVED_KEY = 'davisSim.crimeAchieved.v1';

const hourInWindow = (h) => h >= CLOCK_CONFIG.robberyStartHour && h < CLOCK_CONFIG.robberyEndHour;
const randInt = (rng, a, b) => a + Math.floor(rng() * (b - a + 1));
/**
 * @param {number} baseMs
 * @param {number} mult
 */
const calcEffectiveHoldMs = (baseMs, mult) => (baseMs > 0 ? Math.max(220, Math.round(baseMs * mult)) : 0);

/**
 * @typedef {{ storeId: string, phase: string, secondsLeft: number, ripMs?: number, alarm?: boolean, lastEmit?: number, chained?: boolean }} Heist
 * @typedef {{ label: string, holdMs: number, act?: (() => void) | null, rip?: boolean }} Spec
 * @typedef {typeof SPOTS[number]} Spot
 */

/**
 * @param {{ bus?: import('./wallet.js').Bus, rng?: () => number, wallet?: ReturnType<typeof sharedWallet>, tuning?: typeof CRIME_TUNING, storage?: import('./wallet.js').KV | null }} [opts]
 */
export function createCrime({ bus = DavisBus, rng = Math.random, wallet = sharedWallet(), tuning = CRIME_TUNING, storage = null } = {}) {
  const player = { x: RESPAWN.x, z: RESPAWN.z };
  let hour = CLOCK_CONFIG.startingHour, clockT = 0;
  let eDown = false, eLatch = false;
  let hold = { id: null, ms: 0 };
  /** @type {Heist | null} */
  let heist = null;
  let carried = [];      // { kind: 'REGISTER'|'BIKE', value, storeId? }
  /** @type {{ stars: number, timeLeft: number, adPlaying: boolean } | null} */
  let bust = null;
  let nitro = 0, lastNitroEmit = -1, lastMult = 1, lastPromptKey = '';
  let caffeine = 0, lastCaffeineEmit = -1, peakStars = 0, lootBonus = 1;
  let godMode = false;
  let chainWindowLeft = 0;
  let chainAlarmTripped = false;
  let spotlightToastCd = 0;
  /** @type {{ amount: number, timeLeft: number } | null} after a crack, until the ad offer expires */
  let doubleHaul = null;
  /** @type {import('./bikes.js').BikeSpec | null} */
  let equippedBikeSpec = null;
  const cooldowns = new Map();
  let cowTips = 0;
  /** @type {{ id: string, kind: string, x: number, z: number, radius: number, name: string, cowIndex: number }[]} live herd from 'cows:update' */
  let liveCows = [];
  const camsTripped = new Set();
  /** @type {Set<string>} */
  const achieved = new Set();
  try {
    const rawAchieved = storage ? JSON.parse(storage.getItem(ACHIEVED_KEY) || '[]') : [];
    if (Array.isArray(rawAchieved)) {
      for (const id of rawAchieved) {
        if (typeof id === 'string' && id) achieved.add(id);
      }
    }
  } catch { /* corrupt save: start fresh */ }

  let holdDurationMult = 1;
  /** @param {number} baseMs */
  const effectiveHoldMs = (baseMs) => calcEffectiveHoldMs(baseMs, holdDurationMult);

  const fenceSpot = SPOTS.find((s) => s.id === 'ARBORETUM_FENCE') ?? null;
  const chopSpot = SPOTS.find((s) => s.id === 'DEPOT_CHOP') ?? null;
  /** @type {string | null} */
  let autoGetawayPinId = null;

  /**
   * @param {string} id
   * @param {string} name
   * @param {Spot | null} spot
   * @param {string} tone
   */
  const pinGetaway = (id, name, spot, tone) => {
    if (!spot) return;
    autoGetawayPinId = id;
    bus.emit('gps:pin', { id, name, x: spot.x, z: spot.z, tone, autoGetaway: true });
  };

  /** @param {string | null} expectedId */
  const clearAutoGetawayPin = (expectedId) => {
    if ((!expectedId && autoGetawayPinId) || (expectedId && autoGetawayPinId === expectedId)) {
      autoGetawayPinId = null;
      bus.emit('gps:pin', /** @type {any} */ (null));
    }
  };

  const toast = (text, tone = 'info') => bus.emit('toast', { text, tone });
  const isNight = () => hourInWindow(hour);
  const carryingRegister = () => carried.find((c) => c.kind === 'REGISTER');
  const carriedRegisters = () => carried.filter((c) => c.kind === 'REGISTER');
  const getChainMultiplier = (count) => tuning.chainMultipliers[Math.min(tuning.chainMultipliers.length - 1, Math.max(0, count))] || 1;
  const getRegisterComboTotal = () => {
    const regs = carriedRegisters();
    if (!regs.length) return 0;
    const raw = regs.reduce((sum, c) => sum + c.value, 0);
    return regs.length === 1 ? raw : Math.round(raw * getChainMultiplier(regs.length));
  };
  const bikes = () => carried.filter((c) => c.kind === 'BIKE');
  const syncLoot = () => {
    const bikeVal = bikes().reduce((sum, b) => sum + b.value, 0);
    wallet.setUnbanked(getRegisterComboTotal() + bikeVal);
  };
  const done = (kind, extra = {}) => bus.emit('crime:done', { kind, night: isNight(), ...extra });
  const achieve = (id, name) => {
    if (!achieved.has(id)) {
      achieved.add(id);
      if (storage) {
        try { storage.setItem(ACHIEVED_KEY, JSON.stringify([...achieved])); } catch { /* quota/private mode */ }
      }
      bus.emit('achievement:unlock', { id, name });
    }
  };
  const emitHeist = () => heist && bus.emit('heist:state', {
    storeId: heist.storeId,
    phase: heist.phase,
    secondsLeft: Math.ceil(heist.secondsLeft ?? 0),
    lootValue: getRegisterComboTotal(),
    registerCount: carriedRegisters().length,
  });

  const heat = createHeat({ bus, rng, getPlayer: () => player, onBusted });

  function onBusted(stars) {
    if (godMode) return;
    bust = { stars, timeLeft: tuning.bustDecisionS, adPlaying: false };
    eDown = false;
    bus.emit('heist:state', { storeId: heist?.storeId ?? carryingRegister()?.storeId ?? null, phase: 'BUSTED', secondsLeft: bust.timeLeft, lootValue: wallet.unbankedLoot });
    done('BUSTED', { stars });
    toast(`BUSTED by ${stars >= 4 ? 'Davis PD' : stars === 3 ? 'Davis PD Bike Patrol' : stars === 2 ? 'an Aggie Host' : 'TAPS'}!`, 'bad');
  }

  /** @param {boolean} bailed */
  function resolveBust(bailed) {
    if (!bust) return;
    const stars = bust.stars;
    bust = null;
    peakStars = 0; // a bust is not an escape
    heat.clear();
    chainWindowLeft = 0;
    chainAlarmTripped = false;
    if (bailed) {
      toast('Bail posted. Loot intact, heat wiped.', 'good');
      heist = carryingRegister() ? { storeId: carryingRegister().storeId, phase: 'CARRYING', secondsLeft: 0 } : null;
      if (heist) emitHeist(); else bus.emit('heist:state', { storeId: null, phase: 'IDLE', secondsLeft: 0, lootValue: 0 });
    } else {
      const fine = Math.min(wallet.aggieBucks, tuning.citationPerStar * stars);
      carried = []; syncLoot();
      wallet.spend(fine);
      bus.emit('heist:state', { storeId: heist?.storeId ?? null, phase: 'IDLE', secondsLeft: 0, lootValue: 0 });
      heist = null;
      clearAutoGetawayPin(null);
      player.x = RESPAWN.x; player.z = RESPAWN.z;
      bus.emit('player:respawn', { x: RESPAWN.x, z: RESPAWN.z });
      toast(`Loot seized. $${fine} citation.`, 'bad');
    }
    camsTripped.clear();
  }

  /** What E does at a spot right now: { label, holdMs, act } (act null = info only) or null. */
  /** @param {Spot} spot @returns {Spec | null} */
  function specFor(spot) {
    if (cooldowns.get(spot.id) > 0 && spot.kind !== 'REGISTER') return null;
    const store = spot.storeId && PARODY_TARGETS[spot.storeId];
    switch (spot.kind) {
      case 'REGISTER': {
        const regs = carriedRegisters();
        if (heist?.phase === 'RIPPING' && heist.storeId === spot.storeId) {
          return {
            label: regs.length > 0 ? `Hold E: Rip chained register #${regs.length + 1}!` : 'Hold E: Rip the register cord',
            holdMs: regs.length > 0 ? tuning.chainRipHoldMs : tuning.ripHoldMs,
            rip: true,
          };
        }
        if (heist?.phase === 'RIPPING') return null;
        if (cooldowns.get(spot.id) > 0) return { label: `${store.displayName}: register already gone`, holdMs: 0, act: null };
        if (regs.length > 0) {
          if (!isNight() || chainAlarmTripped || chainWindowLeft <= 0.5 || regs.length >= 4) return null;
          const nextNum = regs.length + 1;
          const mult = getChainMultiplier(nextNum);
          return {
            label: `Hold E: Chain #${nextNum} — ${store.displayName} (${mult}× Combo · ${Math.ceil(chainWindowLeft)}s left!)`,
            holdMs: HEIST_TOOLS.BRICK.doorBreachMs,
            act: () => breachChain(spot, store),
          };
        }
        return {
          label: isNight() ? `Hold E: Brick the door — ${store.displayName}` : `Hold E: Brick the door (DAYTIME: instant 3★!)`,
          holdMs: HEIST_TOOLS.BRICK.doorBreachMs, act: () => breach(spot, store),
        };
      }
      case 'COUNTERFEIT':
        if (hour < tuning.storeOpenHour) return { label: `${store.displayName} counter: closed until 7 AM`, holdMs: 0, act: null };
        return { label: 'Hold E: Pay with counterfeit bills', holdMs: tuning.counterfeitHoldMs, act: () => passBills(spot) };
      case 'COW':
        return { label: 'Hold E: Tip the cow', holdMs: tuning.cowHoldMs, act: () => tipCow(spot) };
      case 'COFFEE':
        if (caffeine > 0) return { label: `Already wired (${Math.ceil(caffeine)}s)`, holdMs: 0, act: null };
        return { label: `Hold E: CoHo cold brew ($${tuning.coffeeCost}, speed boost)`, holdMs: tuning.coffeeHoldMs, act: buyCoffee };
      case 'BATHROOM':
        return { label: 'Hold E: Raid paper towels & soap', holdMs: tuning.bathroomHoldMs, act: () => raidBathroom(spot, store) };
      case 'BIKE_RACK': {
        if (bikes().length >= tuning.maxBikes) return { label: 'Hands full: chop bikes at the Train Depot', holdMs: 0, act: null };
        const cutter = wallet.has('GOLDEN_CUTTERS') ? HEIST_TOOLS.GOLDEN_CUTTERS : wallet.has('BOLT_CUTTERS') ? HEIST_TOOLS.BOLT_CUTTERS : null;
        if (!cutter) return { label: 'Need bolt cutters (AggiePhone → Shop)', holdMs: 0, act: null };
        return { label: `Hold E: Cut a bike loose (${cutter.name})`, holdMs: cutter.bikeCutMs, act: () => cutBike(spot) };
      }
      case 'FENCE': {
        const regs = carriedRegisters();
        if (!regs.length) return null;
        return {
          label: regs.length > 1
            ? `Hold E: Crack ${regs.length} registers (${getChainMultiplier(regs.length)}× Combo!)`
            : 'Hold E: Crack the register',
          holdMs: tuning.crackHoldMs,
          act: crack,
        };
      }
      case 'CHOP':
        return bikes().length ? { label: `Hold E: Chop ${bikes().length} stolen bike(s)`, holdMs: tuning.chopHoldMs, act: chop } : null;
      case 'CAMPUS_HEIST':
        return { label: `Hold E: Rob ${spot.name} (+${spot.heatStars ?? 1}★)`, holdMs: spot.holdMs ?? 3000, act: () => campusHeist(spot) };
    }
    return null;
  }

  function breach(spot, store) {
    heist = { storeId: store.id, phase: 'RIPPING', secondsLeft: store.ripDurationSeconds, ripMs: 0, alarm: false, lastEmit: -1, chained: false };
    chainWindowLeft = isNight() ? store.ripDurationSeconds : 0;
    chainAlarmTripped = !isNight();
    if (isNight()) toast(`Door's open. ${store.ripDurationSeconds}s before the silent alarm.`);
    else { heat.atLeast(3); toast('Broad-daylight smash! Davis PD rolling.', 'bad'); }
    emitHeist();
  }

  function breachChain(spot, store) {
    const nextNum = carriedRegisters().length + 1;
    const secs = Math.max(1, chainWindowLeft);
    heist = { storeId: store.id, phase: 'RIPPING', secondsLeft: secs, ripMs: 0, alarm: false, lastEmit: -1, chained: true };
    toast(`🔥 CHAIN HEIST #${nextNum}! Rip ${store.displayName} before the ${Math.ceil(secs)}s silent alarm!`);
    emitHeist();
  }

  /** @param {Heist} h the heist being ripped */
  function completeRip(h) {
    const store = PARODY_TARGETS[/** @type {keyof typeof PARODY_TARGETS} */ (h.storeId)];
    const value = Math.round(randInt(rng, store.lootMin, store.lootMax) * lootBonus);
    carried.push({ kind: 'REGISTER', value, storeId: store.id });
    cooldowns.set(`${store.id}:REGISTER`, tuning.storeCooldownS);
    h.phase = 'CARRYING';
    const regs = carriedRegisters();
    if (regs.length >= 3) heat.atLeast(4);
    else if (regs.length === 2) heat.atLeast(2);
    syncLoot();
    emitHeist();
    done('RIP', { storeId: store.id, value });
    pinGetaway('AUTO_ARBORETUM_FENCE', 'Arboretum Culvert Fence (Crack Register)', fenceSpot, 'emerald');
    if (regs.length >= 2) {
      const comboTotal = getRegisterComboTotal();
      const canMore = isNight() && !chainAlarmTripped && chainWindowLeft > 2 && regs.length < 4;
      toast(
        canMore
          ? `🔥 ${regs.length}× G STREET COMBO (~$${comboTotal})! Chain #${regs.length + 1} (${Math.ceil(chainWindowLeft)}s) or Fence at Arboretum!`
          : `🔥 ${regs.length}× G STREET COMBO (~$${comboTotal})! Sprint to the Arboretum Fence!`,
        'good',
      );
    } else if (isNight() && !chainAlarmTripped && chainWindowLeft > 2) {
      toast(`Register ripped! ~$${value} inside. Fence at Arboretum, or chain #2 within ${Math.ceil(chainWindowLeft)}s!`, 'good');
    } else {
      toast(`Register ripped! ~$${value} inside. Crack it at the Arboretum Fence.`, 'good');
    }
  }

  function raidBathroom(spot, store) {
    cooldowns.set(spot.id, tuning.bathroomCooldownS);
    wallet.add(store.bathroomRaidPayout);
    toast(`+$${store.bathroomRaidPayout}: bulk paper towels & a soap dispenser.`, 'good');
    done('BATHROOM', { storeId: store.id, value: store.bathroomRaidPayout });
    if (isNight()) achieve('2AM_HAIRCUT', 'The 2 AM Mystery Bathroom Haircut');
    else if (rng() < tuning.bathroomDayWitnessChance) { heat.atLeast(1); toast('A line cook saw you. 1★', 'bad'); }
  }

  function cutBike(spot) {
    cooldowns.set(spot.id, tuning.rackCooldownS);
    const value = randInt(rng, ...tuning.bikeValue);
    carried.push({ kind: 'BIKE', value });
    syncLoot();
    toast(`Bike liberated (~$${value}). Chop it at the Train Depot.`, 'good');
    done('BIKE_CUT', { value });
    if (carriedRegisters().length === 0) {
      pinGetaway('AUTO_DEPOT_CHOP', 'Davis Train Depot Chop Shop', chopSpot, 'gold');
    }
    if (rng() < (isNight() ? tuning.cutWitnessChance.night : tuning.cutWitnessChance.day)) { heat.atLeast(1); toast('Someone yelled "THAT\'S MY BIKE". 1★', 'bad'); }
  }

  function crack() {
    const regs = carriedRegisters();
    if (!regs.length) return;
    const count = regs.length;
    const payout = getRegisterComboTotal();
    const lastReg = regs[count - 1];
    carried = carried.filter((c) => c.kind !== 'REGISTER');
    chainWindowLeft = 0;
    chainAlarmTripped = false;
    wallet.add(payout); syncLoot();
    bus.emit('heist:state', { storeId: lastReg.storeId, phase: 'CRACKED', secondsLeft: 0, lootValue: payout, registerCount: count });
    heist = null; camsTripped.clear();
    toast(
      count > 1
        ? `Cracked ${count} registers (${getChainMultiplier(count)}× G St. Combo)! +$${payout} AggieBucks.`
        : `Cracked! +$${payout} AggieBucks.`,
      'good',
    );
    for (const r of regs) done('CRACK', { storeId: r.storeId, value: r.value });
    doubleHaul = { amount: payout, timeLeft: tuning.doubleHaulWindowS };
    bus.emit('ads:offer', { placementId: EXTRA_PLACEMENTS.REWARDED_DOUBLE_HAUL.placementId, amount: payout, expiresInSeconds: tuning.doubleHaulWindowS });
    achieve('FIRST_CRACK', 'Culvert Capitalist');
    if (payout >= 1100) achieve('BIG_REGISTER', 'The $1,100 Register');
    if (count >= 2) achieve('G_STREET_DOUBLE', 'G Street Double-Dipper');
    if (count >= 3) achieve('G_STREET_SWEEP', 'Midnight G Street Kingpin');
    if (bikes().length > 0) pinGetaway('AUTO_DEPOT_CHOP', 'Davis Train Depot Chop Shop', chopSpot, 'gold');
    else clearAutoGetawayPin('AUTO_ARBORETUM_FENCE');
  }

  function chop() {
    const total = bikes().reduce((s, b) => s + b.value, 0);
    carried = carried.filter((c) => c.kind !== 'BIKE');
    wallet.add(total); syncLoot();
    toast(`Chopped. +$${total} AggieBucks.`, 'good');
    done('CHOP', { value: total });
    if (carriedRegisters().length > 0) pinGetaway('AUTO_ARBORETUM_FENCE', 'Arboretum Culvert Fence (Crack Register)', fenceSpot, 'emerald');
    else clearAutoGetawayPin('AUTO_DEPOT_CHOP');
  }

  function passBills(spot) {
    cooldowns.set(spot.id, tuning.counterfeitCooldownS);
    if (rng() < tuning.counterfeitCatchChance) {
      heat.atLeast(2);
      toast('Cashier held your $20 up to the light. 2★', 'bad');
      done('COUNTERFEIT_CAUGHT', { storeId: spot.storeId });
      return;
    }
    const value = randInt(rng, ...tuning.counterfeitValue);
    wallet.add(value);
    toast(`Fake bills accepted. +$${value} in real change.`, 'good');
    done('COUNTERFEIT', { storeId: spot.storeId, value });
  }

  function tipCow(spot) {
    cooldowns.set(spot.id, tuning.cowCooldownS);
    wallet.add(tuning.cowPayout);
    bus.emit('cow:tipped', { spotId: spot.id, x: spot.x, z: spot.z, cowIndex: spot.cowIndex });
    toast(`Cow tipped (${(cowTips % tuning.cowGuardianEvery) + 1}/${tuning.cowGuardianEvery}). +$${tuning.cowPayout}`, 'good');
    done('COW_TIP', { value: tuning.cowPayout });
    if (rng() < tuning.cowWitnessChance) { heat.atLeast(1); toast('An Aggie Host saw that. 1★', 'bad'); }
    if (++cowTips % tuning.cowGuardianEvery === 0) {
      bus.emit('cow:guardian', { x: player.x, z: player.z });
      toast('The ground is shaking. The herd sent its ENFORCER. 🐂', 'bad');
    }
  }

  function buyCoffee() {
    if (!wallet.spend(tuning.coffeeCost)) return toast(`Cold brew is $${tuning.coffeeCost}. You're broke.`, 'bad');
    caffeine = tuning.caffeineSeconds;
    toast('Caffeinated: +25% speed for 60s.', 'good');
    done('COFFEE');
  }

  /** @param {Spot} spot */
  function campusHeist(spot) {
    const [minPayout, maxPayout] = spot.payout ?? [50, 150];
    const stars = spot.heatStars ?? 1;
    cooldowns.set(spot.id, spot.cooldownS ?? 150);
    const value = Math.round(randInt(rng, minPayout, maxPayout) * lootBonus);
    wallet.add(value);
    heat.atLeast(stars);
    toast(`Robbed ${spot.name}! +$${value} AggieBucks (+${stars}★)`, 'good');
    done('CAMPUS_HEIST', { value, storeId: spot.id });
    if (value >= 400) {
      doubleHaul = { amount: value, timeLeft: tuning.doubleHaulWindowS };
      bus.emit('ads:offer', { placementId: EXTRA_PLACEMENTS.REWARDED_DOUBLE_HAUL.placementId, amount: value, expiresInSeconds: tuning.doubleHaulWindowS });
    }
  }

  /** @param {{ toolId?: string }} [req] */
  function buy({ toolId } = {}) {
    const tool = toolId ? HEIST_TOOLS[/** @type {keyof typeof HEIST_TOOLS} */ (toolId)] : undefined; // untrusted bus input
    if (!tool) return;
    if (wallet.has(toolId)) return toast(`You already own ${tool.name}.`);
    if (!wallet.spend(tool.cost)) return toast(`Need $${tool.cost} for ${tool.name}.`, 'bad');
    wallet.own(toolId);
    toast(`Bought ${tool.name}.`, 'good');
    refreshSpeed();
  }

  function spray() {
    if (bust) return;
    if (!wallet.has('HOT_SAUCE_SPRAY')) return toast('Buy Ghost Pepper Spray on the AggiePhone.', 'bad');
    const hit = heat.spray();
    toast(hit < 0 ? 'Spray recharging…' : hit ? `Ghost pepper'd ${hit} cop(s)!` : 'Sprayed the air. Nobody close enough.', hit > 0 ? 'good' : 'info');
  }

  function refreshSpeed() {
    const regs = carriedRegisters();
    let multiplier = 1, reason = 'normal';
    if (nitro > 0) { multiplier = tuning.nitroMultiplier; reason = 'nitro'; }
    else if (regs.length > 0 && !wallet.has('CARGO_EBIKE') && !equippedBikeSpec?.negatesRegisterSlowdown) {
      const baseCarry = PARODY_TARGETS[regs[0].storeId].carrySpeedMultiplier;
      multiplier = regs.length === 1 ? baseCarry : regs.length === 2 ? Math.min(baseCarry, 0.70) : Math.min(baseCarry, 0.65);
      reason = 'register';
    }
    if (caffeine > 0) { multiplier = Math.round(multiplier * tuning.caffeineMultiplier * 1000) / 1000; reason += '+caffeine'; }
    if (multiplier !== lastMult) { lastMult = multiplier; bus.emit('player:speedMultiplier', { multiplier, reason }); }
  }

  function nearest() {
    /** @type {{ spot: Spot, spec: Spec } | null} */
    let best = null;
    let bestD = Infinity;
    for (const s of [...SPOTS, ...liveCows]) {
      const d = Math.hypot(player.x - s.x, player.z - s.z);
      if (d <= s.radius && d < bestD) { const spec = specFor(s); if (spec) { best = { spot: s, spec }; bestD = d; } }
    }
    return best;
  }

  function update(dt) {
    clockT += dt;
    hour = (hour + dt * 24 / CLOCK_CONFIG.realSecondsPerGameDay) % 24;
    for (const [k, v] of cooldowns) cooldowns.set(k, v - dt);

    if (nitro > 0) {
      nitro = Math.max(0, nitro - dt);
      const s = Math.ceil(nitro);
      if (s !== lastNitroEmit) { lastNitroEmit = s; bus.emit('buff:nitro', { active: nitro > 0, secondsLeft: s }); }
    }
    if (caffeine > 0) {
      caffeine = Math.max(0, caffeine - dt);
      const s = Math.ceil(caffeine);
      if (s !== lastCaffeineEmit) { lastCaffeineEmit = s; bus.emit('buff:caffeine', { active: caffeine > 0, secondsLeft: s }); }
    }
    if (doubleHaul && (doubleHaul.timeLeft -= dt) <= 0) doubleHaul = null;
    if (spotlightToastCd > 0) spotlightToastCd = Math.max(0, spotlightToastCd - dt);
    refreshSpeed();

    if (bust) {
      if (!bust.adPlaying && (bust.timeLeft -= dt) <= 0) resolveBust(false);
      return;
    }

    if (heist?.phase !== 'RIPPING' && chainWindowLeft > 0 && carriedRegisters().length > 0 && !chainAlarmTripped) {
      chainWindowLeft = Math.max(0, chainWindowLeft - dt);
    }

    if (heist?.phase === 'RIPPING') {
      heist.secondsLeft = Math.max(0, heist.secondsLeft - dt);
      if (isNight()) chainWindowLeft = heist.secondsLeft;
      if (heist.secondsLeft === 0 && !heist.alarm) {
        heist.alarm = true;
        chainAlarmTripped = true;
        chainWindowLeft = 0;
        const alarmStars = heist.chained ? 3 : 2;
        heat.add(alarmStars);
        toast(heist.chained ? 'Multi-store silent alarm tripped! +3★' : 'Silent alarm tripped!', 'bad');
      }
      const store = PARODY_TARGETS[heist.storeId];
      const s = SPOTS.find((p) => p.id === `${store.id}:REGISTER`);
      if (Math.hypot(player.x - s.x, player.z - s.z) > tuning.abandonDistance) {
        cooldowns.set(s.id, tuning.storeCooldownS);
        const prevRegs = carriedRegisters();
        if (prevRegs.length > 0) {
          heist = { storeId: prevRegs[prevRegs.length - 1].storeId, phase: 'CARRYING', secondsLeft: 0 };
          chainWindowLeft = 0;
          emitHeist();
          toast('Chain target abandoned — get your registers to the Fence!');
        } else {
          bus.emit('heist:state', { storeId: store.id, phase: 'IDLE', secondsLeft: 0, lootValue: 0 });
          heist = null;
          chainWindowLeft = 0;
          chainAlarmTripped = false;
          toast('Heist abandoned.');
        }
      } else if (Math.ceil(heist.secondsLeft) !== heist.lastEmit) { heist.lastEmit = Math.ceil(heist.secondsLeft); emitHeist(); }
    }

    if (heist?.phase === 'RIPPING' || carryingRegister()) {
      for (const cam of CAMERAS) {
        if (!camsTripped.has(cam.id) && inCameraCone(cam, clockT, player.x, player.z)) {
          camsTripped.add(cam.id); heat.add(1); toast('Caught on a security camera! +1★', 'bad');
        }
      }
    }

    const near = nearest();
    const reqMs = near ? effectiveHoldMs(near.spec.holdMs) : 0;
    const key = near ? `${near.spot.id}|${near.spec.label}|${reqMs}` : '';
    if (key !== lastPromptKey) {
      lastPromptKey = key;
      bus.emit('interact:prompt', near
        ? { targetId: near.spot.id, label: near.spec.label, key: 'E', holdDurationMs: reqMs }
        : { targetId: null, label: '', key: 'E', holdDurationMs: 0 });
    }

    if (!eDown) eLatch = false;
    const canAct = near && (near.spec.act || near.spec.rip) && eDown && !eLatch;
    if (canAct) {
      if (hold.id !== near.spot.id) hold = { id: near.spot.id, ms: 0 };
      let progress;
      if (near.spec.rip && heist) {
        heist.ripMs = (heist.ripMs ?? 0) + dt * 1000;
        progress = reqMs > 0 ? Math.min(1, heist.ripMs / reqMs) : 1;
        bus.emit('interact:progress', { targetId: near.spot.id, progress });
        if (progress >= 1) { completeRip(heist); hold = { id: null, ms: 0 }; eLatch = true; }
      } else {
        hold.ms += dt * 1000;
        progress = reqMs > 0 ? Math.min(1, hold.ms / reqMs) : 1;
        bus.emit('interact:progress', { targetId: near.spot.id, progress });
        if (progress >= 1) { near.spec.act?.(); hold = { id: null, ms: 0 }; eLatch = true; }
      }
    } else if (hold.id) {
      bus.emit('interact:progress', { targetId: hold.id, progress: 0 });
      hold = { id: null, ms: 0 };
    }

    heat.update(dt);
    if (heat.stars > peakStars) peakStars = heat.stars;
    if (!heat.stars && peakStars && !bust) { done('ESCAPE', { stars: peakStars }); peakStars = 0; }
  }

  const offs = [
    bus.on('player:move', (d) => { if (!bust && Number.isFinite(d?.x) && Number.isFinite(d?.z)) { player.x = d.x; player.z = d.z; } }),
    bus.on('cows:update', (d) => {
      liveCows = (Array.isArray(d?.cows) ? d.cows : [])
        .filter((c) => !c.tipped && Number.isFinite(c.x) && Number.isFinite(c.z))
        .map((c) => ({ id: `TERCERO_COW_${c.id}`, kind: 'COW', x: c.x, z: c.z, radius: 2.6, name: 'Tercero cow', cowIndex: c.id }));
    }),
    bus.on('time:tick', (d) => { if (Number.isFinite(d?.hourFloat)) hour = d.hourFloat; }),
    bus.on('input:interact', (d) => { eDown = Boolean(d?.down); }),
    bus.on('input:spray', spray),
    bus.on('pursuit:spotlight', (d) => {
      if (bust || godMode || heat.stars < 4) return;
      heat.spotlightLock(Number(d?.x) || player.x, Number(d?.z) || player.z);
      if (spotlightToastCd <= 0) {
        spotlightToastCd = 14;
        toast(
          d?.source === 'CHOPPER'
            ? '🔦 Chopper searchlight locked on! Duck into a Hide Zone!'
            : '🔦 PD Cruiser spotlight pinned you! Break line of sight!',
          'bad',
        );
      }
    }),
    bus.on('shop:buy', buy),
    bus.on('bust:accept', () => bust && resolveBust(false)),
    bus.on('ads:watch', (d) => { if (bust && d?.placementId === AD_PLACEMENTS.REWARDED_INSTANT_BAIL.placementId) bust.adPlaying = true; }),
    bus.on('ads:failed', (d) => { if (bust && d?.placementId === AD_PLACEMENTS.REWARDED_INSTANT_BAIL.placementId) bust.adPlaying = false; }),
    bus.on('rank:update', (d) => { if (Number.isFinite(d?.lootMultiplier)) lootBonus = d.lootMultiplier; }),
    bus.on('perks:update', (d) => {
      if (d?.holdDurationMult != null && Number.isFinite(Number(d.holdDurationMult))) {
        holdDurationMult = Math.max(0.6, Math.min(1, Number(d.holdDurationMult)));
      }
    }),
    bus.on('gps:pin', (d) => {
      if (!d) autoGetawayPinId = null;
      else if (d.autoGetaway) autoGetawayPinId = String(d.id || '');
      else autoGetawayPinId = null;
    }),
    bus.on('sprint:complete', (d) => {
      const cash = Math.max(0, Math.min(2500, Math.round(Number(d?.rewardCash) || 0)));
      if (cash > 0) wallet.add(cash);
    }),
    bus.on('campusEvent:reward', (d) => {
      const cash = Math.max(0, Math.min(2500, Math.round(Number(d?.cash) || 0)));
      const spins = Math.max(0, Math.min(10, Math.round(Number(d?.spins) || 0)));
      if (cash > 0) wallet.add(cash);
      if (spins > 0) wallet.addSpins(spins);
    }),
    bus.on('garage:update', (d) => { equippedBikeSpec = d?.bikeSpec ?? null; refreshSpeed(); }),
    bus.on('turkey:splat', (d) => {
      const reward = Math.min(60, 10 + Math.max(1, Math.round(Number(d?.combo) || 1)) * 5);
      wallet.add(reward);
    }),
    bus.on('ads:rewarded', (d) => {
      if (d?.placementId === EXTRA_PLACEMENTS.REWARDED_DOUBLE_HAUL.placementId && doubleHaul) {
        wallet.add(doubleHaul.amount);
        toast(`Haul doubled! +$${doubleHaul.amount}`, 'good');
        doubleHaul = null;
      }
      if (d?.placementId === AD_PLACEMENTS.REWARDED_INSTANT_BAIL.placementId && bust) resolveBust(true);
      if (d?.placementId === AD_PLACEMENTS.REWARDED_NITRO_BIKE.placementId) {
        nitro = AD_PLACEMENTS.REWARDED_NITRO_BIKE.buffSeconds;
        toast('Turbo Cargo E-Bike: 5 minutes of max speed!', 'good');
      }
    }),
    bus.on('stunt:bank', (d) => {
      if (!d || d.bailed) return;
      const totalPts = Math.max(0, Math.round(Number(d.totalPoints) || 0));
      const cash = Math.max(0, Math.round(Number(d.cashReward) || 0));
      if (cash > 0) {
        wallet.add(cash);
        if (cash >= 25) toast(`+$${cash} Freestyle Combo Bonus (${totalPts.toLocaleString()} PTS)! 🚲✨`, 'good');
      }
      if (totalPts >= 2500) achieve('AGGIE_BMX_PRO', 'Shields X-Games Pro');
      if (totalPts >= 6000) achieve('DAVIS_STUNT_LEGEND', 'Legend of the Main Quad');
    }),
    bus.on('egghead:defeated', (d) => {
      const isFinal = Boolean(d?.isFinal);
      const cash = Math.max(0, Math.round(Number(d?.rewardCash) || (isFinal ? 10000 : 2500)));
      const spins = Math.max(0, Math.round(Number(d?.rewardSpins) || (isFinal ? 15 : 5)));
      const overdrive = isFinal ? 120 : 60;
      if (cash > 0) wallet.add(cash);
      if (spins > 0) wallet.addSpins(spins);
      caffeine = Math.max(caffeine, overdrive);
      nitro = Math.max(nitro, overdrive);
      refreshSpeed();
      achieve('SECRET_2AM_EGGHEAD', '4.0 at 2:00 AM (Defeated Egghead Boss)');
      if (isFinal) {
        achieve('EGGHEAD_PANTHEON_CONQUEROR', 'Pantheon of Arneson (Defeated Final Server Egghead)');
        toast(
          `⚡🏆 SERVER FINAL EGGHEAD CONQUERED! +$${cash.toLocaleString()}, +${spins} Free Spins & 120s Overdrive!`,
          'good',
        );
      } else {
        const who = String(d?.bossName || "Arneson's Egghead");
        toast(
          `👁️🏆 DEFEATED ${who.toUpperCase()}! +$${cash.toLocaleString()}, +${spins} Free Spins & 60s Overdrive!`,
          'good',
        );
      }
    }),
    bus.on('admin:command', (d) => {
      const cmd = String(d?.cmd || '').toLowerCase();
      const args = Array.isArray(d?.args) ? d.args.map((a) => String(a)) : [];
      if (cmd === 'cash' || cmd === 'money' || cmd === 'bucks' || cmd === 'give') {
        if ((args[0] || '').toLowerCase() === 'set') {
          const target = Math.max(0, Math.min(999_999_999, Math.round(Number(args[1]) || 0)));
          const cur = wallet.aggieBucks;
          if (target >= cur) wallet.add(target - cur);
          else wallet.spend(cur - target);
          toast(`[ADMIN] Wallet set to $${wallet.aggieBucks.toLocaleString()} AggieBucks! 💰`, 'good');
        } else {
          const raw = Number(args[0]);
          const amt = Number.isFinite(raw) && args[0] !== undefined && args[0] !== '' ? Math.round(raw) : 10000;
          if (amt >= 0) {
            wallet.add(amt);
            toast(`[ADMIN] +$${amt.toLocaleString()} AggieBucks (Wallet: $${wallet.aggieBucks.toLocaleString()}) 💰`, 'good');
          } else {
            const sub = Math.min(wallet.aggieBucks, Math.abs(amt));
            wallet.spend(sub);
            toast(`[ADMIN] -$${sub.toLocaleString()} AggieBucks (Wallet: $${wallet.aggieBucks.toLocaleString()})`, 'info');
          }
        }
      } else if (cmd === 'spins' || cmd === 'freespins') {
        const raw = Number(args[0]);
        const n = Math.max(1, Math.min(9999, Math.round(Number.isFinite(raw) && raw > 0 ? raw : 25)));
        wallet.addSpins(n);
        toast(`[ADMIN] +${n} Free Slot Spins (Total: ${wallet.freeSpins}) 🎰`, 'good');
      } else if (cmd === 'heat' || cmd === 'wanted' || cmd === 'stars') {
        const raw = Number(args[0]);
        const n = Math.max(0, Math.min(5, Math.round(Number.isFinite(raw) ? raw : 0)));
        if (bust) {
          bust = null;
          const reg = carryingRegister();
          heist = reg ? { storeId: reg.storeId, phase: 'CARRYING', secondsLeft: 0 } : null;
          if (heist) emitHeist();
          else bus.emit('heist:state', { storeId: null, phase: 'IDLE', secondsLeft: 0, lootValue: 0 });
        }
        heat.set(n);
        if (!n) peakStars = 0;
        toast(n ? `[ADMIN] Wanted Heat set to ${n}★!` : '[ADMIN] Wanted Heat cleared (0★).', n ? 'bad' : 'good');
      } else if (cmd === 'clearheat' || cmd === 'noheat' || cmd === 'bail') {
        if (bust) resolveBust(true);
        else {
          peakStars = 0;
          heat.clear();
          toast('[ADMIN] Heat cleared & cops called off! ⭐', 'good');
        }
      } else if (cmd === 'tools') {
        for (const id of Object.keys(HEIST_TOOLS)) wallet.own(id);
        refreshSpeed();
        toast('[ADMIN] Unlocked all Heist Tools (Golden Cutters, Pepper Spray, Cargo E-Bike)! 🧰', 'good');
      } else if (cmd === 'cooldowns' || cmd === 'resetcooldowns') {
        cooldowns.clear();
        camsTripped.clear();
        toast('[ADMIN] Reset all heist, store & spot cooldowns!', 'good');
      } else if (cmd === 'unlockall' || cmd === 'maxout') {
        if (bust) resolveBust(true);
        else {
          peakStars = 0;
          heat.clear();
        }
        for (const id of Object.keys(HEIST_TOOLS)) wallet.own(id);
        wallet.add(50000);
        wallet.addSpins(50);
        cooldowns.clear();
        refreshSpeed();
        toast('[ADMIN] UNLOCKED ALL: +$50,000, +50 Spins, All Bikes, Tools, Cosmetics, Lore & Lv.7 Kingpin! 👑', 'good');
      } else if (cmd === 'god' || cmd === 'godmode') {
        const a0 = (args[0] || '').toLowerCase();
        godMode = a0 === 'on' || a0 === '1' || a0 === 'true' ? true : a0 === 'off' || a0 === '0' || a0 === 'false' ? false : !godMode;
        heat.setImmune(godMode);
        if (godMode && bust) resolveBust(true);
      } else if (cmd === 'nitro') {
        nitro = AD_PLACEMENTS.REWARDED_NITRO_BIKE.buffSeconds;
        refreshSpeed();
      } else if (cmd === 'caffeine' || cmd === 'coffee') {
        caffeine = tuning.caffeineSeconds;
        refreshSpeed();
      }
    }),
  ];

  wallet.emit();
  bus.emit('inventory:update', { tools: wallet.tools });

  return {
    update,
    heat,
    player,
    setInteract(down) { eDown = Boolean(down); },
    spray,
    get hour() { return hour; },
    get clockT() { return clockT; }, // camera sweep phase, for drawing cones
    get heist() { return heist; },
    get carried() { return carried; },
    get bust() { return bust; },
    get nitro() { return nitro; },
    get caffeine() { return caffeine; },
    get godMode() { return godMode; },
    get doubleHaul() { return doubleHaul; },
    /** @type {ReturnType<typeof createMissions> | null} */
    missions: null,
    /** @type {ReturnType<typeof createGarage> | null} */
    garage: null,
    /** @type {ReturnType<typeof createLore> | null} */
    lore: null,
    /** @type {ReturnType<typeof createBank> | null} */
    bank: null,
    dispose() { offs.forEach((f) => f()); },
  };
}

const isCrimeTyping = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) || e.target?.isContentEditable;

/** Browser boot: keyboard E/Q + rAF loop. Returns the crime instance. */
export function startCrime() {
  const crime = createCrime({ storage: globalThis.localStorage });
  crime.missions = createMissions(); // after crime so its first 'rank:update' sets the loot bonus
  crime.garage = createGarage();
  crime.lore = createLore();
  crime.bank = createBank();
  addEventListener('keydown', (e) => {
    if (isCrimeTyping(e) || e.repeat) return;
    if (e.code === 'KeyE') crime.setInteract(true);
    if (e.code === 'KeyQ') crime.spray();
  });
  addEventListener('keyup', (e) => { if (e.code === 'KeyE') crime.setInteract(false); });
  addEventListener('blur', () => crime.setInteract(false));
  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(0.1, (now - last) / 1000); // clamp: tab-switch spikes shouldn't teleport cops
    crime.update(dt);
    crime.bank?.update(dt);
    last = now;
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  return crime;
}
