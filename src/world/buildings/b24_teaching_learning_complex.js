// Survey 1407. Hutchison Drive is north (-Z), with the large stair facing south.
export const META={
  id:'B24_TEACHING_LEARNING_COMPLEX',slug:'b24_teaching_learning_complex',
  name:'Teaching and Learning Complex',district:'SILO_ENGINEERING',campusId:1407,
  origin:{x:-389,z:357,yaw:0},detailRadius:430,
  architecturalStyle:'Four-story fin screen, glazed commons and photovoltaic stair canopy',
  references:['https://dcm.ucdavis.edu/projects/teaching-learning-complex',
    'https://www.smithgroup.com/sites/default/files/styles/slideshow_wide_1x/public/2022-08/TLC%20Davis%208.jpg?h=33c22240&itok=kFI4MnVs',
    'https://writingcenter.ucdavis.edu/sites/g/files/dgvnsk15056/files/styles/sf_hero_banner/public/media/images/LearningCenter-2.png?h=f91b7bad&itok=0RvesmJR',
    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/100616/42413']
};

export function build(kit){
  const {box,sign,cyl}=kit,solid={solid:true},east=Math.PI/2;
  // Stepped masses keep the covered southern plaza outside the solid footprint.
  box(49.4,17.8,30,-16.1,8.9,-3.84,'stuccoTrim',solid);
  box(29.3,8.92,56,23.33,4.46,.26,'concrete',solid);
  box(2.43,8.92,46.7,39.18,4.46,4.68,'concrete',solid);
  box(7.7,8.92,11.4,11.33,4.46,16.8,'stuccoTrim',solid);
  box(16,4.9,3.43,-.72,2.45,12.86,'stucco',solid);
  box(50,.32,30.57,-16.1,17.95,-3.84,'white');
  box(29.5,.19,56.16,23.33,8.97,.26,'stuccoTrim');
  for(const side of [-1,1]){
    const z=side===1?11.22:-18.94;
    // Irregular vertical openings and folded light/dark blades across levels 2–4.
    for(let j=0;j<30;j++){
      const x=-39.86+j*1.6,slot=[0,5,11,18,24].includes(j);
      const pane=slot || j%3===1;
      if(pane){
        box(1.45,12.58,.14,x,11.1,z,'teal');
        for(const y of [8.76,13.01]) box(1.52,.17,.23,x,y,z+.08*side,'steel');
      }else if(j%3===2) box(1.32,3.12,.17,x,15.64,z,'teal');
      if(!slot) for(const shift of [-.46,.04,.54]){
        box(.18,12.91,.46,x+shift,11.11,z+side*.21,j%4?'white':'stuccoTrim',{ry:.26*side});
      }
    }
    for(let j=0;j<6;j++){
      const x=-36.3+j*7.7;
      box(5.98,3.51,.16,x,2.13,z,'teal');
      for(const off of [-1.52,0,1.52]) box(.094,3.56,.2,x+off,2.13,z+.05*side,'steel');
    }
    box(49.7,.27,.57,-16,4.56,z,'white');
  }
  for(let i=0;i<10;i++){
    box(.16,12.6,1.53,-40.86,11.04,-17.45+i*3,'teal');
    box(.65,13.06,.18,-41,11.09,-16.55+i*3,'white');
  }
  // North entry beside the projecting stair tower.
  box(6.86,.18,2.1,-3.12,3.87,-19.9,'steel');
  for(const d of [-1,1]){
    box(1.52,3.16,.23,-3.12+d*.8,1.6,-19.21,'darkMetal');
    box(1.32,2.74,.18,-3.12+d*.8,1.69,-19.35,'glass');
    box(.056,.87,.1,-3.12+d*.21,1.25,-19.51,'white');
  }
  sign('TEACHING AND LEARNING COMPLEX','UC DAVIS',10.8,1.04,-15,4.59,-19.33,{ry:Math.PI,fg:'#ffffff'});
  // Projecting stair tower and a two-level curtain wall along the bus stop.
  box(7.58,18.57,2.77,4.95,9.28,-19.98,'concrete',solid);
  box(1.32,14.84,.16,4.81,10,-21.42,'teal');
  box(1.26,12,.17,8.22,11.34,-21.43,'teal');
  function glazed(x,z,n,ry){
    const w=n*2.34;
    function part(s,out,y,width,height,d,mat){
      box(width,height,d,x+Math.cos(ry)*s+Math.sin(ry)*out,y,z-Math.sin(ry)*s+Math.cos(ry)*out,mat,{ry});
    }
    part(0,.1,4.36,w,8.3,.19,'teal');
    part(0,.24,4.36,w,8.3,.06,'glass');
    for(let i=0;i<=n;i++) part(i*2.34-w/2,.37,4.36,.13,8.56,.39,'steel');
    for(const h of [.26,3.46,4.51,8.54]) part(0,.28,h,w,.12,.25,'steel');
    part(0,.68,8.75,w+.72,.16,2.39,'white');
    for(let i=0;i<=n*4;i++) part(i*.585-w/2,1.12,8.78,.083,.23,3.08,'steel');
  }
  glazed(23.33,-27.76,12,Math.PI);
  glazed(40.42,4.66,19,east);
  glazed(27.7,28.25,10,0);
  glazed(13.42,22.56,4,0);
  for(const j of [-1,1]){
    box(1.61,3.06,.19,27.7+j*.87,1.54,28.75,'darkMetal');
    box(1.39,2.67,.13,27.7+j*.87,1.62,28.9,'glass');
  }
  sign('TEACHING AND LEARNING COMPLEX','',13,.94,27.7,3.98,28.96,{fg:'#fffdf3'});
  // Grand stair beside the broad cast-concrete seating tiers.
  box(58,.12,21,-9,.013,21.58,'concrete');
  for(let j=0;j<28;j++){
    const x=-15.2+j*.79,h=(j+1)*.18;
    box(.8,h,3.2,x,h/2,20.55,'concrete',solid);
    if(j%2===0) cyl(.045,.046,1.07,x,h+.52,22.04,'steel',{segs:6});
    if(j%3===0){
      box(2.41,h,5.6,x,h/2,16.17,'concrete',solid);
      box(2.4,.08,5.61,x,h+.04,16.17,'stuccoTrim');
    }
  }
  box(22.9,.09,.1,-4.45,3.64,22.04,'steel',{rz:.224});
  for(const x of [-23,-8,7]){
    for(const z of [12.1,25.2]) box(.29,9.63,.29,x,4.82,z,'steel',solid);
    box(.38,.45,17,x,9.58,18.7,'steel');
  }
  for(let j=0;j<8;j++){
    const z=11.6+j*2.06;
    box(33,.23,.16,-8,9.93,z,'steel');
    for(let k=0;k<10;k++) box(3.16,.11,1.95,-22.62+k*3.25,10.08,z,'navy');
  }
  for(let j=0;j<=28;j++) box(.09,.16,17,-24.25+j*1.16,9.79,18.7,'white');
  for(const x of [-30,-19,1,12]){
    box(4,.42,1.21,x,.28,29,'concrete');
    box(4.1,.12,1.25,x,.53,29,'wood');
  }
  for(let j=0;j<12;j++){
    box(.08,.08,1.44,34+j*.85,.95,32,'steel');
    for(const d of [-1,1]) cyl(.04,.04,.94,34+j*.85,.48,32+d*.68,'steel',{segs:6});
  }
  // Playable terrace on the lower roof, behind the public stair.
  box(21,.12,17,23,9,4,'woodLight');
  for(const d of [-1,1]){
    box(21,.98,.09,23,9.52,4+d*8.5,'glass');
    box(21,.083,.12,23,10.03,4+d*8.5,'steel');
    for(const x of [16,30]){
      cyl(1.03,1.03,.095,x,9.9,4+d*4,'white');
      cyl(.19,.26,.83,x,9.48,4+d*4,'steel');
      for(const off of [-1,1]) box(2.16,.48,.53,x,9.31,4+d*4+off*1.54,'wood');
    }
  }
  kit.interact({id:'TLC_TERRACE_UP',lx:27.7,lz:32,radius:3.6,effect:'ELEVATOR',
    label:'Press E · Visit the TLC terrace',title:'TLC study terrace',subtitle:'Above the commons',
    toast:'Return here to go down to the plaza.',teleportWorld:{x:-366,y:9.15,z:361}});
  kit.interact({id:'TLC_TERRACE_DOWN',lx:23,ly:9.1,lz:4,radius:3.6,yRadius:2,effect:'ELEVATOR',
    label:'Press E · Return to the plaza',title:'TLC plaza',subtitle:'South entrance',
    toast:'Back at the south entrance.',teleportWorld:{x:-361.3,y:.15,z:389}});
}
