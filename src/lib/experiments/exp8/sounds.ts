// Experiment 8's own sounds (SOUND): the pigs and what happens inside the mother, built live from the kit's tone and
// noise. A pig set down on the table (a soft thud and a short grunt), sperm swimming (soft bubbles), the cells joining
// (a rising chime), a cell dividing (a soft pop), the heartbeat of the fetus, a part lit, the birth (a soft swell), the
// piglet's small squeak, its munching, the magnifier, and a stage card set on its place. Each is quiet enough to sit
// under the shared sounds; the browser test renders every one.
import { gainOf, rand, type Sfx } from '$lib/core/sfx';

export const SOUNDS = {
  /** a pig set down on the table: a soft thud and a short low grunt */
  thud: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.noise(t, { color: 'pink', filter: 'lowpass', f: 380, dur: 0.12, gain: 0.12 * g, a: 0.004, pan });
    k.tone(t, { f: [[0, 120], [0.1, 70]], dur: 0.14, gain: 0.07 * g, a: 0.004, pan });
  },
  grunt: (k, t, o) => {
    const g = gainOf(o), pan = o.pan, r = rand('grunt' + Math.round(t * 10));
    for (let i = 0; i < 3; i++) {
      const x = t + i * 0.09 + 0.01 * r();
      k.noise(x, { color: 'pink', filter: 'bandpass', f: 420 + 80 * r(), q: 2.5, dur: 0.07, gain: 0.07 * g, a: 0.01, pan });
      k.tone(x, { f: [[0, 150 + 20 * r()], [0.06, 115]], dur: 0.07, gain: 0.035 * g, a: 0.01, pan });
    }
  },
  /** sperm swimming (o.dur long): small soft bubbles */
  swim: (k, t, o) => {
    const g = gainOf(o), pan = o.pan, d = o.dur ?? 1, r = rand('swim');
    for (let x = 0; x < d; x += 0.16) k.tone(t + x + 0.04 * r(), { f: [[0, 700 + 300 * r()], [0.05, 1100 + 300 * r()]], dur: 0.06, gain: 0.018 * g, a: 0.01, pan });
  },
  join: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.tone(t, { f: [[0, 440], [0.4, 660]], dur: 0.6, gain: 0.06 * g, a: 0.05, pan });
    k.tone(t + 0.25, { f: 990, dur: 0.5, gain: 0.03 * g, a: 0.05, pan });
  },
  /** a cell divides in two */
  divide: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.tone(t, { f: [[0, 520], [0.08, 780]], dur: 0.12, gain: 0.04 * g, a: 0.006, pan });
    k.noise(t + 0.02, { color: 'pink', filter: 'bandpass', f: 1400, q: 2, dur: 0.05, gain: 0.03 * g, a: 0.004, pan });
  },
  /** the fetus's heartbeat: two soft low beats */
  beat: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.tone(t, { f: [[0, 90], [0.08, 60]], dur: 0.1, gain: 0.08 * g, a: 0.006, pan });
    k.tone(t + 0.22, { f: [[0, 80], [0.08, 55]], dur: 0.09, gain: 0.06 * g, a: 0.006, pan });
  },
  /** the magnifier comes up to something */
  lens: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.play('whoosh', t, { dur: 0.35, top: 2400, gain: 0.35 * g, pan });
    k.tone(t + 0.25, { f: 1568, dur: 0.3, gain: 0.02 * g, a: 0.005, pan });
  },
  /** a part of the fetus or of the piglet lights up */
  glint: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.play('sparkle', t, { n: 3, gain: 0.35 * g, pan });
    k.tone(t, { f: 1760, dur: 0.25, gain: 0.02 * g, a: 0.01, pan });
  },
  /** the birth: a soft swell */
  swell: (k, t, o) => {
    const g = gainOf(o), pan = o.pan, d = o.dur ?? 1.2;
    k.noise(t, { color: 'pink', filter: 'lowpass', f: 700, dur: d, gain: 0.05 * g, a: d * 0.45, pan });
    k.tone(t + d * 0.3, { f: [[0, 392], [d * 0.6, 523]], dur: d * 0.7, gain: 0.03 * g, a: 0.08, pan });
  },
  /** the piglet's small squeak */
  squeak: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.tone(t, { f: [[0, 900], [0.07, 1300], [0.16, 1000]], dur: 0.18, gain: 0.035 * g, a: 0.01, pan });
  },
  /** the piglet eats from its tray */
  munch: (k, t, o) => {
    const g = gainOf(o), pan = o.pan, r = rand('munch' + Math.round(t * 10));
    for (let i = 0; i < 3; i++) k.noise(t + i * 0.09 + 0.01 * r(), { color: 'white', filter: 'bandpass', f: 2400 + 900 * r(), q: 3, dur: 0.03, gain: (0.09 + 0.02 * r()) * g, a: 0.001, pan });
  },
  card: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.play('paper', t, { dur: 0.14, gain: 1.2 * g, pan });
    k.tone(t + 0.02, { f: [[0, 240], [0.06, 170]], dur: 0.08, gain: 0.06 * g, a: 0.002, pan });
  },
} satisfies Record<string, Sfx>;
