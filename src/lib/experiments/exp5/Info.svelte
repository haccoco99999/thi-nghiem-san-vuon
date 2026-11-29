<!-- The tomato flower's information (md.info): species, stage, colour, health, stamens and pistil, in a dialog that never changes the experiment. -->
<script lang="ts">
  import type { Exp5Lab } from './lab.svelte';

  let { lab }: { lab: Exp5Lab; id: string } = $props();
  const info = $derived(lab.text.md.info);
</script>

<div class="wrap">
  <table>
    <thead>
      <tr>{#each info.head as h (h)}<th scope="col">{h}</th>{/each}</tr>
    </thead>
    <tbody>
      {#each info.rows as row (row[0])}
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
