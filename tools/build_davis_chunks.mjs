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
reserve(L.SILO_CASINO,22,-16,20,11);
reserve(L.TERCERO_COWS,0,-22,22,12);
reserve(L.AMTRAK_DEPOT,0,-16,30,15.4);
reserve(L.AMTRAK_DEPOT,7.7,10,1.6,6.4);
for(const side of [-1,1]) {
  reserve(L.ARBORETUM_FENCE,side*7.5,0,2.4,9.5);
  reserve(L.AMTRAK_DEPOT,side*9,-5.4,10,1.4);
  reserve(L.AMTRAK_DEPOT,side*18,-9,.45,.45);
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
const orderedSurvey=[...survey.buildings].sort((a,b)=>(b[1]?1:0)-(a[1]?1:0));
for(const [height,name,footprint,holes] of orderedSurvey) {
  const b={height,name,footprint,holes};
  const {x,z,left,right,top,bottom}=bounds(b);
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
for(const [kind,line,name,bikes] of survey.paths) {
  let width=widths[kind];
  if(!width) continue;
  if(kind==='bike' && (bikes?.street || bikes?.circle)) width=5.4;
  // Keep the centerline continuous on narrow streets with tight setbacks.
  const minimum=kind==='bike'?3:4;
  if(kind==='road' || (kind==='bike' && width>minimum)) {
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
        roads.push({kind,width,name,bikes,points:run});
      }
    }
    if(run) run.push(line[i]);
  }
}
const result=JSON.stringify({credit:survey.credit,chunkSizeMeters,chunks,roads,roundabouts:[]});
if(process.argv.includes('--check')) {
  assert(readFileSync(file('davis_chunks'),'utf8')===result,'Rebuild with node tools/build_davis_chunks.mjs');
} else writeFileSync(file('davis_chunks'),result);
console.log(roads.length,'surveyed road and path sections in',Object.keys(chunks).length,'base chunks');
