<!-- Short messages as soft paper toasts (never red). They are announced through the page's live region (app.announce),
     so the list itself is not live; a toast stays while the pointer or the focus is on it, and has a close button. -->
<script lang="ts">
  import { fly } from 'svelte/transition';
  import { SHARED } from '$lib/content/shared';
  import { reducedMotion } from '$lib/core/motion';
  import type { Lab } from '$lib/core/lab.svelte';

  let { lab }: { lab: Lab } = $props();
  const dur = () => (reducedMotion() ? 0 : 220);
</script>

{#if lab.toasts.length}
  <ul class="toasts">
    {#each lab.toasts as t (t.id)}
      <li
        class="toast paper"
        transition:fly={{ y: 16, duration: dur() }}
        onpointerenter={() => lab.holdToast(t.id, true)}
        onpointerleave={() => lab.holdToast(t.id, false)}
        onfocusin={() => lab.holdToast(t.id, true)}
        onfocusout={() => lab.holdToast(t.id, false)}
      >
        <p>{t.text}</p>
        <button type="button" class="close" aria-label={SHARED.toastClose} onclick={() => lab.dismiss(t.id)}>
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" /></svg>
        </button>
      </li>
    {/each}
  </ul>
{/if}

<style>
  .toasts { list-style: none; margin: 0; padding: 0; display: grid; gap: var(--sp-2); justify-items: center; }
  .toast {
    pointer-events: auto; display: flex; align-items: center; gap: var(--sp-2); max-width: min(34rem, 100%);
    padding: var(--sp-2) var(--sp-2) var(--sp-2) var(--sp-4); border-left: 0.35rem solid var(--pine); box-shadow: var(--shadow-lift);
    font-weight: 600; line-height: 1.4;
  }
  .toast p { flex: 1 1 auto; min-width: 0; }
  .close {
    flex: none; display: grid; place-items: center; width: var(--target); height: var(--target); padding: 0; border: 0;
    border-radius: 50%; background: transparent; color: var(--ink); cursor: pointer;
  }
  .close:hover { background: var(--paper-3); }
  .close svg { width: 1.25rem; height: 1.25rem; }
</style>
