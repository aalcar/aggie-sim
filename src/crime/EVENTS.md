# Crime / casino / ads events (added after AGENTS.md)

These are extra `DavisBus` events on top of the table in `AGENTS.md`. They live here so that shared file doesn't get merge conflicts while other agents have PRs open. `src/crime/sandbox.html` wires every one of them, so use it as a working reference.

| Event | Emitted by | Detail | UI should |
| --- | --- | --- | --- |
| `crime:done` | crime | `{ kind, night, storeId?, value?, stars? }`. Kinds: `RIP` `CRACK` `BATHROOM` `BIKE_CUT` `CHOP` `COUNTERFEIT` `COUNTERFEIT_CAUGHT` `COW_TIP` `COFFEE` `ESCAPE` `BUSTED` | optional juice (sfx, confetti) |
| `missions:update` | missions | `{ day, missions: [{ id, label, progress, goal, reward, done }] }` | show today's 3 jobs |
| `rank:update` | missions | `{ rank, name, xp, nextXp, lootMultiplier }` | show rank + XP bar |
| `rank:up` | missions | `{ rank, name }` | big celebration |
| `buff:caffeine` | crime | `{ active, secondsLeft }` | buff timer |
| `cow:tipped` | crime | `{ spotId, x, z }` | **Astra:** play the cow-tip animation at x,z |
| `ads:offer` | crime/casino | `{ placementId, amount?, expiresInSeconds?, cabinetId? }`. `reward_double_haul` appears after a crack (30s window); `reward_timed_spins` appears on `slots:open` when the 4h cooldown is up | pop a CTA button that emits `ads:watch` |
| `slots:open` | UI | `{ cabinetId }` (contract event) | **emit it** when the slots/phone opens, so the timed-spins offer can fire |

New interaction spots (`src/crime/spots.js`): `COUNTERFEIT` at every store counter (street side, open 7 AM to midnight), `COW` ×5 at Tercero, `COFFEE` at CoHo next to spawn.

Ad placements beyond the contract are in `EXTRA_PLACEMENTS` (`src/ads/ad_manager.js`). The interstitial after a bust respawn is automatic: no UI needed, just pause audio on `ads:showing`.

Boot is unchanged: `startCrime()` also starts missions.
