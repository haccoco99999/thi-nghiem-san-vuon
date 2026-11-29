// Self-hosted fonts (no Google Fonts requests): only the weights in use, woff2 only, the latin, latin-ext and
// vietnamese subsets, font-display: swap, and fallback faces with adjusted metrics (values from @capsizecss/metrics,
// Arial / Liberation Sans as the local font) so the swap does not shift the layout.
// Faces are declared latin-ext, vietnamese, latin: for overlapping ranges the browser prefers the face declared last,
// so Vietnamese text (Đ, Ư, ằ, ữ, ộ, ợ …) needs only the latin and vietnamese files.
import bvLatin400 from '@fontsource/be-vietnam-pro/files/be-vietnam-pro-latin-400-normal.woff2?url';
import bvLatinExt400 from '@fontsource/be-vietnam-pro/files/be-vietnam-pro-latin-ext-400-normal.woff2?url';
import bvViet400 from '@fontsource/be-vietnam-pro/files/be-vietnam-pro-vietnamese-400-normal.woff2?url';
import bvLatin700 from '@fontsource/be-vietnam-pro/files/be-vietnam-pro-latin-700-normal.woff2?url';
import bvLatinExt700 from '@fontsource/be-vietnam-pro/files/be-vietnam-pro-latin-ext-700-normal.woff2?url';
import bvViet700 from '@fontsource/be-vietnam-pro/files/be-vietnam-pro-vietnamese-700-normal.woff2?url';
import osLatin700 from '@fontsource/oswald/files/oswald-latin-700-normal.woff2?url';
import osLatinExt700 from '@fontsource/oswald/files/oswald-latin-ext-700-normal.woff2?url';
import osViet700 from '@fontsource/oswald/files/oswald-vietnamese-700-normal.woff2?url';

const RANGE = {
  latinExt: 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF',
  viet: 'U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB',
  latin: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD',
};
const face = (family: string, weight: number, url: string, range: string) =>
  `@font-face{font-family:'${family}';font-style:normal;font-weight:${weight};font-display:swap;src:url(${url}) format('woff2');unicode-range:${range}}`;
const fallback = (family: string, m: { ascent: number; descent: number; size: number }) =>
  `@font-face{font-family:'${family} Fallback';src:local('Arial'),local('ArialMT'),local('Liberation Sans'),local('Arimo');ascent-override:${m.ascent}%;descent-override:${m.descent}%;line-gap-override:0%;size-adjust:${m.size}%}`;

export const FONT_CSS = [
  face('Be Vietnam Pro', 400, bvLatinExt400, RANGE.latinExt), face('Be Vietnam Pro', 400, bvViet400, RANGE.viet), face('Be Vietnam Pro', 400, bvLatin400, RANGE.latin),
  face('Be Vietnam Pro', 700, bvLatinExt700, RANGE.latinExt), face('Be Vietnam Pro', 700, bvViet700, RANGE.viet), face('Be Vietnam Pro', 700, bvLatin700, RANGE.latin),
  face('Oswald', 700, osLatinExt700, RANGE.latinExt), face('Oswald', 700, osViet700, RANGE.viet), face('Oswald', 700, osLatin700, RANGE.latin),
  fallback('Be Vietnam Pro', { ascent: 90.61, descent: 24.01, size: 110.36 }),
  fallback('Oswald', { ascent: 146.51, descent: 35.49, size: 81.43 }),
].join('');

/** the main text font: preloaded on every page */
export const FONT_PRELOAD = [bvLatin400, bvViet400];

/** a sample with characters from every subset in use, so document.fonts.load fetches all of them */
const SAMPLE = 'AaĐđƯưằữộợẮẤ';
/** wait for the fonts drawn into canvas textures (paper flags, cards) before building a scene */
export async function loadCanvasFonts() {
  if (typeof document === 'undefined' || !document.fonts) return;
  await Promise.all(['700 64px "Oswald"', '400 32px "Be Vietnam Pro"', '700 32px "Be Vietnam Pro"'].map((f) => document.fonts.load(f, SAMPLE).catch(() => null)));
}
