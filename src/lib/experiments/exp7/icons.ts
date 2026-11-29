// Experiment 7's tray icons: flat shapes in the palette of the models (no emoji).
const svg = (body: string) => `<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">${body}</svg>`;

/** a butterfly seen from above, wings open: deep orange (the male) or pale gold with a fuller body (the female) */
const fly = (wing: string, body: number) =>
  svg(
    `<path d="M15 14C11 6 4 4 3 8s3 8 9 8c-6 1-8 6-5 8s7-2 8-7z" fill="${wing}" stroke="#2e2624" stroke-width="1.3" stroke-linejoin="round"/>` +
    `<path d="M17 14c4-8 11-10 12-6s-3 8-9 8c6 1 8 6 5 8s-7-2-8-7z" fill="${wing}" stroke="#2e2624" stroke-width="1.3" stroke-linejoin="round"/>` +
    `<ellipse cx="16" cy="17" rx="${body}" ry="8" fill="#4a3a34"/>` +
    '<path d="M15.4 9.5q-1.6-4-3.6-5M16.6 9.5q1.6-4 3.6-5" stroke="#2e2624" stroke-width="1.1" fill="none" stroke-linecap="round"/>' +
    '<circle cx="6" cy="8.6" r="1.1" fill="#fff8e6"/><circle cx="26" cy="8.6" r="1.1" fill="#fff8e6"/>',
  );

export const ICONS: Record<string, string> = {
  male: fly('#e5843f', 1.4),
  female: fly('#f3c070', 2.2),
  // a magnifier
  lens: svg(
    '<circle cx="13" cy="13" r="7.5" fill="#d8eef8" stroke="#3e4a55" stroke-width="2.4"/>' +
    '<path d="M18.5 18.5l8 8" stroke="#8a5a3c" stroke-width="3.6" stroke-linecap="round"/><path d="M9.5 11a4 4 0 0 1 3-2.6" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round"/>',
  ),
  // a fresh green leaf with its midrib
  leaf: svg(
    '<path d="M5 26C5 13 13 5 27 5c0 14-8 22-22 21z" fill="#8cc45a" stroke="#3f6b2a" stroke-width="1.4" stroke-linejoin="round"/>' +
    '<path d="M5 26L22 10M11 20l-1-5M15 16l-1-5M12 19l5 1M16 15l5 1" stroke="#3f6b2a" stroke-width="1.2" fill="none" stroke-linecap="round"/>',
  ),
  // a wooden ruler with its ticks
  ruler: svg(
    '<rect x="3" y="11" width="26" height="10" rx="1.5" fill="#f1e3b8" stroke="#8a6a3c" stroke-width="1.3"/>' +
    '<path d="M6 11v4M9 11v2.5M12 11v4M15 11v2.5M18 11v4M21 11v2.5M24 11v4M27 11v2.5" stroke="#2e2624" stroke-width="1.1"/>',
  ),
  // the four stages of the sorting
  stage0: svg(
    '<path d="M4 9c8-3 18-3 24 1-2 3-10 5-24-1z" fill="#8cc45a" stroke="#3f6b2a" stroke-width="1.2"/>' +
    '<g fill="#e9e6b9" stroke="#8a7660" stroke-width="0.9"><ellipse cx="11" cy="14.5" rx="2.2" ry="3"/><ellipse cx="16" cy="15.5" rx="2.2" ry="3"/><ellipse cx="21" cy="14.5" rx="2.2" ry="3"/><ellipse cx="13.5" cy="20" rx="2.2" ry="3"/><ellipse cx="18.5" cy="20" rx="2.2" ry="3"/></g>',
  ),
  stage1: svg(
    '<g stroke="#5f7a3a" stroke-width="0.9"><circle cx="6" cy="19" r="3" fill="#9fca6a"/><circle cx="10.5" cy="17" r="3.4" fill="#8fbf5a"/><circle cx="15" cy="16" r="3.6" fill="#9fca6a"/><circle cx="19.5" cy="16" r="3.6" fill="#8fbf5a"/><circle cx="24" cy="15" r="3.4" fill="#9fca6a"/><circle cx="27.5" cy="12.5" r="3" fill="#5f7a3a"/></g>' +
    '<circle cx="28.4" cy="11.6" r="0.9" fill="#1f272e"/><path d="M8 22l-1 3M15 20l-.5 3M22 19.5l.5 3" stroke="#5f7a3a" stroke-width="1.3" stroke-linecap="round"/>',
  ),
  stage2: svg(
    '<path d="M6 4h20" stroke="#8a6a56" stroke-width="2.6" stroke-linecap="round"/><path d="M16 5v2" stroke="#f2ecd8" stroke-width="2"/>' +
    '<path d="M16 7c4 1 5.5 6 5 12-.5 5-3 8-5 9-2-1-4.5-4-5-9-.5-6 1-11 5-12z" fill="#9cc46a" stroke="#4f6e34" stroke-width="1.2"/>' +
    '<g fill="#e8c35a"><circle cx="13" cy="12" r="0.9"/><circle cx="16" cy="11.4" r="0.9"/><circle cx="19" cy="12" r="0.9"/></g>',
  ),
  stage3: fly('#e5843f', 1.4),
};
