<!-- Experiment 2's part of the side panel: CHỌN NỘI DUNG (the two topics, locked until the pot is on the table, the
     next one pointed at once the other is done), each topic's two parts and what each part showed (its diagram and
     sentence); at the end, in their place, the results: the conclusion, what the student learned, the summary table
     and TƯƠNG TÁC TỔNG HỢP with every flow. -->
<script lang="ts">
  import type TEXT from '$lib/content/exp2';
  import { focusIsFree } from '$lib/core/drag';
  import type { Exp2Lab } from './lab.svelte';
  import { SUBS, type Sub, type Topic } from './rules';

  let { lab }: { lab: Exp2Lab } = $props();
  const md = $derived(lab.text.md as (typeof TEXT)['md']), app = $derived(lab.text.app as (typeof TEXT)['app']);
  const TOPICS: Topic[] = ['air', 'water'];
  const s = $derived(lab.state);
  const word = (st: string) => (st === 'locked' || st === 'active' || st === 'done' ? md.stateNames[st] : '');

  // the results take the place of the controls: focus that was on them goes to the results' title
  let heading = $state<HTMLElement>();
  $effect(() => {
    if (lab.finished && heading && focusIsFree()) heading.focus();
  });

  /** the summary table fits the panel; if it ever cannot (very large text, wider letter spacing) its box scrolls
   *  sideways and becomes a named region in the Tab order, so the keyboard can scroll it too */
  function scroller(el: HTMLElement) {
    const fit = () => {
      if (el.scrollWidth > el.clientWidth + 1) {
        el.tabIndex = 0;
        el.setAttribute('role', 'region');
        el.setAttribute('aria-labelledby', 'e2-table');
      } else for (const a of ['tabindex', 'role', 'aria-labelledby']) el.removeAttribute(a);
    };
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return { destroy: () => ro.disconnect() };
  }
</script>

{#if lab.finished}
  <section class="results" aria-labelledby="e2-finish">
    <h3 id="e2-finish" class="heading title" tabindex="-1" bind:this={heading}>{md.finish.title}</h3>
    <div class="card">
      <h4 class="heading">{md.finish.conclusionTitle}</h4>
      <p>{md.conclusion}</p>
    </div>
    <div class="card">
      <h4 class="heading">{app.learnedTitle}</h4>
      <ul>{#each md.learned as line (line)}<li>{line}</li>{/each}</ul>
    </div>
    <div class="wrap" use:scroller>
      <table>
        <caption id="e2-table" class="heading">{app.tableTitle}</caption>
        <thead><tr>{#each md.summary.head as h (h)}<th scope="col">{h}</th>{/each}</tr></thead>
        <tbody>
          {#each md.summary.rows as row (row[0])}<tr><th scope="row">{row[0]}</th><td>{row[1]}</td><td>{row[2]}</td></tr>{/each}
        </tbody>
      </table>
    </div>
    <button type="button" class="btn btn-primary wide" onclick={() => lab.synthesis()}>
      {lab.seenSynth ? md.finish.review : md.finish.synthesis}
    </button>
    {#if lab.synth}
      <dl class="card flows" aria-label={md.finish.synthesis}>
        <dt>{md.flows.air}</dt>
        <dd>{md.flows.resp}: {md.flows.respFlow}</dd>
        <dd>{md.flows.photo}: {md.flows.photoFlow}</dd>
        <dt>{md.flows.water}</dt>
        <dd>{md.flows.soilFlow}</dd>
        <dt>{md.flows.minerals}</dt>
        <dd>{md.flows.soilFlow}</dd>
      </dl>
    {/if}
  </section>
{:else}
  <section class="topics" aria-labelledby="e2-topics">
    <h3 id="e2-topics" class="heading">{app.chooseTopic}</h3>
    <!-- why the topics are locked, for screen readers (the task line says it too) -->
    {#if !s.placed}<span id="e2-locked" class="visually-hidden">{md.msg.potOff}</span>{/if}
    {#each TOPICS as t (t)}
      {@const st = lab.topicState(t)}
      {@const next = lab.next === t}
      <button
        type="button"
        class="btn topic"
        class:btn-primary={st === 'active'}
        class:btn-done={st === 'done'}
        class:next
        aria-disabled={st === 'locked'}
        aria-pressed={st === 'active'}
        aria-describedby={st === 'locked' ? 'e2-locked' : next ? 'e2-next' : undefined}
        data-topic={t}
        onclick={() => lab.chooseTopic(t)}
      >
        <span>{md.topics[t]}</span>
        {#if word(st)}<span class="state">{word(st)}</span>{/if}
      </button>
      {#if next}<span id="e2-next" class="next-note">{lab.nextText}</span>{/if}

      {#if s.topic === t}
        {#if t === 'water'}<span class="note">{md.wm.intro}</span><span class="diagram">{md.wm.diagram}</span>{/if}
        <div class="subs" role="group" aria-labelledby={`e2-subs-${t}`}>
          <h4 id={`e2-subs-${t}`} class="sub-title">{t === 'air' ? app.chooseGas : app.choosePart}</h4>
          {#each SUBS[t] as n (n)}
            {@const ss = lab.subState(n as Sub)}
            <button
              type="button"
              class="btn sub"
              class:btn-primary={ss === 'active'}
              class:btn-done={ss === 'done'}
              aria-pressed={ss === 'active'}
              data-sub={n}
              onclick={() => lab.chooseSub(n as Sub)}
            >
              <span>{md.subs[n]}</span>
              {#if ss !== 'open'}<span class="state">{word(ss)}</span>{/if}
            </button>
          {/each}
        </div>
        {#if t === 'air'}
          {#if s.process === 'photo'}<span class="note">{md.photo.running}</span>{/if}
          {#if s.process}<span class="hint">{app.dragHint}</span>{/if}
          {#if s.resp.done}<div class="card done"><strong>{md.resp.done}</strong><span class="diagram">{md.resp.diagram}</span><span>{md.resp.text}</span></div>{/if}
          {#if s.photo.done}<div class="card done"><strong>{md.photo.done}</strong><span class="diagram">{md.photo.diagram}</span><span>{md.photo.text}</span></div>{/if}
        {:else}
          {#if s.part === 'minerals'}<span class="note tool">{md.wm.mineralsTool}</span>{/if}
          {#if s.water}<div class="card done"><strong>{md.wm.waterMark}</strong><span>{md.wm.waterText}</span></div>{/if}
          {#if s.minerals}<div class="card done"><strong>{md.wm.mineralsMark}</strong></div>{/if}
        {/if}
      {/if}
      {#if t === 'air' && s.airDone && s.topic !== 'air'}
        <div class="card done"><strong>{md.airDone.mark}</strong><span>{md.airDone.text}</span></div>
      {/if}
      {#if t === 'water' && s.wmDone}
        <div class="card done"><strong>{md.wm.done}</strong><span class="diagram">{md.wm.diagram}</span><span>{md.wm.text}</span></div>
      {/if}
    {/each}
    {#if s.airDone && s.topic === 'air'}
      <div class="card done"><strong>{md.airDone.mark}</strong><span>{md.airDone.text}</span></div>
    {/if}
  </section>
  {#if s.placed && lab.view === 'table'}<span class="hint">{app.tapParts}</span>{/if}
{/if}

<style>
  .topics, .results { display: grid; gap: var(--sp-2); }
  h3 { font-size: var(--fs-0); }
  .title { font-size: var(--fs-2); color: var(--pine-dark); }
  .results h3:focus { outline: none; }
  .results h3:focus-visible { outline: 3px solid var(--ink); outline-offset: 3px; }
  h4 { font-size: var(--fs-0); }
  .topic, .sub, .wide { width: 100%; flex-wrap: wrap; justify-content: space-between; text-align: left; }
  .wide { justify-content: center; text-align: center; }
  .state { font-weight: 600; font-size: 0.875em; }
  /* the topic to do next: a coral ring that pulses gently (the sentence under it says it in words) */
  .next { box-shadow: 0 0 0 3px var(--paper), 0 0 0 6px var(--coral-dark); animation: pulse 1.6s ease-in-out infinite alternate; }
  @keyframes pulse { to { box-shadow: 0 0 0 3px var(--paper), 0 0 0 8px var(--coral); } }
  .next-note { display: block; color: var(--coral-darker); font-weight: 700; }
  .subs { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 9rem), 1fr)); gap: var(--sp-2); padding: var(--sp-2); border-left: 0.3rem solid var(--line); }
  .sub-title { grid-column: 1 / -1; font-weight: 700; }
  .note, .hint { display: block; }
  .hint { color: var(--ink-2); }
  .tool { justify-self: start; padding: 0.1em 0.6em; border: 2px dashed var(--coral-dark); border-radius: var(--r-1); font-weight: 700; }
  .diagram { display: block; font-family: var(--font-head); font-weight: 700; letter-spacing: 0.02em; }
  .card { display: grid; gap: var(--sp-1); padding: var(--sp-2) var(--sp-3); border: 1px solid rgb(138 118 96 / 0.55); border-radius: var(--r-2); background: var(--paper-hi); }
  .done { border-left: 0.3rem solid var(--pine); }
  .done strong { color: var(--pine-dark); }
  ul { margin: 0; padding-left: 1.25rem; }
  .wrap { container-type: inline-size; overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; background: var(--paper-hi); }
  caption { text-align: left; font-size: var(--fs-0); padding-bottom: var(--sp-1); }
  th, td { padding: var(--sp-2); border-bottom: 1px solid rgb(138 118 96 / 0.45); text-align: left; vertical-align: top; }
  thead th { font-family: var(--font-head); border-bottom: 2px solid var(--line); }
  .wrap:focus-visible { outline: 3px solid var(--ink); outline-offset: 2px; }
  /* a narrow panel (a phone held sideways): the three columns keep their longest words ("cacbonic") side by side */
  @container (max-width: 22rem) {
    th, td { padding: var(--sp-1) 0.2rem; font-size: 1rem; }
  }
  .flows { margin: 0; }
  dt { font-weight: 700; }
  dd { margin: 0; font-family: var(--font-head); letter-spacing: 0.02em; }
</style>
