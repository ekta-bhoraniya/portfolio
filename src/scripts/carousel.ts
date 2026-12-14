/**
 * Draggable, looping carousel.
 * Drag left → next slide, drag right → previous. Arrow keys work when focused.
 * Each slide is placed by its wrapped offset from a continuous `pos`, so it
 * loops endlessly without cloning slides.
 */
export function createCarousel(root: HTMLElement) {
  const slides = Array.from(root.querySelectorAll<HTMLElement>('.slide'));
  const n = slides.length;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let index = 0; // target slide
  let pos = 0; // animated position (in slides)
  let drag = 0; // current drag offset (in slides)
  let dragging = false;
  let startX = 0;
  let lastX = 0;
  let lastT = 0;
  let vel = 0; // px/ms

  const wrap = (x: number) => ((((x + n / 2) % n) + n) % n) - n / 2;

  const render = () => {
    const p = pos - drag;
    slides.forEach((s, i) => {
      const rel = wrap(i - p);
      s.style.transform = `translate3d(${rel * 100}%,0,0)`;
      s.setAttribute('aria-hidden', String(Math.round(wrap(i - index)) !== 0));
    });
  };

  const go = (to: number) => {
    index = to;
    if (reduceMotion) pos = index;
  };

  const tick = () => {
    if (!dragging) {
      pos += (index - pos) * 0.14;
      if (Math.abs(index - pos) < 0.0005) pos = index;
    }
    render();
    requestAnimationFrame(tick);
  };

  root.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    dragging = true;
    startX = lastX = e.clientX;
    lastT = performance.now();
    vel = 0;
    root.setPointerCapture(e.pointerId);
    root.classList.add('is-dragging');
  });
  root.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const now = performance.now();
    vel = (e.clientX - lastX) / Math.max(1, now - lastT);
    lastX = e.clientX;
    lastT = now;
    drag = (e.clientX - startX) / root.clientWidth;
  });
  const end = () => {
    if (!dragging) return;
    dragging = false;
    root.classList.remove('is-dragging');
    pos -= drag; // keep the visual position where the finger left it
    const flick = Math.abs(vel) > 0.4;
    if (drag < -0.15 || (flick && vel < 0)) go(index + 1);
    else if (drag > 0.15 || (flick && vel > 0)) go(index - 1);
    drag = 0;
  };
  root.addEventListener('pointerup', end);
  root.addEventListener('pointercancel', end);
  root.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') go(index + 1);
    if (e.key === 'ArrowLeft') go(index - 1);
  });
  // Stop native image/text dragging inside slides.
  root.addEventListener('dragstart', (e) => e.preventDefault());

  render();
  requestAnimationFrame(tick);
}
