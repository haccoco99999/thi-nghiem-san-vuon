// Experiment 7's tray icons: flat shapes in the palette of the models (no emoji).
import { traySvg as svg } from '$lib/ui/tray-icons';

/** one side's wings, the left: a rounded fore wing laid over a rounded hind wing (no sharp notch between them); their
 *  inner ends go under the body */
const WINGS =
  '<path d="M15.4 16.2c-3.4-.4-7.6.6-8.8 3.6-1 2.6.6 4.8 3 4.6 2.8-.2 5.2-3.4 5.8-6.4z"/>' +
  '<path d="M15.4 14.6C12.5 8 7.5 4.4 4.6 5.4 2.2 6.3 2.4 10 4.6 12.4c2.6 2.8 7 3.6 10.8 3.2z"/>';
/** a butterfly seen from above, wings open: deep orange (the male) or pale gold with a fuller body (the female) */
const fly = (wing: string, body: number) =>
  svg(
    `<g fill="${wing}" stroke="#2e2624" stroke-width="1.3">${WINGS}<g transform="matrix(-1 0 0 1 32 0)">${WINGS}</g></g>` +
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
    '<path d="M5 24.7C5 13 13 5 25.5 5Q27 5 27 6.5C27 19 19 27 6.3 26.09Q5 26 5 24.7z" fill="#8cc45a" stroke="#3f6b2a" stroke-width="1.4" stroke-linejoin="round"/>' +
    '<path d="M5 26L22 10M11 20l-1-5M15 16l-1-5M12 19l5 1M16 15l5 1" stroke="#3f6b2a" stroke-width="1.2" fill="none" stroke-linecap="round"/>',
  ),
  // a wooden ruler with its ticks (they hang from just inside the edge, so their round ends stay off the frame)
  ruler: svg(
    '<rect x="3" y="11" width="26" height="10" rx="1.5" fill="#f1e3b8" stroke="#8a6a3c" stroke-width="1.3"/>' +
    '<path d="M6 12.4v2.6M9 12.4v1.1M12 12.4v2.6M15 12.4v1.1M18 12.4v2.6M21 12.4v1.1M24 12.4v2.6M27 12.4v1.1" stroke="#2e2624" stroke-width="1.1"/>',
  ),
  // the four stages of the sorting
  stage0: svg(
    '<path d="M5.22 8.54C12 6 22 6 26.84 9.22Q28 10 27.22 11.16C26 13 18 15 5.19 9.51Q4 9 5.22 8.54z" fill="#8cc45a" stroke="#3f6b2a" stroke-width="1.2"/>' +
    '<g fill="#e9e6b9" stroke="#8a7660" stroke-width="0.9"><ellipse cx="11" cy="14.5" rx="2.2" ry="3"/><ellipse cx="16" cy="15.5" rx="2.2" ry="3"/><ellipse cx="21" cy="14.5" rx="2.2" ry="3"/><ellipse cx="13.5" cy="20" rx="2.2" ry="3"/><ellipse cx="18.5" cy="20" rx="2.2" ry="3"/></g>',
  ),
  stage1: svg(
    '<g stroke="#5f7a3a" stroke-width="0.9"><circle cx="6" cy="19" r="3" fill="#9fca6a"/><circle cx="10.5" cy="17" r="3.4" fill="#8fbf5a"/><circle cx="15" cy="16" r="3.6" fill="#9fca6a"/><circle cx="19.5" cy="16" r="3.6" fill="#8fbf5a"/><circle cx="24" cy="15" r="3.4" fill="#9fca6a"/><circle cx="27.5" cy="12.5" r="3" fill="#5f7a3a"/></g>' +
    '<circle cx="28.4" cy="11.6" r="0.9" fill="#1f272e"/><path d="M8 22l-1 3M15 20l-.5 3M22 19.5l.5 3" stroke="#5f7a3a" stroke-width="1.3" stroke-linecap="round"/>',
  ),
  stage2: svg(
    // the silk thread goes under the twig and the pupa, which hide its round ends
    '<path d="M16 5v2" stroke="#f2ecd8" stroke-width="2"/><path d="M6 4h20" stroke="#8a6a56" stroke-width="2.6" stroke-linecap="round"/>' +
    '<path d="M16.97 7.24C20 8 21.5 13 21 19C20.5 24 18 27 16.89 27.55Q16 28 15.11 27.55C14 27 11.5 24 11 19C10.5 13 12 8 15.03 7.24Q16 7 16.97 7.24z" fill="#9cc46a" stroke="#4f6e34" stroke-width="1.2"/>' +
    '<g fill="#e8c35a"><circle cx="13" cy="12" r="0.9"/><circle cx="16" cy="11.4" r="0.9"/><circle cx="19" cy="12" r="0.9"/></g>',
  ),
  stage3: fly('#e5843f', 1.4),
};
