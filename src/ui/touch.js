/**
 * Mobile Touch Controls for Aggie Simulator.
 * Auto-detects touch devices and mounts a translucent glass left-thumb virtual joystick
 * plus right-thumb action buttons (holdable E, B bike, Q spray, N AggiePhone, M map).
 */
import { DavisBus } from '../../contracts/WORLD_CONTRACT.js';

function detectTouchDevice() {
  if (typeof window === 'undefined') return false;
  return ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
}

/**
 * @param {{ bus?: typeof DavisBus, onMove?: ((dx: number, dz: number) => void) | null, onToggleBike?: (() => void) | null, onTogglePhone?: (() => void) | null, onToggleMap?: (() => void) | null }} [opts]
 */
export function createTouchControls({
  bus = DavisBus,
  onMove = null,
  onToggleBike = null,
  onTogglePhone = null,
  onToggleMap = null,
} = {}) {
  const mount = document.getElementById('ui-root') || document.body;
  let visible = detectTouchDevice();
  let joystickPointerId = null;
  let interactPointerId = null;
  let interactDown = false;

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
      <button type="button" class="touch-btn touch-btn--phone" id="touch-btn-phone" aria-label="AggiePhone">
        N<span>Phone</span>
      </button>
      <button type="button" class="touch-btn touch-btn--bike" id="touch-btn-bike" aria-label="Toggle Bike">
        B<span>Bike</span>
      </button>
      <button type="button" class="touch-btn touch-btn--spray" id="touch-btn-spray" aria-label="Ghost Pepper Spray">
        Q<span>Spray</span>
      </button>
      <button type="button" class="touch-btn touch-btn--interact" id="touch-btn-interact" aria-label="Interact">
        E<span>Hold</span>
      </button>
    </div>
  `;

  mount.appendChild(rootEl);

  const joyZone = /** @type {HTMLElement} */ (rootEl.querySelector('#touch-joystick-zone'));
  const joyBase = /** @type {HTMLElement} */ (rootEl.querySelector('#touch-joystick-base'));
  const joyKnob = /** @type {HTMLElement} */ (rootEl.querySelector('#touch-joystick-knob'));
  const btnInteract = /** @type {HTMLElement} */ (rootEl.querySelector('#touch-btn-interact'));
  const btnBike = /** @type {HTMLElement} */ (rootEl.querySelector('#touch-btn-bike'));
  const btnSpray = /** @type {HTMLElement} */ (rootEl.querySelector('#touch-btn-spray'));
  const btnPhone = /** @type {HTMLElement} */ (rootEl.querySelector('#touch-btn-phone'));

  // Compact top row above Phone/Bike buttons: Map + Bell (startles turkeys & makes cows moo!)
  /** @type {HTMLButtonElement | null} */
  let btnMap = null;
  const btnBell = document.createElement('button');
  btnBell.type = 'button';
  btnBell.id = 'touch-btn-bell';
  btnBell.className = 'touch-btn';
  btnBell.style.width = '100%';
  btnBell.style.height = '34px';
  btnBell.style.borderRadius = '999px';
  btnBell.style.flexDirection = 'row';
  btnBell.style.gap = '4px';
  btnBell.style.fontSize = '11px';
  btnBell.setAttribute('aria-label', 'Ring Bike Bell');
  btnBell.innerHTML = '🔔 <span>Bell</span>';

  const actionsEl = /** @type {HTMLElement} */ (rootEl.querySelector('#touch-actions'));
  if (typeof onToggleMap === 'function') {
    btnMap = document.createElement('button');
    btnMap.type = 'button';
    btnMap.id = 'touch-btn-map';
    btnMap.className = 'touch-btn';
    btnMap.style.width = '100%';
    btnMap.style.height = '34px';
    btnMap.style.borderRadius = '999px';
    btnMap.style.flexDirection = 'row';
    btnMap.style.gap = '4px';
    btnMap.style.fontSize = '11px';
    btnMap.setAttribute('aria-label', 'Toggle Map');
    btnMap.innerHTML = 'M <span>Map</span>';
    actionsEl.prepend(btnBell);
    actionsEl.prepend(btnMap);
  } else {
    btnBell.style.gridColumn = '1 / span 2';
    actionsEl.prepend(btnBell);
  }

  function applyVisibility() {
    rootEl.classList.toggle('hidden', !visible);
    if (typeof document !== 'undefined' && document.body) {
      document.body.classList.toggle('has-touch-controls', visible);
    }
    if (!visible) {
      resetJoystick();
      releaseInteract();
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

  function releaseInteract(e) {
    if (e && interactPointerId !== null && e.pointerId !== interactPointerId) return;
    if (!interactDown) return;
    interactPointerId = null;
    interactDown = false;
    btnInteract.classList.remove('active');
    bus.emit('input:interact', { down: false });
  }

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

  btnBike.addEventListener('pointerdown', onBikeDown);
  btnSpray.addEventListener('pointerdown', onSprayDown);
  btnPhone.addEventListener('pointerdown', onPhoneDown);
  btnMap?.addEventListener('pointerdown', onMapDown);
  btnBell.addEventListener('pointerdown', onBellDown);

  const onWindowBlur = () => {
    resetJoystick();
    releaseInteract();
  };
  window.addEventListener('blur', onWindowBlur);

  // Pulse the interact button when a crime/casino interaction prompt is in range
  const offs = [
    bus.on('interact:prompt', (d) => {
      btnInteract.classList.toggle('has-prompt', Boolean(d?.targetId));
    }),
  ];

  applyVisibility();

  return {
    setVisible(flag) {
      visible = Boolean(flag);
      applyVisibility();
    },
    dispose() {
      offs.forEach((off) => off());
      resetJoystick();
      releaseInteract();
      joyZone.removeEventListener('pointerdown', onJoyDown);
      joyZone.removeEventListener('pointermove', onJoyMove);
      joyZone.removeEventListener('pointerup', onJoyUp);
      joyZone.removeEventListener('pointercancel', onJoyUp);
      joyZone.removeEventListener('lostpointercapture', onJoyUp);
      btnInteract.removeEventListener('pointerdown', pressInteract);
      btnInteract.removeEventListener('pointerup', releaseInteract);
      btnInteract.removeEventListener('pointercancel', releaseInteract);
      btnInteract.removeEventListener('lostpointercapture', releaseInteract);
      btnBike.removeEventListener('pointerdown', onBikeDown);
      btnSpray.removeEventListener('pointerdown', onSprayDown);
      btnPhone.removeEventListener('pointerdown', onPhoneDown);
      btnMap?.removeEventListener('pointerdown', onMapDown);
      btnBell.removeEventListener('pointerdown', onBellDown);
      window.removeEventListener('blur', onWindowBlur);
      if (typeof document !== 'undefined' && document.body) {
        document.body.classList.remove('has-touch-controls');
      }
      rootEl.remove();
    },
  };
}
