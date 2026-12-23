export const state = {
  chats: [], folders: [], activeChatId: null,
  mode: 'CHAT', theme: 'DARK', muted: true, autoRead: false, tone: 'humor',
  streaming: false, abortController: null,
  expandedFolders: {}, searchQuery: '',
  activeTool: 'quiz', sidebarOpen: window.innerWidth > 768,
  selectedImageBase64: null, selectedImageLabel: '', isRecording: false,
  currentRun: null, isNearBottom: true
};

const listeners = new Map();
export function subscribe(ev, fn) {
  if (!listeners.has(ev)) listeners.set(ev, new Set());
  listeners.get(ev).add(fn);
  return () => listeners.get(ev)?.delete(fn);
}
export function emit(ev, p) {
  listeners.get(ev)?.forEach(fn => { try { fn(p); } catch (e) { console.error(e); } });
}
export function getActiveChat() {
  return state.chats.find(c => c.id === state.activeChatId) || null;
}
