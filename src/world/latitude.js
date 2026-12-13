import {ShapeUtils,Vector2} from 'three';

const roof=x=>x<=-10?8.1:x<=0?8.1+(x+10)*.276:10.86-x*.135;
function cut(poly,limit,sign) {
  const out=[];
  for(let i=0;i<poly.length;i++) {
    const [x,z]=poly[i], [u,v]=poly[(i+1)%poly.length];
    if ((x-limit)*sign>=0) out.push(poly[i]);
    if ((x-limit)*(u-limit)<0) out.push([limit,z+(v-z)*(limit-x)/(u-x)]);
  }
  return out;
}

// UC Davis AllBuildings 1379. The east wall sets the axes for the dining
// room, terrace and folded roof. Heights and furnishings are estimates.
// https://dcm.ucdavis.edu/projects/latitude
// https://educationsnapshots.com/projects/12884/university-of-california-davis-latitude-dining-commons/
// https://www.ucdavis.edu/news/latitude-turns-five
export function latitude(b,baseY,beam,face) {
  if (b.campusId!==1379) return false;
  b.height=11.18;
  b.levels=2;
  const ring=b.footprint;
  const steel=0x37444b, silver=0xd8dad6, wood=0xb77540, pine=0xefbc80;
  const glass=0x557581, plaster=0xf0e9dd, orange=0xda571f;
  const edges=ring.map(([x,z],i)=>{
    const [u,v]=ring[(i+1)%ring.length], length=Math.hypot(u-x,v-z);
    return {x,z,u,v,length,nx:(v-z)/length,nz:(x-u)/length};
  });
  const east=edges.reduce((a,e)=>e.length>a.length?e:a);
  const {nx,nz}=east;
  const point=(x,y,z)=>[east.x+nx*x-nz*z,baseY+y,east.z+nz*x+nx*z];
  function box(x,y,z,w,h,d,color) {
    const [u,v,r]=point(x,y,z);
    beam(u,r,nx,nz,d,h,w,v,0,color);
  }
  function quad(a,c,d,e,color) {
    face(a,c,d,color);
    face(a,d,e,color);
  }

  // Two concrete levels. The setback leaves a double-height dining room
  // along the east windows, with an open gallery facing the tables.
  const triangles=ShapeUtils.triangulateShape(ring.map(([x,z])=>new Vector2(x,z)),[]);
  const floor=ring.map(([x,z])=>[x,baseY+.045,z]);
  for (const [a,c,d] of triangles) face(floor[a],floor[d],floor[c],0xbfb9ac);
  box(-21,4.22,25,20,.32,48,0xc4b6a3);
  box(-10.94,4.39,25,.23,.45,48,wood);
  for (const y of [4.83,5.46]) box(-10.94,y,25,.08,.08,48,steel);
  for (let z=1;z<=49;z+=3) box(-10.94,4.93,z,.09,1.1,.09,steel);

  // The pitched timber canopy folds into the flat western service wing.
  // Split the survey triangles at each crease before raising their corners.
  // The roof ridge runs due north, even though the glazed frontage
  // follows the diagonal footpath. Esri World Imagery 18/100617/42411.
  const plan=ring.map(([x,z])=>[x+590,z-394]);
  const roofPoint=(x,z,h)=>[x-590,baseY+roof(x)+h,z+394];
  for(const indices of triangles) {
    const poly=indices.map(i=>plan[i]);
    for(const [lo,hi] of [[-60,-10],[-10,0],[0,15]]) {
      const part=cut(cut(poly,lo,1),hi,-1);
      for(const offset of [0,.28]) {
        const p=part.map(([x,z])=>roofPoint(x,z,offset));
        for(let i=2;i<p.length;i++) face(p[0],p[i],p[i-1],offset?silver:pine);
      }
    }
  }
  // Cantilevers over the east terrace and south garden. The narrow raised
  // seams run down the fall of the metal roof to the outer fascia.
  function canopy(a,c,start,end) {
    const p=roofPoint;
    for(const h of [-.04,.32]) {
      quad(p(a,start,h),p(a,end,h),p(c,end,h),p(c,start,h),h>0?silver:pine);
    }
    for(const z of [start,end]) {
      quad(p(a,z,-.04),p(a,z,.32),p(c,z,.32),p(c,z,-.04),silver);
    }
    for(let z=start+.45;z<end;z+=1.45) {
      quad(p(a,z,.32),p(a,z+.045,.32),p(c,z+.045,.32),p(c,z,.32),0x929fa3);
    }
    for(let z=start+.5;z<end;z+=5.8) {
      for(const v of [z,z+.22]) {
        quad(p(a,v,-.04),p(a,v,-.46),p(c,v,-.46),p(c,v,-.04),wood);
      }
      quad(p(a,z,-.46),p(c,z,-.46),p(c,z+.22,-.46),p(a,z+.22,-.46),pine);
    }
  }
  canopy(-10,0,-15,60);
  canopy(0,3,-15,60);
  // The eave broadens toward the southern entrance.
  const p0=roofPoint(3,-7,.32), p1=roofPoint(14,56,.32);
  const q0=roofPoint(3,-7,-.04), q1=roofPoint(14,56,-.04);
  face(p0,p1,roofPoint(3,60,.32),silver);
  face(q0,q1,roofPoint(3,60,-.04),pine);
  quad(p0,p1,q1,q0,silver);
  quad(p1,roofPoint(3,60,.32),roofPoint(3,60,-.04),q1,silver);
  for(let z=-6;z<56;z+=1.45) {
    const x=3+11*(z+7)/63;
    quad(roofPoint(3,z,.32),roofPoint(3,z+.045,.32),
      roofPoint(x,z+.045,.32),roofPoint(x,z,.32),0x929fa3);
  }
  beam(-600,416.5,1,0,75,.4,.12,baseY+8.24,0,silver);
  beam(-587,383,1,0,8,.4,.12,baseY+roof(3)+.14,0,silver);
  for(const x of [-33,-28]) {
    box(x,8.91,34,3.6,1,8,0x899497);
    for(const z of [31.5,34,36.5]) box(x,9.45,z,2.25,.1,1.65,steel);
  }

  for(const {x,z,u,v,length,nx:ax,nz:az} of edges) {
    const a=x+590,c=u+590;
    const side=(t,w,h,y,depth,out,color)=>beam(x+(u-x)*t,z+(v-z)*t,ax,az,w,h,depth,baseY+y,out,color);
    const edgePoint=(t,h)=>[x+(u-x)*t,baseY+h,z+(v-z)*t];
    const glazed=(ax>.85 && length>15) || (az>.85 && length>18);
    const bands=[0,1];
    for (const crease of [-10,0]) if ((a-crease)*(c-crease)<0) bands.push((crease-a)/(c-a));
    bands.sort((s,t)=>s-t);
    const height=t=>roof(a+(c-a)*t);
    for(let i=1;i<bands.length;i++) {
      const s=bands[i-1],t=bands[i];
      const panel=(low,high,color)=>quad(edgePoint(s,low(s)),edgePoint(t,low(t)),
        edgePoint(t,high(t)),edgePoint(s,high(s)),color);
      panel(height,t0=>height(t0)+.28,silver);
      if(glazed) panel(t0=>height(t0)-.58,height,glass);
      else panel(()=>-.16,height,ax>.8 || az>.8 ? orange:plaster);
    }
    if (!glazed) {
      if(length>6) {
        side(.5,length,.45,.22,.14,.02,0xa6a5a1);
        side(.5,length,.95,6.7,.12,.06,glass);
        const bays=Math.ceil(length/2.7);
        for(let i=0;i<bays;i++) side(i/bays,.07,7.95,3.98,.15,.09,silver);
      }
      continue;
    }
    // Open panes expose the interior through the mullions. Opaque spandrels
    // mark each floor without adding a transparent pass to the city renderer.
    side(.5,length,.46,.23,.18,0,glass);
    side(.5,length,.53,4.23,.15,0,glass);
    for(const h of [1,3.12,4.54,6.9]) side(.5,length,.09,h,.16,.05,steel);
    const bays=Math.ceil(length/1.85);
    for(let i=0;i<=bays;i++) {
      const t=i/bays,h=height(t),post=i%4===0;
      side(t,post?.24:.075,h,h/2,post?.32:.13,.02,post?silver:steel);
    }
  }

  // Four food platforms with a dark menu board, service counter and pass.
  box(-19.7,2.02,23,1,4,43,plaster);
  for (let k=0;k<4;k++) {
    const z=7+10*k;
    box(-17.9,1.86,z,.45,3.68,8.6,[orange,0x507568,0x9b4736,0x284962][k]);
    box(-15.3,.55,z,1.2,1.04,8.25,wood);
    box(-15.3,1.11,z,1.45,.1,8.55,plaster);
    for(const shift of [-2,0,2]) {
      box(-15.35,3.12,z+shift,.16,1.03,1.83,steel);
      for(const h of [3.04,3.31]) box(-15.25,h,z+shift,.04,.055,1.35,plaster);
    }
  }
  function table(x,y,z) {
    box(x,y+.74,z,1.07,.09,2.1,pine);
    box(x,y+.36,z,.17,.72,1.2,steel);
    for(const s of [-1,1]) {
      box(x+s*.85,y+.44,z,.5,.11,2,wood);
      for(const d of [-.7,.7]) box(x+s*.85,y+.2,z+d,.13,.4,.13,steel);
    }
  }
  for(let z=4;z<48;z+=4.7) {
    table(z>40?-11:-6,.05,z);
    table(-14,4.38,z);
    table(-21,4.38,z);
    if(z<40) {
      const top=roof(point(-6,0,z)[0]+590);
      box(-6,(top+4.35)/2,z,.05,top-4.35,.05,steel);
      box(-6,4.35,z,.45,.27,1.3,0xffe2a1);
    }
  }

  // East balcony with a slim metal balustrade and projecting dining seats.
  box(1.58,4.15,17,3.3,.25,29,silver);
  for(const y of [4.68,5.02,5.35]) box(3.17,y,17,.06,.06,29,steel);
  for(let i=0;i<=16;i++) box(3.17,4.8,2.5+i*29/16,.065,1.1,.065,steel);
  for(const z of [2.5,31.5]) {
    box(1.58,5.35,z,3.2,.07,.07,steel);
    box(1.58,4.78,z,3.2,.07,.07,steel);
  }
  for(let z=5;z<31;z+=4.5) table(1.53,4.28,z);

  // Raised lettering faces east. Coordinates increase toward the viewer's left.
  box(.14,5.73,35.3,.4,6.85,7.6,orange);
  box(1.4,3.03,35.3,3.1,.2,7.7,steel);
  for (const z of [34.46,36.14]) {
    box(.39,1.44,z,.15,2.86,1.57,glass);
    box(.5,1.28,z,.1,.79,.07,silver);
  }
  const glyphs=[
    ['100','100','100','100','111'],['010','101','111','101','101'],
    ['111','010','010','010','010'],['111','010','010','010','111'],
    ['111','010','010','010','010'],['101','101','101','101','111'],
    ['110','101','101','101','110'],['111','100','110','100','111'],
    ['111','101','111'],
  ];
  glyphs.forEach((glyph,i)=>glyph.forEach((row,j)=>{
    const pitch=i===8?.095:.18;
    for(let k=0;k<row.length;k++) if(row[k]==='1') {
      box(.41,6.78-j*pitch,38.4-i*.74-k*pitch,.13,pitch,pitch,plaster);
    }
  }));
  return true;
}
