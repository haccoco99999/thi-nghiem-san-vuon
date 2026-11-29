// Layout checks shared by the experiment tests: text spacing as WCAG 1.4.12 asks for it, text cut off by a box too
// small for it, and the things over the 3D view (caption, pause, toasts, the picked card's note, the places' names)
// covering one another or the bars and panels round the view.
import type { Page } from '@playwright/test';

/** WCAG 1.4.12: line height 1.5, paragraph spacing 2 em, letter spacing 0.12 em, word spacing 0.16 em */
export async function textSpacing(page: Page) {
  await page.addStyleTag({
    content: '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }',
  });
}

/** text a box cuts off (overflow hidden or clip; a box that scrolls lets it be reached, a line clamp is meant, and the
 *  closed bottom sheet is a peek that its handle opens) */
export function clipped(page: Page) {
  return page.evaluate(() => {
    const out: string[] = [];
    for (const e of document.querySelectorAll<HTMLElement>('.lab, .lab *')) {
      const cs = getComputedStyle(e);
      if (cs.display === 'none' || cs.visibility === 'hidden' || e.closest('.visually-hidden, canvas, svg, .sheet:not(.open) .body')) continue;
      if ((cs as any).webkitLineClamp && (cs as any).webkitLineClamp !== 'none') continue;
      const cut = (o: string) => o === 'hidden' || o === 'clip';
      if (!e.textContent?.trim()) continue;
      const wide = cut(cs.overflowX) && e.scrollWidth > e.clientWidth + 1;
      const tall = cut(cs.overflowY) && e.scrollHeight > e.clientHeight + 1;
      if (wide || tall) out.push(`${e.tagName.toLowerCase()}.${[...e.classList].join('.')} ${wide ? 'w' : ''}${tall ? 'h' : ''}`);
    }
    return out.slice(0, 8);
  });
}

/** pairs of things over the 3D view, or of bars and panels, that cover one another (by more than a pixel) */
export function overlaps(page: Page) {
  return page.evaluate(() => {
    const sel = ['.lab > .top', '.lab .tray', '.lab .panel', '.mid .caption', '.mid .pause', '.mid .picked', '.toast-cell .toast', '.toast-cell [data-pwa]', '.mid .controls > *', '.overlay .zone .name'];
    const els = sel.flatMap((s) => [...document.querySelectorAll<HTMLElement>(s)]).filter((e) => {
      const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
      return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && +cs.opacity > 0;
    });
    const name = (e: HTMLElement) => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}${e.textContent ? ` "${e.textContent.trim().slice(0, 20)}"` : ''}`;
    const out: string[] = [];
    for (let i = 0; i < els.length; i++) {
      for (let j = i + 1; j < els.length; j++) {
        const [a, b] = [els[i], els[j]];
        if (a.contains(b) || b.contains(a)) continue;
        const p = a.getBoundingClientRect(), q = b.getBoundingClientRect();
        const w = Math.min(p.right, q.right) - Math.max(p.left, q.left), h = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top);
        if (w > 1 && h > 1) out.push(`${name(a)} × ${name(b)}`);
      }
    }
    return out;
  });
}

/** how far the page reaches past the right edge of the window (0 or less: no sideways scrolling) */
export const sideways = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
/** things of the lab screen that stick out of the window sideways (the scrolling strip and the 3D view may) */
export const outside = (page: Page) => page.evaluate(() => [...document.querySelectorAll('.lab *')]
  .filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > innerWidth + 0.5 || r.left < -0.5) && !e.closest('.wrap, .strip, canvas, .visually-hidden'); })
  .map((e) => e.className || e.tagName).slice(0, 5));
