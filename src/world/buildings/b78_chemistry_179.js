import {chemistry,chemTier,lobbyLevel,rear} from '../chemistryPlan.js';

export const META={
  id:'B78_CHEMISTRY_179',slug:'b78_chemistry_179',name:'Chemistry • Room 179',
  campusId:579,origin:chemistry,district:'PHYSICAL_SCIENCES',detailRadius:330,
  architecturalStyle:'Stepped lecture room and glazed west addition with lower study commons',
  references:['https://registrar.ucdavis.edu/faculty-staff/classroom/ga/chemistry-179',
    'https://dcm.ucdavis.edu/projects/chemistry-addition']
};
const solid={solid:true},west=-Math.PI/2;
const doors=[11.5,21.5];
function auditorium({box,sign,cyl,collide}){
  const m=16.5;
  box(13.1,.18,18.6,m,7.51,-9.25,'white');
  box(13,.14,18.5,m,-.038,-9.25,'concrete');
  box(13,7.5,.24,m,3.75,-18.38,'stuccoTrim',solid);
  box(13,rear,2.4,m,rear/2,-1.2,'concreteDark');
  for(const [x,w] of [[10.325,.65],[m,8.3],[22.675,.65]]) box(w,7.5,.2,x,3.75,0,'white',solid);
  for(const x of doors){
    box(1.72,3.23,.24,x,5.875,0,'white');
    for(const d of [-1,1]) box(.089,2.46,.26,x+d*.81,3.06,0,'darkMetal');
    box(.088,2.39,1.54,x+.77,3.065,-.81,'woodLight',solid);
    box(.13,.08,.32,x+.68,2.96,-1.33,'steel');
    box(.08,.65,.27,x+.71,3.61,-1.07,'darkMetal');
    sign('179','',1.04,.41,x,4.56,.16,{bg:'#18375a'});
    sign('EXIT','',.68,.27,x,4.52,-.16,{ry:Math.PI,bg:'#127551'});
  }
  for(const d of [-1,1]){
    box(.19,7.46,18.55,m+d*6.5,3.73,-9.25,'white',solid);
    box(.07,.075,11.65,m+d*6.27,1.92,-8.1,'darkMetal',{rx:-.162});
    for(let k=0;k<=5;k++) box(.25,.055,.064,m+d*6.33,2.83-k*.34,-2.62-k*2.08,'steel');
    box(.12,2.21,1.31,m+d*6.33,1.13,-15.25,'stuccoTrim');
    box(.15,.079,1.22,m+d*6.26,1,-15.25,'steel');
    const x=m+d*2.67;
    box(5.36,3.4,.15,x,2.82,-18.18,'steel');
    for(const y of [2.03,3.64]) box(5.19,1.54,.12,x,y,-18.04,'darkMetal');
    box(5.36,.082,.31,x,1.18,-17.98,'steel');
    box(.83,.54,.37,m+d*4.46,5.08,-18,'concrete');
  }
  sign('FORTUNE FAVORS THE PREPARED MIND','',7.36,.55,m,5.1,-18.19,{bg:'#eeeada',fg:'#272921'});
  // Eleven rows of twelve and two front companion seats.
  function seat(x,y,z){
    box(.64,.13,.52,x,y+.45,z,'espresso');
    box(.65,.69,.16,x,y+.74,z+.25,'darkMetal',{rx:.095});
    box(.61,.55,.14,x,y+.8,z+.155,'sage',{rx:.095});
    cyl(.073,.073,.59,x,y+1.066,z+.19,'sage',{segs:8,rz:Math.PI/2});
    box(.085,.61,.49,x+.34,y+.32,z,'darkMetal');
    box(.094,.06,.56,x+.34,y+.66,z,'wood');
  }
  for(let j=0;j<11;j++){
    const y=chemTier(j),z=-2.4-(j+.5)*1.04;
    box(12.91,y,1.04,m,y/2,z,'concreteDark');
    for(let k=0;k<12;k++) seat(m+(k-5.5)*.736,y,z);
    collide(m,z,8.84,.76,1.12,{baseOffset:y});
    for(const d of [-1,1]){
      box(1.9,.03,.049,m+d*5.4,y,z-.49,'steel');
      box(1.87,.09,.52,m+d*5.4,y-.08,z-.26,'concreteDark');
    }
  }
  for(const d of [-1,1]){
    seat(m+d*3.77,0,-14.32);
    collide(m+d*3.77,-14.32,.69,.73,1.09);
  }
  for(const [z,h] of [[-13.84,.16],[-2.3,rear]]){
    box(8.94,.064,.071,m,h+.97,z,'darkMetal');
    for(let j=-3;j<=3;j++) box(.058,1,.058,m+j*1.46,h+.5,z,'darkMetal');
  }
  // Back desk and teaching station, with a hanging projector.
  for(const [x,y,z,w] of [[m,rear,-1.12,2.48],[m,0,-16.52,3.28],[m+3.4,0,-16.55,1.94]]){
    box(w,.11,.94,x,y+.96,z,w<2?'white':'wood',solid);
    for(const d of [-1,1]) box(.11,.94,.76,x+d*(w/2-.12),y+.48,z,'darkMetal');
  }
  box(2.9,.72,.46,m,.54,-16.44,'darkMetal');
  box(.71,.47,.12,m+.48,1.3,-16.51,'darkMetal');
  box(.07,.57,.07,m-1,1.3,-16.54,'steel',{rz:-.34});
  box(.92,.36,.64,m,6.39,-11,'white');
  box(.08,.85,.08,m,6.99,-11,'steel');
  for(let i=0;i<5;i++) for(let k=-1;k<=1;k++)
    box(1.59,.052,.98,m+k*4,7.39,-2-i*3.31,'windowWarm');
  for(const x of [10.62,22.38]){
    cyl(.31,.31,.08,x,4.62,-18.11,'darkMetal',{rx:Math.PI/2,segs:20});
    cyl(.27,.27,.08,x,4.62,-18.05,'white',{rx:Math.PI/2,segs:20});
    box(.03,.21,.025,x,4.72,-17.99,'darkMetal');
    box(.16,.03,.025,x+.08,4.62,-17.99,'darkMetal');
  }
  box(.08,1.16,.08,m,6.92,-11,'steel');
  box(.54,.19,.09,m,6.36,-10.67,'darkMetal');
  cyl(.08,.08,.09,m-.13,6.37,-10.59,'glass',{rx:Math.PI/2});
  sign('PERIODIC TABLE','',3.3,.39,10.15,5.74,-13.5,{ry:Math.PI/2,bg:'#f7f4ed',fg:'#27333a'});
  for(let i=0;i<18;i++) for(let j=0;j<7;j++){
    if((j===0 && i>0 && i<17)||(j<3 && i>1 && i<12)) continue;
    box(.062,.287,.263,10.15,5.23-j*.32,-11.03-i*.29,i<2?'teal':i<12?'woodLight':i===17?'navy':'warmBrick');
  }
  sign('Fe','26',.71,.78,10.18,4.94,-13.1,{ry:Math.PI/2,bg:'#ad522c'});
}

function atrium({box,sign,cyl}){
  const h=lobbyLevel;
  // Glazed balustrade around the open square. Floor strips leave the void clear.
  for(const d of [-1,1]){
    box(2.81,.22,11,-4+d*4.6,h-.11,12,'stuccoTrim');
    box(6.4,.22,2.3,-4,h-.11,12+d*4.35,'stuccoTrim');
    for(const side of [0,1]){
      const x=-4+(side?3.2*d:0),z=12+(side?0:3.2*d);
      const ry=side?Math.PI/2:0;
      box(6.41,1.11,.06,x,h+.56,z,'clearGlass',{ry,solid:true});
      box(6.5,.069,.092,x,h+1.12,z,'steel',{ry});
      box(6.54,.29,.15,x,h-.13,z,'darkMetal',{ry});
      for(let i=-1;i<=1;i++) box(.056,1.13,.056,x+(side?0:i*3.18),h+.55,z+(side?i*3.18:0),'steel');
      box(9.8,3.85,.16,-4+(side?d*4.86:0),-.72,12+(side?0:d*4.86),'white',{ry});
      box(8.7,.17,.22,-4+(side?d*4.72:0),-.43,12+(side?0:d*4.72),'teal',{ry});
    }
  }
  box(9.8,.15,9.8,-4,-2.62,12,'concrete');
  for(const z of [10.5,13.5]){
    box(3.5,.12,1.19,-4,-1.73,z,'woodLight');
    for(const d of [-1,1]){
      box(.14,.82,.85,-4+d*1.52,-2.15,z,'steel');
      for(const x of [-5.13,-4,-2.87]){
        box(.54,.13,.55,x,-2.05,z+d*.95,'teal');
        box(.55,.58,.09,x,-1.82,z+d*1.21,'teal');
        cyl(.045,.14,.47,x,-2.31,z+d*.95,'steel',{segs:6});
      }
      box(.42,.03,.32,-4+d*.66,-1.65,z,'white');
    }
  }
  // Institute on the right when entering from the west.
  box(14.2,5,.18,-3.1,3,6.5,'stuccoTrim',solid);
  box(18.2,.22,11.3,-1.1,5.83,12,'white');
  for(let i=0;i<7;i++){
    const x=-8.9+i*2.59;
    box(2.54,3.98,.095,x,3.18,17.5,'clearGlass',solid);
    box(.093,4.61,.19,x-1.29,3.48,17.5,'darkMetal');
    box(1.95,.06,.4,x,5.69,12,'windowWarm');
  }
  box(18.15,.84,.22,-1.08,5.37,17.5,'teal');
  sign('INSTITUTE FOR PSYCHEDELICS AND NEUROTHERAPEUTICS','',9.8,.61,-4,5.35,17.35,{ry:Math.PI,bg:'#14525c'});
  box(18,5.8,.18,-1,2.9,23,'white');
  for(let j=0;j<4;j++){
    const x=-8+j*4;
    box(3.5,.96,1.1,x,1.73,20,'stuccoTrim');
    box(3.6,.1,1.16,x,2.26,20,'darkMetal');
    box(.82,.71,.63,x,2.65,20,'white');
    box(.57,.42,.06,x,2.66,19.66,'navy');
    box(1.76,.06,.44,x,5.45,20,'windowWarm');
  }
  for(const x of [-10,8]) box(.22,5.72,5.7,x,2.86,20.24,'stuccoTrim',solid);
  box(18.1,.16,5.5,-1,1.16,20.25,'concrete');
  box(18.1,.16,5.5,-1,5.64,20.25,'white');
}

function routes({box,sign}){
  function wall(x,z,w,d){
    box(w,5.72,d,x,2.86,z,'stuccoTrim',solid);
    box(w+.04,.15,d+.04,x,2.02,z,'woodLight');
  }
  // North entry, then left along the room's two single doors.
  wall(2,-19,4,.2);
  wall(8.13,-19,.34,.2);
  wall(-10.21,23.88,.19,12.76);
  wall(67.87,52.1,.19,3.96);
  wall(67.87,69,.19,22.4);
  wall(4,-6.24,.18,25.52);
  wall(8,-9.5,.18,19);
  wall(9,0,2,.2);
  wall(28.5,0,11,.2);
  wall(19,4,22,.2);
  wall(8,10.75,.18,13.5);
  for(const x of [4.4,7.6]) box(.12,4.34,.35,x,2.14,-19,'steel');
  sign('CHEMISTRY','179',3.74,.76,6,3.82,-19.21,{ry:Math.PI,bg:'#16374d'});
  for(let j=0;j<11;j++){
    const h=(j+1)*.17;
    box(4,h,.54,6,h/2,-19+.54*(j+.5),'concrete');
  }
  box(4,rear,30.56,6,rear/2,2.22,'stuccoTrim');
  box(4,.18,25.72,6,5.79,-6.23,'white');
  box(22,rear,4,19,rear/2,2,'stuccoTrim');
  box(26,.18,4,21,5.79,2,'white');
  for(let j=0;j<7;j++){
    box(1.68,.07,.49,6,5.65,-17+j*3.49,'windowWarm');
    box(1.68,.07,.49,9.5+j*3.67,5.65,2,'windowWarm');
    box(1.49,1.14,.09,10.4+j*2.77,3.51,3.84,j%2?'teal':'navy');
  }
  // Approaching the junction from opposite directions reverses the arrow.
  for(const z of [0,4]) box(2.12,1.08,.09,6,5.16,z,'darkMetal');
  sign('179  →','',1.96,.61,6,4.99,4.07,{bg:'#14394d'});
  sign('←  179','',1.96,.61,6,4.99,-.07,{ry:Math.PI,bg:'#14394d'});
  sign('←  179','',2.19,.63,32,3.42,.14,{bg:'#154650'});
  sign('←  179','',2.2,.66,82.4,2.58,40.85,{bg:'#154650'});
  // Raised entrance and sloping link between the glass overlook and old hall.
  for(let j=0;j<8;j++){
    const h=.155*(j+1);
    box(6,h,.5,-13.95+j*.5,h/2,12,'concrete',{ry:Math.PI/2});
  }
  box(3.42,.22,6.35,-11.65,4.44,12,'stuccoTrim');
  for(const d of [-1,1]){
    box(.15,3.1,.14,-10.24,2.77,12+d*1.49,'darkMetal');
    box(1.38,2.81,.08,-9.53,2.68,12+d*1.44,'clearGlass',solid);
    box(.1,2.89,.12,-8.87,2.68,12+d*1.44,'steel');
    box(.1,.54,.11,-8.94,2.27,12+d*1.33,'woodLight');
    box(.12,3.3,4.03,-10.2,2.91,12+d*3.51,'stuccoTrim',solid);
  }
  sign('CHEMISTRY','',5.92,.61,-13.39,4.42,12,{ry:west,bg:'#174351'});
  box(2.1,.15,11,3,1.48,12,'stuccoTrim',{rz:Math.atan(.63/2)});
  box(2,1.2,11,3,.6,12,'concrete');
  sign('←  179','CHEMISTRY',2.6,.8,7.86,3.52,12,{ry:west,bg:'#123a59'});
  // Sidelights, lab module fins and the canopy facing the bike path.
  box(.24,1,16.8,-10.36,.51,21.9,'concrete');
  for(let i=0;i<8;i++){
    const z=14.55+i*2.09;
    box(.16,3.04,2.04,-10.4,2.52,z,'teal');
    box(.07,2.89,1.98,-10.5,2.51,z,'glass');
    box(.47,3.13,.092,-10.53,2.52,z-1,'steel');
  }
  for(let i=0;i<9;i++) box(.67,6.48,.16,-10.49,7.85,11.11+i*2.28,'white');
  for(const y of [6.06,9.21]) box(.14,2.59,19.87,-10.37,y,20.32,'teal');
  box(.89,.21,19.91,-10.52,4.48,20.31,'white');
  for(const d of [-1,1]) box(.2,4.45,.2,-13.04,2.24,12+d*2.96,'steel');
  box(4,.09,6.34,-16.2,.005,12,'concrete');
  // Annex breezeway and east-west connector. The return corridor slopes up
  // northward to meet the same landing beside the classroom.
  wall(34,20.5,.19,41);
  wall(30,24.3,.19,40.6);
  wall(55.15,44.6,50.3,.19);
  wall(59.3,40.7,50.6,.19);
  wall(80.3,49.3,.19,9.4);
  wall(84.6,49.3,.19,18.6);
  wall(74.1,54,12.5,.19);
  wall(76.2,58,16.8,.19);
  box(4,rear,4,32,rear/2,2,'stuccoTrim');
  box(4,.12,11.16,32,.91,9.5,'stuccoTrim',{rx:Math.atan(.17)});
  for(const [x,z,w,d] of [[32,29.8,4,29.6],[57.1,42.65,46.3,3.9],[82.45,49.35,4.3,17.3],[74.1,56,12.5,4]]){
    box(w,.12,d,x,-.024,z,'stuccoTrim');
    box(w,.17,d,x,5.76,z,'white');
    const n=Math.ceil(Math.max(w,d)/5);
    for(let i=0;i<n;i++){
      const t=(i+.5)/n-.5;
      box(1.66,.07,.5,x+(w>d?w*t:0),5.62,z+(d>w?d*t:0),'windowWarm');
    }
  }
  for(let i=0;i<6;i++){
    const x=37+i*7.6;
    sign(i%2?'CHEMISTRY':'←  179','',2.89,.66,x,2.21,40.85,{bg:'#154650'});
    box(.14,1.51,2.44,30.18,2.48,16.8+4.3*i,i%2?'teal':'woodLight');
  }
  sign('CHEMISTRY ANNEX','',4.94,.73,67.6,4.12,56,{ry:west,bg:'#113559'});
  sign('←  179','',2.25,.62,84.43,2.51,56,{ry:west,bg:'#154650'});
  sign('179  →','',2.21,.64,30.17,2.51,42.6,{ry:Math.PI/2,bg:'#154650'});
  box(6.3,.1,5.4,64.9,.012,56,'concrete');
  box(2.41,.19,5.4,66.79,4.62,56,'white');
  for(const d of [-1,1]){
    box(1.45,2.73,.075,68.58,1.43,56+d*1.55,'clearGlass',solid);
    box(.11,2.77,.11,69.31,1.43,56+d*1.55,'steel');
  }
  for(const d of [-1,1]) box(.2,4.3,.38,67.9,2.14,56+d*1.81,'darkMetal',solid);
}
export function build(kit){
  routes(kit);
  atrium(kit);
  auditorium(kit);
  kit.interact({id:'CHEMISTRY_179',lx:16.5,lz:-15.12,radius:1.38,effect:'SHOWCASE',
    label:'Press E · Chemistry 179',title:'Chemistry 179',subtitle:'Lecture hall',
    toast:'Both rear doors open into the corridor to the addition and Annex.'});
}
