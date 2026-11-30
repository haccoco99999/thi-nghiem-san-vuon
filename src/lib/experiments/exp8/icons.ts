// Experiment 8's tray icons: flat shapes in the palette of the models (no emoji).
import { roundPoly, traySvg as svg } from '$lib/ui/tray-icons';

/** a pig seen from the side, facing right: pink body, snout, ear, curly tail; the sow shows a row of teats */
const pig = (skin: string, dark: string, sow: boolean) =>
  svg(
    `<ellipse cx="14" cy="17" rx="10" ry="6.6" fill="${skin}" stroke="#7a4a46" stroke-width="1.2"/>` +
    `<circle cx="23.5" cy="14.5" r="4.6" fill="${skin}" stroke="#7a4a46" stroke-width="1.2"/>` +
    `<rect x="26.5" y="13.2" width="3.6" height="4" rx="1.4" fill="${dark}" stroke="#7a4a46" stroke-width="1"/>` +
    `<path d="${roundPoly([[21, 10.6], [23.6, 7.2], [25.6, 11.4]], 0.7)}" fill="${dark}" stroke="#7a4a46" stroke-width="1"/>` +
    '<circle cx="24.6" cy="13.4" r="0.9" fill="#2e2624"/>' +
    `<path d="M8 22v4M12 22.6v3.4M17 22.6v3.4M21 22v4" stroke="${dark}" stroke-width="2.4" stroke-linecap="round"/>` +
    '<path d="M4.4 15.5c-2-.6-2.4-3 -.6-3.4 1.6-.3 1.6 1.8.2 1.9" stroke="#7a4a46" stroke-width="1.1" fill="none" stroke-linecap="round"/>' +
    (sow ? '<g fill="#c9787a"><circle cx="10" cy="22.4" r="0.8"/><circle cx="13" cy="22.8" r="0.8"/><circle cx="16" cy="22.8" r="0.8"/><circle cx="19" cy="22.4" r="0.8"/></g>' : ''),
  );
/** a small sperm (head, tail) */
const sperm = (x: number, y: number) =>
  `<ellipse cx="${x}" cy="${y}" rx="2.2" ry="1.5" fill="#cfe3f2" stroke="#4d6a80" stroke-width="0.9"/>` +
  `<path d="M${x - 2} ${y}q-2 -1.6 -4 0t-4 0" stroke="#4d6a80" stroke-width="0.9" fill="none"/>`;
/** an egg cell with its nucleus */
const egg = (x: number, y: number, r: number, fill = '#f6d6c8') =>
  `<circle cx="${x}" cy="${y}" r="${r + 1.4}" fill="#fbeee6" stroke="#c9a7a0" stroke-width="0.8"/>` +
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="#b8867c" stroke-width="1"/>` +
  `<circle cx="${x + r * 0.25}" cy="${y - r * 0.3}" r="${r * 0.3}" fill="#e8a6a0"/>`;

export const ICONS: Record<string, string> = {
  male: pig('#e9ad9e', '#c98a80', false),
  female: pig('#f1b9a8', '#d98f86', true),
  // a magnifier
  lens: svg(
    '<circle cx="13" cy="13" r="7.5" fill="#d8eef8" stroke="#3e4a55" stroke-width="2.4"/>' +
    '<path d="M18.5 18.5l8 8" stroke="#8a5a3c" stroke-width="3.6" stroke-linecap="round"/><path d="M9.5 11a4 4 0 0 1 3-2.6" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round"/>',
  ),
  // the sperm and the egg (their drags over the 3D view)
  sperm: svg(sperm(20, 11) + sperm(22, 21)),
  egg: svg(egg(16, 16, 8)),
  // the eight stages of the sorting (card i is md.sort.cards[i])
  card0: svg(sperm(10.6, 10) + sperm(10.6, 21) + egg(22, 16, 5)),
  // round-capped dashes 2 long (.6 + the caps), and 16 of them fill the ring (2π × 9.8 ≈ 16 × 3.85) with no odd one
  card1: svg(egg(18, 16, 7) + sperm(10.6, 16) + '<circle cx="18" cy="16" r="9.8" fill="none" stroke="#f3c94f" stroke-width="1.4" stroke-dasharray=".6 3.25"/>'),
  card2: svg(egg(16, 16, 8, '#f8e2c9') + '<circle cx="16" cy="16" r="10.6" fill="none" stroke="#f3c94f" stroke-width="1.6"/>'),
  card3: svg(
    '<circle cx="16" cy="16" r="10" fill="#fbeee6" stroke="#c9a7a0" stroke-width="0.9"/>' +
    '<path d="M21 9a8 8 0 1 0 1 11" stroke="#e7a99a" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="20.5" cy="9.5" r="3.6" fill="#f2c3b6" stroke="#b8867c" stroke-width="0.9"/>',
  ),
  card4: svg(
    '<circle cx="16" cy="16" r="12" fill="#f8d3db" stroke="#d88c9c" stroke-width="1.1"/>' +
    '<ellipse cx="15" cy="17.5" rx="6.5" ry="4.2" fill="#f2b8a8" stroke="#b8867c" stroke-width="0.9"/><circle cx="21" cy="14.5" r="3.4" fill="#f2b8a8" stroke="#b8867c" stroke-width="0.9"/>' +
    '<path d="M12 21v2.5M17 21v2.5" stroke="#d98f86" stroke-width="1.6" stroke-linecap="round"/>',
  ),
  card5: svg(
    '<ellipse cx="14" cy="19" rx="8" ry="5.2" fill="#f4c2b4" stroke="#7a4a46" stroke-width="1.1"/><circle cx="22.5" cy="16.5" r="4.4" fill="#f4c2b4" stroke="#7a4a46" stroke-width="1.1"/>' +
    '<circle cx="23.6" cy="15.6" r="0.8" fill="#2e2624"/><rect x="25.6" y="16" width="2.6" height="3" rx="1" fill="#d98f86"/>' +
    '<path d="M9 23.5v3M13 24v2.6M17 24v2.6" stroke="#d98f86" stroke-width="2" stroke-linecap="round"/>',
  ),
  card6: svg(
    '<ellipse cx="9" cy="22" rx="4.6" ry="3" fill="#f4c2b4" stroke="#7a4a46" stroke-width="0.9"/><circle cx="13.6" cy="20.6" r="2.4" fill="#f4c2b4" stroke="#7a4a46" stroke-width="0.9"/>' +
    '<ellipse cx="20" cy="16" rx="6.4" ry="4.2" fill="#f1b9a8" stroke="#7a4a46" stroke-width="1"/><circle cx="26.4" cy="14" r="3.3" fill="#f1b9a8" stroke="#7a4a46" stroke-width="1"/>' +
    '<path d="M4 9h7m-2-2l2 2-2 2" stroke="#3f7d62" stroke-width="1.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  ),
  card7: pig('#f1b9a8', '#d98f86', false),
};
