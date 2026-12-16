import { AI_MODES, MATH_INSTRUCTION, ESSAY_INSTRUCTION, PERSONALITY_HUMOR, PERSONALITY_SERIOUS } from './config.js';
import { state, subscribe, emit, getActiveChat } from './state.js';
import { db } from './storage.js';
import { streamChat } from './ai.js';
import { renderMarkdown, finalizeRender, enhanceCodeBlocks, processEssayBlocks, throttledRender } from './renderer.js';
import { buildMemoryContext, addNode } from './memory.js';
import { uid, scrollToBottom, compressImage } from './utils.js';
import { ICONS } from './icons.js';

const chatScroll = () => document.getElementById('chat-scroll');
const chatInner = () => document.getElementById('chat-inner');
const welcome = () => document.getElementById('welcome');

export function updateSendButton() {
  const sendBtn = document.getElementById('btn-send');
  const stopBtn = document.getElementById('btn-stop');
  if (!sendBtn || !stopBtn) return;
  if (state.streaming) {
    sendBtn.classList.add('hidden');
    stopBtn.classList.remove('hidden');
  } else {
    sendBtn.classList.remove('hidden');
    stopBtn.classList.add('hidden');
  }
}

function avatarMiniHTML() {
  const tpl = document.getElementById('avatar-mini-tpl');
  return tpl ? tpl.innerHTML : '';
}

export function createChat() {
  const chat = {
    id: uid(),
    title: 'Cuộc trò chuyện mới',
    folderId: null,
    messages: [],
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
  state.chats.unshift(chat);
  state.activeChatId = chat.id;
  db.put('chats', chat).catch(console.error);
  emit('chats-changed');
  renderActiveChat();
  return chat;
}

export function openChat(id) {
  state.activeChatId = id;
  emit('chats-changed');
  renderActiveChat();
}

export function renderActiveChat() {
  const chat = getActiveChat();
  const scroll = chatScroll();
  const inner = chatInner();
  const w = welcome();
  if (!chat) {
    inner.innerHTML = '';
    scroll.classList.remove('visible');
    w.classList.remove('hidden', 'hidden-welcome');
    return;
  }
  w.classList.add('hidden-welcome');
  setTimeout(() => w.classList.add('hidden'), 550);
  scroll.classList.add('visible');
  inner.innerHTML = '';
  if (chat.messages.length === 0) {
    renderWelcomeSuggestions();
    return;
  }
  chat.messages.forEach(m => appendMessageDOM(m, false));
  scrollToBottom(scroll);
}

function renderWelcomeSuggestions() {
  const mode = AI_MODES[state.mode] || AI_MODES.CHAT;
  const el = document.getElementById('welcome-suggestions');
  if (!el) return;
  el.innerHTML = '';
  mode.suggestions.forEach(s => {
    const btn = document.createElement('button');
    btn.className = 'suggestion-btn glass';
    btn.innerHTML = `<span class="suggestion-arrow">→</span>${s}`;
    btn.onclick = () => {
      document.getElementById('chat-input').value = s;
      document.getElementById('chat-input').focus();
    };
    el.appendChild(btn);
  });
}

export function appendMessageDOM(msg, animate = true) {
  const inner = chatInner();
  const wrap = document.createElement('div');
  wrap.dataset.msgId = msg.id;
  if (msg.role === 'user') {
    wrap.className = 'msg-user' + (animate ? ' msg-animate-user' : '');
    wrap.innerHTML = `
      <div class="msg-user-actions">
        <button class="msg-action-btn" data-act="copy">${ICONS.copy}</button>
        <button class="msg-action-btn danger" data-act="delete">${ICONS.trash}</button>
      </div>
      <div class="msg-user-bubble">${msg.image ? `<img src="${msg.image}" alt="uploaded">` : ''}${escapeText(msg.content)}</div>
    `;
  } else {
    wrap.className = 'msg-ai' + (animate ? ' msg-animate-ai' : '');
    wrap.innerHTML = `
      <div class="msg-ai-avatar nebul-core">${avatarMiniHTML()}</div>
      <div class="msg-ai-body">
        <div class="msg-ai-label">Astra Genius</div>
        <div class="msg-ai-content markdown-body"></div>
        <div class="msg-actions"></div>
      </div>
    `;
    if (msg.content) {
      const contentEl = wrap.querySelector('.msg-ai-content');
      renderMarkdown(msg.content, contentEl);
      finalizeRender(contentEl);
      enhanceCodeBlocks(contentEl);
      processEssayBlocks(contentEl);
    }
  }
  inner.appendChild(wrap);
  wireMessageActions(wrap, msg);
  return wrap;
}

function escapeText(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);
}

function wireMessageActions(wrap, msg) {
  wrap.querySelectorAll('[data-act]').forEach(btn => {
    btn.onclick = () => {
      const act = btn.dataset.act;
      if (act === 'copy') {
        navigator.clipboard.writeText(msg.content || '');
        btn.classList.add('copied');
        setTimeout(() => btn.classList.remove('copied'), 1500);
      } else if (act === 'delete') {
        const chat = getActiveChat();
        if (!chat) return;
        chat.messages = chat.messages.filter(m => m.id !== msg.id);
        wrap.remove();
        db.put('chats', chat).catch(console.error);
      }
    };
  });
}

// Build API messages
function buildApiMessages(chat) {
  const mode = AI_MODES[state.mode] || AI_MODES.CHAT;
  let sys = mode.instruction;
  sys += MATH_INSTRUCTION;
  sys += ESSAY_INSTRUCTION;
  sys += state.tone === 'humor' ? PERSONALITY_HUMOR : PERSONALITY_SERIOUS;

  const lastMsg = chat.messages[chat.messages.length - 1];
  const userQuery = lastMsg?.role === 'user' ? lastMsg.content : '';
  sys += buildMemoryContext(userQuery);

  const apiMsgs = [{ role: 'system', content: sys }];
  for (const m of chat.messages) {
    if (m.role === 'user' || m.role === 'assistant') {
      if (!m.content && !m.image) continue;
      if (m.image) {
        apiMsgs.push({
          role: 'user',
          content: [
            { type: 'text', text: m.content || 'Describe this image.' },
            { type: 'image_url', image_url: { url: m.image } }
          ]
        });
      } else {
        apiMsgs.push({ role: m.role, content: m.content });
      }
    }
  }
  return apiMsgs;
}

export async function sendMessage(text, image = null) {
  if (state.streaming) return;
  let chat = getActiveChat();
  if (!chat) chat = createChat();

  // Add user message
  const userMsg = { id: uid(), role: 'user', content: text, image, ts: Date.now() };
  chat.messages.push(userMsg);
  // Add AI placeholder
  const aiMsg = { id: uid(), role: 'assistant', content: '', ts: Date.now() };
  chat.messages.push(aiMsg);

  // Clear welcome
  const w = welcome();
  w.classList.add('hidden-welcome');
  document.getElementById('chat-scroll').classList.add('visible');

  const userEl = appendMessageDOM(userMsg, true);
  const aiEl = appendMessageDOM(aiMsg, true);
  const contentEl = aiEl.querySelector('.msg-ai-content');
  const actionsEl = aiEl.querySelector('.msg-actions');

  // Show thinking indicator
  const thinking = document.createElement('div');
  thinking.className = 'thinking-indicator';
  thinking.innerHTML = `<span>Đang suy nghĩ</span><span class="thinking-dots"><span></span><span></span><span></span></span>`;
  contentEl.appendChild(thinking);

  scrollToBottom(chatScroll());

  state.streaming = true;
  state.abortController = new AbortController();
  updateSendButton();

  // Update title from first message
  if (chat.messages.filter(m => m.role === 'user').length === 1) {
    chat.title = text.slice(0, 40) + (text.length > 40 ? '…' : '');
    emit('chats-changed');
  }

  const apiMsgs = buildApiMessages(chat);
  const throttled = (fullText) => throttledRender(fullText, contentEl);

  try {
    await streamChat({
      messages: apiMsgs,
      signal: state.abortController.signal,
      onDelta: (delta, fullText) => {
        if (thinking.parentElement) thinking.remove();
        throttled(fullText);
        scrollToBottom(chatScroll());
      },
      onDone: (fullText) => {
        if (thinking.parentElement) thinking.remove();
        aiMsg.content = fullText || '(không có phản hồi)';
        renderMarkdown(aiMsg.content, contentEl);
        finalizeRender(contentEl);
        enhanceCodeBlocks(contentEl);
        processEssayBlocks(contentEl);
        addMessageActions(actionsEl, aiMsg);
        // Memory: store user prompt
        if (text && text.length > 10) addNode(text, { category: 'user-prompt' });
        chat.updatedAt = Date.now();
        db.put('chats', chat).catch(console.error);
        emit('chats-changed');
      },
      onError: (err) => {
        if (thinking.parentElement) thinking.remove();
        aiMsg.content = `⚠️ **Lỗi:** ${err.message || 'Không kết nối được AI'}`;
        renderMarkdown(aiMsg.content, contentEl);
        chat.updatedAt = Date.now();
        db.put('chats', chat).catch(console.error);
      }
    });
  } finally {
    state.streaming = false;
    state.abortController = null;
    updateSendButton();
  }
}

function addMessageActions(actionsEl, msg) {
  actionsEl.innerHTML = '';
  const actions = [
    { id: 'copy', icon: ICONS.copy, label: 'Copy', fn: () => navigator.clipboard.writeText(msg.content || '') },
    { id: 'speak', icon: ICONS.volume, label: 'Đọc', fn: () => window.dispatchEvent(new CustomEvent('speak', { detail: msg.content })) },
    { id: 'delete', icon: ICONS.trash, label: 'Xoá', fn: () => {
      const chat = getActiveChat();
      if (!chat) return;
      chat.messages = chat.messages.filter(m => m.id !== msg.id);
      document.querySelector(`[data-msg-id="${msg.id}"]`)?.remove();
      db.put('chats', chat).catch(console.error);
    }, danger: true }
  ];
  actions.forEach(a => {
    const btn = document.createElement('button');
    btn.className = 'msg-action-btn' + (a.danger ? ' danger' : '');
    btn.innerHTML = `${a.icon} ${a.label}`;
    btn.onclick = () => {
      a.fn();
      if (a.id === 'copy') {
        btn.classList.add('copied');
        setTimeout(() => btn.classList.remove('copied'), 1500);
      }
    };
    actionsEl.appendChild(btn);
  });
}

export function stopStreaming() {
  if (state.abortController) state.abortController.abort();
}

export async function regenerateLast() {
  const chat = getActiveChat();
  if (!chat || state.streaming) return;
  // Find last user message
  const lastUserIdx = [...chat.messages].reverse().findIndex(m => m.role === 'user');
  if (lastUserIdx === -1) return;
  const idx = chat.messages.length - 1 - lastUserIdx;
  const lastUserMsg = chat.messages[idx];
  // Remove messages after it
  const removed = chat.messages.splice(idx + 1);
  removed.forEach(m => document.querySelector(`[data-msg-id="${m.id}"]`)?.remove());
  db.put('chats', chat).catch(console.error);
  // Re-send
  await sendMessage(lastUserMsg.content, lastUserMsg.image);
}

export function initChat() {
  updateSendButton();
  subscribe('mode-changed', () => renderWelcomeSuggestions());
}