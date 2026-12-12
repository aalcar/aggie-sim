# Game Design Document: Open-World Sandbox, Parody Robberies & Ad-Driven Slots

## 1. Core Fantasy ("Literally Just Open World — Go Around Doing Shit")

You spawn at the **Memorial Union (MU) Flagpole** at Yolo golden hour with \$20 in **AggieBucks**, a rusty single-speed bike (`B` key), and zero rules. Within five minutes, you can bike full-speed into a rush-hour Silo roundabout pileup, tip cows at Tercero, sneak down to **G Street in Downtown Davis** at 2:00 AM to rip a cash register out of **Crazy Deeds Hot Chicken** in 30 seconds, outrun Davis PD bike cops through the concrete labyrinth of the **Death Star**, and risk your entire haul pulling slot levers in an underground Silo speakeasy.

## 2. The 1:1 Davis + Parody Downtown Sandbox Map

| Zone | Landmarks (Campus Real + Downtown GTA Parodies) | Open-World Toys & Ambient Chaos |
| :--- | :--- | :--- |
| **Central Campus Core** | Memorial Union (MU), Shields Library, Main Quad, CoHo | Bike/scooter tricks, quad hammocking, CoHo caffeine speed buffs, bike-rack bolt cutting |
| **Silo & Death Star** | Social Sciences & Humanities ("The Death Star"), The Silo, Silo Bike Circles | Multi-level brutalist concrete maze (ultimate police chase hiding spot), peak-hour roundabout bike crashes, **Silo Sub-Basement Speakeasy Casino** |
| **West Campus & Ag** | Tercero Dorms, Dairy Cattle Barn | Cow petting/tipping, methane bike-boost gag, tractor joyriding |
| **Arboretum Waterway** | Lake Spafford, Putah Creek Culvert | Fishing & foraging, hiding in the culvert to crack stolen registers with the **Arboretum Fence**, aggressive wild turkey ambushes |
| **Downtown Davis (Parody Strip)** | **Crazy Deeds Hot Chicken** (219 G St.), **Woodchuck's Pizza**, **G St. Wunderpub**, **Mushka's Roasters**, **Davis Train Depot** | Prime 2:00 AM cash-register smash-and-grab strip, in-world sponsor billboards, moving train getaway |

## 3. Robbery & Crime System (GTA-Parody Edition, Zero Firearms)

Inspired by Downtown Davis's real 2026 string of 30-second cash-register break-ins (including the 2:00 AM register heist, stolen bathroom soap/paper towels, and counterfeit bills on G Street), every crime uses **slapstick campus heist gear** (Quad bricks, rusty/golden bolt cutters, ghost-pepper hot-sauce spray, cargo e-bikes — **zero guns**):

1. **Petty Campus & Bathroom Hustles (Anytime, 1 Star):**
   - **Shields Bike-Rack Snatching:** Hold `E` with bolt cutters (`3.5s`, or `1.2s` with Golden Cutters) to liberate unattended bikes and chop them near the Train Depot.
   - **G Street Bathroom Supply Raid:** Sneak into **Crazy Deeds** or **Woodchuck's** restrooms to loot bulk paper towels and soap dispensers (+\$25 AggieBucks) or unlock the *"2 AM Mystery Bathroom Haircut"* achievement.
2. **The Signature 30-Second Cash Register Smash-and-Grab (2:00 AM – 4:30 AM Turbo Window):**
   - With our **8-minute turbo day cycle**, `2:00 AM` hits every 8 real minutes for 60 full seconds of low-light Downtown heist mayhem (daytime robberies are also possible, but trigger instant 3-star PD alarms).
   - **Breach -> 30s Rip -> Getaway -> Crack:** Toss a Quad Brick or pry the door, hold `E` to yank the heavy register cord loose before the 30s silent alarm expires, load it onto a **Cargo E-Bike** (or sprint at `-25%` speed), dodge security camera cones, and crack it open at the **Arboretum Culvert Fence** for **\$220 – \$1,350 AggieBucks**.
3. **1–5 Star "Aggie Heat" Pursuit Escalation:**
   - **1 Star:** Neon-vest TAPS Mobility Officer on e-bike (\$65 citation).
   - **2 Stars:** Aggie Host golf-cart patrol.
   - **3 Stars:** Davis PD Bike Patrol (can tackle you in roundabouts).
   - **4–5 Stars:** PD Cruisers + Chopper Spotlight; evade by ducking into the **Death Star Concrete Maze**, **Arboretum Culvert**, or jumping onto a departing **Train Depot** commuter train.

## 4. Slot Machines & Ads-First Profit Engine

Zero Stripe KYC delays, zero real-money gambling regulations, and zero checkout friction tonight—100% of players monetize from minute one through **high-CPM Rewarded Video Ads** + **In-World 3D Downtown Billboards**.

### A. Two Launch Slot Cabinets (Silo Speakeasy + `N`-Key AggiePhone)
1. **Crazy Deeds Hot Cash 777 (3-Reel Fast Dopamine):** Reels feature *Hot Drumstick*, *Stolen Paper Towels*, *Ghost Pepper Sauce*, *Cash Register*, and *Aggie 777* (`77x` payout). Landing `3x Cash Registers` launches a frantic **30-Second Register Smash Bonus Mini-Game**.
2. **Tercero Cow Progressive Jackpot (5-Reel Shard Pool):** 4% of every spin across the P2P lobby feeds a glowing live jackpot counter above the Silo Speakeasy floor; `5x Golden Cows` drops the entire pot with lobby-wide sirens and confetti.

### B. Three High-Conversion Ad Placements (`WORLD_CONTRACT.AD_PLACEMENTS`)

| Ad Placement | Trigger Moment | Player Reward | Monetization Network (Drop-In Tonight) |
| :--- | :--- | :--- | :--- |
| **1. "Busted! Instant Bail" Rewarded Video (15s)** | Right after Davis PD tackles you carrying a \$1,100 uncracked G St. register | Keep 100% of your stolen register haul & wipe 5-star heat | Google AdSense for Games (H5 Games Ads API) / Poki / CrazyGames SDK |
| **2. "Out of Cash" Slot Reload Video (15s)** | Hitting \$0 AggieBucks mid-streak at a Silo slot cabinet | **+5 Free High-Multiplier Spins + \$150 AggieBucks** | H5 Rewarded Video (`adBreak({ type: 'reward' })`) |
| **3. "5-Min Turbo Cargo E-Bike" Video (10s)** | Pressing `B` bike-summon toggle for nitro getaway bike | 5 minutes of max-speed Cargo E-Bike (no register carry slowdown) | H5 Rewarded Video |
| **4. In-World 3D Billboards (Silo Circle, G St. Arch, Casino Wall)** | Always visible in 3D world & screenshots posted to X/TikTok | Self-serve *"Advertise Your Davis Club / Boba Shop Here"* link -> direct Venmo/Stripe invoice (\$250–\$1,000/mo B2B) | Direct 100%-margin local Davis sponsor banners |
