const $ = id => document.getElementById(id);

export function openCodeRunner(code, lang) {
  const modal = $('code-modal');
  const iframe = $('code-runner-frame');
  let html;
  if (lang === 'html') {
    html = code;
  } else if (lang === 'js' || lang === 'javascript') {
    html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{font-family:monospace;padding:12px;background:#fff;color:#000}pre{background:#f5f5f5;padding:8px;border-radius:4px;overflow:auto}</style></head><body><div id="out"></div><script>
      const out = document.getElementById('out');
      const log = (...a) => { const p = document.createElement('pre'); p.textContent = a.map(x => typeof x === 'object' ? JSON.stringify(x, null, 2) : String(x)).join(' '); out.appendChild(p); };
      console._log = console.log;
      console.log = log;
      window.onerror = (msg, src, line) => log('Error:', msg, 'line', line);
      try {
        ${code}
      } catch (e) {
        log('Error:', e.message);
      }
    <\/script></body></html>`;
  } else {
    html = `<pre style="padding:16px;font-family:monospace">Không hỗ trợ chạy ${lang}. Chỉ hỗ trợ HTML và JS.</pre>`;
  }
  iframe.srcdoc = html;
  modal.classList.add('active');
}

export function closeCodeRunner() {
  const modal = $('code-modal');
  modal.classList.remove('active');
  $('code-runner-frame').srcdoc = '';
}

export function initCodeRunner() {
  $('code-modal-close').onclick = closeCodeRunner;
  window.addEventListener('run-code', (e) => {
    openCodeRunner(e.detail.code, e.detail.lang);
  });
}