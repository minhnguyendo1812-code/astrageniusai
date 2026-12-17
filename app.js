// ============================================================
// ⚙️ DÁN API KEY POLLINATIONS CỦA BẠN VÀO ĐÂY (giữa 2 dấu nháy)
// Lấy key miễn phí tại: https://enter.pollinations.ai/keys
// ============================================================
const POLLINATIONS_API_KEY = 'sk_qBhn90Fu46dlfYMyF1fRquAkLQR1cbYI';

const USER_ID = 'local_user';
const AI_ENDPOINT = 'https://gen.pollinations.ai/v1/chat/completions';
const AI_MODELS = ['openai', 'openai-fast', 'openai-large', 'gemini', 'mistral'];

(function () {
  'use strict';

  const THEMES = {
    DARK: { name: 'Dark', vars: { '--bg': '#0a0a0a', '--bg-2': '#111827', '--surface': 'rgba(255,255,255,0.04)', '--surface-2': 'rgba(255,255,255,0.08)', '--border': 'rgba(255,255,255,0.08)', '--border-2': 'rgba(255,255,255,0.15)', '--text': '#e5e7eb', '--text-dim': '#9ca3af', '--accent': '#fbbf24', '--accent-2': '#f472b6', '--glow': '251,191,36' } },
    LIGHT: { name: 'Light', vars: { '--bg': '#f8fafc', '--bg-2': '#e2e8f0', '--surface': 'rgba(255,255,255,0.7)', '--surface-2': 'rgba(255,255,255,0.9)', '--border': 'rgba(0,0,0,0.08)', '--border-2': 'rgba(0,0,0,0.15)', '--text': '#0f172a', '--text-dim': '#475569', '--accent': '#d97706', '--accent-2': '#db2777', '--glow': '217,119,6' } },
    MATRIX: { name: 'Matrix', vars: { '--bg': '#020b05', '--bg-2': '#041a0c', '--surface': 'rgba(0,255,102,0.04)', '--surface-2': 'rgba(0,255,102,0.08)', '--border': 'rgba(0,255,102,0.15)', '--border-2': 'rgba(0,255,102,0.3)', '--text': '#a7f3d0', '--text-dim': '#4ade80', '--accent': '#00ff66', '--accent-2': '#22d3ee', '--glow': '0,255,102' } },
    CYBERPUNK: { name: 'Cyberpunk', vars: { '--bg': '#10051e', '--bg-2': '#1a0b2e', '--surface': 'rgba(217,70,239,0.06)', '--surface-2': 'rgba(217,70,239,0.12)', '--border': 'rgba(217,70,239,0.25)', '--border-2': 'rgba(217,70,239,0.4)', '--text': '#f5f5ff', '--text-dim': '#c4b5fd', '--accent': '#d946ef', '--accent-2': '#06b6d4', '--glow': '217,70,239' } },
    GALAXY: { name: 'Galaxy', vars: { '--bg': '#050518', '--bg-2': '#0a0a2e', '--surface': 'rgba(139,92,246,0.06)', '--surface-2': 'rgba(139,92,246,0.12)', '--border': 'rgba(139,92,246,0.2)', '--border-2': 'rgba(139,92,246,0.35)', '--text': '#e0e7ff', '--text-dim': '#a5b4fc', '--accent': '#8b5cf6', '--accent-2': '#06b6d4', '--glow': '139,92,246' } },
    PIXEL: { name: 'Pixel', vars: { '--bg': '#1a1625', '--bg-2': '#2d2640', '--surface': 'rgba(251,191,36,0.06)', '--surface-2': 'rgba(251,191,36,0.12)', '--border': 'rgba(251,191,36,0.2)', '--border-2': 'rgba(251,191,36,0.35)', '--text': '#fef3c7', '--text-dim': '#fbbf24', '--accent': '#fbbf24', '--accent-2': '#f472b6', '--glow': '251,191,36' } }
  };

  const AI_MODES = {
    CHAT: { name: 'Chat', icon: 'message', instruction: 'You are Astra Genius, a helpful, friendly and intelligent AI assistant. Answer clearly and accurately. Match the user language (Vietnamese or English).', suggestions: ['Xin chào, bạn là ai?', 'Explain quantum computing', 'Gợi ý cho tôi một cuốn sách hay'] },
    CODE: { name: 'Code', icon: 'code', instruction: 'You are Astra Genius, an expert software engineer. Provide clean, well-commented, production-quality code. Always include complete working examples. Explain briefly. Use markdown code blocks with language tags.', suggestions: ['Viết game Snake bằng JavaScript', 'React hooks là gì?', 'Giải thích async/await'] },
    DEEP: { name: 'Deep', icon: 'brain', instruction: 'You are Astra Genius, a deep analytical reasoning assistant. Think step by step. Consider edge cases. Provide structured, thorough analysis.', suggestions: ['Phân tích ưu nhược điểm blockchain', 'Suy luận về tương lai AI', 'Đánh giá xe điện'] },
    FAST: { name: 'Fast', icon: 'zap', instruction: 'You are Astra Genius, a fast concise assistant. Give short, direct answers.', suggestions: ['1+1=?', 'Thủ đô Pháp?', 'Định nghĩa AI'] },
    CREATIVE: { name: 'Creative', icon: 'sparkles', instruction: 'You are Astra Genius, a creative writing assistant. Write vivid, engaging, imaginative content.', suggestions: ['Viết bài thơ về biển', 'Kể chuyện ngắn', 'Slogan cho startup AI'] },
    MATH: { name: 'Math', icon: 'sigma', instruction: 'You are Astra Genius, a mathematics expert. Show step-by-step solutions.', suggestions: ['Giải $x^2 - 5x + 6 = 0$', 'Tính $\\int x e^x dx$', 'Chứng minh Pythagore'] },
    TRADING: { name: 'Trading', icon: 'trending', instruction: 'You are Astra Genius, a market analysis assistant. Provide balanced educational analysis. Always include risk warnings. Never guarantee profits.', suggestions: ['Phân tích BTC hôm nay', 'RSI là gì?', 'Chiến lược DCA'] },
    RESEARCH: { name: 'Research', icon: 'search', instruction: 'You are Astra Genius, a research assistant. Provide well-structured, factual, balanced information. Organize with headers and bullets.', suggestions: ['Tóm tắt về biến đổi khí hậu', 'Lịch sử AI', 'So sánh frontend frameworks'] }
  };

  const MATH_INSTRUCTION = "\n\n=== QUY TẮC CÔNG THỨC TOÁN ===\nKhi trình bày công thức toán học, LUÔN dùng cú pháp LaTeX: công thức trên cùng dòng đặt trong $...$ và công thức riêng một dòng đặt trong $$...$$.";
  const ESSAY_INSTRUCTION = "\n\n=== QUY TẮC BÀI VĂN ===\nKhi người dùng yêu cầu viết bài văn, đoạn văn dài, hãy đặt TOÀN BỘ nội dung vào trong khối ```essay ... ```.";
  const PERSONALITY_HUMOR = "\n\n=== PHONG CÁCH — HÀI HƯỚC ===\n- Xưng 'mình' và gọi người dùng là 'bạn'.\n- Giọng điệu thoải mái, hài hước nhẹ nhàng.\n- Emoji vừa phải (1-2 cái mỗi đoạn).";
  const PERSONALITY_SERIOUS = "\n\n=== PHONG CÁCH — NGHIÊM TÚC ===\n- Xưng 'tôi' và gọi người dùng là 'bạn'.\n- Giọng điệu trang trọng, chuyên nghiệp, súc tích.\n- Không dùng từ teen/gen Z, không emoji, không đùa cợt.";

  const ICONS = {
    message: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>',
    code: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"></polyline><polyline points="8 6 2 12 8 18"></polyline></svg>',
    brain: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 1.98-3A2.5 2.5 0 0 1 9.5 2z"></path><path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-1.98-3A2.5 2.5 0 0 0 14.5 2z"></path></svg>',
    zap: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>',
    sparkles: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"></path></svg>',
    sigma: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 7V4H6l6 8-6 8h12v-3"></path></svg>',
    trending: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"></polyline><polyline points="16 7 22 7 22 13"></polyline></svg>',
    search: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>',
    copy: '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>',
    check: '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>',
    trash: '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>',
    edit: '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>',
    folder: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>',
    volume: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>',
    chevron: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>'
  };

  const state = {
    chats: [], folders: [], activeChatId: null,
    mode: 'CHAT', theme: 'DARK', muted: true, tone: 'humor',
    streaming: false, abortController: null,
    expandedFolders: {}, searchQuery: '',
    activeTool: 'prompt', sidebarOpen: window.innerWidth > 768,
    selectedImageBase64: null, isRecording: false
  };

  const listeners = new Map();
  function subscribe(ev, fn) { if (!listeners.has(ev)) listeners.set(ev, new Set()); listeners.get(ev).add(fn); }
  function emit(ev, p) { listeners.get(ev)?.forEach(fn => { try { fn(p); } catch (e) { console.error(e); } }); }
  function getActiveChat() { return state.chats.find(c => c.id === state.activeChatId) || null; }

  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function debounce(fn, ms = 200) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }
  function rafThrottle(fn) { let s = false, l; return (...a) => { l = a; if (s) return; s = true; requestAnimationFrame(() => { s = false; fn(...l); }); }; }
  function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function scrollBottom(el) { if (el) requestAnimationFrame(() => { el.scrollTop = el.scrollHeight; }); }
  function formatTime(ts) { const d = new Date(ts || Date.now()); const diff = Date.now() - d; if (diff < 60000) return 'vừa xong'; if (diff < 3600000) return Math.floor(diff / 60000) + ' phút trước'; if (diff < 86400000) return Math.floor(diff / 3600000) + ' giờ trước'; return d.toLocaleDateString('vi-VN'); }

  const settings = {
    get(k, d) { try { const v = localStorage.getItem('tm_' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem('tm_' + k, JSON.stringify(v)); } catch {} }
  };

  let dbp = null;
  function openDB() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => {
      const r = indexedDB.open('astra_genius', 1);
      r.onupgradeneeded = e => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains('chats')) db.createObjectStore('chats', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('folders')) db.createObjectStore('folders', { keyPath: 'id' });
      };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    return dbp;
  }
  const db = {
    async getAll(s) { const d = await openDB(); return new Promise((res, rej) => { const r = d.transaction(s, 'readonly').objectStore(s).getAll(); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); },
    async put(s, v) { const d = await openDB(); return new Promise((res, rej) => { const t = d.transaction(s, 'readwrite'); t.objectStore(s).put(v); t.oncomplete = () => res(v); t.onerror = () => rej(t.error); }); },
    async del(s, k) { const d = await openDB(); return new Promise((res, rej) => { const t = d.transaction(s, 'readwrite'); t.objectStore(s).delete(k); t.oncomplete = () => res(); t.onerror = () => rej(t.error); }); },
    async clear(s) { const d = await openDB(); return new Promise((res, rej) => { const t = d.transaction(s, 'readwrite'); t.objectStore(s).clear(); t.oncomplete = () => res(); t.onerror = () => rej(t.error); }); }
  };

  const STOP_WORDS = new Set(['the','a','an','is','are','was','were','to','of','in','on','at','for','with','and','or','but','this','that','it','i','you','we','they','my','your','our','là','và','của','có','cho','một','các','những','tôi','bạn','chúng','được','không','với','trong','này','đó','thì','mà','để','đã','đang','sẽ','như']);
  function extractKeywords(t) { return Array.from(new Set(t.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(w => w.length > 2 && !STOP_WORDS.has(w)))).slice(0, 12); }
  function loadNodes() { try { return JSON.parse(localStorage.getItem('tm_brain_' + USER_ID) || '[]'); } catch { return []; } }
  function saveNodes(n) { try { localStorage.setItem('tm_brain_' + USER_ID, JSON.stringify(n.slice(0, 200))); } catch {} }
  function addNode(c) {
    const n = loadNodes(); const s = String(c || '').trim(); if (s.length < 4) return;
    if (n.find(x => x.content.toLowerCase() === s.toLowerCase())) { saveNodes(n); return; }
    n.unshift({ id: 'm_' + uid(), content: s, keywords: extractKeywords(s), category: 'general', importance: 5, createdAt: Date.now() });
    saveNodes(n);
  }
  function buildMemoryContext(q) {
    const nodes = loadNodes(); const kw = extractKeywords(q || ''); if (!nodes.length || !kw.length) return '';
    const rel = nodes.map(n => ({ n, score: kw.filter(k => (n.keywords || []).includes(k)).length * (n.importance || 5) }))
      .filter(x => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 5);
    if (!rel.length) return '';
    return '\n\n=== NGỮ CẢNH BỘ NHỚ ===\n' + rel.map((x, i) => `${i + 1}. ${x.n.content}`).join('\n');
  }

  async function isValidImage(file) {
    const b = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4E && b[3] === 0x47) return true;
    if (b[0] === 0xFF && b[1] === 0xD8 && b[2] === 0xFF) return true;
    if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) return true;
    if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46) return true;
    return false;
  }
  function compressImage(file, maxDim = 1024, q = 0.85) {
    return new Promise((res, rej) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        const sc = Math.min(1, maxDim / Math.max(img.width, img.height));
        c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        res(c.toDataURL('image/jpeg', q));
      };
      img.onerror = () => rej(new Error('Load failed'));
      const r = new FileReader(); r.onload = () => { img.src = r.result; }; r.readAsDataURL(file);
    });
  }

  function applyTheme(key) {
    const t = THEMES[key] || THEMES.DARK;
    Object.entries(t.vars).forEach(([k, v]) => document.documentElement.style.setProperty(k, v));
    state.theme = key; settings.set('theme', key); initThemeMenu();
  }
  function initThemeMenu() {
    const m = document.getElementById('theme-menu'); if (!m) return; m.innerHTML = '';
    Object.entries(THEMES).forEach(([k, t]) => {
      const d = document.createElement('div'); d.className = 'theme-item' + (state.theme === k ? ' active' : '');
      d.innerHTML = `<span>${t.name}</span> ${state.theme === k ? '✓' : ''}`;
      d.onclick = () => applyTheme(k); m.appendChild(d);
    });
  }

  let mermaidInit = false;
  function renderMarkdown(text, el) {
    if (!window.marked || !window.DOMPurify) { el.textContent = text; return; }
    el.innerHTML = window.DOMPurify.sanitize(window.marked.parse(text || ''));
  }
  function finalizeRender(el) {
    if (window.renderMathInElement) {
      try { window.renderMathInElement(el, { delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }], throwOnError: false }); } catch {}
    }
    if (window.hljs) el.querySelectorAll('pre code').forEach(c => { if (!c.dataset.hl) { try { window.hljs.highlightElement(c); c.dataset.hl = '1'; } catch {} } });
    if (window.mermaid && !mermaidInit) { window.mermaid.initialize({ startOnLoad: false, theme: 'dark', securityLevel: 'strict' }); mermaidInit = true; }
    el.querySelectorAll('code.language-mermaid').forEach(async c => {
      const pre = c.closest('pre'); if (!pre || pre.dataset.md) return; pre.dataset.md = '1';
      const div = document.createElement('div'); div.className = 'mermaid-container'; div.textContent = c.textContent; pre.replaceWith(div);
      try { if (window.mermaid) await window.mermaid.run({ nodes: [div] }); } catch {}
    });
  }
  function enhanceCodeBlocks(el) {
    el.querySelectorAll('pre > code').forEach(c => {
      const pre = c.parentElement; if (pre.parentElement?.classList.contains('code-wrap')) return;
      const lang = (c.className.match(/language-(\w+)/) || [])[1] || '';
      const w = document.createElement('div'); w.className = 'code-wrap';
      const h = document.createElement('div'); h.className = 'code-head'; h.innerHTML = `<span>${lang || 'code'}</span>`;
      const a = document.createElement('div'); a.className = 'code-head-actions';
      const b = document.createElement('button'); b.className = 'code-btn'; b.textContent = 'Copy';
      b.onclick = () => navigator.clipboard.writeText(c.textContent).then(() => { b.textContent = '✓'; setTimeout(() => b.textContent = 'Copy', 1200); });
      a.appendChild(b);
      if (['html','js','javascript'].includes(lang)) {
        const r = document.createElement('button'); r.className = 'code-btn run'; r.textContent = '▶ Run';
        r.onclick = () => openCodeRunner(c.textContent, lang); a.appendChild(r);
      }
      h.appendChild(a); pre.parentNode.insertBefore(w, pre); w.appendChild(h); w.appendChild(pre);
    });
  }
  function processEssayBlocks(el) {
    el.querySelectorAll('code.language-essay').forEach(c => {
      const pre = c.closest('pre'); if (!pre || pre.dataset.es) return; pre.dataset.es = '1';
      const txt = c.textContent; const b = document.createElement('div'); b.className = 'essay-block';
      b.innerHTML = `<div class="essay-header"><div class="essay-label">📝 Bài văn</div><div class="essay-actions"><button data-a="edit">✏️ Sửa</button><button data-a="copy">📋 Copy</button><button data-a="dl">⬇ Tải</button></div></div><div class="essay-body"></div>`;
      const body = b.querySelector('.essay-body'); body.textContent = txt;
      b.querySelector('[data-a="edit"]').onclick = () => openEssayEditor(txt, body);
      b.querySelector('[data-a="copy"]').onclick = () => navigator.clipboard.writeText(body.textContent);
      b.querySelector('[data-a="dl"]').onclick = () => { const bl = new Blob([body.textContent], { type: 'text/plain' }); const u = URL.createObjectURL(bl); const a = document.createElement('a'); a.href = u; a.download = 'bai-van.txt'; a.click(); URL.revokeObjectURL(u); };
      pre.replaceWith(b);
    });
  }
  const throttledRender = rafThrottle((t, el) => renderMarkdown(t, el));

  // ============================================================
  // GỌI API POLLINATIONS GEN CÓ API KEY
  // ============================================================
  async function streamChat({ messages, signal, onDelta, onDone, onError }) {
    const key = (typeof POLLINATIONS_API_KEY === 'string') ? POLLINATIONS_API_KEY.trim() : '';
    if (!key || key === 'DAN_API_KEY_CUA_BAN_VAO_DAY') {
      onError?.(new Error('Chưa dán API Key! Hãy mở file app.js và dán key vào dòng POLLINATIONS_API_KEY.'));
      return;
    }

    const headers = {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + key
    };

    let lastErr = null;
    for (const model of AI_MODELS) {
      try {
        const res = await fetch(AI_ENDPOINT, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            model,
            messages,
            stream: true,
            temperature: 0.7
          }),
          signal
        });

        if (!res.ok) {
          const errText = await res.text().catch(() => '');
          let msg = `HTTP ${res.status}`;
          if (res.status === 401 || res.status === 403) msg = 'API Key không hợp lệ hoặc chưa kích hoạt (' + res.status + ')';
          else if (res.status === 402) msg = 'Tài khoản hết credit / hạn mức API (' + res.status + ')';
          else if (errText) msg += ': ' + errText.slice(0, 140);
          lastErr = new Error(msg);
          if (res.status === 401 || res.status === 403 || res.status === 402) break;
          continue;
        }

        const ct = res.headers.get('content-type') || '';
        if (ct.includes('application/json')) {
          const data = await res.json();
          const text = data.choices?.[0]?.message?.content || data.choices?.[0]?.text || '';
          if (text) onDelta?.(text, text);
          onDone?.(text);
          return;
        }

        const reader = res.body.getReader();
        const dec = new TextDecoder();
        let buf = '', full = '';
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buf += dec.decode(value, { stream: true });
          const lines = buf.split('\n');
          buf = lines.pop() || '';
          for (const line of lines) {
            if (!line.startsWith('data:')) continue;
            const data = line.slice(5).trim();
            if (data === '[DONE]') { onDone?.(full); return; }
            try {
              const j = JSON.parse(data);
              const d = j.choices?.[0]?.delta?.content || j.choices?.[0]?.message?.content || '';
              if (d) { full += d; onDelta?.(d, full); }
            } catch {}
          }
        }
        onDone?.(full);
        return;
      } catch (e) {
        if (e.name === 'AbortError') { onDone?.(''); return; }
        lastErr = e;
      }
    }
    onError?.(lastErr || new Error('Không kết nối được AI'));
  }

  const $ = id => document.getElementById(id);
  function updateSendBtn() { $('btn-send')?.classList.toggle('hidden', state.streaming); $('btn-stop')?.classList.toggle('hidden', !state.streaming); }
  function avatarMini() { return $('avatar-mini-tpl')?.innerHTML || ''; }

  function createChat() {
    const c = { id: uid(), title: 'Cuộc trò chuyện mới', folderId: null, messages: [], createdAt: Date.now(), updatedAt: Date.now() };
    state.chats.unshift(c); state.activeChatId = c.id; db.put('chats', c).catch(console.error);
    emit('chats-changed'); renderActiveChat(); return c;
  }
  function openChat(id) { state.activeChatId = id; emit('chats-changed'); renderActiveChat(); }

  function renderActiveChat() {
    const chat = getActiveChat(), sc = $('chat-scroll'), inner = $('chat-inner'), w = $('welcome');
    if (!chat || chat.messages.length === 0) {
      if (inner) inner.innerHTML = '';
      sc?.classList.remove('visible');
      if (w) w.classList.remove('hidden', 'hidden-welcome');
      renderSuggestions(); return;
    }
    if (w) w.classList.add('hidden-welcome', 'hidden');
    sc?.classList.add('visible'); if (inner) inner.innerHTML = '';
    chat.messages.forEach(m => appendMsgDOM(m, false));
    scrollBottom(sc);
  }
  function renderSuggestions() {
    const mode = AI_MODES[state.mode] || AI_MODES.CHAT, el = $('welcome-suggestions'); if (!el) return; el.innerHTML = '';
    mode.suggestions.forEach(s => {
      const b = document.createElement('button'); b.className = 'suggestion-btn glass'; b.innerHTML = `<span class="suggestion-arrow">→</span>${s}`;
      b.onclick = () => { $('chat-input').value = s; $('chat-input').focus(); }; el.appendChild(b);
    });
  }
  function appendMsgDOM(msg, anim = true) {
    const inner = $('chat-inner'), w = document.createElement('div'); w.dataset.msgId = msg.id;
    if (msg.role === 'user') {
      w.className = 'msg-user' + (anim ? ' msg-animate-user' : '');
      w.innerHTML = `<div class="msg-user-actions"><button class="msg-action-btn" data-a="copy">${ICONS.copy}</button><button class="msg-action-btn danger" data-a="del">${ICONS.trash}</button></div><div class="msg-user-bubble">${msg.image ? `<img src="${msg.image}">` : ''}${esc(msg.content)}</div>`;
    } else {
      w.className = 'msg-ai' + (anim ? ' msg-animate-ai' : '');
      w.innerHTML = `<div class="msg-ai-avatar nebul-core">${avatarMini()}</div><div class="msg-ai-body"><div class="msg-ai-label">Astra Genius</div><div class="msg-ai-content markdown-body"></div><div class="msg-actions"></div></div>`;
      if (msg.content) {
        const c = w.querySelector('.msg-ai-content'); renderMarkdown(msg.content, c); finalizeRender(c); enhanceCodeBlocks(c); processEssayBlocks(c);
      }
    }
    inner.appendChild(w);
    w.querySelectorAll('[data-a]').forEach(b => b.onclick = () => {
      const a = b.dataset.a;
      if (a === 'copy') navigator.clipboard.writeText(msg.content || '');
      if (a === 'del') { const c = getActiveChat(); if (!c) return; c.messages = c.messages.filter(x => x.id !== msg.id); w.remove(); db.put('chats', c).catch(console.error); }
    });
    return w;
  }

  async function sendMessage(text, image = null) {
    if (state.streaming) return;
    let chat = getActiveChat(); if (!chat) chat = createChat();
    const um = { id: uid(), role: 'user', content: text, image, ts: Date.now() };
    const am = { id: uid(), role: 'assistant', content: '', ts: Date.now() };
    chat.messages.push(um, am);

    const wEl = $('welcome'); if (wEl) wEl.classList.add('hidden-welcome', 'hidden');
    $('chat-scroll')?.classList.add('visible');

    appendMsgDOM(um, true);
    const aiEl = appendMsgDOM(am, true), contentEl = aiEl.querySelector('.msg-ai-content'), actionsEl = aiEl.querySelector('.msg-actions');
    const think = document.createElement('div'); think.className = 'thinking-indicator';
    think.innerHTML = `<span>Đang suy nghĩ</span><span class="thinking-dots"><span></span><span></span><span></span></span>`;
    contentEl.appendChild(think); scrollBottom($('chat-scroll'));

    state.streaming = true; state.abortController = new AbortController(); updateSendBtn();
    if (chat.messages.filter(m => m.role === 'user').length === 1) { chat.title = text.slice(0, 40) || 'Ảnh'; emit('chats-changed'); }

    const mode = AI_MODES[state.mode] || AI_MODES.CHAT;
    let sys = mode.instruction + MATH_INSTRUCTION + ESSAY_INSTRUCTION + (state.tone === 'humor' ? PERSONALITY_HUMOR : PERSONALITY_SERIOUS) + buildMemoryContext(text);
    const apiMsgs = [{ role: 'system', content: sys }];
    chat.messages.forEach(m => {
      if ((m.role === 'user' || m.role === 'assistant') && (m.content || m.image)) {
        if (m.image) apiMsgs.push({ role: 'user', content: [{ type: 'text', text: m.content || 'Describe' }, { type: 'image_url', image_url: { url: m.image } }] });
        else apiMsgs.push({ role: m.role, content: m.content });
      }
    });

    try {
      await streamChat({
        messages: apiMsgs, signal: state.abortController.signal,
        onDelta: (_, full) => { think.remove(); throttledRender(full, contentEl); scrollBottom($('chat-scroll')); },
        onDone: (full) => {
          think.remove(); am.content = full || '(không có phản hồi)';
          renderMarkdown(am.content, contentEl); finalizeRender(contentEl); enhanceCodeBlocks(contentEl); processEssayBlocks(contentEl);
          actionsEl.innerHTML = '';
          const cb = document.createElement('button'); cb.className = 'msg-action-btn'; cb.innerHTML = `${ICONS.copy} Copy`; cb.onclick = () => navigator.clipboard.writeText(am.content);
          actionsEl.appendChild(cb);
          if (text && text.length > 10) addNode(text);
          chat.updatedAt = Date.now(); db.put('chats', chat).catch(console.error); emit('chats-changed');
        },
        onError: (e) => {
          think.remove();
          am.content = '⚠️ ' + (e.message || 'Không kết nối được AI');
          renderMarkdown(am.content, contentEl);
        }
      });
    } finally { state.streaming = false; state.abortController = null; updateSendBtn(); }
  }

  let fuse = null;
  function buildFuse() { if (window.Fuse) fuse = new window.Fuse(state.chats, { keys: ['title', 'messages.content'], threshold: 0.4 }); }
  function renderSidebar() {
    const list = $('sb-list'); if (!list) return; list.innerHTML = '';
    let chats = state.chats.slice().sort((a, b) => (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt));
    if (state.searchQuery && fuse) chats = fuse.search(state.searchQuery).map(r => r.item);
    const byF = new Map([[null, []]]); state.folders.forEach(f => byF.set(f.id, []));
    chats.forEach(c => { const k = c.folderId || null; if (!byF.has(k)) byF.set(k, []); byF.get(k).push(c); });

    state.folders.forEach(f => {
      const items = byF.get(f.id) || [];
      const h = document.createElement('div'); h.className = 'sb-folder-header';
      const exp = state.expandedFolders[f.id] !== false;
      h.innerHTML = `<div class="sb-folder-title">${ICONS.folder} ${esc(f.name)}</div><button class="sb-icon-btn danger">${ICONS.trash}</button>`;
      h.onclick = e => {
        if (e.target.closest('button')) { if (confirm('Xoá thư mục?')) { state.folders = state.folders.filter(x => x.id !== f.id); db.del('folders', f.id); emit('chats-changed'); } return; }
        state.expandedFolders[f.id] = !exp; renderSidebar();
      };
      list.appendChild(h);
      if (exp) { const d = document.createElement('div'); d.className = 'sb-folder-chats'; items.forEach(c => d.appendChild(renderChatItem(c))); list.appendChild(d); }
    });
    (byF.get(null) || []).forEach(c => list.appendChild(renderChatItem(c)));
    if (!state.chats.length) { const e = document.createElement('div'); e.style.cssText = 'text-align:center;color:var(--text-dim);font-size:12px;padding:20px'; e.textContent = 'Chưa có cuộc trò chuyện nào.'; list.appendChild(e); }
  }
  function renderChatItem(c) {
    const d = document.createElement('div'); d.className = 'sb-item' + (state.activeChatId === c.id ? ' active' : '');
    d.innerHTML = `<div class="sb-item-content"><div class="sb-item-title">${esc(c.title)}</div><div class="sb-item-meta">${c.messages.length} tin · ${formatTime(c.updatedAt)}</div></div><div class="sb-item-actions"><button class="sb-icon-btn" data-r>${ICONS.edit}</button><button class="sb-icon-btn danger" data-d>${ICONS.trash}</button></div>`;
    d.onclick = e => { if (e.target.closest('button')) return; openChat(c.id); if (window.innerWidth <= 768) closeSidebar(); };
    d.querySelector('[data-r]').onclick = () => { const n = prompt('Tên mới:', c.title); if (n) { c.title = n; db.put('chats', c); emit('chats-changed'); } };
    d.querySelector('[data-d]').onclick = () => { if (confirm('Xoá chat?')) { state.chats = state.chats.filter(x => x.id !== c.id); db.del('chats', c.id); if (state.activeChatId === c.id) { state.activeChatId = state.chats[0]?.id || null; renderActiveChat(); } emit('chats-changed'); } };
    return d;
  }

  function toggleSidebar() {
    const sb = $('sidebar'), ov = $('sidebar-overlay');
    if (window.innerWidth <= 768) {
      const open = sb.classList.toggle('open'); ov.classList.toggle('show', open); state.sidebarOpen = open;
    } else {
      const col = sb.classList.toggle('collapsed'); state.sidebarOpen = !col;
    }
  }
  function closeSidebar() { $('sidebar')?.classList.remove('open'); $('sidebar-overlay')?.classList.remove('show'); if (window.innerWidth > 768) $('sidebar')?.classList.add('collapsed'); state.sidebarOpen = false; }

  let stream = null, facing = 'user', countdownOn = false, capBlob = null;
  async function openCamera() { $('camera-modal').classList.add('active'); await startCam(); }
  function closeCamera() { $('camera-modal').classList.remove('active'); if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; } $('camera-stage').classList.remove('review-mode'); $('camera-action-bar').style.display = 'none'; $('camera-controls').style.display = 'flex'; }
  async function startCam(mode = facing) {
    if (stream) stream.getTracks().forEach(t => t.stop());
    $('camera-loading').classList.remove('hidden');
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: mode } }, audio: false });
      $('camera-video').srcObject = stream;
      $('camera-stage').classList.toggle('mirrored', mode === 'user');
      $('camera-loading').classList.add('hidden'); facing = mode;
    } catch (e) { $('camera-loading').innerHTML = `<span style="color:#ef4444">⚠️ Lỗi camera: ${esc(e.message)}</span>`; }
  }
  function capture() {
    const v = $('camera-video'), c = $('camera-canvas'); c.width = v.videoWidth; c.height = v.videoHeight;
    const ctx = c.getContext('2d'); if (facing === 'user') { ctx.translate(c.width, 0); ctx.scale(-1, 1); } ctx.drawImage(v, 0, 0);
    c.toBlob(b => { capBlob = b; $('camera-stage').classList.add('review-mode'); $('camera-review-img').src = URL.createObjectURL(b); $('camera-controls').style.display = 'none'; $('camera-action-bar').style.display = 'flex'; }, 'image/jpeg', 0.9);
  }

  let essayBodyEl = null;
  function openEssayEditor(text, body) {
    essayBodyEl = body; $('essay-editor-textarea').textContent = text; $('essay-word-count').textContent = text.trim().split(/\s+/).filter(Boolean).length + ' từ'; $('essay-editor-modal').classList.add('active');
  }
  function openCodeRunner(code, lang) {
    const f = $('code-runner-frame');
    f.srcdoc = lang === 'html' ? code : `<!DOCTYPE html><html><body><div id="o"></div><script>const l=(...a)=>{const p=document.createElement('pre');p.textContent=a.join(' ');document.getElementById('o').appendChild(p)};console.log=l;try{${code}}catch(e){l(e.message)}<\/script></body></html>`;
    $('code-modal').classList.add('active');
  }

  function renderTools() {
    const tabs = $('tool-tabs'), body = $('tool-body'); if (!tabs || !body) return;
    const list = [['prompt','Prompt'],['wordcount','Đếm từ'],['text','Văn bản'],['memory','Memory'],['tts','Đọc']];
    tabs.innerHTML = ''; list.forEach(([id, n]) => { const b = document.createElement('button'); b.className = 'tool-tab' + (state.activeTool === id ? ' active' : ''); b.textContent = n; b.onclick = () => { state.activeTool = id; renderTools(); }; tabs.appendChild(b); });
    body.innerHTML = '';
    if (state.activeTool === 'memory') {
      const render = () => {
        body.innerHTML = `<p class="tool-note">${loadNodes().length} ký ức</p><textarea class="tool-textarea" id="mi" placeholder="Thêm ký ức..."></textarea><button class="tool-btn" id="ma" style="margin:6px 0 12px">Thêm</button><div id="ml"></div>`;
        $('ma').onclick = () => { const v = $('mi').value.trim(); if (v) { addNode(v); render(); } };
        const l = $('ml'); loadNodes().forEach(n => { const d = document.createElement('div'); d.className = 'tool-memory-item'; d.innerHTML = `<div class="tool-memory-content">${esc(n.content)}</div><button class="sb-icon-btn danger">🗑</button>`; d.querySelector('button').onclick = () => { saveNodes(loadNodes().filter(x => x.id !== n.id)); render(); }; l.appendChild(d); });
      }; render();
    } else if (state.activeTool === 'wordcount') {
      body.innerHTML = `<textarea class="tool-textarea" id="wi" rows="6" placeholder="Dán văn bản..."></textarea><button class="tool-btn" id="wg">Đếm</button><div class="tool-output" id="wo" style="margin-top:8px">0</div>`;
      $('wg').onclick = () => { const t = $('wi').value; $('wo').textContent = `${t.length} ký tự · ${t.trim().split(/\s+/).filter(Boolean).length} từ`; };
    } else if (state.activeTool === 'text') {
      body.innerHTML = `<textarea class="tool-textarea" id="ti" rows="6" placeholder="Văn bản..."></textarea><div style="display:flex;gap:6px;margin:8px 0;flex-wrap:wrap"><button class="tool-btn tool-btn-secondary" id="tu">IN HOA</button><button class="tool-btn tool-btn-secondary" id="tl">thường</button></div><div class="tool-output" id="to" style="display:none"></div>`;
      $('tu').onclick = () => { const o = $('to'); o.style.display = 'block'; o.textContent = $('ti').value.toUpperCase(); };
      $('tl').onclick = () => { const o = $('to'); o.style.display = 'block'; o.textContent = $('ti').value.toLowerCase(); };
    } else if (state.activeTool === 'tts') {
      body.innerHTML = `<textarea class="tool-textarea" id="si" rows="6" placeholder="Văn bản..."></textarea><button class="tool-btn" id="sp" style="margin-top:8px">▶ Đọc</button>`;
      $('sp').onclick = () => { const t = $('si').value; if (t && 'speechSynthesis' in window) { window.speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'vi-VN'; window.speechSynthesis.speak(u); } };
    } else {
      body.innerHTML = `<textarea class="tool-textarea" id="pi" placeholder="Mô tả yêu cầu..."></textarea><button class="tool-btn" id="pg" style="margin-top:8px">Tạo Prompt</button>`;
      $('pg').onclick = () => { const v = $('pi').value.trim(); if (!v) return; $('chat-input').value = `Đóng vai chuyên gia, hãy viết prompt chi tiết để thực hiện: ${v}`; closeTools(); $('chat-input').focus(); };
    }
  }
  function closeTools() { $('tool-panel')?.classList.add('hidden'); $('tool-overlay')?.classList.remove('show'); }

  function renderModeBar() {
    const bar = $('mode-bar'); if (!bar) return; bar.innerHTML = '';
    Object.entries(AI_MODES).forEach(([k, m]) => {
      const b = document.createElement('button'); b.className = 'mode-chip' + (state.mode === k ? ' active' : '');
      b.innerHTML = `${ICONS[m.icon] || ''} ${m.name}`;
      b.onclick = () => { state.mode = k; settings.set('mode', k); renderModeBar(); renderSuggestions(); };
      bar.appendChild(b);
    });
  }

  function init() {
    const tpl = $('avatar-full-tpl');
    if (tpl) document.querySelectorAll('.nebul-core').forEach(el => { if (!el.querySelector('svg')) el.innerHTML = tpl.innerHTML; });

    applyTheme(settings.get('theme', 'DARK'));
    state.mode = settings.get('mode', 'CHAT');
    state.tone = settings.get('tone', 'humor');
    state.muted = settings.get('muted', true);

    renderModeBar();
    renderSuggestions();

    $('btn-toggle-sidebar').onclick = toggleSidebar;
    if ($('btn-close-sidebar')) $('btn-close-sidebar').onclick = closeSidebar;
    $('sidebar-overlay').onclick = closeSidebar;
    $('btn-new-chat').onclick = () => { createChat(); if (window.innerWidth <= 768) closeSidebar(); };
    $('btn-new-chat-2').onclick = () => { createChat(); if (window.innerWidth <= 768) closeSidebar(); };
    $('btn-new-folder').onclick = () => { const n = prompt('Tên thư mục:'); if (n) { const f = { id: uid(), name: n, createdAt: Date.now() }; state.folders.push(f); db.put('folders', f); renderSidebar(); } };
    $('btn-tools').onclick = () => { const p = $('tool-panel'); if (p.classList.contains('hidden')) { p.classList.remove('hidden'); $('tool-overlay').classList.add('show'); renderTools(); } else closeTools(); };
    $('btn-close-tools').onclick = closeTools;
    $('tool-overlay').onclick = closeTools;
    $('btn-memory').onclick = () => { $('tool-panel').classList.remove('hidden'); $('tool-overlay').classList.add('show'); state.activeTool = 'memory'; renderTools(); };
    $('btn-guide').onclick = () => $('guide-modal').classList.add('active');
    $('guide-close-btn').onclick = () => $('guide-modal').classList.remove('active');
    $('guide-modal').onclick = e => { if (e.target.id === 'guide-modal') e.target.classList.remove('active'); };
    $('btn-settings').onclick = () => alert('Hãy mở file app.js để dán API Key. Đổi theme ở góc trên bên phải nhé!');

    const tb = $('tone-btn');
    const updTone = () => { $('tone-icon').textContent = state.tone === 'humor' ? '😎' : '🧐'; $('tone-label').textContent = state.tone === 'humor' ? 'Hài hước' : 'Nghiêm túc'; tb.classList.toggle('serious', state.tone === 'serious'); };
    tb.onclick = () => { state.tone = state.tone === 'humor' ? 'serious' : 'humor'; settings.set('tone', state.tone); updTone(); }; updTone();
    const sb = $('btn-sound'); const updSound = () => { $('sound-on-icon').classList.toggle('hidden', !state.muted); $('sound-off-icon').classList.toggle('hidden', state.muted); };
    sb.onclick = () => { state.muted = !state.muted; settings.set('muted', state.muted); updSound(); }; updSound();

    const inp = $('chat-input');
    const doSend = async () => {
      const t = inp.value.trim(), img = state.selectedImageBase64;
      if ((!t && !img) || state.streaming) return;
      inp.value = ''; inp.style.height = 'auto';
      state.selectedImageBase64 = null; $('image-preview-bar').classList.remove('visible'); $('image-input').value = '';
      await sendMessage(t, img);
    };
    $('btn-send').onclick = doSend;
    inp.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); doSend(); } };
    inp.oninput = () => { inp.style.height = 'auto'; inp.style.height = Math.min(inp.scrollHeight, 176) + 'px'; };
    $('btn-stop').onclick = () => state.abortController?.abort();
    $('regen-btn').onclick = async () => { const c = getActiveChat(); if (!c || state.streaming) return; const idx = [...c.messages].reverse().findIndex(m => m.role === 'user'); if (idx < 0) return; const i = c.messages.length - 1 - idx; const um = c.messages[i]; c.messages.splice(i + 1).forEach(m => document.querySelector(`[data-msg-id="${m.id}"]`)?.remove()); await sendMessage(um.content, um.image); };

    const am = $('attach-menu');
    $('attach-btn').onclick = e => { e.stopPropagation(); am.classList.toggle('hidden'); };
    document.addEventListener('click', () => am?.classList.add('hidden'));
    am.onclick = e => e.stopPropagation();
    $('attach-library').onclick = () => { am.classList.add('hidden'); $('image-input').click(); };
    $('attach-camera').onclick = () => { am.classList.add('hidden'); openCamera(); };
    $('image-input').onchange = async e => {
      const f = e.target.files?.[0]; if (!f) return;
      if (!await isValidImage(f)) return alert('File không phải ảnh hợp lệ');
      const d = await compressImage(f); state.selectedImageBase64 = d; $('image-preview').src = d; $('image-preview-bar').classList.add('visible'); $('image-source-label').textContent = 'Ảnh từ thư viện';
    };
    $('img-remove-btn').onclick = () => { state.selectedImageBase64 = null; $('image-preview-bar').classList.remove('visible'); $('image-input').value = ''; };
    document.addEventListener('paste', async e => {
      for (const it of (e.clipboardData?.items || [])) {
        if (it.type.startsWith('image/')) {
          const f = it.getAsFile(); if (f && await isValidImage(f)) { const d = await compressImage(f); state.selectedImageBase64 = d; $('image-preview').src = d; $('image-preview-bar').classList.add('visible'); $('image-source-label').textContent = 'Ảnh từ clipboard'; }
        }
      }
    });

    $('camera-close-btn').onclick = closeCamera;
    $('shutter-btn').onclick = () => { if (countdownOn) { let n = 3; $('countdown-overlay').style.display = 'flex'; $('countdown-number').textContent = n; const t = setInterval(() => { n--; if (n <= 0) { clearInterval(t); $('countdown-overlay').style.display = 'none'; capture(); } else $('countdown-number').textContent = n; }, 1000); } else capture(); };
    $('switch-camera-btn').onclick = () => startCam(facing === 'user' ? 'environment' : 'user');
    $('retake-btn').onclick = $('camera-retake-2').onclick = () => { $('camera-stage').classList.remove('review-mode'); $('camera-controls').style.display = 'flex'; $('camera-action-bar').style.display = 'none'; };
    $('camera-use').onclick = () => { if (!capBlob) return; const r = new FileReader(); r.onload = () => { state.selectedImageBase64 = r.result; $('image-preview').src = r.result; $('image-preview-bar').classList.add('visible'); $('image-source-label').textContent = 'Ảnh từ camera'; closeCamera(); }; r.readAsDataURL(capBlob); };
    $('toggle-countdown').onclick = e => { countdownOn = !countdownOn; e.target.classList.toggle('active', countdownOn); e.target.textContent = `⏱ Đếm ngược: ${countdownOn ? 'Bật' : 'Tắt'}`; };

    document.querySelectorAll('[data-essay-cmd]').forEach(b => b.onclick = () => { document.execCommand(b.dataset.essayCmd, false, null); $('essay-editor-textarea').focus(); });
    document.querySelectorAll('[data-essay-block]').forEach(b => b.onclick = () => { document.execCommand('formatBlock', false, b.dataset.essayBlock); $('essay-editor-textarea').focus(); });
    $('essay-save').onclick = () => { if (essayBodyEl) essayBodyEl.textContent = $('essay-editor-textarea').textContent; $('essay-editor-modal').classList.remove('active'); };
    $('essay-editor-close').onclick = () => $('essay-editor-modal').classList.remove('active');
    $('essay-copy').onclick = () => navigator.clipboard.writeText($('essay-editor-textarea').textContent);
    $('essay-download').onclick = () => { const bl = new Blob([$('essay-editor-textarea').textContent], { type: 'text/plain' }); const u = URL.createObjectURL(bl); const a = document.createElement('a'); a.href = u; a.download = 'bai-van.txt'; a.click(); URL.revokeObjectURL(u); };

    $('code-modal-close').onclick = () => { $('code-modal').classList.remove('active'); $('code-runner-frame').srcdoc = ''; };

    $('btn-export').onclick = () => { const bl = new Blob([JSON.stringify({ chats: state.chats, folders: state.folders }, null, 2)], { type: 'application/json' }); const u = URL.createObjectURL(bl); const a = document.createElement('a'); a.href = u; a.download = 'astra-backup.json'; a.click(); URL.revokeObjectURL(u); };
    $('import-file').onchange = async e => { const f = e.target.files?.[0]; if (!f) return; try { const d = JSON.parse(await f.text()); state.chats = d.chats || []; state.folders = d.folders || []; await db.clear('chats'); await db.clear('folders'); for (const c of state.chats) await db.put('chats', c); for (const x of state.folders) await db.put('folders', x); emit('chats-changed'); alert('Import xong!'); } catch (err) { alert('Lỗi: ' + err.message); } };

    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SR && $('mic-btn')) {
      const rec = new SR(); rec.lang = 'vi-VN';
      rec.onresult = e => { inp.value = (inp.value + ' ' + Array.from(e.results).map(r => r[0].transcript).join('')).trim(); };
      rec.onend = () => { state.isRecording = false; $('mic-btn').classList.remove('recording'); };
      $('mic-btn').onclick = () => { if (state.isRecording) rec.stop(); else { rec.start(); state.isRecording = true; $('mic-btn').classList.add('recording'); } };
    } else if ($('mic-btn')) $('mic-btn').style.display = 'none';

    $('sb-search').oninput = debounce(e => { state.searchQuery = e.target.value; renderSidebar(); }, 150);

    db.getAll('chats').then(chats => {
      db.getAll('folders').then(folders => {
        state.chats = chats.sort((a, b) => (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt));
        state.folders = folders; buildFuse(); renderSidebar();
        if (state.chats.length && !state.activeChatId) state.activeChatId = state.chats[0].id;
        renderActiveChat(); updateSendBtn();
      });
    }).catch(() => { renderSidebar(); renderActiveChat(); updateSendBtn(); });

    subscribe('chats-changed', () => { buildFuse(); renderSidebar(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
