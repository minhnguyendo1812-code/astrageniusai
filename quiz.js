import {
  normalizeText, formatChemFormulas, uid, showToast,
  gzipStringToBase64, gunzipBase64ToStr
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

async function packQuizData(obj) {
  const json = JSON.stringify(obj);
  const { mode, data } = await gzipStringToBase64(json);
  return `[ASTRA-QUIZ-PACK:v1:${mode}]${data}[/ASTRA-QUIZ-PACK]`;
}

export function formatQuizReadable(data) {
  const lines = [`📋 ${data.title || 'Biểu mẫu / Quiz'}${data.submittedAt ? ' — ' + new Date(data.submittedAt).toLocaleString('vi-VN') : ''}`];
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

function norm(v) { return normalizeText(v ?? '').trim().toLowerCase(); }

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

function isQuestionGradable(q) {
  const rawCorrect = q.answer ?? q.correct ?? q.correctAnswer;
  return rawCorrect !== undefined && rawCorrect !== null && rawCorrect !== '';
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
// QUIZ CARD VỚI 3 CHẾ ĐỘ: TRUYỀN THỐNG / TỪNG CÂU / GAME
// ============================================================
export function createQuizCard(quiz, options = {}) {
  const card = document.createElement('div');
  card.className = 'quiz-card';
  card.dataset.quizId = uid();

  const questions = Array.isArray(quiz.questions) ? quiz.questions : [];
  const state = {
    mode: options.initialMode || 'traditional', // traditional | step | game
    stepIdx: 0,
    answers: {},
    graded: false,
    gradeResult: null,
    gameRaf: null,
    gameActive: false,
    gameTypeIdx: 0,
    gameScore: 0,
    gameLives: 3,
    gameQIdx: 0,
    gameOver: false
  };

  const bodyEl = document.createElement('div');
  card.appendChild(bodyEl);

  // ---- HÀM CHẤM ĐIỂM & HIỂN THỊ TRỰC TIẾP TRONG CARD (KHÔNG GỬI AI) ----
  function collectAnswersFromDOM(scope) {
    const list = [];
    scope.querySelectorAll('.quiz-q').forEach((qw, idx) => {
      const q = questions[idx] || {};
      const qid = q.id || qw.dataset.qid || `q${idx}`;
      const type = q.type || (qw.querySelector('textarea') ? 'textarea' : 'radio');
      let value = '';

      if (type === 'radio') {
        const checked = qw.querySelector('input[type="radio"]:checked');
        value = checked ? (checked.dataset.raw || checked.value) : '';
      } else if (type === 'checkbox') {
        value = Array.from(qw.querySelectorAll('input[type="checkbox"]:checked'))
          .map(i => i.dataset.raw || i.value);
      } else {
        const ta = qw.querySelector('textarea, input[type="text"]');
        value = ta ? normalizeText(ta.value.trim()) : '';
      }

      const labelText = q.label || qw.querySelector('.quiz-q-label')?.textContent || qid;
      list.push({ id: qid, label: labelText, value });
    });
    return list;
  }

  function applyGradingToCard(result) {
    state.graded = true;
    state.gradeResult = result;

    // Banner điểm
    const oldBanner = card.querySelector('.quiz-grade-banner');
    if (oldBanner) oldBanner.remove();

    const banner = document.createElement('div');
    banner.className = 'quiz-grade-banner' + (result.graded && result.score === result.totalGradable ? ' is-perfect' : '');
    banner.innerHTML = result.graded
      ? `<span>🏆 Kết quả: ${result.score}/${result.totalGradable} câu đúng</span>`
      : `<span>📝 Đã ghi nhận câu trả lời</span>`;
    const retryBtn = document.createElement('button');
    retryBtn.className = 'quiz-nav-btn';
    retryBtn.style.cssText = 'width:auto;padding:6px 12px;font-size:12px;';
    retryBtn.textContent = '🔄 Làm lại';
    retryBtn.onclick = () => {
      state.graded = false;
      state.gradeResult = null;
      state.answers = {};
      state.stepIdx = 0;
      state.gameScore = 0;
      state.gameLives = 3;
      state.gameQIdx = 0;
      state.gameOver = false;
      renderCurrentMode();
    };
    banner.appendChild(retryBtn);
    card.insertBefore(banner, bodyEl);

    if (options.onGrade) {
      try { options.onGrade(result); } catch {}
    }
  }

  function renderQuestionDOM(q, idx, opts = {}) {
    const qWrap = document.createElement('div');
    qWrap.className = 'quiz-q';
    qWrap.dataset.qid = q.id || `q${idx}`;
    qWrap.dataset.qIndex = String(idx);

    const label = document.createElement('div');
    label.className = 'quiz-q-label';
    renderRichText(label, q.label || `Câu ${idx + 1}`);
    qWrap.appendChild(label);

    const currentVal = state.answers[idx];

    if (q.type === 'radio' || q.type === 'checkbox') {
      const group = document.createElement('div');
      group.className = 'quiz-radio-group';
      const checkedOpts = Array.isArray(currentVal) ? currentVal : (currentVal ? [currentVal] : []);

      (q.options || []).forEach(opt => {
        const optNorm = normalizeText(opt);
        const optLabel = document.createElement('label');
        optLabel.className = 'quiz-radio-label';

        const input = document.createElement('input');
        input.type = q.type === 'radio' ? 'radio' : 'checkbox';
        input.name = (q.id || `q${idx}`) + '_' + opts.scopeId;
        input.value = optNorm;
        input.dataset.raw = optNorm;
        if (checkedOpts.includes(optNorm)) input.checked = true;
        if (opts.disabled) input.disabled = true;

        input.onchange = () => {
          if (q.type === 'radio') {
            state.answers[idx] = optNorm;
          } else {
            const arr = Array.isArray(state.answers[idx]) ? [...state.answers[idx]] : [];
            if (input.checked) { if (!arr.includes(optNorm)) arr.push(optNorm); }
            else state.answers[idx] = arr.filter(x => x !== optNorm);
            state.answers[idx] = arr.filter(x => {
              const el = group.querySelector(`input[value="${CSS.escape(x)}"]`);
              return el ? el.checked : arr.includes(x);
            });
          }
        };

        const span = document.createElement('span');
        span.className = 'quiz-opt-text';
        renderRichText(span, opt);

        if (opts.showResult && opts.gradedAnswer) {
          const qObj = questions[idx];
          const isThisOptCorrect = isQuestionCorrect(qObj, optNorm) === true;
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
      ta.value = normalizeText(currentVal || '');
      if (opts.disabled) ta.disabled = true;
      ta.oninput = () => { state.answers[idx] = normalizeText(ta.value); };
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
        status.innerHTML = `<span>❌ Chưa đúng</span> <span class="correct-ans">Đáp án đúng: ${normalizeText(formatChemFormulas(correctDisp))}</span>`;
      } else {
        status.className = 'quiz-q-status';
        status.textContent = '📝 Đã ghi nhận câu trả lời';
      }
      qWrap.appendChild(status);
    }

    return qWrap;
  }

  // ---- CHẾ ĐỘ 1: TRUYỀN THỐNG ----
  function renderTraditional() {
    bodyEl.innerHTML = '';

    const list = document.createElement('div');
    list.className = 'quiz-traditional-list';

    questions.forEach((q, idx) => {
      const qEl = renderQuestionDOM(q, idx, {
        scopeId: 'trad',
        disabled: state.graded,
        showResult: state.graded,
        gradedAnswer: state.gradeResult?.answers?.[idx]
      });
      list.appendChild(qEl);
    });
    bodyEl.appendChild(list);

    if (!state.graded) {
      const confirmBtn = document.createElement('button');
      confirmBtn.className = 'quiz-confirm-btn';
      confirmBtn.textContent = normalizeText(quiz.confirmText || quiz.buttonText || 'Xác nhận & Chấm điểm');
      confirmBtn.onclick = () => {
        let missingRadio = false;
        questions.forEach((q, idx) => {
          if (q.type === 'radio' && !state.answers[idx]) missingRadio = true;
        });
        if (missingRadio) {
          showToast('Vui lòng chọn đủ các câu hỏi trước khi chấm điểm!');
          return;
        }
        const rawAnswers = questions.map((q, idx) => ({
          id: q.id || `q${idx}`,
          label: q.label || `Câu ${idx + 1}`,
          value: state.answers[idx] ?? ''
        }));
        const result = gradeQuiz(quiz, rawAnswers);
        applyGradingToCard(result);
        renderTraditional();
      };
      bodyEl.appendChild(confirmBtn);
    }
  }

  // ---- CHẾ ĐỘ 2: TỪNG CÂU (SLIDE) ----
  function renderStep() {
    bodyEl.innerHTML = '';
    const total = questions.length;
    if (!total) return;

    const idx = Math.min(Math.max(state.stepIdx, 0), total - 1);
    state.stepIdx = idx;

    const header = document.createElement('div');
    header.className = 'quiz-step-header';
    header.innerHTML = `<span>Câu ${idx + 1} / ${total}</span><span>${state.graded ? 'Đã chấm điểm' : 'Chế độ từng câu'}</span>`;
    bodyEl.appendChild(header);

    const bar = document.createElement('div');
    bar.className = 'quiz-progress-bar';
    const fill = document.createElement('div');
    fill.className = 'quiz-progress-fill';
    fill.style.width = `${((idx + 1) / total) * 100}%`;
    bar.appendChild(fill);
    bodyEl.appendChild(bar);

    const q = questions[idx];
    const qEl = renderQuestionDOM(q, idx, {
      scopeId: 'step_' + idx,
      disabled: state.graded,
      showResult: state.graded,
      gradedAnswer: state.gradeResult?.answers?.[idx]
    });
    bodyEl.appendChild(qEl);

    const nav = document.createElement('div');
    nav.className = 'quiz-step-nav';

    const prevBtn = document.createElement('button');
    prevBtn.className = 'quiz-nav-btn';
    prevBtn.textContent = '← Trước';
    prevBtn.disabled = idx === 0;
    prevBtn.onclick = () => { state.stepIdx--; renderStep(); };

    const nextBtn = document.createElement('button');
    nextBtn.className = 'quiz-nav-btn primary';

    if (idx < total - 1) {
      nextBtn.textContent = 'Tiếp →';
      nextBtn.onclick = () => { state.stepIdx++; renderStep(); };
    } else {
      nextBtn.textContent = state.graded ? 'Xem lại từ đầu' : '✓ Hoàn thành & Chấm điểm';
      nextBtn.onclick = () => {
        if (state.graded) {
          state.stepIdx = 0;
          renderStep();
          return;
        }
        // Kiểm tra các câu radio
        let missing = false;
        questions.forEach((qq, i) => {
          if (qq.type === 'radio' && !state.answers[i]) missing = true;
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
        applyGradingToCard(result);
        renderStep();
      };
    }

    nav.appendChild(prevBtn);
    nav.appendChild(nextBtn);
    bodyEl.appendChild(nav);
  }

  // ---- CHẾ ĐỘ 3: GAME ----
  function stopGameLoop() {
    state.gameActive = false;
    if (state.gameRaf) {
      cancelAnimationFrame(state.gameRaf);
      state.gameRaf = null;
    }
  }

  function renderGame() {
    stopGameLoop();
    bodyEl.innerHTML = '';

    const GAME_TYPES = [
      { id: 'catch', name: '🌟 Thu thập sao' },
      { id: 'dodge', name: '🚀 Né chướng ngại' },
      { id: 'target', name: '🎯 Bắn mục tiêu' }
    ];

    const currentType = GAME_TYPES[state.gameTypeIdx % GAME_TYPES.length];

    const wrap = document.createElement('div');
    wrap.className = 'quiz-game-wrap';

    const hud = document.createElement('div');
    hud.className = 'quiz-game-hud';
    hud.innerHTML = `
      <span id="qg-type">${currentType.name}</span>
      <span id="qg-progress">Câu ${Math.min(state.gameQIdx + 1, questions.length)}/${questions.length}</span>
      <span id="qg-score">Điểm: ${state.gameScore}</span>
      <span id="qg-lives">${'❤️'.repeat(Math.max(0, state.gameLives))}${'🖤'.repeat(Math.max(0, 3 - state.gameLives))}</span>
    `;
    wrap.appendChild(hud);

    const canvas = document.createElement('canvas');
    canvas.className = 'quiz-game-canvas';
    wrap.appendChild(canvas);

    const overlay = document.createElement('div');
    overlay.className = 'quiz-game-overlay hidden';
    wrap.appendChild(overlay);

    bodyEl.appendChild(wrap);

    // Nếu đã làm xong hết hoặc game over
    if (state.gameQIdx >= questions.length || state.gameOver) {
      const msg = document.createElement('div');
      msg.className = 'quiz-game-msg';
      const res = state.gradeResult;
      msg.innerHTML = `🎉 Hoàn thành trò chơi!<br>Điểm game: ${state.gameScore}<br>` +
        (res?.graded ? `🏆 Đúng ${res.score}/${res.totalGradable} câu hỏi` : '');
      overlay.innerHTML = '';
      overlay.appendChild(msg);
      const again = document.createElement('button');
      again.className = 'quiz-confirm-btn';
      again.textContent = '🔄 Chơi lại';
      again.onclick = () => {
        state.gameScore = 0;
        state.gameLives = 3;
        state.gameQIdx = 0;
        state.gameOver = false;
        state.graded = false;
        state.gradeResult = null;
        state.answers = {};
        const oldBanner = card.querySelector('.quiz-grade-banner');
        if (oldBanner) oldBanner.remove();
        renderGame();
      };
      overlay.appendChild(again);
      overlay.classList.remove('hidden');
      return;
    }

    // Thiết lập kích thước canvas
    const resizeCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(300, Math.floor(rect.width * dpr));
      canvas.height = Math.max(220, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const ctx = canvas.getContext('2d');
    resizeCanvas();

    // Điều khiển bằng chuột / cảm ứng / phím
    let pointerX = canvas.clientWidth / 2;
    let keys = {};
    canvas.addEventListener('pointermove', e => {
      const r = canvas.getBoundingClientRect();
      pointerX = e.clientX - r.left;
    });
    canvas.addEventListener('pointerdown', e => {
      const r = canvas.getBoundingClientRect();
      pointerX = e.clientX - r.left;
      if (currentType.id === 'target') {
        const x = e.clientX - r.left;
        const y = e.clientY - r.top;
        gameState.targets.forEach(t => {
          if (!t.hit && Math.hypot(x - t.x, y - t.y) < t.r + 8) {
            t.hit = true;
            gameState.caught++;
            state.gameScore += 10;
            updateHud();
          }
        });
      }
    });
    window.addEventListener('keydown', e => { keys[e.key] = true; });
    window.addEventListener('keyup', e => { keys[e.key] = false; });

    const gameState = {
      caught: 0,
      targetGoal: 5,
      stars: [],
      targets: [],
      playerX: canvas.clientWidth / 2,
      playerY: canvas.clientHeight - 34,
      startTime: performance.now(),
      dodgeTime: 6500,
      tick: 0
    };

    // Khởi tạo target cho game bắn mục tiêu
    if (currentType.id === 'target') {
      for (let i = 0; i < 5; i++) {
        gameState.targets.push({
          x: 40 + Math.random() * (canvas.clientWidth - 80),
          y: 40 + Math.random() * (canvas.clientHeight - 80),
          r: 20,
          hit: false
        });
      }
      gameState.targetGoal = 5;
    }

    function updateHud() {
      const s = wrap.querySelector('#qg-score');
      const l = wrap.querySelector('#qg-lives');
      const p = wrap.querySelector('#qg-progress');
      if (s) s.textContent = `Điểm: ${state.gameScore}`;
      if (l) l.textContent = '❤️'.repeat(Math.max(0, state.gameLives)) + '🖤'.repeat(Math.max(0, 3 - state.gameLives));
      if (p) p.textContent = `Câu ${Math.min(state.gameQIdx + 1, questions.length)}/${questions.length}`;
    }

    function triggerQuestion() {
      stopGameLoop();
      const qIdx = state.gameQIdx;
      const q = questions[qIdx];
      if (!q) {
        state.gameOver = true;
        renderGame();
        return;
      }

      overlay.innerHTML = '';
      overlay.classList.remove('hidden');

      const box = document.createElement('div');
      box.style.cssText = 'background:var(--bg-2);border-radius:12px;padding:14px;';

      const qWrap = document.createElement('div');
      qWrap.className = 'quiz-q';
      qWrap.dataset.qid = q.id || `gq${qIdx}`;

      const label = document.createElement('div');
      label.className = 'quiz-q-label';
      renderRichText(label, q.label || `Câu ${qIdx + 1}`);
      qWrap.appendChild(label);

      let selectedVal = '';
      if (q.type === 'radio' || q.type === 'checkbox' || !q.type) {
        const group = document.createElement('div');
        group.className = 'quiz-radio-group';
        (q.options || []).forEach(opt => {
          const optNorm = normalizeText(opt);
          const optLabel = document.createElement('label');
          optLabel.className = 'quiz-radio-label';
          const input = document.createElement('input');
          input.type = q.type === 'checkbox' ? 'checkbox' : 'radio';
          input.name = 'game_q_' + qIdx;
          input.value = optNorm;
          input.dataset.raw = optNorm;
          if (q.type === 'checkbox') {
            input.onchange = () => {
              const arr = Array.from(group.querySelectorAll('input:checked')).map(i => i.dataset.raw);
              selectedVal = arr;
            };
          } else {
            input.onchange = () => { selectedVal = optNorm; };
          }
          const span = document.createElement('span');
          span.className = 'quiz-opt-text';
          renderRichText(span, opt);
          optLabel.appendChild(input);
          optLabel.appendChild(span);
          group.appendChild(optLabel);
        });
        qWrap.appendChild(group);
      } else {
        const ta = document.createElement('textarea');
        ta.className = 'quiz-textarea';
        ta.placeholder = normalizeText(formatChemFormulas(q.placeholder || 'Nhập câu trả lời...'));
        ta.oninput = () => { selectedVal = normalizeText(ta.value); };
        qWrap.appendChild(ta);
      }

      box.appendChild(qWrap);

      const feedback = document.createElement('div');
      feedback.style.cssText = 'margin-top:10px;font-size:13px;font-weight:700;';
      box.appendChild(feedback);

      const submitBtn = document.createElement('button');
      submitBtn.className = 'quiz-confirm-btn';
      submitBtn.textContent = '✓ Trả lời';
      submitBtn.onclick = () => {
        const qCorrect = isQuestionCorrect(q, selectedVal);
        state.answers[qIdx] = selectedVal;

        if (qCorrect === true) {
          state.gameScore += 25;
          feedback.style.color = '#4ade80';
          feedback.textContent = '✅ Chính xác! +25 điểm, tiếp tục chơi...';
        } else if (qCorrect === false) {
          state.gameLives = Math.max(0, state.gameLives - 1);
          feedback.style.color = '#f87171';
          feedback.textContent = `❌ Sai rồi! Đáp án đúng: ${getCorrectAnswerDisplay(q)}`;
        } else {
          feedback.style.color = '#fbbf24';
          feedback.textContent = '📝 Đã ghi nhận câu trả lời, tiếp tục chơi...';
        }

        submitBtn.disabled = true;
        state.gameQIdx++;

        // Cập nhật lại điểm chấm tổng
        const rawAnswers = questions.map((qq, i) => ({
          id: qq.id || `q${i}`,
          label: qq.label || `Câu ${i + 1}`,
          value: state.answers[i] ?? ''
        }));
        state.gradeResult = gradeQuiz(quiz, rawAnswers);

        setTimeout(() => {
          overlay.classList.add('hidden');
          if (state.gameLives <= 0) {
            state.gameOver = true;
          }
          if (state.gameQIdx >= questions.length) {
            state.gameOver = true;
            applyGradingToCard(state.gradeResult);
          }
          state.gameTypeIdx++;
          renderGame();
        }, 1100);
      };
      box.appendChild(submitBtn);
      overlay.appendChild(box);
    }

    // Vòng lặp game
    function loop(now) {
      if (!state.gameActive) return;
      if (!document.body.contains(canvas)) { stopGameLoop(); return; }

      const W = canvas.clientWidth;
      const H = canvas.clientHeight;

      ctx.clearRect(0, 0, W, H);

      // Di chuyển người chơi
      if (keys['ArrowLeft'] || keys['a']) pointerX -= 10;
      if (keys['ArrowRight'] || keys['d']) pointerX += 10;
      pointerX = Math.max(24, Math.min(W - 24, pointerX));
      gameState.playerX = pointerX;

      // Vẽ nền sao nhẹ
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      for (let i = 0; i < 20; i++) {
        const sx = (i * 73 + gameState.tick * 0.4) % W;
        const sy = (i * 47 + gameState.tick * 0.8) % H;
        ctx.fillRect(sx, sy, 2, 2);
      }

      if (currentType.id === 'catch') {
        gameState.tick++;
        if (gameState.tick % 38 === 0) {
          gameState.stars.push({
            x: 24 + Math.random() * (W - 48),
            y: -10,
            r: 10,
            vy: 2 + Math.random() * 1.4
          });
        }

        // Vẽ người chơi
        ctx.beginPath();
        ctx.arc(gameState.playerX, gameState.playerY, 14, 0, Math.PI * 2);
        ctx.fillStyle = '#fbbf24';
        ctx.fill();

        // Vẽ & cập nhật sao
        for (let i = gameState.stars.length - 1; i >= 0; i--) {
          const st = gameState.stars[i];
          st.y += st.vy;
          ctx.beginPath();
          ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
          ctx.fillStyle = '#f472b6';
          ctx.fill();

          if (Math.hypot(st.x - gameState.playerX, st.y - gameState.playerY) < 24) {
            gameState.stars.splice(i, 1);
            gameState.caught++;
            state.gameScore += 10;
            updateHud();
            if (gameState.caught >= gameState.targetGoal) {
              triggerQuestion();
              return;
            }
          } else if (st.y > H + 20) {
            gameState.stars.splice(i, 1);
          }
        }
      } else if (currentType.id === 'dodge') {
        gameState.tick++;
        if (gameState.tick % 28 === 0) {
          gameState.stars.push({
            x: 20 + Math.random() * (W - 40),
            y: -16,
            w: 26,
            h: 26,
            vy: 2.6 + Math.random() * 1.6
          });
        }

        // Vẽ người chơi
        ctx.beginPath();
        ctx.arc(gameState.playerX, gameState.playerY, 14, 0, Math.PI * 2);
        ctx.fillStyle = '#22d3ee';
        ctx.fill();

        // Vẽ chướng ngại
        for (let i = gameState.stars.length - 1; i >= 0; i--) {
          const ob = gameState.stars[i];
          ob.y += ob.vy;
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(ob.x, ob.y, ob.w, ob.h);

          if (
            ob.y + ob.h >= gameState.playerY - 12 &&
            ob.y <= gameState.playerY + 12 &&
            gameState.playerX >= ob.x - 10 &&
            gameState.playerX <= ob.x + ob.w + 10
          ) {
            gameState.stars.splice(i, 1);
            state.gameLives = Math.max(0, state.gameLives - 1);
            updateHud();
            if (state.gameLives <= 0) {
              state.gameOver = true;
              applyGradingToCard(gradeQuiz(quiz, questions.map((qq, idx) => ({
                id: qq.id || `q${idx}`,
                label: qq.label || `Câu ${idx + 1}`,
                value: state.answers[idx] ?? ''
              }))));
              renderGame();
              return;
            }
          } else if (ob.y > H + 30) {
            gameState.stars.splice(i, 1);
          }
        }

        if (now - gameState.startTime >= gameState.dodgeTime) {
          triggerQuestion();
          return;
        }
      } else if (currentType.id === 'target') {
        gameState.targets.forEach(t => {
          if (t.hit) return;
          ctx.beginPath();
          ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(251, 191, 36, 0.25)';
          ctx.fill();
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(t.x, t.y, t.r * 0.45, 0, Math.PI * 2);
          ctx.fillStyle = '#f472b6';
          ctx.fill();
        });

        const hitCount = gameState.targets.filter(t => t.hit).length;
        if (hitCount >= gameState.targetGoal) {
          triggerQuestion();
          return;
        }
      }

      state.gameRaf = requestAnimationFrame(loop);
    }

    state.gameActive = true;
    state.gameRaf = requestAnimationFrame(loop);
  }

  function renderCurrentMode() {
    stopGameLoop();
    bodyEl.innerHTML = '';
    if (state.mode === 'step') renderStep();
    else if (state.mode === 'game') renderGame();
    else renderTraditional();
  }

  // ---- HEADER + MODE TABS ----
  const title = document.createElement('div');
  title.className = 'quiz-card-title';
  renderRichText(title, quiz.title || 'Biểu mẫu câu hỏi');
  card.appendChild(title);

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
      modeBar.querySelectorAll('.quiz-mode-tab').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      renderCurrentMode();
    };
    modeBar.appendChild(b);
  });
  card.appendChild(modeBar);

  renderCurrentMode();
  return card;
}

export function processQuizBlocks(el, options = {}) {
  el.querySelectorAll('code.language-quiz').forEach(c => {
    const pre = c.closest('pre');
    if (!pre || pre.dataset.quizDone) return;
    pre.dataset.quizDone = '1';
    let quizData;
    try { quizData = JSON.parse(normalizeText(c.textContent || '')); }
    catch { return; }
    saveLastQuiz(quizData);
    const card = createQuizCard(quizData, options);
    pre.replaceWith(card);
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
    modal.addEventListener('click', e => { if (e.target.id === 'quiz-modal') modal.classList.remove('active'); });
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
        inp.value = normalizeText('Hãy tạo cho mình một quiz trắc nghiệm 3–5 câu có đáp án đúng để tự chấm điểm, theo đúng định dạng khối ```quiz ... ```.');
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
