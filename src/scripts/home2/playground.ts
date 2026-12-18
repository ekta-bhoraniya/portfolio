/*
 * Playground: once the section is mostly on screen, PLAYGROUND loads in letter by
 * letter. When it pins, a short beat passes, then vertical scroll drives the strip
 * of designs from just off the right edge across to the left, 1 px per scroll px,
 * eased a little so it glides.
 */
const LEAD = 0.4; // viewport heights of scroll on the pin before the strip moves

export function createPlayground(track: HTMLElement) {
  const section = track.querySelector<HTMLElement>('.playground')!;
  const strip = track.querySelector<HTMLElement>('.playground__strip')!;
  const stripW = parseFloat(track.style.getPropertyValue('--strip'));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let pos = 0;
  let loaded = false;

  const tick = () => {
    const vh = innerHeight;
    const top = track.getBoundingClientRect().top;
    // Letters: in once the section fills most of the screen, out again if you
    // scroll back up past that point.
    if (!loaded && top < vh * 0.35) { loaded = true; section.classList.add('is-revealed'); }
    else if (loaded && top > vh * 0.6) { loaded = false; section.classList.remove('is-revealed'); }

    const s = Math.min(innerWidth / 1440, vh / 1024);
    const travel = innerWidth + stripW * s;
    const target = Math.min(travel, Math.max(0, -top - LEAD * vh));
    const d = target - pos;
    pos = Math.abs(d) < 0.3 || reduced ? target : pos + d * 0.14;
    strip.style.transform = `translate3d(${(-pos).toFixed(1)}px, 0, 0)`;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
