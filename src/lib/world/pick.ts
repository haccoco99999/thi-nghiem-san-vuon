// Looking through the stage camera from the page: the ray under a pointer (to find the drop zone a card is dragged
// onto) and where a point of the scene shows on screen (to lay HTML buttons over the 3D). Both use a camera set to
// the rig's shot of the moment, never the stage camera itself, which the kit moves a little for every sample.
// Zones are boxes in a spot's own frame (x along the table, z toward the default camera), like the experiments' models.
import { SPOTS, type Shot } from './garden';

export type V3 = [number, number, number];
export type Box = [V3, V3];

/** the camera the kit would use for a shot, at an aspect ratio, with the shot's framing shift */
export function shotCamera(K: any, cam: any, shot: Shot, aspect: number) {
  cam.aspect = aspect;
  K.look(cam, shot.pos, shot.target, shot.fov);
  const H = 1000, W = H * aspect;
  if (shot.shift && (shot.shift[0] || shot.shift[1])) cam.setViewOffset(W, H, -shot.shift[0] * W, -shot.shift[1] * H, W, H);
  else if (cam.view?.enabled) cam.clearViewOffset();
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  return cam;
}

/** world -> the spot's own frame, and back */
export function toLocal(n: number, p: V3): V3 {
  const s = SPOTS[n - 1], c = Math.cos(s.yaw), si = Math.sin(s.yaw), dx = p[0] - s.x, dz = p[2] - s.z;
  return [c * dx - si * dz, p[1], si * dx + c * dz];
}
export function toWorld(n: number, p: V3): V3 {
  const s = SPOTS[n - 1], c = Math.cos(s.yaw), si = Math.sin(s.yaw);
  return [s.x + p[0] * c + p[2] * si, p[1], s.z - p[0] * si + p[2] * c];
}
const dirToLocal = (n: number, d: V3): V3 => {
  const s = SPOTS[n - 1], c = Math.cos(s.yaw), si = Math.sin(s.yaw);
  return [c * d[0] - si * d[2], d[1], si * d[0] + c * d[2]];
};

/** the ray under a point of the stage (u, v from 0 to 1, from the top left), in spot n's own frame */
export function localRay(THREE: any, cam: any, n: number, u: number, v: number): { o: V3; d: V3 } {
  const a = new THREE.Vector3(u * 2 - 1, 1 - v * 2, -1).unproject(cam);
  const b = new THREE.Vector3(u * 2 - 1, 1 - v * 2, 1).unproject(cam);
  const d = b.sub(a).normalize();
  return { o: toLocal(n, [a.x, a.y, a.z]), d: dirToLocal(n, [d.x, d.y, d.z]) };
}

/** how far along a ray it enters a box (slab method); Infinity when it misses */
export function hitBox(r: { o: V3; d: V3 }, [lo, hi]: Box): number {
  let t0 = 0, t1 = Infinity;
  for (let i = 0; i < 3; i++) {
    const o = r.o[i], d = r.d[i];
    if (Math.abs(d) < 1e-12) {
      if (o < lo[i] || o > hi[i]) return Infinity;
      continue;
    }
    let a = (lo[i] - o) / d, b = (hi[i] - o) / d;
    if (a > b) [a, b] = [b, a];
    t0 = Math.max(t0, a);
    t1 = Math.min(t1, b);
    if (t0 > t1) return Infinity;
  }
  return t0;
}

/** where points of spot n's frame show on the stage (u, v from 0 to 1, from the top left); front: in front of the camera */
export function projectLocal(THREE: any, cam: any, n: number, pts: V3[]): { u: number; v: number; front: boolean }[] {
  const p = new THREE.Vector3();
  return pts.map((q) => {
    const w = toWorld(n, q);
    p.set(w[0], w[1], w[2]).project(cam);
    return { u: (p.x + 1) / 2, v: (1 - p.y) / 2, front: p.z > -1 && p.z < 1 };
  });
}

/** the eight corners of a box */
export const corners = ([lo, hi]: Box): V3[] => {
  const out: V3[] = [];
  for (const x of [lo[0], hi[0]]) for (const y of [lo[1], hi[1]]) for (const z of [lo[2], hi[2]]) out.push([x, y, z]);
  return out;
};

/** the screen rectangle (0..1) a box covers, or null when it is behind the camera */
export function boxOnScreen(THREE: any, cam: any, n: number, box: Box) {
  const pts = projectLocal(THREE, cam, n, corners(box));
  if (pts.some((p) => !p.front)) return null;
  const us = pts.map((p) => p.u), vs = pts.map((p) => p.v);
  return { u0: Math.min(...us), u1: Math.max(...us), v0: Math.min(...vs), v1: Math.max(...vs) };
}
