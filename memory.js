import { USER_ID, AI_ENDPOINT, POLLINATIONS_API_KEY } from './config.js';
import { uid, normalizeText } from './utils.js';

const STORE_KEY = 'tm_brain_' + USER_ID;
const PENDING_KEY = 'tm_pending_q_' + USER_ID;
const META_KEY = 'tm_memory_meta_' + USER_ID;

const STOP_WORDS = new Set([
  'the','a','an','is','are','was','were','to','of','in','on','at','for','with','and','or','but',
  'this','that','it','i','you','we','they','my','your','our',
  'là','và','của','có','cho','một','các','những','tôi','bạn','chúng','được','không','với',
  'trong','này','đó','thì','mà','để','đã','đang','sẽ','như','hãy','giúp','mình','cần','muốn'
]);

export function extractKeywords(t) {
  return Array.from(new Set(
    normalizeText(t || '').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/)
      .filter(w => w.length > 2 && !STOP_WORDS.has(w))
  )).slice(0, 12);
}

export function loadNodes() {
  try { return JSON.parse(localStorage.getItem(STORE_KEY) || '[]'); }
  catch { return []; }
}

export function saveNodes(n) {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(n.slice(0, 200))); }
  catch {}
}

export function addNode(c, opts = {}) {
  const n = loadNodes();
  const s = normalizeText(c || '').trim();
  if (s.length < 4) return;
  const existing = n.find(x => x.content.toLowerCase() === s.toLowerCase());
  if (existing) {
    existing.importance = Math.min(10, (existing.importance || 5) + (opts.boost ? 2 : 0));
    existing.updatedAt = Date.now();
    saveNodes(n);
    return;
  }
  n.unshift({
    id: 'm_' + uid(),
    content: s,
    keywords: extractKeywords(s + ' ' + (opts.extraKeywords || '')),
    category: opts.category || 'general',
    importance: opts.importance ?? 5,
    createdAt: Date.now()
  });
  saveNodes(n);
}

// ===== LƯU CÂU HỎI GẦN ĐÂY & ĐẾM NGƯỠNG 4-5 CÂU =====
function randomThreshold() { return Math.random() < 0.5 ? 4 : 5; }

function loadPending() {
  try { return JSON.parse(localStorage.getItem(PENDING_KEY) || '[]'); }
  catch { return []; }
}
function savePending(arr) {
  try { localStorage.setItem(PENDING_KEY, JSON.stringify(arr.slice(-5))); } catch {}
}
function loadMeta() {
  try {
    const m = JSON.parse(localStorage.getItem(META_KEY) || '{}');
    return {
      count: Number(m.count) || 0,
      threshold: Number(m.threshold) || randomThreshold()
    };
  } catch {
    return { count: 0, threshold: randomThreshold() };
  }
}
function saveMeta(meta) {
  try { localStorage.setItem(META_KEY, JSON.stringify(meta)); } catch {}
}

// Gọi AI ngầm (không stream, không hiện lên chat)
async function callAIHidden(messages, maxTokens = 80) {
  const key = (typeof POLLINATIONS_API_KEY === 'string') ? POLLINATIONS_API_KEY.trim() : '';
  if (!key || key.includes('THAY_KEY') || key.includes('DAN_API_KEY')) return null;

  const models = ['openai-fast', 'openai'];
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);

  try {
    for (const model of models) {
      try {
        const res = await fetch(AI_ENDPOINT, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ' + key
          },
          body: JSON.stringify({
            model,
            messages,
            stream: false,
            temperature: 0.3,
            max_tokens: maxTokens
          }),
          signal: controller.signal
        });
        if (!res.ok) continue;
        const data = await res.json();
        const text = data.choices?.[0]?.message?.content ?? data.choices?.[0]?.text ?? '';
        if (text) return String(text).trim();
      } catch (e) {
        if (e.name === 'AbortError') break;
      }
    }
    return null;
  } finally {
    clearTimeout(timer);
  }
}

let consolidating = false;

async function consolidatePendingQueries(snapshot) {
  if (consolidating) return;
  consolidating = true;
  try {
    const list = (snapshot || []).map(x => normalizeText(x).trim()).filter(Boolean);
    if (list.length < 3) return;

    const joined = list.join(' ');
    const keywords = extractKeywords(joined);
    if (keywords.length < 2) return; // quá ít thông tin -> không cần tạo memory

    const numbered = list.map((q, i) => `${i + 1}. ${q}`).join('\n');
    const aiText = await callAIHidden([
      {
        role: 'system',
        content: 'Bạn là trợ lý ghi nhớ ngắn gọn. Dựa trên các câu hỏi gần đây của người dùng, hãy viết DUY NHẤT 1 câu tiếng Việt ngắn (dưới 25 từ) mô tả lĩnh vực/chủ đề người dùng đang quan tâm hoặc hay hỏi. Nếu các câu hỏi rời rạc, quá ngắn hoặc không có chủ đề rõ ràng, chỉ trả lời: KHONG'
      },
      {
        role: 'user',
        content: `Các câu hỏi gần đây:\n${numbered}`
      }
    ], 70);

    if (aiText) {
      const t = aiText.trim();
      if (/^khong$/i.test(t)) return; // AI xác nhận không cần thiết -> không tạo
      if (t.length >= 6) {
        addNode(`Người dùng quan tâm/hay hỏi: ${t}`, {
          category: 'interest',
          importance: 6,
          extraKeywords: joined
        });
      }
      return;
    }

    // Không gọi được AI -> fallback heuristic
    const top = keywords.slice(0, 5);
    const avgLen = list.reduce((s, x) => s + x.length, 0) / list.length;
    if (top.length >= 2 && avgLen >= 14) {
      addNode(`Người dùng thường hỏi về: ${top.join(', ')}`, {
        category: 'interest',
        importance: 6,
        extraKeywords: joined
      });
    }
  } catch (e) {
    console.warn('consolidatePendingQueries:', e);
  } finally {
    consolidating = false;
  }
}

// Gọi mỗi khi người dùng gửi 1 câu hỏi mới
export function recordUserQuery(query) {
  const q = normalizeText(query || '').trim();
  if (!q || q.length < 8) return;
  if (q.includes('[ASTRA-QUIZ-PACK:')) return;
  if (q.startsWith('Hãy mô tả và phân tích hình ảnh')) return;

  const pending = loadPending();
  const meta = loadMeta();

  // tránh thêm trùng lặp liên tiếp
  const last = pending[pending.length - 1];
  if (!last || last.toLowerCase() !== q.toLowerCase()) {
    pending.push(q);
    while (pending.length > 5) pending.shift();
  }

  meta.count = (meta.count || 0) + 1;
  if (!meta.threshold) meta.threshold = randomThreshold();

  if (meta.count >= meta.threshold && !consolidating) {
    const snapshot = pending.slice();
    // reset ngay để các câu mới không bị lẫn
    savePending([]);
    meta.count = 0;
    meta.threshold = randomThreshold();
    saveMeta(meta);
    // chạy ngầm, không chặn UI
    consolidatePendingQueries(snapshot);
  } else {
    savePending(pending);
    saveMeta(meta);
  }
}

// Gọi khi người dùng bấm 👍 / 👎
export async function recordFeedbackWithAI({ liked, promptText, answerText }) {
  const p = normalizeText(promptText || '').slice(0, 200);
  const a = normalizeText(answerText || '').slice(0, 300);
  if (!p && !a) return;

  const label = liked ? 'THÍCH' : 'KHÔNG THÍCH';

  try {
    const aiText = await callAIHidden([
      {
        role: 'system',
        content: 'Bạn là trợ lý rút kinh nghiệm trả lời. Người dùng vừa đánh giá THÍCH hoặc KHÔNG THÍCH một câu trả lời. Hãy viết DUY NHẤT 1 câu tiếng Việt ngắn (dưới 25 từ) để ghi nhớ kinh nghiệm cho các lần sau (nên làm gì hoặc tránh gì) dựa trên câu hỏi và câu trả lời. Không giải thích thêm. Nếu không có gì rõ ràng, trả lời: KHONG'
      },
      {
        role: 'user',
        content: `Câu hỏi: ${p}\nCâu trả lời (trích): ${a}\nĐánh giá: ${label}`
      }
    ], 70);

    if (aiText) {
      const t = aiText.trim();
      if (/^khong$/i.test(t)) return;
      if (t.length >= 6) {
        addNode(`Rút kinh nghiệm (${label}): ${t}`, {
          category: liked ? 'feedback-like' : 'feedback-dislike',
          importance: liked ? 7 : 8,
          boost: true,
          extraKeywords: p + ' ' + a
        });
        return;
      }
    }

    // Fallback nếu không gọi được AI
    if (liked) {
      addNode(
        `Người dùng THÍCH câu trả lời cho: "${p.slice(0, 140)}". Hãy giữ phong cách và cách trình bày tương tự cho các câu hỏi liên quan.`,
        { category: 'feedback-like', importance: 7, boost: true, extraKeywords: p + ' ' + a }
      );
    } else {
      addNode(
        `Người dùng KHÔNG THÍCH câu trả lời cho: "${p.slice(0, 140)}". Hãy tránh cách trả lời này, thay đổi cách trình bày hoặc hỏi lại nếu chưa rõ.`,
        { category: 'feedback-dislike', importance: 8, boost: true, extraKeywords: p + ' ' + a }
      );
    }
  } catch (e) {
    console.warn('recordFeedbackWithAI:', e);
  }
}

export function buildMemoryContext(q) {
  const nodes = loadNodes();
  if (!nodes.length) return '';

  const kw = extractKeywords(q || '');
  const scored = nodes.map(n => ({
    n,
    score: kw.filter(k => (n.keywords || []).includes(k)).length * (n.importance || 5)
  })).filter(x => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 5);

  let picked = scored.map(x => x.n);

  // Luôn ưu tiên kèm 1-2 memory về sở thích / feedback gần nhất nếu chưa có
  const hasSpecial = picked.some(n => ['interest', 'feedback-like', 'feedback-dislike'].includes(n.category));
  if (!hasSpecial) {
    const specials = nodes
      .filter(n => ['interest', 'feedback-like', 'feedback-dislike'].includes(n.category))
      .slice(0, 2);
    picked = picked.concat(specials);
  }

  if (!picked.length) return '';
  return '\n\n=== NGỮ CẢNH BỘ NHỚ ===\n' +
    picked.map((n, i) => `${i + 1}. ${n.content}`).join('\n') +
    '\n(Dùng thông tin này nếu liên quan — đừng nhắc lại y nguyên.)';
}
