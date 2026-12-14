/**
 * Rewarded ads: 'ads:watch' { placementId } -> 'ads:rewarded' { placementId, grantedAt }.
 * Uses Google H5 Games Ads (adBreak) when ADSENSE_CLIENT is set and an ad is ready; otherwise
 * (offline, ad-blocked, no fill, frequency-capped) falls back to a house ad: emits 'ads:houseAd'
 * so the UI shows a countdown modal, then rewards after the placement's duration.
 */
import { DavisBus, AD_PLACEMENTS } from '../../contracts/WORLD_CONTRACT.js';

/** One-line swap once AdSense for Games approves the site, e.g. 'ca-pub-1234567890123456'. */
export const ADSENSE_CLIENT = 'ca-pub-6729934975527891';
/** Keep 'on' until approval; Google serves test ads and won't count impressions. */
export const ADBREAK_TEST = 'on';
/** Only these hosts ever get real ads; localhost, previews and `?adtest` always get test ads. Add a custom domain here. */
export const LIVE_AD_HOSTS = ['aggie-sim.vercel.app', 'aggiesimulator.com', 'www.aggiesimulator.com'];
/** No callback from adBreak within this long = script blocked/dead: use the house ad. */
const ADBREAK_SILENCE_MS = 2500;

/** Placements beyond the locked contract (contract is read-only, so they live here). */
export const EXTRA_PLACEMENTS = Object.freeze({
  REWARDED_DOUBLE_HAUL: { placementId: 'reward_double_haul', durationSeconds: 15, ctaLabel: 'Watch 15s Ad -> Double This Haul' },
  REWARDED_TIMED_SPINS: { placementId: 'reward_timed_spins', durationSeconds: 15, rewardSpins: 3, cooldownHours: 4, ctaLabel: 'Watch 15s Ad -> 3 Free Spins (every 4h)' },
});

/** Interstitial ('next' break) after a bust respawn: never in the first 2 min, at most every 3 min. No house fallback. */
export const INTERSTITIAL = Object.freeze({ name: 'bust_respawn', graceSeconds: 120, minGapSeconds: 180 });

/** @typedef {{ placementId: string, durationSeconds: number, ctaLabel: string }} Placement */
/** @typedef {(o: Record<string, any>) => void} AdBreakFn */

/** @type {Record<string, Placement>} */
const PLACEMENTS = Object.fromEntries(
  [...Object.values(AD_PLACEMENTS), ...Object.values(EXTRA_PLACEMENTS)].flatMap((p) => ('placementId' in p ? [[p.placementId, p]] : [])),
);

/**
 * @param {{ bus?: typeof DavisBus, adBreak?: AdBreakFn | null, setTimeoutFn?: (fn: () => void, ms: number) => any,
 *   clearTimeoutFn?: (id: any) => void, now?: () => number }} [opts]
 */
export function createAds({ bus = DavisBus, adBreak = null, setTimeoutFn = globalThis.setTimeout, clearTimeoutFn = globalThis.clearTimeout, now = Date.now } = {}) {
  /** @type {{ placementId: string, timer: any, done: boolean } | null} */
  let busy = null;

  const finish = (ok, reason) => {
    if (!busy || busy.done) return;
    busy.done = true;
    clearTimeoutFn(busy.timer);
    const { placementId } = busy;
    busy = null;
    bus.emit('ads:showing', { showing: false });
    if (ok) bus.emit('ads:rewarded', { placementId, grantedAt: now() });
    else bus.emit('ads:failed', { placementId, reason });
  };

  const houseAd = (p) => {
    if (!busy || busy.done) return;
    clearTimeoutFn(busy.timer);
    bus.emit('ads:showing', { showing: true });
    bus.emit('ads:houseAd', { placementId: p.placementId, durationSeconds: p.durationSeconds, ctaLabel: p.ctaLabel });
    busy.timer = setTimeoutFn(() => finish(true), p.durationSeconds * 1000);
  };

  /** @param {{ placementId?: string }} [req] */
  function watch({ placementId } = {}) {
    const p = placementId ? PLACEMENTS[placementId] : undefined;
    if (!p) return bus.emit('ads:failed', { placementId, reason: 'unknown_placement' });
    if (busy) return bus.emit('ads:failed', { placementId, reason: 'busy' });
    const job = (busy = { placementId: p.placementId, timer: null, done: false });
    if (!adBreak) return houseAd(p);

    let heard = false;
    job.timer = setTimeoutFn(() => { if (!heard) houseAd(p); }, ADBREAK_SILENCE_MS);
    try {
      adBreak({
        type: 'reward',
        name: placementId,
        beforeAd: () => { heard = true; bus.emit('ads:showing', { showing: true }); },
        afterAd: () => bus.emit('ads:showing', { showing: false }),
        beforeReward: (showAdFn) => { heard = true; clearTimeoutFn(busy?.timer); showAdFn(); }, // player already opted in by clicking
        adDismissed: () => finish(false, 'dismissed'),
        adViewed: () => finish(true),
        adBreakDone: (info) => { heard = true; if (busy && !busy.done) houseAd(p); /* no fill: info.breakStatus */ void info; },
      });
    } catch {
      houseAd(p);
    }
  }

  const startedAt = now();
  let lastInterstitial = -Infinity;
  function interstitial() {
    const t = now();
    if (!adBreak || busy || t - startedAt < INTERSTITIAL.graceSeconds * 1000 || t - lastInterstitial < INTERSTITIAL.minGapSeconds * 1000) return false;
    lastInterstitial = t;
    try {
      adBreak({
        type: 'next',
        name: INTERSTITIAL.name,
        beforeAd: () => bus.emit('ads:showing', { showing: true }),
        afterAd: () => bus.emit('ads:showing', { showing: false }),
        adBreakDone: () => {},
      });
    } catch { /* ad script broken: skip silently, never block play */ }
    return true;
  }

  const offs = [
    bus.on('ads:watch', watch),
    bus.on('ads:cancel', () => finish(false, 'cancelled')),
    bus.on('player:respawn', interstitial),
  ];
  return { watch, interstitial, get busy() { return busy?.placementId ?? null; }, dispose() { offs.forEach((f) => f()); } };
}

/** Browser boot: loads the H5 Games Ads script when a client id is set. */
export function startAds() {
  /** @type {AdBreakFn | null} */
  let adBreak = null;
  if (ADSENSE_CLIENT && typeof document !== 'undefined') {
    const s = document.createElement('script');
    s.async = true;
    s.crossOrigin = 'anonymous';
    s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`;
    const test = ADBREAK_TEST === 'on' || !LIVE_AD_HOSTS.includes(location.hostname) || new URLSearchParams(location.search).has('adtest');
    if (test) s.dataset.adbreakTest = 'on';
    document.head.appendChild(s);
    const queue = (window.adsbygoogle = window.adsbygoogle || []);
    window.adBreak = window.adConfig = (o) => { queue.push(o); };
    window.adConfig({ preloadAdBreaks: 'on', sound: 'on' });
    adBreak = window.adBreak;
  }
  return createAds({ adBreak });
}
