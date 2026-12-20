import { esc, showImagePreview, showToast } from './utils.js';

let stream = null, facing = 'user', countdownOn = false, capDataUrl = null;
const $ = id => document.getElementById(id);

function stopStream() {
  if (stream) {
    try { stream.getTracks().forEach(t => t.stop()); } catch {}
    stream = null;
  }
  const v = $('camera-video');
  if (v) v.srcObject = null;
}

export async function openCamera() {
  $('camera-modal').classList.add('active');
  $('camera-stage').classList.remove('review-mode');
  $('camera-action-bar').style.display = 'none';
  $('camera-controls').style.display = 'flex';
  $('camera-review-img').src = '';
  capDataUrl = null;
  await startCam();
}

export function closeCamera() {
  $('camera-modal').classList.remove('active');
  stopStream();
  $('camera-stage').classList.remove('review-mode');
  $('camera-action-bar').style.display = 'none';
  $('camera-controls').style.display = 'flex';
  const rv = $('camera-review-img');
  if (rv) rv.src = '';
  capDataUrl = null;
}

async function startCam(mode = facing) {
  stopStream();
  $('camera-loading').classList.remove('hidden');
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: mode },
        width: { ideal: 1024 },
        height: { ideal: 1024 }
      },
      audio: false
    });
    const video = $('camera-video');
    video.srcObject = stream;
    $('camera-stage').classList.toggle('mirrored', mode === 'user');
    facing = mode;
    const done = () => $('camera-loading').classList.add('hidden');
    if (video.readyState >= 1) done();
    else video.onloadedmetadata = done;
  } catch (e) {
    $('camera-loading').innerHTML = `<span style="color:#ef4444">⚠️ Lỗi camera: ${esc(e.message)}</span>`;
  }
}

function capture() {
  const v = $('camera-video');
  const c = $('camera-canvas');
  const vw = v.videoWidth || 640;
  const vh = v.videoHeight || 480;
  if (!v.videoWidth) {
    showToast('Camera chưa sẵn sàng, thử lại sau 1 giây');
    return;
  }

  // Giới hạn ảnh chụp tối đa 1024px để không gây đơ máy
  const maxDim = 1024;
  const scale = Math.min(1, maxDim / Math.max(vw, vh));
  c.width = Math.max(1, Math.round(vw * scale));
  c.height = Math.max(1, Math.round(vh * scale));

  const ctx = c.getContext('2d');
  if (facing === 'user') {
    ctx.translate(c.width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(v, 0, 0, c.width, c.height);

  // Tắt camera ngay sau khi đã vẽ frame để giải phóng tài nguyên, tránh đơ
  stopStream();

  try {
    capDataUrl = c.toDataURL('image/jpeg', 0.82);
  } catch (err) {
    showToast('Không xử lý được ảnh chụp');
    return;
  }

  $('camera-stage').classList.add('review-mode');
  $('camera-review-img').src = capDataUrl;
  $('camera-controls').style.display = 'none';
  $('camera-action-bar').style.display = 'flex';
}

export function initCamera() {
  $('camera-close-btn').onclick = closeCamera;

  $('shutter-btn').onclick = () => {
    if (countdownOn) {
      let n = 3;
      $('countdown-overlay').style.display = 'flex';
      $('countdown-number').textContent = n;
      const t = setInterval(() => {
        n--;
        if (n <= 0) {
          clearInterval(t);
          $('countdown-overlay').style.display = 'none';
          capture();
        } else {
          $('countdown-number').textContent = n;
        }
      }, 1000);
    } else {
      capture();
    }
  };

  $('switch-camera-btn').onclick = () => startCam(facing === 'user' ? 'environment' : 'user');

  const retake = () => {
    capDataUrl = null;
    $('camera-stage').classList.remove('review-mode');
    $('camera-review-img').src = '';
    $('camera-controls').style.display = 'flex';
    $('camera-action-bar').style.display = 'none';
    // Mở lại camera nếu đã tắt sau khi chụp
    if (!stream) startCam();
  };
  $('retake-btn').onclick = retake;
  $('camera-retake-2').onclick = retake;

  $('camera-use').onclick = () => {
    if (!capDataUrl) {
      showToast('Chưa có ảnh chụp');
      return;
    }
    const data = capDataUrl;
    closeCamera();
    showImagePreview(data, 'Ảnh từ camera');
    showToast('📷 Đã đính kèm ảnh camera');
  };

  $('toggle-countdown').onclick = e => {
    countdownOn = !countdownOn;
    e.target.classList.toggle('active', countdownOn);
    e.target.textContent = `⏱ Đếm ngược: ${countdownOn ? 'Bật' : 'Tắt'}`;
  };
}
