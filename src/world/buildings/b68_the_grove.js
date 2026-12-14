// The walls are the surveyed U, rendered by campusFacades.js. This module
// supplies the open court, north identification sign and shaded bicycle bays.
export const META={
  id:'B68_THE_GROVE',slug:'b68_the_grove',name:'The Grove',district:'SILO_ENGINEERING',
  campusId:653,origin:{x:-500,z:377,yaw:0},detailRadius:310,
  architecturalStyle:'Surge III courtyard and ribbed metal walkways',
  references:['https://www.ucdavis.edu/index.php/news/surge-iii-renamed-grove',
    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/100616/42412',
    'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=38.539017,-121.755478&heading=175']
};
export function build(kit){
  const {box,cyl,sign}=kit;
  // North approach on Hutchison and the passage between Surge II and III.
  box(86,.1,2.1,-22,.012,-52,'concrete');
  box(2.55,.1,58,25.3,.018,-25,'concrete');
  box(14,.11,2.25,18.8,.025,-12,'concrete');
  for(const x of [-33,-29]) box(.27,1.76,.37,x,.91,-54,'wood');
  sign('The Grove','UC DAVIS      •      550 Hutchison',3.83,1.29,-31,1.02,-54,{ry:Math.PI,fg:'#ffffff',subColor:'#ffcc5b'});
  for(let i=0;i<11;i++){
    const x=-43+i*1.05;
    box(.09,.09,1.36,x,.94,-51.46,'steel');
    for(const d of [-1,1]) cyl(.044,.05,.94,x,.48,-51.46+d*.64,'steel',{segs:6});
  }
  // A path around the planting beds connects both narrow east passages.
  for(const x of [-18.9,15.34]) box(2.4,.1,44.5,x,.023,0,'concrete');
  for(const z of [-20.6,20.58]) box(32,.1,2.48,-1.82,.021,z,'concrete');
  box(2.65,.1,30,13.22,.02,1,'concrete');
  box(2.6,.1,24,30.47,.017,-1,'concrete');
  box(16,.09,2.4,22.9,.022,10,'concrete');
  box(28,.09,2.45,-1.9,.02,2,'concrete');
  for(const z of [-9,11]){
    box(28,.08,14,-2,.014,z,'espresso');
    for(const side of [-1,1]){
      box(3.2,.16,.63,side*7,.59,z-6,'woodLight');
      box(3.2,.52,.11,side*7,.89,z-6.28,'wood');
      for(const k of [-1,1]) box(.19,.53,.48,side*7+k,.3,z-6,'steel');
    }
  }
  for(const [x,z,h] of [[-12,-8,22],[-4,-12,27],[5,-7,19],[8,-14,24],[-12,12,23],[-4,13,17],[6,11,26],[10,16,20]]){
    cyl(.19,.47,h*.83,x,h*.414,z,'wood',{segs:9});
    for(let k=0;k<5;k++){
      const r=3.85-.52*k;
      kit.cone(r,h*.34,x,h*(.41+k*.111),z,k%2?'pubGreen':'canopyGreen',{segs:10});
    }
    for(let j=0;j<5;j++) kit.sphere(.64,x+1.3*Math.cos(j*1.257),.48,z+1.3*Math.sin(j*1.257),'canopyGreen',{sy:.83,segs:6});
  }
  kit.interact({id:'GROVE_COURTYARD',lx:14,lz:2,radius:3.3,effect:'SHOWCASE',
    label:'Press E · The Grove',title:'The Grove',subtitle:'Formerly Surge III',
    toast:'The pines and redwoods in this courtyard gave The Grove its name.'});
}
