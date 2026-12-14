import * as T from 'three';
import {WEST_WALKS,WATERWAY} from './arboretum.js';

export function nearTrail(x,z,margin){
  for(const path of WEST_WALKS) for(let i=1;i<path.length;i++){
    const [a,b]=path[i-1],[c,d]=path[i];
    const u=c-a,v=d-b;
    const t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)));
    if((a+t*u-x)**2+(b+t*v-z)**2<margin*margin) return true;
  }
  return false;
}

// Keep the flower beds, riparian sedges and shade trees in a handful of
// instanced draws. Sample the same bank surface used by the rider.
export function plantGardens(height,shore){
  const group=new T.Group();
  group.name='Shields Oak Grove and Arboretum gardens';
  const oak=[],trunk=[],beds=[],reeds=[];
  let seed=173;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const palette=[0x506b33,0x577038,0x354f2b,0x697f3b];
  for(let i=0;i<325;i++){
    const x=-1483+rand()*410,z=1340+rand()*225;
    if(z>1600+(x+1230)*.81 || z<1361 && x< -1260 || x> -1166&&z<1440 ||
      shore(x,z)<8 || nearTrail(x,z,4.1)) continue;
    const y=height(x,z), h=4.2+rand()*4.7;
    trunk.push([x,y+h*.45,z,.55,h,.55,0x614635]);
    for(let j=0;j<3;j++){
      const a=j*2.09+i;
      oak.push([x+Math.cos(a)*2.7,y+h+rand()*2,z+Math.sin(a)*2.7,4.7,3.3,4.9,palette[i%4]]);
    }
  }
  // Mixed oaks and understory around the west pools and lodge. Keep the
  // nursery, overlook, lodge, bridge approaches and riding lanes clear.
  for(let i=0;i<1200;i++){
    const x=-1254+rand()*545,z=1100+rand()*540;
    const gap=shore(x,z);
    if(gap<2 || gap>53 || nearTrail(x,z,3.7) ||
       (x>-1100 && x<-1034 && z<1305) || (x>-830 && x<-776 && z>1148 && z<1203) ||
       (x>-910 && x<-872 && z>1292 && z<1331) || (x>-1160 && x<-1080 && z<1440) ||
       (x>-768 && x<-742 && z<1144)) continue;
    const y=height(x,z);
    if(i%3===0 || gap<6){
      for(let j=0;j<6;j++) beds.push([x+rand()*3-1.5,y+.5,z+rand()*3-1.5,1.2,.65+rand(),1.34,palette[j%4]]);
    }else{
      const h=4+rand()*6;
      trunk.push([x,y+h*.45,z,.55,h,.55,0x614635]);
      for(let j=0;j<3;j++) oak.push([x+Math.sin(j*2+i)*2,y+h+j*.66,z+Math.cos(j*2+i)*2,4,3.7,4,palette[i%4]]);
    }
  }
  // White Flower Garden, Storer Garden and the lodge's Mediterranean planting.
  for(const [cx,cz,w,d,tint] of [[-1120,1401,24,21,0xf7f3cb],[-1189,1371,37,16,0xc991dd],
    [-1051,1360,25,22,0xf7b943],[-848,1204,13,22,0xb4bed5],[-956,1203,28,32,0xd78259]]){
    for(let j=0;j<156;j++){
      const a=j*2.4,r=.46+rand()*.54,x=cx+w*r*Math.cos(a),z=cz+d*r*Math.sin(a);
      if(shore(x,z)<3||nearTrail(x,z,2.7) || (x>-1173 && x< -1153 && z>1363 && z<1383)) continue;
      const y=height(x,z);
      beds.push([x,y+.25,z,1.15,.63,1,palette[j%4]]);
      for(let k=0;k<3;k++) beds.push([x+rand()-.5,y+.84,z+rand()-.5,.22,.19,.22,tint]);
    }
  }
  for(let i=1;i<WATERWAY.length;i++){
    const [x,z]=WATERWAY[i-1],[u,v]=WATERWAY[i],len=Math.hypot(u-x,v-z);
    for(let j=0;j<len;j+=5+rand()*6){
      const side=rand()<.5?1:-1;
      for(let r=2;r<=44;r+=.8){
        const a=x+((u-x)*j-(v-z)*r*side)/len,b=z+((v-z)*j+(u-x)*r*side)/len;
        if(shore(a,b)<.45) continue;
        const y=height(a,b);
        if(y<-.12) for(let k=0;k<8;k++) reeds.push([a+rand()*1.6-.8,y+.24,b+rand()*1.6-.8,.105,.7+rand(),.11,palette[k%4]]);
        break;
      }
    }
  }
  function plant(items,geo){
    const mesh=new T.InstancedMesh(geo,new T.MeshStandardMaterial(),items.length);
    const tmp=new T.Object3D(),color=new T.Color();
    items.forEach(([x,y,z,w,h,d,hex],i)=>{
      tmp.position.set(x,y,z); tmp.scale.set(w,h,d); tmp.rotation.y=i; tmp.updateMatrix();
      mesh.setMatrixAt(i,tmp.matrix);mesh.setColorAt(i,color.setHex(hex));
    });
    mesh.computeBoundingSphere();mesh.receiveShadow=true;group.add(mesh);
  }
  plant(trunk,new T.CylinderGeometry(.58,1,1,7));
  plant(oak,new T.DodecahedronGeometry(1));
  plant(beds,new T.IcosahedronGeometry(1));
  plant(reeds,new T.ConeGeometry(1,1,4));
  return group;
}
