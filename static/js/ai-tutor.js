// ===== ai-tutor.js — Mayur AI Tutor Chat =====

let chatHistory = [];

async function sendChat() {
  const input = document.getElementById('chatInput');
  const msg = input?.value?.trim();
  if (!msg) return;
  input.value = '';

  const langSelect = document.getElementById('tutorLangSelect');
  const lang = langSelect ? langSelect.value : getSelectedLang();

  appendChatMsg('user', msg);
  const tid = appendThinking();

  try {
    chatHistory.push({ role: 'user', content: msg });
    const reply = await callMayur(msg, lang, chatHistory);
    removeThinking(tid);
    appendChatMsg('ai', reply);
    chatHistory.push({ role: 'assistant', content: reply });
    if (chatHistory.length > 20) chatHistory = chatHistory.slice(-20);
  } catch(e) {
    removeThinking(tid);
    appendChatMsg('ai', "Sorry, I couldn't respond right now. Please try again! 🙏");
  }
}

async function callMayur(msg, lang, history) {
  const token = localStorage.getItem('indiclearn_token') || '';
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = 'Bearer ' + token;

  const res = await fetch('/api/chatbot/chat', {
    method: 'POST',
    headers,
    credentials: 'same-origin',
    body: JSON.stringify({
      message: msg,
      language: lang,
      history: history.slice(-10)
    })
  });
  if (res.status === 401) {
    window.location.href = '/login?next=' + encodeURIComponent(window.location.pathname + window.location.search) + '&msg=learn';
    throw new Error('Please login or register to start learning.');
  }
  const data = await res.json();
  if (!res.ok || data.success === false) {
    throw new Error(data.message || data.error || 'AI tutor unavailable');
  }
  return data.data?.reply || data.reply || "Sorry, I couldn't respond right now.";
}

function appendChatMsg(role, text) {
  const container = document.getElementById('chatMessages');
  if (!container) return;
  const isAI = role === 'ai';
  const div = document.createElement('div');
  div.className = 'msg-row' + (isAI ? '' : ' user-msg');
  div.innerHTML = `
    <div class="msg-avatar-small" style="background:${isAI ? 'linear-gradient(135deg,#667eea,#764ba2)' : 'linear-gradient(135deg,#FF6B35,#FF9A6C)'}">
      ${isAI ? '🦚' : '👤'}
    </div>
    <div class="msg-bubble ${isAI ? 'ai' : 'user'}">${formatMsg(text)}</div>`;
  container.appendChild(div);
  container.scrollTop = container.scrollHeight;
}

function appendThinking() {
  const container = document.getElementById('chatMessages');
  if (!container) return null;
  const id = 'think_' + Date.now();
  const div = document.createElement('div');
  div.id = id; div.className = 'msg-row';
  div.innerHTML = `<div class="msg-avatar-small" style="background:linear-gradient(135deg,#667eea,#764ba2)">🦚</div>
    <div class="msg-bubble ai" style="display:flex;gap:6px;align-items:center;">
      <span style="width:7px;height:7px;background:#9CA3AF;border-radius:50%;display:inline-block;animation:pulse 0.8s infinite;"></span>
      <span style="width:7px;height:7px;background:#9CA3AF;border-radius:50%;display:inline-block;animation:pulse 0.8s .15s infinite;"></span>
      <span style="width:7px;height:7px;background:#9CA3AF;border-radius:50%;display:inline-block;animation:pulse 0.8s .3s infinite;"></span>
    </div>`;
  container.appendChild(div);
  container.scrollTop = container.scrollHeight;
  return id;
}

function removeThinking(id) {
  if (id) document.getElementById(id)?.remove();
}

function formatMsg(text) {
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/\n/g, '<br>');
}

function askMayur(question) {
  const input = document.getElementById('chatInput');
  if (input) { input.value = question; sendChat(); }
  document.getElementById('aiTutor')?.scrollIntoView({ behavior: 'smooth' });
}

function updateTutorLang() {
  const lang = document.getElementById('tutorLangSelect')?.value;
  if (lang) {
    chatHistory = [];
    appendChatMsg('ai', `Switched to <strong>${lang}</strong>! 🎉 Ask me anything about ${lang} vocabulary, grammar, or phrases!`);
  }
}

// Initial greeting + sync language dropdown
document.addEventListener('DOMContentLoaded', async () => {
  const lang = getSelectedLang();
  const sel = document.getElementById('tutorLangSelect');
  if (sel && typeof getFallbackLanguages === 'function') {
    const langs = getFallbackLanguages();
    sel.innerHTML = langs.map(l =>
      `<option value="${l.name}" ${l.name === lang ? 'selected' : ''}>${l.name}</option>`
    ).join('');
  } else if (sel) {
    sel.value = lang;
  }
  setTimeout(() => {
    appendChatMsg('ai', `Namaste! 🙏 I'm <strong>Mayur</strong>, your AI language tutor. I'm ready to help you learn <strong>${lang}</strong>! Ask me about any word, phrase, or grammar rule.`);
  }, 400);
});
