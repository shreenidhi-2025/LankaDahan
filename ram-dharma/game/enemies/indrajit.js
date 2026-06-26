/* Indrajit — Level 9B (dual boss). Weakness: Arrow (idx 0). HP 1400.
   Invisible bolts + Nagapasha binding. Mostly untargetable unless
   exposed (Kumbhakarna asleep) or revealed by an Arrow hit. */
class Indrajit extends BaseEnemy {
  constructor(engine) {
    super(engine, {
      name: "Indrajit",
      hp: 1400,
      moveSpeed: 170,
      weakness: 0,
      w: 50,
      h: 70,
      color: "#3a2a5a",
      phaseThresholds: [0.5],
      y: 120,
    });
    this.partner = null;
    this.exposed = false; // set true while Kumbhakarna sleeps
    this.berserk = false;
    this.fullInvis = 0; // phase 2 timed invisibility
    this.reveal = 0; // brief visibility after an arrow hit
  }

  get invisActive() {
    // visible when exposed or freshly revealed; otherwise shimmer-only
    if (this.exposed || this.reveal > 0) return false;
    return true;
  }

  onPhaseChange(n) {
    if (n === 2) this.fullInvis = 6;
  }

  // Only Arrow (idx 0) damages while invisible; arrows reveal him.
  takeDamage(amount, astraIndex, x, y) {
    if (this.invisActive && astraIndex !== 0) {
      return { damage: 0, weakness: false };
    }
    if (astraIndex === 0) this.reveal = 0.7;
    return super.takeDamage(amount, astraIndex, x, y);
  }

  ai(dt, ram, pool, particles) {
    if (this.reveal > 0) this.reveal -= dt;
    if (this.fullInvis > 0) this.fullInvis -= dt;

    // hide near Kumbhakarna unless berserk/exposed
    if (this.partner && !this.partner.dead && !this.berserk) {
      const px = this.partner.x + 70;
      const py = this.partner.y - 20;
      this.moveToward(px, py, dt, this.moveSpeed * 0.6);
    } else {
      // berserk: weave aggressively around Ram
      this.moveAround(ram.x, ram.y, dt, 150, this.moveSpeed, 1);
    }

    const boltCd = this.berserk ? 0.8 : 1.6;
    if (this.every("bolt", dt, boltCd)) {
      this.fireAt(ram.x, ram.y, {
        speed: 380,
        color: "rgba(180,140,255,1)",
        radius: 6,
        damage: 1,
        invisible: this.invisActive,
        type: ProjectileType.INVISIBLE_BOLT,
      });
    }

    // Nagapasha binding snake — freeze on hit
    if (this.every("naga", dt, 5)) {
      this.fireAt(ram.x, ram.y, {
        speed: 220,
        color: "#3aa05a",
        radius: 9,
        damage: 1,
        freezeMs: 2500,
        type: ProjectileType.INVISIBLE_BOLT,
      });
    }
  }

  drawBody(ctx) {
    let alpha = 1;
    if (this.invisActive) alpha = this.fullInvis > 0 ? 0.06 : 0.14;
    else if (this.reveal > 0) alpha = 1;
    ctx.globalAlpha = alpha;

    ctx.fillStyle = this.color;
    ctx.fillRect(-16, -26, 32, 52);
    ctx.fillStyle = "#5a3a8a";
    ctx.fillRect(-16, -14, 32, 8);
    ctx.fillStyle = "#2a1a4a";
    ctx.fillRect(-10, -40, 20, 16);
    ctx.fillStyle = "#c8a0ff";
    ctx.fillRect(-6, -34, 4, 4);
    ctx.fillRect(2, -34, 4, 4);
    // purple energy bow
    ctx.strokeStyle = "#a06aff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(20, 0, 14, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}
window.Indrajit = Indrajit;
