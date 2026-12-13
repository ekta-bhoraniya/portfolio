/**
 * Splits a paragraph into masked lines so each line can slide up into view.
 * Re-splits on resize (line breaks change with width).
 */
export function createLineReveal(el: HTMLElement) {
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
          `<span class="line-mask" aria-hidden="true"><span class="line-inner" style="--i:${i}">${l.join(' ')}</span></span>`,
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
