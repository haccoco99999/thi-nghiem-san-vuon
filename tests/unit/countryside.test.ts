import { beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createLowPoly } from '../../src/lib/lowpoly';
import { SPOTS } from '../../src/lib/world/garden';
import { AQUATIC, BUILDINGS, PROP_SIZE, blocked, countryside, polePos, riverCut, yardDist, type Building, type PropKind } from '../../src/lib/world/countryside-layout';
import { createCountryside, type Countryside } from '../../src/lib/world/countryside';

const L = countryside(SPOTS);
const isBuilding = (kind: PropKind) => BUILDINGS.some((b) => b.kind === kind);
/** points over a building's yard, in world space (corners, edges and inside) */
const yardPoints = (b: Building, inset = 0.01) => {
  const out: [number, number][] = [], c = Math.cos(b.rot), s = Math.sin(b.rot), y = b.yard;
  for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) {
    const lx = (-y.x + inset) + ((2 * y.x - 2 * inset) * i) / 6, lz = (y.back + inset) + ((y.front - y.back - 2 * inset) * j) / 6;
    out.push([b.x + lx * c + lz * s, b.z - lx * s + lz * c]);
  }
  return out;
};

describe('countryside layout', () => {
  it('keeps every experiment clear: nothing on a spot or a flag, in front of a table or shading it', () => {
    for (const p of L.props) expect(blocked(SPOTS, p.x, p.z, p.reach, p.h), `${p.kind} at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`).toBeNull();
  });

  it('builds each house, the đình and the pagoda once, each on its own flat yard that nothing else stands in', () => {
    for (const b of BUILDINGS) {
      expect(L.props.filter((p) => p.kind === b.kind), b.kind).toHaveLength(1);
      for (const [x, z] of yardPoints(b)) expect(L.height(x, z), `${b.kind} yard at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeCloseTo(0, 6);
      for (const o of BUILDINGS) if (o !== b) for (const [x, z] of yardPoints(b)) expect(yardDist(o, x, z), `${b.kind} / ${o.kind}`).toBeGreaterThan(0);
    }
    for (const p of L.props) if (!isBuilding(p.kind)) for (const b of BUILDINGS) expect(yardDist(b, p.x, p.z), `${p.kind} in the yard of ${b.kind}`).toBeGreaterThanOrEqual(p.r * 0.4);
  });

  it('stands every table and flag on flat ground at height 0', () => {
    for (const s of SPOTS) {
      expect(L.height(s.x, s.z)).toBeCloseTo(0, 6);
      expect(L.height(...polePos(s))).toBeCloseTo(0, 6);
    }
  });

  it('lets only things of the water stand in the river', () => {
    for (const p of L.props) if (riverCut(p.x, p.z) > 0.02) expect(AQUATIC.has(p.kind), `${p.kind} at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`).toBe(true);
  });
});

describe('countryside meshes', () => {
  let C: Countryside;
  beforeAll(async () => {
    (globalThis as any).THREE = THREE;
    await import('../../src/lib/kit/stage.js');
    const K = (globalThis as any).K;
    C = createCountryside({ THREE, K, lp: createLowPoly(THREE, K) }, L);
  });

  it('builds every kind of prop within the size the layout keeps clear for it, and buildings within their yards', () => {
    for (const kind of Object.keys(PROP_SIZE) as PropKind[]) {
      const size = PROP_SIZE[kind], reach = size.reach ?? size.r, b = BUILDINGS.find((q) => q.kind === kind);
      for (const v of [0, 1, 2]) {
        const g = C.prop({ kind, x: 0, z: 0, y: 0, rot: 0, s: 1, h: size.h, r: size.r, reach, v });
        // the props are baked into one buffer per cluster, so every prototype has the same attributes
        expect(Object.keys(g.attributes).sort(), kind).toEqual(['color', 'normal', 'position']);
        const P = g.attributes.position.array as Float32Array;
        expect(P.length, kind).toBeGreaterThan(0);
        let top = -Infinity, out = 0;
        for (let i = 0; i < P.length; i += 3) {
          expect(Number.isFinite(P[i] + P[i + 1] + P[i + 2]), kind).toBe(true);
          top = Math.max(top, P[i + 1]); out = Math.max(out, Math.hypot(P[i], P[i + 2]));
          if (b) {
            expect(Math.abs(P[i]), `${kind} across its yard`).toBeLessThanOrEqual(b.yard.x);
            expect(P[i + 2], `${kind} behind its yard`).toBeGreaterThanOrEqual(b.yard.back);
            expect(P[i + 2], `${kind} before its yard`).toBeLessThanOrEqual(b.yard.front);
          }
        }
        expect(top, `${kind} height`).toBeLessThanOrEqual(size.h + 0.02);
        expect(out, `${kind} reach`).toBeLessThanOrEqual(reach + 0.02);
      }
    }
  });

  it('stays within its draw budget, and only the props cast shadows', () => {
    const meshes: any[] = [];
    for (const step of C.steps()) meshes.push(...step());
    const tris = meshes.reduce((t, m) => t + m.geometry.attributes.position.count / 3, 0);
    expect(tris).toBeLessThan(46000);
    expect(meshes.length).toBeLessThan(40);
    for (const m of meshes) if (m.castShadow) expect(m.name).toBe('cq-props');
  });
});
