import { campusChunks, loadCampus, loadBaseChunks, loadSurvey, bounds } from '../world/campus.js';

// Surveyed Arboretum bridges across Putah Creek (matches src/world/terrain.js BRIDGES).
const BRIDGES = [
  [-649.1, 1071.7, -643.9, 1091.5, 2.4], [634.5, 190.3, 636.5, 203.7, 1.7],
  [-349.7, 940.6, -336.1, 957.1, 1.7], [-230.8, 885.7, -230.4, 848.7, 5.5],
  [-236.9, 847.8, -237.8, 888.7, 1.6], [-223.8, 882.3, -223.6, 845.7, 1.6],
  [-65.4, 792.2, -73.3, 777.4, 1.7], [65.9, 709.2, 60.4, 684.4, 11.4],
  [115.8, 618.6, 102.2, 611, 1.7], [193.3, 369.7, 209.4, 376.4, 1.7],
  [326, 263.3, 329.7, 281, 1.7], [334.5, 247.5, 338.9, 267.8, 5.5],
  [416.1, 228.3, 408.3, 200.8, 2.4], [494.2, 192.8, 496.4, 204.2, 1.7],
  [659, 197, 653.1, 205.5, 1.7],
].map(([a, b, c, d, w]) => ({
  x: (a + c) / 2,
  z: (b + d) / 2,
  w,
  angle: Math.atan2(c - a, d - b),
  span: Math.max(27, Math.hypot(c - a, d - b) + 5),
}));

// Prebuild paths once. The two canvases share geometry, not view transforms.
/**
 * @param {any[]} landmarks
 * @param {any} [preloadedMerged]
 */
export async function buildingLayer(landmarks, preloadedMerged = null) {
  let merged = preloadedMerged;
  /** @type {any} */
  let survey;
  if (merged && merged.chunks) {
    survey = await loadSurvey();
  } else {
    const [campus, base, surveyData] = await Promise.all([
      loadCampus(),
      loadBaseChunks(),
      loadSurvey(),
    ]);
    merged = campusChunks(campus, base);
    survey = surveyData;
  }
  const { chunks } = merged;
  const tiles = [];
  for (const block of Object.values(chunks)) {
    const path = new Path2D();
    const labels = [];
    for (const b of block.buildings) {
      if (!b.footprint) {
        const local = new Path2D();
        local.rect(-b.w / 2, -b.d / 2, b.w, b.d);
        path.addPath(local, new DOMMatrix().translate(b.x, b.z).rotate((b.rot || 0) * 180 / Math.PI));
        continue;
      }
      for (const ring of [b.footprint, ...b.holes]) {
        path.moveTo(ring[0][0],ring[0][1]);
        for (let i = 1; i < ring.length; i++) path.lineTo(ring[i][0],ring[i][1]);
        path.closePath();
      }
      if (b.name) labels.push({ ...bounds(b), name:b.name });
    }
    tiles.push({path, labels, x:block.cx * 250, z:block.cz * 250});
  }
  const trails=new Path2D(), lawns=new Path2D(), parking=new Path2D(), quadPaths=new Path2D(), bridges=new Path2D(), structures=new Path2D();
  for (const [kind,points] of survey.paths) {
    if (kind!=='walk' && kind!=='bike') continue;
    trails.moveTo(points[0][0],points[0][1]);
    for(let i=1;i<points.length;i++) trails.lineTo(points[i][0],points[i][1]);
  }
  for (const [kind,ring] of survey.areas) {
    const target = kind === 'grass' ? lawns : kind === 'parking' ? parking : null;
    if (!target || !ring?.length) continue;
    target.moveTo(ring[0][0],ring[0][1]);
    for(let i=1;i<ring.length;i++) target.lineTo(ring[i][0],ring[i][1]);
    target.closePath();
  }
  // Main Quad Centennial Walk, Centennial Circle, and Central Park Farmers Market Pavilion Promenade
  quadPaths.moveTo(-2.7, 18.5);
  quadPaths.lineTo(28.4, 158.3);
  quadPaths.moveTo(12.60 + 7.2, 87.30);
  quadPaths.arc(12.60, 87.30, 7.2, 0, Math.PI * 2);
  quadPaths.moveTo(462.0, -358.4);
  quadPaths.lineTo(479.4, -280.4);
  for (const { x, z, w, angle, span } of BRIDGES) {
    const deck = new Path2D();
    deck.rect(-w, -span / 2, w * 2, span);
    bridges.addPath(deck, new DOMMatrix().translate(x, z).rotate((-angle * 180) / Math.PI));
  }
  for (const c of landmarks) {
    if (!c) continue;
    if (Array.isArray(c.footprint) && c.footprint.length >= 3) {
      structures.moveTo(c.footprint[0][0], c.footprint[0][1]);
      for (let i = 1; i < c.footprint.length; i++) structures.lineTo(c.footprint[i][0], c.footprint[i][1]);
      structures.closePath();
    } else if (c.kind === 'circle' && Number.isFinite(c.x) && Number.isFinite(c.z) && Number.isFinite(c.radius)) {
      structures.moveTo(c.x + c.radius, c.z);
      structures.arc(c.x, c.z, c.radius, 0, Math.PI * 2);
    } else if (Number.isFinite(c.minX) && Number.isFinite(c.maxX) && Number.isFinite(c.minZ) && Number.isFinite(c.maxZ)) {
      structures.rect(c.minX, c.minZ, c.maxX - c.minX, c.maxZ - c.minZ);
    }
  }
  return {tiles, trails, lawns, parking, quadPaths, bridges, structures};
}

export function drawBase(ctx, layer, roads, project, scale, w, h) {
  const origin = project(0, 0);
  const names = [];
  ctx.save();
  ctx.translate(origin.x, origin.y);
  ctx.scale(scale, scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if(layer) {
    ctx.fillStyle='#1b4a43';
    ctx.fill(layer.lawns);
    ctx.strokeStyle='#286357';
    ctx.lineWidth=0.9/scale;
    ctx.stroke(layer.lawns);
    ctx.fillStyle='#182635';
    ctx.fill(layer.parking);
    if(scale>.48) {
      ctx.strokeStyle='#455e67';
      ctx.lineWidth=Math.max(.85/scale,1.65);
      ctx.stroke(layer.trails);
    }
    if(scale>.35) {
      ctx.strokeStyle='#8a6f5a';
      ctx.lineWidth=Math.max(1.2/scale,2.2);
      ctx.stroke(layer.quadPaths);
    }
    ctx.fillStyle='#51677e';
    ctx.strokeStyle='#85a1bc';
    ctx.lineWidth=1.4/scale;
    ctx.fill(layer.structures);
    ctx.stroke(layer.structures);
  }
  ctx.fillStyle = '#32495c';
  ctx.strokeStyle = '#51697a';
  ctx.lineWidth = .85 / scale;
  for (const tile of layer?.tiles || []) {
    const p = project(tile.x, tile.z);
    if (p.x > w + 150*scale || p.y > h + 150*scale || p.x < -400*scale || p.y < -400*scale) continue;
    ctx.fill(tile.path, 'evenodd');
    ctx.stroke(tile.path);
    if (scale > 1) names.push(...tile.labels);
  }
  for (const road of roads) {
    const pts = road.points || (Array.isArray(road) ? road : [
      road.a || road.start || [road.x1,road.z1], road.b || road.end || [road.x2,road.z2],
    ]);
    const bike = road.type === 'bike', rail = road.type === 'rail';
    const width = Math.max(1.5 / scale, road.width || 7);
    ctx.beginPath();
    let longest = 0, label;
    for (let i = 0; i < pts.length; i++) {
      const [x,z] = Array.isArray(pts[i]) ? pts[i] : [pts[i].x,pts[i].z];
      if (!i) ctx.moveTo(x,z);
      else {
        ctx.lineTo(x,z);
        const prev = pts[i-1];
        const dx = x - (prev.x ?? prev[0]), dz = z - (prev.z ?? prev[1]);
        const len = Math.hypot(dx,dz);
        const t = Math.max(.1, Math.min(.9, ((x + (origin.x-w/2)/scale)*dx + (z + (origin.y-h/2)/scale)*dz)/(len*len || 1)));
        const pos = project(x-t*dx,z-t*dz);
        if (len > longest && pos.x>0 && pos.x<w && pos.y>0 && pos.y<h) {
          longest=len;
          label={x:x-t*dx,z:z-t*dz,name:road.name,road:true};
        }
      }
    }
    ctx.lineWidth=width+1.6/scale;
    ctx.strokeStyle='#101d2a';
    ctx.stroke();
    ctx.lineWidth=width;
    ctx.strokeStyle=bike?'#418b7f':rail?'#728394':'#61798e';
    if (rail) ctx.setLineDash([4,3]);
    ctx.stroke();
    ctx.setLineDash([]);
    if (label?.name && scale>.68 && longest*scale>105) names.push(label);
  }
  if (layer && scale > 0.35) {
    ctx.fillStyle = '#c49a6c';
    ctx.strokeStyle = '#c49a6c';
    ctx.lineWidth = Math.max(0.9 / scale, 0.5);
    ctx.fill(layer.bridges);
    ctx.stroke(layer.bridges);
  }
  ctx.restore();
  return names;
}

// Place labels in priority order and reserve the player's heading indicator.
export function mapLabels(ctx,w,h,player,full) {
  const used=[[player.x-14,player.y-15,player.x+14,player.y+15]];
  const seen = new Set();
  used.push([w-56,0,w,full?102:68]);
  if (!full) used.push([0,0,w,23],[0,h-23,w,h]);
  return (text,p,color,small=false)=>{
    if(!text || seen.has(text) || p.x<0 || p.x>w || p.y<0 || p.y>h) return;
    ctx.font=(small?'500 10px':full?'600 12px':'600 11px')+' Inter, system-ui, sans-serif';
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    const half=ctx.measureText(text).width/2+4;
    if (half*2>w-6) return;
    const x=Math.max(half+3,Math.min(w-half-3,p.x));
    for(const dy of small ? [0] : [-17,17,-33,33]) {
      const y=p.y+dy;
      if(y<10 || y>h-10 || used.some(([l,t,r,b])=>x+half>l && x-half<r && y+9>t && y-9<b)) continue;
      seen.add(text);
      used.push([x-half,y-9,x+half,y+9]);
      ctx.lineWidth=3.5;
      ctx.strokeStyle='#102031';
      ctx.strokeText(text,x,y);
      ctx.fillStyle=color;
      ctx.fillText(text,x,y);
      break;
    }
  };
}

// Cache a gutter around each view so walking and dragging usually only blit
// a bitmap. Dynamic icons, camera sweeps and labels remain in screen space.
export function baseCache() {
  const bitmap=document.createElement('canvas');
  const rawBuffer=bitmap.getContext('2d');
  if (!rawBuffer) throw new Error('Canvas 2D unavailable');
  const buffer=rawBuffer;
  /** @type {any} */
  let last;
  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {any} layer
   * @param {any[]} roads
   * @param {(x: number, z: number) => { x: number, y: number }} project
   * @param {number} scale
   * @param {number} w
   * @param {number} h
   */
  function draw(ctx, layer, roads, project, scale, w, h) {
    const dpr=ctx.getTransform().a;
    const origin=project(0,0);
    const pad=80;
    if (!last || last.w!==w || last.h!==h || last.scale!==scale || last.layer!==layer ||
        last.dpr!==dpr || last.roads!==roads || Math.abs(origin.x-last.x)>pad || Math.abs(origin.y-last.y)>pad) {
      bitmap.width=Math.ceil((w+2*pad)*dpr);
      bitmap.height=Math.ceil((h+2*pad)*dpr);
      buffer.scale(dpr,dpr);
      const padded=(x,z)=>({x:origin.x+pad+x*scale,y:origin.y+pad+z*scale});
      const labels=drawBase(buffer,layer,roads,padded,scale,w+2*pad,h+2*pad);
      last={w,h,scale,layer,roads,dpr,labels,x:origin.x,y:origin.y};
    }
    ctx.drawImage(bitmap,origin.x-last.x-pad,origin.y-last.y-pad,bitmap.width/dpr,bitmap.height/dpr);
    return last.labels;
  }
  return Object.assign(draw, {
    clear() {
      bitmap.width = 1;
      bitmap.height = 1;
      last = undefined;
    },
  });
}
