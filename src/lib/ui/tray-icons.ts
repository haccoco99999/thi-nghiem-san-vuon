// Small flat pictures for the tray cards, in the palette of the 3D models (decoration: the card's text names the
// tool). An experiment names the picture of each card, or gives its own picture as an SVG string (kept in its own
// folder, drawn with traySvg); an unknown name gets the plain paper square. The shapes are soft, like cut paper with
// its corners trimmed: every line ends and turns round, and filled corners are rounded (roundPoly, or rx on a rect).

/** A tray picture: a 32 x 32 <svg> whose strokes all end and turn round (inherited by every shape inside it). */
export const traySvg = (body: string) =>
  `<svg viewBox="0 0 32 32" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;

type Pt = readonly [number, number];
const num = (v: number) => String(+v.toFixed(2));

/** The d of a polygon with its corners rounded off: each corner is cut back by its r along both of its sides (at most
 *  half a side) and bridged by a curve that has the corner as its control point. r is one radius for every corner, or
 *  one per point (0 keeps that corner sharp). */
export function roundPoly(points: readonly Pt[], r: number | readonly number[]): string {
  const n = points.length;
  const toward = ([x, y]: Pt, [x2, y2]: Pt, ri: number) => {
    const len = Math.hypot(x2 - x, y2 - y), t = Math.min(ri, len / 2) / len;
    return `${num(x + (x2 - x) * t)} ${num(y + (y2 - y) * t)}`;
  };
  return points.map((p, i) => {
    const ri = typeof r === 'number' ? r : r[i];
    const at = `${num(p[0])} ${num(p[1])}`;
    if (!ri) return `${i ? 'L' : 'M'}${at}`;
    return `${i ? 'L' : 'M'}${toward(p, points[(i + n - 1) % n], ri)}Q${at} ${toward(p, points[(i + 1) % n], ri)}`;
  }).join('') + 'Z';
}

/** the clay pot's body (a trapezoid, its corners rounded) */
const POT = `<path d="${roundPoly([[8, 13], [24, 13], [22, 27], [10, 27]], 1.6)}" fill="#cf8a5c"/>`;

export const TRAY_ICONS: Record<string, string> = {
  // the seedling goes under the rim, so the rim hides the round foot of its stem
  pot: traySvg(POT + '<path d="M16 11V5m0 3c-3-3-6-1-6-1s2 3 6 1m0-2c3-3 6-1 6-1s-2 3-6 1" stroke="#3f7d62" stroke-width="1.6" fill="#74a857"/><rect x="7" y="11" width="18" height="3" rx="1.3" fill="#a8653f"/>'),
  // the handle and the spout go behind the body, which hides their round feet
  can: traySvg('<path d="M10 12a4 4 0 0 1 8 0" fill="none" stroke="#2e8f9c" stroke-width="2"/><path d="M20 16l8-6" stroke="#63bfb4" stroke-width="2.4"/><rect x="8" y="12" width="12" height="14" rx="2.2" fill="#63bfb4"/>'),
  gravel: traySvg(POT + '<circle cx="12" cy="11" r="2.2" fill="#a3929b"/><circle cx="16.5" cy="10.5" r="2.4" fill="#857a8c"/><circle cx="21" cy="11.2" r="2" fill="#a3929b"/>'),
  black: traySvg('<rect x="7" y="7" width="18" height="20" rx="2" fill="#353b42"/><rect x="5" y="26" width="22" height="2" rx="1" fill="#22303c"/>'),
  clear: traySvg('<rect x="7" y="7" width="18" height="20" rx="2.2" fill="#e6f3f3" stroke="#bfae8e" stroke-width="2"/>'),
  // the crease ends under the edge, drawn last
  paper: traySvg('<rect x="7" y="6" width="18" height="20" rx="2" fill="#fffaf0"/><path d="M8.2 7.3l15.6 17.4" stroke="#ecd3a0" stroke-width="1.5"/><rect x="7" y="6" width="18" height="20" rx="2" fill="none" stroke="#8a7660" stroke-width="1.5"/>'),
};

export const trayIcon = (name: string) => (name.startsWith('<svg') ? name : (TRAY_ICONS[name] ?? TRAY_ICONS.paper));
