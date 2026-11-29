// For the browser tests only: when window.__testHooks is set before the page loads (Playwright's addInitScript), an
// experiment screen puts window.__labHooks up: what the stage and the sound hold now (the leftover check after
// resets and after leaving), the lab's state as plain data, and every sound of its catalog rendered offline (none
// may clip, none may be silent). Without the flag nothing is exposed.
import type { Lab } from './lab.svelte';
import type { StageHost } from './stage-host';
import * as audio from './audio';
import { BED, type Kit } from './sfx';
import { loadKits } from '../kit';

type Render = { inter: Float32Array; peak: number; sr: number };
/** the peak and the loudest 50 ms (RMS) of a stereo render */
function measure(r: Render) {
  const win = Math.round(0.05 * r.sr) * 2;
  let loud = 0;
  for (let i = 0; i + win <= r.inter.length; i += win / 2) {
    let s = 0;
    for (let j = i; j < i + win; j++) s += r.inter[j] * r.inter[j];
    loud = Math.max(loud, Math.sqrt(s / win));
  }
  return { peak: r.peak, loud };
}

export function labHooks(lab: Lab, host: () => StageHost | null) {
  return {
    counts: () => ({ stage: host()?.stats() ?? null, audio: audio.stats() }),
    state: () => lab.snapshot(),
    /** seconds from now to each of the lab's moments (lab.moments()), on the experiment clock */
    moments: () => Object.fromEntries(Object.entries(lab.moments()).map(([k, t]) => [k, t - lab.tl.now])),
    /** every sound of the lab's catalog in the middle and at the far right (the louder channel of a panned sound),
     *  the bed alone, and the bed with every sound at once */
    async renderSounds() {
      const { SOUND } = await loadKits();
      const render = async (fn: (k: Kit) => void) => measure(await SOUND.renderOffline(fn, 3.5, 48000));
      const out: Record<string, { peak: number; loud: number }> = {};
      for (const [name, fn] of Object.entries(lab.sfx)) {
        const a = await render((k) => fn(k, 0.05, {})), b = await render((k) => fn(k, 0.05, { pan: 1 }));
        out[name] = { peak: Math.max(a.peak, b.peak), loud: Math.max(a.loud, b.loud) };
      }
      out.bed = await render((k) => BED(k, 0.05, 3.45));
      out.mix = await render((k) => {
        BED(k, 0.05, 3.45);
        for (const fn of Object.values(lab.sfx)) fn(k, 0.3, {});
      });
      return out;
    },
  };
}
