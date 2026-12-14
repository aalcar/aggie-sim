import {underStudy} from './chemistryPlan.js';
import {crossingFloor,highwayMesh} from './sr113.js';
import { plantGardens } from './gardens.js';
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

const WATER_SURFACE_Y = -1.6;

// OSM bridge endpoints and half widths. Extend decks onto both dry banks.
const BRIDGES = [
  [-756,1098,-754,1133,1.9],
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

const QUAD_YAW = 0.2189; // Real surveyed UC Davis Main Quad rotation (12.54 deg)
const QUAD_COS = Math.cos(QUAD_YAW);
const QUAD_SIN = Math.sin(QUAD_YAW);

function distToSegment(px, pz, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz;
  if (lenSq <= 1e-8) return Math.hypot(px - ax, pz - az);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lenSq));
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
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

// The slot between the SSH wings runs parallel to the long diagonal facade.
// Blend the north entrance and the southeast passage into the lower plaza.
// The same profile drives wheel contact, walking and the continuous mesh.
function courtDepth(x,z) {
  const u=.844*(x-127)+.536*(z+135);
  const v=.844*(z+135)-.536*(x-127);
  return Math.max(0, Math.min(1,(u+25)/15,(47-u)/19,(v+16)/11,(22-v)/10));
}

/** Terrain bed height (used for visual ground mesh so water flows visibly under bridges) */
function getBedHeight(x, z, shore=shoreDistance(x,z)) {
  if (x>92 && x<176 && z>-164 && z< -91) return -3.3* courtDepth(x,z);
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
export function getGroundHeight(x, z, previousY=Infinity) {
  const deck=crossingFloor(x,z,previousY);
  if(deck) return deck;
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
  const cQuadPathTint = new THREE.Color(0xc29e7a);
  const cRiparian = new THREE.Color(P.arboretumCanopy);
  const cBankDirt = new THREE.Color(0x91684a);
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

    // Lusher UC Davis Main Quad lawns aligned to real 0.2189 rad geometry
    // (Area[37] West Lawn (-23.55, 97.05) & Area[92] East Lawn (48.00, 79.95))
    if (wx > -96 && wx < 114 && wz > -18 && wz < 190) {
      const qdx = wx - 12.60;
      const qdz = wz - 87.30;
      const qu = qdx * QUAD_COS - qdz * QUAD_SIN;
      const qv = qdx * QUAD_SIN + qdz * QUAD_COS;
      const quadDist = Math.hypot(qu * 0.78, qv * 0.86);
      let quadGrassW = quadDist < 120 ? (1 - smoothstep(40, 120, quadDist)) * 0.25 : 0;

      // Area[37] West Lawn (-23.55, 97.05) rotated ~70m x 132m
      const wdx = wx + 23.55;
      const wdz = wz - 97.05;
      const wu = Math.abs(wdx * QUAD_COS - wdz * QUAD_SIN);
      const wv = Math.abs(wdx * QUAD_SIN + wdz * QUAD_COS);
      if (wu < 37 && wv < 68) {
        const westW = (1 - smoothstep(28, 37, wu)) * (1 - smoothstep(58, 68, wv));
        quadGrassW = Math.max(quadGrassW, westW * 0.68);
      }

      // Area[92] East Lawn (48.00, 79.95) rotated ~69m x 133m
      const edx = wx - 48.00;
      const edz = wz - 79.95;
      const eu = Math.abs(edx * QUAD_COS - edz * QUAD_SIN);
      const ev = Math.abs(edx * QUAD_SIN + edz * QUAD_COS);
      if (eu < 37 && ev < 68) {
        const eastW = (1 - smoothstep(28, 37, eu)) * (1 - smoothstep(58, 68, ev));
        quadGrassW = Math.max(quadGrassW, eastW * 0.68);
      }

      if (quadGrassW > 0) {
        cTmp.lerp(cQuadLush, quadGrassW);
      }
    }

    // Lush emerald Central Park lawn shading (x in [375..495], z in [-518..-252])
    if (wx > 368 && wx < 504 && wz > -526 && wz < -244) {
      const fx = Math.min(smoothstep(370, 386, wx), 1 - smoothstep(484, 502, wx));
      const fz = Math.min(smoothstep(-524, -508, wz), 1 - smoothstep(-262, -246, wz));
      const parkW = fx * fz;
      if (parkW > 0) {
        cTmp.lerp(cQuadLush, parkW * 0.75);
      }
    }

    // Warm brick-sandstone path under-tinting along real surveyed Main Quad walkways
    if (wx > -84 && wx < 104 && wz > -6 && wz < 176) {
      let quadPathW = 0;
      // Centennial Walk spine: (-2.7, 18.5) -> (28.4, 158.3)
      const dSpine = distToSegment(wx, wz, -2.7, 18.5, 28.4, 158.3);
      if (dSpine < 4.8) {
        quadPathW = Math.max(quadPathW, 1 - smoothstep(1.8, 4.8, dSpine));
      }
      // Centennial Center Circle around (12.60, 87.30), r = 8.5m
      const dCircle = Math.hypot(wx - 12.60, wz - 87.30);
      if (dCircle < 8.5) {
        quadPathW = Math.max(quadPathW, 1 - smoothstep(4.5, 8.5, dCircle));
      }
      // Quad Perimeter Loop: North, East, South, West walks
      const dNorth = distToSegment(wx, wz, 70.2, 2.0, -76.2, 36.4);
      if (dNorth < 4.2) quadPathW = Math.max(quadPathW, 1 - smoothstep(1.4, 4.2, dNorth));
      const dEast = distToSegment(wx, wz, 70.2, 2.0, 95.8, 138.5);
      if (dEast < 4.2) quadPathW = Math.max(quadPathW, 1 - smoothstep(1.4, 4.2, dEast));
      const dSouth = distToSegment(wx, wz, 95.8, 138.5, -45.5, 167.6);
      if (dSouth < 4.2) quadPathW = Math.max(quadPathW, 1 - smoothstep(1.4, 4.2, dSouth));
      const dWest = distToSegment(wx, wz, -76.2, 36.4, -45.5, 167.6);
      if (dWest < 4.2) quadPathW = Math.max(quadPathW, 1 - smoothstep(1.4, 4.2, dWest));

      if (quadPathW > 0) {
        cTmp.lerp(cQuadPathTint, quadPathW * 0.42);
      }
    }

    // Golden Yolo dirt & pasture near Tercero Dairy Cows
    const tercDist = Math.hypot(wx - TERCERO_POS.x, wz - TERCERO_POS.z);
    if (tercDist < 79 && wz<659) {
      const tw = (1 - smoothstep(29, 79, tercDist)) * (0.65 + 0.25 * n);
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

    // Wood-chip mulch catches the edges of the riparian paths.
    if(shore>0 && shore<17){
      const cover=(1-smoothstep(4,11+5*n,shore))*(.56+.25*hash2(wx,wz));
      cTmp.lerp(cBankDirt,cover);
    }
    // Arboretum Culvert Fence dry concrete basin
    const rc = Math.hypot(wx - CULVERT_CENTER.x, wz - CULVERT_CENTER.z);
    if (rc < CULVERT_RADIUS + 2) {
      const cw = 1 - smoothstep(14, CULVERT_RADIUS + 2, rc);
      cTmp.lerp(rc < 13 ? cCulvert : cCulvertDark, cw * 0.92);
    }

    if (wx>92 && wx<176 && wz>-164 && wz< -91) {
      cTmp.lerp(cCulvert, Math.min(1,courtDepth(wx,wz)*5));
    }
    colors.push(cTmp.r,cTmp.g,cTmp.b);
    return index;
  }

  function patch(x,z,u,v) {
    if(x> -192 && x< -176 && z>400 && z<416 && underStudy((x+u)/2,(z+v)/2)) return;
    const a=vertex(x,z), b=vertex(x,v), c=vertex(u,v), d=vertex(u,z);
    indices.push(a,b,d,b,c,d);
  }
  for (let x=-1536;x<1536;x+=64) {
    for (let z=-768;z<1728;z+=64) {
      const wet=shores.has(cellKey(x,z));
      for (let u=x;u<x+64;u+=16) {
        for (let v=z;v<z+64;v+=16) {
          // Refine slopes only. Half the tile diagonal plus the bank width
          // is under 16 m, so transitions always meet on level ground.
          const garden=u>=-1536 && u< -464 && v>=1088 && v<1664;
          const mainQuad = u >= -88 && u < 104 && v >= -8 && v < 184;
          const centralPark = u >= 368 && u < 512 && v >= -528 && v < -240;
          const basin=Math.hypot(u+8-CULVERT_CENTER.x,v+8-CULVERT_CENTER.z)<36;
          const bank=wet && shoreDistance(u+8,v+8)<16;
          const court=u>=80 && u<176 && v>=-176 && v< -80;
          const step = u===-192 && v===400 ? .5 : court ? 1 : basin || bank ? 2 : (garden || mainQuad || centralPark) ? 4 : 16;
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
  patch(-1536,1728,1536,4650);

  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setIndex(
    positions.length / 3 < 65535
      ? new THREE.Uint16BufferAttribute(indices, 1)
      : new THREE.Uint32BufferAttribute(indices, 1),
  );
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.02,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'YoloPlainTerrain';
  mesh.receiveShadow = true;
  mesh.updateMatrix();
  mesh.matrixAutoUpdate = false;
  return {mesh,water};
}

// Restrict the reflective layer to tiles along the channel. The sloping
// terrain clips the shoreline naturally, including both open lake basins.
function buildWaterMesh(tiles) {
  const positions = [];
  const colors = [];
  const indices = [];
  const vertMap = new Map();
  const cTmp = new THREE.Color();
  const cDeep = new THREE.Color(0x146381);
  const cShallow = new THREE.Color(0x53bfc0);

  function addWaterVert(vx, vz) {
    const k = vx * 65536 + vz;
    const existing = vertMap.get(k);
    if (existing !== undefined) return existing;
    const idx = positions.length / 3;
    vertMap.set(k, idx);
    positions.push(vx, WATER_SURFACE_Y, vz);
    const depth = smoothstep(-8, 2, shoreDistance(vx, vz));
    cTmp.copy(cDeep).lerp(cShallow, depth);
    colors.push(cTmp.r, cTmp.g, cTmp.b);
    return idx;
  }

  for (const [x, z] of tiles) {
    for (let i = x; i < x + 64; i += 8) {
      for (let j = z; j < z + 64; j += 8) {
        if (shoreDistance(i + 4, j + 4) > 7) continue;
        const a = addWaterVert(i, j);
        const b = addWaterVert(i, j + 8);
        const c = addWaterVert(i + 8, j);
        const d = addWaterVert(i + 8, j + 8);
        indices.push(a, b, c, b, d, c);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(
    positions.length / 3 < 65535
      ? new THREE.Uint16BufferAttribute(indices, 1)
      : new THREE.Uint32BufferAttribute(indices, 1),
  );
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
  mesh.updateMatrix();
  mesh.matrixAutoUpdate = false;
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
  const cBrickWalk = new THREE.Color(0xb56548);
  const cSandstoneTrim = new THREE.Color(0xd8ccb8);
  const cStoneSill = new THREE.Color(0x968c7c);
  const cReedStalk = new THREE.Color(0x2f6b3c);
  const cCattailHead = new THREE.Color(0x4a3121);
  const cBoulderSand = new THREE.Color(0xa69882);
  const cTmp = new THREE.Color();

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
      // Longitudinal underside steel/timber stringer arch beams
      pushBox(out, side * w * 0.72, -0.58, 0, 0.24, 0.36, span * 0.94, w > 4 ? cConcreteDark : cWoodRail);
      // Warm Aggie Gold/Copper cap finials atop corner handrail posts
      for (const end of [-0.5, 0.5]) {
        pushBox(out, edge, 1.21, end * span, 0.24, 0.14, 0.24, cGoldTrim);
      }
    }
    // Stone abutment sills at both bank approaches
    for (const end of [-1, 1]) {
      const az = end * span * 0.47;
      pushBox(out, 0, -0.9, az, 2 * w + 0.5, 0.96, 0.9, cStoneSill);
      for (const side of [-1, 1]) {
        pushBox(out, side * (w + 0.22), -0.22, az, 0.4, 0.44, 1.0, cStoneSill);
      }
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

  // 1b. Main Quad flush brick-paver Centennial Walk & Center Circle apron (rotated 0.2189 rad, visual only, <= 0.025m)
  function pushWalkwaySegment(axis, fixedCoord, startCoord, endCoord, brickWidth, borderWidth) {
    const spanLen = endCoord - startCoord;
    const count = Math.max(1, Math.ceil(spanLen / 32));
    const segStep = spanLen / count;
    const joint = 0.06;
    const borderOffset = brickWidth * 0.5 + borderWidth * 0.5;

    for (let i = 0; i < count; i++) {
      const s0 = startCoord + i * segStep + (i > 0 ? joint * 0.5 : 0);
      const s1 = startCoord + (i + 1) * segStep - (i < count - 1 ? joint * 0.5 : 0);
      const mid = (s0 + s1) * 0.5;
      const len = s1 - s0;
      cTmp.copy(cBrickWalk).offsetHSL(0, 0, i % 2 === 0 ? 0.012 : -0.012);

      if (axis === 'z') {
        pushBox(out, fixedCoord, 0, mid, brickWidth, 0.03, len, cTmp);
        pushBox(out, fixedCoord - borderOffset, 0.001, mid, borderWidth, 0.03, len, cSandstoneTrim);
        pushBox(out, fixedCoord + borderOffset, 0.001, mid, borderWidth, 0.03, len, cSandstoneTrim);
      } else {
        pushBox(out, mid, 0, fixedCoord, len, 0.03, brickWidth, cTmp);
        pushBox(out, mid, 0.001, fixedCoord - borderOffset, len, 0.03, borderWidth, cSandstoneTrim);
        pushBox(out, mid, 0.001, fixedCoord + borderOffset, len, 0.03, borderWidth, cSandstoneTrim);
      }
    }
  }

  // Centennial Walk (-2.7, 18.5) -> (28.4, 158.3) split cleanly around Centennial Center Circle (12.60, 87.30)
  {
    const quadStart = out.pos.length;
    pushWalkwaySegment('z', 0, -70.48, -5.6, 3.4, 0.35);
    pushWalkwaySegment('z', 0, 5.6, 72.74, 3.4, 0.35);
    // Centennial Center Circle stepped brick-and-sandstone court pad around (12.60, 87.30)
    pushBox(out, 0, 0, 0, 11.2, 0.024, 11.2, cSandstoneTrim);
    pushBox(out, 0, 0.006, 0, 9.8, 0.024, 9.8, cBrickWalk);
    for (let i = quadStart; i < out.pos.length; i += 3) {
      const u = out.pos[i];
      const v = out.pos[i + 2];
      const nx = out.norm[i];
      const nz = out.norm[i + 2];
      out.pos[i] = 12.60 + QUAD_COS * u + QUAD_SIN * v;
      out.pos[i + 2] = 87.30 - QUAD_SIN * u + QUAD_COS * v;
      out.norm[i] = QUAD_COS * nx + QUAD_SIN * nz;
      out.norm[i + 2] = -QUAD_SIN * nx + QUAD_COS * nz;
    }
  }

  // 2. Arboretum Culvert concrete basin floor pad & drainage headwall accents at ARBORETUM_FENCE
  pushBox(out, CULVERT_CENTER.x, CULVERT_FLOOR_Y - 0.14, CULVERT_CENTER.z, 22, 0.28, 22, cConcrete);
  // Decorative concrete culvert wing walls on the west & east sides (leaving N/S rideable ramps open)
  pushBox(out, CULVERT_CENTER.x - 11.5, CULVERT_FLOOR_Y + 0.75, CULVERT_CENTER.z, 1.2, 1.5, 16, cConcreteDark);
  pushBox(out, CULVERT_CENTER.x + 11.5, CULVERT_FLOOR_Y + 0.75, CULVERT_CENTER.z, 1.2, 1.5, 16, cConcreteDark);

  // 4. Lake Spafford & Arboretum Waterway natural shoreline boulders and cattail reeds
  function isValidShoreSite(bx, bz) {
    if (!Number.isFinite(bx) || !Number.isFinite(bz)) return false;
    const sd = shoreDistance(bx, bz);
    if (!Number.isFinite(sd) || sd <= 1.7 || sd >= 3.4) return false;
    if (getBridgeFactor(bx, bz) !== 0) return false;
    return Math.hypot(bx - CULVERT_CENTER.x, bz - CULVERT_CENTER.z) > 28;
  }

  /** @type {Array<[number, number]>} */
  const shoreSites = [];

  function tryPlaceShoreCluster(px, pz, nx, nz, offsets, minSpacing) {
    const preferSign = hash2(Math.round(px), Math.round(pz)) > 0.5 ? 1 : -1;
    for (const sign of [preferSign, -preferSign]) {
      for (const dist of offsets) {
        const bx = px + nx * dist * sign;
        const bz = pz + nz * dist * sign;
        if (!isValidShoreSite(bx, bz)) continue;
        let tooClose = false;
        for (let k = 0; k < shoreSites.length; k++) {
          const [sx, sz] = shoreSites[k];
          if (Math.hypot(bx - sx, bz - sz) < minSpacing) {
            tooClose = true;
            break;
          }
        }
        if (tooClose) continue;
        const by = getBedHeight(bx, bz);
        if (!Number.isFinite(by)) continue;

        shoreSites.push([bx, bz]);
        const h = hash2(Math.round(bx * 10), Math.round(bz * 10));
        const bw = 0.55 + h * 0.55;
        const bd = 0.55 + hash2(bx + 3, bz) * 0.5;
        const bh = 0.42 + hash2(bx, bz + 7) * 0.36;
        cTmp.copy(h > 0.45 ? cConcreteDark : cBoulderSand).offsetHSL(0, 0, (h - 0.5) * 0.08);
        pushBox(out, bx, by + bh * 0.5 - 0.14, bz, bw, bh, bd, cTmp);

        const rx = bx + (hash2(bz, bx) - 0.5) * 0.85;
        const rz = bz + (hash2(bx + 11, bz + 5) - 0.5) * 0.85;
        if (isValidShoreSite(rx, rz)) {
          const ry = getBedHeight(rx, rz);
          if (Number.isFinite(ry)) {
            for (let t = 0; t < 3; t++) {
              const ox = (hash2(rx + t, rz) - 0.5) * 0.26;
              const oz = (hash2(rx, rz + t) - 0.5) * 0.26;
              const sx = rx + ox;
              const sz = rz + oz;
              if (!isValidShoreSite(sx, sz)) continue;
              const sh = 0.72 + hash2(rx + t * 5, rz + t * 3) * 0.46;
              pushBox(out, sx, ry + sh * 0.5 - 0.08, sz, 0.06, sh, 0.06, cReedStalk);
              if (t < 2) {
                pushBox(out, sx, ry + sh - 0.2, sz, 0.1, 0.22, 0.1, cCattailHead);
              }
            }
          }
        }
        return true;
      }
    }
    return false;
  }

  function samplePolylineShore(points, closed, offsets, minSpacing, minX, maxX) {
    const startIdx = closed ? 0 : 1;
    let prevIdx = closed ? points.length - 1 : 0;
    for (let i = startIdx; i < points.length; prevIdx = i++) {
      const [x0, z0] = points[prevIdx];
      const [x1, z1] = points[i];
      const mx = (x0 + x1) * 0.5;
      const mz = (z0 + z1) * 0.5;
      if (mx < minX || mx > maxX) continue;
      const dx = x1 - x0;
      const dz = z1 - z0;
      const len = Math.hypot(dx, dz);
      if (len < 0.01) continue;
      tryPlaceShoreCluster(mx, mz, -dz / len, dx / len, offsets, minSpacing);
    }
  }

  for(const lake of LAKES) samplePolylineShore(lake, true, [2.4, 2.8, 2.0], 20, -Infinity, Infinity);
  samplePolylineShore(WATERWAY, false, [7.2, 6.2, 5.0, 7.6], 26, -1250, 500);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(out.pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(out.norm, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(out.col, 3));
  geo.setIndex(
    out.pos.length / 3 < 65535
      ? new THREE.Uint16BufferAttribute(out.idx, 1)
      : new THREE.Uint32BufferAttribute(out.idx, 1),
  );

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.85,
    metalness: 0.05,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'TerrainBridgesAndCulverts';
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.updateMatrix();
  mesh.matrixAutoUpdate = false;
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
  const cTmp = new THREE.Color();
  const cCrownBase = new THREE.Color(0x194936);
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
      cTmp.copy(cCrownBase).offsetHSL(0,0,j*0.027+hash2(x,j)*0.035);
      crowns.setColorAt(i*5+j,cTmp);
    }
  });
  trunks.castShadow = true;
  trunks.receiveShadow = true;
  crowns.castShadow = true;
  crowns.receiveShadow = true;
  trunks.computeBoundingSphere();
  crowns.computeBoundingSphere();
  trunks.updateMatrix();
  trunks.matrixAutoUpdate = false;
  crowns.updateMatrix();
  crowns.matrixAutoUpdate = false;
  grove.add(trunks,crowns);
  grove.updateMatrix();
  grove.matrixAutoUpdate = false;
  return grove;
}

export function createTerrain(scene) {
  const group = new THREE.Group();
  group.name = 'DavisTerrainGroup';

  const {mesh:groundMesh,water}=buildGroundMesh();
  const waterMesh=buildWaterMesh(water);
  const structuresMesh = buildStructuresMesh();
  const grove = buildRedwoods();
  groundMesh.updateMatrix();
  groundMesh.matrixAutoUpdate = false;
  structuresMesh.updateMatrix();
  structuresMesh.matrixAutoUpdate = false;
  grove.updateMatrix();
  grove.matrixAutoUpdate = false;
  const highway=highwayMesh(THREE);
  group.add(highway.mesh,groundMesh, waterMesh, structuresMesh, grove,plantGardens(getBedHeight,shoreDistance));
  scene.add(group);

  let shimmerTime = 0;
  const cWaterNoon = new THREE.Color(0x0d4554);
  const cWaterGolden = new THREE.Color(0x613915);
  const cWaterNight = new THREE.Color(0x101c33);
  const cWaterEmissive = new THREE.Color();

  /**
   * @param {number} dt
   * @param {{ streetlampIntensity?: number, windowEmissive?: number } | null} [lightState]
   */
  function update(dt, lightState = null) {
    shimmerTime += Math.min(0.1, dt || 0);
    highway.traffic(shimmerTime);
    // Subtle shimmering ripple feel on the Arboretum creek surface
    waterMesh.position.y = Math.sin(shimmerTime * 1.6) * 0.035;
    waterMesh.material.roughness = 0.18 + Math.sin(shimmerTime * 1.9 + 1.1) * 0.04;

    const shimmer = Math.sin(shimmerTime * 2.3);
    if (lightState) {
      const lamp = Number.isFinite(lightState.streetlampIntensity)
        ? Math.max(0, /** @type {number} */ (lightState.streetlampIntensity))
        : 0;
      const win = Number.isFinite(lightState.windowEmissive)
        ? Math.max(0, /** @type {number} */ (lightState.windowEmissive))
        : 0;
      // Golden Hour (lamp ~0.2, win ~0.25) -> warm sunset sheen; Noon (0,0) -> turquoise-teal; 2 AM -> moonlit indigo-slate
      const warmSignal = Math.max(lamp, win);
      const goldenRise = THREE.MathUtils.clamp(warmSignal / 0.2, 0, 1);
      const goldenFall = 1 - THREE.MathUtils.clamp((lamp - 0.28) / 0.62, 0, 1);
      const goldenMix = goldenRise * goldenFall;
      const nightMix = THREE.MathUtils.clamp((lamp - 0.3) / 0.85, 0, 1);

      cWaterEmissive.copy(cWaterNoon).lerp(cWaterGolden, goldenMix).lerp(cWaterNight, nightMix);
      waterMesh.material.emissive.copy(cWaterEmissive);
      const baseIntensity = 0.22 + 0.13 * goldenMix - 0.04 * nightMix;
      waterMesh.material.emissiveIntensity = baseIntensity + shimmer * (0.06 - 0.02 * nightMix);
    } else {
      waterMesh.material.emissive.copy(cWaterNoon);
      waterMesh.material.emissiveIntensity = 0.22 + shimmer * 0.07;
    }
  }

  function dispose() {
    scene.remove(group);
    highway.dispose();
    group.traverse((obj) => {
      if (obj.isMesh || obj.isInstancedMesh) {
        obj.geometry?.dispose?.();
        obj.material?.dispose?.();
      }
    });
  }

  return {
    getGroundHeight,
    isWater,
    update,
    dispose,
  };
}
