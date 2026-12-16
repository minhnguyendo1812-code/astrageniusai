// Centralized state + pub/sub
export const state = {
  chats: [],
  folders: [],
  activeChatId: null,
  mode: 'CHAT',
  theme: 'DARK',
  muted: true,
  tone: 'humor',
  streaming: false,
  streamingMsg: '',
  abortController: null,
  expandedFolders: {},
  searchQuery: '',
  toolsOpen: false,
  activeTool: 'prompt',
  sidebarOpen: window.innerWidth > 768,
  selectedImageBase64: null,
  selectedImageMime: null,
  lastUserPrompt: '',
  lastUserImage: null,
  isRecording: false,
  editingEssayBlock: null
};

const listeners = new Map();

export function subscribe(event, fn) {
  if (!listeners.has(event)) listeners.set(event, new Set());
  listeners.get(event).add(fn);
  return () => listeners.get(event)?.delete(fn);
}

export function emit(event, payload) {
  const set = listeners.get(event);
  if (!set) return;
  set.forEach(fn => {
    try { fn(payload); } catch (e) { console.error(e); }
  });
}

export function getActiveChat() {
  return state.chats.find(c => c.id === state.activeChatId) || null;
}