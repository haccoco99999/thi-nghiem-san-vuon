<!-- HTML tied to points of experiment 8's 3D view: the names of the two pigs once identified (then of their areas), of
     the sperm and the egg, TRỨNG and TINH TRÙNG inside the mother, HỢP TỬ, PHÔI, THAI and the fetus's clicked parts,
     HEO MẸ and the piglet (HEO CON MỚI SINH, HEO CON, HEO TRƯỞNG THÀNH), the three piglets compared with their sizes, the
     newborn's regions under the magnifier; buttons over the sperm and the egg of the cells phase and over the ten sperm
     around the big egg (drag one, or pick it and choose a place); the round close-up of the magnifier (a click puts it
     away); and the soft fade of the birth. A click on the 3D view off the pigs while identifying them, or off the
     newborn piglet, says what to click. -->
<script lang="ts">
  import { tick } from 'svelte';
  import type { StageHost } from '$lib/core/stage-host';
  import { dragCard, focusIsFree, focusItem, pickItem } from '$lib/core/drag';
  import { fmt } from '$lib/content/shared';
  import type TEXT from '$lib/content/exp8';
  import { projectLocal, type Box } from '$lib/world/pick';
  import type { V3 } from '$lib/models/kit';
  import type { FetusPart } from '$lib/models/cells';
  import {
    BIRTH, BUBBLE_R, DUR, EGG_AT, EGG_R, FERT, PH, REGIONS, SPERM_N, barAt, cellAt, cmpPose, fetusPartAt, malePose, motherPose,
    phaseAt, pigPoint, pigletBox, pigletPose, ringAt,
  } from './scene';
  import { ICONS } from './icons';
  import { swimmerId, type Cell, type Exp8Lab } from './lab.svelte';
  import { T8 } from './texts';

  let { lab, host, covers }: { lab: Exp8Lab; host: StageHost | null; covers?: () => (Element | null | undefined)[] } = $props();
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
  const down = (p: V3, d: number): V3 => [p[0], p[1] - d, p[2]];
  /** a box of the scene as DropZones draws its hotspot (at least 44 px high): its middle, its top and its bottom on
   *  the overlay */
  function rectAt(b: Box): { x: number; t: number; b: number } | null {
    const ps = [0, 1].flatMap((i) => [0, 1].flatMap((j) => [0, 1].map((k) => at([b[i][0], b[j][1], b[k][2]]))));
    if (ps.some((q) => !q)) return null;
    const xs = ps.map((q) => q!.x), ys = ps.map((q) => q!.y), y0 = Math.min(...ys), y1 = Math.max(...ys);
    return { x: (Math.min(...xs) + Math.max(...xs)) / 2, t: Math.min(y0, (y0 + y1) / 2 - 22), b: Math.max(y1, (y0 + y1) / 2 + 22) };
  }
  /** the hotspot a label names (the tip DropZones shows on it is hidden while the label shows) */
  const HOT_OF: Record<string, string> = { male: 'pig-left', female: 'pig-right', piglet: 'kitten' };
  /** whether an event of this type has run to its end */
  const over = (type: string, t: number) => {
    const e = lab.tl.last(type, t);
    return !!e && t >= e.t0 + e.dur;
  };
  /** whether an event of this type runs at t */
  const during = (type: string, t: number) => {
    const e = lab.tl.last(type, t);
    return !!e && t < e.t0 + e.dur;
  };
  const cap = (w: string) => w[0].toLocaleUpperCase('vi') + w.slice(1);

  // ------------------------------------------------------------------ the sperm and the egg of the cells phase
  const cells = $derived.by(() => {
    void frame;
    void lab.rev;
    const s = lab.logic, t = lab.tl.now;
    if (lab.lens || s.phase !== PH.cells || phaseAt(lab.tl, t) !== PH.cells || during('set', t) || lab.review !== null) return [];
    const list = (['sperm', 'egg'] as Cell[]).flatMap((c) => {
      const p = at(cellAt(lab.tl, t, c));
      const placed = c === 'sperm' ? s.spermPlaced : s.eggPlaced;
      const name = placed ? (c === 'sperm' ? T8.spermOn : T8.eggOn) : c === 'sperm' ? T8.spermBtn : T8.eggBtn;
      return p ? [{ id: c, p, name, placed }] : [];
    });
    // on a small screen the two in the dish are close: their rings move apart sideways so neither covers the other
    if (list.length === 2) {
      const [a, b] = list, gap = 52 - Math.hypot(b.p.x - a.p.x, b.p.y - a.p.y), dir = b.p.x >= a.p.x ? 1 : -1;
      if (gap > 0) {
        a.p = { x: a.p.x - (dir * gap) / 2, y: a.p.y };
        b.p = { x: b.p.x + (dir * gap) / 2, y: b.p.y };
      }
    }
    return list;
  });
  // the sperm and the egg come into sight once the camera is over the dish: the focus, if it was nowhere, goes to the
  // first one left to place
  const cellsIn = $derived(cells.length > 0);
  $effect(() => {
    if (!cellsIn) return;
    void tick().then(() => {
      const el = root?.querySelector<HTMLElement>('[data-pick]:not(.placed)');
      if (el && focusIsFree()) el.focus();
    });
  });
  // a cell let go from the keyboard stays in sight, placed, and DropZones gives it the focus back: the focus goes on to
  // the one left to place (after the last, ▶ TIẾP TỤC takes it)
  const placedN = $derived(cells.filter((c) => c.placed).length);
  $effect(() => {
    if (!placedN) return;
    void tick().then(tick).then(() => {
      const a = document.activeElement, el = root?.querySelector<HTMLElement>('[data-pick]:not(.placed)');
      if (el && (focusIsFree() || a?.matches('[data-pick].placed'))) el.focus();
    });
  });

  // ------------------------------------------------------------------ the ten sperm around the big egg
  const swimmers = $derived.by(() => {
    void frame;
    void lab.rev;
    const s = lab.logic, t = lab.tl.now;
    if (lab.lens || s.phase !== PH.fertilize || s.fertilized || lab.tl.last('fert', t) || during('set', t)) return [];
    return Array.from({ length: SPERM_N }, (_, i) => ({ i, p: at(ringAt(i).p) })).filter((w): w is { i: number; p: { x: number; y: number } } => !!w.p);
  });
  // the sperm come into sight once the view inside the mother has opened: the focus, if it was nowhere, goes to the one
  // a keyboard can take
  let swimEl = $state<HTMLButtonElement | null>(null);
  $effect(() => {
    const el = swimEl;
    if (!el) return;
    void tick().then(() => {
      if (el.isConnected && focusIsFree()) el.focus();
    });
  });

  // ------------------------------------------------------------------ the labels
  type Tag = { id: string; text: string; p: { x: number; y: number } | null; how: 'above' | 'below' | 'right'; gap: number };
  type Placed = Tag & { x: number; y: number; ok: boolean };
  type Rect = { l: number; r: number; t: number; b: number; ui?: boolean };
  /** the room kept between a label and the picture's edge (px) */
  const EDGE = 2;
  /** the labels' sizes once drawn (they change only with the text's size and spacing) */
  const tagW = $state<Record<string, number>>({}), tagH = $state<Record<string, number>>({});
  let root = $state<HTMLElement>();

  /** what the frame lays over the 3D view (the bars, the panels, the caption, the buttons below), in the overlay's
   *  pixels; not the overlay's own labels */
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
   *  lowest up, one that would lie on a label placed before or under the frame's things (the bars, the caption, the
   *  tray, the panel) takes the nearest clear place inside the picture, up, down or sideways: the places that touch
   *  an edge of something in the way, or of the picture. Only a label with no clear place at all waits out of sight
   *  (the panel's list still names it). */
  function apart(list: Tag[]): Placed[] {
    const W = root?.clientWidth ?? 0, H = root?.clientHeight ?? 0, placed = frameBoxes();
    const out: Placed[] = [];
    const ready = list.flatMap((l) => {
      const w = tagW[l.id], h = tagH[l.id], p = l.p!;
      if (!w || !h || !W || !H) {
        out.push({ ...l, x: p.x, y: p.y, ok: false });
        return [];
      }
      const x = l.how === 'right' ? p.x + l.gap : p.x - w / 2;
      const y = l.how === 'above' ? p.y - l.gap - h : l.how === 'below' ? p.y + l.gap : p.y - h / 2;
      return [{ l, w, h, x: Math.max(EDGE, Math.min(W - w - EDGE, x)), y: Math.max(EDGE, Math.min(H - h - EDGE, y)) }];
    });
    for (const b of ready.sort((a, c) => c.y + c.h - (a.y + a.h))) {
      const { w, h, x, y } = b;
      const clear = (cx: number, cy: number) => placed.every((q) => !(cx < q.r && cx + w > q.l && cy < q.b && cy + h > q.t));
      const within = (v: number, size: number, room: number) => v >= EDGE - 0.5 && v + size <= room - EDGE + 0.5;
      const xs = [x, EDGE, W - w - EDGE, ...placed.flatMap((q) => [q.r + 3, q.l - 3 - w])].filter((v) => within(v, w, W));
      const ys = [y, EDGE, H - h - EDGE, ...placed.flatMap((q) => [q.b + 3, q.t - 3 - h])].filter((v) => within(v, h, H));
      let best: { x: number; y: number } | null = null, far = Infinity;
      for (const cx of xs) for (const cy of ys) {
        const d = Math.hypot(cx - x, cy - y);
        if (d < far && clear(cx, cy)) {
          best = { x: cx, y: cy };
          far = d;
        }
      }
      if (!best) {
        out.push({ ...b.l, x, y, ok: false });
        continue;
      }
      placed.push({ l: best.x, r: best.x + w, t: best.y, b: best.y + h });
      out.push({ ...b.l, ...best, ok: true });
    }
    return out;
  }

  const tags = $derived.by((): Placed[] => {
    void frame;
    void lab.rev;
    const s = lab.logic, tl = lab.tl, t = tl.now, ph = phaseAt(tl, t), out: Tag[] = [];
    const tag = (id: string, text: string, p: V3, how: Tag['how'] = 'above', gap = 6) => out.push({ id, text, p: at(p), how, gap });
    if (lab.review !== null) return [];
    // under the magnifier: the newborn's regions, one after another
    if (lab.lens) {
      const pose = lab.lens.target === 'kitten' ? pigletPose(tl, t) : null;
      if (pose) REGIONS.slice(0, lab.regionsShown).forEach((r, i) => tag(`region${i}`, md.regions[i], pigPoint(pose, r), 'right', 12));
      return apart(out.filter((l) => l.p));
    }
    if (ph <= PH.cells) {
      // the two pigs, named once identified; in the cells phase their areas
      const cellsOn = ph === PH.cells && !during('set', t);
      const busy = !!(lab.picked || lab.dragging);
      if (cellsOn ? !busy : s.maleIdentified) tag('male', cellsOn ? app.maleArea : md.labels.male, pigPoint(malePose(), 'top'));
      if (cellsOn ? !busy : s.femaleIdentified) tag('female', cellsOn ? app.femaleArea : md.labels.female, pigPoint(motherPose(), 'top'));
      if (cellsOn) {
        if (s.spermObserved) tag('sperm', md.labels.sperm, cellAt(tl, t, 'sperm'), 'below', 28);
        if (s.eggObserved) tag('egg', md.labels.egg, cellAt(tl, t, 'egg'), 'below', 28);
      }
    } else if (ph === PH.fertilize || ph === PH.zygote) {
      const f = tl.last('fert', t), joined = !!f && t >= f.t0 + FERT.join;
      const under = down(EGG_AT, EGG_R * 1.15);
      if (!during('set', t)) {
        if (joined || ph === PH.zygote) tag('zygote', T8.lensZygote, under, 'below');
        else {
          tag('egg', md.labels.egg, under, 'below');
          if (!f) tag('sperm', md.labels.sperm, [EGG_AT[0], EGG_AT[1] + 0.4, EGG_AT[2]], 'above', 30);
        }
      }
    } else if (ph === PH.embryo) {
      const b = barAt(tl, 'embryo', t);
      tag('embryo', b.x >= 2.4 ? md.labels.embryo : T8.lensZygote, down(EGG_AT, EGG_R * 1.3), 'below');
    } else if (ph === PH.fetus) {
      const b = barAt(tl, 'fetus', t);
      if (b.intro >= 1) tag('fetus', T8.lensFetus, down(EGG_AT, BUBBLE_R * 1.02), 'below');
      const seen = new Set(tl.events.filter((e) => e.type === 'part' && e.t0 <= t).map((e) => e.data.part as FetusPart));
      for (const p of seen) tag(`part-${p}`, cap(md.parts[p]), fetusPartAt(p, b.x), 'right', 14);
    } else if (ph >= PH.kitten && ph <= PH.adult) {
      if (ph === PH.kitten && !over('fade', t)) return [];
      const cmpOn = ph === PH.growth && !!tl.last('compareOn', t);
      if (cmpOn) {
        [0, 1, 2].forEach((i) => {
          const pose = cmpPose(i), r = rectAt(pigletBox(pose));
          // the name over the piglet's hotspot, the size under it: clear of its ring on hover or focus (7 px), which
          // would cross them otherwise
          out.push({ id: `cmp${i}`, text: md.labels.compare[i], p: r ? { x: r.x, y: r.t } : at(pigPoint(pose, 'top')), how: 'above', gap: 10 });
          if (s.compared[i]) out.push({ id: `size${i}`, text: fmt(T8.sizeTag, T8.sizes[i]), p: r ? { x: r.x, y: r.b } : at(pose.p), how: 'below', gap: 10 });
        });
      } else {
        tag('mother', app.motherLabel, pigPoint(motherPose(), 'top'));
        const pose = pigletPose(tl, t);
        const name = ph === PH.kitten ? md.labels.kittenNew : ph === PH.adult && barAt(tl, 'adult', t).x >= 1.999 ? md.steps[8] : md.steps[6];
        if (pose) tag('piglet', name, pigPoint(pose, 'top'), 'above', 8);
      }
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
  // the close-up goes away by itself (the next phase): if it had the focus, the focus goes to the magnifier's card
  let lensEl = $state<HTMLButtonElement | null>(null);
  $effect.pre(() => {
    if (lab.lens || !lensEl || document.activeElement !== lensEl) return;
    tick().then(() => {
      if (focusIsFree()) focusItem('lens');
    });
  });

  // ------------------------------------------------------------------ the birth's fade
  const fade = $derived.by(() => {
    void frame;
    const t = lab.tl.now, e = lab.tl.last('fade', t);
    if (!e) return 0;
    const k = t - e.t0;
    if (k >= e.dur) return 0;
    if (k < BIRTH.out) return k / BIRTH.out;
    if (k < BIRTH.cut + 0.1) return 1;
    return Math.max(0, 1 - (k - BIRTH.cut - 0.1) / (DUR.birth - BIRTH.cut - 0.1));
  });

  // a click on the 3D view itself (not on a place, a button or a label): off the pigs while identifying them, off the
  // newborn piglet before it is clicked
  $effect(() => {
    const el = host?.el;
    if (!el) return;
    let x0 = 0, y0 = 0;
    const press = (e: PointerEvent) => {
      x0 = e.clientX;
      y0 = e.clientY;
    };
    const click = (e: MouseEvent) => {
      const s = lab.logic;
      if (Math.hypot(e.clientX - x0, e.clientY - y0) > 6 || lab.picked || lab.dragging || lab.lens || lab.busy) return;
      if (s.phase === PH.identify) lab.identify(null);
      else if (s.phase === PH.kitten && !s.kittenClicked) lab.clickKitten(false);
    };
    el.addEventListener('pointerdown', press);
    el.addEventListener('click', click);
    return () => {
      el.removeEventListener('pointerdown', press);
      el.removeEventListener('click', click);
    };
  });
</script>

<div class="e8-overlay" bind:this={root}>
  {#each tags as l (l.id)}
    <span
      class="tag"
      class:wait={!l.ok}
      data-cover
      data-of={HOT_OF[l.id] ?? l.id}
      style:left="{l.x}px"
      style:top="{l.y}px"
      bind:offsetWidth={tagW[l.id]}
      bind:offsetHeight={tagH[l.id]}
    >{l.text}</span>
  {/each}
  {#each cells as c (c.id)}
    <button
      type="button"
      class="thing"
      class:dragged={lab.dragging === c.id}
      class:placed={c.placed}
      data-pick={c.id}
      aria-pressed={c.placed ? undefined : lab.picked === c.id}
      aria-label={c.name}
      style:left="{c.p.x}px"
      style:top="{c.p.y}px"
      use:dragCard={{ lab, id: c.id, label: c.name, icon: ICONS[c.id] }}
      onclick={() => pickItem(lab, c.id)}
    ></button>
  {/each}
  {#each swimmers as w (w.i)}
    {#if w.i === 0}
      <button
        type="button"
        class="thing swim"
        class:dragged={lab.dragging === swimmerId(0)}
        data-pick={swimmerId(0)}
        aria-pressed={lab.picked === swimmerId(0)}
        aria-label={T8.swimmer}
        bind:this={swimEl}
        style:left="{w.p.x}px"
        style:top="{w.p.y}px"
        use:dragCard={{ lab, id: swimmerId(0), label: T8.swimmer, icon: ICONS.sperm }}
        onclick={() => pickItem(lab, swimmerId(0))}
      ></button>
    {:else}
      <!-- the nine other sperm are the same choice for a pointer (drag one, or click it); a keyboard has the first -->
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
      <span
        class="thing swim"
        class:dragged={lab.dragging === swimmerId(w.i)}
        class:on={lab.picked === swimmerId(w.i)}
        aria-hidden="true"
        style:left="{w.p.x}px"
        style:top="{w.p.y}px"
        use:dragCard={{ lab, id: swimmerId(w.i), label: T8.swimmer, icon: ICONS.sperm }}
        onclick={() => pickItem(lab, swimmerId(w.i))}
      ></span>
    {/if}
  {/each}
  {#if fade > 0}<div class="fade" aria-hidden="true" style:opacity={fade}></div>{/if}
  {#if lab.lens && lens}
    <button type="button" class="lens" aria-label={fmt(T8.lensClose, lab.lens.label)} bind:this={lensEl} onclick={closeLens}>
      <span class="ring" aria-hidden="true" style:left="{lens.p.x}px" style:top="{lens.p.y}px" style:width="{lens.d}px"></span>
      <span class="chip" data-cover style:left="{lens.p.x}px" style:top="{Math.max(16, lens.p.y - lens.d / 2 + 6)}px">{lab.lens.label}</span>
    </button>
  {/if}
</div>

<style>
  .e8-overlay { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
  .tag {
    position: absolute; padding: 0.15rem 0.45rem; border-radius: var(--r-1);
    background: rgb(255 250 240 / 0.92); border: 1px solid var(--line); color: var(--ink); white-space: nowrap;
    font-family: var(--font-head); font-weight: 700; font-size: var(--fs-0); line-height: 1.2;
  }
  /* not measured yet: drawn once out of sight, then put in its place */
  .tag.wait { visibility: hidden; }
  /* a hotspot whose label shows keeps its name for screen readers, but its tip on hover or focus would only say it
     again over the label or next to it (and stay after a tap) */
  :global(body:has(.e8-overlay .tag[data-of='pig-left']:not(.wait)) [data-hotspot='pig-left'] .tip),
  :global(body:has(.e8-overlay .tag[data-of='pig-right']:not(.wait)) [data-hotspot='pig-right'] .tip),
  :global(body:has(.e8-overlay .tag[data-of='egg']:not(.wait)) [data-hotspot='egg'] .tip),
  :global(body:has(.e8-overlay .tag[data-of='zygote']:not(.wait)) [data-hotspot='zygote'] .tip),
  :global(body:has(.e8-overlay .tag[data-of='kitten']:not(.wait)) [data-hotspot='kitten'] .tip),
  :global(body:has(.e8-overlay .tag[data-of='part-head']:not(.wait)) [data-hotspot='part-head'] .tip),
  :global(body:has(.e8-overlay .tag[data-of='part-body']:not(.wait)) [data-hotspot='part-body'] .tip),
  :global(body:has(.e8-overlay .tag[data-of='part-legs']:not(.wait)) [data-hotspot='part-legs'] .tip),
  :global(body:has(.e8-overlay .tag[data-of='part-tail']:not(.wait)) [data-hotspot='part-tail'] .tip),
  :global(body:has(.e8-overlay .tag[data-of='part-ears']:not(.wait)) [data-hotspot='part-ears'] .tip),
  :global(body:has(.e8-overlay .tag[data-of='cmp0']:not(.wait)) [data-hotspot='cmp0'] .tip),
  :global(body:has(.e8-overlay .tag[data-of='cmp1']:not(.wait)) [data-hotspot='cmp1'] .tip),
  :global(body:has(.e8-overlay .tag[data-of='cmp2']:not(.wait)) [data-hotspot='cmp2'] .tip) { opacity: 0; }
  .thing {
    position: absolute; width: 48px; height: 48px; transform: translate(-50%, -50%); pointer-events: auto;
    padding: 0; border-radius: 50%; border: 2px dashed rgb(31 39 46 / 0.7); background: rgb(255 250 240 / 0.12);
    cursor: grab; touch-action: none;
  }
  .thing.placed { cursor: pointer; border-style: dotted; }
  .thing:hover, .thing[aria-pressed='true'], .thing.on { border-style: solid; border-color: var(--ink); background: rgb(255 250 240 / 0.3); }
  .thing:focus-visible { outline: 3px solid var(--ink); outline-offset: 2px; }
  .thing.dragged { opacity: 0.35; }
  .swim { border-color: rgb(255 255 255 / 0.75); }
  .fade { position: absolute; inset: 0; background: #fff6e4; }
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
