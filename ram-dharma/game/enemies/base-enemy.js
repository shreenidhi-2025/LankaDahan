/* ════════════════════════════════════════════════════════════
   game/enemies/base-enemy.js — Shared boss behaviour.
   Subclasses implement ai(dt), drawBody(ctx), onPhaseChange(n).
   ════════════════════════════════════════════════════════════ */

class BaseEnemy {
  constructor(engine, cfg = {}) {
    this.engine = engine;
    this.W = engine.W;
    this.H = engine.H;

    this.name = cfg.name || "Asura";
    this.x = cfg.x !== undefined ? cfg.x : engine.W / 2;
    this.y = cfg.y !== undefined ? cfg.y : 130;
    this.w = cfg.w || 60;
    this.h = cfg.h || 70;
    this.radius = cfg.radius || Math.max(this.w, this.h) / 2.2;

    this.maxHp = cfg.hp || 500;
    this.hp = this.maxHp;
    this.moveSpeed = cfg.moveSpeed || 80;
    this.color = cfg.color || "#8b1a1a";

    this.weakness = cfg.weakness; // astra index, or undefined
    this.weaknessMultiplier =
      (window.GAME_CONFIG && GAME_CONFIG.WEAKNESS_MULTIPLIER) || 2.0;

    // phaseThresholds: descending HP fractions (e.g. [0.66, 0.33] = 3 phases)
    this.phase = 1;
    this.phaseThresholds = cfg.phaseThresholds || [0.5];

    this.contactDamage = false; // set true to hurt Ram on touch
    this.invulnerable = false;
    this.hitFlash = 0;
    this.dying = false;
    this.dead = false;
    this.deathT = 0;

    this.hazards = []; // rings, fire pools, etc.
    this._timers = {};

    // refs filled each update for convenience inside ai()
    this._ram = null;
    this._pool = null;
    this._particles = null;
  }

  get hpFrac() {
    return this.maxHp > 0 ? this.hp / this.maxHp : 0;
  }

  // ── timing helper: returns true once per `interval` seconds ──
  every(name, dt, interval) {
    this._timers[name] = (this._timers[name] || 0) + dt;
    if (this._timers[name] >= interval) {
      this._timers[name] -= interval;
      return true;
    }
    return false;
  }
  resetTimer(name) {
    this._timers[name] = 0;
  }

  // ── movement ─────────────────────────────────────────────
  clampPos() {
    this.x = Math.max(this.w / 2, Math.min(this.W - this.w / 2, this.x));
    this.y = Math.max(this.h / 2, Math.min(this.H - this.h / 2, this.y));
  }

  moveToward(tx, ty, dt, speed = this.moveSpeed) {
    const a = Math.atan2(ty - this.y, tx - this.x);
    this.x += Math.cos(a) * speed * dt;
    this.y += Math.sin(a) * speed * dt;
    this.clampPos();
  }

  moveAround(tx, ty, dt, radius, speed = this.moveSpeed, dir = 1) {
    let a = Math.atan2(this.y - ty, this.x - tx);
    a += dir * (speed / radius) * dt;
    this.x = tx + Math.cos(a) * radius;
    this.y = ty + Math.sin(a) * radius;
    this.clampPos();
  }

  teleportRandom(yMax) {
    this.x = 60 + Math.random() * (this.W - 120);
    this.y = 60 + Math.random() * ((yMax || this.H * 0.7) - 60);
  }

  // ── firing ───────────────────────────────────────────────
  fireAt(tx, ty, cfg = {}) {
    const p = this._pool.acquire();
    if (!p) return null;
    const a = Math.atan2(ty - this.y, tx - this.x) + (cfg.angleOffset || 0);
    const spd = cfg.speed || 240;
    p.x = cfg.x !== undefined ? cfg.x : this.x;
    p.y = cfg.y !== undefined ? cfg.y : this.y;
    p.vx = Math.cos(a) * spd;
    p.vy = Math.sin(a) * spd;
    p.fromPlayer = false;
    p.damage = cfg.damage || 1;
    p.color = cfg.color || "#ff5a3c";
    p.radius = cfg.radius || 6;
    p.aoe = cfg.aoe || 0;
    p.type = cfg.type || ProjectileType.GROUND_SLAM;
    p.freezeMs = cfg.freezeMs || 0;
    p.slowMs = cfg.slowMs || 0;
    p.invisible = !!cfg.invisible;
    p.maxLife = cfg.maxLife || 4;
    return p;
  }

  fireSpread(count, spreadAngle, tx, ty, cfg = {}) {
    const base = Math.atan2(ty - this.y, tx - this.x);
    const start = base - spreadAngle / 2;
    const step = count > 1 ? spreadAngle / (count - 1) : 0;
    for (let i = 0; i < count; i++) {
      const a = start + step * i;
      this.fireAt(
        this.x + Math.cos(a) * 100,
        this.y + Math.sin(a) * 100,
        cfg
      );
    }
  }

  fireRadial(count, cfg = {}) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      this.fireAt(this.x + Math.cos(a) * 100, this.y + Math.sin(a) * 100, cfg);
    }
  }

  // ── hazards (rings / fire pools / charge waves) ──────────
  addRing(x, y, maxR, growth, damage, thickness = 14) {
    this.hazards.push({
      kind: "ring",
      x,
      y,
      r: 0,
      maxR,
      growth,
      damage,
      thickness,
      hit: false,
    });
  }
  addPool(x, y, radius, life, damage) {
    this.hazards.push({
      kind: "pool",
      x,
      y,
      r: radius,
      life,
      maxLife: life,
      damage,
      tick: 0,
    });
  }

  updateHazards(dt, ram) {
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const hz = this.hazards[i];
      if (hz.kind === "ring") {
        hz.r += hz.growth * dt;
        const d = Math.hypot(ram.x - hz.x, ram.y - hz.y);
        if (!hz.hit && Math.abs(d - hz.r) < hz.thickness + ram.radius) {
          hz.hit = true;
          this.engine.damageRam(hz.damage);
        }
        if (hz.r >= hz.maxR) this.hazards.splice(i, 1);
      } else if (hz.kind === "pool") {
        hz.life -= dt;
        hz.tick -= dt;
        const d = Math.hypot(ram.x - hz.x, ram.y - hz.y);
        if (d < hz.r + ram.radius && hz.tick <= 0) {
          hz.tick = 0.6;
          this.engine.damageRam(hz.damage);
        }
        if (hz.life <= 0) this.hazards.splice(i, 1);
      }
    }
  }

  drawHazards(ctx) {
    for (const hz of this.hazards) {
      if (hz.kind === "ring") {
        const a = 1 - hz.r / hz.maxR;
        ctx.globalAlpha = 0.35 + a * 0.45;
        ctx.strokeStyle = hz.color || "#ff8a3c";
        ctx.lineWidth = hz.thickness;
        ctx.beginPath();
        ctx.arc(hz.x, hz.y, hz.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      } else if (hz.kind === "pool") {
        const a = Math.max(0, hz.life / hz.maxLife);
        ctx.globalAlpha = 0.3 + a * 0.4;
        ctx.fillStyle = "#d23a16";
        ctx.beginPath();
        ctx.arc(hz.x, hz.y, hz.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.6 + a * 0.4;
        ctx.fillStyle = "#ffb24d";
        ctx.beginPath();
        ctx.arc(hz.x, hz.y, hz.r * 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
  }

  // ── collision test for player projectiles ────────────────
  hitTest(px, py, pr) {
    return Math.hypot(px - this.x, py - this.y) < this.radius + pr;
  }

  // ── damage ───────────────────────────────────────────────
  // Returns { damage, weakness }. `x,y` = hit location (Ravan uses it).
  takeDamage(amount, astraIndex, x, y) {
    if (this.invulnerable || this.dying || this.dead) {
      return { damage: 0, weakness: false };
    }
    const weak = astraIndex === this.weakness;
    let dmg = amount * (weak ? this.weaknessMultiplier : 1);
    if (this.modifyDamage) dmg = this.modifyDamage(dmg, astraIndex);
    this.hp -= dmg;
    this.hitFlash = 0.12;
    if (this.hp <= 0) {
      this.hp = 0;
      this.die();
    } else {
      this.checkPhaseTransition();
    }
    return { damage: dmg, weakness: weak };
  }

  checkPhaseTransition() {
    const frac = this.hpFrac;
    let target = 1;
    for (const th of this.phaseThresholds) if (frac <= th) target++;
    if (target > this.phase) {
      this.phase = target;
      if (this.onPhaseChange) this.onPhaseChange(this.phase);
    }
  }

  die() {
    if (this.dying || this.dead) return;
    this.dying = true;
    this.deathT = 0;
    if (this._particles) {
      this._particles.explosion(this.x, this.y, this.color, 30, 220);
      this._particles.explosion(this.x, this.y, "#f0c040", 20, 160);
    }
  }

  // ── lifecycle ────────────────────────────────────────────
  update(dt, ram, pool, particles) {
    this._ram = ram;
    this._pool = pool;
    this._particles = particles;

    if (this.hitFlash > 0) this.hitFlash -= dt;

    if (this.dying) {
      this.deathT += dt / 0.9;
      this.updateHazards(dt, ram);
      if (this.deathT >= 1) {
        this.deathT = 1;
        this.dying = false;
        this.dead = true;
        this.hazards.length = 0;
      }
      return;
    }
    if (this.dead) return;

    this.updateHazards(dt, ram);

    // contact damage
    if (this.contactDamage) {
      const d = Math.hypot(ram.x - this.x, ram.y - this.y);
      if (d < this.radius + ram.radius) this.engine.damageRam(1);
    }

    if (this.ai) this.ai(dt, ram, pool, particles);
  }

  draw(ctx) {
    this.drawHazards(ctx);
    if (this.dead) return;

    ctx.save();
    ctx.translate(this.x, this.y);
    if (this.dying) {
      ctx.globalAlpha = 1 - this.deathT;
      ctx.rotate(this.deathT * Math.PI);
      const s = 1 - this.deathT * 0.6;
      ctx.scale(s, s);
    }
    if (this.drawBody) this.drawBody(ctx);

    // hit flash
    if (this.hitFlash > 0) {
      ctx.globalAlpha = Math.min(0.7, this.hitFlash * 5);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-this.w / 2, -this.h / 2, this.w, this.h);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  // helper: generic demon silhouette for subclasses to reuse
  _silhouette(ctx, color, w, h) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

window.BaseEnemy = BaseEnemy;
