// Lantern Tide — every sound is synthesised with WebAudio, no files: a cast whoosh,
// a splash, the bite blip, reel clicks whose rate follows tension, a catch chime,
// and a soft wave bed under it all. Created on the first user gesture, M mutes.

let ctx = null;
let master = null;
let muted = false;
let waveGain = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
  } catch { return; }
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  startWaves();
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export const isMuted = () => muted;

function noiseBuffer(seconds) {
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}

function startWaves() {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(4);
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  waveGain = ctx.createGain();
  waveGain.gain.value = 0.035;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.02;
  lfo.connect(lfoGain).connect(waveGain.gain);
  src.connect(filter).connect(waveGain).connect(master);
  src.start();
  lfo.start();
}

function tone(freq, dur, type = 'sine', gain = 0.16, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function splashNoise(dur, freq, gain) {
  if (!ctx) return;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(dur);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = 0.8;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  src.connect(filter).connect(g).connect(master);
  src.start();
}

export const sfx = {
  cast() { splashNoise(0.35, 1400, 0.05); tone(620, 0.28, 'sine', 0.04, 180); },
  splash(big = false) { splashNoise(big ? 0.6 : 0.35, big ? 700 : 1000, big ? 0.22 : 0.12); },
  plip() { tone(880, 0.12, 'sine', 0.08, 520); },
  bite() { tone(1180, 0.14, 'triangle', 0.2); tone(1560, 0.18, 'triangle', 0.18, null, 0.1); },
  hook() { tone(420, 0.16, 'square', 0.07, 760); splashNoise(0.25, 900, 0.1); },
  click() { tone(1900, 0.03, 'square', 0.025); },
  strain() { tone(140, 0.2, 'sawtooth', 0.05, 110); },
  snap() { tone(900, 0.25, 'sawtooth', 0.14, 120); },
  escape() { tone(520, 0.4, 'sine', 0.1, 220); splashNoise(0.4, 800, 0.1); },
  caught(rarity = 0) {
    const base = [523, 659, 784, 1047];
    base.forEach((f, i) => tone(f * (1 + rarity * 0.06), 0.32, 'triangle', 0.16, null, i * 0.09));
    splashNoise(0.5, 650, 0.14);
  },
  coin() { tone(1568, 0.12, 'square', 0.06); tone(2093, 0.22, 'square', 0.06, null, 0.08); },
  buy() { tone(784, 0.14, 'triangle', 0.14); tone(1175, 0.24, 'triangle', 0.14, null, 0.1); },
  denied() { tone(220, 0.22, 'square', 0.07, 180); },
  quest() { [659, 880, 1319].forEach((f, i) => tone(f, 0.3, 'triangle', 0.13, null, i * 0.1)); },
};
