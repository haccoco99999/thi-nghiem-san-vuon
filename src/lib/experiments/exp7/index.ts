import type { ExperimentModule } from '$lib/core/lab.svelte';
import { Exp7Lab } from './lab.svelte';
import Panel from './Panel.svelte';
import Overlay from './Overlay.svelte';
import Controls from './Controls.svelte';

const mod: ExperimentModule = { create: () => new Exp7Lab(), Panel, Overlay, Controls };
export default mod;
