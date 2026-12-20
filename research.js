// ============================================================
// 🌐 TỰ ĐỘNG TÌM KIẾM WEB (DuckDuckGo + Wikipedia)
// ============================================================

function jsonp(url, callbackName = 'ddgSearchCallback') {
  return new Promise((resolve, reject) => {
    const cb = callbackName + '_' + Date.now();
    window[cb] = function (data) {
      delete window[cb];
      const script = document.getElementById('ddg-script-' + cb);
      if (script) script.remove();
      resolve(data);
    };
    const script = document.createElement('script');
    script.id = 'ddg-script-' + cb;
    script.src = `${url}&callback=${cb}`;
    script.onerror = () => {
      delete window[cb];
      script.remove();
      reject(new Error('DuckDuckGo request failed'));
    };
    document.body.appendChild(script);
  });
}

async function searchDuckDuckGo(query) {
  try {
    const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`;
    const data = await jsonp(url);
    const parts = [];

    if (data.AbstractText) parts.push(data.AbstractText);
    if (data.AbstractSource) parts.push(`(Nguồn: ${data.AbstractSource})`);

    if (Array.isArray(data.RelatedTopics)) {
      data.RelatedTopics.slice(0, 3).forEach(t => {
        if (t.Text) parts.push(`- ${t.Text}`);
      });
    }

    return parts.join('\n');
  } catch (e) {
    return '';
  }
}

async function searchWikipedia(query) {
  try {
    // Tìm kiếm trang
    const searchUrl = `https://vi.wikipedia.org/w/api.php?action=query&format=json&list=search&srsearch=${encodeURIComponent(query)}&origin=*&srlimit=2`;
    const searchRes = await fetch(searchUrl);
    const searchData = await searchRes.json();
    const pages = searchData?.query?.search || [];
    if (!pages.length) return '';

    const results = [];
    for (const page of pages.slice(0, 2)) {
      try {
        const sumUrl = `https://vi.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(page.title)}`;
        const sumRes = await fetch(sumUrl);
        const sumData = await sumRes.json();
        if (sumData.extract) {
          results.push(`${sumData.title}: ${sumData.extract}`);
        }
      } catch {}
    }
    return results.join('\n');
  } catch (e) {
    return '';
  }
}

export async function webSearch(query) {
  const q = String(query || '').trim();
  if (!q || q.length < 3) return '';

  const [ddg, wiki] = await Promise.all([
    searchDuckDuckGo(q),
    searchWikipedia(q)
  ]);

  const parts = [];
  if (ddg) parts.push(`[DuckDuckGo]\n${ddg}`);
  if (wiki) parts.push(`[Wikipedia]\n${wiki}`);

  return parts.join('\n\n');
}
