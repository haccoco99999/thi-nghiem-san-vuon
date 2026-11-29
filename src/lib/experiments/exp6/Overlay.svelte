<!-- HTML tied to points of experiment 6's 3D view: the round close-up of the magnifier over a pot's soil (a click puts
     it away; its chip names what it shows, md.lens) and, while the camera is close to one pot, that pot's name
     (md.zoom) over its plant. -->
<script lang="ts">
  import { tick } from 'svelte';
  import { fmt } from '$lib/content/shared';
  import type { StageHost } from '$lib/core/stage-host';
  import { focusItem } from '$lib/core/drag';
  import { projectLocal } from '$lib/world/pick';
  import type { V3 } from '$lib/models/kit';
  import { TABLE_Y } from '$lib/models';
  import { POT_H, POT_X, POT_Z, soilAt } from './scene';
  import type { Exp6Lab } from './lab.svelte';
  import { T6 } from './texts';

  let { lab, host, covers }: { lab: Exp6Lab; host: StageHost | null; covers: () => (Element | null | undefined)[] } = $props();
  const md = $derived(lab.text.md);
  let frame = $state(0);
  $effect(() => {
    const h = host;
    if (!h) return;
    return h.watch(() => frame++);
  });

  /** a point of the scene on the overlay, in pixels (null: off the picture or behind the camera) */
  function at(p: V3): { x: number; y: number } | null {
    const h = host, v = lab.ready ? h?.view() : null;
    if (!h || !v) return null;
    const [q] = projectLocal(v.THREE, v.cam, lab.n, [p]);
    const W = h.el.clientWidth, H = h.el.clientHeight;
    if (!q.front || q.u < 0 || q.u > 1 || q.v < 0 || q.v > 1) return null;
    return { x: q.u * W, y: q.v * H };
  }

  const lens = $derived.by(() => {
    void frame;
    const m = lab.mag;
    if (!m) return null;
    const h = host, W = h?.el.clientWidth ?? 0, H = h?.el.clientHeight ?? 0;
    const p = at(soilAt(m.pot)) ?? { x: W / 2, y: H / 2 };
    return { p, d: Math.max(120, Math.min(360, 0.62 * Math.min(W, H))) };
  });
  /** the clicked pot's name over its plant, and the magnifier's chip at the top of its ring: if something the frame lays
   *  over the 3D view (the bars, the caption, TẠM DỪNG or TIẾP TỤC, the picked card's note, the buttons under the view;
   *  not this overlay's own chips) would cover one, it goes just below that */
  let root = $state<HTMLElement>();
  let chipW = $state(0), chipH = $state(0), lensW = $state(0), lensH = $state(0);
  // the frame's things come and go (a caption, TẠM DỪNG, a picked card's note, the bottom sheet): measure again once
  // they are drawn
  let laidOut = $state(0);
  $effect(() => {
    void lab.caption;
    void lab.long;
    void lab.paused;
    void lab.picked;
    void lab.sheetOpen;
    void lab.zoomed;
    void lab.mag;
    tick().then(() => laidOut++);
  });
  /** the top of a chip of width w and height h centred on x, at `top` or just below each box that would cover it */
  function clearTop(x: number, top: number, w: number, h: number) {
    const o = root!.getBoundingClientRect(), half = w / 2;
    const boxes = covers().flatMap((e) => {
      const r = e && !root!.contains(e) ? e.getBoundingClientRect() : null;
      return r && r.width > 0 && r.height > 0 ? [{ l: r.left - o.left, r: r.right - o.left, t: r.top - o.top, b: r.bottom - o.top }] : [];
    });
    for (const q of boxes.sort((a, b) => a.t - b.t)) if (x + half > q.l && x - half < q.r && top < q.b && top + h > q.t) top = q.b + 4;
    return top;
  }
  const chip = $derived.by(() => {
    void frame;
    void laidOut;
    const i = lab.zoomed;
    if (i === null || lab.mag || !root) return null;
    const p = at([POT_X[i], TABLE_Y + POT_H + 0.42, POT_Z]);
    if (!p) return null;
    return { x: p.x, y: clearTop(p.x, Math.max(4, p.y - chipH), chipW, chipH), text: md.zoom[i] };
  });
  const lensChip = $derived.by(() => {
    void frame;
    void laidOut;
    if (!lens || !root) return null;
    const { p, d } = lens;
    return { x: p.x, y: clearTop(p.x, Math.max(4, p.y - d / 2 + 6 - lensH / 2), lensW, lensH) };
  });
  /** the close-up put away: its button (which had the focus) is gone, so the focus goes back to the magnifier's card */
  async function closeLens() {
    lab.closeMag();
    await tick();
    focusItem('lens');
  }
</script>

<div class="e6-overlay" bind:this={root}>
  {#if chip}
    <span class="chip zoom" data-cover style:left="{chip.x}px" style:top="{chip.y}px" bind:offsetWidth={chipW} bind:offsetHeight={chipH}>{chip.text}</span>
  {/if}
  {#if lab.mag && lens}
    <button type="button" class="lens" aria-label={fmt(T6.lensClose, lab.mag.label)} onclick={closeLens}>
      <span class="ring" aria-hidden="true" style:left="{lens.p.x}px" style:top="{lens.p.y}px" style:width="{lens.d}px"></span>
      {#if lensChip}
        <span class="chip" data-cover style:left="{lensChip.x}px" style:top="{lensChip.y}px" bind:offsetWidth={lensW} bind:offsetHeight={lensH}>{lab.mag.label}</span>
      {/if}
    </button>
  {/if}
</div>

<style>
  .e6-overlay { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
  .lens { position: absolute; inset: 0; pointer-events: auto; padding: 0; border: 0; background: none; cursor: zoom-out; }
  .lens:focus-visible { outline: 3px solid var(--ink); outline-offset: -6px; }
  .ring {
    position: absolute; aspect-ratio: 1; transform: translate(-50%, -50%);
    border-radius: 50%; border: 10px solid #3e4a55; box-shadow: 0 0 0 100vmax rgb(20 27 43 / 0.55), inset 0 0 0 3px rgb(255 255 255 / 0.5);
  }
  .chip {
    position: absolute; transform: translateX(-50%); padding: 0.25rem 0.8rem; border-radius: 999px; white-space: nowrap;
    background: #fffaf0; border: 2px solid #3e4a55; font-family: var(--font-head); font-weight: 700; font-size: 1.1rem; color: var(--ink);
  }
  .chip.zoom { max-width: calc(100% - 1rem); white-space: normal; text-align: center; }
</style>
