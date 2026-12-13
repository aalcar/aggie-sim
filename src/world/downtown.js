import { frontage } from './storefronts.js';
import { patio } from './patio.js';
import * as THREE from 'three';
import { batchArchitecture } from './architecture.js';

// Shops face local -X. Leave the center aisle open from the street to the till.
// The game fixes both interaction points, so each interior has a shallow plan.
export function shop(group,id,theme,{box,mats:m,collide,glass}) {
  const pizza=id==='WOODCHUCKS_PIZZA', pub=id==='WUNDERPUB', cafe=id==='MUSHKAS_CAFE';
  const half=frontage[id]/2;
  const top=pub?10.2:pizza?6.6:cafe?8.8:5.9;
  const wall=theme.wallMat, trim=theme.trimMat;
  const yaw=group.rotation.y || 0, cy=Math.cos(yaw), sy=Math.sin(yaw);
  const part=(x,y,z,w,h,d,mat)=>box(group,w,h,d,x,y,z,mat);
  function solid(x,z,w,d,h,mat) {
    part(x,h/2,z,w,h,d,mat);
    collide(group.position.x+cy*x+sy*z,group.position.z-sy*x+cy*z,w,d,'STORE_'+id,h,yaw);
  }
  part(2.35,.06,0,7.7,.12,half*2,m.stuccoTrim);
  solid(6.05,0,.3,half*2,4,wall);
  part(2.35,(top+4)/2,0,7.7,top-4,half*2,wall);
  part(2.35,top,0,8,.23,half*2+.15,m.stuccoTrim);
  part(2.35,top+.13,0,7.3,.1,half*2-.5,m.concreteDark);
  part(4,top+.49,2,1.5,.66,2,m.steel);
  for(const y of [4.05,top-.32,top+.1]) part(-1.65,y,0,.46,.17,half*2,m.stuccoTrim);
  for(const side of [-1,1]) {
    solid(2.35,side*(half-.15),7.7,.3,4,wall);
    const span=half-1.25, mid=side*(half+1.25)/2;
    solid(-1.37,mid,.26,span,.62,trim);
    part(-1.37,2.26,mid,.055,3.23,span,glass);
    for(let i=0;i<=3;i++) part(-1.4,2,side*(1.25+i*span/3),.22,4,.12,m.darkMetal);
    part(-1.4,3.14,mid,.22,.13,span,m.darkMetal);
    part(-1.5,top/2,side*(half-.24),.52,top,.48,wall);

    if(top>8) {
      for(const z of cafe?[1.6]:[1.28,half-1.6]) {
        part(-1.56,7.28,z*side,.16,2.16,1.65,m.windowWarm);
        for(const y of [6.16,8.4]) part(-1.69,y,z*side,.32,.16,1.96,m.stuccoTrim);
        part(-1.68,7.28,z*side,.08,2.16,.09,m.stuccoTrim);
        part(-1.68,7.65,z*side,.08,.09,1.65,m.stuccoTrim);
      }
    }
    // Dining booths along the side walls and pendant lights.
    const z=side*(half-(cafe?1.1:1.65));
    for(const x of [.1,3.54]) {
      solid(x,z,.92,1.42,.85,m.woodLight);
      for(const s of [-1,1]) {
        solid(x+s*.91,z,.62,1.5,.57,trim);
        part(x+s*1.16,.84,z,.12,.64,1.5,trim);
      }
      part(x,3.51,z,.045,.97,.045,m.darkMetal);
      part(x,3,z,.54,.16,.54,m.neonGold);
    }
    for(let j=0;j<3;j++) {
      part(5.67,1.18+j*.52,side*2.1,.46,.08,2.6,m.wood);
      for(let k=0;k<6;k++) part(5.66,1.38+j*.52,side*(1.1+k*.39),.18,.32,.19,
        [m.pubGreen,m.terracotta,m.stuccoTrim][(j+k)%3]);
    }
  }
  part(-1.46,3.16,0,.22,.13,2.5,trim);
  solid(1.38,0,.94,3.5,1.04,trim);
  part(1.38,1.06,0,1.1,.09,3.68,m.woodLight);
  const count=pizza?14:10;
  for(let i=0;i<count;i++) {
    const z=(i+.5-count/2)*2*half/count;
    const cloth=i%2||pub?theme.awningA:theme.awningB;
    part(-2.46,3.69,z,2.06,.11,2*half/count,cloth).rotation.z=.24;
    part(-3.45,3.31,z,.09,.28,2*half/count,cloth);
  }
}

// The pedestrian section follows the surveyed G Street bearing between 2nd
// and 3rd. Keep a clear central promenade between the two dining terraces.
export function plaza(root,{box,cyl,geo,mats:m,collide,disposables,label,ground}) {
  const block=new THREE.Group();
  block.name='G Street • Second to Third';
  block.position.set(900,ground(900,-289),-289);
  block.rotation.y=.216;
  root.add(block);
  const part=(x,y,z,w,h,d,mat)=>box(block,w,h,d,x,y,z,mat);
  const obstacle=(x,z,w,d)=>{
    const p=block.localToWorld(new THREE.Vector3(x,0,z));
    collide(p.x,p.z,w,d,'G_STREET');
  };
  part(0,.024,0,24,.1,65,m.concrete);
  for(const x of [-10,-4,4,10]) part(x,.083,0,.32,.014,65,m.terracotta);
  for(let z=-32;z<=32;z+=2) part(0,.082,z,20,.012,.042,m.concreteDark);
  const names=['PAPER MOON','THE RECORD ROOM','OLIVE & FIG','CYCLE WORKS'];
  for(let i=0;i<4;i++) {
    const z=i*12-24, h=[9,5.4,10,6,8.6][i];
    const facade=[m.stucco,m.brick,m.terracotta,m.stuccoTrim,m.brick][i];
    const trim=[m.pubGreen,m.espresso,m.navy,m.hotRed,m.wood][i];
    part(-19.5,h/2,z,12,h,11.99,facade);
    part(-19.5,h,z,12.55,.3,12,m.stuccoTrim);
    part(-19.5,h+.17,z,11.5,.1,11.4,m.concreteDark);
    part(-13.4,4.98,z,.42,.16,12,m.stuccoTrim);
    for(let j=-5;j<=5;j+=2) {
      for(const x of [-15,-18,-21,-24]) obstacle(x,z+j,3.16,2.2);
    }
    for(const side of [-1,1]) {
      const center=z+side*3.25;
      part(-13.42,1.88,center,.17,2.74,4.48,m.windowWarm);
      for(let j=-2;j<=2;j++) part(-13.28,1.88,center+j*1.08,.17,2.78,.08,trim);
      part(-13.24,2.72,center,.14,.11,4.5,trim);
      part(-13.26,.48,center,.34,.32,4.64,trim);
      part(-13.32,2.43,z+side*5.7,.45,4.86,.52,facade);
      if(h>8) for(const off of [1.38,4.13]) {
        part(-13.4,6.8,z+side*off,.22,2.35,1.68,m.windowWarm);
        part(-13.24,6.8,z+side*off,.1,2.4,.09,m.stuccoTrim);
        part(-13.24,7.24,z+side*off,.1,.1,1.8,m.stuccoTrim);
        part(-13.26,5.61,z+side*off,.43,.17,2,m.stuccoTrim);
      }
    }
    part(-13.36,1.56,z,.28,3.12,1.96,trim);
    for(const side of [-1,1]) part(-13.19,1.74,z+side*.45,.1,2,.72,m.windowWarm);
    part(-12.48,3.5,z,2.22,.15,11.3,trim).rotation.z=-.23;
    part(-11.4,3.13,z,.1,.26,11.3,trim);
    label(block,names[i],-13.2,4.34,z);
  }
  for(const side of [-1,1]) {
    const x=side*6.6;
    for(const z of [-24,-12,0,12,24]) {
      if(side>0 && z>=0) continue;
      part(x,.14,z,4.4,.15,10.8,m.stuccoTrim);
      for(const dz of [-3,0,3]) {
        part(x,1,z+dz,1.72,.12,.86,m.woodLight);
        part(x,.58,z+dz,.23,.85,.23,m.darkMetal);
        obstacle(x,z+dz,1.9,2.05);
        for(const s of [-1,1]) {
          part(x,.61,z+dz+s*.84,1.66,.11,.35,m.wood);
          for(const dx of [-.64,.64]) part(x+dx,.4,z+dz+s*.84,.08,.4,.18,m.darkMetal);
        }
      }
      for(const dz of [-5,5]) {
        part(x,.55,z+dz,3.7,.76,.61,m.wood);
        part(x,1.04,z+dz,3.55,.46,.56,m.canopyGreen);
        obstacle(x,z+dz,3.6,.69);
      }
    }
  }
  for(const z of [-29,-17,-5,4,24]) {
    for(const x of [-9,9]) {
      part(x,3,z,.14,6,.14,m.darkMetal);
      obstacle(x,z,.2,.2);
    }
    for(let i=-9;i<9;i++) {
      const y=5+i*i/81, slope=(2*i+1)/81;
      part(i+.5,y+slope/2,z,Math.hypot(1,slope),.038,.04,m.darkMetal).rotation.z=Math.atan(slope);
      part(i,y-.12,z,.14,.21,.14,m.neonGold);
    }
  }
  patio(block,{box,mats:m,cyl,obstacle,geo});
  batchArchitecture(block,disposables);
  return block;
}
