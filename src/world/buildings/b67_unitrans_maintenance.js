import {markings} from './athletics.js';

export const META={
  id:'B67_UNITRANS_MAINTENANCE',slug:'b67_unitrans_maintenance',name:'Unitrans Maintenance Facility',
  district:'WEST_CAMPUS',campusId:1006,origin:{x:-898,z:1044,yaw:0},detailRadius:365,
  architecturalStyle:'Metal service sheds, twin bus washes and fleet apron',
  references:['https://unitrans.ucdavis.edu/sites/g/files/dgvnsk13431/files/media/images/2023-2024_CompanyPhoto_LowRes.jpg',
    'https://localwiki.org/davis/Unitrans',
    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/201245/84818',
    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/201245/84819']
};
const red={bg:'#aa1226',fg:'#ffffff',border:'#eee1c1',emissive:false};
const solid={solid:true};

// Parked fleet only. The in-service buses are managed by unitrans.js.
function parked(kit,x,z,ry,double=false){
  const c=Math.cos(ry),s=Math.sin(ry),h=double?4.25:3.11;
  function part(w,height,d,u,y,v,mat,body=false){
    kit.box(w,height,d,x+c*u+s*v,y,z-s*u+c*v,mat,{ry,solid:body});
  }
  part(2.5,h-.46,12,0,h/2+.23,0,'hotRed',true);
  part(2.38,.14,11.9,0,h,0,'hotRed');
  part(2.53,.1,12.04,0,1.21,0,'stuccoTrim');
  if(!double) part(2.05,.36,7,0,h+.21,-.8,'white');
  for(const side of [-1,1]){
    for(const offset of [-3.6,3.9]){
      for(const [r,depth] of [[.5,1.19],[.27,1.32]]){
        kit.cyl(r,r,.24,x+c*depth*side+s*offset,.59,z-s*depth*side+c*offset,r>.4?'darkMetal':'steel',
          {ry,rz:Math.PI/2,segs:12});
      }
    }
    for(const y of double?[1.87,3.53]:[1.96]){
      part(2.34,1.04,.06,0,y,6*side,'navy');
      part(2.53,1.04,11.78,0,y,0,'navy');
      for(let i=-4;i<=4;i++) part(2.56,1.05,.065,0,y,i*1.27,'darkMetal');
    }
    part(.42,.2,.1,.93*side,.83,6,'white');
    part(.24,.38,.28,1.37*side,2,5.85,'darkMetal');
    kit.sign('UNITRANS','',3.6,.65,x+c*1.28*side,.87,z-s*1.28*side,{...red,ry:ry+side*Math.PI/2});
  }
  part(2.5,.2,.22,0,.52,6,'steel');
  kit.sign('NOT IN SERVICE','',2.22,.39,x+s*6.06,2.65,z+c*6.06,{bg:'#151712',fg:'#ffc44d',border:'#151712',ry});
}

export function build(kit){
  const {box,cyl,sign,gable}=kit,line=markings(kit,.155),west=-Math.PI/2;
  box(104,.16,94,5.5,.05,3,'concrete');
  box(35,.15,28,-5,.048,-58,'concreteDark');
  for(let j=-4;j<=5;j++) line(j*10,-44,j*10,50,.035,'concreteDark');
  for(let j=-4;j<=4;j++) line(-46,j*10,57,j*10,.035,'concreteDark');
  // Angled east row follows the diagonal stalls visible alongside the washes.
  for(let j=0;j<12;j++){
    const z=-14+j*4.35;
    line(34,z+3,48,z-3,.12,'white');
    if(j<11 && j!==3 && j!==8) parked(kit,41,z+2.17,-1.166,j===6);
  }
  for(let i=0;i<8;i++){
    const z=-39+i*3.5;
    line(-46,z,-38,z,.11,'white');
    if(i===2 || i===5 || i===7) continue;
    box(5.8,1.23,2.35,-42,1,z+1.73,'white',solid);
    box(2.45,.84,2.2,-40.95,1.94,z+1.73,'navy');
    box(2.6,.15,2.32,-40.95,2.4,z+1.73,'white');
    for(const side of [-1,1]) cyl(.42,.42,2.45,-42+side*1.82,.54,z+1.73,'darkMetal',{rx:Math.PI/2});
  }
  for(let i=0;i<4;i++) parked(kit,i%2?6:-10,-51-7*Math.floor(i/2),west,i<2);

  // Main shop. A higher northern shed and two recessed runs of west-facing doors.
  function shed(x,z,w,d,h,rise){
    for(const side of [-1,1]) box(w,h,.24,x,h/2,z+d/2*side,'stucco',solid);
    box(.27,h,d,x+w/2,h/2,z,'stucco',solid);
    gable(w+.6,rise,d+.5,x,h,z,'stuccoTrim');
    for(const side of [-1,1]){
      box(.22,.3,d+.85,x+side*(w/2+.25),h,z,'steel');
      for(let j=1;j<5;j++) box(.075,.085,d+.5,x+side*w*j/10,h+rise*(1-j/5),z,'white');
    }
  }
  shed(1,-25,27.6,14,8.7,1.65);
  shed(3,-8,24,20,7.8,1.45);
  shed(2,16.5,26,29,7.65,1.33);
  function bays(x,start,count,pitch,h){
    box(.36,h-5.7,count*pitch,x,(h+5.7)/2,start+count*pitch/2,'stucco');
    for(let j=0;j<=count;j++){
      const edge=start+j*pitch;
      box(.55,5.8,.63,x,2.9,edge,'stuccoTrim',solid);
      cyl(.12,.14,1.33,x-.84,.76,edge,'gold',solid);
      if(j===count) break;
      const z=edge+pitch/2;
      for(let k=0;k<4;k++) box(.1,.06,pitch-.68,x-.22,5.75+k*.17,z,'steel');
      for(const side of [-1,1]){
        line(x-4,z+side*2.28,11,z+side*2.28,.11,'gold');
        box(16,.18,.14,2,6.9,z+side*2.4,'darkMetal');
        box(11,.07,.14,2,6.76,z+side*2.4,'white');
        box(.4,3.3,.42,5,1.8,z+side*1.93,'navy',solid);
        box(.75,.22,.86,5,.33,z+side*1.93,'gold');
      }
      box(1.26,1.16,2.33,12,.71,z,'hotRed',solid);
      for(let k=0;k<4;k++) box(.1,.04,2,11.34,.48+k*.2,z,'steel');
      if(j===count-1 || (start===2 && j===0)){
        box(.14,5.72,pitch-.62,x,2.99,z,'concreteDark',solid);
        for(let k=-2;k<=2;k++) box(.19,.8,.92,x,2.93,z+k*1.06,'navy');
        for(let k=1;k<10;k++) box(.17,.034,pitch-.65,x,.14+k*.56,z,'steel');
      }else{
        box(5.4,.14,pitch-.7,x+2.65,5.87,z,'steel');
        for(const side of [-1,1]) box(.2,5.66,.12,x-.27,2.96,z+side*(pitch/2-.38),'steel');
      }
    }
  }
  bays(-12.8,-32,2,7,8.7);
  bays(-9,-18,3,20/3,7.8);
  bays(-11,2,4,7.25,7.65);
  // North elevation faces the line-up area.
  for(let j=0;j<18;j++) box(27.6,.045,.1,1,.36+j*.46,-32.14,'stuccoTrim');
  for(let j=0;j<7;j++){
    const x=-9+j*3.4;
    box(3.1,1.5,.17,x,5.66,-32.21,'navy');
    box(.075,1.5,.21,x,5.66,-32.21,'steel');
    box(3.27,.14,.49,x,4.9,-32.21,'white');
  }
  box(2.3,3,.27,11,1.62,-32.23,'steel');
  box(3.2,.22,1.7,11,3.38,-32.92,'white');
  for(const x of [-12,14]) cyl(.1,.1,8.75,x,4.38,-32.23,'white');
  for(const z of [-13,-7,8,18,25]){
    box(2.02,.16,3.5,-2,8.94,z,'steel',{rz:.104});
    box(1.85,.17,3.32,-2,9,z,'white',{rz:.104});
  }
  parked(kit,-10,-28.5,west,true);
  parked(kit,-2,12.88,west);
  sign('UNITRANS','MAINTENANCE FACILITY',11.3,2.06,-13.09,7.52,-25,{...red,ry:west});
  for(const [x,z,d] of [[-11.5,5,6],[-11.5,28,6]]){
    box(5,3.75,d,x,1.9,z,'stucco',solid);
    box(5.55,.23,d+.35,x,3.86,z,'steel');
    for(let j=-1;j<=1;j++) box(.08,1.5,.94,-14.04,2.15,z+j*1.07,'navy');
  }
  for(const z of [-13,15,20]){
    box(3,1.17,3.5,4,9.45,z,'steel');
    cyl(1,1,.13,4,10.06,z,'darkMetal');
  }
  // Offset wash sheds (campus footprints 1054 and 1053), open at both ends.
  for(const [x,z,w] of [[19.75,-13.15,9.35],[28.37,-6.58,7.91]]){
    box(w,.3,20,x,6.32,z,'stuccoTrim');
    gable(w+.28,.86,20.25,x,6.46,z,'stucco');
    sign('BUS WASH','',4,.8,x,5.86,z+10.1,red);
    for(const side of [-1,1]){
      box(.21,6.2,20,x+side*(w/2-.11),3.1,z,'stucco',solid);
      line(x+side*1.6,z-13,x+side*1.6,z+13,.14,'gold');
      for(const offset of [-4,4]){
        cyl(.65,.65,4.7,x+side*2.06,2.54,z+offset,'teal',solid);
        for(let i=1;i<5;i++) cyl(.67,.67,.28,x+side*2.06,i,z+offset,'navy');
      }
    }
  }
  // Fuel island directly south of the shop, separate from the CNG canopy.
  box(21,.48,20,-1.8,5.55,42,'stuccoTrim');
  box(21.1,.15,20.1,-1.8,5.39,42,'steel');
  for(const x of [-10,-2,6]){
    for(const z of [35,49]) box(.35,5.4,.35,x,2.75,z,'steel',solid);
    box(1.15,.26,16,x,.23,42,'concrete',solid);
    box(.86,1.75,1.7,x,1.2,42,'white',solid);
    box(.92,.62,1.52,x,1.58,42,'navy');
  }
  box(27,.15,18,-22,.052,59,'concrete');
  box(27,.45,13,-22,4,61.6,'stuccoTrim');
  for(let i=-1;i<=1;i++){
    const x=-22+i*10;
    box(.5,4,.5,x,2,61.6,'steel',solid);
    box(1.2,2.1,.92,x,1.13,63,'white',solid);
    box(1,.53,.1,x,1.66,63.48,'navy');
  }
  sign('UNITRANS  •  CNG','',6,.78,-22,3.83,55,{...red,ry:Math.PI});
  kit.interact({id:'UNITRANS_YARD',lx:-18,lz:-21.5,radius:3.5,cooldownMs:9000,
    effect:'SHOWCASE',label:'Press E · Fleet yard',title:'Unitrans Maintenance Facility',
    subtitle:'West campus',toast:'Look for the double-deckers by the north bays and the two wash lanes behind the shop.'});
}
