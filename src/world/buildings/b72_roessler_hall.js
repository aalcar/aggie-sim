import {roessler,rampPoint,rampLength,tierFloor,tierHeight} from '../physicalSciences.js';

export const META={
  id:'B72_ROESSLER_HALL',slug:'b72_roessler_hall',name:'Roessler Hall • Room 66',
  district:'PHYSICAL_SCIENCES',campusId:776,origin:roessler,detailRadius:315,
  architecturalStyle:'Brick and exposed concrete lecture block with planted embankments',
  references:['https://registrar.ucdavis.edu/faculty-staff/classroom/ga/roessler-66',
    'https://localwiki.org/davis/Roessler_Hall',
    'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=38.537315,-121.752018&heading=151']
};
const solid={solid:true},north=Math.PI;

function approach({box,cyl,sphere}){
  // Follow the same arc length and incline as wheel and foot contact.
  const n=54,step=rampLength/n;
  for(let i=0;i<n;i++){
    const [x,z,ry]=rampPoint((i+.5)*step),h=.04+(i+.5)*tierHeight/n;
    box(2.91,h+.04,step+.17,x,h/2-.02,z,'concrete',{ry});
    for(const d of [-1,1]){
      const X=x+d*1.39*Math.cos(ry),Z=z-d*1.39*Math.sin(ry);
      box(.13,.19,step+.16,X,h+.08,Z,'stuccoTrim',{ry,solid:true,collideH:1.04});
      box(.062,.065,step+.14,X,h+.96,Z,'steel',{ry,rx:-.055});
      if(i%3===1) cyl(.037,.04,.91,X,h+.48,Z,'steel',{segs:7});
    }
  }
  box(12,tierHeight,3,-17,tierHeight/2,7.5,'concrete');
  box(12,.95,.18,-17,2.12,8.97,'concrete',solid);
  box(.2,.95,3,-22.9,2.12,7.5,'concrete',solid);
  // Ground cover steps up to the outer walls behind a low curved curb.
  for(const d of [-1,1]){
    for(let j=0;j<14;j++){
      const x=d*(5.8+j*.93),depth=8.15-Math.max(0,j-10)**2*.24;
      for(let k=0;k<7;k++){
        const z=-(k+.5)*depth/7,h=2.96-.39*k;
        box(.97,h,depth/7+.04,x,h/2,z,'canopyGreen');
        sphere(.66,x,h,z,(j+k)%3?'pubGreen':'canopyGreen',{sy:.51,segs:6});
      }
      box(.98,.53,.32,x,.26,-depth,'concrete',solid);
    }
    box(.31,2.98,8.34,5.12*d,1.49,-4.11,'concrete',{rx:.3,solid:true});
    box(.41,2.53,8.5,5.12*d,.35,-4.1,'concrete');
    cyl(.19,.38,5,d*13,2.55,-3.2,'wood',{segs:9});
    sphere(3.59,d*13,6.53,-3.2,'canopyGreen',{sy:1.18,segs:10});
  }
  box(9.82,.13,13,0,.019,-6.4,'concrete');
}
function auditorium({box,cyl,sign,collide}){
  // Center vestibule and two side aisles meet the upper cross aisle.
  for(let j=0;j<10;j++){
    const h=(j+1)*.165;
    box(22.8,h,.505,0,h/2,2.25+j*.5,'concrete');
    box(22.78,.026,.07,0,h,2.04+j*.5,'steel');
  }
  box(22.9,tierHeight,2,0,tierHeight/2,8,'concreteDark');
  for(const side of [-1,1]){
    box(9.82,6.5,.25,side*6.54,3.25,6.8,'wood',solid);
    for(let i=0;i<15;i++) box(.042,4.8,.06,side*(1.85+i*.65),4.09,6.96,'espresso');
    box(.32,6.47,.45,side*1.55,3.23,6.8,'woodLight',solid);
    box(.21,6.42,14.25,side*11.46,3.21,16.21,'stuccoTrim',solid);
    box(.22,6.42,5.98,side*11.46,3.21,3,'stuccoTrim',solid);
    if(side>0) box(.36,6.42,2.9,side*11.46,3.21,7.5,'stuccoTrim',solid);
  }
  // 9 full rows of 20 plus six seats on the short rear row.
  for(let j=0;j<10;j++){
    const y=tierFloor(j),z=9.5+j;
    box(22.8,y,1,0,y/2,z,'concreteDark');
    box(22.8,.035,.075,0,y,z+.45,'concrete');
    for(const d of [-1,1]){
      const count=j?10:3;
      for(let k=0;k<count;k++){
        const x=d*((k+.5)*.79+(k>=4?1.95:0));
        box(.68,.17,.57,x,y+.45,z,'sandstone');
        box(.67,.7,.15,x,y+.77,z-.29,'sandstone',{rx:-.11});
        box(.65,.52,.085,x,y+.75,z-.40,'espresso',{rx:-.11});
        box(.09,.63,.46,x+d*.36,y+.34,z,'darkMetal');
        box(.11,.066,.62,x+d*.36,y+.68,z,'wood');
      }
      if(j) for(const [x,w] of [[1.58,3.16],[7.48,4.74]])
        collide(d*x,z,w,.68,1.1,{baseOffset:y});
      else collide(d*1.19,z,2.38,.68,1.1,{baseOffset:y});
    }
  }
  box(22.98,.075,4.5,0,.005,21.25,'stuccoTrim');
  box(23,6.5,.36,0,3.25,23.42,'stucco',solid);
  for(let k=-1;k<=1;k++){
    box(5.17,2.48,.18,k*5.21,2.2,23.1,'white');
    box(5.01,2.26,.13,k*5.21,2.2,22.94,'teal');
    box(5.17,.075,.35,k*5.21,1.05,22.8,'steel');
    box(5.12,.13,.23,k*5.21,3.62,22.75,'windowWarm');
  }
  box(2.6,1.06,1.14,0,.57,21.23,'woodLight',solid);
  box(2.77,.12,1.27,0,1.15,21.23,'darkMetal');
  box(.71,.48,.1,.7,1.51,21.41,'steel');
  for(let k=0;k<6;k++) for(let i=-4;i<=4;i++)
    cyl(.18,.18,.068,i*2.48,6.39,7.93+k*2.79,'windowWarm',{segs:10});
  box(.64,.31,.58,0,5.82,11,'white');
  box(.14,.5,.14,0,6.2,11,'steel');
  sign('66','ROESSLER HALL',1.6,.84,0,5.18,6.52,{ry:north});
}
export function build(kit){
  const {box,sign}=kit;
  // The eastern shrine and pendulum remain attached via b42.
  box(35.3,3.27,35.56,0,8.095,17.78,'brick',solid);
  box(35.3,6.46,12,0,3.23,29.55,'warmBrick',solid);
  box(37.8,.52,38,0,9.68,17.8,'concrete');
  box(37.3,.14,37.7,0,10,17.8,'stuccoTrim');
  box(23.1,.16,23.6,0,6.49,11.8,'stuccoTrim');
  for(const d of [-1,1]){
    for(const [z,len] of [[3,6],[16.28,14.56]]) box(6.08,6.46,len,d*14.6,3.23,z,'brick',solid);
    if(d===1) box(6.08,6.46,3,d*14.6,3.23,7.5,'brick',solid);
    box(12.73,6.44,.35,d*11.3,3.22,0,'brick',solid);
    for(let k=0;k<7;k++){
      box(.24,6.33,.42,d*(5.3+2*k),6.28,-.25,'concrete');
      box(.15,6.33,.2,d*(5.3+2*k),6.28,-.51,'steel');
    }
    for(let j=0;j<8;j++){
      box(.29,3.17,.31,d*17.76,7.94,2.2+j*4.51,'concrete');
      box(.17,1.88,3.7,d*17.72,7.92,4.45+j*4.5,'teal');
    }
    box(3.57,3.23,.25,d*3.32,1.62,0,'teal',solid);
    box(.51,3.49,.57,d*4.65,1.75,-.3,'concrete',solid);
    for(let j=0;j<4;j++) box(.088,3.19,.16,d*(1.53+j*.94),1.6,-.21,'bronze');
    box(.12,2.76,1.28,d*1.56,1.4,.58,'glass');
    box(.12,.1,1.35,d*1.56,1,.58,'bronze');
  }
  box(6.09,2.01,3.07,-14.6,5.46,7.5,'brick',solid);
  sign('66','',.71,.6,-17.74,3.06,5.55,{ry:-Math.PI/2});
  box(10.5,3.27,.49,0,4.94,0,'brick');
  box(35.82,.42,.85,0,9.34,-.34,'concrete');
  box(35.84,.26,.88,0,3.39,-.33,'concrete');
  for(let j=-3;j<=3;j++){
    const x=j*4.45;
    box(3.88,2.21,.31,x,7.89,-.26,'concreteDark');
    box(3.65,2.02,.15,x,7.89,-.47,'teal');
    for(const dx of [-1.22,0,1.22]) box(.085,2.07,.17,x+dx,7.89,-.57,'steel');
    box(4.28,.19,1.2,x,9.04,-.58,'concrete');
  }
  // Light baffles and wood valance over the back doors.
  box(3.19,1.47,.34,0,5.71,6.8,'wood');
  for(const x of [-9,9]){
    box(1.7,.32,.24,x,2.98,23.11,'steel');
    box(1.49,.14,.08,x,2.94,22.96,'windowWarm');
    box(.6,.95,.5,x,5.2,22.79,'darkMetal');
  }
  box(11,.9,2.56,0,3.56,-.99,'concrete');
  box(10.62,.49,.18,0,2.96,-.07,'teal');
  sign('R O E S S L E R   H A L L','',6.53,.64,0,3.59,-2.32,{ry:north,bg:'#c5b9a5',fg:'#25282a'});
  sign('66','',.7,.65,2.95,1.98,-.42,{ry:north});
  approach(kit);
  auditorium(kit);
  kit.interact({id:'ROESSLER_66',lx:0,lz:8,ly:1.65,radius:1.9,effect:'SHOWCASE',
    label:'Press E · Roessler 66',title:'Roessler 66',subtitle:'Physics lecture hall',
    toast:'The two aisles lead down to the demonstration bench and movable chalkboards.'});
}
