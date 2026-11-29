// Experiment 3's words for an outcome of the logic (pure: the panel, the scene's summary and the tests use them). Every
// sentence comes from TEXT.exp3 as written; these helpers only choose and join them.
import TEXT from '$lib/content/exp3';
import * as L from '$lib/logic/exp3.js';

const md = TEXT.md, app = TEXT.app;
export type Outcome = ReturnType<typeof L.evaluate>;
export type Factor = 'food' | 'water' | 'oxygen' | 'light';
export type Band = keyof typeof md.temp;
export const FACTORS: Factor[] = ['food', 'water', 'oxygen', 'light'];
export const isFactor = (c: string): c is Factor => (FACTORS as string[]).includes(c);

/** "a", "a và b", "a, b và c" */
export function joinNames(names: readonly string[]): string {
  if (names.length < 2) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')} ${app.and} ${names[names.length - 1]}`;
}

/** what cage 2 lacks, in words (a temperature out of its band is "nhiệt độ thích hợp"); '' when nothing */
export function missingNames(o: Pick<Outcome, 'causes'>): string {
  const names = o.causes.map((c: string) => app.factorNames[c as keyof typeof app.factorNames]).filter(Boolean);
  return joinNames([...new Set(names)]);
}

/** cage 2's result after seven days, in one line */
export function resultText(o: Pick<Outcome, 'level'>): string {
  switch (o.level) {
    case 'healthy': return md.compare.healthy;
    case 'dead': return md.temp.cold.result;
    case 'dying': return app.levelText.dying;
    case 'weak': return app.levelText.weak;
    default: return md.temp.cool.result;
  }
}

/** several causes together: what they do (combo.dead when the chick does not survive) */
export function comboText(o: Pick<Outcome, 'causes' | 'level'>): string | null {
  if (o.causes.length < 2) return null;
  if (o.level === 'dead') return md.combo.dead;
  return `${md.combo.lead} ${missingNames(o)}. ${md.combo.tail}`;
}

/** the temperature as shown: 37 °C and the band's range */
export const tempText = (o: Pick<Outcome, 'temperature' | 'band'>) => `${o.temperature}°C (${md.temp[o.band as Band].range})`;

/** a chick's weight in grams, as the texts write it ("65g") */
export const grams = (w: number) => `${Math.round(w)}g`;
/** cage 2's weight after seven days: "65g → 72g"; null when the chick did not survive */
export const weightText = (o: Pick<Outcome, 'weight'>) => (o.weight == null ? null : `${grams(L.START_WEIGHT)} → ${grams(o.weight)}`);

/** one line for the run's status and the scene's description: what cage 2 lacks */
export function missingLine(o: Pick<Outcome, 'causes'>) {
  const names = missingNames(o);
  return names ? `${app.missingLabel}: ${names}` : app.nothingMissing;
}
