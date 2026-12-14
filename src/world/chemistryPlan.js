// UC Chemistry and Annex survey grid. Internal distances are estimates.
export const chemistry={x:-183,z:395.39,yaw:.22};
const c=Math.cos(.22),s=Math.sin(.22);
export function chemLocal(x,z){
  const u=x-chemistry.x,v=z-chemistry.z;
  return [u*c-v*s,u*s+v*c];
}
export function chemWorld(x,z){
  return [chemistry.x+c*x+s*z,chemistry.z-s*x+c*z];
}
export const rear=1.87, lobbyLevel=1.24;
export const chemTier=j=>(11-j)*.17;
export function chemFloor(x,z){
  const [u,v]=chemLocal(x,z);
  if(u>=10 && u<=23 && v<=0 && v>=-18.5){
    if(v> -2.4) return rear;
    return chemTier(Math.min(11,Math.floor((-v-2.4)/1.04)));
  }
  if(u>=4 && u<=8 && v>=-19 && v< -8)
    return .17*Math.min(11,Math.floor((v+19)/.54)+1);
  if(u>=4 && u<=8 && v>=-8 && v<=17.5) return rear;
  if(u>=8 && u<=34 && v>=0 && v<=4) return rear;
  if(u>=30 && u<=34 && v>4 && v<15) return Math.min(rear,(15-v)*.17);
  if(v>=6.5 && v<=17.5){
    if(u>=-10.2 && u<4) return lobbyLevel+Math.max(0,u-2)*(rear-lobbyLevel)/2;
    if(u>=-14.2 && u< -10.2 && Math.abs(v-12)<3) return .155*(1+Math.floor((u+14.2)*2));
  }
  return 0;
}
// Keep the render mesh out of the basement without lowering player contact.
export function underStudy(x,z){
  const [u,v]=chemLocal(x,z);
  return Math.abs(u+4)<5.2 && Math.abs(v-12)<5.2;
}
// Ground-storey apertures only. Preserve the upper floors, roofs and labs.
export function chemOpening(id,x,z){
  const [u,v]=chemLocal(x,z);
  if(id===579){
    if(Math.abs(v+19)<.2 && u<8) return [6,-19,3.3];
    if(Math.abs(u+10.2)<.2 && v>10 && v<26) return [-10.2,12,3.1];
  }
  if(Math.abs(u-54.68)<.2 && Math.abs(v-42.6)<.2) return [54.68,42.6,3.8];
  if(id===580 && Math.abs(u-67.87)<.2 && v>54 && v<70) return [67.87,56,3.4];
  return null;
}
