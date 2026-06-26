/* ════════════════════════════════════════════════════════════
   game/projectiles.js — Object-pooled projectiles.
   Pre-allocates a fixed pool; never calls new() during gameplay.
   ════════════════════════════════════════════════════════════ */

// Enemy projectile type constants (behaviour wired in Phase 2).
const ProjectileType = {
  PLAYER: "PLAYER",
  GROUND_SLAM: "GROUND_SLAM",
  CLONE_ARROW: "CLONE_ARROW",
  TELEPORT_BURST: "TELEPORT_BURST",
  TRIPLE_SHOT: "TRIPLE_SHOT",
  SHADOW_GRAB: "SHADOW_GRAB",
  FIRE_RAIN: "FIRE_RAIN",
  CHARGE_WAVE: "CHARGE_WAVE",
  SPEED_BURST: "SPEED_BURST",
  INVISIBLE_BOLT: "INVISIBLE_BOLT",
  MULTI_HEAD_SHOT: "MULTI_HEAD_SHOT",
};

class Projectile {
  constructor() {
    this.trail = [];
    this.reset();
  }

  reset() {
    this.active = false;
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.damage = 0;
    this.color = "#ffffff";
    this.radius = 4;
    this.aoe = 0; // explosion radius on impact (0 = single target)
    this.fromPlayer = true;
    this.astraIndex = 0;
    this.type = ProjectileType.PLAYER;
    this.pierce = false;
    this.life = 0; // seconds alive
    this.maxLife = 4; // auto-despawn safety
    // status effects applied to Ram on hit (enemy projectiles)
    this.freezeMs = 0;
    this.slowMs = 0;
    this.invisible = false; // shimmer-only enemy bolts
    this.trail.length = 0;
  }
}

class ProjectilePool {
  constructor(size = 50) {
    this.size = size;
    this.items = [];
    for (let i = 0; i < size; i++) this.items.push(new Projectile());
  }

  // Returns an inactive projectile (reset) or null if exhausted.
  acquire() {
    for (let i = 0; i < this.items.length; i++) {
      if (!this.items[i].active) {
        const p = this.items[i];
        p.reset();
        p.active = true;
        return p;
      }
    }
    // Pool exhausted — recycle the oldest active rather than allocating.
    console.warn("[ProjectilePool] exhausted; recycling oldest.");
    let oldest = this.items[0];
    for (const it of this.items) if (it.life > oldest.life) oldest = it;
    oldest.reset();
    oldest.active = true;
    return oldest;
  }

  release(p) {
    p.active = false;
  }

  forEachActive(fn) {
    for (let i = 0; i < this.items.length; i++) {
      if (this.items[i].active) fn(this.items[i]);
    }
  }

  activeCount() {
    let n = 0;
    for (const it of this.items) if (it.active) n++;
    return n;
  }

  update(dt, width, height) {
    for (let i = 0; i < this.items.length; i++) {
      const p = this.items[i];
      if (!p.active) continue;

      // store trail (last 8 positions)
      p.trail.unshift({ x: p.x, y: p.y });
      if (p.trail.length > 8) p.trail.pop();

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life += dt;

      const margin = 40;
      if (
        p.life >= p.maxLife ||
        p.x < -margin ||
        p.x > width + margin ||
        p.y < -margin ||
        p.y > height + margin
      ) {
        this.release(p);
      }
    }
  }

  draw(ctx) {
    for (let i = 0; i < this.items.length; i++) {
      const p = this.items[i];
      if (!p.active) continue;

      // invisible enemy bolts: only a faint shimmer, no solid core
      if (p.invisible) {
        const pos = p.trail[Math.min(2, p.trail.length - 1)] || p;
        ctx.globalAlpha = 0.22;
        ctx.fillStyle = p.color || "rgba(200,200,255,1)";
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, p.radius * 0.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        continue;
      }

      // fading trail
      for (let t = p.trail.length - 1; t >= 0; t--) {
        const pos = p.trail[t];
        const f = 1 - t / p.trail.length; // newer = brighter
        ctx.globalAlpha = f * 0.45;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, p.radius * f * 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // glow for AoE astras
      if (p.aoe > 0) {
        ctx.globalAlpha = 0.25;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius * 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // core
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();

      // bright center
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(1, p.radius * 0.4), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

window.ProjectileType = ProjectileType;
window.Projectile = Projectile;
window.ProjectilePool = ProjectilePool;
