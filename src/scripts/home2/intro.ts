/*
 * Home 2 intro, driven by scroll while the intro is pinned:
 * 1. the framed portrait scrolls up and out while PRODUCT and BUILDER glide into
 *    one centred line (font size never changes; only position),
 * 2. the equation writes itself out,
 * 3. a white cover grows from the bottom right until it fills the screen, and
 *    About me plays in.
 */
export function createIntro() {
  /*
   * Pinned intro: as you scroll, the framed portrait scrolls up and out while
   * PRODUCT and BUILDER glide together into one centred line. Font size never
   * changes; only position.
   */
  const track = document.getElementById('intro-track')!;
  const hero = document.getElementById('intro')!;
  const mat = hero.querySelector<HTMLElement>('.intro__mat')!;
  const stage = hero.querySelector<HTMLElement>('.intro__stage')!;
  const socials = hero.querySelector<HTMLElement>('.intro__socials')!;
  const words = [hero.querySelector<HTMLElement>('.intro__left')!, hero.querySelector<HTMLElement>('.intro__right')!];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  const range = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
  const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  // Starts gently, glides, and settles softly.
  const glide = (t: number) => 1 - Math.pow(1 - easeInOut(t), 1.6);

  let from: { x: number; y: number }[] = [];
  let to: { x: number; y: number }[] = [];
  let matShift = 0;

  const measure = () => {
    const hr = hero.getBoundingClientRect();
    for (const w of words) w.style.transform = '';
    mat.style.transform = '';
    const boxes = words.map((w) => w.getBoundingClientRect());
    from = boxes.map((b) => ({ x: b.left - hr.left, y: b.top - hr.top }));
    const fs = parseFloat(getComputedStyle(words[0]).fontSize);
    const s = fs / 130; // design px → screen px
    const gap = 19 * s; // word space in the final line
    const total = boxes[0].width + gap + boxes[1].width;
    const sr = stage.getBoundingClientRect();
    const x0 = sr.left - hr.left + (sr.width - total) / 2;
    // Caps centre sits 0.465 em below the line box top; it lands at y = 339.5 of the
    // design frame, above the equation.
    const y = sr.top - hr.top + 339.5 * s - 0.465 * fs;
    to = [{ x: x0, y }, { x: x0 + boxes[0].width + gap, y }];
    matShift = mat.getBoundingClientRect().bottom - hr.top + 40;
  };

  // Scroll is measured in viewport heights. The intro (portrait out, words
  // together, equation) uses the first 1.6; the cream bubble the 1.2 after a
  // short pause.
  const INTRO = 1.6, PAUSE = 0.1, BUBBLE = 1.2; // then a 0.3 hold on About me
  let target = 0;
  let pos = 0;
  let p = 0;
  let last = -1;
  const read = () => {
    const r = track.getBoundingClientRect();
    const vh = hero.clientHeight;
    const span = (r.height - vh) / vh;
    target = Math.min(span, Math.max(0, -r.top / vh));
  };

  // ---- Cream bubble: grows from the bottom right until it fills the screen ----
  const bubble = hero.querySelector<HTMLElement>('.intro__cover')!;
  const eq = hero.querySelector<HTMLElement>('.intro__eq')!;
  // About me lives inside the cover. It gets .is-revealed (which plays its
  // reveals) and an 'about:toggle' event (which the About section listens to).
  const about = bubble.querySelector<HTMLElement>('[data-about]');
  const setAbout = (on: boolean) => {
    about?.classList.toggle('is-revealed', on);
    document.dispatchEvent(new CustomEvent('about:toggle', { detail: on }));
  };
  const header = document.querySelector<HTMLElement>('.site-header')!;
  // A copy of the header in ink colour, inside the bubble, so the menu changes
  // colour exactly where the bubble passes over it.
  const ink = header.cloneNode(true) as HTMLElement;
  ink.classList.add('site-header--ink');
  ink.setAttribute('aria-hidden', 'true');
  ink.querySelectorAll('a').forEach((a) => a.setAttribute('tabindex', '-1'));
  header.after(ink);
  let bc = { x: 0, y: 0, r: 0 };
  const measureBubble = () => {
    const hr = hero.getBoundingClientRect();
    const sr = stage.getBoundingClientRect();
    const s = sr.width / 1440;
    const x = sr.left - hr.left + 1188 * s;
    const y = sr.top - hr.top + 900 * s;
    const far = Math.max(Math.hypot(x, y), Math.hypot(hr.width - x, y), Math.hypot(x, hr.height - y), Math.hypot(hr.width - x, hr.height - y));
    bc = { x, y, r: far + 4 };
  };
  let aboutOn = false;
  const renderBubble = (q: number) => {
    // Starts slowly, then speeds up as it sweeps to the top left.
    const e = q < 1 ? Math.pow(q, 2.6) : 1;
    const rad = e * bc.r;
    // Once it fills the screen, drop the clip and let About me run past the
    // bottom edge, so its bubbles carry on into the next section (one canvas).
    const full = q >= 0.999;
    bubble.style.clipPath = full ? 'none' : `circle(${rad.toFixed(1)}px at ${bc.x.toFixed(1)}px ${bc.y.toFixed(1)}px)`;
    hero.classList.toggle('is-open', full);
    bubble.style.visibility = rad > 0.5 ? 'visible' : 'hidden';
    // The pinned stage is viewport-sized, so the same circle clips the menu copy.
    ink.style.clipPath = full ? '' : bubble.style.clipPath;
    ink.style.visibility = bubble.style.visibility;
    document.body.classList.toggle('is-light', q >= 0.999);
    // Fully cream: ABOUT ME, then the paragraph, then the bubbles pop in.
    if (q >= 0.999 && !aboutOn) { aboutOn = true; setAbout(true); }
    else if (q < 0.9 && aboutOn) { aboutOn = false; setAbout(false); }
  };

  const render = () => {
    const m = easeInOut(range(p, 0, 0.8));
    mat.style.transform = `translate(-50%, calc(-50% - ${(m * matShift).toFixed(2)}px))`;
    const t = glide(range(p, 0.02, 0.8));
    words.forEach((w, i) => {
      const dx = (to[i].x - from[i].x) * t;
      const dy = (to[i].y - from[i].y) * t;
      w.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0)`;
    });
    socials.style.opacity = String(1 - range(p, 0, 0.18));
    socials.style.pointerEvents = p > 0.1 ? 'none' : '';
    // Once the portrait is gone and only PRODUCT BUILDER is left, the equation
    // writes itself out, one piece at a time.
    if (p >= 0.72) eq.classList.add('is-revealed');
    else if (p < 0.6) eq.classList.remove('is-revealed');
    renderBubble(clamp((pos - INTRO - PAUSE) / BUBBLE));
  };
  const tick = () => {
    read();
    const d = target - pos;
    pos = Math.abs(d) < 0.0005 ? target : pos + d * (reduced ? 1 : 0.12);
    p = clamp(pos / INTRO);
    if (pos !== last) { render(); last = pos; }
    requestAnimationFrame(tick);
  };
  const start = () => {
    measure(); measureBubble(); read(); pos = target; p = clamp(pos / INTRO); render(); requestAnimationFrame(tick);
  };
  let rt = 0;
  addEventListener('resize', () => { clearTimeout(rt); rt = window.setTimeout(() => { measure(); measureBubble(); render(); }, 100); });
  (document.fonts?.ready ?? Promise.resolve()).then(start);
}
