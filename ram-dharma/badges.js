/* ════════════════════════════════════════════════════════════
   badges.js — shared badge definitions (used by profile, admin,
   leaderboard). Exposes window.BADGES.
   ════════════════════════════════════════════════════════════ */
const BADGES = {
  first_kill:      { id: "first_kill",      name: "First Kill",        icon: "🏹", desc: "Complete Level 1" },
  reach_level_5:   { id: "reach_level_5",   name: "Halfway There",     icon: "⚔️", desc: "Reach Level 5" },
  lanka_bane:      { id: "lanka_bane",      name: "Lanka's Bane",      icon: "🔥", desc: "Complete all 10 levels" },
  flawless_level:  { id: "flawless_level",  name: "Flawless",          icon: "⚡", desc: "Complete a level without taking damage" },
  speedrunner:     { id: "speedrunner",     name: "Speedrunner",       icon: "💨", desc: "Beat par time on 5 levels" },
  combo_master:    { id: "combo_master",    name: "Combo Master",      icon: "✨", desc: "Reach 15x combo" },
  undying:         { id: "undying",         name: "Undying",           icon: "❤️", desc: "Finish the game with 5 lives" },
  weekly_champion: { id: "weekly_champion", name: "Weekly Champion",   icon: "👑", desc: "#1 on the weekly leaderboard" },
  monthly_legend:  { id: "monthly_legend",  name: "Monthly Legend",    icon: "🌟", desc: "#1 on the monthly leaderboard", rare: true },
  dharma_champion: { id: "dharma_champion", name: "Dharma's Champion", icon: "💎", desc: "#1 on the yearly leaderboard", ultraRare: true },
};

// Display order on profiles
const BADGE_ORDER = [
  "first_kill",
  "reach_level_5",
  "lanka_bane",
  "flawless_level",
  "speedrunner",
  "combo_master",
  "undying",
  "weekly_champion",
  "monthly_legend",
  "dharma_champion",
];

if (typeof window !== "undefined") {
  window.BADGES = BADGES;
  window.BADGE_ORDER = BADGE_ORDER;
}
