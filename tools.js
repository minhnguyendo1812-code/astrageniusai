import { state } from './state.js';
import { loadNodes, saveNodes, addNode } from './memory.js';
import { RUN_LANGUAGES, detectLang, openCodeRunner } from './code-runner.js';
import { openQuizModal, openWorldbuildingQuizModal, unpackQuizPacksInText, getLastQuiz } from './quiz.js';
import { esc, normalizeText, showToast } from './utils.js';

const $ = id => document.getElementById(id);

export function renderTools() {
  const tabs = $('tool-tabs'), body = $('tool-body');
  if (!tabs || !body) return;

  const list = [
    ['quiz', 'Quiz'],
    ['run', 'Chạy Code'],
    ['prompt', 'Prompt'],
    ['wordcount', 'Đếm từ'],
    ['text', 'Văn bản'],
    ['memory', 'Memory'],
    ['tts', 'Đọc']
  ];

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
    const lastQ = getLastQuiz();
    body.innerHTML = `
      <p class="tool-note">Kết quả quiz sau khi xác nhận sẽ hiện thành thẻ trong khung chat và gửi luôn đáp án + điểm cho AI.</p>
      <button class="tool-btn" id="open-last-quiz-btn" style="margin-bottom:10px">
        📌 Mở Quiz gần nhất${lastQ ? ': ' + esc((lastQ.title || '').slice(0, 32)) : ' (chưa có)'}
      </button>
      <button class="tool-btn tool-btn-secondary" id="open-wb-quiz-btn" style="margin-bottom:10px">📖 Mở Quiz mẫu: Xây dựng thế giới truyện</button>
      <button class="tool-btn tool-btn-secondary" id="ask-ai-quiz-btn" style="margin-bottom:14px">🤖 Nhờ AI tạo Quiz / Biểu mẫu mới</button>
      <div class="tool-form-group">
        <label class="tool-label">Dán gói nén [ASTRA-QUIZ-PACK...] để giải nén</label>
        <textarea class="tool-textarea" id="unpack-input" rows="4" placeholder="Dán chuỗi [ASTRA-QUIZ-PACK:v1:...]..."></textarea>
        <button class="tool-btn tool-btn-secondary" id="unpack-btn" style="margin-top:8px">🔓 Giải nén xem nội dung</button>
      </div>
      <div class="tool-output" id="unpack-output" style="display:none"></div>
    `;
    $('open-last-quiz-btn').onclick = () => { closeTools(); openQuizModal(); };
    $('open-wb-quiz-btn').onclick = () => { closeTools(); openWorldbuildingQuizModal(); };
    $('ask-ai-quiz-btn').onclick = () => {
      const inp = $('chat-input');
      inp.value = normalizeText('Hãy tạo cho mình một quiz trắc nghiệm có đáp án đúng để tự chấm điểm, gồm 5 câu hỏi và 1 ô ý tưởng bổ sung, theo đúng định dạng khối ```quiz ... ```.');
      closeTools();
      inp.focus();
      inp.dispatchEvent(new Event('input'));
    };
    $('unpack-btn').onclick = async () => {
      const txt = $('unpack-input').value.trim();
      const out = $('unpack-output');
      out.style.display = 'block';
      out.textContent = 'Đang giải nén...';
      out.textContent = await unpackQuizPacksInText(txt) || 'Không tìm thấy gói [ASTRA-QUIZ-PACK] hợp lệ.';
    };
  } else if (state.activeTool === 'run') {
    body.innerHTML = `
      <p class="tool-note">Viết code và bấm Chạy. Hỗ trợ HTML/CSS/JS trực tiếp, Python/C++/Java/C/Go/Rust/PHP/Ruby qua Piston API.</p>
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
      if (!code.trim()) return showToast('Hãy nhập code trước');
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
        const d = document.createElement('div');
        d.className = 'tool-memory-item';
        d.innerHTML = `<div class="tool-memory-content">${esc(n.content)}</div><div class="tool-memory-meta"><span class="tool-memory-cat">${esc(n.category || 'general')}</span><span>⭐ ${n.importance || 5}</span><button class="sb-icon-btn danger">🗑</button></div>`;
        d.querySelector('button').onclick = () => { saveNodes(loadNodes().filter(x => x.id !== n.id)); render(); };
        l.appendChild(d);
      });
    };
    render();
  } else if (state.activeTool === 'wordcount') {
    body.innerHTML = `<textarea class="tool-textarea" id="wi" rows="6" placeholder="Dán văn bản..."></textarea><button class="tool-btn" id="wg">Đếm</button><div class="tool-output" id="wo" style="margin-top:8px">0</div>`;
    $('wg').onclick = () => {
      const t = normalizeText($('wi').value);
      $('wo').textContent = `${t.length} ký tự · ${t.trim().split(/\s+/).filter(Boolean).length} từ`;
    };
  } else if (state.activeTool === 'text') {
    body.innerHTML = `<textarea class="tool-textarea" id="ti" rows="6" placeholder="Văn bản..."></textarea><div style="display:flex;gap:6px;margin:8px 0;flex-wrap:wrap"><button class="tool-btn tool-btn-secondary" id="tu">IN HOA</button><button class="tool-btn tool-btn-secondary" id="tl">thường</button></div><div class="tool-output" id="to" style="display:none"></div>`;
    $('tu').onclick = () => { const o = $('to'); o.style.display = 'block'; o.textContent = normalizeText($('ti').value).toUpperCase(); };
    $('tl').onclick = () => { const o = $('to'); o.style.display = 'block'; o.textContent = normalizeText($('ti').value).toLowerCase(); };
  } else if (state.activeTool === 'tts') {
    body.innerHTML = `<textarea class="tool-textarea" id="si" rows="6" placeholder="Văn bản..."></textarea><button class="tool-btn" id="sp" style="margin-top:8px">▶ Đọc</button>`;
    $('sp').onclick = () => {
      const t = normalizeText($('si').value);
      if (t && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(t);
        u.lang = 'vi-VN';
        window.speechSynthesis.speak(u);
      }
    };
  } else {
    body.innerHTML = `<textarea class="tool-textarea" id="pi" placeholder="Mô tả yêu cầu..."></textarea><button class="tool-btn" id="pg" style="margin-top:8px">Tạo Prompt</button>`;
    $('pg').onclick = () => {
      const v = $('pi').value.trim();
      if (!v) return;
      $('chat-input').value = normalizeText(`Đóng vai chuyên gia, hãy viết prompt chi tiết để thực hiện: ${v}`);
      closeTools();
      $('chat-input').focus();
    };
  }
}

export function closeTools() {
  document.getElementById('tool-panel')?.classList.add('hidden');
  document.getElementById('tool-overlay')?.classList.remove('show');
}

export function initTools() {
  document.getElementById('btn-tools').onclick = () => {
    const p = document.getElementById('tool-panel');
    if (p.classList.contains('hidden')) {
      p.classList.remove('hidden');
      document.getElementById('tool-overlay').classList.add('show');
      renderTools();
    } else closeTools();
  };
  document.getElementById('btn-close-tools').onclick = closeTools;
  document.getElementById('tool-overlay').onclick = closeTools;
  document.getElementById('btn-memory').onclick = () => {
    document.getElementById('tool-panel').classList.remove('hidden');
    document.getElementById('tool-overlay').classList.add('show');
    state.activeTool = 'memory';
    renderTools();
  };
}
