// The stage host: one live 3D stage on a page. It loads three.js and the kits, builds the garden at a render size
// chosen for the device (quality.ts), and runs the frame loop: a plain frame whenever anything moves, then, once all
// is still, the same picture refined over the next frames (kit/progressive.ts) until it is clean, after which the
// loop sleeps until something changes. It keeps the camera rig fitted to the free part of the screen, turns camera
// moves into short fades under reduced motion or on slow devices, lowers the quality when frames stay slow, and
// handles what can go wrong: no WebGL 2, a lost context, a failed download, an error while building.
import { loadKits, type Kits } from '../kit';
import { createRefiner } from '../kit/progressive';
import { createGardenStyle, type Motion } from '../world/garden';
import { Rig, MOVE, type Framing } from '../world/rig';
import { FULL, type Rect } from '../world/camera';
import { BACKDROP } from '../world/home-shot';
import { shotCamera } from '../world/pick';
import { loadCanvasFonts } from '../fonts';
import { probeGpu, type GpuInfo } from './gpu';
import { reducedMotion } from './motion';
import { QUALITY, pickTier, deviceOf, renderSize, needsRecreate, lower, Pace, passesPerFrame, type Quality, type Tier } from './quality';

export type StageStatus = 'loading' | 'ready' | 'no-webgl' | 'lost' | 'error-open' | 'error-chunk';
/** crane: down from the garden to a spot; craneOut: back up; glide: a short move inside an experiment */
export type MoveKind = 'crane' | 'craneOut' | 'glide' | 'cut';
export type BuildContext = { kits: Kits; S: any; handles: any; quality: Quality };

export type HostOptions = {
  /** the element the canvas fills (it should have a size; the host sets position: relative if it has none) */
  container: HTMLElement;
  /** where the camera starts */
  framing: Framing;
  /** overrides for the kit's render settings (home page: no vignette, no grain) */
  render?: Record<string, number>;
  /** elements lying over the stage (top bar, tray, side panel, bottom sheet): the camera frames the rest */
  occluders?: () => (Element | null | undefined)[];
  onStatus?: (s: StageStatus) => void;
  /** after the world is built (again after every re-creation): an experiment adds its own things here */
  onBuild?: (ctx: BuildContext) => void | Promise<void>;
  /** what moves in the experiment at time t */
  motion?: (t: number) => Motion;
  /** the first time a still is complete (home page: fade the live garden in over the poster) */
  onStill?: () => void;
  /** test and tool use: force a quality instead of picking one for the device */
  quality?: Quality;
};

const CHUNK_RE = /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS/i;
export const isChunkError = (e: unknown) => CHUNK_RE.test(String((e as any)?.message ?? e));
const FADE_OUT = 160, FADE_IN = 220, RECREATE_DELAY = 300;
/** frames sent to the GPU and not done there yet, at most: a page whose frames come faster than the GPU draws them
 *  (frames timed by a timer, as under a test's virtual clock, or not held back by the browser) would otherwise queue
 *  seconds of work, and the browser's own updates (a resize, a CSS animation's end) would wait behind it (task 2.9) */
const IN_FLIGHT = 2;

type Live = {
  canvas: HTMLCanvasElement; S: any; handles: any; refiner: any; w: number; h: number; ignoreLoss: boolean;
  /** (tests) the programs used for the first time: in all, and when the stage was ready */
  firstUses: number; firstUsesReady: number;
  /** a fence after each frame still on the GPU, oldest first */
  fences: WebGLSync[];
};

export { reducedMotion };

/** resolves once the GPU has done all the work sent so far (a fence, polled between tasks: the page is not blocked) */
function gpuDone(gl: WebGL2RenderingContext, cap = 10000): Promise<void> {
  const sync = gl.isContextLost() ? null : gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  if (!sync) return Promise.resolve();
  gl.flush();
  const t0 = performance.now();
  return new Promise((resolve) => {
    const poll = () => {
      const lost = gl.isContextLost();
      if (lost || gl.getSyncParameter(sync, gl.SYNC_STATUS) === gl.SIGNALED || performance.now() - t0 > cap) {
        if (!lost) gl.deleteSync(sync);
        resolve();
      } else setTimeout(poll, 8);
    };
    setTimeout(poll, 0);
  });
}
/** ?tier=computer|phone|slow forces a quality that slow frames never lower, so tests can try the refinement on a
 *  software renderer and compare what a stage holds at one quality */
function forcedTier(): Tier | null {
  const v = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('tier') : null;
  return v === 'computer' || v === 'phone' || v === 'slow' ? v : null;
}
const materialsOf = (ob: any): any[] => [...(Array.isArray(ob.material) ? ob.material : [ob.material]), ob.customDepthMaterial, ob.customDistanceMaterial].filter(Boolean);
function texturesOf(m: any, out: (t: any) => void) {
  for (const k of Object.keys(m)) if (m[k]?.isTexture) out(m[k]);
  if (m.uniforms) for (const u of Object.values<any>(m.uniforms)) if (u?.value?.isTexture) out(u.value);
}
/** free what a part of the scene holds on the GPU: geometries, materials (with their shadow materials), textures;
 *  `seen`: what has been freed already, when several parts that share things are freed one after another */
export function disposeTree(root: any, seen = new Set<any>()) {
  const drop = (x: any) => { if (x && !seen.has(x)) { seen.add(x); x.dispose?.(); } };
  root.traverse((ob: any) => {
    drop(ob.geometry);
    for (const m of materialsOf(ob)) {
      texturesOf(m, drop);
      drop(m.depth);
      drop(m);
    }
    if (ob.isInstancedMesh) ob.dispose();
  });
}

export function createStageHost(o: HostOptions) {
  const { container } = o;
  const rig = new Rig(o.framing);
  const t0 = performance.now();
  const now = () => (performance.now() - t0) / 1000;
  let status: StageStatus = 'loading';
  let kits: Kits | null = null;
  let gpu: GpuInfo | null = null;
  let q: Quality = o.quality ?? QUALITY.computer;
  let L: Live | null = null;
  let raf = 0, last = 0, perFrame = 1, tRef = 0, recreateTimer = 0, building = false, settle = 0;
  /** a new stage has drawn its picture inside create(), where the viewers did not see it */
  let fresh = false;
  let destroyed = false, visible = true, onScreen = true, holding = false, dirty = true, sceneDirty = true, stillSent = false;
  let aspect = 1, rect: Rect = FULL;
  /** groups taken out of the scene by replace(), freed after the next frame; draws of hidden things still to do */
  const retired: any[] = [];
  let warming = 0;
  const pace = new Pace();
  const viewers = new Set<() => void>();
  let probe: any = null;

  if (getComputedStyle(container).position === 'static') container.style.position = 'relative';
  const fadeEl = document.createElement('div');
  fadeEl.setAttribute('aria-hidden', 'true');
  fadeEl.style.cssText = `position:absolute;inset:0;background:${BACKDROP};opacity:0;pointer-events:none;z-index:1`;
  container.appendChild(fadeEl);

  const setStatus = (s: StageStatus) => {
    status = s;
    container.dataset.stageStatus = s;
    if (s !== 'ready') markStill(false);
    o.onStatus?.(s);
  };
  const fail = (e: unknown) => {
    console.error(e);
    stop();
    setStatus(isChunkError(e) ? 'error-chunk' : 'error-open');
  };

  // ------------------------------------------------------------------ size and free area
  const cssSize = () => ({ w: container.clientWidth, h: container.clientHeight });
  function freeRect(): Rect {
    const c = container.getBoundingClientRect();
    if (!c.width || !c.height) return FULL;
    let x0 = 0, x1 = 1, y0 = 0, y1 = 1;
    for (const el of o.occluders?.() ?? []) {
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      const L = (r.left - c.left) / c.width, R = (r.right - c.left) / c.width, T = (r.top - c.top) / c.height, B = (r.bottom - c.top) / c.height;
      if (R <= 0 || L >= 1 || B <= 0 || T >= 1) continue;
      if (R - L >= 0.6) {                                   // a band across: the top bar, a bottom sheet
        if (T < 0.12 && B < 0.6) y0 = Math.max(y0, B);
        else if (B > 0.88 && T > 0.4) y1 = Math.min(y1, T);
      } else if (B - T >= 0.4) {                            // a band down a side: the tray, the side panel
        if (L < 0.12 && R < 0.6) x0 = Math.max(x0, R);
        else if (R > 0.88 && L > 0.4) x1 = Math.min(x1, L);
      }
    }
    // never frame into a sliver
    if (x1 - x0 < 0.35) { const m = (x0 + x1) / 2; x0 = Math.max(0, m - 0.175); x1 = Math.min(1, x0 + 0.35); }
    if (y1 - y0 < 0.35) { const m = (y0 + y1) / 2; y0 = Math.max(0, m - 0.175); y1 = Math.min(1, y0 + 0.35); }
    return { x0, x1, y0, y1 };
  }
  const sameRect = (a: Rect, b: Rect) => Math.abs(a.x0 - b.x0) + Math.abs(a.x1 - b.x1) + Math.abs(a.y0 - b.y0) + Math.abs(a.y1 - b.y1) < 0.004;
  const sizeAttr = () => { if (L) container.dataset.stageSize = `${L.w}x${L.h}`; };

  // ------------------------------------------------------------------ building and tearing down
  function makeCanvas() {
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
    return canvas;
  }
  /** prev: the handles of the stage this one replaces (a rebuild after a resize, a lower tier or a lost context) */
  async function create(canvas = makeCanvas(), prev: any = null) {
    const K = kits!.K, THREE = kits!.THREE;
    kits!.lp.settings.grain = !gpu?.software;
    const css = cssSize();
    aspect = css.w && css.h ? css.w / css.h : 16 / 9;
    rect = freeRect();
    const { w, h } = renderSize(css.w || 640, css.h || 360, window.devicePixelRatio || 1, q);
    // a software renderer (the slow tier) keeps the reference's shadows: the fitted ones cost it about 60 % per frame
    const style: any = createGardenStyle(kits, { sunMap: q.sunMap, skyMap: q.skyMap, fitShadows: q.tier !== 'slow' });
    Object.assign(style.render, o.render);
    let S: any;
    try {
      S = K.createStage(canvas, style, { width: w, height: h, samples: q.msaa ? 1 : 8 });
    } catch (e) {
      console.error(e);
      setStatus('no-webgl');
      return false;
    }
    const live: Live = { canvas, S, handles: style.handles, refiner: null, w, h, ignoreLoss: false, firstUses: 0, firstUsesReady: 0, fences: [] };
    if ((window as any).__testHooks) {
      // three asks for a program's log once, at its first use (the moment a driver may still have work to finish)
      const c = S.renderer.getContext(), log = c.getProgramInfoLog.bind(c);
      c.getProgramInfoLog = (p: WebGLProgram) => { live.firstUses++; return log(p); };
    }
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      if (live.ignoreLoss || destroyed) return;
      stop();
      setStatus('lost');
    });
    const inner = await style.build(S);
    const handles = style.handles;
    // the flags stay as the page left them (folded away over an experiment), at once, without playing their move again
    if (prev?.flagMode) handles.flagMode = { up: prev.flagMode.up, t0: -99 };
    handles.view.at = (t: number) => rig.at(t, aspect, rect);
    handles.view.aspect = aspect;
    if (o.onBuild) await o.onBuild({ kits: kits!, S, handles, quality: q });
    const refiner = createRefiner(S, inner);
    S.setApi(refiner.api);
    live.refiner = refiner;
    const gl = S.renderer;
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
    if (destroyed) { teardown(live); return false; }

    // every program the first frames use, compiled behind the loading state: with the parallel-compile extension
    // without blocking the page; otherwise at once (the first frame would do it anyway). This also counts the lights
    // before the first frame: three draws the shadow maps before it counts a frame's lights, so the shadow programs
    // of a first frame with no count yet are made for no lights, and made again at the next shadow update (task 2.9)
    {
      const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
      gl.setRenderTarget(rt);                                 // the scene is drawn into a linear target at run time
      const p = gpu?.parallelCompile ? gl.compileAsync(S.scene, S.camera, S.scene) : gl.compile(S.scene, S.camera, S.scene);
      gl.setRenderTarget(null);
      await p;
      rt.dispose();
    }
    const t = now();
    S.seek(t, 1);
    if (q.refine > 0) { refiner.refine(t, 2, q.refine + 1); tRef = t; }   // the refinement's own programs too
    await warmHidden(S);
    // many drivers (and software renderers) compile a shader for real at its first draw: wait for the GPU to finish
    // the frames above, so that cost is paid behind the loading state rather than in the first frames of a move
    await gpuDone(gl.getContext());
    if (destroyed) { teardown(live); return false; }
    L = live;
    live.firstUsesReady = live.firstUses;
    dirty = false; sceneDirty = false; fresh = true;
    container.insertBefore(canvas, fadeEl);
    sizeAttr();
    return true;
  }

  /** The things an experiment shows later (hidden until then) are drawn once each, a few small draws per frame, into a
   *  1 x 1 target like the one the scene is drawn into (the same format and MSAA samples), with their shadows: a
   *  compiled program is not enough, as many drivers (and software renderers) finish a shader, or build the GPU state
   *  for it, at its first draw, and the first draw also asks the driver whether the program linked, which waits for
   *  all of that. Measured on a real GPU: 110 ms at the pot the student had just put down (task 2.9).
   *  root: the part of the scene to look in (a group built again by replace()); alive: whether to go on */
  async function warmHidden(S: any, root: any = S.scene, alive = () => !destroyed) {
    const THREE = kits!.THREE, gl = S.renderer, scene = S.scene;
    const shown = (ob: any) => { for (let o = ob; o; o = o.parent) if (!o.visible) return false; return true; };
    const todo: any[] = [], seen = new Set<string>();
    root.traverse((ob: any) => {
      if (!(ob.isMesh || ob.isPoints || ob.isLine) || shown(ob)) return;
      const ms = Array.isArray(ob.material) ? ob.material : [ob.material];
      const key = ms.map((m: any) => m?.uuid).join() + (ob.isInstancedMesh ? 'i' : '') + (ob.isSkinnedMesh ? 's' : '');
      if (!seen.has(key)) { seen.add(key); todo.push(ob); }
    });
    if (!todo.length) return;
    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: S.msaa });
    const inScene = (ob: any) => { let o = ob; while (o.parent) o = o.parent; return o === scene; };
    let start = performance.now();
    for (const ob of todo) {
      if (!alive()) break;
      if (!inScene(ob)) continue;                           // taken out of the scene meanwhile (another reset)
      const saved: [any, boolean][] = [];
      scene.traverse((o: any) => { if (o !== scene && !o.isLight) { saved.push([o, o.visible]); o.visible = false; } });
      for (let o = ob; o && o !== scene; o = o.parent) o.visible = true;
      const culled = ob.frustumCulled;
      ob.frustumCulled = false;
      gl.shadowMap.needsUpdate = true;                      // its shadow too (the shadow map then holds only it)
      gl.setRenderTarget(rt);
      gl.render(scene, S.camera);
      gl.setRenderTarget(null);
      gl.shadowMap.needsUpdate = true;                      // so the next frame draws the whole scene's shadows again
      ob.frustumCulled = culled;
      for (const [o, v] of saved) o.visible = v;
      if (performance.now() - start > 6) {
        await new Promise((r) => requestAnimationFrame(r));
        start = performance.now();
      }
    }
    rt.dispose();
  }

  function disposeScene(S: any) {
    const seen = new Set<any>();
    for (const g of retired.splice(0)) disposeTree(g, seen);
    disposeTree(S.scene, seen);
    if (S.scene.environment && !seen.has(S.scene.environment)) S.scene.environment.dispose();
  }
  /** a group built again (replace()) gets its programs now, from the cache, as the stage's first compile did: the
   *  same materials, compiled into a target like the scene's; its hidden things are drawn once each too, as at the
   *  start (the same GPU uploads, so a reset leaves the counts as fresh) */
  function prepare(live: Live, root: any) {
    const THREE = kits!.THREE, gl = live.S.renderer;
    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
    try {
      gl.setRenderTarget(rt);
      gl.compile(root, live.S.camera, live.S.scene);
    } catch (e) { console.warn(e); }
    gl.setRenderTarget(null);
    rt.dispose();
    warming++;
    warmHidden(live.S, root, () => !destroyed && L === live)
      .catch((e) => console.warn(e))
      .finally(() => { warming--; });
  }
  function freeRetired() {
    const seen = new Set<any>();
    for (const g of retired.splice(0)) disposeTree(g, seen);
  }
  function teardown(live: Live) {
    live.ignoreLoss = true;
    try {
      const c = live.S.renderer.getContext();
      if (!c.isContextLost()) for (const f of live.fences) c.deleteSync(f);
      live.fences.length = 0;
      live.refiner?.dispose();
      disposeScene(live.S);
      live.S.renderer.dispose();
      if (!live.S.renderer.getContext().isContextLost()) live.S.renderer.forceContextLoss();
    } catch (e) { console.warn(e); }
    live.canvas.remove();
  }

  /** a still copy of the canvas that holds the place while a new stage is built */
  function placeholder(live: Live) {
    try {
      if (live.S.renderer.getContext().isContextLost()) return null;
      const c = document.createElement('canvas');
      c.width = live.w; c.height = live.h; c.setAttribute('aria-hidden', 'true');
      c.style.cssText = live.canvas.style.cssText;
      c.getContext('2d')!.drawImage(live.canvas, 0, 0);
      container.insertBefore(c, live.canvas);
      return c;
    } catch { return null; }
  }

  async function rebuild(keepPicture: boolean) {
    if (building || destroyed || !kits) return;
    building = true;
    stop();
    markStill(false);
    const old = L;
    L = null;
    const ph = old && keepPicture ? placeholder(old) : null;
    if (old) teardown(old);                     // before the new stage draws: they share cached geometry
    try {
      if (await create(undefined, old?.handles)) { setStatus('ready'); schedule(); }
    } catch (e) { fail(e); }
    ph?.remove();
    building = false;
  }
  function scheduleRecreate(delay: number) {
    clearTimeout(recreateTimer);
    recreateTimer = window.setTimeout(() => rebuild(true), delay);
  }

  // ------------------------------------------------------------------ the frame loop
  function schedule() {
    if (!raf && !destroyed && status === 'ready' && L && visible && onScreen) raf = requestAnimationFrame(frame);
  }
  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0; last = 0;
  }
  function motionAt(t: number): Motion {
    const a: Motion = L?.handles.motion(t) ?? 'none', b = o.motion?.(t) ?? 'none';
    if (a === 'none') return b;
    return b === 'none' || a === b ? a : 'active';
  }
  function frame(ts: number) {
    raf = 0;
    const live = L;
    if (!live || status !== 'ready') return;
    // the GPU is still on the frames before: this one waits (the time between two frames drawn then counts the wait)
    if (behind(live)) { schedule(); return; }
    const dt = last ? ts - last : 0;
    last = ts;
    const t = now(), m = motionAt(t), gl = live.S.renderer, ref = live.refiner;
    try {
      const moving = rig.moving(t) || m === 'active' || m === 'unshadowed' || (m === 'ambient' && q.refine === 0);
      if (dirty || moving) {
        // Cache a caster's final resting transform before reusing its map for unshadowed motion.
        const world = sceneDirty || m === 'active' || m === 'ambient';
        if (world || (m === 'unshadowed' && settle === 2) || !ref.shadowsCentred) gl.shadowMap.needsUpdate = true;
        ref.shadowsCentred = true;
        live.S.seek(t, 1);
        sent(live);
        if (retired.length) freeRetired();      // the new group has drawn (and its shadows): the old one can go
        ref.reset();
        dirty = sceneDirty = false;
        look();
        settle = moving ? (world ? 2 : 1) : 0;
        markStill(false);
        if (dt && pace.add(dt)) degrade();
        schedule();
        return;
      }
      // everything has stopped since the last plain frame, which was drawn a moment before: the picture at rest
      // (pass 0 of the refinement, or one more plain frame), with the shadows drawn again if the world had moved
      if (settle) {
        if (settle === 2) ref.shadowsCentred = false;
        settle = 0;
        if (q.refine === 0 || holding) {
          if (!ref.shadowsCentred) gl.shadowMap.needsUpdate = true;
          ref.shadowsCentred = true;
          live.S.seek(t, 1);
          sent(live);
        }
        // the viewers last saw the camera of the last plain frame, which can be well before the end of a move when
        // frames are sparse (a slow GPU): give them the camera at rest
        look();
      } else if (fresh) look();                  // a rebuilt stage at rest (its first frame may be a refinement pass)
      if (q.refine > 0 && !holding) {
        if (ref.passes === 0) tRef = t;
        const ambient = m === 'ambient';
        perFrame = ref.passes === 0 ? 1 : passesPerFrame(perFrame, dt);
        const done = ref.refine(ambient ? t : tRef, perFrame, q.refine + 1, ambient);
        sent(live);
        if (!done) { schedule(); return; }
      }
      if (!holding) {
        markStill(true);
        if (!stillSent) { stillSent = true; o.onStill?.(); }
      }
      last = 0;                                  // asleep until something changes
    } catch (e) { fail(e); }
  }
  /** the viewers (the labels and buttons over the stage) are given the camera of the picture now shown */
  function look() {
    fresh = false;
    for (const f of viewers) f();
  }
  /** whether the GPU is still on IN_FLIGHT frames sent before (the fences it has passed are let go) */
  function behind(live: Live) {
    const c: WebGL2RenderingContext = live.S.renderer.getContext(), f = live.fences;
    if (c.isContextLost()) { f.length = 0; return false; }
    while (f.length && c.getSyncParameter(f[0], c.SYNC_STATUS) === c.SIGNALED) c.deleteSync(f.shift()!);
    return f.length >= IN_FLIGHT;
  }
  /** a fence after the frame just sent */
  function sent(live: Live) {
    const c: WebGL2RenderingContext = live.S.renderer.getContext();
    const s = c.isContextLost() ? null : c.fenceSync(c.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (!s) return;
    live.fences.push(s);
    c.flush();
  }
  /** data-stage-still: the picture is finished and the loop asleep (tests and tools wait for it) */
  function markStill(on: boolean) {
    if (on !== (container.dataset.stageStill === '1')) {
      if (on) container.dataset.stageStill = '1'; else delete container.dataset.stageStill;
    }
  }
  function degrade() {
    pace.reset();
    if (forcedTier()) return;                     // a forced tier stays as it is
    const next = lower(q);
    if (!next) return;
    q = next;
    container.dataset.stageTier = q.tier;
    scheduleRecreate(0);
  }

  // ------------------------------------------------------------------ watching the page
  const ro = new ResizeObserver(() => {
    const live = L;
    if (!live) return;
    const css = cssSize();
    if (!css.w || !css.h) return;
    const a = css.w / css.h, r = freeRect();
    if (Math.abs(a - aspect) > 1e-4 || !sameRect(r, rect)) { aspect = a; rect = r; live.handles.view.aspect = a; invalidate(); }
    if (needsRecreate({ w: live.w, h: live.h }, renderSize(css.w, css.h, window.devicePixelRatio || 1, q))) scheduleRecreate(RECREATE_DELAY);
  });
  ro.observe(container);
  const io = new IntersectionObserver((es) => {
    onScreen = es.some((e) => e.isIntersecting);
    if (onScreen) schedule(); else stop();
  });
  io.observe(container);
  const onVisibility = () => {
    visible = document.visibilityState !== 'hidden';
    if (visible) schedule(); else stop();
  };
  document.addEventListener('visibilitychange', onVisibility);

  // ------------------------------------------------------------------ the page's handle
  function invalidate(scene = false) {
    dirty = true;
    if (scene) sceneDirty = true;
    schedule();
  }
  function fade(cut: () => void): Promise<void> {
    return new Promise((resolve) => {
      fadeEl.style.transition = `opacity ${FADE_OUT}ms ease-in`;
      fadeEl.style.opacity = '1';
      setTimeout(() => {
        cut();
        requestAnimationFrame(() => {
          fadeEl.style.transition = `opacity ${FADE_IN}ms ease-out`;
          fadeEl.style.opacity = '0';
          setTimeout(resolve, FADE_IN);
        });
      }, FADE_OUT + 10);
    });
  }

  async function start() {
    setStatus('loading');
    const canvas = makeCanvas();
    gpu = probeGpu(canvas);
    container.dataset.stageRenderer = gpu.renderer || 'none';
    if (!gpu.webgl2) { setStatus('no-webgl'); return; }
    if (!o.quality) q = QUALITY[forcedTier() ?? pickTier(deviceOf(gpu))];
    container.dataset.stageTier = q.tier;
    try {
      kits = await loadKits();
      await loadCanvasFonts();
      if (destroyed) return;
      building = true;
      const ok = await create(canvas);
      building = false;
      if (ok && !destroyed) { setStatus('ready'); schedule(); }
    } catch (e) {
      building = false;
      fail(e);
    }
  }

  return {
    rig, now,
    /** the element the stage fills */
    el: container,
    get status() { return status; },
    get quality() { return q; },
    get gpu() { return gpu; },
    get stage() { return L?.S ?? null; },
    get handles() { return L?.handles ?? null; },
    get kits() { return kits; },

    start,
    /** move the camera to a framing; resolves when the move is over */
    go(f: Framing, kind: MoveKind = 'glide'): Promise<void> {
      const dur = kind === 'cut' ? 0 : kind === 'crane' ? MOVE.craneIn : kind === 'craneOut' ? MOVE.craneOut : MOVE.glide;
      if (dur > 0 && (reducedMotion() || q.fades) && status === 'ready') {
        return fade(() => { rig.go(f, now(), 0, aspect, rect); invalidate(); });
      }
      rig.go(f, now(), dur, aspect, rect);
      invalidate();
      return new Promise((r) => setTimeout(r, dur * 1000));
    },
    /** something changed: draw again (scene = true when the world moved, not only the camera) */
    invalidate,
    /** the free area changed (a panel opened): glide the framing to it */
    layout(animate = true) {
      const r = freeRect();
      if (sameRect(r, rect)) return;
      if (animate && !reducedMotion() && !q.fades) rig.go(rig.framing, now(), MOVE.glide, aspect, rect);
      rect = r;
      invalidate();
    },
    /** a camera at the rig's shot of this moment, without the kit's sample jitter: for rays under the pointer and
     *  for HTML laid over the 3D (world/pick.ts) */
    view(): { cam: any; THREE: any } | null {
      if (!kits || status !== 'ready') return null;
      probe ??= new kits.THREE.PerspectiveCamera(26, aspect, 0.05, 1000);
      return { cam: shotCamera(kits.K, probe, rig.at(now(), aspect, rect), aspect), THREE: kits.THREE };
    },
    /** call fn after every frame that drew a new picture (the camera or the world moved, the stage was resized), and
     *  once more on the frame where the picture comes to rest */
    watch(fn: () => void) {
      viewers.add(fn);
      return () => { viewers.delete(fn); };
    },
    /** hold the refinement while a pointer is down, so a drag never waits on a refining pass */
    hold(on: boolean) {
      holding = on;
      if (!on) schedule();
    },
    /** after a lost context or an error: build the stage again */
    async retry() {
      if (!kits) return start();
      setStatus('loading');
      await rebuild(false);
    },
    /** put a group built again in the place of an old one (an experiment starting again): the new group takes the
     *  old one's programs from the cache, and the old one is freed on the GPU after the next frame */
    replace<T = any>(old: any, make: () => T): T {
      const next: any = make(), parent = old.parent, live = L;
      parent?.add(next);
      old.removeFromParent();
      if (live && parent && status === 'ready') {
        prepare(live, next);
        retired.push(old);
      } else disposeTree(old);
      invalidate(true);
      return next;
    },
    /** what the stage holds now (tests: nothing may be left over after a reset or after leaving) */
    stats() {
      const S = L?.S;
      if (!S) return null;
      const info = S.renderer.info, programs: any[] = info.programs ?? [];
      const geometries = new Set<any>(), materials = new Set<any>(), textures = new Set<any>();
      let objects = 0;
      S.scene.traverse((ob: any) => {
        objects++;
        if (ob.geometry) geometries.add(ob.geometry);
        for (const m of materialsOf(ob)) {
          materials.add(m);
          if (m.depth) materials.add(m.depth);
          texturesOf(m, (t) => textures.add(t));
        }
      });
      return {
        gpu: { geometries: info.memory.geometries, textures: info.memory.textures, programs: programs.length, programUses: programs.reduce((n, p) => n + (p.usedTimes ?? 0), 0) },
        scene: { objects, geometries: geometries.size, materials: materials.size, textures: textures.size },
        retired: retired.length,
        warming,
        /** programs used for the first time since this stage was ready (each may wait on the driver) */
        lateFirstUses: L!.firstUses - L!.firstUsesReady,
      };
    },
    destroy() {
      destroyed = true;
      viewers.clear();
      stop();
      clearTimeout(recreateTimer);
      ro.disconnect(); io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      if (L) teardown(L);
      L = null;
      fadeEl.remove();
    },
  };
}
export type StageHost = ReturnType<typeof createStageHost>;
