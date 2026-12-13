# UI / Net events (Carbon lane, added after AGENTS.md)

Extra `DavisBus` events owned by Carbon (`src/ui/`, `src/net/`) on top of the table in `AGENTS.md` and `src/crime/EVENTS.md`. Kept here to avoid merge conflicts in shared files.

| Event | Emitted by | Detail | Consumed by |
| --- | --- | --- | --- |
| `time:set` | UI / dev | `{ hourFloat }` (or `{ hour }`) — jump the 24h Davis clock directly to a target hour | `lighting` (`src/core/lighting.js`) |
| `time:jumpTo2AM` | UI (`phone.js`) | `{ hourFloat?: number }` — defaults to `1.92` (1:55 AM, right before the 2 AM G St. window) | `app.js` (calls `world.lighting.setHour(1.92)` + toast) |
| `billboard:open` | UI (`phone.js`) / `world_interact.js` | `{ billboardId }` — open the "Sponsor This Davis Billboard" modal for a given placement | `modals.js` |
| `billboard:click` | `world.js` (3D raycast) | `{ billboardId }` — player clicked a 3D sponsor billboard directly in the viewport | `modals.js` |
| `billboard:update` | UI (`modals.js`) | `{ billboardId, title, subtitle, accentColor }` — live-updates the 3D billboard texture in-world | `billboards.js` |
| `ui:modalOpen` | UI (`modals.js`, `slots_ui.js`) | `{ open: boolean }` — true whenever any fullscreen modal is open; pauses world movement & hotkeys | `controller.js`, `world_interact.js` |
| `audio:mute` | UI (`hud.js`, `phone.js`) | `{ muted: boolean }` — keeps mute state buttons synced across HUD and AggiePhone | `hud.js`, `phone.js` |
| `net:peers` | `multiplayer.js` | `{ peers: [{ id, name, x, y, z, yaw, isBiking, carryingRegisterId, heatStars, lastSeen, emote, emoteAt }], peerCount, roomId, localName, status }` | `hud.js`, `minimap.js`, `phone.js`, `entities.js` |
| `net:emote` | `multiplayer.js` | `{ peerId, name, emoji, ts }` — local or remote P2P emote burst | `hud.js`, `audio.js`, world emote bubbles |
| `emote:send` | UI (`hud.js`, `phone.js`, `app.js`) | `{ emoji }` — broadcasts an emote (`🐄`, `🚲`, `🔥`, `🎰`, `🚓`, `🦃`) to the local HUD & P2P room (`G` hotkey sends `🐄`) | `multiplayer.js` |
| `cow:remoteTipped` | `multiplayer.js` | `{ peerId, by, spotId, x, z }` — remote P2P peer tipped a Tercero dairy cow | `minimap.js`, `audio.js`, `hud.js` |
| `cows:update` | world (optional) | `{ cows: [{ id?, x, z, tipped?, golden? }] }` — live cow herd positions for spotted Holstein map markers | `minimap.js` |
| `cow:moo` / `cow:pet` / `cow:milk` / `cow:stampede` | world / crime (optional) | `{ pitchScale?, duration?, value? }` — extra cow interaction feedback | `hud.js`, `audio.js` |
| `buff:methane` | world / crime (optional) | `{ active, secondsLeft }` — Tercero Cow Methane Flame Boost status | `hud.js`, `phone.js`, `audio.js` |
| `phone:toggle` | UI / external | `{}` — toggles AggiePhone drawer open/closed | `phone.js` |
| `phone:open` | UI / external | `{ tab?: 'slots'\|'garage'\|'shop'\|'lore'\|'boosts'\|'davis' }` — opens AggiePhone on a specific tab | `phone.js` |
| `stunt:trick` | `controller.js` / stunts | `{ title, subtitle?, points?, distance?, airTime?, tone? }` — bike airtime, spin, or trick landed | `hud.js`, `phone.js`, `audio.js` |
| `stunt:drift` | `controller.js` | `{ charge, tier }` (or `{ driftCharge, driftTier }`) — live drift charge (`0..1`) and boost tier (`0..3`: spark cyan → turbo orange → Aggie Gold) | `hud.js`, `audio.js` |
| `toy:token` | `world` / `toys.js` | `{ count, streak, totalCollected, x, y, z }` — Golden Campus Token collected | `hud.js`, `phone.js`, `audio.js` |
| `toy:boost` | `controller.js` / `toys.js` | `{ padName, subtitle? }` — player hit a campus Turbo Bike Lane / boost pad | `hud.js`, `audio.js` |
| `toy:pileup` | `controller.js` / `ambient.js` | `{ count, x?, z?, subtitle? }` — Davis roundabout bike pileup combo triggered | `hud.js`, `audio.js` |
| `player:bell` | `controller.js` | `{ x?, z?, scattered? }` — player rang the bike bell (`H` key or HUD button), startling nearby NPCs/cyclists/turkeys | `ambient.js`, `audio.js` |
| `input:bell` | UI (`hud.js`, `touch.js`) | `{}` — triggers the bike bell (same as pressing `H`) | `controller.js`, `audio.js` |
| `player:teleport` | UI (`phone.js`, `minimap.js`) | `{ x, z, name? }` — 1-click fast-travel warp to a landmark (blocked when wanted heat > 0★) | `controller.js` |
| `gps:pin` | UI (`phone.js`, `minimap.js`, `hud.js`) | `{ id, name, x, z }` or `null` — sets or clears the active custom GPS waypoint pin | `hud.js`, `minimap.js`, `phone.js`, `toys.js` |
| `world:objective` | `toys.js` | `{ label, targetName, distance, tone, x?, z?, isPinned? }` or `null` — drives the Crazy-Taxi live objective pill under the clock | `hud.js` |
| `radio:toggle` | UI (`hud.js`, `phone.js`, `app.js`) | `{ enabled?: boolean }` — toggles or sets the KDVS 90.3 FM procedural campus radio on/off (`R` hotkey) | `radio.js` |
| `radio:cycle` | UI (`phone.js`) | `{}` — cycles KDVS 90.3 FM station mode (`AUTO` → `CHILL` → `SYNTHWAVE` → `CHASE`) | `radio.js` |
| `radio:state` | `radio.js` | `{ enabled, mode, activeMode, trackName, station, bpm }` — broadcasts current KDVS 90.3 FM playback state and active track name | `hud.js`, `phone.js` |
| `time:command` | UI (`hud.js`, `app.js`) | `{ hourFloat?: number, syncGlobal?: boolean }` — player ran `/time` command bar, preset pill, or `2 AM (T)` jump; sets synced Davis clock | `lighting.js` |
| `time:broadcast` | `lighting.js` | `{ offsetSeconds, hourFloat }` — local clock offset change to relay over P2P | `multiplayer.js` |
| `time:remoteSync` | `multiplayer.js` | `{ offsetSeconds, setBy? }` — incoming P2P clock sync from a lobby peer (also sent silently to late joiners) | `lighting.js` |
| `input:lights` | UI (`hud.js`) | `{}` — toggles bike headlights (same as pressing `L`) | `controller.js` |
| `player:lights` | `controller.js` | `{ on: boolean }` — current bike headlight state | `hud.js`, `audio.js` |
| `player:hp` | `controller.js` / world | `{ hp, maxHp }` — bike integrity shield pips (flashes red on damage from E-Scooter Opps) | `hud.js` |
| `unitrans:update` | world | `{ buses: [{ id, line, x, z, yaw, stopped }] }` — live Unitrans bus positions & route letters for map rendering | `minimap.js` |
| `unitrans:honk` | world | `{ line }` — Unitrans double-decker horn trigger | `audio.js` |
| `scooters:update` | world | `{ scooters: [{ id, x, z, yaw, aggro, stunned }] }` — live E-Scooter Opp positions & aggro state for map rendering | `minimap.js` |
| `scooter:aggro` | world | `{ active: boolean, count }` — hostile E-Scooter Opp pursuit alert & motor whine SFX | `hud.js`, `audio.js` |
| `scooter:hit` | world | `{}` — player hit by an E-Scooter Opp | `hud.js`, `crime.js` |
| `scooter:ko` | world | `{ bonus? }` — E-Scooter Opp knocked out (triggers zap + coin SFX) | `audio.js`, `crime.js` |
| `turkey:splat` | world | `{ combo, x, z }` — wild turkey bowling collision (triggers gobble + crash SFX) | `audio.js`, `crime.js` |
| `garage:buyBike` | UI (`phone.js`) | `{ bikeId }` — purchase & equip a bike from `BIKE_CATALOG` | `bikes.js` |
| `garage:equipBike` | UI (`phone.js`) | `{ bikeId }` — equip an owned bike | `bikes.js` |
| `garage:customize` | UI (`phone.js`) | `{ bikeColor?, hoodieColor?, accessory? }` — unlock/equip bike paint, hoodie color, or accessory | `bikes.js` |
| `garage:update` | `bikes.js` | `{ ownedBikes, equippedBike, bikeSpec, ownedCosmetics, bikeColor, hoodieColor, accessory }` — syncs Garage tab UI | `phone.js`, `controller.js` |
| `lore:update` | `lore.js` | `{ unlockedIds, count, total }` — syncs Lore Codex tab and undiscovered map plaques | `phone.js`, `minimap.js` |
| `lore:discovered` | `lore.js` | `{ entry, count, total }` — newly discovered UC Davis lore plaque (plays chord SFX & updates UI) | `phone.js`, `minimap.js`, `audio.js` |
