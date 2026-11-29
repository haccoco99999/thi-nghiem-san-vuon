<!-- Experiment 6's part of the side panel. Before the start: ▶ BẮT ĐẦU QUAN SÁT (with why it cannot be pressed yet).
     After it: the THỜI GIAN card (the days NGÀY 0 … NGÀY 14, then the stages of the growing up), the plantlets that
     have formed (md.right.made) and TIẾP TỤC TUA NHANH once the cards are on their plants. At the end, in their place,
     the results of the pots used: KẾT QUẢ THÍ NGHIỆM, the table BẢNG SO SÁNH, SƠ ĐỒ TỔNG KẾT and the conclusion. -->
<script lang="ts">
  import { tick } from 'svelte';
  import type TEXT from '$lib/content/exp6';
  import { focusIsFree } from '$lib/core/drag';
  import { STAGES, type Exp6Lab } from './lab.svelte';
  import { T6 } from './texts';

  let { lab }: { lab: Exp6Lab } = $props();
  const md = $derived(lab.text.md as (typeof TEXT)['md']), app = $derived(lab.text.app as (typeof TEXT)['app']);
  const used = $derived(lab.used);
  /** the start button's words without the ▶, which is drawn on its own (as text, not as an emoji) */
  const startWords = $derived(md.start.replace(/^▶\s*/, ''));
  const stageState = (k: number) => (lab.stage > k ? 'done' : lab.stage === k ? 'active' : 'todo');
  // (the logic keeps NGÀY 14 current to the end; once the growing up has begun its stage is the one current step)
  const dayState = (k: number) => (lab.stage >= 0 && lab.days[k] === 'active' ? 'done' : lab.days[k]);

  // the buttons that take themselves away (BẮT ĐẦU QUAN SÁT, TIẾP TỤC TUA NHANH) start a long sequence: the focus they
  // had goes to TẠM DỪNG, which has come in their place (LabScreen hands it on again when the sequence ends)
  let startEl = $state<HTMLButtonElement | null>(null), growEl = $state<HTMLButtonElement | null>(null);
  const pause = () => document.querySelector<HTMLElement>('.mid-top .pause');
  $effect.pre(() => {
    const el = !lab.started ? null : startEl ?? (lab.canGrow ? null : growEl);
    if (!el || document.activeElement !== el) return;
    tick().then(() => {
      if (focusIsFree()) pause()?.focus();
    });
  });

  // the results take the place of the cards: the focus that was resting goes to their heading
  let heading = $state<HTMLElement>();
  $effect(() => {
    if (!lab.complete || !heading) return;
    if (focusIsFree()) heading.focus();
  });
</script>

{#if lab.complete}
  <section class="results" aria-labelledby="e6-result">
    <h3 id="e6-result" class="heading" tabindex="-1" bind:this={heading}>{md.result.title}</h3>
    <ul class="lines">{#each used as i (i)}<li>{md.result.lines[i]}</li>{/each}</ul>
  </section>

  <section class="card" aria-labelledby="e6-table">
    <h3 id="e6-table" class="heading">{app.tableTitle}</h3>
    <div class="wrap">
      <table>
        <thead><tr>{#each md.table.head as h (h)}<th scope="col">{h}</th>{/each}</tr></thead>
        <tbody>
          {#each used as i (i)}
            {@const r = md.table.rows[i]}
            <tr><th scope="row">{r[0]}</th><td>{r[1]}</td><td class="from">{r[2]}</td></tr>
          {/each}
        </tbody>
      </table>
    </div>
    <ul class="compare">{#each used as i (i)}<li>{md.compare[i]}</li>{/each}</ul>
  </section>

  <section class="card" aria-labelledby="e6-diagram">
    <h3 id="e6-diagram" class="heading">{app.diagramTitle}</h3>
    {#each used as i (i)}
      <ol class="chain">
        {#each md.result.diagram[i] as step, k (k)}
          <li>{#if k > 0}<span class="arrow" aria-hidden="true">→</span>{/if}<span class="box" class:first={k === 0}>{step}</span></li>
        {/each}
      </ol>
    {/each}
  </section>

  <section class="conclusion" aria-labelledby="e6-conclusion">
    <h3 id="e6-conclusion" class="heading">{app.conclusionTitle}</h3>
    <p>{md.result.conclusion}</p>
  </section>
{:else if lab.started}
  <section class="card" aria-labelledby="e6-time">
    <h3 id="e6-time" class="heading">{app.timeTitle}</h3>
    <ol class="chips">
      {#each md.days as d, k (d)}
        <li class={dayState(k)} aria-current={dayState(k) === 'active' ? 'step' : undefined}>{d}</li>
      {/each}
    </ol>
    {#if lab.stage >= 0}
      <ol class="chips">
        {#each STAGES as s, k (s)}
          <li class={stageState(k)} aria-current={stageState(k) === 'active' ? 'step' : undefined}>{md.stages[s]}</li>
        {/each}
      </ol>
    {/if}
  </section>

  {#if lab.formed}
    <section class="card made" aria-labelledby="e6-made">
      <h3 id="e6-made" class="heading">{md.plantlets}</h3>
      <ul>{#each used as i (i)}<li>{md.right.made[i]}</li>{/each}</ul>
    </section>
  {/if}

  {#if lab.canGrow}
    <button type="button" class="btn btn-primary wide" bind:this={growEl} onclick={() => lab.keepGoing()}>{app.keepGoing}</button>
  {/if}
{:else}
  <button
    type="button"
    class="btn btn-primary wide"
    bind:this={startEl}
    aria-disabled={!lab.canStart}
    aria-describedby={lab.canStart ? undefined : 'e6-locked'}
    onclick={() => lab.start()}
  ><span aria-hidden="true">▶&#xFE0E;</span> {startWords}</button>
  {#if !lab.canStart}<span id="e6-locked" class="hint">{T6.startLocked}</span>{/if}
{/if}

<style>
  h3 { font-size: var(--fs-0); }
  .heading:focus { outline: none; }
  .heading:focus-visible { outline: 3px solid var(--ink); outline-offset: 3px; }
  .card, .results, .conclusion { display: grid; gap: var(--sp-2); }
  .card { padding: var(--sp-3); border: 1px solid rgb(138 118 96 / 0.55); border-radius: var(--r-2); background: var(--paper-hi); }
  .wide { width: 100%; }
  .wide[aria-disabled='true'] { opacity: 0.6; cursor: not-allowed; }
  .hint { color: var(--ink-2); }
  ul, ol { margin: 0; padding-left: 1.25rem; }

  /* the days and the stages: done (filled), the one shown now (a solid frame, bold), still to come (a dashed frame) */
  .chips { display: flex; flex-wrap: wrap; gap: var(--sp-1); padding: 0; list-style: none; }
  .chips li {
    padding: 0.15rem 0.5rem; border: 1px dashed rgb(138 118 96 / 0.7); border-radius: var(--r-1);
    font-family: var(--font-head); font-size: var(--fs-0); color: var(--ink-2);
  }
  .chips li.done { border-style: solid; border-color: var(--pine); background: rgb(63 125 98 / 0.14); color: var(--ink); }
  .chips li.active { border: 2px solid var(--ink); font-weight: 700; color: var(--ink); background: var(--paper); }
  .made { border-left: 0.3rem solid var(--pine); }

  .results h3 { font-size: var(--fs-1); }
  .lines { display: grid; gap: 0.2rem; font-family: var(--font-head); font-weight: 700; }
  .wrap { container-type: inline-size; overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; background: var(--paper-hi); }
  th, td { padding: var(--sp-2); border-bottom: 1px solid rgb(138 118 96 / 0.45); text-align: left; vertical-align: top; }
  thead th { font-family: var(--font-head); border-bottom: 2px solid var(--line); }
  tbody tr:last-child th, tbody tr:last-child td { border-bottom: 0; }
  .from { font-weight: 700; }
  @container (max-width: 22rem) {
    th, td { padding: var(--sp-1); }
  }
  .compare { display: flex; flex-wrap: wrap; gap: var(--sp-1); padding: 0; list-style: none; }
  .compare li { padding: 0.15rem 0.5rem; border-radius: var(--r-1); background: var(--paper); border: 1px solid var(--line); font-family: var(--font-head); font-weight: 700; font-size: var(--fs-0); }
  .chain { display: flex; flex-wrap: wrap; align-items: center; gap: 0.25rem; padding: 0; list-style: none; }
  .chain li { display: flex; align-items: center; gap: 0.25rem; }
  .arrow { font-weight: 700; color: var(--pine); }
  .box { padding: 0.15rem 0.5rem; border: 1px solid var(--line); border-radius: var(--r-1); background: var(--paper); font-family: var(--font-head); font-size: var(--fs-0); }
  .box.first { border: 2px solid var(--pine); font-weight: 700; }
  .chain + .chain { padding-top: var(--sp-1); border-top: 1px dashed rgb(138 118 96 / 0.5); }
  .conclusion { padding: var(--sp-2) var(--sp-3); border-left: 0.3rem solid var(--pine); background: rgb(63 125 98 / 0.1); border-radius: 0 var(--r-1) var(--r-1) 0; }
  .conclusion p { font-weight: 600; }
</style>
