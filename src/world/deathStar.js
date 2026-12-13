import { Color, ShapeUtils, Vector2 } from 'three';

// UC Davis AllBuildings 1079–1082. B03 holds the image references and
// interactive roof deck. Panel sizes, bridges and rakes are approximations.
// Both banks slope along their own axes. Keep the west portal roof level.
function roof(id,x,z) {
  if (id===1079) return 19.51-.097*(x-70)-.056*(z+136);
  if (id===1082) return 19.51-.114*(x-124)+.026*(z+154);
  return 19.51;
}

const concrete=0xb7afa2, coping=0xe4e0d7, metal=0xa3abb1, recess=0x263237;
const panels=[0xd6d9db,0xc7ccd0,0xd1d5d8,0xdfe0df,0xcdd2d6];

export function appendDeathStar(b,main,windows,silhouette,beam) {
  const id=b.campusId, ring=b.footprint;
  const shell=id===1079 || id===1082;
  const roofPoints=ring.map(([x,z])=>new Vector2(x,z));
  const triangles=ShapeUtils.triangulateShape(roofPoints,[]);
  for (const buf of [main,silhouette]) {
    if (!buf) continue;
    const base=buf.pos.length/3;
    const tone=new Color(0xc4c2bc);
    for (const [x,z] of ring) {
      buf.pos.push(x,roof(id,x,z),z);
      buf.norm.push(0,1,0);
      buf.col.push(tone.r,tone.g,tone.b);
    }
    // Earcut yields positive signed area in XZ, reverse for +Y.
    for (const [a,c,d] of triangles) buf.idx.push(base+a,base+d,base+c);
  }

  ring.forEach(([x,z],i)=>{
    const [u,v]=ring[(i+1)%ring.length];
    const length=Math.hypot(u-x,v-z);
    if (length<.01) return;
    const nx=(v-z)/length,nz=(x-u)/length;
    const top=t=>roof(id,x-nz*t,z+nx*t);
    // Face coordinates are metres along the surveyed edge and above grade.
    function face(buf,a,c,low,hi,out,tint) {
      const base=buf.pos.length/3, rgb=new Color(tint);
      for (const s of [a,c]) {
        for (const y of [low,hi]) {
          buf.pos.push(x-nz*s+nx*out,Math.min(y,top(s)),z+nx*s+nz*out);
          buf.norm.push(nx,0,nz);
          buf.col.push(rgb.r,rgb.g,rgb.b);
          if (buf.uv) buf.uv.push(.5,.5);
        }
      }
      buf.idx.push(base,base+1,base+2,base+2,base+1,base+3);
    }
    if (silhouette) face(silhouette,0,length,-3.6,24,0,concrete);
    const aluminum=shell && length>12;
    face(main,0,length,-3.6,24,0,aluminum?metal:concrete);
    if (id===1080) return;
    // Flush shingle seams and subtle shifts in the silver panel finish.
    const pitch=aluminum?1.62:3.24;
    const count=Math.ceil(length/(aluminum?3.6:5.6));
    for (let row=0;row*pitch<Math.max(top(0),top(length));row++) {
      for (let j=0;j<count;j++) {
        const a=length*j/count,c=length*(j+1)/count;
        if (row*pitch>=Math.max(top(a),top(c))) continue;
        face(main,a+.017,c-.017,row*pitch+.02,(row+1)*pitch,.027,
          aluminum ? panels[(j*7+row*3+j*row+i)%5] : (j+row)%2 ? 0xc5bfb5 : 0xcac4ba);
      }
    }
    if (length<3.3) return;
    const bays=Math.max(1,Math.floor(length/3.5));
    const span=length/bays;
    for (let f=-1;f<6;f++) {
      const sill=f*3.24+1.04;
      for (let j=0;j<bays;j++) {
        const mid=(j+.5)*span;
        if (sill+1.75>top(mid)) continue;
        const door=(f===-1 || f===0) && j===Math.floor(bays/2) && length>8;
        // Long black loggias punctuate the rows of small square openings.
        const gallery=length>20 && f>=1 && j>=bays*.28 && j<=bays*.66;
        const slit=length>20 && f===3 && j<2;
        const half=door?1.36:gallery?span/2:slit?.22:aluminum?.52:.78;
        const low=door?sill-1.04:gallery?sill-.51:sill;
        const high=sill+(door||slit?1.55:1.04);
        face(main,mid-half,mid+half,low,high,.078,recess);
        face(windows,mid-half+.12,mid+half-.12,low+.11,high-.12,.116,0xe6e4cf);
        if (door || gallery || !aluminum) face(main,mid-.047,mid+.047,low,high,.14,metal);
        if (gallery) {
          beam(x-nz*mid,z+nx*mid,nx,nz,span,.23,1.04,low,.49,coping);
          beam(x-nz*mid,z+nx*mid,nx,nz,span,.38,.12,low+.3,.96,concrete);
        }
      }
    }
  });
  if (id===1080) stairTower(beam);
  if (id===1079) {
    // The north flight follows the same 11 m descent as courtDepth.
    // Keep the side lane clear for bikes. The terrain provides continuous
    // wheel contact slightly below the visual nosing on each tread.
    for(let i=2;i<19;i++){
      const v=-16+(i+.5)*.5;
      const x=127-.844*11.8-.536*v,z=-135-.536*11.8+.844*v;
      const y=-i*.15;
      beam(x,z,.844,.536,.51,.23,2.65,y-.105,0,concrete);
      for(const side of [-1,1]){
        beam(x,z,.844,.536,.54,.12,.09,y+.95,side*1.26,metal);
        if(i%2===0) beam(x,z,.844,.536,.075,1,.075,y+.46,side*1.26,metal);
      }
    }
    // Staggered concrete passages above the sunken court. Leave the entire
    // lower level open between the northwest and southeast approaches.
    bridge(beam,110,-138,125,-142,6.48,false);
    bridge(beam,127,-127,143,-135,9.72,false);
    bridge(beam,144,-106,152,-121,6.48,false);
    bridge(beam,160,-108,171,-111,3.24,false);
  }
}

function bridge(beam,x,z,u,v,y,open) {
  const len=Math.hypot(u-x,v-z),nx=(v-z)/len,nz=(x-u)/len;
  const mx=(u+x)/2,mz=(v+z)/2;
  beam(mx,mz,nx,nz,len,.28,2.55,y-.14,0,open?metal:concrete);
  for (const side of [-1,1]) {
    if (!open) {
      beam(mx,mz,nx,nz,len,1.15,.19,y+.55,side*1.18,coping);
      continue;
    }
    for (let k=1;k<=5;k++) beam(mx,mz,nx,nz,len,.055,.06,y+.21*k,side*1.18,metal);
    const posts=Math.ceil(len/1.55);
    for (let k=0;k<=posts;k++) {
      const t=len*(k/posts-.5);
      beam(mx-nz*t,mz+nx*t,nx,nz,.065,1.1,.065,y+.53,side*1.18,metal);
    }
  }
}

// Cast concrete spine with exposed steel switchbacks and a glazed cap.
// The two banks of treads meet on projecting half landings.
function stairTower(beam) {
  const cx=90.38,cz=-106.06;
  for (let f=1;f<=5;f++) {
    const y=f*3.24;
    bridge(beam,cx,cz,cx+2.65,cz+8.5,y,true);
    bridge(beam,cx,cz,cx-2.16,cz-6.94,y,true);
    for (const side of [-1,1]) {
      const x=cx+side*2.42;
      beam(x,cz,1,0,7,.2,1.75,y-.12,0,metal);
      for (let i=0;i<18;i++) {
        const z=cz+side*(i-8.5)*.31, h=y-3.24+(i+1)*.18;
        beam(x,z,1,0,.35,.16,1.72,h-.08,0,metal);
        if (i%2===0) beam(x,z,1,0,.06,1,.06,h+.5,side*.8,metal);
        beam(x,z,1,0,.42,.08,.08,h+1,side*.8,metal);
      }
    }
    for (const side of [-1,1]) beam(cx,cz,0,1,6.55,.22,1.52,y-.11,side*3.1,coping);
  }
  beam(cx,cz,0,1,3.65,2.95,4.42,17.79,0,0x527483);
  beam(cx,cz,0,1,4.42,.27,5.3,19.38,0,coping);
}
