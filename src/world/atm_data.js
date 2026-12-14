/**
 * UCU Aggie Bank — Surveyed 3D Walk-Up ATM Registry (Pure Data, Zero DOM/Three.js Imports)
 * Shared safely across browser 3D world, crime/bank simulation, and headless Node verification.
 */

export const ATM_PROXIMITY_METERS = 9.0;

/**
 * @typedef {{
 *   id: string,
 *   name: string,
 *   shortName: string,
 *   district: string,
 *   x: number,
 *   z: number,
 *   yaw: number,
 *   warpX: number,
 *   warpZ: number,
 *   indoor: boolean,
 * }} AtmLocation
 */

/** @type {readonly Readonly<AtmLocation>[]} */
export const ATM_LOCATIONS = Object.freeze([
  Object.freeze({
    id: 'ATM_MU_PLAZA',
    name: 'Memorial Union Quad Plaza ATM',
    shortName: 'MU Plaza ATM',
    district: 'Central Campus',
    x: -18,
    z: 12,
    yaw: 0,
    warpX: -18,
    warpZ: 14.4,
    indoor: false,
  }),
  Object.freeze({
    id: 'ATM_SILO_PLAZA',
    name: 'Silo Terminal & Bike Circle ATM',
    shortName: 'Silo Plaza ATM',
    district: 'West Campus',
    x: -270,
    z: 326,
    yaw: -Math.PI / 2,
    warpX: -272.4,
    warpZ: 326,
    indoor: false,
  }),
  Object.freeze({
    id: 'ATM_SHIELDS_COURT',
    name: 'Shields Library Courtyard ATM',
    shortName: 'Shields ATM',
    district: 'Central Campus',
    x: -24,
    z: 224,
    yaw: -Math.PI / 2,
    warpX: -26.4,
    warpZ: 224,
    indoor: false,
  }),
  Object.freeze({
    id: 'ATM_ARC_PAVILION',
    name: 'ARC & UCU Center Plaza ATM',
    shortName: 'ARC & UCU ATM',
    district: 'West Athletics',
    x: -808,
    z: -58,
    yaw: Math.PI / 2,
    warpX: -805.6,
    warpZ: -58,
    indoor: false,
  }),
  Object.freeze({
    id: 'ATM_DOWNTOWN_G_ST',
    name: 'Downtown G Street Promenade ATM',
    shortName: 'Downtown G St ATM',
    district: 'Downtown Davis',
    x: 886,
    z: -230,
    yaw: Math.PI,
    warpX: 886,
    warpZ: -232.4,
    indoor: false,
  }),
  Object.freeze({
    id: 'ATM_AMTRAK_DEPOT',
    name: 'Davis Amtrak Train Depot ATM',
    shortName: 'Amtrak Depot ATM',
    district: 'Downtown Rail',
    x: 1014,
    z: -172,
    yaw: -Math.PI / 2,
    warpX: 1011.6,
    warpZ: -172,
    indoor: false,
  }),
  Object.freeze({
    id: 'ATM_SPEAKEASY_VIP',
    name: 'Silo Speakeasy VIP Gold ATM',
    shortName: 'Speakeasy VIP ATM',
    district: 'Silo Sub-Basement',
    x: -1836.8,
    z: 1850.8,
    yaw: -Math.PI / 2,
    warpX: -333.0,
    warpZ: 355.8,
    indoor: true,
  }),
]);

/**
 * Find the nearest ATM location to world position (px, pz).
 * @param {number} px
 * @param {number} pz
 * @param {{ includeIndoor?: boolean }} [opts]
 * @returns {{ atm: Readonly<AtmLocation>, dist: number } | null}
 */
export function findNearestAtm(px, pz, { includeIndoor = true } = {}) {
  if (!Number.isFinite(px) || !Number.isFinite(pz)) return null;
  /** @type {Readonly<AtmLocation> | null} */
  let bestAtm = null;
  let bestDist = Infinity;
  for (let i = 0; i < ATM_LOCATIONS.length; i++) {
    const atm = ATM_LOCATIONS[i];
    if (!includeIndoor && atm.indoor) continue;
    const dist = Math.hypot(px - atm.x, pz - atm.z);
    if (dist < bestDist) {
      bestDist = dist;
      bestAtm = atm;
    }
  }
  return bestAtm ? { atm: bestAtm, dist: bestDist } : null;
}
