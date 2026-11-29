<!-- Experiment 7's buttons at the bottom of the 3D view: ▶ TIẾP TỤC once the fertilization card has played, ▶ CHUYỂN
     SANG GIAI ĐOẠN NỞ once the eggs are laid, and with the pupa [ MẶT CẮT 3D ] and ▶ TUA NHANH THỜI GIAN VŨ HÓA (locked,
     with its reason, until the cut has been shown). A button that takes itself away hands its focus on: TIẾP TỤC to the
     female's card (she goes onto the leaf next), CHUYỂN SANG GIAI ĐOẠN NỞ to the leaf's card (the caterpillar is fed
     next), MẶT CẮT 3D to TUA NHANH, TUA NHANH to TẠM DỪNG; failing those, to the sheet's handle or the task. -->
<script lang="ts">
  import { tick } from 'svelte';
  import type TEXT from '$lib/content/exp7';
  import type { Exp7Lab } from './lab.svelte';

  let { lab }: { lab: Exp7Lab } = $props();
  const md = $derived(lab.text.md as (typeof TEXT)['md']);
  const s = $derived(lab.logic);
  const showGo = $derived(s.fertilized && !s.continued && !lab.long);
  const showHatch = $derived(lab.layDone && !s.hatching);
  const showCut = $derived(s.pupaFormed && !s.cutaway);
  const showEmerge = $derived(s.pupaFormed && !s.metamorphosis);
  const locked = $derived(!s.cutawayObserved);
  let emergeEl = $state<HTMLButtonElement | null>(null);

  /** the first of these that takes the focus (nothing in a closed bottom sheet can) */
  function focusFirst(...els: (HTMLElement | null | undefined)[]) {
    for (const el of els) {
      el?.focus();
      if (el && document.activeElement === el) return;
    }
  }
  const q = (sel: string) => document.querySelector<HTMLElement>(sel);
  const card = (id: string) => q(`[data-card="${id}"]`);
  const rest = () => [q('[aria-controls="panel-more"]'), q('[data-focus-rest]')];

  async function goOn() {
    lab.goOn();
    await tick();
    focusFirst(card('female'), ...rest());
  }
  async function hatch() {
    const was = s.hatching;
    lab.hatch();
    if (was === lab.logic.hatching) return;
    await tick();
    focusFirst(card('leaf'), ...rest());
  }
  async function cut() {
    lab.cut();
    await tick();
    focusFirst(emergeEl, ...rest());
  }
  async function emerge() {
    lab.emerge();
    if (!lab.long) return;
    await tick();
    focusFirst(q('.mid-top .pause'), ...rest());
  }
</script>

{#if showGo}
  <button type="button" class="btn btn-primary" onclick={goOn}>{md.buttons.go}</button>
{/if}
{#if showHatch}
  <button type="button" class="btn btn-primary" onclick={hatch}>{md.buttons.hatch}</button>
{/if}
{#if showCut}
  <button type="button" class="btn btn-primary" onclick={cut}>{md.buttons.cut}</button>
{/if}
{#if showEmerge}
  <button
    type="button"
    class="btn"
    class:btn-primary={!locked}
    class:locked
    bind:this={emergeEl}
    aria-disabled={locked ? 'true' : undefined}
    aria-describedby={locked ? 'e7-emerge-locked' : undefined}
    onclick={emerge}
  >{md.buttons.emerge}</button>
  {#if locked}<span id="e7-emerge-locked" class="visually-hidden">{md.msg.locked}</span>{/if}
{/if}

<style>
  .locked { opacity: 0.75; cursor: not-allowed; }
</style>
