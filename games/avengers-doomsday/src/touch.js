import { STATES } from './constants.js';

const DIR_TO_KEY = {
  up: { code: 'ArrowUp', key: 'ArrowUp' },
  down: { code: 'ArrowDown', key: 'ArrowDown' },
  left: { code: 'ArrowLeft', key: 'ArrowLeft' },
  right: { code: 'ArrowRight', key: 'ArrowRight' },
};

const CANVAS_TAP_START_SCREENS = new Set([
  STATES.TITLE,
  STATES.CONTINUE,
  STATES.GAME_OVER,
  STATES.VICTORY,
]);

/**
 * Multi-touch arcade controller for Avengers: Doomsday.
 * Translates virtual 8-way D-pad and action button pointer events into
 * GameEngine key events while keeping reference counts so multi-finger
 * presses never drop or stick.
 */
export function initTouchControls(engine, canvas) {
  const container = document.getElementById('touch-controls');
  if (!container || !engine) return () => {};

  const dpad = document.getElementById('touch-dpad');
  const dirEls = {
    up: dpad?.querySelector('[data-dir="up"]') || null,
    down: dpad?.querySelector('[data-dir="down"]') || null,
    left: dpad?.querySelector('[data-dir="left"]') || null,
    right: dpad?.querySelector('[data-dir="right"]') || null,
  };

  // Reference counts per keyboard code so overlapping pointers stay accurate
  const codeCounts = new Map();
  // Active button pointers: pointerId -> { code, key, btn }
  const buttonPointers = new Map();
  // Active D-pad pointers: pointerId -> Set<'up'|'down'|'left'|'right'>
  const dpadPointers = new Map();

  const makeKeyEvent = (code, key) => ({
    code,
    key: key || code,
    repeat: false,
    preventDefault() {},
  });

  const pressCode = (code, key) => {
    const prev = codeCounts.get(code) || 0;
    codeCounts.set(code, prev + 1);
    if (prev === 0) {
      engine.handleKeyDown(makeKeyEvent(code, key));
    }
  };

  const releaseCode = (code, key) => {
    const prev = codeCounts.get(code) || 0;
    if (prev <= 1) {
      codeCounts.delete(code);
      if (prev === 1) {
        engine.handleKeyUp(makeKeyEvent(code, key));
      }
    } else {
      codeCounts.set(code, prev - 1);
    }
  };

  const syncDirVisuals = () => {
    for (const [dir, el] of Object.entries(dirEls)) {
      if (!el) continue;
      const active = (codeCounts.get(DIR_TO_KEY[dir].code) || 0) > 0;
      el.classList.toggle('pressed', active);
    }
  };

  const computeDpadDirs = (clientX, clientY) => {
    const dirs = new Set();
    if (!dpad) return dirs;

    const rect = dpad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const radius = Math.min(rect.width, rect.height) / 2;
    const deadzone = radius * 0.16;

    if (dist < deadzone) return dirs;

    // 8-way sector mapping: cardinal +/- 22.5 deg, diagonals in between
    const angle = Math.atan2(dy, dx); // -PI..PI, 0 = right
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const axisThreshold = Math.sin(Math.PI / 8); // ~0.3827

    if (cos > axisThreshold) dirs.add('right');
    if (cos < -axisThreshold) dirs.add('left');
    if (sin > axisThreshold) dirs.add('down');
    if (sin < -axisThreshold) dirs.add('up');

    return dirs;
  };

  const applyDpadPointer = (pointerId, nextDirs) => {
    const prevDirs = dpadPointers.get(pointerId) || new Set();

    for (const dir of prevDirs) {
      if (!nextDirs.has(dir)) {
        const mapping = DIR_TO_KEY[dir];
        releaseCode(mapping.code, mapping.key);
      }
    }
    for (const dir of nextDirs) {
      if (!prevDirs.has(dir)) {
        const mapping = DIR_TO_KEY[dir];
        pressCode(mapping.code, mapping.key);
      }
    }

    if (nextDirs.size > 0) {
      dpadPointers.set(pointerId, nextDirs);
    } else {
      dpadPointers.delete(pointerId);
    }
    syncDirVisuals();
  };

  const releaseAllVirtualInputs = () => {
    for (const [pointerId, info] of buttonPointers.entries()) {
      info.btn.classList.remove('pressed');
      releaseCode(info.code, info.key);
      buttonPointers.delete(pointerId);
    }
    for (const [pointerId, dirs] of dpadPointers.entries()) {
      for (const dir of dirs) {
        const mapping = DIR_TO_KEY[dir];
        releaseCode(mapping.code, mapping.key);
      }
      dpadPointers.delete(pointerId);
    }
    codeCounts.clear();
    syncDirVisuals();
    engine.clearInputs();
  };

  // Prevent browser context menu / text selection / pull-to-refresh on controller
  const onContextMenu = (e) => e.preventDefault();
  const onTouchBlock = (e) => {
    if (e.cancelable) e.preventDefault();
  };

  container.addEventListener('contextmenu', onContextMenu);
  container.addEventListener('touchstart', onTouchBlock, { passive: false });
  container.addEventListener('touchmove', onTouchBlock, { passive: false });

  // Bind 8-way D-pad pointer listeners
  const onDpadDown = (e) => {
    if (e.cancelable) e.preventDefault();
    engine.unlockAudio();
    try {
      dpad.setPointerCapture(e.pointerId);
    } catch (_) {
      // Ignore synthetic events without active pointer capture
    }
    const nextDirs = computeDpadDirs(e.clientX, e.clientY);
    applyDpadPointer(e.pointerId, nextDirs);
  };

  const onDpadMove = (e) => {
    if (!dpadPointers.has(e.pointerId) && e.buttons === 0) return;
    if (e.cancelable) e.preventDefault();
    const nextDirs = computeDpadDirs(e.clientX, e.clientY);
    applyDpadPointer(e.pointerId, nextDirs);
  };

  const onDpadUp = (e) => {
    if (dpadPointers.has(e.pointerId)) {
      applyDpadPointer(e.pointerId, new Set());
    }
  };

  if (dpad) {
    dpad.addEventListener('pointerdown', onDpadDown);
    dpad.addEventListener('pointermove', onDpadMove);
    dpad.addEventListener('pointerup', onDpadUp);
    dpad.addEventListener('pointercancel', onDpadUp);
    dpad.addEventListener('lostpointercapture', onDpadUp);
  }

  // Bind action & utility buttons
  const buttons = Array.from(container.querySelectorAll('[data-touch-code]'));
  const btnCleanups = [];

  for (const btn of buttons) {
    const code = btn.getAttribute('data-touch-code');
    const key = btn.getAttribute('data-touch-key') || code;
    if (!code) continue;

    const onBtnDown = (e) => {
      if (e.cancelable) e.preventDefault();
      engine.unlockAudio();
      if (buttonPointers.has(e.pointerId)) return;
      try {
        btn.setPointerCapture(e.pointerId);
      } catch (_) {
        // Ignore synthetic events without active pointer capture
      }
      buttonPointers.set(e.pointerId, { code, key, btn });
      btn.classList.add('pressed');
      pressCode(code, key);
    };

    const onBtnUp = (e) => {
      const info = buttonPointers.get(e.pointerId);
      if (!info) return;
      buttonPointers.delete(e.pointerId);
      // Only remove pressed styling if no other pointer is holding the same button
      let stillHeld = false;
      for (const other of buttonPointers.values()) {
        if (other.btn === info.btn) {
          stillHeld = true;
          break;
        }
      }
      if (!stillHeld) {
        info.btn.classList.remove('pressed');
      }
      releaseCode(info.code, info.key);
    };

    btn.addEventListener('pointerdown', onBtnDown);
    btn.addEventListener('pointerup', onBtnUp);
    btn.addEventListener('pointercancel', onBtnUp);
    btn.addEventListener('lostpointercapture', onBtnUp);

    btnCleanups.push(() => {
      btn.removeEventListener('pointerdown', onBtnDown);
      btn.removeEventListener('pointerup', onBtnUp);
      btn.removeEventListener('pointercancel', onBtnUp);
      btn.removeEventListener('lostpointercapture', onBtnUp);
    });
  }

  // Allow tapping the canvas on title / continue / game-over / victory to start
  let canvasTapTimer = null;
  const onCanvasPointerDown = () => {
    engine.unlockAudio();
    if (!CANVAS_TAP_START_SCREENS.has(engine.screen)) return;
    pressCode('Enter', 'Enter');
    if (canvasTapTimer) clearTimeout(canvasTapTimer);
    canvasTapTimer = setTimeout(() => {
      releaseCode('Enter', 'Enter');
      canvasTapTimer = null;
    }, 60);
  };

  if (canvas) {
    canvas.addEventListener('pointerdown', onCanvasPointerDown, { passive: true });
  }

  // Global safety resets so virtual buttons never get stuck on focus loss
  const onBlur = () => releaseAllVirtualInputs();
  const onVisibilityChange = () => {
    if (document.hidden) releaseAllVirtualInputs();
  };
  const onPageHide = () => releaseAllVirtualInputs();

  window.addEventListener('blur', onBlur);
  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('pagehide', onPageHide);

  return () => {
    releaseAllVirtualInputs();
    if (canvasTapTimer) clearTimeout(canvasTapTimer);
    container.removeEventListener('contextmenu', onContextMenu);
    container.removeEventListener('touchstart', onTouchBlock);
    container.removeEventListener('touchmove', onTouchBlock);
    if (dpad) {
      dpad.removeEventListener('pointerdown', onDpadDown);
      dpad.removeEventListener('pointermove', onDpadMove);
      dpad.removeEventListener('pointerup', onDpadUp);
      dpad.removeEventListener('pointercancel', onDpadUp);
      dpad.removeEventListener('lostpointercapture', onDpadUp);
    }
    for (const cleanup of btnCleanups) cleanup();
    if (canvas) {
      canvas.removeEventListener('pointerdown', onCanvasPointerDown);
    }
    window.removeEventListener('blur', onBlur);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    window.removeEventListener('pagehide', onPageHide);
  };
}
