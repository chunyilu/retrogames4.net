// Avengers: Doomsday — 16-Bit Arcade Pixel-Art Sprite Renderer (2x HD CPS-2 / System 32 Upgrade)
// Zero-dependency Canvas 2D pixel-crisp characters, bosses, mounts, props, pickups & portraits.
import { getAsset } from './assets.js';

// ─── Flash Scratch Buffer (2x HD crisp solid white hit-flash silhouettes) ───
let _flashCanvas = null;
let _flashCtx = null;

function getFlashBuffer(w, h) {
  if (typeof document === 'undefined') return null;
  if (!_flashCanvas) {
    _flashCanvas = document.createElement('canvas');
    _flashCanvas.width = w;
    _flashCanvas.height = h;
    _flashCtx = _flashCanvas.getContext('2d');
  }
  if (_flashCanvas.width < w) _flashCanvas.width = w;
  if (_flashCanvas.height < h) _flashCanvas.height = h;
  _flashCtx.setTransform(1, 0, 0, 1, 0, 0);
  _flashCtx.clearRect(0, 0, _flashCanvas.width, _flashCanvas.height);
  return { canvas: _flashCanvas, ctx: _flashCtx };
}

function drawWithHitFlash(ctx, sx, sy, flash, drawFn) {
  if (!flash) {
    drawFn(ctx, sx, sy);
    return;
  }
  const scale = 2;
  const logicalW = 144;
  const logicalH = 144;
  const buf = getFlashBuffer(logicalW * scale, logicalH * scale);
  if (!buf) {
    ctx.save();
    drawFn(ctx, sx, sy);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.7;
    drawFn(ctx, sx, sy);
    ctx.restore();
    return;
  }
  const ox = 72;
  const oy = 112;
  buf.ctx.save();
  buf.ctx.setTransform(scale, 0, 0, scale, 0, 0);
  buf.ctx.globalCompositeOperation = 'source-over';
  buf.ctx.globalAlpha = 1;
  drawFn(buf.ctx, ox, oy);
  buf.ctx.setTransform(1, 0, 0, 1, 0, 0);
  buf.ctx.globalCompositeOperation = 'source-atop';
  buf.ctx.fillStyle = '#FFFFFF';
  buf.ctx.fillRect(0, 0, buf.canvas.width, buf.canvas.height);
  buf.ctx.restore();

  ctx.drawImage(
    buf.canvas,
    0,
    0,
    logicalW * scale,
    logicalH * scale,
    Math.round(sx - ox),
    Math.round(sy - oy),
    logicalW,
    logicalH
  );
}

// ─── Crisp Pixel Drawing Helpers ───
function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function pxBox(ctx, x, y, w, h, fill, outline = '#050811') {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const rw = Math.round(w);
  const rh = Math.round(h);
  if (outline) {
    ctx.fillStyle = outline;
    ctx.fillRect(rx - 1, ry - 1, rw + 2, rh + 2);
  }
  ctx.fillStyle = fill;
  ctx.fillRect(rx, ry, rw, rh);
}

function drawPoly(ctx, pts, fill, stroke = null, lineWidth = 1) {
  ctx.beginPath();
  ctx.moveTo(Math.round(pts[0][0]), Math.round(pts[0][1]));
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(Math.round(pts[i][0]), Math.round(pts[i][1]));
  }
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function drawCircle(ctx, cx, cy, r, fill, stroke = null) {
  ctx.beginPath();
  ctx.arc(Math.round(cx), Math.round(cy), Math.max(0.5, r), 0, Math.PI * 2);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

function drawEllipse(ctx, cx, cy, rx, ry, fill, stroke = null) {
  ctx.beginPath();
  ctx.ellipse(Math.round(cx), Math.round(cy), Math.max(0.5, rx), Math.max(0.5, ry), 0, 0, Math.PI * 2);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

function drawLine(ctx, x1, y1, x2, y2, color, width = 1) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(Math.round(x1), Math.round(y1));
  ctx.lineTo(Math.round(x2), Math.round(y2));
  ctx.stroke();
}

// ─── Ground Shadow ───
export function drawShadow(ctx, sx, sy, rx = 12, ry = 4, z = 0) {
  const height = Math.max(0, z || 0);
  const scale = Math.max(0.35, 1 - height / 120);
  const alpha = Math.max(0.18, 0.46 - height / 260);
  const x = Math.round(sx);
  const y = Math.round(sy);
  ctx.save();
  drawEllipse(ctx, x, y, rx * scale, ry * scale, `rgba(4, 6, 14, ${alpha.toFixed(2)})`);
  drawEllipse(ctx, x, y, rx * scale * 0.62, ry * scale * 0.58, `rgba(0, 0, 0, ${(alpha * 0.6).toFixed(2)})`);
  ctx.restore();
}

// ─── Shared Pose Kinematics ───
function computeHeroPose(state, animTimer = 0, comboStep = 0, time = 0, hero = null) {
  const t = animTimer || time || 0;
  const attackKind = hero?.attackKind || '';
  const chargeRatio = Math.max(0, Math.min(1, hero?.chargeRatio || 0));
  const pose = {
    bodyX: 0,
    bodyY: 0,
    lean: 0,
    bob: 0,
    backLegX: -3,
    backLegY: 0,
    frontLegX: 3,
    frontLegY: 0,
    backArmX: -5,
    backArmY: -18,
    frontArmX: 6,
    frontArmY: -17,
    attackPhase: 0,
    wingSpread: 0,
    shieldRaise: 0,
    visorFlare: 0,
    ringFlare: 0,
    kickOut: 0,
    prone: false,
    magicAura: 0,
    spinAngle: 0,
    attackKind,
    chargeRatio,
    shieldOut: Boolean(hero?.shieldOut),
    ringOrbitTimer: hero?.ringOrbitTimer || 0,
    holdingBoulder: Boolean(hero?.holdingBoulder),
  };

  switch (state) {
    case 'walk': {
      const s = Math.sin(t * 13);
      pose.bob = Math.abs(Math.cos(t * 13)) * -2;
      pose.lean = 0.08;
      pose.backLegX = -s * 5.5;
      pose.backLegY = Math.max(0, -s) * -2;
      pose.frontLegX = s * 5.5;
      pose.frontLegY = Math.max(0, s) * -2;
      pose.backArmX = -4 + s * 4;
      pose.frontArmX = 5 - s * 4;
      pose.backArmY = -18 + pose.bob;
      pose.frontArmY = -17 + pose.bob;
      break;
    }
    case 'dash': {
      const s = Math.sin(t * 20);
      pose.lean = 0.34;
      pose.bodyX = 3;
      pose.bob = -2 + Math.abs(s) * -1.5;
      pose.backLegX = -6 - s * 5;
      pose.frontLegX = 5 + s * 5;
      pose.backArmX = -8;
      pose.frontArmX = 9;
      pose.wingSpread = 0.85;
      pose.shieldRaise = 0.7;
      pose.ringFlare = 0.7;
      break;
    }
    case 'attack': {
      const p = Math.min(1, t * 4.5);
      pose.attackPhase = p;
      const step = comboStep % 4;
      if (step === 0) {
        pose.lean = 0.18;
        pose.bodyX = 3;
        pose.frontArmX = 13;
        pose.frontArmY = -19;
        pose.backArmX = -6;
        pose.frontLegX = 5;
        pose.backLegX = -5;
        pose.ringFlare = 0.6;
      } else if (step === 1) {
        pose.lean = 0.24;
        pose.bodyX = 4;
        pose.frontArmX = 14;
        pose.frontArmY = -17;
        pose.backArmX = 8;
        pose.backArmY = -20;
        pose.shieldRaise = 1.0;
        pose.ringFlare = 0.9;
      } else if (step === 2) {
        pose.lean = -0.14;
        pose.bodyX = 3;
        pose.kickOut = 1;
        pose.frontLegX = 12;
        pose.frontLegY = -10;
        pose.backLegX = -4;
        pose.frontArmX = 10;
        pose.visorFlare = 0.9;
        pose.ringFlare = 1.0;
      } else {
        pose.lean = 0.3;
        pose.bodyX = 6;
        pose.frontArmX = 16;
        pose.frontArmY = -18;
        pose.backArmX = -7;
        pose.shieldRaise = 1.1;
        pose.visorFlare = 1.2;
        pose.ringFlare = 1.3;
        pose.wingSpread = 0.7;
      }
      break;
    }
    case 'dashAttack': {
      pose.lean = 0.42;
      pose.bodyX = 6;
      pose.bob = -2;
      pose.frontArmX = 15;
      pose.frontArmY = -18;
      pose.backLegX = -9;
      pose.frontLegX = 8;
      pose.wingSpread = 1.0;
      pose.shieldRaise = 1.15;
      pose.visorFlare = 0.85;
      pose.ringFlare = 1.2;
      break;
    }
    case 'jump': {
      pose.bob = -3;
      pose.backLegX = -4;
      pose.backLegY = -4;
      pose.frontLegX = 4;
      pose.frontLegY = -6;
      pose.backArmX = -7;
      pose.backArmY = -22;
      pose.frontArmX = 7;
      pose.frontArmY = -21;
      pose.wingSpread = 1.0;
      break;
    }
    case 'jumpAttack': {
      pose.lean = 0.35;
      pose.bob = -2;
      pose.kickOut = 1;
      pose.frontLegX = 13;
      pose.frontLegY = -4;
      pose.backLegX = -6;
      pose.backLegY = -6;
      pose.frontArmX = 10;
      pose.frontArmY = -19;
      pose.wingSpread = 1.1;
      pose.visorFlare = 1.0;
      pose.ringFlare = 1.0;
      break;
    }
    case 'plunge': {
      pose.lean = 0.65;
      pose.bodyY = 2;
      pose.frontArmX = 9;
      pose.frontArmY = -8;
      pose.backArmX = -7;
      pose.backArmY = -24;
      pose.frontLegX = 4;
      pose.frontLegY = -2;
      pose.backLegX = -7;
      pose.backLegY = -10;
      pose.wingSpread = 1.2;
      pose.shieldRaise = 1.0;
      pose.ringFlare = 1.2;
      pose.visorFlare = 0.8;
      break;
    }
    case 'sweep': {
      pose.spinAngle = t * 18;
      pose.lean = 0.1;
      pose.frontArmX = 14;
      pose.backArmX = -12;
      pose.frontArmY = -18;
      pose.backArmY = -18;
      pose.wingSpread = 1.15;
      pose.ringFlare = 1.4;
      pose.visorFlare = 0.9;
      pose.shieldRaise = 0.9;
      break;
    }
    case 'grab': {
      pose.lean = 0.16;
      pose.frontArmX = 11;
      pose.backArmX = 9;
      pose.frontArmY = -19;
      pose.backArmY = -16;
      pose.frontLegX = 5;
      pose.backLegX = -5;
      break;
    }
    case 'throw': {
      pose.lean = -0.35;
      pose.bodyX = -2;
      pose.frontArmX = 8;
      pose.frontArmY = -27;
      pose.backArmX = -6;
      pose.backArmY = -25;
      pose.frontLegX = 6;
      pose.backLegX = -6;
      pose.ringFlare = 0.8;
      break;
    }
    case 'hurt': {
      pose.lean = -0.28;
      pose.bodyX = -3;
      pose.frontArmX = 5;
      pose.frontArmY = -24;
      pose.backArmX = -7;
      pose.backArmY = -22;
      pose.frontLegX = 3;
      pose.backLegX = -5;
      break;
    }
    case 'knockdown': {
      pose.prone = true;
      break;
    }
    case 'magic': {
      pose.bob = -3 + Math.sin(t * 20) * 1.5;
      pose.frontArmX = 9;
      pose.frontArmY = -28;
      pose.backArmX = -9;
      pose.backArmY = -28;
      pose.wingSpread = 1.35;
      pose.visorFlare = 1.6;
      pose.ringFlare = 1.8;
      pose.magicAura = 1.0;
      pose.shieldRaise = 1.1;
      break;
    }
    case 'ride': {
      pose.bob = Math.sin(t * 10) * 0.8;
      pose.frontArmX = 6;
      pose.frontArmY = -17;
      pose.backArmX = -3;
      pose.backArmY = -17;
      pose.frontLegX = 2;
      pose.backLegX = -2;
      break;
    }
    case 'victory': {
      pose.bob = Math.sin(t * 5) * -1;
      pose.frontArmX = 6;
      pose.frontArmY = -30;
      pose.backArmX = -6;
      pose.backArmY = -18;
      pose.wingSpread = 1.1;
      pose.ringFlare = 0.9;
      pose.visorFlare = 0.5;
      break;
    }
    default: {
      pose.bob = Math.sin(time * 4.2) * 0.9;
      pose.backLegX = -4;
      pose.frontLegX = 4;
      pose.backArmX = -5;
      pose.frontArmX = 6;
      pose.backArmY = -18 + pose.bob;
      pose.frontArmY = -17 + pose.bob;
      pose.wingSpread = 0.15;
      break;
    }
  }

  // Hero-specific Combat Style Pose Overrides (attackKind & Hold-Z Charge!)
  if (attackKind === 'wing_spin') {
    pose.spinAngle = t * 22;
    pose.wingSpread = 1.45;
    pose.frontArmX = 12;
    pose.backArmX = -12;
  } else if (attackKind === 'shield_uppercut') {
    pose.lean = -0.18;
    pose.frontArmX = 10;
    pose.frontArmY = -27;
    pose.shieldRaise = 1.25;
  } else if (attackKind === 'boomerang_shield' || attackKind === 'shield_ricochet') {
    pose.lean = 0.28;
    pose.frontArmX = 16;
    pose.frontArmY = -19;
    pose.wingSpread = 0.85;
  } else if (attackKind === 'shield_ram') {
    pose.lean = 0.36;
    pose.frontArmX = 13;
    pose.shieldRaise = 1.35;
    pose.wingSpread = 1.15;
  } else if (attackKind === 'ring_whip') {
    pose.lean = 0.24;
    pose.frontArmX = 15;
    pose.frontArmY = -18;
    pose.ringFlare = 1.5;
  } else if (attackKind === 'triple_kick' || attackKind === 'flurry') {
    pose.lean = -0.18;
    pose.kickOut = 1.3;
    pose.frontLegX = 14;
    pose.frontLegY = -11;
    pose.ringFlare = 1.35;
  } else if (attackKind === 'rising_dragon' || attackKind === 'launch') {
    pose.lean = -0.22;
    pose.bob = -5;
    pose.frontArmX = 8;
    pose.frontArmY = -29;
    pose.frontLegX = 7;
    pose.frontLegY = -9;
    pose.ringFlare = 1.6;
  } else if (attackKind === 'ring_wave' || attackKind === 'ring_orbit') {
    pose.lean = 0.22;
    pose.frontArmX = 14;
    pose.backArmX = 10;
    pose.frontArmY = -18;
    pose.backArmY = -21;
    pose.ringFlare = 1.75;
  } else if (attackKind === 'thunderclap') {
    pose.lean = 0.14;
    pose.frontArmX = 12;
    pose.backArmX = 11;
    pose.frontArmY = -19;
    pose.backArmY = -19;
  } else if (attackKind === 'clobberin_slam' || attackKind === 'slam') {
    pose.lean = 0.42;
    pose.bob = 3;
    pose.frontArmX = 13;
    pose.backArmX = 10;
    pose.frontArmY = -11;
    pose.backArmY = -12;
  } else if (attackKind === 'boulder_toss') {
    pose.lean = 0.32;
    pose.frontArmX = 14;
    pose.backArmX = 11;
    pose.frontArmY = -21;
    pose.backArmY = -22;
  } else if (attackKind === 'giant_swing') {
    pose.spinAngle = t * 20;
    pose.frontArmX = 12;
    pose.backArmX = 10;
  } else if (
    attackKind === 'optic_shot' ||
    attackKind === 'optic_beam' ||
    attackKind === 'optic_spread' ||
    attackKind === 'angled_optic'
  ) {
    pose.lean = -0.06;
    pose.visorFlare = attackKind === 'optic_beam' || attackKind === 'optic_spread' ? 1.8 : 1.35;
  }

  // Holding Boulder lifts BOTH massive Thing arms overhead!
  if (pose.holdingBoulder && !pose.prone) {
    pose.frontArmX = 5;
    pose.backArmX = -5;
    pose.frontArmY = -36;
    pose.backArmY = -36;
  }

  // Charge stance flair
  if (chargeRatio > 0.12 && !pose.prone) {
    pose.visorFlare = Math.max(pose.visorFlare, 0.5 + chargeRatio * 1.1);
    pose.wingSpread = Math.max(pose.wingSpread, 0.35 + chargeRatio * 0.75);
    pose.ringFlare = Math.max(pose.ringFlare, 0.45 + chargeRatio * 1.1);
  }

  return pose;
}

// ─── Shared Hero-Colored Signature Charge Aura (Hold Z 0..1) ───
function drawChargeAura(ctx, heroId, bx, by, chargeRatio, time) {
  if (chargeRatio <= 0.08) return;
  const ready = chargeRatio >= 0.95;
  const pulse = 0.5 + 0.5 * Math.sin(time * (ready ? 32 : 18));
  const colors = {
    cap: { fill: 'rgba(56, 189, 248, 0.24)', ring: '#60A5FA', ready: '#FACC15' },
    shangchi: { fill: 'rgba(250, 204, 21, 0.26)', ring: '#FACC15', ready: '#FEF08A' },
    thing: { fill: 'rgba(234, 88, 12, 0.28)', ring: '#FB923C', ready: '#FEF08A' },
    cyclops: { fill: 'rgba(239, 68, 68, 0.28)', ring: '#EF4444', ready: '#FCA5A5' },
  };
  const c = colors[heroId] || colors.cap;
  const r = 10 + chargeRatio * 11 + pulse * (ready ? 4 : 2);
  drawEllipse(ctx, bx, -17 + by, r, r * 1.15, c.fill, ready ? c.ready : c.ring);
  for (let i = 0; i < 4; i++) {
    const a = time * 10 + (i * Math.PI) / 2;
    const dist = (1.15 - ((time * 3 + i * 0.25) % 1)) * (16 + chargeRatio * 10);
    px(ctx, bx + Math.cos(a) * dist - 1, -18 + by + Math.sin(a) * dist * 0.8 - 1, 2, 2, ready ? '#FFFFFF' : c.ring);
  }
}

// ─── Hero 1: CAPTAIN AMERICA (Sam Wilson) ───
function drawCapBody(ctx, pose, state, time) {
  if (pose.prone) {
    pxBox(ctx, -15, -7, 28, 7, '#1E40AF');
    px(ctx, -8, -7, 10, 4, '#F8FAFC');
    px(ctx, -4, -6, 6, 2, '#DC2626');
    pxBox(ctx, -18, -8, 6, 6, '#1E40AF');
    px(ctx, -17, -6, 4, 2, '#EF4444');
    drawCircle(ctx, 4, -5, 6, '#DC2626', '#090D16');
    drawCircle(ctx, 4, -5, 4, '#F8FAFC');
    drawCircle(ctx, 4, -5, 2.2, '#1E40AF');
    return;
  }

  const by = pose.bob + pose.bodyY;
  const bx = pose.bodyX;

  drawChargeAura(ctx, 'cap', bx, by, pose.chargeRatio, time);

  if (pose.magicAura > 0) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 24);
    drawEllipse(ctx, bx, -17 + by, 18 + pulse * 5, 22 + pulse * 4, 'rgba(56, 189, 248, 0.28)');
    drawEllipse(ctx, bx, -17 + by, 13 + pulse * 3, 17 + pulse * 2, 'rgba(250, 204, 21, 0.25)');
  }

  // EXO-7 Wing Spin 360° metallic silver-cyan blur ring!
  if (pose.attackKind === 'wing_spin') {
    drawEllipse(ctx, bx, -18 + by, 23, 8, 'rgba(148, 163, 184, 0.28)', '#60A5FA');
    drawEllipse(ctx, bx, -18 + by, 18, 5, null, '#F8FAFC');
  }

  // EXO-7 Swept Metallic Vibranium Wings (flare wide on jump/dash/magic!)
  const ws = pose.wingSpread;
  if (ws > 0.05) {
    const span = 8 + ws * 16;
    const lift = 4 + ws * 12;
    drawPoly(
      ctx,
      [
        [bx - 2, -21 + by],
        [bx - 6 - span, -24 - lift + by],
        [bx - 4 - span * 0.85, -17 - lift * 0.45 + by],
        [bx - 3 - span * 0.45, -14 + by],
      ],
      '#94A3B8',
      '#090D16'
    );
    drawLine(ctx, bx - 4, -20 + by, bx - 5 - span * 0.9, -23 - lift * 0.9 + by, '#F8FAFC', 1.5);
    drawLine(ctx, bx - 4, -18 + by, bx - 4 - span * 0.7, -19 - lift * 0.5 + by, '#DC2626', 1.5);
    if (ws > 0.5) {
      drawPoly(
        ctx,
        [
          [bx + 1, -22 + by],
          [bx + 4 + span * 0.65, -26 - lift * 0.85 + by],
          [bx + 3 + span * 0.5, -19 - lift * 0.35 + by],
          [bx + 1, -16 + by],
        ],
        '#CBD5E1',
        '#090D16'
      );
      drawLine(ctx, bx + 2, -21 + by, bx + 3 + span * 0.55, -24 - lift * 0.75 + by, '#DC2626', 1.5);
      px(ctx, bx - 6, -15 + by, 3, 4 + Math.sin(time * 40) * 2, '#38BDF8');
      px(ctx, bx - 5, -15 + by, 1.5, 2, '#FFFFFF');
    }
  } else {
    drawPoly(
      ctx,
      [
        [bx - 4, -23 + by],
        [bx - 10, -27 + by],
        [bx - 9, -15 + by],
        [bx - 4, -14 + by],
      ],
      '#94A3B8',
      '#090D16'
    );
    px(ctx, bx - 8, -24 + by, 2, 7, '#DC2626');
  }

  // Legs
  if (state !== 'ride') {
    pxBox(ctx, bx + pose.backLegX - 2, -11 + pose.backLegY + by, 4, 8, '#1E3A8A');
    pxBox(ctx, bx + pose.backLegX - 2, -4 + pose.backLegY + by, 5, 4, '#DC2626');
    px(ctx, bx + pose.backLegX - 2, -5 + pose.backLegY + by, 4, 1, '#CBD5E1');
    pxBox(ctx, bx + pose.frontLegX - 2, -11 + pose.frontLegY + by, 4, 8, '#1E40AF');
    pxBox(ctx, bx + pose.frontLegX - 2, -4 + pose.frontLegY + by, 5, 4, '#DC2626');
    px(ctx, bx + pose.frontLegX - 2, -5 + pose.frontLegY + by, 4, 1, '#F8FAFC');
  } else {
    pxBox(ctx, bx - 3, -9 + by, 6, 5, '#1E40AF');
    pxBox(ctx, bx - 1, -5 + by, 5, 3, '#DC2626');
  }

  // Back arm
  pxBox(ctx, bx + pose.backArmX - 2, pose.backArmY + by, 4, 6, '#1E3A8A');
  pxBox(ctx, bx + pose.backArmX - 2, pose.backArmY + 5 + by, 4, 3, '#DC2626');

  // Torso (Sam Wilson white chest yoke, cobalt suit, red/white stripes, chest star)
  pxBox(ctx, bx - 5, -23 + by, 10, 12, '#1E40AF');
  px(ctx, bx - 5, -23 + by, 10, 5, '#F8FAFC');
  px(ctx, bx - 3, -17 + by, 2, 5, '#DC2626');
  px(ctx, bx - 1, -17 + by, 2, 5, '#F8FAFC');
  px(ctx, bx + 1, -17 + by, 2, 5, '#DC2626');
  px(ctx, bx - 1, -21 + by, 3, 3, '#1E40AF');
  px(ctx, bx, -21 + by, 1, 3, '#F8FAFC');
  px(ctx, bx - 1, -20 + by, 3, 1, '#F8FAFC');
  px(ctx, bx - 5, -13 + by, 10, 2, '#991B1B');
  px(ctx, bx - 1, -13 + by, 2, 2, '#F59E0B');

  // Head (cowl, crimson goggles, chinstrap + crisp cyan-white rim highlight)
  pxBox(ctx, bx - 3, -31 + by, 7, 8, '#6B3E26');
  px(ctx, bx - 4, -31 + by, 3, 7, '#F8FAFC');
  px(ctx, bx - 3, -32 + by, 6, 2, '#1E40AF');
  px(ctx, bx - 2, -32.5 + by, 5, 1, '#60A5FA'); // top rim gleam
  px(ctx, bx - 1, -29 + by, 6, 3, '#0F172A');
  px(ctx, bx, -28 + by, 4, 2, '#EF4444');
  px(ctx, bx + 2, -28 + by, 2, 1, '#FCA5A5');
  px(ctx, bx - 2, -24 + by, 5, 1, '#CBD5E1');

  // Front Arm
  pxBox(ctx, bx + pose.frontArmX - 3, pose.frontArmY + by, 4, 6, '#F8FAFC');
  pxBox(ctx, bx + pose.frontArmX - 2, pose.frontArmY + 4 + by, 4, 3, '#DC2626');

  // Circular Vibranium Shield (hidden while Boomerang / Ricochet Shield is airborne!)
  if (!pose.shieldOut) {
    let shX = bx + pose.frontArmX + 2;
    let shY = pose.frontArmY + 3 + by;
    let shRx = 6.5;
    let shRy = 7.5;
    if (pose.shieldRaise > 0.6) {
      shX = bx + pose.frontArmX + 4;
      shY = pose.frontArmY + 1 + by;
      shRx = 5.5;
      shRy = 8.5;
    }
    if (pose.attackKind === 'shield_uppercut') {
      shX = bx + 11;
      shY = -27 + by;
      shRx = 7;
      shRy = 6;
    }
    if (state === 'victory') {
      shX = bx + 8;
      shY = -28 + by;
      shRx = 7;
      shRy = 7;
    }
    if (state === 'plunge') {
      shX = bx + 6;
      shY = -5 + by;
      shRx = 8;
      shRy = 5;
    }
    drawEllipse(ctx, shX, shY, shRx + 1.2, shRy + 1.2, '#050811');
    drawEllipse(ctx, shX, shY, shRx, shRy, '#DC2626');
    drawEllipse(ctx, shX, shY, shRx * 0.72, shRy * 0.72, '#F8FAFC');
    drawEllipse(ctx, shX, shY, shRx * 0.48, shRy * 0.48, '#DC2626');
    drawEllipse(ctx, shX, shY, shRx * 0.34, shRy * 0.34, '#1E40AF');
    px(ctx, shX - 1, shY - 1, 2, 2, '#F8FAFC');
    drawLine(ctx, shX - shRx * 0.55, shY - shRy * 0.55, shX + shRx * 0.35, shY - shRy * 0.65, 'rgba(255,255,255,0.75)', 1.2);
    if (pose.shieldRaise > 0.6 || state === 'sweep' || pose.chargeRatio > 0.25) {
      drawEllipse(ctx, shX, shY, shRx + 3, shRy + 3, null, pose.chargeRatio >= 0.95 ? '#FACC15' : '#60A5FA');
    }
    if (pose.attackKind === 'shield_ram' || state === 'dashAttack') {
      ctx.save();
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(shX + 2, shY, 12, -1.1, 1.1);
      ctx.stroke();
      ctx.restore();
    }
  }
}

// ─── Hero 2: SHANG-CHI (Master of the Ten Rings) ───
function drawShangChiBody(ctx, pose, state, time) {
  if (pose.prone) {
    pxBox(ctx, -14, -6, 26, 6, '#18181B');
    px(ctx, -7, -6, 11, 5, '#DC2626');
    pxBox(ctx, -18, -7, 6, 6, '#E5A97C');
    px(ctx, -19, -8, 6, 3, '#0F172A');
    drawCircle(ctx, 2, -4, 3, null, '#FACC15');
    drawCircle(ctx, 8, -3, 3, null, '#FEF08A');
    return;
  }

  const by = pose.bob + pose.bodyY;
  const bx = pose.bodyX;

  drawChargeAura(ctx, 'shangchi', bx, by, pose.chargeRatio, time);

  // Ten Rings Orbit Buff — back half of 5 orbiting golden rings behind torso!
  if (pose.ringOrbitTimer > 0) {
    for (let i = 0; i < 5; i++) {
      const a = time * 6.5 + (i * Math.PI * 2) / 5;
      if (Math.sin(a) >= 0) continue;
      const rx = bx + Math.cos(a) * 19;
      const ry = -17 + by + Math.sin(a) * 8;
      drawCircle(ctx, rx, ry, 3.6, 'rgba(250, 204, 21, 0.25)', '#FACC15');
      drawCircle(ctx, rx, ry, 1.6, '#FEF08A');
    }
  }

  if (pose.magicAura > 0) {
    const r = 18 + Math.sin(time * 28) * 4;
    drawEllipse(ctx, bx, -17 + by, r, r * 1.15, 'rgba(250, 204, 21, 0.28)');
    for (let i = 0; i < 10; i++) {
      const a = time * 8 + (i * Math.PI * 2) / 10;
      const rx = bx + Math.cos(a) * (15 + Math.sin(time * 12) * 4);
      const ry = -18 + by + Math.sin(a) * 14;
      drawCircle(ctx, rx, ry, 3.2, null, '#FACC15');
      drawCircle(ctx, rx, ry, 1.5, '#FEF08A');
    }
  }

  // Legs
  if (state !== 'ride') {
    pxBox(ctx, bx + pose.backLegX - 2, -11 + pose.backLegY + by, 4, 8, '#18181B');
    px(ctx, bx + pose.backLegX - 1, -10 + pose.backLegY + by, 1, 6, '#334155');
    pxBox(ctx, bx + pose.backLegX - 2, -3 + pose.backLegY + by, 5, 3, '#111827');
    px(ctx, bx + pose.backLegX - 1, -3 + pose.backLegY + by, 3, 1, '#DC2626');

    pxBox(ctx, bx + pose.frontLegX - 2, -11 + pose.frontLegY + by, 4, 8, '#1E293B');
    pxBox(ctx, bx + pose.frontLegX - 2, -3 + pose.frontLegY + by, 5, 3, '#0F172A');
    px(ctx, bx + pose.frontLegX - 1, -3 + pose.frontLegY + by, 3, 1, '#DC2626');
  } else {
    pxBox(ctx, bx - 3, -9 + by, 6, 5, '#18181B');
  }

  // Flowing crimson sash tail
  const sway = Math.sin(time * 9) * 2.5;
  drawPoly(
    ctx,
    [
      [bx - 4, -12 + by],
      [bx - 9 + sway, -6 + by],
      [bx - 6 + sway, -4 + by],
      [bx - 2, -11 + by],
    ],
    '#B91C1C',
    '#090D16'
  );

  // Back bare forearm + 5 Glowing Golden Ten Rings
  pxBox(ctx, bx + pose.backArmX - 2, pose.backArmY + by, 4, 7, '#E5A97C');
  for (let i = 0; i < 5; i++) {
    const oy = pose.backArmY + 1 + i * 1.2 + by;
    px(ctx, bx + pose.backArmX - 2.5, oy, 5, 1.2, i % 2 === 0 ? '#FACC15' : '#FEF08A');
  }

  // Crimson Dragonscale Sleeveless Tunic
  pxBox(ctx, bx - 4.5, -22 + by, 9, 11, '#DC2626');
  px(ctx, bx - 3, -20 + by, 2, 2, '#991B1B');
  px(ctx, bx + 1, -20 + by, 2, 2, '#991B1B');
  px(ctx, bx - 1, -17 + by, 2, 2, '#991B1B');
  px(ctx, bx - 3, -15 + by, 2, 2, '#991B1B');
  px(ctx, bx + 1, -15 + by, 2, 2, '#991B1B');
  px(ctx, bx - 4, -22 + by, 9, 1.5, '#D97706');
  px(ctx, bx - 1, -22 + by, 2, 3, '#E5A97C');
  px(ctx, bx - 4.5, -13 + by, 9, 2, '#D97706');
  px(ctx, bx - 1, -13 + by, 2, 2, '#FACC15');

  // Head
  pxBox(ctx, bx - 3, -30 + by, 6.5, 7.5, '#E5A97C');
  pxBox(ctx, bx - 4, -32 + by, 8, 3.5, '#0F172A');
  px(ctx, bx - 4, -30 + by, 2, 4, '#0F172A');
  px(ctx, bx + 1, -31 + by, 3, 1.5, '#1E293B');
  px(ctx, bx + 0.5, -27.5 + by, 2.5, 1.2, '#0F172A');
  px(ctx, bx + 2, -27.5 + by, 1, 1, '#FFFFFF');

  // Front bare arm + 5 Glowing Golden Ten Rings + warm golden forearm glow
  drawEllipse(ctx, bx + pose.frontArmX, pose.frontArmY + 3 + by, 5, 6, 'rgba(250, 204, 21, 0.24)');
  pxBox(ctx, bx + pose.frontArmX - 2, pose.frontArmY + by, 4.5, 7, '#E5A97C');
  for (let i = 0; i < 5; i++) {
    const rx = bx + pose.frontArmX - 2 + (pose.ringFlare > 0.3 ? i * 1.4 : 0);
    const ry = pose.frontArmY + 1 + i * 1.2 + by;
    px(ctx, rx - 0.5, ry, 5, 1.3, i % 2 === 0 ? '#FEF08A' : '#FACC15');
  }

  // Luminous Golden Ten-Ring Energy Trails & Signature Moves!
  if (pose.attackKind === 'ring_whip') {
    for (let i = 1; i <= 6; i++) {
      const wx = bx + pose.frontArmX + i * 5.2;
      const wy = pose.frontArmY + 2 + by + Math.sin(time * 30 + i * 0.9) * 3;
      drawCircle(ctx, wx, wy, 3.6 - i * 0.2, 'rgba(250, 204, 21, 0.35)', '#FACC15');
      drawCircle(ctx, wx, wy, 1.5, '#FEF08A');
    }
  } else if (pose.attackKind === 'triple_kick' || pose.attackKind === 'flurry') {
    for (let k = -1; k <= 1; k++) {
      drawLine(ctx, bx + 4, -12 + by, bx + 20, -14 + k * 6 + by, k === 0 ? '#FEF08A' : '#FACC15', 2.5);
    }
  } else if (pose.attackKind === 'rising_dragon' || pose.attackKind === 'launch') {
    drawPoly(
      ctx,
      [[bx + 2, -2 + by], [bx + 15, -18 + by], [bx + 10, -37 + by], [bx + 3, -24 + by]],
      'rgba(250, 204, 21, 0.45)',
      '#FEF08A'
    );
  }

  if (pose.ringFlare > 0.25) {
    const count = pose.ringFlare > 1 ? 6 : 4;
    for (let i = 0; i < count; i++) {
      const a = time * 16 + i * 1.1;
      const dist = 6 + i * 3.2 * pose.ringFlare;
      const rx = bx + pose.frontArmX + Math.cos(a) * dist * 0.7;
      const ry = pose.frontArmY + 2 + by + Math.sin(a) * dist * 0.45;
      drawCircle(ctx, rx, ry, 2.8 + (i === 0 ? 1 : 0), null, '#FACC15');
      drawCircle(ctx, rx, ry, 1.3, '#FEF08A');
    }
    if (state === 'attack' || state === 'sweep' || state === 'dashAttack') {
      ctx.save();
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(bx + 4, -17 + by, 13 + pose.ringFlare * 4, -0.9, 0.9);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Ten Rings Orbit Buff — front half of 5 blazing orbiting golden rings sweeping in front!
  if (pose.ringOrbitTimer > 0) {
    for (let i = 0; i < 5; i++) {
      const a = time * 6.5 + (i * Math.PI * 2) / 5;
      if (Math.sin(a) < 0) continue;
      const rx = bx + Math.cos(a) * 19;
      const ry = -17 + by + Math.sin(a) * 8;
      drawCircle(ctx, rx, ry, 4.4, 'rgba(250, 204, 21, 0.34)', '#FACC15');
      drawCircle(ctx, rx, ry, 2.2, '#FEF08A');
      px(ctx, rx - 0.5, ry - 0.5, 1.5, 1.5, '#FFFFFF');
    }
  }
}

// ─── Hero 3: THE THING (Ben Grimm — ~1.25x Wider Hulking Rocky Powerhouse) ───
function drawThingBody(ctx, pose, state, time) {
  if (pose.prone) {
    pxBox(ctx, -18, -9, 34, 9, '#EA580C');
    px(ctx, -14, -8, 6, 4, '#FB923C');
    px(ctx, -4, -9, 10, 9, '#0284C7');
    px(ctx, -4, -9, 2, 9, '#F8FAFC');
    px(ctx, -16, -7, 4, 2, '#9A3412');
    px(ctx, 8, -7, 5, 2, '#9A3412');
    return;
  }

  const by = pose.bob + pose.bodyY;
  const bx = pose.bodyX;

  drawChargeAura(ctx, 'thing', bx, by, pose.chargeRatio, time);

  if (pose.magicAura > 0) {
    const p = Math.sin(time * 25) * 4;
    drawEllipse(ctx, bx, -18 + by, 22 + p, 24 + p, 'rgba(234, 88, 12, 0.34)');
    drawEllipse(ctx, bx, -18 + by, 15 + p * 0.5, 18 + p * 0.5, 'rgba(250, 204, 21, 0.3)');
  }

  // Thick Bare Rocky Legs
  if (state !== 'ride') {
    pxBox(ctx, bx + pose.backLegX - 3.5, -11 + pose.backLegY + by, 6, 9, '#C2410C');
    px(ctx, bx + pose.backLegX - 2, -9 + pose.backLegY + by, 4, 1, '#7C2D12');
    pxBox(ctx, bx + pose.backLegX - 4, -3 + pose.backLegY + by, 7, 3, '#EA580C');

    pxBox(ctx, bx + pose.frontLegX - 3, -11 + pose.frontLegY + by, 6, 9, '#EA580C');
    px(ctx, bx + pose.frontLegX - 2, -8 + pose.frontLegY + by, 4, 1, '#9A3412');
    px(ctx, bx + pose.frontLegX - 1, -10 + pose.frontLegY + by, 3, 2, '#FB923C');
    pxBox(ctx, bx + pose.frontLegX - 3, -3 + pose.frontLegY + by, 7, 3, '#EA580C');
  } else {
    pxBox(ctx, bx - 5, -9 + by, 10, 5, '#0284C7');
  }

  // Back Hulking Rocky Arm & Boulder Fist
  pxBox(ctx, bx + pose.backArmX - 4, pose.backArmY - 2 + by, 6, 8, '#C2410C');
  pxBox(ctx, bx + pose.backArmX - 5, pose.backArmY + 4 + by, 7, 6, '#EA580C');
  px(ctx, bx + pose.backArmX - 4, pose.backArmY + 6 + by, 5, 1, '#7C2D12');

  // Retro Fantastic Four Sky-Blue Trunks + White Belt + #4 Buckle
  pxBox(ctx, bx - 7.5, -15 + by, 15, 7, '#0284C7');
  px(ctx, bx - 6, -13 + by, 5, 3, '#38BDF8');
  px(ctx, bx - 7.5, -15 + by, 15, 2, '#F8FAFC');
  pxBox(ctx, bx - 2, -15.5 + by, 5, 4.5, '#F8FAFC', '#0F172A');
  px(ctx, bx - 1, -15 + by, 1, 2, '#0284C7');
  px(ctx, bx + 1, -15 + by, 1, 4, '#0284C7');
  px(ctx, bx - 1, -13.5 + by, 3, 1, '#0284C7');

  // Massive Hulking Boulder-Plated Torso (~1.25x wider!)
  pxBox(ctx, bx - 9, -28 + by, 18, 13, '#EA580C');
  px(ctx, bx - 8, -27 + by, 6, 4, '#FB923C');
  px(ctx, bx + 1, -27 + by, 7, 4, '#FB923C');
  px(ctx, bx - 6, -21 + by, 5, 3, '#FDBA74');
  // Cracked stone plating lines
  px(ctx, bx - 8, -23 + by, 16, 1, '#9A3412');
  px(ctx, bx - 1, -27 + by, 1.5, 11, '#7C2D12');
  px(ctx, bx - 5, -19 + by, 10, 1, '#9A3412');
  px(ctx, bx + 4, -23 + by, 1, 7, '#9A3412');
  px(ctx, bx - 5, -27 + by, 1, 5, '#9A3412');

  // Heavy Craggy Head & Overhanging Brow (sunlit amber rim highlight for pop)
  pxBox(ctx, bx - 5, -35 + by, 10, 8, '#EA580C');
  pxBox(ctx, bx - 5.5, -35 + by, 11, 3, '#FB923C');
  px(ctx, bx - 4.5, -35.5 + by, 9, 1, '#FDBA74');
  px(ctx, bx - 5, -32.5 + by, 10, 1.5, '#7C2D12');
  px(ctx, bx + 0, -31.5 + by, 2, 1.5, '#38BDF8');
  px(ctx, bx + 3, -31.5 + by, 2, 1.5, '#38BDF8');
  px(ctx, bx - 2, -29 + by, 6, 1.5, '#7C2D12');
  px(ctx, bx - 1, -29 + by, 4, 1, '#F8FAFC');

  // Front Massive Rocky Arm & Oversized Clobberin' Fist
  const fistGrow = state === 'attack' || state === 'dashAttack' || state === 'plunge' ? 2 : 0;
  pxBox(ctx, bx + pose.frontArmX - 3, pose.frontArmY - 3 + by, 6.5, 7, '#EA580C');
  px(ctx, bx + pose.frontArmX - 2, pose.frontArmY - 2 + by, 4, 2, '#FB923C');
  pxBox(
    ctx,
    bx + pose.frontArmX - 2,
    pose.frontArmY + 2 + by,
    8 + fistGrow,
    7 + fistGrow,
    '#EA580C'
  );
  px(ctx, bx + pose.frontArmX, pose.frontArmY + 3 + by, 5 + fistGrow, 2, '#FB923C');
  px(ctx, bx + pose.frontArmX - 1, pose.frontArmY + 6 + by, 6 + fistGrow, 1, '#9A3412');

  // Thing Signature Visuals: Holding Boulder overhead, Thunderclap Sonic Burst, Clobberin' Slam!
  if (pose.holdingBoulder) {
    const bScale = 0.65 + Math.min(1, pose.chargeRatio) * 0.45;
    const br = 12 * bScale;
    const bcy = -42 + by;
    drawPoly(
      ctx,
      [
        [bx - br, bcy + br * 0.25],
        [bx - br * 0.75, bcy - br * 0.75],
        [bx + br * 0.1, bcy - br],
        [bx + br * 0.9, bcy - br * 0.6],
        [bx + br, bcy + br * 0.3],
        [bx + br * 0.35, bcy + br * 0.75],
        [bx - br * 0.5, bcy + br * 0.7],
      ],
      '#78350F',
      '#050811',
      1.6
    );
    drawPoly(
      ctx,
      [
        [bx - br * 0.65, bcy - br * 0.55],
        [bx + br * 0.1, bcy - br * 0.8],
        [bx + br * 0.65, bcy - br * 0.35],
        [bx, bcy + br * 0.1],
      ],
      '#B45309'
    );
    drawLine(ctx, bx - br * 0.4, bcy - br * 0.2, bx + br * 0.45, bcy + br * 0.35, pose.chargeRatio >= 0.95 ? '#FEF08A' : '#FB923C', 1.5);
  } else if (pose.attackKind === 'thunderclap') {
    drawCircle(ctx, bx + 14, -18 + by, 10, 'rgba(254, 240, 138, 0.38)', '#FACC15');
    drawCircle(ctx, bx + 14, -18 + by, 5, '#FFFFFF');
  } else if (pose.attackKind === 'clobberin_slam' || pose.attackKind === 'slam') {
    drawEllipse(ctx, bx + 13, -3 + by, 14, 5, 'rgba(234, 88, 12, 0.45)', '#FEF08A');
  }
}

// ─── Hero 4: CYCLOPS (Scott Summers — Classic X-Men) ───
function drawCyclopsBody(ctx, pose, state, time) {
  if (pose.prone) {
    pxBox(ctx, -15, -6, 28, 6, '#1D4ED8');
    px(ctx, -6, -6, 6, 6, '#FACC15');
    pxBox(ctx, -19, -7, 6, 6, '#1D4ED8');
    px(ctx, -18, -5, 4, 2, '#EF4444');
    return;
  }

  const by = pose.bob + pose.bodyY;
  const bx = pose.bodyX;

  drawChargeAura(ctx, 'cyclops', bx, by, pose.chargeRatio, time);

  if (pose.magicAura > 0) {
    const p = Math.sin(time * 30) * 4;
    drawEllipse(ctx, bx, -18 + by, 18 + p, 22 + p, 'rgba(239, 68, 68, 0.32)');
  }

  // Legs (Royal blue suit + bright yellow cuffed X-Men boots)
  if (state !== 'ride') {
    pxBox(ctx, bx + pose.backLegX - 2, -12 + pose.backLegY + by, 4, 6, '#1E3A8A');
    pxBox(ctx, bx + pose.backLegX - 2, -6 + pose.backLegY + by, 5, 6, '#EAB308');
    px(ctx, bx + pose.backLegX - 2.5, -6 + pose.backLegY + by, 5, 1.5, '#FACC15');

    pxBox(ctx, bx + pose.frontLegX - 2, -12 + pose.frontLegY + by, 4, 6, '#1D4ED8');
    pxBox(ctx, bx + pose.frontLegX - 2, -6 + pose.frontLegY + by, 5, 6, '#FACC15');
    px(ctx, bx + pose.frontLegX - 2.5, -6 + pose.frontLegY + by, 5.5, 1.5, '#FEF08A');
  } else {
    pxBox(ctx, bx - 3, -9 + by, 6, 5, '#1D4ED8');
  }

  // Back Arm
  pxBox(ctx, bx + pose.backArmX - 2, pose.backArmY + by, 4, 5, '#1E3A8A');
  pxBox(ctx, bx + pose.backArmX - 2, pose.backArmY + 4 + by, 4, 4, '#EAB308');

  // Torso (Royal blue suit + bright yellow X-harness + red X-buckle)
  pxBox(ctx, bx - 4.5, -23 + by, 9.5, 12, '#1D4ED8');
  px(ctx, bx - 4.5, -14 + by, 9.5, 3, '#FACC15');
  px(ctx, bx - 4.5, -14 + by, 9.5, 1.5, '#CA8A04');
  drawLine(ctx, bx - 4, -22 + by, bx + 4, -14 + by, '#FACC15', 2);
  drawLine(ctx, bx + 4, -22 + by, bx - 4, -14 + by, '#EAB308', 1.5);
  drawCircle(ctx, bx, -18.5 + by, 2.5, '#DC2626', '#0F172A');
  px(ctx, bx - 1, -19.5 + by, 2, 2, '#FACC15');

  // Head (cowl, spiky brown hair, blazing ruby-quartz visor)
  pxBox(ctx, bx - 3, -31 + by, 6.5, 8, '#1D4ED8');
  px(ctx, bx - 1, -26 + by, 4.5, 3, '#F2C09B');
  pxBox(ctx, bx - 3.5, -34 + by, 7.5, 3.5, '#78350F');
  px(ctx, bx - 2, -35 + by, 3, 2, '#92400E');
  px(ctx, bx + 1, -34 + by, 3, 1.5, '#B45309');

  pxBox(ctx, bx - 2, -29.5 + by, 7, 3, '#EAB308', '#050811');
  const flare = pose.visorFlare;
  drawEllipse(ctx, bx + 2, -28 + by, 5, 2.5, 'rgba(239, 68, 68, 0.28)');
  px(ctx, bx - 1, -28.8 + by, 5.5, 1.8, flare > 0.3 ? '#FFFFFF' : '#EF4444');
  px(ctx, bx + 1, -28.8 + by, 3, 1, '#FCA5A5');

  // Front Arm — snaps up to visor on beam attacks!
  if (flare > 0.45) {
    pxBox(ctx, bx + 1, -25 + by, 3.5, 5, '#1D4ED8');
    pxBox(ctx, bx + 1, -29 + by, 3.5, 3.5, '#FACC15');
  } else {
    pxBox(ctx, bx + pose.frontArmX - 2, pose.frontArmY + by, 4, 5, '#1D4ED8');
    pxBox(ctx, bx + pose.frontArmX - 2, pose.frontArmY + 4 + by, 4, 4, '#FACC15');
  }

  if (flare > 0.35) {
    const r = 3.5 + flare * 3.5 + Math.sin(time * 40) * 1.2;
    drawCircle(ctx, bx + 5, -28 + by, r + 2, 'rgba(239, 68, 68, 0.45)');
    drawCircle(ctx, bx + 5, -28 + by, r * 0.7, '#EF4444');
    drawCircle(ctx, bx + 5, -28 + by, r * 0.35, '#FFFFFF');
    drawLine(ctx, bx + 5 - r * 1.4, -28 + by, bx + 5 + r * 1.6, -28 + by, '#FCA5A5', 1.5);
    drawLine(ctx, bx + 5, -28 - r * 1.2 + by, bx + 5, -28 + r * 1.2 + by, '#FCA5A5', 1.5);
  }
}

// ─── Public: drawHero ───
export function drawHero(ctx, hero, sx, sy, time = 0) {
  if (!hero) return;
  const invuln = hero.invulnTimer || 0;
  const blinkAlpha = invuln > 0 && Math.floor(invuln * 22) % 2 === 0 ? 0.35 : 1;

  const x = Math.round(sx);
  const y = Math.round(sy - (hero.z || 0));
  const facing = hero.facing === -1 ? -1 : 1;
  const state = hero.state || 'idle';
  const pose = computeHeroPose(state, hero.animTimer || 0, hero.comboStep || 0, time, hero);
  const flash = (hero.flashTimer || 0) > 0;

  ctx.save();
  ctx.globalAlpha *= blinkAlpha;
  drawWithHitFlash(ctx, x, y, flash, (c, dx, dy) => {
    c.save();
    c.translate(dx, dy);
    if (pose.spinAngle) {
      const spinFlip = Math.cos(pose.spinAngle) >= 0 ? facing : -facing;
      c.scale(spinFlip, 1);
    } else {
      c.scale(facing, 1);
    }
    if (pose.lean && !pose.prone) {
      c.rotate(pose.lean);
    }

    switch (hero.id) {
      case 'shangchi':
        drawShangChiBody(c, pose, state, time);
        break;
      case 'thing':
        drawThingBody(c, pose, state, time);
        break;
      case 'cyclops':
        drawCyclopsBody(c, pose, state, time);
        break;
      case 'cap':
      default:
        drawCapBody(c, pose, state, time);
        break;
    }
    c.restore();
  });
  ctx.restore();
}

// ─── Shared Portrait Framing Helper (Cohesive 2x CPS-2 / System 32 Arcade Bevel) ───
function drawFramedAssetPortrait(ctx, img, x, y, size, rimColor = '#FACC15') {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const sz = Math.round(size);
  ctx.save();
  ctx.beginPath();
  ctx.rect(rx, ry, sz, sz);
  ctx.clip();

  const prevSmooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = true;
  // Center-crop source to square so portrait never stretches
  const iw = img.naturalWidth || img.width || sz;
  const ih = img.naturalHeight || img.height || sz;
  const side = Math.min(iw, ih);
  const sx = Math.floor((iw - side) * 0.5);
  const sy = Math.floor((ih - side) * 0.35);
  ctx.drawImage(img, sx, sy, side, side, rx, ry, sz, sz);
  ctx.imageSmoothingEnabled = prevSmooth;

  // Subtle bottom dark vignette & arcade rim-sheen for cohesive CPS-2 look
  const vig = ctx.createLinearGradient(rx, ry, rx, ry + sz);
  vig.addColorStop(0, 'rgba(255,255,255,0.08)');
  vig.addColorStop(0.65, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(5,8,17,0.45)');
  ctx.fillStyle = vig;
  ctx.fillRect(rx, ry, sz, sz);

  // Beveled metallic inner border
  ctx.strokeStyle = 'rgba(5,8,17,0.85)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(rx + 0.5, ry + 0.5, sz - 1, sz - 1);
  ctx.strokeStyle = rimColor;
  ctx.globalAlpha = 0.65;
  ctx.lineWidth = 1;
  ctx.strokeRect(rx + 1.5, ry + 1.5, sz - 3, sz - 3);
  ctx.restore();
}

function drawPortraitBevel(ctx, rimColor = '#FACC15') {
  // Runs inside 64x64 portrait coordinate space
  const vig = ctx.createLinearGradient(0, 0, 0, 64);
  vig.addColorStop(0, 'rgba(255,255,255,0.1)');
  vig.addColorStop(0.7, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(4,6,14,0.42)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, 64, 64);
  ctx.strokeStyle = '#050811';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 62, 62);
  ctx.strokeStyle = rimColor;
  ctx.globalAlpha = 0.65;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(2.5, 2.5, 59, 59);
  ctx.globalAlpha = 1;
}

// ─── Public: drawHeroPortrait (2x HD CPS-2 Arcade Portraits + Painted Asset Support) ───
export function drawHeroPortrait(ctx, heroId, x, y, size = 32) {
  if (heroId === 'shangchi') {
    const img = getAsset('portrait_shangchi');
    if (img) {
      drawFramedAssetPortrait(ctx, img, x, y, size, '#FACC15');
      return;
    }
  }

  const s = size / 64;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.beginPath();
  ctx.rect(0, 0, Math.round(size), Math.round(size));
  ctx.clip();
  ctx.scale(s, s);

  if (heroId === 'cap') {
    // Sam Wilson Captain America — 2x CPS-2 Arcade Bust Portrait
    const bg = ctx.createRadialGradient(34, 24, 4, 32, 32, 46);
    bg.addColorStop(0, '#1D4ED8');
    bg.addColorStop(0.55, '#172554');
    bg.addColorStop(1, '#090D16');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 64, 64);
    // Dramatic diagonal rim burst
    drawPoly(ctx, [[0, 48], [64, 14], [64, 32], [0, 64]], 'rgba(56, 189, 248, 0.14)');

    // Swept Silver EXO-7 Metallic Wing Tips behind shoulders
    drawPoly(ctx, [[-2, 10], [18, 34], [10, 48], [-2, 42]], '#94A3B8', '#050811', 1.6);
    drawLine(ctx, 1, 16, 14, 35, '#F8FAFC', 2);
    drawLine(ctx, 1, 24, 12, 39, '#DC2626', 2);
    drawPoly(ctx, [[66, 8], [46, 32], [54, 46], [66, 38]], '#CBD5E1', '#050811', 1.6);
    drawLine(ctx, 62, 15, 50, 33, '#DC2626', 2);

    // Broad Armored White & Cobalt Shoulders + Silver Chest Star
    drawPoly(ctx, [[4, 64], [10, 42], [54, 42], [60, 64]], '#F8FAFC', '#050811', 1.8);
    drawPoly(ctx, [[19, 44], [45, 44], [48, 64], [16, 64]], '#1E40AF', '#050811', 1.4);
    drawPoly(ctx, [[22, 46], [42, 46], [44, 54], [20, 54]], '#2563EB');
    // Star emblem
    drawPoly(ctx, [[32, 47], [34, 51], [38, 51], [35, 54], [36, 58], [32, 55.5], [28, 58], [29, 54], [26, 51], [30, 51]], '#F8FAFC');
    // Neck & collar
    pxBox(ctx, 25, 36, 14, 9, '#5C331E', '#050811');
    px(ctx, 24, 40, 16, 4, '#DC2626');

    // Angled Sculpted Head, Cowl & Crimson Tactical Goggles
    drawPoly(ctx, [[19, 13], [45, 13], [47, 32], [38, 41], [26, 41], [17, 32]], '#6B3E26', '#050811', 1.8);
    // Warm comic cheek highlight & dark jaw shade
    drawPoly(ctx, [[34, 27], [43, 27], [42, 36], [35, 39]], '#8B5436');
    drawPoly(ctx, [[19, 27], [27, 27], [28, 39], [21, 35]], '#4A2817');
    // Cobalt & Crisp White Tactical Cowl + Ear Fins
    drawPoly(ctx, [[17, 15], [32, 8], [47, 15], [46, 22], [18, 22]], '#1E40AF', '#050811', 1.6);
    drawLine(ctx, 22, 12, 42, 12, '#60A5FA', 2); // Metallic crown rim-light
    // Silver 'A' insignia on forehead
    drawLine(ctx, 32, 11, 29.5, 17.5, '#F8FAFC', 1.6);
    drawLine(ctx, 32, 11, 34.5, 17.5, '#F8FAFC', 1.6);
    drawLine(ctx, 30.2, 15.5, 33.8, 15.5, '#F8FAFC', 1.2);
    // White side cowl panels & chinstrap
    drawPoly(ctx, [[16, 18], [22, 20], [22, 37], [17, 33]], '#F8FAFC', '#050811', 1.4);
    drawPoly(ctx, [[48, 18], [42, 20], [42, 37], [47, 33]], '#E2E8F0', '#050811', 1.4);
    drawLine(ctx, 22, 37, 42, 37, '#CBD5E1', 2);
    // Sleek Red-Tinted Tactical Visor Goggles with Specular Slash!
    drawPoly(ctx, [[19, 20], [45, 20], [44, 28], [34, 27], [30, 27], [20, 28]], '#0F172A', '#050811', 1.4);
    drawPoly(ctx, [[21, 21.5], [31, 22], [30, 26.5], [21.5, 26.5]], '#DC2626');
    drawPoly(ctx, [[33, 22], [43, 21.5], [42.5, 26.5], [34, 26.5]], '#EF4444');
    drawLine(ctx, 22, 22.5, 27, 25.5, '#FCA5A5', 1.5);
    drawLine(ctx, 35, 22.5, 40, 25.5, '#FFFFFF', 1.5);
    // Determined mouth & nose bridge
    px(ctx, 31, 28, 2.5, 4, '#4A2817');
    drawLine(ctx, 27, 34.5, 37, 34, '#2A140A', 1.6);

    // Iconic Circular Vibranium Shield Rim gleaming in lower-right foreground!
    drawCircle(ctx, 56, 56, 15, '#050811');
    drawCircle(ctx, 56, 56, 13.5, '#DC2626');
    drawCircle(ctx, 56, 56, 10, '#F8FAFC');
    drawCircle(ctx, 56, 56, 7, '#DC2626');
    drawCircle(ctx, 56, 56, 4.5, '#1E40AF');
    drawCircle(ctx, 56, 56, 1.8, '#F8FAFC');
    drawLine(ctx, 46, 48, 56, 44, 'rgba(255,255,255,0.8)', 1.5);

    drawPortraitBevel(ctx, '#60A5FA');
  } else if (heroId === 'shangchi') {
    // High-detail 2x CPS-2 fallback portrait if JPG hasn't finished loading
    const bg = ctx.createRadialGradient(32, 28, 4, 32, 32, 46);
    bg.addColorStop(0, '#991B1B');
    bg.addColorStop(0.6, '#450A0A');
    bg.addColorStop(1, '#090D16');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 64, 64);
    // Glowing Golden Ten Rings orbiting behind bust
    drawCircle(ctx, 11, 22, 8, 'rgba(250,204,21,0.18)', '#FACC15');
    drawCircle(ctx, 53, 22, 8, 'rgba(250,204,21,0.18)', '#FACC15');
    drawCircle(ctx, 9, 44, 7, 'rgba(254,240,138,0.2)', '#FEF08A');
    drawCircle(ctx, 55, 44, 7, 'rgba(254,240,138,0.2)', '#FEF08A');
    // Dragonscale crimson shoulders
    drawPoly(ctx, [[10, 64], [15, 44], [49, 44], [54, 64]], '#DC2626', '#050811', 1.8);
    drawPoly(ctx, [[24, 44], [40, 44], [32, 54]], '#E5A97C', '#D97706', 1.4);
    // Sculpted face + intense gaze + swept dark hair
    drawPoly(ctx, [[20, 16], [44, 16], [44, 36], [36, 44], [28, 44], [20, 36]], '#E5A97C', '#050811', 1.6);
    drawPoly(ctx, [[16, 20], [18, 8], [34, 5], [48, 10], [49, 22], [44, 17], [36, 13], [22, 16]], '#0F172A', '#050811', 1.6);
    drawLine(ctx, 22, 10, 38, 9, '#334155', 2);
    px(ctx, 23, 25, 7, 2.5, '#0F172A');
    px(ctx, 35, 25, 7, 2.5, '#0F172A');
    px(ctx, 25, 27.5, 4, 2, '#FFFFFF');
    px(ctx, 36, 27.5, 4, 2, '#FFFFFF');
    drawLine(ctx, 28, 37, 36, 36.5, '#9A5B3C', 1.6);
    drawPortraitBevel(ctx, '#FACC15');
  } else if (heroId === 'thing') {
    // The Thing (Ben Grimm) — 2x CPS-2 Craggy Rock Bust Portrait!
    const bg = ctx.createRadialGradient(34, 26, 6, 32, 32, 46);
    bg.addColorStop(0, '#0284C7');
    bg.addColorStop(0.55, '#0C4A6E');
    bg.addColorStop(1, '#090D16');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 64, 64);
    // Warm comic rim aura behind rocky shoulders
    drawCircle(ctx, 34, 34, 28, 'rgba(251, 146, 60, 0.22)');

    // Hulking Boulder Shoulders + F4 Blue/White Collar Accent
    drawPoly(ctx, [[-2, 64], [4, 42], [22, 38], [44, 38], [60, 42], [66, 64]], '#EA580C', '#050811', 2);
    drawPoly(ctx, [[4, 44], [20, 40], [18, 52], [2, 54]], '#FB923C');
    drawPoly(ctx, [[44, 40], [59, 44], [61, 54], [45, 52]], '#FDBA74');
    // Craggy shoulder cracks
    drawLine(ctx, 14, 43, 18, 62, '#7C2D12', 2);
    drawLine(ctx, 48, 43, 46, 62, '#7C2D12', 2);
    drawPoly(ctx, [[22, 54], [42, 54], [44, 64], [20, 64]], '#0284C7', '#F8FAFC', 1.8);

    // Massive Multi-Faceted Rocky Head
    drawPoly(ctx, [[14, 15], [24, 8], [42, 8], [52, 16], [51, 38], [43, 48], [22, 48], [13, 38]], '#EA580C', '#050811', 2);
    // Sunlit top rock plates & deep shadow side
    drawPoly(ctx, [[16, 15], [25, 9], [34, 10], [31, 20], [15, 20]], '#FB923C');
    drawPoly(ctx, [[35, 10], [43, 9], [50, 16], [49, 21], [34, 20]], '#FDBA74');
    drawPoly(ctx, [[14, 26], [23, 26], [24, 46], [15, 38]], '#C2410C');
    // Iconic Craggy Forehead Fissures
    drawLine(ctx, 33, 9, 31, 22, '#7C2D12', 2);
    drawLine(ctx, 22, 11, 26, 20, '#9A3412', 1.5);
    drawLine(ctx, 44, 12, 40, 21, '#9A3412', 1.5);

    // Heavy Angular Overhanging Brow Ridge!
    drawPoly(ctx, [[11, 20], [28, 22], [36, 22], [53, 19], [51, 28], [34, 27], [30, 27], [13, 28]], '#FB923C', '#050811', 1.8);
    drawLine(ctx, 14, 21, 51, 20.5, '#FDBA74', 2);
    // Deep brow shadow pocket
    drawPoly(ctx, [[15, 27], [50, 27], [48, 34], [17, 34]], '#5B1E08');
    // Fierce Piercing Sky-Blue Eyes!
    pxBox(ctx, 20, 28.5, 8, 4.5, '#38BDF8', '#050811');
    pxBox(ctx, 37, 28.5, 8, 4.5, '#38BDF8', '#050811');
    px(ctx, 22, 29.2, 4, 2.2, '#E0F2FE');
    px(ctx, 39, 29.2, 4, 2.2, '#E0F2FE');

    // Broad Gritting Heroic Jaw & Teeth ("It's Clobberin' Time!")
    drawPoly(ctx, [[19, 37], [46, 37], [44, 44], [21, 44]], '#5B1E08', '#050811', 1.5);
    drawPoly(ctx, [[21, 38.2], [44, 38.2], [43, 42.5], [22, 42.5]], '#F8FAFC');
    for (let tx = 26; tx <= 40; tx += 4.5) {
      drawLine(ctx, tx, 38, tx, 42.8, '#94A3B8', 1.2);
    }
    drawLine(ctx, 21, 40.5, 44, 40.5, '#CBD5E1', 1);

    drawPortraitBevel(ctx, '#FB923C');
  } else {
    // Cyclops (Scott Summers) — 2x CPS-2 X-Men Arcade Bust Portrait!
    const bg = ctx.createRadialGradient(36, 24, 4, 32, 32, 46);
    bg.addColorStop(0, '#7F1D1D');
    bg.addColorStop(0.45, '#1E1B4B');
    bg.addColorStop(1, '#090D16');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 64, 64);
    // Dramatic ruby energy wash behind visor
    drawPoly(ctx, [[0, 18], [64, 12], [64, 32], [0, 36]], 'rgba(239, 68, 68, 0.22)');

    // Royal Blue Armored Shoulders + Bold Gold-Yellow X-Harness & Red X-Buckle!
    drawPoly(ctx, [[6, 64], [12, 44], [52, 44], [58, 64]], '#1D4ED8', '#050811', 1.8);
    drawPoly(ctx, [[38, 45], [52, 45], [56, 63], [40, 63]], '#2563EB'); // Rim highlight
    drawLine(ctx, 13, 44, 51, 64, '#FACC15', 7);
    drawLine(ctx, 51, 44, 13, 64, '#EAB308', 6);
    drawLine(ctx, 14, 44, 51, 63, '#FEF08A', 2);
    drawCircle(ctx, 32, 54, 6.5, '#DC2626', '#050811');
    drawLine(ctx, 28.5, 50.5, 35.5, 57.5, '#FACC15', 2);
    drawLine(ctx, 35.5, 50.5, 28.5, 57.5, '#FACC15', 2);

    // Sculpted Head & Royal Blue Cowl
    drawPoly(ctx, [[19, 14], [45, 14], [46, 35], [38, 45], [26, 45], [18, 35]], '#1D4ED8', '#050811', 1.8);
    drawLine(ctx, 44, 16, 45, 34, '#60A5FA', 2); // Comic blue rim-light
    // Exposed Sharp Jaw & Chin
    drawPoly(ctx, [[22, 30], [42, 30], [41, 38], [36, 44], [28, 44], [23, 38]], '#F2C09B', '#050811', 1.4);
    drawPoly(ctx, [[22, 30], [28, 31], [29, 43], [23, 38]], '#D49A74'); // Jaw shadow
    drawLine(ctx, 27, 38, 37, 37.5, '#8A4B30', 1.6);

    // Dynamic Wind-Swept Spiky Chestnut Hair!
    drawPoly(
      ctx,
      [[15, 18], [16, 9], [24, 5], [27, 9], [34, 4], [38, 8], [46, 6], [49, 14], [46, 19], [18, 19]],
      '#78350F',
      '#050811',
      1.6
    );
    drawLine(ctx, 21, 10, 32, 8, '#B45309', 2);
    drawLine(ctx, 34, 9, 45, 10, '#D97706', 1.8);

    // Iconic Blazing Metallic Gold & Crimson Ruby-Quartz Visor!
    drawPoly(ctx, [[15, 20], [49, 20], [48, 31], [35, 29.5], [29, 29.5], [16, 31]], '#EAB308', '#050811', 1.8);
    drawLine(ctx, 17, 21.5, 47, 21.5, '#FEF08A', 1.6);
    // Intense Glowing Crimson Visor Slit + Optic Flare Rays!
    px(ctx, 18, 23, 28, 5, '#DC2626');
    px(ctx, 20, 24, 24, 3, '#EF4444');
    px(ctx, 24, 24.5, 16, 2, '#FCA5A5');
    px(ctx, 30, 24.8, 8, 1.5, '#FFFFFF');
    // Dramatic ruby lens flare starburst!
    drawCircle(ctx, 38, 25.5, 7, 'rgba(239, 68, 68, 0.45)');
    drawLine(ctx, 22, 25.5, 56, 25.5, 'rgba(255, 255, 255, 0.85)', 1.5);
    drawLine(ctx, 38, 16, 38, 35, 'rgba(252, 165, 165, 0.75)', 1.5);
    drawCircle(ctx, 38, 25.5, 2.5, '#FFFFFF');

    drawPortraitBevel(ctx, '#EF4444');
  }

  ctx.restore();
}

// ─── Public: drawBossPortrait (2x HD CPS-2 + Painted Boss Assets + God Emperor Doom P3!) ───
export function drawBossPortrait(ctx, bossId, phase = 1, x = 0, y = 0, size = 26) {
  if (bossId === 'sentinel_omega') {
    const img = getAsset('portrait_sentinel_omega');
    if (img) {
      drawFramedAssetPortrait(ctx, img, x, y, size, '#DB2777');
      return;
    }
  }
  if (bossId === 'doctor_doom' && (phase || 1) < 3) {
    const img = getAsset('portrait_doctor_doom');
    if (img) {
      drawFramedAssetPortrait(ctx, img, x, y, size, '#22C55E');
      return;
    }
  }

  const s = size / 64;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.beginPath();
  ctx.rect(0, 0, Math.round(size), Math.round(size));
  ctx.clip();
  ctx.scale(s, s);

  if (bossId === 'doctor_doom' && phase >= 3) {
    // PHASE 3: GOD EMPEROR DOOM — Radiant White & Gold Imperial Regalia + World Heart Aura!
    const bg = ctx.createRadialGradient(32, 30, 4, 32, 32, 46);
    bg.addColorStop(0, '#FEF08A');
    bg.addColorStop(0.4, '#10B981');
    bg.addColorStop(0.75, '#064E3B');
    bg.addColorStop(1, '#090D16');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 64, 64);

    // Radiant golden Yggdrasil halo rings & chaos lightning
    drawCircle(ctx, 32, 28, 25, null, '#FACC15');
    drawCircle(ctx, 32, 28, 20, null, 'rgba(255,255,255,0.75)');
    drawLine(ctx, 4, 14, 16, 24, '#FEF08A', 2);
    drawLine(ctx, 60, 12, 48, 24, '#6EE7B7', 2);
    drawLine(ctx, 8, 48, 18, 38, '#6EE7B7', 1.8);
    drawLine(ctx, 56, 48, 46, 38, '#FEF08A', 1.8);

    // White & Gold God Emperor Mantle + Twin Gold Clasps + World Heart Core
    drawPoly(ctx, [[4, 64], [12, 40], [52, 40], [60, 64]], '#F8FAFC', '#050811', 2);
    drawPoly(ctx, [[16, 44], [48, 44], [52, 64], [12, 64]], '#E2E8F0');
    drawCircle(ctx, 18, 48, 5, '#FACC15', '#050811');
    drawCircle(ctx, 46, 48, 5, '#FACC15', '#050811');
    drawLine(ctx, 22, 49, 42, 49, '#FACC15', 2.5);
    // Blazing World Heart chest core
    drawCircle(ctx, 32, 57, 7, 'rgba(16, 185, 129, 0.55)');
    drawCircle(ctx, 32, 57, 4.5, '#10B981', '#FACC15');
    drawCircle(ctx, 32, 57, 2.2, '#FFFFFF');

    // Pure White & Gold Imperial Hood
    drawPoly(ctx, [[11, 46], [13, 14], [32, 5], [51, 14], [53, 46], [42, 44], [22, 44]], '#F8FAFC', '#050811', 2);
    drawPoly(ctx, [[15, 42], [17, 17], [32, 10], [47, 17], [49, 42]], '#0F172A');
    drawLine(ctx, 14, 15, 32, 7, '#FACC15', 2.2);
    drawLine(ctx, 50, 15, 32, 7, '#FACC15', 2.2);

    // Sculpted Chrome-Silver Iron Mask + Blazing White-Gold God Eyes
    drawPoly(ctx, [[20, 17], [44, 17], [45, 35], [38, 44], [26, 44], [19, 35]], '#F8FAFC', '#050811', 1.8);
    drawPoly(ctx, [[20, 17], [32, 17], [32, 44], [26, 44], [19, 35]], '#CBD5E1');
    // Piercing God Emperor eyes
    drawPoly(ctx, [[22, 24], [30, 26], [29, 29], [22, 28]], '#050811');
    drawPoly(ctx, [[42, 24], [34, 26], [35, 29], [42, 28]], '#050811');
    px(ctx, 23.5, 25.5, 5, 2.2, '#FEF08A');
    px(ctx, 35.5, 25.5, 5, 2.2, '#FEF08A');
    px(ctx, 25, 26, 2.5, 1.2, '#FFFFFF');
    px(ctx, 37, 26, 2.5, 1.2, '#FFFFFF');
    // Iron mouth grille
    pxBox(ctx, 24, 34, 16, 6, '#64748B', '#050811');
    for (let gx = 27; gx <= 37; gx += 3) {
      drawLine(ctx, gx, 34, gx, 40, '#0F172A', 1.4);
    }

    drawPortraitBevel(ctx, '#FACC15');
  } else if (bossId === 'doctor_doom') {
    // Classic Latverian Doctor Doom fallback if JPG not loaded yet
    const bg = ctx.createRadialGradient(32, 28, 4, 32, 32, 46);
    bg.addColorStop(0, '#16A34A');
    bg.addColorStop(0.55, '#052E16');
    bg.addColorStop(1, '#090D16');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 64, 64);
    drawPoly(ctx, [[6, 64], [14, 42], [50, 42], [58, 64]], '#15803D', '#050811', 2);
    drawCircle(ctx, 19, 48, 4.5, '#EAB308', '#050811');
    drawCircle(ctx, 45, 48, 4.5, '#EAB308', '#050811');
    drawPoly(ctx, [[12, 46], [14, 14], [32, 6], [50, 14], [52, 46]], '#15803D', '#050811', 2);
    drawPoly(ctx, [[16, 42], [18, 17], [32, 11], [46, 17], [48, 42]], '#050811');
    drawPoly(ctx, [[21, 18], [43, 18], [44, 35], [37, 43], [27, 43], [20, 35]], '#CBD5E1', '#050811', 1.8);
    px(ctx, 24, 26, 5, 2.5, '#22C55E');
    px(ctx, 35, 26, 5, 2.5, '#22C55E');
    pxBox(ctx, 25, 34, 14, 5, '#475569', '#050811');
    drawPortraitBevel(ctx, '#22C55E');
  } else if (bossId === 'doombot_prime') {
    // Super-Doombot Prime — 2x CPS-2 Chrome & Emerald Cannon Mech Portrait!
    const bg = ctx.createRadialGradient(32, 26, 4, 32, 32, 46);
    bg.addColorStop(0, '#10B981');
    bg.addColorStop(0.55, '#064E3B');
    bg.addColorStop(1, '#090D16');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 64, 64);

    // Twin Glowing Shoulder Plasma Cannons!
    pxBox(ctx, 4, 24, 14, 26, '#475569', '#050811');
    pxBox(ctx, 46, 24, 14, 26, '#64748B', '#050811');
    drawCircle(ctx, 11, 31, 4.5, '#22C55E', '#050811');
    drawCircle(ctx, 53, 31, 4.5, '#22C55E', '#050811');
    drawCircle(ctx, 11, 31, 2, '#FFFFFF');
    drawCircle(ctx, 53, 31, 2, '#FFFFFF');

    // Armored Chrome Shoulders & Emerald War-Mantle
    drawPoly(ctx, [[8, 64], [14, 45], [50, 45], [56, 64]], '#CBD5E1', '#050811', 2);
    drawPoly(ctx, [[22, 47], [42, 47], [44, 64], [20, 64]], '#15803D', '#050811', 1.6);
    drawCircle(ctx, 32, 56, 5, '#22C55E', '#050811');

    // Heavy Angular Brushed-Chrome Doombot Head + Emerald Hood Crest
    drawPoly(ctx, [[16, 14], [32, 8], [48, 14], [49, 24], [15, 24]], '#15803D', '#050811', 1.8);
    drawPoly(ctx, [[18, 18], [46, 18], [47, 39], [39, 48], [25, 48], [17, 39]], '#E2E8F0', '#050811', 2);
    drawPoly(ctx, [[18, 18], [32, 18], [32, 48], [25, 48], [17, 39]], '#94A3B8');
    drawLine(ctx, 34, 20, 44, 20, '#FFFFFF', 2); // Chrome highlight
    // Blazing Emerald Optic Slits
    drawPoly(ctx, [[21, 26], [30, 28], [29, 32], [21, 31]], '#050811');
    drawPoly(ctx, [[43, 26], [34, 28], [35, 32], [43, 31]], '#050811');
    px(ctx, 22, 28, 6.5, 2.5, '#22C55E');
    px(ctx, 35.5, 28, 6.5, 2.5, '#22C55E');
    px(ctx, 24, 28.5, 3, 1.2, '#BBF7D0');
    px(ctx, 37.5, 28.5, 3, 1.2, '#BBF7D0');
    // Armored jaw vent grille
    pxBox(ctx, 23, 37, 18, 7, '#334155', '#050811');
    for (let gx = 26; gx <= 38; gx += 4) {
      drawLine(ctx, gx, 37, gx, 44, '#0F172A', 1.5);
    }

    drawPortraitBevel(ctx, '#22C55E');
  } else if (bossId === 'haazareth_coven') {
    // The Haazareth Coven — 2x CPS-2 Masked Witch Trio Portrait (Emerald, Amethyst, Heliodor!)
    const bg = ctx.createRadialGradient(32, 26, 4, 32, 32, 46);
    bg.addColorStop(0, '#581C87');
    bg.addColorStop(0.55, '#1E1B4B');
    bg.addColorStop(1, '#090D16');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 64, 64);

    // Left Sister: Amethyst Witch
    drawPoly(ctx, [[2, 64], [5, 28], [16, 18], [26, 28], [28, 64]], '#581C87', '#050811', 1.6);
    drawPoly(ctx, [[10, 30], [22, 30], [20, 44], [12, 44]], '#E9D5FF', '#050811', 1.2);
    px(ctx, 12, 35, 3, 2, '#A855F7');
    px(ctx, 17, 35, 3, 2, '#A855F7');

    // Right Sister: Heliodor Witch
    drawPoly(ctx, [[36, 64], [38, 28], [48, 18], [59, 28], [62, 64]], '#B45309', '#050811', 1.6);
    drawPoly(ctx, [[42, 30], [54, 30], [52, 44], [44, 44]], '#FEF08A', '#050811', 1.2);
    px(ctx, 44, 35, 3, 2, '#F59E0B');
    px(ctx, 49, 35, 3, 2, '#F59E0B');

    // Center Arch-Witch: Emerald Coven Leader (Foreground!)
    drawPoly(ctx, [[14, 64], [19, 24], [32, 10], [45, 24], [50, 64]], '#065F46', '#050811', 1.8);
    drawPoly(ctx, [[20, 22], [13, 8], [26, 17]], '#10B981', '#050811', 1.4); // Left horn crest
    drawPoly(ctx, [[44, 22], [51, 8], [38, 17]], '#10B981', '#050811', 1.4); // Right horn crest
    // Gilded Occult Mask
    drawPoly(ctx, [[23, 23], [41, 23], [40, 41], [32, 47], [24, 41]], '#FACC15', '#050811', 1.6);
    drawPoly(ctx, [[23, 23], [32, 23], [32, 47], [24, 41]], '#EAB308');
    // Glowing white-emerald eyes
    px(ctx, 25.5, 30, 4.5, 2.5, '#050811');
    px(ctx, 34, 30, 4.5, 2.5, '#050811');
    px(ctx, 26.5, 30.5, 3, 1.5, '#A7F3D0');
    px(ctx, 35, 30.5, 3, 1.5, '#A7F3D0');
    // Floating Coven Sister Orbs at top
    drawCircle(ctx, 13, 12, 3.5, '#A855F7', '#F3E8FF');
    drawCircle(ctx, 32, 7, 4, '#10B981', '#A7F3D0');
    drawCircle(ctx, 51, 12, 3.5, '#F59E0B', '#FEF08A');

    drawPortraitBevel(ctx, '#A855F7');
  } else {
    // Master Sentinel Omega fallback if JPG not loaded yet
    const bg = ctx.createRadialGradient(32, 26, 4, 32, 32, 46);
    bg.addColorStop(0, '#9333EA');
    bg.addColorStop(0.55, '#3B0764');
    bg.addColorStop(1, '#090D16');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 64, 64);
    drawPoly(ctx, [[6, 64], [14, 44], [50, 44], [58, 64]], '#581C87', '#050811', 2);
    drawPoly(ctx, [[16, 16], [32, 7], [48, 16], [47, 42], [38, 49], [26, 49], [17, 42]], '#7E22CE', '#050811', 2);
    drawPoly(ctx, [[22, 11], [32, 5], [42, 11], [38, 18], [26, 18]], '#DC2626', '#050811', 1.6);
    px(ctx, 21, 25, 9, 4, '#EF4444');
    px(ctx, 34, 25, 9, 4, '#EF4444');
    px(ctx, 24, 26, 4, 2, '#FEF08A');
    px(ctx, 37, 26, 4, 2, '#FEF08A');
    drawPortraitBevel(ctx, '#DB2777');
  }

  ctx.restore();
}

// ─── Enemy Minions & Bosses ───
function drawDoombot(ctx, enemy, time) {
  const t = enemy.animTimer || time;
  const walk = enemy.state === 'walk' ? Math.sin(t * 11) : 0;
  const atk = enemy.state === 'attack';
  const hurt = enemy.state === 'hurt';

  if (enemy.state === 'knockdown') {
    pxBox(ctx, -14, -6, 26, 6, '#64748B');
    px(ctx, -10, -6, 12, 5, '#15803D');
    px(ctx, -15, -5, 3, 2, '#22C55E');
    return;
  }

  const bx = hurt ? -2 : atk ? 3 : 0;
  const by = Math.abs(walk) * -1.5;

  drawPoly(
    ctx,
    [
      [bx - 4, -22 + by],
      [bx - 10, -5 + by],
      [bx - 6, -4 + by],
      [bx - 2, -9 + by],
      [bx + 2, -5 + by],
      [bx + 3, -20 + by],
    ],
    '#14532D',
    '#090D16'
  );

  pxBox(ctx, bx - 4 - walk * 4, -10 + by, 4, 10, '#475569');
  pxBox(ctx, bx + 1 + walk * 4, -10 + by, 4, 10, '#64748B');
  px(ctx, bx + 1 + walk * 4, -4 + by, 5, 4, '#334155');

  pxBox(ctx, bx - 5, -22 + by, 10, 12, '#64748B');
  px(ctx, bx - 5, -21 + by, 10, 9, '#15803D');
  px(ctx, bx - 5, -13 + by, 10, 2, '#422006');
  px(ctx, bx - 1, -13 + by, 2, 2, '#EAB308');
  px(ctx, bx - 4, -21 + by, 2, 2, '#EAB308');
  px(ctx, bx + 2, -21 + by, 2, 2, '#EAB308');

  pxBox(ctx, bx - 4, -30 + by, 8, 8, '#15803D');
  pxBox(ctx, bx - 2.5, -29 + by, 5.5, 6.5, '#94A3B8');
  px(ctx, bx - 1, -27 + by, 2, 1.5, '#22C55E');
  px(ctx, bx + 1.5, -27 + by, 2, 1.5, '#22C55E');
  px(ctx, bx - 1, -24.5 + by, 4, 1, '#334155');

  const armX = atk ? 11 : 5;
  pxBox(ctx, bx + armX - 2, -20 + by, 5, 5, '#64748B');
  pxBox(ctx, bx + armX, -18 + by, 4, 4, '#94A3B8');
}

function drawStriker(ctx, enemy, time) {
  const t = enemy.animTimer || time;
  const tele = (enemy.telegraphTimer || 0) > 0;
  const walk = enemy.state === 'walk' || enemy.state === 'dash' ? Math.sin(t * 16) : 0;
  const atk = enemy.state === 'attack' || enemy.state === 'dashAttack';
  if (enemy.state === 'knockdown') {
    pxBox(ctx, -14, -5, 26, 5, '#064E3B');
    px(ctx, -8, -5, 8, 3, '#84CC16');
    return;
  }

  const crouch = tele ? 4 : 0;
  const bx = atk ? 5 : tele ? -3 : 0;
  const by = crouch + Math.abs(walk) * -1.5;

  pxBox(ctx, bx - 4 - walk * 5, -10 + by, 3.5, 10 - crouch * 0.5, '#0F172A');
  pxBox(ctx, bx + 1 + walk * 5, -10 + by, 3.5, 10 - crouch * 0.5, '#064E3B');

  pxBox(ctx, bx - 4.5, -21 + by, 9, 11, '#0F172A');
  px(ctx, bx - 3.5, -20 + by, 7, 8, '#064E3B');
  px(ctx, bx - 1, -19 + by, 2, 6, '#10B981');

  pxBox(ctx, bx - 3, -29 + by, 6.5, 7, '#0F172A');
  px(ctx, bx - 1, -27 + by, 5, 2, '#84CC16');

  const gx = atk ? 12 : tele ? 5 : 6;
  const gy = tele ? -15 + by : -19 + by;
  pxBox(ctx, bx - 6, -18 + by, 4, 5, '#064E3B');
  pxBox(ctx, bx + gx - 2, gy, 6, 5, '#65A30D');
  px(ctx, bx + gx, gy + 1, 4, 3, '#BEF264');

  if (tele || atk) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 40);
    drawCircle(ctx, bx + gx + 2, gy + 2, 5 + pulse * 3, 'rgba(132, 204, 22, 0.45)');
    drawLine(ctx, bx + gx + 2, gy + 2, bx + gx + 10, gy - 3, '#D9F99D', 1.5);
    drawLine(ctx, bx + gx + 2, gy + 2, bx + gx + 9, gy + 6, '#84CC16', 1.5);
    if (tele) {
      px(ctx, bx - 1, -36 + by, 2, 4, '#BEF264');
      px(ctx, bx - 1, -31 + by, 2, 1.5, '#BEF264');
    }
  }
}

function drawPhalanx(ctx, enemy, time) {
  const t = enemy.animTimer || time;
  const walk = enemy.state === 'walk' ? Math.sin(t * 9) : 0;
  const atk = enemy.state === 'attack';
  const blocking = !!enemy.blocking;
  if (enemy.state === 'knockdown') {
    pxBox(ctx, -16, -7, 30, 7, '#3F6212');
    pxBox(ctx, 2, -9, 10, 9, '#10B981');
    return;
  }

  const bx = atk ? 4 : 0;
  const by = Math.abs(walk) * -1;

  pxBox(ctx, bx - 5 - walk * 3.5, -11 + by, 5, 11, '#365314');
  pxBox(ctx, bx + 1 + walk * 3.5, -11 + by, 5, 11, '#475569');

  pxBox(ctx, bx - 6.5, -24 + by, 13, 13, '#3F6212');
  px(ctx, bx - 5, -23 + by, 10, 5, '#64748B');
  px(ctx, bx - 2, -21 + by, 4, 3, '#10B981');

  pxBox(ctx, bx - 4, -32 + by, 8, 8, '#64748B');
  px(ctx, bx - 1, -35 + by, 3, 4, '#10B981');
  px(ctx, bx, -29 + by, 4, 2, '#6EE7B7');

  const shX = blocking ? bx + 8 : atk ? bx + 12 : bx + 7;
  const shY = -16 + by;
  drawPoly(
    ctx,
    [
      [shX - 2, shY - 13],
      [shX + 4, shY - 10],
      [shX + 5, shY + 10],
      [shX - 2, shY + 13],
      [shX - 5, shY + 9],
      [shX - 5, shY - 9],
    ],
    blocking ? '#34D399' : '#059669',
    '#090D16'
  );
  drawPoly(
    ctx,
    [
      [shX - 1, shY - 9],
      [shX + 2.5, shY - 7],
      [shX + 3, shY + 7],
      [shX - 1, shY + 9],
      [shX - 3, shY + 6],
      [shX - 3, shY - 6],
    ],
    blocking ? '#A7F3D0' : '#10B981'
  );
  if (blocking) {
    const p = 0.5 + 0.5 * Math.sin(time * 24);
    drawEllipse(ctx, shX + 1, shY, 7 + p * 2, 15 + p * 2, 'rgba(16, 185, 129, 0.32)', '#6EE7B7');
  }
}

function drawDrone(ctx, enemy, time) {
  const tele = (enemy.telegraphTimer || 0) > 0;
  const hoverY = -18 + Math.sin(time * 6 + (enemy.x || 0) * 0.05) * 3.5;
  if (enemy.state === 'knockdown') {
    drawCircle(ctx, 0, -6, 7, '#64748B', '#090D16');
    px(ctx, -3, -8, 6, 2, '#EF4444');
    return;
  }

  const wingFlap = Math.sin(time * 18) * 2;
  drawPoly(ctx, [[-3, hoverY - 4], [-11, hoverY - 10 + wingFlap], [-7, hoverY - 1]], '#94A3B8', '#090D16');
  drawPoly(ctx, [[-3, hoverY + 4], [-11, hoverY + 10 - wingFlap], [-7, hoverY + 1]], '#64748B', '#090D16');
  drawPoly(ctx, [[0, hoverY - 6], [5, hoverY - 13], [3, hoverY - 5]], '#CBD5E1', '#090D16');

  drawCircle(ctx, 0, hoverY, 8, '#CBD5E1', '#090D16');
  drawCircle(ctx, -1, hoverY - 1, 5.5, '#64748B');
  drawEllipse(ctx, 0, hoverY, 8, 3, null, '#22C55E');
  drawCircle(ctx, 4, hoverY, 3.2, '#0F172A');
  drawCircle(ctx, 4.5, hoverY, 2.1, tele ? '#EF4444' : '#22C55E');
  px(ctx, 5, hoverY - 1, 1, 1, '#FFFFFF');

  if (tele) {
    const r = 6 + Math.sin(time * 36) * 2;
    drawCircle(ctx, 11, hoverY, r, 'rgba(239, 68, 68, 0.25)', '#EF4444');
    drawCircle(ctx, 11, hoverY, 2.5, '#FEF08A');
  }
}

function drawAcolyte(ctx, enemy, time) {
  const tele = (enemy.telegraphTimer || 0) > 0;
  const bob = Math.sin(time * 5) * 2;
  if (enemy.state === 'knockdown') {
    pxBox(ctx, -15, -6, 28, 6, '#6B21A8');
    px(ctx, -10, -5, 16, 2, '#10B981');
    return;
  }

  const by = -2 + bob;
  drawPoly(
    ctx,
    [
      [-5, -23 + by],
      [5, -23 + by],
      [9, 0 + by],
      [-9, 0 + by],
    ],
    '#581C87',
    '#090D16'
  );
  px(ctx, -3, -22 + by, 6, 21, '#6B21A8');
  px(ctx, -1, -21 + by, 2, 20, '#10B981');
  px(ctx, -6, -1 + by, 12, 1.5, '#10B981');

  drawPoly(ctx, [[-5, -23 + by], [0, -34 + by], [6, -23 + by]], '#4C1D95', '#090D16');
  pxBox(ctx, -2, -29 + by, 5, 5.5, '#EAB308');
  px(ctx, 0, -27.5 + by, 3, 1.5, '#C084FC');

  const staffLift = tele ? -7 : 0;
  drawLine(ctx, 7, -2 + by, 9, -30 + staffLift + by, '#78350F', 2);
  drawCircle(ctx, 9, -31 + staffLift + by, tele ? 4.5 : 3, tele ? '#FFFFFF' : '#C084FC', '#10B981');

  for (let i = 0; i < 3; i++) {
    const a = time * (tele ? 9 : 3.5) + (i * Math.PI * 2) / 3;
    const rx = Math.cos(a) * (tele ? 15 : 11);
    const ry = -16 + by + Math.sin(a) * 5;
    px(ctx, rx - 1.5, ry - 1.5, 3, 3, tele ? '#F0ABFC' : '#C084FC');
    px(ctx, rx - 0.5, ry - 0.5, 1, 1, '#FFFFFF');
  }
}

function drawSentinel(ctx, enemy, time) {
  const t = enemy.animTimer || time;
  const walk = enemy.state === 'walk' ? Math.sin(t * 7.5) : 0;
  const tele = (enemy.telegraphTimer || 0) > 0;
  const atk = enemy.state === 'attack';
  if (enemy.state === 'knockdown') {
    pxBox(ctx, -22, -10, 42, 10, '#581C87');
    px(ctx, -10, -9, 14, 7, '#DB2777');
    drawCircle(ctx, -2, -5, 3, '#22C55E');
    return;
  }

  const bx = atk ? 4 : 0;
  const by = Math.abs(walk) * -1.5;

  pxBox(ctx, bx - 7 - walk * 4, -15 + by, 6.5, 15, '#4C1D95');
  px(ctx, bx - 6 - walk * 4, -7 + by, 5, 3, '#DB2777');
  pxBox(ctx, bx + 1 + walk * 4, -15 + by, 6.5, 15, '#581C87');
  px(ctx, bx + 2 + walk * 4, -7 + by, 5, 3, '#DB2777');

  pxBox(ctx, bx - 10, -34 + by, 20, 19, '#581C87');
  px(ctx, bx - 9, -33 + by, 18, 7, '#7E22CE');
  px(ctx, bx - 8, -25 + by, 16, 4, '#DB2777');
  drawCircle(ctx, bx + 1, -27 + by, 4.5, '#064E3B', '#090D16');
  drawCircle(ctx, bx + 1, -27 + by, 3, tele ? '#FFFFFF' : '#22C55E');
  drawCircle(ctx, bx + 1, -27 + by, 1.4, '#86EFAC');

  pxBox(ctx, bx - 5, -44 + by, 10, 10, '#7E22CE');
  px(ctx, bx - 5, -45 + by, 10, 3, '#DB2777');
  px(ctx, bx - 1, -40 + by, 5.5, 2.2, '#22C55E');
  px(ctx, bx + 1, -40 + by, 3, 1, '#BBF7D0');

  const armY = tele ? -39 + by : atk ? -26 + by : -29 + by;
  const armX = atk ? 13 : 9;
  pxBox(ctx, bx - 13, armY, 6, 11, '#4C1D95');
  pxBox(ctx, bx + armX - 2, armY, 6.5, 11, '#7E22CE');
  px(ctx, bx + armX - 2, armY + 7, 6.5, 4, '#DB2777');
  if (tele || atk) {
    drawCircle(ctx, bx + armX + 2, armY + 9, 4.5, 'rgba(34, 197, 94, 0.55)');
    drawCircle(ctx, bx + armX + 2, armY + 9, 2, '#FFFFFF');
  }
}

function drawThief(ctx, enemy, time) {
  const isMagic = enemy.id === 'thief_magic';
  const hoodColor = isMagic ? '#2563EB' : '#16A34A';
  const hoodDark = isMagic ? '#1E3A8A' : '#14532D';
  const sackColor = isMagic ? '#3B82F6' : '#22C55E';
  const sackGlow = isMagic ? '#93C5FD' : '#FEF08A';

  const t = enemy.animTimer || time;
  const scuttle = Math.sin(t * 22);
  const by = Math.abs(scuttle) * -2;

  if (enemy.state === 'knockdown') {
    pxBox(ctx, -10, -5, 18, 5, hoodColor);
    drawCircle(ctx, 4, -6, 6, sackColor, '#090D16');
    return;
  }

  const sackBob = Math.sin(t * 22 + 0.8) * 1.5;
  drawEllipse(ctx, -6, -15 + by + sackBob, 8.5, 9.5, sackColor, '#090D16');
  drawEllipse(ctx, -7, -17 + by + sackBob, 5, 5.5, sackGlow);
  px(ctx, -2, -23 + by + sackBob, 4, 2.5, '#EAB308');
  if (Math.sin(time * 14) > 0) {
    px(ctx, -11, -21 + by + sackBob, 2, 2, '#FFFFFF');
    px(ctx, -4, -12 + by + sackBob, 2, 2, '#FFFFFF');
  }

  pxBox(ctx, -3 - scuttle * 4, -8 + by, 3, 8, '#422006');
  pxBox(ctx, 2 + scuttle * 4, -8 + by, 3, 8, '#713F12');
  px(ctx, 2 + scuttle * 4, -2 + by, 5, 2, hoodDark);

  pxBox(ctx, -3, -16 + by, 9, 8, hoodDark);
  px(ctx, -2, -15 + by, 7, 6, hoodColor);

  drawPoly(ctx, [[-4, -17 + by], [-11, -24 + by], [4, -23 + by], [6, -16 + by]], hoodColor, '#090D16');
  pxBox(ctx, 1, -19 + by, 5, 5, '#A3E635');
  px(ctx, 3, -18 + by, 2.5, 1.5, '#FEF08A');
  px(ctx, 2.5, -15.5 + by, 3, 1, '#090D16');
}

// ─── Boss 1: SUPER-DOOMBOT PRIME ───
function drawDoombotPrime(ctx, enemy, time) {
  const t = enemy.animTimer || time;
  const walk = enemy.state === 'walk' ? Math.sin(t * 7) : 0;
  const tele = (enemy.telegraphTimer || 0) > 0;
  const atk = enemy.state === 'attack' || enemy.state === 'dashAttack';
  const enraged = enemy.phase && enemy.phase >= 2;
  const bx = atk ? 6 : 0;
  const by = Math.abs(walk) * -2;

  if (enemy.state === 'knockdown') {
    pxBox(ctx, -25, -11, 48, 11, '#CBD5E1');
    px(ctx, -14, -10, 20, 8, '#15803D');
    return;
  }

  drawPoly(
    ctx,
    [
      [bx - 8, -36 + by],
      [bx - 20, -4 + by],
      [bx - 8, -2 + by],
      [bx + 4, -32 + by],
    ],
    '#14532D',
    '#090D16'
  );

  // Twin Shoulder Cannons
  pxBox(ctx, bx - 13, -46 + by, 8, 12, '#475569');
  pxBox(ctx, bx + 5, -46 + by, 9, 12, '#64748B');
  px(ctx, bx + 11, -45 + by, 6, 4, '#22C55E');
  px(ctx, bx - 15, -45 + by, 4, 4, '#22C55E');
  if (tele || enraged) {
    drawCircle(ctx, bx + 17, -43 + by, 4.5, 'rgba(34, 197, 94, 0.55)');
    drawCircle(ctx, bx + 17, -43 + by, 2, '#FFFFFF');
  }

  pxBox(ctx, bx - 8 - walk * 4, -16 + by, 7, 16, '#94A3B8');
  pxBox(ctx, bx + 2 + walk * 4, -16 + by, 7, 16, '#CBD5E1');
  px(ctx, bx + 2 + walk * 4, -6 + by, 8, 6, '#334155');

  pxBox(ctx, bx - 12, -38 + by, 24, 22, '#CBD5E1');
  px(ctx, bx - 10, -36 + by, 20, 8, '#F8FAFC');
  px(ctx, bx - 7, -34 + by, 14, 16, '#15803D');
  px(ctx, bx - 12, -20 + by, 24, 3, '#EAB308');
  drawCircle(ctx, bx, -28 + by, 4.5, enraged ? '#EF4444' : '#22C55E', '#090D16');
  drawCircle(ctx, bx, -28 + by, 2, '#FFFFFF');

  pxBox(ctx, bx - 6, -48 + by, 12, 11, '#E2E8F0');
  px(ctx, bx - 5, -48 + by, 10, 2, '#FFFFFF'); // chrome rim gleam
  px(ctx, bx - 7, -50 + by, 14, 3, '#15803D');
  px(ctx, bx - 2, -44 + by, 3, 2, enraged ? '#EF4444' : '#22C55E');
  px(ctx, bx + 2, -44 + by, 3, 2, enraged ? '#EF4444' : '#22C55E');
  px(ctx, bx - 2, -40 + by, 6, 2, '#334155');

  const ax = atk ? 16 : 11;
  pxBox(ctx, bx - 16, -34 + by, 7, 13, '#94A3B8');
  pxBox(ctx, bx + ax - 3, -34 + by, 8, 13, '#E2E8F0');
  px(ctx, bx + ax - 2, -26 + by, 7, 5, '#15803D');
}

// ─── Boss 2: MASTER SENTINEL OMEGA ───
function drawSentinelOmega(ctx, enemy, time) {
  const t = enemy.animTimer || time;
  const walk = enemy.state === 'walk' ? Math.sin(t * 6.5) : 0;
  const tele = (enemy.telegraphTimer || 0) > 0;
  const atk = enemy.state === 'attack';
  const bx = atk ? 5 : 0;
  const by = Math.abs(walk) * -2;

  if (enemy.state === 'knockdown') {
    pxBox(ctx, -28, -12, 54, 12, '#4C1D95');
    px(ctx, -12, -10, 22, 8, '#DC2626');
    return;
  }

  pxBox(ctx, bx - 9 - walk * 4.5, -18 + by, 8, 18, '#3B0764');
  px(ctx, bx - 8 - walk * 4.5, -9 + by, 7, 4, '#DC2626');
  pxBox(ctx, bx + 2 + walk * 4.5, -18 + by, 8, 18, '#581C87');
  px(ctx, bx + 2 + walk * 4.5, -9 + by, 8, 4, '#DC2626');

  pxBox(ctx, bx - 14, -44 + by, 28, 26, '#4C1D95');
  px(ctx, bx - 13, -43 + by, 26, 9, '#7E22CE');
  drawPoly(ctx, [[bx - 16, -45 + by], [bx - 8, -48 + by], [bx - 6, -35 + by], [bx - 15, -35 + by]], '#DC2626', '#090D16');
  drawPoly(ctx, [[bx + 16, -45 + by], [bx + 8, -48 + by], [bx + 6, -35 + by], [bx + 15, -35 + by]], '#DC2626', '#090D16');
  drawCircle(ctx, bx + 1, -33 + by, 6, '#7F1D1D', '#090D16');
  drawCircle(ctx, bx + 1, -33 + by, 4, tele ? '#FFFFFF' : '#EF4444');
  drawCircle(ctx, bx + 1, -33 + by, 2, '#FEF08A');

  pxBox(ctx, bx - 6, -55 + by, 12, 12, '#7E22CE');
  px(ctx, bx - 5, -55 + by, 10, 1.5, '#E9D5FF'); // top armor rim gleam
  drawPoly(ctx, [[bx - 7, -55 + by], [bx, -61 + by], [bx + 7, -55 + by]], '#DC2626', '#050811');
  px(ctx, bx - 2, -51 + by, 7, 2.5, '#EF4444');
  px(ctx, bx, -51 + by, 4, 1.2, '#FEF08A');

  const ay = tele ? -45 + by : -37 + by;
  const ax = atk ? 18 : 13;
  pxBox(ctx, bx - 19, ay, 7, 15, '#581C87');
  pxBox(ctx, bx + ax - 2, ay, 8, 15, '#7E22CE');
  px(ctx, bx + ax - 2, ay + 10, 8, 5, '#DC2626');
  drawCircle(ctx, bx + ax + 3, ay + 13, tele || atk ? 6.5 : 3.5, 'rgba(239, 68, 68, 0.55)');
  drawCircle(ctx, bx + ax + 3, ay + 13, tele || atk ? 3 : 1.5, '#FEF08A');
}

// ─── Boss 3: THE HAAZARETH COVEN (Emerald / Amethyst / Heliodor) ───
function drawHaazarethCoven(ctx, enemy, time) {
  const witch = enemy.activeWitch || 'emerald';
  const palettes = {
    emerald: { robe: '#065F46', mid: '#10B981', trim: '#FACC15', glow: '#6EE7B7' },
    amethyst: { robe: '#581C87', mid: '#A855F7', trim: '#E9D5FF', glow: '#D8B4FE' },
    heliodor: { robe: '#92400E', mid: '#F59E0B', trim: '#FEF08A', glow: '#FDE047' },
  };
  const pal = palettes[witch] || palettes.emerald;
  const tele = (enemy.telegraphTimer || 0) > 0;
  const hover = -5 + Math.sin(time * 4.5) * 3;

  drawEllipse(ctx, 0, -2, 18, 6, 'rgba(0,0,0,0.18)', pal.glow);

  const sway = Math.sin(time * 6) * 3;
  drawPoly(
    ctx,
    [
      [-7, -31 + hover],
      [7, -31 + hover],
      [14 + sway, -1 + hover],
      [4, 2 + hover],
      [-5, 1 + hover],
      [-15 + sway, -2 + hover],
    ],
    pal.robe,
    '#090D16'
  );
  drawPoly(
    ctx,
    [
      [-4, -30 + hover],
      [4, -30 + hover],
      [7 + sway * 0.5, 0 + hover],
      [-7 + sway * 0.5, 0 + hover],
    ],
    pal.mid
  );
  px(ctx, -1.5, -29 + hover, 3, 28, pal.trim);

  drawPoly(ctx, [[-10, -33 + hover], [-6, -24 + hover], [6, -24 + hover], [10, -33 + hover]], pal.robe, pal.trim);
  pxBox(ctx, -4, -39 + hover, 8, 9, pal.trim);
  drawPoly(ctx, [[-5, -38 + hover], [-9, -46 + hover], [-1, -40 + hover]], pal.mid, '#090D16');
  drawPoly(ctx, [[5, -38 + hover], [9, -46 + hover], [1, -40 + hover]], pal.mid, '#090D16');
  px(ctx, -2, -36 + hover, 2, 1.5, '#FFFFFF');
  px(ctx, 1.5, -36 + hover, 2, 1.5, '#FFFFFF');

  const handY = tele ? -36 + hover : -26 + hover;
  pxBox(ctx, -10, handY, 4, 4, pal.trim);
  pxBox(ctx, 7, handY, 4, 4, pal.trim);
  if (tele) {
    drawCircle(ctx, 9, handY + 1, 6, pal.glow);
    drawCircle(ctx, 9, handY + 1, 2.5, '#FFFFFF');
  }

  const sisters = [
    { key: 'emerald', c: '#10B981', core: '#A7F3D0' },
    { key: 'amethyst', c: '#A855F7', core: '#F3E8FF' },
    { key: 'heliodor', c: '#F59E0B', core: '#FEF08A' },
  ];
  for (let i = 0; i < 3; i++) {
    const a = time * (tele ? 6.5 : 2.8) + (i * Math.PI * 2) / 3;
    const ox = Math.cos(a) * 19;
    const oy = -24 + hover + Math.sin(a) * 8;
    const active = sisters[i].key === witch;
    const r = active ? 5.2 : 3.4;
    drawCircle(ctx, ox, oy, r + 2, active ? 'rgba(255,255,255,0.28)' : 'rgba(0,0,0,0.2)');
    drawCircle(ctx, ox, oy, r, sisters[i].c, '#090D16');
    drawCircle(ctx, ox, oy, r * 0.48, sisters[i].core);
  }
}

// ─── Boss 4: VICTOR VON DOOM / GOD EMPEROR DOOM (3 Phases!) ───
function drawDoctorDoom(ctx, enemy, time) {
  const phase = enemy.phase || 1;
  const godMode = phase >= 3;
  const p2 = phase === 2;
  const t = enemy.animTimer || time;
  const walk = enemy.state === 'walk' ? Math.sin(t * 7.5) : 0;
  const tele = (enemy.telegraphTimer || 0) > 0;
  const atk = enemy.state === 'attack';
  const footDive = enemy.state === 'jumpAttack' || enemy.state === 'plunge';

  const cloakMain = godMode ? '#F8FAFC' : '#15803D';
  const cloakDark = godMode ? '#CBD5E1' : '#14532D';
  const cloakTrim = godMode ? '#FACC15' : '#22C55E';
  const armorMain = godMode ? '#E2E8F0' : '#94A3B8';
  const armorHi = godMode ? '#FFFFFF' : '#CBD5E1';
  const gold = '#FACC15';

  const hover = godMode ? -7 + Math.sin(time * 5) * 3 : 0;
  const bx = atk ? 5 : 0;
  const by = hover + Math.abs(walk) * -1.5;

  if (enemy.state === 'knockdown') {
    pxBox(ctx, -24, -10, 46, 10, cloakMain);
    pxBox(ctx, -16, -9, 14, 8, armorMain);
    px(ctx, -14, -7, 4, 2, '#22C55E');
    return;
  }

  // Phase 3 God Emperor Doom: Yggdrasil Golden Halo & Multiversal Chaos Lightning!
  if (godMode) {
    drawCircle(ctx, bx, -31 + by, 21 + Math.sin(time * 8) * 1.5, 'rgba(250, 204, 21, 0.14)', '#FACC15');
    drawCircle(ctx, bx, -31 + by, 16, null, 'rgba(16, 185, 129, 0.7)');
    for (let i = 0; i < 4; i++) {
      const a = time * 6 + i * 1.6;
      const lx1 = bx + Math.cos(a) * 14;
      const ly1 = -26 + by + Math.sin(a) * 18;
      const lx2 = lx1 + Math.cos(a + 0.4) * 9;
      const ly2 = ly1 + Math.sin(a - 0.5) * 9;
      drawLine(ctx, lx1, ly1, lx2, ly2, i % 2 === 0 ? '#FEF08A' : '#34D399', 1.5);
    }
  } else if (p2) {
    drawEllipse(ctx, bx, -24 + by, 18, 24, 'rgba(16, 185, 129, 0.18)');
    for (let i = 0; i < 3; i++) {
      const a = time * 4.5 + (i * Math.PI * 2) / 3;
      drawCircle(ctx, bx + Math.cos(a) * 16, -24 + by + Math.sin(a) * 10, 2.5, i === 0 ? '#EF4444' : '#22C55E');
    }
  }

  const billow = Math.sin(time * 5.5) * 4;
  drawPoly(
    ctx,
    [
      [bx - 9, -38 + by],
      [bx + 7, -38 + by],
      [bx + 11 + billow * 0.4, -3 + by],
      [bx - 20 + billow, -2 + by],
      [bx - 16 + billow * 0.6, -22 + by],
    ],
    cloakDark,
    '#090D16'
  );
  drawPoly(
    ctx,
    [
      [bx - 8, -37 + by],
      [bx + 5, -37 + by],
      [bx - 14 + billow * 0.8, -5 + by],
    ],
    cloakMain
  );
  drawLine(ctx, bx - 19 + billow, -3 + by, bx + 10 + billow * 0.4, -4 + by, cloakTrim, 2);

  if (footDive) {
    drawPoly(
      ctx,
      [
        [bx - 3, -18 + by],
        [bx + 15, -5 + by],
        [bx + 11, 1 + by],
        [bx - 7, -12 + by],
      ],
      armorMain,
      '#090D16'
    );
    drawCircle(ctx, bx + 15, -2 + by, 6, godMode ? 'rgba(250, 204, 21, 0.6)' : 'rgba(34, 197, 94, 0.6)');
    drawCircle(ctx, bx + 15, -2 + by, 2.5, '#FFFFFF');
  } else {
    pxBox(ctx, bx - 6 - walk * 4, -16 + by, 6, 16, armorMain);
    pxBox(ctx, bx + 1 + walk * 4, -16 + by, 6, 16, armorHi);
    if (godMode) {
      px(ctx, bx + 1 + walk * 4, -10 + by, 6, 2, gold);
    }
  }

  pxBox(ctx, bx - 9, -37 + by, 18, 21, armorMain);
  px(ctx, bx - 7, -36 + by, 14, 18, cloakMain);
  px(ctx, bx - 9, -20 + by, 18, 3, godMode ? gold : '#78350F');
  pxBox(ctx, bx - 2.5, -20.5 + by, 5, 4, gold);

  drawCircle(ctx, bx - 6, -34 + by, 3, gold, '#090D16');
  drawCircle(ctx, bx + 6, -34 + by, 3, gold, '#090D16');
  drawLine(ctx, bx - 4, -33 + by, bx + 4, -33 + by, gold, 1.5);

  if (godMode) {
    const pulse = 1 + Math.sin(time * 16) * 0.25;
    drawCircle(ctx, bx, -28 + by, 5.5 * pulse, 'rgba(16, 185, 129, 0.5)');
    drawCircle(ctx, bx, -28 + by, 3.8 * pulse, '#10B981', '#FACC15');
    drawCircle(ctx, bx, -28 + by, 1.8, '#FFFFFF');
  }

  drawPoly(
    ctx,
    [
      [bx - 7, -37 + by],
      [bx - 6, -49 + by],
      [bx, -51 + by],
      [bx + 6, -49 + by],
      [bx + 7, -37 + by],
    ],
    cloakMain,
    '#090D16'
  );
  px(ctx, bx - 4.5, -47 + by, 9, 9.5, '#090D16');
  // Sculpted Iron Mask with bright metallic rim gleam
  pxBox(ctx, bx - 3.5, -46.5 + by, 7.5, 8.5, armorHi);
  px(ctx, bx - 3.5, -46.5 + by, 3, 8.5, armorMain);
  px(ctx, bx + 1.5, -46 + by, 1.5, 7, '#FFFFFF');
  const eyeColor = godMode ? '#FEF08A' : p2 ? '#34D399' : '#22C55E';
  px(ctx, bx - 2, -43.5 + by, 2.2, 1.5, eyeColor);
  px(ctx, bx + 1, -43.5 + by, 2.2, 1.5, eyeColor);
  px(ctx, bx - 2, -40 + by, 5, 1.5, '#334155');
  px(ctx, bx - 1, -40 + by, 1, 1.5, '#0F172A');
  px(ctx, bx + 1, -40 + by, 1, 1.5, '#0F172A');

  const ax = atk ? 15 : tele ? 12 : 9;
  const ay = tele ? -36 + by : -31 + by;
  pxBox(ctx, bx - 13, -32 + by, 5.5, 11, armorMain);
  pxBox(ctx, bx + ax - 3, ay, 6, 11, armorHi);
  if (godMode) {
    px(ctx, bx + ax - 3, ay + 6, 6, 2.5, gold);
  }
  if (tele || atk) {
    const auraColor = godMode ? 'rgba(250, 204, 21, 0.55)' : 'rgba(34, 197, 94, 0.55)';
    drawCircle(ctx, bx + ax + 2, ay + 6, 6.5, auraColor);
    drawCircle(ctx, bx + ax + 2, ay + 6, 2.8, '#FFFFFF');
  }
}

// ─── Public: drawEnemy ───
export function drawEnemy(ctx, enemy, sx, sy, time = 0) {
  if (!enemy) return;
  const x = Math.round(sx);
  const y = Math.round(sy - (enemy.z || 0));
  const facing = enemy.facing === -1 ? -1 : 1;
  const flash = (enemy.flashTimer || 0) > 0;

  drawWithHitFlash(ctx, x, y, flash, (c, dx, dy) => {
    c.save();
    c.translate(dx, dy);
    c.scale(facing, 1);

    switch (enemy.id) {
      case 'striker':
        drawStriker(c, enemy, time);
        break;
      case 'phalanx':
        drawPhalanx(c, enemy, time);
        break;
      case 'drone':
        drawDrone(c, enemy, time);
        break;
      case 'acolyte':
        drawAcolyte(c, enemy, time);
        break;
      case 'sentinel':
        drawSentinel(c, enemy, time);
        break;
      case 'thief_magic':
      case 'thief_food':
        drawThief(c, enemy, time);
        break;
      case 'doombot_prime':
        drawDoombotPrime(c, enemy, time);
        break;
      case 'sentinel_omega':
        drawSentinelOmega(c, enemy, time);
        break;
      case 'haazareth_coven':
        drawHaazarethCoven(c, enemy, time);
        break;
      case 'doctor_doom':
        drawDoctorDoom(c, enemy, time);
        break;
      case 'doombot':
      default:
        drawDoombot(c, enemy, time);
        break;
    }

    c.restore();
  });
}

// ─── Public: drawMount (with optional seated Rider!) ───
export function drawMount(ctx, mount, sx, sy, time = 0, rider = null) {
  if (!mount) return;
  const x = Math.round(sx);
  const y = Math.round(sy - (mount.z || 0));
  const facing = mount.facing === -1 ? -1 : 1;
  const flash = (mount.flashTimer || 0) > 0;
  const moving = mount.state === 'walk' || mount.state === 'dash' || mount.state === 'charge';
  const attacking = mount.state === 'attack' || mount.state === 'charge';
  const t = mount.animTimer || time;

  const drawSeatedRider = (c, saddleX, saddleY) => {
    if (!rider) return;
    const riderStub = {
      ...rider,
      state: 'ride',
      facing: 1,
      z: 0,
      flashTimer: 0,
      invulnTimer: rider.invulnTimer || 0,
    };
    if (rider.id === 'cap' || rider.id === 'shangchi' || rider.id === 'thing' || rider.id === 'cyclops') {
      drawHero(c, riderStub, saddleX, saddleY, time);
    } else {
      drawEnemy(c, riderStub, saddleX, saddleY, time);
    }
  };

  drawWithHitFlash(ctx, x, y, flash, (c, dx, dy) => {
    c.save();
    c.translate(dx, dy);
    c.scale(facing, 1);

    if (mount.id === 'war_rhino') {
      // Wakandan Cyber-Rhino with glowing Violet Vibranium Horn & Plating!
      const stride = moving ? Math.sin(t * 14) * 5 : 0;
      const bob = moving ? Math.abs(Math.cos(t * 14)) * -2 : Math.sin(time * 3) * 0.5;

      pxBox(c, -14 - stride, -11 + bob, 6, 11, '#1E293B');
      pxBox(c, 8 + stride, -11 + bob, 6, 11, '#1E293B');

      drawSeatedRider(c, -2, -20 + bob);

      pxBox(c, -18, -24 + bob, 32, 16, '#334155');
      px(c, -16, -23 + bob, 26, 6, '#475569');
      px(c, -10, -23 + bob, 2, 13, '#0F172A');
      px(c, 0, -23 + bob, 2, 13, '#0F172A');
      px(c, -14, -18 + bob, 3, 2, '#A855F7');
      px(c, -6, -18 + bob, 4, 2, '#C084FC');
      px(c, 4, -18 + bob, 4, 2, '#A855F7');
      pxBox(c, -9, -27 + bob, 5, 4, '#6B21A8');

      pxBox(c, 11, -23 + bob, 11, 12, '#475569');
      px(c, 13, -22 + bob, 8, 4, '#64748B');
      px(c, 16, -19 + bob, 3, 2, '#E9D5FF');
      drawPoly(
        c,
        [
          [20, -17 + bob],
          [28, -26 + bob],
          [25, -13 + bob],
        ],
        '#A855F7',
        '#090D16'
      );
      drawLine(c, 21, -17 + bob, 27, -25 + bob, '#F3E8FF', 1.5);

      pxBox(c, -11 + stride, -10 + bob, 6, 10, '#475569');
      pxBox(c, 10 - stride, -10 + bob, 6, 10, '#64748B');

      if (attacking) {
        drawEllipse(c, 24, -17 + bob, 6, 12, 'rgba(168, 85, 247, 0.45)', '#E9D5FF');
      }
    } else if (mount.id === 'hover_bike') {
      // Sleek Stark Quin-Cycle Hover-Bike with Cyan Thrusters & Plasma Cannon!
      const hover = -6 + Math.sin(time * 7) * 2;

      drawEllipse(c, 0, 0, 20, 4, 'rgba(56, 189, 248, 0.25)');

      drawSeatedRider(c, -4, -12 + hover);

      const flameLen = (moving ? 14 : 7) + Math.sin(time * 40) * 3;
      drawPoly(
        c,
        [
          [-21, -10 + hover],
          [-21 - flameLen, -9 + hover],
          [-21, -6 + hover],
        ],
        '#38BDF8'
      );
      drawPoly(
        c,
        [
          [-21, -9 + hover],
          [-21 - flameLen * 0.55, -8.5 + hover],
          [-21, -7 + hover],
        ],
        '#FFFFFF'
      );

      drawPoly(
        c,
        [
          [-21, -12 + hover],
          [-8, -14 + hover],
          [12, -16 + hover],
          [24, -9 + hover],
          [18, -3 + hover],
          [-18, -4 + hover],
        ],
        '#DC2626',
        '#090D16'
      );
      drawPoly(c, [[-6, -13 + hover], [12, -15 + hover], [19, -9 + hover], [-2, -7 + hover]], '#FACC15');
      px(c, -14, -11 + hover, 10, 4, '#CBD5E1');
      drawPoly(c, [[6, -15 + hover], [13, -21 + hover], [15, -14 + hover]], 'rgba(56, 189, 248, 0.7)', '#E0F2FE');
      pxBox(c, -14, -4 + hover, 8, 3, '#0EA5E9');
      pxBox(c, 8, -4 + hover, 9, 3, '#38BDF8');
      px(c, -12, -3 + hover, 4, 1.5, '#E0F2FE');
      px(c, 10, -3 + hover, 5, 1.5, '#E0F2FE');
      pxBox(c, 19, -11 + hover, 7, 3.5, '#94A3B8');
      px(c, 24, -10 + hover, 2.5, 2, attacking ? '#FFFFFF' : '#38BDF8');
      if (attacking) {
        drawCircle(c, 27, -9 + hover, 5, 'rgba(56, 189, 248, 0.65)');
        drawCircle(c, 27, -9 + hover, 2, '#FFFFFF');
      }
    } else {
      // flame_mech: Bipedal Latverian Emerald-and-Steel Doom-Strider Walker!
      const stride = moving ? Math.sin(t * 10) * 6 : 0;
      const bob = moving ? Math.abs(Math.cos(t * 10)) * -2 : 0;

      drawLine(c, -4, -18 + bob, -10 - stride * 0.6, -9 + bob, '#334155', 4);
      drawLine(c, -10 - stride * 0.6, -9 + bob, -4 - stride, -1, '#475569', 4);
      pxBox(c, -8 - stride, -3, 9, 3, '#1E293B');

      pxBox(c, -13, -34 + bob, 10, 15, '#334155');
      drawSeatedRider(c, -2, -19 + bob);

      pxBox(c, -12, -23 + bob, 24, 9, '#475569');
      px(c, -10, -22 + bob, 20, 4, '#15803D');
      drawPoly(
        c,
        [
          [6, -34 + bob],
          [14, -27 + bob],
          [12, -16 + bob],
          [4, -16 + bob],
        ],
        '#64748B',
        '#090D16'
      );
      px(c, 7, -28 + bob, 5, 5, '#15803D');
      px(c, 8, -26 + bob, 3, 2, '#FACC15');

      pxBox(c, 11, -21 + bob, 11, 5, '#334155');
      px(c, 19, -20 + bob, 4, 3, attacking ? '#FEF08A' : '#22C55E');
      if (attacking) {
        drawCircle(c, 24, -18.5 + bob, 6, 'rgba(34, 197, 94, 0.55)');
        drawCircle(c, 24, -18.5 + bob, 3, '#FEF08A');
      }

      drawLine(c, 2, -17 + bob, -3 + stride * 0.6, -9 + bob, '#64748B', 4.5);
      drawLine(c, -3 + stride * 0.6, -9 + bob, 4 + stride, -1, '#94A3B8', 4.5);
      pxBox(c, 0 + stride, -3, 10, 3, '#334155');
    }

    c.restore();
  });
}

// ─── Public: drawProp ───
export function drawProp(ctx, prop, sx, sy, time = 0) {
  if (!prop) return;
  const x = Math.round(sx);
  const y = Math.round(sy - (prop.z || 0));
  const flash = (prop.flashTimer || 0) > 0;
  const damaged = prop.maxHp ? prop.hp < prop.maxHp * 0.65 : false;

  drawWithHitFlash(ctx, x, y, flash, (c, dx, dy) => {
    c.save();
    c.translate(dx, dy);

    switch (prop.type) {
      case 'barrel': {
        pxBox(c, -9, -22, 18, 22, '#1D4ED8');
        px(c, -8, -21, 5, 20, '#3B82F6');
        px(c, -9, -18, 18, 2, '#CBD5E1');
        px(c, -9, -8, 18, 2, '#CBD5E1');
        drawPoly(c, [[0, -15], [4, -12], [0, -9], [-4, -12]], '#F8FAFC');
        drawEllipse(c, 0, -22, 9, 2.5, '#94A3B8', '#090D16');
        if (damaged) {
          drawLine(c, -5, -16, 4, -9, '#090D16', 1.5);
        }
        break;
      }
      case 'plasma_cell': {
        const pulse = 0.5 + 0.5 * Math.sin(time * 12);
        pxBox(c, -8, -24, 16, 24, '#334155');
        px(c, -5, -20, 10, 15, '#059669');
        px(c, -3, -19, 6, 13, pulse > 0.5 ? '#6EE7B7' : '#34D399');
        px(c, -1, -18, 2, 11, '#FFFFFF');
        px(c, -8, -24, 16, 3, '#FACC15');
        px(c, -8, -4, 16, 3, '#FACC15');
        if (pulse > 0.65) {
          drawCircle(c, 0, -13, 10, 'rgba(52, 211, 153, 0.25)');
          drawLine(c, -7, -15, 7, -11, '#FEF08A', 1);
        }
        break;
      }
      case 'urn': {
        drawEllipse(c, 0, -10, 9, 10, '#78350F', '#090D16');
        drawEllipse(c, -2, -12, 4, 6, '#B45309');
        pxBox(c, -5, -23, 10, 4, '#D97706');
        pxBox(c, -6, -3, 12, 3, '#451A03');
        px(c, -4, -12, 8, 2, '#10B981');
        px(c, -1, -15, 2, 7, '#34D399');
        if (damaged) {
          drawLine(c, -3, -17, 5, -7, '#090D16', 1.5);
        }
        break;
      }
      case 'stasis_conduit': {
        const glow = 0.5 + 0.5 * Math.sin(time * 7);
        pxBox(c, -9, -4, 18, 4, '#475569');
        pxBox(c, -7, -28, 14, 24, '#064E3B');
        px(c, -5, -26, 10, 20, '#10B981');
        px(c, -2, -25, 4, 18, '#A7F3D0');
        const b1 = -6 - ((time * 18) % 18);
        const b2 = -6 - ((time * 18 + 9) % 18);
        px(c, -3, b1, 2, 2, '#FFFFFF');
        px(c, 2, b2, 2, 2, '#FFFFFF');
        pxBox(c, -8, -31, 16, 4, '#CBD5E1');
        drawCircle(c, 0, -32, 3 + glow, '#34D399');
        break;
      }
      case 'crate':
      default: {
        pxBox(c, -11, -20, 22, 20, '#713F12');
        px(c, -9, -18, 18, 16, '#854D0E');
        drawLine(c, -9, -18, 9, -2, '#422006', 2);
        drawLine(c, 9, -18, -9, -2, '#422006', 2);
        px(c, -11, -20, 4, 4, '#64748B');
        px(c, 7, -20, 4, 4, '#64748B');
        px(c, -11, -4, 4, 4, '#64748B');
        px(c, 7, -4, 4, 4, '#64748B');
        pxBox(c, -3, -13, 6, 6, '#15803D');
        px(c, -1, -11, 2, 2, '#4ADE80');
        if (damaged) {
          drawLine(c, -6, -19, 2, -5, '#090D16', 1.5);
        }
        break;
      }
    }

    c.restore();
  });
}

// ─── Public: drawPickup ───
export function drawPickup(ctx, pickup, sx, sy, time = 0) {
  if (!pickup) return;
  const x = Math.round(sx);
  const groundY = Math.round(sy);
  const bob = Math.sin(time * 5.5 + (pickup.bobOffset || 0)) * 2.5;
  const y = Math.round(sy - (pickup.z || 0) + bob);
  const id = pickup.id || pickup.type || 'magic_orb';
  const pulse = 0.5 + 0.5 * Math.sin(time * 9 + (pickup.bobOffset || 0));

  ctx.save();
  if (id === 'magic_orb') {
    drawEllipse(ctx, x, groundY, 9 + pulse * 2, 3, 'rgba(59, 130, 246, 0.35)');
  } else if (id === 'food_large') {
    drawEllipse(ctx, x, groundY, 9 + pulse * 2, 3, 'rgba(168, 85, 247, 0.35)');
  } else if (id === 'score_gem') {
    drawEllipse(ctx, x, groundY, 8 + pulse * 2, 3, 'rgba(250, 204, 21, 0.32)');
  } else {
    drawEllipse(ctx, x, groundY, 8, 3, 'rgba(34, 197, 94, 0.25)');
  }

  ctx.translate(x, y);

  switch (id) {
    case 'magic_orb': {
      drawCircle(ctx, 0, -9, 9 + pulse * 2.5, 'rgba(59, 130, 246, 0.32)');
      pxBox(ctx, -4, -3, 8, 2.5, '#EAB308');
      drawCircle(ctx, 0, -9, 6.2, '#2563EB', '#090D16');
      drawCircle(ctx, -1, -10, 4, '#60A5FA');
      drawCircle(ctx, -2, -11, 2, '#E0F2FE');
      const a = time * 6;
      px(ctx, Math.cos(a) * 8 - 1, -9 + Math.sin(a) * 5 - 1, 2, 2, '#FFFFFF');
      break;
    }
    case 'food_small': {
      pxBox(ctx, -8, -8, 16, 6, '#D97706');
      px(ctx, -7, -7, 14, 2, '#FBBF24');
      px(ctx, -7, -5, 14, 1.5, '#22C55E');
      px(ctx, -5, -4.5, 10, 1, '#EF4444');
      px(ctx, -2, -9, 5, 7, '#F8FAFC');
      break;
    }
    case 'food_medium': {
      drawEllipse(ctx, 0, -4, 10, 3.5, '#CBD5E1', '#090D16');
      pxBox(ctx, -6, -10, 12, 5, '#FDE68A');
      px(ctx, -5, -9, 10, 2, '#B45309');
      px(ctx, -4, -7, 8, 1.5, '#22C55E');
      pxBox(ctx, -4, -13, 8, 4, '#FEF3C7');
      const st = (time * 10) % 6;
      px(ctx, -3, -15 - st, 1.5, 2.5, 'rgba(255,255,255,0.65)');
      px(ctx, 2, -14 - ((st + 3) % 6), 1.5, 2.5, 'rgba(255,255,255,0.65)');
      break;
    }
    case 'food_large': {
      drawCircle(ctx, 0, -9, 9 + pulse * 2, 'rgba(168, 85, 247, 0.32)');
      drawPoly(ctx, [[-8, -4], [-2, -7], [0, -2]], '#22C55E', '#090D16');
      drawPoly(ctx, [[8, -4], [2, -7], [0, -2]], '#16A34A', '#090D16');
      drawCircle(ctx, -3, -11, 4, '#A855F7', '#090D16');
      drawCircle(ctx, 3, -11, 4, '#A855F7', '#090D16');
      drawPoly(ctx, [[-6.5, -9], [6.5, -9], [0, -3]], '#9333EA');
      drawCircle(ctx, 0, -10, 2.5, '#F5D0FE');
      px(ctx, -1, -11, 2, 2, '#FFFFFF');
      break;
    }
    case 'score_gem':
    default: {
      drawPoly(
        ctx,
        [
          [0, -16],
          [6, -9],
          [0, -2],
          [-6, -9],
        ],
        '#FACC15',
        '#090D16'
      );
      drawPoly(
        ctx,
        [
          [0, -14],
          [3, -9],
          [0, -4],
          [-3, -9],
        ],
        '#FEF08A'
      );
      if (pulse > 0.5) {
        drawLine(ctx, -6, -13, 6, -13, '#FFFFFF', 1);
        drawLine(ctx, 0, -18, 0, -8, '#FFFFFF', 1);
      }
      break;
    }
  }

  ctx.restore();
}
