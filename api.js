module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-key-index');

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const rawKeys = process.env.GROQ_API_KEYS || process.env.GROQ_API_KEY || '';
  const keys = rawKeys.split(',').map(k => k.trim()).filter(Boolean);

  if (!keys.length) {
    return res.status(500).json({ error: 'Chưa cấu hình GROQ_API_KEYS trong Environment Variables.' });
  }

  const keyIndex = parseInt(req.headers['x-key-index'] || '0', 10) || 0;
  const safeIndex = ((keyIndex % keys.length) + keys.length) % keys.length;
  const key = keys[safeIndex];

  let body;
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  } catch {
    return res.status(400).json({ error: 'Body không phải JSON hợp lệ' });
  }

  try {
    const upstream = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${key}`
      },
      body: JSON.stringify(body)
    });

    res.status(upstream.status);
    res.setHeader('Content-Type', upstream.headers.get('content-type') || 'application/json');

    if (upstream.body) {
      const reader = upstream.body.getReader();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        res.write(Buffer.from(value));
      }
      res.end();
    } else {
      res.send(await upstream.text());
    }
  } catch (e) {
    res.status(502).json({ error: 'Proxy error: ' + (e.message || e) });
  }
};
