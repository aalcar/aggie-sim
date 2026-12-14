// Local map metres from Esri World Imagery z17/21201, rows 50304–50309.
// Deck heights are estimates. The freeway stays at local grade. The three
// elevated surfaces are sampled independently so traffic can pass beneath.
export const crossings=[
  {name:'Russell Boulevard',x:-1618,z:-500,grade:.017,width:24,rise:6.6,run:146},
  {name:'West Village bike bridge',x:-1634,z:-208,grade:.032,width:4.7,rise:6.1,run:116},
  {name:'Hutchison Drive',x:-1654,z:565,grade:.021,width:27,rise:7,run:153}
];
function deck(b,u){
  const t=Math.max(0,Math.min(1,(b.run-Math.abs(u))/(b.run-34)));
  return .092+b.rise*t*t*(3-2*t);
}
export function crossingFloor(x,z,previousY=Infinity){
  if(x< -1820 || x> -1460) return 0;
  for(const b of crossings){
    const u=x-b.x,v=z-b.z-b.grade*u;
    const edge=Math.abs(v)-b.width/2;
    if(Math.abs(u)>b.run || edge>10) continue;
    const top=deck(b,u);
    // The two abutments retain the approaches. Only the span itself has
    // an open lower level, including the full shoulders on both sides.
    if(Math.abs(u)>=35) return Math.max(0,top-Math.max(0,edge)/1.35);
    if(edge<=0 && previousY>=top-.65) return top;
  }
  return 0;
}
const line=[[-1050,-1592],[-695,-1607],[-500,-1618],[-208,-1634],[20,-1640],[255,-1645],[565,-1654],[1050,-1669]];
export function freeway(z,v,y){
  const i=z>=1050?line.length-1:line.findIndex(([s])=>s>=z);
  const [t,x]=line[Math.max(1,i)],[s,a]=line[Math.max(1,i)-1];
  return [a+(z-s)*(x-a)/(t-s)+v,.062+y,z];
}

export const highwayRoads=[
  ...[-1,1].map(d=>({name:'SR 113',kind:'road',type:'road',width:20,
    points:line.map(([z,x])=>[x+14*d,z])})),
  ...crossings.map(b=>({name:b.name,kind:b.width<5?'bike':'road',type:b.width<5?'bike':'road',
    width:b.width,points:[-1,1].map(d=>[b.x+d*b.run,b.z+d*b.run*b.grade])}))
];

// Rails constrain a rider already on a deck. They never catch vehicles below.
export function guardDeck(body,radius){
  if(body.x< -1820 || body.x> -1460) return;
  for(const b of crossings){
    const u=body.x-b.x, v=body.z-b.z-b.grade*u;
    const edge=b.width/2-radius-.29;
    if(Math.abs(u)>b.run-2 || Math.abs(v)<edge || Math.abs(v)>b.width/2+.1) continue;
    const dy=body.y-deck(b,u);
    if(dy<-.57 || dy>1.5) continue;
    if((body.vz-body.vx*b.grade)*v<=0) continue;
    body.z=b.z+b.grade*u+Math.sign(v)*edge;
    body.vz=body.vx*b.grade;
  }
}

export function highwayMesh(T){
  const pos=[],colors=[];
  const asphalt=0x57595a,cement=0xb6afa2,white=0xfaf5dc,yellow=0xf2c045,iron=0x53686a;
  function quad(a,b,c,d,col){
    const rgb=new T.Color(col).toArray();
    for(const p of [a,b,c,a,c,d]){pos.push(...p);colors.push(...rgb);}
  }
  function band(pt,start,end,left,right,y,color,step=5){
    for(let i=start;i<end;i+=step){
      const j=Math.min(i+step,end);
      quad(pt(i,left,y),pt(j,left,y),pt(j,right,y),pt(i,right,y),color);
    }
  }
  function wall(pt,start,end,v,lo,hi,col,step=5){
    for(let i=start;i<end;i+=step){
      const j=Math.min(i+step,end);
      quad(pt(i,v,lo),pt(i,v,hi),pt(j,v,hi),pt(j,v,lo),col);
    }
  }
  band(freeway,-1050,1050,-29,29,-.036,0xb6a373);
  for(const d of [-1,1]){
    const stripe=(a,b,y,col)=>band(freeway,-1050,1050,a*d,b*d,y,col);
    stripe(4,24,0,0x827e76);
    stripe(6,21,.009,0xaaa69b);
    stripe(6,6.24,.027,yellow);
    stripe(20.7,21,.027,white);
    for(let z=-1047;z<1045;z+=12) for(const v of [11,16])
      band(freeway,z,z+3.7,d*v,d*(v+.18),.04,white);
    wall(freeway,-1050,1050,d*3.8,0,.61,cement);
    stripe(3.52,3.94,.61,0xdedacf);
  }
  // Curved interchange slip roads. Coordinates describe the pavement center.
  function ramp(nodes){
    const path=[];
    for(let i=1;i<nodes.length;i++){
      const a=nodes[i-1],b=nodes[i],p=nodes[i-2]??a,q=nodes[i+1]??b;
      for(let k=0;k<12;k++){
        const t=k/12;
        path.push(a.map((v,j)=>v+(b[j]-p[j])*t*(1-t)**2/2+(b[j]-v)*t*t*(3-2*t)-(q[j]-v)*t*t*(1-t)/2));
      }
    }
    path.push(nodes.at(-1));
    function point(i,v,h){
      const [x,z]=path[i],[a,b]=path[i-1]??path[i],[c,d]=path[i+1]??path[i];
      const k=v/Math.hypot(c-a,d-b);
      return [x+(d-b)*k,h+.086,z-(c-a)*k];
    }
    band(point,0,path.length-1,-3.5,3.5,0,asphalt,1);
    for(const d of [-1,1]) band(point,1,path.length-2,2.9*d,3.04*d,.02,white,1);
  }
  ramp([[-1622,-917],[-1634,-709],[-1647,-564],[-1655,-534],[-1693,-524],[-1722,-543],[-1718,-583],[-1689,-600],[-1654,-583],[-1644,-552],[-1643,-442],[-1649,-281]]);
  ramp([[-1628,-719],[-1705,-592],[-1768,-502]]);
  ramp([[-1649,-281],[-1661,-406],[-1690,-455],[-1741,-481],[-1766,-503]]);
  ramp([[-1594,-797],[-1587,-613],[-1569,-531],[-1515,-519],[-1472,-498]]);
  ramp([[-1472,-498],[-1524,-467],[-1571,-393],[-1616,-152]]);
  ramp([[-1662,47],[-1671,240],[-1696,344],[-1740,435],[-1808,562]]);
  ramp([[-1665,235],[-1674,406],[-1676,467],[-1675,513],[-1711,538],[-1748,519],[-1740,469],[-1699,457],[-1676,484],[-1680,693]]);
  ramp([[-1809,562],[-1731,595],[-1690,641],[-1680,864]]);
  ramp([[-1640,818],[-1635,630],[-1611,594],[-1562,595],[-1546,616],[-1577,659],[-1619,651],[-1634,618],[-1630,356]]);
  ramp([[-1637,888],[-1615,742],[-1554,647],[-1501,569]]);
  ramp([[-1501,568],[-1570,529],[-1619,427],[-1630,245]]);
  for(const b of crossings){
    const w=b.width/2,bike=w<4,l=-b.run,r=b.run;
    const pt=(u,v,y)=>[b.x+u,deck(b,u)+y,b.z+b.grade*u+v];
    band(pt,l,r,-w,w,0,bike?cement:asphalt,2);
    band(pt,-35,35,-w,w,-.86,0x8c867a);
    for(const d of [-1,1]){
      wall(pt,l,r,d*w,-.86,.59,cement,2);
      band(pt,l,r,d*(w-.38),d*w,.59,0xe1dbca,2);
      // Retaining banks slope down to grade on either side of the clear span.
      for(let i=35;i<r;i+=2){
        const a=d*i,c=d*Math.min(i+2,r);
        for(const side of [-1,1]){
          const edge=u=>[b.x+u,.01,b.z+b.grade*u+side*(w+deck(b,u)*1.35)];
          quad(pt(a,side*w,-.16),pt(c,side*w,-.16),edge(c),edge(a),0x988e62);
        }
      }
      // Concrete abutment caps the open end of the earthen approach.
      const u=35*d;
      quad(pt(u,-w,-b.rise),pt(u,w,-b.rise),pt(u,w,-.5),pt(u,-w,-.5),cement);
      for(const v of [-w*.77,0,w*.77]){
        const p=d*31;
        for(const k of [-1,1]){
          wall(pt,p-1,p+1,v+k,-b.rise,-.7,cement);
          quad(pt(p+k,v-1,-b.rise),pt(p+k,v+1,-b.rise),pt(p+k,v+1,-.7),pt(p+k,v-1,-.7),cement);
        }
      }
      for(let i=-65;i<=65;i+=3.25) wall(pt,i,i+.083,w*d,.55,2.17,iron);
      for(let h=.78;h<2.21;h+=.34) wall(pt,-65,65,w*d,h,h+.035,iron);
      if(!bike){
        band(pt,l,r,d*(w-2.65),d*(w-.47),.014,0x61867c,2);
        band(pt,l,r,d*(w-2.8),d*(w-2.62),.029,white,2);
        band(pt,l,r,d*.18,d*.33,.03,yellow,2);
        for(let i=l;i<r-4;i+=10) band(pt,i,i+3.6,d*4.8,d*5,.031,white,1);
      }
    }
  }
  // Green overhead guide boards face approaching drivers. The frame
  // sits outside the shoulders to keep both carriageways clear.
  const signs=[];
  /** @type {Array<[number, number, string]>} */
  const guides=[[-742,-1,'Russell Blvd'],[-327,1,'Russell Blvd'],[240,-1,'Hutchison Dr'],[901,1,'Hutchison Dr']];
  for(const [z,d,street] of guides){
    const x=freeway(z,d*14,0)[0];
    const canvas=document.createElement('canvas');
    canvas.width=512;canvas.height=160;
    const ctx=canvas.getContext('2d');
    if(!ctx) continue;
    ctx.fillStyle='#126049';ctx.fillRect(0,0,512,160);
    ctx.strokeStyle='#f5f5e8';ctx.lineWidth=5;ctx.strokeRect(4,4,504,152);
    ctx.textAlign='center';ctx.fillStyle='#ffffff';
    ctx.font='bold 38px sans-serif';ctx.fillText(d>0?'113   NORTH':'113   SOUTH',256,52);
    ctx.font='bold 49px sans-serif';ctx.fillText(street+'  ↗',256,121);
    const map=new T.CanvasTexture(canvas);
    map.colorSpace=T.SRGBColorSpace;
    const board=new T.Mesh(new T.PlaneGeometry(10.8,3.38),new T.MeshBasicMaterial({map}));
    board.position.set(x,8,z+d*.21);
    board.rotation.y=d===1?0:Math.PI;
    signs.push(board);
    const pole=x+d*12;
    for(const side of [-1,1]){
      quad([pole+.18,0,z+side*.17],[pole-.18,0,z+side*.17],[pole-.18,8,z+side*.17],[pole+.18,8,z+side*.17],iron);
      quad([pole+side*.18,0,z-.17],[pole+side*.18,0,z+.17],[pole+side*.18,8,z+.17],[pole+side*.18,8,z-.17],iron);
    }
    quad([pole,7.8,z],[x,7.8,z],[x,8.2,z],[pole,8.2,z],iron);
    quad([x-5.4,6.31,z],[x+5.4,6.31,z],[x+5.4,9.69,z],[x-5.4,9.69,z],0x808788);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  mesh.name='SR 113 and campus overcrossings';
  // All traffic shares one instanced mesh and the same centerline as the
  // pavement. One speed per lane preserves spacing through the overpasses.
  const paints=[0x486380,0xa73f36,0xdedbd0,0x37414b,0xb9bec1,0x556554];
  const count=108,parts=7;
  const cars=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),count*parts);
  cars.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const frame=new T.Object3D(),paint=new T.Color();
  function traffic(time){
    for(let i=0;i<count;i++){
      const d=i%2?1:-1,lane=Math.floor(i/2)%3;
      const z=((i*193+Math.sin(i)*28+(30-lane*2.4)*time)%2100-1050)*-d;
      const x=freeway(z,d*(8.5+lane*5),0)[0];
      const yaw=Math.atan(freeway(z+.1,0,0)[0]-freeway(z-.9,0,0)[0]);
      const van=lane===2 && i%5===0;
      let n=i*parts;
      function part(w,h,l,y,offset,col){
        frame.position.set(x+Math.sin(yaw)*offset,y,z+offset);
        frame.rotation.y=yaw;
        frame.scale.set(w,h,l);
        frame.updateMatrix();
        cars.setMatrixAt(n,frame.matrix);
        if(time===0) cars.setColorAt(n,paint.set(col));
        n++;
      }
      const body=paints[(i+Math.floor(i/6))%paints.length];
      part(1.89,.73,4.6,.75,0,body);
      part(1.69,van?1.34:.65,van?3.65:2.68,van?1.74:1.39,.19*d,0x354655);
      part(1.73,.12,van?3.72:2.69,van?2.43:1.74,.19*d,body);
      for(const end of [-1,1]){
        part(1.97,.46,.67,.326,end*1.45,0x242425);
        part(1.65,.18,.11,.86,end*2.31,end===d?0xb63025:0xffffd8);
      }
    }
    cars.instanceMatrix.needsUpdate=true;
  }
  traffic(0);
  cars.boundingSphere=new T.Sphere(new T.Vector3(-1638,0,0),1070);
  mesh.add(cars,...signs);
  return {mesh,traffic,dispose:()=>signs.forEach(board=>board.material.map.dispose())};
}
