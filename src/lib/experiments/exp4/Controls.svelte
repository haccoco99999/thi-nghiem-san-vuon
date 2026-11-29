<!-- Experiment 4's buttons at the bottom of the 3D view: the replay's DỪNG / TIẾP TỤC and XEM LẠI (md.finish.controls)
     once the results have come, and VỀ BÀN QUAN SÁT in the gas view and the results view. A button that takes itself
     away hands its focus on: VỀ BÀN QUAN SÁT to the topic just left (the results' heading once all is done), DỪNG at
     the replay's end to XEM LẠI; in a closed bottom sheet, to the sheet's handle. -->
<script lang="ts">
  import { tick } from 'svelte';
  import type { Exp4Lab } from './lab.svelte';

  let { lab }: { lab: Exp4Lab } = $props();
  const md = $derived(lab.text.md), app = $derived(lab.text.app);
  const [STOP, GO, AGAIN] = $derived(md.finish.controls);
  let stopEl = $state<HTMLButtonElement | null>(null), againEl = $state<HTMLButtonElement | null>(null);

  /** the first of these that takes the focus (nothing in a closed bottom sheet can) */
  function focusFirst(...els: (HTMLElement | null | undefined)[]) {
    for (const el of els) {
      el?.focus();
      if (el && document.activeElement === el) return;
    }
  }
  const heading = () => document.getElementById('e4-finish');
  const handle = () => document.querySelector<HTMLElement>('[aria-controls="panel-more"]');
  const topic = (t: string | null) =>
    document.querySelector<HTMLElement>(`.e4-topics [data-topic="${t}"]`) ?? document.querySelector<HTMLElement>('.e4-topics [data-topic]');

  async function back() {
    const t = lab.logic.topic;
    lab.backToTable();
    await tick();
    focusFirst(lab.done ? heading() : topic(t), handle());
  }
  // (before the DOM update that takes DỪNG away: is the focus on it?)
  $effect.pre(() => {
    if (lab.replaying || !stopEl || document.activeElement !== stopEl) return;
    tick().then(() => focusFirst(againEl, heading(), handle()));
  });
</script>

{#if lab.replaying}
  <button type="button" class="btn" bind:this={stopEl} onclick={() => lab.pauseReplay()}>{lab.paused ? GO : STOP}</button>
{/if}
{#if lab.done && lab.view === 'results'}
  <button type="button" class="btn" bind:this={againEl} onclick={() => lab.replay()}>{AGAIN}</button>
{/if}
{#if lab.view === 'gas' || lab.view === 'results'}
  <button type="button" class="btn btn-primary" onclick={back}>{app.backToTable}</button>
{/if}
