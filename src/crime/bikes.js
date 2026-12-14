/**
 * Bike catalog, rider cosmetics, and garage persistence for Aggie Simulator.
 * Listens to 'garage:buyBike', 'garage:equipBike', 'garage:customize', and 'inventory:update'.
 * Emits 'garage:update' on init and whenever ownership, equipped bike, or cosmetics change.
 */
import { DavisBus } from '../../contracts/WORLD_CONTRACT.js';
import { sharedWallet } from './wallet.js';

const KEY = 'davisSim.garage.v1';

/**
 * @typedef {{ id: string, name: string, cost: number, speed: number, accel: number, drift: number, stuntPop: number, negatesRegisterSlowdown: boolean, frameStyle: string, desc: string }} BikeSpec
 * @typedef {{ id: string, name: string, hex: number, css: string, cost: number }} ColorOption
 * @typedef {{ id: string, name: string, hex: number, css: string, requiredTrophies: number }} TrophyCosmeticOption
 * @typedef {{ id: string, name: string, cost: number }} AccessoryOption
 * @typedef {{ ownedBikes: string[], equippedBike: string, bikeSpec: BikeSpec, ownedCosmetics: { bike: string[], hoodie: string[], accessories: string[] }, bikeColor: string, bikeColorHex: number, hoodieColor: string, hoodieColorHex: number, accessory: string, underglowColor: string, underglowHex: number, unlockedTrophies: number }} GarageState
 */

/** @type {Readonly<Record<'RUSTY_SINGLE' | 'FIXIE_RACER' | 'BMX_TRICKSTER' | 'CARGO_EBIKE' | 'AGGIE_GOLDEN_CRUISER', Readonly<BikeSpec>>>} */
export const BIKE_CATALOG = Object.freeze({
  RUSTY_SINGLE: Object.freeze({
    id: 'RUSTY_SINGLE',
    name: 'Rusty Single-Speed',
    cost: 0,
    speed: 40,
    accel: 34,
    drift: 1.0,
    stuntPop: 1.0,
    negatesRegisterSlowdown: false,
    frameStyle: 'rusty',
    desc: 'Classic MU bike-rack survivor. Squeaky chain, unstoppable spirit.',
  }),
  FIXIE_RACER: Object.freeze({
    id: 'FIXIE_RACER',
    name: 'Quad Fixie Racer',
    cost: 220,
    speed: 47,
    accel: 42,
    drift: 1.35,
    stuntPop: 1.05,
    negatesRegisterSlowdown: false,
    frameStyle: 'fixie',
    desc: 'No brakes, razor carving through the Silo Bike Circle.',
  }),
  BMX_TRICKSTER: Object.freeze({
    id: 'BMX_TRICKSTER',
    name: 'Arboretum Stunt BMX',
    cost: 350,
    speed: 43,
    accel: 46,
    drift: 1.25,
    stuntPop: 1.45,
    negatesRegisterSlowdown: false,
    frameStyle: 'bmx',
    desc: 'Huge ramp air, faster 360° spins & effortless backflips.',
  }),
  CARGO_EBIKE: Object.freeze({
    id: 'CARGO_EBIKE',
    name: 'Getaway Cargo E-Bike',
    cost: 850,
    speed: 50,
    accel: 48,
    drift: 1.15,
    stuntPop: 1.12,
    negatesRegisterSlowdown: true,
    frameStyle: 'cargo',
    desc: 'Haul stolen G St. cash registers at full speed with zero slowdown.',
  }),
  AGGIE_GOLDEN_CRUISER: Object.freeze({
    id: 'AGGIE_GOLDEN_CRUISER',
    name: 'Picnic Day Golden Cruiser',
    cost: 1500,
    speed: 56,
    accel: 54,
    drift: 1.42,
    stuntPop: 1.38,
    negatesRegisterSlowdown: true,
    frameStyle: 'cruiser',
    desc: 'Peak UC Davis drip. Outruns Davis PD cruisers on pure Aggie gold.',
  }),
});

export const CUSTOM_COLORS = Object.freeze({
  bike: Object.freeze([
    Object.freeze({ id: 'rust', name: 'Rusty Copper', hex: 0x9b4b2b, css: '#9b4b2b', cost: 0 }),
    Object.freeze({ id: 'navy', name: 'Aggie Navy', hex: 0x022851, css: '#022851', cost: 0 }),
    Object.freeze({ id: 'gold', name: 'Aggie Gold', hex: 0xffbf00, css: '#ffbf00', cost: 0 }),
    Object.freeze({ id: 'hotred', name: 'Crazy Hot Red', hex: 0xd93829, css: '#d93829', cost: 60 }),
    Object.freeze({ id: 'emerald', name: 'Arboretum Green', hex: 0x2e8b57, css: '#2e8b57', cost: 60 }),
    Object.freeze({ id: 'violet', name: 'Midnight Violet', hex: 0x8b5cf6, css: '#8b5cf6', cost: 90 }),
    Object.freeze({ id: 'cow', name: 'Tercero Cow Print', hex: 0xf4f1ea, css: '#f4f1ea', cost: 140 }),
  ]),
  hoodie: Object.freeze([
    Object.freeze({ id: 'navy', name: 'Aggie Navy', hex: 0x022851, css: '#022851', cost: 0 }),
    Object.freeze({ id: 'gold', name: 'Aggie Gold', hex: 0xffbf00, css: '#ffbf00', cost: 0 }),
    Object.freeze({ id: 'concrete', name: 'Death Star Gray', hex: 0x6b7280, css: '#6b7280', cost: 0 }),
    Object.freeze({ id: 'hotred', name: 'Hot Chicken Red', hex: 0xd93829, css: '#d93829', cost: 50 }),
    Object.freeze({ id: 'taps', name: 'TAPS Neon Vest', hex: 0xd4ff00, css: '#d4ff00', cost: 95 }),
    Object.freeze({ id: 'espresso', name: 'CoHo Espresso', hex: 0x4b2e20, css: '#4b2e20', cost: 50 }),
  ]),
  accessories: Object.freeze([
    Object.freeze({ id: 'none', name: 'None', cost: 0 }),
    Object.freeze({ id: 'crate', name: 'Milk Crate Basket', cost: 45 }),
    Object.freeze({ id: 'underglow', name: 'Neon Underglow', cost: 120 }),
    Object.freeze({ id: 'cowbell', name: 'Golden Cowbell', cost: 90 }),
    Object.freeze({ id: 'crown', name: 'Picnic Day Crown', cost: 250 }),
  ]),
});

export const TROPHY_COSMETICS = Object.freeze({
  bike: Object.freeze([
    Object.freeze({ id: 'trophy_bronze', name: 'Centennial Bronze', hex: 0xcd7f32, css: '#cd7f32', requiredTrophies: 5 }),
    Object.freeze({ id: 'trophy_sapphire', name: 'Gunrock Sapphire', hex: 0x0ea5e9, css: '#0ea5e9', requiredTrophies: 10 }),
    Object.freeze({ id: 'trophy_amethyst', name: '2AM Phantom Amethyst', hex: 0xc026d3, css: '#c026d3', requiredTrophies: 15 }),
    Object.freeze({ id: 'trophy_champion', name: 'Champion 22K Gold', hex: 0xffe066, css: '#ffe066', requiredTrophies: 22 }),
  ]),
  underglow: Object.freeze([
    Object.freeze({ id: 'cyan', name: 'Electric Cyan', hex: 0x00e5ff, css: '#00e5ff', requiredTrophies: 0 }),
    Object.freeze({ id: 'gold', name: 'Aggie Gold Neon', hex: 0xffbf00, css: '#ffbf00', requiredTrophies: 5 }),
    Object.freeze({ id: 'emerald', name: 'Arboretum Emerald', hex: 0x10b981, css: '#10b981', requiredTrophies: 10 }),
    Object.freeze({ id: 'crimson', name: '2AM Heist Crimson', hex: 0xff2e63, css: '#ff2e63', requiredTrophies: 15 }),
    Object.freeze({ id: 'prismatic', name: 'Pantheon Prismatic', hex: 0xd946ef, css: 'linear-gradient(90deg,#00e5ff,#d946ef,#ffbf00)', requiredTrophies: 22 }),
  ]),
});

/** @param {unknown} id @returns {string | null} */
function validUnderglowId(id) {
  if (typeof id !== 'string') return null;
  return TROPHY_COSMETICS.underglow.some((u) => u.id === id) ? id : null;
}

/** @param {string} id @returns {ColorOption | TrophyCosmeticOption | undefined} */
const findBikeColorOpt = (id) =>
  CUSTOM_COLORS.bike.find((c) => c.id === id) || TROPHY_COSMETICS.bike.find((c) => c.id === id);

/** @param {string} id @returns {ColorOption | undefined} */
const findHoodieColorOpt = (id) => CUSTOM_COLORS.hoodie.find((c) => c.id === id);

/** @param {string} id @returns {TrophyCosmeticOption | undefined} */
const findUnderglowOpt = (id) => TROPHY_COSMETICS.underglow.find((u) => u.id === id);

/** @param {string} id @returns {BikeSpec | undefined} */
const getBikeSpec = (id) => BIKE_CATALOG[/** @type {keyof typeof BIKE_CATALOG} */ (id)];

/** @type {Readonly<Record<string, keyof typeof BIKE_CATALOG>>} */
const BIKE_ALIASES = Object.freeze({
  '1': 'RUSTY_SINGLE',
  rusty: 'RUSTY_SINGLE',
  single: 'RUSTY_SINGLE',
  rusty_single: 'RUSTY_SINGLE',
  rustysingle: 'RUSTY_SINGLE',
  '2': 'FIXIE_RACER',
  fixie: 'FIXIE_RACER',
  racer: 'FIXIE_RACER',
  fixie_racer: 'FIXIE_RACER',
  fixieracer: 'FIXIE_RACER',
  '3': 'BMX_TRICKSTER',
  bmx: 'BMX_TRICKSTER',
  trickster: 'BMX_TRICKSTER',
  stunt: 'BMX_TRICKSTER',
  bmx_trickster: 'BMX_TRICKSTER',
  bmxtrickster: 'BMX_TRICKSTER',
  aggie_bmx: 'BMX_TRICKSTER',
  aggiebmx: 'BMX_TRICKSTER',
  '4': 'CARGO_EBIKE',
  cargo: 'CARGO_EBIKE',
  ebike: 'CARGO_EBIKE',
  cargo_ebike: 'CARGO_EBIKE',
  cargoebike: 'CARGO_EBIKE',
  '5': 'AGGIE_GOLDEN_CRUISER',
  cruiser: 'AGGIE_GOLDEN_CRUISER',
  golden: 'AGGIE_GOLDEN_CRUISER',
  gold: 'AGGIE_GOLDEN_CRUISER',
  golden_cruiser: 'AGGIE_GOLDEN_CRUISER',
  goldencruiser: 'AGGIE_GOLDEN_CRUISER',
  aggie_golden_cruiser: 'AGGIE_GOLDEN_CRUISER',
  aggiegoldencruiser: 'AGGIE_GOLDEN_CRUISER',
});

/**
 * @template {{ id: string, cost: number }} T
 * @param {readonly T[]} list
 * @param {unknown} savedIds
 * @returns {Set<string>}
 */
function initOwnedCosmeticSet(list, savedIds) {
  const valid = new Set(list.map((item) => item.id));
  const owned = new Set(list.filter((item) => item.cost === 0).map((item) => item.id));
  if (Array.isArray(savedIds)) {
    for (const id of savedIds) {
      if (typeof id === 'string' && valid.has(id)) owned.add(id);
    }
  }
  return owned;
}

/**
 * @param {{ bus?: import('./wallet.js').Bus, wallet?: ReturnType<typeof sharedWallet>, storage?: import('./wallet.js').KV | null }} [opts]
 */
export function createGarage({ bus = DavisBus, wallet = sharedWallet(), storage = globalThis.localStorage } = {}) {
  /** @type {Record<string, any>} */
  let saved = {};
  try { saved = JSON.parse(storage?.getItem(KEY) || '{}') || {}; } catch { /* corrupt save: start fresh */ }

  /** @type {Set<string>} */
  const ownedBikes = new Set(['RUSTY_SINGLE']);
  if (Array.isArray(saved.ownedBikes)) {
    for (const id of saved.ownedBikes) {
      if (typeof id === 'string' && getBikeSpec(id)) ownedBikes.add(id);
    }
  }
  if (wallet.has('CARGO_EBIKE')) ownedBikes.add('CARGO_EBIKE');

  let equippedBike = (typeof saved.equippedBike === 'string' && ownedBikes.has(saved.equippedBike))
    ? saved.equippedBike
    : 'RUSTY_SINGLE';

  const savedCosmetics = (saved.ownedCosmetics && typeof saved.ownedCosmetics === 'object') ? saved.ownedCosmetics : {};
  const ownedCosmetics = {
    bike: initOwnedCosmeticSet(CUSTOM_COLORS.bike, savedCosmetics.bike),
    hoodie: initOwnedCosmeticSet(CUSTOM_COLORS.hoodie, savedCosmetics.hoodie),
    accessories: initOwnedCosmeticSet(CUSTOM_COLORS.accessories, savedCosmetics.accessories),
  };
  if (Array.isArray(savedCosmetics.bike)) {
    for (const id of savedCosmetics.bike) {
      if (typeof id === 'string' && TROPHY_COSMETICS.bike.some((c) => c.id === id)) {
        ownedCosmetics.bike.add(id);
      }
    }
  }
  if (typeof saved.bikeColor === 'string' && TROPHY_COSMETICS.bike.some((c) => c.id === saved.bikeColor)) {
    ownedCosmetics.bike.add(saved.bikeColor);
  }

  let unlockedTrophies = 0;
  let bikeColor = (typeof saved.bikeColor === 'string' && ownedCosmetics.bike.has(saved.bikeColor)) ? saved.bikeColor : 'rust';
  let hoodieColor = (typeof saved.hoodieColor === 'string' && ownedCosmetics.hoodie.has(saved.hoodieColor)) ? saved.hoodieColor : 'navy';
  let accessory = (typeof saved.accessory === 'string' && ownedCosmetics.accessories.has(saved.accessory)) ? saved.accessory : 'none';
  let underglowColor = validUnderglowId(saved?.underglowColor) || 'cyan';

  const toast = (text, tone = 'info') => bus.emit('toast', { text, tone });

  /** @returns {GarageState} */
  function getState() {
    const bikeSpec = getBikeSpec(equippedBike) || BIKE_CATALOG.RUSTY_SINGLE;
    const bikeColorHex = findBikeColorOpt(bikeColor)?.hex ?? CUSTOM_COLORS.bike[0].hex;
    const hoodieColorHex = findHoodieColorOpt(hoodieColor)?.hex ?? CUSTOM_COLORS.hoodie[0].hex;
    const underglowHex = findUnderglowOpt(underglowColor)?.hex ?? TROPHY_COSMETICS.underglow[0].hex;
    return {
      ownedBikes: [...ownedBikes],
      equippedBike,
      bikeSpec,
      ownedCosmetics: {
        bike: [...ownedCosmetics.bike],
        hoodie: [...ownedCosmetics.hoodie],
        accessories: [...ownedCosmetics.accessories],
      },
      bikeColor,
      bikeColorHex,
      hoodieColor,
      hoodieColorHex,
      accessory,
      underglowColor,
      underglowHex,
      unlockedTrophies,
    };
  }

  function save() {
    try {
      storage?.setItem(KEY, JSON.stringify({
        ownedBikes: [...ownedBikes],
        equippedBike,
        ownedCosmetics: {
          bike: [...ownedCosmetics.bike],
          hoodie: [...ownedCosmetics.hoodie],
          accessories: [...ownedCosmetics.accessories],
        },
        bikeColor,
        hoodieColor,
        accessory,
        underglowColor,
      }));
    } catch { /* quota/private mode */ }
  }

  function emitUpdate() {
    save();
    bus.emit('garage:update', getState());
  }

  /** @param {string} bikeId */
  function buyBike(bikeId) {
    const spec = typeof bikeId === 'string' ? getBikeSpec(bikeId) : undefined;
    if (!spec) return false;
    if (ownedBikes.has(spec.id)) {
      if (equippedBike !== spec.id) {
        equippedBike = spec.id;
        emitUpdate();
      }
      toast(`You already own ${spec.name}.`);
      return false;
    }
    if (!wallet.spend(spec.cost)) {
      toast(`Need $${spec.cost} for ${spec.name}.`, 'bad');
      return false;
    }
    ownedBikes.add(spec.id);
    equippedBike = spec.id;
    if (spec.id === 'CARGO_EBIKE' && !wallet.has('CARGO_EBIKE')) {
      wallet.own('CARGO_EBIKE');
    }
    toast(`Bought & equipped ${spec.name}!`, 'good');
    emitUpdate();
    return true;
  }

  /** @param {string} bikeId */
  function equipBike(bikeId) {
    if (typeof bikeId !== 'string' || !ownedBikes.has(bikeId)) return false;
    equippedBike = bikeId;
    emitUpdate();
    return true;
  }

  /**
   * @param {{ bikeColor?: string, hoodieColor?: string, accessory?: string, underglowColor?: string }} [req]
   */
  function customize({ bikeColor: nextBikeColor, hoodieColor: nextHoodieColor, accessory: nextAccessory, underglowColor: nextUnderglowColor } = {}) {
    let changed = false;

    if (typeof nextBikeColor === 'string') {
      const opt = CUSTOM_COLORS.bike.find((c) => c.id === nextBikeColor);
      if (opt) {
        if (!ownedCosmetics.bike.has(opt.id)) {
          if (opt.cost > 0) {
            if (!wallet.spend(opt.cost)) {
              toast(`Need $${opt.cost} for ${opt.name}.`, 'bad');
            } else {
              ownedCosmetics.bike.add(opt.id);
              bikeColor = opt.id;
              changed = true;
              toast(`Unlocked ${opt.name} bike paint!`, 'good');
            }
          } else {
            ownedCosmetics.bike.add(opt.id);
            bikeColor = opt.id;
            changed = true;
          }
        } else if (bikeColor !== opt.id) {
          bikeColor = opt.id;
          changed = true;
        }
      } else {
        const tOpt = TROPHY_COSMETICS.bike.find((c) => c.id === nextBikeColor);
        if (tOpt) {
          if (unlockedTrophies < tOpt.requiredTrophies) {
            toast(`Requires ${tOpt.requiredTrophies} Achievements unlocked!`, 'bad');
          } else {
            ownedCosmetics.bike.add(tOpt.id);
            bikeColor = tOpt.id;
            changed = true;
            toast(`Equipped Trophy Paint: ${tOpt.name}!`, 'good');
          }
        }
      }
    }

    if (typeof nextHoodieColor === 'string') {
      const opt = CUSTOM_COLORS.hoodie.find((c) => c.id === nextHoodieColor);
      if (opt) {
        if (!ownedCosmetics.hoodie.has(opt.id)) {
          if (opt.cost > 0) {
            if (!wallet.spend(opt.cost)) {
              toast(`Need $${opt.cost} for ${opt.name}.`, 'bad');
            } else {
              ownedCosmetics.hoodie.add(opt.id);
              hoodieColor = opt.id;
              changed = true;
              toast(`Unlocked ${opt.name} hoodie!`, 'good');
            }
          } else {
            ownedCosmetics.hoodie.add(opt.id);
            hoodieColor = opt.id;
            changed = true;
          }
        } else if (hoodieColor !== opt.id) {
          hoodieColor = opt.id;
          changed = true;
        }
      }
    }

    if (typeof nextAccessory === 'string') {
      const opt = CUSTOM_COLORS.accessories.find((a) => a.id === nextAccessory);
      if (opt) {
        if (!ownedCosmetics.accessories.has(opt.id)) {
          if (opt.cost > 0) {
            if (!wallet.spend(opt.cost)) {
              toast(`Need $${opt.cost} for ${opt.name}.`, 'bad');
            } else {
              ownedCosmetics.accessories.add(opt.id);
              accessory = opt.id;
              changed = true;
              toast(`Unlocked ${opt.name}!`, 'good');
            }
          } else {
            ownedCosmetics.accessories.add(opt.id);
            accessory = opt.id;
            changed = true;
          }
        } else if (accessory !== opt.id) {
          accessory = opt.id;
          changed = true;
        }
      }
    }

    if (typeof nextUnderglowColor === 'string') {
      const uOpt = TROPHY_COSMETICS.underglow.find((u) => u.id === nextUnderglowColor);
      if (uOpt) {
        if (unlockedTrophies < uOpt.requiredTrophies) {
          toast(`Requires ${uOpt.requiredTrophies} Achievements unlocked!`, 'bad');
        } else {
          underglowColor = uOpt.id;
          if (ownedCosmetics.accessories.has('underglow') || unlockedTrophies >= 10) {
            ownedCosmetics.accessories.add('underglow');
            accessory = 'underglow';
          }
          changed = true;
          toast(`Equipped Underglow: ${uOpt.name}!`, 'good');
        }
      }
    }

    if (changed) emitUpdate();
    return changed;
  }

  /**
   * Free admin grant & equip by ID or alias (e.g. 'cruiser', 'bmx', 'fixie', 'cargo', 'rusty').
   * @param {string} [query]
   * @returns {BikeSpec | null}
   */
  function grantAndEquip(query = 'cruiser') {
    const key = String(query || 'cruiser').trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
    const id = BIKE_ALIASES[key] || (getBikeSpec(String(query || '').trim().toUpperCase()) ? /** @type {keyof typeof BIKE_CATALOG} */ (String(query).trim().toUpperCase()) : undefined);
    const spec = id ? getBikeSpec(id) : undefined;
    if (!spec) return null;
    ownedBikes.add(spec.id);
    equippedBike = spec.id;
    if (spec.id === 'CARGO_EBIKE' && !wallet.has('CARGO_EBIKE')) {
      wallet.own('CARGO_EBIKE');
    }
    emitUpdate();
    return spec;
  }

  /** Free admin unlock of every bike and rider cosmetic, equipping the Golden Cruiser. */
  function unlockAll() {
    for (const id of Object.keys(BIKE_CATALOG)) ownedBikes.add(id);
    if (!wallet.has('CARGO_EBIKE')) wallet.own('CARGO_EBIKE');
    for (const c of CUSTOM_COLORS.bike) ownedCosmetics.bike.add(c.id);
    for (const c of TROPHY_COSMETICS.bike) ownedCosmetics.bike.add(c.id);
    for (const c of CUSTOM_COLORS.hoodie) ownedCosmetics.hoodie.add(c.id);
    for (const a of CUSTOM_COLORS.accessories) ownedCosmetics.accessories.add(a.id);
    unlockedTrophies = 22;
    equippedBike = 'AGGIE_GOLDEN_CRUISER';
    if (bikeColor === 'rust') bikeColor = 'gold';
    if (accessory === 'none') accessory = 'crown';
    emitUpdate();
  }

  const offs = [
    bus.on('garage:buyBike', (d) => { if (d?.bikeId) buyBike(d.bikeId); }),
    bus.on('garage:equipBike', (d) => { if (d?.bikeId) equipBike(d.bikeId); }),
    bus.on('garage:customize', (d) => { if (d && typeof d === 'object') customize(d); }),
    bus.on('perks:update', (d) => {
      const count = Math.max(0, Math.round(Number(d?.trophyCount) || 0));
      const needsUnderglow = count >= 10 && !ownedCosmetics.accessories.has('underglow');
      if (count !== unlockedTrophies || needsUnderglow) {
        unlockedTrophies = count;
        if (needsUnderglow) ownedCosmetics.accessories.add('underglow');
        emitUpdate();
      }
    }),
    bus.on('inventory:update', (d) => {
      if (Array.isArray(d?.tools) && d.tools.includes('CARGO_EBIKE') && !ownedBikes.has('CARGO_EBIKE')) {
        ownedBikes.add('CARGO_EBIKE');
        emitUpdate();
      }
    }),
    bus.on('admin:command', (d) => {
      const cmd = String(d?.cmd || '').toLowerCase();
      const args = Array.isArray(d?.args) ? d.args : [];
      if (cmd === 'bike') {
        const spec = grantAndEquip(args[0] ? String(args[0]) : 'cruiser');
        if (spec) toast(`[ADMIN] Spawned & equipped ${spec.name}! 🚲`, 'good');
        else toast('Usage: /bike <rusty|fixie|bmx|cargo|cruiser>', 'bad');
      } else if (cmd === 'unlockall' || cmd === 'maxout') {
        unlockAll();
      }
    }),
  ];

  emitUpdate();

  return {
    getState,
    buyBike,
    equipBike,
    customize,
    grantAndEquip,
    unlockAll,
    dispose() { offs.forEach((f) => f()); },
  };
}
