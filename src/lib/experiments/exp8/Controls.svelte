<!-- Experiment 8's things at the bottom of the 3D view: ▶ BẮT ĐẦU QUAN SÁT (locked, with its reason, until both pigs
     are on the table); the time bar of the embryo, the fetus, the piglet or the adult (its marks as buttons, the mark
     shown marked, the locked ones with their reason, and a slider that drags the picture between them); and ▶ TIẾP TỤC
     (▶ THEO DÕI HỢP TỬ PHÁT TRIỂN after the zygote) once a phase is over. The bar sits here, over the picture, so the
     marks stay in sight while the bottom sheet of an upright phone is closed. A pressed button that goes hands its focus
     on to what the next phase is done with: the left pig, the magnifier's card, the slider, the first stage card; failing
     those (or when it comes later), to the sheet's handle or the task, and the thing that comes then takes it. -->
<script lang="ts">
  import { tick } from 'svelte';
  import type TEXT from '$lib/content/exp8';
  import { fmt } from '$lib/content/shared';
  import { focusIsFree } from '$lib/core/drag';
  import * as L from '$lib/logic/exp8.js';
  import { PH, barAt } from './scene';
  import { CARD_ORDER, barOf, cardId, type Exp8Lab } from './lab.svelte';
  import { T8 } from './texts';

  let { lab }: { lab: Exp8Lab } = $props();
  const md = $derived(lab.text.md as (typeof TEXT)['md']), app = $derived(lab.text.app as (typeof TEXT)['app']);
  const s = $derived(lab.logic);
  const startOn = $derived(s.phase === PH.place);
  const startLocked = $derived(!L.canStart(s));
  /** the time bar of the phase (none while the three piglets are compared) */
  const bar = $derived.by(() => {
    const b = barOf(s.phase);
    return b && !(b === 'growth' && lab.compareOn) ? b : null;
  });
  const BAR_STEP = { embryo: 4, fetus: 5, growth: 7, adult: 8 } as const;
  const marks = $derived(bar ? (L.markStates(s, bar) as ('done' | 'open' | 'locked')[]) : []);
  const names = $derived(bar ? (md.marks[bar] as readonly string[]) : []);
  const x = $derived(bar ? lab.bar[bar] : 0);
  let slider = $state<HTMLInputElement | null>(null);

  /** the first of these that takes the focus (nothing in a closed bottom sheet can) */
  function focusFirst(...els: (HTMLElement | null | undefined)[]) {
    for (const el of els) {
      el?.focus();
      if (el && document.activeElement === el) return;
    }
  }
  const q = (sel: string) => document.querySelector<HTMLElement>(sel);
  const rest = () => [q('[aria-controls="panel-more"]'), q('[data-focus-rest]')];

  async function start() {
    const was = lab.logic.phase;
    lab.next();
    if (lab.logic.phase === was) return;
    await tick();
    focusFirst(q('[data-hotspot="pig-left"]'), ...rest());
  }
  async function goOn() {
    lab.next();
    await tick();
    const ph = lab.logic.phase;
    if (ph === PH.zygote) return focusFirst(q('[data-card="lens"]'), ...rest());
    if (barOf(ph)) return focusFirst(slider, ...rest());
    if (ph === PH.sort) return focusFirst(q(`[data-card="${cardId(CARD_ORDER[0])}"]`), ...rest());
    // the sperm and the egg, the ten sperm come a moment later (they take the focus then); the newborn is a Tab away
    focusFirst(...rest());
  }
  // the time bar goes away by itself (the three piglets come side by side): if it had the focus, the focus goes to the
  // first piglet (or the task), never to the page
  let timeEl = $state<HTMLElement | null>(null);
  $effect.pre(() => {
    if (bar || !timeEl?.contains(document.activeElement)) return;
    void tick().then(() => {
      if (focusIsFree()) focusFirst(q('[data-hotspot]'), ...rest());
    });
  });
  // the sperm let go on the big egg from the keyboard is gone at once, so DropZones puts the focus on the tray's first
  // card: noted (once DropZones has moved it), so that ▶ TIẾP TỤC takes it from there when it comes, unless the student
  // has moved it since
  let landed: Element | null = null;
  const fertSent = $derived.by(() => {
    void lab.rev;
    return s.phase === PH.fertilize && !!lab.tl.last('fert');
  });
  $effect(() => {
    landed = null;
    if (fertSent) void tick().then(tick).then(() => (landed = document.activeElement));
  });
  /** a button that comes when the step before it is over takes the focus, if nothing useful has it: the page, or where
   *  the drop that ended the step left it (the dish's last cell placed, the tray's card after the fertilization) */
  function grab(el: HTMLElement) {
    void tick().then(tick).then(() => {
      const a = document.activeElement, left = !!a && (a === landed || a.matches('[data-pick].placed'));
      if (el.isConnected && (focusIsFree() || left)) el.focus();
      landed = null;
    });
  }

  /** the arrows, Page Up/Down, Home and End move the picture from mark to mark (not by hundredths) */
  function key(e: KeyboardEvent) {
    if (!bar) return;
    const n = names.length, up = ['ArrowRight', 'ArrowUp', 'PageUp'], down = ['ArrowLeft', 'ArrowDown', 'PageDown'];
    // from where the picture is now: the slider's value follows the frames drawn, and the last one may be a step short
    const at = barAt(lab.tl, bar, lab.tl.now).x;
    let to: number;
    if (up.includes(e.key)) to = Math.floor(at + 1e-3) + 1;
    else if (down.includes(e.key)) to = Math.ceil(at - 1e-3) - 1;
    else if (e.key === 'Home') to = 0;
    else if (e.key === 'End') to = L.maxOpenMark(s, bar) as number;
    else return;
    e.preventDefault();
    lab.gotoMark(bar, Math.max(0, Math.min(n - 1, to)));
  }
  /** a drag of the thumb: the picture follows (the thumb stays where the picture can be) */
  function input(e: Event) {
    if (!bar) return;
    const el = e.currentTarget as HTMLInputElement;
    lab.scrub(bar, Number(el.value));
    el.value = String(lab.bar[bar]);
  }
  function change(e: Event) {
    if (!bar) return;
    lab.release(bar, Number((e.currentTarget as HTMLInputElement).value));
  }
  const near = (v: number) => names[Math.max(0, Math.min(names.length - 1, Math.round(v)))];
</script>

{#if startOn}
  <button
    type="button"
    class="btn"
    class:btn-primary={!startLocked}
    class:locked={startLocked}
    aria-disabled={startLocked ? 'true' : undefined}
    aria-describedby={startLocked ? 'e8-start-locked' : undefined}
    onclick={start}
  >{md.buttons.start}</button>
  {#if startLocked}<span id="e8-start-locked" class="visually-hidden">{app.startLocked}</span>{/if}
{/if}
{#if bar}
  <div class="time paper" role="group" aria-labelledby="e8-time" bind:this={timeEl}>
    <span id="e8-time" class="title">{fmt(T8.barName, app.timeTitle, md.steps[BAR_STEP[bar]])}</span>
    <ol>
      {#each names as m, i (m)}
        <li>
          <button
            type="button"
            class="mark {marks[i]}"
            class:shown={lab.shown[bar] === i}
            aria-current={lab.shown[bar] === i ? 'step' : undefined}
            aria-disabled={marks[i] === 'locked' ? 'true' : undefined}
            aria-describedby={marks[i] === 'locked' ? 'e8-mark-locked' : undefined}
            onclick={() => bar && lab.gotoMark(bar, i)}
          >{m}{#if marks[i] === 'done'}<span class="tick" aria-hidden="true"> ✓</span>{/if}</button>
        </li>
      {/each}
    </ol>
    <input
      type="range"
      min="0"
      max={names.length - 1}
      step="0.01"
      value={x}
      aria-label={app.timeTitle}
      aria-valuetext={near(x)}
      bind:this={slider}
      onkeydown={key}
      oninput={input}
      onchange={change}
    />
    <span id="e8-mark-locked" class="visually-hidden">{md.msg.markLocked}</span>
  </div>
{/if}
{#if lab.canGoOn}
  <button type="button" class="btn btn-primary" use:grab onclick={goOn}>{s.phase === PH.zygote ? md.buttons.embryo : app.next}</button>
{/if}

<style>
  .locked { cursor: not-allowed; }
  .time {
    flex-basis: 100%; display: grid; justify-items: center; gap: var(--sp-1);
    padding: var(--sp-1) var(--sp-2); border-radius: var(--r-2); max-width: min(100%, 40rem); margin-inline: auto;
  }
  .title { font-family: var(--font-head); font-weight: 700; font-size: var(--fs-0); text-align: center; }
  ol { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.25rem; margin: 0; padding: 0; list-style: none; }
  .mark {
    min-height: var(--target); padding: 0.1rem 0.6rem; border: 2px solid var(--line); border-radius: var(--r-1);
    background: var(--paper-hi); color: var(--ink); font-family: var(--font-head); font-size: var(--fs-0); white-space: nowrap; cursor: pointer;
  }
  .mark.done { border-color: var(--pine); background: rgb(231 242 235); }
  .mark.locked { border-style: dashed; border-color: var(--ink-2); background: var(--paper-2); color: var(--ink-2); cursor: not-allowed; }
  .mark.shown { border-color: var(--ink); font-weight: 700; box-shadow: inset 0 -3px 0 var(--coral-dark); }
  .mark:focus-visible { outline: 3px solid var(--ink); outline-offset: 2px; }
  .tick { color: var(--pine); font-weight: 700; }
  input[type='range'] { width: min(100%, 28rem); min-height: 2.75rem; accent-color: var(--coral-dark); cursor: pointer; }
  input[type='range']:focus-visible { outline: 3px solid var(--ink); outline-offset: 2px; }
  /* a phone held sideways (or a zoomed page): the bar leaves the 3D view more room: one row of marks, which say what it
     is (its hidden title still names the group: aria-labelledby reads hidden text) */
  @media (max-height: 30rem) {
    .time { gap: 0; padding: 0.125rem 0.25rem; }
    .title { display: none; }
    ol { gap: 0.15rem; }
    .mark { padding-inline: 0.25rem; }
  }
</style>
