// Experiment 5's tray icons: flat shapes in the palette of the models (no emoji).
import { traySvg as svg } from '$lib/ui/tray-icons';

const stick = (tip: string) =>
  svg('<path d="M5 27L22 10" stroke="#a8653f" stroke-width="2.6" stroke-linecap="round"/>' +
    '<ellipse cx="24" cy="8" rx="4" ry="3.2" transform="rotate(-45 24 8)" fill="#f7f2ea" stroke="#8a7660" stroke-width="1.1"/>' + tip);

export const ICONS: Record<string, string> = {
  // the tomato flower from the front: five yellow petals, the green calyx between them (slim sepals with soft tips)
  // and the cone of anthers
  flower: svg(
    [0, 72, 144, 216, 288].map((a) => `<path d="M16 16C13.4 12 13 7.4 15.2 4.3Q16 3.2 16.8 4.3C19 7.4 18.6 12 16 16z" transform="rotate(${a + 36} 16 16)" fill="#4f8a55"/>`).join('') +
    [0, 72, 144, 216, 288].map((a) => `<path d="M16 16c-4-3-5-9-1.5-12.6q1.5-.9 3 0C21 7 20 13 16 16z" transform="rotate(${a} 16 16)" fill="#f2c84b" stroke="#c99a26" stroke-width=".9"/>`).join('') +
    '<circle cx="16" cy="16" r="4.2" fill="#e8a93a" stroke="#a86e1c" stroke-width="1"/><circle cx="16" cy="16" r="1.4" fill="#d9e06a"/>',
  ),
  // the magnifier
  lens: svg(
    '<circle cx="13" cy="13" r="7.5" fill="#d8eef8" stroke="#3e4a55" stroke-width="2.4"/>' +
    '<path d="M18.5 18.5l8 8" stroke="#8a5a3c" stroke-width="3.6" stroke-linecap="round"/><path d="M9.5 11a4 4 0 0 1 3-2.6" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round"/>',
  ),
  // the male cell (tế bào sinh dục đực): a light blue dot with a darker core
  male: svg('<circle cx="16" cy="16" r="9" fill="#9fd4f2" stroke="#2f6f96" stroke-width="2"/><circle cx="16" cy="16" r="3.6" fill="#4f9cc9"/>'),
  // the pollen stick: a thin wooden stick with a cotton tip
  stick: stick(''),
  // the same, its tip yellow with pollen
  stickLoaded: stick(
    '<circle cx="23" cy="7.4" r="1.3" fill="#e8a93a"/><circle cx="25.6" cy="8.6" r="1.2" fill="#e8a93a"/><circle cx="24.2" cy="10" r="1.1" fill="#f0b43c"/><circle cx="21.8" cy="9.4" r="1" fill="#f0b43c"/><circle cx="26" cy="6" r="1" fill="#e8a93a"/>',
  ),
};
