// One clock and one event log per experiment (PART 1). The logic state changes only when the student acts; every
// animation that follows is an event { type, t0, dur, data } on the experiment clock, and the picture at time t is a
// pure function of (logic state, events, t): the kit calls update(t) many times per frame, so nothing may build up
// between calls. The clock maps the stage's time to experiment time piece by piece, so pausing a long sequence
// freezes every animation at once without touching the events. Side effects that belong to an event (its sound when
// it starts, a logic call or a panel when it ends) run in the page's main loop through tick(), never in update(t).

export type Ev<D = any> = { id: number; type: string; t0: number; dur: number; data: D };
type Seg = { h: number; e: number; rate: number };
type Effect = { at: number; seq: number; fn: () => void };

/** experiment time from stage time: a piecewise-linear map that keeps its recent past, so any recent t can be read */
export class Clock {
  private segs: Seg[];
  constructor(h0 = 0) {
    this.segs = [{ h: h0, e: 0, rate: 1 }];
  }
  at(h: number): number {
    const s = this.segs;
    let i = s.length - 1;
    while (i > 0 && h < s[i].h) i--;
    return Math.max(0, s[i].e + (h - s[i].h) * s[i].rate);
  }
  get rate() {
    return this.segs[this.segs.length - 1].rate;
  }
  /** from stage time h on, run at `rate` (0 pauses) */
  setRate(rate: number, h: number) {
    const last = this.segs[this.segs.length - 1];
    if (last.rate === rate) return;
    const e = this.at(h);
    if (h <= last.h) this.segs[this.segs.length - 1] = { h: last.h, e: last.e, rate };
    else this.segs.push({ h, e, rate });
    if (this.segs.length > 12) this.segs.splice(0, this.segs.length - 12);
  }
}

export class Timeline {
  clock: Clock;
  events: Ev[] = [];
  private effects: Effect[] = [];
  private seq = 0;
  private ids = 0;
  constructor(private stageNow: () => number) {
    this.clock = new Clock(stageNow());
  }
  /** experiment time now */
  get now() {
    return this.clock.at(this.stageNow());
  }
  /** experiment time at stage time h (what update(h) uses) */
  at(h: number) {
    return this.clock.at(h);
  }
  get paused() {
    return this.clock.rate === 0;
  }
  pause() {
    this.clock.setRate(0, this.stageNow());
  }
  resume() {
    this.clock.setRate(1, this.stageNow());
  }

  /** an event that starts `delay` seconds from now (experiment time) and lasts `dur` seconds */
  add<D>(type: string, data: D, dur = 0, delay = 0): Ev<D> {
    const ev: Ev<D> = { id: ++this.ids, type, t0: this.now + delay, dur, data };
    this.events.push(ev);
    return ev;
  }
  /** run fn in the main loop once experiment time reaches `at` */
  when(at: number, fn: () => void) {
    this.effects.push({ at, seq: ++this.seq, fn });
  }
  /** fire the effects that are due, in time order (an effect may add more); returns whether any are left */
  tick(): boolean {
    const t = this.now;
    for (let guard = 0; guard < 1000; guard++) {
      let k = -1;
      for (let i = 0; i < this.effects.length; i++) {
        const f = this.effects[i];
        if (f.at <= t && (k < 0 || f.at < this.effects[k].at || (f.at === this.effects[k].at && f.seq < this.effects[k].seq))) k = i;
      }
      if (k < 0) break;
      const [f] = this.effects.splice(k, 1);
      f.fn();
    }
    return this.effects.length > 0;
  }
  get pending() {
    return this.effects.length;
  }

  /** the last event of a type that has started by experiment time t (any time when t is not given) */
  last<D = any>(type: string, t = Infinity): Ev<D> | undefined {
    for (let i = this.events.length - 1; i >= 0; i--) {
      const e = this.events[i];
      if (e.type === type && e.t0 <= t) return e as Ev<D>;
    }
    return undefined;
  }
  all<D = any>(type: string): Ev<D>[] {
    return this.events.filter((e) => e.type === type) as Ev<D>[];
  }
  /** whether an event is under way at experiment time t, or set to start after it */
  busy(t: number): boolean {
    return this.events.some((e) => t < e.t0 + e.dur);
  }
  /** when the last event ends (experiment time) */
  get end(): number {
    return this.events.reduce((m, e) => Math.max(m, e.t0 + e.dur), 0);
  }
  /** start again: no events, no effects, a fresh clock */
  clear() {
    this.events = [];
    this.effects = [];
    this.clock = new Clock(this.stageNow());
  }
}

/** how far an event has come at experiment time t: 0 before it starts, 1 once it is over */
export const progress = (ev: Ev | undefined, t: number) => (!ev ? 0 : ev.dur <= 0 ? (t >= ev.t0 ? 1 : 0) : Math.min(1, Math.max(0, (t - ev.t0) / ev.dur)));
