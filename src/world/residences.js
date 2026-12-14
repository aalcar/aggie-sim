import {wallDistance} from './footprint.js';
// Secondary Tercero residences retain the campus polygons and night windows.
// Shared sunshades follow each wall, including the folded Scrub Oak courtyard.
export function residencePalette(id){
  if([1193,1260,1261,1262].includes(id)) return {wall:0xd1a165,trim:0xf1e6d0,roof:0xddd8ce};
  if(id>=1322 && id<=1328) return {wall:id%2?0xc56032:0xa5aa58,trim:0xfff6ed,roof:0xeae6dc};
  if(id>=1361 && id<=1363) return {wall:0xdbd3be,trim:0x815d4d,roof:0xe8e5dd};
  return null;
}
export function decorateResidence(b,base,beam){
  const edges=b.footprint;
  edges.forEach(([x,z],i)=>{
    const [u,v]=edges[(i+1)%edges.length],len=Math.hypot(u-x,v-z);
    if(len<7) return;
    const nx=(v-z)/len,nz=(x-u)/len,mx=(u+x)/2,mz=(v+z)/2;
    const count=Math.floor(len/4);
    for(let j=0;j<=count;j++){
      const t=(len-2.2)*(j/count-.5);
      if(i===b.study?.i && Math.abs(t)<4.15) continue;
      beam(mx-nz*t,mz+nx*t,nx,nz,j%4===0?.57:.14,b.height,.27,base+b.height/2,.12,
        j%4===0?0x98492e:0xf7efe4);
    }
    for(let j=0;j<4;j++) beam(mx,mz,nx,nz,len,.15,.7,base+(j+.84)*(b.height-.45)/4,.24,0xfff4dd);
  });
}

// Only exclude procedural trees from playing surfaces and the paved courts.
export function clearOfTrees(x,z){
  // Keep the modelled stairs, planted ramps and shop apron unobstructed.
  if(x> -252 && x< -182 && z>480 && z<533) return true;
  if(x> -306 && x< -263 && z>445 && z<483) return true;
  if(x> -50 && x< -21 && z>229 && z<254) return true;
  if(x> -3 && x<49 && z>156 && z<199) return true;
  if(x> -24 && x<91 && z>199 && z<278) return true;
  if(x> -548 && x< -510 && z>310 && z<328) return true;
  if(x> -425 && x< -375 && z>388 && z<406) return true;
  if(x>132 && x<166 && z>369 && z<399) return true;
  if(x>155 && x<174 && z>63 && z<84) return true;
  if(x> -523 && x< -466 && z>326 && z<402) return true;
  if(x> -431 && x< -347 && z>328 && z<392) return true;
  if(x> -827 && x< -801 && z> -131 && z< -86) return true;
  if(x> -845 && x< -811 && z> -25 && z<44) return true;
  if(x< -1040 && ((x+1155)/80)**2+((z-594)/94)**2<1) return true;
  if(x> -820 && x< -660 && z> -50 && z<108){
    const u=.817*(x+697)+.577*(z+6), v=-.577*(x+697)+.817*(z+6);
    if(v>Math.abs(u)-24 && v<116-.0073*u*u) return true;
  }
  if(x> -270 && x< -78 && z< -195 && z> -345){
    const u=.976*(x+175)-.216*(z+275),v=.216*(x+175)+.976*(z+275);
    if((Math.abs(u-5)<63 && v>=-48 && v<5) || (Math.abs(u+1)<83 && v>=5 && v<44)) return true;
  }
  return (x>-798 && x< -730 && z>672 && z<698) || (x>-625 && x< -570 && z>524 && z<544);
}

// Choose a surveyed wall with sufficient depth for an inset study room.
// Only the ground collision ring is cut back. The roof keeps the full outline.
export function studyRoom(b){
  const ring=b.footprint;
  const edges=ring.map(([x,z],i)=>{
    const [u,v]=ring[(i+1)%ring.length],len=Math.hypot(u-x,v-z);
    const nx=(v-z)/len,nz=(x-u)/len;
    const point=(s,d)=>[(x+u)/2-s*nz-d*nx,(z+v)/2+s*nx-d*nz];
    return {i,len,nx,nz,point};
  }).filter(e=>e.len>=8.4).toSorted((a,c)=>c.len-a.len);
  for(const edge of edges){
    const {point,i}=edge;
    const fits=[-3.91,0,3.91].every(s=>[.6,3,5.55].every(d=>{
      const [x,z]=point(s,d);
      return wallDistance(b,x,z).distance<-.21;
    }));
    if(!fits) continue;
    const ringCut=ring.slice();
    ringCut.splice(i+1,0,...[[-1.32,0],[-1.32,.3],[-3.9,.3],[-3.9,1.5],
      [-2.63,1.5],[-2.63,4.2],[-3.9,4.2],[-3.9,4.65],
      [3.9,4.65],[3.9,4.2],[2.63,4.2],[2.63,1.5],[3.9,1.5],
      [3.9,.3],[1.32,.3],[1.32,0]].map(([s,d])=>point(s,d)));
    return {...edge,ringCut};
  }
  return null;
}

export function furnishStudy(room,base,beam,glass){
  const {point,nx,nz}=room;
  const part=(s,d,y,w,h,depth,color)=>{
    const [x,z]=point(s,d);
    beam(x,z,nx,nz,w,h,depth,base+y,0,color);
  };
  const wood=0xb17846, navy=0x123353, ivory=0xede6d5;
  part(0,2.83,.018,8,.13,5.8,0x968775);
  part(0,2.83,3.21,8,.19,5.8,ivory);
  part(0,5.53,1.6,8,3.2,.21,0x49736c);
  part(0,5.34,1.98,3.25,1.45,.13,ivory);
  part(0,4.99,.55,7.8,.92,.73,wood);
  part(0,4.99,1.05,7.8,.085,.8,ivory);
  part(0,2.66,3.09,3.2,.08,.5,0xffe9b4);
  part(0,-.8,3.19,8.4,.19,2,ivory);
  for(const side of [-1,1]){
    const [x,z]=point(side*2.65,0);
    glass(x,z,nx,nz,2.63,3,.07,base+1.57);
    for(const offset of [1.32,2.65,3.97]) part(side*offset,0,1.6,.1,3.2,.23,navy);
    part(side*3.99,2.8,1.6,.2,3.2,5.6,ivory);
    part(side*3.3,2.85,.41,1.25,.62,2.7,navy);
    part(side*3.72,2.85,.88,.28,.89,2.7,wood);
    for(let j=-1;j<=1;j++) part(side*3.2,2.85+j*.88,.78,.94,.2,.84,0x538988);
    for(let j=0;j<6;j++) part(side*(2.1+j*.17),5,1.29,.14,.36+j*.025,.34,[navy,wood,0xb24330][j%3]);
  }
}
