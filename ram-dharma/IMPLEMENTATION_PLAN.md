# Implementation Plan — Ram: Dharma's Last Stand
> Phase-by-phase build guide for Claude Code
> Every phase is self-contained and buildable independently.

---

## HOW TO USE THIS DOCUMENT

Tell Claude Code exactly this for each phase:
```
"Hey, build Phase [N] from ImplementationPlan.md"
```
Claude Code will read this file and build exactly what is specified.
Each phase produces working, testable output before moving to the next.

---

## Project Folder Structure (Final)

```
ram-dharma/
├── index.html                  # Main entry — game loads here
├── firebase.js                 # Firebase config + init
├── style.css                   # Global styles
├── /game/
│   ├── engine.js               # Game loop, canvas, renderer
│   ├── ram.js                  # Ram character, movement, astras
│   ├── enemies/
│   │   ├── base-enemy.js       # Base enemy class
│   │   ├── viradha.js          # Level 1
│   │   ├── maricha.js          # Level 2
│   │   ├── tadaka.js           # Level 3
│   │   ├── aksha-kumar.js      # Level 4
│   │   ├── simhika.js          # Level 5
│   │   ├── subahu.js           # Level 6
│   │   ├── khara.js            # Level 7
│   │   ├── dushana.js          # Level 8
│   │   ├── kumbhakarna.js      # Level 9 (dual boss part 1)
│   │   ├── indrajit.js         # Level 9 (dual boss part 2)
│   │   └── ravan.js            # Level 10 (final)
│   ├── projectiles.js          # All projectile types
│   ├── particles.js            # Particle system
│   ├── minions.js              # Minion wave system
│   ├── hud.js                  # HUD renderer
│   ├── scoring.js              # Score calculation engine
│   └── levels.js               # Level manager + progression
├── /screens/
│   ├── intro.html              # Game intro / mission briefing
│   ├── game-over.html          # Death screen
│   ├── level-complete.html     # Level transition
│   └── victory.html            # Final win screen
├── /auth/
│   ├── login.html              # Google sign-in page
│   └── username.html           # First-time username selection
├── /profile/
│   └── index.html              # Player profile page
├── /leaderboard/
│   └── index.html              # Leaderboard page (all tabs)
├── /admin/
│   ├── login.html              # Admin login
│   ├── dashboard.html          # Admin main dashboard
│   ├── players.html            # Player management
│   └── scores.html             # Score management
├── /assets/
│   ├── /sprites/               # Canvas-drawn sprite sheets (JS generated)
│   ├── /sounds/                # Web Audio API sound definitions
│   └── /fonts/                 # Any custom fonts
└── firestore.rules             # Firebase security rules
```

---

## PHASE 0 — Project Setup & Firebase Foundation
> Goal: Running shell with Firebase connected, auth working, nothing breaks.
> Time estimate: 45 minutes

### Files to create in Phase 0:
```
ram-dharma/
├── index.html
├── firebase.js
├── style.css
└── firestore.rules
```

### 0.1 — index.html
Create the main HTML shell. Must include:
- HTML5 canvas element with id="gameCanvas", width=800, height=600
- Link to style.css
- Script tags loading in this exact order:
  1. Firebase App (compat v9): `https://www.gstatic.com/firebasejs/9.22.0/firebase-app-compat.js`
  2. Firebase Auth: `https://www.gstatic.com/firebasejs/9.22.0/firebase-auth-compat.js`
  3. Firebase Firestore: `https://www.gstatic.com/firebasejs/9.22.0/firebase-firestore-compat.js`
  4. `firebase.js` (our config)
  5. `game/engine.js`
- A loading screen div (id="loadingScreen") shown by default
- A game container div (id="gameContainer") hidden by default
- Meta tags: charset UTF-8, viewport mobile-friendly

### 0.2 — firebase.js
Create Firebase initialization file. Must:
- Export `firebaseConfig` object with these placeholder keys (user fills in):
  ```javascript
  const firebaseConfig = {
    apiKey: "YOUR_API_KEY",
    authDomain: "YOUR_AUTH_DOMAIN",
    projectId: "YOUR_PROJECT_ID",
    storageBucket: "YOUR_STORAGE_BUCKET",
    messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
    appId: "YOUR_APP_ID"
  };
  ```
- Initialize Firebase app
- Export `auth` = firebase.auth()
- Export `db` = firebase.firestore()
- Export helper functions:
  - `getCurrentUser()` — returns current auth user or null
  - `signInWithGoogle()` — triggers Google popup
  - `signOut()` — signs out and redirects to login
  - `getUserProfile(uid)` — fetches user doc from Firestore
  - `createUserProfile(uid, data)` — creates new user doc
  - `submitScore(scoreData)` — writes score to scores collection
  - `getLeaderboard(period, limit)` — queries leaderboard by period
  - `awardBadge(uid, badgeId)` — adds badge to user doc

### 0.3 — Firestore Collections Schema
Create these exact collections (document them in firebase.js comments):

```
Collection: users
Document ID: {uid}
Fields:
  - uid: string
  - displayName: string
  - email: string
  - photoURL: string
  - username: string (chosen by user)
  - createdAt: timestamp
  - totalGames: number (default 0)
  - bestScore: number (default 0)
  - bestLevel: number (default 0)
  - badges: array of strings (badge IDs)
  - isAdmin: boolean (default false)
  - isBanned: boolean (default false)

Collection: scores
Document ID: auto-generated
Fields:
  - uid: string
  - username: string
  - score: number
  - levelReached: number (1-10)
  - livesRemaining: number (0-5)
  - completed: boolean (finished all 10 levels)
  - duration: number (seconds)
  - levelScores: array of 10 numbers (score per level)
  - timestamp: timestamp
  - date: string (YYYY-MM-DD for daily queries)
  - week: string (YYYY-WW for weekly queries)
  - month: string (YYYY-MM for monthly queries)
  - year: string (YYYY for yearly queries)

Collection: leaderboard
Document ID: daily | weekly | monthly | yearly
Fields:
  - entries: array of {uid, username, score, timestamp, photoURL}
  - updatedAt: timestamp
  - period: string

Collection: admin
Document ID: config
Fields:
  - monthlyWinnerId: string
  - monthlyWinnerName: string
  - lastResetDate: timestamp
```

### 0.4 — firestore.rules
Write security rules:
- Users can read their own document, update only displayName/username
- Users can read all other user documents (for leaderboard display)
- Users can create score documents (their own uid only)
- Users can read leaderboard documents
- Admin (isAdmin: true) can read/write everything
- Nobody can delete scores

### 0.5 — style.css
Global styles:
- body: background #0a0005, overflow hidden, font Georgia
- Canvas: display block, margin auto
- All screens: position fixed, full viewport, flex center
- Color variables:
  - --gold: #f0c040
  - --dark-gold: #c8860a
  - --blood-red: #8b0000
  - --vishnu-blue: #1a4a6b
  - --dark-bg: #0a0005
  - --text-light: rgba(200,169,110,0.8)
- Button styles: gold border, transparent bg, Cinzel font, hover glow
- Loading spinner: gold rotating ring animation

### 0.6 — Verification Checklist for Phase 0
Before moving to Phase 1, confirm:
- [ ] Page loads without console errors
- [ ] Firebase connects (check Network tab — no 400/403 errors)
- [ ] Canvas renders at 800x600
- [ ] Google Sign-In button appears and triggers popup
- [ ] After sign-in, user document created in Firestore
- [ ] Loading screen → game container transition works

---

## PHASE 1 — Core Game Engine
> Goal: Ram moves, aims, fires basic arrows. Canvas renders at 60fps. Collision works.
> Time estimate: 2 hours

### Files to create in Phase 1:
```
game/
├── engine.js
├── ram.js
├── projectiles.js
├── particles.js
└── hud.js
```

### 1.1 — engine.js (Game Loop)
The heart of everything. Must implement:

**GameEngine class:**
```javascript
class GameEngine {
  constructor(canvas)
  init()           // set up canvas context, start loop
  start()          // begin game session
  pause()          // pause (for menu overlays)
  resume()
  stop()           // end session, submit score
  update(dt)       // called every frame — update all entities
  render()         // called every frame — draw everything
  gameLoop(timestamp) // requestAnimationFrame loop
}
```

**Performance requirements:**
- Use `requestAnimationFrame` with delta time (dt) capped at 50ms to prevent spiral of death
- Target 60fps — all updates must complete in under 16ms
- Object pooling for projectiles (pre-allocate 50 projectile objects, reuse them)
- Spatial partitioning: divide arena into 4x4 grid cells for collision checks (only check objects in same/adjacent cells)

**Canvas setup:**
- Canvas: 800x600 pixels
- Scale for HiDPI: `canvas.width = 800 * devicePixelRatio`, draw scaled
- Background: layered — static floor drawn once to offscreen canvas, composited each frame
- Layers (draw order): floor → arena decorations → minions → boss → projectiles → Ram → particles → HUD

**Arena design:**
- Play area: full 800x600 canvas
- Floor: dark stone Lankan battlefield tiles (draw procedurally using canvas API)
- Arena boundary: invisible wall at edges — entities cannot leave canvas
- Center marker: mandala-style golden circle, subtle

**Input handling:**
```javascript
class InputManager {
  keys: {}          // keyboard state
  mouse: {x, y}    // mouse position (canvas-relative)
  
  // Keyboard events
  onKeyDown(e)
  onKeyUp(e)
  
  // Mouse events  
  onMouseMove(e)    // track for aiming
  onMouseClick(e)   // fire astra
  
  // Touch events (mobile)
  onTouchStart(e)
  onTouchMove(e)
  onTouchEnd(e)
}
```

**Game state machine:**
```
LOADING → INTRO → PLAYING → LEVEL_COMPLETE → PLAYING (next level)
                                           → GAME_OVER
                                           → VICTORY
```

### 1.2 — ram.js (Player Character)
Ram is the player. Must implement:

**Ram class:**
```javascript
class Ram {
  // Position
  x, y          // center position
  width = 40
  height = 56
  speed = 180   // pixels per second
  
  // State
  lives = 5
  mp = 100
  maxMp = 100
  mpRegen = 4   // per second
  selectedAstra = 0
  invulnerable = false
  invulnTimer = 0    // 1.5 seconds after being hit
  
  // Astra definitions (array of 5)
  astras = [
    { name:'Arrow',     damage:10,  mpCost:0,  cooldown:0,    speed:400, color:'#f0c040', aoe:0    },
    { name:'Agni',      damage:25,  mpCost:15, cooldown:3000, speed:320, color:'#ff4400', aoe:60   },
    { name:'Vayu',      damage:18,  mpCost:12, cooldown:2000, speed:550, color:'#88ddff', aoe:0    },
    { name:'Indra',     damage:35,  mpCost:20, cooldown:5000, speed:480, color:'#ffff44', aoe:0    },
    { name:'Brahmastra',damage:80,  mpCost:50, cooldown:12000,speed:280, color:'#ffffff', aoe:120  },
  ]
  
  update(dt, input)
  draw(ctx)
  fireAstra(astraIndex, targetX, targetY)
  takeDamage()        // -1 life, trigger invuln
  heal()              // not used in base game but kept for powerups
  getAimAngle(mx, my) // angle from Ram to mouse
}
```

**Ram visual (canvas drawn — pixel art style):**
- Vishnu blue skin (#1a4a6b)
- White dhoti with gold border
- Golden mukut crown
- Sacred tilak on forehead (white + red)
- Bow visible, rotates toward mouse position
- Walking animation: 4 frames, cycle at 8fps when moving
- Invuln flash: alternates visible/invisible every 80ms
- Death animation: spin + shrink + particle burst

**Movement:**
- WASD or Arrow keys
- Diagonal movement normalized (no speed boost)
- Cannot leave canvas boundaries
- Ram always faces mouse cursor (bow rotates)

### 1.3 — projectiles.js
Object pool system — critical for performance.

```javascript
class ProjectilePool {
  pool = []         // pre-allocated projectile objects
  active = []       // currently active
  
  acquire()         // get inactive projectile from pool
  release(proj)     // return to pool when done
}

class Projectile {
  x, y
  vx, vy
  speed
  damage
  color
  radius
  aoe             // area of effect radius (0 = none)
  fromPlayer      // boolean — whose projectile
  astraIndex      // which astra (for weakness checking)
  trail = []      // last 8 positions for trail effect
  active = false
  
  update(dt)
  draw(ctx)
  reset(x, y, vx, vy, config)  // reinitialize from pool
  
  // Special projectile types:
  // - Standard: straight line
  // - Homing: curves toward target (some enemies)
  // - Spread: fires in arc (Dushana)
  // - Bouncing: reflects off walls (Indrajit)
  // - AoE ring: expands then fades (Brahmastra)
}
```

**Enemy projectile types (implement all):**
```
GROUND_SLAM     — expands ring from enemy position
CLONE_ARROW     — straight, spawned from Maricha clones
TELEPORT_BURST  — 8-directional burst on teleport
TRIPLE_SHOT     — 3 arrows in fan spread
SHADOW_GRAB     — slow-moving, on hit freezes Ram 2s
FIRE_RAIN       — falls from top of screen, random X positions
CHARGE_WAVE     — horizontal shockwave when enemy charges
SPEED_BURST     — rapid 5 shots in quick succession
INVISIBLE_BOLT  — Indrajit — no visible sprite, only hit flash
MULTI_HEAD_SHOT — 10 simultaneous shots (Ravan, one per head)
```

### 1.4 — particles.js
Particle system for all visual effects.

```javascript
class ParticleSystem {
  particles = []  // active particles
  
  emit(config)    // spawn particles
  update(dt)
  draw(ctx)
  
  // Preset emitters:
  explosion(x, y, color, count, speed)
  trail(x, y, color)
  bloodSplat(x, y)     // when enemy takes damage
  divineAura(x, y)     // Ram's idle glow
  levelComplete(cx, cy) // fireworks on level end
  lifeGain(x, y)
  lifeLoss(x, y)        // dramatic red burst
}
```

### 1.5 — hud.js
HUD drawn on canvas on top of everything.

**HUD elements:**
```
TOP LEFT:
  - Ram's lives: 5 heart icons (filled gold / empty grey)
  - MP bar: blue bar with label
  
TOP RIGHT:  
  - Level number: "LEVEL 3 — TADAKA"
  - Enemy HP bar: red bar, enemy name above it
  - Enemy phase indicator (if multi-phase)

TOP CENTER:
  - Current score (animated — ticks up when points awarded)
  - Combo counter (appears when combo > 1, scales up with combo)

BOTTOM CENTER:
  - Astra selector: 5 slots, selected slot highlighted gold
  - Each slot shows: icon, name, cooldown overlay, MP cost
  - Cooldown shown as pie/arc overlay draining

BOTTOM LEFT:
  - Enemy weakness hint: "WEAK TO: AGNI 🔥"
  
BOTTOM RIGHT:
  - Current level time (counts up)
  - Speed bonus indicator (green if on track for bonus)

CENTER (conditional):
  - Floating damage numbers (pop up on hit, float up, fade)
  - COMBO text (appears at 3x+, grows with combo)
  - Level name announcement (appears at level start, fades)
```

### 1.6 — Verification Checklist for Phase 1
- [ ] Ram renders on canvas as pixel art character
- [ ] WASD movement at 60fps, no jitter
- [ ] Mouse aim — bow rotates smoothly
- [ ] Click fires arrow toward mouse
- [ ] Keys 1-5 switch astras, HUD updates
- [ ] Astra cooldowns work correctly
- [ ] MP depletes and regenerates
- [ ] Canvas stays at 60fps (check with Chrome DevTools)
- [ ] Object pool: no memory leak after 1000 projectiles fired
- [ ] HUD renders correctly over game

---

## PHASE 2 — All 10 Enemies + Level System
> Goal: All 10 bosses fully implemented with AI, attacks, health phases. Level progression works.
> Time estimate: 4-5 hours

### Files to create in Phase 2:
```
game/enemies/
├── base-enemy.js
├── viradha.js
├── maricha.js
├── tadaka.js
├── aksha-kumar.js
├── simhika.js
├── subahu.js
├── khara.js
├── dushana.js
├── kumbhakarna.js
├── indrajit.js
└── ravan.js
game/
├── minions.js
└── levels.js
```

### 2.1 — base-enemy.js
Base class all enemies extend:

```javascript
class BaseEnemy {
  x, y
  hp, maxHp
  phase = 1           // health phases (1, 2, 3)
  phaseThresholds     // [0.66, 0.33] = phase 2 at 66%, phase 3 at 33%
  weakness            // astra index (0-4)
  weaknessMultiplier = 2.0
  moveSpeed
  attackTimer = 0
  attackInterval      // ms between attacks (decreases per phase)
  
  // Special attack timer
  specialTimer = 0
  specialInterval     // ms between special attacks
  
  deathAnimation = false
  deathTimer = 0
  
  update(dt, ram, projectilePool, particleSystem)
  draw(ctx)
  takeDamage(amount, astraIndex)
  checkPhaseTransition()
  onPhaseChange(newPhase)  // override in subclass
  die()
  
  // AI helpers:
  moveToward(targetX, targetY, dt)
  moveAround(targetX, targetY, dt, radius)  // orbit
  fireAt(targetX, targetY, config)
  fireSpread(targetX, targetY, count, spreadAngle, config)
}
```

### 2.2 — Each Enemy Specification

#### VIRADHA (Level 1) — The Giant Rakshasa
```
Visual: Giant humanoid, dark red skin, massive club
Size: 80x100px
HP: 400 | Speed: 60px/s
Weakness: Indra Astra (4)
Phases: 2 (50% HP trigger)

Phase 1:
  - Movement: Slow charge toward Ram, pause, repeat
  - Attack: Ground slam — at 60% charge speed, on reaching Ram's position,
    emit expanding ring shockwave (radius 0→150px over 0.4s)
  - Attack interval: 3 seconds
  - Minions: 4 small rakshasas spawned at level start, respawn every 20s

Phase 2 (below 50% HP):
  - Speed increases to 90px/s
  - Ground slam fires 2 rings (inner + outer)
  - New attack: Roar (stuns Ram 0.8s, no movement)
  - Attack interval: 2 seconds

Special attack (every 8s): Full screen charge — moves from one edge to other
Ram must dodge by moving perpendicular
```

#### MARICHA (Level 2) — The Deceiver
```
Visual: Golden deer form → demon form mid-battle
Size: 50x60px
HP: 600 | Speed: 140px/s
Weakness: Vayu Astra (3)
Phases: 3 (66% and 33% triggers)

Phase 1 (deer form):
  - Movement: Erratic zigzag, hard to track
  - Attack: Golden arrow — fires every 2.5s toward Ram
  - Minions: 3 illusion clones (same visual, 1 hit kill, fire arrows too)
  - Clone arrows deal 0 damage (illusion) — only real Maricha hurts Ram

Phase 2 (66% HP — partial reveal):
  - Spawns 2 more clones (total 5)
  - Arrows speed up 30%
  - Every 6s: All clones teleport to new random positions simultaneously
  - Real Maricha briefly flashes gold on teleport (tell for player)

Phase 3 (33% HP — true demon form):
  - All clones removed
  - Revealed as demon — visual changes
  - New attack: Illusion burst — 8 arrows in all directions
  - Speed increases to 180px/s
  - Attack interval: 1.5s
```

#### TADAKA (Level 3) — The Shapeshifter
```
Visual: Large demoness, dark purple, shifting form edges
Size: 70x80px
HP: 800 | Speed: 120px/s
Weakness: Agni Astra (2)
Phases: 2

Phase 1:
  - Movement: Strafe side to side, staying at distance
  - Attack: Teleport to random position every 4s, then fire burst
  - Teleport attack: On appearing, fires 6 arrows in spread toward Ram
  - Minions: 2 shadow imps that chase Ram

Phase 2 (50% HP):
  - Teleport every 2.5s
  - On teleport: brief invisibility (0.6s) — player must predict position
  - New attack: Shadow pull — projectile that if it hits, pulls Ram toward Tadaka
  - Speed between teleports increases

Special (every 10s): Goes fully invisible for 3s, moves toward Ram
Visual tell: Faint shimmer where she is — player must aim at shimmer
```

#### AKSHA KUMAR (Level 4) — Ravan's Young Son
```
Visual: Young warrior, orange/gold armor, aggressive pose
Size: 45x65px
HP: 900 | Speed: 160px/s (fastest so far)
Weakness: Arrow (1) — irony: killed by the simplest weapon, story-accurate
Phases: 3

Phase 1:
  - Movement: Aggressive — constantly rushing toward Ram
  - Attack: Triple arrow fan — 3 arrows in spread, every 2s
  - Minions: 2 bodyguard warriors

Phase 2 (66% HP):
  - Speed: 200px/s
  - Attack becomes quintuple (5 arrows)
  - New attack: Dive bomb — leaps off screen top, crashes down on Ram's position
    (telegraphed 1s before: shadow appears where he'll land)

Phase 3 (33% HP):
  - Rage mode — visual: red aura
  - Continuous rapid fire: arrow every 0.5s
  - Dive bomb every 5s
  - Minions become 4

Special (every 12s): War cry — increases all attack speeds 50% for 4s
```

#### SIMHIKA (Level 5) — The Shadow Monster
```
Visual: Large sea creature, dark blue-black, tentacles
Size: 100x80px
HP: 1100 | Speed: 80px/s
Weakness: Indra Astra (4)
Phases: 2

Phase 1:
  - Movement: Sinuous, weaving — follows Ram's shadow (always tries to be
    between Ram and the light source, top of screen)
  - Attack: Shadow grab — slow projectile, if hits Ram, freeze Ram for 1.5s
    (Ram cannot move, but can still fire astras)
  - Attack interval: 4s
  - Minions: Shadow imps that try to slow Ram (apply 50% slow for 2s on hit)

Phase 2 (50% HP):
  - New attack: Shadow storm — 6 grab projectiles in burst every 6s
  - Movement becomes faster and more erratic
  - Adds new minion type: Large tentacle that blocks part of arena

Special (every 8s): Full darkness — screen dims 80% for 2s
Only Ram and Simhika glow (Ram: blue aura, Simhika: purple)
Makes projectile dodging very hard
```

#### SUBAHU (Level 6) — The Yajna Destroyer
```
Visual: Demon with fire-covered body, orange-red skin
Size: 65x75px
HP: 1300 | Speed: 100px/s
Weakness: Vayu Astra (3) — wind blows out fire
Phases: 3

Phase 1:
  - Movement: Circles Ram at medium distance
  - Attack: Fire bolt — straight fire projectile every 2s
  - Area denial: Drops fire pools on ground (persist 5s, damage Ram on touch)
  - Minions: 3 fire imps

Phase 2 (66% HP):
  - Fire rain: Every 8s, 10 fire bolts rain from top of screen
    at random X positions across arena — Ram must dodge
  - Fire pools increase (drops 2 per attack instead of 1)

Phase 3 (33% HP):
  - Engulfs self in fire — contact damage (Ram takes damage touching Subahu)
  - Fire rain becomes 20 bolts
  - Movement: Charges in straight lines leaving fire trail

Special (every 10s): Mega fire ring from Subahu's position
Ring expands rapidly to arena edge — Ram must jump (dodge timing challenge)
```

#### KHARA (Level 7) — The Army Commander
```
Visual: Armored demon general, dark armor, command staff
Size: 70x80px
HP: 1500 | Speed: 110px/s
Weakness: Brahmastra (5) — only divine weapon matches a general
Phases: 3

Phase 1:
  - Movement: Tactical — retreats when Ram approaches, advances when Ram retreats
  - Attack: Command shot — fires at Ram every 1.8s
  - Signature: Summons 4 rakshasa soldiers every 15s (unlimited respawn)
    Soldiers: 100hp each, fire basic arrows at Ram
  - Always tries to keep 200px distance from Ram

Phase 2 (66% HP):
  - Summons 6 soldiers instead of 4
  - New attack: Formation strike — soldiers all fire simultaneously
  - Khara starts mixing in heavy arrows (2x damage)

Phase 3 (33% HP):
  - Berserk: abandons tactics, rushes Ram
  - Attack interval: 1s
  - Soldiers become 8 (maximum chaos)
  - New: Shield soldiers — 3 soldiers with shields block projectiles

Special (every 12s): Full army charge — all soldiers rush Ram simultaneously
Khara fires 3 heavy arrows during this window
```

#### DUSHANA (Level 8) — The Speed Demon
```
Visual: Similar to Khara but sleeker, faster looking, twin blades
Size: 55x70px
HP: 1600 | Speed: 220px/s (fastest enemy so far)
Weakness: Vayu Astra (3) — only fast enough to hit him
Phases: 3

Phase 1:
  - Movement: Erratic high-speed — constantly moving, no clear pattern
  - Attack: Speed burst — every 2s, fires 5 arrows rapidly in 0.4s window
  - Brief pause after burst (0.6s) — this is the window to counter-attack

Phase 2 (66% HP):
  - New attack: Afterimage — Dushana blurs, leaves damage-dealing afterimages
    at previous positions (each afterimage persists 1s, damages Ram on touch)
  - Speed burst becomes 8 arrows

Phase 3 (33% HP):
  - Near-constant movement speed — almost impossible to predict
  - Spread shot: Burst now fires in 120° spread (6 arrows)
  - New: Blade dash — charges through Ram's position, dealing damage if Ram
    doesn't dodge. Telegraphed 0.5s before.

Special (every 8s): Time warp impression — Dushana appears to stutter/freeze
then instantly teleports to Ram's position and fires point blank burst
Ram must react instantly
```

#### KUMBHAKARNA + INDRAJIT (Level 9) — The Semifinal
```
DUAL BOSS — Both active simultaneously
Split screen health bars (Kumbhakarna left, Indrajit right)
Both must be killed (order doesn't matter)

KUMBHAKARNA:
Visual: Massive giant, easily 3x normal size (150x180px)
HP: 2000 | Speed: 50px/s (slow but massive hitbox)
Weakness: Agni Astra (2)

  Phase 1:
  - Slow ground shaking steps — creates screen shake on each step
  - Attack: Massive ground slam — creates 4 expanding rings (huge AoE)
  - Boulder throw: Picks up (imaginary) boulder, hurls at Ram (large slow projectile)
  - Minions: 6 small rakshasas
  - Phase 2 (50% HP): Falls asleep mid-battle for 5s (invulnerable, huge damage window on Indrajit), wakes up enraged

INDRAJIT (fights simultaneously):
Visual: Sleek dark warrior, purple energy, bow
HP: 1400 | Speed: 170px/s
Weakness: Arrow (1) — Ram's plain arrow is the only one that can hit him

  Phase 1:
  - Movement: Uses Kumbhakarna as cover — hides behind him, fires from cover
  - Attack: Invisible bolt (Brahmastra tie) — projectile invisible until 0.2s before impact
    Visual tell: faint shimmer trail
  - Nagapasha: Fires binding snake — if hits, Ram frozen 2.5s
  - Phase 2 (50% HP): Goes full invisible for 6s — only Ram's arrow reveals him (trail becomes more visible)

COORDINATION MECHANIC:
When Kumbhakarna sleeps → Indrajit goes into full attack mode (exposing himself)
When Indrajit goes invisible → Kumbhakarna rages (faster, more slams)
Player must manage both simultaneously
```

#### RAVAN (Level 10) — THE FINAL BOSS
```
Visual: Massive, 10 heads in crown arc above armored body
Size: 120x160px (body) + 10 heads above
HP: Distributed — each head 200HP, navel 1500HP
Total HP: 2000 (heads) + 1500 (navel) = 3500
Weakness: See below (each head different, navel = Brahmastra)

PHASE 1 — Ten Heads:
All 10 heads fire simultaneously. Each head has different astra weakness:
  Head 1 Mada (Pride):      weakness Agni (2)
  Head 2 Lobha (Greed):     weakness Vayu (3)  
  Head 3 Krodha (Anger):    weakness Agni (2)
  Head 4 Moha (Delusion):   weakness Arrow (1)
  Head 5 Matsara (Envy):    weakness Vayu (3)
  Head 6 Kama (Lust):       weakness Indra (4)
  Head 7 Irshya (Jealousy): weakness Indra (4)
  Head 8 Dambha (Vanity):   weakness Arrow (1)
  Head 9 Ahamkara (Ego):    weakness Brahmastra (5)
  Head 10 Ravan (main):     weakness Brahmastra (5)

Each head fires its own astra type every 4s (10 heads = constant barrage)
Heads can be killed in any order
As heads die, remaining heads fire more frequently (4s → 3s → 2s → 1.5s)
Ravan body moves: sweeping side to side, occasional charge

PHASE 2 — Navel Exposed (all heads dead):
  - All heads gone, navel orb glows orange
  - Ravan goes berserk: triple shot every 1.5s
  - Body moves faster and more aggressively
  - Navel only takes damage from Brahmastra (2.5x) or Indra (1x) — other astras deflect
  - Screen shake on every Brahmastra hit
  - At 30% navel HP: Ravan summons 6 rakshasa minions in desperation
  - Final kill: dramatic death animation, all lights flash, particles everywhere
```

### 2.3 — minions.js
```javascript
class MinionManager {
  minions = []
  
  spawnWave(type, count, positions)
  update(dt, ram, projectilePool)
  draw(ctx)
  
  // Minion types:
  // RAKSHASA: 100hp, fires basic arrows every 2s, medium speed
  // FIRE_IMP: 60hp, rushes Ram, contact damage
  // SHADOW_IMP: 80hp, slows Ram on hit
  // SHIELD_SOLDIER: 150hp, blocks projectiles from front
  // TENTACLE: stationary, blocks area, 200hp
}
```

### 2.4 — levels.js
```javascript
class LevelManager {
  currentLevel = 1
  totalLevels = 10
  
  levelConfigs = [
    { level:1, enemy:'Viradha',   parTime:90,  ... },
    { level:2, enemy:'Maricha',   parTime:120, ... },
    // ... all 10
  ]
  
  startLevel(levelNum)
  onLevelComplete(scoreData)  // transition screen, next level
  onGameOver(scoreData)       // death screen
  onVictory(scoreData)        // all 10 complete
  
  getLevelScore()             // calculate current level score
  
  // Level transition:
  // - "Level Complete" screen: 3s
  // - Shows level score breakdown
  // - Fade out → fade in to next level
  // - Enemy name announcement on level start (2s overlay)
}
```

### 2.5 — Verification Checklist for Phase 2
- [ ] All 10 enemies render correctly
- [ ] Each enemy has unique movement (visibly different behavior)
- [ ] Each enemy fires their special attack on timer
- [ ] Weakness system: correct astra deals 2x damage
- [ ] Level progression: completing level triggers transition to next
- [ ] Dual boss (Level 9): both enemies active simultaneously
- [ ] Ravan (Level 10): 10 heads all fire, heads die individually
- [ ] Ravan Phase 2: navel exposed after all heads dead
- [ ] Minion waves spawn and respawn correctly
- [ ] Game over triggers at 0 lives

---

## PHASE 3 — Scoring System
> Goal: Full score calculation, combo system, floating numbers, Firebase submission.
> Time estimate: 1.5 hours

### Files to create in Phase 3:
```
game/
└── scoring.js
```

### 3.1 — scoring.js
```javascript
class ScoringSystem {
  // Per-level state
  currentLevelScore = 0
  combo = 0
  comboMultiplier = 1.0
  comboTimer = 0        // resets combo if no hit in 2.5s
  levelStartTime = 0
  damageTaken = 0       // track if no-damage bonus earned
  weaknessHits = 0
  
  // Totals
  totalScore = 0
  levelScores = []      // score per level (10 values)
  
  // Score events (call these on game events):
  onDamageDealt(amount, isWeaknessHit)  // base score + combo
  onEnemyKilled()                        // kill bonus
  onLevelComplete(livesRemaining, time)  // bonuses
  onLifeLost()                           // reset combo
  
  // Multipliers:
  // Combo: 1hit=1.0x, 3hits=1.1x, 5hits=1.3x, 8hits=1.5x, 12hits=2.0x
  // Speed: par time gives 1000pts, every 10s over = -100pts (min 0)
  // No damage: +1000 if damageTaken === 0
  // Lives bonus: +200 per life remaining
  
  // Score breakdown for display:
  getLevelBreakdown()  // returns object with all components
  
  // Floating damage numbers:
  spawnDamageNumber(x, y, amount, isWeakness)
  updateDamageNumbers(dt)
  drawDamageNumbers(ctx)
  
  // Firebase submission:
  async submitToFirebase(uid, username, metadata)
}
```

**Score submission data structure:**
```javascript
{
  uid: string,
  username: string,
  score: totalScore,
  levelReached: currentLevel,
  livesRemaining: ram.lives,
  completed: currentLevel === 10 && levelComplete,
  duration: totalPlaySeconds,
  levelScores: [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10],
  timestamp: firebase.firestore.FieldValue.serverTimestamp(),
  date: 'YYYY-MM-DD',
  week: 'YYYY-WW',
  month: 'YYYY-MM',
  year: 'YYYY'
}
```

After submission: Update user's bestScore if this score is higher.
Update leaderboard collection documents if this score enters top 100.

### 3.2 — Verification Checklist for Phase 3
- [ ] Score ticks up visually in HUD on every hit
- [ ] Combo counter appears at 3x, scales visually
- [ ] Combo resets after 2.5s no-hit
- [ ] Level complete screen shows full breakdown
- [ ] Speed bonus calculates correctly
- [ ] No-damage bonus awards correctly
- [ ] Score submitted to Firebase on game over AND on win
- [ ] User bestScore updates if new score is higher
- [ ] Score document appears in Firestore console

---

## PHASE 4 — Auth + User Profiles
> Goal: Google login, profile creation, profile page, badge display.
> Time estimate: 1.5 hours

### Files to create in Phase 4:
```
auth/
├── login.html
└── username.html
profile/
└── index.html
```

### 4.1 — login.html
Clean, beautiful login page:
- Same dark background as game
- Game logo / title
- "Play as Guest" button (loads game, score not saved)
- "Sign in with Google" button (Firebase Google auth)
- On sign-in: check if user document exists in Firestore
  - If no document: redirect to username.html
  - If document exists: redirect to index.html (game)

### 4.2 — username.html
First-time username selection:
- Input field: username (3-20 chars, alphanumeric + underscore)
- Real-time availability check (query Firestore)
- Submit → create user document → redirect to game
- Username cannot be changed after (shown as note)

### 4.3 — profile/index.html
Full profile page. URL: `/profile/?uid=USER_ID`
Readable by anyone (public profile). 

**Layout:**
```
[Avatar image] [Display Name]
               [Username: @username]
               [Member since: date]
               [Global Rank: #42]

[BADGES ROW — icon grid]
  🏹 First Kill
  🔥 Lanka's Bane  
  ⚡ Flawless
  👑 Weekly Champion
  🌟 Monthly Legend (gold glow if held)
  💎 Dharma's Champion

[STATS ROW]
  Total Games: 47
  Best Score: 142,800
  Best Level: 9
  Avg Score: 89,400

[SCORE HISTORY — last 10 games table]
  Date | Score | Level Reached | Lives Left | Duration
```

### 4.4 — Badge Definitions
```javascript
const BADGES = {
  first_kill:        { id:'first_kill',        name:'First Kill',        icon:'🏹', desc:'Complete Level 1' },
  reach_level_5:     { id:'reach_level_5',     name:'Halfway There',     icon:'⚔️', desc:'Reach Level 5' },
  lanka_bane:        { id:'lanka_bane',         name:"Lanka's Bane",      icon:'🔥', desc:'Complete all 10 levels' },
  flawless_level:    { id:'flawless_level',     name:'Flawless',          icon:'⚡', desc:'Complete a level without taking damage' },
  weekly_champion:   { id:'weekly_champion',    name:'Weekly Champion',   icon:'👑', desc:'#1 on weekly leaderboard' },
  monthly_legend:    { id:'monthly_legend',     name:'Monthly Legend',    icon:'🌟', desc:'#1 on monthly leaderboard', rare:true },
  dharma_champion:   { id:'dharma_champion',    name:"Dharma's Champion", icon:'💎', desc:'#1 on yearly leaderboard', ultraRare:true },
  speedrunner:       { id:'speedrunner',         name:'Speedrunner',       icon:'💨', desc:'Beat par time on 5 levels' },
  combo_master:      { id:'combo_master',        name:'Combo Master',      icon:'✨', desc:'Reach 15x combo' },
  undying:           { id:'undying',             name:'Undying',           icon:'❤️', desc:'Finish game with 5 lives' },
}
```

Auto-award badges when conditions are met (check in scoring.js after each level complete and game complete).

### 4.5 — Verification Checklist for Phase 4
- [ ] Login page renders, Google button works
- [ ] New user → username page → profile created in Firestore
- [ ] Returning user → straight to game
- [ ] Profile page loads from URL with uid parameter
- [ ] All badge icons display
- [ ] Score history table populates
- [ ] Stats calculate correctly from score documents
- [ ] Guest play works (no Firebase calls)

---

## PHASE 5 — Leaderboard System
> Goal: Live leaderboard, all 4 time periods, real-time updates, player rank display.
> Time estimate: 1.5 hours

### Files to create in Phase 5:
```
leaderboard/
└── index.html
```

### 5.1 — leaderboard/index.html
Full leaderboard page with tab switching.

**URL:** `/leaderboard/`

**Layout:**
```
[GAME TITLE]

[TABS: Daily | Weekly | Monthly | Yearly]

[YOUR RANK] — shown always, even if outside top 100
"You are ranked #847 this week with 142,800 points"

[LEADERBOARD TABLE — top 100]
Rank | Avatar | Username | Score | Level | Date
#1   | [img]  | Arjun99  | 892K  | 10    | Today
#2   | [img]  | ...

[REAL-TIME: updates live using Firestore onSnapshot listener]
[New entry notification: "⚡ Player just scored 200K!" toast notification]
```

### 5.2 — Leaderboard Query Logic
```javascript
// Daily: scores where date === today
// Weekly: scores where week === current ISO week
// Monthly: scores where month === current YYYY-MM
// Yearly: scores where year === current YYYY
// All: orderBy score desc, limit 100
// Player rank: count docs with score > playerScore + 1

// Use Firestore onSnapshot for real-time:
db.collection('scores')
  .where('date', '==', today)
  .orderBy('score', 'desc')
  .limit(100)
  .onSnapshot(snapshot => updateLeaderboard(snapshot))
```

### 5.3 — Performance Note
Firestore reads are charged per document. To avoid excessive reads:
- Cache leaderboard locally for 30 seconds
- Only re-fetch on tab switch or manual refresh
- Use Firestore composite indexes (document which ones to create)

### 5.4 — Verification Checklist for Phase 5
- [ ] All 4 tabs load correct data
- [ ] Real-time: submit a score → it appears in leaderboard within 2s
- [ ] Player's own rank shown below table
- [ ] Top 3 highlighted (gold/silver/bronze styling)
- [ ] Avatar images load from Google photoURL
- [ ] Empty state: "No scores yet today — be the first!"
- [ ] Mobile: table scrolls horizontally on small screens

---

## PHASE 6 — Admin Dashboard
> Goal: Full admin panel — player management, score oversight, badge awards, monthly winner.
> Time estimate: 2 hours

### Files to create in Phase 6:
```
admin/
├── login.html
├── dashboard.html
├── players.html
└── scores.html
```

### 6.1 — admin/login.html
Separate admin login — email + password (not Google).
On login: verify user document has isAdmin: true.
If not admin: redirect to game homepage.
Admin credentials set manually in Firebase Auth + Firestore.

### 6.2 — admin/dashboard.html
Main admin overview:

**Stats cards (top row):**
- Total registered players
- Games played today
- Games played this week
- Active sessions (approximate — players who submitted score in last 10 min)

**Quick leaderboard preview:**
- Today's top 5 with scores

**Monthly winner control:**
- Current month's #1 shown
- Button: "Award Monthly Badge" → adds monthly_legend badge to that user
- Override field: type any username to award manually

**Recent activity feed:**
- Last 20 score submissions (live, real-time)
- Format: "Username scored X points, reached Level Y — Z minutes ago"

### 6.3 — admin/players.html
Full player management table:

**Table columns:**
Username | Email | Join Date | Total Games | Best Score | Badges | Status | Actions

**Actions per player:**
- View Profile (opens profile page)
- Award Badge (dropdown of all badge types)
- Ban Player (sets isBanned: true, prevents score submission)
- Unban Player
- Make Admin (dangerous — confirmation required)

**Search + Filter:**
- Search by username or email
- Filter by: All | Banned | Has Monthly Badge | Admin
- Sort by: Join Date | Best Score | Total Games

**Export:**
- "Export CSV" button → downloads all player data as CSV

### 6.4 — admin/scores.html
Score management:

**Table:** All scores, paginated (50 per page)
Columns: Username | Score | Level | Lives | Completed | Duration | Date | Actions

**Actions:**
- Delete score (with confirmation)
- View player profile

**Filters:**
- Date range picker
- Minimum score filter
- Level reached filter
- Completed only toggle

### 6.5 — Verification Checklist for Phase 6
- [ ] Admin login rejects non-admin users
- [ ] Dashboard stats calculate correctly
- [ ] Real-time activity feed updates
- [ ] Player table loads all users
- [ ] Badge award writes to Firestore user document
- [ ] Ban prevents score submission (check in scoring.js)
- [ ] CSV export downloads correctly
- [ ] Monthly winner badge award works

---

## PHASE 7 — Polish, Sound & Deploy
> Goal: Game feels alive. Sound effects, screen transitions, mobile controls. Deployed to Firebase Hosting.
> Time estimate: 2 hours

### 7.1 — Sound System (Web Audio API — no files needed)
All sounds generated procedurally using Web Audio API oscillators.
No audio files = zero load time = instant sound.

```javascript
class SoundManager {
  ctx = new AudioContext()
  
  // Sounds to implement:
  arrowFire()        // short high-pitched whoosh
  agniExplosion()    // low boom with crackle
  vayuWhoosh()       // airy rushing sound
  indraLightning()   // sharp crack + rumble
  brahmastraCharge() // rising tone then massive boom
  
  enemyHit()         // thud
  enemyDeath()       // dramatic gong + explosion
  ramHit()           // gasp + impact
  ramDeath()         // dramatic fall sound
  
  levelComplete()    // triumph fanfare (simple oscillator melody)
  victory()          // full victory fanfare
  gameOver()         // somber descending tone
  
  comboSound(level)  // pitch increases with combo level
  
  // Settings:
  masterVolume = 0.7
  sfxVolume = 1.0
  mute()
  unmute()
}
```

### 7.2 — Screen Transitions
All screen changes use smooth transitions:
- Level complete → black fade out (0.3s) → level complete screen → black fade in (0.3s) → next level
- Game over → screen shakes, red flash, fade to black → game over screen
- Victory → gold particle burst, white flash → victory screen

### 7.3 — Level Introduction Screens
Before each level starts (3 second overlay on game canvas):
```
[Enemy artwork — large CSS/canvas drawn portrait]
LEVEL 3
TADAKA
"The shapeshifting demoness of Dandaka forest"
[Enemy HP bar — empty, about to fill]
[WEAKNESS: AGNI 🔥]
```
Fade in over 0.5s, hold 2s, fade out 0.5s, then level begins.

### 7.4 — Mobile Controls
For touch devices, show virtual joystick + buttons:
- Left side: Virtual joystick (touch drag) → movement
- Right side: Fire button (large, tappable)
- Astra buttons: 5 small buttons above fire button
- HUD scales for mobile (smaller, repositioned)

### 7.5 — Performance Optimization
Before deploy, implement:
- Preload all canvas sprites on loading screen
- Sprite caching: draw each enemy to offscreen canvas once, composite each frame
- Limit active particles: max 200 at once (oldest removed first)
- Projectile pool: verify no memory leaks (pool size 50, never allocates new)
- Firestore: batch reads, never read inside game loop

### 7.6 — Firebase Hosting Deploy
```bash
# Install Firebase CLI
npm install -g firebase-tools

# Login
firebase login

# Init project (in ram-dharma/ folder)
firebase init hosting

# Set public directory to: . (root)
# Configure as SPA: No (we have multiple pages)
# Set up .firebaserc with project ID

# Deploy
firebase deploy --only hosting
```

Create `firebase.json`:
```json
{
  "hosting": {
    "public": ".",
    "ignore": ["firebase.json", "**/.*", "**/node_modules/**"],
    "rewrites": [],
    "headers": [{
      "source": "**/*.@(js|css)",
      "headers": [{"key": "Cache-Control", "value": "max-age=31536000"}]
    }]
  }
}
```

### 7.7 — Final Verification Checklist
- [ ] Game runs at 60fps on mid-range laptop (Chrome DevTools Performance)
- [ ] All 10 levels completable start to finish
- [ ] Score submits on win AND loss
- [ ] Leaderboard updates within 2s of score submission
- [ ] Profile badges award automatically
- [ ] Admin dashboard all functions work
- [ ] Mobile: joystick controls work, game playable
- [ ] Firebase Hosting URL live and accessible
- [ ] 200 concurrent users: test with Firebase Emulator load test
- [ ] No console errors in production build

---

## Composite Indexes Required in Firestore
Create these in Firebase Console → Firestore → Indexes:

```
Collection: scores
Index 1: date ASC, score DESC
Index 2: week ASC, score DESC
Index 3: month ASC, score DESC
Index 4: year ASC, score DESC
Index 5: uid ASC, timestamp DESC
```

---

## Environment Variables Reference
In firebase.js, these must be filled by the developer:
```
FIREBASE_API_KEY
FIREBASE_AUTH_DOMAIN
FIREBASE_PROJECT_ID
FIREBASE_STORAGE_BUCKET
FIREBASE_MESSAGING_SENDER_ID
FIREBASE_APP_ID
```
