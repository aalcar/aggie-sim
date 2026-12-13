import { CAMPUS_LANDMARKS, latLonToWorld } from '../../contracts/WORLD_CONTRACT.js';

const depot = CAMPUS_LANDMARKS.AMTRAK_DEPOT;
export const DAVIS = latLonToWorld(depot.lat, depot.lon);
export const SAC = latLonToWorld(38.58452, -121.50094);
export const STOPS = [
  { ...DAVIS, name:'Davis', track:DAVIS.z-26, exit:DAVIS.z+1 },
  { x:SAC.x, z:SAC.z+44, name:'Sacramento Valley Station', track:SAC.z+52, exit:SAC.z+36 },
];
export const FENCER = {x:SAC.x-13,z:SAC.z+34};
export const RIDE_SECONDS = 6;
export const liveries=['Capitol Corridor · California Cars','California Zephyr','Pacific Surfliner'];

// An approaching player holds the current train at the platform. The next
// pass or return service rotates the paint only after the ride is over.
export function trainRotation(){
  let index=0,phase=0;
  function select(i){
    index=i%liveries.length;
    phase=0;
  }
  return {
    get index(){return index;},
    select,
    next(){select(index+1);},
    pass(dt,waiting){
      if(waiting) return 0;
      phase+=dt;
      if(phase>=35){
        index=(index+Math.floor(phase/35))%liveries.length;
        phase%=35;
      }
      return (phase/35-.5)*310;
    },
  };
}

// Use the same animation for the consist and the passenger camera. Cut between
// the two station sets at full speed, then decelerate onto the destination track.
export function rideFrame(from,elapsed) {
  const progress = Math.min(1,Math.max(0,elapsed/RIDE_SECONDS));
  const departing = progress<.5;
  const station = STOPS[departing ? from : 1-from];
  const direction = from===0 ? 1 : -1;
  const u = departing ? progress*2 : (1-progress)*2;
  return {x:station.x+direction*(departing ? 1 : -1)*64*u*u,
    z:station.track, direction, done:progress>=1};
}

// Frame the actual landmark groups in the live scene. Davis has a narrow
// trackside arcade, while Sacramento has a deep forecourt beyond the platform.
export function railCamera(x,z) {
  const sac=Math.abs(x-SAC.x)<150;
  const stop=STOPS[sac?1:0];
  const focus=x+(stop.x-x)*.32;
  return {
    eye:[x+(sac?-19:16),sac?15:12,z+(sac?29:-24)],
    target:[focus,sac?5:4,z+(sac?-14:6)],
  };
}

// Scope the two interaction points to the station level. The shared spot
// registry drives both the minimap and the existing hold-E payout handlers.
export function stationServices(spots) {
  const services=['FENCE','CHOP'].map((kind)=>Object.assign({}, FENCER, {
    kind,id:'SAC_'+kind,radius:4,name:'Amtrak Fence',
  }));
  return {
    load() {
      for(const service of services) {
        if(!spots.some(s=>s.id===service.id)) spots.push(service);
      }
    },
    unload() {
      for(const service of services) {
        const index=spots.indexOf(service);
        if(index>=0) spots.splice(index,1);
      }
    },
  };
}
