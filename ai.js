import { AI_ENDPOINT, POLLINATIONS_API_KEY } from './config.js';

export async function streamChat({ messages, signal, onDelta, onDone, onError, hasImage }) {
  const key = (typeof POLLINATIONS_API_KEY === 'string') ? POLLINATIONS_API_KEY.trim() : '';
  if (!key || key.includes('THAY_KEY') || key.includes('DAN_API_KEY')) {
    onError?.(new Error('Chưa dán API Key thật! Hãy mở file config.js và dán key vào dòng POLLINATIONS_API_KEY.'));
    return;
  }

  const headers = { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key };
  const textModels = ['openai', 'openai-fast', 'openai-large', 'gemini', 'mistral'];
  const visionModels = ['openai', 'openai-large', 'gemini', 'claude-hybridspace', 'openai-fast'];
  const models = Array.from(new Set(hasImage ? [...visionModels, ...textModels] : textModels));

  let lastErr = null;
  for (const model of models) {
    try {
      const res = await fetch(AI_ENDPOINT, {
        method: 'POST',
        headers,
        body: JSON.stringify({ model, messages, stream: true, temperature: 0.7 }),
        signal
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        let msg = `HTTP ${res.status}`;
        if (res.status === 401 || res.status === 403) msg = 'API Key không hợp lệ hoặc chưa kích hoạt (' + res.status + ')';
        else if (res.status === 402) msg = 'Tài khoản hết credit / hạn mức API (' + res.status + ')';
        else if (errText) msg += ': ' + errText.slice(0, 160);
        lastErr = new Error(msg);
        if (res.status === 401 || res.status === 403 || res.status === 402) break;
        continue;
      }

      const ct = res.headers.get('content-type') || '';
      if (ct.includes('application/json')) {
        const data = await res.json();
        const text = data.choices?.[0]?.message?.content || data.choices?.[0]?.text || '';
        if (text) onDelta?.(text, text);
        onDone?.(text);
        return;
      }

      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = '', full = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split('\n');
        buf = lines.pop() || '';
        for (const line of lines) {
          if (!line.startsWith('data:')) continue;
          const data = line.slice(5).trim();
          if (data === '[DONE]') { onDone?.(full); return; }
          try {
            const j = JSON.parse(data);
            const d = j.choices?.[0]?.delta?.content || j.choices?.[0]?.message?.content || '';
            if (d) { full += d; onDelta?.(d, full); }
          } catch {}
        }
      }
      onDone?.(full);
      return;
    } catch (e) {
      if (e.name === 'AbortError') { onDone?.(''); return; }
      lastErr = e;
    }
  }
  onError?.(lastErr || new Error('Không kết nối được AI'));
}
