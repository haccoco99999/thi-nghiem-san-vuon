import type { ExperimentModule } from '$lib/core/lab.svelte';
import { Exp8Lab } from './lab.svelte';
import Panel from './Panel.svelte';
import Info from './Info.svelte';
import Overlay from './Overlay.svelte';
import Controls from './Controls.svelte';

const mod: ExperimentModule = { create: () => new Exp8Lab(), Panel, Info, Overlay, Controls };
export default mod;
