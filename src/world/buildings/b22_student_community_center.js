// The recess between the wings of survey footprint 1256 is the Rock Hall
// entrance. Local +Z points across the plaza. The open lobby, gallery and
// stair follow the photo views. Room sizes and furniture layouts are estimates.
/** @type {import('./types.js').BuildingMeta} */
export const META = Object.freeze({
  id: 'B22_STUDENT_COMMUNITY_CENTER',
  slug: 'b22_student_community_center',
  name: 'Student Community Center',
  district: 'CENTRAL_CAMPUS',
  campusId: 1256,
  origin: Object.freeze({ x: -178, z: 272, yaw: 0.22 }),
  detailRadius: 300,
  architecturalStyle: 'Contemporary terracotta, glass and exposed steel',
  references: Object.freeze([
    'https://buehlerengineering.com/project/uc-davis-student-services-building',
    'https://ces.ucdavis.edu/student-community-center-0',
    'https://www.ucdavis.edu/news/laurels-dedication-dedicated-mel-ramey',
    'https://campusmap.ucdavis.edu/',
  ]),
});

/** @param {import('./types.js').BuildingKit} kit */
export function build(kit) {
  const m = kit.mats;
  const solid = { solid: true };
  const { box, cyl } = kit;
  const level = 3.85;
  // Terracotta rainscreen, folded shades and recessed aluminum windows.
  function wall(x,z,w,side=false,finish=m.terracotta) {
    const strip=(y,h,d,mat,offset=0,width=w)=>{
      if(side) box(d,h,width,x,y,z+offset,mat);
      else box(width,h,d,x+offset,y,z,mat);
    };
    kit.collide(x,z,side ? .24 : w,side?w:.24,8.6);
    strip(4.07,1.48,.35,finish);
    strip(7.88,1.44,.36,finish);
    strip(.19,.38,.35,m.concrete);
    for(const y of [1.85,5.99]) {
      const h=y<3?3:2.36;
      strip(y,h,.12,m.glass);
      const count=Math.ceil(w/1.64);
      for(let n=0;n<=count;n++) strip(y,h,.23,m.darkMetal,w*(n/count-.5),.075);
      strip(y+h/2-.48,.075,.17,m.steel);
      strip(y+h/2,.11,1.26,m.steel);
    }
    for(const y of [3.68,4.08,4.48,7.5,7.9,8.3]) strip(y,.027,.38,m.bronze);
  }
  // The two wings step back different distances on the Walker side.
  for(const [left,right,back,front] of [[-32,-4.7,-34.7,9.6],[5.3,24.3,-19.4,9]]) {
    const x=(left+right)/2,z=(back+front)/2,w=right-left,d=front-back;
    box(w,.14,d,x,.01,z,m.stuccoTrim,solid);
    box(w,.33,d,x,8.12,z,m.white,solid);
    box(w-.4,.1,d-.4,x,8.33,z,m.concrete);
    const finish=left<0?m.terracotta:m.sandstone;
    wall(x,front,w,false,finish);
    wall(x,back,w,false,finish);
    wall(left<0?left:right,z,d,true,finish);
    const inside=left<0?right:left;
    wall(inside,front/2,front,true,finish);
    if(left>0) wall(inside,-18.2,2.4,true,finish);
    // Structural columns on both levels and rooftop mechanical screens.
    for(let p=back+4;p<front;p+=6) {
      box(.48,8,.48,x,4,p,m.stucco,solid);
      box(w,.21,.42,x,7.88,p,m.stuccoTrim);
    }
    box(w*.53,1.2,6,x,8.95,back+6,m.steel);
    for(let i=0;i<5;i++) box(w*.54,.07,6.14,x,8.5+i*.23,back+6,m.concreteDark);
    for(let i=0;i<4;i++) box(w*.18,.13,5,left+w*(.17+.22*i),8.64,front-5,m.navy,{rx:.095});
  }
  box(6.7,8.3,17.7,-1.35,4.15,-25.85,m.sandstone,solid);
  // The north passage stays open at grade. The second-floor landing is glazed.
  box(3.3,5,.18,3.65,5.6,-17,m.glass,solid);
  for(const y of [3.1,3.85,6.9]) box(3.3,.16,.28,3.65,y,-17,m.bronze);
  for(const x of [2.06,3.65,5.24]) box(.12,5,.25,x,5.6,-17,m.bronze);
  box(10,.14,17,0.3,.01,-8.5,m.stuccoTrim,solid);
  box(10,.28,17,.3,8.19,-8.5,m.white,solid);

  // Double-height canopy and open doors. The charge station stays off the
  // axis so the route from the plaza into the atrium is unobstructed.
  box(11,.27,6,.3,8.52,2.9,m.stuccoTrim);
  for(let i=0;i<24;i++) box(.24,.12,5.9,-4.7+i*.43,8.33,2.9,m.woodLight);
  for(const x of [-4,-1.35,1.95,4.6]) {
    box(.15,8.3,.15,x,4.15,5.25,m.bronze,solid);
    box(.14,.24,6,x,8.15,2.9,m.bronze);
    box(.68,2.12,.06,x+.36,7,5.28,m.navy);
    box(.68,.09,.08,x+.36,6,5.28,m.gold);
  }
  for(const y of [7.4,7.68,7.96]) box(10,.085,.13,.3,y,5.25,m.steel);
  box(10,1.26,.34,.3,3.81,.12,m.stucco);
  box(10,3.63,.1,.3,6.26,.14,m.glass,solid);
  for(let i=0;i<=8;i++) box(.085,3.63,.17,-4.7+i*1.25,6.26,.14,m.bronze);
  for(const x of [-2.95,3.55]) {
    box(3.5,3.2,.14,x,1.6,.14,m.glass,solid);
    for(const dx of [-1.7,0,1.7]) box(.13,3.2,.19,x+dx,1.6,.14,m.wood);
    box(3.5,.1,.19,x,2.48,.14,m.wood);
  }
  kit.sign('STUDENT COMMUNITY CENTER','UC DAVIS',8.25,1.04,.3,3.84,.33,
    {bg:'#b9a88e',fg:'#ffffff',subColor:'#473e37',border:'#b9a88e'});
  // Continuous paved apron under the double-height entrance and café.
  box(10.5,.09,13,.3,.005,6.5,m.concrete);
  box(11.2,.09,6.4,-10.5,.005,12.45,m.stuccoTrim);
  for(let i=1;i<7;i++) box(10.5,.012,.028,.3,.052,i*1.8,m.concreteDark);
  // South-facing cafe shade with outdoor umbrellas.
  for(let i=0;i<14;i++) box(.12,.16,3.8,-15+i*.78,3.44,11.3,m.steel);
  box(10.6,.16,.18,-10,3.31,12.85,m.bronze);
  for(const x of [-15,-5]) box(.13,3.32,.13,x,1.66,12.85,m.bronze);
  for(const x of [-12.8,-7.2]) {
    table(x,11.9,.09);
    cyl(.04,.04,2.7,x,1.46,11.9,m.steel);
    kit.cone(1.55,.46,x,2.66,11.9,m.stucco,{segs:8});
  }

  // Gallery over the carpeted commons. Keep the central void and stair
  // cutout open for players on either floor.
  const slab=(a,b,c,d)=>box(b-a,.31,d-c,(a+b)/2,level-.155,(c+d)/2,m.white,solid);
  slab(-32,-4.7,-34.7,9.6);
  slab(5.3,24.3,-19.4,9);
  slab(-4.7,5.3,-17,-13.5);
  slab(-4.7,5.3,-2,0);
  function rail(x,z,len,side=false) {
    const w=side ? .08 : len,d=side?len:.08;
    kit.collide(x,z,w,d,1.06,{baseOffset:level});
    for(let i=1;i<=6;i++) box(w,i===6 ? .085 : .032,d,x,level+i*.18,z,i===6?m.wood:m.steel);
    const n=Math.ceil(len/1.6);
    for(let i=0;i<=n;i++) {
      const u=len*(i/n-.5);
      box(.07,1.08,.07,x+(side?0:u),level+.54,z+(side?u:0),m.darkMetal);
    }
  }
  rail(-4.66,-7.75,11.5,true);
  rail(.3,-2,10);
  rail(-1.1,-13.5,7.2);
  box(.21,8,11.5,5.29,4,-7.75,m.terracotta,solid);
  for(let i=1;i<20;i++) box(.24,.027,11.5,5.29,i*.4,-7.75,m.bronze);
  // The 17.5 cm risers fit the controller's step tolerance.
  for(let i=0;i<22;i++) {
    const y=(i+1)*level/22;
    box(2.56,.19,.5,3.88,y-.095,-2.75-i*.5,m.white,solid);
    if(i%3===0) box(.07,1.05,.07,2.63,y+.52,-2.75-i*.5,m.steel);
  }
  const angle=Math.atan2(level,11);
  for(const x of [2.63,5.08]) {
    box(.12,.31,Math.hypot(11,level),x,1.79,-8,m.bronze,{rx:angle});
    for(let i=1;i<=5;i++) box(.07,i===5 ? .09 : .035,Math.hypot(11,level),x,2+i*.21,-8,i===5?m.wood:m.steel,{rx:angle});
  }
  // The lobby skylight, screen and tiled floor.
  for(let i=0;i<3;i++) for(let j=0;j<4;j++) {
    box(2.55,.12,2.5,-2.8+i*3,8.02,-3.9-j*2.94,(i+j)%2?m.stuccoTrim:m.windowWarm);
  }
  for(let i=0;i<8;i++) box(21,.012,.055,-5,.084,-1-2*i,m.concrete);
  box(5.8,.025,11,-1.1,.096,-8.2,m.concreteDark);
  kit.sign('UC DAVIS','STUDENT LIFE',2.6,1.3,-1.1,4.41,-13.58,{bg:'#13625e',fg:'#ffffff'});
  for(const x of [-4.52,5.08]) for(const z of [-2,-13.55]) box(.25,7.9,.25,x,3.95,z,m.bronze,solid);
  for(const z of [-5,-9,-12]) table(-1.15,z,.12);

  function table(x,z,y) {
    cyl(.59,.59,.065,x,y+.72,z,m.woodLight,solid);
    cyl(.065,.065,.69,x,y+.35,z,m.steel);
    cyl(.31,.31,.04,x,y+.02,z,m.steel);
    for(const s of [-1,1]) {
      box(.46,.08,.49,x+s*.92,y+.43,z,m.wood);
      box(.06,.48,.49,x+s*1.14,y+.68,z,m.wood);
      box(.07,.42,.07,x+s*.92,y+.21,z,m.steel);
      box(.45,.04,.43,x+s*.92,y+.02,z,m.steel);
    }
  }
  // Lounge pods and low tables, both on the gallery and by the cafe.
  function lounge(x,z,y) {
    box(1.26,.39,.64,x,y+.2,z,m.woodLight,solid);
    for(const s of [-1,1]) {
      box(2.3,.45,.94,x,y+.225,z+s*1.58,s===1?m.terracotta:m.teal,solid);
      box(2.3,.6,.21,x,y+.69,z+s*1.96,s===1?m.terracotta:m.teal);
      for(const t of [-1,1]) box(.21,.68,.93,x+t*1.07,y+.34,z+s*1.58,m.espresso);
    }
  }
  for(const y of [.08,level]) {
    for(const x of [-24,-15,-8]) lounge(x,-9,y);
    for(const x of [9,15,21]) for(const z of [-15,-5,4]) table(x,z,y);
    lounge(-10,4,y);
    for(const z of [-30,-24,-18]) for(const x of [-27,-20,-13,-7]) table(x,z,y);
  }
  // Cafe counter, espresso equipment and information desk.
  box(1.06,1,8,-19,.58,4,m.wood,solid);
  box(1.25,.09,8.2,-19,1.12,4,m.white);
  for(let i=0;i<3;i++) {
    box(.62,.49,1.22,-19,1.41,1.6+i*2.3,m.steel);
    box(.1,.27,1,-18.69,1.35,1.6+i*2.3,m.espresso);
  }
  kit.sign('COHO SOUTH CAFE','COFFEE   •   TEA',4,.86,-19,2.8,4,{ry:Math.PI/2});
  box(3.8,1,1,-7.2,.58,-15,m.wood,solid);
  box(4,.08,1.15,-7.2,1.12,-15,m.concreteDark);
  kit.sign('INFORMATION','STUDENT COMMUNITY CENTER',3.4,.76,-7.2,1.93,-15.4);
  for(const x of [-3.85,1.8]) {
    box(.52,.7,.52,x,.43,-2.52,m.white,solid);
    for(let i=-2;i<=2;i++) box(.085,1,.09,x+i*.073,1.18,-2.52,m.pubGreen,{rz:-i*.14});
  }
  kit.light(0xffe3b9,2.1,13,0,5.6,-7);
  kit.light(0xffe3b9,1.5,12,-12,3.2,4);
  chargeStation(kit);
}

/** @param {import('./types.js').BuildingKit} kit */
function chargeStation(kit) {
  const m=kit.mats, nonSolid={solid:false};
  const totemZ = 3.7;
  kit.box(0.92, 0.14, 0.62, -3.65, 0.19, totemZ, m.concreteDark, nonSolid);
  kit.box(0.76, 1.62, 0.42, -3.65, 1.07, totemZ, m.steel, nonSolid);
  kit.box(0.84, 0.10, 0.50, -3.65, 1.93, totemZ, m.terracotta, nonSolid);
  kit.box(0.34, 0.52, 0.10, -3.80, 1.12, totemZ + 0.19, m.darkMetal, nonSolid);
  kit.cyl(0.025, 0.025, 0.14, -3.80, 1.26, totemZ + 0.25, m.steel, {
    rx: Math.PI / 2,
    segs: 10,
    solid: false,
  });
  const powerGauge = kit.box(0.18, 0.44, 0.06, -3.47, 1.20, totemZ + 0.21, m.neonCyan, {
    dynamic: true,
    solid: false,
  });
  kit.cyl(0.04, 0.05, 0.22, -3.47, 0.82, totemZ + 0.24, m.darkMetal, { segs: 10, solid: false });
  kit.collide(-3.65, totemZ, 0.94, 0.64, 2.0);

  const turbX = 2.35;
  const turbY = 10.03;
  const turbZ = 1.15;
  kit.cyl(0.035, 0.085, 1.48, turbX, 9.24, turbZ, m.steel, { segs: 12, solid: false });
  const turbineHub = kit.cyl(0.075, 0.075, 0.10, turbX, turbY, turbZ, m.darkMetal, {
    segs: 12,
    dynamic: true,
    solid: false,
  });

  /** @type {Array<{ arm: import('./types.js').MeshHandle, cup: import('./types.js').MeshHandle, offset: number }>} */
  const turbineBlades = [0, 1, 2].map((idx) => {
    const offset = (idx * Math.PI * 2) / 3;
    const arm = kit.box(
      0.30,
      0.025,
      0.03,
      turbX + Math.cos(offset) * 0.16,
      turbY,
      turbZ + Math.sin(offset) * 0.16,
      m.steel,
      { ry: -offset, dynamic: true, solid: false },
    );
    const cup = kit.cyl(
      0.055,
      0.045,
      0.085,
      turbX + Math.cos(offset) * 0.30,
      turbY,
      turbZ + Math.sin(offset) * 0.30,
      m.terracotta,
      { segs: 10, dynamic: true, solid: false },
    );
    return { arm, cup, offset };
  });

  kit.light(0xffdfb0, 1.5, 14, 0, 3.15, 1.55);

  kit.interact({
    id: 'SCC_SOLAR_CHARGE',
    lx: -3.65,
    lz: 6.8,
    radius: 3.8,
    holdDurationMs: 800,
    effect: 'SPEED_SURGE',
    surgeSpeed: 13,
    surgeSeconds: 7,
    label: 'Hold E: Quick-Charge at SCC LEED Platinum Solar Hydration Pod',
    title: '⚡ LEED PLATINUM BOOST!',
    subtitle: 'Student Community Center • Solar Charge & Cool Refill',
    toast: '⚡ Topped off hydration & solar bike charge on the Student Community Center terrace!',
    tone: 'cyan',
  });

  kit.animate((s) => {
    const boost = s.activeBoost > 0 ? s.activeBoost : 0;
    const spin = s.time * (2.6 + boost * 6.5);
    turbineHub.setRot(0, -spin, 0);

    for (let i = 0; i < turbineBlades.length; i++) {
      const blade = turbineBlades[i];
      const angle = spin + blade.offset;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      blade.arm.setPos(turbX + cosA * 0.16, turbY, turbZ + sinA * 0.16);
      blade.arm.setRot(0, -angle, 0);
      blade.cup.setPos(turbX + cosA * 0.30, turbY, turbZ + sinA * 0.30);
      blade.cup.setRot(0, -angle, 0);
    }

    const pulse = 0.5 + 0.5 * Math.sin(s.time * (2.4 + boost * 5.0));
    const gaugeScaleY = boost > 0 ? 0.92 + 0.16 * pulse : 0.72 + 0.24 * pulse;
    powerGauge.setScale(1, gaugeScaleY, 1);
    powerGauge.setPos(-3.47, 0.98 + 0.22 * gaugeScaleY, totemZ + 0.21);
  });
}
