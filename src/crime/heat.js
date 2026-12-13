/**
 * 1-5 star "Aggie Heat" pursuit. Cops are simple 2D chasers; Astra/Carbon render them from 'cops:update'.
 * Cop yaw follows Three.js rotation.y with model forward = -Z.
 */
import { DavisBus } from '../../contracts/WORLD_CONTRACT.js';
import { HIDE_ZONES } from './spots.js';

// Tuned for walk 10 m/s, bike 40 m/s (sandbox). Bike outruns TAPS/Host; PD bike catches a register-laden bike (30 m/s);
// cruisers catch everything but nitro (54 m/s). Retune if Astra's controller speeds differ.
export const HEAT_TUNING = {
  tiers: [
    null,
    { chaserType: 'TAPS', unit: 'TAPS', speed: 25, count: 1 },
    { chaserType: 'AGGIE_HOST', unit: 'AGGIE_HOST', speed: 30, count: 2 },
    { chaserType: 'DAVIS_PD_BIKE', unit: 'DAVIS_PD_BIKE', speed: 38, count: 3 },
    { chaserType: 'PD_CRUISER', unit: 'PD_CRUISER', speed: 46, count: 3 },
    { chaserType: 'CHOPPER', unit: 'PD_CRUISER', speed: 48, count: 4, chopper: true },
  ],
  catchRadius: { TAPS: 4, AGGIE_HOST: 4.5, DAVIS_PD_BIKE: 4, PD_CRUISER: 6 },
  catchSeconds: 1.0,
  spawnDistance: 200,
  loseDistance: 250,
  loseSecondsPerStar: 10,
  hideSecondsPerStar: 5,
  chopperSpeed: 60,
  sprayRadius: 10,
  sprayCooldown: 8,
  stunSeconds: 4,
};

export const inHideZone = (x, z) => HIDE_ZONES.find((h) => Math.hypot(x - h.x, z - h.z) <= h.radius) || null;

/**
 * @typedef {{ chaserType: string, unit: string, speed: number, count: number, chopper?: boolean }} Tier
 * @typedef {{ id: string, type: string, x: number, z: number, yaw: number, stunned: number, catchT: number }} Cop
 */

/**
 * @param {{ bus?: import('./wallet.js').Bus, rng?: () => number, getPlayer: () => { x: number, z: number },
 *   onBusted?: (stars: number) => void, tuning?: typeof HEAT_TUNING }} opts
 */
export function createHeat({ bus = DavisBus, rng = Math.random, getPlayer, onBusted, tuning = HEAT_TUNING }) {
  let stars = 0, cool = 0, sprayCd = 0, nextId = 1, frozen = false, immune = false;
  /** @type {Cop[]} */
  let cops = [];
  /** @type {Cop | null} */
  let chopper = null;

  // Only called while stars > 0, where tiers[stars] is set (tiers[0] is the null placeholder).
  const tier = () => /** @type {Tier} */ (tuning.tiers[stars]);
  const emitHeat = () => bus.emit('heat:change', { stars, chaserType: stars ? tier().chaserType : 'NONE' });
  const emitCops = () => bus.emit('cops:update', {
    cops: [...cops, ...(chopper ? [chopper] : [])].map(({ id, type, x, z, yaw, stunned }) => ({ id, type, x, z, yaw, stunned: stunned > 0 })),
  });

  function setStars(n) {
    n = Math.max(0, Math.min(5, n));
    if (n === stars) return;
    stars = n; cool = 0;
    if (!stars) { cops = []; chopper = null; emitCops(); emitHeat(); return; }
    const t = tier();
    for (const c of cops) c.type = t.unit;
    // Drop extra units, farthest first.
    const p = getPlayer();
    cops.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
    cops.length = Math.min(cops.length, t.count);
    if (!t.chopper) chopper = null;
    emitHeat();
  }

  function spawn(type, p) {
    const a = rng() * Math.PI * 2;
    return { id: `cop${nextId++}`, type, x: p.x + Math.cos(a) * tuning.spawnDistance, z: p.z + Math.sin(a) * tuning.spawnDistance, yaw: 0, stunned: 0, catchT: 0 };
  }

  function update(dt) {
    if (frozen || !stars) return;
    const p = getPlayer();
    const t = tier();
    while (cops.length < t.count) cops.push(spawn(t.unit, p));
    if (t.chopper && !chopper) chopper = { ...spawn('CHOPPER', p), id: 'chopper' };

    const hidden = Boolean(inHideZone(p.x, p.z));
    let allFar = true;
    for (const c of cops) {
      const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz);
      if (d < tuning.loseDistance) allFar = false;
      if (c.stunned > 0) { c.stunned -= dt; c.catchT = 0; continue; }
      if (!hidden && d > 0.01) {
        const step = Math.min(t.speed * dt, Math.max(0, d - 1));
        c.x += (dx / d) * step; c.z += (dz / d) * step;
        c.yaw = Math.atan2(-dx, -dz);
      }
      c.catchT = !immune && d <= tuning.catchRadius[c.type] ? c.catchT + dt : 0;
      if (!immune && c.catchT >= tuning.catchSeconds) { frozen = true; emitCops(); onBusted?.(stars); return; }
    }
    if (chopper && !hidden) { // hovers over you; never tackles, but keeps eyes on you
      const dx = p.x - chopper.x, dz = p.z - chopper.z, d = Math.hypot(dx, dz);
      const step = Math.min(tuning.chopperSpeed * dt, d);
      if (d > 0.01) { chopper.x += (dx / d) * step; chopper.z += (dz / d) * step; chopper.yaw = Math.atan2(-dx, -dz); }
    }

    const need = hidden ? tuning.hideSecondsPerStar : (allFar && !chopper ? tuning.loseSecondsPerStar : Infinity);
    cool = need === Infinity ? 0 : cool + dt;
    if (cool >= need) {
      setStars(stars - 1);
      bus.emit('toast', { text: stars ? `Heat dropping… ${stars}★` : 'You lost them. Heat cleared.', tone: 'good' });
    }
    sprayCd = Math.max(0, sprayCd - dt);
    emitCops();
  }

  return {
    get stars() { return stars; },
    get cops() { return cops; },
    get hidden() { const p = getPlayer(); return Boolean(inHideZone(p.x, p.z)); },
    add(n) { setStars(stars + n); },
    atLeast(n) { if (stars < n) setStars(n); },
    /** Directly sets 0..5 heat stars and unfreezes pursuit (used by admin commands). */
    set(n) { frozen = false; setStars(n); },
    /** Toggles bust immunity for admin God Mode while keeping pursuit active. */
    setImmune(flag) { immune = Boolean(flag); if (immune) { frozen = false; for (const c of cops) c.catchT = 0; } },
    /** Clears heat and unfreezes after a bust is resolved. */
    clear() { frozen = false; setStars(0); },
    /** Resets cooldown and tightens pursuit when the player is caught in a 4★–5★ spotlight beam. */
    spotlightLock(spotX, spotZ) {
      if (frozen || stars < 4) return;
      cool = 0;
      const sx = Number.isFinite(spotX) ? spotX : getPlayer().x;
      const sz = Number.isFinite(spotZ) ? spotZ : getPlayer().z;
      for (const c of cops) {
        if (c.stunned > 0) continue;
        const dx = sx - c.x;
        const dz = sz - c.z;
        const d = Math.hypot(dx, dz);
        if (d > 6) {
          c.x += (dx / d) * 1.4;
          c.z += (dz / d) * 1.4;
        }
      }
    },
    spray() {
      if (sprayCd > 0) return -1;
      sprayCd = tuning.sprayCooldown;
      const p = getPlayer();
      let hit = 0;
      for (const c of cops) if (Math.hypot(c.x - p.x, c.z - p.z) <= tuning.sprayRadius) { c.stunned = tuning.stunSeconds; hit++; }
      return hit;
    },
    update,
  };
}
