// ===== vocab-widget.js =====
// Floating AI Vocabulary Chatbot — add to any HTML page
// <script src="js/vocab-widget.js"></script>  → paste before </body>
//
// This widget only ever calls OUR Flask backend (/api/chatbot/translate).
// The backend (services/ai_service.py) holds the GEMINI_API_KEY and talks
// to Google's Gemini API server-side — the key is never exposed here.

(function () {
  // ── LANGUAGES ──────────────────────────────────────────────
  const LANGUAGES = [
    {name:'Tamil',    native:'தமிழ்',   flag:'☀️'},
    {name:'Hindi',    native:'हिन्दी',   flag:'🔶'},
    {name:'Telugu',   native:'తెలుగు',   flag:'💎'},
    {name:'Kannada',  native:'ಕನ್ನಡ',   flag:'🌺'},
    {name:'Malayalam',native:'മലയാളം',  flag:'🌴'},
    {name:'Bengali',  native:'বাংলা',    flag:'🌸'},
    {name:'Marathi',  native:'मराठी',    flag:'⚔️'},
    {name:'Gujarati', native:'ગુજરાતી', flag:'🪔'},
    {name:'Punjabi',  native:'ਪੰਜਾਬੀ',  flag:'🌾'},
    {name:'Urdu',     native:'اردو',     flag:'🌙'},
    {name:'Odia',     native:'ଓଡ଼ିଆ',   flag:'🎭'},
    {name:'Assamese', native:'অসমীয়া',  flag:'🦚'},
    {name:'Sanskrit', native:'संस्कृत', flag:'🕉️'},
    {name:'Nepali',   native:'नेपाली',  flag:'🗻'},
    {name:'Konkani',  native:'कोंकणी', flag:'🏖️'},
    {name:'Manipuri', native:'মৈতৈ',    flag:'💃'},
    {name:'Maithili', native:'मैथिली', flag:'🌻'},
    {name:'Dogri',    native:'डोगरी',  flag:'🎵'},
    {name:'Kashmiri', native:'كٲشُر',   flag:'❄️'},
    {name:'Santali',  native:'ᱥᱟᱱᱛᱟᱲᱤ',flag:'🍃'},
    {name:'Bodo',     native:'बड़ो',   flag:'🦋'},
    {name:'Sindhi',   native:'سنڌي',    flag:'🌅'},
  ];

  // ── INJECT CSS ─────────────────────────────────────────────
  const style = document.createElement('style');
  style.textContent = `
  #vw-fab{position:fixed;bottom:28px;right:28px;z-index:900;
    width:58px;height:58px;border-radius:50%;background:linear-gradient(135deg,#FF6B35,#FF9A6C);
    border:none;cursor:pointer;box-shadow:0 4px 20px rgba(255,107,53,.45);
    display:flex;align-items:center;justify-content:center;font-size:24px;
    transition:transform .2s,box-shadow .2s;}
  #vw-fab:hover{transform:scale(1.1);box-shadow:0 6px 28px rgba(255,107,53,.55);}
  #vw-fab .vw-badge{position:absolute;top:-3px;right:-3px;background:#10B981;
    color:white;border-radius:50%;width:18px;height:18px;font-size:9px;
    font-weight:700;display:flex;align-items:center;justify-content:center;
    font-family:sans-serif;border:2px solid white;}

  #vw-panel{position:fixed;bottom:100px;right:28px;z-index:950;
    width:400px;max-height:620px;background:#fff;border-radius:20px;
    box-shadow:0 12px 48px rgba(0,0,0,.18);border:1px solid #E8EAED;
    display:none;flex-direction:column;overflow:hidden;
    font-family:'Poppins',system-ui,sans-serif;
    animation:vwSlideUp .25s ease;}
  @keyframes vwSlideUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}

  #vw-head{background:linear-gradient(135deg,#667eea,#764ba2);
    padding:14px 16px;display:flex;align-items:center;gap:10px;flex-shrink:0;}
  .vw-avatar{width:36px;height:36px;background:rgba(255,255,255,.2);border-radius:10px;
    display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0;}
  .vw-head-info{flex:1;}
  .vw-head-info h4{color:white;font-size:.85rem;font-weight:700;margin:0;}
  .vw-head-info p{color:rgba(255,255,255,.75);font-size:.7rem;margin:0;}
  #vw-close{background:rgba(255,255,255,.2);border:none;color:white;width:28px;height:28px;
    border-radius:8px;cursor:pointer;font-size:14px;display:flex;align-items:center;justify-content:center;}
  #vw-close:hover{background:rgba(255,255,255,.35);}
  #vw-lang-bar{padding:10px 12px;background:#F8F9FB;border-bottom:1px solid #E8EAED;
    display:flex;align-items:center;gap:8px;flex-shrink:0;overflow-x:auto;}
  #vw-lang-bar::-webkit-scrollbar{height:0;}
  .vw-lang-pill{flex-shrink:0;padding:5px 11px;border-radius:20px;border:1.5px solid #E8EAED;
    background:white;font-size:.72rem;font-weight:600;cursor:pointer;
    color:#6B7280;transition:all .18s;font-family:inherit;white-space:nowrap;}
  .vw-lang-pill:hover{border-color:#FF6B35;color:#FF6B35;}
  .vw-lang-pill.active{background:#FFF3EE;border-color:#FF6B35;color:#FF6B35;}
  #vw-chat{flex:1;overflow-y:auto;padding:14px 12px;display:flex;flex-direction:column;gap:12px;min-height:200px;}
  #vw-chat::-webkit-scrollbar{width:3px;}
  #vw-chat::-webkit-scrollbar-thumb{background:#E8EAED;border-radius:3px;}
  .vw-msg{display:flex;gap:8px;align-items:flex-start;}
  .vw-msg.usr{flex-direction:row-reverse;}
  .vw-msg-av{width:28px;height:28px;border-radius:8px;display:flex;align-items:center;
    justify-content:center;font-size:13px;flex-shrink:0;}
  .vw-msg-av.bot{background:linear-gradient(135deg,#667eea,#764ba2);}
  .vw-msg-av.usr{background:linear-gradient(135deg,#FF6B35,#FF9A6C);}
  .vw-bubble{max-width:80%;padding:10px 13px;border-radius:12px;font-size:.8rem;line-height:1.55;}
  .vw-bubble.bot{background:#F0F4FF;border:1px solid #C7D7FF;border-top-left-radius:3px;color:#1A1D2E;}
  .vw-bubble.usr{background:#FF6B35;color:white;border-top-right-radius:3px;}
  .vw-card{background:white;border:1px solid #E8EAED;border-radius:13px;overflow:hidden;box-shadow:0 2px 10px rgba(0,0,0,.07);}
  .vw-card-top{background:linear-gradient(135deg,#667eea,#764ba2);padding:13px 14px;color:white;}
  .vw-card-lang{font-size:.63rem;font-weight:700;letter-spacing:.08em;opacity:.8;text-transform:uppercase;}
  .vw-card-word{font-size:1.6rem;font-weight:800;margin:3px 0;line-height:1.2;}
  .vw-card-pron{font-size:.75rem;opacity:.9;display:flex;align-items:center;gap:6px;}
  .vw-speak{background:rgba(255,255,255,.2);border:none;color:white;padding:3px 9px;
    border-radius:16px;font-size:.65rem;cursor:pointer;font-weight:600;font-family:inherit;}
  .vw-speak:hover{background:rgba(255,255,255,.35);}
  .vw-card-body{padding:12px 14px;display:flex;flex-direction:column;gap:9px;}
  .vw-row-label{font-size:.6rem;font-weight:700;color:#9CA3AF;text-transform:uppercase;letter-spacing:.06em;}
  .vw-row-val{font-size:.78rem;color:#1A1D2E;font-weight:500;margin-top:2px;}
  .vw-sentence{background:#F8F9FB;padding:8px 10px;border-radius:7px;border-left:3px solid #FF6B35;line-height:1.55;}
  .vw-trans{color:#6B7280;font-style:italic;font-size:.75rem;}
  .vw-usage{background:#F0F4FF;padding:8px 10px;border-radius:7px;font-size:.75rem;color:#4B5563;line-height:1.55;}
  .vw-badge{display:inline-flex;align-items:center;gap:5px;border-radius:16px;
    padding:3px 10px;font-size:.65rem;font-weight:700;}
  .vw-badge.found{background:#D1FAE5;color:#065F46;}
  .vw-badge.new{background:#EDE9FE;color:#5B21B6;}
  .vw-dots{display:flex;gap:4px;}
  .vw-dots span{width:6px;height:6px;background:#9CA3AF;border-radius:50%;animation:vwBounce .8s infinite;}
  .vw-dots span:nth-child(2){animation-delay:.13s;}
  .vw-dots span:nth-child(3){animation-delay:.26s;}
  @keyframes vwBounce{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}
  #vw-input-area{padding:10px 12px;border-top:1px solid #E8EAED;background:#F8F9FB;flex-shrink:0;}
  .vw-input-row{display:flex;gap:8px;align-items:center;}
  #vw-input{flex:1;padding:10px 13px;border:2px solid #E8EAED;border-radius:10px;
    font-family:inherit;font-size:.82rem;color:#1A1D2E;background:white;outline:none;}
  #vw-input:focus{border-color:#FF6B35;}
  #vw-input::placeholder{color:#9CA3AF;}
  #vw-send{padding:0 16px;height:40px;border:none;border-radius:10px;
    background:#FF6B35;color:white;font-weight:700;font-size:.8rem;
    cursor:pointer;font-family:inherit;flex-shrink:0;}
  #vw-send:hover{background:#E05520;}
  #vw-send:disabled{opacity:.5;cursor:not-allowed;}
  #vw-mic{width:40px;height:40px;border:none;border-radius:10px;background:#EDE9FE;
    color:#7C3AED;font-size:16px;cursor:pointer;flex-shrink:0;display:flex;align-items:center;justify-content:center;}
  #vw-mic:hover{background:#DDD6FE;}
  #vw-mic.rec{background:#FEE2E2;color:#DC2626;animation:vwPulse 1s infinite;}
  @keyframes vwPulse{0%,100%{opacity:1}50%{opacity:.5}}
  .vw-chips{display:flex;gap:6px;flex-wrap:wrap;margin-top:7px;}
  .vw-chip{padding:4px 10px;background:white;border:1px solid #E8EAED;border-radius:16px;
    font-size:.7rem;color:#6B7280;cursor:pointer;font-family:inherit;transition:all .18s;}
  .vw-chip:hover{background:#FFF3EE;border-color:#FF6B35;color:#FF6B35;}
  #vw-welcome{text-align:center;padding:20px 10px;color:#6B7280;}
  #vw-welcome .wi{font-size:2.2rem;margin-bottom:8px;}
  #vw-welcome h4{color:#1A1D2E;font-size:.88rem;margin-bottom:5px;}
  #vw-welcome p{font-size:.75rem;line-height:1.6;}
  @media(max-width:480px){
    #vw-panel{width:calc(100vw - 16px);right:8px;bottom:90px;}
  }`;
  document.head.appendChild(style);

  // ── BUILD HTML ─────────────────────────────────────────────
  const container = document.createElement('div');
  container.innerHTML = `
  <button id="vw-fab" onclick="vwToggle()" title="AI Vocabulary Tutor">
    🎓
    <span class="vw-badge">AI</span>
  </button>

  <div id="vw-panel">
    <div id="vw-head">
      <div class="vw-avatar">🤖</div>
      <div class="vw-head-info">
        <h4>Vocabulary AI Tutor</h4>
        <p id="vw-status">Select a language below ↓</p>
      </div>
      <button id="vw-close" onclick="vwToggle()">✕</button>
    </div>

    <div id="vw-lang-bar"></div>

    <div id="vw-chat">
      <div id="vw-welcome">
        <div class="wi">🎓</div>
        <h4>Hi! I'm your Vocabulary Tutor</h4>
        <p>Select a language above, then type any English word.<br/>I'll show you the translation, pronunciation &amp; examples!</p>
      </div>
    </div>

    <div id="vw-input-area">
      <div class="vw-input-row">
        <input id="vw-input" type="text" placeholder="Type any word..." maxlength="50"
          onkeydown="if(event.key==='Enter')vwSearch()"/>
        <button id="vw-mic" onclick="vwVoice()" title="Voice search">🎤</button>
        <button id="vw-send" onclick="vwSearch()">Search</button>
      </div>
      <div class="vw-chips">
        <span class="vw-chip" onclick="vwQuick('Hospital')">🏥 Hospital</span>
        <span class="vw-chip" onclick="vwQuick('School')">🏫 School</span>
        <span class="vw-chip" onclick="vwQuick('Water')">💧 Water</span>
        <span class="vw-chip" onclick="vwQuick('Love')">❤️ Love</span>
        <span class="vw-chip" onclick="vwQuick('Food')">🍛 Food</span>
        <span class="vw-chip" onclick="vwQuick('Family')">👨‍👩‍👧 Family</span>
      </div>
    </div>
  </div>`;
  document.body.appendChild(container);

  // ── LESSON DB ──────────────────────────────────────────────
  const LESSON_VOCAB = {
    b1:['hello','good morning','good evening','good night','welcome','goodbye','see you later','how are you','i am fine','take care'],
    b2:['thank you','sorry','please','no problem','excuse me','my mistake','my pleasure','i apologize','many thanks'],
    b3:['yes','no','okay','sure','maybe','absolutely','i understand','i agree'],
    b4:['mother','father','brother','sister','grandmother','grandfather','son','daughter'],
    b5:['one','two','three','four','five','six','seven','eight','nine','ten'],
    b6:['red','blue','green','yellow','white','black','orange','pink','purple','brown'],
    b7:['rice','water','milk','bread','tea','coffee','fruit','vegetable','sweet','spicy'],
    b8:['head','eye','ear','nose','mouth','hand','leg','heart','finger','back'],
    b9:['what is this','where is it','how much','i want','help me','come here','go there','stop','wait'],
    b10:['name','age','student','teacher','language','hobby','happiness'],
    i1:['wake up','sleep','eat','drink','cook','clean','work','study','exercise'],
    i2:['who','what','where','when','why','how'],
    i3:['monday','tuesday','wednesday','thursday','friday','saturday','sunday','morning','afternoon','night'],
    i4:['price','cheap','expensive','buy','sell','shop','market','money','discount'],
    i5:['left','right','straight','near','far','road','bus','train','airport','hotel'],
    i6:['run','walk','speak','listen','read','write','see','think','feel'],
    i7:['big','small','tall','short','hot','cold','fast','slow','old','new'],
    i8:['sun','rain','wind','cloud','summer','winter','monsoon','storm'],
    i9:['happy','sad','angry','scared','surprised','excited','tired','bored','love','hate'],
    i10:['once','after','before','because','but','and','so','finally','suddenly'],
  };
  const LESSON_NAMES = {
    b1:'Greetings & Hello',b2:'Thank You & Sorry',b3:'Yes/No Basics',b4:'Family Members',
    b5:'Numbers 1-10',b6:'Colors',b7:'Food & Drinks',b8:'Body Parts',b9:'Common Phrases',b10:'Introducing Yourself',
    i1:'Daily Routines',i2:'Asking Questions',i3:'Time & Days',i4:'Shopping',i5:'Travel',
    i6:'Verbs',i7:'Adjectives',i8:'Weather',i9:'Emotions',i10:'Story Telling',
  };
  const LEVEL_NAME = {b:'Beginner',i:'Intermediate',a:'Advanced'};

  // ── STATE ──────────────────────────────────────────────────
  let selLang = null;
  let isOpen = false;
  let recognition = null;
  let isRec = false;

  // Read saved lang
  const saved = localStorage.getItem('indiclearn_lang');
  if (saved) selLang = LANGUAGES.find(l => l.name === saved) || null;

  // ── RENDER LANG BAR ────────────────────────────────────────
  function renderLangBar() {
    const bar = document.getElementById('vw-lang-bar');
    bar.innerHTML = LANGUAGES.map(l => `
      <button class="vw-lang-pill ${selLang?.name===l.name?'active':''}" onclick="vwSelectLang('${l.name}')">
        ${l.flag} ${l.name}
      </button>`).join('');
    if (selLang) {
      document.getElementById('vw-status').textContent = selLang.flag + ' ' + selLang.native + ' · ' + selLang.name;
      // Scroll active pill into view
      setTimeout(() => {
        const active = bar.querySelector('.active');
        if (active) active.scrollIntoView({inline:'center',block:'nearest'});
      }, 50);
    }
  }

  // ── SELECT LANGUAGE ────────────────────────────────────────
  window.vwSelectLang = function(name) {
    selLang = LANGUAGES.find(l => l.name === name);
    localStorage.setItem('indiclearn_lang', name);
    renderLangBar();
    document.getElementById('vw-input').placeholder = `Type any word in ${name}...`;
    vwBotMsg(`${selLang.flag} <b>${selLang.name}</b> (${selLang.native}) selected! Type any English word to get the ${selLang.name} translation. 🎯`);
  };

  // ── TOGGLE ─────────────────────────────────────────────────
  window.vwToggle = function() {
    const isLoggedIn = Boolean(localStorage.getItem('indiclearn_user') && localStorage.getItem('indiclearn_token'));
    if (!isLoggedIn) {
      window.location.href = '/login?next=' + encodeURIComponent('/vocab-chat') + '&msg=learn';
      return;
    }
    isOpen = !isOpen;
    const panel = document.getElementById('vw-panel');
    panel.style.display = isOpen ? 'flex' : 'none';
    if (isOpen) {
      renderLangBar();
      document.getElementById('vw-input').focus();
    }
  };

  // ── SEARCH ─────────────────────────────────────────────────
  window.vwSearch = async function() {
    if (!selLang) {
      vwBotMsg('👈 Please select a language from the bar above first!');
      return;
    }
    const input = document.getElementById('vw-input');
    const word = input.value.trim();
    if (!word) return;
    input.value = '';

    vwUserMsg(word);
    const lesson = vwCheckLesson(word);
    const tid = vwThinking();

    // try/finally guarantees the thinking spinner ALWAYS disappears,
    // even if vwCallAI throws something unexpected we didn't plan for.
    try {
      const data = await vwCallAI(word, selLang, lesson);
      if (!data || !data.native) {
        // Backend responded but gave us nothing usable — don't render
        // a broken/empty word card, show a friendly message instead.
        vwBotMsg('⚠️ I couldn\'t find a translation for that word — please try another one.');
      } else {
        vwWordCard(data, lesson);
      }
    } catch(e) {
      console.error('Vocab AI error:', e);
      // Show the backend's actual reason (invalid key / rate limit /
      // network / etc.) when available, instead of a generic message.
      vwBotMsg(`⚠️ ${e.message || 'Could not fetch translation. Please try again.'}`);
    } finally {
      vwRemoveThinking(tid);
    }
  };

  window.vwQuick = function(word) {
    if (!selLang) {
      vwBotMsg('👈 Select a language first!');
      return;
    }
    document.getElementById('vw-input').value = word;
    vwSearch();
  };

  // ── LESSON CHECK ───────────────────────────────────────────
  function vwCheckLesson(word) {
    const w = word.toLowerCase().trim();
    for (const [lid, words] of Object.entries(LESSON_VOCAB)) {
      if (words.some(lw => lw === w || lw.includes(w) || w.includes(lw))) {
        return { found:true, lessonId:lid, lessonName:LESSON_NAMES[lid]||lid, level:LEVEL_NAME[lid[0]]||'Beginner' };
      }
    }
    return { found:false };
  }

  // ── AI CALL — hits OUR backend only (never Google directly) ─
  async function vwCallAI(word, lang, lesson) {
    const token = localStorage.getItem('indiclearn_token') || '';
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = 'Bearer ' + token;

    const res = await fetch('/api/chatbot/translate', {
      method: 'POST',
      headers,
      credentials: 'same-origin',
      body: JSON.stringify({ word: word, language: lang.name })
    });

    if (res.status === 401) {
      window.location.href = '/login?next=' + encodeURIComponent('/vocab-chat') + '&msg=learn';
      throw new Error('Please login or register to start learning.');
    }

    let data;
    try {
      data = await res.json();
    } catch (e) {
      throw new Error(`Server error (HTTP ${res.status}). Please try again.`);
    }

    if (!res.ok || data.success === false) {
      throw new Error(data.message || data.error || 'Translation failed. Please try again.');
    }

    return data.data || data;
  }

  // ── RENDER ─────────────────────────────────────────────────
  function vwUserMsg(text) {
    vwRemoveWelcome();
    const chat = document.getElementById('vw-chat');
    const d = document.createElement('div');
    d.className = 'vw-msg usr';
    d.innerHTML = `<div class="vw-msg-av usr">👤</div><div class="vw-bubble usr">${esc(text)}</div>`;
    chat.appendChild(d); vwScroll();
  }

  function vwBotMsg(html) {
    vwRemoveWelcome();
    const chat = document.getElementById('vw-chat');
    const d = document.createElement('div');
    d.className = 'vw-msg';
    d.innerHTML = `<div class="vw-msg-av bot">🤖</div><div class="vw-bubble bot">${html}</div>`;
    chat.appendChild(d); vwScroll();
  }

  function vwThinking() {
    const chat = document.getElementById('vw-chat');
    const id = 'vwt_' + Date.now();
    const d = document.createElement('div');
    d.id = id; d.className = 'vw-msg';
    d.innerHTML = `<div class="vw-msg-av bot">🤖</div>
      <div class="vw-bubble bot" style="display:flex;align-items:center;gap:8px;">
        <div class="vw-dots"><span></span><span></span><span></span></div>
        <span style="font-size:.75rem;color:#6B7280">Looking up ${selLang?.name}...</span>
      </div>`;
    chat.appendChild(d); vwScroll();
    return id;
  }

  function vwRemoveThinking(id) {
    const el = document.getElementById(id);
    if (el) el.remove();
  }

  function vwWordCard(data, lesson) {
    const chat = document.getElementById('vw-chat');
    const badge = lesson.found
      ? `<span class="vw-badge found">✅ ${lesson.lessonName} · ${lesson.level}</span>`
      : `<span class="vw-badge new">✨ New Word</span>`;
    const pron = (data.pronunciation||'').replace(/'/g,"&#39;");
    const langName = selLang?.name || '';

    const d = document.createElement('div');
    d.className = 'vw-msg';
    d.innerHTML = `
      <div class="vw-msg-av bot">🤖</div>
      <div style="max-width:85%">
        <div class="vw-card">
          <div class="vw-card-top">
            <div class="vw-card-lang">${selLang?.flag} ${selLang?.name} · ${selLang?.native}</div>
            <div class="vw-card-word">${data.native||'—'}</div>
            <div class="vw-card-pron">📢 ${data.pronunciation||'—'}
              <button class="vw-speak" onclick="vwSpeak('${pron}','${langName}')">🔊</button>
            </div>
          </div>
          <div class="vw-card-body">
            ${badge}
            <div>
              <div class="vw-row-label">Meaning in ${selLang?.name}</div>
              <div class="vw-row-val">${data.meaning||'—'}</div>
            </div>
            <div>
              <div class="vw-row-label">Example Sentence</div>
              <div class="vw-row-val vw-sentence">${data.example_sentence||'—'}</div>
              <div class="vw-trans">↳ ${data.sentence_translation||'—'}</div>
            </div>
            <div>
              <div class="vw-row-label">Usage</div>
              <div class="vw-usage">💡 ${data.usage || data.usage_explanation || '—'}</div>
            </div>
          </div>
        </div>
      </div>`;
    chat.appendChild(d); vwScroll();
  }

  function vwRemoveWelcome() {
    const w = document.getElementById('vw-welcome');
    if (w) w.remove();
  }

  function vwScroll() {
    const chat = document.getElementById('vw-chat');
    setTimeout(() => { chat.scrollTop = chat.scrollHeight; }, 60);
  }

  function esc(s) {
    return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  }

  // ── VOICE ──────────────────────────────────────────────────
  window.vwVoice = function() {
    if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      vwBotMsg('Voice search needs Chrome browser 🎙️');
      return;
    }
    if (isRec) { recognition?.stop(); return; }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    recognition = new SR();
    recognition.lang = 'en-US';
    recognition.onstart = () => { isRec = true; document.getElementById('vw-mic').classList.add('rec'); };
    recognition.onresult = e => { document.getElementById('vw-input').value = e.results[0][0].transcript; };
    recognition.onend = () => { isRec = false; document.getElementById('vw-mic').classList.remove('rec'); };
    recognition.start();
  };

  // ── SPEAK ──────────────────────────────────────────────────
  window.vwSpeak = function(text, langName) {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(text);
    utt.rate = 0.8;
    const map = {Tamil:'ta',Hindi:'hi',Telugu:'te',Kannada:'kn',Malayalam:'ml',Bengali:'bn',Marathi:'mr',Gujarati:'gu',Punjabi:'pa',Urdu:'ur',Nepali:'ne',Sanskrit:'sa'};
    const code = map[langName];
    if (code) {
      const v = window.speechSynthesis.getVoices().find(v => v.lang.startsWith(code));
      if (v) utt.voice = v;
    }
    window.speechSynthesis.speak(utt);
  };

  // Pre-load voices
  if ('speechSynthesis' in window) window.speechSynthesis.getVoices();

  // If lang already selected, update status
  if (selLang) {
    setTimeout(() => {
      document.getElementById('vw-status').textContent = selLang.flag + ' ' + selLang.native + ' · ' + selLang.name;
    }, 100);
  }

})();