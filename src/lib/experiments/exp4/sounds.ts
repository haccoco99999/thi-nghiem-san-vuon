// Experiment 4's own sounds (SOUND): the rat and the things on its table, built live from the kit's tone and noise.
// Small feet on wood, a soft landing, a squeak and a sniff, a tray and a bowl set down, nibbling and lapping, a
// molecule breathed in (a soft rising air) and out (falling), a small pop as it reaches the lungs, the see-through
// view coming and going (a glassy shimmer), the time passing (a slow low swell), droppings and a trickle, the lens,
// and the streams of beads. Each is quiet enough to sit under the shared sounds; the browser test renders every one.
import { gainOf, rand, type Sfx } from '$lib/core/sfx';

export const SOUNDS = {
  patter: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.noise(t, { color: 'white', filter: 'bandpass', f: 2400, q: 4, dur: 0.018, gain: 0.08 * g, a: 0.001, pan });
    k.tone(t, { f: [[0, 260], [0.02, 150]], dur: 0.03, gain: 0.05 * g, a: 0.001, pan });
  },
  pad: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.noise(t, { color: 'brown', filter: 'lowpass', f: 900, dur: 0.08, gain: 0.2 * g, a: 0.002, pan });
    k.tone(t, { f: [[0, 170], [0.06, 90]], dur: 0.09, gain: 0.12 * g, a: 0.002, pan });
  },
  squeak: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.tone(t, { f: [[0, 2600], [0.05, 3400], [0.11, 2900]], dur: 0.13, gain: 0.045 * g, a: 0.01, pan });
    k.tone(t + 0.16, { f: [[0, 3000], [0.05, 3600]], dur: 0.08, gain: 0.03 * g, a: 0.008, pan });
  },
  sniff: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    for (let i = 0; i < 3; i++) k.noise(t + i * 0.11, { color: 'pink', filter: 'bandpass', f: 3200, q: 1.5, dur: 0.06, gain: 0.07 * g, a: 0.01, pan });
  },
  tray: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.noise(t, { color: 'white', filter: 'bandpass', f: 900, q: 3, dur: 0.07, gain: 0.25 * g, a: 0.001, pan });
    k.tone(t, { f: [[0, 300], [0.06, 210]], dur: 0.1, gain: 0.08 * g, a: 0.002, pan });
    const r = rand('tray');
    for (let i = 0; i < 8; i++) k.noise(t + 0.02 + 0.05 * r(), { color: 'white', filter: 'highpass', f: 3000 + 2000 * r(), dur: 0.01, gain: 0.05 * g, a: 0.001, pan });
  },
  bowl: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.tone(t, { f: 1180, dur: 0.5, gain: 0.04 * g, a: 0.002, pan });
    k.tone(t, { f: 1710, dur: 0.35, gain: 0.02 * g, a: 0.002, pan });
    k.noise(t, { color: 'white', filter: 'bandpass', f: 1300, q: 3, dur: 0.05, gain: 0.18 * g, a: 0.001, pan });
    k.noise(t + 0.05, { color: 'pink', filter: 'bandpass', f: 700, q: 1.2, dur: 0.25, gain: 0.05 * g, a: 0.02, pan });
  },
  nibble: (k, t, o) => {
    const g = gainOf(o), pan = o.pan, r = rand('nibble' + Math.round(t * 10));
    for (let i = 0; i < 3; i++) k.noise(t + i * 0.05 + 0.01 * r(), { color: 'white', filter: 'bandpass', f: 3500 + 1500 * r(), q: 3, dur: 0.02, gain: (0.06 + 0.04 * r()) * g, a: 0.001, pan });
  },
  lap: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.tone(t, { f: [[0, 700], [0.04, 1300]], dur: 0.05, gain: 0.05 * g, a: 0.002, pan });
    k.noise(t, { color: 'pink', filter: 'bandpass', f: 1500, q: 2, dur: 0.05, gain: 0.05 * g, a: 0.002, pan });
  },
  breathIn: (k, t, o) => {
    const g = gainOf(o), pan = o.pan, d = o.dur ?? 1.8;
    k.noise(t, { color: 'pink', filter: 'bandpass', f: [[0, 500], [d, 1500]], q: 1.2, dur: d, gain: 0.07 * g, a: 0.3 * d, hold: 0.4 * d, pan });
    k.tone(t, { f: [[0, 330], [d, 495]], dur: d, gain: 0.02 * g, a: 0.3 * d, hold: 0.4 * d, pan });
  },
  breathOut: (k, t, o) => {
    const g = gainOf(o), pan = o.pan, d = o.dur ?? 1.6;
    k.noise(t, { color: 'pink', filter: 'bandpass', f: [[0, 1400], [d, 450]], q: 1.2, dur: d, gain: 0.07 * g, a: 0.2 * d, hold: 0.4 * d, pan });
    k.tone(t, { f: [[0, 440], [d, 294]], dur: d, gain: 0.02 * g, a: 0.2 * d, hold: 0.4 * d, pan });
  },
  pop: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.tone(t, { f: [[0, 520], [0.07, 880]], dur: 0.1, gain: 0.07 * g, a: 0.003, pan });
  },
  shimmer: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    [1047, 1319, 1568, 2093].forEach((f, i) => k.tone(t + i * 0.07, { f, dur: 0.5, gain: 0.018 * g, a: 0.01, pan }));
  },
  later: (k, t, o) => {
    const g = gainOf(o), d = o.dur ?? 4.8;
    // three slow swells, with the light
    for (let i = 0; i < 3; i++) {
      const s = t + (i * d) / 3;
      k.tone(s, { f: 196, dur: d / 3, gain: 0.035 * g, a: d / 7, hold: d / 14 });
      k.tone(s, { f: 294, dur: d / 3, gain: 0.02 * g, a: d / 7, hold: d / 14 });
    }
    k.play('tick', t, { f: 2600, gain: 0.3 * g });
  },
  plop: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.noise(t, { color: 'brown', filter: 'lowpass', f: 700, dur: 0.05, gain: 0.14 * g, a: 0.002, pan });
  },
  trickle: (k, t, o) => {
    const g = gainOf(o), pan = o.pan, d = o.dur ?? 0.9, r = rand('trickle');
    k.noise(t, { color: 'pink', filter: 'bandpass', f: 1800, q: 1.4, dur: d, gain: 0.05 * g, a: 0.1, hold: 0.5 * d, pan });
    for (let s = 0.05; s < d - 0.1; s += 0.05 + 0.08 * r()) k.tone(t + s, { f: [[0, 900 + 600 * r()], [0.03, 1800]], dur: 0.04, gain: 0.02 * g, a: 0.003, pan });
  },
  lens: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.play('whoosh', t, { dur: 0.35, top: 2400, gain: 0.35 * g, pan });
    k.tone(t + 0.25, { f: 1568, dur: 0.3, gain: 0.02 * g, a: 0.005, pan });
  },
  flow: (k, t, o) => {
    const g = gainOf(o), pan = o.pan, d = o.dur ?? 3;
    for (let s = 0; s < d; s += 0.23) k.tone(t + s, { f: 880 + 220 * Math.sin(s * 3), dur: 0.08, gain: 0.022 * g, a: 0.005, pan });
  },
} satisfies Record<string, Sfx>;
