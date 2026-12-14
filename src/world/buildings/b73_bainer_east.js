import {bainerEast} from '../physicalSciences.js';
export const META={
  id:'B73_BAINER_EAST',slug:'b73_bainer_east',name:'Bainer Hall • East steps',
  district:'ENGINEERING',campusId:618,origin:bainerEast,detailRadius:300,
  architecturalStyle:'Precast facade and raised glazed lobby opposite Roessler',
  references:['https://localwiki.org/davis/Bainer_Hall','https://arms.engr.ucdavis.edu/visit/',
    'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=38.537396,-121.752121&heading=255']
};
export function build({box,sign,cyl,sphere,interact}){
  const solid={solid:true};
  // Back glazing is set behind the column line, with bronze window framing.
  box(35.96,1.44,5.74,0,.72,2.63,'concrete');
  box(35.95,4.36,.47,0,3.61,.24,'darkMetal',solid);
  for(let i=-11;i<=11;i++){
    const x=i*1.53;
    box(1.44,3.81,.1,x,3.48,.54,'teal');
    box(1.42,3.81,.08,x,3.48,.64,'glass');
    box(.064,4.05,.16,x+.76,3.52,.64,'bronze');
    box(1.55,.083,.16,x,4.21,.68,'bronze');
    if(Math.abs(i)<=1){
      box(1.51,.1,.19,x,2.55,.78,'steel');
      box(.057,.62,.1,x+.54,2.6,.79,'white');
    }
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
