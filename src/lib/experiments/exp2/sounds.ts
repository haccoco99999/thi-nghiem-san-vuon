// Experiment 2's own sounds (SOUND), built live from the kit's tone and noise: the clay pot set down on the table,
// water poured from the can, mineral granules poured from the bag, a molecule taken in or given out by the leaf (a
// soft glassy note, rising into the leaf, falling out of it), the beads rising from the roots (a soft upward shimmer),
// the magnifier's lens, the plastic box set down, the light going down for the dark and up for the sun. Each sits
// under the shared sounds; the browser test renders every one offline.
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
    const g = gainOf(o), pan = o.pan, d = o.dur ?? 1.1, r = rand('pour2');
    k.noise(t, { color: 'pink', filter: 'bandpass', f: [[0, 650], [0.3 * d, 1100], [d, 850]], q: 0.8, dur: d, gain: 0.2 * g, a: 0.12, hold: 0.55 * d, pan });
    k.noise(t, { color: 'white', filter: 'highpass', f: 4200, dur: d, gain: 0.025 * g, a: 0.12, hold: 0.55 * d, pan });
    for (let s = 0.08; s < d - 0.1; s += 0.035 + 0.07 * r()) {
      const f = 480 + 520 * r();
      k.tone(t + s, { f: [[0, f], [0.04, 1.7 * f]], dur: 0.05, gain: (0.015 + 0.03 * r()) * g, a: 0.003, pan: (pan ?? 0) + 0.1 * (r() - 0.5) });
    }
  },
  granules: (k, t, o) => {
    const g = gainOf(o), pan = o.pan ?? 0, d = o.dur ?? 0.7, r = rand('granules');
    k.noise(t, { color: 'pink', filter: 'bandpass', f: 2400, q: 0.9, dur: d, gain: 0.05 * g, a: 0.08, hold: 0.6 * d, pan });
    for (let s = 0; s < d; s += 0.006 + 0.014 * r()) {
      const env = Math.sin((Math.PI * s) / d) ** 0.5;
      k.noise(t + s, { color: 'white', filter: 'bandpass', f: 3000 + 4000 * r(), q: 4, dur: 0.006 + 0.008 * r(), gain: (0.05 + 0.12 * r()) * env * g, a: 0.001, pan: pan + 0.3 * (r() - 0.5) });
    }
  },
  /** a molecule goes into the leaf (up: rising) or out of it (falling) */
  gasIn: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.tone(t, { f: [[0, 660], [0.18, 990]], type: 'sine', dur: 0.32, gain: 0.09 * g, a: 0.01, verb: 0.3, pan });
    k.tone(t + 0.12, { f: 1320, type: 'sine', dur: 0.4, gain: 0.04 * g, a: 0.005, verb: 0.4, pan });
  },
  gasOut: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.tone(t, { f: [[0, 990], [0.2, 620]], type: 'sine', dur: 0.34, gain: 0.08 * g, a: 0.01, verb: 0.3, pan });
    k.noise(t, { color: 'pink', filter: 'bandpass', f: [[0, 2400], [0.3, 900]], q: 1.2, dur: 0.3, gain: 0.05 * g, a: 0.05, pan });
  },
  /** water and minerals rising from the roots to the leaves */
  rise: (k, t, o) => {
    const g = gainOf(o), pan = o.pan, d = o.dur ?? 2.4, r = rand('rise');
    k.noise(t, { color: 'pink', filter: 'bandpass', f: [[0, 300], [d, 1600]], q: 1.4, dur: d, gain: 0.06 * g, a: 0.4 * d, hold: 0.4 * d, pan });
    const notes = [523, 587, 659, 784, 880, 1047];
    for (let i = 0; i < 6; i++) k.tone(t + (i * d) / 7, { f: notes[i], type: 'sine', dur: 0.3, gain: (0.025 + 0.01 * r()) * g, a: 0.01, verb: 0.35, pan });
  },
  /** the magnifier's lens comes up to a part (a small glassy ping) */
  lens: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.tone(t, { f: 2093, type: 'sine', dur: 0.5, gain: 0.05 * g, a: 0.003, verb: 0.35, pan });
    k.tone(t, { f: 3136, type: 'sine', dur: 0.25, gain: 0.02 * g, a: 0.003, pan });
    k.noise(t, { color: 'white', filter: 'highpass', f: 5000, dur: 0.03, gain: 0.05 * g, a: 0.001, pan });
  },
  /** the clear plastic box set down over the plant (or lifted: softer) */
  box: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.noise(t, { color: 'white', filter: 'bandpass', f: 900, q: 5, dur: 0.08, gain: 0.35 * g, a: 0.001, pan });
    k.tone(t, { f: [[0, 340], [0.08, 200]], dur: 0.12, gain: 0.12 * g, a: 0.002, pan });
    k.noise(t, { color: 'white', filter: 'highpass', f: 3500, dur: 0.012, gain: 0.08 * g, a: 0.001, pan });
  },
  /** the light goes down (respiration in the dark) */
  dim: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.tone(t, { f: [[0, 392], [0.8, 262]], type: 'sine', dur: 1.0, gain: 0.07 * g, a: 0.2, verb: 0.4, pan });
    k.tone(t, { f: [[0, 587], [0.8, 392]], type: 'sine', dur: 1.0, gain: 0.04 * g, a: 0.25, verb: 0.4, pan });
  },
  /** the sun comes out (photosynthesis in the light) */
  bright: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.tone(t, { f: [[0, 392], [0.6, 523]], type: 'sine', dur: 0.9, gain: 0.06 * g, a: 0.15, verb: 0.4, pan });
    k.play('sparkle', t + 0.35, { n: 5, gain: 0.5 * g, pan });
  },
} satisfies Record<string, Sfx>;
