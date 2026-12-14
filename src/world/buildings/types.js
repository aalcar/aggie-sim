/**
 * Shared JSDoc types for Aggie Simulator's 30 detailed interactive buildings.
 * Pure JSDoc module — zero `'three'` imports so Node.js tools can import and validate
 * all 30 building modules directly without a bundler.
 */

/**
 * @typedef {{
 *   setPos: (x: number, y: number, z: number) => void,
 *   setRot: (rx: number, ry: number, rz: number) => void,
 *   setScale: (sx: number, sy: number, sz: number) => void,
 * }} MeshHandle
 */

/**
 * @typedef {{
 *   rx?: number,
 *   ry?: number,
 *   rz?: number,
 *   segs?: number,
 *   sy?: number,
 *   solid?: boolean,
 *   collideH?: number,
 *   dynamic?: boolean,
 *   castShadow?: boolean,
 *   receiveShadow?: boolean,
 * }} MeshOpts
 */

/**
 * @typedef {{
 *   ry?: number,
 *   paintRadius?: number,
 *   bg?: string,
 *   fg?: string,
 *   subColor?: string,
 *   border?: string,
 *   emissive?: boolean,
 *   doubleSide?: boolean,
 * }} SignOpts
 */

/**
 * @typedef {'CAFFEINE' | 'SPEED_SURGE' | 'METHANE_MILK' | 'ELEVATOR' | 'CHIME' | 'BELL' | 'SHOWCASE'} InteractionEffect
 */

/**
 * @typedef {{
 *   id: string,
 *   lx: number,
 *   ly?: number,
 *   lz: number,
 *   radius?: number,
 *   yRadius?: number,
 *   holdDurationMs?: number,
 *   cooldownMs?: number,
 *   label: string,
 *   effect: InteractionEffect,
 *   title: string,
 *   subtitle: string,
 *   toast: string,
 *   tone?: 'gold' | 'cyan' | 'orange' | 'cow',
 *   surgeSpeed?: number,
 *   surgeSeconds?: number,
 *   dismountOnTeleport?: boolean,
 *   teleportWorld?: { x: number, y: number, z: number, yaw?: number },
 * }} InteractionSpec
 */

/**
 * @typedef {{
 *   time: number,
 *   dt: number,
 *   nightFactor: number,
 *   activeBoost: number,
 *   activeZone?: string,
 * }} AnimState
 */

/**
 * @typedef {{
 *   id: string,
 *   slug: string,
 *   name: string,
 *   district: string,
 *   campusId: number | null,
 *   origin: { x: number, z: number, yaw: number },
 *   detailRadius: number,
 *   architecturalStyle: string,
 *   references: readonly string[],
 * }} BuildingMeta
 */

/**
 * @typedef {'stucco' | 'stuccoTrim' | 'brick' | 'warmBrick' | 'sandstone' | 'terracotta' | 'concrete' | 'concreteDark' | 'navy' | 'gold' | 'goldMetal' | 'bronze' | 'copper' | 'steel' | 'darkMetal' | 'wood' | 'woodLight' | 'espresso' | 'white' | 'hotRed' | 'pubGreen' | 'canopyGreen' | 'teal' | 'ochre' | 'glass' | 'sage' | 'clearGlass' | 'windowWarm' | 'neonGold' | 'neonCyan' | 'neonRed' | 'neonMagenta' | 'water' | 'ember'} MaterialKey
 */

/**
 * @typedef {{
 *   mats: Record<MaterialKey, MaterialKey>,
 *   box: (w: number, h: number, d: number, lx: number, ly: number, lz: number, mat: MaterialKey, opts?: MeshOpts) => MeshHandle,
 *   cyl: (rTop: number, rBot: number, h: number, lx: number, ly: number, lz: number, mat: MaterialKey, opts?: MeshOpts) => MeshHandle,
 *   cone: (radius: number, h: number, lx: number, ly: number, lz: number, mat: MaterialKey, opts?: MeshOpts) => MeshHandle,
 *   sphere: (radius: number, lx: number, ly: number, lz: number, mat: MaterialKey, opts?: MeshOpts) => MeshHandle,
 *   ring: (innerR: number, outerR: number, lx: number, ly: number, lz: number, mat: MaterialKey, opts?: MeshOpts) => MeshHandle,
 *   arch: (span: number, height: number, thickness: number, depth: number, lx: number, ly: number, lz: number, mat: MaterialKey, opts?: MeshOpts) => void,
 *   gable: (width: number, rise: number, depth: number, lx: number, ly: number, lz: number, mat: MaterialKey, opts?: MeshOpts) => void,
 *   sign: (text: string, subtext: string, width: number, height: number, lx: number, ly: number, lz: number, opts?: SignOpts) => MeshHandle,
 *   light: (colorHex: number, intensity: number, distance: number, lx: number, ly: number, lz: number) => void,
 *   collide: (lx: number, lz: number, w: number, d: number, height?: number, opts?: { circleRadius?: number, baseOffset?: number }) => void,
 *   interact: (spec: InteractionSpec) => void,
 *   animate: (fn: (s: AnimState) => void) => void,
 * }} BuildingKit
 */

export const BUILDING_TYPES_MODULE = true;
