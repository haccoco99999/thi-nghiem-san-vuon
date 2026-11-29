// Experiment 6's own table things: the four labelled places (a paper pad with the pot's number and its sample's name
// printed on the strip in front of the pot) and the paper markers HẠT, RỄ, THÂN, LÁ that stay in a pot once its card
// was put on the right plant. The pots, the soil, the watering can, the samples and the plants are the shared models.
import type { Models } from '$lib/models';

/** a paper pad on the table, w x d, with its number and a short name printed near its front edge (the back part is
 *  under the pot once it stands there) */
export function placePad(m: Models, num: number, word: string, o: { w?: number; d?: number } = {}) {
  const { M } = m, { THREE, K, PAL, COL } = M;
  const w = o.w ?? 0.44, d = o.d ?? 0.52, PX = 512, H = Math.round(PX * (d / w));
  const tex = K.canvasTex(PX, H, (ctx: any, W: number, Hh: number) => {
    ctx.fillStyle = COL.paperDark; ctx.fillRect(0, 0, W, Hh);
    ctx.strokeStyle = 'rgba(34,48,60,0.25)'; ctx.lineWidth = 6; ctx.strokeRect(10, 10, W - 20, Hh - 20);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `700 ${Math.round(Hh * 0.17)}px "Oswald"`; ctx.fillStyle = '#b84a2c'; ctx.fillText(String(num), W / 2, Hh * 0.73);
    const fs = Math.min(Hh * 0.075, (W * 0.88) / (Math.max(4, word.length) * 0.6));
    ctx.font = `700 ${Math.round(fs)}px "Oswald"`; ctx.fillStyle = PAL.ink; ctx.fillText(word, W / 2, Hh * 0.885);
  });
  const top = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 }));
  top.rotation.x = -Math.PI / 2; top.position.y = 0.0105; top.receiveShadow = true;
  const base = M.solid([M.part(M.box(w, 0.01, d), COL.paperDark, { p: [0, 0.005, 0] }, { amount: 0.4 })]);
  return M.group(base, top);
}

/** a small paper card on a stick, standing in the soil (its origin at the soil's top), facing +z */
export function marker(m: Models, word: string) {
  const { M } = m, { COL } = M;
  const card = M.card(word, { w: 0.13, d: 0.075 });
  card.rotation.x = Math.PI / 2;
  card.position.set(0, 0.1, 0.006);
  const stick = M.solid([M.part(M.cyl(0.004, 0.004, 0.11, 4), COL.trunk, { p: [0, 0.045, 0] })]);
  return M.group(stick, card);
}
