// Emberfall Duel — synthesized sound, no audio files.
//
// Every sound is a few oscillators or a burst of filtered noise shaped by
// an envelope. The context starts on the first click or key press, as
// browsers require; M mutes.

let ctx = null;
let muted = false;

export function unlockAudio() {
  if (ctx) {
    if (ctx.state === "suspended") ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, { type = "sine", dur = 0.18, gain = 0.16, slide = 0, delay = 0 } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise({ dur = 0.2, gain = 0.12, freq = 900, q = 0.8, delay = 0 } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const length = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = freq;
  filter.Q.value = q;
  const amp = ctx.createGain();
  amp.gain.value = gain;
  source.connect(filter).connect(amp).connect(ctx.destination);
  source.start(t0);
}

export const sfx = {
  draw() { noise({ dur: 0.12, gain: 0.05, freq: 2400, q: 2 }); },
  playCard() { noise({ dur: 0.16, gain: 0.09, freq: 1400, q: 1.2 }); tone(520, { type: "triangle", dur: 0.1, gain: 0.05, slide: 240 }); },
  hit(big = false) {
    tone(big ? 90 : 130, { type: "sine", dur: 0.28, gain: 0.28, slide: -50 });
    noise({ dur: 0.14, gain: 0.14, freq: 500, q: 0.6 });
  },
  blocked() { tone(720, { type: "square", dur: 0.09, gain: 0.05 }); tone(1080, { type: "square", dur: 0.12, gain: 0.04, delay: 0.05 }); },
  guard() { tone(330, { type: "triangle", dur: 0.22, gain: 0.12 }); tone(495, { type: "triangle", dur: 0.26, gain: 0.1, delay: 0.07 }); },
  heal() { [523, 659, 784].forEach((f, i) => tone(f, { type: "sine", dur: 0.3, gain: 0.09, delay: i * 0.08 })); },
  burn() { noise({ dur: 0.35, gain: 0.08, freq: 700, q: 0.5 }); },
  chill() { tone(1560, { type: "sine", dur: 0.3, gain: 0.07, slide: -700 }); },
  resonance() { tone(880, { type: "triangle", dur: 0.16, gain: 0.1 }); tone(1320, { type: "triangle", dur: 0.22, gain: 0.09, delay: 0.06 }); },
  turn() { tone(392, { type: "triangle", dur: 0.14, gain: 0.08 }); tone(587, { type: "triangle", dur: 0.18, gain: 0.08, delay: 0.09 }); },
  denied() { tone(180, { type: "square", dur: 0.12, gain: 0.06, slide: -60 }); },
  win() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, { type: "triangle", dur: 0.5, gain: 0.13, delay: i * 0.13 })); },
  lose() { [440, 392, 330, 262].forEach((f, i) => tone(f, { type: "sine", dur: 0.55, gain: 0.13, delay: i * 0.18 })); },
};
