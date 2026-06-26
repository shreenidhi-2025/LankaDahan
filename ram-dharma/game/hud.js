/* ════════════════════════════════════════════════════════════
   game/hud.js — Heads-up display, drawn on top each frame.
   Reads state from the GameEngine; tolerant of missing enemy
   (Phase 1 has no enemies yet).
   ════════════════════════════════════════════════════════════ */

class HUD {
  constructor(width, height) {
    this.w = width;
    this.h = height;
    this.displayScore = 0; // animated, lerps toward engine.score
  }

  // ── helpers ──────────────────────────────────────────────
  _heart(ctx, cx, cy, r, filled) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.beginPath();
    ctx.moveTo(0, r * 0.35);
    ctx.bezierCurveTo(-r, -r * 0.6, -r * 0.5, -r, 0, -r * 0.4);
    ctx.bezierCurveTo(r * 0.5, -r, r, -r * 0.6, 0, r * 0.35);
    ctx.closePath();
    if (filled) {
      ctx.fillStyle = "#c0102a";
      ctx.fill();
      ctx.strokeStyle = "#f0c040";
      ctx.lineWidth = 1;
      ctx.stroke();
    } else {
      ctx.strokeStyle = "rgba(160,90,90,0.5)";
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.restore();
  }

  _bar(ctx, x, y, w, h, frac, color, bg = "rgba(0,0,0,0.6)") {
    ctx.fillStyle = bg;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
    ctx.strokeStyle = "rgba(240,192,64,0.4)";
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  }

  draw(ctx, engine) {
    const ram = engine.ram;
    const W = this.w;
    const H = this.h;

    ctx.textBaseline = "alphabetic";

    // ── TOP LEFT: lives + MP ──────────────────────────────
    const maxLives = (window.GAME_CONFIG && GAME_CONFIG.RAM_LIVES) || 5;
    for (let i = 0; i < maxLives; i++) {
      this._heart(ctx, 24 + i * 22, 26, 8, i < ram.lives);
    }
    // MP bar
    this._bar(ctx, 14, 40, 120, 10, ram.mp / ram.mpMax, "#4aa3ff");
    ctx.fillStyle = "rgba(200,220,255,0.9)";
    ctx.font = "600 9px Cinzel, serif";
    ctx.textAlign = "left";
    ctx.fillText("MP " + Math.floor(ram.mp), 16, 49);

    // ── TOP RIGHT: level + enemy HP ───────────────────────
    ctx.textAlign = "right";
    ctx.fillStyle = "#f0c040";
    ctx.font = "700 15px Cinzel, serif";
    const levelName = engine.levelName || "Training Grounds";
    ctx.fillText("LEVEL " + (engine.currentLevel || 1), W - 14, 22);
    ctx.fillStyle = "rgba(200,169,110,0.85)";
    ctx.font = "600 11px Cinzel, serif";
    ctx.fillText(levelName, W - 14, 38);

    const bosses =
      engine.bosses && engine.bosses.length
        ? engine.bosses
        : engine.enemy
        ? [engine.enemy]
        : [];
    let by = 54;
    for (const e of bosses) {
      ctx.fillStyle = "#ff6a6a";
      ctx.font = "600 11px Cinzel, serif";
      ctx.textAlign = "right";
      ctx.fillText(e.name || "Enemy", W - 14, by);
      this._bar(ctx, W - 214, by + 5, 200, 10, e.maxHp ? e.hp / e.maxHp : 0, "#b3001b");
      by += 32;
    }

    // ── TOP CENTER: score + combo ─────────────────────────
    const target = engine.score || 0;
    this.displayScore += (target - this.displayScore) * 0.15;
    if (Math.abs(target - this.displayScore) < 1) this.displayScore = target;
    ctx.textAlign = "center";
    ctx.fillStyle = "#f0c040";
    ctx.font = "700 22px Cinzel, serif";
    ctx.fillText(Math.floor(this.displayScore).toLocaleString(), W / 2, 28);

    const combo = engine.combo || 0;
    const mult = engine.comboMultiplier || 1;
    if (combo >= 3) {
      const scale = 1 + Math.min(combo, 12) / 24;
      ctx.save();
      ctx.translate(W / 2, 50);
      ctx.scale(scale, scale);
      ctx.fillStyle = "#ffd24d";
      ctx.font = "700 14px Cinzel, serif";
      ctx.fillText(combo + "x  COMBO  (" + mult.toFixed(1) + ")", 0, 0);
      ctx.restore();
    }

    // ── BOTTOM CENTER: 5 astra slots ──────────────────────
    const slot = 52;
    const gap = 8;
    const totalW = ASTRAS.length * slot + (ASTRAS.length - 1) * gap;
    let sx = W / 2 - totalW / 2;
    const sy = H - slot - 14;

    for (let i = 0; i < ASTRAS.length; i++) {
      const a = ASTRAS[i];
      const selected = ram.selectedAstra === i;
      const affordable = ram.mp >= a.mp;

      // slot bg
      ctx.fillStyle = "rgba(0,0,0,0.65)";
      ctx.fillRect(sx, sy, slot, slot);

      // selected = gold border, else faint
      ctx.lineWidth = selected ? 3 : 1;
      ctx.strokeStyle = selected
        ? "#f0c040"
        : affordable
        ? "rgba(240,192,64,0.35)"
        : "rgba(120,120,120,0.3)";
      ctx.strokeRect(sx + 0.5, sy + 0.5, slot, slot);

      // key number
      ctx.fillStyle = selected ? "#f0c040" : "rgba(200,169,110,0.7)";
      ctx.font = "700 11px Cinzel, serif";
      ctx.textAlign = "left";
      ctx.fillText(String(i + 1), sx + 5, sy + 14);

      // emoji icon
      ctx.font = "20px serif";
      ctx.textAlign = "center";
      ctx.globalAlpha = affordable ? 1 : 0.4;
      ctx.fillText(a.emoji, sx + slot / 2, sy + slot / 2 + 4);
      ctx.globalAlpha = 1;

      // mp cost
      ctx.fillStyle = affordable ? "#4aa3ff" : "#a35";
      ctx.font = "600 9px Cinzel, serif";
      ctx.textAlign = "right";
      ctx.fillText(a.mp > 0 ? a.mp + " MP" : "FREE", sx + slot - 4, sy + slot - 5);

      // cooldown pie overlay
      if (a.showCooldown && ram.cooldowns[i] > 0) {
        const frac = ram.cooldowns[i] / a.cooldown;
        ctx.fillStyle = "rgba(0,0,0,0.62)";
        ctx.beginPath();
        ctx.moveTo(sx + slot / 2, sy + slot / 2);
        ctx.arc(
          sx + slot / 2,
          sy + slot / 2,
          slot * 0.7,
          -Math.PI / 2,
          -Math.PI / 2 + frac * Math.PI * 2
        );
        ctx.closePath();
        ctx.fill();
      }

      sx += slot + gap;
    }

    // ── BOTTOM LEFT: weakness ─────────────────────────────
    ctx.textAlign = "left";
    ctx.font = "600 11px Cinzel, serif";
    if (engine.enemy && engine.enemy.varies) {
      ctx.fillStyle = "#ff8a3c";
      ctx.fillText("WEAK TO: VARIES (per head)", 16, H - 20);
    } else if (engine.enemy && engine.enemy.weakness !== undefined) {
      const wa = ASTRAS[engine.enemy.weakness];
      ctx.fillStyle = "#ff8a3c";
      ctx.fillText("WEAK TO: " + wa.name.toUpperCase() + " " + wa.emoji, 16, H - 20);
    } else {
      ctx.fillStyle = "rgba(160,160,160,0.55)";
      ctx.fillText("WEAK TO: —", 16, H - 20);
    }

    // ── BOTTOM RIGHT: timer + speed-bonus indicator ───────
    ctx.textAlign = "right";
    const t = engine.levelTime || 0;
    const par = engine.parTime || 0;
    const mm = String(Math.floor(t / 60)).padStart(2, "0");
    const ss = String(Math.floor(t % 60)).padStart(2, "0");
    const onPace = par > 0 && t < par;
    ctx.fillStyle = onPace ? "#5ad15a" : "rgba(200,169,110,0.85)";
    ctx.font = "700 13px Cinzel, serif";
    ctx.fillText(mm + ":" + ss, W - 16, H - 20);
    if (onPace) {
      ctx.fillStyle = "#5ad15a";
      ctx.font = "600 9px Cinzel, serif";
      ctx.fillText("● ON PACE", W - 16, H - 34);
    }

    // ── FLOATING DAMAGE NUMBERS ───────────────────────────
    if (engine.floatingNumbers) {
      for (const f of engine.floatingNumbers) {
        const a = Math.max(0, f.life / f.maxLife);
        const rise = (1 - a) * 40;
        ctx.globalAlpha = a;
        ctx.textAlign = "center";
        ctx.fillStyle = f.color;
        ctx.font = (f.weakness ? "700 18px" : "600 14px") + " Cinzel, serif";
        ctx.fillText(f.text, f.x, f.y - rise);
        ctx.globalAlpha = 1;
      }
    }
  }
}

window.HUD = HUD;
