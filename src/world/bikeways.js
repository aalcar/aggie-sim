// Preserve the surveyed way order. In east/south world coordinates the
// right-hand normal is (-dz, dx). Shared by gameplay and the aerial viewer.
export const pavement = {
  path:0x696961, street:0x525659, white:0xeceada, yellow:0xd2b66a, green:0x38865f,
};

function unit(a,b) {
  const dx=b[0]-a[0], dz=b[1]-a[1], l=Math.hypot(dx,dz)||1;
  return [dx/l,dz/l];
}

function sampleLinePoint(line, t) {
  const k = t * (line.length - 1), i = Math.min(Math.floor(k), line.length - 2);
  return line[i].map((n, j) => n + (line[i + 1][j] - n) * (k - i));
}

// Equal weight for the incoming and outgoing normals keeps lane width
// independent of survey node spacing. Limit miters at tight hairpins.
export function ribbonEdges(points,width,lateral=0) {
  const last=points.length-1;
  const loop=last>2 && points[0][0]===points[last][0] && points[0][1]===points[last][1];
  return points.map((p,i)=>{
    const before=points[i-1] || (loop?points[last-1]:null);
    const after=points[i+1] || (loop?points[1]:null);
    const a=before?unit(before,p):unit(p,after);
    const b=after?unit(p,after):a;
    let nx=-a[1]-b[1],nz=a[0]+b[0];
    const len=Math.hypot(nx,nz);
    if(len<.001) {nx=-b[1];nz=b[0];}
    else {
      const scale=Math.min(1.25,2/len)/len;
      nx*=scale;nz*=scale;
    }
    const edge=d=>[p[0]+nx*d,p[1]+nz*d];
    return [edge(lateral-width/2),edge(lateral+width/2)];
  });
}

// Index the incident road arms once. A simple way split has degree two
// and should not interrupt a painted line. Paths crossing a road do.
export function junctions(roads) {
  const nodes=new Map();
  for(const {kind,points,width} of roads) {
    if(kind!=='road' && kind!=='bike') continue;
    for(let i=0;i<points.length;i++) {
      const key=points[i].join(',');
      const node=nodes.get(key) || {arms:0,radius:0};
      node.arms+=i===0 || i===points.length-1 ? 1 : 2;
      node.radius=Math.max(node.radius,width/2+.9);
      nodes.set(key,node);
    }
  }
  return p=>{
    const node=nodes.get(p.join(','));
    return node && node.arms>2 ? node.radius : 0;
  };
}

// Paint only between junctions. Slice by length, keeping every intermediate
// vertex so a long stripe follows the same curves as its underlying pavement.
export function markStreet({points,width,kind,bikes},junction,stroke) {
  if(bikes?.circle || (kind!=='bike' && kind!=='road')) return;
  const path=kind==='bike';
  if(path && !bikes?.street) return;
  const distance=[0];
  for(let i=1;i<points.length;i++) {
    const [x,z]=points[i], [u,v]=points[i-1];
    distance.push(distance[i-1]+Math.hypot(x-u,z-v));
  }
  const last=points.length-1;
  function at(s) {
    let i=1;
    while(i<last && distance[i]<s) i++;
    const a=points[i-1],b=points[i];
    const t=(s-distance[i-1])/(distance[i]-distance[i-1]||1);
    return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  }
  function stripe(start,end,offset,w,color,layer=1) {
    const line=[at(start)];
    for(let i=1;i<last;i++) if(distance[i]>start+.02 && distance[i]<end-.02) line.push(points[i]);
    line.push(at(end));
    stroke(line,w,offset,color,layer);
  }
  const paintLine = line => stroke(line, .105, 0, 'white', 3);
  function symbol(s,side,offset,shared) {
    const center=at(s), a=unit(at(s-1),at(s+1));
    const p=(forward,right)=>[center[0]+side*a[0]*forward-a[1]*(offset+right),
      center[1]+side*a[1]*forward+a[0]*(offset+right)];
    if(!shared) paintLine([p(.18,0),p(1.14,0)]);
    for(const tip of shared?[.68,1.18]:[1.18]) paintLine([p(tip-.39,-.28),p(tip,0),p(tip-.39,.28)]);
    // Two wheels and a compact frame stencil, rotated with the lane.
    for(const x of [-.32,.32]) {
      const ring=Array.from({length:13},(_,j)=>p(-.8+.21*Math.cos(j*Math.PI/6),x+.21*Math.sin(j*Math.PI/6)));
      stroke(ring,.065,0,'white',3);
    }
    paintLine([p(-.8,-.32),p(-.37,-.13),p(-.8,.08),p(-.8,-.32)]);
    paintLine([p(-.8,.32),p(-.32,.16),p(-.32,.03)]);
    paintLine([p(-.37,-.13),p(-.5,.21)]);
  }
  let previousGap=junction(points[0]), start=previousGap;
  for(let i=1;i<=last;i++) {
    const gap=junction(points[i]);
    if(!gap && i<last) continue;
    const lo=distance[i]-gap;
    const length=lo-start;
    if(length>=2) {
      if(!path && !bikes?.oneWay && width>=6) stripe(start,lo,0,.12,'yellow');
      if(path && length>14) {
        for(let s=start+2;s<lo-4;s+=8) stripe(s,s+2.4,0,.09,'yellow');
      }
      for(const side of [-1,1]) {
        const mode=path?'shared':bikes?.[side===1?'right':'left'];
        if(!mode) continue;
        const shared=mode==='shared' || width<6.5;
        const offset=side*(shared?width*.25:width/2-.83);
        if(!shared) {
          stripe(start,lo,side*(width/2-1.58),.14,'white');
          if(mode==='buffered') stripe(start,lo,side*(width/2-1.94),.1,'white');
          const approach=side===1?gap:previousGap;
          if(approach && length>22) {
            const end=side===1?lo:start+6;
            stripe(end-6,end,offset,1.29,'green',2);
            symbol(end-3,side,offset,false);
          }
        }
        if(length>27) {
          const n=Math.ceil(length/65);
          for(let k=0;k<n;k++) symbol(start+(k+.5)*length/n,side,offset,shared);
        }
      }
    }
    previousGap=gap;
    start=distance[i]+gap;
  }
}

// At campus circles OSM traces entering and exiting traffic as separate
// ways. Both sit on one paved throat, with a yield line on the inbound side.
export function circleApproaches(roads,fill,stroke) {
  const rim=new Set();
  for(const r of roads) if(r.kind==='bike' && r.bikes?.circle) {
    for(const p of r.points) rim.add(p.join(','));
  }
  const pairs=new Map();
  for(const {kind,points,bikes} of roads) {
    if(kind!=='bike' || !bikes?.oneWay || bikes.circle) continue;
    const inbound=rim.has(points.at(-1).join(','));
    const line=inbound?points:points.toReversed();
    if(!rim.has(line.at(-1).join(',')) || rim.has(line[0].join(','))) continue;
    const key=line[0].join(',');
    const pair=pairs.get(key)||{};
    pair[inbound?'enter':'exit']=line;
    pairs.set(key,pair);
  }
  for(const {enter,exit} of pairs.values()) {
    if(!enter || !exit) continue;
    const [x,z]=enter.at(-1),[u,v]=exit.at(-1);
    if(Math.hypot(x-u,z-v)>11 || Math.hypot(x-enter[0][0],z-enter[0][1])>32) continue;
    const n=Math.max(enter.length,exit.length)-1;
    for(let i=0;i<n;i++) fill(sampleLinePoint(enter,i/n),sampleLinePoint(exit,i/n),sampleLinePoint(exit,(i+1)/n),sampleLinePoint(enter,(i+1)/n));
    const [dx,dz]=unit(enter.at(-2),[x,z]);
    const across=d=>[x-3.4*dx-d*dz,z-3.4*dz+d*dx];
    for(const d of [-.9,-.2,.5]) stroke([across(d),across(d+.43)],.22,0,'white',1);
  }
}

export function roadCap(road,width,crossing) {
  // A wider paved turn apron where Second narrows beside the storefronts.
  return crossing && (road.name==='2nd Street' || road.name==='C Street') ? 5.4 : width/2;
}

export function subdivide(rawPts) {
  // Subdivide long segments (~14m max) so ribbons conform cleanly across bridges & slopes
  const pts = [];
  for (let i = 0; i < rawPts.length; i++) {
    const p = Array.isArray(rawPts[i]) ? [Number(rawPts[i][0]), Number(rawPts[i][1])] : [Number(rawPts[i].x), Number(rawPts[i].z)];
    if (i === 0) {
      pts.push(p);
      continue;
    }
    const prev = pts[pts.length - 1];
    const dist = Math.hypot(p[0] - prev[0], p[1] - prev[1]);
    if (dist < .01) continue;
    const steps = Math.max(1, Math.ceil(dist / 14));
    for (let s = 1; s <= steps; s++) {
      const f = s / steps;
      pts.push([prev[0] + (p[0] - prev[0]) * f, prev[1] + (p[1] - prev[1]) * f]);
    }
  }
  return pts;
}
