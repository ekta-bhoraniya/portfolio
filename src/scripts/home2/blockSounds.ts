/*
 * Sounds for the footer block game, synthesised with Web Audio (no files).
 * Silent until the visitor turns it on by playing; the preference is saved.
 */
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noiseBuf: AudioBuffer | null = null;
const KEY = 'blocks-sound';
export let soundOn = localStorage.getItem(KEY) !== 'off';

export function setSound(on: boolean) {
  soundOn = on;
  localStorage.setItem(KEY, on ? 'on' : 'off');
}

/** Call from a click/keypress: browsers only allow audio after a gesture. */
export function unlockAudio() {
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume();
}

function tone(type: OscillatorType, from: number, to: number, dur: number, vol: number, at = 0) {
  if (!ctx || !soundOn) return;
  const t = ctx.currentTime + at;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master!);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise(dur: number, vol: number, from: number, to: number, at = 0) {
  if (!ctx || !soundOn) return;
  const t = ctx.currentTime + at;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf;
  f.type = 'lowpass';
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(master!);
  s.start(t);
  s.stop(t + dur + 0.02);
}

let lastMove = 0;
export const sfx = {
  start: () => { tone('square', 440, 440, 0.07, 0.08); tone('square', 660, 660, 0.1, 0.08, 0.08); },
  move: () => { // soft tick, at most one every 35ms while sweeping the mouse
    const now = performance.now();
    if (now - lastMove < 35) return;
    lastMove = now;
    tone('square', 520, 520, 0.025, 0.03);
  },
  rotate: () => tone('triangle', 700, 1100, 0.07, 0.12),
  drop: () => { noise(0.12, 0.15, 3000, 300); tone('sine', 180, 60, 0.15, 0.3, 0.05); },
  land: () => tone('sine', 160, 70, 0.1, 0.25),
  clear: (n: number) => [523, 659, 784, 1047].slice(0, Math.min(4, n + 1))
    .forEach((f, i) => tone('square', f, f, 0.12, 0.08, i * 0.07)),
  fuse: () => [0, 0.2, 0.4].forEach((at) => tone('square', 1200, 1200, 0.06, 0.06, at)),
  fall: (dur: number) => tone('sine', 1400, 300, dur, 0.08),
  boom: () => { noise(0.9, 0.5, 2500, 80); tone('sine', 90, 30, 0.7, 0.6); },
};
