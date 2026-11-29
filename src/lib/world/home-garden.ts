// The home page's live 3D garden. On a device that can draw it (the home page checks first: a hardware renderer and
// some headroom, see liveGardenAllowed in core/quality.ts), it is built once the browser is idle and fades in over the
// poster when its first still is finished. It is framed into the same box of the same picture as the poster
// (HOME_FREE), so nothing jumps. It answers the page: the flag of the card or the flag under the pointer, or of the
// card holding keyboard focus, hops once (not with reduced motion).
import { createStageHost, reducedMotion } from '../core/stage-host';
import { gardenFraming, type Framing } from './rig';
import { HOME_FREE, LAND_MEDIA } from './home-shot';

/** layer: the element over the poster that takes the canvas; page: where the cards and the flags' links are */
export function startLiveGarden(layer: HTMLElement, page: HTMLElement): () => void {
  const media = matchMedia(LAND_MEDIA);
  const framing = (): Framing => ({ ...gardenFraming, rect: HOME_FREE[media.matches ? 'landscape' : 'portrait'] });
  const host = createStageHost({
    container: layer,
    framing: framing(),
    // as the poster was rendered (src/lib/dev/storyboard.ts): no vignette, so the edges melt into the page; no grain
    render: { vignette: 0, grain: 0 },
    onStill: () => layer.classList.add('shown'),
    onStatus: (s) => { if (s !== 'ready') layer.classList.remove('shown'); },
  });
  const onMedia = () => host.go(framing(), 'cut');
  media.addEventListener('change', onMedia);

  let current = 0;
  const point = (e: Event) => {
    const n = Number((e.target as Element | null)?.closest?.('[data-n]')?.getAttribute('data-n')) || 0;
    if (n === current) return;
    current = n;
    const h = host.handles;
    if (!n || !h || host.status !== 'ready' || reducedMotion()) return;
    h.hop = { n, t0: host.now() };
    host.invalidate(true);
  };
  page.addEventListener('pointerover', point);
  page.addEventListener('focusin', point);
  host.start();
  return () => {
    media.removeEventListener('change', onMedia);
    page.removeEventListener('pointerover', point);
    page.removeEventListener('focusin', point);
    host.destroy();
  };
}
