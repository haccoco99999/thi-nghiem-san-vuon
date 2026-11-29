import { describe, expect, it } from 'vitest';
import { fitShot, projectBounds, shotDistance } from '../../src/lib/world/camera';
import { GARDEN_AREA, GARDEN_SHOT } from '../../src/lib/world/garden';
import { HOME_FREE } from '../../src/lib/world/home-shot';

/** where the area lands on screen once the shot's shift is applied, as frame fractions (x from left, y from top) */
function landed(shot: ReturnType<typeof fitShot>, aspect: number) {
  const b = projectBounds(shot.pos, shot.target, shot.fov, aspect, GARDEN_AREA);
  const [sx, sy] = shot.shift ?? [0, 0];
  return { x0: (b.x0 + 1) / 2 + sx, x1: (b.x1 + 1) / 2 + sx, y0: (1 - b.y1) / 2 + sy, y1: (1 - b.y0) / 2 + sy };
}

describe('fitShot', () => {
  for (const [name, aspect, rect] of [
    ['laptop, cards left and right', 16 / 9, HOME_FREE.landscape],
    ['phone upright, band at the top', 390 / 844, HOME_FREE.portrait],
    ['whole frame, square', 1, { x0: 0, x1: 1, y0: 0, y1: 1 }],
  ] as const) {
    it(`keeps the whole garden inside the free area (${name})`, () => {
      const s = fitShot(GARDEN_SHOT, GARDEN_AREA, aspect, rect, 0.04);
      const l = landed(s, aspect);
      expect(l.x0).toBeGreaterThanOrEqual(rect.x0 - 1e-6);
      expect(l.x1).toBeLessThanOrEqual(rect.x1 + 1e-6);
      expect(l.y0).toBeGreaterThanOrEqual(rect.y0 - 1e-6);
      expect(l.y1).toBeLessThanOrEqual(rect.y1 + 1e-6);
      // and fills it: the tighter side touches its margins
      const fill = Math.max((l.x1 - l.x0) / (rect.x1 - rect.x0), (l.y1 - l.y0) / (rect.y1 - rect.y0));
      expect(fill).toBeGreaterThan(0.9);
      // same lens and viewing direction as the base shot
      expect(s.fov).toBe(GARDEN_SHOT.fov);
      const d0 = shotDistance(GARDEN_SHOT), d1 = shotDistance(s);
      for (let k = 0; k < 3; k++) expect((s.pos[k] - s.target[k]) / d1).toBeCloseTo((GARDEN_SHOT.pos[k] - GARDEN_SHOT.target[k]) / d0, 6);
    });
  }
});
