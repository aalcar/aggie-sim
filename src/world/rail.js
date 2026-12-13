import { CAMPUS_LANDMARKS, latLonToWorld } from '../../contracts/WORLD_CONTRACT.js';

const depot = CAMPUS_LANDMARKS.AMTRAK_DEPOT;
export const DAVIS = latLonToWorld(depot.lat, depot.lon);
// Davis Station footprint from data/davis.json. Its long axis points SSW
// and the front arcade faces across the Woodland branch toward downtown.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/100612/42425
// https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=38.54362,-121.73798&heading=110
export const DEPOT_POSE = {x:1018.4, z:-169.1, yaw:Math.atan2(-10.7,-6.1)};

// Rotate the depot's local ground-floor geometry for gameplay and map audits.
export function depotBox(x,z,w,d) {
  const c=Math.cos(DEPOT_POSE.yaw),s=Math.sin(DEPOT_POSE.yaw);
  const cx=DEPOT_POSE.x+c*x+s*z, cz=DEPOT_POSE.z-s*x+c*z;
  const footprint=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>
    [cx+(c*u*w+s*v*d)/2,cz+(-s*u*w+c*v*d)/2]);
  return {cx,cz,width:Math.abs(c*w)+Math.abs(s*d),depth:Math.abs(s*w)+Math.abs(c*d),footprint};
}

// Station-side main taken from the same OSM ways as the world rail ribbons.
// Keep the approach available before chunks stream in and for the fallback map.
export const DAVIS_RAIL = [
  [871.2,28.2],[890.8,2.4],[910.7,-22.9],[927.3,-43.4],[944.6,-64.1],
  [946.8,-66.5],[965.9,-86.4],[985.1,-105.5],[1000.1,-119.6],[1015.1,-132.4],
  [1024.9,-140.6],[1037.9,-150.8],[1056.6,-164.4],[1070.8,-174.2],[1074.3,-176.7],
  [1093.3,-189],[1113.5,-201.3],[1135.7,-213.3],[1157.4,-225],[1173.8,-232.7],
  [1178.7,-235],[1180,-235.6],[1185,-237.8],
];
const platform = 10;
const distances = [0];
for(let i=1;i<DAVIS_RAIL.length;i++){
  const [x,z]=DAVIS_RAIL[i], [px,pz]=DAVIS_RAIL[i-1];
  distances.push(distances[i-1]+Math.hypot(x-px,z-pz));
}
export const SAC = latLonToWorld(38.58452, -121.50094);
export const STOPS = [
  { x:DAVIS_RAIL[platform][0], z:-147, name:'Davis', track:DAVIS_RAIL[platform][1], exit:-147 },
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

// Distance along the centerline, measured from the boarding point. Sampling
// both truck centers lets each car turn smoothly across polyline joins.
export function trackPoint(stop,offset) {
  if(stop===STOPS[1]) return {x:stop.x+offset,z:stop.track};
  if(offset===0) return {x:stop.x,z:stop.track};
  const d=distances[platform]+offset;
  let i=1;
  while(i<distances.length-1 && distances[i]<d) i++;
  const t=(d-distances[i-1])/(distances[i]-distances[i-1]);
  const [x,z]=DAVIS_RAIL[i-1], [nx,nz]=DAVIS_RAIL[i];
  return {x:x+(nx-x)*t,z:z+(nz-z)*t};
}

// Use the same animation for the consist and the passenger camera. Cut between
// the two station sets at full speed, then decelerate onto the destination track.
export function rideFrame(from,elapsed) {
  const progress = Math.min(1,Math.max(0,elapsed/RIDE_SECONDS));
  const departing = progress<.5;
  const station = STOPS[departing ? from : 1-from];
  const direction = from===0 ? 1 : -1;
  const u = departing ? progress*2 : (1-progress)*2;
  const offset=direction*(departing ? 1 : -1)*64*u*u;
  return {...trackPoint(station,offset),offset,direction,done:progress>=1};
}

// Frame the actual landmark groups in the live scene. Davis has a narrow
// trackside arcade, while Sacramento has a deep forecourt beyond the platform.
export function railCamera(x,z) {
  const sac=Math.abs(x-SAC.x)<150;
  if(sac) return {eye:[x-19,15,z+29],target:[x+(SAC.x-x)*.32,5,z-14]};
  // From the southeast across both mains, looking back toward the depot.
  return {eye:[x+25,14,z+11],target:[x-5,4,z-6]};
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
