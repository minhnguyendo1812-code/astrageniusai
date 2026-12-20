import { esc, showImagePreview, showToast } from './utils.js';

let stream = null, facing = 'user', countdownOn = false, capDataUrl = null;

const $id = id => document.getElementById(id);
const controlsEl = () => document.querySelector('.camera-controls');
const actionBarEl = () => $id('camera-action-bar');

function stopStream() {
  if (stream) {
    try { stream.getTracks().forEach(t => t.stop()); } catch {}
    stream = null;
  }
  const v = $id('camera-video');
  if (v) v.srcObject = null;
}

function setControlsVisible(show) {
  const c = controlsEl();
  if (c) c.style.display = show ? 'flex' : 'none';
}

function setActionBarVisible(show) {
  const a = actionBarEl();
  if (a) a.style.display = show ? 'flex' : 'none';
}

export async function openCamera() {
  const modal = $id('camera-modal');
  if (modal) modal.classList.add('active');

  $id('camera-stage')?.classList.remove('review-mode');
  setActionBarVisible(false);
  setControlsVisible(true);

  const rv = $id('camera-review-img');
  if (rv) rv.src = '';

  capDataUrl = null;
  await startCam();
}

export function closeCamera() {
  $id('camera-modal')?.classList.remove('active');
  stopStream();

  $id('camera-stage')?.classList.remove('review-mode');
  setActionBarVisible(false);
  setControlsVisible(true);

  const rv = $id('camera-review-img');
  if (rv) rv.src = '';

  capDataUrl = null;
}

async function startCam(mode = facing) {
  stopStream();
  const loading = $id('camera-loading');
  loading?.classList.remove('hidden');

  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: mode },
        width: { ideal: 1024 },
        height: { ideal: 1024 }
      },
      audio: false
    });

    const video = $id('camera-video');
    if (video) video.srcObject = stream;

    $id('camera-stage')?.classList.toggle('mirrored', mode === 'user');
    facing = mode;

    const done = () => loading?.classList.add('hidden');
    if (video && video.readyState >= 1) done();
    else if (video) video.onloadedmetadata = done;
    else done();
  } catch (e) {
    if (loading) {
      loading.innerHTML = `<span style="color:#ef4444">⚠️ Lỗi camera: ${esc(e.message)}</span>`;
    }
  }
}

function capture() {
  const v = $id('camera-video');
  const c = $id('camera-canvas');
  if (!v || !c) return;

  if (!v.videoWidth) {
    showToast('Camera chưa sẵn sàng, thử lại sau 1 giây');
    return;
  }

  const vw = v.videoWidth || 640;
  const vh = v.videoHeight || 480;

  // Giới hạn kích thước tối đa 1024px để không đơ máy
  const maxDim = 1024;
  const scale = Math.min(1, maxDim / Math.max(vw, vh));
  c.width = Math.max(1, Math.round(vw * scale));
  c.height = Math.max(1, Math.round(vh * scale));

  const ctx = c.getContext('2d');
  if (!ctx) return;

  if (facing === 'user') {
    ctx.translate(c.width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(v, 0, 0, c.width, c.height);

  // Lấy dataURL trước khi tắt stream để chắc chắn có ảnh
  try {
    capDataUrl = c.toDataURL('image/jpeg', 0.82);
  } catch (err) {
    showToast('Không xử lý được ảnh chụp');
    return;
  }

  // Tắt camera để giải phóng tài nguyên
  stopStream();

  // Chuyển sang chế độ xem lại + hiện thanh "Chụp lại / Dùng ảnh này"
  $id('camera-stage')?.classList.add('review-mode');
  const rv = $id('camera-review-img');
  if (rv) rv.src = capDataUrl;

  setControlsVisible(false);
  setActionBarVisible(true);
}

export function initCamera() {
  $id('camera-close-btn') && ($id('camera-close-btn').onclick = closeCamera);

  const shutter = $id('shutter-btn');
  if (shutter) {
    shutter.onclick = () => {
      if (countdownOn) {
        let n = 3;
        const overlay = $id('countdown-overlay');
        const num = $id('countdown-number');
        if (overlay) overlay.style.display = 'flex';
        if (num) num.textContent = n;

        const t = setInterval(() => {
          n--;
          if (n <= 0) {
            clearInterval(t);
            if (overlay) overlay.style.display = 'none';
            capture();
          } else if (num) {
            num.textContent = n;
          }
        }, 1000);
      } else {
        capture();
      }
    };
  }

  $id('switch-camera-btn') && ($id('switch-camera-btn').onclick = () =>
    startCam(facing === 'user' ? 'environment' : 'user')
  );

  const retake = () => {
    capDataUrl = null;
    $id('camera-stage')?.classList.remove('review-mode');
    const rv = $id('camera-review-img');
    if (rv) rv.src = '';

    setControlsVisible(true);
    setActionBarVisible(false);

    // Mở lại camera sau khi bấm Chụp lại
    if (!stream) startCam();
  };

  $id('retake-btn') && ($id('retake-btn').onclick = retake);
  $id('camera-retake-2') && ($id('camera-retake-2').onclick = retake);

  const useBtn = $id('camera-use');
  if (useBtn) {
    useBtn.onclick = () => {
      if (!capDataUrl) {
        showToast('Chưa có ảnh chụp');
        return;
      }
      const data = capDataUrl;
      closeCamera();
      showImagePreview(data, 'Ảnh từ camera');
      showToast('📷 Đã đính kèm ảnh camera');
    };
  }

  const toggleCd = $id('toggle-countdown');
  if (toggleCd) {
    toggleCd.onclick = e => {
      countdownOn = !countdownOn;
      e.target.classList.toggle('active', countdownOn);
      e.target.textContent = `⏱ Đếm ngược: ${countdownOn ? 'Bật' : 'Tắt'}`;
    };
  }
}
