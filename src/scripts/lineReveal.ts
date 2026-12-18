/**
 * Splits a paragraph into masked lines so each line can slide up into view.
 * Re-splits on resize (line breaks change with width).
 *
 * By default lines get .line-mask / .line-inner and a --i index (Home 1).
 * Pass { reveal: { delay, stagger } } to use the shared .reveal classes from
 * motion.css instead, with each line's --delay worked out for you.
 */
type Options = { reveal?: { delay?: number; stagger?: number } };

export function createLineReveal(el: HTMLElement, opts: Options = {}) {
  const r = opts.reveal;
  const mask = r ? 'reveal' : 'line-mask';
  const inner = r ? 'reveal__inner' : 'line-inner';
  const lineStyle = (i: number) =>
    r ? `--delay:${((r.delay ?? 0) + i * (r.stagger ?? 0.08)).toFixed(2)}s` : `--i:${i}`;
  const source = (el.textContent ?? '').trim().replace(/\s+/g, ' ');
  el.setAttribute('aria-label', source);
  let shown = false;

  const split = () => {
    // 1. Lay out word by word to find where lines break.
    el.innerHTML = source
      .split(' ')
      .map((w) => `<span class="w">${w.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)}</span>`)
      .join(' ');
    const words = Array.from(el.querySelectorAll<HTMLElement>('.w'));
    const lines: string[][] = [];
    let top = -Infinity;
    for (const w of words) {
      if (Math.abs(w.offsetTop - top) > 2) {
        lines.push([]);
        top = w.offsetTop;
      }
      lines[lines.length - 1].push(w.innerHTML);
    }
    // 2. Rebuild as one mask per line.
    el.innerHTML = lines
      .map(
        (l, i) =>
          `<span class="${mask}" aria-hidden="true"><span class="${inner}" style="${lineStyle(i)}">${l.join(' ')}</span></span>`,
      )
      .join('');
    el.classList.toggle('is-shown', shown);
  };

  let lastW = 0;
  new ResizeObserver(() => {
    const w = el.clientWidth;
    if (w !== lastW) {
      lastW = w;
      split();
    }
  }).observe(el);
  document.fonts.ready.then(split);

  return {
    set(show: boolean) {
      if (show === shown) return;
      shown = show;
      el.classList.toggle('is-shown', show);
    },
  };
}
