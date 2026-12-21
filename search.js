// ============================================================
// 🌐 TỰ ĐỘNG TÌM KIẾM WEB (Wikipedia VI/EN + DuckDuckGo)
// ============================================================

async function searchWikipedia(query) {
  try {
    const url = `https://vi.wikipedia.org/w/api.php?action=query&format=json&list=search&srsearch=${encodeURIComponent(query)}&origin=*&srlimit=2`;
    const res = await fetch(url);
    if (!res.ok) return '';
    const data = await res.json();
    const pages = data?.query?.search || [];
    const out = [];
    for (const p of pages.slice(0, 2)) {
      try {
        const sUrl = `https://vi.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(p.title)}`;
        const sRes = await fetch(sUrl);
        if (!sRes.ok) continue;
        const sData = await sRes.json();
        if (sData.extract) out.push(`${sData.title}: ${sData.extract}`);
      } catch {}
    }
    return out.join('\n');
  } catch {
    return '';
  }
}

async function searchWikipediaEN(query) {
  try {
    const url = `https://en.wikipedia.org/w/api.php?action=query&format=json&list=search&srsearch=${encodeURIComponent(query)}&origin=*&srlimit=1`;
    const res = await fetch(url);
    if (!res.ok) return '';
    const data = await res.json();
    const p = data?.query?.search?.[0];
    if (!p) return '';
    const sRes = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(p.title)}`);
    if (!sRes.ok) return '';
    const sData = await sRes.json();
    return sData.extract ? `${sData.title}: ${sData.extract}` : '';
  } catch {
    return '';
  }
}

async function searchDuckDuckGo(query) {
  try {
    const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`;
    const res = await fetch(url);
    if (!res.ok) return '';
    const data = await res.json();
    const parts = [];
    if (data.AbstractText) parts.push(data.AbstractText + (data.AbstractSource ? ` (${data.AbstractSource})` : ''));
    if (Array.isArray(data.RelatedTopics)) {
      data.RelatedTopics.slice(0, 3).forEach(t => {
        if (t.Text) parts.push('- ' + t.Text);
      });
    }
    return parts.join('\n');
  } catch {
    return '';
  }
}

export async function webSearch(query) {
  const q = String(query || '').trim();
  if (!q || q.length < 3) return '';

  const [wikiVi, wikiEn, ddg] = await Promise.all([
    searchWikipedia(q),
    searchWikipediaEN(q),
    searchDuckDuckGo(q)
  ]);

  const parts = [];
  if (wikiVi) parts.push(`[Wikipedia VI]\n${wikiVi}`);
  if (wikiEn && wikiEn !== wikiVi) parts.push(`[Wikipedia EN]\n${wikiEn}`);
  if (ddg) parts.push(`[DuckDuckGo]\n${ddg}`);

  return parts.join('\n\n').slice(0, 3500);
}
