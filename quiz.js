import { emit } from './state.js';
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

export function createQuizCard(quiz, options = {}) {
  const card = document.createElement('div');
  card.className = 'quiz-card';
  card.dataset.quizId = uid();

  const title = document.createElement('div');
  title.className = 'quiz-card-title';
  renderRichText(title, quiz.title || 'Biểu mẫu câu hỏi');
  card.appendChild(title);

  const questions = Array.isArray(quiz.questions) ? quiz.questions : [];

  questions.forEach(q => {
    const qWrap = document.createElement('div');
    qWrap.className = 'quiz-q';
    qWrap.dataset.qid = q.id || uid();

    const label = document.createElement('div');
    label.className = 'quiz-q-label';
    renderRichText(label, q.label || '');
    qWrap.appendChild(label);

    if (q.type === 'radio' || q.type === 'checkbox') {
      const group = document.createElement('div');
      group.className = 'quiz-radio-group';
      (q.options || []).forEach(opt => {
        const optLabel = document.createElement('label');
        optLabel.className = 'quiz-radio-label';

        const input = document.createElement('input');
        input.type = q.type === 'radio' ? 'radio' : 'checkbox';
        input.name = qWrap.dataset.qid;
        input.value = normalizeText(opt);
        input.dataset.raw = normalizeText(opt);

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
      ta.dataset.qid = qWrap.dataset.qid;
      qWrap.appendChild(ta);
    }

    card.appendChild(qWrap);
  });

  const divider = document.createElement('hr');
  divider.className = 'quiz-divider';
  card.appendChild(divider);

  const confirmBtn = document.createElement('button');
  confirmBtn.className = 'quiz-confirm-btn';
  confirmBtn.textContent = normalizeText(quiz.confirmText || quiz.buttonText || 'Xác nhận');
  card.appendChild(confirmBtn);

  confirmBtn.onclick = async () => {
    const qWraps = card.querySelectorAll('.quiz-q');
    let missingRequired = false;

    const answers = qWraps.length ? Array.from(qWraps).map((qw, idx) => {
      const q = questions[idx] || {};
      const qid = q.id || qw.dataset.qid;
      const type = q.type || (qw.querySelector('textarea') ? 'textarea' : 'radio');
      const labelText = q.label || qw.querySelector('.quiz-q-label')?.textContent || qid;

      let value = '';
      if (type === 'radio') {
        const checked = qw.querySelector('input[type="radio"]:checked');
        if (!checked) missingRequired = true;
        value = checked ? (checked.dataset.raw || checked.value) : '';
      } else if (type === 'checkbox') {
        value = Array.from(qw.querySelectorAll('input[type="checkbox"]:checked'))
          .map(i => i.dataset.raw || i.value);
      } else {
        const ta = qw.querySelector('textarea, input[type="text"]');
        value = ta ? normalizeText(ta.value.trim()) : '';
      }

      const isCorrect = isQuestionCorrect(q, value);
      return { id: qid, label: labelText, value, isCorrect };
    }) : [];

    if (missingRequired) {
      showToast('Vui lòng chọn đủ các câu hỏi trước khi xác nhận!');
      return;
    }

    const gradable = answers.filter(a => a.isCorrect !== null);
    const totalGradable = gradable.length;
    const score = gradable.filter(a => a.isCorrect === true).length;
    const graded = totalGradable > 0;

    const payload = {
      type: 'astra-quiz-pack',
      v: 1,
      title: quiz.title || 'Quiz',
      submittedAt: new Date().toISOString(),
      graded, score, totalGradable, answers
    };

    const packText = await packQuizData(payload);
    const readableText = formatQuizReadable(payload);

    const resultData = {
      title: quiz.title || 'Quiz',
      graded, score, totalGradable,
      scoreText: graded ? `${score}/${totalGradable} câu đúng` : 'Đã ghi nhận câu trả lời',
      answers, readableText, packText,
      submittedAt: payload.submittedAt
    };

    if (options.onConfirmCloseModal) {
      document.getElementById('quiz-modal')?.classList.remove('active');
    }

    if (typeof options.onConfirm === 'function') options.onConfirm(resultData);
    else emit('quiz-confirmed', resultData);
  };

  return card;
}

export function processQuizBlocks(el) {
  el.querySelectorAll('code.language-quiz').forEach(c => {
    const pre = c.closest('pre');
    if (!pre || pre.dataset.quizDone) return;
    pre.dataset.quizDone = '1';
    let quizData;
    try { quizData = JSON.parse(normalizeText(c.textContent || '')); }
    catch { return; }
    saveLastQuiz(quizData);
    const card = createQuizCard(quizData);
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
