import {guide,lamps,markings} from './athletics.js';
export const META={
  id:'B65_WELCH',slug:'b65_welch',name:'Marya Welch Tennis Center',district:'ATHLETICS_NORTH',
  campusId:null,origin:{x:-175,z:-275,yaw:.218},detailRadius:500,
  architecturalStyle:'Two terraces, six championship courts and ten practice courts',
  references:['https://ucdavisaggies.com/sports/2025/6/18/marya-welch-tennis-center.aspx',
    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/100611/42415']
};
export function build(kit){
  const {box,sign}=kit,line=markings(kit,.146);
  function court(x,z){
    box(15.85,.06,33.8,x,.06,z,'canopyGreen');
    box(11,.037,23.8,x,.111,z,'navy');
    for(const d of [-1,1]){
      for(const u of [4.115,5.485]) line(x+u*d,z-11.89,x+u*d,z+11.89,.083);
      line(x-5.49,z+d*11.89,x+5.49,z+d*11.89,.11);
      line(x-4.115,z+d*6.4,x+4.115,z+d*6.4,.09);
      box(.11,1.11,.11,x+6.4*d,.61,z,'darkMetal');
    }
    line(x,z-6.4,x,z+6.4,.09);
    for(let k=1;k<=6;k++) box(12.8,.047,.039,x,.12+k*.145,z,'darkMetal');
    box(12.8,.08,.08,x,1.08,z,'white');
    kit.collide(x,z,12.8,.12,1.08);
  }
  for(const [count,x,z,pitch] of [[10,-1,25,16.4],[6,5,-29,20.5]]){
    const span=count*pitch;
    box(span,.055,35.6,x,0,z,'pubGreen');
    for(let j=0;j<count;j++){
      const cx=x+(j-(count-1)/2)*pitch;
      court(cx,z);
      if(z<0){
        box(3.2,.53,.53,cx+7.75,.29,z+2,'steel',{ry:Math.PI/2});
        box(1.95,.16,4,cx+7.75,2.51,z+2,'navy');
        for(const dz of [.24,3.76]) box(.1,2.5,.1,cx+8.47,1.25,z+dz,'steel');
      }
    }
    for(const d of [-1,1]){
      const end=z+d*17.43;
      for(let j=0;j<=count*3;j++) box(.11,3.2,.11,x-span/2+j*pitch/3,1.6,end,'steel');
      for(let j=1;j<9;j++) box(span,.04,.045,x,j*.39,end,'darkMetal');
      for(const s of [-1,1]) box(span/2-2,1.45,.08,x+s*(span/4+1),.84,end,'navy',{solid:true});
      for(const u of [-span/2,0,span/2]) lamps(kit,x+u,end,11,d<0?0:Math.PI);
    }
  }
  for(const s of [-1,1]){
    for(let i=0;i<5;i++) box(45,.42+i*.36,.82,5+s*29,.21+i*.18,-9+i*.82,'steel',{solid:true});
    box(.5,4,.5,5+s*4,2,-4,'stucco');
  }
  sign('MARYA WELCH TENNIS CENTER','UC DAVIS',9.4,1.48,5,4,-4);
  guide(kit,'WELCH_PATIO',5,-3,'Marya Welch Tennis Center','Six championship courts and ten practice courts');
}
