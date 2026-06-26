/* ════════════════════════════════════════════════════════════
   admin/admin-common.js — shared admin guard + helpers.
   ════════════════════════════════════════════════════════════ */
(function () {
  const RF = window.RamFirebase;

  // Run `onReady(user, profile)` only for admins; otherwise redirect.
  function guard(onReady) {
    if (!RF) {
      console.error("RamFirebase missing");
      return;
    }
    RF.auth.onAuthStateChanged(async (user) => {
      if (!user) {
        window.location.href = "login.html";
        return;
      }
      let profile = null;
      try {
        profile = await RF.getUserProfile(user.uid);
      } catch (e) {
        console.error(e);
      }
      if (!profile || profile.isAdmin !== true) {
        alert("Unauthorized — admin access only.");
        window.location.href = "../index.html";
        return;
      }
      onReady(user, profile);
    });
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function fmtDate(ts) {
    if (!ts) return "—";
    const d = ts.toDate ? ts.toDate() : new Date(ts);
    return d.toLocaleDateString();
  }

  function fmtAgo(ts) {
    if (!ts || !ts.toMillis) return "—";
    const sec = Math.max(0, Math.floor((Date.now() - ts.toMillis()) / 1000));
    if (sec < 60) return sec + "s ago";
    if (sec < 3600) return Math.floor(sec / 60) + "m ago";
    if (sec < 86400) return Math.floor(sec / 3600) + "h ago";
    return Math.floor(sec / 86400) + "d ago";
  }

  function fmtDur(sec) {
    sec = Number(sec) || 0;
    return Math.floor(sec / 60) + "m " + String(sec % 60).padStart(2, "0") + "s";
  }

  function toCSV(rows) {
    return rows
      .map((r) =>
        r
          .map((c) => {
            const s = String(c == null ? "" : c);
            return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
          })
          .join(",")
      )
      .join("\n");
  }

  function download(filename, text) {
    const blob = new Blob([text], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  window.AdminCommon = { RF, guard, esc, fmtDate, fmtAgo, fmtDur, toCSV, download };
})();
