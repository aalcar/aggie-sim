import {lobbyShell} from './lobbyShells.js';
import { SPOTS } from '../crime/spots.js';
import { CAMPUS_LANDMARKS, latLonToWorld } from '../../contracts/WORLD_CONTRACT.js';

const cell = (x,z) => Math.floor(x/32)*1000 + Math.floor(z/32);
function inside(ring,x,z) {
  let result = false;
  for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const [a,b] = ring[i], [c,d] = ring[j];
    if ((b>z)!==(d>z) && x < a+(z-b)*(c-a)/(d-b)) result = !result;
  }
  return result;
}
function near(ring,x,z,r) {
  return ring.some(([a,b],i) => {
    const [c,d] = ring[(i+1)%ring.length];
    const u=c-a, v=d-b;
    const t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v || 1)));
    return (x-a-u*t)**2+(z-b-v*t)**2 < r*r;
  });
}
function hits([,,outer,holes],x,z,r) {
  if (near(outer,x,z,r)) return true;
  return inside(outer,x,z) && !holes.some(h => inside(h,x,z) && !near(h,x,z,r));
}

export function navigation(map) {
  const grid = new Map();
  const anchors = [...SPOTS,...Object.values(CAMPUS_LANDMARKS).map(l=>latLonToWorld(l.lat,l.lon))];
  // Reserve approach space at locked gameplay coordinates only in play mode.
  const lobbyIds={'Bainer Hall':618,'Kemper Hall':1063,'Katherine Esau Science Hall':1170};
  const buildings = map.buildings.map(b => {
    // The city navigation outlines are rounded and less detailed than the UC survey.
    const lobby=lobbyShell(lobbyIds[b[1]],b[2],1.2);
    if(lobby) b=[b[0],b[1],lobby.cut,...b.slice(3)];
    const xs=b[2].map(p=>p[0]), zs=b[2].map(p=>p[1]);
    const left=Math.min(...xs)-4, right=Math.max(...xs)+4;
    const top=Math.min(...zs)-4, bottom=Math.max(...zs)+4;
    const isGatehouse=!b[1] && Math.hypot((left+right)/2+630.2,(top+bottom)/2-324.3)<1.5;
    const isOpenPavilion = !b[1] && Math.hypot((left + right) * 0.5 - 470.65, (top + bottom) * 0.5 + 319.4) < 6;
    // The detailed models supply their own walls and open entries.
    if (isGatehouse || ['Chemistry Building','Chemistry Annex','Peter A. Rock Hall (Chemistry)','Sproul Hall','Student Community Center','Social Sciences & Humanities Building','Kearney Hall','Currant Hall','University Credit Union Center','Activities and Recreation Center','Unitrans','Unitrans Bus Wash','Unitrans Fuel Island'].includes(b[1]) || isOpenPavilion || anchors.some(({x,z}) => x>=left && x<=right && z>=top && z<=bottom && hits(b,x,z,3))) return [.135,...b.slice(1)];
    for (let x=left;x<right+32;x+=32) for (let z=top;z<bottom+32;z+=32) {
      const key=cell(x,z);
      if (!grid.has(key)) grid.set(key,[]);
      grid.get(key).push(b);
    }
    return b;
  });
  const [w,s,e,n]=map.bbox, min=latLonToWorld(n,w), max=latLonToWorld(s,e);
  const props=SPOTS.map((spot)=>({
    x:spot.x,z:spot.z-1.35,
    w:({COW:.7,BIKE_RACK:.8,BATHROOM:1.05})[spot.kind] || 1.8,
    d:({COW:1.16,BIKE_RACK:1.25,BATHROOM:1.05})[spot.kind] || .8,
  }));
  function blocked(x,z,includeProps=true) {
    return x<min.x || x>max.x || z<min.z || z>max.z ||
      includeProps && props.some(o=>Math.abs(o.x-x)<o.w && Math.abs(o.z-z)<o.d) ||
      Boolean(grid.get(cell(x,z))?.some(b=>hits(b,x,z,.38)));
  }
  return {map:{...map,buildings},blocked};
}
