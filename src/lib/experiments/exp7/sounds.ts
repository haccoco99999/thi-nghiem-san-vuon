// Experiment 7's own sounds (SOUND): the garden corner and its small animals, built live from the kit's tone and
// noise. Wings fluttering, a soft landing, eggs laid one by one, a shell cracking, small chewing, a moult (a dry
// rustle), the sparkle of the last moult, the 3D cut (a glassy shimmer), the emergence (a soft crackle and a rising
// swell), nectar, the magnifier, a part lit inside the pupa, the fertilization card (a soft rising tone as the cells join) and a stage card set on its pad. Each
// is quiet enough to sit under the shared sounds; the browser test renders every one.
import { gainOf, rand, type Sfx } from '$lib/core/sfx';

export const SOUNDS = {
  flutter: (k, t, o) => {
    const g = gainOf(o), pan = o.pan, d = o.dur ?? 0.8;
    for (let x = 0; x < d; x += 0.07) k.noise(t + x, { color: 'pink', filter: 'bandpass', f: 1500, q: 1.2, dur: 0.045, gain: 0.05 * g * (1 - 0.4 * (x / d)), a: 0.008, pan });
  },
  land: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.noise(t, { color: 'white', filter: 'bandpass', f: 2600, q: 3, dur: 0.03, gain: 0.08 * g, a: 0.001, pan });
    k.tone(t, { f: [[0, 520], [0.04, 380]], dur: 0.06, gain: 0.04 * g, a: 0.002, pan });
  },
  lay: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.tone(t, { f: [[0, 1400], [0.05, 1900]], dur: 0.07, gain: 0.035 * g, a: 0.004, pan });
    k.noise(t, { color: 'white', filter: 'highpass', f: 4000, dur: 0.015, gain: 0.03 * g, a: 0.001, pan });
  },
  crack: (k, t, o) => {
    const g = gainOf(o), pan = o.pan, r = rand('crack');
    for (let i = 0; i < 4; i++) k.noise(t + i * 0.05 + 0.02 * r(), { color: 'white', filter: 'bandpass', f: 3000 + 2500 * r(), q: 4, dur: 0.014, gain: (0.1 + 0.05 * r()) * g, a: 0.001, pan });
  },
  munch: (k, t, o) => {
    const g = gainOf(o), pan = o.pan, r = rand('munch' + Math.round(t * 10));
    for (let i = 0; i < 2; i++) k.noise(t + i * 0.06 + 0.01 * r(), { color: 'white', filter: 'bandpass', f: 3800 + 1200 * r(), q: 3, dur: 0.018, gain: (0.05 + 0.03 * r()) * g, a: 0.001, pan });
  },
  moult: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.noise(t, { color: 'pink', filter: 'bandpass', f: 2200, q: 0.8, dur: 0.5, gain: 0.07 * g, a: 0.08, pan });
    k.tone(t + 0.1, { f: [[0, 660], [0.3, 880]], dur: 0.35, gain: 0.03 * g, a: 0.03, pan });
  },
  shimmer: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    for (let i = 0; i < 5; i++) k.tone(t + i * 0.07, { f: 1320 + i * 220, dur: 0.5, gain: 0.025 * g, a: 0.02, pan });
  },
  emerge: (k, t, o) => {
    const g = gainOf(o), pan = o.pan, d = o.dur ?? 3, r = rand('emerge');
    k.noise(t, { color: 'pink', filter: 'lowpass', f: 900, dur: d, gain: 0.05 * g, a: d * 0.4, pan });
    for (let i = 0; i < 6; i++) k.noise(t + d * 0.3 + d * 0.5 * r(), { color: 'white', filter: 'bandpass', f: 2500 + 2000 * r(), q: 3, dur: 0.012, gain: 0.06 * g, a: 0.001, pan });
  },
  join: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.tone(t, { f: [[0, 440], [0.4, 660]], dur: 0.6, gain: 0.06 * g, a: 0.05, pan });
    k.tone(t + 0.25, { f: 990, dur: 0.5, gain: 0.03 * g, a: 0.05, pan });
  },
  nectar: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.tone(t, { f: [[0, 700], [0.25, 1050]], dur: 0.3, gain: 0.03 * g, a: 0.03, pan });
  },
  /** the magnifier comes up to the eggs, the caterpillar or the pupa */
  lens: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.play('whoosh', t, { dur: 0.35, top: 2400, gain: 0.35 * g, pan });
    k.tone(t + 0.25, { f: 1568, dur: 0.3, gain: 0.02 * g, a: 0.005, pan });
  },
  /** a forming part inside the pupa lights up */
  glint: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.play('sparkle', t, { n: 3, gain: 0.35 * g, pan });
    k.tone(t, { f: 1760, dur: 0.25, gain: 0.02 * g, a: 0.01, pan });
  },
  card: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.play('paper', t, { dur: 0.14, gain: 1.2 * g, pan });
    k.tone(t + 0.02, { f: [[0, 240], [0.06, 170]], dur: 0.08, gain: 0.06 * g, a: 0.002, pan });
  },
} satisfies Record<string, Sfx>;
