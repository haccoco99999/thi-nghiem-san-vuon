<!-- A chick's information (md.info): the table of both chicks, the chosen one's column marked; a dialog that never
     changes the experiment. After the seven days it ends with their weights and results, as the comparison table says
     them. -->
<script lang="ts">
  import type TEXT from '$lib/content/exp3';
  import type { Exp3Lab } from './lab.svelte';
  import { resultText, weightText } from './texts';

  let { lab, id }: { lab: Exp3Lab; id: string } = $props();
  const md = $derived(lab.text.md as (typeof TEXT)['md']), app = $derived(lab.text.app as (typeof TEXT)['app']);
  const info = $derived(md.info);
  const col = $derived(id === 'B' ? 2 : 1);
  const outcome = $derived(lab.phase === 'result' ? lab.outcome : null);
</script>

<div class="wrap">
  <table>
    <thead>
      <tr>{#each info.head as h, i (h)}<th scope="col" class:mine={i === col}>{h}</th>{/each}</tr>
    </thead>
    <tbody>
      {#each info.rows as row (row[0])}
        <tr><th scope="row">{row[0]}</th><td class:mine={col === 1}>{row[1]}</td><td class:mine={col === 2}>{row[2]}</td></tr>
      {/each}
      {#if outcome}
        <tr><th scope="row">{app.weightLabel}</th><td class:mine={col === 1}>{md.cage1.weight}</td><td class:mine={col === 2}>{weightText(outcome) ?? '—'}</td></tr>
        <tr><th scope="row">{md.compare.rows.result}</th><td class:mine={col === 1}>{md.compare.healthy}</td><td class:mine={col === 2}>{resultText(outcome)}</td></tr>
      {/if}
    </tbody>
  </table>
</div>

<style>
  .wrap { container-type: inline-size; overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; }
  th, td { padding: var(--sp-2); border-bottom: 1px solid rgb(138 118 96 / 0.45); text-align: left; vertical-align: top; }
  thead th { font-family: var(--font-head); border-bottom: 2px solid var(--line); }
  /* the chick that was clicked: its column on a light yellow, its name in bold (the dialog's title names it too) */
  .mine { background: rgb(244 207 78 / 0.22); }
  thead .mine { font-weight: 800; }
  @container (max-width: 24rem) {
    th, td { padding: var(--sp-1); }
  }
</style>
