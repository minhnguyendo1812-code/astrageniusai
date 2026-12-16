let currentBodyEl = null;

const $ = id => document.getElementById(id);

export function openEssayEditor(text, bodyEl) {
  currentBodyEl = bodyEl;
  const modal = $('essay-editor-modal');
  const textarea = $('essay-editor-textarea');
  textarea.textContent = text;
  $('essay-word-count').textContent = countWords(text) + ' từ';
  $('essay-save-status').textContent = 'Sẵn sàng';
  modal.classList.add('active');
  setTimeout(() => textarea.focus(), 100);
}

export function closeEssayEditor() {
  $('essay-editor-modal').classList.remove('active');
  currentBodyEl = null;
}

function countWords(text) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export function initEssay() {
  const textarea = $('essay-editor-textarea');
  const saveStatus = $('essay-save-status');

  // Toolbar commands
  document.querySelectorAll('[data-essay-cmd]').forEach(btn => {
    btn.onclick = () => {
      document.execCommand(btn.dataset.essayCmd, false, null);
      textarea.focus();
    };
  });
  document.querySelectorAll('[data-essay-block]').forEach(btn => {
    btn.onclick = () => {
      document.execCommand('formatBlock', false, btn.dataset.essayBlock);
      textarea.focus();
    };
  });
  document.querySelectorAll('[data-essay-align]').forEach(btn => {
    btn.onclick = () => {
      document.execCommand(btn.dataset.essayAlign, false, null);
      textarea.focus();
    };
  });

  // Auto-save status on input
  textarea.addEventListener('input', () => {
    $('essay-word-count').textContent = countWords(textarea.textContent) + ' từ';
    saveStatus.textContent = 'Chưa lưu...';
    saveStatus.classList.remove('saved');
  });

  $('essay-save').onclick = () => {
    if (currentBodyEl) {
      currentBodyEl.textContent = textarea.textContent;
    }
    saveStatus.textContent = '✓ Đã lưu';
    saveStatus.classList.add('saved');
    setTimeout(closeEssayEditor, 500);
  };

  $('essay-copy').onclick = () => {
    navigator.clipboard.writeText(textarea.textContent);
    $('essay-copy').textContent = '✓ Đã copy';
    setTimeout(() => $('essay-copy').textContent = '📋 Copy', 1500);
  };

  $('essay-download').onclick = () => {
    const blob = new Blob([textarea.textContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'bai-van.txt'; a.click();
    URL.revokeObjectURL(url);
  };

  $('essay-editor-close').onclick = closeEssayEditor;

  window.addEventListener('edit-essay', (e) => {
    openEssayEditor(e.detail.text, e.detail.bodyEl);
  });
}