import {wallDistance} from './footprint.js';

// UC Davis building IDs. 1420 and 1421 face Blue Ridge Road.
// https://housing.ucdavis.edu/apartments/orchard-park/floor-plans/
// https://housing.ucdavis.edu/apartments/the-green/floor-plans/
export function housingProfile(id){
  const green=id>=1386 && id<=1396;
  if(!green && !(id>=1411 && id<=1424)) return null;
  const center=[1393,1422,1423].includes(id),service=id===1386 || id===1424;
  const accent=green ? (id>=1394?0xc5c82a:id>=1390?0xd55b33:0xf29232)
    : [0x82969b,0x92929e,0xa48e72][id%3];
  const levels=center||service?1:4;
  return {green,center,service,accent,levels,height:levels===4?13.64:center?5.7:4.4,
    wall:green?0xf3f1ec:0xeeeae2,roof:0xe5e6e4,trim:0xd6d5d2};
}

// Cut a ground-level entrance only on a wall that contains the complete unit.
// The uncut survey polygon remains the collider above the ceiling.
export function apartmentRoom(b,profile){
  const {center,green,service}=profile;
  if(service) return null;
  const ring=b.footprint,half=center||green?4:5.42,depth=center?6:green?6.85:7.52;
  const edges=ring.map(([x,z],i)=>{
    const [u,v]=ring[(i+1)%ring.length],len=Math.hypot(u-x,v-z);
    const nx=(v-z)/len,nz=(x-u)/len;
    const point=(s,d)=>[(x+u)/2-s*nz-d*nx,(z+v)/2+s*nx-d*nz];
    return {i,len,nx,nz,point};
  }).filter(e=>e.len>half*2+.25).toSorted((a,c)=>c.len-a.len);
  for(const edge of edges){
    const {point,i}=edge;
    const fits=[-half,-half/2,0,half/2,half].every(s=>[.32,2,4,depth].every(d=>{
      const [x,z]=point(s,d);
      return wallDistance(b,x,z).distance<-.1;
    }));
    if(!fits) continue;
    const ringCut=ring.slice(),entry=center?1.42:.9;
    ringCut.splice(i+1,0,...[[-entry,0],[-entry,.17],[-half,.17],[-half,depth],
      [half,depth],[half,.17],[entry,.17],[entry,0]].map(([s,d])=>point(s,d)));
    const obstacles=[];
    const room={...edge,half,depth,entry,ringCut,obstacles};
    // The same furniture plan drives geometry and collision, even before streaming.
    furnish(room,profile,(s,d,y,w,h,t)=>{
      if(y-h/2>2.05 || y+h/2<.32 || w<.09 || t<.09) return;
      const footprint=[[-1,-1],[-1,1],[1,1],[1,-1]].map(([a,c])=>point(s+a*w/2,d+c*t/2));
      obstacles.push({footprint,height:y+h/2});
    });
    return room;
  }
  return null;
}

const ivory=0xf6f2e9,oak=0xb48050,metal=0x464c52,steel=0xb4babc,navy=0x244557;
const teal=0x467b80,blue=0x889fac;
// Two-bedroom layouts adapted to a playable ground-floor slice.
// https://housing.ucdavis.edu/apartments/the-green/apartment-models/
// https://housing.ucdavis.edu/_images/buildings/floorplans/orchard-park/op-b1-2b1b-labeled.png
function furnish(room,profile,part){
  const {half,depth,entry}=room;
  const {green,center}=profile;
  const wall=(x,d,w,t,col=ivory)=>part(x,d,1.6,w,3.2,t,col);
  function sofa(x,d,col){
    part(x,d,.38,.88,.56,2.12,col);
    part(x+Math.sign(x)*.4,d,.81,.19,.94,2.12,col);
    for(let j=-1;j<=1;j++) part(x,d+j*.67,.67,.74,.17,.64,blue);
    for(const side of [-1,1]) part(x,d+side,.62,.93,.57,.14,col);
  }
  function table(x,d){
    part(x,d,.87,1.1,.1,.9,oak);
    part(x,d,.49,.22,.83,.25,metal);
    for(const side of [-1,1]){
      part(x,d+side*.69,.33,.54,.47,.51,ivory);
      part(x,d+side*.91,.78,.54,.54,.08,oak);
    }
  }
  if(center){
    for(const side of [-1,1]){
      sofa(3.34*side,2.2,green?teal:navy);
      table(1.79*side,3.2);
    }
    part(0,5.56,.57,6,1,.73,oak);
    part(0,5.56,1.1,6.1,.12,.85,ivory);
    part(0,depth-.14,2.03,3.1,1.35,.12,navy);
    return;
  }
  // Kitchen on the entry wall, including oven, cooktop, sink and refrigerator.
  const cabinet=green?0xb59270:0xe4e1d9;
  const span=half-entry-.18;
  for(const side of [-1,1]){
    const x=side*(entry+span/2);
    part(x,.135,1.4,span,2.76,.085,ivory);
    part(x,.53,.54,span,.93,.62,cabinet);
    part(x,.53,1.04,span+.04,.09,.69,ivory);
    for(let j=0;j<5;j++){
      const u=x+(j-2)*span/5;
      part(u,.37,2.21,span/5-.025,.85,.42,cabinet);
      part(u+.11,.6,1.97,.034,.23,.04,metal);
      part(u,.86,.85,.21,.034,.045,metal);
    }
  }
  part(-half+.57,.63,1.16,.94,2.16,.84,steel);
  part(-half+.57,1.06,1.62,.95,.038,.03,metal);
  part(-1.57,.85,.57,.88,.86,.08,metal);
  part(-1.57,.56,1.1,.88,.04,.6,metal);
  part(-1.57,.55,1.99,.91,.48,.39,steel);
  part(-1.57,.76,1.99,.7,.34,.05,metal);
  part(1.52,.52,1.1,.8,.042,.45,steel);
  part(1.52,.33,1.24,.06,.32,.07,metal);
  part(1.52,.43,1.39,.06,.06,.24,metal);
  function bed(x,dir){
    const z=depth-1.21;
    part(x,z,.37,1.19,.52,2.19,oak);
    part(x,z,.69,1.22,.22,2.15,ivory);
    part(x,z-.27,.82,1.23,.09,1.56,dir>0?teal:blue);
    part(x,z+.73,.88,.89,.16,.41,ivory);
    part(x-dir*1.55,depth-.45,.84,1.24,.12,.72,oak);
    part(x-dir*1.95,depth-.45,.45,.34,.74,.68,ivory);
    part(x-dir*1.55,depth-1.14,.39,.5,.57,.52,navy);
  }
  for(const side of [-1,1]) bed(side*(green?1:half-.85),side);
  if(green){
    wall(0,depth-1.83,.13,3.66);
    for(const side of [-1,1]){
      wall(side*1.03,3.19,2.06,.14);
      wall(side*3.69,3.19,.62,.14);
    }
    part(0,3.09,1.79,2.44,1.26,.055,navy);
    part(0,3.05,1.79,2.26,1.09,.047,0x647b87);
    part(0,2.96,.51,2.44,.74,.38,oak);
    sofa(-3.46,1.99,navy);
    part(3.66,1.99,.59,.5,1.05,1.84,cabinet);
    for(const y of [1.65,2.19]){
      part(3.8,2,y,.33,.065,1.63,oak);
      for(let k=0;k<6;k++) part(3.82,1.39+k*.13,y+.2,.23,.29+.04*(k%3),.112,[blue,navy,teal,oak][k%4]);
    }
  }else{
    // Orchard Park B1 has bedrooms on either side of a central living room.
    for(const side of [-1,1]){
      wall(side*2.08,5.73,.14,3.58);

      wall(side*3.75,2.58,3.38,.14);
      part(side*4.47,2.99,1.26,1.72,2.39,.66,oak);
    }
    sofa(1.46,5.91,teal);
    part(-1.93,5.97,1.61,.13,1.18,1.95,metal);
    table(-1.13,4.74);
    part(0,5.8,.38,.84,.56,1,oak);
    part(0,depth-.09,1.85,2.94,1.84,.06,0x9ab6c0);
    part(0,depth-.15,1.85,.09,1.84,.07,ivory);
  }
}

export function apartmentInterior(room,profile,base,beam,glass){
  const {point,nx,nz,half,depth,entry}=room;
  function part(s,d,y,w,h,t,col){
    const [x,z]=point(s,d);
    beam(x,z,nx,nz,w,h,t,base+y,0,col);
  }
  part(0,depth/2,.026,2*half,.128,depth,0xb28d6a);
  part(0,depth/2,3.19,2*half,.16,depth,ivory);
  part(0,depth,1.6,2*half,3.2,.16,ivory);
  part(0,-1.22,3.18,half*2+.27,.24,2.76,metal);
  part(0,-3.12,.036,3.7,.085,6.4,0xcbc6bd);
  for(const side of [-1,1]){
    part(side*3.84,-3.76,.09,3.72,.17,1.83,0x876b51);
    for(let j=0;j<6;j++) part(side*(2.4+j*.56),-3.76,.33,.51,.4+j%3*.13,1.23,0x74874d);
  }
  for(let i=-3;i<=3;i++) part(i*.48,depth-.22,2.92,.32,.09,.16,steel);
  part(0,2.16,3.08,1.7,.06,.48,0xffedc0);
  for(const side of [-1,1]){
    part(side*half,depth/2,1.6,.12,3.2,depth,ivory);
    const s=side*(entry+half)/2,[x,z]=point(s,0);
    glass(x,z,nx,nz,half-entry,3.09,.06,base+1.62);
    for(const offset of [entry,(entry+half)/2,half]) part(side*offset,0,1.6,.1,3.2,.15,metal);
    part(s,0,2.64,half-entry,.07,.14,metal);
    part(side*half*.82,-2.36,1.59,.13,3.13,.15,metal);
    part(side*(half-.19),-.11,1.59,.39,3.17,.24,profile.accent);
    if(!profile.center){
      const bx=profile.green?side*2:side*3.73;
      part(bx,depth-.1,2,2.25,1.52,.07,0x9ab6c0);
      part(bx,depth-.17,2,.07,1.57,.09,ivory);
      part(bx,depth-.17,1.23,2.45,.09,.21,ivory);
      part(bx,depth-1.6,3.08,.9,.07,.52,0xffedc0);
    }
  }
  furnish(room,profile,part);
}

// Follow the original stepped wall segments, including both courts of each E wing.
// Flat inset panels use the wall buffer. Only the projecting sunshades need boxes.
export function housingWall(b,profile,i,len,face,beam){
  if(len<1.76) return;
  const {levels,center,green,accent}=profile;
  const height=b.height,story=(height-.36)/levels;
  const entry=b.study?.i===i;
  const count=Math.max(1,Math.round(len/(center?2.35:3.47))),pitch=len/count;
  for(let j=0;j<count;j++){
    const s=(j+.5)*pitch-len/2;
    const atDoor=entry && Math.abs(s)<b.study.half+pitch/2;
    const stripe=(j+i+b.campusId)%4===0 || (green && len>=4.8 && len<5.4);
    const w=Math.min(pitch-.36,center?2.4:stripe?1.93:1.22);
    const pier=entry && Math.abs(s)<1.92;
    if(stripe||pier) face(s,pitch-.025,atDoor?3.17:0,height-.13,.034,pier?metal:accent);
    else if(!atDoor && !center) face(s,pitch-.02,0,green?story:story*2,.028,green?0x928e8a:0xd6cfc7);
    for(let f=atDoor?1:0;f<levels;f++){
      const y=f*story+(center?.42:.88),h=center?3.91:1.64;
      const width=pier?pitch-.2:w;
      face(s,width+.16,y-.09,y+h+.09,.064,ivory);
      face(s,width,y,y+h,.091,null);
      if(stripe||center||pier) face(s,.072,y,y+h,.115,ivory);
      else face(s,width,y+.39,y+.46,.115,ivory);
      if(f || center) beam(s,width+.21,.095,.57,y+h+.19,.24,0xc7c6be);
    }
    if(pier){
      for(let k=-2;k<=2;k++) beam(s+k*.26,.06,height-3.4,.19,(height+3.25)/2,.39,steel);
    }
  }
  if(entry) beam(-2.22,.69,height-4.15,.49,(height+3.65)/2,.58,green?0x486799:accent);
  if(len>8.6 && levels===4) beam(0,2.48,.68,1.72,height+.34,-2.65,0xc1c5c7);
}

// Site features from Esri World Imagery z17, tiles 21197–21202, 50305–50307.
export function housingGrounds(b,base,beam){
  const id=b.campusId;
  const box=(x,z,w,h,d,y,color,angle=0)=>beam(x,z,-Math.sin(angle),Math.cos(angle),w,h,d,base+y,0,color);
  const paving=0xc7c3b8;
  if([1387,1388,1390,1391,1392,1395,1396].includes(id)){
    const {minX,maxX,minZ,maxZ}=b.aabb;
    const side=[1388,1391,1395].includes(id)?-1:1;
    const x=(minX+maxX)/2+side*9;
    for(const dir of [-1,1]){
      const z=(minZ+maxZ)/2+dir*20.8;
      box(x,z,58,.08,2.34,.026,paving,.024);
      box(x,z,9,.092,12,.03,paving);
      for(const k of [-1,1]){
        box(x+side*12,z+k*5,12,.13,4,.04,0x896948);
        for(let j=0;j<6;j++) box(x+side*(7+j*2),z+k*5,1.6,.69,1.28,.41,0x77834d);
        box(x,z+k*3.65,1.5,.12,1.5,.82,steel);
        box(x,z+k*3.65,.27,.82,.27,.46,metal);
        for(const t of [-1,1]){
          box(x+t*1.26,z+k*3.65,.54,.13,1.77,.53,oak);
          box(x+t*1.26,z+k*3.65,.18,.48,1.41,.3,metal);
        }
      }
      for(let j=0;j<9;j++){
        const u=x-side*17+j;
        box(u,z+4,.09,.09,1.17,.88,metal);
        for(const dz of [3.46,4.54]) box(u,z+dz,.09,.86,.09,.46,metal);
      }
    }
  }
  function solar(x,z,len,width,angle){
    const c=Math.cos(angle),s=Math.sin(angle);
    box(x,z,len,.11,width,.013,0x686b6a,angle);
    box(x,z,len,.24,width,3.58,0x293954,angle);
    const n=Math.ceil(len/5);
    for(let i=0;i<n;i++){
      const t=len*((i+.5)/n-.5);
      box(x+t*c,z+t*s,.12,.08,width,3.73,steel,angle);
      if(i%2===0) box(x+t*c,z+t*s,.29,3.56,.32,1.83,metal,angle);
    }
  }
  if([1387,1388,1389,1390,1391,1392,1395,1396].includes(id)){
    const {minX,maxX,minZ,maxZ}=b.aabb;
    const z=id>=1395?maxZ+42:minZ-42;
    for(const dir of [-1,1]) solar((minX+maxX)/2,z+dir*7,maxX-minX+11,12,.024);
  }
  if(id===1424) for(const x of [-1565,-1549]) solar(x,-414,98,12,Math.PI/2);
  if(id===1422){
    box(-1369,-267,19,.09,15,.04,0xb8966d);
    for(const x of [-1373,-1367]){
      for(const dx of [-1,1]) for(const dz of [-1,1]) box(x+dx,-267+dz,.15,2.35,.15,1.2,teal);
      box(x,-267,2.42,.24,2.42,2.48,0xd98739);
      box(x,-267,2,.16,2,1.08,navy);
    }
  }
}

// The original street extract stops at x=-1435. These short local connections
// use the same ribbon renderer as the rest of the city.
export const housingStreets=[
  [[-2090,-510],[-1764,-502.5]], [[-1472,-497.5],[-1435,-498]],
  [[-1997,556],[-1807,561.8]], [[-1501,568.2],[-1435,569]],
  [[-1925,557],[-1923,401],[-1923,289],[-1917,210]],
  [[-1923,289],[-1850,290],[-1788,296],[-1780,390],[-1789,552]],
  [[-1844,-503],[-1847,-342],[-1850,-211]],
  [[-1518,-212],[-1435,-211]],
  [[-2545,-20],[-2328,-15],[-2088,-10],[-1990,-8],[-1972,-45],[-1911,-44]],
  [[-2546,-143],[-2326,-138],[-2085,-133],[-1990,-131]],
  [[-2546,-143],[-2549,-20],[-2554,205],[-2356,210]],
  [[-2085,-133],[-2088,-10]],
  [[-2326,-138],[-2328,-15],[-2334,210],[-2356,210]],
  [[-1990,-131],[-1993,-8]],
  [[-2549,29],[-2330,34]],
  [[-2444,32],[-2448,202]],
  [[-2331,81],[-2445,78]],
  [[-1542,-478],[-1542,-406],[-1550,-391],[-1550,-287],[-1485,-274],[-1384,-274]],
  [[-1485,-274],[-1485,-215],[-1435,-208]]
];

export const housingPaths=[
  [[-1990,-131],[-1992,-196],[-1850,-193],[-1737,-191],[-1750,-211.7]],
  [[-1750,-211.7],[-1810,-213],[-1850,-211]],
  [[-1518,-204.3],[-1435,-206]],
  [[-1737,-191],[-1738,-119],[-1736,-76],[-1729,45]],
  [[-1542,-478],[-1513,-483],[-1472,-484]],
  [[-2079,-133],[-2082,-10]],[[-2094,-133],[-2097,-10]],
  [[-2333,-138],[-2336,-15]],[[-2319,-138],[-2322,-15]],
  [[-1989,-17],[-2328,-24],[-2548,-29]],
  [[-2430,-140],[-2436,-112],[-2431,-92],[-2438,-68],[-2434,-43],[-2434,31]],
  [[-2227,-135],[-2229,-15]],[[-2188,-134],[-2191,-12]],
  [[-2549,21],[-2330,26]],[[-2340,29],[-2344,209]],
  [[-2441,79],[-2445,205]],[[-2454,79],[-2457,205]],
  [[-1543,-405],[-1443,-405],[-1372,-403],[-1372,-354],[-1379,-323],[-1384,-274],[-1384,-217]],
  [[-1464,-405],[-1456,-360],[-1459,-326],[-1484,-322],[-1484,-275]],
  [[-1378,-323],[-1479,-324],[-1549,-317]],
  [[-1461,-359],[-1372,-359],[-1280,-359]],
  [[-1446,-439],[-1368,-439],[-1372,-403]],
  [[-1369,-390],[-1290,-387]],
  [[-1485,-249],[-1280,-249]],
  [[-1350,-319],[-1350,-278],[-1384,-274]]
];

export function housingTrees(cx,cz,size){
  const trees=[];
  if(cx*size> -1250 || (cx+1)*size< -2560 || cz*size>240 || (cz+1)*size< -490) return trees;
  function plant(x,z,h){
    if(Math.floor(x/size)===cx && Math.floor(z/size)===cz) trees.push({x,z,height:h,radius:h*.29});
  }
  for(const [x,z] of [[-2030,-75],[-2145,-78],[-2270,-80],[-2386,-82],[-2483,-84],[-2408,142],[-2488,141]]){
    for(const dir of [-1,1]){
      plant(x+6,z+dir*21+6,5.7);
      plant(x-7,z+dir*21-6,5.1);
    }
  }
  for(const x of [-2080,-2096,-2335,-2320,-2439,-2224,-2185]){
    for(let j=0;j<8;j++) plant(x-j*.28,-122+j*12,4.7+j%3);
  }
  for(let j=0;j<11;j++) plant(-2441-j*.25,87+j*10,5+j%3);
  for(let j=0;j<7;j++){
    plant(-1445+j*10,-434,5+j%4);
    plant(-1445+j*10,-362,5+j%3);
    plant(-1466+j*11,-256,6+j%4);
    plant(-1363+j*10,-363,5+j%3);
  }
  for(const [x,z] of [[-1442,-396],[-1434,-390],[-1431,-374],[-1411,-367],[-1334,-280],[-1321,-285],[-1315,-304],[-1302,-296],[-1294,-280]]) plant(x,z,11);
  return trees;
}
