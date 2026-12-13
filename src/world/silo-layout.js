// Shared by the street importer, gameplay colliders and clearance checks.
/** @type {Array<[string,number,number,number,number,number]>} */
export const siloBlocks=[
  ['SILO_HALL',-308.5,345.1,60,10.2,8.6],
  ['SILO_WING',-323,358,14,55,9],
  ['BIKE_BARN',-239.8,360.9,13.2,39.2,8.3],
];
export const siloTower={x:-292.8,z:337.9,r:3.25};
export const truckOffsets=[10.9,5.4,16.4,-5.4,-10.9,-16.4];
export const shop={x:-284.5,z:474.3,yaw:.221};
export const shopFootprint=[[-19,0],[19,0],[19,13.4],[-19,13.4]].map(([u,v])=>[
  shop.x+u*Math.cos(shop.yaw)+v*Math.sin(shop.yaw),
  shop.z-u*Math.sin(shop.yaw)+v*Math.cos(shop.yaw),
]);
