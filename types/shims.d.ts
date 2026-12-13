// Three.js loads from a CDN importmap at runtime; no npm package, so no bundled types.
// ponytail: typed as any for now. Upgrade path: add @types/three to the typecheck job and drop these.
declare module 'three';
declare module 'three/addons/*';
// CI installs playwright only inside the smoke job.
declare module 'playwright';
// Trystero (P2P multiplayer) also loads from the CDN importmap.
declare module 'trystero';
declare module 'trystero/nostr';
