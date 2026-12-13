// Refresh UC Davis Tree Database points within the main campus envelope.
import {writeFile} from 'node:fs/promises';
import {latLonToWorld} from '../contracts/WORLD_CONTRACT.js';

const service='https://gis.ucdavis.edu/server/rest/services/UC_Davis_Tree_Database_2020B/FeatureServer/0/query';
const trees=[];
const ids=new Set();
async function collectPage(last) {
  const params=new URLSearchParams({
    where:"Status='Alive' AND OBJECTID>"+last,geometry:'-121.762,38.532,-121.745,38.547',geometryType:'esriGeometryEnvelope',
    inSR:'4326',spatialRel:'esriSpatialRelIntersects',outFields:'OBJECTID,Genus,Height_ft',
    returnGeometry:'true',outSR:'4326',orderByFields:'OBJECTID',f:'geojson',
    resultRecordCount:'1000'
  });
  const response=await fetch(service+'?'+params);
  const {features}=await response.json();
  if(!features) throw Error('Missing UC Davis tree survey page at '+last);
  for(const {geometry,properties:p} of features){
    if(ids.has(p.OBJECTID)) throw Error('Repeated tree page');
    ids.add(p.OBJECTID);
    const [lon,lat]=geometry.coordinates;
    const {x,z}=latLonToWorld(lat,lon);
    const feet=p.Height_ft?.match(/\d+/g)?.map(Number);
    const height=feet?.length===2?(feet[0]+feet[1])/2:feet?.[0]||25;
    const point=[Math.round(x*10)/10,Math.round(z*10)/10,Math.round(height*.3048)];
    if(p.Genus==='Sequoia'||p.Genus==='Sequoiadendron') point.push(1);
    trees.push(point);
  }
  if(features.length) await collectPage(features.at(-1).properties.OBJECTID);
}
await collectPage(0);
if(!trees.length) throw Error('Empty campus tree survey');
await writeFile(new URL('../data/campus-trees.json',import.meta.url),JSON.stringify(trees));
console.log(trees.length,'survey tree positions');
