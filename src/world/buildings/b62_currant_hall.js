import {residence} from './tercero.js';
export const META={
  id:'B62_CURRANT',slug:'b62_currant_hall',name:'Currant Hall',district:'TERCERO',
  campusId:1324,origin:{x:-603,z:528,yaw:0},detailRadius:350,
  architecturalStyle:'Orange stucco, red portal and glazed stair bay',
  references:['https://housing.ucdavis.edu/residence-halls/currant-hall/',
    'https://housing.ucdavis.edu/residence-halls/currant-hall/floor-plans/']
};
export function build(kit){residence(kit,false);}
