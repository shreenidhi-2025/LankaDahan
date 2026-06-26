/* Kumbhakarna — Level 9A (dual boss). Weakness: Agni (idx 1). HP 2000.
   Giant: multi-ring slams, boulder throws, sleeps at 50% then enrages.
   While asleep, Indrajit (partner) becomes berserk + exposed. */
class Kumbhakarna extends BaseEnemy {
  constructor(engine) {
    super(engine, {
      name: "Kumbhakarna",
      hp: 2000,
      moveSpeed: 50,
      weakness: 1,
      w: 150,
      h: 180,
      color: "#3a2e1a",
      phaseThresholds: [0.5],
      y: 150,
    });
    this.partner = null;
    this.sleeping = 0;
    this.enraged = false;
    this._spawned = false;
  }

  onPhaseChange(n) {
    if (n === 2) {
      this.sleeping = 5;
      this.invulnerable = true;
      if (this.partner) {
        this.partner.exposed = true;
        this.partner.berserk = true;
      }
    }
  }

  ai(dt, ram, pool, particles) {
    if (!this._spawned) {
      this._spawned = true;
      this.engine.minions.spawnWave("RAKSHASA", 6);
    }

    // sleep phase
    if (this.sleeping > 0) {
      this.sleeping -= dt;
      if (this.sleeping <= 0) {
        this.invulnerable = false;
        this.enraged = true;
        this.moveSpeed = 80;
        if (this.partner) {
          this.partner.exposed = false;
          this.partner.berserk = false;
        }
        particles.explosion(this.x, this.y, "#ff3a1a", 30, 200);
      }
      return; // invulnerable, motionless
    }

    // earth-shaking steps
    this.moveToward(ram.x, ram.y, dt);
    if (this.every("step", dt, 0.6)) this.engine.shake(3, 0.2);

    // coordination: rage faster when Indrajit is invisible
    const raging = this.enraged || (this.partner && this.partner.invisActive);
    const slamCd = raging ? 1.5 : 3;
    if (this.every("slam", dt, slamCd)) {
      this.addRing(this.x, this.y, 80, 320, 1, 12);
      this.addRing(this.x, this.y, 140, 280, 1, 12);
      this.addRing(this.x, this.y, 200, 240, 1, 12);
      this.addRing(this.x, this.y, 260, 200, 1, 12);
      this.engine.shake(6, 0.3);
    }

    // boulder throw
    if (this.every("boulder", dt, 4)) {
      this.fireAt(ram.x, ram.y, {
        speed: 150,
        color: "#6b5a3a",
        radius: 16,
        damage: 1,
        aoe: 40,
        type: ProjectileType.CHARGE_WAVE,
      });
    }
  }

  drawBody(ctx) {
    if (this.sleeping > 0) {
      ctx.globalAlpha = 0.85;
    }
    ctx.fillStyle = this.enraged ? "#5a2e18" : this.color;
    ctx.fillRect(-55, -70, 110, 150);
    ctx.fillStyle = "#2a2010";
    ctx.fillRect(-55, -70, 110, 18); // shoulders
    // head
    ctx.fillStyle = "#5a4628";
    ctx.fillRect(-26, -100, 52, 36);
    // eyes / sleep
    if (this.sleeping > 0) {
      ctx.strokeStyle = "#000";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-18, -86);
      ctx.lineTo(-6, -86);
      ctx.moveTo(6, -86);
      ctx.lineTo(18, -86);
      ctx.stroke();
      ctx.fillStyle = "#cfd8ff";
      ctx.font = "16px serif";
      ctx.fillText("z", 26, -96);
    } else {
      ctx.fillStyle = this.enraged ? "#ff3a1a" : "#ffd24d";
      ctx.fillRect(-18, -90, 10, 8);
      ctx.fillRect(8, -90, 10, 8);
    }
    ctx.globalAlpha = 1;
  }
}
window.Kumbhakarna = Kumbhakarna;
