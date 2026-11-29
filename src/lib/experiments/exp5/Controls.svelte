<!-- Experiment 5's things at the bottom of the 3D view: the card THỜI GIAN of the fast forward (Ngày 0 … Ngày 30, the
     day reached marked), TIẾP TỤC TUA NHANH where the fast forward waits for it, and XEM KẾT QUẢ once the ripe fruit
     lies cut on the plate. The card sits here, over the picture, so the days stay in sight while the bottom sheet of
     an upright phone is closed. On a short screen (a phone held sideways) it shows the day reached only, in one row
     with the button, so the plant and the plate stay in sight above them; the heading and every day stay for screen
     readers. A button that comes takes the focus if nothing useful has it; a pressed one that goes
     hands its focus on (TẠM DỪNG, the results' heading, or the sheet's handle). -->
<script lang="ts">
  import { tick } from 'svelte';
  import type TEXT from '$lib/content/exp5';
  import { focusIsFree } from '$lib/core/drag';
  import type { Exp5Lab } from './lab.svelte';

  let { lab }: { lab: Exp5Lab } = $props();
  const app = $derived(lab.text.app as (typeof TEXT)['app']);
  const timeOn = $derived(lab.logic.lapse !== 'idle' && !lab.done);

  /** the first of these that takes the focus (nothing in a closed bottom sheet can) */
  function focusFirst(...els: (HTMLElement | null | undefined)[]) {
    for (const el of els) {
      el?.focus();
      if (el && document.activeElement === el) return;
    }
  }
  const handle = () => document.querySelector<HTMLElement>('[aria-controls="panel-more"]');
  const pause = () => document.querySelector<HTMLElement>('.mid-top button.pause');
  const rest = () => document.querySelector<HTMLElement>('[data-focus-rest]');

  async function go() {
    lab.continueLapse();
    await tick();
    focusFirst(pause(), rest());
  }
  async function results() {
    // on an upright phone the results are in the bottom sheet: it opens to show them
    if (handle()) lab.sheetOpen = true;
    lab.seeResults();
    await tick();
    focusFirst(document.getElementById('e5-finish'), handle(), rest());
  }
  /** a button that comes when the step before it is over takes the focus, if nothing useful has it */
  function grab(el: HTMLElement) {
    void tick().then(() => {
      if (el.isConnected && focusIsFree()) el.focus();
    });
  }
</script>

{#if timeOn}
  <div class="time paper" role="group" aria-labelledby="e5-time">
    <span id="e5-time" class="title">{app.timeTitle}</span>
    <ol>
      {#each lab.days as d (d.name)}
        <li class={d.state} aria-current={d.state === 'active' ? 'step' : undefined}>{d.name}</li>
      {/each}
    </ol>
  </div>
{/if}
{#if lab.canGo}
  <button type="button" class="btn btn-primary" use:grab onclick={go}>{app.keepGoing}</button>
{/if}
{#if lab.cutDone && !lab.done}
  <button type="button" class="btn btn-primary" use:grab onclick={results}>{app.seeResults}</button>
{/if}

<style>
  .time {
    flex-basis: 100%; display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: var(--sp-1) var(--sp-2);
    padding: var(--sp-1) var(--sp-2); border-radius: var(--r-2); max-width: 100%;
  }
  .title { font-family: var(--font-head); font-weight: 700; font-size: var(--fs-0); }
  ol { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.25rem; margin: 0; padding: 0; list-style: none; }
  li {
    padding: 0.1rem 0.45rem; border: 1px dashed rgb(138 118 96 / 0.8); border-radius: var(--r-1);
    font-family: var(--font-head); font-size: var(--fs-0); white-space: nowrap; color: var(--ink-2);
  }
  li.done { border-style: solid; border-color: var(--pine); color: var(--ink); background: rgb(63 125 98 / 0.12); }
  li.active { border: 2px solid var(--ink); color: var(--ink); background: #fffaf0; font-weight: 700; }
  @media (max-height: 30rem) {
    .time { flex-basis: auto; padding: var(--sp-1); }
    .title, li:not(.active) {
      position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden;
      clip: rect(0 0 0 0); clip-path: inset(50%); white-space: nowrap; border: 0;
    }
  }
</style>
