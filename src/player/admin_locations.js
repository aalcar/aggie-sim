/**
 * Named UC Davis / Downtown Davis admin teleport destinations and `/cmd` dispatcher
 * for the player controller.
 */
import { SAC, STOPS } from '../world/rail.js';
import { storeWorldPoint } from '../world/storefronts.js';
import { CAMPUS_LANDMARKS, latLonToWorld } from '../../contracts/WORLD_CONTRACT.js';
import { EGGHEAD_BY_ID, getEggheadSpawnPoint } from '../world/egghead_data.js';

const atLandmark = (loc) => latLonToWorld(loc.lat, loc.lon);

export const ADMIN_LOCATIONS = (() => {
  const mu = atLandmark(CAMPUS_LANDMARKS.MU_SPAWN);
  const sh = atLandmark(CAMPUS_LANDMARKS.SHIELDS_LIBRARY);
  const ds = atLandmark(CAMPUS_LANDMARKS.DEATH_STAR);
  const silo = atLandmark(CAMPUS_LANDMARKS.SILO_CASINO);
  const cows = atLandmark(CAMPUS_LANDMARKS.TERCERO_COWS);
  const fence = atLandmark(CAMPUS_LANDMARKS.ARBORETUM_FENCE);
  const dep = STOPS[0];
  const crazy = storeWorldPoint('CRAZY_DEEDS', -4.5, 0);
  const wood = storeWorldPoint('WOODCHUCKS_PIZZA', -4.5, 0);
  const pub = storeWorldPoint('WUNDERPUB', -4.5, 0);
  const mush = storeWorldPoint('MUSHKAS_CAFE', -4.5, 0);
  const bookPt = getEggheadSpawnPoint(EGGHEAD_BY_ID.BOOKHEAD, 3.5);
  const starPt = getEggheadSpawnPoint(EGGHEAD_BY_ID.STARGAZER, 3.5);
  const yyPt = getEggheadSpawnPoint(EGGHEAD_BY_ID.YIN_YANG, 3.5);
  const mrakPt = getEggheadSpawnPoint(EGGHEAD_BY_ID.EYE_ON_MRAK, 3.5);
  const evilPt = getEggheadSpawnPoint(EGGHEAD_BY_ID.SEE_NO_EVIL, 3.8);
  /** @type {Record<string, { name: string, x: number, z: number }>} */
  const map = {
    mu: { name: 'Memorial Union', x: mu.x, z: mu.z },
    spawn: { name: 'Memorial Union', x: mu.x, z: mu.z },
    quad: { name: 'Main Quad', x: 0, z: 95 },
    shields: { name: 'Shields Library', x: sh.x, z: sh.z - 6 },
    library: { name: 'Shields Library', x: sh.x, z: sh.z - 6 },
    deathstar: { name: 'The Death Star', x: ds.x, z: ds.z },
    ds: { name: 'The Death Star', x: ds.x, z: ds.z },
    silo: { name: 'The Silo & Speakeasy Door', x: silo.x, z: silo.z },
    silodoor: { name: 'Hidden Silo Speakeasy Door', x: -333.0, z: 355.5 },
    speakeasy: { name: 'Silo Sub-Basement Speakeasy', x: -1850.0, z: 1858.0 },
    casino: { name: 'Silo Sub-Basement Speakeasy', x: -1850.0, z: 1858.0 },
    cows: { name: 'Tercero Dairy Cows', x: cows.x, z: cows.z },
    tercero: { name: 'Tercero Dairy Cows', x: cows.x, z: cows.z },
    fence: { name: 'Arboretum Culvert Fence', x: fence.x, z: fence.z },
    arboretum: { name: 'Arboretum Culvert Fence', x: fence.x, z: fence.z },
    depot: { name: 'Davis Amtrak Depot', x: dep.x, z: dep.z },
    amtrak: { name: 'Davis Amtrak Depot', x: dep.x, z: dep.z },
    gstreet: { name: 'Crazy Deeds (219 G St.)', x: crazy.x, z: crazy.z },
    crazy: { name: 'Crazy Deeds (219 G St.)', x: crazy.x, z: crazy.z },
    woodchucks: { name: "Woodchuck's Pizza (238 G St.)", x: wood.x, z: wood.z },
    wunderpub: { name: 'WunderPub (228 G St.)', x: pub.x, z: pub.z },
    mushkas: { name: "Mushka's Roasters (610 2nd St.)", x: mush.x, z: mush.z },
    taps: { name: 'TAPS Citation Vault', x: -763, z: 121 },
    egghead: { name: 'Bookhead Egghead (Shields Entrance)', x: bookPt.x, z: bookPt.z },
    eggheads: { name: 'Bookhead Egghead (Shields Entrance)', x: bookPt.x, z: bookPt.z },
    bookhead: { name: 'Bookhead Egghead (1991)', x: bookPt.x, z: bookPt.z },
    stargazer: { name: 'Stargazer Egghead (North Hall East)', x: starPt.x, z: starPt.z },
    yinyang: { name: 'Yin & Yang Eggheads (Wright Hall)', x: yyPt.x, z: yyPt.z },
    mrakegghead: { name: 'Eye on Mrak Egghead (Mrak Mall)', x: mrakPt.x, z: mrakPt.z },
    eyeonmrak: { name: 'Eye on Mrak Egghead (Mrak Mall)', x: mrakPt.x, z: mrakPt.z },
    seenoevil: { name: 'See No Evil / Hear No Evil (Mrak Dr Circle)', x: evilPt.x, z: evilPt.z },
    hearnoevil: { name: 'See No Evil / Hear No Evil (Mrak Dr Circle)', x: evilPt.x, z: evilPt.z },
    finalboss: { name: 'Main Quad Omega Raid Arena', x: EGGHEAD_BY_ID.FINAL_OMEGA.x, z: EGGHEAD_BY_ID.FINAL_OMEGA.z },
    sac: { name: 'Sacramento Valley Station', x: SAC.x, z: SAC.z + 24 },
    sacramento: { name: 'Sacramento Valley Station', x: SAC.x, z: SAC.z + 24 },
  };
  return map;
})();

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/**
 * Handle player-scoped admin commands received from the HUD command console.
 * @param {any} d
 * @param {{
 *   bus: any,
 *   getPos: () => { x: number, y: number, z: number, isBiking: boolean, bikeName: string },
 *   getNoclip: () => boolean,
 *   setNoclip: (v: boolean) => void,
 *   getGodMode: () => boolean,
 *   setGodMode: (v: boolean) => void,
 *   getSpeedMult: () => number,
 *   setSpeedMult: (v: number) => void,
 *   getJumpMult: () => number,
 *   setJumpMult: (v: number) => void,
 *   activateNitro: () => void,
 *   applyCaffeineBoost: () => void,
 *   applyMethaneBoost: () => void,
 *   mountBikeForAdmin: () => void,
 *   adminTeleportTo: (tx: number, tz: number, label: string) => void,
 * }} ctx
 */
export function runPlayerAdminCommand(d, ctx) {
  const { bus } = ctx;
  const cmd = String(d?.cmd || '').toLowerCase();
  const args = Array.isArray(d?.args) ? d.args.map((a) => String(a)) : [];
  const parseToggle = (cur) => {
    const a0 = (args[0] || '').toLowerCase();
    if (a0 === 'on' || a0 === '1' || a0 === 'true') return true;
    if (a0 === 'off' || a0 === '0' || a0 === 'false') return false;
    return !cur;
  };

  if (cmd === 'noclip' || cmd === 'ghost') {
    const next = parseToggle(ctx.getNoclip());
    ctx.setNoclip(next);
    bus.emit('toast', {
      text: `[ADMIN] Noclip ${next ? 'ENABLED 👻 (walk/bike through walls)' : 'DISABLED'}`,
      tone: 'info',
    });
  } else if (cmd === 'god' || cmd === 'godmode') {
    const next = parseToggle(ctx.getGodMode());
    ctx.setGodMode(next);
    bus.emit('toast', {
      text: `[ADMIN] God Mode ${next ? 'ENABLED 🛡️ (immune to busts & crashes)' : 'DISABLED'}`,
      tone: 'good',
    });
  } else if (cmd === 'speed') {
    const a0 = (args[0] || '').toLowerCase();
    let next = 1.0;
    if (a0 && a0 !== 'reset' && a0 !== 'normal') {
      const val = Number(a0.replace(/x$/i, ''));
      next = Number.isFinite(val) ? clamp(val, 0.25, 5.0) : (ctx.getSpeedMult() === 1.0 ? 2.0 : 1.0);
    }
    ctx.setSpeedMult(next);
    bus.emit('toast', { text: `[ADMIN] Speed multiplier set to ${next}x ⚡`, tone: 'good' });
  } else if (cmd === 'jump' || cmd === 'superjump') {
    const a0 = (args[0] || '').toLowerCase();
    let next = 1.0;
    if (cmd === 'superjump' && !a0) {
      next = ctx.getJumpMult() > 1.05 ? 1.0 : 2.5;
    } else if (a0 && a0 !== 'reset' && a0 !== 'normal') {
      const val = Number(a0.replace(/x$/i, ''));
      next = Number.isFinite(val) ? clamp(val, 0.5, 5.0) : 2.2;
    }
    ctx.setJumpMult(next);
    bus.emit('toast', { text: `[ADMIN] Jump multiplier set to ${next}x 🚀`, tone: 'good' });
  } else if (cmd === 'nitro') {
    ctx.activateNitro();
    bus.emit('buff:nitro', { active: true, secondsLeft: 300 });
    bus.emit('toast', { text: '[ADMIN] Activated 5-minute Turbo Nitro! ⚡', tone: 'good' });
  } else if (cmd === 'caffeine' || cmd === 'coffee') {
    ctx.applyCaffeineBoost();
    bus.emit('toast', { text: '[ADMIN] Activated CoHo Cold Brew Speed Boost! ☕', tone: 'good' });
  } else if (cmd === 'methane' || cmd === 'cowboost') {
    ctx.applyMethaneBoost();
    bus.emit('toast', { text: '[ADMIN] Activated Tercero Methane Flame Boost! 🐄🔥', tone: 'good' });
  } else if (cmd === 'bike' || cmd === 'unlockall' || cmd === 'maxout') {
    ctx.mountBikeForAdmin();
  } else if (cmd === 'tp' || cmd === 'teleport' || cmd === 'warp') {
    if (args.length >= 2 && Number.isFinite(Number(args[0])) && Number.isFinite(Number(args[1]))) {
      ctx.adminTeleportTo(Number(args[0]), Number(args[1]), 'Custom Coords');
    } else {
      const key = args.join('').toLowerCase().replace(/[^a-z0-9]/g, '');
      const dest = ADMIN_LOCATIONS[key];
      if (dest) {
        ctx.adminTeleportTo(dest.x, dest.z, dest.name);
      } else {
        bus.emit('toast', {
          text: 'Usage: /tp <mu|shields|silo|deathstar|cows|fence|gstreet|depot|sac> or /tp <x> <z>',
          tone: 'bad',
        });
      }
    }
  } else if (cmd === 'egghead' || cmd === 'boss') {
    const pos = ctx.getPos();
    bus.emit('egghead:awaken', {
      x: pos.x,
      z: pos.z,
      forced: true,
      bossKey: (args[0] || '').toLowerCase(),
    });
  } else if (cmd === 'pos' || cmd === 'coords' || cmd === 'where') {
    const pos = ctx.getPos();
    bus.emit('toast', {
      text: `[POS] x=${pos.x.toFixed(1)}, y=${pos.y.toFixed(1)}, z=${pos.z.toFixed(1)} (${pos.isBiking ? pos.bikeName : 'On Foot'})`,
      tone: 'info',
    });
  }
}
