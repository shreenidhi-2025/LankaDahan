/* ════════════════════════════════════════════════════════════
   game/engine.js — Core game engine.
   GAME_CONFIG, InputManager, GameEngine (loop, layers, floor,
   state machine). Phase 1: Ram sandbox — move, aim, fire, HUD.
   ════════════════════════════════════════════════════════════ */

const GAME_CONFIG = {
  WIDTH: 800,
  HEIGHT: 600,
  RAM_SPEED: 180, // px/s
  RAM_LIVES: 5, // total lives across all levels
  RAM_MP_MAX: 100,
  RAM_MP_REGEN: 4, // per second
  RAM_INVULN_TIME: 1500, // ms
  DAMAGE_TO_POINTS: 10,
  KILL_BONUS: 500,
  SPEED_BONUS_MAX: 1000,
  NO_DAMAGE_BONUS: 1000,
  LIFE_BONUS: 200,
  COMBO_RESET_TIME: 2500, // ms
  WEAKNESS_MULTIPLIER: 2.0,
  MAX_PARTICLES: 200,
  PROJECTILE_POOL_SIZE: 50,
  PAR_TIMES: [90, 120, 110, 130, 150, 140, 160, 150, 240, 300],
};
window.GAME_CONFIG = GAME_CONFIG;

const GameState = {
  LOADING: "LOADING",
  INTRO: "INTRO",
  PLAYING: "PLAYING",
  LEVEL_COMPLETE: "LEVEL_COMPLETE",
  GAME_OVER: "GAME_OVER",
  VICTORY: "VICTORY",
};

/* ════════════════════════════════════════════════
   InputManager
   ════════════════════════════════════════════════ */
class InputManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = {};
    this.mouseX = GAME_CONFIG.WIDTH / 2;
    this.mouseY = GAME_CONFIG.HEIGHT / 2;
    this.mouseDown = false;
    this.clicked = false; // edge-triggered, consumed per frame
    this.touchActive = false;
    // virtual joystick (mobile) + auto-aim flag
    this.moveX = 0;
    this.moveY = 0;
    this.touchAim = false;

    // keyboard
    window.addEventListener("keydown", (e) => {
      this.keys[e.key] = true;
      // prevent page scroll on space / arrows
      if ([" ", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) {
        e.preventDefault();
      }
    });
    window.addEventListener("keyup", (e) => {
      this.keys[e.key] = false;
    });

    // mouse
    const setMouse = (clientX, clientY) => {
      const rect = canvas.getBoundingClientRect();
      const scaleX = GAME_CONFIG.WIDTH / rect.width;
      const scaleY = GAME_CONFIG.HEIGHT / rect.height;
      this.mouseX = (clientX - rect.left) * scaleX;
      this.mouseY = (clientY - rect.top) * scaleY;
    };
    canvas.addEventListener("mousemove", (e) => setMouse(e.clientX, e.clientY));
    canvas.addEventListener("mousedown", (e) => {
      setMouse(e.clientX, e.clientY);
      this.mouseDown = true;
      this.clicked = true;
    });
    window.addEventListener("mouseup", () => {
      this.mouseDown = false;
    });

    // touch (basic — full mobile controls land in Phase 7)
    canvas.addEventListener(
      "touchstart",
      (e) => {
        const t = e.touches[0];
        if (t) {
          setMouse(t.clientX, t.clientY);
          this.mouseDown = true;
          this.clicked = true;
          this.touchActive = true;
        }
        e.preventDefault();
      },
      { passive: false }
    );
    canvas.addEventListener(
      "touchmove",
      (e) => {
        const t = e.touches[0];
        if (t) setMouse(t.clientX, t.clientY);
        e.preventDefault();
      },
      { passive: false }
    );
    window.addEventListener("touchend", () => {
      this.mouseDown = false;
    });
  }

  isDown(key) {
    // accept both lower/upper for letters
    return !!(this.keys[key] || this.keys[key.toLowerCase()] || this.keys[key.toUpperCase()]);
  }

  consumeClick() {
    const c = this.clicked;
    this.clicked = false;
    return c;
  }
}

/* ════════════════════════════════════════════════
   GameEngine
   ════════════════════════════════════════════════ */
class GameEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.W = GAME_CONFIG.WIDTH;
    this.H = GAME_CONFIG.HEIGHT;
    this._setupHiDPI();

    this.input = new InputManager(canvas);
    this.pool = new ProjectilePool(GAME_CONFIG.PROJECTILE_POOL_SIZE);
    this.particles = new ParticleSystem(GAME_CONFIG.MAX_PARTICLES);
    this.ram = new Ram(this.W / 2, this.H / 2);
    this.hud = new HUD(this.W, this.H);
    this.minions = new MinionManager(this);
    this.levelManager = new LevelManager(this);
    this.sound = new SoundManager();

    // resume audio on first user gesture (browser autoplay policy)
    const resume = () => this.sound.resume();
    window.addEventListener("pointerdown", resume);
    window.addEventListener("keydown", resume);
    window.addEventListener("touchstart", resume, { passive: true });

    this.floor = this._buildFloor();

    // session data
    this.state = GameState.LOADING;
    this.startTime = performance.now();
    this.totalLives = GAME_CONFIG.RAM_LIVES;
    this.currentLevel = 1;
    this.levelTime = 0;
    this.parTime = 0;
    this.levelName = "";

    // enemies
    this.bosses = [];
    this.enemy = null;

    // scoring system (Phase 3)
    this.scoring = new ScoringSystem(this);
    this.completeTimer = 0;
    this._submitted = false;

    // visual flags driven by enemies
    this.dimOverlay = 0;
    this.flashWhite = 0;

    // screen shake
    this.shakeTime = 0;
    this.shakeMag = 0;

    this._lastTS = 0;
  }

  _setupHiDPI() {
    const dpr = window.devicePixelRatio || 1;
    this.dpr = dpr;
    this.canvas.width = this.W * dpr;
    this.canvas.height = this.H * dpr;
    this.canvas.style.width = this.W + "px";
    this.canvas.style.height = this.H + "px";
    this.ctx = this.canvas.getContext("2d");
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
  }

  // Pre-render the battlefield floor once to an offscreen canvas.
  _buildFloor() {
    const off = document.createElement("canvas");
    off.width = this.W;
    off.height = this.H;
    const c = off.getContext("2d");

    // base
    c.fillStyle = "#15100a";
    c.fillRect(0, 0, this.W, this.H);

    // 16px stone tiles, dark ochre palette
    const tile = 16;
    for (let y = 0; y < this.H; y += tile) {
      for (let x = 0; x < this.W; x += tile) {
        const n = ((x / tile) * 7 + (y / tile) * 13) % 5;
        const shade = 18 + n * 4;
        c.fillStyle = `rgb(${shade + 8},${shade + 2},${shade - 4})`;
        c.fillRect(x, y, tile - 1, tile - 1);
      }
    }
    // grid lines
    c.strokeStyle = "rgba(0,0,0,0.35)";
    c.lineWidth = 1;
    for (let x = 0; x <= this.W; x += tile) {
      c.beginPath();
      c.moveTo(x + 0.5, 0);
      c.lineTo(x + 0.5, this.H);
      c.stroke();
    }
    for (let y = 0; y <= this.H; y += tile) {
      c.beginPath();
      c.moveTo(0, y + 0.5);
      c.lineTo(this.W, y + 0.5);
      c.stroke();
    }

    // center mandala — faint golden concentric circles
    const cx = this.W / 2;
    const cy = this.H / 2;
    c.strokeStyle = "rgba(240,192,64,0.10)";
    c.lineWidth = 2;
    for (const r of [60, 110, 160]) {
      c.beginPath();
      c.arc(cx, cy, r, 0, Math.PI * 2);
      c.stroke();
    }
    // mandala spokes
    c.strokeStyle = "rgba(240,192,64,0.07)";
    c.lineWidth = 1;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      c.beginPath();
      c.moveTo(cx, cy);
      c.lineTo(cx + Math.cos(a) * 160, cy + Math.sin(a) * 160);
      c.stroke();
    }

    // decorative edge columns
    c.fillStyle = "rgba(40,30,18,0.9)";
    const colW = 22;
    for (let y = 30; y < this.H - 30; y += 90) {
      c.fillRect(6, y, colW, 60);
      c.fillRect(this.W - 6 - colW, y, colW, 60);
      c.fillStyle = "rgba(240,192,64,0.08)";
      c.fillRect(6, y, colW, 6);
      c.fillRect(this.W - 6 - colW, y, colW, 6);
      c.fillStyle = "rgba(40,30,18,0.9)";
    }

    return off;
  }

  // ── scoring proxies (HUD / levels read these) ──
  get score() {
    return this.scoring.totalScore;
  }
  get combo() {
    return this.scoring.combo;
  }
  get comboMultiplier() {
    return this.scoring.comboMultiplier;
  }
  get floatingNumbers() {
    return this.scoring.floatingNumbers;
  }
  get lastBreakdown() {
    return this.scoring.lastBreakdown;
  }

  shake(mag, dur) {
    this.shakeMag = mag;
    this.shakeTime = dur;
  }

  setupControls() {
    const $ = (id) => document.getElementById(id);

    // Mute toggle
    const muteBtn = $("muteBtn");
    if (muteBtn) {
      const sync = () => (muteBtn.textContent = this.sound.muted ? "🔇" : "🔊");
      sync();
      muteBtn.addEventListener("click", () => {
        this.sound.resume();
        this.sound.toggleMute();
        sync();
      });
    }

    // Touch controls
    const isTouch =
      "ontouchstart" in window ||
      (typeof navigator !== "undefined" && navigator.maxTouchPoints > 0);
    const mc = $("mobileControls");
    if (!isTouch || !mc) return;

    mc.style.display = "block";
    this.input.touchAim = true;

    // virtual joystick
    const joy = $("joystick");
    const knob = $("joyKnob");
    const R = 50;
    let jid = null, cx = 0, cy = 0;
    const moveKnob = (t) => {
      let dx = t.clientX - cx, dy = t.clientY - cy;
      const d = Math.hypot(dx, dy) || 1;
      const m = Math.min(d, R);
      const a = Math.atan2(dy, dx);
      const kx = Math.cos(a) * m, ky = Math.sin(a) * m;
      knob.style.transform = `translate(${kx}px,${ky}px)`;
      this.input.moveX = kx / R;
      this.input.moveY = ky / R;
    };
    joy.addEventListener("touchstart", (e) => {
      const r = joy.getBoundingClientRect();
      cx = r.left + r.width / 2;
      cy = r.top + r.height / 2;
      jid = e.changedTouches[0].identifier;
      moveKnob(e.changedTouches[0]);
      e.preventDefault();
    }, { passive: false });
    joy.addEventListener("touchmove", (e) => {
      for (const t of e.changedTouches) if (t.identifier === jid) moveKnob(t);
      e.preventDefault();
    }, { passive: false });
    const endJoy = () => {
      jid = null;
      knob.style.transform = "translate(0,0)";
      this.input.moveX = 0;
      this.input.moveY = 0;
    };
    joy.addEventListener("touchend", endJoy);
    joy.addEventListener("touchcancel", endJoy);

    // fire button
    const fire = $("fireBtn");
    fire.addEventListener("touchstart", (e) => { this.input.mouseDown = true; e.preventDefault(); }, { passive: false });
    fire.addEventListener("touchend", (e) => { this.input.mouseDown = false; e.preventDefault(); }, { passive: false });

    // astra buttons
    const astraWrap = $("astraBtns");
    if (astraWrap) {
      astraWrap.innerHTML = "";
      ASTRAS.forEach((a, i) => {
        const b = document.createElement("button");
        b.className = "astra-btn";
        b.textContent = a.emoji;
        b.addEventListener("touchstart", (e) => {
          this.ram.selectAstra(i);
          astraWrap.querySelectorAll(".astra-btn").forEach((x) => x.classList.remove("sel"));
          b.classList.add("sel");
          e.preventDefault();
        }, { passive: false });
        astraWrap.appendChild(b);
      });
      const first = astraWrap.querySelector(".astra-btn");
      if (first) first.classList.add("sel");
    }
  }

  start() {
    this.gameStartTime = performance.now();
    this.setupControls();
    this.levelManager.startLevel(1);
    this._lastTS = performance.now();
    const loop = (ts) => {
      let elapsed = (ts - this._lastTS) / 1000;
      this._lastTS = ts;
      const dt = Math.min(elapsed, 0.05); // clamp at 50ms
      this.update(dt);
      this.render();
      this._raf = requestAnimationFrame(loop);
    };
    this._raf = requestAnimationFrame(loop);
  }

  update(dt) {
    if (this.flashWhite > 0) this.flashWhite = Math.max(0, this.flashWhite - dt * 1.2);

    switch (this.state) {
      case GameState.INTRO:
        this.particles.update(dt);
        this.levelManager.updateIntro(dt);
        break;
      case GameState.PLAYING:
        this._updatePlaying(dt);
        break;
      case GameState.LEVEL_COMPLETE:
        this.particles.update(dt);
        this.completeTimer -= dt;
        if (this.completeTimer <= 0) this.nextLevel();
        break;
      case GameState.GAME_OVER:
      case GameState.VICTORY:
        this.particles.update(dt);
        if (this.input.consumeClick() || this.input.isDown(" ")) {
          window.location.reload();
        }
        break;
    }
  }

  _updatePlaying(dt) {
    const bounds = { w: this.W, h: this.H };

    // astra selection (keys 1-5)
    for (let i = 0; i < 5; i++) {
      if (this.input.isDown(String(i + 1))) this.ram.selectAstra(i);
    }

    // mobile auto-aim: point at nearest target so bow + fire align
    if (this.input.touchAim) {
      const t = this._nearestTarget();
      if (t) {
        this.input.mouseX = t.x;
        this.input.mouseY = t.y;
      }
    }

    // firing: click / hold / space
    const wantFire = this.input.mouseDown || this.input.isDown(" ");
    this.input.consumeClick();
    if (wantFire) {
      const fired = this.ram.fireAstra(
        this.ram.selectedAstra,
        this.input.mouseX,
        this.input.mouseY,
        this.pool,
        this.particles
      );
      if (fired) this.sound.astra(this.ram.selectedAstra);
    }

    this.ram.update(dt, this.input, bounds);
    for (const b of this.bosses) {
      b.update(dt, this.ram, this.pool, this.particles);
      if (b.dead && !b._soundPlayed) {
        b._soundPlayed = true;
        this.sound.enemyDeath();
      }
    }
    this.minions.update(dt, this.ram, this.pool, this.particles);
    this.pool.update(dt, this.W, this.H);
    this.particles.update(dt);
    this.updateCombat();
    this.scoring.update(dt);

    if (this.shakeTime > 0) this.shakeTime -= dt;
    this.levelTime += dt;

    // lose
    if (this.ram.dead) {
      this.onGameOver();
      return;
    }

    // win — all bosses dead
    if (this.bosses.length > 0 && this.bosses.every((b) => b.dead)) {
      if (this.currentLevel >= this.levelManager.maxLevel) this.onVictory();
      else this.onLevelComplete();
    }
  }

  /* ── combat / collisions ── */
  updateCombat() {
    const pool = this.pool;
    const ram = this.ram;

    pool.forEachActive((p) => {
      if (!p.active) return;

      if (p.fromPlayer) {
        let consumed = false;

        // vs bosses
        for (const b of this.bosses) {
          if (b.dead || b.dying) continue;
          if (b.hitTest(p.x, p.y, p.radius)) {
            const res = b.takeDamage(p.damage, p.astraIndex, p.x, p.y);
            if (res.damage > 0) {
              this.onDamageDealt(res.damage, res.weakness, p.x, p.y);
              this.particles.explosion(p.x, p.y, p.color, 6, 80);
            }
            if (p.aoe > 0) this.applyAoE(p, b);
            consumed = true;
            break;
          }
        }

        // vs minions
        if (!consumed) {
          for (const m of this.minions.list) {
            if (m.dead) continue;
            if (Math.hypot(p.x - m.x, p.y - m.y) < p.radius + m.radius) {
              m.hp -= p.damage;
              this.particles.explosion(p.x, p.y, p.color, 4, 70);
              if (m.hp <= 0) {
                m.dead = true;
                this.onMinionKilled(m);
              }
              if (p.aoe > 0) this.applyAoE(p, null);
              // Vayu pierces minions; shields/tentacles always block
              if (!p.pierce || m.behavior === "block" || m.behavior === "block_area") {
                consumed = true;
              }
              break;
            }
          }
        }

        if (consumed) {
          if (p.aoe > 0) this.particles.explosion(p.x, p.y, p.color, 16, 160);
          pool.release(p);
        }
      } else {
        // enemy projectile vs Ram
        if (Math.hypot(p.x - ram.x, p.y - ram.y) < p.radius + ram.radius) {
          if (p.freezeMs > 0) {
            ram.frozen = Math.max(ram.frozen, p.freezeMs);
            this.particles.explosion(ram.x, ram.y, p.color, 8, 60);
            pool.release(p);
          } else if (p.slowMs > 0) {
            ram.slow = Math.max(ram.slow, p.slowMs);
            pool.release(p);
          } else if (p.damage > 0) {
            this.damageRam(1);
            pool.release(p);
          }
        }
      }
    });
  }

  applyAoE(p, exclude) {
    for (const b of this.bosses) {
      if (b === exclude || b.dead || b.dying) continue;
      if (Math.hypot(p.x - b.x, p.y - b.y) < p.aoe) {
        const r = b.takeDamage(p.damage, p.astraIndex, p.x, p.y);
        if (r.damage > 0) this.onDamageDealt(r.damage, r.weakness, b.x, b.y);
      }
    }
    for (const m of this.minions.list) {
      if (m.dead) continue;
      if (Math.hypot(p.x - m.x, p.y - m.y) < p.aoe) {
        m.hp -= p.damage;
        if (m.hp <= 0) {
          m.dead = true;
          this.onMinionKilled(m);
        }
      }
    }
  }

  // nearest living target for mobile auto-aim
  _nearestTarget() {
    let best = null;
    let bd = Infinity;
    const rx = this.ram.x;
    const ry = this.ram.y;
    for (const b of this.bosses) {
      if (b.dead || b.dying) continue;
      // Ravan: aim at a live head (P1) or the navel (P2)
      if (b.heads && !b.navelPhase) {
        for (const h of b.heads) {
          if (!h.alive) continue;
          const hx = b.x + h.ox, hy = b.y + h.oy;
          const d = Math.hypot(rx - hx, ry - hy);
          if (d < bd) { bd = d; best = { x: hx, y: hy }; }
        }
        continue;
      }
      const d = Math.hypot(rx - b.x, ry - b.y);
      if (d < bd) { bd = d; best = { x: b.x, y: b.y }; }
    }
    for (const m of this.minions.list) {
      if (m.dead) continue;
      const d = Math.hypot(rx - m.x, ry - m.y);
      if (d < bd) { bd = d; best = { x: m.x, y: m.y }; }
    }
    return best;
  }

  /* ── scoring hooks → ScoringSystem ── */
  onDamageDealt(dmg, weak, x, y) {
    const prev = this.scoring.combo;
    this.scoring.onDamageDealt(dmg, weak, x, y);
    this.sound.enemyHit();
    const c = this.scoring.combo;
    for (const tier of [3, 5, 8, 12]) {
      if (prev < tier && c >= tier) this.sound.comboSound(tier);
    }
  }

  onMinionKilled(m) {
    this.scoring.onMinionKilled();
    this.sound.enemyHit();
    this.particles.explosion(m.x, m.y, m.color, 12, 140);
  }

  damageRam() {
    const hit = this.ram.takeDamage(this.particles);
    if (hit) {
      this.scoring.onLifeLost();
      this.shake(8, 0.3);
      if (this.ram.dying) this.sound.ramDeath();
      else this.sound.ramHit();
    }
    return hit;
  }

  /* ── level flow ── */
  onLevelComplete() {
    this.scoring.onLevelComplete(
      this.ram.lives,
      this.levelTime,
      this.bosses.length,
      this.parTime
    );
    this.particles.levelComplete(this.W / 2, this.H / 2);
    this.sound.levelComplete();
    this.completeTimer = 3;
    this.state = GameState.LEVEL_COMPLETE;
  }

  nextLevel() {
    this.levelManager.startLevel(this.currentLevel + 1);
  }

  onGameOver() {
    this.state = GameState.GAME_OVER;
    this.shake(12, 0.6);
    this.particles.lifeLoss(this.ram.x, this.ram.y);
    this.sound.gameOver();
    this._submitFinalScore(false);
  }

  onVictory() {
    // tally the final level's bonuses before submitting
    this.scoring.onLevelComplete(
      this.ram.lives,
      this.levelTime,
      this.bosses.length,
      this.parTime
    );
    this.state = GameState.VICTORY;
    this.flashWhite = 1;
    this.particles.levelComplete(this.W / 2, this.H / 2);
    this.sound.victory();
    this._submitFinalScore(true);
  }

  // Submit the final run to Firebase (once). Guests are skipped.
  async _submitFinalScore(completed) {
    if (this._submitted) return;
    this._submitted = true;

    const RF = window.RamFirebase;
    if (!RF) return;
    const user = RF.getCurrentUser();
    if (!user) {
      console.log("[scoring] guest run — score not submitted.");
      return;
    }

    let username = user.displayName || "Player";
    let photoURL = user.photoURL || "";
    try {
      const profile = await RF.getUserProfile(user.uid);
      if (profile && profile.isBanned) {
        console.warn("[scoring] banned player — score not submitted.");
        return;
      }
      if (profile && profile.username) username = profile.username;
      if (profile && profile.photoURL) photoURL = profile.photoURL;
    } catch (e) {
      /* fall back to displayName */
    }

    const meta = {
      levelReached: this.currentLevel,
      livesRemaining: this.ram.lives,
      completed,
      duration: Math.round((performance.now() - this.gameStartTime) / 1000),
      photoURL,
    };

    try {
      const res = await this.scoring.submitToFirebase(user.uid, username, meta);
      console.log(
        "[scoring] submitted score",
        Math.round(this.scoring.totalScore),
        "badges:",
        res.badges.join(", ") || "none"
      );
    } catch (e) {
      console.error("[scoring] submit failed:", e);
    }
  }

  render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.W, this.H);

    ctx.save();
    if (this.shakeTime > 0) {
      ctx.translate(
        (Math.random() - 0.5) * this.shakeMag,
        (Math.random() - 0.5) * this.shakeMag
      );
    }

    // LAYER ORDER: floor → minions → boss → projectiles → ram → particles
    ctx.drawImage(this.floor, 0, 0);
    this.minions.draw(ctx);
    for (const b of this.bosses) b.draw(ctx);
    this.pool.draw(ctx);
    this.ram.draw(ctx);
    this.particles.draw(ctx);

    // darkness (Simhika): dim everything, then re-glow Ram + bosses
    if (this.dimOverlay > 0) {
      ctx.fillStyle = `rgba(0,0,0,${this.dimOverlay})`;
      ctx.fillRect(0, 0, this.W, this.H);
      for (const b of this.bosses) b.draw(ctx);
      this.ram.draw(ctx);
    }

    ctx.restore(); // HUD/overlays unaffected by shake

    this.hud.draw(ctx, this);

    // state overlays
    if (this.state === GameState.INTRO) this.levelManager.drawIntro(ctx);
    if (this.state === GameState.LEVEL_COMPLETE) this.levelManager.drawComplete(ctx);

    if (this.flashWhite > 0) {
      ctx.fillStyle = `rgba(255,255,255,${this.flashWhite})`;
      ctx.fillRect(0, 0, this.W, this.H);
    }

    if (this.state === GameState.GAME_OVER) this._drawEndScreen(ctx, false);
    if (this.state === GameState.VICTORY) this._drawEndScreen(ctx, true);
  }

  _drawEndScreen(ctx, victory) {
    ctx.fillStyle = victory ? "rgba(20,12,2,0.7)" : "rgba(40,0,0,0.7)";
    ctx.fillRect(0, 0, this.W, this.H);
    ctx.textAlign = "center";
    ctx.fillStyle = "#f0c040";
    ctx.font = "900 48px Cinzel, serif";
    ctx.fillText(victory ? "VICTORY" : "GAME OVER", this.W / 2, this.H / 2 - 30);
    ctx.fillStyle = "rgba(200,169,110,0.9)";
    ctx.font = "600 18px Cinzel, serif";
    ctx.fillText(
      victory ? "Dharma prevails over Lanka" : "Reached Level " + this.currentLevel,
      this.W / 2,
      this.H / 2 + 6
    );
    ctx.font = "700 22px Cinzel, serif";
    ctx.fillStyle = "#fff";
    ctx.fillText("Score  " + Math.round(this.score).toLocaleString(), this.W / 2, this.H / 2 + 44);
    ctx.fillStyle = "rgba(200,169,110,0.6)";
    ctx.font = "italic 13px Cinzel, serif";
    ctx.fillText("Click or press Space to play again", this.W / 2, this.H / 2 + 80);
  }
}

window.GameState = GameState;
window.InputManager = InputManager;
window.GameEngine = GameEngine;

/* ════════════════════════════════════════════════
   BOOT — auth gate (from Phase 0) then start engine
   ════════════════════════════════════════════════ */
(function boot() {
  const loadingScreen = document.getElementById("loadingScreen");
  const loadingStatus = document.getElementById("loadingStatus");
  const gameContainer = document.getElementById("gameContainer");
  const canvas = document.getElementById("gameCanvas");

  function setStatus(m) {
    if (loadingStatus) loadingStatus.textContent = m;
  }

  function launch() {
    loadingScreen.style.display = "none";
    gameContainer.style.display = "flex";
    const engine = new GameEngine(canvas);
    window.gameEngine = engine; // expose for debugging
    engine.start();
    console.log("[Phase 1] Engine started. WASD to move, mouse to aim, click/space to fire, 1-5 to switch astras.");
  }

  function run() {
    if (!window.RamFirebase) {
      setStatus("Firebase failed to load.");
      console.error("RamFirebase not available — check load order.");
      return;
    }
    const { auth, getUserProfile } = window.RamFirebase;
    const guest = sessionStorage.getItem("ramGuest") === "1";
    let handled = false;

    auth.onAuthStateChanged(async (user) => {
      if (handled) return;
      handled = true;

      if (user) {
        let profile = null;
        try {
          profile = await getUserProfile(user.uid);
        } catch (err) {
          console.error("[boot] profile fetch error:", err);
        }
        // No profile or no username yet → finish onboarding.
        if (!profile || !profile.username) {
          window.location.href = "auth/username.html";
          return;
        }
        setStatus("Welcome, " + profile.username);
        window.RamPlayer = profile;
        launch();
      } else if (guest) {
        setStatus("Entering as guest…");
        window.RamGuest = true;
        launch();
      } else {
        // Not signed in and not a guest → go log in.
        window.location.href = "auth/login.html";
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", run);
  } else {
    run();
  }
})();
