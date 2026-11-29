<script lang="ts">
  import { onNavigate } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { SHARED } from '$lib/content/shared';
  import TopBar from '$lib/ui/TopBar.svelte';
  import Stage from '$lib/ui/Stage.svelte';
  import LabScreen from '$lib/ui/LabScreen.svelte';
  import type { StageHost } from '$lib/core/stage-host';
  import { reducedMotion } from '$lib/core/motion';
  import { gardenFraming, spotFraming } from '$lib/world/rig';

  let { data } = $props();
  // the experiments still to be built (Phase 3) show their spot of the garden only
  let host: StageHost | null = $state(null);
  let bar: HTMLElement | undefined = $state();

  function arrive(h: StageHost) {
    const handles = h.handles;
    if (handles) handles.flagMode = { up: false, t0: reducedMotion() ? -1 : h.now() + 0.2 };
    h.invalidate(true);
    h.go(spotFraming(data.n), 'crane');
  }
  onNavigate((nav) => {
    const h = host;
    if (data.mod || !h || h.status !== 'ready' || !h.handles || nav.to?.route.id !== '/') return;
    h.handles.flagMode = { up: true, t0: reducedMotion() ? -9 : h.now() + 0.3 };
    h.invalidate(true);
    return h.go(gardenFraming, 'craneOut');
  });
</script>

<svelte:head>
  <title>{SHARED.pageTitle(data.card.title)}</title>
  <meta name="description" content="{data.card.title} ({data.card.subtitle}). {SHARED.home.note}" />
</svelte:head>

{#if data.mod}
  {#key data.n}
    <LabScreen mod={data.mod} />
  {/key}
{:else}
  <div class="lab">
    <div class="bar" bind:this={bar}><TopBar title={data.card.title} /></div>
    <main id="noi-dung">
      <h2 class="visually-hidden">{data.card.subtitle}</h2>
      {#if data.failed}
        <div class="cover">
          <div class="card paper" role="alert">
            <p>{SHARED.errors.chunk}</p>
            <a class="btn btn-primary" href={resolve('/')}>{SHARED.errors.no3dButton}</a>
          </div>
        </div>
      {:else}
        {#key data.n}
          <Stage bind:host options={{ framing: gardenFraming, occluders: () => [bar] }} onready={arrive} />
        {/key}
      {/if}
    </main>
  </div>
{/if}

<style>
  .lab { position: fixed; inset: 0; overflow: hidden; }
  .bar { position: absolute; inset: 0 0 auto 0; z-index: 2; }
  main { position: absolute; inset: 0; }
  .cover { position: absolute; inset: 0; display: grid; place-items: center; padding: var(--sp-4); background: #edd1b6; }
  .card { max-width: min(32rem, 100%); padding: var(--sp-5); display: grid; gap: var(--sp-3); justify-items: start; }
</style>
