/*
 * Playground: once the section fills most of the screen it gets .is-revealed,
 * which brings PLAYGROUND in and, 0.15s later, slides the ticker up
 * (both in CSS). Scroll back up past that point and it resets, so it plays
 * again next time.
 */
export function createPlayground(section: HTMLElement) {
  let shown = false;
  const check = () => {
    const top = section.getBoundingClientRect().top;
    const vh = innerHeight;
    if (!shown && top < vh * 0.35) { shown = true; section.classList.add('is-revealed'); }
    else if (shown && top > vh * 0.6) { shown = false; section.classList.remove('is-revealed'); }
  };
  addEventListener('scroll', check, { passive: true });
  addEventListener('resize', check);
  check();
}
