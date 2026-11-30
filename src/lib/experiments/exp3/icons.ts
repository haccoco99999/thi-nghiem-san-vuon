// Experiment 3's tray pictures, drawn in the palette of its 3D models (the cards' text names each thing; these are
// decoration). They replace the emoji of TEXT.exp3.app.icons, which the site never shows (no emoji anywhere).
import { roundPoly, traySvg as svg } from '$lib/ui/tray-icons';

/** a cage: its frame (green for cage 1, orange for cage 2), clear walls and bedding; the frame goes on last, over the
 *  ends of the bedding and the bars */
const cage = (frame: string, n: string) =>
  svg(
    `<rect x="5" y="10" width="22" height="17" rx="2.6" fill="#e6f3f3"/>` +
      `<path d="M6 23.5h20v2.4H6z" fill="#e8d2a2"/>` +
      `<path d="M11 10v17M21 10v17" stroke="${frame}" stroke-width="1.2" opacity=".7"/>` +
      `<rect x="5" y="10" width="22" height="17" rx="2.6" fill="none" stroke="${frame}" stroke-width="2.2"/>` +
      `<text x="16" y="20.5" font-family="Be Vietnam Pro, system-ui, sans-serif" font-size="9" font-weight="800" fill="#22303c" text-anchor="middle">${n}</text>`,
  );
/** a chick facing right, with its letter */
const chick = (letter: string) =>
  svg(
    `<ellipse cx="14" cy="20" rx="8.5" ry="7" fill="#f4cf4e"/>` +
      `<circle cx="20.5" cy="12" r="5.2" fill="#f4cf4e"/>` +
      `<path d="${roundPoly([[25.2, 11.2], [29.2, 12.5], [25.2, 13.9]], 0.6)}" fill="#e8913a"/>` +
      `<circle cx="22" cy="11" r="1.1" fill="#22303c"/>` +
      `<path d="M9 19c3 3 7 3 9 0" fill="none" stroke="#d9a92e" stroke-width="1.4" stroke-linecap="round"/>` +
      `<path d="M12 27v3M16 27v3" stroke="#e8913a" stroke-width="1.4" stroke-linecap="round"/>` +
      `<text x="6.5" y="12" font-family="Be Vietnam Pro, system-ui, sans-serif" font-size="9" font-weight="800" fill="#22303c" text-anchor="middle">${letter}</text>`,
  );

export const ICONS: Record<string, string> = {

  cage1: cage('#3f7d62', '1'),
  cage2: cage('#e08a4f', '2'),
  chickA: chick('A'),
  chickB: chick('B'),
  // the knob reaches down behind the lid; the round-capped dashes are as long as they were (2) with gaps of 2
  lid: svg(`<rect x="12" y="9" width="8" height="5" rx="1.4" fill="#22303c"/><rect x="3" y="13" width="26" height="5" rx="1.6" fill="#e08a4f"/><path d="M5.7 22h20.6" stroke="#8a7660" stroke-width="1.4" stroke-dasharray=".6 3.4"/>`),
  food: svg(
    `<path d="${roundPoly([[4, 18], [28, 18], [26, 25], [6, 25]], 1.6)}" fill="#d6a24a"/>` +
      `<circle cx="10" cy="17" r="2.2" fill="#e7c98a"/><circle cx="14.5" cy="16.2" r="2.2" fill="#c9a465"/><circle cx="19" cy="17" r="2.2" fill="#e7c98a"/><circle cx="23" cy="16.6" r="2" fill="#c9a465"/><circle cx="16.8" cy="14" r="1.8" fill="#e7c98a"/>`,
  ),
  // a bowl whose far rim arches a little (no corners where the rim meets the sides) and a drop with a soft tip
  water: svg(`<path d="M4 15c0 7 5 11 12 11s12-4 12-11c0-1.6-24-1.6-24 0z" fill="#9aa6ad"/><ellipse cx="16" cy="15.5" rx="10.5" ry="3" fill="#5fb3d0"/><path d="M16.46 4.65C18.5 7.5 19.5 9.2 19.5 10.6a3.5 3.5 0 0 1-7 0C12.5 9.2 13.5 7.5 15.54 4.65Q16 4 16.46 4.65z" fill="#5fb3d0"/>`),
  lamp: svg(
    `<rect x="7" y="25.6" width="10" height="2.4" rx="1.2" fill="#22303c"/><path d="M12 26V10l7-4" fill="none" stroke="#8b98a3" stroke-width="1.8"/>` +
      `<path d="${roundPoly([[16, 4.5], [25.5, 3.5], [27, 13]], 1.2)}" fill="#e8913a"/><circle cx="24.6" cy="11.4" r="2.6" fill="#ffe28a"/>` +
      // the rays end inside the picture (a round cap reaching past 32 is cut off)
      `<path d="M27 15l2.5 2.5M24 16l.6 3.4M29.3 12.4l1.6.3" stroke="#e8b923" stroke-width="1.4"/>`,
  ),
};

/** the five factors of the "Hoàn thành" tab, in the order of md.done.items: food, water, air, light, temperature */
export const FACTOR_ICONS: string[] = [
  ICONS.food,
  svg(`<path d="M16.66 3.88C20.5 9 23.5 13 23.5 17a7.5 7.5 0 0 1-15 0C8.5 13 11.5 9 15.34 3.88Q16 3 16.66 3.88z" fill="#5fb3d0"/><path d="M12.5 18a3.5 3.5 0 0 0 3.5 3.5" fill="none" stroke="#e6f3f3" stroke-width="1.8" stroke-linecap="round"/>`),
  svg(`<path d="M4 11h15a3.5 3.5 0 1 0-3.5-3.5M4 17h21a3.5 3.5 0 1 1-3.5 3.5M4 23h11" fill="none" stroke="#5f8fa8" stroke-width="2.4" stroke-linecap="round"/>`),
  svg(`<circle cx="16" cy="16" r="6.5" fill="#f4cf4e"/><path d="M16 3v4M16 25v4M3 16h4M25 16h4M6.8 6.8l2.8 2.8M22.4 22.4l2.8 2.8M6.8 25.2l2.8-2.8M22.4 9.6l2.8-2.8" stroke="#e8913a" stroke-width="2.2" stroke-linecap="round"/>`),
  svg(`<path d="M13 5a3 3 0 0 1 6 0v13.5a6 6 0 1 1-6 0z" fill="#fffaf0" stroke="#22303c" stroke-width="1.8"/><path d="M16 12v10" stroke="#e0604a" stroke-width="2.6" stroke-linecap="round"/><circle cx="16" cy="23.5" r="3.4" fill="#e0604a"/>`),
];
