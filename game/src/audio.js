// Golden Boot Shootout — sound made in code: kick thump, whistle, crowd
// hush and roar. No audio files, nothing loads over the network.
// One job: small WebAudio effects, started only after a player gesture.

let ac = null;
export function ensureAudio() {
  if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { ac = null; } }
  if (ac && ac.state === 'suspended') ac.resume();
  return ac;
}

function blip(freq, dur, type, gain, slide = 0) {
  if (!ac) return;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.value = freq;
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), ac.currentTime + dur);
  g.gain.setValueAtTime(gain, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
  o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + dur);
}

function noise(dur, gain, low = 400, high = 2400) {
  if (!ac) return;
  const n = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, n, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = ac.createBufferSource(); src.buffer = buf;
  const f = ac.createBiquadFilter(); f.type = 'bandpass';
  f.frequency.value = (low + high) / 2; f.Q.value = 0.6;
  const g = ac.createGain(); g.gain.value = gain;
  src.connect(f).connect(g).connect(ac.destination); src.start();
}

export const sfx = {
  kick() { blip(120, 0.12, 'sine', 0.5, -70); noise(0.08, 0.25); },
  pass() { blip(180, 0.07, 'sine', 0.3, -60); },
  whistle(times = 1) { for (let i = 0; i < times; i++) setTimeout(() => blip(2350, 0.16, 'square', 0.12), i * 220); },
  roar() { noise(1.4, 0.55, 300, 3000); blip(392, 0.5, 'triangle', 0.10); blip(523, 0.6, 'triangle', 0.08); },
  groan() { noise(0.9, 0.3, 200, 900); blip(196, 0.7, 'triangle', 0.10, -60); },
  post() { blip(880, 0.35, 'sine', 0.35, -300); },
};
