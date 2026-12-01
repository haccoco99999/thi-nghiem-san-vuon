// Development only: the storyboard's key frames. Three panels per experiment (tools set on the table, the main change,
// the result), each built from src/lib/models at the experiment's spot, with its camera and caption. Experiments 3 and
// 4 made their own final models (exp3/models.ts, exp4/models.ts); their panels use those, posed as their scenes do.
import type { Models } from '../models';
import { TABLE_Y } from '../models';
import { SPOTS } from '../world/garden';
import { localShot, type ShotSpec } from '../world/rig';
import exp1 from '../content/exp1';
import exp2 from '../content/exp2';
import exp3 from '../content/exp3';
import exp4 from '../content/exp4';
import exp5 from '../content/exp5';
import exp6 from '../content/exp6';
import exp7 from '../content/exp7';
import exp8 from '../content/exp8';
import { CAGE, CHICK, cageDrops, cageFrame, cageWalls, chickModel, lampModel, lidModel } from '../experiments/exp3/models';
import { AIRWAY, RAT_PTS, RAT_S, createRat, droppings, puddle } from '../experiments/exp4/models';

type V3 = [number, number, number];
export type Panel = { n: number; step: string; did: string; moves: string; camera: string; sounds: string; shot: ShotSpec; build: (m: Models) => any };

const steps = [exp1, exp2, exp3, exp4, exp5, exp6, exp7, exp8].map((e: any) => e.md.steps as string[]);
const Y = TABLE_Y;
export { localShot, type ShotSpec };

/** the group for a panel's content, placed on the spot and turned like its table */
export function spotGroup(m: Models, n: number) {
  const g = new m.M.THREE.Group(), sp = SPOTS[n - 1];
  g.position.set(sp.x, 0, sp.z); g.rotation.y = sp.yaw;
  return g;
}
const put = (o: any, p: V3, ry = 0, s = 1) => { o.position.set(p[0], p[1], p[2]); o.rotation.y = ry; o.scale.multiplyScalar(s); return o; };

// ---------------------------------------------------------------- experiment 1
const exp1Pots = (m: Models, o: { a: any; b: any; soilB?: any; cut?: boolean }) => {
  const { common, plants, M } = m, g = M.group();
  const A = common.pot({ soil: 'soil', cut: o.cut, seed: 1 }), B = common.pot({ soil: o.soilB ?? 'dry', cut: o.cut, seed: 2 });
  put(A.group, [-0.45, Y, 0.05]); put(B.group, [0.45, Y, 0.05]);
  const pa = plants.beanPlant(o.a), pb = plants.beanPlant(o.b);
  put(pa, [0, A.soilY, 0]); put(pb, [0, B.soilY, 0]);
  A.group.add(pa); B.group.add(pb);
  if (o.cut) {
    A.group.add(put(plants.rootsFlat({ len: 0.2, spread: 1.1, thick: 1.1 }), [0, A.soilY, 0]));
    B.group.add(put(plants.rootsFlat({ len: 0.08, spread: 0.5, thick: 0.8, colour: '#a4825a', n: 4 }), [0, B.soilY, 0]));
  }
  A.group.add(put(M.label('A', 'ĐỐI CHỨNG', { height: 1.0, scale: 0.16, side: -1 }), [-0.12, A.soilY, -0.06]));
  B.group.add(put(M.label('B', 'THÍ NGHIỆM', { height: 1.0, scale: 0.16, side: 1 }), [0.12, B.soilY, -0.06]));
  g.add(A.group, B.group);
  return g;
};
const E1: Panel[] = [
  {
    n: 1, step: steps[0][1],
    did: 'Dragged "Chậu cây A" and "Chậu cây B" onto the table (each lands in its own place), then dragged "Bình tưới nước" onto pot B.',
    moves: 'The can tips over pot B, water pours and the dry soil turns dark and moist; the tool lifts away and its tray card gets a ✓.',
    camera: 'Medium shot of the table, long lens, slightly above; holds still while tools are used.',
    sounds: 'Clay pots set down (thud, low tock); water poured (soft pour); card ✓ (tick).',
    shot: { target: [0, Y + 0.24, 0.05], dist: 2.7, elev: 0.5 },
    build: (m) => {
      const g = exp1Pots(m, { a: { h: 0.2, leaves: 5 }, b: { h: 0.2, leaves: 5, seed: 2 }, soilB: 'wet' });
      g.add(put(m.common.wateringCan({ pour: true }), [0.14, Y + 0.33, 0.05]));
      return g;
    },
  },
  {
    n: 1, step: steps[0][2],
    did: 'Put the clear sealed bin over pot B (no fresh air), set 33 °C (ideal band, so the missing air is the only cause), pressed "BẮT ĐẦU THÍ NGHIỆM".',
    moves: 'Days run (Ngày 1, 3, 7): pot A unfolds new leaves and grows; pot B slows, its leaves pale and droop; condensation beads on the bin walls.',
    camera: 'Slow push-in from the medium shot toward pot B, then holds.',
    sounds: 'Soft ticks for each day; quiet room bed; a small pop when a new leaf unfolds.',
    shot: { target: [0.14, Y + 0.28, 0.05], dist: 2.3, elev: 0.48, side: 0.12 },
    build: (m) => {
      const { M } = m, y = M.COL.yellowLeaf, p = M.COL.paleLeaf;
      const g = exp1Pots(m, { a: { h: 0.36, leaves: 8, leafLen: 0.085 }, b: { h: 0.23, leaves: 5, colours: [y, p, p, M.COL.bean, M.COL.bean], wilt: 0.35, droop: 0.15, seed: 2 }, soilB: 'wet' });
      g.add(put(m.common.bin('clear', { fog: 0.8 }), [0.45, Y, 0.05]));
      return g;
    },
  },
  {
    n: 1, step: steps[0][3],
    did: 'Watched the fast forward to "14 NGÀY SAU"; the bin lifted off on its own (out of frame) so pot B can be seen.',
    moves: 'Pot A stands 25 cm, green and full; pot B stopped at 12 cm (FX.air) and has wilted: brown and yellow leaves, two fallen, stem bent. Both pots open as cut-aways: long white roots in A, short brown roots in B.',
    camera: 'Lowers to pot height and comes a little closer so the roots and the soil section read.',
    sounds: 'Paper swish as the pots open; success then sparkle when the results panel shows.',
    shot: { target: [0, Y + 0.22, 0.05], dist: 2.4, elev: 0.26 },
    build: (m) => {
      const { M } = m, C = M.COL;
      const g = exp1Pots(m, { a: { h: 0.5, leaves: 10, leafLen: 0.095, thick: 1.3 }, b: { h: 0.24, leaves: 3, colours: [C.brownLeaf, C.yellowLeaf, C.brownLeaf], wilt: 1, droop: 0.75, fallen: 2, seed: 2, stemColour: '#a59a5a' }, soilB: 'wet', cut: true });
      return g;
    },
  },
];

// ---------------------------------------------------------------- experiment 2
const E2: Panel[] = [
  {
    n: 2, step: steps[1][0],
    did: 'Dragged "Chậu cây" onto the table; the topic buttons unlocked. Dropped "Kính phóng đại" on a leaf.',
    moves: 'The plant stands with dry, pale soil and small pale leaves; the magnifier opens a round close-up of the leaf with a glow ring.',
    camera: 'Medium shot, then a gentle glide toward the leaf the magnifier is on.',
    sounds: 'Pot set down (tock); magnifier (glassy blip).',
    shot: { target: [0, Y + 0.36, 0], dist: 2.0, elev: 0.62 },
    build: (m) => {
      const { common, plants, M } = m, g = M.group();
      const P = common.pot({ r: 0.17, h: 0.3, soil: 'dry' }); put(P.group, [0, Y, 0]);
      P.group.add(put(plants.leafyPlant({ fresh: 0.1 }), [0, P.soilY, 0]));
      const mag = common.magnifier(); mag.rotation.x = 1.2; put(mag, [0.13, Y + 0.52, 0.2]);
      g.add(P.group, mag);
      return g;
    },
  },
  {
    n: 2, step: steps[1][1],
    did: 'Chose "TRAO ĐỔI KHÍ", then "QUANG HỢP"; the sun brightened. Dragged a CO₂ molecule into the leaf.',
    moves: 'CO₂ drifts into the leaf and stays; an O₂ molecule appears at the leaf and is waiting to be dragged out; other molecules float slowly.',
    camera: 'Close-up on one leaf, reached by a glide from the table (no cut); light warms up.',
    sounds: 'Small glassy notes as the molecule enters (blip, sparkle); a soft riser as the light comes up.',
    shot: { target: [0.02, Y + 0.5, 0.08], dist: 1.05, elev: 0.85, side: 0.25, fov: 24 },
    build: (m) => {
      const { common, plants, M } = m, g = M.group();
      const P = common.pot({ r: 0.17, h: 0.3, soil: 'soil' }); put(P.group, [0, Y, 0]);
      P.group.add(put(plants.leafyPlant({ fresh: 0.6 }), [0, P.soilY, 0]));
      g.add(P.group);
      const mol = (k: 'O2' | 'CO2', p: V3, r = 0) => { const o = common.molecule(k, 0.8); o.rotation.set(r, r * 2, r * 3); return put(o, p); };
      g.add(mol('CO2', [0.12, Y + 0.56, 0.12], 0.4), mol('CO2', [-0.1, Y + 0.6, 0.15], 1.2), mol('O2', [0.05, Y + 0.5, 0.17], 0.7), mol('O2', [-0.16, Y + 0.45, 0.1], 2.1), mol('CO2', [0.2, Y + 0.42, 0.05], 0.2));
      return g;
    },
  },
  {
    n: 2, step: steps[1][3],
    did: 'Finished both topics (gases, then water and minerals) and pressed "TƯƠNG TÁC TỔNG HỢP".',
    moves: 'All flows at once: water beads (blue) and mineral beads (ochre) rise from the roots through the stem to the leaves; O₂ and CO₂ drift in and out at the leaves. Soil moist, leaves fresh and full.',
    camera: 'Pulls back to the whole plant with the pot opened as a cut-away so the roots show.',
    sounds: 'A soft pad underneath; small glassy notes as beads arrive; success and sparkle at "HOÀN THÀNH".',
    shot: { target: [0, Y + 0.4, 0], dist: 2.05, elev: 0.4 },
    build: (m) => {
      const { common, plants, M } = m, g = M.group();
      const P = common.pot({ r: 0.17, h: 0.3, soil: 'wet', cut: true }); put(P.group, [0, Y, 0]);
      P.group.add(put(plants.leafyPlant({ fresh: 1 }), [0, P.soilY, 0]));
      P.group.add(put(plants.rootsFlat({ len: 0.2, spread: 1.2 }), [0, P.soilY, 0]));
      g.add(P.group);
      for (let i = 0; i < 7; i++) {
        const yy = P.soilY - 0.12 + i * 0.07;
        g.add(put(common.bead(i % 2 ? M.COL.mineral : M.COL.water, 0.011), [0.012 * (i % 2 ? 1 : -1), Y + yy, 0.03]));
      }
      const mol = (k: 'O2' | 'CO2', p: V3) => put(common.molecule(k, 0.8), p);
      g.add(mol('O2', [0.2, Y + 0.62, 0.1]), mol('CO2', [-0.22, Y + 0.6, 0.12]), mol('O2', [-0.12, Y + 0.72, 0.05]), mol('CO2', [0.18, Y + 0.48, 0.16]));
      return g;
    },
  },
];

// ---------------------------------------------------------------- experiment 3
const CAGE_COL = { 1: '#3f7d62', 2: '#e08a4f' } as const;
/** Experiment 3's chick, still: standing, panting (beak open, wings held out) or lying (eyes shut); pale 0..1 */
const chick3 = (m: Models, o: { pose?: 'stand' | 'pant' | 'lie'; pale?: number; size?: number; seed?: number } = {}) => {
  const c = chickModel(m, o.seed ?? 1, !!o.pale), lie = o.pose === 'lie' ? 1 : 0, pant = o.pose === 'pant' ? 1 : 0;
  c.body.position.y = CHICK.bodyY - 0.03 * lie;
  c.body.rotation.x = 0.22 * lie;
  for (const leg of c.legs) leg.visible = !lie;
  c.head.position.set(CHICK.neck[0] + 0.035 * lie, CHICK.neck[1] - 0.09 * lie, 0);
  c.head.rotation.z = -0.35 * lie;
  c.jaw.rotation.z = -0.45 * pant;
  c.wings[0].rotation.x = 0.06 + 0.9 * pant;
  c.wings[1].rotation.x = -c.wings[0].rotation.x;
  c.eyes.visible = !lie;
  c.shut.visible = !!lie;
  if (o.pale) c.feather.emissive.setRGB(0.05, 0.16, 0.42).multiplyScalar(o.pale * 1.5);
  c.root.scale.setScalar(o.size ?? 1);
  return c.root;
};
/** Experiment 3's cage n: cage 1 with its food, water and lit lamp; mist 0..1 fogs cage 2's glass and beads it */
const cage3 = (m: Models, n: 1 | 2, o: { lid?: boolean; mist?: number } = {}) => {
  const { common, M } = m, mist = o.mist ?? 0, walls = cageWalls(m, n === 2);
  const c = M.group(cageFrame(m, CAGE_COL[n], n), walls);
  if (n === 2) walls.material.opacity = 0.1 + 0.42 * mist;
  [0.3, 0.55, 0.8].forEach((k, i) => { if (mist > k) c.add(cageDrops(m, [0.35, 0.35, 0.3][i], i)); });
  if (o.lid) c.add(put(lidModel(m, CAGE_COL[n]), [0, CAGE.h, 0]));
  if (n === 1) {
    const lamp = lampModel(m);
    lamp.off.visible = false;
    c.add(put(common.foodTray({ w: 0.16 }), [-0.22, CAGE.floor, -0.16]), put(common.waterBowl({ r: 0.06 }), [0.24, CAGE.floor, -0.17]), put(lamp.group, [-0.28, CAGE.floor, 0.12], 0.4, 0.95));
  }
  return c;
};
const cage1 = (m: Models, chick: any) => {
  const c = cage3(m, 1);
  if (chick) c.add(put(chick, [0.02, CAGE.floor, 0.05], -0.5));
  return c;
};
const E3: Panel[] = [
  {
    n: 3, step: steps[2][0],
    did: 'Dragged "Chuồng 1" and "Chuồng 2" onto the table (cage 1 arrives with food tray, water bowl and lamp), then "Gà con A" into cage 1; "Gà con B" is being dragged in, held above cage 2.',
    moves: 'Each cage drops into its own place with a small bounce; chick A hops in and looks around; "Gà con B" is on its way to cage 2.',
    camera: 'Wide two-shot of both cages, slightly above.',
    sounds: 'Cage set down (thud + tock); chick peep on landing.',
    shot: { target: [0, Y + 0.3, 0], dist: 3.5, elev: 0.55 },
    build: (m) => {
      const g = m.M.group();
      g.add(put(cage1(m, chick3(m)), [-0.6, Y, 0]), put(cage3(m, 2), [0.6, Y, 0]));
      g.add(put(chick3(m, { seed: 3 }), [0.6, Y + 0.8, 0.05], -0.9));
      return g;
    },
  },
  {
    n: 3, step: steps[2][2],
    did: 'Added only the lid to cage 2 (no food, no water, no lamp), kept 37 °C, pressed "BẮT ĐẦU QUAN SÁT" and confirmed.',
    moves: 'NGÀY 3: cage 2 is dim and sealed, its glass fogs and drips; chick B pants with its beak open and wings held out. Chick A eats and drinks under the lamp.',
    camera: 'Glides in on cage 2, keeping cage 1 at the frame edge for comparison.',
    sounds: 'Soft day ticks; occasional weak peeps from cage 2; cheerful peeps from cage 1.',
    shot: { target: [0.35, Y + 0.24, 0], dist: 2.6, elev: 0.45, side: -0.1 },
    build: (m) => {
      const g = m.M.group(), c2 = cage3(m, 2, { lid: true, mist: 0.8 });
      c2.add(put(chick3(m, { pose: 'pant', seed: 3 }), [0, CAGE.floor, 0.05], -0.3));
      g.add(put(cage1(m, chick3(m, { size: 1.05 })), [-0.6, Y, 0]), put(c2, [0.6, Y, 0]));
      return g;
    },
  },
  {
    n: 3, step: steps[2][3],
    did: 'Watched NGÀY 1 to NGÀY 7 run; opened "KẾT QUẢ THÍ NGHIỆM".',
    moves: 'Cage 1: chick A healthy and bigger (65 g to 75 g). Cage 2 (no food, water, light or fresh air, 37 °C): chick B lies still with its eyes closed, paler; the result reads md.combo.dead ("…không sống được…").',
    camera: 'Settles on a calm two-shot at cage height and holds; the last frame looks finished.',
    sounds: 'Success then sparkle; paper confetti swish when the "Hoàn thành" tab opens the first time.',
    shot: { target: [0.25, Y + 0.22, 0], dist: 2.9, elev: 0.4, side: -0.08 },
    build: (m) => {
      const g = m.M.group(), c2 = cage3(m, 2, { lid: true, mist: 0.6 });
      // exp3.evaluate for this cage: level dead, profile.lie 1, pale 0.25
      c2.add(put(chick3(m, { pose: 'lie', pale: 0.25, seed: 3 }), [0.05, CAGE.floor, 0.08], -0.6));
      g.add(put(cage1(m, chick3(m, { size: 1.12 })), [-0.6, Y, 0]), put(c2, [0.6, Y, 0]));
      return g;
    },
  },
];

// ---------------------------------------------------------------- experiment 4
/** Experiment 4's rat, shown (its scene hides it until it is placed); see: see-through with its organs, as on the
 *  gas topic */
const rat4 = (m: Models, see = false) => {
  const r = createRat(m);
  r.root.visible = true;
  if (see) {
    r.skin.opacity = 0.28;
    r.skin.depthWrite = false;
    r.organs.visible = true;
  }
  return r.root;
};
const E4: Panel[] = [
  {
    n: 4, step: steps[3][0],
    did: 'Dragged "Chuột bạch" onto the observation table; the topic buttons unlocked.',
    moves: 'The rat lands, sniffs and turns its head; whiskers and tail settle.',
    camera: 'Medium shot of the table, slightly above.',
    sounds: 'A soft landing (tock), a short scurry (swish).',
    shot: { target: [0.1, Y + 0.1, 0.1], dist: 1.8, elev: 0.55 },
    build: (m) => {
      const { common, M } = m, g = M.group();
      g.add(put(rat4(m), [0, Y, 0], 0.35), put(common.magnifier(), [0.45, Y, 0.35], 0.6));
      return g;
    },
  },
  {
    n: 4, step: steps[3][1],
    did: 'Chose "TRAO ĐỔI KHÍ"; the rat turned side-on and became see-through. Dragged an O₂ molecule to its nose.',
    moves: 'The O₂ travels through the nose and the airway down to the lungs; a CO₂ molecule appears in the lungs, ready to be dragged out. Stomach and bladder are drawn too.',
    camera: 'Glides to a close side view of the see-through rat.',
    sounds: 'Small glassy notes as the molecule enters; a soft breath-like whoosh.',
    shot: { target: [0.0, Y + 0.11, 0], dist: 1.7, elev: 0.22, fov: 24 },
    build: (m) => {
      const { common, M } = m, g = M.group(), at = (p: V3, dz = 0): V3 => [p[0] * RAT_S, Y + p[1] * RAT_S, p[2] * RAT_S + dz];
      g.add(put(rat4(m, true), [0, Y, 0]));
      g.add(put(common.molecule('O2', 0.6), at(AIRWAY[2], 0.01)), put(common.molecule('CO2', 0.6), at(RAT_PTS.lungs)));
      g.add(put(common.molecule('O2', 0.7), [0.36, Y + 0.2, 0.06]), put(common.molecule('O2', 0.7), [-0.25, Y + 0.24, 0.04]), put(common.molecule('CO2', 0.7), [0.4, Y + 0.05, 0.1]));
      return g;
    },
  },
  {
    n: 4, step: steps[3][3],
    did: 'Food then water were given; "MỘT KHOẢNG THỜI GIAN SAU..." passed (light dimmed and brightened three times).',
    moves: 'The rat rests in its place; behind it a few brown droppings ("CHẤT CẶN BÃ") and a small yellow puddle ("NƯỚC TIỂU"); the food tray is half empty and the bowl lower.',
    camera: 'Three-quarter medium shot; holds while the side panel lists the four body flows.',
    sounds: 'A low hum during the time lapse; soft pops as each label appears.',
    shot: { target: [0, Y + 0.1, 0], dist: 2.1, elev: 0.6, side: 0.35 },
    build: (m) => {
      const { common, M } = m, g = M.group();
      g.add(put(rat4(m), [0.05, Y, 0.05], 0.2), put(common.foodTray({ level: 0.4 }), [0.5, Y, 0.1], -0.3), put(common.waterBowl({ level: 0.4 }), [0.48, Y, -0.22]));
      g.add(put(droppings(m), [-0.42, Y, 0.0]), put(puddle(m), [-0.4, Y, -0.22]));
      g.add(put(M.label('', 'CHẤT CẶN BÃ', { height: 1.0, scale: 0.16, side: -1 }), [-0.45, Y, 0.08]));
      g.add(put(M.label('', 'NƯỚC TIỂU', { height: 1.25, scale: 0.16, side: -1 }), [-0.36, Y, -0.32]));
      return g;
    },
  },
];

// ---------------------------------------------------------------- experiment 5
const E5: Panel[] = [
  {
    n: 5, step: steps[4][0],
    did: 'Dragged "Hoa cà chua" onto the table, then "Kính lúp 3D" onto the flower; "QUAN SÁT CẤU TẠO HOA" appeared.',
    moves: 'The flower model stands on its base; the magnifier opens a round close-up of the flower centre; the pollen stick waits on the table.',
    camera: 'Medium shot, then glides close to the flower.',
    sounds: 'Base set down (tock); magnifier (glassy blip).',
    shot: { target: [0, Y + 0.3, 0.1], dist: 1.9, elev: 0.45 },
    build: (m) => {
      const { tomato, common, plants, M } = m, g = M.group();
      g.add(put(tomato.tomatoFlower(), [0, Y, 0]), put(common.pollenStick(), [-0.45, Y, 0.3], 0.3), put(common.magnifier(), [0.45, Y, 0.3], 2.4));
      return g;
    },
  },
  {
    n: 5, step: steps[4][2],
    did: 'Pollinated with the stick, then clicked the pollen grain on the stigma and dragged the tube tip down the style to an ovule.',
    moves: 'Cut view: front half of petals, sepals and ovary wall is a faint ghost; for this step the three front anthers fade too, so the style shows inside the cone. The pollen tube has grown down the style into the ovary; the chosen ovule glows, the others fade.',
    camera: 'Close on the pistil, following the tube tip down to the ovary.',
    sounds: 'A soft "ting" at the stigma; a thin rising tone as the tube grows; a gentle chime when the cells meet.',
    shot: { target: [0, Y + 0.5, 0], dist: 1.0, elev: 0.3, fov: 24 },
    build: (m) => {
      const { tomato, plants, cells, M } = m, g = M.group();
      const f = tomato.tomatoFlower({ cut: true, ovaryClear: true, openCone: true });
      const head = f.children[1]; head.rotation.x = 0;
      head.add(put(tomato.pollen([[0, 0.297, 0.006], [0.003, 0.24, 0.007], [0.002, 0.16, 0.007], [0.004, 0.09, 0.008], [0.012, 0.055, 0.016]]), [0, 0, 0]));
      g.add(put(f, [0, Y, 0]));
      return g;
    },
  },
  {
    n: 5, step: steps[4][4],
    did: 'Fast-forwarded to Ngày 30, clicked the ripe fruit: it was picked, laid on the plate and cut in half.',
    moves: 'The tomato plant (toothed compound leaves, yellow flower bunches, green and red fruits) stands behind; on the plate a halved tomato shows skin, flesh, core, four jelly chambers and seeds; one enlarged seed stands left of the plate.',
    camera: 'Medium shot of the plant, then lowers to the plate.',
    sounds: 'A soft snip as the fruit is picked; a wet slice; sparkle when "Hạt" is reached.',
    shot: { target: [0.0, Y + 0.42, -0.04], dist: 3.1, elev: 0.4 },
    build: (m) => {
      const { tomato, common, plants, M } = m, g = M.group();
      const P = common.pot({ r: 0.2, h: 0.3, soil: 'soil' }); put(P.group, [0.35, Y, -0.25]);
      P.group.add(put(tomato.tomatoPlant({ fruits: [{ p: [0.12, 0.42, 0.08], ripe: 0.05 }, { p: [-0.1, 0.5, 0.1], ripe: 1 }, { p: [0.05, 0.3, -0.1], ripe: 0.5 }] }), [0, P.soilY, 0]));
      const plate = common.plate(); put(plate, [-0.25, Y, 0.25]);
      const half = tomato.tomatoHalf(0.1); half.rotation.x = -1.1; half.position.set(0, 0.07, 0); plate.add(half);
      g.add(P.group, plate, put(m.M.solid([m.M.part(m.M.ball(0.055, 1), '#f3e6b4', { s: [1.4, 1, 0.5] })]), [-0.62, Y + 0.055, 0.3]));
      return g;
    },
  },
];

// ---------------------------------------------------------------- experiment 6
const E6pots = (m: Models, grow: number, o: { pour?: boolean; tags?: boolean } = {}) => {
  const { sprouts, common, plants, M } = m, g = M.group(), xs = [-0.9, -0.3, 0.3, 0.9];
  xs.forEach((x, i) => {
    g.add(put(common.pad(i + 1, { w: 0.4, d: 0.5 }), [x, Y, 0.09]));
    const P = common.pot({ r: 0.13, h: 0.24, soil: grow > 0 || i === 0 ? 'wet' : 'soil', seed: i + 1 }); put(P.group, [x, Y + 0.012, 0]);
    const sample = i === 0 ? (grow > 0.8 ? plants.beanPlant({ h: 0.3, leaves: 7 }) : sprouts.beanSprout(grow)) : i === 1 ? sprouts.sweetPotato(grow) : i === 2 ? sprouts.potato(grow) : sprouts.kalanchoe(grow);
    P.group.add(put(sample, [0, P.soilY + (i === 0 && grow < 0.15 ? 0.012 : 0.01), 0], i === 3 ? 0.6 : 0, grow >= 1 ? 1.35 : 1));
    // the result tags are long (md.compare), so they alternate between two heights to stay clear of each other
    if (o.tags) P.group.add(put(M.label(i + 1, (exp6 as any).md.compare[i], { height: i % 2 ? 3.5 : 4.3, scale: 0.12, side: 1 }), [-0.1, P.soilY, -0.08]));
    g.add(P.group);
  });
  if (o.pour) g.add(put(common.wateringCan({ pour: true }), [-1.2, Y + 0.3, 0]));
  return g;
};
const E6: Panel[] = [
  {
    n: 6, step: steps[5][2],
    did: 'Dragged the four pots onto their labelled places and each sample into its pot (seed → 1, root → 2, potato → 3, leaf → 4); now watering pot 1.',
    moves: 'Water pours into pot 1 and its soil darkens; the message for pot 1 shows ("[số]" replaced by 1).',
    camera: 'Wide shot along all four places, slightly above.',
    sounds: 'Pots set down (tock x4); samples dropped (soft pop); water poured.',
    shot: { target: [-0.08, Y + 0.15, 0.05], dist: 3.3, elev: 0.55 },
    build: (m) => E6pots(m, 0, { pour: true }),
  },
  {
    n: 6, step: steps[5][3],
    did: 'Watered all four pots and pressed "▶ BẮT ĐẦU QUAN SÁT"; the time card reached NGÀY 7.',
    moves: 'The bean seed has split, rooted and opened two seed leaves; the sweet potato sends up leafy shoots; the potato sprouts from its eyes; the kalanchoe leaf grows tiny plantlets in its notches.',
    camera: 'Lower and closer, tracking along the row of pots.',
    sounds: 'Soft day ticks; small pops as leaves unfold.',
    shot: { target: [0, Y + 0.18, 0.02], dist: 2.8, elev: 0.75 },
    build: (m) => E6pots(m, 0.6),
  },
  {
    n: 6, step: steps[5][6],
    did: 'Sorted the cards HẠT, RỄ, THÂN, LÁ onto the right plants at NGÀY 14, then pressed "TIẾP TỤC TUA NHANH".',
    moves: 'The plants have grown up (CÂY CON → CÂY LỚN DẦN → CÂY TRƯỞNG THÀNH); a paper tag over each pot says where its plant came from.',
    camera: 'Wide, calm final shot of the row; holds.',
    sounds: 'Paper cards set in their slots (paper); success then sparkle.',
    shot: { target: [0.2, Y + 0.4, 0], dist: 3.5, elev: 0.4 },
    build: (m) => E6pots(m, 1, { tags: true }),
  },
];

// ---------------------------------------------------------------- experiment 7
const E7corner = (m: Models, o: { bites?: number } = {}) => {
  const { garden, plants, M } = m, g = M.group(), bedY = Y + 0.09;
  g.add(put(garden.gardenBed(1.9, 0.8), [0, Y, -0.25]));
  g.add(put(garden.hostPlant({ bites: o.bites }), [0.55, bedY, -0.35]));
  g.add(put(garden.perch(0.7, 0.45), [-0.25, bedY, -0.45]));
  g.add(put(garden.pinkFlower(0.42), [-0.78, bedY, -0.25]));
  return g;
};
const bfly = (m: Models, open: number, p: V3, ry: number, s = 1.6, colour?: string) => {
  const b = m.butterfly.butterfly({ open, colour }); b.rotation.x = -Math.PI / 2; const holder = m.M.group(b); holder.position.set(p[0], p[1], p[2]); holder.rotation.y = ry; holder.scale.setScalar(s); return holder;
};
const E7: Panel[] = [
  {
    n: 7, step: steps[6][0],
    did: 'Dragged "BƯỚM ĐỰC" and "BƯỚM CÁI" into the garden.',
    moves: 'Each butterfly flutters in and lands on the perch branch; they settle a little apart on the same branch, wings slowly opening and closing.',
    camera: 'Medium shot of the garden corner, then glides toward the branch.',
    sounds: 'Light wing flutter (soft swish); landing tick.',
    shot: { target: [-0.1, Y + 0.42, -0.3], dist: 2.6, elev: 0.5 },
    build: (m) => {
      const g = E7corner(m), bh = Y + 0.09 + 0.45 + 0.012;
      g.add(bfly(m, 0.6, [-0.42, bh, -0.45], 0.5), bfly(m, 0.6, [-0.12, bh, -0.45], -0.5, 1.75, '#f0b46a'));
      return g;
    },
  },
  {
    n: 7, step: steps[6][5],
    did: 'Hatched the eggs (NGÀY 7), then dragged "LÁ CÂY" next to the caterpillar.',
    moves: 'The caterpillar eats along the big leaf\'s edge, bites cut out one after another; the empty egg shells stay under the leaf; the moult card lights LẦN 1.',
    camera: 'Close on the big leaf, slightly above so the bites read.',
    sounds: 'Tiny crunch ticks while eating; a paper rustle when the fresh leaf lands.',
    shot: { target: [0.42, Y + 0.42, -0.33], dist: 1.5, elev: 0.75, side: -0.2, fov: 24 },
    build: (m) => {
      const g = E7corner(m, { bites: 4 });
      const ly = Y + 0.09 + 0.33 + 0.01;
      g.add(put(m.butterfly.caterpillar([[0.38, ly, -0.36], [0.33, ly + 0.005, -0.3], [0.29, ly + 0.01, -0.25]], { size: 1.3 }), [0, 0, 0]));
      g.add(put(m.butterfly.eggs({ shells: true }), [0.55, ly - 0.02, -0.38]));
      return g;
    },
  },
  {
    n: 7, step: steps[6][7],
    did: 'Opened "[ MẶT CẮT 3D ]" on the pupa (required; clicking the dots inside is optional), watched the emergence (NGÀY 28); sorted the four cards into VỊ TRÍ 1 to 4.',
    moves: 'The empty pupa case hangs under the branch; the new butterfly drinks nectar on the pink flower; the four cards lie in life-cycle order on the paper pads.',
    camera: 'Pulls back to a wide shot of the corner and the pads; holds.',
    sounds: 'Paper cards set in slots; success then sparkle.',
    shot: { target: [-0.05, Y + 0.25, 0.02], dist: 3.2, elev: 0.55 },
    build: (m) => {
      const g = E7corner(m, { bites: 6 }), bh = Y + 0.09 + 0.45;
      g.add(put(m.butterfly.pupa({ empty: true }), [0.0, bh - 0.014, -0.45], 0, 1.6));
      g.add(bfly(m, 0.55, [-0.78, Y + 0.09 + 0.43, -0.25], 0.8, 1.7));
      const cards = (exp7 as any).md.sort.cards as string[];
      cards.forEach((c, i) => g.add(put(m.M.card(c, { num: i + 1, w: 0.42, d: 0.22 }), [-0.75 + i * 0.5, Y, 0.45])));
      return g;
    },
  },
];

// ---------------------------------------------------------------- experiment 8
const E8: Panel[] = [
  {
    n: 8, step: steps[7][0],
    did: 'Dragged "HEO ĐỰC" and "HEO CÁI" onto the table; they stand in fixed places facing each other.',
    moves: 'Each pig lands with a small bounce and turns to face the other; the start button lights up.',
    camera: 'Medium two-shot from slightly above.',
    sounds: 'A soft hoof thud on landing; a gentle grunt-like low tone (synth, short).',
    shot: { target: [0, Y + 0.16, 0.05], dist: 2.7, elev: 0.5 },
    build: (m) => {
      const { animals, common, M } = m, g = M.group();
      g.add(put(animals.pig({ sex: 'boar' }), [-0.5, Y, 0], 0.15), put(animals.pig({ sex: 'sow', seed: 2 }), [0.5, Y, 0], Math.PI - 0.15));
      g.add(put(common.magnifier(), [0.05, Y, 0.45], 0.4));
      return g;
    },
  },
  {
    n: 8, step: steps[7][2],
    did: 'Dragged one sperm close to the big egg (phase 3).',
    moves: 'Soft purple backdrop (inside the body). The sperm swims into the egg, the egg glows, the two cells join and the other sperm fade; caption "THỤ TINH ĐÃ XẢY RA".',
    camera: 'Close on the egg, reached through a soft fade through the haze colour from the table.',
    sounds: 'A gentle chime as the cells join; a soft swell underneath.',
    shot: { target: [0, Y + 0.85, 0], dist: 1.5, elev: 0.1, fov: 24 },
    build: (m) => {
      // the inside-the-body set floats above the table, so from this low camera the table falls out of the frame
      const { cells, M } = m, g = M.group(), H = Y + 0.85;
      g.add(put(cells.backdrop(3.6, 1.8), [0, H - 0.9, -0.55]));
      g.add(put(cells.eggCell({ r: 0.13, glow: true }), [0, H, 0]));
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + 0.3, d = i === 0 ? 0.16 : 0.27 + (i % 3) * 0.04;
        const s = cells.sperm({ phase: i }); s.rotation.z = a + Math.PI; put(s, [Math.cos(a) * d, H + Math.sin(a) * d * 0.8, 0.03 * (i % 2)]);
        g.add(s);
      }
      return g;
    },
  },
  {
    n: 8, step: steps[7][8],
    did: 'Followed all phases to the adult, then sorted the 8 cards into the numbered slots (1–4 left to right, 5–8 right to left).',
    moves: 'Arrows light up between the slots one after another; the side panel shows "HOÀN THÀNH THÍ NGHIỆM!" and the diagram.',
    camera: 'Top-down-ish view of the slots so all cards read, then holds.',
    sounds: 'Paper cards set in slots; a pop then swish per arrow; success then sparkle.',
    shot: { target: [0, Y, 0.02], dist: 3.3, elev: 0.95 },
    build: (m) => {
      const { common, M } = m, g = M.group(), cards = (exp8 as any).md.sort.cards as string[];
      const pos = (i: number): [number, number] => i < 4 ? [-0.93 + i * 0.62, -0.3] : [-0.93 + (7 - i) * 0.62, 0.32];
      cards.forEach((c, i) => { const [x, z] = pos(i); g.add(put(M.card(c, { num: i + 1, w: 0.52, d: 0.3 }), [x, Y, z])); });
      for (let i = 0; i < 7; i++) {
        const a = pos(i), b = pos(i + 1), dx = Math.sign(b[0] - a[0]), dz = Math.sign(b[1] - a[1]);
        const from: [number, number] = [a[0] + dx * 0.27, a[1] + dz * 0.16], to: [number, number] = [b[0] - dx * 0.27, b[1] - dz * 0.16];
        g.add(common.arrow(from, to, undefined, Y + 0.012));
      }
      return g;
    },
  },
];

export const PANELS: Panel[] = [...E1, ...E2, ...E3, ...E4, ...E5, ...E6, ...E7, ...E8];
