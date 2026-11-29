<!-- The app shell: fonts, the live regions for screen readers, and the PWA card (offline ready, new version). -->
<script lang="ts">
  import '../app.css';
  import { onMount } from 'svelte';
  import { beforeNavigate } from '$app/navigation';
  import { FONT_CSS, FONT_PRELOAD } from '$lib/fonts';
  import { app } from '$lib/core/app.svelte';
  import { pwa } from '$lib/core/pwa.svelte';
  import PwaCard from '$lib/ui/PwaCard.svelte';

  let { children } = $props();
  onMount(() => {
    app.init();
    pwa.start();
  });
  // another tab moved to a newer version and this page's own files left the cache: load the next page in full
  beforeNavigate(({ to, cancel, willUnload }) => {
    if (!pwa.stale || willUnload || !to?.url) return;
    cancel();
    location.href = to.url.href;
  });
</script>

<svelte:head>
  {#each FONT_PRELOAD as href (href)}
    <link rel="preload" as="font" type="font/woff2" crossorigin="anonymous" {href} />
  {/each}
  {@html `<style>${FONT_CSS}</style>`}
</svelte:head>

{@render children()}

{#if !pwa.hosted}<PwaCard />{/if}

<div class="visually-hidden" role="status" aria-live="polite" aria-atomic="true">{app.polite}</div>
<div class="visually-hidden" role="alert" aria-live="assertive" aria-atomic="true">{app.assertive}</div>
