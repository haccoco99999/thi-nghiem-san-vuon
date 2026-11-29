import { expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/** axe-core with the WCAG 2.1 A/AA rules: no serious or critical issue. On the colours a change settles on: a
 *  button's background fades in over a few frames while its text turns white at once, and a busy software renderer
 *  can hold a frame long enough for axe to read the half-faded background */
export async function expectNoSeriousAxe(page: Page) {
  await expect.poll(() => page.evaluate(() =>
    document.getAnimations().filter((a) => a instanceof CSSTransition && a.playState === 'running').length), { timeout: 10_000 }).toBe(0);
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice']).analyze();
  const bad = r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(bad.map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([]);
}
