/*
 * Projects: plain vertical scroll. The title, then each card, gets
 * .is-revealed when it comes on screen: the card slides up into place and its
 * title and description rise in. Both reset once they are below the screen.
 */
export function createProjects(section: HTMLElement) {
  const els = [section.querySelector<HTMLElement>('.projects__intro')!, ...section.querySelectorAll<HTMLElement>('.project')];
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) e.target.classList.add('is-revealed');
      else if (e.boundingClientRect.top > 0) e.target.classList.remove('is-revealed'); // below the screen again
    }
  }, { rootMargin: '0px 0px -10% 0px' });
  els.forEach((el) => io.observe(el));
}
