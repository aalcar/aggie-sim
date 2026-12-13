/**
 * B01 — Memorial Union & East Games Area Pavilion.
 * Adds the East Games Area & Terrace Pavilion (bowling showcase, dynamic 10-pin rack,
 * retro pinball/arcade facade, ASUCD directory monolith, terrace cafe seating, and
 * non-colliding upper mezzanine clerestory louvers on the main MU roof).
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B01_MEMORIAL_UNION',
  slug: 'b01_memorial_union',
  name: 'Memorial Union & Games Area',
  district: 'CENTRAL_CAMPUS',
  campusId: null,
  origin: { x: 0, z: -24, yaw: 0 },
  detailRadius: 260,
  architecturalStyle: 'Mid-Century Campus Renewal Modernism',
  references: [
    'https://memorialunion.ucdavis.edu/building-directory',
    'https://www.usgbc.org/projects/uc-davis-memorial-union-renewal',
    'https://memorialunion.ucdavis.edu/games-area',
  ],
});

/**
 * Adds non-colliding upper mezzanine louver clerestory trim along the main MU roof ridge.
 * @param {import('./types.js').BuildingKit} kit
 */
function buildMezzanineClerestory(kit) {
  const { mats } = kit;
  const nonSolid = { solid: false };

  kit.box(28.0, 0.24, 2.2, 0, 10.4, 0, mats.darkMetal, nonSolid);
  kit.box(28.4, 0.16, 2.4, 0, 11.02, 0, mats.navy, nonSolid);
  kit.box(28.2, 0.07, 2.44, 0, 11.13, 0, mats.gold, nonSolid);

  for (let lx = -13.5; lx <= 13.5; lx += 3.0) {
    kit.box(0.12, 0.56, 2.1, lx, 10.71, 0, mats.steel, nonSolid);
  }
}

/**
 * Builds the stepped concrete plinth and steel-and-timber East Games Area loggia canopy.
 * Strictly contained within lx in [18.2 .. 25.0], lz in [-5.0 .. 11.5].
 * @param {import('./types.js').BuildingKit} kit
 */
function buildTerraceLoggia(kit) {
  const { mats } = kit;
  const nonSolid = { solid: false };

  // Stepped concrete plinth (walkable surface, non-colliding)
  kit.box(6.4, 0.16, 15.8, 21.6, 0.08, 3.2, mats.concreteDark, nonSolid);
  kit.box(5.8, 0.18, 14.6, 21.5, 0.25, 3.1, mats.concrete, nonSolid);

  // Six structural steel columns framing the east pavilion bays
  const colZPositions = [-4.0, 2.8, 9.6];
  for (const lx of [18.65, 24.35]) {
    for (const lz of colZPositions) {
      kit.cyl(0.13, 0.15, 4.4, lx, 2.54, lz, mats.steel, { solid: true, collideH: 4.5 });
    }
    kit.box(0.22, 0.26, 14.4, lx, 4.76, 2.8, mats.darkMetal, nonSolid);
  }

  // Loggia roof slab, warm timber soffit, and rhythmic purlins
  kit.box(6.2, 0.16, 14.8, 21.5, 4.98, 2.8, mats.navy, nonSolid);
  kit.box(5.8, 0.08, 14.2, 21.5, 4.86, 2.8, mats.wood, nonSolid);
  for (const lz of [-2.0, 2.8, 7.6]) {
    kit.box(6.1, 0.18, 0.16, 21.5, 4.74, lz, mats.woodLight, nonSolid);
  }
}

/**
 * Builds the glazed bowling-alley showcase, miniature 3D lane, and dynamic 10-pin rack.
 * @param {import('./types.js').BuildingKit} kit
 * @returns {{ kingpin: import('./types.js').MeshHandle, laneBall: import('./types.js').MeshHandle }}
 */
function buildBowlingShowcase(kit) {
  const { mats } = kit;
  const nonSolid = { solid: false };

  // Showcase enclosure walls (lx in [19.0 .. 23.56], lz in [-4.0 .. 2.18])
  kit.box(0.3, 4.2, 6.0, 19.15, 2.44, -0.9, mats.warmBrick, { solid: true, collideH: 4.2 });
  kit.box(4.4, 4.2, 0.28, 21.3, 2.44, -3.86, mats.espresso, { solid: true, collideH: 4.2 });
  kit.box(4.4, 0.96, 0.26, 21.3, 0.82, 2.05, mats.concreteDark, { solid: true, collideH: 1.2 });
  kit.box(0.12, 3.6, 5.7, 23.48, 2.38, -0.9, mats.glass, { solid: true, collideH: 3.8 });

  // Miniature maple bowling lane & overhead pinsetter scoring hood
  kit.box(1.5, 0.14, 4.6, 21.1, 0.41, -0.95, mats.woodLight, nonSolid);
  kit.box(1.85, 0.72, 1.1, 21.1, 2.05, -2.95, mats.navy, nonSolid);

  // 10-pin triangle rack (rows 1-2-3-4 toward -Z), lead pin is dynamic golden kingpin
  /** @type {import('./types.js').MeshHandle | null} */
  let kingpin = null;
  const rowOffsets = [0, -0.22, -0.44, -0.66];
  for (let row = 0; row < rowOffsets.length; row += 1) {
    const count = row + 1;
    const pz = -2.32 + rowOffsets[row];
    for (let col = 0; col < count; col += 1) {
      const px = 21.1 + (col - (count - 1) * 0.5) * 0.24;
      const isKingpin = row === 0 && col === 0;
      const pin = kit.cyl(
        0.055,
        0.075,
        0.42,
        px,
        0.69,
        pz,
        isKingpin ? mats.goldMetal : mats.white,
        isKingpin ? { solid: false, dynamic: true } : nonSolid,
      );
      if (isKingpin) kingpin = pin;
    }
  }

  // Dynamic rolling bowling ball along the showcase lane
  const laneBall = kit.sphere(0.16, 21.1, 0.64, 0.7, mats.neonCyan, {
    solid: false,
    dynamic: true,
  });

  return {
    kingpin: /** @type {import('./types.js').MeshHandle} */ (kingpin),
    laneBall,
  };
}

/**
 * Builds the retro pinball/arcade facade, ASUCD monolith, and terrace cafe tables/planters.
 * @param {import('./types.js').BuildingKit} kit
 * @returns {import('./types.js').MeshHandle}
 */
function buildArcadeAndTerrace(kit) {
  const { mats } = kit;
  const nonSolid = { solid: false };

  // Retro pinball & upright arcade bank (lx in [19.1 .. 20.4], lz in [3.1 .. 7.0])
  kit.box(1.15, 0.92, 0.84, 19.75, 0.8, 3.6, mats.hotRed, { solid: true, collideH: 1.8 });
  kit.box(0.42, 0.92, 0.84, 19.4, 1.68, 3.6, mats.neonGold, nonSolid);
  const pinballSpinner = kit.box(0.28, 0.28, 0.28, 19.82, 1.42, 3.6, mats.neonCyan, {
    solid: false,
    dynamic: true,
  });

  kit.box(0.76, 1.95, 0.84, 19.65, 1.32, 5.0, mats.navy, { solid: true, collideH: 2.0 });
  kit.box(0.08, 0.62, 0.62, 20.05, 1.56, 5.0, mats.neonGold, nonSolid);
  kit.box(0.76, 1.95, 0.84, 19.65, 1.32, 6.4, mats.espresso, { solid: true, collideH: 2.0 });
  kit.box(0.95, 0.38, 3.9, 19.65, 2.68, 5.0, mats.neonMagenta, nonSolid);

  // ASUCD Directory Monolith Sign (lx = 23.65, lz = 9.8)
  kit.box(0.46, 2.75, 1.25, 23.65, 1.72, 9.8, mats.navy, { solid: true, collideH: 2.9 });

  // Terrace cafe tables (lx = 22.2, lz = 4.5 and 7.4)
  for (const lz of [4.5, 7.4]) {
    kit.cyl(0.62, 0.62, 0.08, 22.2, 1.12, lz, mats.woodLight, nonSolid);
    kit.cyl(0.1, 0.12, 0.76, 22.2, 0.72, lz, mats.steel, { solid: true, collideH: 1.1 });
  }

  // Architectural terrace planters with campus greenery (lx = 24.05, lz = 2.8 and 7.4)
  for (const lz of [2.8, 7.4]) {
    kit.box(0.84, 0.64, 1.3, 24.05, 0.66, lz, mats.concreteDark, { solid: true, collideH: 0.9 });
    kit.sphere(0.46, 24.05, 1.22, lz, mats.canopyGreen, nonSolid);
  }

  return pinballSpinner;
}

/**
 * Builds B01 Memorial Union East Games Area & Terrace Pavilion.
 * @param {import('./types.js').BuildingKit} kit
 */
export function build(kit) {
  buildMezzanineClerestory(kit);
  buildTerraceLoggia(kit);

  const { kingpin, laneBall } = buildBowlingShowcase(kit);
  const pinballSpinner = buildArcadeAndTerrace(kit);

  // Signage & warm loggia illumination
  kit.sign('MU GAMES AREA', 'BOWLING • BILLIARDS • ARCADE', 4.6, 0.86, 24.64, 4.18, 2.8, {
    ry: Math.PI / 2,
    bg: '#022851',
    fg: '#FFBF00',
    subColor: '#9FE7F5',
    border: '#FFBF00',
    emissive: true,
    doubleSide: true,
  });

  kit.sign('ASUCD DIRECTORY', 'LOWER LEVEL • GAMES & LANES', 1.16, 0.76, 23.65, 2.15, 10.46, {
    ry: 0,
    bg: '#0A1628',
    fg: '#FFBF00',
    subColor: '#E2E8F0',
    border: '#2774AE',
    emissive: true,
    doubleSide: true,
  });

  kit.light(0xffcf87, 2.4, 16, 21.5, 4.4, 3.0);

  // Animate dynamic bowling kingpin, rolling lane ball, and pinball spinner
  kit.animate(({ time, activeBoost }) => {
    const boost = 1 + activeBoost * 2.8;
    const t = time * boost;

    kingpin.setRot(0, t * 2.6, Math.sin(t * 3.2) * 0.08);
    kingpin.setPos(21.1, 0.69 + Math.abs(Math.sin(t * 2.8)) * (0.12 + activeBoost * 0.16), -2.32);

    const cycle = (t * 0.45) % 1;
    const ballZ = 0.85 - cycle * 2.85;
    laneBall.setPos(21.1, 0.64, ballZ);
    laneBall.setRot(-cycle * Math.PI * 6, 0, 0);

    pinballSpinner.setRot(Math.sin(t * 2.1) * 0.35, t * 3.8, Math.cos(t * 1.7) * 0.25);
  });

  // Showcase interaction at south approach to the Games Area terrace
  kit.interact({
    id: 'MU_GAMES_STRIKE',
    lx: 21.5,
    lz: 11.8,
    radius: 3.8,
    holdDurationMs: 0,
    effect: 'SHOWCASE',
    label: 'Press E: Play MU Games Area Pinball & Bowling Strike',
    title: '🎳 MU GAMES AREA STRIKE!',
    subtitle: 'Memorial Union Underground Lanes • Turkey X3!',
    toast: '🎳 Rolled a clean strike at the Memorial Union Games Area!',
    tone: 'gold',
  });
}
