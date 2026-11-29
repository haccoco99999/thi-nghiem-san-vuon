<!-- The lab screen shared by the eight experiments (SHARED INTERFACE): top bar and progress, KHAY DỤNG CỤ, the 3D view
     with the zone buttons laid over it, the caption, toasts, the side panel and the dialogs. Three layouts:
     - wide (landscape screens): the 3D view fills the screen; the tray on the left, the panel on the right;
     - upright (phones held upright): the 3D view on top, the tray as a strip below it, the panel as a bottom sheet;
     - flow (anything small or zoomed in, down to 320 px wide or 640 x 360 at 200 %): one scrolling column.
     The DOM order (top, tray, scene, messages, panel) is the focus order in all three. -->
<script lang="ts">
  import { onMount, tick, untrack } from 'svelte';
  import { onNavigate } from '$app/navigation';
  import { SHARED, fmt } from '$lib/content/shared';
  import type { ExperimentModule } from '$lib/core/lab.svelte';
  import type { StageHost } from '$lib/core/stage-host';
  import { reducedMotion } from '$lib/core/motion';
  import { app } from '$lib/core/app.svelte';
  import * as audio from '$lib/core/audio';
  import { labHooks } from '$lib/core/test-hooks';
  import { gardenFraming } from '$lib/world/rig';
  import { focusIsFree, focusItem } from '$lib/core/drag';
  import TopBar from './TopBar.svelte';
  import Stage from './Stage.svelte';
  import Tray from './Tray.svelte';
  import DropZones from './DropZones.svelte';
  import SidePanel from './SidePanel.svelte';
  import ProgressSteps from './ProgressSteps.svelte';
  import Toasts from './Toasts.svelte';
  import PwaCard from './PwaCard.svelte';
  import { pwa } from '$lib/core/pwa.svelte';
  import Dialog from './Dialog.svelte';

  let { mod }: { mod: ExperimentModule } = $props();
  // one lab per screen: the page puts the screen in a {#key} block, so another experiment gets a new one
  const lab = untrack(() => mod.create());
  type Mode = 'wide' | 'upright' | 'flow';
  const WIDE = '(min-aspect-ratio: 1001/1000) and (min-width: 48em) and (min-height: 22em)';
  const UPRIGHT = '(max-aspect-ratio: 1/1) and (min-height: 30em)';
  /** a step of the full progress row needs about this much room (rem) */
  const STEP_REM = 9;
  let host: StageHost | null = $state(null);
  let mode = $state<Mode>('wide');
  let fullSteps = $state(true);
  /** the short title "THÍ NGHIỆM n" where height is scarce (upright phones, phones held sideways) */
  let shortTitle = $state(false);
  let topEl = $state<HTMLElement>(), trayEl = $state<HTMLElement>(), panelEl = $state<HTMLElement>(), handleEl = $state<HTMLButtonElement>();
  let midTopEl = $state<HTMLElement>(), controlsEl = $state<HTMLElement>(), mainEl = $state<HTMLElement>();
  let pauseEl = $state<HTMLButtonElement>(), taskEl = $state<HTMLElement>();
  /** what lies over the 3D view, which the names of the places keep clear of */
  const covers = () => [
    topEl, trayEl, panelEl, ...(midTopEl?.children ?? []), ...(controlsEl?.children ?? []),
    ...(mainEl?.querySelectorAll('[data-cover]') ?? []),
  ];
  const Info = $derived(mod.Info);
  const Panel = $derived(mod.Panel);
  const Overlay = $derived(mod.Overlay);
  const Controls = $derived(mod.Controls);
  const dlg = $derived(lab.dialog);

  function measure() {
    mode = matchMedia(WIDE).matches ? 'wide' : matchMedia(UPRIGHT).matches ? 'upright' : 'flow';
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    fullSteps = mode === 'wide' && innerHeight >= 30 * rem && innerWidth >= (lab.stepNames.length * STEP_REM + 8) * rem;
    shortTitle = mode === 'upright' || (mode === 'wide' && innerHeight < 30 * rem);
  }
  /** the camera frames what the bars and panels leave free; they change size with the layout and the sheet */
  let layoutRaf = 0;
  function relayout() {
    cancelAnimationFrame(layoutRaf);
    layoutRaf = requestAnimationFrame(() => host?.layout());
  }

  // the camera starts on the whole garden and cranes down to the experiment's table; the flags fold away on the way
  function ready(h: StageHost) {
    lab.attach(h);
    const handles = h.handles;
    if (handles) handles.flagMode = { up: false, t0: reducedMotion() ? -1 : h.now() + 0.2 };
    h.invalidate(true);
    h.go(lab.framing(), 'crane');
  }
  // going home: the camera pulls back up over the garden and the flags pop up again before the page changes
  onNavigate((nav) => {
    const h = host;
    if (!h || h.status !== 'ready' || !h.handles || nav.to?.route.id !== '/') return;
    h.handles.flagMode = { up: true, t0: reducedMotion() ? -9 : h.now() + 0.3 };
    h.invalidate(true);
    return h.go(gardenFraming, 'craneOut');
  });

  // Escape: a drag (drag.ts) and an open dialog (the browser) come first; then the picked card, then the sheet
  function onkey(e: KeyboardEvent) {
    if (e.key !== 'Escape' || e.defaultPrevented || lab.dialog) return;
    if (lab.picked) {
      const id = lab.picked;
      lab.unpick();
      focusItem(id);
      e.preventDefault();
    } else if (mode === 'upright' && lab.sheetOpen) {
      lab.sheetOpen = false;
      handleEl?.focus();
      e.preventDefault();
    }
  }
  async function cancelPick() {
    const id = lab.picked;
    lab.unpick();
    await tick();
    if (id) focusItem(id);
  }

  // the PWA card shows with the toasts here, never over the tools or the task
  onMount(() => pwa.host());
  // any press (a tool, the scene, a button) holds the refinement of the still until it is let go, so what answers it
  // is drawn at once, never after a refining pass
  const press = (e: PointerEvent) => { if (e.isPrimary) lab.host?.hold(true); };
  const release = (e: Event) => { if (!(e instanceof PointerEvent) || e.isPrimary) lab.host?.hold(false); };
  onMount(() => {
    measure();
    const mqs = [matchMedia(WIDE), matchMedia(UPRIGHT)];
    for (const m of mqs) m.addEventListener('change', measure);
    addEventListener('resize', measure);
    addEventListener('keydown', onkey);
    addEventListener('pointerdown', press, true);
    addEventListener('pointerup', release, true);
    addEventListener('pointercancel', release, true);
    addEventListener('blur', release);
    const ro = new ResizeObserver(relayout);
    for (const el of [topEl, trayEl, panelEl]) if (el) ro.observe(el);
    // the sound: the bed under the experiment, the effects once the student has clicked or pressed a key
    audio.enter();
    const w = window as any;
    // the sound outlives the screen, so its counts stay readable at home (the leftover check)
    if (w.__testHooks) {
      w.__labHooks = labHooks(lab, () => host);
      w.__audioStats = audio.stats;
    }
    return () => {
      for (const m of mqs) m.removeEventListener('change', measure);
      removeEventListener('resize', measure);
      removeEventListener('keydown', onkey);
      removeEventListener('pointerdown', press, true);
      removeEventListener('pointerup', release, true);
      removeEventListener('pointercancel', release, true);
      removeEventListener('blur', release);
      ro.disconnect();
      cancelAnimationFrame(layoutRaf);
      lab.destroy();
      audio.leave();
      delete w.__labHooks;
    };
  });
  $effect(() => {
    void app.sound;
    audio.update();
  });
  $effect(() => {
    void mode;
    void lab.sheetOpen;
    relayout();
  });
  // upright phones: a long sequence (the days of an experiment) is there to be watched, so the sheet closes as it
  // starts; the focus, if it was in the sheet (its start button), goes to the sheet's handle
  $effect(() => {
    if (!lab.long || mode !== 'upright') return;
    untrack(() => {
      if (!lab.sheetOpen) return;
      const inside = !!panelEl?.contains(document.activeElement);
      lab.sheetOpen = false;
      if (inside) handleEl?.focus();
    });
  });
  // TẠM DỪNG goes away when the long sequence ends; if it had the focus, the focus goes to the task (which now says
  // what to do next), or to the sheet's handle while the sheet is closed, instead of falling to the page
  $effect.pre(() => {
    if (lab.long) return;
    untrack(() => {
      if (!pauseEl || document.activeElement !== pauseEl) return;
      tick().then(() => {
        if (focusIsFree()) (mode === 'upright' && !lab.sheetOpen ? handleEl : taskEl)?.focus();
      });
    });
  });
</script>

<div class="lab {mode}" class:short={shortTitle}>
  <div class="top" bind:this={topEl}>
    <TopBar title={(lab.text.app?.titlePrefix ?? '') + lab.text.md.title} short={shortTitle ? fmt(SHARED.shortTitle, lab.n) : undefined} onhelp={() => { lab.dialog = { kind: 'help' }; }} />
    <ProgressSteps {lab} compact={!fullSteps} />
  </div>

  <div class="tray-cell"><Tray {lab} strip={mode !== 'wide'} bind:el={trayEl} /></div>

  <main id="noi-dung" data-over-stage bind:this={mainEl}>
    <Stage bind:host options={{ framing: gardenFraming, occluders: () => [topEl, trayEl, panelEl], onBuild: (ctx) => lab.onBuild(ctx) }} onready={ready} />
    {#if Overlay}<Overlay {lab} {host} {covers} />{/if}
    <DropZones {lab} {host} {covers} />
    <section class="visually-hidden" aria-labelledby="scene-heading">
      <h2 id="scene-heading">{SHARED.sceneHeading}</h2>
      <p>{lab.scene}</p>
    </section>
  </main>

  <div class="mid" data-over-stage>
    <div class="mid-top" bind:this={midTopEl}>
      {#if lab.caption}<p class="caption paper heading">{lab.caption}</p>{/if}
      {#if lab.long}
        <button type="button" class="btn pause" bind:this={pauseEl} onclick={() => lab.togglePause()}>
          {lab.paused ? SHARED.sequence.resume : SHARED.sequence.pause}
        </button>
      {/if}
      {#if lab.picked}
        <div class="picked paper" class:chip={shortTitle}>
          {#if shortTitle}
            <!-- a phone (upright or held sideways) has little room over its 3D view, and the note must not hide the
                 places: the card's name only, in one row with its button (the whole sentence is announced as the card
                 is picked) -->
            <strong><span class="visually-hidden">{fmt(SHARED.pick.picked, lab.label(lab.picked))}</span><span aria-hidden="true">{lab.label(lab.picked)}</span></strong>
          {:else}
            <p>{fmt(SHARED.pick.picked, lab.label(lab.picked))}</p>
          {/if}
          <button type="button" class="btn" onclick={cancelPick}>{SHARED.pick.cancel}</button>
        </div>
      {/if}
    </div>
    <!-- while a card is picked or dragged the toasts and the PWA card step aside, so they never cover a place it can go
         (the last message stays in the side panel) -->
    <div class="mid-bottom">
      <div class="toast-cell" class:aside={!!(lab.picked || lab.dragging)}><PwaCard inline /><Toasts {lab} /></div>
      {#if Controls}<div class="controls" bind:this={controlsEl}><Controls {lab} /></div>{/if}
    </div>
  </div>

  <div class="side-cell"><SidePanel {lab} {mode} {Panel} bind:el={panelEl} bind:handle={handleEl} bind:taskEl /></div>

  <Dialog open={dlg?.kind === 'help'} title={SHARED.topBar.help} onclose={() => (lab.dialog = null)}>
    <ol class="help">
      {#each lab.help as line, i (i)}<li>{line}</li>{/each}
    </ol>
    {#snippet actions()}
      <button type="button" class="btn btn-primary" onclick={() => (lab.dialog = null)}>{SHARED.buttons.understood}</button>
    {/snippet}
  </Dialog>
  <Dialog
    open={dlg?.kind === 'reset'}
    title={SHARED.reset.button}
    onclose={() => (lab.dialog = null)}
    returnTo={() => (mode === 'upright' ? handleEl : null)}
  >
    <p>{SHARED.reset.confirm}</p>
    {#snippet actions()}
      <button type="button" class="btn" data-initial onclick={() => (lab.dialog = null)}>{SHARED.reset.no}</button>
      <button type="button" class="btn btn-primary" onclick={() => lab.reset()}>{SHARED.reset.yes}</button>
    {/snippet}
  </Dialog>
  {#if Info}
    <Dialog open={dlg?.kind === 'info'} title={dlg?.kind === 'info' ? lab.infoTitle(dlg.id) : ''} onclose={() => (lab.dialog = null)}>
      {#if dlg?.kind === 'info'}<Info {lab} id={dlg.id} />{/if}
      {#snippet actions()}
        <button type="button" class="btn btn-primary" onclick={() => (lab.dialog = null)}>{SHARED.buttons.close}</button>
      {/snippet}
    </Dialog>
  {/if}
</div>

<style>
  .lab { --sheet-closed: calc(8.75rem + var(--safe-b)); --edge: var(--sp-3); }
  .top, .tray-cell, .mid, .side-cell { position: relative; z-index: 1; min-width: 0; min-height: 0; }
  main { z-index: 0; }
  .mid { display: flex; flex-direction: column; justify-content: space-between; align-items: center; gap: var(--sp-3); padding: var(--sp-3); pointer-events: none; }
  .mid-top { display: grid; justify-items: center; gap: var(--sp-2); }
  .mid :global(button), .mid :global(.paper) { pointer-events: auto; }
  .caption { padding: var(--sp-2) var(--sp-5); font-size: var(--fs-caption); line-height: 1.1; letter-spacing: 0.04em; text-align: center; box-shadow: var(--shadow-lift); }
  .picked { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: var(--sp-2) var(--sp-3); padding: var(--sp-2) var(--sp-2) var(--sp-2) var(--sp-4); font-weight: 700; box-shadow: var(--shadow-lift); max-width: 34rem; }
  .picked p { flex: 1 1 12rem; }
  .picked .btn { flex: none; }
  .picked.chip { flex-wrap: nowrap; padding: var(--sp-1) var(--sp-1) var(--sp-1) var(--sp-3); }
  .chip strong { min-width: 0; }
  .pause { box-shadow: var(--shadow-lift); }
  .mid-bottom { width: 100%; display: grid; gap: var(--sp-2); justify-items: center; }
  .toast-cell { width: 100%; display: grid; gap: var(--sp-2); justify-items: center; }
  .controls { display: flex; flex-wrap: wrap; justify-content: center; gap: var(--sp-2); }
  .controls:empty { display: none; }
  .toast-cell.aside { visibility: hidden; }
  .toast-cell.aside :global(*) { pointer-events: none; }
  /* little room over the 3D view of a phone (upright or held sideways): only the newest toast */
  .short .toast-cell :global(.toast:not(:last-child)) { display: none; }
  .help { display: grid; gap: var(--sp-2); padding-left: 1.5em; }

  /* wide: everything over a full-screen 3D view */
  .wide {
    position: fixed; inset: 0; overflow: hidden; display: grid;
    grid-template-columns: clamp(10rem, 16vw, 13rem) minmax(0, 1fr) clamp(17rem, 28vw, 23rem);
    grid-template-rows: auto minmax(0, 1fr); gap: var(--sp-3);
    padding: 0 calc(var(--edge) + var(--safe-r)) calc(var(--edge) + var(--safe-b)) calc(var(--edge) + var(--safe-l));
  }
  .wide main { position: absolute; inset: 0; }
  .wide .top { grid-column: 1 / -1; margin: 0 calc(-1 * (var(--edge) + var(--safe-r))) 0 calc(-1 * (var(--edge) + var(--safe-l))); }
  .wide .tray-cell { grid-column: 1; grid-row: 2; }
  .wide .mid { grid-column: 2; grid-row: 2; padding: 0; }
  .wide .side-cell { grid-column: 3; grid-row: 2; }

  /* upright: the 3D view on top, the strip below it, the bottom sheet under that */
  .upright {
    position: fixed; inset: 0; overflow: hidden; display: grid; grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto minmax(0, 1fr) auto var(--sheet-closed);
  }
  .upright .top { grid-row: 1; grid-column: 1; }
  .upright main { grid-row: 1 / 3; grid-column: 1; position: relative; }
  .upright .mid { grid-row: 2; grid-column: 1; }
  .upright .tray-cell { grid-row: 3; grid-column: 1; }
  .upright .side-cell { grid-row: 4; grid-column: 1; }

  /* flow: one scrolling column, the 3D view a band in it */
  .flow { position: relative; display: grid; grid-template-columns: minmax(0, 1fr); padding-bottom: var(--safe-b); }
  .flow .top { grid-row: 1; grid-column: 1; }
  .flow .tray-cell { grid-row: 2; grid-column: 1; padding: var(--sp-2) var(--sp-2) 0; }
  .flow main { grid-row: 3; grid-column: 1; position: relative; height: clamp(12rem, 62svh, 36rem); margin-top: var(--sp-2); }
  .flow .mid { grid-row: 3; grid-column: 1; margin-top: var(--sp-2); }
  .flow .side-cell { grid-row: 4; grid-column: 1; padding: var(--sp-3) var(--sp-2) var(--sp-3); }
</style>
