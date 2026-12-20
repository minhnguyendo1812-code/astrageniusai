// ============================================================
// ⚙️ DÁN API KEY POLLINATIONS THẬT CỦA BẠN VÀO ĐÂY (không có ký tự ●)
// ============================================================
const POLLINATIONS_API_KEY = 'sk_qBhn90Fu46dlfYMyF1fRquAkLQR1cbYI';

const USER_ID = 'local_user';
const AI_ENDPOINT = 'https://gen.pollinations.ai/v1/chat/completions';
const PISTON_ENDPOINT = 'https://emkc.org/api/v2/piston/execute';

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
  const QUIZ_INSTRUCTION = "\n\n=== QUY TẮC TẠO QUIZ / BIỂU MẪU ===\nKhi người dùng yêu cầu tạo quiz, bảng hỏi, khảo sát hoặc biểu mẫu (ví dụ xây dựng thế giới truyện), hãy trả về duy nhất một khối ```quiz ... ``` chứa JSON hợp lệ theo cấu trúc:\n{\"title\":\"Tên biểu mẫu\",\"confirmText\":\"Xác nhận...\",\"questions\":[{\"id\":\"q1\",\"label\":\"1. Câu hỏi?\",\"type\":\"radio\",\"options\":[\"A\",\"B\"]},{\"id\":\"q2\",\"label\":\"2. Câu hỏi?\",\"type\":\"radio\",\"options\":[\"10–11\",\"12–13\",\"14–15\",\"16–17\"]},{\"id\":\"extra\",\"label\":\"Ý tưởng bổ sung của bạn (nếu có)\",\"type\":\"textarea\",\"placeholder\":\"Ví dụ: ...\"}]}\nCác type hợp lệ: radio, checkbox, textarea, text. Không giải thích dài dòng ngoài khối quiz.";
  const PERSONALITY_HUMOR = "\n\n=== PHONG CÁCH — HÀI HƯỚC ===\n- Xưng 'mình' và gọi người dùng là 'bạn'.\n- Giọng điệu thoải mái, hài hước nhẹ nhàng.\n- Emoji vừa phải (1-2 cái mỗi đoạn).";
  const PERSONALITY_SERIOUS = "\n\n=== PHONG CÁCH — NGHIÊM TÚC ===\n- Xưng 'tôi' và gọi người dùng là 'bạn'.\n- Giọng điệu trang trọng, chuyên nghiệp, súc tích.\n- Không dùng từ teen/gen Z, không emoji, không đùa cợt.";

  const WORLDBUILDING_QUIZ = {
    title: 'Xây dựng thế giới truyện',
    confirmText: 'Xác nhận xây dựng thế giới truyện',
    questions: [
      { id: 'q1', label: '1. Thể loại chính của thế giới truyện?', type: 'radio', options: ['Kỳ ảo (Fantasy)', 'Tiên hiệp', 'Huyền huyễn', 'Khoa học viễn tưởng', 'Khác'] },
      { id: 'q2', label: '2. Bối cảnh thời đại của thế giới?', type: 'radio', options: ['Cổ đại', 'Trung cổ', 'Cận hiện đại', 'Tương lai'] },
      { id: 'q3', label: '3. Quy mô thế giới truyện?', type: 'radio', options: ['Một vương quốc / thành phố', 'Nhiều quốc gia', 'Nhiều hành tinh', 'Đa vũ trụ'] },
      { id: 'q4', label: '4. Yếu tố nổi bật nhất trong thế giới?', type: 'radio', options: ['Phép thuật', 'Năng lực dị biệt', 'Công nghệ cao', 'Sinh vật huyền bí', 'Gia tộc / chính trị'] },
      { id: 'q5', label: '5. Nhân vật chính bắt đầu câu chuyện ở độ tuổi nào?', type: 'radio', options: ['10–11', '12–13', '14–15', '16–17'] },
      { id: 'extra', label: 'Ý tưởng bổ sung của bạn (nếu có)', type: 'textarea', placeholder: 'Ví dụ: Mình muốn thế giới có nhiều quốc gia, các gia tộc, sinh vật huyền bí...' }
    ]
  };

  const ICONS = {
    message: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>',
    code: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"></polyline><polyline points="8 6 2 12 8 18"></polyline></svg>',
    brain: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 1.98-3A2.5 2.5 0 0 1 9.5 2z"></path><path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-1.98-3A2.5 2.5 0 0 0 14.5 2z"></path></svg>',
    zap: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>',
    sparkles: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"></path></svg>',
    sigma: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 7V4H6l6 8-6 8h12v-3"></path></svg>',
    trending: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"></polyline><polyline points="16 7 22 7 22 13"></polyline></svg>',
    search: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>',
    copy: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>',
    check: '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>',
    trash: '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>',
    edit: '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>',
    folder: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>',
    volume: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>',
    chevron: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>',
    refresh: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path><path d="M3 3v5h5"></path></svg>',
    thumbUp: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"></path></svg>',
    thumbDown: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3zm7-13h3a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-3"></path></svg>'
  };

  const state = {
    chats: [], folders: [], activeChatId: null,
    mode: 'CHAT', theme: 'DARK', muted: true, tone: 'humor',
    streaming: false, abortController: null,
    expandedFolders: {}, searchQuery: '',
    activeTool: 'prompt', sidebarOpen: window.innerWidth > 768,
    selectedImageBase64: null, selectedImageLabel: '', isRecording: false,
    currentRun: null, isNearBottom: true
  };

  const listeners = new Map();
  function subscribe(ev, fn) { if (!listeners.has(ev)) listeners.set(ev, new Set()); listeners.get(ev).add(fn); }
  function emit(ev, p) { listeners.get(ev)?.forEach(fn => { try { fn(p); } catch (e) { console.error(e); } }); }
  function getActiveChat() { return state.chats.find(c => c.id === state.activeChatId) || null; }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function debounce(fn, ms = 200) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }
  function rafThrottle(fn) {
    let scheduled = false, latestArgs, rafId = null;
    const throttled = (...args) => {
      latestArgs = args;
      if (scheduled) return;
      scheduled = true;
      rafId = requestAnimationFrame(() => {
        scheduled = false;
        rafId = null;
        fn(...latestArgs);
      });
    };
    throttled.cancel = () => {
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
      scheduled = false;
    };
    return throttled;
  }
  function timeThrottle(fn, ms = 60) {
    let timer = null, latest = null;
    const wrapped = (...args) => {
      latest = args;
      if (timer) return;
      fn(...latest);
      timer = setTimeout(() => {
        timer = null;
        if (latest) { fn(...latest); latest = null; }
      }, ms);
    };
    wrapped.cancel = () => {
      if (timer) { clearTimeout(timer); timer = null; }
      latest = null;
    };
    return wrapped;
  }
  function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function formatTime(ts) { const d = new Date(ts || Date.now()); const diff = Date.now() - d; if (diff < 60000) return 'vừa xong'; if (diff < 3600000) return Math.floor(diff / 60000) + ' phút trước'; if (diff < 86400000) return Math.floor(diff / 3600000) + ' giờ trước'; return d.toLocaleDateString('vi-VN'); }

  function isNearBottom(el, threshold = 90) {
    if (!el) return true;
    return (el.scrollHeight - el.scrollTop - el.clientHeight) < threshold;
  }
  function scrollBottom(el, smooth = false) {
    if (!el) return;
    if (smooth) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    else requestAnimationFrame(() => { el.scrollTop = el.scrollHeight; });
  }
  function updateScrollBtn() {
    const btn = document.getElementById('scroll-bottom-btn');
    const sc = document.getElementById('chat-scroll');
    if (!btn || !sc) return;
    if (!sc.classList.contains('visible')) { btn.classList.remove('show'); return; }
    const near = isNearBottom(sc);
    state.isNearBottom = near;
    btn.classList.toggle('show', !near);
  }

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
  function extractKeywords(t) { return Array.from(new Set(String(t || '').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(w => w.length > 2 && !STOP_WORDS.has(w)))).slice(0, 12); }
  function loadNodes() { try { return JSON.parse(localStorage.getItem('tm_brain_' + USER_ID) || '[]'); } catch { return []; } }
  function saveNodes(n) { try { localStorage.setItem('tm_brain_' + USER_ID, JSON.stringify(n.slice(0, 200))); } catch {} }
  function addNode(c, opts = {}) {
    const n = loadNodes(); const s = String(c || '').trim(); if (s.length < 4) return;
    const existing = n.find(x => x.content.toLowerCase() === s.toLowerCase());
    if (existing) {
      existing.importance = Math.min(10, (existing.importance || 5) + (opts.boost ? 2 : 0));
      existing.updatedAt = Date.now();
      saveNodes(n);
      return;
    }
    n.unshift({
      id: 'm_' + uid(),
      content: s,
      keywords: extractKeywords(s + ' ' + (opts.extraKeywords || '')),
      category: opts.category || 'general',
      importance: opts.importance ?? 5,
      createdAt: Date.now()
    });
    saveNodes(n);
  }
  function buildMemoryContext(q) {
    const nodes = loadNodes(); const kw = extractKeywords(q || ''); if (!nodes.length || !kw.length) return '';
    const rel = nodes.map(n => ({ n, score: kw.filter(k => (n.keywords || []).includes(k)).length * (n.importance || 5) }))
      .filter(x => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 5);
    if (!rel.length) return '';
    return '\n\n=== NGỮ CẢNH BỘ NHỚ ===\n' + rel.map((x, i) => `${i + 1}. ${x.n.content}`).join('\n');
  }

  let toastTimer = null;
  function showToast(text) {
    let el = document.getElementById('astra-toast');
    if (!el) { el = document.createElement('div'); el.id = 'astra-toast'; document.body.appendChild(el); }
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 1900);
  }

  // ============================================================
  // QUIZ PACKING / UNPACKING (Gzip + Base64 dạng văn bản)
  // ============================================================
  async function gzipStringToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    if (typeof CompressionStream !== 'undefined') {
      try {
        const cs = new CompressionStream('gzip');
        const writer = cs.writable.getWriter();
        writer.write(bytes);
        writer.close();
        const buf = await new Response(cs.readable).arrayBuffer();
        const arr = new Uint8Array(buf);
        let bin = '';
        for (let i = 0; i < arr.length; i++) bin += String.fromCharCode(arr[i]);
        return { mode: 'gz', data: btoa(bin) };
      } catch (e) {
        console.warn('CompressionStream failed:', e);
      }
    }
    // Fallback UTF-8 base64
    const utf8 = unescape(encodeURIComponent(str));
    return { mode: 'raw', data: btoa(utf8) };
  }

  async function gunzipBase64ToStr(b64) {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    if (typeof DecompressionStream !== 'undefined') {
      const ds = new DecompressionStream('gzip');
      const writer = ds.writable.getWriter();
      writer.write(bytes);
      writer.close();
      const buf = await new Response(ds.readable).arrayBuffer();
      return new TextDecoder().decode(buf);
    }
    return decodeURIComponent(escape(atob(b64)));
  }

  async function packQuizData(obj) {
    const json = JSON.stringify(obj);
    const { mode, data } = await gzipStringToBase64(json);
    return `[ASTRA-QUIZ-PACK:v1:${mode}]${data}[/ASTRA-QUIZ-PACK]`;
  }

  function formatQuizReadable(data) {
    const lines = [`📋 ${data.title || 'Biểu mẫu / Quiz'}${data.submittedAt ? ' — ' + new Date(data.submittedAt).toLocaleString('vi-VN') : ''}`];
    (data.answers || []).forEach(a => {
      const val = Array.isArray(a.value) ? a.value.join(', ') : (a.value || '(bỏ trống)');
      lines.push(`• ${a.label}: ${val}`);
    });
    return lines.join('\n');
  }

  async function decodeQuizPackString(mode, b64) {
    let jsonStr;
    if (mode === 'gz') jsonStr = await gunzipBase64ToStr(b64);
    else jsonStr = decodeURIComponent(escape(atob(b64)));
    return JSON.parse(jsonStr);
  }

  async function unpackQuizPacksInText(text) {
    const regex = /\[ASTRA-QUIZ-PACK:v1:(gz|raw)\]([\s\S]*?)\[\/ASTRA-QUIZ-PACK\]/g;
    let match;
    const parts = [];
    while ((match = regex.exec(text || '')) !== null) {
      try {
        const data = await decodeQuizPackString(match[1], match[2].trim());
        parts.push(formatQuizReadable(data));
      } catch (e) {
        parts.push('[Không giải nén được gói quiz: ' + e.message + ']');
      }
    }
    return parts.join('\n\n');
  }

  function injectPackIntoInput(packText) {
    const inp = document.getElementById('chat-input');
    if (!inp) return;
    inp.value = packText;
    inp.dispatchEvent(new Event('input'));
    inp.focus();
    try { inp.setSelectionRange(inp.value.length, inp.value.length); } catch {}
  }

  // ============================================================
  // QUIZ CARD RENDERER (dùng cho cả AI ```quiz và Modal Quiz)
  // ============================================================
  function createQuizCard(quiz, options = {}) {
    const card = document.createElement('div');
    card.className = 'quiz-card';
    card.dataset.quizId = uid();

    const title = document.createElement('div');
    title.className = 'quiz-card-title';
    title.textContent = quiz.title || 'Biểu mẫu câu hỏi';
    card.appendChild(title);

    const questions = Array.isArray(quiz.questions) ? quiz.questions : [];

    questions.forEach((q) => {
      const qWrap = document.createElement('div');
      qWrap.className = 'quiz-q';
      qWrap.dataset.qid = q.id || uid();

      if (q.type === 'radio' || q.type === 'checkbox') {
        const label = document.createElement('div');
        label.className = 'quiz-q-label';
        label.textContent = q.label || '';
        qWrap.appendChild(label);

        const group = document.createElement('div');
        group.className = 'quiz-radio-group';
        (q.options || []).forEach((opt) => {
          const optLabel = document.createElement('label');
          optLabel.className = 'quiz-radio-label';
          const input = document.createElement('input');
          input.type = q.type === 'radio' ? 'radio' : 'checkbox';
          input.name = qWrap.dataset.qid;
          input.value = opt;
          const span = document.createElement('span');
          span.textContent = opt;
          optLabel.appendChild(input);
          optLabel.appendChild(span);
          group.appendChild(optLabel);
        });
        qWrap.appendChild(group);
      } else if (q.type === 'textarea' || q.type === 'text' || !q.type) {
        const label = document.createElement('div');
        label.className = 'quiz-q-label';
        label.textContent = q.label || '';
        qWrap.appendChild(label);

        const ta = document.createElement('textarea');
        ta.className = 'quiz-textarea';
        ta.placeholder = q.placeholder || 'Nhập câu trả lời...';
        ta.dataset.qid = qWrap.dataset.qid;
        qWrap.appendChild(ta);
      }
      card.appendChild(qWrap);
    });

    const divider = document.createElement('hr');
    divider.className = 'quiz-divider';
    card.appendChild(divider);

    const confirmBtn = document.createElement('button');
    confirmBtn.className = 'quiz-confirm-btn';
    confirmBtn.textContent = quiz.confirmText || quiz.buttonText || 'Xác nhận';
    card.appendChild(confirmBtn);

    const packOutput = document.createElement('div');
    packOutput.className = 'quiz-pack-output';
    card.appendChild(packOutput);

    confirmBtn.onclick = async () => {
      const answers = [];
      const qWraps = card.querySelectorAll('.quiz-q');
      let missingRadio = false;

      qWraps.forEach(qw => {
        const qid = qw.dataset.qid;
        const qDef = questions.find(x => (x.id || '') === qid || x.label === qw.querySelector('.quiz-q-label')?.textContent);
        const type = qDef?.type || (qw.querySelector('.quiz-textarea') ? 'textarea' : 'radio');
        const labelText = qDef?.label || qw.querySelector('.quiz-q-label')?.textContent || qid;

        if (type === 'radio') {
          const checked = qw.querySelector('input[type="radio"]:checked');
          if (!checked) missingRadio = true;
          answers.push({ id: qid, label: labelText, value: checked ? checked.value : '' });
        } else if (type === 'checkbox') {
          const checked = Array.from(qw.querySelectorAll('input[type="checkbox"]:checked')).map(i => i.value);
          answers.push({ id: qid, label: labelText, value: checked });
        } else {
          const ta = qw.querySelector('textarea, input[type="text"]');
          answers.push({ id: qid, label: labelText, value: ta ? ta.value.trim() : '' });
        }
      });

      if (missingRadio) {
        showToast('Vui lòng chọn đủ các câu hỏi trước khi xác nhận!');
        return;
      }

      const payload = {
        type: 'astra-quiz-pack',
        v: 1,
        title: quiz.title || 'Quiz',
        submittedAt: new Date().toISOString(),
        answers
      };

      const packText = await packQuizData(payload);
      injectPackIntoInput(packText);

      packOutput.innerHTML = '';
      packOutput.classList.add('visible');
      const pre = document.createElement('div');
      pre.textContent = packText;
      packOutput.appendChild(pre);

      const actions = document.createElement('div');
      actions.className = 'quiz-pack-actions';

      const copyPackBtn = document.createElement('button');
      copyPackBtn.className = 'msg-action-btn';
      copyPackBtn.style.cssText = 'width:auto;padding:5px 10px;font-size:11px;gap:4px;display:inline-flex;';
      copyPackBtn.innerHTML = `${ICONS.copy} Copy gói nén`;
      copyPackBtn.onclick = () => navigator.clipboard.writeText(packText).then(() => showToast('📋 Đã copy gói nén'));

      const dlPackBtn = document.createElement('button');
      dlPackBtn.className = 'msg-action-btn';
      dlPackBtn.style.cssText = 'width:auto;padding:5px 10px;font-size:11px;gap:4px;display:inline-flex;';
      dlPackBtn.textContent = '⬇ Tải .txt';
      dlPackBtn.onclick = () => {
        const bl = new Blob([packText], { type: 'text/plain;charset=utf-8' });
        const u = URL.createObjectURL(bl);
        const a = document.createElement('a');
        a.href = u;
        a.download = `quiz-pack-${Date.now().toString(36)}.txt`;
        a.click();
        URL.revokeObjectURL(u);
      };

      actions.appendChild(copyPackBtn);
      actions.appendChild(dlPackBtn);
      packOutput.appendChild(actions);

      confirmBtn.textContent = '✓ Đã đưa gói nén vào khung chat';
      showToast('📦 Đã đưa gói nén câu trả lời vào khung chat!');

      if (options.onConfirmCloseModal) {
        const modal = document.getElementById('quiz-modal');
        if (modal) modal.classList.remove('active');
      }
    };

    return card;
  }

  function processQuizBlocks(el) {
    el.querySelectorAll('code.language-quiz').forEach(c => {
      const pre = c.closest('pre');
      if (!pre || pre.dataset.quizDone) return;
      pre.dataset.quizDone = '1';
      let quizData;
      try {
        quizData = JSON.parse(c.textContent || '');
      } catch (e) {
        return; // để nguyên code block nếu JSON lỗi
      }
      const card = createQuizCard(quizData);
      pre.replaceWith(card);
    });
  }

  function processQuizPackPreviews(el) {
    if (!el || !el.textContent || !el.textContent.includes('[ASTRA-QUIZ-PACK:')) return;
    const regex = /\[ASTRA-QUIZ-PACK:v1:(gz|raw)\]([\s\S]*?)\[\/ASTRA-QUIZ-PACK\]/g;
    let match;
    const found = [];
    while ((match = regex.exec(el.textContent)) !== null) found.push(match);
    if (!found.length) return;
    found.forEach(async (m) => {
      try {
        const data = await decodeQuizPackString(m[1], m[2].trim());
        const box = document.createElement('div');
        box.className = 'quiz-pack-decoded';
        box.textContent = '🔓 Đã giải nén:\n' + formatQuizReadable(data);
        el.appendChild(box);
      } catch {}
    });
  }

  // Mở modal Quiz mẫu "Xây dựng thế giới truyện"
  function openWorldbuildingQuizModal() {
    let modal = document.getElementById('quiz-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'quiz-modal';
      modal.className = 'guide-modal-overlay';
      modal.innerHTML = `
        <div class="guide-modal-content">
          <div class="guide-modal-header">
            <div class="guide-modal-title">📝 Quiz / Biểu mẫu</div>
            <button class="guide-close-btn" id="quiz-modal-close-btn">✕</button>
          </div>
          <div class="guide-modal-body" id="quiz-modal-body"></div>
        </div>
      `;
      document.body.appendChild(modal);
      modal.addEventListener('click', e => { if (e.target.id === 'quiz-modal') modal.classList.remove('active'); });
      modal.querySelector('#quiz-modal-close-btn').onclick = () => modal.classList.remove('active');
    }
    const body = document.getElementById('quiz-modal-body');
    body.innerHTML = '';
    const card = createQuizCard(WORLDBUILDING_QUIZ, { onConfirmCloseModal: true });
    body.appendChild(card);
    modal.classList.add('active');
  }

  function showImagePreview(dataUrl, label) {
    state.selectedImageBase64 = dataUrl;
    state.selectedImageLabel = label || 'Ảnh đã chọn';
    const bar = document.getElementById('image-preview-bar');
    const img = document.getElementById('image-preview');
    const lab = document.getElementById('image-source-label');
    if (img) img.src = dataUrl;
    if (lab) lab.textContent = state.selectedImageLabel;
    if (bar) { bar.classList.add('visible'); bar.style.display = 'flex'; }
  }
  function clearImagePreview() {
    state.selectedImageBase64 = null;
    state.selectedImageLabel = '';
    const bar = document.getElementById('image-preview-bar');
    const img = document.getElementById('image-preview');
    const inp = document.getElementById('image-input');
    if (bar) { bar.classList.remove('visible'); bar.style.display = 'none'; }
    if (img) img.src = '';
    if (inp) inp.value = '';
  }
  function fileToDataUrl(file) {
    return new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(r.result);
      r.onerror = () => rej(new Error('Không đọc được file ảnh'));
      r.readAsDataURL(file);
    });
  }
  function loadImageElement(src) {
    return new Promise((res, rej) => {
      const img = new Image();
      img.onload = () => res(img);
      img.onerror = () => rej(new Error('Không giải mã được ảnh'));
      img.src = src;
    });
  }
  async function processImageFile(file, sourceLabel) {
    if (!file) return;
    const isImageMime = file.type && file.type.startsWith('image/');
    const isImageExt = /\.(png|jpe?g|gif|webp|bmp|svg|avif|heic|heif)$/i.test(file.name || '');
    if (!isImageMime && !isImageExt) {
      alert('File này không phải là ảnh. Vui lòng chọn PNG, JPG, WEBP, GIF...');
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      alert('Ảnh quá lớn (>25MB). Vui lòng chọn ảnh nhỏ hơn.');
      return;
    }
    try {
      const rawUrl = await fileToDataUrl(file);
      let finalUrl = rawUrl;
      try {
        const img = await loadImageElement(rawUrl);
        const maxDim = 1280;
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round((img.width || 1) * scale));
        c.height = Math.max(1, Math.round((img.height || 1) * scale));
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(img, 0, 0, c.width, c.height);
        const compressed = c.toDataURL('image/jpeg', 0.86);
        if (compressed && compressed.startsWith('data:image/')) finalUrl = compressed;
      } catch (compressErr) {
        console.warn('Nén ảnh thất bại, dùng ảnh gốc:', compressErr);
      }
      showImagePreview(finalUrl, sourceLabel);
    } catch (err) {
      console.error(err);
      alert('Không tải được ảnh: ' + (err.message || err));
    }
  }

  function applyTheme(key) {
    const t = THEMES[key] || THEMES.DARK;
    Object.entries(t.vars).forEach(([k, v]) => document.documentElement.style.setProperty(k, v));
    document.documentElement.dataset.theme = key;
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

  const RUN_LANGUAGES = [
    { id: 'auto', name: 'Tự động nhận diện' },
    { id: 'html', name: 'HTML / CSS / JS (Web)' },
    { id: 'javascript', name: 'JavaScript (Web)' },
    { id: 'python', name: 'Python 3', piston: 'python', version: '3.10.0' },
    { id: 'cpp', name: 'C++', piston: 'c++', version: '10.2.0' },
    { id: 'c', name: 'C', piston: 'c', version: '10.2.0' },
    { id: 'java', name: 'Java', piston: 'java', version: '15.0.2' },
    { id: 'csharp', name: 'C#', piston: 'csharp', version: '6.12.0' },
    { id: 'go', name: 'Go', piston: 'go', version: '1.16.2' },
    { id: 'rust', name: 'Rust', piston: 'rust', version: '1.68.2' },
    { id: 'php', name: 'PHP', piston: 'php', version: '8.2.3' },
    { id: 'ruby', name: 'Ruby', piston: 'ruby', version: '3.0.1' }
  ];

  function detectLang(code, hint) {
    const h = String(hint || '').toLowerCase().trim();
    if (h && h !== 'auto' && h !== 'code' && h !== 'text') {
      if (['html','htm'].includes(h)) return 'html';
      if (['js','javascript','node'].includes(h)) return 'javascript';
      if (['py','python','python3'].includes(h)) return 'python';
      if (['cpp','c++','cc','cxx'].includes(h)) return 'cpp';
      if (['c'].includes(h)) return 'c';
      if (['java'].includes(h)) return 'java';
      if (['cs','csharp','c#'].includes(h)) return 'csharp';
      if (['go','golang'].includes(h)) return 'go';
      if (['rs','rust'].includes(h)) return 'rust';
      if (['php'].includes(h)) return 'php';
      if (['rb','ruby'].includes(h)) return 'ruby';
    }
    const c = String(code || '');
    if (/<!doctype|<html|<body|<div|<style|<script/i.test(c)) return 'html';
    if (/\bdef\s+\w+\s*\(|print\s*\(/i.test(c) && !/function|const|let|var/.test(c)) return 'python';
    if (/#include\s*<|int\s+main\s*\(/.test(c)) return /iostream|std::|cout/.test(c) ? 'cpp' : 'c';
    if (/public\s+class\s+\w+|System\.out\.println/.test(c)) return 'java';
    if (/console\.log|document\.|window\.|function\s+\w+|=>/.test(c)) return 'javascript';
    return 'javascript';
  }

  function ensureCodeModalUI() {
    const panel = document.querySelector('.code-modal-panel');
    const iframe = document.getElementById('code-runner-frame');
    if (!panel || !iframe) return;
    if (!document.getElementById('code-runner-toolbar')) {
      const bar = document.createElement('div');
      bar.id = 'code-runner-toolbar';
      bar.style.cssText = 'display:flex;align-items:center;gap:8px;padding:8px 16px;background:var(--surface);border-bottom:1px solid var(--border);flex-wrap:wrap;';
      bar.innerHTML = `
        <select id="code-lang-select" style="padding:6px 10px;border-radius:8px;border:1px solid var(--border-2);background:var(--bg);color:var(--text);font-size:12px;"></select>
        <button id="code-rerun-btn" style="padding:6px 14px;border-radius:8px;background:linear-gradient(135deg,var(--accent),var(--accent-2));color:#0f172a;font-weight:600;font-size:12px;">▶ Chạy lại</button>
        <span id="code-run-status" style="font-size:11px;color:var(--text-dim);margin-left:auto;"></span>
      `;
      panel.insertBefore(bar, iframe);
      const sel = bar.querySelector('#code-lang-select');
      RUN_LANGUAGES.forEach(l => {
        const o = document.createElement('option'); o.value = l.id; o.textContent = l.name; sel.appendChild(o);
      });
      bar.querySelector('#code-rerun-btn').onclick = () => {
        const cur = state.currentRun;
        if (!cur) return;
        const chosen = sel.value === 'auto' ? detectLang(cur.code, cur.lang) : sel.value;
        runCode(cur.code, chosen);
      };
    }
  }

  function buildWebPreviewHTML(code, lang) {
    const safeCode = String(code || '');
    const consoleScript = `
      <script>
        (function(){
          var box = document.getElementById('__console_out');
          function append(type, args){
            if(!box) return;
            var line = document.createElement('div');
            line.style.cssText = 'padding:4px 10px;border-bottom:1px solid rgba(255,255,255,.06);font-family:monospace;font-size:12px;white-space:pre-wrap;word-break:break-word;' +
              (type==='error'?'color:#f87171;':type==='warn'?'color:#fbbf24;':type==='info'?'color:#60a5fa;':'color:#e5e7eb;');
            line.textContent = '[' + type.toUpperCase() + '] ' + args.map(function(x){
              try { return typeof x === 'object' ? JSON.stringify(x, null, 2) : String(x); }
              catch(e){ return String(x); }
            }).join(' ');
            box.appendChild(line);
            box.scrollTop = box.scrollHeight;
          }
          ['log','warn','error','info'].forEach(function(k){
            var orig = console[k];
            console[k] = function(){ append(k, Array.prototype.slice.call(arguments)); if(orig) orig.apply(console, arguments); };
          });
          window.onerror = function(msg, src, line, col){
            append('error', [msg + ' (dòng ' + line + ':' + col + ')']);
          };
          window.addEventListener('unhandledrejection', function(e){
            append('error', ['Unhandled Promise: ' + (e.reason && e.reason.message ? e.reason.message : e.reason)]);
          });
        })();
      <\/script>
    `;
    if (lang === 'html') {
      if (/<html/i.test(safeCode)) {
        return safeCode.replace(/<body([^>]*)>/i, `<body$1><div id="__console_wrap" style="position:fixed;bottom:0;left:0;right:0;max-height:35%;overflow:auto;background:rgba(0,0,0,.88);color:#fff;z-index:99999;border-top:1px solid #333;"><div style="padding:4px 10px;background:#111;color:#fbbf24;font-size:11px;font-weight:bold;">Console</div><div id="__console_out"></div></div>${consoleScript}`)
          .replace(/<\/body>/i, `${consoleScript}</body>`);
      }
      return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{margin:0;font-family:system-ui,sans-serif;padding:14px;} #__console_wrap{position:fixed;bottom:0;left:0;right:0;max-height:35%;overflow:auto;background:rgba(0,0,0,.88);color:#fff;border-top:1px solid #333;}</style></head><body>${safeCode}<div id="__console_wrap"><div style="padding:4px 10px;background:#111;color:#fbbf24;font-size:11px;font-weight:bold;">Console</div><div id="__console_out"></div></div>${consoleScript}</body></html>`;
    }
    return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
      body{margin:0;background:#0d1117;color:#e5e7eb;font-family:'JetBrains Mono',monospace;}
      #__console_out{padding:12px;font-size:13px;line-height:1.5;white-space:pre-wrap;word-break:break-word;}
    </style></head><body>
      <div style="padding:6px 12px;background:#111827;color:#fbbf24;font-size:11px;font-weight:700;border-bottom:1px solid #30363d;">JavaScript Console</div>
      <div id="__console_out"></div>
      ${consoleScript}
      <script>
        try {
          ${safeCode}
        } catch (err) {
          console.error(err && err.stack ? err.stack : err);
        }
      <\/script>
    </body></html>`;
  }

  function buildPistonOutputHTML(result, lang) {
    const stdout = result?.run?.stdout || '';
    const stderr = result?.run?.stderr || result?.compile?.stderr || '';
    const compileOut = result?.compile?.stdout || '';
    const code = result?.run?.code;
    return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
      body{margin:0;background:#0d1117;color:#e5e7eb;font-family:'JetBrains Mono',Consolas,monospace;font-size:13px;}
      .head{padding:8px 14px;background:#111827;color:#fbbf24;font-weight:700;border-bottom:1px solid #30363d;}
      .sec{padding:10px 14px;border-bottom:1px solid #21262d;}
      .label{font-size:11px;color:#9ca3af;margin-bottom:4px;text-transform:uppercase;letter-spacing:.5px;}
      pre{margin:0;white-space:pre-wrap;word-break:break-word;}
      .out{color:#86efac;} .err{color:#f87171;}
    </style></head><body>
      <div class="head">Kết quả chạy ${esc(lang)} ${code !== undefined ? '· exit code: ' + code : ''}</div>
      ${compileOut ? `<div class="sec"><div class="label">Compile Output</div><pre class="out">${esc(compileOut)}</pre></div>` : ''}
      ${stdout ? `<div class="sec"><div class="label">Output (stdout)</div><pre class="out">${esc(stdout)}</pre></div>` : ''}
      ${stderr ? `<div class="sec"><div class="label">Error (stderr)</div><pre class="err">${esc(stderr)}</pre></div>` : ''}
      ${!stdout && !stderr && !compileOut ? `<div class="sec"><pre style="color:#9ca3af;">(Chương trình chạy xong, không có output)</pre></div>` : ''}
    </body></html>`;
  }

  async function runCode(code, langHint) {
    ensureCodeModalUI();
    const modal = document.getElementById('code-modal');
    const frame = document.getElementById('code-runner-frame');
    const sel = document.getElementById('code-lang-select');
    const status = document.getElementById('code-run-status');
    if (!modal || !frame) { alert('Không tìm thấy khung chạy code trong index.html'); return; }

    const lang = detectLang(code, langHint);
    state.currentRun = { code, lang };
    if (sel) sel.value = lang;
    modal.classList.add('active');

    if (lang === 'html' || lang === 'javascript') {
      if (status) status.textContent = 'Đang chạy web...';
      frame.srcdoc = buildWebPreviewHTML(code, lang);
      setTimeout(() => { if (status) status.textContent = 'Đã chạy xong'; }, 400);
      return;
    }

    const info = RUN_LANGUAGES.find(x => x.id === lang && x.piston);
    if (!info) {
      frame.srcdoc = `<pre style="padding:16px;font-family:monospace;">Không hỗ trợ chạy ngôn ngữ: ${esc(lang)}</pre>`;
      return;
    }
    if (status) status.textContent = `Đang gửi code ${info.name} lên server...`;
    frame.srcdoc = `<!DOCTYPE html><html><body style="margin:0;background:#0d1117;color:#fbbf24;font-family:monospace;padding:16px;">⏳ Đang chạy ${esc(info.name)}...</body></html>`;

    try {
      const res = await fetch(PISTON_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language: info.piston,
          version: info.version || '*',
          files: [{ content: code }]
        })
      });
      if (!res.ok) throw new Error('Piston HTTP ' + res.status);
      const data = await res.json();
      if (data.message && !data.run) throw new Error(data.message);
      frame.srcdoc = buildPistonOutputHTML(data, info.name);
      if (status) status.textContent = 'Đã chạy xong';
    } catch (err) {
      frame.srcdoc = `<!DOCTYPE html><html><body style="margin:0;background:#0d1117;color:#f87171;font-family:monospace;padding:16px;white-space:pre-wrap;">⚠️ Lỗi khi chạy code:\n${esc(err.message || err)}</body></html>`;
      if (status) status.textContent = 'Lỗi';
    }
  }

  function openCodeRunner(code, lang) {
    runCode(code, lang);
  }

  // ============================================================
  // RENDER MARKDOWN + LIVE KATEX + CODE + ESSAY + QUIZ
  // ============================================================
  let mermaidInit = false;

  function renderMarkdown(text, el) {
    if (!window.marked || !window.DOMPurify) { el.textContent = text; return; }
    el.innerHTML = window.DOMPurify.sanitize(window.marked.parse(text || ''));
  }

  // Render Markdown + KaTeX NGAY LẬP TỨC (dùng cả khi đang stream)
  function renderMarkdownLive(text, el) {
    renderMarkdown(text, el);
    if (window.renderMathInElement) {
      try {
        window.renderMathInElement(el, {
          delimiters: [
            { left: '$$', right: '$$', display: true },
            { left: '\\[', right: '\\]', display: true },
            { left: '$', right: '$', display: false },
            { left: '\\(', right: '\\)', display: false }
          ],
          throwOnError: false,
          strict: false
        });
      } catch {}
    }
  }

  function finalizeRender(el) {
    // Đảm bảo KaTeX đã render
    if (window.renderMathInElement) {
      try {
        window.renderMathInElement(el, {
          delimiters: [
            { left: '$$', right: '$$', display: true },
            { left: '\\[', right: '\\]', display: true },
            { left: '$', right: '$', display: false },
            { left: '\\(', right: '\\)', display: false }
          ],
          throwOnError: false,
          strict: false
        });
      } catch {}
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
      const pre = c.parentElement;
      if (!pre || pre.closest('.code-wrap')) return;
      if (c.classList.contains('language-essay') || c.classList.contains('language-mermaid') || c.classList.contains('language-quiz')) return;

      const lang = (c.className.match(/language-([\w+#-]+)/) || [])[1] || '';
      const raw = c.textContent || '';
      const lines = raw.split('\n').length;
      const isLong = lines > 6;

      const w = document.createElement('div'); w.className = 'code-wrap';
      if (isLong) w.classList.add('code-collapsed');

      const h = document.createElement('div'); h.className = 'code-head';
      h.innerHTML = `<span>${esc(lang || 'code')}${isLong ? ` · ${lines} dòng` : ''}</span>`;
      const a = document.createElement('div'); a.className = 'code-head-actions';

      if (isLong) {
        const tg = document.createElement('button');
        tg.className = 'code-btn toggle-code';
        tg.textContent = 'Mở rộng ▼';
        tg.onclick = () => {
          const collapsed = w.classList.toggle('code-collapsed');
          tg.textContent = collapsed ? 'Mở rộng ▼' : 'Thu gọn ▲';
        };
        a.appendChild(tg);
      }

      const b = document.createElement('button'); b.className = 'code-btn'; b.textContent = 'Copy';
      b.onclick = () => navigator.clipboard.writeText(c.textContent).then(() => { b.textContent = '✓'; setTimeout(() => b.textContent = 'Copy', 1200); });
      a.appendChild(b);

      const dl = document.createElement('button'); dl.className = 'code-btn'; dl.textContent = '⬇ Tải'; dl.title = 'Tải code xuống';
      dl.onclick = () => {
        const extMap = { html:'html', htm:'html', javascript:'js', js:'js', python:'py', py:'py', cpp:'cpp', 'c++':'cpp', c:'c', java:'java', csharp:'cs', cs:'cs', go:'go', rust:'rs', rs:'rs', php:'php', ruby:'rb', rb:'rb', css:'css', json:'json', xml:'xml', sql:'sql', bash:'sh', sh:'sh', typescript:'ts', ts:'ts', markdown:'md', md:'md' };
        const ext = extMap[(lang || '').toLowerCase()] || 'txt';
        const blob = new Blob([c.textContent], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `code-${Date.now().toString(36)}.${ext}`;
        link.click();
        URL.revokeObjectURL(url);
      };
      a.appendChild(dl);

      const r = document.createElement('button'); r.className = 'code-btn run'; r.textContent = '▶ Run';
      r.onclick = () => openCodeRunner(c.textContent, lang);
      a.appendChild(r);

      h.appendChild(a);
      pre.parentNode.insertBefore(w, pre);
      w.appendChild(h);
      w.appendChild(pre);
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

  function renderFinalAssistantContent(text, contentEl) {
    contentEl.dataset.finalized = '1';
    renderMarkdownLive(text, contentEl);
    finalizeRender(contentEl);
    enhanceCodeBlocks(contentEl);
    processEssayBlocks(contentEl);
    processQuizBlocks(contentEl);
    processQuizPackPreviews(contentEl);
  }

  // Bộ render khi đang stream: LIVE KaTeX ngay lập tức
  function makeStreamRenderer(contentEl) {
    return timeThrottle((t) => {
      if (contentEl.dataset.finalized === '1') return;
      renderMarkdownLive(t, contentEl);
      updateScrollBtn();
    }, 60);
  }

  async function streamChat({ messages, signal, onDelta, onDone, onError, hasImage }) {
    const key = (typeof POLLINATIONS_API_KEY === 'string') ? POLLINATIONS_API_KEY.trim() : '';
    if (!key || key.includes('THAY_KEY') || key.includes('DAN_API_KEY')) {
      onError?.(new Error('Chưa dán API Key thật! Hãy mở file app.js và dán key vào dòng POLLINATIONS_API_KEY.'));
      return;
    }

    const headers = { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key };
    const textModels = ['openai', 'openai-fast', 'openai-large', 'gemini', 'mistral'];
    const visionModels = ['openai', 'openai-large', 'gemini', 'claude-hybridspace', 'openai-fast'];
    const models = Array.from(new Set(hasImage ? [...visionModels, ...textModels] : textModels));

    let lastErr = null;
    for (const model of models) {
      try {
        const res = await fetch(AI_ENDPOINT, {
          method: 'POST',
          headers,
          body: JSON.stringify({ model, messages, stream: true, temperature: 0.7 }),
          signal
        });

        if (!res.ok) {
          const errText = await res.text().catch(() => '');
          let msg = `HTTP ${res.status}`;
          if (res.status === 401 || res.status === 403) msg = 'API Key không hợp lệ hoặc chưa kích hoạt (' + res.status + ')';
          else if (res.status === 402) msg = 'Tài khoản hết credit / hạn mức API (' + res.status + ')';
          else if (errText) msg += ': ' + errText.slice(0, 160);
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
      renderSuggestions();
      updateScrollBtn();
      return;
    }
    if (w) w.classList.add('hidden-welcome', 'hidden');
    sc?.classList.add('visible');
    if (inner) inner.innerHTML = '';
    chat.messages.forEach(m => appendMsgDOM(m, false));
    state.isNearBottom = true;
    scrollBottom(sc);
    updateScrollBtn();
  }

  function renderSuggestions() {
    const mode = AI_MODES[state.mode] || AI_MODES.CHAT, el = $('welcome-suggestions'); if (!el) return; el.innerHTML = '';
    mode.suggestions.forEach(s => {
      const b = document.createElement('button'); b.className = 'suggestion-btn glass'; b.innerHTML = `<span class="suggestion-arrow">→</span>${s}`;
      b.onclick = () => { $('chat-input').value = s; $('chat-input').focus(); }; el.appendChild(b);
    });
  }

  function getPrevUserMessage(chat, msgId) {
    if (!chat) return null;
    const idx = chat.messages.findIndex(m => m.id === msgId);
    if (idx <= 0) return null;
    for (let i = idx - 1; i >= 0; i--) {
      if (chat.messages[i].role === 'user') return chat.messages[i];
    }
    return null;
  }

  async function regenerateMessage(msgId) {
    if (state.streaming) { showToast('Đang tạo câu trả lời, vui lòng chờ...'); return; }
    const chat = getActiveChat();
    if (!chat) return;
    const idx = chat.messages.findIndex(m => m.id === msgId);
    if (idx < 0) return;

    let uIdx = -1;
    for (let i = idx - 1; i >= 0; i--) {
      if (chat.messages[i].role === 'user') { uIdx = i; break; }
    }
    if (uIdx < 0) return;

    const userMsg = chat.messages[uIdx];
    const toRemove = chat.messages.slice(uIdx);
    toRemove.forEach(m => document.querySelector(`[data-msg-id="${m.id}"]`)?.remove());
    chat.messages.splice(uIdx);
    chat.updatedAt = Date.now();
    db.put('chats', chat).catch(console.error);
    emit('chats-changed');

    await sendMessage(userMsg.content, userMsg.image);
  }

  function rateMessage(msgId, type) {
    const chat = getActiveChat();
    if (!chat) return;
    const msg = chat.messages.find(m => m.id === msgId);
    if (!msg) return;

    const prevUser = getPrevUserMessage(chat, msgId);
    const promptText = prevUser?.content || '';
    const answerText = (msg.content || '').slice(0, 220);

    if (msg.feedback === type) {
      msg.feedback = null;
      showToast('Đã bỏ đánh giá');
    } else {
      msg.feedback = type;
      if (type === 'like') {
        addNode(
          `Người dùng THÍCH câu trả lời cho: "${promptText.slice(0, 140)}". Hãy giữ phong cách và cách trình bày tương tự cho các câu hỏi liên quan.`,
          { category: 'feedback-like', importance: 7, boost: true, extraKeywords: promptText + ' ' + answerText }
        );
        showToast('👍 Đã lưu vào bộ nhớ');
      } else {
        addNode(
          `Người dùng KHÔNG THÍCH câu trả lời cho: "${promptText.slice(0, 140)}". Hãy tránh cách trả lời này, thay đổi cách trình bày hoặc hỏi lại nếu chưa rõ.`,
          { category: 'feedback-dislike', importance: 8, boost: true, extraKeywords: promptText + ' ' + answerText }
        );
        showToast('👎 Đã ghi nhận để cải thiện');
      }
    }

    chat.updatedAt = Date.now();
    db.put('chats', chat).catch(console.error);

    const wrap = document.querySelector(`[data-msg-id="${msgId}"]`);
    if (wrap) {
      wrap.querySelectorAll('.msg-action-btn[data-rate]').forEach(b => {
        b.classList.toggle('like-active', msg.feedback === 'like' && b.dataset.rate === 'like');
        b.classList.toggle('dislike-active', msg.feedback === 'dislike' && b.dataset.rate === 'dislike');
      });
    }
  }

  function renderMsgActions(actionsEl, msg) {
    if (!actionsEl) return;
    actionsEl.innerHTML = '';

    const mkBtn = (cls, title, svg, onClick) => {
      const b = document.createElement('button');
      b.className = 'msg-action-btn' + (cls ? ' ' + cls : '');
      b.title = title;
      b.setAttribute('aria-label', title);
      b.innerHTML = svg;
      b.onclick = onClick;
      return b;
    };

    const copyBtn = mkBtn('', 'Copy câu trả lời', ICONS.copy, () => {
      navigator.clipboard.writeText(msg.content || '').then(() => {
        copyBtn.classList.add('copied');
        showToast('📋 Đã copy');
        setTimeout(() => copyBtn.classList.remove('copied'), 1200);
      });
    });
    actionsEl.appendChild(copyBtn);

    const regenBtn = mkBtn('', 'Làm lại câu trả lời', ICONS.refresh, () => regenerateMessage(msg.id));
    actionsEl.appendChild(regenBtn);

    const likeBtn = mkBtn('rate-btn' + (msg.feedback === 'like' ? ' like-active' : ''), 'Thích câu trả lời', ICONS.thumbUp, () => rateMessage(msg.id, 'like'));
    likeBtn.dataset.rate = 'like';
    actionsEl.appendChild(likeBtn);

    const dislikeBtn = mkBtn('rate-btn' + (msg.feedback === 'dislike' ? ' dislike-active' : ''), 'Không thích câu trả lời', ICONS.thumbDown, () => rateMessage(msg.id, 'dislike'));
    dislikeBtn.dataset.rate = 'dislike';
    actionsEl.appendChild(dislikeBtn);
  }

  function appendMsgDOM(msg, anim = true) {
    const inner = $('chat-inner'), w = document.createElement('div'); w.dataset.msgId = msg.id;
    if (msg.role === 'user') {
      w.className = 'msg-user' + (anim ? ' msg-animate-user' : '');
      const isPack = (msg.content || '').includes('[ASTRA-QUIZ-PACK:');
      w.innerHTML = `<div class="msg-user-actions"><button class="msg-action-btn" data-a="copy" title="Copy">${ICONS.copy}</button><button class="msg-action-btn danger" data-a="del" title="Xoá">${ICONS.trash}</button></div><div class="msg-user-bubble">${msg.image ? `<img src="${msg.image}" alt="uploaded">` : ''}${msg.content ? (isPack ? `<span style="font-family:'JetBrains Mono',monospace;font-size:11px;word-break:break-all">${esc(msg.content)}</span>` : esc(msg.content)) : ''}</div>`;
      if (isPack) {
        const bubble = w.querySelector('.msg-user-bubble');
        unpackQuizPacksInText(msg.content).then(readable => {
          if (!readable) return;
          const dec = document.createElement('div');
          dec.className = 'quiz-pack-decoded';
          dec.style.cssText = 'background:rgba(255,255,255,0.65);color:#111827;border-color:rgba(15,23,42,0.25);';
          dec.textContent = '🔓 Nội dung gói nén:\n' + readable;
          bubble.appendChild(dec);
        }).catch(() => {});
      }
    } else {
      w.className = 'msg-ai' + (anim ? ' msg-animate-ai' : '');
      w.innerHTML = `<div class="msg-ai-avatar nebul-core">${avatarMini()}</div><div class="msg-ai-body"><div class="msg-ai-label">Astra Genius</div><div class="msg-ai-content markdown-body"></div><div class="msg-actions"></div></div>`;
      if (msg.content) {
        const c = w.querySelector('.msg-ai-content');
        renderFinalAssistantContent(msg.content, c);
        renderMsgActions(w.querySelector('.msg-actions'), msg);
      }
    }
    inner.appendChild(w);
    w.querySelectorAll('[data-a]').forEach(b => b.onclick = () => {
      const a = b.dataset.a;
      if (a === 'copy') navigator.clipboard.writeText(msg.content || '').then(() => showToast('📋 Đã copy'));
      if (a === 'del') { const c = getActiveChat(); if (!c) return; c.messages = c.messages.filter(x => x.id !== msg.id); w.remove(); db.put('chats', c).catch(console.error); }
    });
    return w;
  }

  async function sendMessage(text, image = null) {
    if (state.streaming) return;
    let chat = getActiveChat(); if (!chat) chat = createChat();
    const finalText = text || (image ? 'Hãy mô tả và phân tích hình ảnh này.' : '');
    const um = { id: uid(), role: 'user', content: finalText, image, ts: Date.now() };
    const am = { id: uid(), role: 'assistant', content: '', ts: Date.now() };
    chat.messages.push(um, am);

    const wEl = $('welcome'); if (wEl) wEl.classList.add('hidden-welcome', 'hidden');
    const sc = $('chat-scroll');
    sc?.classList.add('visible');

    appendMsgDOM(um, true);
    const aiEl = appendMsgDOM(am, true), contentEl = aiEl.querySelector('.msg-ai-content'), actionsEl = aiEl.querySelector('.msg-actions');
    const think = document.createElement('div'); think.className = 'thinking-indicator';
    think.innerHTML = `<span>Đang suy nghĩ</span><span class="thinking-dots"><span></span><span></span><span></span></span>`;
    contentEl.appendChild(think);

    state.isNearBottom = true;
    scrollBottom(sc);
    updateScrollBtn();

    state.streaming = true; state.abortController = new AbortController(); updateSendBtn();
    if (chat.messages.filter(m => m.role === 'user').length === 1) { chat.title = (finalText || 'Ảnh').slice(0, 40); emit('chats-changed'); }

    const mode = AI_MODES[state.mode] || AI_MODES.CHAT;
    let sys = mode.instruction + MATH_INSTRUCTION + ESSAY_INSTRUCTION + QUIZ_INSTRUCTION + (state.tone === 'humor' ? PERSONALITY_HUMOR : PERSONALITY_SERIOUS) + buildMemoryContext(finalText);
    const apiMsgs = [{ role: 'system', content: sys }];

    // Nếu tin nhắn chứa gói nén quiz, giải nén thêm để AI hiểu nội dung
    const decodedPackContext = finalText.includes('[ASTRA-QUIZ-PACK:')
      ? await unpackQuizPacksInText(finalText)
      : '';

    for (let i = 0; i < chat.messages.length; i++) {
      const m = chat.messages[i];
      if ((m.role === 'user' || m.role === 'assistant') && (m.content || m.image)) {
        if (m.image) {
          apiMsgs.push({
            role: 'user',
            content: [
              { type: 'text', text: m.content || 'Mô tả hình ảnh này.' },
              { type: 'image_url', image_url: { url: m.image } }
            ]
          });
        } else {
          let contentToSend = m.content;
          if (m.role === 'user' && m.id === um.id && decodedPackContext) {
            contentToSend = `${m.content}\n\n[Nội dung giải nén từ gói nén câu trả lời]:\n${decodedPackContext}`;
          }
          apiMsgs.push({ role: m.role, content: contentToSend });
        }
      }
    }

    const streamRender = makeStreamRenderer(contentEl);

    try {
      await streamChat({
        messages: apiMsgs,
        signal: state.abortController.signal,
        hasImage: !!image,
        onDelta: (_, full) => {
          think.remove();
          streamRender(full);
          if (state.isNearBottom) scrollBottom(sc);
          updateScrollBtn();
        },
        onDone: (full) => {
          streamRender.cancel();
          think.remove();
          am.content = full || '(không có phản hồi)';
          renderFinalAssistantContent(am.content, contentEl);
          renderMsgActions(actionsEl, am);
          if (finalText && finalText.length > 10 && !finalText.includes('[ASTRA-QUIZ-PACK:')) addNode(finalText);
          chat.updatedAt = Date.now(); db.put('chats', chat).catch(console.error); emit('chats-changed');
          if (state.isNearBottom) scrollBottom(sc);
          updateScrollBtn();
        },
        onError: (e) => {
          streamRender.cancel();
          think.remove();
          am.content = '⚠️ ' + (e.message || 'Không kết nối được AI');
          renderFinalAssistantContent(am.content, contentEl);
          renderMsgActions(actionsEl, am);
          if (state.isNearBottom) scrollBottom(sc);
          updateScrollBtn();
        }
      });
    } finally {
      streamRender.cancel();
      state.streaming = false; state.abortController = null; updateSendBtn();
    }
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

  function renderTools() {
    const tabs = $('tool-tabs'), body = $('tool-body'); if (!tabs || !body) return;
    const list = [['quiz', 'Quiz'], ['run', 'Chạy Code'], ['prompt', 'Prompt'], ['wordcount', 'Đếm từ'], ['text', 'Văn bản'], ['memory', 'Memory'], ['tts', 'Đọc']];
    tabs.innerHTML = '';
    list.forEach(([id, n]) => {
      const b = document.createElement('button');
      b.className = 'tool-tab' + (state.activeTool === id ? ' active' : '');
      b.textContent = n;
      b.onclick = () => { state.activeTool = id; renderTools(); };
      tabs.appendChild(b);
    });
    body.innerHTML = '';

    if (state.activeTool === 'quiz') {
      body.innerHTML = `
        <p class="tool-note">Tạo biểu mẫu / quiz tương tác. Khi bấm xác nhận, câu trả lời sẽ được nén thành 1 gói văn bản (<code>[ASTRA-QUIZ-PACK]</code>) và đưa thẳng vào khung chat để gửi cho AI hoặc người khác.</p>
        <button class="tool-btn" id="open-wb-quiz-btn" style="margin-bottom:10px">📝 Mở Quiz mẫu: Xây dựng thế giới truyện</button>
        <button class="tool-btn tool-btn-secondary" id="ask-ai-quiz-btn" style="margin-bottom:14px">🤖 Nhờ AI tạo Quiz / Biểu mẫu mới</button>
        <div class="tool-form-group">
          <label class="tool-label">Dán gói nén [ASTRA-QUIZ-PACK...] để giải nén</label>
          <textarea class="tool-textarea" id="unpack-input" rows="4" placeholder="Dán chuỗi [ASTRA-QUIZ-PACK:v1:...]... vào đây..."></textarea>
          <button class="tool-btn tool-btn-secondary" id="unpack-btn" style="margin-top:8px">🔓 Giải nén xem nội dung</button>
        </div>
        <div class="tool-output" id="unpack-output" style="display:none"></div>
      `;
      $('open-wb-quiz-btn').onclick = () => { closeTools(); openWorldbuildingQuizModal(); };
      $('ask-ai-quiz-btn').onclick = () => {
        const inp = $('chat-input');
        inp.value = 'Hãy tạo cho mình một quiz / biểu mẫu gồm 5 câu hỏi trắc nghiệm và 1 ô ý tưởng bổ sung theo đúng định dạng khối ```quiz ... ``` để hiển thị tương tác.';
        closeTools(); inp.focus(); inp.dispatchEvent(new Event('input'));
      };
      $('unpack-btn').onclick = async () => {
        const txt = $('unpack-input').value.trim();
        const out = $('unpack-output');
        out.style.display = 'block';
        out.textContent = 'Đang giải nén...';
        const decoded = await unpackQuizPacksInText(txt);
        out.textContent = decoded || 'Không tìm thấy gói [ASTRA-QUIZ-PACK] hợp lệ.';
      };
    } else if (state.activeTool === 'run') {
      body.innerHTML = `
        <p class="tool-note">Viết code và bấm Chạy. Hỗ trợ HTML/CSS/JS chạy trực tiếp, Python/C++/Java/C/Go/Rust/PHP/Ruby qua Piston API.</p>
        <div class="tool-form-group">
          <label class="tool-label">Ngôn ngữ</label>
          <select id="tool-run-lang" class="tool-input"></select>
        </div>
        <div class="tool-form-group">
          <label class="tool-label">Code</label>
          <textarea id="tool-run-code" class="tool-textarea" rows="12" placeholder="console.log('Hello Astra!');"></textarea>
        </div>
        <button class="tool-btn" id="tool-run-btn">▶ Chạy Code</button>
      `;
      const sel = $('tool-run-lang');
      RUN_LANGUAGES.forEach(l => { const o = document.createElement('option'); o.value = l.id; o.textContent = l.name; sel.appendChild(o); });
      sel.value = 'javascript';
      $('tool-run-btn').onclick = () => {
        const code = $('tool-run-code').value;
        if (!code.trim()) return alert('Hãy nhập code trước');
        const lang = sel.value === 'auto' ? detectLang(code) : sel.value;
        openCodeRunner(code, lang);
      };
    } else if (state.activeTool === 'memory') {
      const render = () => {
        const nodes = loadNodes();
        body.innerHTML = `<p class="tool-note">${nodes.length} ký ức</p><textarea class="tool-textarea" id="mi" placeholder="Thêm ký ức..."></textarea><button class="tool-btn" id="ma" style="margin:6px 0 12px">Thêm</button><div id="ml"></div>`;
        $('ma').onclick = () => { const v = $('mi').value.trim(); if (v) { addNode(v); render(); } };
        const l = $('ml');
        loadNodes().forEach(n => {
          const d = document.createElement('div'); d.className = 'tool-memory-item';
          d.innerHTML = `<div class="tool-memory-content">${esc(n.content)}</div><div class="tool-memory-meta"><span class="tool-memory-cat">${esc(n.category || 'general')}</span><span>⭐ ${n.importance || 5}</span><button class="sb-icon-btn danger">🗑</button></div>`;
          d.querySelector('button').onclick = () => { saveNodes(loadNodes().filter(x => x.id !== n.id)); render(); };
          l.appendChild(d);
        });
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
    ensureCodeModalUI();

    // Thêm nút Quiz cạnh nút micro trong khung nhập
    const micBtn = $('mic-btn');
    if (micBtn && !$('quiz-btn')) {
      const qb = document.createElement('button');
      qb.id = 'quiz-btn';
      qb.className = 'input-icon-btn';
      qb.title = 'Tạo Quiz / Biểu mẫu (Xây dựng thế giới truyện...)';
      qb.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3L22 4"></path><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path></svg>';
      qb.onclick = openWorldbuildingQuizModal;
      micBtn.insertAdjacentElement('afterend', qb);
    }

    if (!document.getElementById('scroll-bottom-btn')) {
      const btn = document.createElement('button');
      btn.id = 'scroll-bottom-btn';
      btn.title = 'Xuống cuối';
      btn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>';
      const content = document.getElementById('content');
      if (content) { content.style.position = 'relative'; content.appendChild(btn); }
    }
    const scrollBtn = document.getElementById('scroll-bottom-btn');
    const chatSc = document.getElementById('chat-scroll');

    if (scrollBtn) {
      scrollBtn.onclick = () => {
        scrollBottom(chatSc, true);
        state.isNearBottom = true;
        scrollBtn.classList.remove('show');
      };
    }
    if (chatSc) {
      chatSc.addEventListener('scroll', () => {
        const near = isNearBottom(chatSc);
        state.isNearBottom = near;
        if (near) scrollBtn?.classList.remove('show');
        else scrollBtn?.classList.add('show');
      }, { passive: true });
    }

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
    $('btn-settings').onclick = () => alert('Đổi theme ở góc trên bên phải. API Key được cấu hình trong file app.js.');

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
      clearImagePreview();
      await sendMessage(t, img);
    };
    $('btn-send').onclick = doSend;
    inp.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); doSend(); } };
    inp.oninput = () => { inp.style.height = 'auto'; inp.style.height = Math.min(inp.scrollHeight, 176) + 'px'; };
    $('btn-stop').onclick = () => state.abortController?.abort();

    $('regen-btn').onclick = async () => {
      const c = getActiveChat();
      if (!c || state.streaming || !c.messages.length) return;
      const last = c.messages[c.messages.length - 1];
      if (last.role === 'assistant') {
        await regenerateMessage(last.id);
      } else if (last.role === 'user') {
        c.messages.pop();
        document.querySelector(`[data-msg-id="${last.id}"]`)?.remove();
        db.put('chats', c).catch(console.error);
        await sendMessage(last.content, last.image);
      }
    };

    const am = $('attach-menu');
    $('attach-btn').onclick = e => { e.stopPropagation(); am?.classList.toggle('hidden'); };
    document.addEventListener('click', () => am?.classList.add('hidden'));
    if (am) am.onclick = e => e.stopPropagation();
    $('attach-library').onclick = () => { am?.classList.add('hidden'); $('image-input').click(); };
    $('attach-camera').onclick = () => { am?.classList.add('hidden'); openCamera(); };
    $('image-input').onchange = async e => {
      const f = e.target.files?.[0];
      await processImageFile(f, 'Ảnh từ thư viện');
      e.target.value = '';
    };
    $('img-remove-btn').onclick = clearImagePreview;

    const inputArea = $('input-area') || $('input-box');
    if (inputArea) {
      ['dragenter', 'dragover'].forEach(ev => inputArea.addEventListener(ev, e => { e.preventDefault(); e.stopPropagation(); inputArea.style.outline = '2px dashed var(--accent)'; }));
      ['dragleave', 'drop'].forEach(ev => inputArea.addEventListener(ev, e => { e.preventDefault(); e.stopPropagation(); inputArea.style.outline = ''; }));
      inputArea.addEventListener('drop', async e => {
        const f = e.dataTransfer?.files?.[0];
        if (f) await processImageFile(f, 'Ảnh kéo thả');
      });
    }

    document.addEventListener('paste', async e => {
      const items = e.clipboardData?.items || [];
      for (const it of items) {
        if (it.type && it.type.startsWith('image/')) {
          const f = it.getAsFile();
          if (f) await processImageFile(f, 'Ảnh từ clipboard');
          break;
        }
      }
    });

    $('camera-close-btn').onclick = closeCamera;
    $('shutter-btn').onclick = () => { if (countdownOn) { let n = 3; $('countdown-overlay').style.display = 'flex'; $('countdown-number').textContent = n; const t = setInterval(() => { n--; if (n <= 0) { clearInterval(t); $('countdown-overlay').style.display = 'none'; capture(); } else $('countdown-number').textContent = n; }, 1000); } else capture(); };
    $('switch-camera-btn').onclick = () => startCam(facing === 'user' ? 'environment' : 'user');
    $('retake-btn').onclick = $('camera-retake-2').onclick = () => { $('camera-stage').classList.remove('review-mode'); $('camera-controls').style.display = 'flex'; $('camera-action-bar').style.display = 'none'; };
    $('camera-use').onclick = () => {
      if (!capBlob) return;
      const r = new FileReader();
      r.onload = () => {
        showImagePreview(r.result, 'Ảnh từ camera');
        closeCamera();
      };
      r.readAsDataURL(capBlob);
    };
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

/* ============================================================
   🎯 INTERACTIVE ONBOARDING TOUR — TỰ CHẠY LẦN ĐẦU
   ============================================================ */
(function () {
  'use strict';

  const STORAGE_KEY = 'tm_tour_done_v2';
  let currentStep = 0;
  let isRunning = false;

  const getEl = sel => document.querySelector(sel);

  const STEPS = [
    { target: () => getEl('#topbar'), title: 'Chào mừng đến Astra Genius 👋', desc: 'Đây là thanh điều khiển trên cùng. Chúng ta sẽ đi qua từng khu vực một để bạn biết cách dùng toàn bộ tính năng nhé!', place: 'bottom' },
    { target: () => window.innerWidth <= 768 ? getEl('#btn-toggle-sidebar') : getEl('#sidebar'), title: 'Thanh bên & Lịch sử trò chuyện', desc: 'Nơi lưu toàn bộ cuộc trò chuyện, thư mục, bộ nhớ (Memory), xuất/nhập dữ liệu. Trên điện thoại, bấm nút ☰ góc trên trái để mở.', place: 'right' },
    { target: () => window.innerWidth <= 768 ? getEl('#btn-new-chat') : getEl('#btn-new-chat-2'), title: 'Tạo cuộc trò chuyện mới', desc: 'Bấm nút "New Chat" để bắt đầu một cuộc trò chuyện mới tinh.', place: 'right' },
    { target: () => getEl('#mode-bar'), title: 'Chọn chế độ AI', desc: 'Chuyển giữa Chat, Code, Deep, Fast, Creative, Math, Trading, Research — AI sẽ trả lời theo phong cách chuyên biệt của từng chế độ.', place: 'bottom' },
    { target: () => getEl('#btn-tools'), title: 'Công cụ tiện ích (Tools)', desc: 'Mở bảng công cụ: Quiz/Biểu mẫu, Chạy code đa ngôn ngữ, tạo Prompt, đếm từ, xử lý văn bản, quản lý Memory và đọc văn bản.', place: 'bottom' },
    { target: () => getEl('.theme-wrapper'), title: 'Đổi giao diện (Theme)', desc: 'Rê chuột hoặc bấm vào để chọn nhanh các theme: Dark, Light, Matrix, Cyberpunk, Galaxy, Pixel.', place: 'bottom' },
    { target: () => getEl('#btn-sound'), title: 'Bật / tắt âm thanh', desc: 'Bật hoặc tắt hiệu ứng âm thanh của ứng dụng.', place: 'bottom' },
    { target: () => getEl('#btn-guide'), title: 'Xem lại hướng dẫn', desc: 'Bất cứ lúc nào muốn xem lại hướng dẫn hoặc chạy lại tour này, hãy bấm vào nút dấu hỏi này nhé!', place: 'bottom' },
    { target: () => getEl('#quiz-btn') || getEl('#input-box'), title: 'Tạo Quiz / Biểu mẫu', desc: 'Bấm nút này để mở bảng hỏi tương tác (như Xây dựng thế giới truyện). Sau khi xác nhận, câu trả lời được nén thành 1 gói văn bản và đưa thẳng vào khung chat.', place: 'top' },
    { target: () => getEl('#input-box'), title: 'Khung nhập câu hỏi', desc: 'Gõ câu hỏi tại đây. Nút + để đính kèm/kéo thả ảnh, nút micro để nhập bằng giọng nói, nút Quiz để mở biểu mẫu, nút 😎 để đổi giọng điệu AI.', place: 'top' },
    { target: () => getEl('#btn-send'), title: 'Gửi tin nhắn', desc: 'Bấm nút Gửi (hoặc Enter) để trò chuyện với Astra Genius. Chúc bạn có trải nghiệm tuyệt vời! 🚀', place: 'top' }
  ];

  function ensureTourDom() {
    if (!document.getElementById('tour-spotlight')) {
      const sp = document.createElement('div');
      sp.id = 'tour-spotlight';
      document.body.appendChild(sp);
    }
    if (!document.getElementById('tour-box')) {
      const box = document.createElement('div');
      box.id = 'tour-box';
      box.innerHTML = `
        <div class="tour-step-badge">
          <span id="tour-step-label">Bước 1 / ${STEPS.length}</span>
        </div>
        <div class="tour-title" id="tour-title"></div>
        <div class="tour-desc" id="tour-desc"></div>
        <div class="tour-footer">
          <div class="tour-dots" id="tour-dots"></div>
          <div class="tour-btns">
            <button class="tour-btn icon-btn skip" id="tour-skip-btn" title="Bỏ qua" aria-label="Bỏ qua">✕</button>
            <button class="tour-btn icon-btn prev" id="tour-prev-btn" title="Trước" aria-label="Trước">←</button>
            <button class="tour-btn next" id="tour-next-btn">Tiếp theo</button>
          </div>
        </div>
      `;
      document.body.appendChild(box);

      box.querySelector('#tour-skip-btn').onclick = finishTour;
      box.querySelector('#tour-prev-btn').onclick = () => {
        if (currentStep > 0) { currentStep--; renderStep(); }
      };
      box.querySelector('#tour-next-btn').onclick = () => {
        if (currentStep < STEPS.length - 1) { currentStep++; renderStep(); }
        else finishTour();
      };
    }
  }

  function renderDots() {
    const dots = document.getElementById('tour-dots');
    if (!dots) return;
    dots.innerHTML = '';
    STEPS.forEach((_, i) => {
      const d = document.createElement('span');
      d.className = 'tour-dot' + (i === currentStep ? ' active' : '');
      dots.appendChild(d);
    });
  }

  function positionElements(targetEl, place) {
    const sp = document.getElementById('tour-spotlight');
    const box = document.getElementById('tour-box');
    if (!sp || !box || !targetEl) return;

    const rect = targetEl.getBoundingClientRect();
    const pad = 6;
    const spTop = Math.max(4, rect.top - pad);
    const spLeft = Math.max(4, rect.left - pad);
    const spWidth = Math.min(window.innerWidth - 8, rect.width + pad * 2);
    const spHeight = Math.min(window.innerHeight - 8, rect.height + pad * 2);

    sp.style.top = spTop + 'px';
    sp.style.left = spLeft + 'px';
    sp.style.width = spWidth + 'px';
    sp.style.height = spHeight + 'px';

    box.style.visibility = 'hidden';
    box.classList.add('active');
    const bw = box.offsetWidth || 320;
    const bh = box.offsetHeight || 170;
    const margin = 14;

    let top = spTop + spHeight + margin;
    let left = spLeft + (spWidth - bw) / 2;

    const canBelow = (top + bh) <= window.innerHeight - 10;
    const canAbove = (spTop - bh - margin) >= 10;

    if (place === 'top' && canAbove) {
      top = spTop - bh - margin;
    } else if (place === 'bottom' && canBelow) {
      top = spTop + spHeight + margin;
    } else if (place === 'right') {
      const rightLeft = spLeft + spWidth + margin;
      if (rightLeft + bw <= window.innerWidth - 10) {
        left = rightLeft;
        top = Math.min(Math.max(12, spTop + 10), window.innerHeight - bh - 12);
      } else if (canBelow) {
        top = spTop + spHeight + margin;
      } else if (canAbove) {
        top = spTop - bh - margin;
      }
    } else {
      if (canBelow) top = spTop + spHeight + margin;
      else if (canAbove) top = spTop - bh - margin;
      else top = 12;
    }

    left = Math.max(12, Math.min(left, window.innerWidth - bw - 12));
    top = Math.max(12, Math.min(top, window.innerHeight - bh - 12));

    box.style.left = left + 'px';
    box.style.top = top + 'px';
    box.style.visibility = 'visible';
  }

  function renderStep() {
    ensureTourDom();
    const step = STEPS[currentStep];
    if (!step) return finishTour();

    let targetEl = step.target();
    if (!targetEl) {
      if (currentStep < STEPS.length - 1) { currentStep++; return renderStep(); }
      return finishTour();
    }

    const r = targetEl.getBoundingClientRect();
    if (r.top < 0 || r.bottom > window.innerHeight) {
      try { targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch {}
    }

    const sp = document.getElementById('tour-spotlight');
    const box = document.getElementById('tour-box');
    if (sp) sp.classList.add('active');
    if (box) box.classList.add('active');

    document.getElementById('tour-step-label').textContent = `Bước ${currentStep + 1} / ${STEPS.length}`;
    document.getElementById('tour-title').textContent = step.title;
    document.getElementById('tour-desc').textContent = step.desc;

    const prevBtn = document.getElementById('tour-prev-btn');
    const nextBtn = document.getElementById('tour-next-btn');
    prevBtn.disabled = currentStep === 0;
    nextBtn.textContent = currentStep === STEPS.length - 1 ? 'Hoàn tất' : 'Tiếp theo';

    renderDots();
    positionElements(targetEl, step.place || 'bottom');
  }

  function startTour() {
    if (isRunning) return;
    isRunning = true;
    currentStep = 0;
    document.querySelectorAll('.guide-modal-overlay.active, #camera-modal.active, #essay-editor-modal.active, #code-modal.active, #quiz-modal.active')
      .forEach(m => m.classList.remove('active'));
    if (window.innerWidth <= 768) {
      document.getElementById('sidebar')?.classList.remove('open');
      document.getElementById('sidebar-overlay')?.classList.remove('show');
    }
    renderStep();
    window.addEventListener('resize', handleResize);
  }

  let resizeTimer = null;
  function handleResize() {
    if (!isRunning) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const step = STEPS[currentStep];
      const targetEl = step?.target();
      if (targetEl) positionElements(targetEl, step.place || 'bottom');
    }, 120);
  }

  function finishTour() {
    isRunning = false;
    window.removeEventListener('resize', handleResize);
    document.getElementById('tour-spotlight')?.classList.remove('active');
    document.getElementById('tour-box')?.classList.remove('active');
    try { localStorage.setItem(STORAGE_KEY, '1'); } catch {}
  }

  function injectReplayButton() {
    const guideBody = document.querySelector('.guide-modal-body');
    if (!guideBody || document.getElementById('tour-replay-btn')) return;
    const btn = document.createElement('button');
    btn.id = 'tour-replay-btn';
    btn.textContent = '🎯 Chạy lại hướng dẫn từng bước (Tour tương tác)';
    btn.style.cssText = `
      width: 100%;
      padding: 12px 14px;
      margin-bottom: 14px;
      border-radius: 12px;
      background: linear-gradient(135deg, var(--accent), var(--accent-2));
      color: #0f172a;
      font-weight: 700;
      font-size: 13.5px;
      cursor: pointer;
      border: none;
      box-shadow: 0 6px 20px -6px rgba(251, 191, 36, 0.5);
      transition: transform 0.15s, filter 0.15s;
    `;
    btn.onclick = () => {
      document.getElementById('guide-modal')?.classList.remove('active');
      setTimeout(startTour, 180);
    };
    guideBody.insertBefore(btn, guideBody.firstChild);
  }

  function boot() {
    ensureTourDom();
    injectReplayButton();
    setTimeout(() => {
      injectReplayButton();
      let done = false;
      try { done = !!localStorage.getItem(STORAGE_KEY); } catch {}
      if (!done) startTour();
    }, 900);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  window.__startAstraTour = startTour;
})();
