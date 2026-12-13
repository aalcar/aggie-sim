import { CLOCK_CONFIG as clock, DavisBus } from '../../contracts/WORLD_CONTRACT.js';
import { STYLE_GUIDE } from '../../contracts/STYLE_GUIDE.js';
import { Color } from 'three';

const frames=[...STYLE_GUIDE.lightingKeyframes].sort((a,b)=>a.hour-b.hour);
export function daylight(scene,sun,sky) {
  let hour=clock.startingHour;
  const end=new Color();
  return dt=>{
    hour=(hour+dt*24/clock.realSecondsPerGameDay)%24;
    const a=/** @type {typeof frames[number]} */ (frames.findLast(f=>f.hour<=hour) || frames.at(-1));
    const b=frames[(frames.indexOf(a)+1)%frames.length];
    const t=((hour-a.hour+24)%24)/((b.hour-a.hour+24)%24);
    scene.background.setHex(a.skyHex).lerp(end.setHex(b.skyHex),t);
    sun.color.setHex(a.sunHex).lerp(end.setHex(b.sunHex),t);
    sun.intensity=2*(a.sunIntensity+(b.sunIntensity-a.sunIntensity)*t);
    sky.intensity=.45+1.5*(a.hemiIntensity+(b.hemiIntensity-a.hemiIntensity)*t);
    DavisBus.emit('time:tick',{hourFloat:hour,lightingPhase:a.name,
      isRobberyWindow:hour>=clock.robberyStartHour && hour<clock.robberyEndHour});
  };
}
