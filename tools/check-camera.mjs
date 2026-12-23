import assert from 'node:assert/strict';
import {clearFraction,followDistance} from '../src/core/cameraClearance.js';

const head={x:0,y:1.5,z:0};
const eye={x:0,y:1.5,z:10};
function prism(footprint,baseY=0,topY=6,holes=[]){
  const xs=footprint.map(([x])=>x), zs=footprint.map(([,z])=>z);
  return {footprint,holes,baseY,topY,minX:Math.min(...xs),maxX:Math.max(...xs),
    minZ:Math.min(...zs),maxZ:Math.max(...zs)};
}
const square=w=>[[-w,-w],[w,-w],[w,w],[-w,w]];
const close=(a,b)=>assert(Math.abs(a-b)<1e-6,`${a} != ${b}`);

// Solids between the player and the desired camera, even when the eye
// finishes entirely beyond a thin wall or above a low roof.
const wall=prism([[-4,3],[4,3],[4,3.04],[-4,3.04]]);
const ceiling=prism(square(12),3,3.1);
const column={kind:'circle',x:0,z:2,radius:.4,baseY:0,topY:3};
close(clearFraction(head,eye,[wall]),.28);
close(clearFraction(head,eye,[column,wall]),.14);
close(clearFraction(head,eye,[wall,column]),.14);
close(clearFraction(head,{...eye,y:6.5},[ceiling]),.26);
close(clearFraction(head,{...eye,y:6.5,z:0},[ceiling]),.26);
close(clearFraction(head,eye,[ceiling]),1);
close(clearFraction(head,eye,[{minX:-1,maxX:1,minZ:2,maxZ:3,baseY:0,topY:4}]),.18);
close(clearFraction(head,eye,[prism(square(10),0,.84)]),1);

// Rotated walls, courtyards, doorways and a lens grazing a jamb.
const diagonal=prism([[-2,1],[2,5],[2,5.05],[-2,1.05]]);
close(clearFraction(head,eye,[diagonal]),(3-Math.SQRT2*.2)/10);
const court=prism(square(12),0,5,[square(4)]);
close(clearFraction(head,eye,[court]),.38);
close(clearFraction(head,{x:0,y:8,z:0},[court]),1);
const jamb=prism([[.71,2],[2,2],[2,2.2],[.71,2.2]]);
close(clearFraction(head,eye,[jamb]),1);
close(clearFraction({...head,x:.6},{...eye,x:.6},[jamb]),.18);
close(clearFraction(head,eye,[]),1);

// Camera must snap in on first contact, then ease out at the same rate
// irrespective of frame rate, without overshooting the unobstructed orbit.
close(followDistance(15,.6,1/60),.6);
function recover(fps){
  let length=.6;
  for(let i=0;i<fps;i++) length=followDistance(length,10,1/fps);
  return length;
}
close(recover(30),recover(120));
assert(recover(60)>9.95 && recover(60)<10);
console.log('Camera clearance, doorway, courtyard and zoom recovery checks passed.');
