// node tools/fetch_davis_osm.mjs [local OSM map.json]
import { readFile, writeFile } from 'node:fs/promises';
import { latLonToWorld } from '../contracts/WORLD_CONTRACT.js';

const bbox = [-121.766,38.532,-121.733,38.550];
const source = 'https://api.openstreetmap.org/api/0.6/map.json?bbox=' + bbox;
const { elements } = process.argv[2]
  ? JSON.parse(await readFile(process.argv[2], 'utf8'))
  : await (await fetch(source)).json();
const nodes = new Map(), ways = new Map();
/** @type {{ bbox: any, source: any, credit: string, buildings: any[], paths: any[], areas: any[], trees: number[][] }} */
const map = { bbox, source, credit: '© OpenStreetMap contributors, ODbL https://www.openstreetmap.org/copyright',
  buildings: [], paths: [], areas: [], trees: [] };
for (const e of elements) {
  if (e.type === 'way') ways.set(e.id,e);
  if (e.type !== 'node') continue;
  const {x,z} = latLonToWorld(e.lat,e.lon);
  const point = [Number(x.toFixed(1)), Number(z.toFixed(1))];
  nodes.set(e.id,point);
  if (e.tags?.natural === 'tree') map.trees.push(point);
}
function points(ids) {
  return ids.map(id => nodes.get(id)).filter((p,i,a) => !i || p !== a[i-1]);
}
function building(t, outer, holes = []) {
  if (outer[0] !== outer.at(-1) || outer.length < 4) return;
  const levels = Number(t['building:levels']) || ({university:3, apartments:2, commercial:2, dormitory:4}[t.building] || 1);
  const height = Number(t.height) || levels * 3.6;
  map.buildings.push([Number(height.toFixed(1)), t.name || '', points(outer.slice(1)), holes]);
}
// Stitch split perimeter ways before triangulating courtyards.
for (const e of elements) {
  if (e.type !== 'relation' || !e.tags?.building) continue;
  const rings = role => e.members.filter(m => m.role === role).map(m => ways.get(m.ref)?.nodes);
  const parts = rings('outer'), inner = rings('inner');
  if (![...parts,...inner].every(Boolean)) continue;
  const loop = [...parts.pop()];
  while (parts.length) {
    const end = loop.at(-1);
    const index = parts.findIndex(a => a[0] === end || a.at(-1) === end);
    if (index < 0) break;
    const [a] = parts.splice(index,1);
    loop.push(...(a[0] === end ? a : a.toReversed()).slice(1));
  }
  building(e.tags, loop, inner.map(a => points(a.slice(1))));
}
// Clip each segment parametrically. Start a new line after leaving the map.
const min = latLonToWorld(bbox[3],bbox[0]), max = latLonToWorld(bbox[1],bbox[2]);
// OSM left/right are relative to the way's original node order.
function bikeway(t,kind) {
  const oneWay=t.oneway==='yes' || t.oneway==='1' || t.oneway==='-1';
  const circle=Boolean(t.junction?.includes('roundabout'));
  if(kind==='bike') return {oneWay,circle,street:t.cyclestreet==='yes'};
  if(kind!=='road') return;
  if(t.highway.startsWith('motorway') || t.bicycle==='no') return false;
  const side=key=>{
    const value=t['cycleway:'+key] ?? t['cycleway:both'] ??
      (oneWay && key===(t.oneway==='-1'?'right':'left') ? undefined : t.cycleway);
    if(value==='shared_lane') return 'shared';
    if(value==='lane') return t['cycleway:'+key+':buffer'] || t['cycleway:both:buffer'] ? 'buffered' : 'lane';
    return undefined;
  };
  const left=side('left'),right=side('right');
  if(oneWay || circle || left || right) return {left,right,oneWay,circle};
}

function paths(kind,line,name,bikes,traffic) {
  let part;
  for (let i=1;i<line.length;i++) {
    const [x,z] = line[i-1], [u,v] = line[i];
    let start = 0, end = 1;
    for (const [origin,delta,lo,hi] of [[x,u-x,min.x,max.x],[z,v-z,min.z,max.z]]) {
      if (!delta) {
        if (origin<lo || origin>hi) end = -1;
        continue;
      }
      const a = (lo-origin)/delta, b = (hi-origin)/delta;
      start = Math.max(start,Math.min(a,b));
      end = Math.min(end,Math.max(a,b));
    }
    if (start>=end) { part = null; continue; }
    const at = t => [Number((x+t*(u-x)).toFixed(1)), Number((z+t*(v-z)).toFixed(1))];
    if (!part || start>0) {
      part = [at(start)];
      map.paths.push(traffic ? [kind,part,name||'',bikes??null,traffic] : bikes!==undefined ? [kind,part,name||'',bikes] : name && kind==='road' ? [kind,part,name] : [kind,part]);
    }
    part.push(at(end));
    if (end<1) part = null;
  }
}
for (const {tags:t = {},nodes:ids} of ways.values()) {
  if (t.building && t.building !== 'no') building(t, ids);
  const area = t.natural === 'water' ? 'water' :
    ['pitch','park','common','garden'].includes(t.leisure) || t.landuse === 'grass' ? 'grass' :
    t.amenity === 'parking' ? 'parking' : null;
  if (area && ids[0] === ids.at(-1)) map.areas.push([area,points(ids.slice(1))]);
  // Retain the Richards underpass centerline in the flat street model.
  if ((t.tunnel && t.name!=='Richards Boulevard') || t.highway === 'construction') continue;
  const kind = t.railway === 'rail' ? 'rail' : t.waterway === 'stream' ? 'stream' :
    t.highway === 'cycleway' ? 'bike' :
    ['footway','path','steps','pedestrian','platform'].includes(t.highway) ? 'walk' :
    ['service','track'].includes(t.highway) ? 'service' : t.highway ? 'road' : null;
  const bus=(t.highway==='service' && t.name==='Hutchison Drive') || ['yes','designated'].includes(t.bus) || t.psv==='yes';
  const direction=t.oneway==='-1'?-1:t.oneway==='yes'||t.junction==='roundabout'?1:0;
  const traffic=(kind==='bike'?bus:(kind==='road'||kind==='service')&&(bus||direction))
    ? {bus,direction}:undefined;
  if (kind) paths(kind,points(ids),t.name,bikeway(t,kind),traffic);
}
if (!map.buildings.length || !map.paths.length) throw Error('Missing map features');
await writeFile(new URL('../data/davis.json',import.meta.url),JSON.stringify(map));
