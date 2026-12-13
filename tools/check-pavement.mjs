// Verify the same triangles that chunks.js draws, including the wedges at
// street joins. A centerline-only check misses the rear tires during turns.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {junctions,ribbonEdges,roadCap,subdivide} from '../src/world/bikeways.js';
import {campusChunks} from '../src/world/campus.js';
import {coachPose,service} from '../src/world/transit.js';
const read=name=>JSON.parse(readFileSync(new URL('../data/'+name+'.json',import.meta.url),'utf8'));
const city=campusChunks(read('campus'),read('davis_chunks'));
const {roads}=city,crossing=junctions(roads);
const trunks=new Map();
const grid=new Map(),cell=n=>Math.floor(n/16);
for(const chunk of Object.values(city.chunks)) for(const tree of chunk.trees??[]) {
  const {x,z,h}=Array.isArray(tree)?{x:tree[0],z:tree[1],h:10}:tree;
  const radius=Math.max(.4,h*.053);
  for(let i=cell(x-8);i<=cell(x+8);i++) for(let j=cell(z-8);j<=cell(z+8);j++) {
    const key=i*10000+j;
    if(!trunks.has(key)) trunks.set(key,[]);
    trunks.get(key).push([x,z,radius]);
  }
}
function add(a,b,c) {
  const x=[a[0],b[0],c[0]],z=[a[1],b[1],c[1]];
  for(let i=cell(Math.min(...x));i<=cell(Math.max(...x));i++) {
    for(let j=cell(Math.min(...z));j<=cell(Math.max(...z));j++) {
      const key=i*10000+j;
      if(!grid.has(key)) grid.set(key,[]);
      grid.get(key).push([a,b,c]);
    }
  }
}
for(const r of roads) {
  if(r.kind!=='road' && !r.traffic?.bus) continue;
  for(const [x,z] of [r.points[0],r.points.at(-1)]) {
    const radius=roadCap(r,r.width,crossing([x,z]));
    const at=i=>[x+radius*Math.cos(Math.PI*i/12),z+radius*Math.sin(Math.PI*i/12)];
    for(let j=0;j<24;j++) add([x,z],at(j+1),at(j));
  }
  const edges=ribbonEdges(subdivide(r.points),r.width);
  for(let i=1;i<edges.length;i++) {
    const [a,b]=edges[i-1],[c,d]=edges[i];
    add(a,b,c);
    add(b,d,c);
  }
}
function paved(x,z) {
  const side=(a,b)=>(x-a[0])*(b[1]-a[1])-(z-a[1])*(b[0]-a[0]);
  return grid.get(cell(x)*10000+cell(z))?.some(([a,b,c])=>
    side(a,b)>=-1e-6 && side(b,c)>=-1e-6 && side(c,a)>=-1e-6);
}
let count=0;
for(const route of service(read('unitrans')).routes) {
  const length=route.distance.at(-1),steps=Math.ceil(length*10);
  for(let i=0;i<=steps;i++) {
    const {x,z,yaw}=coachPose(route,length*i/steps),dx=-Math.sin(yaw),dz=-Math.cos(yaw);
    for(const [tx,tz,r] of trunks.get(cell(x)*10000+cell(z))??[]) {
      const a=(tx-x)*dx+(tz-z)*dz,b=(tz-z)*dx-(tx-x)*dz;
      if(Math.abs(a)<5.5+r && Math.abs(b)<1.42+r) assert.fail(route.line+' tree at '+tx+', '+tz);
    }
    for(const f of [-3.65,-2.35,0,3.25]) for(const w of [-1.4,1.4]) {
      const u=x+f*dx-w*dz,v=z+f*dz+w*dx;
      if(!paved(u,v)) assert.fail(route.line+' off pavement at '+u+', '+v);
      count++;
    }
  }
}
console.log(count,'wheel and body samples on paved routes');
