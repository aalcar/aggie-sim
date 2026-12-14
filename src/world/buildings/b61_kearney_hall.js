import {residence} from './tercero.js';
export const META={
  id:'B61_KEARNEY',slug:'b61_kearney_hall',name:'Kearney Hall',district:'TERCERO',
  campusId:1192,origin:{x:-765,z:673,yaw:0},detailRadius:350,
  architecturalStyle:'Stepped stucco wings with a brick rotunda',
  references:['https://housing.ucdavis.edu/residence-halls/kearney-hall/',
    'https://housing.ucdavis.edu/residence-halls/kearney-hall/floor-plans/']
};
export function build(kit){residence(kit,true);}
