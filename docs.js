import { normalizeText, esc, showToast } from './utils.js';
import { openCodeRunner } from './code-runner.js';
import { openEssayEditor } from './essay.js';

// ============================================================
// CSS INJECT CHO LAUNCHER, VIEWER, PPTX, DOCX
// ============================================================
(function injectDocStyles() {
  if (document.getElementById('doc-extra-styles')) return;
  const style = document.createElement('style');
  style.id = 'doc-extra-styles';
  style.textContent = `
    /* ---------- LAUNCHER CHUNG ---------- */
    .doc-launcher {
      display: flex;
      align-items: center;
      gap: 12px;
      width: 100%;
      max-width: 580px;
      margin: 10px 0;
      padding: 12px 14px;
      border-radius: 14px;
      background: linear-gradient(135deg, rgba(255,255,255,0.065), rgba(255,255,255,0.02));
      border: 1px solid var(--border-2, rgba(255,255,255,0.18));
      color: var(--text, #e5e7eb);
      cursor: pointer;
      text-align: left;
      transition: transform 0.15s, box-shadow 0.2s, border-color 0.2s;
      box-shadow: 0 6px 20px -10px rgba(0,0,0,0.55);
    }
    .doc-launcher:hover {
      transform: translateY(-2px);
      border-color: var(--accent, #fbbf24);
      box-shadow: 0 10px 26px -10px rgba(251,191,36,0.45);
    }
    .doc-launcher:active { transform: scale(0.985); }

    .doc-launcher-icon {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 18px;
      font-weight: 800;
      color: #0f172a;
      flex-shrink: 0;
      background: linear-gradient(135deg, var(--accent, #fbbf24), var(--accent-2, #f472b6));
    }
    .doc-launcher-code .doc-launcher-icon { background: linear-gradient(135deg, #22d3ee, #3b82f6); color: #031525; }
    .doc-launcher-essay .doc-launcher-icon { background: linear-gradient(135deg, #f472b6, #fb7185); color: #350a1b; }
    .doc-launcher-docx .doc-launcher-icon { background: linear-gradient(135deg, #38bdf8, #2563eb); color: #ffffff; }
    .doc-launcher-pptx .doc-launcher-icon { background: linear-gradient(135deg, #fb923c, #ef4444); color: #ffffff; }

    .doc-launcher-body { flex: 1; min-width: 0; }
    .doc-launcher-title {
      font-size: 13.5px;
      font-weight: 800;
      color: var(--accent, #fbbf24);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .doc-launcher-code .doc-launcher-title { color: #67e8f9; }
    .doc-launcher-essay .doc-launcher-title { color: #f9a8d4; }
    .doc-launcher-docx .doc-launcher-title { color: #7dd3fc; }
    .doc-launcher-pptx .doc-launcher-title { color: #fdba74; }

    .doc-launcher-meta {
      font-size: 11.5px;
      color: var(--text-dim, #9ca3af);
      margin-top: 2px;
      line-height: 1.45;
    }
    .doc-launcher-right {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
    }
    .doc-direct-dl {
      padding: 7px 11px;
      border-radius: 9px;
      font-size: 12px;
      font-weight: 800;
      border: 1px solid rgba(251,191,36,0.55);
      background: rgba(251,191,36,0.15);
      color: var(--accent, #fbbf24);
      cursor: pointer;
      transition: all 0.15s;
      white-space: nowrap;
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .doc-direct-dl:hover {
      background: linear-gradient(135deg, var(--accent, #fbbf24), var(--accent-2, #f472b6));
      color: #0f172a;
      transform: translateY(-1px);
    }
    .doc-direct-dl:active { transform: scale(0.95); }
    .doc-launcher-arrow {
      font-size: 18px;
      color: var(--text-dim, #9ca3af);
      transition: transform 0.15s;
    }
    .doc-launcher:hover .doc-launcher-arrow {
      color: var(--accent, #fbbf24);
      transform: translateX(3px);
    }

    /* ---------- VIEWER MODAL ---------- */
    .doc-viewer-overlay {
      position: fixed;
      inset: 0;
      z-index: 180;
      background: rgba(0,0,0,0.8);
      backdrop-filter: blur(8px);
      display: none;
      align-items: center;
      justify-content: center;
      padding: 16px;
    }
    .doc-viewer-overlay.active { display: flex; }

    .doc-viewer-panel {
      width: min(1180px, 96vw);
      height: min(90vh, 940px);
      background: var(--bg-2, #111827);
      border: 1px solid var(--border-2, rgba(255,255,255,0.18));
      border-radius: 18px;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      box-shadow: 0 30px 80px -20px rgba(0,0,0,0.85);
      animation: docViewerIn 0.25s cubic-bezier(0.34,1.56,0.64,1);
    }
    @keyframes docViewerIn {
      from { opacity: 0; transform: scale(0.94) translateY(12px); }
      to { opacity: 1; transform: scale(1) translateY(0); }
    }
    .doc-viewer-panel.is-fullscreen {
      position: fixed;
      inset: 0;
      width: 100vw;
      height: 100vh;
      max-width: none;
      max-height: none;
      border-radius: 0;
      border: none;
    }
    .doc-viewer-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 12px 16px;
      background: var(--surface, rgba(255,255,255,0.04));
      border-bottom: 1px solid var(--border, rgba(255,255,255,0.08));
      flex-shrink: 0;
    }
    .doc-viewer-title {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 14px;
      font-weight: 800;
      color: var(--accent, #fbbf24);
      min-width: 0;
    }
    .doc-viewer-title span:last-child {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .doc-viewer-header-actions { display: flex; gap: 6px; flex-shrink: 0; }
    .doc-viewer-icon-btn {
      width: 34px;
      height: 34px;
      border-radius: 9px;
      border: 1px solid var(--border-2, rgba(255,255,255,0.18));
      background: var(--surface-2, rgba(255,255,255,0.08));
      color: var(--text, #e5e7eb);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      font-size: 15px;
      transition: all 0.15s;
    }
    .doc-viewer-icon-btn:hover {
      border-color: var(--accent, #fbbf24);
      color: var(--accent, #fbbf24);
      transform: translateY(-1px);
    }
    .doc-viewer-body {
      flex: 1;
      overflow: auto;
      padding: 16px;
      background: var(--bg, #0a0a0a);
    }
    .doc-viewer-footer {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
      padding: 10px 16px;
      border-top: 1px solid var(--border, rgba(255,255,255,0.08));
      background: var(--surface, rgba(255,255,255,0.04));
      flex-shrink: 0;
    }
    .doc-viewer-footer:empty { display: none; }
    .doc-action-btn {
      padding: 7px 12px;
      border-radius: 9px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
      border: 1px solid var(--border-2, rgba(255,255,255,0.2));
      background: var(--surface-2, rgba(255,255,255,0.08));
      color: var(--text, #e5e7eb);
      display: inline-flex;
      align-items: center;
      gap: 5px;
      transition: all 0.15s;
    }
    .doc-action-btn:hover {
      border-color: var(--accent, #fbbf24);
      color: var(--accent, #fbbf24);
      transform: translateY(-1px);
    }
    .doc-action-btn.primary {
      background: linear-gradient(135deg, var(--accent, #fbbf24), var(--accent-2, #f472b6));
      color: #0f172a;
      border-color: transparent;
    }

    /* ---------- CODE VIEWER ---------- */
    .doc-code-viewer pre {
      margin: 0;
      padding: 16px;
      border-radius: 12px;
      background: #0d1117 !important;
      border: 1px solid #30363d;
      overflow: auto;
    }
    .doc-code-viewer code {
      font-family: 'JetBrains Mono', Consolas, monospace;
      font-size: 13px;
      line-height: 1.6;
      color: #e6edf3 !important;
      background: transparent !important;
      white-space: pre;
    }

    /* ---------- DOCX PAPER ---------- */
    .docx-paper-wrap {
      display: flex;
      justify-content: center;
    }
    .docx-paper {
      width: 100%;
      max-width: 800px;
      background: #ffffff;
      color: #1f2937;
      border-radius: 10px;
      overflow: hidden;
      box-shadow: 0 18px 50px -14px rgba(0,0,0,0.6);
      font-family: 'Arial', 'Segoe UI', sans-serif;
      font-size: 14px;
      line-height: 1.7;
    }
    .docx-cover {
      padding: 46px 48px 38px;
      color: #ffffff;
      position: relative;
      overflow: hidden;
    }
    .docx-cover-badge {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: .8px;
      background: rgba(255,255,255,0.18);
      border: 1px solid rgba(255,255,255,0.35);
      margin-bottom: 18px;
    }
    .docx-cover-title {
      font-size: 30px;
      font-weight: 800;
      line-height: 1.25;
      margin-bottom: 10px;
    }
    .docx-cover-subtitle {
      font-size: 15px;
      opacity: 0.92;
      margin-bottom: 22px;
      line-height: 1.5;
    }
    .docx-cover-meta {
      display: flex;
      gap: 18px;
      flex-wrap: wrap;
      font-size: 12px;
      opacity: 0.9;
      border-top: 1px solid rgba(255,255,255,0.25);
      padding-top: 14px;
    }
    .docx-content {
      padding: 34px 48px 44px;
    }
    .docx-heading-1 {
      font-size: 19px;
      font-weight: 800;
      margin: 24px 0 10px;
      padding-bottom: 6px;
      border-bottom: 2px solid #e5e7eb;
    }
    .docx-heading-2 {
      font-size: 16px;
      font-weight: 800;
      margin: 20px 0 8px;
      padding-left: 10px;
      border-left: 4px solid #2563eb;
    }
    .docx-heading-3 {
      font-size: 14.5px;
      font-weight: 700;
      margin: 16px 0 6px;
    }
    .docx-content p { margin: 0 0 10px; }
    .docx-content ul { margin: 6px 0 12px; padding-left: 22px; }
    .docx-content li { margin: 4px 0; }
    .docx-callout {
      margin: 12px 0;
      padding: 12px 14px;
      border-radius: 8px;
      border-left: 4px solid #3b82f6;
      background: #eff6ff;
      font-size: 13.5px;
    }
    .docx-callout.warning { border-left-color: #f59e0b; background: #fffbeb; }
    .docx-callout.success { border-left-color: #10b981; background: #ecfdf5; }
    .docx-callout-title { font-weight: 800; margin-bottom: 3px; }
    .docx-table {
      width: 100%;
      border-collapse: collapse;
      margin: 12px 0 16px;
      font-size: 13px;
    }
    .docx-table th, .docx-table td {
      border: 1px solid #d1d5db;
      padding: 8px 10px;
      text-align: left;
    }
    .docx-table th {
      color: #ffffff;
      font-weight: 700;
    }
    .docx-table tr:nth-child(even) td { background: #f9fafb; }
    .docx-quote {
      margin: 12px 0;
      padding: 10px 16px;
      border-left: 4px solid #a78bfa;
      background: #f5f3ff;
      font-style: italic;
      color: #4b5563;
    }

    /* ---------- PPTX VIEWER ---------- */
    .pptx-tabs {
      display: flex;
      gap: 6px;
      margin-bottom: 14px;
      flex-wrap: wrap;
    }
    .pptx-tab {
      padding: 7px 14px;
      border-radius: 999px;
      font-size: 12.5px;
      font-weight: 700;
      border: 1px solid var(--border-2, rgba(255,255,255,0.18));
      background: var(--surface, rgba(255,255,255,0.04));
      color: var(--text-dim, #9ca3af);
      cursor: pointer;
      transition: all 0.15s;
    }
    .pptx-tab:hover { color: var(--accent, #fbbf24); border-color: var(--accent, #fbbf24); }
    .pptx-tab.active {
      background: linear-gradient(135deg, var(--accent, #fbbf24), var(--accent-2, #f472b6));
      color: #0f172a;
      border-color: transparent;
    }
    .pptx-slide-list {
      display: flex;
      flex-direction: column;
      gap: 18px;
      align-items: center;
    }
    .pptx-slide {
      width: 100%;
      max-width: 880px;
      aspect-ratio: 16 / 9;
      border-radius: 14px;
      padding: 24px 30px;
      position: relative;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      box-shadow: 0 16px 40px -16px rgba(0,0,0,0.75);
      border: 1px solid rgba(255,255,255,0.14);
      font-family: 'Arial', 'Inter', sans-serif;
    }
    .pptx-slide-num {
      position: absolute;
      right: 16px;
      bottom: 12px;
      font-size: 11px;
      opacity: 0.7;
      font-weight: 700;
    }
    .pptx-slide-brand {
      position: absolute;
      left: 18px;
      bottom: 12px;
      font-size: 10.5px;
      opacity: 0.65;
      font-weight: 700;
      letter-spacing: .4px;
    }
    .pptx-cover-tag {
      display: inline-block;
      align-self: flex-start;
      padding: 4px 12px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: .6px;
      margin-bottom: 14px;
    }
    .pptx-cover-title {
      font-size: clamp(20px, 2.8vw, 32px);
      font-weight: 800;
      line-height: 1.2;
      margin-bottom: 10px;
    }
    .pptx-cover-sub {
      font-size: clamp(13px, 1.6vw, 17px);
      opacity: 0.9;
      line-height: 1.45;
    }
    .pptx-slide-header {
      margin-bottom: 14px;
      flex-shrink: 0;
    }
    .pptx-slide-title {
      font-size: clamp(17px, 2.2vw, 24px);
      font-weight: 800;
      line-height: 1.25;
      margin-bottom: 4px;
    }
    .pptx-slide-subtitle {
      font-size: clamp(11.5px, 1.3vw, 13.5px);
      opacity: 0.75;
    }
    .pptx-slide-content {
      flex: 1;
      min-height: 0;
      display: flex;
      flex-direction: column;
      justify-content: center;
    }
    .pptx-bullet-list {
      margin: 0;
      padding-left: 20px;
      display: flex;
      flex-direction: column;
      gap: 9px;
      font-size: clamp(12.5px, 1.5vw, 16px);
      line-height: 1.45;
    }
    .pptx-cards-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
      gap: 12px;
    }
    .pptx-card {
      padding: 14px;
      border-radius: 12px;
      background: rgba(255,255,255,0.08);
      border: 1px solid rgba(255,255,255,0.16);
      display: flex;
      flex-direction: column;
      gap: 5px;
    }
    .pptx-card-icon { font-size: 22px; }
    .pptx-card-title { font-size: 13.5px; font-weight: 800; }
    .pptx-card-text { font-size: 12px; opacity: 0.82; line-height: 1.4; }
    .pptx-stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
      gap: 14px;
    }
    .pptx-stat-box {
      padding: 16px 12px;
      border-radius: 12px;
      background: rgba(255,255,255,0.08);
      border: 1px solid rgba(255,255,255,0.16);
      text-align: center;
    }
    .pptx-stat-value { font-size: clamp(22px, 2.8vw, 32px); font-weight: 900; margin-bottom: 4px; }
    .pptx-stat-label { font-size: 12.5px; opacity: 0.85; font-weight: 600; }
    .pptx-compare-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px;
    }
    .pptx-compare-col {
      padding: 14px;
      border-radius: 12px;
      background: rgba(255,255,255,0.07);
      border: 1px solid rgba(255,255,255,0.14);
    }
    .pptx-compare-head { font-size: 13.5px; font-weight: 800; margin-bottom: 8px; }
    .pptx-compare-col ul { margin: 0; padding-left: 18px; font-size: 12.5px; line-height: 1.5; display: flex; flex-direction: column; gap: 5px; }
    .pptx-quote-wrap { text-align: center; padding: 0 20px; }
    .pptx-quote-mark { font-size: 44px; line-height: 1; opacity: 0.5; margin-bottom: 6px; }
    .pptx-quote-text { font-size: clamp(16px, 2.2vw, 23px); font-style: italic; line-height: 1.45; margin-bottom: 14px; }
    .pptx-quote-author { font-size: 13.5px; opacity: 0.85; font-weight: 700; }
    .pptx-table-wrap { width: 100%; overflow: hidden; }
    .pptx-table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
    .pptx-table th, .pptx-table td { padding: 8px 10px; text-align: left; border-bottom: 1px solid rgba(255,255,255,0.14); }
    .pptx-table th { font-weight: 800; }

    .pptx-present-toolbar {
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 10px;
      margin-top: 14px;
      flex-wrap: wrap;
    }
    .pptx-present-counter { font-size: 12px; color: var(--text-dim, #9ca3af); font-weight: 600; }

    #pptx-present-overlay {
      position: fixed;
      inset: 0;
      z-index: 99999;
      background: #000;
      display: none;
      flex-direction: column;
    }
    #pptx-present-overlay.active { display: flex; }
    .pptx-present-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 10px 16px;
      color: #e5e7eb;
      font-size: 12.5px;
      font-weight: 600;
      background: rgba(15,23,42,0.85);
      flex-shrink: 0;
    }
    .pptx-present-exit {
      padding: 6px 12px;
      border-radius: 8px;
      border: 1px solid rgba(255,255,255,0.25);
      background: rgba(255,255,255,0.08);
      color: #fff;
      cursor: pointer;
      font-size: 12px;
      font-weight: 600;
    }
    .pptx-present-stage {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 18px;
      min-height: 0;
    }
    .pptx-present-stage .pptx-slide {
      max-width: min(92vw, 1280px);
      max-height: 100%;
      width: 100%;
      aspect-ratio: 16/9;
    }
    .pptx-present-controls {
      display: flex;
      justify-content: center;
      gap: 12px;
      padding: 12px;
      background: rgba(15,23,42,0.9);
      flex-shrink: 0;
    }
    .pptx-present-nav {
      padding: 9px 18px;
      border-radius: 999px;
      border: 1px solid rgba(255,255,255,0.2);
      background: rgba(255,255,255,0.08);
      color: #fff;
      font-weight: 700;
      cursor: pointer;
      font-size: 13px;
    }
    .pptx-present-nav:disabled { opacity: 0.35; cursor: not-allowed; }
  `;
  document.head.appendChild(style);
})();

// ============================================================
// THEME PALETTES
// ============================================================
const DOCX_THEMES = {
  blue:    { primary: '1D4ED8', secondary: '3B82F6', accent: 'F59E0B', dark: '0F172A', light: 'EFF6FF', border: 'BFDBFE' },
  emerald: { primary: '047857', secondary: '10B981', accent: 'F59E0B', dark: '064E3B', light: 'ECFDF5', border: 'A7F3D0' },
  amber:   { primary: 'B45309', secondary: 'F59E0B', accent: 'EC4899', dark: '451A03', light: 'FFFBEB', border: 'FDE68A' },
  purple:  { primary: '6D28D9', secondary: '8B5CF6', accent: 'F472B6', dark: '2E1065', light: 'F5F3FF', border: 'DDD6FE' },
  crimson: { primary: 'B91C1C', secondary: 'EF4444', accent: 'F59E0B', dark: '450A0A', light: 'FEF2F2', border: 'FECACA' }
};

const PPTX_THEMES = {
  midnight: { bg: '0B1020', panel: '162033', panel2: '1E2A44', accent: 'FBBF24', accent2: 'F472B6', accent3: '22D3EE', text: 'F8FAFC', muted: '94A3B8', border: '334155' },
  ocean:    { bg: '061A2B', panel: '0E2A47', panel2: '14385C', accent: '38BDF8', accent2: '2DD4BF', accent3: 'FBBF24', text: 'F0F9FF', muted: '7DD3FC', border: '1E4E79' },
  sunset:   { bg: '1B0B14', panel: '331424', panel2: '4A1D34', accent: 'FB923C', accent2: 'F472B6', accent3: 'FBBF24', text: 'FFF7ED', muted: 'FDBA74', border: '6B2848' },
  emerald:  { bg: '041B14', panel: '0B2F24', panel2: '114237', accent: '34D399', accent2: 'A3E635', accent3: '22D3EE', text: 'ECFDF5', muted: '6EE7B7', border: '1B5E4D' },
  royal:    { bg: '120A24', panel: '231547', panel2: '312064', accent: 'A78BFA', accent2: 'F472B6', accent3: '38BDF8', text: 'F5F3FF', muted: 'C4B5FD', border: '4C3585' }
};

function getDocxTheme(name) {
  return DOCX_THEMES[String(name || '').toLowerCase()] || DOCX_THEMES.blue;
}
function getPptxTheme(name) {
  return PPTX_THEMES[String(name || '').toLowerCase()] || PPTX_THEMES.midnight;
}

// ============================================================
// TIỆN ÍCH CHUNG
// ============================================================
function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2500);
}

function safeFileName(s) {
  return normalizeText(s || 'document')
    .replace(/[\\/:*?"<>|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60) || 'document';
}

function extractJsonLoose(raw) {
  let s = String(raw || '').trim();
  s = s.replace(/^```(?:json)?\s*/i, '').replace(/```$/i, '').trim();
  const start = s.indexOf('{');
  const end = s.lastIndexOf('}');
  if (start >= 0 && end > start) s = s.slice(start, end + 1);
  return s;
}

function tryParseJson(s) {
  try { return JSON.parse(s); } catch {}
  try {
    const fixed = s
      .replace(/,\s*([}\]])/g, '$1')
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/[\u2018\u2019]/g, "'");
    return JSON.parse(fixed);
  } catch {}
  return null;
}

// ============================================================
// LAUNCHER BOX (CÓ NÚT TẢI TRỰC TIẾP)
// ============================================================
function createDocLauncher({ icon, title, meta, onClick, onDownload, downloadLabel, className = '' }) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'doc-launcher ' + className;
  btn.title = 'Bấm để xem chi tiết';

  const iconEl = document.createElement('div');
  iconEl.className = 'doc-launcher-icon';
  iconEl.textContent = icon;

  const body = document.createElement('div');
  body.className = 'doc-launcher-body';

  const titleEl = document.createElement('div');
  titleEl.className = 'doc-launcher-title';
  titleEl.textContent = title || '';

  const metaEl = document.createElement('div');
  metaEl.className = 'doc-launcher-meta';
  metaEl.textContent = meta || '';

  body.appendChild(titleEl);
  body.appendChild(metaEl);

  const right = document.createElement('div');
  right.className = 'doc-launcher-right';

  if (typeof onDownload === 'function') {
    const dlBtn = document.createElement('button');
    dlBtn.type = 'button';
    dlBtn.className = 'doc-direct-dl';
    dlBtn.textContent = downloadLabel || '⬇ Tải';
    dlBtn.onclick = e => {
      e.stopPropagation();
      onDownload();
    };
    right.appendChild(dlBtn);
  }

  const arrow = document.createElement('div');
  arrow.className = 'doc-launcher-arrow';
  arrow.textContent = '›';
  right.appendChild(arrow);

  btn.appendChild(iconEl);
  btn.appendChild(body);
  btn.appendChild(right);
  btn.onclick = onClick;

  return btn;
}

export function createCodeLauncher(code, lang, lines) {
  const extMap = {
    html: 'html', htm: 'html', javascript: 'js', js: 'js', python: 'py', py: 'py',
    cpp: 'cpp', 'c++': 'cpp', c: 'c', java: 'java', csharp: 'cs', cs: 'cs',
    go: 'go', rust: 'rs', rs: 'rs', php: 'php', ruby: 'rb', rb: 'rb',
    css: 'css', json: 'json', xml: 'xml', sql: 'sql', bash: 'sh', sh: 'sh',
    typescript: 'ts', ts: 'ts', markdown: 'md', md: 'md'
  };
  const ext = extMap[(lang || '').toLowerCase()] || 'txt';

  return createDocLauncher({
    icon: '</>',
    title: `Code · ${lang || 'plaintext'}`,
    meta: `${lines} dòng · Bấm để xem, chạy và tải xuống`,
    className: 'doc-launcher-code',
    downloadLabel: `⬇ .${ext}`,
    onDownload: () => {
      downloadBlob(new Blob([code], { type: 'text/plain;charset=utf-8' }), `code-${Date.now().toString(36)}.${ext}`);
      showToast(`⬇ Đã tải .${ext}`);
    },
    onClick: () => openCodeViewer(code, lang)
  });
}

export function createEssayLauncher(text) {
  const words = normalizeText(text).split(/\s+/).filter(Boolean).length;
  return createDocLauncher({
    icon: '📝',
    title: 'Bài văn',
    meta: `${words} từ · Bấm để xem và chỉnh sửa`,
    className: 'doc-launcher-essay',
    downloadLabel: '⬇ .txt',
    onDownload: () => {
      downloadBlob(new Blob([text], { type: 'text/plain;charset=utf-8' }), `bai-van-${Date.now().toString(36)}.txt`);
      showToast('⬇ Đã tải bài văn .txt');
    },
    onClick: () => {
      const dummy = document.createElement('div');
      dummy.style.display = 'none';
      document.body.appendChild(dummy);
      openEssayEditor(text, dummy);
    }
  });
}

// ============================================================
// PARSE DOCX (JSON hoặc MARKDOWN)
// ============================================================
function parseDocxData(raw) {
  const text = String(raw || '').trim();
  if (!text) return { title: 'Tài liệu', sections: [] };

  const jsonCandidate = extractJsonLoose(text);
  if (jsonCandidate.startsWith('{')) {
    const obj = tryParseJson(jsonCandidate);
    if (obj && (Array.isArray(obj.sections) || obj.title)) {
      const sections = Array.isArray(obj.sections) ? obj.sections : [];
      if (!sections.length && Array.isArray(obj.paragraphs)) {
        sections.push({ heading: '', level: 1, paragraphs: obj.paragraphs, bullets: obj.bullets || [] });
      }
      return {
        title: normalizeText(obj.title || 'Tài liệu'),
        subtitle: normalizeText(obj.subtitle || ''),
        author: normalizeText(obj.author || 'Astra Genius'),
        date: normalizeText(obj.date || new Date().toLocaleDateString('vi-VN')),
        badge: normalizeText(obj.badge || 'TÀI LIỆU'),
        theme: String(obj.theme || 'blue').toLowerCase(),
        sections
      };
    }
  }

  // Fallback: chuyển Markdown thành sections
  const lines = text.split('\n');
  const sections = [];
  let cur = { heading: '', level: 1, paragraphs: [], bullets: [] };
  let coverTitle = '';

  const pushCur = () => {
    if (cur.paragraphs.length || cur.bullets.length || cur.heading) {
      sections.push(cur);
      cur = { heading: '', level: 1, paragraphs: [], bullets: [] };
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (/^#\s+/.test(line)) {
      const h = line.replace(/^#\s+/, '').trim();
      if (!coverTitle) coverTitle = h;
      else { pushCur(); cur.heading = h; cur.level = 1; }
    } else if (/^##\s+/.test(line)) {
      pushCur(); cur.heading = line.replace(/^##\s+/, '').trim(); cur.level = 2;
    } else if (/^###\s+/.test(line)) {
      pushCur(); cur.heading = line.replace(/^###\s+/, '').trim(); cur.level = 3;
    } else if (/^[-*]\s+/.test(line)) {
      cur.bullets.push(line.replace(/^[-*]\s+/, '').trim());
    } else if (/^>\s?/.test(line)) {
      cur.paragraphs.push('' + line.replace(/^>\s?/, '').trim());
    } else {
      cur.paragraphs.push(line);
    }
  }
  pushCur();

  return {
    title: coverTitle || 'Tài liệu',
    subtitle: '',
    author: 'Astra Genius',
    date: new Date().toLocaleDateString('vi-VN'),
    badge: 'TÀI LIỆU',
    theme: 'blue',
    sections
  };
}

function getDocxSummary(doc) {
  const totalChars = doc.sections.reduce((sum, s) => {
    const p = (s.paragraphs || []).join(' ').length;
    const b = (s.bullets || []).join(' ').length;
    const c = s.callout?.text?.length || 0;
    return sum + p + b + c;
  }, 0);
  const words = Math.max(1, Math.round(totalChars / 5.5));
  return {
    words,
    sections: doc.sections.length
  };
}

export function createDocxLauncher(raw) {
  const doc = parseDocxData(raw);
  const sum = getDocxSummary(doc);

  return createDocLauncher({
    icon: '📄',
    title: `Word · ${doc.title}`,
    meta: `${sum.sections} mục · ~${sum.words} từ · Theme ${doc.theme}`,
    className: 'doc-launcher-docx',
    downloadLabel: '⬇ .docx',
    onDownload: () => downloadDocxFromData(doc),
    onClick: () => openDocxViewerFromData(doc)
  });
}

// ============================================================
// VIEWER MODAL CHUNG
// ============================================================
let viewerModal = null;
let viewerCleanup = null;

function ensureViewerModal() {
  if (viewerModal) return viewerModal;
  const overlay = document.createElement('div');
  overlay.id = 'doc-viewer-modal';
  overlay.className = 'doc-viewer-overlay';
  overlay.innerHTML = `
    <div class="doc-viewer-panel">
      <div class="doc-viewer-header">
        <div class="doc-viewer-title">
          <span id="doc-viewer-icon"></span>
          <span id="doc-viewer-title-text"></span>
        </div>
        <div class="doc-viewer-header-actions">
          <button class="doc-viewer-icon-btn" id="doc-viewer-fullscreen" title="Toàn màn hình">⛶</button>
          <button class="doc-viewer-icon-btn" id="doc-viewer-close" title="Đóng">✕</button>
        </div>
      </div>
      <div class="doc-viewer-body" id="doc-viewer-body"></div>
      <div class="doc-viewer-footer" id="doc-viewer-footer"></div>
    </div>
  `;
  document.body.appendChild(overlay);

  const panel = overlay.querySelector('.doc-viewer-panel');
  const fsBtn = overlay.querySelector('#doc-viewer-fullscreen');

  overlay.querySelector('#doc-viewer-close').onclick = () => closeViewer();
  overlay.addEventListener('click', e => { if (e.target === overlay) closeViewer(); });
  fsBtn.onclick = () => {
    const isFs = panel.classList.toggle('is-fullscreen');
    fsBtn.textContent = isFs ? '🗗' : '⛶';
    fsBtn.title = isFs ? 'Thoát toàn màn hình' : 'Toàn màn hình';
  };

  viewerModal = overlay;
  return overlay;
}

function openViewer({ icon, title, contentEl, actions, cleanup }) {
  const overlay = ensureViewerModal();
  const panel = overlay.querySelector('.doc-viewer-panel');
  panel.classList.remove('is-fullscreen');
  const fsBtn = overlay.querySelector('#doc-viewer-fullscreen');
  fsBtn.textContent = '⛶';
  fsBtn.title = 'Toàn màn hình';

  overlay.querySelector('#doc-viewer-icon').textContent = icon || '📄';
  overlay.querySelector('#doc-viewer-title-text').textContent = title || '';

  const body = overlay.querySelector('#doc-viewer-body');
  body.innerHTML = '';
  if (contentEl) body.appendChild(contentEl);

  const footer = overlay.querySelector('#doc-viewer-footer');
  footer.innerHTML = '';
  (actions || []).forEach(act => {
    const btn = document.createElement('button');
    btn.className = 'doc-action-btn' + (act.primary ? ' primary' : '');
    btn.innerHTML = `${act.icon || ''} ${esc(act.label || '')}`.trim();
    btn.onclick = act.onClick;
    footer.appendChild(btn);
  });

  viewerCleanup = cleanup || null;
  overlay.classList.add('active');
  body.scrollTop = 0;
}

function closeViewer() {
  if (!viewerModal) return;
  viewerModal.classList.remove('active');
  if (typeof viewerCleanup === 'function') {
    try { viewerCleanup(); } catch {}
  }
  viewerCleanup = null;
}

// ============================================================
// CODE VIEWER
// ============================================================
export function openCodeViewer(code, lang) {
  const wrap = document.createElement('div');
  wrap.className = 'doc-code-viewer';

  const pre = document.createElement('pre');
  const codeEl = document.createElement('code');
  codeEl.className = 'language-' + (lang || 'plaintext');
  codeEl.textContent = String(code || '');
  pre.appendChild(codeEl);
  wrap.appendChild(pre);

  try { if (window.hljs) window.hljs.highlightElement(codeEl); } catch {}

  const extMap = {
    html: 'html', htm: 'html', javascript: 'js', js: 'js', python: 'py', py: 'py',
    cpp: 'cpp', 'c++': 'cpp', c: 'c', java: 'java', csharp: 'cs', cs: 'cs',
    go: 'go', rust: 'rs', rs: 'rs', php: 'php', ruby: 'rb', rb: 'rb',
    css: 'css', json: 'json', xml: 'xml', sql: 'sql', bash: 'sh', sh: 'sh',
    typescript: 'ts', ts: 'ts', markdown: 'md', md: 'md'
  };
  const ext = extMap[(lang || '').toLowerCase()] || 'txt';

  openViewer({
    icon: '</>',
    title: `Code · ${lang || 'plaintext'}`,
    contentEl: wrap,
    actions: [
      { icon: '📋', label: 'Copy', onClick: () => navigator.clipboard.writeText(code).then(() => showToast('📋 Đã copy code')) },
      { icon: '⬇', label: `Tải .${ext}`, onClick: () => { downloadBlob(new Blob([code], { type: 'text/plain;charset=utf-8' }), `code-${Date.now().toString(36)}.${ext}`); showToast(`⬇ Đã tải .${ext}`); } },
      { icon: '▶', label: 'Chạy thử', primary: true, onClick: () => { closeViewer(); openCodeRunner(code, lang); } }
    ]
  });
}

// ============================================================
// DOCX PREVIEW + TẠO FILE .DOCX ĐẸP
// ============================================================
function hexToRgb(hex) { return hex.replace('#', ''); }

function renderDocxPaperHTML(doc) {
  const theme = getDocxTheme(doc.theme);
  const wrap = document.createElement('div');
  wrap.className = 'docx-paper-wrap';

  const paper = document.createElement('div');
  paper.className = 'docx-paper';

  // Cover
  const cover = document.createElement('div');
  cover.className = 'docx-cover';
  cover.style.background = `linear-gradient(135deg, #${theme.primary}, #${theme.dark})`;
  cover.innerHTML = `
    <div class="docx-cover-badge">${esc(doc.badge || 'TÀI LIỆU')}</div>
    <div class="docx-cover-title">${esc(doc.title)}</div>
    ${doc.subtitle ? `<div class="docx-cover-subtitle">${esc(doc.subtitle)}</div>` : ''}
    <div class="docx-cover-meta">
      <span>✍️ ${esc(doc.author)}</span>
      <span>📅 ${esc(doc.date)}</span>
    </div>
  `;
  paper.appendChild(cover);

  const content = document.createElement('div');
  content.className = 'docx-content';

  (doc.sections || []).forEach(sec => {
    if (sec.heading) {
      const h = document.createElement('div');
      const lvl = sec.level || 1;
      h.className = `docx-heading-${lvl}`;
      if (lvl === 2) h.style.borderLeftColor = `#${theme.primary}`;
      if (lvl === 1) h.style.color = `#${theme.primary}`;
      if (lvl === 2) h.style.color = `#${theme.dark}`;
      h.textContent = sec.heading;
      content.appendChild(h);
    }

    (sec.paragraphs || []).forEach(p => {
      const pEl = document.createElement('p');
      if (String(p).startsWith('“') || String(p).startsWith('"')) {
        pEl.className = 'docx-quote';
        pEl.style.borderLeftColor = `#${theme.secondary}`;
        pEl.style.background = `#${theme.light}`;
      }
      pEl.textContent = p;
      content.appendChild(pEl);
    });

    if (sec.bullets && sec.bullets.length) {
      const ul = document.createElement('ul');
      sec.bullets.forEach(b => {
        const li = document.createElement('li');
        li.textContent = b;
        ul.appendChild(li);
      });
      content.appendChild(ul);
    }

    if (sec.callout && (sec.callout.title || sec.callout.text)) {
      const c = document.createElement('div');
      const type = sec.callout.type || 'info';
      c.className = 'docx-callout ' + type;
      if (type === 'info') {
        c.style.borderLeftColor = `#${theme.secondary}`;
        c.style.background = `#${theme.light}`;
      }
      c.innerHTML = `
        ${sec.callout.title ? `<div class="docx-callout-title">${esc(sec.callout.title)}</div>` : ''}
        <div>${esc(sec.callout.text || '')}</div>
      `;
      content.appendChild(c);
    }

    if (sec.table && Array.isArray(sec.table.headers)) {
      const tbl = document.createElement('table');
      tbl.className = 'docx-table';
      const thead = document.createElement('thead');
      const trh = document.createElement('tr');
      sec.table.headers.forEach(h => {
        const th = document.createElement('th');
        th.textContent = h;
        th.style.background = `#${theme.primary}`;
        trh.appendChild(th);
      });
      thead.appendChild(trh);
      tbl.appendChild(thead);

      const tbody = document.createElement('tbody');
      (sec.table.rows || []).forEach(row => {
        const tr = document.createElement('tr');
        (row || []).forEach(cell => {
          const td = document.createElement('td');
          td.textContent = cell;
          tr.appendChild(td);
        });
        tbody.appendChild(tr);
      });
      tbl.appendChild(tbody);
      content.appendChild(tbl);
    }
  });

  paper.appendChild(content);
  wrap.appendChild(paper);
  return wrap;
}

export function openDocxViewerFromData(doc) {
  const paper = renderDocxPaperHTML(doc);
  openViewer({
    icon: '📄',
    title: `Tài liệu Word · ${doc.title}`,
    contentEl: paper,
    actions: [
      { icon: '⬇', label: 'Tải .docx trực tiếp', primary: true, onClick: () => downloadDocxFromData(doc) },
      { icon: '📋', label: 'Copy văn bản', onClick: () => navigator.clipboard.writeText(docToPlainText(doc)).then(() => showToast('📋 Đã copy văn bản')) }
    ]
  });
}

export function openDocxViewer(raw, title) {
  const doc = parseDocxData(raw);
  if (title && !doc.title) doc.title = title;
  openDocxViewerFromData(doc);
}

function docToPlainText(doc) {
  const lines = [];
  lines.push(doc.title || '');
  if (doc.subtitle) lines.push(doc.subtitle);
  lines.push(`${doc.author} — ${doc.date}`);
  lines.push('');
  (doc.sections || []).forEach(sec => {
    if (sec.heading) lines.push(`\n${sec.heading}\n`);
    (sec.paragraphs || []).forEach(p => lines.push(p));
    (sec.bullets || []).forEach(b => lines.push(`- ${b}`));
    if (sec.callout?.text) lines.push(`[${sec.callout.title || 'Lưu ý'}] ${sec.callout.text}`);
  });
  return lines.join('\n');
}

function parseInlineDocxRuns(text, baseOpts = {}) {
  const { TextRun } = window.docx;
  const runs = [];
  const parts = String(text || '').split(/(\*\*[^*]+\*\*)/g);
  parts.forEach(p => {
    if (!p) return;
    if (p.startsWith('**') && p.endsWith('**')) {
      runs.push(new TextRun({ ...baseOpts, text: p.slice(2, -2), bold: true }));
    } else {
      runs.push(new TextRun({ ...baseOpts, text: p }));
    }
  });
  return runs.length ? runs : [new TextRun({ ...baseOpts, text: ' ' })];
}

export async function downloadDocxFromData(doc) {
  if (!window.docx) {
    showToast('Chưa tải được thư viện tạo DOCX, hãy thử lại sau 1-2 giây');
    return;
  }
  try {
    const {
      Document, Packer, Paragraph, TextRun, HeadingLevel,
      AlignmentType, Table, TableRow, TableCell, WidthType,
      BorderStyle, ShadingType, PageBreak, Header, Footer,
      PageNumber, VerticalAlign
    } = window.docx;

    const theme = getDocxTheme(doc.theme);
    const FONT = 'Arial';

    // Hàm tạo đoạn văn có border trái (giả lập callout nếu cần)
    const makeSpacer = (pts = 120) => new Paragraph({ children: [new TextRun({ text: '', size: 2 })], spacing: { before: 0, after: pts } });

    // ===== COVER =====
    const coverChildren = [];
    coverChildren.push(new Paragraph({ children: [new TextRun({ text: '', size: 400 })] }));
    coverChildren.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 140 },
        children: [
          new TextRun({
            text: (doc.badge || 'TÀI LIỆU').toUpperCase(),
            bold: true,
            size: 22,
            color: theme.primary,
            font: FONT
          })
        ]
      })
    );

    // Đường kẻ màu
    coverChildren.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 220 },
        border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: theme.primary, space: 1 } },
        children: [new TextRun({ text: '', size: 2 })]
      })
    );

    coverChildren.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 220 },
        children: [
          new TextRun({
            text: doc.title,
            bold: true,
            size: 52,
            color: theme.dark,
            font: FONT
          })
        ]
      })
    );

    if (doc.subtitle) {
      coverChildren.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 360 },
          children: [
            new TextRun({
              text: doc.subtitle,
              size: 26,
              color: '64748B',
              font: FONT
            })
          ]
        })
      );
    }

    // Hộp metadata bên dưới bìa
    const metaTable = new Table({
      width: { size: 78, type: WidthType.PERCENTAGE },
      alignment: AlignmentType.CENTER,
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: 50, type: WidthType.PERCENTAGE },
              shading: { fill: theme.light, type: ShadingType.CLEAR, color: 'auto' },
              borders: {
                top: { style: BorderStyle.SINGLE, size: 4, color: theme.border },
                bottom: { style: BorderStyle.SINGLE, size: 4, color: theme.border },
                left: { style: BorderStyle.SINGLE, size: 4, color: theme.border },
                right: { style: BorderStyle.SINGLE, size: 4, color: theme.border }
              },
              margins: { top: 140, bottom: 140, left: 180, right: 180 },
              children: [
                new Paragraph({
                  children: [
                    new TextRun({ text: 'Tác giả: ', bold: true, size: 20, color: theme.dark, font: FONT }),
                    new TextRun({ text: doc.author, size: 20, color: '334155', font: FONT })
                  ]
                })
              ]
            }),
            new TableCell({
              width: { size: 50, type: WidthType.PERCENTAGE },
              shading: { fill: theme.light, type: ShadingType.CLEAR, color: 'auto' },
              borders: {
                top: { style: BorderStyle.SINGLE, size: 4, color: theme.border },
                bottom: { style: BorderStyle.SINGLE, size: 4, color: theme.border },
                left: { style: BorderStyle.SINGLE, size: 4, color: theme.border },
                right: { style: BorderStyle.SINGLE, size: 4, color: theme.border }
              },
              margins: { top: 140, bottom: 140, left: 180, right: 180 },
              children: [
                new Paragraph({
                  children: [
                    new TextRun({ text: 'Ngày: ', bold: true, size: 20, color: theme.dark, font: FONT }),
                    new TextRun({ text: doc.date, size: 20, color: '334155', font: FONT })
                  ]
                })
              ]
            })
          ]
        })
      ]
    });
    coverChildren.push(metaTable);
    coverChildren.push(new Paragraph({ children: [new PageBreak()] }));

    // ===== NỘI DUNG CÁC MỤC =====
    const bodyChildren = [];

    (doc.sections || []).forEach((sec, idx) => {
      if (sec.heading) {
        const lvl = Number(sec.level) || 1;
        if (lvl === 1) {
          bodyChildren.push(
            new Paragraph({
              spacing: { before: 260, after: 140 },
              border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: theme.border, space: 4 } },
              children: [
                new TextRun({ text: sec.heading, bold: true, size: 36, color: theme.primary, font: FONT })
              ]
            })
          );
        } else if (lvl === 2) {
          bodyChildren.push(
            new Paragraph({
              spacing: { before: 220, after: 100 },
              children: [
                new TextRun({ text: sec.heading, bold: true, size: 28, color: theme.dark, font: FONT })
              ]
            })
          );
        } else {
          bodyChildren.push(
            new Paragraph({
              spacing: { before: 180, after: 80 },
              children: [
                new TextRun({ text: sec.heading, bold: true, size: 24, color: theme.secondary, font: FONT })
              ]
            })
          );
        }
      }

      (sec.paragraphs || []).forEach(p => {
        const isQuote = /^[“"]/.test(String(p));
        if (isQuote) {
          bodyChildren.push(
            new Paragraph({
              spacing: { before: 100, after: 140 },
              indent: { left: 360 },
              border: { left: { style: BorderStyle.SINGLE, size: 18, color: theme.secondary, space: 8 } },
              children: [
                new TextRun({ text: String(p), italics: true, size: 22, color: '475569', font: FONT })
              ]
            })
          );
        } else {
          bodyChildren.push(
            new Paragraph({
              spacing: { after: 120 },
              children: parseInlineDocxRuns(String(p), { size: 22, color: '1F2937', font: FONT })
            })
          );
        }
      });

      (sec.bullets || []).forEach(b => {
        bodyChildren.push(
          new Paragraph({
            bullet: { level: 0 },
            spacing: { after: 80 },
            children: parseInlineDocxRuns(String(b), { size: 22, color: '1F2937', font: FONT })
          })
        );
      });

      if (sec.callout && (sec.callout.title || sec.callout.text)) {
        const cType = sec.callout.type || 'info';
        const leftColor = cType === 'warning' ? 'F59E0B' : cType === 'success' ? '10B981' : theme.secondary;
        const bgFill = cType === 'warning' ? 'FFFBEB' : cType === 'success' ? 'ECFDF5' : theme.light;

        bodyChildren.push(makeSpacer(40));
        bodyChildren.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    shading: { fill: bgFill, type: ShadingType.CLEAR, color: 'auto' },
                    borders: {
                      top: { style: BorderStyle.SINGLE, size: 2, color: theme.border },
                      bottom: { style: BorderStyle.SINGLE, size: 2, color: theme.border },
                      right: { style: BorderStyle.SINGLE, size: 2, color: theme.border },
                      left: { style: BorderStyle.SINGLE, size: 24, color: leftColor }
                    },
                    margins: { top: 140, bottom: 140, left: 180, right: 160 },
                    children: [
                      ...(sec.callout.title
                        ? [
                            new Paragraph({
                              spacing: { after: 40 },
                              children: [
                                new TextRun({ text: sec.callout.title, bold: true, size: 22, color: theme.dark, font: FONT })
                              ]
                            })
                          ]
                        : []),
                      new Paragraph({
                        children: parseInlineDocxRuns(String(sec.callout.text || ''), {
                          size: 21,
                          color: '334155',
                          font: FONT
                        })
                      })
                    ]
                  })
                ]
              })
            ]
          })
        );
        bodyChildren.push(makeSpacer(100));
      }

      if (sec.table && Array.isArray(sec.table.headers) && sec.table.headers.length) {
        bodyChildren.push(makeSpacer(60));
        const rows = [
          new TableRow({
            tableHeader: true,
            children: sec.table.headers.map(h =>
              new TableCell({
                shading: { fill: theme.primary, type: ShadingType.CLEAR, color: 'auto' },
                margins: { top: 100, bottom: 100, left: 120, right: 120 },
                children: [
                  new Paragraph({
                    children: [
                      new TextRun({ text: String(h), bold: true, color: 'FFFFFF', size: 20, font: FONT })
                    ]
                  })
                ]
              })
            )
          })
        ];

        (sec.table.rows || []).forEach((row, rIdx) => {
          const fill = rIdx % 2 === 1 ? 'F8FAFC' : 'FFFFFF';
          rows.push(
            new TableRow({
              children: (row || []).map(cell =>
                new TableCell({
                  shading: { fill, type: ShadingType.CLEAR, color: 'auto' },
                  borders: {
                    top: { style: BorderStyle.SINGLE, size: 2, color: 'E2E8F0' },
                    bottom: { style: BorderStyle.SINGLE, size: 2, color: 'E2E8F0' },
                    left: { style: BorderStyle.SINGLE, size: 2, color: 'E2E8F0' },
                    right: { style: BorderStyle.SINGLE, size: 2, color: 'E2E8F0' }
                  },
                  margins: { top: 80, bottom: 80, left: 110, right: 110 },
                  children: [
                    new Paragraph({
                      children: parseInlineDocxRuns(String(cell ?? ''), { size: 20, color: '1F2937', font: FONT })
                    })
                  ]
                })
              )
            })
          );
        });

        bodyChildren.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows
          })
        );
        bodyChildren.push(makeSpacer(120));
      }
    });

    if (!bodyChildren.length) {
      bodyChildren.push(new Paragraph({ children: [new TextRun({ text: ' ', font: FONT })] }));
    }

    const docFile = new Document({
      creator: 'Astra Genius',
      title: doc.title,
      description: doc.subtitle || doc.title,
      styles: {
        default: {
          document: {
            run: { font: FONT, size: 22, color: '1F2937' },
            paragraph: { spacing: { line: 320, after: 120 } }
          }
        }
      },
      sections: [
        {
          properties: {
            page: {
              margin: { top: 720, bottom: 720, left: 900, right: 900 }
            }
          },
          headers: {
            default: new Header({
              children: [
                new Paragraph({
                  alignment: AlignmentType.RIGHT,
                  children: [
                    new TextRun({ text: doc.title, size: 16, color: '94A3B8', font: FONT })
                  ]
                })
              ]
            })
          },
          footers: {
            default: new Footer({
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({ text: 'Astra Genius  ·  Trang ', size: 16, color: '94A3B8', font: FONT }),
                    new TextRun({ children: [PageNumber.CURRENT], size: 16, color: '94A3B8', font: FONT }),
                    new TextRun({ text: '/', size: 16, color: '94A3B8', font: FONT }),
                    new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 16, color: '94A3B8', font: FONT })
                  ]
                })
              ]
            })
          },
          children: [...coverChildren, ...bodyChildren]
        }
      ]
    });

    const blob = await Packer.toBlob(docFile);
    downloadBlob(blob, `${safeFileName(doc.title)}.docx`);
    showToast('📄 Đã tải file .docx');
  } catch (e) {
    console.error('DOCX error:', e);
    showToast('Lỗi tạo DOCX: ' + (e.message || e));
  }
}

// ============================================================
// PPTX PARSING + PREVIEW + TẠO FILE ĐẸP
// ============================================================
function fallbackPptxFromText(raw) {
  const txt = String(raw || '').trim();
  if (!txt) {
    return { title: 'Bài trình chiếu', subtitle: '', author: 'Astra Genius', theme: 'midnight', slides: [{ type: 'cover', title: 'Bài trình chiếu', subtitle: '' }] };
  }
  const parts = txt.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
  const slides = parts.slice(0, 30).map((part, idx) => {
    const lines = part.split('\n').map(l => l.replace(/^[-*#]+\s*/, '').trim()).filter(Boolean);
    const title = lines.shift() || `Slide ${idx + 1}`;
    return { type: idx === 0 ? 'cover' : 'bullets', title, subtitle: idx === 0 ? '' : '', bullets: lines.slice(0, 6) };
  });
  return {
    title: slides[0]?.title || 'Bài trình chiếu',
    subtitle: '',
    author: 'Astra Genius',
    theme: 'midnight',
    slides
  };
}

function normalizePptxData(raw) {
  let data = null;
  if (raw && typeof raw === 'object') {
    data = raw;
  } else {
    const jsonStr = extractJsonLoose(raw);
    data = tryParseJson(jsonStr);
  }

  if (!data) return fallbackPptxFromText(raw);
  if (Array.isArray(data)) data = { title: 'Bài trình chiếu', slides: data };

  const rawSlides = data.slides || data.pages || data.items || [];
  if (!Array.isArray(rawSlides) || !rawSlides.length) return fallbackPptxFromText(raw);

  const slides = rawSlides.map((s, idx) => {
    if (typeof s === 'string') {
      return { type: idx === 0 ? 'cover' : 'bullets', title: `Slide ${idx + 1}`, bullets: s.split('\n').filter(Boolean) };
    }
    if (!s || typeof s !== 'object') {
      return { type: 'bullets', title: `Slide ${idx + 1}`, bullets: [] };
    }

    let type = String(s.type || '').toLowerCase();
    if (!type) {
      if (idx === 0) type = 'cover';
      else if (Array.isArray(s.cards)) type = 'cards';
      else if (Array.isArray(s.stats)) type = 'stats';
      else if (s.left && s.right) type = 'compare';
      else if (s.quote) type = 'quote';
      else if (s.headers && s.rows) type = 'table';
      else if (s.number && !s.bullets) type = 'section';
      else type = 'bullets';
    }

    const base = {
      type,
      title: normalizeText(s.title || s.heading || s.name || ''),
      subtitle: normalizeText(s.subtitle || s.tag || s.description || ''),
      bullets: (Array.isArray(s.bullets) ? s.bullets : Array.isArray(s.points) ? s.points : typeof s.content === 'string' ? s.content.split('\n').filter(Boolean) : [])
        .map(b => normalizeText(typeof b === 'string' ? b : (b?.text || ''))).filter(Boolean)
    };

    if (type === 'cover') {
      return {
        type: 'cover',
        title: normalizeText(s.title || data.title || `Slide ${idx + 1}`),
        subtitle: normalizeText(s.subtitle || data.subtitle || ''),
        tag: normalizeText(s.tag || data.author || data.tag || '')
      };
    }
    if (type === 'section') {
      return {
        type: 'section',
        number: normalizeText(s.number || String(idx).padStart(2, '0')),
        title: normalizeText(s.title || `Phần ${idx + 1}`),
        subtitle: normalizeText(s.subtitle || '')
      };
    }
    if (type === 'cards') {
      return {
        type: 'cards',
        title: base.title || 'Điểm nổi bật',
        subtitle: base.subtitle,
        cards: (Array.isArray(s.cards) ? s.cards : []).map(c => ({
          icon: normalizeText(c?.icon || c?.emoji || '✨'),
          title: normalizeText(c?.title || c?.name || ''),
          text: normalizeText(c?.text || c?.desc || c?.description || '')
        })).filter(c => c.title || c.text)
      };
    }
    if (type === 'stats') {
      return {
        type: 'stats',
        title: base.title || 'Số liệu nổi bật',
        subtitle: base.subtitle,
        stats: (Array.isArray(s.stats) ? s.stats : []).map(st => ({
          value: normalizeText(st?.value || st?.number || ''),
          label: normalizeText(st?.label || st?.name || st?.text || '')
        })).filter(st => st.value || st.label)
      };
    }
    if (type === 'compare') {
      const left = s.left || {};
      const right = s.right || {};
      return {
        type: 'compare',
        title: base.title || 'So sánh',
        subtitle: base.subtitle,
        left: {
          title: normalizeText(left.title || 'Ưu điểm'),
          items: (Array.isArray(left.items) ? left.items : typeof left.content === 'string' ? left.content.split('\n') : []).map(x => normalizeText(x)).filter(Boolean)
        },
        right: {
          title: normalizeText(right.title || 'Nhược điểm'),
          items: (Array.isArray(right.items) ? right.items : typeof right.content === 'string' ? right.content.split('\n') : []).map(x => normalizeText(x)).filter(Boolean)
        }
      };
    }
    if (type === 'quote') {
      return {
        type: 'quote',
        quote: normalizeText(s.quote || s.text || ''),
        author: normalizeText(s.author || s.source || ''),
        title: base.title,
        subtitle: base.subtitle
      };
    }
    if (type === 'table') {
      return {
        type: 'table',
        title: base.title || 'Bảng thông tin',
        subtitle: base.subtitle,
        headers: (Array.isArray(s.headers) ? s.headers : []).map(x => normalizeText(x)),
        rows: (Array.isArray(s.rows) ? s.rows : []).map(r => (Array.isArray(r) ? r : [r]).map(x => normalizeText(x)))
      };
    }
    if (type === 'conclusion') {
      return {
        type: 'conclusion',
        title: base.title || 'Kết luận',
        subtitle: base.subtitle,
        bullets: base.bullets
      };
    }

    return {
      type: 'bullets',
      title: base.title || `Slide ${idx + 1}`,
      subtitle: base.subtitle,
      bullets: base.bullets
    };
  });

  return {
    title: normalizeText(data.title || 'Bài trình chiếu'),
    subtitle: normalizeText(data.subtitle || ''),
    author: normalizeText(data.author || 'Astra Genius'),
    theme: String(data.theme || 'midnight').toLowerCase(),
    slides
  };
}

export function createPptxLauncher(raw) {
  const parsed = normalizePptxData(raw);
  const count = parsed.slides.length;
  return createDocLauncher({
    icon: '📊',
    title: `PPTX · ${parsed.title}`,
    meta: `${count} slide · Theme ${parsed.theme} · Bấm để xem hoặc tải .pptx`,
    className: 'doc-launcher-pptx',
    downloadLabel: '⬇ .pptx',
    onDownload: () => downloadPptxFromData(parsed),
    onClick: () => openPptxViewer(parsed, raw)
  });
}

// ============================================================
// HTML PREVIEW CHO TỪNG KIỂU SLIDE
// ============================================================
function renderSafeInline(el, text) {
  const clean = normalizeText(text || '');
  if (window.marked && window.DOMPurify) {
    try {
      const html = (window.marked.parseInline ? window.marked.parseInline(clean) : window.marked.parse(clean));
      el.innerHTML = window.DOMPurify.sanitize(html);
      return;
    } catch {}
  }
  el.textContent = clean;
}

function applySlideBaseStyle(el, theme) {
  el.style.background = `radial-gradient(circle at 12% 12%, rgba(${hexToRgb(theme.accent)}, 0.16), transparent 48%), radial-gradient(circle at 88% 88%, rgba(${hexToRgb(theme.accent2)}, 0.16), transparent 48%), #${theme.bg}`;
  el.style.color = `#${theme.text}`;
  el.style.borderColor = `#${theme.border}`;
}

function buildSlideElement(slide, index, total, themeName) {
  const theme = getPptxTheme(themeName);
  const slideEl = document.createElement('div');
  slideEl.className = 'pptx-slide';
  applySlideBaseStyle(slideEl, theme);

  const type = slide.type || 'bullets';

  // Footer number & brand (trừ cover)
  if (type !== 'cover') {
    const num = document.createElement('div');
    num.className = 'pptx-slide-num';
    num.textContent = `${index + 1} / ${total}`;
    slideEl.appendChild(num);

    const brand = document.createElement('div');
    brand.className = 'pptx-slide-brand';
    brand.textContent = 'ASTRA GENIUS';
    brand.style.color = `#${theme.accent}`;
    slideEl.appendChild(brand);
  }

  if (type === 'cover') {
    slideEl.style.justifyContent = 'center';
    slideEl.style.padding = '32px 40px';

    if (slide.tag) {
      const tag = document.createElement('div');
      tag.className = 'pptx-cover-tag';
      tag.textContent = slide.tag;
      tag.style.background = `rgba(${hexToRgb(theme.accent)}, 0.2)`;
      tag.style.color = `#${theme.accent}`;
      tag.style.border = `1px solid rgba(${hexToRgb(theme.accent)}, 0.5)`;
      slideEl.appendChild(tag);
    }

    const title = document.createElement('div');
    title.className = 'pptx-cover-title';
    title.style.color = `#${theme.text}`;
    renderSafeInline(title, slide.title || '');
    slideEl.appendChild(title);

    if (slide.subtitle) {
      const sub = document.createElement('div');
      sub.className = 'pptx-cover-sub';
      sub.style.color = `#${theme.muted}`;
      renderSafeInline(sub, slide.subtitle);
      slideEl.appendChild(sub);
    }
    return slideEl;
  }

  if (type === 'section') {
    slideEl.style.justifyContent = 'center';
    const num = document.createElement('div');
    num.style.cssText = `font-size:56px;font-weight:900;color:${'#' + theme.accent};opacity:0.35;line-height:1;margin-bottom:4px;`;
    num.textContent = slide.number || String(index + 1).padStart(2, '0');
    slideEl.appendChild(num);

    const title = document.createElement('div');
    title.className = 'pptx-cover-title';
    title.style.color = `#${theme.text}`;
    renderSafeInline(title, slide.title || '');
    slideEl.appendChild(title);

    if (slide.subtitle) {
      const sub = document.createElement('div');
      sub.className = 'pptx-cover-sub';
      sub.style.color = `#${theme.muted}`;
      renderSafeInline(sub, slide.subtitle);
      slideEl.appendChild(sub);
    }
    return slideEl;
  }

  if (type === 'quote') {
    slideEl.style.justifyContent = 'center';
    const wrap = document.createElement('div');
    wrap.className = 'pptx-quote-wrap';
    const mark = document.createElement('div');
    mark.className = 'pptx-quote-mark';
    mark.style.color = `#${theme.accent}`;
    mark.textContent = '“';
    wrap.appendChild(mark);

    const q = document.createElement('div');
    q.className = 'pptx-quote-text';
    q.style.color = `#${theme.text}`;
    renderSafeInline(q, slide.quote || '');
    wrap.appendChild(q);

    if (slide.author) {
      const a = document.createElement('div');
      a.className = 'pptx-quote-author';
      a.style.color = `#${theme.accent}`;
      a.textContent = '— ' + slide.author;
      wrap.appendChild(a);
    }
    slideEl.appendChild(wrap);
    return slideEl;
  }

  // Header chung cho các slide nội dung
  if (slide.title || slide.subtitle) {
    const header = document.createElement('div');
    header.className = 'pptx-slide-header';
    if (slide.title) {
      const t = document.createElement('div');
      t.className = 'pptx-slide-title';
      t.style.color = `#${theme.accent}`;
      renderSafeInline(t, slide.title);
      header.appendChild(t);
    }
    if (slide.subtitle) {
      const s = document.createElement('div');
      s.className = 'pptx-slide-subtitle';
      s.style.color = `#${theme.muted}`;
      renderSafeInline(s, slide.subtitle);
      header.appendChild(s);
    }
    slideEl.appendChild(header);
  }

  const content = document.createElement('div');
  content.className = 'pptx-slide-content';

  if (type === 'cards') {
    const grid = document.createElement('div');
    grid.className = 'pptx-cards-grid';
    (slide.cards || []).forEach((c, i) => {
      const card = document.createElement('div');
      card.className = 'pptx-card';
      const accent = i % 2 === 0 ? theme.accent : theme.accent2;
      card.style.borderTop = `3px solid #${accent}`;

      const ic = document.createElement('div');
      ic.className = 'pptx-card-icon';
      ic.textContent = c.icon || '✨';

      const ct = document.createElement('div');
      ct.className = 'pptx-card-title';
      ct.style.color = `#${accent}`;
      renderSafeInline(ct, c.title);

      const cx = document.createElement('div');
      cx.className = 'pptx-card-text';
      cx.style.color = `#${theme.muted}`;
      renderSafeInline(cx, c.text);

      card.appendChild(ic);
      card.appendChild(ct);
      card.appendChild(cx);
      grid.appendChild(card);
    });
    content.appendChild(grid);
  } else if (type === 'stats') {
    const grid = document.createElement('div');
    grid.className = 'pptx-stats-grid';
    (slide.stats || []).forEach((st, i) => {
      const box = document.createElement('div');
      box.className = 'pptx-stat-box';
      const accent = i % 2 === 0 ? theme.accent : theme.accent3;

      const val = document.createElement('div');
      val.className = 'pptx-stat-value';
      val.style.color = `#${accent}`;
      val.textContent = st.value || '';

      const lbl = document.createElement('div');
      lbl.className = 'pptx-stat-label';
      lbl.style.color = `#${theme.text}`;
      renderSafeInline(lbl, st.label || '');

      box.appendChild(val);
      box.appendChild(lbl);
      grid.appendChild(box);
    });
    content.appendChild(grid);
  } else if (type === 'compare') {
    const grid = document.createElement('div');
    grid.className = 'pptx-compare-grid';

    const makeCol = (col, color) => {
      const div = document.createElement('div');
      div.className = 'pptx-compare-col';
      div.style.borderTop = `4px solid #${color}`;
      const h = document.createElement('div');
      h.className = 'pptx-compare-head';
      h.style.color = `#${color}`;
      renderSafeInline(h, col.title || '');
      div.appendChild(h);
      const ul = document.createElement('ul');
      (col.items || []).forEach(it => {
        const li = document.createElement('li');
        li.style.color = `#${theme.text}`;
        renderSafeInline(li, it);
        ul.appendChild(li);
      });
      div.appendChild(ul);
      return div;
    };

    grid.appendChild(makeCol(slide.left || {}, theme.accent));
    grid.appendChild(makeCol(slide.right || {}, theme.accent2));
    content.appendChild(grid);
  } else if (type === 'table') {
    const wrap = document.createElement('div');
    wrap.className = 'pptx-table-wrap';
    const tbl = document.createElement('table');
    tbl.className = 'pptx-table';

    const thead = document.createElement('thead');
    const trh = document.createElement('tr');
    (slide.headers || []).forEach(h => {
      const th = document.createElement('th');
      th.textContent = h;
      th.style.background = `rgba(${hexToRgb(theme.accent)}, 0.25)`;
      th.style.color = `#${theme.accent}`;
      trh.appendChild(th);
    });
    thead.appendChild(trh);
    tbl.appendChild(thead);

    const tbody = document.createElement('tbody');
    (slide.rows || []).forEach(r => {
      const tr = document.createElement('tr');
      r.forEach(cell => {
        const td = document.createElement('td');
        td.textContent = cell;
        td.style.color = `#${theme.text}`;
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    tbl.appendChild(tbody);
    wrap.appendChild(tbl);
    content.appendChild(wrap);
  } else if (type === 'conclusion') {
    const box = document.createElement('div');
    box.style.cssText = `padding:16px 18px;border-radius:14px;background:rgba(${hexToRgb(theme.accent)},0.12);border:1px solid rgba(${hexToRgb(theme.accent)},0.45);`;
    const ul = document.createElement('ul');
    ul.className = 'pptx-bullet-list';
    ul.style.paddingLeft = '22px';
    (slide.bullets || []).forEach(b => {
      const li = document.createElement('li');
      li.style.color = `#${theme.text}`;
      renderSafeInline(li, b);
      ul.appendChild(li);
    });
    box.appendChild(ul);
    content.appendChild(box);
  } else {
    // bullets mặc định
    const panel = document.createElement('div');
    panel.style.cssText = `padding:16px 20px;border-radius:14px;background:rgba(255,255,255,0.05);border:1px solid rgba(${hexToRgb(theme.accent)},0.25);border-left:4px solid #${theme.accent};`;

    const ul = document.createElement('ul');
    ul.className = 'pptx-bullet-list';
    (slide.bullets || []).forEach(b => {
      const li = document.createElement('li');
      li.style.color = `#${theme.text}`;
      renderSafeInline(li, b);
      ul.appendChild(li);
    });
    panel.appendChild(ul);
    content.appendChild(panel);
  }

  slideEl.appendChild(content);
  return slideEl;
}

// ============================================================
// TẢI PPTX ĐẸP BẰNG PptxGenJS
// ============================================================
function stripMd(text) {
  return normalizeText(text)
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/[*_`#>]/g, '')
    .replace(/\$([^$]+)\$/g, '$1')
    .trim();
}

function addPptxBackground(slide, pptx, theme, isCover = false) {
  slide.background = { color: theme.bg };

  // Vòng tròn trang trí
  slide.addShape(pptx.ShapeType.ellipse, {
    x: 9.6, y: -1.8, w: 5.6, h: 5.6,
    fill: { color: theme.accent, transparency: 88 },
    line: { width: 0 }
  });
  slide.addShape(pptx.ShapeType.ellipse, {
    x: -1.6, y: 4.6, w: 4.8, h: 4.8,
    fill: { color: theme.accent2, transparency: 90 },
    line: { width: 0 }
  });

  if (isCover) {
    // Thanh accent dưới
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 0.65, y: 6.65, w: 3.8, h: 0.14,
      rectRadius: 0.07,
      fill: { color: theme.accent },
      line: { width: 0 }
    });
  } else {
    // Vạch accent trái tiêu đề
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 0.55, y: 0.42, w: 0.09, h: 0.86,
      rectRadius: 0.04,
      fill: { color: theme.accent },
      line: { width: 0 }
    });
  }
}

function addPptxFooter(slide, pptx, theme, idx, total) {
  slide.addText(`${idx + 1} / ${total}`, {
    x: 11.65, y: 7.02, w: 1.1, h: 0.3,
    align: 'right', valign: 'middle',
    fontSize: 9, color: theme.muted, fontFace: 'Arial'
  });
  slide.addText('ASTRA GENIUS', {
    x: 0.6, y: 7.02, w: 2.5, h: 0.3,
    align: 'left', valign: 'middle',
    fontSize: 8.5, bold: true, color: theme.accent, fontFace: 'Arial', transparency: 35
  });
}

function buildPptxSlide(pptx, s, idx, total, parsed, theme) {
  const slide = pptx.addSlide();
  const type = s.type || 'bullets';
  addPptxBackground(slide, pptx, theme, type === 'cover');

  if (type === 'cover') {
    if (s.tag) {
      slide.addShape(pptx.ShapeType.roundRect, {
        x: 0.7, y: 1.35, w: 3.2, h: 0.38, rectRadius: 0.19,
        fill: { color: theme.accent, transparency: 78 },
        line: { color: theme.accent, width: 1 }
      });
      slide.addText(s.tag.toUpperCase(), {
        x: 0.7, y: 1.35, w: 3.2, h: 0.38,
        align: 'center', valign: 'middle',
        fontSize: 10, bold: true, color: theme.accent, fontFace: 'Arial', charSpacing: 1
      });
    }

    slide.addText(stripMd(s.title || parsed.title || 'Bài trình chiếu'), {
      x: 0.65, y: 1.95, w: 11.5, h: 2.1,
      fontSize: 40, bold: true, color: theme.text, fontFace: 'Arial',
      valign: 'top', margin: 0, lineSpacingMultiple: 1.05
    });

    if (s.subtitle) {
      slide.addText(stripMd(s.subtitle), {
        x: 0.68, y: 4.25, w: 10.5, h: 1.15,
        fontSize: 18, color: theme.muted, fontFace: 'Arial',
        valign: 'top', margin: 0, lineSpacingMultiple: 1.25
      });
    }

    if (parsed.author) {
      slide.addText(`✍️  ${parsed.author}`, {
        x: 0.7, y: 5.55, w: 6, h: 0.45,
        fontSize: 13, color: theme.accent, fontFace: 'Arial', margin: 0
      });
    }
    return;
  }

  if (type === 'section') {
    slide.addText(s.number || String(idx + 1).padStart(2, '0'), {
      x: 0.65, y: 1.25, w: 4, h: 1.2,
      fontSize: 64, bold: true, color: theme.accent, transparency: 45, fontFace: 'Arial', margin: 0
    });
    slide.addText(stripMd(s.title || ''), {
      x: 0.68, y: 2.55, w: 11.5, h: 1.5,
      fontSize: 36, bold: true, color: theme.text, fontFace: 'Arial', margin: 0
    });
    if (s.subtitle) {
      slide.addText(stripMd(s.subtitle), {
        x: 0.7, y: 4.15, w: 10.8, h: 1.0,
        fontSize: 16, color: theme.muted, fontFace: 'Arial', margin: 0
      });
    }
    addPptxFooter(slide, pptx, theme, idx, total);
    return;
  }

  if (type === 'quote') {
    slide.addText('“', {
      x: 5.85, y: 0.85, w: 1.6, h: 1.2,
      fontSize: 72, bold: true, color: theme.accent, fontFace: 'Arial', align: 'center', margin: 0
    });
    slide.addText(stripMd(s.quote || ''), {
      x: 1.35, y: 2.05, w: 10.6, h: 2.8,
      fontSize: 25, italic: true, color: theme.text, fontFace: 'Arial',
      align: 'center', valign: 'middle', margin: 0, lineSpacingMultiple: 1.3
    });
    if (s.author) {
      slide.addText(`— ${stripMd(s.author)}`, {
        x: 1.35, y: 5.15, w: 10.6, h: 0.55,
        fontSize: 15, bold: true, color: theme.accent, fontFace: 'Arial',
        align: 'center', margin: 0
      });
    }
    addPptxFooter(slide, pptx, theme, idx, total);
    return;
  }

  // Tiêu đề các slide nội dung
  slide.addText(stripMd(s.title || `Slide ${idx + 1}`), {
    x: 0.8, y: 0.36, w: 11.4, h: 0.62,
    fontSize: 25, bold: true, color: theme.accent, fontFace: 'Arial',
    valign: 'middle', margin: 0
  });
  if (s.subtitle) {
    slide.addText(stripMd(s.subtitle), {
      x: 0.82, y: 0.95, w: 11.2, h: 0.38,
      fontSize: 12.5, color: theme.muted, fontFace: 'Arial', margin: 0
    });
  }

  const contentY = s.subtitle ? 1.48 : 1.28;
  const contentH = 7.5 - contentY - 0.55;

  if (type === 'cards') {
    const cards = (s.cards || []).slice(0, 4);
    const count = cards.length || 1;
    const gap = 0.28;
    const totalW = 12.0;
    const cardW = Math.min(3.2, (totalW - gap * (count - 1)) / count);
    const startX = (13.333 - (cardW * count + gap * (count - 1))) / 2;

    cards.forEach((c, i) => {
      const cx = startX + i * (cardW + gap);
      const accent = i % 2 === 0 ? theme.accent : theme.accent2;
      slide.addShape(pptx.ShapeType.roundRect, {
        x: cx, y: contentY + 0.15, w: cardW, h: Math.min(4.4, contentH - 0.3),
        rectRadius: 0.16,
        fill: { color: theme.panel },
        line: { color: theme.border, width: 1 }
      });
      // thanh màu trên đỉnh thẻ
      slide.addShape(pptx.ShapeType.roundRect, {
        x: cx + 0.16, y: contentY + 0.15, w: cardW - 0.32, h: 0.09,
        rectRadius: 0.04,
        fill: { color: accent }, line: { width: 0 }
      });
      slide.addText(c.icon || '✨', {
        x: cx + 0.18, y: contentY + 0.35, w: 0.8, h: 0.55,
        fontSize: 24, margin: 0
      });
      slide.addText(stripMd(c.title), {
        x: cx + 0.18, y: contentY + 0.98, w: cardW - 0.36, h: 0.62,
        fontSize: 14.5, bold: true, color: accent, fontFace: 'Arial', margin: 0, valign: 'top'
      });
      slide.addText(stripMd(c.text), {
        x: cx + 0.18, y: contentY + 1.68, w: cardW - 0.36, h: Math.min(2.2, contentH - 1.95),
        fontSize: 11.5, color: theme.muted, fontFace: 'Arial', margin: 0, valign: 'top', lineSpacingMultiple: 1.3
      });
    });
  } else if (type === 'stats') {
    const stats = (s.stats || []).slice(0, 4);
    const count = stats.length || 1;
    const gap = 0.3;
    const boxW = Math.min(2.85, (12.0 - gap * (count - 1)) / count);
    const startX = (13.333 - (boxW * count + gap * (count - 1))) / 2;

    stats.forEach((st, i) => {
      const bx = startX + i * (boxW + gap);
      const accent = i % 2 === 0 ? theme.accent : theme.accent3;
      slide.addShape(pptx.ShapeType.roundRect, {
        x: bx, y: contentY + 0.35, w: boxW, h: 3.3,
        rectRadius: 0.16,
        fill: { color: theme.panel },
        line: { color: accent, width: 1.2 }
      });
      slide.addText(st.value || '', {
        x: bx + 0.1, y: contentY + 0.85, w: boxW - 0.2, h: 1.1,
        fontSize: 34, bold: true, color: accent, fontFace: 'Arial',
        align: 'center', valign: 'middle', margin: 0
      });
      slide.addText(stripMd(st.label), {
        x: bx + 0.15, y: contentY + 2.15, w: boxW - 0.3, h: 1.1,
        fontSize: 13, color: theme.text, fontFace: 'Arial',
        align: 'center', valign: 'top', margin: 0, lineSpacingMultiple: 1.25
      });
    });
  } else if (type === 'compare') {
    const colW = 5.85;
    const gap = 0.35;
    const startX = (13.333 - (colW * 2 + gap)) / 2;

    const drawCol = (col, x, color) => {
      slide.addShape(pptx.ShapeType.roundRect, {
        x, y: contentY, w: colW, h: 4.6,
        rectRadius: 0.15,
        fill: { color: theme.panel },
        line: { color: theme.border, width: 1 }
      });
      slide.addShape(pptx.ShapeType.roundRect, {
        x, y: contentY, w: colW, h: 0.58,
        rectRadius: 0.15,
        fill: { color, transparency: 75 },
        line: { color, width: 1 }
      });
      slide.addText(stripMd(col.title || ''), {
        x: x + 0.2, y: contentY + 0.04, w: colW - 0.4, h: 0.5,
        fontSize: 15, bold: true, color, fontFace: 'Arial',
        valign: 'middle', margin: 0
      });

      const items = (col.items || []).slice(0, 6).map(it => ({
        text: stripMd(it),
        options: { bullet: { code: '2022' }, breakLine: true }
      }));
      if (items.length) {
        slide.addText(items, {
          x: x + 0.25, y: contentY + 0.78, w: colW - 0.5, h: 3.55,
          fontSize: 12.5, color: theme.text, fontFace: 'Arial',
          valign: 'top', margin: 0, paraSpaceAfter: 7, lineSpacingMultiple: 1.25
        });
      }
    };

    drawCol(s.left || {}, startX, theme.accent);
    drawCol(s.right || {}, startX + colW + gap, theme.accent2);
  } else if (type === 'table') {
    const headers = (s.headers || []).map(h => ({ text: stripMd(h), options: { bold: true, color: theme.accent, fill: { color: theme.panel2 }, fontSize: 12, fontFace: 'Arial' } }));
    const rows = (s.rows || []).map(r => r.map(cell => ({ text: stripMd(cell), options: { color: theme.text, fontSize: 11.5, fontFace: 'Arial', fill: { color: theme.panel } } })));
    if (headers.length) {
      slide.addTable([headers, ...rows], {
        x: 0.7, y: contentY + 0.1, w: 11.93, h: Math.min(4.8, contentH - 0.2),
        border: { type: 'solid', pt: 0.75, color: theme.border },
        rowH: 0.42,
        autoPage: false
      });
    }
  } else if (type === 'conclusion') {
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 0.75, y: contentY + 0.05, w: 11.83, h: 4.7,
      rectRadius: 0.18,
      fill: { color: theme.panel },
      line: { color: theme.accent, width: 1.2 }
    });
    const bullets = (s.bullets || []).slice(0, 6).map(b => ({
      text: stripMd(b),
      options: { bullet: { code: '2714' }, breakLine: true }
    }));
    if (bullets.length) {
      slide.addText(bullets, {
        x: 1.05, y: contentY + 0.35, w: 11.2, h: 4.1,
        fontSize: 15.5, color: theme.text, fontFace: 'Arial',
        valign: 'top', margin: 0, paraSpaceAfter: 10, lineSpacingMultiple: 1.3
      });
    }
  } else {
    // bullets mặc định
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 0.75, y: contentY + 0.05, w: 11.83, h: 4.7,
      rectRadius: 0.18,
      fill: { color: theme.panel },
      line: { color: theme.border, width: 1 }
    });
    const bullets = (s.bullets || []).slice(0, 7).map(b => ({
      text: stripMd(b),
      options: { bullet: { code: '2022' }, breakLine: true }
    }));
    if (bullets.length) {
      slide.addText(bullets, {
        x: 1.05, y: contentY + 0.35, w: 11.2, h: 4.1,
        fontSize: 15.5, color: theme.text, fontFace: 'Arial',
        valign: 'top', margin: 0, paraSpaceAfter: 10, lineSpacingMultiple: 1.3
      });
    }
  }

  addPptxFooter(slide, pptx, theme, idx, total);
}

export async function downloadPptxFromData(parsed) {
  if (!window.PptxGenJS) {
    showToast('Chưa tải được thư viện tạo PPTX, hãy thử lại sau 1-2 giây');
    return;
  }
  try {
    const pptx = new window.PptxGenJS();
    pptx.layout = 'LAYOUT_WIDE';
    pptx.author = 'Astra Genius';
    pptx.company = 'Astra Genius';
    pptx.title = parsed.title || 'Bài trình chiếu';
    pptx.theme = { headFontFace: 'Arial', bodyFontFace: 'Arial', lang: 'vi-VN' };

    const theme = getPptxTheme(parsed.theme);
    const total = parsed.slides.length;

    parsed.slides.forEach((s, idx) => buildPptxSlide(pptx, s, idx, total, parsed, theme));

    let out;
    try {
      out = await pptx.write({ outputType: 'blob' });
    } catch {
      out = await pptx.write('blob');
    }

    const filename = `${safeFileName(parsed.title)}.pptx`;
    if (out instanceof Blob) {
      downloadBlob(out, filename);
    } else if (out instanceof ArrayBuffer) {
      downloadBlob(new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' }), filename);
    } else if (typeof out === 'string' && out.startsWith('blob:')) {
      const a = document.createElement('a');
      a.href = out;
      a.download = filename;
      a.click();
    } else {
      await pptx.writeFile({ fileName: filename });
    }
    showToast('📊 Đã tải file .pptx');
  } catch (e) {
    console.error('PPTX error:', e);
    showToast('Lỗi tạo PPTX: ' + (e.message || e));
  }
}

// ============================================================
// PPTX VIEWER (HIỆN TRANG + TRÌNH CHIẾU)
// ============================================================
export function openPptxViewer(parsed, raw) {
  const wrap = document.createElement('div');
  wrap.className = 'pptx-viewer';

  const tabs = document.createElement('div');
  tabs.className = 'pptx-tabs';

  const tabPages = document.createElement('button');
  tabPages.className = 'pptx-tab active';
  tabPages.textContent = '🖼️ Hiện trang';

  const tabPresent = document.createElement('button');
  tabPresent.className = 'pptx-tab';
  tabPresent.textContent = '▶ Trình chiếu';

  tabs.appendChild(tabPages);
  tabs.appendChild(tabPresent);
  wrap.appendChild(tabs);

  const content = document.createElement('div');
  wrap.appendChild(content);

  let currentMode = 'pages';
  let currentIndex = 0;
  const total = parsed.slides.length;

  function renderPages() {
    content.innerHTML = '';
    const list = document.createElement('div');
    list.className = 'pptx-slide-list';
    parsed.slides.forEach((s, i) => {
      list.appendChild(buildSlideElement(s, i, total, parsed.theme));
    });
    content.appendChild(list);
  }

  function renderPresentMode() {
    content.innerHTML = '';
    const stage = document.createElement('div');
    stage.style.cssText = 'display:flex;justify-content:center;';
    stage.appendChild(buildSlideElement(parsed.slides[currentIndex], currentIndex, total, parsed.theme));
    content.appendChild(stage);

    const toolbar = document.createElement('div');
    toolbar.className = 'pptx-present-toolbar';

    const prev = document.createElement('button');
    prev.className = 'doc-action-btn';
    prev.textContent = '← Trước';
    prev.disabled = currentIndex <= 0;
    prev.onclick = () => { if (currentIndex > 0) { currentIndex--; renderPresentMode(); } };

    const counter = document.createElement('span');
    counter.className = 'pptx-present-counter';
    counter.textContent = `${currentIndex + 1} / ${total}`;

    const next = document.createElement('button');
    next.className = 'doc-action-btn';
    next.textContent = 'Tiếp →';
    next.disabled = currentIndex >= total - 1;
    next.onclick = () => { if (currentIndex < total - 1) { currentIndex++; renderPresentMode(); } };

    const fullBtn = document.createElement('button');
    fullBtn.className = 'doc-action-btn primary';
    fullBtn.textContent = '⛶ Trình chiếu toàn màn hình';
    fullBtn.onclick = () => openPresentationOverlay(parsed, currentIndex);

    toolbar.appendChild(prev);
    toolbar.appendChild(counter);
    toolbar.appendChild(next);
    toolbar.appendChild(fullBtn);
    content.appendChild(toolbar);
  }

  function updateMode() {
    tabPages.classList.toggle('active', currentMode === 'pages');
    tabPresent.classList.toggle('active', currentMode === 'present');
    if (currentMode === 'pages') renderPages();
    else renderPresentMode();
  }

  tabPages.onclick = () => { currentMode = 'pages'; updateMode(); };
  tabPresent.onclick = () => { currentMode = 'present'; updateMode(); };

  updateMode();

  openViewer({
    icon: '📊',
    title: `Bài trình chiếu · ${parsed.title} (${total} slide)`,
    contentEl: wrap,
    actions: [
      { icon: '⬇', label: 'Tải .pptx trực tiếp', primary: true, onClick: () => downloadPptxFromData(parsed) },
      { icon: '📋', label: 'Copy nội dung', onClick: () => navigator.clipboard.writeText(raw || JSON.stringify(parsed, null, 2)).then(() => showToast('📋 Đã copy nội dung slide')) }
    ]
  });
}

// ============================================================
// OVERLAY TRÌNH CHIẾU TOÀN MÀN HÌNH
// ============================================================
let presentationState = null;

function ensurePresentationOverlay() {
  let overlay = document.getElementById('pptx-present-overlay');
  if (overlay) return overlay;

  overlay = document.createElement('div');
  overlay.id = 'pptx-present-overlay';
  overlay.innerHTML = `
    <div class="pptx-present-top">
      <span id="pptx-present-title"></span>
      <span id="pptx-present-counter"></span>
      <button class="pptx-present-exit" id="pptx-present-exit">Thoát (Esc)</button>
    </div>
    <div class="pptx-present-stage" id="pptx-present-stage"></div>
    <div class="pptx-present-controls">
      <button class="pptx-present-nav" id="pptx-present-prev">← Trước</button>
      <button class="pptx-present-nav" id="pptx-present-next">Tiếp →</button>
    </div>
  `;
  document.body.appendChild(overlay);

  overlay.querySelector('#pptx-present-exit').onclick = closePresentationOverlay;
  overlay.querySelector('#pptx-present-prev').onclick = () => movePresentation(-1);
  overlay.querySelector('#pptx-present-next').onclick = () => movePresentation(1);

  return overlay;
}

function renderPresentationSlide() {
  if (!presentationState) return;
  const { parsed, index } = presentationState;
  const slide = parsed.slides[index];
  if (!slide) return;

  const stage = document.getElementById('pptx-present-stage');
  stage.innerHTML = '';
  stage.appendChild(buildSlideElement(slide, index, parsed.slides.length, parsed.theme));

  document.getElementById('pptx-present-counter').textContent = `${index + 1} / ${parsed.slides.length}`;
  document.getElementById('pptx-present-title').textContent = parsed.title || '';

  document.getElementById('pptx-present-prev').disabled = index <= 0;
  document.getElementById('pptx-present-next').disabled = index >= parsed.slides.length - 1;
}

function movePresentation(delta) {
  if (!presentationState) return;
  const max = presentationState.parsed.slides.length - 1;
  const next = Math.max(0, Math.min(max, presentationState.index + delta));
  if (next === presentationState.index) return;
  presentationState.index = next;
  renderPresentationSlide();
}

function handlePresentationKey(e) {
  if (!presentationState) return;
  if (e.key === 'Escape') closePresentationOverlay();
  else if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
    e.preventDefault();
    movePresentation(1);
  } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
    e.preventDefault();
    movePresentation(-1);
  }
}

export function openPresentationOverlay(parsed, startIndex = 0) {
  const overlay = ensurePresentationOverlay();
  presentationState = { parsed, index: Math.max(0, Math.min(parsed.slides.length - 1, startIndex)) };
  renderPresentationSlide();
  overlay.classList.add('active');
  document.addEventListener('keydown', handlePresentationKey);
}

function closePresentationOverlay() {
  const overlay = document.getElementById('pptx-present-overlay');
  if (overlay) overlay.classList.remove('active');
  document.removeEventListener('keydown', handlePresentationKey);
  presentationState = null;
}

// ============================================================
// XỬ LÝ KHỐI TRONG CHAT (BAO GỒM ALIAS)
// ============================================================
export function processDocxBlocks(el) {
  el.querySelectorAll('code.language-docx, code.language-word, code.language-doc, code.language-document').forEach(c => {
    const pre = c.closest('pre');
    if (!pre || pre.dataset.docxDone) return;
    pre.dataset.docxDone = '1';
    const raw = c.textContent || '';
    pre.replaceWith(createDocxLauncher(raw));
  });
}

export function processPptxBlocks(el) {
  el.querySelectorAll('code.language-pptx, code.language-ppt, code.language-powerpoint, code.language-slide, code.language-slides, code.language-presentation').forEach(c => {
    const pre = c.closest('pre');
    if (!pre || pre.dataset.pptxDone) return;
    pre.dataset.pptxDone = '1';
    const raw = c.textContent || '';
    pre.replaceWith(createPptxLauncher(raw));
  });
}
