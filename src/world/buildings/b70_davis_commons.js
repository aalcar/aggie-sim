export const META={
  id:'B70_DAVIS_COMMONS',slug:'b70_davis_commons',name:'Davis Commons',
  district:'DOWNTOWN_DAVIS',campusId:null,origin:{x:750,z:40,yaw:0},detailRadius:360,
  architecturalStyle:'Curved storefronts and landscaped crescent at First and Richards',
  references:['https://www.fulcrumproperty.com/projects/davis-commons/',
    'https://gallellire.com/wp-content/uploads/2022/08/Davis-Commons-Siteplan-08-06-25.pdf',
    'https://mikunisushi.com/locations/davis/']
};
export function build(kit){
  const {box,cyl,sign}=kit;
  // The two OSM shells form the rear walls. Follow the inward curve in the
  // leasing plan, leaving the central paseo between suites 5 and 11 clear.
  function shop(name,sub,x,z,u,v,color,patio){
    const w=Math.hypot(u-x,v-z),c=(u-x)/w,s=(v-z)/w,ry=Math.atan2(s,-c);
    const X=(x+u)/2-750,Z=(z+v)/2-40;
    function part(a,out,y,W,H,D,mat,tilt=0){
      box(W,H,D,X-c*a+s*out,y,Z-s*a-c*out,mat,{ry,rx:tilt});
    }
    part(0,.22,3.52,w+.24,7,.55,'stuccoTrim');
    part(0,.49,7.06,w+.2,.21,.38,'white');
    part(0,.6,2.07,w-.33,3.92,.13,'teal');
    const n=Math.max(3,Math.round(w/1.65));
    for(let i=0;i<=n;i++) part((i/n-.5)*(w-.29),.74,2.08,.095,3.95,.21,'darkMetal');
    part(0,.74,3.13,w,.13,.19,'steel');
    part(0,.74,.29,w,.31,.16,'brick');
    for(const d of [-1,1]){
      part(d*.78,.83,1.57,1.45,3.12,.14,'darkMetal');
      part(d*.78,.92,1.64,1.27,2.72,.1,'glass');
      part(d*.2,1.05,1.22,.055,.74,.1,'white');
      part(d*(w/2-.26),.64,3.4,.51,6.8,.81,'concrete');
    }
    part(0,1.25,4.1,w-.46,.15,1.63,patio?'darkMetal':'steel',.09);
    sign(name,sub,Math.min(w-.68,9.2),1.39,X+s*.68,5.37,Z-c*.68,
      {ry,bg:color,fg:'#fff6dc',border:'#d1c7b0'});
    if(!patio) return;
    for(const a of [-w*.29,w*.29]){
      const px=X-c*a+s*4.1,pz=Z-s*a-c*4.1;
      cyl(.84,.84,.1,px,.94,pz,'woodLight');
      cyl(.081,.24,.85,px,.49,pz,'steel');
      cyl(.048,.048,2.72,px,1.38,pz,'steel');
      kit.cone(1.86,.62,px,2.91,pz,name==='MIKUNI'?'gold':'terracotta',{segs:8});
      for(const side of [-1,1]){
        part(a+side*1.15,4.1,.48,.54,.13,.59,'steel');
        part(a+side*1.39,4.1,.55,.075,1.03,.59,'white');
      }
    }
  }
  shop('Xfinity','',685,28,700,24.7,'#353945',false);
  shop('DAVIS COMMONS','FIRST STREET',700,24.7,711,22.5,'#436451',false);
  shop('MIKUNI','JAPANESE RESTAURANT',711,22.5,727.4,19.6,'#214c6a',false);
  shop('MIKUNI','SUSHI BAR',727.4,19.6,728.8,30.6,'#215878',true);
  shop('SHABU SHACK','HOT POT',728.8,30.6,732.6,39.2,'#9b3832',false);
  shop('Local Kitchens','',732.6,39.2,738.1,45.8,'#3b4643',false);
  shop('MY BURMA','',738.1,45.8,745.9,52,'#28527a',true);
  shop('BRUXIE','CHICKEN & WAFFLES',750.6,54.3,762.4,56.8,'#ad4725',true);
  shop('Mom’s Dumpling','',762.4,56.8,774.5,54.7,'#873b28',false);
  shop('TOMO','TEA HOUSE',774.5,54.7,784.8,48.8,'#405e46',false);
  // Planted crescent, brick seat walls and promenade. First St slopes NW.
  for(let i=0;i<35;i++){
    const a=-1.44+i*.068,x=12+30*Math.sin(a),z=-20+30*Math.cos(a);
    box(2.2,.1,6.9,x,.018,z,'concrete',{ry:a});
    if(i%6<4){
      box(1.9,.48,.52,x-3.41*Math.sin(a),.29,z-3.41*Math.cos(a),'warmBrick',{ry:a});
      box(1.97,.1,.63,x-3.41*Math.sin(a),.56,z-3.41*Math.cos(a),'stuccoTrim',{ry:a});
    }
    if(i%7===2 && i>3){
      cyl(.13,.23,3.6,x,1.8,z,'wood');
      kit.sphere(2.43,x,4.22,z,'canopyGreen',{sy:.82,segs:8});
    }
  }
  box(5,.1,27,1,.03,21,'concrete',{ry:.16});
  cyl(1.14,1.3,.4,-2,.25,4,'concrete');
  for(const d of [-1,1]) box(.35,3.8,.66,-2+d*.58,2.09,4,'bronze',{rz:d*.34});
  box(1.67,.54,.72,-2,4.03,4,'bronze',{rz:.36});
  // Extend the promenade to First Street, past the patio.
  box(6.1,.11,14,-18,.032,-16,'concrete',{ry:.13});
  for(let i=0;i<11;i++){
    const a=-1.39+i*.22;
    for(const side of [-1,1]){
      const r=25+side*.43;
      kit.sphere(.62,12+r*Math.sin(a),.44,-20+r*Math.cos(a),'canopyGreen',{segs:7});
    }
  }
  // Rear surface lot and striped bays along D Street.
  box(54,.065,61,-22,.004,66,'concreteDark',{ry:.22});
  for(let i=0;i<13;i++) for(const d of [-1,1])
    box(5.21,.025,.11,-26+d*13+i*.74,.052,48+i*3.32-d*2.9,'white',{ry:.22});
  kit.interact({id:'COMMONS_PASEO',lx:-2,lz:1,radius:3.4,effect:'SHOWCASE',
    label:'Press E · Davis Commons',title:'Davis Commons',subtitle:'500 First Street',
    toast:'Follow the lawn toward First Street for Mikuni or head east for Bruxie and TOMO.'});
}
