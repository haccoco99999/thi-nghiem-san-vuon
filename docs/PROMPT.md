I want a website of 8 interactive 3D biology experiments for secondary school students: a single-page app built from scratch with SvelteKit and three.js, in the "Low-Poly" style. Its name is "Phòng thí nghiệm sân vườn" (Garden Lab). All text on screen is in Vietnamese. It must load fast, work well on phones held either way, tablets and computers, pass the Core Web Vitals, and meet WCAG 2.1 level AA where it applies.

Time matters. Skip any work you can avoid: the sooner you reach a correct result, the better.

THIS RUN IS UNATTENDED. Nobody will answer questions or approve anything until the whole job is done. Never stop to wait for me. When something is unclear, choose the most reasonable option that fits this prompt, write it in HANDOFF.md under "FOR THE OWNER TO REVIEW" with one line of reasoning, and keep going. Stop only when every task in GOAL.md is ticked and `npm run verify` passes, or when you hit a blocker that no choice of yours can get around (describe it in HANDOFF.md, then stop).

This prompt holds everything you need. There is no existing code to look at.
- PART 1 (this part): what to build, how to work, the stack, performance, responsive layout and accessibility, the shared interface, the style, the sound and the checks.
- PART 2: the eight experiments one by one: the scene, the tool tray, how each is played step by step, and the rules that are not obvious from the code.
- APPENDIX A: the complete rules of every experiment as pure JavaScript modules (no 3D, no DOM). They are finished and were tested in an earlier version of the site: port them as they are.
- APPENDIX B: every Vietnamese text of every experiment.
- Then the style card, the STAGE rendering kit, the SOUND kit and the complete source of a reference animation in this exact style, unchanged. The reference is a non-interactive 8.5-second film about the water cycle. Use it as the standard for the LOOK and the way things move, not for its story and not for its film format: my site is interactive, students drag, drop and click.


=============================================================================================================
PART 1
=============================================================================================================

AUDIENCE
Secondary school students (Vietnamese "trung học", about 11 to 18 years old), on classroom computers, tablets and phones.
- It should feel like a well-made science model, not a toy: calm colours from the palette, no cartoon faces, no emojis anywhere in the interface (use simple drawn icons in the same paper style).
- Models may show true structure (secondary students learn the parts and their names), as long as they stay simple and correct.
- The Vietnamese texts in APPENDIX B were first written for younger students and address the student as "em". Use them as they are. If a sentence sounds too childish for secondary students, keep it and list it under "FOR THE OWNER TO REVIEW" (experiment, key, current text, your suggested wording). Never change science content on your own: if you think a fact is wrong, keep it and list it there too.


WORKING FILES (keep them at the root of the project, in plain language)
- GOAL.md: the goal and the overall checklist of tasks to finish (every phase and every experiment), written in Phase 1 from this prompt. Each task names the check that proves it is done (a test, a command, a screenshot). Tick a task only when its check passes. Do not drop tasks; you may split one into smaller ones.
- lessons.md: lessons, experience and mistakes met along the way: what went wrong, why, and how to avoid it next time. Add an entry whenever something costs you time or breaks.
- HANDOFF.md: the current state: what is done, what is in progress, what was tested and what was not, the measured numbers, the next step. Newest entry at the top. At the end, a section "FOR THE OWNER TO REVIEW" collects every decision you made on your own, every text and fact to check, and every new Vietnamese sentence.
- At the start of every work session read GOAL.md, HANDOFF.md and lessons.md (and the relevant part of docs/PROMPT.md), then continue with the first unticked task. After EVERY finished task (not only at the end) update HANDOFF.md, add to lessons.md if you learned something, and tick GOAL.md, so that an interrupted run (usage limit, crash, a fresh session) can resume from the files alone.
- HUONG-DAN.txt: when an experiment is finished, write its "how to play" section in plain Vietnamese for teachers.
- Git: commit locally after every finished task, in Vietnamese, Conventional Commits format (for example "feat(exp1): thêm thí nghiệm 1"). Push only if the repository already has a remote you can push to (this also deploys GitHub Pages). Never force-push, never rewrite history, never change repository settings.
- Keep your context small: use subagents for wide searches and for reviews, and rely on the working files instead of long conversation history.
- When the whole job is done and `npm run verify` passes, write DONE.md: a short summary in Vietnamese, the final numbers, how to run and deploy the site, and what to look at first in "FOR THE OWNER TO REVIEW".


WORK IN PHASES, ONE AFTER ANOTHER, WITHOUT STOPPING
At the end of each phase and of each experiment, have a subagent with a fresh context (or, if your tool has no subagents, a separate review pass that reads only this prompt and the diff) review the work against this prompt (PART 1, the experiment's section in PART 2, CHECKS). Fix the gaps that affect correctness or the stated requirements; ignore style preferences. Then run `npm run verify`, commit, update the working files and go on.

Phase 1: the project skeleton and a visual storyboard.
- Create the SvelteKit project (see STACK and PROJECT LAYOUT). Save this whole prompt as docs/PROMPT.md. Write GOAL.md, lessons.md and HANDOFF.md.
- Port APPENDIX A into src/lib/logic/ and APPENDIX B into src/lib/content/. Write Vitest tests for every logic module that check the rules written in PART 2. All must pass.
- Make a storyboard route, /storyboard, available only in development (not linked, not built for production). It shows a grid of panels:
  - Panel 0: the whole garden from above, with 8 paper flags (number and short name of each experiment), each planted at that experiment's spot.
  - Three panels per experiment: the student setting the tools on the table, the main change happening, the result.
  - Two interface panels over the 3D view: a laptop in landscape and a phone held upright (tool tray, side panel or bottom sheet, top bar, progress, a results table).
  Each panel is a still of that key frame, rendered with the STAGE kit from a block-out of the scene: simple forms in the reference's materials, lighting, camera angle and grade, so the panels already look like the finished piece. Render the stills one after another on one canvas with S.seek(time) at about 16 samples (enough for depth of field and soft shadows to read) and copy each into an image. Stills only, no animation or sound yet.
- Under each panel: the experiment number, the step name (copied exactly from APPENDIX B), what the student just did to get here, what moves or changes, what the camera does, and the key sounds.
- Below the grid: any facts you had to assume; the models that are hard to draw correctly and how you plan to draw them; the texts that sound too childish (see AUDIENCE); every new Vietnamese text you need (for example names of drop zones for keyboard use). Copy these lists into "FOR THE OWNER TO REVIEW".
- Look at the rendered panels yourself (open the images), compare them with the style card and the reference, fix what is off, then continue: the storyboard is your own check, not a request for approval.

Phase 2: the shared frame, the home page and Experiment 1.
- Everything in PART 1 that all experiments share: the app shell, the garden world, the stage and camera rig, the interface in both orientations, drag and drop with its keyboard path, the clock and event log, sound, reset, the PWA and the deployment to GitHub Pages.
- Experiment 1 must play from the start to the results, step by step as PART 2 describes, with the mouse, with touch and with the keyboard only.
- Write the Lighthouse and frame-rate numbers in HANDOFF.md (see CHECKS).

Phase 3: Experiments 2 to 8, one at a time, in order. Finish, review and verify each one before starting the next.

Phase 4: a final pass over the whole site: run every check in CHECKS on all 8 experiments, fix what fails, then write DONE.md.


STACK
- SvelteKit 2 with Svelte 5 (runes), TypeScript and Vite: the current stable versions when you set up, pinned exactly in package.json. @sveltejs/adapter-static.
- The home page is prerendered to static HTML, so its text and its 8 cards show before any JavaScript runs. The experiment routes /thi-nghiem/1 to /thi-nghiem/8 render on the client only (export const ssr = false: they need WebGL), and each one is its own code chunk, loaded only when it is opened.
- three.js: the npm package three@0.187.0, exact version, core only (no addons), imported from 'three' and bundled. Set globalThis.THREE = THREE, then import the two kits. Load three.js, the kits and the 3D code with dynamic import() after the first paint, never on the home page's critical path.
- The STAGE kit and the SOUND kit go into src/lib/kit/ unchanged. If interactive use needs something the kit cannot do (for example accumulating samples over several frames), add it in a small separate wrapper next to the kit, explain it in a comment, and note it in HANDOFF.md.
- Fonts: self-hosted with @fontsource (no Google Fonts requests): Oswald for paper flags, labels in the 3D scene, headings and step names; Be Vietnam Pro for all other interface text. Only the weights you use, woff2, the latin, latin-ext and vietnamese subsets, font-display: swap, preload the main text font, and a fallback font with adjusted metrics (size-adjust, ascent-override) so the swap does not shift the layout. Await document.fonts.load before drawing text into canvas textures. Check that Vietnamese marks (ằ, ữ, ộ, ợ, Ư, Đ…) show in full.
- PWA with @vite-pwa/sveltekit: after the first visit the whole site works offline (precache the built site: app shell, every experiment chunk, three.js, the kits, fonts, icons). When a new version is deployed, show a small paper card offering to update (texts in SHARED TEXTS); never reload by itself in the middle of an experiment. Web app manifest: name "Phòng thí nghiệm sân vườn", short name "Sân vườn", lang "vi", display "standalone", orientation "any", theme colour from the palette, icons drawn in code in the low-poly style.
- Deployment: GitHub Pages through a GitHub Actions workflow that builds and publishes the site on every push to main. Set the base path for the repository; deep links (/thi-nghiem/3) must work, and so must a reload on them.
- Tests: Vitest for src/lib/logic. Playwright (Chromium) for scripted scenarios and screenshots, with @axe-core/playwright for accessibility. Lighthouse CI on the built site.
- One command, `npm run verify`, runs everything that can be automated: svelte-check, Vitest, the production build, the Playwright scenarios with the axe checks at the three screen sizes (including mouse, touch and keyboard-only playthroughs, 200% zoom, the leftover count after resets, and the offline reload), and Lighthouse CI with the PERFORMANCE budgets as assertions. It exits with 0 only when everything passes. It is the gate for every task.


MACHINE
- The work runs on Ubuntu 24.04. Node.js LTS, git, Python 3 and the system libraries Playwright needs are installed. Install the browser that matches the project's pinned Playwright version with npx playwright install chromium (no sudo). Never use sudo. If a system package is missing, write it in HANDOFF.md under "FOR THE OWNER TO REVIEW" and go on with what works.
- Headless Chromium on Linux may run WebGL on a software renderer. Every frame-rate number you record names the WebGL renderer it was measured with (WEBGL_debug_renderer_info). If that is a software renderer, mark the number as not representative and, when a display is available, measure again in headed Chromium so the real GPU is used. Lighthouse numbers on a software renderer are expected: that is how Lighthouse runs.

RENDERING TECHNOLOGY: WEBGL 2, NOT WEBGPU
- Render with THREE.WebGLRenderer (WebGL 2) through the STAGE kit. Do not switch to WebGPURenderer or TSL and do not spend time on it: the kit and the reference's faceted material are built on ShaderMaterial and onBeforeCompile, which WebGPURenderer does not support, and current measurements on scenes like ours show no speed gain from WebGPU. Many school phones and older iPads have no WebGPU anyway.
- Shader warm-up: before an experiment's first frame (behind its loading state), compile every material it will use, including the variants that appear later (unfold, wave, glow, see-through), with renderer.compileAsync(scene, camera) under the same settings as at run time (render target colour space, MSAA), so no tap ever waits on a shader compile. Where the parallel-compile extension is missing, compileAsync returns at once: then warm the programs gradually, one small draw per frame.
- Software rendering: read the renderer name (WEBGL_debug_renderer_info). If it is a software renderer (SwiftShader, llvmpipe, Microsoft Basic Render, "software"), treat the device as slow: keep the garden poster on the home page instead of the live 3D, and in experiments use 1 sample, a small render size and no extra samples. Lighthouse runs on such a renderer, and so do some school computers and virtual machines.
- Fill cost is what costs most on phones (samples per frame, bloom, transparent layers and overdraw, shadow map size, render size): tune these per device class first.
- Off the main thread, only if needed: if, after the measures above, an experiment still misses the INP budget on a mid-range phone, move the stage into a Web Worker with OffscreenCanvas (WebGL in a worker works in current Chrome, Edge, Firefox and Safari 17 or later). Keep the Svelte interface on the main thread, forward pointer events, do the raycasting in the worker, keep a main-thread fallback, and record the numbers before and after.

EXTRA PACKAGES
You may add npm packages whenever they make the site faster, lighter, more accessible or more reliable, without asking. Rules:
- Measure first and after: bundle size (rollup-plugin-visualizer), Lighthouse, frame rate. Keep a package only if the gain is real and the budgets in PERFORMANCE still hold.
- Build-time and test tools (devDependencies) are cheap: add them freely. Anything that ships to the browser must earn its bytes: small, tree-shakeable, ES module, no large polyfills.
- Prefer what the platform or the stack already gives (native <dialog>, CSS clamp() and container queries, Svelte transitions, SvelteKit features) over a package doing the same.
- Well maintained (a release in the last 12 months), a permissive licence (MIT, BSD, ISC, Apache-2.0), exact version pinned, and npm audit with no high or critical issue.
- three.js stays core only: no three.js addons, so the kits keep working as designed. Small third-party helpers that do not change the renderer are fine if measured (for example three-mesh-bvh, only if raycasting is shown to be slow).
- Record every added package in HANDOFF.md under "FOR THE OWNER TO REVIEW": name, version, why, and the measured effect.
Good candidates to consider (use only what helps): @sveltejs/enhanced-img (AVIF/WebP with width and height for the garden poster), Lightning CSS as Vite's CSS transformer and minifier, comlink (to build the world in a Web Worker), web-vitals (to log LCP, CLS and INP during development and in the Playwright runs), rollup-plugin-visualizer.

PROJECT LAYOUT
  package.json, svelte.config.js, vite.config.ts, playwright.config.ts, lighthouserc.json
  .github/workflows/deploy.yml
  src/app.html                     lang="vi"
  src/app.css                      design tokens (palette, fluid type scale, spacing), base styles
  src/routes/+layout.svelte        the app shell: top bar, PWA update card, live regions
  src/routes/+page.svelte          home page (prerendered)
  src/routes/thi-nghiem/[n]/       one experiment (client only); loads src/lib/experiments/expN on demand
  src/routes/storyboard/           development only
  src/lib/kit/stage.js, sound.js   the two kits, unchanged
  src/lib/lowpoly.ts               the reference's tools (palette, tone, jitter, facet, merge, unfold, faceted, scatter, triangulate, upward, surface, flag), shared
  src/lib/ui/                      Svelte components: TopBar, ProgressSteps, Tray, SidePanel (bottom sheet on upright phones), Toasts, Dialog, Thermostat, TimeBar, DropZones
  src/lib/core/                    clock and event log, stage host (render loop, quality), pointer and keyboard drag, audio, settings
  src/lib/world/                   the garden, the lab table, lights, sky, haze, camera rig
  src/lib/models/                  the 3D models, one file per family (plants, animals, tools, cells…)
  src/lib/logic/                   APPENDIX A as ES modules
  src/lib/content/                 APPENDIX B, one file per experiment
  src/lib/experiments/expN/        one folder per experiment: wires logic, texts, models, camera and sound
  tests/unit/                      Vitest
  tests/e2e/                       Playwright scenarios, screenshots, axe checks
  docs/PROMPT.md, GOAL.md, lessons.md, HANDOFF.md, DONE.md (at the end), HUONG-DAN.txt


PERFORMANCE (measure, do not guess)
Budgets on Lighthouse's mobile profile (mid-range phone, slow 4G), on the built site:
- Home page: LCP under 2.5 s (aim for 1.5 s), CLS under 0.1, total blocking time under 200 ms, Lighthouse Performance 90 or more. JavaScript needed for the home page's first view, without three.js: under 60 KB gzip.
- Experiment pages: INP under 200 ms; no main-thread task over 50 ms while the student is interacting; record LCP and CLS.
How:
- Home page: the prerendered HTML shows the title and the 8 cards at once. Behind them, a still of the low-poly garden rendered with the STAGE kit (made once with the storyboard tool and shipped as AVIF with a WebP fallback, with width and height set) holds the place; the live 3D garden fades in over it only when the browser is idle, the device is fast enough and the renderer is not a software renderer (see RENDERING TECHNOLOGY).
- three.js, the kits and each experiment load on demand with import(); hovering or focusing a card may prefetch its experiment.
- Building the world (scatter, triangulate, facet) can be slow: do it in small slices or in a Web Worker, and reuse built geometry for the rest of the visit.
- Render size: from the canvas's CSS size times the device pixel ratio, capped by a pixel budget per device class (about 0.9 megapixels on phones, 2 megapixels on computers). The kit fixes the size when the stage is created, so create the stage again (debounced) when the size class or the orientation changes.
- Draw 1 sample per frame while anything moves or the student drags (at least 30 frames per second on a school laptop and a mid-range phone). When only ambient motion is left, add samples for tilt-shift depth of field, soft shadows and clean edges, spread over several frames so no frame blocks the page, without a visible jump. The moment the student touches the screen, drop back to 1 sample. On a slow device lower the quality automatically.
- Stop rendering when the tab is hidden or the canvas is off screen, and when nothing changes.
- Write the numbers you measured in HANDOFF.md.


ONE CLOCK AND ONE EVENT LOG PER EXPERIMENT
- The logic state changes only through the APPENDIX A functions, at the moment the student acts. Every animation that follows is an event { type, t0, data } on the experiment clock.
- update(t) sets the whole scene for time t from (logic state, event log, t), and nothing may build up between calls: the kit calls update many times per frame for motion blur, depth of field and soft shadows. Side effects (calling the logic when an animation ends, for example arrive(day) or finish(), showing a panel) happen in the main loop, never inside update(t). No Math.random, Date or timers inside update; use K.rng(seed).
- Sound comes from the same events, so the picture and the sound of an event start on the same frame.


RESPONSIVE LAYOUT
- Both orientations work on every device; there is no "turn your screen" message (WCAG 1.3.4).
- Landscape and wide screens: the 3D view fills the screen; the tool tray on the left, the side panel on the right, the top bar and progress above.
- Upright phones: the 3D view on top (about 55 to 60% of the height); the tool tray as a horizontal strip at the bottom; the side panel as a bottom sheet that shows the current task when closed and opens to full content (tap or swipe, and a button; Escape closes it); a compact progress line ("Bước 3/8: …") that opens the full list.
- Use dvh/svh units and the safe-area insets so browser bars and notches never hide controls. Use container queries for the tray, the side panel and tables so they adapt to their own width.
- Every camera shot names the area that must stay in view and fits it for the current aspect ratio, so the subject is fully visible in both orientations and never hidden by the tray, the panel or the sheet.

FLUID TYPE
- All font sizes in rem with clamp(), on a small modular scale; body text never smaller than 1rem (16 px at default settings), for example clamp(1rem, 0.94rem + 0.3vw, 1.125rem); headings scale up to about 2.25rem on large screens.
- Never set font sizes in px. The user's browser font size and zoom must work: at 200% zoom nothing is cut off and nothing overlaps.
- Lines at most about 70 characters wide in the side panel; long Vietnamese words wrap without breaking the layout.

ACCESSIBILITY (WCAG 2.1 level AA where it applies)
- Keyboard and alternative to dragging (2.1.1, 2.1.2): every drag has a pick-and-place path that gives the logic the same calls. Select a tray card or a draggable object (click, tap, Enter or Space): it is marked as picked, and the valid drop zones appear as focusable HTML buttons placed over their spots in the 3D view, each with a name. Choose one to drop there; Escape cancels. This also helps touch users who find dragging hard. Sliders are native range inputs (arrow keys work). Dialogs trap focus while open and close with Escape; focus returns where it was.
- Focus is always visible: a thick outline with at least 3:1 contrast (2.4.7, 1.4.11). Focus order follows the layout (2.4.3).
- Contrast (1.4.3, 1.4.11): text at least 4.5:1 (3:1 for large text), controls and drop-zone outlines at least 3:1. Measured on the palette: white on the coral #e9684a is only 3.2:1 and coral text on paper only 3.0:1, so use a darker coral #b84a2c for buttons and coral text (white on it 5.2:1, on paper 4.8:1) and the pine #3f7d62 for green text (on paper 4.5:1); keep the light coral for 3D facets and decoration. Text never sits directly on the 3D picture: always on a paper card.
- The 3D view (1.1.1, 4.1.3): the canvas is aria-hidden, and a visually hidden "Mô tả cảnh" region describes in one or two sentences what is on screen at each step (from the texts of the step). Messages, captions and results are real text, and toasts are announced through an aria-live region. Since toasts disappear, the current task and the last message also stay in the side panel.
- Names, roles and states (4.1.2, 2.5.3): icon buttons have accessible names (SHARED TEXTS); a button's name starts with its visible text; progress steps are a list with aria-current on the active step and their state in words; tables have header cells; picked cards use aria-pressed.
- Motion (2.2.2, 2.3.1): with prefers-reduced-motion the ambient motion stops and camera moves become short fades. Long automatic sequences (fast forwards, replays) have a pause button. Nothing flashes more than 3 times per second; the light dimming in Experiment 4 is slow and soft.
- Language and titles (3.1.1, 2.4.2): lang="vi"; every route has its own title.
- Text spacing (1.4.12) and reflow (1.4.10): the interface keeps working with larger letter, word and line spacing, and at 320 CSS px wide.
- Touch targets at least 44 by 44 CSS px.
- Settings (sound on or off) are kept in localStorage, read and written inside try/catch.


TECHNICAL DETAILS
- Drag and drop with Pointer Events (mouse, pen, touch). Tray cards are dragged onto drop zones in the 3D scene, found by raycasting with the stage camera (account for the canvas scaling). Some objects are dragged inside the 3D scene (gas molecules, the male butterfly, the pollen tube, the male cell, sperm, sorting cards). While something is dragged or picked, the zones it can go to light up. The tray scrolls with a finger.
- If WebGL is missing, or a chunk cannot load (offline before the first full visit), show the friendly message from SHARED TEXTS instead of a blank page.
- Reset: "LÀM LẠI THÍ NGHIỆM" (with a confirmation dialog) throws the experiment away and builds it again from initialState(). Nothing may be left over: geometries, textures, materials, render targets, listeners, timers, sounds. Leaving the route does the same (onDestroy). Write a small check that counts these and compare it after two resets with a fresh start.


SHARED INTERFACE (all 8 experiments)
- Home page: the title, a subtitle, two groups "Thực vật" (experiments 1, 2, 5, 6) and "Động vật" (3, 4, 7, 8), and 8 cards (number, title, subtitle, a "Bắt đầu ▶" button), with the low-poly garden and its 8 paper flags behind them. Clicking a card or a flag opens /thi-nghiem/N; the browser's back button works. Opening an experiment cranes the camera down from the whole garden to that spot; going home pulls it back out (a short fade with reduced motion).
- Lab screen: a top bar (home button, experiment title, help button, sound button), the progress steps (each 'locked' | 'open' | 'active' | 'done' as stepStates() returns; they only show progress and are not clickable), the tool tray with the header "KHAY DỤNG CỤ", the side panel (the current task sentence, buttons, information and results), toasts for short messages, a large caption for big moments ("14 NGÀY SAU", "THỤ TINH ĐÃ XẢY RA"), and the reset button.
- A wrong drop: the card or object glides back to where it came from, and the message from the logic shows as a soft toast. The site gives no scores and never punishes: no red, no harsh sound.
- Message keys: the logic returns keys (msg, promptKey, promptKeys). Look a key up in TEXT.expN.md.msg, then TEXT.expN.md.prompt, then TEXT.expN.app. A null key shows nothing, and so does the key 'locked' in experiments 1 and 3. In a text, "[số]" is replaced by the pot number and "{0}" by the name of a part.
- The texts in APPENDIX B have two groups per experiment: md (the wording from the specification) and app (short helper sentences). Use both as written.
- Help button: a dialog with the title "Hướng dẫn", the lines of TEXT.expN.app.help as a numbered list, and the button "ĐÃ HIỂU".
- A tool card that has done its job shows a ✓ mark.
- Information tables (a pot, a chick, the rat, the flower, a pig) open in a dialog or a side-panel card with a close button, and never change the experiment.

SHARED TEXTS (Vietnamese, use as written)
- Page title: "Phòng thí nghiệm sân vườn"; in an experiment: "<experiment title> – Phòng thí nghiệm sân vườn".
- Home: title "PHÒNG THÍ NGHIỆM SÂN VƯỜN"; subtitle "Em hãy chọn một thí nghiệm để bắt đầu nhé!"; note "Kéo – thả dụng cụ, quan sát và rút ra kết luận. Không có điểm số, em cứ thoải mái thử nhé!"; groups "Thực vật", "Động vật"; button "Bắt đầu ▶".
- Home cards (number, title, subtitle):
  1 "Các yếu tố cần thiết cho sự sống và phát triển của thực vật" / "Cây đậu xanh · 5 yếu tố"
  2 "Trao đổi khí, nước và chất khoáng của thực vật với môi trường" / "Cây xanh trong chậu"
  3 "5 yếu tố cần thiết cho sự sống của động vật" / "Gà con"
  4 "Trao đổi nước, không khí và thức ăn của động vật với môi trường" / "Chuột bạch"
  5 "Cơ quan sinh sản của thực vật có hoa và quá trình tạo quả, hạt" / "Hoa cà chua"
  6 "Sự hình thành cây con từ hạt, rễ, thân và lá của thực vật" / "Đậu xanh · khoai lang · khoai tây · thuốc bỏng"
  7 "Sinh sản và vòng đời của động vật đẻ trứng" / "Bướm"
  8 "Sinh sản và vòng đời của heo" / "Động vật đẻ con"
- Top bar: "Về trang chủ", "Hướng dẫn", "Bật âm thanh" / "Tắt âm thanh" (accessible names and tooltips).
- Tray header "KHAY DỤNG CỤ". Table labels "BÀN THÍ NGHIỆM" (experiments 1 and 3) and "BÀN QUAN SÁT" (the others).
- Reset: button "LÀM LẠI THÍ NGHIỆM"; dialog "Em có chắc muốn làm lại thí nghiệm không?" with "LÀM LẠI" and "HỦY".
- Other buttons: "ĐÓNG", "HỦY", "ĐỒNG Ý", "ĐÃ HIỂU". Temperature buttons: "Giảm nhiệt độ", "Tăng nhiệt độ".
- Default help (if an experiment has none): "Kéo dụng cụ từ khay bên trái và thả lên bàn thí nghiệm." and "Làm theo các thông báo trên màn hình."
- Error while opening an experiment: "Có lỗi khi mở thí nghiệm. Em hãy bấm LÀM LẠI THÍ NGHIỆM nhé."
- No 3D: "Máy chưa mở được màn hình 3D" and "Em hãy nhờ thầy cô mở trang này bằng trình duyệt Google Chrome hoặc Microsoft Edge mới nhất nhé." with the button "Về trang chủ".
- WebGL context lost: "Màn hình 3D vừa tạm dừng. Hãy bấm LÀM LẠI THÍ NGHIỆM để tiếp tục."
- New sentences (written for this version; add any others you need and list them all under "FOR THE OWNER TO REVIEW"):
  chunk not loaded: "Không tải được thí nghiệm. Hãy kiểm tra kết nối mạng rồi tải lại trang."
  PWA: "Trang đã sẵn sàng dùng khi không có mạng." / "Đã có phiên bản mới của trang." with "CẬP NHẬT" and "ĐỂ SAU"
  pick and place: "Đã chọn {0}. Hãy chọn nơi đặt." / "Bỏ chọn"
  progress states: "Đã xong", "Đang làm", "Có thể làm", "Chưa mở"; compact line "Bước {0}/{1}: {2}"
  bottom sheet: "Mở bảng thông tin" / "Thu gọn bảng thông tin"
  scene description heading: "Mô tả cảnh"
  long sequences: "TẠM DỪNG" / "TIẾP TỤC"


HOW TO STAY IN THE STYLE
- The reference shows the look, not the story. Its objects, layout and beats belong to the water cycle: do not reuse them unless an experiment needs them (water surfaces, droplets and clouds may fit Experiment 2).
- Keep the reference's materials, lighting, camera language, grade and the way things move: the palette; matte paper-like facets, one tone per triangle with neighbours slightly different; one low warm sun from the side with soft shadows; a cool blue sky filling the shadow sides; peach haze in the distance; the neutral tone curve; a gentle vignette; very little grain; no filter pass. Add a colour only when it is really needed (a pig's skin, a butterfly's wings, a tomato), and pick a soft one in the palette's family.
- One world: all 8 experiments sit in one miniature garden that feels like a tabletop model. Each experiment has its spot with a wooden lab table built from facets like everything else.
- Camera inside an experiment: a long lens, looking slightly down as at a model. When a new step starts, the camera glides to where the new thing happens. Close-ups (a leaf with gas molecules, a see-through rat, a cut flower, cells under a microscope, a pupa) are reached by moving the camera, not by cutting.
- When the story really moves on (inside a body, a microscope view, days passing), change scene the way this look would: a change of light, a page turning, a passing object that wipes the frame, a soft fade through the haze colour. No hard cuts.
- How things appear and change: they unfold facet by facet from one point, or pop out of the ground with a small bounce. A plant grows by unfolding more facets; a wilting plant droops and its facets turn step by step to yellows and browns from the palette. No gradients.
- Simple forms, beautifully lit, beat complicated models that look wrong. Draw the right number of parts, for example: a mung bean seedling has a thin green stem and oval leaves; a butterfly has 6 legs, 4 wings and 2 antennae with clubbed tips; a caterpillar has segments; a tomato flower has 5 or 6 pointed yellow petals and its stamens joined into a cone around the pistil; a white lab rat has white fur, pink ears, pink feet and a long pink tail; a chick is round and yellow; a pig has a snout with two nostrils, folded ears, short legs with hooves and a curly tail; a potato tuber has eyes; a kalanchoe leaf grows small plantlets in the notches along its edge. When unsure of a detail, draw the simplest form you are sure of and list the doubt under "FOR THE OWNER TO REVIEW".
- Words are for reading: sharp, on screen long enough, and in the HTML interface. Short labels inside the scene use paper flags like the reference (numeral in coral, word in ink; on flags the numeral uses the darker coral). No long text drawn in 3D.
- Tool tray, side panel, bottom sheet, dialogs and buttons: folded paper cards, cream with ink text, the main button in the darker coral with white text, a done step in pine green.
- The first frame of every experiment is already worth looking at, and the last state of every experiment holds still and looks finished.


SOUND
- No voiceover and no fixed timeline. Create one AudioContext after the student's first click (browsers block sound before that), share one SOUND.kit, and for each event call k.play(name, the current time on the kit's clock). The sound button on the top bar turns all sound off and on.
- Every event that lands has a sound this material would make: a clay pot set on the table, water poured, gravel tipped out, a plastic bin put over a pot, a cage set down, a lid closing, gas molecules drifting into a leaf or a body (small glassy notes), a paper card dropped in its slot, a new step unlocking (a pop then a swish, like the paper flag), days fast-forwarding (soft ticks), a chick peeping now and then, an experiment finished (success and sparkle). A wrong drop: a soft, short sound, nothing alarming.
- A very quiet garden ambience bed (air, room), and if it suits, a soft pad. Effects in front, bed and music clearly underneath, with small silences so the main hits read. The bed loops for as long as the page stays open. Every sound is extra: nothing is told only by sound.
- All sound is synthesized live with Web Audio by the SOUND kit: no audio files and no audio analysis tools (no Python libraries such as librosa). The only audio check is automatic and part of npm run verify: in the browser test, render each experiment's sound events with SOUND.renderOffline and check that the peak stays below 1.0 (no clipping) and that no event is silent.


CHECKS BEFORE YOU SAY SOMETHING IS DONE
- Vitest: all unit tests pass. svelte-check and the TypeScript build: no errors, no accessibility warnings.
- Playwright scenarios that play an experiment by script on a virtual clock up to a named moment. Screenshot the steps of the experiment you just built at 1280x720, at 390x844 (phone upright) and at 844x390 (phone sideways); look at the shots and fix framing, lighting and hard-to-read text before you report.
- axe-core: no serious or critical issues on the home page and on each experiment at its start and at its results.
- Play the experiment through with Playwright three ways: with the mouse, with touch emulation, and with the keyboard only, including some wrong drops. Check it at 200% zoom.
- Lighthouse CI (mobile) on the built site: the budgets in PERFORMANCE; record the numbers for the home page and the experiment.
- Offline: open the site once, go offline, reload, open the experiment.
- If you pushed: the deployed site on GitHub Pages (home page, a deep link, and a reload on it). If not: the same checks on the production build served with vite preview under the same base path.
- Reset twice and compare the leftover count with a fresh start.
- Write in HANDOFF.md what you checked, what you could not check, and the numbers you measured. Show the evidence in the conversation too (the command and its result), not only a claim.


=============================================================================================================
PART 2: THE EIGHT EXPERIMENTS
=============================================================================================================

How to read this part: each experiment names its logic module (APPENDIX A) and its texts (TEXT.expN in APPENDIX B). The logic decides what every action does; this part says what the student sees and does, in order, plus the decisions that are not in the code. Quoted Vietnamese is shown on screen exactly as written. "Wrong drop" always means: the item glides back to the tray (or to where it was) and the message for the key the logic returned shows as a toast. "Side panel" means the bottom sheet on upright phones. Every "drag" also has the pick-and-place path described under ACCESSIBILITY in PART 1, and every "click" works with the keyboard.


-------------------------------------------------------------------------------------------------------------
EXPERIMENT 1: Các yếu tố cần thiết cho sự sống và phát triển của thực vật (mung bean)
Logic: exp1 (uses temperature-bands). Texts: TEXT.exp1. Progress bar: md.steps (4 steps).
-------------------------------------------------------------------------------------------------------------
Scene: the lab table ("BÀN THÍ NGHIỆM"). Two mung bean plants in clay pots: pot A on the left is the control and always has all five factors; pot B on the right is the one the student changes. Each pot has a paper placard (md.placard). At the start both plants are 15 days old, 10 cm tall, with 5 green leaves (md.info). Pot B starts WITHOUT water (initialState: B.water is false): the student has to water it.
Tray (md.tray): Chậu cây A, Chậu cây B, Bình tưới nước, Chậu đất sỏi rửa sạch, Thùng nhựa đen che sáng, Thùng trong suốt có viền được dán kín.

How it is played:
1. Drag "Chậu cây A" and "Chậu cây B" onto the table, in any order. Each lands in its own place wherever it is dropped on the table. Off the table: app.potOffTable. After pot A: app.placedA; after both: app.placedBoth.
2. Drag the tools onto pot B, in any order. Watering can: water pours and the soil turns moist. Gravel pot: pot B's soil becomes washed gravel (no minerals; it cannot be undone except by reset). Black bin: put over pot B, it is dark inside. Clear sealed bin: put over pot B, no fresh air. A tool on pot A shows app.toolOnControl; a tool before both pots are placed shows md.msg.placePotsFirst; anywhere else shows md.msg.<tool>. After its animation the tool leaves and its card gets a ✓; tools can be used again (the last action wins); the bins stay on. The soil look while setting up is setupSoil(B).
3. Temperature panel for pot B (md.thermoTitle) with − and + buttons: 1 °C per press, 0 to 60 °C, starting at 28 °C; holding a button repeats. Locked until both pots are on the table (show app.unlockHint) and after the start.
4. "BẮT ĐẦU THÍ NGHIỆM" (md.startButton), locked until both pots are on the table. After it is pressed nothing can be changed.
5. Fast forward through md.days (Ngày 1, 3, 7, 14). Pot A grows healthy from 10 to 25 cm. Pot B changes step by step (progressAt) toward evaluate(B).visual: height, leaf size and colour, stem thickness, droop, wilt, falling leaves, rot, and the roots (length, spread, thickness, colour), with the soil look soilAfter(). The surroundings follow evaluate(B).env: frost when cold, heat shimmer when warm or hot, darkness inside the black bin, condensation on the walls of the sealed bin. A plant killed by heat reaches its end by day 7 (deadDay). Then the caption md.after ("14 NGÀY SAU").
6. Results in the side panel: the comparison table (md.compare: rows water, minerals, air, light, temperature, result; pot A always "Có" / "Thích hợp" / "Phát triển khỏe mạnh"), the height of each plant (app.heightNow), and a card "Quan sát chậu B" (app.observeTitle) that describes pot B: no missing factor → md.healthy; one cause → md.obs.<cause> (bullet lines per area: md.areas) or, for temperature, md.temp.<band> (range, result, look); several causes → every cause listed plus app.comboDead or app.comboWeak. Then app.conclusion. The roots must be visible at the end (a cut-away pot or the soil turning see-through).
Clicking a pot opens the information table md.info (age, height, leaves, variety, condition) at any time (app.tapPot).
Kept on purpose, do not fix: the temperature table follows the specification exactly (0–27 °C dies, 28–31 °C alive but not normal, 32–35 °C healthy, 36–39 °C alive but not normal, 40–60 °C dies within 7 days), even though the default is 28 °C. Several missing factors are combined: the worst effect decides and every cause is listed (evaluate).


-------------------------------------------------------------------------------------------------------------
EXPERIMENT 2: Trao đổi khí, nước và chất khoáng của thực vật với môi trường (a potted plant)
Logic: exp2. Texts: TEXT.exp2. Progress bar: md.steps (4 steps: CHẬU CÂY, TRAO ĐỔI KHÍ, TRAO ĐỔI NƯỚC VÀ CHẤT KHOÁNG, HOÀN THÀNH).
-------------------------------------------------------------------------------------------------------------
Scene: the observation table ("BÀN QUAN SÁT"). One green plant in a pot; do not name its species anywhere. It starts with dry soil and slightly pale, small leaves; the soil turns moist and the leaves fresh and full as the topics are done.
Tray (md.tray): the pot, a watering can, "Túi/khay đất có chất khoáng" (drawn as a fertiliser bag labelled "PHÂN BÓN"), a magnifier, a transparent box.

How it is played (the two topics can be done in either order):
1. Drag the pot onto the table (off the table: md.msg.potOff). Until then both topic buttons in the side panel are locked (topicState).
2. Click the leaf, the stem or the soil to read about that part (md.parts). Clicking the soil moves the camera to a soil cut-away that shows the roots (md.modes.root); the button "VỀ BÀN QUAN SÁT" (app.backToTable) at the bottom brings the camera back.
3. "TRAO ĐỔI KHÍ" (md.topics.air), then "HÔ HẤP" or "QUANG HỢP" (md.subs). The camera moves close to a leaf with O₂ and CO₂ molecules floating around it. Respiration happens in the dark (the light dims): drag O₂ into the leaf, then CO₂ from the leaf out. Photosynthesis happens in light (bright sun): drag CO₂ into the leaf, then O₂ from the leaf out. After the first move the gas that entered stays in the leaf and the leaf gives one back for the second move. The task sentences are md.prompt (promptKey); wrong moves get the decideGas message and the molecule floats back. When both processes are done the air topic is done.
4. "TRAO ĐỔI NƯỚC VÀ CHẤT KHOÁNG", then "NƯỚC" or "CHẤT KHOÁNG". Water: drag the watering can onto the soil. Minerals: drag the mineral bag onto the soil where the roots are. Show water and mineral beads rising from the roots through the stem to the leaves. Using a tool before its part is chosen, or in the wrong place, gives the decideTool message.
5. After one topic, the other topic's button is highlighted with the matching app sentence. When both are done the last step shows "HOÀN THÀNH": the side panel shows md.finish.title, the conclusion (md.conclusion), what was learned (md.learned, md.summary) and the button "TƯƠNG TÁC TỔNG HỢP" (md.finish.synthesis): all the flows at once (md.flows): gases in and out of the leaves, water and minerals from the soil up to the leaves. Afterwards the button reads md.finish.review.
Magnifier: dropped on the leaf, the stem or the soil it opens a round close-up window with a glow ring (app.magLeaf, magStem, magSoil); click it to put it away; elsewhere app.magOff.
Transparent box (optional): dropped on the plant it covers it and gases drift around inside (app.boxOn); click it to lift it (app.boxLifted). It lifts itself when a topic is chosen, so it never hides the leaves or the roots.


-------------------------------------------------------------------------------------------------------------
EXPERIMENT 3: 5 yếu tố cần thiết cho sự sống của động vật (chicks)
Logic: exp3 (uses temperature-bands). Texts: TEXT.exp3. Progress bar: md.steps (4 steps).
-------------------------------------------------------------------------------------------------------------
Scene: the lab table ("BÀN THÍ NGHIỆM") with two cages. Cage 1 (green frame) is the control: it always has food, water and a lit lamp, no lid, and is kept at 37 °C. Cage 2 (orange frame) is the one the student sets up.
Tray (md.tray): Chuồng 1, Chuồng 2, Gà con A, Gà con B, Nắp chuồng, Khay thức ăn, Bát nước, Đèn chiếu sáng.

How it is played:
1. Drag both cages onto the table. Each lands in its own place (cage 1 left, cage 2 right) wherever it is dropped on the table. Cage 1 arrives with its food tray, water bowl and lamp.
2. Drag "Gà con A" into cage 1 and "Gà con B" into cage 2 (wrong cage: md.msg.chickWrong). Chicks or tools before both cages: md.msg.placeCages.
3. With both chicks in, drag the food tray, water bowl, lamp and lid into cage 2, in any order. Whatever is not added is missing. The lid seals cage 2: no O₂, the glass fogs and drips with condensation. Before the start the lid can be clicked to lift it off again (openLid, app.lidOpened); the other items cannot be taken out (reset is the answer). Tools before both chicks: md.msg.placeChicks. A food tray, bowl or lamp on cage 1: md.msg.cage1Fixed; the lid on cage 1: md.msg.lidOnly2; elsewhere md.msg.<item>.
4. Cage 2's temperature: − and + by 1 °C, 0 to 60 °C, starting at 37 °C; holding repeats. Pressing cage 1's buttons changes nothing and shows md.msg.fixedTemp. Locked until both chicks are in (lockedKey gives the reason).
5. "BẮT ĐẦU QUAN SÁT" (md.startButton) opens the confirmation md.confirm ("BẮT ĐẦU" / "HỦY"). After starting nothing can be changed.
6. "NGÀY 1" to "NGÀY 7" (md.days). The chick in cage 2 changes its behaviour day by day: profileAt(outcome, day) gives activity, looking for food, looking for water, panting, stretched neck, spread wings, shivering, fluffed feathers, huddling, weakness, lying down, sleepiness, loud chirping, growth and paleness; envAt gives fog on the glass, darkness and heat or cold. Several causes show together. A chick that does not survive is shown gently: it lies down with its eyes closed and paler colours, and the text says "Không sống được sau 7 ngày". Cage 1's chick stays healthy all week and grows from 65 g to 75 g; cage 2's weight is WEIGHT_AFTER (an estimate). Then md.after.
7. "KẾT QUẢ THÍ NGHIỆM": the side panel has three tabs. "So sánh" (app.compareTitle): the comparison table of both cages (md.compare) and the conclusion. "Phân tích" (app.analysisTitle): how cage 2 was set up, what the chick did, and how each factor affected it (md.analysis, md.obs, md.temp, md.combo). "Hoàn thành" (app.doneTitle): the five factors, the final conclusion and the keywords (md.done, md.keywords), with a small paper-confetti celebration the first time it is opened.
Clicking chick A or B (in the tray or in the cage) opens its information table md.info (age, weight, sex, feather colour, breed, health). The chicks peep when placed and now and then while watched.
Kept on purpose, do not fix: the same temperature table as Experiment 1 (32–35 °C healthy), even though cage 1 is kept at 37 °C and cage 2 starts at 37 °C; cage 1 is always shown healthy. Scores per missing factor (LEVEL_OF): light 1, food 2, water and O₂ 3, too cold or too hot 5; they add up: 5 or more = does not survive, 3 or more = very weak, 2 = weak, 1 = not normal.


-------------------------------------------------------------------------------------------------------------
EXPERIMENT 4: Trao đổi nước, không khí và thức ăn của động vật với môi trường (white lab rat)
Logic: exp4. Texts: TEXT.exp4. Progress bar: md.steps (CHUỘT, LẤY VÀO, SỬ DỤNG, THẢI RA).
-------------------------------------------------------------------------------------------------------------
Scene: the observation table with a white lab rat.
Tray (md.tray): Chuột bạch, Khay thức ăn, Bát nước, Kính phóng đại.

How it is played (the two topics can be done in either order):
1. Drag "Chuột bạch" onto the table (off: md.msg.mouseOff). Until then both topic buttons are locked and the food tray, bowl and magnifier cannot be used (md.msg.mouseFirst).
2. Click the rat, or its tray card, to open the information table md.info (species, stage, condition), closed with "ĐÓNG".
3. "TRAO ĐỔI KHÍ": the rat turns side-on and becomes see-through, showing the airway from the nose and the lungs (a stomach and a bladder are drawn too). O₂ and CO₂ molecules float around it. Drag an O₂ molecule into the rat: it travels through the nose and the airway to the lungs. Then a CO₂ molecule appears in the lungs: drag it out of the body. Wrong moves get the decideGas message and the molecule floats back. There is no photosynthesis here: the rat is an animal. The tasks are promptKeys(): md.prompt.o2Task, then co2Ask and co2Task.
4. "TRAO ĐỔI NƯỚC, THỨC ĂN VÀ CHẤT THẢI": back to the outside view. Drag the food tray next to the rat: it walks over, eats, and the food in the tray goes down. Then drag the water bowl next to it: it drinks and the water goes down a little. Food first, then water (water first: md.prompt.foodTask). Too far from the rat: md.msg.foodOff / waterOff. Before this topic is chosen: app.chooseWfw. While the rat is walking, eating or drinking, any drop goes back with app.busy ("Em chờ chuột một chút nhé.").
5. After drinking, the caption "MỘT KHOẢNG THỜI GIAN SAU..." shows, the light dims and brightens three times, and the rat walks back to its place and rests (then call markDigested). The rest runs by itself; the student does nothing. A side-panel card "BÊN TRONG CƠ THỂ CHUỘT" (app.bodyTitle) shows the four lines of app.bodyFlows one by one. After the third line the rat leaves a few brown droppings on the table behind it, labelled "CHẤT CẶN BÃ" (call applyExcrete(state, 'waste')); after the fourth line a small yellow puddle of urine, labelled "NƯỚC TIỂU" (applyExcrete(state, 'urine')). The rat is not see-through in this part, and the waste stays on the table. (decideExcrete stays in the logic but students no longer drag the waste: this was my decision.)
6. When both topics are done: "THÍ NGHIỆM HOÀN THÀNH!" with md.finish.sub. The rat looks normal again and hops a little. Six streams of beads run at once with short labels: O₂, NƯỚC, THỨC ĂN going in; CO₂, CHẤT CẶN BÃ, NƯỚC TIỂU going out. The side panel shows the six ticked lines (md.finish.lines), "KẾT QUẢ QUAN SÁT" (md.result: six arrows and the diagram), the conclusion with its keywords (md.conclusion, md.keywords) and the table "BẢNG TỔNG HỢP" (app.learnedTitle, md.summary).
7. "XEM LẠI TƯƠNG TÁC" replays the six exchanges one after another (O₂ in, CO₂ out, water in, food in, waste out, urine out) with the long sentence of each over the rat; "DỪNG" freezes it, "TIẾP TỤC" goes on, "XEM LẠI" starts again (md.finish.controls).
Magnifier: on the rat, or on the food tray or bowl on the table: a round close-up; on the see-through rat it shows the label "PHỔI"; over the tray or bowl "THỨC ĂN" or "NƯỚC". Click it to put it away.
"VỀ BÀN QUAN SÁT" at the bottom of the gas view and of the results view brings the camera back to the table.
Progress: CHUỘT done when the rat is on the table; LẤY VÀO done when O₂, food and water are all in; SỬ DỤNG done after "MỘT KHOẢNG THỜI GIAN SAU..."; THẢI RA done when CO₂, waste and urine are all out (stepStates).


-------------------------------------------------------------------------------------------------------------
EXPERIMENT 5: Cơ quan sinh sản của thực vật có hoa và quá trình tạo quả, hạt (tomato flower)
Logic: exp5. Texts: TEXT.exp5. Progress bar: md.steps (Cấu tạo hoa, Thụ phấn, Thụ tinh, Quả, Hạt, Cây con).
-------------------------------------------------------------------------------------------------------------
Everything goes strictly in order; a step that is not open yet is locked. The last step "Cây con" always stays locked: the specification has no action there (seedlings belong to Experiment 6).
Tray (md.tray): Hoa cà chua, Kính lúp 3D, Que lấy phấn.

How it is played:
1. Drag "Hoa cà chua" onto the table (off: app.flowerOff). The magnifier or the stick before the flower: md.msg.placeFirst.
2. Click the flower to open its information table md.info (species, stage, colour, state, stamens, pistil), closed with an "X" button.
3. Drag the magnifier onto the flower: the middle of the flower is enlarged in a round window (click it to put it away). With the magnifier on the flower, the button "QUAN SÁT CẤU TẠO HOA" (md.buttons.structure) appears in the side panel. Press it.
4. The flower is cut lengthwise: the front half of the petals, sepals and ovary wall turns into a faint see-through ghost, the stamens and the pistil stay whole. A glowing dot sits by each part. Click the blinking dot, in this order: nhị, chỉ nhị, bao phấn, nhụy, đầu nhụy, vòi nhụy, bầu nhụy, noãn (OBS). Each click lights the part, the camera moves close and its name and description show (md.parts, md.desc). Clicking out of order shows app.obsOrder with the part that comes first. When the ovary is clicked, its wall turns clearer so the ovules show.
5. After all eight parts the button "THỰC HIỆN THỤ PHẤN" opens. Pressing it closes the flower again; the anthers glow softly and the stigma gets a glowing ring.
6. Drag "Que lấy phấn" to the anthers: the flower shakes a little, pollen falls, some sticks to the tip of the stick, and the stick's card now says "CÓ PHẤN" (app.loaded). The stick elsewhere: md.msg.collectWrong. Then drag the stick with pollen to the stigma: the pollen stays on the stigma, a soft "ting", and md.right says pollination happened. Dropped on a petal, the style or the ovary it is not pollination (md.msg.pollenWrong); over a petal a few grains fall and the stick keeps its pollen.
7. The flower is cut again and the camera moves to the pistil. Click the pollen grain on the stigma (elsewhere on the flower: md.msg.clickPollen): it germinates and a pollen tube grows. Drag the tip of the tube down along the style to the ovary; the tip follows the pointer along the style only; letting go far from the style stops it at the last good length with md.msg.tubeWrong. In the ovary, drag the tip onto one of the eight ovules (elsewhere: md.msg.ovuleWrong). That ovule is drawn bigger and see-through, the others fade. Then drag the light blue dot (the male cell, "TẾ BÀO SINH DỤC ĐỰC") into the middle of the ovule (elsewhere: md.msg.maleWrong). The pink female cell appears, the two meet, everything holds still for about 2 seconds, then the caption "THỤ TINH ĐÃ XẢY RA".
8. "BẮT ĐẦU QUAN SÁT SỰ TẠO QUẢ VÀ HẠT" (md.buttons.lapse) starts the fast forward. A "THỜI GIAN" card shows md.days: Ngày 0, 3, 7, 14, 21, 30. The petals wilt and fall, the ovary swells. At Ngày 7 an arrow "BẦU NHỤY → QUẢ" shows, then the view changes to a whole tomato plant: stem, toothed compound leaves, bunches of yellow flowers, a few green and red fruits, and the roots shown below the soil. The fruit we follow hangs on a branch, labelled "QUẢ". Button "TIẾP TỤC TUA NHANH".
9. At Ngày 14 the picture stops and the fruit blinks. Click the green fruit: it turns see-through, a magnifier appears over it and shows the ovules growing into seeds. "TIẾP TỤC TUA NHANH" again: the fruit grows on the branch and turns from green to yellow to red.
10. At Ngày 30 the fruit is ripe. Click it: it is picked, laid on a plate and cut in half. The left half shows the skin, the flesh, the central core, four jelly chambers and the seeds. A magnifier enlarges the right half with the labels "Thịt quả", "Phần dịch nhầy" and "HẠT". One enlarged seed stands left of the plate.
11. "XEM KẾT QUẢ" (app.seeResults): the side panel shows "HOÀN THÀNH", the nine numbered conclusions, the knowledge diagram and the closing chain md.finish.chain.


-------------------------------------------------------------------------------------------------------------
EXPERIMENT 6: Sự hình thành cây con từ hạt, rễ, thân và lá (four pots)
Logic: exp6. Texts: TEXT.exp6. Progress bar: md.steps (8 steps).
-------------------------------------------------------------------------------------------------------------
Index 0 to 3 is both the pot and its sample: 0 mung bean seed (hạt), 1 sweet potato root tuber (rễ), 2 potato tuber with eyes (thân), 3 kalanchoe leaf (lá). The student may use 1, 2, 3 or all 4 pots.
Tray: 10 cards: the 4 samples (md.samples), the 4 pots (md.pots, already filled with soil), the watering can and the magnifier (md.tools). The tray scrolls. The table has four labelled places (md.places).

How it is played:
1. Drag the pots you want onto their labelled places (wrong place: md.msg.potWrong, "Hãy đặt chậu vào đúng vị trí."; right: md.right.pot).
2. Drag each sample into its own pot: seed → pot 1, root → pot 2, potato → pot 3, leaf → pot 4. Wrong pot: md.msg.wrong<i> (it names the right pot). If the sample's pot is not on the table yet: app.potFirst. Right: md.right.sample<i>.
3. Drag the watering can onto a pot that has its sample: water pours, the soil darkens, and md.right.water shows with "[số]" replaced by the pot number. Outside a pot, or on a pot without its sample: md.msg.waterOff. Each pot is watered once.
4. The magnifier on a pot that has its sample gives a close-up and names it (md.lens: HẠT ĐẬU XANH, RỄ KHOAI LANG, MẮT KHOAI TÂY, MÉP LÁ THUỐC BỎNG); on an empty pot app.lensEmpty; elsewhere app.lensOff. Click it to put it away. It only looks and never changes anything.
5. As soon as at least one pot is ready (on the table, with its sample, watered), the button "▶ BẮT ĐẦU QUAN SÁT" (md.start) opens; until it is pressed, more pots may still be added. Pressing it: the ready pots (state.active) grow together through NGÀY 0, 2, 4, 7, 14, shown in a "THỜI GIAN" card (app.timeTitle); the other pots stay still. After the start the table is locked (app.locked): to use more pots, press LÀM LẠI THÍ NGHIỆM. At day 2, if the bean pot is growing: md.right.germ ("Hạt bắt đầu nảy mầm."). Clicking a growing pot moves the camera close to it (md.zoom); the back button (md.back, or app.backSome when fewer than 4 pots are used) returns.
   What grows: the bean seed splits and sends down a root, then a stem with two seed leaves and then true leaves; the sweet potato root sends up shoots with leaves; the potato tuber sprouts from its eyes; the kalanchoe leaf grows small plantlets with tiny roots in the notches along its edge.
6. At NGÀY 14 the picture stops: the plantlets have formed in the pots used, and for each one a sentence md.right.made[i] shows ("Cây con được hình thành từ …"). The tray turns into the cards HẠT, RỄ, THÂN, LÁ (md.classify), only those of the pots used. Drag each card onto the right plant: HẠT → bean, RỄ → sweet potato, THÂN → potato, LÁ → kalanchoe. Right: the card stays, md.right.classOne ("Chính xác!"). Wrong: it goes back with md.msg.classWrong ("Chưa đúng. Hãy quan sát lại thí nghiệm."). All right: md.right.classAll, or app.classAllSome when fewer than 4 pots are used.
7. The button "TIẾP TỤC TUA NHANH" (app.keepGoing) appears. Pressing it: the plants grow through CÂY CON → CÂY LỚN DẦN → CÂY TRƯỞNG THÀNH (md.stages).
8. The side panel shows "KẾT QUẢ THÍ NGHIỆM" (md.result), the comparison table (md.table, md.compare), the diagram chains and the conclusion "Cây con có thể được hình thành từ hạt, rễ, thân hoặc lá. Cây con lớn lên và phát triển thành cây trưởng thành.", listing only the pots used. On the table, a paper tag over each pot used shows where its plant came from (for example "HẠT → CÂY ĐẬU XANH"). The progress bar is complete.
Progress: a preparation step counts as done as soon as one pot has it (stepStates).


-------------------------------------------------------------------------------------------------------------
EXPERIMENT 7: Sinh sản và vòng đời của động vật đẻ trứng (butterfly)
Logic: exp7. Texts: TEXT.exp7. Progress bar: md.steps (8 steps).
-------------------------------------------------------------------------------------------------------------
Scene: a garden corner on the table: a host plant with a big leaf on the right, a perch branch, and a pink flower. Everything goes strictly in order.
Tray (md.tools): bướm đực, bướm cái, kính lúp, lá cây, thước đo. The side panel shows the current task and stage; from the egg laying on it also shows a "THỜI GIAN" card with md.days: NGÀY 0, 3, 7, 14, 18, 28.

How it is played:
1. Drag the male and the female butterfly into the garden. Outside the garden: md.msg.maleOff / femaleOff ("Hãy đặt bướm vào khu vực quan sát."). Each flies in and lands on the perch branch; when both are there they settle a little apart on the same branch.
2. Press and drag the male on the branch toward the female (inside the 3D scene). Let go too far away: he flies back to his spot with md.msg.maleFar. Close enough (about one body length): the two face each other and mate, with the label "GIAO PHỐI".
3. The fertilization view: a simple diagram in a paper card: a sperm swims to the egg, they join, a glow, "TRỨNG ĐÃ THỤ TINH" (md.fert, md.labels, md.right.fert). The button "▶ TIẾP TỤC" returns to the garden (applyContinue).
4. The card "BƯỚM CÁI" is active again: drag it onto the big leaf. The female flies to the underside of the leaf, lays a cluster of eggs and flies away; the male flies away too. Off the leaf: md.msg.femaleLeaf ("Hãy đặt bướm cái lên lá cây.").
5. With eggs on the leaf, "▶ CHUYỂN SANG GIAI ĐOẠN NỞ" opens at once. Optionally, the magnifier on the eggs first shows them large, with the mark "ĐÃ QUAN SÁT TRỨNG ✓". Click the magnifier to put it away. The magnifier never blocks progress.
6. Press the hatch button: NGÀY 3 the eggs darken; NGÀY 7 a shell cracks and one caterpillar crawls out and round the leaf edge to the top of the leaf. The empty shells stay.
7. Drag "LÁ CÂY" near the caterpillar (too far: md.msg.leafFar): a fresh leaf drops onto the big leaf, the caterpillar crawls to its edge and eats, and bites are cut out of the leaf edge one after another. After this first meal the caterpillar grows by itself through 3 moults, leaving its pale old skin behind each time; a "SÂU NON LỚN LÊN" card (app.moultTitle) lights LẦN 1, 2, 3 (md.moultLine).
8. From hatching until it becomes a pupa, the ruler can be dragged near the caterpillar (too far: md.msg.rulerFar): it lies along the body, follows it, and shows the length in mm: 3, 8, 16, 28, then 42 mm when big enough (LENGTH_MM). The reading changes after each moult. Click the reading to put the ruler away; it is put away by itself at the pupation.
9. When big enough the caterpillar stops eating, walks over the leaf, the stalk and the stem up to the perch branch, hangs under it in a J shape, and turns into a pupa (sparkles for the last moult). md.right says it has become a pupa; the time bar reaches NGÀY 14.
10. "[ MẶT CẮT 3D ]" (md.buttons.cut) opens. Optionally the magnifier on the pupa first gives a close-up and the time bar reaches NGÀY 18. Pressing the cut button: the case turns about 70% see-through, md.right says the whole body inside is turning into a butterfly, and 4 glowing dots show the forming wings, compound eyes, jointed legs and proboscis, spread apart. Clicking a dot lights that part with its name (md.parts); clicking elsewhere shows md.msg.partOff. Clicking the dots is optional.
11. Once the cut has been shown, "▶ TUA NHANH THỜI GIAN VŨ HÓA" (md.buttons.emerge) opens. Pressing it: the case darkens, turns clear with a butterfly shape inside, and cracks; the new butterfly crawls out with small wet wings, the wings grow to full size, dry and spread (about 20 to 30 seconds in all). md.right: "Bướm thoát khỏi vỏ nhộng, giương cánh khô ráo, sẵn sàng bay." It flies to the pink flower and drinks nectar (app.nectar). The empty case stays. NGÀY 28.
12. The tray turns into 4 shuffled cards TRỨNG, SÂU NON, NHỘNG, BƯỚM TRƯỞNG THÀNH (md.sort). Drag each card into VỊ TRÍ 1 to 4, paper pads on the table, in life-cycle order. Right: the card stays. Wrong: it goes back with md.msg.sortWrong and the hint chain app.hintChain stays in the side panel.
13. All four right: "HOÀN THÀNH THÍ NGHIỆM" (md.finish), the diagram (md.diagram) lights up box by box, and the conclusion. The progress bar is complete.
Progress: the last two steps (NHỘNG and BƯỚM TRƯỞNG THÀNH) become done together when the adult has come out (stepStates). The new butterfly's sex is not stated; draw it like the male.


-------------------------------------------------------------------------------------------------------------
EXPERIMENT 8: Sinh sản và vòng đời của heo (pig)
Logic: exp8. Texts: TEXT.exp8. Progress bar: md.steps (9 steps).
-------------------------------------------------------------------------------------------------------------
The specification first used a cat; the animal is now a pig. Inside the logic some names still say cat or kitten (decideCat, kitten, kittenClicked…): they mean the pigs and the piglet. Pig facts used (please keep): about 114 days in the mother; embryo marks Ngày 0, 10, 20, 30; fetus marks Ngày 30, 70, Gần ngày sinh; a newborn piglet already has its eyes open. The phases (PH) go strictly in order. At the end of each phase the side panel shows md.msg.phaseDone ("Em đã hoàn thành giai đoạn này.") and a "▶ TIẾP TỤC" button right under the stage name (advance).
Tray (md.tools): heo đực, heo cái, kính phóng đại. A short tap on a pig card (without dragging) opens that pig's information table md.info.

How it is played:
1. Drag the boar and the sow onto the table, in either order; they stand in fixed places facing each other. Off the table: md.msg.maleOff / femaleOff. With both placed, "▶ BẮT ĐẦU QUAN SÁT SỰ SINH SẢN VÀ VÒNG ĐỜI" lights up; pressed earlier it shows app.startLocked.
2. Phase 1 (identify): click the boar, then the sow. Each right click glows the pig, shows its label and information. A click elsewhere: md.msg.identifyWrong ("Hãy quan sát và xác định đúng heo đực hoặc heo cái.").
3. Phase 2 (cells): the scene changes to a soft purple backdrop, as if inside the body. The pigs stand left and right on their areas (app.maleArea, femaleArea); in the middle a dish holds a few swimming sperm and one egg. Pressing a sperm or the egg names it (md.cellInfo). Drag a sperm into the boar's area and the egg into the sow's area (wrong: md.msg.spermWrong / eggWrong). All four are needed: look at the sperm, look at the egg, place the sperm, place the egg.
4. Phase 3 (fertilization): one big egg in the middle, 10 sperm swimming around. Clicking the egg: md.msg.eggClick. Drag one sperm close to the egg: it swims in, the egg glows, the two cells join, the others fade, and the caption "THỤ TINH ĐÃ XẢY RA". Let go too far: md.msg.spermFar ("Hãy đưa tinh trùng đến trứng.").
5. Phase 4 (zygote): the zygote in the middle. Drag the magnifier onto it (this counts as observing it). Click the magnifier ring to put it away, then click the zygote. The button "▶ THEO DÕI HỢP TỬ PHÁT TRIỂN" appears at the top of the panel.
6. Phase 5 (embryo): a time bar with 4 marks (md.marks): Ngày 0, Ngày 10, Ngày 20, Ngày 30. The first mark plays by itself; a mark opens when the one before it has been seen. The student clicks a mark or drags the slider; the picture follows the slider while dragging, and on release the slider goes to the nearest mark. Dragging past the last open mark stops the slider at that mark and shows md.msg.markLocked ("Hãy hoàn thành mốc trước để tiếp tục quan sát."). The cells divide, gather into a ball and curl into a small body with a head (simple shapes). At Ngày 30, drag the magnifier onto the embryo (earlier: app.lensEmbryoEarly). The same slider is used in phases 6, 8 and 9.
7. Phase 6 (fetus): marks Ngày 30, Ngày 70, Gần ngày sinh. The fetus floats in a pink bubble that stands for the mother's body. Click its head, body, legs and tail; the panel ticks each one (the ears can be clicked too but are not needed). After Gần ngày sinh, the magnifier on the fetus (earlier: app.lensFetusEarly).
8. Phase 7 (birth): the camera pulls back, a soft fade, and the garden table returns with the sow and her newborn piglet (eyes open). Click the piglet (elsewhere: md.msg.kittenOff, "Hãy nhấp vào heo con để quan sát."). Then the magnifier on the piglet: eyes, ears, legs and body light up one after another with their names (md.newborn). Magnifier before the click: app.kittenFirst.
9. Phase 8 (piglet grows): marks 1 tuần, 2 tuần, 1 tháng, 2 tháng. The piglet grows, walks more steadily and starts to eat. After 2 tháng and a short pause, three piglets (newborn, 1 month, 2 months) stand side by side. Click each: it grows a little, gets a size frame and its information sentence (app.compareInfo, md.markInfo). All three are needed.
10. Phase 9 (adult): marks 2 tháng, 6 tháng, 1 năm. The piglet grows into an adult next to the sow; each mark lists a few traits on the right (md.markInfo).
11. Sorting: the tray turns into 8 shuffled cards (md.sort). Drag each into the numbered slots 1 to 8 on the table (two rows: 1–4 left to right, 5–8 right to left), in order from TINH TRÙNG + TRỨNG to HEO TRƯỞNG THÀNH. The sow and the piglet are hidden meanwhile. Right cards stay; wrong ones go back with md.msg.sortWrong.
12. All 8 right: arrows light up between the slots one after another; the side panel shows "HOÀN THÀNH THÍ NGHIỆM!" with its first closing sentence, the overall diagram lighting up step by step, the conclusion, then "KẾT THÚC THÍ NGHIỆM", "HOÀN THÀNH ✓" and the second closing sentence (md.finish). The button "XEM LẠI THÍ NGHIỆM" opens a read-only review in the side panel: a list of the nine stages, each with its sentences. The 3D picture is not replayed, nothing in the progress changes, and drops are ignored while reviewing.
The magnifier works on any object (decideLens), but it only counts for the main object of the phase, and only when the phase allows it (applyLens, lensEarly).


=============================================================================================================
APPENDIX A: THE RULES (pure JavaScript, one module per file)
=============================================================================================================
Port these into src/lib/logic/ as ES modules. Change only the wrapper: replace the (function (root, factory) {…}) part with named exports of the same functions and constants (exp1 and exp3 import temperature-bands instead of receiving it as deps.bands). Keep every function, every number and every comment; do not change the rules. TypeScript types may be added in a .d.ts file or with JSDoc. In the comments, "md" means the specification the site was first built from, and "the user" means me. Every key in a msg or promptKey value is a text in APPENDIX B (see "Message keys" in PART 1).

----- temperature-bands.js (src/lib/logic/temperature-bands.js) -----
```js
/* ONE temperature table for every experiment (Experiment 1 plants, Experiment 3 chicks).
   It is kept EXACTLY as written in the md (section 27 of Experiment 1, section 32 of Experiment 3):

        0–27 °C   too cold      – cannot survive
       28–31 °C   cool          – alive but not normal
       32–35 °C   ideal         – healthy
       36–39 °C   warm          – alive but not normal
       40–60 °C   too hot       – cannot survive (after 7 days)

   The md contradicts itself here (e.g. plant pot A is called "suitable 20–30 °C", the default is 28 °C, the
   control chick cage is 37 °C). You chose to follow the md exactly. If you ever want to change the rules,
   edit the numbers below – nothing else needs to change. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { root.Lab = root.Lab || {}; root.Lab.logic = root.Lab.logic || {}; root.Lab.logic.temperatureBands = api; }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var BANDS = [
    { id: 'cold', min: 0, max: 27 },
    { id: 'cool', min: 28, max: 31 },
    { id: 'ideal', min: 32, max: 35 },
    { id: 'warm', min: 36, max: 39 },
    { id: 'hot', min: 40, max: 60 }
  ];
  var MIN = 0, MAX = 60;

  function bandOf(t) {
    t = Math.round(Math.max(MIN, Math.min(MAX, Number(t))));
    for (var i = 0; i < BANDS.length; i++) if (t >= BANDS[i].min && t <= BANDS[i].max) return BANDS[i];
    return BANDS[BANDS.length - 1];
  }
  function rangeLabel(id) {
    for (var i = 0; i < BANDS.length; i++) if (BANDS[i].id === id) return BANDS[i].min + '–' + BANDS[i].max + '°C';
    return '';
  }

  return { BANDS: BANDS, MIN: MIN, MAX: MAX, bandOf: bandOf, rangeLabel: rangeLabel };
});
```

----- exp1.js (src/lib/logic/exp1.js) -----
```js
/* Experiment 1 – pure logic (no 3D, no DOM): what a drop does, when steps unlock, and what happens to
   the plant after 14 days. Written to run both in the browser and in Node (tests). */
(function (root, factory) {
  var deps = (typeof module === 'object' && module.exports)
    ? { bands: require('./temperature-bands.js') }
    : { bands: root.Lab.logic.temperatureBands };
  var api = factory(deps);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Lab.logic.exp1 = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (deps) {
  'use strict';
  var bands = deps.bands;

  var SCORE = { healthy: 0, abnormal: 1, weak: 2, dying: 3, dead: 5 };
  var DEFAULT_TEMP = 28;                     // md: default 28 °C

  /* What the plant looks like on day 0 (md: 15-day-old bean, 10 cm, 5 green leaves, white roots). */
  var INITIAL_VISUAL = {
    height: 10, leafScale: 1, leafColor: 'green', stemColor: 'stemGreen', stem: 1, droop: 0, wilt: 0, leafDrop: 0, rot: 0,
    root: { len: 0.62, spread: 1, thick: 1, sparse: 0, wave: 0, color: 'cream' }
  };

  /* How each single cause changes the plant after 14 days (numbers only; the words live in content/exp1.vi.js). */
  var FX = {
    healthy: { level: 'healthy', height: 25, leafScale: 1.55, leafColor: 'green', stemColor: 'stemGreen', stem: 1.15, droop: 0, wilt: 0, leafDrop: 0, rot: 0,
      root: { len: 1, spread: 1.15, thick: 1.15, sparse: 0, wave: 0, color: 'cream' } },
    minerals: { level: 'weak', height: 14, leafScale: 0.8, leafColor: 'paleYellow', stemColor: 'paleGreen', stem: 0.5, droop: 0.2, wilt: 0.2, leafDrop: 0, rot: 0,
      root: { len: 0.36, spread: 0.7, thick: 0.5, sparse: 0.65, wave: 0.15, color: 'cream' } },
    water: { level: 'dead', height: 9, leafScale: 0.72, leafColor: 'brownYellow', stemColor: 'brownGreen', stem: 0.55, droop: 1, wilt: 1, leafDrop: 0.25, rot: 0,
      root: { len: 0.3, spread: 0.7, thick: 0.35, sparse: 0.5, wave: 1, color: 'shrivel' } },
    light: { level: 'dying', height: 30, leafScale: 0.75, leafColor: 'white', stemColor: 'paleYellow', stem: 0.45, droop: 0.45, wilt: 0.4, leafDrop: 0.1, rot: 0,
      root: { len: 0.42, spread: 0.7, thick: 0.5, sparse: 0.55, wave: 0.2, color: 'cream' } },
    air: { level: 'dead', height: 12, leafScale: 0.9, leafColor: 'brownGreen', stemColor: 'stemGreen', stem: 0.7, droop: 0.7, wilt: 0.6, leafDrop: 0.92, rot: 0.95,
      root: { len: 0.45, spread: 0.75, thick: 0.65, sparse: 0.3, wave: 0.3, color: 'rotRoot' } },
    cold: { level: 'dead', height: 10, leafScale: 0.95, leafColor: 'bruised', stemColor: 'bruised', stem: 0.85, droop: 0.9, wilt: 0.7, leafDrop: 0.2, rot: 0.1,
      root: { len: 0.4, spread: 0.6, thick: 0.6, sparse: 0.35, wave: 0.1, color: 'dark' } },
    cool: { level: 'abnormal', height: 16, leafScale: 1.15, leafColor: 'yellowGreen', stemColor: 'stemGreen', stem: 0.85, droop: 0.08, wilt: 0.05, leafDrop: 0, rot: 0,
      root: { len: 0.7, spread: 0.85, thick: 0.8, sparse: 0.15, wave: 0, color: 'cream' } },
    warm: { level: 'abnormal', height: 17, leafScale: 1.2, leafColor: 'yellowGreen2', stemColor: 'stemGreen', stem: 0.85, droop: 0.32, wilt: 0.3, leafDrop: 0, rot: 0,
      root: { len: 0.72, spread: 0.9, thick: 0.8, sparse: 0.1, wave: 0.1, color: 'cream' } },
    hot: { level: 'dead', height: 11, leafScale: 0.85, leafColor: 'brown', stemColor: 'brownGreen', stem: 0.55, droop: 1, wilt: 1, leafDrop: 0.3, rot: 0,
      root: { len: 0.3, spread: 0.7, thick: 0.35, sparse: 0.5, wave: 1, color: 'shrivel' } }
  };

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  /* ---------------- state ---------------- */
  function initialState() {
    return {
      phase: 'initial',                                  // initial → plantPlacement → conditionSetup → experimentRunning → observation
      placed: { A: false, B: false },
      B: { water: false, minerals: true, air: true, light: true, temperature: DEFAULT_TEMP },
      tools: { watered: false, gravelUsed: false, blackBin: false, clearBin: false }
    };
  }

  var WRONG = { water: 'water', gravel: 'gravel', blackBin: 'blackBin', clearBin: 'clearBin' };

  /* Decides what dropping `item` on `zone` ('potA' | 'potB' | 'bench' | null) does. Never changes the state. */
  function decideDrop(state, item, zone) {
    if (state.phase === 'experimentRunning' || state.phase === 'observation') return { ok: false, msg: 'locked' };
    if (item === 'potA' || item === 'potB') {
      var w = item === 'potA' ? 'A' : 'B';
      if (state.placed[w]) return { ok: false, msg: null };
      if (zone === 'bench' || zone === 'potA' || zone === 'potB') return { ok: true, action: 'place' + w };
      return { ok: false, msg: 'potOffTable' };
    }
    if (!(state.placed.A && state.placed.B)) return { ok: false, msg: 'placePotsFirst' };
    if (zone === 'potA') return { ok: false, msg: 'toolOnControl' };
    if (zone !== 'potB') return { ok: false, msg: WRONG[item] || 'water' };
    if (item === 'blackBin' && state.tools.blackBin) return { ok: false, msg: null };
    if (item === 'clearBin' && state.tools.clearBin) return { ok: false, msg: null };
    return { ok: true, action: item };
  }

  function apply(state, action) {
    var s = state;
    switch (action) {
      case 'placeA': s.placed.A = true; break;
      case 'placeB': s.placed.B = true; break;
      case 'water': s.B.water = true; s.tools.watered = true; break;
      case 'gravel': s.B.minerals = false; s.tools.gravelUsed = true; break;
      case 'blackBin': s.B.light = false; s.tools.blackBin = true; break;
      case 'clearBin': s.B.air = false; s.tools.clearBin = true; break;
      default: break;
    }
    if (s.placed.A && s.placed.B) s.phase = 'conditionSetup';
    else if (s.placed.A || s.placed.B) s.phase = 'plantPlacement';
    return s;
  }

  /* [-] / [+] on the thermostat. Locked until both pots are on the table and after the start. */
  function canChangeTemperature(state) { return state.phase === 'conditionSetup'; }
  function changeTemperature(state, delta) {
    if (!canChangeTemperature(state)) return false;
    var t = Math.max(bands.MIN, Math.min(bands.MAX, state.B.temperature + delta));
    if (t === state.B.temperature) return false;
    state.B.temperature = t; return true;
  }
  function canStart(state) { return state.phase === 'conditionSetup'; }
  function start(state) { if (!canStart(state)) return false; state.phase = 'experimentRunning'; return true; }
  function finish(state) { if (state.phase !== 'experimentRunning') return false; state.phase = 'observation'; return true; }

  /* 4 steps of the progress bar → 'done' | 'active' | 'locked' */
  function stepStates(state) {
    switch (state.phase) {
      case 'conditionSetup': return ['done', 'active', 'locked', 'locked'];
      case 'experimentRunning': return ['done', 'done', 'active', 'locked'];
      case 'observation': return ['done', 'done', 'done', 'active'];
      default: return ['active', 'locked', 'locked', 'locked'];
    }
  }

  /* ---------------- soil look ---------------- */
  function setupSoil(B) {                                 // while the student is setting things up
    if (B.minerals) return B.water ? 'moist' : 'rich';
    return B.water ? 'gravelMoist' : 'gravel';
  }
  function soilAfter(B, band) {                           // after 14 days
    if (band === 'cold') return B.minerals ? 'frozen' : 'gravel';
    if (!B.water) return B.minerals ? 'dry' : 'gravel';
    if (!B.air) return B.minerals ? 'soggy' : 'gravelMoist';
    return B.minerals ? 'moist' : 'gravelMoist';
  }

  /* ---------------- outcome ---------------- */
  function mergeVisual(causes, level) {
    var list = causes.map(function (c) { return FX[c]; });
    var dom = list.slice().sort(function (a, b) { return SCORE[b.level] - SCORE[a.level]; })[0];
    var v = clone(dom);
    function pick(fn, key) { return fn.apply(null, list.map(function (f) { return f[key]; })); }
    function pickRoot(fn, key) { return fn.apply(null, list.map(function (f) { return f.root[key]; })); }
    v.height = pick(Math.min, 'height');
    v.droop = pick(Math.max, 'droop'); v.wilt = pick(Math.max, 'wilt'); v.leafDrop = pick(Math.max, 'leafDrop'); v.rot = pick(Math.max, 'rot');
    v.leafScale = pick(Math.min, 'leafScale'); v.stem = pick(Math.min, 'stem');
    v.root.len = pickRoot(Math.min, 'len'); v.root.thick = pickRoot(Math.min, 'thick'); v.root.spread = pickRoot(Math.min, 'spread');
    v.root.sparse = pickRoot(Math.max, 'sparse'); v.root.wave = pickRoot(Math.max, 'wave');
    if (list.some(function (f) { return f.root.color === 'rotRoot'; })) v.root.color = 'rotRoot';
    if (level === 'dead') {
      v.droop = Math.max(v.droop, 0.9); v.wilt = Math.max(v.wilt, 0.85);
      if (dom.level !== 'dead') { v.leafColor = 'brown'; v.stemColor = 'brownGreen'; }
    } else if (level === 'dying') {
      v.droop = Math.max(v.droop, 0.5); v.wilt = Math.max(v.wilt, 0.45);
    }
    return v;
  }

  /* Reads ALL five conditions (never just one) and returns what the plant looks like after 14 days. */
  function evaluate(B) {
    var band = bands.bandOf(B.temperature).id, causes = [];
    if (!B.water) causes.push('water');
    if (!B.air) causes.push('air');
    if (!B.light) causes.push('light');
    if (!B.minerals) causes.push('minerals');
    if (band !== 'ideal') causes.push(band);
    var score = causes.reduce(function (s, c) { return s + SCORE[FX[c].level]; }, 0);
    var level = score >= 5 ? 'dead' : score >= 3 ? 'dying' : score >= 2 ? 'weak' : score >= 1 ? 'abnormal' : 'healthy';
    var visual = causes.length === 0 ? clone(FX.healthy) : causes.length === 1 ? clone(FX[causes[0]]) : mergeVisual(causes, level);
    return {
      band: band, causes: causes, score: score, level: level,
      key: causes.length === 0 ? 'healthy' : causes.length === 1 ? causes[0] : 'combo',
      visual: visual,
      deadDay: level === 'dead' ? (causes.indexOf('hot') >= 0 ? 7 : 14) : null,
      soil: soilAfter(B, band),
      env: { cold: band === 'cold', hot: band === 'hot' || band === 'warm', dark: !B.light, sealed: !B.air },
      temperature: B.temperature
    };
  }

  /* how far the change has come after `day` days (0..1). Plants that die by day 7 reach full effect by day 7. */
  function progressAt(day, outcome) {
    var span = outcome.deadDay === 7 ? 7 : 14, k = Math.max(0, Math.min(1, day / span));
    return k * k * (3 - 2 * k) * 0.35 + k * 0.65;        // gentle S-curve mixed with a straight line
  }

  return {
    DEFAULT_TEMP: DEFAULT_TEMP, INITIAL_VISUAL: INITIAL_VISUAL, FX: FX, SCORE: SCORE,
    initialState: initialState, decideDrop: decideDrop, apply: apply,
    canChangeTemperature: canChangeTemperature, changeTemperature: changeTemperature,
    canStart: canStart, start: start, finish: finish, stepStates: stepStates,
    setupSoil: setupSoil, evaluate: evaluate, progressAt: progressAt
  };
});
```

----- exp2.js (src/lib/logic/exp2.js) -----
```js
/* Experiment 2 – pure logic (no 3D, no DOM): what a drop does, which parts are locked or open, and how the two
   topics (gas exchange; water and minerals) can be done in any order. Runs in the browser and in Node (tests). */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { root.Lab = root.Lab || {}; root.Lab.logic = root.Lab.logic || {}; root.Lab.logic.exp2 = api; }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  /* The two gas processes, two moves each (md sections 17–20, 24–27).
     resp  = hô hấp:    O₂ from the environment into the leaf, then CO₂ from the leaf out to the environment.
     photo = quang hợp: CO₂ from the environment into the leaf, then O₂ from the leaf out to the environment. */
  var STEPS = {
    resp: [{ gas: 'o2', from: 'env', to: 'leaf', flag: 'o2In' }, { gas: 'co2', from: 'leaf', to: 'env', flag: 'co2Out' }],
    photo: [{ gas: 'co2', from: 'env', to: 'leaf', flag: 'co2In' }, { gas: 'o2', from: 'leaf', to: 'env', flag: 'o2Out' }]
  };
  var PROCESSES = ['resp', 'photo'];

  function initialState() {
    return {
      placed: false,                                   // plantPlaced
      topic: null,                                     // selectedMainTopic: 'air' | 'water' | null
      process: null,                                   // the gas process being watched: 'resp' | 'photo' | null
      part: null,                                      // the water/mineral part being done: 'water' | 'minerals' | null
      resp: { step: 0, o2In: false, co2Out: false, done: false },
      photo: { step: 0, co2In: false, o2Out: false, done: false },
      water: false, minerals: false,                   // waterCompleted, mineralsCompleted
      airDone: false, wmDone: false, finished: false,  // airExchangeCompleted, waterMineralExchangeCompleted, experimentCompleted
      box: false                                       // the transparent box is over the plant
    };
  }

  /* ---------------- topics and parts ---------------- */
  function topicState(s, topic) {
    if (!s.placed) return 'locked';
    if (topic === 'air' ? s.airDone : s.wmDone) return 'done';
    return s.topic === topic ? 'active' : 'open';
  }
  function selectTopic(s, topic) {
    if (!s.placed || (topic !== 'air' && topic !== 'water')) return false;
    s.topic = topic; s.process = null; s.part = null;
    return true;
  }
  function selectProcess(s, p) {
    if (s.topic !== 'air' || PROCESSES.indexOf(p) < 0 || s[p].done) return false;
    s.process = p; return true;
  }
  function selectPart(s, part) {
    if (s.topic !== 'water' || (part !== 'water' && part !== 'minerals') || s[part]) return false;
    s.part = part; return true;
  }
  /* state of the four small buttons inside the two topics: 'open' | 'active' | 'done' */
  function subState(s, name) {
    var done = name === 'resp' || name === 'photo' ? s[name].done : s[name];
    if (done) return 'done';
    return (name === 'resp' || name === 'photo' ? s.process : s.part) === name ? 'active' : 'open';
  }

  /* ---------------- gas moves ---------------- */
  function currentMove(s) {
    if (!s.process || s[s.process].done) return null;
    return STEPS[s.process][s[s.process].step];
  }
  /* which md sentence to show for the current move (also the task shown to the student) */
  function promptKey(s) {
    if (!s.process) return null;
    return s.process + 'Prompt' + (s[s.process].step + 1);
  }
  /* The student dropped molecule `gas` ('o2' | 'co2') that started in `from` ('env' | 'leaf') at `to` ('env' | 'leaf' | 'off'). */
  function decideGas(s, gas, from, to) {
    if (!s.process) return { ok: false, msg: 'chooseProcess' };
    var move = currentMove(s);
    if (!move || to === 'off') return { ok: false, msg: null };
    if (gas === move.gas && from === move.from && to === move.to) return { ok: true, action: 'gas', move: move };
    if (from === to) return { ok: false, msg: null };                                   // moved around in the same place: nothing to say
    var p = s.process, first = s[p].step === 0;
    if (first && to === 'leaf' && gas !== move.gas) return { ok: false, msg: p + 'WrongIn' };         // the wrong gas into the leaf
    if (!first && from === 'leaf' && to === 'env' && gas !== move.gas) return { ok: false, msg: p + 'WrongOut' };   // the wrong gas out of the leaf
    return { ok: false, msg: promptKey(s) };
  }
  /* records the move; returns what became complete */
  function applyGas(s) {
    var move = currentMove(s), out = { processDone: null, airDone: false, finished: false };
    if (!move) return out;
    var p = s.process, st = s[p];
    st[move.flag] = true; st.step++;
    if (st.step >= 2) {
      st.done = true; out.processDone = p; s.process = null;
      if (s.resp.done && s.photo.done && !s.airDone) { s.airDone = true; out.airDone = true; }
      out.finished = checkFinish(s);
    }
    return out;
  }

  /* ---------------- tools dropped from the tray ---------------- */
  /* zone: 'table' | 'plant' | 'leaf' | 'stem' | 'soil' | null */
  function decideTool(s, tool, zone) {
    if (tool === 'pot') {
      if (s.placed) return { ok: false, msg: null };
      return zone === 'table' || zone === 'plant' ? { ok: true, action: 'place' } : { ok: false, msg: 'potOff' };
    }
    if (!s.placed) return { ok: false, msg: 'potOff' };
    var onPlant = zone === 'plant' || zone === 'leaf' || zone === 'stem' || zone === 'soil';
    if (tool === 'water') {
      if (s.water) return { ok: false, msg: null };
      if (s.topic !== 'water' || s.part !== 'water') return { ok: false, msg: 'waterWhen' };
      return zone === 'soil' ? { ok: true, action: 'water' } : { ok: false, msg: 'waterWrong' };
    }
    if (tool === 'minerals') {
      if (s.minerals) return { ok: false, msg: null };
      if (s.topic !== 'water' || s.part !== 'minerals') return { ok: false, msg: 'mineralsWhen' };
      return zone === 'soil' ? { ok: true, action: 'minerals' } : { ok: false, msg: 'mineralsWrong' };
    }
    if (tool === 'magnifier') return onPlant ? { ok: true, action: 'magnify', target: zone === 'plant' ? 'leaf' : zone } : { ok: false, msg: 'magOff' };
    if (tool === 'box') {
      if (s.box) return { ok: false, msg: null };
      return onPlant ? { ok: true, action: 'box' } : { ok: false, msg: 'boxOff' };
    }
    return { ok: false, msg: null };
  }
  function applyTool(s, action) {
    var out = { airDone: false, wmDone: false, finished: false };
    if (action === 'place') s.placed = true;
    else if (action === 'box') s.box = true;
    else if (action === 'water' || action === 'minerals') {
      s[action] = true; s.part = null;
      if (s.water && s.minerals && !s.wmDone) { s.wmDone = true; out.wmDone = true; }
      out.finished = checkFinish(s);
    }
    return out;
  }
  function liftBox(s) { if (!s.box) return false; s.box = false; return true; }
  function checkFinish(s) {
    if (s.airDone && s.wmDone && !s.finished) { s.finished = true; return true; }
    return false;
  }

  /* ---------------- progress bar: 4 steps, 'locked' | 'open' | 'active' | 'done' (md sections 5, 44–54) ---------------- */
  function stepStates(s) {
    return [s.placed ? 'done' : 'active', topicState(s, 'air'), topicState(s, 'water'), s.finished ? 'done' : 'locked'];
  }
  /* which topic the panel should point at next (after the other one is finished) */
  function nextTopic(s) {
    if (!s.placed || s.finished) return null;
    if (s.airDone && !s.wmDone) return 'water';
    if (s.wmDone && !s.airDone) return 'air';
    return null;
  }
  function canOpenSynthesis(s) { return s.finished; }

  return {
    STEPS: STEPS, PROCESSES: PROCESSES, initialState: initialState,
    topicState: topicState, selectTopic: selectTopic, selectProcess: selectProcess, selectPart: selectPart, subState: subState,
    currentMove: currentMove, promptKey: promptKey, decideGas: decideGas, applyGas: applyGas,
    decideTool: decideTool, applyTool: applyTool, liftBox: liftBox,
    stepStates: stepStates, nextTopic: nextTopic, canOpenSynthesis: canOpenSynthesis
  };
});
```

----- exp3.js (src/lib/logic/exp3.js) -----
```js
/* Experiment 3 – pure logic (no 3D, no DOM): what a drop does, when steps unlock, and how the chick in
   cage 2 behaves over 7 days. Written to run both in the browser and in Node (tests). */
(function (root, factory) {
  var deps = (typeof module === 'object' && module.exports)
    ? { bands: require('./temperature-bands.js') }
    : { bands: root.Lab.logic.temperatureBands };
  var api = factory(deps);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Lab.logic.exp3 = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (deps) {
  'use strict';
  var bands = deps.bands;

  var CAGE1_TEMP = 37;                       // md section 6.1: cage 1 is always 37 °C
  var DEFAULT_TEMP = 37;                     // md section 6.2: cage 2 starts at 37 °C (37 → 38 → 39 …)
  var DAYS = 7;
  var SCORE = { healthy: 0, abnormal: 1, weak: 2, dying: 3, dead: 5 };

  /* How serious each single cause is. The md only says "sống nhưng không bình thường" or "không sống được"
     for temperature (section 32); for the other four it says "may die if it lasts" (sections 27–33), so a
     single missing factor is weak or dying, and several together add up (see evaluate). */
  var LEVEL_OF = { light: 'abnormal', food: 'weak', water: 'dying', oxygen: 'dying', cool: 'abnormal', warm: 'abnormal', cold: 'dead', hot: 'dead' };

  /* Estimated weight (g) after 7 days, by level. The md gives only cage 1: 65 g → 75 g. */
  var WEIGHT_AFTER = { healthy: 75, abnormal: 72, weak: 68, dying: 62, dead: null };
  var START_WEIGHT = 65;

  /* Behaviour numbers (0..1). The words for each behaviour live in content/exp3.vi.js.
     activity 1 = normal walking; seekFood / seekWater = searching; pant = beak open + fast breathing;
     neck = stretched neck; wings = spread wings; shiver, fluff, huddle = cold behaviour; weak = lethargic;
     sleepy = eyes half shut; chirp = calls a lot; growth = share of normal growth; pale = paler colour. */
  var KEYS = ['activity', 'seekFood', 'seekWater', 'pant', 'neck', 'wings', 'shiver', 'fluff', 'huddle', 'weak', 'lie', 'sleepy', 'chirp', 'growth', 'pale'];
  var BASE = { activity: 1, seekFood: 0, seekWater: 0, pant: 0, neck: 0, wings: 0, shiver: 0, fluff: 0, huddle: 0, weak: 0, lie: 0, sleepy: 0, chirp: 0, growth: 1, pale: 0 };
  var FX = {
    food: { activity: 0.7, seekFood: 1, weak: 0.55, growth: 0.35, pale: 0.2 },
    water: { activity: 0.6, seekWater: 1, chirp: 1, weak: 0.7, growth: 0.3, pale: 0.25 },
    oxygen: { activity: 0.5, pant: 0.9, neck: 1, weak: 0.65, growth: 0.3 },
    light: { activity: 0.5, sleepy: 0.9, weak: 0.1, growth: 0.7 },
    cool: { activity: 0.75, shiver: 0.35, huddle: 0.5, fluff: 0.55, growth: 0.8 },
    warm: { activity: 0.75, pant: 0.6, wings: 0.7, growth: 0.8 },
    cold: { activity: 0.25, shiver: 1, huddle: 1, fluff: 1, weak: 0.9, growth: 0, pale: 0.4 },
    hot: { activity: 0.2, pant: 1, wings: 1, weak: 0.95, growth: 0, pale: 0.3 }
  };

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function smooth(a, b, x) { var t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); }

  /* ---------------- state ---------------- */
  function initialState() {
    return {
      phase: 'initial',                       // initial → cagesPlaced → setup → running → result
      cages: { 1: false, 2: false },
      chicks: { A: false, B: false },
      items: { food: false, water: false, lamp: false, lid: false },
      cage2: { food: false, water: false, oxygen: true, light: false, temperature: DEFAULT_TEMP }
    };
  }
  function bothCages(s) { return s.cages[1] && s.cages[2]; }
  function bothChicks(s) { return s.chicks.A && s.chicks.B; }

  var TOOL_MSG = { food: 'food', water: 'water', lamp: 'lamp', lid: 'lid' };

  /* Decides what dropping `item` on `zone` ('bench' | 'cage1' | 'cage2' | null) does. Never changes the state. */
  function decideDrop(state, item, zone) {
    if (state.phase === 'running' || state.phase === 'result') return { ok: false, msg: 'locked' };
    if (item === 'cage1' || item === 'cage2') {
      var n = item === 'cage1' ? 1 : 2;
      if (state.cages[n]) return { ok: false, msg: null };
      if (zone === 'bench' || zone === 'cage1' || zone === 'cage2') return { ok: true, action: 'placeCage' + n };
      return { ok: false, msg: 'placeCages' };
    }
    if (!bothCages(state)) return { ok: false, msg: 'placeCages' };
    if (item === 'chickA' || item === 'chickB') {
      var w = item === 'chickA' ? 'A' : 'B';
      if (state.chicks[w]) return { ok: false, msg: null };
      if (zone === (w === 'A' ? 'cage1' : 'cage2')) return { ok: true, action: 'placeChick' + w };
      return { ok: false, msg: 'chickWrong' };
    }
    if (!bothChicks(state)) return { ok: false, msg: 'placeChicks' };
    if (zone === 'cage1') return { ok: false, msg: item === 'lid' ? 'lidOnly2' : 'cage1Fixed' };
    if (zone !== 'cage2') return { ok: false, msg: TOOL_MSG[item] || 'food' };
    if (state.items[item]) return { ok: false, msg: null };
    return { ok: true, action: item };
  }

  function apply(state, action) {
    var s = state;
    switch (action) {
      case 'placeCage1': s.cages[1] = true; break;
      case 'placeCage2': s.cages[2] = true; break;
      case 'placeChickA': s.chicks.A = true; break;
      case 'placeChickB': s.chicks.B = true; break;
      case 'food': s.items.food = true; s.cage2.food = true; break;
      case 'water': s.items.water = true; s.cage2.water = true; break;
      case 'lamp': s.items.lamp = true; s.cage2.light = true; break;
      case 'lid': s.items.lid = true; s.cage2.oxygen = false; break;     // md section 44: lid on → no O₂
      case 'openLid': s.items.lid = false; s.cage2.oxygen = true; break; // md section 44: the lid may be opened before the start
      default: break;
    }
    if (bothCages(s) && bothChicks(s)) s.phase = 'setup';
    else if (bothCages(s)) s.phase = 'cagesPlaced';
    else s.phase = 'initial';
    return s;
  }

  function canOpenLid(state) { return state.phase === 'setup' && state.items.lid; }
  function openLid(state) { if (!canOpenLid(state)) return false; apply(state, 'openLid'); return true; }

  /* [-] / [+] of cage 2. Cage 1 never changes. Locked until both chicks are in, and after the start. */
  function canChangeTemperature(state) { return state.phase === 'setup'; }
  function changeTemperature(state, delta) {
    if (!canChangeTemperature(state)) return false;
    var t = Math.max(bands.MIN, Math.min(bands.MAX, state.cage2.temperature + delta));
    if (t === state.cage2.temperature) return false;
    state.cage2.temperature = t; return true;
  }
  /* which md sentence explains why the controls are still locked (null = not locked) */
  function lockedKey(state) {
    if (state.phase === 'setup') return null;
    if (!bothCages(state)) return 'placeCages';
    if (!bothChicks(state)) return 'placeChicks';
    return null;
  }

  function canStart(state) { return state.phase === 'setup'; }
  function start(state) { if (!canStart(state)) return false; state.phase = 'running'; return true; }
  function finish(state) { if (state.phase !== 'running') return false; state.phase = 'result'; return true; }

  /* 4 steps of the progress bar → 'done' | 'active' | 'locked' */
  function stepStates(state) {
    switch (state.phase) {
      case 'setup': return ['done', 'active', 'locked', 'locked'];
      case 'running': return ['done', 'done', 'active', 'locked'];
      case 'result': return ['done', 'done', 'done', 'active'];
      default: return ['active', 'locked', 'locked', 'locked'];
    }
  }

  /* ---------------- outcome ---------------- */
  function mergeProfile(causes, level) {
    var p = clone(BASE), stay = 1;
    causes.forEach(function (c) {
      var f = FX[c];
      KEYS.forEach(function (k) {
        if (f[k] == null) return;
        if (k === 'activity' || k === 'growth') p[k] = Math.min(p[k], f[k]);
        else if (k === 'weak') stay *= 1 - f[k];                 // weakness adds up, never above 1
        else p[k] = Math.max(p[k], f[k]);
      });
    });
    p.weak = 1 - stay;
    if (level === 'dead') { p.lie = 1; p.weak = 1; p.activity = 0; p.growth = 0; }
    else if (level === 'dying') { p.weak = Math.max(p.weak, 0.8); p.activity = Math.min(p.activity, 0.25); }
    else if (level === 'weak') p.weak = Math.max(p.weak, 0.5);
    return p;
  }

  /* Reads ALL five conditions (never just one) and returns what happens to the chick over 7 days. */
  function evaluate(C) {
    var band = bands.bandOf(C.temperature).id, causes = [], missing = [];
    if (!C.food) missing.push('food');
    if (!C.water) missing.push('water');
    if (!C.oxygen) missing.push('oxygen');
    if (!C.light) missing.push('light');
    causes = missing.slice();
    if (band !== 'ideal') causes.push(band);
    var score = causes.reduce(function (s, c) { return s + SCORE[LEVEL_OF[c]]; }, 0);
    var level = score >= 5 ? 'dead' : score >= 3 ? 'dying' : score >= 2 ? 'weak' : score >= 1 ? 'abnormal' : 'healthy';
    var profile = causes.length === 0 ? clone(BASE) : mergeProfile(causes, level);
    var temp = { kind: null, amount: 0 };
    if (band === 'cold') temp = { kind: 'cold', amount: 1 };
    else if (band === 'cool') temp = { kind: 'cold', amount: 0.35 };
    else if (band === 'hot') temp = { kind: 'hot', amount: 1 };
    else if (band === 'warm') temp = { kind: 'hot', amount: 0.4 };
    return {
      band: band, causes: causes, missing: missing, score: score, level: level,
      key: causes.length === 0 ? 'healthy' : causes.length === 1 ? causes[0] : 'combo',
      profile: profile,
      weight: WEIGHT_AFTER[level], alive: level !== 'dead',
      env: { mist: !C.oxygen, dark: !C.light, temp: temp },
      temperature: C.temperature
    };
  }

  /* how far the change has come after `day` days (0..1): a gentle S-curve mixed with a straight line */
  function progressAt(day) {
    var k = clamp01(day / DAYS);
    return k * k * (3 - 2 * k) * 0.35 + k * 0.65;
  }
  /* the behaviour numbers on a given day (0 = as healthy as cage 1, 7 = the final outcome) */
  function profileAt(outcome, day) {
    var k = progressAt(day), out = {};
    KEYS.forEach(function (key) { out[key] = BASE[key] + (outcome.profile[key] - BASE[key]) * k; });
    out.lie = outcome.profile.lie * smooth(0.8, 1, clamp01(day / DAYS));   // a chick only lies down at the very end
    return out;
  }
  /* the surroundings on a given day: fogged glass, darkness, hot or cold air (each 0..1) */
  function envAt(outcome, day) {
    var k = progressAt(day);
    return {
      mist: outcome.env.mist ? 0.3 + 0.7 * k : 0,
      night: outcome.env.dark ? Math.min(1, k * 2.2) : 0,
      tempKind: outcome.env.temp.kind,
      temp: outcome.env.temp.amount * Math.min(1, k * 2.2)
    };
  }
  /* cage 1 never changes: a healthy chick, 65 g → 75 g */
  function healthyOutcome() { return evaluate({ food: true, water: true, oxygen: true, light: true, temperature: 33 }); }

  return {
    CAGE1_TEMP: CAGE1_TEMP, DEFAULT_TEMP: DEFAULT_TEMP, DAYS: DAYS, START_WEIGHT: START_WEIGHT,
    SCORE: SCORE, LEVEL_OF: LEVEL_OF, WEIGHT_AFTER: WEIGHT_AFTER, KEYS: KEYS, BASE: BASE, FX: FX,
    initialState: initialState, decideDrop: decideDrop, apply: apply, canOpenLid: canOpenLid, openLid: openLid,
    canChangeTemperature: canChangeTemperature, changeTemperature: changeTemperature, lockedKey: lockedKey,
    canStart: canStart, start: start, finish: finish, stepStates: stepStates,
    evaluate: evaluate, progressAt: progressAt, profileAt: profileAt, envAt: envAt, healthyOutcome: healthyOutcome
  };
});
```

----- exp4.js (src/lib/logic/exp4.js) -----
```js
/* Experiment 4 – pure logic (no 3D, no DOM): the lab rat, two topics in any order.
   Air: O₂ goes in, then CO₂ goes out (breathing only, no photosynthesis, md sections 16–23, 45).
   Water, food and waste: food, then water, then (after a short time) waste, then urine, strictly in this order (sections 24–37, 46).
   The student does food and water; the program does waste and urine by itself (user's request, 2026-11-10).
   Runs in the browser and in Node (tests). */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { root.Lab = root.Lab || {}; root.Lab.logic = root.Lab.logic || {}; root.Lab.logic.exp4 = api; }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function initialState() {
    return {
      placed: false,                                     // mousePlaced
      topic: null,                                       // airExchangeOpened / waterFoodWasteOpened: 'air' | 'wfw' | null
      oxygenIn: false, carbonDioxideOut: false, airDone: false,
      foodIn: false, waterIn: false, digested: false,    // digested: "MỘT KHOẢNG THỜI GIAN SAU..." has played
      wasteOut: false, urineOut: false, wfwDone: false,
      finished: false                                    // experimentCompleted
    };
  }

  /* ---------------- topics ---------------- */
  function topicState(s, topic) {
    if (!s.placed) return 'locked';
    if (topic === 'air' ? s.airDone : s.wfwDone) return 'done';
    return s.topic === topic ? 'active' : 'open';
  }
  function selectTopic(s, topic) {
    if (!s.placed || (topic !== 'air' && topic !== 'wfw')) return false;
    s.topic = topic; return true;
  }

  /* ---------------- breathing ---------------- */
  /* the move the student has to make now, or null */
  function currentGasMove(s) {
    if (s.topic !== 'air' || s.airDone) return null;
    return !s.oxygenIn ? { gas: 'o2', from: 'env', to: 'body' } : { gas: 'co2', from: 'lungs', to: 'env' };
  }
  /* gas: 'o2' | 'co2'; from: 'env' | 'lungs'; to: 'body' | 'env' | 'off' (dropped outside the picture) */
  function decideGas(s, gas, from, to) {
    var m = currentGasMove(s);
    if (!m || to === 'off') return { ok: false, msg: null };
    if (gas === m.gas && from === m.from && to === m.to) return { ok: true, action: 'gas', move: m };
    if (from === to) return { ok: false, msg: null };
    if (m.gas === 'o2') return { ok: false, msg: gas === 'o2' ? 'o2Wrong' : 'o2Task' };            // O₂ pulled away / CO₂ pushed in at the O₂ step
    return { ok: false, msg: gas === 'co2' && to === 'body' ? 'co2Wrong' : 'co2Task' };             // CO₂ pushed into the body / anything else at the CO₂ step
  }
  function applyGas(s) {
    var m = currentGasMove(s), out = { airDone: false, finished: false };
    if (!m) return out;
    if (m.gas === 'o2') s.oxygenIn = true; else s.carbonDioxideOut = true;
    if (s.oxygenIn && s.carbonDioxideOut && !s.airDone) { s.airDone = true; out.airDone = true; out.finished = checkFinish(s); }
    return out;
  }

  /* ---------------- food, water, waste, urine ---------------- */
  /* the step the student is on: 'food' | 'water' | 'digest' | 'waste' | 'urine' | null */
  function wfwStep(s) {
    if (s.topic !== 'wfw' || s.wfwDone) return null;
    if (!s.foodIn) return 'food';
    if (!s.waterIn) return 'water';
    if (!s.digested) return 'digest';
    if (!s.wasteOut) return 'waste';
    return 'urine';
  }
  /* zone: 'table' | 'near' (next to the mouse) | 'mouse' | null */
  function decideTool(s, tool, zone) {
    if (tool === 'mouse') {
      if (s.placed) return { ok: false, msg: null };
      return zone === 'table' || zone === 'near' || zone === 'mouse' ? { ok: true, action: 'place' } : { ok: false, msg: 'mouseOff' };
    }
    if (!s.placed) return { ok: false, msg: 'mouseFirst' };
    if (tool === 'magnifier') return zone === 'mouse' || zone === 'near' || zone === 'table' ? { ok: true, action: 'magnify', target: zone } : { ok: false, msg: 'magOff' };
    if (tool !== 'food' && tool !== 'water') return { ok: false, msg: null };
    if (s.topic !== 'wfw') return { ok: false, msg: 'chooseWfw' };
    var near = zone === 'near' || zone === 'mouse';
    if (tool === 'food') {
      if (s.foodIn) return { ok: false, msg: null };
      return near ? { ok: true, action: 'food' } : { ok: false, msg: 'foodOff' };
    }
    if (s.waterIn) return { ok: false, msg: null };
    if (!s.foodIn) return { ok: false, msg: 'foodTask' };                                    // water only after the food
    return near ? { ok: true, action: 'water' } : { ok: false, msg: 'waterOff' };
  }
  function applyTool(s, action) {
    if (action === 'place') s.placed = true;
    else if (action === 'food') s.foodIn = true;
    else if (action === 'water') s.waterIn = true;
    return { finished: false };
  }
  /* after eating and drinking a short time passes (md section 30); only then the waste step opens */
  function markDigested(s) { if (!s.foodIn || !s.waterIn || s.digested) return false; s.digested = true; return true; }

  /* what the student did with the waste or the urine: 'out' (dragged to the waste area, or tapped) or 'in' (put back into the body) */
  function decideExcrete(s, kind, action) {
    var step = wfwStep(s);
    if (step !== kind) return { ok: false, msg: null };                                     // not open yet, or already done
    if (action === 'in') return { ok: false, msg: kind + 'Wrong' };
    return action === 'out' ? { ok: true, action: kind } : { ok: false, msg: null };
  }
  function applyExcrete(s, kind) {
    var out = { wfwDone: false, finished: false };
    if (kind === 'waste') s.wasteOut = true;
    else if (kind === 'urine') { s.urineOut = true; s.wfwDone = true; out.wfwDone = true; out.finished = checkFinish(s); }
    return out;
  }

  function checkFinish(s) {
    if (s.airDone && s.wfwDone && !s.finished) { s.finished = true; return true; }
    return false;
  }

  /* ---------------- prompts, sub-steps and the progress bar ---------------- */
  /* the sentences to show now (md keys), one or two */
  function promptKeys(s) {
    if (s.topic === 'air' && !s.airDone) return !s.oxygenIn ? ['o2Task'] : ['co2Ask', 'co2Task'];
    var step = wfwStep(s);
    if (step === 'food') return ['foodTask'];
    if (step === 'water') return ['waterTask'];
    // waste and urine come out by themselves (user's request, 2026-11-10), so there is no task to show for them
    return [];
  }
  /* the small marks: 'locked' | 'active' | 'done' for o2, co2, food, water, waste, urine */
  function subState(s, name) {
    var done = { o2: s.oxygenIn, co2: s.carbonDioxideOut, food: s.foodIn, water: s.waterIn, waste: s.wasteOut, urine: s.urineOut }[name];
    if (done) return 'done';
    if (name === 'o2') return s.topic === 'air' ? 'active' : 'locked';
    if (name === 'co2') return s.topic === 'air' && s.oxygenIn ? 'active' : 'locked';
    return wfwStep(s) === name ? 'active' : 'locked';
  }
  /* CHUỘT → LẤY VÀO → SỬ DỤNG → THẢI RA (md section 11): 'locked' | 'open' | 'active' | 'done' */
  function stepStates(s) {
    var intake = s.oxygenIn && s.foodIn && s.waterIn, out = s.carbonDioxideOut && s.wasteOut && s.urineOut;
    var any = s.oxygenIn || s.foodIn || s.waterIn, anyOut = s.carbonDioxideOut || s.wasteOut || s.urineOut;
    return [
      s.placed ? 'done' : 'active',
      !s.placed ? 'locked' : intake ? 'done' : any ? 'active' : 'open',
      !s.placed ? 'locked' : !intake ? 'locked' : s.digested ? 'done' : 'active',
      !s.placed ? 'locked' : out ? 'done' : (anyOut || s.digested) ? 'active' : 'open'
    ];
  }
  function nextTopic(s) {
    if (!s.placed || s.finished) return null;
    if (s.airDone && !s.wfwDone) return 'wfw';
    if (s.wfwDone && !s.airDone) return 'air';
    return null;
  }

  return {
    initialState: initialState, topicState: topicState, selectTopic: selectTopic,
    currentGasMove: currentGasMove, decideGas: decideGas, applyGas: applyGas,
    wfwStep: wfwStep, decideTool: decideTool, applyTool: applyTool, markDigested: markDigested,
    decideExcrete: decideExcrete, applyExcrete: applyExcrete,
    promptKeys: promptKeys, subState: subState, stepStates: stepStates, nextTopic: nextTopic
  };
});
```

----- exp5.js (src/lib/logic/exp5.js) -----
```js
/* Experiment 5 – pure logic (no 3D, no DOM): the tomato flower, pollination, fertilization, fruit and seeds.
   Everything is strictly in order (md sections 35, 36 and 44): place the flower → look at its parts → pollinate → fertilize → fast forward.
   Runs in the browser and in Node (tests). */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { root.Lab = root.Lab || {}; root.Lab.logic = root.Lab.logic || {}; root.Lab.logic.exp5 = api; }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  /* the parts to look at, in the order of md section 35: stamen, its filament and anther, then the pistil, its stigma, style, ovary and the ovules */
  var OBS = ['stamen', 'filament', 'anther', 'pistil', 'stigma', 'style', 'ovary', 'ovule'];
  var DAYS = [0, 3, 7, 14, 21, 30];
  var FLOWER_ZONES = ['flower', 'anther', 'stigma', 'style', 'ovary', 'petal'];

  function initialState() {
    var o = {}; OBS.forEach(function (k) { o[k] = false; });
    return {
      placed: false, lens: false, cut: false,                       // flowerPlaced, the magnifier is over the flower, the structure view is open
      observed: o, obsDone: false,                                  // stamenObserved … ovuleObserved → pollinationUnlocked
      pollStarted: false, hasPollen: false, pollinated: false,      // "THỰC HIỆN THỤ PHẤN" pressed, the stick carries pollen, pollen is on the stigma
      germinated: false, tube: 0, tubeAtOvary: false, tubeAtOvule: false, maleIn: false, fertilized: false,
      lapse: 'idle', day: 0,                                        // fast forward: idle | run1 | at7 | run2 | at14 | seeds | run3 | at30 | cut | done
      fruitFormed: false, seedsFormed: false, ripe: false, fruitCut: false, finished: false
    };
  }

  /* ---------------- looking at the flower ---------------- */
  function nextObs(s) { for (var i = 0; i < OBS.length; i++) if (!s.observed[OBS[i]]) return OBS[i]; return null; }
  /* part: one of OBS. Parts must be looked at in order; looking again at one already seen is fine. */
  function decideObserve(s, part) {
    if (!s.cut || OBS.indexOf(part) < 0) return { ok: false, msg: null };
    if (s.observed[part]) return { ok: true, again: true, part: part };
    var want = nextObs(s);
    return part === want ? { ok: true, part: part } : { ok: false, msg: 'obsOrder', want: want };
  }
  function applyObserve(s, part) {
    var first = !s.observed[part]; s.observed[part] = true;
    var done = !nextObs(s); if (done && !s.obsDone) { s.obsDone = true; return { first: first, unlocked: true }; }
    return { first: first, unlocked: false };
  }

  /* ---------------- tools from the tray ---------------- */
  /* tool: 'flower' | 'lens' | 'stick'; zone: 'bench' | 'flower' | 'anther' | 'stigma' | 'style' | 'ovary' | 'petal' | null */
  function decideTool(s, tool, zone) {
    if (tool === 'flower') {
      if (s.placed) return { ok: false, msg: null };
      return zone === 'bench' || FLOWER_ZONES.indexOf(zone) >= 0 ? { ok: true, action: 'place' } : { ok: false, msg: 'flowerOff' };
    }
    if (!s.placed) return { ok: false, msg: 'placeFirst' };
    if (tool === 'lens') return FLOWER_ZONES.indexOf(zone) >= 0 ? { ok: true, action: 'lens' } : { ok: false, msg: 'lensOff' };
    if (tool !== 'stick') return { ok: false, msg: null };
    if (!s.pollStarted) return { ok: false, msg: 'stickLocked' };
    if (s.pollinated) return { ok: false, msg: 'stickDone' };
    if (!s.hasPollen) return zone === 'anther' ? { ok: true, action: 'collect' } : { ok: false, msg: 'collectWrong' };
    if (zone === 'stigma') return { ok: true, action: 'pollinate' };
    if (zone === 'anther') return { ok: false, msg: null };          // already loaded: nothing to do
    return { ok: false, msg: 'pollenWrong', fall: zone === 'petal' };     // petals, style, ovary, elsewhere; over a petal a few grains fall
  }
  function applyTool(s, action) {
    if (action === 'place') s.placed = true;
    else if (action === 'lens') s.lens = true;
    else if (action === 'collect') s.hasPollen = true;
    else if (action === 'pollinate') { s.pollinated = true; s.hasPollen = false; }
    return {};
  }
  /* the button "QUAN SÁT CẤU TẠO HOA" (after the magnifier is over the flower) and "THỰC HIỆN THỤ PHẤN" (after every part was seen) */
  function canOpenStructure(s) { return s.placed && s.lens && !s.cut; }
  function openStructure(s) { if (!canOpenStructure(s)) return false; s.cut = true; return true; }
  function canStartPollination(s) { return s.obsDone && !s.pollStarted; }
  function startPollination(s) { if (!canStartPollination(s)) return false; s.pollStarted = true; return true; }

  /* ---------------- fertilization ---------------- */
  /* target: 'pollen' when the click hit the pollen on the stigma */
  function decideGerminate(s, target) {
    if (!s.pollinated || s.germinated) return { ok: false, msg: null };
    return target === 'pollen' ? { ok: true, action: 'germinate' } : { ok: false, msg: 'clickPollen' };
  }
  function applyGerminate(s) { s.germinated = true; return {}; }
  /* t: 0 (stigma) … 1 (bottom of the style, inside the ovary); off: the pointer let go away from the way down */
  function decideTubeRelease(s, t, off) {
    if (!s.germinated || s.tubeAtOvary) return { ok: false, msg: null };
    if (off) return { ok: false, msg: 'tubeWrong' };
    return { ok: true, reached: t >= 0.97 };
  }
  function applyTube(s, t) { if (t > s.tube) s.tube = t; if (s.tube >= 0.97) { s.tube = 1; s.tubeAtOvary = true; } return { atOvary: s.tubeAtOvary }; }
  /* hit: the tip was let go on an ovule */
  function decideOvule(s, hit) {
    if (!s.tubeAtOvary || s.tubeAtOvule) return { ok: false, msg: null };
    return hit ? { ok: true } : { ok: false, msg: 'ovuleWrong' };
  }
  function applyOvule(s) { s.tubeAtOvule = true; return {}; }
  /* inside: the male cell was let go inside the ovule */
  function decideMale(s, inside) {
    if (!s.tubeAtOvule || s.maleIn) return { ok: false, msg: null };
    return inside ? { ok: true } : { ok: false, msg: 'maleWrong' };
  }
  function applyMale(s) { s.maleIn = true; s.fertilized = true; return { fertilized: true }; }

  /* ---------------- fast forward (md sections 25–33) ---------------- */
  function canStartLapse(s) { return s.fertilized && s.lapse === 'idle'; }
  function startLapse(s) { if (!canStartLapse(s)) return false; s.lapse = 'run1'; return true; }
  /* the picture reached the day it was heading to: 7, 14 or 30 */
  function arrive(s) {
    if (s.lapse === 'run1') { s.lapse = 'at7'; s.day = 7; s.fruitFormed = true; return { day: 7 }; }
    if (s.lapse === 'run2') { s.lapse = 'at14'; s.day = 14; return { day: 14 }; }
    if (s.lapse === 'run3') { s.lapse = 'at30'; s.day = 30; s.ripe = true; return { day: 30 }; }
    return null;
  }
  function canContinue(s) { return s.lapse === 'at7' || s.lapse === 'seeds'; }
  function continueLapse(s) {
    if (s.lapse === 'at7') { s.lapse = 'run2'; return { to: 14 }; }
    if (s.lapse === 'seeds') { s.lapse = 'run3'; return { to: 30 }; }
    return null;
  }
  /* the student clicks the fruit: at day 14 the ovules turn into seeds, at day 30 the ripe fruit is cut open */
  function decideFruitClick(s) {
    if (s.lapse === 'at14') return { ok: true, action: 'seeds' };
    if (s.lapse === 'at30') return { ok: true, action: 'cut' };
    return { ok: false, msg: null };
  }
  function applyFruitClick(s, action) {
    if (action === 'seeds') { s.lapse = 'seeds'; s.seedsFormed = true; }
    else if (action === 'cut') { s.lapse = 'done'; s.fruitCut = true; s.finished = true; }
    return { finished: s.finished };
  }
  /* the days shown on the time bar: 'done' | 'active' | 'todo' */
  function dayStates(s) { return DAYS.map(function (d) { return s.lapse === 'idle' ? 'todo' : d < s.day ? 'done' : d === s.day ? 'active' : 'todo'; }); }

  /* ---------------- prompts and the progress bar ---------------- */
  /* Cấu tạo hoa → Thụ phấn → Thụ tinh → Quả → Hạt → Cây con; the last one stays locked (the md has nothing to do there) */
  function stepStates(s) {
    var st = ['locked', 'locked', 'locked', 'locked', 'locked', 'locked'];
    if (!s.placed) return st;
    st[0] = s.obsDone ? 'done' : 'active';
    if (!s.obsDone) return st;
    st[1] = s.pollinated ? 'done' : s.pollStarted ? 'active' : 'open';
    if (!s.pollinated) return st;
    st[2] = s.fertilized ? 'done' : 'active';
    if (!s.fertilized) return st;
    st[3] = s.fruitFormed ? 'done' : s.lapse === 'idle' ? 'open' : 'active';
    st[4] = s.seedsFormed ? 'done' : s.fruitFormed ? 'active' : 'open';
    if (s.finished) st[3] = st[4] = 'done';
    return st;
  }
  /* which md sentence to show as the task now, or null */
  function promptKey(s) {
    if (!s.placed || s.finished) return null;
    if (!s.pollStarted) return null;
    if (!s.pollinated) return s.hasPollen ? 'toStigma' : 'toAnther';
    if (!s.germinated) return 'clickPollen';
    if (!s.tubeAtOvary) return 'tubeTask';
    if (!s.tubeAtOvule) return 'ovuleTask';
    if (!s.maleIn) return 'maleTask';
    return null;
  }

  return {
    OBS: OBS, DAYS: DAYS, initialState: initialState,
    nextObs: nextObs, decideObserve: decideObserve, applyObserve: applyObserve,
    decideTool: decideTool, applyTool: applyTool, canOpenStructure: canOpenStructure, openStructure: openStructure,
    canStartPollination: canStartPollination, startPollination: startPollination,
    decideGerminate: decideGerminate, applyGerminate: applyGerminate, decideTubeRelease: decideTubeRelease, applyTube: applyTube,
    decideOvule: decideOvule, applyOvule: applyOvule, decideMale: decideMale, applyMale: applyMale,
    canStartLapse: canStartLapse, startLapse: startLapse, arrive: arrive, canContinue: canContinue, continueLapse: continueLapse,
    decideFruitClick: decideFruitClick, applyFruitClick: applyFruitClick, dayStates: dayStates,
    stepStates: stepStates, promptKey: promptKey
  };
});
```

----- exp6.js (src/lib/logic/exp6.js) -----
```js
/* Experiment 6 – pure logic (no 3D, no DOM): new plants from four parts (bean seed, sweet potato root, potato tuber, kalanchoe leaf).
   Order per pot: pot → sample → water. BẮT ĐẦU opens when at least one pot is ready (1 to 4 pots: the user's scenario file of 2026-11-15, Tab 1;
   the md, sections 56, 57 and 66, asked for all four) → look (fast forward to day 14) → classify the pots that grew → grow up.
   Index 0..3 is the pot and the sample: 0 bean (seed), 1 sweet potato (root), 2 potato (stem), 3 kalanchoe (leaf).
   Runs in the browser and in Node (tests). */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { root.Lab = root.Lab || {}; root.Lab.logic = root.Lab.logic || {}; root.Lab.logic.exp6 = api; }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  var N = 4, DAYS = [0, 2, 4, 7, 14];

  function four() { return [false, false, false, false]; }
  function initialState() {
    return {
      pots: four(), samples: four(), watered: four(),               // pot1Placed…, beanPlaced…, pot1Watered…
      active: four(),                                               // the pots that were ready when BẮT ĐẦU was pressed; only these grow
      started: false, day: 0, lapse: 'idle',                        // idle | run1 (day 0 → 14) | at14 (plantlets formed, classification open) | run2 (growing up) | done
      classified: four(), classDone: false, mature: false, complete: false
    };
  }
  function all(a) { return a.every(function (x) { return x; }); }
  function any(a) { return a.some(function (x) { return x; }); }
  function allPots(s) { return all(s.pots); }
  function allSamples(s) { return all(s.samples); }
  function allWatered(s) { return all(s.watered); }
  /* a pot is ready when it is on the table, has its sample and was watered */
  function ready(s, i) { return s.pots[i] && s.samples[i] && s.watered[i]; }
  function readyList(s) { return s.pots.map(function (_, i) { return ready(s, i); }); }
  function activeCount(s) { return s.active.filter(Boolean).length; }

  /* ---------------- pots, samples, water, magnifier ---------------- */
  /* After BẮT ĐẦU the table is locked: no more pots, samples or water (press LÀM LẠI to use more pots). */
  /* pot: 0..3; target: the position it was dropped on (0..3) or null (anywhere else) */
  function decidePot(s, pot, target) {
    if (s.started) return { ok: false, msg: 'locked' };
    if (s.pots[pot]) return { ok: false, msg: null };
    return target === pot ? { ok: true, action: 'pot', pot: pot } : { ok: false, msg: 'potWrong' };
  }
  function applyPot(s, pot) { s.pots[pot] = true; return { all: allPots(s) }; }
  /* a sample goes only into its own pot, and only when that pot is on the table */
  function decideSample(s, sample, target) {
    if (s.started) return { ok: false, msg: 'locked' };
    if (s.samples[sample]) return { ok: false, msg: null };
    if (!s.pots[sample]) return { ok: false, msg: 'potFirst' };
    return target === sample ? { ok: true, action: 'sample', sample: sample } : { ok: false, msg: 'wrong' + sample };
  }
  function applySample(s, sample) { s.samples[sample] = true; return { all: allSamples(s), msg: 'right' + sample }; }
  /* water only a pot that has its sample; a miss or an empty pot gives the same message */
  function decideWater(s, target) {
    if (s.started) return { ok: false, msg: 'locked' };
    if (target === null || target === undefined || !s.pots[target] || !s.samples[target]) return { ok: false, msg: 'waterOff' };
    if (s.watered[target]) return { ok: false, msg: null };
    return { ok: true, action: 'water', pot: target };
  }
  function applyWater(s, pot) { s.watered[pot] = true; return { all: allWatered(s) }; }
  /* the magnifier only looks; it never changes the plants (md section 59) */
  function decideLens(s, target) {
    if (target === null || target === undefined) return { ok: false, msg: 'lensOff' };
    if (!s.samples[target]) return { ok: false, msg: 'lensEmpty' };
    return { ok: true, action: 'lens', pot: target };
  }

  /* ---------------- the fast forward ---------------- */
  function canStart(s) { return !s.started && any(readyList(s)); }
  function start(s) { if (!canStart(s)) return false; s.active = readyList(s); s.started = true; s.lapse = 'run1'; s.day = 0; return true; }
  /* the picture reached a day of the time bar; day 14 stops with the plantlets and opens the classification */
  function arrive(s, day) {
    if (s.lapse !== 'run1' || DAYS.indexOf(day) < 0 || day < s.day) return null;
    s.day = day;
    if (day === 14) { s.lapse = 'at14'; return { plantlets: true }; }
    return { plantlets: false };
  }
  function plantletsFormed(s) { return s.lapse === 'at14' || s.lapse === 'run2' || s.lapse === 'done'; }

  /* ---------------- classification: card i (HẠT, RỄ, THÂN, LÁ) goes onto plant j; only the cards of the pots that grew ---------------- */
  function classifying(s) { return s.lapse === 'at14' && !s.classDone; }
  function cards(s) { var out = []; for (var i = 0; i < N; i++) if (s.active[i]) out.push(i); return out; }
  function decideClass(s, card, target) {
    if (!classifying(s) || !s.active[card] || s.classified[card]) return { ok: false, msg: null };
    return target === card ? { ok: true, action: 'class', card: card } : { ok: false, msg: 'classWrong' };
  }
  function applyClass(s, card) {
    s.classified[card] = true;
    if (cards(s).every(function (i) { return s.classified[i]; })) s.classDone = true;
    return { done: s.classDone };
  }

  /* ---------------- growing up ---------------- */
  function canGrow(s) { return s.classDone && s.lapse === 'at14'; }
  function grow(s) { if (!canGrow(s)) return false; s.lapse = 'run2'; return true; }
  function finish(s) { if (s.lapse !== 'run2') return false; s.lapse = 'done'; s.mature = true; s.complete = true; return true; }

  /* ---------------- prompts and the progress bar ---------------- */
  /* CHUẨN BỊ → ĐẶT MẪU → TƯỚI NƯỚC → QUAN SÁT → CÂY CON → PHÂN LOẠI → CÂY TRƯỞNG THÀNH → HOÀN THÀNH
     a preparation step is done as soon as one pot has it (one pot is enough) */
  function stepStates(s) {
    var st = s.started, pots = st || any(s.pots), samples = st || any(s.samples), water = st || any(readyList(s)), plantlets = plantletsFormed(s);
    return [
      pots ? 'done' : 'active',
      !pots ? 'locked' : samples ? 'done' : 'active',
      !samples ? 'locked' : water ? 'done' : 'active',
      !water ? 'locked' : !st ? 'open' : plantlets ? 'done' : 'active',
      !st ? 'locked' : plantlets ? 'done' : 'active',
      !plantlets ? 'locked' : s.classDone ? 'done' : 'active',
      !s.classDone ? 'locked' : s.mature ? 'done' : 'active',
      s.complete ? 'done' : 'locked'
    ];
  }
  /* which sentence to show now: 'potsTask' | 'sampleTask' | 'waterTask' | 'startTask' | 'classTask' | 'growTask' | null
     before BẮT ĐẦU: the first pot that still misses something decides; the button itself shows whenever canStart is true */
  function promptKey(s) {
    if (s.complete) return null;
    if (!s.started) {
      if (!any(s.pots)) return 'potsTask';
      for (var i = 0; i < N; i++) if (s.pots[i] && !s.samples[i]) return 'sampleTask';
      for (i = 0; i < N; i++) if (s.samples[i] && !s.watered[i]) return 'waterTask';
      return 'startTask';
    }
    if (classifying(s)) return 'classTask';
    if (canGrow(s)) return 'growTask';
    return null;
  }
  /* the days on the time bar: 'done' | 'active' | 'todo' */
  function dayStates(s) { return DAYS.map(function (d) { return !s.started ? 'todo' : d < s.day ? 'done' : d === s.day ? 'active' : 'todo'; }); }

  return {
    N: N, DAYS: DAYS, initialState: initialState, allPots: allPots, allSamples: allSamples, allWatered: allWatered,
    ready: ready, readyList: readyList, activeCount: activeCount, cards: cards,
    decidePot: decidePot, applyPot: applyPot, decideSample: decideSample, applySample: applySample,
    decideWater: decideWater, applyWater: applyWater, decideLens: decideLens,
    canStart: canStart, start: start, arrive: arrive, plantletsFormed: plantletsFormed,
    classifying: classifying, decideClass: decideClass, applyClass: applyClass,
    canGrow: canGrow, grow: grow, finish: finish, stepStates: stepStates, promptKey: promptKey, dayStates: dayStates
  };
});
```

----- exp7.js (src/lib/logic/exp7.js) -----
```js
/* Experiment 7 – pure logic (no 3D, no DOM): the life cycle of a butterfly.
   Strictly in order (md sections 36, 49 and 56): male, female → mating → fertilization → egg laying → eggs → hatching (day 7)
   → larva (feed, three moults, ruler) → pupa (3D cut) → emergence (day 28) → sort the four stages.
   Since 2026-11-15 (the user's scenario file, Tab 3 section 5) the magnifier only looks: it no longer opens the hatching or the 3D cut,
   and the four glowing parts inside the pupa can be clicked but are not needed (the md asked for both).
   Runs in the browser and in Node (tests). */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { root.Lab = root.Lab || {}; root.Lab.logic = root.Lab.logic || {}; root.Lab.logic.exp7 = api; }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var DAYS = [0, 3, 7, 14, 18, 28];
  var PARTS = ['wing', 'eye', 'leg', 'proboscis'];                 // the four forming parts inside the pupa (md section 24)
  var STAGES = ['egg', 'larva', 'pupa', 'adult'];                  // sorting cards 0..3 = the right order (md section 31)
  var LENGTH_MM = [3, 8, 16, 28, 42];                              // larva length after hatching, moult 1, 2, 3 and when it is big enough (numbers are ours)

  function initialState() {
    return {
      malePlaced: false, femalePlaced: false, mated: false, fertilized: false, continued: false,   // matingCompleted, fertilizationCompleted, femaleReadyToLay
      eggLaid: false, eggObserved: false, hatching: false, day: 0, eggsDark: false, larvaAppeared: false, larvaFed: false,
      molts: 0, grown: false, pupaFormed: false, pupaObserved: false, cutaway: false, parts: { wing: false, eye: false, leg: false, proboscis: false }, cutawayObserved: false,
      metamorphosis: false, adult: false, sorted: [false, false, false, false], sortedAll: false, complete: false
    };
  }
  function bothPlaced(s) { return s.malePlaced && s.femalePlaced; }

  /* ---------------- the two butterflies ---------------- */
  /* sex: 'male' | 'female'; zone: 'area' (the garden) | 'leaf' | null. At the start both go into the garden; later the female goes onto the leaf. */
  function decideButterfly(s, sex, zone) {
    if (sex === 'male') {
      if (s.malePlaced) return { ok: false, msg: null };
      return zone === 'area' || zone === 'leaf' ? { ok: true, action: 'placeMale' } : { ok: false, msg: 'maleOff' };
    }
    if (!s.femalePlaced) return zone === 'area' || zone === 'leaf' ? { ok: true, action: 'placeFemale' } : { ok: false, msg: 'femaleOff' };
    if (!s.continued || s.eggLaid) return { ok: false, msg: null };
    return zone === 'leaf' ? { ok: true, action: 'layEggs' } : { ok: false, msg: 'femaleLeaf' };      // after the fertilization the female is dragged onto a leaf
  }
  function applyButterfly(s, action) {
    if (action === 'placeMale') s.malePlaced = true;
    else if (action === 'placeFemale') s.femalePlaced = true;
    else if (action === 'layEggs') { s.eggLaid = true; s.day = 0; }
    return { ready: bothPlaced(s) };
  }
  /* the male is dragged towards the female; near = it was let go close to her */
  function decideMating(s, near) {
    if (!bothPlaced(s) || s.mated) return { ok: false, msg: null };
    return near ? { ok: true, action: 'mate' } : { ok: false, msg: 'maleFar' };
  }
  function applyMating(s) { s.mated = true; return {}; }
  function applyFertilization(s) { if (!s.mated) return false; s.fertilized = true; return true; }
  function canContinue(s) { return s.fertilized && !s.continued; }
  function applyContinue(s) { if (!canContinue(s)) return false; s.continued = true; return true; }

  /* ---------------- the magnifier: eggs, larva, pupa ---------------- */
  /* target: 'eggs' | 'larva' | 'pupa' | null */
  function decideLens(s, target) {
    if (target === 'eggs') {
      if (!s.eggLaid) return { ok: false, msg: 'lensNothing' };
      return s.larvaAppeared ? { ok: true, action: 'lens', target: 'eggs' } : { ok: true, action: 'lensEggs', target: 'eggs' };
    }
    if (target === 'larva') return s.larvaAppeared && !s.pupaFormed ? { ok: true, action: 'lens', target: 'larva' } : { ok: false, msg: 'lensNothing' };
    if (target === 'pupa') return s.pupaFormed ? { ok: true, action: s.pupaObserved ? 'lens' : 'lensPupa', target: 'pupa' } : { ok: false, msg: 'lensNothing' };
    if (s.pupaFormed && !s.pupaObserved) return { ok: false, msg: 'lensPupaOff' };
    if (s.eggLaid && !s.larvaAppeared) return { ok: false, msg: 'lensEggsOff' };
    return { ok: false, msg: 'lensNothing' };
  }
  function applyLens(s, action) {
    if (action === 'lensEggs') s.eggObserved = true;
    else if (action === 'lensPupa') s.pupaObserved = true;
    return {};
  }

  /* ---------------- hatching (day 3 → 7) ---------------- */
  function canHatch(s) { return s.eggLaid && !s.hatching; }
  function startHatching(s) { if (!canHatch(s)) return false; s.hatching = true; return true; }
  function arriveDay(s, day) {
    if (DAYS.indexOf(day) < 0 || day < s.day) return null;
    s.day = day;
    if (day === 3 && s.hatching) s.eggsDark = true;
    if (day === 7 && s.hatching) s.larvaAppeared = true;
    return { day: day };
  }

  /* ---------------- the larva: feed, grow, moult, measure ---------------- */
  /* near: the leaf was let go close to the larva */
  function decideLeaf(s, near) {
    if (!s.larvaAppeared || s.pupaFormed) return { ok: false, msg: null };
    return near ? { ok: true, action: 'feed' } : { ok: false, msg: 'leafFar' };
  }
  function applyFeed(s) { var first = !s.larvaFed; s.larvaFed = true; return { first: first }; }
  /* growing only starts after the first feeding (rule 9); every moult makes it bigger; after three it is big enough (rule 10) */
  function canGrow(s) { return s.larvaFed && !s.grown && !s.pupaFormed; }
  function applyMolt(s) { if (!canGrow(s) || s.molts >= 3) return false; s.molts++; return true; }
  function applyGrown(s) { if (s.molts < 3) return false; s.grown = true; return true; }
  function canPupate(s) { return s.grown && !s.pupaFormed; }
  function applyPupation(s) { if (!canPupate(s)) return false; s.pupaFormed = true; s.day = 14; return true; }
  function larvaLengthMm(s) { return LENGTH_MM[s.grown ? 4 : Math.min(3, s.molts)]; }
  /* near: the ruler was let go close to the larva */
  function decideRuler(s, near) {
    if (!s.larvaAppeared || s.pupaFormed) return { ok: false, msg: null };
    return near ? { ok: true, action: 'measure', mm: larvaLengthMm(s) } : { ok: false, msg: 'rulerFar' };
  }

  /* ---------------- the pupa: 3D cut and the four parts ---------------- */
  function canCutaway(s) { return s.pupaFormed && !s.cutaway; }
  function openCutaway(s) { if (!canCutaway(s)) return false; s.cutaway = true; return true; }
  /* the see-through pupa has been shown: this opens the emergence */
  function observeCutaway(s) { if (!s.cutaway) return false; s.cutawayObserved = true; return true; }
  /* part: 'wing' | 'eye' | 'leg' | 'proboscis' or null (a click on something else) */
  function decidePart(s, part) {
    if (!s.cutaway || s.metamorphosis) return { ok: false, msg: null };
    if (PARTS.indexOf(part) < 0) return { ok: false, msg: 'partOff' };
    return { ok: true, action: 'part', part: part, again: s.parts[part] };
  }
  function applyPart(s, part) {
    s.parts[part] = true;
    return { done: PARTS.every(function (p) { return s.parts[p]; }) };
  }

  /* ---------------- emergence (day 18 → 28) ---------------- */
  function canMetamorph(s) { return s.cutawayObserved && !s.metamorphosis; }
  function startMetamorphosis(s) { if (!canMetamorph(s)) return false; s.metamorphosis = true; return true; }
  function applyAdult(s) { if (!s.metamorphosis || s.adult) return false; s.adult = true; s.day = 28; return true; }

  /* ---------------- sorting the four stages ---------------- */
  function sorting(s) { return s.adult && !s.sortedAll; }
  /* card: 0 egg, 1 larva, 2 pupa, 3 adult; slot: 0..3 (VỊ TRÍ 1..4) or null; the right order is card i in slot i */
  function decideSort(s, card, slot) {
    if (!sorting(s) || s.sorted[card]) return { ok: false, msg: null };
    return slot === card ? { ok: true, action: 'sort', card: card } : { ok: false, msg: 'sortWrong' };
  }
  function applySort(s, card) {
    s.sorted[card] = true;
    if (s.sorted.every(function (x) { return x; })) { s.sortedAll = true; s.complete = true; }
    return { done: s.complete };
  }

  /* ---------------- prompts and the progress bar ---------------- */
  /* BƯỚM ĐỰC + BƯỚM CÁI → GIAO PHỐI → THỤ TINH → BƯỚM CÁI ĐẺ TRỨNG → TRỨNG → SÂU NON → NHỘNG → BƯỚM TRƯỞNG THÀNH */
  function stepStates(s) {
    return [
      bothPlaced(s) ? 'done' : 'active',
      !bothPlaced(s) ? 'locked' : s.mated ? 'done' : 'active',
      !s.mated ? 'locked' : s.fertilized ? 'done' : 'active',
      !s.fertilized ? 'locked' : s.eggLaid ? 'done' : s.continued ? 'active' : 'open',
      !s.eggLaid ? 'locked' : s.larvaAppeared ? 'done' : 'active',
      !s.larvaAppeared ? 'locked' : s.pupaFormed ? 'done' : 'active',
      !s.pupaFormed ? 'locked' : s.adult ? 'done' : 'active',
      !s.adult ? 'locked' : 'done'
    ];
  }
  /* the sentence to show now: a key of MD.msg / APP, or null */
  function promptKey(s) {
    if (s.complete) return null;
    if (!s.malePlaced || !s.femalePlaced) return 'placeTask';
    if (!s.mated) return 'mateTask';
    if (!s.continued) return null;                                   // the fertilization screen runs, then the button ▶ TIẾP TỤC
    if (!s.eggLaid) return 'layTask';
    if (!s.hatching) return 'hatchTask';
    if (!s.larvaAppeared) return null;                               // the hatching runs
    if (!s.larvaFed) return 'feedTask';
    if (!s.pupaFormed) return null;                                  // growing and moulting run
    if (!s.cutaway) return 'cutTask';
    if (!s.adult) return null;
    return 'sortTask';
  }
  /* the days on the time bar: 'done' | 'active' | 'todo' */
  function dayStates(s) { return DAYS.map(function (d) { return !s.eggLaid ? 'todo' : d < s.day ? 'done' : d === s.day ? 'active' : 'todo'; }); }

  return {
    DAYS: DAYS, PARTS: PARTS, STAGES: STAGES, LENGTH_MM: LENGTH_MM, initialState: initialState, bothPlaced: bothPlaced,
    decideButterfly: decideButterfly, applyButterfly: applyButterfly, decideMating: decideMating, applyMating: applyMating,
    applyFertilization: applyFertilization, canContinue: canContinue, applyContinue: applyContinue,
    decideLens: decideLens, applyLens: applyLens, canHatch: canHatch, startHatching: startHatching, arriveDay: arriveDay,
    decideLeaf: decideLeaf, applyFeed: applyFeed, canGrow: canGrow, applyMolt: applyMolt, applyGrown: applyGrown, canPupate: canPupate, applyPupation: applyPupation,
    larvaLengthMm: larvaLengthMm, decideRuler: decideRuler, canCutaway: canCutaway, openCutaway: openCutaway, observeCutaway: observeCutaway, decidePart: decidePart, applyPart: applyPart,
    canMetamorph: canMetamorph, startMetamorphosis: startMetamorphosis, applyAdult: applyAdult,
    sorting: sorting, decideSort: decideSort, applySort: applySort, stepStates: stepStates, promptKey: promptKey, dayStates: dayStates
  };
});
```

----- exp8.js (src/lib/logic/exp8.js) -----
```js
/* Experiment 8 – pure logic (no 3D, no DOM): reproduction and life cycle of the pig. The specification first used a cat:
   names in the code such as decideCat, kitten and kittenClicked mean the pigs and the piglet.
   Strictly in order: place the male and the female → start → identify them → sperm and egg (observe, drag to the right pig) → fertilization (drag one sperm to the egg)
   → zygote (magnifier, click) → embryo (timeline day 0/10/20/30, magnifier) → fetus (day 30/70/near birth, click the parts, magnifier) → piglet (click, magnifier)
   → piglet grows (1 week/2 weeks/1 month/2 months, then compare three piglets) → adult (2 months/6 months/1 year) → sort 8 cards.
   `phase` says where the student is; each phase ends when `phaseDone`, and `advance` moves on. Runs in the browser and in Node (tests). */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { root.Lab = root.Lab || {}; root.Lab.logic = root.Lab.logic || {}; root.Lab.logic.exp8 = api; }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var PH = { place: 0, identify: 1, cells: 2, fertilize: 3, zygote: 4, embryo: 5, fetus: 6, kitten: 7, growth: 8, adult: 9, sort: 10, done: 11 };
  var TL = { embryo: 4, fetus: 3, growth: 4, adult: 3 };                // marks on each timeline
  var TL_PHASE = { embryo: PH.embryo, fetus: PH.fetus, growth: PH.growth, adult: PH.adult };
  var PARTS = ['head', 'body', 'legs', 'tail'];                          // the parts of the fetus the student must click (md 16.4); the ears may be clicked too
  var CARDS = 8;                                                         // sorting cards: card i belongs to slot i (md 22.3)

  function flags(n) { var a = []; for (var i = 0; i < n; i++) a.push(false); return a; }
  function initialState() {
    return {
      phase: PH.place, malePlaced: false, femalePlaced: false, maleIdentified: false, femaleIdentified: false,
      spermObserved: false, eggObserved: false, spermPlaced: false, eggPlaced: false,
      fertilized: false, zygoteObserved: false, zygoteClicked: false,
      tl: { embryo: flags(4), fetus: flags(3), growth: flags(4), adult: flags(3) },
      embryoObserved: false, fetusParts: { head: false, body: false, legs: false, tail: false }, fetusObserved: false,
      kittenClicked: false, kittenObserved: false, compared: flags(3), sorted: flags(CARDS), complete: false
    };
  }
  function marksDone(s, tl) { return s.tl[tl].every(Boolean); }
  function partsDone(s) { return PARTS.every(function (p) { return s.fetusParts[p]; }); }
  function cellsDone(s) { return s.spermObserved && s.eggObserved && s.spermPlaced && s.eggPlaced; }

  /* ---------------- where the student is and when a phase is over ---------------- */
  function phaseDone(s) {
    switch (s.phase) {
      case PH.place: return s.malePlaced && s.femalePlaced;
      case PH.identify: return s.maleIdentified && s.femaleIdentified;
      case PH.cells: return cellsDone(s);
      case PH.fertilize: return s.fertilized;
      case PH.zygote: return s.zygoteObserved && s.zygoteClicked;
      case PH.embryo: return marksDone(s, 'embryo') && s.embryoObserved;
      case PH.fetus: return marksDone(s, 'fetus') && partsDone(s) && s.fetusObserved;
      case PH.kitten: return s.kittenClicked && s.kittenObserved;
      case PH.growth: return marksDone(s, 'growth') && s.compared.every(Boolean);
      case PH.adult: return marksDone(s, 'adult');
      case PH.sort: return s.sorted.every(Boolean);
    }
    return false;
  }
  function canAdvance(s) { return s.phase < PH.sort && phaseDone(s); }
  function advance(s) { if (!canAdvance(s)) return false; s.phase++; return true; }

  /* ---------------- the two pigs (md 4.1, 4.2, 8, 9) ---------------- */
  /* sex: 'male' | 'female'; zone: 'table' (the observation table) or null */
  function decideCat(s, sex, zone) {
    if (s.phase !== PH.place) return { ok: false, msg: null };
    if (sex === 'male') {
      if (s.malePlaced) return { ok: false, msg: null };
      return zone === 'table' ? { ok: true, action: 'placeMale' } : { ok: false, msg: 'maleOff' };
    }
    if (s.femalePlaced) return { ok: false, msg: null };
    return zone === 'table' ? { ok: true, action: 'placeFemale' } : { ok: false, msg: 'femaleOff' };
  }
  function applyCat(s, action) { if (action === 'placeMale') s.malePlaced = true; else if (action === 'placeFemale') s.femalePlaced = true; return { ready: s.malePlaced && s.femalePlaced }; }
  function canStart(s) { return s.phase === PH.place && s.malePlaced && s.femalePlaced; }

  /* ---------------- phase 1: identify (md 11) ---------------- */
  /* target: 'male' | 'female' | null (a click on something else) */
  function decideIdentify(s, target) {
    if (s.phase !== PH.identify) return { ok: false, msg: null };
    if (target !== 'male' && target !== 'female') return { ok: false, msg: 'identifyWrong' };
    return { ok: true, action: 'identify', target: target, again: target === 'male' ? s.maleIdentified : s.femaleIdentified };
  }
  function applyIdentify(s, target) { if (target === 'male') s.maleIdentified = true; else s.femaleIdentified = true; return { done: s.maleIdentified && s.femaleIdentified }; }

  /* ---------------- phase 2: sperm and egg (md 12) ---------------- */
  function observeCell(s, cell) {                                      // a click on the sperm or on the egg
    if (s.phase !== PH.cells) return { ok: false };
    var again = cell === 'sperm' ? s.spermObserved : s.eggObserved;
    if (cell === 'sperm') s.spermObserved = true; else s.eggObserved = true;
    return { ok: true, again: again };
  }
  /* cell: 'sperm' | 'egg'; area: 'male' | 'female' | null (the area it was let go in) */
  function decideCell(s, cell, area) {
    if (s.phase !== PH.cells) return { ok: false, msg: null };
    if (cell === 'sperm') {
      if (s.spermPlaced) return { ok: false, msg: null };
      return area === 'male' ? { ok: true, action: 'sperm' } : { ok: false, msg: 'spermWrong' };
    }
    if (s.eggPlaced) return { ok: false, msg: null };
    return area === 'female' ? { ok: true, action: 'egg' } : { ok: false, msg: 'eggWrong' };
  }
  function applyCell(s, cell) { if (cell === 'sperm') s.spermPlaced = true; else s.eggPlaced = true; return { done: cellsDone(s) }; }

  /* ---------------- phase 3: fertilization (md 13) ---------------- */
  /* near: a sperm was let go close to the egg */
  function decideFertilize(s, near) {
    if (s.phase !== PH.fertilize || s.fertilized) return { ok: false, msg: null };
    return near ? { ok: true, action: 'fertilize' } : { ok: false, msg: 'spermFar' };
  }
  function applyFertilize(s) { s.fertilized = true; return {}; }
  function clickEgg(s) { return s.phase === PH.fertilize && !s.fertilized ? { msg: 'eggClick' } : { msg: null }; }

  /* ---------------- the magnifier (md 4.3, 14.1, 15.5, 16.5, 18) ---------------- */
  /* target: 'male' | 'female' | 'sperm' | 'egg' | 'zygote' | 'embryo' | 'fetus' | 'kitten' | null (nothing under the glass) */
  function decideLens(s, target) {
    if (!target) return { ok: false, msg: s.phase === PH.zygote && !s.zygoteObserved ? 'lensZygoteOff' : 'lensOff' };
    return { ok: true, action: 'lens', target: target };
  }
  /* the glass counts as "observed" only for the main object of the phase and only when the phase allows it */
  function applyLens(s, target) {
    var credit = null;
    if (target === 'zygote' && s.phase === PH.zygote && s.fertilized && !s.zygoteObserved) { s.zygoteObserved = true; credit = 'zygote'; }
    else if (target === 'embryo' && s.phase === PH.embryo && s.tl.embryo[3] && !s.embryoObserved) { s.embryoObserved = true; credit = 'embryo'; }
    else if (target === 'fetus' && s.phase === PH.fetus && s.tl.fetus[2] && !s.fetusObserved) { s.fetusObserved = true; credit = 'fetus'; }
    else if (target === 'kitten' && s.phase === PH.kitten && s.kittenClicked && !s.kittenObserved) { s.kittenObserved = true; credit = 'kitten'; }
    return { credit: credit };
  }
  /* a lens on the main object before the phase allows it: which sentence to show */
  function lensEarly(s, target) {
    if (target === 'embryo' && s.phase === PH.embryo && !s.tl.embryo[3]) return 'lensEmbryoEarly';
    if (target === 'fetus' && s.phase === PH.fetus && !s.tl.fetus[2]) return 'lensFetusEarly';
    if (target === 'kitten' && s.phase === PH.kitten && !s.kittenClicked) return 'kittenFirst';
    return null;
  }

  /* ---------------- phase 4: zygote (md 14.2) ---------------- */
  function applyZygoteClick(s) { if (s.phase !== PH.zygote || !s.zygoteObserved) return false; s.zygoteClicked = true; return true; }

  /* ---------------- the timelines (md 15, 16, 19, 21, XXIX) ---------------- */
  /* tl: 'embryo' | 'fetus' | 'growth' | 'adult'; i: the mark (0 …). A mark opens when the one before it has been viewed. */
  function decideMark(s, tl, i) {
    if (s.phase !== TL_PHASE[tl] || i < 0 || i >= TL[tl]) return { ok: false, msg: null };
    if (i > 0 && !s.tl[tl][i - 1]) return { ok: false, msg: 'markLocked' };
    return { ok: true, action: 'mark', tl: tl, i: i, again: s.tl[tl][i] };
  }
  function applyMark(s, tl, i) { s.tl[tl][i] = true; return { done: marksDone(s, tl) }; }
  /* the marks as the bar shows them: 'done' (seen) | 'open' (can be visited) | 'locked' */
  function markStates(s, tl) { return s.tl[tl].map(function (v, i) { return v ? 'done' : i === 0 || s.tl[tl][i - 1] ? 'open' : 'locked'; }); }
  function maxOpenMark(s, tl) { var m = markStates(s, tl), k = 0; m.forEach(function (x, i) { if (x !== 'locked') k = i; }); return k; }

  /* ---------------- phase 6: the parts of the fetus (md 16.4) ---------------- */
  /* part: 'head' | 'body' | 'legs' | 'tail' | 'ears' */
  function decidePart(s, part) {
    if (s.phase !== PH.fetus) return { ok: false };
    var known = PARTS.indexOf(part) >= 0 || part === 'ears';
    return known ? { ok: true, part: part, again: !!s.fetusParts[part] } : { ok: false };
  }
  function applyPart(s, part) { if (PARTS.indexOf(part) >= 0) s.fetusParts[part] = true; return { done: partsDone(s) }; }

  /* ---------------- phase 7: the newborn piglet (md 18) ---------------- */
  /* hit: the click was on the piglet */
  function decideKitten(s, hit) {
    if (s.phase !== PH.kitten || s.kittenClicked) return { ok: false, msg: null };
    return hit ? { ok: true, action: 'kitten' } : { ok: false, msg: 'kittenOff' };
  }
  function applyKitten(s) { s.kittenClicked = true; return {}; }

  /* ---------------- phase 8: comparing the three piglets (md 20) ---------------- */
  function canCompare(s) { return s.phase === PH.growth && marksDone(s, 'growth'); }
  function applyCompare(s, i) { s.compared[i] = true; return { done: s.compared.every(Boolean) }; }

  /* ---------------- phase 10: sorting the eight cards (md 22) ---------------- */
  function sorting(s) { return s.phase === PH.sort; }
  /* card: 0 … 7 (the right order is card i in slot i); slot: 0 … 7 or null */
  function decideSort(s, card, slot) {
    if (!sorting(s) || s.sorted[card]) return { ok: false, msg: null };
    return slot === card ? { ok: true, action: 'sort', card: card } : { ok: false, msg: 'sortWrong' };
  }
  function applySort(s, card) {
    s.sorted[card] = true;
    if (s.sorted.every(Boolean)) { s.complete = true; s.phase = PH.done; }
    return { done: s.complete };
  }

  /* ---------------- the progress bar and the sentence to show ---------------- */
  /* HEO ĐỰC + HEO CÁI → TINH TRÙNG + TRỨNG → THỤ TINH → HỢP TỬ → PHÔI → THAI → HEO CON → HEO CON LỚN DẦN → HEO TRƯỞNG THÀNH */
  function stepDone(s, i) {
    switch (i) {
      case 0: return s.maleIdentified && s.femaleIdentified;
      case 1: return cellsDone(s);
      case 2: return s.fertilized;
      case 3: return s.zygoteObserved;
      case 4: return marksDone(s, 'embryo') && s.embryoObserved;
      case 5: return marksDone(s, 'fetus') && partsDone(s) && s.fetusObserved;
      case 6: return s.kittenClicked && s.kittenObserved;
      case 7: return marksDone(s, 'growth') && s.compared.every(Boolean);
      case 8: return marksDone(s, 'adult');
    }
    return false;
  }
  function stepStates(s) {
    var out = [], found = false;
    for (var i = 0; i < 9; i++) { if (stepDone(s, i)) out.push('done'); else if (!found) { out.push('active'); found = true; } else out.push('locked'); }
    return out;
  }
  /* the task to show now: a key of MD.msg / APP, or null */
  function promptKey(s) {
    switch (s.phase) {
      case PH.place: return !s.malePlaced ? 'placeMaleTask' : !s.femalePlaced ? 'placeFemaleTask' : 'startTask';
      case PH.identify: return s.maleIdentified && s.femaleIdentified ? null : 'identifyTask';
      case PH.cells: return cellsDone(s) ? null : 'cellsTask';
      case PH.fertilize: return s.fertilized ? null : 'fertilizeTask';
      case PH.zygote: return !s.zygoteObserved ? 'zygoteLensTask' : !s.zygoteClicked ? 'zygoteClickTask' : null;
      case PH.embryo: return !marksDone(s, 'embryo') ? 'markTask' : !s.embryoObserved ? 'embryoLensTask' : null;
      case PH.fetus: return !marksDone(s, 'fetus') ? 'markTask' : !partsDone(s) ? 'fetusPartsTask' : !s.fetusObserved ? 'fetusLensTask' : null;
      case PH.kitten: return !s.kittenClicked ? 'kittenTask' : !s.kittenObserved ? 'kittenLensTask' : null;
      case PH.growth: return !marksDone(s, 'growth') ? 'markTask' : !s.compared.every(Boolean) ? 'compareTask' : null;
      case PH.adult: return marksDone(s, 'adult') ? null : 'markTask';
      case PH.sort: return 'sortTask';
    }
    return null;
  }

  return {
    PH: PH, TL: TL, PARTS: PARTS, CARDS: CARDS, initialState: initialState, phaseDone: phaseDone, canAdvance: canAdvance, advance: advance,
    decideCat: decideCat, applyCat: applyCat, canStart: canStart, decideIdentify: decideIdentify, applyIdentify: applyIdentify,
    observeCell: observeCell, decideCell: decideCell, applyCell: applyCell, cellsDone: cellsDone,
    decideFertilize: decideFertilize, applyFertilize: applyFertilize, clickEgg: clickEgg,
    decideLens: decideLens, applyLens: applyLens, lensEarly: lensEarly, applyZygoteClick: applyZygoteClick,
    decideMark: decideMark, applyMark: applyMark, markStates: markStates, maxOpenMark: maxOpenMark, marksDone: marksDone,
    decidePart: decidePart, applyPart: applyPart, partsDone: partsDone, decideKitten: decideKitten, applyKitten: applyKitten,
    canCompare: canCompare, applyCompare: applyCompare, sorting: sorting, decideSort: decideSort, applySort: applySort,
    stepStates: stepStates, promptKey: promptKey
  };
});
```

=============================================================================================================
APPENDIX B: THE TEXTS (Vietnamese, use as written)
=============================================================================================================
One object per experiment, TEXT.expN = { md, app }. Save each one as src/lib/content/expN.ts with a typed default export (for example: export default { md: {…}, app: {…} } as const). PART 2 names the keys where each text is used, and the logic returns keys that are found here.

```js
var TEXT = {};

TEXT.exp1 = {
  md: {
    title: "THÍ NGHIỆM 1: TÌM HIỂU CÁC YẾU TỐ CẦN THIẾT CHO SỰ SỐNG VÀ PHÁT TRIỂN CỦA THỰC VẬT",
    steps: ["Đặt cây", "Thiết lập điều kiện", "Bắt đầu thí nghiệm", "Quan sát kết quả"],
    tray: {
      potA: "Chậu cây A",
      potB: "Chậu cây B",
      water: "Bình tưới nước",
      gravel: "Chậu đất sỏi rửa sạch",
      blackBin: "Thùng nhựa đen che sáng",
      clearBin: "Thùng trong suốt có viền được dán kín"
    },
    msg: {
      placePotsFirst: "Hãy đặt chậu cây lên bàn trước.",
      water: "Hãy đưa bình tưới đến chậu cây.",
      gravel: "Hãy đặt chậu đất sỏi vào vị trí của chậu B.",
      blackBin: "Hãy úp thùng đen kín chậu cây.",
      clearBin: "Hãy úp thùng trong suốt kín chậu cây."
    },
    startButton: "BẮT ĐẦU THÍ NGHIỆM",
    thermoTitle: "BẢNG ĐIỀU KHIỂN NHIỆT ĐỘ",
    days: ["Ngày 1", "Ngày 3", "Ngày 7", "Ngày 14"],
    after: "14 NGÀY SAU",
    placard: { A: "CHẬU A – ĐỐI CHỨNG", B: "CHẬU B – THÍ NGHIỆM" },
    rowA: ["Nước", "Chất khoáng", "Không khí", "Ánh sáng", "Nhiệt độ thích hợp"],
    rowB: { water: "Nước", minerals: "Chất khoáng", air: "Không khí", light: "Ánh sáng", temperature: "Nhiệt độ" },
    status: {
      water: ["Có nước", "Thiếu nước"],
      minerals: ["Có chất khoáng", "Thiếu chất khoáng"],
      air: ["Có không khí", "Thiếu không khí"],
      light: ["Có ánh sáng", "Thiếu ánh sáng"]
    },
    info: {
      head: ["Thông tin", "Chậu A", "Chậu B"],
      rows: [
        ["Độ tuổi", "15 ngày tuổi", "15 ngày tuổi"],
        ["Chiều cao", "10 cm", "10 cm"],
        ["Số lượng lá", "5 lá xanh", "5 lá xanh"],
        ["Giống", "Cây đậu xanh", "Cây đậu xanh"],
        ["Tình trạng cây", "Tươi tốt, khỏe mạnh, phát triển đồng đều", "Tươi tốt, khỏe mạnh, phát triển đồng đều"]
      ]
    },
    compare: {
      head: ["Yếu tố", "Chậu A", "Chậu B"],
      rows: {
        water: "Nước",
        minerals: "Chất khoáng",
        air: "Không khí",
        light: "Ánh sáng",
        temperature: "Nhiệt độ",
        result: "Kết quả"
      },
      yes: "Có",
      lack: "Thiếu",
      tempA: "Thích hợp",
      healthy: "Phát triển khỏe mạnh"
    },
    areas: { soil: "Đất", stem: "Thân", leaf: "Lá", root: "Rễ", env: "Môi trường", bin: "Thùng" },
    healthy: {
      title: "CHẬU A – ĐỦ 5 YẾU TỐ",
      stemLeaf: ["Thân cây vươn cao.", "Chiều cao tăng từ 10 cm lên 25 cm.", "Lá vẫn xanh mượt.", "Lá mở rộng.", "Cây phát triển khỏe mạnh.", "Tổng thể cây tươi tốt."],
      roots: ["Rễ đâm sâu.", "Rễ tỏa rộng.", "Rễ phát triển mạnh.", "Rễ bám chắc vào đất."]
    },
    obs: {
      minerals: {
        title: "Thiếu chất khoáng",
        soil: ["Chủ yếu là sỏi.", "Khô cằn.", "Không có màu đất giàu dinh dưỡng."],
        stem: ["Mảnh dẻ.", "Còi cọc.", "Phát triển kém."],
        leaf: ["Nhỏ.", "Vàng nhạt."],
        root: ["Ngắn.", "Thưa thớt.", "Phát triển yếu."],
        result: "Cây sống còi cọc, suy yếu."
      },
      water: {
        title: "Thiếu nước",
        soil: ["Khô.", "Nứt nẻ."],
        leaf: ["Héo rũ.", "Ngả vàng."],
        stem: ["Gục xuống."],
        root: ["Teo tóp.", "Ngắn.", "Không thể hút nước hiệu quả."],
        result: "Cây héo khô và chết."
      },
      light: {
        title: "Thiếu ánh sáng",
        env: ["Bên trong thùng rất tối."],
        stem: ["Dài bất thường.", "Cây cao nhưng yếu."],
        leaf: ["Vàng nhạt hoặc trắng bệch."],
        root: ["Phát triển yếu.", "Bám đất kém."],
        result: "Cây yếu ớt, héo dần."
      },
      air: {
        title: "Thiếu không khí",
        bin: ["Thành thùng có hơi nước ngưng tụ."],
        leaf: ["Lá rụng dần."],
        stem: ["Thân có biểu hiện thối đen."],
        soil: ["Ẩm/ướt."],
        root: ["Thối đen.", "Phát triển kém."],
        result: "Cây bị thối và chết."
      }
    },
    temp: {
      cold: {
        range: "0–27°C",
        result: "Không sống được sau 14 ngày",
        look: "Cây ngừng phát triển, thân rũ xuống; lá bị tổn thương do nhiệt độ quá thấp; đất có thể đóng băng và rễ bị ảnh hưởng"
      },
      cool: {
        range: "28–31°C",
        result: "Sống nhưng hoạt động không bình thường",
        look: "Cây có biểu hiện sinh trưởng không tối ưu"
      },
      ideal: { range: "32–35°C", result: "Sống khỏe", look: "Cây sinh trưởng và phát triển bình thường" },
      warm: {
        range: "36–39°C",
        result: "Sống nhưng hoạt động không bình thường",
        look: "Cây chịu tác động của nhiệt độ cao, sinh trưởng giảm"
      },
      hot: { range: "40–60°C", result: "Không sống được sau 7 ngày", look: "Cây suy yếu nhanh và chết" }
    }
  },
  app: {
    help: [
      "Kéo chậu cây A và chậu cây B từ khay bên trái, thả lên bàn thí nghiệm.",
      "Chậu A là chậu đối chứng, chỉ để em quan sát. Em thay đổi điều kiện cho chậu B.",
      "Kéo bình tưới, đất sỏi, thùng đen hoặc thùng trong suốt thả vào chậu B. Em có thể làm theo bất kỳ thứ tự nào.",
      "Dùng nút − và + để chỉnh nhiệt độ của chậu B.",
      "Bấm BẮT ĐẦU THÍ NGHIỆM rồi quan sát cây sau 14 ngày và so sánh hai chậu.",
      "Bấm LÀM LẠI THÍ NGHIỆM bất cứ lúc nào để chơi lại từ đầu."
    ],
    toolOnControl: "Chậu A là chậu đối chứng, em hãy thử với chậu B nhé.",
    potOffTable: "Hãy đặt chậu cây lên bàn thí nghiệm.",
    placedA: "Đã đặt chậu A – chậu đối chứng.",
    placedBoth: "Đã đặt hai chậu. Em hãy thay đổi điều kiện của chậu B rồi bấm BẮT ĐẦU THÍ NGHIỆM nhé!",
    compareTitle: "So sánh hai chậu",
    observeTitle: "Quan sát chậu B",
    resultLabel: "Kết quả",
    comboDead: "Sau 14 ngày, cây suy yếu nghiêm trọng và không sống được do môi trường thiếu nhiều yếu tố cần thiết.",
    comboWeak: "Sau 14 ngày, cây suy yếu nghiêm trọng do môi trường thiếu nhiều yếu tố cần thiết.",
    conclusion: "Cây cần nước, chất khoáng, không khí, ánh sáng và nhiệt độ thích hợp để sống và phát triển.",
    heightNow: "Chiều cao",
    tapPot: "Nhấp vào chậu để xem thông tin",
    unlockHint: "Đặt hai chậu lên bàn để mở bước tiếp theo"
  }
};

TEXT.exp2 = {
  md: {
    title: "TÌM HIỂU SỰ TRAO ĐỔI KHÍ, NƯỚC VÀ CHẤT KHOÁNG CỦA THỰC VẬT VỚI MÔI TRƯỜNG",
    stateNames: { locked: "Chưa mở", active: "Đang thực hiện", done: "Đã hoàn thành" },
    tray: {
      water: "Bình tưới nước",
      minerals: "Túi/khay đất có chất khoáng",
      magnifier: "Kính phóng đại",
      box: "Hộp trong suốt",
      pot: "Chậu cây"
    },
    topics: { air: "TRAO ĐỔI KHÍ", water: "TRAO ĐỔI NƯỚC VÀ CHẤT KHOÁNG" },
    subs: { resp: "HÔ HẤP", photo: "QUANG HỢP", water: "NƯỚC", minerals: "CHẤT KHOÁNG" },
    msg: {
      respWrongIn: "Chưa đúng. Khi hô hấp, cây lấy khí ôxi từ môi trường.",
      respWrongOut: "Chưa đúng. Hãy xác định khí cây thải ra khi hô hấp.",
      waterWrong: "Hãy tưới nước vào đất để cây có thể hấp thụ nước.",
      mineralsWrong: "Chưa đúng. Chất khoáng được rễ hấp thụ từ đất.",
      potOff: "Hãy đặt chậu cây lên bàn quan sát."
    },
    parts: {
      leaf: { tag: "LÁ CÂY", text: "Lá là cơ quan quan trọng giúp cây trao đổi khí với môi trường và thực hiện quang hợp." },
      stem: { tag: "THÂN CÂY", text: "Thân giúp nâng đỡ cây và vận chuyển nước, chất khoáng đến các bộ phận của cây." },
      soil: { tag: "MẶT CẮT ĐẤT", text: "Rễ hấp thụ nước và chất khoáng từ đất." }
    },
    modes: { leaf: "QUAN SÁT LÁ CÂY", root: "CHẾ ĐỘ QUAN SÁT BỘ RỄ" },
    gas: { o2: "O₂ – KHÍ ÔXI", co2: "CO₂ – KHÍ CACBONIC" },
    prompt: {
      respPrompt1: "Hãy kéo khí mà cây lấy vào khi hô hấp vào lá cây.",
      respPrompt2: "Hãy kéo khí mà cây thải ra khi hô hấp ra môi trường.",
      photoPrompt1: "Hãy kéo khí cây lấy vào khi quang hợp vào lá.",
      photoPrompt2: "Cây thải khí gì ra môi trường khi quang hợp? Hãy kéo khí đó từ lá ra ngoài."
    },
    right: {
      respIn: { arrow: "MÔI TRƯỜNG → O₂ → LÁ", text: "Chính xác! Khi hô hấp, cây lấy khí ôxi từ môi trường." },
      respOut: { arrow: "LÁ → CO₂ → MÔI TRƯỜNG", text: "Chính xác! Khi hô hấp, cây thải khí cacbonic ra môi trường." },
      photoIn: { arrow: "MÔI TRƯỜNG → CO₂ → LÁ", text: "Chính xác! Cây lấy khí cacbonic từ môi trường để quang hợp." },
      photoOut: { arrow: "LÁ → O₂ → MÔI TRƯỜNG", text: "Chính xác! Cây thải khí ôxi ra môi trường khi quang hợp." }
    },
    resp: {
      done: "ĐÃ HOÀN THÀNH QUAN SÁT HÔ HẤP ✓",
      diagram: "O₂ → CÂY → CO₂",
      text: "Cây lấy khí ôxi từ môi trường để hô hấp và thải khí cacbonic ra môi trường."
    },
    photo: {
      done: "ĐÃ HOÀN THÀNH QUAN SÁT QUANG HỢP ✓",
      diagram: "CO₂ → LÁ → O₂",
      running: "Quang hợp đang diễn ra.",
      text: "Cây sử dụng ánh sáng, khí cacbonic và nước để tạo chất dinh dưỡng, đồng thời thải khí ôxi ra môi trường."
    },
    airDone: {
      mark: "TRAO ĐỔI KHÍ ✓",
      text: "Em đã quan sát được hai quá trình trao đổi khí của cây: hô hấp và quang hợp.",
      next: "Hãy tiếp tục tìm hiểu sự trao đổi nước và chất khoáng của cây."
    },
    wm: {
      diagram: "ĐẤT → RỄ → THÂN → LÁ",
      intro: "Rễ cây hấp thụ nước và chất khoáng từ đất.",
      arrow: "RỄ → THÂN → LÁ",
      waterPrompt: "Hãy tưới nước vào đất để quan sát cách cây hấp thụ và vận chuyển nước.",
      waterRight: "Đúng! Rễ hấp thụ nước từ đất.",
      waterText: "Nước được rễ hấp thụ và vận chuyển đến các bộ phận của cây.",
      waterMark: "NƯỚC ✓",
      mineralsPrompt: "Hãy đưa chất khoáng đến khu vực rễ cây.",
      mineralsTool: "TÚI/KHAY ĐẤT CÓ CHẤT KHOÁNG",
      mineralsRight: "Chính xác! Rễ hấp thụ chất khoáng từ đất.",
      mineralsMark: "CHẤT KHOÁNG ✓",
      done: "HOÀN THÀNH TRAO ĐỔI NƯỚC VÀ CHẤT KHOÁNG ✓",
      text: "Nước và chất khoáng được rễ hấp thụ từ đất và vận chuyển đến các bộ phận của cây."
    },
    finish: {
      mark: "HOÀN THÀNH ✓",
      synthesis: "TƯƠNG TÁC TỔNG HỢP",
      review: "XEM LẠI TƯƠNG TÁC TỔNG HỢP",
      title: "THÍ NGHIỆM HOÀN THÀNH!",
      conclusionTitle: "KẾT LUẬN"
    },
    flows: {
      air: "Trao đổi khí",
      resp: "HÔ HẤP",
      respFlow: "MÔI TRƯỜNG → O₂ → CÂY → CO₂ → MÔI TRƯỜNG",
      photo: "Quang hợp",
      photoFlow: "MÔI TRƯỜNG → CO₂ → LÁ → O₂ → MÔI TRƯỜNG",
      water: "Trao đổi nước",
      minerals: "Trao đổi chất khoáng",
      soilFlow: "ĐẤT → RỄ → THÂN → LÁ"
    },
    summary: {
      head: ["Quá trình", "Cây lấy vào", "Cây thải ra / vận chuyển"],
      rows: [
        ["Hô hấp", "Khí ôxi (O₂)", "Khí cacbonic (CO₂)"],
        ["Quang hợp", "Khí cacbonic (CO₂), nước và ánh sáng", "Khí ôxi (O₂)"],
        ["Hấp thụ nước", "Nước từ đất", "Nước được vận chuyển đến các bộ phận"],
        ["Hấp thụ chất khoáng", "Chất khoáng từ đất", "Chất khoáng được vận chuyển đến các bộ phận"]
      ]
    },
    learned: [
      "Cây trao đổi khí với môi trường.",
      "Cây hấp thụ nước và chất khoáng từ đất.",
      "Nước và chất khoáng được vận chuyển đến các bộ phận của cây.",
      "Hô hấp và quang hợp là hai quá trình trao đổi khí quan trọng của cây.",
      "Cây sử dụng ánh sáng, nước và khí cacbonic trong quá trình quang hợp và thải khí ôxi ra môi trường."
    ],
    steps: ["CHẬU CÂY", "TRAO ĐỔI KHÍ", "TRAO ĐỔI NƯỚC VÀ CHẤT KHOÁNG", "HOÀN THÀNH"],
    placed: "Đã đặt chậu cây. Hãy chọn nội dung em muốn quan sát.",
    conclusion: "Cây luôn trao đổi chất với môi trường. Trong hô hấp, cây lấy khí ôxi và thải khí cacbonic. Trong quang hợp, cây lấy khí cacbonic, sử dụng ánh sáng và nước để tạo chất dinh dưỡng, đồng thời thải khí ôxi. Rễ cây hấp thụ nước và chất khoáng từ đất, sau đó nước và chất khoáng được vận chuyển đến các bộ phận của cây."
  },
  app: {
    titlePrefix: "THÍ NGHIỆM 2: ",
    help: [
      "Kéo chậu cây từ khay bên trái, thả lên bàn quan sát. Hai nội dung sẽ được mở khóa.",
      "Nhấp vào lá, thân hoặc đất của cây để tìm hiểu từng bộ phận.",
      "Chọn TRAO ĐỔI KHÍ hoặc TRAO ĐỔI NƯỚC VÀ CHẤT KHOÁNG. Em có thể làm nội dung nào trước cũng được.",
      "Làm theo yêu cầu trên màn hình: kéo khí vào hoặc ra khỏi lá, tưới nước vào đất, đưa chất khoáng đến rễ.",
      "Kéo kính phóng đại đến lá, thân hoặc đất để nhìn rõ hơn. Bấm LÀM LẠI THÍ NGHIỆM bất cứ lúc nào để chơi lại từ đầu."
    ],
    chooseTopic: "CHỌN NỘI DUNG",
    zoneSoil: "ĐẤT / RỄ",
    backToTable: "VỀ BÀN QUAN SÁT",
    chooseProcess: "Hãy chọn HÔ HẤP hoặc QUANG HỢP trước nhé.",
    chooseGas: "Chọn một quá trình",
    choosePart: "Chọn một phần",
    tapParts: "Nhấp vào lá, thân hoặc đất để tìm hiểu.",
    photoWrongIn: "Chưa đúng. Khi quang hợp, cây lấy khí cacbonic từ môi trường.",
    photoWrongOut: "Chưa đúng. Hãy xác định khí cây thải ra khi quang hợp.",
    waterWhen: "Hãy chọn TRAO ĐỔI NƯỚC VÀ CHẤT KHOÁNG, rồi chọn NƯỚC trước nhé.",
    mineralsWhen: "Hãy chọn TRAO ĐỔI NƯỚC VÀ CHẤT KHOÁNG, rồi chọn CHẤT KHOÁNG trước nhé.",
    magOff: "Hãy đưa kính phóng đại đến cây.",
    boxOff: "Hãy úp hộp trong suốt lên cây.",
    boxOn: "Hộp trong suốt giúp em quan sát khí quanh cây. Nhấp vào hộp để nhấc ra.",
    boxLifted: "Đã nhấc hộp trong suốt ra.",
    magLeaf: "Kính phóng đại cho thấy gân lá rõ hơn. Nhấp vào kính để cất đi.",
    magStem: "Kính phóng đại cho thấy thân cây rõ hơn. Nhấp vào kính để cất đi.",
    magSoil: "Kính phóng đại cho thấy rễ trong đất rõ hơn. Nhấp vào kính để cất đi.",
    nextAir: "Hãy tiếp tục tìm hiểu sự trao đổi khí của cây.",
    waterDoneNext: "Em đã tưới nước. Hãy chọn CHẤT KHOÁNG.",
    mineralsDoneNext: "Em đã đưa chất khoáng đến rễ. Hãy chọn NƯỚC.",
    alreadyDone: "Em đã hoàn thành phần này rồi.",
    dragHint: "Kéo một phân tử khí trên màn hình.",
    learnedTitle: "EM ĐÃ HIỂU ĐƯỢC",
    tableTitle: "BẢNG TỔNG KẾT KIẾN THỨC",
    soilDry: "Đất đang khô.",
    idleBox: "Hộp trong suốt"
  }
};

TEXT.exp3 = {
  md: {
    title: "TÌM HIỂU 5 YẾU TỐ CẦN THIẾT CHO SỰ SỐNG CỦA ĐỘNG VẬT",
    steps: ["CHUẨN BỊ", "THIẾT LẬP MÔI TRƯỜNG", "BẮT ĐẦU QUAN SÁT", "KẾT QUẢ"],
    tray: {
      cage1: "Chuồng 1",
      cage2: "Chuồng 2",
      chickA: "Gà con A",
      chickB: "Gà con B",
      lid: "Nắp chuồng",
      food: "Khay thức ăn",
      water: "Bát nước",
      lamp: "Đèn chiếu sáng"
    },
    msg: {
      placeCages: "Hãy đặt hai chuồng nuôi lên bàn thí nghiệm.",
      placeChicks: "Đã đặt đủ hai chuồng. Hãy đặt gà con vào đúng chuồng.",
      chickWrong: "Hãy đặt gà con vào đúng chuồng.",
      food: "Hãy đặt khay thức ăn vào chuồng 2.",
      water: "Hãy đặt bát nước vào chuồng 2.",
      lamp: "Hãy đặt đèn vào chuồng 2.",
      lid: "Hãy đặt nắp đúng vào chuồng 2.",
      lidOnly2: "Nắp chỉ được sử dụng cho chuồng 2.",
      cage1Fixed: "Chuồng 1 luôn được giữ đủ 5 yếu tố để làm điều kiện so sánh.",
      fixedTemp: "Nhiệt độ chuồng 1 được giữ cố định ở 37°C."
    },
    ok: {
      chicksPlaced: "Đã đặt đúng hai gà con. Hãy thiết lập môi trường cho chuồng 2.",
      water: "Đúng! Gà đã có nước uống.",
      lid: "Chuồng đã được đậy kín và trao đổi khí bị hạn chế."
    },
    startButton: "BẮT ĐẦU QUAN SÁT",
    confirm: { text: "Em đã hoàn thành thiết lập môi trường. Bắt đầu quan sát trong 7 ngày?", ok: "BẮT ĐẦU", cancel: "HỦY" },
    thermoTitle: "BẢNG ĐIỀU KHIỂN NHIỆT ĐỘ",
    days: ["NGÀY 1", "NGÀY 2", "NGÀY 3", "NGÀY 4", "NGÀY 5", "NGÀY 6", "NGÀY 7"],
    after: "KẾT QUẢ THÍ NGHIỆM",
    placard: { "1": "CHUỒNG 1 – ĐỦ 5 YẾU TỐ", "2": "CHUỒNG 2 – EM TỰ THIẾT LẬP" },
    role: { "1": "ĐIỀU KIỆN ĐỐI CHỨNG – LUÔN ĐỦ 5 YẾU TỐ", "2": "ĐIỀU KIỆN THÍ NGHIỆM – HỌC SINH TỰ THIẾT LẬP" },
    cageName: { "1": "CHUỒNG 1", "2": "CHUỒNG 2" },
    help: [
      "Em hãy đặt hai chuồng lên bàn, đưa gà vào đúng chuồng, sau đó thiết lập môi trường sống cho gà con B.",
      "Em có thể chọn những yếu tố muốn có hoặc không có trong chuồng 2.",
      "Cuối cùng nhấn “Bắt đầu quan sát” để xem kết quả sau 7 ngày."
    ],
    factor: { food: "Thức ăn", water: "Nước", oxygen: "O₂", light: "Ánh sáng", temperature: "Nhiệt độ" },
    status: {
      food: ["Có thức ăn", "Thiếu thức ăn"],
      water: ["Có nước", "Thiếu nước"],
      oxygen: ["Có O₂", "Thiếu O₂"],
      light: ["Có ánh sáng", "Thiếu ánh sáng"]
    },
    info: {
      head: ["Thông tin", "Gà con A", "Gà con B"],
      rows: [
        ["Độ tuổi", "7 ngày tuổi", "7 ngày tuổi"],
        ["Cân nặng", "65g", "65g"],
        ["Giới tính", "Đực", "Đực"],
        ["Màu lông", "Vàng", "Vàng"],
        ["Giống loài", "Gà Ri", "Gà Ri"],
        ["Tình trạng sức khỏe", "Khỏe mạnh; phát triển đồng đều", "Khỏe mạnh; phát triển đồng đều"]
      ]
    },
    cage1: {
      quick: ["Gà khỏe.", "Ăn.", "Uống.", "Hoạt động.", "Tăng trưởng."],
      behaviors: ["Chạy nhảy.", "Mổ cám.", "Uống nước.", "Đi lại.", "Kêu “chiếp chiếp”.", "Nghỉ/ngủ bình thường."],
      after: ["Lớn nhanh.", "Mọc thêm lông cánh.", "Hoạt động bình thường.", "Phát triển khỏe mạnh."],
      weight: "65g → 75g",
      status: "ĐỦ 5 YẾU TỐ"
    },
    compare: {
      head: ["Yếu tố", "Chuồng 1", "Chuồng 2"],
      rows: { food: "Thức ăn", water: "Nước", oxygen: "O₂", light: "Ánh sáng", temperature: "Nhiệt độ", result: "Kết quả" },
      yes: "Có",
      lack: "Thiếu",
      temp1: "37°C",
      healthy: "Phát triển khỏe mạnh"
    },
    analysis: {
      title: "EM ĐÃ THIẾT LẬP CHUỒNG 2 NHƯ THẾ NÀO?",
      head: ["Yếu tố", "Trạng thái", "Ảnh hưởng"],
      after: "KẾT QUẢ SAU 7 NGÀY",
      yes: "Có",
      lack: "Thiếu",
      effect: {
        food: { have: "Gà ăn bình thường.", lack: "Thiếu dinh dưỡng, suy kiệt" },
        water: { have: "Gà uống nước bình thường.", lack: "Mất nước, suy yếu" },
        oxygen: { have: "Gà thở bình thường.", lack: "Khó thở, suy yếu" },
        light: { have: "Hoạt động bình thường hơn", lack: "Giảm hoạt động" }
      },
      stillHave: { food: "Gà vẫn có thức ăn.", water: "Gà vẫn có nước." },
      goodTemp: "Trong khoảng thích hợp"
    },
    obs: {
      food: {
        title: "Thiếu thức ăn",
        chick: ["Liên tục mổ xuống sàn tìm thức ăn.", "Đi lại tìm kiếm.", "Sau một thời gian giảm hoạt động.", "Yếu dần.", "Không phát triển bình thường nếu thiếu kéo dài."],
        result: "Tìm thức ăn → yếu → suy kiệt nếu kéo dài."
      },
      water: {
        title: "Thiếu nước",
        chick: ["Tìm kiếm nước.", "Kêu nhiều.", "Giảm hoạt động.", "Trở nên lờ đờ."],
        long: "Gà bị mất nước, suy yếu và ảnh hưởng đến sự sống.",
        result: "Tìm nước → mất nước → yếu → có thể chết nếu kéo dài."
      },
      oxygen: {
        title: "Thiếu O₂",
        env: ["Thành kính mờ.", "Có hơi nước ngưng tụ.", "Không gian trở nên bí hơn."],
        chick: ["Thở nhanh.", "Há mỏ.", "Vươn cổ.", "Giảm hoạt động.", "Dần suy yếu nếu tình trạng kéo dài."],
        result: "Khó thở → yếu → có thể chết nếu thiếu kéo dài."
      },
      light: {
        title: "Thiếu ánh sáng",
        env: ["Chuồng tối hơn.", "Ánh sáng tổng thể giảm."],
        chick: ["Giảm hoạt động.", "Ít đi lại.", "Ít tìm kiếm thức ăn/nước hơn.", "Sinh hoạt kém bình thường."],
        result: "Giảm hoạt động và ảnh hưởng đến sinh hoạt/phát triển.",
        message: "Ánh sáng là một yếu tố cần thiết cho hoạt động và sinh hoạt bình thường của gà."
      }
    },
    temp: {
      cold: { range: "0–27°C", result: "Không sống được sau 7 ngày", look: "Run mạnh → co cụm → lờ đờ → suy yếu → chết" },
      cool: {
        range: "28–31°C",
        result: "Sống nhưng hoạt động không bình thường",
        look: "Run nhẹ, co cụm, xù lông, hoạt động giảm"
      },
      ideal: { range: "32–35°C", result: "Sống khỏe", look: "Hoạt động, ăn uống, ngủ nghỉ và phát triển bình thường" },
      warm: {
        range: "36–39°C",
        result: "Sống nhưng hoạt động không bình thường",
        look: "Há mỏ, thở nhanh, xòe cánh, tìm nơi mát, giảm hoạt động"
      },
      hot: { range: "40–60°C", result: "Không sống được sau 7 ngày", look: "Thở gấp → lờ đờ → suy yếu → chết" }
    },
    combo: {
      dead: "Sau 7 ngày, gà suy yếu nghiêm trọng và không sống được do môi trường thiếu nhiều yếu tố cần thiết.",
      lead: "Gà đồng thời thiếu",
      tail: "Các yếu tố này cùng ảnh hưởng đến hoạt động và sự sống của gà."
    },
    conclusion: "Để sống và phát triển, động vật cần thức ăn, nước, không khí, ánh sáng và nhiệt độ thích hợp. Khi một hoặc nhiều yếu tố cần thiết bị thiếu hoặc không phù hợp trong thời gian dài, hoạt động và sự phát triển của động vật sẽ bị ảnh hưởng, thậm chí có thể không sống được.",
    keywords: "THỨC ĂN – NƯỚC – KHÔNG KHÍ – ÁNH SÁNG – NHIỆT ĐỘ THÍCH HỢP",
    done: {
      title: "THÍ NGHIỆM HOÀN THÀNH!",
      sub: "5 YẾU TỐ CẦN THIẾT CHO SỰ SỐNG CỦA ĐỘNG VẬT",
      items: ["Thức ăn", "Nước", "Không khí", "Ánh sáng", "Nhiệt độ thích hợp"],
      conclusion: "Động vật cần thức ăn, nước, không khí, ánh sáng và nhiệt độ thích hợp để sống và phát triển. Khi thiếu một hoặc nhiều yếu tố cần thiết trong thời gian dài, hoạt động và sự phát triển của động vật sẽ bị ảnh hưởng, thậm chí có thể không sống được."
    }
  },
  app: {
    titlePrefix: "THÍ NGHIỆM 3: ",
    helpReset: "Bấm LÀM LẠI THÍ NGHIỆM bất cứ lúc nào để chơi lại từ đầu.",
    cageOne: "Đã đặt chuồng 1. Em hãy đặt nốt chuồng 2 nhé.",
    cageTwo: "Đã đặt chuồng 2. Em hãy đặt nốt chuồng 1 nhé.",
    chickAOnly: "Gà con A đã vào chuồng 1. Em hãy đặt gà con B vào chuồng 2 nhé.",
    chickBOnly: "Gà con B đã vào chuồng 2. Em hãy đặt gà con A vào chuồng 1 nhé.",
    foodOk: "Đúng! Gà đã có thức ăn.",
    lampOk: "Đúng! Chuồng 2 đã có ánh sáng.",
    lidOpened: "Đã mở nắp chuồng 2.",
    lidHint: "Nhấp vào nắp để mở lại.",
    compareTitle: "So sánh",
    analysisTitle: "Phân tích",
    doneTitle: "Hoàn thành",
    weightLabel: "Cân nặng",
    chickLabel: "Gà con",
    behaviorLabel: "Hành vi",
    resultLabel: "Kết quả",
    missingLabel: "Đang thiếu",
    nothingMissing: "Không thiếu yếu tố nào",
    tempLabel: "Nhiệt độ",
    factorNames: {
      food: "thức ăn",
      water: "nước",
      oxygen: "O₂",
      light: "ánh sáng",
      cold: "nhiệt độ thích hợp",
      cool: "nhiệt độ thích hợp",
      warm: "nhiệt độ thích hợp",
      hot: "nhiệt độ thích hợp"
    },
    and: "và",
    levelText: { weak: "Gà yếu dần, không phát triển bình thường", dying: "Gà suy yếu, ảnh hưởng đến sự sống" },
    icons: ["🍚", "💧", "🌬️", "☀️", "🌡️"],
    tapChick: "Nhấp vào gà con để xem thông tin"
  }
};

TEXT.exp4 = {
  md: {
    title: "TÌM HIỂU SỰ TRAO ĐỔI NƯỚC, KHÔNG KHÍ VÀ THỨC ĂN CỦA ĐỘNG VẬT VỚI MÔI TRƯỜNG",
    steps: ["CHUỘT", "LẤY VÀO", "SỬ DỤNG", "THẢI RA"],
    tray: { mouse: "Chuột bạch", food: "Khay thức ăn", water: "Bát nước", magnifier: "Kính phóng đại" },
    topics: { air: "TRAO ĐỔI KHÍ", wfw: "TRAO ĐỔI NƯỚC, THỨC ĂN VÀ CHẤT THẢI" },
    placed: "Đã đặt chuột bạch. Hãy tìm hiểu sự trao đổi chất của chuột với môi trường.",
    msg: {
      mouseFirst: "Hãy kéo chuột bạch lên bàn quan sát để bắt đầu.",
      mouseOff: "Hãy đặt chuột bạch vào khu vực quan sát.",
      foodOff: "Hãy đặt thức ăn gần chuột.",
      waterOff: "Hãy đặt bát nước gần chuột.",
      o2Wrong: "Chưa đúng. Hãy đưa O₂ từ môi trường vào cơ thể chuột.",
      co2Wrong: "Chưa đúng. Khi hô hấp, chuột thải CO₂ ra môi trường.",
      wasteWrong: "Chưa đúng. Chất cặn bã là chất được cơ thể thải ra môi trường.",
      urineWrong: "Chưa đúng. Nước tiểu là chất được cơ thể thải ra môi trường."
    },
    prompt: {
      o2Task: "Hãy kéo khí O₂ từ môi trường vào cơ thể chuột.",
      co2Ask: "Chuột thải khí nào ra môi trường khi hô hấp?",
      co2Task: "Hãy kéo CO₂ từ phổi ra môi trường.",
      foodTask: "Hãy cung cấp thức ăn cho chuột.",
      waterTask: "Hãy cung cấp nước cho chuột.",
      wasteTask: "Sau khi sử dụng thức ăn, cơ thể thải chất cặn bã. Hãy xác định chất được thải ra môi trường.",
      urineTask: "Hãy đưa nước tiểu ra khỏi cơ thể chuột."
    },
    resp: {
      mode: "HÔ HẤP",
      view: "MŨI → ĐƯỜNG HÔ HẤP → PHỔI",
      info: "Chuột lấy khí oxygen (O₂) từ môi trường để hô hấp và thải khí carbon dioxide (CO₂) ra môi trường.",
      o2Path: "MÔI TRƯỜNG → MŨI → ĐƯỜNG HÔ HẤP → PHỔI",
      co2Path: "PHỔI → ĐƯỜNG HÔ HẤP → MÔI TRƯỜNG",
      noPhoto: "Chuột là động vật nên không thực hiện quang hợp."
    },
    right: {
      o2: { text: "Chính xác! Chuột lấy khí O₂ từ môi trường để hô hấp.", mark: "O₂ VÀO ✓" },
      co2: { text: "Chính xác! Chuột thải khí CO₂ ra môi trường.", mark: "CO₂ RA ✓" },
      food: {
        text: "Chuột lấy thức ăn từ môi trường để cung cấp chất dinh dưỡng cho cơ thể.",
        mark: "THỨC ĂN ✓",
        anim: "ĂN → NHAI → NUỐT"
      },
      water: { text: "Chuột lấy nước từ môi trường để duy trì hoạt động của cơ thể.", mark: "NƯỚC ✓" },
      waste: { text: "Đúng! Cơ thể thải chất cặn bã ra môi trường.", mark: "CHẤT CẶN BÃ ✓" },
      urine: { text: "Chính xác! Chuột thải nước tiểu ra môi trường.", mark: "NƯỚC TIỂU ✓" }
    },
    airDone: {
      mark: "TRAO ĐỔI KHÍ ✓",
      in: "O₂: MÔI TRƯỜNG → CHUỘT",
      out: "CO₂: CHUỘT → MÔI TRƯỜNG",
      text: "Chuột thường xuyên trao đổi khí với môi trường: lấy O₂ vào cơ thể và thải CO₂ ra môi trường."
    },
    wfw: {
      intro: "Động vật lấy nước và thức ăn từ môi trường. Sau khi sử dụng, cơ thể thải các chất cặn bã và nước tiểu ra môi trường.",
      later: "MỘT KHOẢNG THỜI GIAN SAU...",
      wasteArea: "CHẤT CẶN BÃ",
      urineLabel: "NƯỚC TIỂU",
      done: "TRAO ĐỔI NƯỚC, THỨC ĂN VÀ CHẤT THẢI ✓",
      text: "Chuột lấy nước và thức ăn từ môi trường, sau đó thải các chất cặn bã và nước tiểu ra môi trường."
    },
    info: {
      head: ["Thông tin", "Chuột bạch"],
      rows: [
        ["Loài", "Chuột bạch"],
        ["Giai đoạn", "Trưởng thành"],
        ["Tình trạng", "Khỏe mạnh"]
      ],
      close: "ĐÓNG"
    },
    labels: { lungs: "PHỔI", o2: "O₂", co2: "CO₂", food: "THỨC ĂN", water: "NƯỚC", waste: "CHẤT CẶN BÃ", urine: "NƯỚC TIỂU" },
    result: {
      title: "KẾT QUẢ QUAN SÁT",
      inFlows: ["MÔI TRƯỜNG → O₂ → CHUỘT", "MÔI TRƯỜNG → NƯỚC → CHUỘT", "MÔI TRƯỜNG → THỨC ĂN → CHUỘT"],
      outFlows: ["CHUỘT → CO₂ → MÔI TRƯỜNG", "CHUỘT → CHẤT CẶN BÃ → MÔI TRƯỜNG", "CHUỘT → NƯỚC TIỂU → MÔI TRƯỜNG"],
      diagram: ["MÔI TRƯỜNG", "O₂ + NƯỚC + THỨC ĂN", "CHUỘT BẠCH", "CO₂ + CHẤT CẶN BÃ + NƯỚC TIỂU", "MÔI TRƯỜNG"]
    },
    conclusion: "Động vật thường xuyên trao đổi chất với môi trường. Chúng lấy khí O₂, nước và thức ăn từ môi trường để duy trì sự sống và hoạt động. Sau đó, cơ thể thải khí CO₂, chất cặn bã và nước tiểu ra môi trường.",
    keywords: ["O₂ – NƯỚC – THỨC ĂN", "CO₂ – CHẤT CẶN BÃ – NƯỚC TIỂU"],
    summary: {
      head: ["Hoạt động", "Chất", "Hướng trao đổi"],
      rows: [
        ["Hô hấp", "O₂", "Môi trường → Chuột"],
        ["Hô hấp", "CO₂", "Chuột → Môi trường"],
        ["Uống nước", "Nước", "Môi trường → Chuột"],
        ["Ăn", "Thức ăn", "Môi trường → Chuột"],
        ["Thải", "Chất cặn bã", "Chuột → Môi trường"],
        ["Thải", "Nước tiểu", "Chuột → Môi trường"]
      ]
    },
    finish: {
      title: "THÍ NGHIỆM HOÀN THÀNH!",
      sub: "CHUỘT BẠCH ĐÃ TRAO ĐỔI CHẤT VỚI MÔI TRƯỜNG",
      lines: [
        "Môi trường → O₂ → Chuột",
        "Môi trường → Nước → Chuột",
        "Môi trường → Thức ăn → Chuột",
        "Chuột → CO₂ → Môi trường",
        "Chuột → Chất cặn bã → Môi trường",
        "Chuột → Nước tiểu → Môi trường"
      ],
      replay: "XEM LẠI TƯƠNG TÁC",
      controls: ["DỪNG", "TIẾP TỤC", "XEM LẠI"]
    }
  },
  app: {
    titlePrefix: "THÍ NGHIỆM 4: ",
    help: [
      "Kéo chuột bạch từ khay bên trái, thả lên bàn quan sát. Hai nội dung sẽ được mở khóa.",
      "Nhấp vào chuột để xem thông tin.",
      "Chọn TRAO ĐỔI KHÍ hoặc TRAO ĐỔI NƯỚC, THỨC ĂN VÀ CHẤT THẢI. Em có thể làm nội dung nào trước cũng được.",
      "Làm theo yêu cầu trên màn hình: kéo khí vào hoặc ra khỏi cơ thể chuột, đặt thức ăn và bát nước gần chuột. Sau một lúc, chuột tự thải chất cặn bã và nước tiểu.",
      "Kéo kính phóng đại đến chuột hoặc các vật xung quanh để nhìn rõ hơn. Bấm LÀM LẠI THÍ NGHIỆM bất cứ lúc nào để chơi lại từ đầu."
    ],
    chooseTopic: "CHỌN NỘI DUNG",
    chooseWfw: "Hãy chọn TRAO ĐỔI NƯỚC, THỨC ĂN VÀ CHẤT THẢI trước nhé.",
    magOff: "Hãy đưa kính phóng đại đến chuột hoặc các vật xung quanh.",
    magOn: "Kính phóng đại đang cho em nhìn gần hơn. Nhấp vào kính để cất đi.",
    tapMouse: "Nhấp vào chuột để xem thông tin.",
    nextAir: "Hãy tiếp tục tìm hiểu sự trao đổi khí của chuột.",
    nextWfw: "Hãy tiếp tục tìm hiểu sự trao đổi nước, thức ăn và chất thải của chuột.",
    bodyTitle: "BÊN TRONG CƠ THỂ CHUỘT",
    bodyFlows: [
      "Thức ăn → hệ tiêu hóa → chất dinh dưỡng → máu → tế bào",
      "Không khí → phổi → oxygen → máu → tế bào",
      "Tế bào → carbon dioxide → máu → phổi → môi trường",
      "Máu → thận → nước tiểu → ngoài cơ thể"
    ],
    backToTable: "VỀ BÀN QUAN SÁT",
    learnedTitle: "BẢNG TỔNG HỢP",
    conclusionTitle: "KẾT LUẬN",
    busy: "Em chờ chuột một chút nhé.",
    alreadyDone: "Em đã hoàn thành phần này rồi."
  }
};

TEXT.exp5 = {
  md: {
    title: "TÌM HIỂU CƠ QUAN SINH SẢN CỦA THỰC VẬT CÓ HOA VÀ QUÁ TRÌNH TẠO QUẢ, HẠT Ở CÂY CÀ CHUA",
    steps: ["Cấu tạo hoa", "Thụ phấn", "Thụ tinh", "Quả", "Hạt", "Cây con"],
    tray: { flower: "Hoa cà chua", lens: "Kính lúp 3D", stick: "Que lấy phấn" },
    info: {
      head: ["Thông tin", "Hoa A"],
      rows: [
        ["Loài", "Cà chua"],
        ["Giai đoạn", "Đang nở hoa"],
        ["Màu hoa", "Vàng"],
        ["Trạng thái", "Khỏe mạnh"],
        ["Nhị", "Có"],
        ["Nhụy", "Có"]
      ],
      close: "X"
    },
    buttons: { structure: "QUAN SÁT CẤU TẠO HOA", pollinate: "THỰC HIỆN THỤ PHẤN", lapse: "BẮT ĐẦU QUAN SÁT SỰ TẠO QUẢ VÀ HẠT" },
    parts: {
      stamen: "NHỊ",
      filament: "CHỈ NHỊ",
      anther: "BAO PHẤN",
      pistil: "NHỤY",
      stigma: "ĐẦU NHỤY",
      style: "VÒI NHỤY",
      ovary: "BẦU NHỤY",
      ovule: "NOÃN"
    },
    desc: {
      anther: "Là phần nằm ở đầu chỉ nhị.",
      stigma: "Là phần ở trên cùng của nhụy.",
      style: "Là phần nối đầu nhụy với bầu nhụy.",
      ovary: "Là phần nằm phía dưới của nhụy."
    },
    msg: {
      placeFirst: "Hãy đặt hoa cà chua lên bàn trước.",
      collectWrong: "Hãy đưa que đến bao phấn để lấy hạt phấn.",
      pollenWrong: "Hãy đưa hạt phấn đến đầu nhụy.",
      clickPollen: "Hãy nhấp vào hạt phấn trên đầu nhụy.",
      tubeWrong: "Hãy đưa ống phấn đi xuống qua vòi nhụy.",
      ovuleWrong: "Hãy đưa đầu ống phấn đến một noãn.",
      maleWrong: "Hãy đưa tế bào sinh dục đực theo ống phấn vào bên trong noãn."
    },
    prompt: {
      clickPollen: "Hãy nhấp vào hạt phấn trên đầu nhụy.",
      tubeTask: "Kéo ống phấn đi qua vòi nhụy xuống bầu nhụy.",
      ovuleTask: "Đưa đầu ống phấn đến một noãn.",
      maleTask: "Kéo tế bào sinh dục đực vào bên trong noãn.",
      fertGuide: "Hãy quan sát và thực hiện quá trình đưa tế bào sinh dục đực đến noãn."
    },
    right: {
      anther: "Bao phấn chứa và tạo ra hạt phấn.",
      collected: "Đã lấy hạt phấn từ bao phấn.",
      pollinated: "Thụ phấn đã xảy ra.",
      pollinatedWhy: "Thụ phấn là quá trình hạt phấn được chuyển từ bao phấn đến đầu nhụy.",
      germinated: "Hạt phấn nảy mầm và hình thành ống phấn.",
      ovuleReached: "Ống phấn đã đến noãn.",
      fertBig: "THỤ TINH ĐÃ XẢY RA",
      fertWhy: "Tế bào sinh dục đực kết hợp với tế bào sinh dục cái trong noãn.",
      day7: "Sau khi thụ tinh, bầu nhụy phát triển thành quả.",
      day14: "Nhấp vào quả để quan sát bên trong.",
      seeds: "Sau khi thụ tinh, noãn phát triển thành hạt.",
      ripe: "Quả cà chua đã chín. Nhấp vào quả để quan sát các hạt bên trong.",
      manySeeds: "Quả cà chua chứa nhiều hạt."
    },
    labels: {
      pollen: "HẠT PHẤN",
      tube: "ỐNG PHẤN",
      male: "TẾ BÀO SINH DỤC ĐỰC",
      female: "TẾ BÀO SINH DỤC CÁI",
      fruit: "QUẢ",
      seed: "HẠT",
      arrow: "BẦU NHỤY → QUẢ",
      flesh: "Thịt quả",
      jelly: "Phần dịch nhầy"
    },
    days: ["Ngày 0", "Ngày 3", "Ngày 7", "Ngày 14", "Ngày 21", "Ngày 30"],
    finish: {
      title: "HOÀN THÀNH",
      chain: "NHỊ → HẠT PHẤN → THỤ PHẤN → ỐNG PHẤN → NOÃN → THỤ TINH → BẦU NHỤY THÀNH QUẢ → NOÃN THÀNH HẠT → QUẢ CHÍN CÓ HẠT."
    },
    result: {
      title: "KẾT QUẢ THÍ NGHIỆM",
      lines: [
        "Hoa có cơ quan sinh sản là nhị và nhụy.",
        "Bao phấn chứa và tạo ra hạt phấn.",
        "Thụ phấn là quá trình hạt phấn được chuyển từ bao phấn đến đầu nhụy.",
        "Sau khi hạt phấn đến đầu nhụy, hạt phấn có thể nảy mầm và hình thành ống phấn.",
        "Ống phấn phát triển qua vòi nhụy và đi đến noãn.",
        "Tế bào sinh dục đực theo ống phấn đi vào noãn và kết hợp với tế bào sinh dục cái. Đây là quá trình thụ tinh.",
        "Sau khi thụ tinh, bầu nhụy phát triển thành quả.",
        "Sau khi thụ tinh, noãn phát triển thành hạt.",
        "Quả cà chua tiếp tục phát triển, chuyển từ quả xanh sang quả chín và bên trong chứa nhiều hạt."
      ],
      diagramTitle: "SƠ ĐỒ KIẾN THỨC CUỐI CÙNG",
      diagram: [
        ["NHỊ", "BAO PHẤN", "HẠT PHẤN"],
        ["THỤ PHẤN"],
        ["ĐẦU NHỤY"],
        ["HẠT PHẤN NẢY MẦM"],
        ["ỐNG PHẤN"],
        ["NOÃN"],
        ["TẾ BÀO SINH DỤC ĐỰC + TẾ BÀO SINH DỤC CÁI"],
        ["THỤ TINH"],
        ["BẦU NHỤY → QUẢ", "NOÃN → HẠT"],
        ["QUẢ CHÍN CÓ HẠT"]
      ]
    }
  },
  app: {
    titlePrefix: "THÍ NGHIỆM 5: ",
    help: [
      "Kéo hoa cà chua từ khay bên trái, thả lên bàn quan sát. Nhấp vào hoa để xem thông tin.",
      "Kéo kính lúp đến gần hoa, rồi bấm QUAN SÁT CẤU TẠO HOA. Nhấp vào chấm đang nhấp nháy để xem từng bộ phận theo thứ tự.",
      "Khi đã xem hết các bộ phận, bấm THỰC HIỆN THỤ PHẤN. Kéo que lấy phấn đến bao phấn, rồi kéo que có hạt phấn đến đầu nhụy.",
      "Nhấp vào hạt phấn trên đầu nhụy, kéo ống phấn xuống qua vòi nhụy, đưa đến một noãn, rồi kéo tế bào sinh dục đực vào noãn.",
      "Bấm BẮT ĐẦU QUAN SÁT SỰ TẠO QUẢ VÀ HẠT và làm theo các thông báo. Bấm LÀM LẠI THÍ NGHIỆM bất cứ lúc nào để chơi lại từ đầu."
    ],
    busy: "Em chờ một chút nhé.",
    placed: "Đã đặt hoa cà chua. Hãy kéo kính lúp đến gần hoa.",
    dragFlower: "Kéo hoa cà chua từ khay lên bàn quan sát để bắt đầu.",
    dragLens: "Kéo kính lúp đến gần hoa.",
    flowerOff: "Hãy đặt hoa cà chua lên bàn thí nghiệm.",
    lensOff: "Hãy đưa kính lúp đến gần hoa.",
    lensOn: "Kính lúp đang phóng đại hoa. Nhấp vào kính để cất đi.",
    lensHint: "Bấm QUAN SÁT CẤU TẠO HOA để xem bên trong hoa.",
    tapDots: "Nhấp vào chấm đang nhấp nháy để xem bộ phận tiếp theo.",
    obsOrder: "Hãy quan sát {0} trước nhé.",
    obsDone: "Em đã quan sát xong các bộ phận. Bấm THỰC HIỆN THỤ PHẤN.",
    stickLocked: "Hãy quan sát xong cấu tạo hoa và bấm THỰC HIỆN THỤ PHẤN trước nhé.",
    stickDone: "Hoa đã được thụ phấn rồi.",
    toAnther: "Hãy kéo que lấy phấn đến bao phấn.",
    toStigma: "Hãy kéo que có hạt phấn đến đầu nhụy.",
    loaded: "CÓ PHẤN",
    partsTitle: "BỘ PHẬN CỦA HOA",
    timeTitle: "THỜI GIAN",
    keepGoing: "TIẾP TỤC TUA NHANH",
    tapFruit: "Nhấp vào quả.",
    results: "KẾT LUẬN",
    seeResults: "XEM KẾT QUẢ"
  }
};

TEXT.exp6 = {
  md: {
    title: "TÌM HIỂU SỰ HÌNH THÀNH CÂY CON TỪ HẠT, RỄ, THÂN VÀ LÁ CỦA THỰC VẬT",
    steps: ["CHUẨN BỊ", "ĐẶT MẪU", "TƯỚI NƯỚC", "QUAN SÁT", "CÂY CON", "PHÂN LOẠI", "CÂY TRƯỞNG THÀNH", "HOÀN THÀNH"],
    samples: ["Hạt đậu xanh", "Mẫu rễ khoai lang", "Củ khoai tây có mắt", "Lá cây thuốc bỏng"],
    pots: ["Chậu 1 – ĐẬU XANH", "Chậu 2 – KHOAI LANG", "Chậu 3 – KHOAI TÂY", "Chậu 4 – THUỐC BỎNG"],
    tools: { soil: "Đất trồng", can: "Bình tưới nước", lens: "Kính phóng đại 3D" },
    places: ["CHẬU 1 – HẠT ĐẬU XANH", "CHẬU 2 – RỄ KHOAI LANG", "CHẬU 3 – THÂN KHOAI TÂY", "CHẬU 4 – LÁ THUỐC BỎNG"],
    msg: {
      potWrong: "Hãy đặt chậu vào đúng vị trí.",
      wrong0: "Chưa đúng. Hãy đặt hạt đậu xanh vào CHẬU 1.",
      wrong1: "Chưa đúng. Hãy đặt rễ khoai lang vào CHẬU 2.",
      wrong2: "Chưa đúng. Hãy đặt khoai tây vào CHẬU 3.",
      wrong3: "Chưa đúng. Hãy đặt lá thuốc bỏng vào CHẬU 4.",
      waterOff: "Hãy tưới nước cho chậu có cây.",
      classWrong: "Chưa đúng. Hãy quan sát lại thí nghiệm."
    },
    right: {
      pot: "Đã đặt chậu đúng vị trí.",
      sample0: "Đúng! Đây là hạt đậu xanh.",
      sample1: "Đúng! Đây là rễ khoai lang.",
      sample2: "Đúng! Đây là thân khoai tây có mắt có khả năng phát triển thành cây mới.",
      sample3: "Đúng! Đây là lá cây thuốc bỏng có khả năng hình thành cây con.",
      water: "Đã cung cấp nước cho Chậu [số].",
      germ: "Hạt bắt đầu nảy mầm.",
      made: [
        "Cây con được hình thành từ hạt.",
        "Cây con được hình thành từ rễ khoai lang.",
        "Cây con được hình thành từ thân khoai tây.",
        "Cây con được hình thành từ lá cây thuốc bỏng."
      ],
      classOne: "Chính xác!",
      classAll: "Em đã phân loại đúng 4 cách hình thành cây con."
    },
    start: "▶ BẮT ĐẦU QUAN SÁT",
    days: ["NGÀY 0", "NGÀY 2", "NGÀY 4", "NGÀY 7", "NGÀY 14"],
    stages: { young: "CÂY CON", growing: "CÂY LỚN DẦN", mature: "CÂY TRƯỞNG THÀNH" },
    plantlets: "CÂY CON ĐÃ HÌNH THÀNH",
    lens: ["HẠT ĐẬU XANH", "RỄ KHOAI LANG", "MẮT KHOAI TÂY", "MÉP LÁ THUỐC BỎNG"],
    zoom: ["ĐẬU XANH – HÌNH THÀNH TỪ HẠT", "KHOAI LANG – HÌNH THÀNH TỪ RỄ", "KHOAI TÂY – HÌNH THÀNH TỪ THÂN", "THUỐC BỎNG – HÌNH THÀNH TỪ LÁ"],
    back: "← QUAY LẠI QUAN SÁT 4 CHẬU",
    classify: { task: "Hãy kéo mỗi thẻ vào đúng cây.", cards: ["HẠT", "RỄ", "THÂN", "LÁ"] },
    table: {
      head: ["Chậu", "Vật mẫu", "Cây con hình thành từ"],
      rows: [
        ["Chậu 1", "Hạt đậu xanh", "Hạt"],
        ["Chậu 2", "Rễ khoai lang", "Rễ"],
        ["Chậu 3", "Củ khoai tây", "Thân"],
        ["Chậu 4", "Lá thuốc bỏng", "Lá"]
      ]
    },
    compare: ["HẠT → CÂY ĐẬU XANH", "RỄ → CÂY KHOAI LANG", "THÂN → CÂY KHOAI TÂY", "LÁ → CÂY THUỐC BỎNG"],
    result: {
      title: "KẾT QUẢ THÍ NGHIỆM",
      lines: ["HẠT ĐẬU XANH → CÂY CON", "RỄ KHOAI LANG → CÂY CON", "THÂN KHOAI TÂY → CÂY CON", "LÁ THUỐC BỎNG → CÂY CON"],
      sentence: "Cây con có thể hình thành từ những bộ phận khác nhau của thực vật.",
      conclusion: "Cây con có thể được hình thành từ hạt, rễ, thân hoặc lá. Cây con lớn lên và phát triển thành cây trưởng thành.",
      diagram: [
        ["HẠT", "CÂY ĐẬU XANH CON", "CÂY ĐẬU XANH TRƯỞNG THÀNH"],
        ["RỄ KHOAI LANG", "CÂY KHOAI LANG CON", "CÂY KHOAI LANG TRƯỞNG THÀNH"],
        ["THÂN KHOAI TÂY", "CÂY KHOAI TÂY CON", "CÂY KHOAI TÂY TRƯỞNG THÀNH"],
        ["LÁ THUỐC BỎNG", "CÂY CON", "CÂY THUỐC BỎNG TRƯỞNG THÀNH"]
      ]
    }
  },
  app: {
    titlePrefix: "THÍ NGHIỆM 6: ",
    help: [
      "Em có thể dùng 1, 2, 3 hoặc cả 4 chậu. Kéo chậu từ khay bên trái, thả vào đúng vị trí có nhãn trên bàn. Sau đó kéo vật mẫu vào đúng chậu của nó.",
      "Kéo bình tưới đến chậu đã có vật mẫu để tưới nước. Khi có ít nhất 1 chậu đã đủ chậu, vật mẫu và nước, bấm BẮT ĐẦU QUAN SÁT. Chỉ những chậu đã chuẩn bị xong mới lớn.",
      "Kéo kính phóng đại đến một chậu để nhìn gần. Nhấp vào một chậu để phóng to chậu đó, bấm QUAY LẠI QUAN SÁT 4 CHẬU để trở về.",
      "Khi cây con đã hình thành, kéo mỗi thẻ (HẠT, RỄ, THÂN hoặc LÁ) vào đúng cây. Sau đó bấm TIẾP TỤC TUA NHANH để xem cây lớn lên.",
      "Bấm LÀM LẠI THÍ NGHIỆM bất cứ lúc nào để chơi lại từ đầu."
    ],
    potsTask: "Hãy kéo chậu vào đúng vị trí trên bàn. Em có thể dùng 1, 2, 3 hoặc cả 4 chậu.",
    sampleTask: "Hãy kéo vật mẫu vào đúng chậu của nó.",
    waterTask: "Hãy dùng bình tưới để tưới nước cho chậu đã có vật mẫu.",
    startTask: "Bấm BẮT ĐẦU QUAN SÁT. Em cũng có thể đặt thêm chậu trước khi bấm.",
    classTask: "Hãy kéo mỗi thẻ vào đúng cây.",
    growTask: "Bấm TIẾP TỤC TUA NHANH để xem cây con lớn lên.",
    busy: "Em chờ một chút nhé.",
    potFirst: "Hãy đặt chậu của vật mẫu này lên bàn trước.",
    locked: "Thí nghiệm đã bắt đầu. Muốn dùng thêm chậu, em bấm LÀM LẠI THÍ NGHIỆM.",
    backSome: "← QUAY LẠI QUAN SÁT CÁC CHẬU",
    classAllSome: "Em đã phân loại đúng tất cả.",
    lensOff: "Hãy đưa kính phóng đại đến một chậu.",
    lensEmpty: "Chậu này chưa có vật mẫu. Hãy đặt vật mẫu vào chậu trước.",
    soilHave: "Chậu đã có đất rồi.",
    lensOn: "Kính phóng đại đang cho em nhìn gần hơn. Nhấp vào kính để cất đi.",
    keepGoing: "TIẾP TỤC TUA NHANH",
    timeTitle: "THỜI GIAN",
    tapPot: "Nhấp vào một chậu để nhìn gần hơn.",
    tableTitle: "BẢNG SO SÁNH",
    conclusionTitle: "KẾT LUẬN",
    diagramTitle: "SƠ ĐỒ TỔNG KẾT"
  }
};

TEXT.exp7 = {
  md: {
    title: "TÌM HIỂU SỰ SINH SẢN VÀ VÒNG ĐỜI CỦA ĐỘNG VẬT ĐẺ TRỨNG – BƯỚM",
    steps: ["BƯỚM ĐỰC + BƯỚM CÁI", "GIAO PHỐI", "THỤ TINH", "BƯỚM CÁI ĐẺ TRỨNG", "TRỨNG", "SÂU NON", "NHỘNG", "BƯỚM TRƯỞNG THÀNH"],
    tools: { male: "BƯỚM ĐỰC", female: "BƯỚM CÁI", lens: "KÍNH LÚP", leaf: "LÁ CÂY", ruler: "THƯỚC ĐO" },
    labels: {
      male: "BƯỚM ĐỰC",
      female: "BƯỚM CÁI",
      pair: "BƯỚM ĐỰC + BƯỚM CÁI",
      mating: "GIAO PHỐI",
      zygote: "TRỨNG ĐÃ THỤ TINH",
      eggs: "TRỨNG",
      eggsLens: "TRỨNG BƯỚM",
      larva: "SÂU NON (ẤU TRÙNG)",
      moult: ["LẦN LỘT XÁC 1", "LẦN LỘT XÁC 2", "LẦN LỘT XÁC 3"],
      pupa: "NHỘNG",
      cut: "MẶT CẮT BÊN TRONG NHỘNG",
      adult: "BƯỚM TRƯỞNG THÀNH"
    },
    moultLine: ["LẦN 1", "LẦN 2", "LẦN 3"],
    growth: ["SÂU NHỎ", "SÂU LỚN HƠN", "SÂU TRƯỞNG THÀNH"],
    fert: { sperm: "TINH TRÙNG CỦA BƯỚM ĐỰC", egg: "TRỨNG CỦA BƯỚM CÁI", step: "THỤ TINH" },
    days: ["NGÀY 0", "NGÀY 3", "NGÀY 7", "NGÀY 14", "NGÀY 18", "NGÀY 28"],
    buttons: {
      go: "▶ TIẾP TỤC",
      hatch: "▶ CHUYỂN SANG GIAI ĐOẠN NỞ",
      cut: "[ MẶT CẮT 3D ]",
      emerge: "▶ TUA NHANH THỜI GIAN VŨ HÓA"
    },
    marks: {
      eggs: "ĐÃ QUAN SÁT TRỨNG ✓",
      fed: "ĐÃ CHO SÂU ĂN ✓",
      pupa: "ĐÃ QUAN SÁT NHỘNG ✓",
      inside: "ĐÃ QUAN SÁT BÊN TRONG NHỘNG ✓"
    },
    parts: {
      wing: "CÁNH ĐANG HÌNH THÀNH",
      eye: "MẮT KÉP ĐANG HÌNH THÀNH",
      leg: "CHÂN KHỚP ĐANG HÌNH THÀNH",
      proboscis: "VÒI HÚT ĐANG HÌNH THÀNH"
    },
    msg: {
      placeTask: "Hãy đặt bướm vào khu vực quan sát.",
      maleOff: "Hãy đặt bướm vào khu vực quan sát.",
      femaleOff: "Hãy đặt bướm vào khu vực quan sát.",
      maleFar: "Hãy đưa bướm đực đến gần bướm cái.",
      mateTask: "Hãy đưa bướm đực đến gần bướm cái.",
      femaleLeaf: "Hãy đặt bướm cái lên lá cây.",
      layTask: "Hãy đặt bướm cái lên lá cây.",
      lensEggsOff: "Hãy đưa kính lúp đến cụm trứng để quan sát.",
      lensEggsTask: "Hãy đưa kính lúp đến cụm trứng để quan sát.",
      leafFar: "Hãy đưa lá cây đến gần sâu non.",
      feedTask: "Hãy đưa lá cây đến gần sâu non.",
      rulerFar: "Hãy đưa thước đến gần sâu non để đo.",
      lensPupaOff: "Hãy đưa kính lúp đến gần nhộng để quan sát.",
      lensPupaTask: "Hãy đưa kính lúp đến gần nhộng để quan sát.",
      partOff: "Hãy nhấp vào bộ phận đang hình thành bên trong nhộng.",
      partTask: "Hãy nhấp vào bộ phận đang hình thành bên trong nhộng.",
      sortTask: "Hãy kéo các thẻ và sắp xếp đúng vòng đời của bướm.",
      sortWrong: "Chưa đúng. Hãy kiểm tra lại thứ tự các giai đoạn phát triển.",
      locked: "Hãy hoàn thành bước trước để tiếp tục."
    },
    right: {
      male: "Bướm đực là bướm trưởng thành có khả năng tham gia sinh sản.",
      pair: "Bướm đực và bướm cái trưởng thành có thể sinh sản.",
      mate: "Bướm đực và bướm cái giao phối để thực hiện quá trình sinh sản.",
      fert: "Thụ tinh xảy ra khi tinh trùng của bướm đực kết hợp với trứng của bướm cái.",
      afterFert: "Sau khi thụ tinh, bướm cái chuẩn bị đẻ trứng trên lá cây.",
      layStart: "Hãy quan sát bướm cái đẻ trứng trên lá cây.",
      laid: "Bướm cái đẻ trứng trên mặt dưới của lá.",
      eggsLens: "Trứng bướm rất nhỏ và bám trên mặt dưới lá.",
      eggsGrow: "Trứng đang phát triển và chuẩn bị nở.",
      larva: "Sâu non ăn rất nhiều lá cây, lớn nhanh và lột xác nhiều lần để tăng kích thước.",
      eating: "Sâu non đang ăn lá.",
      length: "Chiều dài sâu non đang tăng lên.",
      pupa: "Sâu non đã hóa thành nhộng.",
      pupaStill: "Toàn bộ cơ thể bên trong biến đổi thành bướm.",
      emerging: "Bướm đang chuẩn bị thoát khỏi vỏ nhộng.",
      adult: "Bướm thoát khỏi vỏ nhộng, giương cánh khô ráo, sẵn sàng bay."
    },
    sort: {
      title: "SẮP XẾP VÒNG ĐỜI CỦA BƯỚM",
      cards: ["TRỨNG", "SÂU NON", "NHỘNG", "BƯỚM TRƯỞNG THÀNH"],
      slots: ["VỊ TRÍ 1", "VỊ TRÍ 2", "VỊ TRÍ 3", "VỊ TRÍ 4"],
      hint: "TRỨNG → SÂU NON → NHỘNG → BƯỚM TRƯỞNG THÀNH",
      right: "Chính xác! Em đã sắp xếp đúng vòng đời của bướm.",
      summary: "Bướm phát triển qua 4 giai đoạn: trứng, sâu non, nhộng và bướm trưởng thành. Bướm trưởng thành tiếp tục sinh sản, tạo ra thế hệ bướm mới."
    },
    diagram: ["BƯỚM ĐỰC + BƯỚM CÁI", "GIAO PHỐI", "THỤ TINH", "BƯỚM CÁI ĐẺ TRỨNG", "TRỨNG", "SÂU NON", "NHỘNG", "BƯỚM TRƯỞNG THÀNH", "TIẾP TỤC SINH SẢN", "THẾ HỆ BƯỚM MỚI"],
    finish: {
      title: "HOÀN THÀNH THÍ NGHIỆM",
      line: "Em đã quan sát được quá trình sinh sản và vòng đời của bướm.",
      chain: ["BƯỚM ĐỰC + BƯỚM CÁI", "GIAO PHỐI", "THỤ TINH", "ĐẺ TRỨNG", "TRỨNG", "SÂU NON", "NHỘNG", "BƯỚM TRƯỞNG THÀNH", "TIẾP TỤC SINH SẢN"],
      message: "Em đã quan sát được sự sinh sản và vòng đời của bướm từ khi bướm trưởng thành sinh sản cho đến khi hình thành bướm trưởng thành mới.",
      conclusionTitle: "KẾT LUẬN",
      conclusion: [
        "Bướm là động vật đẻ trứng. Trong quá trình sinh sản, bướm đực và bướm cái giao phối, sau đó xảy ra thụ tinh. Bướm cái đẻ trứng trên lá cây.",
        "Bướm phát triển qua 4 giai đoạn: trứng → sâu non → nhộng → bướm trưởng thành. Bướm trưởng thành tiếp tục sinh sản, tạo ra thế hệ bướm mới."
      ],
      conclusionLast: "Bướm đẻ trứng và phát triển qua 4 giai đoạn: trứng, sâu non, nhộng và bướm trưởng thành. Bướm trưởng thành tiếp tục sinh sản, tạo thành một vòng đời mới."
    }
  },
  app: {
    titlePrefix: "THÍ NGHIỆM 7: ",
    help: [
      "Kéo bướm đực và bướm cái từ khay bên trái, thả vào khu vườn. Sau đó kéo bướm đực đến gần bướm cái.",
      "Xem sơ đồ thụ tinh, bấm TIẾP TỤC, rồi kéo bướm cái từ khay lên lá cây để đẻ trứng.",
      "Bấm CHUYỂN SANG GIAI ĐOẠN NỞ (em có thể kéo kính lúp đến cụm trứng để nhìn gần trước). Khi sâu non xuất hiện, kéo lá cây đến gần sâu để cho ăn. Kéo thước đo đến gần sâu để đo chiều dài.",
      "Khi nhộng xuất hiện, bấm MẶT CẮT 3D để nhìn vào bên trong nhộng. Em có thể nhấp vào các chấm sáng để xem từng bộ phận. Sau đó bấm TUA NHANH THỜI GIAN VŨ HÓA.",
      "Bướm mới bay đến bông hoa hút mật. Sau đó kéo bốn thẻ vào đúng thứ tự vòng đời. Bấm LÀM LẠI THÍ NGHIỆM bất cứ lúc nào để chơi lại từ đầu."
    ],
    busy: "Em chờ một chút nhé.",
    zone: "KHU VỰC QUAN SÁT",
    lensNothing: "Hãy đưa kính lúp đến trứng, sâu non hoặc nhộng.",
    lensOn: "Kính lúp đang cho em nhìn gần hơn. Nhấp vào kính để cất đi.",
    timeTitle: "THỜI GIAN",
    stageTitle: "GIAI ĐOẠN",
    tapDots: "Em có thể nhấp vào các chấm sáng để xem từng bộ phận bên trong nhộng.",
    hatchTask: "Bấm ▶ CHUYỂN SANG GIAI ĐOẠN NỞ. Em có thể dùng kính lúp để nhìn cụm trứng.",
    cutTask: "Bấm [ MẶT CẮT 3D ] để xem bên trong nhộng.",
    nectar: "Bướm bay đến bông hoa để hút mật.",
    keepGoing: "Đợi một chút, sâu non đang lớn lên.",
    hintChain: "Gợi ý",
    diagramTitle: "SƠ ĐỒ TỔNG HỢP",
    conclusionTitle: "KẾT LUẬN",
    moultTitle: "SÂU NON LỚN LÊN",
    cardsTitle: "THẺ GIAI ĐOẠN",
    sortHelp: "Kéo mỗi thẻ vào đúng vị trí trên bàn.",
    rulerAway: "Nhấp để cất thước đo",
    newLife: "Bướm mới bắt đầu một vòng đời mới."
  }
};

TEXT.exp8 = {
  md: {
    title: "TÌM HIỂU SỰ SINH SẢN VÀ VÒNG ĐỜI CỦA ĐỘNG VẬT ĐẺ CON – HEO",
    steps: ["HEO ĐỰC + HEO CÁI", "TINH TRÙNG + TRỨNG", "THỤ TINH", "HỢP TỬ", "PHÔI", "THAI", "HEO CON", "HEO CON LỚN DẦN", "HEO TRƯỞNG THÀNH"],
    stageTitles: [
      "GIAI ĐOẠN 1: HEO ĐỰC VÀ HEO CÁI",
      "GIAI ĐOẠN 2: TINH TRÙNG VÀ TRỨNG",
      "GIAI ĐOẠN 3: THỤ TINH",
      "GIAI ĐOẠN 4: HỢP TỬ",
      "GIAI ĐOẠN 5: HỢP TỬ PHÁT TRIỂN THÀNH PHÔI",
      "GIAI ĐOẠN 6: PHÔI PHÁT TRIỂN THÀNH THAI",
      "GIAI ĐOẠN 7: HEO CON",
      "GIAI ĐOẠN 8: HEO CON LỚN DẦN",
      "GIAI ĐOẠN 9: HEO TRƯỞNG THÀNH"
    ],
    tools: { male: "HEO ĐỰC", female: "HEO CÁI", lens: "KÍNH PHÓNG ĐẠI" },
    info: {
      head: ["Thông tin", "Nội dung"],
      species: ["Loài", "Heo"],
      sex: ["Giới tính", "Đực", "Cái"],
      stage: ["Giai đoạn", "Trưởng thành"],
      health: ["Tình trạng", "Khỏe mạnh"]
    },
    buttons: {
      start: "▶ BẮT ĐẦU QUAN SÁT SỰ SINH SẢN VÀ VÒNG ĐỜI",
      embryo: "▶ THEO DÕI HỢP TỬ PHÁT TRIỂN",
      review: "XEM LẠI THÍ NGHIỆM",
      reviewStage: "XEM LẠI GIAI ĐOẠN"
    },
    labels: {
      male: "HEO ĐỰC",
      female: "HEO CÁI",
      sperm: "TINH TRÙNG",
      egg: "TRỨNG",
      zygoteTitle: "THỤ TINH ĐÃ XẢY RA",
      kittenNew: "HEO CON MỚI SINH",
      compare: ["HEO CON MỚI SINH", "HEO CON 1 THÁNG", "HEO CON 2 THÁNG"],
      embryo: "PHÔI"
    },
    cellInfo: { sperm: "Tế bào sinh dục đực", egg: "Tế bào sinh dục cái" },
    msg: {
      placeMaleTask: "Hãy kéo heo đực vào khu vực quan sát.",
      placeFemaleTask: "Hãy kéo heo cái lên bàn quan sát và đặt cạnh heo đực.",
      maleOff: "Hãy đặt heo đực vào khu vực quan sát.",
      femaleOff: "Hãy đặt heo cái vào khu vực quan sát.",
      identifyTask: "Hãy xác định heo đực và heo cái.",
      identifyWrong: "Hãy quan sát và xác định đúng heo đực hoặc heo cái.",
      cellsTask: "Hãy đưa tinh trùng vào khu vực HEO ĐỰC và trứng vào khu vực HEO CÁI.",
      spermWrong: "Chưa đúng. Hãy đưa tinh trùng vào khu vực heo đực.",
      eggWrong: "Chưa đúng. Hãy đưa trứng vào khu vực heo cái.",
      fertilizeTask: "Hãy chọn một tinh trùng và đưa tinh trùng đến gần trứng.",
      eggClick: "Hãy chọn một tinh trùng để thực hiện quá trình thụ tinh.",
      spermFar: "Hãy đưa tinh trùng đến trứng.",
      zygoteLensTask: "Hãy dùng kính phóng đại để quan sát hợp tử.",
      lensZygoteOff: "Hãy đưa kính đến gần hợp tử để quan sát.",
      lensOff: "Hãy đưa kính đến gần đối tượng cần quan sát.",
      embryoLensTask: "Hãy dùng kính phóng đại để quan sát phôi.",
      markLocked: "Hãy hoàn thành mốc trước để tiếp tục quan sát.",
      kittenTask: "Hãy nhấp vào heo con để quan sát.",
      kittenOff: "Hãy nhấp vào heo con để quan sát.",
      kittenLensTask: "Hãy dùng kính phóng đại để quan sát heo con.",
      sortTask: "Hãy kéo các thẻ và sắp xếp theo đúng trình tự sinh sản và phát triển của heo.",
      sortWrong: "Chưa đúng. Hãy quan sát lại trình tự từ thụ tinh đến khi heo trưởng thành.",
      phaseDone: "Em đã hoàn thành giai đoạn này."
    },
    right: {
      male: "Đã đặt heo đực.",
      female: "Đã đặt heo cái.",
      bothPlaced: "Đã đặt heo cái. Hai con heo đã được đặt đúng vị trí.",
      intro: "Trong sinh sản, heo đực tạo ra tế bào sinh dục đực, còn heo cái tạo ra tế bào sinh dục cái.",
      maleId: "Heo đực tạo ra tế bào sinh dục đực.",
      femaleId: "Heo cái tạo ra tế bào sinh dục cái.",
      spermInfo: "Heo đực tạo ra tinh trùng.",
      eggInfo: "Heo cái tạo ra trứng.",
      spermPlaced: "Đúng! Đây là tế bào sinh dục đực.",
      eggPlaced: "Đúng! Đây là tế bào sinh dục cái.",
      fertilized: "Thụ tinh là sự kết hợp giữa tế bào sinh dục đực và tế bào sinh dục cái.",
      zygote: "Sau khi thụ tinh, hợp tử được hình thành.",
      kittenBorn: "Sau khi thai phát triển đầy đủ trong cơ thể heo mẹ, heo con được sinh ra.",
      kittenLens: "Heo con mới sinh có kích thước nhỏ và khả năng vận động còn yếu.",
      fetusPart: "Các bộ phận cơ thể của thai ngày càng phát triển rõ hơn.",
      compareInfo: "Heo con 2 tháng tuổi có kích thước lớn hơn và khả năng vận động tốt hơn heo con mới sinh.",
      compareAll: "Qua từng giai đoạn, heo con tăng kích thước và khả năng vận động ngày càng hoàn thiện.",
      adultAll: "Heo con tiếp tục lớn lên, cơ thể phát triển hoàn thiện và trở thành heo trưởng thành."
    },
    marks: {
      embryo: ["Ngày 0", "Ngày 10", "Ngày 20", "Ngày 30"],
      fetus: ["Ngày 30", "Ngày 70", "Gần ngày sinh"],
      growth: ["1 tuần", "2 tuần", "1 tháng", "2 tháng"],
      adult: ["2 tháng", "6 tháng", "1 năm"]
    },
    markInfo: {
      embryo: [
        { msg: "Hợp tử mới được hình thành.", lines: [] },
        { msg: "Hợp tử bắt đầu phân chia thành nhiều tế bào.", lines: [] },
        { msg: "Các tế bào tiếp tục phân chia và phát triển.", lines: [] },
        { msg: "Hợp tử tiếp tục phát triển thành phôi.", lines: [] }
      ],
      fetus: [
        { msg: "Cơ thể còn nhỏ.", lines: ["Các cấu trúc bắt đầu rõ."] },
        { msg: "Các bộ phận cơ thể rõ hơn.", lines: ["Có thể nhận biết:", "đầu", "thân", "chân", "tai", "đuôi"] },
        {
          msg: "Phôi tiếp tục phát triển, các bộ phận cơ thể dần hình thành và thai lớn lên trong cơ thể heo mẹ.",
          lines: ["Thai lớn hơn.", "Hình dạng cơ thể rõ hơn."]
        }
      ],
      growth: [
        {
          msg: "Heo con bắt đầu lớn lên và vận động nhiều hơn.",
          lines: ["lớn hơn một chút", "đi lại vững hơn", "vẫn phụ thuộc chủ yếu vào sữa mẹ"]
        },
        {
          msg: "Heo con lớn nhanh và bắt đầu tập ăn.",
          lines: ["cơ thể lớn hơn", "chạy theo heo mẹ", "vẫn bú sữa mẹ", "bắt đầu tập ăn thức ăn phù hợp"]
        },
        {
          msg: "Heo con ăn thêm thức ăn và hoạt động độc lập hơn.",
          lines: ["cơ thể lớn rõ rệt", "đi lại tốt hơn", "chơi", "ăn thêm thức ăn phù hợp"]
        },
        {
          msg: "Heo con ngày càng lớn và tự lập hơn.",
          lines: ["cơ thể lớn hơn", "chạy nhảy tốt hơn", "ăn thức ăn phù hợp", "ít phụ thuộc vào sữa mẹ hơn"]
        }
      ],
      adult: [
        { msg: "cơ thể còn nhỏ", lines: ["hoạt động nhanh nhẹn", "có thể tự ăn thức ăn phù hợp"] },
        { msg: "cơ thể lớn hơn", lines: ["chân phát triển", "thân phát triển", "cơ thể nặng hơn nhiều", "vận động linh hoạt"] },
        {
          msg: "cơ thể đạt kích thước gần trưởng thành",
          lines: ["vận động hoàn thiện", "có thể tự kiếm ăn", "có khả năng sinh sản khi trưởng thành"]
        }
      ]
    },
    parts: { head: "đầu", body: "thân", legs: "chân", tail: "đuôi", ears: "tai" },
    regions: ["Mắt", "Tai", "Chân", "Thân"],
    newborn: ["kích thước nhỏ", "mắt đã mở", "tai nhỏ", "chân còn yếu", "vận động hạn chế", "phụ thuộc vào heo mẹ", "bú sữa mẹ"],
    sort: {
      title: "SẮP XẾP QUÁ TRÌNH SINH SẢN VÀ PHÁT TRIỂN CỦA HEO",
      cards: ["TINH TRÙNG + TRỨNG", "THỤ TINH", "HỢP TỬ", "PHÔI", "THAI", "HEO CON", "HEO CON LỚN DẦN", "HEO TRƯỞNG THÀNH"],
      right: "Chính xác! Em đã xác định đúng quá trình sinh sản và các giai đoạn phát triển của heo."
    },
    finish: {
      title: "HOÀN THÀNH THÍ NGHIỆM!",
      line: "Em đã tìm hiểu được quá trình sinh sản và vòng đời của heo.",
      conclusionTitle: "KẾT LUẬN",
      conclusion: "Heo sinh sản bằng cách sinh con. Heo đực tạo ra tinh trùng, heo cái tạo ra trứng. Khi tinh trùng kết hợp với trứng sẽ xảy ra thụ tinh và hình thành hợp tử. Hợp tử phát triển thành phôi, phôi tiếp tục phát triển thành thai trong cơ thể heo mẹ. Khi phát triển đầy đủ, heo con được sinh ra. Sau khi sinh, heo con lớn dần, kích thước cơ thể tăng lên, khả năng vận động và tự ăn ngày càng hoàn thiện, cuối cùng phát triển thành heo trưởng thành.",
      end: "KẾT THÚC THÍ NGHIỆM",
      endTick: "HOÀN THÀNH ✓",
      endLine: "Em đã tìm hiểu được sự sinh sản và vòng đời của heo."
    }
  },
  app: {
    titlePrefix: "THÍ NGHIỆM 8: ",
    help: [
      "Kéo heo đực và heo cái từ khay bên trái lên bàn quan sát, rồi bấm BẮT ĐẦU QUAN SÁT. Nhấp vào từng con heo để xác định heo đực và heo cái.",
      "Nhấp vào tinh trùng và trứng, rồi kéo tinh trùng vào khu vực heo đực, kéo trứng vào khu vực heo cái. Ở giai đoạn thụ tinh, kéo một tinh trùng đến gần trứng.",
      "Kéo kính phóng đại đến hợp tử, phôi, thai và heo con để quan sát. Kính chỉ dùng để nhìn, không làm đổi thí nghiệm.",
      "Ở các thanh thời gian, nhấp hoặc kéo đến mốc tiếp theo. Mốc chưa mở thì bị khóa. Sau mỗi giai đoạn, bấm TIẾP TỤC.",
      "Cuối cùng kéo 8 thẻ vào đúng thứ tự. Bấm LÀM LẠI THÍ NGHIỆM bất cứ lúc nào để chơi lại từ đầu."
    ],
    busy: "Em chờ một chút nhé.",
    zone: "BÀN QUAN SÁT",
    maleArea: "KHU VỰC HEO ĐỰC",
    femaleArea: "KHU VỰC HEO CÁI",
    startTask: "Bấm nút BẮT ĐẦU QUAN SÁT.",
    startLocked: "Hãy đặt cả heo đực và heo cái lên bàn quan sát trước.",
    zygoteClickTask: "Hãy nhấp vào hợp tử.",
    markTask: "Hãy nhấp mốc tiếp theo trên thanh thời gian.",
    fetusPartsTask: "Hãy nhấp vào đầu, thân, chân và đuôi của thai.",
    fetusLensTask: "Hãy dùng kính phóng đại để quan sát thai.",
    compareTask: "Hãy nhấp vào từng heo con để so sánh.",
    lensEmbryoEarly: "Hãy theo dõi đến Ngày 30 rồi dùng kính để quan sát phôi.",
    lensFetusEarly: "Hãy theo dõi đến mốc Gần ngày sinh rồi dùng kính để quan sát thai.",
    kittenFirst: "Hãy nhấp vào heo con trước, rồi dùng kính.",
    lensOn: "Kính phóng đại đang cho em nhìn gần hơn. Nhấp vào kính để cất đi.",
    next: "▶ TIẾP TỤC",
    infoTitle: "THÔNG TIN QUAN SÁT",
    timeTitle: "THANH THỜI GIAN",
    stageTitle: "GIAI ĐOẠN",
    prepTitle: "CHUẨN BỊ",
    compareInfo: ["Heo con mới sinh nhỏ và vận động còn yếu.", "Heo con 1 tháng tuổi lớn hơn heo mới sinh và đi lại tốt hơn."],
    diagramTitle: "SƠ ĐỒ TỔNG QUÁT",
    reviewNote: "Đang xem lại. Thí nghiệm giữ nguyên, em không phải làm lại nhiệm vụ nào.",
    reviewBack: "QUAY LẠI",
    reviewClose: "XONG",
    cardsTitle: "THẺ GIAI ĐOẠN",
    slotNumber: "VỊ TRÍ",
    motherLabel: "HEO MẸ"
  }
};
```

=============================================================================================================
STYLE CARD, KITS AND REFERENCE SOURCE: keep them word for word
=============================================================================================================

STYLE CARD
Name: Low-Poly
Family: Filters over 3D
Use: explainer
Look: A miniature world of flat, faceted shapes, like folded paper or cut stone: every triangle is one tone, and neighbours differ slightly, inside a short palette of sand, coral and cream against teal water and sage greens.
Motion: Things grow by unfolding facet by facet from one point, or pop out of the ground with a bounce; water heaves so its facets keep catching the light, clouds drift, small cut-gem droplets rise and fall.
Light: One low, warm sun from the side with soft-edged shadows, a cool blue sky filling the shadow sides so every facet turns either warm or cool, and peach haze that swallows the distance.
Materials: Matte paper-like facets with no texture at all; only the water is slightly glossy. Colour comes per triangle from the palette, never from gradients.
Camera: One continuous crane move on a long lens with tilt-shift-shallow focus, so the landscape feels like a tabletop model: close on each stage in turn, then out to the whole scene.
Finish: True depth of field and motion blur, colours kept true (neutral tone curve), a gentle vignette and only enough grain to keep the sky from banding. No filter pass: the facets are real geometry.
Good for: Processes that happen in a place: cycles, journeys, supply chains, how a system of parts feeds itself. Each stage is a spot in the landscape with a paper flag, and the camera travels the route between them.

STAGE KIT (lib/stage.js)
```js
// STAGE: a small film-style rendering kit for three.js motion graphics. Classic script; needs a global THREE (core only,
// no addons). It gives every style the same pipeline:
//   - one clock: stage.seek(t) builds the whole frame for time t, so frames can be rendered alone and in any order
//   - accumulation rendering: each frame is the average of N sub-renders, which gives real motion blur, anti-aliasing,
//     true depth of field (the camera moves across a lens aperture) and soft area-light shadows (lights move across
//     their own surface), all without post-process tricks
//   - HDR bloom, tone mapping, vignette, grain, chromatic aberration and a crisp 2D overlay for captions
//   - code-built lighting environments (no HDRI files), a real mirror floor, canvas textures, text planes, easing,
//     seeded random and noise
// Globals: K (helpers) and registerStyle(). A style is { id, name, ..., render: {...}, build(S) -> { update(t), overlay? } }.
(function (root) {
  const THREE = root.THREE;
  const K = {};
  const STYLES = [];
  root.STYLES = STYLES;
  root.registerStyle = (s) => { STYLES.push(s); return s; };

  // ---------------------------------------------------------------- maths
  K.clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  K.lerp = (a, b, t) => a + (b - a) * t;
  K.map = (x, a, b, c, d) => c + (d - c) * K.clamp((x - a) / (b - a));
  K.smooth = (a, b, x) => { const t = K.clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  // progress of time t through the window [a, b], 0..1, optionally eased: K.seg(t, 1, 2.5, K.ease.out)
  K.seg = (t, a, b, ease) => { const u = K.clamp((t - a) / (b - a)); return ease ? ease(u) : u; };
  K.ease = {
    linear: (t) => t,
    in: (t) => t * t * t,
    out: (t) => 1 - Math.pow(1 - t, 3),
    inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    outQuint: (t) => 1 - Math.pow(1 - t, 5),
    inOutQuint: (t) => (t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2),
    outExpo: (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
    inExpo: (t) => (t <= 0 ? 0 : Math.pow(2, 10 * t - 10)),
    outBack: (t, s = 1.70158) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2),
    inBack: (t, s = 1.70158) => (s + 1) * t * t * t - s * t * t,
    outElastic: (t) => (t <= 0 ? 0 : t >= 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI) / 3) + 1),
    outBounce: (t) => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375; return n * (t -= 2.625 / d) * t + 0.984375; },
  };
  // damped spring from 0 to 1 starting at time 0 (t in seconds). freq in Hz, damp 0..1 (1 = no overshoot)
  K.spring = (t, freq = 2.2, damp = 0.45) => {
    if (t <= 0) return 0;
    const w = 2 * Math.PI * freq;
    if (damp >= 1) return 1 - Math.exp(-w * t) * (1 + w * t);
    const wd = w * Math.sqrt(1 - damp * damp);
    return 1 - Math.exp(-damp * w * t) * (Math.cos(wd * t) + (damp * w / wd) * Math.sin(wd * t));
  };
  // keyframe track: K.track([[0, [0,2,8]], [3, [2,2,6], 'inOut'], [6, 5, K.ease.out]]) -> f(t). Values are numbers or
  // arrays; the ease on a key shapes the move INTO that key.
  K.track = (keys) => (t) => {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      if (t <= keys[i][0]) {
        const [t0, v0] = keys[i - 1], [t1, v1, e] = keys[i];
        const fn = typeof e === 'function' ? e : K.ease[e || 'inOut'];
        const u = fn((t - t0) / (t1 - t0));
        return Array.isArray(v0) ? v0.map((a, k) => a + (v1[k] - a) * u) : v0 + (v1 - v0) * u;
      }
    }
    return keys[keys.length - 1][1];
  };

  // like K.track, but the value flows smoothly THROUGH the middle keys without stopping at them (it only eases in at
  // the first key and out at the last). Use it for camera moves that should feel like one continuous shot.
  K.path = (keys) => {
    const n = keys.length, arr = Array.isArray(keys[0][1]), val = (i) => (arr ? keys[i][1] : [keys[i][1]]), dim = val(0).length;
    const m = keys.map((_, i) => (i === 0 || i === n - 1 ? new Array(dim).fill(0) : val(i).map((_, k) => (val(i + 1)[k] - val(i - 1)[k]) / (keys[i + 1][0] - keys[i - 1][0]))));
    return (t) => {
      if (t <= keys[0][0]) return keys[0][1];
      if (t >= keys[n - 1][0]) return keys[n - 1][1];
      let i = 1; while (keys[i][0] < t) i++;
      const t0 = keys[i - 1][0], h = keys[i][0] - t0, u = (t - t0) / h, u2 = u * u, u3 = u2 * u;
      const a = val(i - 1), b = val(i), out = a.map((_, k) => (2 * u3 - 3 * u2 + 1) * a[k] + (u3 - 2 * u2 + u) * h * m[i - 1][k] + (-2 * u3 + 3 * u2) * b[k] + (u3 - u2) * h * m[i][k]);
      return arr ? out : out[0];
    };
  };

  // ---------------------------------------------------------------- seeded random and noise
  K.rng = (seed) => {
    let a = (typeof seed === 'string' ? [...seed].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) : seed * 2654435761) >>> 0;
    const r = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    r.range = (lo, hi) => lo + (hi - lo) * r();
    r.int = (lo, hi) => Math.floor(lo + (hi - lo + 1) * r());
    r.pick = (arr) => arr[Math.floor(r() * arr.length)];
    r.chance = (p) => r() < p;
    r.gauss = () => { let u = 0, v = 0; while (u === 0) u = r(); v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
    r.sign = () => (r() < 0.5 ? -1 : 1);
    return r;
  };
  // a stable 0..1 hash of up to three numbers (handy for per-instance variation without storing arrays)
  K.hash = (x, y = 0, z = 0) => { let h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453123; return h - Math.floor(h); };
  K.noise = (seed = 1) => {
    const r = K.rng(seed), p = new Uint8Array(512), perm = Array.from({ length: 256 }, (_, i) => i);
    for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]]; }
    for (let i = 0; i < 512; i++) p[i] = perm[i & 255];
    const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
    const grad = (h, x, y, z) => { const u = (h & 15) < 8 ? x : y, v = (h & 15) < 4 ? y : (h & 15) === 12 || (h & 15) === 14 ? x : z; return ((h & 1) ? -u : u) + ((h & 2) ? -v : v); };
    const n3 = (x, y, z) => {
      const X = Math.floor(x) & 255, Y = Math.floor(y) & 255, Z = Math.floor(z) & 255;
      x -= Math.floor(x); y -= Math.floor(y); z -= Math.floor(z);
      const u = fade(x), v = fade(y), w = fade(z), A = p[X] + Y, AA = p[A] + Z, AB = p[A + 1] + Z, B = p[X + 1] + Y, BA = p[B] + Z, BB = p[B + 1] + Z;
      const L = K.lerp;
      return L(L(L(grad(p[AA], x, y, z), grad(p[BA], x - 1, y, z), u), L(grad(p[AB], x, y - 1, z), grad(p[BB], x - 1, y - 1, z), u), v),
        L(L(grad(p[AA + 1], x, y, z - 1), grad(p[BA + 1], x - 1, y, z - 1), u), L(grad(p[AB + 1], x, y - 1, z - 1), grad(p[BB + 1], x - 1, y - 1, z - 1), u), v), w);
    };
    const fbm = (x, y, z = 0, oct = 4) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < oct; i++) { s += a * n3(x * f, y * f, z * f); a *= 0.5; f *= 2; } return s; };
    return { n3, n2: (x, y) => n3(x, y, 0), fbm };
  };
  const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
  K.halton = halton;

  // ---------------------------------------------------------------- textures, text, geometry
  // K.canvasTex(1024, 512, (ctx, w, h) => {...}) -> THREE.CanvasTexture (sRGB, mipmapped). Redraw with tex.redraw(fn).
  K.canvasTex = (w, h, draw, opts = {}) => {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d');
    if (draw) draw(ctx, w, h);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = opts.data ? THREE.NoColorSpace : THREE.SRGBColorSpace;
    tex.anisotropy = 8; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
    if (opts.repeat) { tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(opts.repeat[0], opts.repeat[1]); }
    tex.redraw = (fn) => { ctx.clearRect(0, 0, w, h); fn(ctx, w, h); tex.needsUpdate = true; };
    tex.canvas2d = cv; tex.ctx = ctx;
    return tex;
  };
  // A flat piece of text living in the 3D world. K.textPlane('Hello', { font: '800 160px "Inter"', color: '#fff',
  // height: 0.5 }) -> Mesh whose world height is `height` units per line. opts: align, lineHeight, glow (emissive
  // multiplier for bloom), lit (use a lit material so it takes shadows), maxWidthPx, letterSpacing (px), pad (px).
  K.textPlane = (text, o = {}) => {
    const font = o.font || '700 160px "Inter"', px = +(/(\d+(?:\.\d+)?)px/.exec(font) || [0, 160])[1];
    const lines = String(text).split('\n'), lh = (o.lineHeight || 1.12) * px, pad = o.pad == null ? Math.ceil(px * 0.25) : o.pad;
    const m = document.createElement('canvas').getContext('2d'); m.font = font;
    if (o.letterSpacing) m.letterSpacing = o.letterSpacing + 'px';
    const wpx = Math.ceil(Math.max(...lines.map((l) => m.measureText(l).width))) + pad * 2, hpx = Math.ceil(lh * lines.length) + pad * 2;
    const tex = K.canvasTex(wpx, hpx, (ctx) => {
      ctx.font = font; if (o.letterSpacing) ctx.letterSpacing = o.letterSpacing + 'px';
      ctx.textBaseline = 'middle'; ctx.textAlign = o.align || 'center'; ctx.fillStyle = o.color || '#ffffff';
      const x = o.align === 'left' ? pad : o.align === 'right' ? wpx - pad : wpx / 2;
      lines.forEach((l, i) => ctx.fillText(l, x, pad + lh * (i + 0.5)));
    });
    const unit = (o.height || 1) / px, hWorld = hpx * unit, wWorld = wpx * unit; // `height` = world size of the font's px size
    const mat = o.lit
      ? new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.02, roughness: o.roughness == null ? 0.8 : o.roughness, metalness: 0 })
      : new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
    if (o.glow && !o.lit) mat.color.setScalar(o.glow);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(wWorld, hWorld), mat);
    mesh.userData.size = [wWorld, hWorld]; mesh.userData.tex = tex;
    return mesh;
  };
  // Box with rounded edges, centred on the origin. r = edge radius, seg = roundness.
  K.roundedBox = (w, h, d, r = 0.05, seg = 6) => {
    r = Math.max(1e-4, Math.min(r, w / 2, h / 2, d / 2));
    const N = 2 * seg + 1, g = new THREE.BoxGeometry(2, 2, 2, N, N, N), p = g.attributes.position, nrm = g.attributes.normal;
    const half = [w / 2 - r, h / 2 - r, d / 2 - r], v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      const c = [p.getX(i), p.getY(i), p.getZ(i)], inner = [0, 0, 0], a = [0, 0, 0];
      for (let k = 0; k < 3; k++) {
        const idx = Math.round((c[k] + 1) * N / 2), side = idx <= seg ? -1 : 1;
        a[k] = idx <= seg ? -(1 - idx / seg) : (idx - seg - 1) / seg; inner[k] = side * half[k];
      }
      v.set(Math.tan(a[0] * Math.PI / 4), Math.tan(a[1] * Math.PI / 4), Math.tan(a[2] * Math.PI / 4)).normalize();
      p.setXYZ(i, inner[0] + v.x * r, inner[1] + v.y * r, inner[2] + v.z * r); nrm.setXYZ(i, v.x, v.y, v.z);
    }
    // UVs: each of the six sides is mapped flat, 0..1 across the whole side, so textures are not stretched at the corners
    const uv = g.attributes.uv, per = (N + 1) * (N + 1), sz = [w, h, d];
    const ax = [[2, 1, -1], [2, 1, 1], [0, 2, 1, -1], [0, 2, 1, 1], [0, 1, 1], [0, 1, -1]];   // [u axis, v axis, u sign, v sign] for +x -x +y -y +z -z
    for (let i = 0; i < p.count; i++) {
      const f = ax[Math.min(5, Math.floor(i / per))], c = [p.getX(i), p.getY(i), p.getZ(i)];
      uv.setXY(i, f[2] * c[f[0]] / sz[f[0]] + 0.5, (f[3] || 1) * c[f[1]] / sz[f[1]] + 0.5);
    }
    g.computeBoundingBox(); g.computeBoundingSphere();
    return g;
  };
  // Flat rounded rectangle (a card, a screen, a tile), in the XY plane facing +Z, with UVs 0..1 across it.
  K.roundedRect = (w, h, r = 0.05, seg = 8) => {
    const s = new THREE.Shape(), x = w / 2, y = h / 2; r = Math.min(r, x, y);
    s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2);
    s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
    const g = new THREE.ShapeGeometry(s, seg), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
    return g;
  };
  // Tube along a list of [x,y,z] points (smooth Catmull-Rom). closed loops allowed.
  K.tube = (pts, radius = 0.05, o = {}) => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2] || 0)), !!o.closed, 'centripetal');
    const g = new THREE.TubeGeometry(curve, o.segments || Math.max(8, pts.length * 3), radius, o.radial || 12, !!o.closed);
    g.userData.curve = curve;
    return g;
  };
  // Set instance i of an InstancedMesh: K.place(mesh, i, [x,y,z], [rx,ry,rz], scale | [sx,sy,sz]). Call
  // mesh.instanceMatrix.needsUpdate = true once after a batch.
  const _o = new THREE.Object3D();
  K.place = (mesh, i, p, r, s) => {
    _o.position.set(p[0], p[1], p[2]); if (r) _o.rotation.set(r[0], r[1], r[2]); else _o.rotation.set(0, 0, 0);
    if (s == null) _o.scale.set(1, 1, 1); else if (typeof s === 'number') _o.scale.set(s, s, s); else _o.scale.set(s[0], s[1], s[2]);
    _o.updateMatrix(); mesh.setMatrixAt(i, _o.matrix);
  };
  // Camera: position, look-at target, optional fov and roll. K.focus sets the lens: focus distance (or a point to
  // focus on) and aperture radius in world units (0 = everything sharp).
  const _v = new THREE.Vector3();
  K.look = (cam, pos, target, fov, roll) => {
    cam.position.set(pos[0], pos[1], pos[2]); cam.up.set(0, 1, 0); cam.lookAt(target[0], target[1], target[2]);
    if (roll) cam.rotateZ(roll);
    if (fov && fov !== cam.fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
  };
  K.focus = (cam, at, aperture) => {
    cam.userData.focus = typeof at === 'number' ? at : _v.set(at[0], at[1], at[2]).distanceTo(cam.position);
    if (aperture != null) cam.userData.aperture = aperture;
  };

  // ---------------------------------------------------------------- lighting
  // Code-built lighting environment for reflections and soft fill (replaces an HDRI). K.env(S, { top, horizon,
  // bottom: sky gradient colours; panels: [{ pos:[x,y,z], size:[w,h], color, power }] bright rectangles that face the
  // origin (softboxes, windows, a sun); intensity; background: true to also show it behind the scene; blur }).
  // Metal and glass can only shine if the environment has something bright in it.
  K.env = (S, o = {}) => {
    const es = new THREE.Scene();
    const sky = new THREE.Mesh(new THREE.SphereGeometry(60, 48, 24), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      uniforms: { top: { value: new THREE.Color(o.top || '#0b0d12') }, hor: { value: new THREE.Color(o.horizon || o.top || '#14171f') }, bot: { value: new THREE.Color(o.bottom || o.horizon || '#050506') }, gain: { value: o.skyPower == null ? 1 : o.skyPower } },
      vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'varying vec3 vD; uniform vec3 top, hor, bot; uniform float gain; void main(){ float y = normalize(vD).y; vec3 c = y > 0.0 ? mix(hor, top, pow(y, 0.6)) : mix(hor, bot, pow(-y, 0.5)); gl_FragColor = vec4(c * gain, 1.0); }',
    }));
    es.add(sky);
    for (const p of o.panels || []) {
      const c = new THREE.Color(p.color || '#ffffff').multiplyScalar(p.power == null ? 5 : p.power);
      const m = new THREE.Mesh(p.round ? new THREE.CircleGeometry((p.size ? p.size[0] : 4) / 2, 40) : new THREE.PlaneGeometry(p.size ? p.size[0] : 4, p.size ? p.size[1] : 4), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
      m.position.set(p.pos[0], p.pos[1], p.pos[2]); m.lookAt(0, p.aimY || 0, 0); es.add(m);
    }
    const pm = new THREE.PMREMGenerator(S.renderer);
    const rt = pm.fromScene(es, o.blur == null ? 0.02 : o.blur, 0.1, 200);
    pm.dispose();
    S.scene.environment = rt.texture;
    S.scene.environmentIntensity = o.intensity == null ? 1 : o.intensity;
    if (o.background) { S.scene.background = rt.texture; S.scene.backgroundBlurriness = o.backgroundBlur == null ? 0.5 : o.backgroundBlur; S.scene.backgroundIntensity = o.backgroundIntensity == null ? 1 : o.backgroundIntensity; }
    return rt.texture;
  };
  // A shadow-casting spot light with a real size: `soft` is the radius of the light's surface in world units, which
  // gives true soft-edged shadows (bigger = softer). o: pos, target, color, power, angle, penumbra, soft, mapSize, near, far.
  K.spot = (S, o = {}) => {
    const l = new THREE.SpotLight(o.color || '#ffffff', o.power == null ? 80 : o.power, o.distance || 0, o.angle == null ? 0.5 : o.angle, o.penumbra == null ? 0.6 : o.penumbra, o.decay == null ? 2 : o.decay);
    l.position.set(...(o.pos || [3, 6, 4])); l.target.position.set(...(o.target || [0, 0, 0]));
    l.castShadow = o.shadow !== false; l.shadow.mapSize.setScalar(o.mapSize || 2048); l.shadow.bias = o.bias == null ? -0.0004 : o.bias; l.shadow.normalBias = o.normalBias == null ? 0.02 : o.normalBias;
    l.shadow.camera.near = o.near || 0.5; l.shadow.camera.far = o.far || 60;
    S.scene.add(l, l.target);
    if (o.soft) S.softLights.push({ light: l, radius: o.soft });
    return l;
  };
  // A sun: parallel light with shadows. `size` is the half-width of the area that gets shadows, `soft` the blur of
  // shadow edges in world units at the light (0.3-1.5 looks natural). o: pos, target, color, power, size, soft, mapSize.
  K.sun = (S, o = {}) => {
    const l = new THREE.DirectionalLight(o.color || '#ffffff', o.power == null ? 3 : o.power);
    l.position.set(...(o.pos || [6, 10, 5])); l.target.position.set(...(o.target || [0, 0, 0]));
    const s = o.size || 8, c = l.shadow.camera;
    l.castShadow = o.shadow !== false; c.left = -s; c.right = s; c.top = s; c.bottom = -s; c.near = 0.5; c.far = o.far || 80;
    l.shadow.mapSize.setScalar(o.mapSize || 2048); l.shadow.bias = o.bias == null ? -0.0004 : o.bias; l.shadow.normalBias = o.normalBias == null ? 0.02 : o.normalBias;
    S.scene.add(l, l.target);
    if (o.soft) S.softLights.push({ light: l, radius: o.soft });
    return l;
  };
  // Sky light with real occlusion: light arrives from the whole dome and is blocked by objects, so creases, contact
  // points and the ground under things darken softly (ambient occlusion, but physically made). o: color, power,
  // size (half-width covered), center, mapSize, spread (1 = full dome, lower = more from above).
  K.skyLight = (S, o = {}) => {
    const l = new THREE.DirectionalLight(o.color || '#ffffff', o.power == null ? 1.5 : o.power);
    const s = o.size || 8, c = l.shadow.camera;
    l.castShadow = true; c.left = -s; c.right = s; c.top = s; c.bottom = -s; c.near = 0.5; c.far = (o.dist || 30) * 2;
    l.shadow.mapSize.setScalar(o.mapSize || 1024); l.shadow.bias = o.bias == null ? -0.0006 : o.bias; l.shadow.normalBias = o.normalBias == null ? 0.03 : o.normalBias;
    l.target.position.set(...(o.center || [0, 0, 0]));
    S.scene.add(l, l.target);
    S.skyLights.push({ light: l, dist: o.dist || 30, spread: o.spread == null ? 1 : o.spread });
    return l;
  };
  // A real mirror floor at height y: reflects the scene, and still takes light and shadows like a normal material.
  // o: y, size, color, roughness (0 = perfect mirror, 0.3 = soft blurred reflection), strength (0..1), metalness,
  // fresnel (true = reflects more at grazing angles, like polished stone or wet ground), map/normalMap etc via `material`.
  K.mirrorFloor = (S, o = {}) => {
    const y = o.y || 0, W = S.W, H = S.H, scale = o.resolution || 1;
    const rt = new THREE.WebGLRenderTarget(Math.round(W * scale), Math.round(H * scale), { type: THREE.HalfFloatType, samples: S.msaa, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    const mat = new THREE.MeshStandardMaterial(Object.assign({ color: o.color || '#111114', roughness: o.surfaceRoughness == null ? 0.35 : o.surfaceRoughness, metalness: o.metalness || 0 }, o.material || {}));
    const u = { tMirror: { value: rt.texture }, uMirrorMatrix: { value: new THREE.Matrix4() }, uMirrorStrength: { value: o.strength == null ? 0.6 : o.strength }, uMirrorFresnel: { value: o.fresnel === false ? 0 : 1 }, uMirrorFade: { value: o.fade || 0 }, uMirrorBlur: { value: (o.roughness || 0) * 7 } };
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 uMirrorMatrix; varying vec4 vMirrorCoord; varying vec3 vMirrorWorld;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 mw = modelMatrix * vec4(transformed, 1.0); vMirrorWorld = mw.xyz; vMirrorCoord = uMirrorMatrix * mw;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tMirror; uniform float uMirrorStrength, uMirrorFresnel, uMirrorFade, uMirrorBlur; varying vec4 vMirrorCoord; varying vec3 vMirrorWorld;')
        .replace('#include <opaque_fragment>', `vec3 mRefl = min(texture2DProj(tMirror, vMirrorCoord, uMirrorBlur).rgb, vec3(12.0));
          float mF = pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 5.0);
          float mK = uMirrorStrength * mix(1.0, 0.06 + 0.94 * mF, uMirrorFresnel);
          if (uMirrorFade > 0.0) mK *= exp(-length(vMirrorWorld.xz) / uMirrorFade);
          outgoingLight += mRefl * mK;
          #include <opaque_fragment>`);
    };
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(o.size || 80, o.size || 80), mat);
    mesh.rotation.x = -Math.PI / 2; mesh.position.y = y; mesh.receiveShadow = true;
    S.scene.add(mesh);
    S.mirrors.push({ mesh, rt, u, y, rough: o.roughness || 0, cam: new THREE.PerspectiveCamera() });
    return mesh;
  };

  // ---------------------------------------------------------------- the stage
  const QUAD_VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const TONE = `
    vec3 tmFilmic(vec3 c){ // ACES fitted (Stephen Hill)
      mat3 a = mat3(0.59719,0.07600,0.02840, 0.35458,0.90834,0.13383, 0.04823,0.01566,0.83777);
      mat3 b = mat3(1.60475,-0.10208,-0.00327, -0.53108,1.10813,-0.07276, -0.07367,-0.00605,1.07602);
      c = a * (c / 0.6); vec3 x = c * (c + 0.0245786) - 0.000090537; vec3 y = c * (0.983729 * c + 0.4329510) + 0.238081;
      return clamp(b * (x / y), 0.0, 1.0);
    }
    vec3 tmNeutral(vec3 c){ // Khronos PBR neutral: keeps colours true, only compresses highlights
      float x = min(c.r, min(c.g, c.b)); float off = x < 0.08 ? x - 6.25 * x * x : 0.04; c -= off;
      float peak = max(c.r, max(c.g, c.b)); if (peak < 0.76) return c;
      float d = 1.0 - 0.76; float np = 1.0 - d * d / (peak + d - 0.76); c *= np / peak;
      float g = 1.0 - 1.0 / (0.15 * (peak - np) + 1.0); return mix(c, vec3(np), g);
    }
    vec3 tmAgx(vec3 c){ // AgX (minimal, Benjamin Wrensch): soft, filmic, desaturates bright colours gracefully
      mat3 m = mat3(0.842479062253094,0.0423282422610123,0.0423756549057051, 0.0784335999999992,0.878468636469772,0.0784336, 0.0792237451477643,0.0791661274605434,0.879142973793104);
      mat3 mi = mat3(1.19687900512017,-0.0528968517574562,-0.0529716355144438, -0.0980208811401368,1.15190312990417,-0.0980434501171241, -0.0990297440797205,-0.0989611768448433,1.15107367264116);
      c = m * c; c = clamp((log2(max(c, 1e-10)) + 12.47393) / 16.5, 0.0, 1.0);
      vec3 x2 = c * c, x4 = x2 * x2;
      c = 15.5 * x4 * x2 - 40.14 * x4 * c + 31.96 * x4 - 6.868 * x2 * c + 0.4298 * x2 + 0.1191 * c - 0.00232;
      c = mi * c; return pow(max(c, 0.0), vec3(2.2));
    }`;

  function pass(frag, uniforms) {
    return new THREE.ShaderMaterial({ vertexShader: QUAD_VS, fragmentShader: 'precision highp float; varying vec2 vUv;\n' + frag, uniforms, depthTest: false, depthWrite: false });
  }

  // createStage(canvas, style, { samples }) -> S. S.seek(t) renders one finished frame.
  K.createStage = (canvas, style, opts = {}) => {
    const R = Object.assign({ samples: 32, preview: 3, shutter: 0.5, fps: 30, exposure: 1, tone: 'filmic', bloom: 0.25, bloomThreshold: 1.0, bloomRadius: 1, vignette: 0.25, grain: 0.03, ca: 0, saturation: 1, contrast: 1, lift: 0, fov: 35, near: 0.1, far: 200, background: '#000000', shadows: true }, style.render || {});
    const W = opts.width || 1920, H = opts.height || 1080;
    const N = Math.max(1, opts.samples || R.samples);
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(1); renderer.setSize(W, H, false);
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.shadowMap.enabled = !!R.shadows; renderer.shadowMap.type = R.shadowType === 'vsm' ? THREE.VSMShadowMap : THREE.PCFShadowMap;
    const scene = new THREE.Scene(); scene.background = new THREE.Color(R.background);
    const camera = new THREE.PerspectiveCamera(R.fov, W / H, R.near, R.far);
    camera.position.set(0, 1.5, 8); camera.userData.aperture = 0; camera.userData.focus = 8;
    const msaa = N >= 8 ? 0 : 4;
    const S = { THREE, K, renderer, scene, camera, W, H, style, R, samples: N, msaa, softLights: [], skyLights: [], mirrors: [], duration: style.duration || 6 };

    const HF = { type: THREE.HalfFloatType, depthBuffer: false };
    const sceneRT = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: msaa });
    const accRT = new THREE.WebGLRenderTarget(W, H, HF);
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    const qScene = new THREE.Scene(); qScene.add(quad);
    const qCam = new THREE.Camera();
    const draw = (mat, target) => { quad.material = mat; renderer.setRenderTarget(target); renderer.render(qScene, qCam); };

    const mAcc = pass('uniform sampler2D tex; uniform float w; void main(){ gl_FragColor = vec4(min(texture2D(tex, vUv).rgb, vec3(64.0)) * w, w); }', { tex: { value: sceneRT.texture }, w: { value: 1 } });
    mAcc.blending = THREE.CustomBlending; mAcc.blendEquation = THREE.AddEquation; mAcc.blendSrc = THREE.OneFactor; mAcc.blendDst = THREE.OneFactor; mAcc.transparent = true;

    // bloom: threshold, then a chain of down-samples and smooth up-samples (wide, soft, no blockiness)
    const LV = 7, bl = [];
    for (let i = 0, w = W >> 1, h = H >> 1; i < LV && w > 4 && h > 4; i++, w >>= 1, h >>= 1) bl.push({ d: new THREE.WebGLRenderTarget(w, h, HF), u: new THREE.WebGLRenderTarget(w, h, HF), w, h });
    const mPre = pass('uniform sampler2D tex; uniform float thr; void main(){ vec3 c = min(texture2D(tex, vUv).rgb, vec3(60.0)); float l = max(c.r, max(c.g, c.b)); float k = clamp((l - thr) / max(thr * 0.5, 1e-3), 0.0, 1.0); gl_FragColor = vec4(c * k * k * (3.0 - 2.0 * k), 1.0); }', { tex: { value: accRT.texture }, thr: { value: R.bloomThreshold } });
    const mDown = pass(`uniform sampler2D tex; uniform vec2 px;
      void main(){ vec3 a = texture2D(tex, vUv + px * vec2(-2, 2)).rgb, b = texture2D(tex, vUv + px * vec2(0, 2)).rgb, c = texture2D(tex, vUv + px * vec2(2, 2)).rgb,
        d = texture2D(tex, vUv + px * vec2(-2, 0)).rgb, e = texture2D(tex, vUv).rgb, f = texture2D(tex, vUv + px * vec2(2, 0)).rgb,
        g = texture2D(tex, vUv + px * vec2(-2, -2)).rgb, h = texture2D(tex, vUv + px * vec2(0, -2)).rgb, i = texture2D(tex, vUv + px * vec2(2, -2)).rgb,
        j = texture2D(tex, vUv + px * vec2(-1, 1)).rgb, k = texture2D(tex, vUv + px * vec2(1, 1)).rgb, l = texture2D(tex, vUv + px * vec2(-1, -1)).rgb, m = texture2D(tex, vUv + px * vec2(1, -1)).rgb;
        gl_FragColor = vec4(e * 0.125 + (a + c + g + i) * 0.03125 + (b + d + f + h) * 0.0625 + (j + k + l + m) * 0.125, 1.0); }`, { tex: { value: null }, px: { value: new THREE.Vector2() } });
    const mUp = pass(`uniform sampler2D tex, add; uniform vec2 px; uniform float r;
      void main(){ vec2 o = px * r; vec3 s = texture2D(tex, vUv).rgb * 4.0 + (texture2D(tex, vUv + vec2(o.x, 0)).rgb + texture2D(tex, vUv - vec2(o.x, 0)).rgb + texture2D(tex, vUv + vec2(0, o.y)).rgb + texture2D(tex, vUv - vec2(0, o.y)).rgb) * 2.0
        + texture2D(tex, vUv + o).rgb + texture2D(tex, vUv - o).rgb + texture2D(tex, vUv + vec2(o.x, -o.y)).rgb + texture2D(tex, vUv + vec2(-o.x, o.y)).rgb;
        gl_FragColor = vec4(s / 16.0 + texture2D(add, vUv).rgb, 1.0); }`, { tex: { value: null }, add: { value: null }, px: { value: new THREE.Vector2() }, r: { value: R.bloomRadius } });

    const ovCanvas = document.createElement('canvas'); ovCanvas.width = W; ovCanvas.height = H;
    const ovCtx = ovCanvas.getContext('2d');
    const ovTex = new THREE.CanvasTexture(ovCanvas); ovTex.colorSpace = THREE.NoColorSpace; ovTex.premultiplyAlpha = true; ovTex.generateMipmaps = false; ovTex.minFilter = THREE.LinearFilter;
    const mOut = pass(TONE + `
      uniform sampler2D tex, bloom; uniform float exposure, bloomK, vig, ca, sat, con, lift, levels; uniform int tone; uniform vec2 res;
      void main(){
        vec2 d = vUv - 0.5; float r2 = dot(d, d);
        vec3 c;
        if (ca > 0.0) { c.r = texture2D(tex, 0.5 + d * (1.0 + ca * r2)).r; c.g = texture2D(tex, vUv).g; c.b = texture2D(tex, 0.5 + d * (1.0 - ca * r2)).b; }
        else c = texture2D(tex, vUv).rgb;
        c += texture2D(bloom, vUv).rgb * bloomK / levels;
        c = max(c * exposure, 0.0);
        c = tone == 0 ? tmFilmic(c) : tone == 1 ? tmNeutral(c) : tone == 2 ? tmAgx(c) : clamp(c, 0.0, 1.0);
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c = mix(vec3(l), c, sat); c = (c - 0.5) * con + 0.5; c = c + lift * (1.0 - c);
        c *= 1.0 - vig * smoothstep(0.22, 0.8, length(d * vec2(1.0, 0.82)));
        c = clamp(c, 0.0, 1.0);
        c = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
        gl_FragColor = vec4(c, 1.0);
      }`, { tex: { value: accRT.texture }, bloom: { value: null }, exposure: { value: R.exposure }, bloomK: { value: R.bloom }, vig: { value: R.vignette }, ca: { value: R.ca }, sat: { value: R.saturation }, con: { value: R.contrast }, lift: { value: R.lift }, levels: { value: 1 }, tone: { value: { filmic: 0, neutral: 1, agx: 2, linear: 3 }[R.tone] ?? 0 }, res: { value: new THREE.Vector2(W, H) } });

    // after grading the picture is 8-bit display colour: optional style filters run here (painterly, dither, halftone...),
    // then grain and the 2D overlay go on top
    const LD = { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    const ldA = new THREE.WebGLRenderTarget(W, H, LD), ldB = new THREE.WebGLRenderTarget(W, H, LD);
    const mFin = pass(`uniform sampler2D tex, ov; uniform float grain, seed, useOv;
      float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      void main(){ vec3 c = texture2D(tex, vUv).rgb; float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        float g = (h21(gl_FragCoord.xy + seed) + h21(gl_FragCoord.xy * 1.37 + seed * 1.7) - 1.0);
        c += g * grain * (0.55 + 0.45 * (1.0 - l));
        if (useOv > 0.5) { vec4 o = texture2D(ov, vUv); c = o.rgb + c * (1.0 - o.a); }
        gl_FragColor = vec4(c, 1.0); }`, { tex: { value: ldA.texture }, ov: { value: ovTex }, grain: { value: R.grain }, seed: { value: 0 }, useOv: { value: 0 } });
    const filters = [];
    // S.addFilter(fragmentShaderBody, uniforms): a full-screen pass over the graded picture. The shader gets
    // `uniform sampler2D tex; uniform vec2 res; uniform float time; varying vec2 vUv;` and must set gl_FragColor.
    S.addFilter = (frag, uniforms = {}) => { const m = pass('uniform sampler2D tex; uniform vec2 res; uniform float time;\n' + frag, Object.assign({ tex: { value: null }, res: { value: new THREE.Vector2(W, H) }, time: { value: 0 } }, uniforms)); filters.push(m); return m; };

    let api = null;
    const cp = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3(), tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), nrm = new THREE.Vector3();
    const rot = new THREE.Matrix4(), plane = new THREE.Plane(), clip = new THREE.Vector4(), q = new THREE.Vector4(), saved = [];

    function renderMirrors(i) {
      for (const m of S.mirrors) {
        const cam = m.cam;
        // roughness: tilt the mirror plane a little differently on each sub-render, which blurs the reflection
        const a = m.rough * 0.12, th = 2 * Math.PI * halton(i + 1, 7), rr = Math.sqrt(halton(i + 1, 11)) * a;
        nrm.set(Math.cos(th) * rr, 1, Math.sin(th) * rr).normalize();
        const origin = tmp2.set(0, m.y, 0);
        camera.getWorldPosition(cp);
        const view = tmp.copy(origin).sub(cp);
        if (view.dot(nrm) > 0) continue;
        view.reflect(nrm).negate().add(origin);
        rot.extractRotation(camera.matrixWorld);
        const look = new THREE.Vector3(0, 0, -1).applyMatrix4(rot).add(cp);
        const target = origin.clone().sub(look).reflect(nrm).negate().add(origin);
        cam.position.copy(view); cam.up.set(0, 1, 0).applyMatrix4(rot).reflect(nrm); cam.lookAt(target);
        cam.near = camera.near; cam.far = camera.far; cam.updateMatrixWorld(); cam.projectionMatrix.copy(camera.projectionMatrix);
        m.u.uMirrorMatrix.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
        // clip everything below the mirror (oblique near plane)
        plane.setFromNormalAndCoplanarPoint(nrm, origin).applyMatrix4(cam.matrixWorldInverse);
        clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
        const pm = cam.projectionMatrix.elements;
        q.x = (Math.sign(clip.x) + pm[8]) / pm[0]; q.y = (Math.sign(clip.y) + pm[9]) / pm[5]; q.z = -1; q.w = (1 + pm[10]) / pm[14];
        clip.multiplyScalar(2 / clip.dot(q));
        pm[2] = clip.x; pm[6] = clip.y; pm[10] = clip.z + 1 - 0.003; pm[14] = clip.w;
        m.mesh.visible = false;
        renderer.setRenderTarget(m.rt); renderer.render(scene, cam);
        m.mesh.visible = true;
      }
    }

    function subRender(t, i, n) {
      api.update(t);
      saved.length = 0;
      // lights with a size: sample a different point on the light each sub-render
      S.softLights.forEach((s, k) => {
        const l = s.light; saved.push([l, l.position.clone()]);
        if (n === 1) return;
        const u = (halton(i + 1, 3) + k * 0.37) % 1, v = (halton(i + 1, 5) + k * 0.61) % 1, r = Math.sqrt(u) * s.radius, a = 2 * Math.PI * v;
        tmp.copy(l.position).sub(l.target ? l.target.position : tmp2.set(0, 0, 0)).normalize();
        right.set(0, 1, 0).cross(tmp); if (right.lengthSq() < 1e-6) right.set(1, 0, 0); right.normalize(); up.crossVectors(tmp, right);
        l.position.addScaledVector(right, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r);
      });
      S.skyLights.forEach((s, k) => {
        const u = (halton(i + 1, 2) + k * 0.31) % 1, v = (halton(i + 1, 3) + k * 0.53) % 1;
        const sinT = Math.sqrt(u) * s.spread, cosT = Math.sqrt(Math.max(0, 1 - sinT * sinT)), a = 2 * Math.PI * v;
        const c = s.light.target.position;
        if (n === 1) s.light.position.set(c.x + 0.15 * s.dist, c.y + s.dist, c.z + 0.1 * s.dist);
        else s.light.position.set(c.x + Math.cos(a) * sinT * s.dist, c.y + cosT * s.dist, c.z + Math.sin(a) * sinT * s.dist);
      });
      // lens: move the camera across the aperture and shear the view so the focus plane stays put (true depth of field)
      camera.updateMatrixWorld(); camera.updateProjectionMatrix();
      const camPos = camera.position.clone(), e = camera.projectionMatrix.elements;
      if (n > 1) {
        const ap = camera.userData.aperture || 0, fd = Math.max(0.05, camera.userData.focus || 8);
        if (ap > 0) {
          const r = Math.sqrt(halton(i + 1, 2)) * ap, a = 2 * Math.PI * halton(i + 1, 3), dx = Math.cos(a) * r, dy = Math.sin(a) * r;
          right.setFromMatrixColumn(camera.matrixWorld, 0); up.setFromMatrixColumn(camera.matrixWorld, 1);
          camera.position.addScaledVector(right, dx).addScaledVector(up, dy); camera.updateMatrixWorld();
          e[8] -= e[0] * dx / fd; e[9] -= e[5] * dy / fd;
        }
        e[8] += (halton(i + 1, 5) - 0.5) * 2 / W; e[9] += (halton(i + 1, 7) - 0.5) * 2 / H;
        camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      }
      if (S.mirrors.length) renderMirrors(i);
      renderer.setRenderTarget(sceneRT); renderer.render(scene, camera);
      camera.position.copy(camPos); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
      for (const [l, p] of saved) l.position.copy(p);
    }

    S.seek = (t, sampleOverride) => {
      const n = sampleOverride || S.samples;
      renderer.setRenderTarget(accRT); renderer.setClearColor(0x000000, 0); renderer.clear();
      mAcc.uniforms.w.value = 1 / n;
      for (let i = 0; i < n; i++) {
        const ts = n > 1 ? t + ((i + 0.5) / n - 0.5) * R.shutter / R.fps : t;
        subRender(K.clamp(ts, 0, S.duration), i, n);
        renderer.autoClear = false; draw(mAcc, accRT); renderer.autoClear = true;
      }
      api.update(t); // leave the scene at the exact frame time (for the overlay and anything that reads it)
      let bloomTex = null;
      if (R.bloom > 0) {
        mPre.uniforms.thr.value = R.bloomThreshold; draw(mPre, bl[0].d);
        for (let i = 1; i < bl.length; i++) { mDown.uniforms.tex.value = bl[i - 1].d.texture; mDown.uniforms.px.value.set(1 / bl[i - 1].w, 1 / bl[i - 1].h); draw(mDown, bl[i].d); }
        let prev = bl[bl.length - 1].d;
        for (let i = bl.length - 2; i >= 0; i--) { mUp.uniforms.tex.value = prev.texture; mUp.uniforms.add.value = bl[i].d.texture; mUp.uniforms.px.value.set(1 / prev.width, 1 / prev.height); draw(mUp, bl[i].u); prev = bl[i].u; }
        bloomTex = prev.texture;
      }
      const o = mOut.uniforms;
      o.bloom.value = bloomTex; o.bloomK.value = bloomTex ? R.bloom : 0; o.levels.value = bl.length; o.exposure.value = R.exposure; o.vig.value = R.vignette; o.ca.value = R.ca; o.sat.value = R.saturation; o.con.value = R.contrast; o.lift.value = R.lift;
      draw(mOut, ldA);
      let src = ldA, dst = ldB;
      for (const f of filters) { f.uniforms.tex.value = src.texture; f.uniforms.time.value = t; draw(f, dst); [src, dst] = [dst, src]; }
      const fu = mFin.uniforms;
      fu.tex.value = src.texture; fu.grain.value = R.grain; fu.seed.value = Math.round(t * R.fps) * 17.0 % 1000;
      if (api.overlay) { ovCtx.clearRect(0, 0, W, H); ovCtx.save(); api.overlay(ovCtx, t, W, H); ovCtx.restore(); ovTex.needsUpdate = true; fu.useOv.value = 1; } else fu.useOv.value = 0;
      draw(mFin, null);
    };
    S.setApi = (a) => { api = typeof a === 'function' ? { update: a } : a; };
    return S;
  };

  // Load fonts, build the style and return its stage. `K.run(canvas, style, { samples })`.
  K.run = async (canvas, style, opts) => {
    if (style.fonts && document.fonts) await Promise.all(style.fonts.map((f) => document.fonts.load(f).catch(() => null)));
    const S = K.createStage(canvas, style, opts);
    S.setApi(await style.build(S));
    return S;
  };

  root.K = K;
})(typeof window !== 'undefined' ? window : globalThis);
```

SOUND KIT (lib/sound.js)
```js
// sound.js: a small synthesized sound kit for the style explainers. Plain Web Audio, no audio files.
// Voiceover mode: SOUND.kit(ctx, { voiceover: true }) drops beds and music, plays anything marked minor
// (play(..., { minor: true }), tone/noise { minor: true }, or scheduled inside k.withMinor(() => ...)) at about 60%
// volume instead of full, and sits all effects a little lower, so the narration stays on top while the piece still
// sounds alive. In the full mix, minor sounds play at full volume. Scores can read k.vo to branch further.
// A style adds   explainerSound(k) { k.bed('room', 0, D); k.play('pop', 1.25); ... }   and the same
// call schedules into a live AudioContext (the player) or an OfflineAudioContext (the video render).
// Times are seconds on the explainer's own clock. Randomness is seeded, so every render is identical.
(function () {
  'use strict';
  const SOUND = (window.SOUND = {});
  const TINY = 1e-4;

  // seeded random in [0,1), keyed by any string
  function rand(key) {
    let h = 2166136261;
    for (let i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619); }
    let a = h >>> 0 || 1;
    return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // note names to Hz: 'A4' = 440, 'C#5', 'Eb3'
  const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function hz(n) {
    if (typeof n === 'number') return n;
    const m = /^([A-G])([#b]?)(-?\d)$/.exec(n);
    const semis = STEP[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) - 4) * 12 - 9;
    return 440 * Math.pow(2, semis / 12);
  }
  SOUND.hz = hz;

  SOUND.kit = function (ctx, opts) {
    const o = opts || {};
    const VO = !!o.voiceover;
    const MINOR = 0.6; // voiceover-mode volume for minor sounds
    let inMinor = false;
    const gainOf = (p, d) => (p.gain == null ? d : p.gain) * (VO && (p.minor || inMinor) ? MINOR : 1);
    const T0 = (o.start || 0) - 0; // explainer time that maps to ctx time `base`
    const base = ctx.currentTime + (o.delay || 0);
    // Start times snap to the sample grid (+ a quarter sample): in Chrome a source started a hair off the grid can
    // spike to about twice its set level.
    const SR = ctx.sampleRate;
    const at = (t) => (Math.round((base + (t - T0)) * SR) + 0.25) / SR;

    // ---- buses: sfx, amb, music -> compressor -> master; one shared reverb send
    const master = ctx.createGain(); master.gain.value = o.master == null ? 0.9 : o.master;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 8; comp.ratio.value = 3; comp.attack.value = 0.004; comp.release.value = 0.18;
    comp.connect(master); master.connect(o.dest || ctx.destination);
    const bus = {};
    for (const [name, g] of Object.entries({ sfx: VO ? 0.7 : 0.85, amb: 0.5, music: 0.45 })) { bus[name] = ctx.createGain(); bus[name].gain.value = g; bus[name].connect(comp); }

    // generated room reverb: decaying stereo noise, darker toward the tail
    const verb = ctx.createConvolver();
    {
      const secs = 1.6, n = Math.floor(secs * ctx.sampleRate), ir = ctx.createBuffer(2, n, ctx.sampleRate);
      for (let c = 0; c < 2; c++) {
        const r = rand('verb' + c), d = ir.getChannelData(c); let lp = 0;
        for (let i = 0; i < n; i++) { const u = i / n; lp += (0.6 - 0.45 * u) * ((r() * 2 - 1) - lp); d[i] = lp * Math.pow(1 - u, 3); }
      }
      verb.buffer = ir;
    }
    const verbIn = ctx.createGain(); verbIn.gain.value = 0.9; verbIn.connect(verb); verb.connect(comp);

    // seeded noise buffers: white, pink-ish and brown
    const noiseBuf = {};
    {
      const n = Math.floor(2.5 * ctx.sampleRate);
      for (const kind of ['white', 'pink', 'brown']) {
        const b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0), r = rand('noise-' + kind);
        let p0 = 0, p1 = 0, p2 = 0, br = 0;
        for (let i = 0; i < n; i++) {
          const w = r() * 2 - 1;
          if (kind === 'white') d[i] = w;
          else if (kind === 'pink') { p0 = 0.997 * p0 + 0.029 * w; p1 = 0.985 * p1 + 0.032 * w; p2 = 0.95 * p2 + 0.048 * w; d[i] = (p0 + p1 + p2 + w * 0.05) * 2.2; }
          else { br = (br + 0.02 * w) / 1.02; d[i] = br * 3.2; }
        }
        noiseBuf[kind] = b;
      }
    }

    // ---- automation helpers
    // a value or [[dt, value], ...] from the voice start; ramps are exponential (frequencies)
    function sweep(param, v, t) {
      if (!Array.isArray(v)) { param.setValueAtTime(v, t); return; }
      param.setValueAtTime(v[0][1], t + v[0][0]);
      for (let i = 1; i < v.length; i++) param.exponentialRampToValueAtTime(Math.max(v[i][1], 1), t + v[i][0]);
    }
    // amplitude: linear attack to `gain`, optional hold, exponential release to silence by `dur`
    function shape(param, t, gain, dur, a, hold) {
      a = Math.min(a == null ? 0.004 : a, dur * 0.9);
      hold = Math.min(hold || 0, dur - a);
      param.setValueAtTime(0, t);
      param.linearRampToValueAtTime(gain, t + a);
      if (hold > 0) param.setValueAtTime(gain, t + a + hold);
      param.exponentialRampToValueAtTime(TINY, t + dur);
      param.setValueAtTime(0, t + dur + 0.001);
    }
    function out(node, p) {
      const pan = ctx.createStereoPanner(); pan.pan.value = Math.max(-1, Math.min(1, p.pan || 0));
      node.connect(pan); pan.connect(bus[p.bus || 'sfx']);
      if (p.verb) { const s = ctx.createGain(); s.gain.value = p.verb; pan.connect(s); s.connect(verbIn); }
    }
    function filterNode(p, t) {
      if (!p.filter) return null;
      const f = ctx.createBiquadFilter(); f.type = p.filter; f.Q.value = p.q == null ? 1 : p.q;
      sweep(f.frequency, p.f == null ? 1000 : p.f, t);
      return f;
    }

    // Live playback from the middle of a piece: a long sound (a bed, a pad) that began before that point has a start
    // time in the past, which Web Audio refuses. Pick it up now, at its held level, for the time it has left.
    function late(t, dur, p) {
      if (t >= ctx.currentTime) return null;   // never true in an offline render, so rendered sound is unchanged
      const now = ctx.currentTime + 0.01;
      const cut = now - t, left = dur - cut;
      if (left < 0.08) return { skip: true };
      const a = Math.min(0.05, left / 2);
      return { t: now, dur: left, p: Object.assign({}, p, { a, hold: Math.max(0, Math.min(left - a - 0.02, (p.a == null ? 0.004 : p.a) + (p.hold || 0) - cut)) }) };
    }

    // ---- primitives
    // tone(t, { f, type, dur, gain, a, hold, pan, verb, bus, filter, f2 (filter freq), q, detune })
    function tone(time, p) {
      let t = at(time), dur = p.dur || 0.2;
      if (t + dur < ctx.currentTime || (time < T0 - 0.001 && dur < 1.5)) return;
      const lt = late(t, dur, p); if (lt) { if (lt.skip) return; t = lt.t; dur = lt.dur; p = lt.p; }
      const osc = ctx.createOscillator(); osc.type = p.type || 'sine';
      sweep(osc.frequency, Array.isArray(p.f) ? p.f.map(([d, v]) => [d, hz(v)]) : hz(p.f || 440), t);
      if (p.detune) osc.detune.value = p.detune;
      const g = ctx.createGain(); shape(g.gain, t, gainOf(p, 0.3), dur, p.a, p.hold);
      let node = osc;
      if (p.filter) { const f = ctx.createBiquadFilter(); f.type = p.filter; f.Q.value = p.q == null ? 0.8 : p.q; sweep(f.frequency, p.f2 || 2000, t); osc.connect(f); node = f; }
      node.connect(g); out(g, p);
      osc.start(t); osc.stop(t + dur + 0.02);
    }
    // noise(t, { dur, color, filter, f, q, gain, a, hold, pan, verb, bus, rate })
    function noise(time, p) {
      let t = at(time), dur = p.dur || 0.2;
      if (t + dur < ctx.currentTime || (time < T0 - 0.001 && dur < 1.5)) return;
      const lt = late(t, dur, p); if (lt) { if (lt.skip) return; t = lt.t; dur = lt.dur; p = lt.p; }
      const src = ctx.createBufferSource(); src.buffer = noiseBuf[p.color || 'white']; src.loop = true;
      if (p.rate) src.playbackRate.value = p.rate;
      const g = ctx.createGain(); shape(g.gain, t, gainOf(p, 0.3), dur, p.a, p.hold);
      const f = filterNode(p, t);
      if (f) { src.connect(f); f.connect(g); } else src.connect(g);
      out(g, p);
      const off = rand('off' + time + (p.f || ''))() * 2;
      src.start(t, off); src.stop(t + dur + 0.02);
    }

    // ---- named sounds. play(name, t, opts): opts.gain scales the whole sound, opts.pan places it.
    const S = {
      // UI / motion graphics
      pop: (t, o) => { tone(t, { f: [[0, o.f || 620], [0.07, (o.f || 620) * 0.45]], dur: 0.1, gain: 0.32 * o.g, pan: o.pan }); noise(t, { dur: 0.012, filter: 'highpass', f: 3000, gain: 0.12 * o.g, pan: o.pan }); },
      tick: (t, o) => noise(t, { dur: 0.018, filter: 'bandpass', f: o.f || 4200, q: 2.5, gain: 0.3 * o.g, pan: o.pan }),
      click: (t, o) => { tone(t, { f: o.f || 1900, type: 'square', dur: 0.02, gain: 0.08 * o.g, filter: 'lowpass', f2: 3000, pan: o.pan }); noise(t, { dur: 0.01, filter: 'highpass', f: 2500, gain: 0.15 * o.g, pan: o.pan }); },
      tock: (t, o) => { tone(t, { f: o.f || 820, dur: 0.07, gain: 0.25 * o.g, pan: o.pan }); noise(t, { dur: 0.05, filter: 'bandpass', f: o.f || 820, q: 9, gain: 0.35 * o.g, pan: o.pan }); },
      blip: (t, o) => tone(t, { f: o.f || 'E6', type: o.type || 'square', dur: o.dur || 0.07, gain: 0.07 * o.g, a: 0.002, hold: (o.dur || 0.07) * 0.6, pan: o.pan }),
      whoosh: (t, o) => { const d = o.dur || 0.45; noise(t, { dur: d, color: 'pink', filter: 'bandpass', f: [[0, 350], [d * 0.55, o.top || 2600], [d, 700]], q: 0.9, gain: 0.32 * o.g, a: d * 0.5, pan: o.pan, verb: 0.15 }); },
      swish: (t, o) => { const d = o.dur || 0.18; noise(t, { dur: d, filter: 'highpass', f: [[0, 1800], [d, 5200]], q: 0.7, gain: 0.22 * o.g, a: d * 0.35, pan: o.pan }); },
      riser: (t, o) => { const d = o.dur || 0.8; noise(t, { dur: d, color: 'pink', filter: 'bandpass', f: [[0, 300], [d, 4000]], q: 1.2, gain: 0.25 * o.g, a: d * 0.95, pan: o.pan, verb: 0.2 }); tone(t, { f: [[0, 180], [d, 720]], type: 'triangle', dur: d, gain: 0.06 * o.g, a: d * 0.9 }); },
      thud: (t, o) => { tone(t, { f: [[0, o.f || 130], [0.16, 42]], dur: 0.26, gain: 0.55 * o.g, pan: o.pan }); noise(t, { dur: 0.09, color: 'brown', filter: 'lowpass', f: 500, gain: 0.35 * o.g, pan: o.pan }); },
      impact: (t, o) => { S.thud(t, o); noise(t, { dur: 0.7, color: 'pink', filter: 'lowpass', f: [[0, 2400], [0.6, 300]], gain: 0.3 * o.g, verb: 0.35, pan: o.pan }); },
      stamp: (t, o) => { S.thud(t, { ...o, f: 160 }); noise(t, { dur: 0.05, filter: 'bandpass', f: 1300, q: 1.2, gain: 0.4 * o.g, pan: o.pan }); noise(t + 0.004, { dur: 0.012, filter: 'highpass', f: 3500, gain: 0.25 * o.g, pan: o.pan }); },
      ding: (t, o) => { const f = hz(o.f || 'E6'); tone(t, { f, dur: 1.3, gain: 0.2 * o.g, verb: 0.3, pan: o.pan }); tone(t, { f: f * 2.76, dur: 0.5, gain: 0.05 * o.g, verb: 0.3, pan: o.pan }); },
      success: (t, o) => { S.ding(t, { ...o, f: o.f || 'C6' }); S.ding(t + 0.09, { ...o, f: hz(o.f || 'C6') * 1.5, g: o.g * 0.9 }); },
      error: (t, o) => { tone(t, { f: o.f || 'A3', type: 'square', dur: 0.13, gain: 0.09 * o.g, hold: 0.08, filter: 'lowpass', f2: 1400, pan: o.pan }); tone(t + 0.15, { f: hz(o.f || 'A3') * 0.8, type: 'square', dur: 0.22, gain: 0.09 * o.g, hold: 0.14, filter: 'lowpass', f2: 1200, pan: o.pan }); },
      buzz: (t, o) => { const d = o.dur || 0.3; tone(t, { f: o.f || 110, type: 'sawtooth', dur: d, gain: 0.12 * o.g, hold: d * 0.7, filter: 'lowpass', f2: 900, pan: o.pan }); tone(t, { f: (o.f || 110) * 1.01, type: 'sawtooth', dur: d, gain: 0.1 * o.g, hold: d * 0.7, filter: 'lowpass', f2: 900, pan: o.pan }); },
      sparkle: (t, o) => { const r = rand('sparkle' + t), notes = ['C6', 'D6', 'E6', 'G6', 'A6', 'C7']; for (let i = 0; i < (o.n || 6); i++) { const ti = t + i * 0.04 + r() * 0.01, f = hz(notes[Math.floor(r() * notes.length)]), pan = r() * 1.2 - 0.6; tone(ti, { f, dur: 0.6, gain: 0.04 * o.g, a: 0.002, verb: 0.35, pan }); tone(ti, { f: f * 2.76, dur: 0.2, gain: 0.012 * o.g, a: 0.002, pan }); } },
      glitch: (t, o) => { const r = rand('glitch' + t); for (let i = 0; i < 7; i++) tone(t + i * 0.022, { f: 200 + r() * 1800, type: 'square', dur: 0.02, gain: 0.07 * o.g, a: 0.001, hold: 0.015, pan: r() * 1.4 - 0.7 }); noise(t, { dur: 0.16, filter: 'bandpass', f: 2500, q: 0.6, gain: 0.12 * o.g }); },
      shutter: (t, o) => { S.click(t, o); noise(t + 0.06, { dur: 0.04, filter: 'bandpass', f: 2200, q: 1, gain: 0.2 * o.g, pan: o.pan }); },
      count: (t, o) => S.tick(t, { ...o, f: o.f || 5200, g: o.g * 0.7 }),

      // hand-made media
      // stroke: a pen/marker/chalk/pencil stroke over `dur` seconds. material sets the surface sound.
      stroke: (t, o) => {
        const d = o.dur || 0.4, m = o.material || 'marker', r = rand('stroke' + m + t);
        const M = {
          marker: { f: 2900, q: 2.2, g: 0.16, grain: 0.05 },
          chalk: { f: 1700, q: 0.6, g: 0.22, grain: 0.028 },
          pencil: { f: 4600, q: 0.8, g: 0.16, grain: 0.04, filter: 'highpass' },
          pen: { f: 4200, q: 1.6, g: 0.08, grain: 0.06 },
          brush: { f: 900, q: 0.5, g: 0.1, grain: 0.09, color: 'pink' },
          sharpie: { f: 2400, q: 1.4, g: 0.2, grain: 0.045 },
        }[m];
        for (let x = 0; x < d; x += M.grain * (0.7 + r() * 0.6)) {
          const gd = M.grain * (0.8 + r() * 0.9);
          noise(t + x, { dur: gd, color: M.color, filter: M.filter || 'bandpass', f: M.f * (0.8 + r() * 0.4), q: M.q, gain: M.g * o.g * (0.6 + r() * 0.5), a: gd * 0.3, pan: (o.pan || 0) + (r() - 0.5) * 0.2 });
        }
      },
      // paper: picking up / slapping down / turning a sheet
      paper: (t, o) => { const d = o.dur || 0.35, r = rand('paper' + t); for (let x = 0; x < d; x += 0.025 + r() * 0.03) noise(t + x, { dur: 0.05, filter: 'bandpass', f: 1200 + r() * 2600, q: 0.9, gain: 0.12 * o.g * (1 - x / d * 0.5), pan: o.pan }); },
      slap: (t, o) => { noise(t, { dur: 0.07, filter: 'highpass', f: 900, gain: 0.45 * o.g, a: 0.001, pan: o.pan }); tone(t, { f: [[0, 180], [0.06, 70]], dur: 0.1, gain: 0.25 * o.g, pan: o.pan }); },
      tape: (t, o) => { noise(t, { dur: o.dur || 0.5, filter: 'bandpass', f: [[0, 900], [o.dur || 0.5, 2200]], q: 1.8, gain: 0.18 * o.g, a: 0.02, pan: o.pan }); },
      press: (t, o) => { S.thud(t, { ...o, f: 95, g: o.g * 0.9 }); noise(t + 0.01, { dur: 0.25, color: 'brown', filter: 'lowpass', f: 700, gain: 0.25 * o.g, pan: o.pan }); },
      roller: (t, o) => { const d = o.dur || 0.6; noise(t, { dur: d, color: 'brown', filter: 'bandpass', f: 380, q: 1.5, gain: 0.3 * o.g, a: 0.05, hold: d * 0.6, pan: o.pan }); for (let x = 0; x < d; x += 0.07) S.tock(t + x, { f: 300, g: o.g * 0.15, pan: o.pan }); },
      erase: (t, o) => { const d = o.dur || 0.6, r = rand('erase' + t); for (let x = 0; x < d; x += 0.06 + r() * 0.04) noise(t + x, { dur: 0.08, color: 'pink', filter: 'bandpass', f: 700 + r() * 500, q: 0.8, gain: 0.22 * o.g, a: 0.03, pan: (r() - 0.5) * 0.5 }); },

      // machines and screens
      key: (t, o) => { const r = rand('key' + t); noise(t, { dur: 0.025, filter: 'bandpass', f: 2600 + r() * 1200, q: 2, gain: 0.25 * o.g, a: 0.001, pan: o.pan }); tone(t, { f: 160 + r() * 40, dur: 0.04, gain: 0.12 * o.g, pan: o.pan }); },
      typing: (t, o) => { const r = rand('typing' + t), n = o.n || 8, rate = o.rate || 0.09; for (let i = 0; i < n; i++) S.key(t + i * rate * (0.75 + r() * 0.5), { g: o.g * (0.7 + r() * 0.4), pan: o.pan }); },
      typebar: (t, o) => { S.key(t, o); noise(t + 0.008, { dur: 0.03, filter: 'bandpass', f: 1100, q: 4, gain: 0.35 * o.g, pan: o.pan }); },
      bell: (t, o) => S.ding(t, { ...o, f: o.f || 'A6' }),
      boot: (t, o) => { tone(t, { f: [[0, 80], [0.35, 1600]], type: 'sine', dur: 0.5, gain: 0.08 * o.g, a: 0.3 }); S.blip(t + 0.45, { ...o, f: 'C6', dur: 0.12 }); },
      crtOn: (t, o) => { noise(t, { dur: 0.25, filter: 'highpass', f: 2000, gain: 0.2 * o.g, a: 0.001 }); tone(t, { f: 15700, dur: 1.5, gain: 0.02 * o.g, a: 0.1, hold: 1 }); S.thud(t, { ...o, f: 90, g: o.g * 0.5 }); },
      neon: (t, o) => { const d = o.dur || 0.25, r = rand('neon' + t); for (let x = 0; x < d; x += 0.035 + r() * 0.04) tone(t + x, { f: 120, type: 'sawtooth', dur: 0.03, gain: 0.3 * o.g * (0.5 + r() * 0.5), filter: 'bandpass', f2: 1200, q: 1.2, pan: o.pan }); },
      // chip (8-bit console) sounds: raw square/triangle, no filtering
      coin: (t, o) => { tone(t, { f: 'B5', type: 'square', dur: 0.07, gain: 0.07 * o.g, a: 0.001, hold: 0.06 }); tone(t + 0.07, { f: 'E6', type: 'square', dur: 0.3, gain: 0.07 * o.g, a: 0.001, hold: 0.1 }); },
      jump: (t, o) => tone(t, { f: [[0, 260], [0.16, 820]], type: 'square', dur: 0.18, gain: 0.07 * o.g, a: 0.001, hold: 0.12 }),
      hurt: (t, o) => { tone(t, { f: [[0, 600], [0.25, 90]], type: 'square', dur: 0.28, gain: 0.08 * o.g, a: 0.001, hold: 0.2 }); noise(t, { dur: 0.2, filter: 'lowpass', f: 1800, gain: 0.15 * o.g, rate: 0.25 }); },
      powerup: (t, o) => ['C5', 'E5', 'G5', 'C6', 'E6', 'G6', 'C7'].forEach((n, i) => tone(t + i * 0.045, { f: n, type: 'square', dur: 0.06, gain: 0.06 * o.g, a: 0.001, hold: 0.05 })),
      select: (t, o) => { S.blip(t, { ...o, f: 'A5', dur: 0.04 }); S.blip(t + 0.05, { ...o, f: 'E6', dur: 0.05 }); },
      text: (t, o) => { const n = o.n || 10, rate = o.rate || 0.05; for (let i = 0; i < n; i++) tone(t + i * rate, { f: i % 2 ? 'C6' : 'G5', type: 'square', dur: 0.025, gain: 0.04 * o.g, a: 0.001, hold: 0.015 }); },
    };

    function play(name, t, opts) {
      const fn = S[name];
      if (!fn) throw new Error('unknown sound: ' + name);
      const o2 = Object.assign({}, opts); o2.g = o2.gain == null ? 1 : o2.gain;
      if (opts && opts.minor) withMinor(() => fn(t, o2)); else fn(t, o2);
    }

    // everything scheduled inside fn counts as minor (quieter in voiceover mode)
    function withMinor(fn) { const was = inMinor; inMinor = true; try { fn(); } finally { inMinor = was; } }

    // ---- beds: continuous sound under a stretch of time. bed(name, t0, t1, opts)
    function bed(name, t0, t1, p) {
      if (VO) return;
      p = p || {}; const g = p.gain == null ? 1 : p.gain, d = t1 - t0, fade = Math.min(0.4, d / 4);
      const long = (q) => Object.assign({ dur: d, a: fade, hold: d - fade * 2, bus: 'amb' }, q);
      if (name === 'room') noise(t0, long({ color: 'brown', filter: 'lowpass', f: 320, gain: 0.12 * g }));
      else if (name === 'hiss') noise(t0, long({ color: 'pink', filter: 'highpass', f: 5000, gain: 0.02 * g }));
      else if (name === 'hum') { tone(t0, long({ f: 60, gain: 0.05 * g })); tone(t0, long({ f: 120, gain: 0.025 * g })); tone(t0, long({ f: 180, type: 'triangle', gain: 0.012 * g })); }
      else if (name === 'rain') { noise(t0, long({ color: 'pink', filter: 'bandpass', f: 2500, q: 0.4, gain: 0.08 * g })); const r = rand('rain'); for (let x = 0; x < d; x += 0.04 + r() * 0.08) noise(t0 + x, { dur: 0.01, filter: 'highpass', f: 4000, gain: 0.04 * g * r(), bus: 'amb', pan: r() * 1.6 - 0.8 }); }
      else if (name === 'projector') { noise(t0, long({ color: 'pink', filter: 'highpass', f: 3000, gain: 0.03 * g })); for (let x = 0; x < d; x += 1 / 24) S.tock(t0 + x, { f: 700, g: 0.04 * g, pan: 0.3 }); }
      else if (name === 'vinyl') { noise(t0, long({ color: 'pink', filter: 'bandpass', f: 1500, q: 0.5, gain: 0.025 * g })); const r = rand('vinyl'); for (let x = 0; x < d; x += 0.08 + r() * 0.4) noise(t0 + x, { dur: 0.006, filter: 'highpass', f: 2500, gain: 0.08 * g * r(), bus: 'amb' }); }
      else throw new Error('unknown bed: ' + name);
    }

    // ---- music: optional light beds that sit under the effects. music(name, t0, t1, { bpm, chords, gain })
    // chords: list of note arrays, one per bar, cycled. e.g. [['C4','E4','G4','B4'], ['A3','C4','E4','G4']]
    function music(name, t0, t1, p) {
      if (VO) return;
      p = p || {}; const g = p.gain == null ? 1 : p.gain, bpm = p.bpm || 100, beat = 60 / bpm, bar = beat * 4;
      const chords = p.chords || [['C4', 'E4', 'G4', 'B4'], ['A3', 'C4', 'E4', 'G4'], ['F3', 'A3', 'C4', 'E4'], ['G3', 'B3', 'D4', 'F4']];
      let i = 0;
      for (let t = t0; t < t1 - 0.05; t += bar, i++) {
        const ch = chords[i % chords.length], len = Math.min(bar, t1 - t);
        if (name === 'pad' || name === 'pulse') ch.forEach((n, k) => { tone(t, { f: n, type: 'triangle', dur: len + 0.3, gain: 0.035 * g, a: 0.25, hold: len - 0.3, bus: 'music', filter: 'lowpass', f2: 1400, pan: (k - 1.5) * 0.25, verb: 0.25 }); tone(t, { f: hz(n) * 1.004, type: 'sine', dur: len + 0.3, gain: 0.03 * g, a: 0.3, hold: len - 0.3, bus: 'music' }); });
        if (name === 'pulse') for (let b = 0; b < 4 && t + b * beat < t1 - 0.05; b++) {
          const tb = t + b * beat;
          tone(tb, { f: [[0, 110], [0.1, 50]], dur: 0.18, gain: (b % 2 ? 0.16 : 0.26) * g, bus: 'music' });
          noise(tb + beat / 2, { dur: 0.04, filter: 'highpass', f: 7000, gain: 0.05 * g, bus: 'music' });
          tone(tb + beat / 2, { f: hz(ch[0]) / 2, type: 'triangle', dur: beat * 0.45, gain: 0.08 * g, bus: 'music' });
        }
        if (name === 'chip') for (let s = 0; s < 8 && t + s * beat / 2 < t1 - 0.05; s++) {
          const ts = t + s * beat / 2;
          tone(ts, { f: hz(ch[0]) / 2, type: 'triangle', dur: beat * 0.45, gain: 0.12 * g, a: 0.001, hold: beat * 0.35, bus: 'music' });
          tone(ts, { f: ch[[0, 1, 2, 3, 2, 1, 2, 3][s]], type: 'square', dur: beat * 0.4, gain: 0.03 * g, a: 0.001, hold: beat * 0.25, bus: 'music' });
        }
      }
    }

    return { play, bed, music, tone, noise, withMinor, hz, vo: VO, sounds: Object.keys(S) };
  };

  // Live playback for a player: SOUND.live(scoreFn, fromT, { voiceover, master }) starts the score from explainer time
  // fromT right now and returns stop(). Call stop() on pause or seek, and SOUND.live again on play.
  SOUND.live = function (fn, fromT, opts) {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    fn(SOUND.kit(ctx, Object.assign({}, opts, { start: fromT || 0, delay: 0.03 })));
    return () => { try { ctx.close(); } catch (e) {} };
  };

  // Render a style's explainerSound into an OfflineAudioContext; returns interleaved float stereo.
  SOUND.renderOffline = async function (fn, duration, sampleRate, kitOpts) {
    const sr = sampleRate || 48000, len = Math.ceil(duration * sr);
    const ctx = new OfflineAudioContext(2, len, sr);
    fn(SOUND.kit(ctx, kitOpts || {}));
    const buf = await ctx.startRendering();
    const L = buf.getChannelData(0), R = buf.getChannelData(1), inter = new Float32Array(len * 2);
    let peak = 0;
    for (let i = 0; i < len; i++) { inter[2 * i] = L[i]; inter[2 * i + 1] = R[i]; peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i])); }
    return { inter, peak, frames: len, sr };
  };
})();
```

REFERENCE STYLE SOURCE (styles/low-poly.js; its sample topic was "The water cycle: evaporation from the sea, clouds forming, rain on the mountains, a river running back to the sea")
```js
{
  // ---------------------------------------------------------------- content (change this block for a new topic)
  // The four stages of the story. Each one gets a paper flag planted in the world when the camera reaches it.
  const STEPS = ['EVAPORATION', 'CONDENSATION', 'PRECIPITATION', 'COLLECTION'];
  // One schedule (seconds) for picture and sound.
  const T = {
    cloudA: 1.2,                  // the first cloud unfolds above the sea (flag 1 and the rising vapour are there on frame one)
    flag2: 2.05,
    cloudB: 2.6, cloudC: 3.1,     // the cloud bank grows inland, facet by facet
    rain: 4.1, flag3: 4.75,
    river: 4.9, riverDur: 1.9,    // water unfolds down the dry river bed, from the source to the mouth
    flag4: 6.6,
    meet: 6.85,                   // the river reaches the sea: a ring runs out over the water and the loop is closed
    end: 8.5,
  };
  // The trees the river brings: one every so often along its lower course (s = 0 source, 1 mouth), all on the far
  // bank so they never hide the water. Each springs up just after the water passes it.
  const BANK_TREES = Array.from({ length: 13 }, (_, i) => { const s = 0.3 + i * 0.05; return { s, t: T.river + s * T.riverDur + 0.16 }; });

  // ---------------------------------------------------------------- the palette
  // A short list of family tones. Nothing in the scene uses a colour that is not in here, which is what keeps a
  // low-poly world calm. Warm sand, coral and cream against teal water and sage greens; rock and cloud shadows lean violet.
  const PAL = {
    seaDeep: '#1f6a80', sea: '#2e8f9c', seaShallow: '#63bfb4', foam: '#e6f5ea', river: '#59b9cc',
    sand: '#ecd3a0', bed: '#c9b99a', grass: '#a5bf66', meadow: '#86ad5c', forest: '#5d9160', pine: '#3f7d62', leaf: '#74a857', ochre: '#e0a646',
    rock: '#a3929b', rockDark: '#857a8c', snow: '#fffbf4', trunk: '#7d5e4e',
    cloud: '#fff8ef', cloudSide: '#f4e7de', cloudBase: '#c8c4dc',
    paper: '#fff6e4', ink: '#22303c', accent: '#e9684a',
    skyTop: '#66a9cf', skyPale: '#f7ead9', haze: '#f8dcc0', sun: '#ffcf99',
  };
  // One tone for one facet: the family colour, nudged a little in hue, saturation and lightness by a hash of where the
  // facet sits. That small disagreement between neighbours is what makes a surface read as cut paper instead of plastic.
  const _hsl = {};
  function tone(hex, key, amount = 1) {
    const c = new THREE.Color(hex); c.getHSL(_hsl);
    return c.setHSL(_hsl.h + (K.hash(key, 1.3) - 0.5) * 0.03 * amount, K.clamp(_hsl.s * (1 + (K.hash(key, 7.7) - 0.5) * 0.22 * amount)), K.clamp(_hsl.l * (1 + (K.hash(key, 13.1) - 0.5) * 0.15 * amount)));
  }

  // ---------------------------------------------------------------- facet tools (work on any geometry)
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _n = new THREE.Vector3(), _m = new THREE.Vector3();
  const vkey = (p, i) => Math.round(p.getX(i) * 500) + ',' + Math.round(p.getY(i) * 500) + ',' + Math.round(p.getZ(i) * 500);

  // jitter(): push every corner a little off its perfect place, so a primitive stops looking like a primitive.
  // Corners that share a position move together, so the shape stays closed.
  function jitter(geo, amount, seed = 1) {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const k = Math.round(p.getX(i) * 500) * 0.731 + Math.round(p.getY(i) * 500) * 1.913 + Math.round(p.getZ(i) * 500) * 3.377 + seed * 17.17;
      p.setXYZ(i, p.getX(i) + (K.hash(k, 1) - 0.5) * 2 * amount, p.getY(i) + (K.hash(k, 2) - 0.5) * 2 * amount, p.getZ(i) + (K.hash(k, 3) - 0.5) * 2 * amount);
    }
    return geo;
  }
  // facet(): split any mesh into separate flat triangles and give each of them ONE colour.
  // paint(centroid, normal, index) returns a THREE.Color (use tone()). The result carries position, normal, color and
  // aCen (the triangle's centre, the same on its three corners, for per-facet effects in shaders).
  function facet(src, paint) {
    const g = src.index ? src.toNonIndexed() : src, p = g.attributes.position, pos = [], col = [], nor = [], cen = [];
    for (let i = 0; i < p.count; i += 3) {
      _a.fromBufferAttribute(p, i); _b.fromBufferAttribute(p, i + 1); _c.fromBufferAttribute(p, i + 2);
      _n.subVectors(_b, _a).cross(_m.subVectors(_c, _a));
      if (_n.length() < 1e-6) continue;                       // a triangle that collapsed to a line: drop it
      _n.normalize(); _m.copy(_a).add(_b).add(_c).divideScalar(3);
      const k = paint(_m, _n, i / 3);
      for (const v of [_a, _b, _c]) { pos.push(v.x, v.y, v.z); col.push(k.r, k.g, k.b); nor.push(_n.x, _n.y, _n.z); cen.push(_m.x, _m.y, _m.z); }
    }
    const out = new THREE.BufferGeometry();
    for (const [name, arr] of [['position', pos], ['color', col], ['normal', nor], ['aCen', cen]]) out.setAttribute(name, new THREE.Float32BufferAttribute(arr, 3));
    return out;
  }
  // merge(): several faceted geometries into one (core three.js has no merge helper)
  function merge(list) {
    const out = new THREE.BufferGeometry();
    for (const name of Object.keys(list[0].attributes)) {
      const size = list[0].attributes[name].itemSize, arr = new Float32Array(list.reduce((s, g) => s + g.attributes[name].array.length, 0));
      let o = 0; for (const g of list) { arr.set(g.attributes[name].array, o); o += g.attributes[name].array.length; }
      out.setAttribute(name, new THREE.BufferAttribute(arr, size));
    }
    return out;
  }
  // unfold(): give every triangle a birth time and a hinge, so the mesh can grow facet by facet. The order spreads
  // from the triangle nearest `from` across shared edges at `speed` units per second, and each triangle hinges on the
  // edge it shares with the neighbour that woke it. Parts that are not connected start when the front would reach them.
  // Give `duration` instead of `speed` to say how long the whole mesh takes. Use it with faceted({ unfold: true }).
  function unfold(geo, { from = [0, 0, 0], speed = 3, duration = 0, start = 0 } = {}) {
    const p = geo.attributes.position, cen = geo.attributes.aCen, n = p.count / 3, edges = new Map(), nb = Array.from({ length: n }, () => []);
    for (let f = 0; f < n; f++) for (let e = 0; e < 3; e++) {
      const k0 = vkey(p, f * 3 + e), k1 = vkey(p, f * 3 + (e + 1) % 3), k = k0 < k1 ? k0 + '|' + k1 : k1 + '|' + k0, o = edges.get(k);
      if (o) { nb[f].push([o.f, e, o.e]); nb[o.f].push([f, o.e, e]); } else edges.set(k, { f, e });
    }
    const born = new Float32Array(n).fill(Infinity), hinge = new Int8Array(n), seen = new Uint8Array(n);
    const dist = (f, x, y, z) => Math.hypot(cen.getX(f * 3) - x, cen.getY(f * 3) - y, cen.getZ(f * 3) - z);
    for (let k = 0; k < n; k++) {
      let f = -1, best = Infinity;
      for (let i = 0; i < n; i++) if (!seen[i] && born[i] < best) { best = born[i]; f = i; }
      if (f < 0) {                                            // a new island: start at its triangle nearest the origin of growth
        for (let i = 0; i < n; i++) if (!seen[i]) { const d = dist(i, from[0], from[1], from[2]); if (d < best) { best = d; f = i; } }
        born[f] = best / speed;
      }
      seen[f] = 1;
      for (const [g, , eg] of nb[f]) { const t = born[f] + dist(g, cen.getX(f * 3), cen.getY(f * 3), cen.getZ(f * 3)) / speed; if (!seen[g] && t < born[g]) { born[g] = t; hinge[g] = eg; } }
    }
    const last = Math.max(...born), pace = duration ? duration / last : 1;
    const A = new Float32Array(n * 9), B = new Float32Array(n * 9), bt = new Float32Array(n * 3);
    for (let f = 0; f < n; f++) {
      // hinge from corner e+1 to corner e: with this direction a positive angle folds the triangle INTO the shape
      _a.fromBufferAttribute(p, f * 3 + (hinge[f] + 1) % 3); _b.fromBufferAttribute(p, f * 3 + hinge[f]);
      for (let v = 0; v < 3; v++) { _a.toArray(A, f * 9 + v * 3); _b.toArray(B, f * 9 + v * 3); bt[f * 3 + v] = start + born[f] * pace + K.hash(f, 3.1) * 0.04; }
    }
    geo.setAttribute('aHingeA', new THREE.BufferAttribute(A, 3)); geo.setAttribute('aHingeB', new THREE.BufferAttribute(B, 3)); geo.setAttribute('aBorn', new THREE.BufferAttribute(bt, 1));
    return geo;
  }

  // faceted(): the one material of the style. Flat-shaded, coloured per facet, matte. Options switch on the motions:
  //   unfold: true   triangles swing open on their hinges at their birth time (geometry from unfold()), with a small overshoot
  //   wave: 0.06     the surface heaves like water (amplitude in world units), so its facets keep catching the light
  //   tint: '...'    GLSL run per corner after the facet colour is set (vColor), for travelling flashes and the like
  //   glow: 0.2      adds a share of the facet's own colour as light, for things that are bright in shadow (cloud, droplets)
  // All of them read one shared clock, so update(t) only has to set clock.value.
  const clock = { value: 0 };
  const WAVE = 'float seaWave(vec2 p, float t){ return sin(p.x * 1.25 + t * 1.35) * cos(p.y * 1.05 - t * 1.1) * 0.6 + sin(p.x * 2.7 - p.y * 2.2 + t * 2.3) * 0.4; }\n';
  function faceted(o = {}) {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: o.roughness == null ? 0.9 : o.roughness, metalness: 0, side: o.unfold ? THREE.DoubleSide : THREE.FrontSide });
    const uniforms = Object.assign({ uTime: clock, uFold: { value: o.fold || 0.38 } }, o.uniforms || {});
    const patch = (sh, colour) => {
      Object.assign(sh.uniforms, uniforms);
      let head = 'uniform float uTime, uFold; attribute vec3 aCen;\n' + (o.head || ''), body = '';
      if (o.wave) { head += WAVE; body += `transformed.y += seaWave(transformed.xz, uTime) * ${o.wave.toFixed(4)};\n`; }
      if (o.unfold) {
        head += 'attribute vec3 aHingeA, aHingeB; attribute float aBorn;\n';
        body += `float fu = clamp((uTime - aBorn) / uFold, 0.0, 1.0);
          float fopen = 1.0 - pow(1.0 - fu, 3.0) + 0.3 * sin(fu * 3.14159) * fu * fu;      // 0 folded, 1 flat, a little past 1 on the way
          float fang = (1.0 - fopen) * 2.4;
          vec3 fax = normalize(aHingeB - aHingeA), frel = transformed - aHingeA;
          frel = frel * cos(fang) + cross(fax, frel) * sin(fang) + fax * dot(fax, frel) * (1.0 - cos(fang));
          transformed = mix(0.5 * (aHingeA + aHingeB), aHingeA + frel, smoothstep(0.0, 0.45, fu));   // it also grows out of its hinge\n`;
      }
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + head).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + body);
      if (colour && o.tint) sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n' + o.tint);
    };
    const id = JSON.stringify([o.wave, o.unfold, o.tint, o.head, o.glow]);
    m.onBeforeCompile = (sh) => {
      patch(sh, true);
      if (o.glow) sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * ${o.glow.toFixed(3)};`);   // lit from inside a little, like cloud or thin paper
    };
    m.customProgramCacheKey = () => 'facet' + id;
    if (o.unfold || o.wave) {                                   // shadows have to follow the moving triangles too
      m.depth = new THREE.MeshDepthMaterial({ side: m.side });
      m.depth.onBeforeCompile = (sh) => patch(sh, false); m.depth.customProgramCacheKey = () => 'facetDepth' + id;
    }
    return m;
  }
  const mesh = (geo, mat, o = {}) => { const m = new THREE.Mesh(geo, mat); m.castShadow = o.cast !== false; m.receiveShadow = true; if (mat.depth) m.customDepthMaterial = mat.depth; return m; };

  // ---------------------------------------------------------------- ground tools: scattered points and a triangulation
  // Low-poly ground looks best when its triangles are irregular and get larger with distance. scatter() drops one
  // point in every cell of a quadtree whose cells are as large as spacing(x, z) allows; triangulate() (Delaunay,
  // Bowyer-Watson) turns any set of [x, z] points into triangles.
  function scatter([x0, z0, x1, z1], spacing, seed, root = 11) {
    const r = K.rng(seed), out = [];
    const cell = (x, z, s) => { if (s > spacing(x + s / 2, z + s / 2)) { const h = s / 2; cell(x, z, h); cell(x + h, z, h); cell(x, z + h, h); cell(x + h, z + h, h); } else out.push([x + s * r.range(0.15, 0.85), z + s * r.range(0.15, 0.85)]); };
    for (let x = x0; x < x1; x += root) for (let z = z0; z < z1; z += root) cell(x, z, root);
    return out;
  }
  function triangulate(pts) {
    const n = pts.length, P = pts.concat([[-4e3, -4e3], [4e3, -4e3], [0, 4e3]]);
    const circ = (a, b, c) => {
      const [ax, ay] = P[a], [bx, by] = P[b], [cx, cy] = P[c], d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
      const x = ((ax * ax + ay * ay) * (by - cy) + (bx * bx + by * by) * (cy - ay) + (cx * cx + cy * cy) * (ay - by)) / d, y = ((ax * ax + ay * ay) * (cx - bx) + (bx * bx + by * by) * (ax - cx) + (cx * cx + cy * cy) * (bx - ax)) / d;
      return { a, b, c, x, y, r2: (ax - x) * (ax - x) + (ay - y) * (ay - y) };
    };
    let open = [circ(n, n + 1, n + 2)]; const done = [];
    for (const i of pts.map((_, k) => k).sort((u, v) => P[u][0] - P[v][0])) {     // sweep left to right
      const [px, py] = P[i], edge = new Map(), keep = [];
      for (const t of open) {
        const dx = px - t.x, dy = py - t.y;
        if (dx > 0 && dx * dx > t.r2) { done.push(t); continue; }                 // no later point can reach it
        if (dx * dx + dy * dy >= t.r2) { keep.push(t); continue; }
        for (const [u, v] of [[t.a, t.b], [t.b, t.c], [t.c, t.a]]) { const k = u < v ? u * 1e6 + v : v * 1e6 + u; if (edge.has(k)) edge.delete(k); else edge.set(k, [u, v]); }
      }
      open = keep; for (const [u, v] of edge.values()) open.push(circ(u, v, i));
    }
    return done.concat(open).filter((t) => t.a < n && t.b < n && t.c < n).map((t) => [t.a, t.b, t.c]);
  }
  // upward(): a list of triangles [[x, y, z] x 3] -> geometry with every triangle turned to face up, ready for facet()
  function upward(tris) {
    const pos = [];
    for (const [a, b, c] of tris) { const up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]); pos.push(...a, ...(up < 0 ? c : b), ...(up < 0 ? b : c)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    return g;
  }
  // surface(): points [x, z] (or [x, z, y] to pin a height) + a height function -> a triangulated piece of ground
  const surface = (pts, height) => upward(triangulate(pts).map((tri) => tri.map((i) => [pts[i][0], pts[i][2] == null ? height(pts[i][0], pts[i][1]) : pts[i][2], pts[i][1]])));

  // ---------------------------------------------------------------- props: every shape is a jittered primitive, cut flat where it helps
  function rockGeo(seed) {
    const g = jitter(new THREE.IcosahedronGeometry(0.5, 1), 0.11, seed); g.scale(1.15, 0.72, 0.9);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < -0.12) p.setY(i, -0.12);
    return facet(g, (c, n) => tone(n.y > 0.55 ? PAL.rock : PAL.rockDark, c.x * 31 + c.y * 17 + c.z * 7 + seed));
  }
  function pineGeo(seed, slim = 1) {                            // three tilted cones on a stub, lighter toward the tip
    const r = K.rng(seed), parts = [];
    const trunk = new THREE.CylinderGeometry(0.04, 0.06, 0.26, 5); trunk.translate(0, 0.13, 0);
    parts.push(facet(trunk, (c) => tone(PAL.trunk, c.x * 9 + c.z * 5 + c.y)));
    [[0.33, 0.46, 0.2], [0.25, 0.42, 0.5], [0.165, 0.4, 0.78]].forEach(([rad, h, y], i) => {
      const g = jitter(new THREE.ConeGeometry(rad * slim, h, 6, 1), 0.022, seed + i);
      g.rotateZ(r.range(-0.07, 0.07)); g.rotateY(r.range(0, 6.28)); g.translate(r.range(-0.015, 0.015), y + h / 2, r.range(-0.015, 0.015));
      parts.push(facet(g, (c, n) => tone(PAL.pine, c.x * 13 + c.y * 7 + c.z * 3 + seed, 1).multiplyScalar(n.y < -0.5 ? 0.6 : 1 + i * 0.1)));
    });
    return merge(parts);
  }
  function treeGeo(seed, colour) {                              // a round crown: two jittered balls on a stick
    const parts = [], trunk = new THREE.CylinderGeometry(0.035, 0.055, 0.42, 5); trunk.translate(0, 0.21, 0);
    parts.push(facet(trunk, (c) => tone(PAL.trunk, c.x * 9 + c.z * 5 + c.y)));
    [[0, 0.68, 0, 0.36], [0.2, 0.52, 0.08, 0.22]].forEach(([x, y, z, rad], i) => {
      const g = jitter(new THREE.IcosahedronGeometry(rad, 1), rad * 0.16, seed + i * 3); g.scale(1, 0.92, 1); g.translate(x, y, z);
      parts.push(facet(g, (c, n) => tone(colour, c.x * 13 + c.y * 7 + c.z * 3 + seed, 1.2).multiplyScalar(0.92 + 0.14 * n.y)));
    });
    return merge(parts);
  }
  // A cloud: overlapping jittered balls, all cut flat at the same base height. puffs = [[x, y, z, radius], ...]
  function cloudGeo(puffs, seed) {
    return merge(puffs.map(([x, y, z, rad], i) => {
      const g = jitter(new THREE.IcosahedronGeometry(rad, 1), rad * 0.12, seed + i * 5); g.scale(1, 0.86, 0.92); g.translate(x, y, z);
      const p = g.attributes.position, base = -0.012 * i; for (let k = 0; k < p.count; k++) if (p.getY(k) < base) p.setY(k, base);   // a hair apart, so the flat bases never fight
      return facet(g, (c, n) => tone(n.y < -0.5 ? PAL.cloudBase : n.y > 0.3 ? PAL.cloud : PAL.cloudSide, c.x * 11 + c.y * 5 + c.z * 3 + seed + i, 0.55));
    }));
  }
  function dropGeo(w, h) { const g = new THREE.OctahedronGeometry(1, 0); g.scale(w, h, w); return facet(g, () => new THREE.Color(1, 1, 1)); }   // a cut-gem droplet
  function boatGeo() {                                          // a folded paper boat
    const P = { bow: [0.36, 0.13, 0], stern: [-0.36, 0.13, 0], l: [0, 0.11, 0.12], r: [0, 0.11, -0.12], keel: [0, -0.05, 0], mast: [0.02, 0.56, 0], s0: [-0.2, 0.14, 0], s1: [0.22, 0.14, 0] };
    const tris = [['bow', 'l', 'keel'], ['l', 'stern', 'keel'], ['stern', 'r', 'keel'], ['r', 'bow', 'keel'], ['bow', 'stern', 'l'], ['bow', 'r', 'stern'], ['s0', 's1', 'mast'], ['s1', 's0', 'mast']];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tris.flatMap((t) => t.flatMap((k) => P[k])), 3));
    return facet(g, (c, n, i) => tone(i >= 6 ? PAL.accent : PAL.paper, i, 0.6));
  }

  // A paper flag on a pin: the label that sits in the world. The numeral is in the accent colour, the word in ink.
  // side = 1 hangs the flag to the right of the pin, -1 to the left. Returns { group, pole, board, width }.
  function flag(num, word, { height = 1.25, side = 1 } = {}) {
    const FONT = '700 150px "Oswald"', PXH = 250, BH = 0.64, u = BH / PXH, gap = 34, pad = 50, notch = 70;
    const meas = document.createElement('canvas').getContext('2d'); meas.font = FONT; meas.letterSpacing = '7px';
    const wn = meas.measureText(String(num)).width, ww = meas.measureText(word).width, W = Math.ceil(pad + wn + gap + ww + pad + notch);
    const x0 = side > 0 ? pad : notch + pad;                    // the swallow-tail is on the free end
    const tex = K.canvasTex(W, PXH, (ctx) => {
      ctx.fillStyle = PAL.paper; ctx.fillRect(0, 0, W, PXH);
      ctx.font = FONT; ctx.letterSpacing = '7px'; ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = PAL.accent; ctx.fillText(String(num), x0, PXH / 2 + 60);
      ctx.fillStyle = PAL.ink; ctx.fillText(word, x0 + wn + gap, PXH / 2 + 60);
    });
    const w = W * u, s = new THREE.Shape();
    s.moveTo(0, 0); s.lineTo(w, 0); s.lineTo(w - notch * u, BH / 2); s.lineTo(w, BH); s.lineTo(0, BH); s.closePath();
    const sg = new THREE.ShapeGeometry(s), uv = sg.attributes.uv, sp = sg.attributes.position;
    for (let i = 0; i < sp.count; i++) { const fx = sp.getX(i) / w; uv.setXY(i, side > 0 ? fx : 1 - fx, sp.getY(i) / BH); if (side < 0) sp.setX(i, -sp.getX(i)); }
    if (side < 0) sg.index.array.reverse();
    const board = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: 0.3, roughness: 0.95, side: THREE.DoubleSide }));
    board.position.set(0, height - BH - 0.05, 0.03); board.castShadow = true; board.receiveShadow = true;
    const pg = new THREE.CylinderGeometry(0.02, 0.02, height, 5); pg.translate(0, height / 2, 0);
    const pole = new THREE.Group(), pin = mesh(facet(pg, () => new THREE.Color(PAL.ink)), faceted({ roughness: 0.6 }));
    const head = mesh(facet(new THREE.IcosahedronGeometry(0.075, 0), (c, n, i) => tone(PAL.accent, i, 0.7)), faceted({ roughness: 0.5 })); head.position.y = height + 0.04;
    pole.add(pin, head, board);
    const group = new THREE.Group(); group.add(pole);
    // pop(t, t0): the pin shoots up out of the ground with a bounce, then the paper swings round it and settles
    const pop = (t, t0) => {
      const a = K.spring(t - t0, 2.6, 0.38), b = K.spring(t - t0 - 0.14, 2.1, 0.42);
      group.visible = t > t0; pole.scale.set(1, Math.max(0.001, a), 1);
      board.rotation.y = side * (1 - b) * -1.9; board.scale.set(Math.max(0.001, K.seg(t, t0 + 0.12, t0 + 0.34, K.ease.out)), 1, 1);
    };
    return { group, pop };
  }

  registerStyle({
    id: 'low-poly',
    name: 'Low-Poly',
    family: 'Filters over 3D',
    look: 'A miniature world of flat, faceted shapes, like folded paper or cut stone: every triangle is one tone, and neighbours differ slightly, inside a short palette of sand, coral and cream against teal water and sage greens.',
    motion: 'Things grow by unfolding facet by facet from one point, or pop out of the ground with a bounce; water heaves so its facets keep catching the light, clouds drift, small cut-gem droplets rise and fall.',
    light: 'One low, warm sun from the side with soft-edged shadows, a cool blue sky filling the shadow sides so every facet turns either warm or cool, and peach haze that swallows the distance.',
    materials: 'Matte paper-like facets with no texture at all; only the water is slightly glossy. Colour comes per triangle from the palette, never from gradients.',
    camera: 'One continuous crane move on a long lens with tilt-shift-shallow focus, so the landscape feels like a tabletop model: close on each stage in turn, then out to the whole scene.',
    post: 'True depth of field and motion blur, colours kept true (neutral tone curve), a gentle vignette and only enough grain to keep the sky from banding. No filter pass: the facets are real geometry.',
    explains: 'Processes that happen in a place: cycles, journeys, supply chains, how a system of parts feeds itself. Each stage is a spot in the landscape with a paper flag, and the camera travels the route between them.',
    topic: 'The water cycle: evaporation from the sea, clouds forming, rain on the mountains, a river running back to the sea',
    duration: T.end,
    fonts: ['700 150px "Oswald"'],
    render: { samples: 64, shutter: 0.4, tone: 'neutral', exposure: 1.0, bloom: 0.35, bloomThreshold: 1.25, vignette: 0.22, grain: 0.014, fov: 30, background: PAL.haze, far: 400 },

    build(S) {
      const { THREE, K, scene, camera } = S;
      const N = K.noise(7), smooth = K.smooth;

      // ------------------------------------------------------------ the place: a height function, designed by hand
      // Sea to the west and south, a plain, and peaks listed one by one: [x, z, height, radius].
      const PEAKS = [[3.6, -2.0, 3.9, 4.0], [6.6, -0.9, 2.7, 3.0], [0.6, -5.4, 3.0, 3.6], [9.5, -5.0, 4.4, 4.6], [-2.0, -10, 2.4, 4.5],
        [5, -15, 6.0, 8], [16, -9, 5.5, 7], [-6, -24, 6.5, 10], [22, -22, 8, 12], [14, 3, 2.6, 5], [24, 0, 5, 8]];
      const ISLES = [[-4.7, 1.9, 0.78, 1.5], [-13, -9, 2.6, 4.2], [-24, -22, 5.5, 9], [-17, -15.5, 1.5, 2.6], [-40, -34, 8, 14]];   // rise straight out of the sea
      const peak = (x, z, p, i) => {
        const dx = x - p[0], dz = z - p[1], a = Math.atan2(dz, dx);
        const r = p[3] * (1 + 0.17 * Math.sin(a * 3 + i * 1.9) + 0.09 * Math.sin(a * 5 + i * 3.1) + 0.05 * Math.sin(a * 9 + i));   // ridges and gullies
        return p[2] * Math.pow(Math.max(0, 1 - Math.hypot(dx, dz) / r), 1.35);
      };
      const smin = (a, b, k) => { const h = K.clamp(0.5 + 0.5 * (b - a) / k); return K.lerp(b, a, h) - k * h * (1 - h); };
      const coast = (x, z) => smin(x - (-2.9 + 0.22 * z + 0.35 * Math.sin(z * 0.8 + 0.6)), 5.9 + 0.4 * Math.sin(x * 0.6 + 1) - z, 2) + 0.3 * N.fbm(x * 0.35, z * 0.35, 0, 3);   // > 0 on land
      const natural = (x, z) => {
        const d = coast(x, z);
        let m = 0; PEAKS.forEach((p, i) => { m += Math.pow(peak(x, z, p, i), 4); }); m = Math.pow(m, 0.25);
        let h = d > 0 ? 0.08 + 0.5 * (1 - Math.exp(-d * 0.45)) + 0.015 * d + m * smooth(0.2, 2.6, d) + N.fbm(x * 0.6, z * 0.6, 1, 3) * (0.1 + 0.3 * smooth(0.3, 1.6, m)) * smooth(0, 1, d) : Math.max(-1.7, d * 0.55);
        ISLES.forEach((p, i) => { h = Math.max(h, peak(x, z, p, i + 20) - 0.3); });
        return h;
      };
      // The river: a hand-placed path from the mountain to the sea. Its bed only ever goes down, and the ground is
      // carved to it, so the water has a channel to lie in.
      const RIVER = [[2.9, -0.8], [2.15, 0.2], [1.2, 0.3], [0.45, 1.15], [-0.75, 1.0], [-1.5, 1.95], [-2.3, 2.3], [-2.75, 2.5]];
      const river = (() => {
        const curve = new THREE.CatmullRomCurve3(RIVER.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'), n = 140, pts = curve.getSpacedPoints(n);
        let y = pts.map((p) => natural(p.x, p.z));
        for (let i = 1; i <= n; i++) y[i] = Math.min(y[i], y[i - 1]);
        y = y.map((v, i) => K.lerp(v, 0.0, smooth(0.72, 0.97, i / n)));
        for (let k = 0; k < 6; k++) y = y.map((v, i) => (y[Math.max(0, i - 1)] + v + y[Math.min(n, i + 1)]) / 3);
        const rows = pts.map((p, i) => { const tg = curve.getTangentAt(i / n); return { x: p.x, z: p.z, y: y[i] + 0.03, s: i / n, w: 0.13 + 0.22 * (i / n), nx: -tg.z, nz: tg.x }; });   // y is the water level
        const near = (x, z) => { let best = rows[0], bd = Infinity; for (const r of rows) { const d = (r.x - x) * (r.x - x) + (r.z - z) * (r.z - z); if (d < bd) { bd = d; best = r; } } return { d: Math.sqrt(bd), row: best }; };
        return { rows, near, n };
      })();
      const height = (x, z) => {
        const h = natural(x, z), { d, row } = river.near(x, z);
        return d > row.w + 1.7 || h < 0 ? h : Math.max(Math.min(h, 0.02), K.lerp(row.y + 0.1, h, smooth(row.w + 0.24, row.w + 1.7, d)));
      };

      // ------------------------------------------------------------ light, sky and haze
      // A low warm sun from the west, a cool sky that fills the shadows, and haze the colour of the horizon.
      const SUN = new THREE.Vector3(-0.78, 0.4, 0.3).normalize();
      K.env(S, { top: '#7db7dd', horizon: '#ffe2c4', bottom: '#8fa98a', intensity: 0.55, panels: [{ pos: [SUN.x * 30, SUN.y * 30, SUN.z * 30], size: [10, 10], color: PAL.sun, power: 14, round: true }] });
      K.sun(S, { pos: [SUN.x * 45, SUN.y * 45, SUN.z * 45], target: [0, 0, 0], color: '#ffe0ba', power: 3.5, size: 15, soft: 2.2, mapSize: 4096, far: 110, normalBias: 0.03 });
      K.skyLight(S, { color: '#a9c9ff', power: 0.9, size: 13, center: [0, 1, 0], mapSize: 2048, spread: 0.9 });
      scene.fog = new THREE.Fog(PAL.haze, 12, 56);
      const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false, fog: false,
        uniforms: { top: { value: new THREE.Color(PAL.skyTop) }, pale: { value: new THREE.Color(PAL.skyPale) }, haze: { value: new THREE.Color(PAL.haze) }, sunC: { value: new THREE.Color(PAL.sun) }, sunDir: { value: SUN } },
        vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `varying vec3 vD; uniform vec3 top, haze, pale, sunC, sunDir;
          void main(){ vec3 d = normalize(vD); float s = max(dot(d, sunDir), 0.0);
            float y = max(d.y, 0.0);
            vec3 c = mix(mix(haze, pale, smoothstep(0.0, 0.12, y)), top, smoothstep(0.06, 0.5, y));      // through pale cream, so peach and blue never mix to grey
            c += sunC * (pow(s, 5.0) * 0.35 + pow(s, 40.0) * 0.8 + smoothstep(0.9988, 0.9992, s) * 5.0);
            gl_FragColor = vec4(c, 1.0); }`,
      }));
      scene.add(sky);

      // ------------------------------------------------------------ land
      const hero = (x, z) => Math.max(Math.abs(x - 0.5) - 8.5, -7 - z, z - 8.5, 0);       // 0 inside the part of the world the story happens in
      const landPts = scatter([-55, -77, 55, 11], (x, z) => 0.69 * (1 + hero(x, z) * 0.2), 3).filter(([x, z]) => river.near(x, z).d > river.near(x, z).row.w + 0.5);
      PEAKS.concat(ISLES).forEach((p) => landPts.push([p[0], p[1]]));                  // every summit is a real corner
      river.rows.forEach((r, i) => {                                                    // the channel: bed, water's edge, top of the bank
        if (i % 3 || natural(r.x, r.z) < 0.03) return;
        const j = (K.hash(i, 1) - 0.5) * 0.06;
        for (const [k, dy] of [[0, -0.13], [-1, -0.08], [1, -0.08], [-1.9, 0.11], [1.9, 0.11]]) { const off = k * r.w + Math.sign(k) * (Math.abs(k) > 1 ? 0.24 - 0.9 * r.w : 0); landPts.push([r.x + r.nx * off + j, r.z + r.nz * off - j, r.y + dy]); }
      });
      const paintLand = (c, n) => {
        const key = c.x * 12.9898 + c.z * 78.233 + c.y * 37.7, j = K.hash(key, 5) - 0.5, { d, row } = river.near(c.x, c.z);
        let name;
        if (d < row.w + 0.1 && c.y < row.y + 0.02) name = 'bed';
        else if (c.y < 0.15 + j * 0.08) name = 'sand';
        else if (c.y > 2.75 + j * 0.5 && n.y > 0.5) name = 'snow';
        else if (n.y < 0.76 + j * 0.06 || c.y > 2.4) name = K.hash(key, 9) < 0.6 ? 'rock' : 'rockDark';
        else if (c.y > 1.2 + j * 0.5) name = 'forest';
        else name = N.fbm(c.x * 0.3, c.z * 0.3, 3, 2) > 0.02 ? 'meadow' : 'grass';
        return tone(PAL[name], key, name === 'snow' ? 0.35 : 1);
      };
      const land = mesh(facet(surface(landPts, height), paintLand), faceted());
      scene.add(land);

      // ------------------------------------------------------------ sea: the same kind of mesh, heaving, coloured by depth
      const seaPts = scatter([-121, -121, 99, 33], (x, z) => 0.69 * (1 + hero(x, z) * 0.25), 5);
      const paintSea = (c) => {
        const depth = -height(c.x, c.z), key = c.x * 3.1 + c.z * 7.7;
        return tone(depth < 0.055 ? PAL.foam : depth < 0.36 ? PAL.seaShallow : depth < 1.0 ? PAL.sea : PAL.seaDeep, key, 1.1);
      };
      const MOUTH = river.rows[Math.round(river.n * 0.93)];
      const sea = mesh(facet(surface(seaPts, () => 0), paintSea), faceted({ roughness: 0.3, wave: 0.075,
        // when the river arrives, a ring of lighter facets runs out from the mouth
        uniforms: { uRing: { value: new THREE.Vector3(MOUTH.x, MOUTH.z, T.meet) } }, head: 'uniform vec3 uRing;\n',
        tint: 'float rd = distance(aCen.xz, uRing.xy), rt = (uTime - uRing.z) * 2.6; vColor.rgb = mix(vColor.rgb, vec3(0.75, 0.95, 0.93), 0.75 * smoothstep(0.55, 0.0, abs(rd - rt)) * step(0.0, rt) * smoothstep(5.5, 1.0, rt));' }), { cast: false });
      scene.add(sea);

      // ------------------------------------------------------------ river water: a ribbon of facets that unfolds downstream and then keeps flashing
      const riverGeo = (() => {
        // four corners across the stream at every other row; the two inner ones are nudged so no two facets match
        const rows = river.rows.filter((_, i) => i % 2 === 0), tris = [];
        const at = (r, k, i) => { const inner = k === 1 || k === 2, j = inner ? (K.hash(i, k) - 0.5) * 0.09 : 0, off = [-1, -0.36, 0.36, 1][k] * (r.w + 0.2); return [r.x + r.nx * off + r.nz * j, r.y + (inner ? (K.hash(i, k + 5) - 0.5) * 0.02 : 0), r.z + r.nz * off - r.nx * j]; };
        for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k < 3; k++) {
          const a = at(rows[i], k, i), b = at(rows[i], k + 1, i), c = at(rows[i + 1], k, i + 1), d = at(rows[i + 1], k + 1, i + 1);
          if ((i + k) % 2) tris.push([a, b, c], [b, d, c]); else tris.push([a, b, d], [a, d, c]);
        }
        const g = facet(upward(tris), (c) => tone(PAL.river, c.x * 5.3 + c.z * 9.1, 1.3));
        return unfold(g, { from: [river.rows[0].x, river.rows[0].y, river.rows[0].z], duration: T.riverDur, start: T.river });
      })();
      const water = mesh(riverGeo, faceted({ roughness: 0.35, unfold: true, fold: 0.3,
        tint: 'float fl = fract((aCen.x * 0.9 - aCen.z * 0.5) * 0.9 + uTime * 1.3 + fract(aCen.x * 37.0 + aCen.z * 17.0) * 0.4); vColor.rgb = mix(vColor.rgb, vec3(0.86, 0.97, 0.96), 0.5 * smoothstep(0.7, 0.85, fl) * smoothstep(1.0, 0.85, fl));' }), { cast: false });
      scene.add(water);

      // where the four flags stand: [x, z] (flag 2 is in cloud A's own space), which way they face, and which side the paper hangs
      const FLAGS = [{ at: [-4.95, 1.95], yaw: 0.25, height: 1.3 }, { at: [-1.35, 0.1], yaw: 0, height: 1.35 }, { at: [5.95, 1.2], yaw: -0.05, height: 1.4, side: -1 }, { at: [0.9, 3.6], yaw: 0, height: 1.0 }];
      const clear = (x, z) => (x > 1.9 && x < 6.3 && z > 0.9 && z < 3.4) || (x > 0.5 && x < 4.3 && z > 3.2 && z < 6.5);   // nothing grows in front of a flag

      // ------------------------------------------------------------ trees and rocks: placed by rules, not sprinkled
      const slope = (x, z) => Math.hypot(height(x + 0.2, z) - height(x - 0.2, z), height(x, z + 0.2) - height(x, z - 0.2)) / 0.4;
      const plants = { pine: [], pine2: [], tree: [], ochre: [], rock: [], rock2: [] };
      {
        const r = K.rng(21), taken = [];
        const free = (x, z, gap) => taken.every((q) => Math.hypot(q[0] - x, q[1] - z) > gap);
        const put = (kind, x, z, s, t0 = -9) => { taken.push([x, z]); plants[kind].push({ x, z, y: height(x, z) - 0.03, s, rot: r.range(0, 6.28), t0, lean: r.range(-0.06, 0.06) }); };
        BANK_TREES.forEach((b, i) => {
          const row = river.rows[Math.round(b.s * river.n)], off = -Math.sign(row.nz) * (row.w + 0.6 + 0.45 * K.hash(i, 4));
          put(i % 4 === 1 ? 'ochre' : 'tree', row.x + row.nx * off, row.z + row.nz * off, r.range(0.7, 0.95), b.t);
        });
        for (let i = 0; i < 2600; i++) {
          const x = r.range(-4, 16), z = r.range(-9, 6.2), y = height(x, z), sl = slope(x, z), { d, row } = river.near(x, z);
          if (y < 0.2 || d < row.w + 0.6 || clear(x, z) || (d < row.w + 1.5 && ((x - row.x) * row.nx + (z - row.z) * row.nz) * row.nz > 0)) continue;   // and nothing tall in front of the river
          const grove = N.fbm(x * 0.45, z * 0.45, 9, 2);                                 // woods come in patches
          if (y > 0.75 && y < 2.3 && sl < 1.1 && grove > -0.06 && free(x, z, 0.36)) put(r.chance(0.5) ? 'pine' : 'pine2', x, z, r.range(0.62, 1.0) * (1.15 - y * 0.12));
          else if (y < 0.8 && sl < 0.5 && grove > 0.1 && free(x, z, 0.55)) put(r.chance(0.16) ? 'ochre' : r.chance(0.3) ? 'pine' : 'tree', x, z, r.range(0.6, 1.0));
        }
        for (let i = 0; i < 500; i++) {                                                  // rocks: along the shore, at the foot of the mountains, round the islet
          const x = r.range(-7, 9), z = r.range(-6, 6.5), y = height(x, z), { d, row } = river.near(x, z);
          if (d < row.w + 0.3 || !free(x, z, 0.5)) continue;
          if ((y > -0.12 && y < 0.1 && r.chance(0.35)) || (y > 1.6 && y < 2.6 && r.chance(0.12)) || (d < row.w + 0.6 && row.s > 0.3 && r.chance(0.5))) put(r.chance(0.5) ? 'rock' : 'rock2', x, z, r.range(0.22, 0.6));
        }
      }
      const kinds = { pine: pineGeo(1), pine2: pineGeo(2, 0.8), tree: treeGeo(3, PAL.leaf), ochre: treeGeo(4, PAL.ochre), rock: rockGeo(5), rock2: rockGeo(6) };
      const plantMat = faceted(), inst = {};
      for (const k of Object.keys(kinds)) {
        const m = inst[k] = new THREE.InstancedMesh(kinds[k], plantMat, Math.max(1, plants[k].length)); m.count = plants[k].length; m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; scene.add(m);
        plants[k].forEach((q, i) => m.setColorAt(i, new THREE.Color().setScalar(0.9 + 0.2 * K.hash(q.x, q.z))));
      }

      // ------------------------------------------------------------ clouds: A forms over the sea, B and C carry it inland, C darkens and rains
      const cloudMat = () => faceted({ unfold: true, fold: 0.42, glow: 0.22 });
      const mkCloud = (puffs, seed, pos, from, start, speed) => { const m = mesh(unfold(cloudGeo(puffs, seed), { from, start, speed }), cloudMat()); const g = new THREE.Group(); g.add(m); g.position.set(...pos); g.userData = { pos, mesh: m }; scene.add(g); return g; };
      const cloudA = mkCloud([[0, 0.3, 0, 1.0], [-1.05, 0.12, 0.1, 0.72], [1.0, 0.18, -0.05, 0.8], [1.8, 0.02, 0.12, 0.5], [0.25, 0.02, 0.55, 0.62], [-0.45, 0.72, -0.1, 0.55]], 1, [-3.5, 3.75, -0.7], [-0.6, 0, 0.3], T.cloudA, 2.3);
      const cloudB = mkCloud([[0, 0.2, 0, 0.6], [0.7, 0.08, 0.05, 0.45], [-0.6, 0.05, 0.1, 0.4]], 2, [0.1, 4.75, -1.6], [-1, 0, 0], T.cloudB, 2.6);
      const cloudC = mkCloud([[0, 0.35, 0, 1.05], [-1.1, 0.15, 0.15, 0.75], [1.05, 0.2, -0.1, 0.82], [0.3, 0.05, 0.6, 0.66], [-0.4, 0.05, -0.6, 0.6], [0.45, 0.85, -0.05, 0.6], [1.85, 0.03, 0.1, 0.48]], 3, [3.3, 4.3, -1.0], [-1.8, 0, 0], T.cloudC, 2.6);
      const STORM = new THREE.Color(0.52, 0.5, 0.62), WHITE = new THREE.Color(1, 1, 1);
      // far clouds that are simply there, for depth
      [[[-27, 5.4, -30], 2.2, 11], [[13, 8.6, -26], 2.0, 12], [[-34, 7.5, -48], 3.0, 13]].forEach(([pos, s, seed]) => {
        const m = mesh(cloudGeo([[0, 0.25, 0, 0.9], [-0.95, 0.1, 0.1, 0.65], [0.9, 0.12, 0, 0.7], [1.6, 0.02, 0.1, 0.42]], seed), faceted({ glow: 0.22 })); m.position.set(...pos); m.scale.setScalar(s); scene.add(m);
      });

      // ------------------------------------------------------------ droplets: vapour rising off the sea into cloud A, rain falling from cloud C
      const dropMat = new THREE.MeshStandardMaterial({ color: '#dff6ff', emissive: '#bfeaff', emissiveIntensity: 0.55, flatShading: true, roughness: 0.4 });
      const NV = 110, vapour = new THREE.InstancedMesh(dropGeo(0.045, 0.085), dropMat, NV); vapour.frustumCulled = false; vapour.castShadow = false; scene.add(vapour);
      const VAP = Array.from({ length: NV }, (_, i) => ({ x: -4.2 + (K.hash(i, 1) - 0.5) * 3.8, z: 0.6 + (K.hash(i, 2) - 0.5) * 3.0, ph: K.hash(i, 3), life: 2.3 + K.hash(i, 4) * 1.2, tx: -3.5 + (K.hash(i, 5) - 0.5) * 2.4, tz: -0.6 + (K.hash(i, 6) - 0.5) * 0.9, s: 0.7 + K.hash(i, 7) * 0.7 }));
      const NR = 150, rain = new THREE.InstancedMesh(dropGeo(0.022, 0.15), dropMat, NR); rain.frustumCulled = false; rain.castShadow = false; scene.add(rain);
      const RAIN = Array.from({ length: NR }, (_, i) => { const x = 3.3 + (K.hash(i, 11) - 0.5) * 3.6, z = -0.9 + (K.hash(i, 12) - 0.5) * 1.7; return { x, z, top: 4.35, fall: 4.35 - Math.max(0, height(x - 0.2, z)), ph: K.hash(i, 13), v: 6.5 + K.hash(i, 14) * 1.5 }; });

      // ------------------------------------------------------------ small things: a paper boat, and the four flags
      const boat = mesh(boatGeo(), faceted({ roughness: 0.8 })); boat.material.side = THREE.DoubleSide; scene.add(boat);
      const flags = STEPS.map((word, i) => flag(i + 1, word, FLAGS[i]));
      flags.forEach((f, i) => {
        const [x, z] = FLAGS[i].at;
        if (i === 1) { f.group.position.set(x, 0.6, z); cloudA.add(f.group); }           // stuck into the cloud (its foot is below the puff's top), so it drifts with it
        else { f.group.position.set(x, height(x, z) - 0.02, z); scene.add(f.group); }
        f.group.rotation.y = FLAGS[i].yaw;
      });
      const FLAG_T = [-9, T.flag2, T.flag3, T.flag4];

      // ------------------------------------------------------------ camera: one continuous crane move (position and aim both flow through their keys)
      const cam = {
        pos: K.path([[0, [-0.9, 1.2, 9.0]], [1.5, [-1.4, 2.3, 10.6]], [2.8, [-2.4, 4.3, 7.6]], [4.4, [2.8, 4.6, 9.6]], [5.3, [4.0, 3.8, 10.8]], [6.6, [1.6, 4.8, 13.4]], [7.5, [0.35, 5.25, 14.0]], [8.5, [0.2, 5.4, 14.3]]]),
        aim: K.path([[0, [-3.8, 1.45, 1.6]], [1.5, [-3.7, 2.7, 0.8]], [2.8, [-3.1, 4.7, -0.5]], [4.4, [3.1, 3.8, -0.4]], [5.3, [3.9, 2.8, 0.4]], [6.6, [0.7, 2.3, 0.8]], [7.5, [0.1, 2.65, 0]], [8.5, [0.1, 2.7, 0]]]),
        // the lens: sharp on whichever flag the story is at, then on the plane all four share
        focus: K.track([[0, [-3.8, 1.3, 1.9]], [1.3, [-3.8, 1.3, 1.9]], [2.5, [-3.2, 4.6, -0.6], 'inOut'], [3.5, [-3.2, 4.6, -0.6]], [4.6, [4.4, 2.6, 1.2], 'inOut'], [5.4, [4.4, 2.6, 1.2]], [7.3, [0.1, 2.2, 0.8], 'inOut']]),
        ap: K.track([[0, 0.06], [5.4, 0.06], [7.3, 0.05, 'inOut']]),
      };

      return {
        update(t) {
          clock.value = t;
          // clouds drift inland a little and bob; C turns to a storm cloud just before the rain
          [cloudA, cloudB, cloudC].forEach((c, i) => c.position.set(c.userData.pos[0] + 0.07 * t, c.userData.pos[1] + 0.05 * Math.sin(t * 0.9 + i * 2.1), c.userData.pos[2]));
          cloudC.userData.mesh.material.color.copy(WHITE).lerp(STORM, K.seg(t, T.rain - 0.7, T.rain + 0.5, K.ease.inOut));
          // vapour: each droplet leaves the sea, leans toward the cloud as it climbs, and is taken up
          VAP.forEach((q, i) => {
            const u = ((t / q.life + q.ph) % 1 + 1) % 1, e = u * u * (3 - 2 * u), top = cloudA.position.y + 0.25;
            const sc = q.s * Math.min(1, u * 16) * (1 - K.smooth(0.75, 1, u));
            K.place(vapour, i, [K.lerp(q.x, q.tx, e * e) + 0.08 * Math.sin(u * 9 + i), 0.03 + top * Math.pow(u, 1.35), K.lerp(q.z, q.tz, e * e) + 0.08 * Math.cos(u * 7 + i * 1.7)], [0, u * 5 + i, 0.25 * Math.sin(u * 11 + i)], sc);
          });
          vapour.instanceMatrix.needsUpdate = true;
          // rain: falls on a slant from the flat base of cloud C to the slope below it
          RAIN.forEach((q, i) => {
            const t1 = t - T.rain - q.ph * 0.5, period = q.fall / q.v + 0.08, k = t1 / period, u = k - Math.floor(k);
            const y = q.top - u * period * q.v, on = t1 > 0 && y > q.top - q.fall;
            K.place(rain, i, [q.x + cloudC.position.x - 3.3 - (q.top - y) * 0.09, y, q.z], [0, i, -0.09], on ? 1 : 0);
          });
          rain.instanceMatrix.needsUpdate = true;
          // trees: the ones along the river spring up as the water reaches them
          for (const k of Object.keys(inst)) {
            plants[k].forEach((q, i) => { const a = q.t0 < 0 ? 1 : K.spring(t - q.t0, 2.4, 0.36), w = q.t0 < 0 ? 1 : K.spring(t - q.t0, 1.9, 0.5); K.place(inst[k], i, [q.x, q.y, q.z], [q.lean, q.rot, q.lean * 0.7], [q.s * w, q.s * a, q.s * w]); });
            inst[k].instanceMatrix.needsUpdate = true;
          }
          flags.forEach((f, i) => f.pop(t, FLAG_T[i]));
          // the boat rides the same wave as the sea
          const bx = -6.9 + 0.1 * t, bz = -1.4, wv = (x, z) => 0.075 * (Math.sin(x * 1.25 + t * 1.35) * Math.cos(z * 1.05 - t * 1.1) * 0.6 + Math.sin(x * 2.7 - z * 2.2 + t * 2.3) * 0.4);
          boat.position.set(bx, wv(bx, bz) + 0.03, bz); boat.rotation.set(0.08 * Math.sin(t * 1.3), 0.5, (wv(bx + 0.3, bz) - wv(bx - 0.3, bz)) * 1.2);
          const p = cam.pos(t), a = cam.aim(t);
          K.look(camera, p, a); K.focus(camera, cam.focus(t), cam.ap(t));
          sky.position.copy(camera.position);
        },
      };
    },

    sound(k) {
      const K = globalThis.K, r = K.rng(4);
      // a soft major pad under everything, sea air, and rain once the cloud breaks
      k.music('pad', 0, T.end, { bpm: 56, gain: 0.9, chords: [['D4', 'F#4', 'A4', 'C#5'], ['G3', 'B3', 'D4', 'F#4']] });
      k.bed('room', 0, T.end, { gain: 0.6 }); k.bed('hiss', 0, T.rain, { gain: 0.5 });
      k.bed('rain', T.rain - 0.1, T.end, { gain: 0.9 });
      k.withMinor(() => {
        // vapour leaving the water: small rising glassy notes
        for (let t = 0.15; t < T.cloudA + 0.6; t += 0.22 + r() * 0.12) k.tone(t, { f: [[0, 1300 + r() * 500], [0.25, 2100 + r() * 900]], dur: 0.3, gain: 0.035, a: 0.05, pan: -0.5 + r() * 0.4, verb: 0.4 });
        // clouds folding open: paper
        [[T.cloudA, 1.2, -0.3], [T.cloudB, 0.55, 0], [T.cloudC, 1.2, 0.3]].forEach(([t, dur, pan]) => { k.play('paper', t, { dur, gain: 0.8, pan }); k.play('paper', t + dur * 0.45, { dur: dur * 0.6, gain: 0.5, pan }); });
        // the river unfolding: a run of small water notes that speeds up and falls in pitch as it reaches the sea
        for (let u = 0; u < 1; u += 0.035 + r() * 0.02) k.tone(T.river + u * T.riverDur, { f: [[0, 2300 - 900 * u + r() * 400], [0.06, 1500 - 600 * u]], dur: 0.09, gain: 0.05, a: 0.004, pan: 0.4 - 0.7 * u, verb: 0.25 });
        // trees springing up along the banks
        BANK_TREES.forEach((b, i) => k.play('pop', b.t, { gain: 0.3, f: 520 + (i * 97) % 340, pan: 0.3 - 0.04 * i }));
      });
      // the flags: pin in, paper round
      [T.flag2, T.flag3, T.flag4].forEach((t, i) => { k.play('pop', t, { gain: 0.9, f: 560 + i * 60, pan: [-0.3, 0.35, 0][i] }); k.play('swish', t + 0.12, { gain: 0.5, dur: 0.2 }); k.play('tock', t + 0.3, { gain: 0.45, f: 700 }); });
      k.play('thud', T.rain - 0.25, { gain: 0.22, f: 70, pan: 0.3 });       // the cloud breaks, far-off thunder
      k.play('whoosh', T.river - 0.1, { gain: 0.35, dur: 0.8, top: 1800, pan: 0.3 });
      k.play('success', T.meet, { gain: 0.6, f: 'A5' }); k.play('sparkle', T.meet + 0.1, { gain: 0.6 });   // the loop closes
    },
  });
}
```
 
GIT OVERRIDE (replaces the push rule above)
- Never push, never create or change remotes, never create repositories, never touch git hooks. Commit locally only. The owner will push later.


PARALLEL WORK AND SPEED (these rules win wherever they differ from the rules above)
Time matters. Split the work across subagents that run in parallel, and do not repeat slow checks more often than needed.

Roles
- You are the orchestrator: you plan, start the subagents, merge their work, run the full checks, commit, and keep GOAL.md, HANDOFF.md, lessons.md and HUONG-DAN.txt. Subagents write code and tests; they never commit and never edit those files.
- At most 3 subagents work at the same time: more builds at once slow the whole machine down. Do not start a subagent for a job that takes only a few minutes; each one costs about as much as a full agent.
- Before a batch starts, write its plan at the top of HANDOFF.md: each subagent's job, the files it owns, the check it must pass, and what it waits for (for example "after exp2"). Add the batch's experiments to every shared list yourself first (routes, home page cards, any registry), so that no subagent needs a shared file. While a batch runs, you may work on files that no subagent owns.

Files: one owner each
- The subagents share one folder and nothing locks a file: if two of them write the same file, one loses its work without any warning. Give each subagent the list of files and folders it owns; it writes only there, and no two subagents own the same file.
- These belong to you alone: package.json, package-lock.json, svelte.config.js, vite.config.ts, playwright.config.ts, lighthouserc.json, .github/, src/app.html, src/app.css, src/routes/, src/lib/kit/, src/lib/lowpoly.ts, src/lib/ui/, src/lib/core/, src/lib/world/, src/lib/models/, src/lib/logic/, src/lib/content/, docs/ (except docs/parallel/), and the working files.
- A subagent building Experiment N owns src/lib/experiments/expN/ (its own models and sounds go there too, for example src/lib/experiments/expN/models.ts; you may move shared ones into src/lib/models/ later), tests/e2e/expN*, new files tests/unit/expN-*, and docs/parallel/expN.md.
- A shared file can be lent to one subagent for one batch when only that subagent needs it, for example src/lib/models/animals.ts to the subagent of Experiment 3 while the others of the batch need no animal. Write the loan in the batch plan. Choose each batch so that its experiments need different shared model files (plants, animals, cells…), so that the models already in src/lib/models/ are finished in place rather than copied.
- When a subagent needs a change in a file it does not own (a new option in a shared component, a shared model, a package), it does not make it. It writes the request in its notes file and, if it can, works around it in its own files. You make the change between batches and tell the subagents that need it.
- Subagents never run git commands that change files or history (add, commit, checkout, switch, stash, reset, restore, clean, merge, rebase); git status and git diff are fine. They never run npm install and never change dependencies.

Notes files (so that an interrupted batch can resume)
- Each subagent keeps docs/parallel/<job>.md up to date (for example docs/parallel/exp3.md): what is done, what is left, which checks it ran and their results, its requests for shared files, the new Vietnamese texts, childish texts and doubtful facts for "FOR THE OWNER TO REVIEW", and its "how to play" section for HUONG-DAN.txt.
- After a batch, merge these notes into HANDOFF.md, lessons.md, GOAL.md and HUONG-DAN.txt, then delete them. At the start of every session, read docs/parallel/*.md if any exist: they are unfinished jobs from an interrupted batch. Resume them, with new subagents, before starting new jobs.

The brief (subagents do not see your conversation)
- Give each subagent a brief that stands on its own: its job; the files it owns; what to read (in docs/PROMPT.md: PART 1, its experiment's section in PART 2, CHECKS; its logic module in src/lib/logic/ and its texts in src/lib/content/; docs/FRAME.md); the check that proves the job is done; and the rules of this section about files, git, commands and notes. Point to files instead of pasting long text.

Commands while subagents run
- Before a batch, start one dev server in the background (note its PID and stop it when the batch ends), and make playwright.config.ts use an already running server when PW_BASE_URL is set. Subagents run only their own Vitest files and their own Playwright spec against that server, for example PW_BASE_URL=http://localhost:5173 npx playwright test tests/e2e/exp3. Several dev servers or builds of one project at the same time break Vite's caches, so subagents never start a dev server, never build, and never run npm run verify or Lighthouse.
- svelte-check checks the whole project: a subagent looks only at the errors in its own files.

Checks: as often as needed, not more
- After a small task, run the fast checks that cover it: svelte-check, the Vitest files it touches, and the Playwright spec of that experiment at one screen size. Commit when they pass.
- Run the full `npm run verify` after merging a batch (before you tick its experiments), after a change to the shared frame that several experiments use, and in Phase 4. Run Lighthouse for the home page when the home page or the shared frame changes, and for an experiment once, when it is finished.

Do not get stuck
- If a task has taken more than 90 minutes, or the same fix has failed 3 times, stop working on it: write what fails, what you tried and the error under "BLOCKED" in HANDOFF.md, add a lesson, leave its task unticked in GOAL.md, and go on with other tasks. Come back to it in Phase 4 with a fresh subagent that reads only the BLOCKED note and the code.
- If a check cannot pass on this machine for a reason outside the code (for example a number measured on a software renderer, see MACHINE), do not keep tuning the code against it: write the measured number, the renderer name and the reason under "FOR THE OWNER TO REVIEW". Such a task counts as done once that is written.

The plan from now on
- Experiment 1 and the shared frame: as soon as the frame works and Experiment 1 plays from the start to the results (its polish, review and Lighthouse numbers may still be open), write docs/FRAME.md: how an experiment plugs into the frame (its steps, tools, drop zones, models, camera shots, sounds and texts; how the clock, the event log and update(t) are wired), with Experiment 1 as the example. Change that interface only when needed, and say so in the next briefs. Until the frame works, build it yourself, and give side jobs that have their own files to subagents: Experiment 1's models and scene, its sounds, its Playwright scenarios, the PWA and deployment workflow, the home page poster.
- Experiments 2 to 8: this replaces "one at a time, in order" in Phase 3. Build them in batches of up to 3, one subagent per experiment (for example 2, 3, 4; then 5, 6, 7; then 8 together with Experiment 1's leftovers). A fresh review subagent reviews each experiment as before; the reviews of a batch may run in parallel.
- Update GOAL.md to this plan now (split tasks where needed, drop none), commit, and go on.
