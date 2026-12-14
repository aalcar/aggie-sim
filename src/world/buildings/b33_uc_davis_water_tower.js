import {buildTower} from './waterTower.js';

export const META={
  id:'B33_UC_DAVIS_WATER_TOWER',slug:'b33_uc_davis_water_tower',
  name:'UC Davis Domestic Water Tower',district:'CENTRAL_CAMPUS',campusId:816,
  origin:{x:-123.11,z:755.645,yaw:-.264},detailRadius:950,
  architecturalStyle:'Six-leg elevated steel tank, Facilities Management yard',
  references:['https://facilities.ucdavis.edu/news/protecting-landmark-uc-davis-water-tower-restoration-underway',
    'https://campusplanning.ucdavis.edu/sites/g/files/dgvnsk4656/files/styles/sf_landscape_16x9/public/2019-06/gis-page-primary-image.jpg?h=77dfdf51&itok=zS06hSsG',
    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/201240/84831']
};

export function build(kit){
  buildTower(kit,false);
  kit.box(1.1,1.5,.55,0,.75,1.29,'steel',{solid:true});
  kit.ring(.25,.32,0,1,1.6,'hotRed');
  kit.box(.55,.06,.07,0,1,1.6,'hotRed');
  kit.interact({
    id: 'WATER_TOWER_HYDRO',
    lx: 0,
    ly: 0,
    lz: 3.1,
    radius: 3.2,
    holdDurationMs: 900,
    cooldownMs: 7000,
    label: 'Hold E · Crack High-Pressure Hydro Booster',
    effect: 'SPEED_SURGE',
    title: 'High-Pressure Mainline Surge',
    subtitle: 'UC Davis Domestic Water Tower #1',
    toast: 'Hydro booster cracked! Supercharged pedal momentum activated!',
    tone: 'cyan',
    surgeSpeed: 15,
    surgeSeconds: 9,
  });
}
