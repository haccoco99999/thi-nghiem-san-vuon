// The sound of the lab (SOUND): one AudioContext for the whole visit and one SOUND kit on it. The context is made
// at the student's first click or key (browsers keep sound blocked before that), or at once when the page has had
// one already (a click on the home page); the kit, which takes a few dozen milliseconds to make its reverb and noise,
// is made just after that click has shown on screen, and the sounds asked for meanwhile play then. Every effect
// plays at the kit clock's "now"; a very quiet garden bed loops under them for as long as an experiment stays open.
// The sound button fades everything out and lets the context sleep, and so do a hidden tab and the way home.
//
// The kit stays as it is. It gets the context through a thin wrapper that notes every source the kit starts and who
// asked for it (an experiment's lab, the bed): a reset or leaving stops exactly those sounds, and a test can count
// them.
import { loadKits, loadedKits } from '../kit';
import { app } from './app.svelte';
import { BED, type Kit, type Sfx, type SfxOpts } from './sfx';

type Src = { node: AudioScheduledSourceNode; end: number };
export type PlayOpts = SfxOpts & { delay?: number };

/** a sound starts this far ahead of "now", so its attack is never cut */
const LEAD = 0.015;
/** stopping sounds (a reset) fades them out over this, so nothing clicks */
const DUCK = 0.04;
/** the sound button, a hidden tab, the way home */
const FADE = 0.15;
/** the bed: pieces of this many seconds, the next one queued this long before the last one ends, overlapping by
 *  XFADE (the kit fades a bed in and out over 0.4 s) */
const BED_LEN = 60, BED_AHEAD = 15, BED_XFADE = 0.6, PUMP_MS = 4000;
/** a sound asked for before the kit was there plays when it is, if it is not older than this (ms) */
const EARLY_MS = 300;
const GESTURES = ['pointerdown', 'pointerup', 'keydown', 'touchend', 'click'];
const BED_OWNER = { name: 'bed' };

let ctx: AudioContext | null = null;
let kit: Kit | null = null;
/** the context's time at the kit's time 0 */
let base = 0;
/** out: the sound button's fade; duck: the short dip of a stop */
let out: GainNode | null = null, duck: GainNode | null = null;
let owner: object | null = null;
const live = new Map<object, Set<Src>>();
/** the sounds asked for between the context and the kit */
let early: { who: object; fn: Sfx; o: PlayOpts; at: number }[] = [];
let open = false, hidden = false, armed = false;
let bedEnd = 0, pumpTimer = 0, sleepTimer = 0;
const made = { contexts: 0, kits: 0 };

const wanted = () => app.sound && open && !hidden;
const activated = () => (navigator as any).userActivation?.hasBeenActive === true;

/** an experiment screen opened: sound may start (now, or at the first click) and the bed plays under it */
export function enter() {
  if (open) return;
  open = true;
  app.init();                                         // the stored setting (a page's onMount runs before the layout's)
  hidden = document.visibilityState === 'hidden';
  document.addEventListener('visibilitychange', onVisibility);
  pumpTimer = window.setInterval(pump, PUMP_MS);
  settle();
}
/** the experiment screen closed: everything fades out and stops, and the context sleeps */
export function leave() {
  if (!open) return;
  open = false;
  document.removeEventListener('visibilitychange', onVisibility);
  clearInterval(pumpTimer);
  pumpTimer = 0;
  settle();
}
/** the sound setting changed */
export function update() {
  settle();
}

/** a sound of the catalog, now (`delay` seconds later); nothing while the sound is off or not allowed yet */
export function play(who: object, fn: Sfx, o: PlayOpts = {}) {
  if (ctx && !kit && wanted()) {
    const at = performance.now();
    early = early.filter((e) => at - e.at < EARLY_MS);
    early.push({ who, fn, o, at });
    return;
  }
  if (!kit || !ctx || ctx.state !== 'running' || !wanted()) return;
  prune();
  const t = ctx.currentTime - base + LEAD + (o.delay ?? 0);
  as(who, () => fn(kit!, t, o));
}
/** stop every sound one owner started (a reset, leaving), with a dip too short to hear instead of a click */
export function stop(who: object) {
  early = early.filter((e) => e.who !== who);
  if (!ctx || !duck) return;
  prune();
  if (!live.get(who)?.size) return;
  const now = ctx.currentTime, running = ctx.state === 'running';
  if (running) {
    const g = duck.gain;
    g.cancelScheduledValues(now);
    g.setValueAtTime(g.value, now);
    g.linearRampToValueAtTime(0, now + DUCK);
    g.setValueAtTime(0, now + DUCK + 0.01);
    g.linearRampToValueAtTime(1, now + DUCK + 0.08);
  }
  cut(who, running ? now + DUCK : 0);
}
/** for the leftover check (tests): contexts and kits made, and the sources still sounding */
export function stats() {
  if (ctx) prune();
  let bed = 0, sources = 0;
  for (const [who, set] of live) {
    if (who === BED_OWNER) bed += set.size;
    else sources += set.size;
  }
  return { contexts: made.contexts, kits: made.kits, state: ctx?.state ?? 'none', bed, sources, armed, pump: !!pumpTimer, sleeping: !!sleepTimer };
}

// ------------------------------------------------------------------ the context's life
function settle() {
  clearTimeout(sleepTimer);
  sleepTimer = 0;
  if (!wanted()) {
    early = [];
    arm(false);
    if (ctx && out) {
      fadeTo(out.gain, 0, FADE);
      sleepTimer = window.setTimeout(sleep, FADE * 1000 + 50);
    }
    return;
  }
  if (!ctx && activated()) create();
  if (ctx?.state === 'running') {
    arm(false);
    wake();
  } else {
    // not made yet, or not allowed to run yet: the next click or key does it
    arm(true);
    ctx?.resume().then(resumed, () => {});
  }
}
function resumed() {
  if (wanted() && ctx?.state === 'running') {
    arm(false);
    wake();
    if (kit && early.length) {
      const now = performance.now(), late = early.filter((e) => now - e.at < EARLY_MS);
      early = [];
      for (const e of late) play(e.who, e.fn, e.o);
    }
  }
}
function wake() {
  if (!ctx || !out) return;
  fadeTo(out.gain, 1, 0.2);
  pump();
}
/** faded out: stop what still sounds (the bed only on the way out, so it carries on after the sound button) and
 *  let the context sleep */
function sleep() {
  sleepTimer = 0;
  if (!ctx || wanted()) return;
  for (const who of [...live.keys()]) if (who !== BED_OWNER || !open) cut(who, 0);
  if (!open) bedEnd = 0;
  if (ctx.state === 'running') void ctx.suspend();
}
function onVisibility() {
  hidden = document.visibilityState === 'hidden';
  settle();
}
/** the first click or key (they count as the user's activation; Escape, for one, does not) */
function onGesture() {
  if (!wanted()) return;
  const ua = (navigator as any).userActivation;
  if (ua && !ua.isActive) return;
  if (!ctx) create();
  if (ctx && ctx.state !== 'running') ctx.resume().then(resumed, () => {});
  else resumed();
}
function arm(on: boolean) {
  if (on === armed) return;
  armed = on;
  for (const e of GESTURES) {
    if (on) window.addEventListener(e, onGesture, true);
    else window.removeEventListener(e, onGesture, true);
  }
}
function create() {
  const AC: typeof AudioContext | undefined = window.AudioContext ?? (window as any).webkitAudioContext;
  if (!AC) return;
  try {
    ctx = new AC({ latencyHint: 'interactive' });
  } catch (e) {
    console.warn(e);
    return;
  }
  made.contexts++;
  out = ctx.createGain();
  out.gain.value = 0;                                 // wake() fades it in
  duck = ctx.createGain();
  duck.connect(out);
  out.connect(ctx.destination);
  const k = loadedKits();
  if (k) afterPaint(() => makeKit(k.SOUND));
  else loadKits().then((k) => afterPaint(() => makeKit(k.SOUND)), () => {});
}
function makeKit(SOUND: any) {
  if (!ctx || !duck || kit) return;
  base = ctx.currentTime;                             // the kit reads the same time as its own 0
  kit = SOUND.kit(wrap(ctx), { dest: duck }) as Kit;
  made.kits++;
  if (ctx.state === 'running') resumed();             // the bed, and the sounds asked for meanwhile
}
/** f once the frame that shows the current click is out (or a moment later, in a tab with no frames) */
function afterPaint(f: () => void) {
  let done = false;
  const go = () => {
    if (done) return;
    done = true;
    f();
  };
  requestAnimationFrame(() => setTimeout(go, 0));
  setTimeout(go, 250);
}

// ------------------------------------------------------------------ the bed
/** queue the next piece of the bed when the last one is about to end (every few seconds while a screen is open) */
function pump() {
  if (!kit || !ctx || ctx.state !== 'running' || !wanted()) return;
  prune();
  const now = ctx.currentTime - base;
  if (bedEnd - now > BED_AHEAD) return;
  const t0 = bedEnd > now + BED_XFADE ? bedEnd - BED_XFADE : now + 0.05;
  as(BED_OWNER, () => BED(kit!, t0, t0 + BED_LEN));
  bedEnd = t0 + BED_LEN;
}

// ------------------------------------------------------------------ who started which source
function as(who: object, f: () => void) {
  const was = owner;
  owner = who;
  try {
    f();
  } catch (e) {
    console.warn(e);
  } finally {
    owner = was;
  }
}
/** the context as the kit sees it: the same, except that every source it makes is noted under the current owner */
function wrap(c: AudioContext): AudioContext {
  return new Proxy(c, {
    get(target, prop) {
      if (prop === 'createOscillator') return () => track(target.createOscillator());
      if (prop === 'createBufferSource') return () => track(target.createBufferSource());
      const v = Reflect.get(target, prop, target);
      return typeof v === 'function' ? v.bind(target) : v;
    },
  });
}
function track<T extends AudioScheduledSourceNode>(node: T): T {
  const who = owner ?? BED_OWNER;
  let set = live.get(who);
  if (!set) live.set(who, (set = new Set()));
  const rec: Src = { node, end: Infinity };
  set.add(rec);
  // the kit stops every source at its end right after starting it: that time says when it is over (no listener)
  const stopAt = node.stop.bind(node);
  node.stop = (when = 0) => {
    rec.end = when;
    stopAt(when);
  };
  return node;
}
function prune() {
  const now = ctx!.currentTime;
  for (const [who, set] of live) {
    for (const r of set) if (r.end <= now) set.delete(r);
    if (!set.size) live.delete(who);
  }
}
function cut(who: object, at: number) {
  const set = live.get(who);
  live.delete(who);
  if (set) for (const r of set) {
    try {
      r.node.stop(at);
    } catch {
      /* never started */
    }
  }
}
function fadeTo(p: AudioParam, v: number, secs: number) {
  const now = ctx!.currentTime;
  p.cancelScheduledValues(now);
  p.setValueAtTime(p.value, now);
  p.linearRampToValueAtTime(v, now + secs);
}
