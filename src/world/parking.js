// Local offsets from the NW corner of each rotated OSM bounding box.
// The deck rectangle leaves space for the surveyed projecting stair cores.
// Counts include the roof. Gateway and Quad each have one more level below
// street grade which is hidden by the game's terrain.
const garages = new Map([
  ['Gateway Parking Structure', { yaw:.22, x:63, z:34, width:120, depth:56, decks:2, entry:50 }],
  ['Quad Parking Structure', { yaw:.22, x:51, z:27.5, width:83, depth:54, decks:4, entry:10 }],
  ['Pavilion Parking Structure', { yaw:0, x:55, z:32.5, width:103, depth:62, decks:6, entry:45 }],
]);
const concrete=0xd3d0c3, coping=0xe8e5d8, steel=0x48555a, glass=0x507881;
const blue=0x153e60, gold=0xf3b938, paint=0xfff6cd;
const cars=[0x823938,0x304561,0xd0c9b8,0x4d6459,0x909499,0xd6d7d2];

// Beam geometry joins the caller's chunk buffer. No per-vehicle meshes,
// lights or extra materials are allocated for these static models.
export function parking(b,baseY,beam) {
  const garage=garages.get(b.name);
  const segundo=b.campusId===1268 || b.name==='Segundo Electric Vehicle Garage';
  if(!garage && !segundo) return false;
  const angle=garage?.yaw??0,c=Math.cos(angle),s=Math.sin(angle);
  const x0=Math.min(...b.footprint.map(([x,z])=>c*x-s*z));
  const z0=Math.min(...b.footprint.map(([x,z])=>s*x+c*z));
  function box(x,y,z,w,h,d,color) {
    beam(c*(x0+x)+s*(z0+z),-s*(x0+x)+c*(z0+z),s,c,w,h,d,baseY+y,0,color);
  }
  if(!garage) {
    // Single-storey fleet shed. The door count and charger details are
    // estimated from the narrow, 31-metre campus footprint.
    box(7.1,-.05,15.4,2.6,.17,30.7,concrete);
    box(3,1.55,15.4,5.9,3.9,30.7,0xc7b496);
    box(3,3.56,15.4,6.4,.26,31,steel);
    for(let i=0;i<7;i++) {
      const z=2.5+4.25*i;
      box(5.96,1.42,z,.12,2.84,3.65,steel);
      for(let j=0;j<5;j++) box(6.05,.28+j*.54,z,.11,.49,3.42,j===3?glass:coping);
      box(6.11,1.27,z+1.99,.29,.58,.29,blue);
      box(6.27,1.36,z+1.99,.04,.12,.15,0x92dacf);
    }
    return true;
  }

  const {x,z,width,depth,decks,entry}=garage;
  const left=x-width/2,right=x+width/2,north=z-depth/2,south=z+depth/2;
  const quad=b.name==='Quad Parking Structure',gateway=b.name==='Gateway Parking Structure';
  const pitch=3.24,top=(decks-1)*pitch+.16;
  b.height=top+3.7;
  b.levels=decks;

  // Full-depth slabs, open spandrels and continuous columns. Leave the
  // ground-level guard rail open at the service driveway.
  for(let k=0;k<decks;k++) {
    const y=k*pitch+.16;
    box(x,y-.22,z,width,.44,depth,k===decks-1?0x918e83:0x777773);
    for(const edge of [north,south]) {
      box(x,y+.34,edge,width,1.18,.38,concrete);
      box(x,y+.94,edge,width,.09,.46,coping);
      box(x,y-.31,edge,width,.11,.34,steel);
    }
    box(right,y+.34,z,.4,1.18,depth,concrete);
    if(k) box(left,y+.34,z,.4,1.18,depth,concrete);
    else {
      box(left,y+.34,(entry-4+north)/2,.4,1.18,entry-4-north,concrete);
      box(left,y+.34,(entry+4+south)/2,.4,1.18,south-entry-4,concrete);
    }
    if(k<decks-1) {
      for(const row of [north+5,south-5]) {
        for(let j=0;j<6;j++) box(x+width*(j-2.5)/6,y+pitch-.51,row,3.6,.08,.32,paint);
      }
    }
  }
  const spans=Math.round(width/8);
  for(let i=0;i<=spans;i++) {
    const u=left+i*width/spans;
    for(const row of [north+.3,z,south-.3]) {
      if(i===0 && Math.abs(row-entry)<4) continue;
      box(u,top/2,row,.66,top+1.1,.85,coping);
    }
  }
  for(const edge of [left,right]) for(let j=1;j<6;j++) {
    const v=north+depth*j/6;
    if(edge===left && Math.abs(v-entry)<4) continue;
    box(edge,top/2,v,.76,top+1.1,.72,coping);
  }
  // Blue entrance lintel, hazard bar, ticket pedestal, and a block P.
  box(left-.26,3.31,entry,.48,1.17,8.5,blue);
  box(left-.29,2.61,entry,.18,.14,7.8,gold);
  box(left+.3,.56,entry,2.8,.45,.65,gold);
  box(left-.46,1.27,entry,.63,1.18,.5,blue);
  for(const [v,cy,w,h] of [[-.23,3.31,.12,.86],[.04,3.68,.52,.12],[.04,3.29,.52,.12],[.24,3.48,.12,.4]]) {
    box(left-.52,cy,entry+v,.05,h,w,0xffffff);
  }

  function core(u,v) {
    const h=top+3.4;
    box(u,h/2,v,6.2,h,6.5,concrete);
    box(u,h+.12,v,6.8,.24,7.1,coping);
    for(const side of [-1,1]) {
      box(u,h/2,v+side*3.28,4.95,h-.24,.19,glass);
      for(let i=-1;i<=1;i++) box(u+i*1.39,h/2,v+side*3.41,.11,h,.12,steel);
      for(let k=1;k<decks;k++) box(u,k*pitch,v+side*3.42,5.1,.22,.13,coping);
    }
  }
  if(quad) {
    // North glass screen and exposed switchback stairs facing Howard Way.
    core(right+.9,south-7);
    for(let i=0;i<spans;i++) {
      const u=left+width*(i+.5)/spans;
      box(u,top/2,north-.32,width/spans-.58,top,.14,glass);
      for(let k=1;k<decks;k++) box(u,k*pitch,north-.42,width/spans,.13,.08,coping);
    }
    for(let k=0;k<decks-1;k++) {
      for(let j=0;j<18;j++) {
        const v=22+(k%2?17-j:j)*.63;
        box(left-2.07,.25+pitch*(k+j/18),v,3.7,.25,.66,concrete);
        box(left-3.87,1.23+pitch*(k+j/18),v,.11,.16,.69,steel);
        if(j%3===0) box(left-3.87,.77+pitch*(k+j/18),v,.09,1,.09,steel);
      }
    }
    for(let k=0;k<decks;k++) box(left-2.07,k*pitch,k%2?34.6:20.1,4.2,.36,3.4,concrete);
  } else if(gateway) {
    // Gateway's metal screens carry climbing vines along the long facades.
    core(right-5,north-1);
    for(const side of [-1,1]) {
      const v=z+side*(depth/2+.53);
      for(let i=0;i<=spans;i++) {
        const u=left+i*width/spans;
        box(u,2.12,v,.14,4.62,.18,steel);
        for(let j=0;j<3;j++) {
          const h=1.6+((i*7+j*3)%9)*.27;
          box(u+(j-1)*.66,h/2,v+.14*side,.69,h,.43,[0x526839,0x6e854d,0x405d3c][j]);
        }
      }
      for(let k=0;k<4;k++) box(x,1.2+k,v,width,.1,.12,steel);
    }
  } else {
    core(left+4,south+3);
    core(right-16,south+3);
    core(right-4,north+3);
  }

  // Aisles, stall markings, low-poly parked cars and rooftop lighting.
  const stalls=Math.floor((width-22)/2.8);
  for(let row=0;row<4;row++) {
    const v=z+depth*[-.43,-.13,.13,.43][row];
    for(let i=0;i<=stalls;i++) {
      const u=x+(i-stalls/2)*2.8;
      box(u,top+.015,v,.095,.03,5,paint);
      if(i===stalls || (i*13+row*7)%17>3) continue;
      const body=cars[(i*5+row)%cars.length];
      box(u+1.4,top+.28,v,1.67,.49,3.68,0x26282a);
      box(u+1.4,top+.71,v,1.91,.63,4.4,body);
      box(u+1.4,top+1.23,v,1.69,.51,2.59,0x303f49);
      box(u+1.4,top+1.51,v,1.68,.11,2.12,body);
    }
  }
  for(const u of [left+16,x,right-16]) for(const v of [north+1,south-1]) {
    box(u,top+2.23,v,.14,4.46,.14,steel);
    box(u,top+4.46,v,1.63,.18,.49,steel);
    box(u,top+4.33,v,1.49,.1,.45,paint);
  }
  return true;
}
