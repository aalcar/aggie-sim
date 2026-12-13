// Zero-dependency regression checks for campus data and the route to the counter.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {wallDistance} from '../src/world/footprint.js';
import {CAMPUS_LANDMARKS,latLonToWorld} from '../contracts/WORLD_CONTRACT.js';
import {bounds,campusChunks} from '../src/world/campus.js';
const read=async file=>JSON.parse(await readFile(new URL('../data/'+file+'.json',import.meta.url), 'utf8'));
const records=await read('campus');
const ids=new Set(records.map(r=>r.id));
assert(ids.size>=1490);
for(const b of records) {
  assert(b.height>0 && Number.isFinite(b.height));
  assert(b.footprint.length>=3 && b.footprint.flat().every(Number.isFinite));
}
const grouped=campusChunks(records);
assert.equal(Object.values(grouped.chunks).flatMap(c=>c.buildings).length,records.length);
const game=campusChunks(records,await read('davis_chunks'));
const buildings=Object.values(game.chunks).flatMap(c=>c.buildings).filter(b=>b.footprint);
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
assert(Math.min(...wings.map(b=>wallDistance(b,x,z).distance))<10);
assert(buildings.every(b=>wallDistance(b,x,z).distance>2));
const court={footprint:[[0,0],[20,0],[20,20],[0,20]],holes:[[[5,5],[5,15],[15,15],[15,5]]]};
assert.equal(wallDistance(court,10,10).distance,5);
assert.equal(wallDistance(court,4,10).distance,-1);
console.log(streets.length,'continuous street centerlines and clear Death Star arrival');

// Trace the bike racks, landmark, West Bike-Portico courtyard walkthrough, and N-S Portal breezeway against b02_shields_library ground colliders & merged buildings.
const b02 = await import('../src/world/buildings/b02_shields_library.js');
const sh = latLonToWorld(CAMPUS_LANDMARKS.SHIELDS_LIBRARY.lat, CAMPUS_LANDMARKS.SHIELDS_LIBRARY.lon);
const { x: ox, z: oz, yaw } = b02.META.origin;
const b02LocalToWorld = (lx, lz) => {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  return { x: ox + c * lx + s * lz, z: oz - s * lx + c * lz };
};
/** @type {any[]} */
const b02GroundColliders = [];
const noopHandle = { setPos() {}, setRot() {}, setScale() {} };
/** @type {any} */
const matsProxy = new Proxy({}, { get: (_t, prop) => String(prop) });
const pushBoxCollider = (lx, lz, w, d, baseOffset, ry = 0) => {
  const center = b02LocalToWorld(lx, lz);
  const totYaw = yaw + ry;
  const c = Math.cos(totYaw);
  const s = Math.sin(totYaw);
  const hw = Math.max(0.15, w * 0.5);
  const hd = Math.max(0.15, d * 0.5);
  const footprint = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(
    ([ix, iz]) => [center.x + c * ix * hw + s * iz * hd, center.z - s * ix * hw + c * iz * hd],
  );
  b02GroundColliders.push({ kind: 'poly', footprint, holes: [], baseOffset });
};
b02.build({
  mats: matsProxy,
  box(w, h, d, lx, ly, lz, _mat, opts = {}) {
    if (opts?.solid === true) {
      const baseOffset = Math.max(0, ly - h * 0.5);
      if (baseOffset <= 2.5) pushBoxCollider(lx, lz, w, d, baseOffset, opts.ry ?? 0);
    }
    return noopHandle;
  },
  cyl(rTop, rBot, h, lx, ly, lz, _mat, opts = {}) {
    if (opts?.solid === true) {
      const baseOffset = Math.max(0, ly - h * 0.5);
      if (baseOffset <= 2.5) {
        const pos = b02LocalToWorld(lx, lz);
        b02GroundColliders.push({ kind: 'circle', x: pos.x, z: pos.z, radius: Math.max(Math.abs(rTop), Math.abs(rBot), 0.15), baseOffset });
      }
    }
    return noopHandle;
  },
  cone(r, h, lx, ly, lz, _mat, opts = {}) {
    if (opts?.solid === true) {
      const baseOffset = Math.max(0, ly - h * 0.5);
      if (baseOffset <= 2.5) {
        const pos = b02LocalToWorld(lx, lz);
        b02GroundColliders.push({ kind: 'circle', x: pos.x, z: pos.z, radius: r, baseOffset });
      }
    }
    return noopHandle;
  },
  sphere(r, lx, ly, lz, _mat, opts = {}) {
    if (opts?.solid === true) {
      const baseOffset = Math.max(0, ly - r);
      if (baseOffset <= 2.5) {
        const pos = b02LocalToWorld(lx, lz);
        b02GroundColliders.push({ kind: 'circle', x: pos.x, z: pos.z, radius: r, baseOffset });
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
      const pos = b02LocalToWorld(lx, lz);
      b02GroundColliders.push({ kind: 'circle', x: pos.x, z: pos.z, radius: opts.circleRadius, baseOffset });
    } else {
      pushBoxCollider(lx, lz, w, d, baseOffset);
    }
  },
  interact() {},
  animate() {},
});

const isShieldsClear = (wx, wz, margin = 0.5) => {
  if (boxes.some((box) => wx >= box.left - margin && wx <= box.right + margin && wz >= box.top - margin && wz <= box.bottom + margin)) {
    return false;
  }
  for (const c of b02GroundColliders) {
    const dist = c.kind === 'circle' ? Math.hypot(wx - c.x, wz - c.z) - c.radius : wallDistance(c, wx, wz).distance;
    if (dist < margin) return false;
  }
  return true;
};

for (const dx of [-12, 0, 12]) {
  assert(isShieldsClear(sh.x + dx, sh.z - 12), `Shields bike rack dx=${dx} blocked`);
}
assert(isShieldsClear(0, sh.z), 'SHIELDS_LIBRARY landmark (0, sh.z) blocked');
for (let wx = -34; wx <= 34; wx += 0.5) {
  assert(isShieldsClear(wx, sh.z), `Shields West Bike-Portico / 60x28m Courtyard walkthrough blocked at wx=${wx}`);
}
for (let wz = sh.z - 46; wz <= sh.z + 46; wz += 0.5) {
  const pt = b02LocalToWorld(-2, wz - oz);
  assert(isShieldsClear(pt.x, pt.z), `Shields N-S Portal breezeway (lx=-2) blocked at wz=${wz.toFixed(1)}`);
}
console.log('Shields bike racks, landmark, West Bike-Portico courtyard & N-S Portal breezeway clear');
