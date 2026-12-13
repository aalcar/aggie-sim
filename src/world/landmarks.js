import { shields } from './shields.js';
/**
 * Procedural 3D Landmarks, Parody Storefronts, Spot Rings & Sweeping Security Cameras
 * for Aggie Simulator.
 *
 * Every coordinate derives directly from WORLD_CONTRACT.js and src/crime/spots.js
 * so buildings, registers, restrooms, bike racks, hide zones, and camera cones align to the meter.
 */
import * as THREE from 'three';
import { shop, plaza } from './downtown.js';
import { STORE_PLACEMENTS } from './storefronts.js';
import { buildSacramento } from './sacramento.js';
import { SAC, STOPS, stationServices } from './rail.js';
import { station, union, batchArchitecture } from './architecture.js';
import {
  CAMPUS_LANDMARKS,
  PARODY_TARGETS,
  DavisBus,
  latLonToWorld,
} from '../../contracts/WORLD_CONTRACT.js';
import { STYLE_GUIDE } from '../../contracts/STYLE_GUIDE.js';
import {
  SPOTS,
  CAMERAS,
  HIDE_ZONES,
  cameraAngle,
} from '../crime/spots.js';

const P = STYLE_GUIDE.palette;

function safeGroundY(terrain, x, z) {
  if (terrain && typeof terrain.getGroundHeight === 'function') {
    const h = terrain.getGroundHeight(x, z);
    return Number.isFinite(h) ? h : 0;
  }
  return 0;
}

/**
 * Creates a crisp CanvasTexture and material for glowing or painted signs.
 */
function createSignCanvas(width, height, drawFn, disposables, {
  emissive = true,
  doubleSide = false,
  transparent = false,
} = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
  drawFn(ctx, width, height);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  disposables.textures.push(texture);

  const mat = emissive
    ? new THREE.MeshStandardMaterial({
        map: texture,
        emissiveMap: texture,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.75,
        roughness: 0.35,
        metalness: 0.05,
        transparent,
        side: doubleSide ? THREE.DoubleSide : THREE.FrontSide,
      })
    : new THREE.MeshStandardMaterial({
        map: texture,
        roughness: 0.65,
        metalness: 0.05,
        transparent,
        side: doubleSide ? THREE.DoubleSide : THREE.FrontSide,
      });

  disposables.materials.push(mat);

  return {
    canvas,
    ctx,
    texture,
    material: mat,
    redraw(fn) {
      ctx.clearRect(0, 0, width, height);
      fn(ctx, width, height);
      texture.needsUpdate = true;
    },
  };
}

/**
 * Builds a flat sector BufferGeometry in the XZ plane centered on +X (angle 0),
 * with +Y normals so rotation.y = -theta matches spots.js atan2(dz, dx).
 */
function buildCameraSectorGeometry(radius, halfAngle, segments = 20) {
  const positions = new Float32Array((segments + 2) * 3);
  const normals = new Float32Array((segments + 2) * 3);
  const indices = [];

  positions[0] = 0;
  positions[1] = 0;
  positions[2] = 0;
  normals[0] = 0;
  normals[1] = 1;
  normals[2] = 0;

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const a = -halfAngle + t * (halfAngle * 2);
    const idx = (i + 1) * 3;
    positions[idx] = Math.cos(a) * radius;
    positions[idx + 1] = 0;
    positions[idx + 2] = Math.sin(a) * radius;
    normals[idx] = 0;
    normals[idx + 1] = 1;
    normals[idx + 2] = 0;
    if (i < segments) {
      indices.push(0, i + 2, i + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setIndex(indices);
  return geo;
}

/**
 * Builds a dashed ring in the XZ plane for hide zones.
 */
function buildDashedRingMesh(radius, colorHex, segments, disposables, opacity = 0.55) {
  const group = new THREE.Group();
  const dashMat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  disposables.materials.push(dashMat);

  const arcStep = (Math.PI * 2) / segments;
  const dashArc = arcStep * 0.55;
  const dashGeo = new THREE.RingGeometry(radius - 0.35, radius + 0.35, 4, 1, 0, dashArc);
  dashGeo.rotateX(-Math.PI / 2);
  disposables.geometries.push(dashGeo);

  const inst = new THREE.InstancedMesh(dashGeo, dashMat, segments);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < segments; i++) {
    dummy.position.set(0, 0, 0);
    dummy.rotation.set(0, i * arcStep, 0);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  }
  inst.instanceMatrix.needsUpdate = true;
  inst.renderOrder = 2;
  group.add(inst);
  return { group, material: dashMat };
}

export function createLandmarks(scene, terrain, lighting, { bus = DavisBus } = {}) {
  const root = new THREE.Group();
  root.name = 'AggieLandmarks';
  scene.add(root);

  const colliders = [];
  const interactiveZones = [];
  /** @type {{ geometries: any[], materials: any[], textures: any[], instances?: any[] }} */ // architecture.js adds instances
  const disposables = { geometries: [], materials: [], textures: [] };
  const nightNeonMaterials = [];
  const nightWindowMaterials = [];
  const pulseRings = [];
  const cameraVisuals = [];
  const unsubs = [];

  const trackGeo = (g) => { disposables.geometries.push(g); return g; };
  const trackMat = (m) => { disposables.materials.push(m); return m; };

  function addCollider(cx, cz, width, depth, label, height = 8) {
    const halfX = width * 0.5;
    const halfZ = depth * 0.5;
    const baseY = safeGroundY(terrain, cx, cz);
    const h = Math.max(0.25, Number(height) || 8);
    colliders.push({
      minX: cx - halfX,
      maxX: cx + halfX,
      minZ: cz - halfZ,
      maxZ: cz + halfZ,
      x: cx,
      z: cz,
      halfX,
      halfZ,
      baseY,
      topY: baseY + h,
      height: h,
      kind: 'box',
      label,
    });
  }

  function addCircleCollider(cx, cz, radius, label, height = 8) {
    const baseY = safeGroundY(terrain, cx, cz);
    const h = Math.max(0.25, Number(height) || 8);
    colliders.push({
      minX: cx - radius,
      maxX: cx + radius,
      minZ: cz - radius,
      maxZ: cz + radius,
      x: cx,
      z: cz,
      radius,
      baseY,
      topY: baseY + h,
      height: h,
      kind: 'circle',
      label,
    });
  }

  function addRotatedBoxCollider(cx, cz, width, depth, rotY, label, height = 8) {
    const hw = width * 0.5;
    const hd = depth * 0.5;
    const c = Math.cos(rotY);
    const s = Math.sin(rotY);
    // Three.js rotation.y maps local (lx, lz) -> (lx*c + lz*s, -lx*s + lz*c)
    const footprint = [
      [-hw, -hd],
      [hw, -hd],
      [hw, hd],
      [-hw, hd],
    ].map(([lx, lz]) => [cx + lx * c + lz * s, cz - lx * s + lz * c]);
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (let i = 0; i < footprint.length; i++) {
      const [px, pz] = footprint[i];
      if (px < minX) minX = px;
      if (px > maxX) maxX = px;
      if (pz < minZ) minZ = pz;
      if (pz > maxZ) maxZ = pz;
    }
    const baseY = safeGroundY(terrain, cx, cz);
    const h = Math.max(0.25, Number(height) || 8);
    colliders.push({
      minX,
      maxX,
      minZ,
      maxZ,
      x: cx,
      z: cz,
      footprint,
      holes: [],
      baseY,
      topY: baseY + h,
      height: h,
      kind: 'polygon',
      label,
    });
  }

  // Shared palette materials
  const mats = {
    stucco: trackMat(new THREE.MeshStandardMaterial({ color: P.yoloStucco, roughness: 0.82 })),
    stuccoTrim: trackMat(new THREE.MeshStandardMaterial({ color: P.stuccoTrim, roughness: 0.75 })),
    navy: trackMat(new THREE.MeshStandardMaterial({ color: P.aggieNavy, roughness: 0.55 })),
    gold: trackMat(new THREE.MeshStandardMaterial({ color: P.aggieGold, roughness: 0.35, metalness: 0.35 })),
    goldMetal: trackMat(new THREE.MeshStandardMaterial({ color: P.aggieGold, roughness: 0.25, metalness: 0.78 })),
    concrete: trackMat(new THREE.MeshStandardMaterial({ color: P.deathStarConcrete, roughness: 0.9 })),
    concreteDark: trackMat(new THREE.MeshStandardMaterial({ color: P.concreteShadow, roughness: 0.92 })),
    brick: trackMat(new THREE.MeshStandardMaterial({ color: P.downtownBrick, roughness: 0.85 })),
    hotRed: trackMat(new THREE.MeshStandardMaterial({ color: P.crazyHotRed, roughness: 0.6 })),
    steel: trackMat(new THREE.MeshStandardMaterial({ color: 0x8d96a0, roughness: 0.35, metalness: 0.75 })),
    darkMetal: trackMat(new THREE.MeshStandardMaterial({ color: 0x2a2e35, roughness: 0.45, metalness: 0.6 })),
    wood: trackMat(new THREE.MeshStandardMaterial({ color: 0x7b5438, roughness: 0.88 })),
    woodLight: trackMat(new THREE.MeshStandardMaterial({ color: 0xa67c52, roughness: 0.85 })),
    hay: trackMat(new THREE.MeshStandardMaterial({ color: 0xd9b85c, roughness: 0.95 })),
    water: trackMat(new THREE.MeshStandardMaterial({ color: P.arboretumWater, roughness: 0.2, metalness: 0.1 })),
    white: trackMat(new THREE.MeshStandardMaterial({ color: 0xf6f4ee, roughness: 0.65 })),
    canopyGreen: trackMat(new THREE.MeshStandardMaterial({ color: P.arboretumCanopy, roughness: 0.8 })),
    espresso: trackMat(new THREE.MeshStandardMaterial({ color: 0x4b3123, roughness: 0.8 })),
    pubGreen: trackMat(new THREE.MeshStandardMaterial({ color: 0x1d4d3a, roughness: 0.7 })),
    terracotta: trackMat(new THREE.MeshStandardMaterial({ color: 0xb8563a, roughness: 0.78 })),
    windowWarm: trackMat(new THREE.MeshStandardMaterial({
      color: 0x3b4d63,
      emissive: new THREE.Color(0xffc778),
      emissiveIntensity: 0.25,
      roughness: 0.2,
      metalness: 0.3,
    })),
    neonGold: trackMat(new THREE.MeshStandardMaterial({
      color: P.aggieGold,
      emissive: new THREE.Color(P.aggieGold),
      emissiveIntensity: 1.1,
      roughness: 0.25,
    })),
    neonRed: trackMat(new THREE.MeshStandardMaterial({
      color: 0xff3b30,
      emissive: new THREE.Color(0xff3b30),
      emissiveIntensity: 1.15,
      roughness: 0.25,
    })),
    neonCyan: trackMat(new THREE.MeshStandardMaterial({
      color: 0x32d7ff,
      emissive: new THREE.Color(0x32d7ff),
      emissiveIntensity: 1.1,
      roughness: 0.25,
    })),
    neonMagenta: trackMat(new THREE.MeshStandardMaterial({
      color: 0xff3ea5,
      emissive: new THREE.Color(0xff3ea5),
      emissiveIntensity: 1.2,
      roughness: 0.25,
    })),
  };

  nightWindowMaterials.push(mats.windowWarm);
  nightNeonMaterials.push(mats.neonGold, mats.neonRed, mats.neonCyan, mats.neonMagenta);

  const unitBox = trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const unitCyl = trackGeo(new THREE.CylinderGeometry(0.5, 0.5, 1, 12));

  function addBox(parent, w, h, d, x, y, z, mat, castShadow = true, receiveShadow = true) {
    const m = new THREE.Mesh(unitBox, mat);
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    m.castShadow = castShadow;
    m.receiveShadow = receiveShadow;
    parent.add(m);
    return m;
  }

  function addCyl(parent, rTop, rBot, h, x, y, z, mat, segs = 12) {
    const g = (rTop === rBot && segs === 12)
      ? unitCyl
      : trackGeo(new THREE.CylinderGeometry(rTop, rBot, h, segs));
    const m = new THREE.Mesh(g, mat);
    if (g === unitCyl) {
      m.scale.set(rTop * 2, h, rTop * 2);
    }
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  // =========================================================================
  // 1. MU_SPAWN (Memorial Union, Animated Flagpole & CoHo Espresso Kiosk)
  // =========================================================================
  /** @type {any} */ // THREE.PlaneGeometry (three is shimmed as any)
  let flagGeo = null;
  /** @type {Float32Array|null} */
  let flagBasePositions = null;
  {
    const muOrigin = latLonToWorld(CAMPUS_LANDMARKS.MU_SPAWN.lat, CAMPUS_LANDMARKS.MU_SPAWN.lon);
    const muGroup = new THREE.Group();
    const gy = safeGroundY(terrain, muOrigin.x, muOrigin.z - 24);
    muGroup.position.set(muOrigin.x, gy, muOrigin.z - 24);
    root.add(muGroup);

    union(muGroup, {
      box:addBox, cyl:addCyl, mats,
      collide:(x,z,w,d,h=6)=>addCollider(muGroup.position.x+x,muGroup.position.z+z,w,d,'MU_INTERIOR',h),
      sign(parent,text,x,y,z,width) {
        const panel=createSignCanvas(512,96,(ctx,w,h)=>{
          ctx.fillStyle='#022851'; ctx.fillRect(0,0,w,h);
          ctx.fillStyle='#ffbf00'; ctx.font='bold 46px sans-serif';
          ctx.textAlign='center'; ctx.fillText(text,w/2,64,w-16);
        },disposables);
        const mesh=new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(width,width*96/512)),panel.material);
        mesh.position.set(x,y,z);
        parent.add(mesh);
      },
    });
    batchArchitecture(muGroup,disposables);
    // MU Signboard
    const muSign = createSignCanvas(512, 96, (ctx, w, h) => {
      ctx.fillStyle = '#022851';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#FFBF00';
      ctx.lineWidth = 6;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.fillStyle = '#FFBF00';
      ctx.font = 'bold 42px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('MEMORIAL UNION', w / 2, h / 2 + 2);
    }, disposables);
    nightNeonMaterials.push(muSign.material);
    const muSignMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(14, 2.6)), muSign.material);
    muSignMesh.position.set(0, 6.95, 8.21);
    muGroup.add(muSignMesh);



    // Animated Golden Flagpole offset left of spawn camera sightline (-6.5, -6)
    const fpX = muOrigin.x - 6.5;
    const fpZ = muOrigin.z - 6;
    const fpY = safeGroundY(terrain, fpX, fpZ);
    const fpGroup = new THREE.Group();
    fpGroup.position.set(fpX, fpY, fpZ);
    root.add(fpGroup);

    addCyl(fpGroup, 1.3, 1.5, 0.45, 0, 0.225, 0, mats.stuccoTrim, 10);
    addCyl(fpGroup, 0.85, 1.0, 0.45, 0, 0.65, 0, mats.navy, 10);
    addCyl(fpGroup, 0.11, 0.18, 13.5, 0, 7.4, 0, mats.goldMetal, 10);
    const finial = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.32, 10, 10)), mats.goldMetal);
    finial.position.set(0, 14.3, 0);
    fpGroup.add(finial);

    const flagSign = createSignCanvas(256, 160, (ctx, w, h) => {
      ctx.fillStyle = '#022851';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#FFBF00';
      ctx.fillRect(0, 0, w, 16);
      ctx.fillRect(0, h - 16, w, 16);
      ctx.font = 'bold 42px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('UC DAVIS', w / 2, h * 0.46);
      ctx.font = '600 22px Inter, sans-serif';
      ctx.fillStyle = '#F3EAD8';
      ctx.fillText('AGGIES', w / 2, h * 0.74);
    }, disposables, { emissive: false, doubleSide: true });

    flagGeo = trackGeo(new THREE.PlaneGeometry(3.8, 2.2, 12, 4));
    flagGeo.translate(1.9, 0, 0); // pivot on pole
    flagBasePositions = new Float32Array(flagGeo.attributes.position.array);
    const flagMesh = new THREE.Mesh(flagGeo, flagSign.material);
    flagMesh.position.set(0.12, 12.6, 0);
    fpGroup.add(flagMesh);
    addCircleCollider(fpX, fpZ, 1.45, 'MU_FLAGPOLE', 14.3);

    // CoHo Espresso Kiosk positioned cleanly north of Opus's COHO_COFFEE spot (mu.x + 10, mu.z + 4),
    // facing south (+Z) toward the glowing coffee marker without blocking its radius-4 interaction zone.
    const cohoX = muOrigin.x + 10;
    const cohoZ = muOrigin.z - 2;
    const cohoY = safeGroundY(terrain, cohoX, cohoZ);
    const cohoGroup = new THREE.Group();
    cohoGroup.position.set(cohoX, cohoY, cohoZ);
    root.add(cohoGroup);

    // Kiosk booth behind (local z = -2.2 -> world z = mu.z - 4.2, depth 2.6 -> south edge mu.z - 2.9)
    addBox(cohoGroup, 5.2, 2.9, 2.6, 0, 1.45, -2.2, mats.stucco);
    addBox(cohoGroup, 5.5, 0.25, 0.9, 0, 1.15, -0.7, mats.woodLight); // counter ledge
    // Espresso machine props
    addBox(cohoGroup, 1.1, 0.65, 0.6, -1.0, 1.6, -0.85, mats.steel);
    addBox(cohoGroup, 0.55, 0.5, 0.5, 1.1, 1.5, -0.85, mats.darkMetal);
    // Striped awning
    const awningGroup = new THREE.Group();
    awningGroup.position.set(0, 3.05, -0.8);
    awningGroup.rotation.x = 0.24;
    for (let i = 0; i < 6; i++) {
      addBox(awningGroup, 0.9, 0.14, 2.4, -2.25 + i * 0.9, 0, 0, i % 2 === 0 ? mats.navy : mats.gold);
    }
    cohoGroup.add(awningGroup);
    // Glowing CoHo Coffee sign
    const cohoSign = createSignCanvas(384, 96, (ctx, w, h) => {
      ctx.fillStyle = '#022851';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#FFBF00';
      ctx.lineWidth = 5;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.fillStyle = '#FFBF00';
      ctx.font = 'bold 40px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('CoHo Coffee', w / 2, h * 0.44);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '600 20px Inter, sans-serif';
      ctx.fillText('COLD BREW • +25% SPEED', w / 2, h * 0.78);
    }, disposables);
    nightNeonMaterials.push(cohoSign.material);
    const cohoSignMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.4, 1.1)), cohoSign.material);
    cohoSignMesh.position.set(0, 3.9, -0.95);
    cohoGroup.add(cohoSignMesh);

    addCollider(cohoX, cohoZ - 2.2, 5.2, 2.6, 'COHO_KIOSK', 3.2);
  }

  // =========================================================================
  // 2. SHIELDS_LIBRARY + 3 Steel Bike Racks with Parked Bikes
  // =========================================================================
  {
    const sh = latLonToWorld(CAMPUS_LANDMARKS.SHIELDS_LIBRARY.lat, CAMPUS_LANDMARKS.SHIELDS_LIBRARY.lon);
    const libZ = sh.z + 16;
    const libY = safeGroundY(terrain, sh.x, libZ);
    const libGroup = new THREE.Group();
    libGroup.position.set(sh.x, libY, libZ);
    root.add(libGroup);

    shields(libGroup, {
      box:addBox, cyl:addCyl, mats,
      material:options=>trackMat(new THREE.MeshStandardMaterial(options)),
      collide:(x,z,w,d)=>addCollider(sh.x+x,libZ+z,w,d,'SHIELDS_LIBRARY'),
    });
    batchArchitecture(libGroup,disposables);

    const shSign = createSignCanvas(512, 96, (ctx, w, h) => {
      ctx.fillStyle = '#022851';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#FFBF00';
      ctx.lineWidth = 6;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.fillStyle = '#F3EAD8';
      ctx.font = 'bold 40px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('SHIELDS LIBRARY', w / 2, h / 2 + 2);
    }, disposables);
    nightNeonMaterials.push(shSign.material);
    const shSignMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(8.7, .92)), shSign.material);
    shSignMesh.position.set(0, 4.36, -9.68);
    shSignMesh.rotation.y = Math.PI; // face north (-Z)
    libGroup.add(shSignMesh);


    // 3 Steel Bike Racks at SHIELDS_RACK_0/1/2: (sh.x + [-12, 0, 12], sh.z - 12)
    const bikeColors = [0xffbf00, 0xd93829, 0x2e8b57, 0x3b82f6, 0x022851, 0xf97316, 0xe11d48];
    const bikeMats = bikeColors.map((c) => trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.45 })));
    const wheelGeo = trackGeo(new THREE.TorusGeometry(0.34, 0.06, 6, 12));

    [-12, 0, 12].forEach((dx, rackIdx) => {
      const rx = sh.x + dx;
      const rz = sh.z - 12;
      const ry = safeGroundY(terrain, rx, rz);
      const rack = new THREE.Group();
      rack.position.set(rx, ry, rz);
      root.add(rack);

      // Galvanized base rails
      addBox(rack, 5.2, 0.08, 0.14, 0, 0.04, -0.5, mats.steel, false, true);
      addBox(rack, 5.2, 0.08, 0.14, 0, 0.04, 0.5, mats.steel, false, true);

      // 5 steel U-loops
      for (let i = -2; i <= 2; i++) {
        const lx = i * 1.1;
        addCyl(rack, 0.04, 0.04, 0.85, lx, 0.42, -0.45, mats.steel, 6);
        addCyl(rack, 0.04, 0.04, 0.85, lx, 0.42, 0.45, mats.steel, 6);
        addBox(rack, 0.08, 0.08, 0.94, lx, 0.85, 0, mats.steel, false, false);
      }

      // 4 colorful low-poly parked bikes per rack
      for (let b = 0; b < 4; b++) {
        const bx = -1.65 + b * 1.1;
        const bMat = bikeMats[(rackIdx * 4 + b) % bikeMats.length];
        const bike = new THREE.Group();
        bike.position.set(bx, 0, (b % 2 === 0 ? 0.15 : -0.15));
        bike.rotation.y = b % 2 === 0 ? 0.08 : Math.PI - 0.08;

        const w1 = new THREE.Mesh(wheelGeo, mats.darkMetal);
        w1.position.set(0, 0.36, -0.55);
        w1.rotation.y = Math.PI / 2;
        bike.add(w1);
        const w2 = new THREE.Mesh(wheelGeo, mats.darkMetal);
        w2.position.set(0, 0.36, 0.55);
        w2.rotation.y = Math.PI / 2;
        bike.add(w2);

        addBox(bike, 0.08, 0.1, 1.05, 0, 0.78, 0, bMat, false, false);
        addBox(bike, 0.08, 0.55, 0.08, 0, 0.65, -0.42, bMat, false, false);
        addBox(bike, 0.52, 0.07, 0.07, 0, 0.96, -0.46, mats.steel, false, false);
        addBox(bike, 0.18, 0.08, 0.28, 0, 0.92, 0.25, mats.darkMetal, false, false);
        rack.add(bike);
      }
    });
  }

  // =========================================================================
  // 3. DEATH_STAR (Social Sciences & Humanities Brutalist Concrete Maze)
  // =========================================================================
  {
    const ds = latLonToWorld(CAMPUS_LANDMARKS.DEATH_STAR.lat, CAMPUS_LANDMARKS.DEATH_STAR.lon);
    const dsY = safeGroundY(terrain, ds.x, ds.z);
    const dsGroup = new THREE.Group();
    dsGroup.position.set(ds.x, dsY, ds.z);
    root.add(dsGroup);

    // The four surveyed Social Sciences and Humanities wings come from campusChunks.
    for (const x of [-5,5]) addBox(dsGroup,.25,5,.25,x,2.5,0,mats.concrete);
    addBox(dsGroup,10.5,2.1,.3,0,5,0,mats.concreteDark);
    const dsSign = createSignCanvas(512, 96, (ctx, w, h) => {
      ctx.fillStyle = '#2A2E35';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#30D158';
      ctx.lineWidth = 5;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.fillStyle = '#F3EAD8';
      ctx.font = 'bold 24px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('SOCIAL SCIENCES AND HUMANITIES', w / 2, 31, w-24);
      ctx.fillText('THE DEATH STAR • HIDE ZONE', w / 2, 65);
    }, disposables);
    nightNeonMaterials.push(dsSign.material);
    const dsSignMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(11, 2.1)), dsSign.material);
    dsSignMesh.position.set(0, 5, .16);
    const reverseSign = dsSignMesh.clone();
    reverseSign.position.z = -.16;
    reverseSign.rotation.y = Math.PI;
    dsGroup.add(dsSignMesh, reverseSign);
  }

  // =========================================================================
  // 4. SILO_CASINO (Silo Tower, Craft Pavilion, Speakeasy & Live Jackpot Sign)
  // =========================================================================
  /** @type {any} */ // sign canvas bundle holding Three objects (three is shimmed as any)
  let jackpotSignObj = null;
  /** @type {any} */ // THREE.Mesh
  let jackpotSignMesh = null;
  let jackpotCurrentPot = 25000;
  {
    const silo = latLonToWorld(CAMPUS_LANDMARKS.SILO_CASINO.lat, CAMPUS_LANDMARKS.SILO_CASINO.lon);
    const towerX = silo.x + 18;
    const towerZ = silo.z - 16;
    const towerY = safeGroundY(terrain, towerX, towerZ);

    // Cylindrical brick/stucco Silo Tower + Craft Pavilion at (x + 18, z - 16)
    const siloGroup = new THREE.Group();
    siloGroup.position.set(towerX, towerY, towerZ);
    root.add(siloGroup);

    // 1911 University Farm Cream-Stucco Dairy Silo Tower + 1916 Pavilion Annex at (x + 18, z - 16)
    addCyl(siloGroup, 5.65, 5.8, 1.4, 0, 0.7, 0, mats.concreteDark, 16);
    addCyl(siloGroup, 5.2, 5.4, 15.8, 0, 9.2, 0, mats.stucco, 16);
    // Molded limestone/stucco cornice bands & terracotta/brick top collar
    addCyl(siloGroup, 5.62, 5.68, 0.36, 0, 1.48, 0, mats.stuccoTrim, 16);
    addCyl(siloGroup, 5.55, 5.55, 0.45, 0, 5.5, 0, mats.stuccoTrim, 16);
    addCyl(siloGroup, 5.52, 5.52, 0.45, 0, 11.5, 0, mats.stuccoTrim, 16);
    addCyl(siloGroup, 5.5, 5.42, 0.38, 0, 16.25, 0, mats.stuccoTrim, 16);
    addCyl(siloGroup, 5.58, 5.52, 0.85, 0, 16.9, 0, mats.brick, 16);

    // Standing-seam terracotta conical roof dome + louvered ventilator cupola lantern
    const siloDome = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(5.85, 4.2, 16)),
      mats.terracotta,
    );
    siloDome.position.set(0, 19.2, 0);
    siloDome.castShadow = true;
    siloGroup.add(siloDome);

    addCyl(siloGroup, 1.15, 1.24, 0.65, 0, 20.85, 0, mats.stuccoTrim, 12);
    addCyl(siloGroup, 1.08, 1.08, 0.36, 0, 20.88, 0, mats.espresso, 12);
    const siloCupolaCap = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(1.42, 0.68, 12)),
      mats.terracotta,
    );
    siloCupolaCap.position.set(0, 21.35, 0);
    siloCupolaCap.castShadow = true;
    siloGroup.add(siloCupolaCap);

    // 4 high vertical timber-framed dairy lookout windows around upper drum (y = 13.4m)
    for (let i = 0; i < 4; i++) {
      const ang = Math.PI * 0.25 + i * (Math.PI * 0.5);
      const winGrp = new THREE.Group();
      winGrp.position.set(Math.sin(ang) * 5.24, 13.4, Math.cos(ang) * 5.24);
      winGrp.rotation.y = ang;
      addBox(winGrp, 0.92, 1.65, 0.24, 0, 0, 0, mats.espresso, false, true);
      addBox(winGrp, 0.68, 1.38, 0.28, 0, 0, 0.02, mats.windowWarm, false, false);
      addBox(winGrp, 0.72, 0.08, 0.32, 0, 0, 0.03, mats.espresso, false, false);
      addBox(winGrp, 0.08, 1.42, 0.32, 0, 0, 0.03, mats.espresso, false, false);
      siloGroup.add(winGrp);
    }

    // Attached 1916 Silo Craft Pavilion wing (11.0m x 8.5m at local x = +8.5, z = +1.5)
    addBox(siloGroup, 11.24, 0.44, 8.74, 8.5, 0.22, 1.5, mats.concreteDark);
    addBox(siloGroup, 11, 5.0, 8.5, 8.5, 2.5, 1.5, mats.stucco);
    addBox(siloGroup, 11.2, 0.34, 8.7, 8.5, 4.92, 1.5, mats.espresso);
    for (const px of [3.1, 13.9]) {
      for (const pz of [-2.65, 5.65]) {
        addBox(siloGroup, 0.38, 5.05, 0.38, px, 2.52, pz, mats.stuccoTrim);
      }
    }

    // Pitched terracotta gable roof slopes (rx = ±0.42) + dark espresso eaves & fascia trim
    const pavRoofN = addBox(siloGroup, 11.8, 0.3, 5.2, 8.5, 6.2, 1.5 - 2.35, mats.terracotta);
    pavRoofN.rotation.x = -0.42;
    const pavRoofS = addBox(siloGroup, 11.8, 0.3, 5.2, 8.5, 6.2, 1.5 + 2.35, mats.terracotta);
    pavRoofS.rotation.x = 0.42;
    addBox(siloGroup, 11.95, 0.24, 0.32, 8.5, 7.28, 1.5, mats.espresso);
    addBox(siloGroup, 11.95, 0.24, 0.22, 8.5, 5.15, 1.5 - 4.55, mats.espresso);
    addBox(siloGroup, 11.95, 0.24, 0.22, 8.5, 5.15, 1.5 + 4.55, mats.espresso);

    const pavGableShape = new THREE.Shape();
    pavGableShape.moveTo(-4.25, 0);
    pavGableShape.lineTo(4.25, 0);
    pavGableShape.lineTo(0, 2.15);
    pavGableShape.closePath();
    const pavGableGeo = trackGeo(
      new THREE.ExtrudeGeometry(pavGableShape, { depth: 0.24, bevelEnabled: false }),
    );
    pavGableGeo.translate(0, 0, -0.12);
    for (const gx of [3.12, 13.88]) {
      const gableMesh = new THREE.Mesh(pavGableGeo, mats.stucco);
      gableMesh.position.set(gx, 5.0, 1.5);
      gableMesh.rotation.y = Math.PI / 2;
      gableMesh.castShadow = true;
      siloGroup.add(gableMesh);
    }

    // Multi-pane warm glowing windows with mullions on south (+Z), north (-Z), and east (+X) faces
    for (const wx of [5.4, 8.5, 11.6]) {
      for (const [wz, dir] of [[5.77, 1], [-2.77, -1]]) {
        addBox(siloGroup, 2.15, 2.35, 0.14, wx, 2.65, wz, mats.espresso, false, true);
        addBox(siloGroup, 1.9, 2.1, 0.18, wx, 2.65, wz + dir * 0.02, mats.windowWarm, false, false);
        addBox(siloGroup, 1.94, 0.08, 0.22, wx, 2.65, wz + dir * 0.03, mats.espresso, false, false);
        addBox(siloGroup, 0.08, 2.14, 0.22, wx, 2.65, wz + dir * 0.03, mats.espresso, false, false);
      }
    }
    for (const wz of [-0.5, 3.5]) {
      addBox(siloGroup, 0.14, 2.35, 2.15, 14.02, 2.65, wz, mats.espresso, false, true);
      addBox(siloGroup, 0.18, 2.1, 1.9, 14.04, 2.65, wz, mats.windowWarm, false, false);
      addBox(siloGroup, 0.22, 0.08, 1.94, 14.05, 2.65, wz, mats.espresso, false, false);
      addBox(siloGroup, 0.22, 2.14, 0.08, 14.05, 2.65, wz, mats.espresso, false, false);
    }

    // Crisp "SILO UNION • EST. 1909" canvas sign on north & south fascia
    const pavilionSign = createSignCanvas(512, 96, (ctx, w, h) => {
      ctx.fillStyle = '#2B1B12';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#FFBF00';
      ctx.lineWidth = 5;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.fillStyle = '#FFBF00';
      ctx.font = 'bold 34px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('SILO UNION • EST. 1909', w / 2, h * 0.44);
      ctx.fillStyle = '#F4EFE4';
      ctx.font = '600 17px Inter, sans-serif';
      ctx.fillText('UNIVERSITY FARM CRAFT PAVILION', w / 2, h * 0.78);
    }, disposables, { doubleSide: true });
    nightNeonMaterials.push(pavilionSign.material);
    const pavSignS = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.8, 0.88)), pavilionSign.material);
    pavSignS.position.set(8.5, 4.92, 1.5 + 4.42);
    siloGroup.add(pavSignS);
    const pavSignN = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.8, 0.88)), pavilionSign.material);
    pavSignN.position.set(8.5, 4.92, 1.5 - 4.42);
    pavSignN.rotation.y = Math.PI;
    siloGroup.add(pavSignN);

    // Exact cylindrical collider for Silo Tower (zero invisible square corners!) + tight Craft Pavilion box
    addCircleCollider(towerX, towerZ, 5.4, 'SILO_TOWER', 21.0);
    addCollider(towerX + 8.5, towerZ + 1.5, 11.0, 8.5, 'SILO_CRAFT_PAVILION', 5.7);

    // Glowing Neon "SILO SPEAKEASY • SLOTS" Archway near (-290, 360)
    const pitX = -290;
    const pitZ = 360;
    const pitY = safeGroundY(terrain, pitX, pitZ);
    const archX = silo.x;
    const archZ = silo.z - 1.5;
    const archY = safeGroundY(terrain, archX, archZ);
    const archGroup = new THREE.Group();
    archGroup.position.set(archX, archY, archZ);
    root.add(archGroup);

    // Archway pillars well clear of walking center + heritage brick/sandstone piers & marquee struts
    addBox(archGroup, 1.15, 1.6, 1.15, -5.8, 0.8, 0, mats.brick);
    addBox(archGroup, 1.15, 1.6, 1.15, 5.8, 0.8, 0, mats.brick);
    addBox(archGroup, 1.28, 0.18, 1.28, -5.8, 1.68, 0, mats.stuccoTrim);
    addBox(archGroup, 1.28, 0.18, 1.28, 5.8, 1.68, 0, mats.stuccoTrim);
    addBox(archGroup, 0.65, 5.6, 0.65, -5.8, 2.8, 0, mats.darkMetal);
    addBox(archGroup, 0.65, 5.6, 0.65, 5.8, 2.8, 0, mats.darkMetal);
    addBox(archGroup, 12.4, 0.45, 0.7, 0, 5.7, 0, mats.navy);
    for (const sx of [-4.2, -1.6, 1.6, 4.2]) {
      addBox(archGroup, 0.16, 1.1, 0.16, sx, 6.25, 0, mats.darkMetal);
    }
    for (const gx of [-5.0, 5.0]) {
      const gusset = addBox(archGroup, 0.16, 1.35, 0.24, gx, 5.2, 0, mats.darkMetal);
      gusset.rotation.z = gx < 0 ? -0.78 : 0.78;
    }
    // Neon accent strips
    addBox(archGroup, 0.16, 5.2, 0.16, -5.4, 2.7, 0.35, mats.neonMagenta, false, false);
    addBox(archGroup, 0.16, 5.2, 0.16, 5.4, 2.7, 0.35, mats.neonMagenta, false, false);
    addBox(archGroup, 11.6, 0.16, 0.16, 0, 5.4, 0.35, mats.neonGold, false, false);

    const speakeasySign = createSignCanvas(640, 128, (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, '#1B0B2E');
      grad.addColorStop(0.5, '#022851');
      grad.addColorStop(1, '#2D0A22');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#FF3EA5';
      ctx.lineWidth = 6;
      ctx.strokeRect(5, 5, w - 10, h - 10);
      ctx.fillStyle = '#FFBF00';
      ctx.font = 'bold 46px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('SILO SPEAKEASY • SLOTS', w / 2, h * 0.46);
      ctx.fillStyle = '#32D7FF';
      ctx.font = '600 22px Inter, sans-serif';
      ctx.fillText('24/7 UNDERGROUND CASINO • WALK RIGHT IN', w / 2, h * 0.8);
    }, disposables, { doubleSide: true });
    nightNeonMaterials.push(speakeasySign.material);
    const archBanner = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(11.2, 2.2)), speakeasySign.material);
    archBanner.position.set(0, 6.8, 0);
    archGroup.add(archBanner);

    // Helper to build a glowing 3D Slot Machine Cabinet
    function createSlotCabinet(variant, wx, wz, rotY = 0) {
      const cy = safeGroundY(terrain, wx, wz);
      const cab = new THREE.Group();
      cab.position.set(wx, cy, wz);
      cab.rotation.y = rotY;
      root.add(cab);

      const isCrazy = variant === 'CRAZY_HOT_777';
      const bodyMat = isCrazy ? mats.hotRed : mats.navy;
      const trimMat = isCrazy ? mats.neonGold : mats.neonCyan;

      // Base pedestal & upper cabinet
      addBox(cab, 1.35, 1.05, 1.0, 0, 0.525, 0, bodyMat);
      addBox(cab, 1.45, 0.18, 1.15, 0, 1.1, 0.1, mats.darkMetal); // button deck
      addBox(cab, 1.32, 1.35, 0.85, 0, 1.82, -0.06, bodyMat);
      // Glowing marquee topper
      addBox(cab, 1.42, 0.55, 0.9, 0, 2.75, -0.06, trimMat, false, false);
      // Chrome side rails
      addBox(cab, 0.08, 2.4, 0.1, -0.68, 1.3, 0.42, mats.goldMetal, false, false);
      addBox(cab, 0.08, 2.4, 0.1, 0.68, 1.3, 0.42, mats.goldMetal, false, false);
      // Pull lever on right side
      addCyl(cab, 0.04, 0.04, 0.9, 0.82, 1.55, 0.08, mats.steel, 6);
      const knob = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.13, 8, 8)), isCrazy ? mats.neonRed : mats.neonGold);
      knob.position.set(0.82, 2.02, 0.08);
      cab.add(knob);

      // Glowing reel screen canvas
      const screenSign = createSignCanvas(256, 256, (ctx, w, h) => {
        ctx.fillStyle = isCrazy ? '#240707' : '#061529';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = isCrazy ? '#FFBF00' : '#32D7FF';
        ctx.font = 'bold 26px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(isCrazy ? 'CRAZY HOT 777' : 'COW JACKPOT', w / 2, 34);
        // Reels
        const reels = isCrazy ? ['7', '7', '7'] : ['🐄', '🐄', '🐄'];
        for (let i = 0; i < 3; i++) {
          ctx.fillStyle = '#FFFDF5';
          ctx.fillRect(20 + i * 76, 62, 64, 118);
          ctx.strokeStyle = '#FFBF00';
          ctx.lineWidth = 4;
          ctx.strokeRect(20 + i * 76, 62, 64, 118);
          ctx.fillStyle = isCrazy ? '#D93829' : '#022851';
          ctx.font = 'bold 52px Inter, sans-serif';
          ctx.fillText(reels[i], 52 + i * 76, 140);
        }
        ctx.fillStyle = '#FFBF00';
        ctx.font = 'bold 22px Inter, sans-serif';
        ctx.fillText('PRESS E TO SPIN', w / 2, 224);
      }, disposables);
      nightNeonMaterials.push(screenSign.material);
      const screenMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.14, 1.14)), screenSign.material);
      screenMesh.position.set(0, 1.82, 0.39);
      cab.add(screenMesh);

      return cab;
    }

    // Two glowing 3D Slot Machine Cabinets in the Speakeasy pit around (-290, 360)
    // AND quick-access glowing cabinets/kiosks right at (silo.x - 4, silo.z + 4) & (silo.x + 4, silo.z + 4)
    const crazyX = silo.x - 4;
    const crazyZ = silo.z + 4;
    const cowX = silo.x + 4;
    const cowZ = silo.z + 4;

    createSlotCabinet('CRAZY_HOT_777', crazyX, crazyZ, 0.15);
    createSlotCabinet('COW_JACKPOT', cowX, cowZ, -0.15);
    // Additional underground speakeasy floor pair at pit center (-290, 360)
    createSlotCabinet('CRAZY_HOT_777', pitX - 2.2, pitZ + 3.0, Math.PI * 0.92);
    createSlotCabinet('COW_JACKPOT', pitX + 2.2, pitZ + 3.0, -Math.PI * 0.92);

    // Quick-access glowing Speakeasy Entry Kiosks at ground level (silo.x, silo.z) & (silo.x - 6, silo.z + 2)
    for (const [kx, kz, label] of [
      [silo.x, silo.z, 'SPEAKEASY ENTRY'],
      [silo.x - 6, silo.z + 2, 'QUICK SLOTS'],
    ]) {
      const ky = safeGroundY(terrain, kx, kz);
      const kiosk = new THREE.Group();
      kiosk.position.set(kx, ky, kz);
      root.add(kiosk);
      addCyl(kiosk, 0.18, 0.24, 1.5, 0, 0.75, 0, mats.darkMetal, 8);
      addBox(kiosk, 1.25, 0.75, 0.18, 0, 1.75, 0, mats.neonGold, false, false);
      const ks = createSignCanvas(256, 128, (ctx, w, h) => {
        ctx.fillStyle = '#022851';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#FFBF00';
        ctx.lineWidth = 6;
        ctx.strokeRect(4, 4, w - 8, h - 8);
        ctx.fillStyle = '#FFBF00';
        ctx.font = 'bold 26px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, w / 2, h * 0.42);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '600 18px Inter, sans-serif';
        ctx.fillText('PRESS E AT CABINETS', w / 2, h * 0.75);
      }, disposables, { doubleSide: true });
      nightNeonMaterials.push(ks.material);
      const km = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.18, 0.65)), ks.material);
      km.position.set(0, 1.75, 0.11);
      kiosk.add(km);
    }

    // Subtle sunken speakeasy carpet floor pad around (-290, 360)
    const floorPad = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(9.5, 24)),
      trackMat(new THREE.MeshStandardMaterial({
        color: 0x2a103b,
        emissive: new THREE.Color(0x1e0830),
        emissiveIntensity: 0.45,
        roughness: 0.85,
      })),
    );
    floorPad.rotation.x = -Math.PI / 2;
    floorPad.position.set(pitX, pitY + 0.05, pitZ);
    root.add(floorPad);

    // Register interactive zones for BOTH slot cabinets
    interactiveZones.push(
      {
        id: 'WORLD:SLOTS_CRAZY',
        kind: 'SLOTS',
        cabinetId: 'CRAZY_HOT_777',
        x: crazyX,
        z: crazyZ,
        radius: 5.5,
        label: 'Press E: Play Crazy Deeds Hot Cash 777',
      },
      {
        id: 'WORLD:SLOTS_COW',
        kind: 'SLOTS',
        cabinetId: 'COW_JACKPOT',
        x: cowX,
        z: cowZ,
        radius: 5.5,
        label: 'Press E: Play Tercero Cow Progressive Jackpot',
      },
    );

    // Live Glowing 3D Floating Progressive Jackpot Sign above Silo Speakeasy
    const drawJackpot = (ctx, w, h, pot) => {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#091B3A');
      grad.addColorStop(1, '#2B0825');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#FFBF00';
      ctx.lineWidth = 10;
      ctx.strokeRect(6, 6, w - 12, h - 12);
      ctx.fillStyle = '#32D7FF';
      ctx.font = 'bold 34px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('TERCERO COW PROGRESSIVE JACKPOT', w / 2, h * 0.27);
      ctx.fillStyle = '#FFBF00';
      ctx.font = 'bold 84px Inter, sans-serif';
      ctx.fillText(`$${Math.round(pot).toLocaleString()}`, w / 2, h * 0.68);
    };

    jackpotSignObj = createSignCanvas(
      768,
      224,
      (ctx, w, h) => drawJackpot(ctx, w, h, jackpotCurrentPot),
      disposables,
      { doubleSide: true },
    );
    nightNeonMaterials.push(jackpotSignObj.material);

    jackpotSignMesh = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(10.5, 3.1)),
      jackpotSignObj.material,
    );
    const jpBaseY = safeGroundY(terrain, silo.x, silo.z + 4) + 8.4;
    jackpotSignMesh.position.set(silo.x, jpBaseY, silo.z + 4);
    jackpotSignMesh.userData.baseY = jpBaseY;
    root.add(jackpotSignMesh);

    if (bus && typeof bus.on === 'function') {
      unsubs.push(bus.on('jackpot:update', (detail) => {
        const pot = Number(detail?.pot);
        if (Number.isFinite(pot) && pot >= 0) {
          jackpotCurrentPot = pot;
          jackpotSignObj.redraw((ctx, w, h) => drawJackpot(ctx, w, h, jackpotCurrentPot));
        }
      }));
    }
  }

  // =========================================================================
  // 5. TERCERO_COWS (Dairy Cattle Barn, Split-Rail Fence, Hay Bales, Trough)
  // =========================================================================
  {
    const cows = latLonToWorld(CAMPUS_LANDMARKS.TERCERO_COWS.lat, CAMPUS_LANDMARKS.TERCERO_COWS.lon);
    const barnZ = cows.z - 22;
    const barnY = safeGroundY(terrain, cows.x, barnZ);
    const barnGroup = new THREE.Group();
    barnGroup.position.set(cows.x, barnY, barnZ);
    root.add(barnGroup);

    // Classic UC Davis Red Dairy Barn
    addBox(barnGroup, 22, 6.4, 12, 0, 3.2, 0, mats.hotRed);
    // Pitched roof slopes
    const roofL = addBox(barnGroup, 23, 0.5, 7.6, 0, 8.0, -3.0, mats.brick);
    roofL.rotation.x = -0.46;
    const roofR = addBox(barnGroup, 23, 0.5, 7.6, 0, 8.0, 3.0, mats.brick);
    roofR.rotation.x = 0.46;
    // Roof cupola
    addBox(barnGroup, 2.8, 2.0, 2.8, 0, 10.2, 0, mats.white);
    const cupolaRoof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.3, 1.4, 4)), mats.brick);
    cupolaRoof.position.set(0, 11.9, 0);
    cupolaRoof.rotation.y = Math.PI / 4;
    barnGroup.add(cupolaRoof);
    // White barn doors + X trim facing +Z toward pasture
    addBox(barnGroup, 5.2, 4.4, 0.25, 0, 2.2, 6.08, mats.white);
    addBox(barnGroup, 0.22, 4.4, 0.3, 0, 2.2, 6.14, mats.hotRed);
    addBox(barnGroup, 22.3, 0.35, 0.35, 0, 6.3, 6.05, mats.white);

    const barnSign = createSignCanvas(512, 96, (ctx, w, h) => {
      ctx.fillStyle = '#022851';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#FFBF00';
      ctx.lineWidth = 6;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 38px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('UC DAVIS DAIRY BARN', w / 2, h / 2 + 2);
    }, disposables, { emissive: false });
    const barnSignMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(10, 1.85)), barnSign.material);
    barnSignMesh.position.set(0, 5.4, 6.16);
    barnGroup.add(barnSignMesh);

    addCollider(cows.x, barnZ, 22, 12, 'TERCERO_DAIRY_BARN', 10.5);

    // Split-rail wooden pasture fence with wide 10m open gates on all 4 sides
    const pastureY = safeGroundY(terrain, cows.x, cows.z);
    const fenceGroup = new THREE.Group();
    fenceGroup.position.set(cows.x, pastureY, cows.z);
    root.add(fenceGroup);

    function addFenceRun(x1, z1, x2, z2) {
      const dx = x2 - x1;
      const dz = z2 - z1;
      const len = Math.hypot(dx, dz);
      const angle = Math.atan2(dx, dz);
      const steps = Math.max(2, Math.round(len / 3.5));
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        addBox(fenceGroup, 0.22, 1.35, 0.22, x1 + dx * t, 0.675, z1 + dz * t, mats.wood);
      }
      for (const railY of [0.55, 1.08]) {
        const rail = addBox(fenceGroup, 0.14, 0.14, len, (x1 + x2) / 2, railY, (z1 + z2) / 2, mats.woodLight);
        rail.rotation.y = angle;
      }
    }

    // North & South sides with wide open center gates (x in [-5, +5] open)
    addFenceRun(-22, -14, -5, -14);
    addFenceRun(5, -14, 22, -14);
    addFenceRun(-22, 16, -5, 16);
    addFenceRun(5, 16, 22, 16);
    addCollider(cows.x - 13.5, cows.z - 14, 17, 0.3, 'TERCERO_FENCE', 1.25);
    addCollider(cows.x + 13.5, cows.z - 14, 17, 0.3, 'TERCERO_FENCE', 1.25);
    addCollider(cows.x - 13.5, cows.z + 16, 17, 0.3, 'TERCERO_FENCE', 1.25);
    addCollider(cows.x + 13.5, cows.z + 16, 17, 0.3, 'TERCERO_FENCE', 1.25);
    // West & East sides with wide open center gates (z in [-4, +6] open)
    addFenceRun(-22, -14, -22, -4);
    addFenceRun(-22, 6, -22, 16);
    addFenceRun(22, -14, 22, -4);
    addFenceRun(22, 6, 22, 16);
    addCollider(cows.x - 22, cows.z - 9, 0.3, 10, 'TERCERO_FENCE', 1.25);
    addCollider(cows.x - 22, cows.z + 11, 0.3, 10, 'TERCERO_FENCE', 1.25);
    addCollider(cows.x + 22, cows.z - 9, 0.3, 10, 'TERCERO_FENCE', 1.25);
    addCollider(cows.x + 22, cows.z + 11, 0.3, 10, 'TERCERO_FENCE', 1.25);

    // Hay bales
    const baleCoords = [
      [-15, -11, 0.2], [-13.2, -10.4, -0.15], [-14.2, -10.8, 0.1, 1.15],
      [16, -10, 0.5], [17.8, -9.2, 0.1], [15, 12, -0.4],
    ];
    for (const b of baleCoords) {
      const bale = addCyl(fenceGroup, 0.85, 0.85, 1.5, b[0], (b[3] || 0.85), b[1], mats.hay, 10);
      bale.rotation.z = Math.PI / 2;
      bale.rotation.y = b[2];
    }

    // Water trough
    addBox(fenceGroup, 4.2, 0.85, 1.5, -10, 0.425, 11, mats.steel);
    addBox(fenceGroup, 3.8, 0.15, 1.2, -10, 0.78, 11, mats.water, false, false);
    addCollider(cows.x - 10, cows.z + 11, 4.2, 1.5, 'TERCERO_TROUGH', 0.85);
  }

  // =========================================================================
  // 6. ARBORETUM_FENCE (Putah Creek Culvert Arch, Graffiti, Crates & Lantern)
  // =========================================================================
  /** @type {any} */ // THREE.PointLight
  let fenceLanternLight = null;
  /** @type {any} */ // THREE.MeshStandardMaterial
  let fenceLanternMat = null;
  {
    const f = latLonToWorld(CAMPUS_LANDMARKS.ARBORETUM_FENCE.lat, CAMPUS_LANDMARKS.ARBORETUM_FENCE.lon);
    const fy = safeGroundY(terrain, f.x, f.z);
    const fGroup = new THREE.Group();
    fGroup.position.set(f.x, fy, f.z);
    root.add(fGroup);

    // Wide concrete culvert retaining wing walls (clear 12m opening around (0, 0)!)
    addBox(fGroup, 2.2, 5.2, 9.5, -7.5, 2.6, 0, mats.concrete);
    addBox(fGroup, 2.2, 5.2, 9.5, 7.5, 2.6, 0, mats.concrete);
    // Overhead concrete culvert arch deck (clearance 4.8m high — bike right under!)
    addBox(fGroup, 17.5, 1.4, 9.8, 0, 5.5, 0, mats.concreteDark);
    addBox(fGroup, 18.2, 0.5, 10.4, 0, 6.4, 0, mats.concrete);
    // Curved arch ribs under deck
    for (const az of [-4.4, 0, 4.4]) {
      const archRing = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(6.4, 0.45, 6, 16, Math.PI)),
        mats.concrete,
      );
      archRing.position.set(0, 0.2, az);
      fGroup.add(archRing);
    }

    // Colliders only on outer wing walls (exact 2.2 x 9.5 visual size) — center (f.x, f.z) stays 100% open!
    addCollider(f.x - 7.5, f.z, 2.2, 9.5, 'ARBORETUM_CULVERT_W', 6.6);
    addCollider(f.x + 7.5, f.z, 2.2, 9.5, 'ARBORETUM_CULVERT_E', 6.6);

    // Graffiti accent panel on inner west culvert wall
    const graf = createSignCanvas(512, 256, (ctx, w, h) => {
      ctx.fillStyle = '#595D64';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#FFBF00';
      ctx.font = 'bold 54px Inter, sans-serif';
      ctx.save();
      ctx.translate(w / 2, h * 0.4);
      ctx.rotate(-0.06);
      ctx.textAlign = 'center';
      ctx.fillText('CULVERT FENCE', 0, 0);
      ctx.fillStyle = '#32D7FF';
      ctx.font = 'bold 34px Inter, sans-serif';
      ctx.fillText('CASH 4 REGISTERS $$$', 0, 56);
      ctx.restore();
      ctx.strokeStyle = '#FF3EA5';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(28, 220);
      ctx.lineTo(w - 28, 205);
      ctx.stroke();
    }, disposables);
    nightNeonMaterials.push(graf.material);
    const grafMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(6.2, 3.1)), graf.material);
    grafMesh.position.set(-6.34, 2.6, 0);
    grafMesh.rotation.y = Math.PI / 2;
    fGroup.add(grafMesh);

    // Shady fence crates tucked next to east wall (clear of center!)
    addBox(fGroup, 1.4, 1.2, 1.4, 5.2, 0.6, -1.8, mats.wood);
    addBox(fGroup, 1.2, 1.0, 1.2, 5.4, 0.5, 0.2, mats.woodLight);
    addBox(fGroup, 1.0, 0.9, 1.0, 5.3, 1.65, -1.6, mats.woodLight);
    // Warm flickering lantern sitting on the stacked crates
    fenceLanternMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0xffd27d,
      emissive: new THREE.Color(0xff9e3b),
      emissiveIntensity: 1.8,
      roughness: 0.2,
    }));
    addCyl(fGroup, 0.16, 0.2, 0.42, 5.3, 2.32, -1.6, fenceLanternMat, 8);
    fenceLanternLight = new THREE.PointLight(0xffa742, 3.2, 18, 1.6);
    fenceLanternLight.position.set(5.3, 2.6, -1.6);
    fGroup.add(fenceLanternLight);
  }

  // =========================================================================
  // 7. AMTRAK_DEPOT (Mission-Revival Station, Chop Shop & Animated Train)
  // =========================================================================
  /** @type {any} */ // THREE.Group
  let trainGroup = null;
  let trainTrackCenterX = 0;
  let trainTrackZ = 0;
  {
    const dep = latLonToWorld(CAMPUS_LANDMARKS.AMTRAK_DEPOT.lat, CAMPUS_LANDMARKS.AMTRAK_DEPOT.lon);
    const stZ = dep.z - 16;
    const stY = safeGroundY(terrain, dep.x, stZ);
    const depGroup = new THREE.Group();
    depGroup.name='Davis Station';
    depGroup.position.set(dep.x, stY, stZ);
    root.add(depGroup);

    station(depGroup,{
      box:addBox, mats, geometry:trackGeo, material:trackMat,
      collide:(x,z,w,d,h=5)=>addCollider(dep.x+x,stZ+z,w,d,'DEPOT_PIER',h),
    });
    batchArchitecture(depGroup,disposables);
    // Depot Clock
    const clockSign = createSignCanvas(160, 160, (ctx, w, h) => {
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, w / 2 - 6, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFDF5';
      ctx.fill();
      ctx.strokeStyle = '#022851';
      ctx.lineWidth = 10;
      ctx.stroke();
      ctx.strokeStyle = '#022851';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(w / 2, h / 2);
      ctx.lineTo(w / 2 + 28, h / 2 - 22);
      ctx.moveTo(w / 2, h / 2);
      ctx.lineTo(w / 2, h / 2 - 46);
      ctx.stroke();
    }, disposables, { transparent: true });
    nightNeonMaterials.push(clockSign.material);
    const clockMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(.76, .76)), clockSign.material);
    clockMesh.position.set(0, 4.37, 7.76);
    depGroup.add(clockMesh);

    const depSign = createSignCanvas(512,112,(ctx,w,h)=>{
      ctx.fillStyle='#302f31'; ctx.fillRect(0,0,w,h);
      ctx.fillStyle='#f4e4cd'; ctx.fillRect(12,12,w-24,h-24);
      ctx.fillStyle='#302f31'; ctx.font='bold 82px Georgia, serif';
      ctx.textAlign='center'; ctx.fillText('D A V I S',w/2,84);
    },disposables);
    for(const side of [-1,1]) {
      const plate=new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.7,.81)),depSign.material);
      plate.position.set(0,7.72,side*6.04);
      plate.rotation.y=side===1 ? 0 : Math.PI;
      depGroup.add(plate);
    }

    addCollider(dep.x, stZ, 25, 9, 'AMTRAK_DEPOT_STATION', 9.2);

    // Chop Shop lean-to awning right beside DEPOT_CHOP (dep.x, dep.z + 10)
    const chopX = dep.x;
    const chopZ = dep.z + 10;
    const chopY = safeGroundY(terrain, chopX, chopZ);
    const chopGroup = new THREE.Group();
    chopGroup.position.set(chopX + 6.2, chopY, chopZ);
    root.add(chopGroup);

    // Timber posts + corrugated metal lean-to roof (offset east so (dep.x, dep.z + 10) is clear!)
    addBox(chopGroup, 0.28, 3.6, 0.28, -2.2, 1.8, -3.2, mats.wood);
    addBox(chopGroup, 0.28, 3.6, 0.28, -2.2, 1.8, 3.2, mats.wood);
    addBox(chopGroup, 0.28, 2.9, 0.28, 2.2, 1.45, -3.2, mats.wood);
    addBox(chopGroup, 0.28, 2.9, 0.28, 2.2, 1.45, 3.2, mats.wood);
    const leanRoof = addBox(chopGroup, 5.4, 0.16, 7.4, 0, 3.35, 0, mats.steel);
    leanRoof.rotation.z = -0.15;
    // Workbench + spare bike wheels
    addBox(chopGroup, 1.3, 1.0, 4.2, 1.5, 0.5, 0, mats.woodLight);
    const chopSign = createSignCanvas(384, 96, (ctx, w, h) => {
      ctx.fillStyle = '#1E1A18';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#FFBF00';
      ctx.lineWidth = 6;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.fillStyle = '#FFBF00';
      ctx.font = 'bold 34px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('DEPOT CHOP SHOP', w / 2, h * 0.44);
      ctx.fillStyle = '#30D158';
      ctx.font = '600 18px Inter, sans-serif';
      ctx.fillText('BIKES BOUGHT • NO QUESTIONS', w / 2, h * 0.78);
    }, disposables, { doubleSide: true });
    nightNeonMaterials.push(chopSign.material);
    const chopSignMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.8, 1.2)), chopSign.material);
    chopSignMesh.position.set(-2.35, 3.9, 0);
    chopSignMesh.rotation.y = -Math.PI / 2;
    chopGroup.add(chopSignMesh);

    // Exact workbench (1.35 x 4.25) + 4 lean-to timber posts (zero invisible overhang past bench ends!)
    addCollider(chopX + 7.7, chopZ, 1.35, 4.25, 'DEPOT_CHOP_BENCH', 1.05);
    for (const [px, pz] of [[-2.2, -3.2], [-2.2, 3.2], [2.2, -3.2], [2.2, 3.2]]) {
      addCollider(chopX + 6.2 + px, chopZ + pz, 0.32, 0.32, 'DEPOT_CHOP_POST', 3.5);
    }

    // Railroad Tracks + Animated Capitol Corridor Commuter Train (along z = dep.z - 26)
    trainTrackCenterX = dep.x;
    trainTrackZ = dep.z - 26;
    const trY = safeGroundY(terrain, trainTrackCenterX, trainTrackZ);
    const trackGroup = new THREE.Group();
    trackGroup.position.set(trainTrackCenterX, trY, trainTrackZ);
    root.add(trackGroup);

    // Parallel steel rails (280m long)
    addBox(trackGroup, 280, 0.12, 0.16, 0, 0.08, -0.85, mats.steel, false, true);
    addBox(trackGroup, 280, 0.12, 0.16, 0, 0.08, 0.85, mats.steel, false, true);
    // Instanced wooden railroad ties (1 draw call)
    const tieGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.09, 2.5));
    const tieCount = 140;
    const ties = new THREE.InstancedMesh(tieGeo, mats.wood, tieCount);
    const td = new THREE.Object3D();
    for (let i = 0; i < tieCount; i++) {
      td.position.set(-139 + i * 2.0, 0.045, 0);
      td.updateMatrix();
      ties.setMatrixAt(i, td.matrix);
    }
    ties.instanceMatrix.needsUpdate = true;
    trackGroup.add(ties);

    // Capitol Corridor Train (blue/gold low-poly engine + 3 bi-level cars)
    trainGroup = new THREE.Group();
    trainGroup.position.set(trainTrackCenterX, trY, trainTrackZ);
    root.add(trainGroup);

    // Locomotive at front (+X)
    addBox(trainGroup, 14, 3.9, 3.1, 24, 2.35, 0, mats.navy);
    addBox(trainGroup, 14.2, 0.55, 3.18, 24, 2.1, 0, mats.gold); // Capitol Corridor gold stripe
    addBox(trainGroup, 2.2, 2.2, 2.9, 31.4, 1.9, 0, mats.navy); // nose
    addBox(trainGroup, 0.3, 0.55, 1.8, 32.55, 2.4, 0, mats.neonGold, false, false); // headlights
    addBox(trainGroup, 2.4, 1.0, 2.6, 29.8, 3.4, 0, mats.windowWarm, false, false); // cab windshield

    // 3 Bi-Level Commuter Cars trailing behind
    for (let c = 0; c < 3; c++) {
      const cx = 8 - c * 16.5;
      addBox(trainGroup, 15.2, 4.3, 3.1, cx, 2.55, 0, mats.steel);
      addBox(trainGroup, 15.3, 0.9, 3.16, cx, 3.9, 0, mats.navy);
      addBox(trainGroup, 15.3, 0.45, 3.18, cx, 2.2, 0, mats.gold);
      // Glowing upper & lower deck windows
      addBox(trainGroup, 12.8, 0.75, 3.18, cx, 3.2, 0, mats.windowWarm, false, false);
      addBox(trainGroup, 11.4, 0.75, 3.18, cx, 1.35, 0, mats.windowWarm, false, false);
      // Bogies / couplers
      addBox(trainGroup, 2.0, 0.65, 2.2, cx + 4.8, 0.38, 0, mats.darkMetal);
      addBox(trainGroup, 2.0, 0.65, 2.2, cx - 4.8, 0.38, 0, mats.darkMetal);
      addBox(trainGroup, 1.4, 1.2, 1.6, cx + 8.2, 1.6, 0, mats.darkMetal);
    }
  }

  // =========================================================================
  buildSacramento(root,{
    box:addBox,cyl:addCyl,mats,geo:trackGeo,material:trackMat,collide:addCollider,disposables,
    sign(parent,text,x,y,z,width,height,stone) {
      const panel=createSignCanvas(1024,128,(ctx,w,h)=>{
        ctx.fillStyle=stone?'#e6d5b4':'#05294b';
        ctx.fillRect(0,0,w,h);
        ctx.fillStyle=stone?'#462c21':'#fff6d4';
        ctx.font=stone?'74px Georgia,serif':'bold 84px system-ui';
        ctx.textAlign='center';
        ctx.fillText(text,w/2,92,w-32);
      },disposables,{doubleSide:true});
      const plate=new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(width,height)),panel.material);
      plate.position.set(x,y,z);
      parent.add(plate);
    },
  });
  const services=stationServices(SPOTS);
  let inSac=false;
  let nearDepot=false;
  let riding=false;
  unsubs.push(services.unload,bus.on('player:move',({x,z})=>{
    nearDepot=Math.hypot(x-STOPS[0].x,z-STOPS[0].z)<85;
    const nearby=Math.hypot(x-SAC.x,z-SAC.z)<200;
    if(nearby===inSac) return;
    inSac=nearby;
    if(inSac) services.load();
    else services.unload();
  }),bus.on('rail:motion',frame=>{
    riding=frame.active;
    if(riding) {
      trainGroup.position.set(frame.x,0,frame.z);
      trainGroup.rotation.y=frame.direction===1 ? 0 : Math.PI;
      trainGroup.visible=true;
    }
  }));

  // 8. ALL 4 PARODY_TARGETS DOWNTOWN DAVIS STOREFRONTS
  // =========================================================================
  const STORE_THEMES = {
    CRAZY_DEEDS: {
      wallMat: mats.brick,
      trimMat: mats.hotRed,
      awningA: mats.hotRed,
      awningB: mats.white,
      neonBg: '#2A0707',
      neonBorder: '#FF3B30',
      neonText: '#FFBF00',
    },
    WOODCHUCKS_PIZZA: {
      wallMat: mats.brick,
      trimMat: mats.wood,
      awningA: mats.hotRed,
      awningB: mats.canopyGreen,
      neonBg: '#261408',
      neonBorder: '#FF9F0A',
      neonText: '#FFE08A',
    },
    WUNDERPUB: {
      wallMat: mats.stucco,
      trimMat: mats.pubGreen,
      awningA: mats.pubGreen,
      awningB: mats.gold,
      neonBg: '#091E1A',
      neonBorder: '#30D158',
      neonText: '#FFBF00',
    },
    MUSHKAS_CAFE: {
      wallMat: mats.stucco,
      trimMat: mats.espresso,
      awningA: mats.espresso,
      awningB: mats.gold,
      neonBg: '#1F130B',
      neonBorder: '#FFBF00',
      neonText: '#FFF3D6',
    },
  };

  const shopGlass=trackMat(new THREE.MeshStandardMaterial({
    color:0x92c6d0,roughness:.18,transparent:true,opacity:.24,depthWrite:false,side:THREE.DoubleSide,
  }));
  plaza(root,{
    box:addBox,cyl:addCyl,mats,geo:trackGeo,collide:addCollider,disposables,
    ground:(x,z)=>safeGroundY(terrain,x,z),
    label(parent,name,x,y,z) {
      const sign=createSignCanvas(768,80,(ctx,w,h)=>{
        ctx.fillStyle='#213237';
        ctx.fillRect(0,0,w,h);
        ctx.fillStyle='#fff0c4';
        ctx.font='bold 50px Georgia, serif';
        ctx.textAlign='center';
        ctx.fillText(name,w/2,57,w-40);
      },disposables);
      const panel=new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(8,.84)),sign.material);
      panel.position.set(x,y,z);
      panel.rotation.y=Math.PI/2;
      parent.add(panel);
    },
  });

  const walkUpSign = createSignCanvas(256, 72, (ctx, w, h) => {
    ctx.fillStyle = '#1E150C';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#FFBF00';
    ctx.lineWidth = 5;
    ctx.strokeRect(3, 3, w - 6, h - 6);
    ctx.fillStyle = '#FFBF00';
    ctx.font = 'bold 24px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('WALK-UP COUNTER', w / 2, h / 2 + 1);
  }, disposables);
  nightNeonMaterials.push(walkUpSign.material);

  for (const store of Object.values(PARODY_TARGETS)) {
    const place = STORE_PLACEMENTS[/** @type {keyof typeof STORE_PLACEMENTS} */ (store.id)];
    const sy = safeGroundY(terrain, place.x, place.z);
    const theme = STORE_THEMES[store.id] || STORE_THEMES.CRAZY_DEEDS;

    const sGroup = new THREE.Group();
    sGroup.position.set(place.x, sy, place.z);
    sGroup.rotation.y = place.yaw;
    root.add(sGroup);

    sGroup.name = store.displayName;
    shop(sGroup, store.id, theme, {
      box: addBox,
      mats,
      collide: (cx, cz, w, d, label, h = 4, rotY = 0) =>
        (rotY ? addRotatedBoxCollider(cx, cz, w, d, rotY, label, h) : addCollider(cx, cz, w, d, label, h)),
      glass: shopGlass,
    });

    // Glowing 3D Cash Register on a counter right at (0.6, 0) — NO collider blocking (0, 0)!
    addBox(sGroup, 0.9, 1.05, 1.9, 0.95, 0.525, 0, mats.wood);
    addBox(sGroup, 0.55, 0.36, 0.68, 0.85, 1.23, 0, mats.darkMetal);
    addBox(sGroup, 0.45, 0.12, 0.6, 0.85, 1.12, 0, mats.neonGold, false, false); // glowing cash drawer
    addBox(sGroup, 0.18, 0.26, 0.36, 0.72, 1.5, 0, mats.neonRed, false, false); // price display

    // 3D Walk-Up Order Window Counter flush against the south front bay (local x = -1.55, z = +2.35)
    addBox(sGroup, 0.55, 0.1, 1.5, -1.58, 1.05, 2.35, mats.woodLight);
    addBox(sGroup, 0.34, 0.28, 0.1, -1.48, 0.85, 2.35 - 0.62, mats.darkMetal);
    addBox(sGroup, 0.34, 0.28, 0.1, -1.48, 0.85, 2.35 + 0.62, mats.darkMetal);
    addBox(sGroup, 0.14, 1.25, 0.1, -1.42, 1.72, 2.35 - 0.72, mats.darkMetal);
    addBox(sGroup, 0.14, 1.25, 0.1, -1.42, 1.72, 2.35 + 0.72, mats.darkMetal);
    addBox(sGroup, 0.14, 0.1, 1.54, -1.42, 2.34, 2.35, mats.darkMetal);
    addCyl(sGroup, 0.08, 0.1, 0.08, -1.62, 1.14, 2.35, mats.goldMetal, 8);
    const walkUpMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.5, 0.42)), walkUpSign.material);
    walkUpMesh.position.set(-1.52, 2.58, 2.35);
    walkUpMesh.rotation.y = -Math.PI / 2;
    sGroup.add(walkUpMesh);

    // Neon Storefront Sign (displayName + parodyAddress) facing -X toward G Street
    const storeSign = createSignCanvas(512, 128, (ctx, w, h) => {
      ctx.fillStyle = theme.neonBg;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = theme.neonBorder;
      ctx.lineWidth = 7;
      ctx.strokeRect(5, 5, w - 10, h - 10);
      ctx.fillStyle = theme.neonText;
      ctx.font = 'bold 34px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(store.displayName.toUpperCase(), w / 2, h * 0.4, w-34);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '600 22px Inter, sans-serif';
      ctx.fillText(`${store.parodyAddress} • DAVIS`, w / 2, h * 0.77);
    }, disposables);
    nightNeonMaterials.push(storeSign.material);
    const storeSignMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(6.5, 1.52)), storeSign.material);
    storeSignMesh.position.set(-1.82, 4.96, 0);
    storeSignMesh.rotation.y = -Math.PI / 2;
    sGroup.add(storeSignMesh);

    // Side-projecting neon blade sign readable from both North and South (no mirrored back text)
    const bladeGeo = trackGeo(new THREE.PlaneGeometry(1.8, 0.9));
    const bladeFront = new THREE.Mesh(bladeGeo, storeSign.material);
    bladeFront.position.set(-2.58, 5.1, -3.01);
    sGroup.add(bladeFront);
    const bladeBack = new THREE.Mesh(bladeGeo, storeSign.material);
    bladeBack.position.set(-2.58, 5.1, -3.09);
    bladeBack.rotation.y = Math.PI;
    sGroup.add(bladeBack);

    // Back Alley Restroom Door & Glowing "RESTROOM" Sign facing +X right at (x + 7, z)
    addBox(sGroup, 0.18, 2.35, 1.15, 6.24, 1.175, 0, mats.darkMetal, false, false);
    addBox(sGroup, 0.22, 0.14, 0.14, 6.29, 1.1, 0.38, mats.goldMetal, false, false); // door handle
    const restSign = createSignCanvas(256, 72, (ctx, w, h) => {
      ctx.fillStyle = '#061B26';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#32D7FF';
      ctx.lineWidth = 5;
      ctx.strokeRect(3, 3, w - 6, h - 6);
      ctx.fillStyle = '#32D7FF';
      ctx.font = 'bold 34px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('RESTROOM', w / 2, h / 2 + 2);
    }, disposables);
    nightNeonMaterials.push(restSign.material);
    const restSignMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.9, 0.55)), restSign.material);
    restSignMesh.position.set(6.28, 2.85, 0);
    restSignMesh.rotation.y = Math.PI / 2;
    sGroup.add(restSignMesh);

    batchArchitecture(sGroup,disposables);
  }

  // =========================================================================
  // 8B. CAMPUS HEIST LANDMARK PROPS (Offset cleanly beside all 4 Campus Heist spots!)
  // =========================================================================
  {
    const mu = latLonToWorld(CAMPUS_LANDMARKS.MU_SPAWN.lat, CAMPUS_LANDMARKS.MU_SPAWN.lon);
    const silo = latLonToWorld(CAMPUS_LANDMARKS.SILO_CASINO.lat, CAMPUS_LANDMARKS.SILO_CASINO.lon);

    const tapsYellowMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0xffe600,
      emissive: new THREE.Color(0x554400),
      emissiveIntensity: 0.35,
      roughness: 0.35,
      metalness: 0.15,
    }));
    const truckTealMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0x0d9488,
      roughness: 0.42,
      metalness: 0.18,
    }));
    const glassJarMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0xb8f3ff,
      emissive: new THREE.Color(0x32d7ff),
      emissiveIntensity: 0.65,
      transparent: true,
      opacity: 0.58,
      roughness: 0.12,
      metalness: 0.1,
    }));
    const billGreenMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0x30d158,
      emissive: new THREE.Color(0x1b7a34),
      emissiveIntensity: 0.45,
      roughness: 0.5,
    }));
    nightNeonMaterials.push(glassJarMat);

    // 1. MU Bookstore Textbook Cart tucked on MU south patio behind (mu.x - 13.0, mu.z - 10.6)
    const cartX = mu.x - 13.0;
    const cartZ = mu.z - 12.8;
    const cartY = safeGroundY(terrain, cartX, cartZ);
    const cartGroup = new THREE.Group();
    cartGroup.position.set(cartX, cartY, cartZ);
    root.add(cartGroup);

    // 4 caster wheels + rolling steel cart frame + 2 Aggie Navy shelves
    for (const wx of [-0.78, 0.78]) {
      for (const wz of [-0.42, 0.42]) {
        addCyl(cartGroup, 0.11, 0.11, 0.08, wx, 0.11, wz, mats.darkMetal, 8);
      }
      addCyl(cartGroup, 0.035, 0.035, 1.38, wx, 0.88, -0.45, mats.steel, 6);
      addCyl(cartGroup, 0.035, 0.035, 1.38, wx, 0.88, 0.45, mats.steel, 6);
    }
    addBox(cartGroup, 1.85, 0.08, 1.02, 0, 0.34, 0, mats.navy);
    addBox(cartGroup, 1.85, 0.08, 1.02, 0, 0.92, 0, mats.navy);
    addBox(cartGroup, 1.88, 0.1, 1.04, 0, 1.48, 0, mats.stuccoTrim);
    // Push handle bars on both ends
    addBox(cartGroup, 0.06, 0.06, 0.96, -0.96, 1.56, 0, mats.steel);
    addBox(cartGroup, 0.06, 0.06, 0.96, 0.96, 1.56, 0, mats.steel);

    // Colorful stacks of oversized Aggie Gold / Navy / Crimson / Teal textbooks
    const bookMats = [mats.gold, mats.navy, mats.hotRed, truckTealMat, mats.white];
    for (let i = 0; i < 6; i++) {
      const bx = -0.68 + i * 0.27;
      addBox(cartGroup, 0.22, 0.36 + (i % 3) * 0.06, 0.48, bx, 0.58, 0, bookMats[i % bookMats.length]);
      addBox(cartGroup, 0.22, 0.34 + ((i + 1) % 3) * 0.06, 0.48, bx, 1.15, 0, bookMats[(i + 2) % bookMats.length]);
    }
    // Stacked horizontal calculus tomes on top shelf
    addBox(cartGroup, 0.56, 0.12, 0.42, -0.42, 1.6, 0.05, mats.gold);
    addBox(cartGroup, 0.52, 0.12, 0.38, -0.4, 1.72, 0.02, mats.navy);
    addBox(cartGroup, 0.54, 0.12, 0.4, 0.38, 1.6, -0.04, mats.hotRed);
    addBox(cartGroup, 0.48, 0.12, 0.36, 0.4, 1.72, -0.02, mats.gold);

    const calcSign = createSignCanvas(384, 112, (ctx, w, h) => {
      ctx.fillStyle = '#022851';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#FFBF00';
      ctx.lineWidth = 6;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.fillStyle = '#FFBF00';
      ctx.font = 'bold 38px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('$400 CALC BOOK', w / 2, h * 0.42);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '600 20px Inter, sans-serif';
      ctx.fillText('MU BOOKSTORE • USED $399', w / 2, h * 0.78);
    }, disposables, { doubleSide: true });
    nightNeonMaterials.push(calcSign.material);
    addCyl(cartGroup, 0.03, 0.03, 0.72, 0, 1.85, -0.32, mats.steel, 6);
    const calcSignMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.9, 0.56)), calcSign.material);
    calcSignMesh.position.set(0, 2.38, -0.3);
    cartGroup.add(calcSignMesh);

    addRotatedBoxCollider(cartX, cartZ, 1.88, 1.04, 0, 'MU_BOOKSTORE_CART', 1.8);

    // 2. CoHo Espresso Tip Jar stand flush alongside CoHo Kiosk behind (mu.x + 14.2, mu.z - 1.4)
    const tipX = mu.x + 14.2;
    const tipZ = mu.z - 3.4;
    const tipY = safeGroundY(terrain, tipX, tipZ);
    const tipGroup = new THREE.Group();
    tipGroup.position.set(tipX, tipY, tipZ);
    root.add(tipGroup);

    // Outdoor espresso bar counter + slatted wood base
    addBox(tipGroup, 2.2, 1.05, 1.1, 0, 0.525, 0, mats.espresso);
    addBox(tipGroup, 2.38, 0.12, 1.25, 0, 1.09, 0.04, mats.woodLight);
    // Patio umbrella overhead
    addCyl(tipGroup, 0.055, 0.065, 2.75, 0.78, 1.4, -0.25, mats.steel, 8);
    const umbrella = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.55, 0.52, 8)), mats.navy);
    umbrella.position.set(0.78, 2.86, -0.25);
    umbrella.castShadow = true;
    tipGroup.add(umbrella);
    const umbrellaTrim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.56, 1.56, 0.09, 8, 1, true)), mats.gold);
    umbrellaTrim.position.set(0.78, 2.58, -0.25);
    tipGroup.add(umbrellaTrim);
    // Coffee cups & espresso tamper props
    addCyl(tipGroup, 0.08, 0.06, 0.2, -0.72, 1.25, 0.1, mats.white, 8);
    addCyl(tipGroup, 0.08, 0.06, 0.2, -0.5, 1.25, -0.05, mats.gold, 8);
    // Oversized glowing glass tip jar stuffed with cash bills!
    addCyl(tipGroup, 0.26, 0.26, 0.48, 0.05, 1.39, 0.22, glassJarMat, 12);
    addCyl(tipGroup, 0.22, 0.22, 0.08, 0.05, 1.64, 0.22, mats.goldMetal, 12);
    addBox(tipGroup, 0.26, 0.24, 0.18, 0.05, 1.34, 0.22, billGreenMat, false, false);
    addBox(tipGroup, 0.16, 0.28, 0.16, 0.09, 1.38, 0.22, mats.neonGold, false, false);

    const tipSign = createSignCanvas(320, 96, (ctx, w, h) => {
      ctx.fillStyle = '#2B180E';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#FFBF00';
      ctx.lineWidth = 6;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.fillStyle = '#FFBF00';
      ctx.font = 'bold 34px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('COHO TIP JAR', w / 2, h * 0.42);
      ctx.fillStyle = '#32D7FF';
      ctx.font = '600 18px Inter, sans-serif';
      ctx.fillText('ESPRESSO KARMA $$$', w / 2, h * 0.78);
    }, disposables, { doubleSide: true });
    nightNeonMaterials.push(tipSign.material);
    const tipSignMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.5, 0.45)), tipSign.material);
    tipSignMesh.position.set(0, 0.62, 0.57);
    tipGroup.add(tipSignMesh);

    addCollider(tipX, tipZ, 2.32, 1.22, 'COHO_TIP_STAND', 1.15);

    // 3. TAPS Citation Lockbox Booth backed against Transportation Services wall (facing east toward -765.6, 121)
    const tapsX = -768.2;
    const tapsZ = 121.0;
    const tapsY = safeGroundY(terrain, tapsX, tapsZ);
    const tapsGroup = new THREE.Group();
    tapsGroup.position.set(tapsX, tapsY, tapsZ);
    tapsGroup.rotation.y = Math.PI / 2;
    root.add(tapsGroup);

    // Concrete curb plinth + Navy/Neon-Yellow enforcement kiosk booth
    addBox(tapsGroup, 4.8, 0.26, 2.5, 0, 0.13, 0, mats.concreteDark);
    addBox(tapsGroup, 4.2, 3.1, 2.0, 0, 1.81, 0, mats.navy);
    addBox(tapsGroup, 4.32, 0.48, 2.12, 0, 0.62, 0, tapsYellowMat);
    addBox(tapsGroup, 4.5, 0.35, 2.35, 0, 3.45, 0, tapsYellowMat);
    // Armored citation lockbox drop chute & glowing pay-station terminal facing +Z
    addBox(tapsGroup, 1.25, 1.45, 0.32, -0.95, 1.72, 1.06, mats.steel);
    addBox(tapsGroup, 0.85, 0.16, 0.18, -0.95, 2.08, 1.24, mats.darkMetal); // ticket drop slot
    addBox(tapsGroup, 1.15, 0.92, 0.22, 0.9, 1.95, 1.05, mats.darkMetal);
    addBox(tapsGroup, 0.92, 0.54, 0.08, 0.9, 2.04, 1.16, mats.neonCyan, false, false); // glowing screen
    // Glowing amber enforcement beacon dome on roof
    addCyl(tapsGroup, 0.26, 0.32, 0.34, 0, 3.8, 0, mats.darkMetal, 10);
    const beacon = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 10, 8)), mats.neonGold);
    beacon.position.set(0, 4.02, 0);
    tapsGroup.add(beacon);

    const tapsSign = createSignCanvas(512, 112, (ctx, w, h) => {
      ctx.fillStyle = '#022851';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#FFE600';
      ctx.lineWidth = 8;
      ctx.strokeRect(5, 5, w - 10, h - 10);
      ctx.fillStyle = '#FFE600';
      ctx.font = 'bold 40px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('TAPS CITATION VAULT', w / 2, h * 0.42);
      ctx.fillStyle = '#FF3B30';
      ctx.font = 'bold 21px Inter, sans-serif';
      ctx.fillText('PARKING FINES • NO MERCY', w / 2, h * 0.78);
    }, disposables, { doubleSide: true });
    nightNeonMaterials.push(tapsSign.material);
    const tapsSignMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.2, 0.92)), tapsSign.material);
    tapsSignMesh.position.set(0, 3.05, 1.14);
    tapsGroup.add(tapsSignMesh);

    addCollider(tapsX, tapsZ, 2.2, 4.4, 'TAPS_CITATION_VAULT', 3.8);

    // 4. Silo Food Truck behind (silo.x + 28, silo.z + 18)
    const truckX = silo.x + 28;
    const truckZ = silo.z + 22.4; // 4.4m south/behind the spot so serving plaza stays wide open!
    const truckY = safeGroundY(terrain, truckX, truckZ);
    const truckGroup = new THREE.Group();
    truckGroup.position.set(truckX, truckY, truckZ);
    root.add(truckGroup);

    // 4 low-poly tires with steel hubs
    for (const wx of [-2.1, 2.1]) {
      for (const wz of [-1.18, 1.18]) {
        const wheel = addCyl(truckGroup, 0.44, 0.44, 0.26, wx, 0.44, wz, mats.darkMetal, 10);
        wheel.rotation.x = Math.PI / 2;
        const rim = addCyl(truckGroup, 0.22, 0.22, 0.29, wx, 0.44, wz, mats.steel, 8);
        rim.rotation.x = Math.PI / 2;
      }
    }
    // Main kitchen box + gold/crimson body stripe + front cab (+X)
    addBox(truckGroup, 5.2, 2.65, 2.38, -0.55, 1.78, 0, truckTealMat);
    addBox(truckGroup, 5.26, 0.42, 2.42, -0.55, 1.05, 0, mats.gold);
    addBox(truckGroup, 5.26, 0.16, 2.43, -0.55, 0.8, 0, mats.hotRed);
    // Front cab & windshield (+X)
    addBox(truckGroup, 1.55, 2.2, 2.24, 2.75, 1.56, 0, mats.white);
    addBox(truckGroup, 0.16, 0.9, 1.92, 3.52, 2.02, 0, mats.windowWarm, false, false);
    addBox(truckGroup, 0.18, 0.26, 0.42, 3.54, 0.98, -0.72, mats.neonGold, false, false);
    addBox(truckGroup, 0.18, 0.26, 0.42, 3.54, 0.98, 0.72, mats.neonGold, false, false);
    // Roof AC / exhaust hood
    addBox(truckGroup, 1.3, 0.36, 1.1, -1.2, 3.28, 0, mats.steel);
    // Glowing north (-Z) serving window + fold-down counter facing (silo.x + 28, silo.z + 18)
    addBox(truckGroup, 3.1, 1.08, 0.16, -0.6, 2.02, -1.19, mats.windowWarm, false, false);
    addBox(truckGroup, 3.25, 0.14, 0.55, -0.6, 1.44, -1.42, mats.steel);
    // Pop-up striped food truck awning over serving window
    const truckAwning = new THREE.Group();
    truckAwning.position.set(-0.6, 2.72, -1.55);
    truckAwning.rotation.x = -0.35;
    for (let i = 0; i < 6; i++) {
      addBox(truckAwning, 0.58, 0.08, 1.18, -1.45 + i * 0.58, 0, 0, i % 2 === 0 ? mats.hotRed : mats.gold);
    }
    truckGroup.add(truckAwning);

    const truckSign = createSignCanvas(512, 112, (ctx, w, h) => {
      ctx.fillStyle = '#022851';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#FFBF00';
      ctx.lineWidth = 7;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.fillStyle = '#FFBF00';
      ctx.font = 'bold 38px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText("SHAH'S / SILO TRUCK", w / 2, h * 0.42);
      ctx.fillStyle = '#32D7FF';
      ctx.font = '600 20px Inter, sans-serif';
      ctx.fillText('HALAL • TACOS • BOBA • CASH ONLY', w / 2, h * 0.78);
    }, disposables, { doubleSide: true });
    nightNeonMaterials.push(truckSign.material);
    const truckSignMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.6, 1.0)), truckSign.material);
    truckSignMesh.position.set(-0.55, 3.65, -1.16);
    truckSignMesh.rotation.y = Math.PI; // Face north (-Z) toward serving spot!
    truckGroup.add(truckSignMesh);

    // Non-solid A-frame chalkboard menu sign & stainless condiment counter beside truck (serving plaza clear)
    const aFrame = new THREE.Group();
    aFrame.position.set(-3.65, 0, -1.65);
    aFrame.rotation.y = 0.35;
    const legF = addBox(aFrame, 0.86, 1.12, 0.08, 0, 0.54, 0.2, mats.espresso, false, true);
    legF.rotation.x = -0.22;
    const legB = addBox(aFrame, 0.86, 1.12, 0.08, 0, 0.54, -0.2, mats.espresso, false, true);
    legB.rotation.x = 0.22;
    const menuSign = createSignCanvas(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#1C2229';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#C99700';
      ctx.lineWidth = 8;
      ctx.strokeRect(8, 8, w - 16, h - 16);
      ctx.fillStyle = '#FFBF00';
      ctx.font = 'bold 28px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText("SHAH'S MENU", w / 2, 52);
      ctx.fillStyle = '#F4EFE4';
      ctx.font = '600 21px Inter, sans-serif';
      ctx.fillText('CHICKEN OVER RICE', w / 2, 108);
      ctx.fillText('FALAFEL WRAP', w / 2, 150);
      ctx.fillStyle = '#32D7FF';
      ctx.fillText('WHITE SAUCE + BOBA', w / 2, 198);
    }, disposables, { emissive: false, doubleSide: true });
    const menuFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.74, 0.88)), menuSign.material);
    menuFace.position.set(0, 0.6, 0.24);
    menuFace.rotation.x = -0.22;
    aFrame.add(menuFace);
    truckGroup.add(aFrame);

    // Stainless condiment counter beside cab (-Z flank at +2.05)
    addBox(truckGroup, 1.35, 0.92, 0.62, 2.05, 0.46, -1.55, mats.steel, false, true);
    addBox(truckGroup, 1.42, 0.08, 0.68, 2.05, 0.95, -1.55, mats.darkMetal, false, true);
    addCyl(truckGroup, 0.055, 0.055, 0.24, 1.72, 1.11, -1.55, mats.hotRed, 8);
    addCyl(truckGroup, 0.055, 0.055, 0.24, 1.92, 1.11, -1.55, mats.gold, 8);
    addCyl(truckGroup, 0.055, 0.055, 0.24, 2.12, 1.11, -1.55, mats.white, 8);
    addBox(truckGroup, 0.26, 0.22, 0.2, 2.42, 1.1, -1.55, mats.steel, false, true);

    // Exact kitchen + cab bounds: visual spans x in [-3.15, +3.525] (center +0.19, width 6.68) x depth 2.42 x height 3.3
    addCollider(truckX + 0.19, truckZ, 6.68, 2.42, 'SILO_FOOD_TRUCK', 3.3);
  }

  // =========================================================================
  // 9. PULSING GROUND MARKER RINGS FOR ALL SPOTS & HIDE ZONES
  // =========================================================================
  const SPOT_COLORS = {
    REGISTER: 0xff3b30,
    BATHROOM: 0x32d7ff,
    COUNTERFEIT: 0xfbbf24,
    COW: 0xf4f1ea,
    COFFEE: 0xd97706,
    BIKE_RACK: 0x30d158,
    FENCE: 0xffbf00,
    CHOP: 0xffbf00,
    CAMPUS_HEIST: 0xf43f5e,
  };

  const RING_OUTER_RADIUS = {
    REGISTER: 1.05,
    COUNTERFEIT: 0.90,
    BATHROOM: 0.85,
    COFFEE: 1.10,
    CAMPUS_HEIST: 1.25,
    BIKE_RACK: 1.45,
    CHOP: 1.65,
    FENCE: 2.5,
  };

  for (const spot of SPOTS) {
    const colorHex = SPOT_COLORS[spot.kind] ?? 0xffbf00;
    const rOuter = RING_OUTER_RADIUS[spot.kind] ?? Math.min(spot.radius * 0.65, 2.0);
    const rInner = Math.max(0.35, rOuter - 0.22);
    const ringGeo = trackGeo(new THREE.RingGeometry(rInner, rOuter, 28));
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = trackMat(new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
    }));
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.set(spot.x, safeGroundY(terrain, spot.x, spot.z) + 0.09, spot.z);
    ring.renderOrder = 3;
    root.add(ring);
    pulseRings.push({ mesh: ring, mat: ringMat, phase: (spot.x + spot.z) * 0.05 });
  }

  // Subtle glowing translucent green dashed rings for every HIDE_ZONE
  for (const hz of HIDE_ZONES) {
    const segs = hz.radius >= 40 ? 48 : 36;
    const dashed = buildDashedRingMesh(hz.radius, 0x30d158, segs, disposables, 0.45);
    dashed.group.position.set(hz.x, safeGroundY(terrain, hz.x, hz.z) + 0.11, hz.z);
    root.add(dashed.group);
  }

  // =========================================================================
  // 10. 3D SWEEPING SECURITY CAMERA CONES FOR ALL CAMERAS
  // =========================================================================
  const coneMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0xff2d20,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const beamMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0xff3b30,
    transparent: true,
    opacity: 0.12,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));

  for (const cam of CAMERAS) {
    const cy = safeGroundY(terrain, cam.x, cam.z);
    const camRoot = new THREE.Group();
    camRoot.position.set(cam.x, cy, cam.z);
    root.add(camRoot);

    // Tall metal pole
    addCyl(camRoot, 0.1, 0.14, 4.6, 0, 2.3, 0, mats.darkMetal, 8);
    // Rotating head pivot
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 4.6, 0);
    camRoot.add(headPivot);

    // Camera box pointing along +X (matching sector angle 0)
    addBox(headPivot, 0.72, 0.34, 0.36, 0.25, 0, 0, mats.white);
    addBox(headPivot, 0.18, 0.22, 0.22, 0.65, 0, 0, mats.darkMetal); // lens
    const led = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.07, 6, 6)), mats.neonRed);
    led.position.set(0.62, 0.2, 0);
    headPivot.add(led);

    // Translucent sweeping red sector on the ground
    const sectorPivot = new THREE.Group();
    sectorPivot.position.set(0, 0.14, 0);
    camRoot.add(sectorPivot);

    const sectorGeo = trackGeo(buildCameraSectorGeometry(cam.range, cam.halfAngle, 20));
    const sectorMesh = new THREE.Mesh(sectorGeo, coneMat);
    sectorMesh.renderOrder = 4;
    sectorPivot.add(sectorMesh);

    // Thin volumetric beam from camera lens down to mid-sector
    const beamGeo = trackGeo(new THREE.ConeGeometry(cam.range * Math.sin(cam.halfAngle) * 0.45, cam.range * 0.7, 10, 1, true));
    beamGeo.translate(0, -cam.range * 0.35, 0);
    beamGeo.rotateZ(Math.PI / 2 - 0.32);
    const beamMesh = new THREE.Mesh(beamGeo, beamMat);
    beamMesh.position.set(0.6, 0, 0);
    headPivot.add(beamMesh);

    cameraVisuals.push({ cam, headPivot, sectorPivot, led });
  }

  // =========================================================================
  // LIGHTING STATE TRACKING + ANIMATION UPDATE
  // =========================================================================
  const FLAG_WAVE_DIST_SQ = 230 * 230;
  const LANDMARK_ANIM_DIST_SQ = 260 * 260;

  let lastWindowEmissive = 0.25;
  let isNightOrRobbery = false;
  let lastAppliedNeon = -1;
  let lastAppliedWindow = -1;
  let initialized = false;

  if (bus && typeof bus.on === 'function') {
    unsubs.push(bus.on('time:tick', (d) => {
      if (!d) return;
      isNightOrRobbery = Boolean(d.isRobberyWindow || d.hourFloat >= 19.5 || d.hourFloat < 6.0);
    }));
  }

  let internalTime = 0;

  /**
   * @param {number} dt
   * @param {number} [clockT]
   * @param {any} [lightingState]
   * @param {{ x?: number, z?: number } | null} [playerPos]
   */
  function update(dt, clockT, lightingState, playerPos = null) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
    internalTime += safeDt;
    const t = typeof clockT === 'number' && Number.isFinite(clockT) ? clockT : internalTime;

    const hasPlayer = Boolean(playerPos && Number.isFinite(playerPos.x) && Number.isFinite(playerPos.z));
    const px = hasPlayer ? /** @type {number} */ (playerPos?.x) : 0;
    const pz = hasPlayer ? /** @type {number} */ (playerPos?.z) : 0;
    const updateAll = !hasPlayer || !initialized;

    // 1. Update lighting-driven window & neon glow
    if (lightingState && typeof lightingState === 'object') {
      if (Number.isFinite(lightingState.windowEmissive)) {
        lastWindowEmissive = lightingState.windowEmissive;
      }
      if (typeof lightingState.isRobberyWindow === 'boolean') {
        isNightOrRobbery = lightingState.isRobberyWindow || (lightingState.streetlampIntensity ?? 0) > 0.5;
      } else if (Number.isFinite(lightingState.streetlampIntensity)) {
        isNightOrRobbery = lightingState.streetlampIntensity > 0.5;
      }
    } else if (lighting && typeof lighting.getState === 'function') {
      const ls = lighting.getState();
      if (ls && Number.isFinite(ls.windowEmissive)) lastWindowEmissive = ls.windowEmissive;
    }

    const neonBoost = isNightOrRobbery ? 1.55 : 0.78;
    if (Math.abs(neonBoost - lastAppliedNeon) >= 0.002) {
      lastAppliedNeon = neonBoost;
      for (let i = 0; i < nightNeonMaterials.length; i++) {
        nightNeonMaterials[i].emissiveIntensity = neonBoost;
      }
    }
    const windowBoost = Math.max(0.15, lastWindowEmissive);
    if (Math.abs(windowBoost - lastAppliedWindow) >= 0.002) {
      lastAppliedWindow = windowBoost;
      for (let i = 0; i < nightWindowMaterials.length; i++) {
        nightWindowMaterials[i].emissiveIntensity = windowBoost;
      }
    }

    // 2. Wave the MU Flagpole flag
    if (flagGeo && flagBasePositions && (!hasPlayer || (px * px + pz * pz) <= FLAG_WAVE_DIST_SQ)) {
      const posAttr = flagGeo.attributes.position;
      const arr = posAttr.array;
      for (let i = 0; i < arr.length; i += 3) {
        const bx = flagBasePositions[i];
        const by = flagBasePositions[i + 1];
        const factor = bx / 3.8; // 0 at pole, 1 at trailing edge
        arr[i + 2] = Math.sin(bx * 1.9 - t * 4.2 + by * 0.6) * 0.28 * factor;
      }
      posAttr.needsUpdate = true;
    }

    // 3. Gently bob the floating Silo Progressive Jackpot Sign
    if (jackpotSignMesh) {
      jackpotSignMesh.position.y = jackpotSignMesh.userData.baseY + Math.sin(t * 2.1) * 0.25;
    }

    // 4. Flicker the Arboretum Fence lantern
    if (fenceLanternLight && fenceLanternMat) {
      const flick = 0.85 + Math.sin(t * 13.0) * 0.1 + Math.sin(t * 29.0) * 0.06;
      fenceLanternLight.intensity = (isNightOrRobbery ? 4.8 : 2.2) * flick;
      fenceLanternMat.emissiveIntensity = 1.6 * flick;
    }

    // Trains wait on the platform when the player approaches.
    if (!riding) {
      const stop=STOPS[inSac?1:0];
      const offset=inSac || nearDepot ? 0 : ((t%35)/35-.5)*310;
      trainGroup.position.set(stop.x+offset,0,stop.track);
      trainGroup.rotation.y=inSac?Math.PI:0;
      trainGroup.visible=Math.abs(offset)<148;
    }

    // 6. Pulse spot marker rings
    for (let i = 0; i < pulseRings.length; i++) {
      const pr = pulseRings[i];
      if (!updateAll) {
        const dx = px - pr.mesh.position.x;
        const dz = pz - pr.mesh.position.z;
        if (dx * dx + dz * dz > LANDMARK_ANIM_DIST_SQ) continue;
      }
      const s = 0.94 + Math.sin(t * 3.2 + pr.phase) * 0.08;
      pr.mesh.scale.set(s, 1, s);
      pr.mat.opacity = 0.45 + Math.sin(t * 3.2 + pr.phase) * 0.22;
    }

    // 7. Sweep all 3D Security Camera Cones using exact spots.js cameraAngle()
    const ledVisible = Math.floor(t * 2.5) % 2 === 0;
    for (let i = 0; i < cameraVisuals.length; i++) {
      const cv = cameraVisuals[i];
      if (!updateAll) {
        const dx = px - cv.cam.x;
        const dz = pz - cv.cam.z;
        if (dx * dx + dz * dz > LANDMARK_ANIM_DIST_SQ) continue;
      }
      const ang = cameraAngle(cv.cam, t);
      // Sector geometry is centered on +X with +Z = +PI/2; Three.js rotation.y = -ang aligns exactly.
      cv.headPivot.rotation.y = -ang;
      cv.sectorPivot.rotation.y = -ang;
      cv.led.visible = ledVisible;
    }

    initialized = true;
  }

  function dispose() {
    for (const off of unsubs) off();
    scene.remove(root);
    for (const mesh of disposables.instances ?? []) mesh.dispose();
    for (const g of disposables.geometries) g.dispose();
    for (const m of disposables.materials) m.dispose();
    for (const t of disposables.textures) t.dispose();
  }

  return {
    colliders,
    interactiveZones,
    update,
    dispose,
  };
}
