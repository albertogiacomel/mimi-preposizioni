/**
 * Audio synthesis & Web Speech API integration.
 * Complies with user-gesture unlock and offline sound generation.
 */

let audioCtx: AudioContext | null = null;
let soundEnabled = true;
let voiceEnabled = true;

export function configureAudioChannels({ sound, voice }: { sound: boolean; voice: boolean }): void {
  soundEnabled = sound;
  voiceEnabled = voice;
}

function getAudioContext(): AudioContext {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  return audioCtx;
}

export function unlockAudio(): void {
  try {
    getAudioContext();
  } catch {
    // AudioContext may be restricted by device policy
  }
}

export function stopAllAudio(): void {
  if ('speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {}
  }
}

export function playTone(freq: number, type: OscillatorType = 'sine', duration = 0.2, gainLevel = 0.25): void {
  if (!soundEnabled) return;
  try {
    const ctx = getAudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(gainLevel, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration);
  } catch {
    // Graceful silence if audio unsupported
  }
}

export function playSuccessSound(): void {
  if (!soundEnabled) return;
  playTone(523.25, 'triangle', 0.12, 0.2); // C5
  setTimeout(() => playTone(659.25, 'triangle', 0.12, 0.2), 100); // E5
  setTimeout(() => playTone(783.99, 'triangle', 0.22, 0.22), 200); // G5
  setTimeout(() => playTone(1046.50, 'triangle', 0.4, 0.25), 320); // C6
}

export function playWrongSound(): void {
  if (!soundEnabled) return;
  playTone(260, 'sawtooth', 0.2, 0.15);
  setTimeout(() => playTone(196, 'sawtooth', 0.3, 0.15), 150);
}

export function playPopSound(): void {
  if (!soundEnabled) return;
  playTone(880, 'sine', 0.08, 0.18);
}

export function playMeowSound(): void {
  if (!soundEnabled) return;
  try {
    const ctx = getAudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(450, now);
    osc.frequency.linearRampToValueAtTime(820, now + 0.14);
    osc.frequency.exponentialRampToValueAtTime(480, now + 0.34);

    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.25, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.38);
  } catch {
    // Ignore
  }
}

/**
 * Normalizes text for speech synthesis:
 * Converts words with 2 or more uppercase letters (e.g. "ON", "IN", "UNDER") to lowercase,
 * so speech synthesis engines pronounce them phonetically instead of spelling them
 * out letter-by-letter as abbreviations/acronyms (e.g. "O-N" or "I-N").
 */
export function normalizeForSpeech(text: string): string {
  if (!text) return '';
  return text.replace(/\b[A-Z]{2,}\b/g, (match) => match.toLowerCase());
}

export function speakText(text: string, lang = 'en-US'): void {
  if (!voiceEnabled || !('speechSynthesis' in window)) return;

  try {
    window.speechSynthesis.cancel();
    const cleanText = normalizeForSpeech(text);
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = lang;
    utterance.rate = 0.88; // Slow, friendly pace for young children
    utterance.pitch = 1.15;

    const voices = window.speechSynthesis.getVoices();
    const cleanLang = lang.toLowerCase();
    const baseLang = cleanLang.slice(0, 2);
    const matchingVoice =
      voices.find((v) => v.lang.toLowerCase() === cleanLang) ||
      voices.find((v) => v.lang.toLowerCase().replace('_', '-').startsWith(baseLang));
    if (matchingVoice) {
      utterance.voice = matchingVoice;
    }

    window.speechSynthesis.speak(utterance);
  } catch {
    // Speech unavailable
  }
}
