# HANDOFF.md

## AFTER DONE: rounder, more realistic models (owner's request, session 9, 30 Nov; branch feat/realistic-models)
The lab models and the countryside are no longer flat-shaded cut paper: surfaces are shaded round and carry a fine grain.
- src/lib/lowpoly.ts: `smooth()` (facet()'s counterpart: mean normals per corner, edges sharper than `crease` kept,
  colour per corner), `lump()` (jitter()'s counterpart: broad soft swellings), `vnoise()`, and
  `faceted({ smooth: true, grain, rim })`: round shading plus `surfaceDetail()` in the shader (grain in colour,
  roughness and a slight bump, a soft rim light). `settings.grain` is false on a software renderer (stage-host.ts).
- src/lib/models/kit.ts: `part()` uses lump + smooth with colour that drifts softly; the primitives are finer
  (ball detail +1, cylinders x1.5, tubes 7 sides); every cached material is smooth; glass and ghost are no longer
  flat-shaded. `createModelKit(kits, { distant: true })` (the countryside) keeps the callers' counts and sizes, so the
  46 000-triangle budget and the props' reach hold.
- src/lib/world/countryside.ts: ground and water take mean normals and colours (`soften`), water roughness 0.16.
- The posters in static/poster were rendered again (`node tools/poster.mjs 48`).
- Check: `PW_WORKERS=3 npm run verify` exit 0: svelte-check 0/0, Vitest 272, build, 6 base-path tests, 100
  Playwright tests (46.9 min), Lighthouse budgets met. With the default worker count, exp2's two 1280x720 tests time
  out waiting for a still frame after the stem magnifier: HEAD before this change fails the same way on this machine.
- Not done: the look was checked by tests and for shader errors only; nobody has looked at the pictures yet. The
  table (lab-table.ts), exp1's and exp3's own geometry and the raw `faceted()` users in exp2-4 are still flat-shaded.

## AFTER DONE: the Vietnamese countryside (đồng quê) around the lab (owner's requests, session 8, 30 Nov)
The garden's backdrop (a round meadow with pines, round trees and rocks) is now a Vietnamese village and its rice
fields, in the reference's low-poly style, all built in code (no assets). Asked for in four steps: the countryside
(ruộng vườn, lúa chín), "use the skills, keep it fast", the dark earth round the land turned into a river, and the
houses of the three regions, the village's trees, a đình and a chùa between the second and third house.
- Files: src/lib/world/countryside-layout.ts says where everything stands (pure math, no three.js; tested in node by
  tests/unit/countryside.test.ts), src/lib/world/countryside.ts builds the meshes. garden.ts loads both inside
  build() (a dynamic import: the home page's first view imports garden.ts for SPOTS and the shots, and a static import
  took its JavaScript from 57.4 to 77.8 kB gzip, over the 60 kB budget; now 57.0 kB), runs the build steps
  (`createCountryside(kits, L).steps(...)`, a break after each) and draws the sky last (renderOrder 3).
- What is there: the lab's yard on raised village land (lotus pond and washing jetty, earth paths, vegetable beds); a
  river round the village's bank, with a causeway road over it, a landing and a boat (xuồng ba lá), water coconut
  (dừa nước) and two coconut palms leaning over it; on the plain ripe rice paddies with dikes, harvested plots with
  haystacks, a flooded plot with egrets, a buffalo in the river, a scarecrow, egrets flying. In the hamlet behind the
  lab, from west to east: the northern house (nhà ba gian hai chái: tiled four-slope roof, veranda posts, panel doors,
  brick yard, rain tank, hibiscus hedge), the central house (nhà rường: yin-yang tiles, upturned corners, stone
  plinth, screen wall, tea hedges), the village's đình (ironwood hall, huge mossy roof with đầu đao, two dragons
  facing the moon on the ridge, brick yard, a nghi môn gate of four pillars), the pagoda (ochre hall, red doors, round
  windows, a five-tier stupa, a tam quan gate with the bell storey, frangipani) and the southern house above the river
  (nhà lá on posts: water-coconut thatch, plank walls, a hammock on the veranda, a water jar). A banyan with the well
  where the lanes meet, a kapok in flower at the west end; the hedge round the hamlet is bamboo broken by the trees of
  each region (areca, banana and fruit trees, coconut in the south; never more than three bamboo in a row).
- The experiments are untouched: every table and flag stands at height 0 on flat ground, and nothing stands on a spot
  or a flag, in the view in front of a table or where its shadow would fall on it (RULES and blocked() in the layout).
  PROP_SIZE gives each kind's height and reach, and the unit test measures every prop's real geometry against it, and
  every building against its yard (the yard is flat and nothing else stands in it).
- Kept cheap to draw (see the header of countryside.ts): props merged per cluster (a ring and a sector, so a close shot
  culls most of them and a shadow map draws only the casters near it), one ground mesh, all the water in one mesh, two
  shared materials, only props cast shadows, no ground under the paddies, leaves made two-sided in the geometry, static
  matrices. The prototypes are built in slices of 12 ms with a break between (a house takes far longer than a bamboo).
- Measured on SwiftShader, old garden against new in the same page (960x540, median of 5-9 frames):
  - Triangles 44.4k (old 39.6k); shadow casters' triangles 27.7k (old 38.6k); a close shot of a table draws 19-37k
    triangles (old 38-39k) and its frame is as fast (220-250 ms against 223-284 ms).
  - The whole-garden (home) shot: about 300 ms against 170 ms. Why: the old garden was an island in the haze, 58% of
    the frame was sky (a cheap shader); the countryside reaches the horizon, 97% of the frame is lit ground, paddies
    and water. Tried and dropped: cutting the land beyond r 34 saves only 7%; the IBL specular lookup of the wide
    surfaces replaced by their diffuse IBL is invisible (0.3/255 on average) but saves only 2-6%. On a real GPU this
    is a few milliseconds; the live home garden runs only on a real GPU with 4 cores and 4 GB, and the quality only
    drops when moving frames stay under 20 fps (quality.ts Pace).
  - Build: 240-320 ms in about 12 slices; the longest task 51-61 ms (old 51-65 ms, one task). An experiment page
    (exp2, `?tier=phone`, 1280x720, the built site, nothing else running, medians of 3 interleaved runs): ready after
    4.2 s (HEAD 3.5 s), then its first still picture 7.35 s later (HEAD 7.36 s).
- Posters made again (`node tools/poster.mjs`, 48 samples): landscape 1920 AVIF 69.8 KB (was 49.1), 1280 41.5 (29.4),
  960 28.1 (20.0); portrait 1080 59.6 (54.1), 720 37.6 (34.0). More detail costs bytes; phones load the 720 one.
- Checks: `npm run check` 0 errors and 0 warnings; vitest 17 files, 270 tests. `npm run verify`: see below.
- garden.ts is shared with the work on its lights (garden-light.ts and the `fitShadows` option, another agent's,
  uncommitted): my part there is only the countryside's import and steps in build() and the sky's renderOrder.
- Verify and the lights work: `PW_WORKERS=4 npm run verify` on the working tree (countryside + the lights work)
  failed in exp2's waits for a still picture (exp2-look at 1280x720, after 35 tests passed; the 6-worker run before it
  also failed there and in exp4 at load 60). Measured as above on three builds: HEAD 7.36 s to the first still, HEAD
  + the countryside 7.35 s, the working tree 9.85 s (+34%): the time goes to the fitted shadows that `?tier=phone`
  turns on in a software renderer (stage-host.ts passes `fitShadows: q.tier !== 'slow'`, and its comment counts about
  60% per frame). So the countryside was verified on its own: a worktree of HEAD with only its files, the new
  posters and garden.ts's countryside lines: `PW_WORKERS=4 npm run verify` exit 0 (16:24-17:03, load 30-35):
  svelte-check 0 errors 0 warnings, vitest 267 (17 files; the working tree has 3 more, the lights work's), build,
  Playwright 6/6 under the base path and 100/100 (33.0 min), Lighthouse budgets met (home 100/100/100/100, LCP
  0.9 s, TBT 0-3 ms, CLS 0; experiment pages Performance 94-100; home first-view JavaScript 57.0 kB gzip). Log in
  logs/verify-countryside.log, reports in logs/lighthouse-countryside/.

## ALL TASKS DONE (session 7, 21:30): see DONE.md
- Every task in GOAL.md is ticked. `npm run verify` exit 0 at 6d78a7b, the last commit that changes code (the later
  ones change only GOAL.md, HANDOFF.md, lessons.md and DONE.md, which no check reads); numbers under "Phase 4, final
  pass" below, its log in logs/verify-final.log and its Lighthouse reports in logs/lighthouse-final/.
- DONE.md (task 4.3, in Vietnamese): the summary, the final numbers, what could not be checked, how to run and deploy
  the site, and what to look at first in "FOR THE OWNER TO REVIEW".
- Nothing left running: the verify worktree /tmp/exp-wt is removed (`git worktree add --detach /tmp/exp-wt HEAD`
  makes it again), no dev or preview server, no subagent. The owner's changes to .gitignore and run-agent.sh are left
  uncommitted, as found.

## BATCH 3 RESUME PLAN (session 7, 16:45): finish Experiment 8's review, task 3.9, then the merge 3.B3 and Phase 4
Session 6 was cut at 15:21 by a machine (WSL) restart while exp8's reviewer was fixing its findings (uncommitted in
the working tree: findings 1-4, 7, 8 done, finding 6 half done). At 16:25 I found a second orchestrator (copilot PID
2012 under `timeout` 2011, parent /init: left over from a stopped run-agent.sh, same task, writing into the same log)
and stopped it (kill 2011): two orchestrators on one folder overwrite each other's work.
- Dev server: `npx vite dev --port 5173 --strictPort` with NO_HMR=1 (log logs/dev-5173.log), all routes warmed.
- Job exp8-finish (fresh subagent, boxed 2 h): finish finding 6 (the sperm swim: bounded under 5 s, none with reduced
  motion), run the whole exp8 spec, look at the shots, write "Fixes after review". Owns src/lib/experiments/exp8/,
  tests/unit/exp8-*, tests/e2e/exp8*, docs/parallel/exp8.md, src/lib/models/cells.ts, logs/exp8-*, test-results/exp8-*.
  The loan of src/lib/models/animals.ts has ENDED (mine now, for 3.9). Finding 5 stays as built (for the owner).
- Job exp5-blocked (fresh subagent reading only the BLOCKED note and the code, boxed 90 min; Phase 4 work started now
  because it touches only exp5's files): the camera close to each clicked part (spec step 4). Owns
  src/lib/experiments/exp5/, tests/e2e/exp5*, tests/unit/exp5-*, docs/parallel/exp5.md, logs/exp5-*,
  test-results/exp5-*. If it fails again it puts the builder's files back.
- Me: task 3.9 (the last block-outs in animals.ts), the offline test of every experiment (tests/e2e/offline.spec.ts),
  the worktree /tmp/exp-wt for `npm run verify` (it was lost with /tmp at the restart), then 3.8a/3.8b commits, 3.B3.
- 17:02: task 3.9 done. src/lib/models/animals.ts keeps only the pig (the chick, the rat, the droppings and the puddle
  were block-outs that experiments 3 and 4 replaced with their own final models, which the storyboard already uses).
  The other two parts were done in session 6: Experiment 1 on the shared Thermostat (7235d95, which also plays exp1's
  temperature sounds: the item "exp1's sounds through Thermostat" left open above is done) and the storyboard on the
  final models of experiments 3 and 4 (720cf7f). Check: svelte-check 0/0, Vitest 259/259, the storyboard renders all
  25 stills with no page error (shot.mjs samples=1 against the dev server; looked at the contact sheet).
- 17:15: for 4.1, tests/e2e/offline.spec.ts now opens every experiment offline (its h1, its tray, its stage ready, no
  chunk error, no failed request); before, only Experiment 1. Check: offline.spec.ts 3/3 on a build in /tmp/exp-wt
  (recreated: `git worktree add --detach /tmp/exp-wt HEAD`, node_modules hard-linked with `cp -al`).
- 18:25: Experiment 5's BLOCKED item is done (4131b86, for 4.1): in the cut view the camera glides close to each part
  clicked, framing a box that holds the part's dot, the end of its line and the next dot (the whole ovary for BẦU
  NHỤY and NOÃN), fitted into the free part of the stage the overlay measures (covers, the 0.75rem gaps and the
  toasts' band left out). It glides again when that room changes (the sheet, the screen turned). Zoom against the
  whole flower: 1.35-2.04x at 1280x720, 1.28-2.71x at 390x844, 1.05-1.58x at 844x390. Check: Vitest exp5 15/15,
  svelte-check 0/0, exp5.spec.ts 6/6 against the dev server (7.2 min, run by me after the subagent; its new
  `closeUp()` check runs after every part in the mouse, finger and keyboard plays).
- 18:50: tasks 3.8a and 3.8b done. The builder's Experiment 8 (379df1e) stopped at 7 of its 8 browser tests; the
  fresh reviewer's 8 findings (approved at 14:15: 1-4 and 6-8 fixed, 5 kept as built) were finished by a fresh
  subagent (64ab4a1): labels kept inside the overlay on both axes and moved to the nearest free place, hidden when
  there is none (the 200 % zoom test passes, and the mouse play's newborn magnifier drop that broke the builder's
  try); on a short or an upright screen the views of the time-bar phases take in room below, so the embryo, the
  fetus and the growing pig stand above the bar (checked by the object's projected point against .controls); the
  focus goes to ▶ TIẾP TỤC after the keyboard drops; tips hidden where their tags show; the sperm swim 4.5 s after
  they come and after each click (none with reduced motion); the scene's description per stage; phases 3 and 4 say
  their task. Check: Vitest exp8 17/17, svelte-check 0/0, exp8.spec.ts 8/8 against the dev server (4.6 min, run by
  me after the subagent); its 50 shots looked at as contact sheets (1280x720, 390x844, 844x390).
- 19:35: task 3.B3 done (3b2f82d merges batch 3's notes): `npm run verify` exit 0 at 3b2f82d, numbers under "Batch 3
  ... merged" below. Dev server stopped. Next: 4.1 (one gap found: exp5's results were not checked at 200 % zoom),
  then 4.3 DONE.md.
- 21:20: task 4.1 done: exp5's results at 200 % zoom (ddffc51); the first final verify then failed one flaky offline
  test (the PWA card measured while it slid in), fixed in 6d78a7b; `npm run verify` exit 0 at 6d78a7b. Details under
  "Phase 4, final pass" below. Next: 4.3 DONE.md.

## BATCH 3 PLAN (session 6, 08:35): Experiment 8 with the batch-2 reviews (docs/PROMPT.md PARALLEL WORK AND SPEED)
Started while batch 2 is still open (time matters: Experiment 8 is the longest job left). Builders exp5 and exp7
ended at 08:25 (committed a8681e7 and a73e8a4, tasks 3.5a and 3.7a); exp6's builder still runs (boxed to 09:25).
- Dev server: the same (PID 350909, HMR off). Placeholder src/lib/experiments/exp8/index.ts (`export default null`)
  made and the route touched, so the glob lists it; the builder replaces its content.
- Job exp8 (Experiment 8, the pig; docs/PROMPT.md lines 388-409; brief from tpl-builder2.md, boxed to 4 hours): owns
  src/lib/experiments/exp8/, tests/unit/exp8-*, tests/e2e/exp8*, docs/parallel/exp8.md, logs/exp8-*,
  test-results/exp8-*. MODEL LOAN: src/lib/models/cells.ts, and in src/lib/models/animals.ts only the function pig
  and functions added after it (chick, rat, droppings, puddle belong to the finished experiments 3 and 4).
- Reviews of batch 2, one fresh subagent each, as slots free (at most 3 subagents): exp5 now (owns exp5's paths and
  tomato.ts for its fixes), exp7 when exp6's builder ends, exp6 after that. Same check as the builders.
- Mine meanwhile, on files no subagent owns: task 4.2 (lighthouserc.json, tools/lighthouse.mjs, tools/verify.mjs),
  the rest of task 3.9 after exp8 (the block-outs), the batch-2 shared-file requests at the merge 3.B2.
- 08:50: exp6's builder ended (committed bc1484c, task 3.6a; no shared-file request); the exp7 review started in its
  slot. Running: exp8 builder, exp5 reviewer, exp7 reviewer. `npm run verify` with the new Lighthouse step runs in
  the worktree at d81133c meanwhile.
- 09:05: task 4.2 done. `npm run verify` (with its new last step, Lighthouse CI) exit 0 in the worktree at d81133c:
  svelte-check, Vitest 224, build, base-path 6, browser suite 83 passed (18.3 min, experiments 1-7), then Lighthouse
  mobile (11 runs, 2.5 min): home 100/100/100/100 three times (LCP 0.9 s, TBT 15-47 ms, CLS 0), its first-view
  JavaScript 17 files, 57.3 kB gzip (budget 60 kB, three.js not counted); /thi-nghiem/1-8 Performance 88-96 and
  100/100/100 for the rest, LCP 2.9-3.2 s (the no-3D card, a warning only; see FOR THE OWNER TO REVIEW).
- 09:40: the reviews' findings approved, all of them (exp5: 3 MUST, 8 SHOULD; exp7: 3 MUST, 4 SHOULD), each
  reviewer fixing them (boxed to 11:15). Task 3.9's first part committed (720cf7f: the replaced block-outs in
  scenes.ts and common.ts removed; the storyboard panels of experiments 3-4 render as before); animals.ts's chick,
  rat, droppings and puddle wait for Experiment 8 (its builder has a loan on that file).
- 10:15: found while checking the titles for the merge: the top bar of experiments 2-8 showed md.title without the
  content's app.titlePrefix ("THÍ NGHIỆM N: "). The fix (LabScreen, home.spec) and an offline check of every
  experiment (offline.spec) wait for the merges: the offline loop needs Experiment 8, so it lands with 3.B3.
- 11:25: task 3.7b done: the exp7 reviewer fixed its 7 findings (the focus when the lab puts the magnifier away by
  itself; "Cất kính lúp: {chip}" as the button's name; the fertilization card's and the cut's tags framed per screen
  shape, checked against the top bar, tray, panel and controls; the ruler follows the moults; the leftover test's
  mating really starts; three more wrong moves tested). Check: Vitest exp7 14/14, svelte-check 0/0, exp7.spec.ts
  8/8 against the dev server (6.6 min, run by me after the reviewer). The exp6 review started in its slot.
- 12:30: task 3.5b done: the exp5 reviewer fixed 10 of its 11 findings (roots in a cut pot, red and green fruits;
  flowerOff reachable; the shake and the falling pollen; blinking stops after 4; the scene's description per stage;
  stale shots fixed in the test with `drawnAt`; the focus checked at each hand-off; shots at 844x390; the plate's
  tags under the sheet; the seed) and, as a follow-up, the THỜI GIAN card, which covered the plant and the plate at
  844x390 (one row on a short screen). Item 4 (the camera close to each part) BLOCKED after 3 tries: the builder's
  choice stays, for the owner (FOR THE OWNER TO REVIEW). [Done later, in session 7 at 18:25 (4131b86).] Check: Vitest exp5 13/13, svelte-check 0/0, exp5.spec.ts
  6/6 against the dev server (3.3 min, run by me). Experiment 8's builder ended with 7 of its 8 browser tests
  passing; it is fixing the last one (200 % zoom at the fetus's labels) before the commit of 3.8a.
- 13:55: task 3.6b done: the exp6 reviewer fixed its 10 findings (at NGÀY 14 the focus goes to the first class card
  from a picked magnifier or pot, a place or the close-up's button; "Cất kính phóng đại: {chip}" as that button's
  name; the chip clear of the frame's buttons and the time card; the close-up closes at NGÀY 14; the scene's
  description per stage; the sentences made shown once; the places' names start with their number; the end flags
  decorative and bigger; `tabTo` throws on <body> and `keyPlace` checks the focus; a unit test's title). Check:
  Vitest exp6 18/18, svelte-check 0/0, exp6.spec.ts 8/8 against the dev server (3.2 min, run by me). Experiment 8's
  builder stopped at 7 of 8: its fix for the 200 % zoom made the mouse play's magnifier drop miss, so it reverted it.
  A fresh reviewer started at 13:10 with that failure as its finding 1. Next: the merge 3.B2.
- 14:15: the exp8 reviewer's 8 findings approved (3 MUST, 5 SHOULD), boxed to 15:45. Its finding 1 is the failing
  200 % zoom test. Finding 5 (▶ TIẾP TỤC and ▶ THEO DÕI HỢP TỬ PHÁT TRIỂN under the 3D view, where the spec puts
  them in the side panel) is kept as built: FRAME.md puts such buttons in Controls, and on an upright phone the
  closed sheet would hide them (for the owner). The merge 3.B2 is committed; `npm run verify` runs at it.
- 14:25: Experiment 8 committed as its builder left it (feat(exp8), its snapshot of 13:08: Vitest 14/14,
  svelte-check 0/0, exp8.spec.ts 7 of 8; the 200 % zoom test fails at the fetus's labels). Task 3.8a stays open
  until the reviewer's fixes make the spec pass; 3.8a and 3.8b are then ticked together.
- 14:45: task 3.B2 done: `npm run verify` exit 0 at the merge commit 003ba7a (92 browser tests at the first try,
  then Lighthouse: home 100 on all four, /thi-nghiem/5-7 Performance 90-95 and 100 for the rest; details in the
  batch-2 section below).
- Check per job: as batch 2. Then the merges 3.B2 (experiments 5-7) and 3.B3 (Experiment 8 and 3.9), each with
  `npm run verify` in the worktree and Lighthouse for its experiments.

## BATCH 2 PLAN (session 6): experiments 5, 6 and 7 in parallel (docs/PROMPT.md PARALLEL WORK AND SPEED)
Starts after the model split (commit ad7b3ed: plants.ts, animals.ts and cells.ts were split into
tomato.ts, sprouts.ts, garden.ts and butterfly.ts; the 12 storyboard panels of experiments 5-8 render pixel-identical).
Interface: docs/FRAME.md (with the batch-1 shared fixes of 742f3c7).
- Dev server for the batch: the batch-1 server keeps running (PID 350909, `NO_HMR=1 npx vite dev --port 5173
  --strictPort`, started 01:33, log logs/dev-5173.log); stop it at the end of the batch. With HMR off the server does
  not see NEW files behind the route's import.meta.glob: placeholders src/lib/experiments/exp5|6|7/index.ts
  (`export default null`, the page says "not ready") were made first and src/routes/thi-nghiem/[n]/+page.ts touched,
  so the glob lists them; the builders replace the placeholders' content.
- Started at 05:00, before the merge 3.B1 (time matters): only the exp2 review of batch 1 was still running, and
  nothing of the merge touches the builders' files. The merge's `npm run verify` and Lighthouse run in a separate git
  worktree (/tmp/exp-wt, node_modules hard-linked with `cp -al`, its own .svelte-kit and build) at the merge commit,
  so the builders' files in progress cannot change them. Order: exp7 and exp5 first (the longest), exp6 when the exp2
  review ends (at most 3 subagents).
- Job exp5 (Experiment 5, the tomato flower; docs/PROMPT.md lines 323-343): owns src/lib/experiments/exp5/,
  tests/unit/exp5-*, tests/e2e/exp5*, docs/parallel/exp5.md, logs/exp5-*, test-results/exp5-*. MODEL LOAN (this batch
  only): src/lib/models/tomato.ts (the flower, the pollen and its tube, the fruit, the plant, the fruit cut in half).
- Job exp6 (Experiment 6, the four pots; lines 344-363): owns the same paths for exp6. MODEL LOAN:
  src/lib/models/sprouts.ts (bean seed, sweet potato root, potato tuber, kalanchoe leaf and their later stages).
- Job exp7 (Experiment 7, the butterfly; lines 364-387): owns the same paths for exp7. MODEL LOAN:
  src/lib/models/butterfly.ts and src/lib/models/garden.ts.
- Read-only for all three: src/lib/content (texts: new ones go in expN/texts.ts and the notes), the other model files,
  src/lib/ui, src/lib/core, src/lib/world, docs, other experiments' files and tests. Shared-file needs go under
  "Requests for shared files" in the notes; the orchestrator applies them between batches (or at once when small and
  owned by nobody).
- Dependencies: none between the three jobs; all depend on the split and on the frame as of 83473eb.
- Check per job: own Vitest; own Playwright spec at 1280x720, 390x844 and 844x390 (mouse, touch, keyboard with focus
  checks after every closing or vanishing control, wrong drops, 200% zoom, text spacing, axe at start and end, three
  resets with the leftover count including late shader compiles, sounds); svelte-check clean in own files.
- Then: a fresh reviewer per experiment (findings, the orchestrator approves, the reviewer fixes them), then the merge
  3.B2: shared-file requests, notes merged into HANDOFF.md, lessons.md and HUONG-DAN.txt, docs/parallel deleted, dev
  server stopped, `npm run verify` exit 0, Lighthouse mobile for /thi-nghiem/5, 6 and 7, commit, tick 3.5-3.7, 3.B2.
- Session 6 at 05:50: running since 05:00: exp7 and exp5 builders, and the exp6 builder since 05:25 (when the exp2
  review ended). exp2's review fixes are committed (4de8e47, task 3.2b; Vitest 13; exp2 and lab specs 17 passed
  against the dev server; svelte-check 0/0), with one frame fix found by that review (378cf52: after a resize
  rebuilds the stage, the `watch()` viewers run on its first frame; this was both of exp2's open findings, f11 and
  f12). Next: the merge 3.B1 in the worktree while the builders work.
- Session 6 at 07:55: the merge 3.B1 is done (below); the three builders still run (exp5 and exp7 since 05:00, exp6
  since 05:25, each boxed to 4 hours). Started meanwhile, on files no builder owns: task 3.9's move of Experiment 1
  onto the shared Thermostat.

## Phase 4, final pass: every CHECK on all 8 experiments, task 4.1 (session 7)
- Evidence: `npm run verify` exit 0 at 6d78a7b (log logs/verify-final.log), run in the git worktree /tmp/exp-wt with
  nothing else running (PW_WORKERS=4, 20:45-21:19, load average 24-37 while the browsers ran): svelte-check 0 errors
  0 warnings, Vitest 261 passed (16 files), build, 6 base-path tests (37.9 s), 100 Playwright tests (27.3 min), all
  at the first try. Lighthouse 13.6 (mobile preset, benchmarkIndex 3724-3832), budgets met: home `/` 100 / 100 /
  100 / 100 three times (FCP and LCP 0.9 s, TBT 0 ms, CLS 0), its first-view JavaScript without three.js 57.4 kB
  gzip (17 files; budget 60 kB); the experiment pages, Performance (Accessibility, Best Practices and SEO 100 on
  each): 1: 95, 2: 94, 3: 100, 4: 94, 5: 94, 6: 95, 7: 94, 8: 94 (FCP 1.1 s; LCP 3.0-3.1 s, on 3 1.1 s; TBT
  39-52 ms; CLS at most 0.002); LCP warnings on 1, 2 and 4-8 only, as at 3.B3. Every check below runs in it, on all
  8 experiments; before that, the same at the batch 3 merge 3b2f82d (numbers in the next section).
- One flaky test found and fixed on the way (6d78a7b): the first final verify, at ddffc51 (19:58-20:29), failed 1 of
  100 browser tests: offline.spec's "card shows with the toasts, clear of the tools and the task" saw the PWA card
  over the tray strip at 360x740. It measured the card once, as soon as it was visible; the card slides in from 16 px
  lower (Svelte's fly) and rests 12 px above the strip, so in its first frames (on a loaded machine they last
  longer) it is over it. Recorded frame by frame from its insertion: bottom 454.3 then 451.0 against the strip's top
  450.3, then clear, at rest 438.3. The test now waits until the card's animations are over before it measures
  (5 of 5 runs passed; with the entry slowed 20x the old way reports the overlap, the new one waits and passes). The
  other layout checks (layout.ts `overlaps()`, which also measures the toasts and the card) already run inside
  `expect.poll`, so they measure again until things rest; no app change.
- Gap found and closed (ddffc51): Experiment 5's results were the only ones not checked at 200 % zoom (its zoom test
  stops with a card picked). Its keyboard play now ends at 640x360 (one column) and at 320x640 (the bottom sheet
  opened), then the same with wider text spacing, and runs axe again; its shots k07/k08 looked at. Nothing else
  had to change.
- Where each CHECK runs (tests/e2e unless said otherwise):
  - Vitest (the logic and play-throughs, each experiment's ids, zones, texts and views, the camera framing, the
    clock, picking and the quality tiers) and svelte-check with warnings as errors: the first two steps of verify.
  - axe-core, no serious or critical issue: the home page (a11y.spec), and each experiment at its start and at its
    results (exp1-8.spec, in the mouse play; most specs run it again in the touch, keyboard or zoom play).
  - 200 % zoom (640x360: a 1280x720 screen at 200 %) and 320 px wide: one scrolling column, nothing wider than the
    screen, sticking out, cut off or covered, at the start, with a card picked and at the results (each spec's
    "200 % zoom" test; exp2's results in its text spacing test; exp5's in its keyboard play). Text spacing (WCAG
    1.4.12: lines 1.5, paragraphs 2 em, letters 0.12 em, words 0.16 em) on all 8, at 5 sizes.
  - Played three ways with wrong drops, on all 8: the mouse at 1280x720, touch at 390x844 (phone upright, the panel
    in the bottom sheet), the keyboard only at 844x390 (phone sideways), with screenshots at the three sizes (looked
    at as contact sheets of every experiment's results at each size).
  - Offline (offline.spec, extended in 2eb2826): open the site once, go offline, reload, then open each of the 8
    experiments (its own chunk, its title, its tray, its stage ready; no chunk error).
  - Reset against a fresh start, counting what a page holds (tests/e2e/leftover.ts: 3D objects, GPU geometries,
    textures and programs, timers, animation frames, listeners, page nodes, WebGL contexts, sounds, the lab's
    state): exp1 in leftover.spec (two resets; leaving gives everything back), exp2 and exp3 two resets, exp4-8 three.
  - Sound: each experiment's catalog rendered with SOUND.renderOffline: every peak under 1.0, none silent, the bed
    below the effects (exp1 in sound.spec, exp2-8 in their own specs); one AudioContext per visit (sound.spec).
  - Deep link, reload and the base path: tests/deploy/preview.spec.ts on the GitHub Pages build served by vite
    preview under /phong-thi-nghiem-san-vuon.
  - Lighthouse mobile on the home page and on each experiment page: the budgets of lighthouserc.json.
- Not checked: GitHub Pages itself (no remote, nothing pushed; the base-path preview stands in); a real GPU in
  Lighthouse (its headless Chromium has no WebGL, so the experiment pages show their no-3D card there; the browser
  tests draw on SwiftShader); real phones, tablets and other browsers (Chromium only, with emulated sizes and touch);
  a real screen reader (axe and the accessible names the tests use stand in); listening (the sound check measures
  levels; nobody has listened).

## Batch 3 (Experiment 8 and Experiment 1's leftovers): merged, task 3.B3 (session 7, 19:00)
- Experiment 8 built by a subagent (session 6, 08:35-13:06; 379df1e, 7 of its 8 browser tests), reviewed by a fresh
  subagent (8 findings: 3 MUST, 5 SHOULD; 1-4 and 6-8 approved, 5 kept as built), whose fixes a machine restart cut;
  a fresh finisher completed them (session 7; 64ab4a1). Experiment 5's item left BLOCKED at 3.B2 (the camera close
  to each part) was done by a fresh subagent in the same slot (4131b86). Task 3.9 (1f89dff, with 7235d95 and 720cf7f
  from session 6). Their notes (docs/parallel/exp5.md, exp8.md) are merged into HUONG-DAN.txt (section 8, and the
  close-up in section 5), lessons.md and "FOR THE OWNER TO REVIEW" below, and deleted.
- Shared files: no request granted at this merge (toasts, the Controls as occluders, DropZones' next focus: listed
  for the owner below, as at 3.B2). tests/e2e/offline.spec.ts now opens every experiment offline (2eb2826).
- Check: `npm run verify` exit 0 at the merge commit 3b2f82d, run in the git worktree /tmp/exp-wt with nothing else
  running (PW_WORKERS=4, 18:56-19:30, load average 25-35 while the browsers ran): svelte-check 0 errors 0 warnings,
  Vitest 261 passed (16 files), build, 6 base-path tests (38 s), 100 Playwright tests (27.4 min), all at the first
  try (log logs/verify-b3.log).
- Lighthouse 13.6 (mobile preset, vite preview of the build, headless Chromium with SwiftShader; benchmarkIndex
  1564-3826), at 19:28-19:30: budgets met.
  - home `/`: 100 / 100 / 100 / 100 three times (FCP 0.9 s, LCP 0.9 s, TBT 0 ms, CLS 0); its first-view JavaScript
    without three.js 57.4 kB gzip (17 files; budget 60 kB).
  - `/thi-nghiem/8`: 94 / 100 / 100 / 100 (FCP 1.1 s, LCP 3.1 s, TBT 44 ms, CLS 0.014).
  - `/thi-nghiem/1` to `/7` in the same run, Performance (Accessibility, Best Practices and SEO are 100 on every page
    of the run): 1: 95 (LCP 3.0 s, TBT 43 ms); 2: 94 (LCP 3.1 s, TBT 43 ms); 3: 100 (LCP 1.1 s, TBT 54 ms); 4: 94
    (LCP 3.1 s, TBT 37 ms); 5: 94 (LCP 3.1 s, TBT 38 ms); 6: 95 (LCP 3.0 s, TBT 49 ms); 7: 94 (LCP 3.1 s, TBT
    42 ms); FCP 1.1 s and CLS at most 0.002 on each.
  - The LCP element of the experiment pages is again the "no 3D" card's paragraph (no WebGL in Lighthouse's
    Chromium), except on experiment 3, whose task text is larger and painted at the first paint (LCP = FCP). LCP
    and CLS are warnings only on the experiment pages (lighthouserc.json): the run warns about LCP on 1, 2 and 4-8.

## Batch 2 (experiments 5, 6 and 7): merged, task 3.B2 (session 6, 14:15)
- Built in parallel by three subagents (session 6, 05:00-09:25), each then reviewed by a fresh subagent that fixed
  the findings I approved: exp5 a8681e7 + 57b1432 (3 MUST, 8 SHOULD: 10 fixed, 1 BLOCKED, and a follow-up on its
  time card), exp6 bc1484c + 52ea3bf (5 MUST, 5 SHOULD), exp7 a73e8a4 + 3b0240c (3 MUST, 4 SHOULD). Their notes
  (docs/parallel/exp5-7.md) are merged into HUONG-DAN.txt (sections 5-7), lessons.md and "FOR THE OWNER TO REVIEW"
  below, and deleted.
- Shared files at the merge (83ec759): the top bar shows the content's title prefix ("THÍ NGHIỆM N: " + md.title);
  the picked-card note is the one-row chip on every phone (exp5's request); home.spec's titles take the prefix. The
  offline check that opens every experiment (its title, its tray and its stage; no chunk error) comes with batch 3,
  when experiment 8 is in.
- Check: `npm run verify` exit 0 at the merge commit 003ba7a, run in the git worktree /tmp/exp-wt while the exp8
  reviewer's browsers ran (PW_WORKERS=4, 14:10-14:42, load average 23-52): svelte-check 0 errors 0 warnings, Vitest
  242 passed (15 files), build, 6 base-path tests, 92 Playwright tests (25.2 min), all at the first try. Experiment 8
  is not in that commit; it comes with 3.B3.
- Lighthouse 13.6, set up as for batch 1 (mobile preset, vite preview of the build, headless Chromium with
  SwiftShader), load average about 44 (Lighthouse benchmarkIndex 1383-3597), at 14:39-14:41:
  - home `/`: 100 / 100 / 100 / 100 three times (FCP 0.9 s, LCP 0.9 s, TBT 0-27 ms, CLS 0): the home budgets hold.
  - `/thi-nghiem/5`: 90 / 100 / 100 / 100 (FCP 1.1 s, LCP 3.3 s, TBT 180 ms, CLS 0.006).
  - `/thi-nghiem/6`: 95 / 100 / 100 / 100 (FCP 1.1 s, LCP 3.0 s, TBT 63 ms, CLS 0.001).
  - `/thi-nghiem/7`: 94 / 100 / 100 / 100 (FCP 1.1 s, LCP 3.1 s, TBT 60 ms, CLS 0.009).
  - As in batch 1, on 5, 6 and 7 the LCP element is the "no 3D" card's paragraph (no WebGL in Lighthouse's
    Chromium), painted after the app has hydrated; LCP and CLS are warnings only on the experiment pages
    (lighthouserc.json). Accessibility, Best Practices and SEO are 100 on every page of the run.

## Batch 1 (experiments 2, 3 and 4): merged, task 3.B1 (session 6, 07:55)
- Built in parallel by three subagents (sessions 4-6), each then reviewed by a fresh subagent that fixed the findings
  I approved: exp3 ae37b66 + f18552a (1 MUST, 7 SHOULD; finding 7 left for the owner), exp4 96e9223 + a7cacf1
  (4 MUST, 4 SHOULD), exp2 7e5f487 + 4de8e47 (4 MUST, 6 SHOULD). Their notes (docs/parallel/exp2-4.md) are merged
  into HUONG-DAN.txt (sections 2-4), lessons.md and "FOR THE OWNER TO REVIEW" below, and deleted.
- Shared-file requests done between the batches: 742f3c7 (DropZones `.tip` lets the pointer through; SidePanel
  `.body` positioned; stage-host calls the `watch()` viewers on the frame where the picture comes to rest), 16df1c4
  (the focus when the frame's TẠM DỪNG disappears; `focusIsFree()`), 83473eb (Overlays receive `covers()`), 6e303c7
  (home.spec: a built experiment's top bar shows its own title), 378cf52 (after a resize rebuilds the stage, the
  `watch()` viewers run on its first frame). Not done (owner or task 3.9): an info button on tray cards (exp3),
  exp2/exp4 overlays onto `covers()`, a `lab.closeSheet()` helper, exp1's sounds through Thermostat, a 'confirm' kind
  of the frame's dialogs (exp3 closes its own start confirmation on Escape), toasts that let the pointer through on
  every experiment (exp2 does it for its molecules only).
- The merge check found load races in the tests (they passed alone and failed in `npm run verify` while three builders
  ran their own browsers, load 19-56): ea25f3d (exp4 aims a drop only at a picture at rest after a camera move),
  b0f609a (exp4's `still()` bounded by real time; exp2's text-spacing check gives a rebuilt stage time;
  playwright.config.ts takes PW_WORKERS), 7114161 (exp4 holds the page clock around its short captions; exp2 checks
  the four layout conditions together once settled), 4a2e7de (exp4 holds it from the water drop to the puddle, in
  the mouse and the touch tests).
- Session history: session 4 started the batch; session 5's orchestrator ended its turn while its subagents ran, and
  the CLI killed them 600 s later (lessons.md); session 6 resumed with finishers for exp2 and exp4 and the reviews.
- Check: `npm run verify` exit 0 at 4a2e7de, run in the git worktree /tmp/exp-wt while the three batch-2 builders
  ran (PW_WORKERS=4, 16.5 min, load average 23-60): svelte-check 0 errors 0 warnings, Vitest 197 passed (12 files),
  build, 6 base-path tests, 70 Playwright tests (14.0 min).
- Lighthouse 13.6, mobile preset (simulated slow 4G, 4x CPU), vite preview of the build, headless Chromium with
  SwiftShader, load average about 25 (the builders' browsers; Lighthouse benchmarkIndex 1155-1388), at 07:52:
  - home `/`: Performance 99, Accessibility 100, Best Practices 100, SEO 100 (FCP 0.9 s, LCP 0.9 s, TBT 100 ms,
    CLS 0): the home budgets hold.
  - `/thi-nghiem/2`: 86 / 100 / 100 / 100 (FCP 1.1 s, LCP 3.2 s, TBT 320 ms, CLS 0.001).
  - `/thi-nghiem/3`: 97 / 100 / 100 / 100 (FCP 1.1 s, LCP 1.1 s, TBT 200 ms, CLS 0).
  - `/thi-nghiem/4`: 88 / 100 / 100 / 100 (FCP 1.1 s, LCP 3.1 s, TBT 290 ms, CLS 0.007).
  - Lighthouse's Chromium has no WebGL here, so each experiment page shows its "no 3D" card. On 2 and 4 that card's
    paragraph is the largest text, so it is the LCP element, painted only after the app has hydrated (the Svelte
    runtime chunk, 26 KB gzip, took 0.7-0.8 s of script on this loaded machine); on 3 the task line is larger and is
    painted at once. The experiment pages' budgets are INP and long tasks while interacting, which a page load does
    not measure; LCP and CLS are recorded here as PERFORMANCE asks.

## Session 4: task 3.1 done (the frame for parallel work)
Done: docs/FRAME.md; ExperimentModule.Overlay and .Controls (LabScreen renders them over the 3D view and at the bottom
of its free part; their elements count as covers for the zone names); `pickItem` and `focusItem` in core/drag.ts (things
in the scene, such as molecules, can be dragged with dragCard and picked like tray cards; after a placement the focus goes
back to the card or the button, else the first such button or card); `trayIcon` takes an SVG string; the leftover-count
helpers moved from leftover.spec.ts to tests/e2e/leftover.ts; layout.ts `overlaps` also checks `.mid .controls`;
playwright.config.ts uses PW_BASE_URL (a running server) when set. GOAL.md now follows the parallel plan.
Check: `npm run verify` exit 0 (svelte-check 0/0, Vitest 150, build, base path 6, Playwright 43 passed).

## Session 3: task 2.9 done
Done: the Lighthouse and frame-rate numbers below, and the Phase 2 review with its fixes.

Frame rates on the real GPU. WebGL renderer for all of them: "ANGLE (Microsoft Corporation, D3D12 (AMD Radeon 740M Graphics), OpenGL 4.6)". That is headed Chromium under WSLg, through Mesa's d3d12 driver, on a 60 Hz display.
- Experiment 1 laptop, 1280x720, DPR 1, computer tier, render size 1280x720:
  - frames: arrival 58.3 fps; dragging a pot 57.0 fps (slowest frame 66.9 ms); pouring 58.0 fps; the 14 days 59.9 fps; results 58.0 fps.
  - No long task after the stage is ready. Slowest interaction 144 ms (processing at most 34 ms).
  - The SOUND kit's build after the first click is its own 31 ms task.
- The same with Chrome's CPU slowed 4×: 53.8–59.4 fps. No long task. Slowest interaction 144 ms. The BẮT ĐẦU THÍ NGHIỆM click handler takes 23 ms.
- Same laptop page, DPR 2 (render size 1886x1061): 54.7–58.9 fps. Slowest interaction 128 ms.
- Experiment 1 phone, 390x844, DPR 3, phone tier, render size 780x1108: 59.2–59.9 fps. Slowest interaction 160 ms. With the CPU slowed 4×: 58.6–59.9 fps, slowest interaction 120 ms.
- Experiment 1 phone held sideways, 844x390, render size 1396x645: 59.2–59.8 fps. Slowest interaction 160 ms.
- Home, 1280x720, computer tier, render size 1310x737: the garden fading in 59.9 fps; hovering the flags 55.1 fps (slowest frame 50.2 ms). No long task.
- Home phone, render size 671x1342: 59.4 fps.
- SwiftShader (software renderer; NOT REPRESENTATIVE), slow tier, render size 516x290: arrival 13.3 fps, pouring 41.6 fps, the days 18.4 fps, results 18.6 fps. One 283 ms rebuild when the quality steps down. Slowest interaction 168 ms.
- Budgets: INP under 200 ms holds everywhere (slowest 168 ms). No main-thread task over 50 ms while interacting on the GPU. 30 fps or more while moving on the GPU. On SwiftShader the arrival and the days run below 30 fps; it is a software renderer.

Lighthouse 13.6.0: mobile preset, simulated throttling (slow 4G, CPU 4× slower), Playwright's Chromium 159, on the built site (vite preview).
- Headless as Lighthouse runs by default. This Chromium has no WebGL there, so the home page keeps its poster and the experiment shows the no-3D card.
  - Home `/`: Performance 100, Accessibility 100, Best Practices 100, SEO 100. FCP 0.9 s, LCP 0.9 s (the intro note), TBT 0 ms, CLS 0, Speed Index 0.9 s.
  - `/thi-nghiem/1`: Performance 96, Accessibility 100, Best Practices 100, SEO 100. FCP 0.9 s, LCP 2.8 s (the no-3D card, shown once three.js has loaded and the WebGL context failed), TBT 40 ms, CLS 0.
- `/thi-nghiem/1` with SwiftShader turned on (software WebGL, slow tier): Performance 63, Accessibility 100, Best Practices 100, SEO 100. FCP 0.9 s, LCP 0.9 s (the task line in the side panel), TBT 11.0 s, CLS 0. The blocking time is the stage being built and its first software frames, all before the stage is ready (biggest task 4.5 s simulated, about 1.1 s measured).
- Headed on the GPU above (for comparison only):
  - Home: Performance 70. FCP 0.9 s, LCP 0.9 s, TBT 6.6 s, CLS 0.
  - `/thi-nghiem/1`: Performance 68. FCP 0.9 s, LCP 0.9 s, TBT 10.2 s, CLS 0.
  - On the home page the live garden loads after the first view. Its shader compile and first draws make one 1.3 s task (5.2 s in the simulation) on this WSL d3d12 driver. See FOR THE OWNER TO REVIEW.
- JavaScript for the home page's first view (no three.js): 51.1 KB gzip, the 15 scripts loaded before the load event (gzip -9 of the built files). With the 2.3 KB loaded after it (the GPU check's worker and the garden choice): 53.4 KB. Budget: 60 KB.
- Fixed from the Lighthouse runs: the experiment pages had no meta description (SEO 90). Now it is built from existing texts: card title (card subtitle), then the home page's note.

Fixed from the GPU measurements:
- Shaders at first use (stage-host.ts):
  - Every thing that shows later (hidden until then) is drawn once while loading, a few per frame (6 ms batches). Each draw uses a 1x1 target like the scene's (half-float, the same MSAA samples) and includes its shadow pass.
  - Before this, the pot the student had just put down froze the page for 110 ms. Many drivers finish a shader only at its first real draw.
  - The scene is now always compiled before the first frame: in the background with the parallel-compile extension, at once without it (the first frame did that work anyway).
  - The reason: three.js draws the shadow maps before it counts a frame's lights. So the first frame's shadow programs were made for no lights, and made again at the next shadow update. On SwiftShader (no parallel compile) that was 2 programs, 3 s after ready.
- Sound (audio.ts): the SOUND kit is built in its own task, after the frame that answers the first click. Sounds asked for meanwhile wait in a queue. The kit's 31 ms no longer sits in the click.
- Frames in flight (stage-host.ts): the frame loop now sends a new frame only when the GPU has finished all but one of the frames before it (a fence after each frame, checked without waiting).
  - Found by the full test run, where two Experiment 1 tests failed: a card's copy that never went away after a drop, and a layout that kept its wide mode after the window became a phone.
  - The tests run on Playwright's virtual clock, which also stands in for the display's frames (requestAnimationFrame) with a timer. Nothing then holds the page back: after a drop it sent about 6,800 draws in under a second, and on SwiftShader the browser's next update came 26 s later. A resize, a media query change and the end of a CSS animation all wait for that update.
  - Now, on the same probe, the next update comes 16–33 ms after a drop and the copy is gone within 0.3–0.8 s, with or without 8 busy CPU cores beside it.
  - On the real GPU nothing changes: a real display already holds frames back. The laptop run gave 59.9 fps arriving, 56.8 dragging, 57.2 pouring, 59.8 for the days, 59.9 on the results. No long task after ready; slowest interaction 112 ms.

The Phase 2 review (a separate review pass over Phase 2) found 8 points:
1. Nothing checked that no shader is made after the stage is ready. Added a test-only counter, lateFirstUses. It must be 0 in the mouse play-through (phone tier) and in the leftover test (slow tier, no parallel compile). The second check found the light-count case above.
2. No test dragged with a finger. Added tests/e2e/touch.ts (real touch events through the Chrome DevTools Protocol) and two finger tests:
   - a pot dragged from the tray onto the table;
   - a swipe along the tray strip, which scrolls the strip, with no pick and no ghost.
   - The swipe test found a real bug, fixed in drag.ts. Chrome starts scrolling only after about 15 px, our drag after 10 px. So a swipe started a drag (ghost and pick sound), and the browser then cancelled it.
   - Now a finger moving along the axis the card scrolls on (its touch-action) never starts a drag.
3. The BẮT ĐẦU THÍ NGHIỆM click might be a long task. Measured 23 ms with the CPU slowed 4×; no change.
4. The temperature buttons acted on pointer down (WCAG 2.5.2). Now one step happens at the click, so a finger that slides off or scrolls the sheet changes nothing. Held down, it still repeats.
5. The 200 % zoom test checked only the start and the results. tests/e2e/layout.ts (new) has five checks, and the zoom test runs them at the start, with each card picked, on the results, and at 320 px:
   - nothing clipped;
   - nothing over the 3D view covers a zone name;
   - zone names do not cover each other;
   - no sideways scroll;
   - nothing outside the screen.
6. No text-spacing test (WCAG 1.4.12). Added one at 1280x720, 390x844, 844x390, 640x360 and 320x640: the layout checks, then a card picked from the keyboard.
   - Both tests found real overlaps:
     - at 640x360 "Chậu A" and "Chậu B" covered each other;
     - at 844x390 with text spacing the picked-card note covered "Bàn thí nghiệm";
     - at 320x640 with text spacing the note (150 px tall) hid the table's zone.
   - Fixes (all experiments):
     - DropZones places each zone name where it is clear of the bars, the panel, the notes and the other names: an edge of its zone, inside it, or just outside it, slid sideways if needed. Only the measuring happens per change; the placing is plain arithmetic per frame.
     - On upright phones the picked-card note is one row: the card's name and Bỏ chọn. Screen readers still hear the full sentence, and the pick is also announced.
7. A press could land while the still is refining (heavy frames). Any press now holds the refinement until it is let go.
8. HUONG-DAN.txt said the plants stop swaying under reduced motion. There is no swaying; it now speaks of the heat shimmer over the pot.

Checks:
- `node`-driven Playwright probes for the numbers above (not kept in the repository).
- The affected test files (exp1, lab, leftover, sound, stage, a11y) passed before the full run.
- `npm run verify` exit 0 (session 4, before the commit): svelte-check 0 errors 0 warnings, 150 unit tests, build, 6 base-path tests, 43 Playwright tests (2.7 min).
Next: Phase 3, task 3.2 (Experiment 2).

## Earlier (session 3): task 2.8 done
Done: Experiment 1 can be played to the end with the mouse, touch and keyboard. HUONG-DAN.txt (new) has the teachers' guide and the Experiment 1 section.
- The fourteen days (src/lib/experiments/exp1/scene.ts):
  - Pot B moves day by day toward evaluate(B).visual: height, leaf size and colour, stem, droop, wilt, falling leaves, rot. A dead plant falls backwards, away from the viewer.
  - The soil follows setupSoil while setting up and soilAfter during the run. There are seven looks (rich, moist, gravel, gravel moist, frozen, dry, soggy). Each shows on the top (frost, cracks, puddles) and on the cut face (pebbles, ice, cracks, water).
  - Around pot B, following env:
    - frost on its soil, its rim and the table round it when it is cold;
    - heat shimmer over it when it is warm or hot (it stays still under reduced motion);
    - the black bin darkens the inside; its front wall is a dark see-through pane, so the plant shows dimly;
    - the sealed bin mists up a little on Ngày 1 and a lot from Ngày 3.
- The end:
  - The caption md.after shows, then the bins lift away.
  - Then the front half of each pot falls open on a hinge (the spec's "cut-away pot") while the camera moves close.
  - The roots are drawn on the cut faces as the logic's root look says (length, spread, thickness, colour).
  - The cut face is lit a little from inside so the roots read clearly.
  - The flags fold away when the pots open. Pot B's flag folds earlier, as the first bin comes down over it (it would poke through the bin's wall).
- Results (Panel.svelte), in the side panel in place of the controls:
  - the comparison table (md.compare) plus a "Chiều cao" row (app.heightNow, A and B in cm);
  - the "Quan sát chậu B" card: md.healthy, md.obs.<cause> by area, md.temp.<band>, or every cause listed plus app.comboDead / app.comboWeak;
  - app.conclusion.
  - The focus moves to the table's heading.
  - The scene description gives both heights.
- Controls: temperature − / + (1 °C per press, 0–60 °C, starts at 28 °C; held down it repeats). Both the controls and BẮT ĐẦU THÍ NGHIỆM stay locked until both pots are on the table. The last setup message is cleared at the start.
- Shared screen (all experiments):
  - Upright phones: when a long sequence starts (the days), the bottom sheet closes so the plants can be watched, and the focus goes to its handle.
  - Phones (upright and held sideways): only the newest toast shows. The older ones are still announced, and the last message stays in the side panel. At 844x390, three toasts stacked over the pots before this change.
  - The pot names and hotspot tips shift sideways to stay inside the 3D view. At 320 px a tip centred on a pot near the edge was cut off. Each label is measured once; nothing is read per frame.
  - The day caption's size is capped by the screen height (7svh), so it never covers the pots on a phone held sideways.
- Test hook moments() (only with __testHooks): the clock time of each day, of md.after, of the open pots and of the results.
- Sound: the pots opening ('open').
Checks:
- tests/e2e/exp1.spec.ts has 4 play-throughs. Each result is checked against the logic's evaluate():
  - table rows, both heights, the observation card, the conclusion and the scene's heights sentence.
  - Every test runs axe at the start and on the results.
- The four play-throughs:
  - Mouse, 1280x720 (no minerals, 32 °C):
    - drags with three wrong drops: a tool before the pots, a pot below the table, the can on pot A;
    - + four times; start;
    - the focus lands on the results, and the progress shows the last step.
  - Touch, 390x844 (black bin at 28 °C: light + cool, two causes):
    - taps; a pot's information through its hotspot, closed with ĐÓNG;
    - the bin on pot A first;
    - the sheet opens for the start and closes for the days; the results are read in the sheet.
  - Keyboard only, 844x390 (too cold, 10 °C):
    - Tab, Enter and Escape only; Escape cancels a pick, and the focus goes back to the card;
    - the information dialog from the keyboard, and Escape returns the focus;
    - − eighteen times; start with Enter.
  - 200 % zoom, 640x360 then 320x640 (all five factors at 32 °C): no sideways scroll and nothing outside the screen at the start or on the results. The conclusion can be scrolled to.
- Screenshots at every stage (start, setup, Ngày 3, Ngày 14, open, results) at 1280x720, 390x844 and 844x390, plus 640x360 and 320x640, are written to test-results/shots on every run. I looked at them (the toast fix above came from them).
- `npm run verify` exit 0: svelte-check 0/0, 150 unit tests, build, 6 base-path tests, 40 Playwright tests (6.5 min; the Experiment 1 file is the longest part).
Next: 2.9 (Lighthouse and frame-rate numbers here; the Phase 2 review).

## Earlier (session 3): task 2.7 done
Done: the deployment to GitHub Pages. Nothing is pushed: the repository has no remote, so the check is the one the prompt asks for in that case, the production build served under the same base path.
- .github/workflows/deploy.yml: at every push to main (and by hand from the Actions tab): checkout, Node 24 with the npm cache, npm ci, svelte-check and the unit tests, actions/configure-pages (it gives the base path), the build with BASE_PATH from it, upload-pages-artifact (build/), then deploy-pages in the github-pages environment. One deployment at a time (a newer push waits for the running one). Latest majors: checkout v7, setup-node v7, configure-pages v6, upload-pages-artifact v5, deploy-pages v5.
- Base path: vite.config.ts reads BASE_PATH ("/<repository>" for a project site, "" for a user site or a custom domain, empty locally) into paths.base. Every address the app makes goes through resolve()/asset() or Vite's imports; the manifest's start_url and scope follow the base; the worker is registered at <base>/sw.js with the base as its scope, and its precache list is relative to it.
- Deep links: every page is a real file (index.html, thi-nghiem/1.html … 8.html), so GitHub Pages answers /<repository>/thi-nghiem/3, and a reload on it, with 200. Any other address gets 404.html (status 404), which starts the app at that address.
- src/routes/+error.svelte (new): a paper card on the garden's backdrop colour with one line and the way home (Về trang chủ). An unknown address says "Không có trang này." (new text); an experiment number the site does not have says "Không có thí nghiệm này." (now SHARED.errors.noExperiment); a failed load (status 500 and up) says SHARED.errors.chunk. The text never comes from the error itself: SvelteKit's messages are English (vite preview showed "Not Found" for /thi-nghiem/9 before this). Page title "<text> – Phòng thí nghiệm sân vườn".
Checks:
- playwright.deploy.config.ts with tests/deploy (6 tests, in npm run verify before the main suite): builds with BASE_PATH=/phong-thi-nghiem-san-vuon and serves it with vite preview under that base (port 4174).
  - Home: 200; the 8 start links point to /phong-thi-nghiem-san-vuon/thi-nghiem/n; the poster loads; the icons, the manifest and the manifest's icons are under the base and answer 200; start_url and scope are the base.
  - Deep links: /thi-nghiem/1 (the lab) and /thi-nghiem/3 (its garden spot) answer 200 with their title and a ready stage, and again after a reload.
  - Moving: home → experiment 3 → home (Về trang chủ points to the base) → experiment 1 → home → back: every URL stays under the base.
  - Unknown address: 404 and the error card (axe), whose link leads to the base. /thi-nghiem/9: the experiment message (axe).
  - Offline under the base: the worker's scope is the base and its script <base>/sw.js; every built file is cached under the base; offline, the home page reloads, Experiment 1 opens and reloads, Experiment 3 opens.
  - A server that answers like GitHub Pages (tests/e2e/site.ts, a copy of build/ under the base): the base without its slash is redirected; deep links and reloads answer 200; thi-nghiem/3/ (no such file) gets 404.html, which still opens the experiment; an unknown address and /thi-nghiem/9 get 404 with the error card, whose link goes home.
  - In all of them no request leaves the base path and every file comes (watched on every request). The tests fail when the top bar's home link or an icon in app.html points to the root instead (tried, then restored).
- The main suite always builds at the root (BASE_PATH set empty for its server), so build/ ends as the root build.
- The error page looked at in screenshots at 1280x720, 390x844 and 844x390.
- `npm run verify` exit 0 (svelte-check 0/0, 150 unit tests, build, 6 base-path tests, 36 Playwright tests).
Not checked: the workflow itself on GitHub (no remote). Its YAML parses, and its steps are the ones run here.
Next: 2.8 (Experiment 1 complete: mouse, touch, keyboard; HUONG-DAN.txt; screenshots at 3 sizes).

## Earlier (session 3): task 2.6 done
Done: the PWA. After the first visit the whole site works offline; a newer version waits for the update card.
- vite.config.ts now holds the whole SvelteKit config through @vite-pwa/sveltekit's withPwa (svelte.config.js is gone). The service worker (generateSW, registerType 'prompt') precaches the built site: 67 files, 1711 KiB (the home page and the 8 experiment pages, every chunk with three.js and the kits, the fonts, posters, icons, the manifest and _app/version.json). Old caches are cleaned when a new version activates.
- The 8 experiment pages are prerendered as shells (build/thi-nghiem/1.html … 8.html; still no server rendering, each file is the app shell that starts the client). This also gives GitHub Pages a real file for every deep link.
- No navigation fallback: an address that is not a page of the site is never answered from the cache. 404.html is built for GitHub Pages but not precached (vite preview cannot serve it, and the worker's install failed on it).
- src/lib/core/pwa.svelte.ts: the worker is registered after the page has loaded, when the browser is idle. The first version takes the page at once (clientsClaim) and shows "Trang đã sẵn sàng dùng khi không có mạng.". A newer version (looked for at each load, and every hour while the page is visible and online) waits and shows "Đã có phiên bản mới của trang." with CẬP NHẬT and ĐỂ SAU. CẬP NHẬT: the new version takes over and that page reloads once. Any other open page never reloads by itself: it is marked stale, and its next navigation is a full page load (the layout's beforeNavigate), so old code never asks for files that have left the cache.
- src/lib/ui/PwaCard.svelte: a small paper card. It never takes the focus, its text is announced in the polite live region, and it is a labelled region. The ready card closes itself after 12 s (not while the pointer or the focus is on it); the update card stays until answered. On the home page it sits in the bottom-left corner (full width on phones). On an experiment page it shows with the toasts at the bottom of the 3D view (pwa.host()), clear of the tray, the task panel and the top bar, and steps aside with them while a card is picked or dragged.
- Manifest (build/manifest.webmanifest): "Phòng thí nghiệm sân vườn", short name "Sân vườn", lang vi, display standalone, orientation any, theme and background #fff6e4 (paper), category education. Icons are drawn in code by tools/icons.mjs: a seedling in a clay pot on a low-poly meadow under a warm sky (SVG, PNG 192 and 512, maskable 512, apple-touch 180). app.html links the icons and the manifest.
Checks:
- tests/e2e/offline.spec.ts (production build only; skipped on the dev server):
  - First visit: the ready card shows and is announced (axe with the card on screen); every built file is in the cache. Offline: home reloads, Experiment 1 opens from its card and gets ready, reloads ready, opens with ?tier=low; no failed request, no chunk error message.
  - On an experiment page (1280x720 and 360x740) the card shows with the toasts and overlaps neither the tray, the side panel nor the top bar (axe with the card on screen).
  - Update (a copy of the build served the way GitHub Pages does, then sw.js changed): both open pages show the update card and neither reloads by itself; ĐỂ SAU hides it; CẬP NHẬT reloads that page once into the new version; the other page stays as it is, and its next click opens the experiment as a full page load. The test fails when the stale handling in the layout is switched off (tried).
- Every other Playwright test now runs with service workers blocked (playwright.config.ts), so no cache and no ready card get in their way.
- The dev server still serves the manifest and icons; the register module is a no-op there (home.spec passes on dev).
- `npm run verify` exit 0 (svelte-check 0/0, 150 unit tests, build, 36 Playwright tests).
Next: 2.7 (GitHub Pages workflow, base path, deep links).

## Earlier (session 3): task 2.5 done
Done: the sound, and a reset (and a way home) that leaves nothing behind.
- src/lib/core/sfx.ts: the shared sounds (pick, wrong, step, click, page, tick, lift, finish, reset) and the garden bed, each built live from the SOUND kit's tone and noise (no audio files). src/lib/experiments/exp1/sounds.ts: Experiment 1's materials (a clay pot set down, water poured, gravel tipped out, a bin set down).
- src/lib/core/audio.ts: one AudioContext and one kit for the whole visit, made at the first click or key on an experiment page (at once if the visit already had one). The bed (60 s pieces queued 15 s ahead, crossfaded) plays only while an experiment is open. The sound button, a hidden tab and the way home fade out (0.15 s) and suspend the context. The kit is unchanged: it gets the context through a wrapper that notes every source it starts and who asked for it, so a reset stops exactly the lab's sounds (a 40 ms dip, no click) and tests can count them. The sound choice was already kept in localStorage (2.1); the lab now follows it live.
- Lab (core/lab.svelte.ts): play(name) and cue(at, sound) on the experiment clock (handed to the audio clock 50 ms early so it sounds on time, dropped when more than 0.25 s late, waits while paused). A pick plays 'pick', a wrong drop 'wrong', a step that opens 'step' 0.75 s after the move. Experiment 1: the pots knock as they land; pour, gravel and bin sounds are timed on their animations; a page at each day and soft ticks between them through the 14 days; the bins lift away and 'finish' ends the run; the temperature buttons click at each degree ('wrong' at a limit or while locked).
- Reset: LÀM LẠI THÍ NGHIỆM now builds the experiment's 3D objects again from nothing (stage host replace(): the new group takes its programs from the cache and the old group is freed on the GPU after the next frame). It also clears the timers, toasts, caption, event log and the lab's own sounds, then plays 'reset'.
- Test hooks (src/lib/core/test-hooks.ts): only when window.__testHooks is set before load (Playwright): window.__labHooks (what the stage and the sound hold, the lab's state as data, every sound rendered offline) and window.__audioStats. Nothing is exposed otherwise.
- Fixed on the way:
  - `?tier=` now pins the quality: slow frames never lower a forced tier.
  - The dev-only window.__stage handle is removed when its stage is destroyed (it kept the whole experiment page in memory after leaving).
  - Dialog now gives the focus back at once when the app closes it, and never later. The browser's close event comes with the next frame, which a busy 3D page may draw 0.5 s later; it then took the focus back from the card the student had moved to. This was the cause of the flaky "Enter does nothing after LÀM LẠI" in the tests.
  - axe now waits for running CSS transitions, so it never reads a button half-way through its colour change.
  - The dev warning assignment_value_stale is gone (the help and reset buttons).
Checks:
- tests/e2e/sound.spec.ts:
  - One context for the visit: running after the first click with the bed under it; the sound button suspends and wakes it; home suspends it and nothing sounds; back in an experiment the same context wakes up.
  - Sound saved as off: no context at all, not even after a click; turned on again: one context.
  - Every sound rendered offline (SOUND.renderOffline): none clips (peaks 0.046-0.266, everything at once 0.533) and none is silent. The bed (peak 0.020, loudest 50 ms at -44.5 dB) stays below the peak of every effect and more than 12 dB under the median effect.
- tests/e2e/leftover.spec.ts: Experiment 1 at a pinned quality. A fresh start, the state after two resets (one in the middle of the days, one after them) and after a third reset hold the same:
  - 3D: 134 objects; 70 geometries, 45 materials and 12 textures in the scene; 48 geometries, 33 textures, 21 programs (58 uses) on the GPU.
  - Loops: 0 timeouts, 1 interval (the bed's 4 s pump), 0 animation frames, 1 WebGL context.
  - Page: 65 listeners (+ 14 Svelte delegated handlers, for the visit), 412 page nodes, the lab's state.
  - Sound: the bed playing, no other source.
  The third reset leaves even the nodes kept off the page unchanged. On leaving, the home page before the visit, after it and after another visit counts the same: 23 listeners, no timer, frame or WebGL context, the sound suspended. Nothing of the experiment page is kept, only the two table plaques (drawn once for the visit, like the garden geometry).
- tests/e2e/lab.spec.ts: one new test, "a closed dialog gives the focus back at once, and never later" (it fails on the old Dialog).
- `npm run verify` exit 0 (svelte-check 0/0, 150 unit tests, build, 33 Playwright tests).
Next: 2.6 (PWA).

## Earlier (session 3): task 2.4 done
Done: the lab screen every experiment shares, with Experiment 1 as its first user (a scaffold; the full experiment is 2.8).
- src/lib/core/clock.ts: the experiment clock (pause and resume stop virtual time, so a paused fast-forward stays frozen) and the Timeline (events at virtual times, run in order, `busy` while anything is still to come so the frame loop keeps drawing) plus the event log (last(), all(), clear(), progress of a sequence).
- src/lib/core/lab.svelte.ts: the Lab base every experiment extends: tray cards, zones (a box on the table; `short` is the label drawn on screen, `name` the accessible name), pick() and place() for the keyboard and tap path, drop() for the pointer path (both go through the experiment's decide/apply, then the message resolver; a silent success is announced to screen readers only: "Đã đặt {0} vào {1}."), event/at/after on the clock, reset(), the scene description, and the ExperimentModule type (+page.ts loads each experiment's index.ts with import.meta.glob, so each experiment is its own chunk).
- src/lib/core/drag.ts: pointer drag from a tray card (a paper ghost follows the pointer; zones light up; drop on a zone or on the 3D table, which is hit-tested through src/lib/world/pick.ts: boxes in table space projected to the screen, with the camera's lens shift). src/lib/core/motion.ts: small easing and tween helpers.
- src/lib/ui: LabScreen (the layout: wide = tray left, 3D middle, side panel right, progress under the top bar; upright = 3D on top, tray strip, bottom sheet; flow mode for very small windows; short title "THÍ NGHIỆM n" when the full one does not fit), Tray (a column, or a strip with scroll buttons), DropZones (labelled buttons over the 3D table while a card is picked or dragged), SidePanel (task, controls, results; bottom sheet on phones), ProgressSteps (list, or a compact "Bước 2/4: …" line that opens it), Toasts (newest on top, close button, hidden while a card is picked or dragged so they never cover a zone), Dialog (help and reset; focus trapped, Escape closes, focus returns to the button that opened it).
- Stage host: the experiment's group is built once and re-parented when the stage is made again (resize, tier change, lost context), and the garden's flag state is carried over (the flags no longer pop up mid-experiment after a resize).
- Experiment 1 scaffold (src/lib/experiments/exp1): the two pots, soil and gravel, seeds, water, the lamp and the box, the thermometer buttons, 14 days fast-forwarded with the time bar and pause, the progress steps. Still for 2.8: the soil looks (gravelMoist is a placeholder colour), roots and cut-away, the light and temperature effects, the result and compare tables, the conclusion and observation texts, camera moves, the virtual-clock scenarios and screenshots at 3 sizes.
Checks: tests/unit/clock.test.ts, tests/unit/pick.test.ts (hit boxes, table space round trip, ray vs projection with lens shift, box on screen). tests/e2e/lab.spec.ts: a mouse drag onto the table; keyboard pick and place (wrong order says to place the pots first, Escape cancels, a tool on the controls, the screen-reader line after a silent drop, the + temperature button); help and reset dialogs with focus return, HỦY and LÀM LẠI; the 14 days with pause and resume (caption frozen while paused, a locked drop shows no toast, ends at "14 NGÀY SAU" with step 4 active); the upright 390x844 layout (sheet open/close, Escape returns focus, compact step line, tray strip under 25% of the height, tap to pick and place). Screenshots looked at in 1280x720, 390x844, 844x390, 640x360 (flow) and 320x640 (no sideways scroll). `npm run verify` exit 0 (svelte-check 0/0, 150 unit tests, build, 28 Playwright tests).
Next: 2.5 (sound wiring, settings, reset with the leftover count check).

## Earlier (session 3): task 2.3 done
Done: the 3D stage, shared by every page that shows the garden.
- src/lib/core/gpu.ts: one probe per visit: WebGL 2 or not, the renderer's name (WEBGL_debug_renderer_info), software or not (SwiftShader, llvmpipe, Microsoft Basic Render…), parallel shader compile or not. On an experiment page it runs on the stage's own canvas with exactly the attributes three.js r187 asks for (STAGE_CONTEXT), so three takes that context over and the page makes one context, not two. On the home page it runs in a worker on an OffscreenCanvas (src/lib/core/gpu-worker.ts, 0.4 KB), so a software renderer (Lighthouse) never blocks the page.
- src/lib/core/quality.ts: three tiers. computer: 2 MP, DPR up to 2, 4x MSAA, 32 extra samples at rest, 2048 sun map. phone (coarse pointer: phones and tablets): 0.9 MP, 16 extra samples, 1024. slow (software renderer, 2 cores or fewer, under 2 GB): 0.3 MP, DPR 1, no MSAA, no extra samples, camera moves become short fades. When moving frames stay slow (Pace), quality steps down (half the pixels and samples, then the slow tier, never under 0.15 MP). liveGardenAllowed: real GPU, no Save-Data, 4 cores and 4 GB or more.
- src/lib/core/stage-host.ts (createStageHost): loads the kits, builds the garden and the experiment's own things (onBuild), compiles every program behind the loading card (compileAsync into a half-float target like at run time, one plain frame, one refinement pass, then a GPU fence so the drivers' lazy compiles are paid there too), then the frame loop: it draws only when something changes, 1 sample per frame while anything moves, then adds samples a few per frame (src/lib/kit/progressive.ts: jittered edges, tilt-shift depth of field, soft shadows) and sleeps (data-stage-still="1"). It stops when the tab is hidden or the canvas is off screen; makes the stage again (300 ms debounce, the old picture held as a 2D copy) when the orientation flips or a side changes by more than 25%; shows the lost card on a lost context and builds again on LÀM LẠI THÍ NGHIỆM; hold() pauses refinement while a pointer is down; layout() reframes when a panel opens (occluders). Attributes for tests and tools on the stage element: data-stage-status, -renderer, -tier, -size, -still.
- src/lib/world/rig.ts: framings (a shot, the points that must stay in view, the free part of the canvas); crane down 2.0 s, crane up 1.1 s, glide 1.1 s, ease in-out; fit() lens-shifts the camera so the area sits in the free part. src/lib/world/lab-table.ts: the shared lab table with its plaque. src/lib/world/garden.ts: built in slices (async), geometry kept for the visit, flags that fold, pop up and hop.
- src/lib/ui/Stage.svelte: the stage with a paper card for every other state (loading, no WebGL 2 with the way home, lost, error, chunk failed). src/routes/thi-nghiem/[n]/+page.svelte: arriving, the flags fold and the camera cranes down from the garden to the table (a fade on the slow tier and with reduced motion); going home, the flags rise and the camera cranes up.
- Home page: the live garden (src/lib/world/home-garden.ts), after load and when the browser is idle, only where liveGardenAllowed. Same box of the same picture as the poster (HOME_FREE), no vignette, no grain; it fades in (0.6 s) when its first still is complete. Hovering or focusing a card or a flag makes that flag hop (not with reduced motion). `.live[data-garden]` says on or off.
- Posters rendered again (tools/poster.mjs): the tables now have their plaques.
Checks: tests/e2e/stage.spec.ts: the experiment page gets ready on SwiftShader with the slow tier, its canvas is drawn (brightness spread) and hidden from screen readers, the loop sleeps, no page error, axe; a forced phone tier (with reduced motion) refines and sleeps; without WebGL 2 the no-3D card (axe) leads home; WEBGL_lose_context shows the lost card (axe) and LÀM LẠI THÍ NGHIỆM brings the stage back; the home page keeps the poster on a software renderer; a forced live garden fades in over the poster (mean difference 3.9 levels of 255 at 192 px wide; a 2% shift gives 15 or more; the test asks for under 8) and a hovered card makes its flag hop; axe. tests/unit/quality.test.ts, tests/unit/rig.test.ts. `npm run verify` exit 0 (svelte-check 0/0, 139 unit tests, build, 23 Playwright tests).
Measured:
- SwiftShader (software, NOT representative of real devices): experiment page ready about 2.6 s after the page starts the stage, slow tier at 730x411 for a 1280x720 window; forced home live garden shown after 2.6 s (slow tier), 3.2 s with ?tier=computer (1310x737). Frame rates on a real GPU still to measure (2.9).
- Lighthouse 13.6.0 mobile, home page, `vite preview`: Performance 100, Accessibility 100, Best Practices 96 (favicon.ico, task 2.6), SEO 100; FCP 0.9 s, LCP 0.9 s, TBT 0 ms, CLS 0, no long task.
- JavaScript for the home page's first view: 47.5 KB gzip (was 42.1 KB; the GPU probe, the quality gates and the worker). three.js, the kits and the garden load only where the live garden is allowed.
Next: 2.4.

## Earlier (session 2): task 2.2 done
Done: the home page (src/routes/+page.svelte), prerendered and complete without JavaScript.
- Three layouts chosen by the screen's shape (LAND_MEDIA in src/lib/world/home-shot.ts; the same media text is written in the page's @media rules, and tests/e2e/home.spec.ts checks they agree):
  wide (aspect at least 4/5, at least 60rem wide and 30rem tall): plants on the left, animals on the right, title and garden in the middle column (sticky);
  two-pane (aspect at least 4/5, at least 34rem wide): garden on the left (sticky), title and cards on the right;
  upright (everything else): a garden band at the top, the poster fixed behind the page, title and cards below.
- Poster placeholder: two renders of the whole garden made by tools/poster.mjs through the dev storyboard (?poster=1), 16:9 at 1920/1280/960 and 1:2 at 1080/720, AVIF + WebP (static/poster, 20-75 KB each). homeShot() (src/lib/world/camera.ts fitShot: same lens and direction as GARDEN_SHOT, camera moved and lens-shifted) frames the garden into a known box of each picture (HOME_FREE); the page sizes the frame with container units so that box fits the free part of the screen; the frame has a fixed aspect-ratio, so nothing shifts when the picture arrives. Rendered without vignette and grain, so the backdrop is one flat colour (#edd1b6 = BACKDROP, also the page background) and the picture's edges never show.
- The flags in the poster are links: spotRects() projects each table and flag into the poster, and the page puts an invisible link there (aria-hidden, tabindex -1: the cards are the keyboard and screen-reader path). Hovering or focusing a card rings its flag.
- Cards: number chip, title (h3), subtitle, the "Bắt đầu ▶" link (name "Bắt đầu: <title>"; the arrow carries VS15 so it never becomes an emoji); the whole card is clickable (stretched link), the button is the one tab stop.
- For 2.3 (done there): the live garden renders with vignette 0 into the frame's own box, so it fades in over the poster without a jump. Slow devices and software renderers keep the poster.
Checks: tests/e2e/home.spec.ts: no-JS test (title, h1, subtitle, note, the two group regions, 8 cards and their links, poster loaded); 12 viewports across the three layouts and their boundaries (right poster by currentSrc, frame aspect, no sideways scroll, all 8 flags on screen and under no text); at 1280x720 all 8 cards in view, a flag click opens /thi-nghiem/3, Back returns home, a click on a card's text opens /thi-nghiem/6. tests/unit/poster.test.ts (every poster file the page asks for exists at the right size; flag rects inside the garden box, no overlaps). axe on home: no serious or critical issue. `npm run verify` exit 0 (svelte-check 0/0, 114 unit tests, build, 17 Playwright tests).
Measured (Lighthouse 13.6.0, Playwright's Chromium, `vite preview` of the production build, home page):
- mobile preset: Performance 100, Accessibility 100, Best Practices 96 (only favicon.ico 404; icons come with 2.6), SEO 100; FCP 0.9 s, LCP 0.9 s, CLS 0, TBT 0 ms.
- desktop preset: Performance 100, Accessibility 100; FCP 0.2 s, LCP 0.5 s, CLS 0, TBT 0 ms.
- JavaScript for the home page's first view: 42.1 KB gzip (9 files; no three.js, no kit). Posters: landscape 1920 AVIF 49 KB, portrait 1080 AVIF 54 KB.
Decisions for the owner (also listed below): the cards stand beside the garden on wide screens instead of over it, so no card ever hides a flag; the posters have no vignette (the live home garden will match; experiments keep it); on very large or high-density screens the poster (at most 1920 px wide) is upscaled, which is acceptable for a placeholder.
Next: 2.3.

## Earlier (session 2): task 2.1 done
Done: the base of the shared frame.
- Fonts self-hosted from the @fontsource files (src/lib/fonts.ts): Be Vietnam Pro 400/700 and Oswald 700, subsets latin-ext, vietnamese, latin (in that order, so the vietnamese file wins where ranges overlap); fallback faces with metric overrides so the swap does not move the layout; only BVP 400 latin + vietnamese are preloaded. loadCanvasFonts() loads the faces with a Vietnamese sample, because K.run loads style.fonts without a sample and gets only the latin file.
- Tokens in src/app.css: palette (paper, paper-hi, ink, pine, coral-dark …), fluid type --fs-0..4, spacing, radii, --target (at least 44 px), safe areas, focus ring (3 px ink outline + 7 px paper halo, visible on any background), .btn / .btn-primary / .btn-done / .icon-btn, reduced-motion rules. Contrast measured: ink/paper 12.57, white/coral-dark 5.18, coral-dark/paper 4.82, pine/paper 4.53 (these two fail on paper-2, so they are never used there).
- SHARED TEXTS verbatim in src/lib/content/shared.ts (with fmt() for {0}).
- App state (src/lib/core/app.svelte.ts: sound, polite and assertive live regions, announce() that repeats identical messages) and settings in localStorage inside try/catch (src/lib/core/settings.ts).
- TopBar: home link, h1 title, help button, sound button; IconButton tooltips show on hover (only where the device can hover) and on keyboard focus, can be hovered, close with Escape.
- /thi-nghiem/[n]: page shell with the title "<experiment title> – Phòng thí nghiệm sân vườn"; an unknown number answers 404 "Không có thí nghiệm này." (new text, listed below).
Checks: svelte-check 0 errors 0 warnings; tests/e2e/a11y.spec.ts (axe WCAG 2.1 A/AA + best practice on the home page and an experiment page; 44 px targets; tooltip on focus, hover and Escape; sound choice kept after reload); `npm run verify` exit 0.
Decision for the owner: the sound button is named after what it will do ("Tắt âm thanh" while sound is on, "Bật âm thanh" while it is off, the two SHARED texts) and has no aria-pressed, so its name never contradicts its state.
Next: 2.2, then 2.3.

## Earlier (session 2): task 1.9 done
Done: Phase 1 review by a fresh-context reviewer (no HIGH gaps; 4 MEDIUM, 7 LOW), all fixed:
- /storyboard is no longer a route. A dev-server-only Vite plugin in vite.config.ts (`apply: 'serve'`) serves it from src/lib/dev/storyboard-main.ts and storyboard.css, so a production build has no trace of it (checked: no "storyboard" in build/).
- `npm run check` now uses `svelte-check --fail-on-warnings`.
- Storyboard facts made to match the logic: Exp1 pot B is set to 33 °C (ideal band), so lack of air is the only cause; the laptop mock reads 33 °C and the heights from exp1.evaluate (A 25 cm, B 12 cm); the 3D pot B is 12 cm. Exp3's last panel shows chick B lying with its eyes closed (exp3.evaluate: dead, lie 1). Exp6's result tags use md.compare ("HẠT → CÂY ĐẬU XANH" …) on two heights. Exp7's caption says the 3D cut view is required (the dots are optional).
- New texts listed (garden flags, phone layout, 404); 4 SHARED texts added to the childish list; audience heading fixed (about 11 to 18); npm audit note corrected (below).
- tests/unit/lowpoly.test.ts (facet, Delaunay triangulation, upward ground, seeded props). The 1.6/1.7 checks in GOAL.md reworded to what was really run; the automated "Playwright loads a stage" check moves to 2.3.
Checks: `npm run verify` exit 0 (svelte-check 0/0, vitest, build, Playwright).
Next: 2.1, then 2.2 and 2.3.

## Earlier (session 2): task 1.8 done
Done: storyboard complete. src/lib/models (block-out model library: kit, common tools, plants, animals, cells; these become the real models), src/lib/dev/scenes.ts (24 panels: 3 per experiment with step name from APPENDIX B, what the student did, what moves, camera, sounds), src/lib/dev/mock.ts (laptop and phone interface mock-ups over a 3D still), lists under the grid (src/lib/dev/storyboard-lists.ts, review-lists.ts; copied below). The route answered 404 in production (replaced in 1.9 by a dev-only Vite plugin). Render: 25 stills + 2 mock-ups at 16 samples in 54 s (SwiftShader). All panels looked at and fixed (camera height, framing, flags of other spots hidden, arrows, backdrop, card text wrapping).
How to run: `npx vite dev --port 5199 --strictPort`, then `node tests/e2e/shot.mjs "samples=16"` (options: `only=0,3,ui`); stills in /tmp/sb (pN.png bare, fN.png with caption); `node tests/e2e/sheet.mjs out.jpg 2 480 270 a.png b.png ...` for a contact sheet.
Next: 1.9 (fresh-context Phase 1 review, `npm run verify`), then Phase 2.

## Earlier (session 2): task 1.5 done
Done: tests/unit/playthrough.test.ts (75 play-through tests, one or more full plays per experiment, wrong moves included) and src/lib/core/messages.ts (key -> text resolver: md.msg, md.prompt, app; 'locked' silent in exp1/3; exp6 right0..3; fill [số] and {0}). `npx vitest run`: 103 passed.

## Earlier (session 1, end)
Done and committed: skeleton; logic + texts + kits ported; Vitest 28 tests; src/lib/lowpoly.ts (reference tools, wrapped as createLowPoly(THREE, K)); src/lib/kit/index.ts loadKits() (sets globalThis.THREE, then imports stage.js and sound.js); src/lib/world/garden.ts (garden style: ground, 8 tables, 8 paper flags, trees, sun/sky/haze, SPOTS, spotShot()); dev-only /storyboard with panel 0 and 8 block-out spot panels, looked at and good (Oswald and Vietnamese marks render). `npm run verify` = svelte-check, vitest, build, Playwright (1 smoke test); exit 0.
Not done: rest of 1.8 (storyboard panels/captions/lists), 1.5 (deeper rule tests), 1.9; all of Phases 2-4. The home page is only a heading so far.
Next: finish 1.8 using PART 2 (docs/PROMPT.md lines 241-410) for panel captions, then 1.5, then Phase 2 (task 2.1).
Notes: the shot.mjs helper runs against vite dev on port 5199. WebGL in headless Chromium here uses SwiftShader (software), so no frame-rate numbers yet.
Measured numbers: none yet.

## Earlier (session 1, start)
Done: project skeleton (SvelteKit 2.70.4, Svelte 5.59.2, Vite 8.4.0, TS 6.0.3, three 0.187.0 pinned), docs/PROMPT.md, logic modules ported (src/lib/logic), texts ported (src/lib/content/exp1..8.ts), kits stored unchanged in src/lib/kit (classic scripts: set globalThis.THREE then import them dynamically), reference style source in docs/reference/. Vitest: 28 tests pass. `npm run verify` runs svelte-check, vitest, build (Playwright/Lighthouse get added when they exist).
Not done: everything from GOAL.md task 1.5 onward (storyboard, shared frame, all experiments).
Next: task 1.5, then 1.6 (lowpoly.ts from docs/reference/low-poly-style.js).
Measured numbers: none yet.

## FOR THE OWNER TO REVIEW
- The countryside (session 8, see the first section), choices and facts I assumed:
  1. One house of each region (north, centre, south) in one village is a picture of the whole country, not a real
     village, whose houses would all be of one region. The đình and the pagoda follow the northern style (the best
     known: ironwood, đầu đao, nghi môn; a tam quan with a bell storey and a stupa); a southern pagoda looks different.
  2. Seasons are mixed: the kapok (cây gạo) flowers in March, the rice is ripe in May-June or October, and harvested
     plots and a flooded one stand beside the ripe ones. Kept for the picture.
  3. Two dragons facing the moon (lưỡng long chầu nguyệt) on the đình's ridge are mostly a later (19th century) motif;
     older đình carry other ornaments.
  4. The dark plain round the village (it read as mud) became a river, as asked ("green, or blue like a river"); its
     banks are green.
  5. The whole-garden shot costs more than the old island in the haze (numbers in the first section). If it matters
     more than the fields reaching the horizon, the plain can end in the haze nearer (cheaper, emptier).
- Lighthouse CI (4.2): `npm run verify` ends with `node tools/lighthouse.mjs` (budgets in lighthouserc.json). It
  serves the build with vite preview on port 4181 and runs Lighthouse (mobile preset) three times on the home page and
  once on each experiment page, with Playwright's Chromium. Reports: logs/lighthouse/. Choices:
  - Home page, errors: Performance at least 90, LCP at most 2.5 s, CLS at most 0.1, TBT at most 200 ms. Every page,
    errors: Accessibility, Best Practices and SEO at least 90. Lighthouse keeps the best of the three home runs.
  - Experiment pages: LCP and CLS are warnings only, and their Performance score is not asserted. Lighthouse's headless
    Chromium has no WebGL here, so each experiment page shows its no-3D card, which comes after three.js has loaded
    (LCP 2.9-3.2 s, Performance 88-96 at d81133c). What a real GPU does on those pages is measured by the browser
    tests' frame budgets, not by Lighthouse.
  - The home page's JavaScript budget ("under 60 kB gzip without three.js") is the gzip -9 size of the built files the
    page fetches at its first view, in decimal kB (60,000 bytes; now 57.3 kB). Lighthouse's own transfer sizes include
    the HTTP headers (62.4 kB for the same files), so they are not used for it. Little room is left: a new library on
    the home page would break the budget.
- Logic vs PART 2 (found by the play-through tests; the tests and the app follow the logic, the UI fills the gaps):
  1. exp1: PART 2 says the worst effect decides; the logic adds the scores of all causes, so light + minerals scores 5 (dead) though light alone is "dying". Only the plant's look follows the worst cause.
  2. exp2: PART 2 says the box lifts when a topic is chosen; selectTopic does not touch the box, so the UI calls liftBox.
  3. exp3: the logic never returns 'fixedTemp' and has no function for cage 1's buttons; the UI shows that message itself.
  4. exp4: PART 2 says SỬ DỤNG is done after "MỘT KHOẢNG THỜI GIAN SAU…"; the logic keeps it locked until LẤY VÀO is done (which needs O₂ in), so playing food/water first waits for the O₂ move.
  5. exp7: PART 2 says the magnifier on the pupa brings the time bar to NGÀY 18; applyLens leaves the day at 14, so the UI calls arriveDay(s, 18).
  6. exp8: PART 2 says click the boar, then the sow; the logic accepts either order (kept).
  Smaller: exp5 "Hạt" opens together with "Quả" after fertilisation; exp7 and exp8 show all progress steps done before the sorting step.
- Version choice: prompt says SvelteKit 2, npm latest is 3; used 2.70.4 (listed in lessons.md).
- npm audit (re-checked in 1.9): 3 findings, all in @sveltejs/kit 2.70.4 itself (and its adapter-static and cookie): high GHSA-3r8g-jcqq-3p5j (DoS while parsing form data of a remote-functions `form`), moderate GHSA-6cf5-gc4q-fm3x (private `query.batch` collision), two low ones (enhanced-form redirect; cache-control header in prerendered pages). The only fix is kit 3.x (3.4.1), which the STACK (SvelteKit 2) rules out. None of them can be reached here: the site is fully static on GitHub Pages, with no server, no remote functions, no form actions. Accepted risk; worth a look if the owner allows SvelteKit 3.
- exp6 message keys 'right0'..'right3' map to md.right.sample0..3 (resolver must do this).
- Home page (2.2): three layouts by screen shape. On wide screens the two groups stand left and right of the garden (plants left, animals right, as in the garden) rather than over it, so no card hides a flag; on landscape phones and small windows the garden sits beside the cards; upright screens get a garden band on top. The flags in the poster are clickable (as in the live garden) but hidden from screen readers and the Tab order, since each card already offers the same link.
- Home posters are rendered without the vignette, so their flat backdrop (#edd1b6) matches the page colour; the live home garden (2.3) uses the same setting. Experiments keep the kit's vignette.
- Stage (2.3), quality: tablets count as phones (coarse pointer: the 0.9 MP budget). On the slow tier (software renderers, small devices) and with reduced motion, camera moves are a short fade (160 ms out, 220 ms in) instead of a crane. When only ambient motion is left (an experiment's idle movement, such as an animal breathing; the garden itself has none), the extra samples become a moving average (each new pass weighs at least 1/6): still parts sharpen and moving parts get a short trail, like motion blur, and the loop keeps running while it lasts. Film grain is left out of the samples and added once on top with the kit's formula and seed, so a refined still has the same grain as the moving frame it replaces. The sun's shadow box is fixed to the garden (shadows do not swim when the camera moves).
- Stage (2.3), structure: the kits stay unchanged; src/lib/kit/progressive.ts wraps the kit's stage to add the extra samples. lowpoly.ts gained a flag fold (flags fold down when the camera cranes to a table and rise again on the way home). Each lab table carries a paper plaque on its front edge with the existing words BÀN THÍ NGHIỆM (experiments 1 and 3) or BÀN QUAN SÁT (the others), below the top so nothing on the table hides it.
- Stage (2.3), test and support hooks: `?tier=computer|phone|slow` in any URL forces a quality tier (kept in production: a teacher can force `slow` on a struggling machine, or `computer` on a fast one that was misjudged); the stage element carries data-stage-status/-renderer/-tier/-size/-still; `window.__forceLiveGarden = true` before load makes the home page start its live garden even on a software renderer (tests only); in development `window.__stage` is the stage host (removed when that stage is destroyed, since 2.5). Since 2.5 a forced tier also stays as it is: slow frames never lower it.
- Stage (2.3), loading: the stage is reported ready only after the GPU has finished its first frames (a WebGL fence), because many drivers compile shaders for real at the first draw; on SwiftShader this moved a 1.6-1.9 s freeze from the first crane frame to behind the loading card.
- Home live garden (2.3): the home page and the experiment page each build their own stage (the garden's geometry is reused for the visit). One stage that stays alive across the two pages would make the crane from the home page itself possible; not done (more state to keep right), a possible later improvement.
- Lab screen (2.4), drop zones: while a card is picked or dragged, every place where it could physically go lights up (for a tool, the table too), not only the right one, so the zones never give the answer away and a keyboard user can make the same wrong moves as a mouse user. A click on empty table while a card is picked cancels the pick.
- Lab screen (2.4), layout: the pause button sits over the 3D view (bottom middle) during a fast-forward. On phones the closed bottom sheet shows only the task line; the controls (temperature, start) are in the open sheet (the phone mock-up showed them in the closed sheet; there was no room without covering the pots). The top bar shows the experiment's title; when it does not fit (upright screens, wide screens under 30rem tall) it shows "THÍ NGHIỆM n". The page title stays the shared one. Progress is a list under the top bar on wide screens, a compact "Bước 2/4: …" line elsewhere that opens the list. Tab order follows the page: top bar, tray, 3D zones, pause, panel (on phones the tray strip is drawn below the 3D view but comes before it in the Tab order).
- Lab screen (2.4), messages: toasts hide while a card is picked or dragged, so they never cover a zone; the last message also stays in the side panel. A drop the logic accepts without a message (for example a pot on the table) shows nothing, but screen readers hear "Đã đặt {0} vào {1}." (new text). Tool animations play one after another; a card's tick appears when its animation ends; the start button waits for them.
- Lab screen (2.4), labels: the pot zones show "Chậu A" / "Chậu B" (md.info.head, existing words); their accessible names are the full placards. The help text says "từ khay bên trái" (APPENDIX B); on phones the tray is a strip below the 3D view, so this is not quite right there (kept as written; an owner choice).
- Lab screen (2.4), reset: LÀM LẠI THÍ NGHIỆM keeps the 3D objects (built once) and puts them back; the leftover count check (geometries, textures, listeners, timers after two resets) is task 2.5. (Changed in 2.5: reset builds them again from nothing, see below.)
- Sound (2.5): one SOUND kit on one AudioContext for the whole visit. The kit is unchanged; it gets the context through a wrapper (a Proxy) that notes every sound source and who started it (the bed or a lab), so a reset or leaving stops exactly those. A stop dips the sound to nothing over 40 ms instead of cutting it (no click).
- Sound (2.5): the garden bed plays only while an experiment is open; the home page is silent. The context is made at the first click or key on an experiment page (browsers block sound before that), or at once when the visit already had one. A hidden tab, the sound button and the way home fade out and let the context sleep.
- Sound (2.5): a step that opens plays 'step' 0.75 s after the move that opened it; the last step (the end of the experiment) plays 'finish' instead. Experiment 1's days go by with a page sound at each day and soft ticks between. A temperature button held down repeats (every 90 ms after 0.4 s) with a click per degree, and stops with one 'wrong' at its limit.
- Reset (2.5): LÀM LẠI THÍ NGHIỆM builds the experiment's 3D objects again from nothing (the old ones are freed on the GPU after the next frame), so no state of the run before can survive in them; the leftover test compares the counts with a fresh start.
- Kept for the whole visit on purpose (2.5): the garden's geometry, the lab table's geometry and its two plaque textures, Svelte's delegated event handlers (one per event type, on the document and the app root) and the one AudioContext. The leftover test allows exactly these.
- Test hooks (2.5): window.__labHooks and window.__audioStats exist only when window.__testHooks is set before the page loads (the Playwright tests do this); production pages expose nothing.
- PWA (2.6), config: svelte.config.js is removed. The SvelteKit config (adapter, paths, prerender) now lives in vite.config.ts inside withPwa, the plugin's documented way. magicast 0.5.5 is a new devDependency (an optional peer of @vite-pwa/sveltekit that its build step imports).
- PWA (2.6), pages: the experiment pages are now prerendered shells (still no server rendering), so GitHub Pages answers a deep link with 200 instead of going through 404.html.
- PWA (2.6), unknown addresses: no navigation fallback in the service worker and 404.html is not precached. Online, GitHub Pages shows 404.html as before; offline, an unknown address fails like any page that was never visited.
- PWA (2.6), updates: prompt mode. The update card stays until answered. ĐỂ SAU keeps the running version until the next visit with all tabs closed, or until another tab presses CẬP NHẬT. A page that did not ask is never reloaded, but its next navigation is a full page load. New versions are looked for at each load and every hour while the page is visible and online.
- PWA (2.6), the ready card shows once, at the first visit (so also in every Lighthouse run, which starts with an empty cache). It closes itself after 12 s. Placement: bottom-left on the home page; with the toasts on an experiment page.
- PWA (2.6), icons: my own design (a seedling in a clay pot on a low-poly meadow under a warm sky, rounded square; a full-bleed maskable variant). Regenerate with `node tools/icons.mjs`.
- PWA (2.6): no new texts; all come from SHARED (pwa.offlineReady, pwa.update, pwa.updateNow, pwa.later, buttons.close).
- Deployment (2.7), needed once: in the repository settings, Pages > Build and deployment > Source: GitHub Actions. I changed no setting (the prompt forbids it), and the workflow cannot turn Pages on with its own token. After that every push to main deploys.
- Deployment (2.7), nothing pushed: this repository has no remote. The base-path checks ran locally with /phong-thi-nghiem-san-vuon (an assumed repository name). The workflow takes the real base from configure-pages, so any repository name works, and so does a user site or a custom domain (empty base).
- Deployment (2.7), the workflow runs svelte-check and the unit tests before it builds, so a commit that fails them is not published. The browser tests stay local (npm run verify): they take minutes and need the software GPU. Node 24 in the workflow, as used here.
- Error page (2.7): one page for every unknown address and for an experiment number the site does not have, with the way home. New text "Không có trang này."; "Không có thí nghiệm này." (listed before) now lives in SHARED. Offline, an unknown address still fails like any page never visited (2.6).
- Experiment 1 (2.8), the roots: the spec allows a cut-away pot or see-through soil; I chose the cut-away. After the 14 days the front half of each pot (and of its soil) falls open toward the student, and the roots are drawn on the cut face. The cut face is lit a little from inside, or the roots would sit in the pot's own shadow. The half pots are 12-sided (low-poly).
- Experiment 1 (2.8), the results table: one row was added, "Chiều cao" (app.heightNow; A always 25 cm, B from evaluate). The spec asks for the heights in the results but gives no place for them. Pot B's temperature cell reads "N °C", plus " – Thích hợp" (md.compare.tempA) when it is ideal; otherwise it is marked as lacking (coral, bold, like "Không có").
- Experiment 1 (2.8), the "Quan sát chậu B" card, assembled from existing texts:
  - Healthy: the headings "Thân – Lá" (md.areas.stem + md.areas.leaf) and "Rễ" over md.healthy's lines. The title md.healthy.title ("CHẬU A – ĐỦ 5 YẾU TỐ") is left out, because the card is about pot B.
  - One temperature cause: "Nhiệt độ: <range>" as the heading.
  - Several causes: each cause's md.obs title (or "Nhiệt độ: <range>"), then "Kết quả: " with app.comboDead or app.comboWeak.
  - The scene description for screen readers ends with "Chiều cao: Chậu A … 25 cm, Chậu B … N cm." (placards and app.heightNow).
- Experiment 1 (2.8), looks:
  - Pot A's soil is moist all along (it is watered).
  - Soggy soil is grey-brown, with a grey wet band in the lower half of the cut face and puddles on top.
  - The black bin's front wall is a dark see-through pane, so the plant can still be watched dimly inside (fully black hid it for the whole run).
  - The heat shimmer stands still under reduced motion.
  - The flags fold when the pots open; pot B's flag folds as a bin comes down over it.
- Experiment 1 (2.8), phones held upright: when BẮT ĐẦU THÍ NGHIỆM is pressed, the bottom sheet closes by itself, so the 14 days can be watched, and the focus goes to the sheet's handle. The results are then read by opening the sheet again.
- Phones (2.8, all experiments): only the newest toast shows on phones held upright or sideways, where the screen is short. Before, held sideways, three toasts could stack over the pots. All of them are still announced, and the last one stays in the side panel. The day caption's size is capped by the screen height.
- Zone names and hotspot tips (2.8, all experiments): a label near the edge of the 3D view slides sideways to stay whole on screen (found at 320 px, WCAG reflow), instead of being centred on its spot.
- HUONG-DAN.txt (2.8): my own wording, in plain Vietnamese for teachers: a general part (browsers, offline, the buttons, mouse/touch/keyboard, the bottom sheet, reset, accessibility) and Experiment 1 (aim, steps, suggested classroom scenarios, notes). It says the temperature bands follow the specification on purpose. Worth a read by a teacher.
- Measurements (2.9), the GPU: the only real GPU this machine reaches is through WSLg (Mesa's d3d12 driver turns OpenGL into Direct3D 12). Its shader compiles are slow, and the frame rates may differ from native Windows Chrome (ANGLE on Direct3D 11) or a phone. Worth measuring once on a school computer and a mid-range phone.
- Loading (2.9), long tasks before the stage is ready, measured on that GPU (kept: they are behind the loading card, and the experiment budgets cover interaction):
  - Svelte's hydration: 278 ms.
  - Building the world: about 0.9 s.
  - Shader compile and first draws: about 1.2 s, mostly a WSL d3d12 cost.
- Home page (2.9): on a GPU the live garden loads after the first view. On this machine its compile makes one 1.3 s task, so a click on a card during it waits. Lighthouse in the headless setup never sees it (a software renderer keeps the poster); headed on the GPU, home scores Performance 70 (TBT 6.6 s). Options if school computers show it:
  - start the live garden later (for example after a few quiet seconds);
  - build the world in a Web Worker (comlink, listed in the spec);
  - keep the poster.
- Loading (2.9), the warm-up: each thing an experiment shows later is drawn once while loading (a few per frame), so its first real appearance does not freeze the page (110 ms before). With more hidden things (experiments 5 to 8) the loading card stays a little longer.
- Sound (2.9): the SOUND kit is built just after the frame that answers the first click on an experiment page. So the first sound of a visit comes about 50 ms after its click; every later sound is immediate.
- SwiftShader (2.9): on a software renderer Experiment 1 runs at 13–42 fps (below 30 fps on arrival and during the days) even on the slow tier (1 sample, small render size). There is one 283 ms rebuild when the quality steps down. Expected for a software renderer; the spec treats such machines as slow.
- Experiment pages without WebGL (2.9): the no-3D card appears only after three.js has loaded and the context has failed (LCP 2.8 s in Lighthouse). A WebGL check before loading three.js would show it sooner; not done (a rare path).
- Experiment pages, meta description (2.9): built from existing texts: card title (card subtitle), then the home page's note ("Kéo – thả dụng cụ, …"). A proper description per experiment is the owner's choice.
- Upright phones (2.9, all experiments): the picked-card note shows only the card's name and Bỏ chọn, in one row. The full sentence "Đã chọn {0}. Hãy chọn nơi đặt." is read by screen readers and announced when the card is picked. The longer note hid the table's zone at 320 px with text spacing.
- Zone names (2.9, all experiments): a zone's name is no longer always at its top edge. It goes where it covers nothing: the top edge, the bottom edge, inside the zone, or just outside it, slid sideways if needed.
- Git (2.9): the owner's edits to docs/PROMPT.md (the GIT OVERRIDE), run-agent.sh and .gitignore are left uncommitted on purpose. Every commit leaves them out. Nothing is pushed: there is no remote, and none was made.
- run-agent.sh (session 6): restarting the script leaves the old agent running. `timeout` puts copilot in its own process group, so Ctrl+C (or closing the terminal) stops the script but not the agent. At 01:14 three agents were working on the same files at once. I stopped the idle orphan (PID 341051) and let session 5 finish (it ended by itself at 01:31). Possible fixes (I did not touch the script): `timeout --foreground`, or a `trap 'kill -- -$child_pgid' EXIT INT TERM` around the agent, or a lock file checked at the start. Before restarting the script, check `pgrep -af copilot`.
- Experiment 2 (3.2), choices made by the builder (kept):
  - Night and sun around the leaf close-up: its own see-through shade and a sun/moon model; the garden's lights are untouched.
  - The two molecules inside the leaf appear only after the first move of a process (the leaf "makes" them), so the second move cannot come first. A gas move the logic answers with nothing (dropped where it came from, or outside every zone) repeats the task sentence; the watering can or the bag used again after its part → app.alreadyDone.
  - After both gas processes the camera glides back to the table 1.4 s after the last move. TƯƠNG TÁC TỔNG HỢP shows all flows at once, captioned with md.flows.soilFlow. md.wm has no minerals sentence: the minerals card shows md.wm.mineralsMark only.
  - Upright phones: the bottom sheet closes itself when a topic or TƯƠNG TÁC TỔNG HỢP is chosen (as Experiment 1 does at its start).
  - While molecules are on screen the toasts let the pointer through (their close button does not), and the leaf view is framed a little higher. Done inside exp2 only: the shared toasts stay put while the pointer is on them (WCAG timing), so a site-wide pass-through would break that.
  - New texts (exp2/texts.ts): "MÔI TRƯỜNG" (zone: the air around the leaf), "PHÂN BÓN" (the word on the fertiliser bag), "Cất kính phóng đại" (the close-up's button), "Các phân tử khí quanh lá" (the molecules' group, for screen readers).
  - After the review: a box dropped on the plant while a topic or a close-up is open lifts itself at once and says app.boxLifted ("Đã nhấc hộp trong suốt ra."; refusing the drop would have needed the logic's boxOff text, which says the opposite); this covers the close-ups but not TƯƠNG TÁC TỔNG HỢP. The synthesis button is renamed XEM LẠI TƯƠNG TÁC TỔNG HỢP at its first press, as the spec says, and has no "pressed" state. Each molecule button names its place ("…, LÁ CÂY" or "…, MÔI TRƯỜNG") so no two share a name; the locked topic buttons say why (md.msg.potOff).
- Experiment 3 (3.3), choices made by the builder (kept):
  - Tray icons are its own SVG drawings: TEXT.app.icons (emoji) is never shown (no emojis anywhere).
  - Cage 2 starts at 37 °C (the logic's DEFAULT_TEMP), the "warm" band (36–39 °C, "sống nhưng hoạt động không bình thường"), while cage 1 is shown at 37 °C and healthy (md.compare.temp1; its outcome is computed at 33 °C). So a student who adds everything and leaves 37 °C gets "không bình thường" beside a healthy cage 1 at the same number. Kept as the spec and logic say; HUONG-DAN.txt tells teachers to have cage 2 set to 32–35 °C.
  - Nothing at all in cage 2 adds up to "dead"; shown gently (the chick lies down, eyes shut, pale feathers; no weight, "—"). The scores per missing factor are the logic's (LEVEL_OF), kept: light alone gives "abnormal", food alone "weak", water or O₂ alone "dying".
  - A chick's information opens from the chick in its cage, and from its tray card once placed. Before that a click on the card picks it up. An info button on tray cards would need the shared tray (owner's choice; not done).
  - No 3D placards on the cages: green and orange rims, the tray icons and the panel say which is which; the zones carry md.placard[1|2] for screen readers.
  - The start confirmation is the shared Dialog inside the panel (HỦY first and focused); Escape closes only it. The chicks move for 8 s after anything happens, then rest, so the picture can stand still (none of it under reduced motion).
  - No new texts: every sentence comes from TEXT.exp3.
  - After the review (f18552a): once the results are in, a chick's information ends with Cân nặng and Kết quả (the comparison table's own texts); the cage without light is clearly darker (dusky glass). Kept: chick B makes no sound when its information is opened on day 1, even when it will die (neither PART 2 nor the logic asks for one; the day cues give it its calls).
- Experiment 4 (3.4), choices made by the builder (kept):
  - The rat must be on the table first (md.msg.mouseFirst; off the table: md.msg.mouseOff). During the automatic parts every drop answers app.busy; a used tool dropped again: app.alreadyDone.
  - Gas view: the camera goes low and to the side, the rat turns side-on and see-through (airway and two lungs; stomach and bladder as simple shapes, no intestine, as PART 2 asks). VỀ BÀN QUAN SÁT mid-topic turns it back; choosing the topic again resumes.
  - The logic's o2Wrong message can never show (the only O₂ is in the air, and air → air is silent). Kept: the logic is read-only.
  - The finish: "THÍ NGHIỆM HOÀN THÀNH!" as a caption, the rat hops, six streams of beads for 9 s. XEM LẠI TƯƠNG TÁC replays O₂, CO₂, nước, thức ăn, chất cặn bã, nước tiểu, 3.6 s each with its sentence (md.right.*.text) in a bubble; DỪNG / TIẾP TỤC / XEM LẠI sit under the 3D view.
  - Upright phones: the sheet does not close when a topic is chosen (a frame helper lab.closeSheet() that also moves the focus would allow it). The rat looks small in the gas view at 390x844; a closer shot there needs per-shape framing in the shared rig.
  - New texts (exp4/texts.ts): "Môi trường", "Cạnh chuột" (zones), "{0} trong không khí", "{0} trong phổi" (molecule buttons, for screen readers), "Cất kính phóng đại".
  - After the review (a7cacf1): the six finish streams are a long part, so the frame's TẠM DỪNG / TIẾP TỤC holds them (WCAG 2.2.2); on upright phones the frame therefore closes the sheet as they start (its rule for parts meant to be watched). PHỔI shows in the lens whenever the rat is see-through. The stream labels are 1rem and move apart so none covers another or the frame's buttons.
- Frame, between batches 1 and 2 (16df1c4, 83473eb): when the frame's TẠM DỪNG disappears while it has the focus, the focus goes to the task line in the side panel (or to the sheet's handle when the sheet is closed); an experiment that moves the focus to its results later still does, because the task line counts as a resting place (`focusIsFree()` in core/drag.ts). Overlays now receive `covers()`; Experiments 2 and 4 still read the frame's class names to keep their labels clear and can switch in task 3.9. After a resize rebuilds the stage, the labels and buttons over the 3D view now move with the first frame of the new stage (before, they kept their old places until something moved; Experiment 2's molecule buttons sat off the screen).
- Experiment 5 (3.5), choices made by the builder (kept):
  - The flower is cut lengthwise. During the pollination its front half closes again (the cone of anthers hides the style): the anther has a halo and the stigma a ring, and the style is no drop place then.
  - No close-up per part (replaced in session 7, see the last item of this list): the whole upright flower stayed in view while the eight dots were looked at (a close-up per part made the labels jump and covered the dots).
  - The arrow BẦU NHỤY → QUẢ holds 2.4 s, then the plant comes. At the meeting of the cells the two hold about 2 s, then the flash and THỤ TINH ĐÃ XẢY RA (a 4 s caption). The male cell waits at the tube's mouth inside the ovule until it is dragged.
  - A tube let go away from the style keeps its last good length (short of the ovary) and says md.msg.tubeWrong. A tap on the tube's tip picks it like a tray card; a press that moves pulls it.
  - The magnifiers over the fruit and the plate are rims only; the plate's labels (thịt quả, dịch quả, hạt) sit outside the rim with leader lines. The time card (Ngày 0…30) is under the 3D view.
  - XEM KẾT QUẢ ends the experiment (the results open in the panel). CÂY CON stays locked in the steps, as the spec says (the play ends with the seeds).
  - A tomato has many ovules; the model shows 8 on the cut face. NOÃN's description "Là phần nằm bên trong bầu nhụy." only says where it is (the student sees what it becomes, a seed, at day 14).
  - New texts (exp5/texts.ts): "Cất kính lúp", "Cánh hoa" (a drop place of the stick), "Noãn {0}" (the ovules as keyboard places), "Đầu ống phấn", "bộ phận tiếp theo"; the part descriptions "Là cơ quan sinh sản đực của hoa, gồm chỉ nhị và bao phấn." (NHỊ), "Là phần dài, mảnh, nâng đỡ bao phấn." (CHỈ NHỊ), "Là cơ quan sinh sản cái của hoa, gồm đầu nhụy, vòi nhụy và bầu nhụy." (NHỤY), "Là phần nằm bên trong bầu nhụy." (NOÃN); "Hãy thực hiện thụ phấn và thụ tinh trước nhé." (the time-lapse still locked); the next-step hints "Bấm BẮT ĐẦU QUAN SÁT SỰ TẠO QUẢ VÀ HẠT để xem bầu nhụy và noãn thay đổi.", "Bấm TIẾP TỤC TUA NHANH.", "Bấm XEM KẾT QUẢ."; "cây cà chua trong chậu", "quả cà chua cắt đôi trên đĩa" (the scene's description).
  - After the review (57b1432): the plant has roots, seen in its pot cut lengthwise, and two red and three green fruits (spec step 8); the flower let go over the grass gets app.flowerOff (before, the table's place covered the whole view); at the collect the flower shakes and three grains fall; the next dot and a blinking label blink 4 times, then stay (WCAG 2.2.2); the scene's description says what the picture shows at each stage (new texts "Nhãn trên hình: {0}.", "{0} và {1} được tô sáng.", "Quả còn xanh.", "Quả đã chín đỏ.", "Chậu cắt dọc cho thấy rễ cây trong đất."); the plate's rim and names are not drawn while the bottom sheet covers the plate; the big seed is flat and pale; on a short screen (under 30rem high, a phone held sideways) the THỜI GIAN card shows only the day reached, on one row beside its button (the other days stay for screen readers), and the plant is framed above it (before, the card and the button covered the plant and the plate at 844x390). The camera close to each clicked part (spec step 4) was BLOCKED after 3 tries then (every lean put names outside the free area at 844x390 or under the toast); done in session 7, next item.
  - Session 7 (4131b86): the camera close to each clicked part (spec step 4). It frames a box holding the part's dot, the end of its line and the next dot (the whole ovary for BẦU NHỤY and NOÃN), fitted with `Framing.rect` into the free part of the stage that the overlay measures (the frame's covers, the 0.75rem gaps, a picked card's note and the toasts' band left out, plus room for the widest name on its side). It glides again when that room changes by more than 4 px (the sheet opened or closed, the screen turned). Zoom against the whole flower (lit line length): 1.35-2.04x at 1280x720, 1.28-2.71x at 390x844, 1.05-1.58x at 844x390. To review:
    - On a phone held sideways the close-up is weak (CHỈ NHỊ 1.05x, the others 1.2-1.6x): the free part is 364 x 185 px and the next dot must stay in it.
    - A right dot click dismisses the older toasts (two at most on a larger screen, one on a phone), so a third toast cannot cover the next dot; the panel keeps every part's text. A toast from elsewhere (two locked-button presses in a row) can still stack over the picture for a few seconds.
    - On an upright phone with the sheet open, the room can be under 48 px; the camera then keeps the whole flower until the sheet closes.
    - Request for the frame: toasts are not among the covers. A `Framing.rect` that leaves the toasts' place out would help every experiment; Experiment 5 estimates the toast height itself from the same CSS numbers.
- Experiment 6 (3.6), choices made by the builder (kept):
  - Tray order: the 4 pots, the 4 samples, the watering can, the magnifier (the spec lists the samples first; placing the pots comes first). No soil card: the spec says the pots are already filled with soil, so md.tools.soil and app.soilHave are unused.
  - The watering can slides from pot to pot and pours (2.2 s) instead of flying back to the tray after each pot.
  - The samples and plants are drawn a little bigger as they grow, so they read at 390 px wide. The places' visible names over the 3D view are the pot numbers "1"…"4" (printed big on the paper pads); their accessible names are the full place and pot names.
  - Spoken messages of a moment (the sprouting at day 2, the sentences made at NGÀY 14) come 0.7 s after the picture, so the caption and the toast do not arrive together.
  - At NGÀY 14 a picked setup card is put down (its tray is gone); a setup card that had the focus hands it to the first class card.
  - THỜI GIAN card: the logic's dayStates keeps NGÀY 14 'active' to the end, so two chips were current during the growing up; the panel shows NGÀY 14 done once the growing up has begun (the logic is unchanged).
  - The start button stays in the panel while locked (aria-disabled, its reason by aria-describedby; a click shows the reason as a toast), so it can be found before it opens.
  - Doubtful (kept as written): md.result.diagram's row 4 says "CÂY CON" where the other rows say "CÂY … CON" ("CÂY THUỐC BỎNG CON" was probably meant); 14 days is quick for sweet potato slips and potato sprouts (usually 2-4 weeks), the spec's timeline.
  - New texts (exp6/texts.ts): "Cất kính phóng đại", "Nhìn gần {0}" (a pot's button over the 3D view), "Cây ở {0}" (a plant as a drop place of the class cards), "Nút này mở khi có ít nhất 1 chậu đã có vật mẫu và đã được tưới nước." (why the start is locked), "{0} có {1}" and "đã tưới nước" (the scene's description).
  - After the review (52ea3bf): the focus goes to the first class card when NGÀY 14 removes what had it (a picked magnifier or pot, a place, the close-up's button); the close-up's button names its chip ("Cất kính phóng đại: {0}", WCAG 2.5.3, Label in Name); the chip keeps clear of the frame's buttons and of the time card; the close-up closes by itself at NGÀY 14; the scene description names an open close-up, the stage, the cards placed and the end tags; the sentences made at NGÀY 14 are a toast only (the panel's card CÂY CON ĐÃ HÌNH THÀNH keeps them, so they are no longer shown twice); the places' names start with their number ("1: CHẬU 1 – HẠT ĐẬU XANH"). To review: the end flags and the words on the marker cards in the 3D view are decorative (the same words are in the panel's comparison and the class cards) and drawn bigger, but on phones their letters are still about 8 px high; HTML tags over the view would make them readable there.
- Experiment 7 (3.7), choices made by the builder (kept):
  - The first placing of both butterflies offers one place, KHU VỰC QUAN SÁT (as the task line says); a drop on the leaf, which lies inside it, still counts. The leaf is a place of its own for the female after ▶ TIẾP TỤC (to lay) and for the magnifier.
  - A wrong drop of the male (not near her) sends him back (1.1 s); a drop meanwhile is answered app.busy.
  - Day 18 is reached by the lens on the pupa or by the 3D cut, whichever comes first; ĐÃ QUAN SÁT BÊN TRONG NHỘNG is set when the cut has been shown. ▶ TUA NHANH THỜI GIAN VŨ HÓA stays locked (md.msg.locked) until then. The four parts inside the pupa are hotspots with tags; they are not needed to go on.
  - The ruler is put away by a click on its reading, or by itself when the caterpillar sets off for the branch.
  - No ambient motion (the wings at rest stay open at a constant angle), so the picture can rest between events.
  - At the sorting the tray holds the four stage cards instead of the tools, mixed; the first card takes the focus when the sorting opens.
  - md.finish.chain and md.finish.conclusionLast are not shown (the 10-box diagram and the two conclusion paragraphs say the same).
  - Facts drawn by choice: the mating is tail to tail (as real butterflies mate; the pair face each other as he arrives, then turn); only one caterpillar hatches from the cluster (the others are empty shells); the eggs are laid under the leaf (md.right.laid says so). The caterpillar's lengths (3-42 mm) and days are the logic file's own numbers, plausible for a swallowtail.
  - New texts (exp7/texts.ts): the places "Chiếc lá lớn", "Gần bướm cái", "Gần sâu non", "Cụm trứng", "Nhộng dưới cành"; "Bướm đực trên cành" (a button over the 3D view); "Cất kính lúp: {0}" (the close-up's button, with its chip's text); "Sâu non dài {0} mm." and "{0} mm" (the ruler); "Sau đó bấm {0}."; "{0}: {1}" (a sorting slot, e.g. "VỊ TRÍ 1: TRỨNG"); for the scene's description "góc vườn có cây với chiếc lá lớn, cành cây và bông hoa hồng", "vỏ trứng", "vỏ nhộng".
  - After the review (3b0240c): the focus goes back to the lens card when the lab puts the magnifier away by itself (the walk to the branch); the close-up's button names its chip (WCAG 2.5.3, Label in Name); the fertilization card and the cut have a framing per screen shape (wide, low, upright) with their tags inside the card or beside the pupa, clear of the frame's buttons; while the ruler lies along the caterpillar its reading follows each moult and the new length is said.
- Frame, at the merge 3.B2 (83ec759):
  - The top bar now shows the content's title prefix: "THÍ NGHIỆM N: " + md.title (app.titlePrefix of experiments 2-8; Experiment 1's md.title already starts with it). Before, experiments 2-8 showed md.title alone. At 1280x720 only Experiment 5's title takes two lines (the top bar 61 → 67 px high); at 1024x768 also Experiments 6 and 7, at 800x600 also 3. Phones and 200 % zoom show "THÍ NGHIỆM N" as before.
  - The picked-card note is the one-row chip (the card's name and Bỏ chọn) on every phone, upright or held sideways (before: upright only). Held sideways at 844x390 the full sentence covered Experiment 5's stigma (its builder's request).
  - HUONG-DAN.txt: sections 5-7 added (my wording from the builders' notes, each hint checked against the logic); the dashed lines under the titles of sections 2 and 4 were 2 characters short (fixed).
  - Not changed (asked by Experiment 5's reviewer and Experiment 8's builder): a toast over the 3D view can cover a place for its few seconds (Experiment 5's lower dots at 844x390; Experiment 8's dish after two quick wrong drops at 1280x720). The toasts are in neither covers() nor the camera's free area. Kept because a toast stays while the pointer is on it (time to read it; the same message also stays in the side panel) and closes with its ×; letting presses through a toast would lose that hold, and moving the labels or the camera whenever a toast comes would make the picture jump. If the owner prefers: (a) presses pass through a toast except on its ×, (b) the toasts in covers().
  - Not changed (noted by Experiment 7's reviewer): DropZones shows a place's name above it while the mouse is over it; at 844x390 that hover name can lie partly under the tray (Experiment 7's dots inside the pupa). It goes when the mouse leaves, and the experiment's own tag names the part.
- Experiment 8 (3.8), choices made by the builder (kept):
  - Boar and sow differ at a glance: the boar darker, with small tusks and a crest of bristles; the sow pinker with a row of teats (also in the tray icons). The tusks are small (domestic boars' tusks are often trimmed): they are there to tell the boar from the sow, not as a fact to learn.
  - A short tap on a pig's tray card opens its information only once the pig is on the table; before that a tap picks the card to place it (the spec's two uses of the tap would clash otherwise).
  - The dish of the cells is drawn big, with its two cells large and their buttons apart so neither hides the other on a phone. A drag of the sperm or the egg from the dish names the cell, as a click does, so a child who never clicks still ends the phase. The inside view's purple backdrop casts and takes no shadow (a dark smudge looked like a stain).
  - The piglets are drawn at their age's size: the newborn about 0.44 of the sow, growing; the three compared are relative only ("Kích thước: nhỏ / vừa / lớn"; APPENDIX B gives no weights). The embryo and fetus are stylised (a curl that grows a head, legs, ears and tail); the marks' days follow APPENDIX B.
  - The sorting's eight cards come shuffled in one fixed order (no card on its own place), the same for every class.
  - Focus: ▶ BẮT ĐẦU QUAN SÁT hands it to the left pig; the dish's first cell takes it when the dish comes, the first of the ten sperm when they come; ▶ TIẾP TỤC gives it to the magnifier card at the zygote, to a time bar's slider, to the first sorting card; when a time bar leaves, the focus goes to the first piglet. After a keyboard drop that ends a phase, ▶ TIẾP TỤC takes the focus when it comes, unless the student has moved it.
  - The magnifier's close button is named with what it shows ("Cất kính phóng đại: HỢP TỬ", WCAG 2.5.3). The slider's arrows go mark to mark from where the picture is. On a short screen (a phone held sideways, 200 % zoom) the time bar's title is hidden (it still names the group for screen readers) and its marks sit in one row; the slider keeps 44 px.
  - Labels over the 3D view stay inside it, move to the nearest free place clear of the frame's boxes and of each other, and are hidden when there is none (the panel's list still names them). A hotspot's own tip is hidden where its tag shows.
  - The sperm swim (tails waving, a slight drift and turn) for 4.5 s after the dish or the ten come into sight and after each click, then lie still (WCAG 2.2.2: under 5 s); none with reduced motion.
  - Review finding 5, kept as built: ▶ TIẾP TỤC and ▶ THEO DÕI HỢP TỬ PHÁT TRIỂN sit under the 3D view (the frame's Controls), where the spec puts them in the side panel under the stage's name (spec lines 391, 399). The panel is a shared frame file, the buttons sit next to the view they act on, and the focus hand-over to them works; HUONG-DAN.txt says where they are. Moving them is a Panel.svelte change if the owner prefers the spec's place.
  - On a short or an upright screen, while a time bar shows, the views take in room below the object (the frame's Controls are not among the camera's occluders), so the embryo, the fetus and the growing pig stand above the bar; on an upright phone the three compared piglets also stand higher, above the toast.
  - New texts (exp8/texts.ts, T8): "Con heo bên trái", "Con heo bên phải" (the pigs before they are named); "Heo đực trên bàn", "Heo cái trên bàn", "Heo mẹ trên bàn", "Heo con trên bàn"; "Các tinh trùng", "Tế bào trứng", "Tinh trùng trong đĩa", "Trứng trong đĩa", "Tinh trùng ở khu vực heo đực", "Trứng ở khu vực heo cái"; "Một tinh trùng", "Gần trứng", "Trứng lớn"; "Hợp tử", "Phôi đang phát triển", "Thai trong bụng mẹ"; "Cất kính phóng đại: {0}", "HỢP TỬ", "THAI" (the close-up); for the scene's description "đĩa kính có tinh trùng và trứng", "khung nhìn bên trong cơ thể heo mẹ", "thai trong bọc màu hồng", "ba heo con xếp cạnh nhau", "tám ô xếp thẻ", "hợp tử", "các tinh trùng", "heo con"; formats "{0} ({1})", "Bấm {0}.", "{0}: {1}", "{0} {1}", "Kích thước: {0}" with "nhỏ", "vừa", "lớn".
  - After the review (64ab4a1, findings 1-4 and 6-8): see "BATCH 3 RESUME PLAN" at 18:50. To review: the three compared piglets still look small on an upright phone (390x844): the width binds, and bigger needs them closer together (CMP_AT in scene.ts), which crowds their tags. From the keyboard at 844x390 the focus ring of a hotspot can cross a neighbouring tag (the fetus's parts; the compared piglets), which stays readable.
  - Requests for shared files, not done (as at 3.B2, for the owner): (a) toasts that let presses through except on their ×, or toasts in covers(): at 844x390 the long sentence after the third piglet (about 9 s) covers the three piglets, and two quick wrong drops stack toasts over the dish at 1280x720 (Experiment 5 asked the same, see above); (b) the frame's Controls (time bar, ▶ TIẾP TỤC) counted among the camera's occluders at the bottom (Experiment 8 works around it with room below); (c) a way for an experiment to tell DropZones where the focus goes after a keyboard drop whose thing is gone (worked around in Experiment 8's Controls).
- Open across experiments at the end of batch 3 (asked by the batch-1 builders and reviewers, not done; frame changes the owner may want): an info button on tray cards (Experiment 3: a card's information now opens from the placed animal); Experiments 2 and 4 keeping their labels clear with `covers()` instead of reading the frame's class names; a `lab.closeSheet()` helper that also moves the focus (Experiment 4's topics on an upright phone); a 'confirm' kind of the frame's dialogs (Experiment 3 closes its own start confirmation on Escape); toasts that let the pointer through on every experiment (Experiment 2 does it for its molecules only).
### Storyboard (task 1.8): facts I assumed

- Scale: each experiment is a tabletop model at its own scale (table 2.6 x 1.5 units). Exp1: 1 unit ≈ 50 cm, so the 12 cm bean plant (FX.air) is 0.24 units tall and the 25 cm plant 0.5.
- Exp1: a 15-day mung bean plant is drawn with 5 oval single leaves spiralling up a thin stem (no trifoliate leaves yet); at 25 cm it has about 10 leaves.
- Exp1: pot B starts with dry, lighter soil (it has no water); watering turns it dark.
- Exp1: the bins (black or clear) lift off by themselves when the results show, so pot B and its roots can be seen; during the run the plant inside the black bin is seen dimly (the bin is drawn slightly open toward the camera).
- Exp1, exp2: roots are shown with a half cut-away pot (front half removed) and the roots drawn on the soil section.
- Exp1: the placards "CHẬU A – ĐỐI CHỨNG" / "CHẬU B – THÍ NGHIỆM" are shown as small paper flags "A ĐỐI CHỨNG" / "B THÍ NGHIỆM" stuck in the soil, with the full text in the HTML (pot names on drop zones and in the info table).
- Exp2: the plant is a generic upright leafy plant (no species), 8 oval leaves.
- Exp3: the cages have glass walls on a coloured frame (green for cage 1, orange for cage 2) and wood-shaving bedding; the lid is a flat panel in the frame colour. Cage 1 keeps its lamp inside on the left.
- Exp3: a weak chick is shown fluffed, huddled and paler; a chick that does not survive lies down with closed eyes (two short lines) and paler colours.
- Exp4: the rat's anatomy in the see-through view is simplified: nose → one airway (trachea) → two bronchi → two lungs; stomach and bladder are simple shapes.
- Exp5: the tomato flower is a big teaching model on a wooden base: 5 green sepals, 5 pointed yellow petals bent back, 5 anthers joined into a cone with narrow gaps (so the style shows between them), green ovary with 8 ovules.
- Exp5: in the pollen-tube step the three front anthers also fade to a ghost so the style and the tube inside the cone can be seen; in the observation step (cut view) the stamens stay whole as the spec says.
- Exp8: the "inside the body" scenes (cells, embryo) are a separate small set with a soft purple backdrop, reached by a fade through the haze colour; it hangs above the table so the table is never in frame.
- Exp5: the fruit cut shows 4 jelly chambers; the seeds sit in the jelly.
- Exp6: samples sit on the soil surface (the potato and the sweet potato half buried); each pot is on a numbered paper pad (its labelled place).
- Exp7: the butterfly species is not named: drawn as a soft orange butterfly with dark wing edges and a cream band on the forewings; the new adult looks like the male.
- Exp7: the eggs are laid as a cluster of 14 small pale eggs under the big leaf; the caterpillar is green with a light spine line and darker head, 11 segments.
- Exp7: the garden corner sits in a low soil tray on the table; the sorting pads VỊ TRÍ 1–4 are in front of it.
- Exp8: the boar is a slightly darker pink and has no teats; the sow shows two rows of small teats. A newborn piglet has a larger head in proportion.
- Exp8: the "inside the body" scenes use a soft purple curved backdrop behind the table; cells float above the table.

### Storyboard: models that are hard to draw correctly, and the plan

| Model | Plan |
|---|---|
| Wilting and dying bean plant (exp1) | One parametric model: stem bend (droop), leaf hang (wilt), per-leaf colour steps green → pale → yellow → brown from the palette, fallen leaves on the soil, darker stem base for rot. progressAt(day) drives the numbers; no new geometry per day. |
| Roots at the end (exp1, exp2, exp5) | Half cut-away pot (lathe with half the angle) with a flat soil section; roots drawn as thin tubes on the section plane; length, spread, thickness and colour come from evaluate().visual. |
| See-through rat with airway and lungs (exp4) | Fur shell switches to a faceted ghost material (30% opacity, no depth write); organs are solid faceted shapes inside; the airway is a tube along a fixed path that molecules follow. |
| Cut tomato flower (exp5) | Each petal, sepal and the ovary wall are split into back and front halves at build time; the front halves move to a ghost mesh; stamens and pistil stay solid. Glowing dots are small bright balls placed at fixed points per part. |
| Pollen tube growing down the style (exp5) | A tube along fixed points from the stigma to the ovary; the shown length follows the pointer projected onto that path (never off the style). |
| Butterfly (exp7) | 4 flat faceted wings on hinges along the body (open/closed angle), 6 thin legs, 2 antennae with clubs; flapping = hinge angle over time. Emerging: wings scaled small and crumpled (wet), then grow. |
| Caterpillar crawling and moulting (exp7) | 11 balls placed along a path each frame (no skinning); length per moult from LENGTH_MM; the old skin is a paler copy left behind. |
| Pupa cut view (exp7) | Lathe-shaped case as a 30% ghost with folded wings, eyes, legs and proboscis inside as simple shapes, plus 4 glowing dots. |
| Pig, sow and piglet (exp8) | One parametric pig (body, head, snout disc with two nostrils, folded triangular ears, 4 legs with hooves, curly tail tube); young = smaller with a bigger head; sex changes colour and teats. |
| Embryo and fetus (exp8) | Cell balls (1, 2, 4, 8, 16 cells) inside a clear coat; then a curled tube body with a head that grows limb buds; the fetus floats in a pink ghost bubble. |
| Kalanchoe plantlets (exp6) | Notched leaf outline; at each notch a tiny two-leaf plantlet with a thin root, scaled by growth. |

### Storyboard: texts that may sound too childish (suggested wording; not changed yet)

| Exp | Key | Text now | Suggestion |
|---|---|---|---|
| 1 | app.help.5 | Bấm LÀM LẠI THÍ NGHIỆM bất cứ lúc nào để chơi lại từ đầu. | Bấm LÀM LẠI THÍ NGHIỆM bất cứ lúc nào để bắt đầu lại từ đầu. |
| 1 | app.toolOnControl | Chậu A là chậu đối chứng, em hãy thử với chậu B nhé. | Chậu A là chậu đối chứng. Hãy thay đổi điều kiện ở chậu B. |
| 1 | app.placedBoth | Đã đặt hai chậu. Em hãy thay đổi điều kiện của chậu B rồi bấm BẮT ĐẦU THÍ NGHIỆM nhé! | Đã đặt hai chậu. Hãy thay đổi điều kiện của chậu B, sau đó bấm BẮT ĐẦU THÍ NGHIỆM. |
| 2 | app.help.4 | Kéo kính phóng đại đến lá, thân hoặc đất để nhìn rõ hơn. Bấm LÀM LẠI THÍ NGHIỆM bất cứ lúc nào để chơi lại từ đầu. | Kéo kính phóng đại đến lá, thân hoặc đất để nhìn rõ hơn. Bấm LÀM LẠI THÍ NGHIỆM bất cứ lúc nào để bắt đầu lại từ đầu. |
| 2 | app.chooseProcess | Hãy chọn HÔ HẤP hoặc QUANG HỢP trước nhé. | Trước tiên, hãy chọn HÔ HẤP hoặc QUANG HỢP. |
| 2 | app.waterWhen | Hãy chọn TRAO ĐỔI NƯỚC VÀ CHẤT KHOÁNG, rồi chọn NƯỚC trước nhé. | Trước tiên, hãy chọn TRAO ĐỔI NƯỚC VÀ CHẤT KHOÁNG, sau đó chọn NƯỚC. |
| 2 | app.mineralsWhen | Hãy chọn TRAO ĐỔI NƯỚC VÀ CHẤT KHOÁNG, rồi chọn CHẤT KHOÁNG trước nhé. | Trước tiên, hãy chọn TRAO ĐỔI NƯỚC VÀ CHẤT KHOÁNG, sau đó chọn CHẤT KHOÁNG. |
| 3 | app.helpReset | Bấm LÀM LẠI THÍ NGHIỆM bất cứ lúc nào để chơi lại từ đầu. | Bấm LÀM LẠI THÍ NGHIỆM bất cứ lúc nào để bắt đầu lại từ đầu. |
| 3 | app.cageOne | Đã đặt chuồng 1. Em hãy đặt nốt chuồng 2 nhé. | Đã đặt chuồng 1. Tiếp theo, hãy đặt chuồng 2. |
| 3 | app.cageTwo | Đã đặt chuồng 2. Em hãy đặt nốt chuồng 1 nhé. | Đã đặt chuồng 2. Tiếp theo, hãy đặt chuồng 1. |
| 3 | app.chickAOnly | Gà con A đã vào chuồng 1. Em hãy đặt gà con B vào chuồng 2 nhé. | Gà con A đã vào chuồng 1. Tiếp theo, hãy đặt gà con B vào chuồng 2. |
| 3 | app.chickBOnly | Gà con B đã vào chuồng 2. Em hãy đặt gà con A vào chuồng 1 nhé. | Gà con B đã vào chuồng 2. Tiếp theo, hãy đặt gà con A vào chuồng 1. |
| 3 | app.icons.0 | 🍚 | Biểu tượng vẽ khay thức ăn (nhãn: Thức ăn) |
| 3 | app.icons.1 | 💧 | Biểu tượng vẽ giọt nước (nhãn: Nước) |
| 3 | app.icons.2 | 🌬️ | Biểu tượng vẽ luồng không khí (nhãn: O₂) |
| 3 | app.icons.3 | ☀️ | Biểu tượng vẽ mặt trời (nhãn: Ánh sáng) |
| 3 | app.icons.4 | 🌡️ | Biểu tượng vẽ nhiệt kế (nhãn: Nhiệt độ) |
| 4 | app.help.4 | Kéo kính phóng đại đến chuột hoặc các vật xung quanh để nhìn rõ hơn. Bấm LÀM LẠI THÍ NGHIỆM bất cứ lúc nào để chơi lại từ đầu. | Kéo kính phóng đại đến chuột hoặc các vật xung quanh để nhìn rõ hơn. Bấm LÀM LẠI THÍ NGHIỆM bất cứ lúc nào để bắt đầu lại từ đầu. |
| 4 | app.chooseWfw | Hãy chọn TRAO ĐỔI NƯỚC, THỨC ĂN VÀ CHẤT THẢI trước nhé. | Trước tiên, hãy chọn TRAO ĐỔI NƯỚC, THỨC ĂN VÀ CHẤT THẢI. |
| 4 | app.busy | Em chờ chuột một chút nhé. | Chuột đang di chuyển hoặc ăn uống. Hãy chờ trong giây lát. |
| 5 | app.help.4 | Bấm BẮT ĐẦU QUAN SÁT SỰ TẠO QUẢ VÀ HẠT và làm theo các thông báo. Bấm LÀM LẠI THÍ NGHIỆM bất cứ lúc nào để chơi lại từ đầu. | Bấm BẮT ĐẦU QUAN SÁT SỰ TẠO QUẢ VÀ HẠT và làm theo các thông báo. Bấm LÀM LẠI THÍ NGHIỆM bất cứ lúc nào để bắt đầu lại từ đầu. |
| 5 | app.busy | Em chờ một chút nhé. | Hãy chờ trong giây lát. |
| 5 | app.obsOrder | Hãy quan sát {0} trước nhé. | Theo thứ tự, hãy quan sát {0} trước. |
| 5 | app.stickLocked | Hãy quan sát xong cấu tạo hoa và bấm THỰC HIỆN THỤ PHẤN trước nhé. | Hãy quan sát xong cấu tạo hoa và bấm THỰC HIỆN THỤ PHẤN trước khi dùng que lấy phấn. |
| 6 | app.help.4 | Bấm LÀM LẠI THÍ NGHIỆM bất cứ lúc nào để chơi lại từ đầu. | Bấm LÀM LẠI THÍ NGHIỆM bất cứ lúc nào để bắt đầu lại từ đầu. |
| 6 | app.busy | Em chờ một chút nhé. | Hãy chờ trong giây lát. |
| 7 | app.help.4 | Bướm mới bay đến bông hoa hút mật. Sau đó kéo bốn thẻ vào đúng thứ tự vòng đời. Bấm LÀM LẠI THÍ NGHIỆM bất cứ lúc nào để chơi lại từ đầu. | Bướm mới bay đến bông hoa hút mật. Sau đó kéo bốn thẻ vào đúng thứ tự vòng đời. Bấm LÀM LẠI THÍ NGHIỆM bất cứ lúc nào để bắt đầu lại từ đầu. |
| 7 | app.busy | Em chờ một chút nhé. | Hãy chờ trong giây lát. |
| 8 | app.help.4 | Cuối cùng kéo 8 thẻ vào đúng thứ tự. Bấm LÀM LẠI THÍ NGHIỆM bất cứ lúc nào để chơi lại từ đầu. | Cuối cùng kéo 8 thẻ vào đúng thứ tự. Bấm LÀM LẠI THÍ NGHIỆM bất cứ lúc nào để bắt đầu lại từ đầu. |
| 8 | app.busy | Em chờ một chút nhé. | Hãy chờ trong giây lát. |
| shared | SHARED.home.subtitle | Em hãy chọn một thí nghiệm để bắt đầu nhé! | Chọn một thí nghiệm để bắt đầu. |
| shared | SHARED.home.note | Kéo – thả dụng cụ, quan sát và rút ra kết luận. Không có điểm số, em cứ thoải mái thử nhé! | Kéo – thả dụng cụ, quan sát và rút ra kết luận. Không có điểm số, em có thể thử nhiều cách khác nhau. |
| shared | SHARED.errors.open | Có lỗi khi mở thí nghiệm. Em hãy bấm LÀM LẠI THÍ NGHIỆM nhé. | Có lỗi khi mở thí nghiệm. Hãy bấm LÀM LẠI THÍ NGHIỆM. |
| shared | SHARED.errors.no3dText | Em hãy nhờ thầy cô mở trang này bằng trình duyệt Google Chrome hoặc Microsoft Edge mới nhất nhé. | Hãy mở trang này bằng phiên bản mới nhất của Google Chrome hoặc Microsoft Edge (có thể nhờ thầy cô giúp). |

Exp3 app.icons are emojis (🍚 💧 🌬️ ☀️ 🌡️). AUDIENCE says "no emojis anywhere in the interface", so the app draws its own icons in the paper style (with the labels Thức ăn, Nước, O₂, Ánh sáng, Nhiệt độ) and never shows these characters.

### Storyboard: facts in the texts that look doubtful (kept as written)

| Exp | Key | Text | Note |
|---|---|---|---|
| 1 | md.obs.air.result | Cây bị thối và chết. | A sealed clear bin keeps the air already inside it, and in light the plant's photosynthesis and respiration keep recycling O₂ and CO₂ (sealed bottle gardens live for years). Death from lack of air within 14 days is doubtful; damp and mould are the likelier harm. |
| 1 | md.temp.cold.range | 0–27°C | Mung bean grows well at roughly 20–35 °C (best near 25–30 °C), so dying within 14 days anywhere up to 27 °C, and 'not normal' at 28–31 °C (md.temp.cool, which holds the 28 °C default), is wrong for this plant. The bands are kept on purpose (PART 2), but students read them as facts. |
| 1 | md.temp.cold.look | Cây ngừng phát triển, thân rũ xuống; lá bị tổn thương do nhiệt độ quá thấp; đất có thể đóng băng và rễ bị ảnh hưởng | Soil only freezes at or below about 0 °C, so 'đất có thể đóng băng' (and the planned frost effect) does not fit a band that reaches 27 °C. |
| 2 | md.gas.o2 | O₂ – KHÍ ÔXI | Not wrong, but Exp 2 uses the older names 'ôxi'/'cacbonic' while Exp 4 uses 'oxygen'/'carbon dioxide', the names used in the 2018-curriculum KHTN textbooks. One naming across all experiments would avoid confusion. |
| 2 | md.resp.text | Cây lấy khí ôxi từ môi trường để hô hấp và thải khí cacbonic ra môi trường. | The text is right, but PART 2 stages respiration with the light dimmed and photosynthesis in sunlight, which can teach the common misconception that plants respire only in the dark. Plants respire day and night; a short caption would prevent this. |
| 2 | md.summary.rows.2.2 | Nước được vận chuyển đến các bộ phận | Incomplete: most of the water a plant absorbs leaves through the leaves as vapour (transpiration, 'thoát hơi nước', taught in KHTN 7), but the water exchange never shows water going back to the environment. |
| 3 | md.msg.fixedTemp | Nhiệt độ chuồng 1 được giữ cố định ở 37°C. | 37 °C is in the 36–39 °C band that md.temp.warm describes as 'Sống nhưng hoạt động không bình thường' (panting, spread wings), yet cage 1 is the healthy control (also md.compare.temp1). It is also above the usual 29–32 °C for chicks in their second week. Kept on purpose (PART 2); about 32–33 °C would be consistent. |
| 3 | md.cage1.weight | 65g → 75g | The gain looks too small: Ri chicks hatch at about 29 g, so 65 g at 7 days means roughly 36 g gained in week 1, and a healthy chick grows faster, not slower, in week 2. The numbers come from PART 2. |
| 3 | md.temp.cool.look | Run nhẹ, co cụm, xù lông, hoạt động giảm | Chicks 7–14 days old are usually kept at about 29–32 °C (32–35 °C is for week 1), so shivering at 28–31 °C is overstated, and certain death within 7 days anywhere up to 27 °C (md.temp.cold) is too strong near the top of that band. The bands are kept on purpose (PART 2). |
| 5 | md.right.manySeeds | Quả cà chua chứa nhiều hạt. | The text is right, but the play fertilises one ovule (the others fade) and then the fruit is full of seeds. Each seed comes from its own fertilised ovule (one pollen grain and tube each); a line saying the other ovules are fertilised the same way would avoid a misconception. |
| 5 | md.days.5 | Ngày 30 | A tomato usually needs about 40–60 days from pollination to a ripe red fruit (small cherry types from about 35 days), so ripe at day 30 is too fast unless the day labels are meant as approximate. |
| 7 | md.labels.moult.2 | LẦN LỘT XÁC 3 | Most butterfly caterpillars moult 4 times as larvae (5 instars) before the moult into the pupa; only 3 moults is uncommon. The larval stage shown (NGÀY 7 → NGÀY 14) is also short; about 2–3 weeks is typical. |
| 7 | md.growth.2 | SÂU TRƯỞNG THÀNH | A caterpillar is a larva, never an adult; the same experiment uses 'trưởng thành' for the butterfly (BƯỚM TRƯỞNG THÀNH). 'SÂU NON TUỔI CUỐI' (last-stage caterpillar) would avoid the confusion. |
| 8 | md.markInfo.embryo.1.msg | Hợp tử bắt đầu phân chia thành nhiều tế bào. | Cleavage starts within 1–2 days of fertilisation; by day 10 a pig embryo is already a blastocyst of many cells that is starting to elongate, and it attaches to the uterus around days 12–15. 'Begins to divide' fits Ngày 0–2, not Ngày 10 (the marks themselves are fixed in PART 2). |
| 8 | md.markInfo.embryo.3.msg | Hợp tử tiếp tục phát triển thành phôi. | The zygote is already an embryo (phôi) after its first divisions; around days 30–35 the pig embryo becomes a fetus (thai). Day 30 marks embryo → fetus, not zygote → embryo. |
| 8 | md.markInfo.fetus.2.msg | Phôi tiếp tục phát triển, các bộ phận cơ thể dần hình thành và thai lớn lên trong cơ thể heo mẹ. | Near birth this is the fetus (thai), not the embryo (phôi), and the body parts formed during the embryo stage (by about day 35); now they grow and mature. It conflicts with the HỢP TỬ → PHÔI → THAI sequence the experiment teaches. |

### Storyboard: new Vietnamese texts I need (not in APPENDIX B)

| Where | Text |
|---|---|
| Keyboard drop zone (all tables) | Bàn thí nghiệm / Bàn quan sát (the table labels already exist; used as zone names) |
| Exp1 drop zones | Chậu cây A, Chậu cây B (tray names reused as zones) |
| Exp2 drop zones | Lá cây · Thân cây · Đất trong chậu; for gases: "Vào trong lá" · "Ra ngoài lá" |
| Exp3 drop zones | Chuồng 1 · Chuồng 2 (tray names reused) |
| Exp4 drop zones | "Cạnh chuột" (next to the rat); for gases: "Vào mũi chuột" · "Ra ngoài cơ thể" |
| Exp5 drop zones | Hoa cà chua · Bao phấn · Đầu nhụy · Cánh hoa · Vòi nhụy · Bầu nhụy · "Noãn {0}" (1 to 8) · "Giữa noãn" |
| Exp6 drop zones | the place names md.places and pot names md.pots (reused); classify: "Cây ở chậu {0}" |
| Exp7 drop zones | "Khu vực quan sát" · "Cành đậu" (perch branch) · "Lá to" (the big leaf) · "Cạnh sâu non"; slots VỊ TRÍ 1–4 (reused) |
| Exp8 drop zones | "Cạnh trứng" (near the egg) · KHU VỰC HEO ĐỰC / HEO CÁI (reused) · "Ô số {0}" (sorting slots) |
| Toasts | "Đóng thông báo" (close button name) |
| Loading | "Đang chuẩn bị thí nghiệm…" (the stage's loading card, src/lib/content/shared.ts) |
| Tray scroll buttons | "Cuộn khay sang trái" · "Cuộn khay sang phải" |
| Card used mark (screen readers) | "đã dùng" |
| Scene description (examples) | "Trên bàn có: {0}." · "Chưa có gì trên bàn." · "Đang tua nhanh: {0}." |
| Lens / tool states | "Bấm để cất kính" (put the magnifier away) · "Bấm để cất thước" |
| Garden flags (home 3D scene, one per experiment) | ĐẬU XANH · TRAO ĐỔI KHÍ · GÀ CON · CHUỘT BẠCH · HOA CÀ CHUA · NHÂN GIỐNG · BƯỚM · HEO. Short tags, not titles; "NHÂN GIỐNG" is a new term (the texts say "cây con mọc từ…"), and "TRAO ĐỔI KHÍ" names only one of the two topics of Experiment 2 |
| Phone layout | "Bảng thông tin" (name of the bottom sheet) · "Mở bảng thông tin" / "Thu gọn bảng thông tin" (its handle) · "THÍ NGHIỆM {0}" (short title in the top bar when the full title does not fit) · "Bước {0}/{1}: …" (compact step line) |
| Experiment page with an unknown number | "Không có thí nghiệm này." (404 message, on the error page since 2.7: SHARED.errors.noExperiment) |
| Error page, any address the site does not have (2.7) | "Không có trang này." (SHARED.errors.notFound) |
| Home card buttons (screen-reader name) | "Bắt đầu: {0}" with the experiment title (the visible text stays "Bắt đầu ▶") |
| Progress list (screen-reader name, 2.4) | "Các bước thí nghiệm" |
| Silent drop (screen readers only, 2.4) | "Đã đặt {0} vào {1}." (card name, zone name) |
