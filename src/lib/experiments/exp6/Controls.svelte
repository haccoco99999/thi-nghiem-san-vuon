<!-- Experiment 6's button at the bottom of the 3D view: QUAY LẠI QUAN SÁT 4 CHẬU (md.back; app.backSome when fewer
     pots are used) while the camera is close to one pot. The pot's own button over the 3D view goes away as the
     camera comes close, so the focus it had comes here; going back, it returns to that pot's button. When NGÀY 14
     takes away what had the focus (a card of the setting up, as HẠT, RỄ, THÂN, LÁ take the tray's place; the places
     of a card picked then; the magnifier's close-up), the focus goes to the first new card. -->
<script lang="ts">
  import { tick, untrack } from 'svelte';
  import { focusIsFree } from '$lib/core/drag';
  import { backText, type Exp6Lab } from './lab.svelte';

  let { lab }: { lab: Exp6Lab } = $props();
  let backEl = $state<HTMLButtonElement | null>(null);
  const words = $derived(backText(lab.used.length).replace(/^←\s*/, ''));

  /** the first of these that takes the focus (nothing in a closed bottom sheet can) */
  function focusFirst(...els: (HTMLElement | null | undefined)[]) {
    for (const el of els) {
      el?.focus();
      if (el && document.activeElement === el) return;
    }
  }
  const handle = () => document.querySelector<HTMLElement>('[aria-controls="panel-more"]');
  const task = () => document.querySelector<HTMLElement>('.panel .task');
  const hotspot = (i: number | null) => (i === null ? null : document.querySelector<HTMLElement>(`[data-hotspot="zoom${i}"]`));

  async function back() {
    const i = lab.zoomed;
    lab.back();
    await tick();
    focusFirst(hotspot(i), task(), handle());
  }
  $effect(() => {
    if (lab.zoomed === null || !backEl) return;
    if (focusIsFree()) backEl.focus();
  });
  // NGÀY 14 takes things away: the cards of the setting up, the places of a card picked then, the magnifier's close-up,
  // the note of the picked card. The tray may update its DOM before this component's effects run, so what last took
  // the focus is recorded as it happens; when NGÀY 14 has taken it away and the focus fell to the page, it goes to the
  // first new card.
  let last: Element | null = null;
  $effect(() => {
    const onFocus = (e: FocusEvent) => {
      last = e.target instanceof Element ? e.target : null;
    };
    document.addEventListener('focusin', onFocus);
    return () => document.removeEventListener('focusin', onFocus);
  });
  let wasFormed = false;
  $effect(() => {
    const formed = lab.formed;
    if (formed === wasFormed) return;
    wasFormed = formed;
    if (!formed) return;
    untrack(() =>
      tick().then(() => {
        if (last && !last.isConnected && focusIsFree()) document.querySelector<HTMLElement>('[data-card]')?.focus();
        last = null;
      })
    );
  });
</script>

{#if lab.zoomed !== null}
  <button type="button" class="btn btn-primary" bind:this={backEl} onclick={back}><span aria-hidden="true">←</span> {words}</button>
{/if}
