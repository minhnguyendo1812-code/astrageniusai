import { normalizeText, formatChemFormulas, timeThrottle, updateScrollBtn } from './utils.js';
import { openCodeRunner } from './code-runner.js';
import { openEssayEditor } from './essay.js';

let mermaidInit = false;

export function renderMarkdown(text, el) {
  const clean = normalizeText(text);
  if (!window.marked || !window.DOMPurify) { el.textContent = clean; return; }
  el.innerHTML = window.DOMPurify.sanitize(window.marked.parse(clean));
}

function applyKaTeX(el) {
  if (!window.renderMathInElement) return;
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

export function renderRichText(el, text, opts = {}) {
  if (!el) return;
  const raw = normalizeText(text || '');
  const chemFormatted = opts.chem !== false ? formatChemFormulas(raw) : raw;
  const hasMath = /\$|\\\(|\\\[/.test(chemFormatted);
  const hasMd = /\*\*|`|__|\[.*\]\(.*\)/.test(chemFormatted);
  if (hasMath || hasMd) {
    renderMarkdown(chemFormatted, el);
    applyKaTeX(el);
  } else {
    el.textContent = chemFormatted;
  }
}

// Khi đang stream: ẩn khối ```quiz``` (kể cả chưa đóng) để không lộ JSON thô
function stripQuizBlocksForStreaming(text) {
  let s = normalizeText(text || '');

  // Khối quiz đã đóng hoặc đang mở
  s = s.replace(/```quiz[\s\S]*?(```|$)/g, '\n\n> ⏳ *Đang khởi tạo Quiz...*\n\n');

  // Nếu đang gõ dở dấu ``` tạo khối thì giữ nguyên phần trước để không nháy code
  const fences = (s.match(/```/g) || []).length;
  if (fences % 2 === 1) s += '\n```';

  return s;
}

export function renderMarkdownLive(text, el, isStreaming = true) {
  let clean = normalizeText(text || '');
  if (isStreaming) {
    clean = stripQuizBlocksForStreaming(clean);
  }
  renderMarkdown(clean, el);
  applyKaTeX(el);
}

export function finalizeRender(el) {
  applyKaTeX(el);
  if (window.hljs) {
    el.querySelectorAll('pre code').forEach(c => {
      if (!c.dataset.hl) {
        try { window.hljs.highlightElement(c); c.dataset.hl = '1'; } catch {}
      }
    });
  }
  if (window.mermaid && !mermaidInit) {
    window.mermaid.initialize({ startOnLoad: false, theme: 'dark', securityLevel: 'strict' });
    mermaidInit = true;
  }
  el.querySelectorAll('code.language-mermaid').forEach(async c => {
    const pre = c.closest('pre');
    if (!pre || pre.dataset.md) return;
    pre.dataset.md = '1';
    const div = document.createElement('div');
    div.className = 'mermaid-container';
    div.textContent = c.textContent;
    pre.replaceWith(div);
    try { if (window.mermaid) await window.mermaid.run({ nodes: [div] }); } catch {}
  });
}

export function enhanceCodeBlocks(el) {
  el.querySelectorAll('pre > code').forEach(c => {
    const pre = c.parentElement;
    if (!pre || pre.closest('.code-wrap')) return;
    if (
      c.classList.contains('language-essay') ||
      c.classList.contains('language-mermaid') ||
      c.classList.contains('language-quiz')
    ) return;

    const lang = (c.className.match(/language-([\w+#-]+)/) || [])[1] || '';
    const raw = c.textContent || '';
    const lines = raw.split('\n').length;
    const isLong = lines > 6;

    const w = document.createElement('div');
    w.className = 'code-wrap' + (isLong ? ' code-collapsed' : '');

    const h = document.createElement('div');
    h.className = 'code-head';
    h.innerHTML = `<span>${lang || 'code'}${isLong ? ` · ${lines} dòng` : ''}</span>`;
    const a = document.createElement('div');
    a.className = 'code-head-actions';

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

    const b = document.createElement('button');
    b.className = 'code-btn';
    b.textContent = 'Copy';
    b.onclick = () => navigator.clipboard.writeText(c.textContent).then(() => {
      b.textContent = '✓';
      setTimeout(() => b.textContent = 'Copy', 1200);
    });
    a.appendChild(b);

    const dl = document.createElement('button');
    dl.className = 'code-btn';
    dl.textContent = '⬇ Tải';
    dl.onclick = () => {
      const extMap = {
        html:'html', htm:'html', javascript:'js', js:'js', python:'py', py:'py',
        cpp:'cpp', 'c++':'cpp', c:'c', java:'java', csharp:'cs', cs:'cs',
        go:'go', rust:'rs', rs:'rs', php:'php', ruby:'rb', rb:'rb',
        css:'css', json:'json', xml:'xml', sql:'sql', bash:'sh', sh:'sh',
        typescript:'ts', ts:'ts', markdown:'md', md:'md'
      };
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

    const r = document.createElement('button');
    r.className = 'code-btn run';
    r.textContent = '▶ Run';
    r.onclick = () => openCodeRunner(c.textContent, lang);
    a.appendChild(r);

    h.appendChild(a);
    pre.parentNode.insertBefore(w, pre);
    w.appendChild(h);
    w.appendChild(pre);
  });
}

export function processEssayBlocks(el) {
  el.querySelectorAll('code.language-essay').forEach(c => {
    const pre = c.closest('pre');
    if (!pre || pre.dataset.es) return;
    pre.dataset.es = '1';
    const txt = normalizeText(c.textContent || '');
    const b = document.createElement('div');
    b.className = 'essay-block';
    b.innerHTML = `<div class="essay-header"><div class="essay-label">📝 Bài văn</div><div class="essay-actions"><button data-a="edit">✏️ Sửa</button><button data-a="copy">📋 Copy</button><button data-a="dl">⬇ Tải</button></div></div><div class="essay-body"></div>`;
    const body = b.querySelector('.essay-body');
    const paras = txt.split(/\n{2,}/).map(p => p.trim()).filter(Boolean);
    if (paras.length) {
      paras.forEach(p => {
        const pe = document.createElement('p');
        pe.textContent = p;
        body.appendChild(pe);
      });
    } else {
      body.textContent = txt;
    }
    b.querySelector('[data-a="edit"]').onclick = () => openEssayEditor(txt, body);
    b.querySelector('[data-a="copy"]').onclick = () => navigator.clipboard.writeText(body.textContent);
    b.querySelector('[data-a="dl"]').onclick = () => {
      const bl = new Blob([body.textContent], { type: 'text/plain;charset=utf-8' });
      const u = URL.createObjectURL(bl);
      const a = document.createElement('a');
      a.href = u; a.download = 'bai-van.txt'; a.click();
      URL.revokeObjectURL(u);
    };
    pre.replaceWith(b);
  });
}

export function renderFinalAssistantContent(text, contentEl, hooks = {}) {
  contentEl.dataset.finalized = '1';
  renderMarkdownLive(text, contentEl, false);
  finalizeRender(contentEl);
  enhanceCodeBlocks(contentEl);
  processEssayBlocks(contentEl);
  if (hooks.processQuizBlocks) hooks.processQuizBlocks(contentEl, hooks.quizOptions || {});
  if (hooks.processQuizPackPreviews) hooks.processQuizPackPreviews(contentEl);
}

export function makeStreamRenderer(contentEl) {
  return timeThrottle((t) => {
    if (contentEl.dataset.finalized === '1') return;
    renderMarkdownLive(t, contentEl, true);
    updateScrollBtn();
  }, 140);
}
