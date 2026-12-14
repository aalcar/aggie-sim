// Exterior references: UC Davis DCM Briggs Hall, LocalWiki Sciences Lecture Hall,
// and https://www.math.ucdavis.edu/~qmath/assets/images/giedt-small-12.jpeg.
// Eave heights estimated from door heights. Outlines are UC Davis survey metres.
const stone=0xc9bca9, cream=0xe2d7c6, wine=0x8e3932, copper=0xb56148;
const iron=0x453537, pane=0x416472, shade=0x242e35;
export const hallFinishes={
  784:{height:16.76,wall:0xbab1a1,trim:stone,roof:0xb6b1a8},
  1179:{height:5.2,wall:stone,trim:cream,roof:0x985743},
  1200:{height:6.7,wall:0xc8bfb3,trim:cream,roof:0xe5e0d5}
};

function glassDoors(panel,width) {
  panel(0,1.64,.06,width,3.28,.15,iron);
  for(const side of [-1,1]){
    panel(side*width*.245,1.34,.15,width*.46,2.52,.05,pane);
    panel(side*.16,1.14,.24,.05,.61,.13,cream);
  }
  panel(0,2.94,.16,width-.16,.49,.05,pane);
}

// The two wings flank a bowed, glazed foyer. Individual roof beams fan
// outward along the changing normals of the north-east curtain wall.
function giedt(panel,len,mx,mz,nx,nz,h){
  const arc=mx>-517 && mx<-492 && mz>453 && mz<466 && nz<-.55;
  if(arc){
    panel(0,.004,3.36,len*1.27,.09,7.1,stone);
    panel(0,.056,4.52,len*1.25,.015,.07,iron);
    if(mx> -498) {
      panel(0,h/2,.05,len+.1,h,.16,wine);
      for(let k=1;k<6;k++) panel(0,k*h/6,.14,len+.1,.03,.03,stone);
      return;
    }
    if(mx< -512 || mx> -503) glassDoors(panel,len);
    else {
      panel(0,1.76,.08,len,3.52,.17,pane);
      panel(0,1.76,.19,.075,3.52,.09,cream);
      panel(0,1.2,.19,len,.07,.09,cream);
    }
    panel(0,3.73,.09,len,.87,.18,pane);
    panel(-len/2,2.1,.2,.09,4.2,.19,cream);
    panel(0,4.37,1.44,len*1.11,.15,3.55,iron);
    panel(0,4.25,3.06,len*1.11,.22,.14,copper);
    panel(0,.29,2.73,.56,.58,.56,wine);
    for(const side of [-1,1]){
      panel(.12*side,2.35,2.73,.085,3.68,.15,iron);
      panel(.12*side,4.06,1.65,.09,.24,4,copper);
    }
    for(let j=0;j<5;j++) panel((j-2)*len*.21,4.52,1.7,.12,.13,3.85,0x966347);
    return;
  }
  const red=(nx>.8 && mz<451) || (nz<-.45 && mz>449) || (nx<-.8 && mz>454);
  if(red || len>7){
    if(red) panel(0,h/2,.02,len,h,.09,wine);
    for(let i=1;i<5;i++) panel(0,h*i/5,.08,len,.026,.04,cream);
    const n=Math.ceil(len/4);
    for(let i=1;i<n;i++) panel(len*(i/n-.5),h/2,.08,.03,h,.04,cream);
  }
  if(nx<-.8 && mz>454 && len>10){
    glassDoors(panel,3.4);
    panel(0,3.55,1.2,6,.24,2.7,iron);
    for(let i=-2;i<=2;i++) panel(i,3.4,1.25,.13,.22,3,copper);
  }
}

function khaira(panel,len,nx,nz){
  panel(0,.4,.06,len,.8,.17,0x986353);
  panel(0,4.1,.05,len,.14,.16,0x856559);
  panel(0,4.65,.08,len,1,.18,copper);
  if(len<4) return;
  const n=Math.ceil(len/2.8);
  for(let j=1;j<n;j++) panel(len*(j/n-.5),2.08,.1,.025,4,.05,0x826e60);
  if(nx<.65 && nz<.65) return;
  panel(0,.005,3,len+.45,.09,6.4,stone);
  for(let j=1;j<=3;j++) panel(0,.055,j*1.8,len,.014,.036,0x8b7664);
  const bays=Math.max(1,Math.floor(len/3.9));
  for(let j=0;j<bays;j++){
    const center=len*((j+.5)/bays-.5);
    panel(center,1.81,.035,len/bays-.22,3.62,.075,0x533933);
    glassDoors((x,...args)=>panel(center+x,...args),2.35);
    for(const sign of [-1,1]){
      const edge=center+sign*(len/bays/2-.19);
      panel(edge,1.95,.52,.4,3.9,1.1,stone);
      panel(edge,2.34,1.1,.15,.58,.1,cream);
    }
  }
  panel(0,3.95,.49,len,.55,1.25,cream);
}

function briggs(panel,len,h) {
  if(len<3.8) return;
  const stair=len<6.6;
  const bays=Math.max(1,Math.round(len/3.8));
  const step=len/bays;
  for(let i=0;i<bays;i++){
    const x=(i+.5)*step-len/2;
    panel(x-step/2,h/2,.36,.28,h,.84,stone);
    for(let floor=0;floor<4;floor++){
      const y=floor*h/4;
      if(!floor && stair){ glassDoors(panel,2.5); continue; }
      const high=stair?3.59:1.95;
      panel(x,y+2.09,.064,step-.16,high,.14,shade);
      panel(x,y+2.09,.16,step-.46,high-.19,.07,stair?0x597989:0x384748);
      panel(x,y+2.09,.22,.065,high,.09,iron);
      panel(x,y+2.09-high/2,.46,step,.22,1.03,cream);
      if(!stair){
        panel(x,y+3.22,.51,step,.37,1.2,stone);
        panel(x,y+2.64,.28,step,.1,.53,0x737775);
      }
    }
  }
  panel(len/2,h/2,.36,.28,h,.84,stone);
}

export function dressHall(b,base,beam,face) {
  const h=b.height, pts=b.footprint, id=b.campusId;
  pts.forEach(([x,z],i)=>{
    const [u,v]=pts[(i+1)%pts.length], len=Math.hypot(u-x,v-z);
    if(len<.01) return;
    const nx=(v-z)/len,nz=(x-u)/len,mx=(x+u)/2,mz=(z+v)/2;
    const panel=(offset,y,out,w,height,d,color)=>
      beam(mx-nz*offset,mz+nx*offset,nx,nz,w,height,d,base+y,out,color);
    if(id===1200) giedt(panel,len,mx,mz,nx,nz,h);
    else if(id===1179){
      khaira(panel,len,nx,nz);
      const top=base+h;
      face([x,top,z],[u,top,v],[-556,top+3.3,271],0x9e513b);
    } else briggs(panel,len,h);
  });
  if(id===784){
    beam(-572,233,.213,.977,30,.13,8,base,0,stone);
    // Paired rooftop service blocks on the diagonal labs, east of Dairy.
    for(const [x,z] of [[-624,202],[-592,194],[-570,193],[-568,157],[-543,152],[-587,220],[-560,217]]){
      beam(x,z,.213,.977,12,2.2,9,base+h+1.1,0,stone);
      beam(x,z,.213,.977,12.3,.24,9.3,base+h+2.2,0,cream);
      for(const t of [-3,3]) beam(x-.977*t,z+.213*t,.213,.977,4,1.45,4,base+h+3,0,0x878784);
    }
  }
}
