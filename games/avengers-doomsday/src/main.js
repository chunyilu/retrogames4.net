import { GAME_W, GAME_H, FIXED_DT } from './constants.js';
import { GameEngine } from './engine.js';
import { audio } from './audio.js';
import { loadAssets, getLoadProgress } from './assets.js';
import { initTouchControls } from './touch.js';

const CRT_MODES = [
  { cls: 'crt-arcade', label: 'CRT: ARCADE', active: true },
  { cls: 'crt-scanlines', label: 'CRT: SCAN', active: true },
  { cls: 'crt-off', label: 'CRT: OFF', active: false },
];

function init() {
  const canvas = document.getElementById('game');
  if (!canvas) {
    throw new Error('Canvas element #game not found.');
  }

  // Kick off async 16-bit art asset loading immediately (graceful fallback while loading)
  loadAssets();

  const ctx = canvas.getContext('2d');
  const engine = new GameEngine(canvas);
  window.__GAME__ = engine;

  // Crisp 2x (960x540) backing resolution by default, keeping all logical gameplay in 480x270
  let resScale = 2;
  const resToggle = document.getElementById('res-toggle');

  const applyResolution = (scale) => {
    resScale = scale === 1 ? 1 : 2;
    canvas.width = GAME_W * resScale;
    canvas.height = GAME_H * resScale;
    ctx.setTransform(resScale, 0, 0, resScale, 0, 0);
    ctx.imageSmoothingEnabled = false;
    engine.resScale = resScale;

    if (resToggle) {
      const isHd = resScale === 2;
      resToggle.classList.toggle('active', isHd);
      resToggle.setAttribute('aria-pressed', String(isHd));
      resToggle.innerHTML = `<span class="led"></span>${isHd ? 'HD: 2X' : 'PIXEL: 1X'}`;
    }
  };

  engine.setResolutionScale = applyResolution;
  engine.getAssetsProgress = () => getLoadProgress();
  applyResolution(2);

  if (resToggle) {
    resToggle.addEventListener('click', () => {
      engine.unlockAudio();
      applyResolution(resScale === 2 ? 1 : 2);
      resToggle.blur();
    });
  }

  // Keyboard input listeners (prevent page scroll on Arrows / Space)
  window.addEventListener('keydown', (e) => {
    engine.handleKeyDown(e);
  });

  window.addEventListener('keyup', (e) => {
    engine.handleKeyUp(e);
  });

  window.addEventListener('blur', () => {
    engine.clearInputs();
  });

  // Unlock Web Audio on first click/tap anywhere on the cabinet
  const unlockOnce = () => {
    engine.unlockAudio();
  };
  window.addEventListener('pointerdown', unlockOnce, { passive: true });

  // Bind adaptive multi-input controller (Touch + Physical Gamepad + Keyboard)
  const inputController = initTouchControls(engine, canvas);

  // Wire CRT mode cycler: crt-arcade -> crt-scanlines -> crt-off
  const crtToggle = document.getElementById('crt-toggle');
  const screenFrame = document.getElementById('screen-frame');
  if (crtToggle && screenFrame) {
    let crtIndex = CRT_MODES.findIndex((m) => screenFrame.classList.contains(m.cls));
    if (crtIndex < 0) crtIndex = 0;

    const syncCrtMode = () => {
      const mode = CRT_MODES[crtIndex];
      screenFrame.classList.remove('crt-on', 'crt-arcade', 'crt-scanlines', 'crt-off');
      screenFrame.classList.add(mode.cls);
      crtToggle.classList.toggle('active', mode.active);
      crtToggle.setAttribute('aria-pressed', String(mode.active));
      crtToggle.innerHTML = `<span class="led"></span>${mode.label}`;
    };

    syncCrtMode();
    crtToggle.addEventListener('click', () => {
      engine.unlockAudio();
      crtIndex = (crtIndex + 1) % CRT_MODES.length;
      syncCrtMode();
      crtToggle.blur();
    });
  }

  // Wire Web Audio Mute toggle button
  const muteToggle = document.getElementById('mute-toggle');
  if (muteToggle) {
    const syncMuteButton = () => {
      const muted = Boolean(audio?.isMuted?.());
      muteToggle.classList.toggle('muted', muted);
      muteToggle.classList.toggle('active', !muted);
      muteToggle.setAttribute('aria-pressed', String(muted));
      muteToggle.innerHTML = `<span class="led"></span>AUDIO: ${muted ? 'MUTED' : 'ON'}`;
    };
    syncMuteButton();
    muteToggle.addEventListener('click', () => {
      engine.unlockAudio();
      audio?.toggleMute?.();
      syncMuteButton();
      muteToggle.blur();
    });
  }

  const renderFrame = () => {
    ctx.setTransform(resScale, 0, 0, resScale, 0, 0);
    ctx.imageSmoothingEnabled = false;
    engine.render(ctx);
  };

  // Main fixed-timestep animation loop with safe delta clamping (dt <= 0.05)
  let lastTime = performance.now();
  let accumulator = 0;

  function frame(now) {
    const rawDt = Math.max(0, (now - lastTime) / 1000);
    lastTime = now;
    const clampedDt = Math.min(rawDt, 0.05);
    accumulator += clampedDt;

    inputController.sync();

    let steps = 0;
    while (accumulator >= FIXED_DT && steps < 4) {
      engine.update(FIXED_DT);
      accumulator -= FIXED_DT;
      steps += 1;
    }

    renderFrame();
    requestAnimationFrame(frame);
  }

  renderFrame();
  requestAnimationFrame(frame);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
