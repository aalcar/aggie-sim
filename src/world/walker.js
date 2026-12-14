// UC Davis survey 179, local metres from the east classroom doors.
// The north wing and three south volumes share a grid rotated 12.59°.
// Elevations estimated from LMSA's post-renovation views (see B21).
import { META } from './buildings/b21_walker_hall.js';

const cream=0xe5d7be, tile=0xa35b44, steel=0x26313a, glass=0x52717e;
const cedar=0xa05f42, cladding=0xb46142, roof=0x8b9298;
export function walker(b,base,beam,face) {
  if(b.campusId!==179) return false;
  const {x,z,yaw}=META.origin, c=Math.cos(yaw), s=Math.sin(yaw);
  const point=([u,h,v])=>[x+u*c+v*s,base+h,z-u*s+v*c];
  const box=(u,h,v,w,t,d,color)=>{
    const [px,py,pz]=point([u,h,v]);
    beam(px,pz,s,c,w,t,d,py,0,color);
  };
  function panel(a,p,q,d,color) {
    face(point(a),point(p),point(q),color);
    face(point(q),point(d),point(a),color);
  }

  // Historic stucco range with hipped tile roof, ridge lights and chimney stacks.
  box(-31.5,4.55,-29.9,79,9.9,16.4,cream);
  box(-31.5,9.42,-29.9,79.45,.27,16.95,cedar);
  const l=[-63,12.8,-29.9],r=[0,12.8,-29.9];
  for(const side of [-1,1]){
    const edge=-29.9+side*8.65;
    panel([-71.4,9.55,edge],[8.4,9.55,edge],r,l,tile);
    for(let i=0;i<16;i++){
      const u=-68.9+i*5;
      for(const y of [2.4,7.05]){
        if(side>0 && y<4 && (u<-55 || u>-8 || Math.abs(u+31.5)<8)) continue;
        const v=-29.9+side*8.24;
        box(u,y,v,3.25,2.82,.16,steel);
        for(const offset of [-1,0,1]) box(u+offset,y,v+side*.1,.91,2.55,.08,glass);
        box(u,y-1.45,v,3.5,.17,.48,cream);
      }
    }
  }
  for(const end of [-71.4,8.4]) face(point([end,9.55,-38.55]),point([end,9.55,-21.25]),point([end<0?-63:0,12.8,-29.9]),tile);
  for(const u of [-54,-9]) box(u,10.6,-24,.86,4.2,.83,cream);
  for(const u of [-43,-20]) box(u,12.76,-29.9,6,.48,1.36,steel);

  // Twin low classroom gables with deeply shaded, screened glass ends.
  for(const u of [-63,0]){
    box(u,2.88,-11.14,16,6.4,21.12,cream);
    box(u,3,-.32,15.5,6.16,.56,glass);
    face(point([u-8,6.07,-.08]),point([u+8,6.07,-.08]),point([u,7.25,-.08]),glass);
    for(let i=-5;i<=5;i++) {
      const height=7.16-.21*Math.abs(i);
      box(u+1.49*i,height/2,.01,.095,height,.13,steel);
    }
    box(u,4.89,.03,15.5,.1,.14,steel);
    for(const side of [-1,1]){
      const e=u+side*8.6;
      for(const [offset,color] of [[0,cedar],[.14,roof]]){
        panel([u,7.23+offset,-21.7],[e,6+offset,-21.7],[e,6+offset,2.3],[u,7.23+offset,2.3],color);
      }
      panel([u,7.22,2.3],[e,6,2.3],[e,6.16,2.3],[u,7.38,2.3],steel);
      box(u+side*7.86,3,-10.2,.35,6.26,23.3,cream);
      for(let i=0;i<5;i++){
        const v=-2.5-i*4;
        box(u+side*8.06,2.88,v,.13,3.92,2.45,steel);
        box(u+side*8.14,2.88,v,.08,3.65,2.18,glass);
      }
      const door=u+6.1*side;
      box(door,3.05,.25,2.35,.21,1.18,steel);
      box(door,1.48,.12,1.87,2.91,.13,steel);
      box(door,1.6,.21,1.66,2.42,.08,glass);
      box(door+.68*side,1.17,.32,.08,.65,.12,cream);
    }
    for(let i=0;i<14;i++) box(u,.72+i*.232,.71,9.84,.113,.23,cedar);
    for(let i=-2;i<=2;i++) box(u+i*2.41,2.12,.56,.08,3.72,.12,steel);
    box(u,.24,.66,10.2,.48,1.24,0xaaa392);
  }

  // Bowed center lecture volume follows the surveyed arc.
  box(-31.5,3.2,-12.85,16,7,17.7,cream);
  for(let i=0;i<8;i++){
    const u=i*2-8, a=u+1;
    const v=-2.3-.025*u*u, w=-2.3-.025*(u+2)**2;
    const [px,,pz]=point([a-31.5,0,(v+w)/2]);
    const angle=yaw+Math.atan2(v-w,2);
    const strip=(h,t,d,out,color)=>beam(px,pz,Math.sin(angle),Math.cos(angle),2.08,t,d,base+h,out,color);
    strip(2,4,.17,0,cladding);
    strip(5.3,2.6,.18,0,glass);
    for(let k=0;k<9;k++) strip(4+k*.3,.14,.22,.19,cedar);
    strip(6.68,.18,2.4,-.91,roof);
  }
  // Folded timber shades over the two open courts.
  for(const mid of [-47.25,-15.75]){
    for(const side of [-1,1]){
      const end=mid+side*7.75;
      panel([mid,3.96,-12],[mid,3.96,-2],[end,5.65,-2],[end,5.65,-12],cedar);
      panel([mid,3.96,-2],[mid,4.16,-2],[end,5.85,-2],[end,5.65,-2],steel);
    }
    for(const v of [-11,-3]) box(mid,2,v,.17,4,.17,steel);
    box(mid,3.97,-7,.2,.23,10,steel);
  }
  return true;
}
