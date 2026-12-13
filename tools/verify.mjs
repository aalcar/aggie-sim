#!/usr/bin/env node
/**
 * Test gate. `node tools/verify.mjs` — exits non-zero on any failure.
 * 1. Syntax-checks every .js/.mjs in the repo (all agents' code).
 * 2. Contract sanity.
 * 3. Simulates crime / casino / ads end to end on a private bus with fake time.
 */
import { readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
let failures = 0, passes = 0;
const check = (name, ok, extra = '') => {
  if (ok) passes++; else failures++;
  console.log(`${ok ? '  ok ' : '  FAIL'} ${name}${extra ? `  (${extra})` : ''}`);
};
const section = (s) => console.log(`\n${s}`);

// ---------- 1. syntax ----------
section('syntax');
const walk = (dir) => readdirSync(dir).flatMap((f) => {
  if (f.startsWith('.') || f === 'node_modules') return [];
  const p = join(dir, f);
  return statSync(p).isDirectory() ? walk(p) : /\.m?js$/.test(f) ? [p] : [];
});
for (const f of walk(ROOT)) {
  try { execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' }); check(relative(ROOT, f), true); }
  catch (e) { check(relative(ROOT, f), false, String(/** @type {{ stderr?: unknown }} */ (e).stderr).split('\n').find((l) => /Error/.test(l))); }
}

// ---------- shared test rig ----------
class Bus extends EventTarget {
  log = [];
  emit(n, d = {}) { this.log.push([n, d]); this.dispatchEvent(new CustomEvent(n, { detail: d })); }
  on(n, h) { const w = (e) => h(e.detail); this.addEventListener(n, w); return () => this.removeEventListener(n, w); }
  last(n) { for (let i = this.log.length - 1; i >= 0; i--) if (this.log[i][0] === n) return this.log[i][1]; }
  count(n) { return this.log.filter(([x]) => x === n).length; }
}
function seeded(seed = 42) { // mulberry32
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function fakeTimers() {
  let t = 0, id = 0; const q = new Map();
  return {
    setTimeoutFn: (fn, ms) => { q.set(++id, { fn, at: t + ms }); return id; },
    clearTimeoutFn: (i) => q.delete(i),
    // Snapshot on purpose: timers scheduled during this advance must wait for the next one.
    // oxlint-disable-next-line no-useless-spread
    advance(ms) { t += ms; for (const [i, j] of [...q]) if (j.at <= t) { q.delete(i); j.fn(); } },
  };
}
const memStorage = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };

const C = await import('../contracts/WORLD_CONTRACT.js');
const { exactRtp, spinReels, evaluate, REEL_WEIGHTS } = await import('../src/casino/slots.js');
const { createWallet } = await import('../src/crime/wallet.js');
const { createCrime } = await import('../src/crime/crime.js');
const { SPOTS, HIDE_ZONES, CAMERAS } = await import('../src/crime/spots.js');
const { createCasino } = await import('../src/casino/casino.js');
const { createAds } = await import('../src/ads/ad_manager.js');

// ---------- 2. contract ----------
section('contract');
const w = (o) => C.latLonToWorld(o.lat, o.lon);
const near = (a, b, m) => Math.hypot(a.x - b.x, a.z - b.z) <= m;
const bb = Object.fromEntries(C.AD_PLACEMENTS.IN_WORLD_BILLBOARDS.map((b) => [b.id, b.worldPos]));
check('Silo billboard sits at the Silo', near(bb.billboard_silo_circle, w(C.CAMPUS_LANDMARKS.SILO_CASINO), 20));
check('G St billboard sits on G St', near(bb.billboard_g_street_arch, w(C.PARODY_TARGETS.CRAZY_DEEDS), 20));
const windowS = (C.CLOCK_CONFIG.robberyEndHour - C.CLOCK_CONFIG.robberyStartHour) * C.CLOCK_CONFIG.realSecondsPerGameDay / 24;
check('robbery window is 60 real seconds', windowS === 60, `${windowS}s`);
check('every slot symbol has a reel weight', Object.entries(C.SLOT_CABINETS).every(([id, c]) => c.symbols.every((s) => REEL_WEIGHTS[id][s] > 0)));
check('crime spots are unique', new Set(SPOTS.map((s) => s.id)).size === SPOTS.length);
check('3 hide zones, 4 cameras', HIDE_ZONES.length === 3 && CAMERAS.length === 4);

// ---------- 3a. slots ----------
section('slots');
for (const id of Object.keys(C.SLOT_CABINETS)) {
  const { rtp, jackpotProb } = exactRtp(id);
  check(`${id} RTP in [0.88, 0.97]`, rtp >= 0.88 && rtp <= 0.97, `${(rtp * 100).toFixed(2)}%${jackpotProb ? `, jackpot 1 in ${Math.round(1 / jackpotProb)}` : ''}`);
}
{
  const rng = seeded(7); let paid = 0; const N = 200000;
  for (let i = 0; i < N; i++) paid += evaluate('CRAZY_HOT_777', spinReels('CRAZY_HOT_777', rng)).multiplier;
  // Sim excludes the bonus round (~3% of RTP), so allow a 6% gap.
  check('Monte Carlo agrees with enumeration', Math.abs(paid / N - exactRtp('CRAZY_HOT_777').rtp) < 0.06, `${(paid / N).toFixed(3)}`);
}
check('3x CASH_REGISTER triggers bonus', evaluate('CRAZY_HOT_777', ['CASH_REGISTER', 'CASH_REGISTER', 'CASH_REGISTER']).isBonusRound);
check('5x GOLDEN_COW is jackpot', evaluate('COW_JACKPOT', Array(5).fill('GOLDEN_COW')).isJackpot);
check('4-run pays more than 3-run', evaluate('COW_JACKPOT', ['TURKEY', 'TURKEY', 'TURKEY', 'TURKEY', 'MILK_JUG']).multiplier > evaluate('COW_JACKPOT', ['TURKEY', 'TURKEY', 'TURKEY', 'MILK_JUG', 'TURKEY']).multiplier);

// ---------- 3b. crime ----------
section('crime');
function rig({ bucks = 20, seed = 1 } = {}) {
  const bus = new Bus();
  const storage = memStorage();
  storage.setItem('davisSim.wallet.v1', JSON.stringify({ aggieBucks: bucks, freeSpins: 0, tools: ['BRICK'] }));
  const wallet = createWallet({ bus, storage });
  const crime = createCrime({ bus, rng: seeded(seed), wallet });
  const tick = (s, step = 0.05) => { for (let t = 0; t < s; t += step) crime.update(step); };
  const goto = (x, z) => bus.emit('player:move', { x, z });
  const spot = (id) => SPOTS.find((s) => s.id === id);
  const holdE = (s) => { bus.emit('input:interact', { down: true }); tick(s); bus.emit('input:interact', { down: false }); tick(0.1); };
  return { bus, wallet, crime, tick, goto, spot, holdE };
}

{ // Full 2 AM heist: breach -> rip -> carry -> crack
  const r = rig();
  r.bus.emit('time:tick', { hourFloat: 2.2, isRobberyWindow: true });
  const reg = r.spot('CRAZY_DEEDS:REGISTER');
  r.goto(reg.x, reg.z); r.tick(0.1);
  check('register prompt shown', r.bus.last('interact:prompt')?.targetId === 'CRAZY_DEEDS:REGISTER');
  r.holdE(1.3);
  check('breach -> RIPPING', r.crime.heist?.phase === 'RIPPING');
  check('night breach is silent (0★)', r.crime.heat.stars === 0);
  r.holdE(9.2);
  const loot = r.wallet.unbankedLoot;
  check('rip -> CARRYING with loot in range', r.crime.heist?.phase === 'CARRYING' && loot >= 350 && loot <= 1200, `$${loot}`);
  check('carrying slows player to 0.75', r.bus.last('player:speedMultiplier')?.multiplier === 0.75);
  const before = r.wallet.aggieBucks;
  r.crime.heat.clear();
  const f = r.spot('ARBORETUM_FENCE'); r.goto(f.x, f.z); r.tick(0.1);
  r.holdE(3.2);
  check('crack banks the loot', r.wallet.aggieBucks === before + loot && r.wallet.unbankedLoot === 0);
  check('CRACKED emitted', r.bus.log.some(([n, d]) => n === 'heist:state' && d.phase === 'CRACKED'));
  check('speed restored', r.bus.last('player:speedMultiplier')?.multiplier === 1);
}

{ // Daytime breach = 3 stars; silent alarm escalates
  const r = rig();
  r.bus.emit('time:tick', { hourFloat: 13, isRobberyWindow: false });
  const reg = r.spot('WUNDERPUB:REGISTER'); r.goto(reg.x, reg.z); r.tick(0.1);
  r.holdE(1.3);
  check('daytime breach -> >=3★', r.crime.heat.stars >= 3);
}

{ // Silent alarm at night if too slow
  const r = rig();
  r.bus.emit('time:tick', { hourFloat: 2.0, isRobberyWindow: true });
  const reg = r.spot('MUSHKAS_CAFE:REGISTER'); r.goto(reg.x, reg.z); r.tick(0.1);
  r.holdE(1.3);
  r.crime.heat.update = () => {}; // freeze cops so we only test the alarm
  r.tick(26);
  check('silent alarm adds 2★ after 25s', r.crime.heat.stars === 2);
}

{ // Bust -> bail ad keeps the loot
  const r = rig({ bucks: 500 });
  r.bus.emit('time:tick', { hourFloat: 2.2, isRobberyWindow: true });
  const reg = r.spot('WOODCHUCKS_PIZZA:REGISTER'); r.goto(reg.x, reg.z); r.tick(0.1);
  r.holdE(1.3); r.holdE(9.2);
  const loot = r.wallet.unbankedLoot;
  r.goto(reg.x - 30, reg.z); // step out of the store
  r.crime.heat.atLeast(1);
  r.tick(15); // TAPS rides 200m at 25 m/s and tackles a stationary player
  check('stationary player gets BUSTED', r.crime.bust && r.bus.last('heist:state')?.phase === 'BUSTED');
  r.bus.emit('ads:watch', { placementId: 'reward_instant_bail' });
  r.tick(40);
  check('bust timer pauses while bail ad plays', !!r.crime.bust);
  r.bus.emit('ads:rewarded', { placementId: 'reward_instant_bail', grantedAt: 0 });
  check('bail keeps loot + clears heat', r.wallet.unbankedLoot === loot && r.crime.heat.stars === 0 && r.crime.heist?.phase === 'CARRYING');
}

{ // Bust -> decline: loot lost, citation, respawn
  const r = rig({ bucks: 500 });
  r.crime.carried.push({ kind: 'BIKE', value: 100 });
  r.goto(300, 300); r.crime.heat.atLeast(2); r.tick(15);
  check('busted at 2★', !!r.crime.bust);
  r.bus.emit('bust:accept');
  check('decline: loot gone, $130 citation, respawn', r.wallet.unbankedLoot === 0 && r.wallet.aggieBucks === 370 && !!r.bus.last('player:respawn'));
}

{ // Hide zone sheds heat
  const r = rig();
  const ds = /** @type {typeof HIDE_ZONES[number]} */ (HIDE_ZONES.find((h) => h.id === 'DEATH_STAR'));
  r.goto(ds.x, ds.z); r.crime.heat.atLeast(2); r.tick(11);
  check('Death Star sheds 2★ in ~10s', r.crime.heat.stars === 0);
}

{ // Bike rack needs cutters; shop sells them; chop at depot
  const r = rig({ bucks: 100, seed: 3 });
  const rack = r.spot('SHIELDS_RACK_1'); r.goto(rack.x, rack.z); r.tick(0.1);
  check('rack asks for cutters', /bolt cutters/i.test(r.bus.last('interact:prompt')?.label));
  r.bus.emit('shop:buy', { toolId: 'BOLT_CUTTERS' });
  check('shop charges $75', r.wallet.aggieBucks === 25 && r.wallet.has('BOLT_CUTTERS'));
  r.tick(0.1); r.holdE(3.6);
  check('bike cut', r.crime.carried.some((c) => c.kind === 'BIKE'));
  r.crime.heat.clear();
  const chop = r.spot('DEPOT_CHOP'); const val = r.wallet.unbankedLoot;
  r.goto(chop.x, chop.z); r.tick(0.1); r.holdE(1.6);
  check('chop banks bike value', r.wallet.aggieBucks === 25 + val && r.wallet.unbankedLoot === 0);
}

{ // Bathroom raid + spray + nitro
  const r = rig({ bucks: 200 });
  r.bus.emit('time:tick', { hourFloat: 3, isRobberyWindow: true });
  const b = r.spot('CRAZY_DEEDS:BATHROOM'); r.goto(b.x, b.z); r.tick(0.1); r.holdE(2.6);
  check('bathroom raid pays $25 + 2AM achievement', r.wallet.aggieBucks === 225 && r.bus.last('achievement:unlock')?.id === '2AM_HAIRCUT');
  r.bus.emit('shop:buy', { toolId: 'HOT_SAUCE_SPRAY' });
  r.crime.heat.atLeast(1); r.tick(7.75); // TAPS closes to ~6m: in spray range, outside catch range
  r.bus.emit('input:spray');
  check('spray stuns nearby cop', r.crime.heat.cops.some((c) => c.stunned > 0));
  r.bus.emit('ads:rewarded', { placementId: 'reward_nitro_ebike_5m', grantedAt: 0 }); r.tick(0.1);
  check('nitro ad -> 5 min speed buff', r.crime.nitro > 290 && r.bus.last('player:speedMultiplier')?.multiplier > 1);
}

// ---------- 3c. casino ----------
section('casino');
{
  const bus = new Bus(); const storage = memStorage(); const t = fakeTimers();
  storage.setItem('davisSim.wallet.v1', JSON.stringify({ aggieBucks: 100 }));
  const wallet = createWallet({ bus, storage });
  const casino = createCasino({ bus, wallet, storage, rng: seeded(9), ...t });
  bus.emit('slots:spin', { cabinetId: 'CRAZY_HOT_777', bet: 10 });
  const res = bus.last('slots:result');
  check('spin debits bet and credits payout', res && wallet.aggieBucks === 90 + res.payout);
  const pot0 = casino.pot;
  bus.emit('slots:spin', { cabinetId: 'COW_JACKPOT', bet: 25 });
  check('cow spin feeds pot 4%', casino.pot >= pot0 + 1 - 1e-9 && bus.last('jackpot:contribute')?.amount === 1);
  wallet.add(1000);
  bus.emit('slots:spin', { cabinetId: 'COW_JACKPOT', bet: 1e9 });
  check('bet clamped to maxBet', bus.last('slots:result')?.bet === 500);
  while (wallet.aggieBucks >= 10) wallet.spend(10);
  bus.emit('slots:spin', { cabinetId: 'CRAZY_HOT_777', bet: 10 });
  check('broke -> ads:offer reload', bus.last('ads:offer')?.placementId === 'reward_5_free_spins');
  bus.emit('ads:rewarded', { placementId: 'reward_5_free_spins', grantedAt: 0 });
  check('reload ad -> +5 spins & $150', wallet.freeSpins === 5 && wallet.aggieBucks >= 150);
  bus.emit('slots:spin', { cabinetId: 'CRAZY_HOT_777', useFreeSpin: true });
  check('free spin uses token at 50 bet', wallet.freeSpins === 4 && bus.last('slots:result')?.bet === 50);
  bus.emit('jackpot:remoteContribute', { amount: 1e9 });
  check('rejects absurd peer contribution', casino.pot < 1e6);

  // Rigged: jackpot + bonus
  const allGold = () => 0.999999; // last symbol on every reel = GOLDEN_COW / AGGIE_777
  const b2 = new Bus(); const s2 = memStorage(); s2.setItem('davisSim.wallet.v1', JSON.stringify({ aggieBucks: 1000 }));
  const w2 = createWallet({ bus: b2, storage: s2 });
  createCasino({ bus: b2, wallet: w2, storage: s2, rng: allGold, ...t });
  b2.emit('slots:spin', { cabinetId: 'COW_JACKPOT', bet: 25 });
  check('5 golden cows pays the whole pot', b2.last('slots:result')?.isJackpot && b2.last('jackpot:won')?.amount >= 25000);

  const regIdx = C.SLOT_CABINETS.CRAZY_HOT_777.symbols.indexOf('CASH_REGISTER');
  const wts = Object.values(REEL_WEIGHTS.CRAZY_HOT_777); const tot = wts.reduce((a, b) => a + b);
  const regMid = (wts.slice(0, regIdx).reduce((a, b) => a + b, 0) + wts[regIdx] / 2) / tot;
  const b3 = new Bus(); const s3 = memStorage(); s3.setItem('davisSim.wallet.v1', JSON.stringify({ aggieBucks: 1000 }));
  const w3 = createWallet({ bus: b3, storage: s3 });
  const c3 = createCasino({ bus: b3, wallet: w3, storage: s3, rng: () => regMid, ...t });
  b3.emit('slots:spin', { cabinetId: 'CRAZY_HOT_777', bet: 10 });
  check('3x registers -> bonus round', b3.last('slots:result')?.isBonusRound && !!b3.last('slots:bonus'));
  for (let i = 0; i < 3; i++) b3.emit('slots:bonusSmash');
  check('smashes pay', b3.last('slots:bonusSmashResult')?.smashesLeft === 7);
  t.advance(30000);
  check('bonus ends after 30s', !c3.bonus && b3.count('slots:bonusEnd') === 1);
}

// ---------- 3d. ads ----------
section('ads');
{
  const bus = new Bus(); const t = fakeTimers();
  createAds({ bus, ...t, now: () => 123 });
  bus.emit('ads:watch', { placementId: 'reward_instant_bail' });
  check('no adBreak -> house ad', bus.last('ads:houseAd')?.durationSeconds === 15);
  bus.emit('ads:watch', { placementId: 'reward_5_free_spins' });
  check('second request while busy fails', bus.last('ads:failed')?.reason === 'busy');
  t.advance(14000); check('no reward before 15s', !bus.last('ads:rewarded'));
  t.advance(1000); check('reward at 15s', bus.last('ads:rewarded')?.placementId === 'reward_instant_bail');
  bus.emit('ads:watch', { placementId: 'nope' });
  check('unknown placement rejected', bus.last('ads:failed')?.reason === 'unknown_placement');
  bus.emit('ads:watch', { placementId: 'reward_nitro_ebike_5m' }); bus.emit('ads:cancel');
  check('cancel -> no reward', bus.last('ads:failed')?.reason === 'cancelled');
}
{
  const bus = new Bus(); const t = fakeTimers();
  createAds({ bus, ...t, adBreak: (o) => { o.beforeReward(() => { o.beforeAd(); o.adViewed(); o.afterAd(); o.adBreakDone({ breakStatus: 'viewed' }); }); } });
  bus.emit('ads:watch', { placementId: 'reward_5_free_spins' });
  check('real adBreak viewed -> reward once', bus.count('ads:rewarded') === 1 && !bus.last('ads:houseAd'));
}
{
  const bus = new Bus(); const t = fakeTimers();
  createAds({ bus, ...t, adBreak: (o) => o.adBreakDone({ breakStatus: 'notReady' }) });
  bus.emit('ads:watch', { placementId: 'reward_5_free_spins' });
  t.advance(15000);
  check('no fill -> house ad -> reward', !!bus.last('ads:houseAd') && bus.count('ads:rewarded') === 1);
}
{
  const bus = new Bus(); const t = fakeTimers();
  createAds({ bus, ...t, adBreak: () => {} }); // ad-blocked: script never answers
  bus.emit('ads:watch', { placementId: 'reward_nitro_ebike_5m' });
  t.advance(2500); t.advance(10000);
  check('blocked script -> house ad -> reward', bus.count('ads:rewarded') === 1);
}

// ---------- 3e. petty crimes, missions, rank, extra ads ----------
section('petty crimes');
{ // Counterfeit: closed at night, pays or draws 2★ by day
  const r = rig({ seed: 5 });
  const c = r.spot('MUSHKAS_CAFE:COUNTER');
  r.bus.emit('time:tick', { hourFloat: 3 }); r.goto(c.x, c.z); r.tick(0.1);
  check('counter closed at 3 AM', /closed/.test(r.bus.last('interact:prompt')?.label));
  r.bus.emit('time:tick', { hourFloat: 12 }); r.tick(0.1);
  const before = r.wallet.aggieBucks; r.holdE(2.1);
  const ev = r.bus.last('crime:done');
  check('counterfeit resolves (cash or 2★)', (ev.kind === 'COUNTERFEIT' && r.wallet.aggieBucks > before) || (ev.kind === 'COUNTERFEIT_CAUGHT' && r.crime.heat.stars >= 2), ev.kind);
}
{ // 20th cow tip summons the Herd Enforcer
  const r = rig({ seed: 5 });
  for (let i = 0; i < 20; i++) { r.bus.emit('cows:update', { cows: [{ id: i, x: 500, z: 500, tipped: false }] }); r.goto(500, 500); r.tick(0.1); r.holdE(1.6); r.crime.heat.clear(); }
  check('20th cow tip emits cow:guardian', !!r.bus.last('cow:guardian'));
}
{ // Cow tip + coffee
  const r = rig({ seed: 2 });
  r.bus.emit('cows:update', { cows: [{ id: 3, x: 500, z: 500, tipped: false }] }); r.goto(500, 500); r.tick(0.1); r.holdE(1.6);
  check('cow tip pays $10 + tips that live cow', r.wallet.aggieBucks === 30 && r.bus.last('cow:tipped')?.cowIndex === 3);
  r.crime.heat.clear();
  const co = r.spot('COHO_COFFEE'); r.goto(co.x, co.z); r.tick(0.1); r.holdE(0.9);
  check('coffee costs $5 and gives speed', r.wallet.aggieBucks === 25 && r.bus.last('player:speedMultiplier')?.multiplier === 1.25);
  r.tick(61);
  check('caffeine wears off', r.bus.last('player:speedMultiplier')?.multiplier === 1);
}
{ // Escape credit + double haul
  const r = rig();
  const ds = /** @type {typeof HIDE_ZONES[number]} */ (HIDE_ZONES.find((h) => h.id === 'DEATH_STAR'));
  r.goto(ds.x, ds.z); r.crime.heat.atLeast(3); r.tick(16);
  check('escape emits crime:done ESCAPE with peak stars', r.bus.log.some(([n, d]) => n === 'crime:done' && d.kind === 'ESCAPE' && d.stars === 3));
  r.bus.emit('time:tick', { hourFloat: 2.2 });
  const reg = r.spot('CRAZY_DEEDS:REGISTER'); r.goto(reg.x, reg.z); r.tick(0.1); r.holdE(1.3); r.holdE(9.2);
  const loot = r.wallet.unbankedLoot; r.crime.heat.clear();
  const f = r.spot('ARBORETUM_FENCE'); r.goto(f.x, f.z); r.tick(0.1); r.holdE(3.2);
  check('crack offers double-haul ad', r.bus.last('ads:offer')?.placementId === 'reward_double_haul');
  const banked = r.wallet.aggieBucks;
  r.bus.emit('ads:rewarded', { placementId: 'reward_double_haul', grantedAt: 0 });
  check('double-haul ad pays the haul again', r.wallet.aggieBucks === banked + loot);
  r.bus.emit('ads:rewarded', { placementId: 'reward_double_haul', grantedAt: 0 });
  check('double-haul only once', r.wallet.aggieBucks === banked + loot);
}

section('missions + rank');
{
  const { createMissions, missionsForDay, rankFor, RANKS } = await import('../src/crime/missions.js');
  check('3 distinct missions per day, stable', new Set(missionsForDay('2026-12-12').map((m) => m.id)).size === 3 && missionsForDay('2026-12-12')[0].id === missionsForDay('2026-12-12')[0].id);
  check('days differ', JSON.stringify(missionsForDay('2026-12-12')) !== JSON.stringify(missionsForDay('2026-12-13')));
  check('rank thresholds', rankFor(0) === 0 && rankFor(499) === 0 && rankFor(500) === 1 && rankFor(1e9) === RANKS.length - 1);
  const bus = new Bus(); const storage = memStorage();
  const wallet = createWallet({ bus, storage });
  let t = new Date(2026, 11, 12, 15).getTime();
  const m = createMissions({ bus, wallet, storage, now: () => t });
  const first = m.today[0];
  const ev = { kind: first.kind, value: first.sum ? first.goal : 10, stars: 5, night: true };
  for (let i = 0; i < first.goal && !bus.last('missions:update')?.missions.find((x) => x.id === first.id)?.done; i++) bus.emit('crime:done', ev);
  check('completing a mission pays its reward', bus.last('missions:update').missions.find((x) => x.id === first.id).done && wallet.aggieBucks >= 20 + first.reward, first.id);
  check('rank:update carries loot multiplier', bus.last('rank:update')?.lootMultiplier >= 1);
  const xp = m.xp; for (let i = 0; i < 40; i++) bus.emit('crime:done', { kind: 'RIP' });
  check('XP ranks you up', m.xp === xp + 6000 && bus.count('rank:up') >= 1 && bus.last('rank:update').lootMultiplier > 1);
  t += 86400e3; bus.emit('crime:done', { kind: 'BATHROOM' });
  check('new day resets progress', !Object.keys(m.progress).some((k) => k === first.id) || m.progress[first.id] < first.goal);
  const m2 = createMissions({ bus: new Bus(), wallet, storage, now: () => t });
  check('xp persists across reload', m2.xp === m.xp);
}

section('extra ads');
{
  const bus = new Bus(); const storage = memStorage(); const t = fakeTimers();
  storage.setItem('davisSim.wallet.v1', JSON.stringify({ aggieBucks: 100 }));
  const wallet = createWallet({ bus, storage });
  const clock = 1e12;
  const casino = createCasino({ bus, wallet, storage, rng: seeded(1), ...t, now: () => clock });
  bus.emit('slots:open', { cabinetId: 'CRAZY_HOT_777' });
  check('slots:open offers timed spins', bus.last('ads:offer')?.placementId === 'reward_timed_spins');
  bus.emit('ads:rewarded', { placementId: 'reward_timed_spins' });
  check('timed spins grant 3', wallet.freeSpins === 3);
  bus.emit('ads:rewarded', { placementId: 'reward_timed_spins' });
  check('timed spins respect 4h cooldown', wallet.freeSpins === 3 && casino.timedSpinsReadyAt === clock + 4 * 3600e3);

  let calls = 0, now = 0;
  const ads = createAds({ bus: new Bus(), ...fakeTimers(), now: () => now, adBreak: (o) => { if (o.type === 'next') calls++; } });
  check('no interstitial in first 2 min', ads.interstitial() === false && calls === 0);
  now = 121e3; check('interstitial after grace', ads.interstitial() === true && calls === 1);
  now = 200e3; check('interstitial capped to 1 per 3 min', ads.interstitial() === false);
  now = 302e3; check('interstitial again after gap', ads.interstitial() === true && calls === 2);
}

// ---------- 3f. bikes, lore, campus heists, arcade chaos ----------
section('bikes + garage');
{
  const { BIKE_CATALOG, CUSTOM_COLORS, createGarage } = await import('../src/crime/bikes.js');
  check('5 bikes in BIKE_CATALOG', Object.keys(BIKE_CATALOG).length === 5 && BIKE_CATALOG.AGGIE_GOLDEN_CRUISER.negatesRegisterSlowdown);
  check('CUSTOM_COLORS has bike/hoodie/accessories', CUSTOM_COLORS.bike.length === 7 && CUSTOM_COLORS.hoodie.length === 6 && CUSTOM_COLORS.accessories.length === 5);

  const bus = new Bus(); const storage = memStorage();
  storage.setItem('davisSim.wallet.v1', JSON.stringify({ aggieBucks: 1500, freeSpins: 0, tools: ['BRICK'] }));
  const wallet = createWallet({ bus, storage });
  const garage = createGarage({ bus, wallet, storage });
  check('garage emits initial state with RUSTY_SINGLE', bus.last('garage:update')?.equippedBike === 'RUSTY_SINGLE');

  bus.emit('garage:buyBike', { bikeId: 'FIXIE_RACER' });
  check('buying FIXIE_RACER charges $220 & auto-equips', wallet.aggieBucks === 1280 && garage.getState().equippedBike === 'FIXIE_RACER' && garage.getState().ownedBikes.includes('FIXIE_RACER'));

  bus.emit('garage:equipBike', { bikeId: 'RUSTY_SINGLE' });
  check('equipBike switches back to RUSTY_SINGLE', garage.getState().equippedBike === 'RUSTY_SINGLE');

  bus.emit('garage:customize', { bikeColor: 'hotred', hoodieColor: 'taps', accessory: 'crate' });
  check('customize charges $60+$95+$45 and equips', wallet.aggieBucks === 1080 && garage.getState().bikeColor === 'hotred' && garage.getState().hoodieColor === 'taps' && garage.getState().accessory === 'crate');

  bus.emit('garage:buyBike', { bikeId: 'CARGO_EBIKE' });
  check('buying CARGO_EBIKE syncs wallet.own(CARGO_EBIKE)', wallet.aggieBucks === 230 && wallet.has('CARGO_EBIKE') && garage.getState().equippedBike === 'CARGO_EBIKE');

  // Verify persistence & reverse sync (wallet already has CARGO_EBIKE)
  const b2 = new Bus(); const s2 = memStorage();
  s2.setItem('davisSim.wallet.v1', JSON.stringify({ aggieBucks: 50, freeSpins: 0, tools: ['BRICK', 'CARGO_EBIKE'] }));
  const w2 = createWallet({ bus: b2, storage: s2 });
  const g2 = createGarage({ bus: b2, wallet: w2, storage: s2 });
  check('wallet CARGO_EBIKE auto-unlocks in garage', g2.getState().ownedBikes.includes('CARGO_EBIKE'));

  const gReload = createGarage({ bus: new Bus(), wallet, storage });
  check('garage state persists across reload', gReload.getState().equippedBike === 'CARGO_EBIKE' && gReload.getState().bikeColor === 'hotred');
}

section('lore');
{
  const { LORE_ENTRIES, createLore } = await import('../src/crime/lore.js');
  check('10 UC Davis lore plaques defined', LORE_ENTRIES.length === 10 && new Set(LORE_ENTRIES.map((e) => e.id)).size === 10);

  const bus = new Bus(); const storage = memStorage();
  const wallet = createWallet({ bus, storage });
  const lore = createLore({ bus, wallet, storage });
  check('lore emits initial update', bus.last('lore:update')?.count === 0 && bus.last('lore:update')?.total === 10);

  const gunrock = LORE_ENTRIES[0];
  bus.emit('player:move', { x: gunrock.x + 1, z: gunrock.z });
  check('walking into plaque discovers lore & pays $50', lore.getState().count === 1 && wallet.aggieBucks === 70 && bus.last('lore:discovered')?.entry.id === gunrock.id);

  // Moving there again does not double-pay
  bus.emit('player:move', { x: gunrock.x, z: gunrock.z });
  check('rediscovering same plaque does not double-pay', wallet.aggieBucks === 70 && lore.getState().count === 1);

  // Persistence check
  const loreReload = createLore({ bus: new Bus(), wallet, storage });
  check('discovered lore persists in storage', loreReload.getState().unlockedIds.includes(gunrock.id) && loreReload.getState().count === 1);

  // Discovering all 10 unlocks DAVIS_HISTORIAN achievement
  for (const entry of LORE_ENTRIES.slice(1)) bus.emit('lore:collect', { id: entry.id });
  check('all 10 plaques unlock DAVIS_HISTORIAN', lore.getState().count === 10 && bus.last('achievement:unlock')?.id === 'DAVIS_HISTORIAN');
}

section('campus heists + arcade chaos');
{
  const r = rig({ bucks: 100, seed: 4 });
  const vault = r.spot('TAPS_CITATION_VAULT');
  check('4 new CAMPUS_HEIST spots exist', SPOTS.filter((s) => s.kind === 'CAMPUS_HEIST').length === 4 && Boolean(vault));
  if (vault) {
    r.goto(vault.x, vault.z); r.tick(0.1);
    check('TAPS_CITATION_VAULT prompt shown', r.bus.last('interact:prompt')?.targetId === 'TAPS_CITATION_VAULT');
    const before = r.wallet.aggieBucks;
    r.holdE(4.9);
    const earned = r.wallet.aggieBucks - before;
    check('TAPS_CITATION_VAULT pays $500-$1350 & adds 2★', earned >= 500 && earned <= 1350 && r.crime.heat.stars >= 2, `$${earned}`);
    check('high-value campus heist offers double haul', r.bus.last('ads:offer')?.placementId === 'reward_double_haul');
  }

  // Equipped Golden Cruiser negates register carry slowdown even without wallet CARGO_EBIKE
  const r2 = rig({ bucks: 2000, seed: 1 });
  const { BIKE_CATALOG } = await import('../src/crime/bikes.js');
  r2.bus.emit('garage:update', { bikeSpec: BIKE_CATALOG.AGGIE_GOLDEN_CRUISER });
  r2.bus.emit('time:tick', { hourFloat: 2.2, isRobberyWindow: true });
  const reg = r2.spot('CRAZY_DEEDS:REGISTER');
  if (reg) {
    r2.goto(reg.x, reg.z); r2.tick(0.1); r2.holdE(1.3); r2.holdE(9.2);
    check('equipped Golden Cruiser negates register slowdown', r2.crime.heist?.phase === 'CARRYING' && r2.bus.last('player:speedMultiplier') === undefined);
  }

  // Arcade chaos wallet events: turkey:splat
  const r3 = rig({ bucks: 100 });
  r3.bus.emit('turkey:splat', { combo: 3 });
  check('turkey:splat pays 10 + combo*5', r3.wallet.aggieBucks === 125);
  r3.bus.emit('turkey:splat', { combo: 99 });
  check('turkey:splat clamps reward to $60', r3.wallet.aggieBucks === 185);
}

section('admin commands');
{
  const { createMissions, RANKS } = await import('../src/crime/missions.js');
  const { createGarage, BIKE_CATALOG } = await import('../src/crime/bikes.js');
  const { createLore, LORE_ENTRIES } = await import('../src/crime/lore.js');
  const bus = new Bus();
  const storage = memStorage();
  const t = fakeTimers();
  storage.setItem('davisSim.wallet.v1', JSON.stringify({ aggieBucks: 50, freeSpins: 0, tools: ['BRICK'] }));
  const wallet = createWallet({ bus, storage });
  const crime = createCrime({ bus, rng: seeded(11), wallet });
  const missions = createMissions({ bus, wallet, storage, now: () => 1700000000000 });
  const garage = createGarage({ bus, wallet, storage });
  const lore = createLore({ bus, wallet, storage });
  const casino = createCasino({ bus, wallet, storage, rng: seeded(12), ...t });

  bus.emit('admin:command', { cmd: 'cash', args: ['25000'] });
  check('/cash 25000 adds AggieBucks', wallet.aggieBucks === 25050);

  bus.emit('admin:command', { cmd: 'cash', args: ['set', '1234'] });
  check('/cash set 1234 sets exact wallet balance', wallet.aggieBucks === 1234);

  bus.emit('admin:command', { cmd: 'spins', args: ['15'] });
  check('/spins 15 adds free spins', wallet.freeSpins === 15);

  bus.emit('admin:command', { cmd: 'heat', args: ['4'] });
  check('/heat 4 sets 4-star pursuit', crime.heat.stars === 4 && bus.last('heat:change')?.stars === 4);

  bus.emit('admin:command', { cmd: 'god', args: ['on'] });
  for (let s = 0; s < 20; s += 0.05) crime.update(0.05);
  check('/god on prevents bust during 4-star pursuit', crime.godMode && !crime.bust && crime.heat.stars === 4);

  bus.emit('admin:command', { cmd: 'clearheat', args: [] });
  check('/clearheat wipes pursuit', crime.heat.stars === 0);

  bus.emit('admin:command', { cmd: 'bike', args: ['bmx'] });
  check('/bike bmx grants and equips BMX_TRICKSTER free', garage.getState().equippedBike === 'BMX_TRICKSTER' && wallet.aggieBucks === 1234);

  bus.emit('admin:command', { cmd: 'tools', args: [] });
  check('/tools unlocks all HEIST_TOOLS', Object.keys(C.HEIST_TOOLS).every((id) => wallet.has(id)));

  bus.emit('admin:command', { cmd: 'lore', args: [] });
  check('/lore unlocks all 10 plaques', lore.getState().count === LORE_ENTRIES.length);

  bus.emit('admin:command', { cmd: 'rank', args: ['4'] });
  check('/rank 4 sets Senior rank', missions.rankInfo().rank === 3 && missions.rankInfo().name === 'Senior');

  bus.emit('admin:command', { cmd: 'jackpot', args: ['77777'] });
  check('/jackpot 77777 updates progressive pot', casino.pot === 77777 && bus.last('jackpot:update')?.pot === 77777);

  // Reset storage/state and verify /unlockall maxes everything in one command
  const b2 = new Bus();
  const s2 = memStorage();
  const w2 = createWallet({ bus: b2, storage: s2 });
  createCrime({ bus: b2, rng: seeded(1), wallet: w2 });
  const m2 = createMissions({ bus: b2, wallet: w2, storage: s2 });
  const g2 = createGarage({ bus: b2, wallet: w2, storage: s2 });
  const l2 = createLore({ bus: b2, wallet: w2, storage: s2 });
  b2.emit('admin:command', { cmd: 'unlockall', args: [] });
  check('/unlockall grants $50k, 50 spins, all bikes/tools/lore & Lv.7 Kingpin',
    w2.aggieBucks >= 50000 &&
    w2.freeSpins === 50 &&
    Object.keys(C.HEIST_TOOLS).every((id) => w2.has(id)) &&
    g2.getState().ownedBikes.length === Object.keys(BIKE_CATALOG).length &&
    g2.getState().equippedBike === 'AGGIE_GOLDEN_CRUISER' &&
    l2.getState().count === LORE_ENTRIES.length &&
    m2.rankInfo().rank === RANKS.length - 1
  );
}

console.log(`\n${passes} passed, ${failures} failed`);
process.exit(failures ? 1 : 0);
