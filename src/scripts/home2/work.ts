/*
 * Selected Work.
 * Title: once the section fills most of the screen its intro gets .is-revealed
 * and SELECTED WORK rises in letter by letter (CSS). Scroll back above the
 * section and it resets, so it plays again next time (like Playground).
 * Sideways scroll: the section is one screen tall plus the distance the strip
 * has to travel, so the panel stays pinned while the strip moves left with the
 * scroll. The strip ends 128 after the last card; its edge keeps sliding left
 * until it is off screen, uncovering the blue philosophy panel behind it. Then
 * the page scrolls on normally.
 * Cards: each one starts RISE design px lower as it comes in at the right
 * edge of the screen, and reaches its line once it is fully on screen (64 from
 * the right). Tied to the scroll, so it reverses too.
 * Philosophy: its lines rise in (CSS, 0.1 s apart) once the edge reaches the
 * text; they reset when the edge goes back off the right of the screen.
 * Menu: white over the blue, split at the edge; all white once the strip has
 * gone (body.is-on-blue-end).
 */
const RISE = 160; // design px
const CARD = 800 + 64; // card width + right margin, design px

export function createWork(section: HTMLElement) {
  const track = section.querySelector<HTMLElement>('.work__track')!;
  const intro = section.querySelector<HTMLElement>('.work__intro')!;
  const philosophy = section.querySelector<HTMLElement>('.work__philosophy')!;
  const text = philosophy.firstElementChild as HTMLElement;
  const slots = [...section.querySelectorAll<HTMLElement>('.work__slot')];
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  // White copy of the menu, shown over the blue right of the edge.
  const header = document.querySelector<HTMLElement>('.site-header:not(.site-header--ink):not(.site-header--inverse)')!;
  const white = header.cloneNode(true) as HTMLElement;
  white.classList.add('site-header--inverse');
  white.setAttribute('aria-hidden', 'true');
  white.querySelectorAll('a').forEach((a) => a.setAttribute('tabindex', '-1'));
  header.after(white);

  let distance = 0;
  let starts: number[] = [];
  let shown = false;
  let said = false;
  let edgeWas = NaN;
  let queued = false;

  const measure = () => {
    track.style.transform = '';
    distance = track.scrollWidth; // until the strip's right edge reaches 0
    section.style.height = `${innerHeight + distance}px`;
    starts = slots.map((el) => el.offsetLeft); // relative to the pinned panel
    edgeWas = NaN;
  };

  const update = () => {
    queued = false;
    const vw = innerWidth;
    const vh = innerHeight;
    const top = section.getBoundingClientRect().top;

    if (!shown && top < vh * 0.35) { shown = true; intro.classList.add('is-revealed'); }
    else if (shown && top > vh * 0.6) { shown = false; intro.classList.remove('is-revealed'); }

    const x = Math.min(distance, Math.max(0, -top));
    track.style.transform = `translate3d(${-x}px, 0, 0)`;

    const s = Math.min(vw / 1440, vh / 1024);
    slots.forEach((slot, i) => {
      const left = starts[i] - x;
      const t = Math.min(1, Math.max(0, (vw - left) / (CARD * s)));
      const eased = 1 - (1 - t) ** 3;
      const y = still.matches ? 0 : (1 - eased) * RISE * s;
      slot.style.transform = y ? `translate3d(0, ${y.toFixed(1)}px, 0)` : '';
    });

    // The strip's right edge on screen.
    const edge = Math.max(0, distance - x);
    const textRight = text.getBoundingClientRect().right;
    if (!said && edge < textRight) { said = true; philosophy.classList.add('is-revealed'); }
    else if (said && edge >= vw) { said = false; philosophy.classList.remove('is-revealed'); }

    // Menu split, only while the panel is on screen and the edge is.
    const panelIn = top <= 0 && section.getBoundingClientRect().bottom > 0;
    const e = panelIn ? Math.min(vw, edge) : vw;
    if (e !== edgeWas) {
      edgeWas = e;
      const full = panelIn && e <= 0;
      const split = panelIn && e > 0 && e < vw;
      document.body.classList.toggle('is-on-blue-end', full);
      white.style.visibility = split ? 'visible' : 'hidden';
      // Polygons in screen px: the header box is 0 px tall.
      const px = (n: number) => `${n.toFixed(1)}px`;
      white.style.clipPath = split ? `polygon(${px(e)} 0, ${px(vw)} 0, ${px(vw)} ${px(vh)}, ${px(e)} ${px(vh)})` : '';
      header.style.clipPath = split ? `polygon(0 0, ${px(e)} 0, ${px(e)} ${px(vh)}, 0 ${px(vh)})` : '';
    }
  };

  const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener('scroll', onScroll, { passive: true });
  // Measure now, draw on the next frame (after the testimonial's own redraw,
  // which shares the menu).
  addEventListener('resize', () => { measure(); onScroll(); });
  measure();
  update();
}
