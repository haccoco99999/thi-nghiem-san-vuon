// The lab table every experiment stands on: a top of wooden boards on an apron and four legs, built from facets like
// the rest of the garden, with a paper plaque on its front edge naming it ("BÀN THÍ NGHIỆM" for experiments 1 and 3,
// "BÀN QUAN SÁT" for the others). The plaque hangs below the table top, so nothing placed on the table hides it.
import { SHARED } from '../content/shared';

export const TABLE = { w: 2.6, d: 1.5, y: 0.8, boards: { n: 6, thick: 0.045, gap: 0.006 } };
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
    // one tone per face of a piece (key), so a board reads as one piece of wood rather than two triangles folded
    const piece = (w: number, h: number, d: number, p: [number, number, number], paint: (n: any) => [string, number]) => {
      const g = new THREE.BoxGeometry(w, h, d); g.translate(p[0], p[1], p[2]);
      return facet(g, (c: any, n: any) => { const [hex, key] = paint(n); return tone(hex, key, 0.8); });
    };
    // the top: boards along the table, each a slightly different wood, their edges dark (so the thin gaps between
    // them read as seams)
    const th = TABLE.boards.thick, gap = TABLE.boards.gap, n = TABLE.boards.n, bd = (TABLE.d - gap * (n - 1)) / n;
    for (let i = 0; i < n; i++) {
      const z = -TABLE.d / 2 + bd / 2 + i * (bd + gap);
      parts.push(piece(TABLE.w, th, bd, [0, TABLE.y - th / 2, z], (nm) => (nm.y > 0.5 ? ['#d9b98a', 3.1 + i * 5.3] : [PAL.trunk, 4.7 + i * 5.3])));
    }
    // under the boards: a dark board that closes the gaps, the apron (flush with the edges, the plaque hangs on its
    // front) and the four legs at the corners
    const under = TABLE.y - th, AH = 0.12, AT = 0.04, LS = 0.1;
    parts.push(piece(TABLE.w - 0.02, 0.01, TABLE.d - 0.02, [0, under - 0.006, 0], () => [PAL.trunk, 9.9]));
    for (const s of [-1, 1]) {
      parts.push(piece(TABLE.w - 2 * LS, AH, AT, [0, under - AH / 2, s * (TABLE.d / 2 - AT / 2)], (nm) => [PAL.trunk, 20.3 + s + nm.y]));
      parts.push(piece(AT, AH, TABLE.d - 2 * LS, [s * (TABLE.w / 2 - AT / 2), under - AH / 2, 0], (nm) => [PAL.trunk, 24.1 + s + nm.y]));
    }
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      parts.push(piece(LS, under, LS, [x * (TABLE.w / 2 - LS / 2), under / 2, z * (TABLE.d / 2 - LS / 2)], (nm) => [PAL.trunk, 30.7 + x * 3 + z * 7 + Math.abs(nm.x) * 1.3]));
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
