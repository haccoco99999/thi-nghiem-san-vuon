import { beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { SPOTS } from '../../src/lib/world/garden';
import { spotFraming } from '../../src/lib/world/rig';
import { boxOnScreen, hitBox, localRay, projectLocal, shotCamera, toLocal, toWorld, type Box, type V3 } from '../../src/lib/world/pick';

let K: any;
beforeAll(async () => {
  (globalThis as any).THREE = THREE;
  await import('../../src/lib/kit/stage.js');
  K = (globalThis as any).K;
});

describe('hitBox (slab method)', () => {
  const box: Box = [[-1, 0, -1], [1, 2, 1]];
  it('returns the distance to the entry face', () => {
    expect(hitBox({ o: [0, 1, 5], d: [0, 0, -1] }, box)).toBeCloseTo(4);
    expect(hitBox({ o: [-3, 1, 0], d: [1, 0, 0] }, box)).toBeCloseTo(2);
  });
  it('is 0 from inside and Infinity on a miss, behind the ray or parallel outside a slab', () => {
    expect(hitBox({ o: [0, 1, 0], d: [0, 0, 1] }, box)).toBe(0);
    expect(hitBox({ o: [0, 3, 5], d: [0, 0, -1] }, box)).toBe(Infinity);
    expect(hitBox({ o: [0, 1, 5], d: [0, 0, 1] }, box)).toBe(Infinity);
    expect(hitBox({ o: [2, 1, 5], d: [0, 0, -1] }, box)).toBe(Infinity);
  });
});

describe('a spot frame', () => {
  it('toLocal and toWorld undo each other on every spot', () => {
    const p: V3 = [0.3, 1.1, -0.4];
    for (const s of SPOTS) {
      const w = toWorld(s.n, p), back = toLocal(s.n, w);
      back.forEach((x, i) => expect(x).toBeCloseTo(p[i], 9));
      expect(Math.hypot(w[0] - s.x, w[2] - s.z)).toBeCloseTo(Math.hypot(p[0], p[2]), 9);
    }
  });
});

describe('the ray under a pointer', () => {
  it('passes through the point it was cast at, for a shot with a framing shift', () => {
    const n = 3, aspect = 390 / 844;
    const shot = { ...spotFraming(n).shot, shift: [0.04, -0.12] as [number, number] };
    const cam = shotCamera(K, new THREE.PerspectiveCamera(), shot, aspect);
    const target: V3 = [0.2, 0.9, 0.1];
    const [{ u, v, front }] = projectLocal(THREE, cam, n, [target]);
    expect(front).toBe(true);
    const r = localRay(THREE, cam, n, u, v);
    // the closest point on the ray to the target is (almost) the target
    const w = [target[0] - r.o[0], target[1] - r.o[1], target[2] - r.o[2]];
    const t = w[0] * r.d[0] + w[1] * r.d[1] + w[2] * r.d[2];
    const miss = Math.hypot(w[0] - t * r.d[0], w[1] - t * r.d[1], w[2] - t * r.d[2]);
    expect(t).toBeGreaterThan(0);
    expect(miss).toBeLessThan(1e-4);
    // and it hits a small box around it, which the screen rectangle covers
    const box: Box = [[0.15, 0.85, 0.05], [0.25, 0.95, 0.15]];
    expect(hitBox(r, box)).toBeLessThan(Infinity);
    const rect = boxOnScreen(THREE, cam, n, box)!;
    expect(u).toBeGreaterThan(rect.u0);
    expect(u).toBeLessThan(rect.u1);
    expect(v).toBeGreaterThan(rect.v0);
    expect(v).toBeLessThan(rect.v1);
  });
});
