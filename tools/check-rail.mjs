import assert from 'node:assert/strict';
import { DavisBus as bus } from '../contracts/WORLD_CONTRACT.js';
import { createCrime } from '../src/crime/crime.js';
import { createWallet } from '../src/crime/wallet.js';
import { SPOTS } from '../src/crime/spots.js';
import { createWorldInteract } from '../src/player/world_interact.js';
import { readFile } from 'node:fs/promises';
import { DAVIS_RAIL, trackPoint, liveries, trainRotation, STOPS, railCamera, rideFrame, RIDE_SECONDS, FENCER, stationServices } from '../src/world/rail.js';

// Keep both ends of every modeled segment on a single streamed rail way.
const {roads}=JSON.parse(await readFile(new URL('../data/davis_chunks.json',import.meta.url),'utf8'));
const links=new Set();
for(const {kind,points} of roads) if(kind==='rail'){
  for(let i=1;i<points.length;i++){
    links.add(points[i-1]+'|'+points[i]);
    links.add(points[i]+'|'+points[i-1]);
  }
}
for(let i=1;i<DAVIS_RAIL.length;i++)
  assert(links.has(DAVIS_RAIL[i-1]+'|'+DAVIS_RAIL[i]),'Missing Davis track segment '+i);
for(let d=-150;d<150;d++){
  const a=trackPoint(STOPS[0],d), b=trackPoint(STOPS[0],d+1);
  assert(Math.abs(Math.hypot(a.x-b.x,a.z-b.z)-1)<.01,'Train jumps at offset '+d);
}
const fleet=trainRotation();
assert.equal(liveries.length,3);
for(let i=0;i<liveries.length;i++){
  assert.equal(fleet.index,i);
  assert(fleet.pass(34.5,false)>148);
  assert.equal(fleet.pass(90,true),0);
  assert.equal(fleet.index,i,'waiting train changed paint');
  assert(fleet.pass(.5,false)<-148);
}
assert.equal(fleet.index,0);
for(const next of [1,2,0]){
  fleet.next();
  assert.equal(fleet.index,next);
}
console.log('Three liveries rotate on passes and return trips, with stable platform paint');

const interaction=createWorldInteract({bus});
const boards=[];
bus.on('rail:board',d=>boards.push(d.from));
for(const from of [0,1]) {
  bus.emit('player:move',STOPS[from]);
  interaction.update(.016);
  bus.emit('input:interact',{down:true});
  bus.emit('input:interact',{down:false});
  const start=rideFrame(from,0), end=rideFrame(from,RIDE_SECONDS);
  assert.equal(start.z,STOPS[from].track);
  assert.equal(end.z,STOPS[1-from].track);
  assert.equal(end.x,STOPS[1-from].x);
  assert(end.done);
  for(let t=0;t<=RIDE_SECONDS;t+=.05) {
    const frame=rideFrame(from,t);
    const {eye,target}=railCamera(frame.x,frame.z);
    assert([...eye,...target].every(Number.isFinite));
    // The train should separate the camera from the station at both ends.
    assert((eye[2]-frame.z)*(target[2]-frame.z)<0);
  }
}
assert.deepEqual(boards,[0,1]);
interaction.dispose();

const original=SPOTS.length;
const services=stationServices(SPOTS);
services.load();
services.load();
assert.equal(SPOTS.length,original+2);
const wallet=createWallet({bus,storage:null});
wallet.own('BOLT_CUTTERS');
const crime=createCrime({bus,wallet,rng:()=>.95});
function hold(seconds) {
  crime.setInteract(true);
  for(let i=0;i<seconds*20;i++) crime.update(.05);
  crime.setInteract(false);
  crime.update(.05);
}
bus.emit('time:tick',{hourFloat:2.2,isRobberyWindow:true});
bus.emit('player:move',SPOTS.find(s=>s.kind==='BIKE_RACK'));
hold(4);
assert(wallet.unbankedLoot>0);
bus.emit('player:move',SPOTS.find(s=>s.kind==='REGISTER'));
hold(1.4);
hold(9.5);
assert.equal(crime.heist?.phase,'CARRYING');
const total=wallet.aggieBucks+wallet.unbankedLoot;
bus.emit('player:move',FENCER);
hold(3.3);
assert(!crime.heist && wallet.unbankedLoot>0);
hold(1.7);
assert.equal(wallet.aggieBucks,total);
assert.equal(wallet.unbankedLoot,0);
hold(4);
assert.equal(wallet.aggieBucks,total);
crime.dispose();
services.unload();
assert.equal(SPOTS.length,original);
console.log('Both boarding prompts, rail endpoints, bike and register payouts, and cleanup passed');
