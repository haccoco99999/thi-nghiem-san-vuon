<!-- A round icon button (or link) with its accessible name, and a tooltip with the same words shown on hover and on
     keyboard focus. The tooltip can be hovered and closes with Escape (WCAG 1.4.13). -->
<script lang="ts">
  import type { Snippet } from 'svelte';

  let { label, href, onclick, tip = 'below', children }: {
    label: string; href?: string; onclick?: (e: MouseEvent) => void; tip?: 'below' | 'above' | 'start' | 'end'; children: Snippet;
  } = $props();
  let hidden = $state(false);

  function onkeydown(e: KeyboardEvent) {
    if (e.key === 'Escape' && !hidden) { hidden = true; e.stopPropagation(); }
  }
  const reset = () => (hidden = false);
</script>

<span class="wrap" class:hidden>
  {#if href}
    <a class="icon-btn" {href} aria-label={label} {onkeydown} onblur={reset} onpointerleave={reset}>{@render children()}</a>
  {:else}
    <button type="button" class="icon-btn" aria-label={label} {onclick} {onkeydown} onblur={reset} onpointerleave={reset}>{@render children()}</button>
  {/if}
  <span class="tip {tip}" aria-hidden="true">{label}</span>
</span>

<style>
  .wrap { position: relative; display: inline-flex; }
  .tip {
    position: absolute; z-index: 30; left: 50%; top: 100%; translate: -50% 0; margin-top: 0; padding: 0.3em 0.7em;
    border-radius: var(--r-1); background: var(--ink); color: var(--paper); font-size: var(--fs-0); font-weight: 700; line-height: 1.3;
    white-space: nowrap; pointer-events: auto; opacity: 0; visibility: hidden; transition: opacity 120ms;
  }
  .tip.above { top: auto; bottom: 100%; }
  .tip.start { left: 0; translate: 0 0; }
  .tip.end { left: auto; right: 0; translate: 0 0; }
  /* a transparent bridge so the pointer can move from the button onto the tooltip */
  .tip::before { content: ''; position: absolute; left: 0; right: 0; top: -0.5rem; height: 0.5rem; }
  .tip.above::before { top: auto; bottom: -0.5rem; }
  .tip:not(.above) { margin-top: 0.5rem; }
  .tip.above { margin-bottom: 0.5rem; }
  @media (hover: hover) {
    .wrap:hover .tip { opacity: 1; visibility: visible; }
  }
  .wrap:has(:focus-visible) .tip { opacity: 1; visibility: visible; }
  .wrap.hidden .tip { opacity: 0; visibility: hidden; }
</style>
