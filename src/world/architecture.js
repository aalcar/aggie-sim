import * as THREE from 'three';

function mount(parent,geo,x,y,z,mat) {
  const mesh=new THREE.Mesh(geo,mat);
  mesh.castShadow=mesh.receiveShadow=true;
  mesh.position.set(x,y,z);
  parent.add(mesh);
}

// Front faces +Z in depot coordinates. The higher gable is over the north wing.
export function station(group,{box,mats:m,geometry,material,collide}) {
  const plaster=material(new THREE.MeshStandardMaterial({color:0xe1ae8c}));
  const tile=material(new THREE.MeshStandardMaterial({color:0x895641}));
  const wood=m.wood;
  // Recess the north entrance below the second storey to leave the contract
  // landmark point accessible in the open arcade.
  box(group,22,4.2,9,1.5,2.1,0,plaster);
  collide(1.5,0,22,9,9.2,'AMTRAK_DEPOT_STATION');
  box(group,25,3,9,0,5.7,0,plaster);
  box(group,43,.13,23,0,-.03,2.9,m.stuccoTrim);
  const shrub=geometry(new THREE.IcosahedronGeometry(.58,0));
  const frond=geometry(new THREE.ConeGeometry(.5,3.8,5));
  for (const side of [-1,1]) {
    const x=side*9;
    box(group,10,.5,1.4,x,.26,10.6,plaster);
    collide(x,10.6,10,1.4,.95);
    for (let i=-5;i<=5;i++) {
      mount(group,shrub,x+i*.85,.8+.08*Math.cos(i),10.6,m.canopyGreen);
    }
    const trunk=side*18;
    box(group,.45,10,.45,trunk,5,7,wood);
    collide(trunk,7,.45,.45,10);
    for(let i=0;i<14;i++) {
      const a=i*2.4, pitch=1.12+.74*(i%2);
      const dir=new THREE.Vector3(Math.sin(a)*Math.sin(pitch),Math.cos(pitch),Math.cos(a)*Math.sin(pitch));
      const leaf=new THREE.Mesh(frond,m.canopyGreen);
      leaf.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir);
      leaf.position.set(trunk,10,7).addScaledVector(dir,1.65);
      group.add(leaf);
    }
  }
  function extrusion(shape,depth) {
    return geometry(new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:12}));
  }
  // Full semicircular openings in the four stucco gallery walls.
  function arcade(count,width,offset,angle) {
    const side=new THREE.Group();
    side.rotation.y=angle;
    side.position.set(Math.sin(angle)*offset,0,Math.cos(angle)*offset);
    group.add(side);
    const span=width/count, r=span*.38;
    const profile=new THREE.Shape();
    profile.moveTo(-span/2,0);
    profile.lineTo(-r,0);
    profile.lineTo(-r,1.92);
    profile.absarc(0,1.92,r,Math.PI,0,true);
    profile.lineTo(r,0);
    profile.lineTo(span/2,0);
    profile.lineTo(span/2,4.9);
    profile.lineTo(-span/2,4.9);
    const arch=extrusion(profile,.52);
    const cosA=Math.cos(angle), sinA=Math.sin(angle), horiz=Math.abs(cosA)>.5;
    const addPierCollider=(localX,pierW)=>{
      collide(
        side.position.x+cosA*localX,
        side.position.z-sinA*localX,
        horiz ? pierW : .52,
        horiz ? .52 : pierW,
        4.9,
      );
    };
    const endLegW=span*.5-r;
    addPierCollider(-width*.5+endLegW*.5,endLegW);
    addPierCollider(width*.5-endLegW*.5,endLegW);
    for(let i=0;i<count;i++) {
      const x=(i-(count-1)/2)*span;
      mount(side,arch,x,0,-.26,plaster);
      box(side,span,.16,.64,x,4.91,0,m.stuccoTrim);
      if(i) {
        const pier=x-span/2;
        box(side,.64,.38,.6,pier,5.14,0,plaster);
        box(side,.27,.29,.11,pier,4.2,.3,wood);
        addPierCollider(pier,span-2*r);
      }
    }
    box(side,width,.22,3,0,4.27,-1.45,plaster);
  }
  for(const a of [0,Math.PI]) arcade(8,30,7.4,a);
  for(const a of [Math.PI/2,-Math.PI/2]) arcade(4,14.8,14.74,a);
  const crown=new THREE.Shape();
  crown.moveTo(-4,0); crown.lineTo(-4,2);
  crown.bezierCurveTo(-2.9,2,-2.9,3.75,0,3.75);
  crown.bezierCurveTo(2.9,3.75,2.9,2,4,2);
  crown.lineTo(4,0);
  const gable=extrusion(crown,.42);
  for (const s of [-1,1]) {
    const side=new THREE.Group();
    side.rotation.y=s===1?0:Math.PI;
    group.add(side);
    box(side,26,.32,5.78,0,7.94,2.7,tile).rotation.x=.33;
    for(let i=-39;i<=39;i++) {
      box(side,.074,.058,5.76,i*.33,8.12,2.7,m.terracotta).rotation.x=.33;
    }
    box(side,26,.3,.25,0,6.98,5.4,wood);
    for(let i=-6;i<=6;i++) {
      box(side,.19,1.38,.23,i*2,6.43,4.96,wood).rotation.x=.64;
      if(i*s>=-4) box(side,1.26,1.85,.16,i*2,2.07,4.52,i===0?wood:m.darkMetal);
    }
    // The street-facing Mission parapet sits over the second and third arches.
    const wing=-7.5*s;
    box(side,8,2.7,2.96,wing,6.2,5.89,plaster);
    mount(side,gable,wing,6.65,7.02,plaster);
    mount(side,gable,wing,6.57,7.08,m.stuccoTrim);
    mount(side,gable,wing,6.45,7.15,plaster);
    for(const dx of [-2.1,2.1]) {
      box(side,1.22,.87,.12,wing+dx,6.04,7.39,m.darkMetal);
      box(side,1.58,.15,.37,wing+dx,5.54,7.44,m.stuccoTrim);
    }
    const end=new THREE.Group();
    end.rotation.y=s*Math.PI/2;
    group.add(end);
    mount(end,gable,0,6,12.45,plaster);
    box(end,1.2,2.4,1,1.8,8.75,11.7,plaster);
    box(end,1.4,.22,1.2,1.8,10,11.7,m.stuccoTrim);
  }
}

// Open south entry, central lounge and southwest Coffee House.
export function union(group,{box,cyl,mats:m,collide,sign}) {
  const solid=(x,z,w,d,h,mat,colH=h)=>{
    box(group,w,h,d,x,h/2,z,mat);
    collide(x,z,w,d,colH);
  };
  box(group,34,.1,16,0,.025,0,m.stuccoTrim);
  box(group,37,.1,12,0,-.02,14,m.concrete);
  for(const x of [-15,-11,-7,7,11,15]) {
    solid(x,13,.22,.22,5.15,m.stuccoTrim);
    box(group,.24,.3,6,x,5.15,11,m.stuccoTrim);
  }
  for(const x of [-10,10]) {
    box(group,14,.16,6,x,5.31,11,m.stuccoTrim);
    box(group,14,.25,.22,x,4.95,13,m.stuccoTrim);
  }
  solid(0,-7.88,34,.24,6,m.stucco,10.4);
  for(const s of [-1,1]) {
    solid(16.88*s,0,.24,16,6,m.stucco,10.4);
    solid(10*s,7.87,14,.26,5.7,m.darkMetal,10.4);
    for(let i=0;i<5;i++) {
      box(group,2.52,4.95,.34,s*(4.42+i*2.8),2.85,7.87,m.windowWarm);
    }
    solid(3*s,8.6,.38,.38,5.8,m.steel);
    for(let i=0;i<3;i++) {
      const z=i*4.2-4;
      cyl(group,.26,.26,1.1,s*3.2,5.04,z,m.windowWarm);
      cyl(group,.035,.035,.78,s*3.2,5.96,z,m.steel);
    }
  }
  box(group,34,4,16,0,8,0,m.stucco);
  box(group,35,.45,16.8,0,10.15,0,m.navy);
  box(group,34,.15,16,0,5.91,0,m.woodLight);
  box(group,25,.26,3,0,5.63,9,m.steel);
  for(let x=-15;x<=15;x+=3) {
    box(group,.18,.28,16,x,5.79,0,m.darkMetal);
    box(group,2.53,2.45,.16,x,8,8,m.darkMetal);
  }
  solid(-5,-2.1,.25,11.4,5.7,m.stucco);
  solid(-11,-5.4,9.8,1.35,1.08,m.wood);
  box(group,10,.12,1.55,-11,1.13,-5.4,m.stuccoTrim);
  for(const x of [-14,-11,-8]) {
    box(group,.9,.64,.66,x,1.51,-5.54,m.steel);
    box(group,.32,.24,.15,x,1.65,-5.16,m.darkMetal);
    cyl(group,.11,.08,.26,x,1.31,-4.91,m.stuccoTrim);
  }
  sign(group,'ASUCD  •  COHO',-11,3.5,-7.68,8);
  sign(group,'MEMORIAL UNION',0,4.5,-7.68,8);
  for(const x of [-13.9,-8.4]) for(const z of [-1,4]) {
    cyl(group,.94,.94,.11,x,.88,z,m.woodLight);
    cyl(group,.14,.14,.78,x,.46,z,m.steel);
    for(const dx of [-1.24,1.24]) {
      box(group,.57,.46,.59,x+dx,.3,z,m.navy);
      box(group,.09,.51,.59,x+dx*1.18,.77,z,m.gold);
    }
    collide(x,z,3.05,1.88,.95);
  }
  for(const x of [-14,-11,-8]) {
    box(group,2.65,.92,.1,x,2.18,-7.67,m.darkMetal);
    for(let i=0;i<4;i++) box(group,1.9-.14*i,.045,.08,x,2.46-.17*i,-7.57,m.stuccoTrim);
  }
  for(const z of [-4,3]) {
    box(group,9,.03,4.4,10,.096,z+.82,m.concrete);
    solid(10,z,6,1.45,.58,m.navy);
    for(const x of [8,10,12]) {
      box(group,1.92,.15,1.13,x,.61,z+.16,m.navy);
      box(group,.54,.54,.22,x,.92,z-.24,m.gold).rotation.z=.13;
    }
    box(group,6,.55,.32,10,.82,z-.57,m.navy);
    solid(10,z+1.8,3,.95,.47,m.woodLight);
  }
  solid(0,-6,4,1.1,1,m.wood);
  sign(group,'INFORMATION',0,1.8,-6,3);
}

// Combine repeated beams, seats and piers without sharing transforms across locations.
export function batchArchitecture(group, disposables) {
  const sets = new Map();
  group.updateMatrixWorld(true);
  const inverse = group.matrixWorld.clone().invert();
  group.traverse((mesh) => {
    if (!mesh.isMesh || mesh.isInstancedMesh || mesh.userData?.dynamic) return;
    const key = mesh.geometry.uuid + mesh.material.uuid;
    if (!sets.has(key)) sets.set(key, []);
    sets.get(key).push(mesh);
  });
  const localMat = new THREE.Matrix4();
  for (const parts of sets.values()) {
    if (parts.length === 1) {
      if (!parts[0].userData?.dynamic) {
        parts[0].updateMatrix();
        parts[0].matrixAutoUpdate = false;
      }
      continue;
    }
    if (parts.length < 2) continue;
    const mat = parts[0].material;
    const batch = new THREE.InstancedMesh(parts[0].geometry, mat, parts.length);
    let maxLocalY = -Infinity;
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      localMat.multiplyMatrices(inverse, part.matrixWorld);
      const topY = localMat.elements[13] + (part.scale?.y || 1) * 0.5;
      if (topY > maxLocalY) maxLocalY = topY;
      batch.setMatrixAt(i, localMat);
      part.removeFromParent();
    }
    batch.castShadow =
      !mat?.transparent && !((mat?.emissiveIntensity ?? 0) > 0.35) && maxLocalY > 0.24;
    batch.receiveShadow = true;
    batch.instanceMatrix.needsUpdate = true;
    batch.computeBoundingBox();
    batch.computeBoundingSphere();
    batch.updateMatrix();
    batch.matrixAutoUpdate = false;
    group.add(batch);
    (disposables.instances ??= []).push(batch);
  }
}
