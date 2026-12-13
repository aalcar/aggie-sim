import * as T from 'three';
import { GAME_TITLE, DavisBus as bus, CAMPUS_LANDMARKS, SLOT_CABINETS, latLonToWorld } from '../../contracts/WORLD_CONTRACT.js';
import { startAds } from '../ads/ad_manager.js';
import { startCrime } from '../crime/crime.js';
import { startCasino } from '../casino/casino.js';
import { SPOTS } from '../crime/spots.js';
import { controller } from '../player/map-controller.js';
import { daylight } from '../core/day.js';
import { buildDavis } from './davis.js';
import { navigation } from './navigation.js';
import { objects } from './objects.js';

const $=selector=>document.querySelector(selector);
const silo=CAMPUS_LANDMARKS.SILO_CASINO;
const cabinets=latLonToWorld(silo.lat,silo.lon);
const stops=[SPOTS.find(s=>s.kind==='COFFEE'),...Object.values(CAMPUS_LANDMARKS).map((l)=>Object.assign({
  name:l.name,
}, latLonToWorld(l.lat,l.lon))),...SPOTS.filter(s=>s.kind==='REGISTER')];

async function play() {
  const response=await fetch(new URL('../../data/davis.json',import.meta.url));
  if (!response.ok) throw Error('Map unavailable');
  const {map,blocked}=navigation(await response.json());
  const scene=new T.Scene();
  scene.background=new T.Color();
  const camera=new T.PerspectiveCamera(58,1,.14,240);
  const renderer=new T.WebGLRenderer({antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  document.body.append(renderer.domElement);
  function resize() {
    renderer.setSize(innerWidth,innerHeight);
    camera.aspect=innerWidth/innerHeight;
    camera.updateProjectionMatrix();
  }
  resize();
  addEventListener('resize',resize);
  const sun=new T.DirectionalLight(), sky=new T.HemisphereLight(0xffffff,0xffead0);
  sun.position.set(-4,7,3);
  scene.add(buildDavis(map),sun,sky);
  const tick=daylight(scene,sun,sky), move=controller(blocked), animate=objects(scene);
  document.title=$('strong').textContent=GAME_TITLE;
  let stop=0, prompt='', progress=0, busted=false, atSilo=false, bonus=false, timer;
  function notify(text) {
    clearTimeout(timer);
    $('aside').textContent=text;
    timer=setTimeout(()=>$('aside').textContent='',3500);
  }
  bus.on('toast',d=>notify(d.text));
  bus.on('time:tick',({hourFloat:h})=>{
    const time=[Math.floor(h),Math.floor(h*60)%60].map(v=>String(v).padStart(2,'0')).join(':');
    if ($('#clock').textContent!==time) $('#clock').textContent=time;
  });
  bus.on('wallet:update',d=>$('#wallet').textContent='$'+d.aggieBucks);
  bus.on('heat:change',d=>$('#heat').textContent='★'.repeat(d.stars));
  bus.on('interact:prompt',d=>{prompt=d.label; progress=0;});
  bus.on('interact:progress',d=>progress=d.progress);
  bus.on('heist:state',d=>busted=d.phase==='BUSTED');
  bus.on('slots:result',d=>notify(d.stops.join(' · ')+'   +$'+d.payout));
  bus.on('slots:bonus',()=>bonus=true);
  bus.on('slots:bonusEnd',d=>{bonus=false; notify('Bonus +$'+d.total);});
  addEventListener('keydown',e=>{
    if (e.repeat) return;
    if (e.code==='KeyG') stop=(stop+1)%stops.length;
    if (busted && e.code==='Enter') bus.emit('bust:accept');
    if (bonus && e.code==='Space') bus.emit('slots:bonusSmash');
    if (!busted && !bonus && atSilo && ['Digit1','Digit2'].includes(e.code)) {
      const cab=e.code==='Digit1' ? SLOT_CABINETS.CRAZY_HOT_777 : SLOT_CABINETS.COW_JACKPOT;
      bus.emit('slots:spin',{cabinetId:cab.id,bet:cab.minBet,useFreeSpin:false});
    }
  });
  startAds(); startCrime(); startCasino();
  let last=performance.now();
  function frame(now) {
    const dt=Math.max(0,Math.min(.1,(now-last)/1000));
    last=now;
    tick(dt);
    const s=move(dt);
    animate(s,now);
    let behind=9;
    for (let i=.5;i<=9;i+=.5) if (blocked(s.x,s.z+i,false)) { behind=i-.5; break; }
    camera.position.set(s.x,7,s.z+behind);
    camera.lookAt(s.x,1,s.z-.8);
    atSilo=Math.hypot(s.x-cabinets.x,s.z-cabinets.z)<4;
    const dest=stops[stop], dx=dest.x-s.x, dz=dest.z-s.z;
    const compass=['E','SE','S','SW','W','NW','N','NE'];
    const bearing=compass[(Math.round(Math.atan2(dz,dx)*4/Math.PI)+8)%8];
    const route=dest.name+' · '+Math.round(Math.hypot(dx,dz))+' m '+bearing;
    if ($('#route').textContent!==route) $('#route').textContent=route;
    const hint=busted ? 'Busted · Enter to accept' : bonus ? 'Space to smash registers' :
      atSilo ? '1 Hot Cash $10 · 2 Cow Jackpot $25' :
      prompt+(progress>0 ? ' '+Math.round(progress*100)+'%' : '');
    if ($('output').textContent!==hint) $('output').textContent=hint;
    renderer.render(scene,camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
play().catch(error=>{ $('aside').textContent=error.message; console.error(error); });
