import { error } from '@sveltejs/kit';
import { SHARED } from '$lib/content/shared';
import type { ExperimentModule } from '$lib/core/lab.svelte';
import type { EntryGenerator } from './$types';

export const ssr = false;
// prerendered as empty shells (ssr is off) that load the experiment in the browser: GitHub Pages answers a deep link
// or a reload with 200, and the service worker precaches each shell for offline use
export const prerender = true;
export const entries: EntryGenerator = () => SHARED.cards.map((c) => ({ n: String(c.n) }));

// each experiment is its own chunk, loaded when its page opens
const modules = import.meta.glob<ExperimentModule>('/src/lib/experiments/*/index.ts', { import: 'default' });

export async function load({ params }) {
  const n = Number(params.n);
  const card = SHARED.cards.find((c) => c.n === n && String(n) === params.n);
  if (!card) error(404, SHARED.errors.noExperiment);
  const get = modules[`/src/lib/experiments/exp${n}/index.ts`];
  let mod: ExperimentModule | null = null;
  let failed = false;
  if (get) {
    try {
      mod = await get();
    } catch (e) {
      // offline before the first full visit: the page says so instead of staying blank
      console.error(e);
      failed = true;
    }
  }
  return { n, card, mod, failed };
}
