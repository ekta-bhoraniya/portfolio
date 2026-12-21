/*
 * Selected Work.
 * Title: once the section fills most of the screen it gets .is-revealed and
 * SELECTED WORK rises in letter by letter (CSS). Scroll back above the
 * section and it resets, so it plays again next time (like Playground).
 * Sideways scroll: the section is one screen tall plus the distance the track
 * has to travel, so the panel stays pinned while the track moves left with the
 * scroll, and stops once the last card is fully on screen.
 * Cards: each one starts RISE design px lower as it comes in at the right
 * edge of the screen, and reaches its line once it is fully on screen (64 from
 * the right). Tied to the scroll, so it reverses too.
 */
const RISE = 160; // design px
const CARD = (550 * 4) / 3 + 64; // card width + right margin, design px

export function createWork(section: HTMLElement) {
  const track = section.querySelector<HTMLElement>('.work__track')!;
  const slots = [...section.querySelectorAll<HTMLElement>('.work__slot')];
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let distance = 0;
  let starts: number[] = [];
  let shown = false;
  let queued = false;

  const measure = () => {
    track.style.transform = '';
    distance = Math.max(0, track.scrollWidth - innerWidth);
    section.style.height = `${innerHeight + distance}px`;
    starts = slots.map((el) => el.offsetLeft); // relative to the pinned panel
  };

  const update = () => {
    queued = false;
    const vw = innerWidth;
    const vh = innerHeight;
    const top = section.getBoundingClientRect().top;

    if (!shown && top < vh * 0.35) { shown = true; section.classList.add('is-revealed'); }
    else if (shown && top > vh * 0.6) { shown = false; section.classList.remove('is-revealed'); }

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
  };

  const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => { measure(); update(); });
  measure();
  update();
}
