import { THEMES } from './config.js';
import { state } from './state.js';
import { settings } from './storage.js';

export function applyTheme(key) {
  const t = THEMES[key] || THEMES.DARK;
  Object.entries(t.vars).forEach(([k, v]) => document.documentElement.style.setProperty(k, v));
  state.theme = key;
  settings.set('theme', key);
  initThemeMenu();
}

export function initThemeMenu() {
  const menu = document.getElementById('theme-menu');
  if (!menu) return;
  menu.innerHTML = '';
  Object.entries(THEMES).forEach(([key, t]) => {
    const item = document.createElement('div');
    item.className = 'theme-item' + (state.theme === key ? ' active' : '');
    item.innerHTML = `<span>${t.name}</span> ${state.theme === key ? '✓' : ''}`;
    item.addEventListener('click', () => applyTheme(key));
    menu.appendChild(item);
  });
}

export function initThemes() {
  const saved = settings.get('theme', 'DARK');
  applyTheme(saved);
}