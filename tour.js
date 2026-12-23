import { normalizeText } from './utils.js';

export function initTour() {
  const STORAGE_KEY = 'tm_tour_done_v2';
  let currentStep = 0;
  let isRunning = false;
  const getEl = sel => document.querySelector(sel);

  const STEPS = [
    { target: () => getEl('#topbar'), title: 'Chào mừng đến Astra Genius 👋', desc: 'Đây là thanh điều khiển trên cùng. Chúng ta sẽ đi qua từng khu vực một để bạn biết cách dùng toàn bộ tính năng nhé!', place: 'bottom' },
    { target: () => window.innerWidth <= 768 ? getEl('#btn-toggle-sidebar') : getEl('#sidebar'), title: 'Thanh bên & Lịch sử trò chuyện', desc: 'Nơi lưu toàn bộ cuộc trò chuyện, thư mục, bộ nhớ (Memory), xuất/nhập dữ liệu. Trên điện thoại, bấm nút ☰ góc trên trái để mở.', place: 'right' },
    { target: () => window.innerWidth <= 768 ? getEl('#btn-new-chat') : getEl('#btn-new-chat-2'), title: 'Tạo cuộc trò chuyện mới', desc: 'Bấm nút "New Chat" để bắt đầu một cuộc trò chuyện mới tinh.', place: 'right' },
    { target: () => getEl('#mode-bar'), title: 'Chọn chế độ AI', desc: 'Chuyển giữa Chat, Code, Deep, Fast, Creative, Math, Trading, Research — AI sẽ trả lời theo phong cách chuyên biệt của từng chế độ.', place: 'bottom' },
    { target: () => getEl('#btn-tools'), title: 'Công cụ tiện ích (Tools)', desc: 'Mở bảng công cụ: Quiz/Biểu mẫu, Chạy code đa ngôn ngữ, tạo Prompt, đếm từ, xử lý văn bản, quản lý Memory và đọc văn bản.', place: 'bottom' },
    { target: () => getEl('.theme-wrapper'), title: 'Đổi giao diện (Theme)', desc: 'Rê chuột hoặc bấm vào để chọn nhanh các theme: Dark, Light, Matrix, Cyberpunk, Galaxy, Pixel.', place: 'bottom' },
    { target: () => getEl('#btn-sound'), title: 'Tự động đọc câu trả lời AI', desc: 'Bật/tắt giọng đọc AI cho câu trả lời. Ngoài ra mỗi tin nhắn AI cũng có nút loa riêng để đọc to hoặc dừng đọc.', place: 'bottom' },
    { target: () => getEl('#btn-guide'), title: 'Xem lại hướng dẫn', desc: 'Bất cứ lúc nào muốn xem lại hướng dẫn hoặc chạy lại tour này, hãy bấm vào nút dấu hỏi này nhé!', place: 'bottom' },
    { target: () => getEl('#quiz-btn') || getEl('#input-box'), title: 'Tạo / Mở Quiz', desc: 'Bấm nút này để mở bộ Quiz gần nhất. Nếu chưa có, bạn có thể nhờ AI tạo quiz trắc nghiệm có đáp án để tự chấm điểm và xem kết quả ngay trong chat.', place: 'top' },
    { target: () => getEl('#input-box'), title: 'Khung nhập câu hỏi', desc: 'Gõ câu hỏi tại đây. Nút + để đính kèm/kéo thả ảnh, nút micro để nhập giọng nói, nút Quiz để mở quiz, nút 😎 để đổi giọng điệu AI.', place: 'top' },
    { target: () => getEl('#btn-send'), title: 'Gửi tin nhắn', desc: 'Bấm nút Gửi (hoặc Enter) để trò chuyện với Astra Genius. Chúc bạn có trải nghiệm tuyệt vời! 🚀', place: 'top' }
  ];

  function ensureDom() {
    if (!document.getElementById('tour-spotlight')) {
      const sp = document.createElement('div');
      sp.id = 'tour-spotlight';
      document.body.appendChild(sp);
    }
    if (!document.getElementById('tour-box')) {
      const box = document.createElement('div');
      box.id = 'tour-box';
      box.innerHTML = `
        <div class="tour-step-badge"><span id="tour-step-label">Bước 1 / ${STEPS.length}</span></div>
        <div class="tour-title" id="tour-title"></div>
        <div class="tour-desc" id="tour-desc"></div>
        <div class="tour-footer">
          <div class="tour-dots" id="tour-dots"></div>
          <div class="tour-btns">
            <button class="tour-btn icon-btn skip" id="tour-skip-btn" title="Bỏ qua" aria-label="Bỏ qua">✕</button>
            <button class="tour-btn icon-btn prev" id="tour-prev-btn" title="Trước" aria-label="Trước">←</button>
            <button class="tour-btn next" id="tour-next-btn">Tiếp theo</button>
          </div>
        </div>
      `;
      document.body.appendChild(box);
      box.querySelector('#tour-skip-btn').onclick = finishTour;
      box.querySelector('#tour-prev-btn').onclick = () => { if (currentStep > 0) { currentStep--; renderStep(); } };
      box.querySelector('#tour-next-btn').onclick = () => {
        if (currentStep < STEPS.length - 1) { currentStep++; renderStep(); }
        else finishTour();
      };
    }
  }

  function renderDots() {
    const dots = document.getElementById('tour-dots');
    if (!dots) return;
    dots.innerHTML = '';
    STEPS.forEach((_, i) => {
      const d = document.createElement('span');
      d.className = 'tour-dot' + (i === currentStep ? ' active' : '');
      dots.appendChild(d);
    });
  }

  function position(targetEl, place) {
    const sp = document.getElementById('tour-spotlight');
    const box = document.getElementById('tour-box');
    if (!sp || !box || !targetEl) return;
    const rect = targetEl.getBoundingClientRect();
    const pad = 6;
    const spTop = Math.max(4, rect.top - pad);
    const spLeft = Math.max(4, rect.left - pad);
    const spWidth = Math.min(window.innerWidth - 8, rect.width + pad * 2);
    const spHeight = Math.min(window.innerHeight - 8, rect.height + pad * 2);
    sp.style.top = spTop + 'px'; sp.style.left = spLeft + 'px';
    sp.style.width = spWidth + 'px'; sp.style.height = spHeight + 'px';

    box.style.visibility = 'hidden';
    box.classList.add('active');
    const bw = box.offsetWidth || 320, bh = box.offsetHeight || 170, margin = 14;
    let top = spTop + spHeight + margin, left = spLeft + (spWidth - bw) / 2;
    const canBelow = (top + bh) <= window.innerHeight - 10;
    const canAbove = (spTop - bh - margin) >= 10;
    if (place === 'top' && canAbove) top = spTop - bh - margin;
    else if (place === 'bottom' && canBelow) top = spTop + spHeight + margin;
    else if (place === 'right') {
      const rl = spLeft + spWidth + margin;
      if (rl + bw <= window.innerWidth - 10) {
        left = rl;
        top = Math.min(Math.max(12, spTop + 10), window.innerHeight - bh - 12);
      } else if (canBelow) top = spTop + spHeight + margin;
      else if (canAbove) top = spTop - bh - margin;
    } else {
      if (canBelow) top = spTop + spHeight + margin;
      else if (canAbove) top = spTop - bh - margin;
      else top = 12;
    }
    left = Math.max(12, Math.min(left, window.innerWidth - bw - 12));
    top = Math.max(12, Math.min(top, window.innerHeight - bh - 12));
    box.style.left = left + 'px'; box.style.top = top + 'px';
    box.style.visibility = 'visible';
  }

  function renderStep() {
    ensureDom();
    const step = STEPS[currentStep];
    if (!step) return finishTour();
    const targetEl = step.target();
    if (!targetEl) {
      if (currentStep < STEPS.length - 1) { currentStep++; return renderStep(); }
      return finishTour();
    }
    const r = targetEl.getBoundingClientRect();
    if (r.top < 0 || r.bottom > window.innerHeight) {
      try { targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch {}
    }
    const sp = document.getElementById('tour-spotlight'), box = document.getElementById('tour-box');
    sp?.classList.add('active'); box?.classList.add('active');
    document.getElementById('tour-step-label').textContent = `Bước ${currentStep + 1} / ${STEPS.length}`;
    document.getElementById('tour-title').textContent = normalizeText(step.title);
    document.getElementById('tour-desc').textContent = normalizeText(step.desc);
    const prevBtn = document.getElementById('tour-prev-btn'), nextBtn = document.getElementById('tour-next-btn');
    prevBtn.disabled = currentStep === 0;
    nextBtn.textContent = currentStep === STEPS.length - 1 ? 'Hoàn tất' : 'Tiếp theo';
    renderDots();
    position(targetEl, step.place || 'bottom');
  }

  function startTour() {
    if (isRunning) return;
    isRunning = true;
    currentStep = 0;
    document.querySelectorAll('.guide-modal-overlay.active, #camera-modal.active, #essay-editor-modal.active, #code-modal.active, #quiz-modal.active')
      .forEach(m => m.classList.remove('active'));
    if (window.innerWidth <= 768) {
      document.getElementById('sidebar')?.classList.remove('open');
      document.getElementById('sidebar-overlay')?.classList.remove('show');
    }
    renderStep();
    window.addEventListener('resize', handleResize);
  }

  let resizeTimer = null;
  function handleResize() {
    if (!isRunning) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const step = STEPS[currentStep];
      const targetEl = step?.target();
      if (targetEl) position(targetEl, step.place || 'bottom');
    }, 120);
  }

  function finishTour() {
    isRunning = false;
    window.removeEventListener('resize', handleResize);
    document.getElementById('tour-spotlight')?.classList.remove('active');
    document.getElementById('tour-box')?.classList.remove('active');
    try { localStorage.setItem(STORAGE_KEY, '1'); } catch {}
  }

  function injectReplayButton() {
    const guideBody = document.querySelector('.guide-modal-body');
    if (!guideBody || document.getElementById('tour-replay-btn')) return;
    const btn = document.createElement('button');
    btn.id = 'tour-replay-btn';
    btn.textContent = '🎯 Chạy lại hướng dẫn từng bước (Tour tương tác)';
    btn.style.cssText = 'width:100%;padding:12px 14px;margin-bottom:14px;border-radius:12px;background:linear-gradient(135deg,var(--accent),var(--accent-2));color:#0f172a;font-weight:700;font-size:13.5px;cursor:pointer;border:none;box-shadow:0 6px 20px -6px rgba(251,191,36,0.5);';
    btn.onclick = () => {
      document.getElementById('guide-modal')?.classList.remove('active');
      setTimeout(startTour, 180);
    };
    guideBody.insertBefore(btn, guideBody.firstChild);
  }

  ensureDom();
  injectReplayButton();
  setTimeout(() => {
    injectReplayButton();
    let done = false;
    try { done = !!localStorage.getItem(STORAGE_KEY); } catch {}
    if (!done) startTour();
  }, 900);

  window.__startAstraTour = startTour;
}
