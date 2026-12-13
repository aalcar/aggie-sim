/**
 * Crime interaction spots, security cameras and heat hide zones, in world meters.
 * Everything derives from contract lat/lon so markers line up with Astra's buildings.
 * Angles here: radians in the XZ plane, 0 = +X (east), PI/2 = +Z (south).
 */
import { PARODY_TARGETS, CAMPUS_LANDMARKS, latLonToWorld } from '../../contracts/WORLD_CONTRACT.js';
import { storeWorldPoint } from '../world/storefronts.js';

const at = (o) => latLonToWorld(o.lat, o.lon);

/** kind: REGISTER | BATHROOM | COUNTERFEIT | COW | COFFEE | BIKE_RACK | FENCE | CHOP | CAMPUS_HEIST */
export const SPOTS = [];

for (const s of Object.values(PARODY_TARGETS)) {
  const reg = storeWorldPoint(s.id, 0.2, 0);
  const bath = storeWorldPoint(s.id, 7.15, 0);
  // Register sits inside the storefront counter bay; require walking indoors to breach.
  SPOTS.push({ id: `${s.id}:REGISTER`, kind: 'REGISTER', storeId: s.id, x: reg.x, z: reg.z, radius: 2.2, name: s.displayName });
  // Bathroom sits out back right against the alley restroom door.
  SPOTS.push({ id: `${s.id}:BATHROOM`, kind: 'BATHROOM', storeId: s.id, x: bath.x, z: bath.z, radius: 2.2, name: `${s.displayName} restroom` });
}

// Walk-up order window counter under each store's south awning: pass counterfeit bills during open hours.
for (const s of Object.values(PARODY_TARGETS)) {
  const cnt = storeWorldPoint(s.id, -2.35, 2.35);
  SPOTS.push({ id: `${s.id}:COUNTER`, kind: 'COUNTERFEIT', storeId: s.id, x: cnt.x, z: cnt.z, radius: 1.9, name: `${s.displayName} counter` });
}

// Cows are not fixed spots: crime tips the live wandering herd from 'cows:update' (src/world/ambient.js).

const mu = at(CAMPUS_LANDMARKS.MU_SPAWN);
SPOTS.push({ id: 'COHO_COFFEE', kind: 'COFFEE', x: mu.x + 9.2, z: mu.z - 1.2, radius: 2.4, name: 'CoHo' });

const shields = at(CAMPUS_LANDMARKS.SHIELDS_LIBRARY);
[-12, 0, 12].forEach((dx, i) => SPOTS.push({
  id: `SHIELDS_RACK_${i}`, kind: 'BIKE_RACK', x: shields.x + dx, z: shields.z - 12, radius: 3, name: 'Shields bike rack',
}));

const fence = at(CAMPUS_LANDMARKS.ARBORETUM_FENCE);
SPOTS.push({ id: 'ARBORETUM_FENCE', kind: 'FENCE', x: fence.x, z: fence.z, radius: 6, name: 'Arboretum Culvert Fence' });

const depot = at(CAMPUS_LANDMARKS.AMTRAK_DEPOT);
SPOTS.push({ id: 'DEPOT_CHOP', kind: 'CHOP', x: depot.x + 5.2, z: depot.z + 10, radius: 3.0, name: 'Depot chop shop' });

const silo = at(CAMPUS_LANDMARKS.SILO_CASINO);
SPOTS.push(
  { id: 'MU_BOOKSTORE_CART', kind: 'CAMPUS_HEIST', x: mu.x - 13.0, z: mu.z - 10.6, radius: 2.4, name: 'MU Bookstore Textbook Cart', holdMs: 3200, payout: [180, 420], heatStars: 1, cooldownS: 150 },
  { id: 'COHO_TIPJAR', kind: 'CAMPUS_HEIST', x: mu.x + 14.2, z: mu.z - 1.4, radius: 2.2, name: 'CoHo Espresso Tip Jar', holdMs: 2000, payout: [65, 150], heatStars: 1, cooldownS: 120 },
  { id: 'TAPS_CITATION_VAULT', kind: 'CAMPUS_HEIST', x: -765.6, z: 121.0, radius: 2.8, name: 'TAPS Citation Lockbox', holdMs: 4800, payout: [500, 1350], heatStars: 2, cooldownS: 210 },
  { id: 'SILO_FOOD_TRUCK', kind: 'CAMPUS_HEIST', x: silo.x + 27.4, z: silo.z + 19.8, radius: 2.5, name: 'Silo Food Truck Cashbox', holdMs: 3000, payout: [140, 340], heatStars: 1, cooldownS: 150 },
);

/** One sweeping security camera per store mounted outside the front awning covering the doorway & street getaway, never indoors at REGISTER. */
export const CAMERAS = Object.values(PARODY_TARGETS).map((s) => {
  const cam = storeWorldPoint(s.id, -3.8, -4.2);
  const aim = storeWorldPoint(s.id, -4.8, 3.5);
  return {
    id: `${s.id}:CAM`,
    storeId: s.id,
    x: cam.x,
    z: cam.z,
    baseAngle: Math.atan2(aim.z - cam.z, aim.x - cam.x),
    sweep: 0.42,
    sweepSpeed: 0.6,
    range: 14,
    halfAngle: 0.4,
  };
});

export function cameraAngle(cam, tSeconds) {
  return cam.baseAngle + Math.sin(tSeconds * cam.sweepSpeed) * cam.sweep;
}

export function inCameraCone(cam, tSeconds, px, pz) {
  const dx = px - cam.x, dz = pz - cam.z;
  const d = Math.hypot(dx, dz);
  if (d > cam.range) return false;
  if (d < 0.5) return true;
  let diff = Math.atan2(dz, dx) - cameraAngle(cam, tSeconds);
  diff = Math.atan2(Math.sin(diff), Math.cos(diff));
  return Math.abs(diff) <= cam.halfAngle;
}

/** Duck in here to shake cops (contract `clearsHeat`). */
export const HIDE_ZONES = Object.values(CAMPUS_LANDMARKS)
  .filter((l) => 'clearsHeat' in l && l.clearsHeat)
  .map((l) => ({ id: l.id, name: l.name, ...at(l), radius: { DEATH_STAR: 45, ARBORETUM_FENCE: 30, AMTRAK_DEPOT: 35 }[l.id] ?? 30 }));

export const RESPAWN = at(CAMPUS_LANDMARKS.MU_SPAWN);
