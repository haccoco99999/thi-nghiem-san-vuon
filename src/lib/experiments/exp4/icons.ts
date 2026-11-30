// Experiment 4's tray icons and the molecules' drag copies: flat shapes in the palette of the models (no emoji).
import { roundPoly, traySvg as svg } from '$lib/ui/tray-icons';

export const ICONS: Record<string, string> = {
  // the white lab rat, side-on: body, head, pink ear, nose, tail and eye
  mouse: svg(
    '<path d="M5 22c0-5 4-9 10-9 4 0 7 2 9 4l4 2c1 .5 1 1.6 0 2l-3 1H7c-1.2 0-2-.6-2-1z" fill="#f4f1ea" stroke="#8a7660" stroke-width="1.2"/>' +
    '<circle cx="21" cy="13.5" r="2.6" fill="#f0b8b8" stroke="#8a7660" stroke-width="1"/>' +
    '<circle cx="28.4" cy="20.6" r="1.2" fill="#e58f9a"/><circle cx="24" cy="18" r="1" fill="#7a2230"/>' +
    '<path d="M5.5 21c-2 1-3 3-1 5" fill="none" stroke="#e58f9a" stroke-width="1.6" stroke-linecap="round"/>',
  ),
  // a shallow tray of grain
  food: svg(
    `<path d="${roundPoly([[4, 17], [28, 17], [25.5, 24], [6.5, 24]], 1.4)}" fill="#cf8a5c" stroke="#8a5a3c" stroke-width="1.2"/>` +
    '<path d="M7 17c2-3 4-3 6-2s4-2 6-1 4-1 6 3z" fill="#d9a441"/>' +
    '<circle cx="10" cy="15.6" r="1" fill="#b07d2c"/><circle cx="15" cy="14.6" r="1" fill="#b07d2c"/><circle cx="20" cy="15.2" r="1" fill="#b07d2c"/>',
  ),
  // a bowl of water (its far rim arches a little, so the rim meets the sides without a corner)
  water: svg(
    '<path d="M5 16c0 6 5 10 11 10s11-4 11-10c0-1.6-22-1.6-22 0z" fill="#e7e1d6" stroke="#8a7660" stroke-width="1.2"/>' +
    '<ellipse cx="16" cy="16" rx="10" ry="2.6" fill="#5aa9d6"/><path d="M11 15.6q2-1 4 0" stroke="#d8eef8" stroke-width="1" fill="none"/>',
  ),
  // a magnifier
  magnifier: svg(
    '<circle cx="13" cy="13" r="7.5" fill="#d8eef8" stroke="#3e4a55" stroke-width="2.4"/>' +
    '<path d="M18.5 18.5l8 8" stroke="#8a5a3c" stroke-width="3.6" stroke-linecap="round"/><path d="M9.5 11a4 4 0 0 1 3-2.6" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round"/>',
  ),
};

/** O₂: two red atoms; CO₂: a dark atom between two red ones (the colours of the 3D molecules) */
export const MOL_ICONS: Record<'O2' | 'CO2', string> = {
  O2: svg('<circle cx="12" cy="16" r="6" fill="#e9684a" stroke="#9c3a24" stroke-width="1.2"/><circle cx="20" cy="16" r="6" fill="#e9684a" stroke="#9c3a24" stroke-width="1.2"/>'),
  CO2: svg('<circle cx="8" cy="16" r="5" fill="#e9684a" stroke="#9c3a24" stroke-width="1.2"/><circle cx="24" cy="16" r="5" fill="#e9684a" stroke="#9c3a24" stroke-width="1.2"/><circle cx="16" cy="16" r="6" fill="#3e4a55" stroke="#1f272e" stroke-width="1.2"/>'),
};
