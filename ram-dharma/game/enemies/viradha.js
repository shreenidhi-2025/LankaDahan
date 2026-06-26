/* Viradha — Level 1. Weakness: Indra (idx 3). HP 400. */
class Viradha extends BaseEnemy {
  constructor(engine) {
    super(engine, {
      name: "Viradha",
      hp: 400,
      moveSpeed: 60,
      weakness: 3,
      w: 80,
      h: 100,
      color: "#7a2418",
      phaseThresholds: [0.5],
      y: 150,
    });
    this._spawned = false;
    this.charge = null;
  }

  onPhaseChange(n) {
    if (n === 2) this.moveSpeed = 90;
  }

  ai(dt, ram, pool, particles) {
    if (!this._spawned) {
      this._spawned = true;
      this.engine.minions.spawnWave("RAKSHASA", 4);
    }
    // respawn rakshasas
    if (this.every("respawn", dt, 20)) this.engine.minions.spawnWave("RAKSHASA", 2);

    // charging lunge (full-screen charge special)
    if (this.charge) {
      this.x += this.charge.vx * dt;
      this.y += this.charge.vy * dt;
      this.charge.t -= dt;
      const d = Math.hypot(ram.x - this.x, ram.y - this.y);
      if (d < this.radius + ram.radius) this.engine.damageRam(1);
      if (this.charge.t <= 0 || this.x < 40 || this.x > this.W - 40) {
        this.charge = null;
      }
      this.clampPos();
      return;
    }

    this.moveToward(ram.x, ram.y, dt);

    // ground slam ring
    const slamCd = this.phase >= 2 ? 2.2 : 3;
    if (this.every("slam", dt, slamCd)) {
      this.addRing(this.x, this.y, 150, 375, 1);
      if (this.phase >= 2) {
        this.addRing(this.x, this.y, 110, 300, 1, 12);
        // roar stun if Ram nearby
        if (Math.hypot(ram.x - this.x, ram.y - this.y) < 170) ram.frozen = 800;
      }
      particles.explosion(this.x, this.y + 30, "#6b4a2a", 12, 90);
    }

    // full-screen charge every 8s
    if (this.every("special", dt, 8)) {
      const a = Math.atan2(ram.y - this.y, ram.x - this.x);
      this.charge = { vx: Math.cos(a) * 340, vy: Math.sin(a) * 340, t: 0.7 };
    }
  }

  drawBody(ctx) {
    // hulking dark-red humanoid with a club
    ctx.fillStyle = this.phase >= 2 ? "#9a2e1a" : this.color;
    ctx.fillRect(-30, -36, 60, 72);
    ctx.fillStyle = "#5a1810";
    ctx.fillRect(-30, -36, 60, 10); // shoulders
    // head
    ctx.fillStyle = "#8a3320";
    ctx.fillRect(-14, -54, 28, 22);
    // eyes
    ctx.fillStyle = "#ffd24d";
    ctx.fillRect(-9, -46, 6, 5);
    ctx.fillRect(3, -46, 6, 5);
    // club
    ctx.fillStyle = "#3a2a1a";
    ctx.fillRect(30, -30, 10, 50);
    ctx.fillRect(26, -40, 18, 16);
  }
}
window.Viradha = Viradha;
