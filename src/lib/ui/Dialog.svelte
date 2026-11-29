<!-- A modal dialog on the native <dialog>: the browser traps the focus and closes it with Escape; the focus goes back to
     where it was when it closes. The first focus goes to the element marked data-initial, else to the first button. -->
<script lang="ts">
  import { untrack, type Snippet } from 'svelte';

  let { open, title, onclose, returnTo, children, actions }: {
    open: boolean; title: string; onclose: () => void; children: Snippet; actions: Snippet;
    /** where the focus goes when it closes, if not back where it was (that place may be gone) */
    returnTo?: () => HTMLElement | null | undefined;
  } = $props();
  const id = `dlg-${Math.random().toString(36).slice(2, 8)}`;
  let dlg: HTMLDialogElement;
  /** where the focus was when it opened, and whether it is still to be given back */
  let back: HTMLElement | null = null, owed = false;

  $effect(() => {
    if (open && !dlg.open) {
      back = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      owed = true;
      dlg.showModal();
      (dlg.querySelector<HTMLElement>('[data-initial]') ?? dlg.querySelector<HTMLElement>('button'))?.focus();
    } else if (!open && dlg.open) {
      dlg.close();
      // now, not at the close event: that comes with the next frame, which a busy 3D page may draw long after the
      // student has gone on (it would take the focus back from where they are)
      untrack(giveBack);
    }
  });
  /** the focus goes back once, and only if nobody has put it anywhere since (it is still in the dialog, lost to the
   *  page, or where the browser itself put it back) */
  function giveBack() {
    if (!owed) return;
    owed = false;
    const to = returnTo?.() ?? back, now = document.activeElement;
    if (to?.isConnected && (!now || now === document.body || now === back || dlg.contains(now))) to.focus();
    back = null;
  }
  function closed() {
    if (dlg.open) return;                        // a late close event, when it has opened again since
    if (open) onclose();                         // closed by the browser (Escape): the state follows
    giveBack();
  }
</script>

<dialog bind:this={dlg} class="dialog paper" aria-labelledby={id} onclose={closed}>
  <h2 {id} class="heading title">{title}</h2>
  <div class="body">{@render children()}</div>
  <div class="actions">{@render actions()}</div>
</dialog>

<style>
  .dialog {
    width: min(34rem, calc(100vw - 2 * var(--sp-4))); max-height: calc(100dvh - 2 * var(--sp-4)); padding: var(--sp-5);
    overflow: auto; color: var(--ink);
  }
  .dialog::backdrop { background: rgb(34 48 60 / 0.45); }
  .title { font-size: var(--fs-3); margin-bottom: var(--sp-4); }
  .body { display: grid; gap: var(--sp-3); }
  .actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: var(--sp-3); margin-top: var(--sp-5); }
</style>
