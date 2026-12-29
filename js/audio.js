// Procedural Web Audio soundscape for Fjord Thermophile
export class FjordAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.started = false;
    this.droneGain = null;
  }

  unlock() {
    if (this.started) {
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.started = true;

    // Soft underwater geothermal drone
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    this.droneGain = this.ctx.createGain();

    osc1.type = "sine";
    osc1.frequency.value = 55;
    osc2.type = "triangle";
    osc2.frequency.value = 82.4;

    filter.type = "lowpass";
    filter.frequency.value = 180;

    this.droneGain.gain.value = this.muted ? 0 : 0.035;

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(this.droneGain);
    this.droneGain.connect(this.ctx.destination);

    osc1.start();
    osc2.start();
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.droneGain && this.ctx) {
      this.droneGain.gain.setTargetAtTime(muted ? 0 : 0.035, this.ctx.currentTime, 0.08);
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  playTone(freq, endFreq, duration, volume = 0.06, type = "sine") {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  pulse() {
    this.playTone(190, 72, 0.35, 0.08, "sine");
    this.playTone(380, 210, 0.22, 0.03, "triangle");
  }

  collect() {
    const base = 420 + Math.random() * 200;
    this.playTone(base, base * 1.25, 0.14, 0.032, "sine");
  }

  spawn() {
    this.playTone(320, 560, 0.24, 0.055, "triangle");
  }

  surge() {
    this.playTone(95, 220, 0.5, 0.09, "sawtooth");
    this.playTone(140, 68, 0.55, 0.06, "sine");
  }

  seed() {
    this.playTone(260, 520, 0.3, 0.06, "sine");
    this.playTone(390, 660, 0.35, 0.04, "triangle");
  }

  // Crisp ice cracking sound (short filtered noise/frequency snap)
  iceCrack() {
    this.playTone(1400 + Math.random() * 400, 180, 0.14, 0.055, "sawtooth");
    this.playTone(900, 260, 0.09, 0.035, "square");
  }

  // Warm machine activation chime when a thermophile rig locks into alignment
  activate() {
    this.playTone(220, 440, 0.28, 0.07, "triangle");
    this.playTone(330, 660, 0.34, 0.05, "sine");
  }
}
