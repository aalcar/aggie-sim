/**
 * Normalized 3D collider cache, horizontal wall slide resolution, roof landing queries,
 * and indoor overhead ceiling checks for Aggie Simulator's player controller.
 */
import { wallDistance } from '../world/footprint.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** @type {WeakMap<object, any>} */
const colliderCache = new WeakMap();

/**
 * Normalize an arbitrary building/landmark collider into cached AABB or circle form.
 * @param {any} c
 */
export function normalizeCollider(c) {
  if (!c) return null;
  if (typeof c === 'object' && colliderCache.has(c)) {
    return colliderCache.get(c);
  }
  const topY = Number.isFinite(c.topY)
    ? c.topY
    : (Number.isFinite(c.height) ? (Number(c.baseY) || 0) + c.height : Infinity);
  const baseY = Number.isFinite(c.baseY) ? c.baseY : -Infinity;
  /** @type {any} */
  let normalized = null;
  if (c.kind === 'circle' && Number.isFinite(c.x) && Number.isFinite(c.z) && Number.isFinite(c.radius) && c.radius > 0) {
    normalized = { kind: 'circle', x: c.x, z: c.z, radius: c.radius, baseY, topY };
  } else if (Number.isFinite(c.minX) && Number.isFinite(c.maxX) && Number.isFinite(c.minZ) && Number.isFinite(c.maxZ)) {
    normalized = { kind: 'aabb', minX: c.minX, maxX: c.maxX, minZ: c.minZ, maxZ: c.maxZ, baseY, topY };
  } else if (c.min && c.max && Number.isFinite(c.min.x) && Number.isFinite(c.max.x)) {
    normalized = { kind: 'aabb', minX: c.min.x, maxX: c.max.x, minZ: c.min.z, maxZ: c.max.z, baseY, topY };
  } else if (Number.isFinite(c.x) && Number.isFinite(c.z)) {
    const hw = c.hw ?? c.halfW ?? (Number.isFinite(c.w) ? c.w * 0.5 : Number.isFinite(c.width) ? c.width * 0.5 : null);
    const hd = c.hd ?? c.halfD ?? (Number.isFinite(c.d) ? c.d * 0.5 : Number.isFinite(c.depth) ? c.depth * 0.5 : null);
    if (Number.isFinite(hw) && Number.isFinite(hd)) {
      normalized = { kind: 'aabb', minX: c.x - hw, maxX: c.x + hw, minZ: c.z - hd, maxZ: c.z + hd, baseY, topY };
    } else if (Number.isFinite(c.radius) && c.radius > 0) {
      normalized = { kind: 'circle', x: c.x, z: c.z, radius: c.radius, baseY, topY };
    }
  }
  if (typeof c === 'object') {
    colliderCache.set(c, normalized);
  }
  return normalized;
}

/**
 * Resolve horizontal 3D wall/column collisions with tangent sliding across 2 passes.
 * Mutates `state.x`, `state.z`, `state.vx`, `state.vz` and writes impact normal to `hitOut`.
 * @param {{ x: number, y: number, z: number, vx: number, vz: number }} state
 * @param {number} radius
 * @param {number} clearanceH
 * @param {any[] | null} rawCols
 * @param {{ maxImpact: number, nx: number, nz: number }} hitOut
 */
export function resolveHorizontalCollisions(state, radius, clearanceH, rawCols, hitOut) {
  hitOut.maxImpact = 0;
  hitOut.nx = 0;
  hitOut.nz = 0;
  if (!Array.isArray(rawCols) || rawCols.length === 0) return hitOut;

  let maxImpact = 0;
  let hitNx = 0;
  let hitNz = 0;

  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < rawCols.length; i++) {
      const col = normalizeCollider(rawCols[i]);
      if (!col) continue;
      // Never collide horizontally with roofs/curbs below feet or overhead second-story slabs
      if (Number.isFinite(col.topY) && state.y >= col.topY - 0.22) continue;
      if (Number.isFinite(col.baseY) && state.y + clearanceH <= col.baseY + 0.05) continue;

      let nx = 0;
      let nz = 0;
      let pen = 0;

      if (rawCols[i].footprint) {
        if (
          col.kind === 'aabb' &&
          (state.x < col.minX - radius || state.x > col.maxX + radius || state.z < col.minZ - radius || state.z > col.maxZ + radius)
        ) {
          continue;
        }
        const hit = wallDistance(rawCols[i], state.x, state.z);
        if (!Number.isFinite(hit.distance) || hit.distance >= radius) continue;
        nx = Number.isFinite(hit.nx) ? hit.nx : 0;
        nz = Number.isFinite(hit.nz) ? hit.nz : 0;
        if (nx === 0 && nz === 0) continue;
        pen = radius - hit.distance;
      } else if (col.kind === 'aabb') {
        const cx = clamp(state.x, col.minX, col.maxX);
        const cz = clamp(state.z, col.minZ, col.maxZ);
        const dx = state.x - cx;
        const dz = state.z - cz;
        const distSq = dx * dx + dz * dz;

        if (distSq >= radius * radius) continue;

        if (distSq > 1e-8) {
          const dist = Math.sqrt(distSq);
          nx = dx / dist;
          nz = dz / dist;
          pen = radius - dist;
        } else {
          const dLeft = Math.abs(state.x - col.minX);
          const dRight = Math.abs(col.maxX - state.x);
          const dTop = Math.abs(state.z - col.minZ);
          const dBot = Math.abs(col.maxZ - state.z);
          const m = Math.min(dLeft, dRight, dTop, dBot);
          if (m === dLeft) { nx = -1; pen = dLeft + radius; }
          else if (m === dRight) { nx = 1; pen = dRight + radius; }
          else if (m === dTop) { nz = -1; pen = dTop + radius; }
          else { nz = 1; pen = dBot + radius; }
        }
      } else {
        const dx = state.x - col.x;
        const dz = state.z - col.z;
        const minDist = radius + col.radius;
        const distSq = dx * dx + dz * dz;
        if (distSq >= minDist * minDist) continue;
        const dist = Math.sqrt(distSq) || 1e-4;
        nx = dx / dist;
        nz = dz / dist;
        pen = minDist - dist;
      }

      state.x += nx * pen;
      state.z += nz * pen;

      const vn = state.vx * nx + state.vz * nz;
      if (vn < 0) {
        const impact = -vn;
        if (impact > maxImpact) {
          maxImpact = impact;
          hitNx = nx;
          hitNz = nz;
        }
        state.vx -= vn * nx;
        state.vz -= vn * nz;
      }
    }
  }

  hitOut.maxImpact = maxImpact;
  hitOut.nx = hitNx;
  hitOut.nz = hitNz;
  return hitOut;
}

/**
 * Support landing & riding on top of 3D building roofs, benches, and planters when above their topY.
 * @param {number} px
 * @param {number} pz
 * @param {number} refY
 * @param {any[] | null} rawCols
 */
export function getColliderRoofFloorY(px, pz, refY, rawCols) {
  if (!Array.isArray(rawCols) || rawCols.length === 0) return -Infinity;
  let bestTop = -Infinity;
  for (let i = 0; i < rawCols.length; i++) {
    const col = normalizeCollider(rawCols[i]);
    if (!col || !Number.isFinite(col.topY) || col.topY > refY + 0.35) continue;
    let inside = false;
    if (rawCols[i].footprint) {
      if (
        col.kind === 'aabb' &&
        (px < col.minX - 0.1 || px > col.maxX + 0.1 || pz < col.minZ - 0.1 || pz > col.maxZ + 0.1)
      ) {
        continue;
      }
      inside = wallDistance(rawCols[i], px, pz).distance <= 0.05;
    } else if (col.kind === 'aabb') {
      inside = px >= col.minX && px <= col.maxX && pz >= col.minZ && pz <= col.maxZ;
    } else if (col.kind === 'circle') {
      const dx = px - col.x;
      const dz = pz - col.z;
      inside = dx * dx + dz * dz <= col.radius * col.radius;
    }
    if (inside && col.topY > bestTop) bestTop = col.topY;
  }
  return bestTop;
}

/**
 * Prevent jumping up through 2nd-floor ceilings, portals & bridges when standing indoors below baseY.
 * @param {number} px
 * @param {number} pz
 * @param {number} refFootY
 * @param {number} clearanceH
 * @param {any[] | null} rawCols
 */
export function getColliderCeilingY(px, pz, refFootY, clearanceH, rawCols) {
  if (!Array.isArray(rawCols) || rawCols.length === 0) return Infinity;
  let bestCeil = Infinity;
  for (let i = 0; i < rawCols.length; i++) {
    const col = normalizeCollider(rawCols[i]);
    if (!col || !Number.isFinite(col.baseY) || col.baseY < refFootY + clearanceH - 0.15) continue;
    let inside = false;
    if (rawCols[i].footprint) {
      if (
        col.kind === 'aabb' &&
        (px < col.minX - 0.1 || px > col.maxX + 0.1 || pz < col.minZ - 0.1 || pz > col.maxZ + 0.1)
      ) {
        continue;
      }
      inside = wallDistance(rawCols[i], px, pz).distance <= 0.05;
    } else if (col.kind === 'aabb') {
      inside = px >= col.minX && px <= col.maxX && pz >= col.minZ && pz <= col.maxZ;
    } else if (col.kind === 'circle') {
      const dx = px - col.x;
      const dz = pz - col.z;
      inside = dx * dx + dz * dz <= col.radius * col.radius;
    }
    if (inside && col.baseY < bestCeil) bestCeil = col.baseY;
  }
  return bestCeil;
}
