// Experiment 6's own sounds (SOUND): the materials of its table, built live from the kit's tone and noise. A clay pot
// set down on its paper pad (a dull knock with a short ring of fired clay), a sample set into the soil (a soft thud
// of earth), water poured from a can (a bright stream with small bubbles), the magnifier lifted to the eye (a glassy
// swish), leaves unfolding as a day turns over (a small soft rising pop), a paper card set by a plant, and the plants
// growing up (a slow, warm swell). Each is quiet enough to sit under the shared sounds; the browser test renders
// every one offline.
import { gainOf, rand, type Sfx } from '$lib/core/sfx';

export const SOUNDS = {
  claypot: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.tone(t, { f: [[0, 150], [0.12, 62]], dur: 0.2, gain: 0.28 * g, a: 0.002, pan });
    k.noise(t, { color: 'brown', filter: 'lowpass', f: 650, dur: 0.07, gain: 0.22 * g, a: 0.001, pan });
    k.noise(t, { color: 'white', filter: 'bandpass', f: 1300, q: 2.5, dur: 0.04, gain: 0.14 * g, a: 0.001, pan });
    k.tone(t + 0.002, { f: 590, dur: 0.15, gain: 0.021 * g, a: 0.002, pan });
  },
  plop: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.noise(t, { color: 'brown', filter: 'lowpass', f: 600, dur: 0.09, gain: 0.3 * g, a: 0.002, pan });
    k.tone(t, { f: [[0, 190], [0.07, 95]], dur: 0.1, gain: 0.12 * g, a: 0.003, pan });
    k.noise(t + 0.03, { color: 'white', filter: 'bandpass', f: 2200, q: 3, dur: 0.03, gain: 0.04 * g, a: 0.001, pan });
  },
  pour: (k, t, o) => {
    const g = gainOf(o), pan = o.pan, d = o.dur ?? 1.1, r = rand('pour6');
    k.noise(t, { color: 'pink', filter: 'bandpass', f: [[0, 650], [0.3 * d, 1100], [d, 850]], q: 0.8, dur: d, gain: 0.2 * g, a: 0.12, hold: 0.55 * d, pan });
    k.noise(t, { color: 'white', filter: 'highpass', f: 4200, dur: d, gain: 0.025 * g, a: 0.12, hold: 0.55 * d, pan });
    for (let s = 0.08; s < d - 0.1; s += 0.035 + 0.07 * r()) {
      const f = 480 + 520 * r();
      k.tone(t + s, { f: [[0, f], [0.04, 1.7 * f]], dur: 0.05, gain: (0.015 + 0.03 * r()) * g, a: 0.003, pan: (pan ?? 0) + 0.1 * (r() - 0.5) });
    }
  },
  lens: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.play('whoosh', t, { dur: 0.35, top: 2400, gain: 0.35 * g, pan });
    k.tone(t + 0.25, { f: 1568, dur: 0.3, gain: 0.02 * g, a: 0.005, pan });
  },
  sprout: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.tone(t, { f: [[0, 420], [0.12, 700]], dur: 0.16, gain: 0.05 * g, a: 0.01, pan });
    k.tone(t + 0.06, { f: [[0, 840], [0.1, 1260]], dur: 0.14, gain: 0.02 * g, a: 0.01, pan });
  },
  card: (k, t, o) => {
    const g = gainOf(o), pan = o.pan;
    k.play('paper', t, { dur: 0.16, gain: 1.2 * g, pan });
    k.noise(t + 0.1, { color: 'brown', filter: 'lowpass', f: 900, dur: 0.05, gain: 0.12 * g, a: 0.002, pan });
  },
  grow: (k, t, o) => {
    const g = gainOf(o), d = o.dur ?? 6;
    // three slow swells, one for each stage (CÂY CON, CÂY LỚN DẦN, CÂY TRƯỞNG THÀNH), each a little higher
    [0, 1, 2].forEach((i) => {
      const s = t + (i * d) / 3, f = [220, 247, 262][i];
      k.tone(s, { f, dur: d / 3, gain: 0.03 * g, a: d / 8, hold: d / 14 });
      k.tone(s, { f: f * 1.5, dur: d / 3, gain: 0.016 * g, a: d / 8, hold: d / 14 });
    });
  },
} satisfies Record<string, Sfx>;
