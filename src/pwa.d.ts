// The service worker registration module of @vite-pwa/sveltekit. Its own declaration lives in a transitive package
// (@unplugin-pwa/core/vanillajs), so the part used by src/lib/core/pwa.svelte.ts is declared here.
declare module 'virtual:pwa-register' {
  export interface RegisterSWOptions {
    /** register at once instead of waiting for the window's load event */
    immediate?: boolean;
    /** a newer version is installed and waits (prompt mode) */
    onNeedRefresh?: () => void;
    /** the first version is installed: the whole site is cached */
    onOfflineReady?: () => void;
    /** a newer version took this page; without this callback the page reloads by itself */
    onNeedReload?: () => void;
    onRegisteredSW?: (swScriptUrl: string, registration: ServiceWorkerRegistration | undefined) => void;
    onRegisterError?: (error: unknown) => void;
  }
  /** returns the function that lets the waiting version take over (its 'controlling' event then calls onNeedReload) */
  export function registerSW(options?: RegisterSWOptions): () => Promise<void>;
}
