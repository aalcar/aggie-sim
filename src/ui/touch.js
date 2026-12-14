/**
 * Mobile & Tablet Touch Controls for Aggie Simulator.
 * Auto-detects touch devices and mounts a translucent glass left-thumb virtual joystick
 * plus full-parity right-thumb action buttons:
 *  - Holdable Interact (E), Holdable Bunny-Hop (Jump), Holdable Power-Drift/Sprint (Shift)
 *  - Directional Swipe / Tap Freestyle Trick (Barspin/Tailwhip/Superman/Tabletop/Manual/Grind)
 *  - Bike Toggle, Ghost Pepper Spray, Bell, AggiePhone, and Map
 * Dynamically switches seamlessly between Touch and Console Gamepad on hybrid devices.
 */
import { DavisBus } from '../../contracts/WORLD_CONTRACT.js';

function detectTouchDevice() {
  if (typeof window === 'undefined') return false;
  return ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
}

/**
 * @param {{
 *   bus?: typeof DavisBus,
 *   onMove?: ((dx: number, dz: number) => void) | null,
 *   onJump?: ((down: boolean) => void) | null,
 *   onDrift?: ((down: boolean) => void) | null,
 *   onToggleBike?: (() => void) | null,
 *   onTogglePhone?: (() => void) | null,
 *   onToggleMap?: (() => void) | null,
 * }} [opts]
 */
export function createTouchControls({
  bus = DavisBus,
  onMove = null,
  onJump = null,
  onDrift = null,
  onToggleBike = null,
  onTogglePhone = null,
  onToggleMap = null,
} = {}) {
  const mount = document.getElementById('ui-root') || document.body;
  let visible = detectTouchDevice();
  let suppressedByGamepad = false;
  let joystickPointerId = null;
  let interactPointerId = null;
  let interactDown = false;
  let jumpPointerId = null;
  let jumpDown = false;
  let driftPointerId = null;
  let driftDown = false;
  let trickPointerId = null;
  let trickStartX = 0;
  let trickStartY = 0;
  let trickSwiped = false;

  const rootEl = document.createElement('div');
  rootEl.id = 'touch-controls';
  rootEl.className = 'touch-controls';
  rootEl.innerHTML = `
    <div class="touch-joystick-zone" id="touch-joystick-zone" aria-label="Movement joystick">
      <div class="touch-joystick-base" id="touch-joystick-base">
        <div class="touch-joystick-knob" id="touch-joystick-knob"></div>
      </div>
    </div>

    <div class="touch-actions" id="touch-actions">
      <div class="touch-utility-row">
        <button type="button" class="touch-pill-btn" id="touch-btn-map" aria-label="Toggle Map">🗺️ Map</button>
        <button type="button" class="touch-pill-btn" id="touch-btn-bell" aria-label="Ring Bike Bell">🔔 Bell</button>
        <button type="button" class="touch-pill-btn touch-pill-btn--phone" id="touch-btn-phone" aria-label="AggiePhone">📱 Phone</button>
      </div>
      <div class="touch-cluster-grid">
        <button type="button" class="touch-btn touch-btn--trick" id="touch-btn-trick" aria-label="Freestyle Trick or Swipe">
          ⚡<span>Trick</span>
        </button>
        <button type="button" class="touch-btn touch-btn--drift" id="touch-btn-drift" aria-label="Hold Drift or Sprint">
          🔥<span>Drift</span>
        </button>
        <button type="button" class="touch-btn touch-btn--spray" id="touch-btn-spray" aria-label="Ghost Pepper Spray">
          🌶️<span>Spray</span>
        </button>
        <button type="button" class="touch-btn touch-btn--bike" id="touch-btn-bike" aria-label="Toggle Bike">
          🚲<span>Bike</span>
        </button>
        <button type="button" class="touch-btn touch-btn--jump" id="touch-btn-jump" aria-label="Hold Bunny-Hop or Jump">
          ⬆<span>Hop</span>
        </button>
        <button type="button" class="touch-btn touch-btn--interact" id="touch-btn-interact" aria-label="Interact">
          E<span>Hold</span>
        </button>
      </div>
    </div>
  `;

  mount.appendChild(rootEl);

  const joyZone = /** @type {HTMLElement} */ (rootEl.querySelector('#touch-joystick-zone'));
  const joyBase = /** @type {HTMLElement} */ (rootEl.querySelector('#touch-joystick-base'));
  const joyKnob = /** @type {HTMLElement} */ (rootEl.querySelector('#touch-joystick-knob'));
  const btnInteract = /** @type {HTMLElement} */ (rootEl.querySelector('#touch-btn-interact'));
  const btnJump = /** @type {HTMLElement} */ (rootEl.querySelector('#touch-btn-jump'));
  const btnDrift = /** @type {HTMLElement} */ (rootEl.querySelector('#touch-btn-drift'));
  const btnTrick = /** @type {HTMLElement} */ (rootEl.querySelector('#touch-btn-trick'));
  const btnBike = /** @type {HTMLElement} */ (rootEl.querySelector('#touch-btn-bike'));
  const btnSpray = /** @type {HTMLElement} */ (rootEl.querySelector('#touch-btn-spray'));
  const btnPhone = /** @type {HTMLElement} */ (rootEl.querySelector('#touch-btn-phone'));
  const btnMap = /** @type {HTMLElement} */ (rootEl.querySelector('#touch-btn-map'));
  const btnBell = /** @type {HTMLElement} */ (rootEl.querySelector('#touch-btn-bell'));

  if (typeof onToggleMap !== 'function') {
    btnMap.classList.add('hidden');
  }

  function releaseInteract(e) {
    if (e && interactPointerId !== null && e.pointerId !== interactPointerId) return;
    if (!interactDown) return;
    interactPointerId = null;
    interactDown = false;
    btnInteract.classList.remove('active');
    bus.emit('input:interact', { down: false });
  }

  function releaseJump(e) {
    if (e && jumpPointerId !== null && e.pointerId !== jumpPointerId) return;
    if (!jumpDown) return;
    jumpPointerId = null;
    jumpDown = false;
    btnJump.classList.remove('active');
    onJump?.(false);
  }

  function releaseDrift(e) {
    if (e && driftPointerId !== null && e.pointerId !== driftPointerId) return;
    if (!driftDown) return;
    driftPointerId = null;
    driftDown = false;
    btnDrift.classList.remove('active');
    onDrift?.(false);
  }

  function applyVisibility() {
    const shown = visible && !suppressedByGamepad;
    rootEl.classList.toggle('hidden', !shown);
    if (typeof document !== 'undefined' && document.body) {
      document.body.classList.toggle('has-touch-controls', shown);
    }
    if (!shown) {
      resetJoystick();
      releaseInteract(null);
      releaseJump(null);
      releaseDrift(null);
      trickPointerId = null;
      btnTrick.classList.remove('active');
    }
  }

  // ---------- Virtual Joystick Logic ----------

  const MAX_RADIUS = 40;
  const DEADZONE = 0.08;

  function updateJoystickFromClient(clientX, clientY) {
    const rect = joyBase.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > MAX_RADIUS) {
      dx = (dx / dist) * MAX_RADIUS;
      dy = (dy / dist) * MAX_RADIUS;
    }
    joyKnob.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;

    let nx = dx / MAX_RADIUS;
    let nz = dy / MAX_RADIUS;
    const mag = Math.hypot(nx, nz);
    if (mag < DEADZONE) {
      nx = 0;
      nz = 0;
    }
    onMove?.(nx, nz);
  }

  function resetJoystick() {
    joystickPointerId = null;
    joyZone.classList.remove('active');
    joyKnob.style.transform = 'translate3d(0, 0, 0)';
    onMove?.(0, 0);
  }

  const onJoyDown = (e) => {
    if (joystickPointerId !== null) return;
    e.preventDefault();
    joystickPointerId = e.pointerId;
    joyZone.classList.add('active');
    try { joyZone.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    updateJoystickFromClient(e.clientX, e.clientY);
  };

  const onJoyMove = (e) => {
    if (e.pointerId !== joystickPointerId) return;
    e.preventDefault();
    updateJoystickFromClient(e.clientX, e.clientY);
  };

  const onJoyUp = (e) => {
    if (e.pointerId !== joystickPointerId) return;
    e.preventDefault();
    resetJoystick();
  };

  joyZone.addEventListener('pointerdown', onJoyDown);
  joyZone.addEventListener('pointermove', onJoyMove);
  joyZone.addEventListener('pointerup', onJoyUp);
  joyZone.addEventListener('pointercancel', onJoyUp);
  joyZone.addEventListener('lostpointercapture', onJoyUp);

  // ---------- Right-Thumb Action Buttons ----------

  function pressInteract(e) {
    e.preventDefault();
    if (interactDown) return;
    interactPointerId = e.pointerId;
    interactDown = true;
    btnInteract.classList.add('active');
    try { btnInteract.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    bus.emit('input:interact', { down: true });
  }

  function pressJump(e) {
    e.preventDefault();
    if (jumpDown) return;
    jumpPointerId = e.pointerId;
    jumpDown = true;
    btnJump.classList.add('active');
    try { btnJump.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    onJump?.(true);
  }

  function pressDrift(e) {
    e.preventDefault();
    if (driftDown) return;
    driftPointerId = e.pointerId;
    driftDown = true;
    btnDrift.classList.add('active');
    try { btnDrift.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    onDrift?.(true);
  }

  const onTrickDown = (e) => {
    e.preventDefault();
    if (trickPointerId !== null) return;
    trickPointerId = e.pointerId;
    trickStartX = e.clientX;
    trickStartY = e.clientY;
    trickSwiped = false;
    btnTrick.classList.add('active');
    try { btnTrick.setPointerCapture(e.pointerId); } catch { /* ignore */ }
  };

  const onTrickMove = (e) => {
    if (e.pointerId !== trickPointerId || trickSwiped) return;
    const dx = e.clientX - trickStartX;
    const dy = e.clientY - trickStartY;
    if (Math.hypot(dx, dy) < 18) return;
    trickSwiped = true;
    /** @type {'barspin' | 'tailwhip' | 'superman' | 'tabletop'} */
    let trick = 'barspin';
    if (Math.abs(dx) > Math.abs(dy)) {
      trick = dx > 0 ? 'tailwhip' : 'tabletop';
    } else {
      trick = dy < 0 ? 'barspin' : 'superman';
    }
    bus.emit('input:trick', { trick });
  };

  const onTrickUp = (e) => {
    if (e.pointerId !== trickPointerId) return;
    e.preventDefault();
    trickPointerId = null;
    btnTrick.classList.remove('active');
    if (!trickSwiped) {
      bus.emit('input:trick', {});
    }
  };

  const onBikeDown = (e) => {
    e.preventDefault();
    onToggleBike?.();
  };

  const onSprayDown = (e) => {
    e.preventDefault();
    bus.emit('input:spray', {});
  };

  const onPhoneDown = (e) => {
    e.preventDefault();
    onTogglePhone?.();
  };

  const onMapDown = (e) => {
    e.preventDefault();
    onToggleMap?.();
  };

  const onBellDown = (e) => {
    e.preventDefault();
    bus.emit('input:bell', {});
  };

  btnInteract.addEventListener('pointerdown', pressInteract);
  btnInteract.addEventListener('pointerup', releaseInteract);
  btnInteract.addEventListener('pointercancel', releaseInteract);
  btnInteract.addEventListener('lostpointercapture', releaseInteract);

  btnJump.addEventListener('pointerdown', pressJump);
  btnJump.addEventListener('pointerup', releaseJump);
  btnJump.addEventListener('pointercancel', releaseJump);
  btnJump.addEventListener('lostpointercapture', releaseJump);

  btnDrift.addEventListener('pointerdown', pressDrift);
  btnDrift.addEventListener('pointerup', releaseDrift);
  btnDrift.addEventListener('pointercancel', releaseDrift);
  btnDrift.addEventListener('lostpointercapture', releaseDrift);

  btnTrick.addEventListener('pointerdown', onTrickDown);
  btnTrick.addEventListener('pointermove', onTrickMove);
  btnTrick.addEventListener('pointerup', onTrickUp);
  btnTrick.addEventListener('pointercancel', onTrickUp);
  btnTrick.addEventListener('lostpointercapture', onTrickUp);

  btnBike.addEventListener('pointerdown', onBikeDown);
  btnSpray.addEventListener('pointerdown', onSprayDown);
  btnPhone.addEventListener('pointerdown', onPhoneDown);
  btnMap.addEventListener('pointerdown', onMapDown);
  btnBell.addEventListener('pointerdown', onBellDown);

  const onWindowPointerDown = (e) => {
    if (e.pointerType !== 'touch') return;
    const wasShown = visible && !suppressedByGamepad;
    visible = true;
    suppressedByGamepad = false;
    if (!wasShown) {
      applyVisibility();
      bus.emit('input:device', { mode: 'touch', profile: 'touch' });
    }
  };

  const onWindowBlur = () => {
    resetJoystick();
    releaseInteract(null);
    releaseJump(null);
    releaseDrift(null);
    trickPointerId = null;
    btnTrick.classList.remove('active');
  };

  window.addEventListener('pointerdown', onWindowPointerDown, { passive: true });
  window.addEventListener('blur', onWindowBlur);

  // Pulse the interact button when a crime/casino interaction prompt is in range
  const offs = [
    bus.on('interact:prompt', (d) => {
      btnInteract.classList.toggle('has-prompt', Boolean(d?.targetId));
    }),
  ];

  applyVisibility();
  if (visible) {
    bus.emit('input:device', { mode: 'touch', profile: 'touch' });
  }

  return {
    setVisible(flag) {
      visible = Boolean(flag);
      applyVisibility();
    },
    setSuppressedByGamepad(flag) {
      suppressedByGamepad = Boolean(flag);
      applyVisibility();
    },
    dispose() {
      offs.forEach((off) => off());
      resetJoystick();
      releaseInteract(null);
      releaseJump(null);
      releaseDrift(null);
      joyZone.removeEventListener('pointerdown', onJoyDown);
      joyZone.removeEventListener('pointermove', onJoyMove);
      joyZone.removeEventListener('pointerup', onJoyUp);
      joyZone.removeEventListener('pointercancel', onJoyUp);
      joyZone.removeEventListener('lostpointercapture', onJoyUp);
      btnInteract.removeEventListener('pointerdown', pressInteract);
      btnInteract.removeEventListener('pointerup', releaseInteract);
      btnInteract.removeEventListener('pointercancel', releaseInteract);
      btnInteract.removeEventListener('lostpointercapture', releaseInteract);
      btnJump.removeEventListener('pointerdown', pressJump);
      btnJump.removeEventListener('pointerup', releaseJump);
      btnJump.removeEventListener('pointercancel', releaseJump);
      btnJump.removeEventListener('lostpointercapture', releaseJump);
      btnDrift.removeEventListener('pointerdown', pressDrift);
      btnDrift.removeEventListener('pointerup', releaseDrift);
      btnDrift.removeEventListener('pointercancel', releaseDrift);
      btnDrift.removeEventListener('lostpointercapture', releaseDrift);
      btnTrick.removeEventListener('pointerdown', onTrickDown);
      btnTrick.removeEventListener('pointermove', onTrickMove);
      btnTrick.removeEventListener('pointerup', onTrickUp);
      btnTrick.removeEventListener('pointercancel', onTrickUp);
      btnTrick.removeEventListener('lostpointercapture', onTrickUp);
      btnBike.removeEventListener('pointerdown', onBikeDown);
      btnSpray.removeEventListener('pointerdown', onSprayDown);
      btnPhone.removeEventListener('pointerdown', onPhoneDown);
      btnMap.removeEventListener('pointerdown', onMapDown);
      btnBell.removeEventListener('pointerdown', onBellDown);
      window.removeEventListener('pointerdown', onWindowPointerDown);
      window.removeEventListener('blur', onWindowBlur);
      if (typeof document !== 'undefined' && document.body) {
        document.body.classList.remove('has-touch-controls');
      }
      rootEl.remove();
    },
  };
}
