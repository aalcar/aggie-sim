import * as THREE from 'three';
import {service,journey,terminalIslands} from './transit.js';

export async function createUnitrans(scene,terrain,bus) {
  const res=await fetch(new URL('../../data/unitrans.json',import.meta.url));
  if(!res.ok) throw Error('Unitrans feed '+res.status);
  const network=service(await res.json());
  const root=new THREE.Group();
  root.name='Unitrans';
  scene.add(root);
  const cube=new THREE.BoxGeometry(),paint=new THREE.MeshStandardMaterial({roughness:.65});
  const matrix=new THREE.Matrix4(),color=new THREE.Color();
  const labels=new Map();
  const plane=new THREE.PlaneGeometry();
  function sign(parent,text,w,h,y,bg='#ac1426',ink='#ffffff') {
    const key=text+bg;
    if(!labels.has(key)) {
      const c=document.createElement('canvas');
      c.width=512;c.height=128;
      const ctx=/** @type {CanvasRenderingContext2D} */(c.getContext('2d'));
      ctx.fillStyle=bg;ctx.fillRect(0,0,512,128);
      ctx.font='900 82px sans-serif';ctx.textAlign='center';ctx.fillStyle=ink;
      ctx.fillText(text,256,93,475);
      const map=new THREE.CanvasTexture(c);
      map.colorSpace=THREE.SRGBColorSpace;
      labels.set(key,new THREE.MeshBasicMaterial({map}));
    }
    const mesh=new THREE.Mesh(plane,labels.get(key));
    mesh.position.y=y;mesh.scale.set(w,h,1);
    parent.add(mesh);
    return mesh;
  }
  function boxes(parent,capacity) {
    const mesh=new THREE.InstancedMesh(cube,paint,capacity);
    mesh.count=0;
    parent.add(mesh);
    return (x,y,z,w,h,d,hex)=>{
      matrix.makeScale(w,h,d).setPosition(x,y,z);
      mesh.setMatrixAt(mesh.count,matrix);
      mesh.setColorAt(mesh.count++,color.set(hex));
    };
  }
  const pole=boxes(root,network.stops.length*3);
  const signs=[];
  for(const s of network.stops) {
    const y=terrain.getGroundHeight(s.x,s.z);
    pole(s.x,y+1.6,s.z,.1,3.2,.1,0x404651);
    pole(s.x,y+3,s.z,.96,.83,.12,0xe01c30);
    pole(s.x,y+2.3,s.z,.54,.56,.12,0xeae9d8);
    const board=sign(root,'UNITRANS',1.9,.55,y+3.55);
    board.position.set(s.x,y+3.55,s.z);
    signs.push(board);
  }
  // Howard Way's long north/south islands tilt east at their south end.
  // The Hutchison loop has an east/west island below Haring Hall.
  function island(x,z,yaw,length,title) {
    const group=new THREE.Group();
    root.add(group);
    group.position.set(x,terrain.getGroundHeight(x,z),z);
    group.rotation.y=yaw;
    const box=boxes(group,80);
    box(0,.08,0,4.1,.16,length,0xcbbda5);
    for(const side of [-1,1]) box(1.85*side,.17,0,.23,.025,length,0xffc233);
    for(const offset of [-length*.28,0,length*.28]) {
      box(0,3.35,offset,4,.22,8.5,0x405665);
      box(0,3.15,offset,3.7,.12,7.7,0xffefc4);
      for(const k of [-1,1]) {
        box(0,1.7,offset+3.6*k,.18,3.2,.18,0x303942);
        box(.74*k,.61,offset,.55,.15,4.5,0x906245);
        box(.48*k,.91,offset,.12,.66,4.5,0x815233);
        for(const end of [-1,1]) box(.74*k,.37,offset+end*1.9,.35,.5,.13,0x303942);
      }
    }
    for(const k of [-1,1]) {
      const board=sign(group,title,7.6,1.25,3.93);
      board.rotation.y=k*Math.PI/2;
      board.position.x=k*1.94;
    }
  }
  for(const {x,z,yaw,length,title} of terminalIslands) island(x,z,yaw,length,title);

  function coach() {
    const model=new THREE.Group();
    root.add(model);
    const box=boxes(model,55);
    const red=0xd51d2d,glass=0x152733;
    box(0,1.72,0,2.5,2.67,11,red);
    box(0,2.11,0,2.53,1.26,11.04,glass);
    box(0,3.1,0,2.5,.17,11,0xeee3c8);
    box(0,3.32,1.4,1.78,.29,4.5,0xb9bcc1);
    box(0,.48,0,2.54,.23,11.1,0x303542);
    for(const k of [-1,1]) {
      box(1.27*k,1.38,0,.05,.12,11,0xffcb49);
      for(let j=-5;j<=5;j++) box(1.28*k,2.1,j,.05,1.28,.09,red);
      for(const z of [-3.4,3.4]) {
        const tire=new THREE.Mesh(tireGeo,rubber);
        tire.position.set(k*1.17,.54,z);
        tire.rotation.z=Math.PI/2;
        model.add(tire);
        box(k*1.36,.54,z,.05,.39,.39,0xb1ac9b);
      }
      box(k*.87,.95,-5.52,.42,.19,.06,0xffffdc);
      box(k*.95,.92,5.52,.26,.28,.06,0xff4823);
      const name=sign(model,'UNITRANS',3.25,.65,.95);
      name.position.x=k*1.29;name.rotation.y=k*Math.PI/2;
    }
    for(const z of [-4.45,.8]) box(-1.3,1.55,z,.08,2.36,1.12,glass);
    const displays=[-1,1].map(k=>{
      const panel=sign(model,'A',1.85,.52,2.62,'#13191b','#ffcc52');
      panel.position.z=k*5.55;
      if(k<0) panel.rotation.y=Math.PI;
      return panel;
    });
    let current='';
    return (frame,line)=>{
      model.visible=Boolean(frame);
      if(!frame) return;
      if(current!==line) {
        current=line;
        const template=sign(model,line,1,1,0,'#13191b','#ffcc52');
        model.remove(template);
        for(const d of displays) d.material=template.material;
      }
      model.position.set(frame.x,terrain.getGroundHeight(frame.x,frame.z),frame.z);
      model.rotation.y=frame.yaw;
    };
  }
  const tireGeo=new THREE.CylinderGeometry(.53,.53,.37,14),rubber=new THREE.MeshStandardMaterial({color:0x16191a});
  const passenger=coach();
  passenger(null,'');
  // Stagger city traffic. Each physical coach alternates outbound and inbound.
  const fleet=[...new Set(network.routes.map(r=>r.line))].map((line,i)=>{
    const runs=network.routes.filter(r=>r.line===line).map(r=>journey(r,0,r.ids.length-1));
    return {line,runs,place:coach(),index:0,time:-(i%6)*3+i%3};
  });
  let riding='',next='';
  const planner=createPlanner(network,bus);
  const off=bus.on('unitrans:motion',f=>{
    riding=f?.line??'';
    passenger(f,riding);
    if(f && next!==f.next.id) bus.emit('toast',{text:riding+' · Next stop · '+f.next.name,tone:'info'});
    next=f?.next.id??'';
  });
  return {...network,update(dt,p){
    for(const s of signs) {
      s.visible=Math.hypot(p.x-s.position.x,p.z-s.position.z)<100;
      if(s.visible) s.rotation.y=Math.atan2(p.x-s.position.x,p.z-s.position.z);
    }
    const occupied=[];
    for(const vehicle of fleet) {
      vehicle.time+=dt;
      const run=vehicle.runs[vehicle.index];
      if(vehicle.time>run.duration+5) {
        vehicle.index=(vehicle.index+1)%vehicle.runs.length;
        vehicle.time=-5;
      }
      const f=run.frame(Math.max(0,vehicle.time)),d=Math.hypot(f.x-p.x,f.z-p.z);
      const show=d<250 && vehicle.line!==riding && (!riding||d>15) &&
        !occupied.some(a=>Math.hypot(f.x-a.x,f.z-a.z)<12);
      if(show) occupied.push(f);
      vehicle.place(show?f:null,vehicle.line);
    }
  },dispose(){
    planner();off();scene.remove(root);
    root.traverse(o=>{if(o.isInstancedMesh)o.dispose();});
    for(const mat of labels.values()){mat.map.dispose();mat.dispose();}
    for(const item of [paint,cube,plane,rubber,tireGeo])item.dispose();
  }};
}

// The stop's departure board doubles as a route finder away from a platform.
function createPlanner(network,bus) {
  const panel=document.createElement('dialog');
  panel.id='unitrans-board';
  panel.style.cssText='margin:auto;width:min(92vw,460px);max-height:85dvh;overflow:auto;background:#102334;color:#f5f7fa;border:1px solid #516675;border-radius:20px;padding:20px;font:15px system-ui;pointer-events:auto';
  document.body.append(panel);
  const add=(tag,text)=>{
    const el=document.createElement(tag);
    el.textContent=text;
    panel.append(el);
    return el;
  };
  function button(text,action,accent='#263f53') {
    const el=add('button',text);
    el.type='button';
    el.style.cssText='display:block;width:100%;margin:7px 0;padding:12px;border:0;border-radius:10px;text-align:left;font:600 15px system-ui;cursor:pointer;color:white;background:'+accent;
    el.onclick=action;
  }
  function close() {
    panel.close();
    bus.emit('ui:modalOpen',{open:false});
  }
  panel.oncancel=e=>{e.preventDefault();close();};
  panel.onkeydown=e=>e.stopPropagation();
  function pin(stop) {
    close();
    bus.emit('gps:pin',{id:'unitrans-'+stop.id,name:stop.name,x:stop.x,z:stop.z});
    bus.emit('toast',{text:'GPS · '+stop.name,tone:'info'});
  }
  function show(stop) {
    panel.replaceChildren();
    const heading=add('div','UNITRANS     /     DAVIS');
    heading.style.cssText='font-weight:850;letter-spacing:2px;color:#ffb544;margin-bottom:10px';
    add('h2',stop?.name??'Find a bus stop');
    add('p',stop?'Choose a line and your stop.':'Set a GPS pin, then use E or Interact at the stop.');
    if(!stop) {
      button('Memorial Union  ·  Howard Way',()=>pin(network.byId.get('22273')),'#a62238');
      button('Silo  ·  Hutchison Drive',()=>pin(network.byId.get('22256')),'#a62238');
    }
    const choices=stop?stop.departures:network.routes.map(route=>({route,i:0}));
    const select=add('select','');
    select.setAttribute('aria-label','Unitrans line and direction');
    select.style.cssText='width:100%;margin:12px 0;padding:12px;font-size:16px;background:#fff;color:#162637;border-radius:8px';
    for(const {route} of choices) select.add(new Option(route.line+' → '+route.stops.at(-1).name));
    const map=add('canvas','');
    map.width=700;map.height=350;map.style.cssText='width:100%;background:#0a1926;border-radius:12px';
    const results=add('div','');
    function draw() {
      results.replaceChildren();
      const {route,i}=choices[select.selectedIndex];
      const ctx=map.getContext('2d');
      ctx.clearRect(0,0,700,350);
      const project=([x,z])=>[350+x*.17,158+z*.165];
      for(const r of [...network.routes,route]) {
        ctx.beginPath();
        for(const pt of r.points)ctx.lineTo(...project(pt));
        ctx.strokeStyle=r===route?route.color:'#324858';
        ctx.lineWidth=r===route?7:2;
        ctx.stroke();
      }
      for(const [j,s] of route.stops.entries()) {
        ctx.fillStyle=stop===s?'#ffbb50':'white';
        ctx.beginPath();ctx.arc(...project([s.x,s.z]),7,0,Math.PI*2);ctx.fill();
        if(j<(stop?i+1:0))continue;
        const ride=stop?journey(route,i,j):null;
        const el=document.createElement('button');
        el.textContent=ride?'Ride · '+s.name+' · '+Math.ceil(ride.duration)+'s':'Pin · '+s.name;
        el.style.cssText='width:100%;text-align:left;background:#203749;color:white;padding:12px;margin:5px 0;border:0;border-radius:6px;font:600 14px system-ui;cursor:pointer;border-left:5px solid '+route.color;
        el.onclick=()=>{
          if(!ride) return pin(s);
          close();
          bus.emit('unitrans:board',ride);
        };
        results.append(el);
      }
    }
    select.onchange=draw;
    draw();
    add('small','On-demand rides · Mapped sections only · Unitrans GTFS');
    button('Close',close);
    panel.scrollTop=0;
  }
  const off=bus.on('unitrans:open',stop=>{
    if(panel.open)return;
    show(stop);
    panel.showModal();
    bus.emit('ui:modalOpen',{open:true});
  });
  return ()=>{if(panel.open)close();panel.remove();off();};
}
