// Experiment 3's own sounds (SOUND), built live from the kit's tone and noise: a cage set down on the table (a soft
// thud of its plastic floor with a short rattle of its frame), a chick's peep (a quick bright "chiếp": a healthy
// chick), a weak peep (lower, slower, quieter), loud calling (a chick short of water or warmth chirps again and
// again), a food tray set down (a light knock and a rustle of grain), a metal water bowl (a small ring), the lamp (a
// knock and its switch), the lid put on (a flat clack) and lifted off (a light whoosh), and the paper confetti of the
// last tab. Each is quiet enough to sit under the shared sounds; the browser test renders every one offline.
import { gainOf, rand, type Sfx } from '$lib/core/sfx';

/** one "chiếp": a short whistle sliding from f0 up to f1 and down again a little */
const peepAt = (k: any, t: number, f0: number, f1: number, dur: number, gain: number, pan?: number) =>
  k.tone(t, { f: [[0, f0], [dur * 0.45, f1], [dur, f1 * 0.9]], dur, gain, a: 0.004, pan });

export const SOUNDS = {
  cage: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.tone(t, { f: [[0, 120], [0.1, 70]], dur: 0.18, gain: 0.26 * g, a: 0.002, pan });
    k.noise(t, { color: 'brown', filter: 'lowpass', f: 700, dur: 0.08, gain: 0.2 * g, a: 0.001, pan });
    const r = rand('cage');
    for (let s = 0.01; s < 0.14; s += 0.018 + 0.02 * r()) k.noise(t + s, { color: 'white', filter: 'bandpass', f: 2400 + 1600 * r(), q: 6, dur: 0.012, gain: (0.05 + 0.05 * r()) * g, a: 0.001, pan });
  },
  peep: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    peepAt(k, t, 3200, 4100, 0.075, 0.05 * g, pan);
    peepAt(k, t + 0.14, 3300, 4300, 0.07, 0.045 * g, pan);
  },
  peepWeak: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.tone(t, { f: [[0, 2700], [0.09, 2900], [0.2, 2200]], dur: 0.22, gain: 0.03 * g, a: 0.02, pan });
  },
  chirp: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    for (let i = 0; i < 3; i++) k.tone(t + i * 0.2, { f: [[0, 4700], [0.13, 3100]], dur: 0.14, gain: 0.06 * g, a: 0.004, pan });
  },
  tray: (k, t, o) => {
    const g = gainOf(o), pan = o.pan, r = rand('tray');
    k.noise(t, { color: 'white', filter: 'bandpass', f: 900, q: 3, dur: 0.05, gain: 0.25 * g, a: 0.001, pan });
    k.tone(t, { f: [[0, 260], [0.06, 170]], dur: 0.08, gain: 0.1 * g, a: 0.002, pan });
    for (let s = 0.02; s < 0.2; s += 0.01 + 0.02 * r()) k.noise(t + s, { color: 'white', filter: 'highpass', f: 3000 + 3000 * r(), dur: 0.006, gain: (0.03 + 0.05 * r()) * g, a: 0.001, pan });
  },
  bowl: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.noise(t, { color: 'white', filter: 'bandpass', f: 1500, q: 4, dur: 0.03, gain: 0.2 * g, a: 0.001, pan });
    k.tone(t, { f: 1480, dur: 0.5, gain: 0.03 * g, a: 0.002, pan });
    k.tone(t, { f: 2210, dur: 0.35, gain: 0.018 * g, a: 0.002, pan });
  },
  lamp: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.noise(t, { color: 'brown', filter: 'lowpass', f: 800, dur: 0.06, gain: 0.2 * g, a: 0.001, pan });
    k.tone(t, { f: [[0, 200], [0.06, 130]], dur: 0.09, gain: 0.1 * g, a: 0.002, pan });
    k.play('click', t + 0.22, { gain: 1.1 * g, pan });
  },
  lid: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.noise(t, { color: 'white', filter: 'bandpass', f: 650, q: 4, dur: 0.07, gain: 0.45 * g, a: 0.001, pan });
    k.tone(t, { f: [[0, 190], [0.07, 120]], dur: 0.11, gain: 0.16 * g, a: 0.002, pan });
  },
  lidOff: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.noise(t, { color: 'white', filter: 'bandpass', f: 900, q: 3, dur: 0.04, gain: 0.16 * g, a: 0.001, pan });
    k.play('whoosh', t + 0.03, { dur: 0.45, top: 1600, gain: 0.45 * g, pan });
  },
  confetti: (k, t, o) => {
    const g = gainOf(o);
    k.play('pop', t, { f: 900, gain: 0.6 * g });
    for (let i = 0; i < 4; i++) k.play('paper', t + 0.05 + i * 0.09, { dur: 0.1, gain: 0.5 * g, pan: (i % 2 ? 0.3 : -0.3) });
    k.play('sparkle', t + 0.1, { gain: 0.6 * g });
  },
} satisfies Record<string, Sfx>;
