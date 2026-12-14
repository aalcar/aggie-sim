import { depotBox } from '../src/world/rail.js';
import {siloBlocks,siloTower,shopFootprint,truckOffsets} from '../src/world/silo-layout.js';
import {UNITRANS_STOPS,UNITRANS_ROUTES,roundPolylineCorners} from '../src/world/unitrans_routes.js';
import {terminalIslands} from '../src/world/transit.js';
import { storeFootprint } from '../src/world/storefronts.js';
// Rebuild the live world offline from the same survey used by cartography.
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {WORLD_ORIGIN,CAMPUS_LANDMARKS,PARODY_TARGETS,latLonToWorld} from '../contracts/WORLD_CONTRACT.js';
import {bounds,campusChunks,polysInteriorOverlap} from '../src/world/campus.js';
import {wallDistance} from '../src/world/footprint.js';
import {SPOTS} from '../src/crime/spots.js';

const file=name=>new URL('../data/'+name+'.json',import.meta.url);
const read=name=>JSON.parse(readFileSync(file(name),'utf8'));
const survey=read('davis');
const campus=campusChunks(read('campus'),{chunks:{}});
const chunkSizeMeters=WORLD_ORIGIN.chunkSizeMeters;
const chunks={};
function chunk(x,z) {
  const cx=Math.floor(x/chunkSizeMeters), cz=Math.floor(z/chunkSizeMeters);
  return chunks[cx+','+cz]??={cx,cz,buildings:[],trees:[]};
}

const grid=new Map();
const cell=n=>Math.floor(n/32);
function index(b) {
  const {left,right,top,bottom,x,z}=bounds(b);
  const rec={...b,holes:b.holes??[],left,right,top,bottom,x,z};
  for(let i=cell(left-6);i<=cell(right+6);i++) {
    for(let j=cell(top-6);j<=cell(bottom+6);j++) {
      const key=i+','+j;
      if(!grid.has(key)) grid.set(key,[]);
      grid.get(key).push(rec);
    }
  }
}
function blocked(x,z,r) {
  const nearby=grid.get(cell(x)+','+cell(z))||[];
  return nearby.some(b=>x>=b.left-r && x<=b.right+r && z>=b.top-r && z<=b.bottom+r &&
    wallDistance(b,x,z).distance<=r);
}
function overlapsIndexed(b,eps=0.18) {
  const bd=bounds(b);
  const poly={...b,holes:b.holes??[],...bd};
  const seen=new Set();
  for(let i=cell(bd.left-2);i<=cell(bd.right+2);i++) {
    for(let j=cell(bd.top-2);j<=cell(bd.bottom+2);j++) {
      for(const o of grid.get(i+','+j)||[]) {
        if(seen.has(o)) continue;
        seen.add(o);
        if(bd.right<=o.left || bd.left>=o.right || bd.bottom<=o.top || bd.top>=o.bottom) continue;
        if(polysInteriorOverlap(poly,o,eps)) return true;
      }
    }
  }
  return false;
}
const mapped=Object.values(campus.chunks).flatMap(c=>c.buildings);
for(const b of mapped) {
  const bd=bounds(b);
  if(bd.x>400 && !b.name) continue;
  index(b);
}
const position=l=>latLonToWorld(l.lat,l.lon);
const landmarks=Object.values(CAMPUS_LANDMARKS).map(position);
const anchors=[...SPOTS,...landmarks];
const ds=position(CAMPUS_LANDMARKS.DEATH_STAR);
assert(!blocked(ds.x,ds.z,2),'Death Star arrival blocked');
assert.equal(mapped.filter(b=>b.name==='Social Sciences & Humanities').length,4);

// Custom ground-floor structures in landmarks.js replace the survey at game POIs.
function reserve(l,dx,dz,w,h) {
  const p=position(l), x=p.x+dx, z=p.z+dz;
  index({footprint:[[x-w/2,z-h/2],[x+w/2,z-h/2],[x+w/2,z+h/2],[x-w/2,z+h/2]]});
}
const L=CAMPUS_LANDMARKS;
reserve(L.MU_SPAWN,0,-24,34,16);
reserve(L.MU_SPAWN,10,-4.2,5.2,2.6);
reserve(L.SHIELDS_LIBRARY,0,16,38,16);
const center=position(L.SILO_CASINO);
for(const [,x,z,w,d] of siloBlocks) reserve(L.SILO_CASINO,x-center.x,z-center.z,w,d);
reserve(L.SILO_CASINO,siloTower.x-center.x,siloTower.z-center.z,siloTower.r*2,siloTower.r*2);
for(const z of truckOffsets) reserve(L.SILO_CASINO,-257.6-center.x,361+z-center.z,2.4,5.25);
index({footprint:shopFootprint});
reserve(L.TERCERO_COWS,0,-13,22,12);
index(depotBox(0,0,30,15.4));
reserve(L.AMTRAK_DEPOT,7.7,10,1.6,6.4);
for(const side of [-1,1]) {
  reserve(L.ARBORETUM_FENCE,side*7.5,0,2.4,9.5);
  index(depotBox(side*9,10.6,10,1.4));
  index(depotBox(side*18,7,.45,.45));
}
for(const store of Object.values(PARODY_TARGETS)) index({footprint:storeFootprint(store.id).footprint});

// In the flat world an overhanging footprint cannot span a street. Reserve
// at least a 4 m carriageway before accepting supplementary downtown buildings.
/** @type {number[][]} */
const streetSamples=[];
for(const [kind,line] of survey.paths) {
  if(kind!=='road') continue;
  for(let i=1;i<line.length;i++) {
    const [x,z]=line[i-1], [u,v]=line[i];
    if(Math.max(x,u)<397) continue;
    const n=Math.ceil(Math.hypot(u-x,v-z)*2);
    for(let k=0;k<n;k++) streetSamples.push([x+(u-x)*(k+.5)/n,z+(v-z)*(k+.5)/n]);
  }
}

// Official campus geometry takes priority where the two datasets meet, while
// named downtown & campus-edge structures (e.g. Varsity Theatre, Quad/Gateway Parking) are retained.
const NAMED_WEST=new Set(['Quad Parking Structure','Gateway Parking Structure']);
const orderedSurvey=survey.buildings.toSorted((a,b)=>(b[1]?1:0)-(a[1]?1:0));
for(const [height,name,footprint,holes] of orderedSurvey) {
  const b={height,name,footprint,holes};
  const {x,z,left,right,top,bottom}=bounds(b);
  if(['Gateway Parking Structure','Quad Parking Structure','Pavilion Parking Structure'].includes(name)) {
    chunk(x,z).buildings.push({...b,parkingStructure:true,height:16});
    index(b);
    continue;
  }
  if(x<=400 && !NAMED_WEST.has(name)) continue;
  if(!name && Math.hypot(x-470.65,z+319.4)<6) continue;
  if(overlapsIndexed(b,x<=400?-1.0:0.18)) continue;
  if(anchors.some(p=>p.x>=left-3 && p.x<=right+3 && p.z>=top-3 && p.z<=bottom+3 &&
    wallDistance(b,p.x,p.z).distance<=2.5)) continue;
  if(streetSamples.some(([u,v])=>u>=left-3 && u<=right+3 && v>=top-3 && v<=bottom+3 &&
    wallDistance(b,u,v).distance<=2.25)) continue;
  chunk(x,z).buildings.push(b);
  index(b);
}
for(const [x,z] of survey.trees) if(!blocked(x,z,1)) chunk(x,z).trees.push([x,z]);

const roads=[];
const widths={road:8,service:4,walk:2,bike:3,rail:3};
for(const [kind,line,name,bikes,traffic] of survey.paths) {
  let width=widths[kind];
  if(!width) continue;
  if(kind==='bike' && (bikes?.street || bikes?.circle)) width=5.4;
  if(traffic?.bus) width=kind==='bike' && bikes?.oneWay?5.6:8;
  // Keep the centerline continuous on narrow streets with tight setbacks.
  const minimum=kind==='bike'?3:4;
  if(kind==='road' || (width>minimum && (kind==='bike'||traffic?.bus))) {
    for(let i=1;i<line.length;i++) {
      const [x,z]=line[i-1], [u,v]=line[i];
      const n=Math.ceil(Math.hypot(u-x,v-z)*2);
      for(let k=0;k<n;k++) {
        const t=(k+.5)/n;
        while(width>minimum && blocked(x+t*(u-x),z+t*(v-z),width/2+.25)) width=Math.max(minimum,width-.5);
      }
    }
  }
  // Subdivide only for clearance testing. Keep original vertices and extra
  // endpoints where paths reach walls. Never join across a blocked section.
  let run;
  for(let i=1;i<line.length;i++) {
    const [x,z]=line[i-1], [u,v]=line[i];
    const length=Math.hypot(u-x,v-z);
    if(!length) continue;
    const n=Math.ceil(length*2);
    const point=k=>k===0?line[i-1]:k===n?line[i]:[x+(u-x)*k/n,z+(v-z)*k/n];
    // Distance to a wall can change by at most half a step from the midpoint.
    const clearance=width/2+length/(2*n)+(kind==='rail'?.7:0);
    for(let k=0;k<n;k++) {
      const [a,b]=point(k+.5);
      if(blocked(a,b,clearance)) {
        if(run) run.push(point(k));
        run=null;
      } else if(!run) {
        run=[point(k)];
        roads.push({kind,width,name,bikes,traffic,points:run});
      }
    }
    if(run) run.push(line[i]);
  }
}
// Keep trunks off paths, paved shoulders and doors. Index all path types,
// including walks that the runtime asphalt filter deliberately skips.
const paths=new Map();
function cover(x,z,r) {
  for(let i=cell(x-r);i<=cell(x+r);i++) for(let j=cell(z-r);j<=cell(z+r);j++){
    const key=i+','+j;
    if(!paths.has(key)) paths.set(key,[]);
    paths.get(key).push([x,z,r]);
  }
}
for(const {points,width,traffic,kind} of roads) {
  const margin=traffic?.bus?3:kind==='road'?2:1;
  for(let i=1;i<points.length;i++) {
    const [x,z]=points[i-1],[u,v]=points[i],n=Math.ceil(Math.hypot(u-x,v-z));
    for(let k=0;k<=n;k++) cover(x+(u-x)*k/(n||1),z+(v-z)*k/(n||1),width/2+margin);
  }
}
for(const stop of UNITRANS_STOPS) cover(stop.shelterX,stop.shelterZ,5.7);
for(const {x,z,length,yaw} of terminalIslands) {
  for(let d=-length/2;d<=length/2;d++) cover(x+Math.sin(yaw)*d,z+Math.cos(yaw)*d,4);
}
for(const route of UNITRANS_ROUTES) {
  const points=roundPolylineCorners(route.points,5.5,4);
  points.forEach(([x,z],i)=>{
    const [u,v]=points[(i+1)%points.length],n=Math.ceil(Math.hypot(u-x,v-z));
    for(let k=0;k<n;k++) cover(x+(u-x)*k/n,z+(v-z)*k/n,4.5);
  });
}
cover(-269,391,5); // Market forecourt
for(const [x,z] of survey.trees) cover(x,z,4);
for(const [x,z,h,redwood] of read('campus-trees')) {
  if(blocked(x,z,2) || paths.get(cell(x)+','+cell(z))?.some(([u,v,r])=>Math.hypot(x-u,z-v)<r)) continue;
  chunk(x,z).trees.push({x,z,h,kind:redwood?'redwood':'oak'});
  cover(x,z,3.5);
}
const result=JSON.stringify({credit:survey.credit,chunkSizeMeters,chunks,roads,roundabouts:[]});
if(process.argv.includes('--check')) {
  assert(readFileSync(file('davis_chunks'),'utf8')===result,'Rebuild with node tools/build_davis_chunks.mjs');
} else writeFileSync(file('davis_chunks'),result);
console.log(roads.length,'surveyed road and path sections in',Object.keys(chunks).length,'base chunks');
