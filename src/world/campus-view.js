import {chemWorld} from './chemistryPlan.js';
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
  camera.near=eye[1]>100?.8:.06;
  camera.updateProjectionMatrix();
  camera.position.set(...eye);
  orbit.update();
  render();
}
function chemView(x,y,z){
  const [u,v]=chemWorld(x,z);
  return [u,y,v];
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
    ['Shields Library',[-23,5,241],[-47,4.1,242]],
    ['Shields north facade',[26,7,200],[23,5,153]],
    ['Shields lobby',[-7,2,234],[-26,2,242]],
    ['Shields courtyard',[34,3,240],[10,3,245]],
    ['Shields reading room',[44,2,209],[36,2.35,215]],
    ['Ghetto Wall',[26,2.19,249],[30,2.71,254]],
    ['Roessler Hall',[-205,4,522],[-212,3,493]],
    ['Roessler 66',[-200,2,542],[-207,3.7,533]],
    ['Room 66 front',[-203,3,529],[-199,2,542]],
    ['Roessler ramp',[-224,2,521],[-234,5,510]],
    ['Bainer east steps',[-242,6,502],[-222,3,497]],
    ['ESDC approach',[-284,3,475],[-292,4,443]],
    ['SR 113 southbound',[-1659,6,254],[-1659,3,199]],
    ['SR 113',[-1636,0,-207],[-1520,104,-85]],
    ['Russell Boulevard bridge',[-1618,5,-500],[-1571,23,-563]],
    ['West Village bike bridge',[-1634,6,-208],[-1686,9,-209]],
    ['Hutchison overpass',[-1654,4,565],[-1652,3,501]],
    ['The Domes',[-1329,2,-176],[-1331,3,-166]],
    ['Baggins End gardens',[-1362,2,-147],[-1389,12,-113]],
    ['Aggie Village',[599,3,78],[586,4,75]],
    ['Aggie Village aerial',[591,0,114],[634,119,198]],
    ['Regal Davis Holiday',[837,5,-65],[860,4,-68]],
    ['1st and F garage',[833,6,-41],[853,5,-21]],
    ['Davis Commons',[748,3,48],[760,6,19]],
    ['Mikuni',[728,3,26],[743,2.7,27]],
    ['Commons lawn',[752,2,40],[771,70,-12]],
    ['Teaching and Learning Complex',[-388,8,337],[-388,6,297]],
    ['TLC south steps',[-393,6,370],[-405,5,403]],
    ['The Grove',[-529,2,328],[-525,2.4,313]],
    ['The Grove courtyard',[-502,3,377],[-478,3,372]],
    ['Grove aerial',[-501,1,377],[-456,85,420]],
    ['Wright Hall',[148,12,372],[154,8,402]],
    ['Dutton Hall',[163,7.5,64],[166,4,83]],
    ['Storer Hall',[-444,11,132],[-430,9,185]],
    ['The Green',[-2067,5,-99],[-2095,6,-123]],
    ['The Green courtyard',[-2034,4,-95],[-2000,7,-90]],
    ['The Green apartment',[-2071.75,1.35,-108.23],[-2070.55,1.67,-104.1]],
    ['The Green bedroom',[-2067.44,1.23,-107.93],[-2069.14,1.65,-109.47]],
    ['Orchard Park',[-1395,5,-410],[-1378,4,-402]],
    ['Orchard Park apartment',[-1395.23,1.35,-415.4],[-1395,1.65,-411.65]],
    ['Orchard Park kitchen',[-1393.5,1.33,-411],[-1398.49,1.7,-412.56]],
    ['Orchard Park South',[-1360,1.46,-294],[-1355.42,1.77,-294]],
    ['West Village aerial',[-2270,4,-20],[-2212,278,279]],
    ['Orchard Park aerial',[-1410,2,-365],[-1445,156,-166]],
    ['Unitrans Maintenance Facility',[-900,4,1036],[-943,13,1003]],
    ['Unitrans service bays',[-906,2.4,1018],[-924,2.5,1023]],
    ['Unitrans bus yard',[-892,2,1041],[-849,76,1121]],
    ['Domestic water tower',[-123,28,756],[-147,26,819]],
    ['Touchdown Tower',[-849,28,442],[-888,24,488]],
    ['Shields Oak Grove',[-1292,1,1460],[-1362,181,1633]],
    ['White Flower Garden',[-1119,3,1401],[-1085,33,1445]],
    ['Western basin',[-1188,0,1599],[-1181,74,1688]],
    ['Teaching Nursery pond',[-945,1,1302],[-881,121,1428]],
    ['Putah Creek Lodge',[-804,2,1174],[-806,4,1141]],
    ['Lodge crossing',[-756,1,1114],[-731,20,1153]],
    ['Mondavi bank',[2,9,805],[-77,40,697]],
    ['Lake Spafford',[134,0,507],[167,103,660]],
    ['Redwood Grove',[246,16,314],[289,59,403]],
    ['Tercero dorms',[-689,1,603],[-663,224,786]],
    ['Mahogany Hall',[-753,5,573],[-754,6,549]],
    ['Laben Hall study room',[-791,1.42,723],[-791,1.67,728.8]],
    ['Kearney Hall',[-764,6,674],[-770,7,696]],
    ['Kearney lounge',[-775,1.4,670],[-769,1.75,666]],
    ['Kearney double',[-779,1.4,658],[-779,1.8,662.65]],
    ['Kearney courtyard',[-769,1,686],[-764,41,700]],
    ['Currant Hall',[-603,6,528],[-598,6,548]],
    ['Currant lounge',[-614,1.4,525],[-606.7,1.7,520.5]],
    ['Currant double',[-617,1.3,513],[-617,1.78,517.7]],
    ['UC Davis Health Stadium',[-1155,1,594],[-1066,103,702]],
    ['Aggie Stadium field',[-1156,5,651],[-1168,3,571]],
    ['ARC entrance',[-829,5,-110],[-793,4.3,-108]],
    ['ARC lobby',[-842,2,-109],[-824,2.1,-110]],
    ['ARC strength',[-893,1.8,-87],[-873,2.5,-81]],
    ['ARC cardio',[-861,2,-79],[-875,3,-69]],
    ['ARC ballroom',[-861,2.9,-151],[-861,2,-133]],
    ['ARC courts',[-908,3,-140],[-916,7.95,-105]],
    ['ARC track',[-914,6,-159],[-904,7,-114]],
    ['ARC climbing',[-898.6,4,-105],[-892,2.6,-100.8]],
    ['ARC studios',[-860,2,-170],[-860,2,-154]],
    ['ARC racquet courts',[-924,2,-65],[-920,2,-79]],
    ['ARC courtyard',[-874,3,-117],[-849,3,-112]],
    ['University Credit Union Center',[-846,5,11],[-812,5,17]],
    ['UCU Center court',[-882,3,10],[-869,5,25]],
    ['UCU free throw',[-882,2,-4],[-882,2.5,5]],
    ['ARC and UCU Center',[-875,3,-62],[-656,164,28]],
    ['Dobbins Stadium',[-738,1,27],[-655,86,-56]],
    ['Marya Welch Tennis Center',[-171,0,-275],[-140,88,-172]],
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
    ['Hutchison gatehouse',[-630.2,1.4,324],[-637,2.1,323]],
    ['Gatehouse desk',[-630.2,1,322],[-630.5,1.7,325.6]],
    ['Rock 194',[-169.5,4.5,369],[-174.1,4.9,349.1]],
    ['Rock 194 seating',[-173,5,350],[-169.6,1.85,368]],
    ['Peter A. Rock Hall',[-177,5,335],[-186,4,310]],
    ['Chemistry 179',chemView(16.5,2.42,-17),chemView(16.5,3.76,-1.86)],
    ['179 seating',chemView(16.5,2.24,-3),chemView(16.5,1.85,-15.28)],
    ['179 side entrance',chemView(6,1.98,-15),chemView(6,2.3,-23)],
    ['179 incline',chemView(6.3,3,10),chemView(-1.04,2.96,8.08)],
    ['179 doors',chemView(15,3.45,0),chemView(7,3.55,2.8)],
    ['Chemistry atrium',chemView(-4,-.85,12),chemView(-4,4.68,8.26)],
    ['Chemistry addition',chemView(-3,2.68,13),chemView(-21,3.1,12)],
    ['Institute lobby',chemView(-4,3.4,17.5),chemView(-4,3,7.46)],
    ['Annex west door',chemView(70,2,56),chemView(59,2,56)],
    ['Chemistry',[-185,4,386],[-201,4,394]],
    ['Bainer Hall',[-344,6,455],[-350,14,403]],
    ['Kemper Hall',[-465,5,552],[-461,4.2,571]],
    ['Kemper glass',[-466,2,547],[-463,2.2,560]],
    ['West Lobby',[-465,2,551],[-468,1.75,540]],
    ['Bainer lobby',[-249,3.2,504],[-240,3.16,502]],
    ['Katherine Esau Hall',[-482,6,242],[-507,4,248]],
    ['Esau lobby',[-470,2,236],[-485,1.9,242]],
    ['Esau computer lab',[-462,1.4,236],[-473,1.85,240]],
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
  $('#library').addEventListener('click', ()=>worldView('Shields Library',[-23,5,241],[-47,4.1,242]));
  $('#reading').addEventListener('click', ()=>worldView('Shields reading room',[44,2,209],[36,2.35,215]));
  resize();
  const initialTrain=liveries.indexOf(new URLSearchParams(location.search).get('tour')??'');
  if(initialTrain>=0) {
    $('#tour').value=liveries[initialTrain];
    previewTrain(initialTrain);
  } else if(!initial) $('#depot').click();
  const records=await loadCampus();
  const manager=createChunkManager(catalog,terrain,null);
  await manager.load(null,records);
  for(const [selector,label] of [['#spafford','Lake Spafford'],['#grove','Redwood Grove'],['#boathouse','Teaching Nursery pond']]){
    $(selector).addEventListener('click',()=>{
      $('#tour').value=label;
      $('#tour').dispatchEvent(new Event('change'));
    });
  }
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
