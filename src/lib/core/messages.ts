// Message keys returned by the logic (msg, promptKey, promptKeys) -> Vietnamese text (PART 1, SHARED INTERFACE).
// Look-up order: TEXT.expN.md.msg, then md.prompt, then app. A null key shows nothing, and so does 'locked' in
// experiments 1 and 3. Experiment 6 returns 'right0'..'right3' for the texts in md.right.sample0..3.
// In a text, "[số]" becomes the pot number and "{0}" the name of a part.

export type MsgVars = { pot?: number | string; part?: string };

const str = (o: any, k: string): string | null => (o && typeof o[k] === 'string' ? o[k] : null);

export function lookupKey(n: number, text: any, key: string | null | undefined): string | null {
  if (key == null) return null;
  if ((n === 1 || n === 3) && key === 'locked') return null;
  let s = str(text.md.msg, key) ?? str(text.md.prompt, key) ?? str(text.app, key);
  if (s == null && n === 6) {
    const m = /^right(\d)$/.exec(key);
    if (m) s = str(text.md.right, 'sample' + m[1]);
  }
  return s;
}

export function fill(s: string, vars: MsgVars = {}): string {
  let out = s;
  if (vars.pot != null) out = out.split('[số]').join(String(vars.pot));
  if (vars.part != null) out = out.split('{0}').join(vars.part);
  return out;
}

/** The text for a key, with its placeholders filled; null when nothing should show. */
export function resolveMsg(n: number, text: any, key: string | null | undefined, vars?: MsgVars): string | null {
  const s = lookupKey(n, text, key);
  return s == null ? null : fill(s, vars);
}
