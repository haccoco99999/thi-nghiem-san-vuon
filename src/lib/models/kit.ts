// The modelling kit shared by every model: one place for the extra colours, the cached materials and the small
// geometry helpers. Models are built from finely divided primitives, swollen a little out of true (lump), shaded
// round with colour that drifts softly over the surface (smooth, lowpoly.ts), merged, and given a material with a
// fine grain. Units: the lab table is 2.6 x 1.5 with its top at y = TABLE_Y.

export const TABLE_Y = 0.8;

export type V3 = [number, number, number];
export type Xf = { p?: V3; r?: V3; s?: number | V3 };
export type PartOpts = { jit?: number; seed?: number; amount?: number; shade?: number; crease?: number };

/** distant: for things seen only from far away (the countryside): the callers' own coarse counts and exact sizes are
 *  kept, so the draw budget and the room the layout keeps clear still hold; only the shading is round */
export function createModelKit(kits: any, opt: { distant?: boolean } = {}) {
  const far = !!opt.distant;
  const { THREE, K, lp } = kits;
  const { PAL, tone, facet, merge, faceted, mesh, jitter, lump, smooth, vnoise } = lp;

  // colours added for the experiments, each a soft one in the palette's family
  const COL = {
    ...PAL,
    clay: '#cf8a5c', clayDark: '#a8653f', soil: '#866250', soilDry: '#a98a6c', soilWet: '#5e4536', gravel: '#c4bab2',
    white: '#f7f2ea', fur: '#f3eee6', pink: '#eaa39b', skin: '#f1b9a8', skinDark: '#d98f86', hoof: '#6b5650',
    chick: '#f3cd5c', beak: '#e39a3e', metal: '#a7b2ba', black: '#353b42', paperDark: '#e9dcc4',
    o: '#e9684a', c: '#3e4a55', water: '#5aa9d6', mineral: '#d9a441', root: '#efe3c8', rootOld: '#a88a62',
    tomato: '#e0533d', tomatoGreen: '#8fb35a', petal: '#f2c84b', anther: '#e8a93a', jelly: '#e9c46a',
    yellowLeaf: '#d8c35a', brownLeaf: '#a07a4e', paleLeaf: '#b9cf86',
    sweetPotato: '#b45a6c', potato: '#d1ad73', kalanchoe: '#6e9f5c', bean: '#8bb04a',
    wing: '#eea15a', wingDark: '#7a4a3a', pinkFlower: '#ee9fb3', violet: '#b9a4d8', cell: '#f6d6c8', sperm: '#cfe3f2',
    dusk: '#8c7bb5',
  } as const;

  const mats = new Map<string, any>();
  /** cached materials: 'solid' (the style's one material), 'glow' (lit a little from inside), 'leaf' (two-sided),
   *  'shiny' (glazed, plastic), 'metal' (steel: it mirrors the sky, so it reads as metal rather than grey paint) */
  const mat = (kind = 'solid') => {
    let m = mats.get(kind);
    if (m) return m;
    if (kind === 'glow') m = faceted({ smooth: true, roughness: 0.8, glow: 0.28 });
    else if (kind === 'bright') m = faceted({ smooth: true, roughness: 0.8, glow: 0.7 });
    else if (kind === 'leaf') { m = faceted({ smooth: true, roughness: 0.58, grain: 0.6, rim: 0.12 }); m.side = THREE.DoubleSide; }
    else if (kind === 'shiny') m = faceted({ smooth: true, roughness: 0.3, grain: 0.35, rim: 0 });
    else if (kind === 'metal') { m = faceted({ smooth: true, roughness: 0.28, grain: 0.5, rim: 0 }); m.metalness = 0.85; }
    else m = faceted({ smooth: true, roughness: 0.78 });
    mats.set(kind, m);
    return m;
  };
  /** see-through, still faceted and coloured per facet (a ghost of a solid part) */
  const ghostMat = (opacity = 0.3) => {
    const key = 'ghost' + opacity;
    let m = mats.get(key);
    if (!m) {
      m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });
      mats.set(key, m);
    }
    return m;
  };
  /** clear plastic or glass: a faint tint, a sharp highlight */
  const glassMat = (opacity = 0.18, color = '#eef7f6') => {
    const key = 'glass' + opacity + color;
    let m = mats.get(key);
    if (!m) {
      m = new THREE.MeshStandardMaterial({ color, roughness: 0.08, metalness: 0, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });
      mats.set(key, m);
    }
    return m;
  };

  /** transform a geometry in place: scale, then rotate (x, y, z), then move */
  const xf = (g: any, t: Xf = {}) => {
    if (t.s != null) { const s = typeof t.s === 'number' ? [t.s, t.s, t.s] : t.s; g.scale(s[0], s[1], s[2]); }
    if (t.r) { if (t.r[0]) g.rotateX(t.r[0]); if (t.r[1]) g.rotateY(t.r[1]); if (t.r[2]) g.rotateZ(t.r[2]); }
    if (t.p) g.translate(t.p[0], t.p[1], t.p[2]);
    return g;
  };
  const bases = new Map<string, any>(), _col = new THREE.Color();
  const base = (hex: string) => { let c = bases.get(hex); if (!c) bases.set(hex, (c = new THREE.Color(hex))); return c; };
  /** a part: geometry + colour family (or paint(position, normal) returning a colour) + transform. The colour drifts
   *  softly in lightness and warmth over the surface (amount), and darkens underneath (shade) */
  const part = (g: any, hex: string | ((c: any, n: any) => string), t: Xf = {}, o: PartOpts = {}) => {
    const seed = o.seed ?? 1, amount = o.amount ?? 1, off = (seed % 97) * 3.7;
    if (o.jit) (far ? jitter : lump)(g, o.jit, seed);
    xf(g, t);
    return smooth(g, (c: any, n: any) => {
      const broad = vnoise(c.x * 14 + off, c.y * 14 - off, c.z * 14 + off * 0.5) - 0.5, fine = vnoise(c.x * 55 - off, c.y * 55 + off, c.z * 55) - 0.5;
      const l = 1 + (broad * 0.16 + fine * 0.07) * amount, w = broad * 0.05 * amount;
      _col.copy(base(typeof hex === 'function' ? hex(c, n) : hex));
      _col.setRGB(_col.r * l * (1 + w), _col.g * l, _col.b * l * (1 - w));
      return o.shade ? _col.multiplyScalar(1 - o.shade + o.shade * (0.75 + 0.35 * n.y)) : _col;
    }, o.crease);
  };
  /** one mesh from several parts */
  const solid = (parts: any[], kind = 'solid', o: { cast?: boolean } = {}) => mesh(merge(parts), mat(kind), o);
  const ghost = (parts: any[], opacity = 0.3) => { const m = new THREE.Mesh(merge(parts), ghostMat(opacity)); m.renderOrder = 2; return m; };
  const group = (...children: any[]) => { const g = new THREE.Group(); for (const c of children) if (c) g.add(c); return g; };
  const at = (obj: any, p: V3 = [0, 0, 0], ry = 0, s: number | V3 = 1) => {
    obj.position.set(p[0], p[1], p[2]); obj.rotation.y = ry;
    if (typeof s === 'number') obj.scale.setScalar(s); else obj.scale.set(s[0], s[1], s[2]);
    return obj;
  };

  // The callers' counts are those of the low-poly sketch (a ball of 80 triangles, a cylinder of 8 sides): each is
  // raised here to what reads as round, less for very small things.
  const round = (seg: number, r: number) => (far || (seg <= 4 && r > 0.02) ? seg : Math.min(16, Math.max(seg, Math.round(seg * (r < 0.012 ? 1 : 1.5)))));
  const ball = (r: number, detail = 1) => new THREE.IcosahedronGeometry(r, far || r < 0.012 ? detail : detail + 1);
  const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
  const cyl = (rt: number, rb: number, h: number, seg = 8, open = false) => new THREE.CylinderGeometry(rt, rb, h, round(seg, Math.max(rt, rb)), 1, open);
  const cone = (r: number, h: number, seg = 6) => new THREE.ConeGeometry(r, h, round(seg, r));
  const tube = (pts: V3[], r: number, radial = 5, segments?: number) => K.tube(pts, r, far ? { radial, segments: segments ?? Math.max(6, pts.length * 3) } : { radial: Math.max(radial, r < 0.006 ? 5 : 7), segments: segments ?? Math.max(6, pts.length * 3) });
  const lathe = (profile: [number, number][], seg = 9, phiStart = 0, phiLength = Math.PI * 2) =>
    new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), Math.round(round(seg, 1) * Math.min(1, phiLength / (Math.PI * 2) + 0.25)), phiStart, phiLength);
  /** a flat polygon from 2D points (x, y), lying in the XY plane, optionally extruded */
  const poly = (pts: [number, number][], depth = 0) => {
    const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) s.lineTo(p[0], p[1]); s.closePath();
    return depth > 0 ? new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }) : new THREE.ShapeGeometry(s);
  };
  /** a raw triangle list: tris = [[a, b, c], ...] of points */
  const tris = (list: V3[][]) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap((t) => t.flatMap((p) => p)), 3));
    return g;
  };

  /**
   * A leaf blade along +x from the origin (the stalk end), width along z, folded along the midrib like a shallow V
   * and bent down toward the tip by droop. teeth > 0 cuts small teeth (tomato) or notches (kalanchoe) into the edge.
   */
  const leafGeo = (len: number, wid: number, o: { seg?: number; fold?: number; droop?: number; teeth?: number; toothDepth?: number; tip?: number; curl?: number } = {}) => {
    const seg = o.seg ?? 5, fold = o.fold ?? 0.22, droop = o.droop ?? 0, teeth = o.teeth ?? 0, td = o.toothDepth ?? 0.18, tipP = o.tip ?? 0.75;
    const pts: { m: V3; l: V3; r: V3 }[] = [];
    const n = teeth ? Math.max(seg, teeth * 2) : seg;
    for (let k = 0; k <= n; k++) {
      const t = k / n, x = t * len;
      let w = (wid / 2) * Math.pow(Math.sin(Math.PI * Math.pow(t, tipP)), 0.9);
      if (teeth && k > 0 && k < n) w *= k % 2 ? 1 : 1 - td;
      const y = -droop * t * t * len + (o.curl ?? 0) * Math.sin(Math.PI * t) * len * 0.15;
      pts.push({ m: [x, y, 0], l: [x, y - fold * w, -w], r: [x, y - fold * w, w] });
    }
    const list: V3[][] = [];
    for (let k = 0; k < n; k++) {
      const a = pts[k], b = pts[k + 1];
      list.push([a.m, a.r, b.r], [a.m, b.r, b.m], [a.m, b.l, a.l], [a.m, b.m, b.l]);
    }
    return tris(list);
  };

  /** a short label in the world: the reference's paper flag, scaled down for the table. userData.flag keeps the
   *  flag's pop(t, t0) and fold(t, t0), for a scene that puts it away */
  const label = (num: string | number, word: string, o: { height?: number; side?: number; scale?: number } = {}) => {
    const f = lp.flag(num, word, { height: o.height ?? 1.25, side: o.side ?? 1 });
    f.pop(99, 0);
    f.group.scale.setScalar(o.scale ?? 0.22);
    f.group.userData.flag = f;
    return f.group;
  };
  /** a paper card lying on the table with a short word (and an optional number) printed on it */
  const card = (word: string, o: { num?: string | number; w?: number; d?: number; color?: string; ink?: string } = {}) => {
    const w = o.w ?? 0.36, d = o.d ?? 0.2, PX = 512, ratio = d / w;
    const tex = K.canvasTex(PX, Math.round(PX * ratio), (ctx: any, W: number, H: number) => {
      ctx.fillStyle = o.color ?? PAL.paper; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(34,48,60,0.25)'; ctx.lineWidth = 6; ctx.strokeRect(10, 10, W - 20, H - 20);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      // long words wrap onto two lines at the space nearest the middle
      let lines = [word];
      if (word.length > 11 && word.includes(' ')) {
        const mid = word.length / 2; let best = -1;
        for (let i = 0; i < word.length; i++) if (word[i] === ' ' && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i;
        lines = [word.slice(0, best), word.slice(best + 1)];
      }
      const longest = Math.max(4, ...lines.map((l) => l.length));
      const fs = Math.min(H * (lines.length > 1 ? 0.22 : 0.34), (W * 0.86) / (longest * 0.62));
      const write = (size: number, cy: number) => {
        ctx.font = `700 ${Math.round(size)}px "Oswald"`; ctx.fillStyle = o.ink ?? PAL.ink;
        lines.forEach((l, i) => ctx.fillText(l, W / 2, cy + (i - (lines.length - 1) / 2) * size * 1.08));
      };
      if (o.num != null && word) {
        ctx.font = `700 ${Math.round(H * 0.3)}px "Oswald"`; ctx.fillStyle = '#b84a2c'; ctx.fillText(String(o.num), W / 2, H * 0.27);
        write(fs * 0.8, H * (lines.length > 1 ? 0.7 : 0.68));
      } else if (o.num != null) {
        // a numbered pad: the number sits near the front edge so a pot standing on the pad does not hide it
        ctx.font = `700 ${Math.round(H * 0.22)}px "Oswald"`; ctx.fillStyle = '#b84a2c'; ctx.fillText(String(o.num), W / 2, H * 0.86);
      } else write(fs, H * 0.53);
    });
    const top = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 }));
    top.rotation.x = -Math.PI / 2; top.position.y = 0.0105; top.receiveShadow = true;
    const base = solid([part(box(w, 0.01, d), o.color ?? PAL.paper, { p: [0, 0.005, 0] }, { amount: 0.4 })]);
    return group(base, top);
  };

  return { THREE, K, lp, PAL, COL, TABLE_Y, mat, ghostMat, glassMat, xf, part, solid, ghost, group, at, ball, box, cyl, cone, tube, lathe, poly, tris, leafGeo, label, card, merge, facet, tone, jitter, mesh };
}

export type ModelKit = ReturnType<typeof createModelKit>;
