// B50's front entrance faces east. Local X follows the long axis toward
// the ARC. Dimensions follow the clipped corners of campus survey 937.
// https://ces.ucdavis.edu/sites/g/files/dgvnsk1856/files/styles/sf_landscape_16x9/public/media/images/University%20Credit%20Union%20Center.jpg
import {markings} from './athletics.js';
export function arena(kit){
  const {box,cyl,sign}=kit, solid={solid:true}, z=-38.5;
  box(66,.1,77,0,.02,z,'concrete');
  box(94,.1,46,0,.02,z,'concrete');
  box(67,1,77,0,12,z,'concrete');
  box(96,1,46,0,12,z,'concrete');
  box(91,4.5,55,0,14,z,'concreteDark');
  box(92,.36,56,0,16.42,z,'white');
  for(let j=-5;j<=5;j++){
    box(90,.29,.27,0,16.74,z+j*5,'steel');
    box(.36,2.51,57,8*j,10.63,z,'steel');
    for(const u of [-15,0,15]) box(3,.18,.6,j*8,9.32,z+u,'windowWarm');
  }
  for(const d of [-1,1]){
    box(.46,12,46,47.4*d,6,z,'concreteDark',solid);
    for(const s of [-1,1]){
      box(.4,12,5.65,33.3*d,6,z+s*35.5,'concrete',solid);
      box(5,12,.46,44.75*d,6,z+s*23,'concrete',solid);
      box(13.74,12,.49,37.9*d,6,z+s*27.94,'concrete',{ry:s*d*Math.PI/4,solid:true});
    }
    for(let i=-5;i<=5;i++) box(.25,11,.34,47.72*d,5.5,z+i*4,'steel');
    for(let j=-5;j<=5;j++){
      const x=j*6;
      // Keep the two front concourse openings clear beside the trophy plaza.
      const opening=d===1&&Math.abs(j)===2;
      const face=z+38.35*d;
      if(!opening) box(6,3.5,.25,x,1.75,face,'glass',solid);
      box(.38,11.68,.54,x-3,5.84,face,'concrete',solid);
      box(6,1.2,.57,x,4.08,face,'stucco');
      box(6,2.44,.16,x,5.9,face,'glass');
      box(6,4.66,.53,x,9.36,face,'concrete');
      box(6,.17,1.4,x,7.13,face+d*.4,'white');
      for(let i=-1;i<=1;i++) box(.085,2.4,.23,x+1.5*i,5.9,face,'steel');
      if(opening) sign('ENTRANCE','',4,.67,x,3.97,face+.33,{bg:'#142f49'});
    }
    // Retractable seating with a full-width circulation aisle behind.
    for(let i=0;i<15;i++){
      const h=.39+i*.39;
      for(const s of [-1,1]){
        box(18,h,.86,s*10,h/2,z+d*(11+i*.86),'navy',solid);
        box(18,.19,.47,s*10,h+.08,z+d*(11+i*.86),'steel');
      }
      box(.86,h,21,d*(19+i*.86),h/2,z,'navy',solid);
    }
    box(1.5,1.2,.3,d*16,.7,z,'navy');
    box(.25,3.6,.25,d*16,1.83,z,'steel');
    box(2,.16,.19,d*15,3.5,z,'steel');
    box(.09,1.12,1.83,d*13.98,3.52,z,'glass');
    kit.ring(.2,.245,d*13.63,3.05,z,'hotRed',{rx:-Math.PI/2});
    sign('UC DAVIS AGGIES','',18,2.3,d*46,8,z,{ry:-d*Math.PI/2});
  }
  box(60,.12,9,0,0,4.34,'concrete');
  for(const x of [-21,21]){
    box(17,1.6,1.25,x,8.1,.38,'stucco');
    sign('UC DAVIS AGGIES','',16.7,1.49,x,8.1,1.04);
    for(let i=-5;i<=5;i++) box(.25,4,.46,x+i*1.6,10.62,-.2,'concreteDark');
  }
  sign('UNIVERSITY CREDIT UNION CENTER','',23,1.6,0,9.66,.37,
    {bg:'#d8d4c9',fg:'#183757',border:'#d8d4c9'});
  box(34,.042,20,0,.091,z,'woodLight');
  const line=markings(kit,.15);
  line(0,z-7.62,0,z+7.62,.095,'navy');
  for(const s of [-1,1]){
    line(-14.33,z+7.62*s,14.33,z+7.62*s,.11,'navy');
    line(14.33*s,z-7.62,14.33*s,z+7.62,.11,'navy');
    box(5.78,.027,3.66,11.44*s,.13,z,'navy');
    for(let i=-14;i<14;i++){
      const a=i*.108,b=a+.108;
      line(s*(13-6.75*Math.cos(a)),z+6.75*Math.sin(a),s*(13-6.75*Math.cos(b)),z+6.75*Math.sin(b),.11,'navy');
    }
    kit.ring(1.78,1.86,s*8.54,.174,z,'white',{rx:-Math.PI/2});
  }
  cyl(2.1,2.1,.034,0,.16,z,'navy',{segs:36});
  sign('UC DAVIS','',3.27,1.3,0,.21,z,{fg:'#ffca47'}).setRot(-Math.PI/2,0,0);
  box(4.92,2.62,4.92,0,7.58,z,'darkMetal');
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2;
    sign('AGGIES   68   62','2ND     01:12',4.85,2.43,2.5*Math.sin(a),7.6,z+2.5*Math.cos(a),{ry:a});
  }
  box(.44,3.3,.44,0,10.25,z,'steel');
}
