// Golden Acre — tiny WebAudio synth: no audio files, every sound is made here.
let ctx = null;
let muted = false;

export function isMuted() { return muted; }
export function toggleMute() { muted = !muted; return muted; }

function audio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function blip(freq, dur, type, vol, when = 0) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

export const sfx = {
  click() { blip(660, 0.05, 'triangle', 0.06); },
  plant() { blip(520, 0.12, 'sine', 0.12); blip(780, 0.14, 'sine', 0.08, 0.07); },
  water() { blip(900, 0.08, 'triangle', 0.06); blip(700, 0.08, 'triangle', 0.06, 0.08); blip(500, 0.12, 'triangle', 0.06, 0.16); },
  harvest() { blip(660, 0.1, 'sine', 0.12); blip(880, 0.1, 'sine', 0.12, 0.08); blip(1320, 0.18, 'sine', 0.1, 0.16); },
  coin() { blip(1046, 0.09, 'square', 0.05); blip(1568, 0.16, 'square', 0.05, 0.08); },
  weed() { blip(220, 0.12, 'sawtooth', 0.06); blip(160, 0.14, 'sawtooth', 0.05, 0.06); },
  error() { blip(180, 0.16, 'sawtooth', 0.06); },
  day() { blip(392, 0.12, 'sine', 0.1); blip(523, 0.12, 'sine', 0.1, 0.1); blip(659, 0.2, 'sine', 0.1, 0.2); },
  win() { [523, 659, 784, 1046].forEach((f, i) => blip(f, 0.22, 'sine', 0.12, i * 0.13)); },
};
