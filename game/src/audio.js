// audio.js — every sound is synthesised with WebAudio: no files, no network.
// Water lap and birdsong form the bed; casts, splashes, bites and the reel sit on top.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  // Browsers only allow audio after a gesture, so the game calls this on first input.
  wake() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.55;
    this.master.connect(this.ctx.destination);
    this.startWaterBed();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.55;
    return this.muted;
  }

  tone(freq, dur, type = 'sine', gain = 0.2, slideTo = null, delay = 0) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    amp.gain.setValueAtTime(0, t0);
    amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(this.master);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }

  noise(dur, filterFreq, gain = 0.2, delay = 0, sweepTo = null) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource(); src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass'; filter.frequency.setValueAtTime(filterFreq, t0); filter.Q.value = 0.8;
    if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
    const amp = this.ctx.createGain(); amp.gain.value = gain;
    src.connect(filter).connect(amp).connect(this.master);
    src.start(t0);
  }

  startWaterBed() {
    const len = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const white = Math.random() * 2 - 1; last = (last + 0.02 * white) / 1.02; data[i] = last * 3.2; }
    const src = this.ctx.createBufferSource(); src.buffer = buffer; src.loop = true;
    const filter = this.ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 520;
    const amp = this.ctx.createGain(); amp.gain.value = 0.055;
    const lfo = this.ctx.createOscillator(); lfo.frequency.value = 0.14;
    const lfoGain = this.ctx.createGain(); lfoGain.gain.value = 0.028;
    lfo.connect(lfoGain).connect(amp.gain);
    src.connect(filter).connect(amp).connect(this.master);
    src.start(); lfo.start();
  }

  birdChirp() { const f = 2400 + Math.random() * 900; this.tone(f, 0.14, 'sine', 0.035, f * 1.35); this.tone(f * 1.12, 0.11, 'sine', 0.028, f * 0.9, 0.16); }
  castWhoosh(power) { this.noise(0.42, 500, 0.16, 0, 2400 + power * 1600); }
  splash(big = false) { this.noise(big ? 0.55 : 0.3, big ? 700 : 1100, big ? 0.34 : 0.2, 0, 320); this.tone(big ? 180 : 260, 0.18, 'sine', 0.08, 90); }
  nibble() { this.tone(880, 0.07, 'triangle', 0.07, 620); }
  biteAlarm() { this.tone(1320, 0.12, 'square', 0.07); this.tone(1760, 0.16, 'square', 0.07, null, 0.1); }
  reelClick() { this.noise(0.03, 3200, 0.05); }
  lineStrain(tension) { this.tone(180 + tension * 5.2, 0.09, 'sawtooth', 0.025); }
  snap() { this.noise(0.16, 2600, 0.3, 0, 500); this.tone(1400, 0.22, 'triangle', 0.12, 240); }
  coin() { this.tone(1568, 0.1, 'triangle', 0.1); this.tone(2093, 0.18, 'triangle', 0.1, null, 0.07); }
  catchJingle(rarity) {
    const notes = [523, 659, 784, 1047, 1319];
    notes.slice(0, 2 + rarity).forEach((f, i) => this.tone(f, 0.34, 'triangle', 0.13, null, i * 0.09));
    if (rarity >= 4) this.noise(0.7, 5200, 0.05, 0.1);
  }
  questDone() { [784, 988, 1175].forEach((f, i) => this.tone(f, 0.26, 'triangle', 0.11, null, i * 0.08)); }
  uiClick() { this.tone(740, 0.06, 'triangle', 0.06, 560); }
  buy() { this.coin(); this.tone(1175, 0.2, 'triangle', 0.1, null, 0.14); }
  deny() { this.tone(220, 0.18, 'square', 0.05, 180); }
}
