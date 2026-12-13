import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {loadCampus,bounds} from './campus.js';
import {createChunkManager} from './chunks.js';
import {createTerrain} from './terrain.js';
import {createLandmarks} from './landmarks.js';
import {createBuildings} from './buildings/index.js';
import {storeWorldPoint} from './storefronts.js';
import {rideFrame,railCamera} from './rail.js';
import {DavisBus,GAME_TITLE,WORLD_ORIGIN,CAMPUS_LANDMARKS,latLonToWorld} from '../../contracts/WORLD_CONTRACT.js';

const $=s=>document.querySelector(s);
document.title=$('strong').textContent=GAME_TITLE;
const scene=new T.Scene(), models=new T.Group(), catalog=new T.Group();
const streetScene=new T.Group();
scene.add(streetScene);
streetScene.visible=false;
let streetLoad;
scene.background=new T.Color(0xb2d4ee);
const sun=new T.DirectionalLight(0xfff4df,2.1);
sun.position.set(5,8,5);
const terrain=createTerrain(scene);
scene.add(catalog,models,sun,new T.HemisphereLight(0xffffff,0xf4d6b6,1.6));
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
let animation=0;
/** @type {any} */
let detailedBuildings=null;
function show(label,target,eye,detail=true) {
  cancelAnimationFrame(animation);
  if(animation) {
    animation=0;
    DavisBus.emit('rail:motion',{active:true,...rideFrame(0,0)});
    DavisBus.emit('rail:motion',{active:false});
    orbit.enabled=true;
  }
  streetScene.visible=false;
  models.visible=detail;
  catalog.visible=!detail;
  if(detail && detailedBuildings) {
    detailedBuildings.update(0.016,{x:target[0],y:target[1],z:target[2]},{streetlampIntensity:0.35});
  }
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
  createLandmarks(models,terrain,null);
  detailedBuildings=createBuildings(models,terrain,null);
  const station=CAMPUS_LANDMARKS.AMTRAK_DEPOT;
  const {x,z}=latLonToWorld(station.lat,station.lon);
  async function downtown(label,target,eye) {
    show(label,target,eye);
    streetScene.visible=true;
    if(!streetLoad) {
      const city=createChunkManager(streetScene,terrain,null);
      streetLoad=city.load('../../data/davis_chunks.json').then(()=>city.update(900,-289));
    }
    await streetLoad;
    render();
  }
  const pizzaTarget=storeWorldPoint('WOODCHUCKS_PIZZA',1.5,0);
  const pizzaEye=storeWorldPoint('WOODCHUCKS_PIZZA',-9,2);
  const diningTarget=storeWorldPoint('WOODCHUCKS_PIZZA',2.8,-2);
  const diningEye=storeWorldPoint('WOODCHUCKS_PIZZA',-0.8,1.2);
  $('#plaza').addEventListener('click', ()=>downtown('G Street · pedestrian plaza',[896,3,-291],[905,4,-266]));
  $('#pizza').addEventListener('click', ()=>downtown("Woodchuck’s Pizza",[pizzaTarget.x,2,pizzaTarget.z],[pizzaEye.x,2.4,pizzaEye.z]));
  $('#dining').addEventListener('click', ()=>downtown('Woodchuck’s · Dining room',[diningTarget.x,1.6,diningTarget.z],[diningEye.x,2.1,diningEye.z]));
  $('#depot').addEventListener('click', ()=>show('Davis Station',[x,4,z-16],[x-23,9,z+15]));
  $('#rail').addEventListener('click', ()=>{
    const start=performance.now();
    const departure=rideFrame(0,0);
    const first=railCamera(departure.x,departure.z);
    show('Capitol Corridor · Davis to Sacramento',first.target,first.eye);
    orbit.enabled=false;
    function tick(now) {
      const frame=rideFrame(0,(now-start)/1000);
      const {eye,target}=railCamera(frame.x,frame.z);
      DavisBus.emit('rail:motion',{active:true,...frame});
      camera.position.set(...eye);
      orbit.target.set(...target);
      camera.lookAt(orbit.target);
      render();
      if(!frame.done) animation=requestAnimationFrame(tick);
      else {
        orbit.enabled=true;
        orbit.update();
        $('output').textContent='Sacramento Valley Station';
        $('#street').href='https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=38.58452,-121.50094';
      }
    }
    animation=requestAnimationFrame(tick);
  });
  $('#mu').addEventListener('click', ()=>show('Memorial Union',[-8,8,-42],[4,14,18]));
  $('#lounge').addEventListener('click', ()=>show('Memorial Union · Lounge',[-6,3,-52],[2,4,-36]));
  $('#coffee').addEventListener('click', ()=>show('ASUCD Coffee House',[-36,3,-24],[-16,5,-10]));
  $('#library').addEventListener('click', ()=>show('Shields Library',[30,8,226],[16,14,174]));
  $('#reading').addEventListener('click', ()=>show('Shields Library · Reading room',[32,3,240],[18,4,236]));
  resize();
  $('#depot').click();
  const records=await loadCampus();
  const manager=createChunkManager(catalog,terrain,null);
  await manager.load(null,records);
  function garden(label,target,eye) {
    manager.update(target[0],target[2]);
    show(label,target,eye,false);
  }
  $('#spafford').addEventListener('click',()=>garden('Lake Spafford',[134,0,507],[167,103,660]));
  $('#grove').addEventListener('click',()=>garden('T. Elliot Weier Redwood Grove',[246,14,314],[206,18,370]));
  $('#boathouse').addEventListener('click',()=>garden('Boathouse Lake · approximate shoreline',[-971,0,1273],[-919,115,1446]));
  const options=new Map();
  for(const b of records) {
    const name=b.name || 'Structure';
    const label=name+' · '+b.id;
    if(!options.has(label)) options.set(label,b);
  }
  for(const name of [...options.keys()].toSorted()) $('#places').append(new Option(name,name));
  $('form').addEventListener('submit', e=>{
    e.preventDefault();
    const q=$('input').value.trim().toLowerCase();
    const match=[...options].find(([key])=>key.toLowerCase().startsWith(q));
    if(!match){$('output').textContent='No matching campus name';return;}
    const [label,b]=match;
    const {x:bx,z:bz,left,right,top,bottom}=bounds(b);
    const distance=Math.max(right-left,bottom-top,b.height,18);
    manager.update(bx,bz);
    const source=(b.photo?'Photo-guided palette':'Estimated palette')+' · '+(b.measured?'GIS height':'Estimated height');
    show(label+' · '+source,[bx,b.height*.4,bz],[bx+distance*.68,b.height+distance*.55,bz+distance],false);
  });
} catch(error) {
  $('output').textContent=error instanceof Error ? error.message : String(error);
  console.error(error);
}
