// The sounds of the lab (SOUND). Every one is built live from the SOUND kit (its tone, noise and named sounds) after
// what the thing would really make; there are no audio files. A sound is a function (k, t, o): k the kit, t the time
// on the kit's clock it starts at, o its place (pan), loudness (gain) and length (dur) where it has one. The shared
// sounds are here; an experiment adds the sounds of its own materials (experiments/expN/sounds.ts). The effects sit
// in front and the bed far underneath; the browser test renders each one offline (none clips, none is silent).

export type Kit = {
  play(name: string, t: number, o?: Record<string, unknown>): void;
  tone(t: number, p: Record<string, unknown>): void;
  noise(t: number, p: Record<string, unknown>): void;
  bed(name: string, t0: number, t1: number, p?: { gain?: number }): void;
};
export type SfxOpts = { pan?: number; gain?: number; dur?: number };
export type Sfx = (k: Kit, t: number, o: SfxOpts) => void;

/** seeded randomness (the kit's own), so a sound renders the same every time for the same start */
export function rand(key: string) {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let a = h >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const gainOf = (o: SfxOpts) => o.gain ?? 1;

export const SFX = {
  /** a card taken from the tray: a short rustle of paper */
  pick: (k, t, o) => k.play('paper', t, { dur: 0.12, gain: 1.6 * gainOf(o), pan: o.pan }),
  /** a wrong drop: the card slides back with a soft low "bloop"; short and quiet, nothing alarming */
  wrong: (k, t, o) => {
    k.tone(t, { f: [[0, 340], [0.14, 220]], dur: 0.18, gain: 0.12 * gainOf(o), a: 0.006, pan: o.pan });
    k.play('paper', t + 0.04, { dur: 0.1, gain: 0.5 * gainOf(o), pan: o.pan });
  },
  /** a new step unlocks: a pop then a swish, like a paper flag popping up */
  step: (k, t, o) => {
    k.play('pop', t, { f: 720, gain: 0.75 * gainOf(o), pan: o.pan });
    k.play('swish', t + 0.07, { dur: 0.2, gain: 0.7 * gainOf(o), pan: o.pan });
  },
  /** a button on a panel (a thermostat's − and +, a start button) */
  click: (k, t, o) => k.play('click', t, { gain: 1.4 * gainOf(o), pan: o.pan }),
  /** a day turns over in a fast forward */
  page: (k, t, o) => k.play('paper', t, { dur: 0.24, gain: 1.1 * gainOf(o), pan: o.pan }),
  /** the soft ticks of a fast forward */
  tick: (k, t, o) => k.play('tick', t, { f: 3800, gain: 0.6 * gainOf(o), pan: o.pan }),
  /** something lifted away (bins, a lid) */
  lift: (k, t, o) => k.play('whoosh', t, { dur: o.dur ?? 0.6, top: 1800, gain: 0.55 * gainOf(o), pan: o.pan }),
  /** the experiment is over: success and sparkle */
  finish: (k, t, o) => {
    k.play('success', t, { gain: 0.75 * gainOf(o) });
    k.play('sparkle', t + 0.14, { gain: 0.9 * gainOf(o) });
  },
  /** the experiment starts again: the table is swept clear */
  reset: (k, t, o) => k.play('swish', t, { dur: 0.32, gain: 0.55 * gainOf(o) }),
} satisfies Record<string, Sfx>;

/** the garden's very quiet bed under everything: low air and a soft room */
export function BED(k: Kit, t0: number, t1: number) {
  k.bed('room', t0, t1, { gain: 0.4 });
  k.bed('hiss', t0, t1, { gain: 0.5 });
}
