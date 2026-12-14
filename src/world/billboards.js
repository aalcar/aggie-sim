/**
 * In-World 3D Dynamic Sponsor Billboards for Aggie Simulator.
 * Renders every entry in WORLD_CONTRACT.AD_PLACEMENTS.IN_WORLD_BILLBOARDS with
 * steel truss frames, warm spotlight bars, high-DPI live CanvasTextures, and click/interact hooks.
 */
import * as THREE from 'three';
import { AD_PLACEMENTS, DavisBus } from '../../contracts/WORLD_CONTRACT.js';
import { STYLE_GUIDE } from '../../contracts/STYLE_GUIDE.js';

const P = STYLE_GUIDE.palette;

const DEFAULT_CREATIVES = {
  billboard_silo_circle: {
    title: 'SILO BOBA & U-LOCK REPAIR',
    subtitle: 'Free Brown Sugar Pearl Upgrade When You Outrun TAPS!',
    accentColor: '#FFBF00',
    badge: 'SILO CIRCLE',
  },
  billboard_g_street_arch: {
    title: 'DOWNTOWN G ST. LATE NIGHT',
    subtitle: 'Hot Chicken, Pizza & 2:00 AM Deals Across From Central Park',
    accentColor: '#FF453A',
    badge: 'G STREET ARCH',
  },
  billboard_silo_casino_wall: {
    title: 'SILO SPEAKEASY VIP LOUNGE',
    subtitle: 'Spin Crazy Deeds 777 & Tercero Cow Progressive Jackpot Live!',
    accentColor: '#32D7FF',
    badge: 'SPEAKEASY WALL',
  },
};

const BILLBOARD_LAYOUTS = {
  billboard_silo_circle: {
    rotY: Math.PI * 0.22, // Faces approaching campus traffic from MU / Shields / Silo Circle
    mount: 'twin_truss',
    doubleSidedFace: true,
    legHeight: 3.64,
    offsetX: 12.0,
    offsetZ: -14.0,
  },
  billboard_g_street_arch: {
    rotY: 0, // Spans over G Street facing approaching South/North traffic
    mount: 'cantilever_arch',
    doubleSidedFace: true,
    legHeight: 9.4,
    offsetX: -3.8,
    offsetY: 2.4,
  },
  billboard_silo_casino_wall: {
    rotY: Math.PI, // Faces the Speakeasy floor & incoming players from the north
    mount: 'wall',
    doubleSidedFace: true,
    legHeight: 0,
    offsetY: 1.55,
    offsetZ: 6.2,
  },
};

function drawBillboardCreative(ctx, w, h, data) {
  const accent = data.accentColor || '#FFBF00';
  const title = String(data.title || 'YOUR DAVIS BRAND HERE').slice(0, 48);
  const subtitle = String(data.subtitle || 'Reach every Aggie biking through Davis!').slice(0, 88);
  const badge = String(data.badge || 'DAVIS SPONSOR');

  // Deep navy-slate gradient background
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#071429');
  bg.addColorStop(0.55, '#0D2245');
  bg.addColorStop(1, '#190E29');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle geometric diagonal accent bands
  ctx.save();
  ctx.globalAlpha = 0.12;
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(w * 0.72, 0);
  ctx.lineTo(w, 0);
  ctx.lineTo(w, h);
  ctx.lineTo(w * 0.54, h);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Outer glowing border
  ctx.strokeStyle = accent;
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  // Top sponsor pill badge
  ctx.fillStyle = accent;
  ctx.fillRect(42, 36, 260, 44);
  ctx.fillStyle = '#071429';
  ctx.font = 'bold 22px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(badge.toUpperCase(), 172, 59);

  // "LIVE AD" indicator top-right
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(w - 230, 36, 188, 44);
  ctx.fillStyle = '#30D158';
  ctx.beginPath();
  ctx.arc(w - 204, 58, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 20px Inter, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LOCAL DAVIS', w - 186, 60);

  // Main headline
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 62px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, w / 2, h * 0.44, w - 96);

  // Subtitle
  ctx.fillStyle = '#E6D7B9';
  ctx.font = '500 32px Inter, sans-serif';
  ctx.fillText(subtitle, w / 2, h * 0.64, w - 108);

  // Bottom CTA bar
  ctx.fillStyle = accent;
  ctx.fillRect(36, h - 98, w - 72, 62);
  ctx.fillStyle = '#071429';
  ctx.font = 'bold 26px Inter, sans-serif';
  ctx.fillText('ADVERTISE YOUR DAVIS CLUB / BOBA SHOP HERE • CLICK TO SPONSOR', w / 2, h - 66, w - 96);
}

export function createBillboards(scene, { bus = DavisBus } = {}) {
  const root = new THREE.Group();
  root.name = 'AggieBillboards';
  scene.add(root);

  const clickableMeshes = [];
  const entries = new Map(); // id -> { spec, canvas, ctx, texture, faceMat, data, bulbs }
  /** @type {{ geometries: any[], materials: any[], textures: any[] }} three objects (shimmed as any) */
  const disposables = { geometries: [], materials: [], textures: [] };

  const trackGeo = (g) => { disposables.geometries.push(g); return g; };
  const trackMat = (m) => { disposables.materials.push(m); return m; };

  const steelMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x2d333c,
    roughness: 0.48,
    metalness: 0.72,
  }));
  const strutMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x454e59,
    roughness: 0.5,
    metalness: 0.65,
  }));
  const goldTrimMat = trackMat(new THREE.MeshStandardMaterial({
    color: P.aggieGold,
    emissive: new THREE.Color(P.aggieGold),
    emissiveIntensity: 0.35,
    roughness: 0.35,
    metalness: 0.5,
  }));
  const bulbMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xfff1c9,
    emissive: new THREE.Color(0xffca6b),
    emissiveIntensity: 1.5,
    roughness: 0.2,
  }));

  const unitBox = trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const unitCyl = trackGeo(new THREE.CylinderGeometry(0.5, 0.5, 1, 8));

  function addBox(parent, w, h, d, x, y, z, mat) {
    const m = new THREE.Mesh(unitBox, mat);
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  function addTrussLeg(parent, lx, topY, height) {
    const midY = topY - height * 0.5;
    // Main column + parallel chord
    addBox(parent, 0.32, height, 0.32, lx, midY, -0.22, steelMat);
    addBox(parent, 0.32, height, 0.32, lx, midY, 0.22, steelMat);
    // Horizontal cross-braces
    const rungs = Math.max(2, Math.floor(height / 1.4));
    for (let i = 0; i <= rungs; i++) {
      const ry = topY - (i / rungs) * height;
      addBox(parent, 0.2, 0.14, 0.56, lx, ry, 0, strutMat);
    }
    // Concrete footing pad at base
    addBox(parent, 0.85, 0.45, 0.95, lx, topY - height + 0.2, 0, strutMat);
  }

  for (const spec of AD_PLACEMENTS.IN_WORLD_BILLBOARDS) {
    if (spec.id === 'billboard_silo_circle' || spec.id === 'billboard_silo_casino_wall') continue;
    const [bw, bh] = spec.size;
    const layout = BILLBOARD_LAYOUTS[spec.id] || {
      rotY: 0,
      mount: 'twin_truss',
      doubleSidedFace: true,
      legHeight: Math.max(2, spec.worldPos.y),
    };
    const defaultData = {
      ...(DEFAULT_CREATIVES[spec.id] || {
        title: 'DAVIS CAMPUS SPONSOR',
        subtitle: 'Put your club, boba shop, or band on the map!',
        accentColor: '#FFBF00',
        badge: 'DAVIS AD',
      }),
    };

    const group = new THREE.Group();
    group.name = `Billboard_${spec.id}`;
    group.position.set(
      spec.worldPos.x + (layout.offsetX || 0),
      spec.worldPos.y + (layout.offsetY || 0),
      spec.worldPos.z + (layout.offsetZ || 0),
    );
    group.rotation.y = layout.rotY;
    root.add(group);

    // Dynamic CanvasTexture (1024x512 on High quality, 512x256 on Balanced/Low for 4x lower VRAM)
    const isHighQuality = typeof document !== 'undefined' && document.documentElement?.dataset?.quality === 'high';
    const canvas = document.createElement('canvas');
    canvas.width = isHighQuality ? 1024 : 512;
    canvas.height = isHighQuality ? 512 : 256;
    const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
    ctx.save();
    ctx.scale(canvas.width / 1024, canvas.height / 512);
    drawBillboardCreative(ctx, 1024, 512, defaultData);
    ctx.restore();

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = isHighQuality ? 4 : 2;
    texture.needsUpdate = true;
    disposables.textures.push(texture);

    const faceMat = trackMat(new THREE.MeshStandardMaterial({
      map: texture,
      emissiveMap: texture,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.72,
      roughness: 0.3,
      metalness: 0.05,
    }));

    // Sturdy steel truss backing & outer bezel frame
    const frameThick = 0.36;
    const depth = 0.48;
    addBox(group, bw + frameThick * 2, bh + frameThick * 2, depth, 0, 0, 0, steelMat);
    // Gold trim accent edge
    addBox(group, bw + 0.18, 0.1, depth + 0.08, 0, bh * 0.5 + 0.14, 0, goldTrimMat);
    addBox(group, bw + 0.18, 0.1, depth + 0.08, 0, -bh * 0.5 - 0.14, 0, goldTrimMat);

    // Clickable display face(s)
    const faceGeo = trackGeo(new THREE.PlaneGeometry(bw, bh));
    const frontFace = new THREE.Mesh(faceGeo, faceMat);
    frontFace.position.set(0, 0, depth * 0.5 + 0.03);
    frontFace.userData.billboardId = spec.id;
    group.add(frontFace);
    clickableMeshes.push(frontFace);

    if (layout.doubleSidedFace) {
      const backFace = new THREE.Mesh(faceGeo, faceMat);
      backFace.position.set(0, 0, -depth * 0.5 - 0.03);
      backFace.rotation.y = Math.PI;
      backFace.userData.billboardId = spec.id;
      group.add(backFace);
      clickableMeshes.push(backFace);
    }

    // Warm overhead spotlight bar with 3 lamps along the top
    const lightCount = 3;
    const lampSpan = bw * 0.68;
    const topBarY = bh * 0.5 + 0.32;
    addBox(group, bw + 0.4, 0.14, 0.16, 0, topBarY, 0.65, steelMat);
    for (let i = 0; i < lightCount; i++) {
      const lx = -lampSpan * 0.5 + (i / (lightCount - 1)) * lampSpan;
      // Support arm
      addBox(group, 0.1, 0.1, 0.72, lx, topBarY, 0.32, strutMat);
      // Lamp hood
      const hood = new THREE.Mesh(unitCyl, steelMat);
      hood.scale.set(0.32, 0.24, 0.32);
      hood.position.set(lx, topBarY - 0.1, 0.68);
      hood.rotation.x = 0.45;
      group.add(hood);
      // Warm emissive bulb
      const bulb = new THREE.Mesh(unitCyl, bulbMat);
      bulb.scale.set(0.24, 0.1, 0.24);
      bulb.position.set(lx, topBarY - 0.18, 0.64);
      bulb.rotation.x = 0.45;
      group.add(bulb);
    }

    // Support structure tailored to placement type
    const bottomY = -bh * 0.5 - frameThick;
    if (layout.mount === 'cantilever_arch') {
      // Single-mast cantilevered highway gantry mounted strictly on the clear west curb (lx = -6.4)
      // so zero support columns ever clip into the Crazy Deeds storefront east of G Street!
      const mastX = -(bw * 0.5 + 1.4);
      const beamLen = bw + 2.4;
      // Overhead horizontal steel truss spanning from west mast across the full billboard width
      addBox(group, beamLen, 0.42, 0.54, -0.9, bottomY - 0.2, 0, steelMat);
      addBox(group, beamLen, 0.22, 0.34, -0.9, bh * 0.5 + frameThick + 0.14, 0, strutMat);
      // Angled structural knee-brace from mast up into the cantilevered beam
      const brace = addBox(group, 3.2, 0.22, 0.26, mastX + 1.35, bottomY - 1.35, 0, strutMat);
      brace.rotation.z = 0.68;
      // Heavy twin-chord mast on the clear west curb (footing flush at y=0)
      addTrussLeg(group, mastX, bh * 0.5 + frameThick, layout.legHeight + bh * 0.5 + frameThick);
    } else if (layout.mount === 'arch') {
      const archSpanX = bw * 0.5 + 0.45;
      // Overhead steel truss beam extending to arch columns
      addBox(group, bw + 1.5, 0.42, 0.54, 0, bottomY - 0.2, 0, steelMat);
      addTrussLeg(group, -archSpanX, bottomY, layout.legHeight);
      addTrussLeg(group, archSpanX, bottomY, layout.legHeight);
    } else if (layout.mount === 'twin_truss') {
      const legOffset = bw * 0.36;
      addTrussLeg(group, -legOffset, bottomY, layout.legHeight);
      addTrussLeg(group, legOffset, bottomY, layout.legHeight);
    } else if (layout.mount === 'wall') {
      // Heavy wall-mount brackets behind frame
      addBox(group, 0.35, 0.35, 0.6, -bw * 0.35, bh * 0.3, -0.4, strutMat);
      addBox(group, 0.35, 0.35, 0.6, bw * 0.35, bh * 0.3, -0.4, strutMat);
      addBox(group, 0.35, 0.35, 0.6, -bw * 0.35, -bh * 0.3, -0.4, strutMat);
      addBox(group, 0.35, 0.35, 0.6, bw * 0.35, -bh * 0.3, -0.4, strutMat);
    }

    entries.set(spec.id, {
      spec,
      group,
      canvas,
      ctx,
      texture,
      faceMat,
      data: defaultData,
    });
  }

  function updateCustomAd(id, data = {}) {
    const entry = entries.get(id);
    if (!entry) return false;
    entry.data = {
      ...entry.data,
      ...(data.title !== undefined ? { title: data.title } : {}),
      ...(data.subtitle !== undefined ? { subtitle: data.subtitle } : {}),
      ...(data.accentColor !== undefined ? { accentColor: data.accentColor } : {}),
      ...(data.badge !== undefined ? { badge: data.badge } : {}),
    };
    entry.ctx.save();
    entry.ctx.scale(entry.canvas.width / 1024, entry.canvas.height / 512);
    drawBillboardCreative(entry.ctx, 1024, 512, entry.data);
    entry.ctx.restore();
    entry.texture.needsUpdate = true;
    return true;
  }

  function getInteractiveZones() {
    const zones = [];
    for (const [id, entry] of entries) {
      zones.push({
        id: `BILLBOARD:${id}`,
        kind: 'BILLBOARD',
        billboardId: id,
        x: entry.group.position.x,
        z: entry.group.position.z,
        radius: 9.5,
        label: 'Press E: Sponsor This Davis Billboard',
      });
    }
    return zones;
  }

  const unsubs = [];
  if (bus && typeof bus.on === 'function') {
    unsubs.push(bus.on('billboard:update', (detail) => {
      if (!detail || !detail.billboardId) return;
      updateCustomAd(detail.billboardId, {
        title: detail.title,
        subtitle: detail.subtitle,
        accentColor: detail.accentColor,
      });
    }));
  }

  let animT = 0;
  function update(dt) {
    animT += Math.min(Math.max(dt || 0, 0), 0.1);
    const pulse = 1.35 + Math.sin(animT * 2.4) * 0.2;
    bulbMat.emissiveIntensity = pulse;
    goldTrimMat.emissiveIntensity = 0.28 + Math.sin(animT * 1.8) * 0.1;
  }

  function dispose() {
    for (const off of unsubs) off();
    scene.remove(root);
    for (const g of disposables.geometries) g.dispose();
    for (const m of disposables.materials) m.dispose();
    for (const t of disposables.textures) t.dispose();
  }

  return {
    clickableMeshes,
    getInteractiveZones,
    updateCustomAd,
    update,
    dispose,
  };
}
