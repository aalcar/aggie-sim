import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GAME_TITLE, CAMPUS_LANDMARKS, PARODY_TARGETS, latLonToWorld } from '../../contracts/WORLD_CONTRACT.js';
import { STYLE_GUIDE } from '../../contracts/STYLE_GUIDE.js';
import { loadDavis } from './davis.js';

const nav = /** @type {HTMLElement} */ (document.querySelector('nav'));
try {
  const world = await loadDavis();
  const scene = new THREE.Scene();
  const noon = /** @type {typeof STYLE_GUIDE.lightingKeyframes[number]} */ (STYLE_GUIDE.lightingKeyframes.find(k => k.hour === 12));
  scene.background = new THREE.Color(noon.skyHex);
  const sun = new THREE.DirectionalLight(noon.sunHex,noon.sunIntensity*2);
  sun.position.set(-4,8,3);
  scene.add(world,sun,new THREE.HemisphereLight(0xffffff,0xffead0,noon.hemiIntensity*2));
  const renderer = new THREE.WebGLRenderer({antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  document.body.append(renderer.domElement);
  const camera = new THREE.PerspectiveCamera(45,1,1,10000);
  const controls = new OrbitControls(camera,renderer.domElement);
  controls.maxPolarAngle = Math.PI*.47;
  controls.minDistance = 25;
  controls.maxDistance = 3600;
  controls.screenSpacePanning = false;
  const render = () => {
    camera.near = Math.max(1,controls.getDistance() * .025);
    camera.updateProjectionMatrix();
    renderer.render(scene,camera);
  };
  controls.addEventListener('change',render);
  function resize() {
    renderer.setSize(innerWidth,innerHeight);
    camera.aspect = innerWidth/innerHeight;
    camera.updateProjectionMatrix();
    render();
  }
  window.addEventListener('resize',resize);
  /** @type {HTMLElement} */ (nav.querySelector('strong')).textContent = document.title = GAME_TITLE;
  function button(label,action) {
    const b = document.createElement('button');
    b.textContent = label;
    b.addEventListener('click', action);
    nav.append(b);
    return b;
  }
  function focus(x,z,d) {
    controls.target.set(x,0,z);
    camera.position.set(x,d,z+d*.65);
    controls.update();
  }
  for (const [label,x,z,d] of [
    ['Overview',0,80,2100],['Quad',0,75,300],['Silo',-300,330,150],
    ['Downtown',880,-240,390],['Depot',1025,-175,190],
  ]) button(label,() => focus(x,z,d));
  // Satellite pixels are for context only. Keep the vector scene usable offline
  // after Three.js loads, even when the imagery service is unavailable.
  let satellite;
  const imagery = button('Satellite',async () => {
    imagery.disabled = true;
    try {
      if (!satellite) {
        imagery.textContent = 'Loading satellite…';
        const bbox = world.userData.bbox;
        const params = new URLSearchParams({
          bbox:bbox.join(','), bboxSR:'4326', imageSR:'4326', size:'300,210',
          format:'jpg', f:'image', adjustAspectRatio:'false',
          renderingRule:JSON.stringify({rasterFunction:'Natural Color with DRA'}),
        });
        const url = 'https://sentinel.arcgis.com/arcgis/rest/services/Sentinel2/ImageServer/exportImage?';
        const texture = await new THREE.TextureLoader().loadAsync(url+params);
        texture.colorSpace = THREE.SRGBColorSpace;
        const nw = latLonToWorld(bbox[3],bbox[0]), se = latLonToWorld(bbox[1],bbox[2]);
        satellite = new THREE.Mesh(new THREE.PlaneGeometry(se.x-nw.x,se.z-nw.z),
          new THREE.MeshBasicMaterial({map:texture}));
        satellite.rotation.x = -Math.PI/2;
        satellite.position.set((nw.x+se.x)/2,.055,(nw.z+se.z)/2);
        satellite.visible = false;
        scene.add(satellite);
      }
      satellite.visible = !satellite.visible;
      imagery.textContent = satellite.visible ? 'Vector ground' : 'Satellite';
      render();
    } catch {
      imagery.textContent = 'Retry satellite';
    } finally {
      imagery.disabled = false;
    }
  });
  const pins = new THREE.Group();
  const cone = new THREE.ConeGeometry(6,22,8);
  const gold = new THREE.MeshBasicMaterial({color:STYLE_GUIDE.palette.aggieGold});
  for (const target of Object.values({...CAMPUS_LANDMARKS,...PARODY_TARGETS})) {
    const {x,z} = latLonToWorld(target.lat,target.lon);
    const pin = new THREE.Mesh(cone,gold);
    pin.rotation.x = Math.PI;
    pin.position.set(x,32,z);
    pins.add(pin);
  }
  scene.add(pins);
  pins.visible = false;
  button('Toggle gameplay pins',() => { pins.visible = !pins.visible; render(); });
  focus(0,75,370);
  resize();
} catch (error) {
  nav.textContent = 'Could not display Davis. ' + (error instanceof Error ? error.message : String(error));
  console.error(error);
}
