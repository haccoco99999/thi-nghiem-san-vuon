# FRAME.md: how an experiment plugs into the shared frame

Read this with docs/PROMPT.md (PART 1, your experiment's section of PART 2, CHECKS, PARALLEL WORK AND SPEED).
Experiment 1 (src/lib/experiments/exp1/) is the worked example: copy its patterns, not its content.

## 1. Files and who owns them

| Path | What | Owner |
| --- | --- | --- |
| src/lib/experiments/expN/ | the experiment: index.ts, lab.svelte.ts, scene.ts, models.ts, sounds.ts, icons.ts, texts.ts, Panel.svelte, Info.svelte, Overlay.svelte, Controls.svelte | the subagent of experiment N |
| tests/unit/expN-*.test.ts, tests/e2e/expN*.spec.ts, docs/parallel/expN.md | its tests and notes | the subagent of experiment N |
| src/lib/logic/expN.js (APPENDIX A), src/lib/content/expN.ts (APPENDIX B) | the logic and the texts: read them, never change them | orchestrator |
| src/lib/core, ui, world, models, kit, lowpoly.ts, routes, tests/e2e/*.ts helpers, configs, docs | the frame | orchestrator (a file may be lent to one subagent per batch: see the batch plan at the top of HANDOFF.md) |

Need a change in a frame file? Write it under "Requests for shared files" in your notes file and work around it in
your own folder meanwhile (wrap, copy, subclass). The orchestrator makes such changes between batches.

## 2. Plugging in

`src/routes/thi-nghiem/[n]/+page.ts` loads `src/lib/experiments/exp<n>/index.ts` by `import.meta.glob`: creating
that file plugs the experiment in (no registry to edit; the home card, the garden spot, the flag and the prerendered
page exist already). Without it the page shows only the garden spot.

```ts
// expN/index.ts
const mod: ExperimentModule = { create: () => new ExpNLab(), Panel, Info, Overlay, Controls };
export default mod;
```

ExperimentModule (src/lib/core/lab.svelte.ts):
- `create()`: a new lab (one per visit of the page).
- `Panel` ({lab}): the experiment's part of the side panel (topic buttons, controls, results, tabs). Upright phones
  show it in the bottom sheet (closed: the task line only; `lab.sheetOpen`).
- `Info?` ({lab, id}): the body of the information dialog; open it with `lab.dialog = { kind: 'info', id }`, title
  from `lab.infoTitle(id)`; the frame adds the ĐÓNG button.
- `Overlay?` ({lab, host, covers}): HTML tied to points of the 3D view (things in the scene that can be dragged, a
  round close-up window, labels). It is laid over the whole 3D view under the zone buttons. Its root: `position:
  absolute; inset: 0; pointer-events: none` (its buttons `pointer-events: auto`). Elements with `data-cover` are kept
  clear by the names of the zones. `covers()` returns what the frame lays over the 3D view (the bars, the tray, the
  panel, the caption, TẠM DỪNG, the picked card's note, the Controls, `data-cover` elements): keep labels clear of
  their `getBoundingClientRect()` instead of querying LabScreen's classes.
- `Controls?` ({lab}): buttons at the bottom of the free part of the 3D view, under the toasts ("VỀ BÀN QUAN SÁT",
  replay controls DỪNG / TIẾP TỤC / XEM LẠI). Use the `btn` classes of src/app.css.

## 3. The lab (expN/lab.svelte.ts extends Lab)

The logic state changes only in the experiment's handlers, at the moment the student acts. What follows is a list of
events on the experiment clock, and the 3D scene is a pure function of (logic state, events, time).

You implement:
- `stepNames` (md.steps), `steps` (StepState[] 'locked'|'open'|'active'|'done' from the logic), `tray`
  (TrayCard {id, label, icon, used}), `task` (the task sentence), `scene` (1-2 sentences describing the 3D view for
  screen readers; keep it true at every moment).
- `zonesFor(item)`: every place the item could physically go now (not only the right one: the light never gives the
  answer, and keyboard users can make the same wrong moves). Zone {id, name, short?, box, rank?, label?}; box is
  [[x0,y0,z0],[x1,y1,z1]] in the spot's own frame (the table top is at TABLE_Y = 0.8, its centre at x = z = 0, the
  table 2.6 x 1.5).
- `dropped(item, zone|null)`: call the logic's decide function FIRST (several apply functions change the state even
  for an invalid move: see lessons.md), then apply, then add events; return {ok, msg}. The frame plays 'wrong',
  shows msg (toast + announce + side panel) and announces "Đã đặt {0} vào {1}." when a correct drop has no message.
- `framing()`: the camera at the start (usually `spotFraming(n)`, the whole table).
- `build3D(ctx)`: build everything the experiment will ever show, hidden until needed, and return the group (placed
  at the spot: `SPOTS[n-1]` x/z/yaw). The stage compiles every material behind its loading card, so nothing appears
  with a stall later. Called again at every reset (the old group is freed).
- `update3D(t)`: set the picture for experiment time t from (logic state, events, t) only: no Math.random, Date,
  timers or state changes (use K.rng(seed) or fixed tables). Called many times per frame.
- `restart()`: a fresh logic state (initialState()) and your own fields.
- optional: `hotspots()` (things to click: {id, name, box, activate}; a transparent button lies over each, so Tab
  reaches them), `ambient(t)` (gentle never-ending motion: return true while it moves; off under reduced motion),
  `infoTitle(id)`, `extraState()` (your state for the leftover check), `moments()` (named experiment times for the
  tests), `help` (TEXT.expN.app.help or the default), `label(item)` (the name of an item that is not a tray card).

The frame gives you (see the file for the full list):
- `rev` ($state): bump through `changed()` after every logic change; getters read `void this.rev`.
- `event(type, data, {dur, delay, sound, cues, done})`: an animation on the clock; `done` runs in the main loop when
  it ends (a logic call, a message). `at(t, fn)`, `after(delay, fn)`: run fn at an experiment time.
  `this.tl.last(type, t)`, `this.tl.all(type)`, `progress(ev, t)` (0..1) read them back in update3D.
- `msg(key, vars)`: the text of a logic key (md.msg, then md.prompt, then app; `[số]` and `{0}` filled).
  `say(text)`: toast + screen reader + side panel. `toast(text)`, `showCaption(text, seconds)` (big moments:
  "MỘT KHOẢNG THỜI GIAN SAU...", the days).
- `play(name)`, `cue(at, {sfx, pan, gain, dur})`: sounds of `this.sfx` (override `sfx = { ...SFX, ...SOUNDS }`).
- `long` / `paused` / `togglePause()`: a long automatic sequence shows TẠM DỪNG / TIẾP TỤC over the 3D view.
- `dialog`, `sheetOpen`, `picked`, `dragging`, `hover`, `ready`, `host`.
- `reset()` (LÀM LẠI THÍ NGHIỆM: everything from initialState(), the 3D group built again), `snapshot()`.

Camera: `this.host?.go(framing, 'glide' | 'crane' | 'craneOut' | 'cut')`. Build framings with
`localShot(n, {target, dist, elev, side, fov})` and `localPoints(n, pts)` (src/lib/world/rig.ts): the shot is fitted
so the `area` points stay inside the free part of the screen (between the tray and the panel) at every screen shape.
Moves last MOVE.glide = 1.1 s; the slow tier and reduced motion fade instead.

## 4. The 3D scene (expN/scene.ts, expN/models.ts)

- Models: src/lib/models (`createModels(kits)` → {M (model kit: parts, materials, `M.label(...)` text sprites), common,
  plants, animals, cells}) holds Experiment 1's finished models and the storyboard's block-outs of the others.
  Import them read-only. To improve or change one, copy it into your own expN/models.ts and change the copy; never
  edit src/lib/models (other experiments run at the same time). Low-poly style: docs/reference/low-poly-style.js,
  src/lib/lowpoly.ts, the style card in docs/PROMPT.md.
- Scene1 in exp1/scene.ts shows the pattern: a class that builds the models in its constructor (hidden things
  included), and `show(t, tl)` that only sets positions, visibility, colours and morphs.
- Molecules, beads and flows are cheap instanced or merged meshes; keep draw calls low (CHECKS: frame-rate budgets).
- Exp3 draws the chicks' steps as foreground motion with moving contact shadows. Its `unshadowed` motion mode draws
  one fresh frame, reusing the garden's shadow maps; placing a cage, lamp or lid still updates those maps. The stage
  refines a still only after the chicks settle or the experiment is paused.
- Words in 3D: `M.label(num, word, {height, side, scale})` (a small paper flag, as on exp1's pots) and `M.card(word,
  {num, w, d})` (a paper card lying on the table); or HTML in your Overlay (labels that must stay readable at every
  size, such as "CHẤT CẶN BÃ"). Textures made at run time must be freed with the group (the leftover check counts them).

## 5. Tray, zones, hotspots, things in the scene to drag

- Tray card icons: a name from src/lib/ui/tray-icons.ts (pot, can, gravel, black, clear, paper), or your own SVG
  string (`'<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">…</svg>'`, kept in expN/icons.ts, flat
  shapes in the palette of the models, no emoji anywhere).
- A tray card is dragged (src/lib/core/drag.ts) or picked (click, tap, Enter, Space) and placed with the zone buttons;
  Escape lets it go. Both paths end in `lab.drop(item, zone)`.
- Things in the scene that the student drags (O₂ and CO₂ molecules): put a button over each in your Overlay, with
  `use:dragCard={{ lab, id, label, icon }}`, `data-pick={id}`, `aria-pressed={lab.picked === id}` and
  `onclick={() => pickItem(lab, id)}` (both from $lib/core/drag). Keep the button in the page while it is dragged
  (`lab.dragging === id`; fade it with a class, do not remove it, or the drag ends). Override `label(item)` so the
  announcements name it. After a placement the focus returns to the item's card or button, else to the first
  `[data-pick]`, else to the first tray card (`focusItem`).
- Placing an HTML element over a 3D point: `const v = host?.view()` gives {cam, THREE}; `boxOnScreen(v.THREE, v.cam,
  n, box)` (src/lib/world/pick.ts) gives the box's screen rectangle as fractions {u0, u1, v0, v1} of the stage element
  (`host.el`); `host.watch(fn)` calls fn after every frame the stage draws while something moves, and once more on the
  frame where the picture comes to rest (return value: stop watching). DropZones.svelte
  does exactly this (rectOf). Minimum target size 44 x 44 px.

## 6. Side panel, dialogs, texts

- Panel.svelte: exp1/Panel.svelte shows the patterns: a control that is not usable yet is `aria-disabled` with its
  reason (not `disabled`), focus moves to the results heading when results appear (only when `focusIsFree()` from
  src/lib/core/drag.ts says the focus is nowhere useful), hold-to-repeat buttons also step on a click (WCAG 2.5.2),
  tables have headers. A temperature dial is the shared `src/lib/ui/Thermostat.svelte` (props at its top; it plays
  'click' and 'wrong' and says why it is locked, so the lab's step function stays silent), as in exp1 and exp3.
- Focus never falls to the page: whenever a control that may have the focus goes away (a closed close-up, a finished
  replay, VỀ BÀN QUAN SÁT, a sheet that closes), move the focus on purpose and check it with `toBeFocused()`. The
  frame does this for its own TẠM DỪNG: when a long part ends with the focus on it, LabScreen puts the focus on the
  side panel's task line (`.panel .task`, tabindex -1, data-focus-rest), or on the sheet's handle on an upright phone
  with the sheet closed; `focusIsFree()` still counts the task line as free.
- Shared dialog: `import Dialog from '$lib/ui/Dialog.svelte'` (props open, title, onclose, returnTo; snippets
  children and actions; `data-initial` on the button that gets the focus) for your own confirmations (md.confirm).
- Texts: TEXT.expN (src/lib/content/expN.ts) and SHARED (src/lib/content/shared.ts), exactly as written. A text the
  specification does not give (a zone's name for keyboard users, a label): use existing words where possible; put a
  new one in expN/texts.ts and list it in your notes ("New Vietnamese texts"). No emoji in the interface (draw icons).
- Styles: the tokens of src/app.css (colours, --sp-*, --fs-*, --r-*, `.paper`, `.btn`, `.btn-primary`, `.heading`,
  `.visually-hidden`). Text contrast 4.5:1, controls 3:1, focus visible, text spacing (WCAG 1.4.12) must not cut text.

## 7. Sounds (expN/sounds.ts)

`export const SOUNDS = { name: (k, t, o) => {…} } satisfies Record<string, Sfx>`, built from the kit's tone/noise like
exp1/sounds.ts (`gainOf(o)`, `rand(key)` from $lib/core/sfx). Short, soft, never clipping: the test renders every
sound offline (`__labHooks.renderSounds()`: peak < 1, loudest 50 ms in the same range as the shared ones; see
tests/e2e/sound.spec.ts).

## 8. Tests

- Vitest: tests/unit/expN-*.test.ts (pure functions of your folder: zone lists, step mapping, outcome tables). Run
  `npx vitest run tests/unit/expN-`.
- Playwright: tests/e2e/expN.spec.ts (more files allowed: expN-*.spec.ts). Patterns in tests/e2e/exp1.spec.ts:
  `page.addInitScript(() => { (window as any).__testHooks = true; })`, `page.clock.install()`, open
  `/thi-nghiem/N?tier=phone` (always pin the tier), wait for `[data-stage-status]` = ready and the cards not
  aria-disabled; cards `[data-card=id]`, zones `[data-zone=id]`, hotspots `[data-hotspot=id]`, your buttons
  `[data-pick=id]`, toasts `.toast`, caption `.caption`. Move the virtual clock to named moments with
  `__labHooks.moments()` (runTo in exp1.spec.ts: steps of 200 ms at most). `still(page)` waits for a finished picture.
- Helpers: tests/e2e/axe.ts (`expectNoSeriousAxe`), layout.ts (`clipped`, `overlaps`, `outside`, `sideways`,
  `textSpacing`), touch.ts (`finger`, `centre`: real touch drags), leftover.ts (`countLive`, `count`, `brief`,
  `steady`, `still`: the leftover check; leftover.spec.ts shows the use).
- Sizes: 1280x720, 390x844 (upright phone: the controls are in the bottom sheet, open it with the button "Mở bảng thông
  tin"), 844x390. Screenshots to `test-results/expN/…png` and look at them.
- During a parallel batch, test against the orchestrator's dev server, two workers at most:
  `PW_BASE_URL=http://localhost:5173 npx playwright test tests/e2e/expN --workers=2`.
  (Without PW_BASE_URL Playwright builds and starts a preview: subagents must not do that.)
- svelte-check: `npx svelte-check --threshold error` and read only the errors in your own files.

## 9. Interface changes (newest first)

- During batch 2 (task 3.9): Experiment 1's temperature panel is the shared `src/lib/ui/Thermostat.svelte` (no change
  to its props); `Exp1Lab.changeTemperature` is silent and `Exp1Lab.temperatureLock` gives the dial its lock reason.

- Between batches 1 and 2: the Overlay gets `covers`; `focusIsFree()` in src/lib/core/drag.ts; the frame's TẠM DỪNG hands its focus to the task
  line (section 6); DropZones' hidden names let the pointer through; SidePanel's `.body` is positioned; `host.watch()`
  viewers also run on the frame where the picture comes to rest; src/lib/models has one file per subject (tomato.ts,
  sprouts.ts, garden.ts, butterfly.ts split from plants.ts, animals.ts and cells.ts); tests/e2e/shot.mjs takes
  SB_BASE and SB_OUT; the `host.watch()` viewers also run on the first frame of a rebuilt stage (after a resize),
  even when that frame only refines the picture; playwright.config.ts takes PW_WORKERS (fewer browsers at once on a
  shared machine, for example `PW_WORKERS=3 npm run verify`).

- Batch 1 (experiments 2, 3, 4): ExperimentModule.Overlay and .Controls; `pickItem`, `focusItem` in
  src/lib/core/drag.ts (things in the scene can be dragged and picked like tray cards); `trayIcon` takes an SVG string;
  tests/e2e/leftover.ts holds the leftover-count helpers; playwright.config.ts uses PW_BASE_URL when set.
