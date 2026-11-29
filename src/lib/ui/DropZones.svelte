<!-- HTML laid over the 3D view. While a card is dragged or picked, the places it can go light up as buttons with their
     names (choosing one places the picked card there: the keyboard path for every drag). Otherwise the things the
     student can click in the scene (a pot, an animal) get transparent buttons, so they can be reached with Tab too.
     Rectangles follow the camera: they are measured again after every frame the stage draws. Each place's name goes
     where it covers no other name and nothing laid over the 3D view (the bars, the panels, the caption, the note of
     the picked card): on an edge of its place, slid along it, inside it or just outside it. -->
<script lang="ts">
  import { tick } from 'svelte';
  import type { Lab } from '$lib/core/lab.svelte';
  import type { StageHost } from '$lib/core/stage-host';
  import { boxOnScreen, type Box } from '$lib/world/pick';
  import { focusItem } from '$lib/core/drag';

  let { lab, host, covers }: { lab: Lab; host: StageHost | null; covers?: () => (Element | null | undefined)[] } = $props();
  type Spot = { id: string; name: string; short?: string; x: number; y: number; w: number; h: number; rank: number; below: boolean; activate?: () => void };
  const MIN = 44;
  /** a label (a zone's name, a hotspot's tip) keeps this far from the sides of the 3D view */
  const EDGE = 4;
  let frame = $state(0);
  /** the size of the 3D view, and of each label (measured when it changes, never on a frame) */
  let W = $state(0), H = $state(0);
  const labelW = $state<Record<string, number>>({});
  const labelH = $state<Record<string, number>>({});
  type Rect = { l: number; t: number; r: number; b: number };
  let overlay = $state<HTMLElement>();
  /** what lies over the 3D view, in the overlay's pixels (measured when it changes size and when a card is taken up,
   *  never on a frame) */
  let blocked = $state<Rect[]>([]);
  function measureCovers() {
    const o = overlay?.getBoundingClientRect();
    const out: Rect[] = [];
    if (o && covers) {
      for (const e of covers()) {
        const r = e?.getBoundingClientRect();
        if (r && r.width > 0 && r.height > 0) out.push({ l: r.left - o.left, t: r.top - o.top, r: r.right - o.left, b: r.bottom - o.top });
      }
    }
    blocked = out;
  }

  $effect(() => {
    const h = host;
    if (!h) return;
    return h.watch(() => frame++);
  });
  const item = $derived(lab.picked ?? lab.dragging);
  $effect(() => {
    void W;
    void H;
    if (!item || !covers) return;
    const ro = new ResizeObserver(() => measureCovers());
    for (const e of covers()) if (e) ro.observe(e);
    measureCovers();
    return () => ro.disconnect();
  });

  function rectOf(h: StageHost, v: { cam: any; THREE: any }, box: Box) {
    const r = boxOnScreen(v.THREE, v.cam, lab.n, box);
    if (!r) return null;
    const W = h.el.clientWidth, H = h.el.clientHeight;
    let x0 = r.u0 * W, x1 = r.u1 * W, y0 = r.v0 * H, y1 = r.v1 * H;
    if (x1 - x0 < MIN) { const c = (x0 + x1) / 2; x0 = c - MIN / 2; x1 = c + MIN / 2; }
    if (y1 - y0 < MIN) { const c = (y0 + y1) / 2; y0 = c - MIN / 2; y1 = c + MIN / 2; }
    x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(W, x1); y1 = Math.min(H, y1);
    if (x1 - x0 < MIN / 2 || y1 - y0 < MIN / 2) return null;
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }
  const spots = $derived.by((): Spot[] => {
    void frame;
    void lab.rev;
    const h = host, v = lab.ready ? h?.view() : null;
    if (!h || !v) return [];
    const out: Spot[] = [];
    if (item) {
      for (const z of lab.zonesFor(item)) {
        const r = rectOf(h, v, z.box);
        if (r) out.push({ id: z.id, name: z.name, short: z.short, ...r, rank: z.rank ?? 0, below: z.label === 'bottom' });
      }
    } else {
      for (const s of lab.hotspots()) {
        const r = rectOf(h, v, s.box);
        if (r) out.push({ id: s.id, name: s.name, ...r, rank: 0, below: false, activate: s.activate });
      }
    }
    return out;
  });

  /** how far a label centred over its spot moves sideways to stay whole inside the 3D view (at 320 px wide a pot's
   *  name, centred over a pot near the side, would be cut by the edge) */
  function shift(s: Spot, w: number, dx = 0) {
    const half = w / 2, c = s.x + s.w / 2 + dx;
    if (!W || !half) return dx;
    if (c - half < EDGE) return dx + EDGE - (c - half);
    if (c + half > W - EDGE) return dx + Math.max(EDGE - (c - half), W - EDGE - (c + half));
    return dx;
  }

  type Place = { dx: number; y: number };
  /** the zone's border (see the CSS): a name's place is measured from the inside of it */
  const BORDER = 3;
  /** where each place's name goes: its centre, sideways from the middle of the place (dx) and down from the inside of
   *  its top edge (y). The smaller places (drawn on top, a higher rank) choose first; each takes the first spot that
   *  covers nothing (on its edge, on the other edge, slid to either end, inside from the top down, just outside),
   *  else the one that covers least */
  const places = $derived.by(() => {
    const out: Record<string, Place> = {};
    if (!item) return out;
    const GAP = 3;
    const taken = [...blocked];
    const cover = (q: Rect, r: Rect) =>
      Math.max(0, Math.min(q.r, r.r) - Math.max(q.l, r.l) + GAP) * Math.max(0, Math.min(q.b, r.b) - Math.max(q.t, r.t) + GAP);
    for (const s of [...spots].sort((a, b) => b.rank - a.rank || a.x - b.x)) {
      const w = labelW['zone-' + s.id] ?? 0, h = labelH['zone-' + s.id] ?? 0;
      const ih = s.h - 2 * BORDER, edge = s.below ? ih : 0;
      const box = (p: Place): Rect => {
        const cx = s.x + s.w / 2 + p.dx, cy = s.y + BORDER + p.y;
        return { l: cx - w / 2, r: cx + w / 2, t: cy - h / 2, b: cy + h / 2 };
      };
      let best: Place = { dx: shift(s, w), y: edge };
      if (w && h && H) {
        const ys = [edge, ih - edge];
        for (let y = h / 2 + GAP; y <= ih - h / 2 - GAP; y += h / 2) ys.push(y);
        ys.push(-BORDER - GAP - h / 2, ih + BORDER + GAP + h / 2);
        const xs = [0, (w - s.w) / 2 + GAP, (s.w - w) / 2 - GAP];
        let least = Infinity;
        search: for (const y of ys) {
          for (const x of xs) {
            const p = { dx: shift(s, w, x), y }, r = box(p);
            const cost = (r.t < 0 || r.b > H ? 1e6 : 0) + taken.reduce((a, q) => a + cover(q, r), 0);
            if (cost < least) [least, best] = [cost, p];
            if (cost === 0) break search;
          }
        }
        taken.push(box(best));
      }
      out[s.id] = best;
    }
    return out;
  });

  async function place(zone: string | null) {
    const id = lab.picked;
    lab.place(zone);
    await tick();
    if (id) focusItem(id);
  }
</script>

<div class="overlay" class:dragging={!!lab.dragging} bind:clientWidth={W} bind:clientHeight={H} bind:this={overlay}>
  {#if lab.picked}
    <!-- a click on the scene outside every zone is a drop there too (the logic answers, as for a drag) -->
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <div class="catch" onclick={() => place(null)}></div>
  {/if}
  {#each spots as s (s.id)}
    {#if item}
      <button
        type="button"
        class="zone"
        class:hover={lab.hover === s.id}
        data-zone={s.id}
        aria-label={s.short ? s.name : undefined}
        style:left="{s.x}px"
        style:top="{s.y}px"
        style:width="{s.w}px"
        style:height="{s.h}px"
        style:z-index={2 + s.rank}
        onclick={() => place(s.id)}
      ><span
        class="name paper"
        bind:offsetWidth={labelW['zone-' + s.id]}
        bind:offsetHeight={labelH['zone-' + s.id]}
        style:--dx="{places[s.id]?.dx ?? 0}px"
        style:--y="{places[s.id]?.y ?? 0}px"
      >{s.short ?? s.name}</span></button>
    {:else}
      <button
        type="button"
        class="hot"
        data-hotspot={s.id}
        style:left="{s.x}px"
        style:top="{s.y}px"
        style:width="{s.w}px"
        style:height="{s.h}px"
        onclick={() => s.activate?.()}
      ><span class="tip paper" bind:offsetWidth={labelW['hot-' + s.id]} style:--dx="{shift(s, labelW['hot-' + s.id] ?? 0)}px">{s.name}</span></button>
    {/if}
  {/each}
</div>

<style>
  .overlay { position: absolute; inset: 0; z-index: 2; pointer-events: none; }
  .catch { position: absolute; inset: 0; pointer-events: auto; cursor: crosshair; }
  .zone, .hot { position: absolute; margin: 0; padding: 0; background: transparent; pointer-events: auto; cursor: pointer; }
  .overlay.dragging .zone, .overlay.dragging .hot { pointer-events: none; }

  /* a lit zone: a dashed ink line with a white halo, so it shows on every colour of the scene (3:1 and more); the
     width of the line is BORDER in the script */
  .zone {
    border: 3px dashed var(--ink); border-radius: var(--r-2); outline-offset: 3px;
    box-shadow: 0 0 0 3px rgb(255 255 255 / 0.85), inset 0 0 0 3px rgb(255 255 255 / 0.85);
    background: rgb(255 250 240 / 0.14); transition: background-color 120ms, border-color 120ms;
  }
  .zone:hover, .zone.hover { background: rgb(255 250 240 / 0.32); border-style: solid; border-color: var(--coral-dark); }
  .name {
    position: absolute; left: 50%; top: var(--y, 0px); translate: calc(-50% + var(--dx, 0px)) -50%; padding: 0.15em 0.6em; border-radius: var(--r-1);
    font-weight: 700; line-height: 1.3; white-space: nowrap;
  }
  .zone:hover .name, .zone.hover .name { background: var(--coral-dark); color: var(--white); border-color: var(--coral-dark); }

  .hot { border: 0; border-radius: var(--r-2); }
  .hot:hover { box-shadow: 0 0 0 3px rgb(255 255 255 / 0.9), inset 0 0 0 2px rgb(34 48 60 / 0.5); }
  .tip {
    position: absolute; left: 50%; bottom: 100%; translate: calc(-50% + var(--dx, 0px)) -0.4rem; padding: 0.15em 0.6em; border-radius: var(--r-1);
    font-weight: 700; line-height: 1.3; white-space: nowrap; opacity: 0; transition: opacity 120ms;
    /* hidden or shown, the name never takes the pointer from a hotspot or zone under it */
    pointer-events: none;
  }
  .hot:hover .tip, .hot:focus-visible .tip { opacity: 1; }
</style>
