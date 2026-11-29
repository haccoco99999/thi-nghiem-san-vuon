<!-- The 3D stage of a page. The canvas is hidden from assistive technology (what it shows is told in words on the page);
     a paper card stands in for it in every state but "ready": loading, no WebGL, a lost context, an error.
     The 3D code is loaded with import() once the page has painted. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { resolve } from '$app/paths';
  import { SHARED } from '$lib/content/shared';
  import type { HostOptions, StageHost, StageStatus } from '$lib/core/stage-host';

  let {
    options,
    onready,
    host = $bindable(null),
  }: { options: Omit<HostOptions, 'container' | 'onStatus'>; onready?: (h: StageHost) => void; host?: StageHost | null } = $props();
  const E = SHARED.errors;
  let el: HTMLDivElement;
  let status: StageStatus = $state('loading');

  onMount(() => {
    let h: StageHost | null = null, gone = false, readyOnce = false;
    import('$lib/core/stage-host')
      .then((m) => {
        if (gone) return;
        h = m.createStageHost({
          ...options,
          container: el,
          onStatus: (s) => {
            status = s;
            if (s === 'ready' && !readyOnce && h) { readyOnce = true; onready?.(h); }
          },
        });
        host = h;
        if (import.meta.env.DEV) (window as any).__stage = h;
        h.start();
      })
      .catch((e) => {
        console.error(e);
        status = 'error-chunk';
        el.dataset.stageStatus = status;
      });
    return () => {
      gone = true;
      h?.destroy();
      host = null;
      // the debugging handle would keep the whole page it was on
      if (import.meta.env.DEV && h && (window as any).__stage === h) delete (window as any).__stage;
    };
  });
</script>

<div class="stage" bind:this={el}></div>
{#if status !== 'ready'}
  <div class="cover">
    {#if status === 'loading'}
      <p class="card paper loading" role="status"><span class="spinner" aria-hidden="true"></span>{SHARED.loading}</p>
    {:else if status === 'no-webgl'}
      <div class="card paper" role="alert">
        <h2 class="heading">{E.no3dTitle}</h2>
        <p>{E.no3dText}</p>
        <a class="btn btn-primary" href={resolve('/')}>{E.no3dButton}</a>
      </div>
    {:else if status === 'lost' || status === 'error-open'}
      <div class="card paper" role="alert">
        <p>{status === 'lost' ? E.contextLost : E.open}</p>
        <button class="btn btn-primary" type="button" onclick={() => host?.retry()}>{SHARED.reset.button}</button>
      </div>
    {:else}
      <div class="card paper" role="alert"><p>{E.chunk}</p></div>
    {/if}
  </div>
{/if}

<style>
  .stage { position: absolute; inset: 0; overflow: hidden; background: #edd1b6; }
  .cover { position: absolute; inset: 0; display: grid; place-items: center; padding: var(--sp-4); pointer-events: none; }
  .card { pointer-events: auto; max-width: min(32rem, 100%); padding: var(--sp-5); display: grid; gap: var(--sp-3); justify-items: start; }
  .card p, .card h2 { margin: 0; }
  .card h2 { font-size: var(--fs-2); }
  .loading { display: flex; align-items: center; gap: var(--sp-3); font-weight: 700; }
  .spinner { width: 1.4em; height: 1.4em; border-radius: 50%; border: 3px solid var(--paper-3); border-top-color: var(--coral-dark); animation: spin 0.9s linear infinite; flex: none; }
  @keyframes spin { to { transform: rotate(1turn); } }
  @media (prefers-reduced-motion: reduce) { .spinner { animation-duration: 2.4s; } }
</style>
