import {arena} from './pavilion.js';

export const META={
  id:'B50_UCU_PAVILION_ARENA',slug:'b50_ucu_pavilion_arena',
  name:'University Credit Union Center (The Pavilion)',district:'ATHLETICS_WEST',
  campusId:937,origin:{x:-843.32,z:9.65,yaw:1.5600},detailRadius:480,
  architecturalStyle:'Ribbed arena bowl, glazed perimeter galleries and concrete entry courts',
  references:['https://ucdavisaggies.com/facilities/university-credit-union-center/1',
    'https://ces.ucdavis.edu/sites/g/files/dgvnsk1856/files/styles/sf_landscape_16x9/public/media/images/University%20Credit%20Union%20Center.jpg?h=de0820c2&itok=V_fmFnv4',
    'https://ces.ucdavis.edu/sites/g/files/dgvnsk1856/files/styles/sf_slideshow_full/public/media/images/CES519-4.jpg?h=6f3285a6&itok=ht7c8kTc',
    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/100613/42409']
};
export function build(kit){
  kit.interact({id:'PAVILION_OVERTIME_BUZZER',lx:0,lz:4,radius:3.4,label:'Press E · Sound the overtime buzzer',
    effect:'BELL',title:'Overtime',subtitle:'University Credit Union Center',toast:'Head through either entrance to shoot on the Aggies’ court.'});
  arena(kit);
}
