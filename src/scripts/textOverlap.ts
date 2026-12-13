/**
 * White copy of the hero title that shows only where it overlaps the star.
 *
 * The black HTML title sits under the WebGL canvas. Above the canvas, a 2D
 * overlay canvas draws the same lines in white, then keeps only the pixels
 * where the star is drawn (destination-in with the WebGL canvas as mask).
 * Net effect: text reads black on white and white on the star.
 */
export function createTextOverlap(
  overlay: HTMLCanvasElement,
  starCanvas: HTMLCanvasElement,
  lines: HTMLElement[],
  getOffsetY: () => number = () => 0,
) {
  const ctx = overlay.getContext('2d')!;
  const textLayer = document.createElement('canvas');
  const tctx = textLayer.getContext('2d')!;
  let dpr = 1;

  const layout = () => {
    dpr = Math.min(window.devicePixelRatio, 2);
    const host = overlay.getBoundingClientRect();
    const hostEl = overlay.offsetParent as HTMLElement | null;
    const w = Math.round(host.width * dpr);
    const h = Math.round(host.height * dpr);
    overlay.width = textLayer.width = w;
    overlay.height = textLayer.height = h;

    tctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    tctx.clearRect(0, 0, w, h);
    tctx.fillStyle = '#fff';
    tctx.textBaseline = 'alphabetic';

    for (const el of lines) {
      const cs = getComputedStyle(el);
      // Untransformed position relative to the stage (offsetLeft/Top ignore CSS transforms).
      let x = 0, y = 0;
      for (let n: HTMLElement | null = el; n && n !== hostEl; n = n.offsetParent as HTMLElement | null) {
        x += n.offsetLeft;
        y += n.offsetTop;
      }
      const size = parseFloat(cs.fontSize);
      tctx.font = `${cs.fontWeight} ${size}px ${cs.fontFamily}`;
      if ('letterSpacing' in tctx) (tctx as any).letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
      const text = cs.textTransform === 'uppercase' ? (el.textContent ?? '').toUpperCase() : (el.textContent ?? '');
      const m = tctx.measureText(text);
      // Match CSS line box: baseline = top + half-leading + ascent.
      const lineH = cs.lineHeight === 'normal' ? size * 1.2 : parseFloat(cs.lineHeight);
      const asc = m.fontBoundingBoxAscent;
      const desc = m.fontBoundingBoxDescent;
      const baseline = y + (lineH - (asc + desc)) / 2 + asc;
      tctx.fillText(text, x, baseline);
    }
  };

  /** Call right after the WebGL frame is rendered (same task). */
  const draw = () => {
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, overlay.width, overlay.height);
    ctx.drawImage(textLayer, 0, Math.round(getOffsetY() * dpr));
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(starCanvas, 0, 0, overlay.width, overlay.height);
    ctx.globalCompositeOperation = 'source-over';
  };

  new ResizeObserver(layout).observe(overlay);
  document.fonts.ready.then(layout);
  layout();

  return { draw };
}
