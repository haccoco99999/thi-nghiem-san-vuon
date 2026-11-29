<!-- Experiment 4's part of the side panel: the two topics (TRAO ĐỔI KHÍ, TRAO ĐỔI NƯỚC, THỨC ĂN VÀ CHẤT THẢI) with
     what each shows and its marks; the card "BÊN TRONG CƠ THỂ CHUỘT" whose four lines come one by one; and at the end
     the results: the six ticked lines, KẾT QUẢ QUAN SÁT (the arrows and the diagram), the conclusion with its
     keywords, the table BẢNG TỔNG HỢP and the button XEM LẠI TƯƠNG TÁC. -->
<script lang="ts">
  import type TEXT from '$lib/content/exp4';
  import { focusIsFree } from '$lib/core/drag';
  import type { Exp4Lab } from './lab.svelte';

  let { lab }: { lab: Exp4Lab } = $props();
  const md = $derived(lab.text.md as (typeof TEXT)['md']), app = $derived(lab.text.app as (typeof TEXT)['app']);
  const s = $derived(lab.logic);
  const TOPICS = ['air', 'wfw'] as const;
  const AIR = ['o2', 'co2'] as const, WFW = ['food', 'water', 'waste', 'urine'] as const;
  const showAir = $derived(s.placed && (s.topic === 'air' || s.oxygenIn));
  const showWfw = $derived(s.placed && (s.topic === 'wfw' || s.foodIn));

  // the results take the place of the topics: the focus goes to their heading (unless it is somewhere useful)
  let heading = $state<HTMLElement>();
  $effect(() => {
    if (!lab.done || !heading) return;
    if (focusIsFree() || document.activeElement?.closest('.e4-topics')) heading.focus();
  });
</script>

{#if lab.done}
  <section class="finish" aria-labelledby="e4-finish">
    <h3 id="e4-finish" class="heading" tabindex="-1" bind:this={heading}>{md.finish.title}</h3>
    <p class="sub">{md.finish.sub}</p>
    <ul class="ticks">{#each md.finish.lines as line (line)}<li><span class="tick" aria-hidden="true">✓</span> {line}</li>{/each}</ul>
    <button type="button" class="btn btn-primary replay" onclick={() => lab.replay()}>{md.finish.replay}</button>
  </section>

  <section class="card" aria-labelledby="e4-result">
    <h3 id="e4-result" class="heading">{md.result.title}</h3>
    <ul class="flows">
      {#each md.result.inFlows as f (f)}<li class="in">{f}</li>{/each}
      {#each md.result.outFlows as f (f)}<li class="out">{f}</li>{/each}
    </ul>
    <ol class="diagram">
      {#each md.result.diagram as d, i (i)}<li class:rat={i === 2} class:stuff={i % 2 === 1}>{d}</li>{/each}
    </ol>
  </section>

  <section class="conclusion" aria-labelledby="e4-conclusion">
    <h3 id="e4-conclusion" class="heading">{app.conclusionTitle}</h3>
    <p>{md.conclusion}</p>
    <ul class="keys">{#each md.keywords as k (k)}<li>{k}</li>{/each}</ul>
  </section>

  <section class="learned" aria-labelledby="e4-learned">
    <h3 id="e4-learned" class="heading">{app.learnedTitle}</h3>
    <div class="wrap">
      <table>
        <thead><tr>{#each md.summary.head as h (h)}<th scope="col">{h}</th>{/each}</tr></thead>
        <tbody>
          {#each md.summary.rows as r, i (i)}<tr><th scope="row">{r[0]}</th><td>{r[1]}</td><td>{r[2]}</td></tr>{/each}
        </tbody>
      </table>
    </div>
  </section>
{:else}
  <section class="e4-topics" aria-labelledby="e4-choose">
    <h3 id="e4-choose" class="heading">{app.chooseTopic}</h3>
    {#each TOPICS as t (t)}
      {@const st = lab.topicState(t)}
      <button
        type="button"
        class="btn topic"
        data-topic={t}
        class:active={st === 'active'}
        aria-disabled={st === 'locked' ? 'true' : undefined}
        aria-describedby={st === 'locked' ? 'e4-locked' : undefined}
        aria-current={st === 'active' ? 'step' : undefined}
        onclick={() => lab.chooseTopic(t)}
      >
        <span>{md.topics[t]}</span>{#if st === 'done'}<span class="tick" aria-hidden="true"> ✓</span>{/if}
      </button>
    {/each}
    {#if !s.placed}<span id="e4-locked" class="hint">{md.msg.mouseFirst}</span>{:else}<span class="hint">{app.tapMouse}</span>{/if}
  </section>

  {#if showAir}
    <section class="card" aria-labelledby="e4-air">
      <h3 id="e4-air" class="heading">{md.resp.mode}</h3>
      <span class="path">{md.resp.view}</span>
      <p>{md.resp.info}</p>
      <p class="note">{md.resp.noPhoto}</p>
      <ul class="marks">
        {#each AIR as k (k)}<li class={lab.sub(k)}>{lab.sub(k) === 'done' ? md.right[k].mark : md.labels[k]}</li>{/each}
      </ul>
      {#if s.airDone}
        <div class="done">
          <strong>{md.airDone.mark}</strong>
          <span>{md.airDone.in}</span>
          <span>{md.airDone.out}</span>
          <p>{md.airDone.text}</p>
        </div>
      {/if}
    </section>
  {/if}

  {#if showWfw}
    <section class="card" aria-labelledby="e4-wfw">
      <h3 id="e4-wfw" class="heading">{md.topics.wfw}</h3>
      <ul class="marks">
        {#each WFW as k (k)}<li class={lab.sub(k)}>{lab.sub(k) === 'done' ? md.right[k].mark : md.labels[k]}</li>{/each}
      </ul>
      {#if lab.flowsShown > 0}
        <div class="body" role="group" aria-labelledby="e4-body">
          <h4 id="e4-body">{app.bodyTitle}</h4>
          <ol>{#each app.bodyFlows.slice(0, lab.flowsShown) as f (f)}<li>{f}</li>{/each}</ol>
        </div>
      {/if}
      {#if s.wfwDone}
        <div class="done">
          <strong>{md.wfw.done}</strong>
          <p>{md.wfw.text}</p>
        </div>
      {/if}
    </section>
  {/if}
{/if}

<style>
  h3 { font-size: var(--fs-0); }
  h4 { font-size: var(--fs-0); font-weight: 700; }
  .heading:focus { outline: none; }
  .heading:focus-visible { outline: 3px solid var(--ink); outline-offset: 3px; }
  .e4-topics, .card, .finish, .learned, .conclusion { display: grid; gap: var(--sp-2); }
  .card, .finish { padding: var(--sp-3); border: 1px solid rgb(138 118 96 / 0.55); border-radius: var(--r-2); background: var(--paper-hi); }
  .topic { width: 100%; justify-content: flex-start; text-align: left; white-space: normal; }
  .topic.active { border-color: var(--pine); box-shadow: inset 0.3rem 0 0 var(--pine); }
  .topic[aria-disabled='true'] { opacity: 0.6; cursor: not-allowed; }
  .hint, .note { color: var(--ink-2); }
  .path { font-family: var(--font-head); font-weight: 700; }
  .marks { display: flex; flex-wrap: wrap; gap: var(--sp-1); margin: 0; padding: 0; list-style: none; }
  .marks li { padding: 0.15rem 0.5rem; border: 1px dashed rgb(138 118 96 / 0.7); border-radius: var(--r-1); font-family: var(--font-head); font-size: var(--fs-0); }
  .marks li.active { border-style: solid; border-color: var(--ink); }
  .marks li.done { border-style: solid; border-color: var(--pine); background: rgb(63 125 98 / 0.12); }
  .done { display: grid; gap: var(--sp-1); padding: var(--sp-2); border-left: 0.3rem solid var(--pine); background: rgb(63 125 98 / 0.1); }
  .body { display: grid; gap: var(--sp-1); padding: var(--sp-2); border: 1px solid var(--line); border-radius: var(--r-1); background: var(--paper); }
  ol, ul { margin: 0; padding-left: 1.25rem; }
  .sub { font-family: var(--font-head); font-weight: 700; }
  .ticks { list-style: none; padding: 0; display: grid; gap: 0.2rem; }
  .tick { color: var(--pine); font-weight: 700; }
  .replay { width: 100%; }
  .flows { display: grid; gap: 0.2rem; }
  .flows .out { color: var(--ink); }
  .diagram { list-style: none; padding: 0; display: grid; gap: 0.15rem; justify-items: center; text-align: center; }
  .diagram li { padding: 0.25rem 0.6rem; border: 1px solid var(--line); border-radius: var(--r-1); background: var(--paper); font-family: var(--font-head); }
  .diagram li.stuff { border: 0; background: none; font-family: inherit; font-weight: 600; }
  .diagram li.stuff::before { content: '↓ '; }
  .diagram li.stuff::after { content: ' ↓'; }
  .diagram li.rat { border-color: var(--pine); border-width: 2px; }
  .conclusion { padding: var(--sp-2) var(--sp-3); border-left: 0.3rem solid var(--pine); background: rgb(63 125 98 / 0.1); border-radius: 0 var(--r-1) var(--r-1) 0; }
  .conclusion p { font-weight: 600; }
  .keys { list-style: none; padding: 0; display: flex; flex-wrap: wrap; gap: var(--sp-1); }
  .keys li { padding: 0.15rem 0.5rem; border-radius: var(--r-1); background: var(--paper-hi); font-family: var(--font-head); font-weight: 700; }
  .wrap { container-type: inline-size; overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; background: var(--paper-hi); }
  th, td { padding: var(--sp-2); border-bottom: 1px solid rgb(138 118 96 / 0.45); text-align: left; vertical-align: top; }
  thead th { font-family: var(--font-head); border-bottom: 2px solid var(--line); }
  @container (max-width: 22rem) {
    th, td { padding: var(--sp-1); }
  }
</style>
