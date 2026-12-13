import * as THREE from 'three';

// Use the same local street axes as the dining decks. The trees sit outside
// the decks between successive lighting runs. Each umbrella uses an existing
// table pedestal, keeping both aisles and the gaps between terraces clear.
export function patio(block,{box,mats:m,cyl,obstacle,geo}) {
  const crown=geo(new THREE.IcosahedronGeometry(1,0));
  const parasol=geo(new THREE.ConeGeometry(1.49,.52,8));
  const rim=geo(new THREE.CylinderGeometry(1.49,1.49,.14,8,1,true));
  const hoop=geo(new THREE.TorusGeometry(.39,.042,5,16,Math.PI));
  function place(shape,mat,x,y,z) {
    const mesh=new THREE.Mesh(shape,mat);
    mesh.position.set(x,y,z);
    mesh.castShadow=mesh.receiveShadow=true;
    block.add(mesh);
    return mesh;
  }
  for(const side of [-1,1]) {
    const x=6.6*side, curb=side*10.1;
    for(const z of [-24,-12,0,12,24]) {
      if(side>0 && z>=0) continue;
      const canvas=[m.pubGreen,m.terracotta,m.navy,m.stuccoTrim,m.hotRed][(z+24)/12];
      for(const seat of [-3,3]) {
        const center=z+seat;
        cyl(block,.043,.043,2.18,x,2.12,center,m.darkMetal);
        place(parasol,canvas,x,2.87,center);
        place(rim,canvas,x,2.55,center);
        cyl(block,.08,.08,.1,x,3.16,center,m.woodLight);
      }
      // Small vases on the central tables and flowers along the planters.
      cyl(block,.11,.11,.24,x,1.18,z,m.terracotta);
      place(crown,m.pubGreen,x,1.36,z).scale.set(.2,.19,.19);
      for(const edge of [-5,5]) for(let i=-3;i<=3;i++) {
        place(crown,i%2 ? m.gold : m.white,x+.44*i,1.28,z+edge).scale.set(.12,.09,.12);
      }

      // Vary crown height and azimuth along the block. The lowest branches
      // clear both umbrellas and the shop awnings.
      const h=5.6+.35*Math.sin(z+side);
      box(block,1.3,.09,1.3,curb,.13,z,m.concreteDark);
      cyl(block,.19,.19,h,curb,h*.5,z,m.wood);
      obstacle(curb,z,.46,.46);
      for(let i=0;i<5;i++) {
        const a=i*Math.PI*.4+z;
        const leaf=place(crown,i%3 ? m.canopyGreen : m.pubGreen,
          curb+Math.cos(a)*1.13,h+.35*Math.sin(i),z+Math.sin(a)*1.24);
        leaf.scale.set(1.54,1.28,1.7);
        leaf.rotation.y=a;
      }
      place(crown,m.canopyGreen,curb,h+1.25,z).scale.set(1.94,1.51,2.17);
    }
    // Inverted U racks at the north end outside the light poles.
    for(let i=0;i<4;i++) {
      const rx=side*(5+i*1.25), rz=-30.76;
      for(const offset of [-.39,.39]) cyl(block,.042,.042,.58,rx,.36,rz+offset,m.steel);
      place(hoop,m.steel,rx,.65,rz).rotation.y=Math.PI/2;
      obstacle(rx,rz,.25,.88);
    }
  }
}
