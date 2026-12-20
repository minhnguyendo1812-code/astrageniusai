import { state, subscribe, emit, getActiveChat } from './state.js';
import { db, settings } from './storage.js';
import { uid, normalizeText, formatTime, debounce, esc } from './utils.js';
import { ICONS } from './icons.js';

let fuse = null;

function buildFuse() {
  if (!window.Fuse) return;
  fuse = new window.Fuse(state.chats, { keys: ['title', 'messages.content'], threshold: 0.4 });
}

export function renderSidebar() {
  const list = document.getElementById('sb-list');
  if (!list) return;
  list.innerHTML = '';

  let chats = state.chats.slice().sort((a, b) => (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt));
  if (state.searchQuery && fuse) {
    chats = fuse.search(state.searchQuery).map(r => r.item);
  }

  const byF = new Map([[null, []]]);
  state.folders.forEach(f => byF.set(f.id, []));
  chats.forEach(c => {
    const k = c.folderId || null;
    if (!byF.has(k)) byF.set(k, []);
    byF.get(k).push(c);
  });

  state.folders.forEach(f => {
    const items = byF.get(f.id) || [];
    if (state.searchQuery && items.length === 0) return;
    const h = document.createElement('div');
    h.className = 'sb-folder-header';
    const exp = state.expandedFolders[f.id] !== false;
    h.innerHTML = `<div class="sb-folder-title">${ICONS.folder} ${esc(f.name)}</div><button class="sb-icon-btn danger">${ICONS.trash}</button>`;
    h.onclick = e => {
      if (e.target.closest('button')) {
        if (confirm('Xoá thư mục?')) {
          state.folders = state.folders.filter(x => x.id !== f.id);
          state.chats.forEach(c => { if (c.folderId === f.id) c.folderId = null; });
          db.del('folders', f.id).catch(console.error);
          state.chats.forEach(c => db.put('chats', c).catch(console.error));
          emit('chats-changed');
        }
        return;
      }
      state.expandedFolders[f.id] = !exp;
      renderSidebar();
    };
    list.appendChild(h);
    if (exp) {
      const d = document.createElement('div');
      d.className = 'sb-folder-chats';
      items.forEach(c => d.appendChild(renderChatItem(c)));
      list.appendChild(d);
    }
  });

  (byF.get(null) || []).forEach(c => list.appendChild(renderChatItem(c)));

  if (!state.chats.length) {
    const e = document.createElement('div');
    e.style.cssText = 'text-align:center;color:var(--text-dim);font-size:12px;padding:20px';
    e.textContent = 'Chưa có cuộc trò chuyện nào.';
    list.appendChild(e);
  }
}

function renderChatItem(c) {
  const d = document.createElement('div');
  d.className = 'sb-item' + (state.activeChatId === c.id ? ' active' : '');
  d.innerHTML = `<div class="sb-item-content"><div class="sb-item-title">${esc(c.title)}</div><div class="sb-item-meta">${c.messages.length} tin · ${formatTime(c.updatedAt)}</div></div><div class="sb-item-actions"><button class="sb-icon-btn" data-r>${ICONS.edit}</button><button class="sb-icon-btn danger" data-d>${ICONS.trash}</button></div>`;
  d.onclick = e => {
    if (e.target.closest('button')) return;
    emit('request-open-chat', c.id);
    if (window.innerWidth <= 768) closeSidebar();
  };
  d.querySelector('[data-r]').onclick = () => {
    const n = prompt('Tên mới:', c.title);
    if (n) { c.title = normalizeText(n); db.put('chats', c); emit('chats-changed'); }
  };
  d.querySelector('[data-d]').onclick = () => {
    if (confirm('Xoá chat?')) {
      state.chats = state.chats.filter(x => x.id !== c.id);
      db.del('chats', c.id).catch(console.error);
      if (state.activeChatId === c.id) {
        state.activeChatId = state.chats[0]?.id || null;
        emit('request-open-chat', state.activeChatId);
      }
      emit('chats-changed');
    }
  };
  return d;
}

export function toggleSidebar() {
  const sb = document.getElementById('sidebar'), ov = document.getElementById('sidebar-overlay');
  if (window.innerWidth <= 768) {
    const open = sb.classList.toggle('open');
    ov.classList.toggle('show', open);
    state.sidebarOpen = open;
  } else {
    const col = sb.classList.toggle('collapsed');
    state.sidebarOpen = !col;
  }
}

export function closeSidebar() {
  document.getElementById('sidebar')?.classList.remove('open');
  document.getElementById('sidebar-overlay')?.classList.remove('show');
  if (window.innerWidth > 768) document.getElementById('sidebar')?.classList.add('collapsed');
  state.sidebarOpen = false;
}

export async function loadAllData() {
  const [chats, folders] = await Promise.all([db.getAll('chats'), db.getAll('folders')]);
  state.chats = chats.sort((a, b) => (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt));
  state.folders = folders;
  if (state.chats.length && !state.activeChatId) state.activeChatId = state.chats[0].id;
  buildFuse();
}

export function initSidebar() {
  subscribe('chats-changed', () => { buildFuse(); renderSidebar(); });
  subscribe('active-chat-changed', renderSidebar);

  document.getElementById('btn-new-chat')?.addEventListener('click', () => {
    emit('request-new-chat');
    if (window.innerWidth <= 768) closeSidebar();
  });
  document.getElementById('btn-new-chat-2')?.addEventListener('click', () => {
    emit('request-new-chat');
    if (window.innerWidth <= 768) closeSidebar();
  });

  document.getElementById('btn-new-folder').onclick = () => {
    const n = prompt('Tên thư mục:');
    if (!n) return;
    const f = { id: uid(), name: normalizeText(n), createdAt: Date.now() };
    state.folders.push(f);
    db.put('folders', f).catch(console.error);
    renderSidebar();
  };

  const searchInput = document.getElementById('sb-search');
  if (searchInput) {
    searchInput.addEventListener('input', debounce(e => {
      state.searchQuery = normalizeText(e.target.value);
      renderSidebar();
    }, 150));
  }

  document.getElementById('btn-export').onclick = () => {
    const data = { version: 1, exportedAt: Date.now(), chats: state.chats, folders: state.folders, settings: { theme: state.theme, mode: state.mode, tone: state.tone, muted: state.muted } };
    const bl = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const u = URL.createObjectURL(bl);
    const a = document.createElement('a');
    a.href = u; a.download = `astra-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click();
    URL.revokeObjectURL(u);
  };

  document.getElementById('import-file').onchange = async e => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const d = JSON.parse(await f.text());
      state.chats = d.chats || [];
      state.folders = d.folders || [];
      await db.clear('chats');
      await db.clear('folders');
      for (const c of state.chats) await db.put('chats', c);
      for (const x of state.folders) await db.put('folders', x);
      emit('chats-changed');
      alert('Import xong!');
    } catch (err) { alert('Lỗi: ' + err.message); }
    e.target.value = '';
  };
}
