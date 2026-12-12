// ===== nav-auth-sync.js — Navbar Login/Logout sync + Responsive Mobile Menu =====
function toggleMenu() {
  const m = document.getElementById("mobileMenu");
  if (!m) return;
  const isOpen = m.classList.toggle("open");
  m.style.display = isOpen ? "block" : "none";
  const btn = document.querySelector(".hamburger");
  if (btn) btn.setAttribute("aria-expanded", isOpen ? "true" : "false");
}

window.toggleMenu = toggleMenu;

document.addEventListener("DOMContentLoaded", function () {
  const loginBtn = document.getElementById("loginBtnNav");
  const logoutBtn = document.getElementById("logoutBtnNav");
  const mobileLoginBtn = document.getElementById("mobileLoginBtn");
  const mobileLogoutBtn = document.getElementById("mobileLogoutBtn");

  const user = localStorage.getItem("indiclearn_user");
  const isLoggedIn = Boolean(user);

  if (loginBtn && logoutBtn) {
    loginBtn.style.display = isLoggedIn ? "none" : "inline-flex";
    logoutBtn.style.display = isLoggedIn ? "inline-flex" : "none";
  }

  if (mobileLoginBtn && mobileLogoutBtn) {
    mobileLoginBtn.style.display = isLoggedIn ? "none" : "inline-flex";
    mobileLogoutBtn.style.display = isLoggedIn ? "inline-flex" : "none";
  }

  async function performLogout() {
    try {
      await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
    } catch (e) {
      // ignore network failure and clear local state anyway
    }

    localStorage.removeItem("indiclearn_user");
    localStorage.removeItem("indiclearn_token");
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("indiclearn_progress");
    localStorage.removeItem("indiclearn_lang");

    if (typeof showToast === "function") {
      showToast("Logged out successfully!");
    }
    window.location.replace("/");
  }

  if (logoutBtn) logoutBtn.addEventListener("click", performLogout);
  if (mobileLogoutBtn) mobileLogoutBtn.addEventListener("click", performLogout);

  // Close mobile menu when clicking outside or pressing Escape
  document.addEventListener("click", function (e) {
    const m = document.getElementById("mobileMenu");
    const nav = document.querySelector(".navbar");
    if (m && m.classList.contains("open") && nav && !nav.contains(e.target)) {
      m.classList.remove("open");
      m.style.display = "none";
      const btn = document.querySelector(".hamburger");
      if (btn) btn.setAttribute("aria-expanded", "false");
    }
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      const m = document.getElementById("mobileMenu");
      if (m && m.classList.contains("open")) {
        m.classList.remove("open");
        m.style.display = "none";
      }
    }
  });
});
