// ===== level-page.js — Shared logic for Level 1/2/3 pages (FIXED) =====
// Requires: lesson-data.js (loaded before this), app.js (loaded before this)
// Each level page sets window.LEVEL_KEY = 'beginner' | 'intermediate' | 'advanced' before this runs

let currentLessonData = null;
let lessonXP = 20;

function levelConfig() {
  return LEVELS_CONFIG[window.LEVEL_KEY];
}

async function initLevelPage() {
  const langName = getSelectedLang();
  const nameEl = document.getElementById('selectedLangName');
  if (nameEl) nameEl.textContent = langName;

  const cfg = levelConfig();
  const tip = document.getElementById('mayurTip');
  if (tip) tip.textContent = `Welcome to ${cfg.title}! Each lesson has 10 unique words. 🔊 Click Listen to hear pronunciation! 🎯`;

  const icon  = document.getElementById('levelIcon');
  const title = document.getElementById('levelTitle');
  const desc  = document.getElementById('levelDesc');
  if (icon)  icon.textContent  = cfg.icon;
  if (title) title.textContent = cfg.title;
  if (desc)  desc.textContent  = cfg.desc;

  const p = getProgress();
  updateXPDisplay(p);
  renderLevelLessons();
  checkLevelLocked();
}

function checkLevelLocked() {
  const langName = getSelectedLang();
  const completedForLang = getCompletedLessons(langName);
  const locked = !isLevelAccessible(window.LEVEL_KEY, completedForLang);
  const lockBanner = document.getElementById('levelLockedBanner');
  if (locked) {
    const prev = window.LEVEL_KEY === 'advanced' ? 'intermediate' : 'beginner';
    const need = levelConfig().unlockRequirement;
    const done = countCompleted(completedForLang, prev);
    if (lockBanner) {
      lockBanner.style.display = 'flex';
      lockBanner.innerHTML = `🔒 Complete ${need - done} more ${prev} lessons in ${langName} to fully unlock this level! You can still preview lessons below.`;
    }
  } else if (lockBanner) {
    lockBanner.style.display = 'none';
  }
}

function renderLevelLessons() {
  const grid = document.getElementById('lessonsGrid');
  if (!grid) return;
  const cfg = levelConfig();

  const langName = getSelectedLang();
  const completed = getCompletedLessons(langName);
  const accessible = isLevelAccessible(window.LEVEL_KEY, completed);

  const lp = document.getElementById('levelProgress');
  if (lp) lp.textContent = countCompleted(completed, window.LEVEL_KEY) + '/10';

  grid.innerHTML = cfg.lessons.map((lesson, idx) => {
    const isDone = completed.includes(lesson.id);
    const prevDone = idx === 0 || completed.includes(cfg.lessons[idx - 1].id);
    const isLocked = !accessible || (!isDone && !prevDone);
    const btnBg = isDone ? '#10B98118' : isLocked ? '#F3F4F6' : cfg.color;
    const btnColor = isDone ? '#10B981' : isLocked ? '#9CA3AF' : '#ffffff';
    const btnText = isDone ? '🔄 Review' : isLocked ? '🔒 Locked' : '▶ Start Lesson';
    return `<div class="lesson-card ${isLocked ? 'locked' : ''}">
      <div class="lesson-top" style="background:${isDone ? '#10B981' : isLocked ? '#E5E7EB' : cfg.color};"></div>
      <div class="lesson-body">
        <div class="lesson-num">Lesson ${idx + 1} · ${cfg.title}</div>
        <div class="lesson-title">${lesson.title}</div>
        <div class="lesson-meta"><span>⏱ ~5 min</span><span style="color:${isDone ? 'var(--success)' : 'var(--primary)'};">⚡ ${lesson.xp} XP</span></div>
        <div style="margin-bottom:14px;"><span class="pill ${isDone ? 'pill-green' : isLocked ? '' : 'pill-orange'}" style="${isLocked ? 'background:var(--border);color:var(--muted);' : ''}">${isDone ? '✅ Completed' : isLocked ? '🔒 Locked' : '📖 Available'}</span></div>
        <button style="width:100%;padding:11px;border-radius:10px;font-weight:700;font-size:0.9rem;border:none;cursor:${isLocked ? 'not-allowed' : 'pointer'};background:${btnBg};color:${btnColor};transition:all 0.3s;"
          onclick="${isLocked ? `showToast('🔒 Complete previous lessons first!')` : `openLevelLesson('${lesson.id}','${lesson.title.replace(/'/g, "\\'")}',${lesson.xp})`}">
          ${btnText}
        </button>
      </div>
    </div>`;
  }).join('');
}

function openLevelLesson(lessonId, title, xp) {
  currentLessonData = { id: lessonId, title, xp, level: window.LEVEL_KEY };
  lessonXP = xp;

  const numEl   = document.getElementById('modalLessonNum');
  const titleEl = document.getElementById('modalLessonTitle');
  const btnEl   = document.getElementById('completeBtn');
  const content = document.getElementById('modalContent');

  if (numEl) numEl.textContent = 'Lesson · ' + levelConfig().title.toUpperCase();
  if (titleEl) titleEl.textContent = title;

  const langName = getSelectedLang();
  const isDone = isLessonCompleted(langName, lessonId);
  if (btnEl) btnEl.textContent = isDone ? '🔄 Review Done (+' + xp + ' XP)' : '✅ Complete Lesson (+' + xp + ' XP)';

  const modal = document.getElementById('lessonModal');
  if (modal) { modal.style.display = 'flex'; modal.classList.add('open'); }

  const words = getWords(langName, lessonId);

  if (content) {
    content.innerHTML = words.map(item => `
      <div style="background:var(--bg);border-radius:14px;padding:18px;border:1px solid var(--border);text-align:center;">
        <div style="font-size:1.6rem;font-weight:700;color:var(--secondary);margin-bottom:6px;">${item.w}</div>
        <div style="font-size:0.85rem;color:var(--primary);font-weight:600;margin-bottom:2px;">${item.t}</div>
        <div style="font-size:0.8rem;color:var(--muted);margin-bottom:10px;">${item.m}</div>
        <button onclick="speakWord('${item.t.replace(/'/g, "&#39;").replace(/"/g, '&quot;')}')"
          style="background:rgba(255,107,53,0.1);border:none;color:var(--primary);padding:6px 14px;border-radius:50px;font-weight:600;font-size:0.78rem;cursor:pointer;">
          🔊 Listen
        </button>
      </div>`).join('');
  }
}

function speakWord(text) {
  if (!('speechSynthesis' in window)) { showToast('🔇 Browser audio not supported'); return; }
  window.speechSynthesis.cancel();
  const utt = new SpeechSynthesisUtterance(text);
  utt.rate = 0.8; utt.pitch = 1;
  const voices = window.speechSynthesis.getVoices();
  const langMap = { Tamil: 'ta', Hindi: 'hi', Telugu: 'te', Kannada: 'kn', Malayalam: 'ml', Bengali: 'bn', Marathi: 'mr', Gujarati: 'gu', Punjabi: 'pa', Urdu: 'ur', Nepali: 'ne', Sanskrit: 'sa' };
  const langCode = langMap[getSelectedLang()];
  if (langCode) { const v = voices.find(v => v.lang.startsWith(langCode)); if (v) utt.voice = v; }
  window.speechSynthesis.speak(utt);
  showToast('🔊 ' + text);
}

function closeLessonModal() {
  const modal = document.getElementById('lessonModal');
  if (modal) { modal.classList.remove('open'); modal.style.display = 'none'; }
}

async function completeLevelLesson() {
  if (!currentLessonData) return;
  const langName = getSelectedLang();
  const already = isLessonCompleted(langName, currentLessonData.id);

  if (!already) {
    let p = addCompletedLesson(langName, currentLessonData.id);

    p.lessonsCompleted = (p.lessonsCompleted || 0) + 1;
    p.xp = (p.xp || 0) + lessonXP;
    if (!p.weeklyXP) p.weeklyXP = [0, 0, 0, 0, 0, 0, 0];
    p.weeklyXP[new Date().getDay()] = (p.weeklyXP[new Date().getDay()] || 0) + lessonXP;
    saveProgress(p);
    showToast('🎉 Lesson complete! +' + lessonXP + ' XP!');
    typeof triggerConfetti === 'function' && triggerConfetti();

    const completedForLang = getCompletedLessons(langName);
    const beginnerDone     = countCompleted(completedForLang, 'beginner');
    const intermediateDone = countCompleted(completedForLang, 'intermediate');
    const levelLessonCount = levelConfig().lessons.length;
    const doneInThisLevel  = countCompleted(completedForLang, window.LEVEL_KEY);

    if (beginnerDone === 5) {
      setTimeout(() => showToast('🎊 Level 2 (Intermediate) unlocked!'), 1500);
    }
    if (intermediateDone === 5) {
      setTimeout(() => showToast('🎊 Level 3 (Advanced) unlocked!'), 1500);
    }

    if (doneInThisLevel === levelLessonCount) {
      showToast('🏁 Level complete! Taking you to the quiz...');
      setTimeout(() => {
        window.location.href = `/quiz?level=${window.LEVEL_KEY}&lang=${encodeURIComponent(langName)}`;
      }, 1800);
    }

    if (typeof Auth !== 'undefined' && Auth.isLoggedIn && Auth.isLoggedIn()) {
      try { await ProgressAPI.completeLesson(currentLessonData.id, lessonXP); } catch (e) {}
    }
  } else {
    showToast('✅ Already completed! Great revision!');
  }

  typeof checkBadges === 'function' && checkBadges();
  closeLessonModal();
  setTimeout(() => {
    renderLevelLessons();
    updateXPDisplay(getProgress());
    checkLevelLocked();
  }, 200);
}

function updateXPDisplay(p) {
  const xpEl = document.getElementById('xpDisplay');
  const streakEl = document.getElementById('streakDisplay');
  const lessonsEl = document.getElementById('lessonsDisplay');
  const pctEl = document.getElementById('progressPct');
  const barEl = document.getElementById('overallProgress');
  if (xpEl) xpEl.textContent = (p.xp || 0) + ' XP';
  if (streakEl) streakEl.textContent = p.streak || 0;
  if (lessonsEl) lessonsEl.textContent = p.lessonsCompleted || 0;
  const pct = Math.min(Math.round(((p.lessonsCompleted || 0) / 30) * 100), 100);
  if (pctEl) pctEl.textContent = pct + '%';
  if (barEl) barEl.style.width = pct + '%';
}

document.addEventListener('DOMContentLoaded', () => {
  initLevelPage();
  const modal = document.getElementById('lessonModal');
  if (modal) modal.addEventListener('click', function (e) { if (e.target === this) closeLessonModal(); });
  if ('speechSynthesis' in window) window.speechSynthesis.getVoices();
});