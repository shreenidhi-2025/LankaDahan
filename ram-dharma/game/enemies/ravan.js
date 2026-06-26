/* Ravan — Level 10, final boss. HP 3500 (10 heads × 200 + navel 1500).
   Phase 1: heads fire & are killed individually (each own weakness).
   Phase 2: navel exposed — only Brahmastra (2.5x) / Indra (1x) hurt it. */
const RAVAN_HEADS = [
  { name: "Mada", weakness: 1 },
  { name: "Lobha", weakness: 2 },
  { name: "Krodha", weakness: 1 },
  { name: "Moha", weakness: 0 },
  { name: "Matsara", weakness: 2 },
  { name: "Kama", weakness: 3 },
  { name: "Irshya", weakness: 3 },
  { name: "Dambha", weakness: 0 },
  { name: "Ahamkara", weakness: 4 },
  { name: "Ravan", weakness: 4 },
];

class Ravan extends BaseEnemy {
  constructor(engine) {
    super(engine, {
      name: "Ravan",
      hp: 3500,
      moveSpeed: 70,
      weakness: undefined, // per-head; HUD shows "VARIES"
      w: 120,
      h: 160,
      color: "#2a1a3a",
      phaseThresholds: [], // manual phase via head count
      y: 170,
    });
    this.varies = true;
    this.navelPhase = false;
    this.navelHp = 1500;
    this.navelMax = 1500;
    this.navelSpawned = false;
    this.sweepDir = 1;

    // build heads in an arc above the body
    this.heads = RAVAN_HEADS.map((h, i) => {
      const t = (i / (RAVAN_HEADS.length - 1)) * 2 - 1; // -1..1
      return {
        name: h.name,
        weakness: h.weakness,
        hp: 200,
        maxHp: 200,
        alive: true,
        ox: t * 95,
        oy: -110 - Math.cos(t * 1.3) * 18,
        timer: Math.random() * 2,
      };
    });
  }

  headsAlive() {
    let n = 0;
    for (const h of this.heads) if (h.alive) n++;
    return n;
  }

  _fireInterval() {
    const n = this.headsAlive();
    // 10→4s, 5→~2.5s, 2→1.5s
    const i = 1.5 + ((n - 2) / 8) * 2.5;
    return Math.max(1.5, Math.min(4, i));
  }

  // projectiles must reach a head (P1) or the navel (P2)
  hitTest(px, py, pr) {
    if (!this.navelPhase) {
      for (const h of this.heads) {
        if (!h.alive) continue;
        if (Math.hypot(px - (this.x + h.ox), py - (this.y + h.oy)) < 22 + pr) {
          return true;
        }
      }
      return false;
    }
    return Math.hypot(px - this.x, py - (this.y + 10)) < 30 + pr;
  }

  // custom routing: heads in phase 1, navel in phase 2
  takeDamage(amount, astraIndex, x, y) {
    if (this.dying || this.dead) return { damage: 0, weakness: false };

    if (!this.navelPhase) {
      // find nearest alive head to the hit point
      let best = null;
      let bestD = 26;
      for (const h of this.heads) {
        if (!h.alive) continue;
        const hx = this.x + h.ox;
        const hy = this.y + h.oy;
        const d = Math.hypot(x - hx, y - hy);
        if (d < bestD) {
          bestD = d;
          best = h;
        }
      }
      if (!best) return { damage: 0, weakness: false }; // body invuln in P1
      const weak = astraIndex === best.weakness;
      const dmg = amount * (weak ? 2 : 1);
      best.hp -= dmg;
      this.hp -= dmg;
      this.hitFlash = 0.12;
      if (best.hp <= 0) {
        best.alive = false;
        this._particles.explosion(
          this.x + best.ox,
          this.y + best.oy,
          "#ff6a3c",
          22,
          180
        );
        if (this.headsAlive() === 0) {
          this.navelPhase = true;
          this.phase = 2;
        }
      }
      return { damage: dmg, weakness: weak };
    }

    // navel phase
    let mult = 0; // others deflect
    if (astraIndex === 4) mult = 2.5; // Brahmastra
    else if (astraIndex === 3) mult = 1; // Indra
    if (mult === 0) return { damage: 0, weakness: false };
    const dmg = amount * mult;
    this.navelHp -= dmg;
    this.hp -= dmg;
    this.hitFlash = 0.12;
    if (!this.navelSpawned && this.navelHp <= this.navelMax * 0.3) {
      this.navelSpawned = true;
      this.engine.minions.spawnWave("RAKSHASA", 6);
    }
    if (this.navelHp <= 0) {
      this.navelHp = 0;
      this.die();
    }
    return { damage: dmg, weakness: astraIndex === 4 };
  }

  die() {
    if (this.dying || this.dead) return;
    this.dying = true;
    this.deathT = 0;
    this.engine.flashWhite = 1; // full-screen white flash
    this._particles.levelComplete(this.x, this.y);
    this._particles.explosion(this.x, this.y, "#fff2b0", 50, 260);
  }

  ai(dt, ram, pool, particles) {
    // body sweeps side to side
    this.x += this.sweepDir * this.moveSpeed * dt;
    if (this.x < 120 || this.x > this.W - 120) this.sweepDir *= -1;

    if (!this.navelPhase) {
      const interval = this._fireInterval();
      for (const h of this.heads) {
        if (!h.alive) continue;
        h.timer -= dt;
        if (h.timer <= 0) {
          h.timer = interval;
          const hx = this.x + h.ox;
          const hy = this.y + h.oy;
          const a = Math.atan2(ram.y - hy, ram.x - hx);
          const p = pool.acquire();
          if (p) {
            p.x = hx;
            p.y = hy;
            p.vx = Math.cos(a) * 300;
            p.vy = Math.sin(a) * 300;
            p.fromPlayer = false;
            p.damage = 1;
            p.color = "#c86aff";
            p.radius = 6;
            p.type = ProjectileType.MULTI_HEAD_SHOT;
          }
        }
      }
    } else {
      // navel triple shot every 1.5s
      if (this.every("navel", dt, 1.5)) {
        this.fireSpread(3, 0.5, ram.x, ram.y, {
          speed: 320,
          color: "#ff9a3c",
          radius: 7,
          damage: 1,
          x: this.x,
          y: this.y,
          type: ProjectileType.MULTI_HEAD_SHOT,
        });
      }
    }
  }

  drawBody(ctx) {
    // 20-armed body
    ctx.fillStyle = this.color;
    ctx.fillRect(-45, -60, 90, 130);
    ctx.fillStyle = "#3a2a5a";
    ctx.fillRect(-45, -60, 90, 16);
    // arms hint
    ctx.strokeStyle = "#241636";
    ctx.lineWidth = 4;
    for (let i = 0; i < 5; i++) {
      const yy = -40 + i * 22;
      ctx.beginPath();
      ctx.moveTo(-45, yy);
      ctx.lineTo(-70, yy + 10);
      ctx.moveTo(45, yy);
      ctx.lineTo(70, yy + 10);
      ctx.stroke();
    }

    // navel orb (phase 2)
    if (this.navelPhase) {
      const pulse = 8 + Math.sin(this.engine.levelTime * 6) * 3;
      ctx.fillStyle = "rgba(255,140,30,0.4)";
      ctx.beginPath();
      ctx.arc(0, 10, 22 + pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ff8a1a";
      ctx.beginPath();
      ctx.arc(0, 10, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffe14d";
      ctx.beginPath();
      ctx.arc(0, 10, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    // heads in arc
    for (const h of this.heads) {
      ctx.save();
      ctx.translate(h.ox, h.oy);
      if (h.alive) {
        ctx.fillStyle = "#4a2a6a";
        ctx.fillRect(-10, -12, 20, 22);
        // crown
        ctx.fillStyle = "#f0c040";
        ctx.fillRect(-10, -16, 20, 4);
        // eyes
        ctx.fillStyle = "#ff4a4a";
        ctx.fillRect(-6, -6, 4, 4);
        ctx.fillRect(2, -6, 4, 4);
      } else {
        ctx.fillStyle = "#1a0e22"; // dark / destroyed
        ctx.fillRect(-10, -12, 20, 22);
      }
      ctx.restore();
    }
  }

  // override draw to reset alpha during death (heads drawn within body)
}
window.Ravan = Ravan;
window.RAVAN_HEADS = RAVAN_HEADS;
