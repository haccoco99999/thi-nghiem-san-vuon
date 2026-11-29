<script lang="ts">
  import { ICONS, type IconName } from './icons';
  let { name, size = '1.5rem' }: { name: IconName; size?: string } = $props();
</script>

<svg viewBox="0 0 24 24" width="24" height="24" style:width={size} style:height={size} fill="none" stroke="currentColor"
  stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">{@html ICONS[name]}</svg>
