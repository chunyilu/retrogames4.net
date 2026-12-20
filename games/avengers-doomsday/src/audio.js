// Pure Web Audio API 16-bit Sega System 16B / YM2151 FM-Synth Audio Engine
// Zero external asset dependencies; completely safe in headless/suspended browsers.

const NOTE_FREQ_CACHE = new Map();

function midiToFreq(midi) {
  if (midi == null || midi <= 0) return 0;
  let f = NOTE_FREQ_CACHE.get(midi);
  if (f === undefined) {
    f = 440 * Math.pow(2, (midi - 69) / 12);
    NOTE_FREQ_CACHE.set(midi, f);
  }
  return f;
}

// MIDI helpers: C4=60, D4=62, E4=64, F4=65, G4=67, A4=69, B4=71
const R = 0; // rest

// Track definitions: 16th-note step patterns (length 16 or 32 steps)
const TRACKS = {
  title: {
    bpm: 126,
    leadPatch: 'brass',
    arpPatch: 'bell',
    bassPatch: 'fmbass',
    steps: 32,
    lead: [
      62, R, R, 62, 65, R, 69, R, 74, R, R, 72, 69, R, 65, R,
      67, R, 69, R, 70, R, 69, 67, 65, R, 64, R, 62, R, R, R,
    ],
    arp: [
      50, 57, 62, 57, 50, 57, 65, 57, 50, 57, 62, 57, 53, 60, 65, 60,
      55, 62, 67, 62, 58, 62, 65, 62, 57, 61, 64, 61, 57, 64, 69, 64,
    ],
    bass: [
      38, R, 38, R, 38, R, 50, R, 38, R, 38, R, 41, R, 45, R,
      43, R, 43, R, 46, R, 46, R, 45, R, 45, R, 38, 45, 50, R,
    ],
    kick:  [1,0,0,0, 1,0,0,0, 1,0,1,0, 1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,1,0, 1,0,1,0],
    snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,1, 0,0,0,0, 1,0,0,0, 0,0,0,0, 1,1,0,1],
    hat:   [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,1, 1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,1],
  },

  select: {
    bpm: 134,
    leadPatch: 'synth',
    arpPatch: 'bell',
    bassPatch: 'slap',
    steps: 16,
    lead: [
      69, R, 72, R, 74, R, 72, 69, 67, R, 69, R, 72, R, 76, R,
    ],
    arp: [
      57, 60, 64, 60, 57, 60, 64, 60, 55, 59, 62, 59, 57, 60, 64, 67,
    ],
    bass: [
      45, R, 57, R, 45, 45, R, 52, 43, R, 55, R, 48, R, 43, 45,
    ],
    kick:  [1,0,0,0, 0,0,1,0, 1,0,0,0, 0,0,1,0],
    snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,1],
    hat:   [1,1,1,0, 1,1,1,0, 1,1,1,0, 1,1,1,1],
  },

  stage1: {
    // Earth-616 NY Incursion: Driving Sega System 16B Golden Axe heroic beat 'em up rock
    bpm: 144,
    leadPatch: 'brass',
    arpPatch: 'synth',
    bassPatch: 'slap',
    steps: 32,
    lead: [
      64, R, 64, 67, 71, R, 69, 67, 64, R, 62, 64, 67, R, R, R,
      71, R, 74, 71, 69, R, 67, 64, 66, R, 69, R, 71, R, R, R,
    ],
    arp: [
      52, 55, 59, 55, 52, 55, 59, 55, 48, 52, 55, 52, 50, 54, 57, 54,
      55, 59, 62, 59, 52, 55, 59, 55, 54, 57, 62, 57, 59, 63, 66, 63,
    ],
    bass: [
      40, 40, 52, 40, 40, 40, 50, 47, 36, 36, 48, 36, 38, 38, 50, 38,
      43, 43, 55, 43, 40, 40, 52, 40, 42, 42, 54, 42, 47, 47, 50, 45,
    ],
    kick:  [1,0,0,1, 0,0,1,0, 1,0,0,1, 0,0,1,0, 1,0,0,1, 0,0,1,0, 1,0,1,0, 1,0,0,0],
    snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,1, 0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,1,1],
    hat:   [1,0,1,1, 1,0,1,0, 1,0,1,1, 1,0,1,0, 1,0,1,1, 1,0,1,0, 1,1,1,0, 1,1,1,1],
  },

  stage2: {
    // Earth-10005 X-Mansion Ruins: Urgent 90s arcade X-Men synth-rock
    bpm: 150,
    leadPatch: 'synth',
    arpPatch: 'brass',
    bassPatch: 'fmbass',
    steps: 32,
    lead: [
      69, 72, 74, R, 72, 69, 67, R, 69, 72, 76, R, 74, R, 72, R,
      74, 76, 77, R, 76, 74, 72, R, 71, R, 69, 67, 69, R, R, R,
    ],
    arp: [
      57, 60, 64, 60, 55, 59, 62, 59, 57, 60, 64, 60, 53, 57, 60, 57,
      58, 62, 65, 62, 57, 60, 64, 60, 52, 56, 59, 56, 57, 60, 64, 60,
    ],
    bass: [
      45, 45, 45, 57, 43, 43, 43, 55, 45, 45, 45, 57, 41, 41, 43, 43,
      46, 46, 46, 58, 45, 45, 45, 57, 40, 40, 44, 47, 45, 45, 52, 48,
    ],
    kick:  [1,0,1,0, 0,0,1,0, 1,0,1,0, 0,1,0,0, 1,0,1,0, 0,0,1,0, 1,0,1,0, 1,0,1,0],
    snare: [0,0,0,0, 1,0,0,1, 0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,1, 0,0,0,0, 1,1,0,1],
    hat:   [1,1,1,1, 1,0,1,1, 1,1,1,1, 1,0,1,1, 1,1,1,1, 1,0,1,1, 1,1,1,1, 1,0,1,1],
  },

  stage3: {
    // Earth-828 Latverian Citadel: Baroque gothic castle theme
    bpm: 136,
    leadPatch: 'organ',
    arpPatch: 'bell',
    bassPatch: 'fmbass',
    steps: 32,
    lead: [
      62, R, 65, 69, 70, R, 69, 65, 67, R, 65, 64, 61, R, 64, 69,
      74, R, 72, 70, 69, R, 67, 65, 64, R, 61, 64, 62, R, R, R,
    ],
    arp: [
      50, 53, 57, 62, 58, 62, 65, 62, 55, 58, 62, 58, 49, 52, 57, 61,
      50, 57, 62, 65, 53, 57, 60, 65, 52, 55, 61, 64, 50, 57, 62, 57,
    ],
    bass: [
      38, R, 50, 38, 46, R, 58, 46, 43, R, 55, 43, 45, R, 49, 52,
      38, R, 50, 41, 46, R, 45, 43, 45, R, 49, 45, 38, 45, 38, R,
    ],
    kick:  [1,0,0,0, 1,0,1,0, 1,0,0,0, 1,0,0,1, 1,0,0,0, 1,0,1,0, 1,0,1,0, 1,0,0,0],
    snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,1,1],
    hat:   [1,0,1,0, 1,0,1,1, 1,0,1,0, 1,0,1,1, 1,0,1,0, 1,0,1,1, 1,0,1,0, 1,1,1,1],
  },

  stage4: {
    // End of Time / Yggdrasil: Apocalyptic cosmic heroic march
    bpm: 146,
    leadPatch: 'brass',
    arpPatch: 'bell',
    bassPatch: 'fmbass',
    steps: 32,
    lead: [
      60, R, 67, R, 68, R, 67, 63, 65, R, 63, 62, 60, R, 58, R,
      63, R, 70, R, 72, R, 70, 68, 67, R, 71, R, 72, R, R, R,
    ],
    arp: [
      48, 55, 60, 63, 48, 56, 60, 63, 46, 53, 58, 62, 48, 55, 60, 58,
      51, 58, 63, 67, 53, 60, 65, 68, 55, 59, 62, 67, 60, 67, 72, 67,
    ],
    bass: [
      36, 36, 48, 36, 39, 39, 51, 39, 41, 41, 53, 41, 36, 36, 34, 34,
      39, 39, 51, 39, 41, 41, 53, 41, 43, 43, 55, 43, 48, 48, 43, 46,
    ],
    kick:  [1,0,1,0, 1,0,0,1, 1,0,1,0, 1,0,0,0, 1,0,1,0, 1,0,0,1, 1,1,1,0, 1,0,1,0],
    snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,1,0, 0,0,0,0, 1,0,0,0, 0,0,0,1, 1,0,1,1],
    hat:   [1,1,1,0, 1,1,1,0, 1,1,1,0, 1,1,1,1, 1,1,1,0, 1,1,1,0, 1,1,1,1, 1,1,1,1],
  },

  boss: {
    // Relentless arcade boss battle
    bpm: 156,
    leadPatch: 'synth',
    arpPatch: 'organ',
    bassPatch: 'fmbass',
    steps: 16,
    lead: [
      64, 65, 64, R, 67, R, 70, R, 69, 67, 65, 64, 62, R, 63, R,
    ],
    arp: [
      52, 58, 64, 58, 52, 58, 64, 58, 53, 59, 65, 59, 51, 57, 63, 57,
    ],
    bass: [
      40, 40, 41, 40, 40, 40, 46, 45, 40, 40, 41, 40, 43, 42, 41, 39,
    ],
    kick:  [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,1],
    snare: [0,0,0,0, 1,0,0,1, 0,0,0,0, 1,0,1,0],
    hat:   [1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,1],
  },

  doom: {
    // God Emperor Doom Final Boss: Intense baroque dark metal FM symphony
    bpm: 162,
    leadPatch: 'organ',
    arpPatch: 'brass',
    bassPatch: 'fmbass',
    steps: 32,
    lead: [
      62, R, 63, 62, 69, R, 68, 69, 74, R, 73, 74, 77, R, 76, 74,
      70, R, 69, 67, 69, R, 65, 64, 62, 65, 69, 74, 73, R, 69, R,
    ],
    arp: [
      50, 57, 62, 65, 50, 57, 62, 65, 53, 57, 62, 69, 58, 62, 65, 70,
      55, 58, 62, 67, 52, 55, 61, 64, 50, 53, 57, 62, 49, 52, 57, 61,
    ],
    bass: [
      38, 38, 39, 38, 38, 38, 45, 44, 38, 38, 50, 38, 46, 46, 45, 43,
      43, 43, 55, 43, 45, 45, 49, 52, 38, 38, 41, 45, 49, 49, 45, 43,
    ],
    kick:  [1,1,0,1, 1,0,1,0, 1,1,0,1, 1,0,1,1, 1,1,0,1, 1,0,1,0, 1,0,1,0, 1,1,1,1],
    snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,1, 0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,1,1],
    hat:   [1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,1],
  },

  bonus: {
    // Classic Golden Axe Campfire Thief-Imp kicking bonus round
    bpm: 152,
    leadPatch: 'bell',
    arpPatch: 'synth',
    bassPatch: 'slap',
    steps: 16,
    lead: [
      69, R, 72, 71, 69, R, 64, R, 67, R, 71, 69, 67, R, 64, R,
    ],
    arp: [
      57, R, 60, R, 64, R, 60, R, 55, R, 59, R, 62, R, 59, R,
    ],
    bass: [
      45, R, 52, R, 45, R, 48, R, 43, R, 50, R, 43, R, 47, R,
    ],
    kick:  [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,1,0],
    snare: [0,0,1,0, 0,0,1,0, 0,0,1,0, 0,1,0,1],
    hat:   [1,0,1,1, 1,0,1,1, 1,0,1,1, 1,0,1,1],
  },

  victory: {
    // Triumphant Multiverse Restored Fanfare
    bpm: 122,
    leadPatch: 'brass',
    arpPatch: 'bell',
    bassPatch: 'fmbass',
    steps: 32,
    lead: [
      60, R, 64, 67, 72, R, R, 71, 72, R, 74, R, 76, R, R, R,
      77, R, 76, 74, 72, R, 67, R, 69, R, 71, R, 72, R, R, R,
    ],
    arp: [
      48, 52, 55, 60, 52, 55, 60, 64, 53, 57, 60, 65, 55, 59, 62, 67,
      53, 57, 60, 65, 48, 52, 55, 60, 55, 59, 62, 67, 48, 55, 60, 64,
    ],
    bass: [
      36, R, 48, R, 40, R, 48, R, 41, R, 53, R, 43, R, 55, R,
      41, R, 53, R, 36, R, 48, R, 43, R, 55, 47, 48, R, 36, R,
    ],
    kick:  [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,1,0, 1,0,0,0, 1,0,0,0, 1,0,1,0, 1,0,0,0],
    snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,1, 0,0,0,0, 1,0,0,0, 0,0,0,0, 1,1,1,0],
    hat:   [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
  },
};

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.bgmGain = null;
    this.sfxGain = null;
    this.noiseBuffer = null;

    this.muted = false;
    this.currentTrack = null;
    this.stepIndex = 0;
    this.nextStepTime = 0;
    this.schedulerId = null;
  }

  _ensureContext() {
    if (this.ctx) return this.ctx;
    try {
      const AudioCtx =
        typeof window !== 'undefined' &&
        (window.AudioContext || window.webkitAudioContext);
      if (!AudioCtx) return null;

      const ctx = new AudioCtx();
      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : 0.52;
      master.connect(ctx.destination);

      const bgmGain = ctx.createGain();
      bgmGain.gain.value = 0.42;
      bgmGain.connect(master);

      const sfxGain = ctx.createGain();
      sfxGain.gain.value = 0.85;
      sfxGain.connect(master);

      this.ctx = ctx;
      this.masterGain = master;
      this.bgmGain = bgmGain;
      this.sfxGain = sfxGain;
      this.noiseBuffer = this._createNoiseBuffer(ctx);
      return ctx;
    } catch {
      return null;
    }
  }

  _createNoiseBuffer(ctx) {
    const length = Math.floor(ctx.sampleRate * 1.2);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let seed = 0x51a7;
    for (let i = 0; i < length; i++) {
      seed = (seed * 16807) % 2147483647;
      data[i] = ((seed / 2147483647) * 2 - 1);
    }
    return buffer;
  }

  _isReady() {
    const ctx = this._ensureContext();
    if (!ctx) return false;
    if (this.muted) return false;
    return ctx.state === 'running';
  }

  unlock() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended') {
        const res = ctx.resume();
        if (res && typeof res.catch === 'function') {
          res.catch(() => {});
        }
      }
      if (this.currentTrack && !this.schedulerId) {
        this._startScheduler();
      }
    } catch {
      // Ignore autoplay errors in restricted/headless contexts
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.masterGain && this.ctx) {
      try {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(this.muted ? 0 : 0.52, now);
      } catch {
        // Ignore
      }
    }
    return this.muted;
  }

  isMuted() {
    return this.muted;
  }

  playBgm(trackName) {
    if (!trackName || !TRACKS[trackName]) return;
    if (this.currentTrack === trackName && this.schedulerId) return;
    this.currentTrack = trackName;
    this.stepIndex = 0;
    const ctx = this._ensureContext();
    if (!ctx) return;
    this.nextStepTime = ctx.currentTime + 0.05;
    this._startScheduler();
  }

  stopBgm() {
    this.currentTrack = null;
    if (this.schedulerId) {
      clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
  }

  _startScheduler() {
    if (this.schedulerId) clearInterval(this.schedulerId);
    if (typeof setInterval === 'undefined') return;
    this.schedulerId = setInterval(() => {
      this._tickScheduler();
    }, 25);
  }

  _tickScheduler() {
    if (!this.currentTrack || !this.ctx || this.muted) return;
    if (this.ctx.state !== 'running') {
      this.nextStepTime = this.ctx.currentTime + 0.05;
      return;
    }
    const track = TRACKS[this.currentTrack];
    if (!track) return;

    const stepDur = 60 / track.bpm / 4; // 16th note
    const lookahead = 0.12;
    const now = this.ctx.currentTime;

    if (this.nextStepTime < now - 0.25) {
      this.nextStepTime = now + 0.04;
    }

    while (this.nextStepTime < now + lookahead) {
      this._scheduleStep(track, this.stepIndex, this.nextStepTime, stepDur);
      this.stepIndex = (this.stepIndex + 1) % track.steps;
      this.nextStepTime += stepDur;
    }
  }

  _scheduleStep(track, idx, time, stepDur) {
    const leadNote = track.lead[idx % track.lead.length];
    if (leadNote > 0) {
      this._playFmPatch(track.leadPatch, midiToFreq(leadNote), time, stepDur * 1.65, 0.20, this.bgmGain);
    }

    const arpNote = track.arp[idx % track.arp.length];
    if (arpNote > 0) {
      this._playFmPatch(track.arpPatch, midiToFreq(arpNote), time, stepDur * 0.85, 0.095, this.bgmGain);
    }

    const bassNote = track.bass[idx % track.bass.length];
    if (bassNote > 0) {
      this._playFmPatch(track.bassPatch, midiToFreq(bassNote), time, stepDur * 0.92, 0.24, this.bgmGain);
    }

    if (track.kick[idx % track.kick.length]) {
      this._playDrumKick(time, 0.28, this.bgmGain);
    }
    if (track.snare[idx % track.snare.length]) {
      this._playDrumSnare(time, 0.17, this.bgmGain);
    }
    if (track.hat[idx % track.hat.length]) {
      this._playDrumHat(time, 0.075, this.bgmGain);
    }
  }

  // YM2151-inspired 2-op FM synthesizer patches
  _playFmPatch(patch, freq, time, dur, volume, dest) {
    if (!this.ctx || !dest || freq <= 0) return;
    try {
      const ctx = this.ctx;
      const car = ctx.createOscillator();
      const mod = ctx.createOscillator();
      const modGain = ctx.createGain();
      const env = ctx.createGain();

      let carType = 'sine';
      let modType = 'sine';
      let ratio = 2;
      let modDepth = freq * 1.5;
      let attack = 0.008;
      let decayMod = dur * 0.6;

      switch (patch) {
        case 'brass':
          carType = 'sawtooth';
          modType = 'sine';
          ratio = 1.0;
          modDepth = freq * 1.4;
          attack = 0.015;
          decayMod = dur * 0.45;
          break;
        case 'slap':
          carType = 'triangle';
          modType = 'sine';
          ratio = 2.0;
          modDepth = freq * 3.8;
          attack = 0.004;
          decayMod = Math.min(0.08, dur * 0.5);
          break;
        case 'fmbass':
          carType = 'sawtooth';
          modType = 'triangle';
          ratio = 1.0;
          modDepth = freq * 2.2;
          attack = 0.005;
          decayMod = Math.min(0.11, dur * 0.6);
          break;
        case 'bell':
          carType = 'sine';
          modType = 'sine';
          ratio = 3.5;
          modDepth = freq * 2.4;
          attack = 0.004;
          decayMod = dur * 0.7;
          break;
        case 'organ':
          carType = 'square';
          modType = 'sine';
          ratio = 2.0;
          modDepth = freq * 0.9;
          attack = 0.01;
          decayMod = dur * 0.8;
          break;
        default: // 'synth'
          carType = 'square';
          modType = 'triangle';
          ratio = 2.0;
          modDepth = freq * 1.25;
          attack = 0.006;
          decayMod = dur * 0.5;
          break;
      }

      car.type = carType;
      mod.type = modType;
      car.frequency.setValueAtTime(freq, time);
      mod.frequency.setValueAtTime(freq * ratio, time);

      modGain.gain.setValueAtTime(modDepth, time);
      modGain.gain.exponentialRampToValueAtTime(Math.max(1, modDepth * 0.12), time + Math.max(0.02, decayMod));

      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(volume, time + attack);
      env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

      mod.connect(modGain);
      modGain.connect(car.frequency);
      car.connect(env);
      env.connect(dest);

      car.start(time);
      mod.start(time);
      car.stop(time + dur + 0.02);
      mod.stop(time + dur + 0.02);
    } catch {
      // Safe fallback
    }
  }

  _playDrumKick(time, vol, dest) {
    try {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(148, time);
      osc.frequency.exponentialRampToValueAtTime(42, time + 0.09);

      gain.gain.setValueAtTime(vol, time);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.12);

      osc.connect(gain);
      gain.connect(dest);
      osc.start(time);
      osc.stop(time + 0.13);
    } catch {
      // Ignore
    }
  }

  _playDrumSnare(time, vol, dest) {
    try {
      const ctx = this.ctx;
      if (this.noiseBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1800, time);
        filter.Q.value = 0.8;

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(vol, time);
        gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.11);

        src.connect(filter);
        filter.connect(gain);
        gain.connect(dest);
        src.start(time);
        src.stop(time + 0.12);
      }

      const body = ctx.createOscillator();
      const bodyGain = ctx.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(210, time);
      body.frequency.exponentialRampToValueAtTime(110, time + 0.06);
      bodyGain.gain.setValueAtTime(vol * 0.65, time);
      bodyGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.07);
      body.connect(bodyGain);
      bodyGain.connect(dest);
      body.start(time);
      body.stop(time + 0.08);
    } catch {
      // Ignore
    }
  }

  _playDrumHat(time, vol, dest) {
    try {
      if (!this.noiseBuffer) return;
      const ctx = this.ctx;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(7200, time);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(vol, time);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.038);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      src.start(time);
      src.stop(time + 0.045);
    } catch {
      // Ignore
    }
  }

  _playNoiseBurst(time, dur, filterType, freqStart, freqEnd, vol, q = 1) {
    if (!this.noiseBuffer || !this.ctx || !this.sfxGain) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(freqStart, time);
    if (freqEnd && freqEnd !== freqStart) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), time + dur);
    }

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(time);
    src.stop(time + dur + 0.02);
  }

  _playTone(time, dur, type, fStart, fEnd, vol) {
    if (!this.ctx || !this.sfxGain) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(fStart, time);
    if (fEnd && fEnd !== fStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, fEnd), time + dur);
    }
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + Math.min(0.008, dur * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  playSfx(name) {
    if (!this._isReady()) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;

    try {
      switch (name) {
        case 'hit':
          this._playTone(t, 0.09, 'triangle', 195, 58, 0.42);
          this._playNoiseBurst(t, 0.065, 'bandpass', 1400, 420, 0.34, 1.1);
          break;

        case 'heavy':
          this._playTone(t, 0.17, 'sawtooth', 160, 38, 0.48);
          this._playTone(t, 0.14, 'square', 280, 72, 0.25);
          this._playNoiseBurst(t, 0.13, 'lowpass', 2200, 260, 0.45, 0.8);
          break;

        case 'slash':
          this._playNoiseBurst(t, 0.11, 'bandpass', 3400, 900, 0.32, 1.8);
          this._playTone(t, 0.08, 'sawtooth', 620, 220, 0.14);
          break;

        case 'block':
          this._playFmPatch('bell', 580, t, 0.16, 0.34, this.sfxGain);
          this._playFmPatch('bell', 820, t, 0.14, 0.26, this.sfxGain);
          this._playNoiseBurst(t, 0.05, 'highpass', 4000, 2500, 0.22);
          break;

        case 'jump':
          this._playTone(t, 0.14, 'square', 210, 560, 0.20);
          this._playTone(t + 0.02, 0.12, 'triangle', 320, 680, 0.14);
          break;

        case 'dash':
          this._playNoiseBurst(t, 0.12, 'bandpass', 900, 2800, 0.26, 1.4);
          this._playTone(t, 0.10, 'sawtooth', 180, 440, 0.18);
          break;

        case 'plunge':
          this._playTone(t, 0.18, 'sawtooth', 760, 140, 0.28);
          this._playNoiseBurst(t + 0.06, 0.14, 'lowpass', 1800, 220, 0.34);
          break;

        case 'throw':
          this._playNoiseBurst(t, 0.16, 'bandpass', 700, 2400, 0.26, 1.5);
          this._playTone(t, 0.16, 'triangle', 220, 520, 0.24);
          break;

        case 'hurt':
          this._playTone(t, 0.15, 'sawtooth', 260, 78, 0.36);
          this._playTone(t + 0.04, 0.12, 'square', 175, 65, 0.26);
          this._playNoiseBurst(t, 0.09, 'bandpass', 1100, 350, 0.25);
          break;

        case 'ko':
          this._playTone(t, 0.34, 'sawtooth', 310, 52, 0.38);
          this._playTone(t + 0.07, 0.28, 'square', 220, 44, 0.26);
          this._playNoiseBurst(t, 0.24, 'lowpass', 1500, 180, 0.32);
          break;

        case 'magic':
          this._playTone(t, 0.85, 'sawtooth', 95, 36, 0.44);
          this._playNoiseBurst(t, 0.85, 'bandpass', 400, 3200, 0.42, 0.9);
          [62, 69, 74, 77, 81, 86].forEach((midi, i) => {
            this._playFmPatch('brass', midiToFreq(midi), t + i * 0.055, 0.55, 0.22, this.sfxGain);
            this._playFmPatch('bell', midiToFreq(midi + 12), t + i * 0.055 + 0.02, 0.48, 0.14, this.sfxGain);
          });
          break;

        case 'pickup_orb':
          [74, 78, 81, 86].forEach((m, i) => {
            this._playFmPatch('bell', midiToFreq(m), t + i * 0.045, 0.20, 0.24, this.sfxGain);
          });
          break;

        case 'pickup_food':
          [60, 64, 67, 72].forEach((m, i) => {
            this._playTone(t + i * 0.05, 0.12, 'triangle', midiToFreq(m), midiToFreq(m) * 1.02, 0.24);
          });
          break;

        case 'thief':
          [79, 84, 79, 86].forEach((m, i) => {
            this._playTone(t + i * 0.04, 0.055, 'square', midiToFreq(m), midiToFreq(m) * 1.12, 0.16);
          });
          break;

        case 'mount':
          this._playFmPatch('brass', 146.8, t, 0.16, 0.32, this.sfxGain);
          this._playFmPatch('brass', 220.0, t + 0.08, 0.22, 0.32, this.sfxGain);
          this._playTone(t, 0.18, 'sawtooth', 120, 260, 0.20);
          break;

        case 'laser':
          this._playTone(t, 0.20, 'sawtooth', 1350, 260, 0.28);
          this._playTone(t, 0.18, 'square', 980, 190, 0.20);
          this._playNoiseBurst(t, 0.14, 'bandpass', 2800, 900, 0.16, 2.2);
          break;

        case 'flame':
          this._playNoiseBurst(t, 0.28, 'lowpass', 1400, 320, 0.40, 0.7);
          this._playTone(t, 0.22, 'sawtooth', 110, 68, 0.22);
          break;

        case 'explosion':
          this._playTone(t, 0.42, 'sine', 130, 26, 0.55);
          this._playTone(t, 0.32, 'sawtooth', 92, 28, 0.32);
          this._playNoiseBurst(t, 0.48, 'lowpass', 2400, 140, 0.50, 0.6);
          break;

        case 'go':
          this._playFmPatch('brass', midiToFreq(67), t, 0.14, 0.32, this.sfxGain);
          this._playFmPatch('brass', midiToFreq(72), t + 0.11, 0.28, 0.36, this.sfxGain);
          this._playFmPatch('bell', midiToFreq(84), t + 0.11, 0.30, 0.18, this.sfxGain);
          break;

        case 'select':
          this._playTone(t, 0.055, 'square', 520, 740, 0.18);
          break;

        case 'confirm':
          this._playFmPatch('bell', midiToFreq(72), t, 0.12, 0.25, this.sfxGain);
          this._playFmPatch('brass', midiToFreq(79), t + 0.07, 0.22, 0.28, this.sfxGain);
          break;

        case 'coin':
          this._playTone(t, 0.09, 'square', 987.77, 987.77, 0.24);
          this._playTone(t + 0.085, 0.32, 'square', 1318.51, 1318.51, 0.26);
          break;

        case 'boss_roar':
          this._playTone(t, 0.62, 'sawtooth', 120, 42, 0.44);
          this._playFmPatch('brass', 92, t, 0.58, 0.38, this.sfxGain);
          this._playFmPatch('brass', 98, t + 0.05, 0.55, 0.32, this.sfxGain);
          this._playNoiseBurst(t, 0.52, 'bandpass', 620, 180, 0.34, 1.2);
          break;

        case 'stage_clear': {
          const notes = [60, 64, 67, 72, 71, 72, 76];
          const times = [0, 0.09, 0.18, 0.28, 0.42, 0.50, 0.60];
          const durs  = [0.10, 0.10, 0.12, 0.16, 0.09, 0.11, 0.45];
          notes.forEach((m, i) => {
            this._playFmPatch('brass', midiToFreq(m), t + times[i], durs[i], 0.28, this.sfxGain);
            this._playFmPatch('bell', midiToFreq(m + 12), t + times[i], durs[i], 0.13, this.sfxGain);
          });
          break;
        }

        case 'shield_throw':
          // Spinning vibranium boomerang aerodynamic zip + harmonic shimmer
          this._playNoiseBurst(t, 0.16, 'bandpass', 2600, 950, 0.28, 2.4);
          this._playFmPatch('bell', 740, t, 0.14, 0.22, this.sfxGain);
          this._playTone(t + 0.02, 0.15, 'triangle', 540, 310, 0.18);
          break;

        case 'shield_clang':
          // Iconic resonant Vibranium ricochet ping
          this._playFmPatch('bell', 988, t, 0.22, 0.34, this.sfxGain);
          this._playFmPatch('bell', 1480, t + 0.015, 0.18, 0.26, this.sfxGain);
          this._playTone(t, 0.08, 'triangle', 420, 220, 0.20);
          this._playNoiseBurst(t, 0.05, 'highpass', 3800, 2400, 0.18);
          break;

        case 'ring_snap':
          // Mystic golden Ten-Rings whip-crack + crystalline chime
          this._playNoiseBurst(t, 0.09, 'bandpass', 4200, 1600, 0.30, 2.0);
          this._playFmPatch('bell', 1175, t, 0.16, 0.26, this.sfxGain);
          this._playFmPatch('bell', 1568, t + 0.03, 0.15, 0.20, this.sfxGain);
          break;

        case 'thunderclap':
          // Massive Thing shockwave slam + sonic crack
          this._playTone(t, 0.30, 'sine', 140, 28, 0.58);
          this._playTone(t, 0.20, 'sawtooth', 240, 52, 0.34);
          this._playNoiseBurst(t, 0.26, 'bandpass', 1900, 280, 0.52, 0.7);
          break;

        case 'boulder':
          // Craggy earth-rip rumble + heavy boulder launch/impact
          this._playTone(t, 0.28, 'sawtooth', 110, 34, 0.44);
          this._playNoiseBurst(t, 0.24, 'lowpass', 1200, 180, 0.46, 0.9);
          this._playTone(t + 0.04, 0.14, 'triangle', 170, 58, 0.26);
          break;

        case 'optic_beam':
          // Blazing Cyclops full-power ruby-quartz optic beam roar
          this._playTone(t, 0.34, 'sawtooth', 1480, 340, 0.32);
          this._playTone(t, 0.34, 'square', 740, 210, 0.24);
          this._playFmPatch('synth', 440, t, 0.32, 0.22, this.sfxGain);
          this._playNoiseBurst(t, 0.30, 'bandpass', 3400, 1100, 0.28, 1.8);
          break;

        case 'charge_ready':
          // Crisp two-note arcade power-charged chime
          this._playFmPatch('bell', midiToFreq(76), t, 0.10, 0.24, this.sfxGain);
          this._playFmPatch('bell', midiToFreq(83), t + 0.06, 0.20, 0.30, this.sfxGain);
          break;

        default:
          this._playTone(t, 0.06, 'square', 440, 330, 0.15);
          break;
      }
    } catch {
      // Safe no-op on any Web Audio quirk
    }
  }
}

export const audio = new AudioEngine();
