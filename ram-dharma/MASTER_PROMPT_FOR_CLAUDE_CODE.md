# MASTER PROMPT — Ram: Dharma's Last Stand
# Paste this entire file into Claude Code to begin.
# Then say: "Build Phase 0" and proceed phase by phase.

---

# CONTEXT FOR CLAUDE CODE

You are building a production-grade browser game called **"Ram: Dharma's Last Stand"**.
This is a 2D top-down pixel-art action game based on the Ramayana.
Tech stack: Vanilla HTML5 Canvas + JavaScript + Firebase (Auth + Firestore + Hosting).
No frameworks. No bundlers. No backend server. Firebase only.

Read everything below carefully before touching any code.
After reading, confirm you understand the full scope.
Then wait for the instruction: "Build Phase X"

---

# ════════════════════════════════════════════════════════════
# DOCUMENT 1: PROBLEM STATEMENT
# ════════════════════════════════════════════════════════════

## What Are We Building

Ram: Dharma's Last Stand is a browser-based 2D top-down pixel-art action game.
The player controls Lord Ram through 10 progressively harder levels in ONE continuous
session — fighting legendary asuras from the Ramayana, ending with Ravan as final boss.

Ram has 5 lives TOTAL across all 10 levels. Lose all 5 = game over.
Every enemy fires their own special astras at Ram. Ram switches between 5 astras.
Score is calculated per level and summed. Submitted to Firebase on end.
Live global leaderboard: daily, weekly, monthly, yearly.
Player profiles with permanent badges. Admin dashboard for game management.

## The 10 Levels (Story-Accurate Enemy Order)

| Level | Enemy | Special Attack | Difficulty |
|---|---|---|---|
| 1 | Viradha | Ground slam shockwave ring | ★☆☆☆☆ |
| 2 | Maricha | Illusion clones + golden arrows | ★★☆☆☆ |
| 3 | Tadaka | Teleport burst, shapeshifts | ★★☆☆☆ |
| 4 | Aksha Kumar | Rapid triple arrows + dive bomb | ★★★☆☆ |
| 5 | Simhika | Shadow grab (freezes Ram 2s) | ★★★☆☆ |
| 6 | Subahu | Fire rain area denial | ★★★★☆ |
| 7 | Khara | Summons army + charges | ★★★★☆ |
| 8 | Dushana | Speed burst + spread shot | ★★★★☆ |
| 9 | Kumbhakarna + Indrajit | DUAL BOSS simultaneously | ★★★★★ |
| 10 | Ravan | 10 heads + navel (Brahmastra kill) | ★★★★★ |

## Ram's Astra System

| Key | Astra | Damage | MP | Cooldown | Special |
|---|---|---|---|---|---|
| 1 | Arrow | 10 | 0 | None | Infinite, fast |
| 2 | Agni | 25 | 15 | 3s | AoE explosion |
| 3 | Vayu | 18 | 12 | 2s | Fastest, pierces minions |
| 4 | Indra | 35 | 20 | 5s | Highest damage |
| 5 | Brahmastra | 80 | 50 | 12s | Massive AoE, kills Ravan's navel |

Each enemy has a weakness astra (2x damage + 2x score on weakness hit).

## Scoring Per Level
- Base: damage dealt × 10 points
- Kill bonus: +500
- Speed bonus: up to +1000 (beat par time)
- Combo multiplier: 1.0x → 2.0x (chain hits without taking damage)
- No-damage bonus: +1000 (complete level without getting hit)
- Lives bonus: +200 per life remaining
Total score = sum of all level scores. Submitted to Firebase at game end.

## User System
- Google Sign-In (one click)
- Username selection on first login
- Public profile page: stats, badges, score history
- Badges: first_kill, reach_level_5, lanka_bane, flawless_level, combo_master,
  undying, speedrunner, weekly_champion, monthly_legend, dharma_champion

## Leaderboard
- 4 tabs: Daily | Weekly | Monthly | Yearly
- Top 100 shown. Player's own rank always shown.
- Real-time via Firestore onSnapshot
- Monthly #1 gets permanent "Monthly Legend" gold badge

## Admin Dashboard
- Separate email/password login
- See all players, scores, live activity
- Award badges, ban players, select monthly winner
- Export CSV

## Technical Requirements
- 200 concurrent users on Firebase free tier
- 60fps game loop
- < 3 second load time
- Mobile playable (touch controls)
- Zero server — Firebase only

---

# ════════════════════════════════════════════════════════════
# DOCUMENT 2: IMPLEMENTATION PLAN (PHASE BY PHASE)
# ════════════════════════════════════════════════════════════

## Project Folder Structure

```
ram-dharma/
├── index.html
├── firebase.js
├── style.css
├── firestore.rules
├── firebase.json
├── game/
│   ├── engine.js
│   ├── ram.js
│   ├── projectiles.js
│   ├── particles.js
│   ├── hud.js
│   ├── scoring.js
│   ├── levels.js
│   ├── minions.js
│   └── enemies/
│       ├── base-enemy.js
│       ├── viradha.js
│       ├── maricha.js
│       ├── tadaka.js
│       ├── aksha-kumar.js
│       ├── simhika.js
│       ├── subahu.js
│       ├── khara.js
│       ├── dushana.js
│       ├── kumbhakarna.js
│       ├── indrajit.js
│       └── ravan.js
├── auth/
│   ├── login.html
│   └── username.html
├── profile/
│   └── index.html
├── leaderboard/
│   └── index.html
└── admin/
    ├── login.html
    ├── dashboard.html
    ├── players.html
    └── scores.html
```

---

## PHASE 0 — Project Setup & Firebase Foundation

### Goal
Running project shell. Firebase connected. Auth working. Canvas visible. No errors.

### Files to create
- index.html
- firebase.js
- style.css
- firestore.rules

### index.html — exact requirements
- HTML5 canvas id="gameCanvas" width=800 height=600
- Loading screen div id="loadingScreen" shown by default, gold spinning ring animation
- Game container div id="gameContainer" hidden by default
- Script load order (exact):
  1. https://www.gstatic.com/firebasejs/9.22.0/firebase-app-compat.js
  2. https://www.gstatic.com/firebasejs/9.22.0/firebase-auth-compat.js
  3. https://www.gstatic.com/firebasejs/9.22.0/firebase-firestore-compat.js
  4. firebase.js
  5. game/engine.js
- Import Google Font Cinzel for all UI text
- Full dark background (#0a0005) in body styles

### firebase.js — exact requirements
Firebase v9 compat initialization. Export these functions:
```
getCurrentUser()         — returns auth.currentUser
signInWithGoogle()       — Google popup auth
signOutUser()            — signs out, redirects /auth/login.html
getUserProfile(uid)      — gets /users/{uid} document
createUserProfile(uid, data) — creates /users/{uid}
submitScore(scoreData)   — adds to /scores collection
                           also updates /users/{uid} bestScore if higher
                           also updates /leaderboard/{daily|weekly|monthly|yearly} if in top 100
getLeaderboard(period, limit) — queries scores by period, ordered by score desc
awardBadge(uid, badgeId) — arrayUnion to /users/{uid}.badges
checkUsername(username)  — query if username exists (for uniqueness check)
```

Firestore collections to define (comment the schema):
```
/users/{uid}:
  uid, displayName, email, photoURL, username,
  createdAt, totalGames, bestScore, bestLevel,
  badges[], isAdmin, isBanned

/scores/{auto}:
  uid, username, score, levelReached, livesRemaining,
  completed, duration, levelScores[],
  timestamp, date(YYYY-MM-DD), week(YYYY-WW), month(YYYY-MM), year(YYYY)

/leaderboard/daily|weekly|monthly|yearly:
  period, updatedAt, entries[]

/admin/config:
  monthlyWinnerId, monthlyWinnerUsername, lastMonthlyAwardDate
```

### style.css — CSS variables required
```css
:root {
  --gold: #f0c040;
  --dark-gold: #c8860a;
  --blood-red: #8b0000;
  --vishnu-blue: #1a4a6b;
  --dark-bg: #0a0005;
  --text-light: rgba(200,169,110,0.8);
  --panel-bg: rgba(0,0,0,0.7);
  --border: rgba(240,192,64,0.2);
}
```
All screens: position fixed, inset 0, flex center, background var(--dark-bg)
Buttons: gold border, transparent bg, Cinzel font, letter-spacing 3px, hover gold glow
Canvas: display block, margin auto, image-rendering pixelated

### firestore.rules
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isSignedIn() { return request.auth != null; }
    function isOwner(uid) { return request.auth.uid == uid; }
    function isAdmin() {
      return isSignedIn() &&
        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.isAdmin == true;
    }
    function notBanned() {
      return !get(/databases/$(database)/documents/users/$(request.auth.uid)).data.get('isBanned', false);
    }
    match /users/{uid} {
      allow read: if isSignedIn();
      allow create: if isOwner(uid) && isSignedIn();
      allow update: if (isOwner(uid) && isSignedIn()) || isAdmin();
      allow delete: if isAdmin();
    }
    match /scores/{scoreId} {
      allow read: if true;
      allow create: if isSignedIn() && notBanned() && request.resource.data.uid == request.auth.uid;
      allow update, delete: if isAdmin();
    }
    match /leaderboard/{period} {
      allow read: if true;
      allow write: if isAdmin();
    }
    match /admin/{document} {
      allow read, write: if isAdmin();
    }
  }
}
```

### Phase 0 Verification
Before Phase 1, confirm ALL of these:
- Page loads with no console errors
- Canvas renders at 800x600
- Firebase connects (no 400/403 in Network tab)
- Google Sign-In popup works
- After sign-in: user document created in Firestore /users/ collection
- Loading screen displays, transitions work
- style.css variables applied correctly

---

## PHASE 1 — Core Game Engine

### Goal
Ram moves at 60fps. Aims at mouse. Fires all 5 astras. Collision works. HUD renders.

### Files to create
- game/engine.js
- game/ram.js
- game/projectiles.js
- game/particles.js
- game/hud.js

### engine.js
GameEngine class with:
- requestAnimationFrame loop with delta time (dt = min(elapsed, 50ms))
- Canvas scaled for HiDPI (devicePixelRatio)
- Layers drawn in order: floor → minions → boss → projectiles → ram → particles → HUD
- Floor: drawn once to offscreen canvas, composited each frame (performance)
- Floor design: dark stone Lankan battlefield tiles (16px grid, dark ochre palette)
  Center: faint mandala golden circle. Edge: decorative columns.
- State machine: LOADING → INTRO → PLAYING → LEVEL_COMPLETE → PLAYING / GAME_OVER / VICTORY
- InputManager class: tracks keyboard (WASD + arrows + 1-5 + space), mouse position, click, touch
- Arena boundary: clamp all entity positions to canvas edges
- Game session data: startTime, totalLives=5, currentLevel=1

### ram.js
Ram class (pixel art, canvas drawn):
- Vishnu blue skin (#1a4a6b)
- White dhoti with gold border
- Golden mukut crown (5 spire silhouette)
- Red+white tilak on forehead
- Bow visible on right side, rotates toward mouse angle
- Walking animation: 4 frames at 8fps when moving (leg alternation)
- Invuln flash: visible/invisible every 80ms for 1500ms after hit
- Death: spin 360° + shrink to 0 + gold particle burst
- Speed: 180px/s, diagonal normalized
- Must implement: update(dt, input), draw(ctx), fireAstra(idx, mouseX, mouseY), takeDamage()

### projectiles.js
ProjectilePool class (object pool, pre-allocate 50):
- acquire() / release(proj) — never new() during gameplay
- Projectile: x, y, vx, vy, damage, color, radius, aoe, fromPlayer, astraIndex
- Trail: last 8 positions stored, drawn as fading circles
- Enemy projectile types to implement as constants:
  GROUND_SLAM, CLONE_ARROW, TELEPORT_BURST, TRIPLE_SHOT, SHADOW_GRAB,
  FIRE_RAIN, CHARGE_WAVE, SPEED_BURST, INVISIBLE_BOLT, MULTI_HEAD_SHOT

### particles.js
ParticleSystem class, max 200 particles (oldest removed first):
- Presets: explosion(x,y,color,count,speed), trail(x,y,color),
  divineAura(x,y), levelComplete(cx,cy), lifeLoss(x,y)
- Each particle: x, y, vx, vy, color, size, life, maxLife, gravity

### hud.js
Draw on top of everything each frame:
- TOP LEFT: 5 heart icons (lives), MP bar
- TOP RIGHT: Level name + number, enemy HP bar (red, enemy name above)
- TOP CENTER: Score (ticks up animated), combo counter (appears at 3x+)
- BOTTOM CENTER: 5 astra slots (selected = gold border, cooldown = pie overlay, mp cost shown)
- BOTTOM LEFT: "WEAK TO: [ASTRA NAME] [EMOJI]"
- BOTTOM RIGHT: Level timer, speed bonus indicator (green = on pace)
- FLOATING DAMAGE NUMBERS: pop at hit position, float up 40px, fade out in 0.6s
  Gold if weakness hit (2x), white if normal

### Phase 1 Verification
- Ram renders, WASD moves at 60fps
- Bow rotates toward mouse in real time
- Click fires arrow toward mouse, arrow travels and disappears at canvas edge
- Keys 1-5 switch astras, bottom HUD highlights correct slot
- MP depletes per astra cost, regenerates at 4/s
- Cooldown shown as pie overlay draining correctly
- Particles emit on arrow fire
- DevTools Performance: frame time < 16ms consistently
- Memory: fire 1000 projectiles, check heap doesn't grow indefinitely

---

## PHASE 2 — All 10 Enemies + Level System

### Goal
All 10 bosses implemented with AI, attacks, phases. Level progression works end-to-end.

### Files to create
- game/enemies/base-enemy.js
- game/enemies/viradha.js (through ravan.js — all 12 files)
- game/minions.js
- game/levels.js

### base-enemy.js
BaseEnemy class:
```
Properties: x, y, hp, maxHp, phase(1), phaseThresholds([0.5]),
  weakness(astra index), weaknessMultiplier(2.0), moveSpeed,
  attackTimer, attackInterval, specialTimer, specialInterval

Methods:
  update(dt, ram, projectilePool, particleSystem)
  draw(ctx)
  takeDamage(amount, astraIndex) — returns actual damage dealt
  checkPhaseTransition() — calls onPhaseChange if threshold crossed
  onPhaseChange(newPhase) — override in subclass
  die() — trigger death animation, emit particles
  moveToward(targetX, targetY, dt)
  moveAround(targetX, targetY, dt, radius) — orbit at radius distance
  fireAt(targetX, targetY, projectileConfig)
  fireSpread(count, spreadAngle, projectileConfig)
```

### Each Enemy — implement exactly as specified:

VIRADHA (Level 1):
- Visual: Large humanoid, dark red, 80x100px, club weapon
- HP: 400, Speed: 60px/s, Weakness: Indra(4)
- Phase 1: Slow charge toward Ram → ground slam ring (radius 0→150 over 0.4s) → 3s cooldown
- Phase 2 (50% HP): Speed→90, double ring, adds Roar (stun Ram 0.8s)
- Minions: 4 rakshasas at start, respawn every 20s
- Special every 8s: full screen charge edge-to-edge (Ram must dodge perpendicularly)

MARICHA (Level 2):
- Visual: Deer form → demon form, 50x60px, golden shimmer
- HP: 600, Speed: 140px/s, Weakness: Vayu(3)
- Phase 1: Zigzag erratic, fires arrow every 2.5s, 3 clones (clones fire 0-damage arrows)
- Phase 2 (66%): 5 clones, 30% faster arrows, simultaneous teleport every 6s (real Maricha flashes gold)
- Phase 3 (33%): Demon form revealed, removes clones, 8-direction burst, speed→180, 1.5s interval
- Clone tell: real Maricha always flashes gold briefly on teleport

TADAKA (Level 3):
- Visual: Large demoness, purple, shifting edges effect (blur filter), 70x80px
- HP: 800, Speed: 120px/s, Weakness: Agni(2)
- Phase 1: Strafe side to side at distance, teleport every 4s, on teleport fires 6-way spread
- Phase 2 (50%): Teleport every 2.5s, 0.6s invisibility after teleport, adds shadow pull projectile
- Special every 10s: Full invisibility 3s, faint shimmer trail visible only — player aims at shimmer

AKSHA KUMAR (Level 4):
- Visual: Young armored warrior, orange-gold, aggressive, 45x65px
- HP: 900, Speed: 160px/s, Weakness: Arrow(1) — story accurate
- Phase 1: Constant rushing, triple arrow fan every 2s, 2 bodyguards
- Phase 2 (66%): Speed→200, quintuple arrows, dive bomb (1s shadow warning, then crash)
- Phase 3 (33%): Red rage aura, arrow every 0.5s, dive bomb every 5s, 4 bodyguards
- Special every 12s: War cry — all attack speeds +50% for 4s

SIMHIKA (Level 5):
- Visual: Sea creature, dark blue-black, tentacle arms, 100x80px
- HP: 1100, Speed: 80px/s, Weakness: Indra(4)
- Phase 1: Sinuous weaving, shadow grab projectile every 4s (hit = freeze Ram 1.5s, Ram can still fire)
- Phase 2 (50%): Shadow storm every 6s (6 grab projectiles), adds tentacle obstacle blocking part of arena
- Special every 8s: Full darkness — screen dims 80% for 2s, only Ram+Simhika glow

SUBAHU (Level 6):
- Visual: Fire-covered demon, orange-red skin, 65x75px, fire particles on body
- HP: 1300, Speed: 100px/s, Weakness: Vayu(3)
- Phase 1: Circles Ram, fire bolt every 2s, drops fire pools (persist 5s, damage on touch)
- Phase 2 (66%): Fire rain every 8s (10 bolts from top at random X), double fire pools
- Phase 3 (33%): Contact damage, fire rain→20 bolts, charges in lines leaving fire trail
- Special every 10s: Mega fire ring expanding to arena edge, Ram must time dodge

KHARA (Level 7):
- Visual: Armored demon general, dark armor, command staff, 70x80px
- HP: 1500, Speed: 110px/s, Weakness: Brahmastra(5)
- Phase 1: Tactical — keeps 200px distance, command shot every 1.8s, summons 4 soldiers every 15s
- Phase 2 (66%): Summons 6, formation strike (all fire simultaneously)
- Phase 3 (33%): Berserk rush, shot every 1s, 8 soldiers, adds 3 shield soldiers (block projectiles)
- Special every 12s: Full army charge + Khara fires 3 heavy arrows simultaneously

DUSHANA (Level 8):
- Visual: Sleeker than Khara, twin blades, motion blur effect, 55x70px
- HP: 1600, Speed: 220px/s, Weakness: Vayu(3)
- Phase 1: Constant erratic movement, speed burst (5 rapid arrows in 0.4s) every 2s, 0.6s pause after
- Phase 2 (66%): Afterimage damage at previous positions (1s persist), burst→8 arrows
- Phase 3 (33%): Near-constant unpredictable movement, 6-arrow spread burst, blade dash (telegraph 0.5s)
- Special every 8s: False freeze → instant teleport to Ram's position → point blank burst

KUMBHAKARNA (Level 9A — dual boss):
- Visual: Giant, 3x normal size, 150x180px, earth-shaking steps
- HP: 2000, Speed: 50px/s, Weakness: Agni(2)
- Screen shake on each step (intensity 3px, 0.2s duration)
- Phase 1: Massive 4-ring ground slam, boulder throw (large slow projectile), 6 minions
- Phase 2 (50% HP): Falls asleep 5s (invulnerable) — MECHANIC: during sleep, Indrajit goes berserk/exposed
  Wakes up enraged: speed→80, slams every 1.5s

INDRAJIT (Level 9B — simultaneous with Kumbhakarna):
- Visual: Sleek dark warrior, purple energy, bow, 50x70px
- HP: 1400, Speed: 170px/s, Weakness: Arrow(1)
- Phase 1: Hides behind Kumbhakarna, fires invisible bolts (shimmer trail only, 0.2s warning)
  Also fires Nagapasha (binding snake — 2.5s freeze on hit)
- Phase 2 (50% HP): Full invisibility 6s — only Arrow astra makes him visible (brighter shimmer)
- COORDINATION: Kumbhakarna asleep → Indrajit berserk + exposed (must deal damage now)
  Indrajit invisible → Kumbhakarna rages (faster slams)
- Both must be killed (any order), split health bars shown at top

RAVAN (Level 10 — FINAL BOSS):
- Visual: 120x160px body + 10 individual head sprites in arc above
- Total HP: 3500 (heads: 10 × 200HP, navel: 1500HP)
- Phase 1 (10 heads alive):
  All 10 heads fire simultaneously. Each has own weakness:
  Mada→Agni(2), Lobha→Vayu(3), Krodha→Agni(2), Moha→Arrow(1), Matsara→Vayu(3),
  Kama→Indra(4), Irshya→Indra(4), Dambha→Arrow(1), Ahamkara→Brahmastra(5), Ravan→Brahmastra(5)
  Each head fires every 4s (decreases as heads die: 10 heads=4s, 5 heads=2.5s, 2 heads=1.5s)
  Heads killed individually, each death = explosion + that head goes dark
  Body: sweeps side to side, occasional charge
- Phase 2 (all heads dead — navel exposed):
  Navel orb glows orange, visible on body center
  Triple shot every 1.5s toward Ram
  Navel only takes full damage from Brahmastra (2.5x) or Indra (1x) — others deflect
  At 30% navel HP: spawns 6 rakshasas
  Death: full screen white flash, gold particle storm, dramatic 2s animation

### minions.js
MinionManager class:
Types: RAKSHASA (100hp, arrow every 2s), FIRE_IMP (60hp, rush contact), 
SHADOW_IMP (80hp, slow on hit), SHIELD_SOLDIER (150hp, blocks front),
TENTACLE (200hp, stationary area block)
spawnWave(type, count), update(dt, ram, projectilePool), draw(ctx)

### levels.js
LevelManager class:
- levelConfigs array: all 10 levels with enemy class, par time, arena config
- Par times: [90, 120, 110, 130, 150, 140, 160, 150, 240, 300] seconds
- startLevel(n): fade in, show 3s intro overlay (enemy portrait + name + weakness + lore line)
- onLevelComplete(): show level score breakdown screen 3s, fade to next level
- onGameOver(): dramatic screen shake, red flash, fade to game over screen
- onVictory(): gold particle storm, victory fanfare, fade to victory screen
- Level intro overlay design: dark background, large enemy name in Cinzel font (gold),
  lore line in small italic, weakness shown, enemy HP bar filling from empty

### Phase 2 Verification
- All 10 enemies render and move with clearly distinct patterns
- Each enemy fires special attack on correct timer
- Weakness: correct astra = 2x damage (confirm with floating numbers)
- Level 9: both bosses active simultaneously, split health bars
- Ravan: 10 heads all fire, each killable individually
- Level progression: L1 complete → L2 starts → ... → L10 complete → victory
- Game over at 0 lives works from any level
- Minion waves spawn, respawn, attack independently

---

## PHASE 3 — Scoring System

### Goal
Full score calculation per level. Combo system. Floating numbers. Firebase submission.

### Files to create
- game/scoring.js

### scoring.js
ScoringSystem class:
```
State: currentLevelScore, combo, comboMultiplier, comboTimer(2500ms reset),
  levelStartTime, damageTakenThisLevel(boolean), weaknessHitsThisLevel,
  totalScore, levelScores[], speedBonusLevels(counter)

Events (call on game events):
  onDamageDealt(amount, isWeaknessHit, x, y) — award points + spawn float number
  onEnemyKilled() — +500
  onMinionKilled() — +50
  onLevelComplete(livesRemaining, elapsedSeconds) — calculate all bonuses
  onLifeLost() — reset combo to 0

Combo multipliers:
  1 hit = 1.0x, 3 hits = 1.1x, 5 hits = 1.3x, 8 hits = 1.5x, 12 hits = 2.0x
  Visual: combo counter appears at 3x, gold number scales with combo level
  Reset: 2.5s after last hit OR on taking damage

Level complete bonuses:
  Speed: parTime[level] - elapsedSeconds → if positive, scale to 0-1000pts
  No-damage: damageTakenThisLevel === false → +1000
  Lives: livesRemaining × 200

Floating damage numbers:
  Spawn at hit position, float up 40px over 0.6s, fade out
  Gold + larger + "💥" prefix if weakness hit
  White normal if not weakness hit

async submitToFirebase(uid, username):
  Score document with all fields including date/week/month/year
  Update /users/{uid}.bestScore if higher
  Update /users/{uid}.totalGames += 1
  Update /users/{uid}.bestLevel if higher
  Try to update leaderboard documents (top 100 check)
  Call checkAndAwardBadges() after submission
```

Badge auto-award on submission:
- first_kill: levelReached >= 1
- reach_level_5: levelReached >= 5
- lanka_bane: completed === true
- flawless_level: any level completed with damageTaken === false
- combo_master: maxCombo >= 15 ever reached
- undying: completed === true && livesRemaining === 5
- speedrunner: speedBonusLevels >= 5

### Phase 3 Verification
- Score ticks up in HUD visually on every hit (animated counter)
- Combo counter appears at 3x hits, scales visually
- Combo resets correctly (2.5s or on damage)
- Level complete screen shows: base score, kill bonus, speed bonus, no-damage bonus, lives bonus, total
- Firestore: score document appears with correct date/week/month/year fields
- bestScore updates on user document if higher
- Badges award automatically (check /users/{uid}.badges array in Firestore)

---

## PHASE 4 — Auth + User Profiles

### Goal
Google login → username → game. Public profile page with badges and history.

### Files to create
- auth/login.html
- auth/username.html
- profile/index.html

### auth/login.html
Beautiful login page matching game aesthetic:
- Game title "RAM: DHARMA'S LAST STAND" in Cinzel gold
- Subtitle lore line
- "Play as Guest" — loads game, score not saved, badge disabled
- "Sign in with Google" — Firebase Google popup
- On success: check if /users/{uid} exists
  → No doc: redirect auth/username.html
  → Has doc: redirect index.html

### auth/username.html  
- Username input: 3-20 chars, letters/numbers/underscore only (regex validate)
- Real-time debounced availability check (300ms debounce, Firestore query)
- Shows: "✓ Available" (green) or "✗ Taken" (red) or "..." (checking)
- Submit creates /users/{uid} document with all fields
- Redirect to index.html after creation

### profile/index.html
URL: /profile/?uid=USER_ID (readable by anyone)

Layout:
```
[Google Avatar 80px circle] [Display Name large]
                            [@username smaller, gold]
                            [Member since: Jan 2025]
                            [Global Rank: #42]

BADGES (flex row, 6 slots):
🏹 First Kill | ⚔️ Halfway | 🔥 Lanka's Bane | ⚡ Flawless | 👑 Weekly | 🌟 Monthly | 💎 Dharma
Earned badges: full color + glow. Not earned: grey + locked icon.
Monthly Legend badge: gold pulsing glow animation if held.
Dharma Champion: rainbow shimmer animation.

STATS (4 cards):
Total Games | Best Score | Best Level | Avg Score (last 10)

SCORE HISTORY (table, last 10 games):
Date | Score | Level Reached | Lives Left | Time | Completed (✓/✗)
```

### Phase 4 Verification
- New user: login → username page → Firestore doc created → game starts
- Returning user: login → straight to game
- Guest: skip login → game loads, score not submitted at end
- Profile URL with uid: loads correct user's data
- Badges: earned = colored, not earned = grey locked
- Monthly Legend badge has gold glow animation
- Score history table shows last 10 games with correct data
- Stats calculate correctly from score documents

---

## PHASE 5 — Leaderboard

### Goal
Live leaderboard, all 4 periods, real-time, player's rank always shown.

### Files to create
- leaderboard/index.html

### leaderboard/index.html
Tabs: Daily | Weekly | Monthly | Yearly

Player's own rank (shown above table always, even if outside top 100):
"You are ranked #847 this week with 142,800 points — 45,200 points behind #100"

Table (top 100):
- #1, #2, #3 rows: gold, silver, bronze background tint respectively
- Columns: Rank | Avatar (30px circle) | Username | Score | Level | Time | Date
- Real-time: Firestore onSnapshot listener updates table live
- New score notification: toast "⚡ arjun_warrior just scored 200,450!" (appears 3s, fades)

Queries:
```javascript
// Daily
db.collection('scores').where('date','==',todayStr).orderBy('score','desc').limit(100).onSnapshot(...)
// Weekly  
db.collection('scores').where('week','==',weekStr).orderBy('score','desc').limit(100).onSnapshot(...)
// Monthly
db.collection('scores').where('month','==',monthStr).orderBy('score','desc').limit(100).onSnapshot(...)
// Yearly
db.collection('scores').where('year','==',yearStr).orderBy('score','desc').limit(100).onSnapshot(...)
```

Cache: Store each tab's data for 30s, only refetch on tab switch or refresh.
Player rank: count docs with score > playerScore, rank = count + 1.

### Phase 5 Verification
- All 4 tabs show correct data
- Submit score → appears in correct tab within 2s
- Top 3 gold/silver/bronze styling visible
- Player rank shown even if outside top 100
- Empty state message when no scores for period
- onSnapshot listener: new score in Firestore → UI updates without refresh

---

## PHASE 6 — Admin Dashboard

### Goal
Full admin panel. Player management. Score oversight. Badge awards. Monthly winner.

### Files to create
- admin/login.html
- admin/dashboard.html
- admin/players.html
- admin/scores.html

### admin/login.html
Email + password login (Firebase Auth email/password provider).
On success: check /users/{uid}.isAdmin === true.
If not admin: alert "Unauthorized" + sign out + redirect to index.html.

### admin/dashboard.html
Auth guard: if not admin, redirect to index.html.

Stats cards (fetch on load):
- Total registered users (count /users collection)
- Games today (count /scores where date == today)
- Games this week
- Live estimate (scores submitted in last 10 min)

Top 5 today (mini table): Username | Score | Level | Time ago

Monthly winner section:
- Shows current month's #1 (query /scores by month, top 1)
- Button: "Award Monthly Legend Badge" → arrayUnion badge to that user's doc
- Manual override: text input + "Award to This Username" button

Live activity feed (real-time onSnapshot on /scores, latest 20):
"arjun_warrior scored 142,800 — reached level 7 — 3 mins ago"

Navigation links to players.html and scores.html.

### admin/players.html
Auth guard.

Table with pagination (50 per page):
Columns: # | Avatar | Username | Email | Join Date | Games | Best Score | Badges | Status | Actions

Actions per row:
- View Profile (opens /profile/?uid=...)
- Award Badge (select dropdown + confirm button)
- Ban / Unban (toggle, confirmation modal)
- Make Admin (confirmation modal with warning text)

Search: input filters by username or email in real time.
Filter buttons: All | Banned | Has Monthly Badge | Admins
Sort: Join Date ↑↓ | Best Score ↑↓ | Games ↑↓

Export CSV button: downloads all visible players as CSV.
CSV columns: Username, Email, Join Date, Total Games, Best Score, Best Level, Badges, Status

### admin/scores.html
Auth guard.

Table paginated 50/page:
Columns: # | Username | Score | Level | Lives | Done | Duration | Date | Actions

Actions: Delete (confirmation required), View Player

Filters:
- Date range (from/to date pickers)
- Min score (number input)
- Level reached (dropdown 1-10)
- Completed only (checkbox)

### Phase 6 Verification
- Non-admin user cannot access any /admin/ page (redirected)
- Dashboard stats load and display correctly
- Live feed updates when new score submitted
- Monthly badge award writes to correct user's badges array
- Player table loads all users with correct data
- Ban: banned user's score submission rejected (test by trying to submit score while banned)
- CSV export contains correct headers and data
- Score deletion works with confirmation

---

## PHASE 7 — Polish, Sound & Deploy

### Goal
Game feels alive. All sounds working. Transitions smooth. Mobile playable. Live on Firebase Hosting.

### Files to create / modify
- game/engine.js (add sound manager)
- index.html (add mobile controls)
- firebase.json (hosting config)

### Sound System (Web Audio API — zero files needed)
SoundManager class, all sounds procedurally generated:
```
arrowFire()         — 200Hz → 800Hz sweep, 0.1s duration
agniExplosion()     — 80Hz noise burst, 0.4s with harmonic overtones
vayuWhoosh()        — 400Hz → 100Hz sweep, airy filter
indraLightning()    — Sharp 2kHz crack + 60Hz rumble 0.3s
brahmastraCharge()  — 300Hz → 1200Hz rise 0.8s + 60Hz boom
enemyHit()          — 200Hz thud, 0.15s
enemyDeath()        — 150Hz gong decay 1s + noise burst
ramHit()            — 400Hz impact + 200Hz gasp 0.2s
ramDeath()          — 200Hz → 50Hz descending 1s
levelComplete()     — C-E-G-C arpeggio, 0.8s total
victory()           — Full C major fanfare, 2s
gameOver()          — F-Eb-Db-C descending minor, 1.5s
comboSound(level)   — Pitch = 300 + level*100 Hz, 0.1s ping
```
Volume controls: masterVolume slider (0-1), sfxVolume, mute toggle.
All sounds respect mute state. Store preference in localStorage.

### Level Intro Screen (3s before each level)
Canvas overlay drawn on top of game (game paused underneath):
- Black semi-transparent background
- Enemy name in Cinzel 48px gold, centered
- Level number "LEVEL 3" above in small caps
- Lore line in italic below: one sentence about the enemy
- Weakness display: "WEAKNESS: AGNI 🔥" in red-gold
- Enemy HP bar (empty, visual preview)
- Enemy art: large canvas-drawn portrait (reuse enemy draw method, scale up 2x)
- Fade in 0.5s, hold 2s, fade out 0.5s, then gameplay begins

Lore lines per enemy:
1. Viradha: "The accursed gandharva who prowled the Dandaka forest"
2. Maricha: "The deceiver who wore a thousand faces"
3. Tadaka: "The demoness who defied even the gods"
4. Aksha Kumar: "Ravan's own son, born for battle"
5. Simhika: "The shadow-eater who dwelt in the deep ocean"
6. Subahu: "Keeper of the cursed fire that consumed holy yajnas"
7. Khara: "Commander of Ravan's southern rakshasa army"
8. Dushana: "The swiftest blade in all of Lanka"
9. Kumbhakarna + Indrajit: "The giant who shook the earth, and the son who conquered Indra"
10. Ravan: "The Lord of Lanka. Ten heads, twenty arms, and the pride of three worlds"

### Mobile Controls
Show when touch device detected (navigator.maxTouchPoints > 0):
- Left 40% of screen: virtual joystick (fixed center when thumb touches, radius 60px)
  Joystick position → normalized direction → ram movement
- Right side: large FIRE button (80px circle, bottom right)
- Astra selector: 5 small buttons (40px each) stacked above fire button
- HUD auto-scales: bars thinner, smaller text, positions adjusted for mobile
- Show/hide desktop vs mobile HUD based on touch detection

### Performance Final Check
Before deploy, verify in Chrome DevTools:
- Performance tab: no frame drops below 60fps during 10-enemy battle
- Memory tab: heap stays under 150MB after 10 minutes of play
- Network tab: initial load under 3s on throttled Fast 3G
- No layout thrashing (no DOM reads inside game loop)
- Particle count never exceeds 200 (log a warning if it tries)

### firebase.json
```json
{
  "hosting": {
    "public": ".",
    "ignore": ["firebase.json", ".firebaserc", "firestore.rules", "**/.git/**", "**/node_modules/**"],
    "headers": [
      {
        "source": "**/*.@(js|css|html)",
        "headers": [{"key": "Cache-Control", "value": "max-age=3600"}]
      }
    ]
  },
  "firestore": {
    "rules": "firestore.rules"
  }
}
```

### Deploy Steps (run in terminal inside ram-dharma/ directory)
```bash
npm install -g firebase-tools
firebase login
firebase init
# Select: Hosting + Firestore
# Use existing project: ram-dharma (your project ID)
# Public directory: . (dot)
# Single page app: No
# GitHub deploys: No
firebase deploy
```
After deploy: add live URL to Firebase Auth authorized domains.

### Phase 7 Verification (Final Checklist)
- Sound plays on: arrow fire, enemy hit, enemy death, level complete, game over, victory, combo
- Mute button works, preference saved in localStorage
- Level intro overlays display correctly for all 10 levels
- Mobile: joystick controls move Ram smoothly, fire button works
- Mobile: all 5 astra buttons tappable
- 60fps maintained on mid-range Android device
- Firebase Hosting URL live (yourproject.web.app)
- Google Sign-In works on live URL (authorized domain set)
- Score submits on live URL → appears in Firestore console
- Leaderboard page on live URL shows submitted score within 2s
- Admin dashboard accessible, stats load correctly
- Full run-through test: Level 1 → 10 → victory screen → leaderboard updated

---

## COMPOSITE INDEXES (Create in Firebase Console → Firestore → Indexes)
```
Collection: scores
1. date ASC + score DESC (for daily leaderboard)
2. week ASC + score DESC (for weekly leaderboard)
3. month ASC + score DESC (for monthly leaderboard)
4. year ASC + score DESC (for yearly leaderboard)
5. uid ASC + timestamp DESC (for profile score history)
```

---

# ════════════════════════════════════════════════════════════
# DOCUMENT 3: DOCUMENTATION & USAGE GUIDE
# ════════════════════════════════════════════════════════════

## Game Constants (tune these to adjust difficulty)
```javascript
const GAME_CONFIG = {
  WIDTH: 800, HEIGHT: 600,
  RAM_SPEED: 180,           // px/s — increase if too hard
  RAM_LIVES: 5,             // total lives across all levels
  RAM_MP_MAX: 100,
  RAM_MP_REGEN: 4,          // per second
  RAM_INVULN_TIME: 1500,    // ms of invulnerability after hit
  DAMAGE_TO_POINTS: 10,     // 1 HP damage = N points
  KILL_BONUS: 500,
  SPEED_BONUS_MAX: 1000,
  NO_DAMAGE_BONUS: 1000,
  LIFE_BONUS: 200,
  COMBO_RESET_TIME: 2500,   // ms without hit resets combo
  WEAKNESS_MULTIPLIER: 2.0,
  MAX_PARTICLES: 200,
  PROJECTILE_POOL_SIZE: 50,
  PAR_TIMES: [90,120,110,130,150,140,160,150,240,300], // seconds per level
}
```

## Firebase Setup Instructions (for developer)
1. console.firebase.google.com → Add project → name "ram-dharma"
2. Add web app → copy firebaseConfig → paste into firebase.js
3. Authentication → Sign-in methods → Enable Google
4. Authentication → Sign-in methods → Enable Email/Password (for admin)
5. Firestore → Create database → Start in test mode
6. Firestore → Indexes → Create all 5 composite indexes listed above
7. After Phase 7: Firestore → Rules → deploy production rules
8. Authentication → Settings → Authorized domains → add your .web.app domain

## Creating Admin Account
1. Sign into game with Google (creates your user document)
2. Firebase Console → Firestore → users → your document
3. Add field: isAdmin = true (boolean)
4. Firebase Console → Authentication → Add user (email + password for admin login)
5. This email/password is what you use at /admin/login.html

## Troubleshooting
- auth/unauthorized-domain: Add domain to Firebase Auth authorized domains
- Missing index: Create the 5 composite indexes in Firestore console
- Permission denied: Check firestore.rules deployed, check isAdmin field is boolean true
- 60fps drops: Check particle count < 200, check no DOM reads in game loop
- Score not in leaderboard: Check date/week/month/year fields on score document

## Monthly Winner Process
1. Start of each month: go to /admin/dashboard.html
2. Previous month's #1 player shown automatically
3. Click "Award Monthly Legend Badge"
4. Badge appears on their profile permanently with gold glow

## Scaling
- Free tier handles ~500 players/day comfortably
- Above that: upgrade Firebase to Blaze (pay-as-you-go), no code changes needed
- At 10K+ daily users: consider caching leaderboard with Cloud Functions

---

# END OF MASTER PROMPT
# Now say: "I have read and understood all documents. Ready to build."
# Then I will say: "Build Phase 0"
