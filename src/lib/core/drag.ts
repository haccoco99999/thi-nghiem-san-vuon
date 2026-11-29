// Dragging a tray card onto the 3D scene with Pointer Events (mouse, pen, touch), as a Svelte action on the card (or on
// a button over a thing in the scene that can be moved, ExperimentModule.Overlay: it must stay in the page while it is
// dragged, lab.dragging === its id).
// Below a few pixels of movement the press is a tap or a click, which picks the card (pick and place, lab.svelte.ts);
// past it a paper copy of the card follows the pointer and the zone under it lights up. Released on the scene, the
// logic decides (lab.drop); released anywhere else, or cancelled (Escape, a lost pointer), nothing happens. A card
// that is not taken glides back to its place in the tray; a card that is taken shrinks into the scene.
import { tick } from 'svelte';
import type { Lab } from './lab.svelte';
import { reducedMotion } from './motion';

export type DragParams = { lab: Lab; id: string; label: string; icon: string };

const THRESHOLD: Record<string, number> = { mouse: 6, pen: 8, touch: 10 };

/** where the focus goes when a picked item is placed or let go: its tray card, or the button over the scene it was
 *  picked from (data-pick); when that is gone (the molecule went into the leaf), the first such button or card */
export function focusItem(id: string | null) {
  const q = (s: string) => document.querySelector<HTMLElement>(s);
  (q(`[data-card="${id}"]`) ?? q(`[data-pick="${id}"]`) ?? q('[data-pick]') ?? q('[data-card]'))?.focus();
}

/** pick and place for a thing in the scene (its button over the 3D view carries data-pick): as a tray card does, it
 *  is picked and the focus goes to the first place it can go */
export async function pickItem(lab: Lab, id: string) {
  if (!lab.ready) return;
  lab.pick(id);
  if (lab.picked !== id) return;
  await tick();
  document.querySelector<HTMLElement>('[data-zone]')?.focus();
}
/** whether the focus is nowhere useful, so that an experiment may move it on (to its results, say): on the page itself,
 *  on an element that is gone, or resting on the side panel's task line (data-focus-rest), where LabScreen puts it
 *  when the button that had it goes away */
export function focusIsFree() {
  const a = document.activeElement;
  return !a || a === document.body || !a.isConnected || a.hasAttribute('data-focus-rest');
}
const BACK_MS = 300, IN_MS = 180;

/** whether a point of the page is over the 3D scene (and not over the tray, the panel, a toast or a dialog) */
export function overStage(x: number, y: number) {
  const el = document.elementFromPoint(x, y);
  return !!el?.closest('[data-over-stage]');
}

export function dragCard(node: HTMLElement, params: DragParams) {
  let p = params;
  let s: { pid: number; x0: number; y0: number; type: string; pan: string; on: boolean; ghost: HTMLElement | null } | null = null;
  let swallow = false;

  function down(e: PointerEvent) {
    if (s || !e.isPrimary || e.button !== 0 || !p.lab.ready) return;
    // a finger or a pen may pan the tray the way the card's touch-action allows (pan-x on the strip, pan-y in the column)
    const pan = e.pointerType === 'mouse' ? '' : getComputedStyle(node).touchAction;
    s = { pid: e.pointerId, x0: e.clientX, y0: e.clientY, type: e.pointerType, pan, on: false, ghost: null };
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
    window.addEventListener('keydown', key, true);
    window.addEventListener('blur', cancel);
  }
  function begin() {
    if (!s) return;
    s.on = true;
    p.lab.unpick();
    p.lab.dragging = p.id;
    p.lab.play('pick');
    p.lab.host?.hold(true);
    const g = document.createElement('div');
    g.className = 'drag-ghost paper';
    g.setAttribute('aria-hidden', 'true');
    g.innerHTML = `<span class="drag-ghost-icon">${p.icon}</span><span class="drag-ghost-name"></span>`;
    (g.lastChild as HTMLElement).textContent = p.label;
    document.body.appendChild(g);
    document.body.classList.add('is-dragging');
    s.ghost = g;
  }
  function follow(x: number, y: number) {
    const g = s?.ghost;
    if (!g) return;
    // a finger hides what is under it: the copy sits a little above and to the side of a touch
    const dx = s!.type === 'touch' ? -g.offsetWidth * 0.75 : -g.offsetWidth / 2, dy = s!.type === 'touch' ? -g.offsetHeight * 1.25 : -g.offsetHeight / 2;
    g.style.transform = `translate(${x + dx}px, ${y + dy}px)`;
  }
  /** the zone under a point: an id, null (on the scene but on no zone) or undefined (not over the scene) */
  function zoneAt(x: number, y: number) {
    return overStage(x, y) ? p.lab.zoneAt(p.id, x, y) : undefined;
  }
  function move(e: PointerEvent) {
    if (!s || e.pointerId !== s.pid) return;
    if (!s.on) {
      const dx = Math.abs(e.clientX - s.x0), dy = Math.abs(e.clientY - s.y0);
      if (Math.hypot(dx, dy) < (THRESHOLD[s.type] ?? 8)) return;
      // a swipe along the tray is the browser's: it scrolls the tray and cancels the pointer (its slop may be wider
      // than ours, 15 px on a touch laptop); only a move across the tray, towards the scene, drags the card
      if ((s.pan.includes('pan-x') && dx > dy) || (s.pan.includes('pan-y') && dy > dx)) return;
      begin();
    }
    e.preventDefault();
    follow(e.clientX, e.clientY);
    p.lab.hover = zoneAt(e.clientX, e.clientY) ?? null;
  }
  function up(e: PointerEvent) {
    if (!s || e.pointerId !== s.pid) return;
    const st = s;
    finish();
    if (!st.on) return;                       // a tap or a click: the card's click handler picks it
    swallowClick();
    const z = zoneAt(e.clientX, e.clientY);
    if (z === undefined) return settle(st.ghost, false);
    const r = p.lab.drop(p.id, z);
    settle(st.ghost, r.ok);
  }
  function cancel() {
    if (!s) return;
    const st = s;
    finish();
    if (st.on) { swallowClick(); settle(st.ghost, false); }
  }
  function key(e: KeyboardEvent) {
    if (e.key !== 'Escape' || !s) return;
    const on = s.on;
    cancel();
    if (on) { e.preventDefault(); e.stopPropagation(); }
  }
  function finish() {
    if (s?.on) {
      p.lab.dragging = null;
      p.lab.hover = null;
      p.lab.host?.hold(false);
      document.body.classList.remove('is-dragging');
    }
    s = null;
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', cancel);
    window.removeEventListener('keydown', key, true);
    window.removeEventListener('blur', cancel);
  }
  /** the copy shrinks into the scene (taken) or glides back to the card (not taken) */
  function settle(g: HTMLElement | null, taken: boolean) {
    if (!g) return;
    if (reducedMotion() || typeof g.animate !== 'function') return g.remove();
    const from = g.style.transform;
    let to: string;
    if (taken || !node.isConnected) to = `${from} scale(0.4)`;
    else {
      const r = node.getBoundingClientRect();
      to = `translate(${r.left + r.width / 2 - g.offsetWidth / 2}px, ${r.top + r.height / 2 - g.offsetHeight / 2}px)`;
    }
    const a = g.animate([{ transform: from, opacity: 1 }, { transform: to, opacity: taken ? 0 : 0.6 }], {
      duration: taken ? IN_MS : BACK_MS, easing: 'cubic-bezier(0.3, 0.7, 0.3, 1)', fill: 'forwards',
    });
    a.onfinish = a.oncancel = () => g.remove();
  }
  // the click that ends a drag is not a pick
  function swallowClick() {
    swallow = true;
    setTimeout(() => (swallow = false), 0);
  }
  function click(e: MouseEvent) {
    if (!swallow) return;
    swallow = false;
    e.preventDefault();
    e.stopImmediatePropagation();
  }
  const menu = (e: Event) => e.preventDefault();

  node.addEventListener('pointerdown', down);
  node.addEventListener('contextmenu', menu);
  window.addEventListener('click', click, true);
  return {
    update(np: DragParams) {
      p = np;
    },
    destroy() {
      const g = s?.ghost;
      finish();
      g?.remove();
      node.removeEventListener('pointerdown', down);
      node.removeEventListener('contextmenu', menu);
      window.removeEventListener('click', click, true);
    },
  };
}
