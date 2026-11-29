import type { ExperimentModule } from '$lib/core/lab.svelte';
import { Exp1Lab } from './lab.svelte';
import Panel from './Panel.svelte';
import Info from './Info.svelte';

const mod: ExperimentModule = { create: () => new Exp1Lab(), Panel, Info };
export default mod;
