import * as T from 'three';
import { DavisBus, AD_PLACEMENTS, CAMPUS_LANDMARKS, latLonToWorld } from '../../contracts/WORLD_CONTRACT.js';
import { STYLE_GUIDE } from '../../contracts/STYLE_GUIDE.js';
import { SPOTS } from '../crime/spots.js';

const p=STYLE_GUIDE.palette;
const {aggieGold:gold,aggieNavy:navy,cowWhite:white,cowSpotBlack:black,
  crazyHotRed:red,concreteShadow:steel,yoloStucco:tan}=p;
const cube=new T.BoxGeometry(), tire=new T.TorusGeometry(.34,.045,6,20);
const paint=new Map();
function part(g,color,x,y,z,w,h,d,geometry=cube) {
  if (!paint.has(color)) paint.set(color,new T.MeshStandardMaterial({color}));
  const mesh=new T.Mesh(geometry,paint.get(color));
  mesh.position.set(x,y,z);
  mesh.scale.set(w,h,d);
  g.add(mesh);
  return mesh;
}
function bike(g) {
  for (const z of [-.66,.66]) {
    part(g,black,0,.36,z,1,1,1,tire).rotation.y=Math.PI/2;
    part(g,gold,0,.61,z*.75,.07,.68,.07).rotation.x=z*.8;
  }
  part(g,gold,0,.65,0,.09,.09,1.1);
  part(g,steel,0,.94,.56,.05,.6,.05);
  part(g,black,0,1.22,.56,.66,.055,.055);
  part(g,black,0,.93,-.2,.23,.08,.33);
}
function cow(g) {
  part(g,white,0,1,0,.84,.88,1.75);
  for (const x of [-.3,.3]) for (const z of [-.6,.6]) part(g,black,x,.32,z,.17,.64,.17);
  part(g,black,0,1.1,-.37,.86,.7,.53);
  part(g,white,0,1.29,.98,.67,.72,.55);
  part(g,0xe99991,0,1.1,1.28,.58,.27,.22);
  for (const x of [-.2,.2]) {
    part(g,black,x,1.42,1.26,.08,.09,.04);
    part(g,black,x*2,1.53,.99,.32,.14,.21);
  }
}
function stall(g,color) {
  part(g,navy,0,.49,0,3,.98,1);
  part(g,tan,0,1,0,3.2,.1,1.1);
  for (const x of [-1.35,1.35]) part(g,steel,x,1.8,-.37,.08,1.65,.08);
  for (let i=-4;i<=4;i++) part(g,i%2 ? white : color,i*.4,2.55,0,.4,.21,1.9).rotation.x=.17;
}
function prop(g,kind) {
  switch (kind) {
    case 'COW': cow(g); break;
    case 'BIKE_RACK':
      bike(g);
      for (const x of [-.45,.45]) part(g,steel,x,.52,0,.08,1.04,.08);
      part(g,steel,0,1,0,1,.08,.08);
      break;
    case 'BATHROOM':
      part(g,navy,0,1.1,0,1.6,2.2,1.5);
      part(g,white,0,2.23,0,1.8,.17,1.7);
      part(g,steel,0,1,.76,1.13,2,.06);
      part(g,gold,.38,1,.83,.12,.1,.08);
      break;
    case 'COFFEE':
      stall(g,gold);
      for (const x of [-.6,0,.6]) {
        part(g,white,x,1.24,0,.25,.38,.25);
        part(g,black,x,1.45,0,.29,.06,.29);
      }
      break;
    case 'REGISTER':
      stall(g,red);
      part(g,steel,0,1.19,0,.79,.28,.54);
      part(g,black,0,1.51,0,.6,.4,.12);
      part(g,p.bikeLaneGreen,0,1.53,.07,.51,.23,.02);
      break;
    case 'COUNTERFEIT': stall(g,p.arboretumCanopy); break;
    case 'FENCE':
      for (const x of [-1,0,1]) {
        part(g,p.downtownBrick,x,.45,0,.91,.9,.89);
        part(g,tan,x,.45,.46,.12,1.2,.04).rotation.z=.78;
      }
      break;
    case 'CHOP':
      stall(g,steel);
      part(g,black,0,1.61,0,1.6,1.6,1.6,tire);
      break;
    default: throw Error('Unknown spot '+kind);
  }
}

// Collapse static props into one draw per primitive, keeping instance colors.
function batch(root,scene) {
  root.updateMatrixWorld();
  for (const geometry of [cube,tire]) {
    const parts=[];
    root.traverse(o=>{if (o.geometry===geometry) parts.push(o);});
    if (!parts.length) continue;
    const mesh=new T.InstancedMesh(geometry,new T.MeshStandardMaterial(),parts.length);
    parts.forEach((o,i)=>{
      mesh.setMatrixAt(i,o.matrixWorld);
      mesh.setColorAt(i,o.material.color);
    });
    scene.add(mesh);
  }
}

function sign(scene,text,x,y,z,width) {
  const canvas=document.createElement('canvas');
  canvas.width=512;
  canvas.height=96;
  const ctx=/** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
  ctx.fillStyle='#022851';
  ctx.fillRect(0,0,512,96);
  ctx.fillStyle='#ffbf00';
  ctx.font='bold 54px system-ui';
  ctx.textAlign='center';
  ctx.fillText(text,256,67,476);
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  const board=new T.Mesh(new T.PlaneGeometry(width,width*96/512),new T.MeshBasicMaterial({map:texture}));
  board.position.set(x,y,z);
  scene.add(board);
}

// Optional subset for other scenes that already model some interaction types.
/** @param {any} scene @param {string[] | null} [kinds] @param {(x: number, z: number) => number} [groundAt] */
export function addSpotProps(scene,kinds,groundAt=()=>.15) {
  const fixed=new T.Group(), cows=new Map();
  for (const spot of SPOTS) {
    if (kinds && !kinds.includes(spot.kind)) continue;
    const g=new T.Group();
    const ground=groundAt(spot.x,spot.z-1.35);
    g.position.set(spot.x,ground,spot.z-1.35);
    prop(g,spot.kind);
    if (['COFFEE','REGISTER','CHOP'].includes(spot.kind)) {
      sign(scene,spot.name,spot.x,ground+2.4,spot.z-.36,3.6);
    }
    if (spot.kind==='COW') {
      cows.set(spot.id,g);
      scene.add(g);
    } else fixed.add(g);
  }
  batch(fixed,scene);
  return cows;
}

export function objects(scene) {
  const cows=addSpotProps(scene);
  const fixed=new T.Group();
  part(fixed,steel,-2,4,0,.12,8,.12);
  part(fixed,navy,-3,7.3,0,2,1.2,.08);
  part(fixed,gold,-3,7.3,0,2,.23,.1);
  for (const {worldPos:{x,y,z},size:[w,h]} of AD_PLACEMENTS.IN_WORLD_BILLBOARDS) {
    if (y<0) continue; // Underground casino is outside the surface scene.
    sign(scene,"Go Ags!",x,y,z+.15,w*.9);
    part(fixed,steel,x,y/2,z,.32,y,.32);
    part(fixed,navy,x,y,z,w,h,.26);
    part(fixed,gold,x,y-h*.35,z,w,.3,.28);
  }
  const silo=CAMPUS_LANDMARKS.SILO_CASINO;
  const {x,z}=latLonToWorld(silo.lat,silo.lon);
  sign(scene,"Silo Casino",x,2.8,z-.95,3.5);
  for (const dx of [-1,1]) {
    part(fixed,navy,x+dx,1.2,z-1.5,1.3,2.4,1);
    part(fixed,gold,x+dx,1.62,z-.96,1.1,.77,.1);
    for (const offset of [-.32,0,.32]) part(fixed,white,x+dx+offset,1.62,z-.89,.25,.58,.05);
  }
  batch(fixed,scene);
  const player=new T.Group(), wheels=new T.Group(), body=new T.Group();
  scene.add(player);
  player.add(body,wheels);
  const shadow=new T.Mesh(new T.CircleGeometry(1,24),new T.MeshBasicMaterial({
    color:black,transparent:true,opacity:.28,depthWrite:false,
  }));
  shadow.rotation.x=-Math.PI/2;
  shadow.scale.set(.48,.78,1);
  shadow.position.y=.015;
  player.add(shadow);
  bike(wheels);
  part(body,navy,0,1,0,.59,.72,.37);
  part(body,gold,0,1,-.22,.43,.54,.19);
  part(body,tan,0,1.59,0,.43,.45,.43);
  part(body,navy,0,1.83,.08,.5,.15,.68);
  const pack=part(body,steel,0,1,.47,.7,.53,.48);
  const legs=[-1,1].map(side=>{
    part(body,navy,side*.37,1,.08,.16,.66,.2);
    return part(body,black,side*.16,.34,0,.23,.68,.25);
  });
  let cops=[];
  DavisBus.on('cops:update',d=>cops=d.cops);
  DavisBus.on('cow:tipped',({spotId})=>{
    const g=cows.get(spotId);
    if (g) g.userData.until=performance.now()+8000;
  });
  const patrol=new T.InstancedMesh(cube,new T.MeshStandardMaterial(),64);
  patrol.frustumCulled=false;
  scene.add(patrol);
  const dummy=new T.Object3D(), color=new T.Color();
  return (s,now)=>{
    player.position.set(s.x,s.y,s.z);
    player.rotation.y=s.yaw;
    wheels.visible=s.isBiking;
    pack.visible=Boolean(s.carryingRegisterId);
    body.position.y=s.isBiking ? .34 : 0;
    legs.forEach((leg,i)=>leg.rotation.x=(i?1:-1)*(s.moving ? Math.sin(now*.012)*.54 : 0));
    for (const g of cows.values()) {
      const down=now<g.userData.until;
      g.rotation.z=down ? Math.PI/2 : 0;
      g.position.y=down ? .59 : .15;
    }
    patrol.count=s.heatStars ? Math.min(cops.length,64) : 0;
    for (let i=0;i<patrol.count;i++) {
      const c=cops[i];
      dummy.position.set(c.x,c.type==='CHOPPER'?8:1,c.z);
      dummy.rotation.y=c.yaw;
      dummy.scale.set(.85,1.65,1.15);
      dummy.updateMatrix();
      patrol.setMatrixAt(i,dummy.matrix);
      patrol.setColorAt(i,color.setHex(c.stunned ? steel : p.tapsNeonVest));
    }
    patrol.instanceMatrix.needsUpdate=true;
    if (patrol.instanceColor) patrol.instanceColor.needsUpdate=true;
  };
}
