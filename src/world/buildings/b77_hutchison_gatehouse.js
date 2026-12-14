// Survey 2878. The north counter faces the Hutchison inbound lane.
export const META={
  id:'B77_HUTCHISON_GATEHOUSE',slug:'b77_hutchison_gatehouse',name:'Hutchison & Dairy • Gatehouse',
  district:'WEST_CAMPUS',campusId:2878,origin:{x:-630.22,z:324.32,yaw:0},detailRadius:205,
  architecturalStyle:'Glazed timber gatehouse with a recessed service counter',
  references:['https://campusmap.ucdavis.edu/','https://transportation.ucdavis.edu/']
};
export function build({box,sign,cyl,gable,interact}){
  const solid={solid:true};
  box(3.55,.13,6.08,0,-.025,0,'concrete');
  box(4.8,.19,7.3,0,2.79,0,'darkMetal',solid);
  gable(4.8,.91,7.3,0,2.88,0,'darkMetal');
  box(3.52,.16,6.03,0,2.63,0,'stuccoTrim');
  box(.37,.06,2.32,0,2.52,0,'windowWarm');
  function bay(x,z,w,ry){
    const opts={ry,solid:true};
    box(w,.86,.15,x,.43,z,'sandstone',opts);
    box(w,.08,.25,x,.88,z,'woodLight',{ry});
    box(w,1.63,.042,x,1.72,z,'clearGlass',opts);
    const count=Math.ceil(w/1.25);
    for(let i=0;i<=count;i++){
      const t=w*(i/count-.5);
      box(.092,2.56,.12,x+t*Math.cos(ry),1.28,z-t*Math.sin(ry),'stuccoTrim',{ry});
    }
    box(w,.05,.08,x,2.2,z,'darkMetal',{ry});
  }
  for(const d of [-1,1]) bay(0,d*2.95,3.44,0);
  bay(1.7,0,5.9,Math.PI/2);
  bay(-1.7,-1.36,3.18,Math.PI/2);
  bay(-1.7,2.33,1.24,Math.PI/2);
  // Open leaf against the south jamb. Keep the walk into the kiosk clear.
  box(.16,.35,1.53,-1.7,2.4,.97,'stuccoTrim');
  box(1.45,.57,.09,-2.42,.33,1.71,'teal',solid);
  box(1.45,1.54,.05,-2.42,1.39,1.71,'clearGlass');
  for(const x of [-3.1,-1.74]) box(.085,2.22,.1,x,1.13,1.71,'teal');
  for(const y of [.62,2.2]) box(1.45,.08,.11,-2.42,y,1.71,'teal');
  box(.045,.36,.14,-2.98,1.06,1.61,'steel');
  box(1.96,.08,1.58,-2.59,.011,.96,'concrete');
  box(2.93,.085,.81,0,.81,-2.45,'woodLight',solid);
  for(const x of [-1.29,1.29]) box(.085,.77,.68,x,.41,-2.45,'darkMetal');
  box(.36,.021,.29,.64,.87,-2.34,'white');
  box(.19,.022,.026,.71,.89,-2.35,'navy');
  cyl(.05,.27,.46,0,.27,-1.48,'steel',{segs:8});
  box(.57,.1,.54,0,.52,-1.48,'navy');
  box(.55,.53,.095,0,.83,-1.21,'navy');
  sign('UC DAVIS','CAMPUS ACCESS',2.36,.56,0,.48,-3.06,{ry:Math.PI,bg:'#072e53'});
  interact({id:'HUTCHISON_GATEHOUSE',lx:-1.11,lz:.94,radius:2,effect:'SHOWCASE',
    label:'Press E · Gatehouse',title:'Hutchison & Dairy',subtitle:'West campus entrance',
    toast:'The gate lifts automatically for approaching riders and buses.'});
}
