import {chemFloor} from './chemistryPlan.js';
// North midpoint of Roessler and east midpoint of Bainer from the UC survey.
export const rock={x:-177.27,z:335,yaw:.221};
export const rockTier=row=>(16-row)*.185;
export const rockPitch=1.1;
export const roessler={x:-204.965,z:521.935,yaw:.2225};
import {bainerEast,galleryFloor} from './lobbyShells.js';
export {bainerEast};
function local(origin,x,z){
  const c=Math.cos(origin.yaw),s=Math.sin(origin.yaw);
  return [(x-origin.x)*c-(z-origin.z)*s,(x-origin.x)*s+(z-origin.z)*c];
}

// The walk wraps the ivy berm, then turns into the west landing at row 10.
const curve=5.5*Math.PI/2;
export const rampLength=10+curve+11;
export function rampPoint(t){
  if(t<=10) return [-6-t,-10.5,-Math.PI/2];
  if(t<=10+curve){
    const a=(t-10)/5.5;
    return [-16-5.5*Math.sin(a),-5-5.5*Math.cos(a),a-Math.PI/2];
  }
  return [-21.5,t-15-curve,0];
}
export const tierHeight=1.65;
export const tierFloor=j=>(10-j)*.165;
export function scienceFloor(x,z,previousY=Infinity){
  if(x> -200 && x< -125 && z>365 && z<420){
    const y=chemFloor(x,z);
    if(y) return y;
  }
  if(x> -191 && x< -155 && z>328 && z<377){
    const [u,w]=local(rock,x,z);
    if(Math.abs(u)<8.5 && w>=-1.34 && w<3.36) return .156*(1+Math.floor((w+1.34)/.47));
    if(Math.abs(u)<10.45 && w>=3.36 && w<13){
      if(w<6) return 1.56;
      return 1.56+.175*Math.min(8,1+Math.floor((w-6)/.5));
    }
    if(Math.abs(u)<10.45 && w>=13 && w<13+16*rockPitch) return rockTier(Math.floor((w-13)/rockPitch));
  }
  if(x< -449 && x> -483 && z>539 && z<559){
    const floor=galleryFloor(x,z);
    // Walking underneath the elevated gallery must not snap you upstairs.
    return floor<=previousY+.38 ? floor : 0;
  }
  if(x< -269 || x> -172 || z<478 || z>555) return 0;
  const [a,v]=local(bainerEast,x,z);
  if(Math.abs(a)<2.58 && v< -5.635 && v> -12){
    const h=1.44+.165*Math.min(12,Math.ceil((-5.635-v)/.33));
    if(h<=previousY+.38) return h;
  }
  if(Math.abs(a)<17.9 && v> -12 && v<=5.5) return 1.44;
  if(Math.abs(a)<5.4 && v>5.5 && v<9.1) return Math.ceil((9.1-v)/.4)*.16;
  const [u,w]=local(roessler,x,z);
  if(w< -12 || w>20) return 0;
  if(u< -6 && w<6){
    let t,offset;
    if(u>=-16){t=-6-u;offset=w+10.5;}
    else if(w< -5){
      t=10+5.5*Math.atan2(-16-u,-5-w);
      offset=Math.hypot(u+16,w+5)-5.5;
    }else{t=15+curve+w;offset=u+21.5;}
    if(Math.abs(offset)<1.46) return .045+t*tierHeight/rampLength;
  }
  if(u>=-22.96 && u<=-11 && w>=6 && w<=9) return tierHeight;
  if(Math.abs(u)<11.5){
    if(w>=2 && w<7) return Math.min(10,Math.ceil((w-2)*2))*.165;
    if(w>=7 && w<9) return tierHeight;
    if(w>=9 && w<19) return tierFloor(Math.floor(w-9));
  }
  return 0;
}
