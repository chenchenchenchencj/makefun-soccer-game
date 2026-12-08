// Keyboard and mouse input handling mapped into logical 1280x720 field coordinates.
import { BALL_PHYSICS, FIELD, PITCH } from './config.js';

export const ACTION_CONFIRM = 1 << 0;
export const ACTION_PAUSE = 1 << 1;
export const ACTION_RESTART = 1 << 2;
export const ACTION_MUTE = 1 << 3;
export const ACTION_PASS = 1 << 4;
export const ACTION_CLICK = 1 << 5;

const GAME_CODES = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'Space',
  'KeyX',
  'KeyP',
  'KeyR',
  'KeyM',
  'Enter',
]);

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let charging = false;
  let chargeValue = 0;
  let queuedShotPower = 0;
  let canCharge = false;
  let moveTarget = null;
  let pendingClick = null;
  let firstInputCallback = null;

  function notifyInput() {
    if (firstInputCallback) {
      const cb = firstInputCallback;
      firstInputCallback = null;
      cb();
    }
  }

  function toLogicalCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return { x: PITCH.centerX, y: PITCH.centerY };
    const x = ((clientX - rect.left) / rect.width) * FIELD.width;
    const y = ((clientY - rect.top) / rect.height) * FIELD.height;
    return {
      x: clamp(x, PITCH.left, PITCH.right),
      y: clamp(y, PITCH.top, PITCH.bottom),
    };
  }

  function onKeyDown(event) {
    const { code } = event;
    if (GAME_CODES.has(code)) event.preventDefault();
    notifyInput();

    if (event.repeat) return;
    keys.add(code);

    if (
      code === 'KeyW' || code === 'KeyA' || code === 'KeyS' || code === 'KeyD'
      || code === 'ArrowUp' || code === 'ArrowDown' || code === 'ArrowLeft' || code === 'ArrowRight'
    ) {
      moveTarget = null;
    }

    if (code === 'Enter') {
      actions |= ACTION_CONFIRM;
    } else if (code === 'Space') {
      actions |= ACTION_CONFIRM;
      if (canCharge) {
        charging = true;
        chargeValue = 0.16;
      }
    } else if (code === 'KeyX') {
      actions |= ACTION_PASS;
    } else if (code === 'KeyP' || code === 'Escape') {
      actions |= ACTION_PAUSE;
    } else if (code === 'KeyR') {
      actions |= ACTION_RESTART;
    } else if (code === 'KeyM') {
      actions |= ACTION_MUTE;
    }
  }

  function onKeyUp(event) {
    const { code } = event;
    keys.delete(code);
    if (code === 'Space' && charging) {
      queuedShotPower = Math.max(0.22, chargeValue);
      charging = false;
      chargeValue = 0;
    }
  }

  function onPointerDown(event) {
    if (event.button !== 0) return;
    notifyInput();
    const pos = toLogicalCoords(event.clientX, event.clientY);
    pendingClick = pos;
    moveTarget = pos;
    actions |= ACTION_CLICK;
  }

  function onBlur() {
    keys.clear();
    charging = false;
    chargeValue = 0;
    moveTarget = null;
  }

  window.addEventListener('keydown', onKeyDown, { passive: false });
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointerdown', onPointerDown);

  function direction() {
    const left = keys.has('ArrowLeft') || keys.has('KeyA');
    const right = keys.has('ArrowRight') || keys.has('KeyD');
    const up = keys.has('ArrowUp') || keys.has('KeyW');
    const down = keys.has('ArrowDown') || keys.has('KeyS');
    let x = (right ? 1 : 0) - (left ? 1 : 0);
    let y = (down ? 1 : 0) - (up ? 1 : 0);
    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.SQRT2;
      x *= inv;
      y *= inv;
    }
    return { x, y };
  }

  function sprinting() {
    return keys.has('ShiftLeft') || keys.has('ShiftRight');
  }

  function update(dt, allowCharging) {
    canCharge = Boolean(allowCharging);
    if (!canCharge) {
      charging = false;
      chargeValue = 0;
      return;
    }
    if (charging) {
      chargeValue = Math.min(1, chargeValue + BALL_PHYSICS.chargeRate * dt);
    }
  }

  function charge() {
    return charging ? chargeValue : 0;
  }

  function isCharging() {
    return charging;
  }

  function takeShot() {
    const power = queuedShotPower;
    queuedShotPower = 0;
    return power;
  }

  function takeActions() {
    const out = actions;
    actions = 0;
    return out;
  }

  function clickTarget() {
    return moveTarget;
  }

  function takeClick() {
    const out = pendingClick;
    pendingClick = null;
    return out;
  }

  function clearClickTarget() {
    moveTarget = null;
  }

  function resetCharge() {
    charging = false;
    chargeValue = 0;
    queuedShotPower = 0;
  }

  function onFirstInput(callback) {
    firstInputCallback = callback;
  }

  return {
    direction,
    sprinting,
    update,
    charge,
    isCharging,
    takeShot,
    takeActions,
    clickTarget,
    takeClick,
    clearClickTarget,
    resetCharge,
    onFirstInput,
  };
}
