// Ruth Cozen Snyder, Ghetto Wall. Stylized study of the paired walls,
// figures and circular surround in the library's installation photograph.
// https://giving.ucdavis.edu/sites/g/files/dgvnsk17091/files/migrated/Library-sculptures.jpg
export function memorial({box,cyl,sphere,sign,collide}){
  const x=-10.5,z=6.5;
  cyl(3.67,3.67,.09,x,.087,z,'sandstone',{segs:32});
  box(2.74,.52,1.73,x,.38,z,'concreteDark');
  box(2.83,.12,1.8,x,.69,z,'bronze');
  collide(x,z,2.82,1.83,2.88);
  for(const d of [-1,1]){
    const h=d<0?2.24:1.91;
    box(.32,h,1.3,x+d*.92,.74+h/2,z,'bronze');
    for(let i=0;i<7;i++) box(.34,.09+.054*(i%3),.19,x+d*.92,.74+h,z+(i-3)*.185,'bronze');
  }
  // Limbs are tapered segments between landmarks in the sculpture frame.
  function limb(a,b,r){
    const [u,v,w]=b.map((q,i)=>q-a[i]);
    cyl(r*.72,r,Math.hypot(u,v,w),x+(a[0]+b[0])/2,(a[1]+b[1])/2,z+(a[2]+b[2])/2,
      'bronze',{segs:7,rx:Math.atan2(w,v),rz:-Math.atan2(u,Math.hypot(v,w))});
  }
  function figure(hip,neck,arms,legs){
    limb(hip,neck,.156);
    sphere(.113,x+neck[0],neck[1]+.11,z+neck[2],'bronze',{sy:1.22,segs:9});
    for(const [joint,tip] of arms){limb(neck,joint,.073);limb(joint,tip,.057);}
    for(const [joint,tip] of legs){limb(hip,joint,.097);limb(joint,tip,.075);}
  }
  for(const d of [-1,1]){
    const a=d<0?-.94:.91,h=d<0?2.38:2.15;
    figure([a,h-.46,.76],[a,h,.76],[
      [[a-.22,h+.13,.82],[a-.23,h+.49,.57]],[[a+.23,h+.19,.8],[a+.2,h+.54,.49]]],
      [[[a-.18,h-.57,.82],[a-.18,h-.87,.64]],[[a+.14,h-.71,.74],[a+.13,h-1,.71]]]);
  }
  figure([-.95,3.1,-.12],[-.81,3.48,.03],[
    [[-1.03,3.62,.01],[-1.12,3.99,-.05]],[[-.66,3.32,.22],[-.89,3.24,.24]]],
    [[[-.61,3.04,.23],[-.62,2.81,.37]],[[-1.03,3.06,.41],[-1.09,2.9,.58]]]);
  sphere(.082,x-.68,3.42,z+.23,'bronze',{segs:8});
  limb([-.84,3.27,.21],[-.68,3.39,.23],.087);
  figure([1.13,2.21,-.35],[.98,2.92,-.28],[
    [[.8,2.8,-.32],[.64,2.64,-.37]],[[1.14,2.82,-.02],[1.25,2.62,.02]]],
    [[[1.18,2,-.56],[1.24,1.75,-.37]],[[1.15,2,-.13],[1.12,1.68,-.28]]]);
  figure([.09,.82,.14],[.04,.86,-.39],[
    [[-.3,.8,-.35],[-.51,.8,-.58]],[[.3,.8,-.48],[.61,.8,-.39]]],
    [[[-.22,.8,.44],[-.35,.78,.81]],[[.39,.8,.41],[.66,.8,.69]]]);
  sign('GHETTO WALL','Ruth Cozen Snyder',1.36,.37,x,.39,z+.884,{bg:'#38332c',fg:'#ead5ac'});
  for(let i=0;i<16;i++){
    const a=i*.26+.99;
    box(1.04,.44,.38,x+3.63*Math.sin(a),.29,z+3.63*Math.cos(a),'stuccoTrim',{ry:a,solid:true});
  }
}
