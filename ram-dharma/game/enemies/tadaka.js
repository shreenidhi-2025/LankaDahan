/* Tadaka — Level 3. Weakness: Agni (idx 1). HP 800.
   Strafe + teleport spreads; goes invisible periodically. */
class Tadaka extends BaseEnemy {
  constructor(engine) {
    super(engine, {
      name: "Tadaka",
      hp: 800,
      moveSpeed: 120,
      weakness: 1,
      w: 70,
      h: 80,
      color: "#5a2a7a",
      phaseThresholds: [0.5],
      y: 140,
    });
    this.dir = 1;
    this.invis = 0; // seconds of invisibility remaining
    this.postTpInvis = 0;
  }

  ai(dt, ram, pool, particles) {
    if (this.invis > 0) this.invis -= dt;
    if (this.postTpInvis > 0) this.postTpInvis -= dt;

    // strafe side to side at distance
    this.x += this.dir * this.moveSpeed * dt;
    if (this.x < 90 || this.x > this.W - 90) this.dir *= -1;
    this.clampPos();

    const tpCd = this.phase >= 2 ? 2.5 : 4;
    if (this.every("tp", dt, tpCd)) {
      this.teleportRandom(this.H * 0.5);
      this.fireSpread(6, Math.PI * 2 * (5 / 6), ram.x, ram.y, {
        speed: 250,
        color: "#b06aff",
        radius: 6,
        damage: 1,
        type: ProjectileType.TELEPORT_BURST,
      });
      if (this.phase >= 2) {
        this.postTpInvis = 0.6;
        // shadow pull projectile
        this.fireAt(ram.x, ram.y, {
          speed: 200,
          color: "#3a1a5a",
          radius: 8,
          damage: 1,
          slowMs: 700,
          type: ProjectileType.SHADOW_GRAB,
        });
      }
    }

    // full invisibility special every 10s
    if (this.every("special", dt, 10)) this.invis = 3;
  }

  drawBody(ctx) {
    const hidden = this.invis > 0 || this.postTpInvis > 0;
    ctx.globalAlpha = hidden ? 0.12 : 1;
    // shifting purple demoness
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, 30, 40, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#7a3a9a";
    ctx.beginPath();
    ctx.ellipse(0, -10, 22, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ff5ad1";
    ctx.fillRect(-12, -16, 7, 5);
    ctx.fillRect(5, -16, 7, 5);
    // wild hair
    ctx.strokeStyle = "#3a1a5a";
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI + (i / 5) * Math.PI;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 20, -24 + Math.sin(a) * 6);
      ctx.lineTo(Math.cos(a) * 34, -40 + Math.sin(a) * 8);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}
window.Tadaka = Tadaka;
