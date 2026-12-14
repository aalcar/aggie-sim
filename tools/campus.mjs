// Refresh from UC Davis campusmap.ucdavis.edu > AllBuildings and the UC Davis
// Building Footprints layer (ArcGIS item b91681e9dd3843c1b6b25c9f8491f7f7).
// Optional local files: node tools/campus.mjs AllBuildings.geojson Heights.geojson
import {readFile,writeFile} from 'node:fs/promises';
import {latLonToWorld} from '../contracts/WORLD_CONTRACT.js';

async function layer(path,service) {
  const query='/FeatureServer/0/query?where=1%3D1&outFields=*&outSR=4326&f=geojson';
  const data=path ? JSON.parse(await readFile(path, 'utf8')) : await (await fetch(service+query)).json();
  if(!data.features?.length || data.properties?.exceededTransferLimit) throw Error('Incomplete campus layer');
  return data.features;
}
const buildings=await layer(process.argv[2],'https://services6.arcgis.com/KsqDFceSbJQwtqnH/arcgis/rest/services/base_facilities');
const measurements=await layer(process.argv[3],'https://services9.arcgis.com/mt4kvYhNXSa5AqLG/arcgis/rest/services/UC_Davis_Building_Footprints');
const heights=new Map(measurements.map(({properties:p})=>[Number(p.arcgisDB_1),p]));
// Visual classifications from campus map photo_link images keyed by AllBuildings OBJECTID.
const appearance=JSON.parse(await readFile(new URL('./campus-appearance.json',import.meta.url), 'utf8'));
const records=[];
for (const {properties:p,geometry:g} of buildings) {
  const name=p.loc_name?.trim() || '';
  const measurement=Number(p.pk_CAAN) ? heights.get(Number(p.pk_CAAN)) : null;
  // The CAAN inventory supplies the primary use and a construction-era
  // cue. Retain only a decade, since dates differ among remodels and wings.
  const use=measurement?.arcgisDB33?.split(' ')[0] || p.type1;
  const date=measurement?.arcgisDB73;
  const era=date!=null?Math.floor(new Date(date).getUTCFullYear()/10)*10:0;
  const feet=measurement?.arcgisDB49;
  const [style,pitched]=appearance[p.OBJECTID] || [
    p.type1==='HD'?'dorm':/barn|shed|greenhouse|hangar|storage/i.test(name)?'industrial':'academic',false];
  const levels=measurement?.arcgisDB48 || 0;
  const measured=feet>0 && feet<400;
  const height=measured ? Number((feet*.3048).toFixed(2)) : levels ? levels*3.7 : style==='industrial'?5:9;
  const rings=g.type==='Polygon'?[g.coordinates]:g.coordinates;
  for(const polygon of rings) {
    const coordinates=polygon.map(r=>r.slice(0,-1).map(([lon,lat])=>{
      const {x,z}=latLonToWorld(lat,lon);
      return [Number(x.toFixed(2)),Number(z.toFixed(2))];
    }));
    records.push({id:p.OBJECTID,name,style,use,era,height,levels,measured,photo:Boolean(appearance[p.OBJECTID]),pitched,footprint:coordinates[0],holes:coordinates.slice(1)});
  }
}
await writeFile(new URL('../data/campus.json',import.meta.url),JSON.stringify(records));
console.log(records.length,'parts',records.filter(r=>r.name).length,'named',Object.keys(appearance).length,'photo classifications');
