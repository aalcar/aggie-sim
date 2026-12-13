import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {circleApproaches,junctions,markStreet,ribbonEdges} from '../src/world/bikeways.js';

const read=name=>JSON.parse(readFileSync(new URL('../data/'+name+'.json',import.meta.url),'utf8'));
const {roads}=read('davis_chunks');
const streets=roads.filter(r=>r.kind==='road');
const survey=read('davis').paths.filter(([kind])=>kind==='road');
assert.deepEqual(streets.map(r=>r.bikes),survey.map(p=>p[3]));
const junction=junctions(roads);
let patches=0,arms=0;
for(const road of roads) {
  markStreet(road,junction,(points,w,offset,color)=>{
    assert(!road.bikes?.circle);
    assert(ribbonEdges(points,w,offset).flat(2).every(Number.isFinite));
    if(road.kind==='road' && color!=='yellow') assert(road.bikes?.left || road.bikes?.right);
    if(color==='green') {
      patches++;
      assert(['lane','buffered'].includes(offset>0?road.bikes.right:road.bikes.left));
      assert(Math.abs(offset)+w/2<=road.width/2);
    }
  });
}
circleApproaches(roads,(...points)=>assert(points.flat().every(Number.isFinite)),()=>arms++);
assert(patches>0 && arms>0 && arms%3===0);
const main={kind:'road',width:8,points:[[0,0],[50,0],[100,0]],bikes:{right:'lane'}};
const cross={kind:'road',width:8,points:[[50,-30],[50,0],[50,30]]};
const paints=[];
markStreet(main,junctions([main,cross]),(line,w,offset,color)=>{
  assert(line.every(([x])=>Math.abs(x-50)>=4.89));
  if(color==='green') paints.push(offset);
});
assert.equal(paints.length,1);
assert(paints[0]>0);
const loop=ribbonEdges([[0,0],[10,0],[10,10],[0,10],[0,0]],3);
assert.deepEqual(loop[0],loop.at(-1));
console.log(streets.length,'surveyed roads,',patches,'approach panels,',arms/3,'circle entries');
