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
