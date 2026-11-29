<!-- A part of the plant (md.parts): what it does, in a dialog that never changes the experiment. -->
<script lang="ts">
  import type { Exp2Lab } from './lab.svelte';

  let { lab, id }: { lab: Exp2Lab; id: string } = $props();
  const part = $derived(lab.text.md.parts[id as 'leaf' | 'stem' | 'soil']);
</script>

{#if part}<p>{part.text}</p>{/if}
