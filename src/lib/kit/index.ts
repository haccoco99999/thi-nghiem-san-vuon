// Loads three.js, then the two kits (classic scripts that read globalThis.THREE and write window.K / window.SOUND).
// Always called from client code after the first paint; never on the home page's critical path.
import { createLowPoly } from '../lowpoly';

export type Kits = { THREE: any; K: any; SOUND: any; STYLES: any[]; lp: ReturnType<typeof createLowPoly> };
let loading: Promise<Kits> | null = null;
let loaded: Kits | null = null;

export function loadKits(): Promise<Kits> {
  return (loading ??= (async () => {
    const THREE = await import('three');
    (globalThis as any).THREE = THREE;
    await import('./stage.js');
    await import('./sound.js');
    const g = globalThis as any;
    return (loaded = { THREE, K: g.K, SOUND: g.SOUND, STYLES: g.STYLES, lp: createLowPoly(THREE, g.K) });
  })());
}
/** the kits if they have loaded already (inside a click, where waiting for them would lose the click) */
export const loadedKits = () => loaded;
