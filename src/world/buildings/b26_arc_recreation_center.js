import {fourCourts} from './arcGym.js';
import {fitness} from './arcFitness.js';

export const META={
  id:'B26_ARC_RECREATION_CENTER',slug:'b26_arc_recreation_center',
  name:'Activities and Recreation Center (ARC)',district:'WEST_CAMPUS_AG',
  campusId:1175,origin:{x:-882,z:-110,yaw:0},detailRadius:460,
  architecturalStyle:'East glass lobby, conference courtyard and diagonal four-court hall',
  references:['https://campusrecreation.ucdavis.edu/arc/open-rec/fitness-center',
    'https://campusrecreation.ucdavis.edu/arc/open-rec/indoor-track',
    'https://ces.ucdavis.edu/arc-ballroom',
    'https://www.ucdavis.edu/sites/default/files/news/campus-news/2019/mar/arc-weight-racks-uc-davis-wide.jpg',
    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/100612/42409']
};
const solid={solid:true},east=Math.PI/2;
function entrance(kit){
  const {box,cyl,sign}=kit;
  box(19,.1,59,65,.014,1,'concrete');
  box(21,.12,56,45.5,.02,3,'stuccoTrim');
  box(23,.37,56,46,10.98,3,'stucco');
  for(const d of [-1,1]){
    box(.14,10.75,20.9,55.85,5.45,d*13.45,'glass',solid);
    box(.24,10.82,7,54,5.42,d*27.5,'stucco',solid);
    for(let j=1;j<=8;j++) box(.17,10.74,.095,56,5.42,d*3*j,'steel');
    for(let j=0;j<=3;j++) cyl(.37,.41,12.2,59,6.12,d*(4.3+j*6.2),'white',solid);
    for(let j=0;j<9;j++){
      const z=d*(8+j*1.64);
      box(2.4,.083,.083,66,.92,z,'steel');
      for(const x of [64.84,67.16]) box(.09,.86,.09,x,.49,z,'steel');
    }
    for(let j=0;j<5;j++) box(.36,2.25,.47,48,1.14,d*(3.84+j*1.36),'steel',solid);
    box(.33,3.42,.18,56,1.73,d*2.98,'white');
  }
  for(let j=-7;j<=7;j++){
    box(.2,1.14,2.5,56.24,6.17,j*2.5,['teal','navy','ochre','teal','terracotta'][(j+7)%5]);
  }
  box(.18,7.48,6,55.88,7.16,0,'glass');
  for(const h of [3.43,5.04,7.02,8.31,9.62]) box(.21,.13,48,56.04,h,0,'white');
  box(10.32,.34,51,57.75,12.23,0,'white');
  box(6.65,.28,40,58.83,4.44,0,'white');
  for(let j=-8;j<=8;j++){
    box(8,.21,.12,58.27,11.84,j*3,'steel');
    box(4.5,.1,.14,58.3,4.24,2.4*j,'steel');
  }
  sign('THE ARC     •     ACTIVITIES & RECREATION CENTER','',26.1,1.38,58.8,5.33,0,
    {ry:east,fg:'#ffffff',bg:'#235876',border:'#efa535',emissive:false});
  sign('MEMBER SERVICES','CHECK IN     /     EQUIPMENT',6.55,1.19,44.55,3.14,-5,{ry:east});
  box(2,1.13,7,44,.61,-5,'wood',solid);
  box(2.22,.13,7.22,44,1.22,-5,'white');
  for(const z of [-7,-5,-3]) box(.36,.54,.92,44.7,1.59,z,'darkMetal');
  box(.3,10.77,20,35,5.38,-14,'glass',solid);
  box(.3,10.77,8,35,5.38,8,'glass',solid);
  for(const z of [-21,-15,-9,-4,4,9]) box(.41,10.79,.22,35,5.38,z,'steel');
  sign('COURTYARD','GYM   •   TRACK   •   CLIMBING',7.8,1.25,35.44,3.87,0,{ry:east});
  sign('FITNESS CENTER','',8.6,1.15,43,3.92,26,{ry:Math.PI});
  sign('BALLROOM','',7,1.15,43,3.92,-23.5);
  for(const z of [-15,0,15]) kit.ring(2.2,2.39,46,7.37,z,'white',{rx:-east});
  for(const z of [-19,20]){
    box(2.6,.62,4.77,37,.42,z,'navy',solid);
    box(.45,1.13,4.79,35.91,.7,z,'wood');
    for(let j=-2;j<=2;j++) box(1.93,.24,.87,37.17,.81,z+j*.92,'teal');
  }
  box(1.42,1.14,6.8,51,.63,16,'wood',solid);
  box(1.63,.13,7,51,1.22,16,'white');
  sign('SHAKE SMART','SMOOTHIES',5.1,1.21,51,2.81,16,{ry:-east});
  for(let j=0;j<8;j++) cyl(.093,.074,.31,50.7,1.46,13.9+j*.61,j%2?'teal':'ochre');
  kit.interact({id:'ARC_PREWORKOUT',lx:48.6,lz:16,radius:2.65,holdDurationMs:800,
    effect:'SPEED_SURGE',label:'Hold E · Grab a smoothie',title:'Pre-workout',subtitle:'The ARC',
    toast:'Smoothie boost ready.',surgeSeconds:8,surgeSpeed:12});
}
function conference(kit){
  const {box,cyl,sign}=kit;
  box(6,.12,7,52.5,.04,-27,'concrete');
  box(6,.41,7,52.5,7.61,-27,'stucco');
  box(6,7.5,.31,52.5,3.75,-30.5,'stucco',solid);
  box(41,.13,39,29.5,.025,-43.5,'concrete');
  box(42,.34,39.8,29.5,7.68,-43.5,'stuccoTrim',solid);
  box(41,7.62,.32,29.5,3.81,-63,'stucco',solid);
  for(const x of [9,50]) box(.34,7.6,39,x,3.8,-43.5,'stucco',solid);
  for(let j=0;j<10;j++) box(2.4,3.6,.37,11+j*4,3.3,-63,'teal');
  box(8,.25,14,4.96,4.73,-39,'white');
  box(8,4.72,14,4.96,2.36,-39,'stucco',solid);
  box(24.4,.07,18.6,21.4,.14,-33.3,'espresso');
  box(24.4,7.55,.25,21.4,3.79,-42.6,'wood',solid);
  box(24.4,.2,18.6,21.4,6.59,-33.3,'stuccoTrim');
  for(const x of [15,28]){
    box(7.1,3.84,.21,x,3.71,-42.33,'darkMetal');
    box(6.8,3.54,.22,x,3.71,-42.29,'white');
    const slide=sign('UC DAVIS','CONFERENCE & EVENT SERVICES',5.74,2.85,x,3.7,-42.13);
    const talk=sign('AGGIE RESEARCH','STUDENT PRESENTATIONS',5.74,2.85,x,3.7,-42.12,
      {fg:'#163c64',bg:'#fff9dd',subColor:'#163c64',emissive:false});
    talk.setScale(0,0,0);
    kit.animate(({activeZone})=>{
      const on=activeZone==='ARC_CONFERENCE'?1:0;
      slide.setScale(1-on,1-on,1-on);
      talk.setScale(on,on,on);
    });
  }
  for(const z of [-40,-26]) box(.24,7.5,5,33.6,3.75,z,'stucco',solid);
  for(const x of [14,29]){
    box(9.6,7.58,.24,x,3.8,-24,'glass',solid);
    for(let j=-2;j<=2;j++) box(.14,7.6,.31,x+j*2.3,3.8,-24,'steel');
  }
  for(const x of [13,18,25,30]) for(const z of [-37,-32,-27]){
    cyl(1.21,1.21,.12,x,.98,z,'white',{segs:16});
    cyl(.68,.89,.78,x,.57,z,'stuccoTrim',solid);
    cyl(.024,.024,1.9,x,5.56,z,'steel',{segs:6});
    kit.sphere(.28,x,4.57,z,'windowWarm');
    for(let j=0;j<6;j++){
      const ry=j*Math.PI/3;
      box(.56,.79,.29,x+1.63*Math.sin(ry),.7,z+1.63*Math.cos(ry),'navy',{ry});
      box(.55,.11,.56,x+1.43*Math.sin(ry),.59,z+1.43*Math.cos(ry),'navy',{ry});
    }
  }
  sign('ARC BALLROOM','A     /     B',5.2,.92,33.86,3.66,-33,{ry:east});
  kit.interact({id:'ARC_CONFERENCE',lx:21.5,lz:-39,radius:2.6,effect:'SHOWCASE',
    label:'Press E · Present at the conference',title:'Guest speaker',subtitle:'ARC Ballroom',toast:'Your presentation is on both screens.'});
  kit.interact({id:'ARC_STUDIO',lx:20.5,lz:-51,radius:2.5,holdDurationMs:1200,effect:'SHOWCASE',
    label:'Hold E · Join the stretch session',title:'Group exercise',subtitle:'ARC studios',toast:'Stretch complete.'});
  // Studios share the corridor behind the ballroom.
  box(40,.1,18,29.5,.13,-53,'woodLight');
  for(const x of [19,39]){
    box(17,3.1,.21,x,2.13,-62.7,'glass');
    sign(x===19?'GROUP EXERCISE':'MARTIAL ARTS','',9,1.07,x,4.4,-62.26);
    for(let i=-2;i<=2;i++) for(const z of [-48,-53,-58]) box(1.6,.08,2.61,x+i*3,.25,z,x===19?'teal':'navy');
  }
}
function trainingHall(kit){
  const {box,sign,cyl}=kit;
  // Glazed link between the diagonal court doors and the straight fitness wing.
  box(46,.13,17,-32.8,.02,3.54,'concrete');
  box(46,.28,17,-32.8,12.65,3.54,'stuccoTrim');
  box(.33,12.55,12.8,-55.65,6.28,5.68,'stucco',solid);
  box(10,12.55,.33,-14.85,6.28,-4.91,'glass',solid);
  box(.33,12.55,10.6,-9.89,6.28,.3,'glass',solid);
  box(.33,9.21,6.6,-9.89,7.98,8.73,'stucco');
  for(let j=0;j<5;j++) box(.36,12.55,.14,-9.89,6.27,-4.86+j*2.53,'steel');
  sign('CLIMBING   /   COURTS','',6.3,1.08,-9.44,4.14,8.72,{ry:east});
  box(99,.13,39,-11.5,.01,31.5,'concrete');
  box(100,.46,40,-11.5,9.18,31.5,'concrete',solid);
  // South exit opens onto the covered walkway beside the arena.
  for(const [x,w] of [[-20.5,81],[31,14]]) box(w,9,.36,x,4.54,51,'stucco',solid);
  box(4,5,.36,22,6.5,51,'stucco');
  sign('ARENA EXIT','',4,.84,22,4.7,50.68,{ry:Math.PI});
  box(11,.1,20,22,.014,61,'concrete');
  box(11,.29,20,22,4.24,61,'white');
  for(const x of [17,27]) for(const z of [54,61,68]) cyl(.17,.2,4.25,x,2.14,z,'steel',solid);
  box(50,.12,5,46,.009,66,'concrete');
  box(5,.1,29,66,.012,46,'concrete');
  for(const x of [-50,-28,0,21]){
    box(8,1.26,3.77,x,10.02,42,'steel');
    for(let j=-1;j<=1;j++) cyl(1.08,1.08,.22,x+j*2.4,10.68,42,'darkMetal');
  }
  box(.37,9,39,-61,4.54,31.5,'concrete',solid);
  box(.36,9,20,38,4.54,41,'stucco',solid);
  box(16,9,.3,46,4.54,31,'glass',solid);
  for(let j=0;j<17;j++){
    if(j!==14) box(4.97,3.36,.43,-56+j*5.6,4.83,51,'teal');
    box(.26,.38,38,-56+j*5.6,8.76,31,'steel');
  }
  for(const [x,w] of [[-52,18],[-13,33],[27,16]]) box(w,8.9,.26,x,4.47,12,'glass',solid);
  for(let j=0;j<3;j++){
    const x=-56.6+8.5*j;
    box(8.3,.13,13,x,.14,43.59,'woodLight');
    box(.21,7.3,14,x-4.14,3.67,43.6,'white',solid);
    box(8.23,.11,.47,x,1.65,50.73,'hotRed');
    for(const side of [-1,1]) box(2.93,4.7,.21,x+side*2.62,2.4,36.66,'glass',solid);
    sign(j===0?'SQUASH':j===1?'RACQUETBALL':'TABLE TENNIS','',6,1,x,5.32,36.4,{ry:Math.PI});
  }
  box(.21,7.3,14,-35.48,3.67,43.6,'white',solid);
  box(1.55,.13,2.74,-39.6,1,43,'teal',solid);
  box(1.68,.18,.05,-39.6,1.16,43,'white');
  for(const x of [-40.1,-39.1]) for(const z of [42,44]) box(.08,1,.08,x,.5,z,'steel');
  const ball=kit.sphere(.065,-39.6,1.15,42,'gold',{dynamic:true});
  kit.interact({id:'ARC_PING_PONG',lx:-39.6,lz:40.41,radius:1.85,effect:'SHOWCASE',
    label:'Press E · Serve',title:'Table tennis',subtitle:'Four-wall courts',toast:'Rally started.'});
  kit.animate(({activeZone,activeBoost})=>{
    const t=activeZone==='ARC_PING_PONG'?1-activeBoost:0;
    ball.setPos(-39.6+.4*Math.sin(t*Math.PI*8),1.15+.6*Math.abs(Math.sin(t*Math.PI*8)),43-Math.cos(t*Math.PI*8));
  });
  for(const x of [-52,-44]) for(let j=0;j<12;j++){
    box(1.16,2.45,.85,x+j%2*1.19,1.28,16+Math.floor(j/2)*.92,'steel',solid);
    box(.12,.22,.15,x+(j%2?1.82:-.63),1.37,16+Math.floor(j/2)*.92,'darkMetal');
  }
  sign('LOCKERS','',6,1,-48,3.32,21.57);
  fitness(kit);
}
export function build(kit){
  entrance(kit);
  conference(kit);
  trainingHall(kit);
  fourCourts(kit);
  kit.box(47,.1,36,11.5,.013,-6,'concrete');
  kit.box(24,.11,9,2,.024,8,'concrete');
  for(const x of [-4,4,21,29]) for(const z of [-17,-11,-5]){
    kit.box(1,.39,2.8,x,.26,z,'concrete');
    kit.box(1.1,.16,2.98,x,.54,z,'wood');
  }
  kit.box(18,.1,36,-1,.018,-6,'concrete');
  kit.sign('FOUR COURTS   •   TRACK','THROUGH FITNESS CENTER',7.32,1.12,10,3.55,11.82,{ry:Math.PI});
  kit.sign('GYM   /   TRACK','',6.46,1.19,-36,3.6,12.38);
  kit.sign('FREE WEIGHTS','',7.5,1.47,2,4.18,24,{ry:east});
  kit.box(9,.29,3,17,3.86,-22.6,'white');

  for(const x of [0,25]){
    kit.box(8,.28,14,x,.18,-11,'concreteDark');
    kit.box(7.6,.13,13.6,x,.35,-11,'canopyGreen');
    for(const z of [-14,-8]){
      kit.cyl(.21,.32,3.8,x,2.21,z,'wood');
      kit.sphere(2.16,x,5.06,z,'pubGreen');
    }
  }
}
