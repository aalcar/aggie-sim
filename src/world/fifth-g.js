import * as THREE from 'three';
import { batchArchitecture } from './architecture.js';

// Local +X runs east along Fifth. The two corner buildings and planting beds
// are set back from the public walk and the transit boarding area.
export function fifthG(root,{box,cyl,mats:m,geo,collide,disposables,ground,sign}) {
  const block=new THREE.Group();
  block.name='Fifth and G • South corners';
  block.position.set(826.8,ground(826.8,-621),-621);
  block.rotation.y=.22;
  root.add(block);
  const paint=(color)=>{
    const mat=new THREE.MeshStandardMaterial({color,roughness:.74});
    disposables.materials.push(mat);
    return mat;
  };
  const cream=paint(0xe6d4ae),sand=paint(0xc4ab86),clay=paint(0xcf754d);
  const green=paint(0x335c48),stone=paint(0x7a7167),sage=paint(0x79964e);
  const part=(x,y,z,w,h,d,mat)=>box(block,w,h,d,x,y,z,mat);

  // Approximate the rotated footprints with rows of world-axis boxes.
  // A single bounding rectangle would extend across the public sidewalk.
  function obstacle(x,z,w,d) {
    const p=block.localToWorld(new THREE.Vector3(x,0,z));
    const c=Math.cos(block.rotation.y),s=Math.sin(block.rotation.y);
    collide(p.x,p.z,c*w+s*d,c*d+s*w,'FIFTH_G');
  }
  function shell(x,z,w,d,h,wall,trim) {
    part(x,h/2-.15,z,w,h+.3,d,wall);
    part(x,.42,z,w+.22,.84,d+.22,stone);
    part(x,h-.72,z,w+.24,.22,d+.24,trim);
    part(x,h,z,w+.72,.36,d+.72,wall);
    part(x,h+.24,z,w+.95,.14,d+.95,trim);
    part(x,h+.34,z,w-1,.1,d-1,m.concreteDark);
    for(const off of [-4,4]) {
      part(x+off,h+.93,z,3.2,1.14,2.3,m.steel);
      for(let i=0;i<4;i++) part(x+off,h+.58+i*.22,z-1.16,2.7,.11,.04,m.darkMetal);
    }
    const cols=Math.ceil(w/4),rows=Math.ceil(d/4);
    for(let i=0;i<cols;i++) for(let j=0;j<rows;j++) {
      obstacle(x-w/2+(i+.5)*w/cols,z-d/2+(j+.5)*d/rows,w/cols,d/rows);
    }
  }
  // Each facade faces its own local -Z, with positive projection toward the street.
  function facade(x,z,yaw,width,count,east) {
    const face=new THREE.Group();
    face.position.set(x,0,z);
    face.rotation.y=yaw;
    block.add(face);
    const panel=(u,y,out,w,h,d,mat)=>box(face,w,h,d,u,y,-out,mat);
    const bay=width/count;
    for(let i=0;i<count;i++) {
      const u=(i+.5)*bay-width/2;
      const entry=i===Math.floor(count/2);
      const base=entry?.05:.83;
      panel(u,(3.55+base)/2,.08,bay-.2,3.55-base,.18,m.darkMetal);
      for(const side of [-1,1]) {
        panel(u+side*bay*.23,(3.52+base)/2,.19,bay*.435,3.36-base,.075,m.windowWarm);
        if(entry) panel(u+side*.16,1.24,.26,.06,.58,.08,m.steel);
      }
      panel(u-bay*.5+.1,2.16,.17,.26,4.32,.38,east?cream:stone);
      if(east) {
        // Green folded metal canopies stop short of the corner window.
        if(Math.abs(u)<width/2-4) {
          panel(u,4.17,1.06,bay, .13,2.46,green).rotation.x=-.48;
          panel(u,3.5,2.13,bay,.25,.12,m.pubGreen);
          for(let k=-2;k<=2;k++) {
            panel(u+k*bay/5,4.26,1.09,.046,.07,2.43,m.pubGreen).rotation.x=-.48;
          }
        }
        panel(u,6.96,.045,1.98,2.29,.13,m.pubGreen);
        panel(u,6.96,.13,1.77,2.08,.08,m.windowWarm);
        panel(u,7.65,.2,1.8,.07,.05,green);
        panel(u,10.66,.06,bay-.28,1.97,.15,m.windowWarm);
        panel(u,10.66,.18,.1,1.99,.08,m.darkMetal);
        panel(u-bay*.5+.1,7.08,.04,.045,4.75,.1,sand);
      } else {
        // Projecting pale oriels above a rusticated ground floor.
        for(let k=0;k<4;k++) panel(u-bay*.5+.11,.58+k*.92,.22,.64,.79,.53,stone);
        panel(u,7.4,.19,2.77,5.37,.49,m.stuccoTrim);
        for(const y of [6.23,8.63]) {
          panel(u,y,.47,2.44,2.18,.12,m.windowWarm);
          panel(u,y,.56,.12,2.21,.08,m.stuccoTrim);
          panel(u,y+.57,.56,2.46,.1,.08,m.stuccoTrim);
        }
        panel(u,4.61,.31,3,.18,.79,stone);
        panel(u,3.85,.72,bay-.35,.19,1.64,m.navy).rotation.x=-.19;
        panel(u,3.6,1.52,bay-.35,.27,.1,m.navy);
      }
    }
    panel(0,east?9.35:4.23,.16,width,.27,.41,east?sand:stone);
  }
  shell(36,30.5,40,29,12.7,cream,green);
  facade(36,16,0,40,10,true);
  facade(16,30.5,Math.PI/2,29,7,true);
  shell(-27,22.5,26,17,11.3,clay,m.espresso);
  facade(-27,14,0,26,6,false);
  facade(-14,22.5,-Math.PI/2,17,4,false);

  const foliage=geo(new THREE.IcosahedronGeometry(1,0));
  function leaves(x,y,z,r,h,mat) {
    const mesh=new THREE.Mesh(foliage,mat);
    mesh.position.set(x,y,z);
    mesh.scale.set(r,h,r);
    mesh.rotation.y=x+z;
    mesh.castShadow=mesh.receiveShadow=true;
    block.add(mesh);
  }
  for(const [x,z] of [[13.1,13.1],[26,12.55],[44,12.55],[12.55,26],[12.55,40],[-12,12],[-31,11.7],[-11.7,26]]) {
    const height=6.45+Math.sin(x+z);
    const r=Math.min(2.95,Math.abs(x)-10.1,z-10.1);
    part(x,.1,z,1.65,.22,1.65,m.concreteDark);
    part(x,.23,z,1.48,.06,1.48,m.espresso);
    cyl(block,.23,.23,height,x,height/2,z,m.wood);
    obstacle(x,z,.58,.58);
    for(let i=0;i<4;i++) {
      const a=i*Math.PI/2+x;
      const dx=Math.cos(a)*r*.43,dz=Math.sin(a)*r*.43;
      const limb=cyl(block,.115,.115,Math.hypot(2.6,dx,dz),x+dx/2,height-1.3,z+dz/2,m.wood);
      limb.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(dx,2.6,dz).normalize());
      leaves(x+dx,height+.26*Math.sin(a),z+dz,r*.57,1.95,i%2?sage:m.canopyGreen);
    }
    leaves(x,height+1.5,z,r*.73,1.83,m.canopyGreen);
  }
  for(const x of [18,21,49,52]) {
    part(x,.27,13,2.93,.56,1.28,stone);
    obstacle(x,13,2.93,1.28);
    for(let i=-1;i<=1;i++) leaves(x+i*.85,.82,13,.67,.64,i?sage:m.pubGreen);
  }
  // Street View, May 2024: planted verge, red curb, striped crossings,
  // overhanging signals and green street blades. Keep boarding pad clear.
  const lawn=paint(0x799854);
  const lit=paint(0x188350);
  lit.emissive.setHex(0x12aa55);
  for(const side of [-1,1]) {
    // Fifth Street sidewalks and landing at the P stop.
    for(let x=-42;x<55;x+=3) if(Math.abs(x)>6) part(x,.123,side*7.74,.027,.008,3.86,stone);
    for(const end of [-1,1]) {
      const x=end*7.6;
      const length=end>0?51:39;
      const mid=end*(4+length/2);
      part(mid,.064,side*7.74,length,.112,3.9,m.concrete);
      part(mid,.059,side*4.97,length,.09,1.78,lawn);
      part(mid,.092,side*4.11,length,.065,.18,m.stuccoTrim);
      part(x,.067,side*28,3.5,.112,37,m.concrete);
      part(end*4.95,.06,side*28,1.8,.09,37,lawn);
      part(end*4.11,.093,side*28,.2,.06,37,m.hotRed);
      part(x,.083,side*5.9,3.5,.09,3.8,m.concrete);
      part(end*5.05,.087,side*7.6,1.9,.09,3.5,m.concrete);
      part(x,.137,side*4.53,2.22,.02,.82,m.gold);
      part(end*4.53,.14,side*7.6,.82,.02,2.22,m.gold);
    }
  }
  // Keep the middle of both carriageways open through the junction.
  part(0,.086,0,8.18,.014,19.6,m.concreteDark);
  part(0,.088,0,19.6,.014,8.18,m.concreteDark);
  for(let i=0;i<4;i++) {
    const leg=new THREE.Group();
    leg.rotation.y=i*Math.PI/2;
    block.add(leg);
    for(let j=-4;j<=4;j++) box(leg,.48,.014,2.65,j*.86,.106,7.6,m.white);
    box(leg,3.5,.015,.24,-1.95,.106,9.45,m.white);
    cyl(leg,.088,.126,6.5,5.28,3.3,5.28,m.steel);
    box(leg,7.3,.15,.15,1.72,6.23,5.28,m.steel);
    box(leg,.57,1.5,.43,-1.65,5.89,5.28,m.darkMetal);
    for(let k=0;k<3;k++) {
      const bulb=k===(i%2===0?0:2)?(i%2===0?m.neonRed:lit):m.espresso;
      cyl(leg,.169,.169,.09,-1.65,6.35-.46*k,5.51,bulb).rotation.x=Math.PI/2;
    }
    box(leg,.48,.66,.36,5.28,2.6,5.52,m.darkMetal);
    box(leg,.28,.24,.045,5.28,2.64,5.71,m.neonRed);
    const badge=sign(i%2===0?'5th St':'G St');
    badge.position.set(2.9,5.86,5.4);
    leg.add(badge);
    const post=leg.localToWorld(new THREE.Vector3(5.28,0,5.28));
    collide(post.x,post.z,.26,.26,'FIFTH_G_SIGNAL',6.5);
  }
  part(31.5,.092,5.05,13,.09,1.96,m.concrete);
  part(31.5,.14,4.17,12.9,.036,.24,m.hotRed);
  // The fifth-street frontage connects the public walk to both storefronts.
  part(35,.048,12.85,42,.114,6.4,m.concrete);
  part(-27,.048,11.84,26,.114,4.4,m.concrete);
  part(12.8,.045,30.5,6.4,.117,29,m.concrete);
  part(-11.8,.045,22.5,4.4,.117,17,m.concrete);
  batchArchitecture(block,disposables);
  return block;
}
