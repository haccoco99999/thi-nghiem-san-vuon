// Settings kept in localStorage. Every read and write sits inside try/catch: private windows, blocked storage and a
// full quota must never stop the site.
export type Settings = { sound: boolean };
const KEY = 'phong-thi-nghiem-san-vuon:settings';
const DEFAULTS: Settings = { sound: true };

export function loadSettings(): Settings {
  try {
    const raw = globalThis.localStorage?.getItem(KEY);
    const v = raw ? JSON.parse(raw) : null;
    return { sound: typeof v?.sound === 'boolean' ? v.sound : DEFAULTS.sound };
  } catch {
    return { ...DEFAULTS };
  }
}

export function saveSettings(s: Settings) {
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify(s));
  } catch {
    /* storage unavailable: the setting still works for this visit */
  }
}
