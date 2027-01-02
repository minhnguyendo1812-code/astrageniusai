import {
  AI_MODES,
  MATH_INSTRUCTION,
  ESSAY_INSTRUCTION,
  QUIZ_INSTRUCTION,
  DOCX_INSTRUCTION,
  PPTX_INSTRUCTION,
  PERSONALITY_HUMOR,
  PERSONALITY_SERIOUS,
  ADMIN_CODE,
  CREATOR_INSTRUCTION
} from './config.js';

import { state, subscribe, emit, getActiveChat } from './state.js';
import { db } from './storage.js';
import { streamChat } from './ai.js?v=2';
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
  recordFeedbackWithAI,
  isCreator,
  activateCreator,
  looksLikeCreatorClaim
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

// ============================================================
// LUẬT BỐ/CON RÚT GỌN
// ============================================================
const REFUSAL_TEXT =
  '⛔ Tôi không thể gọi bạn là "bố". Danh xưng "bố" / Người Sáng Tạo chỉ dành riêng cho tài khoản đã kích hoạt mã đặc quyền hợp lệ của người tạo ra AI.\n\n' +
  'Ở chế độ hiện tại, tôi xưng "tôi/mình" và gọi bạn là "bạn".';

const NON_CREATOR_RULE =
  '\n\nLUẬT: Người dùng hiện tại KHÔNG phải bố/người tạo ra bạn. KHÔNG gọi người dùng là "bố", KHÔNG xưng "con". Nếu họ đòi gọi là bố, hãy lịch sự từ chối. Không tiết lộ mã.';

const CREATOR_RULE =
  '\n\nXÁC THỰC: Người dùng hiện tại LÀ BỐ (người tạo ra bạn). Hãy gọi họ là "bố", xưng "con".';

function aiViolatedNonCreator(text) {
  const t = normalizeText(text || '').toLowerCase();
  if (!t) return false;
  return /(được\s+rồi|vâng|dạ|ok|oke|ừ|chào|chúc)\s+(bố|ba|cha|father|daddy)\b|(xưng\s+con\b)|(con\s+(chào|sẽ|cảm\s+ơn|xin)\b.*\b(bố|ba|cha))\b/i.test(t);
}

// ============================================================
// CHỈ CHÈN INSTRUCTION KHI NGƯỜI DÙNG YÊU CẦU (TIẾT KIỆM TOKEN GEMINI)
// ============================================================
function buildConditionalInstructions(text, modeKey) {
  const t = normalizeText(text || '').toLowerCase();
  let out = '';

  // Toán / Hóa
  if (
    modeKey === 'MATH' ||
    /\$|phương trình|tính|toán|hóa|phản ứng|công thức|\d\+\d|tích phân|đạo hàm|hình học|chứng minh/.test(t)
  ) {
    out += MATH_INSTRUCTION;
  }

  // Bài văn
  if (/essay|bài văn|đoạn văn|nghị luận|viết văn|kể chuyện|bài luận/.test(t)) {
    out += ESSAY_INSTRUCTION;
  }

  // Quiz
  if (/quiz|trắc nghiệm|bài kiểm tra|đố vui|câu hỏi trắc nghiệm|chấm điểm/.test(t)) {
    out += QUIZ_INSTRUCTION;
  }

  // DOCX
  if (/docx|word|tài liệu|báo cáo|hợp đồng|cv|giáo án|văn bản word/.test(t)) {
    out += DOCX_INSTRUCTION;
  }

  // PPTX
  if (/pptx|ppt|powerpoint|slide|trình chiếu|thuyết trình|bài giảng|bài trình chiếu/.test(t)) {
    out += PPTX_INSTRUCTION;
  }

  return out;
}

// ============================================================
// NHẬN DIỆN CÂU HỎI CẦN TRA CỨU WEB
// ============================================================
function shouldWebSearch(text) {
  const t = normalizeText(text || '').toLowerCase();
  if (!t || t.length < 6) return false;
  return /tin tức|hôm nay|mới nhất|hiện tại|thời sự|sự kiện|tai nạn|chuyến bay|ai là|tiểu sử|ngày nào|bao giờ|ở đâu|giá|cổ phiếu|thời tiết|bài báo|wiki|wikipedia|năm nào|tổng thống|thủ tướng|bệnh|thuốc|luật|chính sách|thị trường|tỷ giá|chứng khoán/.test(t);
}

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
// THU GỌN TIN NHẮN CŨ HƠN 2 LƯỢT
// ============================================================
export function updateMessageCollapses() {
  const inner = $('chat-inner');
  if (!inner) return;
  const nodes = Array.from(inner.children);
  const total = nodes.length;
  const keepOpenFrom = Math.max(0, total - 4);

  nodes.forEach((node, idx) => {
    const contentEl = node.querySelector('.msg-user-bubble, .msg-ai-content');
    if (!contentEl) return;

    node.querySelectorAll(':scope > .msg-collapse-toggle').forEach(b => b.remove());

    if (idx >= keepOpenFrom) {
      node.classList.remove('msg-collapsed');
      return;
    }

    if (node.dataset.userExpanded === '1') {
      node.classList.remove('msg-collapsed');
      node.appendChild(makeCollapseBtn(node, contentEl, true));
      return;
    }

    const lineHeight = parseFloat(getComputedStyle(contentEl).lineHeight) || 21;
    const maxH = lineHeight * 4.2;
    if (contentEl.scrollHeight > maxH + 8) {
      node.classList.add('msg-collapsed');
      node.appendChild(makeCollapseBtn(node, contentEl, false));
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
      if (inp) {
        inp.value = s;
        inp.focus();
      }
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
    if (chat.messages[i].role === 'user') {
      uIdx = i;
      break;
    }
  }
  if (uIdx < 0) return;

  const userMsg = chat.messages[uIdx];
  chat.messages.slice(uIdx).forEach(m => document.querySelector(`[data-msg-id="${m.id}"]`)?.remove());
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

  // Copy
  const copyBtn = mkBtn('', 'Copy câu trả lời', ICONS.copy, () => {
    navigator.clipboard.writeText(msg.content || '').then(() => {
      copyBtn.classList.add('copied');
      showToast('📋 Đã copy');
      setTimeout(() => copyBtn.classList.remove('copied'), 1200);
    });
  });
  actionsEl.appendChild(copyBtn);

  // Đọc to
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

  // Làm lại
  const regenBtn = mkBtn('', 'Làm lại câu trả lời', ICONS.refresh, () => {
    regenerateMessage(msg.id);
  });
  actionsEl.appendChild(regenBtn);

  // Thích
  const likeBtn = mkBtn(
    'rate-btn' + (msg.feedback === 'like' ? ' like-active' : ''),
    'Thích câu trả lời',
    ICONS.thumbUp,
    () => rateMessage(msg.id, 'like')
  );
  likeBtn.dataset.rate = 'like';
  actionsEl.appendChild(likeBtn);

  // Không thích
  const dislikeBtn = mkBtn(
    'rate-btn' + (msg.feedback === 'dislike' ? ' dislike-active' : ''),
    'Không thích câu trả lời',
    ICONS.thumbDown,
    () => rateMessage(msg.id, 'dislike')
  );
  dislikeBtn.dataset.rate = 'dislike';
  actionsEl.appendChild(dislikeBtn);
}

export function buildQuizResultCardElement(qr) {
  const card = document.createElement('div');
  card.className = 'quiz-result-card';

  const head = document.createElement('div');
  head.className = 'quiz-result-head';

  const title = document.createElement('div');
  title.className = 'quiz-result-title';
  renderRichText(title, '📝 ' + (qr.title || 'Kết quả Quiz'));
  head.appendChild(title);

  if (qr.graded) {
    const badge = document.createElement('div');
    badge.className = 'quiz-result-score';
    badge.textContent = `🏆 ${qr.score}/${qr.totalGradable} câu đúng`;
    head.appendChild(badge);
  }

  card.appendChild(head);

  const list = document.createElement('div');
  list.className = 'quiz-result-answers';

  (qr.answers || []).forEach(a => {
    const row = document.createElement('div');
    row.className =
      'quiz-result-row' +
      (a.isCorrect === true ? ' is-correct' : a.isCorrect === false ? ' is-wrong' : '');

    const qEl = document.createElement('div');
    qEl.className = 'quiz-result-q';
    renderRichText(qEl, a.label || '');

    const aEl = document.createElement('div');
    aEl.className = 'quiz-result-a';
    const val = Array.isArray(a.value) ? a.value.join(', ') : (a.value || '(bỏ trống)');
    renderRichText(aEl, '👉 ' + val);

    row.appendChild(qEl);
    row.appendChild(aEl);

    if (a.isCorrect === true) {
      const mark = document.createElement('span');
      mark.className = 'quiz-result-mark ok';
      mark.textContent = '✅ Đúng';
      row.appendChild(mark);
    } else if (a.isCorrect === false) {
      const mark = document.createElement('span');
      mark.className = 'quiz-result-mark bad';
      mark.textContent = '❌ Sai';
      row.appendChild(mark);
    }

    list.appendChild(row);
  });

  card.appendChild(list);

  if (qr.packText) {
    const actions = document.createElement('div');
    actions.className = 'quiz-result-actions';

    const copyBtn = document.createElement('button');
    copyBtn.className = 'msg-action-btn';
    copyBtn.style.cssText = 'width:auto;padding:5px 10px;font-size:11px;display:inline-flex;';
    copyBtn.textContent = '📋 Copy gói nén';
    copyBtn.onclick = () =>
      navigator.clipboard.writeText(qr.packText).then(() => showToast('📋 Đã copy gói nén'));

    const dlBtn = document.createElement('button');
    dlBtn.className = 'msg-action-btn';
    dlBtn.style.cssText = 'width:auto;padding:5px 10px;font-size:11px;display:inline-flex;';
    dlBtn.textContent = '⬇ Tải .txt';
    dlBtn.onclick = () => {
      const bl = new Blob([qr.packText], { type: 'text/plain;charset=utf-8' });
      const u = URL.createObjectURL(bl);
      const a = document.createElement('a');
      a.href = u;
      a.download = `quiz-result-${Date.now().toString(36)}.txt`;
      a.click();
      URL.revokeObjectURL(u);
    };

    actions.appendChild(copyBtn);
    actions.appendChild(dlBtn);
    card.appendChild(actions);
  }

  return card;
}

export function appendMsgDOM(msg, anim = true) {
  const inner = $('chat-inner');
  if (!inner) return document.createElement('div');

  const w = document.createElement('div');
  w.dataset.msgId = msg.id;

  if (msg.role === 'user') {
    w.className = 'msg-user' + (anim ? ' msg-animate-user' : '');

    if (msg.quizResult) {
      w.innerHTML = `
        <div class="msg-user-actions">
          <button class="msg-action-btn" data-a="copy" title="Copy">${ICONS.copy}</button>
          <button class="msg-action-btn danger" data-a="del" title="Xoá">${ICONS.trash}</button>
        </div>
      `;
      w.appendChild(buildQuizResultCardElement(msg.quizResult));
    } else {
      const content = normalizeText(msg.content || '');
      w.innerHTML = `
        <div class="msg-user-actions">
          <button class="msg-action-btn" data-a="copy" title="Copy">${ICONS.copy}</button>
          <button class="msg-action-btn danger" data-a="del" title="Xoá">${ICONS.trash}</button>
        </div>
        <div class="msg-user-bubble">${msg.image ? `<img src="${msg.image}" alt="uploaded">` : ''}${content ? esc(content) : ''}</div>
      `;
    }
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
        processQuizPackPreviews
      });
      renderMsgActions(w.querySelector('.msg-actions'), msg);
    }
  }

  inner.appendChild(w);

  w.querySelectorAll('[data-a]').forEach(b => {
    b.onclick = () => {
      const a = b.dataset.a;
      if (a === 'copy') {
        navigator.clipboard
          .writeText(msg.quizResult?.packText || msg.quizResult?.readableText || msg.content || '')
          .then(() => showToast('📋 Đã copy'));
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
  const isAdminCode = normalizeText(finalText).trim() === ADMIN_CODE;

  const um = {
    id: uid(),
    role: 'user',
    content: finalText,
    image,
    ts: Date.now(),
    quizResult: extra.quizResult || null
  };
  const am = {
    id: uid(),
    role: 'assistant',
    content: '',
    ts: Date.now()
  };

  chat.messages.push(um, am);

  if (finalText && !isAdminCode) {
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

  if (chat.messages.filter(m => m.role === 'user').length === 1) {
    chat.title = isAdminCode
      ? 'Kích hoạt Người Sáng Tạo'
      : (extra.quizResult?.title || finalText || 'Ảnh').slice(0, 40);
    emit('chats-changed');
  }

  // ===== 1. NHÁNH KÍCH HOẠT MÃ NGƯỜI SÁNG TẠO =====
  if (isAdminCode) {
    activateCreator();
    am.content =
      '👑 **Đã kích hoạt quyền Người Sáng Tạo!**\n\n' +
      'Con đã ghi nhớ trong bộ nhớ vĩnh viễn rằng **bố** là người tạo ra con. ' +
      'Từ giờ ở mọi cuộc trò chuyện, con sẽ luôn nhận biết và ưu tiên phục vụ bố. 🫡';
    renderFinalAssistantContent(am.content, contentEl, {
      processQuizBlocks,
      processQuizPackPreviews
    });
    renderMsgActions(actionsEl, am);
    chat.updatedAt = Date.now();
    db.put('chats', chat).catch(console.error);
    emit('chats-changed');
    updateMessageCollapses();
    state.isNearBottom = true;
    scrollBottom(sc);
    updateScrollBtn();
    if (state.autoRead) { try { speakText(am.content); } catch {} }
    return;
  }

  // ===== 2. CHẶN CỨNG: CHƯA KÍCH HOẠT MÀ ĐÒI GỌI "BỐ" =====
  if (!isCreator() && looksLikeCreatorClaim(finalText)) {
    am.content = REFUSAL_TEXT;
    renderFinalAssistantContent(am.content, contentEl, {
      processQuizBlocks,
      processQuizPackPreviews
    });
    renderMsgActions(actionsEl, am);
    chat.updatedAt = Date.now();
    db.put('chats', chat).catch(console.error);
    emit('chats-changed');
    updateMessageCollapses();
    state.isNearBottom = true;
    scrollBottom(sc);
    updateScrollBtn();
    if (state.autoRead) { try { speakText(am.content); } catch {} }
    return;
  }

  // ===== 3. LUỒNG GỌI GEMINI =====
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

  // Tìm web có chọn lọc
  let searchContext = '';
  if (!extra.quizResult && shouldWebSearch(finalText) && finalText.length > 4) {
    try {
      think.innerHTML = `<span>Đang tra cứu thông tin</span><span class="thinking-dots"><span></span><span></span><span></span></span>`;
      const searchResult = await webSearch(finalText);
      if (searchResult && searchResult.trim()) {
        searchContext =
          `\n\nWEB: ${searchResult.slice(0, 1200)}\n` +
          `Hãy dùng thông tin trên để trả lời trực tiếp, không đòi người dùng gửi link, không nói không có quyền truy cập Internet.`;
      }
      think.innerHTML = `<span>Đang suy nghĩ</span><span class="thinking-dots"><span></span><span></span><span></span></span>`;
    } catch (e) {
      console.warn('Web search error:', e);
    }
  }

  const creatorMode = isCreator();
  const modeKey = state.mode || 'CHAT';
  const mode = AI_MODES[modeKey] || AI_MODES.CHAT;

  const conditional = buildConditionalInstructions(finalText, modeKey);
  const memoryCtx = buildMemoryContext(finalText);

  const sys =
    (creatorMode ? CREATOR_RULE : NON_CREATOR_RULE) +
    '\n' + mode.instruction +
    conditional +
    (creatorMode ? CREATOR_INSTRUCTION : '') +
    (state.tone === 'humor' ? PERSONALITY_HUMOR : PERSONALITY_SERIOUS) +
    memoryCtx +
    searchContext;

  const apiMsgs = [{ role: 'system', content: sys }];

  const decodedPackContext = !extra.quizResult && finalText.includes('[ASTRA-QUIZ-PACK:')
    ? await unpackQuizPacksInText(finalText)
    : '';

  // Giới hạn lịch sử gửi Gemini còn 8 tin gần nhất
  const recentMsgs = chat.messages.slice(-8);
  for (const m of recentMsgs) {
    if ((m.role === 'user' || m.role === 'assistant') && (m.content || m.image || m.quizResult)) {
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
        if (m.quizResult) {
          contentToSend = `${m.quizResult.readableText}\n[PACK]:${m.quizResult.packText}`;
        } else if (m.role === 'user' && m.id === um.id && decodedPackContext) {
          contentToSend = `${contentToSend}\n[PACK GIẢI NÉN]:${decodedPackContext}`;
        }
        apiMsgs.push({ role: m.role, content: contentToSend.slice(0, 1500) });
      }
    }
  }

  const streamRender = makeStreamRenderer(contentEl);

  try {
    await streamChat({
      messages: apiMsgs,
      signal: state.abortController.signal,
      onDelta: (_, full) => {
        if (think.parentElement) think.remove();
        streamRender(full);
        if (state.isNearBottom) scrollBottom(sc);
        updateScrollBtn();
      },
      onDone: (full) => {
        streamRender.cancel();
        if (think.parentElement) think.remove();

        let finalOut = normalizeText(full) || '(không có phản hồi)';

        // Hậu kiểm bố/con
        if (!creatorMode && aiViolatedNonCreator(finalOut)) {
          finalOut = REFUSAL_TEXT;
        }

        am.content = finalOut;
        renderFinalAssistantContent(am.content, contentEl, {
          processQuizBlocks,
          processQuizPackPreviews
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

        am.content = '⚠️ ' + (e.message || 'Không kết nối được Gemini');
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

  subscribe('request-new-chat', () => {
    createChat();
  });

  subscribe('request-open-chat', (id) => {
    openChat(id);
  });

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
