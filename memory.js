import { USER_ID } from './config.js';
import { uid, normalizeText } from './utils.js';

const STOP_WORDS = new Set([
  'the','a','an','is','are','was','were','to','of','in','on','at','for','with','and','or','but',
  'this','that','it','i','you','we','they','my','your','our',
  'là','và','của','có','cho','một','các','những','tôi','bạn','chúng','được','không','với',
  'trong','này','đó','thì','mà','để','đã','đang','sẽ','như'
]);

export function extractKeywords(t) {
  return Array.from(new Set(
    normalizeText(t || '').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/)
      .filter(w => w.length > 2 && !STOP_WORDS.has(w))
  )).slice(0, 12);
}

export function loadNodes() {
  try { return JSON.parse(localStorage.getItem('tm_brain_' + USER_ID) || '[]'); }
  catch { return []; }
}

export function saveNodes(n) {
  try { localStorage.setItem('tm_brain_' + USER_ID, JSON.stringify(n.slice(0, 200))); }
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

export function buildMemoryContext(q) {
  const nodes = loadNodes();
  const kw = extractKeywords(q || '');
  if (!nodes.length || !kw.length) return '';
  const rel = nodes.map(n => ({
    n,
    score: kw.filter(k => (n.keywords || []).includes(k)).length * (n.importance || 5)
  })).filter(x => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 5);
  if (!rel.length) return '';
  return '\n\n=== NGỮ CẢNH BỘ NHỚ ===\n' + rel.map((x, i) => `${i + 1}. ${x.n.content}`).join('\n');
}
