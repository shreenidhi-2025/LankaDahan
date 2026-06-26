/* ════════════════════════════════════════════════════════════
   game/levels.js — LevelManager: configs, intro & complete overlays.
   ════════════════════════════════════════════════════════════ */

const LEVEL_LORE = [
  "The accursed gandharva who prowled the Dandaka forest",
  "The deceiver who wore a thousand faces",
  "The demoness who defied even the gods",
  "Ravan's own son, born for battle",
  "The shadow-eater who dwelt in the deep ocean",
  "Keeper of the cursed fire that consumed holy yajnas",
  "Commander of Ravan's southern rakshasa army",
  "The swiftest blade in all of Lanka",
  "The giant who shook the earth, and the son who conquered Indra",
  "The Lord of Lanka. Ten heads, twenty arms, and the pride of three worlds",
];

class LevelManager {
  constructor(engine) {
    this.engine = engine;
    this.par = (window.GAME_CONFIG && GAME_CONFIG.PAR_TIMES) || [];
    this.lore = LEVEL_LORE;
    this.configs = [
      { n: 1, name: "Viradha", enemies: [Viradha] },
      { n: 2, name: "Maricha", enemies: [Maricha] },
      { n: 3, name: "Tadaka", enemies: [Tadaka] },
      { n: 4, name: "Aksha Kumar", enemies: [AkshaKumar] },
      { n: 5, name: "Simhika", enemies: [Simhika] },
      { n: 6, name: "Subahu", enemies: [Subahu] },
      { n: 7, name: "Khara", enemies: [Khara] },
      { n: 8, name: "Dushana", enemies: [Dushana] },
      { n: 9, name: "Kumbhakarna & Indrajit", enemies: [Kumbhakarna, Indrajit] },
      { n: 10, name: "Ravan", enemies: [Ravan] },
    ];
    this.maxLevel = this.configs.length;
    this.introTimer = 0;
    this.introDuration = 3;
  }

  config(n) {
    return this.configs[n - 1];
  }

  build(n) {
    const cfg = this.config(n);
    const bosses = cfg.enemies.map((Cls) => new Cls(this.engine));
    // position multiple bosses apart
    if (bosses.length === 2) {
      bosses[0].x = this.engine.W * 0.35;
      bosses[1].x = this.engine.W * 0.65;
      bosses[0].partner = bosses[1];
      bosses[1].partner = bosses[0];
    }
    return bosses;
  }

  startLevel(n) {
    const e = this.engine;
    e.currentLevel = n;
    e.bosses = this.build(n);
    e.enemy = e.bosses[0];
    e.parTime = this.par[n - 1] || 0;
    e.levelName = this.config(n).name;
    e.levelTime = 0;
    e.scoring.resetLevel();
    e.dimOverlay = 0;
    e.minions.clear();
    e.pool.forEachActive((p) => e.pool.release(p));

    this.introTimer = this.introDuration;
    e.state = GameState.INTRO;
  }

  updateIntro(dt) {
    this.introTimer -= dt;
    if (this.introTimer <= 0) {
      this.engine.state = GameState.PLAYING;
      this.engine.levelTime = 0;
    }
  }

  // ── overlays ─────────────────────────────────────────────
  drawIntro(ctx) {
    const e = this.engine;
    const W = e.W;
    const H = e.H;
    const cfg = this.config(e.currentLevel);

    // fade: in 0.5s, hold, out 0.5s
    let alpha = 1;
    const t = this.introDuration - this.introTimer;
    if (t < 0.5) alpha = t / 0.5;
    else if (this.introTimer < 0.5) alpha = this.introTimer / 0.5;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = "rgba(5,2,8,0.9)";
    ctx.fillRect(0, 0, W, H);

    ctx.textAlign = "center";
    // level number
    ctx.fillStyle = "rgba(200,169,110,0.8)";
    ctx.font = "600 16px Cinzel, serif";
    ctx.fillText("LEVEL " + cfg.n, W / 2, H / 2 - 120);

    // enemy portrait (scaled-up reuse of draw)
    const boss = e.bosses[0];
    if (boss) {
      ctx.save();
      ctx.translate(W / 2, H / 2 - 40);
      ctx.scale(1.4, 1.4);
      const sx = boss.x;
      const sy = boss.y;
      boss.x = 0;
      boss.y = 0;
      // draw body only (no hazards / translate handled here)
      if (boss.drawBody) boss.drawBody(ctx);
      boss.x = sx;
      boss.y = sy;
      ctx.restore();
    }

    // name
    ctx.fillStyle = "#f0c040";
    ctx.font = "900 44px Cinzel, serif";
    ctx.fillText(cfg.name.toUpperCase(), W / 2, H / 2 + 60);

    // lore
    ctx.fillStyle = "rgba(200,169,110,0.7)";
    ctx.font = "italic 14px Cinzel, serif";
    ctx.fillText('"' + this.lore[cfg.n - 1] + '"', W / 2, H / 2 + 88);

    // weakness
    let weakText = "WEAKNESS: VARIES";
    if (boss && boss.weakness !== undefined && !boss.varies) {
      const wa = ASTRAS[boss.weakness];
      weakText = "WEAKNESS: " + wa.name.toUpperCase() + " " + wa.emoji;
    }
    ctx.fillStyle = "#ff8a3c";
    ctx.font = "700 16px Cinzel, serif";
    ctx.fillText(weakText, W / 2, H / 2 + 118);

    // enemy HP bar filling from empty (preview)
    const fill = Math.min(1, t / this.introDuration);
    const bw = 280;
    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.fillRect(W / 2 - bw / 2, H / 2 + 134, bw, 12);
    ctx.fillStyle = "#b3001b";
    ctx.fillRect(W / 2 - bw / 2, H / 2 + 134, bw * fill, 12);
    ctx.strokeStyle = "rgba(240,192,64,0.4)";
    ctx.strokeRect(W / 2 - bw / 2 + 0.5, H / 2 + 134.5, bw, 12);

    ctx.restore();
  }

  drawComplete(ctx) {
    const e = this.engine;
    const W = e.W;
    const H = e.H;
    const b = e.lastBreakdown || {};

    ctx.fillStyle = "rgba(5,2,8,0.82)";
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = "center";

    ctx.fillStyle = "#f0c040";
    ctx.font = "900 36px Cinzel, serif";
    ctx.fillText("LEVEL " + e.currentLevel + " CLEARED", W / 2, 150);

    const rows = [
      ["Base (damage)", b.base || 0],
      ["Kill bonus", b.kill || 0],
      ["Speed bonus", b.speed || 0],
      ["No-damage bonus", b.noDamage || 0],
      ["Lives bonus", b.lives || 0],
    ];
    ctx.font = "600 16px Cinzel, serif";
    let y = 210;
    for (const [label, val] of rows) {
      ctx.textAlign = "left";
      ctx.fillStyle = "rgba(200,169,110,0.85)";
      ctx.fillText(label, W / 2 - 160, y);
      ctx.textAlign = "right";
      ctx.fillStyle = "#fff";
      ctx.fillText("+" + Math.round(val).toLocaleString(), W / 2 + 160, y);
      y += 34;
    }

    ctx.strokeStyle = "rgba(240,192,64,0.4)";
    ctx.beginPath();
    ctx.moveTo(W / 2 - 160, y - 12);
    ctx.lineTo(W / 2 + 160, y - 12);
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = "#f0c040";
    ctx.font = "700 22px Cinzel, serif";
    ctx.fillText(
      "TOTAL  " + Math.round(e.score).toLocaleString(),
      W / 2,
      y + 26
    );
  }
}

window.LEVEL_LORE = LEVEL_LORE;
window.LevelManager = LevelManager;
