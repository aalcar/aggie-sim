import {guide,lamps,markings} from './athletics.js';
// Home plate sits southwest of the surveyed press box. The bisector runs
// toward left-center on the west side of La Rue, not parallel to campus.
export const META={
  id:'B64_DOBBINS',slug:'b64_dobbins',name:'Phil Swimley Field at Dobbins Stadium',district:'ATHLETICS_WEST',
  campusId:1173,origin:{x:-697,z:-6,yaw:-.615},detailRadius:540,
  architecturalStyle:'Fan-shaped grass outfield with tiered aluminum grandstand',
  references:['https://ucdavisaggies.com/','https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/17/50307/21205']
};
const fence=x=>112-.0073*x*x;
export function build(kit){
  const {box,cyl,sign}=kit, line=markings(kit,.195);

  for(let i=-36;i<=36;i++){
    const x=i*2,z=fence(x),start=Math.max(-11,Math.abs(x)-11);
    box(2.02,.11,z-start,x,.055,(start+z)/2,(i+40)%8<4?'pubGreen':'canopyGreen');
    box(2.04,.042,4,x,.123,z-2,'terracotta');
    const ry=Math.atan(.0146*x), width=2.04/Math.cos(ry);
    box(width,3.4,.28,x,1.73,z,'navy',{ry,solid:true});
    box(width,.14,.32,x,3.46,z,'gold',{ry});
  }
  // The infield is a 90 ft square with a dirt skirt and regulation bases.
  const base=27.432/Math.sqrt(2);
  box(31.8,.04,31.8,0,.146,base,'terracotta',{ry:Math.PI/4});
  box(23.4,.02,23.4,0,.178,base,'pubGreen',{ry:Math.PI/4});
  for(const [x,z] of [[0,0],[base,base],[-base,base],[0,2*base]]){
    cyl(x===0&&z===0?4:2.6,x===0&&z===0?4:2.6,.034,x,.19,z,'terracotta',{segs:24});
    box(.46,.09,.46,x,.25,z,'white',{ry:Math.PI/4});
  }
  cyl(2.37,2.84,.31,0,.31,18.44,'terracotta',{segs:28});
  box(.64,.05,.18,0,.49,18.44,'white');
  for(const side of [-1,1]){
    line(0,0,side*72,72,.16);
    cyl(.13,.13,12,side*72,6,74,'gold');
    for(const j of [12,42,72]) lamps(kit,side*(j+10),j,21);
    const ry=-side*Math.PI/4;
    box(16,.2,4,side*23,3.14,13,'navy',{ry});
    box(16,3.1,.25,side*24.3,1.55,11.7,'concrete',{ry});
    box(14,.55,.62,side*23,.35,13,'wood',{ry});
    for(const d of [-1,1]) box(.18,3.15,.18,side*22+d*5,1.57,14+d*side*5,'steel');
  }
  for(let j=-2;j<=2;j++){
    const a=j*.51;
    for(let row=0;row<10;row++){
      const radius=14+row*.88,h=.34+row*.42;
      box(radius*.46,h,.91,Math.sin(a)*radius,h/2,-Math.cos(a)*radius,'concrete',{ry:-a,solid:true});
      box(radius*.44,.21,.59,Math.sin(a)*radius,h+.1,-Math.cos(a)*radius,'navy',{ry:-a});
    }
  }
  for(let i=-5;i<=5;i++) box(.1,10,.1,i*2.2,5,-10,'steel');
  for(let i=1;i<=12;i++) box(22,.025,.03,0,i*.8,-10,'darkMetal');
  box(17,7,.34,0,8,113,'navy');
  sign('UC DAVIS BASEBALL','GUEST   2      7TH      AGGIES   4',16.5,6.8,0,8,112.77,{ry:Math.PI});
  for(const x of [-6,6]) box(.5,8,.5,x,4,113,'steel');
  guide(kit,'SWIMLEY',0,1,'Dobbins Stadium','Phil Swimley Field • Home of Aggie baseball');
}
