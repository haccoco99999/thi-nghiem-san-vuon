<!-- Experiment 1's part of the side panel: the temperature panel of pot B (the shared Thermostat: − and +, held down
     they repeat), the start button and a hint; after the fourteen days, in their place, the results: the two pots
     compared (their conditions, heights and results), what pot B shows (md.healthy, md.obs, md.temp, or every cause
     together) and the conclusion. -->
<script lang="ts">
  import { focusIsFree } from '$lib/core/drag';
  import type TEXT from '$lib/content/exp1';
  import Thermostat from '$lib/ui/Thermostat.svelte';
  import type { Exp1Lab } from './lab.svelte';

  let { lab }: { lab: Exp1Lab } = $props();
  type MD = (typeof TEXT)['md'];
  const md = $derived(lab.text.md as MD), app = $derived(lab.text.app as (typeof TEXT)['app']);

  const FACTORS = ['water', 'minerals', 'air', 'light'] as const;
  type Obs = keyof MD['obs'];
  type Band = keyof MD['temp'];
  const outcome = $derived(lab.phase === 'observation' ? lab.outcome : null);
  const isObs = (c: string): c is Obs => c in md.obs;
  /** a cause's name: its md.obs title, or the temperature and its range */
  const causeName = (c: string) => (isObs(c) ? md.obs[c].title : `${md.rowB.temperature}: ${md.temp[c as Band].range}`);
  /** pot B's result: grew well, the one cause's, or several causes together */
  const resultB = $derived.by(() => {
    const o = outcome;
    if (!o) return '';
    if (o.key === 'healthy') return md.compare.healthy;
    if (o.key === 'combo') return o.level === 'dead' ? app.comboDead : app.comboWeak;
    return isObs(o.key) ? md.obs[o.key].result : md.temp[o.key as Band].result;
  });
  /** the areas of one cause's card (soil, stem, leaf …) with their lines, in the content's order */
  const areas = (c: Obs) => Object.entries(md.obs[c]).filter(([k]) => k in md.areas) as [keyof typeof md.areas, readonly string[]][];

  // the results take the place of the controls: focus that was on them (the start button) goes to the results
  let heading = $state<HTMLElement>();
  $effect(() => {
    if (!outcome || !heading) return;
    if (focusIsFree()) heading.focus();
  });
</script>

{#if outcome}
  {@const h = lab.heights()}
  {@const B = lab.conditions}
  <section class="results" aria-labelledby="e1-compare">
    <h3 id="e1-compare" class="heading" tabindex="-1" bind:this={heading}>{app.compareTitle}</h3>
    <div class="wrap">
      <table>
        <thead>
          <tr>{#each md.compare.head as c (c)}<th scope="col">{c}</th>{/each}</tr>
        </thead>
        <tbody>
          {#each FACTORS as f (f)}
            <tr><th scope="row">{md.compare.rows[f]}</th><td>{md.compare.yes}</td><td class:lack={!B[f]}>{B[f] ? md.compare.yes : md.compare.lack}</td></tr>
          {/each}
          <tr>
            <th scope="row">{md.compare.rows.temperature}</th><td>{md.compare.tempA}</td>
            <td class:lack={outcome.band !== 'ideal'}>{outcome.temperature} °C{outcome.band === 'ideal' ? ` – ${md.compare.tempA}` : ''}</td>
          </tr>
          <tr><th scope="row">{app.heightNow}</th><td>{h.A} cm</td><td>{h.B} cm</td></tr>
          <tr class="result"><th scope="row">{md.compare.rows.result}</th><td>{md.compare.healthy}</td><td class:lack={outcome.key !== 'healthy'}>{resultB}</td></tr>
        </tbody>
      </table>
    </div>
  </section>

  <section class="card observe" aria-labelledby="e1-observe">
    <h3 id="e1-observe" class="heading">{app.observeTitle}</h3>
    {#if outcome.key === 'healthy'}
      <h4>{md.areas.stem} – {md.areas.leaf}</h4>
      <ul>{#each md.healthy.stemLeaf as line (line)}<li>{line}</li>{/each}</ul>
      <h4>{md.areas.root}</h4>
      <ul>{#each md.healthy.roots as line (line)}<li>{line}</li>{/each}</ul>
    {:else if outcome.key === 'combo'}
      <ul>{#each outcome.causes as c (c)}<li>{causeName(c)}</li>{/each}</ul>
      <p><strong>{app.resultLabel}:</strong> {resultB}</p>
    {:else if isObs(outcome.key)}
      <h4>{md.obs[outcome.key].title}</h4>
      <dl>
        {#each areas(outcome.key) as [area, lines] (area)}
          <dt>{md.areas[area]}</dt>
          <dd><ul>{#each lines as line (line)}<li>{line}</li>{/each}</ul></dd>
        {/each}
      </dl>
      <p><strong>{app.resultLabel}:</strong> {resultB}</p>
    {:else}
      {@const T = md.temp[outcome.key as Band]}
      <h4>{causeName(outcome.key)}</h4>
      <p><strong>{app.resultLabel}:</strong> {T.result}</p>
      <p>{T.look}</p>
    {/if}
  </section>

  <p class="conclusion">{app.conclusion}</p>
{:else}
<div class="thermo">
  <Thermostat
    {lab}
    title={md.thermoTitle}
    value={lab.temperature}
    onstep={(d) => lab.changeTemperature(d)}
    locked={lab.temperatureLock}
    hint={lab.bothPlaced ? undefined : app.unlockHint}
  />
</div>

<button type="button" class="btn btn-primary start" aria-disabled={!lab.canStart} onclick={() => lab.start()}>{md.startButton}</button>
{#if lab.bothPlaced && !lab.started}<p class="hint">{app.tapPot}</p>{/if}
{/if}

<style>
  .thermo { padding: var(--sp-3); border: 1px solid rgb(138 118 96 / 0.55); border-radius: var(--r-2); background: var(--paper-hi); }
  h3 { font-size: var(--fs-0); }
  .hint { color: var(--ink-2); }
  .start { width: 100%; }

  .results { display: grid; gap: var(--sp-2); }
  .results h3:focus { outline: none; }
  .results h3:focus-visible { outline: 3px solid var(--ink); outline-offset: 3px; }
  .wrap { container-type: inline-size; overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; background: var(--paper-hi); }
  th, td { padding: var(--sp-2); border-bottom: 1px solid rgb(138 118 96 / 0.45); text-align: left; vertical-align: top; }
  thead th { font-family: var(--font-head); border-bottom: 2px solid var(--line); }
  td { font-variant-numeric: tabular-nums; }
  /* what pot B lacks: the word says it, the colour and weight only help to find it */
  .lack { color: var(--coral-darker); font-weight: 700; }
  .result th, .result td { border-bottom: 0; }
  @container (max-width: 22rem) {
    th, td { padding: var(--sp-1); }
  }
  .observe { display: grid; gap: var(--sp-2); padding: var(--sp-3); border: 1px solid rgb(138 118 96 / 0.55); border-radius: var(--r-2); background: var(--paper-hi); }
  h4 { font-size: var(--fs-0); font-weight: 700; }
  ul { margin: 0; padding-left: 1.25rem; }
  dl { display: grid; gap: var(--sp-1); margin: 0; }
  dt { font-weight: 700; }
  dd { margin: 0; }
  .conclusion { padding: var(--sp-2) var(--sp-3); border-left: 0.3rem solid var(--pine); background: rgb(63 125 98 / 0.1); border-radius: 0 var(--r-1) var(--r-1) 0; font-weight: 600; }
</style>
