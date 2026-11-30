import { describe, expect, it } from 'vitest';
import { Rig, blend, fit, gardenFraming, spotFraming } from '../../src/lib/world/rig';
import { projectBounds, shotDistance, type Rect } from '../../src/lib/world/camera';
import type { Shot } from '../../src/lib/world/garden';
import { shadowReach } from '../../src/lib/world/garden-light';

const close = (a: Shot, b: Shot) => {
  for (let i = 0; i < 3; i++) {
    expect(a.pos[i]).toBeCloseTo(b.pos[i], 6);
    expect(a.target[i]).toBeCloseTo(b.target[i], 6);
  }
  expect(a.fov).toBeCloseTo(b.fov, 6);
};
const azimuth = (s: Shot) => Math.atan2(s.pos[0] - s.target[0], s.pos[2] - s.target[2]);
const BAR: Rect = { x0: 0, x1: 1, y0: 0.09, y1: 1 };          // a top bar over the stage

describe('spotFraming', () => {
  for (const n of [1, 2, 3, 4, 5, 6, 7, 8]) {
    it(`fits table ${n}, the room above it and its plaque into the free area`, () => {
      for (const aspect of [16 / 9, 390 / 844]) {
        const f = spotFraming(n), s = fit(f, aspect, BAR);
        const b = projectBounds(s.pos, s.target, s.fov, aspect, f.area);
        const [sx, sy] = s.shift ?? [0, 0];
        expect((b.x0 + 1) / 2 + sx).toBeGreaterThanOrEqual(BAR.x0 - 1e-6);
        expect((b.x1 + 1) / 2 + sx).toBeLessThanOrEqual(BAR.x1 + 1e-6);
        expect((1 - b.y1) / 2 + sy).toBeGreaterThanOrEqual(BAR.y0 - 1e-6);
        expect((1 - b.y0) / 2 + sy).toBeLessThanOrEqual(BAR.y1 + 1e-6);
      }
    });
  }
});

describe('shadowReach', () => {
  const dist = (s: Shot) => Math.hypot(s.pos[0] - s.target[0], s.pos[1] - s.target[1], s.pos[2] - s.target[2]);
  it('keeps the one wide map for the whole garden, so the home page still matches its poster', () => {
    for (const aspect of [16 / 9, 390 / 844]) expect(shadowReach(dist(fit(gardenFraming, aspect)), 0)).toBeNull();
    expect(shadowReach(2, 3.5)).toBeNull();                     // looking at the ground between two tables
  });
  it("fits cascades to every experiment's opening shot, reaching past the table into the garden behind it", () => {
    for (const n of [1, 2, 3, 4, 5, 6, 7, 8]) for (const aspect of [16 / 9, 390 / 844]) {
      const d = dist(fit(spotFraming(n), aspect, BAR)), r = shadowReach(d, 0);
      expect(r).not.toBeNull();
      expect(r!).toBeGreaterThan(d + 10);
      // three's split (the mean of the uniform and the logarithmic one, from the near plane 0.1) lies past the table
      const split = (0.1 + (r! - 0.1) / 2 + 0.1 * Math.sqrt(r! / 0.1)) / 2;
      expect(split).toBeGreaterThan(d + 1.2);
    }
  });
  it('reaches less far in a close-up (a finer near cascade)', () => {
    expect(shadowReach(0.5, 0)!).toBeLessThan(shadowReach(4.4, 0)!);
    expect(shadowReach(4.4, 0)!).toBeLessThan(shadowReach(14.4, 0)!);
  });
});

describe('blend', () => {
  const a = fit(gardenFraming, 16 / 9), b = fit(spotFraming(3), 16 / 9);
  it('starts and ends on the two shots', () => {
    close(blend(a, b, 0), a);
    close(blend(a, b, 1), b);
  });
  it('closes the distance steadily (no overshoot) and turns the short way round', () => {
    let prev = Infinity;
    for (let k = 0; k <= 1.0001; k += 0.05) {
      const d = shotDistance(blend(a, b, k));
      expect(d).toBeLessThanOrEqual(prev + 1e-9);
      prev = d;
    }
    const spin = (Math.PI * 340) / 180;                         // b seen from 340° further round = 20° the other way
    const c = s2(b, spin), mid = blend(b, c, 0.5);
    let turn = azimuth(mid) - azimuth(b);
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    expect(Math.abs(turn)).toBeLessThan((Math.PI * 11) / 180);
  });
});
/** shot s turned by angle a around its target */
function s2(s: Shot, a: number): Shot {
  const dx = s.pos[0] - s.target[0], dz = s.pos[2] - s.target[2];
  return { ...s, pos: [s.target[0] + dx * Math.cos(a) + dz * Math.sin(a), s.pos[1], s.target[2] - dx * Math.sin(a) + dz * Math.cos(a)] };
}

describe('Rig', () => {
  it('rests on its framing, moves between framings over the given time, and cuts with no time', () => {
    const rig = new Rig(gardenFraming), A = 16 / 9;
    close(rig.at(0, A), fit(gardenFraming, A));
    rig.go(spotFraming(1), 10, 2, A);
    expect(rig.moving(10.5)).toBe(true);
    close(rig.at(10, A), fit(gardenFraming, A));
    close(rig.at(12, A), fit(spotFraming(1), A));
    expect(rig.moving(12)).toBe(false);
    rig.go(gardenFraming, 20, 0, A);
    expect(rig.moving(20)).toBe(false);
    close(rig.at(20, A), fit(gardenFraming, A));
  });
  it('starts a new move from wherever the camera is, so a move changed half-way has no jump', () => {
    const rig = new Rig(gardenFraming), A = 16 / 9;
    rig.go(spotFraming(2), 0, 2, A);
    const mid = rig.at(0.8, A);
    rig.go(gardenFraming, 0.8, 1.1, A);
    close(rig.at(0.8, A), mid);
  });
  it('refits to a new aspect ratio and free area', () => {
    const rig = new Rig(spotFraming(4));
    close(rig.at(0, 390 / 844, BAR), fit(spotFraming(4), 390 / 844, BAR));
    close(rig.at(0, 16 / 9), fit(spotFraming(4), 16 / 9));
  });
});
