// Zero-dependency regression checks for campus data and the route to the counter.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {shopFootprint,siloBlocks,truckOffsets} from '../src/world/silo-layout.js';
import {wallDistance} from '../src/world/footprint.js';
import {CAMPUS_LANDMARKS,latLonToWorld} from '../contracts/WORLD_CONTRACT.js';
import {bounds,campusChunks} from '../src/world/campus.js';
const read=async file=>JSON.parse(await readFile(new URL('../data/'+file+'.json',import.meta.url), 'utf8'));
const records=await read('campus');
const ids=new Set(records.map(r=>r.id));
assert(ids.size>=1490);
for(const b of records) {
  assert(b.height>0 && Number.isFinite(b.height));
  assert(b.footprint.length>=3 && b.footprint.flat().every(Number.isFinite));
}
const grouped=campusChunks(records);
assert.equal(Object.values(grouped.chunks).flatMap(c=>c.buildings).length,records.length);
const game=campusChunks(records,await read('davis_chunks'));
const buildings=Object.values(game.chunks).flatMap(c=>c.buildings).filter(b=>b.footprint);
// Bounding spans in world metres. A global rescale or over-aggressive
// overlap filter should fail here even if the source catalog still loads.
/** @type {Array<[string,number,number]>} */
const spans=[
  ['Bainer Hall',170,135],['Physics Building',70,72],['Kemper Hall',117,73],
  ['Ghausi Hall',43,89],['Latitude Dining Commons',41,83],
  ['Segundo Electric Vehicle Garage',6,31],['Pavilion Parking Structure',108,74],
  ['Gateway Parking Structure',134,87],['Quad Parking Structure',106,72],
];
for(const [name,width,depth] of spans){
  const b=buildings.find(b=>b.name===name);
  assert(b,'Missing '+name);
  const {left,right,top,bottom}=bounds(b);
  assert(Math.abs(right-left-width)<1 && Math.abs(bottom-top-depth)<1,name+' scale');
}
assert(buildings.some(b=>b.id===2878),'Missing Hutchison booth');
for(const id of [578,579,580,1071,1072]) assert(buildings.some(b=>b.id===id),'Missing Silo district part '+id);
assert.equal(truckOffsets.length,6);
const barn=siloBlocks.find(([name])=>name==='BIKE_BARN');
assert(barn && barn[1]-barn[3]/2 > -252,'Bike Barn must clear the truck canopy');
const market=buildings.find(b=>b.id===1072);
assert(market && bounds(market).top>361+Math.max(...truckOffsets)+3);
assert(shopFootprint.every(([,z])=>z>bounds(market).bottom));
assert(wallDistance({footprint:shopFootprint},-286,465.5).distance>1,'ESDC viewing aisle blocked');
const boxes=buildings.map(bounds);
const route=[[0,0],[0,-18],[-11,-18],[-11,-27]];
for(let i=1;i<route.length;i++) {
  const [x,z]=route[i-1], [u,v]=route[i];
  for(let step=0;step<=100;step++) {
    const a=x+(u-x)*step/100,b=z+(v-z)*step/100;
    assert(!boxes.some(c=>a>=c.left-.5 && a<=c.right+.5 && b>=c.top-.5 && b<=c.bottom+.5));
  }
}
console.log(ids.size,'UC Davis records,',records.length,'parts,',buildings.length,'in game alongside custom landmarks');

const survey=await read('davis');
const streets=game.roads.filter(r=>r.kind==='road');
assert.deepEqual(streets.map(r=>r.points),survey.paths.filter(([k])=>k==='road').map(([,line])=>line));
const ds=CAMPUS_LANDMARKS.DEATH_STAR;
const {x,z}=latLonToWorld(ds.lat,ds.lon);
const wings=buildings.filter(b=>b.name==='Social Sciences & Humanities');
assert.equal(wings.length,4);
assert(Math.min(...wings.map(b=>wallDistance(b,x,z).distance))<10);
assert(buildings.every(b=>wallDistance(b,x,z).distance>2));
const court={footprint:[[0,0],[20,0],[20,20],[0,20]],holes:[[[5,5],[5,15],[15,15],[15,5]]]};
assert.equal(wallDistance(court,10,10).distance,5);
assert.equal(wallDistance(court,4,10).distance,-1);
console.log(streets.length,'continuous street centerlines and clear Death Star arrival');

// Trace the north entry and cross aisles against both survey and furniture boxes.
const {shields}=await import('../src/world/shields.js');
const library=CAMPUS_LANDMARKS.SHIELDS_LIBRARY;
const origin=latLonToWorld(library.lat,library.lon);
const obstacles=[...boxes];
shields(null,{
  box:()=>({rotation:{}}), cyl:()=>({rotation:{}}), mats:{}, material:options=>options,
  collide(dx,dz,w,d) {
    const cx=origin.x+dx,cz=origin.z+16+dz;
    obstacles.push({x:cx,z:cz,left:cx-w/2,right:cx+w/2,top:cz-d/2,bottom:cz+d/2});
  },
});
for(let step=0;step<=100;step++) {
  for(const [dx,dz] of [[0,-24+.29*step],[-16+.32*step,-.4]]) {
    const px=origin.x+dx,pz=origin.z+16+dz;
    assert(!obstacles.some(box=>px>=box.left-.5 && px<=box.right+.5 &&
      pz>=box.top-.5 && pz<=box.bottom+.5),'Shields aisle blocked');
  }
}
console.log('Shields north entrance and reading room aisles clear');
