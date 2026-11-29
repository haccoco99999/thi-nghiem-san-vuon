<!-- HTML tied to points of experiment 7's 3D view: the names of the two butterflies on the branch, GIAO PHỐI, the labels
     of the fertilization card, TRỨNG, SÂU NON (ẤU TRÙNG) and the skins of its moults, NHỘNG and its cut, the name of the
     lit forming part, BƯỚM TRƯỞNG THÀNH; a button over the male on the branch (drag it to the female, or pick it and
     choose a place with the zone buttons); the ruler's reading (a click puts the ruler away); and the round close-up of
     the magnifier (a click puts it away). A click on the 3D view off the see-through pupa's four dots says what to
     click. -->
<script lang="ts">
  import { tick } from 'svelte';
  import type { StageHost } from '$lib/core/stage-host';
  import { dragCard, focusItem, pickItem } from '$lib/core/drag';
  import { fmt } from '$lib/content/shared';
  import type TEXT from '$lib/content/exp7';
  import { projectLocal } from '$lib/world/pick';
  import type { V3 } from '$lib/models/kit';
  import {
    CLUSTER, FEMALE_SPOT, FERT_TAGS, GROW, MATE, MATE_SPOT, PUPA_BOX, PUPA_LOW, PUPA_MID, SKIN_AT, adultPose, besidePupa, bodyMid,
    femalePose, larvaBody, malePose, partAt, partsShown, rulerPose, type PartName,
  } from './scene';
  import { ICONS } from './icons';
  import type { Exp7Lab } from './lab.svelte';
  import { T7 } from './texts';

  let { lab, host, covers }: { lab: Exp7Lab; host: StageHost | null; covers?: () => (Element | null | undefined)[] } = $props();
  const md = $derived(lab.text.md as (typeof TEXT)['md']), app = $derived(lab.text.app as (typeof TEXT)['app']);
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
  const up = (p: V3, d: number): V3 => [p[0], p[1] + d, p[2]];
  /** whether an event of this type has run to its end */
  const over = (type: string, t: number) => {
    const e = lab.tl.last(type, t);
    return !!e && t >= e.t0 + e.dur;
  };

  // ------------------------------------------------------------------ the button over the male on the branch
  const male = $derived.by(() => {
    void frame;
    void lab.rev;
    const s = lab.logic, t = lab.tl.now;
    if (lab.lens || !s.malePlaced || !s.femalePlaced || s.mated || !over('arriveMale', t) || !over('arriveFemale', t)) return null;
    const pose = malePose(lab.tl, t);
    return pose ? at(pose.p) : null;
  });

  // ------------------------------------------------------------------ the labels
  type Tag = { id: string; text: string; p: { x: number; y: number } | null; how: 'above' | 'below' | 'right'; gap: number; ruler?: boolean };
  type Placed = Tag & { x: number; y: number; ok: boolean };
  type Rect = { l: number; r: number; t: number; b: number; ui?: boolean };
  /** the labels' sizes once drawn (they change only with the text's size and spacing) */
  const tagW = $state<Record<string, number>>({}), tagH = $state<Record<string, number>>({});
  let root = $state<HTMLElement>();

  /** what the frame lays over the 3D view (the bars, the panels, the caption, TẠM DỪNG, the buttons below), in the
   *  overlay's pixels; not the overlay's own labels */
  function frameBoxes(): Rect[] {
    const o = root?.getBoundingClientRect();
    if (!o || !covers) return [];
    return covers().flatMap((e) => {
      if (!e || root!.contains(e)) return [];
      const r = e.getBoundingClientRect();
      return r.width > 0 && r.height > 0 ? [{ l: r.left - o.left, r: r.right - o.left, t: r.top - o.top, b: r.bottom - o.top, ui: true }] : [];
    });
  }
  /** each label where it was asked for (over, under or beside its point), kept inside the picture; then, from the
   *  lowest up, a label on one placed before goes up just above it, and one under the frame's things steps sideways
   *  (or else up or down) out from under them */
  function apart(list: Tag[]): Placed[] {
    const W = root?.clientWidth ?? 0, H = root?.clientHeight ?? 0, placed = frameBoxes();
    const out: Placed[] = [];
    const ready = list.flatMap((l) => {
      const w = tagW[l.id], h = tagH[l.id], p = l.p!;
      if (!w || !h || !W) {
        out.push({ ...l, x: p.x, y: p.y, ok: false });
        return [];
      }
      let x = l.how === 'right' ? p.x + l.gap : p.x - w / 2;
      const y = l.how === 'above' ? p.y - l.gap - h : l.how === 'below' ? p.y + l.gap : p.y - h / 2;
      x = Math.max(2, Math.min(W - w - 2, x));
      return [{ l, w, h, x, y }];
    });
    const near = (to: number[], from: number) => to.sort((a, b) => Math.abs(a - from) - Math.abs(b - from))[0];
    for (const b of ready.sort((a, c) => c.y + c.h - (a.y + a.h))) {
      const { w, h } = b;
      let { x, y } = b;
      const fits = (x: number, y: number) => x >= 0 && x + w <= W && y >= 0 && y + h <= H;
      for (let n = 0, hit = true; hit && n < 24; n++) {
        hit = false;
        for (const q of placed) {
          if (!(x < q.r && x + w > q.l && y < q.b && y + h > q.t)) continue;
          if (!q.ui) y = q.t - 3 - h;
          else {
            const nx = near([q.r + 3, q.l - 3 - w].filter((v) => fits(v, y)), x);
            const ny = nx === undefined ? near([q.b + 3, q.t - 3 - h].filter((v) => fits(x, v)), y) : undefined;
            if (nx !== undefined) x = nx;
            else if (ny !== undefined) y = ny;
            else break;
          }
          hit = true;
          break;
        }
      }
      placed.push({ l: x, r: x + w, t: y, b: y + h });
      out.push({ ...b.l, x, y, ok: true });
    }
    return out;
  }

  const tags = $derived.by((): Placed[] => {
    void frame;
    void lab.rev;
    const s = lab.logic, tl = lab.tl, t = tl.now, out: Tag[] = [];
    if (lab.lens) return [];
    const tag = (id: string, text: string, p: V3, how: Tag['how'] = 'above', gap = 6, ruler = false) => out.push({ id, text, p: at(p), how, gap, ruler });
    // the two butterflies on the branch, until they mate
    if (!s.mated) {
      const m = s.malePlaced && over('arriveMale', t) ? malePose(tl, t) : null;
      const f = s.femalePlaced && over('arriveFemale', t) ? femalePose(tl, t) : null;
      const back = tl.last('back', t);
      if (m && !(back && t < back.t0 + back.dur)) tag('male', md.labels.male, m.p, 'above', s.femalePlaced ? 30 : 16);
      if (f) tag('female', md.labels.female, f.p, 'above', 16);
    }
    // the pair while they mate (until she flies to the leaf; not over the fertilization card)
    const mate = tl.last('mate', t), lay = tl.last('lay', t);
    if (mate && t >= mate.t0 + MATE.turn && !(lay && t >= lay.t0 + 0.3) && lab.view !== 'fert') {
      tag('mating', md.labels.mating, up([(MATE_SPOT[0] + FEMALE_SPOT[0]) / 2, MATE_SPOT[1], MATE_SPOT[2]], 0.05));
    }
    // the fertilization card (once they have joined, the egg's name is TRỨNG ĐÃ THỤ TINH)
    if (lab.view === 'fert') {
      if (lab.fert >= 1) tag('sperm', md.fert.sperm, FERT_TAGS.sperm, 'right', 0);
      if (lab.fert >= 1 && lab.fert < 3) tag('egg', md.fert.egg, FERT_TAGS.egg, 'below');
      if (lab.fert >= 2) tag('step', md.fert.step, FERT_TAGS.step, 'right', 0);
      if (lab.fert >= 3) tag('zygote', md.labels.zygote, FERT_TAGS.egg, 'below');
    }
    // the eggs under the leaf, until they hatch
    if (lab.layDone && !s.larvaAppeared) tag('eggs', md.labels.eggs, [CLUSTER[0], CLUSTER[1] - 0.02, CLUSTER[2]], 'below');
    // the caterpillar, its ruler and the skins of its moults
    const b = s.larvaAppeared && !s.pupaFormed ? larvaBody(tl, t) : null;
    if (b && b.shrink >= 1) {
      tag('larva', md.labels.larva, up(bodyMid(b), 0.02 + b.r[5]), 'above', 4);
      if (lab.rulerOn) tag('ruler', fmt(T7.mm, lab.mm), rulerPose(b).mid, 'below', 10, true);
    }
    const g = tl.last('grow', t);
    if (g) GROW.moults.forEach((m, j) => { if (t >= g.t0 + m && t < g.t0 + m + 2.4) tag(`moult${j}`, md.labels.moult[j], SKIN_AT[j], 'below'); });
    // the pupa, its cut and the lit part
    const below: V3 = [PUPA_MID[0], PUPA_BOX[0][1] + 0.012, PUPA_MID[2]];
    if (s.pupaFormed && !s.cutaway) tag('pupa', md.labels.pupa, below, 'below');
    if (s.cutaway && !s.metamorphosis) {
      tag('cut', md.labels.cut, besidePupa(PUPA_LOW), 'right', 0);
      const lit = partsShown(tl, t) ? tl.last<{ part: PartName }>('part', t) : undefined;
      if (lit) tag('part', md.parts[lit.data.part], besidePupa(partAt(lit.data.part)[1]), 'right', 0);
    }
    // the new butterfly
    if (s.adult && !lab.sortOpen) {
      const a = adultPose(tl, t);
      if (a) tag('adult', md.labels.adult, a.p, 'above', 16);
    }
    return apart(out.filter((l) => l.p));
  });

  // ------------------------------------------------------------------ the magnifier's close-up
  const lens = $derived.by(() => {
    void frame;
    const l = lab.lens;
    if (!l) return null;
    const h = host, W = h?.el.clientWidth ?? 0, H = h?.el.clientHeight ?? 0;
    const p = at(l.at) ?? { x: W / 2, y: H / 2 };
    return { p, d: Math.max(120, Math.min(360, 0.62 * Math.min(W, H))) };
  });
  /** the close-up put away: its button (which had the focus) is gone, so the focus goes back to the magnifier's card */
  async function closeLens() {
    lab.closeLens();
    await tick();
    focusItem('lens');
  }
  /** the ruler put away: the same, to the ruler's card */
  async function rulerAway() {
    lab.rulerAway();
    await tick();
    focusItem('ruler');
  }
  // the ruler is put away by itself (the caterpillar sets off for the branch): if its reading had the focus, the focus
  // goes to the ruler's card instead of falling to the page
  let rulerEl = $state<HTMLButtonElement | null>(null);
  $effect.pre(() => {
    if (lab.rulerOn || !rulerEl || document.activeElement !== rulerEl) return;
    tick().then(() => focusItem('ruler'));
  });
  // the same for the close-up, which the lab puts away by itself when the view changes (the walk to the branch starts
  // while the magnifier looks at the caterpillar)
  let lensEl = $state<HTMLButtonElement | null>(null);
  $effect.pre(() => {
    if (lab.lens || !lensEl || document.activeElement !== lensEl) return;
    tick().then(() => focusItem('lens'));
  });

  // a click on the 3D view itself (not on a dot, a button or a label) while the pupa is cut open
  $effect(() => {
    const el = host?.el;
    if (!el) return;
    let x0 = 0, y0 = 0;
    const down = (e: PointerEvent) => {
      x0 = e.clientX;
      y0 = e.clientY;
    };
    const click = (e: MouseEvent) => {
      const s = lab.logic;
      if (Math.hypot(e.clientX - x0, e.clientY - y0) > 6 || lab.picked || lab.dragging || lab.lens) return;
      if (s.cutawayObserved && !s.metamorphosis) lab.choosePart(null);
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('click', click);
    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('click', click);
    };
  });
</script>

<div class="e7-overlay" bind:this={root}>
  {#each tags as l (l.id)}
    {#if l.ruler}
      <button
        type="button"
        class="tag reading"
        class:wait={!l.ok}
        data-cover
        bind:this={rulerEl}
        style:left="{l.x}px"
        style:top="{l.y}px"
        bind:offsetWidth={tagW[l.id]}
        bind:offsetHeight={tagH[l.id]}
        onclick={rulerAway}
      >{l.text}<span class="visually-hidden">. {app.rulerAway}</span></button>
    {:else}
      <span
        class="tag"
        class:wait={!l.ok}
        data-cover
        style:left="{l.x}px"
        style:top="{l.y}px"
        bind:offsetWidth={tagW[l.id]}
        bind:offsetHeight={tagH[l.id]}
      >{l.text}</span>
    {/if}
  {/each}
  {#if male}
    <button
      type="button"
      class="fly"
      class:dragged={lab.dragging === 'maleFly'}
      data-pick="maleFly"
      aria-pressed={lab.picked === 'maleFly'}
      aria-label={T7.maleFly}
      style:left="{male.x}px"
      style:top="{male.y}px"
      use:dragCard={{ lab, id: 'maleFly', label: T7.maleFly, icon: ICONS.male }}
      onclick={() => pickItem(lab, 'maleFly')}
    ></button>
  {/if}
  {#if lab.lens && lens}
    <button type="button" class="lens" aria-label={fmt(T7.lensClose, lab.lens.label)} bind:this={lensEl} onclick={closeLens}>
      <span class="ring" aria-hidden="true" style:left="{lens.p.x}px" style:top="{lens.p.y}px" style:width="{lens.d}px"></span>
      <span class="chip" data-cover style:left="{lens.p.x}px" style:top="{Math.max(16, lens.p.y - lens.d / 2 + 6)}px">{lab.lens.label}</span>
    </button>
  {/if}
</div>

<style>
  .e7-overlay { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
  .tag {
    position: absolute; padding: 0.15rem 0.45rem; border-radius: var(--r-1);
    background: rgb(255 250 240 / 0.92); border: 1px solid var(--line); color: var(--ink); white-space: nowrap;
    font-family: var(--font-head); font-weight: 700; font-size: var(--fs-0); line-height: 1.2;
  }
  /* not measured yet: drawn once out of sight, then put in its place */
  .tag.wait { visibility: hidden; }
  .reading { pointer-events: auto; cursor: pointer; min-height: 44px; min-width: 44px; border: 2px solid var(--ink); }
  .reading:hover { background: #fffaf0; border-color: var(--coral-dark); }
  .reading:focus-visible { outline: 3px solid var(--ink); outline-offset: 2px; }
  .fly {
    position: absolute; width: 48px; height: 48px; transform: translate(-50%, -50%); pointer-events: auto;
    padding: 0; border-radius: 50%; border: 2px dashed rgb(31 39 46 / 0.7); background: rgb(255 250 240 / 0.12);
    cursor: grab; touch-action: none;
  }
  .fly:hover, .fly[aria-pressed='true'] { border-style: solid; border-color: var(--ink); background: rgb(255 250 240 / 0.3); }
  .fly:focus-visible { outline: 3px solid var(--ink); outline-offset: 2px; }
  .fly.dragged { opacity: 0.35; }
  .lens { position: absolute; inset: 0; pointer-events: auto; padding: 0; border: 0; background: none; cursor: zoom-out; }
  .lens:focus-visible { outline: 3px solid var(--ink); outline-offset: -6px; }
  .ring {
    position: absolute; aspect-ratio: 1; transform: translate(-50%, -50%);
    border-radius: 50%; border: 10px solid #3e4a55; box-shadow: 0 0 0 100vmax rgb(20 27 43 / 0.55), inset 0 0 0 3px rgb(255 255 255 / 0.5);
  }
  .chip {
    position: absolute; transform: translate(-50%, -50%); padding: 0.25rem 0.8rem; border-radius: 999px; white-space: nowrap;
    background: #fffaf0; border: 2px solid #3e4a55; font-family: var(--font-head); font-weight: 700; font-size: 1.1rem; color: var(--ink);
  }
</style>
