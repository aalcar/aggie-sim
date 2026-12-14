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

// Follow the front and rear axle stations through corners instead of
// snapping the entire 11 m body to each successive line segment.
export function coachPose(route,d) {
  function sample(s) {
    let lo=0,hi=route.points.length-1;
    while(hi-lo>1) {
      const mid=(lo+hi)>>1;
      if(route.distance[mid]<=s) lo=mid;
      else hi=mid;
    }
    const [x,z]=route.points[lo],[a,b]=route.points[hi];
    const f=(s-route.distance[lo])/(route.distance[hi]-route.distance[lo]);
    return [x+(a-x)*f,z+(b-z)*f];
  }
  const [x,z]=sample(d),[fx,fz]=sample(d+3.5),[rx,rz]=sample(d-3.5);
  return {x:(2*x+fx+rx)/4,z:(2*z+fz+rz)/4,yaw:Math.atan2(rx-fx,rz-fz)};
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
    return {...coachPose(route,d),
      next:route.stops[leg.i+1],done:elapsed>=duration,
      legIndex:leg.i,
      prevStop:route.stops[leg.i],
      legProgress:t,
      atStop:elapsed>=leg.time+leg.seconds,
      legEndElapsed:leg.time+leg.seconds};
  }
  return {route,origin:route.stops[from],destination:route.stops[to],duration,frame};
}
