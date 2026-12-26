import { normalizeText, esc, showToast } from './utils.js';
import { openCodeRunner } from './code-runner.js';
import { openEssayEditor } from './essay.js';

// ============================================================
// CSS TỰ ĐỘNG INJECT CHO LAUNCHER + VIEWER + PPTX
// ============================================================
(function injectDocStyles() {
  if (document.getElementById('doc-extra-styles')) return;
  const style = document.createElement('style');
  style.id = 'doc-extra-styles';
  style.textContent = `
    /* ---------- LAUNCHER CHUNG ---------- */
    .doc-launcher {
      display: flex;
      align-items: center;
      gap: 12px;
      width: 100%;
      max-width: 560px;
      margin: 10px 0;
      padding: 12px 14px;
      border-radius: 14px;
      background: linear-gradient(135deg, rgba(255,255,255,0.06), rgba(255,255,255,0.02));
      border: 1px solid var(--border-2, rgba(255,255,255,0.18));
      color: var(--text, #e5e7eb);
      cursor: pointer;
      text-align: left;
      transition: transform 0.15s, box-shadow 0.2s, border-color 0.2s;
      box-shadow: 0 6px 20px -10px rgba(0,0,0,0.55);
    }
    .doc-launcher:hover {
      transform: translateY(-2px);
      border-color: var(--accent, #fbbf24);
      box-shadow: 0 10px 26px -10px rgba(251,191,36,0.45);
    }
    .doc-launcher:active { transform: scale(0.985); }

    .doc-launcher-icon {
      width: 42px;
      height: 42px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 18px;
      font-weight: 800;
      color: #0f172a;
      flex-shrink: 0;
      background: linear-gradient(135deg, var(--accent, #fbbf24), var(--accent-2, #f472b6));
    }
    .doc-launcher-code .doc-launcher-icon {
      background: linear-gradient(135deg, #22d3ee, #3b82f6);
      color: #031525;
    }
    .doc-launcher-essay .doc-launcher-icon {
      background: linear-gradient(135deg, #f472b6, #fb7185);
      color: #350a1b;
    }
    .doc-launcher-docx .doc-launcher-icon {
      background: linear-gradient(135deg, #38bdf8, #2563eb);
      color: #ffffff;
    }
    .doc-launcher-pptx .doc-launcher-icon {
      background: linear-gradient(135deg, #fb923c, #ef4444);
      color: #ffffff;
    }
    .doc-launcher-body { flex: 1; min-width: 0; }
    .doc-launcher-title {
      font-size: 13.5px;
      font-weight: 800;
      color: var(--accent, #fbbf24);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .doc-launcher-code .doc-launcher-title { color: #67e8f9; }
    .doc-launcher-essay .doc-launcher-title { color: #f9a8d4; }
    .doc-launcher-docx .doc-launcher-title { color: #7dd3fc; }
    .doc-launcher-pptx .doc-launcher-title { color: #fdba74; }
    .doc-launcher-meta {
      font-size: 11.5px;
      color: var(--text-dim, #9ca3af);
      margin-top: 2px;
      line-height: 1.45;
    }
    .doc-launcher-arrow {
      font-size: 18px;
      color: var(--text-dim, #9ca3af);
      flex-shrink: 0;
      transition: transform 0.15s;
    }
    .doc-launcher:hover .doc-launcher-arrow {
      color: var(--accent, #fbbf24);
      transform: translateX(3px);
    }

    /* ---------- VIEWER MODAL ---------- */
    .doc-viewer-overlay {
      position: fixed;
      inset: 0;
      z-index: 180;
      background: rgba(0,0,0,0.78);
      backdrop-filter: blur(8px);
      display: none;
      align-items: center;
      justify-content: center;
      padding: 16px;
    }
    .doc-viewer-overlay.active { display: flex; }

    .doc-viewer-panel {
      width: min(1120px, 96vw);
      height: min(88vh, 920px);
      background: var(--bg-2, #111827);
      border: 1px solid var(--border-2, rgba(255,255,255,0.18));
      border-radius: 18px;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      box-shadow: 0 30px 80px -20px rgba(0,0,0,0.8);
      animation: docViewerIn 0.25s cubic-bezier(0.34,1.56,0.64,1);
    }
    @keyframes docViewerIn {
      from { opacity: 0; transform: scale(0.94) translateY(12px); }
      to { opacity: 1; transform: scale(1) translateY(0); }
    }
    .doc-viewer-panel.is-fullscreen {
      position: fixed;
      inset: 0;
      width: 100vw;
      height: 100vh;
      max-width: none;
      max-height: none;
      border-radius: 0;
      border: none;
    }

    .doc-viewer-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 12px 16px;
      background: var(--surface, rgba(255,255,255,0.04));
      border-bottom: 1px solid var(--border, rgba(255,255,255,0.08));
      flex-shrink: 0;
    }
    .doc-viewer-title {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 14px;
      font-weight: 800;
      color: var(--accent, #fbbf24);
      min-width: 0;
    }
    .doc-viewer-title span:last-child {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .doc-viewer-header-actions {
      display: flex;
      gap: 6px;
      flex-shrink: 0;
    }
    .doc-viewer-icon-btn {
      width: 34px;
      height: 34px;
      border-radius: 9px;
      border: 1px solid var(--border-2, rgba(255,255,255,0.18));
      background: var(--surface-2, rgba(255,255,255,0.08));
      color: var(--text, #e5e7eb);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      font-size: 15px;
      transition: all 0.15s;
    }
    .doc-viewer-icon-btn:hover {
      border-color: var(--accent, #fbbf24);
      color: var(--accent, #fbbf24);
      transform: translateY(-1px);
    }

    .doc-viewer-body {
      flex: 1;
      overflow: auto;
      padding: 16px;
      background: var(--bg, #0a0a0a);
    }
    .doc-viewer-footer {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
      padding: 10px 16px;
      border-top: 1px solid var(--border, rgba(255,255,255,0.08));
      background: var(--surface, rgba(255,255,255,0.04));
      flex-shrink: 0;
    }
    .doc-viewer-footer:empty { display: none; }

    .doc-action-btn {
      padding: 7px 12px;
      border-radius: 9px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
      border: 1px solid var(--border-2, rgba(255,255,255,0.2));
      background: var(--surface-2, rgba(255,255,255,0.08));
      color: var(--text, #e5e7eb);
      display: inline-flex;
      align-items: center;
      gap: 5px;
      transition: all 0.15s;
    }
    .doc-action-btn:hover {
      border-color: var(--accent, #fbbf24);
      color: var(--accent, #fbbf24);
      transform: translateY(-1px);
    }
    .doc-action-btn.primary {
      background: linear-gradient(135deg, var(--accent, #fbbf24), var(--accent-2, #f472b6));
      color: #0f172a;
      border-color: transparent;
    }

    /* ---------- CODE VIEWER ---------- */
    .doc-code-viewer pre {
      margin: 0;
      padding: 16px;
      border-radius: 12px;
      background: #0d1117 !important;
      border: 1px solid #30363d;
      overflow: auto;
      max-height: none;
    }
    .doc-code-viewer code {
      font-family: 'JetBrains Mono', Consolas, monospace;
      font-size: 13px;
      line-height: 1.6;
      color: #e6edf3 !important;
      background: transparent !important;
      white-space: pre;
    }

    /* ---------- DOCX PAPER ---------- */
    .docx-paper {
      max-width: 760px;
      margin: 0 auto;
      background: #ffffff;
      color: #111827;
      padding: 40px 46px;
      border-radius: 6px;
      box-shadow: 0 14px 40px -12px rgba(0,0,0,0.55);
      font-family: 'Georgia', 'Times New Roman', serif;
      font-size: 15px;
      line-height: 1.75;
    }
    .docx-paper h1 { font-size: 1.8em; margin: 0 0 .7em; border-bottom: 2px solid #e5e7eb; padding-bottom: .3em; }
    .docx-paper h2 { font-size: 1.45em; margin: 1.1em 0 .5em; color: #1d4ed8; }
    .docx-paper h3 { font-size: 1.2em; margin: 1em 0 .4em; color: #334155; }
    .docx-paper p { margin: .65em 0; }
    .docx-paper ul, .docx-paper ol { padding-left: 1.6em; margin: .6em 0; }
    .docx-paper li { margin: .3em 0; }
    .docx-paper strong { color: #000; }
    .docx-paper code {
      background: #f1f5f9;
      padding: .12em .4em;
      border-radius: 4px;
      font-family: 'JetBrains Mono', monospace;
      font-size: .92em;
    }
    .docx-paper blockquote {
      border-left: 4px solid #93c5fd;
      padding-left: 14px;
      margin: .8em 0;
      color: #475569;
    }

    /* ---------- PPTX ---------- */
    .pptx-tabs {
      display: flex;
      gap: 6px;
      margin-bottom: 14px;
      flex-wrap: wrap;
    }
    .pptx-tab {
      padding: 7px 14px;
      border-radius: 999px;
      font-size: 12.5px;
      font-weight: 700;
      border: 1px solid var(--border-2, rgba(255,255,255,0.18));
      background: var(--surface, rgba(255,255,255,0.04));
      color: var(--text-dim, #9ca3af);
      cursor: pointer;
      transition: all 0.15s;
    }
    .pptx-tab:hover { color: var(--accent, #fbbf24); border-color: var(--accent, #fbbf24); }
    .pptx-tab.active {
      background: linear-gradient(135deg, var(--accent, #fbbf24), var(--accent-2, #f472b6));
      color: #0f172a;
      border-color: transparent;
    }
    .pptx-slide-list {
      display: flex;
      flex-direction: column;
      gap: 16px;
      align-items: center;
    }
    .pptx-slide {
      width: 100%;
      max-width: 860px;
      aspect-ratio: 16 / 9;
      border-radius: 14px;
      padding: 22px 28px;
      background: radial-gradient(circle at 15% 15%, rgba(251,191,36,0.16), transparent 55%),
                  radial-gradient(circle at 85% 85%, rgba(139,92,246,0.18), transparent 55%),
                  linear-gradient(135deg, #0f172a, #1e293b);
      color: #e5e7eb;
      display: flex;
      flex-direction: column;
      box-shadow: 0 14px 36px -14px rgba(0,0,0,0.75);
      border: 1px solid rgba(251,191,36,0.25);
      overflow: hidden;
    }
    .pptx-slide-number {
      font-size: 11px;
      font-weight: 700;
      color: rgba(251,191,36,0.75);
      letter-spacing: .4px;
      margin-bottom: 6px;
    }
    .pptx-slide-title {
      font-size: clamp(16px, 2.2vw, 24px);
      font-weight: 800;
      color: #fbbf24;
      margin-bottom: 12px;
      line-height: 1.3;
    }
    .pptx-slide-bullets {
      margin: 0;
      padding-left: 20px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      font-size: clamp(12.5px, 1.5vw, 16px);
      line-height: 1.5;
      color: #e5e7eb;
    }
    .pptx-slide-bullets li::marker { color: #f472b6; }
    .pptx-slide p { margin: 0; }

    .pptx-present-toolbar {
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 10px;
      margin-top: 14px;
      flex-wrap: wrap;
    }
    .pptx-present-counter {
      font-size: 12px;
      color: var(--text-dim, #9ca3af);
      font-weight: 600;
    }

    /* Overlay trình chiếu toàn màn hình */
    #pptx-present-overlay {
      position: fixed;
      inset: 0;
      z-index: 99999;
      background: #000;
      display: none;
      flex-direction: column;
    }
    #pptx-present-overlay.active { display: flex; }
    .pptx-present-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 10px 16px;
      color: #e5e7eb;
      font-size: 12.5px;
      font-weight: 600;
      background: rgba(15,23,42,0.8);
      flex-shrink: 0;
    }
    .pptx-present-exit {
      padding: 6px 12px;
      border-radius: 8px;
      border: 1px solid rgba(255,255,255,0.25);
      background: rgba(255,255,255,0.08);
      color: #fff;
      cursor: pointer;
      font-size: 12px;
      font-weight: 600;
    }
    .pptx-present-stage {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 18px;
      min-height: 0;
    }
    .pptx-present-stage .pptx-slide {
      max-width: min(92vw, 1280px);
      max-height: 100%;
      width: 100%;
      aspect-ratio: 16/9;
      box-shadow: 0 0 60px -10px rgba(251,191,36,0.25);
    }
    .pptx-present-controls {
      display: flex;
      justify-content: center;
      gap: 12px;
      padding: 12px;
      background: rgba(15,23,42,0.85);
      flex-shrink: 0;
    }
    .pptx-present-nav {
      padding: 9px 18px;
      border-radius: 999px;
      border: 1px solid rgba(255,255,255,0.2);
      background: rgba(255,255,255,0.08);
      color: #fff;
      font-weight: 700;
      cursor: pointer;
      font-size: 13px;
    }
    .pptx-present-nav:disabled { opacity: 0.35; cursor: not-allowed; }
  `;
  document.head.appendChild(style);
})();

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function safeFileName(s) {
  return normalizeText(s || 'document')
    .replace(/[\\/:*?"<>|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60) || 'document';
}

// ============================================================
// LAUNCHER BOX
// ============================================================
function createDocLauncher({ icon, title, meta, onClick, className = '' }) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'doc-launcher ' + className;
  btn.title = 'Bấm để mở';

  const iconEl = document.createElement('div');
  iconEl.className = 'doc-launcher-icon';
  iconEl.textContent = icon;

  const body = document.createElement('div');
  body.className = 'doc-launcher-body';

  const titleEl = document.createElement('div');
  titleEl.className = 'doc-launcher-title';
  titleEl.textContent = title || '';

  const metaEl = document.createElement('div');
  metaEl.className = 'doc-launcher-meta';
  metaEl.textContent = meta || '';

  body.appendChild(titleEl);
  body.appendChild(metaEl);

  const arrow = document.createElement('div');
  arrow.className = 'doc-launcher-arrow';
  arrow.textContent = '›';

  btn.appendChild(iconEl);
  btn.appendChild(body);
  btn.appendChild(arrow);
  btn.onclick = onClick;

  return btn;
}

export function createCodeLauncher(code, lang, lines) {
  return createDocLauncher({
    icon: '</>',
    title: `Code · ${lang || 'plaintext'}`,
    meta: `${lines} dòng · Bấm để xem, chạy và tải xuống`,
    className: 'doc-launcher-code',
    onClick: () => openCodeViewer(code, lang)
  });
}

export function createEssayLauncher(text) {
  const words = normalizeText(text).split(/\s+/).filter(Boolean).length;
  return createDocLauncher({
    icon: '📝',
    title: 'Bài văn',
    meta: `${words} từ · Bấm để xem và chỉnh sửa`,
    className: 'doc-launcher-essay',
    onClick: () => {
      const dummy = document.createElement('div');
      dummy.style.display = 'none';
      document.body.appendChild(dummy);
      openEssayEditor(text, dummy);
    }
  });
}

function extractDocxTitle(raw) {
  const lines = String(raw || '').split('\n');
  for (const line of lines) {
    const m = line.match(/^#\s+(.+)/);
    if (m) return m[1].trim().slice(0, 60);
  }
  for (const line of lines) {
    const t = line.trim();
    if (t && !t.startsWith('#') && !t.startsWith('-')) return t.slice(0, 60);
  }
  return '';
}

export function createDocxLauncher(raw) {
  const title = extractDocxTitle(raw);
  const lines = String(raw || '').split('\n').length;
  return createDocLauncher({
    icon: '📄',
    title: `Tài liệu Word${title ? ': ' + title : ''}`,
    meta: `${lines} dòng · Bấm để xem trước và tải .docx`,
    className: 'doc-launcher-docx',
    onClick: () => openDocxViewer(raw, title)
  });
}

export function createPptxLauncher(raw) {
  const parsed = normalizePptxData(raw);
  const count = parsed.slides.length;
  return createDocLauncher({
    icon: '📊',
    title: `Bài trình chiếu${parsed.title ? ': ' + parsed.title : ''}`,
    meta: `${count} slide · Bấm để xem trang / trình chiếu / tải .pptx`,
    className: 'doc-launcher-pptx',
    onClick: () => openPptxViewer(parsed, raw)
  });
}

// ============================================================
// MODAL VIEWER
// ============================================================
let viewerModal = null;
let viewerCleanup = null;

function ensureViewerModal() {
  if (viewerModal) return viewerModal;
  const overlay = document.createElement('div');
  overlay.id = 'doc-viewer-modal';
  overlay.className = 'doc-viewer-overlay';
  overlay.innerHTML = `
    <div class="doc-viewer-panel">
      <div class="doc-viewer-header">
        <div class="doc-viewer-title">
          <span id="doc-viewer-icon"></span>
          <span id="doc-viewer-title-text"></span>
        </div>
        <div class="doc-viewer-header-actions">
          <button class="doc-viewer-icon-btn" id="doc-viewer-fullscreen" title="Toàn màn hình">⛶</button>
          <button class="doc-viewer-icon-btn" id="doc-viewer-close" title="Đóng">✕</button>
        </div>
      </div>
      <div class="doc-viewer-body" id="doc-viewer-body"></div>
      <div class="doc-viewer-footer" id="doc-viewer-footer"></div>
    </div>
  `;
  document.body.appendChild(overlay);

  const panel = overlay.querySelector('.doc-viewer-panel');
  const fsBtn = overlay.querySelector('#doc-viewer-fullscreen');

  overlay.querySelector('#doc-viewer-close').onclick = () => closeViewer();
  overlay.addEventListener('click', e => {
    if (e.target === overlay) closeViewer();
  });
  fsBtn.onclick = () => {
    const isFs = panel.classList.toggle('is-fullscreen');
    fsBtn.textContent = isFs ? '🗗' : '⛶';
    fsBtn.title = isFs ? 'Thoát toàn màn hình' : 'Toàn màn hình';
  };

  viewerModal = overlay;
  return overlay;
}

function openViewer({ icon, title, contentEl, actions, cleanup }) {
  const overlay = ensureViewerModal();
  const panel = overlay.querySelector('.doc-viewer-panel');
  panel.classList.remove('is-fullscreen');
  const fsBtn = overlay.querySelector('#doc-viewer-fullscreen');
  fsBtn.textContent = '⛶';
  fsBtn.title = 'Toàn màn hình';

  overlay.querySelector('#doc-viewer-icon').textContent = icon || '📄';
  overlay.querySelector('#doc-viewer-title-text').textContent = title || '';

  const body = overlay.querySelector('#doc-viewer-body');
  body.innerHTML = '';
  if (contentEl) body.appendChild(contentEl);

  const footer = overlay.querySelector('#doc-viewer-footer');
  footer.innerHTML = '';
  (actions || []).forEach(act => {
    const btn = document.createElement('button');
    btn.className = 'doc-action-btn' + (act.primary ? ' primary' : '');
    btn.innerHTML = `${act.icon || ''} ${esc(act.label || '')}`.trim();
    btn.onclick = act.onClick;
    footer.appendChild(btn);
  });

  viewerCleanup = cleanup || null;
  overlay.classList.add('active');
  body.scrollTop = 0;
}

function closeViewer() {
  if (!viewerModal) return;
  viewerModal.classList.remove('active');
  if (typeof viewerCleanup === 'function') {
    try { viewerCleanup(); } catch {}
  }
  viewerCleanup = null;
}

// ============================================================
// CODE VIEWER
// ============================================================
export function openCodeViewer(code, lang) {
  const wrap = document.createElement('div');
  wrap.className = 'doc-code-viewer';

  const pre = document.createElement('pre');
  const codeEl = document.createElement('code');
  codeEl.className = 'language-' + (lang || 'plaintext');
  codeEl.textContent = String(code || '');
  pre.appendChild(codeEl);
  wrap.appendChild(pre);

  // highlight sau khi gắn? highlight ngay cũng được
  try {
    if (window.hljs) window.hljs.highlightElement(codeEl);
  } catch {}

  const extMap = {
    html: 'html', htm: 'html', javascript: 'js', js: 'js', python: 'py', py: 'py',
    cpp: 'cpp', 'c++': 'cpp', c: 'c', java: 'java', csharp: 'cs', cs: 'cs',
    go: 'go', rust: 'rs', rs: 'rs', php: 'php', ruby: 'rb', rb: 'rb',
    css: 'css', json: 'json', xml: 'xml', sql: 'sql', bash: 'sh', sh: 'sh',
    typescript: 'ts', ts: 'ts', markdown: 'md', md: 'md'
  };
  const ext = extMap[(lang || '').toLowerCase()] || 'txt';

  openViewer({
    icon: '</>',
    title: `Code · ${lang || 'plaintext'}`,
    contentEl: wrap,
    actions: [
      {
        icon: '📋',
        label: 'Copy',
        onClick: () => navigator.clipboard.writeText(code).then(() => showToast('📋 Đã copy code'))
      },
      {
        icon: '⬇',
        label: `Tải .${ext}`,
        onClick: () => downloadBlob(new Blob([code], { type: 'text/plain;charset=utf-8' }), `code-${Date.now().toString(36)}.${ext}`)
      },
      {
        icon: '▶',
        label: 'Chạy thử',
        primary: true,
        onClick: () => {
          closeViewer();
          openCodeRunner(code, lang);
        }
      }
    ]
  });
}

// ============================================================
// DOCX VIEWER
// ============================================================
function renderSafeMarkdown(el, text, inline = false) {
  const clean = normalizeText(text);
  if (window.marked && window.DOMPurify) {
    try {
      const fn = inline && window.marked.parseInline ? window.marked.parseInline.bind(window.marked) : window.marked.parse.bind(window.marked);
      const html = fn(clean);
      el.innerHTML = window.DOMPurify.sanitize(html);
      if (window.renderMathInElement) {
        window.renderMathInElement(el, {
          delimiters: [
            { left: '$$', right: '$$', display: true },
            { left: '$', right: '$', display: false }
          ],
          throwOnError: false
        });
      }
      return;
    } catch {}
  }
  el.textContent = clean;
}

export function openDocxViewer(raw, title) {
  const paper = document.createElement('div');
  paper.className = 'docx-paper';
  renderSafeMarkdown(paper, raw, false);

  openViewer({
    icon: '📄',
    title: title ? `Tài liệu Word · ${title}` : 'Tài liệu Word',
    contentEl: paper,
    actions: [
      {
        icon: '⬇',
        label: 'Tải .docx',
        primary: true,
        onClick: () => downloadDocx(raw, title)
      },
      {
        icon: '📋',
        label: 'Copy nội dung',
        onClick: () => navigator.clipboard.writeText(raw).then(() => showToast('📋 Đã copy nội dung'))
      }
    ]
  });
}

function parseInlineDocxRuns(text) {
  const { TextRun } = window.docx;
  const runs = [];
  const parts = String(text || '').split(/(\*\*[^*]+\*\*)/g);
  parts.forEach(p => {
    if (!p) return;
    if (p.startsWith('**') && p.endsWith('**')) {
      runs.push(new TextRun({ text: p.slice(2, -2), bold: true }));
    } else {
      runs.push(new TextRun({ text: p }));
    }
  });
  return runs;
}

function markdownToDocxChildren(md) {
  const { Paragraph, HeadingLevel, TextRun } = window.docx;
  const lines = String(md || '').split('\n');
  const children = [];

  for (let rawLine of lines) {
    const line = rawLine.replace(/\r$/, '');
    const trimmed = line.trim();

    if (!trimmed) {
      continue;
    }

    if (/^###\s+/.test(trimmed)) {
      children.push(new Paragraph({ heading: HeadingLevel.HEADING_3, children: parseInlineDocxRuns(trimmed.replace(/^###\s+/, '')) }));
    } else if (/^##\s+/.test(trimmed)) {
      children.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: parseInlineDocxRuns(trimmed.replace(/^##\s+/, '')) }));
    } else if (/^#\s+/.test(trimmed)) {
      children.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: parseInlineDocxRuns(trimmed.replace(/^#\s+/, '')) }));
    } else if (/^[-*]\s+/.test(trimmed)) {
      children.push(new Paragraph({ bullet: { level: 0 }, children: parseInlineDocxRuns(trimmed.replace(/^[-*]\s+/, '')) }));
    } else if (/^\d+\.\s+/.test(trimmed)) {
      children.push(new Paragraph({ bullet: { level: 0 }, children: parseInlineDocxRuns(trimmed.replace(/^\d+\.\s+/, '')) }));
    } else {
      children.push(new Paragraph({ children: parseInlineDocxRuns(trimmed) }));
    }
  }

  if (!children.length) {
    children.push(new Paragraph({ children: [new TextRun({ text: ' ' })] }));
  }
  return children;
}

async function downloadDocx(raw, title) {
  if (!window.docx) {
    showToast('Chưa tải được thư viện tạo DOCX');
    return;
  }
  try {
    const { Document, Packer } = window.docx;
    const doc = new Document({
      sections: [{
        properties: {},
        children: markdownToDocxChildren(raw)
      }]
    });
    const blob = await Packer.toBlob(doc);
    downloadBlob(blob, `${safeFileName(title || 'tai-lieu')}.docx`);
    showToast('📄 Đã tạo file .docx');
  } catch (e) {
    console.error(e);
    showToast('Lỗi tạo DOCX: ' + (e.message || e));
  }
}

// ============================================================
// PPTX PARSING + VIEWER
// ============================================================
function extractJsonFromRaw(raw) {
  let s = String(raw || '').trim();
  s = s.replace(/^```(?:json)?/i, '').replace(/```$/i, '').trim();
  const start = s.indexOf('{');
  const end = s.lastIndexOf('}');
  if (start >= 0 && end > start) s = s.slice(start, end + 1);
  return s;
}

function tryParseJson(s) {
  try { return JSON.parse(s); } catch {}
  try {
    const fixed = s.replace(/,\s*([}\]])/g, '$1');
    return JSON.parse(fixed);
  } catch {}
  return null;
}

function fallbackPptxFromText(raw) {
  const txt = String(raw || '').trim();
  if (!txt) return { title: 'Bài trình chiếu', slides: [{ title: 'Slide 1', bullets: [] }] };
  const parts = txt.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
  const slides = parts.slice(0, 30).map((part, idx) => {
    const lines = part.split('\n').map(l => l.replace(/^[-*#]+\s*/, '').trim()).filter(Boolean);
    const title = lines.shift() || `Slide ${idx + 1}`;
    return { title: title.slice(0, 80), bullets: lines.slice(0, 6) };
  });
  return { title: slides[0]?.title || 'Bài trình chiếu', slides };
}

function normalizePptxData(raw) {
  let data = null;
  if (raw && typeof raw === 'object') {
    data = raw;
  } else {
    const jsonStr = extractJsonFromRaw(raw);
    data = tryParseJson(jsonStr);
  }

  if (!data) {
    return fallbackPptxFromText(raw);
  }

  if (Array.isArray(data)) {
    data = { title: 'Bài trình chiếu', slides: data };
  }

  const rawSlides = data.slides || data.pages || data.items || [];
  const slides = (Array.isArray(rawSlides) ? rawSlides : []).map((s, idx) => {
    if (typeof s === 'string') {
      return { title: `Slide ${idx + 1}`, bullets: s.split('\n').filter(Boolean) };
    }
    const title = s.title || s.heading || s.name || `Slide ${idx + 1}`;
    let bullets = [];
    if (Array.isArray(s.bullets)) bullets = s.bullets;
    else if (Array.isArray(s.points)) bullets = s.points;
    else if (Array.isArray(s.content)) bullets = s.content;
    else if (typeof s.content === 'string') bullets = s.content.split('\n').filter(Boolean);
    else if (typeof s.text === 'string') bullets = s.text.split('\n').filter(Boolean);

    return {
      title: normalizeText(title),
      bullets: bullets.map(b => normalizeText(typeof b === 'string' ? b : (b?.text || ''))).filter(Boolean)
    };
  });

  if (!slides.length) {
    return fallbackPptxFromText(raw);
  }

  return {
    title: normalizeText(data.title || 'Bài trình chiếu'),
    slides
  };
}

function buildSlideElement(slide, index) {
  const slideEl = document.createElement('div');
  slideEl.className = 'pptx-slide';

  const num = document.createElement('div');
  num.className = 'pptx-slide-number';
  num.textContent = `SLIDE ${index + 1}`;
  slideEl.appendChild(num);

  const titleEl = document.createElement('div');
  titleEl.className = 'pptx-slide-title';
  renderSafeMarkdown(titleEl, slide.title || `Slide ${index + 1}`, true);
  slideEl.appendChild(titleEl);

  const ul = document.createElement('ul');
  ul.className = 'pptx-slide-bullets';
  (slide.bullets || []).forEach(b => {
    const li = document.createElement('li');
    renderSafeMarkdown(li, b, true);
    ul.appendChild(li);
  });
  slideEl.appendChild(ul);

  return slideEl;
}

export function openPptxViewer(parsed, raw) {
  const wrap = document.createElement('div');
  wrap.className = 'pptx-viewer';

  const tabs = document.createElement('div');
  tabs.className = 'pptx-tabs';

  const tabPages = document.createElement('button');
  tabPages.className = 'pptx-tab active';
  tabPages.textContent = '🖼️ Hiện trang';

  const tabPresent = document.createElement('button');
  tabPresent.className = 'pptx-tab';
  tabPresent.textContent = '▶ Trình chiếu';

  tabs.appendChild(tabPages);
  tabs.appendChild(tabPresent);
  wrap.appendChild(tabs);

  const content = document.createElement('div');
  wrap.appendChild(content);

  let currentMode = 'pages';
  let currentIndex = 0;

  function renderPages() {
    content.innerHTML = '';
    const list = document.createElement('div');
    list.className = 'pptx-slide-list';
    parsed.slides.forEach((s, i) => {
      list.appendChild(buildSlideElement(s, i));
    });
    content.appendChild(list);
  }

  function renderPresentMode() {
    content.innerHTML = '';
    const stage = document.createElement('div');
    stage.style.cssText = 'display:flex;justify-content:center;';
    stage.appendChild(buildSlideElement(parsed.slides[currentIndex], currentIndex));
    content.appendChild(stage);

    const toolbar = document.createElement('div');
    toolbar.className = 'pptx-present-toolbar';

    const prev = document.createElement('button');
    prev.className = 'doc-action-btn';
    prev.textContent = '← Trước';
    prev.disabled = currentIndex <= 0;
    prev.onclick = () => {
      if (currentIndex > 0) {
        currentIndex--;
        renderPresentMode();
      }
    };

    const counter = document.createElement('span');
    counter.className = 'pptx-present-counter';
    counter.textContent = `${currentIndex + 1} / ${parsed.slides.length}`;

    const next = document.createElement('button');
    next.className = 'doc-action-btn';
    next.textContent = 'Tiếp →';
    next.disabled = currentIndex >= parsed.slides.length - 1;
    next.onclick = () => {
      if (currentIndex < parsed.slides.length - 1) {
        currentIndex++;
        renderPresentMode();
      }
    };

    const fullBtn = document.createElement('button');
    fullBtn.className = 'doc-action-btn primary';
    fullBtn.textContent = '⛶ Trình chiếu toàn màn hình';
    fullBtn.onclick = () => openPresentationOverlay(parsed, currentIndex);

    toolbar.appendChild(prev);
    toolbar.appendChild(counter);
    toolbar.appendChild(next);
    toolbar.appendChild(fullBtn);
    content.appendChild(toolbar);
  }

  function updateMode() {
    tabPages.classList.toggle('active', currentMode === 'pages');
    tabPresent.classList.toggle('active', currentMode === 'present');
    if (currentMode === 'pages') renderPages();
    else renderPresentMode();
  }

  tabPages.onclick = () => { currentMode = 'pages'; updateMode(); };
  tabPresent.onclick = () => { currentMode = 'present'; updateMode(); };

  updateMode();

  openViewer({
    icon: '📊',
    title: `Bài trình chiếu · ${parsed.title}`,
    contentEl: wrap,
    actions: [
      {
        icon: '⬇',
        label: 'Tải .pptx',
        primary: true,
        onClick: () => downloadPptx(parsed)
      },
      {
        icon: '📋',
        label: 'Copy JSON',
        onClick: () => navigator.clipboard.writeText(raw || JSON.stringify(parsed, null, 2)).then(() => showToast('📋 Đã copy dữ liệu slide'))
      }
    ]
  });
}

// ============================================================
// TẢI PPTX BẰNG PptxGenJS
// ============================================================
function stripMarkdownLight(text) {
  return normalizeText(text)
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/[*_`#>]/g, '')
    .replace(/\$([^$]+)\$/g, '$1')
    .trim();
}

async function downloadPptx(parsed) {
  if (!window.PptxGenJS) {
    showToast('Chưa tải được thư viện tạo PPTX');
    return;
  }
  try {
    const pptx = new window.PptxGenJS();
    pptx.layout = 'LAYOUT_WIDE';
    pptx.author = 'Astra Genius';
    pptx.title = parsed.title || 'Bài trình chiếu';

    parsed.slides.forEach((s, idx) => {
      const slide = pptx.addSlide();
      slide.background = { color: '0F172A' };

      slide.addText(stripMarkdownLight(s.title || `Slide ${idx + 1}`), {
        x: 0.55,
        y: 0.35,
        w: 8.9,
        h: 0.85,
        fontSize: 28,
        bold: true,
        color: 'FBBF24',
        valign: 'middle'
      });

      const bullets = (s.bullets || []).map(b => ({
        text: stripMarkdownLight(b),
        options: { bullet: true, breakLine: true }
      }));

      if (bullets.length) {
        slide.addText(bullets, {
          x: 0.75,
          y: 1.45,
          w: 8.5,
          h: 4.3,
          fontSize: 18,
          color: 'E5E7EB',
          valign: 'top',
          paraSpaceAfter: 8
        });
      }
    });

    let blob;
    if (typeof pptx.write === 'function') {
      blob = await pptx.write({ outputType: 'blob' });
    } else {
      await pptx.writeFile({ fileName: `${safeFileName(parsed.title)}.pptx` });
      showToast('📊 Đã tạo file .pptx');
      return;
    }

    downloadBlob(blob, `${safeFileName(parsed.title)}.pptx`);
    showToast('📊 Đã tạo file .pptx');
  } catch (e) {
    console.error(e);
    try {
      const pptx = new window.PptxGenJS();
      pptx.layout = 'LAYOUT_WIDE';
      parsed.slides.forEach((s, idx) => {
        const slide = pptx.addSlide();
        slide.addText(stripMarkdownLight(s.title || `Slide ${idx + 1}`), { x: 0.5, y: 0.4, w: 9, h: 0.8, fontSize: 28, bold: true });
        const bullets = (s.bullets || []).map(b => ({ text: stripMarkdownLight(b), options: { bullet: true, breakLine: true } }));
        if (bullets.length) slide.addText(bullets, { x: 0.7, y: 1.4, w: 8.6, h: 4.2, fontSize: 18 });
      });
      await pptx.writeFile({ fileName: `${safeFileName(parsed.title)}.pptx` });
      showToast('📊 Đã tạo file .pptx');
    } catch (err2) {
      showToast('Lỗi tạo PPTX: ' + (err2.message || err2));
    }
  }
}

// ============================================================
// OVERLAY TRÌNH CHIẾU TOÀN MÀN HÌNH
// ============================================================
let presentationState = null;

function ensurePresentationOverlay() {
  let overlay = document.getElementById('pptx-present-overlay');
  if (overlay) return overlay;

  overlay = document.createElement('div');
  overlay.id = 'pptx-present-overlay';
  overlay.innerHTML = `
    <div class="pptx-present-top">
      <span id="pptx-present-title"></span>
      <span id="pptx-present-counter"></span>
      <button class="pptx-present-exit" id="pptx-present-exit">Thoát (Esc)</button>
    </div>
    <div class="pptx-present-stage" id="pptx-present-stage"></div>
    <div class="pptx-present-controls">
      <button class="pptx-present-nav" id="pptx-present-prev">← Trước</button>
      <button class="pptx-present-nav" id="pptx-present-next">Tiếp →</button>
    </div>
  `;
  document.body.appendChild(overlay);

  overlay.querySelector('#pptx-present-exit').onclick = closePresentationOverlay;
  overlay.querySelector('#pptx-present-prev').onclick = () => movePresentation(-1);
  overlay.querySelector('#pptx-present-next').onclick = () => movePresentation(1);

  return overlay;
}

function renderPresentationSlide() {
  if (!presentationState) return;
  const { parsed, index } = presentationState;
  const slide = parsed.slides[index];
  if (!slide) return;

  const stage = document.getElementById('pptx-present-stage');
  stage.innerHTML = '';
  stage.appendChild(buildSlideElement(slide, index));

  document.getElementById('pptx-present-counter').textContent = `${index + 1} / ${parsed.slides.length}`;
  document.getElementById('pptx-present-title').textContent = parsed.title || '';

  document.getElementById('pptx-present-prev').disabled = index <= 0;
  document.getElementById('pptx-present-next').disabled = index >= parsed.slides.length - 1;
}

function movePresentation(delta) {
  if (!presentationState) return;
  const max = presentationState.parsed.slides.length - 1;
  const next = Math.max(0, Math.min(max, presentationState.index + delta));
  if (next === presentationState.index) return;
  presentationState.index = next;
  renderPresentationSlide();
}

function handlePresentationKey(e) {
  if (!presentationState) return;
  if (e.key === 'Escape') {
    closePresentationOverlay();
  } else if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
    e.preventDefault();
    movePresentation(1);
  } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
    e.preventDefault();
    movePresentation(-1);
  }
}

export function openPresentationOverlay(parsed, startIndex = 0) {
  const overlay = ensurePresentationOverlay();
  presentationState = { parsed, index: Math.max(0, Math.min(parsed.slides.length - 1, startIndex)) };
  renderPresentationSlide();
  overlay.classList.add('active');
  document.addEventListener('keydown', handlePresentationKey);
}

function closePresentationOverlay() {
  const overlay = document.getElementById('pptx-present-overlay');
  if (overlay) overlay.classList.remove('active');
  document.removeEventListener('keydown', handlePresentationKey);
  presentationState = null;
}

// ============================================================
// XỬ LÝ KHỐI TRONG CHAT
// ============================================================
export function processDocxBlocks(el) {
  el.querySelectorAll('code.language-docx').forEach(c => {
    const pre = c.closest('pre');
    if (!pre || pre.dataset.docxDone) return;
    pre.dataset.docxDone = '1';
    const raw = c.textContent || '';
    pre.replaceWith(createDocxLauncher(raw));
  });
}

export function processPptxBlocks(el) {
  el.querySelectorAll('code.language-pptx').forEach(c => {
    const pre = c.closest('pre');
    if (!pre || pre.dataset.pptxDone) return;
    pre.dataset.pptxDone = '1';
    const raw = c.textContent || '';
    pre.replaceWith(createPptxLauncher(raw));
  });
}
