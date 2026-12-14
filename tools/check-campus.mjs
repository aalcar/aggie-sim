// Zero-dependency regression checks for campus data and the route to the counter.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {shopFootprint,siloBlocks,truckOffsets} from '../src/world/silo-layout.js';
import {housingProfile,apartmentRoom,housingPaths,housingStreets} from '../src/world/westHousing.js';
import {studyRoom} from '../src/world/residences.js';
import {WEST_WALKS} from '../src/world/arboretum.js';
import {wallDistance} from '../src/world/footprint.js';
import {CAMPUS_LANDMARKS,latLonToWorld} from '../contracts/WORLD_CONTRACT.js';
import {SPOTS} from '../src/crime/spots.js';
import {crossings,crossingFloor,freeway,guardDeck} from '../src/world/sr113.js';
import {village} from '../src/world/neighborhoods.js';
import {campusWall,facadeProfile,standaloneCampusModels} from '../src/world/campusFacades.js';
import {bounds,campusChunks,polysInteriorOverlap} from '../src/world/campus.js';
const read=async file=>JSON.parse(await readFile(new URL('../data/'+file+'.json',import.meta.url), 'utf8'));
const records=await read('campus');
const ids=new Set(records.map(r=>r.id));
assert(ids.size>=1490);
for(const b of records) {
  assert(b.height>0 && Number.isFinite(b.height));
  assert(b.footprint.length>=3 && b.footprint.flat().every(Number.isFinite));
}
// The center of this U sits outside its walls. A courtyard pavilion fits,
// but another copy of the shell with the opposite winding does not.
const testCourt={footprint:[[0,0],[12,0],[12,12],[9,12],[9,3],[3,3],[3,12],[0,12]]};
const island={footprint:[[5,5],[7,5],[7,7],[5,7]]};
assert(!polysInteriorOverlap(testCourt,island));
assert(polysInteriorOverlap(testCourt,{footprint:testCourt.footprint.toReversed()}));
const block={...testCourt,footprint:testCourt.footprint.map(([x,z])=>[x+3000,z])};
const detailed={...block,id:653,name:'The Grove'};
const fixture=campusChunks([{...block,id:999},detailed],{chunks:{'12,0':{cx:12,cz:0,buildings:[block]}}});
assert.deepEqual(Object.values(fixture.chunks).flatMap(c=>c.buildings),[detailed]);
const grouped=campusChunks(records);
assert.equal(Object.values(grouped.chunks).flatMap(c=>c.buildings).length,records.length);
const game=campusChunks(records,await read('davis_chunks'));
const buildings=Object.values(game.chunks).flatMap(c=>c.buildings).filter(b=>b.footprint);
for(const id of [653,715,1407,586,636,1112]){
  assert.equal(buildings.filter(b=>b.id===id).length,1);
}
assert(standaloneCampusModels.has(1407) && !standaloneCampusModels.has(653));
for(const [x,z] of [[-474.7,332],[-474.7,351],[-474.7,365],[-486,379],[-469,387]]){
  for(const b of buildings) assert(wallDistance(b,x,z).distance>.6,'Blocked Grove path at '+[x,z]);
}
// Exercise facade dimensions even on short wall fragments and unusually tall roofs.
const checkFace=(s,w,lo,hi,out)=>assert(w>0 && hi>lo && [s,w,lo,hi,out].every(Number.isFinite));
const checkBeam=(s,w,h,d,y,out)=>assert(w>0 && h>0 && d>0 && [s,w,h,d,y,out].every(Number.isFinite));
for(const b of records){
  assert(b.use && Number.isInteger(b.era));
  const site={...b,campusId:b.id,height:Math.max(b.height,3.2)};
  const p=facadeProfile(site,{wall:0,trim:0,roof:0});
  for(const len of [3,6,26]) campusWall(site,p,len,len>5,checkFace,checkBeam);
}
assert.equal(buildings.filter(b=>village(b.id)).length,46);
assert.equal(buildings.filter(b=>b.id>=899 && b.id<=912).length,14);
assert.equal(buildings.filter(b=>b.name==='Davis Commons').length,2);
assert.equal(buildings.filter(b=>b.name==='Regal Davis Holiday').length,1);
for(const b of crossings){
  assert(Math.abs(freeway(b.z,0,0)[0]-b.x)<.1);
  for(const d of [-1,1]){
    let y=0,peak=0;
    for(let i=-b.run;i<=b.run;i++){
      const u=i*d,next=crossingFloor(b.x+u,b.z+u*b.grade,y);
      assert(Math.abs(next-y)<.14,'Discontinuous approach to '+b.name);
      peak=Math.max(peak,next);
      y=next;
    }
    assert(peak>6 && y<.11);
    for(let offset=-20;offset<=20;offset+=.5){
      const z=b.z+offset;
      assert.equal(crossingFloor(freeway(z,d*18,0)[0],z,0),0);
    }
    const rider={x:b.x,z:b.z+d*(b.width/2-.23),vx:0,vz:4*d,y:peak};
    guardDeck(rider,.4);
    assert(Math.abs(rider.z-b.z)<b.width/2-.4);
  }
}
const western=buildings.filter(b=>Math.abs(b.footprint[0][0]+1640)<160);
for(let z=-1050;z<1050;z+=2){
  const x=freeway(z,0,0)[0];
  for(const b of western) assert(wallDistance(b,x,z).distance>24,'SR 113 obstructed by '+b.id);
}
// Walk through the opening and around the furniture to both bedrooms.
const west=buildings.filter(b=>housingProfile(b.id));
assert.equal(west.length,25);
for(const b of west){
  const profile=housingProfile(b.id);
  assert(profile);
  if(profile.service) continue;
  const room=apartmentRoom(b,profile);
  assert(room,'No unit fits '+b.id);
  const walls=[{footprint:room.ringCut},...room.obstacles];
  for(const side of [-1,1]){
    const path=profile.center?[[0,-3],[0,4.25]]:profile.green?
      [[0,-3],[0,1.92],[side*2.57,1.92],[side*2.57,4.55]]:
      [[0,-3],[0,3.24],[side*2.85,3.24],[side*2.85,5.41]];
    for(let i=1;i<path.length;i++){
      const [a,c]=path[i-1],[s,d]=path[i];
      for(let j=0;j<=36;j++){
        const [x,z]=room.point(a+(s-a)*j/36,c+(d-c)*j/36);
        for(const wall of walls) assert(wallDistance(wall,x,z).distance>.33,
          'Blocked housing route '+b.id+' side '+side+' leg '+i+' step '+j);
      }
    }
  }
}
const nearby=buildings.filter(b=>b.footprint[0][0]<-1150 && b.footprint[0][0]>-2700 && b.footprint[0][1]<350);
for(const path of [...housingPaths,...housingStreets]){
  const radius=housingStreets.includes(path)?3.3:1.18;
  for(let j=1;j<path.length;j++){
    const [x,z]=path[j-1],[u,v]=path[j],steps=Math.ceil(Math.hypot(u-x,v-z));
    for(let i=0;i<=steps;i++){
      const a=x+(u-x)*i/steps,c=z+(v-z)*i/steps;
      for(const b of nearby){
        if(Math.hypot(a-b.footprint[0][0],c-b.footprint[0][1])>140) continue;
        assert(wallDistance(b,a,c).distance>radius,'Housing path intersects '+b.id+' at '+a+', '+c);
      }
    }
  }
}
// All fifteen Tercero residences must survive the landmark and dairy filters.
const studyIds=[1193,1260,1261,1262,1322,1323,1325,1326,1327,1328,1361,1362,1363];
for(const id of [1192,1324,...studyIds]){
  const hall=buildings.find(b=>b.id===id);
  assert(hall,'Missing Tercero hall '+id);
  if(!studyIds.includes(id)) continue;
  const study=studyRoom(hall);
  assert(study,'Missing study entrance '+id);
  for(let step=-12;step<=16;step++){
    const [x,z]=study.point(0,step/4);
    assert(wallDistance({footprint:study.ringCut},x,z).distance>.55,'Blocked study entrance '+id);
  }
}
const gardenBuildings=buildings.filter(b=>b.footprint[0][0]<-550 && b.footprint[0][1]>1000);
for(const path of WEST_WALKS) for(let i=1;i<path.length;i++){
  const [x,z]=path[i-1],[u,v]=path[i],steps=Math.ceil(Math.hypot(u-x,v-z));
  for(let j=0;j<=steps;j++){
    const px=x+(u-x)*j/steps,pz=z+(v-z)*j/steps;
    for(const b of gardenBuildings){
      if(Math.hypot(px-b.footprint[0][0],pz-b.footprint[0][1])<120)
        assert(wallDistance(b,px,pz).distance>1.3,'Garden walk crosses building '+b.id);
    }
  }
}
// Bounding spans in world metres. A global rescale or over-aggressive
// overlap filter should fail here even if the source catalog still loads.
/** @type {Array<[string,number,number]>} */
const spans=[
  ['Walker Hall',86,56],['Sproul Hall',42,24],['Student Community Center',65,50],
  ['Khaira Lecture Hall',40,39],['Giedt Hall',52,45],['Briggs Hall',123,108],
  ['Bainer Hall',170,135],['Physics Building',70,72],['Kemper Hall',117,73],
  ['Ghausi Hall',43,89],['Latitude Dining Commons',41,83],
  ['Segundo Electric Vehicle Garage',6,31],['Pavilion Parking Structure',108,74],
  ['Gateway Parking Structure',134,87],['Quad Parking Structure',106,72],
];
for(const [name,width,depth] of spans){
  const b=buildings.find(item=>item.name===name);
  assert(b,'Missing '+name);
  const {left,right,top,bottom}=bounds(b);
  assert(Math.abs(right-left-width)<1 && Math.abs(bottom-top-depth)<1,name+' scale');
}
assert(buildings.some(b=>b.id===2878),'Missing Hutchison booth');
for(const id of [578,579,580,1071,1072]) assert(buildings.some(b=>b.id===id),'Missing Silo district part '+id);
assert.equal(truckOffsets.length,6);
const barn=siloBlocks.find(([name])=>name==='BIKE_BARN');
assert(barn && barn[1]-barn[3]/2 > -252,'Bike Barn must clear the truck canopy');
assert(records.some(b=>b.id===236) && !buildings.some(b=>b.id===236),'Heitman should appear only in survey mode');
for(let y=439;y<=465;y++) for(const b of buildings){
  if(b.footprint[0][0]>-400 && b.footprint[0][0]<-180)
    assert(wallDistance(b,-285,y).distance>1,'ESDC approach obstructed at '+y);
}
const market=buildings.find(b=>b.id===1072);
assert(market && bounds(market).top>361+Math.max(...truckOffsets)+3);
assert(shopFootprint.every(([,z])=>z>bounds(market).bottom));
assert(wallDistance({footprint:shopFootprint},-286,465.5).distance>1,'ESDC viewing aisle blocked');
const boxes=buildings.map(bounds);
const route=[[0,0],[0,-18],[-11,-18],[-11,-27]];
for(let i=1;i<route.length;i++) {
  const [x,z]=route[i-1], [u,v]=route[i];
  for(let step=0;step<=100;step++) {
    const a=x+(u-x)*step/100,b=z+(v-z)*step/100;
    assert(!boxes.some(c=>a>=c.left-.5 && a<=c.right+.5 && b>=c.top-.5 && b<=c.bottom+.5));
  }
}
console.log(ids.size,'UC Davis records,',records.length,'parts,',buildings.length,'in game alongside custom landmarks');

const survey=await read('davis');
const streets=game.roads.filter(r=>r.kind==='road');
assert.deepEqual(streets.map(r=>r.points),survey.paths.filter(([k])=>k==='road').map(([,line])=>line));
const ds=CAMPUS_LANDMARKS.DEATH_STAR;
const {x,z}=latLonToWorld(ds.lat,ds.lon);
const wings=buildings.filter(b=>b.name==='Social Sciences & Humanities');
assert.equal(wings.length,4);
// Walk the bent passage from the north stairs through the sunken court
// and out the narrow southeast slot. Test between corners as well as at them.
const passage=[
  [125.21,-165.75],[120.65,-158.57],[124.07,-154.63],[124.54,-153.14],
  [119.72,-145.54],[118.56,-140.36],[127,-135],[135.25,-125.61],
  [140.32,-122.4],[142.35,-118.14],[154,-110.75],[157.08,-115.6],
  [162.31,-112.28],[167.28,-107.05],
];
for(let i=1;i<passage.length;i++){
  const [a,b]=passage[i-1],[c,d]=passage[i];
  for(let step=0;step<=50;step++){
    const px=a+(c-a)*step/50, pz=b+(d-b)*step/50;
    assert(wings.every(wing=>wallDistance(wing,px,pz).distance>1.3),'Blocked SSH passage '+i);
  }
}
assert(Math.min(...wings.map(b=>wallDistance(b,x,z).distance))<10);
assert(buildings.every(b=>wallDistance(b,x,z).distance>2));
const court={footprint:[[0,0],[20,0],[20,20],[0,20]],holes:[[[5,5],[5,15],[15,15],[15,5]]]};
assert.equal(wallDistance(court,10,10).distance,5);
assert.equal(wallDistance(court,4,10).distance,-1);
console.log(streets.length,'continuous street centerlines and clear Death Star arrival');

// Verify campus-wide BIKE_RACK distribution (>= 8 hubs, SHIELDS_RACK_1 preserved, all > 60m from Shields Library & clear of buildings),
// plus walkable ground-floor interiors & portals for Shields Library (b02) and Memorial Union (b01).
const sh = latLonToWorld(CAMPUS_LANDMARKS.SHIELDS_LIBRARY.lat, CAMPUS_LANDMARKS.SHIELDS_LIBRARY.lon);
const b01 = await import('../src/world/buildings/b01_memorial_union.js');
const b02 = await import('../src/world/buildings/b02_shields_library.js');
const noopHandle = { setPos() {}, setRot() {}, setScale() {} };
/** @type {any} */
const matsProxy = new Proxy({}, { get: (_t, prop) => String(prop) });

function collectGroundColliders(mod) {
  const { x: ox, z: oz, yaw } = mod.META.origin;
  const toWorld = (lx, lz) => {
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    return { x: ox + c * lx + s * lz, z: oz - s * lx + c * lz };
  };
  /** @type {any[]} */
  const ground = [];
  const pushBox = (lx, lz, w, d, baseOffset, ry = 0) => {
    const center = toWorld(lx, lz);
    const totYaw = yaw + ry;
    const c = Math.cos(totYaw);
    const s = Math.sin(totYaw);
    const hw = Math.max(0.15, w * 0.5);
    const hd = Math.max(0.15, d * 0.5);
    const footprint = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(
      ([ix, iz]) => [center.x + c * ix * hw + s * iz * hd, center.z - s * ix * hw + c * iz * hd],
    );
    ground.push({ kind: 'poly', footprint, holes: [], baseOffset });
  };
  mod.build({
    mats: matsProxy,
    box(w, h, d, lx, ly, lz, _mat, opts = {}) {
      if (opts?.solid === true) {
        const baseOffset = Math.max(0, ly - h * 0.5);
        if (baseOffset <= 2.5) pushBox(lx, lz, w, d, baseOffset, opts.ry ?? 0);
      }
      return noopHandle;
    },
    cyl(rTop, rBot, h, lx, ly, lz, _mat, opts = {}) {
      if (opts?.solid === true) {
        const baseOffset = Math.max(0, ly - h * 0.5);
        if (baseOffset <= 2.5) {
          const pos = toWorld(lx, lz);
          ground.push({ kind: 'circle', x: pos.x, z: pos.z, radius: Math.max(Math.abs(rTop), Math.abs(rBot), 0.15), baseOffset });
        }
      }
      return noopHandle;
    },
    cone(r, h, lx, ly, lz, _mat, opts = {}) {
      if (opts?.solid === true) {
        const baseOffset = Math.max(0, ly - h * 0.5);
        if (baseOffset <= 2.5) {
          const pos = toWorld(lx, lz);
          ground.push({ kind: 'circle', x: pos.x, z: pos.z, radius: r, baseOffset });
        }
      }
      return noopHandle;
    },
    sphere(r, lx, ly, lz, _mat, opts = {}) {
      if (opts?.solid === true) {
        const baseOffset = Math.max(0, ly - r);
        if (baseOffset <= 2.5) {
          const pos = toWorld(lx, lz);
          ground.push({ kind: 'circle', x: pos.x, z: pos.z, radius: r, baseOffset });
        }
      }
      return noopHandle;
    },
    ring() { return noopHandle; },
    arch() {},
    gable() {},
    sign() { return noopHandle; },
    light() {},
    collide(lx, lz, w, d, _h = 3, opts = {}) {
      const baseOffset = opts?.baseOffset ?? 0;
      if (baseOffset > 2.5) return;
      if (opts?.circleRadius && opts.circleRadius > 0) {
        const pos = toWorld(lx, lz);
        ground.push({ kind: 'circle', x: pos.x, z: pos.z, radius: opts.circleRadius, baseOffset });
      } else {
        pushBox(lx, lz, w, d, baseOffset);
      }
    },
    interact() {},
    animate() {},
  });
  return { toWorld, ground };
}

const b01Data = collectGroundColliders(b01);
const b02Data = collectGroundColliders(b02);
const b01Cols = b01Data.ground;
const b02Cols = b02Data.ground;

const isClear = (cols, wx, wz, margin = 0.45) => {
  if (boxes.some((box) => wx >= box.left - margin && wx <= box.right + margin && wz >= box.top - margin && wz <= box.bottom + margin)) {
    return false;
  }
  for (const c of cols) {
    const dist = c.kind === 'circle' ? Math.hypot(wx - c.x, wz - c.z) - c.radius : wallDistance(c, wx, wz).distance;
    if (dist < margin) return false;
  }
  return true;
};

const assertSegmentClear = (cols, toWorld, x0, z0, x1, z1, label, margin = 0.45) => {
  const steps = Math.max(4, Math.ceil(Math.hypot(x1 - x0, z1 - z0) * 2));
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const lx = x0 + (x1 - x0) * f;
    const lz = z0 + (z1 - z0) * f;
    const pt = toWorld(lx, lz);
    assert(isClear(cols, pt.x, pt.z, margin), `${label} blocked at local (${lx.toFixed(1)}, ${lz.toFixed(1)})`);
  }
};

// 1. Campus-wide BIKE_RACK hubs
const bikeRacks = SPOTS.filter((s) => s.kind === 'BIKE_RACK');
assert(bikeRacks.length >= 8, `Expected >= 8 distributed BIKE_RACK spots, found ${bikeRacks.length}`);
assert(bikeRacks.some((r) => r.id === 'SHIELDS_RACK_1'), 'SHIELDS_RACK_1 ID must exist for verify.mjs');
for (const r of bikeRacks) {
  assert(Math.hypot(r.x - sh.x, r.z - sh.z) > 60, `Bike rack ${r.id} should be moved away from Shields Library`);
  assert(isClear([...b01Cols, ...b02Cols], r.x, r.z, 0.5), `Bike rack ${r.id} (${r.x}, ${r.z}) blocked`);
}

// The west lobby is the exterior entry. Both former through passages
// and the opening directly from the vestibule to the courtyard are sealed.
assert(isClear(b02Cols,0,sh.z),'Library landmark blocked');
for(const [u,v] of [[-2,-42],[-2,40],[-2,-14],[-2,14],[-33,-8],[-57,-5]]){
  const p=b02Data.toWorld(u,v);
  assert(!isClear(b02Cols,p.x,p.z,.2),'Missing Shields wall at '+[u,v]);
}
assertSegmentClear(b02Cols,b02Data.toWorld,-66,-11.5,-47,-11.5,'Shields west entry');
assertSegmentClear(b02Cols,b02Data.toWorld,-47,-11.5,-47,7,'Shields lobby to circulation');
assertSegmentClear(b02Cols,b02Data.toWorld,-47,-28,-19,-28,'Archives to reading room');
assertSegmentClear(b02Cols, b02Data.toWorld, -2, -28, -20, -28, 'Shields 1940 NW Reading Room entry');
assertSegmentClear(b02Cols, b02Data.toWorld, -19, -28, -19, -12, 'Shields 1940 NW Courtyard exit');
assertSegmentClear(b02Cols, b02Data.toWorld, -2, -28, 15, -28, 'Shields 1940 NE Reading Room entry');
assertSegmentClear(b02Cols, b02Data.toWorld, 15, -28, 15, -12, 'Shields 1940 NE Courtyard exit');
assertSegmentClear(b02Cols, b02Data.toWorld, -47, -25, -47, -14, 'Shields Special Collections south door');
assertSegmentClear(b02Cols, b02Data.toWorld, -47, -4, -47, 7, 'Shields West Lobby main entrance');
// Verify West Rotunda interior center is clear while curved west outer rim stops wall-clipping
const rotCenter = b02Data.toWorld(-61.5, 6.5);
assert(isClear(b02Cols, rotCenter.x, rotCenter.z, 0.45), 'Shields West Rotunda interior blocked');
const rotRimOuter = b02Data.toWorld(-66.85, 6.5);
assert(!isClear(b02Cols, rotRimOuter.x, rotRimOuter.z, 0.25), 'Shields West Rotunda outer rim should be solid');
assertSegmentClear(b02Cols, b02Data.toWorld, -47, 7, -30, 7, 'Shields Lobby to Courtyard exit');
assertSegmentClear(b02Cols, b02Data.toWorld, 24, 0, 33, 0, 'Shields East Stacks Courtyard entrance');
assertSegmentClear(b02Cols, b02Data.toWorld, 2, 27, 15, 27, 'Shields South Reading Wing portal');
assertSegmentClear(b02Cols, b02Data.toWorld, 15, 27, 15, 12, 'Shields South Courtyard exit');

// 3. Memorial Union (b01): Concourse, CoHo, Campus Store, Games Area & North Terminal Lounge
assertSegmentClear(b01Cols, b01Data.toWorld, -3, 22, -3, -10, 'MU Central Renewal Concourse N-S walk');
assertSegmentClear(b01Cols, b01Data.toWorld, -3, 14.5, -22, 14.5, 'MU Concourse to CoHo bridge passage');
assertSegmentClear(b01Cols, b01Data.toWorld, -15, 39, -31.5, 39, 'MU CoHo East Patio main doorway');
assertSegmentClear(b01Cols, b01Data.toWorld, -34, 49, -34, 60, 'MU CoHo South Terrace exit');
assertSegmentClear(b01Cols, b01Data.toWorld, 29, 46, 29, 32, 'MU Campus Store South Canopy main entrance');
assertSegmentClear(b01Cols, b01Data.toWorld, 12.8, 35, 12.8, 27.2, 'MU Walk-in Games Area loggia');
assertSegmentClear(b01Cols, b01Data.toWorld, 41, -63, 41, -50, 'MU North Unitrans Terminal lounge');
assertSegmentClear(b01Cols, b01Data.toWorld, 8, 5, 24, 5, 'MU East Concourse to Tower Ground Gallery');
assertSegmentClear(b01Cols, b01Data.toWorld, 12, 0, 12, -10, 'MU NE Concourse portal to Courtyard');

console.log(`Walkable Shields (b02), MU (b01), and ${bikeRacks.length} campus-wide bike racks verified`);
