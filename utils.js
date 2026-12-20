import { state } from './state.js';

// Chuẩn hóa NFC chống lỗi tách dấu tiếng Việt (đ ề u -> đều)
export function normalizeText(s) {
  return String(s ?? '').normalize('NFC');
}

export function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export function debounce(fn, ms = 200) {
  let t;
  return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
}

export function timeThrottle(fn, ms = 120) {
  let timer = null, latest = null;
  const wrapped = (...args) => {
    latest = args;
    if (timer) return;
    fn(...latest);
    timer = setTimeout(() => {
      timer = null;
      if (latest) { fn(...latest); latest = null; }
    }, ms);
  };
  wrapped.cancel = () => { if (timer) { clearTimeout(timer); timer = null; } latest = null; };
  return wrapped;
}

export function esc(s) {
  return normalizeText(s).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

export function formatTime(ts) {
  const d = new Date(ts || Date.now());
  const diff = Date.now() - d;
  if (diff < 60000) return 'vừa xong';
  if (diff < 3600000) return Math.floor(diff / 60000) + ' phút trước';
  if (diff < 86400000) return Math.floor(diff / 3600000) + ' giờ trước';
  return d.toLocaleDateString('vi-VN');
}

export function isNearBottom(el, threshold = 90) {
  if (!el) return true;
  return (el.scrollHeight - el.scrollTop - el.clientHeight) < threshold;
}

export function scrollBottom(el, smooth = false) {
  if (!el) return;
  if (smooth) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  else requestAnimationFrame(() => { el.scrollTop = el.scrollHeight; });
}

export function updateScrollBtn() {
  const btn = document.getElementById('scroll-bottom-btn');
  const sc = document.getElementById('chat-scroll');
  if (!btn || !sc) return;
  if (!sc.classList.contains('visible')) { btn.classList.remove('show'); return; }
  const near = isNearBottom(sc);
  state.isNearBottom = near;
  btn.classList.toggle('show', !near);
}

let toastTimer = null;
export function showToast(text) {
  let el = document.getElementById('astra-toast');
  if (!el) { el = document.createElement('div'); el.id = 'astra-toast'; document.body.appendChild(el); }
  el.textContent = normalizeText(text);
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 1900);
}

// ===== CÔNG THỨC HÓA HỌC (2H2 + O2 -> 2H₂ + O₂) =====
const SUB_DIGITS = { '0':'₀','1':'₁','2':'₂','3':'₃','4':'₄','5':'₅','6':'₆','7':'₇','8':'₈','9':'₉' };
function toSub(s) { return s.replace(/\d/g, d => SUB_DIGITS[d]); }

const ELEMENTS = new Set([
  'H','He','Li','Be','B','C','N','O','F','Ne','Na','Mg','Al','Si','P','S','Cl','Ar','K','Ca',
  'Sc','Ti','V','Cr','Mn','Fe','Co','Ni','Cu','Zn','Ga','Ge','As','Se','Br','Kr','Rb','Sr',
  'Y','Zr','Nb','Mo','Tc','Ru','Rh','Pd','Ag','Cd','In','Sn','Sb','Te','I','Xe','Cs','Ba',
  'La','Ce','Pr','Nd','Pm','Sm','Eu','Gd','Tb','Dy','Ho','Er','Tm','Yb','Lu','Hf','Ta','W',
  'Re','Os','Ir','Pt','Au','Hg','Tl','Pb','Bi','Po','At','Rn','Fr','Ra','Ac','Th','Pa','U'
]);

export function formatChemFormulas(text) {
  let s = normalizeText(text || '');
  const hasChem =
    /→|->|⇌|↑|↓/.test(s) ||
    /\b(H2O|CO2|CH4|O2|H2|N2|Cl2|CaCO3|CaO|Ca\(OH\)2|ZnCl2|HCl|NaOH|H2SO4|Fe2O3|P2O5|SO2|NO2|NH3|C2H5OH|H2O2|O3|CO|NO|KMnO4|KClO3)\b/.test(s);
  if (!hasChem) return s;
  s = s.replace(/->/g, '→');
  s = s.replace(/([A-Z][a-z]?|\))(\d+)/g, (m, sym, num) => {
    if (sym === ')' || ELEMENTS.has(sym)) return sym + toSub(num);
    return m;
  });
  return s;
}

// ===== NÉN / GIẢI NÉN QUIZ PACK =====
export async function gzipStringToBase64(str) {
  const bytes = new TextEncoder().encode(str);
  if (typeof CompressionStream !== 'undefined') {
    try {
      const cs = new CompressionStream('gzip');
      const writer = cs.writable.getWriter();
      writer.write(bytes); writer.close();
      const buf = await new Response(cs.readable).arrayBuffer();
      const arr = new Uint8Array(buf);
      let bin = '';
      for (let i = 0; i < arr.length; i++) bin += String.fromCharCode(arr[i]);
      return { mode: 'gz', data: btoa(bin) };
    } catch {}
  }
  const utf8 = unescape(encodeURIComponent(str));
  return { mode: 'raw', data: btoa(utf8) };
}

export async function gunzipBase64ToStr(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  if (typeof DecompressionStream !== 'undefined') {
    const ds = new DecompressionStream('gzip');
    const writer = ds.writable.getWriter();
    writer.write(bytes); writer.close();
    const buf = await new Response(ds.readable).arrayBuffer();
    return new TextDecoder().decode(buf);
  }
  return decodeURIComponent(escape(atob(b64)));
}

// ===== ẢNH =====
export function showImagePreview(dataUrl, label) {
  state.selectedImageBase64 = dataUrl;
  state.selectedImageLabel = label || 'Ảnh đã chọn';
  const bar = document.getElementById('image-preview-bar');
  const img = document.getElementById('image-preview');
  const lab = document.getElementById('image-source-label');
  if (img) img.src = dataUrl;
  if (lab) lab.textContent = state.selectedImageLabel;
  if (bar) { bar.classList.add('visible'); bar.style.display = 'flex'; }
}

export function clearImagePreview() {
  state.selectedImageBase64 = null;
  state.selectedImageLabel = '';
  const bar = document.getElementById('image-preview-bar');
  const img = document.getElementById('image-preview');
  const inp = document.getElementById('image-input');
  if (bar) { bar.classList.remove('visible'); bar.style.display = 'none'; }
  if (img) img.src = '';
  if (inp) inp.value = '';
}

function fileToDataUrl(file) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = () => rej(new Error('Không đọc được file ảnh'));
    r.readAsDataURL(file);
  });
}

function loadImageElement(src) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => rej(new Error('Không giải mã được ảnh'));
    img.src = src;
  });
}

export async function processImageFile(file, sourceLabel) {
  if (!file) return;
  const isImageMime = file.type && file.type.startsWith('image/');
  const isImageExt = /\.(png|jpe?g|gif|webp|bmp|svg|avif|heic|heif)$/i.test(file.name || '');
  if (!isImageMime && !isImageExt) return alert('File này không phải là ảnh.');
  if (file.size > 25 * 1024 * 1024) return alert('Ảnh quá lớn (>25MB).');
  try {
    const rawUrl = await fileToDataUrl(file);
    let finalUrl = rawUrl;
    try {
      const img = await loadImageElement(rawUrl);
      const maxDim = 1280;
      const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round((img.width || 1) * scale));
      c.height = Math.max(1, Math.round((img.height || 1) * scale));
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      const compressed = c.toDataURL('image/jpeg', 0.86);
      if (compressed && compressed.startsWith('data:image/')) finalUrl = compressed;
    } catch {}
    showImagePreview(finalUrl, sourceLabel);
  } catch (err) {
    alert('Không tải được ảnh: ' + (err.message || err));
  }
}
export function compressImage(fileOrDataUrl, maxDim = 1280, quality = 0.86) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        canvas.width = Math.max(1, Math.round((img.width || 1) * scale));
        canvas.height = Math.max(1, Math.round((img.height || 1) * scale));
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => reject(new Error('Không giải mã được ảnh'));
    if (typeof fileOrDataUrl === 'string') {
      img.src = fileOrDataUrl;
    } else {
      const reader = new FileReader();
      reader.onload = () => { img.src = reader.result; };
      reader.onerror = () => reject(new Error('Không đọc được file ảnh'));
      reader.readAsDataURL(fileOrDataUrl);
    }
  });
}
