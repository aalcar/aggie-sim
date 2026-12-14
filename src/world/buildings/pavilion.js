// B50's front entrance faces east. Local X follows the long axis toward
// the ARC. Dimensions follow the clipped corners of campus survey 937.
// https://ces.ucdavis.edu/sites/g/files/dgvnsk1856/files/styles/sf_landscape_16x9/public/media/images/University%20Credit%20Union%20Center.jpg
import {freeThrow} from './basketball.js';
import {markings} from './athletics.js';
export function arena(kit){
  const {box,cyl,sign}=kit, solid={solid:true}, z=-38.5;
  box(66,.1,77,0,.02,z,'concrete');
  box(94,.1,46,0,.02,z,'concrete');
  box(67,.6,77,0,11.9,z,'concrete',solid);
  box(96,.6,46,0,11.9,z,'concrete',solid);
  box(91,4.5,55,0,14,z,'concreteDark');
  box(92,.36,56,0,16.42,z,'white');
  for(let j=-5;j<=5;j++){
    box(90,.29,.27,0,16.74,z+j*5,'steel');
    box(.35,.61,57,8*j,11.17,z,'warmBrick');
    box(90,.39,.38,0,10.82,z+5*j,'warmBrick');
    for(const side of [-1,1]){
      box(.3,3.6,.3,8*j,14.37,z+side*27.98,'white');
      if(!j) box(89,.21,.21,0,16.12,z+side*27.98,'white');
    }
    for(const u of [-20,-10,0,10,20]) box(2.1,.18,.6,j*8,10.48,z+u,'white');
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
      // Two entrances lead to the concourse behind the upper sections.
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
    // Upper sections flank the tunnel openings, with a cross aisle at row 15.
    for(const side of [-1,1]){
      for(let k=0;k<9;k++){
        const y=5.98+k*.4;
        box(28,y,.87,side*15,y/2,z+d*(25.6+k*.87),'navy',solid);
        box(28,.28,.28,side*15,y+.14,z+d*(25.84+k*.87),'steel');
      }
      for(let j=0;j<5;j++){
        const x=side*(6+j*3.4);
        box(2.29,3,.1,x,9.1,z+d*23.7,j%2?'white':'navy');
        box(2.3,.17,.12,x,7.8,z+d*23.7,'gold');
        sign('UC DAVIS','BIG WEST',2.02,1.62,x,9.3,z+d*23.58,{ry:d===1?Math.PI:0});
      }
    }
    // Retractable seating with a full-width circulation aisle behind.
    for(let i=0;i<15;i++){
      const h=.39+i*.39;
      for(const s of [-1,1]){
        box(18,h,.86,s*10,h/2,z+d*(11+i*.86),'navy',solid);
        box(18,.19,.47,s*10,h+.08,z+d*(11+i*.86),'steel');
      }
      box(.86,h,21,d*(19+i*.86),h/2,z,'navy',solid);
      for(const side of [-1,1]){
        box(.31,.24,9.3,d*(19.23+i*.86),h+.12,z+side*5.43,'steel');
        for(const j of [0,1,2]){
          box(.21,.24,1.16,d*(19.23+i*.86),h+.24,z+side*(2.4+j*2.6),'navy');
        }
      }
      box(.86,.06,1.2,d*(19+i*.86),h+.03,z,'concrete');
    }
    box(1.5,1.2,.3,d*16,.7,z,'navy');
    box(.25,3.6,.25,d*16,1.83,z,'steel');
    box(2,.16,.19,d*15,3.5,z,'steel');
    box(.09,1.12,1.83,d*13.98,3.52,z,'glass');
    kit.ring(.2,.245,d*13.63,3.05,z,'hotRed',{rx:-Math.PI/2});
    for(const side of [-1,1]){
      box(.15,1.23,.07,d*13.92,3.52,z+side*.917,'white');
      box(.15,.07,1.86,d*13.92,3.52+side*.59,z,'white');
    }
    for(let i=0;i<9;i++){
      const a=i*2*Math.PI/9;
      cyl(.011,.011,.35,d*13.63+.186*Math.cos(a),2.86,z+.186*Math.sin(a),'white',{segs:5});
    }
    box(1.28,1.36,1.34,d*16,.74,z,'navy',solid);
    sign('24','',.98,.65,d*13.97,4.55,z,{ry:-d*Math.PI/2,bg:'#130f18',fg:'#ff5634',border:'#130f18'});
  }
  // Upper roof bracing and mechanical banks stand above the four galleries.
  for(const d of [-1,1]){
    for(let j=-3;j<=3;j++){
      box(4.8,1.13,3,j*8,12.78,z+31*d,'steel');
      for(const offset of [-1,1]) cyl(.8,.8,.16,j*8+offset,13.43,z+31*d,'darkMetal');
      box(.26,4.31,.26,j*8,14.18,z+34*d,'white');
      box(.27,.24,7,j*8,16.25,z+31*d,'white');
    }
    box(48,.26,.27,0,16.26,z+34*d,'white');
  }
  // The east plaza opens below the rectangular ribbon of blue windows.
  box(66,.11,20,0,0,9.6,'concrete');
  for(const side of [-1,1]){
    const x=side*19;
    box(25,3.28,4.1,x,6.68,1.34,'stuccoTrim');
    box(25,.96,4.16,x,4.51,1.34,'concrete');
    box(24.95,1.91,.12,x,6.16,3.45,'teal');
    box(25,.18,1.25,x,7.22,3.73,'white');
    for(let j=-5;j<=5;j++) box(.16,1.93,.25,x+j*2.34,6.16,3.56,'white');
    for(const u of [-11,-3,8]) cyl(.3,.33,4.1,x+u,2.05,2.47,'concrete',solid);
    for(let j=0;j<38;j++) box(.13,4.16,.21,side*(.75+j*.84),10.3,.21,'concreteDark');
    sign('WE ARE   •   AGGIES','',11,1.11,side*24,4.56,3.51);
    box(16,1.1,.69,side*21,.59,13,'concrete',solid);
    sign('UC DAVIS   AGGIES','',15.7,1.05,side*21,.65,13.4);
    for(const j of [-1,1]){
      const postX=side*22+j*6;
      cyl(.074,.1,5.15,postX,2.57,9,'darkMetal',solid);
      box(.64,.19,.64,postX,5.17,9,'white');
      box(1,2,.09,postX+side*.57,3.8,9,'navy');
      box(1,.18,.1,postX+side*.57,2.96,9,'gold');
    }
  }
  box(13,4.92,5.74,0,6.5,1.32,'stuccoTrim');
  box(12.95,1.95,.15,0,6.03,4.24,'teal');
  for(let j=-3;j<=3;j++) box(.13,1.99,.22,2*j,6.03,4.35,'white');
  box(13.2,.2,2,0,7.09,4.26,'white');
  sign('UNIVERSITY','CREDIT UNION CENTER',9.1,1.58,0,8.04,4.28,
    {bg:'#d7d6ce',fg:'#17335b',subColor:'#17335b',border:'#d7d6ce',emissive:false});
  for(const x of [-12,12]) sign('ARENA  •  ENTRY','',5.2,.76,x,4.47,3.53);
  for(const x of [-6,6]) cyl(.28,.3,4.1,x,2.05,3.52,'concrete',solid);
  box(15,.99,.6,0,.51,1.2,'navy',solid);
  sign('UC DAVIS   AGGIES','',14.92,.98,0,.55,1.57);
  // A central aisle through each sideline bank connects the concourse to the floor.
  box(34,.042,20,0,.091,z,'woodLight');
  const line=markings(kit,.15);
  for(const d of [-1,1]){
    box(1.92,.025,18,d*15.38,.13,z,'navy');
    sign('AGGIES','',12,1.61,d*15.38,.18,z).setRot(-Math.PI/2,0,-d*Math.PI/2);
    box(32.6,.022,1,0,.132,z+8.22*d,'navy');
  }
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
  for(let j=4;j<33;j++){
    const a=j*Math.PI/18,b=a+Math.PI/18;
    line(2.83*Math.cos(a),z+2.83*Math.sin(a),2.83*Math.cos(b),z+2.83*Math.sin(b),.81,'navy');
  }
  line(-1,z+1.35,0,z-1.35,.52,'navy');
  line(1,z+1.35,0,z-1.35,.52,'navy');
  line(-.83,z+.49,.83,z+.49,.38,'navy');
  freeThrow(kit,'UCU_FREE_THROW',8.54,z,0);
  for(const d of [-1,1]){
    const board=sign('AGGIES   68    62   GUEST','2ND     01:12',14,3.11,32*d,8.64,z,{ry:-d*Math.PI/2});
    const scored=sign('FREE THROW   +1','UC DAVIS AGGIES',14,3.11,32*d,8.64,z,
      {ry:-d*Math.PI/2,bg:'#ffbf00',fg:'#002855',subColor:'#002855',emissive:false});
    scored.setScale(0,0,0);
    kit.animate(({activeZone,activeBoost})=>{
      const on=activeZone==='UCU_FREE_THROW' && activeBoost<.65 ? 1 : 0;
      board.setScale(1-on,1-on,1-on);
      scored.setScale(on,on,on);
    });
    sign('COURT ACCESS','',5.1,.84,0,3.45,z+d*34.91,{ry:d===1?0:Math.PI});
    for(const x of [-11,11]){
      box(8,1.12,.92,x,.6,z+d*34.34,'navy',solid);
      sign('AGGIE CONCESSIONS','',6.88,.93,x,2.5,z+d*34.29,{ry:d===1?0:Math.PI});
    }
    for(let k=-2;k<=2;k++) box(.12,2.6,.12,d*32,10.45,z+k*3,'steel');
  }
}
