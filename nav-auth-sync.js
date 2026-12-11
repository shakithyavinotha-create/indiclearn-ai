// ===== nav-auth-sync.js — Keeps navbar Login/Logout in sync on EVERY page =====
document.addEventListener("DOMContentLoaded", function () {
  const loginBtn = document.getElementById("loginBtnNav");
  const logoutBtn = document.getElementById("logoutBtnNav");
  if (!loginBtn || !logoutBtn) return; // page has no nav auth buttons

  const user = localStorage.getItem("indiclearn_user");

  if (user) {
    loginBtn.style.display = "none";
    logoutBtn.style.display = "inline-block";
  } else {
    loginBtn.style.display = "inline-block";
    logoutBtn.style.display = "none";
  }

  logoutBtn.addEventListener("click", async function () {
    // Clear the server-side JWT cookie too, so protected page routes
    // (language/learn/quiz/progress) stop being accessible immediately —
    // not just the navbar UI.
    try {
      await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
    } catch (e) {
      // even if this fails (e.g. server down), still clear local state below
    }

    localStorage.removeItem("indiclearn_user");
    localStorage.removeItem("indiclearn_token");
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");

    // FIX: progress (completed lessons, XP, streak, badges) was never
    // being cleared on logout. Since it's stored under one global
    // localStorage key ('indiclearn_progress') rather than per-account,
    // the next person to log in on this browser would still see the
    // previous account's Beginner/Intermediate/Advanced progress. Clear
    // it here so every fresh login starts from a clean slate.
    localStorage.removeItem("indiclearn_progress");
    localStorage.removeItem("indiclearn_lang");

    alert("Logged out successfully!");
    window.location.replace("/login");
  });
});