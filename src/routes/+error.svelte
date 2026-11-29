<!-- Any address the site does not have, and an experiment number it does not know: a paper card with the way home.
     On GitHub Pages an unknown address gets 404.html, which starts the app here. -->
<script lang="ts">
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import { SHARED } from '$lib/content/shared';

  // never the error's own message: SvelteKit's are English (vite preview answers an unknown experiment number with its
  // "Not Found", as the prerendered route is not on its server). A failed load is most likely a lost connection.
  const text = $derived(
    page.status >= 500 ? SHARED.errors.chunk : page.route.id === '/thi-nghiem/[n]' ? SHARED.errors.noExperiment : SHARED.errors.notFound,
  );
</script>

<svelte:head><title>{SHARED.pageTitle(text.replace(/\.$/, ''))}</title></svelte:head>

<main id="noi-dung" class="cover">
  <div class="card paper">
    <h1>{text}</h1>
    <a class="btn btn-primary" href={resolve('/')}>{SHARED.errors.no3dButton}</a>
  </div>
</main>

<style>
  .cover { min-height: 100svh; display: grid; place-items: center; padding: var(--sp-4); background: #edd1b6; }
  .card { max-width: min(32rem, 100%); padding: var(--sp-5); display: grid; gap: var(--sp-4); justify-items: start; }
  h1 { font-size: var(--fs-2); line-height: 1.35; }
</style>
