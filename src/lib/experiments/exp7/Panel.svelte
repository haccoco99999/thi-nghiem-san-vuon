<!-- Experiment 7's part of the side panel: GIAI ĐOẠN (the stage the life cycle is at); from the egg laying on,
     THỜI GIAN with the six days; from the first meal on, SÂU NON LỚN LÊN (the three moults, the size, the ruler's last
     reading); the marks of what has been looked at; the forming parts during the 3D cut; the sorting (its places, and
     the order as a hint after a wrong card); and at the end the results: HOÀN THÀNH THÍ NGHIỆM, the diagram that lights
     up box by box, and the conclusion. -->
<script lang="ts">
  import type TEXT from '$lib/content/exp7';
  import { fmt } from '$lib/content/shared';
  import { focusIsFree } from '$lib/core/drag';
  import * as L from '$lib/logic/exp7.js';
  import { T7 } from './texts';
  import { STAGE_ORDER, stageId, type Exp7Lab } from './lab.svelte';

  let { lab }: { lab: Exp7Lab } = $props();
  const md = $derived(lab.text.md as (typeof TEXT)['md']), app = $derived(lab.text.app as (typeof TEXT)['app']);
  const s = $derived(lab.logic);
  const steps = $derived(lab.steps);
  /** the stage the life cycle is at: the first step still to do (the last one once all are done) */
  const stage = $derived.by(() => {
    const i = steps.findIndex((st) => st === 'active' || st === 'open');
    return md.steps[i < 0 ? steps.length - 1 : i];
  });
  const days = $derived(L.dayStates(s) as ('done' | 'active' | 'todo')[]);
  const growth = $derived(md.growth[s.grown ? 2 : s.molts > 0 ? 1 : 0]);
  const PARTS = ['wing', 'eye', 'leg', 'proboscis'] as const;
  const marks = $derived(
    [
      s.eggObserved && md.marks.eggs,
      s.larvaFed && md.marks.fed,
      s.pupaObserved && md.marks.pupa,
      s.cutawayObserved && md.marks.inside,
    ].filter((m): m is NonNullable<typeof md.marks.eggs> => !!m),
  );

  // the results take the place of the sorting: the focus goes to their heading (unless it is somewhere useful)
  let heading = $state<HTMLElement>();
  $effect(() => {
    if (!lab.done || !heading) return;
    if (focusIsFree() || document.activeElement?.closest('.e7-sort')) heading.focus();
  });
  // the tray turns into the four stage cards: the focus, if it was nowhere, goes to the first of them
  $effect(() => {
    if (!lab.sortOpen || lab.done) return;
    queueMicrotask(() => {
      if (focusIsFree()) document.querySelector<HTMLElement>(`[data-card="${stageId(STAGE_ORDER[0])}"]`)?.focus();
    });
  });
</script>

{#if lab.done}
  <section class="finish" aria-labelledby="e7-finish">
    <h3 id="e7-finish" class="heading" tabindex="-1" bind:this={heading}>{md.finish.title}</h3>
    <p>{md.finish.line}</p>
  </section>

  <section class="card" aria-labelledby="e7-diagram">
    <h3 id="e7-diagram" class="heading">{app.diagramTitle}</h3>
    <ol class="diagram">
      {#each md.diagram.slice(0, lab.diagramShown) as d, i (i)}<li class:stage={i >= 4 && i <= 7}>{d}</li>{/each}
    </ol>
  </section>

  <section class="conclusion" aria-labelledby="e7-conclusion">
    <h3 id="e7-conclusion" class="heading">{md.finish.conclusionTitle}</h3>
    {#each md.finish.conclusion as p (p)}<p>{p}</p>{/each}
    <p class="message">{md.finish.message}</p>
    <p class="new">{app.newLife}</p>
  </section>
{:else}
  <section class="card" aria-labelledby="e7-stage">
    <h3 id="e7-stage" class="heading">{app.stageTitle}</h3>
    <p class="stage-name">{stage}</p>
    {#if marks.length}<ul class="marks">{#each marks as m (m)}<li>{m}</li>{/each}</ul>{/if}
  </section>

  {#if s.eggLaid}
    <section class="card" aria-labelledby="e7-time">
      <h3 id="e7-time" class="heading">{app.timeTitle}</h3>
      <ol class="days">
        {#each md.days as d, i (d)}
          <li class={days[i]} aria-current={days[i] === 'active' ? 'true' : undefined}>
            {d}{#if days[i] === 'done'}<span class="tick" aria-hidden="true"> ✓</span>{/if}
          </li>
        {/each}
      </ol>
    </section>
  {/if}

  {#if s.larvaFed && !s.pupaFormed}
    <section class="card" aria-labelledby="e7-moult">
      <h3 id="e7-moult" class="heading">{app.moultTitle}</h3>
      <ol class="moults">
        {#each md.moultLine as m, j (m)}
          <li class:done={s.molts > j}>{m}{#if s.molts > j}<span class="tick" aria-hidden="true"> ✓</span>{/if}</li>
        {/each}
      </ol>
      <p class="growth">{growth}</p>
      {#if lab.lastMm !== null}<p>{md.tools.ruler}: {fmt(T7.mm, lab.lastMm)}</p>{/if}
    </section>
  {/if}

  {#if s.cutaway && !s.adult}
    <section class="card" aria-labelledby="e7-parts">
      <h3 id="e7-parts" class="heading">{md.labels.cut}</h3>
      <p class="hint">{app.tapDots}</p>
      <ul class="parts">
        {#each PARTS as p (p)}
          <li class:done={s.parts[p]}>{md.parts[p]}{#if s.parts[p]}<span class="tick" aria-hidden="true"> ✓</span>{/if}</li>
        {/each}
      </ul>
    </section>
  {/if}

  {#if lab.sortOpen}
    <section class="card e7-sort" aria-labelledby="e7-sort">
      <h3 id="e7-sort" class="heading">{md.sort.title}</h3>
      <p class="hint">{app.sortHelp}</p>
      <ol class="slots">
        {#each md.sort.slots as slot, i (slot)}
          <li class:done={s.sorted[i]}>{s.sorted[i] ? fmt(T7.slotCard, slot, md.sort.cards[i]) : slot}</li>
        {/each}
      </ol>
      {#if lab.hint}
        <p class="chain"><strong>{app.hintChain}:</strong> {md.sort.hint}</p>
      {/if}
    </section>
  {/if}
{/if}

<style>
  h3 { font-size: var(--fs-0); }
  .heading:focus { outline: none; }
  .heading:focus-visible { outline: 3px solid var(--ink); outline-offset: 3px; }
  .card, .finish, .conclusion { display: grid; gap: var(--sp-2); }
  .card, .finish { padding: var(--sp-3); border: 1px solid rgb(138 118 96 / 0.55); border-radius: var(--r-2); background: var(--paper-hi); }
  .stage-name, .growth { font-family: var(--font-head); font-weight: 700; }
  .hint { color: var(--ink-2); }
  ol, ul { margin: 0; padding: 0; list-style: none; }
  .marks, .days, .moults { display: flex; flex-wrap: wrap; gap: var(--sp-1); }
  .marks li, .days li, .moults li, .parts li, .slots li {
    padding: 0.15rem 0.5rem; border: 1px dashed rgb(138 118 96 / 0.7); border-radius: var(--r-1);
    font-family: var(--font-head); font-size: var(--fs-0);
  }
  .marks li, .days li.done, .moults li.done, .parts li.done, .slots li.done { border-style: solid; border-color: var(--pine); background: rgb(63 125 98 / 0.12); }
  .days li.active { border-style: solid; border-color: var(--ink); border-width: 2px; font-weight: 700; }
  .parts, .slots { display: grid; gap: var(--sp-1); }
  .tick { color: var(--pine); font-weight: 700; }
  .chain { padding: var(--sp-2); border-left: 0.3rem solid var(--coral-dark); background: rgb(255 250 240 / 0.9); }
  .finish .heading { font-size: var(--fs-1); }
  .diagram { display: grid; justify-items: center; text-align: center; }
  .diagram li { position: relative; padding: 0.25rem 0.6rem; border: 1px solid var(--line); border-radius: var(--r-1); background: var(--paper); font-family: var(--font-head); font-weight: 700; }
  .diagram li + li { margin-top: 1.4em; }
  .diagram li + li::before { content: '↓' / ''; position: absolute; left: 50%; bottom: 100%; translate: -50% -0.1em; font-weight: 400; line-height: 1.3; }
  .diagram li.stage { border-color: var(--pine); border-width: 2px; }
  .conclusion { padding: var(--sp-2) var(--sp-3); border-left: 0.3rem solid var(--pine); background: rgb(63 125 98 / 0.1); border-radius: 0 var(--r-1) var(--r-1) 0; }
  .conclusion p:first-of-type, .conclusion p:nth-of-type(2) { font-weight: 600; }
  .new { font-family: var(--font-head); font-weight: 700; }
</style>
