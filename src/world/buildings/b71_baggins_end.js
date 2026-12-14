export const META={
  id:'B71_BAGGINS_END',slug:'b71_baggins_end',name:'Baggins End • The Domes',
  district:'WEST_CAMPUS',campusId:null,origin:{x:-1331,z:-155,yaw:0},detailRadius:285,
  architecturalStyle:'Community garden and footpaths between the surveyed domes',
  references:['https://localwiki.org/davis/The_Domes',
    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/100612/42405']
};
export function build(kit){
  const {box,cyl,sign}=kit;
  for(const x of [-12,-9]) box(.18,1.55,.19,x,.75,-48,'wood');
  sign('THE DOMES','BAGGINS END',3.42,1.03,-10.5,1.18,-48,{ry:Math.PI,bg:'#496847',fg:'#ffeac5'});
  // Gravel loop and raised beds behind the yurt.
  function path(x,z,u,v){
    box(1.6,.065,Math.hypot(u-x,v-z)+.43,(x+u)/2,.01,(z+v)/2,'woodLight',{ry:Math.atan2(u-x,v-z)});
  }
  path(-15,-50,-12,-9);
  path(-12,-9,-12,34);
  path(-12,34,-50,34);
  path(-50,34,-50,14);
  path(-50,14,-12,14);
  path(-12,-9,12,-9);
  for(let row=0;row<5;row++) for(let k=0;k<5;k++){
    const x=-46+k*5.25,z=18+row*3.14;
    box(4.2,.23,1.93,x,.13,z,'wood');
    box(3.92,.11,1.68,x,.25,z,'espresso');
    for(let j=0;j<6;j++) kit.sphere(.34,x-1.61+j*.63,.43,z+.34*(j%2-.5),
      (row+k+j)%3?'canopyGreen':'pubGreen',{segs:6,sy:1.6});
  }
  for(const [x,z] of [[-42,-14],[-29,3],[8,-9],[17,11],[38,29],[-54,21],[-7,33],[32,-3]]){
    cyl(.21,.39,5,x,2.53,z,'wood');
    kit.sphere(4.08,x,6.48,z,'canopyGreen',{sy:1.09,segs:9});
    kit.sphere(2.72,x+2,5.38,z+1,'pubGreen',{segs:8});
  }
  for(const d of [-1,1]) box(3.8,.17,.59,1,.54,6+d,'woodLight');
  box(3.8,.15,1.34,1,.92,6,'wood');
  for(const d of [-1,1]) box(.18,.89,2.34,1+d*1.32,.46,6,'wood');
  kit.interact({id:'DOMES_GARDEN',lx:-10,lz:-45,radius:3.4,effect:'SHOWCASE',
    label:'Press E · Baggins End',title:'The Domes',subtitle:'Baggins End',
    toast:'Fourteen domes sit among the trees and shared garden plots.'});
}
