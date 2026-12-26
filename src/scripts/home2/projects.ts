/*
 * Projects: the title gets .is-revealed once the section fills most of the
 * screen (resets when you scroll back above it). Each card is sticky; while
 * the next one rises over it, it shrinks to 90% and fades out, gone by the
 * time the next card is fully on screen.
 */
export function createProjects(section: HTMLElement) {
  const intro = section.querySelector<HTMLElement>('.projects__intro')!;
  const items = [...section.querySelectorAll<HTMLElement>('.projects__item')];
  const cards = items.map((el) => el.querySelector<HTMLElement>('.project')!);
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let shown = false;
  let queued = false;

  const update = () => {
    queued = false;
    const vh = innerHeight;
    const top = section.getBoundingClientRect().top;
    if (!shown && top < vh * 0.35) { shown = true; intro.classList.add('is-revealed'); }
    else if (shown && top > vh * 0.6) { shown = false; intro.classList.remove('is-revealed'); }

    cards.forEach((card, i) => {
      const next = items[i + 1];
      if (!next) return;
      // 0 as the next card's top enters, 1 once its bottom is on screen.
      const box = next.getBoundingClientRect();
      const tall = cards[i + 1].getBoundingClientRect().bottom - box.top;
      const p = Math.min(1, Math.max(0, (vh - box.top) / Math.min(tall, vh)));
      card.style.transform = p && !still.matches ? `scale(${1 - 0.1 * p})` : '';
      card.style.opacity = p ? String(1 - p) : '';
    });
  };
  const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  update();
}
