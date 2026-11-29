import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { HOME_FREE, POSTER, POSTER_WIDTHS, spotRects, type PosterId } from '../../src/lib/world/home-shot';

const file = (id: PosterId, w: number, ext: string) => fileURLToPath(new URL(`../../static/poster/garden-${id}-${w}.${ext}`, import.meta.url));

describe('home page posters', () => {
  for (const id of ['landscape', 'portrait'] as const) {
    // tools/poster.mjs keeps its own list of widths; the page asks for POSTER_WIDTHS
    it(`${id}: every file the page asks for is in static/poster, in the poster's shape`, async () => {
      for (const w of POSTER_WIDTHS[id]) {
        for (const ext of ['avif', 'webp']) {
          expect(existsSync(file(id, w, ext)), `garden-${id}-${w}.${ext}`).toBe(true);
          const m = await sharp(file(id, w, ext)).metadata();
          expect([m.width, m.height]).toEqual([w, Math.round((w * POSTER[id].h) / POSTER[id].w)]);
        }
      }
    });

    it(`${id}: the 8 flag links lie inside the garden's box and do not overlap`, () => {
      const spots = spotRects(id), box = HOME_FREE[id];
      expect(spots.map((s) => s.n).sort()).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
      for (const { n, rect: r } of spots) {
        expect(r.x0, `flag ${n}`).toBeGreaterThanOrEqual(box.x0);
        expect(r.x1, `flag ${n}`).toBeLessThanOrEqual(box.x1);
        expect(r.y0, `flag ${n}`).toBeGreaterThanOrEqual(box.y0);
        expect(r.y1, `flag ${n}`).toBeLessThanOrEqual(box.y1);
        expect(r.x1 - r.x0).toBeGreaterThan(0.02);
      }
      for (const a of spots) for (const b of spots) {
        if (a.n >= b.n) continue;
        const apart = a.rect.x1 <= b.rect.x0 || b.rect.x1 <= a.rect.x0 || a.rect.y1 <= b.rect.y0 || b.rect.y1 <= a.rect.y0;
        expect(apart, `flags ${a.n} and ${b.n}`).toBe(true);
      }
    });
  }
});
