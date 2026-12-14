import {freeThrow} from './basketball.js';

// The west gym's long walls follow the diagonal along Orchard Road.
const a=.39,c=Math.cos(a),s=Math.sin(a);
export const gymPoint=(x,z)=>[-26+c*x-s*z,-30+s*x+c*z];
export function fourCourts(kit){
  const solid={solid:true};
  function piece(w,h,d,x,y,z,mat,opts={}){
    const [u,v]=gymPoint(x,z);
    kit.box(w,h,d,u,y,v,mat,{ry:-a,...opts});
  }
  piece(33,.12,77,0,.05,0,'woodLight');
  piece(34,.56,78,0,14.98,0,'white',solid);
  piece(33,14.8,.34,0,7.42,-38.5,'stucco',solid);
  for(const side of [-1,1]){
    piece(.38,14.8,77,side*16.5,7.42,0,'stucco',solid);
    for(let j=-6;j<=6;j++){
      piece(.52,14.8,.32,side*16.5,7.4,j*5.9,'concrete');
      piece(.55,3.1,5.53,side*16.5,10.5,j*5.9,'teal');
      piece(.68,.14,5.72,side*16.5,12.16,j*5.9,'white');
    }
    piece(13.6,14.8,.38,side*9.7,7.42,38.5,'stucco',solid);
    piece(33,.12,.1,0,9,side*38.72,'steel');
    // Tan walking lane and blue running lanes, overlooking the gym.
    piece(3.7,.34,77,side*14.58,5.23,0,'navy',solid);
    piece(25.5,.34,3.7,0,5.23,side*36.6,'navy',solid);
    piece(1.31,.035,77,side*15.67,5.43,0,'sandstone');
    piece(30,.035,1.31,0,5.43,side*37.67,'sandstone');
    piece(.06,.035,74,side*13.93,5.43,0,'white');
    piece(28,.035,.06,0,5.43,side*35.95,'white');
    piece(.13,1.15,69.5,side*12.79,5.98,0,'glass',solid);
    piece(.16,1.15,0.16,side*12.79,5.98,34.68,'steel');
    piece(.13,.1,69.5,side*12.79,6.59,0,'steel');
    piece(25.58,1.15,.13,0,5.98,side*34.72,'glass',solid);
    piece(25.58,.1,.13,0,6.59,side*34.72,'steel');
    for(let j=-8;j<=8;j++) piece(.11,1.21,.11,side*12.79,6,j*4,'steel');
  }
  piece(5.8,10,.36,0,9.7,38.5,'stucco');
  for(let j=-6;j<=6;j++){
    piece(33,.42,.31,0,13.87,j*5.8,'steel');
    for(const x of [-8,8]) piece(6,.12,.41,x,13.52,j*5.8,'white');
  }
  for(const z of [-26,-9,8,25]){
    const [u,v]=gymPoint(0,z);
    kit.ring(1.63,1.71,u,.151,v,'navy',{rx:-Math.PI/2});
    piece(.08,.025,14.6,0,.133,z,'navy');
    for(const side of [-1,1]){
      piece(27,.026,.09,0,.132,z+side*7.3,'navy');
      piece(.09,.026,14.6,side*13.5,.132,z,'navy');
      piece(4.9,.025,3.62,side*11,.135,z,'gold');
      piece(.21,7.36,.21,side*13.11,6.77,z,'steel');
      piece(.12,1.19,1.84,side*12.28,3.56,z,'white');
      piece(1.05,.14,.14,side*12.84,3.5,z,'steel');
      const [x,r]=gymPoint(side*11.91,z);
      kit.ring(.198,.248,x,3.05,r,'hotRed',{rx:-Math.PI/2});
      const [p,q]=gymPoint(side*8.55,z);
      kit.ring(1.73,1.81,p,.163,q,'navy',{rx:-Math.PI/2});
    }
  }
  const [fx,fz]=gymPoint(6.82,25);
  freeThrow(kit,'ARC_FREE_THROW',fx,fz,a);
  const [tx,tz]=gymPoint(0,36.61);
  const [bx,bz]=gymPoint(0,39.9);
  kit.sign('INDOOR TRACK','LEVEL 2   •   7.65 LAPS / MILE',5.8,1.26,bx,3.6,bz,{ry:-a});
  kit.interact({id:'ARC_TRACK_UP',lx:bx,lz:bz,radius:2.8,effect:'ELEVATOR',cooldownMs:2500,
    teleportWorld:{x:tx-882,y:5.51,z:tz-110},label:'Press E · Take lift to indoor track',
    title:'Indoor track',subtitle:'Level 2',toast:'Run the blue lanes. Return here for the lift down.'});
  kit.interact({id:'ARC_TRACK_DOWN',lx:tx,ly:5.5,lz:tz,yRadius:1.7,radius:2.45,effect:'ELEVATOR',
    teleportWorld:{x:bx-882,y:.14,z:bz-110},label:'Press E · Return to gym floor',
    title:'Gym floor',subtitle:'Level 1',toast:'Follow the signs back to the fitness center.'});
}
