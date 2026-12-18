/*
 * About me company bubbles. Hover (or focus, or tap) a bubble: it grows to its
 * readable size and fills with the brand colour, while the others shrink a little
 * and are nudged aside so nothing overlaps. Every bubble follows its target on a
 * soft spring, so moving between bubbles flows instead of snapping.
 *
 * All layout maths is in design px (the 1440 × 1024 frame); --s maps it to screen.
 */
type Bubble = {
  el: HTMLElement;
  bx: number; by: number; d: number; h: number; // base centre, base diameter, hovered diameter
  x: number; y: number; k: number; // current centre and diameter
  vx: number; vy: number; vk: number;
  tx: number; ty: number; tk: number; // targets
};

const SHRINK = 0.86; // others, while one is open
const GAP = 10; // min space between circles that get pushed (design px)
const STIFF = 210;
const DAMP = 23; // a touch under critical: a soft settle, no wobble

export function createCompanyBubbles(list: HTMLElement) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const bubbles: Bubble[] = [...list.querySelectorAll<HTMLElement>('.bubble')].map((el) => {
    const n = (k: string) => parseFloat(el.dataset[k]!);
    const [bx, by, d, h] = [n('x'), n('y'), n('d'), n('h')];
    return { el, bx, by, d, h, x: bx, y: by, k: d, vx: 0, vy: 0, vk: 0, tx: bx, ty: by, tk: d };
  });
  let active = -1;
  let enabled = false;
  let raf = 0;
  let lastT = 0;

  const setTargets = () => {
    for (const [i, b] of bubbles.entries()) {
      b.tx = b.bx; b.ty = b.by;
      b.tk = active < 0 ? b.d : i === active ? b.h : b.d * SHRINK;
    }
    if (active < 0) return;
    // Push the others out of the open bubble's way, then out of each other's,
    // a few rounds so a nudge can ripple outward. The open bubble stays put.
    // Only pairs that the change made overlap are separated.
    for (let round = 0; round < 12; round++) {
      for (let i = 0; i < bubbles.length; i++) {
        for (let j = i + 1; j < bubbles.length; j++) {
          const a = bubbles[i], b = bubbles[j];
          let dx = b.tx - a.tx, dy = b.ty - a.ty;
          const dist = Math.hypot(dx, dy) || 0.001;
          const baseGap = Math.hypot(b.bx - a.bx, b.by - a.by) - (a.d + b.d) / 2;
          const need = (a.tk + b.tk) / 2 + Math.max(Math.min(GAP, baseGap), 0);
          if (dist >= need) continue;
          dx /= dist; dy /= dist;
          const over = need - dist;
          const wa = i === active ? 0 : j === active ? 1 : 0.5;
          const wb = 1 - wa;
          a.tx -= dx * over * wa; a.ty -= dy * over * wa;
          b.tx += dx * over * wb; b.ty += dy * over * wb;
        }
      }
    }
  };

  const scale = () => list.getBoundingClientRect().width / 1440;

  const paint = () => {
    const s = scale();
    for (const b of bubbles) {
      const co = b.el.firstElementChild as HTMLElement;
      co.style.transform = `translate3d(${((b.x - b.bx) * s).toFixed(2)}px, ${((b.y - b.by) * s).toFixed(2)}px, 0) scale(${(b.k / b.h).toFixed(4)})`;
    }
  };

  const step = (t: number) => {
    const dt = Math.min(0.032, (t - lastT) / 1000 || 0.016);
    lastT = t;
    let moving = false;
    for (const b of bubbles) {
      if (reduced) { b.x = b.tx; b.y = b.ty; b.k = b.tk; continue; }
      b.vx += (STIFF * (b.tx - b.x) - DAMP * b.vx) * dt; b.x += b.vx * dt;
      b.vy += (STIFF * (b.ty - b.y) - DAMP * b.vy) * dt; b.y += b.vy * dt;
      b.vk += (STIFF * (b.tk - b.k) - DAMP * b.vk) * dt; b.k += b.vk * dt;
      const off = Math.abs(b.tx - b.x) + Math.abs(b.ty - b.y) + Math.abs(b.tk - b.k);
      const v = Math.abs(b.vx) + Math.abs(b.vy) + Math.abs(b.vk);
      if (off > 0.05 || v > 0.05) moving = true;
      else { b.x = b.tx; b.y = b.ty; b.k = b.tk; b.vx = b.vy = b.vk = 0; }
    }
    paint();
    raf = moving ? requestAnimationFrame(step) : 0;
  };

  const kick = () => {
    if (!raf) { lastT = performance.now(); raf = requestAnimationFrame(step); }
  };

  const open = (i: number) => {
    if (i === active) return;
    active = i;
    bubbles.forEach((b, j) => b.el.classList.toggle('is-on', j === i));
    setTargets();
    kick();
  };

  let leaveT = 0;
  for (const [i, b] of bubbles.entries()) {
    const co = b.el.firstElementChild as HTMLElement;
    co.addEventListener('pointerenter', (e) => {
      if (!enabled || e.pointerType === 'touch') return;
      clearTimeout(leaveT);
      open(i);
    });
    // A short grace period, so sliding from one bubble to the next goes straight
    // across instead of collapsing everything in between.
    co.addEventListener('pointerleave', (e) => {
      if (e.pointerType === 'touch') return;
      clearTimeout(leaveT);
      leaveT = window.setTimeout(() => { if (active === i) open(-1); }, 90);
    });
    co.addEventListener('click', () => { if (enabled) open(active === i ? -1 : i); });
    co.addEventListener('focus', () => { if (enabled) open(i); });
    co.addEventListener('blur', () => { if (active === i) open(-1); });
  }
  // Tapping anywhere else closes the open bubble.
  document.addEventListener('pointerdown', (e) => {
    if (active >= 0 && !(e.target as Element).closest?.('.bubble__circle')) open(-1);
  });
  addEventListener('resize', paint);
  for (const b of bubbles) (b.el.firstElementChild as HTMLElement).tabIndex = -1;

  return {
    enable(on: boolean) {
      enabled = on;
      for (const b of bubbles) (b.el.firstElementChild as HTMLElement).tabIndex = on ? 0 : -1;
      if (!on) open(-1);
    },
  };
}
