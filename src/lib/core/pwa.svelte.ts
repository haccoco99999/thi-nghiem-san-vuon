// The service worker (task 2.6). It is registered once the page has loaded and the browser is idle, so it never slows
// the first paint. The first version takes the page at once and caches the whole site: from then on everything works
// offline. A newer version waits until the student presses CẬP NHẬT on the update card (src/lib/ui/PwaCard.svelte),
// so the page never reloads by itself in the middle of an experiment.
import { SHARED } from '$lib/content/shared';
import { app } from './app.svelte';

const HOUR = 3_600_000;

class Pwa {
  /** another tab let the newer version take over: this page still runs the old one, whose files left the cache, so
   *  its next navigation loads in full (the layout's beforeNavigate) */
  stale = false;
  /** screens that show the card themselves: the experiment screen puts it with its toasts, clear of the tools, and
   *  the layout's own card in the corner steps aside */
  hosted = $state(0);
  private started = false;
  private asked = false;
  private takeOver: (() => Promise<void>) | null = null;

  /** once, in the browser */
  start() {
    if (this.started || !('serviceWorker' in navigator)) return;
    this.started = true;
    const later = () => {
      if ('requestIdleCallback' in window) requestIdleCallback(() => void this.register(), { timeout: 4000 });
      else setTimeout(() => void this.register(), 500);
    };
    if (document.readyState === 'complete') later();
    else addEventListener('load', later, { once: true });
  }

  private async register() {
    // A new controller for a page that already had one is a newer version taking over: the page that asked for it
    // reloads, any other stays as it is until its next navigation. (The first version takes the page through
    // clientsClaim, which is not an update. workbox-window's own isUpdate flag cannot tell this apart in the tab
    // where the first version was installed, so the plugin's reload is switched off with an empty onNeedReload.)
    let controlled = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (this.asked) location.reload();
      else if (controlled) this.stale = true;
      controlled = true;
    });
    try {
      const { registerSW } = await import('virtual:pwa-register');
      this.takeOver = registerSW({
        immediate: true,
        onOfflineReady: () => this.show('ready', SHARED.pwa.offlineReady),
        onNeedRefresh: () => this.show('update', SHARED.pwa.update),
        onNeedReload: () => {},
        onRegisteredSW: (_url, registration) => {
          // a student may keep one page open for hours: look for a newer version now and then
          if (registration) setInterval(() => {
            if (document.visibilityState === 'visible' && navigator.onLine) registration.update().catch(() => {});
          }, HOUR);
        },
        onRegisterError: (e) => console.warn('[pwa]', e),
      });
    } catch (e) {
      console.warn('[pwa]', e);
    }
  }

  private show(kind: 'ready' | 'update', text: string) {
    app.pwa = kind;
    app.announce(text);
  }

  /** CẬP NHẬT: the waiting version takes over, then this page reloads once (controllerchange above) */
  async accept() {
    app.pwa = '';
    // another tab already took it
    if (this.stale) return location.reload();
    this.asked = true;
    await this.takeOver?.();
  }

  /** ĐỂ SAU or ĐÓNG: the newer version is used from the next visit */
  dismiss() {
    app.pwa = '';
  }

  /** a screen shows the card itself while it is mounted; returns the release */
  host() {
    this.hosted++;
    return () => void this.hosted--;
  }
}

export const pwa = new Pwa();
