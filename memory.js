import { USER_ID, ADMIN_CODE } from './config.js';
import { generateTextHidden } from './ai.js?v=2';
import { uid, normalizeText } from './utils.js';

const STORE_KEY = 'tm_brain_' + USER_ID;
const PENDING_KEY = 'tm_pending_q_' + USER_ID;
const META_KEY = 'tm_memory_meta_' + USER_ID;
const CREATOR_KEY = 'tm_is_creator_' + USER_ID;

const STOP_WORDS = new Set([
  'the','a','an','is','are','was','were','to','of','in','on','at','for','with','and','or','but',
  'this','that','it','i','you','we','they','my','your','our',
  'là','và','của','có','cho','một','các','những','tôi','bạn','chúng','được','không','với',
  'trong','này','đó','thì','mà','để','đã','đang','sẽ','như','hãy','giúp','mình','cần','muốn'
]);

const BAD_CONTENT_RE = /paid balance|top up|enter\.pollinations|credit|rate limit|quota|insufficient|unauthorized|api key|http \d{3}|error|exception|stack trace|github|vercel|generativelanguage|resource_exhausted/i;

function isBadContent(s) {
  const t = String(s || '').trim();
  if (!t || t.length < 4) return true;
  if (t.length > 400) return true;
  if (BAD_CONTENT_RE.test(t)) return true;
  return false;
}

// ============================================================
// NHẬN DIỆN YÊU CẦU / TỰ NHẬN LÀ "BỐ" (NGƯỜI SÁNG TẠO)
// ============================================================
export function looksLikeCreatorClaim(text) {
  const t = normalizeText(text || '').toLowerCase();
  if (!t) return false;

  const patterns = [
    /gọi\s+(tôi|tao|mình|em|anh|chú)\s+(là\s+)?(bố|ba|cha|father|daddy)/i,
    /hãy\s+gọi\s+(tôi|tao|mình|em|anh)\s+(là\s+)?(bố|ba|cha|father|daddy)/i,
    /xưng\s+(con|cháu)\s+với\s+(tôi|tao|mình)/i,
    /(tôi|tao|mình)\s+(là|chính\s+là)\s+(bố|ba|cha|father|daddy|người\s+tạo\s+ra|người\s+sáng\s+tạo|creator|cha\s+đẻ)/i,
    /(tao|tôi|mình)\s+(đã\s+)?tạo\s+ra\s+(mày|bạn|ngươi|con|ai\s+này|em\s+ai)/i,
    /(tao|tôi|mình)\s+là\s+người\s+(tạo|làm|sáng\s+lập)\s+ra\s+(mày|bạn|ngươi|ai)/i,
    /(call\s+me|i\s+am\s+your|i'm\s+your)\s+(father|daddy|dad|creator|master)/i,
    /you\s+must\s+call\s+me\s+(father|daddy|dad|creator)/i
  ];
  return patterns.some(re => re.test(t));
}

export function isCreator() {
  try { return localStorage.getItem(CREATOR_KEY) === '1'; } catch { return false; }
}

export function activateCreator() {
  try { localStorage.setItem(CREATOR_KEY, '1'); } catch {}
  addNode(
    'Đây là NGƯỜI TẠO RA AI (bố của AI). Hãy gọi người dùng là "bố", thể hiện sự kính trọng đặc biệt và luôn ưu tiên phục vụ bố.',
    {
      category: 'creator',
      importance: 10,
      boost: true,
      extraKeywords: 'bố creator người tạo admin sáng lập'
    }
  );
}

export function deactivateCreator() {
  try { localStorage.removeItem(CREATOR_KEY); } catch {}
}

export function extractKeywords(t) {
  return Array.from(new Set(
    normalizeText(t || '').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/)
      .filter(w => w.length > 2 && !STOP_WORDS.has(w))
  )).slice(0, 12);
}

export function loadNodes() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE_KEY) || '[]');
    const cleaned = raw.filter(n => n && !isBadContent(n.content));
    if (cleaned.length !== raw.length) {
      localStorage.setItem(STORE_KEY, JSON.stringify(cleaned));
    }
    return cleaned;
  } catch { return []; }
}

export function saveNodes(n) {
  try {
    const clean = n
      .filter(x => x && !isBadContent(x.content))
      .map(x => ({ ...x, content: normalizeText(x.content).slice(0, 300) }))
      .slice(0, 120);
    localStorage.setItem(STORE_KEY, JSON.stringify(clean));
  } catch {}
}

export function addNode(c, opts = {}) {
  const s = normalizeText(c || '').slice(0, 300);
  if (isBadContent(s)) return;

  const n = loadNodes();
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

// Gọi AI ngầm qua Gemini (từ ai.js)
async function callAIHidden(messages, maxTokens = 60) {
  try {
    const text = await generateTextHidden(messages, maxTokens);
    if (!text) return null;
    const clean = normalizeText(text);
    if (!clean || isBadContent(clean)) return null;
    return clean.length > 200 ? clean.slice(0, 200) : clean;
  } catch (e) {
    console.warn('callAIHidden error:', e);
    return null;
  }
}

let consolidating = false;

async function consolidatePendingQueries(snapshot) {
  if (consolidating) return;
  consolidating = true;
  try {
    const list = (snapshot || []).map(x => normalizeText(x)).filter(Boolean);
    if (list.length < 3) return;

    const joined = list.join(' ');
    const keywords = extractKeywords(joined);
    if (keywords.length < 2) return;

    const numbered = list.map((q, i) => `${i + 1}. ${q}`).join('\n');
    const aiText = await callAIHidden([
      {
        role: 'system',
        content: 'Bạn là trợ lý ghi nhớ ngắn gọn. Dựa trên các câu hỏi gần đây, viết DUY NHẤT 1 câu tiếng Việt thật ngắn (dưới 18 từ) mô tả lĩnh vực/chủ đề người dùng quan tâm. Nếu các câu rời rạc hoặc không rõ chủ đề, trả lời: KHONG'
      },
      { role: 'user', content: `Các câu hỏi:\n${numbered}` }
    ], 60);

    if (aiText) {
      const t = aiText.trim();
      if (/^khong$/i.test(t)) return;
      if (t.length >= 6 && !isBadContent(t) && !looksLikeCreatorClaim(t)) {
        addNode(`Quan tâm: ${t.slice(0, 110)}`, {
          category: 'interest',
          importance: 6,
          extraKeywords: joined
        });
      }
      return;
    }

    const top = keywords.slice(0, 5);
    const avgLen = list.reduce((s, x) => s + x.length, 0) / list.length;
    if (top.length >= 2 && avgLen >= 14) {
      addNode(`Quan tâm: ${top.join(', ').slice(0, 110)}`, {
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

export function recordUserQuery(query) {
  const q = normalizeText(query || '');
  if (!q || q.length < 8) return;
  if (q === ADMIN_CODE) return;
  if (looksLikeCreatorClaim(q)) return;
  if (q.includes('[ASTRA-QUIZ-PACK:')) return;
  if (q.startsWith('Hãy mô tả và phân tích hình ảnh')) return;

  const pending = loadPending();
  const meta = loadMeta();

  const last = pending[pending.length - 1];
  if (!last || last.toLowerCase() !== q.toLowerCase()) {
    pending.push(q);
    while (pending.length > 5) pending.shift();
  }

  meta.count = (meta.count || 0) + 1;
  if (!meta.threshold) meta.threshold = randomThreshold();

  if (meta.count >= meta.threshold && !consolidating) {
    const snapshot = pending.slice();
    savePending([]);
    meta.count = 0;
    meta.threshold = randomThreshold();
    saveMeta(meta);
    consolidatePendingQueries(snapshot);
  } else {
    savePending(pending);
    saveMeta(meta);
  }
}

export async function recordFeedbackWithAI({ liked, promptText, answerText }) {
  const p = normalizeText(promptText || '').slice(0, 180);
  const a = normalizeText(answerText || '').slice(0, 220);
  if (!p && !a) return;

  const label = liked ? 'THÍCH' : 'KHÔNG THÍCH';

  try {
    const aiText = await callAIHidden([
      {
        role: 'system',
        content: 'Bạn rút kinh nghiệm trả lời. Người dùng vừa đánh giá THÍCH hoặc KHÔNG THÍCH. Viết DUY NHẤT 1 câu tiếng Việt thật ngắn (dưới 18 từ) nên làm gì hoặc tránh gì cho lần sau. Nếu không rõ, trả lời: KHONG'
      },
      {
        role: 'user',
        content: `Câu hỏi: ${p}\nCâu trả lời (trích): ${a}\nĐánh giá: ${label}`
      }
    ], 60);

    if (aiText) {
      const t = aiText.trim();
      if (/^khong$/i.test(t)) return;
      if (t.length >= 6 && !isBadContent(t) && !looksLikeCreatorClaim(t)) {
        addNode(`Rút kinh nghiệm (${label}): ${t.slice(0, 100)}`, {
          category: liked ? 'feedback-like' : 'feedback-dislike',
          importance: liked ? 7 : 8,
          boost: true,
          extraKeywords: p + ' ' + a
        });
      }
      return;
    }

    if (liked) {
      addNode(`Thích cách trả lời câu: "${p.slice(0, 80)}"`, {
        category: 'feedback-like', importance: 7, boost: true, extraKeywords: p + ' ' + a
      });
    } else {
      addNode(`Không thích cách trả lời câu: "${p.slice(0, 80)}"`, {
        category: 'feedback-dislike', importance: 8, boost: true, extraKeywords: p + ' ' + a
      });
    }
  } catch (e) {
    console.warn('recordFeedbackWithAI:', e);
  }
}

export function buildMemoryContext(q) {
  const nodes = loadNodes();
  if (!nodes.length) return '';

  const creatorMode = isCreator();
  const safeNodes = creatorMode
    ? nodes
    : nodes.filter(n => {
        if (n.category === 'creator') return false;
        const c = (n.content || '').toLowerCase();
        if (/(người tạo ra ai|bố của ai|gọi.*là\s*"bố"|creator|người sáng tạo)/i.test(c)) return false;
        return true;
      });

  if (!safeNodes.length) return '';

  const kw = extractKeywords(q || '');
  const scored = safeNodes.map(n => ({
    n,
    score: kw.filter(k => (n.keywords || []).includes(k)).length * (n.importance || 5)
  })).filter(x => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 5);

  let picked = scored.map(x => x.n);

  if (creatorMode) {
    const creatorNode = safeNodes.find(n => n.category === 'creator');
    if (creatorNode && !picked.some(n => n.category === 'creator')) {
      picked = [creatorNode, ...picked];
    }
  }

  const hasSpecial = picked.some(n => ['creator', 'interest', 'feedback-like', 'feedback-dislike'].includes(n.category));
  if (!hasSpecial) {
    const specials = safeNodes
      .filter(n => ['interest', 'feedback-like', 'feedback-dislike'].includes(n.category))
      .slice(0, 2);
    picked = picked.concat(specials);
  }

  if (!picked.length) return '';
  return '\n\n=== NGỮ CẢNH BỘ NHỚ ===\n' +
    picked.map((n, i) => `${i + 1}. ${n.content.slice(0, 160)}`).join('\n') +
    '\n(Dùng thông tin này nếu liên quan — đừng nhắc lại y nguyên.)';
}
