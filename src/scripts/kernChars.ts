/**
 * Letters split into their own boxes lose the font's kerning (the spacing it
 * tunes for pairs like A–Y). This lays the word out whole, invisibly, reads where
 * each letter really sits, and moves each box to match, so a split word is spaced
 * exactly like normal text. Offsets are in em, so they hold at any size; it still
 * re-measures on resize and once fonts load.
 */
export function kernChars(root: HTMLElement) {
  const boxes = [...root.children] as HTMLElement[];
  const text = boxes.map((b) => b.textContent ?? '').join('');

  const fit = () => {
    for (const b of boxes) b.style.marginRight = '';
    const ghost = document.createElement('span');
    ghost.textContent = text;
    ghost.setAttribute('aria-hidden', 'true');
    ghost.style.cssText = 'position:absolute;left:0;top:0;visibility:hidden;white-space:pre;pointer-events:none';
    root.appendChild(ghost);
    const node = ghost.firstChild!;
    const range = document.createRange();
    const at = (i: number) => { range.setStart(node, i); range.setEnd(node, i + 1); return range.getBoundingClientRect().left; };
    const em = parseFloat(getComputedStyle(root).fontSize);
    let i = 0;
    boxes.forEach((b, k) => {
      const n = (b.textContent ?? '').length;
      if (k < boxes.length - 1) {
        const gap = at(i + n) - at(i) - b.getBoundingClientRect().width;
        b.style.marginRight = `${(gap / em).toFixed(4)}em`;
      }
      i += n;
    });
    ghost.remove();
  };

  fit();
  document.fonts?.ready.then(fit);
  let w = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; fit(); } });
}
