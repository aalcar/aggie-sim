import { CAMPUS_LANDMARKS,latLonToWorld,WORLD_ORIGIN } from '../../contracts/WORLD_CONTRACT.js';

export async function loadCampus() {
  const response=await fetch(new URL('../../data/campus.json',import.meta.url));
  if(!response.ok) throw Error('UC Davis map HTTP '+response.status);
  return response.json();
}

export function bounds({footprint}) {
  const xs=footprint.map(p=>p[0]), zs=footprint.map(p=>p[1]);
  const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...zs),bottom=Math.max(...zs);
  return {left,right,top,bottom,x:(left+right)/2,z:(top+bottom)/2};
}

/**
 * @param {any[]} records
 * @param {any} [base] parsed chunk JSON to merge into
 */
export function campusChunks(records,base=null) {
  const chunks=base?.chunks ?? {};
  // Replace placeholder campus blocks. Retain downtown and the game road network.
  for(const chunk of Object.values(chunks)) {
    chunk.buildings=chunk.buildings.filter(b=>b.x>400);
  }
  const reserved=Object.values(CAMPUS_LANDMARKS).map(l=>({
    ...latLonToWorld(l.lat,l.lon),radius:({
      MU_SPAWN:18,SHIELDS_LIBRARY:24,SILO_CASINO:19,TERCERO_COWS:27,
      DEATH_STAR:38,ARBORETUM_FENCE:12,AMTRAK_DEPOT:16,
    })[l.id],
  }));
  const size=WORLD_ORIGIN.chunkSizeMeters;
  for(const b of records) {
    const {x,z,left,right,top,bottom}=bounds(b);
    if(base && reserved.some(p=>p.x+p.radius>=left && p.x-p.radius<=right &&
      p.z+p.radius>=top && p.z-p.radius<=bottom)) continue;
    const cx=Math.floor(x/size),cz=Math.floor(z/size);
    const chunk=chunks[cx+','+cz]??={cx,cz,buildings:[]};
    chunk.buildings.push(b);
  }
  return {...base,chunks,chunkSize:size,campusOnly:!base};
}
