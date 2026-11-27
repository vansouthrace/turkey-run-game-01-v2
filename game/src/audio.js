/* audio.js — all sound is synthesized live with WebAudio oscillators.
   No audio files, no network. A tiny cheerful music loop runs under play. */

const AudioEngine = {
  ctx: null,
  master: null,
  musicGain: null,
  muted: false,
  musicTimer: null,
  musicStep: 0,

  /* Must be called from a user gesture at least once (title click / key). */
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.ctx.destination);
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.16;
    this.musicGain.connect(this.master);
  },

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  },

  /* One short oscillator blip with a pitch slide and an envelope. */
  blip(freqA, freqB, dur, type, vol, when) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + (when || 0);
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freqA, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqB), t0 + dur);
    g.gain.setValueAtTime(vol || 0.25, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g); g.connect(this.master);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  },

  /* A burst of filtered noise (used for thuds and wing flaps). */
  noise(dur, vol, freq) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass'; filt.frequency.value = freq || 800;
    const g = this.ctx.createGain();
    g.gain.value = vol || 0.3;
    src.connect(filt); filt.connect(g); g.connect(this.master);
    src.start(t0);
  },

  gobble() {
    /* The turkey's signature: three fast pitch-wobbling honks. */
    if (!this.ctx || this.muted) return;
    for (let i = 0; i < 3; i++) {
      this.blip(340 - i * 40, 180, 0.09, 'sawtooth', 0.22, i * 0.11);
      this.blip(680 - i * 80, 360, 0.07, 'square', 0.10, i * 0.11);
    }
    this.noise(0.12, 0.10, 1200);
  },

  jump()   { this.blip(300, 620, 0.14, 'sine', 0.22); this.noise(0.08, 0.08, 2400); },
  dash()   { this.noise(0.22, 0.25, 1800); this.blip(220, 660, 0.18, 'sawtooth', 0.12); },
  pickup() { this.blip(660, 990, 0.10, 'sine', 0.25); this.blip(990, 1320, 0.12, 'sine', 0.20, 0.08); },
  power()  { [523, 659, 784, 1047].forEach((f, i) => this.blip(f, f, 0.14, 'triangle', 0.22, i * 0.07)); },
  hit()    { this.noise(0.25, 0.4, 500); this.blip(180, 55, 0.28, 'sawtooth', 0.3); },
  bark()   { this.blip(220, 110, 0.09, 'square', 0.2); this.blip(200, 90, 0.09, 'square', 0.2, 0.12); },
  knifeWhoosh() { this.noise(0.16, 0.14, 3200); },
  stageClear() {
    [523, 659, 784, 1047, 1319].forEach((f, i) => this.blip(f, f, 0.2, 'triangle', 0.24, i * 0.09));
  },
  caught() {
    [392, 370, 349, 311].forEach((f, i) => this.blip(f, f * 0.94, 0.3, 'sawtooth', 0.2, i * 0.16));
  },
  escaped() {
    [523, 659, 784, 1047, 784, 1047, 1319, 1568].forEach((f, i) =>
      this.blip(f, f, 0.22, 'triangle', 0.24, i * 0.11));
  },

  /* ---- background music: a bouncy 8-step bass + pluck loop ---- */
  startMusic() {
    this.ensure();
    if (!this.ctx || this.musicTimer) return;
    const bass = [131, 0, 165, 0, 196, 0, 165, 0];
    const pluck = [523, 0, 659, 784, 659, 0, 587, 0];
    this.musicStep = 0;
    this.musicTimer = setInterval(() => {
      if (this.muted || !this.ctx) { this.musicStep++; return; }
      const i = this.musicStep % 8;
      const b = bass[i], p = pluck[i];
      if (b) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle'; osc.frequency.value = b;
        g.gain.setValueAtTime(0.5, this.ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.22);
        osc.connect(g); g.connect(this.musicGain);
        osc.start(); osc.stop(this.ctx.currentTime + 0.24);
      }
      if (p) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'square'; osc.frequency.value = p;
        g.gain.setValueAtTime(0.16, this.ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.16);
        osc.connect(g); g.connect(this.musicGain);
        osc.start(); osc.stop(this.ctx.currentTime + 0.18);
      }
      this.musicStep++;
    }, 210);
  },

  stopMusic() {
    if (this.musicTimer) { clearInterval(this.musicTimer); this.musicTimer = null; }
  },
};
