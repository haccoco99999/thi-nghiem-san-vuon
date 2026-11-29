// Lab things shared by several experiments: clay pots and soil, watering can, bins and boxes, magnifier, trays and
// bowls, gas molecules and beads, a plate, a dish, paper pads. Each is a function of its look (soil kind, water level,
// open or closed), never of time, so it can be rebuilt or animated by the caller. The block-outs an experiment replaced
// with its own final models are gone (the fertiliser bag: exp2/models.ts; the cage and the lamp: exp3/models.ts).
import type { ModelKit, V3 } from './kit';

export type Soil = 'dry' | 'soil' | 'wet' | 'gravel' | 'gravelWet';
/** half of a round thing: the back (z ≤ 0, away from the camera) or the front (z ≥ 0) */
export type Half = 'back' | 'front';

export function createCommon(M: ModelKit) {
  const { THREE, COL, part, solid, group, ball, box, cyl, cone, tube, lathe, poly, tris, glassMat, mat } = M;

  /** glass walls of a w x h x d box standing on y = 0: four sides, the top only if asked, never the bottom */
  const glassWalls = (w: number, h: number, d: number, top: boolean, opacity = 0.16, colour = '#eef7f6') => {
    const list: any[] = [];
    const P = (pw: number, ph: number, rx: number, ry: number, p: V3) => { const g = new THREE.PlaneGeometry(pw, ph); if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); g.translate(p[0], p[1], p[2]); list.push(g.toNonIndexed()); };
    P(w, h, 0, 0, [0, h / 2, d / 2]); P(w, h, 0, Math.PI, [0, h / 2, -d / 2]); P(d, h, 0, Math.PI / 2, [w / 2, h / 2, 0]); P(d, h, 0, -Math.PI / 2, [-w / 2, h / 2, 0]);
    if (top) P(w, d, -Math.PI / 2, 0, [0, h, 0]);
    const m = new THREE.Mesh(M.merge(list), glassMat(opacity, colour)); m.renderOrder = 3;
    return m;
  };

  const soilColour = (kind: Soil) =>
    kind === 'dry' ? COL.soilDry : kind === 'wet' ? COL.soilWet : kind === 'gravel' ? COL.rockDark : kind === 'gravelWet' ? '#5f5750' : COL.soil;
  /** the soil surface (or gravel) inside a pot of top radius r at height y; half: only that half of it (the two halves
   *  together are the whole surface, every lump in the same place) */
  const soilTop = (r: number, y: number, kind: Soil, seed = 1, half?: Half) => {
    const colour = soilColour(kind);
    const base = half ? new THREE.CylinderGeometry(r, r, 0.01, 5, 1, false, half === 'back' ? Math.PI / 2 : -Math.PI / 2, Math.PI) : cyl(r, r, 0.01, 9);
    const parts = [part(base, colour, { p: [0, y - 0.005, 0] }, { jit: half ? 0 : 0.004, seed, amount: 1.6 })];
    const keep = (z: number) => !half || (half === 'back' ? z <= 0 : z > 0);
    if (kind === 'gravel' || kind === 'gravelWet') {
      const R = M.K.rng(seed * 13), stone = kind === 'gravel' ? COL.gravel : '#a39a92';
      for (let i = 0; i < 34; i++) {
        const a = R.range(0, 6.28), d = Math.sqrt(R()) * (r - 0.02), s = R.range(0.012, 0.02);
        if (keep(Math.sin(a) * d)) parts.push(part(ball(s, 0), stone, { p: [Math.cos(a) * d, y + 0.004, Math.sin(a) * d], s: [1, 0.7, 1] }, { jit: 0.004, seed: i, amount: 1.4 }));
      }
    } else {
      const R = M.K.rng(seed * 7);
      for (let i = 0; i < 9; i++) {
        const a = R.range(0, 6.28), d = Math.sqrt(R()) * (r - 0.03), s = R.range(0.008, 0.014);
        if (keep(Math.sin(a) * d)) parts.push(part(ball(s, 0), colour, { p: [Math.cos(a) * d, y + 0.002, Math.sin(a) * d], s: [1, 0.5, 1] }, { seed: i, amount: 1.5 }));
      }
    }
    return solid(parts);
  };

  /** a clay pot's shape: its profile (the outside up, the rim, the inside down), the height of its soil, and the
   *  inner radius of its wall at height y (where a cut face of its soil ends) */
  const potShape = (r = 0.15, h = 0.28) => {
    const rb = r * 0.72, soilY = h - 0.035;
    const prof: [number, number][] = [[0.001, 0], [rb, 0], [r * 0.97, h - 0.05], [r + 0.018, h - 0.048], [r + 0.02, h], [r - 0.012, h], [r - 0.016, h - 0.05], [rb - 0.012, 0.025], [0.001, 0.025]];
    const inner = (y: number) => rb - 0.012 + (r - 0.016 - (rb - 0.012)) * (y / (h - 0.05));
    return { rb, soilY, prof, inner, floor: 0.025 };
  };
  /** the cut face of a pot's soil: the plane z = 0 facing +z, from the pot's floor up to the soil's top, in small
   *  facets; paint(c, n) may change the colour with the height (a frozen top, a waterlogged bottom) */
  const soilSection = (r: number, h: number, paint: string | ((c: any, n: any) => string), seed = 1, rows = 5, cols = 8) => {
    const { inner, soilY, floor } = potShape(r, h), R = M.K.rng(seed * 31), grid: V3[][] = [], list: V3[][] = [];
    for (let i = 0; i <= rows; i++) {
      const y = floor + ((soilY - floor) * i) / rows, w = inner(y), row: V3[] = [];
      for (let j = 0; j <= cols; j++) {
        const free = i > 0 && i < rows && j > 0 && j < cols;
        row.push([-w + (2 * w * j) / cols + (free ? R.range(-0.3, 0.3) * ((2 * w) / cols) : 0), y + (free ? R.range(-0.3, 0.3) * ((soilY - floor) / rows) : 0), 0]);
      }
      grid.push(row);
    }
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
      const a = grid[i][j], b = grid[i][j + 1], c = grid[i + 1][j + 1], d = grid[i + 1][j];
      list.push([a, b, c], [a, c, d]);
    }
    return part(tris(list), paint, {}, { amount: 0.6, seed });
  };

  /**
   * A clay pot (r = top radius, h = height). cut: the front half (facing +z) is cut away so the soil's cross-section and
   * the roots on it show. half: only the back half of the wall (with its cut faces) or only the front half, and no
   * soil (a pot that opens in front of the student: the caller adds both halves of the soil, and its cut face).
   * Returns { group, soilY, r }: plants are set at y = soilY.
   */
  const pot = (o: { r?: number; h?: number; soil?: Soil; cut?: boolean; half?: Half; seed?: number; colour?: string } = {}) => {
    const r = o.r ?? 0.15, h = o.h ?? 0.28, seed = o.seed ?? 1, clay = o.colour ?? COL.clay;
    const { soilY, prof, inner } = potShape(r, h);
    const g = group();
    const wall = o.half === 'front' ? lathe(prof, 6, -Math.PI / 2, Math.PI) : o.half === 'back' ? lathe(prof, 6, Math.PI / 2, Math.PI) : o.cut ? lathe(prof, 10, Math.PI / 2, Math.PI) : lathe(prof, 10);
    g.add(solid([part(wall, (c: any, n: any) => (c.y > h - 0.05 && n.y > -0.3 ? COL.clay : n.y < -0.5 ? COL.clayDark : clay), {}, { seed, amount: 0.9 })]));
    if (o.cut || o.half === 'back') {
      // the cut faces of the clay: the wall and the floor on each side, as the profile is
      const faces = [part(poly(prof), COL.clayDark), part(poly(prof.map(([x, y]) => [-x, y] as [number, number])), COL.clayDark)];
      g.add(solid(faces, 'solid', { cast: false }));
    }
    if (o.half) return { group: g, soilY, r };
    if (o.cut) {
      const kind = o.soil ?? 'soil', colour = kind === 'gravel' ? COL.gravel : soilColour(kind);
      g.add(solid([soilSection(r, h, colour, seed, 1, 1)], 'solid', { cast: false }));
      const half = new THREE.CylinderGeometry(inner(soilY), inner(soilY), 0.01, 10, 1, false, Math.PI / 2, Math.PI); half.translate(0, soilY - 0.005, 0);
      g.add(solid([part(half, colour, {}, { amount: 1.5, seed })]));
    } else g.add(soilTop(r - 0.014, soilY, o.soil ?? 'soil', seed));
    return { group: g, soilY, r };
  };

  /** a watering can; pour = true tilts it and adds a stream from the rose to `to` (local, relative to the can) */
  const wateringCan = (o: { pour?: boolean; colour?: string } = {}) => {
    const c = o.colour ?? COL.seaShallow, g = group();
    const body = [
      part(cyl(0.07, 0.078, 0.13, 9), c, { p: [0, 0.065, 0] }, { amount: 0.8 }),
      part(cyl(0.05, 0.07, 0.02, 9), c, { p: [0, 0.14, 0] }, { amount: 0.8 }),
      part(cyl(0.012, 0.018, 0.2, 6), c, { r: [0, 0, -0.95], p: [0.13, 0.12, 0] }),
      part(cone(0.028, 0.035, 7), COL.metal, { r: [0, 0, -2.2], p: [0.215, 0.19, 0] }),
      part(new THREE.TorusGeometry(0.06, 0.011, 5, 10, Math.PI), COL.sea, { r: [0, 0, 0], p: [-0.02, 0.15, 0] }),
    ];
    const can = solid(body, 'shiny');
    g.add(can);
    if (o.pour) {
      can.rotation.z = -0.55; can.position.set(-0.06, 0.06, 0);
      const s = M.mesh(M.merge([part(tube([[0.24, 0.13, 0], [0.29, 0.06, 0], [0.31, -0.08, 0]], 0.008, 5), COL.water, {}, { amount: 0.4 })]), mat('glow'));
      g.add(s);
      for (let i = 0; i < 6; i++) {
        const d = M.mesh(M.merge([part(new THREE.OctahedronGeometry(0.009, 0), COL.water, { s: [1, 1.6, 1], p: [0.29 + (i % 3) * 0.012, 0.02 - i * 0.022, (i % 2) * 0.01] })]), mat('glow'));
        g.add(d);
      }
    }
    return g;
  };

  /** an open bin put upside down over a pot: black (dark inside) or clear with taped edges (sealed). window (black
   *  only): its front wall is a dark pane of that opacity, so what is inside shows dimly (a look inside while it is on) */
  const bin = (kind: 'black' | 'clear', o: { w?: number; h?: number; fog?: number; window?: number } = {}) => {
    const w = o.w ?? 0.42, h = o.h ?? 0.62, g = group();
    if (kind === 'black' && o.window != null) {
      const t = 0.012, top = '#4a5159';
      const walls = [
        part(box(w, h, t), COL.black, { p: [0, h / 2, -w / 2 + t / 2] }, { amount: 0.6 }),
        part(box(t, h, w), COL.black, { p: [-w / 2 + t / 2, h / 2, 0] }, { amount: 0.6 }),
        part(box(t, h, w), COL.black, { p: [w / 2 - t / 2, h / 2, 0] }, { amount: 0.6 }),
        part(box(w, t, w), (c: any, n: any) => (n.y > 0.5 ? top : COL.black), { p: [0, h - t / 2, 0] }, { amount: 0.6 }),
        part(box(w + 0.03, 0.03, w + 0.03), COL.black, { p: [0, 0.015, 0] }, { amount: 0.4 }),
      ];
      // the front's frame stays black: a pane inside it
      for (const [x, y, sx, sy] of [[0, h - 0.025, w, 0.05], [-w / 2 + 0.02, h / 2, 0.04, h], [w / 2 - 0.02, h / 2, 0.04, h]]) walls.push(part(box(sx, sy, t), COL.black, { p: [x, y, w / 2 - t / 2] }, { amount: 0.6 }));
      g.add(solid(walls));
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.08, h - 0.08), glassMat(o.window, '#1b2026'));
      pane.position.set(0, (h - 0.08) / 2 + 0.03, w / 2 - t / 2);
      pane.renderOrder = 3;
      g.add(pane);
    } else if (kind === 'black') {
      const outer = part(box(w, h, w), (c: any, n: any) => (n.y > 0.5 ? '#4a5159' : COL.black), { p: [0, h / 2, 0] }, { amount: 0.6 });
      const rim = part(box(w + 0.03, 0.03, w + 0.03), COL.black, { p: [0, 0.015, 0] }, { amount: 0.4 });
      g.add(solid([outer, rim]));
    } else {
      g.add(glassWalls(w, h, w, true));
      const tape: any[] = [];
      const e = w / 2, tw = 0.026;
      for (const [x, z] of [[-e, -e], [e, -e], [-e, e], [e, e]]) tape.push(part(box(tw, h, tw), COL.paperDark, { p: [x, h / 2, z] }, { amount: 0.3 }));
      for (const y of [0.012, h - 0.012]) for (const [x, z, sx, sz] of [[0, -e, w, tw], [0, e, w, tw], [-e, 0, tw, w], [e, 0, tw, w]]) tape.push(part(box(sx, tw, sz), COL.paperDark, { p: [x, y, z] }, { amount: 0.3 }));
      g.add(solid(tape));
      if (o.fog) {
        const R = M.K.rng(5), drops: any[] = [];
        for (let i = 0; i < 70 * o.fog; i++) {
          const side = R.int(0, 3), u = R.range(-e + 0.03, e - 0.03), y = R.range(0.05, h - 0.06);
          const p: V3 = side === 0 ? [u, y, e + 0.002] : side === 1 ? [u, y, -e - 0.002] : side === 2 ? [e + 0.002, y, u] : [-e - 0.002, y, u];
          drops.push(part(ball(R.range(0.005, 0.01), 0), '#e8f3f6', { p, s: [1, 1.3, 1] }, { amount: 0.3 }));
        }
        g.add(solid(drops, 'glow', { cast: false }));
      }
    }
    return g;
  };

  /** a magnifier lying (or held) with its lens facing +y */
  const magnifier = (o: { lens?: number } = {}) => {
    const r = o.lens ?? 0.09;
    const ring = part(new THREE.TorusGeometry(r, 0.012, 5, 14), COL.ink, { r: [Math.PI / 2, 0, 0] }, { amount: 0.4 });
    const handle = part(cyl(0.014, 0.017, 0.17, 6), COL.trunk, { r: [0, 0, Math.PI / 2], p: [r + 0.1, 0, 0] });
    const lens = new THREE.Mesh(new THREE.CircleGeometry(r, 14), glassMat(0.22, '#e6f6ff')); lens.rotation.x = -Math.PI / 2;
    const g = group(solid([ring, handle], 'shiny'), lens); g.position.y = 0.014;
    return g;
  };

  /** a shallow food tray with grain (level 0..1) */
  const foodTray = (o: { level?: number; w?: number } = {}) => {
    const w = o.w ?? 0.22, level = o.level ?? 1, parts = [part(box(w, 0.035, w * 0.65), COL.ochre, { p: [0, 0.0175, 0] }, { amount: 0.6 })];
    const R = M.K.rng(9), n = Math.round(26 * level);
    for (let i = 0; i < n; i++) parts.push(part(ball(0.011, 0), i % 3 ? '#e7c98a' : '#c9a465', { p: [R.range(-w / 2 + 0.02, w / 2 - 0.02), 0.04, R.range(-w * 0.28, w * 0.28)], s: [1.2, 0.7, 1] }, { seed: i }));
    return group(solid(parts));
  };
  /** a bowl of water (level 0..1) */
  const waterBowl = (o: { level?: number; r?: number } = {}) => {
    const r = o.r ?? 0.08, level = o.level ?? 0.85;
    const b = part(lathe([[0.001, 0], [r * 0.7, 0], [r, 0.05], [r * 0.9, 0.05], [r * 0.62, 0.008], [0.001, 0.008]], 10), COL.metal, {}, { amount: 0.6 });
    const water = M.mesh(M.merge([part(cyl(r * (0.66 + 0.24 * level), r * 0.64, 0.004, 10), COL.water, { p: [0, 0.008 + 0.04 * level, 0] }, { amount: 0.4 })]), mat('glow'));
    return group(solid([b], 'shiny'), water);
  };

  /** O2 (two red balls) or CO2 (dark carbon between two red) */
  const molecule = (kind: 'O2' | 'CO2', s = 1) => {
    const r = 0.03 * s, parts = kind === 'O2'
      ? [part(ball(r, 1), COL.o, { p: [-r * 0.75, 0, 0] }), part(ball(r, 1), COL.o, { p: [r * 0.75, 0, 0] })]
      : [part(ball(r * 1.05, 1), COL.c, {}), part(ball(r * 0.85, 1), COL.o, { p: [-r * 1.55, 0, 0] }), part(ball(r * 0.85, 1), COL.o, { p: [r * 1.55, 0, 0] })];
    return solid(parts, 'glow');
  };
  /** a small bead: water (blue) or minerals (ochre) or anything */
  const bead = (colour: string, r = 0.012) => solid([part(ball(r, 0), colour, {}, { amount: 0.5 })], 'bright', { cast: false });

  /** a clear box (lid on, gases inside) */
  const clearBox = (w = 0.5, h = 0.7) => {
    const walls = glassWalls(w, h, w, true, 0.14);
    const edges: any[] = [], e = w / 2, t = 0.012;
    for (const [x, z] of [[-e, -e], [e, -e], [-e, e], [e, e]]) edges.push(part(box(t, h, t), COL.white, { p: [x, h / 2, z] }, { amount: 0.2 }));
    for (const y of [0, h]) for (const [x, z, sx, sz] of [[0, -e, w, t], [0, e, w, t], [-e, 0, t, w], [e, 0, t, w]]) edges.push(part(box(sx, t, sz), COL.white, { p: [x, y, z] }, { amount: 0.2 }));
    return group(walls, solid(edges, 'shiny'));
  };

  /** a round white plate */
  const plate = (r = 0.17) => group(solid([part(lathe([[0.001, 0], [r * 0.65, 0], [r, 0.025], [r * 0.95, 0.03], [r * 0.6, 0.01], [0.001, 0.01]], 14), COL.white, {}, { amount: 0.4 })], 'shiny'));
  /** a glass dish (petri dish) */
  const dish = (r = 0.3) => {
    const d = new THREE.Mesh(lathe([[0.001, 0], [r, 0], [r, 0.04], [r - 0.01, 0.04], [r - 0.01, 0.006], [0.001, 0.006]], 18), glassMat(0.25, '#f2eefa')); d.renderOrder = 3;
    const liquid = new THREE.Mesh(new THREE.CylinderGeometry(r - 0.012, r - 0.012, 0.016, 18), glassMat(0.3, '#e9dcf3')); liquid.position.y = 0.014;
    return group(d, liquid);
  };
  /** a numbered slot (paper pad) on the table */
  const pad = (num: number | string, o: { w?: number; d?: number } = {}) => M.card('', { num, w: o.w ?? 0.3, d: o.d ?? 0.22, color: COL.paperDark });
  /** a thin stick for collecting pollen, tip at +x */
  const pollenStick = (loaded = false) => {
    const parts = [part(cyl(0.006, 0.006, 0.3, 5), '#e8d9b8', { r: [0, 0, Math.PI / 2], p: [0, 0.008, 0] }), part(ball(0.014, 0), '#f6efe2', { p: [0.15, 0.008, 0], s: [1.4, 1, 1] })];
    if (loaded) for (let i = 0; i < 6; i++) parts.push(part(ball(0.005, 0), COL.anther, { p: [0.155 + (i % 3) * 0.005, 0.018 + (i % 2) * 0.004, (i - 3) * 0.003] }));
    return group(solid(parts));
  };
  /** a ruler, along +x */
  const ruler = (len = 0.3) => {
    const parts = [part(box(len, 0.006, 0.04), '#f1e3b8', { p: [len / 2, 0.003, 0] }, { amount: 0.3 })];
    for (let i = 0; i <= 15; i++) parts.push(part(box(0.002, 0.002, i % 5 ? 0.01 : 0.018), COL.ink, { p: [0.01 + i * ((len - 0.02) / 15), 0.007, -0.011] }));
    return group(solid(parts));
  };
  /** an arrow lying flat, from a to b (on y) */
  const arrow = (a: [number, number], b: [number, number], colour = COL.accent, y = 0.01) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), ang = Math.atan2(-dz, dx);
    const shaft = part(box(len - 0.05, 0.008, 0.016), colour, { p: [(len - 0.05) / 2, 0, 0] });
    const head = part(poly([[0, -0.035], [0.06, 0], [0, 0.035]], 0.008), colour, { r: [-Math.PI / 2, 0, 0], p: [len - 0.06, -0.004, 0] });
    const m = solid([shaft, head], 'glow'); m.rotation.y = ang; m.position.set(a[0], y, a[1]);
    return m;
  };

  return { glassWalls, soilColour, soilTop, potShape, soilSection, pot, wateringCan, bin, magnifier, foodTray, waterBowl, molecule, bead, clearBox, plate, dish, pad, pollenStick, ruler, arrow };
}

export type Common = ReturnType<typeof createCommon>;
