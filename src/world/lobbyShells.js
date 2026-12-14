// The survey rings run from right to left across each entrance when viewed
// from outdoors. Replace only that run, keeping the roof and remaining wings.
export const kemperSouth={x:-464.925,z:552.015,yaw:.22};
export const esauWest={x:-482.305,z:241.955,yaw:.22-Math.PI/2};
export const bainerEast={x:-242.55,z:502.41,yaw:Math.PI/2+.22};
const rooms={
  618:[bainerEast,18.14,12,5.55],
  1063:[kemperSouth,17.71,17,9.6],
  1170:[esauWest,11.41,23,5]
};
export function lobbyShell(id,ring,tolerance=.12){
  if(!rooms[id]) return null;
  const [origin,half,depth,height]=rooms[id];
  const c=Math.cos(origin.yaw),s=Math.sin(origin.yaw);
  const point=(x,z)=>[origin.x+x*c+z*s,origin.z-x*s+z*c];
  function corner(x){
    const [a,b]=point(x,0);
    const distances=ring.map(([u,v])=>Math.hypot(u-a,v-b));
    const best=Math.min(...distances);
    return best<tolerance ? distances.indexOf(best) : -1;
  }
  const start=corner(half),end=corner(-half);
  if(start<0||end<0) return null;
  const edges=new Set();
  for(let i=start;i!==end;i=(i+1)%ring.length) edges.add(i);
  const cut=ring.filter((_,i)=>!edges.has(i)||i===start);
  cut.splice(cut.indexOf(ring[start])+1,0,point(half,-depth),point(-half,-depth));
  return {edges,cut,height};
}

// Stair starts at the lounge and turns towards the west gallery.
export function kemperStep(t,r=5){
  const a=t*Math.PI/2;
  return [-5+r*Math.cos(a),-7+r*Math.sin(a),-a];
}
export function galleryFloor(x,z){
  const c=Math.cos(kemperSouth.yaw),s=Math.sin(kemperSouth.yaw);
  const u=(x-kemperSouth.x)*c-(z-kemperSouth.z)*s;
  const v=(x-kemperSouth.x)*s+(z-kemperSouth.z)*c;
  if(u>=-12 && u<=-5 && v>=-4 && v<=-.46) return 4.08;
  if(u< -5 || v< -7 || Math.abs(Math.hypot(u+5,v+7)-5)>1.23) return 0;
  return .17*Math.ceil(48*Math.atan2(v+7,u+5)/Math.PI);
}
