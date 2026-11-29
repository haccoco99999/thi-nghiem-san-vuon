// Experiment 1's own sounds (SOUND): the materials of its table, built live from the kit's tone and noise. A clay pot
// set down (a dull knock with a short ring of fired clay), water poured from a can (a bright stream with small
// bubbles), washed gravel tipped out of a small pot (many small stones), a bin set down over a pot (a hollow plastic
// knock), the front half of a pot falling away at the end (a soft swish and a crumble of soil). Each is quiet enough
// to sit under the shared sounds; the browser test renders every one offline.
import { gainOf, rand, type Sfx } from '$lib/core/sfx';

export const SOUNDS = {
  claypot: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.tone(t, { f: [[0, 150], [0.12, 62]], dur: 0.2, gain: 0.28 * g, a: 0.002, pan });
    k.noise(t, { color: 'brown', filter: 'lowpass', f: 650, dur: 0.07, gain: 0.22 * g, a: 0.001, pan });
    k.noise(t, { color: 'white', filter: 'bandpass', f: 1300, q: 2.5, dur: 0.04, gain: 0.14 * g, a: 0.001, pan });
    k.tone(t + 0.002, { f: 590, dur: 0.15, gain: 0.021 * g, a: 0.002, pan });
  },
  pour: (k, t, o) => {
    const g = gainOf(o), pan = o.pan, d = o.dur ?? 1.1, r = rand('pour');
    k.noise(t, { color: 'pink', filter: 'bandpass', f: [[0, 650], [0.3 * d, 1100], [d, 850]], q: 0.8, dur: d, gain: 0.2 * g, a: 0.12, hold: 0.55 * d, pan });
    k.noise(t, { color: 'white', filter: 'highpass', f: 4200, dur: d, gain: 0.025 * g, a: 0.12, hold: 0.55 * d, pan });
    for (let s = 0.08; s < d - 0.1; s += 0.035 + 0.07 * r()) {
      const f = 480 + 520 * r();
      k.tone(t + s, { f: [[0, f], [0.04, 1.7 * f]], dur: 0.05, gain: (0.015 + 0.03 * r()) * g, a: 0.003, pan: (pan ?? 0) + 0.1 * (r() - 0.5) });
    }
  },
  gravel: (k, t, o) => {
    const g = gainOf(o), pan = o.pan ?? 0, d = o.dur ?? 0.6, r = rand('gravel');
    k.noise(t, { color: 'brown', filter: 'lowpass', f: 520, dur: d + 0.15, gain: 0.22 * g, a: 0.05, hold: 0.5 * d, pan });
    for (let s = 0; s < d; s += 0.007 + 0.018 * r()) {
      const env = Math.sin((Math.PI * s) / d) ** 0.6;
      k.noise(t + s, { color: 'white', filter: 'bandpass', f: 1600 + 3400 * r(), q: 3, dur: 0.008 + 0.012 * r(), gain: (0.07 + 0.21 * r()) * env * g, a: 0.001, pan: pan + 0.3 * (r() - 0.5) });
    }
  },
  bin: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.noise(t, { color: 'white', filter: 'bandpass', f: 470, q: 6, dur: 0.1, gain: 0.55 * g, a: 0.001, pan });
    k.tone(t, { f: [[0, 220], [0.09, 120]], dur: 0.13, gain: 0.2 * g, a: 0.002, pan });
    k.noise(t, { color: 'white', filter: 'highpass', f: 2600, dur: 0.014, gain: 0.12 * g, a: 0.001, pan });
  },
  open: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.play('swish', t, { dur: 0.45, gain: 0.6 * g, pan });
    k.noise(t + 0.3, { color: 'brown', filter: 'lowpass', f: 900, dur: 0.22, gain: 0.16 * g, a: 0.01, pan });
    k.play('paper', t + 0.05, { dur: 0.2, gain: 0.8 * g, pan });
  },
} satisfies Record<string, Sfx>;
