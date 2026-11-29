<!-- The side panel: the current task, the last message (toasts go, these stay), the experiment's own part (controls,
     information, results) and LÀM LẠI THÍ NGHIỆM. On upright phones it is a bottom sheet: closed, it shows the task;
     a tap or an upward swipe on it (or its handle button) opens it, a downward swipe or Escape closes it. -->
<script lang="ts">
  import type { Component } from 'svelte';
  import { SHARED } from '$lib/content/shared';
  import type { Lab } from '$lib/core/lab.svelte';

  let { lab, mode, Panel, el = $bindable(), handle = $bindable(), taskEl = $bindable() }: {
    lab: Lab; mode: 'wide' | 'upright' | 'flow'; Panel: Component<{ lab: any }>; el?: HTMLElement; handle?: HTMLButtonElement;
    taskEl?: HTMLElement;
  } = $props();
  const sheet = $derived(mode === 'upright');
  const closed = $derived(sheet && !lab.sheetOpen);
  const SWIPE = 40;
  let y0 = 0, swiped = false;

  function down(e: PointerEvent) {
    y0 = e.clientY;
    swiped = false;
  }
  function up(e: PointerEvent) {
    const dy = e.clientY - y0;
    if (Math.abs(dy) > SWIPE) {
      lab.sheetOpen = dy < 0;
      swiped = true;
    }
  }
  function toggle() {
    if (swiped) return void (swiped = false);
    lab.sheetOpen = !lab.sheetOpen;
  }
</script>

<aside class="panel paper {mode}" class:sheet class:open={sheet && lab.sheetOpen} aria-label={SHARED.panelLabel} bind:this={el}>
  {#if sheet}
    <button
      bind:this={handle}
      type="button"
      class="handle"
      aria-expanded={lab.sheetOpen}
      aria-controls="panel-more"
      onpointerdown={down}
      onpointerup={up}
      onclick={toggle}
    >
      <span class="grip" aria-hidden="true"></span>
      <span>{lab.sheetOpen ? SHARED.sheet.close : SHARED.sheet.open}</span>
    </button>
  {/if}
  <div class="body">
    <!-- tabindex -1: the focus rests here when the button that had it goes away (LabScreen); focusIsFree() in
         core/drag.ts still counts it as free, so an experiment can move it on to its results -->
    <p class="task" tabindex="-1" data-focus-rest bind:this={taskEl}>{lab.task}</p>
    <div class="more" id="panel-more" hidden={closed}>
      {#if lab.message}<p class="last">{lab.message}</p>{/if}
      <Panel {lab} />
      <button type="button" class="btn reset" onclick={() => { lab.dialog = { kind: 'reset' }; }}>{SHARED.reset.button}</button>
    </div>
  </div>
</aside>

<style>
  .panel { container-type: inline-size; display: flex; flex-direction: column; min-height: 0; border-radius: var(--r-2); }
  .wide { height: 100%; }
  /* positioned, so absolutely positioned things in an experiment's panel (visually hidden text) stay inside the
     scroller instead of making the page taller */
  .body { position: relative; flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: var(--sp-4); display: grid; align-content: start; gap: var(--sp-4); }
  .task { font-weight: 700; font-size: var(--fs-1); line-height: 1.4; max-width: 70ch; }
  .more { display: grid; gap: var(--sp-4); max-width: 70ch; }
  .more[hidden] { display: none; }
  .last { padding: var(--sp-2) var(--sp-3); border-left: 0.3rem solid var(--pine); background: rgb(63 125 98 / 0.08); border-radius: 0 var(--r-1) var(--r-1) 0; }
  .reset { width: 100%; margin-top: var(--sp-2); }

  /* upright phones: a bottom sheet */
  .sheet {
    position: absolute; left: 0; right: 0; bottom: 0; z-index: 4; height: var(--sheet-closed);
    border-radius: var(--r-3) var(--r-3) 0 0; border-bottom: 0; box-shadow: 0 -0.5rem 1.5rem -0.5rem rgb(34 48 60 / 0.45);
  }
  .sheet.open { height: auto; max-height: min(65dvh, calc(100dvh - 4rem)); }
  .sheet .body { padding: 0 var(--sp-4) calc(var(--sp-4) + var(--safe-b)); }
  .sheet:not(.open) .body { overflow: hidden; }
  .sheet:not(.open) .task { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; line-clamp: 3; overflow: hidden; }
  .handle {
    position: static; flex: none; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: var(--sp-1);
    width: 100%; min-height: var(--target); padding: var(--sp-2) var(--sp-3) var(--sp-1); border: 0; border-radius: var(--r-3) var(--r-3) 0 0;
    background: transparent; color: var(--ink-2); font-weight: 600; line-height: 1.25; cursor: pointer; touch-action: none;
  }
  .grip { width: 2.75rem; height: 0.3rem; border-radius: 1rem; background: var(--line); }
  /* closed, a tap anywhere on the sheet opens it */
  .sheet:not(.open) .handle::after { content: ''; position: absolute; inset: 0; z-index: 1; }
</style>
