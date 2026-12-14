/**
 * Console & Controller Support (Xbox, PlayStation DualSense/DualShock, Nintendo Switch Pro,
 * Steam Deck & Standard Gamepad API) for Aggie Simulator.
 *
 * Covers both full 3D open-world gameplay (analog move/steer, 3D camera orbit, RT bike throttle,
 * holdable A hop, holdable LT/B drift, holdable X interact, directional RB tricks, LB spray,
 * D-Pad utilities, dual-rumble haptics) and complete console UI spatial navigation
 * (Splash, Slots + Register Smash, AggiePhone tabs & lists, Full Map pan/zoom/warp, Modals).
 */
import { DavisBus } from '../../contracts/WORLD_CONTRACT.js';

const STICK_DEADZONE = 0.14;
const REPEAT_DELAY_S = 0.28;
const REPEAT_RATE_S = 0.12;

const GLYPH_PROFILES = Object.freeze({
  xbox: Object.freeze({
    label: 'Xbox',
    confirm: 'A',
    back: 'B',
    interact: 'X',
    bike: 'Y',
    lb: 'LB',
    rb: 'RB',
    lt: 'LT',
    rt: 'RT',
    map: 'View',
    menu: 'Menu',
  }),
  ps: Object.freeze({
    label: 'PlayStation',
    confirm: '✕',
    back: '○',
    interact: '□',
    bike: '△',
    lb: 'L1',
    rb: 'R1',
    lt: 'L2',
    rt: 'R2',
    map: 'Share',
    menu: 'Options',
  }),
  switch: Object.freeze({
    label: 'Switch',
    confirm: 'B',
    back: 'A',
    interact: 'Y',
    bike: 'X',
    lb: 'L',
    rb: 'R',
    lt: 'ZL',
    rt: 'ZR',
    map: '−',
    menu: '+',
  }),
});

/** @param {string} idStr @returns {'xbox' | 'ps' | 'switch'} */
function detectControllerProfile(idStr) {
  const s = String(idStr || '');
  if (/DualSense|DualShock|PlayStation|Sony|054c/i.test(s)) return 'ps';
  if (/Nintendo|Switch|Pro Controller|Joy-Con|057e/i.test(s)) return 'switch';
  return 'xbox';
}

/** @param {number} x @param {number} y @param {number} deadzone */
function shapeRadialStick(x, y, deadzone = STICK_DEADZONE) {
  const mag = Math.hypot(x, y);
  if (mag <= deadzone) return [0, 0];
  const scaled = Math.min(1, (mag - deadzone) / (1 - deadzone));
  const curved = scaled * scaled * 0.45 + scaled * 0.55;
  return [(x / mag) * curved, (y / mag) * curved];
}

/** @param {Gamepad} gp @param {number} idx */
function isBtnDown(gp, idx) {
  const b = gp.buttons[idx];
  return Boolean(b && (b.pressed || b.value > 0.45));
}

/** @param {Gamepad} gp @param {number} idx */
function btnAnalog(gp, idx) {
  const b = gp.buttons[idx];
  if (!b) return 0;
  return Number.isFinite(b.value) ? b.value : (b.pressed ? 1 : 0);
}

/** @param {HTMLElement | null} el */
function isElementVisible(el) {
  if (!el || !el.isConnected) return false;
  if (el.classList.contains('hidden')) return false;
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden') return false;
  return el.getClientRects().length > 0;
}

/** @param {HTMLElement | null} container */
function collectFocusable(container) {
  if (!container) return [];
  const nodes = container.querySelectorAll('button:not(:disabled), select:not(:disabled), [tabindex="0"]');
  /** @type {HTMLElement[]} */
  const out = [];
  for (let i = 0; i < nodes.length; i++) {
    const el = /** @type {HTMLElement} */ (nodes[i]);
    if (isElementVisible(el)) out.push(el);
  }
  return out;
}

/**
 * @param {{
 *   bus?: typeof DavisBus,
 *   world: any,
 *   phone: any,
 *   minimap: any,
 *   touch?: any,
 *   audio?: any,
 * }} opts
 */
export function createGamepadControls({
  bus = DavisBus,
  world,
  phone,
  minimap,
  touch = null,
  audio = null,
}) {
  const prevButtons = new Uint8Array(18);
  let activePadIndex = -1;
  /** @type {'xbox' | 'ps' | 'switch'} */
  let activeProfile = 'xbox';
  let drivingVirtual = false;
  let interactHeld = false;
  let jumpHeld = false;
  let shiftHeld = false;
  let wasUiMode = false;
  let navHoldDirX = 0;
  let navHoldDirY = 0;
  let navRepeatTimer = 0;
  let rumbleDisabled = false;

  /** @type {HTMLElement | null} */
  let focusedEl = null;

  function clearFocus() {
    if (focusedEl) {
      focusedEl.classList.remove('is-gamepad-focus');
      focusedEl = null;
    }
  }

  /** @param {HTMLElement | null} el */
  function setFocus(el) {
    if (focusedEl === el) return;
    if (focusedEl) focusedEl.classList.remove('is-gamepad-focus');
    focusedEl = el;
    if (focusedEl) {
      focusedEl.classList.add('is-gamepad-focus');
      try {
        focusedEl.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      } catch {
        // Ignore older browsers without scrollIntoView options
      }
    }
  }

  function releaseGameplayHolds() {
    if (interactHeld) {
      interactHeld = false;
      bus.emit('input:interact', { down: false });
    }
    if (jumpHeld) {
      jumpHeld = false;
      world.player?.setVirtualJump?.(false);
    }
    if (shiftHeld) {
      shiftHeld = false;
      world.player?.setVirtualShift?.(false);
    }
    if (drivingVirtual) {
      drivingVirtual = false;
      world.player?.setVirtualInput?.(0, 0);
      world.player?.setVirtualThrottle?.(0);
    }
  }

  /** @param {number} durationMs @param {number} weak @param {number} strong */
  function rumble(durationMs = 90, weak = 0.25, strong = 0.15) {
    if (rumbleDisabled || activePadIndex < 0) return;
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return;
    const pads = navigator.getGamepads();
    const gp = pads?.[activePadIndex];
    const actuator = gp ? /** @type {any} */ (gp).vibrationActuator : null;
    if (!actuator || typeof actuator.playEffect !== 'function') return;
    try {
      const p = actuator.playEffect('dual-rumble', {
        startDelay: 0,
        duration: durationMs,
        weakMagnitude: Math.max(0, Math.min(1, weak)),
        strongMagnitude: Math.max(0, Math.min(1, strong)),
      });
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          rumbleDisabled = true;
        });
      }
    } catch {
      rumbleDisabled = true;
    }
  }

  /** @param {Gamepad} gp */
  function activateGamepad(gp) {
    const profile = detectControllerProfile(gp.id);
    const changed = activePadIndex !== gp.index || activeProfile !== profile;
    activePadIndex = gp.index;
    activeProfile = profile;
    if (changed) {
      touch?.setSuppressedByGamepad?.(true);
      bus.emit('input:device', {
        mode: 'gamepad',
        profile,
        glyphs: GLYPH_PROFILES[profile],
      });
    }
  }

  function pickGamepad() {
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return null;
    const pads = navigator.getGamepads();
    if (!pads) return null;
    if (activePadIndex >= 0 && pads[activePadIndex]?.connected) {
      return pads[activePadIndex];
    }
    for (let i = 0; i < pads.length; i++) {
      const p = pads[i];
      if (p && p.connected && p.buttons.length >= 12) {
        return p;
      }
    }
    return null;
  }

  /** @param {HTMLElement[]} list @param {number} step */
  function stepListFocus(list, step) {
    if (list.length === 0) {
      clearFocus();
      return null;
    }
    let idx = focusedEl ? list.indexOf(focusedEl) : -1;
    if (idx < 0) {
      idx = step >= 0 ? 0 : list.length - 1;
    } else {
      idx = (idx + step + list.length) % list.length;
    }
    setFocus(list[idx]);
    return focusedEl;
  }

  /** @param {HTMLElement} el */
  function triggerClick(el) {
    try { audio?.unlock?.(); } catch { /* ignore */ }
    el.click();
  }

  /**
   * @param {Gamepad} gp
   * @param {number} idx
   */
  function justPressed(gp, idx) {
    return isBtnDown(gp, idx) && prevButtons[idx] === 0;
  }

  /** @param {Gamepad} gp @param {number} dt @param {number} lx @param {number} ly */
  function readMenuNavDirection(gp, dt, lx, ly) {
    let dx = 0;
    let dy = 0;
    if (isBtnDown(gp, 12) || ly < -0.55) dy = -1;
    else if (isBtnDown(gp, 13) || ly > 0.55) dy = 1;
    if (isBtnDown(gp, 14) || lx < -0.55) dx = -1;
    else if (isBtnDown(gp, 15) || lx > 0.55) dx = 1;

    if (dx === 0 && dy === 0) {
      navHoldDirX = 0;
      navHoldDirY = 0;
      navRepeatTimer = 0;
      return { dx: 0, dy: 0 };
    }
    if (dx !== navHoldDirX || dy !== navHoldDirY) {
      navHoldDirX = dx;
      navHoldDirY = dy;
      navRepeatTimer = REPEAT_DELAY_S;
      return { dx, dy };
    }
    navRepeatTimer -= dt;
    if (navRepeatTimer <= 0) {
      navRepeatTimer = REPEAT_RATE_S;
      return { dx, dy };
    }
    return { dx: 0, dy: 0 };
  }

  /**
   * Handle UI mode (Splash, Modals, Slots, Full Map, AggiePhone).
   * Returns true if a UI overlay consumed controller input this frame.
   * @param {Gamepad} gp
   * @param {number} dt
   * @param {number} lx
   * @param {number} ly
   * @param {number} rx
   * @param {number} ry
   */
  function handleUiMode(gp, dt, lx, ly, rx, ry) {
    // 1. Splash screen
    const splashEl = typeof document !== 'undefined' ? document.getElementById('hud-splash') : null;
    if (splashEl && !splashEl.classList.contains('is-hidden')) {
      const playBtn = /** @type {HTMLElement | null} */ (document.getElementById('hud-play-btn'));
      if (playBtn) setFocus(playBtn);
      if (justPressed(gp, 0) || justPressed(gp, 9)) {
        if (playBtn) triggerClick(playBtn);
      } else if (justPressed(gp, 3)) {
        const qBtn = /** @type {HTMLElement | null} */ (document.getElementById('hud-quality-btn'));
        if (qBtn) triggerClick(qBtn);
      }
      return true;
    }

    // 2. Top-most modal: Busted / House Ad / Sponsor
    const topBackdrop = typeof document !== 'undefined'
      ? /** @type {HTMLElement | null} */ (document.querySelector('[data-aggie-top-modal="open"].is-open'))
      : null;
    if (topBackdrop) {
      const nav = readMenuNavDirection(gp, dt, lx, ly);
      const list = collectFocusable(topBackdrop);
      if (!focusedEl || !topBackdrop.contains(focusedEl) || !isElementVisible(focusedEl)) {
        const preferred = /** @type {HTMLElement | null} */ (topBackdrop.querySelector('.as-btn-gold')) || list[0] || null;
        setFocus(preferred);
      }
      if (nav.dy !== 0 || nav.dx !== 0) {
        stepListFocus(list, nav.dy !== 0 ? nav.dy : nav.dx);
      }
      if (justPressed(gp, 0) && focusedEl) {
        triggerClick(focusedEl);
      } else if (justPressed(gp, 1)) {
        const backBtn = /** @type {HTMLElement | null} */ (
          topBackdrop.querySelector('[data-sp-close], [data-ha-cancel], [data-b-accept]')
        );
        if (backBtn) triggerClick(backBtn);
      }
      return true;
    }

    // 3. Slots machine modal
    const slotsBackdrop = typeof document !== 'undefined'
      ? /** @type {HTMLElement | null} */ (document.querySelector('.as-slots-backdrop.is-open'))
      : null;
    if (slotsBackdrop) {
      const bonusOverlay = /** @type {HTMLElement | null} */ (slotsBackdrop.querySelector('.as-bonus-overlay.is-active'));
      if (bonusOverlay) {
        const smashBtn = /** @type {HTMLElement | null} */ (bonusOverlay.querySelector('.as-smash-btn:not(:disabled)'));
        const summaryBtn = /** @type {HTMLElement | null} */ (bonusOverlay.querySelector('.as-bonus-summary button:not(:disabled)'));
        const target = smashBtn || summaryBtn;
        setFocus(target);
        if ((justPressed(gp, 0) || justPressed(gp, 2)) && target) {
          triggerClick(target);
          rumble(55, 0.35, 0.25);
        }
        return true;
      }

      if (justPressed(gp, 4) || justPressed(gp, 5)) {
        const tabs = [...slotsBackdrop.querySelectorAll('[data-sl-cab]')];
        const activeIdx = tabs.findIndex((t) => t.classList.contains('is-active'));
        if (tabs.length > 1) {
          const step = justPressed(gp, 5) ? 1 : -1;
          const nextTab = /** @type {HTMLElement} */ (tabs[(activeIdx + step + tabs.length) % tabs.length]);
          triggerClick(nextTab);
        }
      }

      const nav = readMenuNavDirection(gp, dt, lx, ly);
      if (nav.dx !== 0) {
        const betBtn = /** @type {HTMLElement | null} */ (
          slotsBackdrop.querySelector(nav.dx < 0 ? '[data-sl-bet="dec"]' : '[data-sl-bet="inc"]')
        );
        if (betBtn) triggerClick(betBtn);
      }
      const list = collectFocusable(slotsBackdrop).filter(
        (el) => !el.hasAttribute('data-sl-close') && !el.hasAttribute('data-sl-cab'),
      );
      if (!focusedEl || !slotsBackdrop.contains(focusedEl) || !isElementVisible(focusedEl)) {
        const spinBtn = /** @type {HTMLElement | null} */ (slotsBackdrop.querySelector('[data-sl-spin]'));
        setFocus(spinBtn && isElementVisible(spinBtn) ? spinBtn : (list[0] || null));
      }
      if (nav.dy !== 0) {
        stepListFocus(list, nav.dy);
      }

      if (justPressed(gp, 0)) {
        const spinBtn = /** @type {HTMLElement | null} */ (slotsBackdrop.querySelector('[data-sl-spin]'));
        const target = focusedEl && isElementVisible(focusedEl) ? focusedEl : spinBtn;
        if (target) triggerClick(target);
      } else if (justPressed(gp, 2)) {
        const freeBtn = /** @type {HTMLElement | null} */ (slotsBackdrop.querySelector('[data-sl-freespin]:not(:disabled)'));
        if (freeBtn) triggerClick(freeBtn);
      } else if (justPressed(gp, 1)) {
        const closeBtn = /** @type {HTMLElement | null} */ (slotsBackdrop.querySelector('[data-sl-close]'));
        if (closeBtn) triggerClick(closeBtn);
      }
      return true;
    }

    // 4. Admin CmdBar
    const cmdBar = typeof document !== 'undefined' ? document.getElementById('hud-cmdbar') : null;
    if (cmdBar && !cmdBar.classList.contains('hidden')) {
      const nav = readMenuNavDirection(gp, dt, lx, ly);
      const list = collectFocusable(cmdBar);
      if (!focusedEl || !cmdBar.contains(focusedEl) || !isElementVisible(focusedEl)) {
        setFocus(list[0] || null);
      }
      if (nav.dy !== 0 || nav.dx !== 0) {
        stepListFocus(list, nav.dy !== 0 ? nav.dy : nav.dx);
      }
      if (justPressed(gp, 0) && focusedEl) {
        triggerClick(focusedEl);
      } else if (justPressed(gp, 1)) {
        const closeBtn = /** @type {HTMLElement | null} */ (document.getElementById('hud-cmdbar-close'));
        if (closeBtn) triggerClick(closeBtn);
      }
      return true;
    }

    // 5. Full Map modal
    if (minimap?.isFullMapOpen?.()) {
      clearFocus();
      if (Math.abs(lx) > 0.01 || Math.abs(ly) > 0.01) {
        minimap.panBy(lx * 540 * dt, ly * 540 * dt);
      } else if (isBtnDown(gp, 12) || isBtnDown(gp, 13) || isBtnDown(gp, 14) || isBtnDown(gp, 15)) {
        const dpx = (isBtnDown(gp, 15) ? 1 : 0) - (isBtnDown(gp, 14) ? 1 : 0);
        const dpy = (isBtnDown(gp, 13) ? 1 : 0) - (isBtnDown(gp, 12) ? 1 : 0);
        minimap.panBy(dpx * 440 * dt, dpy * 440 * dt);
      }

      const rt = btnAnalog(gp, 7);
      const lt = btnAnalog(gp, 6);
      const zoomInput = (rt - lt) - (Math.abs(ry) > 0.12 ? ry : 0);
      if (Math.abs(zoomInput) > 0.08) {
        minimap.zoomBy(Math.exp(zoomInput * 1.45 * dt));
      }

      if (justPressed(gp, 0)) {
        minimap.activateAtCenter({ pinOnly: false });
      } else if (justPressed(gp, 2)) {
        minimap.activateAtCenter({ pinOnly: true });
      } else if (justPressed(gp, 3)) {
        minimap.centerOnPlayer();
      } else if (justPressed(gp, 4)) {
        minimap.clearPin();
      } else if (justPressed(gp, 1) || justPressed(gp, 8) || justPressed(gp, 9)) {
        minimap.setFullMapOpen(false);
      }
      void rx;
      return true;
    }

    // 6. AggiePhone Drawer
    if (phone?.isOpen?.()) {
      const phoneEl = typeof document !== 'undefined'
        ? /** @type {HTMLElement | null} */ (document.querySelector('.aggie-phone'))
        : null;
      if (phoneEl) {
        if (justPressed(gp, 4) || justPressed(gp, 5)) {
          const tabs = [...phoneEl.querySelectorAll('.ap-tab')];
          const activeIdx = tabs.findIndex((t) => t.classList.contains('is-active'));
          if (tabs.length > 0) {
            const step = justPressed(gp, 5) ? 1 : -1;
            const nextTab = /** @type {HTMLElement} */ (tabs[(activeIdx + step + tabs.length) % tabs.length]);
            triggerClick(nextTab);
            clearFocus();
          }
        }
        const bodyEl = /** @type {HTMLElement | null} */ (phoneEl.querySelector('.ap-body'));
        const list = collectFocusable(bodyEl);
        if (!focusedEl || !phoneEl.contains(focusedEl) || !isElementVisible(focusedEl)) {
          setFocus(list[0] || null);
        }
        const nav = readMenuNavDirection(gp, dt, lx, ly);
        if (nav.dy !== 0 || nav.dx !== 0) {
          stepListFocus(list, nav.dy !== 0 ? nav.dy : nav.dx);
        }
        if (justPressed(gp, 0) && focusedEl) {
          triggerClick(focusedEl);
        } else if (justPressed(gp, 1) || justPressed(gp, 9)) {
          phone.close();
          clearFocus();
        }
        return true;
      }
    }

    return false;
  }

  /** @param {number} dt */
  function update(dt) {
    const gp = pickGamepad();
    if (!gp) {
      if (activePadIndex !== -1) {
        activePadIndex = -1;
        releaseGameplayHolds();
        clearFocus();
        touch?.setSuppressedByGamepad?.(false);
      }
      return;
    }

    activateGamepad(gp);

    const safeDt = Math.max(0.001, Math.min(0.05, Number.isFinite(dt) ? dt : 0.016));
    const [lx, ly] = shapeRadialStick(gp.axes[0] || 0, gp.axes[1] || 0);
    const [rx, ry] = shapeRadialStick(gp.axes[2] || 0, gp.axes[3] || 0);

    const uiActive = handleUiMode(gp, safeDt, lx, ly, rx, ry);
    if (uiActive) {
      if (!wasUiMode) {
        releaseGameplayHolds();
      }
      wasUiMode = true;
    } else {
      if (wasUiMode) {
        clearFocus();
        wasUiMode = false;
      }

      // 3D Camera Orbit via Right Stick
      if (rx !== 0 || ry !== 0) {
        world.engine?.rotateCamera?.(rx * 2.85 * safeDt, ry * 2.05 * safeDt);
      }

      // Left Stick movement & RT pedal assist
      const rt = btnAnalog(gp, 7);
      const anyStickOrTrigger = lx !== 0 || ly !== 0 || rt > 0.05;
      if (anyStickOrTrigger || drivingVirtual) {
        world.player?.setVirtualInput?.(lx, ly);
        world.player?.setVirtualThrottle?.(rt);
        drivingVirtual = anyStickOrTrigger;
      }

      // A / Cross (holdable Jump / Bunny-Hop / Ramp Lip-Pop)
      const nextJump = isBtnDown(gp, 0);
      if (nextJump !== jumpHeld) {
        jumpHeld = nextJump;
        world.player?.setVirtualJump?.(jumpHeld);
      }

      // LT / L2 or B / Circle (holdable Drift / Sprint)
      const nextShift = btnAnalog(gp, 6) > 0.22 || isBtnDown(gp, 1);
      if (nextShift !== shiftHeld) {
        shiftHeld = nextShift;
        world.player?.setVirtualShift?.(shiftHeld);
      }

      // X / Square (holdable Interact / Hold-E)
      const nextInteract = isBtnDown(gp, 2);
      if (nextInteract !== interactHeld) {
        interactHeld = nextInteract;
        bus.emit('input:interact', { down: interactHeld });
      }

      // Y / Triangle (Toggle Bike)
      if (justPressed(gp, 3)) {
        world.player?.toggleBike?.();
        audio?.play?.('bikeBell');
      }

      // LB / L1 (Ghost Pepper Spray)
      if (justPressed(gp, 4)) {
        bus.emit('input:spray', {});
      }

      // RB / R1 (Directional/Cycling Freestyle Trick or Grind Switch)
      if (justPressed(gp, 5)) {
        if (Math.abs(lx) > 0.45 || Math.abs(ly) > 0.45) {
          /** @type {'barspin' | 'tailwhip' | 'superman' | 'tabletop'} */
          let trick = 'barspin';
          if (Math.abs(lx) > Math.abs(ly)) {
            trick = lx > 0 ? 'tailwhip' : 'tabletop';
          } else {
            trick = ly < 0 ? 'barspin' : 'superman';
          }
          bus.emit('input:trick', { trick });
        } else {
          bus.emit('input:trick', {});
        }
      }

      // L3 (Headlights), R3 (Bell)
      if (justPressed(gp, 10)) {
        world.player?.toggleLights?.();
      }
      if (justPressed(gp, 11)) {
        world.player?.ringBell?.();
        audio?.play?.('bikeBell');
      }

      // D-Pad: Up = Phone, Right = Radio, Down = Moo, Left = Camera Zoom
      if (justPressed(gp, 12)) {
        phone?.toggle?.();
      } else if (justPressed(gp, 15)) {
        bus.emit('radio:toggle', {});
      } else if (justPressed(gp, 13)) {
        bus.emit('emote:send', { emoji: '🐄' });
      } else if (justPressed(gp, 14)) {
        world.engine?.cycleCameraZoom?.();
      }

      // View/Share = Map, Menu/Options = Phone
      if (justPressed(gp, 8)) {
        minimap?.toggleFullMap?.();
      } else if (justPressed(gp, 9)) {
        phone?.toggle?.();
      }
    }

    const maxIdx = Math.min(prevButtons.length, gp.buttons.length);
    for (let i = 0; i < maxIdx; i++) {
      prevButtons[i] = isBtnDown(gp, i) ? 1 : 0;
    }
  }

  function onGamepadConnected(e) {
    const gp = e?.gamepad;
    if (!gp) return;
    activateGamepad(gp);
    bus.emit('toast', {
      text: `🎮 ${GLYPH_PROFILES[activeProfile].label} Controller connected!`,
      tone: 'good',
    });
  }

  function onGamepadDisconnected(e) {
    if (e?.gamepad?.index !== activePadIndex) return;
    activePadIndex = -1;
    releaseGameplayHolds();
    clearFocus();
    touch?.setSuppressedByGamepad?.(false);
    bus.emit('toast', { text: '🎮 Controller disconnected', tone: 'info' });
  }

  const offs = [
    bus.on('stunt:trick', () => rumble(55, 0.22, 0.08)),
    bus.on('stunt:bank', (d) => {
      if (d?.bailed) rumble(210, 0.45, 0.65);
      else rumble(95, 0.3, 0.2);
    }),
    bus.on('toy:boost', () => rumble(130, 0.4, 0.35)),
    bus.on('cow:tipped', () => rumble(110, 0.3, 0.4)),
    bus.on('player:knockback', () => rumble(260, 0.5, 0.75)),
    bus.on('heist:busted', () => rumble(320, 0.6, 0.8)),
    bus.on('jackpot:won', () => rumble(400, 0.75, 0.85)),
  ];

  if (typeof window !== 'undefined') {
    window.addEventListener('gamepadconnected', onGamepadConnected);
    window.addEventListener('gamepaddisconnected', onGamepadDisconnected);
  }

  return {
    update,
    getProfile: () => activeProfile,
    isConnected: () => activePadIndex >= 0,
    dispose() {
      offs.forEach((off) => off());
      if (typeof window !== 'undefined') {
        window.removeEventListener('gamepadconnected', onGamepadConnected);
        window.removeEventListener('gamepaddisconnected', onGamepadDisconnected);
      }
      releaseGameplayHolds();
      clearFocus();
    },
  };
}
