/*
 * Menu links to sections on this page (/#about, #contact…) glide there
 * instead of jumping. Long trips take longer, up to MAX ms.
 */
const MIN = 600, MAX = 1600;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2); // ease in-out

let raf = 0;
export function glideTo(y: number) {
  cancelAnimationFrame(raf);
  const from = scrollY, dist = y - from;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return scrollTo(0, y);
  const dur = Math.min(MAX, Math.max(MIN, Math.abs(dist) / innerHeight * 120));
  const t0 = performance.now();
  const step = (t: number) => {
    const k = Math.min(1, (t - t0) / dur);
    scrollTo(0, from + dist * ease(k));
    if (k < 1) raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
  // a wheel or touch by the visitor takes over
  const stop = () => { cancelAnimationFrame(raf); removeEventListener('wheel', stop); removeEventListener('touchstart', stop); };
  addEventListener('wheel', stop, { passive: true });
  addEventListener('touchstart', stop, { passive: true });
}

document.addEventListener('click', (e) => {
  const a = (e.target as Element).closest<HTMLAnchorElement>('a[href*="#"]');
  if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
  const url = new URL(a.href, location.href);
  if (url.pathname !== location.pathname || !url.hash) return; // another page: normal navigation
  const target = document.getElementById(decodeURIComponent(url.hash.slice(1)));
  if (!target) return;
  e.preventDefault();
  history.pushState(null, '', url.hash);
  glideTo(target.getBoundingClientRect().top + scrollY);
});
