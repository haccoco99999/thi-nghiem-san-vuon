// The garden: one miniature world shared by all 8 experiments. Built with the reference's tools (lowpoly.ts) and
// lit as the reference is lit (one low warm sun, cool sky fill, peach haze). A "style" in the STAGE kit's sense.
// build(S) returns { update(t) } plus handles: the host sets `view` (a fixed shot, or at(t) from the camera rig, and
// the stage's aspect ratio) and `extras` (a block-out or an experiment's own group). update(t) only reads state and
// the time, so it can run many times per frame (the kit calls it once per sample).
import { createTables } from './lab-table';

export const SPOTS: { n: number; name: string; x: number; z: number; yaw: number }[] = [
  { n: 1, name: 'ĐẬU XANH', x: -7.5, z: 3.2, yaw: 0.5 },
  { n: 2, name: 'TRAO ĐỔI KHÍ', x: -3.4, z: 6.4, yaw: 0.2 },
  { n: 3, name: 'GÀ CON', x: 2.2, z: 6.9, yaw: -0.1 },
  { n: 4, name: 'CHUỘT BẠCH', x: 7.0, z: 4.0, yaw: -0.5 },
  { n: 5, name: 'HOA CÀ CHUA', x: -7.2, z: -3.2, yaw: 0.6 },
  { n: 6, name: 'NHÂN GIỐNG', x: -2.6, z: -6.2, yaw: 0.3 },
  { n: 7, name: 'BƯỚM', x: 3.0, z: -6.6, yaw: -0.2 },
  { n: 8, name: 'HEO', x: 7.6, z: -2.8, yaw: -0.6 },
];

/** shift: where the subject should sit on screen, as a fraction of the frame from its centre (x right, y down); the
 *  camera's view offset moves it there, so the subject stays centred in the free area between the tray and the panel. */
export type Shot = { pos: [number, number, number]; target: [number, number, number]; fov: number; aperture?: number; shift?: [number, number] };
export const GARDEN_SHOT: Shot = { pos: [0, 15, 24], target: [0, 0, 0.5], fov: 28, aperture: 0.05 };
/** the area the whole-garden shot must keep in view: every table and the top of every flag */
export const GARDEN_AREA: [number, number, number][] = SPOTS.flatMap((s) => [
  [s.x - 1.4, 0.8, s.z - 0.9], [s.x + 1.4, 0.8, s.z + 0.9], [s.x - 1.4, 0, s.z + 0.9], [s.x + 1.4, 0, s.z - 0.9],
  [s.x + (s.n % 2 ? -2.0 : 2.0), 2.3, s.z],
] as [number, number, number][]);

/** The shot for one experiment's spot: a long lens, slightly above the table, as at a model. */
export function spotShot(n: number, dist = 7.5, height = 3.4): Shot {
  const s = SPOTS[n - 1];
  const ax = Math.sin(s.yaw), az = Math.cos(s.yaw);
  return { pos: [s.x + ax * dist, height, s.z + az * dist], target: [s.x, 0.7, s.z], fov: 26, aperture: 0.03 };
}

export type View = { shot: Shot; at?: (t: number) => Shot; aspect?: number };
export type Motion = 'none' | 'ambient' | 'active';
/** the flags' state: up (they pop up one after another from t0) or folded away (from t0); null leaves them alone */
export type FlagMode = { up: boolean; t0: number } | null;
const FLAG_STAGGER = 0.07, FLAG_POP = 1.2, FLAG_FOLD = 0.5, HOP = 0.5;

// the world's geometry is the same on every stage, so a re-created stage (a turned phone, a lower quality) reuses it
const cache = new Map<string, any>();
const once = <T>(key: string, make: () => T): T => {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key);
};
// a break between build steps, so the page keeps answering while the world is built (not throttled like timers)
const pause = () => new Promise<void>((r) => {
  if (typeof MessageChannel === 'undefined') return void setTimeout(r, 0);
  const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0);
});

export function createGardenStyle(kits: any, opts: { flags?: boolean; trees?: boolean; sunMap?: number; skyMap?: number } = {}) {
  const { THREE, K, lp } = kits;
  const { PAL, tone, facet, faceted, mesh, scatter, surface, pineGeo, treeGeo, rockGeo, flag } = lp;
  const view: View = { shot: GARDEN_SHOT };
  const extras = new THREE.Group();
  const handles: any = {
    view, extras, flags: [] as any[],
    flagMode: null as FlagMode,
    /** a flag that jumps once (home page: the card or the flag under the pointer) */
    hop: null as { n: number; t0: number } | null,
    /** what an experiment adds to motion(t) */
    extraMotion: null as ((t: number) => Motion) | null,
    /** an experiment's own update(t), run before the camera is set */
    extraUpdate: null as ((t: number) => void) | null,
    /** whether anything in the world moves at time t (camera moves are the rig's business); an animation set to start
     *  a moment later counts already, so the frame loop stays awake for it */
    motion(t: number): Motion {
      const f = handles.flagMode, h = handles.hop;
      const flags = f && t < f.t0 + (f.up ? FLAG_STAGGER * 8 + FLAG_POP : FLAG_FOLD);
      const hop = h && t < h.t0 + HOP;
      if (flags || hop) return 'active';
      return handles.extraMotion?.(t) ?? 'none';
    },
  };

  const style = {
    id: 'garden',
    name: 'Phòng thí nghiệm sân vườn',
    duration: 1e6,
    fonts: ['700 150px "Oswald"'],
    render: { samples: 1, shutter: 0, tone: 'neutral', exposure: 1.0, bloom: 0.2, bloomThreshold: 1.25, vignette: 0.22, grain: 0.014, fov: 28, background: PAL.haze, far: 400, shadows: true },
    handles,
    async build(S: any) {
      const { scene, camera } = S;
      const N = K.noise(7);
      const SUN = new THREE.Vector3(-0.78, 0.4, 0.3).normalize();
      K.env(S, { top: '#7db7dd', horizon: '#ffe2c4', bottom: '#8fa98a', intensity: 0.55, panels: [{ pos: [SUN.x * 30, SUN.y * 30, SUN.z * 30], size: [10, 10], color: PAL.sun, power: 14, round: true }] });
      K.sun(S, { pos: [SUN.x * 45, SUN.y * 45, SUN.z * 45], target: [0, 0, 0], color: '#ffe0ba', power: 3.5, size: 15, soft: 2.2, mapSize: opts.sunMap ?? 2048, far: 110, normalBias: 0.03 });
      K.skyLight(S, { color: '#a9c9ff', power: 0.9, size: 13, center: [0, 1, 0], mapSize: opts.skyMap ?? 1024, spread: 0.9 });
      scene.fog = new THREE.Fog(PAL.haze, 26, 80);
      const sky = new THREE.Mesh(once('sky', () => new THREE.SphereGeometry(300, 32, 16)), new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false, fog: false,
        uniforms: { top: { value: new THREE.Color(PAL.skyTop) }, pale: { value: new THREE.Color(PAL.skyPale) }, haze: { value: new THREE.Color(PAL.haze) }, sunC: { value: new THREE.Color(PAL.sun) }, sunDir: { value: SUN } },
        vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `varying vec3 vD; uniform vec3 top, haze, pale, sunC, sunDir;
          void main(){ vec3 d = normalize(vD); float s = max(dot(d, sunDir), 0.0); float y = max(d.y, 0.0);
            vec3 c = mix(mix(haze, pale, smoothstep(0.0, 0.12, y)), top, smoothstep(0.06, 0.5, y));
            c += sunC * (pow(s, 5.0) * 0.35 + pow(s, 40.0) * 0.8); gl_FragColor = vec4(c, 1.0); }`,
      }));
      scene.add(sky);
      await pause();

      // ground: a round meadow with a flat pad under every table; the rim fades into the haze
      const pad = (x: number, z: number) => { let m = 0; for (const s of SPOTS) m = Math.max(m, 1 - Math.min(1, Math.hypot(x - s.x, z - s.z) / 2.6)); return m; };
      const height = (x: number, z: number) => {
        const r = Math.hypot(x, z), edge = Math.max(0, r - 11);
        const rolling = (N.fbm(x * 0.18, z * 0.18, 1, 3) * 0.55 + 0.1) * (1 - pad(x, z));
        return rolling - edge * edge * 0.05;
      };
      const groundGeo = once('ground', () => {
        const pts = scatter([-40, -40, 40, 40], (x: number, z: number) => 0.9 + Math.max(0, Math.hypot(x, z) - 10) * 0.18, 3);
        for (const s of SPOTS) for (let a = 0; a < 8; a++) pts.push([s.x + Math.cos(a * 0.785) * 1.6, s.z + Math.sin(a * 0.785) * 1.6]);
        const paintGround = (c: any, n: any) => {
          const key = c.x * 12.9898 + c.z * 78.233, p = pad(c.x, c.z);
          const name = p > 0.55 ? 'sand' : N.fbm(c.x * 0.3, c.z * 0.3, 3, 2) > 0.02 ? 'meadow' : 'grass';
          return tone(PAL[name], key, 1);
        };
        return facet(surface(pts, height), paintGround);
      });
      scene.add(mesh(groundGeo, faceted()));
      await pause();

      // props: pines, round trees and rocks, kept off the lab spots
      if (opts.trees !== false) {
        const { kinds, bucket } = once('trees', () => {
          const r = K.rng(21), taken: number[][] = [];
          const free = (x: number, z: number, gap: number) => taken.every((q) => Math.hypot(q[0] - x, q[1] - z) > gap) && SPOTS.every((s) => Math.hypot(s.x - x, s.z - z) > 3.4);
          const kinds: any[] = [[pineGeo(1), 0], [pineGeo(2, 0.8), 0], [treeGeo(3, PAL.leaf), 0], [treeGeo(4, PAL.forest), 0], [rockGeo(5), 0]];
          const bucket: any[][] = kinds.map(() => []);
          for (let i = 0; i < 700; i++) {
            const x = r.range(-22, 22), z = r.range(-20, 20);
            const d = Math.hypot(x, z);
            if (d < 5 || d > 21 || !free(x, z, 0.8)) continue;
            taken.push([x, z]);
            const k = r.chance(0.2) ? 4 : r.int(0, 3);
            bucket[k].push({ x, z, y: height(x, z) - 0.03, s: r.range(0.7, 1.3) * (k === 4 ? 0.9 : 1.4), rot: r.range(0, 6.28) });
          }
          return { kinds, bucket };
        });
        bucket.forEach((list: any[], k: number) => {
          if (!list.length) return;
          const im = new THREE.InstancedMesh(kinds[k][0], faceted(), list.length);
          im.castShadow = true; im.receiveShadow = true;
          const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
          list.forEach((p, i) => { q.setFromEuler(e.set(0, p.rot, 0)); m.compose(new THREE.Vector3(p.x, p.y, p.z), q, new THREE.Vector3(p.s, p.s, p.s)); im.setMatrixAt(i, m); });
          scene.add(im);
        });
        await pause();
      }

      // the eight lab tables, each with its paper flag
      const { table } = createTables(kits);
      for (const s of SPOTS) {
        const t = table(s.n); t.position.set(s.x, height(s.x, s.z), s.z); t.rotation.y = s.yaw; scene.add(t);
        if (opts.flags !== false) {
          const f: any = flag(s.n, s.name, { height: 1.6, side: s.n % 2 ? 1 : -1 });
          f.baseY = height(s.x, s.z);
          f.group.position.set(s.x + (s.n % 2 ? -2.0 : 2.0), f.baseY, s.z); f.pop(99, 0);
          scene.add(f.group); handles.flags.push(f);
        }
      }
      scene.add(extras);

      const api = {
        update(t: number) {
          const fm: FlagMode = handles.flagMode, hop = handles.hop;
          if (fm) handles.flags.forEach((f: any, i: number) => (fm.up ? f.pop(t, fm.t0 + i * FLAG_STAGGER) : f.fold(t, fm.t0)));
          handles.flags.forEach((f: any, i: number) => {
            const u = hop && hop.n === i + 1 ? (t - hop.t0) / HOP : -1;
            f.group.position.y = f.baseY + (u > 0 && u < 1 ? u * (1 - u) : 0);
          });
          handles.extraUpdate?.(t);
          const v = view.at ? view.at(t) : view.shot;
          if (view.aspect && Math.abs(camera.aspect - view.aspect) > 1e-6) { camera.aspect = view.aspect; camera.updateProjectionMatrix(); }
          // the haze starts just in front of the target, however far a fitted shot has pulled the camera back
          const d = Math.hypot(v.pos[0] - v.target[0], v.pos[1] - v.target[1], v.pos[2] - v.target[2]);
          scene.fog.near = Math.max(26, d - 4); scene.fog.far = Math.max(80, d + 54);
          K.look(camera, v.pos, v.target, v.fov);
          K.focus(camera, v.target, v.aperture ?? 0);
          if (v.shift && (v.shift[0] || v.shift[1])) camera.setViewOffset(S.W, S.H, -v.shift[0] * S.W, -v.shift[1] * S.H, S.W, S.H);
          else if (camera.view?.enabled) camera.clearViewOffset();
        },
      };
      return api;
    },
  };
  return style;
}
