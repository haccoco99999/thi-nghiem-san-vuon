// The lab table every experiment stands on: a wooden top on four legs, built from facets like the rest of the garden,
// with a paper plaque on its front edge naming it ("BÀN THÍ NGHIỆM" for experiments 1 and 3, "BÀN QUAN SÁT" for the
// others). The plaque hangs below the table top, so nothing placed on the table hides it.
import { SHARED } from '../content/shared';

export const TABLE = { w: 2.6, d: 1.5, top: 0.12, y: 0.8 };
const PLAQUE = { w: 0.86, h: 0.17 };
/** which word a table carries */
export const tableWord = (n: number) => (n === 1 || n === 3 ? SHARED.table.lab : SHARED.table.observe);

// geometry and the two plaque textures are the same for every table and every stage, so they are made once
const cache = new Map<string, any>();
const once = <T>(key: string, make: () => T): T => {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key);
};

export function createTables(kits: any) {
  const { THREE, K, lp } = kits;
  const { PAL, tone, facet, merge, faceted, mesh } = lp;
  const geo = once('table', () => {
    const parts: any[] = [];
    const top = new THREE.BoxGeometry(TABLE.w, TABLE.top, TABLE.d); top.translate(0, TABLE.y - TABLE.top / 2, 0);
    parts.push(facet(top, (c: any, n: any, i: number) => tone(n.y > 0.5 ? '#d9b98a' : PAL.trunk, i, 0.7)));
    for (const [x, z] of [[-1.15, -0.62], [1.15, -0.62], [-1.15, 0.62], [1.15, 0.62]]) {
      const l = new THREE.BoxGeometry(0.12, 0.74, 0.12); l.translate(x, 0.37, z);
      parts.push(facet(l, (c: any, n: any, i: number) => tone(PAL.trunk, i + x, 0.7)));
    }
    return merge(parts);
  });
  const plaqueGeo = once('plaque', () => new THREE.PlaneGeometry(PLAQUE.w, PLAQUE.h));
  const backGeo = once('plaque-back', () => {
    const b = new THREE.BoxGeometry(PLAQUE.w + 0.03, PLAQUE.h + 0.03, 0.012);
    return facet(b, (c: any, n: any, i: number) => tone(PAL.trunk, i, 0.5));
  });
  const tex = (word: string) => once('plaque-tex:' + word, () => K.canvasTex(1024, Math.round((1024 * PLAQUE.h) / PLAQUE.w), (ctx: any, W: number, H: number) => {
    ctx.fillStyle = PAL.paper; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(34,48,60,0.28)'; ctx.lineWidth = 5; ctx.strokeRect(12, 12, W - 24, H - 24);
    ctx.font = '700 104px "Oswald"'; ctx.letterSpacing = '8px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = PAL.ink; ctx.fillText(word, W / 2, H / 2 + 6);
  }));
  const mat = faceted();
  const faceMats = new Map<string, any>();
  const faceMat = (word: string) => {
    if (!faceMats.has(word)) faceMats.set(word, new THREE.MeshStandardMaterial({ map: tex(word), roughness: 0.95 }));
    return faceMats.get(word);
  };

  /** the table for experiment n, in its spot's own frame (x along the table, z toward the default camera) */
  function table(n: number) {
    const g = new THREE.Group();
    const top = mesh(geo, mat); g.add(top);
    const back = mesh(backGeo, mat); back.position.set(0, TABLE.y - PLAQUE.h / 2 + 0.005, TABLE.d / 2 + 0.008); g.add(back);
    const face = new THREE.Mesh(plaqueGeo, faceMat(tableWord(n)));
    face.position.set(0, TABLE.y - PLAQUE.h / 2 + 0.005, TABLE.d / 2 + 0.0145); face.receiveShadow = true; g.add(face);
    return g;
  }
  return { table };
}
