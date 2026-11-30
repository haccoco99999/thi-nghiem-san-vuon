// Experiment 4's own models, made from the storyboard's block-outs (src/lib/models/animals.ts): the white lab rat with
// a head that can nod and a skin that can turn see-through (its own material, so only this rat fades), the organs
// inside it (airway, lungs, stomach, bladder), its droppings and a small puddle of urine, the shade that dims the
// light, and the beads of the six streams. Everything is made per build and lives in the experiment's group, so a
// reset frees it.
import type { Models } from '$lib/models';
import type { V3 } from '$lib/models/kit';

/** the rat's size on the table (the storyboard's rat is a little small for the table shot) */
export const RAT_S = 1.3;
/** points of the rat's own frame (facing +x, unscaled): the nose, the mouth, the airway, the lungs, the rear */
export const RAT_PTS = {
  nose: [0.275, 0.084, 0] as V3,
  mouth: [0.25, 0.062, 0] as V3,
  throat: [0.12, 0.082, 0] as V3,
  fork: [0.07, 0.09, 0] as V3,
  lungs: [0.03, 0.095, 0.034] as V3,
  rear: [-0.2, 0.05, 0] as V3,
};
/** the airway, nose to the fork of the bronchi (the O₂ travels along it) */
export const AIRWAY: V3[] = [RAT_PTS.nose, [0.235, 0.078, 0], [0.18, 0.074, 0], RAT_PTS.throat, RAT_PTS.fork];
/** the neck, where the head turns */
const NECK: V3 = [0.12, 0.09, 0];

export type Rat = {
  /** placed, turned and scaled by the scene */
  root: any;
  /** moves with the steps and the breath */
  body: any;
  /** nods while eating and drinking */
  head: any;
  /** inside, seen through the skin */
  organs: any;
  lungs: any;
  /** the skin's own material: opacity 1 (white fur) down to see-through */
  skin: any;
  /** the four feet, for the steps */
  feet: any[];
};

export function createRat(m: Models, seed = 3): Rat {
  const { M } = m;
  const { COL, part, ball, cyl, tube, group, solid, mesh, merge, lp } = M;
  const skin = lp.faceted();
  skin.transparent = true;
  const fur = (geo: any, t: any, s: number) => part(geo, COL.fur, t, { jit: 0.006, seed: seed + s, amount: 0.4, shade: 0.35 });
  const skinMesh = (parts: any[]) => mesh(merge(parts), skin);

  // the body: chest and belly, the round haunch, the neck
  const bodySkin = skinMesh([
    fur(ball(0.09, 1), { s: [1.7, 0.9, 1], p: [0.01, 0.085, 0] }, 0),
    fur(ball(0.075, 1), { s: [1.2, 1.02, 1.18], p: [-0.085, 0.084, 0] }, 1),
    fur(ball(0.05, 1), { s: [1.2, 1, 1.05], p: [0.105, 0.094, 0] }, 2),
  ]);
  const tail = solid([part(tube([[-0.17, 0.06, 0], [-0.26, 0.032, -0.03], [-0.34, 0.016, -0.085], [-0.41, 0.012, -0.16], [-0.43, 0.01, -0.24]], 0.0075, 5, 18), COL.pink, {}, { amount: 0.5 })]);
  const feet: any[] = [];
  for (const s of [-1, 1]) {
    // [x, z, foot radius, foot length]: the front foot, then the longer hind foot. Each foot carries its leg, in fur
    // (the skin's material, so it fades with the skin), from the foot up into the body: without it the body seemed to
    // hover over four loose pink pads.
    for (const [x, z, r, len] of [[0.1, s * 0.048, 0.013, 1.7], [-0.1, s * 0.058, 0.014, 1.9]]) {
      const pad = solid([part(ball(r, 0), COL.pink, { s: [len, 0.5, 1.1] }, { amount: 0.5 })]);
      const leg = skinMesh([part(cyl(0.015, 0.008, 0.05, 6), COL.fur, { p: [0, 0.03, 0] }, { jit: 0.0015, seed: seed + 7 + x * 10 + s, amount: 0.4, shade: 0.35 })]);
      const foot = group(pad, leg);
      foot.position.set(x, 0.007, z);
      feet.push(foot);
    }
  }
  const body = group(bodySkin, tail);

  // the head, in the neck's frame: skull and snout, the pink nose and ears, small dark-red eyes, whiskers
  const P = (p: V3): V3 => [p[0] - NECK[0], p[1] - NECK[1], p[2] - NECK[2]];
  const headSkin = skinMesh([
    fur(ball(0.055, 1), { s: [1.4, 0.95, 0.95], p: P([0.185, 0.093, 0]) }, 3),
    fur(ball(0.032, 1), { s: [1.45, 0.88, 0.9], p: P([0.24, 0.083, 0]) }, 4),
  ]);
  const face = [part(ball(0.012, 0), COL.pink, { p: P(RAT_PTS.nose) })];
  for (const s of [-1, 1]) {
    face.push(part(ball(0.027, 0), COL.pink, { s: [0.35, 1, 1], r: [0, s * 0.5, 0.1], p: P([0.165, 0.15, s * 0.04]) }, { amount: 0.5 }));
    face.push(part(ball(0.0075, 0), '#8a2f3a', { p: P([0.224, 0.112, s * 0.037]) }));
    for (const a of [-0.25, 0.05, 0.35]) {
      face.push(part(cyl(0.0011, 0.0011, 0.07, 3), '#d8d0c6', { r: [0, s * 0.35, Math.PI / 2 + a], p: P([0.235, 0.078 + a * 0.02, s * 0.036]) }, { amount: 0.2 }));
    }
  }
  const head = group(headSkin, solid(face));
  head.position.set(...NECK);
  body.add(head);

  // inside: the airway from the nose, the two bronchi, the lungs, the stomach, the bladder
  const red = '#e07a76';
  const inside = [
    part(tube(AIRWAY, 0.0065, 5, 16), red, {}, { amount: 0.4 }),
    part(tube([RAT_PTS.fork, [0.05, 0.087, 0.018], [0.036, 0.09, 0.03]], 0.0048, 4), red, {}, { amount: 0.4 }),
    part(tube([RAT_PTS.fork, [0.05, 0.087, -0.018], [0.036, 0.09, -0.03]], 0.0048, 4), red, {}, { amount: 0.4 }),
    part(ball(0.03, 1), '#e3b07a', { s: [1.3, 0.9, 1], p: [-0.045, 0.068, 0.012] }, { amount: 0.5 }),
    part(ball(0.017, 1), '#efd77a', { p: [-0.13, 0.05, 0] }, { amount: 0.4 }),
  ];
  const lungs = group(solid([
    part(ball(0.034, 1), '#ef9a9a', { s: [1.25, 1, 0.75], p: [0, 0, 0.034] }, { amount: 0.5 }),
    part(ball(0.034, 1), '#ef9a9a', { s: [1.25, 1, 0.75], p: [0, 0, -0.034] }, { amount: 0.5 }),
  ], 'glow'));
  lungs.position.set(RAT_PTS.lungs[0], RAT_PTS.lungs[1], 0);
  const organs = group(solid(inside, 'glow'), lungs);
  organs.visible = false;
  body.add(organs);

  const root = group(body, ...feet);
  root.scale.setScalar(RAT_S);
  root.visible = false;
  return { root, body, head, organs, lungs, skin, feet };
}

/** a few brown pellets of droppings */
export function droppings(m: Models) {
  const { part, ball, solid } = m.M;
  const at: [number, number][] = [[-0.03, 0.0], [0.0, 0.026], [0.03, -0.006], [0.012, -0.03], [-0.026, -0.03]];
  return solid(at.map(([x, z], i) => part(ball(0.013, 0), i % 2 ? '#6e4d36' : '#7a5a40', { s: [1.8, 0.85, 1], r: [0, i * 1.3, 0], p: [x, 0.01, z] }, { seed: i + 2, amount: 0.6 })));
}

/** a small flat puddle of pale yellow urine */
export function puddle(m: Models) {
  const { THREE, part, poly, merge, glassMat } = m.M;
  const pts: [number, number][] = [];
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2, r = 0.06 * (1 + 0.18 * Math.sin(i * 2.3) + 0.08 * Math.cos(i * 4.1));
    pts.push([Math.cos(a) * r * 1.35, Math.sin(a) * r]);
  }
  const geo = part(poly(pts), '#e9d36a', { r: [-Math.PI / 2, 0, 0], p: [0, 0.003, 0] }, { amount: 0.3 });
  const mesh = new THREE.Mesh(merge([geo]), glassMat(0.8, '#ecd56e'));
  mesh.receiveShadow = true;
  return mesh;
}

/** a dark see-through sphere around the table and the camera: the light dims as it darkens */
export function shade(m: Models) {
  const { THREE } = m.M;
  const mat = new THREE.MeshBasicMaterial({ color: '#141b2b', transparent: true, opacity: 0, side: THREE.BackSide, depthTest: false, depthWrite: false, fog: false });
  const s = new THREE.Mesh(new THREE.SphereGeometry(9, 12, 8), mat);
  s.renderOrder = 999;
  s.frustumCulled = false;
  s.visible = false;
  return s;
}

/** the beads of the streams: one instanced mesh of `count` beads (coloured per stream by the scene) */
export function beads(m: Models, count: number) {
  const { THREE, part, ball, merge, lp } = m.M;
  const mat = lp.faceted({ glow: 0.55 });
  const geo = merge([part(ball(0.017, 0), '#ffffff', {}, { amount: 0.25 })]);
  const inst = new THREE.InstancedMesh(geo, mat, count);
  inst.castShadow = false;
  inst.frustumCulled = false;
  const c = new THREE.Color('#ffffff');
  for (let i = 0; i < count; i++) inst.setColorAt(i, c);
  inst.visible = false;
  return inst;
}
