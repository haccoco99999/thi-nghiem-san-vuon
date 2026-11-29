// The app-wide state shared by the shell (layout, top bar) and the experiment pages, as Svelte 5 runes.
import { loadSettings, saveSettings } from './settings';

class AppState {
  /** sound on or off (top bar button), kept in localStorage */
  sound = $state(true);
  /** text for the polite and the assertive live regions in the layout */
  polite = $state('');
  assertive = $state('');
  /** set by the PWA module (task 2.6): 'ready' after the first offline-ready event, 'update' when a new version waits */
  pwa = $state<'' | 'ready' | 'update'>('');
  private loaded = false;

  /** read the stored settings once, in the browser */
  init() {
    if (this.loaded) return;
    this.loaded = true;
    this.sound = loadSettings().sound;
  }

  setSound(on: boolean) {
    this.sound = on;
    saveSettings({ sound: on });
  }

  /** announce a message to screen readers; the same text twice in a row is announced again */
  announce(text: string, assertive = false) {
    const key = assertive ? 'assertive' : 'polite';
    this[key] = text && text === this[key] ? `${text}\u00a0` : text;
  }
}

export const app = new AppState();
