/*
 * Projects: the title gets .is-revealed as soon as it is on screen, so it
 * plays before the first card arrives; each card gets .is-revealed once its
 * text is on screen. As a card comes up the screen it starts 200 lower and
 * rises into place (scroll-linked, reverses on the way back). Both reset once they are below the screen again. Each card is sticky; while
 * the next one rises over it, it shrinks to 90% and fades out, gone by the
 * time the next card is fully on screen.
 */
const RISE = 200; // design px a card starts below its place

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

    const s = Math.min(innerWidth / 1440, vh / 1024);
    cards.forEach((card, i) => {
      // Rise: 0 as the card's slot enters at the bottom, done once it has come up a screen.
      const enter = Math.min(1, Math.max(0, (vh - items[i].getBoundingClientRect().top) / vh));
      const y = still.matches ? 0 : (1 - enter) ** 3 * RISE * s;
      const next = items[i + 1];
      if (!next) { card.style.transform = y ? `translateY(${y}px)` : ''; return; }
      // 0 as the next card's top enters, 1 once its bottom is on screen.
      const box = next.getBoundingClientRect();
      const tall = cards[i + 1].getBoundingClientRect().bottom - box.top;
      const p = Math.min(1, Math.max(0, (vh - box.top) / Math.min(tall, vh)));
      card.style.transform = `translateY(${y}px)` + (p && !still.matches ? ` scale(${1 - 0.1 * p})` : '');
      card.style.opacity = p ? String(1 - p) : '';
    });
  };
  const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  update();
}
