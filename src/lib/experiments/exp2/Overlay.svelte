<!-- Experiment 2's HTML over the 3D view: a button over each molecule the student can drag in the close-up of the leaf
     (dragged, or picked and placed with the zone buttons), and the magnifier's round close-up window (clicked, it goes
     back to the tray). -->
<script lang="ts">
  import { dragCard, pickItem } from '$lib/core/drag';
  import type { StageHost } from '$lib/core/stage-host';
  import { projectLocal } from '$lib/world/pick';
  import type TEXT from '$lib/content/exp2';
  import type { Exp2Lab } from './lab.svelte';
  import { gasPoint, type GasId } from './models';
  import { MAG_AT } from './scene';
  import { ICONS } from './icons';
  import { EXTRA } from './texts';
  import { parseGas } from './rules';

  let { lab, host }: { lab: Exp2Lab; host: StageHost | null } = $props();
  const md = $derived(lab.text.md as (typeof TEXT)['md']);
  let frame = $state(0);
  let root = $state<HTMLElement>();
  $effect(() => {
    const h = host;
    if (!h) return;
    return h.watch(() => frame++);
  });

  type Pt = { x: number; y: number };
  /** where points of the scene show over the 3D view, in the overlay's pixels (null: not on the screen) */
  function project(pts: [number, number, number][]): (Pt | null)[] {
    const h = host, v = lab.ready ? h?.view() : null;
    if (!h || !v) return pts.map(() => null);
    const W = h.el.clientWidth, H = h.el.clientHeight;
    return projectLocal(v.THREE, v.cam, lab.n, pts).map((p) => (p.front ? { x: p.u * W, y: p.v * H } : null));
  }

  const gases = $derived.by(() => {
    void frame;
    const ids = lab.gases, fresh = lab.fresh;
    const at = project(ids.map((id) => gasPoint(id as GasId, fresh)));
    return ids.flatMap((id, i) => {
      const p = at[i], g = parseGas(id);
      if (!p || !g) return [];
      return [{ id, name: lab.label(id), formula: md.gas[g.gas].split(' – ')[0], x: p.x, y: p.y }];
    });
  });

  /** the free part of the 3D view (not under the top bar, the tray, the side panel or the sheet), overlay pixels */
  function free() {
    const o = root?.getBoundingClientRect();
    if (!o) return null;
    const f = { l: 0, t: 0, r: o.width, b: o.height };
    for (const sel of ['.lab > .top', '.lab .tray-cell', '.lab .side-cell', '.lab .controls']) {
      const r = document.querySelector(sel)?.getBoundingClientRect();
      if (!r || r.width < 1 || r.height < 1 || r.bottom <= o.top || r.top >= o.bottom || r.right <= o.left || r.left >= o.right) continue;
      const l = r.left - o.left, t = r.top - o.top, rr = r.right - o.left, b = r.bottom - o.top;
      // a tall, narrow box is a column at the left or the right; anything else a band at the top or the bottom
      if (r.height >= o.height * 0.4 && r.width < o.width * 0.6) {
        if ((l + rr) / 2 < o.width / 2) f.l = Math.max(f.l, rr);
        else f.r = Math.min(f.r, l);
      } else if ((t + b) / 2 < o.height / 2) f.t = Math.max(f.t, b);
      else f.b = Math.min(f.b, t);
    }
    return f;
  }
  const lens = $derived.by(() => {
    void frame;
    const target = lab.mag;
    if (!target) return null;
    const p = project([MAG_AT[target]])[0], f = free();
    if (!p || !f) return null;
    const fw = f.r - f.l, fh = f.b - f.t, size = Math.round(Math.max(96, Math.min(220, Math.min(fw, fh) * 0.42))), pad = 8, tag = 40;
    const roomL = p.x - f.l, roomR = f.r - p.x;
    let x = roomL > roomR ? p.x - size * 0.95 : p.x + size * 0.95;
    x = Math.min(f.r - size / 2 - pad, Math.max(f.l + size / 2 + pad, x));
    const y = Math.min(f.b - size / 2 - pad - tag, Math.max(f.t + size / 2 + pad, p.y - size * 0.15));
    return { target, size, x, y };
  });
</script>

<div class="exp2-overlay" bind:this={root}>
  {#if gases.length}
    <div class="gases" role="group" aria-label={EXTRA.gases}>
      {#each gases as g (g.id)}
        <button
          type="button"
          class="gas"
          class:dragging={lab.dragging === g.id}
          style:left="{g.x}px"
          style:top="{g.y}px"
          data-pick={g.id}
          aria-label={g.name}
          aria-pressed={lab.picked === g.id}
          onclick={() => pickItem(lab, g.id)}
          use:dragCard={{ lab, id: g.id, label: g.name, icon: ICONS[g.id.split('-')[0]] }}
        >
          <span class="ring" aria-hidden="true"></span>
          <span class="formula" aria-hidden="true">{g.formula}</span>
        </button>
      {/each}
    </div>
  {/if}

  {#if lens}
    <button
      type="button"
      class="lens"
      data-cover
      style:left="{lens.x}px"
      style:top="{lens.y}px"
      style:--size="{lens.size}px"
      aria-label={EXTRA.magClose}
      onclick={() => lab.closeMag()}
    >
      <span class="glass" aria-hidden="true">
        {#if lens.target === 'leaf'}
          <svg viewBox="0 0 100 100" stroke-linecap="round">
            <rect width="100" height="100" fill="#5f9a46" />
            <path d="M-5 70 L105 30" stroke="#d9efb8" stroke-width="5" />
            <!-- the side veins bow toward the leaf's tip (up and to the right) -->
            {#each [0, 1, 2, 3, 4] as i (i)}
              <path d="M{8 + i * 21} {67 - i * 7.6} q{-7 - i / 2} -15 {-6 - i} -30" stroke="#bfe39a" stroke-width="2.4" fill="none" />
              <path d="M{8 + i * 21} {67 - i * 7.6} q{1 + i / 2} 14 {10 + i} 28" stroke="#bfe39a" stroke-width="2.4" fill="none" />
            {/each}
            {#each [[22, 22], [60, 14], [44, 80], [82, 66], [14, 90]] as [cx, cy] (cx)}
              <ellipse cx={cx} cy={cy} rx="5" ry="3" fill="#3f7d3a" stroke="#d9efb8" stroke-width="1.2" />
              <path d="M{cx - 3} {cy} h6" stroke="#22303c" stroke-width="1.3" />
            {/each}
          </svg>
        {:else if lens.target === 'stem'}
          <svg viewBox="0 0 100 100">
            <rect width="100" height="100" fill="#cfe7f2" />
            <rect x="26" width="48" height="100" fill="#6aa34e" />
            <rect x="40" width="20" height="100" fill="#a8d585" />
            <path d="M44 0 V100 M50 0 V100 M56 0 V100" stroke="#4f8a3c" stroke-width="1.6" />
            {#each [12, 38, 64, 90] as cy (cy)}
              <circle cx="47" cy={cy} r="3.2" fill="#3b8fd0" />
              <circle cx="53" cy={cy - 13} r="2.6" fill="#e0a646" />
            {/each}
          </svg>
        {:else}
          <svg viewBox="0 0 100 100" stroke-linecap="round">
            <rect width="100" height="100" fill="#7a5233" />
            {#each [[12, 14], [30, 80], [70, 20], [86, 70], [55, 90], [20, 50], [80, 42]] as [cx, cy] (cx)}
              <circle cx={cx} cy={cy} r="4" fill="#5a3a22" />
            {/each}
            <path d="M50 -5 C 48 30, 56 55, 48 105" stroke="#f1e2c0" stroke-width="7" fill="none" />
            <!-- the root hairs curl a little upward -->
            {#each [18, 34, 50, 66, 82] as y (y)}
              <path d="M51 {y} q-7 -1.5 -14 -6 M51 {y + 6} q7.5 -.5 15 -5" stroke="#f1e2c0" stroke-width="1.6" fill="none" />
            {/each}
            <circle cx="38" cy="40" r="2.6" fill="#3b8fd0" /><circle cx="64" cy="62" r="2.6" fill="#3b8fd0" />
          </svg>
        {/if}
      </span>
      <span class="tag paper heading" aria-hidden="true">{md.parts[lens.target].tag}</span>
    </button>
  {/if}
</div>

<style>
  .exp2-overlay, .gases { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
  .gas {
    position: absolute; width: 48px; height: 48px; margin: -24px 0 0 -24px; padding: 0; border: 0; border-radius: 50%;
    background: transparent; pointer-events: auto; cursor: grab; touch-action: none; user-select: none; -webkit-user-select: none;
  }
  .ring { position: absolute; inset: 2px; border-radius: 50%; border: 2px solid rgb(255 255 255 / 0.9); box-shadow: 0 0 0 2px rgb(34 48 60 / 0.6); }
  .gas:hover .ring, .gas[aria-pressed='true'] .ring { border-color: var(--white); box-shadow: 0 0 0 3px var(--coral-dark), 0 0 14px 4px rgb(255 240 200 / 0.8); }
  .formula {
    position: absolute; left: 50%; top: 100%; transform: translate(-50%, 2px); padding: 0 0.4em; border-radius: var(--r-1);
    background: var(--paper-hi); color: var(--ink); border: 1px solid var(--line); font-weight: 700; font-size: 0.9375rem; line-height: 1.35; white-space: nowrap;
  }
  .gas.dragging { opacity: 0.35; }
  .lens {
    position: absolute; width: var(--size); height: var(--size); margin: calc(var(--size) / -2) 0 0 calc(var(--size) / -2); padding: 0; border: 0;
    background: transparent; border-radius: 50%; pointer-events: auto; cursor: pointer; display: grid; justify-items: center;
  }
  .glass {
    display: block; width: 100%; height: 100%; border-radius: 50%; overflow: hidden; border: 6px solid #4a5661;
    box-shadow: 0 0 0 3px var(--paper-hi), 0 0 22px 8px rgb(255 226 150 / 0.85);
    animation: glow 1.8s ease-in-out infinite alternate;
  }
  .glass svg { width: 100%; height: 100%; }
  @keyframes glow { to { box-shadow: 0 0 0 3px var(--paper-hi), 0 0 30px 12px rgb(255 226 150 / 0.95); } }
  .tag { position: absolute; top: calc(100% + 6px); padding: 0.1em 0.6em; font-size: 0.9375rem; white-space: nowrap; }
  /* the molecules to drag lie in the scene, and the toasts pile up over its bottom (on a short screen over its middle):
     the pointer goes through a toast to a molecule under it (the toast's close button aside), instead of holding the
     toast there; a drag begun puts the toasts aside */
  :global(.lab:has(.exp2-overlay .gas) .toast) { pointer-events: none; }
  :global(.lab:has(.exp2-overlay .gas) .toast .close) { pointer-events: auto; }
</style>
