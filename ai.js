// ai.js — Gọi proxy /api/groq thay vì gọi thẳng Groq
const KEY_INDEX_STORE = 'tm_groq_key_index';
const KEY_COOLDOWN_STORE = 'tm_groq_key_cooldown';
const PROXY_ENDPOINT = '/api/groq'; // Vercel Function

// Các model mặc định — có thể giữ trong config.js
const GROQ_MODELS = [
  'llama-3.3-70b-versatile',
  'llama-3.1-8b-instant',
  'gemma2-9b-it',
];
const GROQ_VISION_MODELS = [
  'meta-llama/llama-4-scout-17b-16e-instruct',
];

function hashStr(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h) ^ str.charCodeAt(i);
  return (h >>> 0).toString(36);
}

function loadCooldowns() {
  try { return JSON.parse(localStorage.getItem(KEY_COOLDOWN_STORE) || '{}'); }
  catch { return {}; }
}
function saveCooldowns(m) {
  try { localStorage.setItem(KEY_COOLDOWN_STORE, JSON.stringify(m)); } catch {}
}
function isKeyCoolingDown(idx) {
  const m = loadCooldowns();
  const until = m[idx] || 0;
  if (until && Date.now() > until) {
    delete m[idx];
    saveCooldowns(m);
    return false;
  }
  return until > Date.now();
}
function markKeyCooldown(idx, ms) {
  const m = loadCooldowns();
  m[idx] = Date.now() + ms;
  saveCooldowns(m);
}

function getStartIndex(maxKeys) {
  try {
    const v = parseInt(localStorage.getItem(KEY_INDEX_STORE) || '0', 10);
    return Number.isFinite(v) ? ((v % maxKeys) + maxKeys) % maxKeys : 0;
  } catch { return 0; }
}
function setCurrentKeyIndex(idx) {
  try { localStorage.setItem(KEY_INDEX_STORE, String(idx)); } catch {}
}

function isQuotaOrAuthError(status, text) {
  if ([401, 403, 429].includes(status)) return true;
  if (/rate_limit_exceeded|quota|exceeded|invalid_api_key|deactivated|expired/i.test(text)) return true;
  return false;
}

function hasImageMessage(messages) {
  for (const m of messages || []) {
    if (Array.isArray(m?.content)) {
      if (m.content.some(p => p && p.type === 'image_url')) return true;
    }
  }
  return false;
}

// Nếu model không nhận ảnh -> đổi ảnh thành ghi chú text
function flattenImageMessages(messages) {
  return (messages || []).map(m => {
    if (!Array.isArray(m?.content)) return m;
    const texts = [];
    for (const part of m.content) {
      if (!part) continue;
      if (part.type === 'text' && part.text) texts.push(part.text);
      else if (part.type === 'image_url') texts.push('[Người dùng gửi ảnh nhưng model này không xem ảnh được]');
    }
    return { ...m, content: texts.join('\n') };
  });
}

async function parseGroqStream(res, onDelta, onDone) {
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = '';
  let full = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buf += dec.decode(value, { stream: true });
    const lines = buf.split('\n');
    buf = lines.pop() || '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data:')) continue;
      const data = trimmed.slice(5).trim();
      if (!data || data === '[DONE]') continue;

      try {
        const j = JSON.parse(data);
        if (j.error) throw new Error(j.error.message || JSON.stringify(j.error));
        const delta = j.choices?.[0]?.delta?.content || '';
        if (delta) { full += delta; onDelta?.(delta, full); }
      } catch {}
    }
  }
  onDone?.(full);
}

export async function streamChat({ messages, signal, onDelta, onDone, onError }) {
  const withImage = hasImageMessage(messages);
  const modelPlan = withImage
    ? [...GROQ_VISION_MODELS, ...GROQ_MODELS]
    : [...GROQ_MODELS];

  // Số key tối đa có thể có (frontend không biết chính xác, tạm thử tối đa 10)
  const MAX_KEYS = 10;
  const startIdx = getStartIndex(MAX_KEYS);
  const errs = [];

  for (let attempt = 0; attempt < MAX_KEYS; attempt++) {
    const keyIdx = (startIdx + attempt) % MAX_KEYS;
    if (isKeyCoolingDown(keyIdx)) continue;

    for (let mi = 0; mi < modelPlan.length; mi++) {
      const model = modelPlan[mi];
      const isVision = GROQ_VISION_MODELS.includes(model);
      const payloadMessages = (withImage && !isVision)
        ? flattenImageMessages(messages)
        : messages;

      const body = { model, messages: payloadMessages, stream: true, temperature: 0.7 };

      try {
        const res = await fetch(PROXY_ENDPOINT, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-key-index': String(keyIdx)
          },
          body: JSON.stringify(body),
          signal
        });

        if (!res.ok) {
          const errText = await res.text().catch(() => '');
          errs.push(`key#${keyIdx} ${model} HTTP ${res.status}: ${errText.slice(0, 120)}`);

          if (isQuotaOrAuthError(res.status, errText)) {
            markKeyCooldown(keyIdx, 10 * 60 * 1000);
            break; // thử key kế tiếp
          }
          if (res.status === 404 || res.status === 400) continue; // thử model khác
          continue;
        }

        setCurrentKeyIndex(keyIdx);
        await parseGroqStream(res, onDelta, onDone);
        return;
      } catch (e) {
        if (e.name === 'AbortError') { onDone?.(''); return; }
        errs.push(`key#${keyIdx} ${model}: ${e.message}`);
        continue;
      }
    }
  }

  onError?.(new Error(
    'Tất cả key/model Groq đều thất bại. Chi tiết: ' + errs.slice(-3).join(' | ')
  ));
}

// Dùng cho memory (gọi ẩn, không stream)
export async function generateTextHidden(messages, maxTokens = 60) {
  const MAX_KEYS = 10;
  const startIdx = getStartIndex(MAX_KEYS);

  for (let attempt = 0; attempt < MAX_KEYS; attempt++) {
    const keyIdx = (startIdx + attempt) % MAX_KEYS;
    if (isKeyCoolingDown(keyIdx)) continue;

    for (const model of GROQ_MODELS) {
      try {
        const res = await fetch(PROXY_ENDPOINT, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-key-index': String(keyIdx)
          },
          body: JSON.stringify({
            model,
            messages,
            stream: false,
            temperature: 0.3,
            max_tokens: maxTokens
          })
        });

        if (!res.ok) {
          const errText = await res.text().catch(() => '');
          if (isQuotaOrAuthError(res.status, errText)) {
            markKeyCooldown(keyIdx, 10 * 60 * 1000);
            break;
          }
          continue;
        }

        const data = await res.json();
        const text = data.choices?.[0]?.message?.content || '';
        if (text && text.trim()) {
          setCurrentKeyIndex(keyIdx);
          return text.trim();
        }
      } catch {
        continue;
      }
    }
  }
  return null;
}
