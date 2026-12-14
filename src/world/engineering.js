// Roof reference points are in survey metres, estimated from Esri imagery.
// Long sides follow the campus grid. The short segments on Kemper's south
// courtyard are the actual glass drum, so use their normals independently.
const white=0xf1ede2, concrete=0xbab6aa, metal=0x69767a, dark=0x354849;
const pane=0x56838a, navy=0x143f62, wine=0x973932;
const halls={
  618:{entry:[-344,455],plants:[[-284,509,19,17],[-345,468,27,7]]},
  777:{entry:[-157,562],plants:[[-175,577,16,5],[-141,569,15,5],[-154,607,10,15]]},
  1063:{entry:[-467,555],plants:[[-504,546,16,36],[-468,535,33,9],[-431,550,12,25]]},
  1128:{entry:[-350,602],plants:[[-354,651,8,22],[-348,620,15,8]]},
};

export function engineering(b,baseY,beam) {
  const id=b.campusId, hall=halls[id];
  if(!hall) return;
  const kemper=id===1063, physics=id===777, bainer=id===618, ghausi=id===1128;
  const pts=b.footprint, h=b.height, story=(h-.45)/b.levels;
  // Project the lobby reference onto its surveyed edge, independent of ring
  // start index. The chunk loader already normalizes the outer ring winding.
  const edges=pts.map(([x,z],i)=>{
    const [u,v]=pts[(i+1)%pts.length],length=Math.hypot(u-x,v-z);
    const nx=(v-z)/(length||1),nz=(x-u)/(length||1);
    const mx=(x+u)/2,mz=(z+v)/2;
    const distance=Math.hypot(mx-hall.entry[0],mz-hall.entry[1]);
    return {i,mx,mz,nx,nz,length,distance};
  });
  const front=edges.reduce((a,c)=>a.distance<c.distance?a:c);
  for(const edge of edges) {
    const {mx,mz,nx,nz,length,distance}=edge;
    if(length<.5 || b.lobby?.edges.has(edge.i)) continue;
    if(bainer && nx>.95 && mx> -246 && length>30) continue; // East portico in B73
    const panel=(offset,y,out,w,height,d,color)=>
      beam(mx-nz*offset,mz+nx*offset,nx,nz,w,height,d,baseY+y,out,color);
    if(length>=5) {
      panel(0,h-.15,.05,length,.35,.48,white);
      for(let f=1;f<b.levels;f++) {
        panel(0,f*story,.1,length,physics ? .56 : .23,ghausi ? .85 : .48,ghausi?metal:white);
      }
      const bays=Math.max(1,Math.floor(length/(ghausi?2.4:4)));
      const inset=Math.min(1.1,length*.14);
      // Align fins with the lit window gaps generated in chunks.js.
      for(let j=1;j<bays;j++) {
        const offset=(length-2*inset)*(j/bays-.5);
        if(edge===front && Math.abs(offset)<6) continue;
        if(bainer || ghausi) {
          panel(offset,h/2,.19,offset===0 ? .22 : .15,h-.38,ghausi ? .51 : .34,ghausi?metal:white);
        } else if(physics && j%2===1) {
          panel(offset,story/2,.32,.58,story,.71,concrete);
        }
      }
    }
    if(kemper && distance<10 && length<4) {
      // Continuous curved glazing broken into dark metal-framed lights.
      panel(0,h*.46,.15,length+.06,h*.92,.17,pane);
      panel(-length/2,h*.46,.28,.13,h*.92,.18,dark);
      for(let f=1;f<=8;f++) panel(0,f*h*.102,.28,length+.07,.105,.14,dark);
      panel(0,h*.92,.26,length+.12,.43,.47,white);
    }
    if(edge!==front) continue;
    const eave=kemper?4.15:bainer?3.18:3.76;
    const width=physics?15:kemper?10:11;
    const apron=kemper?6:bainer?8:5;
    panel(0,-.03,apron/2,width+.8,.15,apron,0xd4c6af);
    for(const side of [-1,1]) {
      panel(side*(width/2+.85),.26,2.5,1,.52,4.8,concrete);
      panel(side*(width/2+.85),.68,2.5,.86,.4,4.56,0x668144);
    }
    const lip=kemper?wine:ghausi?metal:white;
    const outset=kemper ? .59 : .2;
    panel(0,eave*.5,outset,width-.5,eave,.2,dark);
    for(let j=0;j<6;j++) {
      const pitch=(width-.72)/6, offset=(j-2.5)*pitch;
      panel(offset,eave*.49,outset+.14,pitch-.11,eave-.36,.09,pane);
      if(j===2 || j===3) {
        panel(offset,2.48,outset+.23,pitch,.11,.1,metal);
        panel((j===2?-.18:.18),1.12,outset+.27,.06,.56,.14,white);
      }
    }
    panel(0,eave,1.49,width+.75,.28,3.05,lip);
    panel(0,eave-.23,2.97,width+.73,.32,.14,lip);
    if(ghausi) {
      for(let j=-6;j<=6;j++) panel(j*.87,eave+.21,1.5,.1,.16,3.3,white);
    }
    if(!kemper) {
      for(const side of [-1,1]) {
        for(const f of [.46,.27]) {
          const p=side*width*f;
          panel(p,eave/2,1.92,.43,eave,.43,white);
          // Four bevels soften the cylindrical concrete columns at Ghausi.
          if(ghausi) beam(mx-nz*p+nx*1.92,mz+nx*p+nz*1.92,
            (nx-nz)*Math.SQRT1_2,(nz+nx)*Math.SQRT1_2,.43,eave,.43,baseY+eave/2,0,white);
        }
        if(bainer) {
          panel(side*3.73,2.16,.56,2.42,1.22,.08,navy);
          for(let j=0;j<3;j++) panel(side*3.73,2.44-j*.25,.62,1.91-j*.26,.07,.05,white);
        }
      }
    }
  }

  const a=Math.sin(.22),c=Math.cos(.22);
  function roof(x,z) {
    return (u,v,y,width,height,depth,color)=>
      beam(x+c*u+a*v,z-a*u+c*v,-a,-c,width,height,depth,baseY+h+y,0,color);
  }
  // White service roofs with inset mechanical yards and screened air handlers.
  // Equipment detail and heights are approximations, not survey measurements.
  for(const [x,z,w,d] of hall.plants) {
    const put=roof(x,z);
    put(0,0,.075,w,.15,d,metal);
    for(const side of [-1,1]) {
      put(0,side*d/2,.51,w+.3,1.02,.29,white);
      put(side*w/2,0,.51,.29,1.02,d,white);
    }
    const along=w>d,n=Math.max(1,Math.floor(Math.max(w,d)/6));
    for(let i=0;i<n;i++) {
      const offset=((i+.5)/n-.5)*Math.max(w,d);
      const u=along?offset:0,v=along?0:offset;
      put(u,v,.94,3.65,1.61,2.65,concrete);
      put(u,v,1.79,3.8,.16,2.77,white);
      for(const side of [-1,1]) put(u+side*.86,v,1.91,1.33,.1,1.63,dark);
    }
  }
  if(physics) {
    const put=roof(-159,566);
    for(let i=-10;i<=10;i++) put(i*2.31,0,.34,2.21,.32,4.2,0x364f64);
  }
  if(ghausi) {
    const put=roof(-350,673);
    put(0,0,.38,7,.76,7,white);
    put(0,0,.83,6.3,.17,6.3,pane);
    for(const i of [-1,1]) {
      put(i,0,.97,.13,.15,6.3,metal);
      put(0,i,.97,6.3,.15,.13,metal);
    }
  }
}
