import { beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createLowPoly } from '../../src/lib/lowpoly';

// The low-poly tools run without a canvas (only flag() needs one), so they are tested in node with the real kit.
let lp: ReturnType<typeof createLowPoly>;
beforeAll(async () => {
  (globalThis as any).THREE = THREE;
  await import('../../src/lib/kit/stage.js');
  lp = createLowPoly(THREE, (globalThis as any).K);
});

const tri = (g: any, i: number, name = 'position') => {
  const a = g.attributes[name];
  return [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(a, i * 3 + k));
};

describe('low-poly tools', () => {
  it('facet() gives every triangle one colour and one flat normal, and drops collapsed triangles', () => {
    const src = new THREE.IcosahedronGeometry(1, 1);
    const p = src.attributes.position;
    const before = src.index ? src.index.count / 3 : p.count / 3;
    const out = lp.facet(src, (c: any, n: any, i: number) => new THREE.Color(i % 2 ? '#ff0000' : '#00ff00'));
    const n = out.attributes.position.count / 3;
    expect(n).toBe(before);
    for (let i = 0; i < n; i++) {
      const [c0, c1, c2] = tri(out, i, 'color'), [n0, n1, n2] = tri(out, i, 'normal'), [a, b, c] = tri(out, i), [m] = tri(out, i, 'aCen');
      expect(c0.equals(c1) && c1.equals(c2)).toBe(true);
      expect(n0.equals(n1) && n1.equals(n2)).toBe(true);
      expect(m.distanceTo(a.clone().add(b).add(c).divideScalar(3))).toBeLessThan(1e-6);
    }
    const flat = new THREE.BufferGeometry();
    flat.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 2, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0], 3));
    expect(lp.facet(flat, () => new THREE.Color()).attributes.position.count).toBe(3);
  });

  it('smooth() rounds a curved surface, keeps sharp edges, and drops collapsed triangles', () => {
    const ball = lp.smooth(new THREE.IcosahedronGeometry(1, 3), () => new THREE.Color('#ffffff'));
    expect(Object.keys(ball.attributes).sort()).toEqual(['aCen', 'color', 'normal', 'position']);
    const P = ball.attributes.position, N = ball.attributes.normal;
    for (let i = 0; i < P.count; i++) {
      const p = new THREE.Vector3().fromBufferAttribute(P, i).normalize(), n = new THREE.Vector3().fromBufferAttribute(N, i);
      expect(n.length()).toBeCloseTo(1, 5);
      expect(n.dot(p)).toBeGreaterThan(0.999);                  // the normal of the sphere itself, not of the triangle
    }
    const box = lp.smooth(new THREE.BoxGeometry(1, 1, 1), () => new THREE.Color('#ffffff'));
    const B = box.attributes.normal;
    for (let i = 0; i < B.count; i++) {
      const n = new THREE.Vector3().fromBufferAttribute(B, i);
      expect(Math.max(Math.abs(n.x), Math.abs(n.y), Math.abs(n.z))).toBeCloseTo(1, 5);   // each side stays flat
    }
    const flat = new THREE.BufferGeometry();
    flat.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 2, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0], 3));
    expect(lp.smooth(flat, () => new THREE.Color()).attributes.position.count).toBe(3);
  });

  it('lump() is seeded, bounded by its amount, and moves corners that share a place together', () => {
    const make = (seed: number) => lp.lump(new THREE.IcosahedronGeometry(1, 2), 0.05, seed).attributes.position;
    const a = make(3), b = make(3), c = make(4), src = new THREE.IcosahedronGeometry(1, 2).attributes.position;
    expect(Array.from(a.array)).toEqual(Array.from(b.array));
    expect(Array.from(a.array)).not.toEqual(Array.from(c.array));
    const moved = new Map<string, string>();
    for (let i = 0; i < a.count; i++) {
      const from = new THREE.Vector3().fromBufferAttribute(src, i), to = new THREE.Vector3().fromBufferAttribute(a, i);
      expect(from.distanceTo(to)).toBeLessThan(0.05 * 1.6 * 1.7 * Math.sqrt(3));
      const k = from.toArray().map((v) => v.toFixed(5)).join(), v = to.toArray().map((x) => x.toFixed(6)).join();
      if (moved.has(k)) expect(moved.get(k)).toBe(v); else moved.set(k, v);
    }
  });

  it('scatter() + triangulate() cover every point with a Delaunay triangulation', () => {
    const pts = lp.scatter([-6, -6, 6, 6], (x: number, z: number) => 1 + Math.hypot(x, z) * 0.3, 7, 4);
    expect(pts.length).toBeGreaterThan(20);
    const tris = lp.triangulate(pts);
    const used = new Set(tris.flat());
    expect(used.size).toBe(pts.length);
    for (const [a, b, c] of tris) {
      const [ax, ay] = pts[a], [bx, by] = pts[b], [cx, cy] = pts[c];
      const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
      expect(Math.abs(d)).toBeGreaterThan(1e-9);
      const ux = ((ax * ax + ay * ay) * (by - cy) + (bx * bx + by * by) * (cy - ay) + (cx * cx + cy * cy) * (ay - by)) / d;
      const uy = ((ax * ax + ay * ay) * (cx - bx) + (bx * bx + by * by) * (ax - cx) + (cx * cx + cy * cy) * (bx - ax)) / d;
      const r2 = (ax - ux) ** 2 + (ay - uy) ** 2;
      for (let k = 0; k < pts.length; k++) if (k !== a && k !== b && k !== c) expect((pts[k][0] - ux) ** 2 + (pts[k][1] - uy) ** 2).toBeGreaterThan(r2 * (1 - 1e-9));
    }
  });

  it('surface() builds ground whose triangles all face up and follow the height function', () => {
    const pts = lp.scatter([-3, -3, 3, 3], () => 0.8, 3, 3);
    const g = lp.surface(pts, (x: number, z: number) => 0.1 * x + 0.05 * z);
    const n = g.attributes.position.count / 3;
    expect(n).toBeGreaterThan(10);
    for (let i = 0; i < n; i++) {
      const [a, b, c] = tri(g, i);
      expect(new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).y).toBeGreaterThan(0);
      expect(a.y).toBeCloseTo(0.1 * a.x + 0.05 * a.z, 6);
    }
  });

  it('the prop builders are seeded: the same seed gives the same shape, another seed a different one', () => {
    for (const make of [(s: number) => lp.rockGeo(s), (s: number) => lp.pineGeo(s), (s: number) => lp.treeGeo(s, lp.PAL.leaf)]) {
      const a = make(5), b = make(5), c = make(6);
      expect(a.attributes.position.count).toBeGreaterThan(0);
      expect(Array.from(a.attributes.position.array)).toEqual(Array.from(b.attributes.position.array));
      expect(Array.from(a.attributes.position.array)).not.toEqual(Array.from(c.attributes.position.array));
    }
  });
});
