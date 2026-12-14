// Start on the foul line. A short parabolic flight crosses the rim on descent,
// then the ball bounces and returns to the shooter for the next attempt.
export function freeThrow(kit,id,x,z,angle){
  const ball=kit.sphere(.128,x,1.12,z,'terracotta',{dynamic:true});
  const seams=[0,Math.PI/2].map(ry=>kit.ring(.117,.131,x,1.12,z,'darkMetal',{ry,dynamic:true}));
  kit.interact({id,lx:x,lz:z,radius:2.8,cooldownMs:4700,holdDurationMs:520,
    effect:'SHOWCASE',label:'Hold E · Shoot a free throw',title:'Free throw',subtitle:'UC Davis Basketball',
    toast:'Watch the shot at the near basket.'});
  kit.animate(({activeZone,activeBoost})=>{
    const t=activeZone===id?(1-activeBoost)*4.5:0;
    let y=1.12,u=0;
    if(t<.42) y+=t*2;
    else if(t<1.99){
      const a=t-.42;
      u=5.09*a/1.14;
      y=1.96+6.55*a-4.905*a*a;
    }else{
      const a=t-1.99;
      u=7.01*Math.max(0,1-a/2.36);
      y=.14+Math.abs(Math.sin(a*5))*Math.exp(-a*1.65)*1.78+.98*Math.min(1,a/2.36);
    }
    const px=x+u*Math.cos(angle),pz=z+u*Math.sin(angle);
    ball.setPos(px,y,pz);
    for(const seam of seams) seam.setPos(px,y,pz);
  });
}
