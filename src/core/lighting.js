/**
 * Dynamic 8-minute Yolo Golden Hour -> Dusk -> 2:00 AM Robbery -> Noon lighting & sky system.
 * Pure ES Module — uses `three` via browser importmap.
 */
import * as THREE from 'three';
import { CLOCK_CONFIG, DavisBus } from '../../contracts/WORLD_CONTRACT.js';
import { STYLE_GUIDE } from '../../contracts/STYLE_GUIDE.js';

const HOURS_PER_DAY = 24;
const TICK_EMIT_INTERVAL = 0.2; // ~5 Hz

// Sort keyframes by hour ascending for cyclic wrap interpolation (2.0, 12.0, 17.5, 20.0)
const SORTED_KEYFRAMES = STYLE_GUIDE.lightingKeyframes
  .toSorted((a, b) => a.hour - b.hour)
  .map((kf) => Object.assign({}, kf, {
    skyColor: new THREE.Color(kf.skyHex),
    fogColor: new THREE.Color(kf.fogHex),
    sunColor: new THREE.Color(kf.sunHex),
    streetlampColor: new THREE.Color(kf.streetlampHex ?? 0xffaa4c),
  }));

const FOG_DENSITY_BY_NAME = {
  NOON: 0.0009,
  YOLO_GOLDEN_HOUR: 0.00145,
  DUSK: 0.00175,
  ROBBERY_2AM: 0.00205,
};

function wrapHour(h) {
  const r = h % HOURS_PER_DAY;
  return r < 0 ? r + HOURS_PER_DAY : r;
}

function computeRobberyWindow(h) {
  const start = CLOCK_CONFIG.robberyStartHour;
  const end = CLOCK_CONFIG.robberyEndHour;
  if (start <= end) {
    return h >= start && h < end;
  }
  return h >= start || h < end;
}

function computeCelestialDir(h, outVec) {
  // Daytime sun arc: rises East (+X) around 6:00, zenith at 12:30 (slightly South +Z for Davis 38.5N), sets West (-X) around 19:30
  // Nighttime moon arc: gentle high arc so 2 AM still has directional rim shading & soft moonlight shadows
  const isDay = h >= 5.75 && h <= 19.75;
  if (isDay) {
    const p = (h - 5.75) / (19.75 - 5.75); // 0..1
    const elev = Math.max(0.11, Math.sin(p * Math.PI) * 1.18);
    const az = (0.5 - p) * Math.PI * 0.92; // +East to -West
    const cosE = Math.cos(elev);
    outVec.set(Math.sin(az) * cosE, Math.sin(elev), Math.cos(az) * cosE * 0.45 + 0.25).normalize();
  } else {
    // Nighttime moon arc from 19:75 -> 24 -> 5.75 (10 hours)
    const nightElapsed = h > 19.75 ? (h - 19.75) : (HOURS_PER_DAY - 19.75 + h);
    const p = nightElapsed / 10.0;
    const elev = Math.max(0.24, Math.sin(p * Math.PI) * 0.85);
    const az = (0.5 - p) * Math.PI * 0.75;
    const cosE = Math.cos(elev);
    outVec.set(-Math.sin(az) * cosE, Math.sin(elev), -Math.cos(az) * cosE * 0.35 - 0.2).normalize();
  }
  return outVec;
}

function smoothstep01(t) {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

function cyclicHourDist(a, b) {
  const d = Math.abs(a - b) % HOURS_PER_DAY;
  return d > 12 ? HOURS_PER_DAY - d : d;
}

function createSkyDome() {
  const geo = new THREE.SphereGeometry(620, 24, 14);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthTest: true,
    depthFunc: THREE.LessEqualDepth,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTopColor: { value: new THREE.Color(0xdf8d5e) },
      uHorizonColor: { value: new THREE.Color(0xf2c185) },
      uGroundColor: { value: new THREE.Color(0x2a2420) },
      uSunDir: { value: new THREE.Vector3(0.5, 0.3, 0.8).normalize() },
      uSunColor: { value: new THREE.Color(0xff9e44) },
      uNightFactor: { value: 0.0 },
      uGoldenFactor: { value: 0.5 },
      uTime: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        // Place sky at clip depth 1.0 (xyww) and render after opaque scene for hardware Early-Z culling
        vec4 clipPos = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position = clipPos.xyww;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTopColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uGroundColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uNightFactor;
      uniform float uGoldenFactor;
      uniform float uTime;
      varying vec3 vDir;

      float hash21(vec2 p) {
        vec3 p3 = fract(vec3(p.xyx) * 0.1031);
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.x + p3.y) * p3.z);
      }

      float hash31(vec3 p) {
        p = fract(p * vec3(443.8975, 397.2973, 491.1871));
        p += dot(p, p.yxz + 19.19);
        return fract((p.x + p.y) * p.z);
      }

      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;

        // Vertical sky gradient with warm horizon band
        vec3 col;
        if (h >= 0.0) {
          float zenithT = pow(clamp(h, 0.0, 1.0), 0.58);
          col = mix(uHorizonColor, uTopColor, zenithT);
        } else {
          float downT = pow(clamp(-h * 2.5, 0.0, 1.0), 0.7);
          col = mix(uHorizonColor, uGroundColor, downT);
        }

        // Subtle warm Davis campus & downtown horizon light-pollution glow at night
        if (uNightFactor > 0.01) {
          float cityBand = smoothstep(0.28, -0.02, h) * smoothstep(-0.22, 0.0, h);
          col += vec3(0.55, 0.34, 0.16) * cityBand * uNightFactor * 0.28;
        }

        // Sun / cool silver-blue moon halo, sunset scatter lobe & crisp disc
        float sunDot = max(dot(d, normalize(uSunDir)), 0.0);
        float halo = pow(sunDot, 10.0) * (0.28 + 0.38 * uGoldenFactor) * (1.0 - 0.55 * uNightFactor);
        float sunsetScatter = pow(sunDot, 2.8) * (0.14 + 0.36 * uGoldenFactor) * (1.0 - 0.8 * uNightFactor) * smoothstep(-0.08, 0.36, h);
        float moonHalo = pow(sunDot, 16.0) * 0.24 * max(0.0, (uNightFactor - 0.2) / 0.8);
        float core = smoothstep(0.9975, 0.9992, sunDot);
        vec3 haloColor = mix(uSunColor, vec3(0.72, 0.84, 1.0), uNightFactor * 0.65);
        vec3 scatterColor = mix(uSunColor, vec3(1.0, 0.48, 0.26), clamp(uGoldenFactor, 0.0, 1.0) * 0.65);
        vec3 discColor = mix(uSunColor * 1.45, vec3(0.86, 0.92, 1.0), uNightFactor * 0.85);
        col += haloColor * (halo + moonHalo) + scatterColor * sunsetScatter;

        // High-altitude drifting Yolo Valley cirrus wisps (2-octave procedural noise)
        if (h > 0.06) {
          vec2 skyUv = d.xz / (h + 0.18) + vec2(uTime * 0.012, uTime * 0.005);
          vec2 cirrusP = vec2(skyUv.x * 1.35 + sin(skyUv.y * 1.6) * 0.35, skyUv.y * 2.15);
          float n1 = vnoise(cirrusP * 1.4);
          float n2 = vnoise(cirrusP * 3.1 + vec2(cos(skyUv.x * 0.8) * 0.25 + uTime * 0.006, 2.7));
          float cirrus = smoothstep(0.54, 0.88, n1 * 0.65 + n2 * 0.35);
          float wispFade = smoothstep(0.06, 0.28, h) * (1.0 - smoothstep(0.72, 0.98, h) * 0.35);
          vec3 dayWisp = vec3(0.98, 0.96, 0.91);
          vec3 goldenWisp = mix(vec3(1.0, 0.78, 0.45), vec3(0.98, 0.56, 0.42), 0.45 + 0.35 * (1.0 - smoothstep(0.06, 0.45, h)));
          vec3 nightWisp = vec3(0.48, 0.62, 0.84);
          vec3 wispColor = mix(dayWisp, goldenWisp, clamp(uGoldenFactor, 0.0, 1.0));
          wispColor = mix(wispColor, nightWisp, clamp(uNightFactor, 0.0, 1.0));
          wispColor += scatterColor * pow(sunDot, 4.0) * 0.35 * (1.0 - uNightFactor);
          float wispAlpha = cirrus * wispFade * mix(0.28, 0.14, uNightFactor) * (1.0 + 0.35 * uGoldenFactor);
          col = mix(col, wispColor, clamp(wispAlpha, 0.0, 0.55));
        }

        col = mix(col, discColor, core * 0.92);

        // Subtle animated starfield twinkling at dusk/night in the upper hemisphere
        if (uNightFactor > 0.02 && h > 0.04) {
          vec3 grid = floor(d * 180.0);
          float r = hash31(grid);
          if (r > 0.9945) {
            float phase = hash31(grid + 7.13);
            float twinkle = 0.55 + 0.45 * sin(uTime * (1.8 + 2.4 * phase) + r * 62.8);
            float horizonFade = smoothstep(0.04, 0.25, h);
            float brightness = smoothstep(0.9945, 0.9998, r) * twinkle * horizonFade * uNightFactor;
            col += vec3(0.88, 0.93, 1.0) * brightness * 0.95;
          }
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'DavisSkyDome';
  mesh.renderOrder = 1;
  mesh.frustumCulled = false;
  return mesh;
}

export function createLighting(scene, { bus = DavisBus } = {}) {
  const maxShadow = STYLE_GUIDE.performanceBudgets.maxShadowMapSize;
  const realSecondsPerGameDay = CLOCK_CONFIG.realSecondsPerGameDay;

  let timeOffsetSec = 0;
  let emitAccum = 0;
  let skyTime = 0;
  const lastPlayerPos = { x: 0, y: 0, z: 0 };

  function computeSyncedHour() {
    const rawSec = (Date.now() / 1000) + timeOffsetSec;
    const cycleSec = ((rawSec % realSecondsPerGameDay) + realSecondsPerGameDay) % realSecondsPerGameDay;
    return (cycleSec / realSecondsPerGameDay) * HOURS_PER_DAY;
  }

  let hourFloat = computeSyncedHour();

  // Scratch colors to avoid per-frame allocations
  const tmpSky = new THREE.Color();
  const tmpFog = new THREE.Color();
  const tmpSun = new THREE.Color();
  const tmpGround = new THREE.Color();
  const tmpHemiGround = new THREE.Color();
  const dayHemiGround = new THREE.Color(0x4f5c3a);
  const nightHemiGround = new THREE.Color(0x283854);
  const nightHemiSky = new THREE.Color(0x3a5480);
  const moonSunColor = new THREE.Color(0x9ec4ff);
  const sunDir = new THREE.Vector3();

  // Scene fog & background
  const bgColor = new THREE.Color(0xdf8d5e);
  const fog = new THREE.FogExp2(0xf2c185, 0.00145);
  scene.background = bgColor;
  scene.fog = fog;

  // Hemisphere ambient light
  const hemiLight = new THREE.HemisphereLight(0xdf8d5e, 0x4f5c3a, 0.6);
  hemiLight.position.set(0, 120, 0);
  scene.add(hemiLight);

  // Directional Sun / Moon light with tightly-fitted player-tracking shadow frustum
  const sunLight = new THREE.DirectionalLight(0xff9e44, 1.45);
  sunLight.castShadow = false;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.left = -56;
  sunLight.shadow.camera.right = 56;
  sunLight.shadow.camera.top = 56;
  sunLight.shadow.camera.bottom = -56;
  sunLight.shadow.camera.near = 8;
  sunLight.shadow.camera.far = 270;
  sunLight.shadow.bias = -0.00042;
  sunLight.shadow.normalBias = 0.03;
  scene.add(sunLight);
  scene.add(sunLight.target);

  // Sky Dome
  const skyDome = createSkyDome();
  scene.add(skyDome);

  // Tracked emissive materials (building windows, streetlamps, neon, glow, headlight)
  /** @type {Map<any, { kind: 'window'|'streetlamp'|'neon'|'glow'|'headlight', scale: number }>} */ // any: three is shimmed (types/shims.d.ts)
  const trackedMaterials = new Map();

  // Current interpolated state
  const state = {
    hourFloat,
    isRobberyWindow: false,
    lightingPhase: 'YOLO_GOLDEN_HOUR',
    windowEmissive: 0.25,
    streetlampIntensity: 0.2,
    sunIntensity: 1.45,
  };

  function evaluateKeyframes(h) {
    const kfs = SORTED_KEYFRAMES;
    const n = kfs.length;
    let idxA = n - 1;
    let idxB = 0;

    for (let i = 0; i < n; i++) {
      if (h >= kfs[i].hour) {
        idxA = i;
        idxB = (i + 1) % n;
      }
    }

    const a = kfs[idxA];
    const b = kfs[idxB];
    const span = idxB === 0 ? (HOURS_PER_DAY - a.hour) + b.hour : (b.hour - a.hour);
    const offset = h >= a.hour ? (h - a.hour) : (HOURS_PER_DAY - a.hour) + h;
    const rawT = span > 0 ? offset / span : 0;
    const t = smoothstep01(rawT);

    tmpSky.copy(a.skyColor).lerp(b.skyColor, t);
    tmpFog.copy(a.fogColor).lerp(b.fogColor, t);
    tmpSun.copy(a.sunColor).lerp(b.sunColor, t);

    const sunIntensity = THREE.MathUtils.lerp(a.sunIntensity, b.sunIntensity, t);
    const hemiIntensity = THREE.MathUtils.lerp(a.hemiIntensity, b.hemiIntensity, t);
    const windowEmissive = THREE.MathUtils.lerp(a.windowEmissive, b.windowEmissive, t);
    const streetlampIntensity = THREE.MathUtils.lerp(a.streetlampIntensity, b.streetlampIntensity, t);
    const fogDensity = THREE.MathUtils.lerp(
      FOG_DENSITY_BY_NAME[a.name] ?? 0.0014,
      FOG_DENSITY_BY_NAME[b.name] ?? 0.0014,
      t,
    );

    const isRobberyWindow = computeRobberyWindow(h);
    let lightingPhase = a.name;
    if (isRobberyWindow) {
      lightingPhase = 'ROBBERY_2AM';
    } else {
      let bestDist = Infinity;
      for (const kf of kfs) {
        const d = cyclicHourDist(h, kf.hour);
        if (d < bestDist) {
          bestDist = d;
          lightingPhase = kf.name;
        }
      }
    }

    return {
      sunIntensity,
      hemiIntensity,
      windowEmissive,
      streetlampIntensity,
      fogDensity,
      isRobberyWindow,
      lightingPhase,
    };
  }

  let lastAppliedWin = NaN;
  let lastAppliedLamp = NaN;

  function applyMaterialEmissives(force = false) {
    if (
      !force &&
      Math.abs(state.windowEmissive - lastAppliedWin) <= 0.0015 &&
      Math.abs(state.streetlampIntensity - lastAppliedLamp) <= 0.0015
    ) {
      return;
    }
    lastAppliedWin = state.windowEmissive;
    lastAppliedLamp = state.streetlampIntensity;
    for (const [mat, cfg] of trackedMaterials) {
      if (!mat) continue;
      if (cfg.kind === 'glow') {
        const op = THREE.MathUtils.clamp(state.streetlampIntensity * cfg.scale, 0, 1);
        mat.opacity = op;
        mat.visible = op > 0.015;
        continue;
      }
      if (typeof mat.emissiveIntensity !== 'number') continue;
      if (cfg.kind === 'streetlamp') {
        mat.emissiveIntensity = state.streetlampIntensity * cfg.scale;
      } else if (cfg.kind === 'neon') {
        // Neon stays hot at dusk & 2 AM robbery hours, subtle during bright noon
        const neonFactor = Math.max(0.25, Math.min(1.5, state.streetlampIntensity * 1.05 + 0.15));
        mat.emissiveIntensity = neonFactor * cfg.scale;
      } else if (cfg.kind === 'headlight') {
        mat.emissiveIntensity = Math.max(0.55, state.streetlampIntensity * 2.2) * cfg.scale;
      } else {
        mat.emissiveIntensity = state.windowEmissive * cfg.scale;
      }
    }
  }

  function applyLighting(playerPos) {
    const evald = evaluateKeyframes(hourFloat);

    state.hourFloat = hourFloat;
    state.isRobberyWindow = evald.isRobberyWindow;
    state.lightingPhase = evald.lightingPhase;
    state.windowEmissive = evald.windowEmissive;
    state.streetlampIntensity = evald.streetlampIntensity;
    state.sunIntensity = evald.sunIntensity;

    // Night & Golden Hour blend factors for sky shader and hemi ground color
    const nightFactor = THREE.MathUtils.clamp((evald.streetlampIntensity - 0.15) / 1.05, 0, 1);
    const goldenDist = Math.min(cyclicHourDist(hourFloat, 17.5), cyclicHourDist(hourFloat, 6.75));
    const goldenFactor = THREE.MathUtils.clamp(1.0 - goldenDist / 3.0, 0, 1);

    bgColor.copy(tmpSky);
    fog.color.copy(tmpFog);
    fog.density = evald.fogDensity;

    hemiLight.color.copy(tmpSky).lerp(nightHemiSky, nightFactor * 0.55);
    tmpHemiGround.copy(dayHemiGround).lerp(nightHemiGround, nightFactor);
    hemiLight.groundColor.copy(tmpHemiGround);
    hemiLight.intensity = Math.max(evald.hemiIntensity, 0.56 * nightFactor);

    sunLight.color.copy(tmpSun).lerp(moonSunColor, nightFactor * 0.45);
    sunLight.intensity = Math.max(evald.sunIntensity, 0.34 * nightFactor);

    computeCelestialDir(hourFloat, sunDir);

    // Snap shadow target to 2m world grid so shadow texels never swim as the player bikes
    const px = playerPos?.x ?? lastPlayerPos.x;
    const py = playerPos?.y ?? lastPlayerPos.y;
    const pz = playerPos?.z ?? lastPlayerPos.z;
    lastPlayerPos.x = px;
    lastPlayerPos.y = py;
    lastPlayerPos.z = pz;
    const snapX = Math.round(px / 2) * 2;
    const snapZ = Math.round(pz / 2) * 2;

    sunLight.target.position.set(snapX, 0, snapZ);
    sunLight.target.updateMatrixWorld();
    sunLight.position.set(
      snapX + sunDir.x * 135,
      sunDir.y * 135,
      snapZ + sunDir.z * 135,
    );

    // Keep sky dome centered on player
    skyDome.position.set(px, 0, pz);
    const u = skyDome.material.uniforms;
    u.uTopColor.value.copy(tmpSky);
    u.uHorizonColor.value.copy(tmpFog);
    tmpGround.copy(tmpFog).multiplyScalar(0.32);
    u.uGroundColor.value.copy(tmpGround);
    u.uSunDir.value.copy(sunDir);
    u.uSunColor.value.copy(tmpSun);
    u.uNightFactor.value = nightFactor;
    u.uGoldenFactor.value = goldenFactor;
    u.uTime.value = skyTime;

    applyMaterialEmissives();
  }

  function emitTick() {
    bus?.emit?.('time:tick', {
      hourFloat: state.hourFloat,
      isRobberyWindow: state.isRobberyWindow,
      lightingPhase: state.lightingPhase,
    });
  }

  /**
   * Jump the synced world clock to a target hour and optionally broadcast offset to P2P peers.
   * @param {number} targetHour
   * @param {{ broadcast?: boolean }} [options]
   */
  function setHour(targetHour, { broadcast = true } = {}) {
    if (typeof targetHour !== 'number' || !Number.isFinite(targetHour)) return;
    const wrapped = wrapHour(targetHour);
    const nowSec = Date.now() / 1000;
    const currentCycleSec = ((nowSec % realSecondsPerGameDay) + realSecondsPerGameDay) % realSecondsPerGameDay;
    const targetCycleSec = (wrapped / HOURS_PER_DAY) * realSecondsPerGameDay;
    let deltaSec = targetCycleSec - currentCycleSec;
    if (deltaSec < 0) deltaSec += realSecondsPerGameDay;
    timeOffsetSec = deltaSec;
    hourFloat = wrapped;
    emitAccum = 0;
    applyLighting(lastPlayerPos);
    emitTick();
    if (broadcast) {
      bus?.emit?.('time:broadcast', {
        offsetSeconds: timeOffsetSec,
        hourFloat: wrapped,
      });
    }
  }

  /**
   * Reset clock back to the deterministic global wall-clock cycle (`timeOffsetSec = 0`).
   * @param {{ broadcast?: boolean }} [options]
   */
  function resetGlobalSync({ broadcast = true } = {}) {
    timeOffsetSec = 0;
    hourFloat = computeSyncedHour();
    emitAccum = 0;
    applyLighting(lastPlayerPos);
    emitTick();
    if (broadcast) {
      bus?.emit?.('time:broadcast', {
        offsetSeconds: 0,
        hourFloat,
      });
    }
  }

  function getOffsetSeconds() {
    return timeOffsetSec;
  }

  function update(dt, playerPos) {
    const safeDt = Math.max(0, Math.min(0.25, dt || 0));
    skyTime += safeDt;
    hourFloat = computeSyncedHour();

    applyLighting(playerPos);

    emitAccum += safeDt;
    if (emitAccum >= TICK_EMIT_INTERVAL) {
      emitAccum = 0;
      emitTick();
    }
  }

  function registerWindowMaterial(mat, kindOrOptions) {
    if (!mat) return mat;
    let kind = 'window';
    let scale = 1.0;
    if (typeof kindOrOptions === 'string') {
      kind = kindOrOptions;
    } else if (kindOrOptions && typeof kindOrOptions === 'object') {
      kind = kindOrOptions.kind || 'window';
      scale = typeof kindOrOptions.scale === 'number' ? kindOrOptions.scale : 1.0;
    } else if (mat.userData?.lightingRole) {
      kind = mat.userData.lightingRole;
    }
    trackedMaterials.set(mat, { kind: /** @type {'window'|'streetlamp'|'neon'|'glow'|'headlight'} */ (kind), scale });
    applyMaterialEmissives(true);
    return mat;
  }

  function getState() {
    return {
      hourFloat: state.hourFloat,
      isRobberyWindow: state.isRobberyWindow,
      lightingPhase: state.lightingPhase,
      windowEmissive: state.windowEmissive,
      streetlampIntensity: state.streetlampIntensity,
      sunIntensity: state.sunIntensity,
    };
  }

  // Listen for dev/hotkey `time:set` events (e.g. T -> 1.92 / 1:55 AM)
  const offTimeSet = bus?.on?.('time:set', (detail) => {
    const target = detail?.hourFloat ?? detail?.hour;
    if (typeof target === 'number' && Number.isFinite(target)) {
      setHour(target, { broadcast: !detail?.fromRemote });
    }
  });

  // Listen for `/time` chat commands (`{ hourFloat?, syncGlobal?, fromRemote? }`)
  const offTimeCommand = bus?.on?.('time:command', (detail) => {
    if (!detail) return;
    if (detail.syncGlobal) {
      resetGlobalSync({ broadcast: !detail.fromRemote });
      return;
    }
    const target = detail.hourFloat ?? detail.hour;
    if (typeof target === 'number' && Number.isFinite(target)) {
      setHour(target, { broadcast: !detail.fromRemote });
    }
  });

  // Listen for remote P2P clock offset sync without re-broadcasting
  const offTimeRemoteSync = bus?.on?.('time:remoteSync', (detail) => {
    if (detail?.offsetSeconds === undefined || detail?.offsetSeconds === null) return;
    const nextOffset = Number(detail.offsetSeconds);
    if (!Number.isFinite(nextOffset)) return;
    timeOffsetSec = nextOffset;
    hourFloat = computeSyncedHour();
    emitAccum = 0;
    applyLighting(lastPlayerPos);
    emitTick();
  });

  // Initial sync
  applyLighting({ x: 0, y: 0, z: 0 });
  emitTick();

  /**
   * Enable/disable shadows and dynamically resize or free the GPU depth render target.
   * @param {boolean} enabled
   * @param {number} [mapSize]
   */
  function setShadowEnabled(enabled, mapSize = 1024) {
    if (!enabled) {
      sunLight.castShadow = false;
      if (sunLight.shadow.map) {
        sunLight.shadow.map.dispose();
        sunLight.shadow.map = null;
      }
      return;
    }
    const targetSize = Math.min(maxShadow, Math.max(512, Math.round(Number(mapSize) || 1024)));
    if (sunLight.shadow.mapSize.x !== targetSize || sunLight.shadow.mapSize.y !== targetSize) {
      if (sunLight.shadow.map) {
        sunLight.shadow.map.dispose();
        sunLight.shadow.map = null;
      }
      sunLight.shadow.mapSize.set(targetSize, targetSize);
    }
    sunLight.castShadow = true;
  }

  function dispose() {
    offTimeSet?.();
    offTimeCommand?.();
    offTimeRemoteSync?.();
    trackedMaterials.clear();
    if (sunLight.shadow.map) {
      sunLight.shadow.map.dispose();
      sunLight.shadow.map = null;
    }
    scene.remove(hemiLight);
    scene.remove(sunLight);
    scene.remove(sunLight.target);
    scene.remove(skyDome);
    skyDome.geometry.dispose();
    skyDome.material.dispose();
  }

  return {
    update,
    setHour,
    resetGlobalSync,
    getOffsetSeconds,
    getState,
    setShadowEnabled,
    registerWindowMaterial,
    dispose,
  };
}
