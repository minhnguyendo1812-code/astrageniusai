let mediaStream = null;
let currentFacingMode = 'user';
let countdownEnabled = false;
let capturedBlob = null;

const $ = id => document.getElementById(id);

export async function openCamera() {
  const modal = $('camera-modal');
  modal.classList.add('active');
  await startCamera();
}

export async function closeCamera() {
  const modal = $('camera-modal');
  modal.classList.remove('active');
  stopCamera();
  resetUI();
}

function resetUI() {
  $('camera-stage').classList.remove('review-mode');
  $('camera-action-bar').style.display = 'none';
  $('camera-controls').style.display = 'flex';
  $('camera-review-img').src = '';
  capturedBlob = null;
  $('camera-loading').classList.remove('hidden');
  $('countdown-overlay').style.display = 'none';
}

async function startCamera(facingMode = currentFacingMode) {
  stopCamera();
  const loading = $('camera-loading');
  loading.classList.remove('hidden');
  try {
    mediaStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: facingMode }, width: { ideal: 1280 }, height: { ideal: 960 } },
      audio: false
    });
    const video = $('camera-video');
    video.srcObject = mediaStream;
    const stage = $('camera-stage');
    stage.classList.toggle('mirrored', facingMode === 'user');
    loading.classList.add('hidden');
    currentFacingMode = facingMode;
  } catch (err) {
    loading.innerHTML = `<span style="color:#ef4444">⚠️ Không mở được camera: ${err.message}</span>`;
  }
}

function stopCamera() {
  if (mediaStream) {
    mediaStream.getTracks().forEach(t => t.stop());
    mediaStream = null;
  }
}

async function capture() {
  const video = $('camera-video');
  const canvas = $('camera-canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext('2d');
  if (currentFacingMode === 'user') {
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(video, 0, 0);
  canvas.toBlob(blob => {
    capturedBlob = blob;
    showReview(URL.createObjectURL(blob));
  }, 'image/jpeg', 0.9);
}

function showReview(url) {
  const stage = $('camera-stage');
  stage.classList.add('review-mode');
  $('camera-review-img').src = url;
  $('camera-controls').style.display = 'none';
  $('camera-action-bar').style.display = 'flex';
}

async function startCountdownAndCapture() {
  const overlay = $('countdown-overlay');
  const numEl = $('countdown-number');
  overlay.style.display = 'flex';
  for (let i = 3; i > 0; i--) {
    numEl.textContent = i;
    await new Promise(r => setTimeout(r, 1000));
  }
  overlay.style.display = 'none';
  $('flash-overlay').classList.add('flash');
  setTimeout(() => $('flash-overlay').classList.remove('flash'), 350);
  await capture();
}

export function initCamera() {
  $('camera-close-btn').onclick = closeCamera;
  $('shutter-btn').onclick = () => countdownEnabled ? startCountdownAndCapture() : capture();
  $('switch-camera-btn').onclick = () => startCamera(currentFacingMode === 'user' ? 'environment' : 'user');
  $('retake-btn').onclick = () => {
    $('camera-stage').classList.remove('review-mode');
    $('camera-controls').style.display = 'flex';
    $('camera-action-bar').style.display = 'none';
  };
  $('camera-retake-2').onclick = () => {
    $('camera-stage').classList.remove('review-mode');
    $('camera-controls').style.display = 'flex';
    $('camera-action-bar').style.display = 'none';
  };
  $('camera-use').onclick = async () => {
    if (!capturedBlob) return;
    const reader = new FileReader();
    reader.onload = () => {
      window.dispatchEvent(new CustomEvent('image-selected', {
        detail: { dataUrl: reader.result, source: 'camera' }
      }));
      closeCamera();
    };
    reader.readAsDataURL(capturedBlob);
  };
  $('toggle-countdown').onclick = (e) => {
    countdownEnabled = !countdownEnabled;
    e.target.classList.toggle('active', countdownEnabled);
    e.target.textContent = `⏱ Đếm ngược: ${countdownEnabled ? 'Bật' : 'Tắt'}`;
  };
}