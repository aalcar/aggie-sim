import {circleApproaches,junctions,markStreet,pavement,ribbonEdges} from './bikeways.js';
import * as THREE from 'three';
import { STYLE_GUIDE } from '../../contracts/STYLE_GUIDE.js';

const p = STYLE_GUIDE.palette;
const routes = {
  stream: [9, .045, p.arboretumWater], road: [8, .08, p.asphaltRoad],
  service: [4, .07, p.concreteShadow], walk: [2, .095, p.stuccoTrim],
  bike: [3, .105, pavement.path], rail: [3, .12, p.cowSpotBlack],
};

const corner = ([x, z]) => [x, .102, z];

// Batch opaque triangles by surface so the overview stays inexpensive.
export function buildDavis(map) {
  const world = new THREE.Group();
  world.userData.bbox = map.bbox;
  const colors = new Map();
  const material = new THREE.MeshStandardMaterial({ vertexColors:true, side:THREE.DoubleSide });
  let positions = [], rgb = [];
  function triangle(a,b,c,hex) {
    if (!colors.has(hex)) colors.set(hex,new THREE.Color(hex).toArray());
    const color = colors.get(hex);
    positions.push(...a,...b,...c);
    rgb.push(...color,...color,...color);
  }
  function quad(a,b,c,d,color) {
    triangle(a,b,c,color);
    triangle(a,c,d,color);
  }
  function flush(name) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry,material);
    mesh.name = name;
    world.add(mesh);
    positions = [];
    rgb = [];
  }
  function surface(outline,holes,y,color) {
    const rings = [outline,...holes].map(r => r.map(([x,z]) => new THREE.Vector2(x,-z)));
    const faces = THREE.ShapeUtils.triangulateShape(rings[0],rings.slice(1));
    const verts = rings.flat().map(v => [v.x,y,-v.y]);
    for (const [a,b,c] of faces) triangle(verts[a],verts[b],verts[c],color);
  }
  quad([-3500,0,-3000],[-3500,0,3000],[3500,0,3000],[3500,0,-3000],p.yoloStucco);
  for (const [type,ring] of map.areas) {
    const [height,color] = {
      grass:[.015,p.yoloTurf], water:[.04,p.arboretumWater], parking:[.025,p.deathStarConcrete],
    }[type];
    surface(ring,[],height,color);
  }
  flush('Ground and water');
  const roads=map.paths.map(([kind,points,,bikes])=>({kind,points,bikes,width:kind==='bike' && (bikes?.street || bikes?.circle)?5.4:routes[kind][0]}));
  const junction=junctions(roads);
  function ribbon(points,width,offset,y,color) {
    const edges=ribbonEdges(points,width,offset);
    for(let i=1;i<edges.length;i++) {
      const [[x,z],[u,v]]=edges[i-1], [[a,b],[c,d]]=edges[i];
      quad([x,y,z],[u,y,v],[c,y,d],[a,y,b],color);
    }
  }
  const stroke=(line,w,offset,ink,layer)=>ribbon(line,w,offset,.11+.008*layer,pavement[ink]);
  circleApproaches(roads,(a,b,c,d)=>quad(corner(a),corner(b),corner(c),corner(d),pavement.street),stroke);
  for(const road of roads) {
    const [,y,color]=routes[road.kind];
    const campus=road.kind==='bike' && (road.bikes?.street || road.bikes?.circle || road.bikes?.oneWay);
    ribbon(road.points,road.width,0,y,campus?pavement.street:color);
    markStreet(road,junction,stroke);
  }
  flush('Transport and streams');
  for (const [h,name,outer,holes] of map.buildings) {
    const brick = name === 'Silo' || name === 'Davis Station';
    const wall = brick ? p.downtownBrick : name.includes('Social Sciences') ? p.deathStarConcrete : p.yoloStucco;
    surface(outer,holes,h,h>6 ? p.stuccoTrim : p.concreteShadow);
    for (const ring of [outer,...holes]) {
      ring.forEach(([x,z],i) => {
        const [u,v] = ring[(i+1)%ring.length];
        const len = Math.hypot(u-x,v-z);
        const at = (t,y) => [x+(u-x)*t,y,z+(v-z)*t];
        const band = (low,high,color) => quad(at(0,low),at(1,low),at(1,high),at(0,high),color);
        let bottom = 0;
        if (len>4 && h>=6) {
          for (let y=1.3;y+1.45<h;y+=3.6) {
            band(bottom,y,wall);
            band(y,y+1.45,p.aggieNavy);
            bottom = y+1.45;
          }
        }
        band(bottom,h,wall);
      });
    }
  }
  flush('Buildings');
  const matrix = new THREE.Matrix4();
  for (const [geometry,color,y] of [
    [new THREE.CylinderGeometry(.25,.4,5,6),p.concreteShadow,2.5],
    [new THREE.IcosahedronGeometry(3.6),p.arboretumCanopy,6],
  ]) {
    const trees = new THREE.InstancedMesh(geometry,new THREE.MeshStandardMaterial({color}),map.trees.length);
    map.trees.forEach(([x,z],i) => trees.setMatrixAt(i,matrix.makeTranslation(x,y,z)));
    world.add(trees);
  }
  return world;
}

export async function loadDavis() {
  const response = await fetch(new URL('../../data/davis.json',import.meta.url));
  if (!response.ok) throw Error('Davis map HTTP ' + response.status);
  return buildDavis(await response.json());
}
