<!-- Experiment 3's part of the side panel. Setting up: the temperature panel (cage 1 fixed at 37 °C, cage 2 from 0 to
     60 °C, locked until both chicks are in), BẮT ĐẦU QUAN SÁT and its confirmation (md.confirm). The seven days: both
     cages side by side (what cage 2 lacks, the temperatures, the chicks' weights day by day). The results
     (KẾT QUẢ THÍ NGHIỆM): three tabs, "So sánh" (both cages compared and the conclusion), "Phân tích" (how cage 2 was
     set up, what its chick did, what each factor did) and "Hoàn thành" (the five factors, the conclusion and the
     keywords, with paper confetti the first time it opens). -->
<script lang="ts">
  import { onDestroy, tick } from 'svelte';
  import Dialog from '$lib/ui/Dialog.svelte';
  import Thermostat from '$lib/ui/Thermostat.svelte';
  import { reducedMotion } from '$lib/core/motion';
  import { focusIsFree } from '$lib/core/drag';
  import type TEXT from '$lib/content/exp3';
  import * as L from '$lib/logic/exp3.js';
  import type { Exp3Lab } from './lab.svelte';
  import { FACTOR_ICONS } from './icons';
  import { FACTORS, comboText, grams, isFactor, missingNames, resultText, tempText, weightText, type Band, type Factor } from './texts';

  let { lab }: { lab: Exp3Lab } = $props();
  type MD = (typeof TEXT)['md'];
  const md = $derived(lab.text.md as MD), app = $derived(lab.text.app as (typeof TEXT)['app']);

  const outcome = $derived(lab.phase === 'result' ? lab.outcome : null);
  const run = $derived(lab.phase === 'running' ? lab.outcome : null);
  const C = $derived(lab.cage2);
  const lockNote = $derived(typeof lab.tempLock === 'string' ? lab.tempLock : undefined);

  type Tab = 'compare' | 'analysis' | 'done';
  const TABS: Tab[] = ['compare', 'analysis', 'done'];
  const tabName = (t: Tab) => (t === 'compare' ? app.compareTitle : t === 'analysis' ? app.analysisTitle : app.doneTitle);
  const tabEls: Record<string, HTMLElement> = {};

  // the run and the results take the place of the controls: focus that was on them (the start button, the
  // confirmation's buttons) goes to their heading
  let runHeading = $state<HTMLElement>();
  let resultsHeading = $state<HTMLElement>();
  $effect(() => {
    const h = outcome ? resultsHeading : run ? runHeading : null;
    if (!h) return;
    if (focusIsFree()) h.focus();
  });

  /** the paper confetti of "Hoàn thành": the first time it opens, not under reduced motion */
  let party = $state(false);
  let partyTimer = 0;
  const PIECES = Array.from({ length: 26 }, (_, i) => ({
    x: (i * 37) % 100,
    delay: ((i * 53) % 40) / 100,
    turn: ((i * 71) % 360) - 180,
    drift: ((i * 29) % 60) - 30,
    colour: ['#e0604a', '#3f7d62', '#f4cf4e', '#5fb3d0', '#e08a4f'][i % 5],
    wide: i % 3 === 0,
  }));
  async function open(t: Tab, focus = false) {
    const first = t === 'done' && !lab.celebrated;
    lab.openTab(t);
    if (first && !reducedMotion()) {
      party = true;
      clearTimeout(partyTimer);
      partyTimer = window.setTimeout(() => (party = false), 2600);
    }
    if (focus) {
      await tick();
      tabEls[t]?.focus();
    }
  }
  function key(e: KeyboardEvent, i: number) {
    const n = TABS.length;
    const to = e.key === 'ArrowRight' ? (i + 1) % n : e.key === 'ArrowLeft' ? (i + n - 1) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1;
    if (to < 0) return;
    e.preventDefault();
    open(TABS[to], true);
  }
  onDestroy(() => clearTimeout(partyTimer));

  // Escape closes the confirmation, and only it (the page would also close the sheet of an upright phone)
  function onkey(e: KeyboardEvent) {
    if (e.key !== 'Escape' || !lab.confirmOpen) return;
    e.preventDefault();
    lab.confirmOpen = false;
  }

  const have = (f: Factor) => !!C[f];
  const band = (o: { band: string }) => o.band as Band;
</script>

<svelte:window onkeydowncapture={onkey} />

{#if outcome}
  {@const T = md.temp[band(outcome)]}
  <section class="results" aria-labelledby="e3-results">
    <h3 id="e3-results" class="heading" tabindex="-1" bind:this={resultsHeading}>{md.after}</h3>
    <div class="tabs" role="tablist" aria-labelledby="e3-results">
      {#each TABS as t, i (t)}
        <button
          type="button"
          role="tab"
          class="tab"
          id="e3-tab-{t}"
          aria-selected={lab.tab === t}
          aria-controls="e3-panel-{t}"
          tabindex={lab.tab === t ? 0 : -1}
          bind:this={tabEls[t]}
          onclick={() => open(t)}
          onkeydown={(e) => key(e, i)}>{tabName(t)}</button
        >
      {/each}
    </div>

    <div class="tabpanel" role="tabpanel" id="e3-panel-compare" aria-labelledby="e3-tab-compare" tabindex="0" hidden={lab.tab !== 'compare'}>
      <div class="wrap">
        <table>
          <thead>
            <tr>{#each md.compare.head as c (c)}<th scope="col">{c}</th>{/each}</tr>
          </thead>
          <tbody>
            {#each FACTORS as f (f)}
              <tr><th scope="row">{md.compare.rows[f]}</th><td>{md.compare.yes}</td><td class:lack={!have(f)}>{have(f) ? md.compare.yes : md.compare.lack}</td></tr>
            {/each}
            <tr><th scope="row">{md.compare.rows.temperature}</th><td>{md.compare.temp1}</td><td class:lack={outcome.band !== 'ideal'}>{outcome.temperature}°C</td></tr>
            <tr><th scope="row">{app.weightLabel}</th><td>{md.cage1.weight}</td><td>{weightText(outcome) ?? '—'}</td></tr>
            <tr class="result"><th scope="row">{md.compare.rows.result}</th><td>{md.compare.healthy}</td><td class:lack={outcome.level !== 'healthy'}>{resultText(outcome)}</td></tr>
          </tbody>
        </table>
      </div>
      <p class="conclusion">{md.conclusion}</p>
      <div class="card">
        <h4>{md.placard[1]}</h4>
        <p class="role">{md.role[1]}</p>
        <p><strong>{app.behaviorLabel}:</strong> {md.cage1.behaviors.join(' ')}</p>
        <p><strong>{md.analysis.after}:</strong> {md.cage1.after.join(' ')}</p>
      </div>
    </div>

    <div class="tabpanel" role="tabpanel" id="e3-panel-analysis" aria-labelledby="e3-tab-analysis" tabindex="0" hidden={lab.tab !== 'analysis'}>
      <h4>{md.analysis.title}</h4>
      <div class="wrap">
        <table>
          <thead>
            <tr>{#each md.analysis.head as c (c)}<th scope="col">{c}</th>{/each}</tr>
          </thead>
          <tbody>
            {#each FACTORS as f (f)}
              <tr>
                <th scope="row">{md.factor[f]}</th>
                <td class:lack={!have(f)}>{md.status[f][have(f) ? 0 : 1]}</td>
                <td>{md.analysis.effect[f][have(f) ? 'have' : 'lack']}</td>
              </tr>
            {/each}
            <tr>
              <th scope="row">{md.factor.temperature}</th>
              <td class:lack={outcome.band !== 'ideal'}>{tempText(outcome)}</td>
              <td>{outcome.band === 'ideal' ? md.analysis.goodTemp : T.result}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h4>{md.analysis.after}</h4>
      {#if outcome.level === 'healthy'}
        <p>{md.temp.ideal.look}</p>
      {:else}
        {#each outcome.causes as c (c)}
          <div class="card">
            {#if isFactor(c)}
              {@const O = md.obs[c]}
              <h5>{O.title}</h5>
              {#if 'env' in O}<ul>{#each O.env as line (line)}<li>{line}</li>{/each}</ul>{/if}
              <p><strong>{app.behaviorLabel}:</strong></p>
              <ul>{#each O.chick as line (line)}<li>{line}</li>{/each}</ul>
              {#if 'long' in O}<p>{O.long}</p>{/if}
              <p><strong>{app.resultLabel}:</strong> {O.result}</p>
              {#if 'message' in O}<p class="note">{O.message}</p>{/if}
            {:else}
              <h5>{app.tempLabel}: {tempText(outcome)}</h5>
              <p><strong>{app.behaviorLabel}:</strong> {T.look}</p>
              <p><strong>{app.resultLabel}:</strong> {T.result}</p>
            {/if}
          </div>
        {/each}
        {#if have('food')}<p>{md.analysis.stillHave.food}</p>{/if}
        {#if have('water')}<p>{md.analysis.stillHave.water}</p>{/if}
        {#if comboText(outcome)}<p class="combo">{comboText(outcome)}</p>{/if}
      {/if}
      <p class="verdict" class:lack={outcome.level !== 'healthy'}><strong>{app.resultLabel}:</strong> {resultText(outcome)}</p>
    </div>

    <div class="tabpanel done" role="tabpanel" id="e3-panel-done" aria-labelledby="e3-tab-done" tabindex="0" hidden={lab.tab !== 'done'}>
      {#if party}
        <div class="confetti" aria-hidden="true">
          {#each PIECES as p, i (i)}
            <span style:left="{p.x}%" style:background={p.colour} style:animation-delay="{p.delay}s" style:--turn="{p.turn}deg" style:--drift="{p.drift}px" class:wide={p.wide}></span>
          {/each}
        </div>
      {/if}
      <h4 class="done-title">{md.done.title}</h4>
      <p class="sub">{md.done.sub}</p>
      <ul class="five">
        {#each md.done.items as item, i (item)}
          <li><span class="icon" aria-hidden="true">{@html FACTOR_ICONS[i]}</span>{item}</li>
        {/each}
      </ul>
      <p class="conclusion">{md.done.conclusion}</p>
      <p class="keywords">{md.keywords}</p>
    </div>
  </section>
{:else if run}
  {@const w = lab.weights()}
  <section class="run card" aria-labelledby="e3-run">
    <h3 id="e3-run" class="heading" tabindex="-1" bind:this={runHeading}>{lab.day ? md.days[lab.day - 1] : md.steps[2]}</h3>
    <div class="wrap">
      <table>
        <thead>
          <tr><td></td><th scope="col">{md.cageName[1]}</th><th scope="col">{md.cageName[2]}</th></tr>
        </thead>
        <tbody>
          <tr><th scope="row">{app.missingLabel}</th><td>{app.nothingMissing}</td><td class:lack={run.causes.length > 0}>{missingNames(run) || app.nothingMissing}</td></tr>
          <tr><th scope="row">{app.tempLabel}</th><td>{md.compare.temp1}</td><td>{run.temperature}°C</td></tr>
          <tr class="result"><th scope="row">{app.weightLabel}</th><td>{grams(w.A)}</td><td>{grams(w.B)}</td></tr>
        </tbody>
      </table>
    </div>
  </section>
{:else}
  <section class="thermo card" aria-labelledby="e3-thermo">
    <h3 id="e3-thermo" class="heading">{md.thermoTitle}</h3>
    <div class="dials">
      <Thermostat {lab} title={md.cageName[1]} heading="h4" value={L.CAGE1_TEMP} fixed={md.msg.fixedTemp} onstep={() => false} />
      <Thermostat
        {lab}
        title={md.cageName[2]}
        heading="h4"
        value={lab.temperature}
        onstep={(d) => lab.changeTemperature(d)}
        locked={lab.tempLock ?? false}
        hint={lockNote}
      />
    </div>
  </section>

  <button type="button" class="btn btn-primary start" aria-disabled={!lab.canStart} onclick={() => lab.askStart()}>{md.startButton}</button>
  {#if lab.bothChicks}<p class="hint">{app.tapChick}</p>{/if}
{/if}

<Dialog open={lab.confirmOpen} title={md.startButton} onclose={() => (lab.confirmOpen = false)} returnTo={() => runHeading}>
  <p>{md.confirm.text}</p>
  {#snippet actions()}
    <button type="button" class="btn" data-initial onclick={() => (lab.confirmOpen = false)}>{md.confirm.cancel}</button>
    <button type="button" class="btn btn-primary" onclick={() => lab.start()}>{md.confirm.ok}</button>
  {/snippet}
</Dialog>

<style>
  .card { display: grid; gap: var(--sp-2); padding: var(--sp-3); border: 1px solid rgb(138 118 96 / 0.55); border-radius: var(--r-2); background: var(--paper-hi); }
  h3 { font-size: var(--fs-0); }
  h4, h5 { font-size: var(--fs-0); font-weight: 700; }
  .dials { display: grid; gap: var(--sp-3); }
  .hint { color: var(--ink-2); }
  .start { width: 100%; }

  .results { display: grid; gap: var(--sp-3); }
  .results h3:focus, .run h3:focus { outline: none; }
  .results h3:focus-visible, .run h3:focus-visible { outline: 3px solid var(--ink); outline-offset: 3px; }

  /* the tabs: one row of paper tabs, sharing the width (a long name wraps inside its tab, never onto a second row of
     tabs); the open one is filled, with a thick line under it (not the colour alone) */
  .tabs { display: flex; gap: var(--sp-1); border-bottom: 2px solid var(--line); }
  .tab {
    flex: 1 1 0; min-width: 0; min-height: var(--target); padding: var(--sp-1); border: 1px solid rgb(138 118 96 / 0.55); border-bottom: 0;
    border-radius: var(--r-2) var(--r-2) 0 0; background: var(--paper); color: var(--ink); font: inherit; font-weight: 700; cursor: pointer;
    text-align: center; overflow-wrap: anywhere;
  }
  .tab[aria-selected='true'] { background: var(--paper-hi); box-shadow: inset 0 -0.25rem 0 var(--pine); }
  .tab:focus-visible { outline: 3px solid var(--ink); outline-offset: 2px; }
  .tabpanel { display: grid; gap: var(--sp-2); }
  .tabpanel[hidden] { display: none; }
  .tabpanel:focus-visible { outline: 3px solid var(--ink); outline-offset: 3px; }

  .wrap { container-type: inline-size; overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; background: var(--paper-hi); }
  th, td { padding: var(--sp-2); border-bottom: 1px solid rgb(138 118 96 / 0.45); text-align: left; vertical-align: top; }
  thead th { font-family: var(--font-head); border-bottom: 2px solid var(--line); }
  thead td { border-bottom: 2px solid var(--line); }
  td { font-variant-numeric: tabular-nums; }
  /* what cage 2 lacks: the word says it, the colour and weight only help to find it */
  .lack { color: var(--coral-darker); font-weight: 700; }
  .result th, .result td { border-bottom: 0; }
  @container (max-width: 22rem) {
    th, td { padding: var(--sp-1); }
  }
  ul { margin: 0; padding-left: 1.25rem; }
  .role { color: var(--ink-2); font-weight: 600; }
  .note, .combo { font-style: italic; }
  .verdict { font-size: var(--fs-1); }
  .conclusion { padding: var(--sp-2) var(--sp-3); border-left: 0.3rem solid var(--pine); background: rgb(63 125 98 / 0.1); border-radius: 0 var(--r-1) var(--r-1) 0; font-weight: 600; }

  .done { position: relative; overflow: hidden; padding-top: var(--sp-2); }
  .done-title { font-family: var(--font-head); font-size: var(--fs-2); color: var(--pine-dark, var(--ink)); }
  .sub { font-weight: 700; }
  .five { list-style: none; padding: 0; display: grid; gap: var(--sp-1); }
  .five li { display: flex; align-items: center; gap: var(--sp-2); font-weight: 700; }
  .five .icon { display: inline-flex; width: 2rem; height: 2rem; flex: none; }
  .five .icon :global(svg) { width: 100%; height: 100%; }
  .keywords { font-family: var(--font-head); font-weight: 800; letter-spacing: 0.02em; text-align: center; padding: var(--sp-2); border: 2px dashed var(--line); border-radius: var(--r-2); }

  /* paper confetti: small slips fall and turn through the tab once, then go */
  .confetti { position: absolute; inset: 0; pointer-events: none; z-index: 1; }
  .confetti span {
    position: absolute; top: -1rem; width: 0.45rem; height: 0.7rem; border-radius: 1px; opacity: 0;
    animation: fall 2.2s cubic-bezier(0.3, 0.6, 0.6, 1) forwards;
  }
  .confetti span.wide { width: 0.7rem; height: 0.4rem; }
  @keyframes fall {
    0% { opacity: 1; transform: translate(0, 0) rotate(0deg); }
    85% { opacity: 1; }
    100% { opacity: 0; transform: translate(var(--drift), 16rem) rotate(var(--turn)); }
  }
  @media (prefers-reduced-motion: reduce) {
    .confetti { display: none; }
  }
</style>
