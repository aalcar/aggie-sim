import {MeshStandardMaterial} from "three";
// Gallery-facing machine shop. Positions within the bays are illustrative.
// Local +Z points into Bainer, with the glazed front facing South Silo.
export function designCenter(g,{panel,label,cyl,paint,mat,m}) {
  const steel=paint(0x78858b),blue=paint(0x276c86),dark=paint(0x25363c),silver=paint(0xd5dcda);
  const white=paint(0xf1efe7),floor=paint(0xaaa9a1),yellow=paint(0xffbf17);
  const glass=mat(new MeshStandardMaterial({color:0x8fc5d3,transparent:true,opacity:.14,depthWrite:false}));
  const light=paint(0xfff7d7);light.emissive.setHex(0xffefc4);light.emissiveIntensity=.64;
  const put=(x,y,z,w,h,d,c)=>panel(g,x,y,z,w,h,d,c);
  put(0,-.09,6.7,38,.33,13.6,floor);
  put(0,.012,-2.2,39,.09,4.45,floor);
  put(0,.016,-15.7,3.9,.085,23,floor);
  for(const d of [-1,1]){
    put(d*9.5,.013,-10,15.2,.08,2.45,floor);
    for(const x of [5.4,12.6]){
      put(d*x,.26,-12.16,4.25,.46,.67,steel);
      put(d*x,.54,-12.16,4.38,.12,.7,m.wood);
    }
  }
  put(0,6.43,6.7,39,.54,14.8,silver);
  put(0,6.73,6.7,38,.14,13.6,steel);
  put(0,3.1,12.46,38,6.2,.22,white);
  for(const s of [-1,1]){
    put(s*18.87,3.1,6.7,.26,6.2,13.4,white);
    put(s*18,3.1,-.14,2,6.2,.4,silver);
    for(let i=0;i<6;i++) put(s*18,1+i*.9,-.35,2,.025,.04,steel);
  }
  for(let i=-8;i<=8;i++){
    put(i*2.1,3.04,0,.105,6.08,.18,dark);
    if(i!==8) put((i+.5)*2.1,3.04,0,2,5.96,.05,glass);
  }
  for(const y of [.16,3.65,5.89]) put(0,y,0,34,.14,.21,dark);
  put(0,5.99,-.84,39,.16,2.06,steel);
  label(g,'ENGINEERING STUDENT DESIGN CENTER',0,5.3,-.18,11.2,.91,'#163658','#ffffff');
  for(const x of [-1,1]) {
    put(x,3.17,-.16,2,.12,.09,silver);
    put(x*.16,1.41,-.24,.06,.64,.1,silver);
    put(x*1.64,.09,6,.085,.02,12,yellow);
  }
  for(const x of [-16,-8,0,8,16]){
    if(x) cyl(g,.3,.3,6,x,3.05,7,white);
    for(const z of [2.6,6.2,10.2]){
      put(x,5.45,z,5.3,.13,.32,light);
      put(x,5.76,z,.05,.58,.05,steel);
    }
  }
  for(const z of [4.3,9]) cyl(g,.31,.31,37,0,5.41,z,steel).rotation.z=Math.PI/2;
  function machine(x,z,kind){
    const part=(dx,y,dz,w,h,d,c)=>put(x+dx,y,z+dz,w,h,d,c);
    const drum=(dx,y,dz,r,h,c)=>cyl(g,r,r,h,x+dx,y,z+dz,c,16);
    const dial=(dx,y,dz,r)=>{drum(dx,y,dz,r,.1,steel).rotation.x=Math.PI/2;
      drum(dx,y,dz-.06,r*.44,.12,dark).rotation.x=Math.PI/2;};
    if(kind==='CNC'){
      part(0,1.35,0,3.26,2.54,1.84,white);
      part(0,.28,0,3.31,.43,1.88,dark);
      part(-.24,1.49,-.94,2.4,1.91,.11,steel);
      for(const s of [-1,1]){
        part(-.24+s*.55,1.6,-1,.97,1.11,.07,dark);
        part(-.24+s*.11,1.24,-1.1,.048,.48,.08,silver);
      }
      part(1.31,1.53,-1.09,.66,1.15,.25,blue);
      part(1.31,1.79,-1.24,.52,.41,.07,dark);
      for(let i=0;i<5;i++)for(let j=0;j<3;j++) part(1.1+i*.1,1.23+j*.095,-1.23,.06,.06,.06,j?white:yellow);
      drum(1.38,2.91,0,.085,.54,steel);drum(1.38,3.21,0,.1,.17,m.pubGreen);
    }else if(kind==='Lathe'){
      for(const s of [-1,1]) part(s*1.08,.52,0,.63,.95,.83,blue);
      part(0,1,0,3.26,.23,.84,steel);
      part(0,1.43,.42,3.28,.93,.12,blue);
      part(-1.18,1.36,0,.82,.8,.81,blue);
      drum(-.66,1.49,0,.27,.28,dark).rotation.z=Math.PI/2;
      drum(.1,1.49,0,.066,1.36,silver).rotation.z=Math.PI/2;
      part(1.05,1.32,0,.49,.52,.49,blue);
      part(.14,1.22,-.22,.52,.46,.7,dark);
      dial(.14,1.13,-.61,.17);dial(-1.16,1.42,-.46,.16);
    }else{
      const mill=kind==='Mill';
      part(0,.21,0,1.02,.26,1.21,dark);
      drum(0,1.27,.25,mill?.29:.09,2,steel);
      part(0,1.1,-.18,mill?1.85:.78,.19,.69,blue);
      part(0,2.16,0,mill?.63:.39,.39,1.29,mill?blue:yellow);
      drum(0,2.51,.24,.24,.43,dark);drum(0,1.8,-.43,.108,.45,steel);
      drum(0,1.54,-.43,.04,.16,dark);
      part(.42,2.01,-.3,.064,.72,.064,silver).rotation.z=.82;
      if(mill){
        part(0,.74,-.17,.71,.56,.78,blue);
        dial(0,.82,-.61,.19);
        part(.58,1.89,.22,.42,.34,.13,dark);
        for(const s of [-1,1]) drum(.96*s,1.12,-.18,.17,.1,steel).rotation.z=Math.PI/2;
      }
    }
    part(0,.29,-1.21,1.3,.5,.065,dark);
    label(g,kind.toUpperCase(),x,.48,z-1.25,1.25,.26,'#173957','#ffffff');
  }
  const row=['CNC','Lathe','Mill','Drill press'];
  for(let i=0;i<4;i++){
    machine(-14.8+i*3.85,2.65,row[i]);
    machine(3.7+i*3.85,2.65,row[i]);
    machine(-14.8+i*3.85,8.9,row[3-i]);
    machine(3.7+i*3.85,8.9,row[3-i]);
  }
}
