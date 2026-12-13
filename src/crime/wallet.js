/**
 * Player wallet + owned heist tools. Shared by crime and casino; emits contract 'wallet:update'.
 * Persists to localStorage when available.
 */
import { DavisBus } from '../../contracts/WORLD_CONTRACT.js';

/** Minimal localStorage surface the game uses (tests pass an in-memory one). @typedef {{ getItem(k: string): string | null, setItem(k: string, v: string): unknown }} KV */
/** @typedef {typeof import('../../contracts/WORLD_CONTRACT.js').DavisBus} Bus */

const KEY = 'davisSim.wallet.v1';
export const STARTING_BUCKS = 20;

/** @param {{ bus?: Bus, storage?: KV | null }} [opts] */
export function createWallet({ bus = DavisBus, storage = globalThis.localStorage } = {}) {
  let saved = {};
  try { saved = JSON.parse(storage?.getItem(KEY) || '{}'); } catch { /* corrupt save: start fresh */ }
  const s = {
    aggieBucks: Number.isFinite(saved.aggieBucks) ? saved.aggieBucks : STARTING_BUCKS,
    freeSpins: Number.isFinite(saved.freeSpins) ? saved.freeSpins : 0,
    tools: new Set(Array.isArray(saved.tools) ? saved.tools : ['BRICK']),
  };
  let unbankedLoot = 0; // never persisted: a refresh mid-heist loses the haul

  const emit = () => {
    try { storage?.setItem(KEY, JSON.stringify({ aggieBucks: s.aggieBucks, freeSpins: s.freeSpins, tools: [...s.tools] })); } catch { /* quota/private mode */ }
    bus.emit('wallet:update', { aggieBucks: s.aggieBucks, freeSpins: s.freeSpins, unbankedLoot });
  };

  return {
    get aggieBucks() { return s.aggieBucks; },
    get freeSpins() { return s.freeSpins; },
    get unbankedLoot() { return unbankedLoot; },
    get tools() { return [...s.tools]; },
    add(n) { s.aggieBucks += Math.round(n); emit(); },
    spend(n) {
      n = Math.round(n);
      if (n < 0 || n > s.aggieBucks) return false;
      s.aggieBucks -= n; emit(); return true;
    },
    addSpins(n) { s.freeSpins += n; emit(); },
    useSpin() { if (s.freeSpins <= 0) return false; s.freeSpins--; emit(); return true; },
    setUnbanked(n) { unbankedLoot = n; emit(); },
    has(toolId) { return s.tools.has(toolId); },
    own(toolId) { s.tools.add(toolId); emit(); bus.emit('inventory:update', { tools: [...s.tools] }); },
    emit,
  };
}

let shared;
/** The one wallet the running game uses. */
export const sharedWallet = () => (shared ??= createWallet());
