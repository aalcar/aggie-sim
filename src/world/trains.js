import * as T from 'three';
import {batchArchitecture} from './architecture.js';
import {liveries,trackPoint} from './rail.js';

// Side graphics are painted in local coordinates so lettering reads correctly
// on either side of the train. The wheelsets, glazing and trim are separate.
export function buildTrains(root,{box,cyl,geo,mat,sign,disposables}) {
  const metal=(color,metalness=.24)=>mat(new T.MeshStandardMaterial({color,metalness,roughness:.43}));
  const silver=metal(0xc7c9c7),rib=metal(0x969fa4),navy=metal(0x123766),blue=metal(0x205189);
  const gold=metal(0xf6ab26),white=metal(0xf8f5e9),red=metal(0xba2139),black=metal(0x19212a);
  const glass=mat(new T.MeshStandardMaterial({color:0x142c3c,emissive:0x101e27,roughness:.15}));
  const lamp=mat(new T.MeshStandardMaterial({color:0xfff6d6,emissive:0xffe4a0,emissiveIntensity:1.6}));
  const plate=(text,w,h,ink,italic=false)=>{
    const {material}=sign(1024,128,(ctx,u,v)=>{
      ctx.fillStyle=ink;
      ctx.textAlign='center';
      ctx.textBaseline='middle';
      ctx.font=(italic?'italic ':'')+'bold 94px sans-serif';
      ctx.fillText(text,u/2,v*.53,u-16);
    },disposables,{transparent:true,emissive:false});
    material.alphaTest=.18;
    material.transparent=false;
    return [geo(new T.PlaneGeometry(w,h)),material];
  };
  const trains=liveries.map((title,index)=>{
    const consist=new T.Group();
    consist.name=title;
    root.add(consist);
    function car(center) {
      const part=new T.Group();
      part.userData.center=center;
      consist.add(part);
      return part;
    }
    let g=car(24.73);
    const zephyr=index===1,surf=index===2,cap=index===0;
    const body=(x,y,z,w,h,d,c)=>box(g,w,h,d,x,y,z,c);
    const band=(x,y,w,h,c,depth=3.14)=>body(x,y,0,w,h,depth,c);
    function mark(pair,x,y,z) {
      for(const s of [-1,1]){
        const decal=new T.Mesh(pair[0],pair[1]);
        decal.position.set(x,y,z*s);
        if(s<0) decal.rotation.y=Math.PI;
        g.add(decal);
      }
    }
    const name=plate(surf?'S U R F L I N E R':zephyr?'Superliner':'Amtrak California',surf?8:3.75,surf?.46:.36,
      surf?'#ffffff':'#102948',!cap);
    const logo=plate(zephyr?'AMTRAK':surf?'PACIFIC SURFLINER':'CAPITOL CORRIDOR',6,.68,'#103961',true);
    const id=plate(zephyr?'•   76   •':surf?'•  2111  •':'•  2123  •',1.7,.35,'#ffffff');
    const lower=surf?plate('Amtrak California',3.42,.31,'#152d44'):null;
    function trucks(x) {
      band(x,.84,14.75,.26,black,2.88);
      for(const side of [-1,1]){
        const axle=x+side*5.4;
        band(axle,.6,2.65,.43,black,2.34);
        for(const i of [-1,1]){
          const at=axle+i*.84;
          for(const s of [-1,1]){
            cyl(g,.41,.41,.29,at,.55,s*.72,black,12).rotation.x=Math.PI/2;
            cyl(g,.21,.21,.16,at,.55,s*1.23,rib,12).rotation.x=Math.PI/2;
          }
        }
      }
    }

    // Compact locomotive with a raked windscreen, a split cab and ditch lights.
    trucks(24.73);
    const cab=zephyr?blue:navy;
    band(23.62,2.63,13.48,3.43,silver,3.08);
    band(23.6,4.34,13.56,.24,zephyr?blue:rib,2.98);
    band(30.18,2.08,3.87,2.35,cab,3.11);
    band(29.82,3.63,3.13,1.38,cab,3.1);
    band(31.56,3.45,.71,1.91,cab,3.08).rotation.z=.39;
    band(32.03,2.05,.82,2.15,cab,2.88);
    band(32.25,.78,.65,.58,black,2.92);
    band(24.63,1.13,15.54,.28,zephyr?red:surf?blue:gold,3.15);
    band(24.44,1.44,15.16,.32,zephyr?white:navy,3.14);
    if(!zephyr) band(27.71,2.37,2.63,.25,surf?blue:gold,3.16).rotation.z=.92;
    for(const s of [-1,1]){
      body(31.94,3.55,.716*s,.085,1.18,1.31,glass).rotation.z=.39;
      body(30.29,3.55,1.564*s,1.67,.88,.065,glass);
      body(28.77,2.84,s*1.564,.67,2.25,.04,rib);
      body(28.77,3.51,s*1.59,.5,.7,.05,glass);
      for(const [y,z] of [[2.66,.22],[1.47,1.04]]) {
        cyl(g,.154,.154,.12,32.46,y,z*s,lamp,12).rotation.z=Math.PI/2;
      }
    }
    for(let i=0;i<16;i++) band(17.39+i*.18,3.34,.102,1.38,black,3.11);
    for(const x of [20.4,22.4,24.4]) cyl(g,.83,.83,.16,x,4.52,0,black,12);
    mark(logo,23.47,2.85,1.56);
    mark(id,30.13,2.47,1.58);

    for(let i=0;i<3;i++){
      const x=8-i*16.5;
      g=car(x);
      const lounge=zephyr && i===1;
      trucks(x);
      band(x,2.73,15.42,3.94,silver,3.1);
      band(x,4.75,15.4,.23,surf?navy:silver,2.92);
      band(x,4.9,15.32,.12,rib,2.52);
      band(x+8.19,2.56,1.03,2.97,black,2.33);
      for(let j=0;j<5;j++) band(x,.85+j*.097,15.35,.035,rib,3.13);
      if(cap){
        band(x,2.08,15.44,.74,navy);
        band(x,2.53,15.45,.16,gold);
        band(x,4.58,15.45,.105,navy);
      } else if(surf){
        band(x,3.76,15.46,1.9,navy);
        band(x,2.77,15.44,.09,white);
        band(x,1.99,15.43,.09,navy);
        band(x,1.9,15.43,.09,white);
        for(let j=0;j<4;j++) band(x,3.46+j*.056,15.45,.023,blue,3.17);
      } else {
        band(x,2.42,15.45,.26,blue);
        band(x,2.607,15.45,.114,white);
        band(x,2.72,15.45,.112,red);
        band(x,1.26,15.45,.086,red);
      }
      for(let j=-5;j<=5;j++){
        const u=x+j*1.302;
        band(u,lounge?3.82:3.99,1.186,lounge?1.71:.91,black,3.18);
        band(u,lounge?3.82:3.99,1.075,lounge?1.59:.79,glass,3.2);
        if(lounge) for(const s of [-1,1])
          body(u,4.74,s*1.34,1.07,.075,.59,glass).rotation.x=s*.61;
      }
      for(let j=-3;j<=3;j++) {
        if(zephyr && j===0) continue;
        band(x+j*1.33,1.77,1.15,.73,black,3.18);
        band(x+j*1.33,1.77,1.035,.62,glass,3.2);
      }
      for(const offset of zephyr?[0]:[-5.48,5.48]){
        band(x+offset,1.91,1.49,2.31,black,3.16);
        band(x+offset,1.91,1.38,2.23,cap?gold:silver,3.18);
        for(const s of [-1,1]) band(x+offset+s*.34,2.35,.45,.78,glass,3.2);
        band(x+offset,1.91,.04,2.21,rib,3.22);
        band(x+offset,.78,1.51,.11,black,3.25);
      }
      mark(name,x+(zephyr?4.57:0),surf?3.13:zephyr?2.97:3.02,1.611);
      if(lower) mark(lower,x,2.39,1.61);
      if(zephyr) for(let j=0;j<10;j++) band(x-6.83+j*.174,1.77,.085,.83,rib,3.17);
    }
    for(const part of consist.children) batchArchitecture(part,disposables);
    return consist;
  });
  let active=trains[0];
  function paint(index) {
    active=trains[index];
    for(const consist of trains) consist.visible=consist===active;
  }
  function place(stop,offset,direction,groundY) {
    const origin=trackPoint(stop,offset);
    root.position.set(origin.x,groundY(origin.x,origin.z),origin.z);
    for(const part of active.children) {
      const center=part.userData.center;
      const front=trackPoint(stop,offset+direction*(center+5.4));
      const back=trackPoint(stop,offset+direction*(center-5.4));
      const yaw=Math.atan2(back.z-front.z,front.x-back.x);
      const x=(front.x+back.x)/2, z=(front.z+back.z)/2;
      part.rotation.y=yaw;
      part.position.set(x-origin.x-center*Math.cos(yaw),groundY(x,z)-root.position.y,
        z-origin.z+center*Math.sin(yaw));
    }
  }
  return {paint,place};
}
