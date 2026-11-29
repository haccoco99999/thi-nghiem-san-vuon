// Experiment 2's own pieces on top of the shared models: where the leaves of the potted plant are (for the close-up,
// the molecules and the beads), the fertiliser bag with its printed word, molecules that stay bright when the light
// dims, the shade that dims the view for respiration, and the sun for photosynthesis. Everything is made once, at
// build time, from the build's own kit (so its materials and textures go with the group at a reset).
import { createModels, TABLE_Y, type Models } from '$lib/models';
import type { V3 } from '$lib/models/kit';
import { EXTRA } from './texts';

const Y = TABLE_Y;
/** the pot (common.pot): top radius, height; the plant stands at SOIL_Y (its soilY) */
export const POT_R = 0.17, POT_H = 0.3, SOIL_Y = Y + POT_H - 0.035;
/** the plant (plants.leafyPlant): its height, its leaves, the leaf the close-up looks at */
const PLANT_H = 0.42, LEAVES = 8;
export const CLOSE_LEAF = 2;
/** the plant's freshness after 0, 1, 2, 3, 4 of the four parts are done (pale and small → full and green) */
export const FRESH = [0.1, 0.35, 0.55, 0.75, 1];

// the plant's stem and leaves as plants.leafyPlant draws them (stemPath(0.42, 0, 0.02), along, leafAt), as plain math
// so the lab and the overlay can find the leaves without the 3D kit
const STEM: V3[] = Array.from({ length: 6 }, (_, k): V3 => {
  const t = k / 5;
  return [0.02 * t * PLANT_H + Math.sin(t * 5) * 0.004, SOIL_Y + PLANT_H * t, Math.cos(t * 4) * 0.003];
});
/** a point on the stem, t = 0 (the soil) .. 1 (the top), in the spot's frame */
export const stemAt = (t: number): V3 => {
  const f = Math.min(1, Math.max(0, t)) * (STEM.length - 1), i = Math.min(STEM.length - 2, Math.floor(f)), u = f - i, a = STEM[i], b = STEM[i + 1];
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
};
/** where leaf i joins the stem (0..1 along it) */
export const leafT = (i: number) => 0.3 + 0.68 * (i / (LEAVES - 1));
/** the middle of leaf i's blade at freshness f */
export const leafCentre = (i: number, f: number): V3 => {
  const p = stemAt(leafT(i)), a = i * 2.4 + 0.6;
  const size = (0.11 + 0.05 * f) * (1.1 - 0.35 * (i / LEAVES)), tilt = 0.25 + 0.3 * f, r = 0.035 + (size / 2) * Math.cos(tilt);
  return [p[0] + r * Math.cos(a), p[1] + (size / 2) * Math.sin(tilt) + 0.012, p[2] - r * Math.sin(a)];
};
export const LEAF_COUNT = LEAVES;

/** the molecules of the close-up: two in the air beside the leaf (one of each gas, always there) and two on the leaf
 *  (the gas that went in and the one the leaf gives back), as offsets from the leaf's middle */
export type GasId = 'o2-env' | 'co2-env' | 'o2-leaf' | 'co2-leaf';
const GAS_AT: Record<GasId, V3> = { 'o2-env': [-0.15, 0.06, 0.05], 'co2-env': [0.16, 0.05, -0.03], 'o2-leaf': [-0.024, 0.014, 0.014], 'co2-leaf': [0.03, 0.016, -0.004] };
/** the leaf's middle the close-up is framed on (the leaf at mid freshness: the view does not move as the plant grows) */
export const CLOSE_AT = leafCentre(CLOSE_LEAF, FRESH[2]);
export const gasPoint = (id: GasId, fresh: number): V3 => {
  const c = id.endsWith('env') ? CLOSE_AT : leafCentre(CLOSE_LEAF, FRESH[Math.max(0, Math.min(4, fresh))]), o = GAS_AT[id];
  return [c[0] + o[0], c[1] + o[1], c[2] + o[2]];
};

export type Exp2Models = ReturnType<typeof createExp2Models>;

export function createExp2Models(kits: any) {
  const m: Models = createModels(kits);
  const { M, plants } = m;
  const { THREE, K, COL, part, ball, box, cone, cyl, group, solid } = M;
  /** molecules drawn after the shade (renderOrder), so they stay bright when the light dims around the leaf */
  const molMat = M.lp.faceted({ glow: 0.32 });
  molMat.transparent = true;
  const molecule = (kind: 'o2' | 'co2', s = 1) => {
    const r = 0.03 * s, parts = kind === 'o2'
      ? [part(ball(r, 1), COL.o, { p: [-r * 0.75, 0, 0] }), part(ball(r, 1), COL.o, { p: [r * 0.75, 0, 0] })]
      : [part(ball(r * 1.05, 1), COL.c, {}), part(ball(r * 0.85, 1), COL.o, { p: [-r * 1.55, 0, 0] }), part(ball(r * 0.85, 1), COL.o, { p: [r * 1.55, 0, 0] })];
    const mol = M.mesh(M.merge(parts), molMat, { cast: false });
    mol.renderOrder = 5;
    return mol;
  };

  /** the fertiliser bag with "PHÂN BÓN" printed on its paper label */
  const bag = () => {
    const b = part(box(0.16, 0.2, 0.07), '#d9c7a0', { p: [0, 0.1, 0] }, { jit: 0.008, seed: 3, amount: 0.8 });
    const fold = part(box(0.17, 0.03, 0.05), '#cdb98f', { p: [0, 0.205, 0] }, { amount: 0.6 });
    const tex = K.canvasTex(256, 160, (ctx: any, W: number, H: number) => {
      ctx.fillStyle = '#fffaf0'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#3f7d62'; ctx.fillRect(0, 0, W, H * 0.22);
      ctx.fillStyle = '#22303c'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `700 ${Math.round(H * 0.34)}px "Oswald"`;
      ctx.fillText(EXTRA.bag, W / 2, H * 0.6);
      ctx.fillStyle = COL.mineral;
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(W * (0.3 + i * 0.1), H * 0.88, H * 0.04, 0, Math.PI * 2); ctx.fill(); }
    });
    const label = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.075), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
    label.position.set(0, 0.11, 0.0365);
    return group(solid([b, fold]), label);
  };
  /** a little heap of mineral granules (on the soil after the bag has tipped) */
  const granules = () => {
    const R = K.rng(7), parts: any[] = [];
    for (let i = 0; i < 14; i++) parts.push(part(ball(0.007, 0), i % 3 ? COL.mineral : '#c48a2c', { p: [R.range(-0.07, 0.07), 0.004, R.range(0, 0.08)] }, { seed: i }));
    return solid(parts, 'bright', { cast: false });
  };

  /** the dark around everything for respiration (and a warm wash for photosynthesis): a big sphere seen from inside,
   *  drawn over the scene; the camera is always inside it */
  const shade = (colour: string, additive = false) => {
    const mat = new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity: 0, depthWrite: false, depthTest: false, side: THREE.BackSide, fog: false });
    if (additive) mat.blending = THREE.AdditiveBlending;
    const s = new THREE.Mesh(new THREE.SphereGeometry(7, 12, 8), mat);
    s.renderOrder = 1;
    s.frustumCulled = false;
    return s;
  };

  /** a low-poly sun with short rays (photosynthesis in bright light) */
  const sun = () => {
    const parts = [part(ball(0.05, 1), '#f6c64a', {}, { amount: 0.4 })];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      parts.push(part(cone(0.013, 0.04, 4), '#f2b23a', { r: [0, 0, a - Math.PI / 2], p: [Math.cos(a) * 0.075, Math.sin(a) * 0.075, 0] }, { amount: 0.3 }));
    }
    const s = M.mesh(M.merge(parts), molMat, { cast: false });
    s.renderOrder = 5;
    return s;
  };
  /** the moon for the dark (respiration) */
  const moon = () => {
    const parts = [part(ball(0.04, 1), '#eef0f4', {}, { amount: 0.3 }), part(ball(0.012, 0), '#cfd5de', { p: [0.012, 0.01, 0.034] }), part(ball(0.009, 0), '#cfd5de', { p: [-0.016, -0.012, 0.034] })];
    const s = M.mesh(M.merge(parts), molMat, { cast: false });
    s.renderOrder = 5;
    return s;
  };

  /** a bead of water or of minerals, bright, on the way from the roots to the leaves */
  const bead = (kind: 'water' | 'minerals') => {
    const b = M.mesh(M.merge([part(ball(kind === 'water' ? 0.011 : 0.009, 0), kind === 'water' ? COL.water : COL.mineral, {}, { amount: 0.4 })]), molMat, { cast: false });
    b.renderOrder = 5;
    return b;
  };

  /** a small stand under the pot's place: the observation table's card */
  const stand = (word: string) => M.card(word, { w: 0.46, d: 0.12 });

  /** the roots for the cut pot (drawn on the soil's cut face) */
  const roots = () => plants.rootsFlat({ len: 0.19, spread: 1.1, width: 0.11, fine: true, n: 7, seed: 4 });

  return { m, M, THREE, molecule, bag, granules, shade, sun, moon, bead, stand, roots, cyl };
}
