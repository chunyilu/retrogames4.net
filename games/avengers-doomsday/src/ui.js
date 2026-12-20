import { GAME_W, GAME_H, STATES, HERO_IDS } from './constants.js';
import { HEROES, BOSSES, MOUNTS } from './data.js';
import { STAGES } from './stages.js';
import { drawHero, drawHeroPortrait, drawBossPortrait } from './sprites.js';
import { getAsset } from './assets.js';

const FONT_STACK = '"Courier New", Consolas, monospace';

function getInputMode(state) {
  return (
    state?.inputMode ||
    (typeof document !== 'undefined' && document.documentElement?.dataset?.inputMode) ||
    'keyboard'
  );
}

const FALLBACK_MAP_POS = [
  { x: 76, y: 146 },
  { x: 186, y: 98 },
  { x: 296, y: 144 },
  { x: 404, y: 94 },
];

const STAGE_OBJECTIVES = [
  "SHATTER DOOM'S HIJACKED PLASMA CANNON",
  'BREAK THE SENTINEL SIEGE AT X-MANSION',
  'BREACH LATVERIA & THE COLLECTION VAULT',
  'DEFEAT GOD EMPEROR DOOM AT YGGDRASIL',
];

const MAP_SHORT_LABELS = [
  { top: 'EARTH-616', bottom: 'NEW YORK' },
  { top: 'EARTH-10005', bottom: 'X-MANSION' },
  { top: 'EARTH-828', bottom: 'LATVERIA' },
  { top: 'END OF TIME', bottom: 'YGGDRASIL' },
];

const MOUNT_SHORT_NAMES = {
  war_rhino: 'WAR-RHINO',
  hover_bike: 'HOVER-BIKE',
  flame_mech: 'FLAME-MECH',
};

const HERO_STYLE_FALLBACKS = {
  cap: { charge: 'SHIELD RICOCHET', style: 'Z4: Shield Boomerang · Dash Deflect' },
  shangchi: { charge: 'TEN RINGS ORBIT', style: 'Z5: Air-Juggle & Dragon Ring Wave' },
  thing: { charge: 'BOULDER TOSS', style: 'Z3: Thunderclap & Rock Spikes · Giant Swing' },
  cyclops: { charge: 'WIDE OPTIC SPREAD', style: 'Z4: Concentrated Optic Beam · Vaporizes Shots' },
};

const HERO_CALLOUT_COLORS = {
  cap: '#38bdf8',
  shangchi: '#facc15',
  thing: '#fb923c',
  cyclops: '#f87171',
};

function fitText(ctx, text, maxWidth) {
  const str = String(text || '');
  if (ctx.measureText(str).width <= maxWidth) return str;
  const ellipsis = '\u2026';
  let out = str;
  while (out.length > 1 && ctx.measureText(out + ellipsis).width > maxWidth) {
    out = out.slice(0, -1).trimEnd();
  }
  return out + ellipsis;
}

function wrapTwoLines(ctx, text, maxWidth) {
  const str = String(text || '').trim();
  if (ctx.measureText(str).width <= maxWidth) return [str];
  const words = str.split(/\s+/);
  if (words.length <= 1) return [fitText(ctx, str, maxWidth)];
  let bestSplit = 1;
  let bestScore = Infinity;
  for (let i = 1; i < words.length; i++) {
    const l1 = words.slice(0, i).join(' ');
    const l2 = words.slice(i).join(' ');
    const w1 = ctx.measureText(l1).width;
    const w2 = ctx.measureText(l2).width;
    const overflow = Math.max(0, w1 - maxWidth) * 10 + Math.max(0, w2 - maxWidth) * 10;
    const score = overflow + Math.abs(w1 - w2);
    if (score < bestScore) {
      bestScore = score;
      bestSplit = i;
    }
  }
  return [
    fitText(ctx, words.slice(0, bestSplit).join(' '), maxWidth),
    fitText(ctx, words.slice(bestSplit).join(' '), maxWidth),
  ];
}

function padScore(val, digits = 6) {
  return String(Math.max(0, Math.floor(val || 0))).padStart(digits, '0');
}

function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function drawOutlinedText(ctx, text, x, y, fill, outline = '#04070d', align = 'left', baseline = 'top', outlineWidth = 2) {
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  if (outlineWidth > 0) {
    ctx.lineJoin = 'round';
    ctx.lineWidth = outlineWidth;
    ctx.strokeStyle = outline;
    ctx.strokeText(text, x, y);
  }
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

function drawPanel(ctx, x, y, w, h, bg = 'rgba(10, 15, 25, 0.88)', border = '#334155', highlight = 'rgba(255,255,255,0.12)') {
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = border;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  if (highlight) {
    ctx.fillStyle = highlight;
    ctx.fillRect(x + 1, y + 1, w - 2, 1);
  }
}

function drawOrbIcon(ctx, cx, cy, r, filled, pulse = 0) {
  ctx.save();
  if (filled) {
    const glowR = r + 2 + Math.sin(pulse) * 0.9;
    const grad = ctx.createRadialGradient(cx, cy, 0.5, cx, cy, glowR);
    grad.addColorStop(0, '#e0f2fe');
    grad.addColorStop(0.45, '#38bdf8');
    grad.addColorStop(0.8, '#0284c7');
    grad.addColorStop(1, 'rgba(2, 132, 199, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, glowR, 0, Math.PI * 2);
    ctx.fill();

    // Vessel core
    ctx.fillStyle = '#0ea5e9';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // Specular glint
    ctx.fillStyle = '#f0f9ff';
    ctx.fillRect(Math.round(cx - r * 0.45), Math.round(cy - r * 0.45), 2, 2);

    // Metallic pot cap (Golden Axe vessel nod)
    ctx.fillStyle = '#facc15';
    ctx.fillRect(Math.round(cx - r * 0.45), Math.round(cy - r - 1), Math.max(3, Math.round(r * 0.9)), 2);
  } else {
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#475569';
    ctx.fillRect(Math.round(cx - r * 0.4), Math.round(cy - r - 1), Math.max(3, Math.round(r * 0.8)), 1);
  }
  ctx.restore();
}

function drawFoodIcon(ctx, cx, cy) {
  ctx.save();
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(cx - 5, cy - 1, 10, 3);
  ctx.fillStyle = '#ea580c';
  ctx.fillRect(cx - 3, cy - 3, 6, 6);
  ctx.fillStyle = '#fb923c';
  ctx.fillRect(cx - 2, cy - 2, 4, 2);
  ctx.fillStyle = '#16a34a';
  ctx.fillRect(cx - 4, cy + 2, 8, 1);
  ctx.restore();
}

function drawDoomMask(ctx, cx, cy, scale = 1, fractured = false, time = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  const split = fractured ? 4 + Math.sin(time * 2.5) * 1.2 : 0;

  if (!fractured) {
    ctx.fillStyle = 'rgba(16, 185, 129, 0.14)';
    ctx.beginPath();
    ctx.arc(0, 0, 32, 0, Math.PI * 2);
    ctx.fill();

    // Emerald hood silhouette
    ctx.fillStyle = '#064e3b';
    ctx.beginPath();
    ctx.moveTo(0, -30);
    ctx.lineTo(24, -12);
    ctx.lineTo(28, 22);
    ctx.lineTo(0, 28);
    ctx.lineTo(-28, 22);
    ctx.lineTo(-24, -12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  } else {
    // World Heart burst behind fractured mask
    const burst = ctx.createRadialGradient(0, 0, 2, 0, 0, 36);
    burst.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
    burst.addColorStop(0.4, 'rgba(52, 211, 153, 0.55)');
    burst.addColorStop(1, 'rgba(16, 185, 129, 0)');
    ctx.fillStyle = burst;
    ctx.beginPath();
    ctx.arc(0, 0, 36, 0, Math.PI * 2);
    ctx.fill();
  }

  // Left half of iron mask
  ctx.save();
  if (fractured) {
    ctx.translate(-split, -1);
    ctx.rotate(-0.14);
  }
  ctx.fillStyle = '#94a3b8';
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(-14, -14);
  ctx.lineTo(-15, 6);
  ctx.lineTo(-8, 18);
  ctx.lineTo(0, 20);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(-12, -13, 10, 7);
  ctx.fillStyle = '#020617';
  ctx.fillRect(-11, -5, 8, 4);
  if (!fractured) {
    ctx.fillStyle = '#34d399';
    ctx.fillRect(-9, -4, 4, 2);
  }
  ctx.fillStyle = '#334155';
  ctx.fillRect(-9, 7, 2, 7);
  ctx.fillRect(-5, 7, 2, 7);
  ctx.restore();

  // Right half of iron mask
  ctx.save();
  if (fractured) {
    ctx.translate(split, 1.5);
    ctx.rotate(0.16);
  }
  ctx.fillStyle = '#64748b';
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(14, -14);
  ctx.lineTo(15, 6);
  ctx.lineTo(8, 18);
  ctx.lineTo(0, 20);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(2, -13, 10, 7);
  ctx.fillStyle = '#020617';
  ctx.fillRect(3, -5, 8, 4);
  if (!fractured) {
    ctx.fillStyle = '#34d399';
    ctx.fillRect(5, -4, 4, 2);
  }
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(3, 7, 2, 7);
  ctx.fillRect(7, 7, 2, 7);
  ctx.restore();

  ctx.restore();
}

function drawImageCover(ctx, img, dx, dy, dw, dh) {
  if (!img || !img.naturalWidth || !img.naturalHeight) return false;
  const prevSmooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = true;
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  const scale = Math.max(dw / iw, dh / ih);
  const sw = dw / scale;
  const sh = dh / scale;
  const sx = (iw - sw) * 0.5;
  const sy = (ih - sh) * 0.5;
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
  ctx.imageSmoothingEnabled = prevSmooth;
  return true;
}

function drawSafePortrait(ctx, heroId, x, y, size) {
  ctx.save();
  ctx.fillStyle = '#0b1220';
  ctx.fillRect(x, y, size, size);
  if (typeof drawHeroPortrait === 'function') {
    try {
      drawHeroPortrait(ctx, heroId, x, y, size);
    } catch {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x + 2, y + 2, size - 4, size - 4);
    }
  }
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, size - 1, size - 1);
  ctx.restore();
}

function drawSafeBossPortrait(ctx, bossId, phase, x, y, size, borderColor = '#10b981') {
  ctx.save();
  ctx.fillStyle = '#090f1a';
  ctx.fillRect(x, y, size, size);
  if (typeof drawBossPortrait === 'function') {
    try {
      drawBossPortrait(ctx, bossId, phase, x, y, size);
    } catch {
      drawDoomMask(ctx, x + size / 2, y + size / 2, size / 64, false, 0);
    }
  } else {
    drawDoomMask(ctx, x + size / 2, y + size / 2, size / 64, false, 0);
  }
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(x + 0.5, y + 0.5, size - 1, size - 1);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.fillRect(x + 1, y + 1, size - 2, 1);
  ctx.restore();
}

function getHeroDef(id) {
  const fallback = {
    id: id || 'cap',
    name: (id || 'HERO').toUpperCase(),
    subtitle: 'AVENGER',
    faction: 'Avengers',
    earth: 'Earth-616',
    archetype: 'Brawler',
    maxHp: 100,
    hpSegments: 5,
    powerRating: 3,
    speedRating: 3,
    magicRating: 3,
    maxOrbs: 6,
    magicName: 'COSMIC STRIKE',
    magicDesc: 'Screen-clearing multiverse ultimate.',
    palette: { primary: '#2563eb', secondary: '#e2e8f0', accent: '#f59e0b', vfx: '#38bdf8' },
  };
  return (HEROES && HEROES[id]) ? { ...fallback, ...HEROES[id] } : fallback;
}

// ============================================================================
// 1. TITLE SCREEN
// ============================================================================
export function drawTitleScreen(ctx, state, time = 0) {
  ctx.save();

  const titleBg = getAsset('stage4_bg');
  const doomPortrait = getAsset('portrait_doctor_doom');

  if (titleBg) {
    // High-detail painted Yggdrasil / End of Time backdrop
    drawImageCover(ctx, titleBg, 0, 0, GAME_W, GAME_H);
    // Atmospheric dark cinematic scrim so logo & lightning pop
    const scrim = ctx.createLinearGradient(0, 0, 0, GAME_H);
    scrim.addColorStop(0, 'rgba(4, 7, 15, 0.62)');
    scrim.addColorStop(0.42, 'rgba(6, 15, 20, 0.44)');
    scrim.addColorStop(0.76, 'rgba(5, 14, 16, 0.64)');
    scrim.addColorStop(1, 'rgba(3, 6, 11, 0.88)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, GAME_W, GAME_H);
  } else {
    const sky = ctx.createLinearGradient(0, 0, 0, GAME_H);
    sky.addColorStop(0, '#04060d');
    sky.addColorStop(0.45, '#0b1222');
    sky.addColorStop(0.75, '#0c1f1c');
    sky.addColorStop(1, '#06090f');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, GAME_W, GAME_H);
  }

  // Twinkling cosmic starfield
  for (let i = 0; i < 64; i++) {
    const sx = (i * 73 + Math.floor(time * (4 + (i % 4)))) % GAME_W;
    const sy = (i * 41) % 188;
    const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(time * 2.2 + i * 1.7));
    ctx.fillStyle = i % 5 === 0
      ? `rgba(52, 211, 153, ${twinkle.toFixed(2)})`
      : i % 7 === 0
        ? `rgba(253, 224, 71, ${twinkle.toFixed(2)})`
        : `rgba(226, 232, 240, ${(twinkle * 0.85).toFixed(2)})`;
    ctx.fillRect(sx, sy, i % 9 === 0 ? 2 : 1, i % 9 === 0 ? 2 : 1);
  }

  // Animated Multiverse Incursion Rift behind logo
  const riftCx = GAME_W / 2;
  const riftCy = 112;
  const riftGlow = ctx.createRadialGradient(riftCx, riftCy, 8, riftCx, riftCy, 165);
  riftGlow.addColorStop(0, 'rgba(52, 211, 153, 0.34)');
  riftGlow.addColorStop(0.4, 'rgba(16, 185, 129, 0.16)');
  riftGlow.addColorStop(0.72, 'rgba(245, 158, 11, 0.08)');
  riftGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = riftGlow;
  ctx.fillRect(0, 0, GAME_W, GAME_H);

  // Looming Doctor Doom portrait / silhouette behind logo with soft radial vignette
  if (doomPortrait) {
    ctx.save();
    const dSize = 136;
    const dx = Math.round(riftCx - dSize / 2);
    const dy = 34;
    ctx.beginPath();
    ctx.arc(riftCx, dy + dSize * 0.5, dSize * 0.48, 0, Math.PI * 2);
    ctx.clip();
    ctx.globalAlpha = 0.42 + 0.07 * Math.sin(time * 2.2);
    drawImageCover(ctx, doomPortrait, dx, dy, dSize, dSize);
    ctx.globalAlpha = 1;
    const edgeFade = ctx.createRadialGradient(riftCx, dy + dSize * 0.46, 22, riftCx, dy + dSize * 0.5, dSize * 0.5);
    edgeFade.addColorStop(0, 'rgba(4, 12, 14, 0.05)');
    edgeFade.addColorStop(0.62, 'rgba(4, 12, 14, 0.45)');
    edgeFade.addColorStop(1, 'rgba(4, 8, 15, 0.96)');
    ctx.fillStyle = edgeFade;
    ctx.fillRect(dx, dy, dSize, dSize);
    ctx.restore();
  } else {
    ctx.save();
    ctx.globalAlpha = 0.22 + 0.06 * Math.sin(time * 2);
    drawDoomMask(ctx, riftCx, 108, 1.9, false, time);
    ctx.restore();
  }

  // Rotating dimensional rings
  ctx.save();
  ctx.translate(riftCx, riftCy);
  for (let ring = 0; ring < 2; ring++) {
    ctx.save();
    ctx.rotate(time * (ring === 0 ? 0.32 : -0.22) + ring);
    ctx.strokeStyle = ring === 0 ? 'rgba(52, 211, 153, 0.28)' : 'rgba(250, 204, 21, 0.24)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.ellipse(0, 0, 126 + ring * 34, 42 + ring * 16, ring === 0 ? -0.18 : 0.14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  ctx.setLineDash([]);
  ctx.restore();

  // Jagged incursion emerald-gold lightning bolt across sky
  ctx.save();
  ctx.strokeStyle = `rgba(52, 211, 153, ${(0.58 + 0.35 * Math.sin(time * 7)).toFixed(2)})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(46, 36);
  ctx.lineTo(138, 62);
  ctx.lineTo(192, 54);
  ctx.lineTo(240, 82);
  ctx.lineTo(298, 56);
  ctx.lineTo(356, 70);
  ctx.lineTo(438, 32);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(254, 240, 138, 0.82)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();

  // Lower colliding Earths skyline silhouette (only when procedural fallback is used; soft shadow band otherwise)
  if (!titleBg) {
    ctx.fillStyle = '#070b12';
    const buildings = [
      [0, 212, 34, 58], [32, 198, 22, 72], [54, 220, 28, 50], [82, 206, 18, 64],
      [100, 226, 46, 44], [344, 222, 38, 48], [382, 204, 24, 66], [406, 216, 30, 54],
      [436, 194, 26, 76], [462, 210, 20, 60],
    ];
    for (const [bx, by, bw, bh] of buildings) {
      ctx.fillRect(bx, by, bw, bh);
    }
  }
  const horizon = ctx.createLinearGradient(0, 214, 0, GAME_H);
  horizon.addColorStop(0, 'rgba(16, 185, 129, 0.16)');
  horizon.addColorStop(1, 'rgba(4, 7, 13, 0.94)');
  ctx.fillStyle = horizon;
  ctx.fillRect(0, 214, GAME_W, GAME_H - 214);

  // Classic Sega Arcade Top Status Bar
  ctx.font = `bold 9px ${FONT_STACK}`;
  drawOutlinedText(ctx, `1P  ${padScore(state?.score || 0)}`, 14, 8, '#f8fafc', '#020617', 'left');
  drawOutlinedText(ctx, `HI-SCORE  ${padScore(state?.highScore || 50000)}`, GAME_W / 2, 8, '#fde047', '#020617', 'center');
  drawOutlinedText(ctx, `CREDIT  ${String(state?.credits ?? 3).padStart(2, '0')}`, GAME_W - 14, 8, '#34d399', '#020617', 'right');

  // Top emblem pill
  drawPanel(ctx, GAME_W / 2 - 96, 26, 192, 14, 'rgba(6, 78, 59, 0.72)', '#10b981', '#34d399');
  ctx.font = `bold 8px ${FONT_STACK}`;
  drawOutlinedText(ctx, 'MARVEL  \u2605  GOLDEN AXE EDITION', GAME_W / 2, 29, '#fef08a', '#04120c', 'center', 'top', 1.5);

  // Metallic "AVENGERS" Title
  ctx.save();
  ctx.font = `900 32px ${FONT_STACK}`;
  const avgGrad = ctx.createLinearGradient(0, 48, 0, 82);
  avgGrad.addColorStop(0, '#ffffff');
  avgGrad.addColorStop(0.45, '#cbd5e1');
  avgGrad.addColorStop(0.55, '#64748b');
  avgGrad.addColorStop(1, '#e2e8f0');
  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('AVENGERS', GAME_W / 2 + 2, 51);
  ctx.fillStyle = '#1e3a8a';
  ctx.fillText('AVENGERS', GAME_W / 2 + 1, 50);
  drawOutlinedText(ctx, 'AVENGERS', GAME_W / 2, 48, avgGrad, '#020617', 'center', 'top', 4);
  ctx.restore();

  // Glowing Emerald/Gold "DOOMSDAY" Title
  ctx.save();
  ctx.font = `900 42px ${FONT_STACK}`;
  const doomGrad = ctx.createLinearGradient(0, 82, 0, 126);
  doomGrad.addColorStop(0, '#fef9c3');
  doomGrad.addColorStop(0.32, '#facc15');
  doomGrad.addColorStop(0.62, '#34d399');
  doomGrad.addColorStop(1, '#047857');

  ctx.shadowColor = 'rgba(16, 185, 129, 0.85)';
  ctx.shadowBlur = 14;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#022c22';
  ctx.fillText('DOOMSDAY', GAME_W / 2 + 2, 85);
  drawOutlinedText(ctx, 'DOOMSDAY', GAME_W / 2, 82, doomGrad, '#02120b', 'center', 'top', 5);
  ctx.shadowBlur = 0;

  // Sweeping specular gleam highlight
  const gleamX = ((time * 130) % 420) - 80;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const gleam = ctx.createLinearGradient(gleamX, 82, gleamX + 44, 126);
  gleam.addColorStop(0, 'rgba(255,255,255,0)');
  gleam.addColorStop(0.5, 'rgba(254, 249, 195, 0.25)');
  gleam.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gleam;
  ctx.fillRect(88, 84, 304, 42);
  ctx.restore();
  ctx.restore();

  // Subtitle with flanking emerald-gold dividers
  ctx.fillStyle = '#facc15';
  ctx.fillRect(62, 136, 48, 2);
  ctx.fillRect(GAME_W - 110, 136, 48, 2);
  ctx.fillStyle = '#10b981';
  ctx.fillRect(68, 139, 36, 1);
  ctx.fillRect(GAME_W - 104, 139, 36, 1);

  ctx.font = `bold 10px ${FONT_STACK}`;
  drawOutlinedText(ctx, "MULTIVERSE ARCADE BEAT 'EM UP", GAME_W / 2, 132, '#e2e8f0', '#020617', 'center', 'top', 2.5);

  // 4 Hero preview mini-portraits row
  const stripY = 152;
  const startX = GAME_W / 2 - (HERO_IDS.length * 36 - 8) / 2;
  HERO_IDS.forEach((hid, idx) => {
    const px = startX + idx * 36;
    const bob = Math.round(Math.sin(time * 3 + idx * 1.1) * 1.5);
    drawSafePortrait(ctx, hid, px, stripY + bob, 28);
  });

  // Pulsing start prompt adapts dynamically to Touch / Gamepad / Keyboard
  const inputMode = getInputMode(state);
  const startPrompt =
    inputMode === 'touch'
      ? 'TAP SCREEN TO START'
      : inputMode === 'gamepad'
        ? 'PRESS START OR A TO PLAY'
        : 'INSERT COIN  \u2022  PRESS ENTER OR Z TO START';
  const ctrlLine1 =
    inputMode === 'touch'
      ? 'LEFT THUMB: FLOATING STICK   |   ATK / HOLD SIG   |   JUMP   |   MAGIC'
      : inputMode === 'gamepad'
        ? 'STICK / DPAD: MOVE   |   X: ATK   |   A: JUMP   |   B: MAGIC   |   Y: SWEEP'
        : 'MOVE: ARROWS / WASD   |   ATK: Z / J   |   JUMP: X / K   |   MAGIC: C / L';
  const ctrlLine2 =
    inputMode === 'touch'
      ? 'PUSH STICK TO RIM: DASH   |   SWEEP OR ATK+JUMP: 360   |   GEAR: HUD SIZE'
      : inputMode === 'gamepad'
        ? 'RB / LB: DASH   |   HOLD X: SIGNATURE   |   START: PAUSE'
        : 'DASH: 2x L/R or SHIFT   |   REAR SWEEP: V / ATK+JUMP   |   PLUNGE: AIR DOWN+ATK';

  const pulse = 0.5 + 0.5 * Math.sin(time * 4.8);
  const textAlpha = 0.58 + pulse * 0.42;
  drawPanel(
    ctx,
    GAME_W / 2 - 154,
    194,
    308,
    24,
    `rgba(4, 16, 14, ${(0.76 + pulse * 0.16).toFixed(2)})`,
    `rgba(250, 204, 21, ${(0.55 + pulse * 0.45).toFixed(2)})`,
    'rgba(52, 211, 153, 0.35)'
  );
  ctx.save();
  ctx.globalAlpha = textAlpha;
  ctx.font = `bold 11px ${FONT_STACK}`;
  drawOutlinedText(
    ctx,
    startPrompt,
    GAME_W / 2,
    201,
    pulse > 0.45 ? '#fef08a' : '#34d399',
    '#020617',
    'center',
    'top',
    2.5
  );
  ctx.restore();

  // Control Summary Footer
  drawPanel(ctx, 18, 228, GAME_W - 36, 32, 'rgba(8, 13, 22, 0.85)', '#1e293b', null);
  ctx.font = `bold 8px ${FONT_STACK}`;
  drawOutlinedText(
    ctx,
    ctrlLine1,
    GAME_W / 2,
    234,
    '#cbd5e1',
    '#020617',
    'center',
    'top',
    1.5
  );
  drawOutlinedText(
    ctx,
    ctrlLine2,
    GAME_W / 2,
    247,
    '#94a3b8',
    '#020617',
    'center',
    'top',
    1.5
  );

  ctx.restore();
}

// ============================================================================
// 2. HERO SELECT SCREEN
// ============================================================================
export function drawSelectScreen(ctx, state, time = 0) {
  ctx.save();

  const bg = ctx.createLinearGradient(0, 0, 0, GAME_H);
  bg.addColorStop(0, '#060c18');
  bg.addColorStop(0.5, '#0c1828');
  bg.addColorStop(1, '#071018');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, GAME_W, GAME_H);

  ctx.strokeStyle = 'rgba(16, 185, 129, 0.08)';
  ctx.lineWidth = 1;
  for (let gx = 0; gx < GAME_W; gx += 24) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, GAME_H);
    ctx.stroke();
  }
  for (let gy = 0; gy < GAME_H; gy += 24) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(GAME_W, gy);
    ctx.stroke();
  }

  // Top Header
  drawPanel(ctx, 0, 0, GAME_W, 26, 'rgba(6, 11, 20, 0.94)', '#1e293b', '#10b981');
  ctx.font = `bold 13px ${FONT_STACK}`;
  drawOutlinedText(ctx, 'SELECT YOUR AVENGER', 14, 6, '#fde047', '#020617', 'left', 'top', 2.5);
  ctx.font = `bold 8px ${FONT_STACK}`;
  drawOutlinedText(ctx, '\u25C4 \u25BA CHOOSE   \u2022   Z / ENTER CONFIRM', GAME_W - 14, 9, '#34d399', '#020617', 'right', 'top', 1.5);

  const selIdx = ((state?.selectedHeroIndex ?? 0) % HERO_IDS.length + HERO_IDS.length) % HERO_IDS.length;
  const cardW = 108;
  const cardH = 186;
  const gap = 8;
  const startX = Math.floor((GAME_W - (HERO_IDS.length * cardW + (HERO_IDS.length - 1) * gap)) / 2);
  const baseY = 34;

  HERO_IDS.forEach((heroId, idx) => {
    const hero = getHeroDef(heroId);
    const isSel = idx === selIdx;
    const cx = startX + idx * (cardW + gap);
    const cy = baseY + (isSel ? -3 : 0);

    if (isSel) {
      const pulse = 0.55 + 0.45 * Math.sin(time * 7);
      ctx.save();
      ctx.shadowColor = '#facc15';
      ctx.shadowBlur = 10;
      ctx.strokeStyle = `rgba(253, 224, 71, ${(0.75 + pulse * 0.25).toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.strokeRect(cx - 1.5, cy - 1.5, cardW + 3, cardH + 3);
      ctx.restore();
    }

    drawPanel(
      ctx,
      cx,
      cy,
      cardW,
      cardH,
      isSel ? 'rgba(14, 28, 42, 0.96)' : 'rgba(9, 15, 26, 0.88)',
      isSel ? '#fde047' : '#334155',
      isSel ? '#34d399' : 'rgba(255,255,255,0.08)'
    );

    // Top P1 tag / Earth badge
    ctx.fillStyle = isSel ? '#facc15' : '#1e293b';
    ctx.fillRect(cx + 1, cy + 1, cardW - 2, 13);
    ctx.font = `bold 8px ${FONT_STACK}`;
    drawOutlinedText(
      ctx,
      isSel ? '\u25BA 1P SELECTED \u25C4' : (hero.earth || 'EARTH-616').toUpperCase(),
      cx + cardW / 2,
      cy + 3,
      isSel ? '#04120c' : '#94a3b8',
      isSel ? 'rgba(255,255,255,0.2)' : '#020617',
      'center',
      'top',
      isSel ? 0 : 1
    );

    // Hero Stage Preview Window (32x32 portrait on left + live animated fighter on right, zero overlap)
    const stageX = cx + 6;
    const stageY = cy + 18;
    const stageW = cardW - 12;
    const stageH = 68;
    const pGrad = ctx.createLinearGradient(stageX, stageY, stageX, stageY + stageH);
    pGrad.addColorStop(0, isSel ? '#132a3e' : '#0b1322');
    pGrad.addColorStop(1, '#070b14');
    ctx.fillStyle = pGrad;
    ctx.fillRect(stageX, stageY, stageW, stageH);
    ctx.strokeStyle = isSel ? '#34d399' : '#1e293b';
    ctx.strokeRect(stageX + 0.5, stageY + 0.5, stageW - 1, stageH - 1);

    // Large crisp 32x32 framed bust portrait on left side of preview
    drawSafePortrait(ctx, heroId, stageX + 4, stageY + 6, 32);

    // Spotlight floor ellipse on right side for animated fighter sprite
    const spriteCx = stageX + 67;
    ctx.fillStyle = isSel ? 'rgba(250, 204, 21, 0.26)' : 'rgba(148, 163, 184, 0.12)';
    ctx.beginPath();
    ctx.ellipse(spriteCx, stageY + stageH - 10, 20, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Animated full hero sprite via drawHero
    if (typeof drawHero === 'function') {
      ctx.save();
      ctx.beginPath();
      ctx.rect(stageX + 38, stageY + 1, stageW - 39, stageH - 2);
      ctx.clip();
      try {
        const previewHero = {
          id: heroId,
          state: isSel ? (Math.floor(time * 1.4) % 2 === 0 ? 'victory' : 'attack') : 'idle',
          facing: 1,
          animTimer: time,
          comboStep: 1,
          flashTimer: 0,
          invulnTimer: 0,
          z: 0,
          mount: null,
        };
        drawHero(ctx, previewHero, Math.round(spriteCx), Math.round(stageY + stageH - 10), time);
      } catch {
        // Safe fallback
      }
      ctx.restore();
    }

    // Hero Name & Archetype
    ctx.font = `bold 9px ${FONT_STACK}`;
    drawOutlinedText(
      ctx,
      hero.name.toUpperCase(),
      cx + cardW / 2,
      cy + 90,
      isSel ? '#fef08a' : '#f1f5f9',
      '#020617',
      'center',
      'top',
      2
    );

    ctx.font = `bold 7px ${FONT_STACK}`;
    drawOutlinedText(
      ctx,
      (hero.archetype || 'AVENGER').toUpperCase(),
      cx + cardW / 2,
      cy + 102,
      isSel ? '#34d399' : '#94a3b8',
      '#020617',
      'center',
      'top',
      1.2
    );

    // Golden Axe Style Stat Bars (POWER / SPEED / MAGIC)
    const stats = [
      { label: 'PWR', val: hero.powerRating || 3, color: '#f97316', glow: '#fdba74' },
      { label: 'SPD', val: hero.speedRating || 3, color: '#34d399', glow: '#a7f3d0' },
      { label: 'MAG', val: hero.magicRating || 3, color: '#38bdf8', glow: '#bae6fd' },
    ];

    stats.forEach((st, sIdx) => {
      const rowY = cy + 114 + sIdx * 12;
      ctx.font = `bold 7px ${FONT_STACK}`;
      drawOutlinedText(ctx, st.label, cx + 8, rowY + 1, '#cbd5e1', '#020617', 'left', 'top', 1);

      const barX = cx + 31;
      const pipW = 11;
      const pipGap = 3;
      for (let p = 0; p < 5; p++) {
        const px = barX + p * (pipW + pipGap);
        const filled = st.val >= p + 1;
        const half = !filled && st.val >= p + 0.5;
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(px, rowY + 1, pipW, 7);
        if (filled) {
          ctx.fillStyle = st.color;
          ctx.fillRect(px + 1, rowY + 2, pipW - 2, 5);
          ctx.fillStyle = st.glow;
          ctx.fillRect(px + 1, rowY + 2, pipW - 2, 1.5);
        } else if (half) {
          ctx.fillStyle = st.color;
          ctx.fillRect(px + 1, rowY + 2, Math.floor((pipW - 2) / 2), 5);
        }
        ctx.strokeStyle = isSel ? '#475569' : '#1e293b';
        ctx.strokeRect(px + 0.5, rowY + 1.5, pipW - 1, 6);
      }
    });

    // Magic Ultimate Footer (clean 2-line wrap, zero mid-word truncation)
    drawPanel(
      ctx,
      cx + 5,
      cy + 152,
      cardW - 10,
      29,
      isSel ? 'rgba(2, 132, 199, 0.24)' : 'rgba(15, 23, 42, 0.72)',
      isSel ? '#38bdf8' : '#1e293b',
      null
    );
    ctx.font = `bold 6px ${FONT_STACK}`;
    drawOutlinedText(ctx, 'ULTIMATE MAGIC', cx + cardW / 2, cy + 154, '#7dd3fc', '#020617', 'center', 'top', 1);
    ctx.font = `bold 6.8px ${FONT_STACK}`;
    const mName = (hero.magicName || 'COSMIC BLAST').toUpperCase();
    const mLines = wrapTwoLines(ctx, mName, cardW - 16);
    if (mLines.length === 1) {
      drawOutlinedText(ctx, mLines[0], cx + cardW / 2, cy + 166, isSel ? '#fef08a' : '#e2e8f0', '#020617', 'center', 'top', 1.2);
    } else {
      drawOutlinedText(ctx, mLines[0], cx + cardW / 2, cy + 162, isSel ? '#fef08a' : '#e2e8f0', '#020617', 'center', 'top', 1.2);
      drawOutlinedText(ctx, mLines[1], cx + cardW / 2, cy + 171, isSel ? '#fef08a' : '#e2e8f0', '#020617', 'center', 'top', 1.2);
    }
  });

  // Bottom Selected Hero Detail Strip (unique fighting style + Hold Z signature, zero overlap with MAX ORBS)
  const activeHero = getHeroDef(HERO_IDS[selIdx]);
  const maxOrbs = activeHero.maxOrbs || 6;
  const orbStep = 10;
  const rightOrbCenterX = GAME_W - 22;
  const leftOrbEdgeX = rightOrbCenterX - (maxOrbs - 1) * orbStep - 10;
  const textMaxW = Math.max(180, leftOrbEdgeX - 58);
  const styleFallback = HERO_STYLE_FALLBACKS[activeHero.id] || { charge: 'POWER STRIKE', style: '' };
  const chargeName = (activeHero.chargeMove?.name || styleFallback.charge).toUpperCase();
  const styleLine = activeHero.movesetSummary || styleFallback.style || activeHero.magicDesc;

  drawPanel(ctx, 12, 226, GAME_W - 24, 36, 'rgba(6, 12, 22, 0.94)', '#10b981', 'rgba(250, 204, 21, 0.45)');
  drawSafePortrait(ctx, activeHero.id, 18, 230, 28);

  ctx.font = `bold 8px ${FONT_STACK}`;
  const headerText = fitText(
    ctx,
    `${activeHero.name.toUpperCase()} \u2022 ${(activeHero.archetype || activeHero.faction || '').toUpperCase()} (${activeHero.earth || '616'})`,
    textMaxW
  );
  drawOutlinedText(ctx, headerText, 53, 228, '#fde047', '#020617', 'left', 'top', 1.5);

  const selectInputMode = getInputMode(state);
  const holdPrefix =
    selectInputMode === 'touch' ? 'HOLD ATK' : selectInputMode === 'gamepad' ? 'HOLD X' : 'HOLD Z';
  ctx.font = `bold 7.2px ${FONT_STACK}`;
  const sigLine = fitText(
    ctx,
    `${holdPrefix}: ${chargeName}${activeHero.chargeMove?.desc ? ` \u2014 ${activeHero.chargeMove.desc}` : ''}`,
    textMaxW
  );
  drawOutlinedText(ctx, sigLine, 53, 239, '#34d399', '#020617', 'left', 'top', 1.2);

  ctx.font = `6.8px ${FONT_STACK}`;
  drawOutlinedText(ctx, fitText(ctx, styleLine, textMaxW), 53, 250, '#cbd5e1', '#020617', 'left', 'top', 1);

  ctx.font = `bold 7px ${FONT_STACK}`;
  drawOutlinedText(ctx, 'MAX ORBS', GAME_W - 18, 231, '#7dd3fc', '#020617', 'right', 'top', 1);
  for (let o = 0; o < maxOrbs; o++) {
    drawOrbIcon(ctx, rightOrbCenterX - (maxOrbs - 1 - o) * orbStep, 248, 3.2, true, time * 4 + o);
  }

  ctx.restore();
}

// ============================================================================
// 3. TACTICAL MULTIVERSE ROUTE MAP SCREEN (Golden Axe Intermission Map)
// ============================================================================
export function drawMapScreen(ctx, state, time = 0) {
  ctx.save();

  ctx.fillStyle = '#070b12';
  ctx.fillRect(0, 0, GAME_W, GAME_H);

  const mapX = 14;
  const mapY = 28;
  const mapW = GAME_W - 28;
  const mapH = 158;

  const mapImg = getAsset('map_bg');
  if (mapImg) {
    drawImageCover(ctx, mapImg, mapX, mapY, mapW, mapH);
    // Subtle dark contrast scrim so route path, pins & labels stay razor-sharp
    ctx.fillStyle = 'rgba(6, 10, 18, 0.42)';
    ctx.fillRect(mapX, mapY, mapW, mapH);
  } else {
    const parch = ctx.createLinearGradient(mapX, mapY, mapX, mapY + mapH);
    parch.addColorStop(0, '#272017');
    parch.addColorStop(0.5, '#1e1a14');
    parch.addColorStop(1, '#14171c');
    ctx.fillStyle = parch;
    ctx.fillRect(mapX, mapY, mapW, mapH);
  }

  ctx.strokeStyle = 'rgba(245, 158, 11, 0.10)';
  ctx.lineWidth = 1;
  for (let gx = mapX + 24; gx < mapX + mapW; gx += 28) {
    ctx.beginPath();
    ctx.moveTo(gx, mapY);
    ctx.lineTo(gx, mapY + mapH);
    ctx.stroke();
  }
  for (let gy = mapY + 22; gy < mapY + mapH; gy += 24) {
    ctx.beginPath();
    ctx.moveTo(mapX, gy);
    ctx.lineTo(mapX + mapW, gy);
    ctx.stroke();
  }

  const stageIdx = Math.max(0, Math.min((STAGES?.length || 4) - 1, state?.stageIndex ?? 0));
  const stagesList = Array.isArray(STAGES) && STAGES.length > 0 ? STAGES : [
    { name: 'NEW YORK INCURSION', subtitle: 'Plasma Cannon', earth: 'Earth-616', mapPos: FALLBACK_MAP_POS[0] },
    { name: 'X-MANSION RUINS', subtitle: 'Sentinel Siege', earth: 'Earth-10005', mapPos: FALLBACK_MAP_POS[1] },
    { name: 'LATVERIAN CITADEL', subtitle: 'Collection Vault', earth: 'Earth-828', mapPos: FALLBACK_MAP_POS[2] },
    { name: 'END OF TIME', subtitle: 'Yggdrasil Throne', earth: 'Yggdrasil', mapPos: FALLBACK_MAP_POS[3] },
  ];

  const nodes = stagesList.map((st, i) => {
    const raw = st.mapPos || FALLBACK_MAP_POS[i % FALLBACK_MAP_POS.length];
    return {
      x: Math.max(mapX + 46, Math.min(mapX + mapW - 46, raw.x)),
      y: Math.max(mapY + 38, Math.min(mapY + mapH - 36, raw.y)),
      stage: st,
    };
  });

  const realmColors = [
    'rgba(59, 130, 246, 0.20)',
    'rgba(234, 179, 8, 0.18)',
    'rgba(16, 185, 129, 0.20)',
    'rgba(168, 85, 247, 0.24)',
  ];
  nodes.forEach((n, i) => {
    ctx.fillStyle = realmColors[i % realmColors.length];
    ctx.beginPath();
    ctx.ellipse(n.x, n.y, 44, 24, i % 2 === 0 ? -0.15 : 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.24)';
    ctx.lineWidth = 1;
    ctx.stroke();
  });

  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 2;
  ctx.strokeRect(mapX, mapY, mapW, mapH);
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 1;
  ctx.strokeRect(mapX + 2.5, mapY + 2.5, mapW - 5, mapH - 5);

  // Compass rose in bottom-left of map
  const compX = mapX + 26;
  const compY = mapY + mapH - 22;
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
  ctx.beginPath();
  ctx.arc(compX, compY, 10, 0, Math.PI * 2);
  ctx.moveTo(compX, compY - 13);
  ctx.lineTo(compX, compY + 13);
  ctx.moveTo(compX - 13, compY);
  ctx.lineTo(compX + 13, compY);
  ctx.stroke();
  ctx.font = `bold 6px ${FONT_STACK}`;
  drawOutlinedText(ctx, 'N', compX, compY - 19, '#fde047', '#000', 'center', 'top', 1);

  // Route path segments
  for (let i = 0; i < nodes.length - 1; i++) {
    const a = nodes[i];
    const b = nodes[i + 1];
    const isCompleted = i < stageIdx - 1;
    const isActiveSeg = i === stageIdx - 1;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    if (isCompleted) {
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1;
      ctx.stroke();
    } else if (isActiveSeg) {
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.25)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      const progress = Math.min(1, ((state?.mapTimer != null ? (2.8 - state.mapTimer) / 1.4 : (time % 2) / 1.5)));
      const clamped = Math.max(0.15, Math.min(1, progress));
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(a.x + (b.x - a.x) * clamped, a.y + (b.y - a.y) * clamped);
      ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
    }
    ctx.restore();
  }

  const heroId = state?.hero?.id || HERO_IDS[state?.selectedHeroIndex ?? 0] || 'cap';
  nodes.forEach((n, i) => {
    const cleared = i < stageIdx;
    const current = i === stageIdx;

    if (current) {
      const rPulse = 12 + Math.sin(time * 7) * 3;
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(n.x, n.y, rPulse, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = 'rgba(16, 185, 129, 0.35)';
      ctx.beginPath();
      ctx.arc(n.x, n.y, 9, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = cleared ? '#10b981' : current ? '#facc15' : i === 3 ? '#7f1d1d' : '#1e293b';
    ctx.beginPath();
    ctx.arc(n.x, n.y, current ? 7 : 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = current ? '#ffffff' : cleared ? '#a7f3d0' : '#64748b';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.font = `bold 8px ${FONT_STACK}`;
    drawOutlinedText(
      ctx,
      cleared ? '\u2713' : String(i + 1),
      n.x,
      n.y,
      cleared ? '#022c22' : current ? '#04120c' : '#e2e8f0',
      'transparent',
      'center',
      'middle',
      0
    );

    if (current) {
      const bob = Math.round(Math.sin(time * 6) * 2);
      drawSafePortrait(ctx, heroId, Math.round(n.x - 10), Math.round(n.y - 34 + bob), 20);
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(n.x, n.y - 10 + bob);
      ctx.lineTo(n.x - 4, n.y - 14 + bob);
      ctx.lineTo(n.x + 4, n.y - 14 + bob);
      ctx.closePath();
      ctx.fill();
    } else if (i === 3) {
      ctx.font = `bold 7px ${FONT_STACK}`;
      drawOutlinedText(ctx, 'DOOM', n.x, n.y - 18, '#34d399', '#020617', 'center', 'top', 1.5);
    }

    // Clean non-truncated realm labels with subtle dark backing scrim for razor-sharp contrast over map_bg
    const mapLabel = MAP_SHORT_LABELS[i] || {
      top: (n.stage.earth || `REALM ${i + 1}`).toUpperCase(),
      bottom: (n.stage.name || '').split('\u2014')[0].trim().toUpperCase(),
    };
    const topLbl = mapLabel.top;
    const botLbl = mapLabel.bottom !== topLbl ? mapLabel.bottom : '';

    ctx.fillStyle = 'rgba(4, 8, 16, 0.68)';
    ctx.fillRect(Math.round(n.x - 36), Math.round(n.y + 9), 72, botLbl ? 21 : 11);

    ctx.font = `bold 7.5px ${FONT_STACK}`;
    drawOutlinedText(
      ctx,
      topLbl,
      n.x,
      n.y + 11,
      current ? '#fde047' : cleared ? '#6ee7b7' : '#e2e8f0',
      '#020617',
      'center',
      'top',
      1.8
    );
    if (botLbl) {
      ctx.font = `bold 7px ${FONT_STACK}`;
      drawOutlinedText(
        ctx,
        botLbl,
        n.x,
        n.y + 21,
        current ? '#ffffff' : cleared ? '#a7f3d0' : '#cbd5e1',
        '#020617',
        'center',
        'top',
        1.5
      );
    }
  });

  // Top Header Bar
  drawPanel(ctx, 0, 0, GAME_W, 24, 'rgba(6, 10, 18, 0.95)', '#b45309', '#facc15');
  ctx.font = `bold 11px ${FONT_STACK}`;
  drawOutlinedText(ctx, 'TACTICAL MULTIVERSE ROUTE MAP', 14, 6, '#fde047', '#020617', 'left', 'top', 2);
  ctx.font = `bold 9px ${FONT_STACK}`;
  drawOutlinedText(ctx, `STAGE ${stageIdx + 1} / ${stagesList.length}`, GAME_W - 14, 7, '#34d399', '#020617', 'right', 'top', 1.5);

  // Bottom Mission Briefing Box
  const curStage = stagesList[stageIdx] || stagesList[0];
  drawPanel(ctx, 14, 192, GAME_W - 28, 68, 'rgba(8, 14, 24, 0.95)', '#10b981', '#fde047');
  drawSafePortrait(ctx, heroId, 22, 200, 34);

  const stEarth = (curStage.earth || 'MULTIVERSE').toUpperCase();
  const stName = (curStage.name || '').toUpperCase();
  const stHeading = stName && stName !== stEarth
    ? `STAGE ${stageIdx + 1}: ${stEarth} \u2014 ${stName}`
    : `STAGE ${stageIdx + 1}: ${stEarth}`;

  ctx.font = `bold 9px ${FONT_STACK}`;
  drawOutlinedText(
    ctx,
    fitText(ctx, stHeading, GAME_W - 92),
    64,
    199,
    '#fde047',
    '#020617',
    'left',
    'top',
    1.8
  );

  ctx.font = `bold 8px ${FONT_STACK}`;
  drawOutlinedText(
    ctx,
    fitText(ctx, `SECTOR: ${(curStage.subtitle || 'INCURSION ZONE').toUpperCase()}`, GAME_W - 92),
    64,
    213,
    '#34d399',
    '#020617',
    'left',
    'top',
    1.2
  );

  ctx.font = `8px ${FONT_STACK}`;
  const objText = STAGE_OBJECTIVES[stageIdx] || "DEFEAT DOCTOR DOOM'S FORCES";
  drawOutlinedText(ctx, `OBJECTIVE: ${objText}`, 64, 226, '#e2e8f0', '#020617', 'left', 'top', 1.2);

  const mapMode = getInputMode(state);
  const deployPrompt =
    mapMode === 'touch'
      ? 'TAP TO DEPLOY \u25B6'
      : mapMode === 'gamepad'
        ? 'PRESS A TO DEPLOY \u25B6'
        : 'PRESS ENTER OR Z TO DEPLOY \u25B6';
  ctx.save();
  ctx.globalAlpha = 0.6 + 0.4 * Math.abs(Math.sin(time * 4));
  ctx.font = `bold 8px ${FONT_STACK}`;
  drawOutlinedText(ctx, deployPrompt, GAME_W - 22, 245, '#fef08a', '#020617', 'right', 'top', 1.5);
  ctx.restore();

  ctx.restore();
}

// ============================================================================
// 4. IN-GAME ARCADE HUD
// ============================================================================
export function drawHud(ctx, state, time = 0) {
  if (!state) return;
  ctx.save();

  const hero = state.hero;
  const heroDef = getHeroDef(hero?.id);
  const stageIdx = state.stageIndex ?? 0;
  const stageDef = (Array.isArray(STAGES) && STAGES[stageIdx]) ? STAGES[stageIdx] : { earth: `STAGE ${stageIdx + 1}`, name: '' };

  // Subtle top translucent HUD strip
  const barGrad = ctx.createLinearGradient(0, 0, 0, 42);
  barGrad.addColorStop(0, 'rgba(4, 8, 16, 0.90)');
  barGrad.addColorStop(0.82, 'rgba(7, 13, 24, 0.72)');
  barGrad.addColorStop(1, 'rgba(7, 13, 24, 0)');
  ctx.fillStyle = barGrad;
  ctx.fillRect(0, 0, GAME_W, 42);

  // ---- TOP LEFT: Hero Portrait, Segmented Golden Axe HP, Lives, Cosmic Magic Orbs ----
  if (hero) {
    drawSafePortrait(ctx, hero.id, 6, 4, 30);

    ctx.font = `bold 8px ${FONT_STACK}`;
    drawOutlinedText(ctx, heroDef.name.toUpperCase(), 40, 4, '#f8fafc', '#020617', 'left', 'top', 1.8);

    const lives = Math.max(0, hero.lives ?? 3);
    drawOutlinedText(ctx, `\u2665x${lives}`, 142, 4, lives <= 1 ? '#f87171' : '#fde047', '#020617', 'right', 'top', 1.8);

    // Segmented Golden Axe HP Blocks
    const maxHp = Math.max(1, hero.maxHp || heroDef.maxHp || 100);
    const curHp = Math.max(0, Math.min(maxHp, hero.hp ?? maxHp));
    const segments = Math.max(3, hero.hpSegments || heroDef.hpSegments || 5);
    const hpPerSeg = maxHp / segments;
    const lowHp = curHp / maxHp <= 0.25;
    const totalW = 102;
    const segGap = 2;
    const segW = Math.floor((totalW - segGap * (segments - 1)) / segments);
    const hpY = 14;
    const hpH = 9;

    for (let s = 0; s < segments; s++) {
      const sx = 40 + s * (segW + segGap);
      const segMin = s * hpPerSeg;
      const fillFrac = Math.max(0, Math.min(1, (curHp - segMin) / hpPerSeg));

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(sx, hpY, segW, hpH);

      if (fillFrac > 0) {
        const fw = Math.max(1, Math.round((segW - 2) * fillFrac));
        const blinkLow = lowHp && Math.sin(time * 14) > 0;
        const fillColor = blinkLow ? '#ffffff' : lowHp ? '#ef4444' : curHp / maxHp <= 0.5 ? '#f59e0b' : '#10b981';
        const topHighlight = blinkLow ? '#fef08a' : lowHp ? '#fca5a5' : curHp / maxHp <= 0.5 ? '#fde047' : '#6ee7b7';
        ctx.fillStyle = fillColor;
        ctx.fillRect(sx + 1, hpY + 1, fw, hpH - 2);
        ctx.fillStyle = topHighlight;
        ctx.fillRect(sx + 1, hpY + 1, fw, 2);
      }

      ctx.strokeStyle = lowHp ? '#f87171' : '#94a3b8';
      ctx.lineWidth = 1;
      ctx.strokeRect(sx + 0.5, hpY + 0.5, segW - 1, hpH - 1);
    }

    // Cosmic Power Orbs (Golden Axe Magic Pot Slots)
    const maxOrbs = hero.maxOrbs || heroDef.maxOrbs || 6;
    const curOrbs = Math.max(0, Math.min(maxOrbs, hero.orbs ?? 0));
    const orbY = 31;
    for (let o = 0; o < maxOrbs; o++) {
      drawOrbIcon(ctx, 45 + o * 12, orbY, 3.8, o < curOrbs, time * 5 + o * 0.7);
    }

    if (curOrbs > 0) {
      const magLabel = curOrbs >= maxOrbs ? 'MAX!' : `LV.${curOrbs}`;
      const magColor = curOrbs >= maxOrbs && Math.sin(time * 10) > 0 ? '#fef08a' : '#38bdf8';
      ctx.font = `bold 7px ${FONT_STACK}`;
      drawOutlinedText(ctx, magLabel, 45 + maxOrbs * 12 + 4, 27, magColor, '#020617', 'left', 'top', 1.5);
    }

    // Subtle Hold-Z Signature Charge Gauge beneath orb row when charging
    if ((hero.chargeRatio || 0) > 0.08 && !hero.mount) {
      const cRatio = Math.max(0, Math.min(1, hero.chargeRatio));
      const ready = cRatio >= 0.99;
      const accent = HERO_CALLOUT_COLORS[hero.id] || '#fde047';
      ctx.fillStyle = 'rgba(6, 12, 22, 0.85)';
      ctx.fillRect(40, 38, 102, 4);
      ctx.fillStyle = ready && Math.sin(time * 18) > 0 ? '#ffffff' : accent;
      ctx.fillRect(41, 39, Math.round(100 * cRatio), 2);
    }

    // Mount HP Bar when riding a Bizarrian mount (concise non-truncated arcade name)
    if (hero.mount) {
      const mount = hero.mount;
      const mountKey = mount.id || mount.type;
      const mDef = (MOUNTS && MOUNTS[mountKey]) || { name: 'MOUNT', hp: 3 };
      const mMax = Math.max(1, mount.maxHp || mDef.hp || 3);
      const mHp = Math.max(0, mount.hp ?? mMax);
      const mLabel = MOUNT_SHORT_NAMES[mountKey] || (mDef.name || 'MOUNT').toUpperCase();

      const pipStart = 76;
      const boxW = Math.max(132, pipStart + mMax * 16 + 4);
      drawPanel(ctx, 6, 40, boxW, 15, 'rgba(6, 20, 28, 0.90)', '#38bdf8', null);
      ctx.font = `bold 7.5px ${FONT_STACK}`;
      drawOutlinedText(ctx, fitText(ctx, mLabel, pipStart - 12), 10, 44, '#7dd3fc', '#020617', 'left', 'top', 1.2);

      for (let i = 0; i < mMax; i++) {
        const px = 6 + pipStart + i * 15;
        ctx.fillStyle = i < mHp ? '#facc15' : '#1e293b';
        ctx.fillRect(px, 44, 12, 6);
        ctx.strokeStyle = '#020617';
        ctx.strokeRect(px + 0.5, 44.5, 11, 5);
      }
    }
  }

  // ---- TOP CENTER: Score, High Score & Stage Badge ----
  ctx.font = `bold 7px ${FONT_STACK}`;
  drawOutlinedText(ctx, 'SCORE', 210, 3, '#94a3b8', '#020617', 'center', 'top', 1.2);
  ctx.font = `bold 10px ${FONT_STACK}`;
  drawOutlinedText(ctx, padScore(state.score), 210, 11, '#f8fafc', '#020617', 'center', 'top', 2);

  ctx.font = `bold 7px ${FONT_STACK}`;
  drawOutlinedText(ctx, 'HI-SCORE', 282, 3, '#fde047', '#020617', 'center', 'top', 1.2);
  ctx.font = `bold 10px ${FONT_STACK}`;
  drawOutlinedText(ctx, padScore(Math.max(state.highScore || 0, state.score || 0)), 282, 11, '#fef08a', '#020617', 'center', 'top', 2);

  const stBadge = `ST.${stageIdx + 1} \u2022 ${(stageDef.earth || 'MULTIVERSE').toUpperCase()}`;
  drawPanel(ctx, 186, 24, 120, 12, 'rgba(6, 78, 59, 0.78)', '#10b981', null);
  ctx.font = `bold 7px ${FONT_STACK}`;
  drawOutlinedText(ctx, stBadge, 246, 27, '#ecfdf5', '#020617', 'center', 'top', 1.2);

  // ---- TOP RIGHT: Active Target Enemy HP Bar & Combo Counter ----
  const target = state.activeTarget;
  if (target && !target.boss && target.hp > 0) {
    const tMax = Math.max(1, target.maxHp || 40);
    const tRatio = Math.max(0, Math.min(1, target.hp / tMax));
    const tx = GAME_W - 134;
    const ty = 5;

    drawPanel(ctx, tx, ty, 128, 22, 'rgba(15, 12, 22, 0.85)', '#f97316', null);
    ctx.font = `bold 7px ${FONT_STACK}`;
    drawOutlinedText(ctx, (target.name || target.id || 'ENEMY').toUpperCase().slice(0, 18), tx + 5, ty + 3, '#fed7aa', '#020617', 'left', 'top', 1.2);

    ctx.fillStyle = '#1c1917';
    ctx.fillRect(tx + 5, ty + 13, 118, 5);
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(tx + 5, ty + 13, Math.round(118 * tRatio), 5);
    ctx.fillStyle = '#fdba74';
    ctx.fillRect(tx + 5, ty + 13, Math.round(118 * tRatio), 1.5);
  } else {
    ctx.font = `bold 8px ${FONT_STACK}`;
    drawOutlinedText(ctx, `CREDITS ${String(state.credits ?? 3).padStart(2, '0')}`, GAME_W - 10, 6, '#34d399', '#020617', 'right', 'top', 1.5);
  }

  // Combo Counter Badge
  const comboActive = (state.comboCount || 0) >= 2 && (state.comboTimer || 0) > 0;
  if (comboActive) {
    const pulse = 1 + Math.min(0.18, (state.comboCount || 0) * 0.015) * Math.abs(Math.sin(time * 12));
    const cx = GAME_W - 54;
    const cy = 44;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(pulse, pulse);
    drawPanel(ctx, -44, -10, 88, 22, 'rgba(124, 45, 18, 0.88)', '#facc15', '#fef08a');
    ctx.font = `900 10px ${FONT_STACK}`;
    drawOutlinedText(ctx, `${state.comboCount} HIT!`, 0, -7, '#fef08a', '#020617', 'center', 'top', 2);
    const cFrac = Math.max(0, Math.min(1, (state.comboTimer || 0) / 2.2));
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-38, 6, 76, 3);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(-38, 6, Math.round(76 * cFrac), 3);
    ctx.restore();
  }

  // Signature Move / Finisher Callout Badge near Combo Counter (zero overlap with messageBanner or GO! arrow)
  const bannerActive = Boolean(state.messageBanner && (state.messageTimer ?? 0) > 0);
  const calloutTimer = state.moveCalloutTimer ?? (state.moveCallout ? 1 : 0);
  if (state.moveCallout && calloutTimer > 0) {
    const callText = String(state.moveCallout).toUpperCase();
    const accent = HERO_CALLOUT_COLORS[hero?.id] || '#34d399';
    const alpha = Math.min(1, calloutTimer * 3.2);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `900 7.5px ${FONT_STACK}`;
    const pillW = Math.min(168, Math.max(92, Math.ceil(ctx.measureText(callText).width) + 16));
    const pillH = 15;
    const pillX = GAME_W - 10 - pillW;
    let pillY = comboActive ? 59 : 34;
    if (bannerActive || (state.showGoArrow && pillY >= 46)) {
      pillY = 92;
    }
    drawPanel(ctx, pillX, pillY, pillW, pillH, 'rgba(7, 13, 24, 0.92)', accent, '#fef9c3');
    drawOutlinedText(ctx, fitText(ctx, callText, pillW - 10), pillX + pillW / 2, pillY + 4, '#fef08a', '#020617', 'center', 'top', 1.6);
    ctx.restore();
  }

  // ---- BOSS HP BAR + 26x26 FRAMED BOSS PORTRAIT (Bottom Strip, zero overlap) ----
  const boss = state.boss;
  if (boss && boss.hp > 0) {
    const bDef = (BOSSES && BOSSES[boss.id]) || {};
    const bMax = Math.max(1, boss.maxHp || bDef.maxHp || 300);
    const bHp = Math.max(0, Math.min(bMax, boss.hp));
    const ratio = bHp / bMax;

    const isGodDoom = boss.id === 'doctor_doom' && boss.phase === 3;
    const borderCol = isGodDoom ? '#fde047' : '#10b981';

    const portraitSize = 26;
    const px = 38;
    const py = 241;
    const bx = px + portraitSize + 3; // 67
    const by = 247;
    const bw = GAME_W - bx - 38; // 375
    const bh = 20;

    drawSafeBossPortrait(ctx, boss.id, boss.phase || 1, px, py, portraitSize, borderCol);
    drawPanel(ctx, bx, by, bw, bh, 'rgba(6, 10, 18, 0.92)', borderCol, isGodDoom ? '#ffffff' : '#34d399');

    let bLabel = (boss.name || bDef.name || boss.id || 'BOSS').toUpperCase();
    if (boss.id === 'doctor_doom') {
      if (boss.phase === 3) bLabel = 'GOD EMPEROR DOOM';
      else if (boss.phase === 2) bLabel = 'DOCTOR DOOM \u2022 WORLD HEART';
      else bLabel = 'DOCTOR DOOM \u2022 SOVEREIGN';
    } else if (boss.id === 'haazareth_coven' && boss.activeWitch) {
      bLabel = `HAAZARETH COVEN [${String(boss.activeWitch).toUpperCase()}]`;
    }

    ctx.font = `bold 8px ${FONT_STACK}`;
    drawOutlinedText(ctx, bLabel, bx + 6, by + 2, isGodDoom ? '#fef08a' : '#f8fafc', '#020617', 'left', 'top', 1.5);

    // Multi-phase diamond pips
    const totalPhases = boss.id === 'doctor_doom' || boss.id === 'haazareth_coven'
      ? 3
      : (Array.isArray(bDef.phases) && bDef.phases.length > 1 ? bDef.phases.length : 2);
    const currentPhase = boss.phase || 1;
    const remainingPips = Math.max(1, totalPhases - currentPhase + 1);
    for (let p = 0; p < totalPhases; p++) {
      const px = bx + bw - 10 - (totalPhases - 1 - p) * 10;
      const py = by + 5;
      const lit = p < remainingPips;
      ctx.fillStyle = lit ? (isGodDoom ? '#fde047' : '#ef4444') : '#1e293b';
      ctx.beginPath();
      ctx.moveTo(px, py - 3);
      ctx.lineTo(px + 3, py);
      ctx.lineTo(px, py + 3);
      ctx.lineTo(px - 3, py);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = lit ? '#fef08a' : '#475569';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }

    // Boss HP Fill Bar
    const barX = bx + 6;
    const barY = by + 11;
    const barW = bw - 12;
    const barH = 6;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(barX, barY, barW, barH);

    const fillW = Math.round(barW * ratio);
    const hpGrad = ctx.createLinearGradient(barX, barY, barX + barW, barY);
    if (isGodDoom) {
      hpGrad.addColorStop(0, '#f59e0b');
      hpGrad.addColorStop(0.5, '#fde047');
      hpGrad.addColorStop(1, '#34d399');
    } else {
      hpGrad.addColorStop(0, '#991b1b');
      hpGrad.addColorStop(0.55, '#ef4444');
      hpGrad.addColorStop(1, '#f97316');
    }
    ctx.fillStyle = hpGrad;
    ctx.fillRect(barX, barY, fillW, barH);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(barX, barY, fillW, 2);

    const notches = boss.id === 'doctor_doom' ? [0.30, 0.65] : boss.id === 'haazareth_coven' ? [0.33, 0.66] : [0.5];
    ctx.fillStyle = '#020617';
    for (const frac of notches) {
      ctx.fillRect(Math.round(barX + barW * frac), barY, 1, barH);
    }
  }

  // ---- ICONIC FLASHING GOLDEN "GO! ->" ARROW ----
  if (state.showGoArrow && Math.sin(time * 11) > -0.35) {
    const bounce = Math.round(Math.sin(time * 9) * 4);
    const gx = GAME_W - 64 + bounce;
    const gy = 68;

    ctx.save();
    const arrowGrad = ctx.createLinearGradient(gx, gy - 14, gx, gy + 14);
    arrowGrad.addColorStop(0, '#fef9c3');
    arrowGrad.addColorStop(0.45, '#facc15');
    arrowGrad.addColorStop(1, '#ea580c');

    ctx.beginPath();
    ctx.moveTo(gx, gy - 8);
    ctx.lineTo(gx + 30, gy - 8);
    ctx.lineTo(gx + 30, gy - 15);
    ctx.lineTo(gx + 52, gy);
    ctx.lineTo(gx + 30, gy + 15);
    ctx.lineTo(gx + 30, gy + 8);
    ctx.lineTo(gx, gy + 8);
    ctx.closePath();

    ctx.lineWidth = 3;
    ctx.strokeStyle = '#020617';
    ctx.stroke();
    ctx.fillStyle = arrowGrad;
    ctx.fill();

    ctx.font = `900 10px ${FONT_STACK}`;
    drawOutlinedText(ctx, 'GO!', gx + 19, gy - 5, '#04120c', '#fef9c3', 'center', 'top', 1);
    ctx.restore();
  }

  // ---- BRIEF MESSAGE BANNER CALLOUTS ----
  if (state.messageBanner && (state.messageTimer ?? 0) > 0) {
    const alpha = Math.min(1, state.messageTimer * 2.5);
    ctx.save();
    ctx.globalAlpha = alpha;
    const text = String(state.messageBanner).toUpperCase();
    const isBossAlert = text.includes('BOSS') || text.includes('DOOM') || text.includes('EMPEROR');

    const bannerW = Math.min(GAME_W - 40, Math.max(210, text.length * 10 + 36));
    const bx = Math.round((GAME_W - bannerW) / 2);
    const by = 62;

    drawPanel(
      ctx,
      bx,
      by,
      bannerW,
      24,
      isBossAlert ? 'rgba(69, 10, 10, 0.88)' : 'rgba(6, 40, 32, 0.88)',
      isBossAlert ? '#fde047' : '#34d399',
      '#fef08a'
    );
    ctx.font = `900 11px ${FONT_STACK}`;
    drawOutlinedText(
      ctx,
      text,
      GAME_W / 2,
      by + 6,
      isBossAlert ? '#fef08a' : '#ecfdf5',
      '#020617',
      'center',
      'top',
      2.5
    );
    ctx.restore();
  }

  ctx.restore();
}

// ============================================================================
// 5. BONUS ROUND HUD (Golden Axe Nexus Campfire Thief-Imp Round)
// ============================================================================
export function drawBonusHud(ctx, state, time = 0) {
  if (!state) return;
  ctx.save();

  ctx.fillStyle = 'rgba(6, 10, 18, 0.84)';
  ctx.fillRect(0, 0, GAME_W, 42);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(0, 41, GAME_W, 1);

  const hero = state.hero;
  if (hero) {
    drawSafePortrait(ctx, hero.id, 6, 5, 30);
    const maxOrbs = hero.maxOrbs || 6;
    const curOrbs = Math.max(0, Math.min(maxOrbs, hero.orbs ?? 0));
    ctx.font = `bold 7px ${FONT_STACK}`;
    drawOutlinedText(ctx, 'STOCK', 42, 6, '#94a3b8', '#020617', 'left', 'top', 1);
    for (let o = 0; o < maxOrbs; o++) {
      drawOrbIcon(ctx, 45 + o * 10, 22, 3.2, o < curOrbs, time * 5 + o);
    }
    const hpRatio = Math.max(0, Math.min(1, (hero.hp ?? 100) / Math.max(1, hero.maxHp || 100)));
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(42, 30, 62, 5);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(42, 30, Math.round(62 * hpRatio), 5);
  }

  ctx.font = `900 10px ${FONT_STACK}`;
  drawOutlinedText(ctx, '\u2605 NEXUS CAMPFIRE BONUS \u2605', GAME_W / 2, 5, '#fde047', '#020617', 'center', 'top', 2);
  ctx.font = `bold 7.5px ${FONT_STACK}`;
  drawOutlinedText(ctx, 'KICK THE COURIER-IMPS FOR ORBS & FOOD!', GAME_W / 2, 19, '#34d399', '#020617', 'center', 'top', 1.5);

  const orbsGot = state.bonusOrbs ?? 0;
  const foodGot = state.bonusFood ?? 0;
  drawOrbIcon(ctx, GAME_W / 2 - 46, 33, 3.5, true, time * 6);
  ctx.font = `bold 8px ${FONT_STACK}`;
  drawOutlinedText(ctx, `x${orbsGot}`, GAME_W / 2 - 38, 29, '#7dd3fc', '#020617', 'left', 'top', 1.5);

  drawFoodIcon(ctx, GAME_W / 2 + 16, 33);
  drawOutlinedText(ctx, `x${foodGot}`, GAME_W / 2 + 25, 29, '#fdba74', '#020617', 'left', 'top', 1.5);

  const rem = Math.max(0, Math.ceil(state.bonusTimer ?? 0));
  const urgent = rem <= 4;
  drawPanel(
    ctx,
    GAME_W - 76,
    5,
    68,
    30,
    urgent && Math.sin(time * 14) > 0 ? 'rgba(153, 27, 27, 0.92)' : 'rgba(15, 23, 42, 0.92)',
    urgent ? '#f87171' : '#facc15',
    null
  );
  ctx.font = `bold 7px ${FONT_STACK}`;
  drawOutlinedText(ctx, 'TIME', GAME_W - 42, 8, '#cbd5e1', '#020617', 'center', 'top', 1);
  ctx.font = `900 14px ${FONT_STACK}`;
  drawOutlinedText(ctx, String(rem).padStart(2, '0'), GAME_W - 42, 17, urgent ? '#fef08a' : '#34d399', '#020617', 'center', 'top', 2);

  ctx.restore();
}

// ============================================================================
// 6. OVERLAY SCREENS (PAUSED, STAGE_CLEAR, CONTINUE, GAME_OVER, VICTORY)
// ============================================================================
function computeHeroRating(state) {
  const score = state?.score || 0;
  const kos = state?.stats?.kos || 0;
  const maxCombo = state?.stats?.maxCombo || 0;
  const creditsLeft = state?.credits ?? 3;
  const points = score / 500 + kos * 2 + maxCombo * 3 + creditsLeft * 15;
  if (points >= 150) return { grade: 'S', title: "EARTH'S MIGHTIEST LEGEND", color: '#fde047' };
  if (points >= 105) return { grade: 'A', title: 'MULTIVERSE CHAMPION', color: '#34d399' };
  if (points >= 65) return { grade: 'B', title: 'AVENGERS VANGUARD', color: '#38bdf8' };
  return { grade: 'C', title: 'INCURSION SURVIVOR', color: '#fb923c' };
}

export function drawOverlayScreen(ctx, state, time = 0) {
  if (!state) return;
  const screen = state.screen;
  ctx.save();

  // ---- PAUSED ----
  if (screen === STATES.PAUSED) {
    ctx.fillStyle = 'rgba(4, 8, 16, 0.72)';
    ctx.fillRect(0, 0, GAME_W, GAME_H);

    drawPanel(ctx, GAME_W / 2 - 124, 68, 248, 132, 'rgba(9, 15, 26, 0.96)', '#10b981', '#fde047');
    ctx.font = `900 20px ${FONT_STACK}`;
    drawOutlinedText(ctx, 'PAUSED', GAME_W / 2, 82, '#fde047', '#020617', 'center', 'top', 3);

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(GAME_W / 2 - 96, 110, 192, 1);

    const ovMode = getInputMode(state);
    const pauseCtrl1 =
      ovMode === 'touch'
        ? 'STICK: MOVE/RIM-DASH  |  ATK (HOLD SIG)  |  JUMP'
        : ovMode === 'gamepad'
          ? 'X: ATK  A: JUMP  B: MAGIC  Y: SWEEP'
          : 'Z: ATK  X: JUMP  C: MAGIC  V: SWEEP';
    const pauseCtrl2 =
      ovMode === 'touch'
        ? 'MAGIC: ULTIMATE  |  SWEEP: 360  |  GEAR: HUD OPTIONS'
        : ovMode === 'gamepad'
          ? 'RB/LB: DASH  |  HOLD X: SIGNATURE  |  AIR DOWN+X: PLUNGE'
          : '2x L/R OR SHIFT: DASH  |  AIR DOWN+Z: PLUNGE';
    const resumePrompt =
      ovMode === 'touch'
        ? 'TAP RESUME TO CONTINUE'
        : ovMode === 'gamepad'
          ? 'PRESS START TO RESUME'
          : 'PRESS P OR ESC TO RESUME';

    ctx.font = `bold 9px ${FONT_STACK}`;
    drawOutlinedText(ctx, `SCORE: ${padScore(state.score)}   STAGE: ${(state.stageIndex ?? 0) + 1}`, GAME_W / 2, 120, '#e2e8f0', '#020617', 'center', 'top', 1.5);
    ctx.font = `8px ${FONT_STACK}`;
    drawOutlinedText(ctx, pauseCtrl1, GAME_W / 2, 140, '#94a3b8', '#020617', 'center', 'top', 1);
    drawOutlinedText(ctx, pauseCtrl2, GAME_W / 2, 154, '#94a3b8', '#020617', 'center', 'top', 1);

    if (Math.sin(time * 5) > -0.45) {
      ctx.font = `bold 9px ${FONT_STACK}`;
      drawOutlinedText(ctx, resumePrompt, GAME_W / 2, 176, '#34d399', '#020617', 'center', 'top', 1.8);
    }
    ctx.restore();
    return;
  }

  // ---- STAGE CLEAR ----
  if (screen === STATES.STAGE_CLEAR) {
    ctx.fillStyle = 'rgba(4, 12, 14, 0.74)';
    ctx.fillRect(0, 0, GAME_W, GAME_H);

    const stageIdx = state.stageIndex ?? 0;
    const stageDef = (Array.isArray(STAGES) && STAGES[stageIdx]) || { name: `STAGE ${stageIdx + 1}`, earth: 'MULTIVERSE' };
    const hero = state.hero;
    const hpBonus = Math.round(((hero?.hp ?? 0) / Math.max(1, hero?.maxHp || 100)) * 2000);
    const orbBonus = (hero?.orbs ?? 0) * 500;
    const stageBonus = (stageIdx + 1) * 2500;

    drawPanel(ctx, 76, 40, GAME_W - 152, 188, 'rgba(8, 16, 24, 0.96)', '#fde047', '#34d399');

    ctx.font = `900 18px ${FONT_STACK}`;
    drawOutlinedText(ctx, `STAGE ${stageIdx + 1} CLEAR!`, GAME_W / 2, 52, '#fde047', '#020617', 'center', 'top', 3);

    ctx.font = `bold 9px ${FONT_STACK}`;
    drawOutlinedText(
      ctx,
      `${(stageDef.earth || '').toUpperCase()} \u2014 ${(stageDef.name || '').toUpperCase()}`,
      GAME_W / 2,
      76,
      '#34d399',
      '#020617',
      'center',
      'top',
      1.5
    );

    if (hero) {
      drawSafePortrait(ctx, hero.id, 94, 96, 36);
    }

    const rows = [
      ['STAGE CLEAR BONUS', `+${stageBonus}`],
      ['VITALITY BONUS', `+${hpBonus}`],
      ['COSMIC ORB BONUS', `+${orbBonus}`],
      ['TOTAL SCORE', padScore(state.score)],
    ];

    rows.forEach(([label, val], idx) => {
      const ry = 98 + idx * 18;
      const isTotal = idx === rows.length - 1;
      ctx.font = `bold ${isTotal ? 10 : 8.5}px ${FONT_STACK}`;
      drawOutlinedText(ctx, label, 142, ry, isTotal ? '#fef08a' : '#cbd5e1', '#020617', 'left', 'top', 1.5);
      drawOutlinedText(ctx, val, GAME_W - 94, ry, isTotal ? '#34d399' : '#f8fafc', '#020617', 'right', 'top', 1.5);
    });

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(94, 178, GAME_W - 188, 1);

    ctx.font = `bold 8.5px ${FONT_STACK}`;
    const nextMsg = stageIdx < 3 ? 'ENTERING NEXUS CAMPFIRE BONUS...' : 'FINAL REALITY RESTORED!';
    drawOutlinedText(ctx, nextMsg, GAME_W / 2, 190, '#7dd3fc', '#020617', 'center', 'top', 1.5);
    if (Math.sin(time * 6) > -0.4) {
      const m = getInputMode(state);
      const txt = m === 'touch' ? 'TAP TO PROCEED' : m === 'gamepad' ? 'PRESS A TO PROCEED' : 'PRESS ENTER OR Z TO PROCEED';
      ctx.font = `bold 8px ${FONT_STACK}`;
      drawOutlinedText(ctx, txt, GAME_W / 2, 208, '#fde047', '#020617', 'center', 'top', 1.5);
    }

    ctx.restore();
    return;
  }

  // ---- CONTINUE COUNTDOWN (9..0) ----
  if (screen === STATES.CONTINUE) {
    ctx.fillStyle = 'rgba(8, 4, 10, 0.84)';
    ctx.fillRect(0, 0, GAME_W, GAME_H);

    drawPanel(ctx, 88, 34, GAME_W - 176, 200, 'rgba(18, 9, 16, 0.96)', '#ef4444', '#facc15');

    ctx.font = `900 20px ${FONT_STACK}`;
    drawOutlinedText(ctx, 'CONTINUE?', GAME_W / 2, 46, '#fde047', '#020617', 'center', 'top', 3);

    const countVal = Math.max(0, Math.min(9, Math.ceil(state.continueTimer ?? 9)));
    const frac = (state.continueTimer ?? 9) % 1;
    const popScale = 1 + frac * 0.22;

    if (state.hero) {
      drawSafePortrait(ctx, state.hero.id, 106, 90, 42);
    }

    ctx.save();
    ctx.translate(GAME_W / 2 + 16, 114);
    ctx.scale(popScale, popScale);
    ctx.font = `900 54px ${FONT_STACK}`;
    const numGrad = ctx.createLinearGradient(0, -28, 0, 28);
    numGrad.addColorStop(0, '#fef9c3');
    numGrad.addColorStop(0.5, countVal <= 3 ? '#f87171' : '#facc15');
    numGrad.addColorStop(1, '#b91c1c');
    drawOutlinedText(ctx, String(countVal), 0, 0, numGrad, '#020617', 'center', 'middle', 5);
    ctx.restore();

    const credits = Math.max(0, state.credits ?? 0);
    ctx.font = `bold 10px ${FONT_STACK}`;
    drawOutlinedText(
      ctx,
      `CREDITS REMAINING: ${credits}`,
      GAME_W / 2,
      166,
      credits > 0 ? '#34d399' : '#f87171',
      '#020617',
      'center',
      'top',
      2
    );

    if (credits > 0) {
      if (Math.sin(time * 8) > -0.4) {
        const m = getInputMode(state);
        const txt = m === 'touch' ? 'TAP SCREEN TO CONTINUE' : m === 'gamepad' ? 'PRESS A OR START TO CONTINUE' : 'PRESS ENTER OR Z TO CONTINUE';
        drawPanel(ctx, 118, 190, GAME_W - 236, 26, 'rgba(6, 78, 59, 0.85)', '#fde047', null);
        ctx.font = `bold 9.5px ${FONT_STACK}`;
        drawOutlinedText(ctx, txt, GAME_W / 2, 198, '#fef08a', '#020617', 'center', 'top', 1.8);
      }
    } else {
      ctx.font = `bold 9px ${FONT_STACK}`;
      drawOutlinedText(ctx, 'NO CREDITS LEFT...', GAME_W / 2, 198, '#fca5a5', '#020617', 'center', 'top', 1.5);
    }

    ctx.restore();
    return;
  }

  // ---- GAME OVER ----
  if (screen === STATES.GAME_OVER) {
    const bg = ctx.createLinearGradient(0, 0, 0, GAME_H);
    bg.addColorStop(0, 'rgba(6, 12, 10, 0.92)');
    bg.addColorStop(0.5, 'rgba(18, 6, 10, 0.94)');
    bg.addColorStop(1, 'rgba(4, 6, 10, 0.97)');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, GAME_W, GAME_H);

    ctx.save();
    ctx.globalAlpha = 0.25;
    drawDoomMask(ctx, GAME_W / 2, 120, 1.8, false, time);
    ctx.restore();

    ctx.font = `900 34px ${FONT_STACK}`;
    const goGrad = ctx.createLinearGradient(0, 48, 0, 86);
    goGrad.addColorStop(0, '#fecaca');
    goGrad.addColorStop(0.5, '#ef4444');
    goGrad.addColorStop(1, '#7f1d1d');
    drawOutlinedText(ctx, 'GAME OVER', GAME_W / 2, 48, goGrad, '#020617', 'center', 'top', 4.5);

    ctx.font = `bold 9.5px ${FONT_STACK}`;
    drawOutlinedText(ctx, 'DOOM REIGNS SUPREME OVER THE MULTIVERSE...', GAME_W / 2, 92, '#34d399', '#020617', 'center', 'top', 2);

    drawPanel(ctx, 118, 118, GAME_W - 236, 78, 'rgba(8, 12, 20, 0.92)', '#ef4444', null);
    const stats = state.stats || {};
    const rows = [
      ['FINAL SCORE', padScore(state.score)],
      ['HIGH SCORE', padScore(Math.max(state.highScore || 0, state.score || 0))],
      ['FOES DEFEATED', String(stats.kos || 0)],
      ['MAX COMBO', `${stats.maxCombo || 0} HITS`],
    ];
    rows.forEach(([k, v], i) => {
      const y = 128 + i * 16;
      ctx.font = `bold 8.5px ${FONT_STACK}`;
      drawOutlinedText(ctx, k, 134, y, '#cbd5e1', '#020617', 'left', 'top', 1.2);
      drawOutlinedText(ctx, v, GAME_W - 134, y, i === 0 ? '#fde047' : '#f8fafc', '#020617', 'right', 'top', 1.2);
    });

    if (Math.sin(time * 5.5) > -0.45) {
      const m = getInputMode(state);
      const txt = m === 'touch' ? 'TAP TO RETURN TO TITLE' : m === 'gamepad' ? 'PRESS A OR START FOR TITLE' : 'PRESS ENTER OR Z TO RETURN TO TITLE';
      ctx.font = `bold 10px ${FONT_STACK}`;
      drawOutlinedText(ctx, txt, GAME_W / 2, 218, '#fde047', '#020617', 'center', 'top', 2);
    }

    ctx.restore();
    return;
  }

  // ---- VICTORY SCREEN (Fractured Doom Mask + Golden Axe Strength Rating) ----
  if (screen === STATES.VICTORY) {
    const bg = ctx.createLinearGradient(0, 0, 0, GAME_H);
    bg.addColorStop(0, '#071428');
    bg.addColorStop(0.45, '#0b2b2b');
    bg.addColorStop(1, '#09101a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, GAME_W, GAME_H);

    for (let i = 0; i < 48; i++) {
      const sx = (i * 89 + Math.floor(time * 6)) % GAME_W;
      const sy = (i * 53) % GAME_H;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(254, 240, 138, 0.7)' : 'rgba(110, 231, 183, 0.55)';
      ctx.fillRect(sx, sy, 2, 2);
    }

    const earths = [
      { x: 74, y: 74, r: 18, c1: '#38bdf8', c2: '#1d4ed8', label: '616' },
      { x: 406, y: 74, r: 18, c1: '#facc15', c2: '#b45309', label: '10005' },
      { x: 406, y: 146, r: 15, c1: '#34d399', c2: '#047857', label: '828' },
    ];
    for (const e of earths) {
      const eg = ctx.createRadialGradient(e.x - 4, e.y - 4, 2, e.x, e.y, e.r);
      eg.addColorStop(0, e.c1);
      eg.addColorStop(1, e.c2);
      ctx.fillStyle = eg;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.font = `bold 7px ${FONT_STACK}`;
      drawOutlinedText(ctx, e.label, e.x, e.y - 3, '#f8fafc', '#020617', 'center', 'top', 1.2);
    }

    drawDoomMask(ctx, 74, 146, 0.95, true, time);

    ctx.font = `900 22px ${FONT_STACK}`;
    const vicGrad = ctx.createLinearGradient(0, 14, 0, 40);
    vicGrad.addColorStop(0, '#ffffff');
    vicGrad.addColorStop(0.5, '#fde047');
    vicGrad.addColorStop(1, '#34d399');
    drawOutlinedText(ctx, 'MULTIVERSE RESTORED!', GAME_W / 2, 14, vicGrad, '#020617', 'center', 'top', 3.5);

    ctx.font = `bold 8.5px ${FONT_STACK}`;
    drawOutlinedText(ctx, 'GOD EMPEROR DOOM DEFEATED \u2022 THE THREE EARTHS STAND FREE', GAME_W / 2, 41, '#a7f3d0', '#020617', 'center', 'top', 1.8);

    drawPanel(ctx, 114, 58, 252, 166, 'rgba(6, 13, 24, 0.94)', '#fde047', '#34d399');

    const hero = state.hero;
    const heroDef = getHeroDef(hero?.id);
    const rating = computeHeroRating(state);

    if (hero) {
      drawSafePortrait(ctx, hero.id, 126, 68, 36);
    }
    ctx.font = `bold 10px ${FONT_STACK}`;
    drawOutlinedText(ctx, heroDef.name.toUpperCase(), 170, 70, '#fef08a', '#020617', 'left', 'top', 1.8);
    ctx.font = `bold 7.5px ${FONT_STACK}`;
    drawOutlinedText(ctx, rating.title, 170, 84, '#34d399', '#020617', 'left', 'top', 1.2);
    ctx.font = `bold 7px ${FONT_STACK}`;
    drawOutlinedText(ctx, 'STRENGTH RATING', 170, 96, '#94a3b8', '#020617', 'left', 'top', 1);

    drawPanel(ctx, 314, 66, 42, 42, 'rgba(15, 23, 42, 0.95)', rating.color, '#ffffff');
    ctx.font = `900 28px ${FONT_STACK}`;
    drawOutlinedText(ctx, rating.grade, 335, 73, rating.color, '#020617', 'center', 'top', 3);

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(126, 114, 228, 1);

    const st = state.stats || {};
    const statRows = [
      ['FINAL SCORE', padScore(state.score)],
      ["ENEMIES KO'D", String(st.kos || 0)],
      ['MAX COMBO', `${st.maxCombo || 0} HITS`],
      ['MAGIC ULTIMATES', String(st.magicUsed || 0)],
      ['MOUNTS RIDDEN', String(st.mountsUsed || 0)],
      ['CLEAR TIME', formatTime(st.timeSec || 0)],
    ];
    statRows.forEach(([k, v], idx) => {
      const sy = 122 + idx * 15;
      ctx.font = `bold 8px ${FONT_STACK}`;
      drawOutlinedText(ctx, k, 130, sy, '#cbd5e1', '#020617', 'left', 'top', 1.2);
      drawOutlinedText(ctx, v, 352, sy, idx === 0 ? '#fde047' : '#f8fafc', '#020617', 'right', 'top', 1.2);
    });

    if (Math.sin(time * 5.5) > -0.45) {
      const m = getInputMode(state);
      const txt = m === 'touch' ? 'TAP TO PLAY AGAIN' : m === 'gamepad' ? 'PRESS A OR START TO PLAY AGAIN' : 'PRESS ENTER OR Z TO PLAY AGAIN';
      drawPanel(ctx, GAME_W / 2 - 126, 234, 252, 22, 'rgba(6, 78, 59, 0.88)', '#fde047', null);
      ctx.font = `bold 9.5px ${FONT_STACK}`;
      drawOutlinedText(ctx, txt, GAME_W / 2, 240, '#fef08a', '#020617', 'center', 'top', 1.8);
    }

    ctx.restore();
  }
}
