<!-- KHAY DỤNG CỤ: the tool cards. A card is dragged onto the 3D scene (drag.ts) or picked with a click, a tap, Enter or
     Space (aria-pressed), and then placed with the zone buttons over the scene (DropZones.svelte). A column on the
     left of wide screens, a strip that scrolls sideways (with a finger, or with its arrow buttons) on the others. -->
<script lang="ts">
  import { tick } from 'svelte';
  import { SHARED } from '$lib/content/shared';
  import { dragCard } from '$lib/core/drag';
  import { reducedMotion } from '$lib/core/motion';
  import type { Lab } from '$lib/core/lab.svelte';
  import { trayIcon } from './tray-icons';

  let { lab, strip = false, el = $bindable() }: { lab: Lab; strip?: boolean; el?: HTMLElement } = $props();
  let scroller = $state<HTMLElement>();
  let canL = $state(false), canR = $state(false);

  function measure() {
    const s = scroller;
    if (!s || !strip) return void (canL = canR = false);
    canL = s.scrollLeft > 2;
    canR = s.scrollLeft + s.clientWidth < s.scrollWidth - 2;
  }
  $effect(() => {
    void strip;
    void lab.tray.length;
    const s = scroller;
    if (!s) return;
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(s);
    if (s.firstElementChild) ro.observe(s.firstElementChild);
    return () => ro.disconnect();
  });
  function scrollStrip(dir: number) {
    const s = scroller;
    s?.scrollBy({ left: dir * s.clientWidth * 0.8, behavior: reducedMotion() ? 'auto' : 'smooth' });
  }
  async function pick(id: string) {
    if (!lab.ready) return;
    lab.pick(id);
    if (lab.picked !== id) return;
    await tick();
    document.querySelector<HTMLElement>('[data-zone]')?.focus();
  }
</script>

<aside class="tray paper" class:strip bind:this={el} aria-labelledby="tray-heading">
  <h2 id="tray-heading" class="heading">{SHARED.trayHeader}</h2>
  <div class="track">
    <div class="scroller" bind:this={scroller} onscroll={measure}>
      <ul>
        {#each lab.tray as c (c.id)}
          <li>
            <button
              type="button"
              class="card"
              class:used={c.used}
              class:picked={lab.picked === c.id}
              class:lifted={lab.dragging === c.id}
              data-card={c.id}
              aria-pressed={lab.picked === c.id}
              aria-disabled={lab.ready ? undefined : 'true'}
              onclick={() => pick(c.id)}
              use:dragCard={{ lab, id: c.id, label: c.label, icon: trayIcon(c.icon) }}
            >
              <span class="icon" aria-hidden="true">{@html trayIcon(c.icon)}</span>
              <span class="label">{c.label}</span>
              {#if c.used}<span class="tick" aria-hidden="true">✓</span><span class="visually-hidden"> ({SHARED.tray.used})</span>{/if}
            </button>
          </li>
        {/each}
      </ul>
    </div>
    {#if canL}
      <button type="button" class="nudge left" tabindex="-1" aria-label={SHARED.tray.scrollLeft} onclick={() => scrollStrip(-1)}>
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" /></svg>
      </button>
    {/if}
    {#if canR}
      <button type="button" class="nudge right" tabindex="-1" aria-label={SHARED.tray.scrollRight} onclick={() => scrollStrip(1)}>
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" /></svg>
      </button>
    {/if}
  </div>
</aside>

<style>
  .tray {
    position: relative; container-type: inline-size; display: grid; grid-template-rows: auto minmax(0, 1fr);
    gap: var(--sp-2); min-height: 0; padding: var(--sp-3); border-radius: var(--r-2);
  }
  h2 { font-size: var(--fs-1); letter-spacing: 0.04em; }
  .track { position: relative; display: grid; grid-template-rows: minmax(0, 1fr); min-height: 0; }
  .scroller { min-height: 0; overflow-y: auto; overscroll-behavior: contain; margin: -0.4rem; padding: 0.4rem; }
  ul { list-style: none; margin: 0; padding: 0; display: grid; gap: var(--sp-2); }
  .card {
    position: relative; display: flex; align-items: center; gap: var(--sp-2); width: 100%; min-height: 3.5rem;
    padding: var(--sp-2); border: 2px solid var(--line); border-radius: var(--r-1); background: var(--paper-hi);
    text-align: left; font-weight: 600; line-height: 1.25; cursor: grab; touch-action: pan-y; user-select: none;
    -webkit-user-select: none; -webkit-touch-callout: none; transition: transform 120ms, box-shadow 120ms, background-color 120ms;
  }
  .card:hover { background: var(--white); box-shadow: var(--shadow); }
  .card[aria-disabled='true'] { cursor: progress; }
  .card.used { border-color: var(--pine); }
  .card.picked { border-color: var(--coral-dark); background: var(--paper-2); box-shadow: 0 0 0 2px var(--coral-dark), var(--shadow-lift); transform: translateY(-2px); }
  .card.lifted { opacity: 0.45; }
  .icon { flex: none; }
  .icon :global(svg) { width: 2.25rem; height: 2.25rem; }
  .label { min-width: 0; }
  .tick {
    position: absolute; right: -0.4rem; top: -0.4rem; display: grid; place-items: center; width: 1.4rem; height: 1.4rem;
    border-radius: 50%; background: var(--pine); color: var(--white); font-size: 0.875rem; font-weight: 700; line-height: 1;
    box-shadow: 0 0 0 2px var(--paper);
  }
  @container (max-width: 9.5rem) {
    .card { flex-direction: column; text-align: center; }
  }

  /* the strip at the bottom of upright phones and narrow windows */
  .tray:not(.strip) { height: 100%; }
  .strip { grid-template-rows: auto auto; padding: var(--sp-2) var(--sp-3); }
  .strip h2 { font-size: var(--fs-0); }
  .strip .scroller { overflow-x: auto; overflow-y: hidden; scroll-snap-type: x proximity; scroll-padding-inline: 0.4rem; scrollbar-width: thin; }
  .strip ul { display: flex; gap: var(--sp-2); width: max-content; }
  .strip li { display: flex; scroll-snap-align: start; }
  /* wide enough that the longest names take two lines, so the strip stays low and the 3D view keeps most of the height */
  .strip .card { flex-direction: column; justify-content: center; width: auto; min-width: 7rem; max-width: 12rem; min-height: 5.25rem; text-align: center; touch-action: pan-x; }
  .strip .label { text-wrap: balance; }
  .nudge {
    position: absolute; top: 50%; translate: 0 -50%; display: grid; place-items: center; width: var(--target); height: var(--target);
    padding: 0; border: 2px solid var(--ink); border-radius: 50%; background: var(--paper); color: var(--ink); box-shadow: var(--shadow); cursor: pointer;
  }
  .nudge svg { width: 1.4rem; height: 1.4rem; }
  .nudge.left { left: calc(-1 * var(--sp-1)); }
  .nudge.right { right: calc(-1 * var(--sp-1)); }
  @media (pointer: coarse) { .nudge { display: none; } }
</style>
