import { AI_MODES, THEMES } from './config.js';
import { ICONS } from './icons.js';
import { state, emit, subscribe } from './state.js';
import { settings, migrateFromLocalStorage } from './storage.js';
import { initThemes } from './themes.js';
import { initChat, sendMessage, stopStreaming, regenerateLast, createChat, openChat, renderActiveChat, updateSendButton } from './chat.js';
import { initSidebar, toggleSidebar, createFolder, exportData, importData, loadAllData, closeSidebar } from './sidebar.js';
import { initCamera, openCamera } from './camera.js';
import { initEssay } from './essay.js';
import { initCodeRunner } from './code-runner.js';
import { initVoice } from './voice.js';
import { initTools } from './tools.js';
import { normalizeText, debounce, processImageFile, clearImagePreview, scrollBottom, isNearBottom, updateScrollBtn } from './utils.js';

// Inject avatars into nebul-core elements
function injectAvatars() {
  const tpl = document.getElementById('avatar-full-tpl');
  if (!tpl) return;
  document.querySelectorAll('.nebul-core').forEach(el => {
    if (el.querySelector('svg')) return;
    el.innerHTML = tpl.innerHTML;
    const svg = el.querySelector('svg');
    if (svg) {
      svg.style.width = '100%';
      svg.style.height = '100%';
    }
  });
}

// Render mode bar
function renderModeBar() {
  const bar = document.getElementById('mode-bar');
  if (!bar) return;
  bar.innerHTML = '';
  Object.entries(AI_MODES).forEach(([key, mode]) => {
    const chip = document.createElement('button');
    chip.className = 'mode-chip' + (state.mode === key ? ' active' : '');
    chip.innerHTML = `${ICONS[mode.icon] || ''} ${mode.name}`;
    chip.onclick = () => {
      state.mode = key;
      settings.set('mode', key);
      renderModeBar();
      emit('mode-changed');
    };
    bar.appendChild(chip);
  });
}

// Tone button
function initToneBtn() {
  const btn = document.getElementById('tone-btn');
  const icon = document.getElementById('tone-icon');
  const label = document.getElementById('tone-label');
  const update = () => {
    if (state.tone === 'humor') {
      icon.textContent = '😎';
      label.textContent = 'Hài hước';
      btn.classList.remove('serious');
    } else {
      icon.textContent = '🧐';
      label.textContent = 'Nghiêm túc';
      btn.classList.add('serious');
    }
  };
  btn.onclick = () => {
    state.tone = state.tone === 'humor' ? 'serious' : 'humor';
    settings.set('tone', state.tone);
    update();
  };
  update();
}

// Sound button
function initSoundBtn() {
  const btn = document.getElementById('btn-sound');
  const on = document.getElementById('sound-on-icon');
  const off = document.getElementById('sound-off-icon');
  const update = () => {
    on.classList.toggle('hidden', !state.muted);
    off.classList.toggle('hidden', state.muted);
  };
  btn.onclick = () => {
    state.muted = !state.muted;
    settings.set('muted', state.muted);
    update();
  };
  update();
}

// Image input handling
function initImageInput() {
  const input = document.getElementById('image-input');
  const attachBtn = document.getElementById('attach-btn');
  const attachMenu = document.getElementById('attach-menu');
  const attachLib = document.getElementById('attach-library');
  const attachCam = document.getElementById('attach-camera');
  const removeBtn = document.getElementById('img-remove-btn');
  const previewBar = document.getElementById('image-preview-bar');
  const previewImg = document.getElementById('image-preview');
  const sourceLabel = document.getElementById('image-source-label');

  const showPreview = (dataUrl, source) => {
    state.selectedImageBase64 = dataUrl;
    previewImg.src = dataUrl;
    sourceLabel.textContent = source || 'Đã chọn ảnh';
    previewBar.classList.add('visible');
  };

  const clearImage = () => {
    state.selectedImageBase64 = null;
    previewBar.classList.remove('visible');
    previewImg.src = '';
    if (input) input.value = '';
  };

  attachBtn.onclick = (e) => {
    e.stopPropagation();
    attachMenu.classList.toggle('hidden');
  };
  document.addEventListener('click', () => attachMenu.classList.add('hidden'));
  attachMenu.addEventListener('click', e => e.stopPropagation());

  attachLib.onclick = () => { input.click(); attachMenu.classList.add('hidden'); };
  attachCam.onclick = async () => { attachMenu.classList.add('hidden'); await openCamera(); };

  input.onchange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!await isValidImage(file)) {
      alert('File không phải ảnh hợp lệ');
      return;
    }
    try {
      const compressed = await compressImage(file, 1024, 0.85);
      showPreview(compressed, 'Ảnh từ thư viện');
    } catch (err) {
      alert('Không xử lý được ảnh: ' + err.message);
    }
  };

  removeBtn.onclick = clearImage;

  // Paste image
  document.addEventListener('paste', async (e) => {
    const items = e.clipboardData?.items || [];
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (!file) continue;
        if (!await isValidImage(file)) continue;
        try {
          const compressed = await compressImage(file, 1024, 0.85);
          showPreview(compressed, 'Ảnh từ clipboard');
        } catch {}
        break;
      }
    }
  });

  // Camera event
  window.addEventListener('image-selected', async (e) => {
    showPreview(e.detail.dataUrl, e.detail.source === 'camera' ? 'Ảnh từ camera' : 'Ảnh đã chọn');
  });
}

// Input send
function initInput() {
  const input = document.getElementById('chat-input');
  const sendBtn = document.getElementById('btn-send');
  const stopBtn = document.getElementById('btn-stop');
  const regenBtn = document.getElementById('regen-btn');

  const autoResize = () => {
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 176) + 'px';
  };
  input.addEventListener('input', autoResize);
  autoResize();

  const doSend = async () => {
    const text = input.value.trim();
    const image = state.selectedImageBase64;
    if (!text && !image) return;
    if (state.streaming) return;
    input.value = '';
    autoResize();
    // Clear image
    state.selectedImageBase64 = null;
    document.getElementById('image-preview-bar').classList.remove('visible');
    document.getElementById('image-input').value = '';

    await sendMessage(text, image);
  };

  sendBtn.onclick = doSend;
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      doSend();
    }
  });

  stopBtn.onclick = stopStreaming;
  regenBtn.onclick = regenerateLast;

  // Show regen button when there's chat history
  subscribe('chats-changed', () => {
    const chat = state.chats.find(c => c.id === state.activeChatId);
    regenBtn.classList.toggle('hidden', !chat || chat.messages.length < 2);
  });
}

// Other buttons
function initButtons() {
  document.getElementById('btn-toggle-sidebar').onclick = toggleSidebar;
  document.getElementById('btn-close-sidebar').onclick = closeSidebar;
  document.getElementById('sidebar-overlay').onclick = closeSidebar;
  document.getElementById('btn-new-chat').onclick = () => { createChat(); if (window.innerWidth <= 768) closeSidebar(); };
  document.getElementById('btn-new-chat-2').onclick = () => { createChat(); if (window.innerWidth <= 768) closeSidebar(); };
  document.getElementById('btn-new-folder').onclick = createFolder;
  document.getElementById('btn-export').onclick = exportData;
  document.getElementById('import-file').onchange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await importData(file);
      alert('Đã import dữ liệu thành công!');
    } catch (err) {
      alert('Lỗi import: ' + err.message);
    }
    e.target.value = '';
  };

  // Guide modal
  document.getElementById('btn-guide').onclick = () => {
    document.getElementById('guide-modal').classList.add('active');
  };
  document.getElementById('guide-close-btn').onclick = () => {
    document.getElementById('guide-modal').classList.remove('active');
  };
  document.getElementById('guide-modal').addEventListener('click', (e) => {
    if (e.target.id === 'guide-modal') e.target.classList.remove('active');
  });

  // Memory modal (reuse tools panel with memory tab)
  document.getElementById('btn-memory').onclick = () => {
    import('./tools.js').then(m => {
      document.getElementById('tool-panel').classList.remove('hidden');
      document.getElementById('tool-overlay').classList.add('show');
      state.activeTool = 'memory';
      m.toggleTools?.();
      // Simple: open tools and click memory tab
    });
  };
  document.getElementById('btn-settings').onclick = () => {
    alert('Settings: hiện chưa có gì. Bạn có thể đổi theme, giọng điệu, âm thanh ở topbar.');
  };
}

// Startup
async function boot() {
  // Load settings
  state.mode = settings.get('mode', 'CHAT');
  state.tone = settings.get('tone', 'humor');
  state.muted = settings.get('muted', true);

  // Migrate legacy
  await migrateFromLocalStorage().catch(console.warn);

  // Load data from IndexedDB
  await loadAllData().catch(console.error);

  // UI init
  injectAvatars();
  initThemes();
  renderModeBar();
  initToneBtn();
  initSoundBtn();
  initImageInput();
  initInput();
  initButtons();
  initChat();
  initSidebar();
  initCamera();
  initEssay();
  initCodeRunner();
  initVoice();
  initTools();

  // Render initial state
  if (state.chats.length > 0 && state.activeChatId) {
    renderActiveChat();
  } else {
    document.getElementById('welcome').classList.remove('hidden');
  }
  updateSendButton();

  // Subscribe
  subscribe('active-chat-changed', renderActiveChat);

  // Sidebar responsive: on resize, ensure sidebar state
  window.addEventListener('resize', () => {
    if (window.innerWidth > 768 && !state.sidebarOpen) {
      document.getElementById('sidebar').classList.remove('collapsed');
    }
  });

  console.log('%c✨ Astra Genius ready', 'color:#fbbf24;font-weight:bold;font-size:14px');
}

boot().catch(console.error);
