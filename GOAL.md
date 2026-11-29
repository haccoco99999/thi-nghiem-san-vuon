# GOAL.md: Phòng thí nghiệm sân vườn (Garden Lab)

Goal: 8 interactive 3D biology experiments (SvelteKit 2 + Svelte 5 + three.js 0.187, Low-Poly style, Vietnamese UI), fast, responsive, WCAG 2.1 AA. Full spec: docs/PROMPT.md.
Gate for every task: `npm run verify` (exit 0). Tick a task only when its check passes.

## Phase 1: skeleton and storyboard
- [x] 1.1 SvelteKit project, pinned deps, config. Check: `npm run check` 0 errors
- [x] 1.2 docs/PROMPT.md, GOAL.md, HANDOFF.md, lessons.md. Check: files exist
- [x] 1.3 Port APPENDIX A to src/lib/logic, APPENDIX B to src/lib/content, kits to src/lib/kit. Check: imports compile
- [x] 1.4 Vitest tests for logic modules (initial state, step states, message keys have texts, temperature table). Check: `npx vitest run`
- [x] 1.5 Deepen Vitest: rules of PART 2 per experiment (play-through of each logic to its end). Check: vitest
- [x] 1.6 src/lib/lowpoly.ts (palette, tone, jitter, facet, merge, unfold, faceted, scatter, triangulate, upward, surface, flag) ported from docs/reference/low-poly-style.js. Check: unit test builds geometry (tests/unit/lowpoly.test.ts, added in 1.9)
- [x] 1.7 Kit loader (THREE global, then stage.js and sound.js). Check (as run): the storyboard renders stages in Chromium through `tests/e2e/shot.mjs` (manual); the stage host and its automated Playwright test move to 2.3
- [x] 1.8 /storyboard page (dev only: served by a dev-server plugin in vite.config.ts since 1.9, absent from the build): panel 0, 3 block-out panels per experiment, 2 interface panels (laptop, phone), captions, lists below the grid. Run `npx vite dev --port 5199 --strictPort`, then `node tests/e2e/shot.mjs "samples=16"` (images in /tmp/sb; `sheet.mjs` makes JPEG contact sheets). Check: screenshots reviewed
- [x] 1.9 Phase 1 review by fresh-context reviewer; `npm run verify`

## Phase 2: shared frame, home page, Experiment 1
- [x] 2.1 Fonts (@fontsource), tokens, app shell, TopBar, fluid type. Check: svelte-check + axe on home
- [x] 2.2 Home page prerendered: title, 8 cards in 2 groups, poster placeholder. Check: Playwright no-JS text + axe + Lighthouse
- [x] 2.3 Garden world, lab table, lights, camera rig, stage host (quality tiers, software renderer detection), home live garden. Check: Playwright loads a stage in Chromium (tests/e2e/stage.spec.ts)
- [x] 2.4 Clock + event log, drag/drop (pointer) + pick-and-place keyboard path, DropZones, Tray, SidePanel/bottom sheet, ProgressSteps, Toasts, Dialog
- [x] 2.5 Sound wiring, settings in localStorage, reset with leftover count check (tests/e2e/sound.spec.ts, tests/e2e/leftover.spec.ts)
- [x] 2.6 PWA (@vite-pwa/sveltekit), manifest, update card, offline check (tests/e2e/offline.spec.ts)
- [x] 2.7 GitHub Pages workflow (.github/workflows/deploy.yml), base path, deep links
- [x] 2.8 Experiment 1 complete (mouse, touch, keyboard), HUONG-DAN.txt section, screenshots at 3 sizes
- [x] 2.9 Lighthouse + frame-rate numbers in HANDOFF.md; Phase 2 review

## Phase 3: experiments 2 to 8, in parallel batches (docs/PROMPT.md, PARALLEL WORK AND SPEED; docs/FRAME.md)
Each experiment: built by one subagent in its own folder (notes in docs/parallel/expN.md), its checks passed against
the batch's dev server (own Vitest; own Playwright spec to named moments on the virtual clock; screenshots at 1280x720,
390x844, 844x390 looked at; mouse, touch and keyboard-only playthroughs with wrong drops; 200% zoom; axe at the start
and at the results; reset twice leftover count; sounds do not clip; HUONG-DAN section in the notes), then reviewed by a
fresh review subagent and the findings fixed. After a batch the orchestrator merges the notes, makes the shared-file
requests, runs `npm run verify` (exit 0) and Lighthouse once per finished experiment, then commits and ticks.
- [x] 3.1 docs/FRAME.md (how an experiment plugs in, Exp 1 as the example); frame extension points for batch 1
  (Overlay and Controls slots, things in the scene that can be dragged, tray icons as SVG strings, leftover helpers in
  tests/e2e/leftover.ts); playwright.config.ts uses a running server when PW_BASE_URL is set. Check: `npm run verify`
- Batch 1: experiments 2, 3, 4
  - [x] 3.2a Experiment 2 built, its checks pass
  - [x] 3.2b Experiment 2 reviewed (fresh subagent), findings fixed
  - [x] 3.3a Experiment 3 built, its checks pass
  - [x] 3.3b Experiment 3 reviewed (fresh subagent), findings fixed
  - [x] 3.4a Experiment 4 built, its checks pass
  - [x] 3.4b Experiment 4 reviewed (fresh subagent), findings fixed
  - [x] 3.B1 Batch 1 merged (notes into HANDOFF.md, lessons.md, HUONG-DAN.txt; docs/parallel/exp2-4 deleted; shared-file
    requests done), Lighthouse mobile for experiments 2-4 in HANDOFF.md. Check: `npm run verify`
- Batch 2: experiments 5, 6, 7
  - [x] 3.5a Experiment 5 built, its checks pass
  - [x] 3.5b Experiment 5 reviewed (fresh subagent), findings fixed
  - [x] 3.6a Experiment 6 built, its checks pass
  - [x] 3.6b Experiment 6 reviewed (fresh subagent), findings fixed
  - [x] 3.7a Experiment 7 built, its checks pass
  - [x] 3.7b Experiment 7 reviewed (fresh subagent), findings fixed
  - [x] 3.B2 Batch 2 merged, Lighthouse mobile for experiments 5-7. Check: `npm run verify`
- Batch 3: experiment 8 and the leftovers of Experiment 1
  - [x] 3.8a Experiment 8 built, its checks pass
  - [x] 3.8b Experiment 8 reviewed (fresh subagent), findings fixed
  - [x] 3.9 Experiment 1 leftovers: exp1 on the shared Thermostat (src/lib/ui/Thermostat.svelte, made in batch 1),
    block-outs in src/lib/models that the experiments replaced removed or pointed at their final models (storyboard
    still builds), anything left open in HANDOFF.md for Experiment 1
  - [x] 3.B3 Batch 3 merged, Lighthouse mobile for experiment 8. Check: `npm run verify`

## Phase 4: final pass
- [x] 4.1 All CHECKS on all 8 experiments (axe, 200% zoom, offline, reset leftover count, sound clipping test)
- [x] 4.2 Lighthouse CI budgets as assertions in `npm run verify`
- [x] 4.3 DONE.md
