/**
 * North Hall (1908 Historic Quad Building) — Architectural Module B17.
 *
 * Finished in September 1908 as the first men's dormitory on the University Farm
 * (the oldest surviving building on the UC Davis Quad), designed in Craftsman /
 * Colonial Shingle heritage style. Adds the raised brick-and-timber front veranda,
 * front steps, turned white Craftsman porch columns, spindle balustrade, pitched
 * entry gable pediment with dentil fascia, double oak Craftsman doors with
 * glowing transoms, bronze heritage plaque, and a timber belfry cradling a
 * swinging 1908 brass University Farm class bell.
 *
 * Pure BuildingKit module — zero `'three'` imports.
 */

/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B17_NORTH_HALL',
  slug: 'b17_north_hall',
  name: 'North Hall (1908 Historic Quad Building)',
  district: 'CENTRAL_CAMPUS',
  campusId: 208,
  origin: Object.freeze({ x: 108.91, z: -4.05, yaw: 1.7903 }),
  detailRadius: 240,
  architecturalStyle: '1908 University Farm Craftsman / Colonial Shingle Heritage',
  references: Object.freeze([
    'https://localwiki.org/davis/North_Hall',
    'https://campusmap.ucdavis.edu/',
  ]),
});

/**
 * Builds North Hall's 1908 Craftsman front veranda, pitched entry pediment,
 * double oak doors, heritage plaque, and swinging brass founding bell.
 * All solid structures and colliders stay strictly inside
 * lx in [-6.5 .. 6.5], lz in [0.1 .. 2.5].
 *
 * @param {import('./types.js').BuildingKit} kit
 */
export function build(kit) {
  const m = kit.mats;
  const noSolid = { solid: false };

  // ---------------------------------------------------------------------------
  // 1. Raised Heritage Brick-and-Timber Front Veranda & Steps (socketed to lz = -1.2)
  // ---------------------------------------------------------------------------
  kit.box(12.2, 0.48, 3.14, 0, 0.24, 0.37, m.brick, noSolid);
  kit.box(12.4, 0.08, 3.24, 0, 0.52, 0.42, m.wood, noSolid);
  kit.box(3.30, 0.18, 0.24, 0, 0.09, 2.36, m.woodLight, noSolid);
  kit.box(3.30, 0.36, 0.24, 0, 0.18, 2.12, m.woodLight, noSolid);

  for (const side of [-1, 1]) {
    kit.box(0.28, 0.56, 0.46, side * 1.78, 0.28, 2.24, m.brick, {
      solid: true,
      collideH: 0.7,
    });
  }

  // Porch rear heritage wall, brick wainscot & side return pilasters (lz = -1.2)
  kit.box(12.2, 2.72, 1.38, 0, 1.90, -0.51, m.stucco, noSolid);
  kit.box(12.2, 0.90, 1.40, 0, 1.00, -0.50, m.brick, noSolid);
  for (const side of [-1, 1]) {
    kit.box(0.34, 0.95, 3.10, side * 6.05, 1.02, 0.35, m.brick, noSolid);
    kit.box(0.32, 1.85, 3.06, side * 6.05, 2.38, 0.33, m.white, noSolid);
  }

  // Porch eave cornice & warm timber soffit ceiling spanning back to lz = -1.2
  kit.box(12.5, 0.18, 3.34, 0, 3.26, 0.47, m.white, noSolid);
  kit.box(12.1, 0.08, 3.24, 0, 3.16, 0.42, m.woodLight, noSolid);

  // ---------------------------------------------------------------------------
  // 2. Turned White Craftsman Porch Columns with Bases & Capitals (12 elements)
  // ---------------------------------------------------------------------------
  for (const cx of [-5.75, -1.85, 1.85, 5.75]) {
    kit.box(0.38, 0.56, 0.38, cx, 0.84, 1.88, m.brick, {
      solid: true,
      collideH: 3.3,
    });
    kit.cyl(0.11, 0.145, 1.86, cx, 2.05, 1.88, m.white, { segs: 12, solid: false });
    kit.box(0.38, 0.17, 0.38, cx, 3.065, 1.88, m.white, noSolid);
  }

  // ---------------------------------------------------------------------------
  // 3. White Timber Spindle Porch Balustrade Wings (8 elements)
  // ---------------------------------------------------------------------------
  for (const side of [-1, 1]) {
    kit.box(3.54, 0.08, 0.12, side * 3.80, 1.44, 1.88, m.white, noSolid);
    kit.box(3.54, 0.07, 0.10, side * 3.80, 0.66, 1.88, m.white, noSolid);
    for (const sx of [2.95, 4.65]) {
      kit.cyl(0.035, 0.035, 0.72, side * sx, 1.05, 1.88, m.white, { segs: 8, solid: false });
    }
    kit.collide(side * 3.80, 1.05, 4.10, 1.85, 1.55);
  }

  // ---------------------------------------------------------------------------
  // 4. Pitched Entry Gable Pediment, Shingle Roof Slopes & Dentil Fascia (lz = -1.2)
  // ---------------------------------------------------------------------------
  kit.gable(12.5, 1.64, 3.31, 0, 3.35, 0.455, m.white, noSolid);
  kit.gable(11.6, 1.46, 0.10, 0, 3.41, 2.10, m.wood, noSolid);
  const porchPitch = Math.atan2(1.64, 6.25);
  for (const side of [-1, 1]) {
    kit.box(6.82, 0.12, 3.38, side * 3.125, 4.24, 0.49, m.terracotta, {
      rz: -side * porchPitch,
      solid: false,
    });
  }
  for (const dx of [-4.2, -1.4, 1.4, 4.2]) {
    kit.box(0.24, 0.14, 0.12, dx, 3.21, 2.14, m.white, noSolid);
  }

  // ---------------------------------------------------------------------------
  // 4b. Upper Brick/Stucco Facade & Classical Dormer Pediment with Return Cheeks (lz = -1.2)
  // ---------------------------------------------------------------------------
  kit.box(11.2, 5.70, 1.48, 0, 6.20, -0.46, m.stucco, noSolid);
  for (const side of [-1, 1]) {
    kit.box(0.76, 5.80, 1.72, side * 5.88, 6.20, -0.34, m.brick, noSolid);
    kit.box(0.14, 5.84, 1.78, side * 6.28, 6.20, -0.31, m.white, noSolid);
    kit.box(0.36, 5.66, 1.60, side * 2.45, 6.18, -0.40, m.white, noSolid);
  }
  for (const wy of [5.95, 8.05]) {
    for (const wx of [-4.15, 0, 4.15]) {
      kit.box(1.45, 1.35, 0.08, wx, wy, 0.31, m.windowWarm, noSolid);
      kit.box(1.65, 0.10, 0.18, wx, wy - 0.70, 0.34, m.white, noSolid);
      kit.box(1.65, 0.12, 0.18, wx, wy + 0.72, 0.34, m.white, noSolid);
      kit.box(0.06, 1.35, 0.10, wx, wy, 0.33, m.white, noSolid);
    }
  }
  kit.box(12.70, 0.28, 1.88, 0, 9.08, -0.26, m.white, noSolid);

  // Upper Brick/Stucco Dormer Wall, Return Cheeks & Classical Pediment Crown (ly = 9.20 .. 12.35)
  kit.box(7.20, 1.68, 1.70, 0, 10.04, -0.35, m.stucco, noSolid);
  for (const side of [-1, 1]) {
    kit.box(0.56, 1.76, 1.84, side * 3.86, 10.06, -0.28, m.brick, noSolid);
    kit.box(0.14, 1.80, 1.90, side * 4.16, 10.08, -0.25, m.white, noSolid);
  }
  for (const wx of [-1.75, 0, 1.75]) {
    kit.box(1.10, 1.05, 0.08, wx, 10.05, 0.52, m.windowWarm, noSolid);
    kit.box(1.24, 0.09, 0.14, wx, 9.50, 0.54, m.white, noSolid);
    kit.box(1.24, 0.10, 0.14, wx, 10.60, 0.54, m.white, noSolid);
    kit.box(0.05, 1.05, 0.10, wx, 10.05, 0.54, m.white, noSolid);
  }
  kit.box(8.60, 0.18, 2.02, 0, 10.94, -0.19, m.white, noSolid);
  kit.gable(8.30, 1.25, 1.92, 0, 11.02, -0.24, m.white, noSolid);
  kit.gable(7.40, 1.02, 0.10, 0, 11.08, 0.72, m.brick, noSolid);
  const dormerPitch = Math.atan2(1.25, 4.15);
  for (const side of [-1, 1]) {
    kit.box(4.68, 0.12, 2.08, side * 2.075, 11.72, -0.16, m.terracotta, {
      rz: -side * dormerPitch,
      solid: false,
    });
  }

  // ---------------------------------------------------------------------------
  // 5. Double Oak Craftsman Doors with Glowing Transoms (5 elements)
  // ---------------------------------------------------------------------------
  kit.box(2.50, 2.52, 0.16, 0, 1.82, 0.22, m.white, {
    solid: true,
    collideH: 3.2,
  });
  for (const side of [-1, 1]) {
    kit.box(0.18, 2.56, 1.46, side * 1.22, 1.82, -0.47, m.white, noSolid);
    kit.box(0.96, 2.02, 0.10, side * 0.54, 1.57, 0.28, m.wood, noSolid);
    kit.box(0.96, 0.36, 0.08, side * 0.54, 2.78, 0.28, m.windowWarm, noSolid);
  }

  // ---------------------------------------------------------------------------
  // 6. Heritage Bronze Plaque Sign (2 elements)
  // ---------------------------------------------------------------------------
  kit.box(4.92, 0.94, 0.06, 0, 3.80, 2.20, m.bronze, noSolid);
  kit.sign('NORTH HALL', 'UNIVERSITY FARM • EST. 1908', 4.8, 0.85, 0, 3.8, 2.25, {
    bg: '#2A1A10',
    fg: '#FFCF5C',
    subColor: '#F5E7CE',
    border: '#B87333',
    emissive: true,
  });

  // ---------------------------------------------------------------------------
  // 7. Timber Belfry Post & Swinging 1908 Brass University Farm Bell (8 elements)
  // ---------------------------------------------------------------------------
  const bellX = 2.65;
  const bellZ = 2.25;
  const bellPivotY = 2.50;

  kit.box(0.86, 0.36, 0.44, bellX, 0.18, bellZ, m.brick, {
    solid: true,
    collideH: 2.8,
  });
  kit.box(0.15, 2.16, 0.15, bellX - 0.33, 1.44, bellZ, m.espresso, noSolid);
  kit.box(0.15, 2.16, 0.15, bellX + 0.33, 1.44, bellZ, m.espresso, noSolid);
  kit.box(1.04, 0.16, 0.24, bellX, 2.60, bellZ, m.wood, noSolid);

  const bellParts = [
    {
      dy: -0.06,
      mesh: kit.box(0.40, 0.09, 0.14, bellX, bellPivotY - 0.06, bellZ, m.darkMetal, {
        dynamic: true,
        solid: false,
      }),
    },
    {
      dy: -0.24,
      mesh: kit.cyl(0.13, 0.23, 0.28, bellX, bellPivotY - 0.24, bellZ, m.goldMetal, {
        segs: 16,
        dynamic: true,
        solid: false,
      }),
    },
    {
      dy: -0.42,
      mesh: kit.cyl(0.23, 0.29, 0.09, bellX, bellPivotY - 0.42, bellZ, m.gold, {
        segs: 16,
        dynamic: true,
        solid: false,
      }),
    },
  ];
  const clapper = kit.sphere(0.06, bellX, bellPivotY - 0.47, bellZ, m.bronze, {
    segs: 10,
    dynamic: true,
    solid: false,
  });

  // ---------------------------------------------------------------------------
  // 8. Warm Craftsman Veranda Downlight (1 element)
  // ---------------------------------------------------------------------------
  kit.light(0xffc978, 1.8, 16, 0, 2.95, 1.45);

  // ---------------------------------------------------------------------------
  // 9. Interaction & Swinging Bell Animation
  // ---------------------------------------------------------------------------
  kit.interact({
    id: 'NORTH_HALL_1908_BELL',
    lx: 0,
    lz: 4.2,
    radius: 3.8,
    holdDurationMs: 0,
    effect: 'BELL',
    label: 'Press E: Ring the 1908 University Farm Founding Bell',
    title: '🔔 NORTH HALL • EST. 1908!',
    subtitle: 'Oldest Surviving Building on the UC Davis Quad',
    toast: '🔔 Rang the 1908 University Farm heritage bell on the porch of historic North Hall!',
    tone: 'gold',
  });

  let bellPhase = 0;

  kit.animate((s) => {
    const dt = Math.min(Math.max(Number(s.dt) || 0, 0), 0.1);
    const boost = Math.min(Math.max(Number(s.activeBoost) || 0, 0), 1);
    const bellFreq = 1.8 + boost * 5.0;

    if (dt > 0) {
      bellPhase += dt * bellFreq;
    } else {
      bellPhase = s.time * bellFreq;
    }

    const bellAmp = 0.05 + boost * 0.43;
    const bellTheta = Math.sin(bellPhase) * bellAmp;
    const cosB = Math.cos(bellTheta);
    const sinB = Math.sin(bellTheta);

    for (const part of bellParts) {
      part.mesh.setPos(bellX, bellPivotY + part.dy * cosB, bellZ + part.dy * sinB);
      part.mesh.setRot(bellTheta, 0, 0);
    }

    const clapperTheta = bellTheta * 1.25 + Math.sin(bellPhase * 1.6) * 0.05 * boost;
    clapper.setPos(
      bellX,
      bellPivotY - 0.47 * Math.cos(clapperTheta),
      bellZ - 0.47 * Math.sin(clapperTheta),
    );
    clapper.setRot(clapperTheta, 0, 0);
  });
}
