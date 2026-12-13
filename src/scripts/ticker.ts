/**
 * Endless horizontal ticker. Eases down to a slower speed on hover.
 * The track holds the item set twice; it wraps after one set's width.
 */
export function createTicker(root: HTMLElement, { speed = 60, hoverSpeed = 12 } = {}) {
  const track = root.querySelector<HTMLElement>('.ticker-track')!;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Repeat the original set until one copy is wider than the viewport, then duplicate it.
  const original = track.innerHTML;
  let set = original;
  track.innerHTML = set;
  while (track.scrollWidth < root.clientWidth + 200 && set.length < original.length * 12) {
    set += original;
    track.innerHTML = set;
  }
  track.innerHTML = set + set;
  track.querySelectorAll(':scope > *').forEach((n, i, all) => {
    if (i >= all.length / 2) n.setAttribute('aria-hidden', 'true');
  });

  let x = 0;
  let v = speed;
  let target = speed;
  let last = performance.now();
  root.addEventListener('pointerenter', () => (target = hoverSpeed));
  root.addEventListener('pointerleave', () => (target = speed));

  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    v += (target - v) * Math.min(1, dt * 4); // smooth slow-down / speed-up
    if (!reduceMotion) {
      const half = track.scrollWidth / 2;
      x -= v * dt;
      if (half > 0 && -x >= half) x += half;
      track.style.transform = `translate3d(${x}px,0,0)`;
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
