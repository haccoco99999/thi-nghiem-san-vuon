// The tomato (exp5): the flower as a big teaching model, the fruit from green to red, the fruit cut in half, the whole
// plant with flowers and fruits, and the pollen grain with its tube. Built on the plant helpers of plants.ts.
import type { ModelKit, V3 } from './kit';
import type { Plants } from './plants';

/** The teaching flower's places, in its head's frame (the head upright: x right, y up, z toward the camera; the
 *  head stands FLOWER.headY above the stand's foot and is tilted by FLOWER.tilt toward the camera on the table). */
export const FLOWER = {
  headY: 0.36,
  tilt: 0.55,
  /** the ovary: centre, radius (its height is 0.9 of it), foot (it swells from there), top (the style starts) */
  ovary: [0, 0.045, 0] as V3,
  ovaryR: 0.042,
  ovaryFoot: 0.007,
  ovaryTop: 0.081,
  styleTop: 0.283,
  stigma: [0, 0.29, 0] as V3,
  /** the pollen grain that grows the tube (in front, on the stigma) */
  grain: [0.002, 0.3, 0.008] as V3,
  /** the tube's way: into the stigma, down the style, into the ovary (t = 1) */
  styleIn: [0, 0.284, 0.002] as V3,
  entry: [0, 0.074, 0.002] as V3,
  /** the 8 ovules, on the cut plane, beside the ovary's core */
  ovules: [[-0.017, 0.022, 0.004], [0.017, 0.022, 0.004], [-0.02, 0.037, 0.004], [0.02, 0.037, 0.004], [-0.019, 0.052, 0.004], [0.019, 0.052, 0.004], [-0.013, 0.065, 0.004], [0.013, 0.065, 0.004]] as V3[],
  /** the middle of the anthers (they are 0.19 tall); the stamen at the back on the left is the one looked at */
  antherY: 0.175,
  stamenAt: 3,
};

export function createTomato(M: ModelKit, P: Plants) {
  const { THREE, K, COL, part, solid, ghost, group, ball, box, cyl, cone, tube, tris, leafGeo } = M;
  const { stemPath, along, leafAt, disc, rootsFlat } = P;

  /** The teaching flower as a rig: every part that ever changes is a mesh of its own (solid, see-through or lit),
   *  so a scene opens the front half, lights a part, wilts the petals and swells the ovary into a fruit by moving and
   *  hiding meshes, never by swapping materials (every program is compiled before the first frame). The head is
   *  built upright along +y (FLOWER gives its places); head.rotation.x tilts it toward +z, the camera. */
  const flowerRig = () => {
    const F = FLOWER, root = group(), head = group();
    const add = (o: any, to: any = head) => { to.add(o); return o; };
    // the stand: a wooden foot, a green pole and the stalk up to the head (the head turns about its top)
    root.add(solid([
      part(cyl(0.09, 0.11, 0.04, 9), COL.trunk, { p: [0, 0.02, 0] }, { amount: 0.6 }),
      part(cyl(0.012, 0.012, F.headY - 0.03, 6), COL.forest, { p: [0, 0.03 + (F.headY - 0.03) / 2, 0] }),
    ]));
    head.position.y = F.headY;
    head.rotation.x = F.tilt;
    root.add(head);
    add(solid([part(cyl(0.03, 0.02, 0.03, 8), COL.forest, { p: [0, 0.015, 0] })]));
    // sepals (the calyx, kept on the fruit) and petals; built along +x, then turned: +x goes to (cos a, 0, -sin a)
    const sepal = (i: number) => {
      const s = part(leafGeo(0.16, 0.04, { fold: 0.3, droop: 0.05, tip: 0.6 }), COL.forest, { r: [0, 0, 0.35], p: [0.03, 0, 0] }, { seed: i });
      return s.rotateY((i / 5) * Math.PI * 2 + 0.3);
    };
    const frontSepal = (i: number) => -Math.sin((i / 5) * Math.PI * 2 + 0.3) > 0;
    const idx = [0, 1, 2, 3, 4];
    const sepals = {
      back: add(solid(idx.filter((i) => !frontSepal(i)).map(sepal), 'leaf')),
      front: add(solid(idx.filter(frontSepal).map(sepal), 'leaf')),
      see: add(ghost(idx.filter(frontSepal).map(sepal), 0.22)),
    };
    const petals = idx.map((i) => {
      const a = (i / 5) * Math.PI * 2 + 0.93, pivot = add(group()), inner = group();
      pivot.rotation.y = a;
      inner.position.set(0.035, 0.03, 0);
      inner.rotation.z = 0.25;
      pivot.add(inner);
      const geo = () => part(leafGeo(0.21, 0.075, { fold: 0.18, droop: 0.4, tip: 0.55 }), COL.petal, {}, { seed: 10 + i, shade: 0.3 });
      const yellow = solid([geo()], 'leaf'), see = ghost([geo()], 0.22);
      const brown = solid([part(leafGeo(0.2, 0.06, { fold: 0.3, droop: 0.7, tip: 0.55, curl: 0.4 }), COL.brownLeaf, {}, { seed: 20 + i, shade: 0.3 })], 'leaf');
      inner.add(yellow, see, brown);
      return { pivot, inner, yellow, see, brown, front: -Math.sin(a) > 0 };
    });
    // the ovary (bầu nhụy): its own group, turning about its foot so it swells upward into the fruit; the front half
    // of its wall can turn see-through (two strengths) to show the 8 ovules (noãn) on the cut plane
    const ovary = add(group());
    ovary.position.y = F.ovaryFoot;
    const oy = F.ovary[1] - F.ovaryFoot;
    const wall = (front: boolean) => {
      const g = new THREE.SphereGeometry(F.ovaryR, 12, 8, front ? 0 : Math.PI, Math.PI);
      g.scale(1, 0.9, 1);
      g.translate(0, oy, 0);
      return part(g, COL.tomatoGreen, {}, { amount: 0.8 });
    };
    const ovaryParts = {
      back: add(solid([wall(false)]), ovary),
      backLit: add(solid([wall(false)], 'bright'), ovary),
      front: add(solid([wall(true)]), ovary),
      see: add(ghost([wall(true)], 0.24), ovary),
      clear: add(ghost([wall(true)], 0.1), ovary),
      core: add(solid([part(cyl(0.005, 0.007, 0.062, 6), '#cfe0a0', { p: [0, oy, -0.003] })]), ovary),
    };
    const ovGeo = (p: V3, i: number) => part(ball(0.0075, 1), '#f6f1df', { s: [1, 1.25, 0.8], p: [p[0], p[1] - F.ovaryFoot, p[2]] }, { seed: i });
    const ovules = {
      all: add(solid(F.ovules.map(ovGeo)), ovary),
      lit: add(solid(F.ovules.map(ovGeo), 'bright'), ovary),
      faded: add(ghost(F.ovules.map(ovGeo), 0.35), ovary),
      /** the chosen one, lit (moved onto it) */
      one: add(solid([part(ball(0.0082, 1), '#fff1bd', { s: [1, 1.25, 0.8] })], 'bright'), ovary),
    };
    // the pistil's top: style (vòi nhụy) and stigma (đầu nhụy); they wither together after fertilization
    const top = add(group());
    const styleGeo = () => part(cyl(0.0055, 0.007, F.styleTop - F.ovaryTop + 0.004, 7), '#c9d77a', { p: [0, (F.styleTop + F.ovaryTop) / 2, 0] });
    const stigmaGeo = () => part(ball(0.011, 1), '#d9e06a', { s: [1, 0.8, 1], p: F.stigma });
    const pistil = {
      style: add(solid([styleGeo()]), top), styleLit: add(solid([styleGeo()], 'bright'), top), styleSee: add(ghost([styleGeo()], 0.3), top),
      stigma: add(solid([stigmaGeo()]), top), stigmaLit: add(solid([stigmaGeo()], 'bright'), top),
    };
    // the stamens (nhị): 5 anthers (bao phấn) leaning in so their cone narrows to the top, on short filaments (chỉ
    // nhị); the three toward the camera can turn see-through, so the style shows inside the cone
    const stamens = add(group());
    const angle = (i: number) => (i / 5) * Math.PI * 2;
    const anther = (i: number) => part(box(0.026, 0.19, 0.012), COL.anther, { r: [-0.17, 0, 0], p: [0, F.antherY, 0.04] }, { seed: i, amount: 0.6 }).rotateY(angle(i));
    const filament = (i: number) => part(cyl(0.004, 0.005, 0.05, 5), '#e6d28a', { p: [0, 0.055, 0.05] }).rotateY(angle(i));
    /** a soft light round an anther (the anthers glow while the pollen stick is looked for) */
    const halo = (i: number) => part(box(0.036, 0.2, 0.022), '#fff2b0', { r: [-0.17, 0, 0], p: [0, F.antherY, 0.04] }).rotateY(angle(i));
    const FRONT = [0, 1, 4], R = 2, Lft = F.stamenAt;
    const stamenParts = {
      front: add(solid(FRONT.flatMap((i) => [anther(i), filament(i)])), stamens),
      see: add(ghost(FRONT.flatMap((i) => [anther(i), filament(i)]), 0.2), stamens),
      right: add(solid([anther(R), filament(R)]), stamens),
      anther: add(solid([anther(Lft)]), stamens), antherLit: add(solid([anther(Lft)], 'bright'), stamens),
      filament: add(solid([filament(Lft)]), stamens), filamentLit: add(solid([filament(Lft)], 'bright'), stamens),
      halo: add(ghost([0, 1, 2, 3, 4].map(halo), 0.3), stamens),
    };
    // pollen on the stigma (one grain in front grows the tube), the tube, its tip, the two cells, the flash
    const grains = add(solid([[-0.007, 0.3, 0.003], [0.006, 0.301, -0.004], [-0.002, 0.302, -0.007], [0.008, 0.297, 0.006], [-0.008, 0.296, -0.004]].map((p, i) =>
      part(ball(0.0038, 0), COL.anther, { p: p as V3 }, { seed: i, amount: 0.5 })), 'glow'));
    const grain = add(solid([part(ball(0.005, 1), '#f0b43c', {}, { amount: 0.4 })], 'glow'));
    grain.position.set(...F.grain);
    const unit = () => solid([part(cyl(0.0026, 0.0026, 1, 6, true), '#f6e7a6', { p: [0, 0.5, 0] })], 'glow', { cast: false });
    const tubes = [add(unit()), add(unit()), add(unit())];
    const tip = add(solid([part(ball(0.0042, 1), '#fff3c4')], 'bright', { cast: false }));
    const male = add(solid([part(ball(0.0042, 1), COL.sperm)], 'bright', { cast: false }));
    const female = add(solid([part(ball(0.0045, 1), COL.pink)], 'glow', { cast: false }));
    const flash = add(ghost([part(ball(0.012, 1), '#fff6d0')], 0.55));
    // the stigma's ring (where the pollen goes; the storyboard's still)
    const ring = add(solid([part(new THREE.TorusGeometry(0.022, 0.003, 4, 16), '#fff2b0', { r: [Math.PI / 2, 0, 0], p: F.stigma })], 'bright', { cast: false }));
    for (const o of [ovaryParts.backLit, ovaryParts.see, ovaryParts.clear, ovules.lit, ovules.faded, ovules.one, pistil.styleLit, pistil.styleSee, pistil.stigmaLit,
      stamenParts.see, stamenParts.antherLit, stamenParts.filamentLit, stamenParts.halo, sepals.see, grains, grain, ...tubes, tip, male, female, flash, ring]) o.visible = false;
    for (const p of petals) p.see.visible = p.brown.visible = false;
    return { root, head, sepals, petals, ovary, ovaryParts, ovules, top, pistil, stamens, stamenParts, grains, grain, tubes, tip, male, female, flash, ring };
  };
  /** a tube from a to b (a unit cylinder of the rig, standing on its foot), in the parent's frame */
  const span = (m: any, a: V3, b: V3) => {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
    m.visible = len > 1e-4;
    if (!m.visible) return;
    m.position.set(a[0], a[1], a[2]);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    m.scale.set(1, len, 1);
  };

  /** The tomato flower as a big teaching model on a stand (the storyboard's stills). cut: the front half of the
   *  petals, sepals and ovary wall turns into a faint ghost; openCone: the three front anthers too, so the style and
   *  the tube inside the cone show; children[1] is the head (rotation.x tilts it toward the camera). */
  const tomatoFlower = (o: { cut?: boolean; ovaryClear?: boolean; glowAnthers?: boolean; stigmaRing?: boolean; wilt?: number; openCone?: boolean } = {}) => {
    const r = flowerRig();
    if (o.cut) {
      r.sepals.front.visible = false; r.sepals.see.visible = true;
      for (const p of r.petals) if (p.front) { p.yellow.visible = false; p.see.visible = true; }
      r.ovaryParts.front.visible = false;
      (o.ovaryClear ? r.ovaryParts.clear : r.ovaryParts.see).visible = true;
    }
    if (o.openCone) { r.stamenParts.front.visible = false; r.stamenParts.see.visible = true; }
    if (o.glowAnthers) r.stamenParts.halo.visible = true;
    if (o.ovaryClear) { r.ovules.all.visible = false; r.ovules.lit.visible = true; }
    if (o.stigmaRing) r.ring.visible = true;
    if ((o.wilt ?? 0) > 0.5) for (const p of r.petals) { p.yellow.visible = p.see.visible = false; p.brown.visible = true; }
    return r.root;
  };

  /** a tomato fruit: green (0) to yellow to red (1), with its green calyx; half = cut face toward +z */
  const tomatoColour = (ripe: number) => {
    const c = new THREE.Color(COL.tomatoGreen).lerp(new THREE.Color('#e7c04e'), Math.min(1, ripe * 2)).lerp(new THREE.Color(COL.tomato), Math.max(0, ripe * 2 - 1));
    return '#' + c.getHexString();
  };
  const tomatoFruit = (o: { r?: number; ripe?: number } = {}) => {
    const r = o.r ?? 0.05, col = tomatoColour(o.ripe ?? 1);
    const f = part(new THREE.SphereGeometry(r, 9, 6), col, { s: [1, 0.85, 1] }, { amount: 0.6, shade: 0.3 });
    const cal: any[] = [];
    for (let i = 0; i < 5; i++) { const s = part(leafGeo(r * 0.7, r * 0.25, { fold: 0.2, droop: 0.4 }), COL.forest, { r: [0, (i / 5) * 6.28, 0.2], p: [0, r * 0.83, 0] }, { seed: i }); cal.push(s); }
    return solid([f, ...cal], 'shiny');
  };
  /** a ripe tomato cut in half: skin, flesh, core, 4 jelly chambers with seeds; the cut face looks at +z */
  const tomatoHalf = (r = 0.12) => {
    const back = new THREE.SphereGeometry(r, 12, 8, Math.PI, Math.PI); back.scale(1, 0.85, 1);
    const face = disc(r, 6, 20, (x, y) => {
      const d = Math.hypot(x, y / 0.85) / r, a = Math.atan2(y, x) + Math.PI / 4, sector = Math.abs(((a % (Math.PI / 2)) + Math.PI / 2) % (Math.PI / 2) - Math.PI / 4);
      if (d > 0.9) return COL.tomato;
      if (d < 0.22) return '#f1a083';
      if (d > 0.35 && d < 0.78 && sector < 0.5) return COL.jelly;
      return '#e9765c';
    });
    face.scale(1, 0.85, 1);
    const seeds: any[] = [];
    for (let k = 0; k < 4; k++) for (let i = 0; i < 4; i++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI / 4 + (i - 1.5) * 0.18, d = r * (0.45 + (i % 2) * 0.15);
      seeds.push(part(ball(0.009, 0), '#f3e6b4', { s: [1.3, 1, 0.5], p: [Math.cos(a) * d, Math.sin(a) * d * 0.85, 0.004] }, { seed: k * 4 + i }));
    }
    return group(solid([part(back, COL.tomato, {}, { amount: 0.5, shade: 0.3 }), face, ...seeds], 'shiny'));
  };

  /** a seed of the tomato: a flat, pale oval (size: its half length) */
  const seedPart = (p: V3, size: number, seed = 1) => part(ball(size, 1), '#f3e6b4', { s: [1.3, 1, 0.5], p }, { seed, amount: 0.5 });
  /** inside a fruit of radius r: n places of its ovules, which turn into seeds (around the core, at three heights) */
  const fruitSeedAt = (r: number, n = 12): V3[] => {
    const out: V3[] = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + 0.2; out.push([Math.cos(a) * r * 0.5, ((i % 3) - 1) * r * 0.24, Math.sin(a) * r * 0.5]); }
    return out;
  };

  /** a pinnate tomato leaf: a rachis with 5 toothed leaflets, along +x */
  const tomatoLeafParts = (len: number, seed: number) => {
    const parts: any[] = [part(cyl(0.003, 0.004, len, 4), COL.forest, { r: [0, 0, Math.PI / 2], p: [len / 2, 0, 0] })];
    for (let i = 0; i < 5; i++) {
      const x = len * (0.3 + 0.17 * i), s = len * (0.32 + 0.04 * i);
      if (i === 4) { parts.push(part(leafGeo(s, s * 0.5, { teeth: 4, toothDepth: 0.25, fold: 0.2, droop: 0.2 }), COL.leaf, { p: [len, 0, 0] }, { seed: seed + i })); break; }
      for (const side of [-1, 1]) parts.push(part(leafGeo(s, s * 0.5, { teeth: 4, toothDepth: 0.25, fold: 0.2, droop: 0.25 }), COL.leaf, { r: [0, side * 1.1, -0.1], p: [x, 0, 0] }, { seed: seed + i * 2 + side }));
    }
    return parts;
  };
  /** a small yellow star flower (on the tomato plant) */
  const smallFlower = (p: V3, colour: string = COL.petal, r = 0.018) => {
    const parts: any[] = [];
    for (let i = 0; i < 5; i++) parts.push(part(leafGeo(r, r * 0.45, { fold: 0.1, droop: 0.2, tip: 0.6 }), colour, { r: [0, (i / 5) * 6.28, -0.3], p }, { seed: i, amount: 0.5 }));
    parts.push(part(cone(r * 0.25, r * 0.6, 5), COL.anther, { r: [Math.PI, 0, 0], p: [p[0], p[1] - r * 0.15, p[2]] }));
    return parts;
  };
  /** the whole tomato plant (stem, compound leaves, flower bunches, fruits on short stalks from the stem, and roots
   *  below the soil when asked: drawn flat on the plane z = 0, for a pot cut open in front); fruits = [{ p, ripe, r }] */
  const tomatoPlant = (o: { fruits?: { p: V3; ripe: number; r?: number }[]; roots?: { len: number; width: number } } = {}) => {
    const h = 0.75, main = stemPath(h, 0, 0.02), parts: any[] = [part(tube(main, 0.012, 6), COL.forest)];
    const sides: { t: number; a: number; len: number }[] = [{ t: 0.25, a: 0.4, len: 0.22 }, { t: 0.38, a: 2.6, len: 0.24 }, { t: 0.52, a: 4.4, len: 0.22 }, { t: 0.66, a: 1.2, len: 0.2 }, { t: 0.8, a: 3.4, len: 0.17 }, { t: 0.92, a: 5.6, len: 0.13 }];
    sides.forEach((s, i) => { const p = along(main, s.t); for (const q of tomatoLeafParts(s.len, i * 20)) { q.rotateZ(0.35); q.rotateY(s.a); q.translate(p[0], p[1], p[2]); parts.push(q); } });
    // flower bunches
    for (const [t, a] of [[0.6, 0.9], [0.88, 2.2]] as const) {
      const p = along(main, t), d: V3 = [Math.cos(a) * 0.08, p[1] - 0.02, -Math.sin(a) * 0.08];
      parts.push(part(tube([p, [p[0] + d[0] * 0.6, p[1] + 0.02, p[2] + d[2] * 0.6], d], 0.003, 4), COL.forest));
      for (let k = 0; k < 3; k++) parts.push(...smallFlower([d[0] + (k - 1) * 0.025, d[1] - 0.015 - (k % 2) * 0.01, d[2] + (k - 1) * 0.01]));
    }
    for (const f of o.fruits ?? []) {
      const r = f.r ?? 0.045, top: V3 = [f.p[0], f.p[1] + r * 0.8, f.p[2]], s = along(main, Math.min(0.95, (top[1] + 0.05) / h));
      parts.push(part(tube([s, [(s[0] + top[0]) / 2, top[1] + 0.035, (s[2] + top[2]) / 2], top], 0.0032, 4), COL.forest));
    }
    const g = group(solid(parts, 'leaf'));
    for (const f of o.fruits ?? []) { const m = tomatoFruit({ r: f.r ?? 0.045, ripe: f.ripe }); m.position.set(f.p[0], f.p[1], f.p[2]); g.add(m); }
    if (o.roots) g.add(rootsFlat({ len: o.roots.len, width: o.roots.width, spread: 1.2, thick: 1.7, n: 9, fine: true, seed: 5 }));
    return g;
  };
  /** a pollen grain; tube = a list of points for the pollen tube grown so far */
  const pollen = (tubePts?: V3[]) => {
    const parts = [part(ball(0.006, 1), COL.anther, {}, { amount: 0.5 })];
    if (tubePts && tubePts.length > 1) parts.push(part(tube(tubePts, 0.0022, 4, 20), '#f3e3a8'));
    return solid(parts, 'glow');
  };

  return { flowerRig, span, seedPart, fruitSeedAt, tomatoFlower, tomatoColour, tomatoFruit, tomatoHalf, tomatoLeafParts, smallFlower, tomatoPlant, pollen };
}

export type Tomato = ReturnType<typeof createTomato>;
