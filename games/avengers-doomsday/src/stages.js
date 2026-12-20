// Avengers: Doomsday — Golden Axe Arcade Beat 'Em Up
// Stage definitions (4 campaigns) + High-Detail 16-bit Arcade Backdrops, Parallax, Rich Floors, Hazards & Campfire

import { GAME_W, GAME_H, BELT_TOP, BELT_BOTTOM } from './constants.js';
import { getAsset } from './assets.js';

export const STAGES = [
  // =========================================================================
  // STAGE 1: EARTH-616 — NEW YORK INCURSION & PLASMA CANNON
  // =========================================================================
  {
    id: 'stage1',
    index: 0,
    name: 'NEW YORK INCURSION',
    subtitle: 'EARTH-616 · PLASMA CANNON OVERPASS',
    earth: 'Earth-616',
    length: 2040,
    bgmTrack: 'stage1',
    bossBgmTrack: 'boss',
    mapPos: { x: 88, y: 176 },
    chasms: [
      { x1: 1014, x2: 1058 },
    ],
    hazards: [
      {
        type: 'power_line',
        x: 420,
        y: 186,
        interval: 4.8,
        warnDuration: 1.0,
        activeDuration: 1.3,
        width: 56,
      },
      {
        type: 'power_line',
        x: 1310,
        y: 214,
        interval: 5.2,
        warnDuration: 1.0,
        activeDuration: 1.3,
        width: 60,
      },
    ],
    props: [
      { type: 'crate', x: 250, y: 162, drop: 'magic_orb' },
      { type: 'barrel', x: 485, y: 224, drop: 'food_small' },
      { type: 'plasma_cell', x: 760, y: 184, drop: 'score_gem' },
      { type: 'crate', x: 1180, y: 164, drop: 'food_medium' },
      { type: 'barrel', x: 1475, y: 226, drop: 'magic_orb' },
      { type: 'plasma_cell', x: 1620, y: 178, drop: 'food_medium' },
    ],
    mountSpawns: [
      { type: 'war_rhino', x: 540, y: 198, riderType: null },
    ],
    waves: [
      {
        lockX: 180,
        enemies: [
          { type: 'doombot', offsetX: 500, y: 176, delay: 0.0 },
          { type: 'doombot', offsetX: 528, y: 214, delay: 0.35 },
          { type: 'striker', offsetX: -26, y: 194, delay: 0.7 },
          { type: 'doombot', offsetX: 512, y: 160, delay: 1.3 },
        ],
      },
      {
        lockX: 600,
        thief: { type: 'thief_magic', side: 'right' },
        enemies: [
          { type: 'doombot', offsetX: -26, y: 172, delay: 0.0 },
          { type: 'striker', offsetX: 382, y: 216, delay: 0.3 },
          { type: 'drone', offsetX: 504, y: 162, delay: 0.65 },
          { type: 'doombot', offsetX: -32, y: 204, delay: 1.05 },
          { type: 'striker', offsetX: 372, y: 174, delay: 1.55 },
        ],
      },
      {
        lockX: 1140,
        thief: { type: 'thief_food', side: 'left' },
        enemies: [
          { type: 'phalanx', offsetX: 504, y: 194, delay: 0.0 },
          { type: 'doombot', offsetX: 528, y: 164, delay: 0.35 },
          { type: 'drone', offsetX: 510, y: 222, delay: 0.65 },
          { type: 'striker', offsetX: -26, y: 184, delay: 1.1 },
          { type: 'doombot', offsetX: 516, y: 208, delay: 1.65 },
        ],
      },
    ],
    boss: {
      id: 'doombot_prime',
      lockX: 1560,
      spawnX: 1955,
      spawnY: 196,
    },
  },

  // =========================================================================
  // STAGE 2: EARTH-10005 — X-MANSION RUINS & SENTINEL SIEGE
  // =========================================================================
  {
    id: 'stage2',
    index: 1,
    name: 'X-MANSION RUINS',
    subtitle: 'EARTH-10005 · SENTINEL SIEGE COURTYARD',
    earth: 'Earth-10005',
    length: 2080,
    bgmTrack: 'stage2',
    bossBgmTrack: 'boss',
    mapPos: { x: 188, y: 116 },
    chasms: [],
    hazards: [
      {
        type: 'orbital_beam',
        x: 470,
        y: 194,
        interval: 4.6,
        warnDuration: 1.15,
        activeDuration: 0.95,
        width: 44,
      },
      {
        type: 'orbital_beam',
        x: 980,
        y: 174,
        interval: 4.8,
        warnDuration: 1.15,
        activeDuration: 0.95,
        width: 44,
      },
      {
        type: 'orbital_beam',
        x: 1380,
        y: 214,
        interval: 4.5,
        warnDuration: 1.1,
        activeDuration: 0.95,
        width: 46,
      },
    ],
    props: [
      { type: 'crate', x: 260, y: 164, drop: 'magic_orb' },
      { type: 'barrel', x: 610, y: 224, drop: 'food_medium' },
      { type: 'plasma_cell', x: 890, y: 196, drop: 'score_gem' },
      { type: 'crate', x: 1230, y: 162, drop: 'magic_orb' },
      { type: 'stasis_conduit', x: 1525, y: 176, drop: 'food_large' },
      { type: 'barrel', x: 1615, y: 226, drop: 'magic_orb' },
    ],
    mountSpawns: [
      { type: 'hover_bike', x: 760, y: 198, riderType: 'doombot' },
    ],
    waves: [
      {
        lockX: 200,
        enemies: [
          { type: 'doombot', offsetX: 500, y: 172, delay: 0.0 },
          { type: 'drone', offsetX: 518, y: 212, delay: 0.3 },
          { type: 'striker', offsetX: -24, y: 190, delay: 0.6 },
          { type: 'phalanx', offsetX: 512, y: 196, delay: 1.15 },
        ],
      },
      {
        lockX: 680,
        thief: { type: 'thief_magic', side: 'left' },
        enemies: [
          { type: 'sentinel', offsetX: 510, y: 196, delay: 0.0 },
          { type: 'drone', offsetX: 525, y: 162, delay: 0.4 },
          { type: 'striker', offsetX: -26, y: 218, delay: 0.85 },
          { type: 'doombot', offsetX: 505, y: 224, delay: 1.3 },
        ],
      },
      {
        lockX: 1160,
        thief: { type: 'thief_food', side: 'right' },
        enemies: [
          { type: 'sentinel', offsetX: 512, y: 180, delay: 0.0 },
          { type: 'phalanx', offsetX: -28, y: 210, delay: 0.35 },
          { type: 'drone', offsetX: 520, y: 222, delay: 0.7 },
          { type: 'striker', offsetX: 502, y: 164, delay: 1.1 },
          { type: 'drone', offsetX: -30, y: 172, delay: 1.55 },
        ],
      },
    ],
    boss: {
      id: 'sentinel_omega',
      lockX: 1600,
      spawnX: 1990,
      spawnY: 194,
    },
  },

  // =========================================================================
  // STAGE 3: EARTH-828 — LATVERIAN CITADEL & THE COLLECTION VAULT
  // =========================================================================
  {
    id: 'stage3',
    index: 2,
    name: 'LATVERIAN CITADEL',
    subtitle: "EARTH-828 · DOOM'S COLLECTION VAULT",
    earth: 'Earth-828',
    length: 2120,
    bgmTrack: 'stage3',
    bossBgmTrack: 'boss',
    mapPos: { x: 294, y: 162 },
    chasms: [
      { x1: 762, x2: 806 },
    ],
    hazards: [
      {
        type: 'arcane_rune',
        x: 1100,
        y: 192,
        interval: 4.5,
        warnDuration: 1.1,
        activeDuration: 1.0,
        width: 48,
      },
      {
        type: 'arcane_rune',
        x: 1410,
        y: 172,
        interval: 4.9,
        warnDuration: 1.1,
        activeDuration: 1.0,
        width: 48,
      },
      {
        type: 'arcane_rune',
        x: 1520,
        y: 222,
        interval: 5.3,
        warnDuration: 1.1,
        activeDuration: 1.0,
        width: 48,
      },
    ],
    props: [
      { type: 'urn', x: 265, y: 162, drop: 'magic_orb' },
      { type: 'crate', x: 540, y: 224, drop: 'food_small' },
      { type: 'urn', x: 980, y: 160, drop: 'magic_orb' },
      { type: 'stasis_conduit', x: 1280, y: 166, drop: 'food_large' },
      { type: 'urn', x: 1565, y: 224, drop: 'score_gem' },
      { type: 'stasis_conduit', x: 1630, y: 168, drop: 'food_medium' },
    ],
    mountSpawns: [
      { type: 'flame_mech', x: 1020, y: 204, riderType: 'doombot' },
    ],
    waves: [
      {
        lockX: 160,
        enemies: [
          { type: 'phalanx', offsetX: 500, y: 186, delay: 0.0 },
          { type: 'striker', offsetX: 522, y: 218, delay: 0.35 },
          { type: 'acolyte', offsetX: 508, y: 162, delay: 0.7 },
          { type: 'doombot', offsetX: -26, y: 200, delay: 1.1 },
        ],
      },
      {
        lockX: 360,
        thief: { type: 'thief_magic', side: 'right' },
        enemies: [
          { type: 'phalanx', offsetX: 374, y: 174, delay: 0.0 },
          { type: 'acolyte', offsetX: 356, y: 212, delay: 0.4 },
          { type: 'striker', offsetX: -26, y: 196, delay: 0.8 },
          { type: 'doombot', offsetX: -40, y: 164, delay: 1.25 },
          { type: 'striker', offsetX: 366, y: 224, delay: 1.6 },
        ],
      },
      {
        lockX: 980,
        thief: { type: 'thief_food', side: 'left' },
        enemies: [
          { type: 'acolyte', offsetX: 506, y: 168, delay: 0.0 },
          { type: 'sentinel', offsetX: 522, y: 202, delay: 0.35 },
          { type: 'phalanx', offsetX: -26, y: 186, delay: 0.75 },
          { type: 'acolyte', offsetX: 512, y: 224, delay: 1.2 },
        ],
      },
      {
        lockX: 1320,
        enemies: [
          { type: 'sentinel', offsetX: 508, y: 194, delay: 0.0 },
          { type: 'acolyte', offsetX: 524, y: 160, delay: 0.4 },
          { type: 'striker', offsetX: -26, y: 214, delay: 0.75 },
          { type: 'phalanx', offsetX: 516, y: 222, delay: 1.15 },
          { type: 'acolyte', offsetX: -36, y: 172, delay: 1.65 },
        ],
      },
    ],
    boss: {
      id: 'haazareth_coven',
      lockX: 1640,
      spawnX: 2025,
      spawnY: 194,
    },
  },

  // =========================================================================
  // STAGE 4: END OF TIME — YGGDRASIL & GOD EMPEROR DOOM'S THRONE
  // =========================================================================
  {
    id: 'stage4',
    index: 3,
    name: 'END OF TIME',
    subtitle: "YGGDRASIL · GOD EMPEROR DOOM'S THRONE",
    earth: 'End of Time',
    length: 1920,
    bgmTrack: 'stage4',
    bossBgmTrack: 'doom',
    mapPos: { x: 392, y: 98 },
    chasms: [
      { x1: 544, x2: 588 },
      { x1: 1054, x2: 1098 },
    ],
    hazards: [
      {
        type: 'void_rift',
        x: 370,
        y: 192,
        interval: 4.8,
        warnDuration: 1.15,
        activeDuration: 0.95,
        width: 50,
      },
      {
        type: 'void_rift',
        x: 885,
        y: 184,
        interval: 4.6,
        warnDuration: 1.1,
        activeDuration: 0.95,
        width: 52,
      },
    ],
    props: [
      { type: 'urn', x: 245, y: 164, drop: 'magic_orb' },
      { type: 'stasis_conduit', x: 660, y: 170, drop: 'food_large' },
      { type: 'urn', x: 790, y: 224, drop: 'magic_orb' },
      { type: 'stasis_conduit', x: 1265, y: 166, drop: 'food_large' },
      { type: 'stasis_conduit', x: 1345, y: 226, drop: 'magic_orb' },
      { type: 'urn', x: 1410, y: 178, drop: 'magic_orb' },
    ],
    mountSpawns: [
      { type: 'hover_bike', x: 640, y: 212, riderType: null },
    ],
    waves: [
      {
        lockX: 150,
        thief: { type: 'thief_magic', side: 'right' },
        enemies: [
          { type: 'phalanx', offsetX: 366, y: 176, delay: 0.0 },
          { type: 'acolyte', offsetX: 350, y: 216, delay: 0.3 },
          { type: 'striker', offsetX: -26, y: 194, delay: 0.65 },
          { type: 'sentinel', offsetX: 360, y: 192, delay: 1.15 },
          { type: 'drone', offsetX: 500, y: 166, delay: 1.6 },
        ],
      },
      {
        lockX: 660,
        thief: { type: 'thief_food', side: 'left' },
        enemies: [
          { type: 'sentinel', offsetX: 366, y: 180, delay: 0.0 },
          { type: 'acolyte', offsetX: 350, y: 220, delay: 0.35 },
          { type: 'phalanx', offsetX: -28, y: 204, delay: 0.7 },
          { type: 'striker', offsetX: 360, y: 162, delay: 1.1 },
          { type: 'acolyte', offsetX: -34, y: 168, delay: 1.5 },
          { type: 'sentinel', offsetX: 356, y: 212, delay: 1.95 },
        ],
      },
    ],
    boss: {
      id: 'doctor_doom',
      lockX: 1440,
      spawnX: 1815,
      spawnY: 196,
    },
  },
];

// ===========================================================================
// SHARED RENDER HELPERS (Deterministic, pixel-crisp)
// ===========================================================================

function hash1(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function fillPixelRect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

/**
 * Draws a high-detail 16-bit background image across the upper background vista
 * (y = 0 .. vistaH) with smooth horizontal parallax panning, zero seams, and a
 * clean gradient transition into the walkable ground belt.
 */
function drawVistaArt(ctx, img, progress, vistaH, blendBottomColor, cropSrcRatio = 0.76) {
  const drawW = 600; // 120px parallax pan travel across stage length
  const panX = -Math.round(clamp(progress, 0, 1) * (drawW - GAME_W));
  const srcW = img.naturalWidth || 960;
  const srcH = Math.round((img.naturalHeight || 540) * cropSrcRatio);

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, GAME_W, vistaH);
  ctx.clip();

  const prevSmooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = true;
  if ('imageSmoothingQuality' in ctx) {
    ctx.imageSmoothingQuality = 'high';
  }
  ctx.drawImage(img, 0, 0, srcW, srcH, panX, 0, drawW, vistaH);
  ctx.imageSmoothingEnabled = prevSmooth;

  // Horizon atmospheric blend into the walkable floor belt
  const blendH = 26;
  const blendGrad = ctx.createLinearGradient(0, vistaH - blendH, 0, vistaH);
  blendGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
  blendGrad.addColorStop(0.7, 'rgba(10, 12, 20, 0.55)');
  blendGrad.addColorStop(1, blendBottomColor);
  ctx.fillStyle = blendGrad;
  ctx.fillRect(0, vistaH - blendH, GAME_W, blendH);
  ctx.restore();
}

function drawChasmCutouts(ctx, stage, cameraX, time, style) {
  if (!stage || !stage.chasms || stage.chasms.length === 0) return;

  for (const ch of stage.chasms) {
    const sx1 = Math.round(ch.x1 - cameraX);
    const sx2 = Math.round(ch.x2 - cameraX);
    if (sx2 < -16 || sx1 > GAME_W + 16) continue;
    const w = sx2 - sx1;

    ctx.save();

    // Abyss void fill spanning the walkable belt and foreground lip
    const abyssGrad = ctx.createLinearGradient(0, BELT_TOP - 4, 0, GAME_H);
    if (style === 'ny') {
      abyssGrad.addColorStop(0, '#07050c');
      abyssGrad.addColorStop(0.55, '#12081c');
      abyssGrad.addColorStop(1, '#0b2d22');
    } else if (style === 'moat') {
      abyssGrad.addColorStop(0, '#03090c');
      abyssGrad.addColorStop(0.6, '#071b1c');
      abyssGrad.addColorStop(1, '#0f4232');
    } else {
      abyssGrad.addColorStop(0, '#02040d');
      abyssGrad.addColorStop(0.5, '#091026');
      abyssGrad.addColorStop(1, '#122f33');
    }
    ctx.fillStyle = abyssGrad;
    ctx.fillRect(sx1, BELT_TOP - 2, w, GAME_H - BELT_TOP + 2);

    const pulse = 0.5 + 0.5 * Math.sin(time * 3.2 + ch.x1 * 0.02);
    if (style === 'ny') {
      ctx.fillStyle = `rgba(34, 197, 94, ${0.14 + pulse * 0.1})`;
      ctx.fillRect(sx1 + 4, BELT_BOTTOM - 16, w - 8, 40);
      ctx.fillStyle = '#1b1d28';
      ctx.fillRect(sx1 + 10, BELT_TOP + 12, 4, 110);
      ctx.fillRect(sx2 - 14, BELT_TOP + 26, 4, 96);
    } else if (style === 'moat') {
      for (let i = 0; i < 4; i++) {
        const my = BELT_TOP + 26 + i * 24 + Math.sin(time * 2 + i) * 4;
        ctx.fillStyle = `rgba(16, 185, 129, ${0.16 + pulse * 0.09})`;
        ctx.fillRect(sx1 + 3, Math.round(my), w - 6, 6);
      }
    } else {
      for (let i = 0; i < 18; i++) {
        const rx = sx1 + 4 + hash1(i * 13 + ch.x1) * Math.max(4, w - 8);
        const ry = BELT_TOP + 6 + ((hash1(i * 29 + 7) * 116 + time * 12) % 116);
        ctx.fillStyle = i % 3 === 0 ? '#34D399' : i % 2 === 0 ? '#FACC15' : '#94A3B8';
        ctx.fillRect(Math.round(rx), Math.round(ry), 2, 2);
      }
    }

    // Jagged broken left & right cliff/bridge edges so players read the exact drop boundary
    const edgeColor = style === 'ny' ? '#78859b' : style === 'moat' ? '#64748b' : '#FACC15';
    const shadowEdge = style === 'ny' ? '#1E293B' : style === 'moat' ? '#1F2937' : '#334155';
    const dangerAccent = style === 'ny' ? '#F59E0B' : style === 'moat' ? '#10B981' : '#34D399';

    for (let y = BELT_TOP; y < GAME_H; y += 8) {
      const jagL = Math.round((hash1(y * 0.37 + ch.x1) - 0.5) * 6);
      const jagR = Math.round((hash1(y * 0.53 + ch.x2) - 0.5) * 6);
      ctx.fillStyle = shadowEdge;
      ctx.fillRect(sx1 - 4, y, 6 + jagL, 8);
      ctx.fillStyle = edgeColor;
      ctx.fillRect(sx1 - 3, y, 3, 7);
      ctx.fillStyle = shadowEdge;
      ctx.fillRect(sx2 - 2 + jagR, y, 6 - jagR, 8);
      ctx.fillStyle = edgeColor;
      ctx.fillRect(sx2, y, 3, 7);
    }

    if (style === 'ny') {
      for (let y = BELT_TOP + 2; y < BELT_BOTTOM; y += 10) {
        ctx.fillStyle = (Math.floor(y / 10) % 2 === 0) ? dangerAccent : '#111827';
        ctx.fillRect(sx1 - 6, y, 4, 6);
        ctx.fillRect(sx2 + 2, y, 4, 6);
      }
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(sx1, BELT_TOP + 18, 9, 2);
      ctx.fillRect(sx1, BELT_TOP + 54, 7, 2);
      ctx.fillRect(sx2 - 8, BELT_TOP + 34, 8, 2);
      ctx.fillRect(sx2 - 10, BELT_BOTTOM - 22, 10, 2);
    } else if (style === 'moat') {
      ctx.fillStyle = '#94A3B8';
      for (let cy = BELT_TOP; cy < BELT_TOP + 36; cy += 5) {
        ctx.fillRect(sx1 + 2, cy, 3, 3);
        ctx.fillRect(sx2 - 5, cy + 2, 3, 3);
      }
      ctx.fillStyle = `rgba(52, 211, 153, ${0.5 + pulse * 0.3})`;
      ctx.fillRect(sx1 - 2, BELT_TOP, 2, BELT_BOTTOM - BELT_TOP);
      ctx.fillRect(sx2, BELT_TOP, 2, BELT_BOTTOM - BELT_TOP);
    } else {
      ctx.fillStyle = `rgba(250, 204, 21, ${0.6 + pulse * 0.35})`;
      ctx.fillRect(sx1 - 2, BELT_TOP, 2, BELT_BOTTOM - BELT_TOP);
      ctx.fillRect(sx2, BELT_TOP, 2, BELT_BOTTOM - BELT_TOP);
    }

    ctx.restore();
  }
}

// ===========================================================================
// STAGE 1: EARTH-616 — NEW YORK INCURSION & PLASMA CANNON
// ===========================================================================

function drawStage1ProceduralSky(ctx, cameraX, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, BELT_TOP);
  sky.addColorStop(0, '#16061d');
  sky.addColorStop(0.38, '#4a102e');
  sky.addColorStop(0.72, '#881b2f');
  sky.addColorStop(1, '#c2410c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, GAME_W, BELT_TOP);

  const riftPulse = 0.5 + 0.5 * Math.sin(time * 2.4);
  ctx.fillStyle = `rgba(34, 197, 94, ${0.12 + riftPulse * 0.08})`;
  ctx.fillRect(0, 44, GAME_W, 10);

  const invOff = Math.floor(cameraX * 0.14) % 240;
  for (let rep = -1; rep <= 2; rep++) {
    const base = rep * 240 - invOff;
    const towers = [
      { x: 6, w: 26, h: 42 }, { x: 34, w: 18, h: 30 }, { x: 56, w: 32, h: 52 },
      { x: 92, w: 22, h: 36 }, { x: 118, w: 28, h: 46 }, { x: 150, w: 20, h: 28 },
      { x: 174, w: 34, h: 48 }, { x: 212, w: 24, h: 34 },
    ];
    for (const t of towers) {
      const tx = base + t.x;
      if (tx + t.w < -10 || tx > GAME_W + 10) continue;
      fillPixelRect(ctx, tx, 0, t.w, t.h, '#1d0d2b');
      ctx.fillStyle = '#38BDF8';
      for (let wy = 4; wy < t.h - 6; wy += 6) {
        for (let wx = 4; wx < t.w - 4; wx += 6) {
          if (hash1(t.x * 3 + wx + wy * 7) > 0.45) ctx.fillRect(tx + wx, wy, 2, 3);
        }
      }
      ctx.fillStyle = `rgba(74, 222, 128, ${0.28 + riftPulse * 0.2})`;
      ctx.fillRect(tx, t.h - 2, t.w, 2);
    }
  }

  const cannonX = Math.round(415 - cameraX * 0.24);
  if (cannonX > -120 && cannonX < GAME_W + 120) {
    const beamW = 8 + Math.round(Math.sin(time * 9) * 2);
    ctx.fillStyle = `rgba(34, 197, 94, ${0.24 + riftPulse * 0.16})`;
    ctx.fillRect(cannonX - beamW, 0, beamW * 2, 66);
    ctx.fillStyle = '#86EFAC';
    ctx.fillRect(cannonX - 2, 0, 4, 64);
    fillPixelRect(ctx, cannonX - 30, 88, 60, 56, '#1e293b');
    fillPixelRect(ctx, cannonX - 20, 56, 40, 40, '#334155');
    fillPixelRect(ctx, cannonX - 12, 36, 24, 24, '#475569');
  }

  const midOff = Math.floor(cameraX * 0.48) % 320;
  for (let rep = -1; rep <= 2; rep++) {
    const bx = rep * 320 - midOff;
    const bldgs = [
      { x: 0, w: 54, h: 78, col: '#23162a' }, { x: 58, w: 42, h: 62, col: '#2d1a30' },
      { x: 106, w: 66, h: 86, col: '#1c1528' }, { x: 178, w: 48, h: 56, col: '#2a1c32' },
      { x: 232, w: 82, h: 72, col: '#1f1629' },
    ];
    for (const b of bldgs) {
      const x = bx + b.x;
      if (x + b.w < -10 || x > GAME_W + 10) continue;
      fillPixelRect(ctx, x, BELT_TOP - b.h, b.w, b.h, b.col);
    }
  }
}

function drawStage1Background(ctx, cameraX, time) {
  const stage = STAGES[0];
  const img = getAsset('stage1_bg');
  const progress = cameraX / Math.max(1, stage.length - GAME_W);

  if (img) {
    drawVistaArt(ctx, img, progress, BELT_TOP + 8, '#262936', 0.74);

    // Subtle animated emerald Plasma Cannon & incursion sky pulse overlay
    const pulse = 0.5 + 0.5 * Math.sin(time * 3.8);
    ctx.save();
    ctx.fillStyle = `rgba(52, 211, 153, ${0.06 + pulse * 0.08})`;
    ctx.fillRect(0, 0, GAME_W, 52);
    // Drifting glowing ash & emerald incursion sparks in sky
    for (let i = 0; i < 10; i++) {
      const sx = ((hash1(i * 29) * GAME_W - time * (14 + (i % 3) * 6)) % GAME_W + GAME_W) % GAME_W;
      const sy = 14 + ((hash1(i * 47) * (BELT_TOP - 24) + Math.sin(time * 2 + i) * 5));
      ctx.fillStyle = i % 3 === 0 ? 'rgba(74, 222, 128, 0.7)' : 'rgba(251, 146, 60, 0.65)';
      ctx.fillRect(Math.round(sx), Math.round(sy), 2, 2);
    }
    ctx.restore();
  } else {
    drawStage1ProceduralSky(ctx, cameraX, time);
  }

  // Rich Arcade Walkable Floor: Fractured Manhattan Overpass Street (BELT_TOP..GAME_H)
  // Reinforced concrete highway jersey barrier & steel girders along curb
  fillPixelRect(ctx, 0, BELT_TOP - 10, GAME_W, 10, '#3f4756');
  fillPixelRect(ctx, 0, BELT_TOP - 10, GAME_W, 2, '#94A3B8');
  fillPixelRect(ctx, 0, BELT_TOP - 3, GAME_W, 3, '#1e2430');

  // Rich multi-tone asphalt gradient
  const roadGrad = ctx.createLinearGradient(0, BELT_TOP, 0, GAME_H);
  roadGrad.addColorStop(0, '#2c303e');
  roadGrad.addColorStop(0.18, '#252935');
  roadGrad.addColorStop(0.6, '#1f232e');
  roadGrad.addColorStop(1, '#161922');
  ctx.fillStyle = roadGrad;
  ctx.fillRect(0, BELT_TOP, GAME_W, GAME_H - BELT_TOP);

  // Curb shadow band & reflective wet/scorched asphalt highlight strip
  fillPixelRect(ctx, 0, BELT_TOP, GAME_W, 5, 'rgba(10, 12, 18, 0.55)');
  fillPixelRect(ctx, 0, BELT_TOP + 12, GAME_W, 1, 'rgba(148, 163, 184, 0.14)');
  fillPixelRect(ctx, 0, BELT_BOTTOM - 2, GAME_W, 2, '#333a4a');

  // World-locked barrier joints, hazard stripes, storm grates, lane markers & steel expansion seams
  const tileOff = Math.floor(cameraX) % 64;
  for (let x = -tileOff; x < GAME_W + 64; x += 64) {
    // Jersey barrier vertical seam + bolted steel bracket
    fillPixelRect(ctx, x, BELT_TOP - 10, 2, 10, '#1e2430');
    fillPixelRect(ctx, x + 2, BELT_TOP - 8, 1, 6, '#64748B');
    // Yellow/black caution paint ticks on concrete curb
    fillPixelRect(ctx, x + 24, BELT_TOP - 6, 8, 3, '#CA8A04');
    fillPixelRect(ctx, x + 28, BELT_TOP - 6, 2, 3, '#111827');

    // Double-toned dashed highway center stripe with wear
    fillPixelRect(ctx, x + 8, 192, 30, 4, '#A16207');
    fillPixelRect(ctx, x + 9, 193, 28, 2, '#EAB308');

    // Iron storm drain grate near curb
    fillPixelRect(ctx, x + 40, BELT_TOP + 5, 16, 6, '#13161f');
    fillPixelRect(ctx, x + 41, BELT_TOP + 6, 14, 1, '#475569');
    for (let gx = 43; gx <= 53; gx += 3) {
      fillPixelRect(ctx, x + gx, BELT_TOP + 6, 1, 4, '#334155');
    }
  }

  // Asphalt fissures, scorch marks & scattered concrete debris (deterministic world-locked)
  const crackStart = Math.floor(cameraX / 96) * 96;
  for (let wx = crackStart; wx < cameraX + GAME_W + 96; wx += 96) {
    const sx = Math.round(wx - cameraX);
    const cy = BELT_TOP + 16 + Math.floor(hash1(wx * 0.13) * 70);
    // Steel overpass expansion plate every 288px
    if (((wx % 288) + 288) % 288 === 0) {
      fillPixelRect(ctx, sx, BELT_TOP, 5, BELT_BOTTOM - BELT_TOP, '#333b4a');
      fillPixelRect(ctx, sx + 1, BELT_TOP, 1, BELT_BOTTOM - BELT_TOP, '#4f5a6e');
      fillPixelRect(ctx, sx + 4, BELT_TOP, 1, BELT_BOTTOM - BELT_TOP, '#13161f');
    }
    // Jagged asphalt crack
    ctx.fillStyle = '#11131b';
    ctx.fillRect(sx + 10, cy, 12, 1);
    ctx.fillRect(sx + 20, cy + 1, 9, 1);
    ctx.fillRect(sx + 27, cy + 2, 8, 1);
    ctx.fillStyle = 'rgba(148, 163, 184, 0.12)';
    ctx.fillRect(sx + 10, cy + 1, 10, 1);
    // Tiny concrete rubble pebbles
    fillPixelRect(ctx, sx + 48, cy + 8, 3, 2, '#475569');
    fillPixelRect(ctx, sx + 53, cy + 10, 2, 1, '#64748B');
  }

  drawChasmCutouts(ctx, stage, cameraX, time, 'ny');
}

// ===========================================================================
// STAGE 2: EARTH-10005 — X-MANSION RUINS & SENTINEL SIEGE
// ===========================================================================

function drawStage2ProceduralSky(ctx, cameraX, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, BELT_TOP);
  sky.addColorStop(0, '#070a18');
  sky.addColorStop(0.45, '#1d1638');
  sky.addColorStop(0.78, '#4c1828');
  sky.addColorStop(1, '#9a3412');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, GAME_W, BELT_TOP);

  const mansOff = Math.floor(cameraX * 0.30) % 360;
  for (let rep = -1; rep <= 2; rep++) {
    const bx = rep * 360 - mansOff;
    fillPixelRect(ctx, bx + 10, 56, 336, 86, '#1f192b');
    fillPixelRect(ctx, bx + 118, 34, 120, 108, '#281f36');
  }
}

function drawStage2Background(ctx, cameraX, time) {
  const stage = STAGES[1];
  const img = getAsset('stage2_bg');
  const progress = cameraX / Math.max(1, stage.length - GAME_W);

  if (img) {
    drawVistaArt(ctx, img, progress, BELT_TOP + 8, '#2b2433', 0.76);
  } else {
    drawStage2ProceduralSky(ctx, cameraX, time);
  }

  // Dynamic sweeping purple Sentinel searchlights cutting across the night sky!
  ctx.save();
  const beamOrigins = [90, 250, 400];
  for (let i = 0; i < beamOrigins.length; i++) {
    const ox = beamOrigins[i] - ((cameraX * 0.14) % 140);
    const angle = Math.sin(time * (0.95 + i * 0.28) + i * 1.8) * 0.52;
    const tipX = ox + Math.sin(angle) * 145;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(192, 38, 211, 0.13)' : 'rgba(168, 85, 247, 0.12)';
    ctx.beginPath();
    ctx.moveTo(ox - 4, BELT_TOP - 8);
    ctx.lineTo(tipX - 22, 0);
    ctx.lineTo(tipX + 22, 0);
    ctx.lineTo(ox + 4, BELT_TOP - 8);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Low ruined courtyard stone balustrade & broken wrought-iron fence along horizon curb
  const fenceOff = Math.floor(cameraX * 0.92) % 96;
  for (let x = -fenceOff; x < GAME_W + 96; x += 96) {
    fillPixelRect(ctx, x, BELT_TOP - 10, 82, 10, '#362e42');
    fillPixelRect(ctx, x, BELT_TOP - 10, 82, 2, '#5c5070');
    for (let px = 8; px < 74; px += 12) {
      fillPixelRect(ctx, x + px, BELT_TOP - 16, 2, 6, '#1b1626');
    }
    fillPixelRect(ctx, x + 80, BELT_TOP - 14, 16, 14, '#473e57');
    fillPixelRect(ctx, x + 79, BELT_TOP - 15, 18, 3, '#6b5e82');
  }

  // Rich Arcade Walkable Floor: Scorched Gothic Courtyard Flagstones (BELT_TOP..GAME_H)
  const floorGrad = ctx.createLinearGradient(0, BELT_TOP, 0, GAME_H);
  floorGrad.addColorStop(0, '#342c3e');
  floorGrad.addColorStop(0.5, '#292332');
  floorGrad.addColorStop(1, '#1d1824');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, BELT_TOP, GAME_W, GAME_H - BELT_TOP);

  // Subtle warm firelight bounce from burning mansion across upper courtyard
  const firePulse = 0.5 + 0.5 * Math.sin(time * 8.5);
  ctx.fillStyle = `rgba(249, 115, 22, ${0.06 + firePulse * 0.04})`;
  ctx.fillRect(0, BELT_TOP, GAME_W, 28);

  // Beveled perspective courtyard flagstones with varied stone tones & mortar seams
  const tileW = 48;
  const tileH = 21;
  const startCol = Math.floor(cameraX / tileW) - 1;
  for (let row = 0; row < 6; row++) {
    const ry = BELT_TOP + row * tileH;
    const stagger = (row % 2) * 24;
    for (let col = startCol; col <= startCol + 12; col++) {
      const sx = Math.round(col * tileW - cameraX - stagger);
      if (sx + tileW < 0 || sx > GAME_W) continue;
      const h = hash1(col * 17 + row * 31);
      // Individual weathered stone tint
      if (h > 0.72) {
        ctx.fillStyle = 'rgba(255, 240, 220, 0.04)';
        ctx.fillRect(sx + 1, ry + 1, tileW - 2, tileH - 2);
      } else if (h < 0.22) {
        ctx.fillStyle = 'rgba(10, 8, 16, 0.22)';
        ctx.fillRect(sx + 1, ry + 1, tileW - 2, tileH - 2);
      }
      // Stone bevel highlight & dark mortar border
      ctx.fillStyle = 'rgba(148, 134, 172, 0.14)';
      ctx.fillRect(sx + 1, ry + 1, tileW - 2, 1);
      ctx.fillStyle = '#17131e';
      ctx.fillRect(sx, ry, tileW, 1);
      ctx.fillRect(sx, ry, 1, tileH);

      // Occasional scorch crater or glowing ember speck
      if (h > 0.88) {
        ctx.fillStyle = 'rgba(12, 9, 16, 0.5)';
        ctx.fillRect(sx + 12, ry + 6, 16, 8);
        ctx.fillStyle = `rgba(251, 146, 60, ${0.45 + firePulse * 0.35})`;
        ctx.fillRect(sx + 18, ry + 9, 2, 2);
      }
    }
  }

  // Giant inlaid gold-stone X-Mansion courtyard emblem (world x ~ 940)
  const mosaicX = Math.round(940 - cameraX);
  if (mosaicX > -95 && mosaicX < GAME_W + 95) {
    ctx.save();
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.22)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(mosaicX, 194, 60, 31, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(mosaicX - 38, 174);
    ctx.lineTo(mosaicX + 38, 214);
    ctx.moveTo(mosaicX + 38, 174);
    ctx.lineTo(mosaicX - 38, 214);
    ctx.stroke();
    ctx.restore();
  }
}

// ===========================================================================
// STAGE 3: EARTH-828 — LATVERIAN CITADEL & DOOM'S COLLECTION VAULT
// ===========================================================================

function drawStage3ProceduralSky(ctx, cameraX, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, BELT_TOP);
  sky.addColorStop(0, '#071014');
  sky.addColorStop(0.55, '#0e1e24');
  sky.addColorStop(1, '#162d32');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, GAME_W, BELT_TOP);

  const podWorldPositions = [1080, 1290, 1520, 1750];
  for (let i = 0; i < podWorldPositions.length; i++) {
    const px = Math.round(podWorldPositions[i] - cameraX);
    if (px < -45 || px > GAME_W + 45) continue;
    fillPixelRect(ctx, px - 22, 28, 44, 110, '#1e293b');
    fillPixelRect(ctx, px - 17, 32, 34, 98, 'rgba(52, 211, 153, 0.55)');
  }
}

function drawStage3Background(ctx, cameraX, time) {
  const stage = STAGES[2];
  const img = getAsset('stage3_bg');
  const progress = cameraX / Math.max(1, stage.length - GAME_W);

  if (img) {
    drawVistaArt(ctx, img, progress, BELT_TOP + 8, '#172328', 0.78);

    // Subtle stormy Latverian lightning shimmer + emerald stasis pod breathing glow
    const podPulse = 0.5 + 0.5 * Math.sin(time * 2.8);
    ctx.save();
    ctx.fillStyle = `rgba(16, 185, 129, ${0.05 + podPulse * 0.06})`;
    ctx.fillRect(0, 24, GAME_W, BELT_TOP - 24);
    const boltCycle = (time * 0.38) % 1;
    if (boltCycle > 0.94) {
      ctx.fillStyle = 'rgba(209, 250, 229, 0.14)';
      ctx.fillRect(0, 0, GAME_W, BELT_TOP);
    }
    ctx.restore();
  } else {
    drawStage3ProceduralSky(ctx, cameraX, time);
  }

  // Walkable Floor: Iron-Bolted Drawbridge (worldX < 920) -> Latverian Vault Marble (worldX >= 920)
  const vaultScreenX = Math.round(920 - cameraX);

  if (vaultScreenX > 0) {
    const drawW = Math.min(GAME_W, vaultScreenX);
    // Stone castle sill top rail
    fillPixelRect(ctx, 0, BELT_TOP - 6, drawW, 6, '#334155');
    fillPixelRect(ctx, 0, BELT_TOP - 6, drawW, 2, '#64748B');
    // Heavy weathered oak drawbridge planks
    const plankGrad = ctx.createLinearGradient(0, BELT_TOP, 0, GAME_H);
    plankGrad.addColorStop(0, '#3e2c20');
    plankGrad.addColorStop(0.55, '#2f2118');
    plankGrad.addColorStop(1, '#201610');
    ctx.fillStyle = plankGrad;
    ctx.fillRect(0, BELT_TOP, drawW, GAME_H - BELT_TOP);

    const plankOff = Math.floor(cameraX) % 16;
    for (let x = -plankOff; x < drawW; x += 16) {
      fillPixelRect(ctx, x, BELT_TOP, 2, GAME_H - BELT_TOP, '#1b120d');
      fillPixelRect(ctx, x + 2, BELT_TOP, 1, GAME_H - BELT_TOP, 'rgba(255, 220, 180, 0.07)');
      // Iron rivets along iron strap bands
      fillPixelRect(ctx, x + 7, BELT_TOP + 6, 3, 3, '#475569');
      fillPixelRect(ctx, x + 7, BELT_TOP + 6, 1, 1, '#CBD5E1');
      fillPixelRect(ctx, x + 7, BELT_BOTTOM - 9, 3, 3, '#475569');
      fillPixelRect(ctx, x + 7, BELT_BOTTOM - 9, 1, 1, '#CBD5E1');
    }
    // Iron cross-straps holding the drawbridge timber
    fillPixelRect(ctx, 0, BELT_TOP + 5, drawW, 5, 'rgba(51, 65, 85, 0.55)');
    fillPixelRect(ctx, 0, BELT_BOTTOM - 10, drawW, 5, 'rgba(51, 65, 85, 0.55)');
  }

  if (vaultScreenX < GAME_W) {
    const startX = Math.max(0, vaultScreenX);
    const w = GAME_W - startX;

    // Ornate Latverian stone plinth trim
    fillPixelRect(ctx, startX, BELT_TOP - 6, w, 6, '#26363e');
    fillPixelRect(ctx, startX, BELT_TOP - 6, w, 2, '#CA8A04');

    // Polished dark emerald-obsidian marble floor
    const flGrad = ctx.createLinearGradient(0, BELT_TOP, 0, GAME_H);
    flGrad.addColorStop(0, '#1e2e34');
    flGrad.addColorStop(0.5, '#162328');
    flGrad.addColorStop(1, '#0f181c');
    ctx.fillStyle = flGrad;
    ctx.fillRect(startX, BELT_TOP, w, GAME_H - BELT_TOP);

    // Beveled dark marble floor tiles with subtle emerald stasis pod reflections!
    const tileW = 44;
    const tileH = 22;
    const startCol = Math.floor((cameraX + startX) / tileW) - 1;
    const reflPulse = 0.06 + 0.05 * Math.sin(time * 3.1);

    for (let row = 0; row < 6; row++) {
      const ry = BELT_TOP + row * tileH;
      for (let col = startCol; col <= startCol + 13; col++) {
        const sx = Math.round(col * tileW - cameraX);
        if (sx + tileW < startX || sx > GAME_W) continue;
        const clipL = Math.max(sx, startX);
        const clipW = Math.min(sx + tileW, GAME_W) - clipL;
        if (clipW <= 0) continue;

        if ((col + row) % 2 === 0) {
          ctx.fillStyle = `rgba(52, 211, 153, ${reflPulse})`;
          ctx.fillRect(clipL + 1, ry + 1, Math.max(0, clipW - 2), tileH - 2);
        }
        ctx.fillStyle = 'rgba(148, 196, 190, 0.10)';
        ctx.fillRect(clipL, ry + 1, clipW, 1);
        ctx.fillStyle = '#0c1418';
        ctx.fillRect(clipL, ry, clipW, 1);
        if (sx >= startX) ctx.fillRect(sx, ry, 1, tileH);
      }
    }

    // Royal Latverian crimson-emerald & gold runner carpet down the center lane
    fillPixelRect(ctx, startX, 180, w, 26, 'rgba(127, 29, 29, 0.42)');
    fillPixelRect(ctx, startX, 180, w, 2, 'rgba(234, 179, 8, 0.55)');
    fillPixelRect(ctx, startX, 204, w, 2, 'rgba(234, 179, 8, 0.55)');
    // Glowing emerald arcane conduit vein
    const runGlow = 0.22 + 0.16 * Math.sin(time * 3.2);
    ctx.fillStyle = `rgba(52, 211, 153, ${runGlow})`;
    ctx.fillRect(startX, 192, w, 2);

    // Threshold stone step seam at vault entrance
    if (vaultScreenX >= -8 && vaultScreenX <= GAME_W + 8) {
      fillPixelRect(ctx, vaultScreenX - 4, BELT_TOP, 8, GAME_H - BELT_TOP, '#334155');
      fillPixelRect(ctx, vaultScreenX - 1, BELT_TOP, 2, GAME_H - BELT_TOP, '#EAB308');
    }
  }

  drawChasmCutouts(ctx, stage, cameraX, time, 'moat');
}

// ===========================================================================
// STAGE 4: END OF TIME — YGGDRASIL & GOD EMPEROR DOOM'S THRONE
// ===========================================================================

function drawStage4ProceduralSky(ctx, cameraX, time, isGodEmperor) {
  const sky = ctx.createLinearGradient(0, 0, 0, BELT_TOP);
  sky.addColorStop(0, isGodEmperor ? '#0b061d' : '#040611');
  sky.addColorStop(0.55, isGodEmperor ? '#1d193a' : '#0b152a');
  sky.addColorStop(1, isGodEmperor ? '#382f12' : '#122c30');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, GAME_W, BELT_TOP);

  const treeX = Math.round(350 - cameraX * 0.14);
  for (let strand = -2; strand <= 2; strand++) {
    ctx.strokeStyle = strand === 0 ? '#FEF08A' : '#34D399';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(treeX + strand * 7, BELT_TOP);
    ctx.quadraticCurveTo(treeX + strand * 3, 96, treeX + strand * 11, 46);
    ctx.stroke();
  }
}

function drawStage4Background(ctx, cameraX, time, state) {
  const stage = STAGES[3];
  const isGodEmperor = !!(state && state.boss && state.boss.phase === 3);
  const img = getAsset('stage4_bg');
  const progress = cameraX / Math.max(1, stage.length - GAME_W);

  if (img) {
    drawVistaArt(ctx, img, progress, BELT_TOP + 8, '#141724', 0.78);

    // Living Yggdrasil golden-emerald shimmer & World Heart radiant aura!
    const pulse = 0.5 + 0.5 * Math.sin(time * 3.4);
    ctx.save();
    if (isGodEmperor) {
      // Phase 3 God Emperor Doom radiant gold-white cosmic storm!
      ctx.fillStyle = `rgba(250, 204, 21, ${0.12 + pulse * 0.1})`;
      ctx.fillRect(0, 0, GAME_W, BELT_TOP);
      if (Math.sin(time * 18) > 0.35) {
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(120, 0);
        ctx.lineTo(136, 42);
        ctx.lineTo(124, 80);
        ctx.moveTo(370, 0);
        ctx.lineTo(354, 38);
        ctx.lineTo(368, 76);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = `rgba(52, 211, 153, ${0.04 + pulse * 0.05})`;
      ctx.fillRect(0, 0, GAME_W, BELT_TOP);
    }

    // Floating Yggdrasil golden timeline sparks drifting across sky
    for (let i = 0; i < 14; i++) {
      const sx = ((hash1(i * 23) * GAME_W + Math.sin(time + i) * 14) % GAME_W + GAME_W) % GAME_W;
      const sy = 10 + ((hash1(i * 41) * (BELT_TOP - 20) + time * 10) % (BELT_TOP - 20));
      ctx.fillStyle = i % 2 === 0 ? 'rgba(254, 240, 138, 0.85)' : 'rgba(110, 231, 183, 0.8)';
      ctx.fillRect(Math.round(sx), Math.round(sy), 2, 2);
    }
    ctx.restore();
  } else {
    drawStage4ProceduralSky(ctx, cameraX, time, isGodEmperor);
  }

  // Rich Arcade Walkable Floor: Gleaming Gold-Veined Obsidian Cosmic Causeway (BELT_TOP..GAME_H)
  // Ornate beveled gold-obsidian causeway parapet curb
  fillPixelRect(ctx, 0, BELT_TOP - 6, GAME_W, 6, '#1f2336');
  fillPixelRect(ctx, 0, BELT_TOP - 6, GAME_W, 2, isGodEmperor ? '#FEF08A' : '#EAB308');
  fillPixelRect(ctx, 0, BELT_TOP - 2, GAME_W, 2, '#0a0c14');

  const floorGrad = ctx.createLinearGradient(0, BELT_TOP, 0, GAME_H);
  floorGrad.addColorStop(0, '#1f2336');
  floorGrad.addColorStop(0.45, '#151826');
  floorGrad.addColorStop(1, '#0c0f18');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, BELT_TOP, GAME_W, GAME_H - BELT_TOP);

  // Polished obsidian slab grid with Yggdrasil golden-emerald reflections
  const slabW = 56;
  const slabH = 26;
  const startCol = Math.floor(cameraX / slabW) - 1;
  const veinGlow = 0.24 + 0.18 * Math.sin(time * 3.4);

  for (let row = 0; row < 5; row++) {
    const ry = BELT_TOP + row * slabH;
    for (let col = startCol; col <= startCol + 11; col++) {
      const sx = Math.round(col * slabW - cameraX);
      if (sx + slabW < 0 || sx > GAME_W) continue;
      // Subtle metallic obsidian specular reflection
      if ((col + row) % 2 === 0) {
        ctx.fillStyle = isGodEmperor
          ? `rgba(250, 204, 21, ${0.06 + veinGlow * 0.14})`
          : `rgba(52, 211, 153, ${0.04 + veinGlow * 0.12})`;
        ctx.fillRect(sx + 2, ry + 2, slabW - 4, slabH - 4);
      }
      // Crisp stone bevel & seam
      ctx.fillStyle = 'rgba(250, 204, 21, 0.14)';
      ctx.fillRect(sx + 1, ry + 1, slabW - 2, 1);
      ctx.fillStyle = '#090b12';
      ctx.fillRect(sx, ry, slabW, 1);
      ctx.fillRect(sx, ry, 1, slabH);
    }
  }

  // Glowing gold & emerald Yggdrasil timeline inlay running down the causeway center
  const slabOff = Math.floor(cameraX) % 56;
  for (let x = -slabOff; x < GAME_W + 56; x += 56) {
    ctx.fillStyle = isGodEmperor
      ? `rgba(254, 240, 138, ${veinGlow + 0.22})`
      : `rgba(52, 211, 153, ${veinGlow + 0.12})`;
    ctx.fillRect(x + 12, 192, 32, 2);
    fillPixelRect(ctx, x + 26, 190, 4, 6, isGodEmperor ? '#FACC15' : '#10B981');
  }

  // Grand circular World Heart arcane floor seal in Doom's Throne boss arena (worldX ~ 1705)
  const sealX = Math.round(1705 - cameraX);
  if (sealX > -110 && sealX < GAME_W + 110) {
    ctx.save();
    ctx.strokeStyle = isGodEmperor
      ? `rgba(250, 204, 21, ${0.35 + veinGlow * 0.4})`
      : `rgba(52, 211, 153, ${0.28 + veinGlow * 0.35})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(sealX, 194, 78, 34, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(sealX, 194, 52, 22, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  drawChasmCutouts(ctx, stage, cameraX, time, 'void');
}

// ===========================================================================
// PUBLIC EXPORT: drawStageBackground
// ===========================================================================

export function drawStageBackground(ctx, stageIndex, cameraX, time, state) {
  ctx.save();
  if (stageIndex === 0) {
    drawStage1Background(ctx, cameraX, time);
  } else if (stageIndex === 1) {
    drawStage2Background(ctx, cameraX, time);
  } else if (stageIndex === 2) {
    drawStage3Background(ctx, cameraX, time);
  } else {
    drawStage4Background(ctx, cameraX, time, state);
  }
  ctx.restore();
}

// ===========================================================================
// PUBLIC EXPORT: drawStageForeground (Hazards + Foreground Depth Elements)
// ===========================================================================

function drawHazard(ctx, h, cameraX, time) {
  const sx = Math.round(h.x - cameraX);
  const sy = Math.round(h.y);
  const w = h.width || 48;
  const hw = Math.round(w / 2);
  if (sx + hw < -30 || sx - hw > GAME_W + 30) return;

  const state = h.state || 'idle';
  const prog = typeof h.progress === 'number' ? h.progress : 0.5;
  const flash = Math.sin(time * 28) > 0;

  ctx.save();

  if (h.type === 'power_line') {
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx - hw, sy + 2);
    ctx.quadraticCurveTo(sx, sy - 4, sx + hw, sy + 3);
    ctx.stroke();

    if (state === 'warn') {
      ctx.strokeStyle = flash ? '#FACC15' : '#38BDF8';
      ctx.lineWidth = 2;
      ctx.strokeRect(sx - hw, sy - 8, w, 16);
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(sx - 4 + Math.round(Math.sin(time * 40) * 14), sy - 5, 3, 3);
    } else if (state === 'active') {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
      ctx.fillRect(sx - hw, sy - 11, w, 22);
      ctx.strokeStyle = flash ? '#FFFFFF' : '#38BDF8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx - hw, sy);
      for (let i = 1; i <= 5; i++) {
        const px = sx - hw + (w * i) / 5;
        const py = sy + ((i % 2 === 0 ? -1 : 1) * (4 + (Math.sin(time * 50 + i) * 4)));
        ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
  } else if (h.type === 'orbital_beam') {
    if (state === 'warn') {
      const r = Math.max(8, Math.round(hw * (1.2 - prog * 0.35)));
      ctx.strokeStyle = flash ? '#EF4444' : '#FCA5A5';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(sx, sy, r, Math.round(r * 0.45), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(sx - r - 3, sy - 1, 6, 2);
      ctx.fillRect(sx + r - 3, sy - 1, 6, 2);
      ctx.fillStyle = 'rgba(239, 68, 68, 0.35)';
      ctx.fillRect(sx - 1, 0, 2, sy);
    } else if (state === 'active') {
      ctx.fillStyle = 'rgba(239, 68, 68, 0.42)';
      ctx.fillRect(sx - hw, 0, w, sy + 6);
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(sx - Math.round(hw * 0.65), 0, Math.round(w * 0.65), sy + 4);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(sx - Math.round(hw * 0.25), 0, Math.round(w * 0.25), sy + 2);
      ctx.fillStyle = '#FCA5A5';
      ctx.beginPath();
      ctx.ellipse(sx, sy, hw + 4, Math.round(hw * 0.48), 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (h.type === 'arcane_rune') {
    if (state === 'idle') {
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(sx, sy, hw, Math.round(hw * 0.42), 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (state === 'warn') {
      ctx.strokeStyle = flash ? '#34D399' : '#FACC15';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(sx, sy, hw, Math.round(hw * 0.44), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = `rgba(16, 185, 129, ${0.18 + prog * 0.28})`;
      ctx.beginPath();
      ctx.ellipse(sx, sy, hw - 4, Math.round((hw - 4) * 0.42), 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (state === 'active') {
      ctx.fillStyle = 'rgba(16, 185, 129, 0.36)';
      ctx.fillRect(sx - hw, sy - 110, w, 114);
      ctx.fillStyle = '#22C55E';
      ctx.fillRect(sx - Math.round(hw * 0.6), sy - 104, Math.round(w * 0.6), 108);
      ctx.fillStyle = '#DCFCE7';
      ctx.fillRect(sx - 5, sy - 98, 10, 102);
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.ellipse(sx, sy, hw + 2, Math.round(hw * 0.45), 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (h.type === 'void_rift') {
    if (state === 'warn') {
      ctx.strokeStyle = flash ? '#FACC15' : '#C084FC';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx - hw, sy - 8);
      ctx.lineTo(sx + hw, sy + 8);
      ctx.moveTo(sx + hw, sy - 8);
      ctx.lineTo(sx - hw, sy + 8);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.7)';
      ctx.beginPath();
      ctx.ellipse(sx, sy, hw, Math.round(hw * 0.44), 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (state === 'active') {
      ctx.fillStyle = 'rgba(168, 85, 247, 0.38)';
      ctx.fillRect(sx - hw, sy - 95, w, 100);
      ctx.fillStyle = '#10B981';
      ctx.fillRect(sx - Math.round(hw * 0.55), sy - 90, Math.round(w * 0.55), 94);
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(sx - 5, sy - 85, 10, 90);
    }
  }

  ctx.restore();
}

export function drawStageForeground(ctx, stageIndex, cameraX, time, hazardsState) {
  ctx.save();

  if (Array.isArray(hazardsState)) {
    for (const h of hazardsState) {
      if (h) drawHazard(ctx, h, cameraX, time);
    }
  }

  const fgOff = Math.floor(cameraX * 1.18) % 180;
  if (stageIndex === 0) {
    fillPixelRect(ctx, 0, BELT_BOTTOM + 14, GAME_W, 10, '#11131a');
    for (let x = -fgOff; x < GAME_W + 180; x += 180) {
      fillPixelRect(ctx, x, BELT_BOTTOM + 4, 14, 20, '#272c3a');
      fillPixelRect(ctx, x + 2, BELT_BOTTOM + 6, 10, 3, '#F59E0B');
    }
  } else if (stageIndex === 1) {
    for (let i = 0; i < 14; i++) {
      const ex = ((hash1(i * 17) * GAME_W + time * 18) % GAME_W);
      const ey = GAME_H - ((hash1(i * 31) * 140 + time * 32) % 140);
      ctx.fillStyle = i % 2 === 0 ? '#FB923C' : '#FACC15';
      ctx.fillRect(Math.round(ex), Math.round(ey), 2, 2);
    }
  } else if (stageIndex === 2) {
    fillPixelRect(ctx, 0, BELT_BOTTOM + 16, GAME_W, 8, '#091014');
    for (let x = -fgOff; x < GAME_W + 180; x += 180) {
      fillPixelRect(ctx, x, BELT_BOTTOM + 6, 18, 18, '#162127');
    }
  } else {
    fillPixelRect(ctx, 0, BELT_BOTTOM + 14, GAME_W, 10, '#070912');
    for (let i = 0; i < 12; i++) {
      const mx = ((hash1(i * 43) * GAME_W - time * 14) % GAME_W + GAME_W) % GAME_W;
      const my = BELT_TOP + ((hash1(i * 29) * 120 + time * 10) % 120);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(250, 204, 21, 0.55)' : 'rgba(52, 211, 153, 0.55)';
      ctx.fillRect(Math.round(mx), Math.round(my), 2, 2);
    }
  }

  ctx.restore();
}

// ===========================================================================
// PUBLIC EXPORT: drawCampfireBackground (Golden Axe Nexus Campfire Bonus!)
// ===========================================================================

export function drawCampfireBackground(ctx, time, stageIndex = 0) {
  ctx.save();

  const img = getAsset('campfire_bg');
  if (img) {
    drawVistaArt(ctx, img, 0.5, BELT_TOP + 10, '#141a2b', 0.72);
  } else {
    // Fallback procedural night rift sky & ruined arch
    const sky = ctx.createLinearGradient(0, 0, 0, BELT_TOP);
    sky.addColorStop(0, '#040612');
    sky.addColorStop(0.55, '#0d142c');
    sky.addColorStop(1, '#1a203b');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, GAME_W, BELT_TOP);

    for (let i = 0; i < 42; i++) {
      const sx = Math.round(hash1(i * 19 + 5) * GAME_W);
      const sy = Math.round(hash1(i * 31 + 2) * (BELT_TOP - 22));
      const tw = 0.35 + 0.65 * Math.sin(time * (1.8 + (i % 4)) + i);
      ctx.fillStyle = `rgba(226, 232, 240, ${tw})`;
      ctx.fillRect(sx, sy, 1, 1);
    }

    ctx.fillStyle = '#0c1020';
    fillPixelRect(ctx, 326, 62, 16, 80, '#0f1426');
    fillPixelRect(ctx, 412, 68, 16, 74, '#0f1426');
  }

  // Subtle twinkling night stars overlay along top edge
  for (let i = 0; i < 16; i++) {
    const sx = Math.round(hash1(i * 37 + stageIndex * 7) * GAME_W);
    const sy = Math.round(hash1(i * 53 + 11) * 58);
    const tw = 0.25 + 0.65 * Math.sin(time * (2.2 + (i % 3)) + i);
    ctx.fillStyle = i % 4 === 0
      ? `rgba(250, 204, 21, ${tw})`
      : `rgba(226, 232, 240, ${tw * 0.7})`;
    ctx.fillRect(sx, sy, 1, 1);
  }

  // Mossy stone night campsite clearing ground (BELT_TOP..GAME_H)
  const gGrad = ctx.createLinearGradient(0, BELT_TOP, 0, GAME_H);
  gGrad.addColorStop(0, '#161d2e');
  gGrad.addColorStop(0.55, '#111624');
  gGrad.addColorStop(1, '#090c14');
  ctx.fillStyle = gGrad;
  ctx.fillRect(0, BELT_TOP, GAME_W, GAME_H - BELT_TOP);

  // Mossy flagstones & grass tufts across the clearing
  for (let i = 0; i < 24; i++) {
    const gx = Math.round(hash1(i * 53) * (GAME_W - 16));
    const gy = Math.round(BELT_TOP + 6 + hash1(i * 71) * 96);
    fillPixelRect(ctx, gx, gy, 10 + (i % 5) * 3, 4, i % 3 === 0 ? '#1b2b2c' : '#1f2840');
    fillPixelRect(ctx, gx + 1, gy, 6, 1, 'rgba(148, 163, 184, 0.14)');
  }

  // Crackling Animated Golden-Emerald Nexus Campfire (x=240, y=184)
  const fx = 240;
  const fy = 184;
  const flick = Math.sin(time * 14) * 0.5 + Math.sin(time * 23) * 0.5;
  const lightR = 96 + flick * 8;

  // Warm flickering concentric ground light ring
  const glow = ctx.createRadialGradient(fx, fy + 2, 6, fx, fy + 2, lightR);
  glow.addColorStop(0, 'rgba(250, 204, 21, 0.42)');
  glow.addColorStop(0.38, 'rgba(249, 115, 22, 0.22)');
  glow.addColorStop(0.72, 'rgba(16, 185, 129, 0.12)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.ellipse(fx, fy + 4, lightR, Math.round(lightR * 0.45), 0, 0, Math.PI * 2);
  ctx.fill();

  const stones = [
    [-16, 4], [-11, 8], [-3, 10], [5, 10], [13, 8], [16, 3],
    [-13, -1], [13, -1],
  ];
  for (const [ox, oy] of stones) {
    fillPixelRect(ctx, fx + ox - 3, fy + oy - 2, 6, 4, '#475569');
    fillPixelRect(ctx, fx + ox - 2, fy + oy - 2, 4, 2, '#94A3B8');
  }

  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(fx - 12, fy + 5);
  ctx.lineTo(fx + 12, fy - 1);
  ctx.moveTo(fx + 12, fy + 5);
  ctx.lineTo(fx - 12, fy - 1);
  ctx.stroke();

  const h1 = 24 + Math.round(flick * 4);
  const h2 = 17 + Math.round(Math.sin(time * 19 + 1) * 3);

  // Nexus emerald outer lick
  ctx.fillStyle = 'rgba(52, 211, 153, 0.6)';
  ctx.beginPath();
  ctx.moveTo(fx - 11, fy + 2);
  ctx.quadraticCurveTo(fx - 6, fy - h1 - 4, fx + Math.round(flick * 2), fy - h1 - 6);
  ctx.quadraticCurveTo(fx + 8, fy - h1, fx + 11, fy + 2);
  ctx.closePath();
  ctx.fill();

  // Fiery orange flame
  ctx.fillStyle = '#F97316';
  ctx.beginPath();
  ctx.moveTo(fx - 9, fy + 2);
  ctx.quadraticCurveTo(fx - 6, fy - h1 + 2, fx + Math.round(flick * 2), fy - h1);
  ctx.quadraticCurveTo(fx + 6, fy - h1 + 3, fx + 9, fy + 2);
  ctx.closePath();
  ctx.fill();

  // Bright gold flame
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.moveTo(fx - 6, fy + 2);
  ctx.quadraticCurveTo(fx - 3, fy - h2, fx - Math.round(flick), fy - h2);
  ctx.quadraticCurveTo(fx + 4, fy - h2 + 2, fx + 6, fy + 2);
  ctx.closePath();
  ctx.fill();

  fillPixelRect(ctx, fx - 3, fy - 6, 6, 7, '#FEF9C3');

  // Rising glowing campfire embers
  for (let e = 0; e < 14; e++) {
    const life = (time * 0.55 + e * 0.17) % 1;
    const ex = fx + Math.sin(time * 4 + e * 2.1) * (4 + life * 18);
    const ey = fy - 8 - life * 78;
    ctx.fillStyle = e % 4 === 0
      ? `rgba(52, 211, 153, ${1 - life})`
      : `rgba(250, 204, 21, ${1 - life})`;
    ctx.fillRect(Math.round(ex), Math.round(ey), 2, 2);
  }

  ctx.restore();
}
