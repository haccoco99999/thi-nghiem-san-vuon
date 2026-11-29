<!-- The lab screen's top bar: home link, the experiment title, help and sound buttons (SHARED INTERFACE). -->
<script lang="ts">
  import { resolve } from '$app/paths';
  import { SHARED } from '$lib/content/shared';
  import { app } from '$lib/core/app.svelte';
  import IconButton from './IconButton.svelte';
  import Icon from './Icon.svelte';

  /** short: a shorter title shown where the whole one does not fit (the whole one stays for screen readers) */
  let { title, short, onhelp }: { title: string; short?: string; onhelp?: () => void } = $props();
  const T = SHARED.topBar;
</script>

<header class="topbar paper">
  <IconButton href={resolve("/")} label={T.home} tip="start"><Icon name="home" /></IconButton>
  {#if short}
    <h1 class="title"><span aria-hidden="true">{short}</span><span class="visually-hidden">{title}</span></h1>
  {:else}
    <h1 class="title">{title}</h1>
  {/if}
  <div class="actions">
    <IconButton label={T.help} onclick={() => onhelp?.()} tip="end"><Icon name="help" /></IconButton>
    <IconButton label={app.sound ? T.soundOff : T.soundOn} onclick={() => app.setSound(!app.sound)} tip="end">
      <Icon name={app.sound ? 'soundOn' : 'soundOff'} />
    </IconButton>
  </div>
</header>

<style>
  .topbar {
    display: flex; align-items: center; gap: var(--sp-3); padding: var(--sp-2) var(--sp-3);
    padding-top: calc(var(--sp-2) + var(--safe-t)); padding-left: calc(var(--sp-3) + var(--safe-l)); padding-right: calc(var(--sp-3) + var(--safe-r));
    border-radius: 0 0 var(--r-2) var(--r-2); border-top: 0;
  }
  .title { flex: 1 1 auto; min-width: 0; font-size: var(--fs-1); font-weight: 700; line-height: 1.25; }
  .actions { display: flex; gap: var(--sp-2); flex: none; }
</style>
