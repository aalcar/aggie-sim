// Survey 1192/1324. Local coordinates in metres from the south entrance.
// First-floor circulation and social rooms follow Housing's diagrams.
// Furnishings, bay widths and upper-floor setbacks are estimates.
/** @param {import('./types.js').BuildingKit} kit */
export function residence(kit,kearney){
  const {box,cyl,sign,mats:m}=kit, solid={solid:true};
  courtyard(kit,kearney);
  const name=kearney?'KEARNEY':'CURRANT', ochre=kearney?m.sandstone:m.ochre;
  const accent=kearney?m.warmBrick:m.terracotta;
  const left=kearney?-38:-33,right=kearney?32:31, eastZ=kearney?9:0;
  const wall=(x,z,w,d,mat=m.stucco)=>box(w,3.56,d,x,1.78,z,mat,solid);
  function wing(a,b,z){
    const mid=(a+b)/2,w=b-a;
    box(w,.14,16,mid,0,z-8,m.stuccoTrim);
    box(w,10.94,16,mid,9.03,z-8,ochre,solid);
    box(w+.62,.24,16.6,mid,14.6,z-8,m.white);
    box(w-.48,.13,15.5,mid,14.76,z-8,m.concrete);
    box(6,1.08,4,mid,15.24,z-10,m.steel);
    for(let i=0;i<4;i++) box(5.8,.09,.1,mid,15+i*.19,z-7.97,m.darkMetal);
  }
  function facade(a,b,z,dir){
    const count=Math.round((b-a)/3.8),pitch=(b-a)/count;
    for(let i=0;i<count;i++){
      const x=a+(i+.5)*pitch;
      const finish=i%5===0?accent:ochre;
      box(pitch,10.9,.21,x,9.01,z,finish);
      // Ground-floor glazing is transparent. Upper panes have dark backing.
      const low=i%3===0?.44:.84;
      const paneWidth=pitch-.65;
      box(.66,3.55,.31,x-pitch/2+.33,1.78,z,accent);
      box(paneWidth,low,.26,x+.33,low/2,z,accent);
      box(paneWidth,3.22-low,.08,x+.33,(3.22+low)/2,z,m.glass);
      box(paneWidth,.37,.24,x+.33,3.4,z,accent);
      box(.06,3,.14,x+.33,1.82,z,m.steel);
      for(let f=1;f<4;f++){
        const y=f*3.6+1.87;
        box(2.11,1.96,.18,x,y,z+.13*dir,m.white);
        box(1.91,1.78,.09,x,y,z+.24*dir,m.darkMetal);
        box(1.93,1.8,.055,x,y,z+.31*dir,m.glass);
        box(.075,1.84,.1,x,y,z+.35*dir,m.white);
        box(2.37,.095,.63,x,y+1,z+.35*dir,m.white);
      }
    }
    kit.collide((a+b)/2,z,b-a,.3,3.56);
  }
  wing(left,-4,0);
  wing(4,right,eastZ);
  wing(-4,4,0);
  facade(left,-4,0,1);
  facade(4,right,eastZ,1);
  facade(left,4,-16,-1);
  facade(4,right,eastZ-16,-1);
  wall(left,-8,.32,16,ochre);
  wall(right,eastZ-8,.32,16,accent);
  if(kearney){
    wall(4,-11.5,.3,9);
    wall(4,4.5,.3,9);
    box(.27,10.9,9,4,9,-11.5,m.stucco);
    // Crescent study bay at the east stair.
    cyl(3.14,3.14,11,32,5.5,1,m.warmBrick,{segs:24,solid:true});
    cyl(3.18,3.18,3.54,32,12.69,1,m.glass,{segs:24});
    cyl(3.54,3.54,.29,32,14.6,1,m.white,{segs:24});
    for(let i=-3;i<=3;i++){
      const a=i*Math.PI/7;
      box(.16,14.5,.16,32+3.18*Math.cos(a),7.25,1+3.18*Math.sin(a),m.white);
    }
  }
  // Short end wings around the lawns.
  function endWing(x,z,d){
    box(8,14.52,d,x,7.26,z+d/2,ochre,solid);
    box(8.45,.24,d+.5,x,14.6,z+d/2,m.white);
    for(let j=0;j<Math.floor(d/4);j++) for(let f=0;f<4;f++){
      const y=f*3.6+1.92;
      box(.18,2,2.66,x+4,y,z+2+j*4,m.white);
      box(.1,1.78,2.4,x+4.12,y,z+2+j*4,m.steel);
    }
  }
  endWing(left+4,0,kearney?19:10);
  if(kearney) endWing(28,9,12);
  // Two open door leaves, a four-storey glass wall and a projecting roof.
  for(const s of [-1,1]){
    box(.57,14.84,.82,s*3.78,7.42,.27,accent,solid);
    box(2.02,3.42,.12,s*2.54,1.71,.08,m.glass,solid);
    box(.09,2.74,1.34,s*1.52,1.38,.66,m.glass,solid);
    box(.085,.8,.075,s*1.43,1.14,1.06,m.steel);
    box(.14,3.5,.22,s*1.52,1.75,.1,m.steel);
  }
  box(7.08,10.9,.15,0,9,.22,m.darkMetal);
  box(7.1,10.91,.14,0,9,.36,m.glass);
  for(let i=-2;i<=2;i++) box(.085,11,.16,i*1.32,9,.49,m.steel);
  for(let i=1;i<=4;i++) box(7.65,.35,.62,0,i*3.6,.48,m.white);
  box(8.52,.48,2.72,0,14.78,.54,kearney?m.white:m.hotRed);
  box(8.32,.18,2.84,0,3.45,1.32,m.white);
  sign(name+' HALL','TERCERO',4,.63,0,3.12,.32,{bg:'#12324b',fg:'#ffffff',subColor:'#f3cc63'});
  // Staggered main passage with two furnished, open sample rooms.
  const room=(x,z)=>{
    wall(x-3.2,z-2.94,.16,5.88);
    wall(x+3.2,z-2.94,.16,5.88);
    wall(x-1.64,z,3.12,.17);
    wall(x+2.45,z,1.5,.17);
    box(6.22,.04,5.8,x,.09,z-3,m.concreteDark);
    for(const s of [-1,1]){
      const u=x+s*2.48;
      box(1.15,.56,2.32,u,.43,z-3.01,m.wood,solid);
      box(1.14,.18,2.28,u,.8,z-3.01,m.white);
      box(1.16,.13,1.7,u,.94,z-2.74,s===1?m.teal:m.navy);
      box(.88,.17,.43,u,.99,z-3.86,m.stuccoTrim);
      box(1.62,.76,.66,x+s*1.33,.5,z-5.45,m.woodLight,solid);
      box(.75,.47,.07,x+s*1.33,1.23,z-5.49,m.darkMetal);
      const desk=x+s*1.33;
      box(.47,.48,.49,desk,.36,z-4.67,m.navy);
      box(.48,.53,.08,desk,.78,z-4.45,m.wood);
      box(.07,.42,.07,desk,1.04,z-5.51,m.steel);
      box(.67,.38,.03,desk,1.24,z-5.442,s>0?m.teal:m.navy);
      box(.49,.04,.16,desk,.92,z-5.23,m.steel);
      for(let j=0;j<4;j++) box(.13,.28+j*.04,.27,desk+s*(.44+j*.11),1.04+j*.02,z-5.45,
        [m.gold,m.teal,m.wood,m.navy][j]);
      box(.93,1.94,.96,x+s*2.63,1.08,z-.68,m.woodLight,solid);
      box(.06,.35,.08,x+s*2.23,1.11,z-1.19,m.steel);
    }
    box(1.54,.12,.81,x,3.47,z-3,m.windowWarm);
  };
  room(-14,-10); room(15,eastZ-10);
  for(const [x,z] of [[-14,-10],[15,eastZ-10]]){
    sign('DOUBLE','',.97,.3,x-.74,1.63,z+.115,{bg:'#174062'});
    box(1.03,1.33,.065,x-1.54,1.68,z-.14,m.wood);
    sign('UC DAVIS','CALIFORNIA',.91,1.19,x-1.54,1.68,z-.21,{ry:Math.PI,fg:'#ffd051'});
  }
  for(const [a,b,z] of [[left,-17.2,-10],[-10.8,-4,-10],[5,11.8,eastZ-10],[18.2,right,eastZ-10]]){
    wall((a+b)/2,z,b-a,.18);
  }
  // Laundry and folding ledge on the west end.
  for(let i=0;i<(kearney?7:6);i++){
    const x=left+1.25+i*1.15;
    box(1,1.24,.96,x,.71,-.73,m.white,solid);
    cyl(.35,.35,.09,x,.73,-1.24,m.darkMetal,{rx:Math.PI/2,segs:16});
    box(.66,.15,.07,x,1.17,-1.24,m.steel);
  }
  wall(-17,-3.1,.14,6.2);
  box(9,.055,5,-10,.1,-3.06,kearney?m.teal:m.terracotta);
  // Lounge noticeboard, floor lamp, planters and a shared study counter.
  sign(kearney?'KEARNEY COMMONS':'CURRANT COMMONS','TERCERO    •    UC DAVIS',
    3.65,1.16,-16.897,2.15,-3.1,{ry:Math.PI/2,fg:'#faca56',bg:'#103859'});
  for(const x of [-15.8,-4.9]){
    cyl(.33,.24,.62,x,.42,-.81,m.terracotta,{segs:10});
    for(let i=0;i<6;i++) kit.cone(.19,1.12,x+.2*Math.sin(i),1.15,-.81+.2*Math.cos(i),m.pubGreen,
      {rx:.34*Math.cos(i),rz:-.34*Math.sin(i),segs:6});
  }
  cyl(.043,.046,1.92,-15.6,1.02,-4.8,m.steel);
  cyl(.28,.44,.48,-15.6,1.96,-4.8,m.windowWarm,{segs:16});
  box(4,.82,.72,-7.51,.5,-9.47,m.woodLight,solid);
  for(let i=0;i<5;i++){
    box(.83,.73,.38,-9.18+i*.85,2.18,-9.7,m.woodLight);
    box(.23,.04,.045,-9.18+i*.85,1.94,-9.48,m.steel);
  }
  box(1.23,.6,.56,-8.64,1.24,-9.4,m.steel);
  box(.91,.45,.04,-8.72,1.24,-9.104,m.darkMetal);
  box(1.38,.08,.57,-6.5,.94,-9.42,m.steel);
  cyl(.035,.035,.44,-6.52,1.17,-9.59,m.steel);
  box(.065,.07,.31,-6.52,1.38,-9.48,m.steel);
  for(const x of [-13.6,-6.4]){
    const upholstery=kearney?m.teal:m.ochre;
    box(1.16,.43,3.4,x,.36,-3,m.navy,solid);
    box(.26,.94,3.4,x+Math.sign(x+10)*.49,.59,-3,upholstery);
    for(let j=-1;j<=1;j++) box(.86,.2,1.05,x,.65,-3+j*1.12,upholstery);
  }
  if(!kearney){
    box(3.22,.89,.11,-10,1.16,-.19,m.wood);
    box(2.97,.76,.12,-10,1.17,-.25,m.navy);
    for(let i=0;i<4;i++) box(.64,.5,.14,-10.99+i*.66,1.21,-.29,i%2?m.gold:m.white);
  }
  for(const z of [-2,-4]){
    cyl(.77,.77,.09,-10,.62,z,m.woodLight,{segs:16});
    cyl(.15,.24,.52,-10,.35,z,m.steel);
  }
  for(let i=0;i<6;i++){
    const x=7+i*3.95;
    box(2.75,.8,.72,x,.47,eastZ-.65,m.woodLight,solid);
    for(const s of [-1,1]) box(.53,.53,.54,x+s*.64,.34,eastZ-1.42,m.teal);
  }
  for(const x of [-20,-10,0,10,20]) box(3.61,.1,.48,x,3.46,x>4?eastZ-8:-8,m.windowWarm);
  box(3.24,.94,.94,-2.54,.54,-4,m.wood,solid);
  box(3.5,.11,1,-2.54,1.07,-4,m.woodLight);
  sign('RESIDENT SERVICES','STUDY LOUNGE    •    LAUNDRY',3.4,.72,-2.54,1.67,-4.32);
  kit.interact({id:name+'_WELCOME',lx:0,lz:2,radius:3,label:'Press E · Residence guide',effect:'SHOWCASE',
    title:name+' HALL',subtitle:'Tercero',toast:'Enter for the lounge and laundry on the left. Study desks are on the right.'});
}

// Satellite-aligned Tercero landscape. The diagonal Currant walk joins the
// Scrub Oak court while Kearney shares its lawn with Laben.
function courtyard(kit,kearney){
  const {box,cyl,mats:m}=kit;
  function path(x,z,u,v,w){
    box(Math.hypot(u-x,v-z)+.14,.06,w,(x+u)/2,.034,(z+v)/2,m.concrete,{ry:Math.atan2(z-v,u-x)});
  }
  if(kearney){
    path(0,0,0,22,4); path(-30,13,22,13,3.4);
    path(-25,0,-25,22,2.5); path(0,17,19,24,2.75);
  }else{
    path(0,0,0,14,4.2); path(-23,10,32,7,3);
    path(0,6,8,23,3); path(-22,6,-22,22,2.5);
  }
  const garden=kearney?[[-18,7],[10,18],[-9,19]]:[[-13,5],[14,4],[20,14]];
  for(const [x,z] of garden){
    box(7,.22,3,x,.07,z,m.concrete);
    box(6.7,.12,2.72,x,.18,z,m.espresso);
    for(let i=-4;i<=4;i++) kit.sphere(.51,x+i*.71,.45,z+Math.sin(i)*.53,i%2?m.pubGreen:m.canopyGreen,{segs:6,sy:.67});
    cyl(.14,.21,4,x,2,z,m.wood);
    kit.sphere(2.3,x,4.85,z,m.canopyGreen,{segs:8,sy:1.13});
    for(let j=0;j<4;j++) box(3.45,.08,.115,x,.52,z+1.74+j*.15,m.wood);
    for(const side of [-1,1]) box(.13,.48,.66,x+1.46*side,.24,z+1.98,m.darkMetal);
  }
  const start=kearney?-21:7;
  for(let i=0;i<7;i++){
    const x=start+i*.96,z=kearney?16:12;
    for(const dz of [-.42,.42]) cyl(.041,.041,.83,x,.42,z+dz,m.steel);
    box(.084,.083,.92,x,.84,z,m.steel);
  }
}
