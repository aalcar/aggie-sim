// Endpoints let each brace follow the taper of the legs through the three tiers.
export function buildTower(kit,utility){
  const {box,cyl,ring,sign}=kit;
  const tau=Math.PI*2, legs=utility?4:6, r=utility?4.54:5.72;
  const top=(utility?148:155)*.3048;
  const deck=top-r*.99, bottom=deck-r*.81;
  function rod(a,b,w,mat='white'){
    const [x,y,z]=a, dx=b[0]-x,dy=b[1]-y,dz=b[2]-z;
    cyl(w,w,Math.hypot(dx,dy,dz),x+dx/2,y+dy/2,z+dz/2,mat,
      {segs:8,rx:Math.atan2(dz,dy),rz:-Math.atan2(dx,Math.hypot(dy,dz))});
  }
  const point=(i,y)=>{
    const angle=tau*(i+.5)/legs;
    const radius=r+.18+(utility?3.26:2.76)*(1-y/deck);
    return [Math.sin(angle)*radius,y,Math.cos(angle)*radius];
  };
  cyl(.76,.9,bottom,0,bottom/2,0,'white',{solid:true});
  cyl(1.4,1.55,.95,0,.475,0,'concrete',{solid:true});
  for(let i=0;i<legs;i++){
    const base=point(i,0);
    cyl(.62,.79,.84,base[0],.42,base[2],'concrete',{solid:true});
    rod(base,point(i,deck),.22);
    for(let k=0;k<3;k++){
      const low=k?deck*k/3:1,high=deck*(k+1)/3;
      rod(point(i,low),point(i+1,high),.044,'steel');
      rod(point(i+1,low),point(i,high),.044,'steel');
      rod(point(i,high),point(i+1,high),.13);
    }
  }
  // Rounded lower bowl, straight lettering panel and shallow domed cap.
  const profile=[[.11,-.81],[.44,-.74],[.69,-.61],[.86,-.44],[.97,-.23],
    [1,-.08],[1,.38],[.97,.53],[.9,.66],[.77,.78],[.59,.86],[.34,.91],[.02,.94]];
  for(let j=1;j<profile.length;j++){
    const [a,b]=profile[j-1],[c,d]=profile[j];
    cyl(r*c,r*a,(d-b)*r,0,deck+(d+b)*r/2,0,'white',{segs:48});
  }
  function rail(radius,y,n,h){
    for(const level of [h/2,h]) ring(radius-.035,radius+.035,0,y+level,0,'white',{rx:-Math.PI/2,segs:48});
    for(let i=0;i<n;i++) cyl(.038,.038,h,radius*Math.sin(i*tau/n),y+h/2,radius*Math.cos(i*tau/n),'white',{segs:6});
  }
  cyl(r+.59,r+.59,.2,0,deck,0,'white',{segs:48});
  rail(r+.53,deck,24,1);
  if(utility) rail(2,top-.55,12,.85);
  cyl(.07,.1,.65,0,top,0,'steel');
  cyl(.13,.13,.24,0,top+.39,0,'neonRed');
  const y=bottom-.58;
  box(r+2,.18,1.36,r/2,y,0,'white');
  for(const side of [-.62,.62]){
    box(r+2,.07,.07,r/2,y+1,side,'white');
    for(let i=0;i<=6;i++) box(.05,1,.05,-1+i*(r+2)/6,y+.5,side,'white');
    box(.075,y,.075,1.06,y/2,side*.48,'steel');
  }
  for(let j=2;j<y;j+=.39) box(.08,.044,.64,1.06,j,0,'steel');
  for(const angle of [0,Math.PI]){
    const opts={paintRadius:r+.035,fg:'#002855',emissive:false,ry:angle+(utility?-.75:0)};
    if(utility){
      sign('C','',2.28,2.57,0,deck+1.84,0,opts);
      sign('A','',.99,1.22,0,deck+1.84,0,{...opts,ry:opts.ry+.035});
    }else sign('UCDAVIS','',9.4,2.07,0,deck+1.44,0,opts);
  }
}
