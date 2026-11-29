// The whole-garden shot behind the home page, and where its posters sit on screen.
// Two posters (tools/poster.mjs): a 16:9 one for wide and short-landscape screens and a 1:2 one for upright screens.
// Each frames the garden into a known box of the picture (HOME_FREE). The home page (src/routes/+page.svelte) scales
// and places the picture with CSS so that this box fits the free part of the screen; the live garden (task 2.3) copies
// the placed picture's rectangle, so it fades in over the poster without a jump.
import { fitShot, projectBounds, type Rect } from './camera';
import { GARDEN_AREA, GARDEN_SHOT, SPOTS, type Shot } from './garden';

export type PosterId = 'landscape' | 'portrait';
/** the box the garden is framed into, as fractions of each poster (x from the left, y from the top) */
export const HOME_FREE: Record<PosterId, Rect> = {
  landscape: { x0: 0.29, x1: 0.71, y0: 0.27, y1: 0.98 },
  portrait: { x0: 0.05, x1: 0.95, y0: 0.02, y1: 0.35 },
};
/** the poster sizes rendered by tools/poster.mjs (the largest of each srcset) */
export const POSTER = { landscape: { w: 1920, h: 1080 }, portrait: { w: 1080, h: 2160 } } as const;
/** the widths written by tools/poster.mjs */
export const POSTER_WIDTHS: Record<PosterId, number[]> = { landscape: [1920, 1280, 960], portrait: [1080, 720] };
/**
 * The screens that use the landscape poster (the garden beside or between the cards). The same text must stand in the
 * @media rules of src/routes/+page.svelte (CSS cannot import it); tests/e2e/home.spec.ts checks that they agree.
 */
export const LAND_MEDIA = '(min-aspect-ratio: 4/5) and (min-width: 34rem)';
/** the flat colour of the posters' backdrop (the haze, rendered without vignette); the home page's background */
export const BACKDROP = '#edd1b6';

export function homeShot(aspect: number, rect: Rect = HOME_FREE[aspect >= 1 ? 'landscape' : 'portrait']): Shot {
  return fitShot(GARDEN_SHOT, GARDEN_AREA, aspect, rect, 0.04);
}

type V3 = [number, number, number];
/** a rough width of a flag's paper board (lowpoly.flag: Oswald 700 at 150 px, 0.64 units high) */
const boardWidth = (name: string) => (279 + 82 * name.length) * 0.00256;

/**
 * Where each experiment's spot (its table and its flag) lies on a poster, as fractions of the picture. The home page
 * puts a link there, so clicking a flag in the poster opens the experiment, as clicking it in the live garden does.
 */
export function spotRects(id: PosterId): { n: number; rect: Rect }[] {
  const { w, h } = POSTER[id], aspect = w / h, shot = homeShot(aspect, HOME_FREE[id]);
  const [sx, sy] = shot.shift ?? [0, 0];
  return SPOTS.map((s) => {
    const side = s.n % 2 ? 1 : -1, px = s.x - side * 2.0, bw = boardWidth(s.name);
    const c = Math.cos(s.yaw), sn = Math.sin(s.yaw);
    const pts: V3[] = [];
    for (const [dx, dz] of [[-1.3, -0.75], [1.3, -0.75], [-1.3, 0.75], [1.3, 0.75]]) for (const y of [0, 0.8]) pts.push([s.x + dx * c + dz * sn, y, s.z - dx * sn + dz * c]);
    pts.push([px, 0, s.z], [px, 1.75, s.z], [px + side * bw, 0.9, s.z], [px + side * bw, 1.56, s.z]);
    const b = projectBounds(shot.pos, shot.target, shot.fov, aspect, pts);
    return { n: s.n, rect: { x0: 0.5 + b.x0 / 2 + sx, x1: 0.5 + b.x1 / 2 + sx, y0: 0.5 - b.y1 / 2 + sy, y1: 0.5 - b.y0 / 2 + sy } };
  });
}
