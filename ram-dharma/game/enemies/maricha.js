/* Maricha — Level 2. Weakness: Vayu (idx 2). HP 600.
   Zigzag + illusion clones; demon form in phase 3. */
class Maricha extends BaseEnemy {
  constructor(engine) {
    super(engine, {
      name: "Maricha",
      hp: 600,
      moveSpeed: 140,
      weakness: 2,
      w: 50,
      h: 60,
      color: "#caa23a",
      phaseThresholds: [0.66, 0.33],
      y: 140,
    });
    this.clones = [];
    this.zig = 1;
    this.flash = 0; // gold flash on teleport
    this.demon = false;
    this._spawnClones(3);
  }

  _spawnClones(n) {
    this.clones = [];
    for (let i = 0; i < n; i++) {
      this.clones.push({
        x: 100 + Math.random() * (this.W - 200),
        y: 80 + Math.random() * 160,
        t: Math.random() * 2,
      });
    }
  }

  onPhaseChange(n) {
    if (n === 2) this._spawnClones(5);
    if (n === 3) {
      this.demon = true;
      this.clones = [];
      this.moveSpeed = 180;
    }
  }

  ai(dt, ram, pool, particles) {
    if (this.flash > 0) this.flash -= dt;

    // erratic zigzag movement
    if (this.every("zig", dt, 0.7)) this.zig *= -1;
    this.x += this.zig * this.moveSpeed * dt;
    this.y += Math.sin(this.engine.levelTime * 3) * 40 * dt;
    this.clampPos();

    if (this.demon) {
      // phase 3: 8-direction burst
      if (this.every("burst", dt, 1.5)) {
        this.fireRadial(8, { speed: 260, color: "#ff7a2b", radius: 6, damage: 1 });
      }
      return;
    }

    // real Maricha fires
    const interval = this.phase >= 2 ? 1.8 : 2.5;
    if (this.every("shoot", dt, interval)) {
      this.fireAt(ram.x, ram.y, {
        speed: this.phase >= 2 ? 330 : 260,
        color: "#ffd24d",
        radius: 6,
        damage: 1,
        type: ProjectileType.CLONE_ARROW,
      });
    }

    // clones fire 0-damage arrows
    for (const c of this.clones) {
      c.t -= dt;
      if (c.t <= 0) {
        c.t = 2.5;
        const a = Math.atan2(ram.y - c.y, ram.x - c.x);
        const p = pool.acquire();
        if (p) {
          p.x = c.x;
          p.y = c.y;
          p.vx = Math.cos(a) * 240;
          p.vy = Math.sin(a) * 240;
          p.fromPlayer = false;
          p.damage = 0; // fake
          p.color = "rgba(255,210,77,0.5)";
          p.radius = 5;
          p.type = ProjectileType.CLONE_ARROW;
        }
      }
    }

    // simultaneous teleport (phase 2+), real one flashes gold
    if (this.phase >= 2 && this.every("tp", dt, 6)) {
      this.teleportRandom(this.H * 0.55);
      this.flash = 0.4;
      for (const c of this.clones) {
        c.x = 80 + Math.random() * (this.W - 160);
        c.y = 70 + Math.random() * 160;
      }
    }
  }

  _drawDeer(ctx, x, y, alpha, real) {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = real && this.flash > 0 ? "#fff2b0" : "#caa23a";
    ctx.fillRect(-22, -14, 40, 24); // body
    ctx.fillStyle = "#b8902f";
    ctx.fillRect(14, -26, 12, 16); // head/neck
    ctx.fillStyle = "#7a5a1a";
    ctx.fillRect(-18, 10, 4, 12); // legs
    ctx.fillRect(10, 10, 4, 12);
    ctx.fillStyle = "#5a4012";
    ctx.fillRect(22, -34, 3, 10); // antler
    ctx.fillRect(18, -34, 3, 10);
    ctx.restore();
  }

  drawBody(ctx) {
    // body is drawn at origin (translated by base). Draw clones in world space
    // separately via overlay — but base translated us, so draw self here:
    if (this.demon) {
      ctx.fillStyle = "#6a1f2a";
      ctx.fillRect(-25, -30, 50, 60);
      ctx.fillStyle = "#ffd24d";
      ctx.fillRect(-14, -20, 8, 6);
      ctx.fillRect(6, -20, 8, 6);
      ctx.fillStyle = "#2a0a10";
      ctx.fillRect(-20, -38, 8, 12); // horns
      ctx.fillRect(12, -38, 8, 12);
    } else {
      ctx.globalAlpha = this.flash > 0 ? 1 : 0.95;
      ctx.fillStyle = this.flash > 0 ? "#fff2b0" : this.color;
      ctx.fillRect(-22, -14, 40, 24);
      ctx.fillStyle = "#b8902f";
      ctx.fillRect(14, -26, 12, 16);
      ctx.fillStyle = "#7a5a1a";
      ctx.fillRect(-18, 10, 4, 12);
      ctx.fillRect(10, 10, 4, 12);
      ctx.globalAlpha = 1;
    }
  }

  // clones drawn after body in world space
  draw(ctx) {
    for (const c of this.clones) this._drawDeer(ctx, c.x, c.y, 0.85, false);
    super.draw(ctx);
  }
}
window.Maricha = Maricha;
