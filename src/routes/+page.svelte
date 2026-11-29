<!-- Home page (prerendered): the title and the 8 cards in two groups, over the low-poly garden. Until the live 3D garden
     fades in (task 2.3, fast devices with a hardware renderer only), a rendered still holds its place: the poster.
     Three layouts, chosen by the shape of the screen (the media text is LAND_MEDIA in src/lib/world/home-shot.ts):
     - wide screens: plants on the left, animals on the right, the title and the garden in the middle;
     - short or narrow landscape screens: the garden on the left, the title and the cards on the right;
     - upright screens: the garden in a band at the top, the title and the cards below.
     The poster frame is scaled so that the garden's box (HOME_FREE) fits the free part of the screen, and the flags in
     it are links, so clicking a flag opens its experiment as clicking a card does. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { asset, resolve } from '$app/paths';
  import type { Asset } from '$app/types';
  import { SHARED } from '$lib/content/shared';
  import { probeGpuOffThread } from '$lib/core/gpu';
  import { deviceOf, liveGardenAllowed } from '$lib/core/quality';
  import { BACKDROP, HOME_FREE, LAND_MEDIA, POSTER, POSTER_WIDTHS, spotRects, type PosterId } from '$lib/world/home-shot';

  const H = SHARED.home;
  const card = (n: number) => SHARED.cards.find((c) => c.n === n)!;
  const groups = [
    { id: 'thuc-vat', name: H.groups.plants, cards: SHARED.groups.plants.map(card) },
    { id: 'dong-vat', name: H.groups.animals, cards: SHARED.groups.animals.map(card) },
  ];
  // the button's word without its arrow; the arrow is drawn as text (VS15), never as an emoji
  const START = H.start.replace(/\s*▶$/, '');
  const href = (n: number) => resolve('/thi-nghiem/[n]', { n: String(n) });
  const file = (id: PosterId, w: number, ext: string) => asset(`/poster/garden-${id}-${w}.${ext}` as Asset);
  const set = (id: PosterId, ext: string) => POSTER_WIDTHS[id].map((w) => `${file(id, w, ext)} ${w}w`).join(', ');
  const NOT_LAND = `not all and ${LAND_MEDIA}`;
  const pct = (v: number) => `${(v * 100).toFixed(2)}%`;
  const spots = (['landscape', 'portrait'] as const).map((id) => ({ id, rects: spotRects(id) }));
  const L = HOME_FREE.landscape, P = HOME_FREE.portrait;
  // the garden's box in each poster, for the CSS that places the frame (see the style block)
  const vars = [
    `--backdrop: ${BACKDROP}`,
    `--lar: ${POSTER.landscape.w / POSTER.landscape.h}`, `--lw: ${L.x1 - L.x0}`, `--lt: ${1 - L.y0}`,
    `--par: ${POSTER.portrait.w / POSTER.portrait.h}`, `--pb: ${P.y1}`,
  ].join('; ');

  // The live garden (src/lib/world/home-garden.ts): once the page has loaded and the browser is idle, and only on a
  // device with some headroom and a real GPU (probed off the page's thread). Tests set window.__forceLiveGarden.
  let home: HTMLElement, live: HTMLDivElement;
  onMount(() => {
    let gone = false, stop: (() => void) | undefined;
    const wanted = async () => {
      if ((window as any).__forceLiveGarden === true) return true;
      if (!liveGardenAllowed(deviceOf({ software: false }))) return false;
      const gpu = await probeGpuOffThread();
      return !!gpu?.webgl2 && liveGardenAllowed(deviceOf(gpu));
    };
    const begin = async () => {
      try {
        const on = !gone && (await wanted());
        if (gone) return;
        live.dataset.garden = on ? 'on' : 'off';    // tests wait for the choice
        if (!on) return;
        const { startLiveGarden } = await import('$lib/world/home-garden');
        if (!gone) stop = startLiveGarden(live, home);
      } catch (e) {
        console.warn(e);                       // the poster stays
      }
    };
    const idle = () => {
      if ('requestIdleCallback' in window) requestIdleCallback(() => void begin(), { timeout: 4000 });
      else setTimeout(() => void begin(), 1000);
    };
    if (document.readyState === 'complete') idle();
    else addEventListener('load', idle, { once: true });
    return () => {
      gone = true;
      removeEventListener('load', idle);
      stop?.();
    };
  });
</script>

<svelte:head>
  <title>{SHARED.siteTitle}</title>
  <meta name="description" content="{H.subtitle} {H.note}" />
  <link rel="preload" as="image" type="image/avif" media={LAND_MEDIA} imagesrcset={set('landscape', 'avif')} imagesizes="110vw" fetchpriority="high" />
  <link rel="preload" as="image" type="image/avif" media={NOT_LAND} imagesrcset={set('portrait', 'avif')} imagesizes="100vw" fetchpriority="high" />
</svelte:head>

<main class="home" style={vars} bind:this={home}>
  <div class="stage">
    <header class="intro paper">
      <h1 class="heading">{H.title}</h1>
      <p class="subtitle">{H.subtitle}</p>
      <p class="note">{H.note}</p>
    </header>
    <div class="garden" aria-hidden="true">
      <div class="frame">
        <picture>
          <source type="image/avif" media={LAND_MEDIA} srcset={set('landscape', 'avif')} sizes="110vw" width={POSTER.landscape.w} height={POSTER.landscape.h} />
          <source type="image/webp" media={LAND_MEDIA} srcset={set('landscape', 'webp')} sizes="110vw" width={POSTER.landscape.w} height={POSTER.landscape.h} />
          <source type="image/avif" srcset={set('portrait', 'avif')} sizes="100vw" />
          <img src={file('portrait', 720, 'webp')} srcset={set('portrait', 'webp')} sizes="100vw" width={POSTER.portrait.w} height={POSTER.portrait.h}
            alt="" fetchpriority="high" />
        </picture>
        <div class="live" bind:this={live}></div>
        {#each spots as s (s.id)}
          <div class="spots {s.id}">
            {#each s.rects as { n, rect } (n)}
              <a class="spot" data-n={n} href={href(n)} tabindex="-1" aria-label={card(n).title}
                style="left: {pct(rect.x0)}; top: {pct(rect.y0)}; width: {pct(rect.x1 - rect.x0)}; height: {pct(rect.y1 - rect.y0)}"></a>
            {/each}
          </div>
        {/each}
      </div>
    </div>
  </div>

  {#each groups as g (g.id)}
    <section class="group {g.id}" aria-labelledby="nhom-{g.id}">
      <h2 id="nhom-{g.id}" class="group-name heading">{g.name}</h2>
      <ul class="cards">
        {#each g.cards as c (c.n)}
          <li class="card paper" data-n={c.n}>
            <h3 class="card-title"><span class="num">{c.n}</span> {c.title}</h3>
            <div class="row">
              <p class="sub">{c.subtitle}</p>
              <a class="btn btn-primary start" href={href(c.n)} aria-label="{START}: {c.title}">{START}<span aria-hidden="true">{'\u00A0▶\uFE0E'}</span></a>
            </div>
          </li>
        {/each}
      </ul>
    </section>
  {/each}
</main>

<style>
  /* Upright screens (the default): the garden band on top; the poster is fixed and covers the screen, the band is as
     tall as the garden's box in it (HOME_FREE.portrait.y1 of the poster's height). */
  .home {
    position: relative; isolation: isolate; overflow: hidden; overflow: clip;
    min-height: 100vh; min-height: 100dvh; background: var(--backdrop);
    display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; row-gap: var(--sp-4);
    padding: 0 calc(var(--sp-4) + var(--safe-r)) calc(var(--sp-6) + var(--safe-b)) calc(var(--sp-4) + var(--safe-l));
  }
  .stage { display: contents; }
  .garden { order: -1; height: calc(var(--pb) * max(100vw / var(--par), 100vh)); height: calc(var(--pb) * max(100vw / var(--par), 100lvh)); }
  .frame {
    position: fixed; z-index: 0; top: 0; left: 50%; translate: -50% 0;
    width: max(100vw, 100vh * var(--par)); width: max(100vw, 100lvh * var(--par)); aspect-ratio: var(--par);
  }
  .frame img { width: 100%; height: 100%; max-width: none; }
  .live { position: absolute; inset: 0; opacity: 0; transition: opacity 0.6s ease-out; pointer-events: none; }
  .live:global(.shown) { opacity: 1; }
  .spots { position: absolute; inset: 0; }
  .spots.landscape { display: none; }
  .spot { position: absolute; border-radius: var(--r-2); }
  .spot:hover, .home:has(.card:is(:hover, :focus-within)[data-n='1']) .spot[data-n='1'],
  .home:has(.card:is(:hover, :focus-within)[data-n='2']) .spot[data-n='2'], .home:has(.card:is(:hover, :focus-within)[data-n='3']) .spot[data-n='3'],
  .home:has(.card:is(:hover, :focus-within)[data-n='4']) .spot[data-n='4'], .home:has(.card:is(:hover, :focus-within)[data-n='5']) .spot[data-n='5'],
  .home:has(.card:is(:hover, :focus-within)[data-n='6']) .spot[data-n='6'], .home:has(.card:is(:hover, :focus-within)[data-n='7']) .spot[data-n='7'],
  .home:has(.card:is(:hover, :focus-within)[data-n='8']) .spot[data-n='8'] {
    background: rgb(255 250 240 / 0.22); box-shadow: 0 0 0 3px rgb(255 250 240 / 0.95), 0 0 1.25rem 0.4rem rgb(255 250 240 / 0.55);
  }

  .intro, .group { position: relative; z-index: 1; }
  .intro { justify-self: center; width: min(100%, 44rem); margin-top: -1rem; padding: var(--sp-4) var(--sp-5); text-align: center; }
  .intro h1 { font-size: var(--fs-4); line-height: 1.15; text-wrap: balance; }
  .subtitle { margin-top: var(--sp-2); font-size: var(--fs-1); font-weight: 700; text-wrap: balance; }
  .note { margin-top: var(--sp-1); color: var(--ink-2); text-wrap: pretty; }

  .group-name {
    display: inline-block; margin-bottom: var(--sp-2); padding: 0.1em 0.8em; border-radius: var(--r-1);
    background: var(--pine); color: var(--white); font-size: var(--fs-2);
  }
  .cards { list-style: none; padding: 0; display: grid; gap: var(--sp-3); grid-template-columns: repeat(auto-fill, minmax(min(100%, 17rem), 1fr)); }
  .card { position: relative; display: flex; flex-direction: column; gap: var(--sp-2); padding: var(--sp-3) var(--sp-4); }
  .card-title { font-size: inherit; line-height: 1.35; }
  .num {
    display: inline-block; min-width: 1.7em; margin-right: 0.3em; padding: 0 0.3em; border-radius: var(--r-1);
    border: 2px solid var(--coral-dark); color: var(--coral-dark); background: var(--paper-hi);
    font-family: var(--font-head); line-height: 1.15; text-align: center;
  }
  .row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--sp-2) var(--sp-3); margin-top: auto; }
  .sub { color: var(--ink-2); }
  .start { font-variant-emoji: text; }
  /* the whole card opens the experiment; the button stays the one tab stop. The press moves the card, not the button:
     a transform on the button would make it the containing block of its own ::after, which would then shrink between
     mousedown and mouseup, and the click would land on the card instead of the link. */
  .start::after { content: ''; position: absolute; inset: 0; border-radius: var(--r-2); }
  .start:active { transform: none; }
  .card:has(.start:active) { transform: translateY(1px); }
  .card:hover { box-shadow: var(--shadow-lift); }
  .card:hover .start { background: var(--coral-darker); border-color: var(--coral-darker); }
  .card:has(.start:focus-visible) { outline: 3px solid var(--ink); outline-offset: 2px; }

  /* Landscape screens (LAND_MEDIA): the 16:9 poster. The garden pane is a size container; the frame stands on its
     bottom edge and is as large as it can be while the garden's box (HOME_FREE.landscape) fits the pane. */
  @media (min-aspect-ratio: 4/5) and (min-width: 34rem) {
    .home { grid-template-columns: minmax(0, 1fr) minmax(17rem, 1fr); grid-template-rows: auto auto auto 1fr; column-gap: var(--sp-4); padding-left: 0; }
    .garden {
      order: 0; grid-column: 1; grid-row: 1 / -1; align-self: start; position: sticky; top: 0;
      height: 100vh; height: 100dvh; container-type: size;
    }
    .frame {
      position: absolute; top: auto; bottom: 0; aspect-ratio: var(--lar);
      width: min(100cqw / var(--lw), 100cqh / var(--lt) * var(--lar));
    }
    .spots.landscape { display: block; }
    .spots.portrait { display: none; }
    .intro, .group { grid-column: 2; }
    .intro { margin-top: calc(var(--sp-4) + var(--safe-t)); }
  }

  /* Wide screens: plants on the left and animals on the right (as in the garden); the title and the garden in the
     middle column, which stays in view if the cards need scrolling. */
  @media (min-aspect-ratio: 4/5) and (min-width: 60rem) and (min-height: 30rem) {
    .home {
      --col: clamp(17rem, 26vw, 24rem);
      grid-template-columns: var(--col) minmax(0, 1fr) var(--col); grid-template-rows: auto;
      padding: 0 calc(var(--sp-4) + var(--safe-r)) 0 calc(var(--sp-4) + var(--safe-l));
    }
    .stage {
      display: flex; flex-direction: column; grid-column: 2; grid-row: 1; align-self: start; position: sticky; top: 0;
      height: 100vh; height: 100dvh; padding-top: calc(var(--sp-4) + var(--safe-t));
    }
    .garden { position: relative; top: auto; grid-row: auto; align-self: stretch; flex: 1 1 0; min-height: 0; height: auto; }
    .intro { align-self: center; margin-top: 0; padding: var(--sp-3) var(--sp-4); }
    .group { grid-row: 1; padding: calc(var(--sp-4) + var(--safe-t)) 0 calc(var(--sp-4) + var(--safe-b)); }
    .group.thuc-vat { grid-column: 1; }
    .group.dong-vat { grid-column: 3; }
    .group-name { display: block; text-align: center; font-size: var(--fs-1); }
    .cards { grid-template-columns: 1fr; gap: var(--sp-2); font-size: 1rem; }
    .card { gap: var(--sp-1); padding: var(--sp-2) var(--sp-3); }
  }
</style>
