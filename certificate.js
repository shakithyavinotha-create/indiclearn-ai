// ===== certificate.js — Certificate of Completion (on-screen, print/save) =====
// Depends on helpers from app.js: getProgress, saveProgress, getCompletedLessons,
// _migrateCompletedLessonsIfNeeded, loadLanguages, showToast, checkBadges

const CERT_FONTS_URL = 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600&family=JetBrains+Mono:wght@500&display=swap';
const HTML2CANVAS_URL = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';

function _ensureCertFontsLoaded(doc) {
  if (!doc.querySelector('link[data-cert-fonts]')) {
    const link = doc.createElement('link');
    link.rel = 'stylesheet';
    link.href = CERT_FONTS_URL;
    link.setAttribute('data-cert-fonts', '1');
    doc.head.appendChild(link);
  }
}

function _loadHtml2Canvas() {
  return new Promise((resolve, reject) => {
    if (window.html2canvas) return resolve(window.html2canvas);
    const s = document.createElement('script');
    s.src = HTML2CANVAS_URL;
    s.onload = () => resolve(window.html2canvas);
    s.onerror = reject;
    document.head.appendChild(s);
  });
}

// ---- Completion + certificate data helpers ----
// A language is "complete" once its bucket in completedLessons has all 30
// lesson ids (b1-b10, i1-i10, a1-a10).
function isLanguageComplete(lang) {
  return getCompletedLessons(lang).length >= 30;
}

function getCompletedLanguages() {
  let p = getProgress();
  p = _migrateCompletedLessonsIfNeeded(p);
  return Object.keys(p.completedLessons).filter(isLanguageComplete);
}

function getCertificateRecord(lang) {
  const p = getProgress();
  return (p.certificates && p.certificates[lang]) || null;
}

function issueOrUpdateCertificate(lang, name) {
  let p = getProgress();
  if (!p.certificates) p.certificates = {};
  const isNew = !p.certificates[lang];
  if (isNew) {
    p.certificates[lang] = {
      name,
      date: new Date().toISOString(),
      id: 'IL-' + lang.slice(0, 3).toUpperCase() + '-' + Date.now().toString(36).toUpperCase()
    };
  } else if (name) {
    p.certificates[lang].name = name;
  }
  saveProgress(p);
  if (isNew && typeof checkBadges === 'function') checkBadges();
  return p.certificates[lang];
}

// ---- Visual building blocks (kolam-inspired corner flourish + wax-seal emblem) ----
function _flourishSVG(color) {
  return `<svg viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg">
    <circle cx="8" cy="8" r="2.4" fill="${color}"/>
    <path d="M8 8 Q 8 32 32 32" stroke="${color}" stroke-width="1.3" fill="none"/>
    <path d="M8 8 Q 8 50 50 50" stroke="${color}" stroke-width="1" fill="none" opacity=".45"/>
    <circle cx="32" cy="32" r="1.5" fill="${color}"/>
    <circle cx="50" cy="50" r="1.1" fill="${color}" opacity=".6"/>
  </svg>`;
}

function _sealSVG(letter, color) {
  return `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
    <circle cx="60" cy="60" r="54" fill="none" stroke="${color}" stroke-width="2"/>
    <circle cx="60" cy="60" r="46" fill="none" stroke="${color}" stroke-width="1"/>
    <circle cx="60" cy="60" r="46" fill="none" stroke="${color}" stroke-width=".5" stroke-dasharray="2 4"/>
    <text x="60" y="77" text-anchor="middle" font-family="'Cormorant Garamond', serif" font-size="48" font-weight="700" fill="${color}">${letter}</text>
  </svg>`;
}

async function _resolveLangMeta(lang) {
  const langs = await loadLanguages();
  return langs.find(l => l.name === lang) || { name: lang, native: '', color: '#B8860B' };
}

function _certificateCSS() {
  return `
    .cert-card{position:relative;background:linear-gradient(180deg,#FBF6EA 0%,#F5EDDC 100%);border-radius:6px;
      padding:56px 60px 44px;font-family:'Poppins',sans-serif;color:#2A2118;
      box-shadow:inset 0 0 0 1px rgba(184,134,11,.35),inset 0 0 0 9px #FBF6EA,inset 0 0 0 10px var(--cert-accent);
      width:900px;max-width:100%;box-sizing:border-box;}
    .cert-corner{position:absolute;width:58px;height:58px;opacity:.85;}
    .cert-tl{top:14px;left:14px;} .cert-tr{top:14px;right:14px;transform:scaleX(-1);}
    .cert-bl{bottom:14px;left:14px;transform:scaleY(-1);} .cert-br{bottom:14px;right:14px;transform:scale(-1,-1);}
    .cert-eyebrow{text-align:center;letter-spacing:.32em;font-size:.7rem;font-weight:600;color:var(--cert-accent);text-transform:uppercase;margin-bottom:8px;}
    .cert-title{text-align:center;font-family:'Cormorant Garamond',serif;font-weight:700;font-size:2.5rem;margin:0 0 30px;}
    .cert-title em{color:var(--cert-accent);font-style:italic;}
    .cert-presented{text-align:center;font-size:.8rem;letter-spacing:.1em;color:#6B5D48;text-transform:uppercase;margin-bottom:10px;}
    .cert-name{text-align:center;font-family:'Cormorant Garamond',serif;font-style:italic;font-weight:600;font-size:2.4rem;color:var(--cert-accent);margin-bottom:10px;}
    .cert-rule{width:220px;height:1px;background:linear-gradient(90deg,transparent,var(--cert-accent),transparent);margin:0 auto 24px;}
    .cert-body{text-align:center;font-size:.95rem;line-height:1.85;color:#4A3E2E;max-width:560px;margin:0 auto 38px;}
    .cert-footer{display:flex;align-items:center;justify-content:center;gap:40px;}
    .cert-seal-wrap{width:86px;flex-shrink:0;}
    .cert-meta{font-size:.78rem;color:#6B5D48;display:flex;flex-direction:column;gap:10px;font-family:'JetBrains Mono',monospace;}
    .cert-meta b{display:block;font-size:.64rem;text-transform:uppercase;letter-spacing:.1em;color:var(--cert-accent);font-weight:700;margin-bottom:3px;font-family:'Poppins',sans-serif;}
  `;
}

function _certificateMarkup(langMeta, cert) {
  const color = langMeta.color || '#B8860B';
  const initial = (langMeta.native && langMeta.native.trim().charAt(0)) || langMeta.name.charAt(0);
  const dateStr = new Date(cert.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  return `
  <div class="cert-card" style="--cert-accent:${color}">
    <div class="cert-corner cert-tl">${_flourishSVG(color)}</div>
    <div class="cert-corner cert-tr">${_flourishSVG(color)}</div>
    <div class="cert-corner cert-bl">${_flourishSVG(color)}</div>
    <div class="cert-corner cert-br">${_flourishSVG(color)}</div>
    <div class="cert-eyebrow">Certificate of Completion</div>
    <div class="cert-title">IndicLearn <em>AI</em></div>
    <div class="cert-presented">This is to certify that</div>
    <div class="cert-name">${cert.name}</div>
    <div class="cert-rule"></div>
    <div class="cert-body">
      has successfully completed all 30 lessons of the
      <strong>${langMeta.name}${langMeta.native ? ' · ' + langMeta.native : ''}</strong>
      language course &mdash; Beginner, Intermediate and Advanced &mdash; on IndicLearn AI.
    </div>
    <div class="cert-footer">
      <div class="cert-seal-wrap">${_sealSVG(initial, color)}</div>
      <div class="cert-meta">
        <div><b>Issued</b>${dateStr}</div>
        <div><b>Certificate ID</b>${cert.id}</div>
      </div>
    </div>
  </div>`;
}

// ---- Modal open/close ----
function closeCertificateModal() {
  const el = document.getElementById('cert-overlay');
  if (el) el.remove();
}

async function openCertificateModal(lang) {
  if (!isLanguageComplete(lang)) {
    showToast('Complete all 30 lessons in ' + lang + ' first!');
    return;
  }
  let cert = getCertificateRecord(lang);
  if (!cert) {
    const name = (prompt('Enter your name for the certificate:') || '').trim();
    if (!name) return;
    cert = issueOrUpdateCertificate(lang, name);
  }

  _ensureCertFontsLoaded(document);
  const langMeta = await _resolveLangMeta(lang);

  closeCertificateModal();
  const overlay = document.createElement('div');
  overlay.id = 'cert-overlay';
  overlay.style.cssText = 'position:fixed;inset:0;background:rgba(15,20,35,.72);display:flex;align-items:center;justify-content:center;z-index:10000;padding:24px;overflow:auto;';
  overlay.innerHTML = `
    <style>${_certificateCSS()}</style>
    <div style="background:#0F1A33;border-radius:20px;padding:26px;max-width:960px;width:100%;box-shadow:0 30px 80px rgba(0,0,0,.5);">
      <div id="cert-render-target">${_certificateMarkup(langMeta, cert)}</div>
      <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:18px;flex-wrap:wrap;">
        <button class="btn btn-outline" style="color:#fff;border-color:rgba(255,255,255,.4);" onclick="editCertificateName('${lang.replace(/'/g, "\\'")}')">✏️ Edit Name</button>
        <button class="btn btn-outline" style="color:#fff;border-color:rgba(255,255,255,.4);" onclick="printCertificate()">🖨️ Print</button>
        <button class="btn btn-primary" onclick="downloadCertificateImage('${lang.replace(/'/g, "\\'")}')">⬇️ Save as Image</button>
        <button class="btn btn-outline" style="color:#fff;border-color:rgba(255,255,255,.4);" onclick="closeCertificateModal()">Close</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) closeCertificateModal(); });
}

async function editCertificateName(lang) {
  const current = getCertificateRecord(lang);
  const name = (prompt('Edit recipient name:', current ? current.name : '') || '').trim();
  if (!name) return;
  issueOrUpdateCertificate(lang, name);
  await openCertificateModal(lang);
}

function printCertificate() {
  const target = document.getElementById('cert-render-target');
  if (!target) return;
  const w = window.open('', '_blank', 'width=1000,height=760');
  w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Certificate</title>
    <link rel="stylesheet" href="${CERT_FONTS_URL}">
    <style>
      body{margin:0;display:flex;align-items:center;justify-content:center;background:#fff;padding:20px;}
      ${_certificateCSS()}
      @media print { body{padding:0;} .cert-card{box-shadow:none;} }
    </style></head><body>${target.innerHTML}</body></html>`);
  w.document.close();
  w.onload = () => { w.focus(); w.print(); };
}

async function downloadCertificateImage(lang) {
  const target = document.querySelector('#cert-render-target .cert-card');
  if (!target) return;
  showToast('Preparing image...');
  try {
    const html2canvas = await _loadHtml2Canvas();
    const canvas = await html2canvas(target, { scale: 2, backgroundColor: '#FBF6EA' });
    const link = document.createElement('a');
    link.download = 'IndicLearn-Certificate-' + lang + '.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
  } catch (e) {
    showToast('❌ Could not generate image, try Print instead.');
  }
}