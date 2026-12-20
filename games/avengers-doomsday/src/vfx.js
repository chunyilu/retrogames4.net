// Avengers: Doomsday — 16-Bit Arcade VFX, Projectiles & Golden Axe Full-Screen Magic Cinemas
import { GAME_W, GAME_H, BELT_TOP, BELT_BOTTOM } from './constants.js';

function rand(min, max) {
  return min + Math.random() * (max - min);
}

function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function drawCircle(ctx, cx, cy, r, fill, stroke = null, lw = 1) {
  ctx.beginPath();
  ctx.arc(Math.round(cx), Math.round(cy), Math.max(0.5, r), 0, Math.PI * 2);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
}

function drawEllipse(ctx, cx, cy, rx, ry, fill, stroke = null, lw = 1) {
  ctx.beginPath();
  ctx.ellipse(Math.round(cx), Math.round(cy), Math.max(0.5, rx), Math.max(0.5, ry), 0, 0, Math.PI * 2);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
}

export class VfxManager {
  constructor() {
    this.reset();
  }

  reset() {
    this.sparks = [];
    this.slashes = [];
    this.clangs = [];
    this.dust = [];
    this.rocks = [];
    this.shockwaves = [];
    this.explosions = [];
    this.texts = [];
    this.magicCinema = null;
    this.time = 0;
  }

  // ─── Combat Hit Sparks ───
  spawnHitSpark(x, y, z = 18, color = '#FEF08A', heavy = false) {
    const count = heavy ? 14 : 7;
    this.sparks.push({
      kind: 'burst',
      x,
      y,
      z,
      color,
      heavy,
      age: 0,
      life: heavy ? 0.24 : 0.16,
      radius: heavy ? 17 : 10,
      angle: rand(0, Math.PI),
    });

    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + rand(-0.28, 0.28);
      const spd = heavy ? rand(90, 210) : rand(55, 130);
      this.sparks.push({
        kind: 'shard',
        x,
        y,
        z,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd * 0.25,
        vz: Math.sin(a) * spd * 0.75 + rand(20, 65),
        color: i % 3 === 0 ? '#FFFFFF' : color,
        size: heavy ? rand(2, 3.5) : rand(1.5, 2.5),
        age: 0,
        life: heavy ? rand(0.22, 0.36) : rand(0.14, 0.24),
      });
    }
  }

  // ─── Weapon / Fist Slash Arc ───
  spawnSlashArc(x, y, z = 18, facing = 1, color = '#60A5FA', radius = 26) {
    this.slashes.push({
      x,
      y,
      z,
      facing: facing === -1 ? -1 : 1,
      color,
      radius,
      age: 0,
      life: 0.18,
      startAngle: -1.15,
      endAngle: 1.05,
    });
  }

  // ─── Metallic Block Clang (Phalanx shield / guard) ───
  spawnBlockClang(x, y, z = 18) {
    this.clangs.push({
      x,
      y,
      z,
      age: 0,
      life: 0.24,
      maxR: 18,
    });
    for (let i = 0; i < 8; i++) {
      const a = rand(0, Math.PI * 2);
      const spd = rand(80, 175);
      this.sparks.push({
        kind: 'shard',
        x,
        y,
        z,
        vx: Math.cos(a) * spd,
        vy: 0,
        vz: Math.sin(a) * spd,
        color: i % 2 === 0 ? '#E0F2FE' : '#38BDF8',
        size: 2,
        age: 0,
        life: rand(0.15, 0.26),
      });
    }
  }

  // ─── Ground Dust Puffs ───
  spawnDust(x, y, count = 5) {
    const n = Math.max(1, Math.min(20, count));
    for (let i = 0; i < n; i++) {
      this.dust.push({
        x: x + rand(-8, 8),
        y: y + rand(-3, 3),
        z: rand(1, 5),
        vx: rand(-28, 28),
        vy: rand(-6, 6),
        vz: rand(10, 28),
        r: rand(2.5, 5),
        age: 0,
        life: rand(0.24, 0.44),
        color: i % 2 === 0 ? '#CBD5E1' : '#94A3B8',
      });
    }
  }

  // ─── Shattered Rock & Magma Debris (The Thing slams & boulders!) ───
  spawnRockDebris(x, y, z = 8, count = 8) {
    const n = Math.max(1, Math.min(24, count));
    const palette = ['#EA580C', '#9A3412', '#78350F', '#64748B', '#FB923C'];
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2);
      const spd = rand(38, 125);
      this.rocks.push({
        x: x + rand(-6, 6),
        y: y + rand(-4, 4),
        z: Math.max(2, z + rand(-3, 6)),
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd * 0.28,
        vz: rand(75, 165),
        size: rand(3, 6),
        rot: rand(0, Math.PI * 2),
        vrot: rand(-14, 14),
        color: palette[i % palette.length],
        accent: i % 3 === 0 ? '#FEF08A' : '#FDBA74',
        age: 0,
        life: rand(0.45, 0.78),
      });
    }
  }

  // ─── Expanding Ground Shockwave ───
  spawnShockwave(x, y, color = '#FACC15', maxRadius = 60) {
    this.shockwaves.push({
      x,
      y,
      color,
      maxRadius,
      age: 0,
      life: 0.38,
    });
    this.spawnDust(x, y, 6);
  }

  // ─── Floating Arcade Combat Callouts ───
  spawnFloatingText(x, y, z = 24, text = '', color = '#FFFFFF') {
    this.texts.push({
      x,
      y,
      z,
      text: String(text),
      color,
      age: 0,
      life: 0.85,
      vz: 32,
    });
  }

  // ─── 16-Bit Fireball / Plasma Explosion ───
  spawnExplosion(x, y, z = 12, color = '#FB923C') {
    this.explosions.push({
      x,
      y,
      z,
      color,
      age: 0,
      life: 0.48,
      maxR: 30,
    });
    this.spawnShockwave(x, y, color, 48);
    for (let i = 0; i < 16; i++) {
      const a = rand(0, Math.PI * 2);
      const spd = rand(45, 165);
      this.sparks.push({
        kind: 'shard',
        x,
        y,
        z: z + rand(-4, 6),
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd * 0.25,
        vz: rand(35, 130),
        color: i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? '#FEF08A' : color,
        size: rand(2, 4),
        age: 0,
        life: rand(0.28, 0.55),
      });
    }
  }

  // ─── Golden Axe Full-Screen Elemental Magic Ultimate Cinema! ───
  triggerMagicCinema(heroId, tier = 1, heroX = 240, heroY = 195) {
    const clampedTier = Math.max(1, Math.min(8, tier || 1));
    const duration = 1.45 + clampedTier * 0.11;

    const fissures = [];
    const fissureCount = 4 + clampedTier * 2;
    for (let i = 0; i < fissureCount; i++) {
      fissures.push({
        sx: ((i + 0.5) / fissureCount) * GAME_W + rand(-18, 18),
        sy: rand(BELT_TOP + 10, BELT_BOTTOM - 8),
        delay: 0.14 + (i / fissureCount) * 0.45,
        width: 14 + clampedTier * 2.5,
        height: 68 + clampedTier * 14 + rand(-10, 18),
      });
    }

    const beams = [];
    const beamCount = 3 + clampedTier;
    for (let i = 0; i < beamCount; i++) {
      beams.push({
        angle: -0.55 + (i / Math.max(1, beamCount - 1)) * 1.1,
        offsetY: rand(-35, 35),
        delay: 0.18 + i * 0.08,
        color: i % 3 === 0 ? '#38BDF8' : i % 3 === 1 ? '#FACC15' : '#DC2626',
      });
    }

    const banners = {
      cap: 'VIBRANIUM BIFROST STORM!',
      shangchi: 'TEN RINGS GOLDEN DRAGON!',
      thing: "IT'S CLOBBERIN' QUAKE!",
      cyclops: 'MEGA OPTIC BLAST!',
    };

    this.magicCinema = {
      heroId: heroId || 'cap',
      tier: clampedTier,
      heroX,
      heroY,
      timer: duration,
      duration,
      banner: banners[heroId] || 'AVENGERS ULTIMATE!',
      fissures,
      beams,
    };
  }

  isMagicCinemaActive() {
    return !!(this.magicCinema && this.magicCinema.timer > 0);
  }

  // ─── Update Tick ───
  update(dt) {
    const step = Math.min(0.05, Math.max(0, dt || 0));
    this.time += step;

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.age += step;
      if (s.age >= s.life) {
        this.sparks.splice(i, 1);
        continue;
      }
      if (s.kind === 'shard') {
        s.x += s.vx * step;
        s.y += s.vy * step;
        s.z = Math.max(0, s.z + s.vz * step);
        s.vz -= 260 * step;
      }
    }

    for (let i = this.slashes.length - 1; i >= 0; i--) {
      this.slashes[i].age += step;
      if (this.slashes[i].age >= this.slashes[i].life) this.slashes.splice(i, 1);
    }

    for (let i = this.clangs.length - 1; i >= 0; i--) {
      this.clangs[i].age += step;
      if (this.clangs[i].age >= this.clangs[i].life) this.clangs.splice(i, 1);
    }

    for (let i = this.dust.length - 1; i >= 0; i--) {
      const d = this.dust[i];
      d.age += step;
      if (d.age >= d.life) {
        this.dust.splice(i, 1);
        continue;
      }
      d.x += d.vx * step;
      d.y += d.vy * step;
      d.z += d.vz * step;
      d.vx *= 0.92;
      d.r += step * 5;
    }

    for (let i = this.rocks.length - 1; i >= 0; i--) {
      const rk = this.rocks[i];
      rk.age += step;
      if (rk.age >= rk.life) {
        this.rocks.splice(i, 1);
        continue;
      }
      rk.x += rk.vx * step;
      rk.y += rk.vy * step;
      rk.z += rk.vz * step;
      rk.vz -= 420 * step;
      if (rk.z < 0) {
        rk.z = 0;
        rk.vz = Math.abs(rk.vz) * 0.35;
        rk.vx *= 0.65;
      }
      rk.rot += rk.vrot * step;
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      this.shockwaves[i].age += step;
      if (this.shockwaves[i].age >= this.shockwaves[i].life) this.shockwaves.splice(i, 1);
    }

    for (let i = this.explosions.length - 1; i >= 0; i--) {
      this.explosions[i].age += step;
      if (this.explosions[i].age >= this.explosions[i].life) this.explosions.splice(i, 1);
    }

    for (let i = this.texts.length - 1; i >= 0; i--) {
      const ft = this.texts[i];
      ft.age += step;
      if (ft.age >= ft.life) {
        this.texts.splice(i, 1);
        continue;
      }
      ft.z += ft.vz * step;
      ft.vz *= 0.93;
    }

    if (this.magicCinema) {
      this.magicCinema.timer -= step;
      if (this.magicCinema.timer <= 0) {
        this.magicCinema = null;
      }
    }
  }

  // ─── Ground-Layer Effects (drawn below characters) ───
  drawGroundEffects(ctx, cameraX = 0) {
    if (this.magicCinema) {
      this._drawMagicGround(ctx, cameraX, this.magicCinema);
    }

    for (const sw of this.shockwaves) {
      const p = sw.age / sw.life;
      const r = 8 + sw.maxRadius * (1 - (1 - p) * (1 - p));
      const alpha = Math.max(0, 1 - p);
      const sx = Math.round(sw.x - cameraX);
      const sy = Math.round(sw.y);
      ctx.save();
      ctx.globalAlpha = alpha;
      drawEllipse(ctx, sx, sy, r, r * 0.34, null, sw.color, 2.5);
      drawEllipse(ctx, sx, sy, r * 0.75, r * 0.24, null, '#FFFFFF', 1.2);
      ctx.restore();
    }

    for (const d of this.dust) {
      const p = d.age / d.life;
      ctx.save();
      ctx.globalAlpha = Math.max(0, (1 - p) * 0.65);
      drawCircle(ctx, d.x - cameraX, d.y - d.z, d.r, d.color);
      ctx.restore();
    }
  }

  // ─── Air-Layer Effects (drawn above characters) ───
  drawAirEffects(ctx, cameraX = 0) {
    for (const sl of this.slashes) {
      const p = sl.age / sl.life;
      const sx = Math.round(sl.x - cameraX);
      const sy = Math.round(sl.y - sl.z);
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(sl.facing, 1);
      ctx.globalAlpha = Math.max(0, 1 - p);
      ctx.strokeStyle = sl.color;
      ctx.lineWidth = Math.max(1, 5.5 * (1 - p * 0.65));
      ctx.beginPath();
      ctx.arc(0, 0, sl.radius + p * 6, sl.startAngle + p * 0.35, sl.endAngle);
      ctx.stroke();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = Math.max(1, 2.5 * (1 - p));
      ctx.beginPath();
      ctx.arc(0, 0, sl.radius + 1 + p * 6, sl.startAngle + p * 0.55, sl.endAngle);
      ctx.stroke();
      ctx.restore();
    }

    for (const cl of this.clangs) {
      const p = cl.age / cl.life;
      const sx = Math.round(cl.x - cameraX);
      const sy = Math.round(cl.y - cl.z);
      const r = 4 + cl.maxR * p;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - p);
      drawCircle(ctx, sx, sy, r, null, '#38BDF8', 2);
      drawCircle(ctx, sx, sy, r * 0.65, null, '#FFFFFF', 1.2);
      const arm = 12 * (1 - p * 0.5);
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx - arm, sy);
      ctx.lineTo(sx + arm, sy);
      ctx.moveTo(sx, sy - arm);
      ctx.lineTo(sx, sy + arm);
      ctx.stroke();
      ctx.restore();
    }

    for (const s of this.sparks) {
      const p = s.age / s.life;
      const sx = Math.round(s.x - cameraX);
      const sy = Math.round(s.y - s.z);
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - p);
      if (s.kind === 'burst') {
        const r = s.radius * (0.4 + p * 0.85);
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.heavy ? 3 : 2;
        for (let k = 0; k < 4; k++) {
          const a = s.angle + (k * Math.PI) / 4;
          ctx.beginPath();
          ctx.moveTo(sx - Math.cos(a) * r, sy - Math.sin(a) * r);
          ctx.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r);
          ctx.stroke();
        }
        drawCircle(ctx, sx, sy, (s.heavy ? 7 : 4.5) * (1 - p * 0.5), '#FFFFFF');
      } else {
        const sz = Math.max(1, s.size * (1 - p * 0.5));
        px(ctx, sx - sz * 0.5, sy - sz * 0.5, sz, sz, s.color);
      }
      ctx.restore();
    }

    for (const ex of this.explosions) {
      const p = ex.age / ex.life;
      const sx = Math.round(ex.x - cameraX);
      const sy = Math.round(ex.y - ex.z);
      const r = ex.maxR * (0.25 + Math.sin(p * Math.PI * 0.75) * 0.95);
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - p * 0.9);
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + p * 1.4;
        const ox = Math.cos(a) * r * 0.52;
        const oy = Math.sin(a) * r * 0.45;
        drawCircle(ctx, sx + ox, sy + oy, r * 0.48, p > 0.6 ? '#475569' : ex.color);
      }
      if (p < 0.72) {
        drawCircle(ctx, sx, sy, r * 0.65, '#FACC15');
      }
      if (p < 0.42) {
        drawCircle(ctx, sx, sy, r * 0.38, '#FFFFFF');
      }
      ctx.restore();
    }

    // Tumbling Rock & Magma Debris Chunks
    for (const rk of this.rocks) {
      const p = rk.age / rk.life;
      const sx = Math.round(rk.x - cameraX);
      const sy = Math.round(rk.y - rk.z);
      ctx.save();
      ctx.globalAlpha = p > 0.72 ? Math.max(0, (1 - p) / 0.28) : 1;
      ctx.translate(sx, sy);
      ctx.rotate(rk.rot);
      const sz = rk.size;
      px(ctx, -sz * 0.5 - 1, -sz * 0.5 - 1, sz + 2, sz + 2, '#050811');
      px(ctx, -sz * 0.5, -sz * 0.5, sz, sz, rk.color);
      px(ctx, -sz * 0.3, -sz * 0.35, sz * 0.5, sz * 0.35, rk.accent);
      ctx.restore();
    }

    if (this.magicCinema) {
      this._drawMagicAir(ctx, cameraX, this.magicCinema);
    }

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const ft of this.texts) {
      const p = ft.age / ft.life;
      const sx = Math.round(ft.x - cameraX);
      const sy = Math.round(ft.y - ft.z);
      const big = ft.text.length > 3;
      const scale = p < 0.14 ? 0.8 + (p / 0.14) * 0.4 : 1;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(scale, scale);
      ctx.globalAlpha = p > 0.7 ? Math.max(0, (1 - p) / 0.3) : 1;
      ctx.font = big ? 'bold 9px monospace' : 'bold 10px monospace';
      ctx.fillStyle = '#090D16';
      ctx.fillText(ft.text, -1, 0);
      ctx.fillText(ft.text, 1, 0);
      ctx.fillText(ft.text, 0, -1);
      ctx.fillText(ft.text, 0, 1);
      ctx.fillText(ft.text, 1, 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, 0, 0);
      ctx.restore();
    }
    ctx.restore();
  }

  // ─── Magic Cinema Ground Layer ───
  _drawMagicGround(ctx, cameraX, mc) {
    const elapsed = mc.duration - mc.timer;
    const prog = Math.min(1, elapsed / mc.duration);
    const fade = prog < 0.1 ? prog / 0.1 : prog > 0.82 ? (1 - prog) / 0.18 : 1;
    const hx = Math.round(mc.heroX - cameraX);
    const hy = Math.round(mc.heroY);

    ctx.save();
    const skyColors = {
      cap: `rgba(12, 22, 68, ${(0.62 * fade).toFixed(2)})`,
      shangchi: `rgba(68, 10, 14, ${(0.64 * fade).toFixed(2)})`,
      thing: `rgba(52, 16, 4, ${(0.66 * fade).toFixed(2)})`,
      cyclops: `rgba(10, 8, 28, ${(0.72 * fade).toFixed(2)})`,
    };
    ctx.fillStyle = skyColors[mc.heroId] || skyColors.cap;
    ctx.fillRect(0, 0, GAME_W, GAME_H);

    if (mc.heroId === 'cap') {
      for (let i = 0; i < 2 + mc.tier; i++) {
        const rp = ((elapsed * 1.9 - i * 0.16) % 1 + 1) % 1;
        const r = 18 + rp * (240 + mc.tier * 28);
        ctx.globalAlpha = (1 - rp) * fade * 0.85;
        drawEllipse(ctx, hx, hy, r, r * 0.34, null, i % 2 === 0 ? '#38BDF8' : '#FACC15', 3);
      }
    } else if (mc.heroId === 'shangchi') {
      ctx.globalAlpha = 0.7 * fade;
      const r = 65 + Math.sin(elapsed * 8) * 10 + mc.tier * 12;
      drawEllipse(ctx, hx, hy, r, r * 0.34, 'rgba(250, 204, 21, 0.15)', '#FACC15', 2);
      drawEllipse(ctx, hx, hy, r * 0.65, r * 0.22, null, '#FEF08A', 1.5);
    } else if (mc.heroId === 'thing') {
      ctx.globalAlpha = fade;
      const beltMid = (BELT_TOP + BELT_BOTTOM) * 0.5;
      ctx.strokeStyle = '#EA580C';
      ctx.lineWidth = 5 + mc.tier * 0.6;
      ctx.beginPath();
      for (let x = 0; x <= GAME_W; x += 20) {
        const jitter = Math.sin(x * 0.13 + mc.tier) * 18;
        const y = beltMid + jitter;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 0; x <= GAME_W; x += 20) {
        const jitter = Math.sin(x * 0.13 + mc.tier) * 18;
        const y = beltMid + jitter;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      for (const f of mc.fissures) {
        if (elapsed >= f.delay) {
          const fp = Math.min(1, (elapsed - f.delay) / 0.25);
          drawEllipse(ctx, f.sx, f.sy, f.width * fp, f.width * 0.36 * fp, '#F97316', '#FEF08A', 1.5);
        }
      }
    } else if (mc.heroId === 'cyclops') {
      if (elapsed > 0.22) {
        ctx.globalAlpha = 0.55 * fade;
        px(ctx, 0, hy - 14, GAME_W, 28, 'rgba(239, 68, 68, 0.35)');
      }
    }

    ctx.restore();
  }

  // ─── Magic Cinema Foreground Layer ───
  _drawMagicAir(ctx, cameraX, mc) {
    const elapsed = mc.duration - mc.timer;
    const prog = Math.min(1, elapsed / mc.duration);
    const fade = prog < 0.08 ? prog / 0.08 : prog > 0.85 ? (1 - prog) / 0.15 : 1;
    const hx = Math.round(mc.heroX - cameraX);
    const hy = Math.round(mc.heroY - 22);

    ctx.save();

    if (mc.heroId === 'cap') {
      for (let i = 0; i < 2 + Math.min(3, mc.tier); i++) {
        const dp = Math.max(0, elapsed * 1.4 - i * 0.18);
        if (dp <= 0 || dp > 1.2) continue;
        const r = dp * (260 + mc.tier * 24);
        ctx.globalAlpha = Math.max(0, (1 - dp / 1.2) * 0.72 * fade);
        drawCircle(ctx, hx, hy, r, 'rgba(30, 64, 175, 0.14)', '#60A5FA', 3);
        drawCircle(ctx, hx, hy, r * 0.92, null, '#F8FAFC', 1.5);
        drawCircle(ctx, hx, hy, r * 0.84, null, '#DC2626', 1.5);
      }
      for (const b of mc.beams) {
        if (elapsed < b.delay) continue;
        const bp = Math.min(1, (elapsed - b.delay) / 0.55);
        ctx.save();
        ctx.globalAlpha = Math.sin(bp * Math.PI) * fade;
        ctx.translate(hx, hy + b.offsetY);
        ctx.rotate(b.angle + Math.sin(elapsed * 5) * 0.15);
        const bw = 540 * bp;
        const bh = 16 + mc.tier * 3;
        px(ctx, -bw * 0.5, -bh * 0.5, bw, bh, b.color);
        px(ctx, -bw * 0.5, -bh * 0.24, bw, bh * 0.48, '#FFFFFF');
        ctx.restore();
      }
      ctx.globalAlpha = fade;
      for (let i = 0; i < 6 + mc.tier * 2; i++) {
        const sx = (i * 79 + elapsed * 240) % GAME_W;
        const sy = 40 + ((i * 53) % 190);
        px(ctx, sx - 6, sy, 12, 2, '#FEF08A');
        px(ctx, sx, sy - 6, 2, 12, '#60A5FA');
      }
    } else if (mc.heroId === 'shangchi') {
      ctx.globalAlpha = fade;
      for (let i = 0; i < 10; i++) {
        const a = elapsed * (5.2 + mc.tier * 0.35) + (i * Math.PI * 2) / 10;
        const dist = 25 + Math.sin(prog * Math.PI) * (150 + mc.tier * 16) + (i % 2) * 28;
        const rx = hx + Math.cos(a) * dist;
        const ry = hy + Math.sin(a) * (dist * 0.46);
        const ringR = 11 + mc.tier * 1.4;
        drawCircle(ctx, rx, ry, ringR + 3, 'rgba(250, 204, 21, 0.25)');
        drawCircle(ctx, rx, ry, ringR, null, '#FACC15', 3.5);
        drawCircle(ctx, rx, ry, ringR - 2, null, '#FEF08A', 1.5);
      }

      const segs = 16 + mc.tier * 2;
      for (let i = segs - 1; i >= 0; i--) {
        const st = elapsed * 3.6 - i * 0.085;
        const dx = GAME_W * 0.5 + Math.cos(st * 1.9) * (GAME_W * 0.44);
        const dy = 135 + Math.sin(st * 3.1) * 72;
        const segR = i === 0 ? 18 + mc.tier : Math.max(5, 15 - i * 0.5 + mc.tier * 0.5);
        drawCircle(ctx, dx, dy, segR + 4, 'rgba(245, 158, 11, 0.3)');
        drawCircle(ctx, dx, dy, segR, i % 2 === 0 ? '#FACC15' : '#F59E0B', '#FEF08A', 1.5);
        if (i === 0) {
          px(ctx, dx - 6, dy - 16, 4, 9, '#FEF08A');
          px(ctx, dx + 4, dy - 16, 4, 9, '#FEF08A');
          px(ctx, dx - 6, dy - 4, 4, 3, '#FFFFFF');
          px(ctx, dx + 3, dy - 4, 4, 3, '#FFFFFF');
          px(ctx, dx - 18, dy + 2, 12, 2, '#FEF08A');
          px(ctx, dx + 8, dy + 2, 12, 2, '#FEF08A');
        } else {
          drawCircle(ctx, dx, dy, segR * 0.45, '#FEF08A');
        }
      }
    } else if (mc.heroId === 'thing') {
      ctx.globalAlpha = fade;
      for (let i = 0; i < mc.fissures.length; i++) {
        const f = mc.fissures[i];
        if (elapsed < f.delay) continue;
        const fp = Math.min(1, (elapsed - f.delay) / 0.55);
        const erupt = Math.sin(fp * Math.PI);
        const h = f.height * erupt;
        const w = f.width * (0.65 + erupt * 0.45);
        if (h <= 2) continue;

        px(ctx, f.sx - w * 0.65, f.sy - h, w * 1.3, h, 'rgba(234, 88, 12, 0.45)');
        px(ctx, f.sx - w * 0.45, f.sy - h, w * 0.9, h, '#EA580C');
        px(ctx, f.sx - w * 0.25, f.sy - h + 6, w * 0.5, h - 6, '#FACC15');
        px(ctx, f.sx - w * 0.1, f.sy - h + 10, w * 0.2, h - 10, '#FFFFFF');
        drawCircle(ctx, f.sx, f.sy - h, w * 0.55, '#FB923C');
        drawCircle(ctx, f.sx, f.sy - h, w * 0.3, '#FEF08A');

        const rockY = f.sy - h * 1.15 - fp * 25;
        px(ctx, f.sx - 10 - fp * 14, rockY, 6, 5, '#7C2D12');
        px(ctx, f.sx + 6 + fp * 14, rockY + 6, 5, 5, '#9A3412');
      }
    } else {
      const chargeEnd = 0.24;
      if (elapsed < chargeEnd) {
        const cp = elapsed / chargeEnd;
        const r = 42 * (1 - cp * 0.55);
        drawCircle(ctx, hx + 6, hy - 8, r, 'rgba(239, 68, 68, 0.35)', '#FCA5A5', 2);
        drawCircle(ctx, hx + 6, hy - 8, 10 + cp * 10, '#EF4444');
        drawCircle(ctx, hx + 6, hy - 8, 5 + cp * 5, '#FFFFFF');
        px(ctx, 0, hy - 9, GAME_W, 2, '#FCA5A5');
      } else {
        const bp = Math.min(1, (elapsed - chargeEnd) / (mc.duration - chargeEnd));
        const beamFade = bp > 0.8 ? (1 - bp) / 0.2 : 1;
        const beamH = (58 + mc.tier * 16) * (0.9 + Math.sin(elapsed * 55) * 0.1) * beamFade;
        const cy = Math.max(54, Math.min(GAME_H - 54, hy - 6));

        ctx.globalAlpha = 0.95 * beamFade;
        px(ctx, 0, cy - beamH * 0.72, GAME_W, beamH * 1.44, 'rgba(220, 38, 38, 0.38)');
        px(ctx, 0, cy - beamH * 0.5, GAME_W, beamH, '#DC2626');
        px(ctx, 0, cy - beamH * 0.34, GAME_W, beamH * 0.68, '#EF4444');
        px(ctx, 0, cy - beamH * 0.18, GAME_W, beamH * 0.36, '#FCA5A5');
        px(ctx, 0, cy - beamH * 0.08, GAME_W, beamH * 0.16, '#FFFFFF');

        for (let i = 0; i < 6; i++) {
          const rx = ((elapsed * 640 + i * 90) % (GAME_W + 40)) - 20;
          drawEllipse(ctx, rx, cy, 8, beamH * 0.54, null, '#FFFFFF', 2);
        }
        drawCircle(ctx, hx, cy, beamH * 0.55, '#FFFFFF');
      }
    }

    if (elapsed < 0.12) {
      ctx.globalAlpha = (1 - elapsed / 0.12) * 0.65;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, GAME_W, GAME_H);
    }

    ctx.restore();
  }

  // ─── Projectiles (Classic + Combat Overhaul Hero Signature Projectiles!) ───
  drawProjectile(ctx, proj, sx, sy, time = 0) {
    if (!proj) return;
    const x = Math.round(sx);
    const groundY = Math.round(sy);
    const z = proj.z != null ? proj.z : 18;
    const y = Math.round(sy - z);
    const dir = (proj.vx || 0) < 0 ? -1 : 1;
    const kind = proj.kind || 'plasma';
    const pulse = 0.5 + 0.5 * Math.sin(time * 32);

    ctx.save();
    if (proj.z != null && z > 2 && kind !== 'rock_spike') {
      drawEllipse(ctx, x, groundY, kind === 'boulder' ? 12 : 7, 2.5, 'rgba(0, 0, 0, 0.28)');
    }

    ctx.translate(x, y);
    if (kind === 'optic_spread' && (proj.vx || proj.vy)) {
      ctx.rotate(Math.atan2(proj.vy || 0, proj.vx || 1));
    } else if (kind !== 'rock_spike' && kind !== 'boulder' && kind !== 'boomerang_shield') {
      ctx.scale(dir, 1);
    }

    switch (kind) {
      case 'boomerang_shield': {
        // Captain America Spinning Piercing Vibranium Boomerang / Ricochet Shield!
        const spin = time * 24;
        drawEllipse(ctx, -dir * 7, 0, 12, 5.5, 'rgba(56, 189, 248, 0.28)');
        drawEllipse(ctx, -dir * 3, 0, 11, 5, null, 'rgba(248, 250, 252, 0.7)', 1.5);
        drawEllipse(ctx, 0, 0, 10.5, 6.2, '#050811');
        drawEllipse(ctx, 0, 0, 9.2, 5.2, '#DC2626');
        drawEllipse(ctx, 0, 0, 6.8, 3.8, '#F8FAFC');
        drawEllipse(ctx, 0, 0, 4.6, 2.6, '#DC2626');
        drawEllipse(ctx, 0, 0, 3.2, 1.8, '#1E40AF');
        const gx = Math.cos(spin) * 5;
        px(ctx, gx - 1, -1.5, 3, 2, '#FFFFFF');
        px(ctx, -1, -1, 2, 2, '#F8FAFC');
        break;
      }
      case 'ring_bolt': {
        // Shang-Chi Fast Golden Ten-Ring Dart fired during Ring Orbit!
        const spin = Math.cos(time * 32);
        px(ctx, -16, -2, 14, 4, 'rgba(250, 204, 21, 0.42)');
        drawEllipse(ctx, 2, 0, 6.5, Math.max(2.5, 6 * Math.abs(spin)), 'rgba(250, 204, 21, 0.35)', '#FACC15', 2);
        drawEllipse(ctx, 2, 0, 3.5, Math.max(1.5, 3 * Math.abs(spin)), '#FEF08A');
        px(ctx, 6, -1, 4, 2, '#FFFFFF');
        break;
      }
      case 'rock_spike': {
        // The Thing Clobberin' Slam — Erupting Jagged Volcanic Magma-Rock Pillar!
        const ageRatio = proj.maxLife ? Math.min(1, (proj.age || 0) / proj.maxLife) : 0.4;
        const grow = ageRatio < 0.25 ? ageRatio / 0.25 : ageRatio > 0.78 ? (1 - ageRatio) / 0.22 : 1;
        const h = Math.max(6, (proj.height || 34) * Math.max(0.15, grow));
        const w = 15;
        drawEllipse(ctx, 0, z, 13, 4.5, 'rgba(234, 88, 12, 0.42)', '#FEF08A', 1.2);
        ctx.beginPath();
        ctx.moveTo(-w * 0.65, z);
        ctx.lineTo(-w * 0.45, z - h * 0.65);
        ctx.lineTo(0, z - h);
        ctx.lineTo(w * 0.48, z - h * 0.6);
        ctx.lineTo(w * 0.65, z);
        ctx.closePath();
        ctx.fillStyle = '#9A3412';
        ctx.fill();
        ctx.strokeStyle = '#050811';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, z - h);
        ctx.lineTo(w * 0.42, z - h * 0.58);
        ctx.lineTo(w * 0.22, z - 2);
        ctx.lineTo(-2, z - 2);
        ctx.closePath();
        ctx.fillStyle = '#EA580C';
        ctx.fill();
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, z - h + 4);
        ctx.lineTo(-2, z - h * 0.5);
        ctx.lineTo(2, z - 3);
        ctx.stroke();
        break;
      }
      case 'boulder': {
        // The Thing Hold-Z Signature — Massive Tumbling Craggy Boulder!
        const r = proj.radius || 13;
        drawEllipse(ctx, -dir * 10, 0, r * 1.1, r * 0.65, 'rgba(234, 88, 12, 0.32)');
        ctx.save();
        ctx.rotate(time * 12 * dir);
        ctx.beginPath();
        ctx.moveTo(-r, r * 0.25);
        ctx.lineTo(-r * 0.72, -r * 0.75);
        ctx.lineTo(r * 0.12, -r);
        ctx.lineTo(r * 0.88, -r * 0.55);
        ctx.lineTo(r, r * 0.35);
        ctx.lineTo(r * 0.35, r * 0.85);
        ctx.lineTo(-r * 0.52, r * 0.8);
        ctx.closePath();
        ctx.fillStyle = '#78350F';
        ctx.fill();
        ctx.strokeStyle = '#050811';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-r * 0.6, -r * 0.55);
        ctx.lineTo(r * 0.12, -r * 0.82);
        ctx.lineTo(r * 0.65, -r * 0.3);
        ctx.lineTo(0, r * 0.15);
        ctx.closePath();
        ctx.fillStyle = '#C2410C';
        ctx.fill();
        ctx.strokeStyle = '#FB923C';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-r * 0.45, -r * 0.1);
        ctx.lineTo(r * 0.1, r * 0.2);
        ctx.lineTo(r * 0.45, -r * 0.25);
        ctx.stroke();
        ctx.restore();
        break;
      }
      case 'optic_shot': {
        // Cyclops Fast Ruby-Quartz Optic Snap-Shot!
        px(ctx, -22, -4.5, 36, 9, 'rgba(239, 68, 68, 0.42)');
        px(ctx, -20, -2.5, 34, 5, '#DC2626');
        px(ctx, -18, -1.2, 32, 2.4, '#FCA5A5');
        px(ctx, -14, -0.7, 26, 1.4, '#FFFFFF');
        drawCircle(ctx, 13, 0, 4.5 + pulse, 'rgba(239, 68, 68, 0.65)');
        drawCircle(ctx, 13, 0, 2.2, '#FFFFFF');
        break;
      }
      case 'optic_beam': {
        // Cyclops Finisher — Thick Blazing Concentrated Ruby Optic Beam!
        const len = proj.beamLength || proj.length || Math.max(76, proj.width || 76);
        const half = len * 0.5;
        const h = (proj.beamHeight || 16) + pulse * 3;
        px(ctx, -half, -h * 0.72, len, h * 1.44, 'rgba(220, 38, 38, 0.36)');
        px(ctx, -half, -h * 0.5, len, h, '#DC2626');
        px(ctx, -half, -h * 0.32, len, h * 0.64, '#EF4444');
        px(ctx, -half, -h * 0.18, len, h * 0.36, '#FCA5A5');
        px(ctx, -half, -h * 0.08, len, h * 0.16, '#FFFFFF');
        const ringOff = ((time * 240) % 36) - 18;
        drawEllipse(ctx, ringOff, 0, 3.5, h * 0.58, null, '#FFFFFF', 1.6);
        drawCircle(ctx, half, 0, h * 0.45, '#FFFFFF');
        break;
      }
      case 'optic_spread': {
        // Cyclops Hold-Z — Wide Angled 3-Way Crimson Optic Fan Bolt!
        px(ctx, -22, -5.5, 38, 11, 'rgba(239, 68, 68, 0.42)');
        px(ctx, -20, -3.2, 36, 6.4, '#EF4444');
        px(ctx, -18, -1.4, 34, 2.8, '#FFFFFF');
        drawEllipse(ctx, 14, 0, 5.5, 4.5, 'rgba(252, 165, 165, 0.75)');
        drawCircle(ctx, 14, 0, 2.5, '#FFFFFF');
        break;
      }
      case 'optic': {
        px(ctx, -18, -4, 30, 8, 'rgba(239, 68, 68, 0.4)');
        px(ctx, -16, -2.5, 28, 5, '#EF4444');
        px(ctx, -14, -1, 26, 2, '#FFFFFF');
        drawCircle(ctx, 11, 0, 4 + pulse, 'rgba(252, 165, 165, 0.7)');
        drawCircle(ctx, 11, 0, 2, '#FFFFFF');
        break;
      }
      case 'plasma': {
        const c = proj.color || '#38BDF8';
        drawEllipse(ctx, -2, 0, 11, 4.5, 'rgba(56, 189, 248, 0.32)');
        drawEllipse(ctx, 0, 0, 8, 3, c, '#090D16');
        drawEllipse(ctx, 1, 0, 5, 1.5, '#FFFFFF');
        px(ctx, -12, -1, 5, 2, c);
        break;
      }
      case 'flame': {
        const cMain = proj.color || '#22C55E';
        const cHot = '#FEF08A';
        for (let i = 0; i < 4; i++) {
          const ox = -i * 6 + Math.sin(time * 30 + i) * 2;
          const oy = Math.cos(time * 26 + i * 2) * 2.5;
          const r = 7.5 - i * 1.1 + pulse * 1.5;
          drawCircle(ctx, ox, oy, r + 2, 'rgba(34, 197, 94, 0.25)');
          drawCircle(ctx, ox, oy, r, i < 2 ? cHot : cMain);
        }
        drawCircle(ctx, 2, 0, 3.5, '#FFFFFF');
        break;
      }
      case 'doom_laser': {
        px(ctx, -20, -4.5, 36, 9, 'rgba(34, 197, 94, 0.38)');
        px(ctx, -18, -2.5, 34, 5, '#10B981');
        px(ctx, -16, -1, 32, 2, '#FEF08A');
        ctx.strokeStyle = '#86EFAC';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-18, 0);
        ctx.lineTo(-9, -4 * (pulse > 0.5 ? 1 : -1));
        ctx.lineTo(0, 4 * (pulse > 0.5 ? 1 : -1));
        ctx.lineTo(14, 0);
        ctx.stroke();
        drawCircle(ctx, 14, 0, 4, '#FFFFFF');
        break;
      }
      case 'arcane_orb': {
        const c = proj.color || '#A855F7';
        drawCircle(ctx, 0, 0, 9 + pulse * 2, 'rgba(168, 85, 247, 0.3)');
        drawCircle(ctx, 0, 0, 6, c, '#090D16');
        drawCircle(ctx, 0, 0, 3, '#F5D0FE');
        const a = time * 12;
        px(ctx, Math.cos(a) * 8 - 1, Math.sin(a) * 8 - 1, 2.5, 2.5, '#FFFFFF');
        px(ctx, Math.cos(a + Math.PI) * 8 - 1, Math.sin(a + Math.PI) * 8 - 1, 2.5, 2.5, '#FEF08A');
        break;
      }
      case 'sentinel_beam': {
        px(ctx, -22, -7, 42, 14, 'rgba(219, 39, 119, 0.38)');
        px(ctx, -20, -4.5, 40, 9, '#DB2777');
        px(ctx, -18, -2, 36, 4, '#FBCFE8');
        px(ctx, -16, -1, 32, 2, '#FFFFFF');
        drawEllipse(ctx, 14, 0, 3, 7, null, '#FFFFFF', 1.5);
        break;
      }
      case 'shield_wave': {
        ctx.strokeStyle = '#DC2626';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(-4, 0, 12, -1.0, 1.0);
        ctx.stroke();
        ctx.strokeStyle = '#F8FAFC';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(-3, 0, 11, -0.9, 0.9);
        ctx.stroke();
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(-2, 0, 10, -0.8, 0.8);
        ctx.stroke();
        break;
      }
      case 'ring_wave': {
        // Shang-Chi Finisher — Blazing Spinning Golden Dragon Ring Wave!
        const spin = Math.cos(time * 26);
        px(ctx, -18, -3, 18, 6, 'rgba(250, 204, 21, 0.35)');
        drawEllipse(ctx, 0, 0, 11, Math.max(4, 10 * Math.abs(spin)), 'rgba(250, 204, 21, 0.32)', '#FACC15', 3);
        drawEllipse(ctx, 0, 0, 8, Math.max(2.5, 7 * Math.abs(spin)), null, '#FEF08A', 1.5);
        px(ctx, -16, -1, 10, 2, '#FEF08A');
        drawCircle(ctx, 8, 0, 2.5, '#FFFFFF');
        break;
      }
      default: {
        drawCircle(ctx, 0, 0, 5, proj.color || '#FACC15', '#FFFFFF');
        break;
      }
    }

    ctx.restore();
  }
}
