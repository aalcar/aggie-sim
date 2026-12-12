# Founder Decisions: LOCKED FOR TONIGHT'S BUILD

All core decisions are now locked into `WORLD_CONTRACT.js` and `STYLE_GUIDE.js` so **Astra 6.3**, **Opus 5.5**, and **Carbon** can run in parallel immediately without waiting. If you want to override any of the fast-track defaults below, just say the word.

| Decision Item | Locked Status for Tonight | Implementation in `WORLD_CONTRACT.js` |
| :--- | :--- | :--- |
| **Q1. Monetization Model** | **LOCKED: Ads-First (F2P)** | Google H5 Rewarded Video hooks (`+5 Free Slot Spins`, `Instant Police Bail`, `5-Min Turbo Cargo E-Bike`) + built-in 15s fallback house-ad timer so monetization works 100% statically tonight with zero Stripe KYC wait |
| **Q2. Economy Currencies** | **Defaulted: AggieBucks + Free Spin Tokens** | Clean arcade economy: grind robberies or watch 15s ads for spins/bail |
| **Q3. Local Sponsor Billboards** | **LOCKED: Enabled** | 3D billboards placed at Silo Circle, G Street Arch, and Silo Casino Wall with a clickable *"Sponsor This Davis Billboard"* lead capture link |
| **Q4. Store & Landmark Naming** | **LOCKED: Real Campus + GTA-Parody Downtown** | Real UC Davis icons (*MU, Shields, Death Star, Silo, Tercero Cows, Arboretum*) + Parody G St. targets (*Crazy Deeds Hot Chicken* at 219 G St., *Woodchuck's Pizza*, *G St. Wunderpub*, *Mushka's Roasters*) |
| **Q5. Weapon Guardrail** | **LOCKED: Slapstick Tools Only (Zero Guns)** | Quad bricks, rusty/golden bolt cutters, ghost-pepper hot-sauce spray, cargo e-bikes |
| **Q6. Signature Crimes** | **LOCKED: Register Rip + Petty Davis Lore** | 30-second 2:00 AM cash-register rip, bathroom paper-towel/soap raids, bike-rack bolt cutting |
| **Q7. Day-1 Map Boundary** | **Defaulted: Core Campus-to-G-Street Corridor** | Continuous 12–16 chunk playable strip from Tercero Cows through Silo/Death Star/Quad straight east to G Street & Train Depot |
| **Q8. Day/Night Clock Speed** | **Defaulted: 8-Min Turbo Cycle** | `2:00 AM – 5:00 AM` prime heist window hits every 8 real minutes (60s duration) + risky high-heat daytime robberies anytime |
| **Q9. Multiplayer Rules** | **Defaulted: 30-Player P2P Chaos Lobby** | See other bikers crash, carry registers, flee cops, and celebrate Silo Casino jackpots via zero-server `Trystero` WebRTC |
| **Q10. Build Stack** | **Defaulted: Zero-Build Vanilla ES Modules** | Runs instantly via `python3 -m http.server 8000` and deploys to Cloudflare Pages in 10 seconds |
| **Q11. Game Title** | **LOCKED: Aggie Simulator** | Splash headline: **AGGIE SIMULATOR** (`GAME_TITLE` in `WORLD_CONTRACT.js`; domain TBD) |
