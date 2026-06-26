/* Simhika — Level 5. Weakness: Indra (idx 3). HP 1100.
   Shadow-grab freezes Ram (can still fire); darkness special. */
class Simhika extends BaseEnemy {
  constructor(engine) {
    super(engine, {
      name: "Simhika",
      hp: 1100,
      moveSpeed: 80,
      weakness: 3,
      w: 100,
      h: 80,
      color: "#16213a",
      phaseThresholds: [0.5],
      y: 140,
    });
    this.darkness = 0; // seconds of dimmed screen
    this._tentacle = false;
  }

  onPhaseChange(n) {
    if (n === 2 && !this._tentacle) {
      this._tentacle = true;
      this.engine.minions.spawnWave("TENTACLE", 1);
    }
  }

  ai(dt, ram, pool, particles) {
    if (this.darkness > 0) {
      this.darkness -= dt;
      this.engine.dimOverlay = Math.min(0.8, this.darkness);
    } else if (this.engine.dimOverlay) {
      this.engine.dimOverlay = 0;
    }

    // sinuous weaving
    this.x += Math.sin(this.engine.levelTime * 1.5) * this.moveSpeed * dt * 1.5;
    this.y = 130 + Math.sin(this.engine.levelTime * 0.8) * 40;
    this.clampPos();

    const grabCd = 4;
    if (this.every("grab", dt, grabCd)) {
      this.fireAt(ram.x, ram.y, {
        speed: 200,
        color: "#2a3a6a",
        radius: 9,
        damage: 1,
        freezeMs: 1500,
        type: ProjectileType.SHADOW_GRAB,
      });
    }

    // shadow storm (phase 2): 6 grab projectiles
    if (this.phase >= 2 && this.every("storm", dt, 6)) {
      for (let i = 0; i < 6; i++) {
        this.fireAt(ram.x, ram.y, {
          speed: 180 + i * 12,
          angleOffset: (i - 3) * 0.25,
          color: "#2a3a6a",
          radius: 8,
          damage: 1,
          freezeMs: 1200,
          type: ProjectileType.SHADOW_GRAB,
        });
      }
    }

    // darkness special every 8s
    if (this.every("dark", dt, 8)) this.darkness = 2;
  }

  drawBody(ctx) {
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, 46, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    // glow (visible in darkness)
    ctx.strokeStyle = "rgba(90,140,255,0.5)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 48, 36, 0, 0, Math.PI * 2);
    ctx.stroke();
    // tentacle arms
    ctx.strokeStyle = "#0e1828";
    ctx.lineWidth = 6;
    for (let i = 0; i < 5; i++) {
      const a = Math.PI * (0.2 + (i / 4) * 0.6);
      const wob = Math.sin(this.engine.levelTime * 4 + i) * 10;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 30, 10);
      ctx.lineTo(Math.cos(a) * 50 + wob, 40);
      ctx.stroke();
    }
    // eyes
    ctx.fillStyle = "#7ad0ff";
    ctx.fillRect(-16, -8, 8, 6);
    ctx.fillRect(8, -8, 8, 6);
  }
}
window.Simhika = Simhika;
