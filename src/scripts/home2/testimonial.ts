/*
 * Testimonial: the section's track begins one screen early, behind Playground.
 * Scroll 0–1 screen: Playground slides up off the pinned blue panel; a white copy
 * of the header shows below Playground's edge, so the menu turns white exactly
 * where the blue appears. From the same moment, over --highlight screens, the
 * words light up in reading order (.is-lit), so about half are lit as the curtain
 * leaves. While no white is left on screen, body.is-on-blue makes
 * the real menu white. Scrolling back reverses it.
 */
export function createTestimonial(section: HTMLElement) {
  const words = [...section.querySelectorAll<HTMLElement>('.testimonial__word')];
  // The curtain: the section just before this one (Playground).
  let curtain = section.previousElementSibling as HTMLElement;
  while (curtain && curtain.tagName !== 'SECTION') curtain = curtain.previousElementSibling as HTMLElement;
  const highlight = parseFloat(getComputedStyle(section).getPropertyValue('--highlight')) || 2.1;

  const header = document.querySelector<HTMLElement>('.site-header:not(.site-header--ink)')!;
  const white = header.cloneNode(true) as HTMLElement;
  white.classList.add('site-header--inverse');
  white.setAttribute('aria-hidden', 'true');
  white.querySelectorAll('a').forEach((a) => a.setAttribute('tabindex', '-1'));
  header.after(white);

  let lit = -1;
  let edgeWas = NaN;
  let queued = false;
  const update = () => {
    queued = false;
    const vh = innerHeight;
    // Header: split at Playground's bottom edge.
    const edge = Math.min(vh, Math.max(0, curtain.getBoundingClientRect().bottom));
    const panelIn = section.getBoundingClientRect().top < vh && section.getBoundingClientRect().bottom > 0;
    if (edge !== edgeWas) {
      edgeWas = edge;
      const over = panelIn && edge < vh;
      const full = over && edge <= 0; // no white left: the real menu turns white
      document.body.classList.toggle('is-on-blue', full);
      white.style.visibility = over && !full ? 'visible' : 'hidden';
      // Polygons in screen px: the header box itself is 0 px tall (its links are
      // absolutely placed), so inset() would clip everything.
      const e = `${edge.toFixed(1)}px`;
      white.style.clipPath = over && !full ? `polygon(0 ${e}, 100% ${e}, 100% ${vh}px, 0 ${vh}px)` : '';
      header.style.clipPath = over && !full ? `polygon(0 0, 100% 0, 100% ${e}, 0 ${e})` : '';
    }
    // Words: progress through the highlight stretch, from the curtain's start.
    const scrolled = -section.getBoundingClientRect().top / vh; // 0 → curtain starts
    const p = Math.min(1, Math.max(0, scrolled / highlight));
    const n = Math.round(p * words.length);
    if (n !== lit) {
      words.forEach((w, i) => w.classList.toggle('is-lit', i < n));
      lit = n;
    }
  };
  const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => { edgeWas = NaN; onScroll(); });
  update();
}
