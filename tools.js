import { state, emit } from './state.js';
import { loadNodes, saveNodes, addNode } from './memory.js';
import { uid } from './utils.js';

const TOOLS = [
  { id: 'prompt', name: 'Prompt' },
  { id: 'wordcount', name: 'Đếm từ' },
  { id: 'text', name: 'Văn bản' },
  { id: 'memory', name: 'Memory' },
  { id: 'tts', name: 'Đọc văn bản' }
];

export function toggleTools() {
  const panel = document.getElementById('tool-panel');
  const overlay = document.getElementById('tool-overlay');
  if (panel.classList.contains('hidden')) {
    panel.classList.remove('hidden');
    overlay.classList.add('show');
    renderTools();
  } else {
    panel.classList.add('hidden');
    overlay.classList.remove('show');
  }
}

export function closeTools() {
  document.getElementById('tool-panel').classList.add('hidden');
  document.getElementById('tool-overlay').classList.remove('show');
}

function renderTools() {
  const tabsEl = document.getElementById('tool-tabs');
  tabsEl.innerHTML = '';
  TOOLS.forEach(t => {
    const btn = document.createElement('button');
    btn.className = 'tool-tab' + (state.activeTool === t.id ? ' active' : '');
    btn.textContent = t.name;
    btn.onclick = () => { state.activeTool = t.id; renderTools(); };
    tabsEl.appendChild(btn);
  });
  const bodyEl = document.getElementById('tool-body');
  bodyEl.innerHTML = '';
  const renderer = { prompt: renderPromptTool, wordcount: renderWordCountTool, text: renderTextTool, memory: renderMemoryTool, tts: renderTtsTool }[state.activeTool];
  if (renderer) renderer(bodyEl);
}

function renderPromptTool(body) {
  body.innerHTML = `
    <div class="tool-form-group">
      <label class="tool-label">Tạo prompt chuyên nghiệp</label>
      <p class="tool-note">Mô tả ý tưởng, mình sẽ tạo prompt chuẩn cho AI.</p>
      <textarea class="tool-textarea" id="prompt-input" placeholder="VD: Viết blog về AI cho người mới..."></textarea>
    </div>
    <button class="tool-btn" id="prompt-gen">Tạo Prompt</button>
    <div class="tool-form-group" style="margin-top:12px">
      <div class="tool-output" id="prompt-output" style="display:none"></div>
    </div>
  `;
  document.getElementById('prompt-gen').onclick = () => {
    const input = document.getElementById('prompt-input').value.trim();
    if (!input) return;
    const prompt = `Đóng vai một chuyên gia prompt engineering, hãy viết một prompt chi tiết, rõ ràng, có cấu trúc để AI thực hiện yêu cầu sau một cách xuất sắc:\n\nYÊU CẦU: ${input}\n\nPrompt cần có:\n- Vai trò (role)\n- Nhiệm vụ cụ thể\n- Ngữ cảnh\n- Định dạng đầu ra\n- Ràng buộc / tiêu chí chất lượng\n\nTrả về prompt hoàn chỉnh bằng tiếng Việt (hoặc theo ngôn ngữ yêu cầu).`;
    document.getElementById('chat-input').value = prompt;
    closeTools();
    document.getElementById('chat-input').focus();
  };
}

function renderWordCountTool(body) {
  body.innerHTML = `
    <div class="tool-form-group">
      <label class="tool-label">Dán văn bản để đếm</label>
      <textarea class="tool-textarea" id="wc-input" rows="8" placeholder="Dán văn bản ở đây..."></textarea>
    </div>
    <button class="tool-btn" id="wc-go">Đếm</button>
    <div class="tool-form-group" style="margin-top:12px">
      <div class="tool-output" id="wc-output">0 ký tự · 0 từ · 0 câu</div>
    </div>
  `;
  document.getElementById('wc-go').onclick = () => {
    const text = document.getElementById('wc-input').value;
    const chars = text.length;
    const words = text.trim().split(/\s+/).filter(Boolean).length;
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0).length;
    document.getElementById('wc-output').textContent = `${chars} ký tự · ${words} từ · ${sentences} câu`;
  };
}

function renderTextTool(body) {
  body.innerHTML = `
    <div class="tool-form-group">
      <label class="tool-label">Xử lý văn bản</label>
      <textarea class="tool-textarea" id="txt-input" rows="6" placeholder="Dán văn bản..."></textarea>
    </div>
    <div style="display:flex;gap:6px;flex-wrap:wrap">
      <button class="tool-btn tool-btn-secondary" data-op="upper" style="width:auto">IN HOA</button>
      <button class="tool-btn tool-btn-secondary" data-op="lower" style="width:auto">thường</button>
      <button class="tool-btn tool-btn-secondary" data-op="title" style="width:auto">Title Case</button>
      <button class="tool-btn tool-btn-secondary" data-op="reverse" style="width:auto">Đảo ngược</button>
      <button class="tool-btn tool-btn-secondary" data-op="trim" style="width:auto">Trim</button>
    </div>
    <div class="tool-form-group" style="margin-top:12px">
      <div class="tool-output" id="txt-output" style="display:none"></div>
    </div>
  `;
  body.querySelectorAll('[data-op]').forEach(btn => {
    btn.onclick = () => {
      const text = document.getElementById('txt-input').value;
      const op = btn.dataset.op;
      let result = text;
      if (op === 'upper') result = text.toUpperCase();
      else if (op === 'lower') result = text.toLowerCase();
      else if (op === 'title') result = text.replace(/\b\w/g, c => c.toUpperCase());
      else if (op === 'reverse') result = text.split('').reverse().join('');
      else if (op === 'trim') result = text.trim().replace(/\n{3,}/g, '\n\n');
      const out = document.getElementById('txt-output');
      out.textContent = result;
      out.style.display = 'block';
    };
  });
}

function renderMemoryTool(body) {
  const nodes = loadNodes();
  body.innerHTML = `
    <p class="tool-note">${nodes.length} ký ức được lưu (tối đa 200). Thêm thủ công hoặc xoá.</p>
    <div class="tool-form-group">
      <textarea class="tool-textarea" id="mem-input" placeholder="Thêm ký ức mới..."></textarea>
      <button class="tool-btn" id="mem-add" style="margin-top:6px">Thêm</button>
    </div>
    <div id="mem-list"></div>
  `;
  const listEl = document.getElementById('mem-list');
  const render = () => {
    listEl.innerHTML = '';
    loadNodes().forEach(n => {
      const div = document.createElement('div');
      div.className = 'tool-memory-item';
      div.innerHTML = `
        <div class="tool-memory-content">${escapeHtml(n.content)}</div>
        <div class="tool-memory-meta">
          <span class="tool-memory-cat">${n.category || 'general'}</span>
          <span>⭐ ${n.importance || 5}</span>
          <button class="sb-icon-btn danger" data-del="${n.id}">🗑</button>
        </div>
      `;
      div.querySelector('[data-del]').onclick = () => {
        const nodes = loadNodes().filter(x => x.id !== n.id);
        saveNodes(nodes);
        render();
      };
      listEl.appendChild(div);
    });
  };
  document.getElementById('mem-add').onclick = () => {
    const text = document.getElementById('mem-input').value.trim();
    if (!text) return;
    addNode(text, { category: 'manual' });
    document.getElementById('mem-input').value = '';
    render();
  };
  render();
}

function renderTtsTool(body) {
  body.innerHTML = `
    <div class="tool-form-group">
      <label class="tool-label">Đọc văn bản</label>
      <textarea class="tool-textarea" id="tts-input" rows="6" placeholder="Nhập văn bản..."></textarea>
    </div>
    <button class="tool-btn" id="tts-play">▶ Đọc</button>
    <button class="tool-btn tool-btn-secondary" id="tts-stop" style="margin-top:6px">■ Dừng</button>
  `;
  document.getElementById('tts-play').onclick = () => {
    const text = document.getElementById('tts-input').value;
    if (!text || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'vi-VN';
    window.speechSynthesis.speak(u);
  };
  document.getElementById('tts-stop').onclick = () => window.speechSynthesis.cancel();
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);
}

export function initTools() {
  document.getElementById('btn-tools').onclick = toggleTools;
  document.getElementById('btn-close-tools').onclick = closeTools;
  document.getElementById('tool-overlay').onclick = closeTools;
}