# Problem Statement — Ram: Dharma's Last Stand
> Version 1.0 | Game Design & Product Document

---

## 1. What Are We Building

**Ram: Dharma's Last Stand** is a browser-based 2D top-down pixel-art action game rooted in the story of the Ramayana. The player controls Lord Ram through 10 progressively harder levels, fighting legendary asuras from Hindu mythology in one continuous session — ending with the ultimate battle against Ravan.

This is not a casual game. It is designed to be fast, hard, addictive, and replayable — with a live global leaderboard, player profiles, badge rewards, and an admin management system. The target is a sellable prototype that can be demoed to investors or publishers with zero infrastructure cost during the prototype phase.

---

## 2. The Problem This Solves

There are almost no high-quality, story-accurate browser games built around Hindu mythology. The few that exist are either:
- Too casual (simple tap games)
- Too complex (require downloads or installs)
- Not multiplayer or social (no leaderboard, no reason to return)
- Not monetizable without significant rework

**Ram: Dharma's Last Stand** solves all of these:
- Runs in any browser, zero install
- Deeply story-accurate enemy order and lore
- Social by default — live leaderboard, badges, profiles
- Architecture ready to monetize (skins, lives, premium badges)
- 200 concurrent users on Firebase free tier, zero server cost

---

## 3. Who Is This For

### Primary User — The Player
- Age 16–35, familiar with Ramayana story
- Plays browser/mobile games during commute or breaks
- Motivated by competition — wants to be #1 on leaderboard
- Wants to show off — shareable profile with badges
- Plays 5–20 minute sessions, multiple times per week

### Secondary User — The Admin
- The game owner / operator
- Needs to see player data, manage scores, award monthly winners
- Non-technical — needs a clean dashboard, not a database console
- Wants to reward top players with badges to drive retention

---

## 4. Core Game Requirements

### 4.1 Game Mechanics
- One continuous session of 10 levels
- Ram has **5 lives total** across all 10 levels (not per level)
- Each level = one main boss enemy + minion waves
- Every enemy has unique movement, unique special astra, unique attack pattern
- Ram has 5 selectable astras (keys 1–5) with cooldowns and MP cost
- Enemies fire their own astras at Ram every 3–8 seconds
- Level difficulty scales — each level is noticeably harder than the last
- Game ends on: all 10 levels complete (win) OR 0 lives remaining (loss)
- Score is submitted to Firebase on both win and loss

### 4.2 The 10 Levels — Enemy Roster (Story Order)
| Level | Enemy | Special Attack | Difficulty |
|---|---|---|---|
| 1 | Viradha | Ground slam shockwave | ★☆☆☆☆ |
| 2 | Maricha | Illusion clones + golden arrows | ★★☆☆☆ |
| 3 | Tadaka | Shapeshifts, random teleport | ★★☆☆☆ |
| 4 | Aksha Kumar | Rapid triple-fire arrows | ★★★☆☆ |
| 5 | Simhika | Shadow grab (freezes Ram 2s) | ★★★☆☆ |
| 6 | Subahu | Fire rain (area denial) | ★★★★☆ |
| 7 | Khara | Summons 8 minions + charges | ★★★★☆ |
| 8 | Dushana | Speed burst + spread shot | ★★★★☆ |
| 9 | Kumbhakarna + Indrajit | SEMIFINAL — dual boss | ★★★★★ |
| 10 | Ravan | FINAL — 10 heads + navel | ★★★★★ |

### 4.3 Scoring System
Every level generates a score. Total score = sum of all 10 levels.

**Per level score breakdown:**
- Base damage score: every HP of damage dealt = 10 points
- Kill bonus: +500 on boss kill
- Speed bonus: finish under par time = up to +1000 bonus
- Combo multiplier: consecutive hits without taking damage = 1.1x → 2.0x
- Astra accuracy: hitting enemy weakness = 2x points on that hit
- No-damage bonus: complete level without getting hit = +1000
- Lives bonus: +200 per life remaining at level end

**Multipliers stack.** A perfect level (fast, no damage, weakness hits, full combo) can score 5x a sloppy clear. This is intentional — it creates the addictive replay loop.

### 4.4 Lives System
- Ram starts with 5 lives
- Taking a hit = -1 life (no HP bar per se — one hit, one life)
- At 0 lives = game over, score submitted
- No life regeneration between levels
- Lives remaining shown always in HUD

### 4.5 Astra System (Ram's Weapons)
| Key | Astra | Effect | MP Cost | Cooldown |
|---|---|---|---|---|
| 1 | Basic Arrow | Fast, low damage, infinite | 0 | 0 |
| 2 | Agni Astra | Fire, area explosion on impact | 15 MP | 3s |
| 3 | Vayu Astra | Fastest projectile, pierces minions | 12 MP | 2s |
| 4 | Indra Astra | Highest damage, lightning visual | 20 MP | 5s |
| 5 | Brahmastra | Ultimate — massive AoE, slow | 50 MP | 12s |

MP regenerates at 4 MP/second. Each enemy has a weakness to one specific astra (shown in HUD). Hitting the weakness = 2x damage + 2x score.

---

## 5. Platform Requirements

### 5.1 Technical
- Runs in Chrome, Firefox, Safari, Edge — no plugins
- Desktop first (keyboard + mouse), mobile responsive (touch controls)
- Target: 60fps on mid-range laptop
- Max load time: under 3 seconds on 4G connection
- 200 concurrent users without degradation
- Zero backend server — Firebase only

### 5.2 Auth
- Google Sign-In only (one click, zero friction)
- Guest mode: play without account, but score not saved
- On first login: username selection screen

### 5.3 Data
- All scores stored in Firebase Firestore
- Leaderboard recalculated in real-time via Firestore queries
- User profiles stored permanently
- Badges stored on user document, never expire

---

## 6. User Profiles

Every registered player has a profile page with:
- Display name + avatar (Google photo)
- Total games played
- Best score ever
- Current rank (global)
- Level reached (best run)
- Badges earned (displayed as icons)
- Score history (last 10 games)

Profile URL: `yourdomain.com/profile/{uid}` — shareable

---

## 7. Leaderboard System

Four leaderboard views, switchable via tabs:
- **Daily** — resets midnight IST every day
- **Weekly** — resets Monday midnight IST
- **Monthly** — resets 1st of every month midnight IST
- **Yearly** — resets January 1st midnight IST

Top 100 shown per leaderboard. Player's own rank always shown even if outside top 100.

### Monthly Winner Reward
- Monthly #1 player receives the **"Dharma Champion"** gold badge on their profile
- Badge is permanent — even after the month ends
- Admin can see and manually override monthly winner if needed
- Future monetization: badge could unlock cosmetic skins

---

## 8. Admin Dashboard Requirements

Admin access via special login (email/password, separate from Google auth).

### Admin can:
- See all registered players (name, email, join date, games played, best score)
- See all scores with timestamp, level reached, game duration
- View daily/weekly/monthly/yearly leaderboards same as players
- Award any badge to any player manually
- Remove/ban a player
- See live active sessions count
- See total games played today / this week / this month
- Export player data as CSV
- Manually set monthly winner

---

## 9. What Makes This Sellable

1. **Zero ongoing cost** — Firebase free tier covers prototype completely
2. **Real-time social** — leaderboard updates live as players submit scores
3. **Retention loop** — daily leaderboard resets = reason to play every day
4. **Badge prestige** — monthly champion badge is rare and permanent
5. **Admin control** — owner can manage everything without touching code
6. **Monetization ready** — add paid lives, cosmetic astras, ad removal with minimal code change
7. **Story authentic** — enemies in correct Ramayana order builds cultural connection
8. **Shareable profiles** — organic growth via profile sharing

---

## 10. Success Metrics for Prototype

| Metric | Target |
|---|---|
| Concurrent users supported | 200 |
| Game load time | < 3 seconds |
| Frame rate | 60fps |
| Level 1 completion rate | > 80% |
| Level 10 completion rate | > 15% (intentionally hard) |
| Daily return rate | > 30% (leaderboard drives this) |
| Monthly cost | $0 (Firebase free tier) |
