// The tray pictures of Experiment 2 (flat SVG in the palette of the 3D models; decoration only: each card's text names
// its tool) and the two molecules for the copy that follows a dragged molecule.
import { roundPoly, traySvg as svg } from '$lib/ui/tray-icons';

export const ICONS: Record<string, string> = {
  // the seedling goes under the rim, which hides the round foot of its stem
  pot: svg(
    `<path d="${roundPoly([[8, 15], [24, 15], [21.8, 27], [10.2, 27]], 1.6)}" fill="#cf8a5c"/><path d="M16 13V6" stroke="#3f7d62" stroke-width="1.6"/>` +
      '<path d="M16 9C12.5 6 11.17 6.76 9.69 7.6Q9 8 9.47 8.65C10.46 10.03 11.6 11.6 16 9zM16 7C19.5 4 20.83 4.76 22.31 5.6Q23 6 22.53 6.65C21.54 8.03 20.4 9.6 16 7z" fill="#74a857"/>' +
      '<rect x="7" y="13" width="18" height="3" rx="1.3" fill="#a8653f"/>',
  ),
  // the handle and the spout go behind the can, which hides their round feet
  water: svg('<path d="M9 13a4 4 0 0 1 8 0" fill="none" stroke="#2e8f9c" stroke-width="2"/><path d="M19 17l8-6" stroke="#2e8f9c" stroke-width="2.4"/><rect x="7" y="13" width="12" height="13" rx="2.2" fill="#63bfb4"/><circle cx="28" cy="15" r="1.2" fill="#5aa9d6"/><circle cx="26.5" cy="18.5" r="1.2" fill="#5aa9d6"/>'),
  minerals: svg(
    `<path d="${roundPoly([[8, 8], [24, 8], [25, 27], [7, 27]], 1.6)}" fill="#d9c7a0"/><rect x="8" y="6" width="16" height="3" rx="1.2" fill="#cdb98f"/>` +
      `<rect x="10.5" y="14" width="11" height="7" rx="1.2" fill="#fffaf0"/><path d="${roundPoly([[10.5, 14], [21.5, 14], [21.5, 16], [10.5, 16]], [1.2, 1.2, 0, 0])}" fill="#3f7d62"/>` +
      '<circle cx="14" cy="19" r="1" fill="#d9a441"/><circle cx="17" cy="18.6" r="1" fill="#d9a441"/><circle cx="19.5" cy="19.4" r="1" fill="#d9a441"/>',
  ),
  magnifier: svg('<circle cx="13" cy="13" r="8" fill="#e6f3f3" stroke="#3e4a55" stroke-width="2.6"/><path d="M19 19l8 8" stroke="#8a5a3c" stroke-width="3.6" stroke-linecap="round"/><path d="M9.5 11a4.5 4.5 0 0 1 4-3.5" fill="none" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round"/>'),
  box: svg('<rect x="6" y="9" width="20" height="18" rx="1" fill="#e6f3f3" stroke="#8a7660" stroke-width="1.6"/><path d="M6 9l4-4h20l-4 4M26 9v18l4-4V5" fill="#d3e9ea" stroke="#8a7660" stroke-width="1.4"/><circle cx="12" cy="17" r="1.8" fill="#e9684a"/><circle cx="15" cy="17" r="1.8" fill="#e9684a"/><circle cx="20" cy="21" r="1.8" fill="#3e4a55"/>'),
  o2: svg('<circle cx="11.5" cy="16" r="6.5" fill="#e9684a" stroke="#a8432c" stroke-width="1.4"/><circle cx="20.5" cy="16" r="6.5" fill="#e9684a" stroke="#a8432c" stroke-width="1.4"/>'),
  co2: svg('<circle cx="6.5" cy="16" r="5" fill="#e9684a" stroke="#a8432c" stroke-width="1.3"/><circle cx="25.5" cy="16" r="5" fill="#e9684a" stroke="#a8432c" stroke-width="1.3"/><circle cx="16" cy="16" r="6.5" fill="#3e4a55" stroke="#22303c" stroke-width="1.3"/>'),
};
