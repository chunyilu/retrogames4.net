import { STATES } from './constants.js';

const DIR_TO_KEY = {
  up: { code: 'ArrowUp', key: 'ArrowUp' },
  down: { code: 'ArrowDown', key: 'ArrowDown' },
  left: { code: 'ArrowLeft', key: 'ArrowLeft' },
  right: { code: 'ArrowRight', key: 'ArrowRight' },
};

const CANVAS_TAP_SCREENS = new Set([
  STATES.TITLE,
  STATES.MAP,
  STATES.STAGE_CLEAR,
  STATES.CONTINUE,
  STATES.GAME_OVER,
  STATES.VICTORY,
]);

const CONTEXT_CTA_LABELS = {
  [STATES.TITLE]: 'TAP TO START',
  [STATES.MAP]: 'DEPLOY \u25B6',
  [STATES.STAGE_CLEAR]: 'PROCEED \u25B6',
  [STATES.CONTINUE]: 'CONTINUE NOW',
  [STATES.GAME_OVER]: 'RETURN TO TITLE',
  [STATES.VICTORY]: 'PLAY AGAIN',
};

const STORAGE_KEYS = {
  size: 'doomsday_touch_size',
  opacity: 'doomsday_touch_opacity',
  haptics: 'doomsday_touch_haptics',
};

const CHARGE_RING_CIRCUMFERENCE = 2 * Math.PI * 35; // ~219.91

/**
 * Adaptive Multi-Input Controller (Touch + Physical Gamepad + Keyboard)
 * Implements single-build adaptive UX:
 * - Dynamic input-scheme detection & seamless switching (auto-hides touch overlay on Gamepad/Keyboard)
 * - Floating dynamic left virtual thumbstick with outer-rim Dash
 * - Contextual screen-aware controls & live visual/haptic feedback loops
 * - Collapsible mobile display/accessibility drawer & fullscreen landscape lock
 */
export function initTouchControls(engine, canvas) {
  if (!engine) return { sync() {}, destroy() {} };

  const root = document.documentElement;
  const touchOverlay = document.getElementById('touch-controls');
  const stickZone = document.getElementById('touch-stick-zone');
  const stickBase = document.getElementById('touch-dpad');
  const stickKnob = document.getElementById('stick-knob');
  const atkBtn = document.getElementById('touch-btn-atk');
  const chargeRing = document.getElementById('atk-charge-ring');
  const magicBtn = document.getElementById('touch-btn-magic');
  const orbBadge = document.getElementById('touch-orb-badge');
  const startPillBtn = touchOverlay?.querySelector('.touch-start-bar .ctx-pill-btn') || null;

  const dirEls = {
    up: stickBase?.querySelector('[data-dir="up"]') || null,
    down: stickBase?.querySelector('[data-dir="down"]') || null,
    left: stickBase?.querySelector('[data-dir="left"]') || null,
    right: stickBase?.querySelector('[data-dir="right"]') || null,
  };

  // --- Preferences & Haptics ---
  let hapticsEnabled = true;
  try {
    const savedSize = localStorage.getItem(STORAGE_KEYS.size);
    if (savedSize === 'sm' || savedSize === 'md' || savedSize === 'lg') {
      root.dataset.touchSize = savedSize;
    }
    const savedOpacity = localStorage.getItem(STORAGE_KEYS.opacity);
    if (savedOpacity === 'ghost' || savedOpacity === 'mid' || savedOpacity === 'solid') {
      root.dataset.touchOpacity = savedOpacity;
    }
    const savedHaptics = localStorage.getItem(STORAGE_KEYS.haptics);
    if (savedHaptics === 'off') hapticsEnabled = false;
  } catch (_) {}

  const triggerHaptic = (ms = 12) => {
    if (!hapticsEnabled) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(ms);
      } catch (_) {}
    }
  };

  // --- Dynamic Input Mode Manager ('touch' | 'gamepad' | 'keyboard') ---
  const isTouchViewport = () =>
    window.matchMedia('(hover: none) and (pointer: coarse)').matches ||
    window.innerWidth <= 900;

  let currentInputMode = isTouchViewport() ? 'touch' : 'keyboard';

  const setInputMode = (mode) => {
    if (mode !== 'touch' && mode !== 'gamepad' && mode !== 'keyboard') return;
    currentInputMode = mode;
    root.dataset.inputMode = mode;
    engine.inputMode = mode;

    const label = mode.toUpperCase();
    document.querySelectorAll('.input-badge-text').forEach((el) => {
      el.textContent = label;
    });
  };
  setInputMode(currentInputMode);

  // --- Reference-Counted Virtual Key Dispatch ---
  const codeCounts = new Map();
  const buttonPointers = new Map(); // pointerId -> { code, key, btn }
  let activeStickPointer = null; // { pointerId, originX, originY, dirs: Set, dashing: boolean }
  const gamepadHeld = new Set();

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

  // --- Floating Dynamic Virtual Thumbstick ---
  const resetStickVisuals = () => {
    if (stickBase) {
      stickBase.classList.remove('active', 'dashing');
      stickBase.style.left = '';
      stickBase.style.top = '';
      stickBase.style.bottom = '';
    }
    if (stickKnob) {
      stickKnob.style.transform = 'translate3d(0, 0, 0)';
    }
  };

  const updateStickState = (clientX, clientY) => {
    if (!activeStickPointer || !stickBase) return;

    const baseRect = stickBase.getBoundingClientRect();
    const maxRadius = Math.max(32, baseRect.width * 0.42);
    const dx = clientX - activeStickPointer.originX;
    const dy = clientY - activeStickPointer.originY;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(dist, maxRadius);
    const ratio = dist / maxRadius;

    // Move knob smoothly within circular travel radius
    if (stickKnob) {
      const nx = dist > 0 ? (dx / dist) * clampedDist : 0;
      const ny = dist > 0 ? (dy / dist) * clampedDist : 0;
      stickKnob.style.transform = `translate3d(${nx.toFixed(1)}px, ${ny.toFixed(1)}px, 0)`;
    }

    const nextDirs = new Set();
    const deadzone = maxRadius * 0.18;
    if (dist >= deadzone) {
      const angle = Math.atan2(dy, dx);
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const axisThreshold = Math.sin(Math.PI / 8); // ~0.3827 (8-way)
      if (cos > axisThreshold) nextDirs.add('right');
      if (cos < -axisThreshold) nextDirs.add('left');
      if (sin > axisThreshold) nextDirs.add('down');
      if (sin < -axisThreshold) nextDirs.add('up');
    }

    // Apply direction diffs
    for (const dir of activeStickPointer.dirs) {
      if (!nextDirs.has(dir)) {
        const m = DIR_TO_KEY[dir];
        releaseCode(m.code, m.key);
      }
    }
    for (const dir of nextDirs) {
      if (!activeStickPointer.dirs.has(dir)) {
        const m = DIR_TO_KEY[dir];
        pressCode(m.code, m.key);
      }
    }
    activeStickPointer.dirs = nextDirs;

    // Outer-rim auto-sprint / Dash when dragging near outer rim horizontally
    const wantsDash =
      ratio >= 0.88 && (nextDirs.has('left') || nextDirs.has('right'));
    if (wantsDash && !activeStickPointer.dashing) {
      activeStickPointer.dashing = true;
      stickBase.classList.add('dashing');
      pressCode('ShiftLeft', 'Shift');
      triggerHaptic(14);
    } else if (!wantsDash && activeStickPointer.dashing) {
      activeStickPointer.dashing = false;
      stickBase.classList.remove('dashing');
      releaseCode('ShiftLeft', 'Shift');
    }

    syncDirVisuals();
  };

  const releaseStick = () => {
    if (!activeStickPointer) return;
    for (const dir of activeStickPointer.dirs) {
      const m = DIR_TO_KEY[dir];
      releaseCode(m.code, m.key);
    }
    if (activeStickPointer.dashing) {
      releaseCode('ShiftLeft', 'Shift');
    }
    activeStickPointer = null;
    resetStickVisuals();
    syncDirVisuals();
  };

  const onStickDown = (e) => {
    if (e.cancelable) e.preventDefault();
    engine.unlockAudio();
    if (e.pointerType !== 'mouse' || isTouchViewport()) {
      setInputMode('touch');
    }
    if (activeStickPointer) return;

    try {
      stickZone.setPointerCapture(e.pointerId);
    } catch (_) {}

    // Floating recentering: anchor base right where thumb lands (clamped safely inside zone)
    let originX = e.clientX;
    let originY = e.clientY;
    if (stickZone && stickBase) {
      const zoneRect = stickZone.getBoundingClientRect();
      const baseSize = stickBase.offsetWidth || 118;
      const half = baseSize / 2;
      const relX = Math.max(half + 6, Math.min(zoneRect.width - half - 6, e.clientX - zoneRect.left));
      const relY = Math.max(half + 6, Math.min(zoneRect.height - half - 6, e.clientY - zoneRect.top));

      stickBase.style.left = `${(relX - half).toFixed(1)}px`;
      stickBase.style.top = `${(relY - half).toFixed(1)}px`;
      stickBase.style.bottom = 'auto';
      stickBase.classList.add('active');

      originX = zoneRect.left + relX;
      originY = zoneRect.top + relY;
    }

    activeStickPointer = {
      pointerId: e.pointerId,
      originX,
      originY,
      dirs: new Set(),
      dashing: false,
    };

    updateStickState(e.clientX, e.clientY);
  };

  const onStickMove = (e) => {
    if (!activeStickPointer || e.pointerId !== activeStickPointer.pointerId) return;
    if (e.cancelable) e.preventDefault();
    updateStickState(e.clientX, e.clientY);
  };

  const onStickUp = (e) => {
    if (!activeStickPointer || e.pointerId !== activeStickPointer.pointerId) return;
    releaseStick();
  };

  if (stickZone) {
    stickZone.addEventListener('pointerdown', onStickDown);
    stickZone.addEventListener('pointermove', onStickMove);
    stickZone.addEventListener('pointerup', onStickUp);
    stickZone.addEventListener('pointercancel', onStickUp);
    stickZone.addEventListener('lostpointercapture', onStickUp);
  }

  // --- Bind All Touch Action, Contextual & Pause Buttons ---
  const allTouchButtons = Array.from(document.querySelectorAll('[data-touch-code]'));
  const btnCleanups = [];

  for (const btn of allTouchButtons) {
    const code = btn.getAttribute('data-touch-code');
    const key = btn.getAttribute('data-touch-key') || code;
    if (!code) continue;

    const onBtnDown = (e) => {
      if (e.cancelable) e.preventDefault();
      engine.unlockAudio();
      if (e.pointerType !== 'mouse' || isTouchViewport()) {
        setInputMode('touch');
      }
      if (buttonPointers.has(e.pointerId)) return;
      try {
        btn.setPointerCapture(e.pointerId);
      } catch (_) {}

      buttonPointers.set(e.pointerId, { code, key, btn });
      btn.classList.add('pressed');
      pressCode(code, key);
      triggerHaptic(code === 'KeyC' ? 24 : 11);
    };

    const onBtnUp = (e) => {
      const info = buttonPointers.get(e.pointerId);
      if (!info) return;
      buttonPointers.delete(e.pointerId);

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

  // Prevent accidental scroll/context menu on touch overlay
  const onContextMenu = (e) => e.preventDefault();
  const onTouchBlock = (e) => {
    if (e.cancelable) e.preventDefault();
  };
  if (touchOverlay) {
    touchOverlay.addEventListener('contextmenu', onContextMenu);
    touchOverlay.addEventListener('touchstart', onTouchBlock, { passive: false });
    touchOverlay.addEventListener('touchmove', onTouchBlock, { passive: false });
  }

  // --- Direct Canvas Gestures (Tap to Start/Proceed & Swipe on Hero Select) ---
  let canvasGesture = null;
  const syntheticTimers = new Set();
  const pulseKey = (code, key, ms = 65) => {
    pressCode(code, key);
    const tid = setTimeout(() => {
      syntheticTimers.delete(tid);
      releaseCode(code, key);
    }, ms);
    syntheticTimers.add(tid);
  };

  const onCanvasDown = (e) => {
    engine.unlockAudio();
    if (e.pointerType === 'touch') {
      setInputMode('touch');
    }
    if (engine.screen === STATES.SELECT) {
      canvasGesture = { pointerId: e.pointerId, startX: e.clientX, startY: e.clientY };
      return;
    }
    if (CANVAS_TAP_SCREENS.has(engine.screen)) {
      triggerHaptic(14);
      pulseKey('Enter', 'Enter');
    }
  };

  const onCanvasUp = (e) => {
    if (!canvasGesture || e.pointerId !== canvasGesture.pointerId) return;
    const dx = e.clientX - canvasGesture.startX;
    const dy = e.clientY - canvasGesture.startY;
    canvasGesture = null;

    if (engine.screen !== STATES.SELECT) return;
    if (Math.abs(dx) >= 32 && Math.abs(dx) > Math.abs(dy)) {
      triggerHaptic(10);
      if (dx > 0) {
        pulseKey('ArrowRight', 'ArrowRight');
      } else {
        pulseKey('ArrowLeft', 'ArrowLeft');
      }
    }
  };

  if (canvas) {
    canvas.addEventListener('pointerdown', onCanvasDown, { passive: true });
    canvas.addEventListener('pointerup', onCanvasUp, { passive: true });
  }

  // --- Keyboard Auto-Detection & Viewport Resize Sync ---
  const onGlobalKeyDown = (e) => {
    if (e.isTrusted && currentInputMode !== 'keyboard') {
      setInputMode('keyboard');
    }
  };
  const onViewportResize = () => {
    if (currentInputMode === 'gamepad') return;
    setInputMode(isTouchViewport() ? 'touch' : 'keyboard');
  };
  window.addEventListener('keydown', onGlobalKeyDown, { passive: true });
  window.addEventListener('resize', onViewportResize, { passive: true });

  // --- Physical Gamepad API Support (Backbone / Razer Kishi / Xbox / PlayStation) ---
  const pollGamepad = () => {
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return;
    const pads = navigator.getGamepads();
    let pad = null;
    for (let i = 0; i < pads.length; i++) {
      if (pads[i] && pads[i].connected) {
        pad = pads[i];
        break;
      }
    }
    if (!pad) {
      if (gamepadHeld.size > 0) {
        for (const code of gamepadHeld) {
          releaseCode(code, code);
        }
        gamepadHeld.clear();
      }
      return;
    }

    const next = new Set();
    const deadzone = 0.35;
    const ax = pad.axes?.[0] ?? 0;
    const ay = pad.axes?.[1] ?? 0;
    const btn = (idx) => Boolean(pad.buttons?.[idx]?.pressed);

    if (ax < -deadzone || btn(14)) next.add('ArrowLeft');
    if (ax > deadzone || btn(15)) next.add('ArrowRight');
    if (ay < -deadzone || btn(12)) next.add('ArrowUp');
    if (ay > deadzone || btn(13)) next.add('ArrowDown');

    // Standard Gamepad layout: X(2)=ATK, A(0)=JUMP/CONFIRM, B(1)=MAGIC, Y(3)=SWEEP, LB/RB/RT=DASH, START(9)=START/PAUSE, SELECT(8)=PAUSE
    if (btn(2)) next.add('KeyZ');
    if (btn(0)) {
      if (engine.screen === STATES.PLAYING || engine.screen === STATES.BONUS) {
        next.add('KeyX');
      } else {
        next.add('Enter');
      }
    }
    if (btn(1)) next.add('KeyC');
    if (btn(3)) next.add('KeyV');
    if (btn(4) || btn(5) || btn(7)) next.add('ShiftLeft');
    if (btn(9)) {
      if (engine.screen === STATES.PLAYING || engine.screen === STATES.BONUS || engine.screen === STATES.PAUSED) {
        next.add('KeyP');
      } else {
        next.add('Enter');
      }
    }
    if (btn(8)) next.add('KeyP');

    if (next.size > 0 && currentInputMode !== 'gamepad') {
      setInputMode('gamepad');
    }

    for (const code of gamepadHeld) {
      if (!next.has(code)) {
        gamepadHeld.delete(code);
        releaseCode(code, code);
      }
    }
    for (const code of next) {
      if (!gamepadHeld.has(code)) {
        gamepadHeld.add(code);
        pressCode(code, code);
      }
    }
  };

  const onGamepadConnected = () => setInputMode('gamepad');
  const onGamepadDisconnected = () => {
    for (const code of gamepadHeld) releaseCode(code, code);
    gamepadHeld.clear();
    setInputMode(isTouchViewport() ? 'touch' : 'keyboard');
  };
  window.addEventListener('gamepadconnected', onGamepadConnected);
  window.addEventListener('gamepaddisconnected', onGamepadDisconnected);

  // --- Mobile Settings Drawer, Accessibility Chips & Fullscreen Landscape ---
  const settingsBtn = document.getElementById('mobile-settings-btn');
  const drawer = document.getElementById('mobile-drawer');
  const drawerBackdrop = document.getElementById('mobile-drawer-backdrop');
  const drawerClose = document.getElementById('mobile-drawer-close');

  const setDrawerOpen = (open) => {
    if (!drawer || !drawerBackdrop) return;
    drawer.classList.toggle('open', open);
    drawerBackdrop.classList.toggle('open', open);
    if (settingsBtn) settingsBtn.setAttribute('aria-expanded', String(open));
  };

  const onSettingsClick = () => {
    engine.unlockAudio();
    const isOpen = drawer?.classList.contains('open');
    setDrawerOpen(!isOpen);
  };
  const onDrawerClose = () => setDrawerOpen(false);

  if (settingsBtn) settingsBtn.addEventListener('click', onSettingsClick);
  if (drawerClose) drawerClose.addEventListener('click', onDrawerClose);
  if (drawerBackdrop) drawerBackdrop.addEventListener('click', onDrawerClose);

  // Sync mobile drawer HD / CRT / Audio buttons with desktop marquee buttons
  const syncDrawerDisplayChips = () => {
    const pairs = [
      ['res-toggle', 'm-res-toggle'],
      ['crt-toggle', 'm-crt-toggle'],
      ['mute-toggle', 'm-mute-toggle'],
    ];
    for (const [srcId, dstId] of pairs) {
      const src = document.getElementById(srcId);
      const dst = document.getElementById(dstId);
      if (!src || !dst) continue;
      dst.textContent = src.textContent.trim();
      dst.classList.toggle('active', src.classList.contains('active'));
      dst.classList.toggle('muted', src.classList.contains('muted'));
    }
  };

  const wireMirrorButton = (srcId, dstId) => {
    const src = document.getElementById(srcId);
    const dst = document.getElementById(dstId);
    if (!src || !dst) return;
    dst.addEventListener('click', () => {
      src.click();
      syncDrawerDisplayChips();
    });
    src.addEventListener('click', () => {
      setTimeout(syncDrawerDisplayChips, 0);
    });
  };
  wireMirrorButton('res-toggle', 'm-res-toggle');
  wireMirrorButton('crt-toggle', 'm-crt-toggle');
  wireMirrorButton('mute-toggle', 'm-mute-toggle');
  syncDrawerDisplayChips();

  // Touch Size & Opacity accessibility chips
  const sizeChips = Array.from(document.querySelectorAll('[data-set-size]'));
  const syncSizeChips = () => {
    const cur = root.dataset.touchSize || 'md';
    sizeChips.forEach((c) => c.classList.toggle('active', c.getAttribute('data-set-size') === cur));
  };
  sizeChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const val = chip.getAttribute('data-set-size');
      if (!val) return;
      root.dataset.touchSize = val;
      try { localStorage.setItem(STORAGE_KEYS.size, val); } catch (_) {}
      syncSizeChips();
      triggerHaptic(10);
    });
  });
  syncSizeChips();

  const opacityChips = Array.from(document.querySelectorAll('[data-set-opacity]'));
  const syncOpacityChips = () => {
    const cur = root.dataset.touchOpacity || 'mid';
    opacityChips.forEach((c) => c.classList.toggle('active', c.getAttribute('data-set-opacity') === cur));
  };
  opacityChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const val = chip.getAttribute('data-set-opacity');
      if (!val) return;
      root.dataset.touchOpacity = val;
      try { localStorage.setItem(STORAGE_KEYS.opacity, val); } catch (_) {}
      syncOpacityChips();
      triggerHaptic(10);
    });
  });
  syncOpacityChips();

  // Haptics toggle
  const hapticsBtn = document.getElementById('m-haptics-toggle');
  const syncHapticsBtn = () => {
    if (!hapticsBtn) return;
    hapticsBtn.textContent = `HAPTICS: ${hapticsEnabled ? 'ON' : 'OFF'}`;
    hapticsBtn.classList.toggle('active', hapticsEnabled);
  };
  if (hapticsBtn) {
    hapticsBtn.addEventListener('click', () => {
      hapticsEnabled = !hapticsEnabled;
      try { localStorage.setItem(STORAGE_KEYS.haptics, hapticsEnabled ? 'on' : 'off'); } catch (_) {}
      syncHapticsBtn();
      if (hapticsEnabled) triggerHaptic(16);
    });
  }
  syncHapticsBtn();

  // Fullscreen + Landscape orientation lock (1-tap immersive smartphone mode)
  const toggleFullscreenLandscape = async () => {
    engine.unlockAudio();
    triggerHaptic(12);
    const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
    try {
      if (!fsEl) {
        const target = document.documentElement;
        if (target.requestFullscreen) {
          await target.requestFullscreen();
        } else if (target.webkitRequestFullscreen) {
          target.webkitRequestFullscreen();
        }
        if (screen.orientation && typeof screen.orientation.lock === 'function') {
          screen.orientation.lock('landscape').catch(() => {});
        }
      } else {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if (document.webkitExitFullscreen) {
          document.webkitExitFullscreen();
        }
      }
    } catch (_) {
      // Ignore fullscreen denial on unsupported browsers
    }
    setDrawerOpen(false);
  };

  const fsTriggers = [
    document.getElementById('mobile-fs-btn'),
    document.getElementById('m-fs-btn'),
    document.getElementById('portrait-fs-hint'),
  ];
  fsTriggers.forEach((el) => {
    if (el) el.addEventListener('click', toggleFullscreenLandscape);
  });

  // --- Safety Reset on Focus Loss ---
  const releaseAllVirtualInputs = () => {
    releaseStick();
    for (const [pointerId, info] of buttonPointers.entries()) {
      info.btn.classList.remove('pressed');
      releaseCode(info.code, info.key);
      buttonPointers.delete(pointerId);
    }
    for (const code of gamepadHeld) {
      releaseCode(code, code);
    }
    gamepadHeld.clear();
    codeCounts.clear();
    syncDirVisuals();
    engine.clearInputs();
  };

  const onBlur = () => releaseAllVirtualInputs();
  const onVisibilityChange = () => {
    if (document.hidden) releaseAllVirtualInputs();
  };
  const onPageHide = () => releaseAllVirtualInputs();
  window.addEventListener('blur', onBlur);
  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('pagehide', onPageHide);

  // --- Per-Frame Sync (Contextual Screen, Live Charge Ring, Magic Badge, Gamepad Poll) ---
  let lastScreen = '';
  let lastChargeReady = false;
  let lastOrbCount = -1;

  const sync = () => {
    pollGamepad();

    const screen = engine.screen || STATES.TITLE;
    if (screen !== lastScreen) {
      lastScreen = screen;
      root.dataset.gameScreen = screen;

      // Clear any stale held combat stick when transitioning out of gameplay
      if (screen !== STATES.PLAYING && screen !== STATES.BONUS) {
        releaseStick();
      }
      if (startPillBtn && CONTEXT_CTA_LABELS[screen]) {
        startPillBtn.textContent = CONTEXT_CTA_LABELS[screen];
      }
    }

    // Live ATK Signature Charge Ring + Haptic Lock Feedback
    const hero = engine.hero;
    if (chargeRing && atkBtn) {
      const ratio = hero && (screen === STATES.PLAYING || screen === STATES.BONUS)
        ? Math.max(0, Math.min(1, hero.chargeRatio || 0))
        : 0;
      const offset = CHARGE_RING_CIRCUMFERENCE * (1 - ratio);
      chargeRing.style.strokeDashoffset = offset.toFixed(1);
      const isReady = ratio >= 0.98;
      if (isReady !== lastChargeReady) {
        lastChargeReady = isReady;
        atkBtn.classList.toggle('sig-ready', isReady);
        if (isReady) triggerHaptic(22);
      }
    }

    // Live Magic Ready Glow & Orb Badge
    if (magicBtn && orbBadge) {
      const orbs = hero ? Math.max(0, Math.floor(hero.orbs || 0)) : 0;
      if (orbs !== lastOrbCount) {
        lastOrbCount = orbs;
        orbBadge.textContent = String(orbs);
        magicBtn.classList.toggle('magic-ready', orbs >= 1);
      }
    }
  };

  sync();

  const destroy = () => {
    releaseAllVirtualInputs();
    for (const tid of syntheticTimers) clearTimeout(tid);
    syntheticTimers.clear();
    if (stickZone) {
      stickZone.removeEventListener('pointerdown', onStickDown);
      stickZone.removeEventListener('pointermove', onStickMove);
      stickZone.removeEventListener('pointerup', onStickUp);
      stickZone.removeEventListener('pointercancel', onStickUp);
      stickZone.removeEventListener('lostpointercapture', onStickUp);
    }
    for (const cleanup of btnCleanups) cleanup();
    if (touchOverlay) {
      touchOverlay.removeEventListener('contextmenu', onContextMenu);
      touchOverlay.removeEventListener('touchstart', onTouchBlock);
      touchOverlay.removeEventListener('touchmove', onTouchBlock);
    }
    if (canvas) {
      canvas.removeEventListener('pointerdown', onCanvasDown);
      canvas.removeEventListener('pointerup', onCanvasUp);
    }
    window.removeEventListener('keydown', onGlobalKeyDown);
    window.removeEventListener('resize', onViewportResize);
    window.removeEventListener('gamepadconnected', onGamepadConnected);
    window.removeEventListener('gamepaddisconnected', onGamepadDisconnected);
    window.removeEventListener('blur', onBlur);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    window.removeEventListener('pagehide', onPageHide);
  };

  return { sync, setInputMode, destroy };
}
