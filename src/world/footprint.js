// Signed distance to the closest wall. Courtyards count as exterior space.
/** @param {{footprint:number[][],holes?:number[][][]}} building */
export function wallDistance({footprint, holes = []}, x, z) {
  let inside = false, best = Infinity, dx = 0, dz = 0;
  for (const ring of [footprint, ...holes]) {
    for (let i=0, j=ring.length-1; i<ring.length; j=i++) {
      const [a,b] = ring[j], [c,d] = ring[i];
      const u=c-a, v=d-b;
      if ((b>z)!==(d>z) && x<a+(z-b)*u/v) inside=!inside;
      const t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v || 1)));
      const px=x-a-u*t, pz=z-b-v*t, squared=px*px+pz*pz;
      if (squared<best) {
        best=squared;
        dx=px;
        dz=pz;
        if (!best) {
          // Normalized outer contours have positive signed area in XZ.
          const length=Math.hypot(u,v)||1;
          return {distance:0,nx:v/length,nz:-u/length};
        }
      }
    }
  }
  const distance=Math.sqrt(best)*(inside?-1:1);
  return {distance,nx:dx/distance,nz:dz/distance};
}

// Bounding rectangles are a broad phase only. An L-shaped hall may wrap
// around another building without either wall actually touching.
export function footprintsOverlap(a,b,margin=0) {
  if(!a.footprint || !b.footprint) return true;
  const ringsA=[a.footprint,...(a.holes||[])],ringsB=[b.footprint,...(b.holes||[])];
  for(const ring of ringsA) for(const [x,z] of ring) if(wallDistance(b,x,z).distance<=margin) return true;
  for(const ring of ringsB) for(const [x,z] of ring) if(wallDistance(a,x,z).distance<=margin) return true;
  const side=([x,z],[u,v],[a,b])=>(u-x)*(b-z)-(v-z)*(a-x);
  for(const p of ringsA) for(const q of ringsB) {
    for(let i=0;i<p.length;i++) for(let j=0;j<q.length;j++) {
      const u=p[i],v=p[(i+1)%p.length],s=q[j],t=q[(j+1)%q.length];
      if(side(u,v,s)*side(u,v,t)<0 && side(s,t,u)*side(s,t,v)<0) return true;
    }
  }
  return false;
}
