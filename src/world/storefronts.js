import { PARODY_TARGETS, CAMPUS_LANDMARKS, latLonToWorld } from '../../contracts/WORLD_CONTRACT.js';

// Register-relative dimensions are shared by map generation, bus clearance
// checks and gameplay. The roastery has a tighter setback on Second Street.
export const frontage = Object.freeze({
  MUSHKAS_CAFE: 7,
  CRAZY_DEEDS: 11,
  WUNDERPUB: 12,
  WOODCHUCKS_PIZZA: 14,
});

export const G_STREET_YAW = 0.216;

function fromGStreetPlaza(lx, lz) {
  const c = Math.cos(G_STREET_YAW);
  const s = Math.sin(G_STREET_YAW);
  return {
    x: Number((900 + c * lx + s * lz).toFixed(2)),
    z: Number((-289 - s * lx + c * lz).toFixed(2)),
  };
}

/**
 * Exact map-verified world origins & orientations for the 4 playable robbery storefronts.
 * Local -X is the street-facing front doorway; local +X is the alley restroom door.
 * @type {Readonly<Record<keyof typeof PARODY_TARGETS, Readonly<{ x: number, z: number, yaw: number }>>>}
 */
export const STORE_PLACEMENTS = Object.freeze({
  // 219 G St.: west side of the G Street Promenade facing ENE into the plaza
  CRAZY_DEEDS: Object.freeze({
    ...fromGStreetPlaza(-14.73, 25.5),
    yaw: Number((Math.PI + G_STREET_YAW).toFixed(6)),
  }),
  // 228 G St.: east side of G Street Promenade across from 219 G St. facing WSW
  WUNDERPUB: Object.freeze({
    ...fromGStreetPlaza(14.73, 19.5),
    yaw: G_STREET_YAW,
  }),
  // 238 G St.: east side of G Street Promenade north of Wunderpub toward 3rd St.
  WOODCHUCKS_PIZZA: Object.freeze({
    ...fromGStreetPlaza(14.73, 2.5),
    yaw: G_STREET_YAW,
  }),
  // 610 2nd St.: surveyed OpenStreetMap Mishka's Cafe parcel at 2nd & E facing NNW toward 2nd St.
  MUSHKAS_CAFE: Object.freeze({
    x: 779.29,
    z: -147.26,
    yaw: Number((-Math.PI / 2 + G_STREET_YAW).toFixed(6)),
  }),
});

/**
 * Convert store-local (lx, lz) into world { x, z } matching group.rotation.y = yaw.
 * @param {string} storeId
 * @param {number} lx
 * @param {number} lz
 */
export function storeWorldPoint(storeId, lx, lz) {
  const p = STORE_PLACEMENTS[/** @type {keyof typeof STORE_PLACEMENTS} */ (storeId)];
  const c = Math.cos(p.yaw);
  const s = Math.sin(p.yaw);
  return {
    x: p.x + c * lx + s * lz,
    z: p.z - s * lx + c * lz,
  };
}

/**
 * Compute world-space rotated polygon footprint and AABB for a storefront's 7.7m x frontage body.
 * @param {string} storeId
 */
export function storeFootprint(storeId) {
  const p = STORE_PLACEMENTS[/** @type {keyof typeof STORE_PLACEMENTS} */ (storeId)];
  const depth = frontage[/** @type {keyof typeof frontage} */ (storeId)];
  const c = Math.cos(p.yaw);
  const s = Math.sin(p.yaw);
  const center = storeWorldPoint(storeId, 2.35, 0);
  const hw = 7.7 * 0.5;
  const hd = depth * 0.5;
  const footprint = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([ix, iz]) => [
    center.x + c * ix * hw + s * iz * hd,
    center.z - s * ix * hw + c * iz * hd,
  ]);
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (let i = 0; i < footprint.length; i++) {
    const px = footprint[i][0];
    const pz = footprint[i][1];
    if (px < minX) minX = px;
    if (px > maxX) maxX = px;
    if (pz < minZ) minZ = pz;
    if (pz > maxZ) maxZ = pz;
  }
  return { center, footprint, minX, maxX, minZ, maxZ };
}

const rooms = Object.values(PARODY_TARGETS).map((store) => {
  const place = STORE_PLACEMENTS[/** @type {keyof typeof STORE_PLACEMENTS} */ (store.id)];
  const center = storeWorldPoint(store.id, 2.35, 0);
  return {
    x: center.x,
    z: center.z,
    yaw: place.yaw,
    halfX: 3.85,
    halfZ: frontage[/** @type {keyof typeof frontage} */ (store.id)] / 2,
    ceiling: 2.85,
  };
});
const library = CAMPUS_LANDMARKS.SHIELDS_LIBRARY;
const libPos = latLonToWorld(library.lat, library.lon);
rooms.push({ x: libPos.x, z: libPos.z + 16, yaw: 0, halfX: 19, halfZ: 7.5, ceiling: 5.3 });

// Keep the chase camera inside the room (including rotated downtown storefronts) and below awnings at the threshold.
export function indoorCamera(x, z, eye) {
  for (const room of rooms) {
    const rx = x - room.x;
    const rz = z - room.z;
    const c = Math.cos(room.yaw);
    const s = Math.sin(room.yaw);
    const dx = c * rx - s * rz;
    const dz = s * rx + c * rz;
    if (Math.abs(dx) > room.halfX || Math.abs(dz) > room.halfZ) continue;
    const evx = eye.x - x;
    const evz = eye.z - z;
    const vx = c * evx - s * evz;
    const vz = s * evx + c * evz;
    const fx = vx ? (room.halfX - 0.48 - Math.sign(vx) * dx) / Math.abs(vx) : 1;
    const fz = vz ? (room.halfZ - 0.48 - Math.sign(vz) * dz) / Math.abs(vz) : 1;
    const f = Math.max(0, Math.min(1, fx, fz));
    eye.set(x + evx * f, Math.min(room.ceiling, 1.7 + (eye.y - 1.7) * f), z + evz * f);
    break;
  }
}
