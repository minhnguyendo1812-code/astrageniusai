import { state, subscribe, emit, getActiveChat } from './state.js';
import { db, settings } from './storage.js';
import { createChat, openChat } from './chat.js';
import { uid, formatTime, debounce } from './utils.js';
import { ICONS } from './icons.js';

let fuse = null;

function buildFuse() {
  if (!window.Fuse) return;
  fuse = new window.Fuse(state.chats, {
    keys: ['title', 'messages.content'],
    threshold: 0.4
  });
}

export function renderSidebar() {
  const list = document.getElementById('sb-list');
  if (!list) return;
  list.innerHTML = '';

  // Filter
  let chats = state.chats.slice().sort((a, b) => (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt));
  if (state.searchQuery && fuse) {
    chats = fuse.search(state.searchQuery).map(r => r.item);
  }

  // Group by folder
  const byFolder = new Map();
  byFolder.set(null, []); // no folder
  state.folders.forEach(f => byFolder.set(f.id, []));
  chats.forEach(c => {
    const fid = c.folderId || null;
    if (!byFolder.has(fid)) byFolder.set(fid, []);
    byFolder.get(fid).push(c);
  });

  // Render folders
  state.folders.forEach(folder => {
    const items = byFolder.get(folder.id) || [];
    if (state.searchQuery && items.length === 0) return;
    const header = document.createElement('div');
    header.className = 'sb-folder-header';
    const expanded = state.expandedFolders[folder.id] !== false;
    header.innerHTML = `
      <div class="sb-folder-title">
        ${ICONS.chevron.replace('polyline', `polyline transform="${expanded ? '' : 'rotate(-90 12 12)'}"`)}
        ${ICONS.folder} ${folder.name}
      </div>
      <button class="sb-icon-btn danger" data-act="del-folder">${ICONS.trash}</button>
    `;
    header.onclick = (e) => {
      if (e.target.closest('[data-act="del-folder"]')) {
        if (!confirm(`Xoá thư mục "${folder.name}"? Chats sẽ không bị xoá.`)) return;
        state.folders = state.folders.filter(f => f.id !== folder.id);
        state.chats.forEach(c => { if (c.folderId === folder.id) c.folderId = null; });
        db.delete('folders', folder.id).catch(console.error);
        state.chats.forEach(c => db.put('chats', c).catch(console.error));
        emit('chats-changed');
        return;
      }
      state.expandedFolders[folder.id] = !expanded;
      renderSidebar();
    };
    list.appendChild(header);

    const chatsEl = document.createElement('div');
    chatsEl.className = 'sb-folder-chats';
    if (expanded) items.forEach(c => chatsEl.appendChild(renderChatItem(c)));
    list.appendChild(chatsEl);
  });

  // Unfiled chats
  const unfiled = byFolder.get(null) || [];
  unfiled.forEach(c => list.appendChild(renderChatItem(c)));

  if (state.chats.length === 0) {
    const empty = document.createElement('div');
    empty.style.cssText = 'text-align:center;color:var(--text-dim);font-size:12px;padding:20px 8px';
    empty.textContent = 'Chưa có cuộc trò chuyện nào.';
    list.appendChild(empty);
  }
}

function renderChatItem(chat) {
  const item = document.createElement('div');
  item.className = 'sb-item' + (state.activeChatId === chat.id ? ' active' : '');
  item.innerHTML = `
    <div class="sb-item-content">
      <div class="sb-item-title">${escapeText(chat.title)}</div>
      <div class="sb-item-meta">${chat.messages.length} tin · ${formatTime(chat.updatedAt || chat.createdAt)}</div>
    </div>
    <div class="sb-item-actions">
      <button class="sb-icon-btn" data-act="rename" title="Đổi tên">${ICONS.edit}</button>
      <button class="sb-icon-btn danger" data-act="delete" title="Xoá">${ICONS.trash}</button>
    </div>
  `;
  item.onclick = (e) => {
    if (e.target.closest('[data-act]')) return;
    openChat(chat.id);
    if (window.innerWidth <= 768) closeSidebar();
  };
  item.querySelector('[data-act="rename"]').onclick = () => {
    const name = prompt('Tên mới:', chat.title);
    if (!name) return;
    chat.title = name;
    db.put('chats', chat).catch(console.error);
    emit('chats-changed');
  };
  item.querySelector('[data-act="delete"]').onclick = () => {
    if (!confirm(`Xoá "${chat.title}"?`)) return;
    state.chats = state.chats.filter(c => c.id !== chat.id);
    db.delete('chats', chat.id).catch(console.error);
    if (state.activeChatId === chat.id) {
      state.activeChatId = state.chats[0]?.id || null;
      import('./chat.js').then(m => m.renderActiveChat());
    }
    emit('chats-changed');
  };
  return item;
}

function escapeText(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);
}

export function createFolder() {
  const name = prompt('Tên thư mục:');
  if (!name) return;
  const folder = { id: uid(), name, createdAt: Date.now() };
  state.folders.push(folder);
  db.put('folders', folder).catch(console.error);
  renderSidebar();
}

export function openSidebar() {
  state.sidebarOpen = true;
  const sb = document.getElementById('sidebar');
  sb.classList.remove('collapsed');
  if (window.innerWidth <= 768) {
    sb.classList.add('open');
    document.getElementById('sidebar-overlay').classList.add('show');
  }
}

export function closeSidebar() {
  state.sidebarOpen = false;
  const sb = document.getElementById('sidebar');
  if (window.innerWidth <= 768) {
    sb.classList.remove('open');
    document.getElementById('sidebar-overlay').classList.remove('show');
  } else {
    sb.classList.add('collapsed');
  }
}

export function toggleSidebar() {
  if (state.sidebarOpen) closeSidebar();
  else openSidebar();
}

export function exportData() {
  const data = {
    version: 1,
    exportedAt: Date.now(),
    chats: state.chats,
    folders: state.folders,
    settings: {
      theme: settings.get('theme', 'DARK'),
      mode: settings.get('mode', 'CHAT'),
      tone: settings.get('tone', 'humor'),
      muted: settings.get('muted', true)
    }
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `astra-genius-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function importData(file) {
  const text = await file.text();
  const data = JSON.parse(text);
  if (!data.chats || !Array.isArray(data.chats)) throw new Error('File không hợp lệ');
  // Clear and import
  await db.clear('chats');
  await db.clear('folders');
  state.chats = data.chats;
  state.folders = data.folders || [];
  for (const c of state.chats) await db.put('chats', c);
  for (const f of state.folders) await db.put('folders', f);
  emit('chats-changed');
}

export async function loadAllData() {
  const [chats, folders] = await Promise.all([db.getAll('chats'), db.getAll('folders')]);
  state.chats = chats.sort((a, b) => (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt));
  state.folders = folders;
  if (state.chats.length > 0 && !state.activeChatId) {
    state.activeChatId = state.chats[0].id;
  }
  buildFuse();
}

export function initSidebar() {
  subscribe('chats-changed', () => {
    buildFuse();
    renderSidebar();
  });
  subscribe('active-chat-changed', renderSidebar);

  const searchInput = document.getElementById('sb-search');
  if (searchInput) {
    searchInput.addEventListener('input', debounce((e) => {
      state.searchQuery = e.target.value;
      renderSidebar();
    }, 150));
  }
}
  const searchInput = document.getElementById('sb-search');
  if (searchInput) {
    const { debounce } = await import('./utils.js');
    searchInput.addEventListener('input', debounce((e) => {
      state.searchQuery = e.target.value;
      renderSidebar();
    }, 150));
  }
}
