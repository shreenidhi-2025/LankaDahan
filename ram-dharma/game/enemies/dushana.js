/* Dushana — Level 8. Weakness: Vayu (idx 2). HP 1600.
   Hyper-fast erratic blademaster: speed bursts, afterimages, teleport. */
class Dushana extends BaseEnemy {
  constructor(engine) {
    super(engine, {
      name: "Dushana",
      hp: 1600,
      moveSpeed: 220,
      weakness: 2,
      w: 55,
      h: 70,
      color: "#3a3a4a",
      phaseThresholds: [0.66, 0.33],
      y: 130,
    });
    this.target = { x: this.x, y: this.y };
    this.afterimages = [];
    this.pause = 0;
  }

  _newTarget() {
    this.target = {
      x: 80 + Math.random() * (this.W - 160),
      y: 70 + Math.random() * (this.H * 0.55),
    };
  }

  ai(dt, ram, pool, particles) {
    if (this.pause > 0) {
      this.pause -= dt;
    } else {
      this.moveToward(this.target.x, this.target.y, dt);
      if (Math.hypot(this.target.x - this.x, this.target.y - this.y) < 12) {
        this._newTarget();
      }
    }

    // afterimages (phase 2+)
    if (this.phase >= 2) {
      this.afterimages.push({ x: this.x, y: this.y, t: 1 });
      if (this.afterimages.length > 6) this.afterimages.shift();
      for (let i = this.afterimages.length - 1; i >= 0; i--) {
        const ai = this.afterimages[i];
        ai.t -= dt;
        if (Math.hypot(ram.x - ai.x, ram.y - ai.y) < ram.radius + 18 && ai.t > 0.3) {
          this.engine.damageRam(1);
        }
        if (ai.t <= 0) this.afterimages.splice(i, 1);
      }
    }

    // speed burst: rapid arrows then short pause
    if (this.pause <= 0 && this.every("burst", dt, 2)) {
      const n = this.phase === 1 ? 5 : this.phase === 2 ? 8 : 6;
      const spread = this.phase === 3 ? 1.0 : 0.25;
      this.fireSpread(n, spread, ram.x, ram.y, {
        speed: 460,
        color: "#bfe8ff",
        radius: 5,
        damage: 1,
        type: ProjectileType.SPEED_BURST,
      });
      this.pause = 0.6;
    }

    // false-freeze → teleport to Ram → point-blank burst
    if (this.every("special", dt, 8)) {
      this.x = ram.x + (Math.random() - 0.5) * 40;
      this.y = ram.y - 50;
      this.clampPos();
      this.fireSpread(6, 1.2, ram.x, ram.y, {
        speed: 420,
        color: "#ffffff",
        radius: 5,
        damage: 1,
        type: ProjectileType.SPEED_BURST,
      });
    }
  }

  _figure(ctx, alpha) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = this.color;
    ctx.fillRect(-14, -24, 28, 48);
    ctx.fillStyle = "#6a6a8a";
    ctx.fillRect(-10, -38, 20, 16);
    ctx.fillStyle = "#bfe8ff";
    ctx.fillRect(-6, -32, 4, 4);
    ctx.fillRect(2, -32, 4, 4);
    // twin blades
    ctx.strokeStyle = "#d8e8ff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-16, 0);
    ctx.lineTo(-30, -16);
    ctx.moveTo(16, 0);
    ctx.lineTo(30, -16);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  drawBody(ctx) {
    this._figure(ctx, 1);
  }

  draw(ctx) {
    for (const ai of this.afterimages) {
      ctx.save();
      ctx.translate(ai.x, ai.y);
      this._figure(ctx, Math.max(0, ai.t) * 0.4);
      ctx.restore();
    }
    super.draw(ctx);
  }
}
window.Dushana = Dushana;
