// The north entrance and reading hall share a clear central aisle. Dimensions
// are compressed to the game's 38 m plaza frontage. All coordinates are local.
export function shields(group, {box, cyl, mats:m, material, collide}) {
  const teal=material({color:0x498780, roughness:.5});
  const glass=material({color:0x93c7cb, roughness:.24, transparent:true, opacity:.32, depthWrite:false});
  const lamp=material({color:0xfff2ca, emissive:0xffdd97, emissiveIntensity:.85});
  const block=(w,h,d,x,y,z,mat)=>box(group,w,h,d,x,y,z,mat);
  const wall=(w,d,x,z,mat)=>{
    block(w,7.6,d,x,3.7,z,mat);
    collide(x,z,w,d);
  };
  block(38,.18,15,0,-.04,0,m.concrete);
  block(38.5,.5,15.5,0,7.65,0,m.stuccoTrim);
  wall(38,.5,0,7.25,m.stucco);
  for(const side of [-1,1]) {
    wall(.5,15,18.75*side,0,m.stucco);
    const x=12*side;
    // Tall panes and piers facing the Quad.
    block(14,1,.5,x,.5,-7.25,m.stuccoTrim);
    block(14,5.8,.06,x,3.9,-7.2,glass);
    block(14,.7,.5,x,7.05,-7.25,m.stucco);
    collide(x,-7.25,14,.5);
    for(let j=0;j<=4;j++) block(.42,7.5,.68,(5+j*3.45)*side,3.7,-7.38,m.stucco);
    for(let j=0;j<4;j++) block(.08,5.8,.14,(6.725+j*3.45)*side,3.9,-7.3,teal);
    for(const y of [1,3,5,6.8]) block(14,.1,.22,x,y,-7.36,teal);
    // Projecting concrete gate and inset circular medallions.
    wall(2.7,2.7,3.65*side,-8.1,m.stuccoTrim);
    for(const [r,z,mat] of [[.88,-9.48,teal],[.69,-9.56,m.concrete],[.44,-9.64,m.stuccoTrim]]) {
      cyl(group,r,r,.12,3.65*side,2.5,z,mat).rotation.x=Math.PI/2;
    }
    block(.12,3.8,2.9,side*2.25,1.9,-8.1,teal);
    // Wood study tables, chairs and suspended lights.
    for(const row of [-3,2.2]) for(const col of [6,14]) {
      const tx=side*col;
      block(5.6,.13,1.25,tx,.81,row,m.woodLight);
      for(const end of [-2.4,2.4]) block(.2,.75,1,tx+end,.41,row,m.wood);
      for(const seat of [-1,1]) for(const offset of [-1.85,0,1.85]) {
        block(.52,.43,.48,tx+offset,.26,row+seat,m.wood);
        block(.54,.55,.09,tx+offset,.72,row+seat*1.22,teal);
      }
      collide(tx,row,5.6,2.56);
      for(const offset of [-1.6,1.6]) {
        cyl(group,.025,.025,3,tx+offset,5.95,row,m.darkMetal);
        cyl(group,.48,.48,.21,tx+offset,4.42,row,lamp);
        cyl(group,.52,.52,.09,tx+offset,4.55,row,teal);
      }
    }
    for(const col of [4,8,12,16]) {
      const sx=side*col;
      block(3.95,2.8,.5,sx,1.4,6.64,m.wood);
      for(let k=0;k<6;k++) {
        block(3.95,.06,.62,sx,.18+k*.43,6.59,m.woodLight);
        for(let j=0;j<11;j++) block(.31,.3+(j%3)*.04,.24,sx-1.7+j*.34,.37+k*.43,6.3,
          [m.navy,m.terracotta,teal,m.hay,m.espresso][(k*2+j+col)%5]);
      }
    }
    collide(10*side,6.6,16,.95);
  }
  block(4.6,3.7,2.7,0,5.65,-8.1,m.windowWarm);
  block(10.4,.96,3.1,0,4.36,-8.1,m.stucco);
  // Recessed upper floors with continuous teal spandrels.
  block(37,6.3,14,0,11,0,m.stucco);
  for(const y of [9.5,12.6]) {
    for(const side of [-1,1]) {
      block(36,2,.16,0,y,7.02*side,m.windowWarm);
      block(.16,2,13,18.52*side,y,0,m.windowWarm);
      for(let i=-17;i<=17;i+=2) block(.1,2,.25,i,y,7.06*side,teal);
    }
    block(37.6,.64,14.6,0,y-1.28,0,teal);
  }
  block(38,.38,15,0,14.24,0,m.stuccoTrim);
  // Faceted glass-block drum, each panel tangent to the same semicircle.
  const count=18, step=Math.PI/count;
  for(let j=0;j<count;j++) {
    const angle=(j+.5)*step-Math.PI/2;
    const panel=(r,w,h,y,mat)=>{
      block(w,h,.14,r*Math.sin(angle),y,-7-r*Math.cos(angle),mat).rotation.y=-angle;
    };
    panel(4.9,.88,10,9.9,m.windowWarm);
    panel(5,.06,10,9.9,teal);
    for(let k=0;k<=14;k++) panel(5.08,.91,k===14?.38:.055,5+k*.71,teal);
  }
  for(const y of [4.97,15]) cyl(group,5,5,.24,0,y,-7,m.stuccoTrim,36);
}
