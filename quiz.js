import { WORLDBUILDING_QUIZ } from './config.js';
import { normalizeText, formatChemFormulas, uid, showToast, gzipStringToBase64, gunzipBase64ToStr } from './utils.js';
import { renderRichText } from './renderer.js';

async function packQuizData(obj) {
  const json = JSON.stringify(obj);
  const { mode, data } = await gzipStringToBase64(json);
  return `[ASTRA-QUIZ-PACK:v1:${mode}]${data}[/ASTRA-QUIZ-PACK]`;
}

export function formatQuizReadable(data) {
  const lines = [`📋 ${data.title || 'Biểu mẫu / Quiz'}${data.submittedAt ? ' — ' + new Date(data.submittedAt).toLocaleString('vi-VN') : ''}`];
  (data.answers || []).forEach(a => {
    const val = Array.isArray(a.value) ? a.value.join(', ') : (a.value || '(bỏ trống)');
    lines.push(`• ${a.label}: ${val}`);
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

export function injectPackIntoInput(packText) {
  const inp = document.getElementById('chat-input');
  if (!inp) return;
  inp.value = packText;
  inp.dispatchEvent(new Event('input'));
  inp.focus();
  try { inp.setSelectionRange(inp.value.length, inp.value.length); } catch {}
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

  questions.forEach((q) => {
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
      (q.options || []).forEach((opt) => {
        const optLabel = document.createElement('label');
        optLabel.className = 'quiz-radio-label';

        const input = document.createElement('input');
        input.type = q.type === 'radio' ? 'radio' : 'checkbox';
        input.name = qWrap.dataset.qid;
        input.value = normalizeText(formatChemFormulas(opt));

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

  const packOutput = document.createElement('div');
  packOutput.className = 'quiz-pack-output';
  card.appendChild(packOutput);

  confirmBtn.onclick = async () => {
    const answers = [];
    const qWraps = card.querySelectorAll('.quiz-q');
    let missingRadio = false;

    qWraps.forEach((qw, idx) => {
      const qDef = questions[idx] || {};
      const qid = qDef.id || qw.dataset.qid;
      const type = qDef.type || (qw.querySelector('textarea') ? 'textarea' : 'radio');
      const labelText = qDef.label || qw.querySelector('.quiz-q-label')?.textContent || qid;

      if (type === 'radio') {
        const checked = qw.querySelector('input[type="radio"]:checked');
        if (!checked) missingRadio = true;
        answers.push({ id: qid, label: labelText, value: checked ? checked.value : '' });
      } else if (type === 'checkbox') {
        const checked = Array.from(qw.querySelectorAll('input[type="checkbox"]:checked')).map(i => i.value);
        answers.push({ id: qid, label: labelText, value: checked });
      } else {
        const ta = qw.querySelector('textarea, input[type="text"]');
        answers.push({ id: qid, label: labelText, value: ta ? normalizeText(ta.value.trim()) : '' });
      }
    });

    if (missingRadio) {
      showToast('Vui lòng chọn đủ các câu hỏi trước khi xác nhận!');
      return;
    }

    const payload = {
      type: 'astra-quiz-pack',
      v: 1,
      title: quiz.title || 'Quiz',
      submittedAt: new Date().toISOString(),
      answers
    };

    const packText = await packQuizData(payload);
    injectPackIntoInput(packText);

    packOutput.innerHTML = '';
    packOutput.classList.add('visible');
    const pre = document.createElement('div');
    pre.textContent = packText;
    packOutput.appendChild(pre);

    const actions = document.createElement('div');
    actions.className = 'quiz-pack-actions';

    const copyPackBtn = document.createElement('button');
    copyPackBtn.className = 'msg-action-btn';
    copyPackBtn.style.cssText = 'width:auto;padding:5px 10px;font-size:11px;gap:4px;display:inline-flex;';
    copyPackBtn.textContent = '📋 Copy gói nén';
    copyPackBtn.onclick = () => navigator.clipboard.writeText(packText).then(() => showToast('📋 Đã copy gói nén'));

    const dlPackBtn = document.createElement('button');
    dlPackBtn.className = 'msg-action-btn';
    dlPackBtn.style.cssText = 'width:auto;padding:5px 10px;font-size:11px;gap:4px;display:inline-flex;';
    dlPackBtn.textContent = '⬇ Tải .txt';
    dlPackBtn.onclick = () => {
      const bl = new Blob([packText], { type: 'text/plain;charset=utf-8' });
      const u = URL.createObjectURL(bl);
      const a = document.createElement('a');
      a.href = u; a.download = `quiz-pack-${Date.now().toString(36)}.txt`; a.click();
      URL.revokeObjectURL(u);
    };

    actions.appendChild(copyPackBtn);
    actions.appendChild(dlPackBtn);
    packOutput.appendChild(actions);

    confirmBtn.textContent = '✓ Đã đưa gói nén vào khung chat';
    showToast('📦 Đã đưa gói nén câu trả lời vào khung chat!');

    if (options.onConfirmCloseModal) {
      document.getElementById('quiz-modal')?.classList.remove('active');
    }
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
  found.forEach(async (m) => {
    try {
      const data = await decodeQuizPackString(m[1], m[2].trim());
      const box = document.createElement('div');
      box.className = 'quiz-pack-decoded';
      box.textContent = '🔓 Đã giải nén:\n' + formatQuizReadable(data);
      el.appendChild(box);
    } catch {}
  });
}

export function openWorldbuildingQuizModal() {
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
  body.appendChild(createQuizCard(WORLDBUILDING_QUIZ, { onConfirmCloseModal: true }));
  modal.classList.add('active');
}
