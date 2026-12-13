import {matchRoutes} from './match-unitrans.mjs';
// node tools/build-unitrans.mjs Unitrans_GTFS.zip
// Obtain the official feed from https://unitrans.ucdavis.edu/gtfs
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {latLonToWorld} from '../contracts/WORLD_CONTRACT.js';

function rows(table) {
  const data=execFileSync('unzip',['-p',process.argv[2],table+'.txt'],{encoding:'utf8',maxBuffer:32e6});
  const [header,...lines]=data.trim().split(/\r?\n/);
  const fields=header.split(',');
  return lines.map(line=>{
    const values=line.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(v=>v.replace(/^"|"$/g,'').replaceAll('""','"'));
    if(values.length!==fields.length) throw Error('Invalid GTFS row '+line);
    return Object.fromEntries(fields.map((key,i)=>[key,values[i]]));
  });
}
const [west,south,east,north]=JSON.parse(readFileSync(new URL('../data/davis.json',import.meta.url),'utf8')).bbox;
function point(lat,lon) {
  const {x,z}=latLonToWorld(Number(lat),Number(lon));
  return [Number(x.toFixed(1)),Number(z.toFixed(1))];
}
const stops={};
for(const s of rows('stops')) {
  const {stop_lat:lat,stop_lon:lon}=s;
  if(lat>south && lat<north && lon>west && lon<east) {
    const [x,z]=point(lat,lon);
    stops[s.stop_id]={x,z,name:s.stop_name};
  }
}
// The 5th & G stop pin falls inside the adjacent storefront. Use the
// south curb of the eastbound GTFS alignment for boarding and alighting.
Object.assign(stops['22028'],{x:858,z:-622});
const shapes={},times={},lines={};
for(const r of rows('routes')) lines[r.route_id]={name:r.route_long_name,color:'#'+r.route_color};
for(const s of rows('shapes')) (shapes[s.shape_id]??=[])[Number(s.shape_pt_sequence)]=point(s.shape_pt_lat,s.shape_pt_lon);
for(const s of rows('stop_times')) (times[s.trip_id]??=[])[Number(s.stop_sequence)]=s.stop_id;

// Project each stop onto its trip shape in travel order, including loop routes.
function project(line,stop,min) {
  let best=Infinity,index=0;
  for(let i=Math.floor(min);i<line.length-1;i++) {
    const [x,z]=line[i],[a,b]=line[i+1],u=a-x,v=b-z;
    const t=Math.max(0,Math.min(1,((stop.x-x)*u+(stop.z-z)*v)/(u*u+v*v||1)));
    const distance=Math.hypot(x+t*u-stop.x,z+t*v-stop.z);
    if(i+t>=min && distance<best) {best=distance;index=i+t;}
  }
  const [x,z]=line[Math.floor(index)],[a,b]=line[Math.ceil(index)],t=index%1;
  if(best>75) throw Error('Stop off route '+stop.name+' '+best);
  return {index,pt:[Number((x+t*(a-x)).toFixed(1)),Number((z+t*(b-z)).toFixed(1))]};
}
const routes=[],seen=new Set();
const nw=latLonToWorld(north,west),se=latLonToWorld(south,east);
for(const trip of rows('trips')) {
  const ids=times[trip.trip_id].filter(Boolean);
  const key=trip.shape_id+ids.join(',');
  if(seen.has(key)) continue;
  seen.add(key);
  const line=shapes[trip.shape_id].filter(Boolean);
  let prev,run;
  for(const id of ids) {
    if(!stops[id]) {prev=run=null;continue;}
    const current=project(line,stops[id],prev?.index??0);
    if(prev) {
      const via=line.slice(Math.floor(prev.index)+1,Math.ceil(current.index));
      if(via.some(([x,z])=>x<nw.x||x>se.x||z<nw.z||z>se.z)) run=null;
      else {
        if(!run) {
          run={line:trip.route_id,ids:[prev.id],points:[prev.pt],at:[0]};
          routes.push(run);
        }
        run.points.push(...via,current.pt);
        run.ids.push(id);
        run.at.push(run.points.length-1);
      }
    }
    prev={id,...current};
  }
}
const unique=routes.filter((r,i)=>!routes.some((s,j)=>s.line===r.line &&
  (s.ids.length>r.ids.length||s.ids.length===r.ids.length&&j<i) && s.ids.join(',').includes(r.ids.join(','))));
const used=new Set(unique.flatMap(r=>r.ids));
for(const id of Object.keys(stops)) if(!used.has(id)) delete stops[id];
const missing=Object.keys(lines).filter(k=>!unique.some(r=>r.line===k));
if(missing.length) throw Error('Missing routes '+missing);
// Match the sparse GTFS shapes to the service driveways in davis_chunks.
// Some trips (notably A outbound) start on Howard Way across the island
// from their actual boarding stop. Preserve the platform and loop direction.
const entry=[[-74.6,-300.9],[-63.5,-253.3],[-60.7,-238.2],[-56,-236],[-48.1,-236],[-37.9,-237.7]];
const main=[[-33.9,-227.8],[-29.1,-216.2],[-26.9,-202.7],[-23.7,-188]];
const eastLane=[[-25,-240],[-21.5,-238],[-15,-218.6],[-10.9,-201.3],[-8.6,-191]];
const exitDrive=[[-57.8,-217],[-59.5,-225.2],[-60.7,-238.2],[-63.5,-253.3],[-74.6,-300.9]];
const loop=[[-17.5,-159.4],[-26.7,-156.7],[-33.9,-155.1],[-37.6,-155],[-41.3,-156.4],[-44.3,-159.5],[-46.2,-163.9],[-52.5,-192.1],[-57.8,-217]];

const outbound={
  22273:[main.at(-1),...loop,...exitDrive.slice(1)],
  22274:[eastLane.at(-1),[-4.7,-173.4],[-4.5,-170.3],[-4.8,-167.4],[-6.8,-164.5],[-10.6,-162],...loop,...exitDrive.slice(1)],
  22272:exitDrive,
};
const inbound={
  22273:[...entry,...main],
  22274:[...entry,...eastLane],
  22272:[...entry,...main,...loop],
  22167:[...entry,...eastLane.slice(0,2),[-19,-231]],
};
// The W and VL shapes omit the first stretch of the terminal drive.
const haring=[[-364,291],[-381,294.9],[-384,296.2],[-386.6,298.8],[-388.3,301.6],[-389,308],[-386,312],[-342.9,312.3],[-292.1,312.6]];
// Keep the marker poles off the driving lane and on the boarding islands.
Object.assign(stops['22272'],{x:-52,z:-217});
Object.assign(stops['22273'],{x:-30,z:-188});
Object.assign(stops['22274'],{x:-14,z:-191});
for(const r of unique) {
  const start=outbound[r.ids[0]],end=inbound[r.ids.at(-1)];
  if(start) {
    const i=r.points.findIndex(p=>p[1]<-301);
    if(i<1||i>r.at[1]) throw Error('Check Howard Way departure '+r.line);
    r.points.splice(0,i,...start);
    r.at=r.at.map((idx,k)=>k?idx+start.length-i:0);
  }
  if(end) {
    const i=r.points.findLastIndex(p=>p[1]<-301)+1;
    if(i<=r.at.at(-2)) throw Error('Check Howard Way arrival '+r.line);
    r.points.splice(i,r.points.length-i,...end);
    r.at[r.at.length-1]=r.points.length-1;
  }

  if(r.ids[0]==='22256' && r.points[0][0]<-320) {
    r.points.unshift([-313.2,309.5]);
    r.at=r.at.map((idx,k)=>k?idx+1:0);
  }
  if(r.ids[0]==='22258' && r.points[0][0]>-350) {
    const i=r.points.findIndex(p=>p[0]>-280);
    if(i<1||i>r.at[1]) throw Error('Check Haring Hall departure '+r.line);
    r.points.splice(0,i,...haring);
    r.at=r.at.map((idx,k)=>k?idx+haring.length-i:0);
  }
  if(r.ids.at(-1)==='22258' && r.points.at(-1)[0]>-350) {
    r.points.push(haring[0]);
    r.at[r.at.length-1]++;
  }

  // Between E and F the simplified shape clips the simulated cafe.
  // Anchor both directions to Second Street's mapped asphalt here.
  for(let i=r.points.length-1;i>0;i--) {
    const [x,z]=r.points[i-1],[a,b]=r.points[i];
    if((x-785)*(a-785)>=0) continue;
    const crossing=z+(b-z)*(785-x)/(a-x);
    if(Math.abs(crossing+163)>9) continue;
    const via=[[770,-160.5],[796,-166.5]];
    if(x>a) via.reverse();
    r.points.splice(i,0,...via);
    r.at=r.at.map(idx=>idx>=i?idx+via.length:idx);
  }
}
const streets=JSON.parse(readFileSync(new URL('../data/davis_chunks.json',import.meta.url),'utf8'));
matchRoutes(unique,streets.roads);
const version=rows('feed_info')[0].feed_version;
writeFileSync(new URL('../data/unitrans.json',import.meta.url),JSON.stringify({
  source:'https://unitrans.ucdavis.edu/gtfs',version,lines,stops,routes:unique,
}));
console.log(version,Object.keys(lines).length,'lines',unique.length,'patterns',used.size,'stops');
