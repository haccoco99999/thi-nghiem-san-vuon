// Experiment 6: young plants from a seed, a root, a stem tuber and a leaf (PART 2, EXPERIMENT 6)
import type { ExperimentModule } from '$lib/core/lab.svelte';
import { Exp6Lab } from './lab.svelte';
import Panel from './Panel.svelte';
import Overlay from './Overlay.svelte';
import Controls from './Controls.svelte';

const mod: ExperimentModule = { create: () => new Exp6Lab(), Panel, Overlay, Controls };
export default mod;
