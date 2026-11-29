// The GPU probe off the page's thread (probeGpuOffThread in gpu.ts): one look at a WebGL 2 context, then it is let go.
import { readGpu } from './gpu';

self.onmessage = () => {
  let gl: WebGL2RenderingContext | null = null;
  try {
    gl = new OffscreenCanvas(1, 1).getContext('webgl2') as WebGL2RenderingContext | null;
  } catch {
    // no WebGL 2 in a worker here
  }
  const info = readGpu(gl);
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  self.postMessage(info);
};
