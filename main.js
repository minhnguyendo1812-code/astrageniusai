import { AI_MODES, THEMES } from './config.js';
import { ICONS } from './icons.js';
import { state, emit, subscribe } from './state.js';
import { settings } from './storage.js';
import {
  normalizeText,
  processImageFile,
  clearImagePreview,
  scrollBottom,
  isNearBottom,
  stopSpeaking,
  showToast
} from './utils.js';
import { initChat, updateSendBtn, renderActiveChat } from './chat.js';
import {
  initSidebar,
  loadAllData,
  renderSidebar,
  toggleSidebar,
  closeSidebar
} from './sidebar.js';
import { initCamera, openCamera } from './camera.js';
import { initEssay } from './essay.js';
import { initTools } from './tools.js';
import { openQuizModal } from './quiz.js';
import { initTour } from './tour.js';

function applyTheme(key) {
  const t = THEMES[key] || THEMES.DARK;
  Object.entries(t.vars).forEach(([k, v]) => document.documentElement.style.setProperty(k, v));
  document.documentElement.dataset.theme = key;
  state.theme = key;
  settings.set('theme', key);
  initThemeMenu();
}

function initThemeMenu() {
  const m = document.getElementById('theme-menu');
  if (!m) return;
  m.innerHTML = '';
  Object.entries(THEMES).forEach(([k, t]) => {
    const d = document.createElement('div');
    d.className = 'theme-item' + (state.theme === k ? ' active' : '');
    d.innerHTML = `<span>${t.name}</span> ${state.theme === k ? '✓' : ''}`;
    d.onclick = () => applyTheme(k);
    m.appendChild(d);
  });
}

function renderModeBar() {
  const bar = document.getElementById('mode-bar');
  if (!bar) return;
  bar.innerHTML = '';
  Object.entries(AI_MODES).forEach(([k, m]) => {
    const b = document.createElement('button');
    b.className = 'mode-chip' + (state.mode === k ? ' active' : '');
    b.innerHTML = `${ICONS[m.icon] || ''} ${m.name}`;
    b.onclick = () => {
      state.mode = k;
      settings.set('mode', k);
      renderModeBar();
      emit('mode-changed');
    };
    bar.appendChild(b);
  });
}

function injectAvatars() {
  const tpl = document.getElementById('avatar-full-tpl');
  if (!tpl) return;
  document.querySelectorAll('.nebul-core').forEach(el => {
    if (!el.querySelector('svg')) el.innerHTML = tpl.innerHTML;
  });
}

function initInputArea() {
  const inp = document.getElementById('chat-input');

  const doSend = async () => {
    const t = normalizeText(inp.value.trim());
    const img = state.selectedImageBase64;
    if ((!t && !img) || state.streaming) return;
    inp.value = '';
    inp.style.height = 'auto';
    clearImagePreview();
    const chatMod = await import('./chat.js');
    await chatMod.sendMessage(t, img);
  };

  document.getElementById('btn-send').onclick = doSend;
  inp.onkeydown = e => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      doSend();
    }
  };
  inp.oninput = () => {
    inp.style.height = 'auto';
    inp.style.height = Math.min(inp.scrollHeight, 176) + 'px';
  };
  document.getElementById('btn-stop').onclick = () => state.abortController?.abort();

  // Nút Quiz cạnh micro
  const micBtn = document.getElementById('mic-btn');
  if (micBtn && !document.getElementById('quiz-btn')) {
    const qb = document.createElement('button');
    qb.id = 'quiz-btn';
    qb.className = 'input-icon-btn';
    qb.title = 'Tạo / Mở Quiz';
    qb.innerHTML = ICONS.quiz;
    qb.onclick = () => openQuizModal();
    micBtn.insertAdjacentElement('afterend', qb);
  }

  // Đính kèm ảnh
  const am = document.getElementById('attach-menu');
  document.getElementById('attach-btn').onclick = e => {
    e.stopPropagation();
    am?.classList.toggle('hidden');
  };
  document.addEventListener('click', () => am?.classList.add('hidden'));
  if (am) am.onclick = e => e.stopPropagation();

  document.getElementById('attach-library').onclick = () => {
    am?.classList.add('hidden');
    document.getElementById('image-input').click();
  };
  document.getElementById('attach-camera').onclick = () => {
    am?.classList.add('hidden');
    openCamera();
  };
  document.getElementById('image-input').onchange = async e => {
    const f = e.target.files?.[0];
    await processImageFile(f, 'Ảnh từ thư viện');
    e.target.value = '';
  };
  document.getElementById('img-remove-btn').onclick = clearImagePreview;

  const inputArea = document.getElementById('input-area') || document.getElementById('input-box');
  if (inputArea) {
    ['dragenter', 'dragover'].forEach(ev => inputArea.addEventListener(ev, e => {
      e.preventDefault(); e.stopPropagation();
      inputArea.style.outline = '2px dashed var(--accent)';
    }));
    ['dragleave', 'drop'].forEach(ev => inputArea.addEventListener(ev, e => {
      e.preventDefault(); e.stopPropagation();
      inputArea.style.outline = '';
    }));
    inputArea.addEventListener('drop', async e => {
      const f = e.dataTransfer?.files?.[0];
      if (f) await processImageFile(f, 'Ảnh kéo thả');
    });
  }

  document.addEventListener('paste', async e => {
    const items = e.clipboardData?.items || [];
    for (const it of items) {
      if (it.type && it.type.startsWith('image/')) {
        const f = it.getAsFile();
        if (f) await processImageFile(f, 'Ảnh từ clipboard');
        break;
      }
    }
  });
}

function initTopButtons() {
  document.getElementById('btn-toggle-sidebar').onclick = toggleSidebar;
  if (document.getElementById('btn-close-sidebar')) {
    document.getElementById('btn-close-sidebar').onclick = closeSidebar;
  }
  document.getElementById('sidebar-overlay').onclick = closeSidebar;

  document.getElementById('btn-guide').onclick = () =>
    document.getElementById('guide-modal').classList.add('active');
  document.getElementById('guide-close-btn').onclick = () =>
    document.getElementById('guide-modal').classList.remove('active');
  document.getElementById('guide-modal').onclick = e => {
    if (e.target.id === 'guide-modal') e.target.classList.remove('active');
  };
  document.getElementById('btn-settings').onclick = () =>
    alert('Đổi theme ở góc trên bên phải. API Key được cấu hình trong file config.js.');

  // Giọng điệu
  const tb = document.getElementById('tone-btn');
  const updTone = () => {
    document.getElementById('tone-icon').textContent = state.tone === 'humor' ? '😎' : '🧐';
    document.getElementById('tone-label').textContent = state.tone === 'humor' ? 'Hài hước' : 'Nghiêm túc';
    tb.classList.toggle('serious', state.tone === 'serious');
  };
  tb.onclick = () => {
    state.tone = state.tone === 'humor' ? 'serious' : 'humor';
    settings.set('tone', state.tone);
    updTone();
  };
  updTone();

  // Nút loa = bật/tắt tự động đọc câu trả lời AI
  const sb = document.getElementById('btn-sound');
  const updSound = () => {
    document.getElementById('sound-on-icon').classList.toggle('hidden', !state.autoRead);
    document.getElementById('sound-off-icon').classList.toggle('hidden', state.autoRead);
    sb.title = state.autoRead ? 'Tự động đọc câu trả lời AI: Bật' : 'Tự động đọc câu trả lời AI: Tắt';
  };
  sb.onclick = () => {
    state.autoRead = !state.autoRead;
    settings.set('autoRead', state.autoRead);
    if (!state.autoRead) stopSpeaking();
    updSound();
    showToast(state.autoRead ? '🔊 Tự động đọc: Bật' : '🔇 Tự động đọc: Tắt');
  };
  updSound();

  // Nút Dừng đọc
  const stopSpeechBtn = document.getElementById('stop-speech-btn');
  if (stopSpeechBtn) stopSpeechBtn.onclick = () => stopSpeaking();

  document.getElementById('regen-btn').onclick = () => emit('request-regenerate-last');
  document.getElementById('code-modal-close').onclick = () => {
    document.getElementById('code-modal').classList.remove('active');
    document.getElementById('code-runner-frame').srcdoc = '';
  };
}

function initVoiceInput() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const micBtn = document.getElementById('mic-btn');
  const inp = document.getElementById('chat-input');

  if (SR && micBtn) {
    const rec = new SR();
    rec.lang = 'vi-VN';
    rec.onresult = e => {
      const txt = Array.from(e.results).map(r => r[0].transcript).join('');
      inp.value = normalizeText((inp.value + ' ' + txt).trim());
      inp.dispatchEvent(new Event('input'));
    };
    rec.onend = () => {
      state.isRecording = false;
      micBtn.classList.remove('recording');
    };
    micBtn.onclick = () => {
      if (state.isRecording) rec.stop();
      else {
        rec.start();
        state.isRecording = true;
        micBtn.classList.add('recording');
      }
    };
  } else if (micBtn) {
    micBtn.style.display = 'none';
  }
}

function initScrollBtn() {
  if (!document.getElementById('scroll-bottom-btn')) {
    const btn = document.createElement('button');
    btn.id = 'scroll-bottom-btn';
    btn.title = 'Xuống cuối';
    btn.innerHTML =
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>';
    const content = document.getElementById('content');
    if (content) {
      content.style.position = 'relative';
      content.appendChild(btn);
    }
  }
  const scrollBtn = document.getElementById('scroll-bottom-btn');
  const chatSc = document.getElementById('chat-scroll');

  if (scrollBtn) {
    scrollBtn.onclick = () => {
      scrollBottom(chatSc, true);
      state.isNearBottom = true;
      scrollBtn.classList.remove('show');
    };
  }
  if (chatSc) {
    chatSc.addEventListener('scroll', () => {
      const near = isNearBottom(chatSc);
      state.isNearBottom = near;
      scrollBtn?.classList.toggle('show', !near);
    }, { passive: true });
  }
}

async function boot() {
  injectAvatars();

  state.mode = settings.get('mode', 'CHAT');
  state.tone = settings.get('tone', 'humor');
  state.autoRead = settings.get('autoRead', false);

  applyTheme(settings.get('theme', 'DARK'));
  renderModeBar();
  initTopButtons();
  initInputArea();
  initVoiceInput();
  initScrollBtn();
  initChat();
  initSidebar();
  initCamera();
  initEssay();
  initTools();

  await loadAllData().catch(console.error);
  renderSidebar();
  renderActiveChat();
  updateSendBtn();

  initTour();

  subscribe('request-open-chat', () => {
    renderSidebar();
  });
}

boot().catch(console.error);
