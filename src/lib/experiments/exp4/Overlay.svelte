<!-- HTML tied to points of experiment 4's 3D view: the molecules the student drags in the gas view (a button over each:
     drag it, or pick it and choose a place with the zone buttons), the labels of the droppings and the puddle, the
     short labels of the six streams at the end, the replay's sentence over the rat, and the round close-up of the
     magnifier (a click puts it away). -->
<script lang="ts">
  import { tick } from 'svelte';
  import type { StageHost } from '$lib/core/stage-host';
  import { dragCard, focusItem, pickItem } from '$lib/core/drag';
  import { projectLocal } from '$lib/world/pick';
  import type { V3 } from '$lib/models/kit';
  import { FLOWS, LABEL_AT, MOL_AT, OVER_RAT, streamLabelAt, type MolId } from './scene';
  import { MOL_ICONS } from './icons';
  import { SENTENCE, type Exp4Lab } from './lab.svelte';
  import { T4 } from './texts';

  let { lab, host }: { lab: Exp4Lab; host: StageHost | null } = $props();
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

  const ICON: Record<MolId, string> = { o2: MOL_ICONS.O2, co2air: MOL_ICONS.CO2, co2: MOL_ICONS.CO2 };
  const TEXT: Record<MolId, string> = { o2: 'O₂', co2air: 'CO₂', co2: 'CO₂' };
  const mols = $derived.by(() => {
    void frame;
    void lab.rev;
    const ids = lab.mag ? [] : [...lab.mols];
    if (lab.dragging && lab.dragging in MOL_AT && !ids.includes(lab.dragging as MolId)) ids.push(lab.dragging as MolId);
    return ids.map((id) => ({ id, p: at(MOL_AT[id]) })).filter((m) => m.p);
  });
  /** the tags' sizes once drawn (they change only with the text's size and spacing) */
  const tagW = $state<Record<string, number>>({}), tagH = $state<Record<string, number>>({});
  type Tag = { id: string; text: string; p: { x: number; y: number } | null; below?: boolean; dx?: number; dy?: number };
  type Box = { l: number; r: number; t: number; b: number; ui?: boolean };
  let root = $state<HTMLElement>();
  /** what the frame lays over the 3D view (the caption, TẠM DỪNG, the picked card's note; the buttons below: the
   *  groups LabScreen keeps the zones' names clear of), in the overlay's pixels */
  function frameBoxes(): Box[] {
    const o = root?.getBoundingClientRect();
    if (!o) return [];
    return [...document.querySelectorAll<HTMLElement>('.mid-top > *, .mid .controls > *')].flatMap((e) => {
      const r = e.getBoundingClientRect();
      return r.width > 0 && r.height > 0 ? [{ l: r.left - o.left, r: r.right - o.left, t: r.top - o.top, b: r.bottom - o.top, ui: true }] : [];
    });
  }
  /** tags that would cover one another (the water's and the food's on a narrow screen) or be covered by the frame's
   *  things: from the lowest up, a tag on one placed before goes up just above it, and steps sideways (or else up or
   *  down) out from under the frame's things, inside the picture */
  function apart(list: Tag[]) {
    const rem = 16, boxes = list.flatMap((l) => {
      const w = tagW[l.id], h = tagH[l.id];
      return w && h && l.p ? [{ l, w, h, top0: l.below ? l.p.y + 0.2 * rem : l.p.y - h }] : [];
    });
    if (!boxes.length || !root) return list;
    const W = root.clientWidth, H = root.clientHeight, placed = frameBoxes();
    const near = (to: number[], from: number) => to.sort((a, b) => Math.abs(a - from) - Math.abs(b - from))[0];
    for (const { l, w, h, top0 } of boxes.sort((a, b) => b.top0 + b.h - (a.top0 + a.h))) {
      const left0 = l.p!.x - w / 2;
      let left = left0, top = top0;
      const fits = (x: number, y: number) => x >= 0 && x + w <= W && y >= 0 && y + h <= H;
      for (let n = 0, hit = true; hit && n < 24; n++) {
        hit = false;
        for (const q of placed) {
          if (!(left < q.r && left + w > q.l && top < q.b && top + h > q.t)) continue;
          if (!q.ui) top = q.t - 3 - h;
          else {
            const x = near([q.r + 3, q.l - 3 - w].filter((x) => fits(x, top)), left);
            const y = x === undefined ? near([q.b + 3, q.t - 3 - h].filter((y) => fits(left, y)), top) : undefined;
            if (x !== undefined) left = x;
            else if (y !== undefined) top = y;
            else break;
          }
          hit = true;
          break;
        }
      }
      l.dx = left - left0;
      l.dy = top - top0;
      placed.push({ l: left, r: left + w, t: top, b: top + h });
    }
    return list;
  }
  const labels = $derived.by(() => {
    void frame;
    void lab.rev;
    const s = lab.logic, out: Tag[] = [];
    if (lab.mag) return out;
    if (lab.streams) for (const f of FLOWS) out.push({ id: 'f-' + f, text: md.labels[f], p: at(streamLabelAt(f)), below: f === 'urine' });
    else if (lab.replayAt >= 0) {
      const f = FLOWS[lab.replayAt];
      out.push({ id: 'f-' + f, text: md.labels[f], p: at(streamLabelAt(f)), below: f === 'urine' });
    }
    if (!lab.streams && lab.replayAt < 0) {
      if (s.wasteOut) out.push({ id: 'waste', text: md.wfw.wasteArea, p: at(LABEL_AT.waste) });
      if (s.urineOut) out.push({ id: 'urine', text: md.wfw.urineLabel, p: at(LABEL_AT.urine), below: true });
    }
    return apart(out.filter((l) => l.p));
  });
  const lens = $derived.by(() => {
    void frame;
    const m = lab.magSpec;
    if (!m) return null;
    const h = host, W = h?.el.clientWidth ?? 0, H = h?.el.clientHeight ?? 0;
    const p = at(m.at) ?? { x: W / 2, y: H / 2 };
    return { p, d: Math.max(120, Math.min(360, 0.62 * Math.min(W, H))) };
  });
  const bubble = $derived.by(() => {
    void frame;
    if (lab.replayAt < 0 || lab.mag) return null;
    const p = at(OVER_RAT);
    return p ? { p, text: SENTENCE[FLOWS[lab.replayAt]] } : null;
  });
  /** the close-up put away: its button (which had the focus) is gone, so the focus goes back to the magnifier's card */
  async function closeLens() {
    lab.closeMag();
    await tick();
    focusItem('magnifier');
  }
</script>

<div class="e4-overlay" bind:this={root}>
  {#each labels as l (l.id)}
    <span class="tag" class:below={l.below} data-cover style:left="{l.p!.x + (l.dx ?? 0)}px" style:top="{l.p!.y + (l.dy ?? 0)}px" bind:offsetWidth={tagW[l.id]} bind:offsetHeight={tagH[l.id]}>{l.text}</span>
  {/each}
  {#if bubble}
    <span class="bubble paper" data-cover style:left="{bubble.p.x}px" style:top="{bubble.p.y}px">{bubble.text}</span>
  {/if}
  {#each mols as m (m.id)}
    <button
      type="button"
      class="mol"
      class:dragged={lab.dragging === m.id}
      data-pick={m.id}
      aria-pressed={lab.picked === m.id}
      aria-label={lab.label(m.id)}
      style:left="{m.p!.x}px"
      style:top="{m.p!.y}px"
      use:dragCard={{ lab, id: m.id, label: lab.label(m.id), icon: ICON[m.id] }}
      onclick={() => pickItem(lab, m.id)}
    >
      <span class="name" aria-hidden="true">{TEXT[m.id]}</span>
    </button>
  {/each}
  {#if lab.mag && lens}
    <button type="button" class="lens" aria-label={T4.lensClose} onclick={closeLens}>
      <span class="ring" aria-hidden="true" style:left="{lens.p.x}px" style:top="{lens.p.y}px" style:width="{lens.d}px"></span>
      {#if lab.mag.label}<span class="chip" data-cover style:left="{lens.p.x}px" style:top="{Math.max(16, lens.p.y - lens.d / 2 + 6)}px">{lab.mag.label}</span>{/if}
    </button>
  {/if}
</div>

<style>
  .e4-overlay { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
  .tag {
    position: absolute; transform: translate(-50%, -100%); padding: 0.15rem 0.45rem; border-radius: var(--r-1);
    background: rgb(255 250 240 / 0.92); border: 1px solid var(--line); color: var(--ink); white-space: nowrap;
    font-family: var(--font-head); font-weight: 700; font-size: var(--fs-0); line-height: 1.2;
  }
  /* the puddle's label hangs under it, clear of the droppings' label just behind */
  .tag.below { transform: translate(-50%, 0.2rem); }
  .bubble {
    position: absolute; transform: translate(-50%, -100%); max-width: min(22rem, 80%); padding: 0.4rem 0.7rem;
    border-radius: var(--r-2); font-weight: 600; text-align: center; line-height: 1.35;
  }
  .mol {
    position: absolute; width: 48px; height: 48px; transform: translate(-50%, -50%); pointer-events: auto;
    display: grid; place-items: center; padding: 0; border-radius: 50%; border: 2px dashed rgb(31 39 46 / 0.55);
    background: rgb(255 250 240 / 0.18); cursor: grab; touch-action: none; color: var(--ink);
  }
  .mol:hover, .mol[aria-pressed='true'] { border-style: solid; border-color: var(--ink); background: rgb(255 250 240 / 0.35); }
  .mol:focus-visible { outline: 3px solid var(--ink); outline-offset: 2px; }
  .mol.dragged { opacity: 0.35; }
  .mol .name {
    position: absolute; top: 100%; left: 50%; transform: translate(-50%, 2px); padding: 0 0.3rem; border-radius: var(--r-1);
    background: rgb(255 250 240 / 0.9); font-family: var(--font-head); font-weight: 700; font-size: var(--fs-0); white-space: nowrap;
  }
  .lens { position: absolute; inset: 0; pointer-events: auto; padding: 0; border: 0; background: none; cursor: zoom-out; }
  .lens:focus-visible { outline: 3px solid var(--ink); outline-offset: -6px; }
  .ring {
    position: absolute; aspect-ratio: 1; transform: translate(-50%, -50%);
    border-radius: 50%; border: 10px solid #3e4a55; box-shadow: 0 0 0 100vmax rgb(20 27 43 / 0.55), inset 0 0 0 3px rgb(255 255 255 / 0.5);
  }
  .chip {
    position: absolute; transform: translate(-50%, -50%); padding: 0.25rem 0.8rem; border-radius: 999px;
    background: #fffaf0; border: 2px solid #3e4a55; font-family: var(--font-head); font-weight: 700; font-size: 1.1rem; color: var(--ink);
  }
</style>
