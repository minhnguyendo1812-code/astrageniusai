import { normalizeText } from './utils.js';

let essayBodyEl = null;
const $ = id => document.getElementById(id);

export function openEssayEditor(text, body) {
  essayBodyEl = body;
  $('essay-editor-textarea').textContent = normalizeText(text);
  $('essay-word-count').textContent = normalizeText(text).trim().split(/\s+/).filter(Boolean).length + ' từ';
  $('essay-save-status').textContent = 'Sẵn sàng';
  $('essay-editor-modal').classList.add('active');
}

export function initEssay() {
  document.querySelectorAll('[data-essay-cmd]').forEach(b => b.onclick = () => {
    document.execCommand(b.dataset.essayCmd, false, null);
    $('essay-editor-textarea').focus();
  });
  document.querySelectorAll('[data-essay-block]').forEach(b => b.onclick = () => {
    document.execCommand('formatBlock', false, b.dataset.essayBlock);
    $('essay-editor-textarea').focus();
  });
  document.querySelectorAll('[data-essay-align]').forEach(b => b.onclick = () => {
    document.execCommand(b.dataset.essayAlign, false, null);
    $('essay-editor-textarea').focus();
  });

  $('essay-save').onclick = () => {
    if (essayBodyEl) essayBodyEl.textContent = normalizeText($('essay-editor-textarea').textContent);
    $('essay-editor-modal').classList.remove('active');
  };
  $('essay-editor-close').onclick = () => $('essay-editor-modal').classList.remove('active');
  $('essay-copy').onclick = () => navigator.clipboard.writeText($('essay-editor-textarea').textContent);
  $('essay-download').onclick = () => {
    const bl = new Blob([$('essay-editor-textarea').textContent], { type: 'text/plain;charset=utf-8' });
    const u = URL.createObjectURL(bl);
    const a = document.createElement('a');
    a.href = u; a.download = 'bai-van.txt'; a.click();
    URL.revokeObjectURL(u);
  };
}
