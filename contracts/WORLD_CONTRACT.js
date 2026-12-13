/**
 * AGGIE SIMULATOR — LOCKED PHASE-0 WORLD CONTRACT (TONIGHT BLITZ EDITION)
 * Shared single source of truth for Astra 6.3, Opus 5.5, and Carbon.
 * Zero-build ES Module: import directly in browser & tools.
 */

export const GAME_TITLE = 'Aggie Simulator';

export const WORLD_ORIGIN = Object.freeze({
  name: 'Memorial Union Flagpole',
  lat: 38.5419,
  lon: -121.7495,
  metersPerLatDegree: 111005.0,
  metersPerLonDegree: 86985.0, // cos(38.5419 deg) * 111319.5
  chunkSizeMeters: 250,
});

/** Convert real WGS84 [lat, lon] to Three.js world meters [x, z] (+X East, -Z North) */
export function latLonToWorld(lat, lon) {
  const x = (lon - WORLD_ORIGIN.lon) * WORLD_ORIGIN.metersPerLonDegree;
  const z = -(lat - WORLD_ORIGIN.lat) * WORLD_ORIGIN.metersPerLatDegree;
  return { x, z };
}

/** Turbo 8-minute day cycle so 2:00 AM G Street robberies trigger every 8 minutes */
export const CLOCK_CONFIG = Object.freeze({
  realSecondsPerGameDay: 480, // 8 real minutes = 24 game hours
  robberyStartHour: 2.0,      // 2:00 AM
  robberyEndHour: 5.0,        // 5:00 AM (60 real seconds of low-light prime heist time)
  startingHour: 17.25,        // Spawn right into Yolo Golden Hour
});

/** Locked GTA-Style Downtown Davis Parody Targets & Campus Landmarks */
export const PARODY_TARGETS = Object.freeze({
  CRAZY_DEEDS: {
    id: 'CRAZY_DEEDS',
    displayName: "Crazy Deeds Hot Chicken",
    parodyAddress: '219 G St.',
    lat: 38.5441,
    lon: -121.7392, // Downtown G Street
    ripDurationSeconds: 30,
    lootMin: 350,
    lootMax: 1200,
    carrySpeedMultiplier: 0.75,
    bathroomRaidPayout: 25, // Stolen paper towels + soap dispenser gag
  },
  WOODCHUCKS_PIZZA: {
    id: 'WOODCHUCKS_PIZZA',
    displayName: "Woodchuck's Pizza",
    parodyAddress: '238 G St.',
    lat: 38.5444,
    lon: -121.7390,
    ripDurationSeconds: 30,
    lootMin: 280,
    lootMax: 950,
    carrySpeedMultiplier: 0.75,
    bathroomRaidPayout: 20,
  },
  WUNDERPUB: {
    id: 'WUNDERPUB',
    displayName: 'G St. Wunderpub',
    parodyAddress: '228 G St.',
    lat: 38.5442,
    lon: -121.7391,
    ripDurationSeconds: 30,
    lootMin: 400,
    lootMax: 1350,
    carrySpeedMultiplier: 0.75,
    bathroomRaidPayout: 30,
  },
  MUSHKAS_CAFE: {
    id: 'MUSHKAS_CAFE',
    displayName: "Mushka's Roasters",
    parodyAddress: '610 2nd St.',
    lat: 38.5433,
    lon: -121.7405,
    ripDurationSeconds: 25,
    lootMin: 220,
    lootMax: 750,
    carrySpeedMultiplier: 0.8,
    bathroomRaidPayout: 15,
  },
});

export const CAMPUS_LANDMARKS = Object.freeze({
  MU_SPAWN: { id: 'MU_SPAWN', name: 'Memorial Union & CoHo', lat: 38.5419, lon: -121.7495 },
  SHIELDS_LIBRARY: { id: 'SHIELDS_LIBRARY', name: 'Shields Library', lat: 38.5397, lon: -121.7495 },
  DEATH_STAR: { id: 'DEATH_STAR', name: 'The Death Star (Social Sciences and Humanities)', lat: 38.54267, lon: -121.74823, clearsHeat: true },
  SILO_CASINO: { id: 'SILO_CASINO', name: 'The Silo & Sub-Basement Speakeasy', lat: 38.5387, lon: -121.7528 },
  TERCERO_COWS: { id: 'TERCERO_COWS', name: 'Tercero Dairy Cows', lat: 38.5364, lon: -121.7584 },
  ARBORETUM_FENCE: { id: 'ARBORETUM_FENCE', name: 'Arboretum Culvert Fence', lat: 38.5378, lon: -121.7485, cracksRegisters: true, clearsHeat: true },
  AMTRAK_DEPOT: { id: 'AMTRAK_DEPOT', name: 'Davis Train Depot', lat: 38.5435, lon: -121.7377, clearsHeat: true },
});

/** Slapstick-only heist tools (Zero firearms guardrail) */
export const HEIST_TOOLS = Object.freeze({
  BRICK: { id: 'BRICK', name: 'Quad Brick', cost: 0, doorBreachMs: 1200 },
  BOLT_CUTTERS: { id: 'BOLT_CUTTERS', name: 'Rusty Bolt Cutters', cost: 75, bikeCutMs: 3500 },
  GOLDEN_CUTTERS: { id: 'GOLDEN_CUTTERS', name: 'Golden Bolt Cutters', cost: 600, bikeCutMs: 1200 },
  HOT_SAUCE_SPRAY: { id: 'HOT_SAUCE_SPRAY', name: 'Crazy Deeds Ghost Pepper Spray', cost: 120, stunCopSeconds: 4 },
  CARGO_EBIKE: { id: 'CARGO_EBIKE', name: 'Getaway Cargo E-Bike', cost: 850, negatesRegisterSlowdown: true },
});

/** Ads-First Monetization Placements (Rewarded Video + In-World Billboards) */
export const AD_PLACEMENTS = Object.freeze({
  REWARDED_SLOT_SPINS: {
    placementId: 'reward_5_free_spins',
    durationSeconds: 15,
    rewardSpins: 5,
    rewardAggieBucks: 150,
    ctaLabel: 'Watch 15s Ad -> +5 Free Spins & $150',
  },
  REWARDED_INSTANT_BAIL: {
    placementId: 'reward_instant_bail',
    durationSeconds: 15,
    keepsUnbankedLoot: true,
    ctaLabel: 'Watch 15s Ad -> Instant Bail (Keep Stolen Loot!)',
  },
  REWARDED_NITRO_BIKE: {
    placementId: 'reward_nitro_ebike_5m',
    durationSeconds: 10,
    buffSeconds: 300,
    ctaLabel: 'Watch 10s Ad -> 5-Min Turbo Cargo E-Bike',
  },
  IN_WORLD_BILLBOARDS: [
    { id: 'billboard_silo_circle', worldPos: { x: -285, y: 6, z: 355 }, size: [8, 4] },
    { id: 'billboard_g_street_arch', worldPos: { x: 895, y: 7, z: -245 }, size: [10, 4.5] },
    { id: 'billboard_silo_casino_wall', worldPos: { x: -290, y: -3, z: 360 }, size: [6, 3] },
  ],
});

/** Slot Machine Cabinets */
export const SLOT_CABINETS = Object.freeze({
  CRAZY_HOT_777: {
    id: 'CRAZY_HOT_777',
    title: 'Crazy Deeds Hot Cash 777',
    reels: 3,
    minBet: 10,
    maxBet: 250,
    symbols: ['DRUMSTICK', 'PAPER_TOWEL', 'HOT_SAUCE', 'CASH_REGISTER', 'AGGIE_777'],
    payoutMultipliers: { DRUMSTICK: 3, PAPER_TOWEL: 5, HOT_SAUCE: 10, CASH_REGISTER: 25, AGGIE_777: 77 },
    bonusTriggerSymbol: 'CASH_REGISTER', // 3x triggers 30s Register Smash Bonus
  },
  COW_JACKPOT: {
    id: 'COW_JACKPOT',
    title: 'Tercero Cow Progressive Jackpot',
    reels: 5,
    minBet: 25,
    maxBet: 500,
    symbols: ['BIKE_WHEEL', 'TURKEY', 'DEATH_STAR', 'MILK_JUG', 'GOLDEN_COW'],
    payoutMultipliers: { BIKE_WHEEL: 4, TURKEY: 8, DEATH_STAR: 15, MILK_JUG: 30, GOLDEN_COW: 150 },
    progressiveContributionRate: 0.04,
  },
});

/**
 * Typed Global Event Bus (`window.DavisBus`)
 * Events:
 *  - 'time:tick'        -> { hourFloat, isRobberyWindow, lightingPhase }
 *  - 'player:move'      -> { x, y, z, yaw, isBiking, carryingRegisterId, heatStars }
 *  - 'interact:prompt'  -> { targetId, label, key: 'E', holdDurationMs }
 *  - 'heist:state'      -> { storeId, phase: 'IDLE'|'RIPPING'|'CARRYING'|'CRACKED'|'BUSTED', secondsLeft, lootValue }
 *  - 'heat:change'      -> { stars: 0..5, chaserType: 'NONE'|'TAPS'|'AGGIE_HOST'|'DAVIS_PD_BIKE'|'PD_CRUISER'|'CHOPPER' }
 *  - 'slots:open'       -> { cabinetId }
 *  - 'slots:result'     -> { cabinetId, stops, payout, isJackpot, isBonusRound }
 *  - 'ads:watch'        -> { placementId }
 *  - 'ads:rewarded'     -> { placementId, grantedAt }
 *  - 'wallet:update'    -> { aggieBucks, freeSpins, unbankedLoot }
 */
class DavisEventBus extends EventTarget {
  emit(eventName, detail = {}) {
    this.dispatchEvent(new CustomEvent(eventName, { detail }));
  }
  on(eventName, handler) {
    const wrapped = (e) => handler(e.detail);
    this.addEventListener(eventName, wrapped);
    return () => this.removeEventListener(eventName, wrapped);
  }
}

export const DavisBus = (typeof window !== 'undefined')
  ? (window.DavisBus = window.DavisBus || new DavisEventBus())
  : new DavisEventBus();