/* ════════════════════════════════════════════════════════════
   game/sound.js — SoundManager. All SFX generated procedurally
   with the Web Audio API (no audio files).
   ════════════════════════════════════════════════════════════ */

class SoundManager {
  constructor() {
    this.ctx = null;
    this.masterVolume = 0.7;
    this.sfxVolume = 1.0;
    this.muted = localStorage.getItem("ramMuted") === "1";
    this._lastHit = 0;
  }

  // Lazily create / resume the context (must follow a user gesture).
  resume() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      } catch (e) {
        return;
      }
    }
    if (this.ctx.state === "suspended") this.ctx.resume();
  }

  setMuted(m) {
    this.muted = m;
    localStorage.setItem("ramMuted", m ? "1" : "0");
  }
  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  get _vol() {
    return this.masterVolume * this.sfxVolume;
  }

  _ok() {
    return this.ctx && !this.muted;
  }

  // ── primitives ───────────────────────────────────────────
  _beep(f0, f1, type, dur, vol) {
    if (!this._ok()) return;
    const c = this.ctx;
    const t = c.currentTime;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(f0, t);
    if (f1 != null && f1 !== f0) {
      o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    }
    g.gain.setValueAtTime(Math.max(0.0001, vol * this._vol), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  _noise(dur, vol, filterFreq, hp) {
    if (!this._ok()) return;
    const c = this.ctx;
    const t = c.currentTime;
    const n = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, n, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = hp ? "highpass" : "lowpass";
    f.frequency.value = filterFreq || 1000;
    const g = c.createGain();
    g.gain.setValueAtTime(Math.max(0.0001, vol * this._vol), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(c.destination);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  _noteAt(f, start, dur, vol, type) {
    if (!this._ok()) return;
    const c = this.ctx;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type || "triangle";
    o.frequency.setValueAtTime(f, start);
    g.gain.setValueAtTime(Math.max(0.0001, vol * this._vol), start);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(g).connect(c.destination);
    o.start(start);
    o.stop(start + dur + 0.02);
  }

  _melody(seq, type, vol) {
    if (!this._ok()) return;
    let t = this.ctx.currentTime;
    for (const [f, dur] of seq) {
      this._noteAt(f, t, dur, vol || 0.3, type || "triangle");
      t += dur;
    }
  }

  // ── astra sounds ─────────────────────────────────────────
  arrowFire() { this._beep(220, 760, "sawtooth", 0.1, 0.12); }
  agniExplosion() { this._noise(0.4, 0.35, 500); this._beep(90, 45, "sine", 0.4, 0.4); }
  vayuWhoosh() { this._noise(0.3, 0.2, 900, true); this._beep(420, 110, "sine", 0.3, 0.16); }
  indraLightning() { this._noise(0.14, 0.4, 5000, true); this._beep(2000, 500, "square", 0.12, 0.18); this._beep(60, 55, "sine", 0.3, 0.3); }
  brahmastraCharge() {
    this._beep(300, 1200, "sawtooth", 0.7, 0.25);
    if (this._ok()) {
      const t = this.ctx.currentTime + 0.7;
      this._noteAt(60, t, 0.5, 0.5, "sine");
      this._noise(0.4, 0.3, 400);
    }
  }
  astra(idx) {
    switch (idx) {
      case 0: return this.arrowFire();
      case 1: return this.agniExplosion();
      case 2: return this.vayuWhoosh();
      case 3: return this.indraLightning();
      case 4: return this.brahmastraCharge();
    }
  }

  // ── combat sounds ────────────────────────────────────────
  enemyHit() {
    const now = Date.now();
    if (now - this._lastHit < 60) return; // throttle spam
    this._lastHit = now;
    this._beep(200, 120, "square", 0.07, 0.1);
  }
  enemyDeath() { this._beep(160, 60, "sine", 1.0, 0.4); this._noise(0.4, 0.25, 600); }
  ramHit() { this._beep(420, 200, "square", 0.15, 0.3); }
  ramDeath() { this._beep(220, 50, "sawtooth", 1.0, 0.4); }

  // ── stingers ─────────────────────────────────────────────
  levelComplete() { this._melody([[523, 0.16], [659, 0.16], [784, 0.16], [1047, 0.3]], "triangle", 0.3); }
  victory() {
    this._melody(
      [[523, 0.18], [659, 0.18], [784, 0.18], [1047, 0.35], [784, 0.18], [1047, 0.5]],
      "triangle", 0.32
    );
  }
  gameOver() { this._melody([[349, 0.3], [311, 0.3], [277, 0.3], [262, 0.6]], "sawtooth", 0.28); }
  comboSound(level) { this._beep(300 + level * 70, null, "square", 0.1, 0.16); }
}

window.SoundManager = SoundManager;
