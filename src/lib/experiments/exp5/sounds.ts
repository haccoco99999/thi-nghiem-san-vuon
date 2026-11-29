// Experiment 5's own sounds (SOUND): the flower model and what happens to it, built live from the kit's tone and noise.
// The stand set down on the wood, the magnifier, the flower opening (a glassy shimmer), a soft blip for each part
// looked at, a light sparkle as pollen sticks, a dusting of grains on a petal, the grain swelling, the tube growing (a
// slow rising glide), the cells meeting (a warm chord), the time running fast (ticks over a slow swell), the fruit
// snapped off its stalk, the knife, and the seeds appearing. Each is quiet enough to sit under the shared sounds; the
// browser test renders every one.
import { gainOf, rand, type Sfx } from '$lib/core/sfx';

export const SOUNDS = {
  set: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.noise(t, { color: 'brown', filter: 'lowpass', f: 800, dur: 0.09, gain: 0.22 * g, a: 0.002, pan });
    k.tone(t, { f: [[0, 190], [0.07, 95]], dur: 0.1, gain: 0.12 * g, a: 0.002, pan });
  },
  lens: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.play('whoosh', t, { dur: 0.35, top: 2400, gain: 0.35 * g, pan });
    k.tone(t + 0.25, { f: 1568, dur: 0.3, gain: 0.02 * g, a: 0.005, pan });
  },
  open: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    [784, 1047, 1319, 1568].forEach((f, i) => k.tone(t + i * 0.08, { f, dur: 0.6, gain: 0.018 * g, a: 0.01, pan }));
  },
  dot: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.tone(t, { f: [[0, 880], [0.05, 1175]], dur: 0.12, gain: 0.04 * g, a: 0.004, pan });
  },
  ting: (k, t, o) => {
    const g = gainOf(o), pan = o.pan, r = rand('ting');
    for (let i = 0; i < 4; i++) k.tone(t + i * 0.05 + 0.02 * r(), { f: 1760 + 880 * r(), dur: 0.18, gain: 0.016 * g, a: 0.003, pan });
  },
  dust: (k, t, o) => {
    const g = gainOf(o), pan = o.pan, r = rand('dust');
    for (let i = 0; i < 6; i++) k.noise(t + i * 0.06 + 0.03 * r(), { color: 'white', filter: 'highpass', f: 4000 + 2000 * r(), dur: 0.02, gain: 0.03 * g, a: 0.002, pan });
  },
  germ: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.tone(t, { f: [[0, 330], [0.35, 660]], dur: 0.4, gain: 0.04 * g, a: 0.05, pan });
    k.tone(t + 0.3, { f: [[0, 660], [0.1, 990]], dur: 0.14, gain: 0.025 * g, a: 0.005, pan });
  },
  grow: (k, t, o) => {
    const g = gainOf(o), pan = o.pan, d = o.dur ?? 1.4;
    k.tone(t, { f: [[0, 262], [d, 392]], dur: d, gain: 0.03 * g, a: 0.2 * d, hold: 0.5 * d, pan });
    k.noise(t, { color: 'pink', filter: 'bandpass', f: [[0, 600], [d, 1200]], q: 2, dur: d, gain: 0.025 * g, a: 0.2 * d, hold: 0.5 * d, pan });
  },
  chime: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    [523, 659, 784, 1047].forEach((f, i) => k.tone(t + i * 0.06, { f, dur: 1.4, gain: 0.025 * g, a: 0.01, pan }));
    k.play('sparkle', t + 0.25, { n: 4, gain: 0.2 * g, pan });
  },
  lapse: (k, t, o) => {
    const g = gainOf(o), d = o.dur ?? 6;
    k.tone(t, { f: 196, dur: d, gain: 0.03 * g, a: d / 4, hold: d / 3 });
    k.tone(t, { f: 294, dur: d, gain: 0.018 * g, a: d / 4, hold: d / 3 });
    for (let s = 0; s < d - 0.2; s += 0.25) k.play('tick', t + s, { f: 2600, gain: 0.18 * g });
  },
  snip: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.noise(t, { color: 'white', filter: 'bandpass', f: 2600, q: 3, dur: 0.03, gain: 0.16 * g, a: 0.001, pan });
    k.tone(t, { f: [[0, 520], [0.05, 260]], dur: 0.06, gain: 0.05 * g, a: 0.002, pan });
  },
  slice: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.play('swish', t, { dur: 0.22, gain: 0.5 * g, pan });
    k.noise(t + 0.2, { color: 'pink', filter: 'bandpass', f: 900, q: 1.5, dur: 0.12, gain: 0.08 * g, a: 0.005, pan });
    k.tone(t + 0.3, { f: [[0, 200], [0.08, 110]], dur: 0.12, gain: 0.08 * g, a: 0.002, pan });
  },
  sparkle: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.play('sparkle', t, { n: 6, gain: 0.25 * g, pan });
  },
} satisfies Record<string, Sfx>;
