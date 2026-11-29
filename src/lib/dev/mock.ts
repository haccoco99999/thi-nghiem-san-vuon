// Development only: the two interface mock-ups of the storyboard, as HTML laid over a 3D still: a laptop in
// landscape (1280 x 720) at Experiment 1's results, and a phone held upright (390 x 844) while setting up pot B.
// The texts are the real ones (TEXT.exp1 and PART 1); the layout is the plan for the shared frame of Phase 2.
import exp1 from '../content/exp1';
import { evaluate, FX } from '../logic/exp1.js';

const md: any = (exp1 as any).md, app: any = (exp1 as any).app;
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

const ICON: Record<string, string> = {
  home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11.5 12 4l9 7.5M5.5 10v9.5h5v-6h3v6h5V10" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  help: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.5v.7M12 17v.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  sound: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  pot: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M8 13h16l-2 14H10z" fill="#cf8a5c"/><path d="M7 11h18v3H7z" fill="#a8653f"/><path d="M16 11V5m0 3c-3-3-6-1-6-1s2 3 6 1m0-2c3-3 6-1 6-1s-2 3-6 1" stroke="#3f7d62" stroke-width="1.6" fill="#74a857"/></svg>',
  can: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M8 12h12v14H8z" fill="#63bfb4"/><path d="M20 16l8-6" stroke="#63bfb4" stroke-width="2.4"/><path d="M10 12a4 4 0 0 1 8 0" fill="none" stroke="#2e8f9c" stroke-width="2"/></svg>',
  gravel: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M8 13h16l-2 14H10z" fill="#cf8a5c"/><circle cx="12" cy="11" r="2.2" fill="#a3929b"/><circle cx="16.5" cy="10.5" r="2.4" fill="#857a8c"/><circle cx="21" cy="11.2" r="2" fill="#a3929b"/></svg>',
  black: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M7 7h18v20H7z" fill="#353b42"/><path d="M5 26h22v2H5z" fill="#22303c"/></svg>',
  clear: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M7 7h18v20H7z" fill="#e6f3f3" stroke="#bfae8e" stroke-width="2"/></svg>',
};
const TRAY = [['potA', 'pot'], ['potB', 'pot'], ['water', 'can'], ['gravel', 'gravel'], ['blackBin', 'black'], ['clearBin', 'clear']];

const topBar = (compact: boolean) => `
  <header class="m-top">
    <button class="m-icon" title="Về trang chủ" aria-label="Về trang chủ">${ICON.home}${compact ? '' : '<span>Về trang chủ</span>'}</button>
    <h1 class="m-title">${compact ? 'THÍ NGHIỆM 1' : esc(md.title)}</h1>
    <button class="m-icon" title="Hướng dẫn" aria-label="Hướng dẫn">${ICON.help}${compact ? '' : '<span>Hướng dẫn</span>'}</button>
    <button class="m-icon" title="Tắt âm thanh" aria-label="Tắt âm thanh" aria-pressed="true">${ICON.sound}</button>
  </header>`;
const progress = (current: number, states: string[]) => `
  <ol class="m-steps">${md.steps.map((s: string, i: number) => `<li class="m-step ${states[i]}"><span class="m-dot">${states[i] === 'done' ? '✓' : i + 1}</span><span class="m-sname">${esc(s)}</span><span class="m-state">${{ done: 'Đã xong', now: 'Đang làm', open: 'Có thể làm', locked: 'Chưa mở' }[states[i]]}</span></li>`).join('')}</ol>`;
const trayCards = (used: string[]) => TRAY.map(([k, ic]) => `<li class="m-card${used.includes(k) ? ' used' : ''}"><span class="m-ic">${ICON[ic]}</span><span>${esc(md.tray[k])}</span>${used.includes(k) ? '<span class="m-tick" aria-label="đã dùng">✓</span>' : ''}</li>`).join('');

export function laptopMock(still: string) {
  const C = md.compare, rows = ['water', 'minerals', 'air', 'light', 'temperature'];
  // Pot B lacks only fresh air and is kept in the ideal band (33 °C), so the logic gives the single cause 'air'.
  const result = evaluate({ water: true, air: false, light: true, minerals: true, temperature: 33 });
  const B: Record<string, string> = { water: C.yes, minerals: C.yes, air: C.lack, light: C.yes, temperature: '33 °C' };
  const obs = md.obs[result.key];
  return `
  <div class="mock laptop" style="width:1280px;height:720px">
    <img class="m-still" src="${still}" alt="" width="1280" height="720">
    ${topBar(false)}
    <div class="m-day"><b>${esc(md.after)}</b></div>
    <aside class="m-tray"><h2>KHAY DỤNG CỤ</h2><ul>${trayCards(['potA', 'potB', 'water', 'clearBin'])}</ul></aside>
    <aside class="m-panel">
      ${progress(3, ['done', 'done', 'done', 'now'])}
      <h2>${esc(app.compareTitle)}</h2>
      <table class="m-table"><thead><tr>${C.head.map((h: string) => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>
        ${rows.map((r) => `<tr><th scope="row">${esc(C.rows[r])}</th><td>${r === 'temperature' ? esc(C.tempA) : esc(C.yes)}</td><td class="${B[r] === C.lack ? 'lack' : ''}">${esc(B[r])}</td></tr>`).join('')}
        <tr><th scope="row">${esc(C.rows.result)}</th><td>${esc(C.healthy)}</td><td class="lack">${esc(obs.result)}</td></tr>
        <tr><th scope="row">${esc(app.heightNow)}</th><td>${FX.healthy.height} cm</td><td>${result.visual.height} cm</td></tr>
      </tbody></table>
      <section class="m-obs"><h3>${esc(app.observeTitle)}: ${esc(obs.title)}</h3><ul>
        ${['bin', 'leaf', 'stem', 'root'].map((k) => `<li><b>${esc(md.areas[k])}:</b> ${esc(obs[k].join(' '))}</li>`).join('')}</ul></section>
      <p class="m-concl">${esc(app.conclusion)}</p>
      <button class="m-btn">LÀM LẠI THÍ NGHIỆM</button>
    </aside>
  </div>`;
}

export function phoneMock(still: string) {
  return `
  <div class="mock phone" style="width:390px;height:844px">
    <img class="m-still" src="${still}" alt="" width="390" height="844">
    ${topBar(true)}
    <p class="m-compact">Bước 2/4: ${esc(md.steps[1])}</p>
    <aside class="m-strip"><h2>KHAY DỤNG CỤ</h2><ul>${trayCards(['potA', 'potB'])}</ul></aside>
    <section class="m-sheet" aria-label="Bảng thông tin">
      <button class="m-handle" aria-expanded="false"><span></span>Mở bảng thông tin</button>
      <h2>${esc(md.thermoTitle)}</h2>
      <div class="m-thermo"><button class="m-round" aria-label="Giảm nhiệt độ">−</button><output>28 °C</output><button class="m-round" aria-label="Tăng nhiệt độ">+</button></div>
      <button class="m-btn">${esc(md.startButton)}</button>
    </section>
  </div>`;
}
