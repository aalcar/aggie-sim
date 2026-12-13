// Match each GTFS leg to a connected sequence of surveyed streets. Only
// shared paths explicitly designated for buses are part of this graph.
export function matchRoutes(routes,roads) {
  const nodes=new Map();
  function node(x,z) {
    const key=x+','+z;
    if(!nodes.has(key)) nodes.set(key,{x,z,edges:[]});
    return nodes.get(key);
  }
  for(const {kind,points,traffic} of roads) {
    if(kind!=='road' && !traffic?.bus) continue;
    const dir=traffic?.direction??0;
    let prev=node(...points[0]);
    for(let i=1;i<points.length;i++) {
      const [a,b]=points[i-1],[x,z]=points[i];
      const n=Math.ceil(Math.hypot(x-a,z-b)/3);
      for(let j=1;j<=n;j++) {
        const next=j===n?node(x,z):node(a+(x-a)*j/n,b+(z-b)*j/n);
        if(dir>=0) prev.edges.push(next);
        if(dir<=0) next.edges.push(prev);
        prev=next;
      }
    }
  }
  const all=[...nodes.values()];
  function nearest([x,z]) {
    let best=Infinity,found;
    for(const p of all) {
      const d=(x-p.x)**2+(z-p.z)**2;
      if(d<best) {found=p;best=d;}
    }
    return found;
  }
  function deviation(p,line) {
    let best=Infinity;
    for(let i=1;i<line.length;i++) {
      const [x,z]=line[i-1],[a,b]=line[i],dx=a-x,dz=b-z;
      const t=Math.max(0,Math.min(1,((p.x-x)*dx+(p.z-z)*dz)/(dx*dx+dz*dz||1)));
      best=Math.min(best,(p.x-x-t*dx)**2+(p.z-z-t*dz)**2);
    }
    return best;
  }
  function path(start,end,line) {
    const cost=new Map([[start,0]]),prev=new Map(),open=new Set([start]);
    while(open.size) {
      let p,low=Infinity;
      for(const n of open) if((cost.get(n)??Infinity)<low) {p=n;low=cost.get(n)??Infinity;}
      if(p===end) {
        const result=[];
        while(p) {result.push([+p.x.toFixed(3),+p.z.toFixed(3)]);p=prev.get(p);}
        return result.reverse();
      }
      open.delete(p);
      for(const q of p.edges) {
        if((cost.get(q)??Infinity)<=low) continue;
        const d=deviation(q,line);
        if(d>45**2) continue;
        const next=low+Math.hypot(p.x-q.x,p.z-q.z)*(1+d/45);
        if(next<(cost.get(q)??Infinity)) {
          cost.set(q,next);prev.set(q,p);open.add(q);
        }
      }
    }
  }
  for(const r of routes) {
    const stops=r.at.map(i=>nearest(r.points[i]));
    const points=[],at=[0];
    for(let k=1;k<stops.length;k++) {
      const line=r.points.slice(r.at[k-1],r.at[k]+1);
      const leg=path(stops[k-1],stops[k],line);
      if(!leg || leg.length<2) throw Error('Disconnected '+r.line+' to stop '+r.ids[k]);
      const delta=Math.max(...line.map(([x,z])=>Math.sqrt(deviation({x,z},leg))));
      if(delta>20) throw Error(r.line+' diverges from GTFS by '+delta+'m');
      points.push(...leg.slice(k===1?0:1));
      at.push(points.length-1);
    }
    r.points=points;r.at=at;
  }
}
