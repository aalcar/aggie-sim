import { STORE_PLACEMENTS, frontage } from '../src/world/storefronts.js';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {service,journey,terminalIslands} from '../src/world/transit.js';
import {PARODY_TARGETS} from '../contracts/WORLD_CONTRACT.js';
import {campusChunks,bounds} from '../src/world/campus.js';
import {wallDistance} from '../src/world/footprint.js';
const read=name=>JSON.parse(readFileSync(new URL('../data/'+name+'.json',import.meta.url),'utf8'));
const data=read('unitrans');
const network=service(data);
const base=campusChunks(read('campus'),read('davis_chunks'));
const buildings=Object.values(base.chunks).flatMap(c=>c.buildings);
assert.equal(Object.keys(data.lines).length,23);
for(const s of network.stops) {
  assert(buildings.every(b=>wallDistance(b,s.x,s.z).distance>1),s.name+' has no landing space');
  if(s.departures.length) assert.equal(network.nearest(s.x,s.z),s);
}
// Test the entire swept body of a coach, including overhang beyond the
// endpoints at turns. Distance to a wall is 1-Lipschitz, so padding each
// sample by half the sample interval also covers the gap between samples.
function block(name,x,z,width,depth,yaw=0) {
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const footprint=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>
    [x+c*i*width/2+s*j*depth/2,z-s*i*width/2+c*j*depth/2]);
  buildings.push({name,footprint});
}
for(const shop of Object.values(PARODY_TARGETS)) {
  const p=STORE_PLACEMENTS[shop.id];
  const depth=frontage[shop.id];
  block(shop.id,p.x+Math.cos(p.yaw)*2.35,p.z-Math.sin(p.yaw)*2.35,7.7,depth,p.yaw);
}
block('West retail',900-19.5*Math.cos(.216)+(-6)*Math.sin(.216),-289+19.5*Math.sin(.216)+(-6)*Math.cos(.216),12,48,.216);
for(const {x,z,yaw,length,title} of terminalIslands) block(title,x,z,4.1,length,yaw);
const obstacles=buildings.map((b)=>Object.assign({}, b, bounds(b)));
function checkClearance(r) {
  for(let i=1;i<r.points.length;i++) {
    const [x,z]=r.points[i-1],[a,b]=r.points[i],length=Math.hypot(a-x,b-z);
    if(!length) continue;
    const near=obstacles.filter(g=>g.left<Math.max(x,a)+8 && g.right>Math.min(x,a)-8 &&
      g.top<Math.max(z,b)+8 && g.bottom>Math.min(z,b)-8);
    const steps=Math.ceil((length+11.2)/.4);
    for(let j=0;j<=steps;j++) {
      const f=((length+11.2)*j/steps-5.6)/length;
      const px=x+f*(a-x),pz=z+f*(b-z);
      for(const g of near) {
        const d=wallDistance(g,px,pz).distance;
        assert(d>1.6,r.line+' clips '+(g.name||g.id)+' near '+px+','+pz);
      }
    }
  }
}
let count=0;
for(const r of network.routes) {
  checkClearance(r);
  assert(r.ids.length>=2);
  for(const [i,stop] of r.stops.entries()) {
    const [x,z]=r.points[r.at[i]];
    const terminal=/^Memorial Union|^Silo/.test(stop.name);
    assert(Math.hypot(stop.x-x,stop.z-z)<(terminal?8:18),r.line+' misses '+stop.name);
  }
  for(let i=0;i<r.ids.length-1;i++) for(let j=i+1;j<r.ids.length;j++) {
    const trip=journey(r,i,j);
    assert.equal(trip.origin.id,r.ids[i]);
    assert.equal(trip.destination.id,r.ids[j]);
    assert(!trip.frame(0).done);
    assert(trip.frame(trip.duration).done);
    for(let t=0;t<=trip.duration;t+=.2) {
      const {x,z,yaw}=trip.frame(t);
      assert(Number.isFinite(yaw) && Math.abs(x)<1436 && z>=-900 && z<1100);
    }
    count++;
  }
}
for(const [stop,line] of [['22273','A'],['22258','Z']]) {
  assert(network.byId.get(stop).departures.some(d=>d.route.line===line && d.route.ids.includes('22011')));
}
console.log(network.routes.length,'patterns,',network.stops.length,'clear stops,',count,'rides');
