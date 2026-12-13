import { DavisBus } from '../../contracts/WORLD_CONTRACT.js';

export function controller(blocked, bus=DavisBus) {
  const state = {x:0,y:.15,z:0,yaw:0,isBiking:false,carryingRegisterId:null,heatStars:0};
  const keys = new Set();
  let speed=1, paused=false, busted=false;
  bus.on('player:speedMultiplier',d=>speed=d.multiplier);
  bus.on('ads:showing',d=>paused=d.showing);
  bus.on('player:respawn',({x,z})=>Object.assign(state,{x,z,isBiking:false}));
  bus.on('heat:change',d=>state.heatStars=d.stars);
  bus.on('heist:state',d=>{
    busted=d.phase==='BUSTED';
    state.carryingRegisterId=d.phase==='CARRYING' ? d.storeId : null;
  });
  addEventListener('keydown',e=>{
    const t=/** @type {HTMLElement | null} */ (e.target);
    if (e.repeat || /INPUT|TEXTAREA|SELECT/.test(t?.tagName ?? '') || t?.isContentEditable) return;
    if (e.code==='KeyB' && !paused && !busted) state.isBiking=!state.isBiking;
    keys.add(e.code);
  });
  addEventListener('keyup',e=>keys.delete(e.code));
  addEventListener('blur',()=>keys.clear());
  return function update(dt) {
    const dx=Number(keys.has('KeyD'))-Number(keys.has('KeyA')), dz=Number(keys.has('KeyS'))-Number(keys.has('KeyW'));
    const moving=Boolean(dx || dz) && !paused && !busted;
    if (moving) {
      state.yaw=Math.atan2(dx,dz);
      const distance=dt*speed*(state.isBiking ? 13 : 4.8)/Math.hypot(dx,dz);
      // Substeps and independent axes allow sliding without skipping thin walls.
      const steps=Math.ceil(distance/.25);
      for (let i=0;i<steps;i++) {
        const x=state.x+dx*distance/steps, z=state.z+dz*distance/steps;
        if (!blocked(x,state.z)) state.x=x;
        if (!blocked(state.x,z)) state.z=z;
      }
    }
    bus.emit('player:move',{...state});
    return {...state,moving};
  };
}
