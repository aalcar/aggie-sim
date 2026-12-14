// Horizontal strokes in the venue's local coordinate system.
export function markings(kit,y){
  return (x,z,u,v,w=.11,mat='white')=>
    kit.box(Math.hypot(u-x,v-z),.025,w,(x+u)/2,y,(z+v)/2,mat,{ry:Math.atan2(z-v,u-x)});
}
export function lamps(kit,x,z,height,yaw=0){
  kit.cyl(.18,.38,height,x,height/2,z,'steel',{segs:8});
  kit.box(5.9,1.9,.45,x,height,z,'darkMetal',{ry:yaw});
  for(let j=-3;j<=3;j++){
    for(const y of [-.42,.42]) kit.box(.62,.63,.54,x+.8*j*Math.cos(yaw),height+y,z-.8*j*Math.sin(yaw),'white',{ry:yaw});
  }
}
export function guide(kit,id,x,z,title,toast){
  kit.interact({id,lx:x,lz:z,radius:3.5,cooldownMs:10000,effect:'SHOWCASE',
    label:'Press E · Venue guide',title,subtitle:'UC Davis Athletics',toast});
}
