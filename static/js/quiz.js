// ===== quiz.js — Quiz Page (Multi-type + Multi-level, Backend-connected) =====
// 3 Question Types: MCQ | Fill in the Blank | Match the Following
// 3 Levels: Beginner | Intermediate | Advanced
// Word data comes from lesson-data.js (getWords() + LEVELS_CONFIG) — the SAME
// dataset already used by learn.html / level1-3.html. This means Quiz covers
// all 22 languages automatically with zero extra data files or DB tables.
// REQUIRES: lesson-data.js must be loaded (as a <script>) BEFORE this file.

let quizLang = null;
let allLangs = [];
let currentLevel = null;   // 'beginner' | 'intermediate' | 'advanced'
let currentType = null;    // 'mcq' | 'fill' | 'match'
let currentQuiz = [];
let currentQ = 0;
let score = 0;
let totalPossible = 0;
let answered = false;

const LEVEL_LABEL = { beginner: '🌱 Beginner', intermediate: '🌿 Intermediate', advanced: '🌳 Advanced' };
const TYPE_LABEL = { mcq: '🔘 Multiple Choice', fill: '✏️ Fill in the Blank', match: '🔗 Match the Following' };

// ---------- Init ----------
async function initQuizPage() {
  allLangs = await loadLanguages();
  const saved = getSelectedLang();
  quizLang = allLangs.find(l => l.name === saved) || allLangs[0];
  renderLangSelector();
  renderLevelSelect();
}

function renderLangSelector() {
  const sel = document.getElementById('quizLangSelect');
  if (!sel) return;
  sel.innerHTML = allLangs.map(l => `<option value="${l.name}" ${l.name === quizLang?.name ? 'selected' : ''}>${l.emoji} ${l.name}</option>`).join('');
  sel.onchange = () => {
    quizLang = allLangs.find(l => l.name === sel.value);
    renderLevelSelect();
  };
}

// ---------- Helpers ----------
function shuffle(arr) { return [...arr].sort(() => Math.random() - 0.5); }

function getPool(langName, level) {
  const config = LEVELS_CONFIG[level];
  if (!config) return [];

  let pool = [];
  config.lessons.forEach(lesson => {
    const words = getWords(langName, lesson.id); // from lesson-data.js
    words.forEach(item => {
      if (item.w && item.m && !item.w.startsWith('Word ')) {
        pool.push({ native: item.w, translit: item.t, english: item.m, lessonId: lesson.id });
      }
    });
  });

  const seen = new Set();
  return pool.filter(p => p.native && p.english && !seen.has(p.english) && seen.add(p.english));
}

function pickVaried(pool, count, storageKey) {
  let used = [];
  try { used = JSON.parse(localStorage.getItem(storageKey) || '[]'); } catch (e) { used = []; }

  let available = pool.filter(p => !used.includes(p.english));
  if (available.length < count) { used = []; available = pool; }

  const picks = shuffle(available).slice(0, Math.min(count, available.length));
  try { localStorage.setItem(storageKey, JSON.stringify([...used, ...picks.map(p => p.english)].slice(-Math.min(pool.length, 60)))); } catch (e) {}
  return picks;
}

const SENTENCE_TEMPLATES = {
  'Tamil': {
    b4: { native: 'இது என் {word}', translit: 'Ithu en {word}', english: 'This is my ___' },
    b6: { native: 'இது {word} நிறம்', translit: 'Ithu {word} niram', english: 'This is the color ___' },
    b7: { native: 'எனக்கு {word} பிடிக்கும்', translit: 'Enakku {word} pidikkum', english: 'I like ___' },
    b8: { native: 'என் {word} வலிக்கிறது', translit: 'En {word} valikirathu', english: 'My ___ hurts' }
  }
};

function getTemplate(langName, bucket) {
  return bucket && SENTENCE_TEMPLATES[langName] ? SENTENCE_TEMPLATES[langName][bucket] : null;
}

// ---------- Screen 1: Level Select ----------
function renderLevelSelect() {
  const wrap = document.getElementById('quizWrap');
  if (!wrap || !quizLang) return;
  wrap.innerHTML = `
    <div class="quiz-card" style="text-align:center;">
      <div style="font-size:3rem;margin-bottom:16px;">${quizLang.emoji}</div>
      <h2 style="font-size:1.4rem;font-weight:800;margin-bottom:8px;">${quizLang.native} Quiz</h2>
      <p style="color:var(--muted);margin-bottom:28px;">Choose a level to get started.</p>
      <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;">
        <button class="btn btn-primary" onclick="selectLevel('beginner')">${LEVEL_LABEL.beginner}</button>
        <button class="btn btn-outline" onclick="selectLevel('intermediate')" style="border-color:var(--warning);color:var(--warning);">${LEVEL_LABEL.intermediate}</button>
        <button class="btn btn-outline" onclick="selectLevel('advanced')" style="border-color:var(--purple);color:var(--purple);">${LEVEL_LABEL.advanced}</button>
      </div>
    </div>`;
}

function selectLevel(level) {
  currentLevel = level;
  renderTypeSelect();
}

// ---------- Screen 2: Type Select ----------
function renderTypeSelect() {
  const wrap = document.getElementById('quizWrap');
  if (!wrap || !quizLang) return;
  wrap.innerHTML = `
    <div class="quiz-card" style="text-align:center;">
      <div style="font-size:.82rem;color:var(--muted);margin-bottom:6px;cursor:pointer;" onclick="renderLevelSelect()">← Change Level</div>
      <div style="font-size:2.4rem;margin-bottom:12px;">${quizLang.emoji}</div>
      <h2 style="font-size:1.3rem;font-weight:800;margin-bottom:4px;">${LEVEL_LABEL[currentLevel]} · ${quizLang.native}</h2>
      <p style="color:var(--muted);margin-bottom:26px;">Pick a question type.</p>
      <div style="display:flex;flex-direction:column;gap:12px;max-width:340px;margin:0 auto;">
        <button class="btn btn-primary" onclick="startQuiz('mcq')">${TYPE_LABEL.mcq}</button>
        <button class="btn btn-outline" onclick="startQuiz('fill')">${TYPE_LABEL.fill}</button>
        <button class="btn btn-outline" onclick="startQuiz('match')">${TYPE_LABEL.match}</button>
      </div>
    </div>`;
}

// ---------- Build Quiz ----------
function startQuiz(type) {
  if (!quizLang || !currentLevel) return;
  currentType = type;
  currentQ = 0; score = 0; answered = false;

  const pool = getPool(quizLang.name, currentLevel);

  if (type === 'mcq') {
    currentQuiz = buildMCQ(pool, 10);
    totalPossible = currentQuiz.length;
  } else if (type === 'fill') {
    currentQuiz = buildFill(pool, 8);
    totalPossible = currentQuiz.length;
  } else if (type === 'match') {
    currentQuiz = buildMatchRounds(pool, 4, 3);
    totalPossible = currentQuiz.reduce((sum, r) => sum + r.pairs.length, 0);
  }

  if (!currentQuiz.length) {
    const wrap = document.getElementById('quizWrap');
    if (wrap) wrap.innerHTML = `<div class="quiz-card" style="text-align:center;">
      <p style="color:var(--muted);margin-bottom:20px;">Not enough words at this level yet for ${quizLang.name}.</p>
      <button class="btn btn-outline" onclick="renderTypeSelect()">← Go Back</button>
    </div>`;
    return;
  }
  renderQuestion();
}

function getLessonTitle(level, lessonId) {
  const lv = LEVELS_CONFIG[level];
  const found = lv?.lessons.find(l => l.id === lessonId);
  return found ? found.title : 'everyday conversation';
}

const MCQ_QUESTION_TEMPLATES = [
  (lang, lessonTitle) => `This ${lang} word is used when talking about <strong style="color:var(--text);">${lessonTitle}</strong>. What does it mean?`,
  (lang, lessonTitle, native, translit) => `You hear someone say "${native}" (${translit}) in ${lang}, in a conversation about <strong style="color:var(--text);">${lessonTitle}</strong>. What does it mean in English?`,
  (lang, lessonTitle, native, translit) => `In ${lang}, "${native}" (${translit}) comes up when discussing <strong style="color:var(--text);">${lessonTitle}</strong>. Can you guess its meaning?`,
];

function buildMCQ(pool, count = 10) {
  const key = `quizUsed_mcq_${quizLang.name}_${currentLevel}`;
  const picks = pickVaried(pool, count, key);
  return picks.map(item => {
    const distractors = shuffle(pool.filter(p => p.english !== item.english)).slice(0, 3).map(p => p.english);
    const options = [...new Set(shuffle([...distractors, item.english]))];
    const lessonTitle = getLessonTitle(currentLevel, item.lessonId);
    const template = MCQ_QUESTION_TEMPLATES[Math.floor(Math.random() * MCQ_QUESTION_TEMPLATES.length)];
    const questionText = template(quizLang.name, lessonTitle, item.native, item.translit || '');
    return { type: 'mcq', native: item.native, translit: item.translit, correct: item.english, options, lessonTitle, questionText };
  });
}

function buildFill(pool, count = 8) {
  const key = `quizUsed_fill_${quizLang.name}_${currentLevel}`;
  const eligible = pool.filter(p => p.translit);
  const picks = pickVaried(eligible, count, key);

  return picks.map(item => {
    const tmpl = getTemplate(quizLang.name, item.lessonId);
    if (tmpl) {
      return {
        type: 'fill',
        mode: 'sentence',
        promptNative: tmpl.native.replace('{word}', '_____'),
        promptEnglish: tmpl.english,
        fullNative: tmpl.native.replace('{word}', item.native),
        wordEnglish: item.english,
        correct: (item.translit || '').trim()
      };
    }
    return {
      type: 'fill',
      mode: 'translit',
      native: item.native,
      english: item.english,
      correct: (item.translit || '').trim()
    };
  });
}

function buildMatchRounds(pool, pairsPerRound = 4, rounds = 3) {
  const key = `quizUsed_match_${quizLang.name}_${currentLevel}`;
  const picks = pickVaried(pool, pairsPerRound * rounds, key);
  const out = [];
  for (let i = 0; i < picks.length; i += pairsPerRound) {
    const slice = picks.slice(i, i + pairsPerRound);
    if (slice.length >= 2) out.push({ type: 'match', pairs: slice });
  }
  return out;
}

// ---------- Render dispatcher ----------
function renderHeader(pct) {
  return `
    <div style="display:flex;justify-content:space-between;margin-bottom:16px;font-size:.82rem;color:var(--muted);">
      <span>Question ${currentQ + 1} of ${currentQuiz.length} · ${TYPE_LABEL[currentType]}</span>
      <span>Score: <strong style="color:var(--primary);">${score}</strong>/${totalPossible}</span>
    </div>
    <div class="progress-bar" style="height:8px;margin-bottom:24px;">
      <div class="progress-fill" style="width:${pct}%;"></div>
    </div>`;
}

function renderQuestion() {
  const wrap = document.getElementById('quizWrap');
  if (!wrap) return;
  if (currentQ >= currentQuiz.length) { renderResult(); return; }
  answered = false;
  const q = currentQuiz[currentQ];
  const pct = Math.round((currentQ / currentQuiz.length) * 100);

  if (q.type === 'mcq') renderMCQ(wrap, q, pct);
  else if (q.type === 'fill') renderFill(wrap, q, pct);
  else if (q.type === 'match') renderMatch(wrap, q, pct);
}

function nextQuestion() { currentQ++; renderQuestion(); }

// ---------- MCQ ----------
function renderMCQ(wrap, q, pct) {
  wrap.innerHTML = `
    <div class="quiz-card">
      ${renderHeader(pct)}
      <div style="text-align:center;margin-bottom:28px;">
        <div style="font-size:2.4rem;font-weight:800;color:var(--text);margin-bottom:6px;">${q.native}</div>
        <div style="font-size:.88rem;color:var(--primary);font-weight:600;">📢 ${q.translit || ''}</div>
        <div style="font-size:.82rem;color:var(--muted);margin-top:4px;line-height:1.5;">${q.questionText}</div>
      </div>
      <div class="quiz-options">
        ${q.options.map((opt, i) => `
          <button class="quiz-option" id="opt-${i}" onclick="selectMcqAnswer(${i},'${opt.replace(/'/g, "\\'")}','${q.correct.replace(/'/g, "\\'")}')">
            ${opt}
          </button>`).join('')}
      </div>
      <div id="quiz-feedback" style="margin-top:16px;min-height:40px;"></div>
    </div>`;
}

function selectMcqAnswer(idx, selected, correct) {
  if (answered) return;
  answered = true;
  const isCorrect = selected === correct;
  if (isCorrect) score++;

  document.querySelectorAll('.quiz-option').forEach((btn, i) => {
    btn.disabled = true;
    if (btn.textContent.trim() === correct) btn.classList.add('correct');
    else if (i === idx && !isCorrect) btn.classList.add('wrong');
  });
  showFeedback(isCorrect, correct);
}

// ---------- Fill in the Blank ----------
function renderFill(wrap, q, pct) {
  const isSentence = q.mode === 'sentence';
  wrap.innerHTML = `
    <div class="quiz-card">
      ${renderHeader(pct)}
      <div style="text-align:center;margin-bottom:24px;">
        ${isSentence ? `
          <div style="font-size:1.6rem;font-weight:800;color:var(--text);margin-bottom:8px;line-height:1.5;">${q.promptNative}</div>
          <div style="font-size:.9rem;color:var(--muted);">${q.promptEnglish.replace('___', `<strong style="color:var(--primary);">${q.wordEnglish}</strong>`)}</div>
          <div style="font-size:.82rem;color:var(--muted);margin-top:8px;">Type the missing word (transliteration):</div>
        ` : `
          <div style="font-size:2.2rem;font-weight:800;color:var(--text);margin-bottom:6px;">${q.native}</div>
          <div style="font-size:.9rem;color:var(--muted);">means <strong style="color:var(--text);">${q.english}</strong></div>
          <div style="font-size:.82rem;color:var(--muted);margin-top:8px;">Type how you'd pronounce it (transliteration):</div>
        `}
      </div>
      <div style="max-width:320px;margin:0 auto;">
        <input type="text" id="fillInput" autocomplete="off" placeholder="Type your answer..."
          style="width:100%;padding:14px 18px;border:2px solid var(--border);border-radius:12px;font-family:inherit;font-size:1rem;text-align:center;outline:none;"
          onkeydown="if(event.key==='Enter') checkFill()"/>
        <button class="btn btn-primary" style="width:100%;margin-top:14px;" onclick="checkFill()">Check Answer</button>
      </div>
      <div id="quiz-feedback" style="margin-top:16px;min-height:40px;"></div>
    </div>`;
  setTimeout(() => document.getElementById('fillInput')?.focus(), 50);
}

function normalizeText(s) {
  return (s || '').toLowerCase().trim().replace(/[^a-z0-9]/g, '');
}

function checkFill() {
  if (answered) return;
  const input = document.getElementById('fillInput');
  const q = currentQuiz[currentQ];
  const val = normalizeText(input.value);
  const correct = normalizeText(q.correct);
  const isCorrect = val.length > 0 && val === correct;

  answered = true;
  if (isCorrect) score++;
  input.disabled = true;
  input.style.borderColor = isCorrect ? '#10B981' : '#EF4444';

  const displayCorrect = q.mode === 'sentence' ? `${q.correct}  →  ${q.fullNative}` : q.correct;
  showFeedback(isCorrect, displayCorrect);
}

// ---------- Match the Following ----------
let matchState = { selectedPairIdx: null, matchedSet: null };

function renderMatch(wrap, q, pct) {
  matchState = { selectedPairIdx: null, matchedSet: new Set() };
  const leftOrder = shuffle(q.pairs.map((_, i) => i));
  const rightOrder = shuffle(q.pairs.map((_, i) => i));

  wrap.innerHTML = `
    <div class="quiz-card">
      ${renderHeader(pct)}
      <div style="text-align:center;font-size:.85rem;color:var(--muted);margin-bottom:18px;">
        Tap a word, then tap its matching meaning.
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;max-width:520px;margin:0 auto;">
        <div style="display:flex;flex-direction:column;gap:10px;">
          ${leftOrder.map(pi => `
            <button class="quiz-option" id="ml-${pi}" onclick="selectMatchLeft(${pi})">
              ${q.pairs[pi].native}<div style="font-size:.72rem;color:var(--muted);font-weight:500;">${q.pairs[pi].translit || ''}</div>
            </button>`).join('')}
        </div>
        <div style="display:flex;flex-direction:column;gap:10px;">
          ${rightOrder.map(pi => `
            <button class="quiz-option" id="mr-${pi}" onclick="selectMatchRight(${pi})">
              ${q.pairs[pi].english}
            </button>`).join('')}
        </div>
      </div>
      <div id="quiz-feedback" style="margin-top:20px;min-height:40px;"></div>
    </div>`;
}

function selectMatchLeft(pairIdx) {
  if (matchState.matchedSet.has(pairIdx)) return;
  document.querySelectorAll('[id^="ml-"]').forEach(b => b.classList.remove('wrong'));
  const btn = document.getElementById(`ml-${pairIdx}`);
  document.querySelectorAll('[id^="ml-"]').forEach(b => b.style.outline = 'none');
  btn.style.outline = '3px solid var(--primary)';
  matchState.selectedPairIdx = pairIdx;
}

function selectMatchRight(pairIdx) {
  if (matchState.selectedPairIdx === null || matchState.matchedSet.has(pairIdx)) return;
  const leftIdx = matchState.selectedPairIdx;
  const leftBtn = document.getElementById(`ml-${leftIdx}`);
  const rightBtn = document.getElementById(`mr-${pairIdx}`);

  if (pairIdx === leftIdx) {
    leftBtn.classList.add('correct');
    rightBtn.classList.add('correct');
    leftBtn.disabled = true; rightBtn.disabled = true;
    leftBtn.style.outline = 'none';
    matchState.matchedSet.add(pairIdx);
    score++;
    matchState.selectedPairIdx = null;

    const total = currentQuiz[currentQ].pairs.length;
    if (matchState.matchedSet.size === total) {
      answered = true;
      const fb = document.getElementById('quiz-feedback');
      if (fb) fb.innerHTML = `
        <div style="text-align:center;padding:10px;border-radius:10px;background:#D1FAE5;color:#065F46;font-weight:700;font-size:.88rem;">
          ✅ All matched! Great job!
        </div>
        <div style="text-align:center;margin-top:14px;">
          <button class="btn btn-primary" style="padding:10px 28px;" onclick="${currentQ + 1 < currentQuiz.length ? 'nextQuestion()' : 'renderResult()'}">
            ${currentQ + 1 < currentQuiz.length ? 'Next Round →' : 'See Results 🏆'}
          </button>
        </div>`;
    }
  } else {
    leftBtn.classList.add('wrong');
    rightBtn.classList.add('wrong');
    leftBtn.style.outline = 'none';
    setTimeout(() => {
      leftBtn.classList.remove('wrong');
      rightBtn.classList.remove('wrong');
    }, 500);
    matchState.selectedPairIdx = null;
  }
}

// ---------- Shared feedback (MCQ + Fill) ----------
function showFeedback(isCorrect, correctAnswer) {
  const fb = document.getElementById('quiz-feedback');
  if (!fb) return;
  fb.innerHTML = `
    <div style="text-align:center;padding:10px;border-radius:10px;background:${isCorrect ? '#D1FAE5' : '#FEE2E2'};color:${isCorrect ? '#065F46' : '#991B1B'};font-weight:700;font-size:.88rem;">
      ${isCorrect ? '✅ Correct! Well done!' : `❌ Not quite! The answer was: ${correctAnswer}`}
    </div>
    <div style="text-align:center;margin-top:14px;">
      <button class="btn btn-primary" style="padding:10px 28px;" onclick="${currentQ + 1 < currentQuiz.length ? 'nextQuestion()' : 'renderResult()'}">
        ${currentQ + 1 < currentQuiz.length ? 'Next →' : 'See Results 🏆'}
      </button>
    </div>`;
}

// ---------- Result (NOW SAVES TO BACKEND DATABASE) ----------
async function renderResult() {
  const wrap = document.getElementById('quizWrap');
  if (!wrap) return;
  const total = totalPossible || 1;
  const pct = Math.round((score / total) * 100);
  const msg = pct === 100 ? '🏆 Perfect score!' : pct >= 70 ? '🎉 Great job!' : pct >= 50 ? '👍 Good effort!' : '📚 Keep practicing!';
  const xpGain = score * 10;
  const wrongCount = total - score;

  // ── Save to backend if logged in, else fall back to localStorage ────
  if (typeof Auth !== 'undefined' && Auth.isLoggedIn()) {
    const res = await ProgressAPI.track('quiz', {
      correct: score,
      wrong: wrongCount,
      xp: xpGain,
      language: quizLang.name,
    });
    if (!res.success) {
      console.warn('Quiz progress save failed:', res.message);
      showToast('⚠️ Could not save quiz result to your account');
    } else if (res.data?.new_badges?.length) {
      showToast('🏅 New badge unlocked: ' + res.data.new_badges[0].replace(/_/g, ' '));
    }
  } else {
    const p = getProgress();
    p.xp = (p.xp || 0) + xpGain;
    saveProgress(p);
  }

  wrap.innerHTML = `
    <div class="quiz-card" style="text-align:center;">
      <div style="font-size:3rem;margin-bottom:12px;">${msg.split(' ')[0]}</div>
      <h2 style="font-size:1.5rem;font-weight:800;margin-bottom:6px;">${msg.slice(2)}</h2>
      <div style="font-size:.82rem;color:var(--muted);margin-bottom:10px;">${LEVEL_LABEL[currentLevel]} · ${TYPE_LABEL[currentType]}</div>
      <div style="font-size:3rem;font-weight:800;color:var(--primary);margin:16px 0;">${score}/${total}</div>
      <div style="font-size:1rem;color:var(--muted);margin-bottom:8px;">${pct}% Accuracy · +${xpGain} XP earned!</div>
      <div class="progress-bar" style="height:12px;max-width:300px;margin:0 auto 24px;">
        <div class="progress-fill" style="width:${pct}%;"></div>
      </div>
      <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;">
        <button class="btn btn-primary" onclick="startQuiz('${currentType}')">🔄 Try Again</button>
        <button class="btn btn-outline" onclick="renderTypeSelect()">Change Type</button>
        <button class="btn btn-outline" onclick="renderLevelSelect()">Change Level</button>
        <a href="/learn" class="btn btn-outline">📚 Go to Lessons</a>
      </div>
    </div>`;
}

document.addEventListener('DOMContentLoaded', initQuizPage);