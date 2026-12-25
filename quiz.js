import {
  normalizeText,
  formatChemFormulas,
  uid,
  showToast,
  gzipStringToBase64,
  gunzipBase64ToStr,
  esc
} from './utils.js';
import { renderRichText } from './renderer.js';

const LAST_QUIZ_KEY = 'tm_last_quiz_v1';

// ============================================================
// 0. CSS NÂNG CẤP ĐƯỢC INJECT TỰ ĐỘNG (KHÔNG CẦN SỬA app.css)
// ============================================================
(function injectQuizExtraStyles() {
  if (document.getElementById('quiz-extra-styles')) return;
  const style = document.createElement('style');
  style.id = 'quiz-extra-styles';
  style.textContent = `
    .quiz-card {
      position: relative;
      border-radius: 18px;
      border: 1px solid rgba(251, 191, 36, 0.35);
      background: linear-gradient(160deg, rgba(23, 30, 48, 0.96), rgba(11, 16, 28, 0.98));
      color: #e5e7eb;
      padding: 18px 18px 16px;
      font-family: 'Inter', system-ui, sans-serif;
      box-shadow: 0 18px 45px -18px rgba(0, 0, 0, 0.8), 0 0 22px -10px rgba(251, 191, 36, 0.45);
      overflow: hidden;
    }
    html[data-theme="LIGHT"] .quiz-card {
      background: #ffffff;
      color: #0f172a;
      border-color: #d1d5db;
      box-shadow: 0 12px 32px -16px rgba(0, 0, 0, 0.25);
    }
    .quiz-card::before {
      content: '';
      position: absolute;
      inset: -2px;
      border-radius: 19px;
      padding: 1px;
      background: linear-gradient(120deg, rgba(251,191,36,0.7), rgba(244,114,182,0.55), rgba(139,92,246,0.55), rgba(251,191,36,0.7));
      background-size: 300% 300%;
      -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
      -webkit-mask-composite: xor;
      mask-composite: exclude;
      pointer-events: none;
      animation: quizBorderShift 8s linear infinite;
    }
    @keyframes quizBorderShift {
      0% { background-position: 0% 50%; }
      50% { background-position: 100% 50%; }
      100% { background-position: 0% 50%; }
    }
    .quiz-card-title {
      font-size: 17px;
      font-weight: 800;
      color: var(--accent, #fbbf24);
      margin-bottom: 12px;
      line-height: 1.4;
    }
    html[data-theme="LIGHT"] .quiz-card-title { color: #b45309; }

    /* Mode bar */
    .quiz-mode-bar {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
      margin-bottom: 14px;
    }
    .quiz-mode-tab {
      padding: 7px 13px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 700;
      border: 1px solid var(--border-2, rgba(255,255,255,0.15));
      background: rgba(255,255,255,0.04);
      color: var(--text-dim, #9ca3af);
      cursor: pointer;
      transition: all 0.18s;
    }
    .quiz-mode-tab:hover {
      color: var(--accent, #fbbf24);
      border-color: var(--accent, #fbbf24);
      transform: translateY(-1px);
    }
    .quiz-mode-tab.active {
      background: linear-gradient(135deg, var(--accent, #fbbf24), var(--accent-2, #f472b6));
      color: #0f172a;
      border-color: transparent;
      box-shadow: 0 6px 18px -8px rgba(251,191,36,0.7);
    }

    /* Question block */
    .quiz-q {
      margin-bottom: 16px;
      padding: 12px 13px;
      border-radius: 13px;
      background: rgba(255,255,255,0.035);
      border: 1px solid rgba(255,255,255,0.09);
      animation: quizQIn 0.3s ease both;
    }
    html[data-theme="LIGHT"] .quiz-q {
      background: #f8fafc;
      border-color: #e2e8f0;
    }
    @keyframes quizQIn {
      from { opacity: 0; transform: translateY(8px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .quiz-q-label {
      font-size: 14.5px;
      font-weight: 700;
      margin-bottom: 10px;
      line-height: 1.55;
    }
    .quiz-radio-group {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    @media (min-width: 560px) {
      .quiz-radio-group { flex-direction: row; flex-wrap: wrap; gap: 8px 14px; }
    }
    .quiz-radio-label {
      display: inline-flex;
      align-items: center;
      gap: 9px;
      padding: 8px 11px;
      border-radius: 10px;
      border: 1px solid rgba(255,255,255,0.1);
      background: rgba(255,255,255,0.025);
      cursor: pointer;
      transition: all 0.15s;
      font-size: 14px;
      line-height: 1.45;
      user-select: none;
      flex: 1 1 auto;
      min-width: 150px;
    }
    html[data-theme="LIGHT"] .quiz-radio-label {
      background: #ffffff;
      border-color: #e2e8f0;
    }
    .quiz-radio-label:hover {
      border-color: var(--accent, #fbbf24);
      background: rgba(251,191,36,0.08);
      transform: translateY(-1px);
    }
    .quiz-radio-label input[type="radio"],
    .quiz-radio-label input[type="checkbox"] {
      appearance: none;
      -webkit-appearance: none;
      width: 20px;
      height: 20px;
      border-radius: 50%;
      border: 2px solid rgba(148, 163, 184, 0.75);
      background: transparent;
      display: inline-grid;
      place-content: center;
      margin: 0;
      cursor: pointer;
      transition: all 0.15s ease;
      flex-shrink: 0;
    }
    .quiz-radio-label input[type="checkbox"] { border-radius: 6px; }
    .quiz-radio-label input[type="radio"]:checked,
    .quiz-radio-label input[type="checkbox"]:checked {
      border-color: var(--accent, #fbbf24);
      background: var(--accent, #fbbf24);
      box-shadow: inset 0 0 0 4px #111827;
    }
    html[data-theme="LIGHT"] .quiz-radio-label input[type="radio"]:checked,
    html[data-theme="LIGHT"] .quiz-radio-label input[type="checkbox"]:checked {
      box-shadow: inset 0 0 0 4px #ffffff;
    }
    .quiz-radio-label.is-correct-opt {
      border-color: rgba(34,197,94,0.75) !important;
      background: rgba(34,197,94,0.12) !important;
    }
    .quiz-radio-label.is-wrong-opt {
      border-color: rgba(239,68,68,0.75) !important;
      background: rgba(239,68,68,0.12) !important;
    }
    .quiz-opt-text.is-correct-opt {
      color: #4ade80;
      font-weight: 700;
    }
    .quiz-opt-text.is-wrong-opt {
      color: #f87171;
      text-decoration: line-through;
    }
    .quiz-textarea {
      width: 100%;
      min-height: 80px;
      padding: 10px 12px;
      border-radius: 10px;
      border: 1px solid var(--border-2, rgba(255,255,255,0.18));
      background: rgba(0,0,0,0.25);
      color: var(--text, #e5e7eb);
      font-size: 14px;
      line-height: 1.5;
      resize: vertical;
      outline: none;
      margin-top: 6px;
      font-family: inherit;
    }
    html[data-theme="LIGHT"] .quiz-textarea {
      background: #ffffff;
      color: #0f172a;
      border-color: #cbd5e1;
    }
    .quiz-opt-hidden { display: none !important; }

    /* Buttons */
    .quiz-confirm-btn {
      width: 100%;
      margin-top: 14px;
      padding: 13px 18px;
      border-radius: 999px;
      background: linear-gradient(135deg, var(--accent, #fbbf24), var(--accent-2, #f472b6));
      color: #0f172a;
      font-weight: 800;
      font-size: 14px;
      border: none;
      cursor: pointer;
      transition: transform 0.15s, box-shadow 0.2s, filter 0.15s;
      box-shadow: 0 8px 22px -8px rgba(251,191,36,0.65);
    }
    .quiz-confirm-btn:hover:not(:disabled) {
      transform: translateY(-2px);
      filter: brightness(1.06);
      box-shadow: 0 12px 28px -8px rgba(251,191,36,0.85);
    }
    .quiz-confirm-btn:active:not(:disabled) { transform: scale(0.97); }
    .quiz-confirm-btn:disabled { opacity: 0.45; cursor: not-allowed; }

    .quiz-nav-btn {
      flex: 1;
      padding: 10px 14px;
      border-radius: 999px;
      font-weight: 700;
      font-size: 13px;
      cursor: pointer;
      border: 1px solid var(--border-2, rgba(255,255,255,0.18));
      background: rgba(255,255,255,0.06);
      color: var(--text, #e5e7eb);
      transition: all 0.15s;
    }
    .quiz-nav-btn:hover:not(:disabled) {
      border-color: var(--accent, #fbbf24);
      color: var(--accent, #fbbf24);
      transform: translateY(-1px);
    }
    .quiz-nav-btn:disabled { opacity: 0.4; cursor: not-allowed; }
    .quiz-nav-btn.primary {
      background: linear-gradient(135deg, var(--accent, #fbbf24), var(--accent-2, #f472b6));
      color: #0f172a;
      border-color: transparent;
    }
    .quiz-step-nav {
      display: flex;
      justify-content: space-between;
      gap: 10px;
      margin-top: 14px;
    }
    .quiz-step-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 8px;
      font-size: 12.5px;
      color: var(--text-dim, #9ca3af);
      font-weight: 600;
    }
    .quiz-progress-bar {
      height: 7px;
      border-radius: 999px;
      background: rgba(255,255,255,0.08);
      overflow: hidden;
      margin-bottom: 14px;
    }
    .quiz-progress-fill {
      height: 100%;
      border-radius: 999px;
      background: linear-gradient(90deg, var(--accent, #fbbf24), var(--accent-2, #f472b6), #8b5cf6);
      background-size: 200% 100%;
      animation: quizProgressShine 2.4s linear infinite;
      transition: width 0.3s ease;
    }
    @keyframes quizProgressShine {
      0% { background-position: 0% 50%; }
      100% { background-position: 200% 50%; }
    }

    /* Grading */
    .quiz-grade-banner {
      margin-bottom: 14px;
      padding: 12px 14px;
      border-radius: 13px;
      background: linear-gradient(135deg, rgba(34,197,94,0.18), rgba(251,191,36,0.14));
      border: 1px solid rgba(251,191,36,0.45);
      font-size: 14px;
      font-weight: 800;
      color: var(--accent, #fbbf24);
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
    }
    .quiz-grade-banner.is-perfect {
      border-color: rgba(34,197,94,0.75);
      color: #4ade80;
    }
    .quiz-q-status {
      margin-top: 8px;
      font-size: 12.5px;
      font-weight: 600;
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      align-items: center;
    }
    .quiz-q-status.ok { color: #4ade80; }
    .quiz-q-status.bad { color: #f87171; }
    .quiz-q-status .correct-ans {
      color: var(--accent, #fbbf24);
      font-weight: 600;
    }

    /* Sub-mode bar for game */
    .quiz-submode-bar {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
      margin-bottom: 12px;
      padding: 6px;
      border-radius: 12px;
      background: rgba(255,255,255,0.04);
      border: 1px solid rgba(255,255,255,0.1);
    }
    .quiz-submode-btn {
      padding: 6px 11px;
      border-radius: 8px;
      font-size: 12px;
      font-weight: 700;
      border: 1px solid transparent;
      background: transparent;
      color: var(--text-dim, #9ca3af);
      cursor: pointer;
      transition: all 0.15s;
    }
    .quiz-submode-btn:hover { color: var(--accent, #fbbf24); }
    .quiz-submode-btn.active {
      background: linear-gradient(135deg, var(--accent, #fbbf24), var(--accent-2, #f472b6));
      color: #0f172a;
    }

    /* Boss */
    .boss-arena {
      position: relative;
      border-radius: 16px;
      padding: 14px 16px;
      background:
        radial-gradient(circle at 20% 20%, rgba(239,68,68,0.22), transparent 55%),
        radial-gradient(circle at 80% 80%, rgba(139,92,246,0.18), transparent 55%),
        linear-gradient(160deg, rgba(15,23,42,0.95), rgba(30,41,59,0.92));
      border: 1px solid rgba(239,68,68,0.45);
      margin-bottom: 14px;
      overflow: hidden;
      box-shadow: inset 0 0 40px -16px rgba(239,68,68,0.5);
    }
    .boss-arena.shake { animation: bossShake 0.35s ease; }
    @keyframes bossShake {
      0%, 100% { transform: translateX(0); }
      25% { transform: translateX(-5px); }
      75% { transform: translateX(5px); }
    }
    .boss-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }
    .boss-avatar {
      font-size: 42px;
      line-height: 1;
      filter: drop-shadow(0 0 14px rgba(239,68,68,0.65));
      animation: bossFloat 2.4s ease-in-out infinite;
      transition: transform 0.15s;
    }
    .boss-avatar.hit { animation: bossHit 0.3s ease; }
    .boss-avatar.crit-hit { animation: bossCrit 0.45s ease; }
    @keyframes bossFloat {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-5px); }
    }
    @keyframes bossHit {
      0% { transform: scale(1); }
      40% { transform: scale(0.82) rotate(-10deg); }
      100% { transform: scale(1); }
    }
    @keyframes bossCrit {
      0% { transform: scale(1); }
      30% { transform: scale(0.7) rotate(14deg); filter: brightness(1.6); }
      70% { transform: scale(1.15) rotate(-6deg); }
      100% { transform: scale(1); }
    }
    .boss-hp-wrap { flex: 1; min-width: 170px; }
    .boss-hp-label {
      display: flex;
      justify-content: space-between;
      gap: 8px;
      font-size: 12px;
      font-weight: 700;
      color: #fca5a5;
      margin-bottom: 5px;
      flex-wrap: wrap;
    }
    .boss-hp-bar {
      height: 16px;
      border-radius: 999px;
      background: rgba(0,0,0,0.55);
      border: 1px solid rgba(239,68,68,0.55);
      overflow: hidden;
      position: relative;
    }
    .boss-hp-fill {
      height: 100%;
      background: linear-gradient(90deg, #ef4444, #f97316, #fbbf24);
      background-size: 200% 100%;
      animation: hpShine 2s linear infinite;
      transition: width 0.4s cubic-bezier(0.34,1.56,0.64,1);
    }
    @keyframes hpShine {
      0% { background-position: 0% 50%; }
      100% { background-position: 200% 50%; }
    }
    .boss-stats {
      display: flex;
      gap: 10px;
      align-items: center;
      flex-wrap: wrap;
      font-size: 13px;
      font-weight: 700;
    }
    .boss-dmg-float {
      position: absolute;
      right: 22px;
      top: 26px;
      font-size: 20px;
      font-weight: 900;
      color: #fbbf24;
      text-shadow: 0 0 12px rgba(251,191,36,0.9);
      pointer-events: none;
      animation: bossDmgFloat 1.1s ease-out forwards;
    }
    .boss-dmg-float.crit {
      color: #f87171;
      font-size: 25px;
      text-shadow: 0 0 18px rgba(239,68,68,0.95);
    }
    @keyframes bossDmgFloat {
      0% { opacity: 0; transform: translateY(12px) scale(0.8); }
      25% { opacity: 1; transform: translateY(-4px) scale(1.15); }
      100% { opacity: 0; transform: translateY(-46px) scale(1); }
    }
    .quiz-feedback-box {
      padding: 10px 12px;
      border-radius: 11px;
      font-size: 13px;
      font-weight: 600;
      margin-top: 10px;
      animation: quizQIn 0.25s ease;
    }
    .quiz-feedback-box.ok { background: rgba(34,197,94,0.15); border: 1px solid rgba(34,197,94,0.45); color: #4ade80; }
    .quiz-feedback-box.bad { background: rgba(239,68,68,0.15); border: 1px solid rgba(239,68,68,0.45); color: #f87171; }
    .quiz-feedback-box.info { background: rgba(251,191,36,0.12); border: 1px solid rgba(251,191,36,0.4); color: var(--accent, #fbbf24); }

    /* Bet */
    .bet-top-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 11px 14px;
      border-radius: 13px;
      background: linear-gradient(135deg, rgba(251,191,36,0.16), rgba(244,114,182,0.1));
      border: 1px solid rgba(251,191,36,0.4);
      margin-bottom: 12px;
      font-weight: 800;
      font-size: 14px;
      color: var(--accent, #fbbf24);
      flex-wrap: wrap;
      gap: 8px;
    }
    .bet-conf-label {
      font-size: 12.5px;
      font-weight: 600;
      color: var(--text-dim, #9ca3af);
      margin-bottom: 6px;
    }
    .bet-conf-row {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
      margin-bottom: 12px;
    }
    .bet-conf-btn {
      flex: 1;
      min-width: 110px;
      padding: 9px 10px;
      border-radius: 11px;
      border: 1.5px solid var(--border-2, rgba(255,255,255,0.18));
      background: rgba(255,255,255,0.04);
      color: var(--text, #e5e7eb);
      font-size: 12.5px;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.15s;
      text-align: center;
    }
    .bet-conf-btn small {
      display: block;
      font-size: 11px;
      font-weight: 500;
      color: var(--text-dim, #9ca3af);
      margin-top: 2px;
    }
    .bet-conf-btn.active {
      border-color: var(--accent, #fbbf24);
      background: rgba(251,191,36,0.18);
      box-shadow: 0 0 18px -6px rgba(251,191,36,0.75);
      color: var(--accent, #fbbf24);
    }
    .bet-rank-card {
      padding: 16px;
      border-radius: 15px;
      background: linear-gradient(160deg, rgba(251,191,36,0.14), rgba(139,92,246,0.14));
      border: 1px solid var(--accent, #fbbf24);
      text-align: center;
      margin-bottom: 12px;
      animation: quizQIn 0.3s ease;
    }
    .bet-rank-title {
      font-size: 18px;
      font-weight: 800;
      color: var(--accent, #fbbf24);
      margin-bottom: 6px;
    }
    .bet-hole-item {
      padding: 9px 11px;
      border-radius: 9px;
      background: rgba(239,68,68,0.1);
      border: 1px solid rgba(239,68,68,0.35);
      margin-top: 6px;
      font-size: 12.5px;
      line-height: 1.5;
    }

    /* Roguelike */
    .rogue-top-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
      padding: 11px 13px;
      border-radius: 13px;
      background: rgba(255,255,255,0.04);
      border: 1px solid var(--border-2, rgba(255,255,255,0.18));
      margin-bottom: 12px;
    }
    .rogue-streak {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 15px;
      font-weight: 700;
      color: var(--text-dim, #9ca3af);
    }
    .rogue-dot {
      width: 14px;
      height: 14px;
      border-radius: 50%;
      border: 2px solid var(--border-2, rgba(255,255,255,0.25));
      background: transparent;
      display: inline-block;
      transition: all 0.25s;
    }
    .rogue-dot.on {
      background: var(--accent, #fbbf24);
      border-color: var(--accent, #fbbf24);
      box-shadow: 0 0 12px rgba(251,191,36,0.8);
      transform: scale(1.1);
    }
    .rogue-tray {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
      align-items: center;
    }
    .rogue-card-btn {
      padding: 6px 10px;
      border-radius: 9px;
      font-size: 11.5px;
      font-weight: 700;
      border: 1px solid rgba(251,191,36,0.5);
      background: rgba(15,23,42,0.85);
      color: var(--accent, #fbbf24);
      cursor: pointer;
      transition: all 0.15s;
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .rogue-card-btn:hover:not(:disabled) {
      background: rgba(251,191,36,0.22);
      transform: translateY(-2px);
      box-shadow: 0 6px 16px -6px rgba(251,191,36,0.7);
    }
    .rogue-card-btn:disabled { opacity: 0.4; cursor: not-allowed; }
    .rogue-reward-box {
      padding: 16px;
      border-radius: 15px;
      background: linear-gradient(160deg, rgba(139,92,246,0.2), rgba(15,23,42,0.94));
      border: 1px solid rgba(139,92,246,0.55);
      text-align: center;
      margin: 10px 0;
      animation: quizQIn 0.3s ease;
    }
    .rogue-reward-title {
      font-size: 15px;
      font-weight: 800;
      color: var(--accent, #fbbf24);
      margin-bottom: 12px;
    }
    .rogue-reward-cards {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 10px;
    }
    .rogue-reward-card {
      padding: 12px 10px;
      border-radius: 13px;
      background: var(--bg-2, #111827);
      border: 1px solid var(--border-2, rgba(255,255,255,0.18));
      cursor: pointer;
      transition: all 0.18s;
      text-align: left;
    }
    .rogue-reward-card:hover {
      border-color: var(--accent, #fbbf24);
      transform: translateY(-4px);
      box-shadow: 0 10px 24px -8px rgba(251,191,36,0.6);
    }
    .rogue-reward-card .rc-icon { font-size: 22px; margin-bottom: 4px; }
    .rogue-reward-card .rc-name { font-size: 13px; font-weight: 800; color: var(--text, #e5e7eb); }
    .rogue-reward-card .rc-desc { font-size: 11.5px; color: var(--text-dim, #9ca3af); margin-top: 3px; line-height: 1.45; }

    /* Launcher box in chat */
    .quiz-launcher-box {
      display: flex;
      align-items: center;
      gap: 12px;
      width: 100%;
      max-width: 520px;
      margin: 10px 0;
      padding: 12px 14px;
      border-radius: 14px;
      background: linear-gradient(135deg, rgba(251,191,36,0.14), rgba(244,114,182,0.10));
      border: 1px solid rgba(251,191,36,0.45);
      color: var(--text, #e5e7eb);
      cursor: pointer;
      text-align: left;
      transition: transform 0.15s, box-shadow 0.2s, border-color 0.2s;
      box-shadow: 0 6px 20px -10px rgba(0,0,0,0.6);
    }
    .quiz-launcher-box:hover {
      transform: translateY(-2px);
      border-color: var(--accent, #fbbf24);
      box-shadow: 0 10px 26px -10px rgba(251,191,36,0.55);
    }
    .quiz-launcher-box:active { transform: scale(0.985); }
    .quiz-launcher-icon {
      width: 42px;
      height: 42px;
      border-radius: 12px;
      background: linear-gradient(135deg, var(--accent, #fbbf24), var(--accent-2, #f472b6));
      color: #0f172a;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 20px;
      flex-shrink: 0;
    }
    .quiz-launcher-info { flex: 1; min-width: 0; }
    .quiz-launcher-title {
      font-size: 13.5px;
      font-weight: 800;
      color: var(--accent, #fbbf24);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .quiz-launcher-meta {
      font-size: 11.5px;
      color: var(--text-dim, #9ca3af);
      margin-top: 2px;
      display: flex;
      gap: 6px;
      align-items: center;
      flex-wrap: wrap;
    }
    .quiz-launcher-badge {
      padding: 1px 7px;
      border-radius: 999px;
      background: rgba(34,197,94,0.2);
      border: 1px solid rgba(34,197,94,0.45);
      color: #4ade80;
      font-size: 10.5px;
      font-weight: 700;
    }
    .quiz-launcher-badge.warn {
      background: rgba(251,191,36,0.2);
      border-color: rgba(251,191,36,0.5);
      color: var(--accent, #fbbf24);
    }
    .quiz-launcher-badge.danger {
      background: rgba(239,68,68,0.2);
      border-color: rgba(239,68,68,0.5);
      color: #f87171;
    }
    .quiz-launcher-arrow {
      font-size: 16px;
      color: var(--accent, #fbbf24);
      flex-shrink: 0;
      transition: transform 0.15s;
    }
    .quiz-launcher-box:hover .quiz-launcher-arrow { transform: translateX(3px); }

    /* Stats row */
    .quiz-stats-row {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
      margin-top: 10px;
    }
    .quiz-stat-pill {
      padding: 4px 9px;
      border-radius: 999px;
      font-size: 11.5px;
      font-weight: 700;
      background: rgba(255,255,255,0.06);
      border: 1px solid rgba(255,255,255,0.14);
      color: var(--text-dim, #9ca3af);
    }

    /* Confetti */
    .quiz-confetti-wrap {
      position: absolute;
      inset: 0;
      pointer-events: none;
      overflow: hidden;
      z-index: 2;
    }
    .quiz-confetti {
      position: absolute;
      width: 8px;
      height: 8px;
      border-radius: 2px;
      opacity: 0.9;
      animation: quizConfettiFall linear forwards;
    }
    @keyframes quizConfettiFall {
      0% { transform: translateY(-10px) rotate(0deg); opacity: 1; }
      100% { transform: translateY(320px) rotate(540deg); opacity: 0; }
    }
  `;
  document.head.appendChild(style);
})();

// ============================================================
// 1. ÂM THANH NHẸ (WEB AUDIO, KHÔNG CẦN FILE)
// ============================================================
let audioCtx = null;
function playTone(freq, duration, type = 'sine', gainVal = 0.035) {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.value = gainVal;
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch {}
}
function sfx(kind) {
  if (kind === 'correct') {
    playTone(660, 0.12, 'triangle');
    setTimeout(() => playTone(880, 0.15, 'triangle'), 90);
  } else if (kind === 'wrong') {
    playTone(220, 0.2, 'sawtooth', 0.025);
  } else if (kind === 'crit') {
    playTone(880, 0.1, 'square', 0.035);
    setTimeout(() => playTone(1320, 0.16, 'square', 0.035), 80);
  } else if (kind === 'win') {
    [523, 659, 784, 1046].forEach((f, i) =>
      setTimeout(() => playTone(f, 0.16, 'triangle'), i * 110)
    );
  } else if (kind === 'lose') {
    [330, 262, 196].forEach((f, i) =>
      setTimeout(() => playTone(f, 0.22, 'sawtooth', 0.025), i * 160)
    );
  }
}

// ============================================================
// 2. LƯU / ĐỌC QUIZ GẦN NHẤT & TIẾN TRÌNH
// ============================================================
export function saveLastQuiz(quiz) {
  try { localStorage.setItem(LAST_QUIZ_KEY, JSON.stringify(quiz)); } catch {}
}

export function getLastQuiz() {
  try {
    const raw = localStorage.getItem(LAST_QUIZ_KEY);
    if (!raw) return null;
    const q = JSON.parse(raw);
    if (q && Array.isArray(q.questions) && q.questions.length) return q;
  } catch {}
  return null;
}

function hashStr(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) {
    h = ((h << 5) + h) ^ str.charCodeAt(i);
  }
  return (h >>> 0).toString(36);
}

export function getQuizKey(quiz) {
  const sig =
    (quiz?.title || '') +
    '|' +
    (quiz?.questions || [])
      .map(q => (q.label || '') + ':' + (q.options || []).join(','))
      .join('||');
  return 'tm_quiz_state_' + hashStr(sig);
}

function loadQuizState(quiz) {
  try {
    const raw = localStorage.getItem(getQuizKey(quiz));
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function saveQuizState(quiz, st) {
  try { localStorage.setItem(getQuizKey(quiz), JSON.stringify(st)); } catch {}
}

function clearQuizState(quiz) {
  try { localStorage.removeItem(getQuizKey(quiz)); } catch {}
}

async function packQuizData(obj) {
  const json = JSON.stringify(obj);
  const { mode, data } = await gzipStringToBase64(json);
  return `[ASTRA-QUIZ-PACK:v1:${mode}]${data}[/ASTRA-QUIZ-PACK]`;
}

export function formatQuizReadable(data) {
  const lines = [
    `📋 ${data.title || 'Biểu mẫu / Quiz'}${
      data.submittedAt ? ' — ' + new Date(data.submittedAt).toLocaleString('vi-VN') : ''
    }`
  ];
  if (data.graded) lines.push(`🏆 Điểm: ${data.score}/${data.totalGradable} câu đúng`);
  (data.answers || []).forEach(a => {
    const val = Array.isArray(a.value) ? a.value.join(', ') : (a.value || '(bỏ trống)');
    const mark = a.isCorrect === true ? ' ✅' : a.isCorrect === false ? ' ❌' : '';
    lines.push(`• ${a.label}: ${val}${mark}`);
  });
  return normalizeText(lines.join('\n'));
}

async function decodeQuizPackString(mode, b64) {
  let jsonStr;
  if (mode === 'gz') jsonStr = await gunzipBase64ToStr(b64);
  else jsonStr = decodeURIComponent(escape(atob(b64)));
  return JSON.parse(jsonStr);
}

export async function unpackQuizPacksInText(text) {
  const regex = /\[ASTRA-QUIZ-PACK:v1:(gz|raw)\]([\s\S]*?)\[\/ASTRA-QUIZ-PACK\]/g;
  let match;
  const parts = [];
  while ((match = regex.exec(text || '')) !== null) {
    try {
      const data = await decodeQuizPackString(match[1], match[2].trim());
      parts.push(formatQuizReadable(data));
    } catch (e) {
      parts.push('[Không giải nén được gói quiz: ' + e.message + ']');
    }
  }
  return parts.join('\n\n');
}

// ============================================================
// 3. LỌC BỎ CÂU HỎI RÁC ("Ý TƯỞNG BỔ SUNG"...)
// ============================================================
export function sanitizeQuizData(quiz) {
  if (!quiz || !Array.isArray(quiz.questions)) return quiz;

  const junkRe = /ý tưởng bổ sung|y tuong bo sung|ghi chú thêm|nhận xét thêm|nhận xét của bạn|ý kiến bổ sung|extra/i;

  quiz.questions = quiz.questions.filter(q => {
    if (!q) return false;
    const lbl = normalizeText(q.label || '');
    if (!lbl.trim()) return false;

    const isTextArea = q.type === 'textarea' || q.type === 'text' || !Array.isArray(q.options) || !q.options.length;
    const rawAns = q.answer ?? q.correct ?? q.correctAnswer;
    const noAnswer = rawAns === undefined || rawAns === null || rawAns === '';

    if (isTextArea && noAnswer && junkRe.test(lbl)) return false;
    return true;
  });

  return quiz;
}

// ============================================================
// 4. CHẤM ĐIỂM
// ============================================================
function norm(v) {
  return normalizeText(v ?? '').trim().toLowerCase();
}

function matchSingleOption(selectedRaw, correctRaw, options = []) {
  const sel = norm(selectedRaw);
  if (!sel) return false;

  if (typeof correctRaw === 'number' && Number.isFinite(correctRaw)) {
    const by0 = options[correctRaw];
    const by1 = options[correctRaw - 1];
    return (by0 && norm(by0) === sel) || (by1 && norm(by1) === sel);
  }

  const corr = norm(correctRaw);
  if (!corr) return false;
  if (sel === corr) return true;

  const letterMap = { a: 0, b: 1, c: 2, d: 3, e: 4, f: 5 };
  if (corr.length === 1 && letterMap[corr] !== undefined) {
    const idx = letterMap[corr];
    const opt = options[idx];
    if (opt && norm(opt) === sel) return true;
  }
  if (/^\d+$/.test(corr)) {
    const n = parseInt(corr, 10);
    const opt0 = options[n - 1];
    if (opt0 && norm(opt0) === sel) return true;
  }

  const stripPrefix = s => s.replace(/^[a-d0-9]+[\)\.\:\-]\s*/i, '').trim();
  if (stripPrefix(sel) === stripPrefix(corr)) return true;

  if (corr.length >= 2 && sel.includes(corr)) {
    const hits = options.filter(o => norm(o).includes(corr));
    if (hits.length === 1) return true;
  }
  return false;
}

function isQuestionCorrect(q, selectedValue) {
  const rawCorrect = q.answer ?? q.correct ?? q.correctAnswer;
  const hasCorrect = rawCorrect !== undefined && rawCorrect !== null && rawCorrect !== '';
  if (!hasCorrect) return null;

  const opts = Array.isArray(q.options) ? q.options : [];
  if (q.type === 'checkbox') {
    const selectedArr = Array.isArray(selectedValue) ? selectedValue : [selectedValue];
    const correctArr = Array.isArray(rawCorrect)
      ? rawCorrect
      : String(rawCorrect).split(',').map(s => s.trim()).filter(Boolean);
    if (selectedArr.length !== correctArr.length) return false;
    return correctArr.every(c => selectedArr.some(s => matchSingleOption(s, c, opts)));
  }

  if (q.type === 'textarea' || q.type === 'text' || !q.type) {
    return norm(selectedValue) === norm(rawCorrect);
  }

  return matchSingleOption(selectedValue, rawCorrect, opts);
}

function getCorrectAnswerDisplay(q) {
  const raw = q.answer ?? q.correct ?? q.correctAnswer;
  if (raw === undefined || raw === null || raw === '') return '';
  const opts = Array.isArray(q.options) ? q.options : [];
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return opts[raw] || opts[raw - 1] || String(raw);
  }
  if (typeof raw === 'string') {
    const c = norm(raw);
    const letterMap = { a: 0, b: 1, c: 2, d: 3, e: 4, f: 5 };
    if (c.length === 1 && letterMap[c] !== undefined && opts[letterMap[c]]) {
      return opts[letterMap[c]];
    }
    if (/^\d+$/.test(c) && opts[parseInt(c, 10) - 1]) {
      return opts[parseInt(c, 10) - 1];
    }
  }
  return Array.isArray(raw) ? raw.join(', ') : String(raw);
}

function gradeQuiz(quiz, answers) {
  const questions = Array.isArray(quiz.questions) ? quiz.questions : [];
  const gradedAnswers = answers.map((a, idx) => {
    const q = questions[idx] || {};
    const isCorrect = isQuestionCorrect(q, a.value);
    return { ...a, isCorrect };
  });
  const gradable = gradedAnswers.filter(a => a.isCorrect !== null);
  const totalGradable = gradable.length;
  const score = gradable.filter(a => a.isCorrect === true).length;
  const graded = totalGradable > 0;

  return {
    title: quiz.title || 'Quiz',
    submittedAt: new Date().toISOString(),
    graded,
    score,
    totalGradable,
    answers: gradedAnswers
  };
}

// ============================================================
// 5. LAUNCHER BOX TRONG CHAT
// ============================================================
function getQuizProgressSummary(quiz) {
  const total = Array.isArray(quiz?.questions) ? quiz.questions.length : 0;
  const saved = loadQuizState(quiz);
  if (!saved || typeof saved !== 'object') {
    return { text: `${total} câu hỏi · Truyền thống / Từng câu / Game`, badge: '', badgeClass: '' };
  }

  if (saved.mode === 'game') {
    const sub = saved.gameSubMode || 'boss';
    if (sub === 'boss') {
      const b = saved.boss || {};
      if (b.status === 'won') return { text: `${total} câu · Chế độ Đánh Boss`, badge: 'Đã hạ Boss', badgeClass: '' };
      if (b.status === 'lost') return { text: `${total} câu · Chế độ Đánh Boss`, badge: 'Thua Boss', badgeClass: 'danger' };
      const hp = b.hp ?? total * 10;
      return { text: `${total} câu · Đánh Boss`, badge: `Boss ${hp} HP`, badgeClass: 'warn' };
    }
    if (sub === 'bet') {
      const b = saved.bet || {};
      if (b.finished) {
        const coins = b.coins ?? 100;
        const grade = coins > 300 ? 'S' : coins >= 200 ? 'A' : coins >= 100 ? 'B' : 'C';
        return { text: `${total} câu · Đặt cược`, badge: `Hạng ${grade} · ${coins} xu`, badgeClass: '' };
      }
      return { text: `${total} câu · Đặt cược`, badge: `Đang chơi · ${b.coins ?? 100} xu`, badgeClass: 'warn' };
    }
    if (sub === 'roguelike') {
      const r = saved.rogue || {};
      if (r.finished) return { text: `${total} câu · Roguelike`, badge: `Hoàn thành · ${r.points || 0} điểm`, badgeClass: '' };
      return { text: `${total} câu · Roguelike`, badge: `Đang chơi · ${r.points || 0} điểm`, badgeClass: 'warn' };
    }
  }

  if (saved.graded && saved.gradeResult && saved.gradeResult.graded) {
    const g = saved.gradeResult;
    return {
      text: `${total} câu hỏi`,
      badge: `Đã chấm: ${g.score}/${g.totalGradable}`,
      badgeClass: ''
    };
  }

  const answered = Object.keys(saved.answers || {}).filter(k => {
    const v = saved.answers[k];
    return Array.isArray(v) ? v.length > 0 : !!v;
  }).length;
  if (answered > 0) {
    return {
      text: `${total} câu hỏi`,
      badge: `Đang làm dở · ${answered}/${total}`,
      badgeClass: 'warn'
    };
  }

  return { text: `${total} câu hỏi · Truyền thống / Từng câu / Game`, badge: '', badgeClass: '' };
}

export function createQuizLauncherBox(quiz, onOpen) {
  sanitizeQuizData(quiz);
  const summary = getQuizProgressSummary(quiz);

  const box = document.createElement('button');
  box.type = 'button';
  box.className = 'quiz-launcher-box';
  box.title = 'Bấm để mở Quiz';

  box.innerHTML = `
    <div class="quiz-launcher-icon">📝</div>
    <div class="quiz-launcher-info">
      <div class="quiz-launcher-title">${esc(quiz?.title || 'Quiz')}</div>
      <div class="quiz-launcher-meta">
        <span>${esc(summary.text)}</span>
        ${summary.badge ? `<span class="quiz-launcher-badge ${summary.badgeClass}">${esc(summary.badge)}</span>` : ''}
      </div>
    </div>
    <div class="quiz-launcher-arrow">›</div>
  `;

  box.onclick = () => {
    if (typeof onOpen === 'function') onOpen(quiz);
    else openQuizModal(quiz);
  };

  return box;
}

// ============================================================
// 6. CARD QUIZ ĐẦY ĐỦ (DÙNG TRONG MODAL)
// ============================================================
const ROGUE_CARD_DEFS = [
  { id: 'fifty', name: 'Thẻ 50/50', icon: '✂️', desc: 'Loại bỏ 2 đáp án sai ở câu hiện tại' },
  { id: 'shield', name: 'Lá chắn', icon: '🛡️', desc: 'Chặn 1 lần trả lời sai (không mất chuỗi)' },
  { id: 'double', name: 'Thẻ Nhân đôi', icon: '✨', desc: 'Nhân đôi điểm ở câu tiếp theo' },
  { id: 'skip', name: 'Thẻ Bỏ qua', icon: '⏭️', desc: 'Đẩy câu hiện tại xuống cuối hàng đợi (không phạt)' }
];

function pickRandomRogueCards() {
  const pool = [...ROGUE_CARD_DEFS];
  const picked = [];
  while (picked.length < 3 && pool.length) {
    const i = Math.floor(Math.random() * pool.length);
    picked.push(pool.splice(i, 1)[0]);
  }
  return picked;
}

function launchConfetti(card) {
  try {
    if (!card) return;
    let wrap = card.querySelector('.quiz-confetti-wrap');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.className = 'quiz-confetti-wrap';
      card.appendChild(wrap);
    }
    const colors = ['#fbbf24', '#f472b6', '#22d3ee', '#8b5cf6', '#4ade80'];
    for (let i = 0; i < 28; i++) {
      const c = document.createElement('div');
      c.className = 'quiz-confetti';
      c.style.left = Math.random() * 100 + '%';
      c.style.top = Math.random() * 20 + '%';
      c.style.background = colors[Math.floor(Math.random() * colors.length)];
      c.style.animationDuration = (1.4 + Math.random() * 1.4) + 's';
      c.style.animationDelay = (Math.random() * 0.4) + 's';
      wrap.appendChild(c);
      setTimeout(() => c.remove(), 3200);
    }
  } catch {}
}

export function createQuizCard(quiz, options = {}) {
  sanitizeQuizData(quiz);

  const card = document.createElement('div');
  card.className = 'quiz-card';
  card.dataset.quizId = uid();

  const questions = Array.isArray(quiz.questions) ? quiz.questions : [];
  const total = questions.length;

  const defaultState = () => ({
    mode: options.initialMode || 'traditional',
    gameSubMode: 'boss',
    stepIdx: 0,
    answers: {},
    graded: false,
    gradeResult: null,
    boss: {
      maxHp: total * 10,
      hp: total * 10,
      hearts: 3,
      combo: 0,
      queue: questions.map((_, i) => i),
      status: 'playing',
      critCount: 0,
      feedback: ''
    },
    bet: {
      coins: 100,
      currentIdx: 0,
      confidence: 20,
      finished: false,
      highBetWrong: [],
      awaitingNext: false,
      lastDelta: 0,
      lastCorrect: null,
      feedback: ''
    },
    rogue: {
      streak: 0,
      points: 0,
      inventory: [],
      queue: questions.map((_, i) => i),
      doubledNext: false,
      eliminated: [],
      showingReward: false,
      rewardCards: [],
      rewardDelayUntil: 0,
      tempAnswer: null,
      finished: false,
      feedback: ''
    }
  });

  let state = defaultState();
  const saved = loadQuizState(quiz);
  if (saved && typeof saved === 'object') {
    state = {
      ...state,
      ...saved,
      boss: { ...state.boss, ...(saved.boss || {}) },
      bet: { ...state.bet, ...(saved.bet || {}) },
      rogue: { ...state.rogue, ...(saved.rogue || {}) }
    };
    if (!Array.isArray(state.boss.queue) || !state.boss.queue.length) {
      state.boss.queue = questions.map((_, i) => i);
    }
    if (!Array.isArray(state.rogue.queue) || !state.rogue.queue.length) {
      state.rogue.queue = questions.map((_, i) => i);
    }
  }

  // Biến cục bộ phục vụ hiệu ứng hiển thị (không lưu localStorage)
  let bossAnim = { dmg: 0, crit: false, ts: 0 };

  function persist() {
    saveQuizState(quiz, state);
    if (typeof options.onStateChange === 'function') {
      try { options.onStateChange(state); } catch {}
    }
  }

  function resetAll() {
    clearQuizState(quiz);
    const oldMode = state.mode;
    const oldSub = state.gameSubMode;
    state = defaultState();
    state.mode = oldMode;
    state.gameSubMode = oldSub;
    bossAnim = { dmg: 0, crit: false, ts: 0 };
    const oldBanner = card.querySelector('.quiz-grade-banner');
    if (oldBanner) oldBanner.remove();
    persist();
    renderCurrentMode();
    showToast('🔄 Đã làm mới quiz');
  }

  function notifyGrade(result) {
    state.graded = true;
    state.gradeResult = result;
    if (typeof options.onGrade === 'function') {
      try { options.onGrade(result); } catch {}
    }
  }

  // Title
  const title = document.createElement('div');
  title.className = 'quiz-card-title';
  renderRichText(title, quiz.title || 'Biểu mẫu câu hỏi');
  card.appendChild(title);

  // Mode bar
  const modeBar = document.createElement('div');
  modeBar.className = 'quiz-mode-bar';
  const MODES = [
    { id: 'traditional', label: '📋 Truyền thống' },
    { id: 'step', label: '🎞️ Từng câu' },
    { id: 'game', label: '🎮 Game' }
  ];
  MODES.forEach(m => {
    const b = document.createElement('button');
    b.className = 'quiz-mode-tab' + (state.mode === m.id ? ' active' : '');
    b.textContent = m.label;
    b.onclick = () => {
      state.mode = m.id;
      persist();
      modeBar.querySelectorAll('.quiz-mode-tab').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      renderCurrentMode();
    };
    modeBar.appendChild(b);
  });
  card.appendChild(modeBar);

  const bodyEl = document.createElement('div');
  card.appendChild(bodyEl);

  // ------------------------------------------------------------
  // Render câu hỏi dùng chung
  // ------------------------------------------------------------
  function renderQuestionBlock(q, idx, opts = {}) {
    const qWrap = document.createElement('div');
    qWrap.className = 'quiz-q';
    qWrap.dataset.qid = q.id || `q${idx}`;
    qWrap.dataset.qIndex = String(idx);

    const label = document.createElement('div');
    label.className = 'quiz-q-label';
    renderRichText(label, q.label || `Câu ${idx + 1}`);
    qWrap.appendChild(label);

    const selectedVal = opts.value;

    if (q.type === 'radio' || q.type === 'checkbox' || (Array.isArray(q.options) && q.options.length)) {
      const group = document.createElement('div');
      group.className = 'quiz-radio-group';
      const checkedOpts = Array.isArray(selectedVal)
        ? selectedVal
        : selectedVal
        ? [selectedVal]
        : [];

      (q.options || []).forEach((opt, optIdx) => {
        const optNorm = normalizeText(opt);
        const optLabel = document.createElement('label');
        optLabel.className = 'quiz-radio-label';
        if (opts.eliminated && opts.eliminated.includes(optIdx)) {
          optLabel.classList.add('quiz-opt-hidden');
        }

        const input = document.createElement('input');
        input.type = q.type === 'checkbox' ? 'checkbox' : 'radio';
        input.name = `qz_${idx}_${opts.scope || 's'}`;
        input.value = optNorm;
        input.dataset.raw = optNorm;
        if (checkedOpts.includes(optNorm)) input.checked = true;
        if (opts.disabled) input.disabled = true;

        if (opts.onChange) {
          input.onchange = () => {
            if (q.type === 'checkbox') {
              const arr = Array.from(group.querySelectorAll('input[type="checkbox"]:checked'))
                .map(i => i.dataset.raw);
              opts.onChange(arr);
            } else {
              opts.onChange(optNorm);
            }
          };
        }

        const span = document.createElement('span');
        span.className = 'quiz-opt-text';
        renderRichText(span, opt);

        if (opts.showResult && opts.gradedAnswer) {
          const isThisOptCorrect = isQuestionCorrect(q, optNorm) === true;
          const isSelected = checkedOpts.includes(optNorm);
          if (isThisOptCorrect) {
            span.classList.add('is-correct-opt');
            optLabel.classList.add('is-correct-opt');
          } else if (isSelected && opts.gradedAnswer.isCorrect === false) {
            span.classList.add('is-wrong-opt');
            optLabel.classList.add('is-wrong-opt');
          }
        }

        optLabel.appendChild(input);
        optLabel.appendChild(span);
        group.appendChild(optLabel);
      });

      qWrap.appendChild(group);
    } else {
      const ta = document.createElement('textarea');
      ta.className = 'quiz-textarea';
      ta.placeholder = normalizeText(formatChemFormulas(q.placeholder || 'Nhập câu trả lời...'));
      ta.value = normalizeText(selectedVal || '');
      if (opts.disabled) ta.disabled = true;
      if (opts.onChange) {
        ta.oninput = () => opts.onChange(normalizeText(ta.value));
      }
      qWrap.appendChild(ta);
    }

    if (opts.showResult && opts.gradedAnswer) {
      const g = opts.gradedAnswer;
      const status = document.createElement('div');
      if (g.isCorrect === true) {
        status.className = 'quiz-q-status ok';
        status.textContent = '✅ Chính xác';
      } else if (g.isCorrect === false) {
        status.className = 'quiz-q-status bad';
        const correctDisp = getCorrectAnswerDisplay(q);
        status.innerHTML = `<span>❌ Chưa đúng</span> <span class="correct-ans">Đáp án đúng: ${esc(
          formatChemFormulas(correctDisp)
        )}</span>`;
      } else {
        status.className = 'quiz-q-status';
        status.textContent = '📝 Đã ghi nhận câu trả lời';
      }
      qWrap.appendChild(status);
    }

    return qWrap;
  }

  // ============================================================
  // A. TRUYỀN THỐNG
  // ============================================================
  function renderTraditional() {
    bodyEl.innerHTML = '';

    if (!total) {
      bodyEl.innerHTML = '<p style="font-size:13px;color:var(--text-dim)">Bộ quiz không có câu hỏi nào.</p>';
      return;
    }

    if (state.graded && state.gradeResult) {
      const banner = document.createElement('div');
      banner.className =
        'quiz-grade-banner' +
        (state.gradeResult.graded && state.gradeResult.score === state.gradeResult.totalGradable
          ? ' is-perfect'
          : '');
      banner.innerHTML = state.gradeResult.graded
        ? `<span>🏆 Kết quả: ${state.gradeResult.score}/${state.gradeResult.totalGradable} câu đúng</span>`
        : `<span>📝 Đã ghi nhận câu trả lời</span>`;
      const retryBtn = document.createElement('button');
      retryBtn.className = 'quiz-nav-btn';
      retryBtn.style.cssText = 'width:auto;padding:6px 12px;font-size:12px;';
      retryBtn.textContent = '🔄 Làm lại';
      retryBtn.onclick = resetAll;
      banner.appendChild(retryBtn);
      bodyEl.appendChild(banner);
      if (
        state.gradeResult.graded &&
        state.gradeResult.score === state.gradeResult.totalGradable
      ) {
        launchConfetti(card);
        sfx('win');
      }
    }

    const answeredCount = questions.filter((q, idx) => {
      const v = state.answers[idx];
      return Array.isArray(v) ? v.length > 0 : !!v;
    }).length;

    if (!state.graded) {
      const bar = document.createElement('div');
      bar.className = 'quiz-progress-bar';
      const fill = document.createElement('div');
      fill.className = 'quiz-progress-fill';
      fill.style.width = `${Math.round((answeredCount / total) * 100)}%`;
      bar.appendChild(fill);
      bodyEl.appendChild(bar);
    }

    const list = document.createElement('div');
    list.className = 'quiz-traditional-list';

    questions.forEach((q, idx) => {
      list.appendChild(
        renderQuestionBlock(q, idx, {
          scope: 'trad',
          value: state.answers[idx] ?? (q.type === 'checkbox' ? [] : ''),
          disabled: state.graded,
          showResult: state.graded,
          gradedAnswer: state.gradeResult?.answers?.[idx],
          onChange: val => {
            if (state.graded) return;
            state.answers[idx] = val;
            persist();
            // Cập nhật nhanh progress bar không cần render lại toàn bộ
            const fill = bodyEl.querySelector('.quiz-progress-fill');
            if (fill) {
              const answered = questions.filter((qq, i) => {
                const v = state.answers[i];
                return Array.isArray(v) ? v.length > 0 : !!v;
              }).length;
              fill.style.width = `${Math.round((answered / total) * 100)}%`;
            }
          }
        })
      );
    });
    bodyEl.appendChild(list);

    if (!state.graded) {
      const confirmBtn = document.createElement('button');
      confirmBtn.className = 'quiz-confirm-btn';
      confirmBtn.textContent = normalizeText(
        quiz.confirmText || quiz.buttonText || 'Xác nhận & Chấm điểm'
      );
      confirmBtn.onclick = () => {
        let missing = false;
        questions.forEach((q, idx) => {
          if ((q.type === 'radio' || !q.type) && !state.answers[idx]) missing = true;
        });
        if (missing) {
          showToast('Vui lòng chọn đủ các câu hỏi trước khi chấm điểm!');
          return;
        }
        const rawAnswers = questions.map((q, idx) => ({
          id: q.id || `q${idx}`,
          label: q.label || `Câu ${idx + 1}`,
          value: state.answers[idx] ?? ''
        }));
        const result = gradeQuiz(quiz, rawAnswers);
        notifyGrade(result);
        persist();
        renderTraditional();
      };
      bodyEl.appendChild(confirmBtn);
    }
  }

  // ============================================================
  // B. TỪNG CÂU (SLIDE)
  // ============================================================
  function renderStep() {
    bodyEl.innerHTML = '';
    if (!total) return;

    const idx = Math.min(Math.max(state.stepIdx || 0, 0), total - 1);
    state.stepIdx = idx;

    if (state.graded && state.gradeResult) {
      const banner = document.createElement('div');
      banner.className = 'quiz-grade-banner';
      banner.innerHTML = `<span>🏆 Kết quả: ${state.gradeResult.score}/${state.gradeResult.totalGradable} câu đúng</span>`;
      const retryBtn = document.createElement('button');
      retryBtn.className = 'quiz-nav-btn';
      retryBtn.style.cssText = 'width:auto;padding:6px 12px;font-size:12px;';
      retryBtn.textContent = '🔄 Làm lại';
      retryBtn.onclick = resetAll;
      banner.appendChild(retryBtn);
      bodyEl.appendChild(banner);
    }

    const header = document.createElement('div');
    header.className = 'quiz-step-header';
    header.innerHTML = `<span>Câu ${idx + 1} / ${total}</span><span>${
      state.graded ? 'Đã chấm điểm' : 'Chế độ từng câu'
    }</span>`;
    bodyEl.appendChild(header);

    const bar = document.createElement('div');
    bar.className = 'quiz-progress-bar';
    const fill = document.createElement('div');
    fill.className = 'quiz-progress-fill';
    fill.style.width = `${((idx + 1) / total) * 100}%`;
    bar.appendChild(fill);
    bodyEl.appendChild(bar);

    const q = questions[idx];
    bodyEl.appendChild(
      renderQuestionBlock(q, idx, {
        scope: 'step_' + idx,
        value: state.answers[idx] ?? (q.type === 'checkbox' ? [] : ''),
        disabled: state.graded,
        showResult: state.graded,
        gradedAnswer: state.gradeResult?.answers?.[idx],
        onChange: val => {
          if (state.graded) return;
          state.answers[idx] = val;
          persist();
        }
      })
    );

    const nav = document.createElement('div');
    nav.className = 'quiz-step-nav';

    const prevBtn = document.createElement('button');
    prevBtn.className = 'quiz-nav-btn';
    prevBtn.textContent = '← Trước';
    prevBtn.disabled = idx === 0;
    prevBtn.onclick = () => {
      state.stepIdx = idx - 1;
      persist();
      renderStep();
    };

    const nextBtn = document.createElement('button');
    nextBtn.className = 'quiz-nav-btn primary';

    if (idx < total - 1) {
      nextBtn.textContent = 'Tiếp →';
      nextBtn.onclick = () => {
        state.stepIdx = idx + 1;
        persist();
        renderStep();
      };
    } else {
      nextBtn.textContent = state.graded ? 'Xem lại từ đầu' : '✓ Hoàn thành & Chấm điểm';
      nextBtn.onclick = () => {
        if (state.graded) {
          state.stepIdx = 0;
          persist();
          renderStep();
          return;
        }
        let missing = false;
        questions.forEach((qq, i) => {
          if ((qq.type === 'radio' || !qq.type) && !state.answers[i]) missing = true;
        });
        if (missing) {
          showToast('Còn câu chưa chọn đáp án!');
          return;
        }
        const rawAnswers = questions.map((qq, i) => ({
          id: qq.id || `q${i}`,
          label: qq.label || `Câu ${i + 1}`,
          value: state.answers[i] ?? ''
        }));
        const result = gradeQuiz(quiz, rawAnswers);
        notifyGrade(result);
        persist();
        renderStep();
      };
    }

    nav.appendChild(prevBtn);
    nav.appendChild(nextBtn);
    bodyEl.appendChild(nav);
  }

  // ============================================================
  // C. GAME (3 LOẠI)
  // ============================================================
  function renderGame() {
    bodyEl.innerHTML = '';

    const subBar = document.createElement('div');
    subBar.className = 'quiz-submode-bar';
    const SUBS = [
      { id: 'boss', label: '⚔️ Đánh Boss' },
      { id: 'bet', label: '💰 Đặt cược tự tin' },
      { id: 'roguelike', label: '🃏 Mở khóa thẻ' }
    ];
    SUBS.forEach(s => {
      const b = document.createElement('button');
      b.className = 'quiz-submode-btn' + (state.gameSubMode === s.id ? ' active' : '');
      b.textContent = s.label;
      b.onclick = () => {
        state.gameSubMode = s.id;
        persist();
        renderGame();
      };
      subBar.appendChild(b);
    });
    bodyEl.appendChild(subBar);

    if (state.gameSubMode === 'bet') renderBetGame();
    else if (state.gameSubMode === 'roguelike') renderRogueGame();
    else renderBossGame();
  }

  // ------------------------------------------------------------
  // C1. BOSS RPG
  // ------------------------------------------------------------
  function renderBossGame() {
    const b = state.boss;
    if (!total) {
      bodyEl.innerHTML = '<p style="font-size:13px;color:var(--text-dim)">Chưa có câu hỏi nào.</p>';
      return;
    }

    if ((!Array.isArray(b.queue) || !b.queue.length) && b.status === 'playing') {
      b.status = b.hp <= 0 ? 'won' : 'lost';
    }

    const arena = document.createElement('div');
    arena.className = 'boss-arena';

    const hpPct = Math.max(0, Math.min(100, (b.hp / Math.max(1, b.maxHp)) * 100));
    const bossFace =
      b.status === 'won'
        ? '💀'
        : b.hp <= b.maxHp * 0.3
        ? '👺'
        : b.hp <= b.maxHp * 0.6
        ? '👹'
        : '🐲';

    arena.innerHTML = `
      <div class="boss-top">
        <div class="boss-avatar">${bossFace}</div>
        <div class="boss-hp-wrap">
          <div class="boss-hp-label">
            <span>👑 Boss (${b.hp}/${b.maxHp} HP)</span>
            <span>🔥 Combo: ${b.combo} ${b.combo >= 3 ? '(CRIT x1.5)' : '(cần 3 để Crit)'}</span>
          </div>
          <div class="boss-hp-bar">
            <div class="boss-hp-fill" style="width:${hpPct}%"></div>
          </div>
        </div>
        <div class="boss-stats">
          <span>${'❤️'.repeat(Math.max(0, b.hearts))}${'🖤'.repeat(Math.max(0, 3 - b.hearts))}</span>
          <span>Còn ${b.queue.length} câu trong hàng đợi</span>
        </div>
      </div>
    `;

    // Hiệu ứng damage chỉ hiển thị ngay sau hành động
    if (bossAnim.dmg > 0 && Date.now() - bossAnim.ts < 1200) {
      const fl = document.createElement('div');
      fl.className = 'boss-dmg-float' + (bossAnim.crit ? ' crit' : '');
      fl.textContent = bossAnim.crit ? `CRIT! -${bossAnim.dmg} HP` : `-${bossAnim.dmg} HP`;
      arena.appendChild(fl);

      const avatarEl = arena.querySelector('.boss-avatar');
      if (avatarEl) {
        avatarEl.classList.add(bossAnim.crit ? 'crit-hit' : 'hit');
      }
      if (bossAnim.crit) arena.classList.add('shake');
    }

    bodyEl.appendChild(arena);

    if (b.status === 'won') {
      const box = document.createElement('div');
      box.className = 'quiz-feedback-box ok';
      box.innerHTML = `🎉 <strong>Chiến thắng!</strong> Bạn đã hạ gục Boss với ${b.combo} combo · ${b.critCount} đòn chí mạng.`;
      bodyEl.appendChild(box);
      launchConfetti(card);
      sfx('win');

      const retry = document.createElement('button');
      retry.className = 'quiz-confirm-btn';
      retry.textContent = '🔄 Đánh lại Boss';
      retry.onclick = resetAll;
      bodyEl.appendChild(retry);
      return;
    }

    if (b.status === 'lost') {
      sfx('lose');
      const box = document.createElement('div');
      box.className = 'quiz-feedback-box bad';
      box.textContent = '💀 Bạn đã hết tim! Boss vẫn còn ' + b.hp + ' HP.';
      bodyEl.appendChild(box);

      const row = document.createElement('div');
      row.style.cssText = 'display:flex;gap:8px;margin-top:12px;flex-wrap:wrap;';

      const revive = document.createElement('button');
      revive.className = 'quiz-confirm-btn';
      revive.style.cssText = 'flex:1;margin-top:0;';
      revive.textContent = '💚 Hồi sinh (1 ❤️ & đánh tiếp)';
      revive.onclick = () => {
        b.hearts = 1;
        b.status = 'playing';
        b.feedback = '💚 Đã hồi sinh! Hãy tiếp tục hạ Boss.';
        persist();
        renderBossGame();
      };

      const retry = document.createElement('button');
      retry.className = 'quiz-nav-btn';
      retry.style.cssText = 'flex:1;';
      retry.textContent = '🔄 Chơi lại từ đầu';
      retry.onclick = resetAll;

      row.appendChild(revive);
      row.appendChild(retry);
      bodyEl.appendChild(row);
      return;
    }

    const qIdx = b.queue[0];
    const q = questions[qIdx];
    if (!q) {
      b.status = 'won';
      persist();
      renderBossGame();
      return;
    }

    if (b.feedback) {
      const fb = document.createElement('div');
      fb.className =
        'quiz-feedback-box ' +
        (b.feedback.startsWith('❌')
          ? 'bad'
          : b.feedback.startsWith('✅') || b.feedback.startsWith('⚔️')
          ? 'ok'
          : 'info');
      fb.textContent = b.feedback;
      bodyEl.appendChild(fb);
    }

    let currentVal = q.type === 'checkbox' ? [] : '';

    bodyEl.appendChild(
      renderQuestionBlock(q, qIdx, {
        scope: 'boss_' + qIdx,
        value: currentVal,
        onChange: val => { currentVal = val; }
      })
    );

    const submitBtn = document.createElement('button');
    submitBtn.className = 'quiz-confirm-btn';
    submitBtn.textContent = '⚔️ Tấn công Boss';
    submitBtn.onclick = () => {
      if ((q.type === 'radio' || !q.type) && !currentVal) {
        showToast('Hãy chọn 1 đáp án trước khi tấn công!');
        return;
      }

      const correct = isQuestionCorrect(q, currentVal);
      state.answers[qIdx] = currentVal;

      if (correct === true) {
        b.combo += 1;
        const isCrit = b.combo >= 3;
        const dmg = isCrit ? 15 : 10;
        b.hp = Math.max(0, b.hp - dmg);
        if (isCrit) {
          b.critCount = (b.critCount || 0) + 1;
          sfx('crit');
        } else {
          sfx('correct');
        }
        bossAnim = { dmg, crit: isCrit, ts: Date.now() };
        b.feedback = isCrit
          ? `⚔️ CRIT! Combo x${b.combo} gây ${dmg} sát thương!`
          : `✅ Chính xác! Gây ${dmg} sát thương lên Boss.`;

        b.queue.shift();

        if (b.hp <= 0 || !b.queue.length) {
          b.status = 'won';
        }
      } else {
        sfx('wrong');
        b.combo = 0;
        b.hearts = Math.max(0, b.hearts - 1);
        bossAnim = { dmg: 0, crit: false, ts: Date.now() };
        b.feedback = `❌ Sai rồi! Mất 1 ❤️. Câu hỏi được đẩy xuống cuối hàng đợi.`;

        b.queue.push(b.queue.shift());

        if (b.hearts <= 0) {
          b.status = 'lost';
        }
      }

      persist();
      renderBossGame();
    };
    bodyEl.appendChild(submitBtn);
  }

  // ------------------------------------------------------------
  // C2. ĐẶT CƯỢC TỰ TIN
  // ------------------------------------------------------------
  function getBetRank(coins) {
    if (coins > 300) return { grade: 'S', title: '🏆 Hạng S — Bậc thầy tự tin!', desc: 'Bạn vừa chinh phục toàn bộ câu hỏi với số xu cực cao.' };
    if (coins >= 200) return { grade: 'A', title: '🥇 Hạng A — Rất vững vàng', desc: 'Tự tin và chính xác, chỉ cần cẩn thận hơn ở các câu khó.' };
    if (coins >= 100) return { grade: 'B', title: '🥈 Hạng B — Khá tốt', desc: 'Hãy xem lại các câu cược cao bị sai để tăng độ chắc chắn.' };
    return { grade: 'C', title: '📚 Cần ôn lại', desc: 'Đừng cược cao khi chưa chắc — hãy ôn lại các lỗ hổng bên dưới.' };
  }

  function renderBetGame() {
    const b = state.bet;
    bodyEl.innerHTML = '';
    if (!total) return;

    const top = document.createElement('div');
    top.className = 'bet-top-bar';
    top.innerHTML = `
      <span>💰 Vốn hiện tại: ${b.coins} Xu</span>
      <span>Câu ${Math.min(b.currentIdx + 1, total)} / ${total}</span>
    `;
    bodyEl.appendChild(top);

    if (b.currentIdx >= total && !b.finished) {
      b.finished = true;
      b.awaitingNext = false;
      persist();
    }

    if (b.finished) {
      sfx('win');
      const rank = getBetRank(b.coins);
      const rankCard = document.createElement('div');
      rankCard.className = 'bet-rank-card';
      rankCard.innerHTML = `
        <div class="bet-rank-title">${rank.title}</div>
        <div style="font-size:14px;font-weight:700;margin-bottom:6px;">Tổng xu còn lại: 💰 ${b.coins} Xu</div>
        <div style="font-size:12.5px;color:var(--text-dim);">${rank.desc}</div>
      `;
      bodyEl.appendChild(rankCard);

      if (b.highBetWrong && b.highBetWrong.length) {
        const holeBox = document.createElement('div');
        holeBox.innerHTML = `<div style="font-size:13px;font-weight:800;color:#f87171;margin:10px 0 4px;">⚠️ Lỗ hổng kiến thức (cược 40 Xu mà vẫn sai):</div>`;
        b.highBetWrong.forEach(h => {
          const item = document.createElement('div');
          item.className = 'bet-hole-item';
          item.innerHTML = `<strong>${esc(h.label)}</strong><br>Bạn chọn: <span style="color:#f87171">${esc(
            h.selected || '(bỏ trống)'
          )}</span> — Đáp án đúng: <span style="color:#4ade80;font-weight:700">${esc(h.correct)}</span>`;
          holeBox.appendChild(item);
        });
        bodyEl.appendChild(holeBox);
      }

      const retry = document.createElement('button');
      retry.className = 'quiz-confirm-btn';
      retry.textContent = '🔄 Chơi lại từ đầu (100 Xu)';
      retry.onclick = resetAll;
      bodyEl.appendChild(retry);
      return;
    }

    const qIdx = b.currentIdx;
    const q = questions[qIdx];

    if (b.awaitingNext) {
      // Đang xem kết quả câu vừa chốt
      if (b.feedback) {
        const fb = document.createElement('div');
        fb.className = 'quiz-feedback-box ' + (b.lastCorrect ? 'ok' : 'bad');
        fb.textContent = b.feedback;
        bodyEl.appendChild(fb);
      }

      const nextBtn = document.createElement('button');
      nextBtn.className = 'quiz-confirm-btn';
      nextBtn.textContent =
        b.currentIdx + 1 >= total ? '📊 Xem kết quả' : 'Câu tiếp theo →';
      nextBtn.onclick = () => {
        b.awaitingNext = false;
        b.lastCorrect = null;
        b.feedback = '';
        b.currentIdx += 1;
        if (b.currentIdx >= total) {
          b.finished = true;
        }
        persist();
        renderBetGame();
      };
      bodyEl.appendChild(nextBtn);
      return;
    }

    const confLabel = document.createElement('div');
    confLabel.className = 'bet-conf-label';
    confLabel.textContent = 'Chọn mức độ tự tin của bạn trước khi trả lời:';
    bodyEl.appendChild(confLabel);

    const confRow = document.createElement('div');
    confRow.className = 'bet-conf-row';
    const CONF_LEVELS = [
      { bet: 10, title: '🎲 Đoán mò', sub: 'Đúng +10 · Sai -5' },
      { bet: 20, title: '🤔 Khá chắc', sub: 'Đúng +20 · Sai -20' },
      { bet: 40, title: '🔥 Chắc chắn 100%', sub: 'Đúng +40 · Sai -40' }
    ];
    CONF_LEVELS.forEach(lv => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bet-conf-btn' + (b.confidence === lv.bet ? ' active' : '');
      btn.innerHTML = `${lv.title}<small>${lv.sub}</small>`;
      btn.onclick = () => {
        b.confidence = lv.bet;
        persist();
        confRow.querySelectorAll('.bet-conf-btn').forEach(x => x.classList.remove('active'));
        btn.classList.add('active');
      };
      confRow.appendChild(btn);
    });
    bodyEl.appendChild(confRow);

    let currentVal = '';

    bodyEl.appendChild(
      renderQuestionBlock(q, qIdx, {
        scope: 'bet_' + qIdx,
        value: currentVal,
        onChange: val => { currentVal = val; }
      })
    );

    const submitBtn = document.createElement('button');
    submitBtn.className = 'quiz-confirm-btn';
    submitBtn.textContent = `✓ Chốt câu trả lời (Cược ${b.confidence} Xu)`;
    submitBtn.onclick = () => {
      if ((q.type === 'radio' || !q.type) && !currentVal) {
        showToast('Hãy chọn đáp án trước khi chốt!');
        return;
      }

      const correct = isQuestionCorrect(q, currentVal);
      const bet = b.confidence || 20;
      const penalty = bet === 10 ? 5 : bet;

      if (correct === true) {
        sfx('correct');
        b.coins += bet;
        b.lastDelta = bet;
        b.lastCorrect = true;
        b.feedback = `✅ Chính xác! Bạn thắng +${bet} Xu.`;
      } else if (correct === false) {
        sfx('wrong');
        b.coins -= penalty;
        b.lastDelta = -penalty;
        b.lastCorrect = false;
        b.feedback = `❌ Sai! Bạn mất -${penalty} Xu.`;
        if (bet === 40) {
          b.highBetWrong.push({
            label: q.label || `Câu ${qIdx + 1}`,
            selected: Array.isArray(currentVal) ? currentVal.join(', ') : String(currentVal || ''),
            correct: formatChemFormulas(getCorrectAnswerDisplay(q))
          });
        }
      } else {
        b.lastDelta = 0;
        b.lastCorrect = null;
        b.feedback = '📝 Đã ghi nhận câu trả lời.';
      }

      state.answers[qIdx] = currentVal;
      b.awaitingNext = true;
      persist();
      renderBetGame();
    };
    bodyEl.appendChild(submitBtn);
  }

  // ------------------------------------------------------------
  // C3. ROGUELIKE
  // ------------------------------------------------------------
  function renderRogueGame() {
    const r = state.rogue;
    bodyEl.innerHTML = '';
    if (!total) return;

    const top = document.createElement('div');
    top.className = 'rogue-top-bar';

    const streakEl = document.createElement('div');
    streakEl.className = 'rogue-streak';
    streakEl.innerHTML = `<span>Chuỗi đúng:</span> ${[0, 1, 2]
      .map(i => `<span class="rogue-dot ${i < r.streak ? 'on' : ''}"></span>`)
      .join('')} <span style="font-size:12px;color:var(--text-dim)">(đủ 3 mở thẻ)</span>`;
    top.appendChild(streakEl);

    const ptsEl = document.createElement('div');
    ptsEl.style.cssText = 'font-weight:800;color:var(--accent);font-size:13.5px;';
    ptsEl.textContent = `⭐ ${r.points} điểm`;
    top.appendChild(ptsEl);

    const tray = document.createElement('div');
    tray.className = 'rogue-tray';
    if (!r.inventory || !r.inventory.length) {
      const empty = document.createElement('span');
      empty.style.cssText = 'font-size:11.5px;color:var(--text-dim);';
      empty.textContent = 'Khay thẻ trống (tối đa 3)';
      tray.appendChild(empty);
    } else {
      r.inventory.forEach((cardId, idx) => {
        const def = ROGUE_CARD_DEFS.find(c => c.id === cardId);
        if (!def) return;
        const btn = document.createElement('button');
        btn.className = 'rogue-card-btn';
        btn.innerHTML = `${def.icon} ${def.name}`;
        btn.title = def.desc + ' (Bấm để dùng)';
        btn.onclick = () => useRogueCard(idx, def.id);
        tray.appendChild(btn);
      });
    }
    top.appendChild(tray);
    bodyEl.appendChild(top);

    // Màn chờ mở khóa thẻ
    if (r.showingReward) {
      if (Date.now() < (r.rewardDelayUntil || 0)) {
        const waitBox = document.createElement('div');
        waitBox.className = 'rogue-reward-box';
        waitBox.innerHTML = `<div class="rogue-reward-title">⏳ Tạm dừng 2 giây để mở khóa thẻ nâng cấp...</div>`;
        bodyEl.appendChild(waitBox);
        const remain = (r.rewardDelayUntil || 0) - Date.now();
        setTimeout(() => {
          if (!document.body.contains(card)) return;
          if (state.rogue.showingReward) renderRogueGame();
        }, Math.max(200, remain + 50));
        return;
      }

      const box = document.createElement('div');
      box.className = 'rogue-reward-box';
      box.innerHTML = `<div class="rogue-reward-title">🎉 Chuỗi 3 câu đúng! Chọn 1 thẻ nâng cấp:</div>`;
      const cardsEl = document.createElement('div');
      cardsEl.className = 'rogue-reward-cards';

      (r.rewardCards || []).forEach(cardId => {
        const def = ROGUE_CARD_DEFS.find(c => c.id === cardId);
        if (!def) return;
        const cBtn = document.createElement('button');
        cBtn.className = 'rogue-reward-card';
        cBtn.innerHTML = `
          <div class="rc-icon">${def.icon}</div>
          <div class="rc-name">${def.name}</div>
          <div class="rc-desc">${def.desc}</div>
        `;
        cBtn.onclick = () => {
          if (r.inventory.length >= 3) {
            r.inventory.shift();
            showToast('Khay đầy (3 thẻ) — đã thay thế thẻ cũ nhất');
          }
          r.inventory.push(def.id);
          r.showingReward = false;
          r.rewardCards = [];
          r.rewardDelayUntil = 0;
          r.feedback = `🃏 Đã thêm ${def.icon} ${def.name} vào khay thẻ!`;
          sfx('correct');
          persist();
          renderRogueGame();
        };
        cardsEl.appendChild(cBtn);
      });

      box.appendChild(cardsEl);
      bodyEl.appendChild(box);
      return;
    }

    if (r.finished) {
      sfx('win');
      const done = document.createElement('div');
      done.className = 'quiz-feedback-box ok';
      done.innerHTML = `🎉 <strong>Hoàn thành tất cả câu hỏi!</strong><br>Tổng điểm: ⭐ ${r.points} điểm · Số thẻ còn lại: ${r.inventory.length}`;
      bodyEl.appendChild(done);
      launchConfetti(card);

      const retry = document.createElement('button');
      retry.className = 'quiz-confirm-btn';
      retry.textContent = '🔄 Chơi lại từ đầu';
      retry.onclick = resetAll;
      bodyEl.appendChild(retry);
      return;
    }

    if (!r.queue.length) {
      r.finished = true;
      persist();
      renderRogueGame();
      return;
    }

    const qIdx = r.queue[0];
    const q = questions[qIdx];
    if (!q) {
      r.finished = true;
      persist();
      renderRogueGame();
      return;
    }

    if (r.feedback) {
      const fb = document.createElement('div');
      fb.className =
        'quiz-feedback-box ' +
        (r.feedback.startsWith('❌')
          ? 'bad'
          : r.feedback.startsWith('✅')
          ? 'ok'
          : 'info');
      fb.textContent = r.feedback;
      bodyEl.appendChild(fb);
    }

    const infoLine = document.createElement('div');
    infoLine.style.cssText = 'font-size:12px;color:var(--text-dim);margin-bottom:8px;';
    infoLine.textContent = `Còn ${r.queue.length} câu trong hàng đợi${
      r.doubledNext ? ' · ✨ Câu này được Nhân đôi điểm!' : ''
    }`;
    bodyEl.appendChild(infoLine);

    let currentVal =
      r.tempAnswer !== null && r.tempAnswer !== undefined
        ? r.tempAnswer
        : q.type === 'checkbox'
        ? []
        : '';

    bodyEl.appendChild(
      renderQuestionBlock(q, qIdx, {
        scope: 'rogue_' + qIdx,
        value: currentVal,
        eliminated: r.eliminated || [],
        onChange: val => {
          currentVal = val;
          r.tempAnswer = val;
        }
      })
    );

    const submitBtn = document.createElement('button');
    submitBtn.className = 'quiz-confirm-btn';
    submitBtn.textContent = '✓ Trả lời';
    submitBtn.onclick = () => {
      if ((q.type === 'radio' || !q.type) && !currentVal) {
        showToast('Hãy chọn đáp án trước!');
        return;
      }

      const correct = isQuestionCorrect(q, currentVal);
      state.answers[qIdx] = currentVal;
      r.eliminated = [];
      r.tempAnswer = null;

      if (correct === true) {
        const pts = r.doubledNext ? 20 : 10;
        r.doubledNext = false;
        r.points += pts;
        r.queue.shift();
        r.streak = Math.min(3, r.streak + 1);
        r.feedback = `✅ Chính xác! +${pts} điểm.`;
        sfx('correct');

        if (r.streak >= 3) {
          r.streak = 0;
          r.showingReward = true;
          r.rewardCards = pickRandomRogueCards().map(c => c.id);
          r.rewardDelayUntil = Date.now() + 2000;
          r.feedback = '⏳ Tạm dừng 2 giây để mở khóa thẻ nâng cấp...';
          persist();
          renderRogueGame();
          return;
        }

        if (!r.queue.length) {
          r.finished = true;
        }
      } else {
        sfx('wrong');
        const shieldIdx = r.inventory.indexOf('shield');
        if (shieldIdx !== -1) {
          r.inventory.splice(shieldIdx, 1);
          r.feedback = '🛡️ Lá chắn đã chặn đòn! Không mất chuỗi, câu này quay lại cuối hàng đợi.';
        } else {
          r.streak = 0;
          r.feedback = '❌ Sai! Chuỗi về 0 và câu hỏi quay lại cuối hàng đợi.';
        }
        r.queue.push(r.queue.shift());
      }

      persist();
      renderRogueGame();
    };
    bodyEl.appendChild(submitBtn);

    function useRogueCard(cardIndex, cardId) {
      const qCur = questions[r.queue[0]];
      if (!qCur) return;

      if (cardId === 'fifty') {
        if (!qCur.options || qCur.options.length < 3) {
          showToast('Câu này không đủ đáp án để dùng 50/50');
          return;
        }
        const wrongIndices = [];
        qCur.options.forEach((opt, idx) => {
          const isCorr = isQuestionCorrect(qCur, normalizeText(opt)) === true;
          const hasAns = (qCur.answer ?? qCur.correct ?? qCur.correctAnswer) !== undefined;
          if (hasAns && isCorr === false) wrongIndices.push(idx);
        });
        let toRemove = wrongIndices.slice(0, 2);
        if (toRemove.length < 2) {
          for (let i = qCur.options.length - 1; i >= 0 && toRemove.length < 2; i--) {
            if (!toRemove.includes(i)) {
              const isCorr = isQuestionCorrect(qCur, normalizeText(qCur.options[i])) === true;
              if (!isCorr) toRemove.push(i);
            }
          }
        }
        r.inventory.splice(cardIndex, 1);
        r.eliminated = toRemove;
        r.feedback = '✂️ Đã dùng Thẻ 50/50: loại bỏ 2 đáp án sai!';
        sfx('correct');
        persist();
        renderRogueGame();
        return;
      }

      if (cardId === 'double') {
        if (r.doubledNext) {
          showToast('Câu này đã được kích hoạt Nhân đôi rồi!');
          return;
        }
        r.inventory.splice(cardIndex, 1);
        r.doubledNext = true;
        r.feedback = '✨ Đã kích hoạt Thẻ Nhân đôi: câu này nếu đúng được +20 điểm!';
        sfx('correct');
        persist();
        renderRogueGame();
        return;
      }

      if (cardId === 'skip') {
        r.inventory.splice(cardIndex, 1);
        r.queue.push(r.queue.shift());
        r.tempAnswer = null;
        r.eliminated = [];
        r.feedback = '⏭️ Đã dùng Thẻ Bỏ qua: đẩy câu hiện tại xuống cuối hàng đợi (không phạt).';
        sfx('correct');
        persist();
        renderRogueGame();
        return;
      }

      if (cardId === 'shield') {
        showToast('🛡️ Lá chắn sẽ tự động kích hoạt khi bạn trả lời sai!');
        return;
      }
    }
  }

  function renderCurrentMode() {
    if (state.mode === 'step') renderStep();
    else if (state.mode === 'game') renderGame();
    else renderTraditional();
  }

  renderCurrentMode();
  return card;
}

// ============================================================
// 7. THAY KHỐI ```quiz``` TRONG CHAT BẰNG LAUNCHER BOX
// ============================================================
export function processQuizBlocks(el, options = {}) {
  el.querySelectorAll('code.language-quiz').forEach(c => {
    const pre = c.closest('pre');
    if (!pre || pre.dataset.quizDone) return;
    pre.dataset.quizDone = '1';
    let quizData;
    try {
      quizData = JSON.parse(normalizeText(c.textContent || ''));
    } catch {
      return;
    }
    sanitizeQuizData(quizData);
    if (!quizData.questions || !quizData.questions.length) return;
    saveLastQuiz(quizData);
    const launcher = createQuizLauncherBox(quizData, q => openQuizModal(q));
    pre.replaceWith(launcher);
  });
}

export function processQuizPackPreviews(el) {
  if (!el || !el.textContent || !el.textContent.includes('[ASTRA-QUIZ-PACK:')) return;
  const regex = /\[ASTRA-QUIZ-PACK:v1:(gz|raw)\]([\s\S]*?)\[\/ASTRA-QUIZ-PACK\]/g;
  let match;
  const found = [];
  while ((match = regex.exec(el.textContent)) !== null) found.push(match);
  found.forEach(async m => {
    try {
      const data = await decodeQuizPackString(m[1], m[2].trim());
      const box = document.createElement('div');
      box.className = 'quiz-pack-decoded';
      box.textContent = '🔓 Đã giải nén:\n' + formatQuizReadable(data);
      el.appendChild(box);
    } catch {}
  });
}

// ============================================================
// 8. MỞ MODAL QUIZ
// ============================================================
export function openQuizModal(quiz) {
  const targetQuiz = quiz || getLastQuiz();

  let modal = document.getElementById('quiz-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'quiz-modal';
    modal.className = 'guide-modal-overlay';
    modal.innerHTML = `
      <div class="guide-modal-content">
        <div class="guide-modal-header">
          <div class="guide-modal-title">📝 Quiz / Biểu mẫu</div>
          <button class="guide-close-btn" id="quiz-modal-close-btn">✕</button>
        </div>
        <div class="guide-modal-body" id="quiz-modal-body"></div>
      </div>
    `;
    document.body.appendChild(modal);
    modal.addEventListener('click', e => {
      if (e.target.id === 'quiz-modal') modal.classList.remove('active');
    });
    modal.querySelector('#quiz-modal-close-btn').onclick = () => modal.classList.remove('active');
  }

  const body = document.getElementById('quiz-modal-body');
  body.innerHTML = '';

  if (!targetQuiz) {
    const empty = document.createElement('div');
    empty.className = 'quiz-card';
    empty.innerHTML = `
      <div class="quiz-card-title">Chưa có Quiz nào</div>
      <p style="font-size:13.5px;line-height:1.65;margin-bottom:14px;color:var(--text);">
        Hãy nhờ AI tạo một quiz trắc nghiệm có đáp án để tự chấm điểm. Ví dụ gõ:<br>
        <code style="display:inline-block;margin-top:6px;padding:4px 8px;border-radius:6px;background:var(--surface-2);">
          Tạo quiz Hóa học 3 câu trắc nghiệm có đáp án, định dạng khối quiz
        </code>
      </p>
    `;
    const btn = document.createElement('button');
    btn.className = 'quiz-confirm-btn';
    btn.textContent = '🤖 Nhờ AI tạo Quiz ngay';
    btn.onclick = () => {
      modal.classList.remove('active');
      const inp = document.getElementById('chat-input');
      if (inp) {
        inp.value = normalizeText(
          'Hãy tạo cho mình một quiz trắc nghiệm 3–5 câu có đáp án đúng để tự chấm điểm (chỉ gồm câu hỏi trắc nghiệm, không thêm ô ý tưởng bổ sung), theo đúng định dạng khối ```quiz ... ```.'
        );
        inp.dispatchEvent(new Event('input'));
        inp.focus();
      }
    };
    empty.appendChild(btn);
    body.appendChild(empty);
  } else {
    sanitizeQuizData(targetQuiz);
    body.appendChild(createQuizCard(targetQuiz, { onConfirmCloseModal: true }));
  }

  modal.classList.add('active');
}
