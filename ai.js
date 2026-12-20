import { AI_ENDPOINT } from './config.js';

export async function streamChat({ messages, signal, onDelta, onDone, onError }) {
  try {
    const res = await fetch(AI_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'openai', messages, stream: true }),
      signal
    });

    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    if (!res.body) throw new Error('No response body');

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buf = '';
    let fullText = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      const lines = buf.split('\n');
      buf = lines.pop() || '';
      for (const line of lines) {
        if (!line.startsWith('data:')) continue;
        const data = line.slice(5).trim();
        if (data === '[DONE]') { onDone?.(fullText); return; }
        try {
          const json = JSON.parse(data);
          const delta = json.choices?.[0]?.delta?.content || '';
          if (delta) {
            fullText += delta;
            onDelta?.(delta, fullText);
          }
        } catch { /* skip malformed */ }
      }
    }
    onDone?.(fullText);
  } catch (err) {
    if (err.name === 'AbortError') { onDone?.(''); return; }
    onError?.(err);
  }
}