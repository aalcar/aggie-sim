import * as THREE from 'three';
import { batchArchitecture } from './architecture.js';
import { SAC, FENCER, STOPS } from './rail.js';

// I Street and 5th Street facade study. The platform is brought closer to the
// forecourt so the player can see the return train from the ticket board.
export function buildSacramento(root,{box,cyl,mats:m,geo,material,collide,sign,disposables}) {
  const group=new THREE.Group();
  group.name='Sacramento Valley Station';
  group.position.set(SAC.x,0,SAC.z);
  root.add(group);
  const brick=material(new THREE.MeshStandardMaterial({color:0xb46449}));
  const stone=m.stuccoTrim, bronze=m.woodLight;
  const glass=material(new THREE.MeshStandardMaterial({color:0x294354,roughness:.24,emissive:0x392914}));
  function solid(x,z,w,d,h,mat) {
    box(group,w,h,d,x,h/2,z,mat);
    collide(SAC.x+x,SAC.z+z,w,d,'SAC_STATION',h);
  }
  box(group,360,.2,240,0,-.12,0,m.concrete);
  box(group,162,.1,44,0,.01,21,stone);
  box(group,160,.08,12,0,.04,45,m.concrete);
  for(const x of [-80,80]) solid(x,19,1,116,1.1,m.steel);
  for(const z of [-39,76]) solid(0,z,161,1,1.1,m.steel);
  for(const z of [51.15,52.85]) box(group,310,.15,.15,0,.09,z,m.steel);
  for(let x=-145;x<146;x+=2) box(group,.3,.11,3,x,.04,52,m.wood);
  // Recessed steel sash, transoms, radiating fanlights and stone keystones.
  const fan=geo(new THREE.CircleGeometry(2.3,32,0,Math.PI));
  const rim=geo(new THREE.TorusGeometry(2.44,.17,6,36,Math.PI));
  function bay(x,arched) {
    const z=arched ? 11.1 : 8.1;
    const top=arched ? 10.6 : 8.6;
    const width=arched ? 4.6 : 2.8;
    box(group,width,top-1,.23,x,(top+1)/2,z,glass);
    for(let i=-2;i<=2;i++) box(group,.085,top-1,.12,x+i*width/4,(top+1)/2,z+.17,bronze);
    for(let y=1;y<=top;y+=1.55) box(group,width,.09,.1,x,y,z+.21,bronze);
    if (!arched) return;
    for(const [shape,mat] of [[fan,glass],[rim,brick]]) {
      const mesh=new THREE.Mesh(shape,mat);
      mesh.position.set(x,top,z+.13);
      group.add(mesh);
    }
    for(let i=-3;i<=3;i++) {
      const a=i*Math.PI/8;
      box(group,.07,2.3,.08,x-Math.sin(a)*1.15,top+Math.cos(a)*1.15,z+.22,bronze).rotation.z=a;
    }
    box(group,.65,.7,.6,x,13.15,z+.2,stone);
    box(group,5.6,.18,2.4,x,3.55,z+1,m.wood);
    for(const s of [-1,1]) {
      box(group,.38,10.6,.62,x+s*2.48,5.3,z+.1,brick);
      box(group,1.51,3,.2,x+s*.8,1.54,z+.3,m.darkMetal);
      box(group,1.28,2.15,.08,x+s*.8,1.9,z+.44,glass);
      box(group,.065,.58,.1,x+s*.16,1.42,z+.52,bronze);
    }
  }
  solid(0,0,57,22,16,brick);
  box(group,57.4,1.1,22.3,0,.55,0,stone);
  for(let i=-2;i<=2;i++) bay(i*11,true);
  for(let i=-35;i<=35;i++) box(group,.46,.55,.62,i*.8,14.06,11.1,bronze);
  for(const y of [14.5,16]) box(group,58,.24,23,0,y,0,stone);
  sign(group,'SOUTHERN  ·  PACIFIC  ·  LINES',0,15.24,11.1,19,1.16,true);
  for(const [i,line] of ['SACRAMENTO','VALLEY','STATION'].entries()) {
    sign(group,line,0,8.2-i*.86,11.5,4.35,.79,false);
  }
  for(const side of [-1,1]) {
    solid(44*side,0,31,16,11,brick);
    box(group,31,1.1,16.25,44*side,.55,0,stone);
    for(const y of [9.7,11]) box(group,31.35,.18,16.55,44*side,y,0,stone);
    for(let i=0;i<5;i++) {
      const x=side*(32+i*6);
      bay(x,false);
      for(let j=-2;j<=2;j++) box(group,.18,.96,.13,x+j*.43,10.34,8.08,stone);
    }
    for(let i=0;i<4;i++) {
      const x=side*(7+i*14);
      cyl(group,.1,.15,4.8,x,2.4,17,m.darkMetal);
      cyl(group,.19,.32,.64,x,5,17,m.windowWarm);
      box(group,.53,.15,.53,x,5.36,17,m.darkMetal);
    }
    for(let i=0;i<11;i++) box(group,.11,.02,6,side*(24+i*3),.085,30,m.white);
  }
  // Vendor in a gold beanie at the west end of the forecourt.
  const fx=FENCER.x-SAC.x, fz=FENCER.z-SAC.z;
  solid(fx,fz-1.55,4,1,1,m.wood);
  box(group,4.2,.12,1.2,fx,1.04,fz-1.55,bronze);
  box(group,.8,.84,.48,fx,1.36,fz-2.16,m.navy);
  box(group,.52,.53,.5,fx,2.02,fz-2.16,bronze);
  box(group,.59,.25,.56,fx,2.31,fz-2.16,m.gold);
  for(const s of [-1,1]) {
    box(group,.22,.2,.85,fx+.43*s,1.28,fz-1.85,m.navy);
    box(group,.075,.07,.06,fx+.12*s,2.05,fz-1.89,m.darkMetal);
    box(group,.12,3.55,.12,fx+s*1.92,1.8,fz-2,m.steel);
  }
  sign(group,'AMTRAK FENCE',fx,3.32,fz-1.9,4.6,.87,false);
  sign(group,'BIKES  +  REGISTERS',fx,.56,fz-1.02,3.7,.57,false);
  batchArchitecture(group,disposables);
  const stopBoards=[];
  for(const [i,stop] of STOPS.entries()) {
    const board=new THREE.Group();
    board.position.set(stop.x,0,stop.z);
    root.add(board);
    for(const s of [-1,1]) box(board,.1,3.6,.1,3.5*s,1.8,0,m.steel);
    const text=i===0?'AMTRAK   →   SACRAMENTO':'AMTRAK   →   DAVIS';
    sign(board,text,0,3.45,0,7.3,1,false);
    const ring=new THREE.Mesh(geo(new THREE.RingGeometry(2.8,3,48)),m.neonGold);
    ring.rotation.x=-Math.PI/2;
    ring.position.y=.13;
    board.add(ring);
    batchArchitecture(board,disposables);
    stopBoards.push({group:board,x:stop.x,z:stop.z});
  }
  return {stationGroup:group,stopBoards};
}
