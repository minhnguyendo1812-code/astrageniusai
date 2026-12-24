import {
  AI_MODES,
  MATH_INSTRUCTION,
  ESSAY_INSTRUCTION,
  QUIZ_INSTRUCTION,
  PERSONALITY_HUMOR,
  PERSONALITY_SERIOUS
} from './config.js';

import { state, subscribe, emit, getActiveChat } from './state.js';
import { db } from './storage.js';
import { streamChat } from './ai.js';
import {
  renderFinalAssistantContent,
  makeStreamRenderer,
  renderRichText
} from './renderer.js';
import {
  processQuizBlocks,
  processQuizPackPreviews,
  unpackQuizPacksInText
} from './quiz.js';
import {
  buildMemoryContext,
  recordUserQuery,
  recordFeedbackWithAI
} from './memory.js';
import { webSearch } from './search.js';
import {
  uid,
  normalizeText,
  esc,
  scrollBottom,
  updateScrollBtn,
  showToast,
  speakText,
  stopSpeaking,
  isSpeaking
} from './utils.js';
import { ICONS } from './icons.js';

const $ = id => document.getElementById(id);

export function updateSendBtn() {
  $('btn-send')?.classList.toggle('hidden', state.streaming);
  $('btn-stop')?.classList.toggle('hidden', !state.streaming);
}

function avatarMini() {
  return $('avatar-mini-tpl')?.innerHTML || '';
}

export function createChat() {
  const c = {
    id: uid(),
    title: 'Cuộc trò chuyện mới',
    folderId: null,
    messages: [],
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
  state.chats.unshift(c);
  state.activeChatId = c.id;
  db.put('chats', c).catch(console.error);
  emit('chats-changed');
  renderActiveChat();
  return c;
}

export function openChat(id) {
  state.activeChatId = id;
  emit('chats-changed');
  renderActiveChat();
}

// ============================================================
// THU GỌN CÁC TIN NHẮN CŨ HƠN 2 LƯỢT (chỉ giữ 2 lượt gần nhất mở)
// ============================================================
export function updateMessageCollapses() {
  const inner = $('chat-inner');
  if (!inner) return;
  const nodes = Array.from(inner.children);
  const total = nodes.length;
  // Giữ 4 tin cuối (2 câu hỏi + 2 câu trả lời) luôn mở; các tin trước đó thu gọn nếu dài
  const keepOpenFrom = Math.max(0, total - 4);

  nodes.forEach((node, idx) => {
    const contentEl = node.querySelector('.msg-user-bubble, .msg-ai-content');
    if (!contentEl) return;

    // Xóa nút cũ nếu có
    node.querySelectorAll(':scope > .msg-collapse-toggle').forEach(b => b.remove());

    if (idx >= keepOpenFrom) {
      node.classList.remove('msg-collapsed');
      return;
    }

    if (node.dataset.userExpanded === '1') {
      node.classList.remove('msg-collapsed');
      const btn = makeCollapseBtn(node, contentEl, true);
      node.appendChild(btn);
      return;
    }

    // Kiểm tra xem nội dung có vượt quá ~4 dòng không
    const lineHeight = parseFloat(getComputedStyle(contentEl).lineHeight) || 21;
    const maxH = lineHeight * 4.2;
    if (contentEl.scrollHeight > maxH + 8) {
      node.classList.add('msg-collapsed');
      const btn = makeCollapseBtn(node, contentEl, false);
      node.appendChild(btn);
    } else {
      node.classList.remove('msg-collapsed');
    }
  });
}

function makeCollapseBtn(node, contentEl, expanded) {
  const btn = document.createElement('button');
  btn.className = 'msg-collapse-toggle';
  btn.textContent = expanded ? 'Thu gọn ▲' : 'Xem thêm ▼';
  btn.onclick = () => {
    if (expanded) {
      node.dataset.userExpanded = '0';
      node.classList.add('msg-collapsed');
      btn.textContent = 'Xem thêm ▼';
      expanded = false;
    } else {
      node.dataset.userExpanded = '1';
      node.classList.remove('msg-collapsed');
      btn.textContent = 'Thu gọn ▲';
      expanded = true;
    }
  };
  return btn;
}

export function renderActiveChat() {
  const chat = getActiveChat();
  const sc = $('chat-scroll');
  const inner = $('chat-inner');
  const w = $('welcome');

  if (!chat || chat.messages.length === 0) {
    if (inner) inner.innerHTML = '';
    sc?.classList.remove('visible');
    if (w) w.classList.remove('hidden', 'hidden-welcome');
    renderSuggestions();
    updateScrollBtn();
    return;
  }

  if (w) w.classList.add('hidden-welcome', 'hidden');
  sc?.classList.add('visible');
  if (inner) inner.innerHTML = '';

  chat.messages.forEach(m => appendMsgDOM(m, false));
  updateMessageCollapses();
  state.isNearBottom = true;
  scrollBottom(sc);
  updateScrollBtn();
}

export function renderSuggestions() {
  const mode = AI_MODES[state.mode] || AI_MODES.CHAT;
  const el = $('welcome-suggestions');
  if (!el) return;
  el.innerHTML = '';
  mode.suggestions.forEach(s => {
    const b = document.createElement('button');
    b.className = 'suggestion-btn glass';
    b.innerHTML = `<span class="suggestion-arrow">→</span>${esc(s)}`;
    b.onclick = () => {
      const inp = $('chat-input');
      if (inp) { inp.value = s; inp.focus(); }
    };
    el.appendChild(b);
  });
}

function getPrevUserMessage(chat, msgId) {
  if (!chat) return null;
  const idx = chat.messages.findIndex(m => m.id === msgId);
  if (idx <= 0) return null;
  for (let i = idx - 1; i >= 0; i--) {
    if (chat.messages[i].role === 'user') return chat.messages[i];
  }
  return null;
}

export async function regenerateMessage(msgId) {
  if (state.streaming) {
    showToast('Đang tạo câu trả lời, vui lòng chờ...');
    return;
  }
  const chat = getActiveChat();
  if (!chat) return;

  const idx = chat.messages.findIndex(m => m.id === msgId);
  if (idx < 0) return;

  let uIdx = -1;
  for (let i = idx - 1; i >= 0; i--) {
    if (chat.messages[i].role === 'user') { uIdx = i; break; }
  }
  if (uIdx < 0) return;

  const userMsg = chat.messages[uIdx];
  const toRemove = chat.messages.slice(uIdx);
  toRemove.forEach(m => document.querySelector(`[data-msg-id="${m.id}"]`)?.remove());
  chat.messages.splice(uIdx);
  chat.updatedAt = Date.now();
  db.put('chats', chat).catch(console.error);
  emit('chats-changed');

  await sendMessage(userMsg.content, userMsg.image);
}

function rateMessage(msgId, type) {
  const chat = getActiveChat();
  if (!chat) return;
  const msg = chat.messages.find(m => m.id === msgId);
  if (!msg) return;

  const prevUser = getPrevUserMessage(chat, msgId);
  const promptText = normalizeText(prevUser?.content || '');
  const answerText = normalizeText(msg.content || '').slice(0, 300);

  if (msg.feedback === type) {
    msg.feedback = null;
    showToast('Đã bỏ đánh giá');
  } else {
    msg.feedback = type;
    recordFeedbackWithAI({ liked: type === 'like', promptText, answerText });
    showToast(type === 'like' ? '👍 Đã ghi nhận đánh giá' : '👎 Đã ghi nhận để cải thiện');
  }

  chat.updatedAt = Date.now();
  db.put('chats', chat).catch(console.error);

  const wrap = document.querySelector(`[data-msg-id="${msgId}"]`);
  if (wrap) {
    wrap.querySelectorAll('.msg-action-btn[data-rate]').forEach(b => {
      b.classList.toggle('like-active', msg.feedback === 'like' && b.dataset.rate === 'like');
      b.classList.toggle('dislike-active', msg.feedback === 'dislike' && b.dataset.rate === 'dislike');
    });
  }
}

function renderMsgActions(actionsEl, msg) {
  if (!actionsEl) return;
  actionsEl.innerHTML = '';

  const mkBtn = (cls, title, svg, onClick) => {
    const b = document.createElement('button');
    b.className = 'msg-action-btn' + (cls ? ' ' + cls : '');
    b.title = title;
    b.setAttribute('aria-label', title);
    b.innerHTML = svg;
    b.onclick = onClick;
    return b;
  };

  const copyBtn = mkBtn('', 'Copy câu trả lời', ICONS.copy, () => {
    navigator.clipboard.writeText(msg.content || '').then(() => {
      copyBtn.classList.add('copied');
      showToast('📋 Đã copy');
      setTimeout(() => copyBtn.classList.remove('copied'), 1200);
    });
  });
  actionsEl.appendChild(copyBtn);

  const speakBtn = mkBtn('speak-btn', 'Đọc to / Dừng đọc', ICONS.volume, () => {
    if (isSpeaking()) {
      stopSpeaking();
      speakBtn.classList.remove('speaking');
      return;
    }
    const ok = speakText(
      msg.content || '',
      () => speakBtn.classList.add('speaking'),
      () => speakBtn.classList.remove('speaking')
    );
    if (!ok) showToast('Không có nội dung để đọc');
  });
  actionsEl.appendChild(speakBtn);

  const regenBtn = mkBtn('', 'Làm lại câu trả lời', ICONS.refresh, () => {
    regenerateMessage(msg.id);
  });
  actionsEl.appendChild(regenBtn);

  const likeBtn = mkBtn(
    'rate-btn' + (msg.feedback === 'like' ? ' like-active' : ''),
    'Thích câu trả lời',
    ICONS.thumbUp,
    () => rateMessage(msg.id, 'like')
  );
  likeBtn.dataset.rate = 'like';
  actionsEl.appendChild(likeBtn);

  const dislikeBtn = mkBtn(
    'rate-btn' + (msg.feedback === 'dislike' ? ' dislike-active' : ''),
    'Không thích câu trả lời',
    ICONS.thumbDown,
    () => rateMessage(msg.id, 'dislike')
  );
  dislikeBtn.dataset.rate = 'dislike';
  actionsEl.appendChild(dislikeBtn);
}

export function appendMsgDOM(msg, anim = true) {
  const inner = $('chat-inner');
  if (!inner) return document.createElement('div');

  const w = document.createElement('div');
  w.dataset.msgId = msg.id;

  if (msg.role === 'user') {
    w.className = 'msg-user' + (anim ? ' msg-animate-user' : '');
    const content = normalizeText(msg.content || '');
    w.innerHTML = `
      <div class="msg-user-actions">
        <button class="msg-action-btn" data-a="copy" title="Copy">${ICONS.copy}</button>
        <button class="msg-action-btn danger" data-a="del" title="Xoá">${ICONS.trash}</button>
      </div>
      <div class="msg-user-bubble">${msg.image ? `<img src="${msg.image}" alt="uploaded">` : ''}${content ? esc(content) : ''}</div>
    `;
  } else {
    w.className = 'msg-ai' + (anim ? ' msg-animate-ai' : '');
    w.innerHTML = `
      <div class="msg-ai-avatar nebul-core">${avatarMini()}</div>
      <div class="msg-ai-body">
        <div class="msg-ai-label">Astra Genius</div>
        <div class="msg-ai-content markdown-body"></div>
        <div class="msg-actions"></div>
      </div>
    `;

    if (msg.content) {
      const c = w.querySelector('.msg-ai-content');
      renderFinalAssistantContent(msg.content, c, {
        processQuizBlocks,
        processQuizPackPreviews,
        quizOptions: {
          // Chấm điểm trực tiếp trong card và lưu lại vào lịch sử chat (không gửi AI)
          onGrade: (resultData) => {
            msg.quizResult = resultData;
            const active = getActiveChat();
            if (active) {
              active.updatedAt = Date.now();
              db.put('chats', active).catch(console.error);
            }
          }
        }
      });
      renderMsgActions(w.querySelector('.msg-actions'), msg);
    }
  }

  inner.appendChild(w);

  w.querySelectorAll('[data-a]').forEach(b => {
    b.onclick = () => {
      const a = b.dataset.a;
      if (a === 'copy') {
        navigator.clipboard.writeText(msg.content || '').then(() => showToast('📋 Đã copy'));
      }
      if (a === 'del') {
        const c = getActiveChat();
        if (!c) return;
        c.messages = c.messages.filter(x => x.id !== msg.id);
        w.remove();
        db.put('chats', c).catch(console.error);
        updateMessageCollapses();
      }
    };
  });

  updateMessageCollapses();
  return w;
}

export async function sendMessage(text, image = null, extra = {}) {
  if (state.streaming) return;

  try { stopSpeaking(); } catch {}

  let chat = getActiveChat();
  if (!chat) chat = createChat();

  const rawText = normalizeText(text).replace(/\n{3,}/g, '\n\n').trim();
  const finalText = rawText || (image ? 'Hãy mô tả và phân tích hình ảnh này.' : '');

  const um = {
    id: uid(),
    role: 'user',
    content: finalText,
    image,
    ts: Date.now()
  };
  const am = {
    id: uid(),
    role: 'assistant',
    content: '',
    ts: Date.now()
  };

  chat.messages.push(um, am);

  if (finalText) {
    try { recordUserQuery(finalText); } catch {}
  }

  const wEl = $('welcome');
  if (wEl) wEl.classList.add('hidden-welcome', 'hidden');
  const sc = $('chat-scroll');
  sc?.classList.add('visible');

  appendMsgDOM(um, true);
  const aiEl = appendMsgDOM(am, true);
  const contentEl = aiEl.querySelector('.msg-ai-content');
  const actionsEl = aiEl.querySelector('.msg-actions');

  const think = document.createElement('div');
  think.className = 'thinking-indicator';
  think.innerHTML = `<span>Đang suy nghĩ</span><span class="thinking-dots"><span></span><span></span><span></span></span>`;
  contentEl.appendChild(think);

  state.isNearBottom = true;
  scrollBottom(sc);
  updateScrollBtn();

  state.streaming = true;
  state.abortController = new AbortController();
  updateSendBtn();

  if (chat.messages.filter(m => m.role === 'user').length === 1) {
    chat.title = (finalText || 'Ảnh').slice(0, 40);
    emit('chats-changed');
  }

  let searchContext = '';
  if (finalText && finalText.length > 4) {
    try {
      think.innerHTML = `<span>Đang tra cứu thông tin</span><span class="thinking-dots"><span></span><span></span><span></span></span>`;
      const searchResult = await webSearch(finalText);
      if (searchResult && searchResult.trim()) {
        searchContext =
          `\n\n=== THÔNG TIN TÌM KIẾM WEB (HỆ THỐNG ĐÃ TÌM KIẾM THÀNH CÔNG) ===\n${searchResult}\n\n` +
          `YÊU CẦU BẮT BUỘC: Bạn ĐÃ có dữ liệu tra cứu ở trên. Hãy dùng nó để trả lời trực tiếp, tóm tắt rõ ràng cho người dùng. TUYỆT ĐỐI KHÔNG nói "mình không có quyền truy cập Internet" và KHÔNG yêu cầu người dùng gửi link.`;
      } else {
        searchContext =
          `\n\n(Ghi chú hệ thống: Đã thử tra cứu web nhưng không tìm thấy kết quả phù hợp. Hãy trả lời bằng kiến thức sẵn có của bạn một cách hữu ích, KHÔNG yêu cầu người dùng gửi link hay nói không có quyền truy cập Internet.)`;
      }
      think.innerHTML = `<span>Đang suy nghĩ</span><span class="thinking-dots"><span></span><span></span><span></span></span>`;
    } catch (e) {
      console.warn('Web search error:', e);
    }
  }

  const mode = AI_MODES[state.mode] || AI_MODES.CHAT;
  const sys =
    mode.instruction +
    MATH_INSTRUCTION +
    ESSAY_INSTRUCTION +
    QUIZ_INSTRUCTION +
    (state.tone === 'humor' ? PERSONALITY_HUMOR : PERSONALITY_SERIOUS) +
    buildMemoryContext(finalText) +
    searchContext;

  const apiMsgs = [{ role: 'system', content: sys }];

  const decodedPackContext = finalText.includes('[ASTRA-QUIZ-PACK:')
    ? await unpackQuizPacksInText(finalText)
    : '';

  for (let i = 0; i < chat.messages.length; i++) {
    const m = chat.messages[i];
    if ((m.role === 'user' || m.role === 'assistant') && (m.content || m.image)) {
      if (m.image) {
        apiMsgs.push({
          role: 'user',
          content: [
            { type: 'text', text: normalizeText(m.content || 'Mô tả hình ảnh này.') },
            { type: 'image_url', image_url: { url: m.image } }
          ]
        });
      } else {
        let contentToSend = normalizeText(m.content || '');
        if (m.role === 'user' && m.id === um.id && decodedPackContext) {
          contentToSend = `${contentToSend}\n\n[Nội dung giải nén từ gói nén câu trả lời]:\n${decodedPackContext}`;
        }
        apiMsgs.push({ role: m.role, content: contentToSend });
      }
    }
  }

  const streamRender = makeStreamRenderer(contentEl);

  try {
    await streamChat({
      messages: apiMsgs,
      signal: state.abortController.signal,
      hasImage: !!image,
      onDelta: (_, full) => {
        if (think.parentElement) think.remove();
        streamRender(full);
        if (state.isNearBottom) scrollBottom(sc);
        updateScrollBtn();
      },
      onDone: (full) => {
        streamRender.cancel();
        if (think.parentElement) think.remove();

        am.content = normalizeText(full) || '(không có phản hồi)';
        renderFinalAssistantContent(am.content, contentEl, {
          processQuizBlocks,
          processQuizPackPreviews,
          quizOptions: {
            onGrade: (resultData) => {
              am.quizResult = resultData;
              const active = getActiveChat();
              if (active) {
                active.updatedAt = Date.now();
                db.put('chats', active).catch(console.error);
              }
            }
          }
        });
        renderMsgActions(actionsEl, am);

        chat.updatedAt = Date.now();
        db.put('chats', chat).catch(console.error);
        emit('chats-changed');

        updateMessageCollapses();
        if (state.isNearBottom) scrollBottom(sc);
        updateScrollBtn();

        if (state.autoRead && am.content) {
          try { speakText(am.content); } catch {}
        }
      },
      onError: (e) => {
        streamRender.cancel();
        if (think.parentElement) think.remove();

        am.content = '⚠️ ' + (e.message || 'Không kết nối được AI');
        renderFinalAssistantContent(am.content, contentEl, {
          processQuizBlocks,
          processQuizPackPreviews
        });
        renderMsgActions(actionsEl, am);

        updateMessageCollapses();
        if (state.isNearBottom) scrollBottom(sc);
        updateScrollBtn();
      }
    });
  } finally {
    streamRender.cancel();
    state.streaming = false;
    state.abortController = null;
    updateSendBtn();
  }
}

export function initChat() {
  updateSendBtn();

  subscribe('request-new-chat', () => { createChat(); });
  subscribe('request-open-chat', (id) => { openChat(id); });

  subscribe('request-regenerate-last', async () => {
    const c = getActiveChat();
    if (!c || state.streaming || !c.messages.length) return;
    const last = c.messages[c.messages.length - 1];
    if (last.role === 'assistant') {
      await regenerateMessage(last.id);
    } else if (last.role === 'user') {
      c.messages.pop();
      document.querySelector(`[data-msg-id="${last.id}"]`)?.remove();
      db.put('chats', c).catch(console.error);
      await sendMessage(last.content, last.image);
    }
  });

  subscribe('mode-changed', renderSuggestions);
}
