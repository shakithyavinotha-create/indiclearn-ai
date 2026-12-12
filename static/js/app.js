// ===== app.js — IndicLearn AI Core Utilities (FIXED: language-aware progress) =====

// ---- Progress Storage ----
function getProgress() {
  try {
    return JSON.parse(localStorage.getItem('indiclearn_progress') || '{}');
  } catch(e) { return {}; }
}

function saveProgress(p) {
  try { localStorage.setItem('indiclearn_progress', JSON.stringify(p)); } catch(e) {}
}

// ---- Language Preference ----
function getSelectedLang() {
  try {
    const params = new URLSearchParams(window.location.search);
    const urlLang = (params.get('lang') || '').trim();
    if (urlLang) {
      localStorage.setItem('indiclearn_lang', urlLang);
      return urlLang;
    }
  } catch (e) {}
  return localStorage.getItem('indiclearn_lang') || 'Hindi';
}

function setSelectedLang(name) {
  localStorage.setItem('indiclearn_lang', name);
}

// ---- Language-aware completed-lesson helpers ----
// completedLessons is stored as { "Tamil": ["1","2"], "Hindi": ["3"] }
// instead of a flat array shared across every language.

function _migrateCompletedLessonsIfNeeded(p) {
  // Old format was a flat array shared by all languages. Migrate it into
  // the currently selected language's bucket so nobody loses progress.
  if (Array.isArray(p.completedLessons)) {
    const oldArr = p.completedLessons;
    p.completedLessons = {};
    p.completedLessons[getSelectedLang()] = oldArr;
    saveProgress(p);
  }
  if (!p.completedLessons || typeof p.completedLessons !== 'object') {
    p.completedLessons = {};
  }
  return p;
}

function getCompletedLessons(lang) {
  let p = getProgress();
  p = _migrateCompletedLessonsIfNeeded(p);
  return p.completedLessons[lang] || [];
}

function addCompletedLesson(lang, lessonId) {
  let p = getProgress();
  p = _migrateCompletedLessonsIfNeeded(p);
  if (!p.completedLessons[lang]) p.completedLessons[lang] = [];
  if (!p.completedLessons[lang].includes(lessonId)) {
    p.completedLessons[lang].push(lessonId);
  }
  saveProgress(p);
  return p;
}

function isLessonCompleted(lang, lessonId) {
  return getCompletedLessons(lang).includes(lessonId);
}

// ---- NEW: Cross-language helpers (fixes Progress page showing 0s) ----
// Progress page needs a flat de-duplicated list of all completed lessons
// across every language, plus the list of languages actually explored.

function getAllCompletedLessons() {
  let p = getProgress();
  p = _migrateCompletedLessonsIfNeeded(p);
  const all = new Set();
  Object.values(p.completedLessons).forEach(arr => arr.forEach(id => all.add(id)));
  return Array.from(all);
}

function getLanguagesExplored() {
  let p = getProgress();
  p = _migrateCompletedLessonsIfNeeded(p);
  return Object.keys(p.completedLessons).filter(lang => (p.completedLessons[lang] || []).length > 0);
}

// ---- Load Languages (API + rich metadata, no 404 JSON fetch) ----
let _langsCache = null;
async function loadLanguages() {
  if (_langsCache) return _langsCache;
  const base = getFallbackLanguages();
  try {
    const res = await fetch('/api/languages');
    if (res.ok) {
      const json = await res.json();
      if (json.success && Array.isArray(json.data) && json.data.length) {
        const byName = new Map(base.map(l => [l.name, l]));
        _langsCache = json.data.map(dbLang => {
          const meta = byName.get(dbLang.name) || {};
          return {
            ...meta,
            ...dbLang,
            greetings: meta.greetings || [],
            vocabulary: meta.vocabulary || [],
            quiz: meta.quiz || []
          };
        });
        return _langsCache;
      }
    }
  } catch (e) {
    console.warn('API /api/languages unavailable, using local language catalog');
  }
  _langsCache = base;
  return _langsCache;
}

// ---- Fallback language list (minimal, AI fills words) ----
function getFallbackLanguages() {
  return [
    {id:1, name:'Tamil',     native:'தமிழ்',   region:'Tamil Nadu',       speakers:'80 Million',  difficulty:'Intermediate', color:'#9C27B0', emoji:'☀️', greetings:[{word:'வணக்கம்',transliteration:'Vanakkam',meaning:'Hello'},{word:'நன்றி',transliteration:'Nandri',meaning:'Thank You'}], vocabulary:[{word:'அம்மா',transliteration:'Amma',meaning:'Mother'},{word:'தண்ணீர்',transliteration:'Thanneer',meaning:'Water'}], quiz:[]},
    {id:2, name:'Hindi',     native:'हिन्दी',   region:'North India',      speakers:'600 Million', difficulty:'Beginner',     color:'#FF6B35', emoji:'🔶', greetings:[{word:'नमस्ते',transliteration:'Namaste',meaning:'Hello'},{word:'धन्यवाद',transliteration:'Dhanyavaad',meaning:'Thank You'}], vocabulary:[{word:'माँ',transliteration:'Maa',meaning:'Mother'},{word:'पानी',transliteration:'Paani',meaning:'Water'}], quiz:[]},
    {id:3, name:'Telugu',    native:'తెలుగు',   region:'Andhra Pradesh',   speakers:'82 Million',  difficulty:'Intermediate', color:'#2196F3', emoji:'💎', greetings:[{word:'నమస్కారం',transliteration:'Namaskaram',meaning:'Hello'}], vocabulary:[{word:'అమ్మ',transliteration:'Amma',meaning:'Mother'}], quiz:[]},
    {id:4, name:'Kannada',   native:'ಕನ್ನಡ',   region:'Karnataka',        speakers:'43 Million',  difficulty:'Intermediate', color:'#F44336', emoji:'🌺', greetings:[{word:'ನಮಸ್ಕಾರ',transliteration:'Namaskara',meaning:'Hello'}], vocabulary:[{word:'ಅಮ್ಮ',transliteration:'Amma',meaning:'Mother'}], quiz:[]},
    {id:5, name:'Malayalam', native:'മലയാളം',  region:'Kerala',           speakers:'38 Million',  difficulty:'Challenging',  color:'#009688', emoji:'🌴', greetings:[{word:'നമസ്കാരം',transliteration:'Namaskaram',meaning:'Hello'}], vocabulary:[{word:'അമ്മ',transliteration:'Amma',meaning:'Mother'}], quiz:[]},
    {id:6, name:'Bengali',   native:'বাংলা',    region:'West Bengal',      speakers:'230 Million', difficulty:'Intermediate', color:'#4CAF50', emoji:'🌸', greetings:[{word:'নমস্কার',transliteration:'Namaskar',meaning:'Hello'}], vocabulary:[{word:'মা',transliteration:'Maa',meaning:'Mother'}], quiz:[]},
    {id:7, name:'Marathi',   native:'मराठी',    region:'Maharashtra',      speakers:'83 Million',  difficulty:'Beginner',     color:'#FF9800', emoji:'⚔️', greetings:[{word:'नमस्कार',transliteration:'Namaskar',meaning:'Hello'}], vocabulary:[{word:'आई',transliteration:'Aai',meaning:'Mother'}], quiz:[]},
    {id:8, name:'Gujarati',  native:'ગુજરાતી', region:'Gujarat',           speakers:'56 Million',  difficulty:'Intermediate', color:'#00BCD4', emoji:'🪔', greetings:[{word:'નમસ્તે',transliteration:'Namaste',meaning:'Hello'}], vocabulary:[{word:'માં',transliteration:'Maa',meaning:'Mother'}], quiz:[]},
    {id:9, name:'Punjabi',   native:'ਪੰਜਾਬੀ',  region:'Punjab',            speakers:'33 Million',  difficulty:'Beginner',     color:'#FF5722', emoji:'🌾', greetings:[{word:'ਸਤ ਸ੍ਰੀ ਅਕਾਲ',transliteration:'Sat Sri Akaal',meaning:'Hello'}], vocabulary:[{word:'ਮਾਂ',transliteration:'Maan',meaning:'Mother'}], quiz:[]},
    {id:10,name:'Odia',      native:'ଓଡ଼ିଆ',   region:'Odisha',           speakers:'37 Million',  difficulty:'Intermediate', color:'#8BC34A', emoji:'🎭', greetings:[{word:'ନମସ୍କାର',transliteration:'Namaskar',meaning:'Hello'}], vocabulary:[{word:'ମା',transliteration:'Maa',meaning:'Mother'}], quiz:[]},
    {id:11,name:'Assamese',  native:'অসমীয়া',  region:'Assam',            speakers:'23 Million',  difficulty:'Intermediate', color:'#607D8B', emoji:'🦚', greetings:[{word:'নমস্কাৰ',transliteration:'Namaskar',meaning:'Hello'}], vocabulary:[{word:'মা',transliteration:'Maa',meaning:'Mother'}], quiz:[]},
    {id:12,name:'Urdu',      native:'اردو',     region:'UP, Hyderabad',    speakers:'51 Million',  difficulty:'Beginner',     color:'#3F51B5', emoji:'🌙', greetings:[{word:'آداب',transliteration:'Adaab',meaning:'Hello'}], vocabulary:[{word:'ماں',transliteration:'Maa',meaning:'Mother'}], quiz:[]},
    {id:13,name:'Sanskrit',  native:'संस्कृत', region:'Pan India',         speakers:'24K+',        difficulty:'Expert',       color:'#FFC107', emoji:'🕉️', greetings:[{word:'नमस्ते',transliteration:'Namaste',meaning:'Hello'}], vocabulary:[{word:'माता',transliteration:'Maata',meaning:'Mother'}], quiz:[]},
    {id:14,name:'Konkani',   native:'कोंकणी', region:'Goa',                speakers:'7.4 Million', difficulty:'Intermediate', color:'#00897B', emoji:'🏖️', greetings:[{word:'देव बरें करूं',transliteration:'Dev Borem Korum',meaning:'Hello'}], vocabulary:[{word:'आवय',transliteration:'Aavay',meaning:'Mother'}], quiz:[]},
    {id:15,name:'Manipuri',  native:'মৈতৈ',    region:'Manipur',          speakers:'1.8 Million', difficulty:'Expert',       color:'#AB47BC', emoji:'💃', greetings:[{word:'খুরুমজরি',transliteration:'Khurumjari',meaning:'Hello'}], vocabulary:[{word:'এমা',transliteration:'Ema',meaning:'Mother'}], quiz:[]},
    {id:16,name:'Nepali',    native:'नेपाली',  region:'Sikkim, Darjeeling',speakers:'16 Million',  difficulty:'Beginner',     color:'#43A047', emoji:'🗻', greetings:[{word:'नमस्ते',transliteration:'Namaste',meaning:'Hello'}], vocabulary:[{word:'आमा',transliteration:'Aama',meaning:'Mother'}], quiz:[]},
    {id:17,name:'Kashmiri',  native:'كٲشُر',   region:'Jammu & Kashmir',  speakers:'7 Million',   difficulty:'Challenging',  color:'#E91E63', emoji:'❄️', greetings:[{word:'آداب',transliteration:'Adaab',meaning:'Hello'}], vocabulary:[{word:'مول',transliteration:'Mol',meaning:'Mother'}], quiz:[]},
    {id:18,name:'Sindhi',    native:'سنڌي',    region:'Sindh, Gujarat',   speakers:'32 Million',  difficulty:'Intermediate', color:'#FF6F00', emoji:'🌅', greetings:[{word:'جي آيا',transliteration:'Ji Aaya',meaning:'Hello'}], vocabulary:[{word:'ماءُ',transliteration:'Maau',meaning:'Mother'}], quiz:[]},
    {id:19,name:'Maithili',  native:'मैथिली', region:'Bihar, Nepal',      speakers:'13.6 Million',difficulty:'Beginner',     color:'#795548', emoji:'🌻', greetings:[{word:'प्रणाम',transliteration:'Pranaam',meaning:'Hello'}], vocabulary:[{word:'माय',transliteration:'Maay',meaning:'Mother'}], quiz:[]},
    {id:20,name:'Dogri',     native:'डोगरी',  region:'Jammu',             speakers:'2.6 Million', difficulty:'Intermediate', color:'#EF6C00', emoji:'🎵', greetings:[{word:'नमस्ते',transliteration:'Namaste',meaning:'Hello'}], vocabulary:[{word:'माँ',transliteration:'Maa',meaning:'Mother'}], quiz:[]},
    {id:21,name:'Santali',   native:'ᱥᱟᱱᱛᱟᱲᱤ',region:'Jharkhand',       speakers:'7.6 Million', difficulty:'Expert',       color:'#26A69A', emoji:'🍃', greetings:[{word:'ᱡᱚᱦᱟᱨ',transliteration:'Johar',meaning:'Hello'}], vocabulary:[{word:'ᱮᱝᱜᱟ',transliteration:'Enga',meaning:'Mother'}], quiz:[]},
    {id:22,name:'Bodo',      native:'बड़ो',   region:'Assam (BTAD)',      speakers:'1.4 Million', difficulty:'Expert',       color:'#5C6BC0', emoji:'🦋', greetings:[{word:'नमस्कार',transliteration:'Namaskar',meaning:'Hello'}], vocabulary:[{word:'आमा',transliteration:'Aama',meaning:'Mother'}], quiz:[]}
  ];
}

// ---- Toast Notification ----
function showToast(msg, duration = 3000) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), duration);
}

// ---- Speech ----
function speak(text) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.rate = 0.85;
  window.speechSynthesis.speak(u);
}

// ---- Modal helpers ----
function openModal(id) {
  const m = document.getElementById(id);
  if (!m) return;
  m.style.display = 'flex';
  requestAnimationFrame(() => m.classList.add('open'));
}

function closeModal(id) {
  const m = document.getElementById(id);
  if (!m) return;
  m.classList.remove('open');
  setTimeout(() => { m.style.display = 'none'; }, 300);
}

// ---- Confetti ----
function triggerConfetti() {
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:9999;';
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  canvas.width  = window.innerWidth;
  canvas.height = window.innerHeight;

  const pieces = Array.from({length: 80}, () => ({
    x: Math.random() * canvas.width,
    y: -10,
    r: Math.random() * 6 + 4,
    d: Math.random() * 80 + 20,
    color: ['#FF6B35','#10B981','#F59E0B','#7C3AED','#EF4444','#3B82F6'][Math.floor(Math.random()*6)],
    tilt: Math.random() * 10 - 5,
    tiltAngle: 0,
    tiltAngleIncr: Math.random() * 0.07 + 0.05
  }));

  let frame;
  let opacity = 1;

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    pieces.forEach(p => {
      ctx.globalAlpha = opacity;
      ctx.beginPath();
      ctx.lineWidth = p.r;
      ctx.strokeStyle = p.color;
      ctx.moveTo(p.x + p.tilt + p.r / 3, p.y);
      ctx.lineTo(p.x + p.tilt, p.y + p.tilt + p.r / 5);
      ctx.stroke();
      p.tiltAngle += p.tiltAngleIncr;
      p.y += (Math.cos(p.d) + 1.5);
      p.tilt = Math.sin(p.tiltAngle) * 12;
    });
    opacity -= 0.005;
    if (opacity > 0) frame = requestAnimationFrame(draw);
    else { cancelAnimationFrame(frame); canvas.remove(); }
  }
  draw();
}

// ---- Badge Check ----
// FIXED: badges are tracked globally across ALL languages now, using
// getAllCompletedLessons() instead of only the currently selected language.
function checkBadges() {
  const p = getProgress();
  const completed = getAllCompletedLessons().length;
  const badges = p.badges || [];

  const newBadges = [];
  if (completed >= 1  && !badges.includes('first_lesson'))  newBadges.push({id:'first_lesson',  name:'🎯 First Step',    desc:'Completed your first lesson!'});
  if (completed >= 5  && !badges.includes('five_lessons'))  newBadges.push({id:'five_lessons',  name:'⭐ High Five',     desc:'Completed 5 lessons!'});
  if (completed >= 10 && !badges.includes('ten_lessons'))   newBadges.push({id:'ten_lessons',   name:'🏆 Perfect 10',    desc:'Completed 10 lessons!'});
  if (completed >= 20 && !badges.includes('twenty_lessons'))newBadges.push({id:'twenty_lessons',name:'🔥 On Fire',       desc:'Completed 20 lessons!'});
  if (completed >= 30 && !badges.includes('all_lessons'))   newBadges.push({id:'all_lessons',   name:'👑 Grand Master',  desc:'Completed all 30 lessons!'});
  if ((p.xp||0) >= 500 && !badges.includes('xp_500'))      newBadges.push({id:'xp_500',        name:'⚡ XP Champ',      desc:'Earned 500 XP!'});

  // NEW: language & certificate badges (uses cross-language helpers above)
  const langsExplored = getLanguagesExplored().length;
  if (langsExplored >= 3 && !badges.includes('language_explorer')) newBadges.push({id:'language_explorer', name:'🌍 Polyglot', desc:'Explored 3+ languages!'});

  const certCount = Object.keys(p.certificates || {}).length;
  if (certCount >= 1 && !badges.includes('certificate_holder')) newBadges.push({id:'certificate_holder', name:'📜 Certified', desc:'Earned a certificate!'});

  if (newBadges.length) {
    newBadges.forEach(b => {
      badges.push(b.id);
      setTimeout(() => showToast('🏅 Badge unlocked: ' + b.name), 1000);
    });
    p.badges = badges;
    saveProgress(p);
  }
}
function getAllCompletedLessonsWithLang() {
  let p = getProgress();
  p = _migrateCompletedLessonsIfNeeded(p);
  const result = [];
  Object.entries(p.completedLessons).forEach(([lang, arr]) => {
    arr.forEach(id => result.push({ lang, id }));
  });
  return result;
}