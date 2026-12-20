import { esc, showImagePreview } from './utils.js';

let stream = null, facing = 'user', countdownOn = false, capBlob = null;
const $ = id => document.getElementById(id);

export async function openCamera() { $('camera-modal').classList.add('active'); await startCam(); }

export function closeCamera() {
  $('camera-modal').classList.remove('active');
  if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; }
  $('camera-stage').classList.remove('review-mode');
  $('camera-action-bar').style.display = 'none';
  $('camera-controls').style.display = 'flex';
}

async function startCam(mode = facing) {
  if (stream) stream.getTracks().forEach(t => t.stop());
  $('camera-loading').classList.remove('hidden');
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: mode } }, audio: false });
    $('camera-video').srcObject = stream;
    $('camera-stage').classList.toggle('mirrored', mode === 'user');
    $('camera-loading').classList.add('hidden');
    facing = mode;
  } catch (e) {
    $('camera-loading').innerHTML = `<span style="color:#ef4444">⚠️ Lỗi camera: ${esc(e.message)}</span>`;
  }
}

function capture() {
  const v = $('camera-video'), c = $('camera-canvas');
  c.width = v.videoWidth; c.height = v.videoHeight;
  const ctx = c.getContext('2d');
  if (facing === 'user') { ctx.translate(c.width, 0); ctx.scale(-1, 1); }
  ctx.drawImage(v, 0, 0);
  c.toBlob(b => {
    capBlob = b;
    $('camera-stage').classList.add('review-mode');
    $('camera-review-img').src = URL.createObjectURL(b);
    $('camera-controls').style.display = 'none';
    $('camera-action-bar').style.display = 'flex';
  }, 'image/jpeg', 0.9);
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
        if (n <= 0) { clearInterval(t); $('countdown-overlay').style.display = 'none'; capture(); }
        else $('countdown-number').textContent = n;
      }, 1000);
    } else capture();
  };
  $('switch-camera-btn').onclick = () => startCam(facing === 'user' ? 'environment' : 'user');
  $('retake-btn').onclick = $('camera-retake-2').onclick = () => {
    $('camera-stage').classList.remove('review-mode');
    $('camera-controls').style.display = 'flex';
    $('camera-action-bar').style.display = 'none';
  };
  $('camera-use').onclick = () => {
    if (!capBlob) return;
    const r = new FileReader();
    r.onload = () => {
      showImagePreview(r.result, 'Ảnh từ camera');
      closeCamera();
    };
    r.readAsDataURL(capBlob);
  };
  $('toggle-countdown').onclick = e => {
    countdownOn = !countdownOn;
    e.target.classList.toggle('active', countdownOn);
    e.target.textContent = `⏱ Đếm ngược: ${countdownOn ? 'Bật' : 'Tắt'}`;
  };
}
