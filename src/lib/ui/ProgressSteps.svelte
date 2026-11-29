<!-- The experiment's steps as stepStates() gives them. They only show progress (not buttons): a list with the state
     of each step in words and aria-current on the active one. Where the full row does not fit, a compact line
     ("Bước 2/4: …") opens the list below it. -->
<script lang="ts">
  import { SHARED, fmt } from '$lib/content/shared';
  import type { Lab } from '$lib/core/lab.svelte';

  let { lab, compact = false }: { lab: Lab; compact?: boolean } = $props();
  const P = SHARED.progress;
  const id = 'lab-steps';
  let open = $state(false);
  let btn = $state<HTMLButtonElement>();
  const states = $derived(lab.steps);
  /** the step the student is on: the active one, else the first open one, else the last one done */
  const cur = $derived.by(() => {
    const a = states.indexOf('active');
    if (a >= 0) return a;
    const o = states.indexOf('open');
    if (o >= 0) return o;
    return Math.max(0, states.lastIndexOf('done'));
  });
  $effect(() => {
    if (!compact) open = false;
  });
  function onkeydown(e: KeyboardEvent) {
    if (e.key === 'Escape' && open) {
      open = false;
      btn?.focus();
      e.stopPropagation();
    }
  }
</script>

{#snippet list(cls: string)}
  <ol class="steps {cls}" id={cls === 'pop' ? id : undefined} aria-label={P.label}>
    {#each lab.stepNames as name, i (i)}
      {@const st = states[i] ?? 'locked'}
      <li class="step {st}" aria-current={st === 'active' ? 'step' : undefined}>
        <span class="dot" aria-hidden="true">{st === 'done' ? '✓' : i + 1}</span>
        <span class="words"><span class="name">{name}</span><span class="visually-hidden">: </span><span class="state">{P[st]}</span></span>
      </li>
    {/each}
  </ol>
{/snippet}

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="progress" class:compact {onkeydown}>
  {#if compact}
    <button bind:this={btn} type="button" class="line paper" aria-expanded={open} aria-controls={id} onclick={() => (open = !open)}>
      <span class="text">{fmt(P.compact, cur + 1, lab.stepNames.length, lab.stepNames[cur] ?? '')}</span>
      <svg class="chev" class:up={open} viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" /></svg>
    </button>
    {#if open}<div class="popover paper">{@render list('pop')}</div>{/if}
  {:else}
    {@render list('row paper')}
  {/if}
</div>

<style>
  .progress { position: relative; display: flex; justify-content: center; pointer-events: none; }
  .progress > :global(*) { pointer-events: auto; }
  .steps { list-style: none; margin: 0; padding: 0; }
  .row { display: flex; gap: var(--sp-2); padding: var(--sp-2) var(--sp-3); margin-top: var(--sp-2); border-radius: var(--r-2); }
  .step { display: flex; align-items: center; gap: var(--sp-2); min-width: 0; flex: 0 1 auto; max-width: 13rem; }
  .row .step + .step::before {
    content: ''; flex: none; width: 1rem; height: 2px; background: var(--line); margin-right: var(--sp-1);
  }
  .dot {
    flex: none; display: grid; place-items: center; width: 1.9rem; height: 1.9rem; border-radius: 50%;
    background: var(--paper-3); border: 2px solid var(--line); font-weight: 700; line-height: 1;
  }
  .step.done .dot { background: var(--pine); border-color: var(--pine); color: var(--white); }
  .step.active .dot { background: var(--coral-dark); border-color: var(--coral-dark); color: var(--white); box-shadow: 0 0 0 3px var(--paper), 0 0 0 5px var(--coral-dark); }
  .step.open .dot { background: var(--paper-hi); border-color: var(--ink); }
  .words { display: grid; line-height: 1.2; min-width: 0; }
  .name { font-weight: 700; }
  .state { color: var(--ink-2); }
  .step.active .state { color: var(--coral-dark); font-weight: 700; }
  .step.done .state { color: var(--pine-dark); }

  .line {
    display: inline-flex; align-items: center; gap: var(--sp-2); max-width: 100%; min-height: var(--target);
    margin: var(--sp-2) var(--sp-3) 0; padding: var(--sp-1) var(--sp-3); font-weight: 700; line-height: 1.3; text-align: left; cursor: pointer;
  }
  .line .text { min-width: 0; }
  .chev { flex: none; width: 1.25rem; height: 1.25rem; transition: transform 150ms; }
  .chev.up { transform: rotate(180deg); }
  .popover {
    position: absolute; z-index: 20; top: 100%; left: 50%; translate: -50% 0; margin-top: var(--sp-2);
    width: max-content; max-width: min(24rem, calc(100vw - 2 * var(--sp-3))); max-height: 60dvh; overflow: auto; padding: var(--sp-3);
    box-shadow: var(--shadow-lift);
  }
  .pop { display: grid; gap: var(--sp-2); }
  .pop .step { max-width: none; }
</style>
