// ===== api.js — IndicLearn AI Frontend ↔ Flask Backend Connector =====
// Add this script to ALL HTML pages: <script src="js/api.js"></script>

// FIXED: use a relative path instead of a hardcoded 'localhost' origin.
// Previously this was 'http://localhost:5000/api', which is a DIFFERENT
// origin than 'http://127.0.0.1:5000' in the browser's eyes — so the
// login cookie got set for 'localhost' but never sent back when you
// browsed the site at '127.0.0.1', making protected pages reject you
// even right after a successful login. A relative path always matches
// whatever origin the page itself was loaded from.
const API_BASE = '/api';

// ── Token helpers ──────────────────────────────────────────────────────
function getToken()       { return localStorage.getItem('indiclearn_token') || ''; }
function setToken(t)      { localStorage.setItem('indiclearn_token', t); }
function clearToken()     { localStorage.removeItem('indiclearn_token'); }

// ── Base fetch ─────────────────────────────────────────────────────────
async function apiFetch(path, options = {}) {
  const token = getToken();
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (token) headers['Authorization'] = 'Bearer ' + token;
  try {
    const res  = await fetch(API_BASE + path, {
      ...options,
      headers,
      credentials: 'same-origin', // make sure the login cookie is sent/stored
    });
    let data;
    try {
      data = await res.json();
    } catch {
      return { success: false, message: `Server error (HTTP ${res.status})` };
    }
    return data;
  } catch (e) {
    return { success: false, message: 'Network error: ' + e.message };
  }
}

// ── AUTH ───────────────────────────────────────────────────────────────
const Auth = {
  async register(username, email, password, language = 'Hindi', avatar = '😊') {
    const res = await apiFetch('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, email, password, language, avatar })
    });
    if (res.success && res.data?.token) setToken(res.data.token);
    return res;
  },

  async login(email, password) {
    const res = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    if (res.success && res.data?.token) setToken(res.data.token);
    return res;
  },

  async me()     { return apiFetch('/auth/me'); },

  async logout() {
    try { await apiFetch('/auth/logout', { method: 'POST' }); } catch (e) {}
    clearToken();
    localStorage.removeItem('indiclearn_user');
    localStorage.removeItem('indiclearn_progress');
    localStorage.removeItem('indiclearn_lang');
    window.location.href = '/';
  },

  async updateProfile(data) {
    return apiFetch('/auth/me', { method: 'PUT', body: JSON.stringify(data) });
  },

  isLoggedIn()   { return !!getToken(); },
};

// ── LANGUAGES ──────────────────────────────────────────────────────────
const Languages = {
  async getAll(query = '', difficulty = '') {
    const params = new URLSearchParams();
    if (query)      params.set('q', query);
    if (difficulty) params.set('difficulty', difficulty);
    return apiFetch('/languages?' + params.toString());
  },

  async getOne(id)          { return apiFetch('/languages/' + id); },
  async getLessons(id, level = '') {
    const params = level ? '?level=' + level : '';
    return apiFetch('/languages/' + id + '/lessons' + params);
  },
};

// ── LESSONS ────────────────────────────────────────────────────────────
const Lessons = {
  async getOne(id)    { return apiFetch('/lessons/' + id); },
  async getWords(id)  { return apiFetch('/lessons/' + id + '/words'); },
  async getQuiz(id)   { return apiFetch('/lessons/' + id + '/quiz'); },
  async complete(id)  { return apiFetch('/lessons/' + id + '/complete', { method: 'POST' }); },
};

// ── WORDS ──────────────────────────────────────────────────────────────
const Words = {
  async search(query, lang = '') {
    const params = new URLSearchParams({ q: query });
    if (lang) params.set('lang', lang);
    return apiFetch('/words/search?' + params.toString());
  },

  async translate(word, language) {
    return apiFetch('/words/translate', {
      method: 'POST',
      body: JSON.stringify({ word, language })
    });
  },
};

// ── QUIZ ───────────────────────────────────────────────────────────────
const QuizAPI = {
  async getByLesson(lessonId)   { return apiFetch('/quiz/' + lessonId); },
  async getByLanguage(langId)   { return apiFetch('/quiz/by-language/' + langId); },

  async submit(answers, language, xpEarned) {
    return apiFetch('/quiz/submit', {
      method: 'POST',
      body: JSON.stringify({ answers, language, xp_earned: xpEarned })
    });
  },
};

// ── PROGRESS ───────────────────────────────────────────────────────────
const ProgressAPI = {
  async get()          { return apiFetch('/progress'); },
  async getDashboard() { return apiFetch('/progress/dashboard'); },

  async setCurrent(languageId, level) {
    return apiFetch('/progress/set-current', {
      method: 'POST',
      body: JSON.stringify({ language_id: languageId, level })
    });
  },

  async completeLesson(lessonKey, xp = 20) {
    return apiFetch('/progress/update', {
      method: 'POST',
      body: JSON.stringify({ lesson_key: lessonKey, xp })
    });
  },

  async addXP(xp)   {
    return apiFetch('/progress/update', {
      method: 'POST',
      body: JSON.stringify({ extra_xp: xp })
    });
  },

  async track(type, extra = {}) {
    return apiFetch('/progress/track', {
      method: 'POST',
      body: JSON.stringify({ type, ...extra })
    });
  },

  async startSession() { return apiFetch('/progress/session/start', { method: 'POST' }); },
  async endSession()   { return apiFetch('/progress/session/end', { method: 'POST' }); },

  async reset()     { return apiFetch('/progress/reset', { method: 'DELETE' }); },
};

// ── CHATBOT (Gemini-powered, via our backend) ───────────────────────────
const Chatbot = {
  async chat(message, language, history = []) {
    return apiFetch('/chatbot/chat', {
      method: 'POST',
      body: JSON.stringify({ message, language, history })
    });
  },

  async translate(word, language) {
    return apiFetch('/chatbot/translate', {
      method: 'POST',
      body: JSON.stringify({ word, language })
    });
  },
};

// ── CERTIFICATES ─────────────────────────────────────────────────────
const CertificateAPI = {
  async list()                              { return apiFetch('/certificates'); },
  async progress(languageId, level)         { return apiFetch(`/certificates/progress/${languageId}/${level}`); },
  async generate(languageId, level) {
    return apiFetch('/certificates/generate', {
      method: 'POST',
      body: JSON.stringify({ language_id: languageId, level })
    });
  },
  downloadUrl(certificateId)                { return API_BASE + '/certificates/' + certificateId + '/download'; },
};

// ── HEALTH CHECK ───────────────────────────────────────────────────────
async function checkBackend() {
  try {
    const res = await fetch(API_BASE + '/health');
    const data = await res.json();
    return data.success === true;
  } catch { return false; }
}

// ── SYNC localStorage progress → backend (on login) ──────────────────
async function syncProgressToBackend() {
  if (!Auth.isLoggedIn()) return;
  const local = JSON.parse(localStorage.getItem('indiclearn_progress') || '{}');
  if (!local.completedLessons?.length) return;

  for (const key of local.completedLessons) {
    await ProgressAPI.completeLesson(key, 0);
  }
  console.log('✅ Progress synced to backend');
}

// Auto-check backend on page load
document.addEventListener('DOMContentLoaded', async () => {
  const ok = await checkBackend();
  if (ok) {
    console.log('✅ IndicLearn Backend connected!');
  } else {
    console.warn('⚠️ Backend not running.');
  }
});

// Export for ES module use (optional)
if (typeof module !== 'undefined') {
  module.exports = { Auth, Languages, Lessons, Words, QuizAPI, ProgressAPI, Chatbot, CertificateAPI };
}