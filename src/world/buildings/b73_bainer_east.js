import {bainerEast} from '../physicalSciences.js';
export const META={
  id:'B73_BAINER_EAST',slug:'b73_bainer_east',name:'Bainer Hall • East steps',
  district:'ENGINEERING',campusId:618,origin:bainerEast,detailRadius:300,
  architecturalStyle:'Precast facade and raised glazed lobby opposite Roessler',
  references:['https://localwiki.org/davis/Bainer_Hall','https://arms.engr.ucdavis.edu/visit/',
    'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=38.537396,-121.752121&heading=255']
};
import {studyTable,windowBar} from './studyFurniture.js';
export function build(kit){
  const {box,sign,cyl,sphere,interact}=kit;
  const solid={solid:true};
  // Back glazing is set behind the column line, with bronze window framing.
  box(36.28,1.44,17.5,0,.72,-3.25,'concrete');
  box(36.3,4.2,.2,0,3.52,-11.93,'stuccoTrim',solid);
  box(36.3,.2,12,0,5.61,-6,'white');
  for(const d of [-1,1]){
    box(.32,4.2,12.7,d*17.99,3.5,-5.67,'stucco',solid);
    windowBar(kit,d*9.98,1.44,.03,15.26);
    studyTable(kit,d*6.2,1.44,-5.5);
    for(let j=0;j<4;j++){
      const x=d*(2.6+j*4.12);
      box(3.17,.06,.42,x,5.46,-4,'windowWarm');
      box(3.17,.06,.42,x,5.46,-9,'windowWarm');
      box(2.6,1.52,.14,x,3.58,-11.74,'wood');
      box(2.42,1.35,.14,x,3.58,-11.65,j%2?'navy':'teal');
      for(let k=0;k<3;k++) box(1.83-k*.24,.055,.04,x,3.86-k*.22,-11.55,'white');
    }
    // Stair flights flanking a central landing at the rear of the lobby.
    for(let j=0;j<12;j++){
      const h=.165*(j+1);
      box(2.5,h,.34,d*1.33,1.44+h/2,-5.8-j*.33,'concrete');
      box(2.5,.04,.05,d*1.33,1.44+h,-5.65-j*.33,'steel');
    }
    box(.08,.08,4.42,d*2.54,3.48,-7.6,'bronze',{rx:.464});
    for(let k=0;k<6;k++) box(.05,.98,.05,d*2.54,2.1+.33*k,-5.8-.66*k,'steel');
  }
  box(5.24,1.98,2.3,0,2.43,-10.73,'concrete');
  for(const d of [-1,1]) kit.collide(d*2.55,-8.68,.1,6,2.8,{baseOffset:1.44});
  sign('ENGINEERING','BAINER HALL',3.5,.65,0,4.72,-11.7,{bg:'#173650'});
  for(let i=-11;i<=11;i++){
    const x=i*1.53;
    if(i!==0) box(1.52,3.96,.044,x,3.47,.64,'clearGlass',solid);
    else box(1.52,1.21,.044,x,4.86,.64,'clearGlass');
    for(const side of [-1,1]) box(.052,4.05,.16,x+side*.76,3.52,.64,'bronze');
    box(1.55,.083,.16,x,4.21,.68,'bronze');
    if(Math.abs(i)===1) box(1.51,.1,.19,x,2.55,.78,'steel');
  }
  box(36.1,8.42,4.47,0,9.79,1.86,'stuccoTrim',solid);
  box(36.98,.38,5.86,0,14.12,2.27,'white');
  box(36.03,.68,4.61,0,5.7,1.98,'concrete');
  for(let i=-3;i<=3;i++){
    const x=i*5.12;
    for(const y of [7.96,11.89]){
      box(4.95,3.75,.19,x,y,4.16,'stucco');
      box(4.73,3.55,.16,x,y,4.29,'stuccoTrim');
      for(const side of [-1,1]){
        const u=x+side*1.14;
        box(1.16,2.74,.22,u,y,4.42,'concrete');
        box(.91,2.51,.11,u,y,4.59,'darkMetal');
        box(.71,2.35,.084,u,y,4.69,'teal');
        box(1.27,.105,.44,u,y-1.35,4.59,'white');
      }
    }
    for(const d of [-1,1]) box(.14,8.58,.45,x+d*2.39,9.86,4.38,'white');
  }
  for(const d of [-1,1]){
    for(let i=0;i<3;i++) box(.65,4.17,.74,d*(7.68+5.12*i),3.48,3.87,'stuccoTrim',solid);
    box(12.51,1.63,.49,d*11.67,.81,5.53,'concrete',solid);
    box(.42,1.61,3.74,d*5.59,.8,7.29,'concrete',solid);
    box(.45,.16,3.86,d*5.59,1.66,7.29,'stuccoTrim');
    box(.082,.083,4.02,d*5.22,1.64,7.31,'steel',{rx:.38});
    for(let k=0;k<4;k++) cyl(.044,.046,.91,d*5.22,1.9-k*.42,5.64+k*1.07,'steel',{segs:7});
    for(let j=0;j<7;j++){
      const x=d*(7.23+j*1.12);
      box(.08,.08,1.48,x,.94,7,'steel');
      for(const side of [-1,1]) cyl(.04,.04,.92,x,.48,7+side*.7,'steel',{segs:6});
    }
    cyl(.23,.42,5.34,d*15.5,2.67,7.33,'wood',{segs:9,solid:true});
    sphere(3.28,d*15.5,7.14,7.33,'canopyGreen',{segs:9,sy:1.14});
  }
  for(let i=0;i<9;i++){
    const h=(9-i)*.16;
    box(10.8,h,.406,0,h/2,5.7+i*.4,'concrete');
    box(10.8,.048,.075,0,h,5.87+i*.4,'stuccoTrim');
  }
  sign('B A I N E R   H A L L','',5.12,.57,0,5.76,4.36,{bg:'#d7cebb',fg:'#2d3333'});
  interact({id:'BAINER_EAST_STEPS',lx:0,lz:3.66,ly:1.44,radius:2.26,effect:'SHOWCASE',
    label:'Press E · Bainer Hall',title:'Bainer Hall',subtitle:'East entrance',
    toast:'Follow the north side of Bainer to the Engineering Student Design Center.'});
}
