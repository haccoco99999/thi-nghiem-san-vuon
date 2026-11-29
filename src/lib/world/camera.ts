// The camera rig's framing: every shot names the area that must stay in view, and fitShot() fits that area into the
// free part of the screen (between the tray and the side panel, above the bottom sheet…) for the current aspect ratio.
// Pure math (no three.js), so it is cheap and testable.
import type { Shot } from './garden';

type V3 = [number, number, number];
/** a part of the screen as fractions of the frame: x from the left, y from the top */
export type Rect = { x0: number; x1: number; y0: number; y1: number };
export const FULL: Rect = { x0: 0, x1: 1, y0: 0, y1: 1 };

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** where points land on screen (NDC, -1..1, y up) for a camera at `pos` looking at `target` */
export function projectBounds(pos: V3, target: V3, fov: number, aspect: number, pts: V3[]) {
  const f = norm(sub(target, pos)), r = norm(cross(f, [0, 1, 0])), u = cross(r, f);
  const ty = Math.tan((fov * Math.PI) / 360), tx = ty * aspect;
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, behind = false;
  for (const p of pts) {
    const d = sub(p, pos), z = dot(d, f);
    if (z <= 0.01) { behind = true; continue; }
    const x = dot(d, r) / (z * tx), y = dot(d, u) / (z * ty);
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  return { x0, x1, y0, y1, behind };
}

/**
 * Move the camera along its line of sight until `pts` fit inside `rect` (with `margin` of the rect kept free on
 * every side), then shift the picture so the area's centre sits in the middle of `rect`. Keeps the lens and the
 * viewing direction of `base`, so the look stays the same on every screen.
 */
export function fitShot(base: Shot, pts: V3[], aspect: number, rect: Rect = FULL, margin = 0.06): Shot {
  const dir = norm(sub(base.pos, base.target));
  const rw = (rect.x1 - rect.x0) * (1 - 2 * margin), rh = (rect.y1 - rect.y0) * (1 - 2 * margin);
  const at = (d: number): V3 => [base.target[0] + dir[0] * d, base.target[1] + dir[1] * d, base.target[2] + dir[2] * d];
  const fits = (d: number) => {
    const b = projectBounds(at(d), base.target, base.fov, aspect, pts);
    return !b.behind && (b.x1 - b.x0) / 2 <= rw && (b.y1 - b.y0) / 2 <= rh;
  };
  let lo = 0.2, hi = 400;
  for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (fits(mid)) hi = mid; else lo = mid; }
  const pos = at(hi), b = projectBounds(pos, base.target, base.fov, aspect, pts);
  const cx = (b.x0 + b.x1) / 4, cy = -(b.y0 + b.y1) / 4;           // the area's centre as a fraction from the middle
  const tx = (rect.x0 + rect.x1) / 2 - 0.5, ty = (rect.y0 + rect.y1) / 2 - 0.5;
  return { ...base, pos, shift: [tx - cx, ty - cy] };
}

/** distance from the camera to its target */
export const shotDistance = (s: Shot) => Math.hypot(s.pos[0] - s.target[0], s.pos[1] - s.target[1], s.pos[2] - s.target[2]);
