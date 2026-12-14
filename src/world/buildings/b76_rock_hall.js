import {rock,rockPitch,rockTier} from '../physicalSciences.js';

export const META={
  id:'B76_ROCK_HALL',slug:'b76_rock_hall',name:'Peter A. Rock Hall • 194',
  campusId:578,origin:rock,district:'PHYSICAL_SCIENCES',detailRadius:340,
  architecturalStyle:'Columned concrete portico and wood-lined tiered lecture hall',
  references:['https://registrar.ucdavis.edu/faculty-staff/classroom/ga/rock-194',
    'https://local-resources.ucdavis.edu/local_resources/images/room-lookup/Rock%20Hall%20front%209-25-2013.jpg',
    'https://local-resources.ucdavis.edu/local_resources/images/room-lookup/Rock%20Hall%20back%209-25-2013.jpg']
};
const solid={solid:true},north=Math.PI;
function entrance({box,cyl,sign}){
  box(18,.086,6,0,.018,-3.7,'concrete');
  box(21.38,.86,39,0,11.4,19,'stuccoTrim',solid);
  box(20.64,.12,36,0,11.88,20,'darkMetal');
  box(21.4,1.72,.62,0,10.18,.03,'stuccoTrim');
  sign('PETER  A.  ROCK  HALL','',12.6,1.23,0,10.18,-.33,{ry:north,bg:'#e4dfcd',fg:'#35393d'});
  for(let i=0;i<10;i++){
    const h=.156*(i+1);
    box(17,h,.47,0,h/2,-1.105+i*.47,'concrete');
  }
  for(const x of [-10,-6,-2,2,6,10]) cyl(.28,.32,10.2,x,5.12,.28,'stuccoTrim',{segs:16,solid:true});
  box(20.86,1.56,2.64,0,.78,4.68,'concrete');
  for(let j=0;j<8;j++){
    const h=1.56+.175*(j+1);
    box(20.86,h,.5,0,h/2,6.25+j*.5,'concrete');
    box(20.86,.026,.055,0,h,6.04+j*.5,'steel');
  }
  box(20.86,rockTier(0),3,0,rockTier(0)/2,11.5,'concreteDark');
  for(const d of [-1,1]){
    box(.41,10.97,34.65,d*10.26,5.485,21.21,'concrete',solid);
    box(.92,10.96,2.4,d*9.99,5.48,3,'stuccoTrim',solid);
    for(let i=0;i<11;i++) box(.25,10.96,.35,d*10.47,5.48,5+i*3,'stuccoTrim');
    box(.26,.99,29,d*10.48,9,20,'teal');
    box(2.2,1.56,4.8,d*9.53,.78,1,'concrete',solid);
    box(1.71,9.41,.18,d*9.45,6.26,4,'stuccoTrim',solid);
    for(const x of [4,6,8]) box(.095,2.91,.15,d*x,3,4,'darkMetal');
    box(6.6,2.88,.052,d*5.32,3,4,'clearGlass',solid);
    box(.12,2.9,.18,d*2,3,4,'darkMetal');
    box(1.9,2.86,.065,d*2,3,5,'clearGlass',{ry:Math.PI/2,solid:true});
    box(.11,.63,.1,d*1.9,2.75,5.75,'steel');
  }
  box(17.4,5.13,.08,0,7,4,'glass');
  for(let i=-4;i<=4;i++) box(.1,5.16,.18,i*2,7,4,'darkMetal');
  for(const y of [4.46,8.97]) box(18.5,.13,.23,0,y,3.97,'steel');
  box(20.6,1.5,.3,0,10.23,4,'stuccoTrim');
  // The glazed lobby stops at the wood rear wall of the windowless hall.
  for(const [x,w] of [[0,9.23],[-8.52,3.24],[8.52,3.24]]){
    box(w,8,.3,x,6.96,10.7,'wood',solid);
    for(let i=.13;i<w;i+=.21) box(.048,7.9,.065,x-w/2+i,6.98,10.88,'espresso');
  }
  for(const d of [-1,1]){
    box(2.31,5.2,.31,d*5.76,8.36,10.7,'wood');
    sign('194','',1.37,.61,d*5.76,6.22,10.5,{ry:north,bg:'#112f48'});
    sign('EXIT','',.84,.37,d*5.76,6.13,10.92,{bg:'#007058'});
    // Recessed door frames at the upper aisle entries.
    for(const edge of [-1,1]) box(.105,2.84,.37,d*5.76+edge*1.1,4.37,10.7,'espresso');
    box(1.17,.86,.17,d*1.52,7.11,10.94,'darkMetal');
    box(1,.72,.11,d*1.52,7.11,11.05,'glass');
  }
}

function seating({box,collide,cyl}){
  // 16 rows of 5 + 16 + 5. One collider per bank keeps both aisles open.
  for(let j=0;j<16;j++){
    const y=rockTier(j),z=13+(j+.5)*rockPitch;
    box(20.18,y,rockPitch,0,y/2,z,'concreteDark');
    for(const x of [-5.76,5.76]) box(1.83,.023,.06,x,y,z+.5,'sandstone');
    for(const [center,count] of [[-8.09,5],[0,16],[8.09,5]]){
      collide(center,z,count*.6,.74,1.08,{baseOffset:y});
      for(let k=0;k<count;k++){
        const x=center+(k-(count-1)/2)*.6;
        box(.54,.14,.52,x,y+.46,z,'darkMetal');
        box(.545,.71,.14,x,y+.74,z-.24,'concreteDark',{rx:-.11});
        cyl(.068,.068,.51,x,y+1.08,z-.278,'concreteDark',{rz:Math.PI/2,segs:8});
        box(.5,.48,.07,x,y+.73,z-.335,'darkMetal',{rx:-.11});
        box(.065,.65,.4,x+.285,y+.33,z,'stuccoTrim');
        box(.08,.07,.56,x+.285,y+.67,z,'espresso');
      }
    }
  }
}

function teachingWall({box,cyl,sign}){
  box(20.23,.09,7.8,0,-.012,34.5,'concreteDark');
  box(20.92,11,.31,0,5.5,38.39,'stucco',solid);
  for(let i=0;i<4;i++){
    const x=(i-1.5)*3.92;
    box(3.93,2.56,.13,x,2.47,38.14,'steel');
    box(3.8,2.4,.1,x,2.47,38,'teal');
  }
  box(15.8,.09,.33,0,1.15,37.95,'steel');
  box(20,.24,4,0,9.84,36.14,'wood',{rx:.34});
  for(let i=-20;i<=20;i++) box(.06,.12,4,i*.48,9.68,36.14,'espresso',{rx:.34});
  for(const d of [-1,1]){
    const x=d*4.37;
    box(7.67,4.97,.12,x,5.34,37.27,'darkMetal');
    box(7.47,4.79,.09,x,5.34,37.16,'white');
    box(7.96,.27,.36,x,7.88,37.21,'white');
    box(.1,5.6,27,d*10,5.77,24,'stuccoTrim');
    box(.12,2.67,1.65,d*9.91,1.35,34.14,'sandstone');
    box(.12,.08,1.47,d*9.8,1.05,34.14,'steel');
    sign('EXIT','',.75,.35,d*9.82,2.97,34.14,{ry:-d*Math.PI/2,bg:'#007058'});
    // Periodic tables flanking the projection screens.
    box(.1,2.49,4.38,d*9.88,5.69,33.56,'white');
    for(let j=0;j<18;j++){
      const h=j<2?1.69:j<12?.86:1.44;
      box(.05,h,.18,d*9.8,4.8+h/2,31.64+j*.223,j<2?'woodLight':j<12?'concrete':'teal');
    }
  }
  for(const x of [-8.96,0,8.96]) box(.66,1.24,.61,x,7.18,36.82,'stuccoTrim',{rx:-.2});
  for(const [x,w,z] of [[-2.08,2.92,34.17],[1.17,3.14,34.17],[8.2,1.66,36.6]]){
    box(w,1.02,1.11,x,.53,z,x>0?'wood':'woodLight',solid);
    box(w+.14,.11,1.2,x,1.1,z,'darkMetal');
  }
  box(.84,.52,.1,1.36,1.56,34.24,'darkMetal');
  box(.76,.43,.05,1.36,1.56,34.16,'navy');
  box(.07,.45,.08,1.36,1.35,34.36,'steel');
  box(.48,.29,.07,.32,1.29,34.45,'navy',{rx:-.56});
  for(let i=0;i<5;i++) for(let k=-2;k<=2;k++){
    const z=12.91+i*4.81;
    cyl(.61,.61,.092,k*4,10.91,z,'windowWarm',{segs:12});
    cyl(.29,.29,.083,k*4+1.28,10.92,z,'steel',{segs:10});
  }
}
export function build(kit){
  entrance(kit);
  seating(kit);
  teachingWall(kit);
  kit.interact({id:'ROCK_194',lx:0,lz:32,radius:1.84,effect:'SHOWCASE',
    label:'Press E · Rock 194',title:'Peter A. Rock Hall',subtitle:'Chemistry 194',
    toast:'From the demonstration bench, look back at all 416 seats.'});
}
