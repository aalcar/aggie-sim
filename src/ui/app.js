/**
 * Carbon App Bootstrapper for Aggie Simulator.
 * Mounts Astra's pure 3D world (`createWorld`) and wires Carbon's HUD, Minimap,
 * AggiePhone, Slots UI, Modals, Touch Controls, WebAudio, and Trystero P2P Multiplayer.
 */
import { DavisBus, GAME_TITLE } from '../../contracts/WORLD_CONTRACT.js';
import { createWorld } from '../core/world.js';
import { releaseBootCaches } from '../world/campus.js';
import { createAudio } from './audio.js';
import { createCareerTracker } from './career.js';
import { createRadio } from './radio.js';
import { createHud } from './hud.js';
import { createMinimap } from './minimap.js';
import { createTouchControls } from './touch.js';
import { createGamepadControls } from './gamepad.js';
import { createPhone } from './phone.js';
import { createSlotsUI } from './slots_ui.js';
import { createModals } from './modals.js';
import { startMultiplayer } from '../net/multiplayer.js';

const isTyping = (el) =>
  Boolean(el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable));

/** @param {{ getCrimeClockT?: (() => number) | null }} [opts] */
export async function bootApp({ getCrimeClockT = null } = {}) {
  document.title = GAME_TITLE;

  const audio = createAudio({ bus: DavisBus });
  const career = createCareerTracker({ bus: DavisBus });
  const radio = createRadio({ bus: DavisBus, audio });

  const world = await createWorld({
    container: document.getElementById('game-root') || document.body,
    bus: DavisBus,
    getCrimeClockT,
    onBillboardClick: () => audio.play('click'),
  });

  let fallbackClockT = 0;
  let currentCrimeGetter = getCrimeClockT;
  const resolveClockT = () => {
    const ext = typeof currentCrimeGetter === 'function' ? currentCrimeGetter() : null;
    return Number.isFinite(ext) ? /** @type {number} */ (ext) : fallbackClockT;
  };

  /** @param {(() => number) | null} fn */
  function setCrimeClockGetter(fn) {
    currentCrimeGetter = fn;
    world.setCrimeClockGetter?.(fn);
  }

  function jumpTo2AM(hourFloat = 1.92) {
    const target = Number.isFinite(hourFloat) ? hourFloat : 1.92;
    world.lighting.setHour(target);
    DavisBus.emit('time:command', { hourFloat: target });
    audio.play('click');
    DavisBus.emit('toast', {
      text: 'Jumped to 1:55 AM — Downtown G St. 2:00 AM Heist Window starts in ~2s!',
      tone: 'info',
    });
  }

  /** @type {ReturnType<typeof createPhone> | null} */
  let phone = null;
  /** @type {ReturnType<typeof createMinimap> | null} */
  let minimap = null;

  const hud = createHud({
    bus: DavisBus,
    audio,
    onJumpTo2AM: () => jumpTo2AM(1.92),
    onTogglePhone: () => phone?.toggle(),
    onToggleMap: () => minimap?.toggleFullMap(),
    onToggleBike: () => world.player.toggleBike(),
  });

  minimap = createMinimap({
    bus: DavisBus,
    getRoadSegments: () => world.chunks.getRoadSegments(),
    landmarks: [...(world.landmarks.colliders || []), ...(world.buildings?.colliders || [])],
    mergedChunks: world.chunks.getMergedData?.() ?? null,
    getClockT: resolveClockT,
    getLiveCows: () => {
      const wAny = /** @type {any} */ (world);
      if (typeof wAny.cows?.getCows === 'function') return wAny.cows.getCows();
      if (typeof wAny.ambient?.getCows === 'function') return wAny.ambient.getCows();
      if (Array.isArray(wAny.ambient?.cows)) return wAny.ambient.cows;
      return null;
    },
  });

  phone = createPhone({
    bus: DavisBus,
    audio,
    getCanvas: () => world.engine.canvas,
  });

  career.emitAll?.();

  const slotsUI = createSlotsUI({ bus: DavisBus, audio });
  const modals = createModals({ bus: DavisBus, audio });

  const touch = createTouchControls({
    bus: DavisBus,
    onMove: (dx, dz) => world.player.setVirtualInput(dx, dz),
    onJump: (down) => world.player.setVirtualJump(down),
    onDrift: (down) => world.player.setVirtualShift(down),
    onToggleBike: () => {
      world.player.toggleBike();
      audio.play('bikeBell');
    },
    onTogglePhone: () => phone.toggle(),
    onToggleMap: () => minimap.toggleFullMap(),
  });

  const gamepad = createGamepadControls({
    bus: DavisBus,
    world,
    phone,
    minimap,
    touch,
    audio,
  });

  let activeInputMode = 'keyboard';
  const offDevice = DavisBus.on('input:device', (d) => {
    if (d?.mode) activeInputMode = d.mode;
  });

  // Free merged GeoJSON & chunk polygon arrays once startup terrain & cartography have baked
  minimap.ready?.finally?.(() => {
    world.chunks?.releaseMergedData?.();
    releaseBootCaches();
  });

  const net = startMultiplayer({
    bus: DavisBus,
    getPlayerState: () => world.player.getState(),
  });

  const offJump = DavisBus.on('time:jumpTo2AM', (d) => {
    jumpTo2AM(d?.hourFloat ?? 1.92);
  });

  function onKeyDown(e) {
    if (
      activeInputMode !== 'keyboard'
      && e.key !== 'Shift'
      && e.key !== 'Control'
      && e.key !== 'Alt'
      && e.key !== 'Meta'
    ) {
      activeInputMode = 'keyboard';
      DavisBus.emit('input:device', { mode: 'keyboard', profile: 'keyboard' });
    }
    if (e.repeat || isTyping(e.target)) return;
    if (document.querySelector('[data-aggie-modal="open"]')) return;
    if (e.code === 'KeyT') {
      jumpTo2AM(1.92);
    } else if (e.code === 'KeyY') {
      hud.cycleNavPrefs();
    } else if (e.code === 'KeyB') {
      audio.play('bikeBell');
    } else if (e.code === 'KeyR') {
      DavisBus.emit('radio:toggle', {});
    } else if (e.code === 'KeyG') {
      DavisBus.emit('emote:send', { emoji: '🐄' });
    }
  }
  window.addEventListener('keydown', onKeyDown);

  /** @type {NonNullable<Parameters<typeof hud.updateMode>[0]>} */
  const hudModePayload = {
    isBiking: false,
    hasCargoEbike: false,
    nitroSeconds: 0,
    methaneSeconds: 0,
    caffeineSeconds: 0,
    speed: 0,
    driftCharge: 0,
    driftTier: 0,
    tokensCollected: 0,
  };

  const removeFrameListener = world.addFrameListener((dt, p) => {
    fallbackClockT += dt;
    gamepad.update(dt);
    const st = p || world.player.getState();
    hudModePayload.isBiking = st.isBiking;
    hudModePayload.hasCargoEbike = st.hasCargoEbike || st.nitroActive;
    hudModePayload.nitroSeconds = st.nitroSecondsLeft || 0;
    hudModePayload.methaneSeconds = st.methaneSecondsLeft || 0;
    hudModePayload.caffeineSeconds = st.caffeineSecondsLeft || 0;
    hudModePayload.speed = st.speed;
    hudModePayload.driftCharge = st.driftCharge;
    hudModePayload.driftTier = st.driftTier;
    hudModePayload.tokensCollected = st.tokensCollected;
    hud.updateMode(hudModePayload);
    minimap.update();
  });

  function dispose() {
    offJump();
    offDevice();
    if (typeof removeFrameListener === 'function') removeFrameListener();
    window.removeEventListener('keydown', onKeyDown);
    net.dispose();
    gamepad.dispose();
    touch.dispose();
    modals.dispose();
    slotsUI.dispose();
    phone?.dispose();
    minimap?.dispose();
    hud.dispose();
    career.dispose();
    radio.dispose();
    audio.dispose();
    world.dispose();
  }

  // oxlint-disable-next-line no-underscore-dangle -- locked debug global hook
  /** @type {Window & { __AGGIE_SIM__?: object }} */ (window).__AGGIE_SIM__ = {
    ...world,
    audio,
    career,
    radio,
    hud,
    minimap,
    phone,
    slotsUI,
    modals,
    touch,
    gamepad,
    net,
    setCrimeClockGetter,
    dispose,
  };

  return {
    setCrimeClockGetter,
    world,
    dispose,
  };
}
