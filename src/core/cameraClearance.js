import {wallDistance} from '../world/footprint.js';

// Sweep the lens along the segment from the player's eye to the spring arm.
// Segment parameters are fractions, so a thin wall cannot be skipped at speed.
function enter(p,d,min,max){
  if(d>0) return (min-p)/d;
  if(d<0) return (max-p)/d;
  return p<min || p>max ? Infinity : -Infinity;
}

function ringHit(ring,x,z,dx,dz,lo,hi,r,limit){
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const a=ring[j],b=ring[i];
    const u=b[0]-a[0],v=b[1]-a[1],len=Math.sqrt(u*u+v*v);
    if(len<1e-7) continue;
    // In the edge's own frame it is a thin rectangle. Extend the ends
    // as well so a near-plane corner can't slip around a door jamb.
    const px=x-a[0],pz=z-a[1];
    const across=(px*v-pz*u)/len,da=(dx*v-dz*u)/len;
    const along=(px*u+pz*v)/len,ds=(dx*u+dz*v)/len;
    const start=Math.max(lo,enter(across,da,-r,r),enter(along,ds,-r,len+r));
    if(start>=limit) continue;
    const end=Math.min(hi,-enter(across,-da,-r,r),-enter(along,-ds,-r,len+r));
    if(start<=end && end>=0) limit=Math.max(0,start);
  }
  return limit;
}

export function clearFraction(p,eye,obstacles,r=.2){
  const dx=eye.x-p.x,dy=eye.y-p.y,dz=eye.z-p.z;
  const minX=Math.min(p.x,eye.x)-r,maxX=Math.max(p.x,eye.x)+r;
  const minZ=Math.min(p.z,eye.z)-r,maxZ=Math.max(p.z,eye.z)+r;
  let limit=1;
  for(const c of obstacles){
    if(c.maxX<minX || c.minX>maxX || c.maxZ<minZ || c.minZ>maxZ) continue;
    const bottom=c.baseY-r,top=c.topY+r;
    const lo=enter(p.y,dy,bottom,top),hi=-enter(p.y,-dy,bottom,top);
    if(hi<0 || lo>=limit) continue;
    if(c.kind==='circle'){
      const x=p.x-c.x,z=p.z-c.z,a=dx*dx+dz*dz,b=x*dx+z*dz;
      const gap=x*x+z*z-(c.radius+r)**2,disc=b*b-a*gap;
      if(disc<0 || (a===0 && gap>0)) continue;
      const offset=Math.sqrt(disc);
      const start=a?Math.max(lo,(-b-offset)/a):lo;
      const end=a?Math.min(hi,(-b+offset)/a):hi;
      if(start>=0 && start<=end) limit=Math.min(limit,start);
    }else if(c.footprint){
      // Crossing the underside of a ceiling or the top of a balcony can
      // happen without ever crossing its perimeter. Preserve courtyard holes.
      if(lo>=0 && wallDistance(c,p.x+dx*lo,p.z+dz*lo).distance<=r) limit=lo;
      limit=ringHit(c.footprint,p.x,p.z,dx,dz,lo,hi,r,limit);
      if(c.holes) for(const hole of c.holes)
        limit=ringHit(hole,p.x,p.z,dx,dz,lo,hi,r,limit);
    }else{
      const x0=c.minX-r,x1=c.maxX+r,z0=c.minZ-r,z1=c.maxZ+r;
      const start=Math.max(lo,enter(p.x,dx,x0,x1),enter(p.z,dz,z0,z1));
      if(start>=0 && start<limit && start<=Math.min(hi,-enter(p.x,-dx,x0,x1),-enter(p.z,-dz,z0,z1))) limit=start;
    }
  }
  return limit;
}

// Contract immediately, recover gradually. Never store the clipped position
// in the orbit spring or a tight doorway will change the user's zoom.
export function followDistance(previous,available,dt){
  return previous>=available ? available : previous+(available-previous)*(1-Math.exp(-6*dt));
}
