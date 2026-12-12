// ===== progress.js — Progress Page (Backend-connected) =====

const BADGES_CONFIG = [
  {id:'first_lesson',      icon:'🎯', name:'First Step',      desc:'Completed first lesson'},
  {id:'five_lessons',      icon:'⭐', name:'High Five',       desc:'Completed 5 lessons'},
  {id:'ten_lessons',       icon:'🏆', name:'Perfect 10',      desc:'Completed 10 lessons'},
  {id:'twenty_lessons',    icon:'🔥', name:'On Fire',         desc:'Completed 20 lessons'},
  {id:'thirty_lessons',    icon:'👑', name:'Grand Master',    desc:'Completed all 30 lessons'},
  {id:'xp_100',            icon:'✨', name:'Getting Started', desc:'Earned 100 XP'},
  {id:'xp_500',            icon:'⚡', name:'XP Champ',        desc:'Earned 500 XP'},
  {id:'xp_1000',           icon:'💎', name:'XP Legend',       desc:'Earned 1000 XP'},
  {id:'streak_7',          icon:'🔥', name:'Week Warrior',    desc:'7 day streak'},
  {id:'streak_30',         icon:'🌟', name:'Month Master',    desc:'30 day streak'},
  {id:'first_translation', icon:'🌐', name:'First Words',     desc:'Used translation for the first time'},
  {id:'words_100',         icon:'📖', name:'Word Collector',  desc:'Learned 100 words'},
  {id:'words_500',         icon:'📚', name:'Vocabulary Master',desc:'Learned 500 words'},
  {id:'ai_explorer',       icon:'🤖', name:'AI Explorer',     desc:'Asked the AI 20 questions'},
  {id:'quiz_master',       icon:'🎯', name:'Quiz Master',     desc:'Completed 10 quizzes'},
  {id:'pronunciation_master',icon:'🔊',name:'Pronunciation Pro',desc:'Used pronunciation 20 times'},
  {id:'language_explorer', icon:'🌍', name:'Polyglot',        desc:'Explored 3+ languages'},
  {id:'certificate_holder',icon:'📜', name:'Certified',       desc:'Earned a certificate'},
];

let currentProgress = null;

async function initProgressPage() {
  await loadUserProfile();
  currentProgress = await fetchProgress();
  renderProgress(currentProgress);
}

async function loadUserProfile() {
  const card = document.getElementById('profileCard');
  if (!card || typeof Auth === 'undefined') return;
  try {
    const res = await Auth.me();
    if (res && res.success && res.data) {
      const u = res.data;
      localStorage.setItem('indiclearn_user', JSON.stringify(u));
      const avEl = document.getElementById('profileAvatar');
      const nameEl = document.getElementById('profileUsername');
      const emailEl = document.getElementById('profileEmail');
      const langEl = document.getElementById('profileLang');
      if (avEl) avEl.textContent = u.avatar || '😊';
      if (nameEl) nameEl.textContent = u.username || 'Learner';
      if (emailEl) emailEl.textContent = u.email || '';
      if (langEl) langEl.textContent = 'Learning ' + (u.language || getSelectedLang());
      await populateProfileEditForm(u);
      card.style.display = 'flex';
    }
  } catch (e) {
    console.warn('Could not load user profile:', e);
  }
}

async function populateProfileEditForm(u) {
  const userIn = document.getElementById('editUsername');
  const langSel = document.getElementById('editLanguage');
  const avSel = document.getElementById('editAvatar');
  if (userIn) userIn.value = u.username || '';
  if (avSel) avSel.value = u.avatar || '😊';
  if (langSel && typeof loadLanguages === 'function') {
    const langs = await loadLanguages();
    langSel.innerHTML = langs.map(l =>
      `<option value="${l.name}" ${l.name === (u.language || 'Hindi') ? 'selected' : ''}>${l.emoji || ''} ${l.name}</option>`
    ).join('');
  }
}

function toggleProfileEdit() {
  const form = document.getElementById('profileEditForm');
  if (!form) return;
  form.style.display = form.style.display === 'none' ? 'block' : 'none';
}

async function saveUserProfile(e) {
  e.preventDefault();
  const btn = document.getElementById('saveProfileBtn');
  const username = document.getElementById('editUsername')?.value.trim();
  const language = document.getElementById('editLanguage')?.value;
  const avatar = document.getElementById('editAvatar')?.value;
  if (!username) {
    showToast('Username cannot be empty');
    return;
  }
  if (btn) { btn.disabled = true; btn.textContent = 'Saving...'; }
  try {
    const res = await Auth.updateProfile({ username, language, avatar });
    if (res && res.success && res.data) {
      localStorage.setItem('indiclearn_user', JSON.stringify(res.data));
      if (res.data.language) setSelectedLang(res.data.language);
      await loadUserProfile();
      toggleProfileEdit();
      showToast('✅ Profile updated!');
    } else {
      showToast('❌ ' + (res?.message || 'Could not update profile'));
    }
  } catch (err) {
    showToast('❌ Network error updating profile');
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '💾 Save Profile'; }
  }
}

async function fetchProgress() {
  if (typeof ProgressAPI !== 'undefined') {
    const res = await ProgressAPI.get();
    if (res && res.success) return normalizeBackendProgress(res.data);
    console.warn('Progress API failed, falling back to localStorage:', res?.message);
  }
  return normalizeLocalProgress(getProgress());
}

// Backend lesson_key comes as "Language:id" (e.g. "Tamil:b1").
// Split it so the UI can show which language each lesson belongs to.
function normalizeBackendProgress(d) {
  return {
    xp:            d.xp || 0,
    completed:     (d.completedLessons || []).map(key => {
      if (typeof key === 'string' && key.includes(':')) {
        const [lang, id] = key.split(':');
        return { lang, id };
      }
      return { lang: 'Unknown', id: key };
    }),
    streak:        d.streak || 0,
    langs:         (d.languagesExplored || []).length,
    badges:        d.badges || [],
    weeklyXP:      d.weeklyXP || [0,0,0,0,0,0,0],
    quizAccuracy:  d.quizAccuracy || 0,
    wordsLearned:  d.wordsLearned || 0,
    aiQuestions:   d.aiQuestions || 0,
    translations:  d.translationsCount || 0,
    pronunciations:d.pronunciationsCount || 0,
    certificates:  d.certificatesCount || 0,
  };
}

// localStorage stores completedLessons as { "Tamil": [...], "Hindi": [...] }
function normalizeLocalProgress(p) {
  return {
    xp:            p.xp || 0,
    completed:     getAllCompletedLessonsWithLang(),
    streak:        p.streak || 0,
    langs:         getLanguagesExplored().length,
    badges:        p.badges || [],
    weeklyXP:      p.weeklyXP || [0,0,0,0,0,0,0],
    quizAccuracy:  0,
    wordsLearned:  0,
    aiQuestions:   0,
    translations:  0,
    pronunciations:0,
    certificates:  Object.keys(p.certificates || {}).length,
  };
}

function renderProgress(p) {
  const completed = p.completed; // array of {lang, id}
  const xp = p.xp;

  setValue('stat-xp', xp + ' XP');
  setValue('stat-lessons', completed.length + '/30');
  setValue('stat-streak', p.streak + ' days');
  setValue('stat-langs', p.langs);
  setValue('stat-beginner', completed.filter(c=>c.id.startsWith('b')).length + '/10');
  setValue('stat-intermediate', completed.filter(c=>c.id.startsWith('i')).length + '/10');
  setValue('stat-advanced', completed.filter(c=>c.id.startsWith('a')).length + '/10');

  const pct = Math.min(Math.round((completed.length/30)*100), 100);
  setValue('overall-pct', pct + '%');
  const bar = document.getElementById('overall-bar');
  if (bar) bar.style.width = pct + '%';

  renderWeeklyChart(p.weeklyXP);
  renderBadges(p.badges);
  renderCertificates();
  renderCompletedLessons(completed);
}

function renderCertificates() {
  const container = document.getElementById('certificates-list');
  if (!container) return;
  const langs = (typeof getCompletedLanguages === 'function') ? getCompletedLanguages() : [];
  if (!langs.length) {
    container.innerHTML = '<p style="color:var(--muted);font-size:.88rem;">Complete all 30 lessons in a language to unlock its certificate.</p>';
    return;
  }
  container.innerHTML = langs.map(lang => `
    <div style="display:flex;align-items:center;gap:12px;padding:12px 14px;background:var(--bg);border-radius:10px;border:1px solid var(--border);flex-wrap:wrap;">
      <span style="font-size:1.3rem;">📜</span>
      <span style="font-weight:600;color:var(--text);">${lang}</span>
      <span style="margin-left:auto;font-size:.72rem;color:#10B981;font-weight:700;">30/30 Complete</span>
      <button class="btn btn-primary" style="padding:6px 14px;font-size:.8rem;" onclick="openCertificateModal('${lang.replace(/'/g, "\\'")}')">View Certificate</button>
    </div>`).join('');
}

function setValue(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

function renderWeeklyChart(weeklyXP) {
  const chart = document.getElementById('weekly-chart');
  if (!chart) return;
  const days = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const max = Math.max(...weeklyXP, 1);
  chart.innerHTML = weeklyXP.map((xp, i) => {
    const pct = Math.round((xp/max)*100);
    const today = new Date().getDay();
    return `<div style="display:flex;flex-direction:column;align-items:center;gap:6px;flex:1;">
      <div style="font-size:.72rem;color:var(--muted);font-weight:600;">${xp > 0 ? xp+'⚡' : ''}</div>
      <div style="width:100%;border-radius:6px 6px 0 0;background:${i===today?'var(--primary)':'#E5E7EB'};height:${Math.max(pct,4)}px;max-height:80px;transition:height .4s;"></div>
      <div style="font-size:.72rem;color:${i===today?'var(--primary)':'var(--muted)'};font-weight:${i===today?'700':'500'}">${days[i]}</div>
    </div>`;
  }).join('');
}

function renderBadges(earned) {
  const grid = document.getElementById('badges-grid');
  if (!grid) return;
  grid.innerHTML = BADGES_CONFIG.map(b => {
    const has = earned.includes(b.id);
    return `<div class="badge-item" style="opacity:${has?1:.35};${has?'border-color:var(--primary);':''} ">
      <div class="badge-icon">${b.icon}</div>
      <div>
        <div class="badge-name">${b.name}</div>
        <div class="badge-desc">${b.desc}</div>
      </div>
      ${has ? '<span style="margin-left:auto;font-size:.7rem;background:#D1FAE5;color:#065F46;padding:2px 8px;border-radius:10px;font-weight:700;">Earned</span>' : ''}
    </div>`;
  }).join('');
}

function renderCompletedLessons(completed) {
  const list = document.getElementById('completed-list');
  if (!list) return;
  if (!completed.length) {
    list.innerHTML = '<p style="color:var(--muted);font-size:.88rem;">No lessons completed yet. <a href="/learn" style="color:var(--primary);font-weight:700;">Start learning! →</a></p>';
    return;
  }
  const LESSON_NAMES = {
    b1:'Greetings & Hello',b2:'Thank You & Sorry',b3:'Yes, No & Basics',b4:'Family Members',b5:'Numbers 1–10',
    b6:'Colors',b7:'Food & Drinks',b8:'Body Parts',b9:'Common Phrases',b10:'Introducing Yourself',
    i1:'Daily Routines',i2:'Asking Questions',i3:'Time & Days',i4:'Shopping & Market',i5:'Travel & Directions',
    i6:'Verbs & Actions',i7:'Adjectives',i8:'Weather & Seasons',i9:'Emotions & Feelings',i10:'Story Telling',
    a1:'Complex Sentences',a2:'Formal Language',a3:'Idioms & Proverbs',a4:'Literature Basics',a5:'News & Media',
    a6:'Business Language',a7:'Poetry & Songs',a8:'Debate & Discussion',a9:'Cultural Context',a10:'Fluency Challenge',
  };
  const LEVEL_COLOR = {b:'#10B981',i:'#F59E0B',a:'#7C3AED'};

  const sorted = [...completed].sort((x,y) => x.lang.localeCompare(y.lang));

  list.innerHTML = sorted.map(({lang, id}) => `
    <div style="display:flex;align-items:center;gap:10px;padding:10px 14px;background:var(--bg);border-radius:10px;border:1px solid var(--border);flex-wrap:wrap;">
      <span style="width:10px;height:10px;border-radius:50%;background:${LEVEL_COLOR[id[0]]||'#10B981'};flex-shrink:0;"></span>
      <span style="font-size:.85rem;font-weight:600;color:var(--text);">${LESSON_NAMES[id]||id}</span>
      <span style="font-size:.7rem;background:#EDE9FE;color:#5B21B6;padding:2px 8px;border-radius:10px;font-weight:700;">${lang}</span>
      <span style="margin-left:auto;font-size:.72rem;color:var(--muted);">${id[0]==='b'?'Beginner':id[0]==='i'?'Intermediate':'Advanced'}</span>
      <span style="color:#10B981;font-size:.9rem;">✅</span>
    </div>`).join('');
}

async function resetProgress() {
  if (!confirm('Reset all progress? This cannot be undone!')) return;

  if (typeof Auth !== 'undefined' && Auth.isLoggedIn()) {
    try {
      const res = await ProgressAPI.reset();
      if (!res || !res.success) {
        showToast('❌ ' + (res && res.message ? res.message : 'Could not reset progress on server. Please try again.'));
        return;
      }
    } catch (err) {
      showToast('❌ Could not reach server. Please check your connection and try again.');
      return;
    }
  }
  localStorage.removeItem('indiclearn_progress');
  localStorage.removeItem('vocabHistory');
  showToast('Progress reset!');
  setTimeout(() => initProgressPage(), 300);
}

document.addEventListener('DOMContentLoaded', initProgressPage);