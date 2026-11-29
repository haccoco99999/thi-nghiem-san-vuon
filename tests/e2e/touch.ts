// A finger on the page, as a phone sends it: CDP touch events go through the browser's own gesture handling, so a
// move along a scrolling strip pans it (touch-action) and the page's pointer events see a cancel, as on a phone.
import type { Page } from '@playwright/test';

type Point = { x: number; y: number };

export async function finger(page: Page, at: Point) {
  const cdp = await page.context().newCDPSession(page);
  let p = at;
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', q?: Point) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: q ? [{ x: q.x, y: q.y }] : [] });
  await send('touchStart', p);
  return {
    /** to a point in small steps, about a frame apart */
    async move(to: Point, steps = 12) {
      const from = p;
      for (let k = 1; k <= steps; k++) {
        p = { x: from.x + ((to.x - from.x) * k) / steps, y: from.y + ((to.y - from.y) * k) / steps };
        await send('touchMove', p);
        await page.waitForTimeout(16);
      }
    },
    async up() {
      await send('touchEnd');
      await cdp.detach();
    },
  };
}

export const centre = (b: { x: number; y: number; width: number; height: number }): Point => ({ x: b.x + b.width / 2, y: b.y + b.height / 2 });
