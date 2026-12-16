import { state } from './state.js';

let recognition = null;

export function initVoice() {
  const micBtn = document.getElementById('mic-btn');
  const input = document.getElementById('chat-input');
  const stopSpeechBtn = document.getElementById('stop-speech-btn');

  if (!micBtn) return;

  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    micBtn.style.display = 'none';
  } else {
    recognition = new SR();
    recognition.lang = 'vi-VN';
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onresult = (e) => {
      const transcript = Array.from(e.results).map(r => r[0].transcript).join('');
      input.value = (input.value + ' ' + transcript).trim();
      input.focus();
    };
    recognition.onerror = () => stopRecording();
    recognition.onend = () => stopRecording();

    micBtn.onclick = () => {
      if (state.isRecording) {
        recognition.stop();
      } else {
        try {
          recognition.start();
          state.isRecording = true;
          micBtn.classList.add('recording');
        } catch (e) { console.warn(e); }
      }
    };
  }

  // Speech synthesis
  window.addEventListener('speak', (e) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(String(e.detail));
    u.lang = 'vi-VN';
    u.rate = 1.05;
    window.speechSynthesis.speak(u);
    stopSpeechBtn?.classList.remove('hidden');
    u.onend = () => stopSpeechBtn?.classList.add('hidden');
  });

  stopSpeechBtn && (stopSpeechBtn.onclick = () => {
    window.speechSynthesis.cancel();
    stopSpeechBtn.classList.add('hidden');
  });
}

function stopRecording() {
  state.isRecording = false;
  document.getElementById('mic-btn')?.classList.remove('recording');
}