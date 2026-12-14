import * as THREE from 'three';
import {batchArchitecture} from './architecture.js';

// OSM lift_gate coordinates, road heading, shoulder offset in metres.
const entries=[
  [270.6,110.7,.22,3.6],[-373.9,60.7,.85,3],
  [-631,303.3,-.015,4.4],[160.7,270.6,.56,4.4],
  [-48.1,-236,-.06,4.5],[84,705.5,.93,2.9],
  [-326.8,-166.8,-1.35,3],[-514.3,662.3,1.75,3],[-59.5,-225.2,-1.34,4.5],
];
export function gates(root,{box,cyl,mats:m,ground,bus,unsubs,disposables,collide,stopSign}) {
  let player,buses=[];
  unsubs.push(bus.on('player:move',p=>{player=p;}),bus.on('unitrans:update',d=>{buses=d.buses;}));
  const arms=entries.map(([x,z,yaw,r])=>{
    const group=new THREE.Group(),arm=new THREE.Group(),fixed=new THREE.Group();
    root.add(group);
    group.position.set(x,ground(x,z),z);
    group.rotation.y=yaw;
    group.add(arm,fixed);
    arm.position.set(0,1.06,r);
    box(fixed,.55,1.28,.48,0,.64,r,m.navy);
    box(fixed,.56,.19,.49,0,1.19,r,m.gold);
    collide(x+Math.sin(yaw)*r,z+Math.cos(yaw)*r,.55,.55,'GATE');
    for(const i of [-1,1]) {
      cyl(fixed,.085,.085,.9,i*.82,.45,r,m.gold);
      cyl(fixed,.09,.09,.15,i*.82,.73,r,m.white);
    }
    for(let i=0;i<10;i++) box(arm,.11,.13,r/10,0,0,-r*(i+.5)/10,i%2?m.hotRed:m.white);
    if(x===-631) {
      // The sign travels with the boom so the inbound lane stays clear.
      const sign=stopSign();
      arm.add(sign);
      sign.position.set(-.075,0,-r*.68);
      sign.rotation.y=-Math.PI/2;
      for(const side of [-1,1]) box(fixed,12,.009,.1,-2,.077,side*.17,m.gold);
      box(fixed,.32,.012,3.48,-3.8,.077,2,m.white);
      box(fixed,5,.12,23,1,.01,16,m.concrete);
      cyl(fixed,.065,.065,3,-1,1.5,16,m.steel);
      cyl(fixed,.51,.51,.1,-1,3,16,m.navy,24).rotation.z=Math.PI/2;
      box(fixed,.13,.39,.1,-1,2.91,16,m.white);
      box(fixed,.13,.11,.11,-1,3.25,16,m.white);
      box(fixed,.8,1.2,.8,-1,.6,14,m.canopyGreen);
    }
    batchArchitecture(fixed,disposables);
    batchArchitecture(arm,disposables);
    const near=p=>p && Math.hypot(p.x-x,p.z-z)<30;
    return dt=>{
      const target=near(player)||buses.some(near)?1.54:0;
      arm.rotation.x=THREE.MathUtils.clamp(target,arm.rotation.x-dt,arm.rotation.x+dt*2);
    };
  });
  return dt=>arms.forEach(move=>move(dt));
}
