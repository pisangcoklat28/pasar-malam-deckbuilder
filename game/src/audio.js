// Tiny WebAudio synth — no audio files. The context is created lazily on
// the first input (browser autoplay rules); M toggles mute anywhere.
let ctx = null;
let muted = false;

export function ensureAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function tone(freq, dur, type = 'triangle', slideTo = null, delay = 0, gain = 0.12) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export function sfx(name) {
  if (!ctx || muted) return;
  switch (name) {
    case 'play': tone(660, 0.12, 'triangle', 990); break;
    case 'hit': tone(190, 0.14, 'square', 110, 0, 0.08); break;
    case 'block': tone(320, 0.12, 'sine'); break;
    case 'coin': tone(1320, 0.09, 'sine'); tone(1760, 0.14, 'sine', null, 0.07); break;
    case 'hurt': tone(140, 0.22, 'sawtooth', 80, 0, 0.09); break;
    case 'click': tone(880, 0.06, 'sine'); break;
    case 'win': [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, 'triangle', null, i * 0.11)); break;
    case 'lose': [392, 330, 262].forEach((f, i) => tone(f, 0.26, 'triangle', null, i * 0.16)); break;
    default: break;
  }
}
