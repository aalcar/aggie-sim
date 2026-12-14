import {createUnitrans} from './unitrans.js';
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {loadCampus,bounds} from './campus.js';
import {createChunkManager} from './chunks.js';
import {createTerrain} from './terrain.js';
import {createLandmarks} from './landmarks.js';
import {createBuildings} from './buildings/index.js';
import {storeWorldPoint} from './storefronts.js';
import {rideFrame,railCamera,liveries} from './rail.js';
import {DavisBus,GAME_TITLE,WORLD_ORIGIN} from '../../contracts/WORLD_CONTRACT.js';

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
orbit.maxPolarAngle=Math.PI*.69;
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
  const landmarks=createLandmarks(models,terrain,null);
  let trainIndex=0;
  detailedBuildings=createBuildings(models,terrain,null);
  async function worldView(label,target,eye) {
    show(label,target,eye);
    streetScene.visible=true;
    if(!streetLoad) {
      const city=createChunkManager(streetScene,terrain,null);
      streetLoad=Promise.all([city.load('../../data/davis_chunks.json'),createUnitrans(streetScene,terrain)]).then(([,transit])=>({city,transit}));
    }
    const {city,transit}=await streetLoad;
    city.update(target[0],target[2]);
    transit.update(0,{x:eye[0],z:eye[2]});
    render();
  }
  /** @type {Array<[string,number[],number[]]>} */
  const views=[
    ['Death Star',[125,4,-134],[117,11,-163]],
    ['Death Star courtyard',[137,2.8,-129],[122,-1.55,-138]],
    ['Student Community Center',[-177,4,272],[-171,5,300]],
    ['SCC atrium',[-181,2.45,261],[-178.5,1.7,271]],
    ['SCC gallery',[-175,2.1,263],[-184.5,5.6,266.5]],
    ['Davis Station',[1018,4,-169],[986,8,-150]],
    ['Davis tracks',[1019,4,-147],[1050,14,-130]],
    ['Walker Hall',[-106,4,263],[-90,16,307]],
    ['Walker Hall • 1310',[-74,3,258],[-73,3.2,268]],
    ['Sproul Hall',[213,12,204],[197,8,186]],
    ['Sproul lobby',[213.8,1.6,208.1],[212.3,1.6,201.2]],
    ['Sproul seminar room',[201,1.6,216],[208,1.6,211.7]],
    ['Giedt Hall',[-506,3,458],[-495,4,437]],
    ['Khaira Lecture Hall',[-541,2.4,279],[-532,4,287]],
    ['Briggs Hall',[-571,8,229],[-567,8,240]],
    ['Silo district',[-275,1,369],[-265,93,300]],
    ['Silo',[-292,6,339],[-275,7,305]],
    ['Silo truck court',[-259,2.2,363],[-268,3,348]],
    ["Shah’s Halal",[-259,2,372],[-266,2,372]],
    ['Bike Barn',[-240,3,341],[-238,3,323]],
    ['Silo Market',[-269,3,399],[-269,2.8,385]],
    ['Bainer Hall • ESDC',[-284,3.1,475],[-286,3.4,465.5]],
    ['ESDC machine shop',[-293,1.44,479],[-295,1.95,474.8]],
    ['Peter A. Rock Hall',[-177,5,335],[-186,4,310]],
    ['Chemistry',[-185,4,386],[-201,4,394]],
    ['Bainer Hall',[-344,6,455],[-350,14,403]],
    ['Kemper Hall',[-467,7,555],[-449,15,605]],
    ['Ghausi Hall',[-350,6,602],[-315,12,571]],
    ['Physics Building',[-157,10,562],[-153,16,504]],
    ['Latitude Dining Commons',[-600,4,414],[-540,14,403]],
    ['Pavilion Parking Structure',[-746,8,243],[-695,37,330]],
    ['Gateway Parking Structure',[34,5,958],[94,34,1040]],
    ['Quad Parking Structure',[6,7,-286],[67,31,-215]],
    ['Segundo EV Garage',[-840,2,-345],[-818,9,-346]],
    ['Hutchison & Dairy gate',[-629,2,314],[-654,4,309]],
  ];
  for(const [label] of views) $('#tour').append(new Option(label,label));
  $('#tour').addEventListener('change',()=>{
    const view=views.find(([name])=>name===$('#tour').value);
    if(view) worldView(view[0],view[1],view[2]);
    const train=liveries.indexOf($('#tour').value);
    if(train>=0) previewTrain(train);
  });
  for(const name of liveries) $('#tour').append(new Option(name,name));
  function previewTrain(index){
    trainIndex=index;
    landmarks.previewTrain(index);
    const stop=rideFrame(0,0);
    worldView(liveries[index],[stop.x+9,2.65,stop.z-7],[stop.x+32,8,stop.z+6]);
  }
  const initial=views.find(([name])=>name===new URLSearchParams(location.search).get('tour'));
  if(initial){
    $('#tour').value=initial[0];
    await worldView(...initial);
  }
  $('#fifth').addEventListener('click',()=>worldView('5th & G · P line',[854,3,-618],[835,4,-626]));
  const pizzaTarget=storeWorldPoint('WOODCHUCKS_PIZZA',1.5,0);
  const pizzaEye=storeWorldPoint('WOODCHUCKS_PIZZA',-9,2);
  const diningTarget=storeWorldPoint('WOODCHUCKS_PIZZA',2.8,-2);
  const diningEye=storeWorldPoint('WOODCHUCKS_PIZZA',-0.8,1.2);
  $('#plaza').addEventListener('click', ()=>worldView('G Street · pedestrian plaza',[896,3,-291],[905,4,-266]));
  $('#pizza').addEventListener('click', ()=>worldView("Woodchuck’s Pizza",[pizzaTarget.x,2,pizzaTarget.z],[pizzaEye.x,2.4,pizzaEye.z]));
  $('#dining').addEventListener('click', ()=>worldView('Woodchuck’s · Dining room',[diningTarget.x,1.6,diningTarget.z],[diningEye.x,2.1,diningEye.z]));
  $('#depot').addEventListener('click', ()=>{
    const view=views.find(([name])=>name==='Davis Station');
    if(view) worldView(...view);
  });
  $('#rail').addEventListener('click', ()=>{
    const start=performance.now();
    const departure=rideFrame(0,0);
    const first=railCamera(departure.x,departure.z);
    if(animation) trainIndex=(trainIndex+1)%liveries.length;
    landmarks.previewTrain(trainIndex);
    $('#tour').value=liveries[trainIndex];
    worldView(liveries[trainIndex]+' · Davis to Sacramento',first.target,first.eye);
    orbit.enabled=false;
    function tick(now) {
      const frame=rideFrame(0,(now-start)/1000);
      const {eye,target}=railCamera(frame.x,frame.z);
      DavisBus.emit('rail:motion',{active:true,...frame});
      if(detailedBuildings) {
        detailedBuildings.update(0.016,{x:target[0],y:target[1],z:target[2]},{streetlampIntensity:0.35});
      }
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
  const initialTrain=liveries.indexOf(new URLSearchParams(location.search).get('tour')??'');
  if(initialTrain>=0) {
    $('#tour').value=liveries[initialTrain];
    previewTrain(initialTrain);
  } else if(!initial) $('#depot').click();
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
  for(const [name] of views) if(![...options.keys()].some(k=>k.startsWith(name))) options.set(name,null);
  for(const name of [...options.keys()].toSorted()) $('#places').append(new Option(name,name));
  $('form').addEventListener('submit', e=>{
    e.preventDefault();
    const q=$('input').value.trim().toLowerCase();
    const match=[...options].find(([key])=>key.toLowerCase().startsWith(q));
    if(!match){$('output').textContent='No matching campus name';return;}
    const [label,b]=match;
    const view=views.find(([name])=>label.split(' · ')[0]===name);
    if(view) return worldView(view[0],view[1],view[2]);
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
