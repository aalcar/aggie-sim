export const terminalIslands=[
  {x:-36,z:-199,yaw:.23,length:51,title:'MEMORIAL UNION'},
  {x:-18,z:-199,yaw:.23,length:40,title:'MU • EAST'},
  {x:-330,z:300,yaw:Math.PI/2,length:47,title:'SILO • HUTCHISON'},
];

// GTFS trips are clipped at the city model boundary, never joined across gaps.
export function service(data) {
  const stops=Object.entries(data.stops).map(([id,s])=>Object.assign({id}, s, {departures:[]}));
  const byId=new Map(stops.map(s=>[s.id,s]));
  const routes=data.routes.map(r=>{
    const distance=[0];
    for(let i=1;i<r.points.length;i++) {
      const [x,z]=r.points[i], [a,b]=r.points[i-1];
      distance.push(distance[i-1]+Math.hypot(x-a,z-b));
    }
    const route={...r,...data.lines[r.line],distance,stops:r.ids.map(id=>byId.get(id))};
    route.stops.slice(0,-1).forEach((stop,i)=>stop.departures.push({route,i}));
    return route;
  });
  function nearest(x,z,max=9) {
    let match;
    for(const stop of stops) {
      const d=Math.hypot(stop.x-x,stop.z-z);
      if(d<max && stop.departures.length) { match=stop; max=d; }
    }
    return match;
  }
  return {routes,stops,byId,nearest};
}

// Accelerate and brake over the first and last 15% of each stop interval.
export function journey(route,from,to) {
  const legs=[];
  let duration=0;
  for(let i=from;i<to;i++) {
    const start=route.distance[route.at[i]],end=route.distance[route.at[i+1]];
    const seconds=Math.max(3,(end-start)/36);
    legs.push({start,end,time:duration,seconds,i});
    duration+=seconds+(i+1<to?1.5:0);
  }
  function frame(elapsed) {
    const leg=legs.findLast(l=>elapsed>=l.time)??legs[0];
    const t=Math.max(0,Math.min(1,(elapsed-leg.time)/leg.seconds));
    const u=(t<.15?t*t/.3:t>.85?.85-(1-t)**2/.3:t-.075)/.85;
    const d=leg.start+u*(leg.end-leg.start);
    let j=route.at[leg.i]+1;
    while(j<route.at[leg.i+1] && route.distance[j]<=d) j++;
    const [x,z]=route.points[j-1],[a,b]=route.points[j];
    const f=(d-route.distance[j-1])/(route.distance[j]-route.distance[j-1]||1);
    return {x:x+(a-x)*f,z:z+(b-z)*f,yaw:Math.atan2(x-a,z-b),
      next:route.stops[leg.i+1],done:elapsed>=duration};
  }
  return {route,origin:route.stops[from],destination:route.stops[to],duration,frame};
}
