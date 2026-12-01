// @ts-nocheck
// The reference style's tools (palette, tone, jitter, facet, merge, unfold, faceted, scatter, triangulate, upward,
// surface, flag and the prop builders), ported from docs/reference/low-poly-style.js. The code is the reference's own;
// only the wrapper changed: it takes THREE and K (the STAGE kit helpers) instead of reading globals, so it can be
// created after the kits are loaded.
export function createLowPoly(THREE: any, K: any) {
  const PAL = {
    seaDeep: '#1f6a80', sea: '#2e8f9c', seaShallow: '#63bfb4', foam: '#e6f5ea', river: '#59b9cc',
    sand: '#ecd3a0', bed: '#c9b99a', grass: '#a5bf66', meadow: '#86ad5c', forest: '#5d9160', pine: '#3f7d62', leaf: '#74a857', ochre: '#e0a646',
    rock: '#a3929b', rockDark: '#857a8c', snow: '#fffbf4', trunk: '#7d5e4e',
    cloud: '#fff8ef', cloudSide: '#f4e7de', cloudBase: '#c8c4dc',
    paper: '#fff6e4', ink: '#22303c', accent: '#e9684a',
    skyTop: '#66a9cf', skyPale: '#f7ead9', haze: '#f8dcc0', sun: '#ffcf99',
  };
  // One tone for one facet: the family colour, nudged a little in hue, saturation and lightness by a hash of where the
  // facet sits. That small disagreement between neighbours is what makes a surface read as cut paper instead of plastic.
  const _hsl = {};
  function tone(hex, key, amount = 1) {
    const c = new THREE.Color(hex); c.getHSL(_hsl);
    return c.setHSL(_hsl.h + (K.hash(key, 1.3) - 0.5) * 0.03 * amount, K.clamp(_hsl.s * (1 + (K.hash(key, 7.7) - 0.5) * 0.22 * amount)), K.clamp(_hsl.l * (1 + (K.hash(key, 13.1) - 0.5) * 0.15 * amount)));
  }

  // ---------------------------------------------------------------- facet tools (work on any geometry)
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _n = new THREE.Vector3(), _m = new THREE.Vector3();
  const vkey = (p, i) => Math.round(p.getX(i) * 500) + ',' + Math.round(p.getY(i) * 500) + ',' + Math.round(p.getZ(i) * 500);

  // jitter(): push every corner a little off its perfect place, so a primitive stops looking like a primitive.
  // Corners that share a position move together, so the shape stays closed.
  function jitter(geo, amount, seed = 1) {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const k = Math.round(p.getX(i) * 500) * 0.731 + Math.round(p.getY(i) * 500) * 1.913 + Math.round(p.getZ(i) * 500) * 3.377 + seed * 17.17;
      p.setXYZ(i, p.getX(i) + (K.hash(k, 1) - 0.5) * 2 * amount, p.getY(i) + (K.hash(k, 2) - 0.5) * 2 * amount, p.getZ(i) + (K.hash(k, 3) - 0.5) * 2 * amount);
    }
    return geo;
  }
  // facet(): split any mesh into separate flat triangles and give each of them ONE colour.
  // paint(centroid, normal, index) returns a THREE.Color (use tone()). The result carries position, normal, color and
  // aCen (the triangle's centre, the same on its three corners, for per-facet effects in shaders).
  function facet(src, paint) {
    const g = src.index ? src.toNonIndexed() : src, p = g.attributes.position, pos = [], col = [], nor = [], cen = [];
    for (let i = 0; i < p.count; i += 3) {
      _a.fromBufferAttribute(p, i); _b.fromBufferAttribute(p, i + 1); _c.fromBufferAttribute(p, i + 2);
      _n.subVectors(_b, _a).cross(_m.subVectors(_c, _a));
      if (_n.length() < 1e-6) continue;                       // a triangle that collapsed to a line: drop it
      _n.normalize(); _m.copy(_a).add(_b).add(_c).divideScalar(3);
      const k = paint(_m, _n, i / 3);
      for (const v of [_a, _b, _c]) { pos.push(v.x, v.y, v.z); col.push(k.r, k.g, k.b); nor.push(_n.x, _n.y, _n.z); cen.push(_m.x, _m.y, _m.z); }
    }
    const out = new THREE.BufferGeometry();
    for (const [name, arr] of [['position', pos], ['color', col], ['normal', nor], ['aCen', cen]]) out.setAttribute(name, new THREE.Float32BufferAttribute(arr, 3));
    return out;
  }
  // ---------------------------------------------------------------- realistic tools (the smooth counterparts of jitter and facet)
  // vnoise(): smooth 3D value noise, 0..1, the same for the same place (so corners that share a position agree)
  const _lat = (x, y, z) => K.hash(x * 1.31 + y * 57.7, y * 0.73 + z * 113.3, z * 1.91 + x * 29.9);
  function vnoise(x, y, z) {
    const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
    let fx = x - ix, fy = y - iy, fz = z - iz;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
    const l = (a, b, t) => a + (b - a) * t;
    return l(l(l(_lat(ix, iy, iz), _lat(ix + 1, iy, iz), fx), l(_lat(ix, iy + 1, iz), _lat(ix + 1, iy + 1, iz), fx), fy),
      l(l(_lat(ix, iy, iz + 1), _lat(ix + 1, iy, iz + 1), fx), l(_lat(ix, iy + 1, iz + 1), _lat(ix + 1, iy + 1, iz + 1), fx), fy), fz);
  }
  // lump(): jitter()'s counterpart for dense meshes. Instead of moving each corner on its own (which crumples a fine
  // mesh), it pushes the surface in and out with broad, soft swellings about as large as the shape itself, plus a
  // little finer unevenness: the irregularity of a grown or hand-made thing.
  function lump(geo, amount, seed = 1) {
    geo.computeBoundingSphere();
    const p = geo.attributes.position, f = 1.3 / Math.max(geo.boundingSphere.radius, 1e-4), o = seed * 13.7, a = amount * 1.6;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), X = x * f + o, Y = y * f + o * 0.61, Z = z * f + o * 0.37;
      const d = (k) => ((vnoise(X + k, Y + k * 1.7, Z + k * 2.3) - 0.5) * 2 + (vnoise(X * 3.1 + k, Y * 3.1 - k, Z * 3.1 + k * 0.5) - 0.5) * 0.7) * a;
      p.setXYZ(i, x + d(0), y + d(19.3), z + d(41.9));
    }
    return geo;
  }
  // smooth(): facet()'s counterpart. The surface is shaded round: every corner gets the average normal of the
  // triangles that meet there, except across an edge sharper than `crease` (radians), which stays an edge (the rim
  // of a pot, the side of a box). paint(position, normal, index) gives the colour of a corner, so colour changes
  // softly over the surface. Carries the same attributes as facet(), so the two can be merged into one mesh.
  function smooth(src, paint, crease = 0.87) {
    const g = src.index ? src.toNonIndexed() : src, p = g.attributes.position, tris = [], at = new Map(), cosC = Math.cos(crease);
    const key = (v) => Math.round(v.x * 2e4) + ',' + Math.round(v.y * 2e4) + ',' + Math.round(v.z * 2e4);
    for (let i = 0; i < p.count; i += 3) {
      const a = new THREE.Vector3().fromBufferAttribute(p, i), b = new THREE.Vector3().fromBufferAttribute(p, i + 1), c = new THREE.Vector3().fromBufferAttribute(p, i + 2);
      const fn = new THREE.Vector3().subVectors(b, a).cross(_m.subVectors(c, a));
      if (fn.length() < 1e-9) continue;                       // a triangle that collapsed to a line: drop it
      const t = { v: [a, b, c], k: [key(a), key(b), key(c)], fn, un: fn.clone().normalize() };
      for (const k of t.k) { const l = at.get(k); if (l) l.push(t); else at.set(k, [t]); }
      tris.push(t);
    }
    const pos = [], col = [], nor = [], cen = [];
    tris.forEach((t, i) => {
      _m.copy(t.v[0]).add(t.v[1]).add(t.v[2]).divideScalar(3);
      const cx = _m.x, cy = _m.y, cz = _m.z;
      for (let e = 0; e < 3; e++) {
        _n.set(0, 0, 0);
        for (const u of at.get(t.k[e])) if (u.un.dot(t.un) >= cosC) _n.add(u.fn);   // weighted by area
        _n.normalize();
        const v = t.v[e], k = paint(v, _n, i);
        pos.push(v.x, v.y, v.z); col.push(k.r, k.g, k.b); nor.push(_n.x, _n.y, _n.z); cen.push(cx, cy, cz);
      }
    });
    const out = new THREE.BufferGeometry();
    for (const [name, arr] of [['position', pos], ['color', col], ['normal', nor], ['aCen', cen]]) out.setAttribute(name, new THREE.Float32BufferAttribute(arr, 3));
    return out;
  }
  // merge(): several faceted geometries into one (core three.js has no merge helper)
  function merge(list) {
    const out = new THREE.BufferGeometry();
    for (const name of Object.keys(list[0].attributes)) {
      const size = list[0].attributes[name].itemSize, arr = new Float32Array(list.reduce((s, g) => s + g.attributes[name].array.length, 0));
      let o = 0; for (const g of list) { arr.set(g.attributes[name].array, o); o += g.attributes[name].array.length; }
      out.setAttribute(name, new THREE.BufferAttribute(arr, size));
    }
    return out;
  }
  // unfold(): give every triangle a birth time and a hinge, so the mesh can grow facet by facet. The order spreads
  // from the triangle nearest `from` across shared edges at `speed` units per second, and each triangle hinges on the
  // edge it shares with the neighbour that woke it. Parts that are not connected start when the front would reach them.
  // Give `duration` instead of `speed` to say how long the whole mesh takes. Use it with faceted({ unfold: true }).
  function unfold(geo, { from = [0, 0, 0], speed = 3, duration = 0, start = 0 } = {}) {
    const p = geo.attributes.position, cen = geo.attributes.aCen, n = p.count / 3, edges = new Map(), nb = Array.from({ length: n }, () => []);
    for (let f = 0; f < n; f++) for (let e = 0; e < 3; e++) {
      const k0 = vkey(p, f * 3 + e), k1 = vkey(p, f * 3 + (e + 1) % 3), k = k0 < k1 ? k0 + '|' + k1 : k1 + '|' + k0, o = edges.get(k);
      if (o) { nb[f].push([o.f, e, o.e]); nb[o.f].push([f, o.e, e]); } else edges.set(k, { f, e });
    }
    const born = new Float32Array(n).fill(Infinity), hinge = new Int8Array(n), seen = new Uint8Array(n);
    const dist = (f, x, y, z) => Math.hypot(cen.getX(f * 3) - x, cen.getY(f * 3) - y, cen.getZ(f * 3) - z);
    for (let k = 0; k < n; k++) {
      let f = -1, best = Infinity;
      for (let i = 0; i < n; i++) if (!seen[i] && born[i] < best) { best = born[i]; f = i; }
      if (f < 0) {                                            // a new island: start at its triangle nearest the origin of growth
        for (let i = 0; i < n; i++) if (!seen[i]) { const d = dist(i, from[0], from[1], from[2]); if (d < best) { best = d; f = i; } }
        born[f] = best / speed;
      }
      seen[f] = 1;
      for (const [g, , eg] of nb[f]) { const t = born[f] + dist(g, cen.getX(f * 3), cen.getY(f * 3), cen.getZ(f * 3)) / speed; if (!seen[g] && t < born[g]) { born[g] = t; hinge[g] = eg; } }
    }
    const last = Math.max(...born), pace = duration ? duration / last : 1;
    const A = new Float32Array(n * 9), B = new Float32Array(n * 9), bt = new Float32Array(n * 3);
    for (let f = 0; f < n; f++) {
      // hinge from corner e+1 to corner e: with this direction a positive angle folds the triangle INTO the shape
      _a.fromBufferAttribute(p, f * 3 + (hinge[f] + 1) % 3); _b.fromBufferAttribute(p, f * 3 + hinge[f]);
      for (let v = 0; v < 3; v++) { _a.toArray(A, f * 9 + v * 3); _b.toArray(B, f * 9 + v * 3); bt[f * 3 + v] = start + born[f] * pace + K.hash(f, 3.1) * 0.04; }
    }
    geo.setAttribute('aHingeA', new THREE.BufferAttribute(A, 3)); geo.setAttribute('aHingeB', new THREE.BufferAttribute(B, 3)); geo.setAttribute('aBorn', new THREE.BufferAttribute(bt, 1));
    return geo;
  }

  // faceted(): the one material of the style. Flat-shaded, coloured per facet, matte. Options switch on the motions:
  //   unfold: true   triangles swing open on their hinges at their birth time (geometry from unfold()), with a small overshoot
  //   wave: 0.06     the surface heaves like water (amplitude in world units), so its facets keep catching the light
  //   tint: '...'    GLSL run per corner after the facet colour is set (vColor), for travelling flashes and the like
  //   smooth: true   round shading from the geometry's own normals (geometry from smooth()) with a fine surface grain;
  //                  grain: 0..n scales the grain, rim: 0..1 the soft light at grazing angles
  //   glow: 0.2      adds a share of the facet's own colour as light, for things that are bright in shadow (cloud, droplets)
  // All of them read one shared clock, so update(t) only has to set clock.value.
  const clock = { value: 0 };
  const WAVE = 'float seaWave(vec2 p, float t){ return sin(p.x * 1.25 + t * 1.35) * cos(p.y * 1.05 - t * 1.1) * 0.6 + sin(p.x * 2.7 - p.y * 2.2 + t * 2.3) * 0.4; }\n';
  // surfaceDetail(): what a real surface has and a flat colour lacks, made in the shader from the place on the model
  // (no texture files): a fine grain that mottles the colour, roughens the highlight unevenly and dents the surface
  // a little, and a soft rim of scattered light at grazing angles (skin, leaves, clay). The grain fades out before
  // it gets smaller than a pixel, so far things do not shimmer.
  const GRAIN = `varying vec3 vRealPos;
    float rHash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float rNoise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(mix(rHash(i), rHash(i + vec3(1, 0, 0)), f.x), mix(rHash(i + vec3(0, 1, 0)), rHash(i + vec3(1, 1, 0)), f.x), f.y),
                 mix(mix(rHash(i + vec3(0, 0, 1)), rHash(i + vec3(1, 0, 1)), f.x), mix(rHash(i + vec3(0, 1, 1)), rHash(i + vec3(1, 1, 1)), f.x), f.y), f.z); }\n`;
  // settings.grain: false on a software renderer (stage-host.ts), which cannot afford the grain on every pixel
  const settings = { grain: true };
  function surfaceDetail(sh, grain, rim) {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRealPos;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRealPos = position;');
    let f = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + GRAIN);
    f = f.replace('#include <color_fragment>', `#include <color_fragment>
      vec3 rp = vRealPos * 210.0;
      float rFade = (1.0 - smoothstep(0.3, 1.1, length(fwidth(rp)))) * ${grain.toFixed(3)};
      float rGrain = rFade > 0.0 ? (rNoise(rp) - 0.5) * rFade : 0.0;
      diffuseColor.rgb *= 1.0 + rGrain * 0.1;`);
    f = f.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor * (1.0 - rGrain * 0.4), 0.04, 1.0);');
    f = f.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx);
        float det = dot(sx, r1), h = rGrain * 0.0006;
        normal = normalize(abs(det) * normal - sign(det) * (dFdx(h) * r1 + dFdy(h) * r2)); }`);
    if (rim) f = f.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0) * ${rim.toFixed(3)};`);
    sh.fragmentShader = f;
  }
  function faceted(o = {}) {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: !o.smooth, roughness: o.roughness == null ? 0.9 : o.roughness, metalness: 0, side: o.unfold ? THREE.DoubleSide : THREE.FrontSide });
    const uniforms = Object.assign({ uTime: clock, uFold: { value: o.fold || 0.38 } }, o.uniforms || {});
    const patch = (sh, colour) => {
      Object.assign(sh.uniforms, uniforms);
      let head = 'uniform float uTime, uFold; attribute vec3 aCen;\n' + (o.head || ''), body = '';
      if (o.wave) { head += WAVE; body += `transformed.y += seaWave(transformed.xz, uTime) * ${o.wave.toFixed(4)};\n`; }
      if (o.unfold) {
        head += 'attribute vec3 aHingeA, aHingeB; attribute float aBorn;\n';
        body += `float fu = clamp((uTime - aBorn) / uFold, 0.0, 1.0);
          float fopen = 1.0 - pow(1.0 - fu, 3.0) + 0.3 * sin(fu * 3.14159) * fu * fu;      // 0 folded, 1 flat, a little past 1 on the way
          float fang = (1.0 - fopen) * 2.4;
          vec3 fax = normalize(aHingeB - aHingeA), frel = transformed - aHingeA;
          frel = frel * cos(fang) + cross(fax, frel) * sin(fang) + fax * dot(fax, frel) * (1.0 - cos(fang));
          transformed = mix(0.5 * (aHingeA + aHingeB), aHingeA + frel, smoothstep(0.0, 0.45, fu));   // it also grows out of its hinge\n`;
      }
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + head).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + body);
      if (colour && o.tint) sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n' + o.tint);
    };
    const id = JSON.stringify([o.wave, o.unfold, o.tint, o.head, o.glow, o.smooth, o.grain, o.rim]);
    m.onBeforeCompile = (sh) => {
      patch(sh, true);
      if (o.smooth && settings.grain) surfaceDetail(sh, o.grain == null ? 1 : o.grain, o.rim == null ? 0.07 : o.rim);
      if (o.glow) sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * ${o.glow.toFixed(3)};`);   // lit from inside a little, like cloud or thin paper
    };
    m.customProgramCacheKey = () => 'facet' + id + (o.smooth && settings.grain ? 'g' : '');
    if (o.unfold || o.wave) {                                   // shadows have to follow the moving triangles too
      m.depth = new THREE.MeshDepthMaterial({ side: m.side });
      m.depth.onBeforeCompile = (sh) => patch(sh, false); m.depth.customProgramCacheKey = () => 'facetDepth' + id;
    }
    return m;
  }
  const mesh = (geo, mat, o = {}) => { const m = new THREE.Mesh(geo, mat); m.castShadow = o.cast !== false; m.receiveShadow = true; if (mat.depth) m.customDepthMaterial = mat.depth; return m; };

  // ---------------------------------------------------------------- ground tools: scattered points and a triangulation
  // Low-poly ground looks best when its triangles are irregular and get larger with distance. scatter() drops one
  // point in every cell of a quadtree whose cells are as large as spacing(x, z) allows; triangulate() (Delaunay,
  // Bowyer-Watson) turns any set of [x, z] points into triangles.
  function scatter([x0, z0, x1, z1], spacing, seed, root = 11) {
    const r = K.rng(seed), out = [];
    const cell = (x, z, s) => { if (s > spacing(x + s / 2, z + s / 2)) { const h = s / 2; cell(x, z, h); cell(x + h, z, h); cell(x, z + h, h); cell(x + h, z + h, h); } else out.push([x + s * r.range(0.15, 0.85), z + s * r.range(0.15, 0.85)]); };
    for (let x = x0; x < x1; x += root) for (let z = z0; z < z1; z += root) cell(x, z, root);
    return out;
  }
  function triangulate(pts) {
    const n = pts.length, P = pts.concat([[-4e3, -4e3], [4e3, -4e3], [0, 4e3]]);
    const circ = (a, b, c) => {
      const [ax, ay] = P[a], [bx, by] = P[b], [cx, cy] = P[c], d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
      const x = ((ax * ax + ay * ay) * (by - cy) + (bx * bx + by * by) * (cy - ay) + (cx * cx + cy * cy) * (ay - by)) / d, y = ((ax * ax + ay * ay) * (cx - bx) + (bx * bx + by * by) * (ax - cx) + (cx * cx + cy * cy) * (bx - ax)) / d;
      return { a, b, c, x, y, r2: (ax - x) * (ax - x) + (ay - y) * (ay - y) };
    };
    let open = [circ(n, n + 1, n + 2)]; const done = [];
    for (const i of pts.map((_, k) => k).sort((u, v) => P[u][0] - P[v][0])) {     // sweep left to right
      const [px, py] = P[i], edge = new Map(), keep = [];
      for (const t of open) {
        const dx = px - t.x, dy = py - t.y;
        if (dx > 0 && dx * dx > t.r2) { done.push(t); continue; }                 // no later point can reach it
        if (dx * dx + dy * dy >= t.r2) { keep.push(t); continue; }
        for (const [u, v] of [[t.a, t.b], [t.b, t.c], [t.c, t.a]]) { const k = u < v ? u * 1e6 + v : v * 1e6 + u; if (edge.has(k)) edge.delete(k); else edge.set(k, [u, v]); }
      }
      open = keep; for (const [u, v] of edge.values()) open.push(circ(u, v, i));
    }
    return done.concat(open).filter((t) => t.a < n && t.b < n && t.c < n).map((t) => [t.a, t.b, t.c]);
  }
  // upward(): a list of triangles [[x, y, z] x 3] -> geometry with every triangle turned to face up, ready for facet()
  function upward(tris) {
    const pos = [];
    for (const [a, b, c] of tris) { const up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]); pos.push(...a, ...(up < 0 ? c : b), ...(up < 0 ? b : c)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    return g;
  }
  // surface(): points [x, z] (or [x, z, y] to pin a height) + a height function -> a triangulated piece of ground
  const surface = (pts, height) => upward(triangulate(pts).map((tri) => tri.map((i) => [pts[i][0], pts[i][2] == null ? height(pts[i][0], pts[i][1]) : pts[i][2], pts[i][1]])));

  // ---------------------------------------------------------------- props: every shape is a jittered primitive, cut flat where it helps
  function rockGeo(seed) {
    const g = jitter(new THREE.IcosahedronGeometry(0.5, 1), 0.11, seed); g.scale(1.15, 0.72, 0.9);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < -0.12) p.setY(i, -0.12);
    return facet(g, (c, n) => tone(n.y > 0.55 ? PAL.rock : PAL.rockDark, c.x * 31 + c.y * 17 + c.z * 7 + seed));
  }
  function pineGeo(seed, slim = 1) {                            // three tilted cones on a stub, lighter toward the tip
    const r = K.rng(seed), parts = [];
    const trunk = new THREE.CylinderGeometry(0.04, 0.06, 0.26, 5); trunk.translate(0, 0.13, 0);
    parts.push(facet(trunk, (c) => tone(PAL.trunk, c.x * 9 + c.z * 5 + c.y)));
    [[0.33, 0.46, 0.2], [0.25, 0.42, 0.5], [0.165, 0.4, 0.78]].forEach(([rad, h, y], i) => {
      const g = jitter(new THREE.ConeGeometry(rad * slim, h, 6, 1), 0.022, seed + i);
      g.rotateZ(r.range(-0.07, 0.07)); g.rotateY(r.range(0, 6.28)); g.translate(r.range(-0.015, 0.015), y + h / 2, r.range(-0.015, 0.015));
      parts.push(facet(g, (c, n) => tone(PAL.pine, c.x * 13 + c.y * 7 + c.z * 3 + seed, 1).multiplyScalar(n.y < -0.5 ? 0.6 : 1 + i * 0.1)));
    });
    return merge(parts);
  }
  function treeGeo(seed, colour) {                              // a round crown: two jittered balls on a stick
    const parts = [], trunk = new THREE.CylinderGeometry(0.035, 0.055, 0.42, 5); trunk.translate(0, 0.21, 0);
    parts.push(facet(trunk, (c) => tone(PAL.trunk, c.x * 9 + c.z * 5 + c.y)));
    [[0, 0.68, 0, 0.36], [0.2, 0.52, 0.08, 0.22]].forEach(([x, y, z, rad], i) => {
      const g = jitter(new THREE.IcosahedronGeometry(rad, 1), rad * 0.16, seed + i * 3); g.scale(1, 0.92, 1); g.translate(x, y, z);
      parts.push(facet(g, (c, n) => tone(colour, c.x * 13 + c.y * 7 + c.z * 3 + seed, 1.2).multiplyScalar(0.92 + 0.14 * n.y)));
    });
    return merge(parts);
  }
  // A cloud: overlapping jittered balls, all cut flat at the same base height. puffs = [[x, y, z, radius], ...]
  function cloudGeo(puffs, seed) {
    return merge(puffs.map(([x, y, z, rad], i) => {
      const g = jitter(new THREE.IcosahedronGeometry(rad, 1), rad * 0.12, seed + i * 5); g.scale(1, 0.86, 0.92); g.translate(x, y, z);
      const p = g.attributes.position, base = -0.012 * i; for (let k = 0; k < p.count; k++) if (p.getY(k) < base) p.setY(k, base);   // a hair apart, so the flat bases never fight
      return facet(g, (c, n) => tone(n.y < -0.5 ? PAL.cloudBase : n.y > 0.3 ? PAL.cloud : PAL.cloudSide, c.x * 11 + c.y * 5 + c.z * 3 + seed + i, 0.55));
    }));
  }
  function dropGeo(w, h) { const g = new THREE.OctahedronGeometry(1, 0); g.scale(w, h, w); return facet(g, () => new THREE.Color(1, 1, 1)); }   // a cut-gem droplet
  function boatGeo() {                                          // a folded paper boat
    const P = { bow: [0.36, 0.13, 0], stern: [-0.36, 0.13, 0], l: [0, 0.11, 0.12], r: [0, 0.11, -0.12], keel: [0, -0.05, 0], mast: [0.02, 0.56, 0], s0: [-0.2, 0.14, 0], s1: [0.22, 0.14, 0] };
    const tris = [['bow', 'l', 'keel'], ['l', 'stern', 'keel'], ['stern', 'r', 'keel'], ['r', 'bow', 'keel'], ['bow', 'stern', 'l'], ['bow', 'r', 'stern'], ['s0', 's1', 'mast'], ['s1', 's0', 'mast']];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tris.flatMap((t) => t.flatMap((k) => P[k])), 3));
    return facet(g, (c, n, i) => tone(i >= 6 ? PAL.accent : PAL.paper, i, 0.6));
  }

  // A paper flag on a pin: the label that sits in the world. The numeral is in the accent colour, the word in ink.
  // side = 1 hangs the flag to the right of the pin, -1 to the left. Returns { group, pole, board, width }.
  function flag(num, word, { height = 1.25, side = 1 } = {}) {
    const FONT = '700 150px "Oswald"', PXH = 250, BH = 0.64, u = BH / PXH, gap = 34, pad = 50, notch = 70;
    const meas = document.createElement('canvas').getContext('2d'); meas.font = FONT; meas.letterSpacing = '7px';
    const wn = meas.measureText(String(num)).width, ww = meas.measureText(word).width, W = Math.ceil(pad + wn + gap + ww + pad + notch);
    const x0 = side > 0 ? pad : notch + pad;                    // the swallow-tail is on the free end
    const tex = K.canvasTex(W, PXH, (ctx) => {
      ctx.fillStyle = PAL.paper; ctx.fillRect(0, 0, W, PXH);
      ctx.font = FONT; ctx.letterSpacing = '7px'; ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = PAL.accent; ctx.fillText(String(num), x0, PXH / 2 + 60);
      ctx.fillStyle = PAL.ink; ctx.fillText(word, x0 + wn + gap, PXH / 2 + 60);
    });
    const w = W * u, s = new THREE.Shape();
    s.moveTo(0, 0); s.lineTo(w, 0); s.lineTo(w - notch * u, BH / 2); s.lineTo(w, BH); s.lineTo(0, BH); s.closePath();
    const sg = new THREE.ShapeGeometry(s), uv = sg.attributes.uv, sp = sg.attributes.position;
    for (let i = 0; i < sp.count; i++) { const fx = sp.getX(i) / w; uv.setXY(i, side > 0 ? fx : 1 - fx, sp.getY(i) / BH); if (side < 0) sp.setX(i, -sp.getX(i)); }
    if (side < 0) sg.index.array.reverse();
    const board = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: 0.3, roughness: 0.95, side: THREE.DoubleSide }));
    board.position.set(0, height - BH - 0.05, 0.03); board.castShadow = true; board.receiveShadow = true;
    const pg = new THREE.CylinderGeometry(0.02, 0.02, height, 5); pg.translate(0, height / 2, 0);
    const pole = new THREE.Group(), pin = mesh(facet(pg, () => new THREE.Color(PAL.ink)), faceted({ roughness: 0.6 }));
    const head = mesh(facet(new THREE.IcosahedronGeometry(0.075, 0), (c, n, i) => tone(PAL.accent, i, 0.7)), faceted({ roughness: 0.5 })); head.position.y = height + 0.04;
    pole.add(pin, head, board);
    const group = new THREE.Group(); group.add(pole);
    // pop(t, t0): the pin shoots up out of the ground with a bounce, then the paper swings round it and settles
    const pop = (t, t0) => {
      const a = K.spring(t - t0, 2.6, 0.38), b = K.spring(t - t0 - 0.14, 2.1, 0.42);
      group.visible = t > t0; pole.scale.set(1, Math.max(0.001, a), 1);
      board.rotation.y = side * (1 - b) * -1.9; board.scale.set(Math.max(0.001, K.seg(t, t0 + 0.12, t0 + 0.34, K.ease.out)), 1, 1);
    };
    // fold(t, t0): the way back, quicker and without the bounce: the paper swings shut, then the pin sinks away
    const fold = (t, t0) => {
      const b = K.seg(t, t0, t0 + 0.3, K.ease.inOut), a = 1 - K.seg(t, t0 + 0.16, t0 + 0.5, K.ease.in);
      group.visible = a > 0.002; pole.scale.set(1, Math.max(0.001, a), 1);
      board.rotation.y = side * b * -1.9; board.scale.set(Math.max(0.001, 1 - b), 1, 1);
    };
    return { group, pop, fold };
  }
  return { PAL, settings, tone, jitter, facet, vnoise, lump, smooth, merge, unfold, faceted, mesh, clock, scatter, triangulate, upward, surface, rockGeo, pineGeo, treeGeo, cloudGeo, dropGeo, boatGeo, flag };
}
