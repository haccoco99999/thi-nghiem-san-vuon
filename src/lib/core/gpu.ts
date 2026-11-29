// What this browser's WebGL 2 can do, probed once per visit (RENDERING TECHNOLOGY): whether WebGL 2 exists at all
// (three.js r187 needs it), the renderer's name (a software renderer means a slow device), and whether shaders compile
// in parallel (KHR_parallel_shader_compile; without it compileAsync returns at once).

export type GpuInfo = { webgl2: boolean; renderer: string; software: boolean; parallelCompile: boolean };

/** renderer names of software rasterisers: SwiftShader (headless Chrome, Lighthouse), llvmpipe and friends (Mesa),
 *  Microsoft Basic Render Driver (Windows without a GPU driver, many virtual machines) */
export const SOFTWARE_RE = /swiftshader|llvmpipe|softpipe|lavapipe|swrast|software|basic render|mesa offscreen/i;
export const isSoftware = (renderer: string) => SOFTWARE_RE.test(renderer);

/**
 * The context attributes three.js r187 asks for when the STAGE kit creates its renderer (three always asks for alpha;
 * the kit sets the rest). A probe made on the stage's own canvas with exactly these leaves its context for three.js
 * to take over (getContext returns the existing context), so a page with a stage creates one WebGL context, not two.
 */
export const STAGE_CONTEXT: WebGLContextAttributes = {
  alpha: true, depth: true, stencil: false, antialias: false, premultipliedAlpha: true,
  preserveDrawingBuffer: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: false,
};

let cached: GpuInfo | null = null;
const NONE: GpuInfo = { webgl2: false, renderer: '', software: false, parallelCompile: false };

/** what a WebGL 2 context tells about its GPU (a canvas's context, or an OffscreenCanvas's in a worker) */
export function readGpu(gl: WebGL2RenderingContext | null): GpuInfo {
  if (!gl) return NONE;
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const renderer = String((dbg && gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) || gl.getParameter(gl.RENDERER) || '');
  return { webgl2: true, renderer, software: isSoftware(renderer), parallelCompile: !!gl.getExtension('KHR_parallel_shader_compile') };
}

/** canvas: the stage's canvas, whose context is kept for the stage; without one a throwaway canvas is used */
export function probeGpu(canvas?: HTMLCanvasElement): GpuInfo {
  if (cached) return cached;
  let info = NONE;
  try {
    const gl = (canvas ?? document.createElement('canvas')).getContext('webgl2', canvas ? STAGE_CONTEXT : undefined) as WebGL2RenderingContext | null;
    info = readGpu(gl);
    if (gl && !canvas) gl.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    // no WebGL 2: the no-3D message
  }
  return (cached = info);
}

/**
 * The home page's probe, in a worker on an OffscreenCanvas: making a context can block for a few hundred milliseconds
 * on a software renderer (Lighthouse runs on one), which the page must not pay for a garden it will not show. Where a
 * worker gets no WebGL 2 (Safari before 17 has no WebGL in workers), the probe runs on the page after all; null when
 * the worker does not answer in time.
 */
export function probeGpuOffThread(timeout = 5000): Promise<GpuInfo | null> {
  if (cached) return Promise.resolve(cached);
  if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') return Promise.resolve(probeGpu());
  return new Promise((resolve) => {
    let w: Worker;
    try {
      w = new Worker(new URL('./gpu-worker.ts', import.meta.url), { type: 'module' });
    } catch {
      resolve(probeGpu());
      return;
    }
    const end = (info: GpuInfo | null) => {
      clearTimeout(timer);
      w.terminate();
      if (info?.webgl2) cached = info;
      resolve(info && !info.webgl2 ? probeGpu() : info);
    };
    const timer = setTimeout(() => end(null), timeout);
    w.onmessage = (e: MessageEvent<GpuInfo>) => end(e.data);
    w.onerror = () => end(null);
    w.postMessage(0);
  });
}
