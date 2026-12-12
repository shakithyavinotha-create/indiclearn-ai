// ===== language.js — Language Selection Page =====

let allLanguages = [];
let currentFilter = 'All';

async function initLanguagePage() {
  allLanguages = await loadLanguages();
  renderLanguages(allLanguages);
  updateResultCount(allLanguages.length);
}

function renderLanguages(langs) {
  const grid = document.getElementById('langGrid');
  if (!grid) return;
  if (!langs.length) {
    grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:80px 20px;">
      <div style="font-size:4rem;margin-bottom:16px;">🔍</div>
      <h3 style="color:var(--text);margin-bottom:8px;">No languages found</h3>
      <p style="color:var(--muted);">Try a different search or filter</p>
      <button onclick="clearFilters()" class="btn btn-primary" style="margin-top:20px;">Clear Filters</button>
    </div>`;
    return;
  }
  const diffColor = { Beginner:'#10B981', Intermediate:'#F59E0B', Challenging:'#EF4444', Expert:'#7C3AED' };
  const selected = getSelectedLang();
  grid.innerHTML = langs.map(lang => `
    <div class="lang-card ${selected===lang.name?'selected':''}" onclick="openLangModal(${lang.id})" style="border-color:${selected===lang.name?lang.color:'transparent'};">
      <div class="lang-color-bar" style="background:${lang.color};"></div>
      <div class="lang-body">
        <div class="lang-header">
          <div><div class="lang-native">${lang.native}</div><div class="lang-name">${lang.name}</div></div>
          <div class="lang-emoji">${lang.emoji}</div>
        </div>
        <p class="lang-desc">${lang.region} · ${lang.speakers} speakers</p>
        <div class="lang-meta">
          <span class="pill" style="background:${diffColor[lang.difficulty]}18;color:${diffColor[lang.difficulty]};">${lang.difficulty}</span>
          <span class="pill pill-orange">${lang.greetings.length} greetings</span>
          <span class="pill pill-purple">${lang.vocabulary.length} vocab</span>
        </div>
        <button class="lang-btn" onclick="event.stopPropagation();selectLanguage('${lang.name}')"
          style="background:${selected===lang.name?lang.color:lang.color+'15'};color:${selected===lang.name?'white':lang.color};">
          ${selected===lang.name?'✅ Currently Learning':'🚀 Select '+lang.name}
        </button>
      </div>
    </div>`).join('');
}

function filterLangs() {
  const q = document.getElementById('searchInput').value.toLowerCase();
  const filtered = allLanguages.filter(l => {
    const ms = l.name.toLowerCase().includes(q) || l.native.includes(q) || l.region.toLowerCase().includes(q);
    const mf = currentFilter==='All' || l.difficulty===currentFilter;
    return ms && mf;
  });
  renderLanguages(filtered);
  updateResultCount(filtered.length);
}

function setFilter(filter, btn) {
  currentFilter = filter;
  document.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
  btn.classList.add('active');
  filterLangs();
}

function clearFilters() {
  currentFilter = 'All';
  document.getElementById('searchInput').value = '';
  document.querySelectorAll('.filter-chip').forEach((c,i) => c.classList.toggle('active', i===0));
  renderLanguages(allLanguages);
  updateResultCount(allLanguages.length);
}

function updateResultCount(count) {
  const el = document.getElementById('resultCount');
  if (el) el.textContent = `Showing ${count} of ${allLanguages.length} languages`;
}

function isUserAuthenticated() {
  return Boolean(localStorage.getItem('indiclearn_user') && localStorage.getItem('indiclearn_token'));
}

function redirectToLoginForLanguage(name) {
  setSelectedLang(name);
  const nextUrl = '/learn?lang=' + encodeURIComponent(name);
  window.location.href = '/login?next=' + encodeURIComponent(nextUrl) + '&lang=' + encodeURIComponent(name) + '&msg=learn';
}

function selectLanguage(name) {
  setSelectedLang(name);
  if (!isUserAuthenticated()) {
    redirectToLoginForLanguage(name);
    return;
  }
  const p = getProgress();
  if (!p.langsExplored) p.langsExplored = [];
  if (!p.langsExplored.includes(name)) p.langsExplored.push(name);
  saveProgress(p);
  renderLanguages(allLanguages);
  showToast('🌍 Now learning ' + name + '! Let\'s go!');
  checkBadges && checkBadges();
  setTimeout(() => window.location.href='/learn?lang=' + encodeURIComponent(name), 700);
}

async function openLangModal(id) {
  const lang = allLanguages.find(l => l.id===id);
  if (!lang) return;
  if (!isUserAuthenticated()) {
    redirectToLoginForLanguage(lang.name);
    return;
  }
  document.getElementById('modalNative').textContent = lang.native;
  document.getElementById('modalName').textContent = lang.name+' · '+lang.region+' · '+lang.speakers+' speakers';
  document.getElementById('modalEmoji').textContent = lang.emoji;
  document.getElementById('modalGreetings').innerHTML = `
    <h4 style="font-weight:700;color:var(--text);margin-bottom:12px;font-size:.9rem;">🙏 Essential Greetings</h4>
    <div class="modal-greetings-grid">
      ${lang.greetings.map(g=>`
        <div style="background:white;border-radius:10px;padding:12px;border:1px solid var(--border);text-align:center;cursor:pointer;" onclick="speak('${g.transliteration}')">
          <div style="font-size:1.2rem;font-weight:700;color:${lang.color};">${g.word}</div>
          <div style="font-size:.78rem;color:var(--primary);font-weight:600;">${g.transliteration}</div>
          <div style="font-size:.75rem;color:var(--muted);">${g.meaning}</div>
          <div style="font-size:.7rem;color:var(--muted);margin-top:4px;">🔊 tap</div>
        </div>`).join('')}
    </div>`;
  document.getElementById('modalVocab').innerHTML = `
    <h4 style="font-weight:700;color:var(--text);margin-bottom:12px;font-size:.9rem;">📝 Basic Vocabulary</h4>
    <div class="modal-vocab-grid">
      ${lang.vocabulary.map(v=>`
        <div style="background:var(--bg);border-radius:10px;padding:10px;border:1px solid var(--border);text-align:center;cursor:pointer;" onclick="speak('${v.transliteration}')">
          <div style="font-size:1.1rem;font-weight:700;color:var(--text);">${v.word}</div>
          <div style="font-size:.72rem;color:var(--primary);font-weight:600;">${v.transliteration}</div>
          <div style="font-size:.7rem;color:var(--muted);">${v.meaning}</div>
        </div>`).join('')}
    </div>`;
  document.getElementById('modalStartBtn').onclick = () => selectLanguage(lang.name);
  openModal('langModal');
}

function closeLangModal() {
  const lm = document.getElementById('langModal');
  if (lm) { lm.classList.remove('open'); setTimeout(()=>lm.style.display='none',300); }
}

document.addEventListener('DOMContentLoaded', () => {
  initLanguagePage();
  document.getElementById('langModal')?.addEventListener('click', function(e) {
    if (e.target===this) closeLangModal();
  });
});