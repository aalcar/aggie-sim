/**
 * Deterministic Yolo Plain terrain, Arboretum Waterway (Putah Creek),
 * dry rideable Arboretum Culvert Fence basin, footbridges, and Silo Sub-Basement Speakeasy pit.
 * Pure ES Module — uses `three` via browser importmap.
 */
import * as THREE from 'three';
import { LAKES, REDWOODS, WATERWAY } from './arboretum.js';
import { CAMPUS_LANDMARKS, latLonToWorld } from '../../contracts/WORLD_CONTRACT.js';
import { STYLE_GUIDE } from '../../contracts/STYLE_GUIDE.js';

const P = STYLE_GUIDE.palette;

// Contract-aligned world coordinates
const ARBORETUM_FENCE_POS = latLonToWorld(
  CAMPUS_LANDMARKS.ARBORETUM_FENCE.lat,
  CAMPUS_LANDMARKS.ARBORETUM_FENCE.lon,
); // ~(87, 455)
const TERCERO_POS = latLonToWorld(
  CAMPUS_LANDMARKS.TERCERO_COWS.lat,
  CAMPUS_LANDMARKS.TERCERO_COWS.lon,
); // ~(-774, 611)

const CULVERT_CENTER = { x: ARBORETUM_FENCE_POS.x, z: ARBORETUM_FENCE_POS.z };
const CULVERT_RADIUS = 24;
const CULVERT_FLOOR_Y = -1.4;

const SILO_PIT_CENTER = { x: -290, z: 360 };
const SILO_PIT_RADIUS = 14;
const SILO_PIT_FLOOR_Y = -3.4;

const WATER_SURFACE_Y = -1.6;

// OSM bridge endpoints and half widths. Extend decks onto both dry banks.
const BRIDGES = [
  [-649.1,1071.7,-643.9,1091.5,2.4], [634.5,190.3,636.5,203.7,1.7],
  [-349.7,940.6,-336.1,957.1,1.7], [-230.8,885.7,-230.4,848.7,5.5],
  [-236.9,847.8,-237.8,888.7,1.6], [-223.8,882.3,-223.6,845.7,1.6],
  [-65.4,792.2,-73.3,777.4,1.7], [65.9,709.2,60.4,684.4,11.4],
  [115.8,618.6,102.2,611,1.7], [193.3,369.7,209.4,376.4,1.7],
  [326,263.3,329.7,281,1.7], [334.5,247.5,338.9,267.8,5.5],
  [416.1,228.3,408.3,200.8,2.4], [494.2,192.8,496.4,204.2,1.7],
  [659,197,653.1,205.5,1.7],
].map(([a,b,c,d,w]) => ({
  x:(a+c)/2, z:(b+d)/2, w, angle:Math.atan2(c-a,d-b),
  span:Math.max(27, Math.hypot(c-a,d-b)+5),
}));

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// Index nearby shoreline features so a normal height query in town is O(1).
const cellKey = (x,z) => Math.floor(x/64)*65536+Math.floor(z/64);
const shores = new Map();
function indexShore(points, closed) {
  const xs = points.map(p=>p[0]), zs = points.map(p=>p[1]);
  for (let x=Math.min(...xs)-32; x<=Math.max(...xs)+96; x+=64) {
    for (let z=Math.min(...zs)-32; z<=Math.max(...zs)+96; z+=64) {
      const key=cellKey(x,z);
      if (!shores.has(key)) shores.set(key,[]);
      shores.get(key).push({points,closed});
    }
  }
}
for (let i=1;i<WATERWAY.length;i++) indexShore(WATERWAY.slice(i-1,i+1),false);
for (const lake of LAKES) indexShore(lake,true);

// Signed metres from the water's edge. Creek and lake beds form one surface.
function shoreDistance(x,z) {
  const nearby=shores.get(cellKey(x,z));
  if (!nearby) return Infinity;
  let distance=Infinity;
  for (const {points,closed} of nearby) {
    let nearest=Infinity, inside=false;
    for (let i=closed?0:1,j=closed?points.length-1:0;i<points.length;j=i++) {
      const [u,v]=points[j], [a,b]=points[i];
      const dx=a-u, dz=b-v;
      const t=Math.max(0,Math.min(1,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz)));
      nearest=Math.min(nearest,(x-u-t*dx)**2+(z-v-t*dz)**2);
      if ((v>z)!==(b>z) && x<u+dx*(z-v)/dz) inside=!inside;
    }
    // Tighter banks under the eastern paths and Mrak Hall Drive.
    const width=5-2.6*Math.max(smoothstep(295,330,x),1-smoothstep(20,45,Math.abs(x-64)));
    const margin=closed ? (inside?-1:1)*Math.sqrt(nearest) : Math.sqrt(nearest)-width;
    distance=Math.min(distance,margin);
  }
  return distance;
}

// Local low knolls in the western gardens. Leave city blocks and roads level.
const KNOLLS = [
  [-1060,1385,68,57,3.7], [-1220,1286,57,38,2.8], [-917,1177,57,41,2.3],
  [-680,1220,65,48,3.1], [-545,1135,57,37,1.9],
];
function relief(x,z) {
  if (x>-470 || z<1090) return 0;
  let y=0;
  for (const [u,v,w,h,rise] of KNOLLS) {
    const f=Math.max(0,1-((x-u)/w)**2-((z-v)/h)**2);
    y+=rise*f*f;
  }
  return y;
}

/** Compute Silo Sub-Basement Speakeasy pit height with smooth NE ramp */
function getSiloPitHeight(x, z) {
  const dx = x - SILO_PIT_CENTER.x;
  const dz = z - SILO_PIT_CENTER.z;
  const r = Math.hypot(dx, dz);
  if (r >= 21) return 0;

  // Direction toward north-east (+X, -Z) gets a gentle extended ramp out to 20.5m
  const neDot = r > 0.001 ? ((dx * Math.SQRT1_2 - dz * Math.SQRT1_2) / r) : 0;
  const rampBias = smoothstep(0.15, 0.85, neDot);
  const outerRadius = SILO_PIT_RADIUS + rampBias * 6.5; // 14m around pit, 20.5m along NE ramp
  const innerRadius = 7.2;

  if (r <= innerRadius) return SILO_PIT_FLOOR_Y;
  if (r >= outerRadius) return 0;

  const t = smoothstep(innerRadius, outerRadius, r);
  return SILO_PIT_FLOOR_Y * (1 - t);
}

/** Terrain bed height (used for visual ground mesh so water flows visibly under bridges) */
function getBedHeight(x, z, shore=shoreDistance(x,z)) {
  let y = shore < 4 ? 2 * WATER_SURFACE_Y * (1-smoothstep(-4,4,shore)) : relief(x,z);

  // Arboretum Culvert Fence dry concrete basin around (87, 455)
  const rc = Math.hypot(x - CULVERT_CENTER.x, z - CULVERT_CENTER.z);
  if (rc < CULVERT_RADIUS) {
    // Dry flat basin (-1.4m) in center with smooth rideable entry ramps out to 24m
    const basinCore = 1 - smoothstep(13.5, CULVERT_RADIUS, rc);
    const culvertProfileY = CULVERT_FLOOR_Y * basinCore;
    // Blend from creek bed cleanly into the dry culvert floor
    const overrideWeight = 1 - smoothstep(15.5, CULVERT_RADIUS, rc);
    y = y * (1 - overrideWeight) + culvertProfileY * overrideWeight;
    // Keep inner culvert basin dry (never dip below -1.4m inside radius 16)
    if (rc < 16 && y < CULVERT_FLOOR_Y) {
      y = CULVERT_FLOOR_Y;
    }
  }

  // Silo Sub-Basement Speakeasy sunken concrete court
  const pitY = getSiloPitHeight(x, z);
  if (pitY < 0 && pitY < y) {
    y = pitY;
  }

  return y;
}

/** Check if (x, z) lies on one of the Arboretum footbridge decks */
function getBridgeFactor(x, z) {
  for (let i = 0; i < BRIDGES.length; i++) {
    const b = BRIDGES[i];
    const dx=x-b.x, dz=z-b.z;
    if (Math.abs(dx)>30 || Math.abs(dz)>30) continue;
    const across=Math.abs(dx*Math.cos(b.angle)-dz*Math.sin(b.angle));
    const along=Math.abs(dx*Math.sin(b.angle)+dz*Math.cos(b.angle));
    if (across<b.w+0.7 && along<b.span/2+1) {
      return (1-smoothstep(b.w,b.w+0.7,across))*(1-smoothstep(b.span/2,b.span/2+1,along));
    }
  }
  return 0;
}

/** Rideable / walkable ground height everywhere in the Davis corridor */
export function getGroundHeight(x, z) {
  const bridge = getBridgeFactor(x, z);
  if (bridge >= 0.999) return 0;
  const bedY = getBedHeight(x, z);
  return bridge > 0 ? bedY * (1 - bridge) : bedY;
}

/** Returns true when (x, z) is in the submerged Arboretum Waterway */
export function isWater(x, z) {
  return shoreDistance(x,z)<0 && getGroundHeight(x,z)<WATER_SURFACE_Y;
}

/** Simple deterministic 2D value noise for subtle Yolo turf variation */
function hash2(ix, iz) {
  const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothNoise(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

/** Build the high-resolution vertex-colored Yolo plain terrain mesh */
function buildGroundMesh() {
  // A single continuous mesh replaces the overlapping outskirts plane that
  // used to cover everything below -0.12 m, including the lake and silo pit.
  const positions=[], colors=[], indices=[], water=[];
  const vertices=new Map();
  const cTurf = new THREE.Color(P.yoloTurf);
  const cQuadLush = new THREE.Color(0x5b8a42);
  const cRiparian = new THREE.Color(P.arboretumCanopy);
  const cBankDirt = new THREE.Color(0x8a7958);
  const cCreekBed = new THREE.Color(0x28434a);
  const cCulvert = new THREE.Color(P.deathStarConcrete);
  const cCulvertDark = new THREE.Color(P.concreteShadow);
  const cTerceroDirt = new THREE.Color(0xc2a86b);
  const cDowntownPad = new THREE.Color(0x7c8084);
  const cTmp = new THREE.Color();

  function vertex(wx,wz) {
    const key=wx*65536+wz;
    if (vertices.has(key)) return vertices.get(key);
    const shore=shoreDistance(wx,wz);
    const wy=getBedHeight(wx,wz,shore);
    const index=positions.length/3;
    vertices.set(key,index);
    positions.push(wx,wy,wz);

    // Base Yolo plain turf with organic variation
    const n = smoothNoise(wx * 0.015, wz * 0.015);
    cTmp.copy(cTurf).offsetHSL(0, (n - 0.5) * 0.06, (n - 0.5) * 0.06);

    // Lusher UC Davis Quad lawn between MU (0, 0) and Shields (0, 244)
    const quadDist = Math.hypot(wx * 0.85, (wz - 110) * 0.65);
    if (quadDist < 170) {
      cTmp.lerp(cQuadLush, (1 - smoothstep(40, 170, quadDist)) * 0.55);
    }

    // Golden Yolo dirt & pasture near Tercero Dairy Cows
    const tercDist = Math.hypot(wx - TERCERO_POS.x, wz - TERCERO_POS.z);
    if (tercDist < 220) {
      const tw = (1 - smoothstep(55, 220, tercDist)) * (0.65 + 0.25 * n);
      cTmp.lerp(cTerceroDirt, tw);
    }

    // Subtle urban concrete tone under Downtown Davis G Street corridor
    if (wx > 520 && wz < 120 && wz > -480) {
      const ux = smoothstep(520, 720, wx);
      const uz = smoothstep(120, -40, wz);
      cTmp.lerp(cDowntownPad, ux * uz * 0.55);
    }

    // Arboretum riparian zone & creek bed shading
    if (shore<22) {
      cTmp.lerp(cRiparian,(1-smoothstep(3,22,shore))*0.55);
      cTmp.lerp(cBankDirt,(1-smoothstep(0,4,shore))*0.88);
      cTmp.lerp(cCreekBed,1-smoothstep(-3,0,shore));
    }

    // Arboretum Culvert Fence dry concrete basin
    const rc = Math.hypot(wx - CULVERT_CENTER.x, wz - CULVERT_CENTER.z);
    if (rc < CULVERT_RADIUS + 2) {
      const cw = 1 - smoothstep(14, CULVERT_RADIUS + 2, rc);
      cTmp.lerp(rc < 13 ? cCulvert : cCulvertDark, cw * 0.92);
    }

    // Silo Sub-Basement Speakeasy concrete court
    const rp = Math.hypot(wx - SILO_PIT_CENTER.x, wz - SILO_PIT_CENTER.z);
    if (rp < 22) {
      const pw = 1 - smoothstep(9, 22, rp);
      cTmp.lerp(rp < 9 ? cCulvertDark : cCulvert, pw * 0.94);
    }

    colors.push(cTmp.r,cTmp.g,cTmp.b);
    return index;
  }

  function patch(x,z,u,v) {
    const a=vertex(x,z), b=vertex(x,v), c=vertex(u,v), d=vertex(u,z);
    indices.push(a,b,d,b,c,d);
  }
  for (let x=-1536;x<1536;x+=64) {
    for (let z=-768;z<1600;z+=64) {
      const wet=shores.has(cellKey(x,z));
      const pit=Math.abs(x+32-SILO_PIT_CENTER.x)<56 && Math.abs(z+32-SILO_PIT_CENTER.z)<56;
      for (let u=x;u<x+64;u+=16) {
        for (let v=z;v<z+64;v+=16) {
          // Refine slopes only. Half the tile diagonal plus the bank width
          // is under 16 m, so transitions always meet on level ground.
          const garden=u>=-1312 && u< -464 && v>=1088 && v<1472;
          const basin=Math.hypot(u+8-CULVERT_CENTER.x,v+8-CULVERT_CENTER.z)<36;
          const bank=wet && shoreDistance(u+8,v+8)<16;
          const step=pit || basin || bank ? 2 : garden ? 4 : 16;
          for (let a=u;a<u+16;a+=step) {
            for (let b=v;b<v+16;b+=step) patch(a,b,a+step,b+step);
          }
        }
      }
      if (wet) water.push([x,z]);
    }
  }
  // The four farm strips meet the detailed terrain only at its edges.
  patch(-12000,-2850,-1536,4650);
  patch(1536,-2850,4000,4650);
  patch(-1536,-2850,1536,-768);
  patch(-1536,1600,1536,4650);

  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.02,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'YoloPlainTerrain';
  mesh.receiveShadow = true;
  return {mesh,water};
}

// Restrict the reflective layer to tiles along the channel. The sloping
// terrain clips the shoreline naturally, including both open lake basins.
function buildWaterMesh(tiles) {
  const positions=[], colors=[];
  for (const [x,z] of tiles) {
    for (let i=x;i<x+64;i+=8) {
      for (let j=z;j<z+64;j+=8) {
        if (shoreDistance(i+4,j+4)>7) continue;
        for (const [u,v] of [[0,0],[0,8],[8,0],[0,8],[8,8],[8,0]]) {
          positions.push(i+u,WATER_SURFACE_Y,j+v);
          const depth=smoothstep(-8,2,shoreDistance(i+u,j+v));
          const color=new THREE.Color(0x146381).lerp(new THREE.Color(0x53bfc0),depth);
          colors.push(color.r,color.g,color.b);
        }
      }
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    emissive: new THREE.Color(0x0b2530),
    emissiveIntensity: 0.25,
    roughness: 0.2,
    metalness: 0.22,
    transparent: true,
    opacity: 0.86,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'ArboretumWaterway';
  mesh.receiveShadow = true;
  return mesh;
}

/** Helper: append a colored axis-aligned box into flat merge arrays */
function pushBox(out, cx, cy, cz, sx, sy, sz, color) {
  const hx = sx * 0.5;
  const hy = sy * 0.5;
  const hz = sz * 0.5;
  const base = out.pos.length / 3;

  // 6 faces * 4 verts
  const faces = [
    // +Y
    { n: [0, 1, 0], v: [[-hx, hy, -hz], [-hx, hy, hz], [hx, hy, hz], [hx, hy, -hz]] },
    // -Y
    { n: [0, -1, 0], v: [[-hx, -hy, hz], [-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz]] },
    // +X
    { n: [1, 0, 0], v: [[hx, -hy, hz], [hx, -hy, -hz], [hx, hy, -hz], [hx, hy, hz]] },
    // -X
    { n: [-1, 0, 0], v: [[-hx, -hy, -hz], [-hx, -hy, hz], [-hx, hy, hz], [-hx, hy, -hz]] },
    // +Z
    { n: [0, 0, 1], v: [[-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz]] },
    // -Z
    { n: [0, 0, -1], v: [[hx, -hy, -hz], [-hx, -hy, -hz], [-hx, hy, -hz], [hx, hy, -hz]] },
  ];

  let vOffset = base;
  for (let f = 0; f < faces.length; f++) {
    const face = faces[f];
    for (let k = 0; k < 4; k++) {
      const v = face.v[k];
      out.pos.push(cx + v[0], cy + v[1], cz + v[2]);
      out.norm.push(face.n[0], face.n[1], face.n[2]);
      out.col.push(color.r, color.g, color.b);
    }
    out.idx.push(vOffset, vOffset + 1, vOffset + 2, vOffset, vOffset + 2, vOffset + 3);
    vOffset += 4;
  }
}

/** Build merged Arboretum footbridges + concrete culvert apron + Silo pit floor trim (1 draw call) */
function buildStructuresMesh() {
  /** @type {{pos:number[],norm:number[],col:number[],idx:number[]}} */
  const out = { pos: [], norm: [], col: [], idx: [] };

  const cWoodDeck = new THREE.Color(0x9b7653);
  const cWoodRail = new THREE.Color(0x6e4e35);
  const cConcrete = new THREE.Color(P.deathStarConcrete);
  const cConcreteDark = new THREE.Color(P.concreteShadow);
  const cGoldTrim = new THREE.Color(P.aggieGold);

  // Bridge deck, rails and piers share the same local axes as collision.
  for (const {x,z,w,span,angle} of BRIDGES) {
    const start=out.pos.length;
    pushBox(out,0,-0.2,0,2*w,0.4,span,w>4?cConcrete:cWoodDeck);
    for (const side of [-1,1]) {
      const edge=side*(w-0.1);
      pushBox(out,edge,1.08,0,0.14,0.12,span,cWoodRail);
      pushBox(out,edge,0.54,0,0.09,0.09,span,cWoodRail);
      const posts=Math.ceil(span/4);
      for (let i=0;i<=posts;i++) {
        pushBox(out,edge,0.54,(i/posts-0.5)*span,0.17,1.08,0.17,cWoodRail);
      }
      for (const v of [-5,5]) pushBox(out,edge*0.8,-1.8,v,0.6,3.2,0.6,cConcreteDark);
    }
    const c=Math.cos(angle), s=Math.sin(angle);
    for (let i=start;i<out.pos.length;i+=3) {
      const u=out.pos[i], v=out.pos[i+2], nx=out.norm[i], nz=out.norm[i+2];
      out.pos[i]=x+c*u+s*v;
      out.pos[i+2]=z-s*u+c*v;
      out.norm[i]=c*nx+s*nz;
      out.norm[i+2]=-s*nx+c*nz;
    }
  }

  // 2. Arboretum Culvert concrete basin floor pad & drainage headwall accents at ARBORETUM_FENCE
  pushBox(out, CULVERT_CENTER.x, CULVERT_FLOOR_Y - 0.14, CULVERT_CENTER.z, 22, 0.28, 22, cConcrete);
  // Decorative concrete culvert wing walls on the west & east sides (leaving N/S rideable ramps open)
  pushBox(out, CULVERT_CENTER.x - 11.5, CULVERT_FLOOR_Y + 0.75, CULVERT_CENTER.z, 1.2, 1.5, 16, cConcreteDark);
  pushBox(out, CULVERT_CENTER.x + 11.5, CULVERT_FLOOR_Y + 0.75, CULVERT_CENTER.z, 1.2, 1.5, 16, cConcreteDark);

  // 3. Silo Sub-Basement Speakeasy sunken concrete court floor & rim curb at (-290, 360)
  pushBox(out, SILO_PIT_CENTER.x, SILO_PIT_FLOOR_Y - 0.12, SILO_PIT_CENTER.z, 14.5, 0.24, 14.5, cConcreteDark);
  // Subtle Aggie Gold neon trim strip around sunken floor perimeter
  pushBox(out, SILO_PIT_CENTER.x, SILO_PIT_FLOOR_Y + 0.04, SILO_PIT_CENTER.z - 7.1, 14.2, 0.08, 0.18, cGoldTrim);
  pushBox(out, SILO_PIT_CENTER.x, SILO_PIT_FLOOR_Y + 0.04, SILO_PIT_CENTER.z + 7.1, 14.2, 0.08, 0.18, cGoldTrim);
  pushBox(out, SILO_PIT_CENTER.x - 7.1, SILO_PIT_FLOOR_Y + 0.04, SILO_PIT_CENTER.z, 0.18, 0.08, 14.2, cGoldTrim);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(out.pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(out.norm, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(out.col, 3));
  geo.setIndex(out.idx);

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.85,
    metalness: 0.05,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'TerrainBridgesAndCulverts';
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function buildRedwoods() {
  const grove=new THREE.Group();
  grove.name='T. Elliot Weier Redwood Grove';
  const trunks=new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18,1,1,9),
    new THREE.MeshStandardMaterial({color:0x824e37}),REDWOODS.length);
  const crowns=new THREE.InstancedMesh(new THREE.ConeGeometry(1,1,9),
    new THREE.MeshStandardMaterial(),REDWOODS.length*5);
  const tree=new THREE.Object3D();
  REDWOODS.forEach(([x,z],i)=>{
    const height=25+hash2(x,z)*19;
    const y=getBedHeight(x,z);
    tree.position.set(x,y+height*0.42-0.2,z);
    tree.scale.set(height/46,height*0.84,height/46);
    tree.updateMatrix();
    trunks.setMatrixAt(i,tree.matrix);
    for (let j=0;j<5;j++) {
      const r=(4.5-j*0.52)*(0.8+0.35*hash2(i,j));
      tree.position.set(x,y+height*(0.39+0.115*j),z);
      tree.scale.set(r,height*0.30,r);
      tree.rotation.y=i+j;
      tree.updateMatrix();
      crowns.setMatrixAt(i*5+j,tree.matrix);
      crowns.setColorAt(i*5+j,new THREE.Color(0x194936).offsetHSL(0,0,j*0.027+hash2(x,j)*0.035));
    }
  });
  trunks.castShadow=crowns.castShadow=true;
  grove.add(trunks,crowns);
  return grove;
}

export function createTerrain(scene) {
  const group = new THREE.Group();
  group.name = 'DavisTerrainGroup';

  const {mesh:groundMesh,water}=buildGroundMesh();
  const waterMesh=buildWaterMesh(water);
  group.add(groundMesh, waterMesh, buildStructuresMesh(), buildRedwoods());
  scene.add(group);

  let shimmerTime = 0;

  function update(dt) {
    shimmerTime += Math.min(0.1, dt || 0);
    // Subtle shimmering ripple feel on the Arboretum creek surface
    waterMesh.position.y = Math.sin(shimmerTime * 1.6) * 0.035;
    waterMesh.material.emissiveIntensity = 0.22 + Math.sin(shimmerTime * 2.3) * 0.07;
    waterMesh.material.roughness = 0.18 + Math.sin(shimmerTime * 1.9 + 1.1) * 0.04;
  }

  return {
    getGroundHeight,
    isWater,
    update,
  };
}
