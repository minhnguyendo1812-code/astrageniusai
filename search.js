// ============================================================
// 🌐 TÌM KIẾM WEB (Wikipedia VI/EN 1-lần + DDG + proxy dự phòng)
// ============================================================

function cleanQuery(q) {
  return String(q || '')
    .replace(/https?:\/\/\S+/gi, ' ')
    .replace(/\b(tóm tắt|tiểu sử|trên wikipedia|wikipedia|cho mình|giúp mình|là gì|như thế nào|cách|hãy|bạn ơi|về)\b/gi, ' ')
    .replace(/[?!.,;:()"“”]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function fetchWithTimeout(url, ms = 8000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

async function fetchWikiAPI(lang, query) {
  // Gọi 1 lần: tìm trang + lấy đoạn mở đầu luôn
  const direct =
    `https://${lang}.wikipedia.org/w/api.php?action=query&format=json&origin=*` +
    `&generator=search&gsrsearch=${encodeURIComponent(query)}&gsrlimit=2` +
    `&prop=extracts&exintro=1&explaintext=1&exsentences=6`;

  let data = await fetchWithTimeout(direct, 8000);

  // Fallback qua proxy nếu gọi trực tiếp thất bại
  if (!data || !data.query) {
    const proxied =
      `https://api.allorigins.win/raw?url=${encodeURIComponent(
        `https://${lang}.wikipedia.org/w/api.php?action=query&format=json` +
        `&generator=search&gsrsearch=${encodeURIComponent(query)}&gsrlimit=2` +
        `&prop=extracts&exintro=1&explaintext=1&exsentences=6`
      )}`;
    data = await fetchWithTimeout(proxied, 9000);
  }

  const pages = data?.query?.pages ? Object.values(data.query.pages) : [];
  if (!pages.length) return '';

  return pages
    .filter(p => p.extract && p.extract.trim().length > 30)
    .slice(0, 2)
    .map(p => `• ${p.title}: ${p.extract.trim()}`)
    .join('\n');
}

async function searchDuckDuckGo(query) {
  const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`;
  const data = await fetchWithTimeout(url, 6000);
  if (!data) return '';
  const parts = [];
  if (data.AbstractText) {
    parts.push(data.AbstractText + (data.AbstractSource ? ` (${data.AbstractSource})` : ''));
  }
  if (Array.isArray(data.RelatedTopics)) {
    data.RelatedTopics.slice(0, 2).forEach(t => {
      if (t.Text) parts.push('- ' + t.Text);
    });
  }
  return parts.join('\n');
}

export async function webSearch(query) {
  const raw = String(query || '').trim();
  if (!raw || raw.length < 2) return '';

  const cleaned = cleanQuery(raw) || raw;

  const [wikiVi, wikiEn, ddg] = await Promise.all([
    fetchWikiAPI('vi', cleaned),
    fetchWikiAPI('en', cleaned),
    searchDuckDuckGo(cleaned)
  ]);

  const parts = [];
  if (wikiVi) parts.push(`[Wikipedia tiếng Việt]\n${wikiVi}`);
  if (wikiEn && wikiEn !== wikiVi) parts.push(`[Wikipedia English]\n${wikiEn}`);
  if (ddg) parts.push(`[DuckDuckGo]\n${ddg}`);

  return parts.join('\n\n').slice(0, 3500);
}
