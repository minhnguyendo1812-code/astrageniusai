import { normalizeText, formatChemFormulas, timeThrottle, updateScrollBtn } from './utils.js';
import {
  createCodeLauncher,
  createEssayLauncher,
  processDocxBlocks,
  processPptxBlocks
} from './docs.js';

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

function stripSpecialBlocksForStreaming(text) {
  let s = normalizeText(text || '');

  s = s.replace(/```([\w+#-]*)\n?[\s\S]*?(```|$)/g, (m, lang) => {
    const l = String(lang || '').toLowerCase();
    let label = 'Đang viết code...';
    if (l === 'quiz') label = 'Đang khởi tạo Quiz...';
    else if (['docx', 'word', 'doc', 'document'].includes(l)) label = 'Đang soạn tài liệu Word...';
    else if (['pptx', 'ppt', 'powerpoint', 'slide', 'slides', 'presentation'].includes(l)) label = 'Đang tạo bài trình chiếu...';
    else if (l === 'essay') label = 'Đang viết bài văn...';
    return `\n\n> ⏳ *${label}*\n\n`;
  });

  const fences = (s.match(/```/g) || []).length;
  if (fences % 2 === 1) s += '\n```';

  return s;
}

export function renderMarkdownLive(text, el, isStreaming = true) {
  let clean = normalizeText(text || '');
  if (isStreaming) clean = stripSpecialBlocksForStreaming(clean);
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
    if (!pre || pre.closest('.doc-launcher') || pre.closest('.doc-viewer-body')) return;
    if (pre.dataset.converted === '1') return;

    const skipLangs = [
      'essay', 'mermaid', 'quiz',
      'docx', 'word', 'doc', 'document',
      'pptx', 'ppt', 'powerpoint', 'slide', 'slides', 'presentation'
    ];
    const langClass = c.className.match(/language-([\w+#-]+)/);
    const lang = (langClass && langClass[1]) || '';

    if (skipLangs.includes(lang)) return;

    const rawCode = c.textContent || '';
    const lines = rawCode.split('\n').length;

    const launcher = createCodeLauncher(rawCode, lang || 'plaintext', lines);
    launcher.dataset.converted = '1';
    pre.replaceWith(launcher);
  });
}

export function processEssayBlocks(el) {
  el.querySelectorAll('code.language-essay').forEach(c => {
    const pre = c.closest('pre');
    if (!pre || pre.dataset.es) return;
    pre.dataset.es = '1';
    const txt = c.textContent || '';
    pre.replaceWith(createEssayLauncher(txt));
  });
}

export function renderFinalAssistantContent(text, contentEl, hooks = {}) {
  contentEl.dataset.finalized = '1';
  renderMarkdownLive(text, contentEl, false);
  finalizeRender(contentEl);
  enhanceCodeBlocks(contentEl);
  processEssayBlocks(contentEl);
  processDocxBlocks(contentEl);
  processPptxBlocks(contentEl);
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
