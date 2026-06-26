/* ════════════════════════════════════════════════════════════
   game/ram.js — Lord Ram: movement, aiming, the 5-astra system,
   pixel-art rendering, animations.
   ════════════════════════════════════════════════════════════ */

// The 5 astras. Indices map to keys 1-5.
const ASTRAS = [
  {
    id: "arrow",
    name: "Arrow",
    emoji: "🏹",
    damage: 10,
    mp: 0,
    cooldown: 140, // ms gap between shots (effectively "infinite, fast")
    showCooldown: false,
    color: "#e9e2c4",
    speed: 580,
    radius: 4,
    aoe: 0,
    pierce: false,
  },
  {
    id: "agni",
    name: "Agni",
    emoji: "🔥",
    damage: 25,
    mp: 15,
    cooldown: 3000,
    showCooldown: true,
    color: "#ff6a2b",
    speed: 430,
    radius: 7,
    aoe: 70,
    pierce: false,
  },
  {
    id: "vayu",
    name: "Vayu",
    emoji: "🌪️",
    damage: 18,
    mp: 12,
    cooldown: 2000,
    showCooldown: true,
    color: "#9fe8ff",
    speed: 700,
    radius: 5,
    aoe: 0,
    pierce: true,
  },
  {
    id: "indra",
    name: "Indra",
    emoji: "⚡",
    damage: 35,
    mp: 20,
    cooldown: 5000,
    showCooldown: true,
    color: "#ffe14d",
    speed: 540,
    radius: 6,
    aoe: 0,
    pierce: false,
  },
  {
    id: "brahmastra",
    name: "Brahmastra",
    emoji: "☀️",
    damage: 80,
    mp: 50,
    cooldown: 12000,
    showCooldown: true,
    color: "#fff2b0",
    speed: 400,
    radius: 12,
    aoe: 140,
    pierce: false,
  },
];

class Ram {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.radius = 15; // collision radius
    this.speed = (window.GAME_CONFIG && GAME_CONFIG.RAM_SPEED) || 180;

    this.mpMax = (window.GAME_CONFIG && GAME_CONFIG.RAM_MP_MAX) || 100;
    this.mp = this.mpMax;
    this.mpRegen = (window.GAME_CONFIG && GAME_CONFIG.RAM_MP_REGEN) || 4;

    this.lives = (window.GAME_CONFIG && GAME_CONFIG.RAM_LIVES) || 5;
    this.invulnTime =
      (window.GAME_CONFIG && GAME_CONFIG.RAM_INVULN_TIME) || 1500;
    this.invuln = 0; // ms remaining

    this.selectedAstra = 0;
    this.cooldowns = [0, 0, 0, 0, 0]; // ms remaining per astra

    this.angle = 0; // aim angle toward mouse
    this.moving = false;
    this.facing = 1; // 1 = right, -1 = left
    this.animTime = 0;
    this.frame = 0;

    this.frozen = 0; // ms — set by enemy effects (Phase 2); can still fire
    this.slow = 0; // ms — reduces movement speed (shadow imps)
    this.dead = false;
    this.dying = false;
    this.deathT = 0; // 0..1 death animation progress
  }

  selectAstra(i) {
    if (i >= 0 && i < ASTRAS.length) this.selectedAstra = i;
  }

  canFire(i) {
    return this.cooldowns[i] <= 0 && this.mp >= ASTRAS[i].mp;
  }

  // Returns true if a projectile was fired.
  fireAstra(i, mouseX, mouseY, pool, particles) {
    if (this.dying || this.dead) return false;
    if (!this.canFire(i)) return false;

    const astra = ASTRAS[i];
    const ang = Math.atan2(mouseY - this.y, mouseX - this.x);

    const p = pool.acquire();
    if (!p) return false;

    // spawn at the bow tip
    const spawnDist = this.radius + 8;
    p.x = this.x + Math.cos(ang) * spawnDist;
    p.y = this.y + Math.sin(ang) * spawnDist;
    p.vx = Math.cos(ang) * astra.speed;
    p.vy = Math.sin(ang) * astra.speed;
    p.damage = astra.damage;
    p.color = astra.color;
    p.radius = astra.radius;
    p.aoe = astra.aoe;
    p.pierce = astra.pierce;
    p.fromPlayer = true;
    p.astraIndex = i;
    p.type = ProjectileType.PLAYER;
    p.maxLife = 3;

    // costs
    this.mp = Math.max(0, this.mp - astra.mp);
    this.cooldowns[i] = astra.cooldown;

    // muzzle effects
    if (particles) {
      if (astra.aoe > 0) {
        particles.divineAura(p.x, p.y, astra.color);
      } else {
        particles.trail(p.x, p.y, astra.color);
      }
    }
    return true;
  }

  // Returns true if damage was actually applied (not invulnerable).
  takeDamage(particles) {
    if (this.dying || this.dead) return false;
    if (this.invuln > 0) return false;

    this.lives--;
    this.invuln = this.invulnTime;
    if (particles) particles.lifeLoss(this.x, this.y);

    if (this.lives <= 0) {
      this.dying = true;
      this.deathT = 0;
    }
    return true;
  }

  update(dt, input, bounds) {
    // ── death animation ──
    if (this.dying) {
      this.deathT += dt / 1.0; // ~1s
      if (this.deathT >= 1) {
        this.deathT = 1;
        this.dying = false;
        this.dead = true;
      }
      return;
    }

    const ms = dt * 1000;

    // cooldowns + timers
    for (let i = 0; i < this.cooldowns.length; i++) {
      this.cooldowns[i] = Math.max(0, this.cooldowns[i] - ms);
    }
    if (this.invuln > 0) this.invuln = Math.max(0, this.invuln - ms);
    if (this.frozen > 0) this.frozen = Math.max(0, this.frozen - ms);
    if (this.slow > 0) this.slow = Math.max(0, this.slow - ms);

    // MP regen
    this.mp = Math.min(this.mpMax, this.mp + this.mpRegen * dt);

    // aim toward mouse
    this.angle = Math.atan2(input.mouseY - this.y, input.mouseX - this.x);
    this.facing = Math.cos(this.angle) >= 0 ? 1 : -1;

    // movement (blocked while frozen)
    let dx = 0;
    let dy = 0;
    if (this.frozen <= 0) {
      if (input.isDown("a") || input.isDown("ArrowLeft")) dx -= 1;
      if (input.isDown("d") || input.isDown("ArrowRight")) dx += 1;
      if (input.isDown("w") || input.isDown("ArrowUp")) dy -= 1;
      if (input.isDown("s") || input.isDown("ArrowDown")) dy += 1;
      // virtual joystick (mobile)
      if (input.moveX) dx += input.moveX;
      if (input.moveY) dy += input.moveY;
    }

    this.moving = dx !== 0 || dy !== 0;
    if (this.moving) {
      const len = Math.hypot(dx, dy) || 1;
      dx /= len; // normalize diagonal
      dy /= len;
      const spd = this.speed * (this.slow > 0 ? 0.5 : 1);
      this.x += dx * spd * dt;
      this.y += dy * spd * dt;
      this.animTime += dt;
      this.frame = Math.floor(this.animTime * 8) % 4; // 4 frames @ 8fps
    } else {
      this.animTime = 0;
      this.frame = 0;
    }

    // clamp to arena
    if (bounds) {
      this.x = Math.max(this.radius, Math.min(bounds.w - this.radius, this.x));
      this.y = Math.max(this.radius, Math.min(bounds.h - this.radius, this.y));
    }
  }

  draw(ctx) {
    if (this.dead) return;

    // invulnerability flash: blink every 80ms
    if (this.invuln > 0 && Math.floor(this.invuln / 80) % 2 === 0) {
      return;
    }

    ctx.save();
    ctx.translate(this.x, this.y);

    // death spin + shrink
    if (this.dying) {
      ctx.rotate(this.deathT * Math.PI * 2);
      const s = 1 - this.deathT;
      ctx.scale(s, s);
    }

    // ── shadow ──
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath();
    ctx.ellipse(0, 16, 12, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // walking bob + leg alternation
    const bob = this.moving ? (this.frame % 2 === 0 ? 0 : -1) : 0;
    const legShift = this.moving ? (this.frame === 1 ? 3 : this.frame === 3 ? -3 : 0) : 0;

    ctx.save();
    ctx.translate(0, bob);
    ctx.scale(this.facing, 1); // face aim direction

    // ── legs (under dhoti) ──
    ctx.fillStyle = "#2b1d12";
    ctx.fillRect(-6 + legShift, 8, 4, 8);
    ctx.fillRect(2 - legShift, 8, 4, 8);

    // ── white dhoti with gold border ──
    ctx.fillStyle = "#f3efe2";
    ctx.fillRect(-8, 2, 16, 10);
    ctx.fillStyle = "#f0c040"; // gold border
    ctx.fillRect(-8, 10, 16, 2);

    // ── torso (Vishnu blue skin) ──
    ctx.fillStyle = "#1a4a6b";
    ctx.fillRect(-7, -8, 14, 11);
    // chest highlight
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.fillRect(-7, -8, 5, 11);
    // sacred thread
    ctx.strokeStyle = "rgba(243,239,226,0.7)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-5, -7);
    ctx.lineTo(4, 2);
    ctx.stroke();

    // ── head (blue) ──
    ctx.fillStyle = "#1f5781";
    ctx.fillRect(-5, -18, 10, 10);
    // red + white tilak
    ctx.fillStyle = "#f3efe2";
    ctx.fillRect(-1, -17, 2, 5);
    ctx.fillStyle = "#b3001b";
    ctx.fillRect(-1, -17, 2, 2);
    // eyes
    ctx.fillStyle = "#06121a";
    ctx.fillRect(-3, -13, 2, 2);
    ctx.fillRect(1, -13, 2, 2);

    // ── golden mukut (5-spire crown) ──
    ctx.fillStyle = "#f0c040";
    ctx.fillRect(-6, -21, 12, 3); // base band
    for (let i = 0; i < 5; i++) {
      const sx = -6 + i * 3;
      const h = i === 2 ? 6 : i === 1 || i === 3 ? 4 : 3; // center tallest
      ctx.beginPath();
      ctx.moveTo(sx, -21);
      ctx.lineTo(sx + 1.5, -21 - h);
      ctx.lineTo(sx + 3, -21);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore(); // undo facing flip for the bow (drawn in world angle)

    // ── bow (rotates toward aim) ──
    ctx.save();
    ctx.rotate(this.angle);
    ctx.translate(this.radius + 2, 0);
    ctx.strokeStyle = "#caa04a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 11, -Math.PI / 2.2, Math.PI / 2.2);
    ctx.stroke();
    // bowstring
    ctx.strokeStyle = "rgba(255,255,255,0.5)";
    ctx.lineWidth = 1;
    const sy = 11 * Math.sin(Math.PI / 2.2);
    ctx.beginPath();
    ctx.moveTo(11 * Math.cos(Math.PI / 2.2), -sy);
    ctx.lineTo(11 * Math.cos(Math.PI / 2.2), sy);
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }
}

window.ASTRAS = ASTRAS;
window.Ram = Ram;
