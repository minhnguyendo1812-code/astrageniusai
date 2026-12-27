import { GEMINI_API_KEYS, GEMINI_MODELS } from './config.js';

const KEY_INDEX_STORE = 'tm_gemini_key_index';
const KEY_COOLDOWN_STORE = 'tm_gemini_key_cooldown';

// ============================================================
// TIỆN ÍCH XOAY VÒNG KEY
// ============================================================
function hashStr(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h) ^ str.charCodeAt(i);
  return (h >>> 0).toString(36);
}

function keyId(key) {
  return hashStr(key);
}

function loadCooldowns() {
  try { return JSON.parse(localStorage.getItem(KEY_COOLDOWN_STORE) || '{}'); }
  catch { return {}; }
}

function saveCooldowns(map) {
  try { localStorage.setItem(KEY_COOLDOWN_STORE, JSON.stringify(map)); } catch {}
}

function markKeyCooldown(key, ms) {
  const map = loadCooldowns();
  map[keyId(key)] = Date.now() + ms;
  saveCooldowns(map);
}

function clearKeyCooldown(key) {
  const map = loadCooldowns();
  delete map[keyId(key)];
  saveCooldowns(map);
}

function isKeyCoolingDown(key) {
  const map = loadCooldowns();
  const until = map[keyId(key)] || 0;
  if (until && Date.now() > until) {
    delete map[keyId(key)];
    saveCooldowns(map);
    return false;
  }
  return until > Date.now();
}

export function getGeminiKeys() {
  return (GEMINI_API_KEYS || [])
    .map(k => String(k || '').trim())
    .filter(k => k && !k.includes('DAN_KEY_GEMINI'));
}

function getCurrentKeyIndex(len) {
  try {
    const v = parseInt(localStorage.getItem(KEY_INDEX_STORE) || '0', 10);
    return Number.isFinite(v) ? ((v % len) + len) % len : 0;
  } catch { return 0; }
}

function setCurrentKey(key) {
  const keys = getGeminiKeys();
  const idx = keys.indexOf(key);
  if (idx >= 0) {
    try { localStorage.setItem(KEY_INDEX_STORE, String(idx)); } catch {}
  }
}

function isQuotaError(status, text) {
  if (status === 429) return true;
  if (status === 403 && /quota|permission|billing|exceeded/i.test(text)) return true;
  if (status === 400 && /API_KEY_INVALID|invalid api key/i.test(text)) return true;
  if (/RESOURCE_EXHAUSTED|exceeded your current quota|quota exceeded/i.test(text)) return true;
  return false;
}

// ============================================================
// CHUYỂN ĐỔI MESSAGES (OpenAI style) → GEMINI FORMAT
// ============================================================
function splitDataUrl(url) {
  const m = /^data:([^;]+);base64,(.+)$/i.exec(String(url || ''));
  if (m) return { mimeType: m[1], data: m[2] };
  return { mimeType: 'image/jpeg', data: '' };
}

function convertMessages(apiMsgs) {
  let systemText = '';
  const contents = [];

  for (const m of apiMsgs || []) {
    if (!m) continue;

    if (m.role === 'system') {
      const txt = typeof m.content === 'string' ? m.content : '';
      if (txt) systemText += (systemText ? '\n\n' : '') + txt;
      continue;
    }

    const role = m.role === 'assistant' ? 'model' : 'user';
    const parts = [];

    if (Array.isArray(m.content)) {
      for (const part of m.content) {
        if (!part) continue;
        if (part.type === 'text' && part.text) {
          parts.push({ text: String(part.text) });
        } else if (part.type === 'image_url' && part.image_url?.url) {
          const { mimeType, data } = splitDataUrl(part.image_url.url);
          if (data) parts.push({ inlineData: { mimeType, data } });
        }
      }
    } else if (typeof m.content === 'string' && m.content) {
      parts.push({ text: m.content });
    }

    if (parts.length) contents.push({ role, parts });
  }

  return { systemText, contents };
}

function buildGeminiBody({ systemText, contents, temperature = 0.7, maxTokens }) {
  const body = { contents };
  if (systemText) body.systemInstruction = { parts: [{ text: systemText }] };
  const cfg = {};
  if (typeof temperature === 'number') cfg.temperature = temperature;
  if (maxTokens) cfg.maxOutputTokens = maxTokens;
  if (Object.keys(cfg).length) body.generationConfig = cfg;
  return body;
}

function extractTextFromResponseJson(j) {
  const cand = j?.candidates?.[0];
  const parts = cand?.content?.parts || [];
  let text = '';
  for (const p of parts) {
    if (p && !p.thought && typeof p.text === 'string') text += p.text;
  }
  return text;
}

// ============================================================
// STREAM CHAT (dùng trong chat.js)
// ============================================================
async function parseGeminiStream(res, onDelta, onDone) {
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
      if (!line.startsWith('data:')) continue;
      const data = line.slice(5).trim();
      if (!data || data === '[DONE]') continue;

      try {
        const j = JSON.parse(data);

        if (j.promptFeedback?.blockReason) {
          throw new Error('Gemini từ chối nội dung: ' + j.promptFeedback.blockReason);
        }

        const chunk = extractTextFromResponseJson(j);
        if (chunk) {
          full += chunk;
          onDelta?.(chunk, full);
        }
      } catch (e) {
        if (e.message && e.message.includes('Gemini từ chối')) throw e;
      }
    }
  }

  onDone?.(full);
}

export async function streamChat({ messages, signal, onDelta, onDone, onError }) {
  const { systemText, contents } = convertMessages(messages);
  if (!contents.length) {
    onError?.(new Error('Không có nội dung để gửi'));
    return;
  }

  const keys = getGeminiKeys();
  if (!keys.length) {
    onError?.(new Error('Chưa có API Key Gemini nào! Mở config.js và dán key vào mảng GEMINI_API_KEYS.'));
    return;
  }

  const startIdx = getCurrentKeyIndex(keys.length);
  const errs = [];

  for (let i = 0; i < keys.length; i++) {
    const key = keys[(startIdx + i) % keys.length];
    if (isKeyCoolingDown(key)) continue;

    for (const model of GEMINI_MODELS) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse&key=${encodeURIComponent(key)}`;
      const body = buildGeminiBody({ systemText, contents, temperature: 0.7 });

      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
          signal
        });

        if (!res.ok) {
          const errText = await res.text().catch(() => '');
          errs.push(`${model} [${key.slice(0, 6)}…] HTTP ${res.status}: ${errText.slice(0, 140)}`);

          if (isQuotaError(res.status, errText)) {
            markKeyCooldown(key, 15 * 60 * 1000); // nghỉ 15 phút
            break; // sang key kế tiếp
          }
          if (res.status === 404) continue; // model không tồn tại -> thử model khác
          if (res.status === 400) continue; // lỗi tham số -> thử model khác
          break; // lỗi khác -> thử key kế tiếp
        }

        // Bắt đầu stream thành công
        setCurrentKey(key);
        clearKeyCooldown(key);

        await parseGeminiStream(res, onDelta, onDone);
        return;
      } catch (e) {
        if (e.name === 'AbortError') {
          onDone?.('');
          return;
        }
        errs.push(`${model} [${key.slice(0, 6)}…]: ${e.message}`);
        break; // lỗi mạng -> thử key kế tiếp
      }
    }
  }

  onError?.(new Error(
    'Tất cả API Key Gemini đều lỗi hoặc hết hạn mức. Chi tiết: ' +
    errs.slice(-3).join(' | ')
  ));
}

// ============================================================
// GỌI ẨN (KHÔNG STREAM) — DÙNG CHO MEMORY
// ============================================================
export async function generateTextHidden(messages, maxTokens = 60) {
  const { systemText, contents } = convertMessages(messages);
  if (!contents.length) return null;

  const keys = getGeminiKeys();
  if (!keys.length) return null;

  const startIdx = getCurrentKeyIndex(keys.length);

  for (let i = 0; i < keys.length; i++) {
    const key = keys[(startIdx + i) % keys.length];
    if (isKeyCoolingDown(key)) continue;

    for (const model of GEMINI_MODELS) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;
      const body = buildGeminiBody({ systemText, contents, temperature: 0.3, maxTokens });

      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        });

        if (!res.ok) {
          const errText = await res.text().catch(() => '');
          if (isQuotaError(res.status, errText)) {
            markKeyCooldown(key, 15 * 60 * 1000);
            break;
          }
          if (res.status === 404) continue;
          continue;
        }

        const data = await res.json();
        const text = extractTextFromResponseJson(data);
        if (text) {
          setCurrentKey(key);
          clearKeyCooldown(key);
          return String(text).trim();
        }
      } catch {
        continue;
      }
    }
  }

  return null;
}
