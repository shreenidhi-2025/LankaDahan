/* Khara — Level 7. Weakness: Brahmastra (idx 4). HP 1500.
   Tactical commander: keeps distance, summons soldiers, formations. */
class Khara extends BaseEnemy {
  constructor(engine) {
    super(engine, {
      name: "Khara",
      hp: 1500,
      moveSpeed: 110,
      weakness: 4,
      w: 70,
      h: 80,
      color: "#2a2a3a",
      phaseThresholds: [0.66, 0.33],
      y: 130,
    });
    this._spawned = false;
  }

  onPhaseChange(n) {
    if (n === 3) {
      this.moveSpeed = 170;
      this.engine.minions.spawnWave("SHIELD_SOLDIER", 3);
    }
  }

  ai(dt, ram, pool, particles) {
    if (!this._spawned) {
      this._spawned = true;
      this.engine.minions.spawnWave("RAKSHASA", 4);
    }

    // keep ~200px distance (tactical) — except berserk phase 3 rushes
    const d = Math.hypot(ram.x - this.x, ram.y - this.y);
    if (this.phase < 3) {
      if (d < 200) this.moveToward(ram.x, ram.y, dt, -this.moveSpeed);
      else if (d > 260) this.moveToward(ram.x, ram.y, dt);
    } else {
      this.moveToward(ram.x, ram.y, dt);
    }

    // command shots
    const shotCd = this.phase === 3 ? 1 : 1.8;
    if (this.every("shot", dt, shotCd)) {
      this.fireAt(ram.x, ram.y, {
        speed: 320,
        color: "#9a9aff",
        radius: 7,
        damage: 1,
        type: ProjectileType.CHARGE_WAVE,
      });
      if (this.phase >= 2) {
        // formation strike: nearby soldiers fire too
        this.engine.minions.commandFire(ram);
      }
    }

    // summon waves
    const sumCd = 15;
    if (this.every("summon", dt, sumCd)) {
      const n = this.phase === 1 ? 4 : this.phase === 2 ? 6 : 8;
      this.engine.minions.spawnWave("RAKSHASA", n);
    }

    // army charge special every 12s + 3 heavy arrows
    if (this.every("special", dt, 12)) {
      this.fireSpread(3, 0.5, ram.x, ram.y, {
        speed: 380,
        color: "#c8c8ff",
        radius: 10,
        damage: 1,
        type: ProjectileType.CHARGE_WAVE,
      });
      this.engine.minions.chargeAll();
    }
  }

  drawBody(ctx) {
    ctx.fillStyle = this.phase === 3 ? "#4a2a3a" : this.color;
    ctx.fillRect(-24, -30, 48, 60);
    ctx.fillStyle = "#4a4a6a"; // dark armor
    ctx.fillRect(-24, -16, 48, 10);
    ctx.fillStyle = "#1a1a2a";
    ctx.fillRect(-12, -44, 24, 18); // helm
    ctx.fillStyle = "#ff4a4a";
    ctx.fillRect(-8, -38, 5, 5);
    ctx.fillRect(3, -38, 5, 5);
    // command staff
    ctx.fillStyle = "#caa04a";
    ctx.fillRect(26, -44, 5, 70);
    ctx.fillStyle = "#f0c040";
    ctx.beginPath();
    ctx.arc(28, -48, 7, 0, Math.PI * 2);
    ctx.fill();
  }
}
window.Khara = Khara;
