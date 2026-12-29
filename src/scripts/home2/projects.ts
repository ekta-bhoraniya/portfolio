/*
 * Projects: the title gets .is-revealed as soon as it is on screen, so it
 * plays before the first card arrives; each card gets .is-revealed once its
 * text is on screen. Both reset once they are below the screen again. Each card is sticky; while
 * the next one rises over it, it shrinks to 90% and fades out, gone by the
 * time the next card is fully on screen.
 */
export function createProjects(section: HTMLElement) {
  const intro = section.querySelector<HTMLElement>('.projects__intro')!;
  const title = intro.querySelector<HTMLElement>('.projects__title')!;
  const items = [...section.querySelectorAll<HTMLElement>('.projects__item')];
  const cards = items.map((el) => el.querySelector<HTMLElement>('.project')!);
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let shown = false;
  let queued = false;

  const update = () => {
    queued = false;
    const vh = innerHeight;
    const top = title.getBoundingClientRect().top;
    if (!shown && top < vh * 0.85) { shown = true; intro.classList.add('is-revealed'); }
    else if (shown && top > vh) { shown = false; intro.classList.remove('is-revealed'); }

    cards.forEach((card) => {
      const text = card.querySelector('.project__info')!.getBoundingClientRect().top;
      if (text < vh * 0.95) card.classList.add('is-revealed');
      else if (card.getBoundingClientRect().top > vh) card.classList.remove('is-revealed');
    });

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
