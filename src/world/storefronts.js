import { PARODY_TARGETS, CAMPUS_LANDMARKS, latLonToWorld } from '../../contracts/WORLD_CONTRACT.js';

// Register-relative dimensions are shared by map generation, bus clearance
// checks and gameplay. The roastery has a tighter setback on Second Street.
export const frontage={
  MUSHKAS_CAFE:7, CRAZY_DEEDS:11, WUNDERPUB:12, WOODCHUCKS_PIZZA:14,
};
const rooms=Object.values(PARODY_TARGETS).map(store=>{
  const {x,z}=latLonToWorld(store.lat,store.lon);
  return {x:x+2.35,z,halfX:3.85,halfZ:frontage[store.id]/2,ceiling:2.85};
});
const library=CAMPUS_LANDMARKS.SHIELDS_LIBRARY;
const p=latLonToWorld(library.lat,library.lon);
rooms.push({x:p.x,z:p.z+16,halfX:19,halfZ:7.5,ceiling:5.3});

// Keep the chase camera inside the room and below awnings at the threshold.
export function indoorCamera(x,z,eye) {
  for(const room of rooms) {
    const dx=x-room.x,dz=z-room.z;
    if(Math.abs(dx)>room.halfX || Math.abs(dz)>room.halfZ) continue;
    const vx=eye.x-x,vz=eye.z-z;
    const fx=vx ? (room.halfX-.48-Math.sign(vx)*dx)/Math.abs(vx) : 1;
    const fz=vz ? (room.halfZ-.48-Math.sign(vz)*dz)/Math.abs(vz) : 1;
    const f=Math.max(0,Math.min(1,fx,fz));
    eye.set(x+vx*f,Math.min(room.ceiling,1.7+(eye.y-1.7)*f),z+vz*f);
    break;
  }
}
