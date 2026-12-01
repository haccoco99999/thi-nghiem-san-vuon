// The meshes of the Vietnamese countryside (countryside-layout.ts says where everything stands): the ground, the rice
// paddies with their dikes, the raised road, the water of the pond, the river and the flooded plots, and the props:
// three houses, one of each region (a northern nhà ba gian hai chái, a central nhà rường, a southern nhà lá on posts),
// the village's communal house (đình) with its gate and the pagoda (chùa) with its gate, bell and stupa, bamboo, banana, areca and coconut palms, a banyan, a kapok tree in flower, water coconut, haystacks, vegetable beds,
// a well, landings, a boat, lotus, a buffalo, egrets, a scarecrow. Built in the reference's way: primitives jittered a
// little, cut into flat triangles with one tone each, merged. Geometry is the same on every stage, so it is built
// once per visit.
// Kept cheap to draw (measured with renderer.info, see HANDOFF.md):
// - the props and the paddies are merged per cluster (clusterOf: a ring and a sector), so a close shot of one table
//   culls most of them and a shadow map draws only the casters in its reach; the ground (few triangles, drawn last) is
//   one mesh, and so is all the water;
// - only props cast shadows; the ground, the paddies, the road and the water only receive them;
// - two material instances (solid, water) shared by every mesh: three sorts opaque draws by material before depth, so
//   shared instances let the near things draw first; renderOrder then draws the props first, the paddies, road and
//   water next and the ground last, and the depth test throws away whatever they hide before it is shaded. Open
//   leaves carry a back copy of their triangles, so they need no two-sided material (and no draw of their own);
// - the ground under the paddies (all hidden) is left out;
// - static: no per-frame matrix work, and no facet centres (only unfolding uses them).
import { createModelKit } from '../models/kit';
import { COARSE_SECTORS, LEVEL, RICE, POND, ROAD, ROAD_W, clusterOf, plotPoint, ringOf, type Layout, type Plot, type Prop, type V2 } from './countryside-layout';

type V3 = [number, number, number];
/** the colours of the countryside, soft ones in the palette's family */
export const CQ = {
  riceRipe: ['#e2b04a', '#dba63f', '#e8bf5c', '#d59e3a'], riceGreen: ['#a7c05a', '#98b650'], stubble: '#d8c088',
  dike: '#8fae58', road: '#d4b383', roadSide: '#b99b6d', water: ['#9fd6d0', '#7cc4d2', '#5cafc9'],
  tile: '#b9593c', tileDark: '#9c4630', wood: '#8a6a50', door: '#6b4f3e', brick: '#c47e60', brickDark: '#ad6a4f',
  limeYellow: '#e6cc8f', limeWhite: '#ece3cf', mortar: '#ddd5c4', doorLight: '#8a6a50', woodRed: '#8e5b3e', woodPanel: '#a8744e',
  tileOld: '#8f5f4c', tileMoss: '#7f7457', stoneGrey: '#b7ad9c', mosaic: '#7fa9a0', teaHedge: '#4f7f45', hibiscus: '#5f9e4a',
  flowerRed: '#d9483b', nipaRoof: ['#b7a37c', '#a8916a'], nipaDark: '#8f7a55', plank: '#9b7a5a', deck: '#a98663', hammock: '#c9573f',
  jar: '#6d4a35', coconutTrunk: ['#a39582', '#8e816f'], coconutFrond: '#93b44c', coconut: ['#8fae4a', '#9a6b3d'],
  kapokTrunk: '#a2917c', kapokFlower: ['#d8473a', '#e8663f'], nipa: '#7fa64a',
  dinhTile: ['#8a4c38', '#7b4331'], dinhMoss: '#6c6a4b', ironwood: '#5f3e2c', ironwoodLight: '#7a5139', gold: '#e2b24a',
  couplet: '#5d544b', pagodaWall: '#dcb262', pagodaTile: ['#b65b3d', '#a65136'], pagodaDoor: '#9a3f2c', pagodaDark: '#4f3428',
  bronze: '#5e5843', stupa: ['#ab9d8b', '#9d8f7d'], stupaEave: '#7d6f60', frangiBark: '#a39886', frangiLeaf: '#5f9a48', frangiFlower: '#f7f1dd',
  culm: '#aab95c', bambooLeaf: ['#8fbc52', '#7eae49', '#a2c560'], banana: '#8cc45a', bananaOld: '#c3b45c', stem: '#a3b86a',
  areca: '#bdb7a2', crown: '#8fb35a', frond: '#6f9f4a', nut: '#d99a3a', banyan: ['#4f8a56', '#5d9160', '#5f9a5a'],
  straw: '#e0be69', strawDark: '#cfa652', soil: '#a07a58', veg: ['#7fbf4f', '#5f9e4a', '#a5cf63'],
  buffalo: '#5c5e66', buffaloDark: '#4a4b52', horn: '#dcd2bd', egret: '#fbf8f0', beak: '#e8b13a', leg: '#4a4b52',
  shirt: '#86a9c9', hat: '#ecdcaa', lotusPad: '#5d9a5a', lotus: '#f2a2b8', lotusHeart: '#f2c84b', stone: '#b8735a', wellWater: '#3c5a63',
} as const;
/** the order the world's opaque meshes are drawn in (lower first): what stands on the land, then the low wide
 *  surfaces, then the ground under everything */
export const DRAW = { props: 0, surface: 1, ground: 2 } as const;

// built once per visit (a re-created stage reuses it)
const cache = new Map<string, any>();
const once = <T>(key: string, make: () => T): T => {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key);
};
/** group items by a key, in the order the keys first appear */
function groupBy<T>(list: T[], key: (t: T) => number) {
  const out = new Map<number, T[]>();
  for (const t of list) { const k = key(t); (out.get(k) ?? out.set(k, []).get(k)!).push(t); }
  return out;
}

export function createCountryside(kits: any, L: Layout) {
  const { THREE, K, lp } = kits;
  const { PAL, tone, facet, merge, faceted, mesh, scatter, triangulate } = lp;
  const M = createModelKit(kits, { distant: true });
  const { part, box, ball, cyl, cone, tube, lathe, leafGeo, tris } = M;

  /** a geometry rotated (droop about z, then turn about y) and moved: for leaves and tufts that point along +x */
  const aim = (g: any, droop: number, yaw: number, p: V3) => { g.rotateZ(droop); g.rotateY(yaw); g.translate(p[0], p[1], p[2]); return g; };
  const pick = <T>(list: readonly T[], k: number) => list[Math.abs(Math.floor(k)) % list.length];
  /** a static geometry from its arrays (position, normal, color), with a tight bounding sphere */
  const built = (pos: Float32Array, nor: Float32Array, col: Float32Array) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.computeBoundingSphere();
    return g;
  };
  /** lowpoly.facet() for the static world: the same flat triangles with one tone each, written straight into typed
   *  arrays, without the facet centres (only unfolding reads them). pos: triangles as flat x, y, z */
  const facetLean = (pos: ArrayLike<number>, paint: (c: any, n: any, i: number) => any, soft = false) => {
    const n = pos.length / 9, P = new Float32Array(n * 9), N = new Float32Array(n * 9), C = new Float32Array(n * 9);
    const c = new THREE.Vector3(), nn = new THREE.Vector3();
    let o = 0;
    for (let t = 0; t < n; t++) {
      const i = t * 9;
      const ux = pos[i + 3] - pos[i], uy = pos[i + 4] - pos[i + 1], uz = pos[i + 5] - pos[i + 2];
      const vx = pos[i + 6] - pos[i], vy = pos[i + 7] - pos[i + 1], vz = pos[i + 8] - pos[i + 2];
      nn.set(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx);
      const len = nn.length();
      if (len < 1e-6) continue;                                  // a triangle that collapsed to a line
      nn.divideScalar(len);
      c.set((pos[i] + pos[i + 3] + pos[i + 6]) / 3, (pos[i + 1] + pos[i + 4] + pos[i + 7]) / 3, (pos[i + 2] + pos[i + 5] + pos[i + 8]) / 3);
      const k = paint(c, nn, t);
      for (let v = 0; v < 9; v += 3) {
        P[o + v] = pos[i + v]; P[o + v + 1] = pos[i + v + 1]; P[o + v + 2] = pos[i + v + 2];
        N[o + v] = nn.x; N[o + v + 1] = nn.y; N[o + v + 2] = nn.z;
        C[o + v] = k.r; C[o + v + 1] = k.g; C[o + v + 2] = k.b;
      }
      o += 9;
    }
    if (soft) soften(P, N, C, o);
    return built(P.slice(0, o), N.slice(0, o), C.slice(0, o));
  };
  /** rolling ground and water instead of cut paper: corners that share a place take the mean normal and the mean
   *  colour of the triangles that meet there, so slopes and tones run into each other */
  const soften = (P: Float32Array, N: Float32Array, C: Float32Array, n: number) => {
    const sums = new Map<string, number[]>(), keys: string[] = [];
    for (let i = 0; i < n; i += 3) {
      const k = Math.round(P[i] * 200) + ',' + Math.round(P[i + 1] * 200) + ',' + Math.round(P[i + 2] * 200);
      keys.push(k);
      let a = sums.get(k);
      if (!a) sums.set(k, (a = [0, 0, 0, 0, 0, 0, 0]));
      a[0] += N[i]; a[1] += N[i + 1]; a[2] += N[i + 2]; a[3] += C[i]; a[4] += C[i + 1]; a[5] += C[i + 2]; a[6]++;
    }
    for (let i = 0, j = 0; i < n; i += 3, j++) {
      const a = sums.get(keys[j])!, l = Math.hypot(a[0], a[1], a[2]) || 1;
      N[i] = a[0] / l; N[i + 1] = a[1] / l; N[i + 2] = a[2] / l;
      C[i] = a[3] / a[6]; C[i + 1] = a[4] / a[6]; C[i + 2] = a[5] / a[6];
    }
  };
  /** props baked into one geometry: each one's prototype turned, scaled and moved into place, written straight into
   *  the result (no copy per prop) */
  const bake = (list: Prop[]) => {
    const protos = list.map(protoOf);
    let n = 0;
    for (const g of protos) n += g.attributes.position.array.length;
    const pos = new Float32Array(n), nor = new Float32Array(n), col = new Float32Array(n);
    let o = 0;
    list.forEach((p, j) => {
      const g = protos[j], P = g.attributes.position.array, N = g.attributes.normal.array, c = Math.cos(p.rot), s = Math.sin(p.rot);
      // a turn about y by rot (as Matrix4.makeRotationY), then the move
      for (let k = 0; k < P.length; k += 3) {
        const x = P[k] * p.s, z = P[k + 2] * p.s;
        pos[o + k] = x * c + z * s + p.x; pos[o + k + 1] = P[k + 1] * p.s + p.y; pos[o + k + 2] = -x * s + z * c + p.z;
        nor[o + k] = N[k] * c + N[k + 2] * s; nor[o + k + 1] = N[k + 1]; nor[o + k + 2] = -N[k] * s + N[k + 2] * c;
      }
      col.set(g.attributes.color.array, o);
      o += P.length;
    });
    return built(pos, nor, col);
  };
  /** a finished world geometry: without facet centres (only unfolding reads them), with a tight bounding sphere */
  const lean = (g: any) => { g.deleteAttribute('aCen'); g.computeBoundingSphere(); return g; };
  /** an open surface seen from both sides with the one-sided material: its triangles again, turned the other way */
  const twoSided = (g: any) => {
    const out = new THREE.BufferGeometry();
    for (const name of Object.keys(g.attributes)) {
      const a = g.attributes[name].array, n = a.length, arr = new Float32Array(n * 2);
      arr.set(a);
      for (let t = 0; t < n; t += 9) for (let v = 0; v < 3; v++) {
        // corners a, c, b; the normal of the back face points the other way
        const src = t + [0, 2, 1][v] * 3, k = name === 'normal' ? -1 : 1;
        for (let c = 0; c < 3; c++) arr[n + t + v * 3 + c] = a[src + c] * k;
      }
      out.setAttribute(name, new THREE.BufferAttribute(arr, 3));
    }
    return out;
  };
  /** a triangle list (flat x, y, z) as a geometry */
  const geoOf = (pos: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); return g; };

  // ------------------------------------------------------------------------------------------ the ground
  /** the ground's triangles (flat x, y, z), without those the paddies hide */
  const groundTris = () => once('cq-ground-tris', () => {
    // points on a numeric grid of 0.5 cells, so the lookups below allocate nothing
    const key = (x: number, z: number) => (Math.round(x / 0.5) + 512) * 1024 + Math.round(z / 0.5) + 512;
    const extra = L.extraPoints, grid = new Map<number, V2[]>();
    for (const p of extra) { const k = key(p[0], p[1]); (grid.get(k) ?? grid.set(k, []).get(k)!).push(p); }
    const near = (x: number, z: number, d: number) => {
      const k = key(x, z);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of grid.get(k + i * 1024 + j) ?? []) if (Math.hypot(q[0] - x, q[1] - z) < d) return true;
      return false;
    };
    // the scattered points, without those deep in the field (the paddies hide all that ground) or too close to an
    // extra point (pads, shore, path edges)
    const deep = (x: number, z: number) => L.covered(x, z) && L.covered(x + 0.9, z) && L.covered(x - 0.9, z) && L.covered(x, z + 0.9) && L.covered(x, z - 0.9);
    const kept = scatter([-72, -66, 72, 84], (x: number, z: number) => 0.85 + Math.max(0, Math.hypot(x, z) - 11) * 0.17, 3)
      .filter((p: V2) => !deep(p[0], p[1]) && !near(p[0], p[1], 0.32));
    const merged: V2[] = [];
    for (const p of extra) if (!merged.some((q) => Math.abs(q[0] - p[0]) < 0.12 && Math.abs(q[1] - p[1]) < 0.12)) merged.push(p);
    const all = [...kept, ...merged], ys = all.map((p) => L.height(p[0], p[1]));
    // hidden: the centre, every corner and the quarter points of every edge lie on a plot
    const hidden = (P: V2[]) => {
      if (!L.covered((P[0][0] + P[1][0] + P[2][0]) / 3, (P[0][1] + P[1][1] + P[2][1]) / 3)) return false;
      for (let e = 0; e < 3; e++) for (let k = 0; k < 4; k++) {
        const u = k / 4, p = P[e], q = P[(e + 1) % 3];
        if (!L.covered(p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u)) return false;
      }
      return true;
    };
    // a triangle under the level of a water body (the pond, the river) is drawn as water instead, at that level; one
    // that reaches above it is drawn as both, and the bank cuts the water's edge where they cross: the shore
    const pos: number[] = [], water: number[] = [], depth: number[] = [];
    for (const [a, b, c] of triangulate(all)) {
      if (hidden([all[a], all[b], all[c]])) continue;
      const v = (i: number): V3 => [all[i][0], ys[i], all[i][1]];
      const A = v(a), B = v(b), C = v(c);
      // every triangle faces up (lowpoly.upward)
      const up = (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]), P = up < 0 ? [A, C, B] : [A, B, C];
      const wl = L.waterAt((A[0] + B[0] + C[0]) / 3, (A[2] + B[2] + C[2]) / 3), lo = Math.min(A[1], B[1], C[1]), hi = Math.max(A[1], B[1], C[1]);
      if (wl != null && lo < wl) {
        for (const q of P) water.push(q[0], wl, q[2]);
        depth.push(wl - (A[1] + B[1] + C[1]) / 3);
        if (hi < wl - 0.002) continue;
      }
      for (const q of P) pos.push(q[0], q[1], q[2]);
    }
    return { pos, water, depth };
  });
  /** the ground in one geometry */
  const ground = () => once('cq-ground', () => facetLean(groundTris().pos, (c: any) => {
    const name = L.groundColour(c.x, c.y, c.z);
    return tone(PAL[name] ?? name, c.x * 12.9898 + c.z * 78.233, 1);
  }, true));

  // ------------------------------------------------------------------------------------------ the paddies
  /** one plot: the rice (rows that catch the low sun, as a ploughed field does), its skirt down to the dikes, and the
   *  dikes round its edge; a flooded plot is a sheet of water instead of rice */
  function plotTris(p: Plot, pos: number[], col: string[], water: number[]) {
    const Y0 = LEVEL.plain;
    const tri = (a: V3, b: V3, c: V3, colour: string, into = pos) => { into.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); if (into === pos) col.push(colour); };
    const quad = (a: V3, b: V3, c: V3, d: V3, colour: string, into = pos) => { tri(a, b, c, colour, into); tri(a, c, d, colour, into); };
    const e = RICE.inset, at = (u: number, v: number, y: number): V3 => { const [x, z] = plotPoint(p, u / p.w, v / p.d); return [x, y, z]; };
    // the dikes: four strips round the plot's edge, at dike height
    const dy = Y0 + RICE.dike, dk = (u: number, v: number) => at(u, v, dy);
    quad(dk(0, 0), dk(e, e), dk(p.w - e, e), dk(p.w, 0), CQ.dike);
    quad(dk(p.w, 0), dk(p.w - e, e), dk(p.w - e, p.d - e), dk(p.w, p.d), CQ.dike);
    quad(dk(p.w, p.d), dk(p.w - e, p.d - e), dk(e, p.d - e), dk(0, p.d), CQ.dike);
    quad(dk(0, p.d), dk(e, p.d - e), dk(e, e), dk(0, 0), CQ.dike);
    if (p.kind === 'water') {
      const wy = Y0 + 0.05, w = (u: number, v: number) => at(e + (p.w - 2 * e) * u, e + (p.d - 2 * e) * v, wy);
      quad(w(0, 0), w(0, 1), w(1, 1), w(1, 0), '', water);
      return;
    }
    // the rice: rows along w (or d); a vertex line on a row's crest stands at the top, between rows it dips. The
    // stubble of a harvested plot is a low carpet just above the dikes.
    const fine = p.fine, top = Y0 + (p.kind === 'cut' ? RICE.dike + 0.06 : RICE.top), dip = p.kind === 'cut' ? 0.03 : RICE.furrow;
    const A = p.rowsAlongW ? p.w : p.d, B = p.rowsAlongW ? p.d : p.w;
    const rows = Math.max(1, Math.round((B - 2 * e) / (fine ? 0.42 : 1.4))), cells = Math.max(1, Math.round((A - 2 * e) / (fine ? 0.9 : 2.4)));
    const nb = rows * 2, R = K.rng(p.seed);
    const grid: V3[][] = [];
    for (let i = 0; i <= cells; i++) {
      const line: V3[] = [];
      for (let j = 0; j <= nb; j++) {
        const edge = i === 0 || i === cells || j === 0 || j === nb;
        let a = e + ((A - 2 * e) * i) / cells, b = e + ((B - 2 * e) * j) / nb, y = j % 2 ? top : top - dip;
        if (!edge) { a += R.range(-0.06, 0.06); b += R.range(-0.03, 0.03); y += R.range(-0.025, 0.02); }
        line.push(p.rowsAlongW ? at(a, b, y) : at(b, a, y));
      }
      grid.push(line);
    }
    const base = (q: V3): V3 => [q[0], Y0 + RICE.dike - 0.02, q[2]];
    const colour = p.kind === 'cut' ? CQ.stubble : p.kind === 'green' ? pick(CQ.riceGreen, p.seed) : pick(CQ.riceRipe, p.seed);
    const facing = (a: V3, b: V3, c: V3, d: V3) => {
      // keep the winding upward whatever the plot's turn and the rows' direction (as lowpoly.upward does)
      const n = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
      if (n >= 0) quad(a, b, c, d, colour); else quad(a, d, c, b, colour);
    };
    for (let i = 0; i < cells; i++) for (let j = 0; j < nb; j++) facing(grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]);
    // the skirt: the rice's edge down to the dike, facing out
    const ring: V3[] = [];
    for (let i = 0; i < cells; i++) ring.push(grid[i][0]);
    for (let j = 0; j < nb; j++) ring.push(grid[cells][j]);
    for (let i = cells; i > 0; i--) ring.push(grid[i][nb]);
    for (let j = nb; j > 0; j--) ring.push(grid[0][j]);
    const [cx, cz] = plotPoint(p, 0.5, 0.5);
    for (let k = 0; k < ring.length; k++) {
      const a = ring[k], b = ring[(k + 1) % ring.length];
      // outward: the side of a-b away from the plot's centre
      const out = (b[0] - a[0]) * (cz - a[2]) - (b[2] - a[2]) * (cx - a[0]) < 0;
      if (out) quad(a, base(a), base(b), b, colour); else quad(b, base(b), base(a), a, colour);
    }
  }
  /** the paddies, one rice geometry per cluster, and the water of the flooded plots */
  const paddies = () => once('cq-paddies', () => {
    const rice: any[] = [], water: number[] = [];
    for (const list of groupBy(L.plots, (p) => { const [x, z] = plotPoint(p, 0.5, 0.5); return clusterOf(x, z, COARSE_SECTORS); }).values()) {
      const pos: number[] = [], col: string[] = [];
      for (const p of list) plotTris(p, pos, col, water);
      if (!pos.length) continue;
      rice.push(facetLean(pos, (c: any, n: any, i: number) => {
        const name = col[i];
        // the crest side of a row a little lighter, as the low sun picks it out
        return tone(name, c.x * 31.7 + c.z * 17.3 + i * 0.013, name === CQ.dike ? 0.9 : 1.1).multiplyScalar(n.y > 0.995 ? 1.03 : 1);
      }));
    }
    return { rice, water: water.length ? geoOf(water) : null };
  });

  // ------------------------------------------------------------------------------------------ the road and the water
  /** the raised earth road across the paddies: a ribbon with sloping sides, ending where it meets the village bank */
  const road = () => once('cq-road', () => {
    const list: V3[][] = [], cols: string[] = [];
    const topY = LEVEL.plain + RICE.dike + 0.24;
    const samples: { p: V2; n: V2 }[] = [];
    for (let i = 1; i < ROAD.length; i++) {
      const [ax, az] = ROAD[i - 1], [bx, bz] = ROAD[i], len = Math.hypot(bx - ax, bz - az), n: V2 = [-(bz - az) / len, (bx - ax) / len];
      const steps = Math.ceil(len / 0.7);
      for (let k = i === 1 ? 0 : 1; k <= steps; k++) samples.push({ p: [ax + ((bx - ax) * k) / steps, az + ((bz - az) * k) / steps], n });
    }
    const K2 = K.rng(41);
    for (let i = 1; i < samples.length; i++) {
      const a = samples[i - 1], b = samples[i];
      if (L.village(a.p[0], a.p[1]) > 0.45 || L.village(b.p[0], b.p[1]) > 0.45) continue;
      const pt = (s: typeof a, k: number, y: number): V3 => [s.p[0] + s.n[0] * k, y, s.p[1] + s.n[1] * k];
      const w = ROAD_W, ws = ROAD_W + 0.32, yb = Math.min(LEVEL.plain, L.height(a.p[0], a.p[1]), L.height(b.p[0], b.p[1])) - 0.03, j = K2.range(-0.012, 0.012);
      const ya = Math.max(topY, L.height(a.p[0], a.p[1]) + 0.01) + j, yb2 = Math.max(topY, L.height(b.p[0], b.p[1]) + 0.01) + j;
      const at = pt(a, -w, ya), bt = pt(b, -w, yb2), ar = pt(a, w, ya), br = pt(b, w, yb2);
      // top (two triangles), then the two sloping sides
      list.push([at, bt, br], [at, br, ar]); cols.push(CQ.road, CQ.road);
      list.push([pt(a, -ws, yb), pt(b, -ws, yb), bt], [pt(a, -ws, yb), bt, at]); cols.push(CQ.roadSide, CQ.roadSide);
      list.push([ar, br, pt(b, ws, yb)], [ar, pt(b, ws, yb), pt(a, ws, yb)]); cols.push(CQ.roadSide, CQ.roadSide);
    }
    const g = tris(list.map(([a, b, c]) => {
      const up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
      return up < 0 ? [a, c, b] : [a, b, c];
    }));
    return lean(facet(g, (c: any, n: any, i: number) => tone(cols[i], c.x * 9.1 + c.z * 4.7, 0.8)));
  });

  /** lotus pads, flowers and buds on the pond (two-sided) */
  const lotus = () => once('cq-lotus', () => {
    const R = K.rng(77), parts: any[] = [], [cx, cz] = POND.c, y = LEVEL.water + 0.012;
    const spots: V2[] = [];
    for (let i = 0; i < 60 && spots.length < 16; i++) {
      const a = R.range(0, 6.28), r = R.range(0.6, 0.86) * POND.R(a), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      if (Math.abs(x - cx) < 0.5 && z < cz) continue;                     // the jetty
      if (spots.every((q) => Math.hypot(q[0] - x, q[1] - z) > 0.55)) spots.push([x, z]);
    }
    spots.forEach(([x, z], i) => {
      const r = R.range(0.17, 0.3), g = new THREE.CircleGeometry(r, 8, 0.3, Math.PI * 2 - 0.5);
      g.rotateX(-Math.PI / 2); g.rotateY(R.range(0, 6.28)); g.translate(x, y + i * 0.0015, z);
      parts.push(part(g, CQ.lotusPad, {}, { seed: i, amount: 0.9 }));
      if (i % 4 === 1) {                                                  // a flower open on its stalk
        const fy = y + 0.13, fx = x + 0.05, fz = z - 0.04;
        parts.push(part(cyl(0.008, 0.01, 0.13, 4), CQ.frond, { p: [fx, y + 0.065, fz] }));
        for (let k = 0; k < 7; k++) {
          const pet = leafGeo(0.11, 0.06, { seg: 3, fold: 0.3, curl: 0.5 });
          parts.push(part(aim(pet, 0.95, (k / 7) * Math.PI * 2 + i, [fx, fy, fz]), CQ.lotus, {}, { seed: i * 9 + k, amount: 0.6 }));
        }
        parts.push(part(cyl(0.03, 0.022, 0.03, 6), CQ.lotusHeart, { p: [fx, fy + 0.02, fz] }));
      } else if (i % 4 === 3) {                                           // a bud
        parts.push(part(cyl(0.007, 0.009, 0.16, 4), CQ.frond, { p: [x + 0.04, y + 0.08, z] }));
        const b = ball(0.045, 0); b.scale(1, 1.6, 1);
        parts.push(part(b, CQ.lotus, { p: [x + 0.04, y + 0.19, z] }, { seed: i, amount: 0.5 }));
      }
    });
    return lean(twoSided(merge(parts)));
  });

  // ------------------------------------------------------------------------------------------ props
  // Each builder returns { solid, leaf } geometries at scale 1, standing on y = 0 and facing +z (houses) or +x
  // (animals); leaf parts are drawn from both sides.
  // Open surfaces (leaf blades, wings) are given a back copy, so a whole prop is one geometry for one material.
  type Proto = any;
  const proto = (key: string, make: () => Proto) => once('cq-proto:' + key, make);
  const both = (solid: any[], leaf: any[]): Proto => merge([...solid, ...(leaf.length ? [twoSided(merge(leaf))] : [])].map((g) => {
    // only the facet tools' parts carry facet centres; a prop never unfolds, and every part must have the same attributes
    if (g.attributes.aCen) g.deleteAttribute('aCen');
    return g;
  }));

  /** a clump of bamboo: culms arching outward, feathery tufts of leaves on their upper part. The hedge has some 30
   *  clumps, so each is kept to about 250 triangles: three-sided culms, two tufts each */
  const bamboo = (v: number) => proto('bamboo' + v, () => {
    const R = K.rng(300 + v), solid: any[] = [];
    const n = 6 + v;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.28 + R.range(-0.3, 0.3), r0 = R.range(0.06, 0.34), h = R.range(3.0, 4.1), bend = R.range(0.1, 0.22) + r0 * 0.5;
      const bx = Math.cos(a) * r0, bz = Math.sin(a) * r0, ca = Math.cos(a), sa = Math.sin(a);
      const at = (t: number): V3 => [bx + ca * bend * h * t * t, h * t * (1 - bend * 0.22 * t * t), bz + sa * bend * h * t * t];
      solid.push(part(tube([at(0), at(0.45), at(1)], 0.04 + R.range(0, 0.012), 3, 3), CQ.culm, {}, { seed: v * 50 + i, amount: 0.7 }));
      for (const t of [0.66, 0.92]) {
        const o = new THREE.OctahedronGeometry(1, 0); o.scale(R.range(0.55, 0.75), 0.17, R.range(0.28, 0.36));
        solid.push(part(aim(o, -R.range(0.25, 0.6), -a + R.range(-0.4, 0.4), at(t)), pick(CQ.bambooLeaf, i + t * 10), {}, { jit: 0.04, seed: v * 70 + i * 3 + t * 10, amount: 1.1 }));
      }
    }
    return both(solid, []);
  });

  /** a banana clump: a mother plant and a sucker or two, long leaves arching from the top, one old yellow leaf */
  const banana = (v: number) => proto('banana' + v, () => {
    const R = K.rng(400 + v), solid: any[] = [], leaf: any[] = [];
    const stems: [number, number, number][] = [[0, 0, 1], [0.32, 0.12, 0.55], [-0.2, 0.28, 0.42]].slice(0, 2 + v) as any;
    stems.forEach(([x, z, k], s) => {
      const h = 0.95 * k;
      solid.push(part(cyl(0.05 * Math.sqrt(k), 0.075 * Math.sqrt(k), h, 6), CQ.stem, { p: [x, h / 2, z] }, { seed: s, amount: 0.7 }));
      const nl = s ? 3 : 6;
      for (let i = 0; i < nl; i++) {
        const len = (0.55 + 0.45 * k) * R.range(0.85, 1.1), g = leafGeo(len, len * 0.3, { seg: 3, fold: 0.12, droop: R.range(0.45, 0.8), curl: 0.6 });
        const old = !s && i === nl - 1;
        leaf.push(part(aim(g, old ? -0.5 : R.range(0.35, 0.8), -(i * 2.4 + s + R.range(-0.2, 0.2)), [x, h - 0.03, z]), old ? CQ.bananaOld : CQ.banana, {}, { seed: v * 40 + s * 9 + i, shade: 0.3 }));
      }
      if (!s) {                                                          // the hanging flower (bắp chuối) on its stalk
        solid.push(part(tube([[x, h, z], [x + 0.18, h + 0.02, z + 0.04], [x + 0.3, h - 0.2, z + 0.06]], 0.012, 4, 4), CQ.stem));
        const b = ball(0.06, 0); b.scale(1, 1.7, 1);
        solid.push(part(b, '#8c4a5a', { p: [x + 0.31, h - 0.3, z + 0.06] }, { amount: 0.5 }));
      }
    });
    return both(solid, leaf);
  });

  /** an areca palm (cây cau): a tall slim ringed trunk, a green crownshaft, arching fronds, a bunch of nuts */
  const areca = (v: number) => proto('areca' + v, () => {
    const R = K.rng(500 + v), solid: any[] = [], leaf: any[] = [];
    const h = 3.3 + v * 0.3, lx = R.range(0.05, 0.16), lz = R.range(-0.08, 0.08);
    const at = (t: number): V3 => [lx * t * t, h * t, lz * t * t];
    solid.push(part(tube([at(0), at(0.5), at(1)], 0.045, 5, 4), CQ.areca, {}, { seed: v, amount: 1.2 }));
    const top = at(1);
    solid.push(part(cyl(0.052, 0.058, 0.34, 6), CQ.crown, { p: [top[0], top[1] + 0.17, top[2]] }, { seed: v + 3 }));
    for (let i = 0; i < 4; i++) solid.push(part(ball(0.05, 0), CQ.nut, { p: [top[0] + Math.cos(i * 1.7) * 0.07, top[1] - 0.04 - (i % 2) * 0.05, top[2] + Math.sin(i * 1.7) * 0.07] }, { seed: i }));
    for (let i = 0; i < 7; i++) {
      const g = leafGeo(R.range(0.8, 1.0), 0.2, { seg: 3, fold: 0.45, droop: R.range(0.7, 1.1), tip: 0.6 });
      leaf.push(part(aim(g, R.range(0.55, 0.9), -(i * 0.9 + R.range(-0.15, 0.15)), [top[0], top[1] + 0.33, top[2]]), CQ.frond, {}, { seed: v * 20 + i, shade: 0.3 }));
    }
    return both(solid, leaf);
  });

  /** the banyan (cây đa): a thick trunk with buttress roots, limbs, a wide dark crown and hanging aerial roots */
  const banyan = () => proto('banyan', () => {
    const R = K.rng(600), solid: any[] = [];
    solid.push(part(cyl(0.26, 0.42, 1.8, 7), PAL.trunk, { p: [0, 0.9, 0] }, { jit: 0.04, seed: 1, amount: 0.8 }));
    for (let i = 0; i < 5; i++) {
      const a = i * 1.26 + 0.3, g = cone(0.16, 0.9, 4);
      g.rotateZ(Math.PI / 2 - 0.35); g.rotateY(-a);
      solid.push(part(g, PAL.trunk, { p: [Math.cos(a) * 0.38, 0.22, Math.sin(a) * 0.38] }, { seed: 10 + i, amount: 0.8 }));
    }
    const crowns: [number, number, number, number][] = [[0, 3.6, 0, 1.45], [1.55, 3.1, 0.5, 1.15], [-1.45, 3.15, 0.35, 1.1], [0.4, 3.0, -1.4, 1.1], [-0.5, 3.0, 1.45, 1.05], [1.0, 3.4, -0.6, 1.0], [-1.1, 3.5, -0.9, 0.95]];
    for (const [x, y, z, r] of crowns) {
      solid.push(part(tube([[0, 1.5, 0], [x * 0.5, y * 0.75, z * 0.5], [x * 0.8, y - 0.4, z * 0.8]], 0.08, 5, 4), PAL.trunk, {}, { seed: x * 10 }));
      const g = ball(r, 1); g.scale(1, 0.66, 1);
      solid.push(part(g, pick(CQ.banyan, x * 7 + z * 3), { p: [x, y, z] }, { jit: r * 0.14, seed: x * 13 + z, amount: 1.1 }));
    }
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7 + R.range(0, 0.5), r = R.range(1.0, 1.9), x = Math.cos(a) * r, z = Math.sin(a) * r;
      solid.push(part(tube([[x, 2.55, z], [x + 0.03, 1.3, z - 0.02], [x, 0, z]], 0.022, 4, 3), '#8a6b52', {}, { seed: 30 + i }));
    }
    return both(solid, []);
  });

  /** a round fruit tree (longan, pomelo…), from the reference's tree with a few fruits */
  const fruit = (v: number) => proto('fruit' + v, () => {
    const g = lp.treeGeo(700 + v, v ? PAL.forest : PAL.leaf);
    g.scale(1.7, 1.7, 1.7);
    const extra: any[] = [];
    for (let i = 0; i < 5; i++) extra.push(part(ball(0.06, 0), v ? '#e9a03b' : '#c9d65a', { p: [Math.cos(i * 1.3) * 0.5, 0.95 + (i % 3) * 0.12, Math.sin(i * 1.3) * 0.5] }, { seed: i }));
    return both([g, ...extra], []);
  });

  /** a coconut palm (cây dừa): a long ringed trunk leaning out along +x and curving up, a round crown of long drooping
   *  fronds, paler than the areca's, and a bunch of coconuts under it */
  const coconut = (v: number) => proto('coconut' + v, () => {
    const R = K.rng(1000 + v), leaf: any[] = [], h = 3.4 + v * 0.4, L = h * (0.3 + v * 0.08);
    const pts: V3[] = [[0, 0, 0], [0.3 * L, 0.33 * h, 0], [0.62 * L, 0.68 * h, 0], [0.75 * L, h, 0]];
    const solid: any[] = [part(tube(pts, 0.06, 5, 6), (c: any) => CQ.coconutTrunk[Math.floor(c.y * 5) % 2], {}, { seed: v, amount: 0.8 })];
    const top = pts[3];
    for (let i = 0; i < 4; i++) {
      const o = new THREE.OctahedronGeometry(0.075, 0);
      solid.push(part(o, CQ.coconut[i === 3 ? 1 : 0], { p: [top[0] + Math.cos(i * 1.6) * 0.09, top[1] - 0.1 - (i % 2) * 0.05, top[2] + Math.sin(i * 1.6) * 0.09] }, { seed: i, amount: 0.5 }));
    }
    for (let i = 0; i < 7; i++) {
      const g = leafGeo(R.range(1.0, 1.2), 0.34, { seg: 3, fold: 0.5, droop: R.range(0.9, 1.2), teeth: 3, toothDepth: 0.7, tip: 0.55 });
      leaf.push(part(aim(g, R.range(0.2, 0.55), -(i * 0.9 + R.range(-0.15, 0.15)), [top[0], top[1] + 0.03, top[2]]), CQ.coconutFrond, {}, { seed: v * 20 + i, shade: 0.3 }));
    }
    return both(solid, leaf);
  });

  /** a kapok tree (cây gạo) in March, the tree at the end of a northern village: a tall straight trunk, branches held
   *  out level in tiers, bare of leaves and covered in big red flowers */
  const kapok = () => proto('kapok', () => {
    const solid: any[] = [part(cyl(0.06, 0.17, 3.9, 6), CQ.kapokTrunk, { p: [0, 1.95, 0] }, { jit: 0.02, seed: 1 })];
    const flower = (p: V3, i: number) => solid.push(part(new THREE.OctahedronGeometry(0.085, 0), CQ.kapokFlower[i % 2], { r: [0, i, 0.4], p }, { seed: i, amount: 0.6 }));
    let k = 0;
    for (const [y, n, len] of [[2.05, 4, 1.25], [2.8, 4, 1.0], [3.45, 3, 0.7]] as V3[]) {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + y * 1.3, c = Math.cos(a), sn = Math.sin(a), end: V3 = [c * len, y + 0.28, sn * len];
        solid.push(part(tube([[0, y, 0], [c * len * 0.5, y + 0.06, sn * len * 0.5], end], 0.03, 3, 2), CQ.kapokTrunk, {}, { seed: 10 + k }));
        flower(end, k++);
        flower([c * len * 0.55, y + 0.17, sn * len * 0.55], k++);
      }
    }
    for (let i = 0; i < 3; i++) flower([Math.cos(i * 2.1) * 0.08, 3.95 + i * 0.04, Math.sin(i * 2.1) * 0.08], k++);
    return both(solid, []);
  });

  /** water coconut (dừa nước) on a southern river's edge: long feathery fronds rising straight from the water, no trunk */
  const nipa = (v: number) => proto('nipa' + v, () => {
    const R = K.rng(1200 + v), leaf: any[] = [];
    for (let i = 0; i < 6; i++) {
      const g = leafGeo(R.range(1.0, 1.35), 0.28, { seg: 3, fold: 0.45, droop: R.range(0.3, 0.5), teeth: 3, toothDepth: 0.7, tip: 0.6 });
      leaf.push(part(aim(g, R.range(0.85, 1.15), -(i * 1.05 + R.range(-0.2, 0.2)), [R.range(-0.08, 0.08), 0, R.range(-0.08, 0.08)]), CQ.nipa, {}, { seed: v * 30 + i, shade: 0.3 }));
    }
    return both([], leaf);
  });

  /** a small boat of three planks (xuồng ba lá), long along +x and pointed at both ends, a seat and a paddle inside */
  const boat = () => proto('boat', () => {
    const L = 0.55, Wd = 0.13, H = 0.1;
    const G: V3[] = [[L, H * 1.3, 0], [L * 0.45, H, Wd], [-L * 0.45, H, Wd], [-L, H * 1.2, 0]];
    const B: V3[] = [[L * 0.72, 0.01, 0], [L * 0.35, 0, Wd * 0.6], [-L * 0.35, 0, Wd * 0.6], [-L * 0.72, 0.01, 0]];
    const flip = (p: V3): V3 => [p[0], p[1], -p[2]], hull: V3[][] = [];
    for (let i = 0; i < 3; i++) for (const side of [1, -1]) {
      const f = (p: V3) => (side > 0 ? p : flip(p));
      hull.push([f(G[i]), f(B[i]), f(B[i + 1])], [f(G[i]), f(B[i + 1]), f(G[i + 1])]);
    }
    hull.push([B[0], B[1], flip(B[1])], [B[1], B[2], flip(B[2])], [B[1], flip(B[2]), flip(B[1])], [B[2], B[3], flip(B[2])]);
    const solid = [part(box(0.04, 0.02, 2 * Wd - 0.02), CQ.wood, { p: [0.05, H * 0.8, 0] }), part(box(0.5, 0.012, 0.045), CQ.deck, { r: [0, 0.25, 0], p: [-0.1, 0.03, 0] })];
    return both(solid, [part(tris(hull), CQ.door, {}, { amount: 0.6 })]);
  });

  // ------------------------------------------------------------------------------------------ roofs and houses
  type RoofFace = [V3, V3, V3, V3];
  /** how far a roof's underside lies below its top, and the row its facets are painted as (see roof) */
  const ROOF_UNDER = 0.035, UNDERSIDE = -2;
  const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  /** triangles (flat x, y, z) built by hand, turned where needed to face away from `centre` */
  const outward = (pos: number[], centre: V3) => {
    for (let i = 0; i < pos.length; i += 9) {
      const ux = pos[i + 3] - pos[i], uy = pos[i + 4] - pos[i + 1], uz = pos[i + 5] - pos[i + 2];
      const vx = pos[i + 6] - pos[i], vy = pos[i + 7] - pos[i + 1], vz = pos[i + 8] - pos[i + 2];
      const cx = (pos[i] + pos[i + 3] + pos[i + 6]) / 3 - centre[0], cy = (pos[i + 1] + pos[i + 4] + pos[i + 7]) / 3 - centre[1], cz = (pos[i + 2] + pos[i + 5] + pos[i + 8]) / 3 - centre[2];
      if ((uy * vz - uz * vy) * cx + (uz * vx - ux * vz) * cy + (ux * vy - uy * vx) * cz < 0) {
        for (let k = 0; k < 3; k++) { const t = pos[i + 3 + k]; pos[i + 3 + k] = pos[i + 6 + k]; pos[i + 6 + k] = t; }
      }
    }
    return pos;
  };
  /**
   * A roof: faces given as [eave start, eave end, ridge end, ridge start] (a hip roof's ends are triangles: their two
   * ridge points are one), each cut into rows (from the eave up) and columns (along the eave). curl lifts the eave's
   * ends (the upturned corners of a central roof); ribs raises every other column line (the rolls of yin-yang tiles
   * running down the slope); ragged pulls the eave's points down at random and thick hangs a skirt under the eave
   * (thatch). paint(c, n, row, col) gives a facet's colour (row -1: the skirt).
   */
  const roof = (faces: RoofFace[], o: { rows: number; cols: number; centre: V3; curl?: number; ribs?: number; ragged?: number; thick?: number; seed?: number; paint: (c: any, n: any, row: number, col: number) => any }) => {
    const pos: number[] = [], meta: number[] = [], R = K.rng(o.seed ?? 1);
    const quad = (a: V3, b: V3, c: V3, d: V3, row: number, col: number) => { pos.push(...a, ...b, ...c, ...a, ...c, ...d); meta.push(row, col, row, col); };
    const nf = new THREE.Vector3(), up = new THREE.Vector3();
    for (const [e0, e1, r1, r0] of faces) {
      const em = lerp3(e0, e1, 0.5), rm = lerp3(r0, r1, 0.5);
      nf.set(e1[0] - e0[0], e1[1] - e0[1], e1[2] - e0[2]).cross(up.set(rm[0] - em[0], rm[1] - em[1], rm[2] - em[2])).normalize();
      const grid: V3[][] = [];
      for (let k = 0; k <= o.rows; k++) {
        const kk = k / o.rows, row: V3[] = [];
        for (let c = 0; c <= o.cols; c++) {
          const u = c / o.cols, p = lerp3(lerp3(e0, e1, u), lerp3(r0, r1, u), kk);
          if (o.curl) p[1] += o.curl * Math.pow(Math.abs(2 * u - 1), 4) * (1 - kk) * (1 - kk);
          if (o.ribs && c % 2 && c < o.cols) { const r = o.ribs * (1 - 0.85 * kk); p[0] += nf.x * r; p[1] += nf.y * r; p[2] += nf.z * r; }
          if (o.ragged && k === 0 && c > 0 && c < o.cols) p[1] -= R.range(0, o.ragged);
          row.push(p);
        }
        grid.push(row);
      }
      for (let k = 0; k < o.rows; k++) for (let c = 0; c < o.cols; c++) quad(grid[k][c], grid[k][c + 1], grid[k + 1][c + 1], grid[k + 1][c], k, c);
      if (o.thick) for (let c = 0; c < o.cols; c++) {
        const a = grid[0][c], b = grid[0][c + 1], down = (p: V3): V3 => [p[0], p[1] - o.thick!, p[2]];
        quad(down(a), down(b), b, a, -1, c);
      }
    }
    outward(pos, o.centre);
    // the underside: every face again, turned over and set a little below, so the eaves are not see-through from under
    // them and the roof casts its shadow (a FrontSide material's shadow pass draws only the faces turned from the sun)
    const top = pos.length;
    for (let i = 0; i < top; i += 9) {
      const ux = pos[i + 3] - pos[i], uy = pos[i + 4] - pos[i + 1], uz = pos[i + 5] - pos[i + 2];
      const vx = pos[i + 6] - pos[i], vy = pos[i + 7] - pos[i + 1], vz = pos[i + 8] - pos[i + 2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const len = Math.hypot(nx, ny, nz), d = len > 1e-9 ? ROOF_UNDER / len : 0;
      nx *= d; ny *= d; nz *= d;
      for (const v of [0, 6, 3]) pos.push(pos[i + v] - nx, pos[i + v + 1] - ny, pos[i + v + 2] - nz);
      meta.push(UNDERSIDE, meta[(i / 9) * 2 + 1]);
    }
    return facetLean(pos, (c: any, n: any, i: number) => (meta[i * 2] === UNDERSIDE ? o.paint(c, n, 0, meta[i * 2 + 1]).multiplyScalar(0.7) : o.paint(c, n, meta[i * 2], meta[i * 2 + 1])));
  };
  /** the four faces of a roof sloping up from the eave's rectangle (±X, zb..zf) at height ey to the rectangle (±Xi,
   *  zib..zif) at ry: a skirt round an upper storey (the lower roof of a two-tier roof) */
  const slopeFaces = (X: number, zf: number, zb: number, ey: number, Xi: number, zif: number, zib: number, ry: number): RoofFace[] => [
    [[-X, ey, zf], [X, ey, zf], [Xi, ry, zif], [-Xi, ry, zif]], [[X, ey, zb], [-X, ey, zb], [-Xi, ry, zib], [Xi, ry, zib]],
    [[X, ey, zf], [X, ey, zb], [Xi, ry, zib], [Xi, ry, zif]], [[-X, ey, zb], [-X, ey, zf], [-Xi, ry, zif], [-Xi, ry, zib]],
  ];
  /** the faces of a four-slope roof over the rectangle ±X by zb..zf at the eave's height ey, its ridge ±Xr at ry */
  const hipFaces = (X: number, Xr: number, zf: number, zb: number, ey: number, ry: number): RoofFace[] =>
    slopeFaces(X, zf, zb, ey, Xr, (zf + zb) / 2, (zf + zb) / 2, ry);
  /** a curl (đầu đao, the end of a ridge): from p out along the level direction (dx, dz), up, and back over itself */
  const curlUp = (p: V3, dx: number, dz: number, size: number, r: number, colour: string) => {
    const at = (o: number, u: number): V3 => [p[0] + dx * o * size, p[1] + u * size, p[2] + dz * o * size];
    return part(tube([at(0, 0), at(0.55, 0.3), at(0.85, 0.95), at(0.5, 1.4)], r, 4, 6), colour, {}, { amount: 0.3 });
  };
  /** a hip of a roof built by roof(): from the eave's corner (x, ey, z) to the ridge's end (xr, ry, zc), lifted as
   *  roof() lifts the eave's corners by `curl` (falling off as the square of the way up), so it lies on the tiles */
  const hip = (x: number, z: number, xr: number, zc: number, ey: number, ry: number, curl: number, r: number, colour: string) => {
    const pts: V3[] = [];
    for (let k = 0; k <= 4; k++) { const kk = k / 4; pts.push([x + (xr - x) * kk, ey + (ry - ey) * kk + curl * (1 - kk) * (1 - kk) + 0.01, z + (zc - z) * kk]); }
    return part(tube(pts, r, 4, 4), colour, {}, { amount: 0.3 });
  };
  /** the ridge and the four hips of a hip roof (hipFaces) in one colour, a curl up at every corner of the eave and at
   *  both ends of the ridge */
  const ridges = (X: number, Xr: number, zf: number, zb: number, ey: number, ry: number, o: { curl: number; colour: string; r: number; tip: number; end: number }) => {
    const zc = (zf + zb) / 2, out: any[] = [part(box(2 * Xr + 0.12, o.r * 3, o.r * 4), o.colour, { p: [0, ry + o.r, zc] }, { amount: 0.4 })];
    for (const [sx, cz] of [[-1, zf], [1, zf], [1, zb], [-1, zb]]) {
      const c: V3 = [sx * X, ey + o.curl + 0.01, cz], hx = c[0] - sx * Xr, hz = cz - zc, hl = Math.hypot(hx, hz);
      out.push(hip(sx * X, cz, sx * Xr, zc, ey, ry, o.curl, o.r * 0.8, o.colour));
      out.push(curlUp(c, hx / hl, hz / hl, o.tip, o.r, o.colour));
    }
    for (const sx of [-1, 1]) out.push(curlUp([sx * Xr, ry + o.r, zc], sx, 0, o.end, o.r, o.colour));
    return out;
  };
  /** panel doors on a front wall: w wide, h high, `leaves` leaves in two tones, facing +z at p */
  const doors = (w: number, h: number, leaves: number, a: string, b: string, p: V3) =>
    part(new THREE.PlaneGeometry(w, h, leaves, 1), (c: any) => (Math.floor(((c.x - p[0]) / w + 0.5) * leaves) % 2 ? a : b), { p }, { amount: 0.4 });
  /** a round post on a square stone base */
  const post = (x: number, z: number, y0: number, h: number, colour: string) => [
    part(cyl(0.035, 0.04, h, 5), colour, { p: [x, y0 + h / 2, z] }, { amount: 0.5 }),
    part(box(0.1, 0.05, 0.1), CQ.stoneGrey, { p: [x, y0 + 0.025, z] }, { amount: 0.4 }),
  ];

  /** The northern house (nhà ba gian hai chái, Bắc Bộ): three bays and a side bay (chái) at each end under a four-slope
   *  roof of small red tiles (ngói ta) laid in courses, its eaves reaching far past the lime-washed walls over a
   *  veranda on wooden posts; panel doors (cửa bức bàn) across the three bays, barred windows in the side bays. In front
   *  a brick yard for drying rice (sân gạch) with a rain tank and two jars, and a gate of two brick pillars in a
   *  hibiscus hedge (rào dâm bụt). Faces +z, the south, as such houses do. */
  const houseNorth = () => proto('houseNorth', () => {
    const s: any[] = [], W = 2.8, D = 1.4, wh = 0.66, base = 0.14, wz = -0.15, fz = wz + D / 2;
    s.push(part(box(W + 0.7, base, D + 0.95), CQ.brick, { p: [0, base / 2, wz + 0.25] }, { amount: 0.6 }));
    s.push(part(box(W, wh, D), CQ.limeYellow, { p: [0, base + wh / 2, wz] }, { amount: 0.4 }));
    for (const x of [-0.62, 0, 0.62]) s.push(doors(0.54, 0.52, 4, CQ.door, CQ.doorLight, [x, base + 0.27, fz + 0.004]));
    for (const x of [-1.12, 1.12]) s.push(doors(0.26, 0.22, 5, CQ.door, CQ.mortar, [x, base + 0.38, fz + 0.004]));
    for (const x of [-1.25, -0.42, 0.42, 1.25]) s.push(...post(x, fz + 0.42, base, wh + 0.04, CQ.door));
    const ey = base + wh + 0.02, ry = ey + 0.92, Xr = 0.82, zf = fz + 0.62, zb = wz - D / 2 - 0.3, zc = (zf + zb) / 2;
    s.push(roof(hipFaces(W / 2 + 0.3, Xr, zf, zb, ey, ry), {
      rows: 5, cols: 6, centre: [0, (ey + ry) / 2, zc],
      paint: (c: any, n: any, row: number) => tone(CQ.tile, c.x * 7.3 + c.z * 3.1 + row, 0.9).multiplyScalar(row % 2 ? 0.92 : 1),
    }));
    s.push(part(box(2 * Xr + 0.34, 0.09, 0.14), CQ.tileDark, { p: [0, ry + 0.03, zc] }, { amount: 0.5 }));
    for (const sx of [-1, 1]) {                                          // the ridge's ends (đầu kìm), turned up a little
      const g = cone(0.06, 0.22, 4); g.rotateZ(-sx * 1.1);
      s.push(part(g, CQ.tileDark, { p: [sx * (Xr + 0.2), ry + 0.09, zc] }, { amount: 0.5 }));
    }
    // the brick yard: square bricks in two tones
    const yard = new THREE.PlaneGeometry(W + 0.5, 1.4, 10, 4); yard.rotateX(-Math.PI / 2);
    s.push(part(yard, (c: any) => ((Math.floor((c.x + 5) / 0.33) + Math.floor((c.z + 5) / 0.35)) % 2 ? CQ.brick : CQ.brickDark), { p: [0, 0.02, 2.0] }, { amount: 0.5 }));
    s.push(part(box(0.42, 0.34, 0.34), CQ.limeWhite, { p: [1.32, 0.17, 1.62] }, { amount: 0.4 }));
    const water = new THREE.PlaneGeometry(0.34, 0.26); water.rotateX(-Math.PI / 2);
    s.push(part(water, CQ.wellWater, { p: [1.32, 0.345, 1.62] }, { amount: 0.3 }));
    for (const [x, z, k] of [[-1.42, 1.55, 1], [-1.15, 1.68, 0.85]]) {
      s.push(part(ball(0.13 * k, 0), CQ.jar, { s: [1, 1.15, 1], p: [x, 0.15 * k, z] }, { amount: 0.5 }));
      s.push(part(cyl(0.085 * k, 0.085 * k, 0.025, 6), CQ.wood, { p: [x, 0.3 * k + 0.01, z] }, { amount: 0.4 }));
    }
    // the gate: two brick pillars with little tiled caps, the hibiscus hedge either side
    for (const sx of [-1, 1]) {
      s.push(part(box(0.13, 0.6, 0.13), CQ.brick, { p: [sx * 0.45, 0.3, 2.8] }, { amount: 0.5 }));
      const cap = cone(0.12, 0.12, 4); cap.rotateY(Math.PI / 4);
      s.push(part(cap, CQ.tileDark, { p: [sx * 0.45, 0.66, 2.8] }, { amount: 0.4 }));
      s.push(part(box(1.12, 0.3, 0.16), CQ.hibiscus, { p: [sx * 1.15, 0.15, 2.8] }, { jit: 0.025, seed: 5 + sx, amount: 1.1 }));
      for (let i = 0; i < 3; i++) s.push(part(new THREE.OctahedronGeometry(0.035, 0), CQ.flowerRed, { p: [sx * (0.75 + i * 0.36), 0.29 + (i % 2) * 0.02, 2.8 + (i % 2 ? 0.08 : -0.08)] }, { seed: i }));
    }
    return both(s, []);
  });

  /** The central house (nhà rường, Trung Bộ): a wooden frame house of three bays and two side bays on a high stone
   *  plinth, under a steep four-slope roof of yin-yang tiles (ngói âm dương, their rolls running down the slope) with
   *  upturned corners, its ridge and hips laid in lime mortar, the ridge's ends curled up and a gourd at its middle;
   *  walls and panel doors of dark jackfruit wood. In front, in the garden closed by trimmed tea hedges (chè tàu), a
   *  screen wall (bình phong) with a mosaic panel stands before the door. Faces +z. */
  const houseCentral = () => proto('houseCentral', () => {
    const s: any[] = [], W = 2.9, D = 1.5, wh = 0.68, base = 0.26, wz = -0.2, fz = wz + D / 2;
    s.push(part(box(W + 0.6, base, D + 0.9), CQ.stoneGrey, { p: [0, base / 2, wz + 0.2] }, { amount: 0.5 }));
    const front = wz + 0.2 + (D + 0.9) / 2;
    for (const [h, z] of [[base * 0.66, 0.07], [base * 0.33, 0.21]]) s.push(part(box(1.0, h, 0.14), CQ.stoneGrey, { p: [0, h / 2, front + z] }, { amount: 0.5 }));
    s.push(part(box(W, wh, D), CQ.woodRed, { p: [0, base + wh / 2, wz] }, { amount: 0.6 }));
    for (const x of [-0.64, 0, 0.64]) s.push(doors(0.56, 0.54, 4, CQ.woodPanel, CQ.woodRed, [x, base + 0.29, fz + 0.004]));
    for (const x of [-1.3, -0.43, 0.43, 1.3]) s.push(...post(x, fz + 0.38, base, wh + 0.04, CQ.woodRed));
    const ey = base + wh + 0.02, ry = ey + 1.08, Xr = 0.72, X = W / 2 + 0.32, zf = fz + 0.6, zb = wz - D / 2 - 0.3, zc = (zf + zb) / 2, curl = 0.16;
    s.push(roof(hipFaces(X, Xr, zf, zb, ey, ry), {
      rows: 4, cols: 10, centre: [0, (ey + ry) / 2, zc], curl, ribs: 0.025, seed: 3,
      paint: (c: any, n: any, row: number, col: number) => tone(K.hash(c.x * 3.1, c.z * 2.3) > 0.86 ? CQ.tileMoss : CQ.tileOld, c.x * 5.1 + c.z * 2.7 + row, 1).multiplyScalar(col % 2 ? 0.88 : 1.04),
    }));
    // the ridge and the four hips in lime mortar, the ridge's ends curled up (đầu đao) and a gourd (hồ lô) at its middle
    s.push(part(box(2 * Xr + 0.16, 0.08, 0.13), CQ.mortar, { p: [0, ry + 0.03, zc] }, { amount: 0.4 }));
    for (const [cx, cz, sx] of [[-X, zf, -1], [X, zf, 1], [X, zb, 1], [-X, zb, -1]] as V3[]) s.push(hip(cx, cz, sx * Xr, zc, ey, ry, curl, 0.025, CQ.mortar));
    for (const sx of [-1, 1]) s.push(part(tube([[sx * (Xr + 0.06), ry + 0.04, zc], [sx * (Xr + 0.24), ry + 0.09, zc], [sx * (Xr + 0.31), ry + 0.25, zc]], 0.03, 4, 4), CQ.mortar, {}, { amount: 0.3 }));
    s.push(part(ball(0.06, 0), CQ.mortar, { p: [0, ry + 0.13, zc] }, { amount: 0.3 }), part(ball(0.04, 0), CQ.mortar, { p: [0, ry + 0.22, zc] }, { amount: 0.3 }));
    // the screen wall (bình phong) on its base, a mosaic panel on each face, a little tiled cap
    const bz = 2.3;
    s.push(part(box(0.95, 0.08, 0.18), CQ.stoneGrey, { p: [0, 0.04, bz] }, { amount: 0.4 }));
    s.push(part(box(0.86, 0.5, 0.1), CQ.limeWhite, { p: [0, 0.33, bz] }, { amount: 0.3 }));
    for (const side of [1, -1]) s.push(part(new THREE.PlaneGeometry(0.52, 0.28), CQ.mosaic, { r: [0, side > 0 ? 0 : Math.PI, 0], p: [0, 0.34, bz + side * 0.051] }, { amount: 0.6 }));
    s.push(part(box(0.98, 0.05, 0.16), CQ.tileOld, { p: [0, 0.605, bz] }, { amount: 0.4 }));
    // the tea hedges round the front garden, open at the middle of the front
    for (const sx of [-1, 1]) {
      s.push(part(box(1.1, 0.24, 0.15), CQ.teaHedge, { p: [sx * 1.2, 0.12, 3.05] }, { jit: 0.012, seed: 3 + sx, amount: 0.8 }));
      s.push(part(box(0.15, 0.24, 1.5), CQ.teaHedge, { p: [sx * 1.8, 0.12, 2.3] }, { jit: 0.012, seed: 7 + sx, amount: 0.8 }));
    }
    return both(s, []);
  });

  /** The southern house (nhà lá, Nam Bộ): plank walls on a floor raised on wooden posts, against the floods, under a
   *  two-slope roof thatched with water-coconut leaves (lá dừa nước), shaggy at the eaves, its front slope reaching low
   *  over an open veranda (hàng ba) with a hammock (võng); a big water jar (lu) by the steps. Faces +z. */
  const houseSouth = () => proto('houseSouth', () => {
    const s: any[] = [], W = 2.3, D = 1.3, fy = 0.32, wz = -0.3, zfw = wz + D / 2, zbw = wz - D / 2, X = W / 2 + 0.32;
    const zc = wz, ry = 1.75, zf = 1.22, eyf = fy + 0.66, zb = zbw - 0.32, eyb = 0.9;
    const roofY = (z: number) => (z > zc ? eyf + ((ry - eyf) * (zf - z)) / (zf - zc) : eyb + ((ry - eyb) * (z - zb)) / (zc - zb));
    // the posts: low ones under the floor, the veranda's tall ones up to the eave; the deck of planks
    for (const x of [-1.15, 0, 1.15]) for (const z of [-0.9, 0.2]) s.push(part(box(0.06, fy, 0.06), CQ.door, { p: [x, fy / 2, z] }, { amount: 0.5 }));
    for (const x of [-1.12, 0, 1.12]) s.push(part(box(0.055, eyf, 0.055), CQ.door, { p: [x, eyf / 2, 1.08] }, { amount: 0.5 }));
    s.push(part(new THREE.BoxGeometry(W + 0.2, 0.05, 2.3, 1, 1, 7), (c: any) => (Math.floor((c.z + 3) / 0.33) % 2 ? CQ.deck : CQ.plank), { p: [0, fy, 0.12] }, { amount: 0.5 }));
    // the walls: the house's cross-section (under the roof's line) drawn out along x; planks across the front
    const prof: [number, number][] = [[zbw, fy], [zfw, fy], [zfw, roofY(zfw) - 0.03], [zc, ry - 0.05], [zbw, roofY(zbw) - 0.03]];
    const body = M.poly(prof, W); body.rotateY(-Math.PI / 2); body.translate(W / 2, 0, 0);
    s.push(part(body, CQ.plank, {}, { amount: 0.8 }));
    s.push(doors(W, 0.58, 8, CQ.plank, CQ.deck, [0, fy + 0.3, zfw + 0.003]));
    s.push(part(new THREE.PlaneGeometry(0.46, 0.5), CQ.jar, { p: [0, fy + 0.25, zfw + 0.006] }, { amount: 0.3 }));
    for (const sx of [-1, 1]) {
      s.push(part(new THREE.PlaneGeometry(0.3, 0.22), CQ.jar, { p: [sx * 0.72, fy + 0.34, zfw + 0.006] }, { amount: 0.3 }));
      s.push(part(box(0.15, 0.22, 0.012), CQ.deck, { r: [0, sx * 0.9, 0], p: [sx * 0.93, fy + 0.34, zfw + 0.06] }, { amount: 0.5 }));
    }
    s.push(roof([[[-X, eyf, zf], [X, eyf, zf], [X, ry, zc], [-X, ry, zc]], [[X, eyb, zb], [-X, eyb, zb], [-X, ry, zc], [X, ry, zc]]], {
      rows: 3, cols: 8, centre: [0, (eyf + ry) / 2, zc], ragged: 0.05, thick: 0.07, seed: 9,
      paint: (c: any, n: any, row: number) => tone(row < 0 ? CQ.nipaDark : CQ.nipaRoof[row % 2], c.x * 9.7 + c.z * 4.1 + row, 1.4),
    }));
    s.push(part(cyl(0.06, 0.06, 2 * X, 5), CQ.nipaDark, { r: [0, 0, Math.PI / 2], p: [0, ry + 0.01, zc] }, { amount: 0.6 }));
    // the hammock between two veranda posts, the steps down to the yard, the water jar
    s.push(part(tube([[-1.08, fy + 0.42, 1.05], [-0.8, fy + 0.27, 1.03], [-0.55, fy + 0.22, 1.01], [-0.3, fy + 0.27, 1.03], [-0.04, fy + 0.42, 1.05]], 0.035, 4, 6), CQ.hammock, {}, { amount: 0.4 }));
    for (const [y, z] of [[0.21, 1.36], [0.1, 1.5]]) s.push(part(box(0.44, 0.04, 0.14), CQ.deck, { p: [0.55, y, z] }, { amount: 0.5 }));
    s.push(part(ball(0.14, 0), CQ.jar, { s: [1, 1.2, 1], p: [1.42, 0.16, 1.5] }, { amount: 0.5 }), part(cyl(0.09, 0.09, 0.025, 6), CQ.wood, { p: [1.42, 0.34, 1.5] }));
    return both(s, []);
  });

  /** The village's communal house (đình làng, Bắc Bộ): a long low hall of ironwood (gỗ lim) on a stone plinth, panel
   *  doors (cửa bức bàn) across its five bays behind a row of thick columns, under a huge four-slope roof of old
   *  ngói mũi hài tiles, darkened and mossy, that comes down low and sweeps up at its corners (đầu đao); on the ridge two
   *  dragons face the moon (lưỡng long chầu nguyệt). Before it its brick yard (sân đình) and its gate (nghi môn): four
   *  lime-washed pillars with couplets, lanterns and a bird on top, the middle two taller, low walls between. Faces +z. */
  const dinh = () => proto('dinh', () => {
    const s: any[] = [], W = 3.7, D = 2.0, wh = 0.6, base = 0.2, wz = -0.25, fz = wz + D / 2;
    s.push(part(box(W + 0.7, base, D + 0.8), CQ.stoneGrey, { p: [0, base / 2, wz + 0.1] }, { amount: 0.5 }));
    const front = wz + 0.1 + (D + 0.8) / 2;
    for (const [h, z] of [[base * 0.66, 0.07], [base * 0.33, 0.21]]) s.push(part(box(1.5, h, 0.14), CQ.stoneGrey, { p: [0, h / 2, front + z] }, { amount: 0.5 }));
    s.push(part(box(W, wh, D), CQ.ironwood, { p: [0, base + wh / 2, wz] }, { amount: 0.6 }));
    for (let i = 0; i < 5; i++) s.push(doors(0.62, 0.5, 4, CQ.ironwoodLight, CQ.ironwood, [(i - 2) * 0.72, base + 0.27, fz + 0.004]));
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.5) * 0.72;
      s.push(part(cyl(0.05, 0.056, wh + 0.04, 6), CQ.ironwood, { p: [x, base + (wh + 0.04) / 2, fz + 0.3] }, { amount: 0.5 }));
      s.push(part(box(0.13, 0.06, 0.13), CQ.stoneGrey, { p: [x, base + 0.03, fz + 0.3] }, { amount: 0.4 }));
    }
    const ey = base + wh + 0.02, ry = ey + 1.3, Xr = 1.2, X = W / 2 + 0.55, zf = fz + 0.72, zb = wz - D / 2 - 0.62, zc = (zf + zb) / 2, curl = 0.42;
    s.push(roof(hipFaces(X, Xr, zf, zb, ey, ry), {
      rows: 4, cols: 10, centre: [0, (ey + ry) / 2, zc], curl, seed: 5,
      paint: (c: any, n: any, row: number, col: number) => tone(K.hash(c.x * 2.3, c.z * 3.7) > 0.9 ? CQ.dinhMoss : CQ.dinhTile[row % 2], c.x * 4.3 + c.z * 2.1 + row, 1).multiplyScalar(col % 2 ? 0.93 : 1),
    }));
    s.push(...ridges(X, Xr, zf, zb, ey, ry, { curl, colour: CQ.mortar, r: 0.035, tip: 0.34, end: 0.3 }));
    for (const sx of [-1, 1]) s.push(part(tube([[sx * 1.08, ry + 0.1, zc], [sx * 0.86, ry + 0.27, zc], [sx * 0.64, ry + 0.13, zc], [sx * 0.44, ry + 0.3, zc], [sx * 0.27, ry + 0.24, zc]], 0.04, 4, 10), CQ.mortar, {}, { amount: 0.4 }));
    const moon = cyl(0.13, 0.13, 0.04, 8); moon.rotateX(Math.PI / 2);
    s.push(part(moon, CQ.gold, { p: [0, ry + 0.31, zc] }, { amount: 0.3 }));
    // the brick yard, and the gate at its front
    const yard = new THREE.PlaneGeometry(W + 0.9, 2.2, 8, 4); yard.rotateX(-Math.PI / 2);
    s.push(part(yard, (c: any) => ((Math.floor((c.x + 9) / 0.6) + Math.floor((c.z + 9) / 0.55)) % 2 ? CQ.brick : CQ.brickDark), { p: [0, 0.02, front + 1.4] }, { amount: 0.5 }));
    const gz = front + 2.45;
    for (const [x, h] of [[-0.55, 1.45], [0.55, 1.45], [-1.6, 1.12], [1.6, 1.12]] as [number, number][]) {
      s.push(part(box(0.22, 0.1, 0.22), CQ.stoneGrey, { p: [x, 0.05, gz] }, { amount: 0.4 }));
      s.push(part(box(0.15, h, 0.15), CQ.limeWhite, { p: [x, h / 2, gz] }, { amount: 0.3 }));
      s.push(part(new THREE.PlaneGeometry(0.07, h * 0.5), CQ.couplet, { p: [x, h * 0.5, gz + 0.077] }, { amount: 0.3 }));
      s.push(part(box(0.22, 0.17, 0.22), CQ.limeWhite, { p: [x, h + 0.085, gz] }, { amount: 0.3 }));
      const cap = cone(0.18, 0.13, 4); cap.rotateY(Math.PI / 4);
      s.push(part(cap, CQ.dinhTile[0], { p: [x, h + 0.235, gz] }, { amount: 0.4 }));
      s.push(part(ball(0.05, 0), CQ.mortar, { s: [1, 1.4, 1], p: [x, h + 0.35, gz] }, { amount: 0.3 }));
    }
    for (const sx of [-1, 1]) {
      s.push(part(box(0.9, 0.5, 0.12), CQ.limeWhite, { p: [sx * 1.075, 0.25, gz] }, { amount: 0.3 }));
      s.push(part(box(0.98, 0.05, 0.18), CQ.dinhTile[1], { p: [sx * 1.075, 0.525, gz] }, { amount: 0.4 }));
    }
    return both(s, []);
  });

  /** The village pagoda (chùa làng): a hall with ochre walls, red-lacquered doors and round windows under a roof of
   *  red tiles with upturned corners, a gourd on its ridge; beside it a stupa (bảo tháp) of five tiers; before them a
   *  gate of three entrances (tam quan) in a low wall, the middle one higher, carrying the bell under a second roof
   *  (gác chuông); a paved way from the gate to the hall, a frangipani (cây đại) on each side of it. Faces +z. */
  const chua = () => proto('chua', () => {
    const s: any[] = [], leaf: any[] = [];
    const tiles = (c: any, n: any, row: number, col: number) => tone(CQ.pagodaTile[row % 2], c.x * 5.7 + c.z * 3.3 + row, 0.9).multiplyScalar(col % 2 ? 0.9 : 1.03);
    // the hall
    const W = 2.4, D = 1.4, wh = 0.62, base = 0.16, wz = -0.5, fz = wz + D / 2;
    s.push(part(box(W + 0.5, base, D + 0.6), CQ.stoneGrey, { p: [0, base / 2, wz + 0.1] }, { amount: 0.5 }));
    const front = wz + 0.1 + (D + 0.6) / 2;
    s.push(part(box(0.9, base * 0.5, 0.14), CQ.stoneGrey, { p: [0, base * 0.25, front + 0.07] }, { amount: 0.5 }));
    s.push(part(box(W, wh, D), CQ.pagodaWall, { p: [0, base + wh / 2, wz] }, { amount: 0.4 }));
    for (const x of [-0.46, 0, 0.46]) s.push(doors(0.38, 0.48, 2, CQ.pagodaDoor, CQ.pagodaDark, [x, base + 0.25, fz + 0.004]));
    for (const sx of [-1, 1]) s.push(part(new THREE.CircleGeometry(0.14, 8), CQ.pagodaDark, { p: [sx * 0.9, base + 0.34, fz + 0.005] }, { amount: 0.3 }));
    const ey = base + wh + 0.02, ry = ey + 0.9, Xr = 0.6, X = W / 2 + 0.36, zf = fz + 0.48, zb = wz - D / 2 - 0.36, zc = (zf + zb) / 2, curl = 0.26;
    s.push(roof(hipFaces(X, Xr, zf, zb, ey, ry), { rows: 3, cols: 8, centre: [0, (ey + ry) / 2, zc], curl, ribs: 0.02, seed: 7, paint: tiles }));
    s.push(...ridges(X, Xr, zf, zb, ey, ry, { curl, colour: CQ.mortar, r: 0.03, tip: 0.22, end: 0.22 }));
    s.push(part(ball(0.07, 0), CQ.mortar, { p: [0, ry + 0.14, zc] }, { amount: 0.3 }), part(ball(0.045, 0), CQ.mortar, { p: [0, ry + 0.25, zc] }, { amount: 0.3 }));
    // the stupa: five square tiers, each smaller than the one below, a flared eave over each, a bud on top
    const tx = 1.95, tz = 1.05;
    s.push(part(box(0.76, 0.14, 0.76), CQ.stoneGrey, { p: [tx, 0.07, tz] }, { amount: 0.4 }));
    let y = 0.14;
    for (let k = 0; k < 5; k++) {
      const w = 0.54 - k * 0.07, h = 0.42 - k * 0.035;
      s.push(part(box(w, h, w), CQ.stupa[k % 2], { p: [tx, y + h / 2, tz] }, { amount: 0.5 }));
      if (k < 3) s.push(part(new THREE.PlaneGeometry(w * 0.34, h * 0.5), CQ.pagodaDark, { p: [tx, y + h * 0.45, tz + w / 2 + 0.003] }, { amount: 0.3 }));
      y += h;
      const eave = new THREE.CylinderGeometry((w / 2 + 0.03) * Math.SQRT2, (w / 2 + 0.11) * Math.SQRT2, 0.07, 4); eave.rotateY(Math.PI / 4);
      s.push(part(eave, CQ.stupaEave, { p: [tx, y + 0.035, tz] }, { amount: 0.4 }));
      y += 0.07;
    }
    s.push(part(ball(0.09, 0), CQ.stupa[0], { s: [1, 1.3, 1], p: [tx, y + 0.1, tz] }, { amount: 0.4 }), part(cone(0.04, 0.3, 5), CQ.stupaEave, { p: [tx, y + 0.32, tz] }));
    // the gate: the middle entrance, its lower roof round the open bell storey, the bell, the upper roof
    const gz = 2.6, mw = 1.0, md = 0.55, mh = 0.78, y2 = mh + 0.2, y3 = y2 + 0.4;
    s.push(part(box(mw, mh, md), CQ.pagodaWall, { p: [0, mh / 2, gz] }, { amount: 0.4 }));
    for (const side of [1, -1]) s.push(part(new THREE.PlaneGeometry(0.4, 0.56), CQ.pagodaDark, { r: [0, side > 0 ? 0 : Math.PI, 0], p: [0, 0.28, gz + side * (md / 2 + 0.003)] }, { amount: 0.3 }));
    s.push(roof(slopeFaces(mw / 2 + 0.22, gz + md / 2 + 0.2, gz - md / 2 - 0.2, mh, mw / 2 - 0.12, gz + md / 2 - 0.1, gz - md / 2 + 0.1, y2), { rows: 1, cols: 6, centre: [0, (mh + y2) / 2, gz], curl: 0.12, seed: 8, paint: tiles }));
    for (const [x, z] of [[-0.3, -0.12], [0.3, -0.12], [-0.3, 0.12], [0.3, 0.12]]) s.push(part(box(0.05, y3 - y2, 0.05), CQ.pagodaDoor, { p: [x, (y2 + y3) / 2, gz + z] }, { amount: 0.4 }));
    s.push(part(box(0.68, 0.04, 0.05), CQ.pagodaDoor, { p: [0, y3 - 0.04, gz] }, { amount: 0.4 }));
    s.push(part(lathe([[0.001, 0.26], [0.05, 0.25], [0.07, 0.18], [0.09, 0.05], [0.11, 0]], 7), CQ.bronze, { p: [0, y2 + 0.08, gz] }, { amount: 0.4 }));
    const ux = 0.55, uzf = gz + 0.4, uzb = gz - 0.4, ury = y3 + 0.42;
    s.push(roof(hipFaces(ux, 0.18, uzf, uzb, y3, ury), { rows: 2, cols: 6, centre: [0, (y3 + ury) / 2, gz], curl: 0.16, ribs: 0.015, seed: 9, paint: tiles }));
    s.push(...ridges(ux, 0.18, uzf, uzb, y3, ury, { curl: 0.16, colour: CQ.mortar, r: 0.022, tip: 0.15, end: 0.14 }));
    // the side entrances, lower, each under its own small roof; the wall on from them
    for (const sx of [-1, 1]) {
      const cx = sx * 0.84;
      s.push(part(box(0.62, 0.55, 0.45), CQ.pagodaWall, { p: [cx, 0.275, gz] }, { amount: 0.4 }));
      s.push(part(new THREE.PlaneGeometry(0.24, 0.38), CQ.pagodaDark, { p: [cx, 0.19, gz + 0.228] }, { amount: 0.3 }));
      const g = roof(hipFaces(0.4, 0.12, gz + 0.36, gz - 0.36, 0.55, 0.85), { rows: 2, cols: 4, centre: [0, 0.7, gz], curl: 0.08, seed: 10 + sx, paint: tiles });
      g.translate(cx, 0, 0);
      s.push(g);
      s.push(part(box(1.2, 0.4, 0.12), CQ.pagodaWall, { p: [sx * 1.75, 0.2, gz] }, { amount: 0.4 }));
      s.push(part(box(1.28, 0.05, 0.18), CQ.pagodaTile[1], { p: [sx * 1.75, 0.425, gz] }, { amount: 0.4 }));
    }
    // the paved way, and a frangipani on each side of it: a short trunk forking into thick bare branches, a rosette of
    // long leaves at each tip and a white flower in it
    const way = new THREE.PlaneGeometry(0.5, gz - md / 2 - front - 0.18, 1, 3); way.rotateX(-Math.PI / 2);
    s.push(part(way, CQ.stoneGrey, { p: [0, 0.015, (gz - md / 2 + front + 0.18) / 2] }, { amount: 0.5 }));
    for (const [x, z, seed] of [[-1.25, 1.55, 1], [0.85, 1.75, 2]]) {
      const R = K.rng(1300 + seed);
      s.push(part(tube([[x, 0, z], [x + 0.02, 0.4, z]], 0.05, 5, 2), CQ.frangiBark, {}, { seed }));
      for (let i = 0; i < 3; i++) {
        const a = i * 2.09 + seed, r = R.range(0.26, 0.36), end: V3 = [x + Math.cos(a) * r, R.range(0.78, 0.92), z + Math.sin(a) * r];
        s.push(part(tube([[x + 0.02, 0.38, z], [x + Math.cos(a) * r * 0.5, end[1] - 0.2, z + Math.sin(a) * r * 0.5], end], 0.03, 4, 4), CQ.frangiBark, {}, { seed: seed + i }));
        for (let k = 0; k < 4; k++) {
          const g = leafGeo(0.3, 0.11, { seg: 2, fold: 0.3, droop: 0.3, tip: 0.6 });
          leaf.push(part(aim(g, 0.5 + R.range(-0.1, 0.15), k * 1.57 + i, [end[0], end[1] + 0.02, end[2]]), CQ.frangiLeaf, {}, { seed: seed * 10 + i * 4 + k, shade: 0.3 }));
        }
        s.push(part(new THREE.OctahedronGeometry(0.05, 0), CQ.frangiFlower, { p: [end[0], end[1] + 0.07, end[2]] }, { seed: i, amount: 0.3 }));
      }
    }
    return both(s, leaf);
  });

  /** a haystack (cây rơm): straw piled round a pole, bulging, with the pole's tip and a little straw hat on top */
  const haystack = (v: number) => proto('haystack' + v, () => {
    const g = lathe([[0.02, 0], [0.5, 0], [0.58, 0.22], [0.54, 0.5], [0.4, 0.8], [0.18, 1.02], [0.03, 1.08]], 7);
    const solid = [part(g, CQ.straw, {}, { jit: 0.035, seed: 800 + v, amount: 1.3 })];
    solid.push(part(cone(0.17, 0.14, 6), CQ.strawDark, { p: [0, 1.08, 0] }, { seed: v }));
    solid.push(part(cyl(0.018, 0.024, 0.32, 4), PAL.trunk, { p: [0, 1.2, 0] }));
    return both(solid, []);
  });

  /** a vegetable bed (luống rau): a raised bed of tilled soil with three rows of greens */
  const bed = (v: number) => proto('bed' + v, () => {
    const solid = [part(box(1.4, 0.12, 0.56), CQ.soil, { p: [0, 0.06, 0] }, { jit: 0.015, seed: 900 + v, amount: 1.2 })];
    const R = K.rng(910 + v);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) {
      const o = new THREE.OctahedronGeometry(0.095, 0); o.scale(1, v ? 1.4 : 0.9, 1);
      solid.push(part(o, pick(CQ.veg, v * 2 + r), { r: [0, R.range(0, 3), 0], p: [-0.5 + i * 0.333 + R.range(-0.03, 0.03), 0.15 + (v ? 0.03 : 0), -0.17 + r * 0.17] }, { jit: 0.012, seed: r * 9 + i, amount: 1.2 }));
    }
    return both(solid, []);
  });

  /** the well (giếng): a round brick kerb with dark water inside */
  const well = () => proto('well', () => {
    const g = new THREE.CircleGeometry(0.29, 8); g.rotateX(-Math.PI / 2);
    return both([part(cyl(0.38, 0.42, 0.4, 8), CQ.stone, { p: [0, 0.2, 0] }, { jit: 0.01, seed: 4, amount: 1.1 }), part(g, CQ.wellWater, { p: [0, 0.402, 0] }, { amount: 0.3 })], []);
  });

  /** the washing jetty (cầu ao): planks on four posts, pointing into the pond (+z) */
  const jetty = () => proto('jetty', () => {
    const solid = [part(box(0.5, 0.05, 1.3), CQ.wood, { p: [0, 0.12, 0.25] }, { amount: 0.7 })];
    for (const [x, z] of [[-0.2, -0.3], [0.2, -0.3], [-0.2, 0.8], [0.2, 0.8]]) solid.push(part(cyl(0.03, 0.03, 0.55, 4), PAL.trunk, { p: [x, -0.12, z] }));
    return both(solid, []);
  });

  const rock = (v: number) => proto('rock' + v, () => both([lp.rockGeo(950 + v)], []));

  /** a water buffalo grazing (con trâu), facing +x, with an egret on its back */
  const buffalo = () => proto('buffalo', () => {
    const solid: any[] = [], b = CQ.buffalo;
    solid.push(part(ball(0.5, 1), b, { s: [1.05, 0.5, 0.46], p: [0, 0.68, 0] }, { jit: 0.03, seed: 1 }));
    solid.push(part(ball(0.26, 1), b, { s: [1, 0.9, 0.9], p: [0.36, 0.78, 0] }, { jit: 0.02, seed: 2 }));
    solid.push(part(ball(0.17, 1), b, { s: [1.35, 0.85, 0.8], p: [0.68, 0.42, 0] }, { jit: 0.015, seed: 3 }));
    solid.push(part(ball(0.09, 0), CQ.buffaloDark, { s: [1, 0.8, 1.1], p: [0.88, 0.33, 0] }, { seed: 4 }));
    for (const sz of [-1, 1]) {
      solid.push(part(tube([[0.66, 0.52, sz * 0.07], [0.6, 0.62, sz * 0.24], [0.46, 0.62, sz * 0.32], [0.38, 0.55, sz * 0.27]], 0.026, 4, 6), CQ.horn, {}, { seed: 5 }));
      solid.push(part(ball(0.05, 0), b, { s: [0.6, 0.6, 1.4], p: [0.6, 0.47, sz * 0.15] }, { seed: 6 }));
    }
    for (const [x, z] of [[0.33, 0.15], [0.33, -0.15], [-0.36, 0.14], [-0.36, -0.14]]) {
      solid.push(part(cyl(0.055, 0.045, 0.46, 5), b, { p: [x, 0.23, z] }, { seed: x * 9 + z }));
      solid.push(part(cyl(0.05, 0.055, 0.05, 5), CQ.buffaloDark, { p: [x, 0.025, z] }));
    }
    solid.push(part(tube([[-0.5, 0.75, 0], [-0.56, 0.55, 0.02], [-0.55, 0.36, 0.03]], 0.014, 4, 4), b));
    const egret = egretGeo(false);
    egret.translate(-0.08, 0.92, 0.02);
    solid.push(egret);
    return both(solid, []);
  });

  /** an egret (cò trắng): standing (facing +x) or flying with its wings spread */
  function egretGeo(fly: boolean) {
    const parts: any[] = [], W = CQ.egret;
    if (!fly) {
      parts.push(part(ball(0.1, 0), W, { s: [1.5, 0.85, 0.8], r: [0, 0, 0.35], p: [0, 0.3, 0] }, { seed: 1, amount: 0.4 }));
      parts.push(part(tube([[0.1, 0.34, 0], [0.15, 0.44, 0], [0.11, 0.51, 0], [0.15, 0.57, 0]], 0.02, 4, 5), W, {}, { amount: 0.4 }));
      parts.push(part(ball(0.035, 0), W, { p: [0.16, 0.59, 0] }, { amount: 0.3 }));
      const bk = cone(0.012, 0.09, 4); bk.rotateZ(-Math.PI / 2);
      parts.push(part(bk, CQ.beak, { p: [0.23, 0.585, 0] }));
      for (const z of [-0.03, 0.03]) parts.push(part(cyl(0.008, 0.008, 0.24, 3), CQ.leg, { p: [0, 0.12, z] }));
      return merge(parts);
    }
    parts.push(part(ball(0.1, 0), W, { s: [1.8, 0.7, 0.7], p: [0, 0, 0] }, { seed: 2, amount: 0.4 }));
    parts.push(part(tube([[0.16, 0.0, 0], [0.22, 0.03, 0], [0.26, 0.0, 0]], 0.022, 4, 3), W, {}, { amount: 0.4 }));
    const bk = cone(0.012, 0.1, 4); bk.rotateZ(-Math.PI / 2);
    parts.push(part(bk, CQ.beak, { p: [0.33, 0.0, 0] }));
    parts.push(part(tube([[-0.16, 0, 0], [-0.32, -0.02, 0]], 0.007, 3, 2), CQ.leg));
    return merge(parts);
  }
  const egret = () => proto('egret', () => both([egretGeo(false)], []));
  const egretFly = (v: number) => proto('egretFly' + v, () => {
    const wings: any[] = [];
    for (const sz of [-1, 1]) {
      const g = leafGeo(0.46, 0.2, { seg: 3, fold: 0.1, droop: -0.12, tip: 0.5 });
      g.rotateY(sz * Math.PI / 2); g.rotateX(sz * (v ? 0.35 : -0.25));
      wings.push(part(g, CQ.egret, { p: [0.02, 0.02, 0] }, { amount: 0.4, shade: 0.3 }));
    }
    return both([egretGeo(true)], wings);
  });

  /** a scarecrow (bù nhìn) in a faded shirt and a conical hat (nón lá) */
  const scarecrow = () => proto('scarecrow', () => {
    const solid: any[] = [];
    solid.push(part(cyl(0.022, 0.028, 1.15, 4), PAL.trunk, { p: [0, 0.575, 0] }));
    solid.push(part(cyl(0.018, 0.018, 0.74, 4), PAL.trunk, { r: [0, 0, Math.PI / 2], p: [0, 0.92, 0] }));
    solid.push(part(box(0.62, 0.17, 0.12), CQ.shirt, { p: [0, 0.92, 0] }, { jit: 0.012, seed: 3 }));
    solid.push(part(box(0.3, 0.38, 0.13), CQ.shirt, { p: [0, 0.68, 0] }, { jit: 0.012, seed: 4 }));
    solid.push(part(ball(0.09, 1), CQ.straw, { p: [0, 1.08, 0] }, { seed: 5 }));
    solid.push(part(cone(0.27, 0.16, 10), CQ.hat, { p: [0, 1.2, 0] }, { amount: 0.5 }));
    return both(solid, []);
  });

  const protoOf = (p: Prop): Proto => {
    switch (p.kind) {
      case 'houseNorth': return houseNorth();
      case 'houseCentral': return houseCentral();
      case 'houseSouth': return houseSouth();
      case 'dinh': return dinh();
      case 'chua': return chua();
      case 'coconut': return coconut(p.v % 2);
      case 'kapok': return kapok();
      case 'nipa': return nipa(p.v % 2);
      case 'boat': return boat();
      case 'banyan': return banyan();
      case 'bamboo': return bamboo(p.v % 3);
      case 'banana': return banana(p.v % 2);
      case 'areca': return areca(p.v % 2);
      case 'fruit': return fruit(p.v % 2);
      case 'haystack': return haystack(p.v % 2);
      case 'bed': return bed(p.v % 2);
      case 'well': return well();
      case 'jetty': return jetty();
      case 'rock': return rock(p.v % 3);
      case 'buffalo': return buffalo();
      case 'egret': return egret();
      case 'egretFly': return egretFly(p.v % 2);
      case 'scarecrow': return scarecrow();
    }
  };

  /** the props baked into one geometry per cluster; the clusters of the outer ring cast no shadow */
  const clusters = once('cq-prop-clusters', () => [...groupBy(L.props, (p) => clusterOf(p.x, p.z))]);
  const cluster = (k: number, list: Prop[]) => once('cq-props:' + k, () => bake(list));
  /** the props whose prototypes are still to build, one prop per prototype (built ahead of the baking, a slice of
   *  time at a time: a house or the pagoda takes far longer than a bamboo clump) */
  const unbuilt = () => {
    const seen = new Set<string>(), out: Prop[] = [];
    for (const p of L.props) { const key = `${p.kind}:${p.v}`; if (!seen.has(key)) { seen.add(key); out.push(p); } }
    return out;
  };
  const PROTO_SLICE_MS = 12;

  // ------------------------------------------------------------------------------------------ the meshes
  // two material instances, shared by every mesh of the countryside (made per stage: a stage owns its materials)
  const mats = { solid: faceted({ smooth: true, roughness: 0.85, rim: 0.04 }), water: faceted({ smooth: true, roughness: 0.16, grain: 0, rim: 0 }) };
  /** a static mesh of the world: drawn in the given order, its matrix fixed */
  const make = (geo: any, mat: any, order: number, cast = false, name = '') => {
    const m = mesh(geo, mat, { cast });
    m.name = name;
    m.renderOrder = order;
    m.matrixAutoUpdate = false;
    m.updateMatrix();
    return m;
  };
  /** the pond, the river and the flooded plots, one geometry. A facet's tone says how deep the water is (pale over
   *  the shallows, deeper blue over the bed); every corner is lifted or lowered a hair (corners that meet move
   *  together), so the facets tilt a little and catch the light differently, as the reference's water does */
  const water = () => once('cq-water', () => {
    const { water: w, depth } = groundTris(), plots = paddies().water;
    const pos = new Float32Array(w.length + (plots ? plots.attributes.position.array.length : 0));
    pos.set(w);
    if (plots) pos.set(plots.attributes.position.array, w.length);
    for (let i = 1; i < pos.length; i += 3) pos[i] += (K.hash(Math.round(pos[i - 1] * 200), Math.round(pos[i + 1] * 200)) - 0.5) * 0.014;
    return facetLean(pos, (c: any, n: any, i: number) => {
      const d = i < depth.length ? depth[i] : 0.05;
      return tone(CQ.water[d < 0.07 ? 0 : d < 0.2 ? 1 : 2], c.x * 5.3 + c.z * 2.9, 0.5);
    }, true);
  });
  /** the props of some clusters (k: which share of the clusters, of `of`) */
  const propsPart = (k: number, of: number) => clusters.filter((_, i) => i % of === k).map(([key, list]) => make(cluster(key, list), mats.solid, DRAW.props, ringOf(key) < 2, 'cq-props'));

  const api = {
    /** the ground: the village land, the pond's basin and what shows of the plain */
    ground: () => [make(ground(), mats.solid, DRAW.ground, false, 'cq-ground')],
    /** the paddies (they only receive shadows: the rice is a low carpet) */
    paddies: () => paddies().rice.map((g: any) => make(g, mats.solid, DRAW.surface, false, 'cq-paddies')),
    /** the road, the water and the lotus on the pond */
    road: () => [make(road(), mats.solid, DRAW.surface, false, 'cq-road'), make(water(), mats.water, DRAW.surface, false, 'cq-water'), make(lotus(), mats.solid, DRAW.props, false, 'cq-lotus')],
    props: () => propsPart(0, 1),
    /** one prop's geometry at scale 1, unturned, standing on y = 0: what the props' meshes are baked from */
    prop: (p: Prop) => protoOf(p),
    /** the build in steps, each a slice of work with a break after it (garden.ts calls each step before it asks for
     *  the next); props: false leaves the props out */
    *steps(o: { props?: boolean } = {}): Generator<() => any[]> {
      yield () => (groundTris(), []);
      yield api.ground; yield api.paddies; yield api.road;
      if (o.props === false) return;
      const todo = unbuilt();
      // (at most one slice per prototype: each builds one at least, so the steps also end when taken all at once)
      for (let k = 0, n = todo.length; k < n && todo.length; k++) yield () => {
        const t0 = performance.now();
        while (todo.length && performance.now() - t0 < PROTO_SLICE_MS) protoOf(todo.shift()!);
        return [];
      };
      yield () => propsPart(0, 2);
      yield () => propsPart(1, 2);
    },
  };
  return api;
}

export type Countryside = ReturnType<typeof createCountryside>;
