// Experiment 3's own models (copied from the storyboard block-outs of src/lib/models and made real): the chick in
// parts that move (head, beak, wings, legs, eyes open or shut) so one model shows every behaviour of the logic's
// profile; the cage split into its frame, its clear walls, a misted copy of the walls, drops of condensation and the
// lid, so the scene can fog cage 2 day by day and lift its lid off; the lamp with its beam; the dark of a cage
// without light; frost and warm air. Each is a function of its look, never of time (scene.ts moves them).
import type { BufferGeometry, CircleGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial } from 'three';
import type { Models } from '$lib/models';
import type { V3 } from '$lib/models/kit';

export const CAGE = { w: 0.8, d: 0.62, h: 0.5, floor: 0.03 } as const;

/** a chick facing +x, standing on y = 0, in parts the scene moves */
export type Chick = {
  root: Group;
  /** the body (with the wings): its centre is the pivot (fluffing, breathing, lying) */
  body: Group;
  /** the head, its pivot at the neck: pecking, stretching, drooping */
  head: Group;
  /** the lower half of the beak, its pivot at the corner of the mouth: panting, chirping */
  jaw: Group;
  wings: [Group, Group];
  legs: [Mesh, Mesh];
  eyes: Mesh;
  shut: Mesh;
  shadow: Mesh<CircleGeometry, MeshBasicMaterial>;
  /** the material of its feathers (the scene makes it paler) */
  feather: MeshStandardMaterial;
};
export const CHICK = { bodyY: 0.085, neck: [0.05, 0.135, 0] as V3 };

/** own: the feathers get a material of their own (chick B turns paler); chick A shares the kit's */
export function chickModel(m: Models, seed: number, own: boolean): Chick {
  const { M } = m, { part, ball, box, cyl, cone, group, COL } = M;
  const feather = own ? M.lp.faceted({ smooth: true, roughness: 0.78 }) : M.mat('solid');
  const fur = (parts: BufferGeometry[]) => M.mesh(M.merge(parts), feather);
  const soft = { jit: 0.005, seed, amount: 0.6, shade: 0.35 };
  const root = group();

  // the body, a little long and round, with a short tuft of a tail
  const body = group(fur([
    part(ball(0.07, 1), COL.chick, { s: [1.15, 0.95, 1] }, soft),
    part(cone(0.026, 0.05, 5), COL.chick, { r: [0, 0, 1.0], p: [-0.078, 0.022, 0] }, { amount: 0.6, seed: seed + 3 }),
  ]));
  body.position.y = CHICK.bodyY;
  const wing = (s: number): Group => {
    const w = group(fur([part(ball(0.045, 0), COL.chick, { s: [1.15, 0.6, 0.3], r: [0, 0, 0.3], p: [-0.022, -0.018, s * 0.012] }, { amount: 0.6, shade: 0.3, seed: seed + 5 })]));
    w.position.set(0.005, 0.014, s * 0.058);
    body.add(w);
    return w;
  };
  const wings: Chick['wings'] = [wing(-1), wing(1)];

  // the head on its neck: eyes (open, or shut as short lines), the beak in two halves
  const head = group(fur([
    part(ball(0.045, 1), COL.chick, { p: [0.01, 0.03, 0] }, { ...soft, seed: seed + 1 }),
    part(ball(0.035, 1), COL.chick, { p: [-0.008, -0.003, 0], s: [0.94, 1.15, 0.86] }, soft),
  ]));
  head.position.set(...CHICK.neck);
  const eyes = M.solid([-1, 1].map((s) => part(ball(0.0068, 0), COL.ink, { p: [0.041, 0, s * 0.033] })), 'shiny', { cast: false });
  eyes.position.y = 0.043;
  const shut = M.solid([-1, 1].map((s) => part(box(0.015, 0.0032, 0.004), COL.ink, { p: [0.041, 0.041, s * 0.035], r: [0, s * 0.35, 0] })), 'solid', { cast: false });
  const beak = M.solid([part(cone(0.012, 0.03, 4), COL.beak, { r: [0, 0, -Math.PI / 2], p: [0.067, 0.027, 0] })], 'solid', { cast: false });
  const jaw = group(M.solid([part(cone(0.009, 0.024, 4), COL.beak, { r: [0, 0, -Math.PI / 2], p: [0.012, -0.004, 0] })], 'solid', { cast: false }));
  jaw.position.set(0.052, 0.024, 0);
  head.add(eyes, shut, beak, jaw);

  const leg = M.solid([
    part(cyl(0.005, 0.005, 0.045, 4), COL.beak, { p: [0.005, 0.0225, 0] }),
    ...[-0.5, 0, 0.5].map(a => part(box(0.024, 0.004, 0.005), COL.beak, { r: [0, a, 0], p: [0.016, 0.002, -a * 0.014] })),
  ], 'solid');
  const legs: Chick['legs'] = [leg, leg.clone()];
  legs[0].position.z = -0.026;
  legs[1].position.z = 0.026;

  // A soft contact shadow travels with the feet; walking needn't redraw the garden's two shadow maps.
  const disc = new M.THREE.CircleGeometry(1, 20);
  const rgba = new Float32Array(disc.attributes.position.count * 4).fill(1);
  for (let i = 1; i < disc.attributes.position.count; i++) rgba[i * 4 + 3] = 0;
  disc.setAttribute('color', new M.THREE.BufferAttribute(rgba, 4));
  const shadow = new M.THREE.Mesh(disc, new M.THREE.MeshBasicMaterial({ color: '#503c29', vertexColors: true, transparent: true, depthWrite: false }));
  shadow.visible = false;
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(0.11, 0.079, 1);
  root.add(shadow, body, head, ...legs);
  return { root, body, head, jaw, wings, legs, eyes, shut, feather, shadow };
}

/** a cage's frame and bedding (the frame's colour: green for cage 1, orange for cage 2) */
export function cageFrame(m: Models, frame: string, seed: number) {
  const { M } = m, { part, box } = M, { w, d, h } = CAGE, t = 0.03;
  const parts: any[] = [part(box(w, 0.03, d), frame, { p: [0, 0.015, 0] }, { amount: 0.5 })];
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) parts.push(part(box(t, h, t), frame, { p: [x * (w / 2), h / 2, z * (d / 2)] }, { amount: 0.5 }));
  for (const [x, z, sx, sz] of [[0, -d / 2, w, t], [0, d / 2, w, t], [-w / 2, 0, t, d], [w / 2, 0, t, d]]) parts.push(part(box(sx, t, sz), frame, { p: [x, h, z] }, { amount: 0.5 }));
  // bedding: wood shavings
  const R = M.K.rng(4 + seed);
  for (let i = 0; i < 46; i++) parts.push(part(box(0.04, 0.008, 0.016), '#e8d2a2', { r: [0, R.range(0, 3), 0], p: [R.range(-w / 2 + 0.05, w / 2 - 0.05), 0.034, R.range(-d / 2 + 0.05, d / 2 - 0.05)] }, { seed: i, amount: 0.8 }));
  return M.solid(parts);
}

/** the clear walls of a cage; misted: walls of their own material, whose opacity the scene sets (0.1 clear … 0.5) */
export function cageWalls(m: Models, misted = false) {
  const { M, common } = m, { w, d, h } = CAGE;
  const walls = common.glassWalls(w - 0.01, h, d - 0.01, false, 0.1);
  if (misted) walls.material = new M.THREE.MeshStandardMaterial({ color: '#f4f7f8', flatShading: true, roughness: 0.3, metalness: 0, transparent: true, opacity: 0.1, depthWrite: false, side: M.THREE.DoubleSide });
  return walls;
}

/** drops of condensation on the inside of the front and side walls; share 0..1 of them */
export function cageDrops(m: Models, share: number, seed: number) {
  const { M } = m, { part, ball } = M, { w, d, h } = CAGE, R = M.K.rng(30 + seed), parts: any[] = [];
  const n = Math.round(60 * share);
  for (let i = 0; i < n; i++) {
    const front = R() < 0.7, u = R.range(-w / 2 + 0.03, w / 2 - 0.03), v = R.range(-d / 2 + 0.03, d / 2 - 0.03), y = R.range(h * 0.3, h - 0.03), r = R.range(0.003, 0.006);
    const p: V3 = front ? [u, y, d / 2 - 0.009] : [(R() < 0.5 ? -1 : 1) * (w / 2 - 0.009), y, v];
    parts.push(part(ball(r, 0), '#e4eef1', { p, s: front ? [1, 1.5, 0.5] : [0.5, 1.5, 1] }, { amount: 0.3, seed: i }));
  }
  return M.solid(parts, 'glow', { cast: false });
}
/** one drop running down the inside of the front wall, with its trail (the scene moves it) */
export function drip(m: Models) {
  const { M } = m;
  return M.solid([M.part(M.ball(0.0065, 0), '#e4eef1', { s: [0.9, 1.7, 0.6] }, { amount: 0.3 }), M.part(M.box(0.0035, 0.05, 0.002), '#eef4f6', { p: [0, 0.028, 0] }, { amount: 0.2 })], 'glow', { cast: false });
}

/** the lid of a cage: a slab a little larger than the top, with a handle */
export function lidModel(m: Models, frame: string) {
  const { M } = m, { part, box } = M, { w, d } = CAGE;
  return M.solid([part(box(w + 0.04, 0.025, d + 0.04), frame, { p: [0, 0.012, 0] }, { amount: 0.4 }), part(box(0.1, 0.02, 0.03), M.COL.ink, { p: [0, 0.035, 0] })]);
}

/** a desk lamp (the shade toward +x), its bulb off (pale glass) or on (glowing, with a soft beam and a pool of light) */
export function lampModel(m: Models) {
  const { M } = m, { part, cyl, cone, ball, COL } = M;
  const body = M.solid([
    part(cyl(0.06, 0.07, 0.02, 8), COL.ink, { p: [0, 0.01, 0] }, { amount: 0.5 }),
    part(cyl(0.008, 0.008, 0.34, 5), COL.metal, { p: [0, 0.18, 0] }),
    part(cyl(0.008, 0.008, 0.2, 5), COL.metal, { r: [0, 0, -1.2], p: [0.09, 0.38, 0] }),
    part(cone(0.07, 0.09, 8), COL.accent, { r: [0, 0, 2.6], p: [0.2, 0.39, 0] }, { amount: 0.5 }),
  ], 'shiny');
  const off = M.solid([part(ball(0.026, 1), '#e9e3d4', { p: [0.215, 0.36, 0] }, { amount: 0.2 })], 'solid', { cast: false });
  const on = M.solid([part(ball(0.026, 1), '#fff1c2', { p: [0.215, 0.36, 0] }, { amount: 0.2 })], 'bright', { cast: false });
  const beamGeo = new M.THREE.ConeGeometry(0.16, 0.32, 10, 1, true);
  beamGeo.translate(0, -0.16, 0);
  const beam = new M.THREE.Mesh(beamGeo, new M.THREE.MeshBasicMaterial({ color: '#ffe6a6', transparent: true, opacity: 0.14, depthWrite: false, side: M.THREE.DoubleSide }));
  beam.position.set(0.215, 0.35, 0);
  beam.rotation.z = 0.35;
  beam.renderOrder = 4;
  const pool = new M.THREE.Mesh(new M.THREE.CircleGeometry(0.15, 12), new M.THREE.MeshBasicMaterial({ color: '#ffe9b0', transparent: true, opacity: 0.2, depthWrite: false }));
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(0.3, 0.04, 0);
  pool.renderOrder = 4;
  return { group: M.group(body, off, on, beam, pool), off, on, beam, pool };
}

/** a box filling a cage, see-through: dark (no lamp: darker day by day), warm or cool (heat, cold); the scene sets
 *  its opacity */
export function airBox(m: Models, colour: string) {
  const { M } = m, { w, d, h } = CAGE;
  const g = new M.THREE.BoxGeometry(w - 0.02, h - 0.035, d - 0.02);
  g.translate(0, (h - 0.035) / 2 + 0.032, 0);
  const box = new M.THREE.Mesh(g, new M.THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity: 0, depthWrite: false, side: M.THREE.DoubleSide }));
  box.renderOrder = 5;
  return box;
}

/** frost: small ice crystals on the cage's floor and along the foot of its walls */
export function frostBits(m: Models) {
  const { M } = m, { part } = M, R = M.K.rng(41), parts: any[] = [], { w, d } = CAGE;
  const oct = (s: number) => new M.THREE.OctahedronGeometry(s, 0);
  for (let i = 0; i < 90; i++) {
    const edge = R() < 0.6, s = R.range(0.006, 0.012), a = R.range(0, 3);
    let x = R.range(-w / 2 + 0.03, w / 2 - 0.03), z = R.range(-d / 2 + 0.03, d / 2 - 0.03), y = 0.04;
    if (edge) {
      if (R() < 0.5) z = (R() < 0.5 ? -1 : 1) * (d / 2 - 0.02);
      else x = (R() < 0.5 ? -1 : 1) * (w / 2 - 0.02);
      y = 0.04 + R() ** 2 * 0.12;
    }
    parts.push(part(oct(s), '#eef6fb', { p: [x, y, z], r: [0, a, 0], s: [1, edge ? 0.8 : 0.35, 1] }, { amount: 0.4, seed: i }));
  }
  return M.solid(parts, 'glow', { cast: false });
}

/** a wavy ribbon of warm air, rising and fading (the scene moves it) */
export function ribbon(m: Models, i: number) {
  const { M } = m, list: V3[][] = [], n = 8, h = 0.24, w = 0.02;
  for (let j = 0; j < n; j++) {
    const y0 = (j / n) * h, y1 = ((j + 1) / n) * h, x0 = Math.sin(j * 1.1 + i) * 0.014, x1 = Math.sin((j + 1) * 1.1 + i) * 0.014;
    const w0 = w * Math.sin((Math.PI * j) / n + 0.2), w1 = w * Math.sin((Math.PI * (j + 1)) / n + 0.2);
    list.push([[x0 - w0, y0, 0], [x0 + w0, y0, 0], [x1 + w1, y1, 0]], [[x0 - w0, y0, 0], [x1 + w1, y1, 0], [x1 - w1, y1, 0]]);
  }
  const geo = M.tris(list);
  geo.computeVertexNormals();
  const mesh = new M.THREE.Mesh(geo, M.glassMat(0.5, '#ffc078'));
  mesh.renderOrder = 3;
  return mesh;
}
