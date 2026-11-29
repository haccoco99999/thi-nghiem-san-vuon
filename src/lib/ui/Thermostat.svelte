<!-- A temperature dial: − and + change the value by 1 °C within min..max; held down they repeat (after HOLD ms,
     every REPEAT ms), and the click that ends a hold adds nothing; a click (mouse, finger, Enter, Space) steps once,
     at its click, so a finger that slides off or starts scrolling the sheet changes nothing (WCAG 2.5.2). The value is
     an <output> (a polite live region): each change is announced. Locked or fixed, the buttons stay focusable with
     aria-disabled (never disabled): a press says why instead.
     Props:
       lab      the experiment's Lab: its sounds ('click' at a step, 'wrong' at a limit or a refused press) and say()
       title    the dial's name, shown in `heading`; it names the group and the value (e.g. md.thermoTitle, "CHUỒNG 2")
       heading  the element of the title: 'h3' (default), 'h4', 'h5' or 'span'
       value    the temperature shown (°C)
       min, max the limits (0 and 60 by default); a press past them plays 'wrong' and changes nothing
       onstep   (delta: -1 | 1) => boolean: change the value by delta; true if it changed (the component plays the
                sounds, so onstep stays silent)
       locked   true or a reason: aria-disabled; a press plays 'wrong' and says the reason (if any)
       fixed    a message: this value never changes (a control condition); a press plays 'wrong' and says it
       hint     a visible line under the dial (the reason it is locked …); it describes the buttons
       sounds   false: the component plays no sound (the caller's onstep plays its own) -->
<script lang="ts">
  import { onDestroy } from 'svelte';
  import { SHARED } from '$lib/content/shared';
  import type { Lab } from '$lib/core/lab.svelte';

  type Props = {
    lab: Lab;
    title: string;
    heading?: 'h3' | 'h4' | 'h5' | 'span';
    value: number;
    min?: number;
    max?: number;
    onstep: (delta: -1 | 1) => boolean;
    locked?: boolean | string;
    fixed?: string;
    hint?: string;
    sounds?: boolean;
  };
  let { lab, title, heading = 'h3', value, min = 0, max = 60, onstep, locked = false, fixed, hint, sounds = true }: Props = $props();

  const HOLD = 400, REPEAT = 90;
  const DIRS = [-1, 1] as const;
  const uid = $props.id();
  const titleId = `${uid}-title`, noteId = `${uid}-note`;
  const refused = $derived(!!fixed || !!locked);
  const reason = $derived(fixed ?? (typeof locked === 'string' ? locked : ''));
  /** what describes the buttons: the visible hint, or else the (hidden) reason they do nothing */
  const note = $derived(hint || reason);

  let timer = 0;
  let repeated = false;

  function sound(name: 'click' | 'wrong') {
    if (sounds) lab.play(name);
  }
  /** one step; false if nothing changed (a limit, locked or fixed) */
  function step(d: -1 | 1): boolean {
    if (refused) {
      sound('wrong');
      if (reason) lab.say(reason);
      return false;
    }
    const next = value + d;
    if (next < min || next > max) {
      sound('wrong');
      return false;
    }
    const ok = onstep(d);
    sound(ok ? 'click' : 'wrong');
    return ok;
  }
  function press(e: PointerEvent, d: -1 | 1) {
    if (e.button !== 0) return;
    stop();
    repeated = false;
    if (refused) return;
    const again = () => {
      repeated = true;
      timer = step(d) ? window.setTimeout(again, REPEAT) : 0;
    };
    timer = window.setTimeout(again, HOLD);
  }
  function click(e: MouseEvent, d: -1 | 1) {
    stop();
    if (e.detail === 0 || !repeated) step(d);
    repeated = false;
  }
  function stop() {
    clearTimeout(timer);
    timer = 0;
  }
  onDestroy(stop);
</script>

<div class="thermostat" role="group" aria-labelledby={titleId}>
  <svelte:element this={heading} id={titleId} class="title">{title}</svelte:element>
  <div class="dial">
    {#each DIRS as d (d)}
      <button
        type="button"
        class="btn step"
        style:order={d < 0 ? 0 : 2}
        aria-label={d < 0 ? SHARED.temperature.down : SHARED.temperature.up}
        aria-disabled={refused}
        aria-describedby={note ? noteId : undefined}
        onpointerdown={(e) => press(e, d)}
        onpointerup={stop}
        onpointercancel={stop}
        onpointerleave={stop}
        onclick={(e) => click(e, d)}
        oncontextmenu={(e) => e.preventDefault()}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d={d < 0 ? 'M5 12h14' : 'M5 12h14M12 5v14'} stroke="currentColor" stroke-width="3" stroke-linecap="round" fill="none" />
        </svg>
      </button>
    {/each}
    <output class="temp" aria-live="polite" aria-labelledby={titleId} style:order="1">
      {#if fixed}<svg class="lock" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2.4" /><rect x="5" y="11" width="14" height="10" rx="2" fill="currentColor" /></svg>{/if}{value} °C
    </output>
  </div>
  {#if hint}
    <p id={noteId} class="hint">{hint}</p>
  {:else if reason}
    <p id={noteId} class="visually-hidden">{reason}</p>
  {/if}
</div>

<style>
  /* relative: the hidden reason below (position absolute) stays inside the panel's scrolling body */
  .thermostat { position: relative; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--sp-1) var(--sp-3); }
  .title { margin: 0; font-family: var(--font-head); font-size: var(--fs-0); font-weight: 700; }
  .dial { display: flex; flex: 1 0 auto; align-items: center; justify-content: center; gap: var(--sp-3); }
  .step { padding: 0; width: var(--target); border-radius: 50%; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
  .step svg { width: 1.25rem; height: 1.25rem; }
  .temp { display: inline-flex; align-items: center; justify-content: center; gap: 0.2em; min-width: 5ch; font-family: var(--font-head); font-size: var(--fs-3); font-weight: 700; text-align: center; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .lock { width: 0.55em; height: 0.55em; color: var(--ink-2); }
  .hint { flex-basis: 100%; margin: 0; color: var(--ink-2); }
</style>
