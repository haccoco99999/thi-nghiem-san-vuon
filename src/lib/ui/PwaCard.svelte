<!-- The PWA notices (task 2.6) as a small paper card: "ready offline" after the first visit (it closes by itself after a
     while, but not while the pointer or the focus is on it) and "a new version" with CẬP NHẬT and ĐỂ SAU (it stays
     until answered). It never takes the focus; the text is announced through the page's live region (app.announce),
     and the card is a labelled region, so it can be found with the keyboard. The layout shows it in the bottom corner;
     the experiment screen shows it `inline` with its toasts instead (pwa.host), clear of the tools and the task. -->
<script lang="ts">
  import { fly } from 'svelte/transition';
  import { SHARED } from '$lib/content/shared';
  import { app } from '$lib/core/app.svelte';
  import { reducedMotion } from '$lib/core/motion';
  import { pwa } from '$lib/core/pwa.svelte';

  let { inline = false }: { inline?: boolean } = $props();
  const READY_MS = 12_000;
  const dur = () => (reducedMotion() ? 0 : 220);
  let hold = $state(false);

  $effect(() => {
    if (app.pwa !== 'ready' || hold) return;
    const t = setTimeout(() => pwa.dismiss(), READY_MS);
    return () => clearTimeout(t);
  });
</script>

{#if app.pwa}
  <section
    class="pwa paper"
    class:inline
    aria-labelledby="pwa-text"
    data-pwa={app.pwa}
    transition:fly={{ y: 16, duration: dur() }}
    onpointerenter={() => (hold = true)}
    onpointerleave={() => (hold = false)}
    onfocusin={() => (hold = true)}
    onfocusout={() => (hold = false)}
  >
    <p id="pwa-text">{app.pwa === 'update' ? SHARED.pwa.update : SHARED.pwa.offlineReady}</p>
    <div class="actions">
      {#if app.pwa === 'update'}
        <button type="button" class="btn" onclick={() => pwa.dismiss()}>{SHARED.pwa.later}</button>
        <button type="button" class="btn btn-primary" onclick={() => pwa.accept()}>{SHARED.pwa.updateNow}</button>
      {:else}
        <button type="button" class="btn" onclick={() => pwa.dismiss()}>{SHARED.buttons.close}</button>
      {/if}
    </div>
  </section>
{/if}

<style>
  .pwa {
    position: fixed; z-index: 50; left: calc(var(--sp-3) + var(--safe-l)); bottom: calc(var(--sp-3) + var(--safe-b));
    width: min(26rem, calc(100vw - 2 * var(--sp-3) - var(--safe-l) - var(--safe-r)));
    display: flex; flex-wrap: wrap; align-items: center; gap: var(--sp-2) var(--sp-3);
    padding: var(--sp-2) var(--sp-2) var(--sp-2) var(--sp-4);
    border-left: 0.35rem solid var(--pine); box-shadow: var(--shadow-lift); font-weight: 600; line-height: 1.4;
  }
  .inline { position: static; width: auto; max-width: min(34rem, 100%); pointer-events: auto; }
  p { flex: 1 1 12rem; }
  .actions { flex: none; display: flex; gap: var(--sp-2); margin-left: auto; }
</style>
