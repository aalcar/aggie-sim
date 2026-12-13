import {siloBlocks,siloTower,truckOffsets,shop} from './silo-layout.js';
import * as T from 'three';
import {batchArchitecture} from './architecture.js';
import {designCenter} from './design-center.js';

// World metres. The Silo, truck sheds and Bike Barn are aligned with the
// Hutchison grid. Rock and Bainer use the older rotated campus grid.
export function siloDistrict(root,{box,cyl,mats:m,geo,mat,sign,collide,shopCollider,circle,disposables}) {
  const site=new T.Group();
  site.name='Silo district';
  root.add(site);
  const paint=color=>mat(new T.MeshStandardMaterial({color,roughness:.82}));
  const shake=paint(0x935934),cedar=paint(0x76432b),roof=paint(0x594d42),ash=paint(0xaca59b);
  const glass=paint(0x334e56),cream=paint(0xf8ecd2),ivy=paint(0x48632a),leaf=paint(0x608038);
  const red=paint(0x923826),silver=paint(0xc2c9c6),black=m.darkMetal;
  function group(name,x,z,yaw=0) {
    const g=new T.Group();
    g.name=name;g.position.set(x,0,z);g.rotation.y=yaw;site.add(g);
    return g;
  }
  function panel(g,x,y,z,w,h,d,color) {return box(g,w,h,d,x,y,z,color);}
  function label(g,text,x,y,z,w,h,bg='#123557',ink='#fff8e9',yaw=Math.PI) {
    const board=sign(768,128,(ctx,u,v)=>{
      ctx.fillStyle=bg;ctx.fillRect(0,0,u,v);
      ctx.fillStyle=ink;ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.font='bold 88px sans-serif';ctx.fillText(text,u/2,v*.54,u*.94);
    },disposables,{emissive:false});
    const mesh=new T.Mesh(geo(new T.PlaneGeometry(w,h)),board.material);
    mesh.position.set(x,y,z);mesh.rotation.y=yaw;g.add(mesh);
  }
  // Gable with projecting fascia, exposed rafter tails and a ridge cap.
  function barn(g,w,d,h,rise,wall=shake) {
    panel(g,0,h/2-.18,0,w,h+.36,d,wall);
    panel(g,0,.7,0,w+.07,1.45,d+.07,ash);
    const pitch=Math.atan2(rise,w/2);
    const triangle=new T.Shape();
    triangle.moveTo(-w/2,h);triangle.lineTo(w/2,h);triangle.lineTo(0,h+rise);triangle.closePath();
    const gable=geo(new T.ShapeGeometry(triangle));
    for(const side of [-1,1]){
      const face=new T.Mesh(gable,wall);
      face.rotation.y=side===1?0:Math.PI;
      face.position.z=side*d/2;
      g.add(face);
    }
    for(const side of [-1,1]){
      const run=w/2+.74,len=run/Math.cos(pitch);
      const x=side*run/2,y=h+rise-run*.5*Math.tan(pitch);
      panel(g,x,y,0,len,.28,d+1.54,roof).rotation.z=-side*pitch;
      for(const end of [-1,1]) panel(g,x,y-.08,end*(d/2+.79),len,.31,.12,cream).rotation.z=-side*pitch;
      for(let z=-d/2;z<=d/2;z+=2) panel(g,side*w/2,h-.5,z,1.25,.15,.14,cream).rotation.z=-side*pitch;
      panel(g,side*w/2,h-.3,0,.14,.17,d+.6,cream);
      for(let j=0;j<Math.floor(d/2.8);j++){
        const z=-d/2+(j+.5)*d/Math.floor(d/2.8);
        panel(g,side*(w/2+.06),2.63,z,.1,2.14,2.04,cream);
        panel(g,side*(w/2+.13),2.63,z,.08,1.9,1.86,glass);
        panel(g,side*(w/2+.18),2.63,z,.06,.09,1.93,cream);
        panel(g,side*(w/2+.18),2.63,z,.06,2,.09,cream);
      }
    }
    panel(g,0,h+rise+.1,0,.32,.18,d+1.66,roof);
  }
  function entry(g,z,market=false) {
    for(const s of [-1,1]){
      const x=s*4.1;
      panel(g,x,2.65,z,3.36,2.94,.15,cream);
      panel(g,x,2.65,z-.09,3.1,2.66,.08,glass);
      for(let j=-2;j<=2;j++) panel(g,x+j*.52,2.65,z-.16,j===0?.16:.05,2.74,.06,cream);
      for(let j=-1;j<=1;j++) panel(g,x,2.65+j*.66,z-.16,3.15,.05,.06,cream);
      panel(g,s*.72,1.6,z-.1,1.44,3.16,.19,cream);
      panel(g,s*.72,1.7,z-.21,1.26,2.68,.08,glass);
      panel(g,s*.19,1.34,z-.32,.07,.55,.1,silver);
    }
    if(market) {
      panel(g,0,4.19,z-.8,6,.19,2.1,cream);
      label(g,'SILO market',0,3.86,z-1.88,4.8,.79,'#573525','#ffce38');
    } else {
      label(g,'BIKE  BARN',0,3.78,z-.18,3.55,.61);
      for(const [r,d,c] of [[.85,.14,cream],[.69,.23,ash]]) cyl(g,r,r,d,0,6,z-.1,c,24).rotation.x=Math.PI/2;
      for(let j=-3;j<=3;j++) panel(g,0,6+j*.15,z-.24,1.22,.06,.08,cream);
    }
  }
  const hall=group('Silo',-308.5,345.1,Math.PI/2);
  barn(hall,10.2,60,5.6,3);
  for(const [name,x,z,w,d,h] of siloBlocks) collide(x,z,w,d,name,h);
  const wing=group('Silo west wing',-323,358);
  barn(wing,14,55,5.9,3.2);

  const tower=group('Ivy silo',-292.8,337.9);
  circle(siloTower.x,siloTower.z,siloTower.r,'SILO_TOWER',15);
  cyl(tower,3.1,3.15,11,0,5.5,0,shake,32);
  cyl(tower,3.81,3.81,.24,0,10.95,0,cedar,32);
  cyl(tower,.13,3.93,3.5,0,12.75,0,roof,32);
  cyl(tower,.05,.16,1.2,0,14.9,0,m.steel);
  panel(tower,.22,15.36,0,.57,.26,.07,black);
  const foliage=geo(new T.IcosahedronGeometry(1,0));
  for(let i=0;i<36;i++){
    const a=i*Math.PI/18,s=Math.sin(a),c=Math.cos(a);
    panel(tower,3.39*s,10.74,3.39*c,.12,.24,.87,cream).rotation.y=a;
    if(i%9===0) panel(tower,3.1*s,9.42,3.1*c,.95,1.55,.16,glass).rotation.y=a;
    const h=7.9+Math.sin(i*1.28)*.64;
    for(let j=0;j<8;j++){
      const tuft=new T.Mesh(foliage,(i+j*3)%5?ivy:leaf);
      tuft.scale.set(.62,.96,.62);
      tuft.position.set(s*3.1,.65+j*h/8,c*3.1);tower.add(tuft);
    }
  }
  // North entrance faces the cycle route. West of it the tower meets the eaves.
  const doors=group('Silo entrance',-284.6,340);
  panel(doors,-10,.01,-4,40,.09,8,m.concrete);
  panel(doors,0,.011,-8.8,4,.09,3,m.concrete);
  panel(doors,0,1.82,-.28,4.78,3.62,.28,cream);
  for(const s of [-1,1]){
    panel(doors,s*1.08,1.61,-.48,1.98,3.08,.17,glass);
    panel(doors,s*.26,1.52,-.61,.06,.73,.09,silver);
    for(let i=0;i<3;i++) panel(doors,s*1.08,1+i*.79,-.59,2,.06,.06,cream);
  }
  panel(doors,0,4.04,-1.26,6,.21,2.65,roof).rotation.x=-.12;
  label(doors,'THE  SILO',0,3.75,-2.61,4.05,.64);
  label(hall,'THE  SILO',0,3.9,-30.12,5,.8);
  const bike=group('ASUCD Bike Barn',-239.8,360.9);
  barn(bike,13.2,39.2,4.85,3.46);
  entry(bike,-19.66);

  // Parked bicycles along the apron, leaving the front doors clear.
  // Staggered courses of cedar shingles around the Bike Barn door and attic vent.
  for(let i=0;i<20;i++){
    const y=1.58+i*.3,half=6.54*Math.min(1,(8.31-y-.15)/3.46);
    for(let j=-11;j<=11;j++){
      const x=j*.59+(i%2)*.295;
      if(Math.abs(x)+.3>half || (y<4.22 && Math.abs(x)<5.99) || Math.hypot(x,y-6)<1.08) continue;
      panel(bike,x,y,-19.62,.577,.285,.055,(i+j)%3===0?cedar:shake);
    }
  }
  const tire=geo(new T.TorusGeometry(.335,.034,6,16));
  for(const side of [-1,1]) for(let i=0;i<6;i++){
    const x=side*(2.6+i*.82),z=-22.45+.22*(i%2);
    const color=[red,m.gold,m.navy,ivy][i%4];
    for(const end of [-1,1]){
      const wheel=new T.Mesh(tire,black);wheel.rotation.y=Math.PI/2;
      wheel.position.set(x,.39,z+end*.56);bike.add(wheel);
      panel(bike,x,.59,z+end*.31,.065,.068,.71,color).rotation.x=end*.67;
      panel(bike,x,.57,z+end*.54,.05,.9,.05,silver).rotation.x=-.16;
    }
    panel(bike,x,.77,z,.07,.07,1,color);
    panel(bike,x,1,z-.6,.55,.07,.07,black);
    panel(bike,x,.98,z+.48,.22,.07,.3,black);
  }
  for(const s of [-1,1]) collide(-239.8+s*4.65,338.45,4.8,1.96,'BARN_RACK',1);
  // A second bike corral fronts the Silo, clear of the tower and main door.
  const racks=group('Silo bicycle parking',-304,334.5);
  for(let j=0;j<9;j++){
    const x=j-4;
    for(const s of [-1,1]){
      const wheel=new T.Mesh(tire,black);
      wheel.rotation.y=Math.PI/2;
      wheel.position.set(x,.4,s*.54);racks.add(wheel);
      panel(racks,x,.61,s*.28,.056,.072,.7,j%2?red:m.navy).rotation.x=s*.7;
      panel(racks,x,.72,s*.54,.046,.76,.05,black);
    }
    panel(racks,x,.81,0,.06,.07,1.05,black);
    panel(racks,x,1.08,-.54,.57,.06,.06,silver);
    panel(racks,x,1.08,.54,.22,.07,.28,cedar);
  }
  collide(-304,334.5,8.5,1.9,'SILO_RACK',1.1);
  const yard=group('Truck court',-257,361);
  panel(yard,-2,.011,0,20,.09,44,m.concrete);
  panel(yard,-7,.008,-25.5,28,.092,7,m.concrete);
  panel(yard,9,.007,0,2.58,.085,44,m.concrete);
  for(const z of [-16,-4,6,16]){
    const x=-13.7;
    cyl(yard,.17,.25,4.3,x,2.15,z,cedar);
    for(let j=0;j<5;j++){
      const tuft=new T.Mesh(foliage,j%2?leaf:ivy);
      tuft.scale.set(2.58,2.44,2.7);
      tuft.position.set(x+1.48*Math.sin(j*1.26),5.3+.46*(j%3),z+1.52*Math.cos(j*1.26));yard.add(tuft);
    }
    circle(-257+x,361+z,.24,'SILO_SHADE_TREE',4);
  }
  panel(yard,16,.012,-23,16,.09,5.9,m.concrete);
  const vendors=["SHAH’S HALAL","NOODLES","TACOS","RICE BOWLS","GRILL","BOBA"];
  const colors=[silver,m.navy,red,m.pubGreen,m.gold,cedar];
  for(const side of [-1,1]){
    const z=side*11.4;
    for(const end of [-1,1]){
      panel(yard,end*2.36,5.7,z,5.02,.17,17.8,silver).rotation.z=-end*.31;
      for(let i=-8;i<=8;i++) panel(yard,end*2.36,5.82,z+i,5.02,.075,.055,m.steel).rotation.z=-end*.31;
      for(const j of [-8.3,-2.8,2.8,8.3]){
        panel(yard,end*4.17,2.55,z+j,.18,5.1,.18,cream);
        panel(yard,end*4.17,.41,z+j,.54,.78,.54,ash);
        panel(yard,end*3.55,4.53,z+j,.12,1.94,.15,cream).rotation.z=-end*.75;
        collide(-257+end*4.17,361+z+j,.54,.54,'CANOPY_POST',5);
      }
      panel(yard,end*4.16,5,z,.22,.28,17.8,cream);
    }
    for(const j of [-8.3,-2.8,2.8,8.3]) panel(yard,0,5,z+j,8.6,.17,.17,cream);
  }
  // The central gap gives access from the Bike Barn to both counters.
  truckOffsets.forEach((z,i)=>{
    const truck=group(vendors[i],-257.6,361+z,Math.PI/2);
    const put=(x,y,v,w,h,d,c)=>panel(truck,x,y,v,w,h,d,c);
    put(-.52,1.8,0,4.22,2.58,2.35,colors[i]);
    put(2.06,1.59,0,1.04,2.17,2.25,cream);
    put(2.07,2,0,1.06,.85,2.28,glass);
    put(2.56,1.01,0,.19,.32,2.36,m.steel);
    put(-.48,1,0,4.38,.26,2.39,i?cream:red);
    put(-.57,2,-1.19,3.25,1.21,.07,black);
    put(-.57,1.39,-1.39,3.6,.1,.56,silver);
    put(-.57,2.75,-1.55,3.62,.09,.89,i?cream:red).rotation.x=-.24;
    for(const j of [-1,1]){
      for(const z0 of [-1.13,1.13]) cyl(truck,.43,.43,.23,j*1.73,.49,z0,black).rotation.x=Math.PI/2;
      cyl(truck,.21,.21,.25,j*1.73,.49,-1.15,silver).rotation.x=Math.PI/2;
      put(j*.18-.14,1.6,-1.43,.13,.32,.12,j>0?red:m.gold);
    }
    // Service hatches, menu boards, task lights and stainless side trim.
    put(-.57,2.49,-1.25,3.16,.04,.08,cream);
    put(-1.86,1.94,-1.24,.56,.89,.055,cream);
    for(let j=0;j<5;j++) put(-1.86,2.2-j*.13,-1.28,.4,.047,.03,j?black:red);
    for(const k of [-1,1]){
      put(-.52+2.04*k,1.98,-1.19,.065,2.12,.06,silver);
      put(.46*k+.14,1.65,-1.3,.33,.39,.12,m.steel);
    }
    put(-.52,3.12,0,4.3,.12,2.44,cream);
    put(-.89,3.36,0,1.4,.42,1.06,m.steel);
    label(truck,vendors[i],-.52,3.42,-1.17,4.24,.79,i?'#18384c':'#ac2911',i?'#ffffff':'#ffe38a');
    collide(-257.6,361+z,2.4,5.25,'SILO_FOOD_TRUCK',3.6);
  });
  for(let i=0;i<4;i++){
    const z=346+i*10;
    const t=group('Picnic table',-267,z);
    panel(t,0,.86,0,1,.11,2.4,cedar);
    for(const s of [-1,1]){
      panel(t,s*.89,.52,0,.36,.12,2.4,cedar);
      panel(t,0,.37,s*.84,.65,.77,.17,black);
    }
    collide(-267,z,2.12,2.4,'PICNIC',.9);
  }
  const market=group('Silo Market',-268.7,415);
  barn(market,12.4,32,5.1,3.25);
  entry(market,-16.05,true);
  for(const [x,z,d] of [[-298,411,35],[-311,410,23]]) {
    const south=group('South Silo',x,z,x===-298?Math.PI/2:0);
    barn(south,x===-298?15:12,d,5,3);
  }
  panel(market,0,.011,-19.5,13,.095,7,m.concrete);
  panel(market,0,.01,-27,3.3,.085,8.1,m.concrete);
  for(const s of [-1,1]){
    panel(market,s*2.26,2,-16.29,.42,4,.2,cedar);
    panel(market,s*2.26,2,-16.4,.05,4,.04,black);
    panel(market,s*1.5,4.8,-16.07,2.76,1.15,.1,glass);
    for(let i=0;i<3;i++) panel(market,s*(.16+i*1.25),4.8,-16.15,.1,1.22,.08,cream);
  }
  // Outdoor seating under the west eave of South Silo.
  panel(market,-10.65,.002,-15.8,8.8,.09,6.9,m.concrete);
  for(const x of [-9,-13]){
    cyl(market,.055,.055,2.86,x,1.43,-16,m.steel);
    cyl(market,.95,.95,.13,x,.82,-16,ash);
    cyl(market,.14,1.84,.49,x,2.89,-16,x===-9?m.gold:cream,10);
    for(const s of [-1,1]) panel(market,x,.32,-16+s*1.2,1.4,.57,.37,cedar);
    collide(x-268.7,399,1.9,2.8,'MARKET_TABLE',.9);
  }
  const west=group('South Silo west',-320.9,410.5);
  barn(west,8,15,4,2.2);
  rockHall(group('Peter A. Rock Hall',-177.27,335,.221),panel,label,cyl,{cream,glass,ash,black,silver});
  const lobby=group('Chemistry west entrance',-186.1,382,.221);
  panel(lobby,-4.1,.014,0,9,.08,10,m.concrete);
  panel(lobby,-.46,1.72,0,.55,3.39,8.8,glass);
  panel(lobby,-1.22,3.44,0,3.36,.31,9.4,cream);
  for(let i=0;i<6;i++) panel(lobby,-4.24+i*.37,(i+1)*.076,0,.38,(i+1)*.152,8,ash);
  panel(lobby,-1.16,.456,0,2.19,.912,8,ash);
  for(let j=-2;j<=2;j++){
    panel(lobby,-.78,2,1.94*j,.11,2.42,.12,silver);
    if(j%2===0) panel(lobby,-2.25,2.11,1.94*j,.28,2.64,.28,cream);
  }
  for(const s of [-1,1]){
    panel(lobby,-3.32,1.4,s*3.84,2.64,.07,.07,black).rotation.z=.37;
    for(let i=0;i<2;i++) panel(lobby,-4.37+i*2.11,.61+i*.43,s*3.84,.07,1.1,.07,black);
  }
  const chemistry=group('Chemistry courtyard',-190,389,.221);
  panel(chemistry,0,.77,0,.38,1.54,4.9,ash);
  label(chemistry,'CHEMISTRY',-.22,1,0,4.6,.83,'#15395b','#fff3ce',-Math.PI/2);
  collide(-190,389,1.41,4.82,'CHEMISTRY_SIGN',1.54);
  designCenter(group('Engineering Student Design Center',shop.x,shop.z,shop.yaw),{panel,label,cyl,paint,mat,m});
  shopCollider();
  batchArchitecture(site,disposables);
}

function rockHall(g,panel,label,cyl,{cream,glass,ash,black,silver}) {
  const put=(x,y,z,w,h,d,c)=>panel(g,x,y,z,w,h,d,c);
  put(0,.018,-3.7,18,.086,6,ash);
  put(0,5.4,21.35,20.88,11.6,34.25,ash);
  put(0,11.4,19,21.38,.86,39,cream);
  put(0,11.88,20,20.64,.12,36,black);
  put(0,5.26,4.16,18.7,8.12,.2,glass);
  for(let i=0;i<10;i++) put(0,.078*(i+1),-1.1+i*.47,17,.156*(i+1),.48,ash);
  put(0,.78,3.8,20.86,1.56,1,ash);
  for(let i=-5;i<=5;i++) put(i*1.8,5.36,4,.12,7.73,.14,black);
  for(const y of [4.46,8.97]) put(0,y,3.97,18.5,.13,.23,silver);
  for(const x of [-10,-6,-2,2,6,10]) cyl(g,.28,.32,10.2,x,5.12,.28,cream,16);
  for(const s of [-1,1]){
    for(let i=0;i<3;i++) put(s*(.2+1.8*i),2.9,3.8,.08,.64,.16,cream);
    put(s*10,5.4,3,.9,10.8,2.4,cream);
    for(let i=0;i<11;i++) put(s*10.47,5.48,5+i*3,.25,10.96,.35,cream);
    put(s*10.48,9,20,.26,.99,29,glass);
  }
  put(0,10.18,.03,21.4,1.72,.62,cream);
  label(g,'PETER  A.  ROCK  HALL',0,10.18,-.3,12.6,1.23,'#e4dfcd','#35393d');
}
