import { PISTON_ENDPOINT } from './config.js';
import { state } from './state.js';
import { esc } from './utils.js';

export const RUN_LANGUAGES = [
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

export function detectLang(code, hint) {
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

export function ensureCodeModalUI() {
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
      const o = document.createElement('option');
      o.value = l.id; o.textContent = l.name;
      sel.appendChild(o);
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
      })();
    <\/script>
  `;
  if (lang === 'html') {
    if (/<html/i.test(safeCode)) {
      return safeCode
        .replace(/<body([^>]*)>/i, `<body$1><div id="__console_wrap" style="position:fixed;bottom:0;left:0;right:0;max-height:35%;overflow:auto;background:rgba(0,0,0,.88);color:#fff;z-index:99999;border-top:1px solid #333;"><div style="padding:4px 10px;background:#111;color:#fbbf24;font-size:11px;font-weight:bold;">Console</div><div id="__console_out"></div></div>${consoleScript}`)
        .replace(/<\/body>/i, `${consoleScript}</body>`);
    }
    return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{margin:0;font-family:system-ui,sans-serif;padding:14px;}</style></head><body>${safeCode}<div id="__console_wrap" style="position:fixed;bottom:0;left:0;right:0;max-height:35%;overflow:auto;background:rgba(0,0,0,.88);color:#fff;"><div style="padding:4px 10px;background:#111;color:#fbbf24;font-size:11px;font-weight:bold;">Console</div><div id="__console_out"></div></div>${consoleScript}</body></html>`;
  }
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    body{margin:0;background:#0d1117;color:#e5e7eb;font-family:'JetBrains Mono',monospace;}
    #__console_out{padding:12px;font-size:13px;line-height:1.5;white-space:pre-wrap;word-break:break-word;}
  </style></head><body>
    <div style="padding:6px 12px;background:#111827;color:#fbbf24;font-size:11px;font-weight:700;border-bottom:1px solid #30363d;">JavaScript Console</div>
    <div id="__console_out"></div>
    ${consoleScript}
    <script>
      try { ${safeCode} } catch (err) { console.error(err && err.stack ? err.stack : err); }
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

export async function runCode(code, langHint) {
  ensureCodeModalUI();
  const modal = document.getElementById('code-modal');
  const frame = document.getElementById('code-runner-frame');
  const sel = document.getElementById('code-lang-select');
  const status = document.getElementById('code-run-status');
  if (!modal || !frame) return;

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
      body: JSON.stringify({ language: info.piston, version: info.version || '*', files: [{ content: code }] })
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

export function openCodeRunner(code, lang) {
  runCode(code, lang);
}
