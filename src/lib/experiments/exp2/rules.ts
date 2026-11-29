// Experiment 2's pure rules around the logic (no 3D, no DOM; the unit tests check them): the molecules' ids, which
// zones each thing can go to, which texts the run-time keys of the logic lead to, the task sentence, how fresh the
// plant looks.
import TEXT from '$lib/content/exp2';
import * as L from '$lib/logic/exp2.js';

const md = TEXT.md, app = TEXT.app;
export type Gas = 'o2' | 'co2';
export type Where = 'env' | 'leaf';
export type Process = 'resp' | 'photo';
export type Sub = Process | 'water' | 'minerals';
export type Topic = 'air' | 'water';
export type Tool = 'pot' | 'water' | 'minerals' | 'magnifier' | 'box';
/** the logic's state (src/lib/logic/exp2.js, initialState), with the values its nulls stand for */
export type State = {
  placed: boolean; topic: Topic | null; process: Process | null; part: 'water' | 'minerals' | null;
  resp: { step: number; o2In: boolean; co2Out: boolean; done: boolean };
  photo: { step: number; co2In: boolean; o2Out: boolean; done: boolean };
  water: boolean; minerals: boolean; airDone: boolean; wmDone: boolean; finished: boolean; box: boolean;
};
export const initialState = () => L.initialState() as State;
export const TOOLS: Tool[] = ['pot', 'water', 'minerals', 'magnifier', 'box'];
export const SUBS: Record<Topic, Sub[]> = { air: ['resp', 'photo'], water: ['water', 'minerals'] };

/** a molecule of the close-up: 'o2-env', 'co2-leaf' … (its gas, and where it is now) */
export const gasId = (gas: Gas, at: Where) => `${gas}-${at}`;
export function parseGas(id: string): { gas: Gas; from: Where } | null {
  const m = /^(o2|co2)-(env|leaf)$/.exec(id);
  return m ? { gas: m[1] as Gas, from: m[2] as Where } : null;
}
/** the molecules the student can drag now: one of each gas in the air; during a process's second move also the two
 *  in the leaf (the gas that went in, and the one the leaf gives back) */
export function draggableGases(s: State): string[] {
  const out = [gasId('o2', 'env'), gasId('co2', 'env')];
  const p = s.process;
  if (p && s[p].step === 1) out.push(gasId('o2', 'leaf'), gasId('co2', 'leaf'));
  return out;
}

/** the zones a thing can be dropped on: molecules go into the leaf or out to the air around it; the pot goes on the
 *  table; the other tools go to the leaf, the stem or the soil (or anywhere else on the table, which is wrong) once
 *  the pot is there; the box goes over the whole plant */
export function zoneIds(item: string, placed: boolean): string[] {
  if (parseGas(item)) return ['leaf', 'env'];
  if (item === 'pot' || !placed) return ['table'];
  if (item === 'box') return ['plant', 'table'];
  return ['leaf', 'stem', 'soil', 'table'];
}

/** the md.right entry of a correct gas move: the process and in (the first move) or out (the second) */
export const rightKey = (p: Process, step: number) => `${p}${step === 0 ? 'In' : 'Out'}` as keyof typeof md.right;
/** the magnifier's text for a part */
export const magKey = (target: 'leaf' | 'stem' | 'soil') => `mag${target[0].toUpperCase()}${target.slice(1)}` as 'magLeaf' | 'magStem' | 'magSoil';
/** every key the logic builds at run time (promptKey, decideGas, decideTool): each one must lead to a text */
export const RUNTIME_KEYS = [
  ...L.PROCESSES.flatMap((p: string) => [`${p}Prompt1`, `${p}Prompt2`, `${p}WrongIn`, `${p}WrongOut`]),
  'chooseProcess', 'potOff', 'waterWhen', 'waterWrong', 'mineralsWhen', 'mineralsWrong', 'magOff', 'boxOff',
];

/** how many of the four parts are done (the plant's look: 0 pale and small … 4 fresh and full) */
export const doneCount = (s: State) => [s.resp.done, s.photo.done, s.water, s.minerals].filter(Boolean).length;

/** the sentence at the top of the side panel: what to do now */
export function taskText(s: State): string {
  if (!s.placed) return md.msg.potOff;
  if (s.finished) return md.finish.title;
  if (s.topic === 'air' && !s.airDone) {
    const k = L.promptKey(s) as keyof typeof md.prompt | null;
    return k ? md.prompt[k] : app.chooseProcess;
  }
  if (s.topic === 'water' && !s.wmDone) {
    if (s.part === 'water') return md.wm.waterPrompt;
    if (s.part === 'minerals') return md.wm.mineralsPrompt;
    if (s.water) return app.waterDoneNext;
    if (s.minerals) return app.mineralsDoneNext;
    return md.wm.intro;
  }
  if (s.airDone && !s.wmDone) return md.airDone.next;
  if (s.wmDone && !s.airDone) return app.nextAir;
  return md.placed;
}
/** the sentence beside the topic the panel points at next (after the other topic is done) */
export function nextText(s: State): string {
  const n = L.nextTopic(s);
  return n === 'water' ? md.airDone.next : n === 'air' ? app.nextAir : '';
}
