// Every sound is synthesized with WebAudio — no files, no network.
// Gentle water, a plip for the bobber, a splash for the bite, a rising
// creak as the line strains, and a small chime when a fish lands in the basket.

let ctx = null;
let master = null;
let ambientOn = false;

function ensure() {
  if (ctx) return true;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  return true;
}

function tone(freq, dur, { type = 'sine', gain = 0.15, slideTo = null, delay = 0 } = {}) {
  if (!ensure()) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur, { gain = 0.12, freq = 900, q = 0.8, delay = 0, slideTo = null } = {}) {
  if (!ensure()) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(freq, t0);
  if (slideTo) filter.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  filter.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

// Called on the first user gesture; starts a soft looping wash of water.
export function startAmbient() {
  if (!ensure() || ambientOn) return;
  ambientOn = true;
  if (ctx.state === 'suspended') ctx.resume();
  const len = ctx.sampleRate * 3;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02; // brown-ish, soft
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 480;
  const g = ctx.createGain();
  g.gain.value = 0.05;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.025;
  lfo.connect(lfoGain).connect(g.gain);
  src.connect(filter).connect(g).connect(master);
  src.start();
  lfo.start();
}

export const sfx = {
  cast() { noise(0.35, { gain: 0.06, freq: 1600, slideTo: 500 }); },
  plip() { tone(520, 0.16, { gain: 0.12, slideTo: 180 }); noise(0.12, { gain: 0.05, freq: 1200 }); },
  bite() { noise(0.3, { gain: 0.2, freq: 900, slideTo: 300 }); tone(880, 0.12, { gain: 0.08 }); },
  hook() { tone(300, 0.18, { type: 'triangle', gain: 0.16, slideTo: 620 }); },
  splash(big = false) { noise(big ? 0.55 : 0.3, { gain: big ? 0.24 : 0.13, freq: 800, slideTo: 240 }); },
  creak(tension) { tone(90 + tension * 160, 0.14, { type: 'sawtooth', gain: 0.015 + tension * 0.03 }); },
  snap() { noise(0.15, { gain: 0.25, freq: 2600, q: 2 }); tone(1200, 0.25, { gain: 0.1, slideTo: 200 }); },
  escape() { noise(0.4, { gain: 0.14, freq: 700, slideTo: 200 }); tone(400, 0.4, { gain: 0.07, slideTo: 160 }); },
  caught() {
    tone(659, 0.22, { type: 'triangle', gain: 0.14 });
    tone(880, 0.3, { type: 'triangle', gain: 0.14, delay: 0.1 });
    tone(1318, 0.42, { type: 'triangle', gain: 0.12, delay: 0.2 });
  },
  coin() { tone(1568, 0.12, { gain: 0.1 }); tone(2093, 0.24, { gain: 0.1, delay: 0.07 }); },
  click() { tone(700, 0.06, { type: 'triangle', gain: 0.06 }); },
  dayEnd() {
    [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.5, { type: 'triangle', gain: 0.1, delay: i * 0.14 }));
  },
};
