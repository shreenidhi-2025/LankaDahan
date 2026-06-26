/* ════════════════════════════════════════════════════════════
   game/particles.js — Particle system, hard cap of 200.
   Oldest particles are removed first when the cap is reached.
   ════════════════════════════════════════════════════════════ */

class ParticleSystem {
  constructor(max = 200) {
    this.max = max;
    this.particles = [];
  }

  _emit(p) {
    if (this.particles.length >= this.max) {
      this.particles.shift(); // remove oldest
    }
    this.particles.push(p);
  }

  _make(x, y, color, opts = {}) {
    const angle =
      opts.angle !== undefined ? opts.angle : Math.random() * Math.PI * 2;
    const speed =
      opts.speed !== undefined ? opts.speed : 40 + Math.random() * 60;
    const life = opts.life !== undefined ? opts.life : 0.5 + Math.random() * 0.4;
    return {
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      color,
      size: opts.size !== undefined ? opts.size : 2 + Math.random() * 2,
      life,
      maxLife: life,
      gravity: opts.gravity !== undefined ? opts.gravity : 0,
    };
  }

  // ── Presets ──────────────────────────────────────────────
  explosion(x, y, color = "#ff8a3c", count = 14, speed = 140) {
    for (let i = 0; i < count; i++) {
      this._emit(
        this._make(x, y, color, {
          speed: speed * (0.4 + Math.random() * 0.8),
          life: 0.4 + Math.random() * 0.5,
          size: 2 + Math.random() * 3,
          gravity: 30,
        })
      );
    }
  }

  trail(x, y, color = "#ffe14d") {
    this._emit(
      this._make(x, y, color, {
        speed: 10 + Math.random() * 20,
        life: 0.25 + Math.random() * 0.2,
        size: 1.5 + Math.random() * 1.5,
      })
    );
  }

  divineAura(x, y, color = "#f0c040") {
    for (let i = 0; i < 6; i++) {
      const a = Math.random() * Math.PI * 2;
      this._emit(
        this._make(x, y, color, {
          angle: a,
          speed: 20 + Math.random() * 40,
          life: 0.4 + Math.random() * 0.3,
          size: 1.5 + Math.random() * 2,
        })
      );
    }
  }

  levelComplete(cx, cy) {
    const golds = ["#f0c040", "#fff2b0", "#c8860a", "#ffffff"];
    for (let i = 0; i < 60; i++) {
      this._emit(
        this._make(cx, cy, golds[i % golds.length], {
          speed: 80 + Math.random() * 220,
          life: 0.8 + Math.random() * 1.0,
          size: 2 + Math.random() * 3,
          gravity: 60,
        })
      );
    }
  }

  lifeLoss(x, y) {
    for (let i = 0; i < 18; i++) {
      this._emit(
        this._make(x, y, "#8b0000", {
          speed: 60 + Math.random() * 120,
          life: 0.5 + Math.random() * 0.4,
          size: 2 + Math.random() * 2,
          gravity: 40,
        })
      );
    }
  }

  // Generic burst used for death animations, etc.
  burst(x, y, color, count = 20, speed = 180) {
    this.explosion(x, y, color, count, speed);
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    // Safety: enforce cap (warn once if somehow exceeded)
    if (this.particles.length > this.max) {
      console.warn("[ParticleSystem] cap exceeded:", this.particles.length);
      this.particles.splice(0, this.particles.length - this.max);
    }
  }

  draw(ctx) {
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const a = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  count() {
    return this.particles.length;
  }
}

window.ParticleSystem = ParticleSystem;
