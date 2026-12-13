import { STYLE_GUIDE } from '../../contracts/STYLE_GUIDE.js';
import * as THREE from 'three';
import {service,journey,terminalIslands} from './transit.js';
const P = STYLE_GUIDE.palette;
const UNITRANS_RED = 0xc8102e;
const BUS_ROOF_HEIGHT = 4.35;
const BUS_SURF_MIN_Y = 3.2;
const BUS_HALF_W = 1.42;
const BUS_HALF_L = 5.4;
/**
 * Build a glowing amber LED matrix CanvasTexture for Unitrans headsigns.
 * @param {string} line
 * @param {string} text
 * @param {boolean} isSide
 * @param {{ textures: any[], materials: any[] }} disposables
 */
function createLedHeadsignMaterial(line, text, isSide, disposables) {
  if (typeof document === 'undefined') {
    const fallback = new THREE.MeshStandardMaterial({
      color: 0xffb000,
      emissive: 0xff9d00,
      emissiveIntensity: 1.4,
      roughness: 0.35,
    });
    disposables.materials.push(fallback);
    return fallback;
  }

  const canvas = document.createElement('canvas');
  canvas.width = isSide ? 512 : 384;
  canvas.height = 96;
  const ctx = /** @type {CanvasRenderingContext2D | null} */ (canvas.getContext('2d'));

  if (ctx) {
    // Deep matte LED housing background
    ctx.fillStyle = '#110d08';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle amber LED dot-matrix border
    ctx.strokeStyle = '#ff9d00';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);

    // Glowing route badge pill on the left
    ctx.fillStyle = '#c8102e';
    ctx.fillRect(12, 14, 72, canvas.height - 28);
    ctx.strokeStyle = '#ffbf00';
    ctx.lineWidth = 3;
    ctx.strokeRect(12, 14, 72, canvas.height - 28);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffdf6b';
    ctx.font = 'bold 48px "Courier New", monospace';
    ctx.fillText(line, 48, canvas.height * 0.52);

    // Amber LED route text
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffb81c';
    ctx.shadowColor = '#ff8c00';
    ctx.shadowBlur = 10;
    ctx.font = isSide ? 'bold 34px "Courier New", monospace' : 'bold 26px "Courier New", monospace';
    const label = text.toUpperCase();
    ctx.fillText(label, 98, canvas.height * 0.52, canvas.width - 112);

    // Subtle horizontal scanlines for authentic Unitrans LED sign look
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
    for (let y = 0; y < canvas.height; y += 6) {
      ctx.fillRect(0, y, canvas.width, 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  disposables.textures.push(tex);

  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: new THREE.Color(0xffb830),
    emissiveIntensity: 1.35,
    roughness: 0.3,
    metalness: 0.1,
  });
  disposables.materials.push(mat);
  return mat;
}
export async function createUnitrans(scene,terrain,bus) {
  const res=await fetch(new URL('../../data/unitrans.json',import.meta.url));
  if(!res.ok) throw Error('Unitrans feed '+res.status);
  const network=service(await res.json());
  const root=new THREE.Group();
  root.name='Unitrans';
  scene.add(root);
  const cube=new THREE.BoxGeometry(),paint=new THREE.MeshStandardMaterial({roughness:.65});
  const matrix=new THREE.Matrix4(),color=new THREE.Color();
  const labels=new Map();
  const plane=new THREE.PlaneGeometry();
  function sign(parent,text,w,h,y,bg='#ac1426',ink='#ffffff') {
    const key=text+bg;
    if(!labels.has(key)) {
      const c=document.createElement('canvas');
      c.width=512;c.height=128;
      const ctx=/** @type {CanvasRenderingContext2D} */(c.getContext('2d'));
      ctx.fillStyle=bg;ctx.fillRect(0,0,512,128);
      ctx.font='900 82px sans-serif';ctx.textAlign='center';ctx.fillStyle=ink;
      ctx.fillText(text,256,93,475);
      const map=new THREE.CanvasTexture(c);
      map.colorSpace=THREE.SRGBColorSpace;
      labels.set(key,new THREE.MeshBasicMaterial({map}));
    }
    const mesh=new THREE.Mesh(plane,labels.get(key));
    mesh.position.y=y;mesh.scale.set(w,h,1);
    parent.add(mesh);
    return mesh;
  }
  function boxes(parent,capacity) {
    const mesh=new THREE.InstancedMesh(cube,paint,capacity);
    mesh.count=0;
    parent.add(mesh);
    return (x,y,z,w,h,d,hex)=>{
      matrix.makeScale(w,h,d).setPosition(x,y,z);
      mesh.setMatrixAt(mesh.count,matrix);
      mesh.setColorAt(mesh.count++,color.set(hex));
    };
  }
  const pole=boxes(root,network.stops.length*3);
  const signs=[];
  for(const s of network.stops) {
    const y=terrain.getGroundHeight(s.x,s.z);
    pole(s.x,y+1.6,s.z,.1,3.2,.1,0x404651);
    pole(s.x,y+3,s.z,.96,.83,.12,0xe01c30);
    pole(s.x,y+2.3,s.z,.54,.56,.12,0xeae9d8);
    const board=sign(root,'UNITRANS',1.9,.55,y+3.55);
    board.position.set(s.x,y+3.55,s.z);
    signs.push(board);
  }
  // Howard Way's long north/south islands tilt east at their south end.
  // The Hutchison loop has an east/west island below Haring Hall.
  function island(x,z,yaw,length,title) {
    const group=new THREE.Group();
    root.add(group);
    group.position.set(x,terrain.getGroundHeight(x,z),z);
    group.rotation.y=yaw;
    const box=boxes(group,80);
    box(0,.08,0,4.1,.16,length,0xcbbda5);
    for(const side of [-1,1]) box(1.85*side,.17,0,.23,.025,length,0xffc233);
    for(const offset of [-length*.28,0,length*.28]) {
      box(0,3.35,offset,4,.22,8.5,0x405665);
      box(0,3.15,offset,3.7,.12,7.7,0xffefc4);
      for(const k of [-1,1]) {
        box(0,1.7,offset+3.6*k,.18,3.2,.18,0x303942);
        box(.74*k,.61,offset,.55,.15,4.5,0x906245);
        box(.48*k,.91,offset,.12,.66,4.5,0x815233);
        for(const end of [-1,1]) box(.74*k,.37,offset+end*1.9,.35,.5,.13,0x303942);
      }
    }
    for(const k of [-1,1]) {
      const board=sign(group,title,7.6,1.25,3.93);
      board.rotation.y=k*Math.PI/2;
      board.position.x=k*1.94;
    }
  }
  for(const {x,z,yaw,length,title} of terminalIslands) island(x,z,yaw,length,title);

  const disposables = { geometries: /** @type {any[]} */([]), materials: /** @type {any[]} */([]), textures: /** @type {any[]} */([]) };
  const trackGeo = (g) => { disposables.geometries.push(g); return g; };
  const trackMat = (m) => { disposables.materials.push(m); return m; };
  // Shared double-decker bus geometries & materials (minimizes draw calls & memory)
  const matBusRed = trackMat(new THREE.MeshStandardMaterial({ color: UNITRANS_RED, roughness: 0.38, metalness: 0.18 }));
  const matBusRedDark = trackMat(new THREE.MeshStandardMaterial({ color: 0x990b22, roughness: 0.48, metalness: 0.2 }));
  const matBusGold = trackMat(new THREE.MeshStandardMaterial({ color: P.aggieGold, roughness: 0.35, metalness: 0.25 }));
  const matBusWindow = trackMat(new THREE.MeshStandardMaterial({
    color: 0xfff0c8,
    emissive: 0xffc864,
    emissiveIntensity: 0.72,
    roughness: 0.18,
    metalness: 0.25,
  }));
  const matWindshield = trackMat(new THREE.MeshStandardMaterial({
    color: 0x1e2c3d,
    emissive: 0x3b4d63,
    emissiveIntensity: 0.35,
    roughness: 0.12,
    metalness: 0.55,
  }));
  const matTire = trackMat(new THREE.MeshStandardMaterial({ color: 0x1a1d21, roughness: 0.85 }));
  const matHubcap = trackMat(new THREE.MeshStandardMaterial({ color: 0xd0d5dc, roughness: 0.35, metalness: 0.65 }));
  const matBumper = trackMat(new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.65, metalness: 0.35 }));
  const matHeadlight = trackMat(new THREE.MeshStandardMaterial({
    color: 0xfffce0,
    emissive: 0xffe994,
    emissiveIntensity: 2.1,
    roughness: 0.15,
  }));

  // Geometries for double-decker bus (total roof top = 4.35m)
  const lowerBodyGeo = trackGeo(new THREE.BoxGeometry(2.65, 1.85, 10.4));
  const upperBodyGeo = trackGeo(new THREE.BoxGeometry(2.62, 1.82, 10.2));
  const roofCapGeo = trackGeo(new THREE.BoxGeometry(2.48, 0.18, 9.9));
  const roofRailGeo = trackGeo(new THREE.BoxGeometry(2.54, 0.08, 9.6));
  const goldStripeGeo = trackGeo(new THREE.BoxGeometry(2.71, 0.24, 10.48));
  const lowerSkirtGeo = trackGeo(new THREE.BoxGeometry(2.70, 0.14, 10.46));
  const sideWinStripGeo = trackGeo(new THREE.BoxGeometry(2.70, 0.82, 8.6));
  const frontUpperWinGeo = trackGeo(new THREE.BoxGeometry(2.34, 0.88, 0.08));
  const frontLowerWinGeo = trackGeo(new THREE.BoxGeometry(2.28, 0.96, 0.08));
  const rearWinGeo = trackGeo(new THREE.BoxGeometry(2.24, 0.82, 0.08));
  const bumperGeo = trackGeo(new THREE.BoxGeometry(2.72, 0.34, 0.35));
  const headlightGeo = trackGeo(new THREE.BoxGeometry(0.38, 0.22, 0.1));
  const taillightGeo = trackGeo(new THREE.BoxGeometry(0.34, 0.32, 0.1));
  const grilleGeo = trackGeo(new THREE.BoxGeometry(1.18, 0.44, 0.1));
  const frontSignGeo = trackGeo(new THREE.BoxGeometry(2.22, 0.46, 0.12));
  const sideSignGeo = trackGeo(new THREE.BoxGeometry(0.1, 0.42, 2.9));
  const doorGeo = trackGeo(new THREE.BoxGeometry(0.08, 1.72, 1.15));
  const wheelTireGeo = trackGeo(new THREE.CylinderGeometry(0.52, 0.52, 0.34, 12));
  wheelTireGeo.rotateZ(Math.PI * 0.5);
  const wheelHubGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.37, 8));
  wheelHubGeo.rotateZ(Math.PI * 0.5);
  const mirrorArmGeo = trackGeo(new THREE.BoxGeometry(0.34, 0.06, 0.06));
  const mirrorGlassGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.32, 0.16));

  /**
   * Build one complete 3D Unitrans London Double-Decker Bus mesh hierarchy (forward = -Z).
   * @param {{line:string,headsign:string}} def
   */
  function buildDoubleDeckerBus(def) {
    const group = new THREE.Group();
    group.name = `UnitransBus_${def.line}`;

    // Per-bus tail-light material so brake lights flare bright red while stopped
    const tailMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0xff2424,
      emissive: 0xff1212,
      emissiveIntensity: 1.4,
      roughness: 0.25,
    }));

    // Body sub-group for subtle engine/suspension bounce
    const body = new THREE.Group();
    group.add(body);

    // Lower deck hull (y: 0.56 .. 2.41)
    const lowerDeck = new THREE.Mesh(lowerBodyGeo, matBusRed);
    lowerDeck.position.set(0, 1.48, 0);
    lowerDeck.castShadow = true;
    lowerDeck.receiveShadow = true;
    body.add(lowerDeck);

    // Aggie Gold signature belt stripe between decks (y = 2.40)
    const goldBelt = new THREE.Mesh(goldStripeGeo, matBusGold);
    goldBelt.position.set(0, 2.4, 0);
    body.add(goldBelt);

    // Lower skirt gold pinstripe
    const lowerTrim = new THREE.Mesh(lowerSkirtGeo, matBusGold);
    lowerTrim.position.set(0, 0.64, 0);
    body.add(lowerTrim);

    // Upper deck hull (y: 2.39 .. 4.21)
    const upperDeck = new THREE.Mesh(upperBodyGeo, matBusRed);
    upperDeck.position.set(0, 3.3, 0.05);
    upperDeck.castShadow = true;
    upperDeck.receiveShadow = true;
    body.add(upperDeck);

    // Curved-feel London bus roof cap topping out cleanly at y = 4.35m (bus-surf surface!)
    const roofCap = new THREE.Mesh(roofCapGeo, matBusRedDark);
    roofCap.position.set(0, 4.26, 0.05);
    roofCap.receiveShadow = true;
    body.add(roofCap);

    const roofRail = new THREE.Mesh(roofRailGeo, matBusGold);
    roofRail.position.set(0, 4.33, 0.05);
    body.add(roofRail);

    // Warm glowing upper & lower side window bands
    const lowerSideWins = new THREE.Mesh(sideWinStripGeo, matBusWindow);
    lowerSideWins.position.set(0, 1.72, 0.28);
    body.add(lowerSideWins);

    const upperSideWins = new THREE.Mesh(sideWinStripGeo, matBusWindow);
    upperSideWins.position.set(0, 3.45, 0.15);
    body.add(upperSideWins);

    // Front lower & upper windshields (-Z is front!)
    const frontLowerWin = new THREE.Mesh(frontLowerWinGeo, matWindshield);
    frontLowerWin.position.set(0, 1.72, -5.21);
    body.add(frontLowerWin);

    const frontUpperWin = new THREE.Mesh(frontUpperWinGeo, matBusWindow);
    frontUpperWin.position.set(0, 3.48, -5.06);
    body.add(frontUpperWin);

    // Rear deck windows (+Z is back)
    const rearUpperWin = new THREE.Mesh(rearWinGeo, matBusWindow);
    rearUpperWin.position.set(0, 3.45, 5.16);
    const rearLowerWin = new THREE.Mesh(rearWinGeo, matBusWindow);
    rearLowerWin.position.set(0, 1.72, 5.21);
    body.add(rearUpperWin, rearLowerWin);

    // Front & rear dark bumpers + London front grille
    const frontBumper = new THREE.Mesh(bumperGeo, matBumper);
    frontBumper.position.set(0, 0.62, -5.26);
    const rearBumper = new THREE.Mesh(bumperGeo, matBumper);
    rearBumper.position.set(0, 0.62, 5.26);
    const grille = new THREE.Mesh(grilleGeo, matBumper);
    grille.position.set(0, 0.98, -5.22);
    body.add(frontBumper, rearBumper, grille);

    // Glowing headlights (front -Z)
    const hlL = new THREE.Mesh(headlightGeo, matHeadlight);
    hlL.position.set(-0.95, 0.96, -5.22);
    const hlR = new THREE.Mesh(headlightGeo, matHeadlight);
    hlR.position.set(0.95, 0.96, -5.22);
    body.add(hlL, hlR);

    // Glowing red tail-lights (rear +Z)
    const tlL = new THREE.Mesh(taillightGeo, tailMat);
    tlL.position.set(-1.02, 1.05, 5.22);
    const tlR = new THREE.Mesh(taillightGeo, tailMat);
    tlR.position.set(1.02, 1.05, 5.22);
    body.add(tlL, tlR);

    // Curbside boarding door on +X side near front
    const door = new THREE.Mesh(doorGeo, matBumper);
    door.position.set(1.33, 1.44, -3.55);
    body.add(door);

    // Side mirrors
    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(mirrorArmGeo, matBumper);
      arm.position.set(side * 1.23, 2.05, -5.05);
      const mir = new THREE.Mesh(mirrorGlassGeo, matBumper);
      mir.position.set(side * 1.36, 1.94, -5.12);
      body.add(arm, mir);
    }

    // Dynamic glowing amber LED headsigns (front & both sides)
    const frontLedMat = createLedHeadsignMaterial(def.line, def.headsign, false, disposables);
    const sideLedMat = createLedHeadsignMaterial(def.line, def.headsign, true, disposables);

    const frontSign = new THREE.Mesh(frontSignGeo, frontLedMat);
    frontSign.position.set(0, 2.66, -5.18);
    body.add(frontSign);

    const sideSignR = new THREE.Mesh(sideSignGeo, sideLedMat);
    sideSignR.position.set(1.36, 2.66, -1.8);
    const sideSignL = new THREE.Mesh(sideSignGeo, sideLedMat);
    sideSignL.position.set(-1.36, 2.66, -1.8);
    body.add(sideSignR, sideSignL);

    // 6 black rubber tires with metallic hubs (2 front steer + 4 dual rear axles)
    /** @type {any[]} */
    const wheels = [];
    const wheelCoords = [
      [-1.22, -3.25],
      [1.22, -3.25],
      [-1.22, 2.35],
      [1.22, 2.35],
      [-1.22, 3.65],
      [1.22, 3.65],
    ];
    for (let i = 0; i < wheelCoords.length; i++) {
      const wg = new THREE.Group();
      wg.position.set(wheelCoords[i][0], 0.52, wheelCoords[i][1]);
      const tire = new THREE.Mesh(wheelTireGeo, matTire);
      const hub = new THREE.Mesh(wheelHubGeo, matHubcap);
      wg.add(tire, hub);
      group.add(wg);
      wheels.push(wg);
    }

    return { group, wheels, tailMat, body };
  }

  // Keep one double-decker per line. The occupied bus follows the passenger
  // frame, so boarding cannot spawn a second coach on the same line.
  const fleet=[...new Set(network.routes.map(r=>r.line))].map((line,i)=>{
    const runs=network.routes.filter(r=>r.line===line).map(r=>journey(r,0,r.ids.length-1));
    const headsign=network.routes.find(r=>r.line===line)?.name || line;
    const model=buildDoubleDeckerBus({line,headsign});
    root.add(model.group);
    return {...model,id:'unitrans-'+line,line,headsign,runs,index:0,time:-(i%6)*3+i%3,
      x:0,y:0,z:0,vx:0,vz:0,yaw:0,speed:0,stopped:true,honkCooldown:0,wheelSpin:0};
  });
  /** @type {typeof fleet} */
  const buses=[];
  let passenger=/** @type {any} */ (null), next='', emitAccum=0;
  const planner=createPlanner(network,bus);
  const off=bus.on('unitrans:motion',f=>{
    passenger=f;
    if(f && next!==f.next.id) bus.emit('toast',{text:f.line+' · Next stop · '+f.next.name,tone:'info'});
    next=f?.next.id??'';
  });
  function update(dt,p) {
    for(const s of signs) {
      s.visible=Math.hypot(p.x-s.position.x,p.z-s.position.z)<100;
      if(s.visible) s.rotation.y=Math.atan2(p.x-s.position.x,p.z-s.position.z);
    }
    buses.length=0;
    for(const b of fleet) {
      b.time+=dt;
      if(b.time>b.runs[b.index].duration+5) {
        b.index=(b.index+1)%b.runs.length;
        b.time=-5;
      }
      const ridden=passenger?.line===b.line;
      const f=ridden?passenger:b.runs[b.index].frame(Math.max(0,b.time));
      const distance=Math.hypot(f.x-p.x,f.z-p.z);
      const clear=(!passenger || Math.hypot(f.x-passenger.x,f.z-passenger.z)>15) &&
        !buses.some(a=>Math.hypot(f.x-a.x,f.z-a.z)<12);
      b.group.visible=ridden || (clear && distance<250);
      if(!ridden && !clear) continue;
      // Ignore jumps between disconnected sections and on boarding.
      const moving=dt>0 && Math.hypot(f.x-b.x,f.z-b.z)<60*dt;
      b.vx=moving?(f.x-b.x)/dt:0;
      b.vz=moving?(f.z-b.z)/dt:0;
      b.speed=Math.hypot(b.vx,b.vz);
      b.stopped=b.speed<.1;
      b.honkCooldown=Math.max(0,b.honkCooldown-dt);
      b.x=f.x; b.z=f.z; b.y=terrain.getGroundHeight(b.x,b.z); b.yaw=f.yaw;
      b.group.position.set(b.x,b.y,b.z);
      b.group.rotation.y=b.yaw;
      b.tailMat.emissiveIntensity=b.stopped?2.6:1.4;
      b.wheelSpin-=b.speed*dt/.52;
      for(const wheel of b.wheels) wheel.rotation.x=b.wheelSpin;
      buses.push(b);
    }
    emitAccum+=dt;
    if(emitAccum>=1/6) {
      emitAccum=0;
      bus.emit('unitrans:update',{buses:getBuses()});
    }
  }
  // 4. BUS-SURFING & BUMPER COLLISION INTERACTION
  // =========================================================================
  /**
   * Check whether the player is bus-surfing on a Unitrans double-decker roof
   * or colliding with a bus at street level.
   * @param {number} x
   * @param {number} y
   * @param {number} z
   * @param {number} [_speed]
   */
  function checkBusInteraction(x, y, z, _speed = 0) {
    for (let i = 0; i < buses.length; i++) {
      const b = buses[i];
      const dx = x - b.x;
      const dz = z - b.z;
      // Fast coarse bounding sphere reject
      if (dx * dx + dz * dz > 72) continue;

      const cosY = Math.cos(b.yaw);
      const sinY = Math.sin(b.yaw);
      // World offset -> bus local space (local -Z = front, +X = right)
      const localX = dx * cosY - dz * sinY;
      const localZ = dx * sinY + dz * cosY;

      const busGroundY = b.y;
      const absX = Math.abs(localX);
      const absZ = Math.abs(localZ);

      // 1) Roof bus-surfing check
      if (
        y >= busGroundY + BUS_SURF_MIN_Y &&
        y <= busGroundY + BUS_ROOF_HEIGHT + 1.6 &&
        absX <= BUS_HALF_W + 0.32 &&
        absZ <= BUS_HALF_L + 0.32
      ) {
        return {
          ridingBus: true,
          roofY: busGroundY + BUS_ROOF_HEIGHT,
          vx: b.vx,
          vz: b.vz,
          line: b.line,
        };
      }

      // 2) Ground-level OBB collision check
      const hitHalfW = BUS_HALF_W + 0.68;
      const hitHalfL = BUS_HALF_L + 0.68;
      if (y < busGroundY + BUS_SURF_MIN_Y && absX <= hitHalfW && absZ <= hitHalfL) {
        const penX = hitHalfW - absX;
        const penZ = hitHalfL - absZ;

        // Outward normal in local space
        let lnx = 0;
        let lnz = 0;
        if (penX < penZ) {
          lnx = localX >= 0 ? 1 : -1;
        } else {
          lnz = localZ >= 0 ? 1 : -1;
        }

        // Transform local normal back to world space
        const nx = lnx * cosY + lnz * sinY;
        const nz = -lnx * sinY + lnz * cosY;

        if (b.honkCooldown <= 0) {
          b.honkCooldown = 1.1;
          bus?.emit?.('unitrans:honk', { line: b.line, x: b.x, z: b.z });
        }

        return {
          hit: true,
          nx,
          nz,
          line: b.line,
          busSpeed: b.speed,
        };
      }
    }

    return null;
  }

  /** Return read-only snapshots of active Unitrans buses */
  function getBuses() {
    return buses.map((b) => ({
      id: b.id,
      line: b.line,
      headsign: b.headsign,
      x: b.x,
      y: b.y,
      z: b.z,
      vx: b.vx,
      vz: b.vz,
      yaw: b.yaw,
      speed: b.speed,
      stopped: b.stopped,
      roofY: b.y + BUS_ROOF_HEIGHT,
    }));
  }

  return {...network,update,checkBusInteraction,getBuses,dispose(){
    planner();off();scene.remove(root);
    root.traverse(o=>{if(o.isInstancedMesh)o.dispose();});
    for(const mat of labels.values()){mat.map.dispose();mat.dispose();}
    for(const item of [paint,cube,plane,...disposables.geometries,...disposables.materials,...disposables.textures])item.dispose();
  }};
}

// The stop's departure board doubles as a route finder away from a platform.
function createPlanner(network,bus) {
  const panel=document.createElement('dialog');
  panel.id='unitrans-board';
  panel.style.cssText='margin:auto;width:min(92vw,460px);max-height:85dvh;overflow:auto;background:#102334;color:#f5f7fa;border:1px solid #516675;border-radius:20px;padding:20px;font:15px system-ui;pointer-events:auto';
  document.body.append(panel);
  const add=(tag,text)=>{
    const el=document.createElement(tag);
    el.textContent=text;
    panel.append(el);
    return el;
  };
  function button(text,action,accent='#263f53') {
    const el=add('button',text);
    el.type='button';
    el.style.cssText='display:block;width:100%;margin:7px 0;padding:12px;border:0;border-radius:10px;text-align:left;font:600 15px system-ui;cursor:pointer;color:white;background:'+accent;
    el.onclick=action;
  }
  function close() {
    panel.close();
    bus.emit('ui:modalOpen',{open:false});
  }
  panel.oncancel=e=>{e.preventDefault();close();};
  panel.onkeydown=e=>e.stopPropagation();
  function pin(stop) {
    close();
    bus.emit('gps:pin',{id:'unitrans-'+stop.id,name:stop.name,x:stop.x,z:stop.z});
    bus.emit('toast',{text:'GPS · '+stop.name,tone:'info'});
  }
  function show(stop) {
    panel.replaceChildren();
    const heading=add('div','UNITRANS     /     DAVIS');
    heading.style.cssText='font-weight:850;letter-spacing:2px;color:#ffb544;margin-bottom:10px';
    add('h2',stop?.name??'Find a bus stop');
    add('p',stop?'Choose a line and your stop.':'Set a GPS pin, then use E or Interact at the stop.');
    if(!stop) {
      button('Memorial Union  ·  Howard Way',()=>pin(network.byId.get('22273')),'#a62238');
      button('Silo  ·  Hutchison Drive',()=>pin(network.byId.get('22256')),'#a62238');
    }
    const choices=stop?stop.departures:network.routes.map(route=>({route,i:0}));
    const select=add('select','');
    select.setAttribute('aria-label','Unitrans line and direction');
    select.style.cssText='width:100%;margin:12px 0;padding:12px;font-size:16px;background:#fff;color:#162637;border-radius:8px';
    for(const {route} of choices) select.add(new Option(route.line+' → '+route.stops.at(-1).name));
    const map=add('canvas','');
    map.width=700;map.height=350;map.style.cssText='width:100%;background:#0a1926;border-radius:12px';
    const results=add('div','');
    function draw() {
      results.replaceChildren();
      const {route,i}=choices[select.selectedIndex];
      const ctx=map.getContext('2d');
      ctx.clearRect(0,0,700,350);
      const project=([x,z])=>[350+x*.17,158+z*.165];
      for(const r of [...network.routes,route]) {
        ctx.beginPath();
        for(const pt of r.points)ctx.lineTo(...project(pt));
        ctx.strokeStyle=r===route?route.color:'#324858';
        ctx.lineWidth=r===route?7:2;
        ctx.stroke();
      }
      for(const [j,s] of route.stops.entries()) {
        ctx.fillStyle=stop===s?'#ffbb50':'white';
        ctx.beginPath();ctx.arc(...project([s.x,s.z]),7,0,Math.PI*2);ctx.fill();
        if(j<(stop?i+1:0))continue;
        const ride=stop?journey(route,i,j):null;
        const el=document.createElement('button');
        el.textContent=ride?'Ride · '+s.name+' · '+Math.ceil(ride.duration)+'s':'Pin · '+s.name;
        el.style.cssText='width:100%;text-align:left;background:#203749;color:white;padding:12px;margin:5px 0;border:0;border-radius:6px;font:600 14px system-ui;cursor:pointer;border-left:5px solid '+route.color;
        el.onclick=()=>{
          if(!ride) return pin(s);
          close();
          bus.emit('unitrans:board',ride);
        };
        results.append(el);
      }
    }
    select.onchange=draw;
    draw();
    add('small','On-demand rides · Mapped sections only · Unitrans GTFS');
    button('Close',close);
    panel.scrollTop=0;
  }
  const off=bus.on('unitrans:open',stop=>{
    if(panel.open)return;
    show(stop);
    panel.showModal();
    bus.emit('ui:modalOpen',{open:true});
  });
  return ()=>{if(panel.open)close();panel.remove();off();};
}
