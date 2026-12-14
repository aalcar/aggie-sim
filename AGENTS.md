# Aggie Simulator — Agent Rules

Game title is **Aggie Simulator** (`GAME_TITLE` in the contract). Use it for every user-facing title; internal names like `DavisBus` stay.

Read `docs/` first. `contracts/WORLD_CONTRACT.js` and `contracts/STYLE_GUIDE.js` are **read-only truth**: import them, never edit them. Need a contract change? Ask the founder.

## Ownership (do not write outside your folders)

| Agent | Owns |
| --- | --- |
| Astra 6.3 | `tools/` (except `tools/verify.mjs`), `data/`, `src/core/`, `src/world/`, `src/player/` |
| Opus 5.5 | `src/crime/`, `src/casino/`, `src/ads/`, `tools/verify.mjs` |
| Carbon | `index.html`, `styles/`, `src/ui/`, `src/net/` |

## Stack

Zero-build vanilla ES modules. No bundler, no npm install. Three.js + Trystero via CDN importmap in `index.html`.

- Run: `node tools/serve.mjs --open` (fast local dev server with gzip + ETag revalidation) or `python3 -m http.server 8000` then open http://localhost:8000
- Gate: `node tools/verify.mjs` must pass before every push (CI runs it too).
- Types: TypeScript strict via JSDoc (`tsconfig.json`), CI job `typecheck`; the repo is at 0 errors and must stay there (no `@ts-ignore`).
- Lint: `npx oxlint@1` (config `.oxlintrc.json`). CI fails a PR on lint errors in any JS file it touches, so fix a file's errors when you edit it.
- 2D crime sandbox (dev only, the real world is 3D): http://localhost:8000/src/crime/sandbox.html
- Deploy: Vercel, static, no build. Until `index.html` exists, `/` serves the sandbox (`vercel.json`); a real `index.html` wins automatically.
  - **Open a PR and you're done:** it auto-merges the moment `verify`, `guard`, `smoke`, `lint` and `typecheck` pass, then ships to production (https://aggie-sim.vercel.app) at the top of the next hour (the `deploy` workflow's hourly batch, to stay under Vercel Hobby's 100 deployments/day), then prod gets smoke-tested (auto-rollback on failure). Open it as a **draft** to hold it back. No automatic preview links: run **deploy** with preview if you need one.
  - Manual deploy (any collaborator): GitHub, then Actions, then **deploy**, then Run workflow, picking preview or production (production from `main` only). It runs the gate, deploys, then smoke-tests prod.

## Git

Work on a branch named `<agent>/<topic>` (e.g. `astra/world-chunks`), open a PR into `main`. Small commits. Never force-push `main`.

## Event bus

All cross-module talk goes through `DavisBus` from `contracts/WORLD_CONTRACT.js` (`DavisBus.emit(name, detail)` / `DavisBus.on(name, fn)`). The contract lists the core events. Extra events are listed below; add yours to this table in your PR.

| Event | Emitted by | Detail |
| --- | --- | --- |
| `input:interact` | UI (touch button) | `{ down: boolean }` — same as holding/releasing `E` (crime also listens to the keyboard) |
| `input:spray` | UI (touch button) | `{}` — same as `Q` (ghost-pepper spray) |
| `interact:prompt` with `targetId: null` | crime | clears the prompt |
| `interact:progress` | crime | `{ targetId, progress: 0..1 }` — hold-E ring |
| `cops:update` | crime | `{ cops: [{ id, type, x, z, yaw, stunned }] }` — every frame while heat > 0 |
| `player:speedMultiplier` | crime | `{ multiplier, reason }` — player controller multiplies its speed by this |
| `player:respawn` | crime | `{ x, z }` — teleport player (after a bust) |
| `bust:accept` | UI | `{}` — player declines the bail ad and takes the L |
| `inventory:update` | crime | `{ tools: string[] }` — owned `HEIST_TOOLS` ids |
| `shop:buy` | UI (AggiePhone) | `{ toolId }` |
| `toast` | anyone | `{ text, tone: 'info'\|'good'\|'bad' }` |
| `achievement:unlock` | crime/casino | `{ id, name }` |
| `slots:spin` | UI | `{ cabinetId, bet, useFreeSpin }` — casino answers with `slots:result` |
| `slots:bonus` | casino | `{ cabinetId, bet, durationSeconds, maxSmashes }` — start Register Smash mini-game |
| `slots:bonusSmash` | UI | `{}` — player smashed one register |
| `slots:bonusSmashResult` | casino | `{ award, total, smashesLeft }` |
| `slots:bonusEnd` | casino | `{ total }` |
| `jackpot:update` | casino | `{ pot }` |
| `jackpot:contribute` | casino | `{ amount }` — net relays to peers |
| `jackpot:remoteContribute` | net | `{ amount }` — a peer's contribution |
| `jackpot:won` | casino | `{ amount }` — net relays to peers |
| `jackpot:remoteWon` | net | `{ amount }` — a peer hit the jackpot |
| `ads:houseAd` | ads | `{ placementId, durationSeconds, ctaLabel }` — UI shows fallback ad modal with countdown |
| `ads:failed` | ads | `{ placementId, reason }` |
| `ads:cancel` | UI | `{}` — player closed the house ad early (no reward) |
| `ads:showing` | ads | `{ showing }` — pause game audio while true (Google H5 policy) |
| `ads:offer` | casino | `{ placementId, cabinetId }` — player is broke: show the "+5 Free Spins" ad button |
| `buff:nitro` | ads/crime | `{ active, secondsLeft }` |
| `cows:update` | world (ambient) | `{ cows: [{ id, x, z, tipped }] }` at 5 Hz — crime tips these live cows; minimap draws them |
| `cow:guardian` | crime | `{ x, z }` — every 20th tipped cow; world spawns the giant Herd Enforcer near the player |
| `player:knockback` | world | `{ dirX, dirZ, force, message? }` — controller ragdolls the player and launches them |
| `unitrans:airbrake` | world (unitrans) | `{ line, stopId, dist, gainScale }` — bus arriving and kneeling at a shelter within 70m |
| `unitrans:depart` | world (unitrans) | `{ line, dist, gainScale }` — bus spooling up to leave a shelter within 70m |
| `unitrans:passby` | world (unitrans) | `{ line, speed, dist, gainScale }` — moving double-decker passing within 18m |
| `input:trick` | UI | `{ trick?: 'barspin'\|'tailwhip'\|'superman'\|'tabletop'\|'manual' }` — trigger freestyle trick |
| `stunt:combo` | player | `{ active, points?, multiplier?, totalScore?, timerRatio?, chainText?, grade? }` — live trick combo meter |
| `stunt:bank` | player | `{ totalPoints, basePoints?, multiplier?, cashReward?, xpReward?, bestTrick?, bailed? }` — combo banked or bailed |
| `egghead:awaken` | world / admin | `{ x, z, zoneId?, buildingId?, bossId?, bossKey?, forced? }` — summons unique 2:00 AM Arneson Egghead boss |
| `egghead:bossState` | world (entities) | `{ active, bossId?, isFinal?, seals?, sealsCount?, hp?, maxHp?, name?, hint?, phase?, dizzy?, defeated? }` — updates Egghead boss fight HUD & altars |
| `egghead:sealProgress` | world (entities) | `{ seals, count, total }` — bitmask (`0..31`) of defeated unique Eggheads toward the server Final Omega Raid |
| `egghead:hit` | world (entities) | `{ bossId?, hp, maxHp, damage, reason }` — boss took trick/orb/bell/spray damage |
| `egghead:defeated` | world (entities) | `{ x, z, bossId?, bossName?, isFinal?, sealsCount?, rewardCash, rewardSpins, rewardXp }` — 2:00 AM Egghead boss defeated rewards |
| `perf:quality` | UI (HUD) | `{ tier: 'low'\|'medium'\|'high', notify?: boolean }` — switch live graphics/performance preset |
| `perf:qualityState` | world (engine) | `{ tier: 'low'\|'medium'\|'high', label }` — confirms active graphics preset |
| `pursuit:spotlight` | world (entities) | `{ source: 'CHOPPER'\|'PD_CRUISER', x, z }` — player illuminated by 4★–5★ searchlight outside hide zones |
| `pursuit:roadblockClear` | world (entities) | `{ id, x, z }` — player bunny-hopped cleanly over a 4★–5★ TAPS bike roadblock |
| `stunt:remoteHighScore` | net | `{ peerId, by, totalPoints, multiplier, bestTrick, isLobbyRecord, lobbyBestScore }` — lobby trick combo callout |
| `egghead:coopSync` | world (entities) | `{ kind, bossId?, seals?, x, z, hp, maxHp, dmg?, reason?, dizzy? }` — net relays 2:00 AM Egghead & server Final Boss raid to peers |
| `egghead:remoteSync` | net | `{ peerId, by, kind, bossId?, seals?, x, z, hp, maxHp, dmg, reason, dizzy }` — remote Egghead summon/damage/defeat & seal state |
| `egghead:visited` | player (world_interact) | `{ zoneId?, bossId? }` — marks a campus Arneson Egghead as discovered (`Found X/5` + `EGGHEAD_PILGRIM`) |
| `egghead:visitedProgress` | world (eggheads) | `{ visited, count, total }` — bitmask (`0..31`) of found campus Eggheads |
| `egghead:requestProgress` | UI (phone) | `{}` — asks world/entities/buildings to re-emit Egghead & building exploration counts |
| `buildings:progress` | world (buildings) | `{ count, total, interactedIds?, catalog? }` — count, IDs & 65-landmark explorer catalog for `CAMPUS_ARCHITECT_*` |
| `input:device` | UI (touch/gamepad/app) | `{ mode: 'keyboard'\|'touch'\|'gamepad', profile?, name?, glyphs? }` — active input device & dynamic button glyphs |
| `ui:navPrefs` | UI (hud/phone) | `{ showWaypoints, showArrow }` — toggles waypoint sky-beams/HUD pill and overhead 3D arrow |
| `profile:update` | UI (profile/hud/phone) | `{ username, isAdmin }` — updates persisted player handle across HUD, P2P multiplayer, and Reels |
| `casino:tableAction` | UI (table_games_ui) | `{ game: 'BLACKJACK'\|'POKER'\|'ROULETTE'\|'DICE'\|'CRASH'\|'DERBY'\|'PLINKO', action, ... }` — dispatches Speakeasy table/arcade action |
| `casino:tableState` | casino | `{ lastEventGame, aggieBucks, blackjack, poker, roulette, dice, crash, derby, plinko }` — synced Speakeasy table, derby & plinko state |
| `casino:open` | UI / world | `{ gameId }` — opens Speakeasy casino modal directly to Blackjack, Poker, Roulette, Dice, Crash, Derby, or Horse Plinko |
| `casino:derbyResult` | casino | `{ raceId, mode, bet, payout, won }` — emitted when a Tercero Cow / Dachshund Derby race resolves |
| `casino:plinkoResult` | casino | `{ dropBatchId, count, totalBet, totalPayout, bestMultiplier }` — emitted when Gunrock Horse Plinko drops resolve |
| `unitrans:requestStop` | UI (HUD) / player | `{ immediate?: boolean }` — requests next Unitrans bus stop (pull cord) or exits at bus stop immediately |
| `career:update` | UI (career) | `{ unlockedIds, stats, lastDailySpinDay, perks, dailySpinsClaimable }` — synced persistent Career Dossier & unlocked trophies |
| `career:requestState` | UI (phone) | `{}` — asks career tracker to re-emit `perks:update` and `career:update` |
| `perks:update` | UI (career) | `{ trophyCount, tierBadge, tierTitle, holdDurationMult, comboBonusSeconds, dailyFreeSpins, nextMilestone }` — active Trophy Milestone Perks |
| `perks:claimDailySpins` | UI (phone) | `{}` — claims once-per-day Trophy VIP free spins reward |
| `perks:grantSpins` | UI (career) | `{ spins }` — grants claimed daily VIP free spins to wallet via casino |
| `sprint:start` | UI (phone) / admin | `{ courseId, warp? }` — starts timed campus bike sprint (optional safe warp to Start Arch) |
| `sprint:cancel` | UI (hud) / admin | `{}` — cancels active timed bike sprint |
| `sprint:requestState` | UI (phone) | `{}` — asks sprints module to emit `sprint:catalog` |
| `sprint:catalog` | world (sprints) | `{ courses, personalBests, lobbyRecords, activeSprint, activeEvent }` — sprint courses, PBs & P2P lobby records |
| `sprint:state` | world (sprints) | `{ active, courseId?, courseName?, cpIndex?, cpCount?, elapsedMs?, stuntBonusMs?, bestTimeMs?, medalTargetMs? }` — live 10Hz sprint split HUD state |
| `sprint:complete` | world (sprints) | `{ courseId, courseName, timeMs, rawMs, stuntBonusMs, medal, rewardCash, isPersonalBest }` — completed sprint payouts & PB telemetry |
| `sprint:record` | world (sprints) | `{ courseId, courseName, timeMs, medal }` — net relays sprint PB/records to lobby peers |
| `sprint:remoteRecord` | net | `{ peerId, by, courseId, courseName, timeMs, medal, isLobbyRecord, bestTimeMs }` — remote peer sprint record callout |
| `campusEvent:trigger` | UI (phone) / admin | `{ kind: 'DACHSHUND_DASH'\|'GOLDEN_STAMPEDE', warp? }` — launches Picnic Day Dachshund Dash or Golden Cow Stampede |
| `campusEvent:cancel` | UI (hud) | `{}` — cancels active campus mini-event |
| `campusEvent:state` | world (sprints) | `{ active, kind?, name?, timeLeftS?, collected?, bonusClaimed? }` — live campus mini-event HUD status |
| `campusEvent:reward` | world (sprints) | `{ kind, reason?, cash?, spins?, points? }` — awards cash & free spins for campus mini-event ribbons/orbs |
| `campusEvent:sync` | world (sprints) | `{ kind, action: 'start'\|'win', eventId?, seed?, score?, cash? }` — relays campus mini-event starts/wins to peers |
| `campusEvent:remoteSync` | net | `{ peerId, by, kind, action, eventId, seed, score, cash }` — incoming peer campus mini-event sync |
| `atm:open` | player (world_interact) | `{ atmId, name, x?, z? }` — opens AggiePhone UCU Aggie Bank tab in 0%-fee ATM mode |
| `bank:requestState` | UI (phone) | `{}` — asks bank module to emit current `bank:state` |
| `bank:state` | crime (bank) | `{ balance, totalInterestEarned, apyRate, nearAtm, nearestAtmId, nearestAtmName, nearestAtmDist, ledger }` — synced vault balance & ATM status |
| `bank:deposit` | UI (phone) | `{ amount }` (`number\|'HALF'\|'MAX'`) — moves pocket AggieBucks to vault (0% fee at ATM, 2% mobile wire fee elsewhere) |
| `bank:withdraw` | UI (phone) | `{ amount }` (`number\|'HALF'\|'MAX'`) — withdraws vaulted AggieBucks to pocket cash at 0% fee |
| `reels:creatorPayout` | UI (reels) | `{ reelId, title, amount }` — credits Creator Fund Direct Deposit (`+$50`) to UCU Aggie Bank |
| `reels:open` | crime (admin) / UI | `{}` — opens AggiePhone directly to `🎬 Reels` |

Interaction spots, cameras and hide zones for markers/minimap are exported from `src/crime/spots.js`.

## Boot

`index.html` must call, once, after the world loads:

```js
import { startAds } from './src/ads/ad_manager.js';
import { startCrime } from './src/crime/crime.js';
import { startCasino } from './src/casino/casino.js';
startAds(); startCrime(); startCasino();
```
