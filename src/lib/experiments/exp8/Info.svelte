<!-- A pig's information (md.info): species, sex, stage, condition, in a dialog that never changes the experiment. It
     opens from the pig's card in the tray once the pig is on the table. -->
<script lang="ts">
  import type TEXT from '$lib/content/exp8';
  import type { Exp8Lab } from './lab.svelte';

  let { lab, id }: { lab: Exp8Lab; id: string } = $props();
  const info = $derived((lab.text.md as (typeof TEXT)['md']).info);
  const rows = $derived([
    info.species,
    [info.sex[0], id === 'male' ? info.sex[1] : info.sex[2]],
    info.stage,
    info.health,
  ]);
</script>

<div class="wrap">
  <table>
    <thead>
      <tr>{#each info.head as h (h)}<th scope="col">{h}</th>{/each}</tr>
    </thead>
    <tbody>
      {#each rows as row (row[0])}
        <tr><th scope="row">{row[0]}</th><td>{row[1]}</td></tr>
      {/each}
    </tbody>
  </table>
</div>

<style>
  .wrap { container-type: inline-size; overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; }
  th, td { padding: var(--sp-2); border-bottom: 1px solid rgb(138 118 96 / 0.45); text-align: left; vertical-align: top; }
  thead th { font-family: var(--font-head); border-bottom: 2px solid var(--line); }
  @container (max-width: 20rem) {
    th, td { padding: var(--sp-1); }
  }
</style>
