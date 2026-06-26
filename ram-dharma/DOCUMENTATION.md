# Documentation — Ram: Dharma's Last Stand
> Technical Reference | Deployment Guide | Admin Guide | Claude Code Usage

---

## PART 1 — HOW TO USE THESE DOCUMENTS WITH CLAUDE CODE

### Step 1 — Open Claude Code
Install Claude Code if you haven't:
```bash
npm install -g @anthropic-ai/claude-code
```
Then in your terminal:
```bash
cd Desktop
mkdir ram-dharma
cd ram-dharma
claude
```

### Step 2 — Give Claude Code the Documents
When Claude Code opens, paste this exact message:

```
I am building a browser game called "Ram: Dharma's Last Stand".
I have 3 documents that define everything about this project:
- PROBLEM_STATEMENT.md — what we are building and why
- IMPLEMENTATION_PLAN.md — exact phase-by-phase build instructions
- DOCUMENTATION.md — tech reference and deployment guide

Please read all 3 documents now. After reading them, confirm you understand 
the full scope and wait for my instruction to begin a specific phase.
```

Then paste the full content of all 3 documents one by one.

### Step 3 — Build Phase by Phase
After Claude Code confirms it has read the documents, say:

```
Build Phase 0 from IMPLEMENTATION_PLAN.md.
Create all files exactly as specified.
After each file is created, confirm the filename.
At the end, give me the verification checklist and confirm each item.
```

Wait for Phase 0 to complete and verify. Then:
```
Phase 0 is verified. Now build Phase 1 from IMPLEMENTATION_PLAN.md.
```

Continue until all 7 phases are complete.

### Step 4 — Firebase Setup (Do this during Phase 0)
While Claude Code builds Phase 0 files, you set up Firebase:
1. Go to console.firebase.google.com
2. Click "Add project" → name it "ram-dharma"
3. Disable Google Analytics (not needed)
4. Click "Web" icon → register app → copy firebaseConfig object
5. Paste it into firebase.js replacing the placeholder values
6. Enable Authentication → Sign-in method → Google → Enable
7. Enable Firestore Database → Start in test mode
8. Copy the 5 Firestore indexes from IMPLEMENTATION_PLAN.md → create them

### Step 5 — Deploy (Phase 7)
Say to Claude Code:
```
Phase 7 — run the Firebase deploy commands.
My Firebase project ID is: [your-project-id]
```

Claude Code will run the CLI commands and give you your live URL.

---

## PART 2 — TECH STACK REFERENCE

### Frontend
| Tech | Version | Purpose |
|---|---|---|
| HTML5 Canvas | Native | Game rendering engine |
| Vanilla JavaScript | ES6+ | All game logic |
| CSS3 | Native | UI, screens, HUD overlays |
| Web Audio API | Native | All sound effects (procedural) |
| No frameworks | — | Keeps bundle size zero, load time minimal |

**Why no React/Vue?**
A game loop running at 60fps with a real-time canvas renderer does not benefit from a virtual DOM. Vanilla JS is faster, simpler, and produces zero bundle overhead.

### Backend
| Tech | Version | Purpose |
|---|---|---|
| Firebase Auth | v9 compat | Google Sign-In |
| Firebase Firestore | v9 compat | Database (scores, users, leaderboard) |
| Firebase Hosting | — | Static file hosting, CDN |

**Why Firebase only?**
- Zero server maintenance
- Real-time database built-in (Firestore onSnapshot)
- Free tier: 50K reads/day, 20K writes/day, 1GB storage
- 200 concurrent users generates roughly 2K writes/day (well within free tier)
- Scales automatically if game grows

### Performance Budget
| Metric | Target | How achieved |
|---|---|---|
| Initial load | < 3s | No bundler, no framework, CDN assets only |
| Game frame time | < 16ms (60fps) | Object pooling, offscreen canvas caching, spatial partitioning |
| Memory usage | < 150MB | Particle limit 200, projectile pool 50, no texture files |
| Firestore reads | < 50K/day | 30s cache on leaderboard, batch reads on profile load |
| Concurrent users | 200 | Firestore handles this trivially — it's a CDN-hosted static game |

---

## PART 3 — ARCHITECTURE DIAGRAM

```
USER BROWSER
│
├── index.html (Canvas Game)
│   ├── engine.js ──────────────────── Game Loop (60fps rAF)
│   ├── ram.js ─────────────────────── Player state + rendering
│   ├── enemies/*.js ───────────────── Enemy AI + rendering
│   ├── projectiles.js ─────────────── Object pool
│   ├── particles.js ───────────────── VFX system
│   ├── hud.js ─────────────────────── HUD overlay
│   ├── scoring.js ─────────────────── Score engine + Firebase write
│   └── levels.js ──────────────────── Level state machine
│
├── auth/login.html ─────────────────── Firebase Google Auth
├── auth/username.html ──────────────── First-time setup
├── profile/index.html ──────────────── User profile (public)
├── leaderboard/index.html ──────────── Live leaderboard (onSnapshot)
│
└── admin/*.html ────────────────────── Admin panel (isAdmin guard)

                    │
                    │ Firebase SDK (CDN loaded)
                    ▼

FIREBASE (Google Cloud)
│
├── Authentication
│   └── Google OAuth provider
│
├── Firestore Database
│   ├── users/{uid}
│   ├── scores/{auto-id}
│   ├── leaderboard/daily|weekly|monthly|yearly
│   └── admin/config
│
└── Hosting
    └── CDN delivery worldwide
```

---

## PART 4 — FIRESTORE DATA REFERENCE

### users collection
```javascript
// Path: /users/{uid}
{
  uid: "google_uid_string",
  displayName: "Arjun Kumar",          // from Google
  email: "arjun@gmail.com",            // from Google
  photoURL: "https://...",             // from Google
  username: "arjun_warrior",           // chosen by user, unique
  createdAt: Timestamp,
  totalGames: 47,
  bestScore: 892400,
  bestLevel: 10,
  badges: ["first_kill", "lanka_bane", "weekly_champion"],
  isAdmin: false,
  isBanned: false
}
```

### scores collection
```javascript
// Path: /scores/{auto-id}
{
  uid: "google_uid_string",
  username: "arjun_warrior",
  score: 892400,
  levelReached: 10,
  livesRemaining: 2,
  completed: true,
  duration: 847,                        // seconds
  levelScores: [12400, 18900, 22100, 31400, 28900, 44200, 51800, 62300, 89400, 431000],
  timestamp: Timestamp,
  date: "2025-01-15",                   // for daily queries
  week: "2025-03",                      // for weekly queries (ISO week)
  month: "2025-01",                     // for monthly queries
  year: "2025"                          // for yearly queries
}
```

### leaderboard collection
```javascript
// Path: /leaderboard/daily (also weekly, monthly, yearly)
{
  period: "daily",
  updatedAt: Timestamp,
  entries: [
    {
      rank: 1,
      uid: "...",
      username: "arjun_warrior",
      score: 892400,
      levelReached: 10,
      photoURL: "https://...",
      timestamp: Timestamp
    },
    // ... top 100
  ]
}
```

### admin collection
```javascript
// Path: /admin/config
{
  monthlyWinnerId: "google_uid_string",
  monthlyWinnerUsername: "arjun_warrior",
  monthlyWinnerScore: 892400,
  lastMonthlyAwardDate: Timestamp,
  totalPlayersAllTime: 1247,
  totalGamesAllTime: 8934
}
```

---

## PART 5 — FIREBASE SECURITY RULES

```javascript
// firestore.rules
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Helper functions
    function isSignedIn() {
      return request.auth != null;
    }
    function isOwner(uid) {
      return request.auth.uid == uid;
    }
    function isAdmin() {
      return isSignedIn() && 
        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.isAdmin == true;
    }
    function isNotBanned() {
      return !get(/databases/$(database)/documents/users/$(request.auth.uid)).data.get('isBanned', false);
    }

    // USERS collection
    match /users/{uid} {
      allow read: if isSignedIn();                     // anyone logged in can read profiles
      allow create: if isOwner(uid) && isSignedIn();  // create own profile
      allow update: if (isOwner(uid) && isSignedIn()) // update own profile (limited fields)
                    || isAdmin();                       // admin can update anything
      allow delete: if isAdmin();
    }

    // SCORES collection
    match /scores/{scoreId} {
      allow read: if true;                             // public leaderboard
      allow create: if isSignedIn() 
                    && isNotBanned()
                    && request.resource.data.uid == request.auth.uid;  // own scores only
      allow update, delete: if isAdmin();
    }

    // LEADERBOARD collection
    match /leaderboard/{period} {
      allow read: if true;                             // public
      allow write: if isAdmin();                       // only admin writes
    }

    // ADMIN collection
    match /admin/{document} {
      allow read, write: if isAdmin();
    }
  }
}
```

---

## PART 6 — GAME CONSTANTS REFERENCE

```javascript
// All game constants — change these to tune difficulty
const GAME_CONFIG = {
  // Canvas
  WIDTH: 800,
  HEIGHT: 600,
  
  // Ram
  RAM_SPEED: 180,           // pixels per second
  RAM_LIVES: 5,
  RAM_MP_MAX: 100,
  RAM_MP_REGEN: 4,          // per second
  RAM_INVULN_TIME: 1500,    // ms after taking hit
  
  // Astras
  ASTRAS: [
    { name:'Arrow',     damage:10,  mp:0,  cd:0,     speed:400, color:'#f0c040', aoe:0   },
    { name:'Agni',      damage:25,  mp:15, cd:3000,  speed:320, color:'#ff4400', aoe:60  },
    { name:'Vayu',      damage:18,  mp:12, cd:2000,  speed:550, color:'#88ddff', aoe:0   },
    { name:'Indra',     damage:35,  mp:20, cd:5000,  speed:480, color:'#ffff44', aoe:0   },
    { name:'Brahmastra',damage:80,  mp:50, cd:12000, speed:280, color:'#ffffff', aoe:120 },
  ],
  WEAKNESS_MULTIPLIER: 2.0,
  
  // Scoring
  DAMAGE_TO_POINTS: 10,     // 1 HP damage = 10 points
  KILL_BONUS: 500,
  SPEED_BONUS_MAX: 1000,
  NO_DAMAGE_BONUS: 1000,
  LIFE_BONUS: 200,          // per life remaining
  COMBO_THRESHOLDS: [
    { hits:1,  mult:1.0 },
    { hits:3,  mult:1.1 },
    { hits:5,  mult:1.3 },
    { hits:8,  mult:1.5 },
    { hits:12, mult:2.0 },
  ],
  COMBO_RESET_TIME: 2500,   // ms without hitting resets combo
  
  // Level par times (seconds — beat this for speed bonus)
  PAR_TIMES: [90, 120, 110, 130, 150, 140, 160, 150, 240, 300],
  
  // Particles
  MAX_PARTICLES: 200,
  
  // Projectile pool
  PROJECTILE_POOL_SIZE: 50,
}
```

---

## PART 7 — ENEMY QUICK REFERENCE

| Level | Name | HP | Speed | Weakness | Special Attack | Minions |
|---|---|---|---|---|---|---|
| 1 | Viradha | 400 | 60 | Indra (4) | Ground slam ring | 4 rakshasas |
| 2 | Maricha | 600 | 140 | Vayu (3) | Clone illusions | 3→5 clones |
| 3 | Tadaka | 800 | 120 | Agni (2) | Teleport burst | 2 shadow imps |
| 4 | Aksha Kumar | 900 | 160 | Arrow (1) | Dive bomb | 2→4 bodyguards |
| 5 | Simhika | 1100 | 80 | Indra (4) | Shadow grab freeze | Shadow imps |
| 6 | Subahu | 1300 | 100 | Vayu (3) | Fire rain | 3 fire imps |
| 7 | Khara | 1500 | 110 | Brahmastra (5) | Army summon | 4→8 soldiers |
| 8 | Dushana | 1600 | 220 | Vayu (3) | Speed burst | None |
| 9A | Kumbhakarna | 2000 | 50 | Agni (2) | Giant slam | 6 rakshasas |
| 9B | Indrajit | 1400 | 170 | Arrow (1) | Invisible bolt | None |
| 10 | Ravan | 3500 | 90 | (per head) | 10-head barrage | 6 (phase 2) |

---

## PART 8 — BADGE AUTO-AWARD LOGIC

```javascript
// Call this after every level complete and game complete
function checkAndAwardBadges(gameState, uid) {
  const badges = []
  
  if (gameState.levelReached >= 1)
    badges.push('first_kill')
    
  if (gameState.levelReached >= 5)
    badges.push('reach_level_5')
    
  if (gameState.completed)
    badges.push('lanka_bane')
    
  if (gameState.currentLevelNoDamage)
    badges.push('flawless_level')
    
  if (gameState.maxCombo >= 15)
    badges.push('combo_master')
    
  if (gameState.completed && gameState.livesRemaining === 5)
    badges.push('undying')
    
  if (gameState.speedBonusLevels >= 5)
    badges.push('speedrunner')
  
  // For each badge not already on user's profile, add it
  // weekly_champion, monthly_legend, dharma_champion awarded by admin only
  
  badges.forEach(badgeId => {
    if (!userProfile.badges.includes(badgeId)) {
      db.collection('users').doc(uid).update({
        badges: firebase.firestore.FieldValue.arrayUnion(badgeId)
      })
    }
  })
}
```

---

## PART 9 — ADMIN SETUP GUIDE

### Creating the first admin account
1. Sign into the game with your Google account
2. In Firebase Console → Firestore → users → find your document
3. Manually set `isAdmin: true` on your user document
4. You now have admin access

### Awarding Monthly Winner (manual process)
1. Go to `/admin/dashboard.html`
2. At start of new month, look at previous month's leaderboard
3. Click "Award Monthly Badge" next to #1 player
4. This adds `monthly_legend` badge to their profile permanently
5. Their profile will show a gold glowing star badge

### Banning a player
1. Go to `/admin/players.html`
2. Find player by username or email
3. Click "Ban" — sets isBanned: true
4. Their future score submissions will be rejected by Firestore rules
5. Past scores remain (historical accuracy)

### Exporting player data
1. Go to `/admin/players.html`
2. Click "Export CSV"
3. Downloads: username, email, join date, total games, best score, badges

---

## PART 10 — DEPLOYMENT CHECKLIST

### Pre-deploy
- [ ] All 7 phases complete and verified
- [ ] Firebase config filled in (no placeholder values)
- [ ] Firestore rules deployed: `firebase deploy --only firestore:rules`
- [ ] Firestore indexes created (all 5 composite indexes)
- [ ] Admin account created (isAdmin: true set manually)
- [ ] Test complete game run: Level 1 → Level 10 → score submits → leaderboard updates
- [ ] Test on mobile browser (Chrome Android / Safari iOS)

### Deploy commands
```bash
# From ram-dharma/ directory
firebase deploy --only hosting
firebase deploy --only firestore:rules
firebase deploy --only firestore:indexes
```

### Post-deploy
- [ ] Live URL opens game correctly
- [ ] Google Sign-In works on live URL (add domain to Firebase Auth authorized domains)
- [ ] Submit a score → check Firestore console → appears in scores collection
- [ ] Leaderboard page shows submitted score
- [ ] Profile page loads at /profile/?uid=YOUR_UID
- [ ] Admin dashboard accessible at /admin/dashboard.html

### Adding live URL to Firebase Auth
Firebase Console → Authentication → Settings → Authorized domains → Add domain
Add: `your-project-id.web.app` and any custom domain

---

## PART 11 — SCALING BEYOND FREE TIER

When the game grows beyond Firebase free tier (50K reads/day):

| Users/day | Firebase tier | Monthly cost |
|---|---|---|
| < 500 | Free (Spark) | $0 |
| 500–5000 | Blaze (pay as you go) | ~$5–50 |
| 5000–50000 | Blaze | ~$50–500 |
| 50000+ | Consider dedicated backend | Variable |

To upgrade: Firebase Console → Spark plan → Upgrade to Blaze
No code changes required — Firebase scales automatically.

---

## PART 12 — FUTURE MONETIZATION HOOKS

These are built into the architecture but not activated in prototype:

1. **Extra lives** — `ram.lives` can be set to > 5 via IAP
2. **Astra skins** — projectile color/effect is a config variable
3. **Premium badges** — additional badge IDs with special visual treatment
4. **Ad removal** — guest mode shows ad overlay, paid removes it
5. **Score doublers** — scoring.js has a `multiplierBonus` field ready
6. **Custom username colors** — profile CSS variable tied to user doc field

None of these require architectural changes — they're configuration changes.

---

## PART 13 — TROUBLESHOOTING

### "Firebase: Error (auth/unauthorized-domain)"
Add your domain to Firebase Console → Authentication → Authorized domains

### "Missing or insufficient permissions"
Check Firestore rules are deployed: `firebase deploy --only firestore:rules`
Check user document has correct uid field

### "The query requires an index"
Go to Firebase Console → Firestore → Indexes → Create the composite indexes from IMPLEMENTATION_PLAN.md Part 5

### "Game runs below 60fps"
Open Chrome DevTools → Performance tab → Record 5 seconds
Look for: long tasks in game loop, excessive DOM operations, memory growing
Fix: check particle limit (max 200), check projectile pool (not allocating new objects)

### "Score not appearing in leaderboard"
Check Firestore console → scores collection → document exists?
Check browser console for Firebase write errors
Check date/week/month/year fields on score document match query

### "Admin dashboard shows blank"
Check your user document in Firestore — isAdmin must be exactly `true` (boolean, not string)
Check browser console for permission errors
