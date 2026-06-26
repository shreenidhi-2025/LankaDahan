/* ════════════════════════════════════════════════════════════
   firebase.js — Ram: Dharma's Last Stand
   Firebase v9 compat initialization + data access layer.

   Firestore collections (schema reference):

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
   ════════════════════════════════════════════════════════════ */

const firebaseConfig = {
  apiKey: "AIzaSyBG3WsyR2xehyJhLcb6eI3YdlBBDjCZq-g",
  authDomain: "ram-dharma.firebaseapp.com",
  projectId: "ram-dharma",
  storageBucket: "ram-dharma.firebasestorage.app",
  messagingSenderId: "741903331556",
  appId: "1:741903331556:web:f4bedc8842d3dfae99fcf1"
};

// Initialize Firebase (guard against double-init across pages)
if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}

const auth = firebase.auth();
const db = firebase.firestore();

// Firestore field value helpers
const FieldValue = firebase.firestore.FieldValue;

/* ════════════════════════════════════════════════
   DATE / PERIOD HELPERS
   ════════════════════════════════════════════════ */

// YYYY-MM-DD (local date)
function getDateStr(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

// YYYY-WW (ISO week number)
function getWeekStr(d = new Date()) {
  // Copy date so we don't mutate the original
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  // ISO: Thursday determines the year
  const dayNum = (date.getUTCDay() + 6) % 7; // Mon=0..Sun=6
  date.setUTCDate(date.getUTCDate() - dayNum + 3);
  const firstThursday = new Date(Date.UTC(date.getUTCFullYear(), 0, 4));
  const firstDayNum = (firstThursday.getUTCDay() + 6) % 7;
  firstThursday.setUTCDate(firstThursday.getUTCDate() - firstDayNum + 3);
  const week =
    1 + Math.round((date - firstThursday) / (7 * 24 * 60 * 60 * 1000));
  return `${date.getUTCFullYear()}-${String(week).padStart(2, "0")}`;
}

// YYYY-MM
function getMonthStr(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

// YYYY
function getYearStr(d = new Date()) {
  return `${d.getFullYear()}`;
}

/* ════════════════════════════════════════════════
   AUTH
   ════════════════════════════════════════════════ */

function getCurrentUser() {
  return auth.currentUser;
}

async function signInWithGoogle() {
  const provider = new firebase.auth.GoogleAuthProvider();
  const result = await auth.signInWithPopup(provider);
  return result.user;
}

async function signOutUser() {
  await auth.signOut();
  window.location.href = "/auth/login.html";
}

/* ════════════════════════════════════════════════
   USER PROFILES
   ════════════════════════════════════════════════ */

async function getUserProfile(uid) {
  const doc = await db.collection("users").doc(uid).get();
  return doc.exists ? doc.data() : null;
}

async function createUserProfile(uid, data) {
  const profile = {
    uid,
    displayName: data.displayName || "",
    email: data.email || "",
    photoURL: data.photoURL || "",
    username: data.username || "",
    createdAt: FieldValue.serverTimestamp(),
    totalGames: 0,
    bestScore: 0,
    bestLevel: 0,
    badges: [],
    isAdmin: false,
    isBanned: false,
    ...data,
  };
  await db.collection("users").doc(uid).set(profile, { merge: true });
  return profile;
}

/* ════════════════════════════════════════════════
   SCORES
   ════════════════════════════════════════════════ */

async function submitScore(scoreData) {
  const user = getCurrentUser();
  if (!user) throw new Error("Not signed in");

  const now = new Date();
  const doc = {
    uid: user.uid,
    username: scoreData.username || "",
    photoURL: scoreData.photoURL || user.photoURL || "",
    score: scoreData.score || 0,
    levelReached: scoreData.levelReached || 0,
    livesRemaining: scoreData.livesRemaining || 0,
    completed: !!scoreData.completed,
    duration: scoreData.duration || 0,
    levelScores: scoreData.levelScores || [],
    timestamp: FieldValue.serverTimestamp(),
    date: getDateStr(now),
    week: getWeekStr(now),
    month: getMonthStr(now),
    year: getYearStr(now),
  };

  // 1. Add the score document
  const ref = await db.collection("scores").add(doc);

  // 2. Update the user's aggregate stats
  const userRef = db.collection("users").doc(user.uid);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(userRef);
    const data = snap.exists ? snap.data() : {};
    const update = {
      totalGames: (data.totalGames || 0) + 1,
    };
    if (doc.score > (data.bestScore || 0)) update.bestScore = doc.score;
    if (doc.levelReached > (data.bestLevel || 0))
      update.bestLevel = doc.levelReached;
    tx.set(userRef, update, { merge: true });
  });

  // 3. Leaderboard documents are maintained by query (Phase 5).
  //    Top-100 cached entries are written by the leaderboard/admin tooling.

  return ref.id;
}

async function getLeaderboard(period, limit = 100) {
  // period: 'daily' | 'weekly' | 'monthly' | 'yearly'
  const now = new Date();
  let field, value;
  switch (period) {
    case "daily":
      field = "date";
      value = getDateStr(now);
      break;
    case "weekly":
      field = "week";
      value = getWeekStr(now);
      break;
    case "monthly":
      field = "month";
      value = getMonthStr(now);
      break;
    case "yearly":
      field = "year";
      value = getYearStr(now);
      break;
    default:
      throw new Error("Unknown leaderboard period: " + period);
  }

  const snap = await db
    .collection("scores")
    .where(field, "==", value)
    .orderBy("score", "desc")
    .limit(limit)
    .get();

  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

/* ════════════════════════════════════════════════
   BADGES
   ════════════════════════════════════════════════ */

async function awardBadge(uid, badgeId) {
  await db
    .collection("users")
    .doc(uid)
    .update({
      badges: FieldValue.arrayUnion(badgeId),
    });
}

/* ════════════════════════════════════════════════
   USERNAME UNIQUENESS
   ════════════════════════════════════════════════ */

async function checkUsername(username) {
  // returns true if AVAILABLE (not taken)
  const snap = await db
    .collection("users")
    .where("username", "==", username)
    .limit(1)
    .get();
  return snap.empty;
}

// Expose on window for cross-page / module-free access
window.RamFirebase = {
  auth,
  db,
  FieldValue,
  getCurrentUser,
  signInWithGoogle,
  signOutUser,
  getUserProfile,
  createUserProfile,
  submitScore,
  getLeaderboard,
  awardBadge,
  checkUsername,
  getDateStr,
  getWeekStr,
  getMonthStr,
  getYearStr,
};
