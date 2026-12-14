import {esauWest} from '../lobbyShells.js';
export const META={
  id:'B75_ESAU_HALL',slug:'b75_esau_hall',name:'Katherine Esau Science Hall',
  district:'ACADEMIC',campusId:1170,origin:esauWest,detailRadius:310,
  architecturalStyle:'Precast concrete, inset oxide-red window surrounds and glazed teaching wing',
  references:['https://localwiki.org/davis/Sciences_Laboratory_Building',
    'https://iet.ucdavis.edu/uc-davis-computing-access-and-printing-services/computer-classrooms/esau-hall']
};
export function build({box,cyl,sphere,sign,interact}){
  const solid={solid:true};
  box(8.6,.09,9,0,-.038,4,'concrete');
  box(22.83,.12,23,0,-.024,-11.5,'stuccoTrim');
  box(22.84,.26,23,0,5,-11.5,'white');
  box(22.84,5,.2,0,2.5,-22.91,'stuccoTrim',solid);
  box(22.84,1.15,.65,0,15.63,0,'stucco');
  for(const d of [-1,1]){
    box(.19,5,23,d*11.32,2.5,-11.5,'stuccoTrim',solid);
    box(7.47,15.1,.48,d*7.68,7.55,0,'stucco',solid);
    box(7.46,.95,.54,d*7.68,.48,0,'warmBrick');
    for(let i=0;i<3;i++){
      const y=2.72+5.1*i;
      for(const x of [d*5.95,d*9.37]){
        box(2.24,2.88,.23,x,y,.32,'warmBrick');
        box(1.86,2.54,.14,x,y,.44,'darkMetal');
        box(1.84,2.48,.04,x,y,.53,'glass');
        box(.07,2.49,.06,x,y,.57,'steel');
        box(1.87,.07,.06,x,y+.56,.57,'steel');
      }
    }
    box(.43,11.55,.68,d*3.82,9.32,0,'warmBrick');
    box(2.62,3.23,.05,d*2.67,1.63,-.51,'clearGlass',solid);
    for(const x of [1.36,2.67,3.95]) box(.088,3.3,.16,d*x,1.65,-.5,'bronze');
    box(5.6,.13,.73,d*7.46,.52,-3.35,'woodLight',solid);
    for(const offset of [-2,2]) box(.26,.52,.69,d*7.46+offset,.26,-3.35,'darkMetal');
    cyl(.52,.38,.83,d*4.05,.42,-2,'terracotta',{segs:9});
    for(let j=-2;j<=2;j++) sphere(.44,d*4.05+j*.23,1.44-.12*Math.abs(j),-2,'canopyGreen',{sx:.5,sy:1.92,segs:8});
    box(9.94,4.85,.18,d*6.32,2.43,-6.55,'stucco',solid);
    box(7.83,2.02,.1,d*6.22,2.52,-6.38,'wood');
    for(let j=-2;j<=2;j++){
      box(1.25,1.78,.052,d*6.22+j*1.49,2.53,-6.3,j%2?'pubGreen':'white');
      for(let k=0;k<4;k++) box(.85-k*.1,.045,.06,d*6.22+j*1.49,2.52-k*.16,-6.25,j%2?'white':'teal');
    }
  }
  box(7.93,.84,1.66,0,3.61,.18,'warmBrick');
  sign('KATHERINE ESAU SCIENCE HALL','',7.65,.68,0,3.6,1.03,{bg:'#984a36',fg:'#fff2d9'});
  box(7.34,11.12,.1,0,9.5,.06,'glass');
  box(7.34,10.86,.1,0,9.55,-1.5,'darkMetal');
  for(let j=-2;j<=2;j++) box(.07,11.1,.15,j*1.44,9.52,.18,'steel');
  for(let j=0;j<6;j++) box(7.36,.08,.15,0,4.01+j*2.2,.19,'steel');
  // A ground-floor interpretation of the 2020 teaching room (two banks of 20).
  sign('COMPUTER CLASSROOM','',3.66,.48,0,3.22,-6.36,{bg:'#183747'});
  box(2.75,1.96,.19,0,3.92,-6.55,'stucco');
  for(let j=0;j<16;j++) for(let k=-11;k<=10;k++) if((j+k)%2===0)
    box(1,.015,1,k+.5,.044,-7.28-j,'concrete');
  for(let j=0;j<7;j++) for(let k=-2;k<=2;k++)
    box(2.11,.07,.82,4.52*k,4.81,-2-j*3.2,'windowWarm');
  for(const d of [-1,1]){
    box(4.4,2.41,.14,d*6.47,2.81,-22.7,'darkMetal');
    box(4.03,2.05,.09,d*6.47,2.81,-22.59,'navy');
    for(let j=0;j<4;j++){
      const z=-9.46-j*2.81;
      box(7.83,.11,1.04,d*5.54,.84,z,'woodLight',solid);
      for(const x of [1.85,9.21]) box(.14,.82,.94,x*d,.42,z,'darkMetal');
      for(let k=0;k<5;k++){
        const x=d*(2.46+1.54*k);
        box(.09,.49,.1,x,1.12,z-.21,'darkMetal');
        box(.82,.53,.09,x,1.4,z-.19,'darkMetal');
        box(.75,.45,.024,x,1.4,z-.13,'navy');
        box(.61,.045,.21,x,.93,z+.25,'darkMetal');
        cyl(.06,.24,.46,x,.27,z+.96,'steel',{segs:6});
        box(.61,.1,.59,x,.54,z+.96,'darkMetal');
        box(.59,.68,.1,x,.84,z+1.23,'darkMetal');
      }
    }
  }
  box(7.6,2.22,.16,0,2.37,-22.7,'steel');
  box(7.41,2.06,.09,0,2.37,-22.59,'white');
  box(2.6,1.07,1.07,4,.54,-20.84,'wood',solid);
  box(.77,.5,.13,4,1.41,-20.48,'darkMetal');
  // Roof conservatory with a pitched glass canopy over the specimen benches.
  for(const d of [-1,1]){
    box(6.42,.08,18,d*3,20.47,-11,'glass',{rz:-d*.32});
    box(.1,3.36,18,d*6,17.85,-11,'glass');
    box(12,3.36,.08,0,17.85,-11+d*9,'glass');
    box(2,.73,16,d*3,16.58,-11,'wood');
    for(let j=0;j<=9;j++){
      box(.11,3.4,.11,d*6,17.86,-2-2*j,'steel');
      box(6.45,.12,.12,d*3,20.47,-2-2*j,'steel',{rz:-d*.32});
      sphere(.85,d*3,17.4,-3-1.74*j,j%2?'pubGreen':'canopyGreen',{sy:1.6,segs:7});
    }
  }
  interact({id:'ESAU_LAB',lx:0,lz:-4.5,radius:1.9,effect:'SHOWCASE',label:'Press E · Katherine Esau',
    title:'Katherine Esau Science Hall',subtitle:'Plant anatomy',toast:'Look above the west entrance for the rooftop greenhouse.'});
}
