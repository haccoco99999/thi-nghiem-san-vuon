<!-- Experiment 8's part of the side panel: CHUẨN BỊ (the two pigs to put on the table); then GIAI ĐOẠN with the stage
     the experiment is at and what has been found in it (the pigs identified, the sperm and the egg named and placed,
     the mark of a time bar shown with its sentences, the fetus's parts, the newborn piglet, the three piglets
     compared); the sorting's eight places; and at the end the results: HOÀN THÀNH THÍ NGHIỆM, the diagram that lights
     up box by box, the conclusion, KẾT THÚC THÍ NGHIỆM, and XEM LẠI THÍ NGHIỆM (a read-only list of the stages, each
     with what it said). -->
<script lang="ts">
  import { tick } from 'svelte';
  import type TEXT from '$lib/content/exp8';
  import { fmt } from '$lib/content/shared';
  import { focusIsFree } from '$lib/core/drag';
  import * as L from '$lib/logic/exp8.js';
  import { PH } from './scene';
  import { T8 } from './texts';
  import { REVIEW, barOf, type Exp8Lab } from './lab.svelte';

  let { lab }: { lab: Exp8Lab } = $props();
  const md = $derived(lab.text.md as (typeof TEXT)['md']), app = $derived(lab.text.app as (typeof TEXT)['app']);
  const s = $derived(lab.logic);
  /** the stage the experiment is at (the pigs are identified in the first) */
  const stage = $derived(Math.max(0, Math.min(8, s.phase - 1)));
  const bar = $derived(barOf(s.phase));
  const cap = (w: string) => w[0].toLocaleUpperCase('vi') + w.slice(1);
  /** the mark of the time bar shown, with its sentence and its lines (a line ending in ":" leads the ones after it) */
  const markShown = $derived.by(() => {
    if (!bar || lab.shown[bar] < 0) return null;
    const i = lab.shown[bar], info = md.markInfo[bar][i];
    const groups: { lead: string | null; items: string[] }[] = [];
    for (const line of info.lines as readonly string[]) {
      if (line.endsWith(':')) groups.push({ lead: line, items: [] });
      else if (groups.length) groups[groups.length - 1].items.push(line);
      else groups.push({ lead: null, items: [line] });
    }
    return { name: md.marks[bar][i], msg: cap(info.msg), groups };
  });
  const compareInfo = $derived([app.compareInfo[0], app.compareInfo[1], md.right.compareInfo]);

  // the results take the place of the sorting: the focus goes to their heading (unless it is somewhere useful; a
  // stage card already placed is not)
  let heading = $state<HTMLElement>();
  $effect(() => {
    if (!lab.done || !heading) return;
    if (focusIsFree() || document.activeElement?.closest('[data-card^="card"], .e8-sort')) heading.focus();
  });

  // XEM LẠI THÍ NGHIỆM: the focus follows what opens (its heading) and goes back to what opened it
  let reviewBtn = $state<HTMLElement>(), reviewHead = $state<HTMLElement>();
  async function openReview(stage: number) {
    const from = lab.review;
    lab.openReview(stage);
    await tick();
    if (stage >= 0) reviewHead?.focus();
    else if (from !== null && from >= 0) document.querySelector<HTMLElement>(`[data-review="${from}"]`)?.focus();
    else reviewHead?.focus();
  }
  async function closeReview() {
    lab.openReview(null);
    await tick();
    reviewBtn?.focus();
  }
</script>

{#if lab.done}
  <section class="finish" aria-labelledby="e8-finish">
    <h3 id="e8-finish" class="heading" tabindex="-1" bind:this={heading}>{md.finish.title}</h3>
    <p>{md.finish.line}</p>
  </section>

  <section class="card" aria-labelledby="e8-diagram">
    <h3 id="e8-diagram" class="heading">{app.diagramTitle}</h3>
    <ol class="diagram">
      {#each md.steps.slice(0, lab.diagramShown) as d, i (i)}<li>{d}</li>{/each}
    </ol>
  </section>

  <section class="conclusion" aria-labelledby="e8-conclusion">
    <h3 id="e8-conclusion" class="heading">{md.finish.conclusionTitle}</h3>
    <p>{md.finish.conclusion}</p>
  </section>

  <section class="card end" aria-labelledby="e8-end">
    <h3 id="e8-end" class="heading">{md.finish.end}</h3>
    <p class="end-tick">{md.finish.endTick}</p>
    <p>{md.finish.endLine}</p>
  </section>

  {#if lab.review === null}
    <button type="button" class="btn" bind:this={reviewBtn} onclick={() => openReview(-1)}>{md.buttons.review}</button>
  {:else if lab.review < 0}
    <section class="card review" aria-labelledby="e8-review">
      <h3 id="e8-review" class="heading" tabindex="-1" bind:this={reviewHead}>{md.buttons.review}</h3>
      <p class="hint">{app.reviewNote}</p>
      <p class="sub" id="e8-review-stages">{md.buttons.reviewStage}</p>
      <ul class="stages" aria-labelledby="e8-review-stages">
        {#each md.stageTitles as t, i (t)}
          <li><button type="button" class="btn stage-btn" data-review={i} onclick={() => openReview(i)}>{fmt(T8.reviewOf, t)}</button></li>
        {/each}
      </ul>
      <button type="button" class="btn" onclick={closeReview}>{app.reviewClose}</button>
    </section>
  {:else}
    <section class="card review" aria-labelledby="e8-review">
      <h3 id="e8-review" class="heading" tabindex="-1" bind:this={reviewHead}>{md.stageTitles[lab.review]}</h3>
      <p class="hint">{app.reviewNote}</p>
      {#each REVIEW[lab.review] as line, i (i)}<p>{line}</p>{/each}
      <div class="row">
        <button type="button" class="btn" onclick={() => openReview(-1)}>{app.reviewBack}</button>
        <button type="button" class="btn" onclick={closeReview}>{app.reviewClose}</button>
      </div>
    </section>
  {/if}
{:else if s.phase === PH.place}
  <section class="card" aria-labelledby="e8-prep">
    <h3 id="e8-prep" class="heading">{app.prepTitle}</h3>
    <ul class="ticks">
      <li class:done={s.malePlaced}>{md.labels.male}{#if s.malePlaced}<span class="tick" aria-hidden="true"> ✓</span>{/if}</li>
      <li class:done={s.femalePlaced}>{md.labels.female}{#if s.femalePlaced}<span class="tick" aria-hidden="true"> ✓</span>{/if}</li>
    </ul>
  </section>
{:else if s.phase === PH.sort}
  <section class="card e8-sort" aria-labelledby="e8-sort">
    <h3 id="e8-sort" class="heading">{md.sort.title}</h3>
    <ol class="slots">
      {#each md.sort.cards as c, i (i)}
        {@const slot = fmt(T8.slot, app.slotNumber, i + 1)}
        <li class:done={s.sorted[i]}>{s.sorted[i] ? fmt(T8.slotCard, slot, c) : slot}{#if s.sorted[i]}<span class="tick" aria-hidden="true"> ✓</span>{/if}</li>
      {/each}
    </ol>
  </section>
{:else}
  <section class="card" aria-labelledby="e8-stage">
    <h3 id="e8-stage" class="heading">{app.stageTitle}</h3>
    <p class="stage-name">{md.stageTitles[stage]}</p>
    {#if s.phase === PH.identify}
      <ul class="ticks">
        <li class:done={s.maleIdentified}>{md.labels.male}{#if s.maleIdentified}<span class="tick" aria-hidden="true"> ✓</span>{/if}</li>
        <li class:done={s.femaleIdentified}>{md.labels.female}{#if s.femaleIdentified}<span class="tick" aria-hidden="true"> ✓</span>{/if}</li>
      </ul>
    {:else if s.phase === PH.cells}
      <ul class="ticks">
        {#each ['sperm', 'egg'] as const as c (c)}
          {@const placed = c === 'sperm' ? s.spermPlaced : s.eggPlaced}
          {@const seen = c === 'sperm' ? s.spermObserved : s.eggObserved}
          <li class:done={placed}>
            {md.labels[c]}{#if seen}: {md.cellInfo[c]}{/if}{#if placed}<span class="tick" aria-hidden="true"> ✓</span>{/if}
          </li>
        {/each}
      </ul>
    {:else if markShown}
      <div class="mark">
        <p class="mark-name">{markShown.name}</p>
        <p>{markShown.msg}</p>
        {#each markShown.groups as g, j (j)}
          {#if g.lead}<p>{g.lead}</p>{/if}
          {#if g.items.length}<ul class="lines">{#each g.items as it (it)}<li>{it}</li>{/each}</ul>{/if}
        {/each}
      </div>
    {/if}
    {#if s.phase === PH.fetus && L.marksDone(s, 'fetus')}
      <ul class="ticks parts">
        {#each L.PARTS as p (p)}
          {@const on = s.fetusParts[p as keyof typeof s.fetusParts]}
          <li class:done={on}>{cap(md.parts[p as keyof typeof md.parts])}{#if on}<span class="tick" aria-hidden="true"> ✓</span>{/if}</li>
        {/each}
      </ul>
    {/if}
    {#if s.phase === PH.kitten && s.kittenClicked}
      <div class="mark">
        <p class="mark-name">{md.labels.kittenNew}</p>
        <ul class="lines">{#each md.newborn as n (n)}<li>{n}</li>{/each}</ul>
      </div>
    {/if}
    {#if s.phase === PH.growth && lab.compareOn}
      <ul class="ticks compare">
        {#each md.labels.compare as c, i (c)}
          <li class:done={s.compared[i]}>
            <span class="mark-name">{c}</span>{#if s.compared[i]}<span class="tick" aria-hidden="true"> ✓</span>{/if}
            {#if s.compared[i]}<span class="info">{compareInfo[i]}</span>{/if}
          </li>
        {/each}
      </ul>
    {/if}
  </section>
{/if}

<style>
  h3 { font-size: var(--fs-0); }
  .heading:focus { outline: none; }
  .heading:focus-visible { outline: 3px solid var(--ink); outline-offset: 3px; }
  .card, .finish, .conclusion, .mark { display: grid; gap: var(--sp-2); }
  .card, .finish { padding: var(--sp-3); border: 1px solid rgb(138 118 96 / 0.55); border-radius: var(--r-2); background: var(--paper-hi); }
  .stage-name, .mark-name, .sub, .end-tick { font-family: var(--font-head); font-weight: 700; }
  .hint { color: var(--ink-2); }
  ol, ul { margin: 0; padding: 0; list-style: none; }
  .ticks, .slots { display: grid; gap: var(--sp-1); }
  .ticks li, .slots li {
    padding: 0.15rem 0.5rem; border: 1px dashed rgb(138 118 96 / 0.7); border-radius: var(--r-1); font-family: var(--font-head); font-size: var(--fs-0);
  }
  .ticks li.done, .slots li.done { border-style: solid; border-color: var(--pine); background: rgb(63 125 98 / 0.12); }
  .compare li { display: grid; }
  .compare .info { font-family: var(--font-body); }
  .lines { list-style: disc; padding-inline-start: 1.25rem; }
  .tick { color: var(--pine); font-weight: 700; }
  .finish .heading { font-size: var(--fs-1); }
  .diagram { display: grid; justify-items: center; text-align: center; }
  .diagram li { position: relative; padding: 0.25rem 0.6rem; border: 1px solid var(--line); border-radius: var(--r-1); background: var(--paper); font-family: var(--font-head); font-weight: 700; }
  .diagram li + li { margin-top: 1.4em; }
  .diagram li + li::before { content: '↓' / ''; position: absolute; left: 50%; bottom: 100%; translate: -50% -0.1em; font-weight: 400; line-height: 1.3; }
  .conclusion { padding: var(--sp-2) var(--sp-3); border-left: 0.3rem solid var(--pine); background: rgb(63 125 98 / 0.1); border-radius: 0 var(--r-1) var(--r-1) 0; }
  .end-tick { color: var(--pine-dark); }
  .stages { display: grid; gap: var(--sp-1); }
  .stage-btn { width: 100%; justify-content: flex-start; text-align: start; font-weight: 600; }
  .row { display: flex; flex-wrap: wrap; gap: var(--sp-2); }
</style>
