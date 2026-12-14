/**
 * Collectible UC Davis campus lore plaques.
 * Listens to 'player:move' (auto-discovers when entering a plaque's radius) and 'lore:collect'.
 * Persists unlocked plaque IDs in localStorage and awards +$50 AggieBucks per discovery.
 */
import { DavisBus, CAMPUS_LANDMARKS, latLonToWorld } from '../../contracts/WORLD_CONTRACT.js';
import { storeWorldPoint } from '../world/storefronts.js';
import { sharedWallet } from './wallet.js';

const KEY = 'davisSim.lore.v1';

const at = (o) => latLonToWorld(o.lat, o.lon);
const mu = at(CAMPUS_LANDMARKS.MU_SPAWN);
const ds = at(CAMPUS_LANDMARKS.DEATH_STAR);
const silo = at(CAMPUS_LANDMARKS.SILO_CASINO);
const cows = at(CAMPUS_LANDMARKS.TERCERO_COWS);
const fence = at(CAMPUS_LANDMARKS.ARBORETUM_FENCE);
const crazyFront = storeWorldPoint('CRAZY_DEEDS', -4.6, -3.2);
const depot = at(CAMPUS_LANDMARKS.AMTRAK_DEPOT);

/**
 * @typedef {{ id: string, title: string, location: string, x: number, z: number, radius: number, reward: number, text: string }} LoreEntry
 */

/** @type {readonly Readonly<LoreEntry>[]} */
export const LORE_ENTRIES = Object.freeze([
  Object.freeze({
    id: 'LORE_GUNROCK',
    title: 'Gunrock the Mustang',
    location: 'Memorial Union Plaza',
    x: mu.x - 10,
    z: mu.z + 10,
    radius: 5.5,
    reward: 50,
    text: 'Named after a legendary 1921 U.S. Army cavalry stallion sent to UC Davis to sire riding horses, Gunrock became the blue-and-gold mustang mascot patrolling every Picnic Day and MU quad rally.',
  }),
  Object.freeze({
    id: 'LORE_EGGHEADS',
    title: 'Shields Egghead Sculptures',
    location: 'Shields Library West Entrance Plaza',
    x: -36.9,
    z: 250.5,
    radius: 5.5,
    reward: 50,
    text: 'Sculpted in painted bronze by UC Davis professor Robert Arneson in the early 1990s, the iconic Eggheads stand guard across campus—including Bookhead outside Shields Library West Entrance, Stargazer behind North Hall, and See No Evil.',
  }),
  Object.freeze({
    id: 'LORE_DEATH_STAR',
    title: 'The Death Star Architect Myth',
    location: 'Social Sciences & Humanities Courtyard',
    x: ds.x,
    z: ds.z,
    radius: 5.5,
    reward: 50,
    text: 'Campus legend claims the labyrinthine Social Sciences & Humanities building was designed with dead-end stairs and Escher balconies to thwart student protests—and even Davis PD gets lost inside its concrete corridors.',
  }),
  Object.freeze({
    id: 'LORE_CHEETO',
    title: 'Cheeto the Physics Cat',
    location: 'Roessler Hall Physics Courtyard',
    x: -178.5,
    z: 538.5,
    radius: 5.5,
    reward: 50,
    text: 'Reigning sovereign of the Physics & Geology buildings, Cheeto is an impossibly round orange tabby with his own campus fan club, strict "please do not overfeed" signs, and a higher RateMyProfessors score than half the faculty.',
  }),
  Object.freeze({
    id: 'LORE_BIKE_CIRCLE',
    title: 'Silo Bike Circle Survival Rules',
    location: 'Silo Bike Circle Apron',
    x: -230.0,
    z: 326.0,
    radius: 5.5,
    reward: 50,
    text: 'Every Fall Quarter Week 1, freshmen learn the hard way: never stop inside the roundabout, yield to bikes already orbiting, and always expect someone riding no-hands while eating a CoHo bagel.',
  }),
  Object.freeze({
    id: 'LORE_SPEAKEASY',
    title: 'The Silo Sub-Basement Speakeasy',
    location: 'The Silo',
    x: silo.x + 12,
    z: silo.z + 12,
    radius: 5.5,
    reward: 50,
    text: 'Built in 1908 as a literal dairy barn and grain silo, campus rumors whisper of a neon-lit underground lounge tucked beneath the Silo Pub where Aggies spin Crazy Hot 777s between midterms.',
  }),
  Object.freeze({
    id: 'LORE_COW_WIND',
    title: 'Tercero Cow Wind Forecast',
    location: 'Tercero Dairy Barns',
    x: cows.x,
    z: cows.z + 22,
    radius: 5.5,
    reward: 50,
    text: 'When the Delta breeze shifts out of the southwest at dusk, the unmistakable aroma of the Tercero Dairy Facility sweeps across the dorms—a rite of passage every true Aggie learns to call "the smell of home."',
  }),
  Object.freeze({
    id: 'LORE_TURKEY_WAR',
    title: 'The Great Davis Wild Turkey Turf War',
    location: 'UC Davis Arboretum',
    x: fence.x - 28,
    z: fence.z - 22,
    radius: 5.5,
    reward: 50,
    text: 'Fearless flocks of wild turkeys hold undisputed sovereignty over Arboretum pathways and Downtown intersections, staring down SUVs, Unitrans buses, and bicyclists alike without blinking.',
  }),
  Object.freeze({
    id: 'LORE_2AM_HEIST',
    title: 'The 2026 G Street 30-Second Heist',
    location: 'Crazy Deeds Hot Chicken (219 G St.)',
    x: crazyFront.x,
    z: crazyFront.z,
    radius: 5.5,
    reward: 50,
    text: 'In the dead of a foggy 2:00 AM Yolo County night, a masked cyclist allegedly hurled a Quad brick, yanked a sizzling hot-chicken cash register cord in under thirty seconds, and vanished down the Arboretum culvert.',
  }),
  Object.freeze({
    id: 'LORE_UNITRANS',
    title: '1967 Vintage London Double-Deckers',
    location: 'Davis Amtrak Depot & Downtown',
    x: depot.x - 26,
    z: depot.z + 16,
    radius: 5.5,
    reward: 50,
    text: 'Student-run Unitrans launched in 1968 with two genuine red London Transport double-decker buses bought from England, and generations of UC Davis student drivers still pilot vintage double-deckers through downtown.',
  }),
]);

/** @type {Map<string, Readonly<LoreEntry>>} */
const BY_ID = new Map();
for (const e of LORE_ENTRIES) BY_ID.set(e.id, e);

/**
 * @param {{ bus?: import('./wallet.js').Bus, wallet?: ReturnType<typeof sharedWallet>, storage?: import('./wallet.js').KV | null }} [opts]
 */
export function createLore({ bus = DavisBus, wallet = sharedWallet(), storage = globalThis.localStorage } = {}) {
  /** @type {Set<string>} */
  const unlocked = new Set();
  try {
    const raw = JSON.parse(storage?.getItem(KEY) || '[]');
    const list = Array.isArray(raw) ? raw : Array.isArray(raw?.unlockedIds) ? raw.unlockedIds : [];
    for (const id of list) {
      if (typeof id === 'string' && BY_ID.has(id)) unlocked.add(id);
    }
  } catch { /* corrupt save: start fresh */ }

  const total = LORE_ENTRIES.length;

  function getState() {
    return { unlockedIds: [...unlocked], count: unlocked.size, total };
  }

  function save() {
    try { storage?.setItem(KEY, JSON.stringify([...unlocked])); } catch { /* quota/private mode */ }
  }

  function emitUpdate() {
    bus.emit('lore:update', getState());
  }

  /** @param {string} id */
  function collect(id) {
    const entry = typeof id === 'string' ? BY_ID.get(id) : undefined;
    if (!entry || unlocked.has(entry.id)) return false;
    unlocked.add(entry.id);
    save();
    wallet.add(entry.reward);
    const count = unlocked.size;
    bus.emit('lore:discovered', { entry, count, total });
    emitUpdate();
    bus.emit('toast', { text: `Lore Discovered (${count}/${total}): ${entry.title} (+$${entry.reward})`, tone: 'good' });
    if (count === total) {
      bus.emit('achievement:unlock', { id: 'DAVIS_HISTORIAN', name: 'UC Davis Lore Historian' });
    }
    return true;
  }

  /** Admin unlock of all UC Davis lore plaques without spamming 10 individual toasts. */
  function unlockAll() {
    let added = 0;
    for (const entry of LORE_ENTRIES) {
      if (!unlocked.has(entry.id)) {
        unlocked.add(entry.id);
        added++;
      }
    }
    if (added > 0) {
      save();
      emitUpdate();
      bus.emit('achievement:unlock', { id: 'DAVIS_HISTORIAN', name: 'UC Davis Lore Historian' });
    }
    return unlocked.size;
  }

  const offs = [
    bus.on('player:move', (d) => {
      if (!Number.isFinite(d?.x) || !Number.isFinite(d?.z)) return;
      for (const entry of LORE_ENTRIES) {
        if (!unlocked.has(entry.id) && Math.hypot(d.x - entry.x, d.z - entry.z) <= entry.radius) {
          collect(entry.id);
        }
      }
    }),
    bus.on('lore:collect', (d) => {
      if (typeof d?.id === 'string') collect(d.id);
    }),
    bus.on('egghead:requestProgress', () => emitUpdate()),
    bus.on('admin:command', (d) => {
      const cmd = String(d?.cmd || '').toLowerCase();
      if (cmd === 'lore') {
        unlockAll();
        bus.emit('toast', { text: `[ADMIN] Unlocked all ${total}/${total} UC Davis Lore plaques! 📜`, tone: 'good' });
      } else if (cmd === 'unlockall' || cmd === 'maxout') {
        unlockAll();
      }
    }),
  ];

  emitUpdate();

  return {
    getState,
    collect,
    unlockAll,
    dispose() { offs.forEach((f) => f()); },
  };
}
