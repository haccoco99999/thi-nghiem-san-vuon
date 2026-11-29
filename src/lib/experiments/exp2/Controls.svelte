<!-- Experiment 2's buttons at the bottom of the 3D view: away from the table (the close-up of a leaf, the soil cut
     open, all the flows at once) the name of what is shown and VỀ BÀN QUAN SÁT. -->
<script lang="ts">
  import type TEXT from '$lib/content/exp2';
  import type { Exp2Lab } from './lab.svelte';

  let { lab }: { lab: Exp2Lab } = $props();
  const md = $derived(lab.text.md as (typeof TEXT)['md']), app = $derived(lab.text.app as (typeof TEXT)['app']);
  const mode = $derived(lab.synth ? md.finish.synthesis : lab.view === 'leaf' ? md.modes.leaf : lab.view === 'root' ? md.modes.root : '');
</script>

{#if mode}
  <div class="back">
    <span class="mode paper heading">{mode}</span>
    <button type="button" class="btn btn-primary" onclick={() => lab.backToTable()}>{app.backToTable}</button>
  </div>
{/if}

<style>
  .back { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: var(--sp-2); }
  .mode { padding: 0.2em 0.7em; font-size: var(--fs-0); }
</style>
