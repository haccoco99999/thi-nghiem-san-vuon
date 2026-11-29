// The tray pictures of Experiment 2 (flat SVG in the palette of the 3D models; decoration only: each card's text names
// its tool) and the two molecules for the copy that follows a dragged molecule.
const svg = (body: string) => `<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">${body}</svg>`;

export const ICONS: Record<string, string> = {
  pot: svg('<path d="M8 15h16l-2.2 12H10.2z" fill="#cf8a5c"/><path d="M7 13h18v3H7z" fill="#a8653f"/><path d="M16 13V6" stroke="#3f7d62" stroke-width="1.6"/><path d="M16 9c-3.5-3-7-1-7-1s2.6 3.6 7 1zM16 7c3.5-3 7-1 7-1s-2.6 3.6-7 1z" fill="#74a857"/>'),
  water: svg('<path d="M7 13h12v13H7z" fill="#63bfb4"/><path d="M19 17l8-6" stroke="#2e8f9c" stroke-width="2.4" stroke-linecap="round"/><path d="M9 13a4 4 0 0 1 8 0" fill="none" stroke="#2e8f9c" stroke-width="2"/><circle cx="28" cy="15" r="1.2" fill="#5aa9d6"/><circle cx="26.5" cy="18.5" r="1.2" fill="#5aa9d6"/>'),
  minerals: svg('<path d="M8 8h16l1 19H7z" fill="#d9c7a0"/><path d="M8 6h16v3H8z" fill="#cdb98f"/><path d="M10.5 14h11v7h-11z" fill="#fffaf0"/><path d="M10.5 14h11v2h-11z" fill="#3f7d62"/><circle cx="14" cy="19" r="1" fill="#d9a441"/><circle cx="17" cy="18.6" r="1" fill="#d9a441"/><circle cx="19.5" cy="19.4" r="1" fill="#d9a441"/>'),
  magnifier: svg('<circle cx="13" cy="13" r="8" fill="#e6f3f3" stroke="#3e4a55" stroke-width="2.6"/><path d="M19 19l8 8" stroke="#8a5a3c" stroke-width="3.6" stroke-linecap="round"/><path d="M9.5 11a4.5 4.5 0 0 1 4-3.5" fill="none" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round"/>'),
  box: svg('<path d="M6 9h20v18H6z" fill="#e6f3f3" stroke="#8a7660" stroke-width="1.6"/><path d="M6 9l4-4h20l-4 4M26 9v18l4-4V5" fill="#d3e9ea" stroke="#8a7660" stroke-width="1.4" stroke-linejoin="round"/><circle cx="12" cy="17" r="1.8" fill="#e9684a"/><circle cx="15" cy="17" r="1.8" fill="#e9684a"/><circle cx="20" cy="21" r="1.8" fill="#3e4a55"/>'),
  o2: svg('<circle cx="11.5" cy="16" r="6.5" fill="#e9684a" stroke="#a8432c" stroke-width="1.4"/><circle cx="20.5" cy="16" r="6.5" fill="#e9684a" stroke="#a8432c" stroke-width="1.4"/>'),
  co2: svg('<circle cx="6.5" cy="16" r="5" fill="#e9684a" stroke="#a8432c" stroke-width="1.3"/><circle cx="25.5" cy="16" r="5" fill="#e9684a" stroke="#a8432c" stroke-width="1.3"/><circle cx="16" cy="16" r="6.5" fill="#3e4a55" stroke="#22303c" stroke-width="1.3"/>'),
};
