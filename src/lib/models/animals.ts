// Animals shared with the storyboard: the boar, the sow and the piglet (exp8). The chick (exp3) and the white lab rat
// with its see-through look (exp4) are their experiments' own final models (exp3/models.ts, exp4/models.ts); the
// butterfly and its life cycle (exp7) are in butterfly.ts. Right number of parts, simple forms, no cartoon faces (eyes
// are small dark beads).
import type { ModelKit, V3 } from './kit';

export function createAnimals(M: ModelKit) {
  const { COL, part, solid, group, ball, cyl, cone, tube } = M;

  // ---------------------------------------------------------------- pigs
  /** a pig facing +x: snout with two nostrils, folded ears, short legs with hooves, curly tail. sex: boar | sow */
  const pig = (o: { sex?: 'boar' | 'sow'; young?: number; seed?: number; glow?: boolean } = {}) => {
    const young = o.young ?? 0, seed = o.seed ?? 1, sk = o.sex === 'boar' && !young ? '#dca092' : o.sex === 'boar' ? '#e9ad9e' : COL.skin;
    const headS = 1 + young * 0.35, legL = 0.07 * (1 - young * 0.2);
    const parts: any[] = [
      part(ball(0.12, 1), sk, { s: [1.65, 1, 1.02], p: [0, legL + 0.11, 0] }, { jit: 0.01, seed, amount: 0.5, shade: 0.35 }),
      part(ball(0.075 * headS, 1), sk, { s: [1.1, 1, 1], p: [0.2, legL + 0.13, 0] }, { jit: 0.006, seed: seed + 1, amount: 0.5, shade: 0.35 }),
      part(cyl(0.036 * headS, 0.04 * headS, 0.05, 9), COL.skinDark, { r: [0, 0, Math.PI / 2], p: [0.28 + young * 0.02, legL + 0.115, 0] }, { amount: 0.4 }),
    ];
    const snoutX = 0.305 + young * 0.03;
    for (const s of [-1, 1]) {
      parts.push(part(ball(0.008, 0), '#7a4a46', { s: [0.5, 1.2, 1], p: [snoutX, legL + 0.115, s * 0.014] }));
      parts.push(part(ball(0.007, 0), COL.ink, { p: [0.25 + young * 0.02, legL + 0.17, s * 0.045 * headS] }));
      parts.push(part(M.tris([[[0.17, legL + 0.2, s * 0.03], [0.22, legL + 0.2, s * 0.07], [0.25, legL + 0.15, s * 0.085]]]), COL.skinDark, {}, {}));
      parts.push(part(M.tris([[[0.17, legL + 0.2, s * 0.03], [0.25, legL + 0.15, s * 0.085], [0.22, legL + 0.2, s * 0.07]]]), COL.skinDark, {}, {}));
      for (const x of [-0.12, 0.12]) {
        parts.push(part(cyl(0.024, 0.02, legL + 0.04, 6), sk, { p: [x, (legL + 0.04) / 2 + 0.012, s * 0.07] }, { seed: x * 10 + s }));
        parts.push(part(cyl(0.02, 0.022, 0.016, 6), COL.hoof, { p: [x, 0.008, s * 0.07] }));
      }
    }
    if (o.sex === 'sow' && !young) for (let i = 0; i < 5; i++) for (const s of [-1, 1]) parts.push(part(ball(0.007, 0), COL.skinDark, { p: [-0.1 + i * 0.05, legL + 0.012, s * 0.035] }));
    // a grown boar, told apart from the sow at a glance: two small white tusks by the snout, a dark bristly crest
    if (o.sex === 'boar' && !young) {
      for (const s of [-1, 1]) parts.push(part(cone(0.007, 0.03, 5), '#f7f2ea', { r: [s * 0.35, 0, -0.5], p: [0.275, legL + 0.1, s * 0.034] }));
      for (let i = 0; i < 6; i++) parts.push(part(cone(0.016, 0.045, 4), '#8a5a50', { r: [0, 0, 0.35], s: [1, 1, 0.6], p: [-0.12 + i * 0.045, legL + 0.235 - Math.abs(i - 2.5) * 0.006, 0] }, { seed: i }));
    }
    const tail: V3[] = []; for (let k = 0; k <= 12; k++) { const a = k * 0.9; tail.push([-0.2 - k * 0.004, legL + 0.15 + Math.sin(a) * 0.018, Math.cos(a) * 0.018]); }
    parts.push(part(tube(tail, 0.0045, 4, 30), sk));
    const g = group(solid(parts, o.glow ? 'bright' : 'solid'));
    g.scale.setScalar(1 - young * 0.62);
    return g;
  };

  return { pig };
}

export type Animals = ReturnType<typeof createAnimals>;
