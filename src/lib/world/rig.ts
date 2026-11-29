// The camera rig: where the camera is at time t, as a pure function (the kit calls update(t) many times per frame).
// A framing is a base shot plus the area that must stay in view; it is fitted (camera.ts) to the stage's aspect ratio
// and free area every time it is read, so a resize or an opening panel refits it. A move between two framings is a
// crane: distance (in log space, so a long pull-back reads as steady), height angle, turn, target, lens, focus and
// framing shift all ease together. With reduced motion or on a slow device the host fades instead (stage-host.ts).
import { fitShot, FULL, type Rect } from './camera';
import { GARDEN_AREA, GARDEN_SHOT, SPOTS, type Shot } from './garden';
import { TABLE_Y } from '../models/kit';

type V3 = [number, number, number];
/** rect: a fixed part of the picture to frame into (the home page's poster box) instead of the stage's free area */
export type Framing = { shot: Shot; area: V3[]; margin?: number; rect?: Rect };
/** seconds: the crane from the whole garden down to a spot, the pull back out, a glide inside an experiment */
export const MOVE = { craneIn: 2.0, craneOut: 1.1, glide: 1.1 };

export const gardenFraming: Framing = { shot: GARDEN_SHOT, area: GARDEN_AREA, margin: 0.04 };

/** a shot given in a spot's own frame (x along the table, z toward the default camera), turned into a world shot */
export type ShotSpec = { target: V3; dist: number; elev?: number; side?: number; fov?: number; aperture?: number; shift?: [number, number] };
export function localShot(n: number, s: ShotSpec): Shot {
  const sp = SPOTS[n - 1], c = Math.cos(sp.yaw), si = Math.sin(sp.yaw);
  const toW = (p: V3): V3 => [sp.x + p[0] * c + p[2] * si, p[1], sp.z - p[0] * si + p[2] * c];
  const e = s.elev ?? 0.42, a = s.side ?? 0;
  const cam: V3 = [s.target[0] + Math.sin(a) * Math.cos(e) * s.dist, s.target[1] + Math.sin(e) * s.dist, s.target[2] + Math.cos(a) * Math.cos(e) * s.dist];
  return { pos: toW(cam), target: toW(s.target), fov: s.fov ?? 26, aperture: s.aperture ?? s.dist * 0.004, shift: s.shift };
}
/** points given in a spot's own frame, in world space */
export function localPoints(n: number, pts: V3[]): V3[] {
  const sp = SPOTS[n - 1], c = Math.cos(sp.yaw), si = Math.sin(sp.yaw);
  return pts.map((p) => [sp.x + p[0] * c + p[2] * si, p[1], sp.z - p[0] * si + p[2] * c]);
}

/** An experiment's opening framing: the whole lab table, with room above it for what stands on it, and the plaque on
 *  its front edge (which hangs below the top). */
export function spotFraming(n: number): Framing {
  const Y = TABLE_Y, area: V3[] = [];
  for (const x of [-1.3, 1.3]) for (const z of [-0.75, 0.75]) area.push([x, Y, z], [x, Y + 0.75, z]);
  area.push([-0.45, Y - 0.2, 0.76], [0.45, Y - 0.2, 0.76]);
  return { shot: localShot(n, { target: [0, Y + 0.3, 0], dist: 3.4, elev: 0.5 }), area: localPoints(n, area), margin: 0.05 };
}

export const fit = (f: Framing, aspect: number, rect: Rect = FULL): Shot => fitShot(f.shot, f.area, aspect, f.rect ?? rect, f.margin ?? 0.06);

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const easeInOut = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const polar = (s: Shot) => {
  const d = [s.pos[0] - s.target[0], s.pos[1] - s.target[1], s.pos[2] - s.target[2]], r = Math.hypot(d[0], d[1], d[2]) || 1e-6;
  return { r, el: Math.asin(Math.max(-1, Math.min(1, d[1] / r))), az: Math.atan2(d[0], d[2]) };
};

/** the shot k of the way from a to b (k = 0..1), moving around the target rather than in a straight line */
export function blend(a: Shot, b: Shot, k: number): Shot {
  if (k <= 0) return a;
  if (k >= 1) return b;
  const A = polar(a), B = polar(b);
  let daz = (B.az - A.az) % (2 * Math.PI);
  if (daz > Math.PI) daz -= 2 * Math.PI; else if (daz < -Math.PI) daz += 2 * Math.PI;
  const r = Math.exp(lerp(Math.log(A.r), Math.log(B.r), k)), el = lerp(A.el, B.el, k), az = A.az + daz * k;
  const target: V3 = [lerp(a.target[0], b.target[0], k), lerp(a.target[1], b.target[1], k), lerp(a.target[2], b.target[2], k)];
  const sa = a.shift ?? [0, 0], sb = b.shift ?? [0, 0];
  return {
    pos: [target[0] + r * Math.cos(el) * Math.sin(az), target[1] + r * Math.sin(el), target[2] + r * Math.cos(el) * Math.cos(az)],
    target, fov: lerp(a.fov, b.fov, k), aperture: lerp(a.aperture ?? 0, b.aperture ?? 0, k), shift: [lerp(sa[0], sb[0], k), lerp(sa[1], sb[1], k)],
  };
}

/** The rig's state: the framing it rests on or moves to, and the move under way. Read with at(t, aspect, rect). */
export class Rig {
  private from: Shot | null = null;
  private t0 = 0;
  private dur = 0;
  private memo: { f: Framing; a: number; r: Rect; s: Shot } | null = null;
  constructor(public framing: Framing) {}

  /** the framing fitted to the screen; the kit reads the camera several times per frame, so the fit is kept */
  private fitted(aspect: number, rect: Rect) {
    const m = this.memo;
    if (m && m.f === this.framing && m.a === aspect && m.r.x0 === rect.x0 && m.r.x1 === rect.x1 && m.r.y0 === rect.y0 && m.r.y1 === rect.y1) return m.s;
    const s = fit(this.framing, aspect, rect);
    this.memo = { f: this.framing, a: aspect, r: { ...rect }, s };
    return s;
  }
  at(t: number, aspect: number, rect: Rect = FULL): Shot {
    const to = this.fitted(aspect, rect);
    if (!this.from || t >= this.t0 + this.dur) return to;
    return blend(this.from, to, easeInOut(Math.max(0, (t - this.t0) / this.dur)));
  }
  /** move to framing f, starting at time t from wherever the camera is now (a move under way included); dur 0 cuts */
  go(f: Framing, t: number, dur: number, aspect: number, rect: Rect = FULL) {
    this.from = dur > 0 ? this.at(t, aspect, rect) : null;
    this.framing = f; this.t0 = t; this.dur = dur;
  }
  moving(t: number) { return !!this.from && t < this.t0 + this.dur; }
  /** when the move under way ends (t of the stage clock) */
  get end() { return this.from ? this.t0 + this.dur : 0; }
}
