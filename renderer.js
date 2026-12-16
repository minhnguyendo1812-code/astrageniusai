import { rafThrottle } from './utils.js';

let mermaidReady = false;
function ensureMermaid() {
  if (mermaidReady) return;
  if (window.mermaid) {
    window.mermaid.initialize({ startOnLoad: false, theme: 'dark', securityLevel: 'strict' });
    mermaidReady = true;
  }
}

// Render markdown — SAFE (DOMPurify), no math/mermaid yet
export function renderMarkdown(text, container) {
  if (!window.marked || !window.DOMPurify) {
    container.textContent = text;
    return;
  }
  const html = window.DOMPurify.sanitize(window.marked.parse(text || ''));
  container.innerHTML = html;
}

// Heavy pass — call AFTER stream completes
export function finalizeRender(container) {
  // KaTeX
  if (window.renderMathInElement) {
    try {
      window.renderMathInElement(container, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '$', right: '$', display: false },
          { left: '\\(', right: '\\)', display: false },
          { left: '\\[', right: '\\]', display: true }
        ],
        throwOnError: false
      });
    } catch (e) { console.warn('KaTeX:', e); }
  }
  // Highlight code blocks
  if (window.hljs) {
    container.querySelectorAll('pre code').forEach(el => {
      if (!el.dataset.highlighted) {
        try { window.hljs.highlightElement(el); el.dataset.highlighted = '1'; }
        catch {}
      }
    });
  }
  // Mermaid
  ensureMermaid();
  container.querySelectorAll('code.language-mermaid').forEach(async (codeEl) => {
    const pre = codeEl.closest('pre');
    if (!pre || pre.dataset.mermaidDone) return;
    pre.dataset.mermaidDone = '1';
    const container2 = document.createElement('div');
    container2.className = 'mermaid-container';
    container2.textContent = codeEl.textContent;
    pre.replaceWith(container2);
    try {
      if (window.mermaid) await window.mermaid.run({ nodes: [container2] });
    } catch (e) { console.warn('Mermaid:', e); }
  });
}

// Add copy/run buttons to code blocks
export function enhanceCodeBlocks(container) {
  container.querySelectorAll('pre > code').forEach(codeEl => {
    const pre = codeEl.parentElement;
    if (pre.parentElement?.classList.contains('code-wrap')) return;
    const lang = (codeEl.className.match(/language-(\w+)/) || [])[1] || '';
    const wrap = document.createElement('div');
    wrap.className = 'code-wrap';
    const head = document.createElement('div');
    head.className = 'code-head';
    head.innerHTML = `<span>${lang || 'code'}</span>`;
    const actions = document.createElement('div');
    actions.className = 'code-head-actions';
    const copyBtn = document.createElement('button');
    copyBtn.className = 'code-btn';
    copyBtn.textContent = 'Copy';
    copyBtn.onclick = () => {
      navigator.clipboard.writeText(codeEl.textContent).then(() => {
        copyBtn.textContent = '✓ Copied';
        setTimeout(() => copyBtn.textContent = 'Copy', 1500);
      });
    };
    actions.appendChild(copyBtn);
    // Run button for HTML/JS
    if (lang === 'html' || lang === 'js' || lang === 'javascript') {
      const runBtn = document.createElement('button');
      runBtn.className = 'code-btn run';
      runBtn.textContent = '▶ Run';
      runBtn.onclick = () => window.dispatchEvent(new CustomEvent('run-code', {
        detail: { code: codeEl.textContent, lang }
      }));
      actions.appendChild(runBtn);
    }
    head.appendChild(actions);
    pre.parentNode.insertBefore(wrap, pre);
    wrap.appendChild(head);
    wrap.appendChild(pre);
  });
}

// Handle ```essay blocks → rich card
export function processEssayBlocks(container) {
  // Look for <pre><code class="language-essay">
  container.querySelectorAll('code.language-essay').forEach(codeEl => {
    const pre = codeEl.closest('pre');
    if (!pre || pre.dataset.essayDone) return;
    pre.dataset.essayDone = '1';
    const text = codeEl.textContent;
    const block = document.createElement('div');
    block.className = 'essay-block';
    block.innerHTML = `
      <div class="essay-header">
        <div class="essay-label">📝 Bài văn</div>
        <div class="essay-actions">
          <button data-act="edit">✏️ Chỉnh sửa</button>
          <button data-act="copy">📋 Copy</button>
          <button data-act="download">⬇ Tải về</button>
        </div>
      </div>
      <div class="essay-body">${text}</div>
    `;
    const bodyEl = block.querySelector('.essay-body');
    block.querySelector('[data-act="edit"]').onclick = () => {
      window.dispatchEvent(new CustomEvent('edit-essay', { detail: { text, bodyEl } }));
    };
    block.querySelector('[data-act="copy"]').onclick = () => {
      navigator.clipboard.writeText(bodyEl.textContent);
    };
    block.querySelector('[data-act="download"]').onclick = () => {
      const blob = new Blob([bodyEl.textContent], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = 'bai-van.txt'; a.click();
      URL.revokeObjectURL(url);
    };
    pre.replaceWith(block);
  });
}

export const throttledRender = rafThrottle((text, container) => {
  renderMarkdown(text, container);
});