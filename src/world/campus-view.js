import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {loadCampus,bounds} from './campus.js';
import {createChunkManager} from './chunks.js';
import {createLandmarks} from './landmarks.js';
import {GAME_TITLE,WORLD_ORIGIN,CAMPUS_LANDMARKS,latLonToWorld} from '../../contracts/WORLD_CONTRACT.js';

const $=s=>document.querySelector(s);
document.title=$('strong').textContent=GAME_TITLE;
const scene=new T.Scene(), models=new T.Group(), catalog=new T.Group();
scene.background=new T.Color(0xb2d4ee);
const sun=new T.DirectionalLight(0xfff4df,2.1);
sun.position.set(5,8,5);
const grass=new T.Mesh(new T.PlaneGeometry(24000,10000),new T.MeshStandardMaterial({color:0x779656}));
grass.rotation.x=-Math.PI/2;
grass.position.y=-.04;
scene.add(catalog,models,sun,grass,new T.HemisphereLight(0xffffff,0xf4d6b6,1.6));
const camera=new T.PerspectiveCamera(53,1,.06,2000);
const renderer=new T.WebGLRenderer({antialias:true});
document.body.append(renderer.domElement);
const orbit=new OrbitControls(camera,renderer.domElement);
orbit.maxPolarAngle=Math.PI*.49;
orbit.maxDistance=470;
function render(){renderer.render(scene,camera);}
function resize(){
  renderer.setSize(innerWidth,innerHeight);
  camera.aspect=innerWidth/innerHeight;
  camera.updateProjectionMatrix();
  render();
}
orbit.addEventListener('change',render);
addEventListener('resize',resize);
function show(label,target,eye,detail=true) {
  models.visible=detail;
  catalog.visible=!detail;
  $('output').textContent=label;
  const lat=WORLD_ORIGIN.lat-eye[2]/WORLD_ORIGIN.metersPerLatDegree;
  const lon=WORLD_ORIGIN.lon+eye[0]/WORLD_ORIGIN.metersPerLonDegree;
  const heading=(Math.atan2(target[0]-eye[0],eye[2]-target[2])*180/Math.PI+360)%360;
  $('#street').href='https://www.google.com/maps/@?api=1&map_action=pano&viewpoint='+lat+','+lon+'&heading='+heading;
  orbit.target.set(...target);
  camera.position.set(...eye);
  orbit.update();
  render();
}
try {
  createLandmarks(models,null,null);
  const station=CAMPUS_LANDMARKS.AMTRAK_DEPOT;
  const {x,z}=latLonToWorld(station.lat,station.lon);
  $('#depot').onclick=()=>show('Davis Station',[x,4,z-16],[x-23,9,z+15]);
  $('#mu').onclick=()=>show('Memorial Union',[0,4,-24],[2,6,3]);
  $('#lounge').onclick=()=>show('Memorial Union · Lounge',[6,1.7,-24],[.2,2.1,-17]);
  $('#coffee').onclick=()=>show('ASUCD Coffee House',[-11,1.8,-28],[-6,2.15,-17]);
  resize();
  $('#depot').click();
  const records=await loadCampus();
  const manager=createChunkManager(catalog,null,null);
  await manager.load(null,records);
  const options=new Map();
  for(const b of records) {
    const name=b.name || 'Structure';
    const label=name+' · '+b.id;
    if(!options.has(label)) options.set(label,b);
  }
  for(const name of [...options.keys()].sort()) $('#places').append(new Option(name,name));
  $('form').onsubmit=e=>{
    e.preventDefault();
    const q=$('input').value.trim().toLowerCase();
    const match=[...options].find(([key])=>key.toLowerCase().startsWith(q));
    if(!match){$('output').textContent='No matching campus name';return;}
    const [label,b]=match;
    const {x,z,left,right,top,bottom}=bounds(b);
    const distance=Math.max(right-left,bottom-top,b.height,18);
    manager.update(x,z);
    const source=(b.photo?'Photo-guided palette':'Estimated palette')+' · '+(b.measured?'GIS height':'Estimated height');
    show(label+' · '+source,[x,b.height*.4,z],[x+distance*.68,b.height+distance*.55,z+distance],false);
  };
} catch(error) {
  $('output').textContent=error instanceof Error ? error.message : String(error);
  console.error(error);
}
