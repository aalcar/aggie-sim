// Survey IDs are stable in the campus snapshot. LocalWiki's dome and garden
// photos show white segmented shells with low windows and roof vents.
// https://localwiki.org/davis/The_Domes
export const village=id=>id>=1534 && id<=1579;
const cream=0xf4eee2,glass=0x394c53,wood=0x946946;

export function bagginsEnd(b,y,beam,tri){
  const id=b.campusId,yurt=id===1236;
  if(!yurt && !(id>=899&&id<=912)) return false;
  const {minX,maxX,minZ,maxZ}=b.aabb,x=(minX+maxX)/2,z=(minZ+maxZ)/2;
  const radius=(maxX-minX)*.5,n=yurt?20:12,angle=id*2.4;
  const rings=yurt?[[0,1],[2.65,1],[4,.15],[4.12,0]]:
    [[-.16,1],[1.95,1],[2.94,.84],[3.73,.54],[4.1,.16],[4.14,0]];
  function vertex(i,j){
    const [h,f]=rings[j],a=angle+2*Math.PI*(i-.5)/n;
    return [x+radius*f*Math.sin(a),y+h,z+radius*f*Math.cos(a)];
  }
  for(let i=0;i<n;i++){
    const a=angle+2*Math.PI*i/n,s=Math.sin(a),c=Math.cos(a);
    const part=(w,h,d,cy,out,col)=>beam(x,z,s,c,w,h,d,y+cy,radius*Math.cos(Math.PI/n)+out,col);
    for(let j=0;j<rings.length-1;j++){
      const col=yurt ? (j?0xa69275:0xcbad78) : [0xe9e5da,0xf5f1e6,0xe2dfd6][(i+j)%3];
      const A=vertex(i,j),B=vertex(i+1,j),C=vertex(i+1,j+1),D=vertex(i,j+1);
      if(j<rings.length-2) tri(A,C,D,col);
      tri(A,B,C,col);
    }
    part(2*radius*Math.sin(Math.PI/n),.32,.13,.16,.01,wood);
    if(i===0){
      part(1.54,2.38,.71,1.19,.13,cream);
      part(1.08,2.12,.15,1.06,.53,id%2?0x476961:wood);
      part(.76,.69,.09,1.49,.63,glass);
      part(1.86,.13,1.04,2.38,.39,0x715547);
      part(1.8,.15,.83,.07,.91,wood);
    }else if(i%3===2){
      part(1.35,1.31,.21,1.32,.07,cream);
      part(1.13,1.09,.14,1.32,.19,glass);
      part(.067,1.15,.09,1.32,.28,cream);
    }
  }
  beam(x,z,0,1,.55,.27,.55,y+4.22,0,0x677476);
  beam(x,z,0,1,.78,.085,.78,y+4.4,0,cream);
  return true;
}

// Aggie Village. Project each individual house into the rotated street grid.
// The hips span the main house, while the porch gable projects over its door.
export function cottage(b,y,beam,tri){
  const id=b.campusId;
  if(!village(id)) return false;
  const c=Math.cos(.218),s=Math.sin(.218);
  const X=b.footprint.map(([x,z])=>c*x-s*z),Z=b.footprint.map(([x,z])=>s*x+c*z);
  const l=Math.min(...X),r=Math.max(...X),t=Math.min(...Z),f=Math.max(...Z);
  const h=b.height,shingle=[0x67584e,0x6c6a65,0x945b41,0x705447][id%4];
  const siding=[0xc1c6ad,0xb4c4ca,0xe8cea0,0xe7ddc7,0xc5b698][id%5];
  const pt=(u,v,a)=>[c*u+s*v,y+a,-s*u+c*v];
  const w=r-l,d=f-t,mid=(l+r)/2,cz=(f+t)/2;
  const peak=h+Math.min(2.7,.24*Math.min(w,d));
  const a=pt(l-.35,t-.35,h),e=pt(r+.35,t-.35,h),g=pt(r+.35,f+.35,h),k=pt(l-.35,f+.35,h);
  const m=w>d?pt(l+d*.34,cz,peak):pt(mid,t+w*.34,peak);
  const o=w>d?pt(r-d*.34,cz,peak):pt(mid,f-w*.34,peak);
  const rim=w>d?[a,e,g,k]:[e,g,k,a];
  tri(rim[0],rim[1],o,shingle);tri(rim[2],rim[3],m,shingle);
  tri(rim[3],rim[0],m,shingle);tri(rim[1],rim[2],o,shingle);
  tri(rim[0],m,o,shingle);tri(rim[2],m,o,shingle);
  const street=id<=1540 || id===1576;
  let front=-1,best=0;
  const walls=b.footprint.map(([x,z],i)=>{
    const [u,v]=b.footprint[(i+1)%X.length],len=Math.hypot(u-x,v-z);
    const nx=(v-z)/len,nz=(x-u)/len;
    const score=len*(street && nz<-.75 ? 3 : 1);
    if(len>=3.5 && score>best){best=score;front=i;}
    return {x:(x+u)/2,z:(z+v)/2,nx,nz,len};
  });
  walls.forEach(({x,z,nx,nz,len},i)=>{
    if(len<.01) return;
    const at=(u,v,H)=>[x-nz*u+nx*v,y+H,z+nx*u+nz*v];
    function box(u,W,H,D,Y,V,col){beam(x-nz*u,z+nx*u,nx,nz,W,H,D,y+Y,V,col);}
    box(0,len+.045,h+.27,.13,h/2-.12,0,siding);
    box(0,len+.17,.22,.38,h-.11,.09,cream);
    box(-len/2,.15,h,.16,h/2,.035,cream);
    if(len<2.35) return;
    const count=Math.max(1,Math.floor(len/2.8));
    for(let j=0;j<count;j++){
      const offset=((j+.5)/count-.5)*len;
      for(let level=0;level<b.levels;level++){
        const H=level*3.02;
        if(i===front && j===Math.floor(count/2) && !level){
          box(offset,1.31,2.46,.22,1.23,.15,cream);
          box(offset,1.09,2.3,.13,1.15,.29,id%2?0x6c3830:0x385151);
          box(offset,3,.17,1.44,.085,.71,0xad9e8c);
          for(const side of [-1,1]){
            box(offset+1.28*side,.17,2.67,.17,1.33,1.14,cream);
            const A=at(offset+side*1.66,0,2.64),B=at(offset+side*1.66,1.6,2.64);
            tri(A,B,at(offset,1.6,3.34),shingle);
            tri(A,at(offset,0,3.34),at(offset,1.6,3.34),shingle);
          }
          tri(at(offset-1.65,1.6,2.64),at(offset+1.65,1.6,2.64),at(offset,1.6,3.34),cream);
        }else{
          box(offset,1.5,1.56,.16,H+1.64,.12,cream);
          box(offset,1.29,1.33,.13,H+1.64,.21,glass);
          box(offset,.068,1.4,.1,H+1.64,.31,cream);
          box(offset,1.38,.073,.1,H+1.8,.32,cream);
          box(offset,1.7,.12,.29,H+.86,.21,cream);
        }
      }
    }
  });
  return true;
}
