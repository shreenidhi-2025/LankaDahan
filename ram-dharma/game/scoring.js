/* ════════════════════════════════════════════════════════════
   game/scoring.js — ScoringSystem: combos, bonuses, floating
   damage numbers, Firebase submission, badge auto-award.
   ════════════════════════════════════════════════════════════ */

class ScoringSystem {
  constructor(engine) {
    this.engine = engine;
    this.cfg = window.GAME_CONFIG;
    this.reset();
  }

  reset() {
    this.totalScore = 0;
    this.levelScores = []; // one entry per completed level
    this.maxCombo = 0;
    this.speedBonusLevels = 0;
    this.flawlessLevels = 0;
    this.lastBreakdown = null;
    this.floatingNumbers = [];
    this.resetLevel();
  }

  resetLevel() {
    this.currentLevelScore = 0;
    this.levelBase = 0;
    this.damageTaken = false;
    this.weaknessHits = 0;
    this.combo = 0;
    this.comboMultiplier = 1;
    this.comboTimer = 0;
    this.floatingNumbers.length = 0;
  }

  // 1 hit=1.0x, 3=1.1x, 5=1.3x, 8=1.5x, 12=2.0x
  _comboMult(c) {
    if (c >= 12) return 2.0;
    if (c >= 8) return 1.5;
    if (c >= 5) return 1.3;
    if (c >= 3) return 1.1;
    return 1.0;
  }

  // ── score events ─────────────────────────────────────────
  onDamageDealt(dmg, isWeaknessHit, x, y) {
    const pts = Math.round(dmg * this.cfg.DAMAGE_TO_POINTS * this.comboMultiplier);
    this.currentLevelScore += pts;
    this.levelBase += pts;
    this.totalScore += pts;
    if (isWeaknessHit) this.weaknessHits++;

    this.combo++;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    this.comboTimer = this.cfg.COMBO_RESET_TIME / 1000;
    this.comboMultiplier = this._comboMult(this.combo);

    this.spawnDamageNumber(x, y, Math.round(dmg), isWeaknessHit);
  }

  onEnemyKilled() {
    this.currentLevelScore += this.cfg.KILL_BONUS;
    this.totalScore += this.cfg.KILL_BONUS;
  }

  onMinionKilled() {
    this.currentLevelScore += 50;
    this.totalScore += 50;
  }

  onLifeLost() {
    this.damageTaken = true;
    this.combo = 0;
    this.comboMultiplier = 1;
    this.comboTimer = 0;
  }

  // Returns the breakdown object (also stored as lastBreakdown).
  onLevelComplete(livesRemaining, elapsedSeconds, bossCount, parTime) {
    const base = this.levelBase;
    const kill = this.cfg.KILL_BONUS * bossCount;
    const speed =
      parTime > 0 && elapsedSeconds < parTime
        ? Math.min(
            this.cfg.SPEED_BONUS_MAX,
            Math.round(((parTime - elapsedSeconds) / parTime) * this.cfg.SPEED_BONUS_MAX)
          )
        : 0;
    const noDamage = this.damageTaken ? 0 : this.cfg.NO_DAMAGE_BONUS;
    const lives = livesRemaining * this.cfg.LIFE_BONUS;

    if (speed > 0) this.speedBonusLevels++;
    if (!this.damageTaken) this.flawlessLevels++;

    const bonusTotal = kill + speed + noDamage + lives;
    this.totalScore += bonusTotal;
    this.currentLevelScore += bonusTotal;

    this.lastBreakdown = { base, kill, speed, noDamage, lives, total: this.currentLevelScore };
    this.levelScores.push(this.currentLevelScore);
    return this.lastBreakdown;
  }

  getLevelBreakdown() {
    return this.lastBreakdown;
  }

  // ── floating damage numbers ──────────────────────────────
  spawnDamageNumber(x, y, amount, isWeakness) {
    this.floatingNumbers.push({
      x,
      y,
      text: (isWeakness ? "💥 " : "") + amount,
      weakness: !!isWeakness,
      color: isWeakness ? "#ffd24d" : "#f3efe2",
      life: 0.6,
      maxLife: 0.6,
    });
  }

  update(dt) {
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
        this.comboMultiplier = 1;
      }
    }
    for (let i = this.floatingNumbers.length - 1; i >= 0; i--) {
      const f = this.floatingNumbers[i];
      f.life -= dt;
      if (f.life <= 0) this.floatingNumbers.splice(i, 1);
    }
  }

  // HUD also reads this.floatingNumbers directly; provided for parity.
  drawDamageNumbers(ctx) {
    for (const f of this.floatingNumbers) {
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

  // ── badges ───────────────────────────────────────────────
  checkAndAwardBadges(meta) {
    const earned = [];
    if (meta.levelReached >= 1) earned.push("first_kill");
    if (meta.levelReached >= 5) earned.push("reach_level_5");
    if (meta.completed) earned.push("lanka_bane");
    if (this.flawlessLevels > 0) earned.push("flawless_level");
    if (this.maxCombo >= 15) earned.push("combo_master");
    if (meta.completed && meta.livesRemaining === 5) earned.push("undying");
    if (this.speedBonusLevels >= 5) earned.push("speedrunner");
    return earned;
  }

  // ── Firebase ─────────────────────────────────────────────
  async submitToFirebase(uid, username, meta) {
    const RF = window.RamFirebase;
    if (!RF) throw new Error("Firebase not loaded");

    const levelScores = this.levelScores.slice();
    // include the partial level if the run ended mid-level (game over)
    if (levelScores.length < meta.levelReached) {
      levelScores.push(this.currentLevelScore);
    }

    const scoreData = {
      username,
      photoURL: meta.photoURL || "",
      score: Math.round(this.totalScore),
      levelReached: meta.levelReached,
      livesRemaining: meta.livesRemaining,
      completed: !!meta.completed,
      duration: meta.duration,
      levelScores,
    };

    await RF.submitScore(scoreData); // adds uid + date/week/month/year, updates user stats

    const badges = this.checkAndAwardBadges(meta);
    for (const b of badges) {
      try {
        await RF.awardBadge(uid, b);
      } catch (e) {
        console.warn("[scoring] badge award failed:", b, e);
      }
    }
    return { scoreData, badges };
  }
}

window.ScoringSystem = ScoringSystem;
