import {guide,lamps,markings} from './athletics.js';
export const META={
  id:'B63_STADIUM',slug:'b63_aggie_stadium',name:'UC Davis Health Stadium',district:'ATHLETICS_WEST',
  campusId:1209,origin:{x:-1155,z:594,yaw:-.01},detailRadius:650,
  architecturalStyle:'Open bowl with banked end lawns and a west press tower',
  references:['https://ucdavisaggies.com/','https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/17/50309/21203']
};
export function build(kit){
  const {box,cyl,sign}=kit, solid={solid:true}, line=markings(kit,.155);
  const yard=.9144;
  box(85,.14,126,0,.01,0,'pubGreen');
  box(49.4,.03,110.46,0,.094,0,'white');
  box(48.77,.03,109.73,0,.12,0,'pubGreen');
  for(let j=-10;j<=10;j++){
    const z=j*5*yard;
    line(-24.38,z,24.38,z,.135);
    if(j%2===0 && Math.abs(j)<10){
      const value=50-5*Math.abs(j);
      for(const s of [-1,1]) sign(String(value),'',3.9,2.1,s*16,.178,z,{bg:'#346341',fg:'#ffffff',border:"#346341"}).setRot(-Math.PI/2,0,-s*Math.PI/2);
    }
    if(j<10) for(let n=1;n<5;n++) for(const s of [-1,1]){
      const pos=z+n*yard;
      line(s*5.64,pos,s*6.23,pos,.086);
      line(s*23.54,pos,s*24.19,pos,.086);
    }
  }
  for(const s of [-1,1]){
    box(48.77,.023,9.01,0,.14,50.31*s,'navy');
    sign(s<0?"UC DAVIS":"AGGIES","",35,6,0,.19,s*50.31,{bg:"#102e50",fg:"#ffffff",border:"#102e50"}).setRot(-Math.PI/2,0,s<0?0:Math.PI);
    for(const x of [-2.82,2.82]) cyl(.085,.085,9,x,7.46,s*54.86,'gold',{segs:8});
    box(5.8,.16,.16,0,3.05,s*54.86,'gold');
    cyl(.14,.14,3,0,1.56,s*56,'gold');
    box(.23,.22,1.32,0,3,s*55.43,'gold');
    // End lawns, access ring, concrete vomitories between seating blocks.
    for(let i=0;i<20;i++){
      box(69-i*.57,.38+i*.31,1.34,0,.15+i*.155,s*(62+i*1.31),'canopyGreen',solid);
    }
    box(157,.08,6,0,.04,s*93,'concrete');
    box(6,.08,182,s*81,.04,0,'concrete');
    for(let tier=0;tier<22;tier++){
      const x=s*(40+tier*.89),y=.22+tier*.41;
      const len=118-tier*.73;
      box(.93,y,len,x,y/2,0,'concrete',solid);
      for(let j=-3;j<=3;j++){
        box(.5,.23,len/7-1.8,x,y+.12,j*len/7,tier%4===0?'navy':'steel');
      }
    }
    for(const z of [-53,53]) lamps(kit,s*64,z,28,-s*Math.PI/2);
    box(3,.7,25,s*31,.44,0,'white');
    box(.7,1.1,25,s*32,.62,0,'navy');
  }
  box(12,11,69,-68,5.5,0,'concrete',solid);
  for(const h of [11.7,15]){
    box(12.5,2.99,64,-68,h,0,'stucco');
    box(.25,2.3,62,-61.65,h,0,'darkMetal');
    for(let j=-10;j<=10;j++) box(.36,2.42,.14,-61.54,h,j*3,'steel');
    box(14,.34,66,-68,h+1.5,0,'white');
  }
  sign('UC DAVIS HEALTH STADIUM','',38,2.35,-61.1,9.4,0,{ry:Math.PI/2});
  for(const x of [-8,8]) box(.87,16,1,x,8,80,'steel');
  box(26,11,.95,0,15,80,'darkMetal');
  sign('UC DAVIS   24      07   VISITOR','4TH     02:18     DOWN  1     TO GO  10',25,9,0,15,79.45,{ry:Math.PI,fg:'#ffc954'});
  guide(kit,'AGGIE_FIELD',0,0,'UC Davis Health Stadium','Midfield • West press box and south scoreboard');
}
