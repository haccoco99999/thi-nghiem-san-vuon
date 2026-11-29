// Experiment 6's tray icons: flat shapes in the palette of the models (no emoji). The four samples, the four pots
// (with their numbers), the magnifier, and the cards HẠT, RỄ, THÂN, LÁ (a paper tag with the part drawn on it).
const svg = (body: string) => `<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">${body}</svg>`;

const SEED = '<ellipse cx="16" cy="17" rx="7.5" ry="5.5" fill="#8bb04a" stroke="#5d7a2c" stroke-width="1.2"/><path d="M12 15.5q4-2.5 8 0" stroke="#d9e8b0" stroke-width="1.3" fill="none" stroke-linecap="round"/>';
const ROOT = '<path d="M4 18c2-5 8-7 14-6 5 1 9 3 10 5-1 3-6 5-12 5-6 0-10-1-12-4z" fill="#b45a6c" stroke="#7e3446" stroke-width="1.2"/><path d="M27 17l3 1" stroke="#7e3446" stroke-width="1.2" stroke-linecap="round"/><path d="M10 15l1 1M16 13.5l1 1M21 15l1 1" stroke="#7e3446" stroke-width="1.1" stroke-linecap="round"/>';
const TUBER = '<path d="M5 17c0-5 5-8 11-8s11 3 11 8-5 7-11 7S5 22 5 17z" fill="#d1ad73" stroke="#8a6a45" stroke-width="1.2"/><circle cx="11" cy="15" r="1.2" fill="#8a6a45"/><circle cx="19" cy="13" r="1.2" fill="#8a6a45"/><circle cx="22" cy="19" r="1.2" fill="#8a6a45"/><circle cx="14" cy="20" r="1.1" fill="#8a6a45"/>';
const LEAF = '<path d="M4 22C6 12 15 6 28 7c-1 12-9 18-21 17z" fill="#6e9f5c" stroke="#3f6b33" stroke-width="1.2"/><path d="M7 22C13 16 19 12 25 10" stroke="#b9d79a" stroke-width="1.2" fill="none" stroke-linecap="round"/><path d="M11 9.5l1.5 1.5M17 7.5l1 1.8M23.5 7l.4 1.8M27 13l-1.8.4M25 18.5l-1.8-.4" stroke="#3f6b33" stroke-width="1.1" stroke-linecap="round"/>';

/** a clay pot of soil with its number */
const pot = (n: number) =>
  svg(
    '<path d="M7 12h18l-2.4 15H9.4z" fill="#cf8a5c" stroke="#8a5a3c" stroke-width="1.1"/><path d="M5.5 9.5h21v3.5h-21z" fill="#a8653f"/>' +
      '<path d="M7.5 9.5q8.5-3 17 0z" fill="#866250"/>' +
      `<text x="16" y="24.5" text-anchor="middle" font-family="Oswald, sans-serif" font-weight="700" font-size="10" fill="#fffaf0">${n}</text>`,
  );
/** a paper tag (the cards HẠT, RỄ, THÂN, LÁ) with a small picture of its part */
const tag = (part: string) =>
  svg(
    '<path d="M3 6h22l5 5v15H3z" fill="#fffaf0" stroke="#8a7660" stroke-width="1.3"/><circle cx="26" cy="9" r="1.3" fill="#8a7660"/>' +
      `<g transform="translate(3.5 4.5) scale(0.78)">${part}</g>`,
  );

export const ICONS: Record<string, string> = {
  sample0: svg(SEED),
  sample1: svg(ROOT),
  sample2: svg(TUBER),
  sample3: svg(LEAF),
  pot0: pot(1),
  pot1: pot(2),
  pot2: pot(3),
  pot3: pot(4),
  can: 'can',
  lens: svg(
    '<circle cx="13" cy="13" r="7.5" fill="#d8eef8" stroke="#3e4a55" stroke-width="2.4"/>' +
      '<path d="M18.5 18.5l8 8" stroke="#8a5a3c" stroke-width="3.6" stroke-linecap="round"/><path d="M9.5 11a4 4 0 0 1 3-2.6" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round"/>',
  ),
  card0: tag(SEED),
  card1: tag(ROOT),
  card2: tag(TUBER),
  card3: tag(LEAF),
};
