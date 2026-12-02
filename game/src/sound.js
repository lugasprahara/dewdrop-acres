// sound.js — small WebAudio feedback blips, made in code (no audio files).
// Planting thuds, watering splashes, harvesting pops and the market till
// rings, so every action answers at once. The context opens lazily on the
// first user gesture, as browsers require; until then play() stays silent.

let context = null;

function audioContext() {
  if (typeof window === 'undefined') return null;
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;
  if (!context) context = new AudioCtor();
  if (context.state === 'suspended') context.resume();
  return context;
}

function tone(freqFrom, freqTo, seconds, type, volume) {
  const ac = audioContext();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  const now = ac.currentTime;
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(freqTo, 1), now + seconds);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  osc.connect(gain).connect(ac.destination);
  osc.start(now);
  osc.stop(now + seconds);
}

export const sound = {
  plant() {
    tone(300, 140, 0.12, 'triangle', 0.18);
  },
  water() {
    tone(700, 240, 0.22, 'sine', 0.14);
  },
  harvest() {
    tone(500, 900, 0.12, 'square', 0.08);
  },
  coin() {
    tone(880, 1320, 0.14, 'sine', 0.12);
  },
  buy() {
    tone(620, 840, 0.1, 'sine', 0.1);
  },
  error() {
    tone(180, 120, 0.15, 'sawtooth', 0.06);
  },
  dayEnd() {
    tone(440, 660, 0.25, 'sine', 0.08);
  },
};
