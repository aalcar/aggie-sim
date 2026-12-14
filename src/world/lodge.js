// Survey 588, 805 and 157. UC Davis OEM photos show the deep hip roof
// carried by a ring of timber uprights above the lawn terrace.
// https://oem.ucdavis.edu/sites/g/files/dgvnsk6051/files/styles/sf_gallery_full/public/2019-02/PCL_Exterior11.jpg
export function waterside(b,base,beam,face){
  const id=b.campusId;
  if(id===1430){nursery(base,beam);return true;}
  if(![588,157,805].includes(id)) return false;
  const lodge=id===588,gazebo=id===157;
  const {cx,cz,footprint}=b;
  const eave=base+(lodge?3.55:3.18),peak=eave+(lodge?2.93:2.38);
  beam(cx,cz,0,1,lodge?24:12,.26,lodge?21:11,base-.042,0,0xac9275);
  for(let i=0;i<footprint.length;i++){
    const [x,z]=footprint[i],[u,v]=footprint[(i+1)%footprint.length];
    const len=Math.hypot(u-x,v-z);
    if(len<.01) continue;
    const nx=(v-z)/len,nz=(x-u)/len;
    const point=(a,c)=>[cx+(a-cx)*1.15,eave,cz+(c-cz)*1.15];
    face(point(x,z),point(u,v),[cx,peak,cz],gazebo?0x7c9c82:0x794b3d);
    const panel=(t,w,h,d,y,out,col)=>beam(x+(u-x)*t,z+(v-z)*t,nx,nz,w,h,d,base+y,out,col);
    if(len<.8) continue;
    const bays=Math.ceil(len/2.65);
    panel(.5,len,.28,.37,eave-base-.14,0,0x5a3828);
    for(let j=0;j<bays;j++){
      panel(j/bays,.24,eave-base,.24,(eave-base)/2,0,0x865733);
      if(!gazebo) {
        const t=(j+.5)/bays;
        panel(t,len/bays,3.24,.23,1.59,-.12,j%3===0?0xb58556:0x425b58);
        panel(t,.1,3,.14,1.52,.035,0xf0dabc);
        panel(t,len/bays,.12,.16,2.59,.035,0xe2cba4);
      }
    }
  }
  if(lodge){
    beam(cx+4,cz-4,0,1,1.18,7.2,1.22,base+3.6,0,0xc8ac84);
    for(const x of [-9,-4,4,9]) beam(cx+x,cz+11,0,1,4,.4,.76,base+.25,0,0x956849);
  }
  return true;
}

// The teaching nursery polygon encloses open shade structures. Each bed
// gets its own footprint so the central aisle and cross paths stay open.
/** @type {number[][][]} */
export const shadeHouses=[];
for(const x of [-1083,-1075,-1067,-1058,-1050,-1042.5]){
  const north=x< -1069?1215:1233, south=x> -1051?1280:1293;
  for(const [a,b] of [[north,1250],[1256,south]]){
    const w=2.85;
    shadeHouses.push([[x-w,a],[x+w,a],[x+w,b],[x-w,b]]);
  }
}

function nursery(base,beam){
  for(const [[left,north],,[right,south]] of shadeHouses){
    const x=(left+right)/2,z=(north+south)/2,len=south-north;
    beam(x,z,0,1,5.7,.38,len,base+.2,0,0x825632);
    beam(x,z,0,1,5.9,.14,len+.3,base+3.14,0,0x495746);
    for(let i=0;i<4;i++){
      beam(x-2.13+1.42*i,z,0,1,1.25,.8,len-.5,base+.72,0,i%2?0x466534:0x678647);
    }
    for(const u of [left,right]){
      beam(u,z,0,1,.14,.16,len,base+3.24,0,0xb6b7b0);
      for(let i=0;i<=4;i++) beam(u,north+len*i/4,0,1,.13,3.15,.13,base+1.58,0,0xc3c3b9);
    }
  }
}
