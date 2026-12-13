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
| `net:emote` | `multiplayer.js` | `{ peerId, name, emoji, ts }` — local or remote P2P emote burst | UI / world emote bubbles |
| `phone:toggle` | UI / external | `{}` — toggles AggiePhone drawer open/closed | `phone.js` |
| `phone:open` | UI / external | `{ tab?: 'slots'\|'shop'\|'boosts'\|'davis' }` — opens AggiePhone on a specific tab | `phone.js` |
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
| `radio:state` | `radio.js` | `{ enabled, mode, activeMode, trackName, station, bpm }` — broadcasts current KDVS 90.3 FM playback state and active track name | `hud.js`, `phone.js` |
