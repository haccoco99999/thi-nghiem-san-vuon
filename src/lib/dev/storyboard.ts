// Development only. Renders the storyboard panels with the STAGE kit, one after another on one canvas, and copies each
// still into an <img>. Never imported by production code.
// Query options while iterating: ?samples=4 (faster, noisier) and ?only=0,3,4,ui (panel 0 = the garden, 1..24 = the
// experiment panels in order, ui = the two interface panels). ?poster=1 renders only the home page posters (landscape
// and portrait, framed by homeShot) for tools/poster.mjs.
import '@fontsource/oswald/700.css';
import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/700.css';
import { loadKits } from '../kit';
import { createGardenStyle, GARDEN_SHOT } from '../world/garden';
import { homeShot, POSTER } from '../world/home-shot';
import { createModels } from '../models';
import { PANELS, localShot, spotGroup, type Panel, type ShotSpec } from './scenes';
import { laptopMock, phoneMock } from './mock';
import { ASSUMED, HARD_MODELS, NEW_TEXTS } from './storyboard-lists';
import { CHILDISH, DOUBTFUL_FACTS } from './review-lists';

const esc = (s: string) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const W = 960, H = 540;

export async function run(host: HTMLElement, say: (s: string) => void) {
  const q = new URLSearchParams(location.search);
  const samples = Math.max(1, Number(q.get('samples')) || 16);
  const only = q.get('only')?.split(',');
  const want = (id: string) => !only || only.includes(id);
  say('Đang tải ba.js và bộ kit…');
  const kits = await loadKits();
  await Promise.all(['700 150px "Oswald"', '400 16px "Be Vietnam Pro"', '700 16px "Be Vietnam Pro"'].map((f) => document.fonts.load(f, 'AaĐđƯưằữộợ').catch(() => null)));
  if (q.get('poster')) {
    const out: Record<string, string> = {};
    for (const [id, { w, h }] of Object.entries(POSTER)) {
      say(`Áp phích ${id}`);
      const c = document.createElement('canvas'), st: any = createGardenStyle(kits);
      const P = await kits.K.run(c, st, { width: w, height: h, samples });
      P.R.grain = 0; // grain only costs bytes in a still that sits behind the cards
      P.R.vignette = 0; // a flat backdrop, so the poster's edges melt into the page background (BACKDROP)
      st.handles.view.shot = homeShot(w / h);
      P.seek(0, samples);
      out[id] = c.toDataURL('image/png');
      const im = document.createElement('img'); im.src = out[id]; im.width = w / 4; im.height = h / 4; im.alt = id; host.appendChild(im);
      P.renderer.dispose(); P.renderer.forceContextLoss();
      await new Promise((r) => setTimeout(r, 0));
    }
    (window as any).__posters = out;
    say('xong');
    (window as any).__storyboardDone = true;
    return;
  }
  const canvas = document.createElement('canvas');
  const style: any = createGardenStyle(kits);
  const S = await kits.K.run(canvas, style, { width: W, height: H, samples });
  const m = createModels(kits);
  const extras = style.handles.extras;
  const grid = document.createElement('div'); grid.className = 'grid'; host.appendChild(grid);
  const yieldNow = () => new Promise((r) => setTimeout(r, 0));

  const show = (n: number, build?: (m: any) => any) => {
    // inside an experiment its own garden flag folds away (it would stand between the camera and the table)
    style.handles.flags.forEach((f: any) => (f.group.visible = n === 0));
    for (const c of [...extras.children]) { extras.remove(c); c.traverse((o: any) => o.geometry?.dispose?.()); }
    if (build) { const g = spotGroup(m, n); g.add(build(m)); extras.add(g); }
  };
  const frames: any[] = ((window as any).__frames = []);
  const still = (shot: any, id = '') => {
    style.handles.view.shot = shot; S.seek(0, samples);
    if (id) frames.push({ id, ...framing() });
    return canvas.toDataURL('image/png');
  };
  // where the panel's content lands on screen (NDC -1..1, y up): catches clipped or tiny subjects
  const framing = () => {
    const T = kits.THREE, box = new T.Box3(), v = new T.Vector3();
    let x0 = 9, x1 = -9, y0 = 9, y1 = -9, near = 0;
    S.camera.updateMatrixWorld();
    extras.traverse((o: any) => {
      if (!o.isMesh || !o.geometry || !o.visible) return;
      o.geometry.computeBoundingBox(); box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
      for (let k = 0; k < 8; k++) {
        v.set(k & 1 ? box.max.x : box.min.x, k & 2 ? box.max.y : box.min.y, k & 4 ? box.max.z : box.min.z).project(S.camera);
        if (v.z > 1) { near++; continue; }
        x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y);
      }
    });
    const r = (n: number) => Math.round(n * 100) / 100;
    return { x0: r(x0), x1: r(x1), y0: r(y0), y1: r(y1), near };
  };
  const figure = (html: string, caption: string, cls = '') => {
    const fig = document.createElement('figure'); if (cls) fig.className = cls;
    fig.innerHTML = `${html}<figcaption>${caption}</figcaption>`; grid.appendChild(fig);
  };
  const img = (src: string, alt: string) => `<img src="${src}" alt="${esc(alt)}" width="${W}" height="${H}">`;
  const caption = (i: number, p: Panel) => `<b>${i}. Thí nghiệm ${p.n} · ${esc(p.step)}</b>
    <dl><dt>Did</dt><dd>${esc(p.did)}</dd><dt>Moves</dt><dd>${esc(p.moves)}</dd><dt>Camera</dt><dd>${esc(p.camera)}</dd><dt>Sounds</dt><dd>${esc(p.sounds)}</dd></dl>`;

  if (want('0')) {
    say('Bảng 0');
    show(0);
    figure(img(still(GARDEN_SHOT), 'Toàn khu vườn với 8 lá cờ'), `<b>0. Toàn khu vườn</b><dl><dt>Shows</dt><dd>The whole garden from above; 8 paper flags (number and short name), each planted at its experiment's lab table.</dd><dt>Camera</dt><dd>High, long lens; opening an experiment cranes down to its table.</dd><dt>Sounds</dt><dd>Quiet garden bed (air, room); flags pop and swish in when the page opens.</dd></dl>`);
    await yieldNow();
  }
  for (let i = 0; i < PANELS.length; i++) {
    const p = PANELS[i];
    if (!want(String(i + 1))) continue;
    say(`Bảng ${i + 1}/${PANELS.length}`);
    try {
      show(p.n, p.build);
      figure(img(still(localShot(p.n, p.shot), String(i + 1)), `Thí nghiệm ${p.n}: ${p.step}`), caption(i + 1, p));
    } catch (e: any) {
      console.error(`panel ${i + 1}:`, e?.stack ?? e);
      figure(`<pre class="err">${esc(String(e?.stack ?? e))}</pre>`, caption(i + 1, p));
    }
    await yieldNow();
  }

  if (want('ui')) {
    say('Giao diện');
    // laptop, landscape: the results of Experiment 1 between the tray (left) and the side panel (right)
    const res = PANELS[2];
    show(1, res.build);
    const lap: ShotSpec = { ...res.shot, dist: res.shot.dist * 1.6, shift: [-0.0625, 0.02] };
    figure(laptopMock(still(localShot(1, lap))), `<b>Giao diện 1: máy tính, màn hình ngang (1280 × 720)</b><dl><dt>Shows</dt><dd>Top bar (Về trang chủ, title, Hướng dẫn, sound); tool tray "KHAY DỤNG CỤ" on the left with ✓ on used tools; side panel on the right with the progress list (state in words), the comparison table, what pot B shows and the conclusion; the big caption "14 NGÀY SAU"; the reset button. The shot is shifted so the pots stay centred in the free space between tray and panel.</dd></dl>`, 'wide');
    await yieldNow();
    // phone, upright: setting up pot B; the 3D view fills the top, the tray is a strip, the panel is a bottom sheet
    const set = PANELS[0];
    show(1, set.build);
    const ph: ShotSpec = { ...set.shot, dist: set.shot.dist * 1.75, shift: [0, 0] };
    const crop = await cropCentre(still(localShot(1, ph)), 390 / 488);
    figure(phoneMock(crop), `<b>Giao diện 2: điện thoại cầm dọc (390 × 844)</b><dl><dt>Shows</dt><dd>3D view in the top 58%, framed to keep both pots whole; compact progress line "Bước 2/4: …" (opens the full list); the tray as a horizontal strip that scrolls with a finger; the side panel as a bottom sheet (closed: the current task and the main button; "Mở bảng thông tin" opens it, Escape closes it).</dd></dl>`, 'wide');
    show(0);
  }

  lists(host);
  say('xong');
  (window as any).__storyboardDone = true;
}

/** the centre of a landscape still, cut to the given aspect (width / height) */
async function cropCentre(src: string, aspect: number) {
  const im = new Image(); im.src = src; await im.decode();
  const h = im.height, w = Math.round(h * aspect), c = document.createElement('canvas');
  c.width = w; c.height = h; c.getContext('2d')!.drawImage(im, (im.width - w) / 2, 0, w, h, 0, 0, w, h);
  return c.toDataURL('image/png');
}

function lists(host: HTMLElement) {
  const sec = document.createElement('section'); sec.className = 'lists';
  const ul = (a: string[]) => `<ul>${a.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>`;
  const table = (head: string[], rows: string[][]) =>
    `<table><thead><tr>${head.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  sec.innerHTML = `
    <h2>Facts I had to assume</h2>${ul(ASSUMED)}
    <h2>Models that are hard to draw, and the plan</h2>${table(['Model', 'Plan'], HARD_MODELS.map((h) => [h.model, h.plan]))}
    <h2>Texts that sound too childish (AUDIENCE: students of about 11 to 18)</h2>${table(['Exp', 'Key', 'Current', 'Suggested'], CHILDISH.map((c) => [c.exp ? String(c.exp) : 'shared', c.key, c.text, c.suggestion]))}
    <h2>Facts in the texts that look doubtful</h2>${table(['Exp', 'Key', 'Text', 'Note'], DOUBTFUL_FACTS.map((c) => [String(c.exp), c.key, c.text, c.note]))}
    <h2>New Vietnamese texts this version needs</h2>${table(['Where', 'Text'], NEW_TEXTS.map((t) => [t.where, t.text]))}`;
  host.appendChild(sec);
}
