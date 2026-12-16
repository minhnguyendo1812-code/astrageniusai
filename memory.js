import { USER_ID } from './config.js';
import { settings } from './storage.js';

const MAX_NODES = 200;
const STORAGE_KEY = 'brain_v2_' + USER_ID;

const STOP_WORDS = new Set([
  'the','a','an','is','are','was','were','to','of','in','on','at','for','with','and','or','but',
  'this','that','it','i','you','we','they','my','your','our',
  'là','và','của','có','cho','một','các','những','tôi','bạn','chúng','được','không','với',
  'trong','này','đó','thì','mà','để','đã','đang','sẽ','như'
]);

export function extractKeywords(text) {
  const words = text.toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter(w => w.length > 2 && !STOP_WORDS.has(w));
  return Array.from(new Set(words)).slice(0, 12);
}

export function loadNodes() {
  try { return JSON.parse(localStorage.getItem('tm_' + STORAGE_KEY) || '[]'); }
  catch { return []; }
}

export function saveNodes(nodes) {
  try { localStorage.setItem('tm_' + STORAGE_KEY, JSON.stringify(nodes.slice(0, MAX_NODES))); }
  catch (e) { console.warn('Memory storage full:', e); }
}

export function addNode(content, options = {}) {
  const nodes = loadNodes();
  const trimmed = String(content || '').trim();
  if (trimmed.length < 4) return nodes;

  const existing = nodes.find(n => n.content.toLowerCase() === trimmed.toLowerCase());
  if (existing) {
    existing.importance = Math.min(10, (existing.importance || 5) + 1);
    existing.updatedAt = Date.now();
    saveNodes(nodes);
    return nodes;
  }

  const node = {
    id: 'm_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
    content: trimmed,
    keywords: options.keywords || extractKeywords(trimmed),
    category: options.category || 'general',
    importance: options.importance ?? 5,
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
  nodes.unshift(node);
  saveNodes(nodes);
  return nodes;
}

export function getRelevantMemory(query, limit = 5) {
  const nodes = loadNodes();
  if (!nodes.length) return [];
  const qkw = extractKeywords(query);
  if (!qkw.length) return [];
  const scored = nodes.map(n => ({
    node: n,
    score: qkw.filter(k => n.keywords.includes(k)).length * (n.importance || 5)
  })).filter(x => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
  return scored.map(x => x.node.content);
}

export function buildMemoryContext(query) {
  const relevant = getRelevantMemory(query);
  if (!relevant.length) return '';
  return '\n\n=== NGỮ CẢNH TỪ BỘ NHỚ ===\n' +
    relevant.map((c, i) => `${i + 1}. ${c}`).join('\n') +
    '\n(Dùng thông tin này nếu liên quan — đừng nhắc lại y nguyên.)';
}