<!-- HTML tied to points of experiment 5's 3D view: the round close-up of the magnifier (a click puts it away); the
     eight dots of the open flower with their lines to the parts (the next one blinks, one looked at shows its name);
     the tip of the pollen tube (drag it down the style, then onto an ovule; or pick it and choose a place with the
     zone buttons); the male cell (drag it into the ovule, or pick it); the labels HẠT PHẤN, ỐNG PHẤN, NOÃN, TẾ BÀO
     SINH DỤC ĐỰC and CÁI, BẦU NHỤY → QUẢ, QUẢ; the magnifier over the fruit as its ovules turn into seeds (HẠT); and the
     one over the right half on the plate (Thịt quả, Phần dịch nhầy, HẠT). A button of this layer that goes away while
     it has the focus hands it to the next thing to do. -->
<script lang="ts">
  import { tick, untrack } from 'svelte';
  import type { StageHost } from '$lib/core/stage-host';
  import { dragCard, focusIsFree, focusItem, pickItem } from '$lib/core/drag';
  import { fmt } from '$lib/content/shared';
  import type TEXT from '$lib/content/exp5';
  import { localRay, projectLocal } from '$lib/world/pick';
  import type { V3 } from '$lib/models/kit';
  import { FLOWER as F } from '$lib/models/tomato';
  import { FRUIT_AT, FRUIT_R, HALF_PTS, HALF_R, HALVES, PARTS, femalePath, headPt, malePath, poseAt, tubePath, type Part } from './scene';
  import { DOTS, partText, type Exp5Lab, type Room } from './lab.svelte';
  import { ICONS } from './icons';
  import { T5 } from './texts';

  let { lab, host, covers }: { lab: Exp5Lab; host: StageHost | null; covers?: () => (Element | null | undefined)[] } = $props();
  const md = $derived(lab.text.md as (typeof TEXT)['md']);
  const app = $derived(lab.text.app as (typeof TEXT)['app']);
  let frame = $state(0);
  $effect(() => {
    const h = host;
    if (!h) return;
    return h.watch(() => frame++);
  });

  type XY = { x: number; y: number };
  /** a point of the scene on the overlay, in pixels (null: off the picture or behind the camera) */
  function at(p: V3): XY | null {
    const h = host, v = lab.ready ? h?.view() : null;
    if (!h || !v) return null;
    const [q] = projectLocal(v.THREE, v.cam, lab.n, [p]);
    const W = h.el.clientWidth, H = h.el.clientHeight;
    if (!q.front || q.u < 0 || q.u > 1 || q.v < 0 || q.v > 1) return null;
    return { x: q.u * W, y: q.v * H };
  }
  /** a point of the upright head (the structure view and the fertilization) in the scene */
  const up = (p: V3) => headPt(p, 0);
  const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const mix = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  /** whether an event of this type has run to its end */
  const over = (type: string, t: number) => {
    const e = lab.tl.last(type, t);
    return !!e && t >= e.t0 + e.dur;
  };
  /** the size on the overlay of a length at a point of the scene (sideways) */
  function across(p: V3, r: number): number {
    const a = at(p), b = at([p[0] + r, p[1], p[2]]);
    return a && b ? Math.hypot(b.x - a.x, b.y - a.y) : 0;
  }

  // ------------------------------------------------------------------ the dots of the open flower
  /** the names' widths once drawn */
  const nameW = $state<Record<string, number>>({});
  let root = $state<HTMLElement>();
  const dotsOn = $derived.by(() => {
    void frame;
    return lab.dots && over('cut', lab.tl.now);
  });
  const dots = $derived.by(() => {
    void frame;
    void lab.rev;
    if (!dotsOn) return [];
    const seen = lab.logic.observed, next = lab.nextPart, o = root?.getBoundingClientRect();
    // (the picture's free part: close to a part, the dots of the parts far from it go under the tray or the panel)
    const free = o?.width ? bands(o, remPx()) : null;
    return PARTS.flatMap((p) => {
      const a = at(up(DOTS[p].at)), b = at(up(DOTS[p].to));
      if (!a || !b) return [];
      if (free && (a.x < free.x0 || a.x > free.x1 || a.y < free.y0 || a.y > free.y1)) return [];
      // the name beside the dot, away from the flower; the lit one slid back inside the picture's free part if it
      // would leave it, another one there only if it fits (close to a part, it would slide over its own dot)
      const w = nameW[p] ?? 0, side = DOTS[p].side, x0 = (free?.x0 ?? 0) + 4, x1 = (free?.x1 ?? o?.width ?? 0) - 4;
      const left = side < 0 ? a.x - 26 - w : a.x + 26, lit = lab.lit === p;
      const shift = x1 > x0 && w ? clamp(left, x0, Math.max(x0, x1 - w)) - left : 0;
      const named = !!seen[p] && (lit || Math.abs(shift) < 1);
      return [{ p, a, b, side, shift: lit ? shift : 0, seen: !!seen[p], named, next: p === next, lit }];
    });
  });
  // the dots come once the flower has turned: the blinking one takes the focus from QUAN SÁT CẤU TẠO HOA (or from
  // nowhere useful)
  let dotsWere = false;
  $effect(() => {
    const on = dotsOn;
    if (on && !dotsWere) {
      void tick().then(() => {
        if (focusIsFree() || document.activeElement?.matches('[data-btn="structure"]')) root?.querySelector<HTMLElement>('.dot.next')?.focus();
      });
    }
    dotsWere = on;
  });
  const dotName = (p: Part, next: boolean) => (next ? `${md.parts[p]}, ${T5.nextDot}` : md.parts[p]);

  // ------------------------------------------------------------------ the room of the close-up of a part
  /** the lines a text takes in a column this wide in this font (the browser's own measure; words wrap at spaces) */
  let pen: CanvasRenderingContext2D | null = null;
  function linesOf(text: string, width: number, font: string): number {
    pen ??= document.createElement('canvas').getContext('2d');
    if (!pen || width < 40) return Math.ceil(text.length / 8);
    pen.font = font;
    // a little slack: the canvas measures the words one by one, the page lays out whole lines
    const max = width / 1.06, space = pen.measureText(' ').width;
    let n = 1, x = 0;
    for (const word of text.split(/\s+/).filter(Boolean)) {
      const w = pen.measureText(word).width;
      if (x > 0 && x + space + w > max) {
        n++;
        x = w;
      } else x += (x > 0 ? space : 0) + w;
    }
    return n;
  }
  /** a name's width before it was drawn: its text in the names' font, their padding and the lit one's border */
  function nameGuess(p: Part, fs: number, rem: number): number {
    pen ??= document.createElement('canvas').getContext('2d');
    if (!pen) return md.parts[p].length * 0.7 * fs + 0.8 * rem + 4;
    pen.font = `700 ${fs}px ${getComputedStyle(root!).getPropertyValue('--font-head') || 'sans-serif'}`;
    return pen.measureText(md.parts[p]).width * 1.06 + 0.8 * rem + 4;
  }
  /** the toasts' place at the foot of the picture's free part (they are not among the frame's covers): the newest
   *  one on a phone (the frame's .short layout shows no other), two on a larger screen; each as tall as the tallest
   *  a click on the dots can raise (its part's sentence, the order's reminder, the wait, the end), laid out as the
   *  toasts are (Toasts.svelte: at most 34rem wide in the middle column, a 44px button, a line height of 1.4) */
  let band = { key: '', h: 0 };
  function toastBand(p: Part, colW: number, rem: number): number {
    const body = getComputedStyle(document.body), fs = parseFloat(body.fontSize) || 16;
    const short = !!root?.closest('.short'), next = lab.nextPart;
    const key = `${p} ${next} ${Math.round(colW)} ${fs} ${rem} ${short}`;
    if (band.key === key) return band.h;
    const btn = Math.max(44, 2.75 * rem), textW = Math.min(34 * rem, colW) - 2.35 * rem - btn - 2;
    const font = `600 ${fs}px ${body.fontFamily}`;
    const tall = (t: string) => Math.max(linesOf(t, textW, font) * 1.4 * fs, btn) + rem + 2;
    const mine = [partText(p), fmt(app.obsOrder, md.parts[next ?? p]), app.busy, ...(next ? [] : [app.obsDone])];
    const texts = short ? mine : [...mine, ...PARTS.map(partText), app.obsDone];
    // (on a larger screen two: the part's own and the one before it, still there when its dot was clicked right after
    // the camera's move; a third comes only with three clicks within a toast's life and goes in a few seconds)
    const one = Math.max(...texts.map(tall)), n = short ? 1 : 2;
    // (the toasts end 1.25rem above the stage's foot: the middle column's padding and their cell's)
    band = { key, h: 1.25 * rem + n * one + (n - 1) * 0.5 * rem };
    return band.h;
  }
  type Edges = { L: number; R: number; T: number; B: number };
  /** the stage's free part in px from a box's corner (the stage's or the overlay's): what the bands of the frame's
   *  covers leave, as the stage frames it (stage-host freeRect: the top bar, the tray, the panel or the sheet), less
   *  the middle column's gaps; and the smaller covers over the picture (the note of a picked card) */
  function bands(o: DOMRect, rem: number) {
    const W = o.width, H = o.height;
    let x0 = 0, x1 = W, y0 = 0, y1 = H;
    const small: Edges[] = [];
    for (const e of covers?.() ?? []) {
      if (!e || root?.contains(e)) continue;
      const r = e.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      const L = r.left - o.left, R = r.right - o.left, T = r.top - o.top, B = r.bottom - o.top;
      if (R <= 0 || L >= W || B <= 0 || T >= H) continue;
      if (R - L >= 0.6 * W) {
        if (T < 0.12 * H && B < 0.6 * H) y0 = Math.max(y0, B);
        else if (B > 0.88 * H && T > 0.4 * H) y1 = Math.min(y1, T);
      } else if (B - T >= 0.4 * H) {
        if (L < 0.12 * W && R < 0.6 * W) x0 = Math.max(x0, R);
        else if (R > 0.88 * W && L > 0.4 * W) x1 = Math.min(x1, L);
      } else small.push({ L, R, T, B });
    }
    const gap = 0.75 * rem;
    if (x0 > 0) x0 += gap;
    if (x1 < W) x1 -= gap;
    if (y0 > 0) y0 += gap;
    return { x0, x1, y0, y1, small, gap };
  }
  const remPx = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  /** the free part of the 3D view for the close-up of a part (lab.framing), in the stage's pixels: the bands above;
   *  a smaller cover keeps it above or below; then the toasts' place at its foot. With the names' widths (drawn, or
   *  guessed before they are) */
  function room(p: Part): Room | null {
    const o = host?.el.getBoundingClientRect();
    if (!o || !o.width || !o.height || !root) return null;
    const W = o.width, H = o.height, rem = remPx();
    const free = bands(o, rem), gap = free.gap;
    let { x0, x1, y0, y1 } = free;
    for (const s of free.small) {
      if (s.R <= x0 || s.L >= x1 || s.B <= y0 || s.T >= y1) continue;
      if (s.T + s.B < y0 + y1) y0 = Math.max(y0, s.B + 4);
      else y1 = Math.min(y1, s.T - 4);
    }
    y1 -= toastBand(p, Math.min(x1 - x0, W - 2 * gap), rem);
    const fs = parseFloat(getComputedStyle(root).fontSize) || 16;
    const names: Partial<Record<Part, number>> = {};
    for (const q of PARTS) names[q] = nameW[q] ? nameW[q] + 2 : nameGuess(q, fs, rem);
    return { w: W, h: H, x0, x1, y0, y1, names };
  }
  $effect(() => {
    lab.room = room;
    return () => {
      if (lab.room === room) lab.room = null;
    };
  });
  // after each picture, and once a note or the sheet came or went, the close-up's room is checked again
  $effect(() => {
    void frame;
    void lab.picked;
    void lab.sheetOpen;
    untrack(() => lab.refit());
  });

  // ------------------------------------------------------------------ the tube's tip and the male cell
  const tip = $derived.by(() => {
    void frame;
    void lab.rev;
    if (!lab.tipPhase) return null;
    const tp = tubePath(lab.tl, lab.tl.now, lab.look);
    return tp ? at(up(tp.tip)) : null;
  });
  const male = $derived.by(() => {
    void frame;
    void lab.rev;
    if (!lab.maleReady) return null;
    const m = malePath(lab.tl, lab.tl.now, lab.ovule);
    return m ? at(up(m)) : null;
  });

  /** the pointer on the tip: down the style it follows the style only (the tube only grows); in the ovary it follows
   *  the pointer on the cut face, inside the ovary; let go, the lab decides. A press without a move is a click (the
   *  tip is picked, as a tray card is) */
  let grip: { id: number; x0: number; y0: number; moved: boolean; t: number; off: boolean; at: XY | null } | null = null;
  let skipClick = false;
  function local(e: PointerEvent): XY {
    const o = root!.getBoundingClientRect();
    return { x: e.clientX - o.left, y: e.clientY - o.top };
  }
  function tipDown(e: PointerEvent) {
    if (!e.isPrimary || e.button > 0 || !root) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    // (a finger's drag ends with no click, so the skip a drag leaves must not eat the next tap)
    skipClick = false;
    grip = { id: e.pointerId, x0: e.clientX, y0: e.clientY, moved: false, t: lab.logic.tube, off: false, at: null };
  }
  function tipMove(e: PointerEvent) {
    const g = grip;
    if (!g || e.pointerId !== g.id) return;
    if (!g.moved && Math.hypot(e.clientX - g.x0, e.clientY - g.y0) < (e.pointerType === 'touch' ? 10 : 6)) return;
    g.moved = true;
    const q = local(e);
    g.at = q;
    if (lab.tipPhase === 'tube') {
      const a = at(up(F.styleIn)), b = at(up(F.entry));
      if (!a || !b) return;
      const vx = b.x - a.x, vy = b.y - a.y, k = clamp(((q.x - a.x) * vx + (q.y - a.y) * vy) / (vx * vx + vy * vy || 1));
      g.off = Math.hypot(q.x - (a.x + k * vx), q.y - (a.y + k * vy)) > 40;
      if (!g.off) {
        g.t = Math.max(g.t, k);
        lab.dragTube(k);
      }
    } else if (lab.tipPhase === 'tip') {
      const h = host, v = h?.view();
      if (!h || !v || !root) return;
      const r = localRay(v.THREE, v.cam, lab.n, q.x / root.clientWidth, q.y / root.clientHeight);
      const z = F.ovules[0][2];
      if (Math.abs(r.d[2]) < 1e-6) return;
      const s = (z - r.o[2]) / r.d[2], foot = up([0, 0, 0])[1];
      let x = r.o[0] + s * r.d[0], y = r.o[1] + s * r.d[1] - foot;
      // inside the ovary's cut face
      const cx = F.ovary[0], cy = F.ovary[1], d = Math.hypot(x - cx, y - cy), R = F.ovaryR * 0.85;
      if (d > R) [x, y] = [cx + ((x - cx) * R) / d, cy + ((y - cy) * R) / d];
      lab.moveTip([x, y, z]);
    }
  }
  function tipUp(e: PointerEvent) {
    const g = grip;
    if (!g || e.pointerId !== g.id) return;
    grip = null;
    if (!g.moved) return;
    skipClick = true;
    if (lab.tipPhase === 'tube') lab.releaseTube(g.t, g.off);
    else if (lab.tipPhase === 'tip') {
      // let go on an ovule (or near one, as a finger is not a pin)
      let best = -1, bestD = 28;
      F.ovules.forEach((o, i) => {
        const p = at(up(o));
        const d = p && g.at ? Math.hypot(p.x - g.at.x, p.y - g.at.y) : Infinity;
        if (d < bestD) [best, bestD] = [i, d];
      });
      lab.releaseTip(best);
    }
  }
  function tipCancel(e: PointerEvent) {
    if (!grip || e.pointerId !== grip.id) return;
    grip = null;
    lab.dragTube(lab.logic.tube);
    lab.moveTip(null);
  }
  function tipClick() {
    if (skipClick) {
      skipClick = false;
      return;
    }
    void pickItem(lab, 'tip');
  }

  // ------------------------------------------------------------------ the labels
  type Tag = { id: string; text: string; p: XY | null; how: 'above' | 'below' | 'right' | 'left'; gap: number; blink?: boolean };
  type Placed = Tag & { x: number; y: number; ok: boolean };
  type Rect = { l: number; r: number; t: number; b: number; ui?: boolean };
  /** the labels' sizes once drawn (they change only with the text's size and spacing) */
  const tagW = $state<Record<string, number>>({}), tagH = $state<Record<string, number>>({});

  /** what the frame lays over the 3D view (the bars, the panels, the caption, TẠM DỪNG, the buttons below), in the
   *  overlay's pixels; not this layer's own labels */
  function frameBoxes(): Rect[] {
    const o = root?.getBoundingClientRect();
    if (!o || !covers) return [];
    return covers().flatMap((e) => {
      if (!e || root!.contains(e)) return [];
      const r = e.getBoundingClientRect();
      return r.width > 0 && r.height > 0 ? [{ l: r.left - o.left, r: r.right - o.left, t: r.top - o.top, b: r.bottom - o.top, ui: true }] : [];
    });
  }
  /** a point under one of the frame's things */
  const underFrame = (p: { x: number; y: number }) => frameBoxes().some((b) => p.x >= b.l && p.x <= b.r && p.y >= b.t && p.y <= b.b);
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
      let x = l.how === 'right' ? p.x + l.gap : l.how === 'left' ? p.x - l.gap - w : p.x - w / 2;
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
    const s = lab.logic, tl = lab.tl, t = tl.now, v = lab.view, out: Tag[] = [];
    if (lab.lensUp) return [];
    const tag = (id: string, text: string, p: V3, how: Tag['how'] = 'above', gap = 6, blink = false) => out.push({ id, text, p: at(p), how, gap, blink });
    if (v === 'fert' || v === 'ovary') {
      const tp = tubePath(tl, t, lab.look);
      if (v === 'fert' && s.pollinated && !s.tubeAtOvary) tag('pollen', md.labels.pollen, up(F.grain), 'right', 18);
      const down = tp?.parts[1];
      if (v === 'fert' && down) tag('tube', md.labels.tube, up(mix(down[0], down[1], 0.5)), 'left', 16);
      if (v === 'ovary' && tp) tag('tube', md.labels.tube, up([F.entry[0], F.entry[1] + 0.012, F.entry[2]]), 'right', 16);
      if (v === 'ovary') {
        const m = malePath(tl, t, lab.ovule), f = femalePath(tl, t, lab.ovule);
        if (m) tag('male', md.labels.male, up(m), 'left', 26);
        if (f) tag('female', md.labels.female, up(f), 'below', 14);
        else if (lab.ovule >= 0) tag('ovule', md.parts.ovule, up(F.ovules[lab.ovule]), 'below', 12);
      }
    }
    // day 7: the ovary has become a small fruit on the stand
    if (lab.arrow) tag('arrow', md.labels.arrow, headPt([0.09, 0.085, 0], F.tilt), 'right', 4);
    // the fruit on the plant, until it is picked (it blinks while it waits for its click)
    if (lab.planted && v === 'plant' && over('toPlant', t) && !tl.last('pick', t)) {
      tag('fruit', md.labels.fruit, [FRUIT_AT[0], FRUIT_AT[1] + FRUIT_R * 1.15, FRUIT_AT[2]], 'above', 4, s.lapse === 'at14' || s.lapse === 'at30');
    }
    // the right half on the plate, under its magnifier: the names outside its rim, a line to each part
    if (plate) {
      const { p, d } = plate, r = d / 2 + 4;
      for (const [id, , how] of plateTags) {
        const a = how === 'right' ? { x: p.x + r, y: p.y } : { x: p.x, y: how === 'above' ? p.y - r : p.y + r };
        out.push({ id, text: md.labels[id], p: a, how, gap: 4, blink: false });
      }
    }
    return apart(out.filter((l) => l.p));
  });

  // ------------------------------------------------------------------ the magnifiers
  const lens = $derived.by(() => {
    void frame;
    void lab.rev;
    if (!lab.lensUp) return null;
    const h = host, W = h?.el.clientWidth ?? 0, H = h?.el.clientHeight ?? 0;
    const p = at(headPt([0, lab.logic.cut ? 0.15 : 0.1, 0], poseAt(lab.tl, lab.tl.now).tilt)) ?? { x: W / 2, y: H / 2 };
    return { p, d: Math.max(120, Math.min(360, 0.62 * Math.min(W, H))) };
  });
  /** the fruit as its ovules turn into seeds (HẠT once they have) */
  const seedLens = $derived.by(() => {
    void frame;
    void lab.rev;
    const t = lab.tl.now, e = lab.tl.last('seeds', t);
    if (lab.view !== 'fruit' || !e || t < e.t0 + 0.12 * e.dur || lab.tl.last('lapse3', t)) return null;
    const p = at(FRUIT_AT);
    return p ? { p, d: Math.max(96, 2.9 * across(FRUIT_AT, FRUIT_R)), seeds: t >= e.t0 + 0.8 * e.dur } : null;
  });
  const plateTags = [
    ['flesh', HALF_PTS.flesh, 'right'],
    ['jelly', HALF_PTS.jelly, 'above'],
    ['seed', HALF_PTS.seed, 'below'],
  ] as const;
  /** the lines from the names round the plate's magnifier to their parts */
  const plateLines = $derived.by(() => {
    if (!plate) return [];
    const { p, d } = plate, r = d / 2 + 4;
    return plateTags.flatMap(([id, q, how]) => {
      const b = at(q);
      const a = how === 'right' ? { x: p.x + r, y: p.y } : { x: p.x, y: how === 'above' ? p.y - r : p.y + r };
      return b ? [{ id, a, b }] : [];
    });
  });
  /** the right half on the plate, once the fruit is cut */
  const plate = $derived.by(() => {
    void frame;
    void lab.rev;
    const t = lab.tl.now, e = lab.tl.last('slice', t);
    if (lab.view !== 'plate' || !e || t < e.t0 + e.dur) return null;
    const p = at(HALVES[1]);
    // not over the open bottom sheet or the panels: its rim, lines and names go while the half is under them
    return p && !lab.sheetOpen && !underFrame(p) ? { p, d: Math.max(120, 3.1 * across(HALVES[1], HALF_R)) } : null;
  });

  /** the close-up put away: its button (which had the focus) is gone, so the focus goes back to the magnifier's card */
  async function closeLens() {
    lab.closeLens();
    await tick();
    focusItem('lens');
  }

  // a button of this layer that goes (the tip once it reaches its ovule, the male cell once it is in, a dot out of
  // the picture) while it has the focus: the focus goes to the next thing to do, unless it went somewhere already
  const handle = () => document.querySelector<HTMLElement>('[aria-controls="panel-more"]');
  function focusFirst(...els: (HTMLElement | null | undefined)[]) {
    for (const el of els) {
      el?.focus();
      if (el && document.activeElement === el) return;
    }
  }
  $effect.pre(() => {
    void frame;
    void lab.rev;
    const a = document.activeElement;
    if (!root || !a || !root.contains(a)) return;
    void tick().then(() => {
      if (!focusIsFree()) return;
      const q = (sel: string) => root?.querySelector<HTMLElement>(sel) ?? document.querySelector<HTMLElement>(sel);
      focusFirst(q('.dot.next'), q('[data-pick]'), q('[data-btn]:not([data-done]):not([aria-disabled="true"])'), handle(), q('[data-focus-rest]'));
    });
  });
</script>

<div class="e5-overlay" bind:this={root}>
  {#if dots.length}
    <svg class="lines" aria-hidden="true">
      {#each dots as d (d.p)}
        <line class="halo" x1={d.a.x} y1={d.a.y} x2={d.b.x} y2={d.b.y} />
        <line class:lit={d.lit} x1={d.a.x} y1={d.a.y} x2={d.b.x} y2={d.b.y} />
      {/each}
    </svg>
    {#each dots as d (d.p)}
      <button
        type="button"
        class="dot"
        class:next={d.next}
        class:seen={d.seen}
        class:lit={d.lit}
        aria-label={dotName(d.p, d.next)}
        style:left="{d.a.x}px"
        style:top="{d.a.y}px"
        onclick={() => lab.observe(d.p)}
      >
        <span class="core" aria-hidden="true"></span>
        <!-- (every name is drawn, out of sight until its part was seen, so the close-up knows its width before; out of
             sight too when it would not fit in the picture's free part) -->
        <span class="name" class:left={d.side < 0} class:unseen={!d.named} aria-hidden="true" style:--shift="{d.shift}px" bind:offsetWidth={nameW[d.p]}>{md.parts[d.p]}</span>
      </button>
    {/each}
  {/if}

  {#if seedLens}
    <span class="glass" aria-hidden="true" style:left="{seedLens.p.x}px" style:top="{seedLens.p.y}px" style:width="{seedLens.d}px"></span>
    {#if seedLens.seeds}
      <span class="chip" data-cover style:left="{seedLens.p.x}px" style:top="{Math.max(16, seedLens.p.y - seedLens.d / 2)}px">{md.labels.seed}</span>
    {/if}
  {/if}
  {#if plate}
    <span class="glass" aria-hidden="true" style:left="{plate.p.x}px" style:top="{plate.p.y}px" style:width="{plate.d}px"></span>
    <svg class="lines" aria-hidden="true">
      {#each plateLines as l (l.id)}
        <line class="halo" x1={l.a.x} y1={l.a.y} x2={l.b.x} y2={l.b.y} />
        <line x1={l.a.x} y1={l.a.y} x2={l.b.x} y2={l.b.y} />
        <circle cx={l.b.x} cy={l.b.y} r="3" />
      {/each}
    </svg>
  {/if}

  {#each tags as l (l.id)}
    <span
      class="tag"
      class:wait={!l.ok}
      class:blink={l.blink}
      data-cover
      data-at="{Math.round(l.p!.x)} {Math.round(l.p!.y)}"
      style:left="{l.x}px"
      style:top="{l.y}px"
      bind:offsetWidth={tagW[l.id]}
      bind:offsetHeight={tagH[l.id]}
    >{l.text}</span>
  {/each}


  {#if tip}
    <button
      type="button"
      class="grip"
      class:dragged={lab.picked === 'tip'}
      data-pick="tip"
      aria-pressed={lab.picked === 'tip'}
      aria-label={T5.tubeTip}
      style:left="{tip.x}px"
      style:top="{tip.y}px"
      onpointerdown={tipDown}
      onpointermove={tipMove}
      onpointerup={tipUp}
      onpointercancel={tipCancel}
      onclick={tipClick}
    ></button>
  {/if}
  {#if male}
    <button
      type="button"
      class="grip cell"
      class:dragged={lab.dragging === 'male'}
      data-pick="male"
      aria-pressed={lab.picked === 'male'}
      aria-label={md.labels.male}
      style:left="{male.x}px"
      style:top="{male.y}px"
      use:dragCard={{ lab, id: 'male', label: md.labels.male, icon: ICONS.male }}
      onclick={() => pickItem(lab, 'male')}
    ></button>
  {/if}

  {#if lens}
    <button type="button" class="lens" aria-label={T5.lensClose} onclick={closeLens}>
      <span class="ring" aria-hidden="true" style:left="{lens.p.x}px" style:top="{lens.p.y}px" style:width="{lens.d}px"></span>
    </button>
  {/if}
</div>

<style>
  .e5-overlay { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
  .lines { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
  .lines line { stroke: #2b3440; stroke-width: 2; stroke-linecap: round; }
  .lines line.halo { stroke: rgb(255 250 240 / 0.85); stroke-width: 5; }
  .lines line.lit { stroke: #b4561f; stroke-width: 2.5; }
  .lines circle { fill: #2b3440; stroke: rgb(255 250 240 / 0.85); stroke-width: 1.5; }
  .dot {
    position: absolute; width: 44px; height: 44px; transform: translate(-50%, -50%); pointer-events: auto;
    display: grid; place-items: center; padding: 0; border: 0; border-radius: 50%; background: none; cursor: pointer;
  }
  .dot .core {
    width: 18px; height: 18px; border-radius: 50%; background: #fffaf0; border: 3px solid #2b3440;
    box-shadow: 0 0 0 2px rgb(255 250 240 / 0.7);
  }
  .dot.seen .core { background: #3f7d62; border-color: #1f3d30; }
  .dot.lit .core { background: #f2a93b; border-color: #7a3d12; }
  .dot.next .core { background: #ffe27a; border-color: #2b3440; box-shadow: 0 0 0 4px rgb(255 226 122 / 0.6); }
  .dot:hover .core { transform: scale(1.15); }
  .dot:focus-visible { outline: 3px solid var(--ink); outline-offset: 1px; }
  @media (prefers-reduced-motion: no-preference) {
    /* 4 blinks (4.4 s): nothing moves for more than 5 s (WCAG 2.2.2) */
    .dot.next .core { animation: blink 1.1s ease-in-out 4; }
    .tag.blink { animation: blink-tag 1.1s ease-in-out 4; }
  }
  @keyframes blink { 50% { box-shadow: 0 0 0 10px rgb(255 226 122 / 0.15); transform: scale(1.18); } }
  @keyframes blink-tag { 50% { background: #ffe27a; } }
  .dot .name {
    position: absolute; top: 50%; left: calc(100% + 4px); transform: translate(var(--shift, 0px), -50%);
    padding: 0.1rem 0.4rem; border-radius: var(--r-1); background: rgb(255 250 240 / 0.94); border: 1px solid var(--line);
    font-family: var(--font-head); font-weight: 700; font-size: var(--fs-0); line-height: 1.2; color: var(--ink); white-space: nowrap;
  }
  .dot .name.left { left: auto; right: calc(100% + 4px); }
  .dot .name.unseen { visibility: hidden; }
  .dot.lit .name { border: 2px solid #b4561f; }
  .tag {
    position: absolute; padding: 0.15rem 0.45rem; border-radius: var(--r-1);
    background: rgb(255 250 240 / 0.94); border: 1px solid var(--line); color: var(--ink); white-space: nowrap;
    font-family: var(--font-head); font-weight: 700; font-size: var(--fs-0); line-height: 1.2;
  }
  /* not measured yet: drawn once out of sight, then put in its place */
  .tag.wait { visibility: hidden; }
  .grip {
    position: absolute; width: 44px; height: 44px; transform: translate(-50%, -50%); pointer-events: auto;
    padding: 0; border-radius: 50%; border: 2px dashed rgb(31 39 46 / 0.75); background: rgb(255 250 240 / 0.14);
    cursor: grab; touch-action: none;
  }
  .grip:hover, .grip[aria-pressed='true'] { border-style: solid; border-color: var(--ink); background: rgb(255 250 240 / 0.3); }
  .grip:focus-visible { outline: 3px solid var(--ink); outline-offset: 2px; }
  .grip:active { cursor: grabbing; }
  .grip.dragged { opacity: 0.45; }
  .cell { border-color: rgb(47 111 150 / 0.9); }
  .lens { position: absolute; inset: 0; pointer-events: auto; padding: 0; border: 0; background: none; cursor: zoom-out; }
  .lens:focus-visible { outline: 3px solid var(--ink); outline-offset: -6px; }
  .ring, .glass { position: absolute; aspect-ratio: 1; transform: translate(-50%, -50%); border-radius: 50%; }
  .ring { border: 10px solid #3e4a55; box-shadow: 0 0 0 100vmax rgb(20 27 43 / 0.55), inset 0 0 0 3px rgb(255 255 255 / 0.5); }
  /* the magnifiers over the fruit and the plate: a rim only, the rest of the picture stays in sight */
  .glass { border: 7px solid #3e4a55; box-shadow: inset 0 0 0 3px rgb(255 255 255 / 0.55), 0 2px 8px rgb(20 27 43 / 0.35); }
  .chip {
    position: absolute; transform: translate(-50%, -50%); padding: 0.2rem 0.75rem; border-radius: 999px; white-space: nowrap;
    background: #fffaf0; border: 2px solid #3e4a55; font-family: var(--font-head); font-weight: 700; font-size: 1.1rem; color: var(--ink);
  }
</style>
