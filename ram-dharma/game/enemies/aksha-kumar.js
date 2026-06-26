/* Aksha Kumar — Level 4. Weakness: Arrow (idx 0). HP 900.
   Aggressive rusher: triple→quintuple arrows, dive bombs, war cry. */
class AkshaKumar extends BaseEnemy {
  constructor(engine) {
    super(engine, {
      name: "Aksha Kumar",
      hp: 900,
      moveSpeed: 160,
      weakness: 0,
      w: 45,
      h: 65,
      color: "#e08a2a",
      phaseThresholds: [0.66, 0.33],
      y: 130,
    });
    this._spawned = false;
    this.warcry = 0; // seconds of buffed attack speed
    this.dive = null;
  }

  onPhaseChange(n) {
    if (n === 2) {
      this.moveSpeed = 200;
      this.engine.minions.spawnWave("RAKSHASA", 0);
    }
    if (n === 3) this.engine.minions.spawnWave("RAKSHASA", 2);
  }

  _spd() {
    return this.warcry > 0 ? 0.66 : 1; // attack-interval multiplier
  }

  ai(dt, ram, pool, particles) {
    if (!this._spawned) {
      this._spawned = true;
      this.engine.minions.spawnWave("RAKSHASA", 2);
    }
    if (this.warcry > 0) this.warcry -= dt;

    // dive bomb resolution
    if (this.dive) {
      this.dive.t -= dt;
      if (this.dive.t <= 0) {
        this.x = this.dive.tx;
        this.y = this.dive.ty;
        this.addRing(this.x, this.y, 70, 280, 1);
        particles.explosion(this.x, this.y, "#ffb24d", 16, 160);
        this.dive = null;
      }
      return;
    }

    this.moveToward(ram.x, ram.y, dt);

    let arrowCd = 2;
    let arrows = 3;
    if (this.phase === 2) arrows = 5;
    if (this.phase === 3) {
      arrowCd = 0.5;
      arrows = 5;
    }
    if (this.every("arrows", dt, arrowCd * this._spd())) {
      this.fireSpread(arrows, 0.7, ram.x, ram.y, {
        speed: 360,
        color: "#ffd24d",
        radius: 5,
        damage: 1,
        type: ProjectileType.TRIPLE_SHOT,
      });
    }

    // dive bomb (phase 2+): telegraph shadow then crash
    if (this.phase >= 2) {
      const diveCd = this.phase === 3 ? 5 : 8;
      if (this.every("dive", dt, diveCd)) {
        this.dive = { tx: ram.x, ty: ram.y, t: 1.0 };
        particles.divineAura(ram.x, ram.y, "#000000");
      }
    }

    // war cry every 12s
    if (this.every("warcry", dt, 12)) {
      this.warcry = 4;
      particles.explosion(this.x, this.y, "#ff3a1a", 18, 120);
    }
  }

  drawBody(ctx) {
    if (this.dive) {
      // shadow warning at target
      ctx.save();
      ctx.translate(this.dive.tx - this.x, this.dive.ty - this.y);
      ctx.fillStyle = "rgba(0,0,0,0.5)";
      ctx.beginPath();
      ctx.arc(0, 0, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    const rage = this.phase === 3;
    if (rage) {
      ctx.fillStyle = "rgba(255,40,20,0.25)";
      ctx.beginPath();
      ctx.arc(0, 0, 36, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = this.color;
    ctx.fillRect(-16, -24, 32, 48);
    ctx.fillStyle = "#b8651a"; // armor
    ctx.fillRect(-16, -10, 32, 8);
    ctx.fillStyle = "#f0c040";
    ctx.fillRect(-10, -38, 20, 16); // head/helm
    ctx.fillStyle = "#3a1a0a";
    ctx.fillRect(-6, -32, 4, 4);
    ctx.fillRect(2, -32, 4, 4);
  }
}
window.AkshaKumar = AkshaKumar;
