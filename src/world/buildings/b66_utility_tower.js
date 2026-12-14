import {buildTower} from './waterTower.js';

export const META={
  id:'B66_UTILITY_TOWER',slug:'b66_utility_tower',name:'Touchdown Tower',
  district:'ATHLETICS',campusId:817,origin:{x:-849.48,z:442.085,yaw:0},detailRadius:950,
  architecturalStyle:'Four-leg irrigating water tower with crown rail and service balcony',
  references:['https://facilities.ucdavis.edu/news/protecting-landmark-uc-davis-water-tower-restoration-underway',
    'https://foa.ucdavis.edu/sites/g/files/dgvnsk3426/files/media/images/20251011-tower-above-homecoming-crowd-thumb.jpg',
    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/201235/84819']
};
export function build(kit){
  buildTower(kit,true);
  kit.interact({id:'TOUCHDOWN_TOWER',lx:3,lz:0,radius:3,cooldownMs:8000,effect:'SHOWCASE',
    label:'Press E · Touchdown Tower',title:'Touchdown Tower',subtitle:'Campus irrigation',
    toast:'This 148-foot tower holds 100,000 gallons for campus landscaping.'});
}
