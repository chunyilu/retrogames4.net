import {
  GAME_W,
  GAME_H,
  BELT_TOP,
  BELT_BOTTOM,
  GRAVITY,
  FIXED_DT,
  STATES,
  HERO_IDS,
  MOUNT_IDS,
} from './constants.js';
import { HEROES, ENEMIES, BOSSES, MOUNTS, PICKUPS, BONUS_CONFIG } from './data.js';
import {
  STAGES,
  drawStageBackground,
  drawStageForeground,
  drawCampfireBackground,
} from './stages.js';
import {
  drawShadow,
  drawHero,
  drawEnemy,
  drawMount,
  drawProp,
  drawPickup,
} from './sprites.js';
import { VfxManager } from './vfx.js';
import { audio } from './audio.js';
import { getLoadProgress } from './assets.js';
import {
  drawTitleScreen,
  drawSelectScreen,
  drawMapScreen,
  drawHud,
  drawBonusHud,
  drawOverlayScreen,
} from './ui.js';

const HIGH_SCORE_KEY = 'avengers_doomsday_hi_score_v1';

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function rand(min, max) {
  return min + Math.random() * (max - min);
}

function loadHighScore() {
  try {
    const val = Number(localStorage.getItem(HIGH_SCORE_KEY));
    return Number.isFinite(val) && val > 0 ? val : 50000;
  } catch {
    return 50000;
  }
}

function saveHighScore(score) {
  try {
    localStorage.setItem(HIGH_SCORE_KEY, String(Math.floor(score)));
  } catch {
    // Ignore storage errors in sandboxed/private contexts
  }
}

export class GameEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;

    this.vfx = new VfxManager();

    // Raw & action input state
    this.held = {
      left: false,
      right: false,
      up: false,
      down: false,
      attack: false,
      jump: false,
      magic: false,
      sweep: false,
      dash: false,
    };
    this.justPressed = {
      left: false,
      right: false,
      up: false,
      down: false,
      attack: false,
      jump: false,
      magic: false,
      sweep: false,
      start: false,
      pause: false,
    };
    this.lastTapDir = 0;
    this.lastTapTime = -10;
    this.attackTapTime = -10;
    this.jumpTapTime = -10;
    this.doubleTapDash = false;

    // Campaign & UI state
    this.screen = STATES.TITLE;
    this.selectedHeroIndex = 0;
    this.stageIndex = 0;
    this.score = 0;
    this.highScore = loadHighScore();
    this.credits = 3;
    this.continueTimer = 9.9;

    this.time = 0;
    this.hitStopTimer = 0;
    this.shakeTimer = 0;
    this.shakeIntensity = 0;
    this.flashTimer = 0;
    this.flashColor = '#ffffff';
    this.flashAlpha = 0.7;

    // World & progression state
    this.cameraX = 0;
    this.cameraLockX = null;
    this.waveIndex = 0;
    this.waveActive = false;
    this.bossSpawned = false;
    this.showGoArrow = false;
    this.goArrowTimer = 0;
    this.goArrowStartCamX = 0;

    // Entities
    this.hero = this._createHero(HERO_IDS[0]);
    this.enemies = [];
    this.mounts = [];
    this.pendingMountSpawns = [];
    this.props = [];
    this.pickups = [];
    this.projectiles = [];
    this.floorEffects = [];
    this.hazardsState = [];
    this.deferredSpawns = [];
    this.deferredHeroEffects = [];

    // HUD / Target / Bonus / Banners
    this.activeTarget = null;
    this.activeTargetTimer = 0;
    this.boss = null;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.moveCallout = '';
    this.moveCalloutTimer = 0;
    this.mapTimer = 0;
    this.stageClearTimer = 0;
    this.bonusTimer = 0;
    this.bonusOrbs = 0;
    this.bonusFood = 0;
    this.bonusWaveCursor = 0;
    this.messageBanner = '';
    this.messageTimer = 0;
    this.pendingMagicImpact = null;
    this.bossDeathTimer = 0;
    this.audioUnlocked = false;

    this.stats = this._freshStats();

    if (typeof window !== 'undefined') {
      window.__GAME__ = this;
    }
  }

  _freshStats() {
    return {
      kos: 0,
      maxCombo: 0,
      magicUsed: 0,
      mountsUsed: 0,
      timeSec: 0,
    };
  }

  _getHeroDef(heroId) {
    return HEROES[heroId] || HEROES[HERO_IDS[0]];
  }

  _createHero(heroId, preserve = null) {
    const def = this._getHeroDef(heroId);
    const maxHp = def.maxHp || 100;
    const maxOrbs = def.maxOrbs || 6;
    return {
      id: def.id,
      name: def.name,
      x: 68,
      y: 196,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      facing: 1,
      hp: preserve ? clamp(preserve.hp, Math.ceil(maxHp * 0.4), maxHp) : maxHp,
      maxHp,
      hpSegments: def.hpSegments || 4,
      lives: preserve ? preserve.lives : 3,
      orbs: preserve ? clamp(preserve.orbs, 0, maxOrbs) : 1,
      maxOrbs,
      speed: def.speed || 120,
      dashSpeed: def.dashSpeed || Math.round((def.speed || 120) * 1.72),
      width: def.width || 24,
      reach: def.reach || 38,
      state: 'idle',
      stateTimer: 0,
      animTimer: 0,
      comboStep: 0,
      comboHitLanded: false,
      comboWindow: 0,
      attackKind: '',
      attackHitIds: new Set(),
      attackActiveStart: 0,
      attackActiveEnd: 0,
      multiHitTicks: 0,
      chargeTime: 0,
      chargeRatio: 0,
      chargeReadyPlayed: false,
      shieldOut: false,
      ringOrbitTimer: 0,
      ringOrbitHitCooldowns: new Map(),
      holdingBoulder: false,
      giantSwingTimer: 0,
      giantSwingHitIds: new Set(),
      flashTimer: 0,
      invulnTimer: 0,
      fromDash: false,
      dashDir: 0,
      grabTarget: null,
      grabKneeCount: 0,
      grabCooldown: 0,
      mount: null,
      palette: { ...(def.palette || {}) },
      def,
    };
  }

  _playSfx(name) {
    try {
      audio?.playSfx?.(name);
    } catch {
      // Ignore audio errors
    }
  }

  _playBgm(track) {
    try {
      audio?.playBgm?.(track);
    } catch {
      // Ignore audio errors
    }
  }

  _stopBgm() {
    try {
      audio?.stopBgm?.();
    } catch {
      // Ignore audio errors
    }
  }

  unlockAudio() {
    if (!this.audioUnlocked) {
      this.audioUnlocked = true;
      try {
        audio?.unlock?.();
      } catch {
        // Ignore
      }
      if (this.screen === STATES.TITLE) {
        this._playBgm('title');
      }
    }
  }

  // ==================== INPUT HANDLING ====================

  _mapCodeToActions(code) {
    switch (code) {
      case 'ArrowLeft':
      case 'KeyA':
        return ['left'];
      case 'ArrowRight':
      case 'KeyD':
        return ['right'];
      case 'ArrowUp':
      case 'KeyW':
        return ['up'];
      case 'ArrowDown':
      case 'KeyS':
        return ['down'];
      case 'KeyZ':
      case 'KeyJ':
        return ['attack'];
      case 'KeyX':
      case 'KeyK':
        return ['jump'];
      case 'Space':
        return ['jump', 'start'];
      case 'KeyC':
      case 'KeyL':
        return ['magic'];
      case 'KeyV':
      case 'KeyU':
        return ['sweep'];
      case 'ShiftLeft':
      case 'ShiftRight':
        return ['dash'];
      case 'Enter':
        return ['start'];
      case 'KeyP':
      case 'Escape':
        return ['pause'];
      default:
        return [];
    }
  }

  handleKeyDown(e) {
    this.unlockAudio();
    const actions = this._mapCodeToActions(e.code);
    if (actions.length === 0) return;

    if (
      e.code === 'ArrowUp' ||
      e.code === 'ArrowDown' ||
      e.code === 'ArrowLeft' ||
      e.code === 'ArrowRight' ||
      e.code === 'Space'
    ) {
      e.preventDefault();
    }

    if (e.repeat) return;

    for (const act of actions) {
      if (act in this.held) {
        this.held[act] = true;
      }
      if (act in this.justPressed) {
        this.justPressed[act] = true;
      }

      // Double-tap Left/Right -> Dash
      if (act === 'left' || act === 'right') {
        const dir = act === 'left' ? -1 : 1;
        if (this.lastTapDir === dir && this.time - this.lastTapTime <= 0.27) {
          this.doubleTapDash = true;
          this.lastTapDir = 0;
        } else {
          this.lastTapDir = dir;
          this.lastTapTime = this.time;
        }
      }

      // Simultaneous Attack + Jump -> Golden Axe Rear/360 Sweep
      if (act === 'attack') {
        this.attackTapTime = this.time;
        if (this.time - this.jumpTapTime <= 0.085 || this.held.jump) {
          this.justPressed.sweep = true;
        }
      } else if (act === 'jump') {
        this.jumpTapTime = this.time;
        if (this.time - this.attackTapTime <= 0.085 || this.held.attack) {
          this.justPressed.sweep = true;
        }
      }
    }
  }

  handleKeyUp(e) {
    const actions = this._mapCodeToActions(e.code);
    for (const act of actions) {
      if (act in this.held) {
        this.held[act] = false;
      }
      if ((act === 'left' && !this.held.right) || (act === 'right' && !this.held.left)) {
        this.doubleTapDash = false;
      }
    }
  }

  clearInputs() {
    for (const k of Object.keys(this.held)) this.held[k] = false;
    for (const k of Object.keys(this.justPressed)) this.justPressed[k] = false;
    this.doubleTapDash = false;
  }

  _consumeJustPressed() {
    for (const k of Object.keys(this.justPressed)) {
      this.justPressed[k] = false;
    }
  }

  // ==================== SCREEN TRANSITIONS ====================

  _showBanner(text, duration = 2.4) {
    this.messageBanner = text;
    this.messageTimer = duration;
  }

  _setMoveCallout(text, duration = 1.45) {
    this.moveCallout = text;
    this.moveCalloutTimer = duration;
  }

  _addScore(points) {
    this.score += Math.round(points);
    if (this.score > this.highScore) {
      this.highScore = this.score;
      saveHighScore(this.highScore);
    }
  }

  _triggerShake(intensity = 4, duration = 0.16) {
    if (intensity >= this.shakeIntensity || this.shakeTimer <= 0) {
      this.shakeIntensity = intensity;
    }
    this.shakeTimer = Math.max(this.shakeTimer, duration);
  }

  _triggerFlash(color = '#ffffff', duration = 0.18, alpha = 0.65) {
    this.flashColor = color;
    this.flashTimer = duration;
    this.flashAlpha = alpha;
  }

  goToTitle() {
    this.screen = STATES.TITLE;
    this.vfx.reset();
    this._playBgm('title');
  }

  goToSelect() {
    this.screen = STATES.SELECT;
    this._playSfx('confirm');
    this._playBgm('select');
  }

  startCampaign(heroIndex = this.selectedHeroIndex) {
    this.selectedHeroIndex = clamp(heroIndex, 0, HERO_IDS.length - 1);
    const heroId = HERO_IDS[this.selectedHeroIndex];
    this.score = 0;
    this.credits = 3;
    this.stats = this._freshStats();
    this.hero = this._createHero(heroId);
    this.stageIndex = 0;
    this._playSfx('confirm');
    this.goToMap(0);
  }

  goToMap(stageIndex) {
    this.stageIndex = clamp(stageIndex, 0, STAGES.length - 1);
    this.screen = STATES.MAP;
    this.mapTimer = 2.8;
    this.enemies = [];
    this.projectiles = [];
    this.floorEffects = [];
    this.deferredSpawns = [];
    this.deferredHeroEffects = [];
    this.boss = null;
    this.activeTarget = null;
    this.moveCallout = '';
    this.moveCalloutTimer = 0;
    this.vfx.reset();
  }

  startStage(stageIndex) {
    this.stageIndex = clamp(stageIndex, 0, STAGES.length - 1);
    const stage = STAGES[this.stageIndex];
    this.screen = STATES.PLAYING;
    this.cameraX = 0;
    this.cameraLockX = null;
    this.waveIndex = 0;
    this.waveActive = false;
    this.bossSpawned = false;
    this.showGoArrow = false;
    this.goArrowTimer = 0;
    this.bossDeathTimer = 0;
    this.pendingMagicImpact = null;

    this.enemies = [];
    this.mounts = [];
    this.pendingMountSpawns = [];
    this.props = [];
    this.pickups = [];
    this.projectiles = [];
    this.floorEffects = [];
    this.deferredSpawns = [];
    this.deferredHeroEffects = [];
    this.boss = null;
    this.activeTarget = null;
    this.activeTargetTimer = 0;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.moveCallout = '';
    this.moveCalloutTimer = 0;
    this.vfx.reset();

    // Preserve hero HP/lives/orbs across stages (top up minimum 50% HP on new stage)
    const preserve = {
      hp: Math.max(this.hero.hp, Math.ceil(this.hero.maxHp * 0.5)),
      lives: this.hero.lives,
      orbs: this.hero.orbs,
    };
    this.hero = this._createHero(this.hero.id, preserve);
    this.hero.x = 68;
    this.hero.y = 196;
    this.hero.facing = 1;

    // Instantiate stage props
    for (const p of stage.props || []) {
      this.props.push({
        uid: Math.random(),
        type: p.type,
        x: p.x,
        y: clamp(p.y, BELT_TOP + 4, BELT_BOTTOM - 4),
        z: 0,
        hp: p.type === 'stasis_conduit' ? 25 : 15,
        maxHp: p.type === 'stasis_conduit' ? 25 : 15,
        drop: p.drop || 'score_gem',
        flashTimer: 0,
        broken: false,
      });
    }

    // Stage mounts lazily materialize as camera approaches (prevents off-screen riders soft-locking earlier waves!)
    this.pendingMountSpawns = (stage.mountSpawns || []).map((m) => ({ ...m }));
    this._materializeNearbyMounts();

    // Instantiate hazards state
    this.hazardsState = (stage.hazards || []).map((h) => ({
      type: h.type,
      x: h.x,
      y: h.y,
      width: h.width || 48,
      interval: h.interval || 4.2,
      warnDuration: h.warnDuration || 1.0,
      activeDuration: h.activeDuration || 0.9,
      timer: rand(0, h.interval || 3),
      state: 'idle',
      progress: 0,
      hitCooldown: 0,
    }));

    this._playBgm(stage.bgmTrack || `stage${this.stageIndex + 1}`);
    this._showBanner(`STAGE ${this.stageIndex + 1}: ${stage.name}`, 2.6);
  }

  startStageClear() {
    this.screen = STATES.STAGE_CLEAR;
    this.stageClearTimer = 3.2;
    this.projectiles = [];
    this.floorEffects = [];
    this.deferredSpawns = [];
    this.showGoArrow = false;
    this.hero.state = 'victory';
    this.hero.vx = 0;
    this.hero.vy = 0;
    this.hero.mount = null;
    this._addScore(2500 + this.stageIndex * 1000);
    this._playSfx('stage_clear');
    this._showBanner('STAGE CLEAR!', 2.6);
  }

  startBonusRound() {
    this.screen = STATES.BONUS;
    this.bonusTimer = (BONUS_CONFIG && BONUS_CONFIG.duration) || 14;
    this.bonusOrbs = 0;
    this.bonusFood = 0;
    this.bonusWaveCursor = 0;
    this.cameraX = 0;
    this.cameraLockX = 0;
    this.enemies = [];
    this.mounts = [];
    this.pendingMountSpawns = [];
    this.props = [];
    this.pickups = [];
    this.projectiles = [];
    this.floorEffects = [];
    this.deferredSpawns = [];
    this.deferredHeroEffects = [];
    this.boss = null;
    this.activeTarget = null;
    this.showGoArrow = false;
    this.moveCallout = '';
    this.moveCalloutTimer = 0;
    this.vfx.reset();

    // Position hero beside Nexus Campfire
    this.hero.x = 180;
    this.hero.y = 200;
    this.hero.z = 0;
    this.hero.vx = 0;
    this.hero.vy = 0;
    this.hero.vz = 0;
    this.hero.state = 'idle';
    this.hero.mount = null;
    this.hero.invulnTimer = 0;

    this._playBgm('bonus');
    this._showBanner('CAMPFIRE BONUS! KICK THE THIEF-IMPS!', 2.5);
  }

  startContinue() {
    if (this.credits <= 0) {
      this.startGameOver();
      return;
    }
    this.screen = STATES.CONTINUE;
    this.continueTimer = 9.9;
    this._stopBgm();
    this._playSfx('hurt');
  }

  acceptContinue() {
    if (this.credits <= 0) return;
    this.credits -= 1;
    this.hero.hp = this.hero.maxHp;
    this.hero.lives = 3;
    this.hero.orbs = Math.max(this.hero.orbs, 2);
    this.hero.state = 'idle';
    this.hero.z = 0;
    this.hero.vz = 0;
    this.hero.invulnTimer = 2.2;
    this.hero.mount = null;
    this.screen = STATES.PLAYING;
    const stage = STAGES[this.stageIndex];
    this._playSfx('coin');
    this._playBgm(this.boss ? stage.bossBgmTrack || 'boss' : stage.bgmTrack || 'stage1');
    this._showBanner('AVENGERS ASSEMBLE!', 1.8);
    // Push nearby enemies back on continue
    for (const e of this.enemies) {
      if (Math.abs(e.x - this.hero.x) < 95) {
        const dir = e.x >= this.hero.x ? 1 : -1;
        e.vx = dir * 180;
        if (!e.boss) {
          e.state = 'knockdown';
          e.vz = 3.5;
          e.stateTimer = 0.7;
        }
      }
    }
    this.vfx.spawnShockwave(this.hero.x, this.hero.y, '#38bdf8', 90);
  }

  startGameOver() {
    this.screen = STATES.GAME_OVER;
    saveHighScore(this.highScore);
    this._stopBgm();
    this._playSfx('ko');
  }

  startVictory() {
    this.screen = STATES.VICTORY;
    this._addScore(10000);
    saveHighScore(this.highScore);
    this.hero.state = 'victory';
    this._playSfx('stage_clear');
    this._playBgm('victory');
  }

  // ==================== ENTITY SPAWNING ====================

  _spawnMount(type, x, y, riderType = null) {
    const def = MOUNTS[type] || MOUNTS[MOUNT_IDS[0]];
    const mount = {
      uid: Math.random(),
      id: def.id || type,
      type: def.id || type,
      name: def.name || type,
      x,
      y: clamp(y, BELT_TOP + 6, BELT_BOTTOM - 6),
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      facing: -1,
      hp: def.hp || 3,
      maxHp: def.hp || 3,
      speed: def.speed || 150,
      attackType: def.attackType || 'charge',
      damage: def.damage || 22,
      range: def.range || 60,
      cooldownMax: def.cooldown || 0.55,
      cooldown: 0,
      state: 'idle',
      stateTimer: 0,
      animTimer: 0,
      flashTimer: 0,
      riderRef: null,
      def,
    };
    this.mounts.push(mount);

    if (riderType && ENEMIES[riderType]) {
      const rider = this._spawnEnemy(riderType, x, y, { isMountRider: true });
      rider.mountedOn = mount;
      mount.riderRef = rider;
    }
    return mount;
  }

  _materializeNearbyMounts() {
    if (!this.pendingMountSpawns || this.pendingMountSpawns.length === 0) return;
    for (let i = this.pendingMountSpawns.length - 1; i >= 0; i--) {
      const m = this.pendingMountSpawns[i];
      if (this.cameraX + GAME_W + 40 >= m.x) {
        this._spawnMount(m.type, m.x, m.y, m.riderType || null);
        this.pendingMountSpawns.splice(i, 1);
      }
    }
  }

  _safeGroundX(x, stage) {
    let sx = clamp(x, this.cameraX + 18, this.cameraX + GAME_W - 18);
    if (stage && stage.chasms) {
      for (const c of stage.chasms) {
        if (sx >= c.x1 - 8 && sx <= c.x2 + 8) {
          const leftOpt = c.x1 - 14;
          const rightOpt = c.x2 + 14;
          if (
            leftOpt >= this.cameraX + 16 &&
            (rightOpt > this.cameraX + GAME_W - 16 || Math.abs(sx - leftOpt) <= Math.abs(sx - rightOpt))
          ) {
            sx = leftOpt;
          } else {
            sx = clamp(rightOpt, this.cameraX + 18, this.cameraX + GAME_W - 18);
          }
        }
      }
    }
    return sx;
  }

  _spawnEnemy(type, x, y, extra = {}) {
    const isBoss = Boolean(BOSSES[type]);
    const def = isBoss ? BOSSES[type] : ENEMIES[type] || ENEMIES.doombot;
    const isThief = type === 'thief_magic' || type === 'thief_food';
    const enemy = {
      uid: Math.random(),
      id: def.id || type,
      name: def.name || type,
      title: def.title || '',
      boss: isBoss,
      x,
      y: clamp(y, BELT_TOP + 4, BELT_BOTTOM - 4),
      z: def.hover ? 22 : 0,
      vx: 0,
      vy: 0,
      vz: 0,
      facing: x > this.hero.x ? -1 : 1,
      hp: def.maxHp || 40,
      maxHp: def.maxHp || 40,
      speed: def.speed || 75,
      damage: def.damage || 10,
      reach: def.reach || 34,
      width: def.width || 24,
      score: def.score || 200,
      armor: Boolean(def.armor),
      canBlock: Boolean(def.canBlock),
      ranged: Boolean(def.ranged),
      hover: Boolean(def.hover),
      palette: { ...(def.palette || {}) },
      state: 'idle',
      stateTimer: 0,
      animTimer: rand(0, 2),
      flashTimer: 0,
      blocking: false,
      telegraphTimer: 0,
      attackCooldown: rand(0.6, 1.4),
      aiTimer: rand(0.3, 1.0),
      flankSide: Math.random() < 0.5 ? -1 : 1,
      flankYOffset: rand(-18, 18),
      mountedOn: null,
      isMountRider: Boolean(extra.isMountRider),
      enteredArena: false,
      offscreenTimer: 0,
      falling: false,
      dead: false,
      // Thief-specific
      isThief,
      dropsGiven: 0,
      maxDrops: isThief ? def.maxDrops || 3 : 0,
      dropType: def.dropType || (type === 'thief_magic' ? 'magic_orb' : 'food_medium'),
      thiefDir: extra.side === 'left' ? 1 : -1,
      // Boss-specific
      phase: 1,
      activeWitch: type === 'haazareth_coven' ? 'emerald' : null,
      bossAction: 'idle',
      bossActionTimer: 0.9,
      bossHitChain: 0,
      bossHitChainTimer: 0,
      summonedMinions: false,
      vulnerableTimer: 0,
      def,
    };

    if (enemy.isThief) {
      enemy.facing = enemy.thiefDir;
      enemy.state = 'walk';
      this._playSfx('thief');
    }

    this.enemies.push(enemy);
    if (isBoss) {
      this.boss = enemy;
    }
    return enemy;
  }

  _spawnPickup(pickupId, x, y, z = 10) {
    const def = PICKUPS[pickupId] || PICKUPS.score_gem;
    this.pickups.push({
      uid: Math.random(),
      id: def.id || pickupId,
      name: def.name || pickupId,
      type: def.type || 'score',
      value: def.value || 1,
      color: def.color || '#facc15',
      x: clamp(x, this.cameraX + 16, this.cameraX + GAME_W - 16),
      y: clamp(y, BELT_TOP + 6, BELT_BOTTOM - 6),
      z,
      vx: rand(-45, 45),
      vz: rand(3.2, 4.6),
      bobOffset: rand(0, Math.PI * 2),
      life: 16,
    });
  }

  _spawnProjectile(cfg) {
    this.projectiles.push({
      uid: Math.random(),
      owner: cfg.owner || 'enemy',
      kind: cfg.kind || 'plasma',
      x: cfg.x,
      y: cfg.y,
      z: cfg.z ?? 20,
      vx: cfg.vx || 0,
      vy: cfg.vy || 0,
      vz: cfg.vz || 0,
      damage: cfg.damage || 12,
      radius: cfg.radius || 14,
      yRange: cfg.yRange || 16,
      piercing: Boolean(cfg.piercing),
      homing: Boolean(cfg.homing),
      knockdown: Boolean(cfg.knockdown),
      guardBreak: Boolean(cfg.guardBreak),
      launchVz: cfg.launchVz || 0,
      vaporizesEnemy: Boolean(cfg.vaporizesEnemy),
      bounceGravity: Boolean(cfg.bounceGravity),
      phase: cfg.phase || 'out',
      travelDist: 0,
      maxDist: cfg.maxDist || 210,
      ricochetRemaining: cfg.ricochetRemaining || 0,
      hitIds: new Set(),
      life: cfg.life || 2.0,
      maxLife: cfg.life || 2.0,
      facing: (cfg.vx || 1) >= 0 ? 1 : -1,
      color: cfg.color || '#22c55e',
    });
  }

  _spawnFloorEffect(cfg) {
    this.floorEffects.push({
      uid: Math.random(),
      kind: cfg.kind || 'rune_pillar',
      x: cfg.x,
      y: clamp(cfg.y, BELT_TOP, BELT_BOTTOM),
      radius: cfg.radius || 26,
      warnDuration: cfg.warnDuration || 0.78,
      activeDuration: cfg.activeDuration || 0.35,
      timer: 0,
      damage: cfg.damage || 16,
      color: cfg.color || '#22c55e',
      hitHero: false,
      exploded: false,
    });
  }

  // ==================== MAIN UPDATE LOOP ====================

  update(dt) {
    const safeDt = Math.min(dt, 0.05);
    this.time += safeDt;

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - safeDt);
      if (this.shakeTimer <= 0) this.shakeIntensity = 0;
    }
    if (this.flashTimer > 0) {
      this.flashTimer = Math.max(0, this.flashTimer - safeDt);
    }
    if (this.messageTimer > 0) {
      this.messageTimer = Math.max(0, this.messageTimer - safeDt);
      if (this.messageTimer <= 0) this.messageBanner = '';
    }
    if (this.moveCalloutTimer > 0) {
      this.moveCalloutTimer = Math.max(0, this.moveCalloutTimer - safeDt);
      if (this.moveCalloutTimer <= 0) this.moveCallout = '';
    }

    switch (this.screen) {
      case STATES.TITLE:
        this._updateTitle();
        break;
      case STATES.SELECT:
        this._updateSelect();
        break;
      case STATES.MAP:
        this._updateMap(safeDt);
        break;
      case STATES.PLAYING:
        this._updatePlaying(safeDt);
        break;
      case STATES.PAUSED:
        if (this.justPressed.pause) {
          this.screen = STATES.PLAYING;
          this._playSfx('confirm');
        }
        break;
      case STATES.STAGE_CLEAR:
        this._updateStageClear(safeDt);
        break;
      case STATES.BONUS:
        this._updateBonus(safeDt);
        break;
      case STATES.CONTINUE:
        this._updateContinue(safeDt);
        break;
      case STATES.GAME_OVER:
      case STATES.VICTORY:
        if (this.justPressed.start || this.justPressed.attack) {
          this.goToTitle();
        }
        break;
      default:
        break;
    }

    this._consumeJustPressed();
  }

  _updateTitle() {
    if (this.justPressed.start || this.justPressed.attack) {
      this.goToSelect();
    }
  }

  _updateSelect() {
    if (this.justPressed.left) {
      this.selectedHeroIndex = (this.selectedHeroIndex - 1 + HERO_IDS.length) % HERO_IDS.length;
      this._playSfx('select');
    } else if (this.justPressed.right) {
      this.selectedHeroIndex = (this.selectedHeroIndex + 1) % HERO_IDS.length;
      this._playSfx('select');
    } else if (this.justPressed.start || this.justPressed.attack) {
      this.startCampaign(this.selectedHeroIndex);
    }
  }

  _updateMap(dt) {
    this.mapTimer -= dt;
    if (this.mapTimer <= 0 || this.justPressed.start || this.justPressed.attack) {
      this.startStage(this.stageIndex);
    }
  }

  _updateStageClear(dt) {
    this.hero.animTimer += dt;
    this.vfx.update(dt);
    this.stageClearTimer -= dt;
    const canSkip = this.stageClearTimer < 2.0 && (this.justPressed.start || this.justPressed.attack);
    if (this.stageClearTimer <= 0 || canSkip) {
      if (this.stageIndex < STAGES.length - 1) {
        this.startBonusRound();
      } else {
        this.startVictory();
      }
    }
  }

  _updateContinue(dt) {
    this.continueTimer -= dt;
    if (this.justPressed.start || this.justPressed.attack) {
      if (this.credits > 0) {
        this.acceptContinue();
      } else {
        this.startGameOver();
      }
      return;
    }
    if (this.continueTimer <= 0) {
      this.continueTimer = 0;
      this.startGameOver();
    }
  }

  // ==================== BONUS CAMPFIRE ROUND ====================

  _updateBonus(dt) {
    if (this.justPressed.pause) {
      this.screen = STATES.PAUSED;
      return;
    }

    this.vfx.update(dt);
    this.bonusTimer -= dt;

    const elapsed = ((BONUS_CONFIG && BONUS_CONFIG.duration) || 14) - this.bonusTimer;
    const waves = (BONUS_CONFIG && BONUS_CONFIG.waves) || [
      { time: 0.8, type: 'thief_magic', side: 'right', y: 182 },
      { time: 2.4, type: 'thief_magic', side: 'left', y: 214 },
      { time: 4.5, type: 'thief_food', side: 'right', y: 168 },
      { time: 6.8, type: 'thief_magic', side: 'left', y: 224 },
      { time: 9.0, type: 'thief_magic', side: 'right', y: 192 },
      { time: 11.2, type: 'thief_food', side: 'left', y: 176 },
    ];
    while (this.bonusWaveCursor < waves.length && elapsed >= waves[this.bonusWaveCursor].time) {
      const w = waves[this.bonusWaveCursor];
      const spawnX = w.side === 'left' ? -18 : GAME_W + 18;
      this._spawnEnemy(w.type, spawnX, w.y || rand(BELT_TOP + 16, BELT_BOTTOM - 12), {
        side: w.side,
      });
      this.bonusWaveCursor += 1;
    }

    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= dt;
      return;
    }

    this._updateDeferredHeroEffects(dt);
    this._updateHero(dt, true);
    this._updateEnemies(dt, true);
    this._updateProjectiles(dt);
    this._updatePickups(dt, true);

    if (this.bonusTimer <= 0) {
      this.bonusTimer = 0;
      this._playSfx('stage_clear');
      this.goToMap(this.stageIndex + 1);
    }
  }

  // ==================== PLAYING UPDATE ====================

  _updatePlaying(dt) {
    if (this.justPressed.pause) {
      this.screen = STATES.PAUSED;
      this._playSfx('select');
      return;
    }

    this.stats.timeSec += dt;
    this.vfx.update(dt);

    if (this.pendingMagicImpact) {
      this.pendingMagicImpact.timer -= dt;
      if (this.pendingMagicImpact.timer <= 0) {
        this._executeMagicImpact(this.pendingMagicImpact);
        this.pendingMagicImpact = null;
      }
    }

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.comboCount = 0;
      }
    }

    if (this.activeTargetTimer > 0) {
      this.activeTargetTimer -= dt;
      if (this.activeTargetTimer <= 0 || (this.activeTarget && this.activeTarget.dead)) {
        this.activeTarget = null;
      }
    }

    // Magic Cinema dramatic freeze for enemies while hero & VFX shine
    if (this.vfx.isMagicCinemaActive()) {
      this.hero.animTimer += dt;
      this.hero.invulnTimer = Math.max(this.hero.invulnTimer, 0.5);
      return;
    }

    // Hit-stop freeze frames (3-5 frames on heavy hits)
    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= dt;
      return;
    }

    // Boss defeat dramatic celebration pause before STAGE_CLEAR
    if (this.bossDeathTimer > 0) {
      this.bossDeathTimer -= dt;
      this.hero.animTimer += dt;
      if (Math.random() < 0.35 && this.boss) {
        this.vfx.spawnExplosion(
          this.boss.x + rand(-24, 24),
          this.boss.y + rand(-10, 10),
          rand(10, 44),
          '#facc15'
        );
      }
      if (this.bossDeathTimer <= 0) {
        this.boss = null;
        this.startStageClear();
      }
      return;
    }

    this._updateDeferredSpawns(dt);
    this._updateDeferredHeroEffects(dt);
    this._updateHero(dt, false);
    this._updateMounts(dt);
    this._updateEnemies(dt, false);
    this._updateProps(dt);
    this._updateProjectiles(dt);
    this._updateFloorEffects(dt);
    this._updateHazards(dt);
    this._updatePickups(dt, false);
    this._updateCameraAndWaves(dt);
  }

  _updateDeferredSpawns(dt) {
    for (let i = this.deferredSpawns.length - 1; i >= 0; i--) {
      const item = this.deferredSpawns[i];
      item.delay -= dt;
      if (item.delay <= 0) {
        this._spawnEnemy(item.type, item.x, item.y, item.extra || {});
        this.deferredSpawns.splice(i, 1);
      }
    }
  }

  _updateDeferredHeroEffects(dt) {
    for (let i = this.deferredHeroEffects.length - 1; i >= 0; i--) {
      const eff = this.deferredHeroEffects[i];
      eff.delay -= dt;
      if (eff.delay <= 0) {
        this.deferredHeroEffects.splice(i, 1);
        if (eff.kind === 'rock_spike') {
          this._spawnProjectile({
            owner: 'hero',
            kind: 'rock_spike',
            x: eff.x,
            y: eff.y,
            z: 0,
            vx: 0,
            vy: 0,
            vz: 0,
            damage: eff.damage,
            radius: 24,
            yRange: 22,
            piercing: true,
            knockdown: true,
            launchVz: 4.8,
            guardBreak: true,
            life: 0.42,
            color: '#f97316',
          });
          this.vfx.spawnShockwave(eff.x, eff.y, '#f97316', 38);
          this.vfx.spawnRockDebris?.(eff.x, eff.y, 6, 5);
          this.vfx.spawnDust(eff.x, eff.y, 4);
          this._triggerShake(4, 0.12);
          this._playSfx('boulder');
        }
      }
    }
  }

  // ==================== HERO CONTROLLER ====================

  _updateHero(dt, isBonus) {
    const h = this.hero;
    const def = h.def;
    const f = dt * 60;

    h.animTimer += dt;
    if (h.flashTimer > 0) h.flashTimer = Math.max(0, h.flashTimer - dt);
    if (h.invulnTimer > 0) h.invulnTimer = Math.max(0, h.invulnTimer - dt);
    if (h.grabCooldown > 0) h.grabCooldown = Math.max(0, h.grabCooldown - dt);
    if (h.comboWindow > 0) {
      h.comboWindow -= dt;
      if (h.comboWindow <= 0 && h.state !== 'attack') {
        h.comboStep = 0;
        h.comboHitLanded = false;
      }
    }

    // Magic Ultimate trigger (C / L)
    if (
      !isBonus &&
      this.justPressed.magic &&
      h.orbs >= 1 &&
      h.state !== 'magic' &&
      !this.vfx.isMagicCinemaActive()
    ) {
      this._startHeroMagic();
      return;
    }

    if (h.mount) {
      h.chargeTime = 0;
      h.chargeRatio = 0;
      h.chargeReadyPlayed = false;
      h.holdingBoulder = false;
      this._updateHeroMounted(dt);
      return;
    }

    // Shang-Chi active Ten Rings Orbit timer + proximity auto-hit
    if (h.ringOrbitTimer > 0) {
      this._updateHeroRingOrbit(dt);
    }

    // Hold Z (~0.42s) Signature Charge detection & release
    if (this._updateHeroCharge(dt)) {
      return;
    }

    const moveX = (this.held.right ? 1 : 0) - (this.held.left ? 1 : 0);
    const moveY = (this.held.down ? 1 : 0) - (this.held.up ? 1 : 0);

    switch (h.state) {
      case 'hurt': {
        h.stateTimer -= dt;
        h.x += h.vx * dt;
        h.vx *= Math.pow(0.86, f);
        if (h.z > 0 || h.vz !== 0) {
          h.vz -= GRAVITY * f;
          h.z += h.vz * f;
          if (h.z <= 0) {
            h.z = 0;
            h.vz = 0;
          }
        }
        if (h.stateTimer <= 0) {
          h.state = 'idle';
          h.vx = 0;
        }
        break;
      }

      case 'knockdown': {
        h.stateTimer -= dt;
        h.x += h.vx * dt;
        h.vx *= Math.pow(0.92, f);
        if (h.z > 0 || h.vz > 0) {
          h.vz -= GRAVITY * f;
          h.z += h.vz * f;
          if (h.z <= 0) {
            h.z = 0;
            if (Math.abs(h.vz) > 2.2) {
              h.vz = -h.vz * 0.35;
              this.vfx.spawnDust(h.x, h.y, 4);
              this._playSfx('hit');
            } else {
              h.vz = 0;
              h.vx *= 0.4;
            }
          }
        }
        if (h.stateTimer <= 0 && h.z === 0) {
          h.state = 'idle';
          h.invulnTimer = Math.max(h.invulnTimer, 0.85);
          h.vx = 0;
        }
        break;
      }

      case 'magic': {
        h.stateTimer -= dt;
        if (h.stateTimer <= 0) {
          h.state = 'idle';
          h.invulnTimer = Math.max(h.invulnTimer, 0.7);
        }
        break;
      }

      case 'grab': {
        h.stateTimer -= dt;
        const target = h.grabTarget;
        if (!target || target.dead || target.hp <= 0) {
          h.grabTarget = null;
          h.giantSwingTimer = 0;
          h.state = 'idle';
          break;
        }

        // The Thing's signature 360-degree GIANT SWING!
        if (h.id === 'thing' && h.giantSwingTimer > 0) {
          h.giantSwingTimer -= dt;
          h.attackKind = 'giant_swing';
          const angle = (1 - h.giantSwingTimer / 0.55) * Math.PI * 2.5;
          target.x = h.x + Math.cos(angle) * 28;
          target.y = clamp(h.y + Math.sin(angle) * 10, BELT_TOP + 4, BELT_BOTTOM - 4);
          target.z = 14;
          target.state = 'grabbed';
          h.facing = Math.cos(angle) >= 0 ? 1 : -1;

          // Knock down all surrounding enemies caught in Giant Swing radius!
          for (const other of this.enemies) {
            if (other === target || other.dead || other.falling || h.giantSwingHitIds.has(other.uid)) continue;
            if (Math.hypot(other.x - h.x, (other.y - h.y) * 1.4) <= 58) {
              h.giantSwingHitIds.add(other.uid);
              const dir = other.x >= h.x ? 1 : -1;
              this._applyDamageToEnemy(other, Math.round((def.throwDamage || 34) * 0.65), {
                hitStop: 0.04,
                heavy: true,
                knockdown: !other.boss,
                guardBreak: true,
                vx: dir * 210,
                vz: 3.8,
                color: '#f97316',
              });
            }
          }
          if (h.giantSwingTimer <= 0) {
            h.facing = moveX !== 0 ? moveX : 1;
            this._executeHeroThrow();
          }
          break;
        }

        target.x = h.x + h.facing * 20;
        target.y = h.y;
        target.z = 0;
        target.state = 'grabbed';
        target.facing = -h.facing;

        if (this.justPressed.attack) {
          if (h.id === 'thing') {
            h.giantSwingTimer = 0.55;
            h.giantSwingHitIds.clear();
            h.stateTimer = 0.65;
            h.invulnTimer = Math.max(h.invulnTimer, 0.6);
            this._setMoveCallout('GIANT SWING!', 1.5);
            this.vfx.spawnShockwave(h.x, h.y, '#f97316', 58);
            this._playSfx('heavy');
            break;
          }
          if (moveX !== 0 && moveX !== h.facing) {
            h.facing = moveX;
            this._executeHeroThrow();
          } else if (h.grabKneeCount < 1) {
            h.grabKneeCount += 1;
            h.stateTimer = 0.36;
            this._applyDamageToEnemy(target, Math.round((def.comboDamage?.[0] || 10) * 0.85), {
              hitStop: 0.04,
              heavy: false,
              knockdown: false,
              guardBreak: true,
              vx: 0,
              color: def.palette?.vfx || '#facc15',
            });
          } else {
            this._executeHeroThrow();
          }
        } else if (h.stateTimer <= 0) {
          if (h.id === 'thing') {
            h.giantSwingTimer = 0.55;
            h.giantSwingHitIds.clear();
            h.stateTimer = 0.65;
            h.invulnTimer = Math.max(h.invulnTimer, 0.6);
            this._setMoveCallout('GIANT SWING!', 1.5);
            this.vfx.spawnShockwave(h.x, h.y, '#f97316', 58);
            this._playSfx('heavy');
          } else {
            this._executeHeroThrow();
          }
        }
        break;
      }

      case 'throw': {
        h.stateTimer -= dt;
        if (h.stateTimer <= 0) {
          h.state = 'idle';
        }
        break;
      }

      case 'sweep': {
        h.stateTimer -= dt;
        if (h.stateTimer <= h.attackActiveStart && h.stateTimer >= h.attackActiveEnd) {
          this._performHeroSweepHit();
        }
        if (h.stateTimer <= 0) {
          h.state = 'idle';
        }
        break;
      }

      case 'attack': {
        h.stateTimer -= dt;
        h.x += h.vx * dt;
        h.vx *= Math.pow(0.82, f);

        // Shang-Chi Step 3 Triple-Kick Flurry resets hit set twice for rapid 3-hit barrage!
        if (h.attackKind === 'triple_kick') {
          if (h.multiHitTicks === 0 && h.stateTimer <= 0.21) {
            h.multiHitTicks = 1;
            h.attackHitIds.clear();
            this._playSfx('slash');
            this.vfx.spawnSlashArc(h.x + h.facing * 18, h.y, 26, h.facing, '#facc15', 26);
          } else if (h.multiHitTicks === 1 && h.stateTimer <= 0.13) {
            h.multiHitTicks = 2;
            h.attackHitIds.clear();
            this._playSfx('ring_snap');
            this.vfx.spawnSlashArc(h.x + h.facing * 20, h.y, 28, h.facing, '#fef08a', 28);
          }
        }

        if (h.stateTimer <= h.attackActiveStart && h.stateTimer >= h.attackActiveEnd) {
          this._performHeroComboHit();
        }

        const maxCombo = def.comboCount || (h.id === 'shangchi' ? 5 : h.id === 'thing' ? 3 : 4);
        if (
          this.justPressed.attack &&
          h.stateTimer < 0.16 &&
          h.comboStep < maxCombo - 1
        ) {
          this._startHeroAttack(h.comboStep + 1);
          break;
        }

        if (this.justPressed.sweep) {
          this._startHeroSweep();
          break;
        }

        if (h.stateTimer <= 0) {
          h.state = 'idle';
          h.attackKind = '';
          h.comboWindow = 0.34;
        }
        break;
      }

      case 'dashAttack': {
        h.stateTimer -= dt;
        h.x += h.vx * dt;
        h.vx *= Math.pow(0.93, f);
        if (h.z > 0 || h.vz !== 0) {
          h.vz -= GRAVITY * f;
          h.z += h.vz * f;
          if (h.z <= 0) {
            h.z = 0;
            h.vz = 0;
          }
        }
        if (Math.random() < 0.4 && h.z < 6) {
          this.vfx.spawnDust(h.x - h.facing * 12, h.y, 1);
        }
        // Cap's armored Shield Ram deflects enemy projectiles!
        if (h.id === 'cap' && h.attackKind === 'shield_ram') {
          for (let pi = this.projectiles.length - 1; pi >= 0; pi--) {
            const pr = this.projectiles[pi];
            if (
              pr.owner === 'enemy' &&
              Math.abs(pr.x - (h.x + h.facing * 18)) <= 28 &&
              Math.abs(pr.y - h.y) <= 22
            ) {
              this.vfx.spawnBlockClang(pr.x, pr.y, pr.z || 20);
              this.vfx.spawnFloatingText(pr.x, pr.y, 34, 'DEFLECT!', '#38bdf8');
              this._playSfx('shield_clang');
              this.projectiles.splice(pi, 1);
            }
          }
        }
        if (h.stateTimer <= h.attackActiveStart && h.stateTimer >= h.attackActiveEnd) {
          this._performHeroDashHit();
        }
        if (h.stateTimer <= 0) {
          h.state = 'idle';
          h.attackKind = '';
          h.vx = 0;
        }
        break;
      }

      case 'jump':
      case 'jumpAttack':
      case 'plunge': {
        if (h.state === 'jump') {
          if (moveX !== 0) {
            const airSpeed = h.fromDash ? h.dashSpeed * 0.92 : h.speed * 0.95;
            h.vx = moveX * airSpeed;
            h.facing = moveX;
          }
          h.vy = moveY * h.speed * 0.5;

          if (this.justPressed.attack) {
            if (h.fromDash || this.held.down) {
              this._startHeroPlunge();
            } else {
              this._startHeroJumpAttack();
            }
          }
        } else if (h.state === 'jumpAttack') {
          this._performHeroAerialHit(false);
        } else if (h.state === 'plunge') {
          this._performHeroAerialHit(true);
        }

        h.x += h.vx * dt;
        h.y += h.vy * dt;
        h.vz -= GRAVITY * f;
        h.z += h.vz * f;

        if (h.z <= 0) {
          h.z = 0;
          const wasPlunge = h.state === 'plunge';
          h.vz = 0;
          h.vx = 0;
          h.vy = 0;
          h.fromDash = false;
          if (wasPlunge) {
            this.vfx.spawnShockwave(h.x, h.y, def.palette?.vfx || '#facc15', 46);
            this.vfx.spawnDust(h.x, h.y, 6);
            this._triggerShake(4, 0.14);
            this._playSfx('heavy');
            this._performHeroPlungeLanding();
          } else {
            this.vfx.spawnDust(h.x, h.y, 3);
          }
          h.state = 'idle';
        }
        break;
      }

      case 'idle':
      case 'walk':
      case 'dash':
      default: {
        if (this.justPressed.sweep) {
          this._startHeroSweep();
          break;
        }

        if (this.justPressed.jump) {
          const nearbyMount = !isBonus ? this._findNearbyEmptyMount() : null;
          if (nearbyMount) {
            this._mountVehicle(nearbyMount);
            break;
          }
          const isDashing = h.state === 'dash';
          h.state = 'jump';
          h.fromDash = isDashing;
          h.vz = isDashing ? 7.8 : 7.3;
          const jumpHoriz = Math.max(h.speed * 1.05, 118);
          h.vx = isDashing ? h.facing * h.dashSpeed * 0.92 : moveX * jumpHoriz;
          h.vy = moveY * h.speed * 0.5;
          this.vfx.spawnDust(h.x, h.y, 4);
          this._playSfx('jump');
          break;
        }

        if (this.justPressed.attack) {
          if (h.state === 'dash') {
            this._startHeroDashAttack();
          } else {
            const maxCombo = def.comboCount || (h.id === 'shangchi' ? 5 : h.id === 'thing' ? 3 : 4);
            const nextStep = h.comboWindow > 0 ? (h.comboStep + 1) % maxCombo : 0;
            this._startHeroAttack(nextStep);
          }
          break;
        }

        const wantsDash =
          moveX !== 0 &&
          (this.doubleTapDash || this.held.dash || (h.state === 'dash' && moveX === h.dashDir));

        if (wantsDash) {
          if (h.state !== 'dash') {
            this.vfx.spawnDust(h.x, h.y, 5);
            this._playSfx('dash');
          }
          h.state = 'dash';
          h.dashDir = moveX;
          h.facing = moveX;
          h.vx = moveX * h.dashSpeed;
          h.vy = moveY * h.speed * 0.62;
          h.x += h.vx * dt;
          h.y += h.vy * dt;
          if (Math.random() < 0.35) {
            this.vfx.spawnDust(h.x - h.facing * 10, h.y, 1);
          }
        } else if (moveX !== 0 || moveY !== 0) {
          h.state = 'walk';
          if (moveX !== 0) h.facing = moveX;
          const diag = moveX !== 0 && moveY !== 0 ? 0.78 : 1;
          h.vx = moveX * h.speed * diag;
          h.vy = moveY * h.speed * 0.66 * diag;
          h.x += h.vx * dt;
          h.y += h.vy * dt;
          // Classic beat 'em up walk-in close contact auto-grab (with post-throw cooldown)
          if (!isBonus && moveX !== 0 && h.grabCooldown <= 0) {
            const walkGrab = this._findAutoGrabTarget();
            if (walkGrab) {
              this._startHeroGrab(walkGrab);
              break;
            }
          }
        } else {
          h.state = 'idle';
          h.vx = 0;
          h.vy = 0;
        }
        break;
      }
    }

    h.y = clamp(h.y, BELT_TOP, BELT_BOTTOM);
    if (isBonus) {
      h.x = clamp(h.x, 18, GAME_W - 18);
    } else {
      const stage = STAGES[this.stageIndex];
      const minX = this.cameraX + 16;
      const maxX =
        this.cameraLockX !== null
          ? this.cameraLockX + GAME_W - 16
          : Math.min(this.cameraX + GAME_W - 16, stage.length - 16);
      h.x = clamp(h.x, minX, maxX);
      this._checkHeroChasmSafety(stage);
    }
  }

  _checkHeroChasmSafety(stage) {
    const h = this.hero;
    if (!stage.chasms || stage.chasms.length === 0) return;
    if (h.z > 2) return;
    for (const c of stage.chasms) {
      if (h.x > c.x1 + 10 && h.x < c.x2 - 10 && h.y >= BELT_BOTTOM - 3 && h.state === 'knockdown') {
        const segDmg = Math.max(10, Math.round(h.maxHp / (h.hpSegments || 4)));
        h.hp = Math.max(1, h.hp - segDmg);
        h.x = Math.max(this.cameraX + 24, c.x1 - 18);
        h.y = BELT_BOTTOM - 26;
        h.z = 26;
        h.vz = 2.0;
        h.vx = 0;
        h.state = 'jump';
        h.invulnTimer = 1.6;
        this.vfx.spawnFloatingText(h.x, h.y, 30, 'EDGE SAVE!', '#38bdf8');
        this._playSfx('hurt');
      }
    }
  }

  _updateHeroRingOrbit(dt) {
    const h = this.hero;
    h.ringOrbitTimer = Math.max(0, h.ringOrbitTimer - dt);
    for (const [uid, cd] of h.ringOrbitHitCooldowns.entries()) {
      if (cd - dt <= 0) h.ringOrbitHitCooldowns.delete(uid);
      else h.ringOrbitHitCooldowns.set(uid, cd - dt);
    }
    if (h.ringOrbitTimer <= 0) {
      h.ringOrbitHitCooldowns.clear();
      return;
    }
    for (const e of this.enemies) {
      if (e.dead || e.falling || h.ringOrbitHitCooldowns.has(e.uid)) continue;
      if (Math.abs(e.x - h.x) <= 46 && Math.abs(e.y - h.y) <= 24 && Math.abs(e.z - h.z) <= 38) {
        h.ringOrbitHitCooldowns.set(e.uid, 0.45);
        this._applyDamageToEnemy(e, 8, {
          hitStop: 0.015,
          heavy: false,
          knockdown: false,
          guardBreak: false,
          attackerX: h.x,
          vx: (e.x >= h.x ? 1 : -1) * 45,
          vz: e.z > 4 ? 2.8 : 0,
          color: '#facc15',
        });
        this._playSfx('ring_snap');
      }
    }
  }

  _updateHeroCharge(dt) {
    const h = this.hero;
    const canCharge =
      h.state === 'idle' || h.state === 'walk' || h.state === 'dash' || h.state === 'attack';

    if (this.held.attack && canCharge) {
      h.chargeTime += dt;
      if (h.chargeTime >= 0.14) {
        h.chargeRatio = clamp((h.chargeTime - 0.14) / 0.28, 0, 1);
        if (h.id === 'thing' && h.chargeRatio > 0.15) {
          h.holdingBoulder = true;
        }
        if (h.chargeRatio >= 1 && !h.chargeReadyPlayed) {
          h.chargeReadyPlayed = true;
          this._playSfx('charge_ready');
          this.vfx.spawnShockwave(h.x, h.y, h.palette?.vfx || '#facc15', 34);
        }
      }
      return false;
    }

    const wasReady = h.chargeRatio >= 1 && canCharge;
    h.chargeTime = 0;
    h.chargeRatio = 0;
    h.chargeReadyPlayed = false;
    h.holdingBoulder = false;

    if (wasReady) {
      this._executeHeroChargeMove();
      return true;
    }
    return false;
  }

  _executeHeroChargeMove() {
    const h = this.hero;
    const def = h.def;
    const chargeDmg = def.chargeMove?.damage || 26;
    h.state = 'attack';
    h.comboStep = 0;
    h.comboHitLanded = false;
    h.attackHitIds.clear();
    h.vx = 0;
    h.vy = 0;

    if (h.id === 'cap') {
      h.attackKind = 'ricochet';
      h.stateTimer = 0.34;
      h.attackActiveStart = 0;
      h.attackActiveEnd = 1;
      h.shieldOut = true;
      this._spawnProjectile({
        owner: 'hero',
        kind: 'boomerang_shield',
        x: h.x + h.facing * 20,
        y: h.y,
        z: 24,
        vx: h.facing * 340,
        damage: chargeDmg,
        radius: 17,
        yRange: 20,
        piercing: true,
        knockdown: true,
        guardBreak: true,
        phase: 'out',
        maxDist: 230,
        ricochetRemaining: 3,
        life: 2.4,
        color: '#38bdf8',
      });
      this._playSfx('shield_throw');
      this._setMoveCallout('SHIELD RICOCHET!', 1.5);
      this.vfx.spawnShockwave(h.x, h.y, '#38bdf8', 42);
    } else if (h.id === 'shangchi') {
      h.attackKind = 'ring_orbit';
      h.stateTimer = 0.28;
      h.attackActiveStart = 0;
      h.attackActiveEnd = 1;
      h.ringOrbitTimer = 4.0;
      h.ringOrbitHitCooldowns.clear();
      this.vfx.spawnShockwave(h.x, h.y, '#facc15', 56);
      this._playSfx('ring_snap');
      this._setMoveCallout('TEN RINGS ORBIT!', 1.6);
      this._spawnProjectile({
        owner: 'hero',
        kind: 'ring_bolt',
        x: h.x + h.facing * 20,
        y: h.y,
        z: 24,
        vx: h.facing * 340,
        damage: Math.round(chargeDmg * 0.65),
        radius: 14,
        yRange: 18,
        piercing: true,
        guardBreak: true,
        life: 0.7,
        color: '#facc15',
      });
    } else if (h.id === 'thing') {
      h.attackKind = 'boulder_toss';
      h.stateTimer = 0.36;
      h.attackActiveStart = 0;
      h.attackActiveEnd = 1;
      h.holdingBoulder = false;
      this._spawnProjectile({
        owner: 'hero',
        kind: 'boulder',
        x: h.x + h.facing * 22,
        y: h.y,
        z: 26,
        vx: h.facing * 255,
        vz: 2.2,
        bounceGravity: true,
        damage: chargeDmg,
        radius: 24,
        yRange: 24,
        piercing: true,
        knockdown: true,
        launchVz: 4.4,
        guardBreak: true,
        life: 1.5,
        color: '#f97316',
      });
      this.vfx.spawnRockDebris?.(h.x + h.facing * 18, h.y, 18, 6);
      this._triggerShake(5, 0.16);
      this._playSfx('boulder');
      this._setMoveCallout('BOULDER TOSS!', 1.5);
    } else if (h.id === 'cyclops') {
      h.attackKind = 'optic_spread';
      h.stateTimer = 0.36;
      h.attackActiveStart = 0;
      h.attackActiveEnd = 1;
      for (const vy of [-78, 0, 78]) {
        this._spawnProjectile({
          owner: 'hero',
          kind: 'optic_spread',
          x: h.x + h.facing * 22,
          y: h.y,
          z: 26,
          vx: h.facing * 350,
          vy,
          damage: chargeDmg,
          radius: 18,
          yRange: 20,
          piercing: true,
          knockdown: true,
          guardBreak: true,
          vaporizesEnemy: true,
          life: 0.72,
          color: '#ef4444',
        });
      }
      this._triggerShake(4, 0.15);
      this._playSfx('optic_beam');
      this._setMoveCallout('WIDE OPTIC SPREAD!', 1.5);
    }
  }

  _startHeroAttack(step) {
    const h = this.hero;
    const def = h.def;
    const maxCombo = def.comboCount || (h.id === 'shangchi' ? 5 : h.id === 'thing' ? 3 : 4);
    h.state = 'attack';
    h.comboStep = clamp(step, 0, maxCombo - 1);
    h.comboHitLanded = false;
    h.attackHitIds.clear();
    h.multiHitTicks = 0;

    const isFinisher = h.comboStep === maxCombo - 1;
    const vfxColor = def.palette?.vfx || '#facc15';
    const stepDmg = (def.comboDamage && def.comboDamage[h.comboStep]) || (isFinisher ? 22 : 11);

    let dur = isFinisher ? 0.34 : 0.21;
    h.vx = h.facing * (isFinisher ? 68 : 34);

    if (h.id === 'cap') {
      const kinds = ['jab', 'shield_uppercut', 'wing_spin', 'boomerang'];
      h.attackKind = kinds[h.comboStep] || 'jab';
      if (h.attackKind === 'shield_uppercut') {
        dur = 0.24;
        this._playSfx('shield_clang');
        this.vfx.spawnSlashArc(h.x + h.facing * 18, h.y, 28, h.facing, '#38bdf8', 28);
      } else if (h.attackKind === 'wing_spin') {
        dur = 0.28;
        h.vx = h.facing * 42;
        this._playSfx('slash');
        this.vfx.spawnSlashArc(h.x, h.y, 24, h.facing, '#f8fafc', 42);
        this.vfx.spawnShockwave(h.x, h.y, '#38bdf8', 46);
        this._setMoveCallout('EXO-7 WING SPIN!', 1.1);
      } else if (h.attackKind === 'boomerang') {
        dur = 0.34;
        h.vx = h.facing * 24;
        if (!h.shieldOut) {
          h.shieldOut = true;
          this._spawnProjectile({
            owner: 'hero',
            kind: 'boomerang_shield',
            x: h.x + h.facing * 20,
            y: h.y,
            z: 24,
            vx: h.facing * 330,
            damage: stepDmg,
            radius: 17,
            yRange: 20,
            piercing: true,
            knockdown: true,
            guardBreak: true,
            phase: 'out',
            maxDist: 210,
            ricochetRemaining: 0,
            life: 2.0,
            color: '#38bdf8',
          });
          this._playSfx('shield_throw');
          this._setMoveCallout('SHIELD BOOMERANG!', 1.45);
        } else {
          this._playSfx('heavy');
        }
        this.vfx.spawnSlashArc(h.x + h.facing * 20, h.y, 24, h.facing, '#38bdf8', 32);
      } else {
        dur = 0.19;
        this._playSfx('slash');
        this.vfx.spawnSlashArc(h.x + h.facing * 18, h.y, 24, h.facing, vfxColor, 24);
      }
    } else if (h.id === 'shangchi') {
      const kinds = ['snap_palm', 'ring_whip', 'triple_kick', 'rising_dragon', 'ring_wave'];
      h.attackKind = kinds[h.comboStep] || 'snap_palm';
      if (h.attackKind === 'snap_palm') {
        dur = 0.16;
        this._playSfx('slash');
        this.vfx.spawnSlashArc(h.x + h.facing * 16, h.y, 24, h.facing, '#facc15', 22);
      } else if (h.attackKind === 'ring_whip') {
        dur = 0.21;
        this._playSfx('ring_snap');
        this.vfx.spawnSlashArc(h.x + h.facing * 26, h.y, 24, h.facing, '#facc15', 38);
      } else if (h.attackKind === 'triple_kick') {
        dur = 0.30;
        h.vx = h.facing * 48;
        this._playSfx('slash');
        this.vfx.spawnSlashArc(h.x + h.facing * 18, h.y, 26, h.facing, '#fef08a', 28);
      } else if (h.attackKind === 'rising_dragon') {
        dur = 0.27;
        h.vx = h.facing * 36;
        this._playSfx('ring_snap');
        this.vfx.spawnShockwave(h.x + h.facing * 18, h.y, '#facc15', 38);
        this.vfx.spawnSlashArc(h.x + h.facing * 18, h.y, 32, h.facing, '#fef08a', 34);
        this._setMoveCallout('RISING DRAGON!', 1.25);
      } else {
        dur = 0.32;
        h.vx = h.facing * 30;
        this._spawnProjectile({
          owner: 'hero',
          kind: 'ring_wave',
          x: h.x + h.facing * 22,
          y: h.y,
          z: 24,
          vx: h.facing * 290,
          damage: stepDmg,
          radius: 18,
          yRange: 20,
          piercing: true,
          knockdown: true,
          guardBreak: true,
          life: 0.72,
          color: '#facc15',
        });
        this._playSfx('ring_snap');
        this.vfx.spawnSlashArc(h.x + h.facing * 20, h.y, 24, h.facing, '#facc15', 34);
        this._setMoveCallout('DRAGON RING WAVE!', 1.45);
      }
      if (h.ringOrbitTimer > 0 && h.attackKind !== 'ring_wave') {
        this._spawnProjectile({
          owner: 'hero',
          kind: 'ring_bolt',
          x: h.x + h.facing * 20,
          y: h.y,
          z: 24,
          vx: h.facing * 340,
          damage: 10,
          radius: 13,
          yRange: 17,
          piercing: false,
          guardBreak: false,
          life: 0.62,
          color: '#facc15',
        });
      }
    } else if (h.id === 'thing') {
      const kinds = ['haymaker', 'thunderclap', 'clobberin_slam'];
      h.attackKind = kinds[h.comboStep] || 'haymaker';
      if (h.attackKind === 'haymaker') {
        dur = 0.27;
        h.vx = h.facing * 42;
        this._playSfx('heavy');
        this.vfx.spawnSlashArc(h.x + h.facing * 20, h.y, 24, h.facing, '#fb923c', 30);
      } else if (h.attackKind === 'thunderclap') {
        dur = 0.32;
        h.vx = 0;
        this._playSfx('thunderclap');
        this._triggerShake(5, 0.16);
        this.vfx.spawnShockwave(h.x + h.facing * 12, h.y, '#fb923c', 68);
        this._setMoveCallout('THUNDERCLAP!', 1.35);
      } else {
        dur = 0.38;
        h.vx = h.facing * 30;
        this._playSfx('boulder');
        this._triggerShake(7, 0.22);
        this.vfx.spawnShockwave(h.x + h.facing * 24, h.y, '#f97316', 58);
        this.vfx.spawnRockDebris?.(h.x + h.facing * 22, h.y, 6, 8);
        this._setMoveCallout("CLOBBERIN' SLAM!", 1.5);
        for (let k = 0; k < 3; k++) {
          this.deferredHeroEffects.push({
            kind: 'rock_spike',
            x: clamp(h.x + h.facing * (48 + k * 46), this.cameraX + 18, this.cameraX + GAME_W - 18),
            y: h.y,
            damage: Math.round(stepDmg * 0.72),
            delay: k * 0.13,
          });
        }
      }
    } else if (h.id === 'cyclops') {
      const kinds = ['tactical_strike', 'optic_shot', 'optic_flash', 'optic_beam'];
      h.attackKind = kinds[h.comboStep] || 'tactical_strike';
      if (h.attackKind === 'tactical_strike') {
        dur = 0.19;
        this._playSfx('slash');
        this.vfx.spawnSlashArc(h.x + h.facing * 18, h.y, 24, h.facing, '#ef4444', 24);
      } else if (h.attackKind === 'optic_shot') {
        dur = 0.22;
        h.vx = -h.facing * 14;
        this._spawnProjectile({
          owner: 'hero',
          kind: 'optic_shot',
          x: h.x + h.facing * 20,
          y: h.y,
          z: 28,
          vx: h.facing * 390,
          damage: stepDmg,
          radius: 15,
          yRange: 17,
          piercing: false,
          knockdown: false,
          guardBreak: false,
          life: 0.72,
          color: '#ef4444',
        });
        this._playSfx('optic_beam');
        this._setMoveCallout('OPTIC SNAP-SHOT!', 1.15);
      } else if (h.attackKind === 'optic_flash') {
        dur = 0.25;
        h.vx = h.facing * 42;
        this._playSfx('laser');
        this.vfx.spawnSlashArc(h.x + h.facing * 24, h.y, 24, h.facing, '#ef4444', 36);
      } else {
        dur = 0.36;
        h.vx = -h.facing * 18;
        this._spawnProjectile({
          owner: 'hero',
          kind: 'optic_beam',
          x: h.x + h.facing * 26,
          y: h.y,
          z: 27,
          vx: h.facing * 420,
          damage: stepDmg,
          radius: 26,
          yRange: 21,
          piercing: true,
          knockdown: true,
          guardBreak: true,
          vaporizesEnemy: true,
          life: 0.65,
          color: '#ef4444',
        });
        this._triggerShake(5, 0.18);
        this._playSfx('optic_beam');
        this._setMoveCallout('OPTIC BEAM!', 1.45);
      }
    }

    h.stateTimer = dur;
    h.attackActiveStart = dur - 0.04;
    h.attackActiveEnd = 0.05;
  }

  _startHeroDashAttack() {
    const h = this.hero;
    const def = h.def;
    h.state = 'dashAttack';
    h.stateTimer = 0.34;
    h.attackActiveStart = 0.3;
    h.attackActiveEnd = 0.06;
    h.attackHitIds.clear();

    if (h.id === 'cap') {
      h.attackKind = 'shield_ram';
      h.vx = h.facing * Math.max(235, h.dashSpeed * 1.25);
      h.vz = 1.6;
      h.z = 1;
      this._setMoveCallout('SHIELD RAM!', 1.2);
      this._playSfx('shield_clang');
    } else if (h.id === 'shangchi') {
      h.attackKind = 'hurricane_slide';
      h.vx = h.facing * Math.max(260, h.dashSpeed * 1.25);
      h.vz = 0;
      h.z = 0;
      this._setMoveCallout('HURRICANE SLIDE!', 1.2);
      this._playSfx('ring_snap');
    } else if (h.id === 'thing') {
      h.attackKind = 'bull_rush';
      h.vx = h.facing * Math.max(215, h.dashSpeed * 1.25);
      h.vz = 0;
      h.z = 0;
      this.vfx.spawnRockDebris?.(h.x, h.y, 4, 4);
      this._setMoveCallout('BULL-RUSH!', 1.2);
      this._playSfx('boulder');
    } else {
      h.attackKind = 'optic_slide';
      h.vx = h.facing * Math.max(235, h.dashSpeed * 1.2);
      h.vz = 0;
      h.z = 0;
      this._setMoveCallout('TACTICAL SLIDE!', 1.2);
      this._playSfx('laser');
    }

    this.vfx.spawnSlashArc(h.x + h.facing * 22, h.y, 24, h.facing, def.palette?.vfx || '#38bdf8', 36);
    this.vfx.spawnDust(h.x, h.y, 6);
  }

  _startHeroJumpAttack() {
    const h = this.hero;
    const def = h.def;
    h.state = 'jumpAttack';
    h.attackKind = 'jump_attack';
    h.attackHitIds.clear();
    h.multiHitTicks = 0;
    this._playSfx('hit');

    if (h.id === 'cyclops') {
      this._spawnProjectile({
        owner: 'hero',
        kind: 'optic',
        x: h.x + h.facing * 18,
        y: h.y,
        z: h.z + 20,
        vx: h.facing * 290,
        vz: -3.6,
        damage: def.jumpDamage || 16,
        radius: 16,
        yRange: 18,
        piercing: true,
        knockdown: true,
        guardBreak: true,
        life: 0.5,
        color: '#ef4444',
      });
      this._playSfx('optic_beam');
    } else {
      this.vfx.spawnSlashArc(h.x + h.facing * 16, h.y, h.z + 18, h.facing, def.palette?.vfx || '#facc15', 28);
    }
  }

  _startHeroPlunge() {
    const h = this.hero;
    const def = h.def;
    h.state = 'plunge';
    h.attackHitIds.clear();
    h.vx = h.facing * Math.max(110, h.speed * 0.95);
    h.vy = 0;
    h.vz = Math.min(h.vz, -5.8);
    this.vfx.spawnSlashArc(h.x + h.facing * 10, h.y, h.z + 12, h.facing, def.palette?.vfx || '#facc15', 34);
    this._playSfx('plunge');
  }

  _startHeroSweep() {
    const h = this.hero;
    const def = h.def;
    h.state = 'sweep';
    h.stateTimer = 0.36;
    h.attackActiveStart = 0.31;
    h.attackActiveEnd = 0.1;
    h.attackHitIds.clear();
    h.vx = 0;
    h.vy = 0;
    h.invulnTimer = Math.max(h.invulnTimer, 0.22);
    this.vfx.spawnShockwave(h.x, h.y, def.palette?.vfx || '#facc15', 54);
    this.vfx.spawnSlashArc(h.x, h.y, 22, h.facing, def.palette?.vfx || '#facc15', 42);
    this._playSfx('heavy');
  }

  _findAutoGrabTarget() {
    const h = this.hero;
    for (const e of this.enemies) {
      if (e.dead || e.boss || e.isThief || e.falling || e.mountedOn) continue;
      if (e.state === 'knockdown' || e.state === 'thrown' || e.state === 'leap') continue;
      const dx = (e.x - h.x) * h.facing;
      const dy = Math.abs(e.y - h.y);
      if (dx >= 0 && dx <= 18 && dy <= 12 && e.z < 10) {
        return e;
      }
    }
    return null;
  }

  _startHeroGrab(target) {
    const h = this.hero;
    h.state = 'grab';
    h.stateTimer = 0.42;
    h.grabTarget = target;
    h.grabKneeCount = 0;
    h.vx = 0;
    h.vy = 0;
    target.state = 'grabbed';
    target.blocking = false;
    target.telegraphTimer = 0;
    this._playSfx('hit');
  }

  _executeHeroThrow() {
    const h = this.hero;
    const def = h.def;
    const target = h.grabTarget;
    h.grabTarget = null;
    h.grabCooldown = 1.6;
    h.state = 'throw';
    h.stateTimer = 0.26;
    h.invulnTimer = Math.max(h.invulnTimer, 0.25);

    if (target && !target.dead) {
      const dmg = def.throwDamage || 24;
      target.state = 'thrown';
      target.stateTimer = 0.9;
      target.vx = h.facing * 270;
      target.vz = 4.5;
      target.z = 8;
      target.throwHitIds = new Set();
      target.throwDamage = Math.round(dmg * 0.7);
      this._applyDamageToEnemy(target, dmg, {
        hitStop: 0.06,
        heavy: true,
        knockdown: false,
        keepState: true,
        guardBreak: true,
        vx: h.facing * 270,
        vz: 4.5,
        color: def.palette?.vfx || '#facc15',
      });
      this.vfx.spawnFloatingText(target.x, target.y, 34, 'THROW!', '#facc15');
      this._playSfx('throw');
      this._triggerShake(4, 0.14);
    }
  }

  _startHeroMagic() {
    const h = this.hero;
    const tier = h.orbs;
    h.orbs = 0;
    h.state = 'magic';
    h.stateTimer = 1.15;
    h.vx = 0;
    h.vy = 0;
    h.invulnTimer = 2.0;
    this.stats.magicUsed += 1;

    this.vfx.triggerMagicCinema(h.id, tier, h.x, h.y);
    this._playSfx('magic');
    this._triggerFlash(h.palette?.vfx || '#38bdf8', 0.35, 0.75);
    this._triggerShake(6 + tier, 0.45);
    this._showBanner(`${h.def.magicName || 'ULTIMATE'} LV.${tier}!`, 2.0);

    this.pendingMagicImpact = {
      timer: 0.42,
      tier,
      heroId: h.id,
      color: h.palette?.vfx || '#38bdf8',
    };
  }

  _executeMagicImpact(info) {
    const { tier, color } = info;
    const h = this.hero;
    this.vfx.spawnShockwave(h.x, h.y, color, 220);
    this._triggerShake(8, 0.35);
    this._playSfx('explosion');

    this.projectiles = this.projectiles.filter((p) => p.owner === 'hero');

    for (const prop of this.props) {
      if (!prop.broken && prop.x >= this.cameraX - 20 && prop.x <= this.cameraX + GAME_W + 20) {
        this._damageProp(prop, 999);
      }
    }

    const normalDmg = 32 + tier * 20;
    const bossDmg = 24 + tier * 13;
    for (const e of this.enemies) {
      if (e.dead || e.falling) continue;
      if (e.x < this.cameraX - 40 || e.x > this.cameraX + GAME_W + 40) continue;
      const dir = e.x >= h.x ? 1 : -1;
      const dmg = e.boss ? bossDmg : normalDmg;
      this.vfx.spawnExplosion(e.x, e.y, e.z + 18, color);
      this._applyDamageToEnemy(e, dmg, {
        hitStop: 0.04,
        heavy: true,
        knockdown: !e.boss,
        guardBreak: true,
        vx: dir * (e.boss ? 90 : 190),
        vz: e.boss ? 0 : 4.2,
        color,
      });
    }
  }

  // ==================== HERO HITBOXES ====================

  _performHeroComboHit() {
    const h = this.hero;
    const def = h.def;
    const maxCombo = def.comboCount || (h.id === 'shangchi' ? 5 : h.id === 'thing' ? 3 : 4);
    const isFinisher = h.comboStep === maxCombo - 1;
    let reach = (def.reach || 38) + (isFinisher ? 12 : 4);
    let dmg = (def.comboDamage && def.comboDamage[h.comboStep]) || (isFinisher ? 20 : 10);
    let hitX = h.x + h.facing * (reach * 0.55);
    let halfW = reach * 0.62;
    let yRange = 19;
    let heavy = isFinisher || h.id === 'thing';
    let knockdown = isFinisher;
    let guardBreak = isFinisher;
    let radialPush = false;
    let vx = h.facing * (isFinisher ? 210 : 55);
    let vz = isFinisher ? 3.8 : 0;
    let hitStop = isFinisher ? 0.075 : 0.03;

    if (h.attackKind === 'wing_spin') {
      hitX = h.x;
      halfW = 46;
      yRange = 24;
      radialPush = true;
      vx = 135;
      guardBreak = true;
      hitStop = 0.045;
    } else if (h.attackKind === 'shield_uppercut') {
      vz = 2.6;
      vx = h.facing * 45;
    } else if (h.attackKind === 'ring_whip') {
      reach += 22;
      hitX = h.x + h.facing * (reach * 0.58);
      halfW = reach * 0.64;
    } else if (h.attackKind === 'triple_kick') {
      dmg = Math.max(5, Math.round(dmg * 0.45));
      hitStop = 0.02;
      vx = h.facing * 38;
    } else if (h.attackKind === 'rising_dragon') {
      heavy = true;
      knockdown = true;
      guardBreak = true;
      vx = h.facing * 75;
      vz = 5.6;
      hitStop = 0.055;
    } else if (h.attackKind === 'haymaker') {
      hitStop = 0.055;
      heavy = true;
    } else if (h.attackKind === 'thunderclap') {
      hitX = h.x + h.facing * 10;
      halfW = 68;
      yRange = 30;
      heavy = true;
      knockdown = false;
      guardBreak = true;
      radialPush = true;
      vx = 55;
      hitStop = 0.065;
    } else if (h.attackKind === 'clobberin_slam') {
      hitX = h.x + h.facing * 24;
      halfW = 46;
      yRange = 25;
      heavy = true;
      knockdown = true;
      guardBreak = true;
      vz = 4.8;
      hitStop = 0.085;
    } else if (h.attackKind === 'optic_flash') {
      reach += 16;
      hitX = h.x + h.facing * (reach * 0.56);
      halfW = reach * 0.62;
      vx = h.facing * 95;
    }

    const hitAny = this._checkHeroMeleeBox({
      x: hitX,
      y: h.y,
      halfW,
      yRange,
      zMin: -4,
      zMax: 68,
      damage: dmg,
      heavy,
      knockdown,
      guardBreak,
      radialPush,
      vx,
      vz,
      hitStop,
      color: def.palette?.vfx || '#facc15',
    });

    if (hitAny) {
      h.comboHitLanded = true;
    }
  }

  _performHeroDashHit() {
    const h = this.hero;
    const def = h.def;
    const isLauncher = h.attackKind === 'hurricane_slide' || h.attackKind === 'optic_slide';
    this._checkHeroMeleeBox({
      x: h.x + h.facing * 20,
      y: h.y,
      halfW: 30,
      yRange: 21,
      zMin: -4,
      zMax: 48,
      damage: def.dashDamage || 20,
      heavy: true,
      knockdown: true,
      guardBreak: true,
      vx: h.facing * (isLauncher ? 130 : 235),
      vz: isLauncher ? 5.0 : 4.1,
      hitStop: 0.07,
      color: def.palette?.vfx || '#38bdf8',
    });
  }

  _performHeroAerialHit(isPlunge) {
    const h = this.hero;
    const def = h.def;
    if (!isPlunge && h.id === 'shangchi' && h.multiHitTicks === 0 && h.vz < 0) {
      h.multiHitTicks = 1;
      h.attackHitIds.clear();
    }
    const hitAny = this._checkHeroMeleeBox({
      x: h.x + h.facing * 14,
      y: h.y,
      halfW: isPlunge ? 26 : 24,
      yRange: 20,
      zMin: Math.max(-6, h.z - 18),
      zMax: h.z + 32,
      damage: isPlunge ? def.plungeDamage || 26 : def.jumpDamage || 15,
      heavy: true,
      knockdown: true,
      guardBreak: true,
      hitDowned: isPlunge,
      vx: h.facing * (isPlunge ? 160 : 150),
      vz: isPlunge ? 3.2 : 3.0,
      hitStop: isPlunge ? 0.08 : 0.055,
      color: def.palette?.vfx || '#facc15',
    });
    if (hitAny && !isPlunge && h.id === 'cap' && h.vz < 2.0) {
      h.vz = 4.6;
      this.vfx.spawnShockwave(h.x, h.y, '#38bdf8', 28);
    }
  }

  _performHeroPlungeLanding() {
    const h = this.hero;
    const def = h.def;
    h.attackHitIds.clear();
    this._checkHeroMeleeBox({
      x: h.x,
      y: h.y,
      halfW: 44,
      yRange: 24,
      zMin: -6,
      zMax: 36,
      damage: Math.round((def.plungeDamage || 26) * 0.85),
      heavy: true,
      knockdown: true,
      guardBreak: true,
      hitDowned: true,
      vx: h.facing * 175,
      vz: 3.6,
      hitStop: 0.075,
      color: def.palette?.vfx || '#facc15',
    });
  }

  _performHeroSweepHit() {
    const h = this.hero;
    const def = h.def;
    this._checkHeroMeleeBox({
      x: h.x,
      y: h.y,
      halfW: 48,
      yRange: 25,
      zMin: -4,
      zMax: 46,
      damage: def.sweepDamage || 16,
      heavy: true,
      knockdown: true,
      guardBreak: true,
      radialPush: true,
      vx: 200,
      vz: 3.4,
      hitStop: 0.06,
      color: def.palette?.vfx || '#facc15',
    });
  }

  _checkHeroMeleeBox(box) {
    const h = this.hero;
    let hitAny = false;

    for (const e of this.enemies) {
      if (e.dead || e.falling) continue;
      if (h.attackHitIds.has(e.uid)) continue;
      if (e.state === 'knockdown' && e.z === 0 && !box.hitDowned) continue;

      const dx = Math.abs(e.x - box.x);
      const dy = Math.abs(e.y - box.y);
      const inZ = e.z <= box.zMax && e.z + 38 >= box.zMin;
      if (dx <= box.halfW + (e.width || 24) * 0.45 && dy <= box.yRange && inZ) {
        h.attackHitIds.add(e.uid);
        const pushDir = box.radialPush ? (e.x >= h.x ? 1 : -1) : h.facing;
        const vx = box.radialPush ? pushDir * Math.abs(box.vx) : box.vx;
        this._applyDamageToEnemy(e, box.damage, {
          hitStop: box.hitStop,
          heavy: box.heavy,
          knockdown: box.knockdown,
          guardBreak: box.guardBreak,
          attackerX: h.x,
          vx,
          vz: box.vz,
          color: box.color,
        });
        hitAny = true;
      }
    }

    for (const prop of this.props) {
      if (prop.broken || h.attackHitIds.has(prop.uid)) continue;
      const dx = Math.abs(prop.x - box.x);
      const dy = Math.abs(prop.y - box.y);
      if (dx <= box.halfW + 16 && dy <= box.yRange + 4) {
        h.attackHitIds.add(prop.uid);
        this._damageProp(prop, box.damage);
        hitAny = true;
      }
    }

    return hitAny;
  }

  // ==================== MOUNTS (BIZARRIANS) ====================

  _findNearbyEmptyMount() {
    const h = this.hero;
    let best = null;
    let bestD = 38;
    for (const m of this.mounts) {
      if (m.hp <= 0 || m.riderRef) continue;
      const d = Math.hypot(m.x - h.x, (m.y - h.y) * 1.4);
      if (d < bestD) {
        bestD = d;
        best = m;
      }
    }
    return best;
  }

  _mountVehicle(mount) {
    const h = this.hero;
    h.mount = mount;
    h.state = 'ride';
    h.x = mount.x;
    h.y = mount.y;
    h.z = 0;
    h.vx = 0;
    h.vy = 0;
    h.vz = 0;
    h.facing = mount.facing;
    h.invulnTimer = Math.max(h.invulnTimer, 0.35);
    mount.riderRef = h;
    mount.state = 'idle';
    this.stats.mountsUsed += 1;
    this._playSfx('mount');
    this.vfx.spawnFloatingText(mount.x, mount.y, 38, `${mount.name.toUpperCase()}!`, '#38bdf8');
  }

  _dismountHero(fromHit = false) {
    const h = this.hero;
    const mount = h.mount;
    if (!mount) return;
    h.mount = null;
    mount.riderRef = null;
    h.state = 'jump';
    h.z = 12;
    h.vz = 4.6;
    h.vx = -h.facing * (fromHit ? 95 : 40);
    h.invulnTimer = Math.max(h.invulnTimer, fromHit ? 1.1 : 0.45);
    this._playSfx('jump');
    if (mount.hp <= 0) {
      this.vfx.spawnExplosion(mount.x, mount.y, 16, '#fb923c');
      this._playSfx('explosion');
      this.mounts = this.mounts.filter((m) => m !== mount);
    }
  }

  _updateHeroMounted(dt) {
    const h = this.hero;
    const m = h.mount;
    if (!m || m.hp <= 0) {
      this._dismountHero(true);
      return;
    }

    m.animTimer += dt;
    if (m.cooldown > 0) m.cooldown = Math.max(0, m.cooldown - dt);
    if (m.flashTimer > 0) m.flashTimer = Math.max(0, m.flashTimer - dt);

    const moveX = (this.held.right ? 1 : 0) - (this.held.left ? 1 : 0);
    const moveY = (this.held.down ? 1 : 0) - (this.held.up ? 1 : 0);

    if (this.justPressed.sweep || (this.justPressed.jump && this.held.down)) {
      this._dismountHero(false);
      return;
    }

    if (m.state === 'attack') {
      m.stateTimer -= dt;
      if (m.attackType === 'charge') {
        m.x += m.vx * dt;
        if (Math.random() < 0.5) this.vfx.spawnDust(m.x - m.facing * 18, m.y, 2);
        this._checkHeroMeleeBox({
          x: m.x + m.facing * 24,
          y: m.y,
          halfW: 32,
          yRange: 24,
          zMin: -4,
          zMax: 44,
          damage: m.damage,
          heavy: true,
          knockdown: true,
          guardBreak: true,
          vx: m.facing * 250,
          vz: 4.4,
          hitStop: 0.06,
          color: '#facc15',
        });
      }
      if (m.stateTimer <= 0) {
        m.state = 'idle';
        m.vx = 0;
      }
    } else {
      if (this.justPressed.attack && m.cooldown <= 0) {
        m.cooldown = m.cooldownMax;
        m.state = 'attack';
        h.attackHitIds.clear();
        if (m.attackType === 'charge') {
          m.stateTimer = 0.38;
          m.vx = m.facing * (m.speed * 2.0);
          this._playSfx('heavy');
          this._triggerShake(4, 0.14);
        } else if (m.attackType === 'projectile') {
          m.stateTimer = 0.18;
          this._spawnProjectile({
            owner: 'hero',
            kind: 'plasma',
            x: m.x + m.facing * 26,
            y: m.y,
            z: 22,
            vx: m.facing * 330,
            damage: m.damage,
            radius: 14,
            yRange: 18,
            knockdown: false,
            guardBreak: true,
            life: 0.9,
            color: '#38bdf8',
          });
          this._playSfx('laser');
        } else {
          m.stateTimer = 0.3;
          this._spawnProjectile({
            owner: 'hero',
            kind: 'flame',
            x: m.x + m.facing * 28,
            y: m.y,
            z: 20,
            vx: m.facing * 180,
            damage: m.damage,
            radius: 26,
            yRange: 22,
            piercing: true,
            knockdown: true,
            guardBreak: true,
            life: 0.34,
            color: '#22c55e',
          });
          this._playSfx('flame');
        }
      } else if (moveX !== 0 || moveY !== 0) {
        m.state = 'walk';
        if (moveX !== 0) m.facing = moveX;
        m.x += moveX * m.speed * dt;
        m.y += moveY * m.speed * 0.65 * dt;
      } else {
        m.state = 'idle';
      }
    }

    const stage = STAGES[this.stageIndex];
    const minX = this.cameraX + 20;
    const maxX =
      this.cameraLockX !== null
        ? this.cameraLockX + GAME_W - 20
        : Math.min(this.cameraX + GAME_W - 20, stage.length - 20);
    m.x = clamp(m.x, minX, maxX);
    m.y = clamp(m.y, BELT_TOP + 4, BELT_BOTTOM - 4);

    h.x = m.x;
    h.y = m.y;
    h.z = 0;
    h.facing = m.facing;
    h.state = 'ride';
  }

  _updateMounts(dt) {
    for (const m of this.mounts) {
      if (m.riderRef === this.hero) continue;
      m.animTimer += dt;
      if (m.flashTimer > 0) m.flashTimer = Math.max(0, m.flashTimer - dt);
      if (m.riderRef && !m.riderRef.dead) {
        m.x = m.riderRef.x;
        m.y = m.riderRef.y;
        m.facing = m.riderRef.facing;
        m.state = m.riderRef.state === 'walk' ? 'walk' : 'idle';
      } else {
        m.riderRef = null;
        m.state = 'idle';
      }
    }
  }

  // ==================== DAMAGE & COMBAT RESOLUTION ====================

  _applyDamageToEnemy(enemy, rawDamage, opts = {}) {
    if (enemy.dead || enemy.falling) return false;

    const dmg = Math.max(1, Math.round(rawDamage));

    // Phalanx frontal shield block check
    if (enemy.blocking && !opts.guardBreak) {
      const attackerOnFront =
        opts.attackerX !== undefined ? (opts.attackerX - enemy.x) * enemy.facing > -6 : true;
      if (attackerOnFront) {
        this.vfx.spawnBlockClang(enemy.x + enemy.facing * 14, enemy.y, enemy.z + 22);
        this._playSfx('block');
        enemy.x += -enemy.facing * 6;
        this.vfx.spawnFloatingText(enemy.x, enemy.y, 38, 'BLOCK!', '#94a3b8');
        return false;
      }
    }

    // Knock enemy rider off their mount immediately!
    if (enemy.mountedOn) {
      const m = enemy.mountedOn;
      m.riderRef = null;
      enemy.mountedOn = null;
      opts.knockdown = true;
      opts.vz = 4.2;
      opts.vx = opts.vx || -enemy.facing * 160;
      this.vfx.spawnFloatingText(m.x, m.y, 40, 'DISMOUNT!', '#38bdf8');
    }

    // Doctor Doom Phase 1 Personal Force Field counter when mashed 4+ times rapidly
    if (enemy.id === 'doctor_doom' && enemy.phase === 1 && !opts.guardBreak && enemy.vulnerableTimer <= 0) {
      enemy.bossHitChain += 1;
      enemy.bossHitChainTimer = 1.6;
      if (enemy.bossHitChain >= 4) {
        enemy.bossHitChain = 0;
        this.vfx.spawnShockwave(enemy.x, enemy.y, '#22c55e', 65);
        this._playSfx('block');
        this.vfx.spawnFloatingText(enemy.x, enemy.y, 44, 'FORCE FIELD!', '#22c55e');
        const pushDir = this.hero.x >= enemy.x ? 1 : -1;
        this.hero.vx = pushDir * 190;
        this.hero.state = 'hurt';
        this.hero.stateTimer = 0.25;
        return false;
      }
    }

    enemy.hp = Math.max(0, enemy.hp - dmg);
    enemy.flashTimer = 0.14;
    this.activeTarget = enemy;
    this.activeTargetTimer = 3.5;

    this.comboCount += 1;
    this.comboTimer = 2.4;
    if (this.comboCount > this.stats.maxCombo) {
      this.stats.maxCombo = this.comboCount;
    }

    this.vfx.spawnHitSpark(enemy.x, enemy.y, enemy.z + 22, opts.color || '#facc15', Boolean(opts.heavy));
    if (opts.hitStop) {
      this.hitStopTimer = Math.max(this.hitStopTimer, opts.hitStop);
    }
    if (opts.heavy) {
      this._triggerShake(4, 0.14);
      this._playSfx('heavy');
    } else {
      this._playSfx('hit');
    }
    if (dmg >= 18) {
      this.vfx.spawnFloatingText(enemy.x, enemy.y, enemy.z + 36, `${dmg}`, opts.color || '#facc15');
    }

    if (enemy.isThief) {
      this._handleThiefHit(enemy, opts);
      return true;
    }

    if (enemy.boss) {
      this._checkBossPhaseTransitions(enemy);
    }

    if (enemy.hp <= 0) {
      this._handleEnemyKO(enemy, opts);
      return true;
    }

    if (!opts.keepState) {
      const hasSuperArmor =
        (enemy.armor || enemy.boss) && !opts.heavy && !opts.knockdown && enemy.vulnerableTimer <= 0;
      if (!hasSuperArmor) {
        if (opts.knockdown && !enemy.boss) {
          enemy.state = 'knockdown';
          enemy.stateTimer = 0.72;
          enemy.blocking = false;
          enemy.telegraphTimer = 0;
          enemy.vx = opts.vx || -enemy.facing * 170;
          enemy.vz = opts.vz || 3.6;
          enemy.z = Math.max(enemy.z, 2);
        } else if (!enemy.boss || enemy.vulnerableTimer > 0) {
          enemy.state = 'hurt';
          enemy.stateTimer = enemy.boss ? 0.16 : 0.28;
          enemy.blocking = false;
          enemy.telegraphTimer = 0;
          enemy.vx = (opts.vx || 0) * (enemy.boss ? 0.35 : 0.8);
        }
      }
    }

    return true;
  }

  _handleThiefHit(thief, opts) {
    if (thief.dropsGiven < thief.maxDrops) {
      thief.dropsGiven += 1;
      const dropId =
        thief.dropType ||
        (thief.id === 'thief_magic'
          ? 'magic_orb'
          : thief.dropsGiven % 2 === 0
            ? 'food_medium'
            : 'food_small');
      this._spawnPickup(dropId, thief.x, thief.y, 14);
      this._addScore(150);
      this._playSfx('thief');
    }
    thief.state = 'knockdown';
    thief.stateTimer = 0.45;
    thief.vx = opts.vx || (thief.x >= this.hero.x ? 160 : -160);
    thief.vz = 3.6;
    thief.z = Math.max(thief.z, 2);
    if (thief.dropsGiven >= thief.maxDrops) {
      thief.hp = 1;
      thief.fleeing = true;
    } else {
      thief.hp = Math.max(10, thief.hp);
    }
  }

  _handleEnemyKO(enemy, opts) {
    this.stats.kos += 1;
    this._addScore(enemy.score || 200);
    this._playSfx('ko');

    if (enemy.boss) {
      enemy.hp = 0;
      enemy.state = 'knockdown';
      enemy.vx = (opts.vx || -enemy.facing * 140) * 0.6;
      enemy.vz = 4.2;
      enemy.dead = true;
      this.bossDeathTimer = 2.0;
      this._triggerFlash('#ffffff', 0.4, 0.85);
      this._triggerShake(9, 0.6);
      this.vfx.spawnExplosion(enemy.x, enemy.y, 24, '#facc15');
      this.projectiles = [];
      this.floorEffects = [];
      for (const other of this.enemies) {
        if (other !== enemy && !other.dead) {
          other.dead = true;
          this.vfx.spawnExplosion(other.x, other.y, 18, '#22c55e');
        }
      }
      if (enemy.id === 'doctor_doom') {
        this._showBanner('THE WORLD HEART SHATTERS! DOOM IS DEFEATED!', 2.8);
      } else {
        this._showBanner(`${enemy.name} DESTROYED!`, 2.2);
      }
      return;
    }

    enemy.dead = true;
    this.vfx.spawnExplosion(enemy.x, enemy.y, enemy.z + 18, enemy.palette?.accent || '#22c55e');
    if (enemy.id === 'sentinel') {
      this._spawnPickup('food_medium', enemy.x, enemy.y, 10);
    } else if (enemy.id === 'acolyte' && Math.random() < 0.5) {
      this._spawnPickup('magic_orb', enemy.x, enemy.y, 10);
    } else if (Math.random() < 0.18) {
      this._spawnPickup(Math.random() < 0.45 ? 'score_gem' : 'food_small', enemy.x, enemy.y, 10);
    }
  }

  _damageHero(amount, opts = {}) {
    const h = this.hero;
    if (h.invulnTimer > 0 || h.state === 'magic' || this.vfx.isMagicCinemaActive()) return;
    if (this.screen !== STATES.PLAYING) return;

    if (h.mount) {
      h.mount.hp -= 1;
      h.mount.flashTimer = 0.2;
      h.invulnTimer = 0.7;
      this._playSfx('heavy');
      this._triggerShake(4, 0.14);
      this.vfx.spawnHitSpark(h.x, h.y, 22, '#fb923c', true);
      if (h.mount.hp <= 0) {
        this._dismountHero(true);
      }
      return;
    }

    const hasHeroArmor =
      (h.id === 'thing' && (h.state === 'dashAttack' || h.state === 'attack')) ||
      (h.id === 'cap' && h.state === 'dashAttack');
    if (hasHeroArmor && !opts.knockdown) {
      const reduced = Math.max(1, Math.ceil(amount * 0.5));
      h.hp = Math.max(1, h.hp - reduced);
      h.flashTimer = 0.14;
      h.invulnTimer = 0.35;
      this._playSfx('block');
      this.vfx.spawnHitSpark(h.x, h.y, h.z + 22, '#fb923c', false);
      return;
    }

    h.hp = Math.max(0, h.hp - Math.round(amount));
    h.flashTimer = 0.18;
    h.grabTarget = null;
    h.chargeTime = 0;
    h.chargeRatio = 0;
    h.chargeReadyPlayed = false;
    h.holdingBoulder = false;
    this.comboCount = 0;
    this._triggerShake(5, 0.18);
    this._playSfx('hurt');
    this.vfx.spawnHitSpark(h.x, h.y, h.z + 22, '#ef4444', true);

    const pushDir = opts.fromX !== undefined ? (h.x >= opts.fromX ? 1 : -1) : -h.facing;

    if (h.hp <= 0) {
      h.lives -= 1;
      if (h.lives > 0) {
        h.hp = h.maxHp;
        h.state = 'knockdown';
        h.stateTimer = 0.75;
        h.vx = pushDir * 150;
        h.vz = 4.2;
        h.z = 2;
        h.invulnTimer = 2.2;
        this._showBanner(`HERO DOWN! ${h.lives} ${h.lives === 1 ? 'LIFE' : 'LIVES'} LEFT`, 1.8);
      } else {
        h.state = 'knockdown';
        h.vx = pushDir * 160;
        h.vz = 4.4;
        h.z = 2;
        this.startContinue();
      }
      return;
    }

    if (opts.knockdown) {
      h.state = 'knockdown';
      h.stateTimer = 0.65;
      h.vx = pushDir * 175;
      h.vz = 3.8;
      h.z = Math.max(h.z, 2);
      h.invulnTimer = 0.65;
    } else {
      h.state = 'hurt';
      h.stateTimer = 0.24;
      h.vx = pushDir * 90;
      h.invulnTimer = 0.55;
    }
  }

  // ==================== ENEMY & BOSS AI ====================

  _updateEnemies(dt, isBonus) {
    const f = dt * 60;
    const stage = STAGES[this.stageIndex];
    const h = this.hero;

    let activeAttackers = 0;
    for (const e of this.enemies) {
      if (!e.dead && !e.boss && (e.state === 'attack' || e.telegraphTimer > 0)) {
        activeAttackers += 1;
      }
    }

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.dead) {
        if (!e.boss) {
          this.enemies.splice(i, 1);
        }
        continue;
      }

      e.animTimer += dt;
      if (e.flashTimer > 0) e.flashTimer = Math.max(0, e.flashTimer - dt);
      if (e.attackCooldown > 0) e.attackCooldown = Math.max(0, e.attackCooldown - dt);
      if (e.vulnerableTimer > 0) e.vulnerableTimer = Math.max(0, e.vulnerableTimer - dt);
      if (e.bossHitChainTimer > 0) {
        e.bossHitChainTimer -= dt;
        if (e.bossHitChainTimer <= 0) e.bossHitChain = 0;
      }

      if (e.falling) {
        e.vz -= GRAVITY * 1.15 * f;
        e.z += e.vz * f;
        e.x += e.vx * dt;
        if (e.z < -70) {
          this.stats.kos += 1;
          this._addScore((e.score || 200) + 300);
          e.dead = true;
          this.enemies.splice(i, 1);
        }
        continue;
      }

      if (e.state === 'leap') {
        e.x += e.vx * dt;
        e.vz -= GRAVITY * f;
        e.z += e.vz * f;
        if (e.z <= 0) {
          e.z = 0;
          e.vz = 0;
          e.vx = 0;
          e.state = 'idle';
          this.vfx.spawnDust(e.x, e.y, 3);
        }
        e.y = clamp(e.y, BELT_TOP + 4, BELT_BOTTOM - 4);
        continue;
      }

      if (e.state === 'grabbed') {
        if (h.state !== 'grab' || h.grabTarget !== e) {
          e.state = 'idle';
        }
        continue;
      }

      if (e.state === 'thrown') {
        e.stateTimer -= dt;
        e.x += e.vx * dt;
        e.vz -= GRAVITY * f;
        e.z += e.vz * f;

        if (!isBonus && this.cameraLockX !== null && e.enteredArena) {
          const minX = this.cameraX + 12;
          const maxX = this.cameraX + GAME_W - 12;
          if (e.x < minX) {
            e.x = minX;
            e.vx = Math.abs(e.vx) * 0.35;
          } else if (e.x > maxX) {
            e.x = maxX;
            e.vx = -Math.abs(e.vx) * 0.35;
          }
        }

        for (const other of this.enemies) {
          if (other === e || other.dead || other.falling || e.throwHitIds?.has(other.uid)) continue;
          if (Math.abs(other.x - e.x) < 26 && Math.abs(other.y - e.y) < 18) {
            e.throwHitIds?.add(other.uid);
            this._applyDamageToEnemy(other, e.throwDamage || 16, {
              hitStop: 0.045,
              heavy: true,
              knockdown: !other.boss,
              guardBreak: true,
              vx: Math.sign(e.vx || 1) * 185,
              vz: 3.4,
              color: '#facc15',
            });
          }
        }

        if (!isBonus && this._checkEnemyChasmFall(e, stage)) continue;

        if (e.z <= 0) {
          e.z = 0;
          if (Math.abs(e.vz) > 2.2) {
            e.vz = -e.vz * 0.35;
            e.vx *= 0.65;
            this.vfx.spawnDust(e.x, e.y, 4);
            this._playSfx('hit');
          } else {
            e.vz = 0;
            e.state = 'knockdown';
            e.stateTimer = 0.4;
          }
        }
        continue;
      }

      if (e.state === 'knockdown') {
        e.stateTimer -= dt;
        e.x += e.vx * dt;
        e.vx *= Math.pow(0.92, f);
        if (!isBonus && this.cameraLockX !== null && e.enteredArena) {
          e.x = clamp(e.x, this.cameraX + 12, this.cameraX + GAME_W - 12);
        }
        if (e.z > 0 || e.vz > 0) {
          e.vz -= GRAVITY * f;
          e.z += e.vz * f;
          if (e.z <= 0) {
            e.z = 0;
            if (Math.abs(e.vz) > 2.0) {
              e.vz = -e.vz * 0.32;
              this.vfx.spawnDust(e.x, e.y, 3);
            } else {
              e.vz = 0;
              e.vx *= 0.4;
            }
          }
        }

        if (!isBonus && this._checkEnemyChasmFall(e, stage)) continue;

        if (e.stateTimer <= 0 && e.z === 0) {
          e.state = e.isThief ? 'walk' : 'idle';
          e.vx = 0;
        }
        continue;
      }

      if (e.state === 'hurt') {
        e.stateTimer -= dt;
        e.x += e.vx * dt;
        e.vx *= Math.pow(0.84, f);
        if (!isBonus && this.cameraLockX !== null && e.enteredArena) {
          e.x = clamp(e.x, this.cameraX + 12, this.cameraX + GAME_W - 12);
        }
        if (!isBonus && Math.abs(e.vx) > 75 && this._checkEnemyChasmFall(e, stage)) continue;
        if (e.stateTimer <= 0) {
          e.state = 'idle';
          e.vx = 0;
        }
        continue;
      }

      if (e.isThief) {
        this._updateThiefAI(e, dt, isBonus);
        if (e.dead) this.enemies.splice(i, 1);
        continue;
      }

      if (e.boss) {
        this._updateBossAI(e, dt);
        continue;
      }

      activeAttackers = this._updateRegularEnemyAI(e, dt, activeAttackers, stage);

      // Guarantee every active combat enemy stays reachable inside camera & belt bounds
      if (!isBonus && !e.isThief && !e.falling && !e.dead) {
        const minX = this.cameraX + 12;
        const maxX = this.cameraX + GAME_W - 12;
        if (e.x >= minX && e.x <= maxX) {
          e.enteredArena = true;
          e.offscreenTimer = 0;
        } else if (e.enteredArena && this.cameraLockX !== null) {
          e.x = clamp(e.x, minX, maxX);
        } else if (this.cameraLockX !== null) {
          e.offscreenTimer += dt;
          if (e.offscreenTimer > 2.2) {
            // Failsafe: pull any delayed/obstructed wave enemy cleanly onto visible arena edge
            const targetEdge = e.x < minX ? this.cameraX + 24 : this.cameraX + GAME_W - 24;
            e.x = this._safeGroundX(targetEdge, stage);
            e.y = clamp(e.y, BELT_TOP + 8, BELT_BOTTOM - 8);
            e.enteredArena = true;
            e.offscreenTimer = 0;
          }
        }
        e.y = clamp(e.y, BELT_TOP + 4, BELT_BOTTOM - 4);
      }
    }
  }

  _checkEnemyChasmFall(enemy, stage) {
    if (!stage || !stage.chasms || enemy.boss || enemy.isThief || enemy.hover) return false;
    for (const c of stage.chasms) {
      if (enemy.x >= c.x1 + 6 && enemy.x <= c.x2 - 6 && enemy.z <= 12) {
        enemy.falling = true;
        enemy.vz = -1.5;
        enemy.vx *= 0.35;
        this.vfx.spawnFloatingText(enemy.x, enemy.y, 26, 'RING OUT!', '#facc15');
        this._playSfx('ko');
        return true;
      }
    }
    return false;
  }

  _updateThiefAI(thief, dt, isBonus) {
    const spd = thief.fleeing ? thief.speed * 1.55 : thief.speed;
    thief.x += thief.thiefDir * spd * dt;
    thief.y = clamp(
      thief.y + Math.sin(this.time * 6 + thief.uid * 10) * 28 * dt,
      BELT_TOP + 10,
      BELT_BOTTOM - 8
    );
    thief.facing = thief.thiefDir;
    thief.state = 'walk';
    const leftEdge = isBonus ? -40 : this.cameraX - 50;
    const rightEdge = isBonus ? GAME_W + 40 : this.cameraX + GAME_W + 50;
    if ((thief.thiefDir > 0 && thief.x > rightEdge) || (thief.thiefDir < 0 && thief.x < leftEdge)) {
      thief.dead = true;
    }
  }

  _updateRegularEnemyAI(e, dt, activeAttackers, stage) {
    const h = this.hero;
    const dx = h.x - e.x;
    const dy = h.y - e.y;
    const absDx = Math.abs(dx);
    const absDy = Math.abs(dy);

    if (e.hover) {
      e.z = 22 + Math.sin(this.time * 4 + e.uid * 10) * 5;
    }

    if (e.telegraphTimer > 0) {
      e.telegraphTimer -= dt;
      e.facing = dx >= 0 ? 1 : -1;
      if (e.telegraphTimer <= 0) {
        this._executeRegularEnemyAttack(e);
      }
      return activeAttackers;
    }

    if (e.state === 'attack') {
      e.stateTimer -= dt;
      e.x += e.vx * dt;
      e.vx *= Math.pow(0.88, dt * 60);

      if (!e.attackDealt && e.stateTimer <= e.attackHitAt) {
        e.attackDealt = true;
        if (e.ranged && e.id !== 'sentinel') {
          this._fireEnemyRanged(e);
        } else if (e.id === 'sentinel' && absDx > 68) {
          this._fireEnemyRanged(e);
        } else {
          const hitX = e.x + e.facing * (e.reach * 0.55);
          if (
            Math.abs(h.x - hitX) <= e.reach * 0.65 &&
            Math.abs(h.y - e.y) <= 18 &&
            h.z < 36
          ) {
            this._damageHero(e.damage, {
              fromX: e.x,
              knockdown: e.id === 'sentinel' || e.id === 'striker' || e.id === 'phalanx',
            });
          }
          if (e.id === 'sentinel') {
            this.vfx.spawnShockwave(e.x + e.facing * 18, e.y, '#a855f7', 52);
            this._triggerShake(4, 0.16);
          }
        }
      }

      if (e.stateTimer <= 0) {
        e.state = 'idle';
        e.vx = 0;
        e.attackCooldown = e.id === 'striker' ? 1.15 : e.id === 'sentinel' ? 1.7 : 1.35;
      }
      return activeAttackers;
    }

    if (e.canBlock) {
      e.blocking = absDx < 120 && absDy < 28 && e.attackCooldown > 0.2;
    } else {
      e.blocking = false;
    }

    if (e.id === 'acolyte' && absDx < 48 && absDy < 22 && e.attackCooldown <= 0.3) {
      this.vfx.spawnShockwave(e.x, e.y, '#c084fc', 30);
      e.x = this._safeGroundX(
        h.x + (h.x > this.cameraX + GAME_W * 0.5 ? -135 : 135),
        stage
      );
      e.y = clamp(rand(BELT_TOP + 12, BELT_BOTTOM - 12), BELT_TOP + 8, BELT_BOTTOM - 8);
      this.vfx.spawnShockwave(e.x, e.y, '#22c55e', 30);
      e.attackCooldown = 1.0;
      return activeAttackers;
    }

    const isPureRanged = e.ranged && e.id !== 'sentinel';
    const desiredDist = isPureRanged ? 145 : e.id === 'striker' ? 76 : e.reach - 4;
    const inAttackBand = isPureRanged
      ? absDx >= 75 && absDx <= 210 && absDy <= 20
      : e.id === 'sentinel'
        ? (absDx <= e.reach + 8 || (absDx >= 90 && absDx <= 185)) && absDy <= 18
        : absDx <= desiredDist + 10 && absDy <= 15;

    if (inAttackBand && e.attackCooldown <= 0 && activeAttackers < 2) {
      e.facing = dx >= 0 ? 1 : -1;
      e.blocking = false;
      e.state = 'telegraph';
      e.telegraphTimer =
        e.id === 'striker'
          ? 0.42
          : e.id === 'phalanx'
            ? 0.5
            : e.id === 'drone'
              ? 0.55
              : e.id === 'acolyte'
                ? 0.68
                : e.id === 'sentinel'
                  ? 0.65
                  : 0.34;
      if (e.id === 'acolyte') {
        this._spawnFloorEffect({
          kind: 'rune_pillar',
          x: h.x,
          y: h.y,
          radius: 24,
          warnDuration: 0.72,
          activeDuration: 0.32,
          damage: e.damage,
          color: '#c084fc',
        });
      }
      return activeAttackers + 1;
    }

    e.aiTimer -= dt;
    if (e.aiTimer <= 0) {
      e.aiTimer = rand(0.9, 1.8);
      e.flankSide = e.x >= h.x ? 1 : -1;
      e.flankYOffset = rand(-12, 12);
    }

    const slotDist = activeAttackers >= 2 ? 92 : desiredDist;
    const targetX = clamp(
      h.x + e.flankSide * slotDist,
      this.cameraX + 20,
      this.cameraX + GAME_W - 20
    );
    const targetY = clamp(h.y + (activeAttackers >= 2 ? e.flankYOffset : 0), BELT_TOP + 6, BELT_BOTTOM - 6);

    const mx = targetX - e.x;
    const my = targetY - e.y;
    const dist = Math.hypot(mx, my);

    if (dist > 6) {
      e.state = 'walk';
      const moveSpd = e.blocking ? e.speed * 0.6 : e.speed;
      const nx = (mx / dist) * moveSpd * dt;
      const ny = (my / dist) * moveSpd * 0.68 * dt;
      const nextX = e.x + nx;
      const blockingChasm =
        !e.hover && (stage.chasms || []).find((c) => nextX > c.x1 + 4 && nextX < c.x2 - 4);
      if (!blockingChasm) {
        e.x = nextX;
      } else {
        // Leap cleanly across the chasm when target is on the other side instead of getting stuck!
        const dir = Math.sign(targetX - e.x) || 1;
        const crossesChasm =
          (dir > 0 && targetX > blockingChasm.x2) || (dir < 0 && targetX < blockingChasm.x1);
        if (crossesChasm && e.z === 0) {
          e.state = 'leap';
          e.facing = dir;
          e.z = 2;
          e.vz = 6.2;
          e.vx = dir * 180;
          this.vfx.spawnDust(e.x, e.y, 3);
          return activeAttackers;
        }
      }
      e.y = clamp(e.y + ny, BELT_TOP + 4, BELT_BOTTOM - 4);
    } else {
      e.state = 'idle';
    }
    e.facing = dx >= 0 ? 1 : -1;

    return activeAttackers;
  }

  _executeRegularEnemyAttack(e) {
    e.state = 'attack';
    e.attackDealt = false;
    if (e.id === 'striker') {
      e.stateTimer = 0.38;
      e.attackHitAt = 0.24;
      e.vx = e.facing * 220;
      this.vfx.spawnSlashArc(e.x + e.facing * 18, e.y, 20, e.facing, '#84cc16', 28);
      this._playSfx('dash');
    } else if (e.id === 'sentinel') {
      e.stateTimer = 0.55;
      e.attackHitAt = 0.3;
      e.vx = e.facing * 45;
      this._playSfx('heavy');
    } else if (e.ranged) {
      e.stateTimer = 0.35;
      e.attackHitAt = 0.22;
    } else {
      e.stateTimer = 0.36;
      e.attackHitAt = 0.2;
      e.vx = e.facing * 35;
      this._playSfx('hit');
    }
  }

  _fireEnemyRanged(e) {
    if (e.id === 'drone') {
      this._spawnProjectile({
        owner: 'enemy',
        kind: 'plasma',
        x: e.x + e.facing * 16,
        y: e.y,
        z: e.z,
        vx: e.facing * 205,
        damage: e.damage,
        radius: 11,
        yRange: 15,
        life: 1.8,
        color: '#22c55e',
      });
      this._playSfx('laser');
    } else if (e.id === 'sentinel') {
      this._spawnProjectile({
        owner: 'enemy',
        kind: 'sentinel_beam',
        x: e.x + e.facing * 20,
        y: e.y,
        z: 24,
        vx: e.facing * 260,
        damage: e.damage,
        radius: 16,
        yRange: 16,
        knockdown: true,
        life: 1.4,
        color: '#db2777',
      });
      this._playSfx('laser');
    } else if (e.id === 'acolyte') {
      this._spawnProjectile({
        owner: 'enemy',
        kind: 'arcane_orb',
        x: e.x + e.facing * 16,
        y: e.y,
        z: 24,
        vx: e.facing * 115,
        damage: e.damage,
        radius: 12,
        yRange: 16,
        homing: true,
        life: 2.3,
        color: '#c084fc',
      });
      this._playSfx('magic');
    }
  }

  // ==================== BOSS PHASE & AI CONTROLLER ====================

  _applyBossPhaseMetadata(boss, phaseNum) {
    const phases = boss.def?.phases || [];
    const pDef = phases.find((p) => p.phase === phaseNum);
    if (!pDef) return;
    if (pDef.name) boss.title = pDef.name;
    if (pDef.activeWitch) boss.activeWitch = pDef.activeWitch;
    if (pDef.paletteOverride) {
      boss.palette = { ...boss.palette, ...pDef.paletteOverride };
    }
  }

  _checkBossPhaseTransitions(boss) {
    const ratio = boss.hp / boss.maxHp;

    if (boss.id === 'doombot_prime') {
      if (boss.phase === 1 && ratio <= 0.5) {
        boss.phase = 2;
        this._applyBossPhaseMetadata(boss, 2);
        this._triggerFlash('#22c55e', 0.25, 0.55);
        this._playSfx('boss_roar');
        this._showBanner('DOOMBOT PRIME OVERCLOCKED!', 2.2);
      }
    } else if (boss.id === 'sentinel_omega') {
      if (!boss.summonedMinions && ratio <= 0.4) {
        boss.summonedMinions = true;
        boss.phase = 2;
        this._applyBossPhaseMetadata(boss, 2);
        this._triggerFlash('#db2777', 0.25, 0.55);
        this._playSfx('boss_roar');
        this._showBanner('OMEGA PROTOCOL — DRONES DEPLOYED!', 2.2);
        this._spawnEnemy('drone', this.cameraX + 40, BELT_TOP + 22);
        this._spawnEnemy('drone', this.cameraX + GAME_W - 40, BELT_BOTTOM - 22);
      }
    } else if (boss.id === 'haazareth_coven') {
      if (boss.phase === 1 && ratio <= 0.66) {
        boss.phase = 2;
        boss.activeWitch = 'amethyst';
        this._applyBossPhaseMetadata(boss, 2);
        this._triggerFlash('#a855f7', 0.3, 0.6);
        this._playSfx('boss_roar');
        this._showBanner('HAAZARETH AMETHYST TAKES COMMAND!', 2.2);
      } else if (boss.phase < 3 && ratio <= 0.33) {
        boss.phase = 3;
        boss.activeWitch = 'heliodor';
        this._applyBossPhaseMetadata(boss, 3);
        this._triggerFlash('#facc15', 0.3, 0.6);
        this._playSfx('boss_roar');
        this._showBanner('HAAZARETH HELIODOR — COVEN CONVERGENCE!', 2.2);
      }
    } else if (boss.id === 'doctor_doom') {
      if (boss.phase === 1 && ratio <= 0.65) {
        boss.phase = 2;
        this._applyBossPhaseMetadata(boss, 2);
        this._triggerFlash('#22c55e', 0.35, 0.72);
        this._triggerShake(7, 0.35);
        this._playSfx('boss_roar');
        this._showBanner('PHASE 2: SORCERER OF THE WORLD HEART!', 2.8);
        if (!boss.summonedMinions) {
          boss.summonedMinions = true;
          this._spawnEnemy('doombot', this.cameraX + 36, BELT_TOP + 24);
          this._spawnEnemy('doombot', this.cameraX + GAME_W - 36, BELT_BOTTOM - 18);
        }
      } else if (boss.phase < 3 && ratio <= 0.3) {
        boss.phase = 3;
        this._applyBossPhaseMetadata(boss, 3);
        boss.z = 16;
        this._triggerFlash('#fef08a', 0.45, 0.85);
        this._triggerShake(9, 0.45);
        this._playSfx('boss_roar');
        this.vfx.spawnShockwave(boss.x, boss.y, '#facc15', 140);
        this._showBanner('PHASE 3: GOD EMPEROR DOOM!', 3.0);
      }
    }
  }

  _updateBossAI(boss, dt) {
    const h = this.hero;
    const f = dt * 60;
    const dx = h.x - boss.x;

    if (boss.vulnerableTimer > 0) {
      boss.state = 'hurt';
      boss.z = Math.max(0, boss.z - 80 * dt);
      boss.vx = 0;
      return;
    }

    if (boss.id === 'doctor_doom' && boss.phase === 3 && boss.bossAction === 'idle') {
      boss.z = 14 + Math.sin(this.time * 4) * 5;
    }

    if (boss.bossAction !== 'idle') {
      this._stepBossAction(boss, dt, f);
      boss.x = clamp(boss.x, this.cameraX + 26, this.cameraX + GAME_W - 26);
      boss.y = clamp(boss.y, BELT_TOP + 6, BELT_BOTTOM - 6);
      return;
    }

    boss.facing = dx >= 0 ? 1 : -1;
    boss.bossActionTimer -= dt;

    const targetX = clamp(
      h.x + (boss.x >= h.x ? 1 : -1) * (boss.id === 'haazareth_coven' ? 115 : 82),
      this.cameraX + 30,
      this.cameraX + GAME_W - 30
    );
    const mx = targetX - boss.x;
    const my = h.y - boss.y;
    const d = Math.hypot(mx, my);
    const spdMult = boss.phase >= 2 ? 1.18 : 1.0;

    if (d > 8) {
      boss.state = 'walk';
      boss.x += (mx / d) * boss.speed * spdMult * dt;
      boss.y = clamp(boss.y + (my / d) * boss.speed * 0.72 * spdMult * dt, BELT_TOP + 6, BELT_BOTTOM - 6);
    } else {
      boss.state = 'idle';
    }

    if (boss.bossActionTimer <= 0) {
      this._pickNextBossAction(boss);
    }
  }

  _pickNextBossAction(boss) {
    const h = this.hero;
    boss.facing = h.x >= boss.x ? 1 : -1;
    boss.attackDealt = false;
    boss.state = 'telegraph';

    if (boss.id === 'doombot_prime') {
      const r = Math.random();
      if (r < 0.36) {
        boss.bossAction = 'rocket_charge';
        boss.telegraphTimer = boss.phase === 2 ? 0.45 : 0.62;
        boss.stateTimer = 0.6;
      } else if (r < 0.7) {
        boss.bossAction = 'plasma_fan';
        boss.telegraphTimer = boss.phase === 2 ? 0.45 : 0.6;
        boss.stateTimer = 0.45;
      } else {
        boss.bossAction = 'shock_slam';
        boss.telegraphTimer = 0.52;
        boss.stateTimer = 0.6;
      }
    } else if (boss.id === 'sentinel_omega') {
      const r = Math.random();
      if (r < 0.36) {
        boss.bossAction = 'repulsor_beam';
        boss.telegraphTimer = 0.75;
        boss.stateTimer = 0.5;
      } else if (r < 0.68) {
        boss.bossAction = 'rocket_fist';
        boss.telegraphTimer = 0.55;
        boss.stateTimer = 0.55;
      } else {
        boss.bossAction = 'seismic_stomp';
        boss.telegraphTimer = 0.5;
        boss.stateTimer = 0.85;
      }
    } else if (boss.id === 'haazareth_coven') {
      const w = boss.activeWitch || 'emerald';
      if (w === 'emerald') {
        boss.bossAction = Math.random() < 0.55 ? 'coven_beam' : 'coven_dash';
        boss.telegraphTimer = 0.58;
        boss.stateTimer = 0.48;
      } else if (w === 'amethyst') {
        boss.bossAction = 'coven_pillars';
        boss.telegraphTimer = 0.62;
        boss.stateTimer = 0.55;
      } else {
        boss.bossAction = 'coven_orbs';
        boss.telegraphTimer = 0.58;
        boss.stateTimer = 0.5;
      }
    } else if (boss.id === 'doctor_doom') {
      if (boss.phase === 1) {
        const r = Math.random();
        if (r < 0.36) {
          boss.bossAction = 'foot_dive';
          boss.telegraphTimer = 0.45;
          boss.stateTimer = 0.75;
        } else if (r < 0.7) {
          boss.bossAction = 'doom_beam';
          boss.telegraphTimer = 0.62;
          boss.stateTimer = 0.45;
        } else {
          boss.bossAction = 'cape_whip';
          boss.telegraphTimer = 0.4;
          boss.stateTimer = 0.45;
        }
      } else if (boss.phase === 2) {
        const r = Math.random();
        if (r < 0.38) {
          boss.bossAction = 'chaos_pillars';
          boss.telegraphTimer = 0.55;
          boss.stateTimer = 0.55;
        } else if (r < 0.72) {
          boss.bossAction = 'finger_lasers';
          boss.telegraphTimer = 0.58;
          boss.stateTimer = 0.45;
        } else {
          boss.bossAction = 'teleport_foot_dive';
          boss.telegraphTimer = 0.42;
          boss.stateTimer = 0.8;
        }
      } else {
        const r = Math.random();
        if (r < 0.36) {
          boss.bossAction = 'reality_shatter';
          boss.telegraphTimer = 0.55;
          boss.stateTimer = 0.6;
        } else if (r < 0.7) {
          boss.bossAction = 'teleport_foot_dive';
          boss.telegraphTimer = 0.38;
          boss.stateTimer = 0.78;
        } else {
          boss.bossAction = 'world_heart_nova';
          boss.telegraphTimer = 0.9;
          boss.stateTimer = 0.55;
          this._spawnFloorEffect({
            kind: 'nova',
            x: boss.x,
            y: boss.y,
            radius: 112,
            warnDuration: 0.92,
            activeDuration: 0.35,
            damage: 24,
            color: '#facc15',
          });
        }
      }
    }
  }

  _stepBossAction(boss, dt, f) {
    const h = this.hero;

    if (boss.telegraphTimer > 0) {
      boss.telegraphTimer -= dt;
      boss.state = 'telegraph';
      if (boss.telegraphTimer <= 0) {
        boss.state = 'attack';
        this._beginBossActionActive(boss);
      }
      return;
    }

    boss.stateTimer -= dt;

    switch (boss.bossAction) {
      case 'rocket_charge':
      case 'rocket_fist':
      case 'coven_dash': {
        boss.x += boss.vx * dt;
        if (Math.random() < 0.45) this.vfx.spawnDust(boss.x - boss.facing * 16, boss.y, 2);
        if (!boss.attackDealt && Math.abs(h.x - boss.x) < 34 && Math.abs(h.y - boss.y) < 20 && h.z < 36) {
          boss.attackDealt = true;
          this._damageHero(boss.damage, { fromX: boss.x, knockdown: true });
        }
        break;
      }

      case 'shock_slam':
      case 'seismic_stomp': {
        boss.x += boss.vx * dt;
        boss.y = clamp(boss.y + boss.vy * dt, BELT_TOP + 6, BELT_BOTTOM - 6);
        boss.vz -= GRAVITY * f;
        boss.z += boss.vz * f;
        if (boss.z <= 0) {
          boss.z = 0;
          boss.vz = 0;
          boss.vx = 0;
          boss.vy = 0;
          if (!boss.attackDealt) {
            boss.attackDealt = true;
            this.vfx.spawnShockwave(boss.x, boss.y, '#22c55e', 76);
            this._triggerShake(7, 0.25);
            this._playSfx('explosion');
            if (Math.hypot(h.x - boss.x, (h.y - boss.y) * 1.4) < 76 && h.z < 26) {
              this._damageHero(boss.damage + 4, { fromX: boss.x, knockdown: true });
            }
          }
          boss.stateTimer = Math.min(boss.stateTimer, 0.12);
        }
        break;
      }

      case 'foot_dive':
      case 'teleport_foot_dive': {
        boss.x += boss.vx * dt;
        boss.y = clamp(boss.y + boss.vy * dt, BELT_TOP + 6, BELT_BOTTOM - 6);
        boss.vz -= GRAVITY * 0.7 * f;
        boss.z += boss.vz * f;
        if (
          !boss.attackDealt &&
          Math.abs(h.x - boss.x) < 34 &&
          Math.abs(h.y - boss.y) < 20 &&
          Math.abs(h.z - boss.z) < 32
        ) {
          boss.attackDealt = true;
          this._damageHero(boss.damage + 3, { fromX: boss.x, knockdown: true });
        }
        if (boss.z <= 0) {
          boss.z = 0;
          boss.vz = 0;
          boss.vx = 0;
          boss.vy = 0;
          this.vfx.spawnShockwave(boss.x, boss.y, boss.phase === 3 ? '#facc15' : '#22c55e', 56);
          this._triggerShake(5, 0.18);
          this._playSfx('heavy');
          boss.stateTimer = Math.min(boss.stateTimer, 0.12);
        }
        break;
      }

      case 'cape_whip': {
        if (!boss.attackDealt && boss.stateTimer < 0.28) {
          boss.attackDealt = true;
          this.vfx.spawnSlashArc(boss.x + boss.facing * 26, boss.y, 26, boss.facing, '#22c55e', 44);
          if (Math.abs(h.x - (boss.x + boss.facing * 24)) < 42 && Math.abs(h.y - boss.y) < 22 && h.z < 36) {
            this._damageHero(boss.damage, { fromX: boss.x, knockdown: true });
          }
        }
        break;
      }

      default:
        break;
    }

    if (boss.stateTimer <= 0) {
      const finishedAction = boss.bossAction;
      boss.bossAction = 'idle';
      boss.state = 'idle';
      boss.vx = 0;
      boss.vy = 0;
      boss.bossActionTimer = boss.phase === 3 ? 0.85 : boss.phase === 2 ? 1.05 : 1.3;

      if (finishedAction === 'world_heart_nova') {
        boss.vulnerableTimer = 1.2;
        this.vfx.spawnFloatingText(boss.x, boss.y, 44, 'VULNERABLE!', '#38bdf8');
      }
    }
  }

  _beginBossActionActive(boss) {
    const h = this.hero;
    boss.facing = h.x >= boss.x ? 1 : -1;

    switch (boss.bossAction) {
      case 'rocket_charge':
      case 'rocket_fist':
      case 'coven_dash':
        boss.vx = boss.facing * (boss.phase >= 2 ? 290 : 240);
        this._playSfx('dash');
        break;

      case 'plasma_fan':
        for (const vy of [-55, 0, 55]) {
          this._spawnProjectile({
            owner: 'enemy',
            kind: 'plasma',
            x: boss.x + boss.facing * 24,
            y: boss.y,
            z: 24,
            vx: boss.facing * 215,
            vy,
            damage: boss.damage,
            radius: 13,
            yRange: 16,
            life: 1.8,
            color: '#22c55e',
          });
        }
        this._playSfx('laser');
        break;

      case 'shock_slam':
      case 'seismic_stomp': {
        boss.z = 2;
        boss.vz = 7.6;
        boss.vx = clamp((h.x - boss.x) * 1.4, -180, 180);
        boss.vy = clamp((h.y - boss.y) * 1.4, -95, 95);
        this._playSfx('jump');
        break;
      }

      case 'repulsor_beam':
        this._spawnProjectile({
          owner: 'enemy',
          kind: 'sentinel_beam',
          x: boss.x + boss.facing * 26,
          y: boss.y,
          z: 24,
          vx: boss.facing * 320,
          damage: boss.damage + 4,
          radius: 22,
          yRange: 20,
          piercing: true,
          knockdown: true,
          life: 1.4,
          color: '#db2777',
        });
        this._playSfx('laser');
        this._triggerShake(5, 0.2);
        break;

      case 'coven_beam':
      case 'doom_beam':
        this._spawnProjectile({
          owner: 'enemy',
          kind: 'doom_laser',
          x: boss.x + boss.facing * 24,
          y: boss.y,
          z: 26,
          vx: boss.facing * 300,
          damage: boss.damage + 2,
          radius: 18,
          yRange: 18,
          piercing: true,
          knockdown: true,
          life: 1.4,
          color: '#22c55e',
        });
        this._playSfx('laser');
        break;

      case 'coven_pillars':
      case 'chaos_pillars': {
        this.vfx.spawnShockwave(boss.x, boss.y, '#a855f7', 38);
        boss.x = clamp(
          h.x > this.cameraX + GAME_W * 0.5 ? this.cameraX + 68 : this.cameraX + GAME_W - 68,
          this.cameraX + 36,
          this.cameraX + GAME_W - 36
        );
        this.vfx.spawnShockwave(boss.x, boss.y, '#22c55e', 38);
        for (let k = 0; k < 3; k++) {
          this._spawnFloorEffect({
            kind: 'rune_pillar',
            x: clamp(h.x + (k - 1) * 58, this.cameraX + 28, this.cameraX + GAME_W - 28),
            y: clamp(h.y + (k - 1) * 16, BELT_TOP + 8, BELT_BOTTOM - 8),
            radius: 26,
            warnDuration: 0.65 + k * 0.25,
            activeDuration: 0.34,
            damage: boss.damage,
            color: boss.id === 'haazareth_coven' ? '#c084fc' : '#22c55e',
          });
        }
        this._playSfx('magic');
        break;
      }

      case 'coven_orbs':
        for (let k = -1; k <= 1; k++) {
          this._spawnProjectile({
            owner: 'enemy',
            kind: 'arcane_orb',
            x: boss.x + boss.facing * 18,
            y: clamp(boss.y + k * 18, BELT_TOP, BELT_BOTTOM),
            z: 26,
            vx: boss.facing * 125,
            vy: k * 30,
            damage: boss.damage,
            radius: 13,
            yRange: 16,
            homing: true,
            life: 2.5,
            color: '#facc15',
          });
        }
        this._playSfx('magic');
        break;

      case 'finger_lasers':
        for (const vy of [-65, 0, 65]) {
          this._spawnProjectile({
            owner: 'enemy',
            kind: 'doom_laser',
            x: boss.x + boss.facing * 24,
            y: boss.y,
            z: 26,
            vx: boss.facing * 260,
            vy,
            damage: boss.damage,
            radius: 14,
            yRange: 16,
            life: 1.5,
            color: '#22c55e',
          });
        }
        this._playSfx('laser');
        break;

      case 'foot_dive':
        boss.z = 54;
        boss.vz = -4.2;
        boss.vx = boss.facing * 235;
        boss.vy = clamp((h.y - boss.y) * 1.4, -80, 80);
        this.vfx.spawnFloatingText(boss.x, boss.y, 68, 'FOOT DIVE!', '#22c55e');
        this._playSfx('heavy');
        break;

      case 'teleport_foot_dive':
        this.vfx.spawnShockwave(boss.x, boss.y, '#22c55e', 44);
        boss.x = clamp(h.x - boss.facing * 88, this.cameraX + 34, this.cameraX + GAME_W - 34);
        boss.y = clamp(h.y, BELT_TOP + 8, BELT_BOTTOM - 8);
        boss.facing = h.x >= boss.x ? 1 : -1;
        boss.z = 68;
        boss.vz = -4.8;
        boss.vx = boss.facing * 265;
        boss.vy = 0;
        this.vfx.spawnFloatingText(boss.x, boss.y, 76, 'FOOT DIVE!', '#facc15');
        this._playSfx('heavy');
        break;

      case 'reality_shatter': {
        const cx = clamp(h.x, this.cameraX + 80, this.cameraX + GAME_W - 80);
        const cy = 194;
        const offsets = [
          [-72, -32],
          [-36, -16],
          [0, 0],
          [36, 16],
          [72, 32],
          [-72, 32],
          [-36, 16],
          [36, -16],
          [72, -32],
        ];
        for (const [ox, oy] of offsets) {
          this._spawnFloorEffect({
            kind: 'x_shatter',
            x: clamp(cx + ox, this.cameraX + 24, this.cameraX + GAME_W - 24),
            y: clamp(cy + oy, BELT_TOP + 6, BELT_BOTTOM - 6),
            radius: 22,
            warnDuration: 0.85,
            activeDuration: 0.35,
            damage: 20,
            color: '#facc15',
          });
        }
        this._playSfx('magic');
        break;
      }

      case 'world_heart_nova':
        this.vfx.spawnShockwave(boss.x, boss.y, '#facc15', 120);
        this._triggerFlash('#fef08a', 0.25, 0.55);
        this._triggerShake(8, 0.32);
        this._playSfx('explosion');
        break;

      default:
        break;
    }
  }

  // ==================== PROPS, PROJECTILES, HAZARDS, PICKUPS ====================

  _damageProp(prop, dmg) {
    if (prop.broken) return;
    prop.hp -= dmg;
    prop.flashTimer = 0.14;
    this.vfx.spawnHitSpark(prop.x, prop.y, 14, '#fbbf24', false);
    this._playSfx('hit');

    if (prop.hp <= 0) {
      prop.broken = true;
      this.vfx.spawnDust(prop.x, prop.y, 6);
      this._addScore(100);

      if (prop.type === 'plasma_cell') {
        this.vfx.spawnExplosion(prop.x, prop.y, 18, '#22c55e');
        this.vfx.spawnShockwave(prop.x, prop.y, '#22c55e', 72);
        this._triggerShake(6, 0.22);
        this._playSfx('explosion');
        for (const e of this.enemies) {
          if (!e.dead && Math.hypot(e.x - prop.x, (e.y - prop.y) * 1.4) < 76) {
            this._applyDamageToEnemy(e, 34, {
              hitStop: 0.05,
              heavy: true,
              knockdown: !e.boss,
              guardBreak: true,
              vx: (e.x >= prop.x ? 1 : -1) * 210,
              vz: 4.0,
              color: '#22c55e',
            });
          }
        }
      } else {
        this._playSfx('heavy');
      }

      if (prop.drop) {
        this._spawnPickup(prop.drop, prop.x, prop.y, 10);
      }
    }
  }

  _updateProps(dt) {
    for (let i = this.props.length - 1; i >= 0; i--) {
      const p = this.props[i];
      if (p.broken) {
        this.props.splice(i, 1);
        continue;
      }
      if (p.flashTimer > 0) p.flashTimer = Math.max(0, p.flashTimer - dt);
    }
  }

  _updateProjectiles(dt) {
    const h = this.hero;
    const f = dt * 60;

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      if (p.life <= 0) {
        if (p.kind === 'boomerang_shield') h.shieldOut = false;
        this.projectiles.splice(i, 1);
        continue;
      }

      if (p.kind === 'boomerang_shield') {
        if (p.phase === 'out') {
          const stepDist = Math.hypot(p.vx * dt, p.vy * dt);
          p.travelDist += stepDist;
          if (
            p.travelDist >= p.maxDist ||
            p.x <= this.cameraX + 12 ||
            p.x >= this.cameraX + GAME_W - 12
          ) {
            p.phase = 'return';
            p.hitIds.clear();
          }
        } else {
          const dx = h.x - p.x;
          const dy = h.y - p.y;
          const d = Math.hypot(dx, dy) || 1;
          if (d <= 24) {
            h.shieldOut = false;
            this._playSfx('shield_clang');
            this.projectiles.splice(i, 1);
            continue;
          }
          p.vx = (dx / d) * 360;
          p.vy = (dy / d) * 360;
        }
      }

      if (p.homing && p.owner === 'enemy') {
        const dx = h.x - p.x;
        const dy = h.y - p.y;
        const d = Math.hypot(dx, dy) || 1;
        p.vx += (dx / d) * 180 * dt;
        p.vy += (dy / d) * 130 * dt;
        const sp = Math.hypot(p.vx, p.vy);
        if (sp > 145) {
          p.vx = (p.vx / sp) * 145;
          p.vy = (p.vy / sp) * 145;
        }
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.bounceGravity) {
        p.vz -= GRAVITY * 0.65 * f;
        p.z += p.vz * f;
        if (p.z <= 0) {
          p.z = 0;
          p.vz = 3.2;
          this.vfx.spawnRockDebris?.(p.x, p.y, 4, 4);
          this.vfx.spawnDust(p.x, p.y, 4);
          this._triggerShake(3, 0.1);
          this._playSfx('boulder');
        }
      } else if (p.vz) {
        p.z += p.vz * f;
      }

      if (!p.bounceGravity && p.z <= 0 && p.vz < 0) {
        this.vfx.spawnHitSpark(p.x, p.y, 4, p.color, false);
        this.projectiles.splice(i, 1);
        continue;
      }

      if (
        p.kind !== 'boomerang_shield' &&
        (p.x < this.cameraX - 60 || p.x > this.cameraX + GAME_W + 60)
      ) {
        this.projectiles.splice(i, 1);
        continue;
      }

      if (p.owner === 'hero') {
        if (p.vaporizesEnemy) {
          for (let j = this.projectiles.length - 1; j >= 0; j--) {
            if (j === i) continue;
            const other = this.projectiles[j];
            if (
              other.owner === 'enemy' &&
              Math.abs(other.x - p.x) <= p.radius + other.radius + 8 &&
              Math.abs(other.y - p.y) <= p.yRange + 6
            ) {
              this.vfx.spawnHitSpark(other.x, other.y, other.z || 20, '#ef4444', false);
              this.projectiles.splice(j, 1);
              if (j < i) i--;
            }
          }
        }

        let consumed = false;
        for (const e of this.enemies) {
          if (e.dead || e.falling || p.hitIds.has(e.uid)) continue;
          if (
            Math.abs(e.x - p.x) <= p.radius + (e.width || 24) * 0.45 &&
            Math.abs(e.y - p.y) <= p.yRange &&
            Math.abs(e.z + 20 - p.z) <= 44
          ) {
            p.hitIds.add(e.uid);
            this._applyDamageToEnemy(e, p.damage, {
              hitStop: p.kind === 'boulder' || p.kind === 'optic_beam' ? 0.045 : 0.03,
              heavy: p.knockdown,
              knockdown: p.knockdown,
              guardBreak: p.guardBreak,
              vx: Math.sign(p.vx || h.facing) * (p.kind === 'rock_spike' ? 85 : 185),
              vz: p.launchVz || (p.knockdown ? 3.2 : e.z > 4 ? 3.0 : 0),
              color: p.color,
            });
            if (p.kind === 'boomerang_shield') {
              this._playSfx('shield_clang');
              if (p.phase === 'out' && p.ricochetRemaining > 0) {
                p.ricochetRemaining -= 1;
                let nextTarget = null;
                let bestD = 220;
                for (const cand of this.enemies) {
                  if (cand.dead || cand.falling || p.hitIds.has(cand.uid)) continue;
                  const d = Math.hypot(cand.x - p.x, cand.y - p.y);
                  if (d < bestD) {
                    bestD = d;
                    nextTarget = cand;
                  }
                }
                if (nextTarget) {
                  const dx = nextTarget.x - p.x;
                  const dy = nextTarget.y - p.y;
                  const d = Math.hypot(dx, dy) || 1;
                  p.vx = (dx / d) * 345;
                  p.vy = (dy / d) * 345;
                  p.travelDist = 0;
                } else {
                  p.phase = 'return';
                  p.hitIds.clear();
                }
              }
            }
            if (!p.piercing) {
              consumed = true;
              break;
            }
          }
        }
        for (const prop of this.props) {
          if (
            !prop.broken &&
            Math.abs(prop.x - p.x) <= p.radius + 14 &&
            Math.abs(prop.y - p.y) <= p.yRange
          ) {
            this._damageProp(prop, p.damage);
          }
        }
        if (consumed) {
          this.projectiles.splice(i, 1);
        }
      } else {
        if (h.id === 'cyclops' && h.state === 'dashAttack' && (p.z || 20) >= 16) {
          continue;
        }
        if (
          Math.abs(h.x - p.x) <= p.radius + 12 &&
          Math.abs(h.y - p.y) <= p.yRange &&
          Math.abs(h.z + 20 - p.z) <= 28
        ) {
          this._damageHero(p.damage, { fromX: p.x, knockdown: p.knockdown });
          if (!p.piercing) {
            this.projectiles.splice(i, 1);
          }
        }
      }
    }
  }

  _updateFloorEffects(dt) {
    const h = this.hero;
    for (let i = this.floorEffects.length - 1; i >= 0; i--) {
      const fx = this.floorEffects[i];
      fx.timer += dt;
      if (fx.timer >= fx.warnDuration && !fx.exploded) {
        fx.exploded = true;
        this.vfx.spawnExplosion(fx.x, fx.y, 18, fx.color);
        this.vfx.spawnShockwave(fx.x, fx.y, fx.color, fx.radius + 12);
        this._playSfx('explosion');
      }
      if (fx.exploded && !fx.hitHero) {
        const dist = Math.hypot(h.x - fx.x, (h.y - fx.y) * 1.35);
        if (dist <= fx.radius && h.z < 42) {
          fx.hitHero = true;
          this._damageHero(fx.damage, { fromX: fx.x, knockdown: true });
        }
      }
      if (fx.timer >= fx.warnDuration + fx.activeDuration) {
        this.floorEffects.splice(i, 1);
      }
    }
  }

  _updateHazards(dt) {
    const h = this.hero;
    for (const hz of this.hazardsState) {
      if (hz.hitCooldown > 0) hz.hitCooldown -= dt;
      hz.timer += dt;
      const cycle = hz.interval + hz.warnDuration + hz.activeDuration;
      const t = hz.timer % cycle;

      if (t < hz.interval) {
        hz.state = 'idle';
        hz.progress = t / hz.interval;
      } else if (t < hz.interval + hz.warnDuration) {
        hz.state = 'warn';
        hz.progress = (t - hz.interval) / hz.warnDuration;
      } else {
        hz.state = 'active';
        hz.progress = (t - hz.interval - hz.warnDuration) / hz.activeDuration;
        if (
          hz.hitCooldown <= 0 &&
          Math.abs(h.x - hz.x) <= hz.width * 0.5 &&
          Math.abs(h.y - hz.y) <= 20 &&
          h.z < 30
        ) {
          hz.hitCooldown = 0.7;
          this._damageHero(12, { fromX: hz.x, knockdown: true });
        }
      }
    }
  }

  _updatePickups(dt, isBonus) {
    const h = this.hero;
    const f = dt * 60;

    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.pickups.splice(i, 1);
        continue;
      }

      if (p.z > 0 || p.vz !== 0) {
        p.x += p.vx * dt;
        p.vz -= GRAVITY * f;
        p.z += p.vz * f;
        if (p.z <= 0) {
          p.z = 0;
          if (Math.abs(p.vz) > 1.6) {
            p.vz = -p.vz * 0.35;
            p.vx *= 0.5;
          } else {
            p.vz = 0;
            p.vx = 0;
          }
        }
      }

      p.x = clamp(p.x, this.cameraX + 14, this.cameraX + GAME_W - 14);

      if (Math.abs(h.x - p.x) < 24 && Math.abs(h.y - p.y) < 18 && h.z < 28) {
        if (p.type === 'magic') {
          h.orbs = Math.min(h.maxOrbs, h.orbs + (p.value || 1));
          this._addScore(150);
          if (isBonus) this.bonusOrbs += 1;
          this._playSfx('pickup_orb');
          this.vfx.spawnFloatingText(p.x, p.y, 24, '+1 ORB', '#38bdf8');
        } else if (p.type === 'heal') {
          const healAmt = p.value <= 1 ? Math.round(h.maxHp * p.value) : p.value;
          h.hp = Math.min(h.maxHp, h.hp + healAmt);
          this._addScore(100);
          if (isBonus) this.bonusFood += 1;
          this._playSfx('pickup_food');
          this.vfx.spawnFloatingText(p.x, p.y, 24, `+${healAmt} HP`, '#4ade80');
        } else {
          this._addScore(p.value || 500);
          this._playSfx('pickup_food');
          this.vfx.spawnFloatingText(p.x, p.y, 24, `+${p.value || 500}`, '#facc15');
        }
        this.pickups.splice(i, 1);
      }
    }
  }

  // ==================== CAMERA & WAVE LOCKS ====================

  _updateCameraAndWaves(dt) {
    const stage = STAGES[this.stageIndex];
    const h = this.hero;

    // Materialize any stage mounts once camera approaches them
    this._materializeNearbyMounts();

    if (this.showGoArrow) {
      if (this.goArrowTimer > 0) {
        this.goArrowTimer -= dt;
      }
      // Keep GO! visible until hero advances camera at least 55px rightward (or next wave triggers)
      if (this.goArrowTimer <= 0 && this.cameraX >= this.goArrowStartCamX + 55) {
        this.showGoArrow = false;
      }
    }

    if (this.cameraLockX !== null) {
      this.cameraX += (this.cameraLockX - this.cameraX) * Math.min(1, dt * 8);
      if (Math.abs(this.cameraX - this.cameraLockX) < 1) {
        this.cameraX = this.cameraLockX;
      }

      if (this.bossSpawned) {
        return;
      }

      const activeHostiles = this.enemies.filter((e) => {
        if (e.dead || e.falling || e.isThief) return false;
        if (e.isMountRider && (e.x < this.cameraX - 36 || e.x > this.cameraX + GAME_W + 36)) {
          return false;
        }
        return true;
      }).length;
      if (activeHostiles === 0 && this.deferredSpawns.length === 0) {
        this.cameraLockX = null;
        this.waveActive = false;
        this.waveIndex += 1;
        this.showGoArrow = true;
        this.goArrowTimer = 2.6;
        this.goArrowStartCamX = this.cameraX;
        this._playSfx('go');
      }
      return;
    }

    const desiredCam = clamp(h.x - GAME_W * 0.36, 0, Math.max(0, stage.length - GAME_W));
    if (desiredCam > this.cameraX) {
      this.cameraX = desiredCam;
    }

    const waves = stage.waves || [];
    if (this.waveIndex < waves.length) {
      const nextWave = waves[this.waveIndex];
      if (this.cameraX >= nextWave.lockX) {
        this._triggerWave(nextWave);
      }
    } else if (!this.bossSpawned && stage.boss) {
      if (this.cameraX >= stage.boss.lockX) {
        this._triggerBoss(stage.boss);
      }
    }
  }

  _triggerWave(wave) {
    this.cameraLockX = wave.lockX;
    this.cameraX = wave.lockX;
    this.waveActive = true;
    this.showGoArrow = false;

    for (const spec of wave.enemies || []) {
      const sx = wave.lockX + (spec.offsetX ?? 500);
      const sy = spec.y ?? rand(BELT_TOP + 12, BELT_BOTTOM - 12);
      if (spec.delay && spec.delay > 0) {
        this.deferredSpawns.push({ type: spec.type, x: sx, y: sy, delay: spec.delay });
      } else {
        this._spawnEnemy(spec.type, sx, sy);
      }
    }

    if (wave.thief) {
      const side = wave.thief.side || 'right';
      const tx = side === 'left' ? wave.lockX - 24 : wave.lockX + GAME_W + 24;
      this.deferredSpawns.push({
        type: wave.thief.type || 'thief_magic',
        x: tx,
        y: rand(BELT_TOP + 16, BELT_BOTTOM - 14),
        delay: 1.6,
        extra: { side },
      });
    }
  }

  _triggerBoss(bossSpec) {
    this.bossSpawned = true;
    this.cameraLockX = bossSpec.lockX;
    this.cameraX = bossSpec.lockX;
    this.showGoArrow = false;

    const boss = this._spawnEnemy(bossSpec.id, bossSpec.spawnX, bossSpec.spawnY);
    const stage = STAGES[this.stageIndex];
    this._playBgm(stage.bossBgmTrack || 'boss');
    this._playSfx('boss_roar');
    const p1Banner = boss.def?.phases?.[0]?.banner || `WARNING! ${boss.name}`;
    this._showBanner(p1Banner, 2.6);
  }

  // ==================== RENDERING ====================

  _buildUiState() {
    return {
      screen: this.screen,
      selectedHeroIndex: this.selectedHeroIndex,
      stageIndex: this.stageIndex,
      score: this.score,
      highScore: this.highScore,
      credits: this.credits,
      continueTimer: this.continueTimer,
      hero: this.hero,
      activeTarget: this.activeTarget,
      boss: this.boss,
      showGoArrow: this.showGoArrow,
      comboCount: this.comboCount,
      comboTimer: this.comboTimer,
      stageClearTimer: this.stageClearTimer,
      bonusTimer: this.bonusTimer,
      bonusOrbs: this.bonusOrbs,
      bonusFood: this.bonusFood,
      stats: this.stats,
      mapTimer: this.mapTimer,
      messageBanner: this.messageBanner,
      messageTimer: this.messageTimer,
      moveCallout: this.moveCallout,
      moveCalloutTimer: this.moveCalloutTimer,
    };
  }

  render(ctxOverride = null) {
    const ctx = ctxOverride || this.ctx;
    const uiState = this._buildUiState();

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, GAME_W, GAME_H);

    if (this.screen === STATES.TITLE) {
      drawTitleScreen(ctx, uiState, this.time);
      ctx.restore();
      return;
    }
    if (this.screen === STATES.SELECT) {
      drawSelectScreen(ctx, uiState, this.time);
      ctx.restore();
      return;
    }
    if (this.screen === STATES.MAP) {
      drawMapScreen(ctx, uiState, this.time);
      ctx.restore();
      return;
    }

    if (this.shakeTimer > 0 && this.shakeIntensity > 0) {
      const sx = Math.round((Math.random() - 0.5) * 2 * this.shakeIntensity);
      const sy = Math.round((Math.random() - 0.5) * 2 * this.shakeIntensity);
      ctx.translate(sx, sy);
    }

    const isBonus = this.screen === STATES.BONUS;
    const camX = isBonus ? 0 : Math.round(this.cameraX);

    if (isBonus) {
      drawCampfireBackground(ctx, this.time, this.stageIndex);
    } else {
      drawStageBackground(ctx, this.stageIndex, camX, this.time, uiState);
    }

    this.vfx.drawGroundEffects(ctx, camX);
    this._drawFloorEffects(ctx, camX);

    const renderList = [];

    for (const p of this.props) {
      if (!p.broken) {
        renderList.push({ y: p.y, kind: 'prop', obj: p });
      }
    }
    for (const pk of this.pickups) {
      renderList.push({ y: pk.y, kind: 'pickup', obj: pk });
    }
    for (const m of this.mounts) {
      renderList.push({ y: m.y, kind: 'mount', obj: m });
    }
    if (this.hero && !this.hero.mount) {
      renderList.push({ y: this.hero.y, kind: 'hero', obj: this.hero });
    }
    for (const e of this.enemies) {
      if (e.mountedOn) continue;
      renderList.push({ y: e.y, kind: 'enemy', obj: e });
    }
    for (const pr of this.projectiles) {
      renderList.push({ y: pr.y + 1, kind: 'projectile', obj: pr });
    }

    renderList.sort((a, b) => a.y - b.y);

    for (const item of renderList) {
      const o = item.obj;
      const sx = Math.round(o.x - camX);
      const sy = Math.round(o.y);

      if (sx < -80 || sx > GAME_W + 80) continue;

      switch (item.kind) {
        case 'prop':
          drawShadow(ctx, sx, sy, 14, 5, 0);
          drawProp(ctx, o, sx, sy, this.time);
          break;
        case 'pickup':
          drawShadow(ctx, sx, sy, 8, 3, o.z || 0);
          drawPickup(ctx, o, sx, sy - Math.round(o.z || 0), this.time);
          break;
        case 'mount': {
          drawShadow(ctx, sx, sy, 22, 7, o.z || 0);
          drawMount(ctx, o, sx, sy, this.time, o.riderRef);
          if (!o.riderRef && !this.hero.mount && Math.hypot(o.x - this.hero.x, o.y - this.hero.y) < 48) {
            ctx.save();
            ctx.font = 'bold 7px monospace';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(sx - 20, sy - 44, 40, 10);
            ctx.fillStyle = '#38bdf8';
            ctx.fillText('JUMP:RIDE', sx, sy - 37);
            ctx.restore();
          }
          break;
        }
        case 'hero':
          drawShadow(ctx, sx, sy, 13, 5, o.z || 0);
          drawHero(ctx, o, sx, sy, this.time);
          break;
        case 'enemy': {
          if (!o.falling) {
            drawShadow(ctx, sx, sy, o.boss ? 20 : 12, o.boss ? 7 : 4, o.z || 0);
          }
          drawEnemy(ctx, o, sx, sy, this.time);
          break;
        }
        case 'projectile':
          this.vfx.drawProjectile(ctx, o, sx, sy - Math.round(o.z || 0), this.time);
          break;
        default:
          break;
      }
    }

    if (!isBonus) {
      drawStageForeground(ctx, this.stageIndex, camX, this.time, this.hazardsState);
    }

    this.vfx.drawAirEffects(ctx, camX);

    if (this.flashTimer > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, this.flashTimer * 3) * this.flashAlpha;
      ctx.fillStyle = this.flashColor;
      ctx.fillRect(-12, -12, GAME_W + 24, GAME_H + 24);
      ctx.restore();
    }

    ctx.restore();

    if (isBonus) {
      drawBonusHud(ctx, uiState, this.time);
    } else {
      drawHud(ctx, uiState, this.time);
      if (this.screen !== STATES.PLAYING) {
        drawOverlayScreen(ctx, uiState, this.time);
      }
    }
  }

  _drawFloorEffects(ctx, camX) {
    for (const fx of this.floorEffects) {
      const sx = Math.round(fx.x - camX);
      const sy = Math.round(fx.y);
      ctx.save();
      if (!fx.exploded) {
        const ratio = clamp(fx.timer / fx.warnDuration, 0, 1);
        const pulse = 0.55 + Math.sin(this.time * 24) * 0.25;
        ctx.strokeStyle = fx.color;
        ctx.lineWidth = 2;
        ctx.globalAlpha = pulse;
        ctx.beginPath();
        ctx.ellipse(sx, sy, fx.radius, fx.radius * 0.42, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = fx.color;
        ctx.globalAlpha = 0.25 * ratio;
        ctx.beginPath();
        ctx.ellipse(sx, sy, fx.radius * ratio, fx.radius * 0.42 * ratio, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const fade = clamp(1 - (fx.timer - fx.warnDuration) / fx.activeDuration, 0, 1);
        ctx.globalAlpha = fade * 0.85;
        ctx.fillStyle = fx.color;
        if (fx.kind === 'nova') {
          ctx.beginPath();
          ctx.ellipse(sx, sy, fx.radius, fx.radius * 0.44, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(sx - fx.radius * 0.55, sy - 92, fx.radius * 1.1, 92);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(sx - fx.radius * 0.22, sy - 92, fx.radius * 0.44, 92);
        }
      }
      ctx.restore();
    }
  }

  // ==================== VERIFICATION HOOK ====================

  getAssetsProgress() {
    return getLoadProgress();
  }

  getStateSummary() {
    const heroId =
      this.screen === STATES.SELECT || this.screen === STATES.TITLE
        ? HERO_IDS[this.selectedHeroIndex]
        : this.hero?.id || HERO_IDS[this.selectedHeroIndex];
    return {
      screen: this.screen,
      stageIndex: this.stageIndex,
      heroId,
      heroHp: this.hero?.hp ?? 0,
      heroMaxHp: this.hero?.maxHp ?? 0,
      orbs: this.hero?.orbs ?? 0,
      lives: this.hero?.lives ?? 0,
      score: this.score,
      credits: this.credits,
      cameraX: Math.round(this.cameraX),
      cameraLocked: this.cameraLockX !== null,
      enemyCount: this.enemies.filter((e) => !e.dead).length,
      bossName: this.boss?.name || null,
      bossHp: this.boss?.hp ?? 0,
      bossPhase: this.boss?.phase ?? 0,
      mountMounted: this.hero?.mount?.id || null,
      showGoArrow: this.showGoArrow,
      waveIndex: this.waveIndex,
      attackKind: this.hero?.attackKind || '',
      shieldOut: Boolean(this.hero?.shieldOut),
      ringOrbitTimer: Number((this.hero?.ringOrbitTimer || 0).toFixed(2)),
      moveCallout: this.moveCallout || '',
    };
  }

  jumpTo(options = {}) {
    if (options.heroId) {
      const idx = HERO_IDS.indexOf(options.heroId);
      if (idx >= 0) {
        this.selectedHeroIndex = idx;
        this.hero = this._createHero(options.heroId);
      }
    }

    if (options.stageIndex !== undefined) {
      this.stageIndex = clamp(options.stageIndex, 0, STAGES.length - 1);
    }

    if (options.bonus) {
      this.startBonusRound();
      this._spawnEnemy('thief_magic', 330, 186, { side: 'right' });
      this._spawnEnemy('thief_food', 110, 214, { side: 'left' });
    } else if (options.screen && options.screen !== STATES.PLAYING) {
      if (options.screen === STATES.TITLE) this.goToTitle();
      else if (options.screen === STATES.SELECT) this.goToSelect();
      else if (options.screen === STATES.MAP) this.goToMap(this.stageIndex);
      else if (options.screen === STATES.CONTINUE) {
        this.credits = options.credits ?? 3;
        this.startContinue();
      } else if (options.screen === STATES.GAME_OVER) this.startGameOver();
      else if (options.screen === STATES.VICTORY) this.startVictory();
      else if (options.screen === STATES.STAGE_CLEAR) {
        this.startStage(this.stageIndex);
        this.startStageClear();
      } else {
        this.screen = options.screen;
      }
    } else {
      this.startStage(this.stageIndex);
      const stage = STAGES[this.stageIndex];

      if (options.boss && stage.boss) {
        this.waveIndex = (stage.waves || []).length;
        this.hero.x = stage.boss.lockX + 95;
        this.hero.y = 198;
        this.pendingMountSpawns = this.pendingMountSpawns.filter((m) => m.x >= stage.boss.lockX - 40);
        this._triggerBoss(stage.boss);
        this._materializeNearbyMounts();
        if (options.doomPhase && this.boss) {
          this.boss.phase = options.doomPhase;
          this._applyBossPhaseMetadata(this.boss, options.doomPhase);
          if (this.boss.id === 'doctor_doom') {
            if (options.doomPhase === 2) {
              this.boss.hp = Math.round(this.boss.maxHp * 0.55);
              this._showBanner('PHASE 2: SORCERER OF THE WORLD HEART!', 2.6);
            } else if (options.doomPhase === 3) {
              this.boss.hp = Math.round(this.boss.maxHp * 0.25);
              this.boss.z = 16;
              this._showBanner('PHASE 3: GOD EMPEROR DOOM!', 2.8);
            }
          }
        }
        if (options.activeWitch && this.boss) {
          this.boss.activeWitch = options.activeWitch;
        }
      } else if (options.waveIndex !== undefined && stage.waves?.[options.waveIndex]) {
        const w = stage.waves[options.waveIndex];
        this.waveIndex = options.waveIndex;
        this.hero.x = w.lockX + 110;
        this.hero.y = 196;
        this.pendingMountSpawns = this.pendingMountSpawns.filter((m) => m.x >= w.lockX - 40);
        this._triggerWave(w);
        this._materializeNearbyMounts();
      }
    }

    if (options.orbs !== undefined && this.hero) {
      this.hero.orbs = clamp(options.orbs, 0, this.hero.maxOrbs);
    }
    if (options.hp !== undefined && this.hero) {
      this.hero.hp = clamp(options.hp, 1, this.hero.maxHp);
    }
    if (options.mount && MOUNTS[options.mount]) {
      const m = this._spawnMount(options.mount, this.hero.x + 24, this.hero.y, null);
      if (options.mountMounted !== false) {
        this._mountVehicle(m);
      }
    }
    if (options.triggerMagic && this.hero) {
      if (this.hero.orbs < 1) this.hero.orbs = this.hero.maxOrbs;
      this._startHeroMagic();
    }
    if (options.triggerCharge && this.hero) {
      this._executeHeroChargeMove();
    }
    if (options.ringOrbit && this.hero) {
      this.hero.ringOrbitTimer = 4.0;
    }

    return this.getStateSummary();
  }
}
