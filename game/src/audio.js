// Synthesized soundscape: every sound is WebAudio oscillators and filtered
// noise — no audio files. Starts on the first user gesture, N toggles mute.

let ctx = null;
let master = null;
let muted = false;
let ambientTimer = 0;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  startWind();
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain); gain.connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, vol, filterFreq, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.value = filterFreq;
  const gain = ctx.createGain(); gain.gain.value = vol;
  src.connect(filter); filter.connect(gain); gain.connect(master);
  src.start(t0);
}

function startWind() {
  const len = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer; src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 420;
  const gain = ctx.createGain(); gain.gain.value = 0.055;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.028;
  lfo.connect(lfoGain); lfoGain.connect(gain.gain);
  src.connect(filter); filter.connect(gain); gain.connect(master);
  src.start(); lfo.start();
}

/** Occasional birdsong by day, crickets by night. Called each frame. */
export function ambientTick(dt, darkness, biome) {
  if (!ctx || muted) return;
  ambientTimer -= dt;
  if (ambientTimer > 0) return;
  ambientTimer = 2.5 + Math.random() * 5;
  if (darkness > 0.55) {
    for (let i = 0; i < 5; i++) tone(4200 + Math.random() * 600, 0.07, 'sine', 0.018, null, i * 0.11);
  } else if (biome === 'forest' || biome === 'grass') {
    const base = 2100 + Math.random() * 900;
    tone(base, 0.13, 'sine', 0.045, base * 1.35);
    tone(base * 1.12, 0.11, 'sine', 0.04, base * 0.9, 0.17);
  } else if (biome === 'coast' || biome === 'water') {
    tone(1250, 0.22, 'sine', 0.035, 880);
  }
}

export const sfx = {
  shard() { tone(1318, 0.16, 'sine', 0.16); tone(1975, 0.22, 'sine', 0.12, null, 0.06); },
  talk() { tone(660, 0.09, 'triangle', 0.12); tone(880, 0.1, 'triangle', 0.1, null, 0.08); },
  shrine() {
    for (const [f, d] of [[523, 0], [659, 0.14], [784, 0.28], [1046, 0.44], [1318, 0.64]])
      tone(f, 0.7, 'triangle', 0.18, null, d);
    noiseBurst(0.8, 0.05, 3200, 0.1);
  },
  quest() { for (const [f, d] of [[784, 0], [988, 0.13], [1175, 0.26]]) tone(f, 0.42, 'triangle', 0.16, null, d); },
  swing() { noiseBurst(0.14, 0.16, 1800); },
  wolfHit() { tone(220, 0.24, 'sawtooth', 0.12, 110); noiseBurst(0.2, 0.14, 700); },
  hurt() { tone(330, 0.28, 'square', 0.1, 165); },
  mount() { tone(392, 0.14, 'triangle', 0.14); tone(587, 0.2, 'triangle', 0.13, null, 0.11); },
  splash() { noiseBurst(0.4, 0.12, 900); },
  glide() { noiseBurst(0.7, 0.1, 1200); tone(880, 0.5, 'sine', 0.06, 1320); },
  step() { noiseBurst(0.05, 0.035, 500); },
  hoof() { noiseBurst(0.06, 0.07, 380); },
  denied() { tone(196, 0.2, 'square', 0.08); tone(185, 0.26, 'square', 0.08, null, 0.14); },
  finale() {
    for (const [f, d] of [[523, 0], [659, 0.16], [784, 0.32], [1046, 0.5], [784, 0.78], [1046, 0.96], [1318, 1.2], [1568, 1.5]])
      tone(f, 0.85, 'triangle', 0.18, null, d);
  },
};
