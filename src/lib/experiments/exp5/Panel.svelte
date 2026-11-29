<!-- Experiment 5's part of the side panel: the three buttons of the experiment (QUAN SÁT CẤU TẠO HOA once the
     magnifier is on the flower, THỰC HIỆN THỤ PHẤN once the flower is open, BẮT ĐẦU QUAN SÁT SỰ TẠO QUẢ VÀ HẠT once
     the pollination began), each locked with its reason until its turn and ticked once done; the parts looked at so
     far (BỘ PHẬN CỦA HOA); and at the end the results: HOÀN THÀNH, the nine conclusions, the knowledge diagram and the
     closing chain. -->
<script lang="ts">
  import { tick } from 'svelte';
  import type TEXT from '$lib/content/exp5';
  import { SHARED } from '$lib/content/shared';
  import { focusIsFree, focusItem } from '$lib/core/drag';
  import { partText, type Btn, type Exp5Lab } from './lab.svelte';

  let { lab }: { lab: Exp5Lab } = $props();
  const md = $derived(lab.text.md as (typeof TEXT)['md']), app = $derived(lab.text.app as (typeof TEXT)['app']);
  const s = $derived(lab.logic);
  /** the buttons there are so far (each comes with the step before it) */
  const btns = $derived<Btn[]>([...(s.lens || s.cut ? ['structure' as const] : []), ...(s.cut ? ['pollinate' as const] : []), ...(s.pollStarted ? ['lapse' as const] : [])]);

  /** the first of these that takes the focus (nothing in a closed bottom sheet can) */
  function focusFirst(...els: (HTMLElement | null | undefined)[]) {
    for (const el of els) {
      el?.focus();
      if (el && document.activeElement === el) return;
    }
  }
  const handle = () => document.querySelector<HTMLElement>('[aria-controls="panel-more"]');
  const rest = () => document.querySelector<HTMLElement>('[data-focus-rest]');
  const btnEl = (b: Btn) => document.querySelector<HTMLElement>(`[data-btn="${b}"]`);

  /** a button whose job is now done hands the focus to what comes next: the stick's card (the pollination), TẠM DỪNG
   *  (the fast forward); QUAN SÁT CẤU TẠO HOA keeps it until the first dot takes it (Overlay) */
  async function press(b: Btn) {
    const was = lab.btnDone(b);
    lab.press(b);
    if (was || !lab.btnDone(b)) return;
    await tick();
    if (b === 'pollinate') focusItem('stick');
    else if (b === 'lapse') focusFirst(document.querySelector<HTMLElement>('.mid-top button.pause'), rest());
  }

  // the male cell went into the ovule (its button is gone; the zone buttons put the focus on a tray card): the next
  // thing to do is the fast forward, so its button takes the focus once the frame has placed it
  let fertilized = false;
  $effect(() => {
    const f = s.fertilized;
    if (f && !fertilized) {
      void tick().then(() => tick()).then(() => {
        const a = document.activeElement;
        if (focusIsFree() || a?.matches('[data-card], [data-zone]')) focusFirst(btnEl('lapse'), handle(), rest());
      });
    }
    fertilized = f;
  });

  // the results take the place of the buttons: the focus goes to their heading (unless it is somewhere useful)
  let heading = $state<HTMLElement>();
  $effect(() => {
    if (!lab.done || !heading) return;
    if (focusIsFree()) heading.focus();
  });
</script>

{#if lab.done}
  <section class="finish" aria-labelledby="e5-finish">
    <h3 id="e5-finish" class="heading" tabindex="-1" bind:this={heading}>{md.finish.title}</h3>
    <h4 id="e5-result">{md.result.title}</h4>
    <ol class="lines" aria-labelledby="e5-result">
      {#each md.result.lines as line (line)}<li>{line}</li>{/each}
    </ol>
  </section>

  <section class="card" aria-labelledby="e5-diagram">
    <h3 id="e5-diagram" class="heading">{md.result.diagramTitle}</h3>
    <ol class="diagram">
      {#each md.result.diagram as row, i (i)}
        <li class:pair={row.some((r) => r.includes('→'))}>
          {#each row as box, j (box)}
            {#if j > 0}
              {#if row[0].includes('→')}<span class="visually-hidden">, </span>{:else}<span class="arrow" aria-hidden="true">→</span><span class="visually-hidden"> → </span>{/if}
            {/if}
            <span class="box" class:key={i === 7 || i === md.result.diagram.length - 1}>{box}</span>
          {/each}
        </li>
      {/each}
    </ol>
  </section>

  <section class="conclusion" aria-labelledby="e5-conclusion">
    <h3 id="e5-conclusion" class="heading">{app.results}</h3>
    <p>{md.finish.chain}</p>
  </section>
{:else}
  {#if btns.length}
    <div class="btns">
      {#each btns as b (b)}
        {@const why = lab.lockReason(b)}
        {@const done = lab.btnDone(b)}
        <button
          type="button"
          class="btn stage"
          class:btn-primary={!why && !done}
          class:done
          data-btn={b}
          data-done={done ? '' : undefined}
          aria-disabled={why ? 'true' : undefined}
          aria-describedby={why ? `e5-why-${b}` : undefined}
          onclick={() => press(b)}
        >
          <span>{md.buttons[b]}</span>{#if done}<span class="tick" aria-hidden="true"> ✓</span><span class="visually-hidden"> ({SHARED.progress.done})</span>{/if}
        </button>
        {#if why}<span id="e5-why-{b}" class="hint">{why}</span>{/if}
      {/each}
    </div>
  {/if}

  {#if s.cut}
    <section class="card" aria-labelledby="e5-parts">
      <h3 id="e5-parts" class="heading">{app.partsTitle} <span class="count">({lab.seen.length}/8)</span></h3>
      {#if lab.seen.length}
        <ol class="parts">
          {#each lab.seen as p (p)}<li class:lit={lab.lit === p}>{partText(p)}</li>{/each}
        </ol>
      {/if}
    </section>
  {/if}
{/if}

<style>
  h3 { font-size: var(--fs-0); }
  h4 { font-size: var(--fs-0); font-weight: 700; font-family: var(--font-head); }
  .heading:focus { outline: none; }
  .heading:focus-visible { outline: 3px solid var(--ink); outline-offset: 3px; }
  .btns, .card, .finish, .conclusion { display: grid; gap: var(--sp-2); }
  .card, .finish { padding: var(--sp-3); border: 1px solid rgb(138 118 96 / 0.55); border-radius: var(--r-2); background: var(--paper-hi); }
  .stage { width: 100%; justify-content: flex-start; text-align: left; white-space: normal; }
  .stage[aria-disabled='true'] { opacity: 0.6; cursor: not-allowed; }
  .stage.done { border-color: var(--pine); }
  .tick { color: var(--pine); font-weight: 700; }
  .hint { color: var(--ink-2); margin-top: calc(-1 * var(--sp-1)); }
  .count { font-family: var(--font-body, inherit); font-weight: 600; color: var(--ink-2); }
  ol { margin: 0; padding-left: 1.4rem; display: grid; gap: 0.25rem; }
  .parts li.lit { font-weight: 700; }
  .lines li { padding-left: 0.1rem; }
  .diagram { list-style: none; padding: 0; gap: 0; justify-items: center; text-align: center; }
  .diagram li { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 0.25rem; }
  .diagram li + li::before { content: '↓' / ''; display: block; flex-basis: 100%; font-weight: 700; color: var(--ink-2); line-height: 1.3; }
  .diagram li.pair { gap: var(--sp-2); }
  .box { padding: 0.2rem 0.55rem; border: 1px solid var(--line); border-radius: var(--r-1); background: var(--paper); font-family: var(--font-head); font-weight: 700; }
  .box.key { border-color: var(--pine); border-width: 2px; }
  .arrow { font-weight: 700; }
  .conclusion { padding: var(--sp-2) var(--sp-3); border-left: 0.3rem solid var(--pine); background: rgb(63 125 98 / 0.1); border-radius: 0 var(--r-1) var(--r-1) 0; }
  .conclusion p { font-weight: 600; }
</style>
