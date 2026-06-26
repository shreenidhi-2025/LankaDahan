/* ════════════════════════════════════════════════════════════
   game/minions.js — MinionManager + minion behaviours.
   ════════════════════════════════════════════════════════════ */

const MINION_TYPES = {
  RAKSHASA: { hp: 100, radius: 12, speed: 70, color: "#6a2a2a", behavior: "shoot" },
  FIRE_IMP: { hp: 60, radius: 10, speed: 130, color: "#e0541a", behavior: "rush" },
  SHADOW_IMP: { hp: 80, radius: 10, speed: 95, color: "#2a2a4a", behavior: "shoot_slow" },
  SHIELD_SOLDIER: { hp: 150, radius: 14, speed: 55, color: "#4a4a6a", behavior: "block" },
  TENTACLE: { hp: 200, radius: 22, speed: 0, color: "#16213a", behavior: "block_area" },
};

class MinionManager {
  constructor(engine) {
    this.engine = engine;
    this.list = [];
  }

  clear() {
    this.list.length = 0;
  }

  spawnWave(type, count) {
    const cfg = MINION_TYPES[type];
    if (!cfg) return;
    const W = this.engine.W;
    const H = this.engine.H;
    for (let i = 0; i < count; i++) {
      this.list.push({
        type,
        behavior: cfg.behavior,
        x: 40 + Math.random() * (W - 80),
        y: 40 + Math.random() * (H * 0.5),
        hp: cfg.hp,
        maxHp: cfg.hp,
        radius: cfg.radius,
        speed: cfg.speed,
        color: cfg.color,
        timer: Math.random() * 2,
        dead: false,
        charge: 0,
      });
    }
  }

  // Khara formation strike: living rakshasas fire at once.
  commandFire(ram) {
    for (const m of this.list) {
      if (m.dead || m.behavior !== "shoot") continue;
      this._shoot(m, ram, 280, "#d88");
    }
  }

  // All minions rush Ram for a short burst.
  chargeAll() {
    for (const m of this.list) if (!m.dead) m.charge = 1.2;
  }

  _shoot(m, ram, speed, color, slowMs = 0) {
    const p = this.engine.pool.acquire();
    if (!p) return;
    const a = Math.atan2(ram.y - m.y, ram.x - m.x);
    p.x = m.x;
    p.y = m.y;
    p.vx = Math.cos(a) * speed;
    p.vy = Math.sin(a) * speed;
    p.fromPlayer = false;
    p.damage = 1;
    p.color = color;
    p.radius = 5;
    p.slowMs = slowMs;
    p.type = ProjectileType.CLONE_ARROW;
  }

  update(dt, ram, pool, particles) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const m = this.list[i];
      if (m.dead) {
        this.list.splice(i, 1);
        continue;
      }
      if (m.charge > 0) m.charge -= dt;

      const d = Math.hypot(ram.x - m.x, ram.y - m.y);

      switch (m.behavior) {
        case "shoot": {
          // keep medium distance, fire periodically
          if (m.charge > 0) {
            this._moveToward(m, ram, dt, m.speed * 2.2);
          } else if (d > 170) this._moveToward(m, ram, dt);
          else if (d < 120) this._moveToward(m, ram, dt, -m.speed);
          m.timer -= dt;
          if (m.timer <= 0) {
            m.timer = 2;
            this._shoot(m, ram, 260, "#e08a8a");
          }
          break;
        }
        case "rush": {
          this._moveToward(m, ram, dt, m.charge > 0 ? m.speed * 1.8 : m.speed);
          if (d < m.radius + ram.radius) {
            this.engine.damageRam(1);
            m.dead = true;
            particles.explosion(m.x, m.y, m.color, 10, 120);
          }
          break;
        }
        case "shoot_slow": {
          if (d > 150) this._moveToward(m, ram, dt);
          m.timer -= dt;
          if (m.timer <= 0) {
            m.timer = 2.5;
            this._shoot(m, ram, 210, "#5a5a80", 700);
          }
          break;
        }
        case "block": {
          // interpose between Ram and arena top
          this._moveToward(m, { x: ram.x, y: ram.y - 80 }, dt);
          break;
        }
        case "block_area": {
          // stationary obstacle, contact damage
          if (d < m.radius + ram.radius) this.engine.damageRam(1);
          break;
        }
      }
    }
  }

  _moveToward(m, target, dt, speed = m.speed) {
    const a = Math.atan2(target.y - m.y, target.x - m.x);
    m.x += Math.cos(a) * speed * dt;
    m.y += Math.sin(a) * speed * dt;
    m.x = Math.max(12, Math.min(this.engine.W - 12, m.x));
    m.y = Math.max(12, Math.min(this.engine.H - 12, m.y));
  }

  draw(ctx) {
    for (const m of this.list) {
      if (m.dead) continue;
      // body
      ctx.fillStyle = m.color;
      if (m.behavior === "block_area") {
        ctx.fillStyle = "#16213a";
        ctx.beginPath();
        ctx.ellipse(m.x, m.y, m.radius, m.radius * 0.8, 0, 0, Math.PI * 2);
        ctx.fill();
        // tentacle wobble
        ctx.strokeStyle = "#0e1828";
        ctx.lineWidth = 4;
        for (let k = 0; k < 4; k++) {
          const a = (k / 4) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(m.x, m.y);
          ctx.lineTo(m.x + Math.cos(a) * m.radius * 1.6, m.y + Math.sin(a) * m.radius * 1.6);
          ctx.stroke();
        }
      } else if (m.behavior === "block") {
        ctx.fillRect(m.x - m.radius, m.y - m.radius, m.radius * 2, m.radius * 2);
        ctx.fillStyle = "#8a8aff";
        ctx.fillRect(m.x - m.radius, m.y - m.radius - 3, m.radius * 2, 3); // shield top
      } else {
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffce4d";
        ctx.fillRect(m.x - 4, m.y - 3, 2, 2);
        ctx.fillRect(m.x + 2, m.y - 3, 2, 2);
      }
      // hp pip
      if (m.hp < m.maxHp) {
        ctx.fillStyle = "rgba(0,0,0,0.6)";
        ctx.fillRect(m.x - m.radius, m.y - m.radius - 7, m.radius * 2, 3);
        ctx.fillStyle = "#c0102a";
        ctx.fillRect(m.x - m.radius, m.y - m.radius - 7, m.radius * 2 * (m.hp / m.maxHp), 3);
      }
    }
  }
}

window.MINION_TYPES = MINION_TYPES;
window.MinionManager = MinionManager;
