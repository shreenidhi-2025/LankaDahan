/* Subahu — Level 6. Weakness: Vayu (idx 2). HP 1300.
   Circles Ram, drops fire pools, fire rain, mega fire ring. */
class Subahu extends BaseEnemy {
  constructor(engine) {
    super(engine, {
      name: "Subahu",
      hp: 1300,
      moveSpeed: 100,
      weakness: 2,
      w: 65,
      h: 75,
      color: "#c8421a",
      phaseThresholds: [0.66, 0.33],
      y: 150,
    });
    this.orbitDir = 1;
  }

  onPhaseChange(n) {
    if (n === 3) this.contactDamage = true;
  }

  ai(dt, ram, pool, particles) {
    // circle Ram
    this.moveAround(ram.x, ram.y, dt, 180, this.moveSpeed, this.orbitDir);
    particles.trail(this.x, this.y, "#ff7a2b");

    if (this.every("bolt", dt, 2)) {
      this.fireAt(ram.x, ram.y, {
        speed: 280,
        color: "#ff5a1a",
        radius: 7,
        damage: 1,
        aoe: 30,
        type: ProjectileType.FIRE_RAIN,
      });
    }

    // fire pools
    const poolCd = this.phase >= 2 ? 2.5 : 4;
    if (this.every("pool", dt, poolCd)) {
      this.addPool(this.x, this.y, 26, 5, 1);
      if (this.phase >= 2) this.addPool(ram.x, ram.y, 26, 5, 1);
    }

    // fire rain (phase 2+)
    if (this.phase >= 2) {
      if (this.every("rain", dt, 8)) {
        const bolts = this.phase === 3 ? 20 : 10;
        for (let i = 0; i < bolts; i++) {
          const x = Math.random() * this.W;
          const p = pool.acquire();
          if (p) {
            p.x = x;
            p.y = -10;
            p.vx = 0;
            p.vy = 220;
            p.fromPlayer = false;
            p.damage = 1;
            p.color = "#ff7a2b";
            p.radius = 6;
            p.type = ProjectileType.FIRE_RAIN;
          }
        }
      }
    }

    // mega fire ring every 10s
    if (this.every("megaring", dt, 10)) {
      this.addRing(this.x, this.y, 320, 240, 1, 18);
      this.hazards[this.hazards.length - 1].color = "#ff6a1a";
    }
  }

  drawBody(ctx) {
    // flickering fire aura
    ctx.fillStyle = "rgba(255,120,30,0.25)";
    ctx.beginPath();
    ctx.arc(0, 0, 40 + Math.sin(this.engine.levelTime * 10) * 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = this.color;
    ctx.fillRect(-22, -28, 44, 56);
    ctx.fillStyle = "#ff8a3c";
    ctx.fillRect(-22, -28, 44, 10);
    ctx.fillStyle = "#ffe14d";
    ctx.fillRect(-12, -20, 7, 6);
    ctx.fillRect(5, -20, 7, 6);
    // horns
    ctx.fillStyle = "#5a1a08";
    ctx.fillRect(-20, -36, 6, 10);
    ctx.fillRect(14, -36, 6, 10);
  }
}
window.Subahu = Subahu;
