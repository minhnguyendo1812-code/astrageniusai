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

// ============================================================
// MÃ HÓA / LƯU TRỮ TIẾN TRÌNH QUIZ
// ============================================================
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
  try {
    localStorage.setItem(getQuizKey(quiz), JSON.stringify(st));
  } catch {}
}

function clearQuizState(quiz) {
  try {
    localStorage.removeItem(getQuizKey(quiz));
  } catch {}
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
// CHẤM ĐIỂM CÂU HỎI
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
// KHUNG LAUNCHER TRONG CHAT (BẤM ĐỂ MỞ MODAL QUIZ)
// ============================================================
export function createQuizLauncherBox(quiz, onOpen) {
  const total = Array.isArray(quiz?.questions) ? quiz.questions.length : 0;

  // Kiểm tra xem có tiến trình đang làm dở không
  const saved = loadQuizState(quiz);
  let inProgress = false;
  if (saved && typeof saved === 'object') {
    if (saved.graded) inProgress = false;
    else if (saved.mode === 'game') {
      if (saved.gameSubMode === 'boss') inProgress = saved.boss?.status === 'playing';
      else if (saved.gameSubMode === 'bet') inProgress = !saved.bet?.finished;
      else inProgress = !saved.rogue?.finished;
    } else {
      inProgress = Object.keys(saved.answers || {}).length > 0 || (saved.stepIdx || 0) > 0;
    }
  }

  const box = document.createElement('button');
  box.type = 'button';
  box.className = 'quiz-launcher-box';
  box.title = 'Bấm để mở Quiz';

  box.innerHTML = `
    <div class="quiz-launcher-icon">📝</div>
    <div class="quiz-launcher-info">
      <div class="quiz-launcher-title">${esc(quiz?.title || 'Quiz')}</div>
      <div class="quiz-launcher-meta">
        <span>${total} câu hỏi</span>
        <span>·</span>
        <span>Truyền thống / Từng câu / Game</span>
        ${inProgress ? '<span class="quiz-launcher-badge">Đang làm dở</span>' : ''}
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
// CARD QUIZ ĐẦY ĐỦ (DÙNG TRONG MODAL)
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

export function createQuizCard(quiz, options = {}) {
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
      lastDmg: 0,
      lastCrit: false,
      feedback: ''
    },
    bet: {
      coins: 100,
      currentIdx: 0,
      confidence: 20,
      finished: false,
      highBetWrong: [],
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
    const oldBanner = card.querySelector('.quiz-grade-banner');
    if (oldBanner) oldBanner.remove();
    persist();
    renderCurrentMode();
  }

  function notifyGrade(result) {
    state.graded = true;
    state.gradeResult = result;
    if (typeof options.onGrade === 'function') {
      try { options.onGrade(result); } catch {}
    }
  }

  const title = document.createElement('div');
  title.className = 'quiz-card-title';
  renderRichText(title, quiz.title || 'Biểu mẫu câu hỏi');
  card.appendChild(title);

  const bodyEl = document.createElement('div');
  card.appendChild(bodyEl);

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

    if (q.type === 'radio' || q.type === 'checkbox' || !q.options) {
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
  // 1. CHẾ ĐỘ TRUYỀN THỐNG
  // ============================================================
  function renderTraditional() {
    bodyEl.innerHTML = '';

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
          }
        })
      );
    });
    bodyEl.appendChild(list);

    if (!state.graded) {
      const confirmBtn = document.createElement('button');
      confirmBtn.className = 'quiz-confirm-btn';
      confirmBtn.textContent = normalizeText(quiz.confirmText || quiz.buttonText || 'Xác nhận & Chấm điểm');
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
  // 2. CHẾ ĐỘ TỪNG CÂU (SLIDE)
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
  // 3. CHẾ ĐỘ GAME (3 LOẠI: BOSS / BET / ROGUELIKE)
  // ============================================================
  function renderGame() {
    bodyEl.innerHTML = '';

    const subBar = document.createElement('div');
    subBar.className = 'quiz-submode-bar';
    const SUBS = [
      { id: 'boss', label: '⚔️ Đánh Boss' },
      { id: 'bet', label: '💰 Đặt cược tự tin' },
      { id: 'roguelike', label: '🃏 Mở khóa thẻ (Roguelike)' }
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

  // 3A. BOSS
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
    const bossFace = b.status === 'won' ? '💀' : b.hp <= b.maxHp * 0.3 ? '👺' : b.hp <= b.maxHp * 0.6 ? '👹' : '🐲';

    arena.innerHTML = `
      <div class="boss-top">
        <div class="boss-avatar ${b.lastCrit ? 'crit-hit' : b.lastDmg ? 'hit' : ''}">${bossFace}</div>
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

    if (b.lastDmg > 0) {
      const fl = document.createElement('div');
      fl.className = 'boss-dmg-float' + (b.lastCrit ? ' crit' : '');
      fl.textContent = b.lastCrit ? `CRIT! -${b.lastDmg} HP` : `-${b.lastDmg} HP`;
      arena.appendChild(fl);
    }

    bodyEl.appendChild(arena);

    if (b.status === 'won') {
      const box = document.createElement('div');
      box.className = 'quiz-feedback-box ok';
      box.textContent = '🎉 Chiến thắng! Bạn đã hạ gục Boss!';
      bodyEl.appendChild(box);

      const retry = document.createElement('button');
      retry.className = 'quiz-confirm-btn';
      retry.textContent = '🔄 Đánh lại Boss';
      retry.onclick = resetAll;
      bodyEl.appendChild(retry);
      return;
    }

    if (b.status === 'lost') {
      const box = document.createElement('div');
      box.className = 'quiz-feedback-box bad';
      box.textContent = '💀 Bạn đã hết tim! Boss vẫn còn ' + b.hp + ' HP.';
      bodyEl.appendChild(box);

      const row = document.createElement('div');
      row.style.cssText = 'display:flex;gap:8px;margin-top:12px;flex-wrap:wrap;';

      const revive = document.createElement('button');
      revive.className = 'quiz-confirm-btn';
      revive.style.cssText = 'flex:1;margin-top:0;';
      revive.textContent = '💚 Hồi sinh (Hồi 1 ❤️ & đánh tiếp)';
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
      fb.className = 'quiz-feedback-box ' + (b.feedback.startsWith('❌') ? 'bad' : b.feedback.startsWith('✅') ? 'ok' : 'info');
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
        b.lastDmg = dmg;
        b.lastCrit = isCrit;
        b.feedback = isCrit
          ? `⚔️ CRIT! Combo x${b.combo} gây ${dmg} sát thương!`
          : `✅ Chính xác! Gây ${dmg} sát thương lên Boss.`;

        b.queue.shift();

        if (b.hp <= 0 || !b.queue.length) {
          b.status = 'won';
          const allAns = questions.map((qq, i) => ({
            id: qq.id || `q${i}`,
            label: qq.label || `Câu ${i + 1}`,
            value: state.answers[i] ?? ''
          }));
          notifyGrade(gradeQuiz(quiz, allAns));
        }
      } else {
        b.combo = 0;
        b.hearts = Math.max(0, b.hearts - 1);
        b.lastDmg = 0;
        b.lastCrit = false;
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

  // 3B. BET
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
      persist();
    }

    if (b.finished) {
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
          item.innerHTML = `<strong>${esc(h.label)}</strong><br>Bạn chọn: <span style="color:#f87171">${esc(h.selected || '(bỏ trống)')}</span> — Đáp án đúng: <span style="color:#4ade80;font-weight:700">${esc(h.correct)}</span>`;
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

    if (b.feedback) {
      const fb = document.createElement('div');
      fb.className = 'quiz-feedback-box ' + (b.feedback.startsWith('❌') ? 'bad' : 'ok');
      fb.textContent = b.feedback;
      bodyEl.appendChild(fb);
    }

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
        b.coins += bet;
        b.feedback = `✅ Chính xác! Bạn thắng +${bet} Xu.`;
      } else if (correct === false) {
        b.coins -= penalty;
        b.feedback = `❌ Sai! Bạn mất -${penalty} Xu.`;
        if (bet === 40) {
          b.highBetWrong.push({
            label: q.label || `Câu ${qIdx + 1}`,
            selected: Array.isArray(currentVal) ? currentVal.join(', ') : String(currentVal || ''),
            correct: formatChemFormulas(getCorrectAnswerDisplay(q))
          });
        }
      } else {
        b.feedback = '📝 Đã ghi nhận câu trả lời.';
      }

      state.answers[qIdx] = currentVal;
      b.currentIdx += 1;

      if (b.currentIdx >= total) {
        b.finished = true;
        const allAns = questions.map((qq, i) => ({
          id: qq.id || `q${i}`,
          label: qq.label || `Câu ${i + 1}`,
          value: state.answers[i] ?? ''
        }));
        notifyGrade(gradeQuiz(quiz, allAns));
      }

      persist();
      renderBetGame();
    };
    bodyEl.appendChild(submitBtn);
  }

  // 3C. ROGUELIKE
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
    if (!r.inventory.length) {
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

    if (r.showingReward) {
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
          r.feedback = `🃏 Đã thêm ${def.icon} ${def.name} vào khay thẻ!`;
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
      const done = document.createElement('div');
      done.className = 'quiz-feedback-box ok';
      done.innerHTML = `🎉 Hoàn thành tất cả câu hỏi!<br>Tổng điểm: ⭐ ${r.points} điểm · Số thẻ còn lại: ${r.inventory.length}`;
      bodyEl.appendChild(done);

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
        (r.feedback.startsWith('❌') ? 'bad' : r.feedback.startsWith('✅') ? 'ok' : 'info');
      fb.textContent = r.feedback;
      bodyEl.appendChild(fb);
    }

    const infoLine = document.createElement('div');
    infoLine.style.cssText = 'font-size:12px;color:var(--text-dim);margin-bottom:8px;';
    infoLine.textContent = `Còn ${r.queue.length} câu trong hàng đợi${r.doubledNext ? ' · ✨ Câu này được Nhân đôi điểm!' : ''}`;
    bodyEl.appendChild(infoLine);

    let currentVal = '';

    bodyEl.appendChild(
      renderQuestionBlock(q, qIdx, {
        scope: 'rogue_' + qIdx,
        value: currentVal,
        eliminated: r.eliminated || [],
        onChange: val => { currentVal = val; }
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

      if (correct === true) {
        const pts = r.doubledNext ? 20 : 10;
        r.doubledNext = false;
        r.points += pts;
        r.queue.shift();
        r.streak = Math.min(3, r.streak + 1);
        r.feedback = `✅ Chính xác! +${pts} điểm.`;

        if (r.streak >= 3) {
          r.streak = 0;
          r.showingReward = true;
          r.rewardCards = pickRandomRogueCards().map(c => c.id);
          r.feedback = '⏳ Tạm dừng 2 giây để mở khóa thẻ nâng cấp...';
          persist();
          renderRogueGame();
          setTimeout(() => {
            if (!document.body.contains(card)) return;
            persist();
            renderRogueGame();
          }, 2000);
          return;
        }

        if (!r.queue.length) {
          r.finished = true;
          const allAns = questions.map((qq, i) => ({
            id: qq.id || `q${i}`,
            label: qq.label || `Câu ${i + 1}`,
            value: state.answers[i] ?? ''
          }));
          notifyGrade(gradeQuiz(quiz, allAns));
        }
      } else {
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
      const q = questions[r.queue[0]];
      if (!q) return;

      if (cardId === 'fifty') {
        if (!q.options || q.options.length < 3) {
          showToast('Câu này không đủ đáp án để dùng 50/50');
          return;
        }
        const wrongIndices = [];
        q.options.forEach((opt, idx) => {
          const isCorr = isQuestionCorrect(q, normalizeText(opt)) === true;
          const hasAns = (q.answer ?? q.correct ?? q.correctAnswer) !== undefined;
          if (hasAns && isCorr === false) wrongIndices.push(idx);
        });
        let toRemove = wrongIndices.slice(0, 2);
        if (toRemove.length < 2) {
          for (let i = q.options.length - 1; i >= 0 && toRemove.length < 2; i--) {
            if (!toRemove.includes(i)) {
              const isCorr = isQuestionCorrect(q, normalizeText(q.options[i])) === true;
              if (!isCorr) toRemove.push(i);
            }
          }
        }
        r.inventory.splice(cardIndex, 1);
        r.eliminated = toRemove;
        r.feedback = '✂️ Đã dùng Thẻ 50/50: loại bỏ 2 đáp án sai!';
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
        persist();
        renderRogueGame();
        return;
      }

      if (cardId === 'skip') {
        r.inventory.splice(cardIndex, 1);
        r.queue.push(r.queue.shift());
        r.feedback = '⏭️ Đã dùng Thẻ Bỏ qua: đẩy câu hiện tại xuống cuối hàng đợi (không phạt).';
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
// THAY KHỐI ```quiz``` TRONG CHAT BẰNG KHUNG LAUNCHER GỌN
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
          'Hãy tạo cho mình một quiz trắc nghiệm 3–5 câu có đáp án đúng để tự chấm điểm, theo đúng định dạng khối ```quiz ... ```.'
        );
        inp.dispatchEvent(new Event('input'));
        inp.focus();
      }
    };
    empty.appendChild(btn);
    body.appendChild(empty);
  } else {
    body.appendChild(createQuizCard(targetQuiz, { onConfirmCloseModal: true }));
  }

  modal.classList.add('active');
}
